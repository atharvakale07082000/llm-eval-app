"""
LLM Eval Platform — FastAPI Main Application
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import init_db, close_db
from app.services.websocket_manager import ws_manager

# Import all routers
from app.routers import auth, evaluations, monitoring, datasets, projects, playground

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup/shutdown events."""
    await init_db()
    print(f"🚀 {settings.APP_NAME} v{settings.APP_VERSION} started")
    yield
    # Shutdown
    await close_db()
    print("👋 Shutting down")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="SaaS-grade LLM Evaluation & Monitoring Platform API",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS — allow frontend to access API
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── WebSocket Endpoint ──────────────────────────────
@app.websocket("/ws/{org_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    org_id: str,
    token: str = Query(...),
):
    """
    WebSocket endpoint for real-time dashboard updates.
    Expects org_id in path and JWT token in query string.
    """
    from app.middleware.auth import decode_token
    from uuid import UUID

    try:
        # Simple token validation for WS
        payload = decode_token(token)
        if payload.get("org") != org_id:
            await websocket.close(code=1008)  # Policy Violation
            return

        oid = UUID(org_id)
        await ws_manager.connect(oid, websocket)
        try:
            while True:
                # Keep connection alive and listen for any client messages
                data = await websocket.receive_text()
                # We don't expect messages from client for now, but good for ping/pong
        except WebSocketDisconnect:
            ws_manager.disconnect(oid, websocket)
    except Exception as e:
        print(f"WS Error: {e}")
        await websocket.close(code=1011)


# Mount API routers under /api/v1
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(projects.router, prefix=settings.API_PREFIX)
app.include_router(evaluations.router, prefix=settings.API_PREFIX)
app.include_router(datasets.router, prefix=settings.API_PREFIX)
app.include_router(monitoring.router, prefix=settings.API_PREFIX)
app.include_router(playground.router, prefix=settings.API_PREFIX)


@app.get("/", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }


@app.get("/api/v1/health", tags=["Health"])
async def api_health():
    return {"status": "ok"}
