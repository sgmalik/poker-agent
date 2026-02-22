"""Pydantic schemas for poker session endpoints."""

from datetime import date as DateType, datetime
from typing import Optional
from pydantic import BaseModel, Field


class SessionCreate(BaseModel):
    """Request to create a new poker session."""

    session_date: DateType = Field(..., alias="date", description="Session date")
    stake_level: str = Field(..., description="Stake level (e.g., '1/2', '2/5')")
    buy_in: float = Field(..., ge=0, description="Buy-in amount")
    cash_out: float = Field(..., ge=0, description="Cash-out amount")
    duration_minutes: int = Field(..., ge=0, description="Session duration in minutes")
    hands_played: Optional[int] = Field(
        None, ge=0, description="Number of hands played"
    )
    location: Optional[str] = Field(None, description="Casino/location name")
    game_type: str = Field("NL Hold'em", description="Game type")
    notes: Optional[str] = Field(None, description="Session notes")

    model_config = {"populate_by_name": True}


class SessionUpdate(BaseModel):
    """Request to update a poker session."""

    session_date: Optional[DateType] = Field(None, alias="date")
    stake_level: Optional[str] = None
    buy_in: Optional[float] = Field(None, ge=0)
    cash_out: Optional[float] = Field(None, ge=0)
    duration_minutes: Optional[int] = Field(None, ge=0)
    hands_played: Optional[int] = Field(None, ge=0)
    location: Optional[str] = None
    game_type: Optional[str] = None
    notes: Optional[str] = None

    model_config = {"populate_by_name": True}


class SessionResponse(BaseModel):
    """Response with poker session data."""

    id: int
    session_date: DateType = Field(..., alias="date")
    stake_level: str
    buy_in: float
    cash_out: float
    profit_loss: float = Field(..., description="Calculated profit/loss")
    duration_minutes: int
    hands_played: Optional[int] = None
    location: Optional[str] = None
    game_type: str
    notes: Optional[str] = None
    hourly_rate: Optional[float] = Field(None, description="Calculated $/hr")
    created_at: datetime

    model_config = {"populate_by_name": True}


class SessionListResponse(BaseModel):
    """Response with list of poker sessions."""

    sessions: list[SessionResponse]
    total: int


class StakeStats(BaseModel):
    """Statistics by stake level."""

    stake_level: str
    sessions: int
    profit: float
    hours: float
    hourly_rate: float


class LocationStats(BaseModel):
    """Statistics by location."""

    location: str
    sessions: int
    profit: float


class SessionStatsResponse(BaseModel):
    """Aggregated session statistics."""

    total_sessions: int
    total_profit: float
    total_hours: float
    hourly_rate: float
    win_rate: float = Field(..., description="Percentage of winning sessions")
    biggest_win: float
    biggest_loss: float
    by_stake: list[StakeStats] = Field(default_factory=list)
    by_location: list[LocationStats] = Field(default_factory=list)


class BankrollDataPoint(BaseModel):
    """Single data point for bankroll chart."""

    point_date: DateType = Field(..., alias="date")
    cumulative_profit: float
    session_profit: float

    model_config = {"populate_by_name": True}


class BankrollResponse(BaseModel):
    """Bankroll progression data for charts."""

    data_points: list[BankrollDataPoint]
    starting_bankroll: float = Field(0.0, description="Starting point")
    current_bankroll: float = Field(..., description="Current total")
