"""Pydantic schemas for hand evaluation endpoints."""

from typing import Optional, Any
from pydantic import BaseModel, Field


class EvaluateRequest(BaseModel):
    """Request for hand evaluation."""

    hero_hand: str = Field(..., description="Hero's hole cards (e.g., 'As Kh')")
    board: str = Field("", description="Community cards (e.g., 'Qh Jh 2c')")


class EvaluateResponse(BaseModel):
    """Response from hand evaluation."""

    hand_class: str = Field(..., description="Hand classification (e.g., 'Flush')")
    rank: int = Field(..., description="Hand rank (lower is better, 1 = royal flush)")
    description: str = Field(..., description="Human-readable description")


class EquityRequest(BaseModel):
    """Request for equity calculation."""

    hero_hand: str = Field(..., description="Hero's hole cards")
    villain_hand: str = Field(..., description="Villain's hole cards")
    board: str = Field("", description="Community cards (optional)")
    iterations: int = Field(
        10000, ge=100, le=100000, description="Monte Carlo iterations"
    )


class EquityResponse(BaseModel):
    """Response from equity calculation."""

    hero_equity: float = Field(..., description="Hero's equity percentage")
    villain_equity: float = Field(..., description="Villain's equity percentage")
    hero_wins: int = Field(..., description="Number of hero wins")
    villain_wins: int = Field(..., description="Number of villain wins")
    ties: int = Field(..., description="Number of ties")
    iterations: int = Field(..., description="Total iterations run")


class AnalyzeRequest(BaseModel):
    """Request for comprehensive spot analysis."""

    hero_hand: str = Field(..., description="Hero's hole cards")
    board: str = Field(..., description="Community cards")
    pot_size: Optional[float] = Field(None, ge=0, description="Current pot size")
    bet_to_call: Optional[float] = Field(None, ge=0, description="Bet amount to call")
    effective_stack: Optional[float] = Field(
        None, ge=0, description="Effective stack size"
    )
    villain_range: Optional[str] = Field(None, description="Villain's range notation")


class PotOdds(BaseModel):
    """Pot odds information."""

    percentage: float = Field(..., description="Pot odds as percentage")
    ratio: str = Field(..., description="Pot odds as ratio (e.g., '2.0:1')")
    required_equity: float = Field(..., description="Required equity to call")


class ImpliedOdds(BaseModel):
    """Implied odds information."""

    percentage: float = Field(..., description="Implied odds percentage")
    ratio: str = Field(..., description="Implied odds ratio")
    estimated_future_winnings: float = Field(
        ..., description="Estimated future pot size"
    )


class EVAnalysis(BaseModel):
    """Expected value analysis."""

    call: float = Field(..., description="EV of calling")
    fold: float = Field(0.0, description="EV of folding (always 0)")
    note: str = Field("", description="Additional notes")


class Recommendation(BaseModel):
    """Action recommendation."""

    action: str = Field(
        ..., description="Recommended action (CALL, FOLD, RAISE, ANALYZE)"
    )
    confidence: str = Field(..., description="Confidence level (high, medium, low)")
    reasoning: list[str] = Field(default_factory=list, description="Reasoning points")


class HandStrength(BaseModel):
    """Hand strength information."""

    hand_class: str = Field(..., alias="class", serialization_alias="class")
    rank: int
    description: str

    model_config = {"populate_by_name": True}


class AnalyzeResponse(BaseModel):
    """Response from comprehensive spot analysis."""

    hand_strength: HandStrength = Field(..., description="Current hand strength")
    outs: dict[str, Any] = Field(default_factory=dict, description="Outs by draw type")
    out_count: float = Field(..., description="Total out count")
    equity: float = Field(..., description="Estimated equity percentage")
    pot_odds: Optional[PotOdds] = Field(None, description="Pot odds if bet provided")
    implied_odds: Optional[ImpliedOdds] = Field(
        None, description="Implied odds estimate"
    )
    spr: Optional[float] = Field(None, description="Stack-to-pot ratio")
    spr_category: Optional[str] = Field(None, description="SPR category")
    ev: Optional[EVAnalysis] = Field(None, description="EV analysis")
    recommendation: Recommendation = Field(..., description="Action recommendation")

    model_config = {"populate_by_name": True}
