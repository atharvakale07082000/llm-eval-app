"""
LLM Eval Platform — Projects Router (MongoDB)
"""
import re
import uuid
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database import get_db
from app.schemas.schemas import ProjectCreate, ProjectResponse, MessageResponse
from app.middleware.auth import get_current_user


router = APIRouter(prefix="/projects", tags=["Projects"])


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


@router.post("", response_model=ProjectResponse, status_code=201)
async def create_project(
    data: ProjectCreate,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    slug = slugify(data.name)

    # Check for duplicate slug within org
    existing = await db.projects.find_one({"org_id": user["org_id"], "slug": slug})
    if existing:
        raise HTTPException(status_code=400, detail="Project with this name already exists")

    project_id = uuid.uuid4()
    now = datetime.utcnow()
    project_doc = {
        "_id": project_id,
        "name": data.name,
        "slug": slug,
        "org_id": user["org_id"],
        "created_at": now
    }
    
    await db.projects.insert_one(project_doc)
    
    return ProjectResponse(
        id=project_id,
        name=data.name,
        slug=slug,
        created_at=now
    )


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    cursor = db.projects.find({"org_id": user["org_id"]}).sort("created_at", -1)
    projects = await cursor.to_list(length=100)
    
    return [
        ProjectResponse(
            id=p["_id"],
            name=p["name"],
            slug=p["slug"],
            created_at=p["created_at"]
        ) for p in projects
    ]


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: UUID,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    project = await db.projects.find_one({"_id": project_id, "org_id": user["org_id"]})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    return ProjectResponse(
        id=project["_id"],
        name=project["name"],
        slug=project["slug"],
        created_at=project["created_at"]
    )


@router.delete("/{project_id}", response_model=MessageResponse)
async def delete_project(
    project_id: UUID,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    result = await db.projects.delete_one({"_id": project_id, "org_id": user["org_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Cascade delete (eval runs, traces, datasets)
    await db.datasets.delete_many({"project_id": project_id})
    await db.eval_runs.delete_many({"project_id": project_id})
    await db.traces.delete_many({"project_id": project_id})
    
    return MessageResponse(message="Project deleted")
