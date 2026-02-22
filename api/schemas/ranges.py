"""Pydantic schemas for range endpoints."""

from pydantic import BaseModel, Field


class PositionActions(BaseModel):
    """Actions available for a position."""

    position: str = Field(..., description="Position name")
    actions: list[str] = Field(..., description="Available actions for this position")


class PositionsResponse(BaseModel):
    """Response listing all positions and their available actions."""

    positions: list[PositionActions] = Field(
        ..., description="All positions with actions"
    )


class RangeResponse(BaseModel):
    """Response with range data for a position/action."""

    position: str = Field(..., description="Position name")
    action: str = Field(..., description="Action type")
    hands: list[str] = Field(..., description="List of hands in range")
    notation: str = Field(..., description="Range notation string")
    total_combos: int = Field(..., description="Total hand combinations")
    percentage: float = Field(..., description="Percentage of all hands")


class RangeMatrixResponse(BaseModel):
    """Response with 13x13 matrix visualization."""

    position: str = Field(..., description="Position name")
    action: str = Field(..., description="Action type")
    matrix: list[list[bool]] = Field(..., description="13x13 matrix (True = in range)")
    labels: list[str] = Field(
        default=["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"],
        description="Row/column labels (ranks)",
    )
    total_combos: int = Field(..., description="Total hand combinations")
    percentage: float = Field(..., description="Percentage of all hands")
