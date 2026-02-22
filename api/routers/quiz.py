"""API router for quiz endpoints."""

import uuid
from dataclasses import dataclass
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from api.schemas.quiz import (
    QuizStartRequest,
    QuizStartResponse,
    QuizQuestionResponse,
    QuizAnswerRequest,
    QuizAnswerResponse,
    QuizProgressResponse,
    QuizResultsResponse,
    QuizStatsResponse,
    TopicStats,
    IncorrectQuestion,
)
from src.quiz.engine import QuizEngine
from src.database import service

router = APIRouter()


@dataclass
class QuizSession:
    """Container for quiz session with metadata."""

    engine: QuizEngine
    topic: Optional[str] = None  # Original topic filter selection
    difficulty: Optional[str] = None  # Original difficulty filter selection


# In-memory session storage for active quiz sessions
# In production, consider Redis or database-backed sessions
_quiz_sessions: dict[str, QuizSession] = {}


@router.post("/start", response_model=QuizStartResponse)
async def start_quiz(request: QuizStartRequest):
    """Start a new quiz session."""
    # Create a new quiz engine
    engine = QuizEngine()

    # Load questions with filters
    count = engine.load_questions(
        topic=request.topic,
        difficulty=request.difficulty,
        limit=request.limit,
        shuffle=request.shuffle,
    )

    if count == 0:
        raise HTTPException(
            status_code=400,
            detail="No questions found matching the specified criteria",
        )

    # Generate session ID and store with metadata
    session_id = str(uuid.uuid4())
    _quiz_sessions[session_id] = QuizSession(
        engine=engine,
        topic=request.topic,
        difficulty=request.difficulty,
    )

    return QuizStartResponse(
        session_id=session_id,
        total_questions=count,
        topic=request.topic,
        difficulty=request.difficulty,
    )


@router.get("/{session_id}/question", response_model=QuizQuestionResponse)
async def get_current_question(session_id: str):
    """Get the current question in a quiz session."""
    session = _quiz_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quiz session not found")

    question = session.engine.get_current_question()
    if not question:
        raise HTTPException(status_code=400, detail="No more questions")

    progress = session.engine.get_progress()

    return QuizQuestionResponse(
        session_id=session_id,
        question_id=question["id"],
        question_number=progress["current"],
        total_questions=progress["total"],
        question=question["question"],
        options=question.get("options", []),
        topic=question["topic"],
        difficulty=question["difficulty"],
    )


@router.post("/{session_id}/answer", response_model=QuizAnswerResponse)
async def submit_answer(
    session_id: str,
    request: QuizAnswerRequest,
    user_id: int = Query(1, ge=1),
):
    """Submit an answer for the current question."""
    session = _quiz_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quiz session not found")

    result = session.engine.submit_answer(request.answer)

    # Save the attempt immediately (question-by-question like TUI)
    if session.engine._answers:
        last_answer = session.engine._answers[-1]
        service.save_quiz_attempt(last_answer, user_id=user_id)

    # Check if there's a next question
    next_q = session.engine.next_question()
    has_next = next_q is not None

    return QuizAnswerResponse(
        is_correct=result["is_correct"],
        correct_answer=result["correct_answer"],
        explanation=result["explanation"],
        time_taken=result["time_taken"],
        has_next=has_next,
    )


@router.get("/{session_id}/progress", response_model=QuizProgressResponse)
async def get_progress(session_id: str):
    """Get current progress in a quiz session."""
    session = _quiz_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quiz session not found")

    progress = session.engine.get_progress()

    by_topic = {}
    for topic, stats in progress.get("by_topic", {}).items():
        by_topic[topic] = TopicStats(
            topic=topic,
            total=stats["total"],
            correct=stats["correct"],
            percentage=stats["percentage"],
        )

    return QuizProgressResponse(
        session_id=session_id,
        current=progress["current"],
        total=progress["total"],
        answered=progress["answered"],
        correct=progress["correct"],
        incorrect=progress["incorrect"],
        percentage=progress["percentage"],
        by_topic=by_topic,
    )


@router.get("/{session_id}/results", response_model=QuizResultsResponse)
async def get_results(
    session_id: str,
    save: bool = Query(True, description="Save results to database"),
    user_id: int = Query(1, ge=1),
):
    """Get final results after completing a quiz session."""
    session = _quiz_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quiz session not found")

    if not session.engine.is_complete():
        raise HTTPException(status_code=400, detail="Quiz not yet complete")

    results = session.engine.get_results()

    # Save to database if requested
    if save:
        # Use the original topic/difficulty from quiz setup, not derived from questions
        service.save_quiz_session(
            results=results,
            topic=session.topic,
            difficulty=session.difficulty,
            user_id=user_id,
            save_attempts=False,
        )

    by_topic = {}
    for topic, stats in results.get("by_topic", {}).items():
        total = stats["total"]
        correct = stats["correct"]
        percentage = (correct / total * 100) if total > 0 else 0.0
        by_topic[topic] = TopicStats(
            topic=topic,
            total=total,
            correct=correct,
            percentage=percentage,
        )

    by_difficulty = {}
    for diff, stats in results.get("by_difficulty", {}).items():
        total = stats["total"]
        correct = stats["correct"]
        percentage = (correct / total * 100) if total > 0 else 0.0
        by_difficulty[diff] = TopicStats(
            topic=diff,
            total=total,
            correct=correct,
            percentage=percentage,
        )

    incorrect_questions = [
        IncorrectQuestion(
            question_id=q["question_id"],
            question=q["question"],
            user_answer=q["user_answer"],
            correct_answer=q["correct_answer"],
            explanation=q["explanation"],
            topic=q["topic"],
            difficulty=q["difficulty"],
        )
        for q in results.get("incorrect_questions", [])
    ]

    # Clean up session
    del _quiz_sessions[session_id]

    return QuizResultsResponse(
        session_id=session_id,
        score=results["score"],
        total=results["total"],
        percentage=results["percentage"],
        time_total=results["time_total"],
        by_topic=by_topic,
        by_difficulty=by_difficulty,
        incorrect_questions=incorrect_questions,
    )


@router.delete("/{session_id}")
async def cancel_quiz(
    session_id: str,
    save: bool = Query(True, description="Save partial results before cancelling"),
    user_id: int = Query(1, ge=1),
):
    """Cancel a quiz session, optionally saving partial results."""
    session = _quiz_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Quiz session not found")

    answered = len(session.engine._answers)

    # Save partial session if requested (even with 0 answers to track abandoned quizzes)
    if save:
        results = session.engine.get_results()

        # Attempts already saved incrementally, just save the session summary
        # Use the original topic/difficulty from quiz setup
        service.save_quiz_session(
            results=results,
            topic=session.topic,
            difficulty=session.difficulty,
            user_id=user_id,
            save_attempts=False,
        )

    del _quiz_sessions[session_id]
    return {"cancelled": True, "session_id": session_id, "answers_saved": answered}


@router.get("/stats", response_model=QuizStatsResponse)
async def get_quiz_stats(
    topic: Optional[str] = None,
    days: int = Query(365, ge=1, le=3650),
    user_id: int = Query(1, ge=1),
):
    """Get historical quiz statistics."""
    stats = service.get_quiz_stats(user_id=user_id, topic=topic, days=days)
    recent = service.get_recent_sessions(user_id=user_id, limit=10)
    leaks = service.identify_study_leaks(user_id=user_id)

    by_topic = {}
    for topic_name, topic_stats in stats.get("by_topic", {}).items():
        by_topic[topic_name] = TopicStats(
            topic=topic_name,
            total=topic_stats["total"],
            correct=topic_stats["correct"],
            percentage=topic_stats["percentage"],
        )

    by_difficulty = {}
    for diff, diff_stats in stats.get("by_difficulty", {}).items():
        by_difficulty[diff] = TopicStats(
            topic=diff,
            total=diff_stats["total"],
            correct=diff_stats["correct"],
            percentage=diff_stats["percentage"],
        )

    return QuizStatsResponse(
        total_attempts=stats["total_attempts"],
        correct=stats["correct"],
        percentage=stats["percentage"],
        by_topic=by_topic,
        by_difficulty=by_difficulty,
        recent_sessions=recent,
        study_leaks=leaks,
    )


@router.get("/topics")
async def get_available_topics():
    """Get list of available quiz topics."""
    engine = QuizEngine()
    topics = engine.get_available_topics()
    return {"topics": topics}


@router.get("/difficulties")
async def get_available_difficulties():
    """Get list of available difficulty levels."""
    engine = QuizEngine()
    difficulties = engine.get_available_difficulties()
    return {"difficulties": difficulties}


@router.get("/count")
async def get_question_count(
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
):
    """Get count of questions matching criteria."""
    engine = QuizEngine()
    count = engine.get_question_count(topic=topic, difficulty=difficulty)
    return {"count": count, "topic": topic, "difficulty": difficulty}
