"""
LLM Eval Platform — WebSocket Connection Manager
Handles real-time push notifications to the dashboard.
Supports multi-tenant isolation.
"""
from typing import Dict, List, Set
from uuid import UUID
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        # org_id -> set of active WebSockets
        self.active_connections: Dict[UUID, Set[WebSocket]] = {}

    async def connect(self, org_id: UUID, websocket: WebSocket):
        await websocket.accept()
        if org_id not in self.active_connections:
            self.active_connections[org_id] = set()
        self.active_connections[org_id].add(websocket)

    def disconnect(self, org_id: UUID, websocket: WebSocket):
        if org_id in self.active_connections:
            self.active_connections[org_id].remove(websocket)
            if not self.active_connections[org_id]:
                del self.active_connections[org_id]

    async def broadcast_to_org(self, org_id: UUID, message: dict):
        """Send a message to all active dashboard sessions of an organization."""
        if org_id not in self.active_connections:
            return

        disconnected_sockets = set()
        for websocket in self.active_connections[org_id]:
            try:
                await websocket.send_json(message)
            except Exception:
                disconnected_sockets.add(websocket)

        # Cleanup dead connections
        for dead_ws in disconnected_sockets:
            self.disconnect(org_id, dead_ws)


# Global singleton manager
ws_manager = ConnectionManager()
