# Converting a TUI Application to a Web Application

## Introduction

This guide documents how the Poker Coach Agent was converted from a TUI-only application to a full-stack web application. It serves as both documentation of what was done and a reference for future TUI-to-web conversions.

**The Key Insight:** If your TUI application follows good separation of concerns (business logic separate from UI), converting to web is primarily about creating new UI layers, not rewriting logic.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [What We Had (TUI)](#what-we-had-tui)
3. [What We Needed (Web)](#what-we-needed-web)
4. [The Conversion Strategy](#the-conversion-strategy)
5. [Step-by-Step Implementation](#step-by-step-implementation)
6. [Mapping TUI Concepts to Web](#mapping-tui-concepts-to-web)
7. [Common Challenges & Solutions](#common-challenges--solutions)
8. [Resources & Documentation](#resources--documentation)

---

## Architecture Overview

### Before (TUI Only)

```
┌─────────────────────────────────────────────┐
│              TUI Layer (Textual)            │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│  │Screen 1 │ │Screen 2 │ │Screen 3 │ ...   │
│  └────┬────┘ └────┬────┘ └────┬────┘       │
└───────┼──────────┼──────────┼───────────────┘
        │          │          │
        ▼          ▼          ▼
┌─────────────────────────────────────────────┐
│              Core Logic Layer               │
│  ┌──────────────┐ ┌──────────────┐         │
│  │hand_evaluator│ │  gto_charts  │  ...    │
│  └──────────────┘ └──────────────┘         │
└─────────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────────┐
│            Database Layer                   │
│  ┌──────────┐    ┌──────────┐              │
│  │  models  │◄───│ service  │              │
│  └──────────┘    └──────────┘              │
└─────────────────────────────────────────────┘
```

### After (TUI + Web)

```
┌────────────────────┐    ┌────────────────────┐
│   TUI (Textual)    │    │   Web (Next.js)    │
│  Terminal users    │    │  Mobile/browser    │
└─────────┬──────────┘    └─────────┬──────────┘
          │                         │
          │    ┌────────────────────┘
          │    │
          ▼    ▼
┌─────────────────────────────────────────────┐
│              API Layer (FastAPI)            │
│  REST endpoints + WebSocket                 │
│  Wraps core logic, returns JSON             │
└─────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────┐
│              Core Logic Layer               │
│  Pure Python - NO CHANGES NEEDED            │
└─────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────┐
│            Database Layer                   │
│  service.py returns dicts - NO CHANGES      │
└─────────────────────────────────────────────┘
```

**Critical Point:** The core logic and database layers are UNCHANGED. We only ADD new layers on top.

---

## What We Had (TUI)

### Directory Structure

```
poker-agent/
├── src/
│   ├── core/              # Business logic
│   │   ├── hand_evaluator.py
│   │   ├── equity_calculator.py
│   │   ├── spot_analyzer.py
│   │   ├── gto_charts.py
│   │   └── range_parser.py
│   │
│   ├── quiz/              # Quiz engine
│   │   ├── engine.py
│   │   └── questions.py
│   │
│   ├── database/          # Data persistence
│   │   ├── models.py      # SQLAlchemy models
│   │   └── service.py     # CRUD functions (returns dicts!)
│   │
│   ├── agent/             # AI coaching
│   │   └── coach.py       # LangChain agent
│   │
│   └── tui/               # Terminal UI
│       ├── app.py
│       └── screens/
│           ├── mode1_*.py
│           ├── mode2_*.py
│           └── ...
```

### Key Characteristics

1. **Clean Separation:** Core logic had NO UI code
2. **Dict Returns:** `service.py` returned dictionaries, not ORM objects
3. **Stateless Functions:** Most core functions were pure (input → output)
4. **Clear Patterns:** Each mode followed input → process → display pattern

### What Made Conversion Easy

```python
# GOOD: Core function returns dict, no UI dependency
def get_poker_sessions(user_id, days, limit):
    sessions = query_database(...)
    return [session_to_dict(s) for s in sessions]

# BAD: If core returned ORM objects or had UI code
def get_poker_sessions_bad():
    sessions = query_database(...)
    print("Found sessions:", len(sessions))  # UI in logic!
    return sessions  # ORM objects can't be serialized
```

---

## What We Needed (Web)

### New Components

| Component | Technology | Purpose |
|-----------|------------|---------|
| API Layer | FastAPI | HTTP/WebSocket endpoints |
| Schemas | Pydantic | Request/response validation |
| Frontend | Next.js | React-based web UI |
| State | Zustand | Client-side state management |
| Offline | IndexedDB | Offline data storage |
| Styling | Tailwind CSS | Mobile-responsive design |

### New Directory Structure

```
poker-agent/
├── api/                   # NEW: API layer
│   ├── main.py            # FastAPI app
│   ├── schemas/           # Pydantic models
│   │   ├── hands.py
│   │   ├── ranges.py
│   │   ├── quiz.py
│   │   ├── sessions.py
│   │   └── history.py
│   └── routers/           # Endpoint handlers
│       ├── hands.py
│       ├── ranges.py
│       ├── quiz.py
│       ├── sessions.py
│       ├── history.py
│       └── chat.py        # WebSocket
│
├── web/                   # NEW: Frontend
│   ├── src/
│   │   ├── app/           # Next.js pages
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom hooks
│   │   └── lib/           # Utilities
│   └── package.json
│
└── src/                   # UNCHANGED
    ├── core/
    ├── quiz/
    ├── database/
    └── agent/
```

---

## The Conversion Strategy

### Phase 1: API Foundation

**Goal:** Expose core logic via REST API

**Steps:**
1. Create `api/` directory structure
2. Create Pydantic schemas matching function inputs/outputs
3. Create routers that call core functions
4. Add CORS for frontend access

**Example Conversion:**

```python
# TUI code (mode1_comprehensive.py)
def on_mount(self):
    evaluator = HandEvaluator()
    result = evaluator.evaluate(self.hero_hand, self.board)
    self._display_result(result)

# Becomes API endpoint (api/routers/hands.py)
from fastapi import APIRouter
from src.core.hand_evaluator import HandEvaluator

router = APIRouter()
evaluator = HandEvaluator()

@router.post("/evaluate")
async def evaluate_hand(request: EvaluateRequest):
    result = evaluator.evaluate(request.hero_hand, request.board)
    return EvaluateResponse(**result)
```

### Phase 2: Frontend Setup

**Goal:** Create React application structure

**Steps:**
1. Initialize Next.js with TypeScript
2. Configure Tailwind CSS
3. Create base layout with navigation
4. Set up API client

### Phase 3: Page Implementation

**Goal:** Create web pages matching TUI screens

**Mapping:**
| TUI Screen | Web Page |
|------------|----------|
| `mode1_input.py` + `mode1_comprehensive.py` | `/hands/page.tsx` |
| `mode2_input.py` + `mode2_matrix.py` | `/ranges/page.tsx` |
| `mode3_*.py` | `/quiz/page.tsx` |
| `mode4_*.py` | `/sessions/page.tsx` |
| `mode5_*.py` | `/history/page.tsx` |
| `mode6_chat.py` | `/coach/page.tsx` |

### Phase 4: Offline Support

**Goal:** Make app work without internet

**Steps:**
1. Set up IndexedDB with idb library
2. Cache static data (ranges, quiz bank)
3. Implement sync queue for offline changes
4. Add network status detection

---

## Step-by-Step Implementation

### Step 1: Create API Main File

```python
# api/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routers import hands, ranges, quiz, sessions, history, chat

app = FastAPI(title="Poker Coach API")

# Allow frontend to call API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(hands.router, prefix="/api/hands")
app.include_router(ranges.router, prefix="/api/ranges")
# ... etc
```

### Step 2: Create Pydantic Schemas

```python
# api/schemas/hands.py
from pydantic import BaseModel, Field
from typing import Optional

class EvaluateRequest(BaseModel):
    hero_hand: str = Field(..., description="Hero's hole cards")
    board: Optional[str] = Field(None, description="Community cards")

class EvaluateResponse(BaseModel):
    hero_hand: str
    board: Optional[str]
    hand_rank: str
    hand_description: str
    rank_class: int
```

### Step 3: Create Router

```python
# api/routers/hands.py
from fastapi import APIRouter, HTTPException
from api.schemas.hands import EvaluateRequest, EvaluateResponse
from src.core.hand_evaluator import HandEvaluator

router = APIRouter()
evaluator = HandEvaluator()

@router.post("/evaluate", response_model=EvaluateResponse)
async def evaluate_hand(request: EvaluateRequest):
    try:
        result = evaluator.evaluate(request.hero_hand, request.board)
        return EvaluateResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
```

### Step 4: Create TypeScript Types

```typescript
// web/src/lib/types.ts
// Must match Pydantic schemas EXACTLY

export interface EvaluateRequest {
  hero_hand: string;
  board?: string;
}

export interface EvaluateResponse {
  hero_hand: string;
  board?: string;
  hand_rank: string;
  hand_description: string;
  rank_class: number;
}
```

### Step 5: Create API Client

```typescript
// web/src/lib/api.ts
async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Request failed');
  }

  return response.json();
}

export const handsApi = {
  evaluate: (data: EvaluateRequest) =>
    fetchApi<EvaluateResponse>('/hands/evaluate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
```

### Step 6: Create React Page

```tsx
// web/src/app/hands/page.tsx
'use client';

import { useState } from 'react';
import { handsApi } from '@/lib/api';
import type { EvaluateResponse } from '@/lib/types';

export default function HandsPage() {
  const [heroHand, setHeroHand] = useState('');
  const [board, setBoard] = useState('');
  const [result, setResult] = useState<EvaluateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleEvaluate = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await handsApi.evaluate({
        hero_hand: heroHand,
        board: board || undefined,
      });
      setResult(response);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to evaluate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Hand Evaluator</h1>
      <input
        value={heroHand}
        onChange={(e) => setHeroHand(e.target.value)}
        placeholder="Hero hand (e.g., As Kh)"
      />
      <input
        value={board}
        onChange={(e) => setBoard(e.target.value)}
        placeholder="Board (optional)"
      />
      <button onClick={handleEvaluate} disabled={loading}>
        {loading ? 'Evaluating...' : 'Evaluate'}
      </button>

      {error && <div className="error">{error}</div>}

      {result && (
        <div>
          <h2>{result.hand_rank}</h2>
          <p>{result.hand_description}</p>
        </div>
      )}
    </div>
  );
}
```

---

## Mapping TUI Concepts to Web

### Screen Navigation

| TUI | Web |
|-----|-----|
| `app.push_screen(Screen)` | `router.push('/page')` or state change |
| `app.pop_screen()` | `router.back()` or state change |
| Screen stack | App Router or component state |

### User Input

| TUI (Textual) | Web (React) |
|---------------|-------------|
| `Input(placeholder="...")` | `<input placeholder="..." />` |
| `Select(options=[...])` | `<select>...</select>` |
| `TextArea()` | `<textarea />` |
| `Button(id="submit")` | `<button onClick={...}>` |
| `on_button_pressed(event)` | `onClick={() => ...}` |
| `on_input_submitted(event)` | `onSubmit` or `onKeyDown` |

### Data Display

| TUI (Textual) | Web (React) |
|---------------|-------------|
| `Static("[green]Text[/green]")` | `<span className="text-green-500">Text</span>` |
| `DataTable()` | `<table>` or mapping over array |
| `ProgressBar()` | `<div style={{width: '50%'}}>` |
| `LoadingIndicator()` | `<Loader2 className="animate-spin" />` |

### State Management

| TUI | Web |
|-----|-----|
| Instance variables (`self.data`) | `useState()` hook |
| Screen parameters | URL params or props |
| Global state | Zustand store |

### Async Operations

| TUI (Textual) | Web (React) |
|---------------|-------------|
| `self.run_worker(coro)` | `async function` + `useState` |
| `on_worker_state_changed()` | `useEffect` with dependencies |
| `Worker.StateChanged` | Loading/error state |

### Keyboard Shortcuts

| TUI | Web |
|-----|-----|
| `BINDINGS = [Binding("escape", "back")]` | `useEffect` + `keydown` listener |
| `action_back()` | Event handler function |

---

## Common Challenges & Solutions

### Challenge 1: Data Shape Mismatch

**Problem:** Service returns dict keyed by name, API expects list.

```python
# Service returns
{"NL50": {"sessions": 5}, "NL100": {"sessions": 3}}

# API schema expects
[{"stake_level": "NL50", "sessions": 5}, {"stake_level": "NL100", "sessions": 3}]
```

**Solution:** Transform in router:

```python
by_stake_dict = stats.get("by_stake", {})
by_stake = [
    StakeStats(stake_level=name, **data)
    for name, data in by_stake_dict.items()
]
```

### Challenge 2: Date Field Naming

**Problem:** Pydantic errors when field name matches type.

```python
date: date  # Error: field name 'date' conflicts with type 'date'
```

**Solution:** Use alias:

```python
from datetime import date as DateType

class SessionCreate(BaseModel):
    session_date: DateType = Field(..., alias="date")

    class Config:
        populate_by_name = True
```

### Challenge 3: WebSocket Reconnection Loops

**Problem:** `useEffect` recreates connection infinitely.

```tsx
// BAD - onMessage changes every render, triggering reconnect
useEffect(() => {
  connect();
}, [onMessage]);
```

**Solution:** Use refs for callbacks:

```tsx
const onMessageRef = useRef(onMessage);
useEffect(() => {
  onMessageRef.current = onMessage;
}, [onMessage]);

// In WebSocket handler
ws.onmessage = (e) => onMessageRef.current?.(JSON.parse(e.data));
```

### Challenge 4: Trailing Slash Redirects

**Problem:** FastAPI redirects `/endpoint` to `/endpoint/`, causing 307s.

**Solution:** Be consistent with trailing slashes in API calls:

```typescript
// Pick one and stick with it
fetchApi('/sessions/')  // With slash
fetchApi('/sessions')   // Without slash (add redirect_slashes=False to FastAPI)
```

### Challenge 5: Action Parameters with Position Names

**Problem:** URL parameter gets lowercased, breaking "3bet_vs_HJ".

```python
# BAD
range_data = gto_charts.get_range(position.upper(), action.lower())
# action.lower() turns "3bet_vs_HJ" into "3bet_vs_hj"

# GOOD
range_data = gto_charts.get_range(position.upper(), action)
# Keep action as-is
```

---

## Resources & Documentation

### FastAPI

- **Official Docs:** https://fastapi.tiangolo.com/
- **Tutorial:** https://fastapi.tiangolo.com/tutorial/
- **WebSocket:** https://fastapi.tiangolo.com/advanced/websockets/
- **Pydantic v2:** https://docs.pydantic.dev/latest/

### Next.js

- **Official Docs:** https://nextjs.org/docs
- **App Router:** https://nextjs.org/docs/app
- **API Routes:** https://nextjs.org/docs/app/building-your-application/routing/route-handlers

### React

- **Hooks:** https://react.dev/reference/react
- **useState:** https://react.dev/reference/react/useState
- **useEffect:** https://react.dev/reference/react/useEffect
- **useCallback:** https://react.dev/reference/react/useCallback

### State Management

- **Zustand:** https://github.com/pmndrs/zustand
- **Zustand Persist:** https://docs.pmnd.rs/zustand/integrations/persisting-store-data

### Offline/PWA

- **idb (IndexedDB):** https://github.com/jakearchibald/idb
- **next-pwa:** https://github.com/shadowwalker/next-pwa
- **Service Workers:** https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API

### Styling

- **Tailwind CSS:** https://tailwindcss.com/docs
- **Tailwind with Next.js:** https://tailwindcss.com/docs/guides/nextjs

### WebSocket

- **WebSocket API:** https://developer.mozilla.org/en-US/docs/Web/API/WebSocket
- **React WebSocket patterns:** https://blog.logrocket.com/websocket-tutorial-real-time-node-react/

### Charts

- **Recharts:** https://recharts.org/en-US/
- **Recharts Examples:** https://recharts.org/en-US/examples

---

## Checklist for Future Conversions

### Pre-Conversion Audit

- [ ] Core logic has no UI code
- [ ] Database layer returns dicts (not ORM objects)
- [ ] Functions are reasonably stateless
- [ ] Clear input/output contracts exist

### API Layer

- [ ] Create `api/` directory
- [ ] Create Pydantic schemas for all inputs/outputs
- [ ] Create routers wrapping core functions
- [ ] Add CORS configuration
- [ ] Test with curl/Postman
- [ ] Check Swagger docs at `/docs`

### Frontend Layer

- [ ] Initialize Next.js with TypeScript
- [ ] Configure Tailwind CSS
- [ ] Create TypeScript types matching schemas
- [ ] Create API client
- [ ] Create base layout with navigation
- [ ] Implement all pages
- [ ] Add loading/error states

### Offline Support (Optional)

- [ ] Set up IndexedDB
- [ ] Cache static data
- [ ] Implement sync queue
- [ ] Add network status detection
- [ ] Handle offline UI gracefully

### Testing

- [ ] API endpoints work
- [ ] Frontend pages load
- [ ] Forms submit correctly
- [ ] Error states display
- [ ] Offline mode works (if applicable)
- [ ] Mobile responsive design

---

## Summary

Converting a TUI to a web app is straightforward if your architecture is clean:

1. **Don't rewrite core logic** - Just wrap it with API endpoints
2. **Create parallel UI** - Web pages mirror TUI screens
3. **Keep the same data flow** - User → UI → API → Core → Database
4. **Add offline support** - Cache data for mobile users

The Poker Coach conversion added ~3000 lines of API code and ~4000 lines of frontend code, while the core `src/` directory remained completely unchanged.
