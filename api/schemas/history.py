"""Pydantic schemas for hand history endpoints."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class HandHistoryCreate(BaseModel):
    """Request to create a new hand history."""

    hero_hand: str = Field(..., description="Hero's hole cards (e.g., 'As Kh')")
    board: Optional[str] = Field(None, description="Board cards")
    position: Optional[str] = Field(None, description="Hero's position")
    action_summary: Optional[str] = Field(None, description="Summary of action")
    result: Optional[str] = Field(None, description="Result (won, lost, split)")
    stake_level: Optional[str] = Field(None, description="Stake level")
    pot_size: Optional[float] = Field(None, ge=0, description="Final pot size")
    tags: Optional[list[str]] = Field(None, description="Tags for categorization")
    notes: Optional[str] = Field(None, description="Hand notes")
    hand_text: Optional[str] = Field(None, description="Full hand history text")


class HandHistoryUpdate(BaseModel):
    """Request to update a hand history."""

    hero_hand: Optional[str] = None
    board: Optional[str] = None
    position: Optional[str] = None
    action_summary: Optional[str] = None
    result: Optional[str] = None
    stake_level: Optional[str] = None
    pot_size: Optional[float] = Field(None, ge=0)
    tags: Optional[list[str]] = None
    notes: Optional[str] = None
    hand_text: Optional[str] = None


class HandHistoryResponse(BaseModel):
    """Response with hand history data."""

    id: int
    hero_hand: str
    board: Optional[str] = None
    position: Optional[str] = None
    action_summary: Optional[str] = None
    result: Optional[str] = None
    stake_level: Optional[str] = None
    pot_size: Optional[float] = None
    tags: list[str] = Field(default_factory=list)
    notes: Optional[str] = None
    hand_text: Optional[str] = None
    street: str = Field(..., description="Last street (preflop, flop, turn, river)")
    created_at: datetime


class HandHistoryListResponse(BaseModel):
    """Response with list of hand histories."""

    hands: list[HandHistoryResponse]
    total: int


class PositionStats(BaseModel):
    """Statistics by position."""

    position: str
    total: int
    wins: int
    losses: int
    win_rate: float


class TagStats(BaseModel):
    """Statistics by tag."""

    tag: str
    count: int


class HandHistoryStatsResponse(BaseModel):
    """Aggregated hand history statistics."""

    total_hands: int
    wins: int
    losses: int
    splits: int
    win_rate: float
    by_position: list[PositionStats] = Field(default_factory=list)
    by_tag: list[TagStats] = Field(default_factory=list)
    common_tags: list[str] = Field(default_factory=list)
