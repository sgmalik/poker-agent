"""API router for hand evaluation endpoints."""

from fastapi import APIRouter, HTTPException

from api.schemas.hands import (
    EvaluateRequest,
    EvaluateResponse,
    EquityRequest,
    EquityResponse,
    AnalyzeRequest,
    AnalyzeResponse,
)
from src.core.hand_evaluator import HandEvaluator, EquityCalculator
from src.core.spot_analyzer import SpotAnalyzer

router = APIRouter()

# Initialize evaluators
hand_evaluator = HandEvaluator()
equity_calculator = EquityCalculator()
spot_analyzer = SpotAnalyzer()


@router.post("/evaluate", response_model=EvaluateResponse)
async def evaluate_hand(request: EvaluateRequest):
    """Evaluate hand strength.

    Returns the hand classification, rank, and description.
    Lower rank is better (1 = royal flush).
    """
    try:
        result = hand_evaluator.evaluate(request.hero_hand, request.board)
        return EvaluateResponse(
            hand_class=result["hand_class"],
            rank=result["rank"],
            description=result["description"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Evaluation error: {str(e)}")


@router.post("/equity", response_model=EquityResponse)
async def calculate_equity(request: EquityRequest):
    """Calculate equity between two hands.

    Uses Monte Carlo simulation to estimate win/loss/tie percentages.
    """
    try:
        result = equity_calculator.calculate(
            hero_hand=request.hero_hand,
            villain_hand=request.villain_hand,
            board=request.board,
            iterations=request.iterations,
        )
        return EquityResponse(
            hero_equity=result["hero_equity"],
            villain_equity=result["villain_equity"],
            hero_wins=result["hero_wins"],
            villain_wins=result["villain_wins"],
            ties=result["ties"],
            iterations=result["iterations"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Equity calculation error: {str(e)}"
        )


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_spot(request: AnalyzeRequest):
    """Comprehensive spot analysis.

    Analyzes hand strength, outs, equity, pot odds, implied odds,
    SPR, EV, and provides action recommendations.
    """
    try:
        result = spot_analyzer.analyze(
            hero_hand=request.hero_hand,
            board=request.board,
            pot_size=request.pot_size,
            bet_to_call=request.bet_to_call,
            effective_stack=request.effective_stack,
            villain_range=request.villain_range,
        )

        # Transform the result to match our schema
        # Handle the nested hand_strength which uses 'class' key
        hand_strength = result.get("hand_strength", {})
        if "class" in hand_strength:
            hand_strength["hand_class"] = hand_strength.pop("class")

        return AnalyzeResponse(
            hand_strength=hand_strength,
            outs=result.get("outs", {}),
            out_count=result.get("out_count", 0),
            equity=result.get("equity", 0.0),
            pot_odds=result.get("pot_odds"),
            implied_odds=result.get("implied_odds"),
            spr=result.get("spr"),
            spr_category=result.get("spr_category"),
            ev=result.get("ev"),
            recommendation=result.get(
                "recommendation",
                {"action": "ANALYZE", "confidence": "low", "reasoning": []},
            ),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis error: {str(e)}")
