"""
LLM Eval Platform — Evaluations Router (MongoDB)
Start eval runs, check status, get results.
"""
import uuid
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.schemas.enums import EvalStatus
from app.schemas.schemas import (
    EvalRunCreate, EvalRunResponse, EvalResultResponse, MessageResponse,
)
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/evaluations", tags=["Evaluations"])


@router.post("", response_model=EvalRunResponse, status_code=201)
async def create_eval_run(
    data: EvalRunCreate,
    project_id: UUID = Query(..., description="Project to run evaluation on"),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Start a new evaluation run."""
    # Verify project belongs to org
    project = await db.projects.find_one({"_id": project_id, "org_id": user["org_id"]})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # If dataset specified, verify it exists
    total_samples = 0
    if data.dataset_id:
        dataset = await db.datasets.find_one({"_id": data.dataset_id, "org_id": user["org_id"]})
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")
        total_samples = dataset.get("record_count", 0)

    run_id = uuid.uuid4()
    now = datetime.utcnow()
    
    eval_run_doc = {
        "_id": run_id,
        "name": data.name or f"Eval: {data.model_name}",
        "status": EvalStatus.PENDING.value,
        "model_name": data.model_name,
        "model_provider": data.model_provider,
        "dataset_id": data.dataset_id,
        "project_id": project_id,
        "org_id": user["org_id"],
        "metrics_config": [{"name": m} for m in data.metrics],
        "results_summary": {},
        "total_samples": total_samples,
        "completed_samples": 0,
        "started_at": None,
        "completed_at": None,
        "created_at": now
    }
    await db.eval_runs.insert_one(eval_run_doc)

    # TODO: dispatch Celery task here
    # eval_worker.run_evaluation.delay(str(run_id))

    return EvalRunResponse(
        id=run_id,
        name=eval_run_doc["name"],
        status=eval_run_doc["status"],
        model_name=eval_run_doc["model_name"],
        dataset_id=eval_run_doc["dataset_id"],
        total_samples=eval_run_doc["total_samples"],
        completed_samples=eval_run_doc["completed_samples"],
        results_summary=eval_run_doc["results_summary"],
        created_at=eval_run_doc["created_at"],
        started_at=eval_run_doc["started_at"],
        completed_at=eval_run_doc["completed_at"]
    )


@router.get("", response_model=list[EvalRunResponse])
async def list_eval_runs(
    project_id: UUID = Query(...),
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """List evaluation runs for a project."""
    query = {
        "project_id": project_id,
        "org_id": user["org_id"]
    }
    if status:
        query["status"] = status
        
    cursor = db.eval_runs.find(query).sort("created_at", -1).skip((page - 1) * per_page).limit(per_page)
    runs = await cursor.to_list(length=per_page)
    
    return [
        EvalRunResponse(
            id=r["_id"],
            name=r.get("name"),
            status=r["status"],
            model_name=r["model_name"],
            dataset_id=r.get("dataset_id"),
            total_samples=r.get("total_samples", 0),
            completed_samples=r.get("completed_samples", 0),
            results_summary=r.get("results_summary", {}),
            created_at=r["created_at"],
            started_at=r.get("started_at"),
            completed_at=r.get("completed_at")
        ) for r in runs
    ]


@router.get("/{run_id}", response_model=EvalRunResponse)
async def get_eval_run(
    run_id: UUID,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    run = await db.eval_runs.find_one({"_id": run_id, "org_id": user["org_id"]})
    if not run:
        raise HTTPException(status_code=404, detail="Evaluation run not found")
        
    return EvalRunResponse(
        id=run["_id"],
        name=run.get("name"),
        status=run["status"],
        model_name=run["model_name"],
        dataset_id=run.get("dataset_id"),
        total_samples=run.get("total_samples", 0),
        completed_samples=run.get("completed_samples", 0),
        results_summary=run.get("results_summary", {}),
        created_at=run["created_at"],
        started_at=run.get("started_at"),
        completed_at=run.get("completed_at")
    )


@router.get("/{run_id}/results", response_model=list[EvalResultResponse])
async def get_eval_results(
    run_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Get individual results for an evaluation run."""
    # Verify run belongs to org
    run = await db.eval_runs.find_one({"_id": run_id, "org_id": user["org_id"]})
    if not run:
        raise HTTPException(status_code=404, detail="Evaluation run not found")

    cursor = db.eval_results.find({"eval_run_id": run_id}).sort("created_at", 1).skip((page - 1) * per_page).limit(per_page)
    results = await cursor.to_list(length=per_page)
    
    return [
        EvalResultResponse(
            id=r["_id"],
            input_text=r["input_text"],
            output_text=r["output_text"],
            expected_output=r.get("expected_output"),
            scores=r.get("scores", {}),
            judge_reasoning=r.get("judge_reasoning", {}),
            latency_ms=r.get("latency_ms"),
            tokens_input=r.get("tokens_input"),
            tokens_output=r.get("tokens_output"),
            cost_usd=r.get("cost_usd"),
            created_at=r["created_at"]
        ) for r in results
    ]
