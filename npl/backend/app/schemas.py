from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict


class Token(BaseModel):
    access_token: str
    token_type: str


class UserOut(BaseModel):
    id: int
    username: str
    role: str
    team_id: Optional[int] = None


class PlayerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    batting_strength: int
    bowling_strength: int
    base_price: int
    is_sold: bool
    team_id: Optional[int] = None


class TeamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    budget_remaining: int


class TeamWithRosterOut(TeamOut):
    players: list[PlayerOut]


class AuctionCurrentOut(BaseModel):
    status: str
    current_player_id: Optional[int] = None
    highest_bid: Optional[int] = None
    highest_bidder_team_id: Optional[int] = None


class AuctionStartIn(BaseModel):
    player_id: int


class PlaceBidIn(BaseModel):
    team_id: int
    amount: int


class AuctionDecisionOut(BaseModel):
    status: str
    player_id: Optional[int] = None
    team_id: Optional[int] = None
    final_price: Optional[int] = None
