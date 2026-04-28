from __future__ import annotations

import asyncio
from collections import defaultdict
from typing import Any

from fastapi import WebSocket


class WebSocketManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, role: str) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections[role].add(websocket)

    async def disconnect(self, websocket: WebSocket, role: str) -> None:
        async with self._lock:
            self._connections[role].discard(websocket)
            if not self._connections[role]:
                self._connections.pop(role, None)

    async def send(self, websocket: WebSocket, event: str, payload: Any) -> None:
        await websocket.send_json({"event": event, "payload": payload})

    async def broadcast(self, event: str, payload: Any) -> None:
        async with self._lock:
            sockets = [ws for group in self._connections.values() for ws in group]
        for ws in sockets:
            try:
                await ws.send_json({"event": event, "payload": payload})
            except Exception:
                # best-effort broadcast; dead sockets will be cleaned up on disconnect
                pass
