"""API router for poker session endpoints."""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from api.schemas.sessions import (
    SessionCreate,
    SessionUpdate,
    SessionResponse,
    SessionListResponse,
    SessionStatsResponse,
    BankrollResponse,
    BankrollDataPoint,
    StakeStats,
    LocationStats,
)
from src.database import service

router = APIRouter()


def _parse_date(date_val):
    """Parse date from various formats."""
    if isinstance(date_val, str):
        # Parse ISO format and extract just the date
        return datetime.fromisoformat(date_val.replace("Z", "+00:00")).date()
    return date_val


def _session_to_response(session: dict) -> SessionResponse:
    """Convert database session dict to response model."""
    return SessionResponse(
        id=session["id"],
        date=_parse_date(session["date"]),
        stake_level=session["stake_level"],
        buy_in=session["buy_in"],
        cash_out=session["cash_out"],
        profit_loss=session["profit_loss"],
        duration_minutes=session["duration_minutes"],
        hands_played=session.get("hands_played"),
        location=session.get("location"),
        game_type=session["game_type"],
        notes=session.get("notes"),
        hourly_rate=session.get("hourly_rate"),
        created_at=session["created_at"],
    )


@router.get("", response_model=SessionListResponse)
async def list_sessions(
    days: int = Query(
        0, ge=0, le=3650, description="Days to look back (0 for all time)"
    ),
    stake_level: Optional[str] = None,
    game_type: Optional[str] = None,
    limit: int = Query(1000, ge=1, le=10000),
    user_id: int = Query(1, ge=1),
):
    """List poker sessions with optional filters."""
    sessions = service.get_poker_sessions(
        user_id=user_id,
        days=days,
        stake_level=stake_level,
        game_type=game_type,
        limit=limit,
    )
    return SessionListResponse(
        sessions=[_session_to_response(s) for s in sessions],
        total=len(sessions),
    )


@router.post("", response_model=SessionResponse)
async def create_session(
    session: SessionCreate,
    user_id: int = Query(1, ge=1),
):
    """Create a new poker session."""
    session_data = {
        "date": session.session_date,
        "stake_level": session.stake_level,
        "buy_in": session.buy_in,
        "cash_out": session.cash_out,
        "duration_minutes": session.duration_minutes,
        "hands_played": session.hands_played,
        "location": session.location,
        "game_type": session.game_type,
        "notes": session.notes,
    }
    session_id = service.save_poker_session(session_data, user_id=user_id)
    created = service.get_poker_session_by_id(session_id)
    if not created:
        raise HTTPException(status_code=500, detail="Failed to create session")
    return _session_to_response(created)


@router.get("/stats", response_model=SessionStatsResponse)
async def get_session_stats(
    days: int = Query(
        0, ge=0, le=3650, description="Days to look back (0 for all time)"
    ),
    stake_level: Optional[str] = None,
    user_id: int = Query(1, ge=1),
):
    """Get aggregated session statistics."""
    stats = service.get_session_stats(
        user_id=user_id,
        days=days,
        stake_level=stake_level,
    )

    # Service returns by_stake as dict keyed by stake name
    # Convert to list of StakeStats
    by_stake_dict = stats.get("by_stake", {})
    by_stake = []
    for stake_name, stake_data in by_stake_dict.items():
        sessions = stake_data.get("sessions", 0)
        profit = stake_data.get("profit", 0.0)
        hours = stake_data.get("hours", 0.0)
        hourly_rate = (profit / hours) if hours > 0 else 0.0
        by_stake.append(
            StakeStats(
                stake_level=stake_name,
                sessions=sessions,
                profit=profit,
                hours=hours,
                hourly_rate=hourly_rate,
            )
        )

    # Service returns by_location as dict keyed by location name
    # Convert to list of LocationStats
    by_location_dict = stats.get("by_location", {})
    by_location = []
    for loc_name, loc_data in by_location_dict.items():
        by_location.append(
            LocationStats(
                location=loc_name,
                sessions=loc_data.get("sessions", 0),
                profit=loc_data.get("profit", 0.0),
            )
        )

    return SessionStatsResponse(
        total_sessions=stats["total_sessions"],
        total_profit=stats["total_profit"],
        total_hours=stats["total_hours"],
        hourly_rate=stats["hourly_rate"],
        win_rate=stats["win_rate"],
        biggest_win=stats["biggest_win"],
        biggest_loss=stats["biggest_loss"],
        by_stake=by_stake,
        by_location=by_location,
    )


@router.get("/bankroll", response_model=BankrollResponse)
async def get_bankroll_data(
    days: int = Query(
        0, ge=0, le=3650, description="Days to look back (0 for all time)"
    ),
    user_id: int = Query(1, ge=1),
):
    """Get bankroll progression data for charts."""
    data = service.get_bankroll_data(user_id=user_id, days=days)

    # Service returns "profit" and "cumulative", map to schema names
    data_points = [
        BankrollDataPoint(
            date=dp["date"],
            cumulative_profit=dp["cumulative"],
            session_profit=dp["profit"],
        )
        for dp in data.get("data_points", [])
    ]

    return BankrollResponse(
        data_points=data_points,
        starting_bankroll=data.get("starting_bankroll", 0.0),
        current_bankroll=data.get("current_bankroll", 0.0),
    )


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(session_id: int):
    """Get a specific poker session by ID."""
    session = service.get_poker_session_by_id(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return _session_to_response(session)


@router.put("/{session_id}", response_model=SessionResponse)
async def update_session(
    session_id: int,
    updates: SessionUpdate,
    user_id: int = Query(1, ge=1),
):
    """Update a poker session."""
    # Filter out None values
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No updates provided")

    success = service.update_poker_session(session_id, update_data, user_id=user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")

    updated = service.get_poker_session_by_id(session_id)
    return _session_to_response(updated)


@router.delete("/{session_id}")
async def delete_session(
    session_id: int,
    user_id: int = Query(1, ge=1),
):
    """Delete a poker session."""
    success = service.delete_poker_session(session_id, user_id=user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": True, "id": session_id}
