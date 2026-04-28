from __future__ import annotations

import random

from app.database import SessionLocal, engine
from app.models import Base, Player, Team, TeamManager


def main() -> None:
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        if db.query(Player).count() > 0:
            print("Seed skipped: players already exist")
            return

        teams = [
            Team(name="Hyderabad Hawks", budget_remaining=100_000_000),
            Team(name="Delhi Dynamos", budget_remaining=100_000_000),
            Team(name="Mumbai Mariners", budget_remaining=100_000_000),
            Team(name="Chennai Chargers", budget_remaining=100_000_000),
        ]
        db.add_all(teams)
        db.flush()

        managers = [
            TeamManager(team_id=teams[0].id, name="Manager A"),
            TeamManager(team_id=teams[1].id, name="Manager B"),
            TeamManager(team_id=teams[2].id, name="Manager C"),
            TeamManager(team_id=teams[3].id, name="Manager D"),
        ]
        db.add_all(managers)

        from app.auth import get_password_hash
        from app.models import User
        users = [
            User(username="admin", password_hash=get_password_hash("password"), role="auctioneer"),
            User(username="team1", password_hash=get_password_hash("password"), role="team_manager", team_id=teams[0].id),
            User(username="team2", password_hash=get_password_hash("password"), role="team_manager", team_id=teams[1].id),
            User(username="team3", password_hash=get_password_hash("password"), role="team_manager", team_id=teams[2].id),
            User(username="team4", password_hash=get_password_hash("password"), role="team_manager", team_id=teams[3].id),
        ]
        db.add_all(users)

        rng = random.Random(42)
        players: list[Player] = []
        roles = ["Batter", "Bowler", "All-rounder"]
        for i in range(1, 21):
            role = roles[(i - 1) % len(roles)]
            players.append(
                Player(
                    name=f"Player {i} ({role})",
                    batting_strength=rng.randint(40, 95),
                    bowling_strength=rng.randint(40, 95),
                    base_price=rng.choice([2_000_000, 3_000_000, 5_000_000, 8_000_000, 10_000_000]),
                    is_sold=False,
                )
            )
        db.add_all(players)
        db.commit()
        print("Seed complete: 4 teams, 4 managers, 20 players")
    finally:
        db.close()


if __name__ == "__main__":
    main()
