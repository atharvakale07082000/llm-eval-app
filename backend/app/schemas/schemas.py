"""
LLM Eval Platform — Pydantic Schemas
Request/response models for all API endpoints.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime
from uuid import UUID
from enum import Enum


# ─── Auth ─────────────────────────────────────────────
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=1, max_length=255)
    org_name: str = Field(min_length=1, max_length=255)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class UserResponse(BaseModel):
    id: UUID
    email: str
    full_name: str
    role: str
    org_id: UUID
    org_name: str | None = None

    class Config:
        from_attributes = True


class ApiKeyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class ApiKeyResponse(BaseModel):
    id: UUID
    key_prefix: str
    name: str
    created_at: datetime
    last_used_at: datetime | None

    class Config:
        from_attributes = True


class ApiKeyCreated(ApiKeyResponse):
    """Only returned once at creation — includes the full key."""
    full_key: str


# ─── Projects ─────────────────────────────────────────
class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)


class ProjectResponse(BaseModel):
    id: UUID
    name: str
    slug: str
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Datasets ─────────────────────────────────────────
class DatasetCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    format: str = "jsonl"


class DatasetResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    version: str
    format: str
    record_count: int
    created_at: datetime
    updated_at: datetime | None

    class Config:
        from_attributes = True


class DatasetRecordCreate(BaseModel):
    input_text: str
    expected_output: str | None = None
    context: str | None = None
    metadata: dict | None = None


# ─── Evaluation ───────────────────────────────────────
class EvalRunCreate(BaseModel):
    name: str | None = None
    model_name: str
    model_provider: str | None = None
    dataset_id: UUID | None = None
    metrics: list[str] = Field(default=["correctness", "relevance"])
    judge_model: str = "gpt-4.1"


class EvalRunResponse(BaseModel):
    id: UUID
    name: str | None
    status: str
    model_name: str
    dataset_id: UUID | None
    total_samples: int
    completed_samples: int
    results_summary: dict
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None

    class Config:
        from_attributes = True


class EvalResultResponse(BaseModel):
    id: UUID
    input_text: str
    output_text: str
    expected_output: str | None
    scores: dict
    judge_reasoning: dict
    latency_ms: float | None
    tokens_input: int | None
    tokens_output: int | None
    cost_usd: float | None
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Traces (Production Logging) ──────────────────────
class TraceCreate(BaseModel):
    model_name: str
    prompt: str
    response: str
    latency_ms: float | None = None
    tokens_input: int | None = None
    tokens_output: int | None = None
    cost_usd: float | None = None
    tags: dict | None = None
    session_id: str | None = None
    user_feedback: float | None = None


class TraceBatch(BaseModel):
    traces: list[TraceCreate]


class TraceResponse(BaseModel):
    id: UUID
    model_name: str
    prompt: str
    response: str
    latency_ms: float | None
    tokens_input: int | None
    tokens_output: int | None
    cost_usd: float | None
    scores: dict
    tags: dict
    session_id: str | None
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Dashboard / Monitoring ───────────────────────────
class KPIResponse(BaseModel):
    label: str
    value: float
    unit: str
    trend: str
    direction: str


class TimeSeriesPoint(BaseModel):
    timestamp: datetime
    value: float


class ModelHealthResponse(BaseModel):
    model_name: str
    quality_score: float
    hallucination_rate: float
    toxicity_rate: float
    avg_latency: float
    avg_cost: float
    status: str


class AlertResponse(BaseModel):
    id: UUID
    severity: str
    title: str
    description: str | None
    metric_name: str | None
    metric_value: float | None
    threshold: float | None
    is_resolved: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Generic ──────────────────────────────────────────
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    per_page: int
    pages: int


class MessageResponse(BaseModel):
    message: str
    detail: str | None = None


# ─── Playground ───────────────────────────────────────
class PlaygroundRequest(BaseModel):
    prompt: str
    model_name: str
    provider: str  # openai, anthropic, google
    api_key: str
    reference: str | None = None
    metrics: list[str] = ["exact_match", "f1_overlap", "length_ratio"]


class PlaygroundResponse(BaseModel):
    model_output: str
    scores: dict
    latency_ms: float
    cost_usd: float | None = None
