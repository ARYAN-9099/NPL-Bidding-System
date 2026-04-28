# NPL Bidding System — Build Plan (Copilot)

**Stack:** React · Tailwind CSS · FastAPI · SQLite · SQLAlchemy · WebSockets · Redis · Pytest

---

## Folder Structure

```
npl/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/             # useWebSocket.js, useAuction.js
│   │   ├── store/             # Zustand slices
│   │   └── api/               # axios wrappers
│   ├── index.html
│   ├── vite.config.js
│   └── tailwind.config.js
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── players.py
│   │   │   ├── teams.py
│   │   │   └── auction.py
│   │   ├── models.py          # SQLAlchemy models
│   │   ├── schemas.py         # Pydantic schemas
│   │   ├── auction_engine.py  # Core bid logic
│   │   ├── ws_manager.py      # WebSocket connection manager
│   │   ├── redis_client.py
│   │   └── database.py
│   ├── tests/
│   │   ├── test_auction.py
│   │   └── test_routers.py
│   ├── seed.py                # Pre-load players & teams
│   └── main.py
└── README.md
```

---

## Phase 1 — Project Setup (Day 1)

### Copilot Prompt
> *"Create a monorepo with a `frontend/` React + Vite + Tailwind project and a `backend/` FastAPI project with SQLite, SQLAlchemy, Redis, and WebSocket support. Generate the folder structure and all config files."*

### Steps
1. Init frontend: `npm create vite@latest frontend -- --template react` → install Tailwind, Zustand, axios
2. Init backend: `pip install fastapi uvicorn sqlalchemy aioredis pytest httpx`
3. Set up `.env` for `DATABASE_URL`, `REDIS_URL`
4. Configure CORS in `main.py` to allow the Vite dev server

---

## Phase 2 — Database Models (Day 1–2)

### Copilot Prompt
> *"Generate SQLAlchemy models for Player, Team, TeamManager, and Bid. Add Alembic migrations and a seed script with 20 players and 4 teams."*

### Models (`app/models.py`)

| Model | Key Fields |
|---|---|
| `Player` | id, name, batting\_strength, bowling\_strength, base\_price, is\_sold, team\_id (nullable) |
| `Team` | id, name, budget\_remaining |
| `TeamManager` | id, team\_id (FK), name |
| `Bid` | id, player\_id (FK), team\_id (FK), amount, status (pending/accepted/rejected) |

### Seed Data
- 20 players: mix of batters, bowlers, and all-rounders with varied base prices
- 4 teams: equal starting budgets (e.g. ₹100 Cr each)
- No input UI needed — system is preloaded per spec

---

## Phase 3 — Auction Engine + Redis (Day 2–3)

### Copilot Prompt
> *"Write an AuctionEngine class using Redis to store current_player_id, current_highest_bid, current_highest_bidder_team_id, and auction_status. Expose methods: start_auction(), place_bid(), accept_bid(), reject_bid(). On accept_bid(), write to SQLite and clear Redis state. Use SETNX for bid race condition prevention."*

### Redis Keys

| Key | Value | TTL |
|---|---|---|
| `auction:status` | `idle` / `active` / `paused` | 24h |
| `auction:current_player` | player\_id | 24h |
| `auction:highest_bid` | amount | 24h |
| `auction:highest_bidder` | team\_id | 24h |

### Business Rules
- New bid must be strictly higher than current highest bid
- First bid must be ≥ player's base price
- Only the **Auctioneer** role can call `accept_bid()` or `reject_bid()`
- On **accept**: player marked `is_sold=True`, assigned to team, removed from auction pool, SQLite updated
- On **reject**: player returns to unsold pool, Redis state cleared for next player

---

## Phase 4 — WebSocket Manager + REST API (Day 3–4)

### Copilot Prompt
> *"Create a FastAPI WebSocket connection manager that maintains active connections keyed by role. Add a broadcast() method. Wire it into the auction engine so every state change emits a JSON event to all clients."*

### WebSocket Events (agree frontend ↔ backend contract early)

| Event | Payload |
|---|---|
| `AUCTION_STARTED` | `{ player }` |
| `BID_PLACED` | `{ team_id, amount, player_id }` |
| `BID_ACCEPTED` | `{ player_id, team_id, final_price }` |
| `BID_REJECTED` | `{ player_id }` |
| `AUCTION_STATE` | Full snapshot (for reconnecting clients) |

### REST Endpoints (initial page load only)

| Method | Path | Purpose |
|---|---|---|
| GET | `/players` | Full player list with sold/unsold status |
| GET | `/teams` | All 4 teams with rosters and remaining budget |
| GET | `/auction/current` | Current player + highest bid on reconnect |
| POST | `/auction/start` | Auctioneer starts bidding on a player |
| POST | `/auction/accept` | Auctioneer accepts current highest bid |
| POST | `/auction/reject` | Auctioneer rejects and re-lists player |
| POST | `/auction/bid` | Team manager places a bid |

---

## Phase 5 — Frontend (Day 4–6)

### Copilot Prompt
> *"Build a React + Tailwind UI with AuctioneerDashboard and TeamManagerDashboard. Use a custom useWebSocket hook that auto-reconnects and dispatches events to a Zustand store. Auctioneer view: current player card, accept/reject buttons, live bid feed. Team manager view: budget display, bid input, current roster."*

### Screens

**1. Home / Role Select**
- Dropdown or card grid: Auctioneer or one of 4 Team Managers
- Stores selected role in Zustand, opens WebSocket connection with role param

**2. Auctioneer Dashboard**
- Current player card (name, skills, base price)
- Live bid ticker (team name → amount, most recent on top)
- Accept / Reject buttons (only enabled when a bid exists)
- Player queue — upcoming unsold players
- Sold players panel (player → team, final price)

**3. Team Manager Dashboard**
- Current player on auction (read-only card)
- Bid input — disabled when auction is idle or it's not a valid state
- Remaining budget display (updates live on bid acceptance)
- Team roster panel (players won so far)

**4. Player List Sidebar (shared)**
- All 20 players listed
- Greyed out + "SOLD" badge (team name) when sold
- "ON AUCTION" highlight for current player

### Zustand Store Slices

```js
// auctionSlice
{ status, currentPlayer, highestBid, highestBidderTeamId, bidHistory }

// teamsSlice
{ teams: [{ id, name, budget, roster[] }] }

// playersSlice
{ players: [{ ...player, isSold, soldToTeam }] }
```

### useWebSocket Hook
- Auto-reconnect with exponential backoff (500ms → 4s)
- On `open`: send `AUCTION_STATE` request to get full snapshot
- Dispatch each incoming event to the correct Zustand slice

### Responsive Breakpoints
- Desktop: side-by-side panels (auctioneer controls left, info right)
- Tablet: stacked panels
- Mobile: tabbed navigation (Auction / Players / My Team)

---

## Phase 6 — Testing (Day 6–7)

### Copilot Prompt
> *"Write Pytest tests for AuctionEngine. Cover: valid bid updates Redis, bid below highest returns 400, accept_bid() writes to SQLite and marks player sold, reject_bid() keeps player unsold, WebSocket manager broadcasts on every state change (mock connections)."*

### Backend Tests (`tests/test_auction.py`)

| Test | Validates |
|---|---|
| `test_valid_bid_updates_redis` | Redis state has new highest bid |
| `test_bid_below_highest_rejected` | HTTP 400 returned |
| `test_bid_below_base_price_rejected` | HTTP 400 on first bid |
| `test_accept_bid_writes_sqlite` | Player is\_sold=True, team\_id set |
| `test_accept_bid_clears_redis` | Redis keys deleted after accept |
| `test_reject_bid_keeps_player_unsold` | Player back in pool |
| `test_only_auctioneer_can_accept` | Non-auctioneer gets 403 |
| `test_broadcast_on_bid_placed` | WS manager mock called once |

### Frontend Tests (optional, `Vitest + React Testing Library`)

| Test | Validates |
|---|---|
| `PlayerCard` renders SOLD badge when `is_sold=true` | UI state |
| Bid input is disabled when `auction.status === 'idle'` | Form control |
| Budget display decrements on `BID_ACCEPTED` event | Zustand integration |

---

## Copilot Usage Tips

- **Paste the assignment PDF text** at the start of each Copilot Chat session for context
- Use `/explain` on `ws_manager.py` after generation to verify broadcast logic
- Use `/tests` on `auction_engine.py` to auto-scaffold Pytest cases
- Use `/fix` when SQLAlchemy relationship errors surface (common with lazy loading)
- For Redis prompt: add *"Use redis-py with connection pooling. All auction state keys should have a TTL of 24 hours."*
- For race conditions: prompt *"Use Redis SETNX / pipeline transactions in place_bid() to prevent two simultaneous winning bids."*

---

## Timeline Summary

| Day | Focus |
|---|---|
| 1 | Monorepo setup, DB models, seed script |
| 2 | Auction engine core logic, Redis integration |
| 3 | WebSocket manager, REST API routers |
| 4 | Frontend scaffolding, role-select, Zustand store |
| 5 | Auctioneer dashboard + Team manager dashboard |
| 6 | Player list, responsive design, WS hook polish |
| 7 | Pytest backend tests, bug fixes, README |

**Hardest parts to get right:**
- WebSocket reconnection on the frontend (use backoff + state snapshot on reconnect)
- Race condition in `place_bid()` (use Redis pipeline/SETNX)
- Role-based access enforcement (middleware or dependency injection in FastAPI)
