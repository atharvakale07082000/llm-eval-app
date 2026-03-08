"""
LLM Eval Platform — Datasets Router (MongoDB)
"""
import uuid
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.schemas.schemas import (
    DatasetCreate, DatasetResponse, DatasetRecordCreate, MessageResponse,
)
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.post("", response_model=DatasetResponse, status_code=201)
async def create_dataset(
    data: DatasetCreate,
    project_id: UUID = Query(...),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    project = await db.projects.find_one({"_id": project_id, "org_id": user["org_id"]})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    dataset_id = uuid.uuid4()
    now = datetime.utcnow()
    dataset_doc = {
        "_id": dataset_id,
        "name": data.name,
        "description": data.description,
        "format": data.format,
        "version": "1.0",
        "record_count": 0,
        "project_id": project_id,
        "org_id": user["org_id"],
        "metadata": {},
        "created_at": now,
        "updated_at": now
    }
    await db.datasets.insert_one(dataset_doc)
    
    return DatasetResponse(
        id=dataset_id,
        name=data.name,
        description=data.description,
        version="1.0",
        format=data.format,
        record_count=0,
        created_at=now,
        updated_at=now
    )


@router.get("", response_model=list[DatasetResponse])
async def list_datasets(
    project_id: UUID = Query(...),
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    cursor = db.datasets.find(
        {"project_id": project_id, "org_id": user["org_id"]}
    ).sort("updated_at", -1)
    datasets = await cursor.to_list(length=100)
    
    return [
        DatasetResponse(
            id=d["_id"],
            name=d["name"],
            description=d.get("description"),
            version=d.get("version", "1.0"),
            format=d.get("format", "jsonl"),
            record_count=d.get("record_count", 0),
            created_at=d["created_at"],
            updated_at=d["updated_at"]
        ) for d in datasets
    ]


@router.get("/{dataset_id}", response_model=DatasetResponse)
async def get_dataset(
    dataset_id: UUID,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    dataset = await db.datasets.find_one({"_id": dataset_id, "org_id": user["org_id"]})
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    return DatasetResponse(
        id=dataset["_id"],
        name=dataset["name"],
        description=dataset.get("description"),
        version=dataset.get("version", "1.0"),
        format=dataset.get("format", "jsonl"),
        record_count=dataset.get("record_count", 0),
        created_at=dataset["created_at"],
        updated_at=dataset["updated_at"]
    )


@router.post("/{dataset_id}/records", response_model=MessageResponse, status_code=201)
async def add_records(
    dataset_id: UUID,
    records: list[DatasetRecordCreate],
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Add records to a dataset."""
    dataset = await db.datasets.find_one({"_id": dataset_id, "org_id": user["org_id"]})
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    now = datetime.utcnow()
    db_records = [
        {
            "_id": uuid.uuid4(),
            "dataset_id": dataset_id,
            "input_text": r.input_text,
            "expected_output": r.expected_output,
            "context": r.context,
            "metadata": r.metadata or {},
            "created_at": now
        }
        for r in records
    ]
    
    if db_records:
        await db.dataset_records.insert_many(db_records)
        await db.datasets.update_one(
            {"_id": dataset_id},
            {"$inc": {"record_count": len(db_records)}, "$set": {"updated_at": now}}
        )
        
    return MessageResponse(message=f"Added {len(db_records)} records")


@router.delete("/{dataset_id}", response_model=MessageResponse)
async def delete_dataset(
    dataset_id: UUID,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    result = await db.datasets.delete_one({"_id": dataset_id, "org_id": user["org_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Cascade delete records
    await db.dataset_records.delete_many({"dataset_id": dataset_id})
    return MessageResponse(message="Dataset deleted")
