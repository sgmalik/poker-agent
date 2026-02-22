# API Module Documentation

## Overview

The API module (`api/`) implements the FastAPI backend that exposes the core poker logic as REST and WebSocket endpoints. It wraps existing Python business logic from `src/core/`, `src/quiz/`, and `src/database/` to provide a web-accessible interface.

**Key Insight:** The API layer does NOT contain business logic. It only:
1. Receives HTTP/WebSocket requests
2. Validates input using Pydantic schemas
3. Calls existing core/database functions
4. Formats responses using Pydantic schemas

---

## Module Structure

```
api/
├── __init__.py           # Module initialization
├── main.py               # FastAPI app setup, CORS, router mounting
├── schemas/              # Pydantic request/response models
│   ├── __init__.py
│   ├── hands.py          # Hand evaluation schemas
│   ├── ranges.py         # Range/position schemas
│   ├── quiz.py           # Quiz session schemas
│   ├── sessions.py       # Poker session schemas
│   ├── history.py        # Hand history schemas
│   └── data.py           # Static data schemas
└── routers/              # API endpoint handlers
    ├── __init__.py
    ├── hands.py          # POST /api/hands/*
    ├── ranges.py         # GET /api/ranges/*
    ├── quiz.py           # /api/quiz/* endpoints
    ├── sessions.py       # /api/sessions/* CRUD
    ├── history.py        # /api/history/* CRUD
    ├── data.py           # /api/data/* static data
    └── chat.py           # WebSocket /api/chat/ws
```

---

## File: main.py

### Purpose
Entry point for the FastAPI application. Sets up CORS, mounts routers, and defines lifecycle events.

### Key Components

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from api.routers import hands, ranges, quiz, sessions, history, data, chat

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle management."""
    # Startup: Initialize database, load data
    yield
    # Shutdown: Cleanup resources

app = FastAPI(
    title="Poker Coach API",
    description="API for poker coaching application",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers with prefixes
app.include_router(hands.router, prefix="/api/hands", tags=["hands"])
app.include_router(ranges.router, prefix="/api/ranges", tags=["ranges"])
app.include_router(quiz.router, prefix="/api/quiz", tags=["quiz"])
app.include_router(sessions.router, prefix="/api/sessions", tags=["sessions"])
app.include_router(history.router, prefix="/api/history", tags=["history"])
app.include_router(data.router, prefix="/api/data", tags=["data"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}
```

### Running the API

```bash
# Development (auto-reload)
uv run uvicorn api.main:app --reload --port 8000

# Production
uv run uvicorn api.main:app --host 0.0.0.0 --port 8000
```

---

## Schemas (Pydantic Models)

### Purpose
Define the shape of request/response data with validation.

### Schema Pattern

```python
# api/schemas/hands.py
from pydantic import BaseModel, Field
from typing import Optional

class EvaluateRequest(BaseModel):
    """Request to evaluate a poker hand."""
    hero_hand: str = Field(..., description="Hero's hole cards (e.g., 'As Kh')")
    board: Optional[str] = Field(None, description="Community cards")

class EvaluateResponse(BaseModel):
    """Response with hand evaluation."""
    hero_hand: str
    board: Optional[str]
    hand_rank: str
    hand_description: str
    rank_class: int
```

### Key Schemas by Router

| Router | Request Schemas | Response Schemas |
|--------|-----------------|------------------|
| hands | `EvaluateRequest`, `EquityRequest`, `AnalyzeRequest` | `EvaluateResponse`, `EquityResponse`, `AnalyzeResponse` |
| ranges | - | `PositionsResponse`, `RangeResponse`, `RangeMatrixResponse` |
| quiz | `QuizStartRequest`, `QuizAnswerRequest` | `QuizStartResponse`, `QuizQuestionResponse`, `QuizAnswerResponse`, `QuizResultsResponse` |
| sessions | `SessionCreate`, `SessionUpdate` | `SessionResponse`, `SessionListResponse`, `SessionStatsResponse`, `BankrollResponse` |
| history | `HandHistoryCreate`, `HandHistoryUpdate` | `HandHistoryResponse`, `HandHistoryListResponse`, `HandHistoryStatsResponse` |
| data | - | `RangesDataResponse`, `QuizBankResponse` |

### Common Gotchas

**Date field naming:**
```python
# BAD - field name conflicts with type
date: date  # Pydantic error!

# GOOD - use alias
from datetime import date as DateType
session_date: DateType = Field(..., alias="date")

class Config:
    populate_by_name = True
```

---

## Routers (Endpoint Handlers)

### Router Pattern

```python
# api/routers/hands.py
from fastapi import APIRouter, HTTPException
from api.schemas.hands import EvaluateRequest, EvaluateResponse
from src.core.hand_evaluator import HandEvaluator

router = APIRouter()
evaluator = HandEvaluator()

@router.post("/evaluate", response_model=EvaluateResponse)
async def evaluate_hand(request: EvaluateRequest):
    """Evaluate a poker hand strength."""
    try:
        result = evaluator.evaluate(request.hero_hand, request.board)
        return EvaluateResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
```

### Router: hands.py

**Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| POST | `/evaluate` | Hand strength evaluation |
| POST | `/equity` | Monte Carlo equity calculation |
| POST | `/analyze` | Comprehensive spot analysis |

**Core Integration:**
```python
from src.core.hand_evaluator import HandEvaluator
from src.core.equity_calculator import EquityCalculator
from src.core.spot_analyzer import SpotAnalyzer
```

### Router: ranges.py

**Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/positions` | List all positions with actions |
| GET | `/{position}/{action}` | Get GTO range |
| GET | `/{position}/{action}/matrix` | Get 13x13 matrix |

**Core Integration:**
```python
from src.core.gto_charts import GTOCharts
gto_charts = GTOCharts()
```

**Important:** Don't lowercase the `action` parameter - it contains position names like "3bet_vs_HJ".

### Router: quiz.py

**Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| POST | `/start` | Start quiz session |
| GET | `/{session_id}/question` | Get current question |
| POST | `/{session_id}/answer` | Submit answer |
| GET | `/{session_id}/results` | Get final results |
| DELETE | `/{session_id}` | Cancel quiz |
| GET | `/stats` | Historical statistics |
| GET | `/topics` | Available topics |
| GET | `/difficulties` | Available difficulties |

**Core Integration:**
```python
from src.quiz.engine import QuizEngine
from src.database import service

# In-memory session storage
_quiz_sessions: dict[str, QuizEngine] = {}
```

### Router: sessions.py

**Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/` | List sessions |
| POST | `/` | Create session |
| GET | `/stats` | Aggregated statistics |
| GET | `/bankroll` | Bankroll progression |
| GET | `/{id}` | Get session by ID |
| PUT | `/{id}` | Update session |
| DELETE | `/{id}` | Delete session |

**Database Integration:**
```python
from src.database import service

# All CRUD through service layer
sessions = service.get_poker_sessions(user_id=user_id, days=days)
session_id = service.save_poker_session(session_data, user_id=user_id)
```

**Data Transformation:**
The service returns dicts keyed by name (e.g., `{"NL50": {"sessions": 5}}`), but the API returns lists. Transform:
```python
# Service returns dict
by_stake_dict = stats.get("by_stake", {})

# Convert to list for API
by_stake = []
for stake_name, stake_data in by_stake_dict.items():
    by_stake.append(StakeStats(
        stake_level=stake_name,
        sessions=stake_data["sessions"],
        ...
    ))
```

### Router: history.py

**Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/` | List hand histories |
| POST | `/` | Create hand history |
| GET | `/stats` | Statistics |
| GET | `/tags` | All unique tags |
| GET | `/{id}` | Get by ID |
| PUT | `/{id}` | Update |
| DELETE | `/{id}` | Delete |

### Router: data.py

**Endpoints:**
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/ranges` | Complete GTO ranges (for offline caching) |
| GET | `/quiz-bank` | Complete quiz bank (for offline caching) |

**Purpose:** These endpoints return ALL data at once for the PWA to cache in IndexedDB for offline use.

### Router: chat.py (WebSocket)

**Endpoint:**
| Protocol | Path | Purpose |
|----------|------|---------|
| WebSocket | `/ws` | Real-time AI coach chat |

**Implementation:**
```python
from fastapi import WebSocket, WebSocketDisconnect
from src.agent.coach import PokerCoachAgent

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    agent = PokerCoachAgent()

    # Send greeting
    await websocket.send_json({
        "type": "greeting",
        "content": agent.greeting
    })

    try:
        while True:
            data = await websocket.receive_json()

            if data["type"] == "message":
                # Send thinking indicator
                await websocket.send_json({"type": "thinking"})

                # Get AI response
                response = await agent.chat(data["content"])

                await websocket.send_json({
                    "type": "response",
                    "content": response.content,
                    "tool_calls": response.tool_calls,
                    "token_usage": response.token_usage
                })

            elif data["type"] == "clear":
                agent.clear_history()
                await websocket.send_json({"type": "cleared"})

    except WebSocketDisconnect:
        pass
```

---

## API ↔ Core Layer Mapping

| API Router | Core Module | Service Functions |
|------------|-------------|-------------------|
| `hands.py` | `src/core/hand_evaluator.py` | - |
| | `src/core/equity_calculator.py` | - |
| | `src/core/spot_analyzer.py` | - |
| `ranges.py` | `src/core/gto_charts.py` | - |
| `quiz.py` | `src/quiz/engine.py` | `service.save_quiz_session()`, `service.get_quiz_stats()` |
| `sessions.py` | - | `service.get_poker_sessions()`, `service.save_poker_session()`, etc. |
| `history.py` | - | `service.get_hand_histories()`, `service.save_hand_history()`, etc. |
| `data.py` | `src/core/gto_charts.py`, `src/quiz/questions.py` | - |
| `chat.py` | `src/agent/coach.py` | - |

---

## Error Handling

### HTTP Exceptions

```python
from fastapi import HTTPException

# 400 Bad Request - Invalid input
if not valid:
    raise HTTPException(status_code=400, detail="Invalid hand format")

# 404 Not Found
if not found:
    raise HTTPException(status_code=404, detail="Session not found")

# 500 Internal Server Error
if creation_failed:
    raise HTTPException(status_code=500, detail="Failed to create resource")
```

### Validation Errors

FastAPI automatically returns 422 for Pydantic validation failures.

---

## Query Parameters

### Common Patterns

```python
from fastapi import Query
from typing import Optional

@router.get("/")
async def list_items(
    days: int = Query(0, ge=0, le=3650, description="Days to look back (0 for all)"),
    limit: int = Query(100, ge=1, le=1000),
    user_id: int = Query(1, ge=1),
    filter: Optional[str] = None,
):
    ...
```

### URL Trailing Slashes

FastAPI redirects `/endpoint` to `/endpoint/` by default. Be consistent in frontend API calls.

---

## Testing the API

### With curl

```bash
# Health check
curl http://localhost:8000/api/health

# Hand evaluation
curl -X POST http://localhost:8000/api/hands/evaluate \
  -H "Content-Type: application/json" \
  -d '{"hero_hand": "As Kh", "board": "Qh Jh 2c"}'

# Get positions
curl http://localhost:8000/api/ranges/positions

# Get range
curl http://localhost:8000/api/ranges/BTN/open
```

### Interactive Docs

FastAPI auto-generates documentation:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

---

## Dependencies

```toml
# pyproject.toml
fastapi = ">=0.109.0"
uvicorn = ">=0.27.0"
websockets = ">=12.0"
```

---

## Key Principles

1. **No Business Logic in Routers** - Routers only orchestrate calls to core modules
2. **Pydantic for Validation** - All input/output validated through schemas
3. **Service Layer for Database** - Never access database directly from routers
4. **Consistent Error Handling** - Use HTTPException with appropriate status codes
5. **Document with Docstrings** - FastAPI uses docstrings for API documentation
