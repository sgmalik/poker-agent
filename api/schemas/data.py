"""Pydantic schemas for static data endpoints (offline caching)."""

from pydantic import BaseModel, Field


class RangeData(BaseModel):
    """Complete range data for a position/action."""

    position: str
    action: str
    hands: list[str]
    notation: str
    total_combos: int
    percentage: float
    matrix: list[list[bool]]


class RangesDataResponse(BaseModel):
    """Complete ranges data for offline caching."""

    ranges: list[RangeData] = Field(..., description="All ranges")
    version: str = Field("1.0", description="Data version for cache invalidation")


class QuizQuestion(BaseModel):
    """Single quiz question."""

    id: str
    question: str
    answer: str
    explanation: str
    topic: str
    difficulty: str


class QuizBankResponse(BaseModel):
    """Complete quiz bank for offline caching."""

    questions: list[QuizQuestion] = Field(..., description="All quiz questions")
    topics: list[str] = Field(..., description="Available topics")
    difficulties: list[str] = Field(..., description="Available difficulties")
    version: str = Field("1.0", description="Data version for cache invalidation")
