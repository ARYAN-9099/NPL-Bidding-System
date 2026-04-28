# NPL Bidding System

A real-time cricket player bidding system with live updates powered by WebSockets, Redis, FastAPI, and React.

## System Architecture

- **Frontend**: React + Vite + Tailwind CSS + Zustand
- **Backend**: FastAPI + SQLite (SQLAlchemy) + Redis + WebSockets

---

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+
- Redis (Running locally or via Docker. By default, it expects a local Redis instance on port 6379, or you can use `REDIS_URL` in the `.env` file.)

---

### 1. Backend Setup

The backend manages the auction logic, database, and real-time WebSocket broadcasting.

```powershell
# Navigate to the backend directory
cd backend

# Create a virtual environment
python -m venv .venv

# Activate the virtual environment
# On Windows:
.\.venv\Scripts\Activate.ps1
# On macOS/Linux:
# source .venv/bin/activate

# Install the dependencies
pip install -r requirements.txt

# Set up environment variables
copy .env.example .env

# Seed the database with initial teams, players, and user accounts
python seed.py

# Start the FastAPI server
uvicorn main:app --reload
```
The backend API will be running at `http://localhost:8000`.

---

### 2. Frontend Setup

The frontend provides the dashboard for both the Auctioneer and the Team Managers.

```powershell
# Open a new terminal and navigate to the frontend directory
cd frontend

# Install the dependencies
npm install

# Start the Vite development server
npm run dev
```
The frontend will be running at `http://localhost:5173`. It expects the backend to be at `http://localhost:8000` by default.

---

## Default Accounts

The system requires authentication. The `seed.py` script automatically creates the following default accounts. All accounts share the same password.

**Default Password:** `password`

### Auctioneer (Admin)
- **Username:** `admin`
- *Role:* Can start auctions, accept bids, and reject bids.

### Team Managers
- **Username:** `team1` *(Hyderabad Hawks)*
- **Username:** `team2` *(Delhi Dynamos)*
- **Username:** `team3` *(Mumbai Mariners)*
- **Username:** `team4` *(Chennai Chargers)*
- *Role:* Can place bids on active players using their remaining budget.

---

## Troubleshooting

- **Redis Connection Error**: Ensure Redis is running in the background. If using Docker, you can start it with `docker run -p 6379:6379 -d redis`.
- **WebSocket Reconnection**: If the backend goes down, the frontend will automatically attempt to reconnect using exponential backoff.
