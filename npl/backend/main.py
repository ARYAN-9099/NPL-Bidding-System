from __future__ import annotations

import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Query, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine
from app.models import Base
from app.routers import auction, players, teams, auth
from app.ws_manager import WebSocketManager

load_dotenv()

app = FastAPI(title="NPL Bidding System")

cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"] ,
)

# Create DB tables on startup (Alembic can be added later if desired)
Base.metadata.create_all(bind=engine)

ws_manager = WebSocketManager()
app.state.ws_manager = ws_manager

app.include_router(players.router)
app.include_router(teams.router)
app.include_router(auction.router)
app.include_router(auth.router)


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(default=None)):
    from app.database import SessionLocal
    from app.auth import get_current_user
    from fastapi import HTTPException
    
    role = "anonymous"
    team_id = None
    if token:
        db = SessionLocal()
        try:
            # We can't easily use Depends in websockets directly without more code,
            # so we manually call the dependency logic or decode here.
            import jwt
            from app.auth import SECRET_KEY, ALGORITHM, User
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            user_id = payload.get("sub")
            if user_id:
                user = db.query(User).filter(User.id == int(user_id)).first()
                if user:
                    role = user.role
                    team_id = user.team_id
        except Exception:
            pass
        finally:
            db.close()

    # Determine WS role param format expected by clients
    ws_role = role
    if role == "team_manager" and team_id:
        ws_role = f"team_manager:{team_id}"

    await ws_manager.connect(websocket, ws_role)
    try:
        while True:
            msg = await websocket.receive_json()
            if isinstance(msg, dict) and msg.get("event") == "AUCTION_STATE":
                # client requesting a snapshot; reuse REST endpoint semantics
                from app.redis_client import create_redis
                from app.auction_engine import AuctionEngine
                from app.database import SessionLocal

                redis = create_redis()
                db = SessionLocal()
                try:
                    engine = AuctionEngine(db=db, redis=redis, ws=ws_manager)
                    await ws_manager.send(websocket, "AUCTION_STATE", await engine.get_state())
                finally:
                    db.close()
                    await redis.close()
    except Exception:
        pass
    finally:
        await ws_manager.disconnect(websocket, role)
