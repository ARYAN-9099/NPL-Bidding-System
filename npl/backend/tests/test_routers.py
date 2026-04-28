from __future__ import annotations

import pytest
from fakeredis.aioredis import FakeRedis
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import get_db
from app.models import Base, Player, Team
from app.routers import auction, players, teams
from app.ws_manager import WebSocketManager


@pytest.fixture()
def test_app():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    redis = FakeRedis(decode_responses=True)

    app = FastAPI()
    app.state.ws_manager = WebSocketManager()

    def _get_db():
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    async def _get_redis():
        try:
            yield redis
        finally:
            pass

    app.dependency_overrides[get_db] = _get_db
    app.dependency_overrides[auction.get_redis] = _get_redis

    app.include_router(players.router)
    app.include_router(teams.router)
    app.include_router(auction.router)

    with SessionLocal() as db:
        team = Team(name="Team 1", budget_remaining=100_000_000)
        db.add(team)
        db.flush()
        player = Player(
            name="Player 1",
            batting_strength=80,
            bowling_strength=70,
            base_price=5_000_000,
            is_sold=False,
        )
        db.add(player)
        db.commit()

    with TestClient(app) as client:
        yield client


def test_players_endpoint(test_app: TestClient):
    resp = test_app.get("/players")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["name"] == "Player 1"


def test_teams_endpoint(test_app: TestClient):
    resp = test_app.get("/teams")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["name"] == "Team 1"


def test_auction_start_requires_auctioneer(test_app: TestClient):
    resp = test_app.post("/auction/start", json={"player_id": 1})
    assert resp.status_code == 401

    from app.auth import get_current_auctioneer
    from app.models import User
    
    test_app.app.dependency_overrides[get_current_auctioneer] = lambda: User(role="auctioneer", id=1, username="admin")
    resp = test_app.post("/auction/start", json={"player_id": 1})
    assert resp.status_code == 200
    test_app.app.dependency_overrides.pop(get_current_auctioneer)
