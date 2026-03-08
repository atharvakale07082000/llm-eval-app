"""
LLM Eval Platform — Auth Middleware
JWT token validation, API key auth, and user dependency for MongoDB.
"""
import hashlib
import secrets
import uuid
from datetime import datetime, timedelta
from typing import Optional
from uuid import UUID

from fastapi import Depends, HTTPException, status, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from passlib.context import CryptContext
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.config import get_settings
from app.database import get_db
from app.schemas.enums import UserRole
from app.schemas.schemas import UserResponse

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer_scheme = HTTPBearer(auto_error=False)


# ─── Password Hashing ────────────────────────────────
def hash_password(password: str) -> str:
    """Hash password using bcrypt with SHA-256 pre-hashing to bypass 72-byte limit."""
    # Pre-hash with SHA-256 and take hexdigest to ensure it fits in bcrypt's 72-byte limit
    pre_hash = hashlib.sha256(password.encode()).hexdigest()
    return pwd_context.hash(pre_hash)


def verify_password(plain: str, hashed: str) -> bool:
    """Verify password using bcrypt with SHA-256 pre-hashing."""
    pre_hash = hashlib.sha256(plain.encode()).hexdigest()
    return pwd_context.verify(pre_hash, hashed)


# ─── JWT Tokens ───────────────────────────────────────
def create_access_token(user_id: UUID, org_id: UUID) -> str:
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "org": str(org_id),
        "exp": expire,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )


# ─── API Key Hashing ─────────────────────────────────
def generate_api_key() -> tuple[str, str, str]:
    """Returns (full_key, key_prefix, key_hash)."""
    raw = secrets.token_urlsafe(32)
    full_key = f"le_{raw}"
    prefix = f"le_{raw[:4]}"
    key_hash = hashlib.sha256(full_key.encode()).hexdigest()
    return full_key, prefix, key_hash


def hash_api_key(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


# ─── Dependencies ─────────────────────────────────────
async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer_scheme),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    """
    Authenticate via JWT Bearer token OR API key.
    Returns a dict representing the User document from MongoDB.
    """
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")

    token = credentials.credentials

    # API Key auth
    if token.startswith("le_"):
        key_hash = hash_api_key(token)
        api_key = await db.api_keys.find_one({"key_hash": key_hash, "is_active": True})
        if not api_key:
            raise HTTPException(status_code=401, detail="Invalid API key")

        # Update last used
        await db.api_keys.update_one({"_id": api_key["_id"]}, {"$set": {"last_used_at": datetime.utcnow()}})

        # Get org admin user as the acting user
        user = await db.users.find_one({"org_id": api_key["org_id"], "is_active": True})
        if not user:
            raise HTTPException(status_code=401, detail="No active user for this organization")
        return user

    # JWT auth
    payload = decode_token(token)
    user_id_str = payload.get("sub")
    if not user_id_str:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    try:
        user_id = UUID(user_id_str)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid user ID in token")

    user = await db.users.find_one({"_id": user_id, "is_active": True})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def get_current_org_id(user: dict = Depends(get_current_user)) -> UUID:
    """Shortcut: extracts org_id for tenant scoping."""
    return user["org_id"]


def require_role(*roles):
    """Role-based access control dependency."""
    async def checker(user: dict = Depends(get_current_user)):
        if user.get("role") not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.get('role')}' not authorized. Required: {roles}",
            )
        return user
    return checker
