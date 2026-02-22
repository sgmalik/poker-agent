# Poker Coach Agent - Documentation Roadmap

## How to Use This Documentation

This documentation is organized as a **learning path** from foundational concepts to advanced topics. Follow the reading order below based on what you want to learn.

---

## Reading Order

### Level 1: Understanding the Foundation

Start here to understand the core architecture and how the application is structured.

| Order | Document | Time | What You'll Learn |
|-------|----------|------|-------------------|
| 1 | [Architecture Overview](./architecture/OVERVIEW.md) | 15 min | High-level structure, layers, data flow |
| 2 | [Core Module](./modules/core.md) | 20 min | Business logic: hand evaluation, equity, ranges |
| 3 | [Database Module](./modules/database.md) | 15 min | SQLAlchemy models, service layer, CRUD patterns |

**After Level 1, you understand:**
- How code is organized into layers
- Where business logic lives
- How data is persisted

---

### Level 2: Building the TUI (Terminal Interface)

Learn how the terminal application works.

| Order | Document | Time | What You'll Learn |
|-------|----------|------|-------------------|
| 4 | [Textual Library](./libraries/textual.md) | 30 min | Textual framework basics: App, Screen, Widget |
| 5 | [TUI Module](./modules/tui.md) | 25 min | Screen patterns, navigation, event handling |
| 6 | [Architecture Flow](./architecture/FLOW.md) | 15 min | Mode-by-mode interaction flows |

**After Level 2, you understand:**
- How to build Textual applications
- Screen lifecycle and navigation
- How TUI calls core logic

---

### Level 3: Adding AI Capabilities

Learn how the AI coaching agent works.

| Order | Document | Time | What You'll Learn |
|-------|----------|------|-------------------|
| 7 | [LangChain Library](./libraries/langchain.md) | 25 min | Agents, tools, memory |
| 8 | [Tools Module](./modules/tools.md) | 20 min | How core logic becomes agent tools |
| 9 | [Agent Module](./modules/agent.md) | 20 min | PokerCoachAgent implementation |

**After Level 3, you understand:**
- How LangChain agents work
- How to wrap functions as tools
- How the AI coach uses tools

---

### Level 4: Converting to Web (API Layer)

Learn how to expose Python logic via REST API.

| Order | Document | Time | What You'll Learn |
|-------|----------|------|-------------------|
| 10 | [FastAPI Library](./libraries/fastapi.md) | 30 min | FastAPI basics: routes, validation, async |
| 11 | [API Module](./modules/api.md) | 25 min | Routers, schemas, endpoint patterns |

**After Level 4, you understand:**
- How to create REST APIs with FastAPI
- Pydantic schema validation
- How API wraps core logic

---

### Level 5: Building the Frontend

Learn how to build the React/Next.js frontend.

| Order | Document | Time | What You'll Learn |
|-------|----------|------|-------------------|
| 12 | [Next.js Library](./libraries/nextjs.md) | 35 min | React, hooks, App Router, state |
| 13 | [Web Module](./modules/web.md) | 30 min | Pages, components, API client |

**After Level 5, you understand:**
- React component patterns
- State management with hooks
- How frontend calls API

---

### Level 6: Advanced - Offline & PWA

Learn how to make the web app work offline.

| Order | Document | Time | What You'll Learn |
|-------|----------|------|-------------------|
| 14 | [Web Module (Offline section)](./modules/web.md#offline-strategy) | 20 min | IndexedDB, sync queues, caching |

**After Level 6, you understand:**
- How to cache data for offline use
- Sync queue patterns
- PWA configuration

---

### Reference: Conversion Guide

If you want to understand how the TUI was converted to a web app, or want to do a similar conversion:

| Document | What You'll Learn |
|----------|-------------------|
| [TUI to Web Conversion](./conversion/TUI_TO_WEB.md) | Step-by-step conversion process, mapping concepts |

---

## Quick Reference by Topic

### "I want to understand the poker logic"
→ [Core Module](./modules/core.md)

### "I want to understand the database"
→ [Database Module](./modules/database.md)

### "I want to modify the terminal app"
→ [TUI Module](./modules/tui.md) + [Textual Library](./libraries/textual.md)

### "I want to add a new AI tool"
→ [Tools Module](./modules/tools.md) + [Agent Module](./modules/agent.md)

### "I want to add a new API endpoint"
→ [API Module](./modules/api.md) + [FastAPI Library](./libraries/fastapi.md)

### "I want to add a new web page"
→ [Web Module](./modules/web.md) + [Next.js Library](./libraries/nextjs.md)

### "I want to understand the full architecture"
→ [Architecture Overview](./architecture/OVERVIEW.md)

### "I want to convert my own TUI to web"
→ [TUI to Web Conversion](./conversion/TUI_TO_WEB.md)

---

## Document Index

### Architecture
| Document | Description |
|----------|-------------|
| [OVERVIEW.md](./architecture/OVERVIEW.md) | High-level architecture, layers, data flow |
| [FLOW.md](./architecture/FLOW.md) | Mode-by-mode interaction flows |

### Modules
| Document | Description |
|----------|-------------|
| [core.md](./modules/core.md) | Poker logic: evaluation, equity, ranges |
| [database.md](./modules/database.md) | SQLAlchemy models, service layer |
| [quiz.md](./modules/quiz.md) | Quiz engine and question bank |
| [tui.md](./modules/tui.md) | Textual TUI screens and patterns |
| [tools.md](./modules/tools.md) | LangChain tool wrappers |
| [agent.md](./modules/agent.md) | AI coaching agent |
| [api.md](./modules/api.md) | FastAPI backend |
| [web.md](./modules/web.md) | Next.js frontend |

### Libraries
| Document | Description |
|----------|-------------|
| [textual.md](./libraries/textual.md) | TUI framework reference |
| [sqlalchemy.md](./libraries/sqlalchemy.md) | ORM reference |
| [treys.md](./libraries/treys.md) | Poker hand evaluation |
| [langchain.md](./libraries/langchain.md) | AI agent framework |
| [fastapi.md](./libraries/fastapi.md) | API framework reference |
| [nextjs.md](./libraries/nextjs.md) | React framework reference |

### Guides
| Document | Description |
|----------|-------------|
| [TUI_TO_WEB.md](./conversion/TUI_TO_WEB.md) | Converting TUI apps to web |

---

## Recommended Learning Paths

### Path A: "I just want to understand the codebase"

```
OVERVIEW.md → core.md → database.md → tui.md
```
Time: ~1 hour

### Path B: "I want to modify the TUI"

```
OVERVIEW.md → textual.md → tui.md → FLOW.md
```
Time: ~1.5 hours

### Path C: "I want to work on the web app"

```
OVERVIEW.md → api.md → fastapi.md → web.md → nextjs.md
```
Time: ~2 hours

### Path D: "I want to understand everything"

Follow the full reading order (Levels 1-6).
Time: ~4-5 hours

### Path E: "I want to convert my own project"

```
OVERVIEW.md → TUI_TO_WEB.md → api.md → web.md
```
Time: ~2 hours

---

## Prerequisites

### For TUI Development (Levels 1-3)
- Python 3.12+ basics
- Understanding of classes and async
- Terminal/command line familiarity

### For Web Development (Levels 4-6)
- Everything from TUI development
- Basic JavaScript/TypeScript
- Understanding of HTTP/REST
- React basics (components, props, state)

---

## Getting Help

- **Code questions:** Search the relevant module doc
- **Library questions:** Check the library reference
- **Architecture questions:** Start with OVERVIEW.md
- **"How do I..." questions:** Check the Quick Reference section above
