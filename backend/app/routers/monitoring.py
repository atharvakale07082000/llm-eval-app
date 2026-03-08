"""
LLM Eval Platform — Monitoring Router (MongoDB)
Production traces, KPI aggregation, and live metrics.
"""
import uuid
from uuid import UUID
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.schemas.schemas import (
    TraceCreate, TraceBatch, TraceResponse, KPIResponse,
    AlertResponse, MessageResponse,
)
from app.middleware.auth import get_current_user
from app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/monitoring", tags=["Production Monitoring"])


# ─── Trace Ingestion ──────────────────────────────────
@router.post("/traces", response_model=TraceResponse, status_code=201)
async def log_trace(
    data: TraceCreate,
    project_id: UUID = Query(...),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Log a single production trace from your AI service."""
    # Verify project
    project = await db.projects.find_one({"_id": project_id, "org_id": user["org_id"]})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    trace_id = uuid.uuid4()
    now = datetime.utcnow()
    trace_doc = {
        "_id": trace_id,
        "project_id": project_id,
        "org_id": user["org_id"],
        "model_name": data.model_name,
        "prompt": data.prompt,
        "response": data.response,
        "latency_ms": data.latency_ms,
        "tokens_input": data.tokens_input,
        "tokens_output": data.tokens_output,
        "cost_usd": data.cost_usd,
        "tags": data.tags or {},
        "scores": {}, # Auto-eval scores if configured
        "session_id": data.session_id,
        "user_feedback": data.user_feedback,
        "created_at": now
    }
    await db.traces.insert_one(trace_doc)

    # Broadcast to dashboard
    await ws_manager.broadcast_to_org(user["org_id"], {
        "type": "NEW_TRACE",
        "project_id": str(project_id),
        "data": {
            "id": str(trace_id),
            "model_name": data.model_name,
            "latency_ms": data.latency_ms,
            "created_at": now.isoformat(),
        }
    })

    return TraceResponse(
        id=trace_id,
        model_name=data.model_name,
        prompt=data.prompt,
        response=data.response,
        latency_ms=data.latency_ms,
        tokens_input=data.tokens_input,
        tokens_output=data.tokens_output,
        cost_usd=data.cost_usd,
        scores={},
        tags=data.tags or {},
        session_id=data.session_id,
        created_at=now
    )


@router.post("/traces/batch", response_model=MessageResponse, status_code=201)
async def log_traces_batch(
    data: TraceBatch,
    project_id: UUID = Query(...),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Batch log multiple traces."""
    project = await db.projects.find_one({"_id": project_id, "org_id": user["org_id"]})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    now = datetime.utcnow()
    traces = [
        {
            "_id": uuid.uuid4(),
            "project_id": project_id,
            "org_id": user["org_id"],
            "model_name": t.model_name,
            "prompt": t.prompt,
            "response": t.response,
            "latency_ms": t.latency_ms,
            "tokens_input": t.tokens_input,
            "tokens_output": t.tokens_output,
            "cost_usd": t.cost_usd,
            "tags": t.tags or {},
            "scores": {},
            "session_id": t.session_id,
            "user_feedback": t.user_feedback,
            "created_at": now
        }
        for t in data.traces
    ]
    if traces:
        await db.traces.insert_many(traces)
    return MessageResponse(message=f"Logged {len(traces)} traces")


# ─── Trace Querying ───────────────────────────────────
@router.get("/traces", response_model=list[TraceResponse])
async def list_traces(
    project_id: UUID = Query(...),
    model_name: str | None = Query(None),
    hours: int = Query(24, ge=1, le=720),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """List production traces with filters."""
    cutoff = datetime.utcnow() - timedelta(hours=hours)
    query = {
        "project_id": project_id,
        "org_id": user["org_id"],
        "created_at": {"$gte": cutoff}
    }
    if model_name:
        query["model_name"] = model_name

    cursor = db.traces.find(query).sort("created_at", -1).skip((page - 1) * per_page).limit(per_page)
    traces = await cursor.to_list(length=per_page)
    
    return [
        TraceResponse(
            id=t["_id"],
            model_name=t["model_name"],
            prompt=t["prompt"],
            response=t["response"],
            latency_ms=t.get("latency_ms"),
            tokens_input=t.get("tokens_input"),
            tokens_output=t.get("tokens_output"),
            cost_usd=t.get("cost_usd"),
            scores=t.get("scores", {}),
            tags=t.get("tags", {}),
            session_id=t.get("session_id"),
            created_at=t["created_at"]
        ) for t in traces
    ]


# ─── KPI Aggregation ─────────────────────────────────
@router.get("/kpis", response_model=list[KPIResponse])
async def get_kpis(
    project_id: UUID = Query(...),
    hours: int = Query(24, ge=1, le=720),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Compute real-time KPIs from production traces using MongoDB aggregation pipelines."""
    cutoff = datetime.utcnow() - timedelta(hours=hours)
    prev_cutoff = cutoff - timedelta(hours=hours)

    def build_pipeline(start_time, end_time=None):
        match_stage = {
            "project_id": project_id,
            "org_id": user["org_id"],
            "created_at": {"$gte": start_time}
        }
        if end_time:
            match_stage["created_at"]["$lt"] = end_time
            
        return [
            {"$match": match_stage},
            {"$group": {
                "_id": None,
                "count": {"$sum": 1},
                "avg_latency": {"$avg": "$latency_ms"},
                "avg_cost": {"$avg": "$cost_usd"},
                "total_tokens_input": {"$sum": "$tokens_input"},
                "total_tokens_output": {"$sum": "$tokens_output"}
            }}
        ]

    # Run both aggregations
    current_cursor = db.traces.aggregate(build_pipeline(cutoff))
    prev_cursor = db.traces.aggregate(build_pipeline(prev_cutoff, cutoff))
    
    current_results = await current_cursor.to_list(length=1)
    prev_results = await prev_cursor.to_list(length=1)
    
    curr = current_results[0] if current_results else {
        "count": 0, "avg_latency": 0, "avg_cost": 0, 
        "total_tokens_input": 0, "total_tokens_output": 0
    }
    prev = prev_results[0] if prev_results else {
        "count": 0, "avg_latency": 0, "avg_cost": 0
    }

    def trend(curr_val, prev_val, fmt=".1f"):
        curr_val = curr_val or 0
        prev_val = prev_val or 0
        if not curr_val and not prev_val:
            return "N/A", "up"
        if not prev_val and curr_val:
            return "100.0%", "up"
        diff = curr_val - prev_val
        pct = (diff / prev_val * 100) if prev_val else 0
        direction = "up" if diff >= 0 else "down"
        return f"{pct:+.1f}%", direction

    latency_trend, latency_dir = trend(curr.get("avg_latency"), prev.get("avg_latency"))
    cost_trend, cost_dir = trend(curr.get("avg_cost"), prev.get("avg_cost"))
    
    total_tokens = curr.get("total_tokens_input", 0) + curr.get("total_tokens_output", 0)

    return [
        KPIResponse(
            label="Requests",
            value=float(curr.get("count", 0)),
            unit="",
            trend=f"{curr.get('count', 0)} total",
            direction="up",
        ),
        KPIResponse(
            label="Avg Latency",
            value=round(float(curr.get("avg_latency") or 0), 1),
            unit="ms",
            trend=latency_trend,
            direction=latency_dir,
        ),
        KPIResponse(
            label="Avg Cost",
            value=round(float(curr.get("avg_cost") or 0), 4),
            unit="$",
            trend=cost_trend,
            direction=cost_dir,
        ),
        KPIResponse(
            label="Total Tokens",
            value=float(total_tokens),
            unit="",
            trend="vs last period",
            direction="up",
        ),
    ]


# ─── Alerts ───────────────────────────────────────────
@router.get("/alerts", response_model=list[AlertResponse])
async def list_alerts(
    resolved: bool = Query(False),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """List alerts for the organization."""
    cursor = db.alerts.find(
        {"org_id": user["org_id"], "is_resolved": resolved}
    ).sort("created_at", -1).limit(50)
    alerts = await cursor.to_list(length=50)
    
    return [
        AlertResponse(
            id=a["_id"],
            severity=a["severity"],
            title=a["title"],
            description=a.get("description"),
            metric_name=a.get("metric_name"),
            metric_value=a.get("metric_value"),
            threshold=a.get("threshold"),
            is_resolved=a["is_resolved"],
            created_at=a["created_at"]
        ) for a in alerts
    ]


@router.patch("/alerts/{alert_id}/resolve", response_model=MessageResponse)
async def resolve_alert(
    alert_id: UUID,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    result = await db.alerts.update_one(
        {"_id": alert_id, "org_id": user["org_id"]},
        {"$set": {"is_resolved": True, "resolved_at": datetime.utcnow()}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found or already resolved")
    return MessageResponse(message="Alert resolved")
