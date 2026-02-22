"""API router for static data endpoints (offline caching)."""

from fastapi import APIRouter

from api.schemas.data import (
    RangesDataResponse,
    RangeData,
    QuizBankResponse,
    QuizQuestion,
)
from src.core.gto_charts import GTOCharts
from src.quiz.engine import QuizEngine

router = APIRouter()

# Initialize services
gto_charts = GTOCharts()


@router.get("/ranges", response_model=RangesDataResponse)
async def get_all_ranges():
    """Get complete ranges data for offline caching.

    Returns all GTO ranges with their matrices for PWA offline support.
    This endpoint should be cached aggressively by the client.
    """
    ranges = []

    for position in gto_charts.get_positions():
        for action in gto_charts.get_actions(position):
            range_data = gto_charts.get_range(position, action)
            if range_data:
                hands = range_data.get("hands", [])
                matrix = gto_charts.hands_to_matrix(hands)

                ranges.append(
                    RangeData(
                        position=position,
                        action=action,
                        hands=hands,
                        notation=range_data.get("notation", ""),
                        total_combos=range_data.get("total_combos", 0),
                        percentage=range_data.get("percentage", 0.0),
                        matrix=matrix,
                    )
                )

    return RangesDataResponse(ranges=ranges, version="1.0")


@router.get("/quiz-bank", response_model=QuizBankResponse)
async def get_quiz_bank():
    """Get complete quiz bank for offline caching.

    Returns all quiz questions for PWA offline support.
    This endpoint should be cached aggressively by the client.
    """
    engine = QuizEngine()

    # Load all questions
    engine.load_questions(limit=1000, shuffle=False)

    # Get all questions from the engine's internal storage
    # We need to access the raw question data
    questions = []

    # Get available topics and difficulties
    topics = engine.get_available_topics()
    difficulties = engine.get_available_difficulties()

    # Load questions for each topic/difficulty combination
    seen_ids = set()
    for topic in topics:
        for difficulty in difficulties:
            temp_engine = QuizEngine()
            temp_engine.load_questions(
                topic=topic, difficulty=difficulty, limit=100, shuffle=False
            )

            # Iterate through questions
            while True:
                q = temp_engine.get_current_question()
                if not q:
                    break

                if q["id"] not in seen_ids:
                    seen_ids.add(q["id"])
                    questions.append(
                        QuizQuestion(
                            id=q["id"],
                            question=q["question"],
                            answer=q["answer"],
                            explanation=q["explanation"],
                            topic=q["topic"],
                            difficulty=q["difficulty"],
                        )
                    )

                if not temp_engine.next_question():
                    break

    return QuizBankResponse(
        questions=questions,
        topics=topics,
        difficulties=difficulties,
        version="1.0",
    )
