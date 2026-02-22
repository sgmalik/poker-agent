"""API router for AI coach chat via WebSocket."""

from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query

from src.agent.coach import PokerCoachAgent

router = APIRouter()

# Track active connections with their agents
_active_connections: dict[str, tuple[WebSocket, PokerCoachAgent]] = {}


class ConnectionManager:
    """Manage WebSocket connections."""

    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}
        self.agents: dict[str, PokerCoachAgent] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        """Accept a new WebSocket connection."""
        await websocket.accept()
        self.active_connections[client_id] = websocket

        # Create a new agent for this connection
        agent = PokerCoachAgent()
        self.agents[client_id] = agent

        # Send greeting
        if agent.is_ready:
            await self.send_message(
                client_id,
                {
                    "type": "greeting",
                    "content": agent.greeting,
                    "stats": agent.get_stats(),
                },
            )
        else:
            await self.send_message(
                client_id,
                {
                    "type": "error",
                    "content": f"Agent initialization failed: {agent.init_error}",
                },
            )

    def disconnect(self, client_id: str):
        """Handle disconnection."""
        if client_id in self.active_connections:
            del self.active_connections[client_id]
        if client_id in self.agents:
            del self.agents[client_id]

    async def send_message(self, client_id: str, message: dict):
        """Send a message to a specific client."""
        websocket = self.active_connections.get(client_id)
        if websocket:
            await websocket.send_json(message)

    async def broadcast(self, message: dict):
        """Broadcast a message to all connected clients."""
        for client_id in self.active_connections:
            await self.send_message(client_id, message)

    def get_agent(self, client_id: str) -> Optional[PokerCoachAgent]:
        """Get the agent for a specific client."""
        return self.agents.get(client_id)


manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    client_id: Optional[str] = Query(None),
):
    """WebSocket endpoint for real-time AI coach chat.

    Message format (client -> server):
    {
        "type": "message" | "clear" | "stats",
        "content": "user message" (for type=message)
    }

    Message format (server -> client):
    {
        "type": "greeting" | "response" | "error" | "stats" | "cleared",
        "content": "...",
        "tool_calls": [...] (for response),
        "token_usage": {...} (for response),
        "stats": {...} (for stats)
    }
    """
    # Generate client ID if not provided
    if not client_id:
        import uuid

        client_id = str(uuid.uuid4())

    await manager.connect(websocket, client_id)

    try:
        while True:
            # Receive message from client
            data = await websocket.receive_json()
            message_type = data.get("type", "message")

            if message_type == "message":
                content = data.get("content", "")
                if not content:
                    await manager.send_message(
                        client_id,
                        {"type": "error", "content": "Empty message"},
                    )
                    continue

                agent = manager.get_agent(client_id)
                if not agent or not agent.is_ready:
                    await manager.send_message(
                        client_id,
                        {"type": "error", "content": "Agent not available"},
                    )
                    continue

                # Send thinking indicator
                await manager.send_message(
                    client_id,
                    {"type": "thinking", "content": "Processing..."},
                )

                # Get response from agent (async)
                try:
                    response = await agent.chat(content)

                    await manager.send_message(
                        client_id,
                        {
                            "type": "response",
                            "content": response.content,
                            "tool_calls": response.tool_calls,
                            "token_usage": {
                                "input_tokens": response.token_usage.input_tokens,
                                "output_tokens": response.token_usage.output_tokens,
                                "total_tokens": response.token_usage.total_tokens,
                                "estimated_cost": response.token_usage.estimated_cost,
                            },
                            "error": response.error,
                        },
                    )
                except Exception as e:
                    await manager.send_message(
                        client_id,
                        {"type": "error", "content": f"Chat error: {str(e)}"},
                    )

            elif message_type == "clear":
                agent = manager.get_agent(client_id)
                if agent:
                    agent.clear_history()
                await manager.send_message(
                    client_id,
                    {"type": "cleared", "content": "Conversation history cleared"},
                )

            elif message_type == "stats":
                agent = manager.get_agent(client_id)
                if agent:
                    stats = agent.get_stats()
                    await manager.send_message(
                        client_id,
                        {"type": "stats", "stats": stats},
                    )
                else:
                    await manager.send_message(
                        client_id,
                        {"type": "error", "content": "Agent not available"},
                    )

            else:
                await manager.send_message(
                    client_id,
                    {
                        "type": "error",
                        "content": f"Unknown message type: {message_type}",
                    },
                )

    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        await manager.send_message(
            client_id,
            {"type": "error", "content": f"Connection error: {str(e)}"},
        )
        manager.disconnect(client_id)


@router.get("/stats")
async def get_connection_stats():
    """Get statistics about active chat connections."""
    return {
        "active_connections": len(manager.active_connections),
        "client_ids": list(manager.active_connections.keys()),
    }
