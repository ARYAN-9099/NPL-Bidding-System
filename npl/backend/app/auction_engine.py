from __future__ import annotations

import uuid
from typing import Any, Optional

from fastapi import HTTPException
from redis.asyncio import Redis
from sqlalchemy.orm import Session

from .models import Bid, Player, Team
from .ws_manager import WebSocketManager

TTL_SECONDS = 60 * 60 * 24


class AuctionEngine:
    def __init__(self, *, db: Session, redis: Redis, ws: WebSocketManager) -> None:
        self.db = db
        self.redis = redis
        self.ws = ws

    async def get_state(self) -> dict[str, Any]:
        status = await self.redis.get("auction:status") or "idle"
        current_player = await self.redis.get("auction:current_player")
        highest_bid = await self.redis.get("auction:highest_bid")
        highest_bidder = await self.redis.get("auction:highest_bidder")
        return {
            "status": status,
            "current_player_id": int(current_player) if current_player else None,
            "highest_bid": int(highest_bid) if highest_bid else None,
            "highest_bidder_team_id": int(highest_bidder) if highest_bidder else None,
        }

    async def start_auction(self, *, player_id: int) -> dict[str, Any]:
        player = self.db.get(Player, player_id)
        if not player:
            raise HTTPException(status_code=404, detail="Player not found")
        if player.is_sold:
            raise HTTPException(status_code=400, detail="Player already sold")

        await self.redis.set("auction:status", "active", ex=TTL_SECONDS)
        await self.redis.set("auction:current_player", str(player_id), ex=TTL_SECONDS)
        await self.redis.delete("auction:highest_bid", "auction:highest_bidder")

        payload = {
            "player": {
                "id": player.id,
                "name": player.name,
                "batting_strength": player.batting_strength,
                "bowling_strength": player.bowling_strength,
                "base_price": player.base_price,
            }
        }
        await self.ws.broadcast("AUCTION_STARTED", payload)
        await self.ws.broadcast("AUCTION_STATE", await self.get_state())
        return await self.get_state()

    async def place_bid(self, *, team_id: int, amount: int) -> dict[str, Any]:
        if amount <= 0:
            raise HTTPException(status_code=400, detail="Bid must be positive")

        lock_key = "auction:bid_lock"
        lock_value = str(uuid.uuid4())
        acquired = await self.redis.set(lock_key, lock_value, nx=True, ex=2)
        if not acquired:
            raise HTTPException(status_code=409, detail="Bid race; retry")

        try:
            status = await self.redis.get("auction:status")
            if status != "active":
                raise HTTPException(status_code=400, detail="Auction is not active")

            current_player_id_raw = await self.redis.get("auction:current_player")
            if not current_player_id_raw:
                raise HTTPException(status_code=400, detail="No player on auction")
            player_id = int(current_player_id_raw)

            player = self.db.get(Player, player_id)
            if not player or player.is_sold:
                raise HTTPException(status_code=400, detail="Invalid player")

            team = self.db.get(Team, team_id)
            if not team:
                raise HTTPException(status_code=404, detail="Team not found")
            if amount > team.budget_remaining:
                raise HTTPException(status_code=400, detail="Bid exceeds team budget")

            highest_bid_raw = await self.redis.get("auction:highest_bid")
            highest_bid = int(highest_bid_raw) if highest_bid_raw else None

            if highest_bid is None and amount < player.base_price:
                raise HTTPException(status_code=400, detail="Bid below base price")
            if highest_bid is not None and amount <= highest_bid:
                raise HTTPException(status_code=400, detail="Bid must be higher than current")

            await self.redis.set("auction:highest_bid", str(amount), ex=TTL_SECONDS)
            await self.redis.set("auction:highest_bidder", str(team_id), ex=TTL_SECONDS)

            await self.ws.broadcast(
                "BID_PLACED",
                {"team_id": team_id, "amount": amount, "player_id": player_id},
            )
            await self.ws.broadcast("AUCTION_STATE", await self.get_state())
            return await self.get_state()
        finally:
            # best-effort lock release
            try:
                current = await self.redis.get(lock_key)
                if current == lock_value:
                    await self.redis.delete(lock_key)
            except Exception:
                pass

    async def accept_bid(self, *, actor_role: str) -> dict[str, Any]:
        if actor_role != "auctioneer":
            raise HTTPException(status_code=403, detail="Only auctioneer can accept bids")

        state = await self.get_state()
        if state["status"] != "active":
            raise HTTPException(status_code=400, detail="Auction not active")
        if not state["current_player_id"]:
            raise HTTPException(status_code=400, detail="No player on auction")
        if not state["highest_bid"] or not state["highest_bidder_team_id"]:
            raise HTTPException(status_code=400, detail="No bid to accept")

        player = self.db.get(Player, int(state["current_player_id"]))
        team = self.db.get(Team, int(state["highest_bidder_team_id"]))
        if not player or not team:
            raise HTTPException(status_code=400, detail="Invalid state")
        if player.is_sold:
            raise HTTPException(status_code=400, detail="Player already sold")
        if state["highest_bid"] > team.budget_remaining:
            raise HTTPException(status_code=400, detail="Team budget insufficient")

        player.is_sold = True
        player.team_id = team.id
        team.budget_remaining -= int(state["highest_bid"])

        bid = Bid(
            player_id=player.id,
            team_id=team.id,
            amount=int(state["highest_bid"]),
            status="accepted",
        )
        self.db.add(bid)
        self.db.commit()

        await self.redis.delete(
            "auction:highest_bid",
            "auction:highest_bidder",
            "auction:current_player",
        )
        await self.redis.set("auction:status", "idle", ex=TTL_SECONDS)

        payload = {"player_id": player.id, "team_id": team.id, "final_price": bid.amount}
        await self.ws.broadcast("BID_ACCEPTED", payload)
        await self.ws.broadcast("AUCTION_STATE", await self.get_state())
        return {"status": "accepted", **payload}

    async def reject_bid(self, *, actor_role: str) -> dict[str, Any]:
        if actor_role != "auctioneer":
            raise HTTPException(status_code=403, detail="Only auctioneer can reject bids")

        state = await self.get_state()
        if state["status"] != "active":
            raise HTTPException(status_code=400, detail="Auction not active")
        if not state["current_player_id"]:
            raise HTTPException(status_code=400, detail="No player on auction")

        player_id = int(state["current_player_id"])

        await self.redis.delete(
            "auction:highest_bid",
            "auction:highest_bidder",
            "auction:current_player",
        )
        await self.redis.set("auction:status", "idle", ex=TTL_SECONDS)

        payload = {"player_id": player_id}
        await self.ws.broadcast("BID_REJECTED", payload)
        await self.ws.broadcast("AUCTION_STATE", await self.get_state())
        return {"status": "rejected", **payload}
