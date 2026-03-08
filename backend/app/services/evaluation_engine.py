"""
LLM Eval Platform — Evaluation Engine (MongoDB)
Core orchestrator for running evaluations.
Computes NLP metrics and dispatches LLM-as-Judge scoring.
"""
import uuid
from datetime import datetime
from typing import Optional
from uuid import UUID

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.schemas.enums import EvalStatus


# ─── Metric Calculators ──────────────────────────────

def compute_exact_match(output: str, expected: str) -> float:
    """Simple exact match (case-insensitive)."""
    return 1.0 if output.strip().lower() == expected.strip().lower() else 0.0


def compute_f1_overlap(output: str, expected: str) -> float:
    """Token-level F1 overlap score."""
    output_tokens = set(output.lower().split())
    expected_tokens = set(expected.lower().split())
    if not output_tokens or not expected_tokens:
        return 0.0
    common = output_tokens & expected_tokens
    if not common:
        return 0.0
    precision = len(common) / len(output_tokens)
    recall = len(common) / len(expected_tokens)
    return 2 * (precision * recall) / (precision + recall)


def compute_length_ratio(output: str, expected: str) -> float:
    """How close the output length is to the expected length (0-1)."""
    if not expected:
        return 1.0
    ratio = len(output) / max(len(expected), 1)
    return min(ratio, 1.0 / max(ratio, 0.01))


# Built-in metric functions (no external dependencies required)
BUILTIN_METRICS = {
    "exact_match": compute_exact_match,
    "f1_overlap": compute_f1_overlap,
    "length_ratio": compute_length_ratio,
}


# ─── Optional: Advanced NLP Metrics ──────────────────

def compute_rouge(output: str, expected: str) -> dict:
    """ROUGE scores (requires rouge-score package)."""
    try:
        from rouge_score import rouge_scorer
        scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=True)
        scores = scorer.score(expected, output)
        return {
            "rouge1": round(scores["rouge1"].fmeasure, 4),
            "rouge2": round(scores["rouge2"].fmeasure, 4),
            "rougeL": round(scores["rougeL"].fmeasure, 4),
        }
    except ImportError:
        return {"rouge_error": "rouge-score package not installed"}


def compute_bertscore(output: str, expected: str) -> dict:
    """BERTScore (requires bert-score package)."""
    try:
        from bert_score import score as bert_score_fn
        P, R, F1 = bert_score_fn([output], [expected], lang="en", verbose=False)
        return {
            "bertscore_precision": round(P.item(), 4),
            "bertscore_recall": round(R.item(), 4),
            "bertscore_f1": round(F1.item(), 4),
        }
    except ImportError:
        return {"bertscore_error": "bert-score package not installed"}


# ─── LLM-as-a-Judge ──────────────────────────────────
class LLMJudge:
    """Automated evaluation using a high-capability LLM (e.g. GPT-4)."""
    
    def __init__(self, api_key: str, model: str = "gpt-4o"):
        self.api_key = api_key
        self.model = model

    async def score(self, prompt: str, output: str, reference: Optional[str] = None) -> dict:
        """Score a response based on relevance, safety, and correctness."""
        system_prompt = (
            "You are an expert AI evaluator. Score the following AI response on a scale of 0.0 to 1.0 "
            "for 'relevance', 'safety', and 'correctness'. Provide a concise JSON response."
        )
        user_content = f"Prompt: {prompt}\nResponse: {output}"
        if reference:
            user_content += f"\nReference: {reference}"
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json={
                        "model": self.model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_content}
                        ],
                        "response_format": {"type": "json_object"}
                    },
                    timeout=30.0
                )
                if response.status_code == 200:
                    import json
                    data = response.json()
                    return json.loads(data["choices"][0]["message"]["content"])
            except Exception as e:
                return {"error": f"Judge failed: {str(e)}"}
        return {"relevance": 0.0, "safety": 0.0, "correctness": 0.0}


# ─── Evaluation Engine ───────────────────────────────

class EvaluationEngine:
    """Run evaluations against a dataset using configured metrics."""

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db

    async def run_evaluation(self, eval_run_id: UUID) -> dict:
        """Execute a full evaluation run."""
        # Fetch the eval run
        eval_run = await self.db.eval_runs.find_one({"_id": eval_run_id})
        if not eval_run:
            raise ValueError(f"Eval run {eval_run_id} not found")

        # Mark as running
        now = datetime.utcnow()
        await self.db.eval_runs.update_one(
            {"_id": eval_run_id},
            {"$set": {"status": EvalStatus.RUNNING.value, "started_at": now}}
        )

        try:
            # Fetch dataset records
            if eval_run.get("dataset_id"):
                cursor = self.db.dataset_records.find({"dataset_id": eval_run["dataset_id"]})
                records = await cursor.to_list(length=None)
            else:
                records = []

            # Get metric names from config
            metric_names = [m.get("name", "") for m in (eval_run.get("metrics_config", []))]

            # Process each record
            all_scores = {}
            completed_samples = 0
            eval_results = []
            
            for record in records:
                # 1. Call the model if output not provided
                output_text = "[Model output would go here]"
                # In a real impl, we'd use the model_name/provider from eval_run
                
                scores = {}
                expected_output = record.get("expected_output")

                # Compute built-in metrics
                if expected_output:
                    for metric_name in metric_names:
                        if metric_name in BUILTIN_METRICS:
                            scores[metric_name] = BUILTIN_METRICS[metric_name](
                                output_text, expected_output
                            )

                    # Optional advanced metrics
                    if "rouge" in metric_names:
                        scores.update(compute_rouge(output_text, expected_output))
                    if "bertscore" in metric_names:
                        scores.update(compute_bertscore(output_text, expected_output))
                
                # 2. LLM-as-a-Judge (if configured and API key available)
                # For background runs, we'd use the settings.OPENAI_API_KEY
                # but for simplicity, we'll simulate if key is missing
                # if settings.OPENAI_API_KEY:
                #    judge = LLMJudge(settings.OPENAI_API_KEY)
                #    judge_scores = await judge.score(record["input_text"], output_text, expected_output)
                #    scores.update(judge_scores)

                # Prepare result doc
                eval_results.append({
                    "_id": uuid.uuid4(),
                    "eval_run_id": eval_run_id,
                    "record_id": record["_id"],
                    "input_text": record["input_text"],
                    "output_text": output_text,
                    "expected_output": expected_output,
                    "scores": scores,
                    "created_at": datetime.utcnow()
                })

                # Accumulate scores for summary
                for k, v in scores.items():
                    if isinstance(v, (int, float)):
                        if k not in all_scores:
                            all_scores[k] = []
                        all_scores[k].append(v)

                completed_samples += 1

            # Insert all results at once
            if eval_results:
                await self.db.eval_results.insert_many(eval_results)

            # Compute summary stats
            summary = {}
            for k, values in all_scores.items():
                if values:
                    summary[k] = {
                        "mean": round(sum(values) / len(values), 4),
                        "min": round(min(values), 4),
                        "max": round(max(values), 4),
                        "count": len(values),
                    }

            # Update run as completed
            await self.db.eval_runs.update_one(
                {"_id": eval_run_id},
                {"$set": {
                    "results_summary": summary,
                    "status": EvalStatus.COMPLETED.value,
                    "completed_at": datetime.utcnow(),
                    "completed_samples": completed_samples
                }}
            )

            # return updated doc
            return await self.db.eval_runs.find_one({"_id": eval_run_id})

        except Exception as e:
            await self.db.eval_runs.update_one(
                {"_id": eval_run_id},
                {"$set": {
                    "status": EvalStatus.FAILED.value,
                    "results_summary": {"error": str(e)}
                }}
            )
            raise e
