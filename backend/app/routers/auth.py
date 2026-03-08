"""
LLM Eval Platform — Auth Router
Registration, login, token management, and API key endpoints.
"""
import re
import uuid
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from app.database import get_db
from app.schemas.enums import UserRole, PlanTier
from app.schemas.schemas import (
    UserCreate, UserLogin, Token, UserResponse,
    ApiKeyCreate, ApiKeyResponse, ApiKeyCreated, MessageResponse,
)
from app.middleware.auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, generate_api_key, require_role,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


@router.post("/register", response_model=Token, status_code=201)
async def register(data: UserCreate, db: AsyncIOMotorDatabase = Depends(get_db)):
    # Check if email already exists
    if await db.users.find_one({"email": data.email}):
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create organization
    org_id = uuid.uuid4()
    org_slug = slugify(data.org_name)
    org_doc = {
        "_id": org_id,
        "name": data.org_name,
        "slug": org_slug,
        "plan": PlanTier.FREE.value,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    try:
        await db.organizations.insert_one(org_doc)
    except DuplicateKeyError as e:
        if "organizations" in e.details.get("errmsg", "").lower():
            raise HTTPException(status_code=400, detail="Organization name already taken")
        raise e
    except Exception as e:
        raise e

    # Create user as admin of the org
    user_id = uuid.uuid4()
    user_doc = {
        "_id": user_id,
        "email": data.email,
        "hashed_password": hash_password(data.password),
        "full_name": data.full_name,
        "role": UserRole.ADMIN.value,
        "is_active": True,
        "org_id": org_id,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user_doc)

    token = create_access_token(user_id, org_id)
    return Token(
        access_token=token,
        user=UserResponse(
            id=user_id, email=data.email, full_name=data.full_name,
            role=UserRole.ADMIN.value, org_id=org_id, org_name=data.org_name,
        ),
    )


@router.post("/login", response_model=Token)
async def login(data: UserLogin, db: AsyncIOMotorDatabase = Depends(get_db)):
    user = await db.users.find_one({"email": data.email})

    if not user or not verify_password(data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is disabled")

    # Get org name
    org = await db.organizations.find_one({"_id": user["org_id"]})
    org_name = org["name"] if org else None

    token = create_access_token(user["_id"], user["org_id"])
    return Token(
        access_token=token,
        user=UserResponse(
            id=user["_id"], email=user["email"], full_name=user.get("full_name", ""),
            role=user.get("role", str(UserRole.MEMBER.value)), org_id=user["org_id"], org_name=org_name,
        ),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user), db: AsyncIOMotorDatabase = Depends(get_db)):
    org = await db.organizations.find_one({"_id": user["org_id"]})
    org_name = org["name"] if org else None
    
    return UserResponse(
        id=user["_id"], email=user["email"], full_name=user.get("full_name", ""),
        role=user.get("role", str(UserRole.MEMBER.value)), org_id=user["org_id"], org_name=org_name,
    )


# ─── API Keys ────────────────────────────────────────
@router.post("/api-keys", response_model=ApiKeyCreated, status_code=201)
async def create_api_key(
    data: ApiKeyCreate,
    user: dict = Depends(require_role(UserRole.ADMIN.value)),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    full_key, prefix, key_hash = generate_api_key()
    key_id = uuid.uuid4()
    now = datetime.utcnow()
    
    key_doc = {
        "_id": key_id,
        "key_hash": key_hash,
        "key_prefix": prefix,
        "name": data.name,
        "org_id": user["org_id"],
        "is_active": True,
        "last_used_at": None,
        "created_at": now
    }
    await db.api_keys.insert_one(key_doc)

    return ApiKeyCreated(
        id=key_id, key_prefix=prefix, name=data.name,
        created_at=now, last_used_at=None, full_key=full_key,
    )


@router.get("/api-keys", response_model=list[ApiKeyResponse])
async def list_api_keys(
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    cursor = db.api_keys.find({"org_id": user["org_id"], "is_active": True})
    keys = await cursor.to_list(length=100)
    
    # Map _id to id for response
    return [
        ApiKeyResponse(
            id=k["_id"], key_prefix=k["key_prefix"], name=k["name"],
            created_at=k["created_at"], last_used_at=k.get("last_used_at")
        ) for k in keys
    ]


@router.delete("/api-keys/{key_id}", response_model=MessageResponse)
async def revoke_api_key(
    key_id: UUID,
    user: dict = Depends(require_role(UserRole.ADMIN.value)),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    result = await db.api_keys.update_one(
        {"_id": key_id, "org_id": user["org_id"]},
        {"$set": {"is_active": False}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="API key not found or already revoked")
    
    return MessageResponse(message="API key revoked")
