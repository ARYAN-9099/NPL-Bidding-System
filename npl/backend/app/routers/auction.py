from __future__ import annotations

from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, Header, Request
from redis.asyncio import Redis
from sqlalchemy.orm import Session

from ..auction_engine import AuctionEngine
from ..database import get_db
from ..redis_client import create_redis
from ..schemas import AuctionCurrentOut, AuctionDecisionOut, AuctionStartIn, PlaceBidIn
from ..ws_manager import WebSocketManager

router = APIRouter(prefix="/auction", tags=["auction"])


from app.auth import get_current_auctioneer, get_current_user
from app.models import User


async def get_redis() -> AsyncGenerator[Redis, None]:
    redis = create_redis()
    try:
        yield redis
    finally:
        await redis.close()


def get_ws_manager(request: Request) -> WebSocketManager:
    return request.app.state.ws_manager


def get_engine(
    db: Session = Depends(get_db),
    redis: Redis = Depends(get_redis),
    ws_manager: WebSocketManager = Depends(get_ws_manager),
) -> AuctionEngine:
    return AuctionEngine(db=db, redis=redis, ws=ws_manager)


@router.get("/current", response_model=AuctionCurrentOut)
async def current(engine: AuctionEngine = Depends(get_engine)) -> dict:
    return await engine.get_state()


@router.post("/start", response_model=AuctionCurrentOut)
async def start(
    body: AuctionStartIn,
    engine: AuctionEngine = Depends(get_engine),
    auctioneer: User = Depends(get_current_auctioneer),
) -> dict:
    return await engine.start_auction(player_id=body.player_id)


@router.post("/bid", response_model=AuctionCurrentOut)
async def bid(
    body: PlaceBidIn, 
    engine: AuctionEngine = Depends(get_engine),
    current_user: User = Depends(get_current_user)
) -> dict:
    if current_user.role != "team_manager" or current_user.team_id != body.team_id:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Not authorized to bid for this team")
    return await engine.place_bid(team_id=body.team_id, amount=body.amount)


@router.post("/accept", response_model=AuctionDecisionOut)
async def accept(
    engine: AuctionEngine = Depends(get_engine),
    auctioneer: User = Depends(get_current_auctioneer),
) -> dict:
    return await engine.accept_bid(actor_role="auctioneer")


@router.post("/reject", response_model=AuctionDecisionOut)
async def reject(
    engine: AuctionEngine = Depends(get_engine),
    auctioneer: User = Depends(get_current_auctioneer),
) -> dict:
    return await engine.reject_bid(actor_role="auctioneer")
