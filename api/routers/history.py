"""API router for hand history endpoints."""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from api.schemas.history import (
    HandHistoryCreate,
    HandHistoryUpdate,
    HandHistoryResponse,
    HandHistoryListResponse,
    HandHistoryStatsResponse,
    PositionStats,
    TagStats,
)
from src.database import service

router = APIRouter()


def _history_to_response(hand: dict) -> HandHistoryResponse:
    """Convert database hand dict to response model."""
    # Handle tags - may be string or list
    tags = hand.get("tags", [])
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",") if t.strip()]

    # Determine street from board
    board = hand.get("board", "")
    if not board:
        street = "preflop"
    else:
        cards = board.strip().split()
        if len(cards) <= 3:
            street = "flop"
        elif len(cards) == 4:
            street = "turn"
        else:
            street = "river"

    return HandHistoryResponse(
        id=hand["id"],
        hero_hand=hand["hero_hand"],
        board=hand.get("board"),
        position=hand.get("position"),
        action_summary=hand.get("action_summary"),
        result=hand.get("result"),
        stake_level=hand.get("stake_level"),
        pot_size=hand.get("pot_size"),
        tags=tags,
        notes=hand.get("notes"),
        hand_text=hand.get("hand_text"),
        street=street,
        created_at=hand["created_at"],
    )


@router.get("", response_model=HandHistoryListResponse)
async def list_hand_histories(
    days: int = Query(365, ge=1, le=3650),
    tags: Optional[str] = Query(None, description="Comma-separated tags"),
    result: Optional[str] = None,
    position: Optional[str] = None,
    stake_level: Optional[str] = None,
    limit: int = Query(100, ge=1, le=1000),
    user_id: int = Query(1, ge=1),
):
    """List hand histories with optional filters."""
    tag_list = None
    if tags:
        tag_list = [t.strip() for t in tags.split(",")]

    hands = service.get_hand_histories(
        user_id=user_id,
        days=days,
        tags=tag_list,
        result=result,
        position=position,
        stake_level=stake_level,
        limit=limit,
    )
    return HandHistoryListResponse(
        hands=[_history_to_response(h) for h in hands],
        total=len(hands),
    )


@router.post("", response_model=HandHistoryResponse)
async def create_hand_history(
    hand: HandHistoryCreate,
    user_id: int = Query(1, ge=1),
):
    """Create a new hand history entry."""
    hand_data = {
        "hero_hand": hand.hero_hand,
        "board": hand.board,
        "position": hand.position,
        "action_summary": hand.action_summary,
        "result": hand.result,
        "stake_level": hand.stake_level,
        "pot_size": hand.pot_size,
        "tags": ",".join(hand.tags) if hand.tags else None,
        "notes": hand.notes,
        "hand_text": hand.hand_text,
    }
    hand_id = service.save_hand_history(hand_data, user_id=user_id)
    created = service.get_hand_history_by_id(hand_id, user_id=user_id)
    if not created:
        raise HTTPException(status_code=500, detail="Failed to create hand history")
    return _history_to_response(created)


@router.get("/stats", response_model=HandHistoryStatsResponse)
async def get_hand_history_stats(
    days: int = Query(365, ge=1, le=3650),
    user_id: int = Query(1, ge=1),
):
    """Get aggregated hand history statistics."""
    stats = service.get_hand_history_stats(user_id=user_id, days=days)

    # Service returns by_position as dict keyed by position name
    # Convert to list of PositionStats
    by_position_dict = stats.get("by_position", {})
    by_position = []
    for pos_name, pos_data in by_position_dict.items():
        total = pos_data.get("total", 0)
        wins = pos_data.get("won", 0)
        losses = pos_data.get("lost", 0)
        win_rate = (wins / total * 100) if total > 0 else 0.0
        by_position.append(
            PositionStats(
                position=pos_name,
                total=total,
                wins=wins,
                losses=losses,
                win_rate=win_rate,
            )
        )

    # Service returns by_tag as dict keyed by tag name
    # Convert to list of TagStats
    by_tag_dict = stats.get("by_tag", {})
    by_tag = []
    for tag_name, tag_data in by_tag_dict.items():
        count = tag_data.get("total", 0) if isinstance(tag_data, dict) else tag_data
        by_tag.append(TagStats(tag=tag_name, count=count))

    return HandHistoryStatsResponse(
        total_hands=stats["total_hands"],
        wins=stats["wins"],
        losses=stats["losses"],
        splits=stats["splits"],
        win_rate=stats["win_rate"],
        by_position=by_position,
        by_tag=by_tag,
        common_tags=stats.get("common_tags", []),
    )


@router.get("/tags")
async def get_all_tags(user_id: int = Query(1, ge=1)):
    """Get all unique tags used in hand histories."""
    tags = service.get_all_tags(user_id=user_id)
    return {"tags": tags}


@router.get("/export")
async def export_hand_histories(
    days: int = Query(365, ge=1, le=3650),
    format: str = Query("json", pattern="^(json|csv)$"),
    user_id: int = Query(1, ge=1),
):
    """Export hand histories in JSON or CSV format."""
    data = service.export_hand_histories(user_id=user_id, days=days, format=format)
    return {"format": format, "data": data}


@router.post("/import")
async def import_hand_histories(
    data: str,
    format: str = Query("json", pattern="^(json|csv)$"),
    user_id: int = Query(1, ge=1),
):
    """Import hand histories from JSON or CSV data."""
    count = service.import_hand_histories(data=data, format=format, user_id=user_id)
    return {"imported": count}


@router.get("/{hand_id}", response_model=HandHistoryResponse)
async def get_hand_history(
    hand_id: int,
    user_id: int = Query(1, ge=1),
):
    """Get a specific hand history by ID."""
    hand = service.get_hand_history_by_id(hand_id, user_id=user_id)
    if not hand:
        raise HTTPException(status_code=404, detail="Hand history not found")
    return _history_to_response(hand)


@router.put("/{hand_id}", response_model=HandHistoryResponse)
async def update_hand_history(
    hand_id: int,
    updates: HandHistoryUpdate,
    user_id: int = Query(1, ge=1),
):
    """Update a hand history entry."""
    # Filter out None values and handle tags
    update_data = {}
    for k, v in updates.model_dump().items():
        if v is not None:
            if k == "tags":
                update_data[k] = ",".join(v) if v else None
            else:
                update_data[k] = v

    if not update_data:
        raise HTTPException(status_code=400, detail="No updates provided")

    success = service.update_hand_history(hand_id, update_data, user_id=user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Hand history not found")

    updated = service.get_hand_history_by_id(hand_id, user_id=user_id)
    return _history_to_response(updated)


@router.delete("/{hand_id}")
async def delete_hand_history(
    hand_id: int,
    user_id: int = Query(1, ge=1),
):
    """Delete a hand history entry."""
    success = service.delete_hand_history(hand_id, user_id=user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Hand history not found")
    return {"deleted": True, "id": hand_id}
