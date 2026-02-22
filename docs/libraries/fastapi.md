# FastAPI Library Reference

## Overview

**FastAPI** is a modern, high-performance Python web framework for building APIs. It uses Python type hints for automatic validation and documentation.

**Official Documentation:** https://fastapi.tiangolo.com/

**API Reference:** https://fastapi.tiangolo.com/reference/

**Installation:**
```bash
pip install fastapi uvicorn
```

---

## Core Concepts

### Application Structure

```
API Application
├── FastAPI App (main.py)
│   ├── Middleware (CORS, Auth, etc.)
│   ├── Router (hands.py)
│   │   ├── Endpoint (/evaluate)
│   │   └── Endpoint (/equity)
│   ├── Router (ranges.py)
│   │   └── Endpoint (/{position}/{action})
│   └── ...
├── Pydantic Schemas (validation)
└── Dependencies (shared logic)
```

---

## Creating an Application

### Basic App

```python
from fastapi import FastAPI

app = FastAPI(
    title="My API",
    description="API description",
    version="1.0.0",
)

@app.get("/")
async def root():
    return {"message": "Hello World"}
```

### Running the App

```bash
# Development (auto-reload)
uvicorn main:app --reload --port 8000

# Production
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Auto-Generated Documentation

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

---

## Routers

### Purpose
Organize endpoints into logical groups.

### Creating a Router

```python
# api/routers/hands.py
from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def list_hands():
    return {"hands": []}

@router.post("/evaluate")
async def evaluate_hand():
    return {"result": "pair"}
```

### Mounting Routers

```python
# main.py
from fastapi import FastAPI
from api.routers import hands, ranges

app = FastAPI()

app.include_router(hands.router, prefix="/api/hands", tags=["hands"])
app.include_router(ranges.router, prefix="/api/ranges", tags=["ranges"])
```

---

## HTTP Methods

### GET - Retrieve Data

```python
@router.get("/items")
async def get_items():
    return {"items": [...]}

@router.get("/items/{item_id}")
async def get_item(item_id: int):
    return {"item_id": item_id}
```

### POST - Create Data

```python
@router.post("/items")
async def create_item(item: ItemCreate):
    return {"created": item}
```

### PUT - Update Data

```python
@router.put("/items/{item_id}")
async def update_item(item_id: int, item: ItemUpdate):
    return {"updated": item}
```

### DELETE - Remove Data

```python
@router.delete("/items/{item_id}")
async def delete_item(item_id: int):
    return {"deleted": True}
```

---

## Path Parameters

### Basic Path Parameter

```python
@router.get("/users/{user_id}")
async def get_user(user_id: int):
    # user_id is automatically converted to int
    return {"user_id": user_id}
```

### Multiple Parameters

```python
@router.get("/ranges/{position}/{action}")
async def get_range(position: str, action: str):
    return {"position": position, "action": action}
```

### Type Validation

Path parameters are validated based on type hints:
- `int` - Must be integer
- `str` - Any string
- `float` - Numeric value
- `bool` - true/false

---

## Query Parameters

### Basic Query Parameter

```python
@router.get("/items")
async def get_items(skip: int = 0, limit: int = 10):
    # /items?skip=0&limit=10
    return {"skip": skip, "limit": limit}
```

### Optional Query Parameter

```python
from typing import Optional

@router.get("/items")
async def get_items(
    category: Optional[str] = None,
    min_price: Optional[float] = None,
):
    # All query params are optional
    return {"category": category}
```

### Query with Validation

```python
from fastapi import Query

@router.get("/items")
async def get_items(
    days: int = Query(30, ge=1, le=365, description="Days to look back"),
    limit: int = Query(100, ge=1, le=1000),
):
    return {"days": days, "limit": limit}
```

### Query Parameters
| Parameter | Description |
|-----------|-------------|
| `default` | Default value |
| `ge` | Greater than or equal |
| `le` | Less than or equal |
| `gt` | Greater than |
| `lt` | Less than |
| `min_length` | Minimum string length |
| `max_length` | Maximum string length |
| `pattern` | Regex pattern |
| `description` | API documentation |

---

## Request Body (Pydantic)

### Defining a Schema

```python
from pydantic import BaseModel, Field
from typing import Optional

class ItemCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    price: float = Field(..., gt=0)
    description: Optional[str] = None

class ItemResponse(BaseModel):
    id: int
    name: str
    price: float
```

### Using in Endpoint

```python
@router.post("/items", response_model=ItemResponse)
async def create_item(item: ItemCreate):
    # item is validated ItemCreate instance
    # Response is validated against ItemResponse
    return {"id": 1, **item.model_dump()}
```

### Field Validation

```python
from pydantic import Field

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=20)
    email: str = Field(..., pattern=r"^[\w\.-]+@[\w\.-]+\.\w+$")
    age: int = Field(..., ge=0, le=150)
    bio: Optional[str] = Field(None, max_length=500)
```

### Nested Models

```python
class Address(BaseModel):
    street: str
    city: str
    zip_code: str

class User(BaseModel):
    name: str
    address: Address  # Nested model
```

---

## Response Models

### Specifying Response Type

```python
@router.get("/items/{item_id}", response_model=ItemResponse)
async def get_item(item_id: int):
    # Response is filtered to match ItemResponse
    return item_from_database
```

### Multiple Response Types

```python
from fastapi import Response

@router.get("/items/{item_id}", response_model=ItemResponse)
async def get_item(item_id: int) -> ItemResponse | None:
    item = get_from_db(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Not found")
    return item
```

### List Response

```python
@router.get("/items", response_model=list[ItemResponse])
async def get_items():
    return [item1, item2, item3]
```

---

## Error Handling

### HTTPException

```python
from fastapi import HTTPException

@router.get("/items/{item_id}")
async def get_item(item_id: int):
    item = get_from_db(item_id)
    if not item:
        raise HTTPException(
            status_code=404,
            detail="Item not found"
        )
    return item
```

### Common Status Codes

| Code | Constant | Use Case |
|------|----------|----------|
| 400 | Bad Request | Invalid input |
| 401 | Unauthorized | Missing/invalid auth |
| 403 | Forbidden | No permission |
| 404 | Not Found | Resource doesn't exist |
| 422 | Unprocessable Entity | Validation error (auto) |
| 500 | Internal Server Error | Server error |

### Validation Errors

FastAPI automatically returns 422 for Pydantic validation errors with detailed messages.

---

## CORS (Cross-Origin Resource Sharing)

### Adding CORS Middleware

```python
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)
```

### CORS Options

| Option | Description |
|--------|-------------|
| `allow_origins` | List of allowed origins |
| `allow_credentials` | Allow cookies |
| `allow_methods` | Allowed HTTP methods |
| `allow_headers` | Allowed headers |
| `expose_headers` | Headers to expose |
| `max_age` | Cache preflight time |

---

## WebSocket

### Basic WebSocket Endpoint

```python
from fastapi import WebSocket, WebSocketDisconnect

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_json()
            # Process data
            await websocket.send_json({"response": "received"})
    except WebSocketDisconnect:
        print("Client disconnected")
```

### WebSocket Methods

| Method | Description |
|--------|-------------|
| `accept()` | Accept connection |
| `close()` | Close connection |
| `receive_text()` | Receive text message |
| `receive_json()` | Receive JSON message |
| `send_text(data)` | Send text message |
| `send_json(data)` | Send JSON message |

---

## Async/Await

### Async Endpoint

```python
@router.get("/items")
async def get_items():
    # Can use await for async operations
    items = await async_db_query()
    return items
```

### Sync Endpoint

```python
@router.get("/items")
def get_items():
    # Sync function - FastAPI runs in threadpool
    items = sync_db_query()
    return items
```

### When to Use Async

- **Use async:** Database queries with async driver, HTTP requests
- **Use sync:** CPU-bound operations, sync libraries

---

## Lifecycle Events

### Startup/Shutdown

```python
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting up...")
    await init_database()
    yield
    # Shutdown
    print("Shutting down...")
    await close_database()

app = FastAPI(lifespan=lifespan)
```

---

## Dependencies

### Simple Dependency

```python
from fastapi import Depends

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/items")
async def get_items(db = Depends(get_db)):
    return db.query(Item).all()
```

### Dependency with Parameters

```python
def get_current_user(token: str = Header(...)):
    user = decode_token(token)
    if not user:
        raise HTTPException(status_code=401)
    return user

@router.get("/me")
async def get_me(user = Depends(get_current_user)):
    return user
```

---

## Testing

### Test Client

```python
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_get_items():
    response = client.get("/api/items")
    assert response.status_code == 200
    assert "items" in response.json()

def test_create_item():
    response = client.post(
        "/api/items",
        json={"name": "Test", "price": 10.0}
    )
    assert response.status_code == 200
```

---

## Common Patterns

### CRUD Endpoints Pattern

```python
from fastapi import APIRouter, HTTPException, Query

router = APIRouter()

@router.get("/", response_model=list[ItemResponse])
async def list_items(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
):
    return get_items(skip=skip, limit=limit)

@router.post("/", response_model=ItemResponse)
async def create_item(item: ItemCreate):
    return save_item(item)

@router.get("/{item_id}", response_model=ItemResponse)
async def get_item(item_id: int):
    item = get_item_by_id(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Not found")
    return item

@router.put("/{item_id}", response_model=ItemResponse)
async def update_item(item_id: int, item: ItemUpdate):
    updated = update_item_by_id(item_id, item)
    if not updated:
        raise HTTPException(status_code=404, detail="Not found")
    return updated

@router.delete("/{item_id}")
async def delete_item(item_id: int):
    deleted = delete_item_by_id(item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Not found")
    return {"deleted": True}
```

---

## Quick Reference

### Imports

```python
from fastapi import (
    FastAPI,
    APIRouter,
    HTTPException,
    Query,
    Path,
    Body,
    Depends,
    Header,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
```

### Project Structure

```
api/
├── main.py           # FastAPI app
├── schemas/          # Pydantic models
│   └── items.py
├── routers/          # Endpoint handlers
│   └── items.py
└── dependencies.py   # Shared dependencies
```
