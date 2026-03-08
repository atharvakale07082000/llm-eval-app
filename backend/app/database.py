"""
LLM Eval Platform — MongoDB Database
Manages async connections using Motor.
"""
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import get_settings

settings = get_settings()

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_instance = Database()


async def init_db():
    """Initialize the MongoDB connection details."""
    try:
        db_instance.client = AsyncIOMotorClient(settings.MONGO_URI, uuidRepresentation="standard")
        db_instance.db = db_instance.client[settings.MONGO_DB]
        print(f"📦 Connected to MongoDB: {settings.MONGO_DB}")
        
        # Create necessary indexes
        await _create_indexes()
        
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        raise e

async def _create_indexes():
    """Create basic indexes for performance."""
    db = db_instance.db
    # Users
    await db.users.create_index("email", unique=True)
    await db.users.create_index("org_id")
    # Organizations
    await db.organizations.create_index("name", unique=True)
    # API Keys
    await db.api_keys.create_index("key_hash", unique=True)
    await db.api_keys.create_index("org_id")
    # Projects
    await db.projects.create_index([("org_id", 1), ("slug", 1)], unique=True)
    # Traces
    await db.traces.create_index([("org_id", 1), ("project_id", 1), ("created_at", -1)])
    await db.traces.create_index([("created_at", -1)])
    # Eval Runs
    await db.eval_runs.create_index([("org_id", 1), ("project_id", 1), ("created_at", -1)])
    

async def close_db():
    if db_instance.client:
        db_instance.client.close()
        print("📦 Closed MongoDB connection")

def get_db():
    """Dependency to get the database instance."""
    return db_instance.db
