# NPL Bidding System

Monorepo:
- `frontend/`: React + Vite + Tailwind
- `backend/`: FastAPI + SQLite (SQLAlchemy) + Redis + WebSockets

## Quickstart

### Backend

```powershell
cd ..
python -m venv .venv
.\.venv\Scripts\Activate.ps1
cd npl\backend
pip install -r requirements.txt
copy .env.example .env
python seed.py
uvicorn main:app --reload
```

Auction endpoints require Redis running at `REDIS_URL`.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend expects the backend at `http://localhost:8000` (see `vite.config.js`).
