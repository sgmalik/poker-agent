"""API router for GTO range endpoints."""

from fastapi import APIRouter, HTTPException

from api.schemas.ranges import (
    PositionsResponse,
    PositionActions,
    RangeResponse,
    RangeMatrixResponse,
)
from src.core.gto_charts import GTOCharts

router = APIRouter()

# Initialize GTO charts
gto_charts = GTOCharts()


@router.get("/positions", response_model=PositionsResponse)
async def get_positions():
    """Get all available positions and their actions.

    Returns a list of positions (UTG, UTG1, MP, CO, BTN, SB, BB)
    with the available actions for each position.
    """
    positions = gto_charts.get_positions()
    result = []
    for pos in positions:
        actions = gto_charts.get_actions(pos)
        result.append(PositionActions(position=pos, actions=actions))
    return PositionsResponse(positions=result)


@router.get("/{position}/{action}", response_model=RangeResponse)
async def get_range(position: str, action: str):
    """Get GTO range for a position and action.

    Returns the list of hands, range notation, combo count, and percentage.
    """
    # Don't lowercase action - it contains position names like "3bet_vs_HJ"
    range_data = gto_charts.get_range(position.upper(), action)
    if range_data is None:
        raise HTTPException(
            status_code=404,
            detail=f"Range not found for position '{position}' and action '{action}'",
        )

    return RangeResponse(
        position=position.upper(),
        action=action,
        hands=range_data.get("hands", []),
        notation=range_data.get("notation", ""),
        total_combos=range_data.get("total_combos", 0),
        percentage=range_data.get("percentage", 0.0),
    )


@router.get("/{position}/{action}/matrix", response_model=RangeMatrixResponse)
async def get_range_matrix(position: str, action: str):
    """Get 13x13 matrix visualization for a range.

    Returns a boolean matrix where True indicates the hand is in the range.
    Row/column labels are ranks from A to 2.
    Above diagonal = suited, below diagonal = offsuit, diagonal = pairs.
    """
    # Don't lowercase action - it contains position names like "3bet_vs_HJ"
    range_data = gto_charts.get_range(position.upper(), action)
    if range_data is None:
        raise HTTPException(
            status_code=404,
            detail=f"Range not found for position '{position}' and action '{action}'",
        )

    # Get the matrix representation
    hands = range_data.get("hands", [])
    matrix = gto_charts.hands_to_matrix(hands)

    return RangeMatrixResponse(
        position=position.upper(),
        action=action,
        matrix=matrix,
        labels=["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"],
        total_combos=range_data.get("total_combos", 0),
        percentage=range_data.get("percentage", 0.0),
    )
