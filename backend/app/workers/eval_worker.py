"""
LLM Eval Platform — Evaluation Worker (MongoDB)
Celery tasks for running evaluations asynchronously.
"""
import asyncio
from uuid import UUID

from app.workers.celery_app import celery_app
from app.database import init_db, get_db
from app.services.evaluation_engine import EvaluationEngine


def run_async(coro):
    """Helper to run async code in Celery worker."""
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


@celery_app.task(
    name="app.workers.eval_worker.run_evaluation",
    bind=True,
    max_retries=3,
    default_retry_delay=60,
)
def run_evaluation(self, eval_run_id: str):
    """
    Celery task: Run an evaluation asynchronously.
    Called when a new eval run is created via the API.
    """
    async def _run():
        await init_db()
        db = get_db()
        try:
            engine = EvaluationEngine(db)
            result = await engine.run_evaluation(UUID(eval_run_id))
            return {
                "eval_run_id": str(result["_id"]),
                "status": result["status"],
                "completed_samples": result.get("completed_samples", 0),
                "total_samples": result.get("total_samples", 0),
            }
        finally:
            from app.database import close_db
            await close_db()

    try:
        return run_async(_run())
    except Exception as exc:
        raise self.retry(exc=exc)
