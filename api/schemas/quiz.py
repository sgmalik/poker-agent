"""Pydantic schemas for quiz endpoints."""

from typing import Optional
from pydantic import BaseModel, Field


class QuizStartRequest(BaseModel):
    """Request to start a new quiz session."""

    topic: Optional[str] = Field(None, description="Filter by topic")
    difficulty: Optional[str] = Field(
        None, description="Filter by difficulty (easy, medium, hard)"
    )
    limit: int = Field(10, ge=1, le=50, description="Number of questions")
    shuffle: bool = Field(True, description="Shuffle questions")


class QuizStartResponse(BaseModel):
    """Response after starting a quiz session."""

    session_id: str = Field(..., description="Unique session identifier")
    total_questions: int = Field(..., description="Total questions in session")
    topic: Optional[str] = Field(None, description="Topic filter applied")
    difficulty: Optional[str] = Field(None, description="Difficulty filter applied")


class QuizQuestionResponse(BaseModel):
    """Current quiz question."""

    session_id: str = Field(..., description="Session identifier")
    question_id: str = Field(..., description="Question identifier")
    question_number: int = Field(..., description="Current question number (1-indexed)")
    total_questions: int = Field(..., description="Total questions in session")
    question: str = Field(..., description="The question text")
    options: list[str] = Field(..., description="Multiple choice options (A, B, C, D)")
    topic: str = Field(..., description="Question topic")
    difficulty: str = Field(..., description="Question difficulty")


class QuizAnswerRequest(BaseModel):
    """Request to submit an answer."""

    answer: str = Field(..., description="User's answer")


class QuizAnswerResponse(BaseModel):
    """Response after submitting an answer."""

    is_correct: bool = Field(..., description="Whether answer was correct")
    correct_answer: str = Field(..., description="The correct answer")
    explanation: str = Field(..., description="Explanation of the answer")
    time_taken: int = Field(..., description="Time taken in seconds")
    has_next: bool = Field(..., description="Whether there's another question")


class TopicStats(BaseModel):
    """Statistics for a specific topic."""

    topic: str
    total: int
    correct: int
    percentage: float


class QuizProgressResponse(BaseModel):
    """Current quiz session progress."""

    session_id: str
    current: int = Field(..., description="Current question number")
    total: int = Field(..., description="Total questions")
    answered: int = Field(..., description="Questions answered")
    correct: int = Field(..., description="Correct answers")
    incorrect: int = Field(..., description="Incorrect answers")
    percentage: float = Field(..., description="Current score percentage")
    by_topic: dict[str, TopicStats] = Field(default_factory=dict)


class IncorrectQuestion(BaseModel):
    """Details of an incorrectly answered question."""

    question_id: str
    question: str
    user_answer: str
    correct_answer: str
    explanation: str
    topic: str
    difficulty: str


class QuizResultsResponse(BaseModel):
    """Final quiz results."""

    session_id: str
    score: int = Field(..., description="Number of correct answers")
    total: int = Field(..., description="Total questions")
    percentage: float = Field(..., description="Score percentage")
    time_total: int = Field(..., description="Total time in seconds")
    by_topic: dict[str, TopicStats] = Field(default_factory=dict)
    by_difficulty: dict[str, TopicStats] = Field(default_factory=dict)
    incorrect_questions: list[IncorrectQuestion] = Field(default_factory=list)


class QuizStatsResponse(BaseModel):
    """Historical quiz statistics."""

    total_attempts: int
    correct: int
    percentage: float
    by_topic: dict[str, TopicStats] = Field(default_factory=dict)
    by_difficulty: dict[str, TopicStats] = Field(default_factory=dict)
    recent_sessions: list[dict] = Field(default_factory=list)
    study_leaks: list[dict] = Field(default_factory=list)
