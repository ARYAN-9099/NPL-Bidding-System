from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Team
from ..schemas import TeamWithRosterOut

router = APIRouter(prefix="/teams", tags=["teams"])


@router.get("", response_model=list[TeamWithRosterOut])
def list_teams(db: Session = Depends(get_db)) -> list[Team]:
    return db.query(Team).options(selectinload(Team.players)).order_by(Team.id).all()
