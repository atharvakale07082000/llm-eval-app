"""
LLM Eval Platform — Enums
Shared enums previously in models.py, now moved here for MongoDB.
"""
import enum

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MEMBER = "member"
    VIEWER = "viewer"

class PlanTier(str, enum.Enum):
    FREE = "free"
    PRO = "pro"
    ENTERPRISE = "enterprise"

class EvalStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"

class AlertSeverity(str, enum.Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"

class MetricType(str, enum.Enum):
    LLM_JUDGE = "llm_judge"
    CODE_BASED = "code_based"
    HUMAN = "human"
    COMPOSITE = "composite"
