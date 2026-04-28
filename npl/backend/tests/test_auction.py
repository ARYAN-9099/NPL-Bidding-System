from __future__ import annotations

import pytest
from fakeredis.aioredis import FakeRedis
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auction_engine import AuctionEngine
from app.models import Base, Player, Team
from app.ws_manager import WebSocketManager


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
async def redis_client():
    redis = FakeRedis(decode_responses=True)
    try:
        yield redis
    finally:
        await redis.aclose()


@pytest.fixture()
def ws_manager():
    return WebSocketManager()


@pytest.fixture()
def seeded(db_session):
    team = Team(name="Team 1", budget_remaining=100_000_000)
    db_session.add(team)
    db_session.flush()
    player = Player(
        name="Player 1",
        batting_strength=80,
        bowling_strength=70,
        base_price=5_000_000,
        is_sold=False,
    )
    db_session.add(player)
    db_session.commit()
    return {"team_id": team.id, "player_id": player.id}


@pytest.mark.asyncio
async def test_valid_bid_updates_redis(db_session, redis_client, ws_manager, seeded):
    engine = AuctionEngine(db=db_session, redis=redis_client, ws=ws_manager)
    await engine.start_auction(player_id=seeded["player_id"])

    state = await engine.place_bid(team_id=seeded["team_id"], amount=5_000_000)
    assert state["highest_bid"] == 5_000_000
    assert state["highest_bidder_team_id"] == seeded["team_id"]


@pytest.mark.asyncio
async def test_bid_below_base_price_rejected(db_session, redis_client, ws_manager, seeded):
    engine = AuctionEngine(db=db_session, redis=redis_client, ws=ws_manager)
    await engine.start_auction(player_id=seeded["player_id"])

    with pytest.raises(HTTPException) as exc:
        await engine.place_bid(team_id=seeded["team_id"], amount=1)
    assert exc.value.status_code == 400
    assert "base" in str(exc.value.detail).lower()


@pytest.mark.asyncio
async def test_bid_below_highest_rejected(db_session, redis_client, ws_manager, seeded):
    engine = AuctionEngine(db=db_session, redis=redis_client, ws=ws_manager)
    await engine.start_auction(player_id=seeded["player_id"])
    await engine.place_bid(team_id=seeded["team_id"], amount=5_000_000)

    with pytest.raises(HTTPException) as exc:
        await engine.place_bid(team_id=seeded["team_id"], amount=5_000_000)
    assert exc.value.status_code == 400
    assert "higher" in str(exc.value.detail).lower()


@pytest.mark.asyncio
async def test_accept_bid_writes_sqlite_and_clears_redis(db_session, redis_client, ws_manager, seeded):
    engine = AuctionEngine(db=db_session, redis=redis_client, ws=ws_manager)
    await engine.start_auction(player_id=seeded["player_id"])
    await engine.place_bid(team_id=seeded["team_id"], amount=6_000_000)

    result = await engine.accept_bid(actor_role="auctioneer")
    assert result["status"] == "accepted"

    player = db_session.get(Player, seeded["player_id"])
    assert player is not None
    assert player.is_sold is True
    assert player.team_id == seeded["team_id"]

    state = await engine.get_state()
    assert state["status"] == "idle"
    assert state["current_player_id"] is None
    assert state["highest_bid"] is None


@pytest.mark.asyncio
async def test_only_auctioneer_can_accept(db_session, redis_client, ws_manager, seeded):
    engine = AuctionEngine(db=db_session, redis=redis_client, ws=ws_manager)
    await engine.start_auction(player_id=seeded["player_id"])
    await engine.place_bid(team_id=seeded["team_id"], amount=6_000_000)

    with pytest.raises(HTTPException) as exc:
        await engine.accept_bid(actor_role="team-1")
    assert exc.value.status_code == 403
    assert "auctioneer" in str(exc.value.detail).lower()
