"""
LLM Eval — Python SDK
Drop this into your Python AI service to log traces and run evaluations.
"""
import time
import asyncio
import threading
import functools
from datetime import datetime
from typing import Optional, Callable, Any
from dataclasses import dataclass, field
from concurrent.futures import ThreadPoolExecutor

import httpx


@dataclass
class TraceData:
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


class LLMEvalClient:
    """
    Client for the LLM Eval Platform.
    
    Usage:
        client = LLMEvalClient(
            api_key="le_your_api_key",
            base_url="http://localhost:8000",
            project_id="your-project-uuid"
        )
        
        # Log a trace
        client.log(
            model_name="gpt-4.1",
            prompt="Hello, world!",
            response="Hi there!",
            latency_ms=1200,
            tokens_input=5,
            tokens_output=3,
        )
        
        # Use as decorator
        @client.trace(model_name="gpt-4.1")
        def my_function(prompt):
            return call_my_llm(prompt)
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = "http://localhost:8000",
        project_id: str = "",
        timeout: float = 10.0,
        batch_size: int = 10,
        flush_interval: float = 5.0,
    ):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.project_id = project_id
        self.timeout = timeout
        self.batch_size = batch_size
        self.flush_interval = flush_interval

        self._client = httpx.Client(
            base_url=self.base_url,
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=timeout,
        )
        self._async_client = httpx.AsyncClient(
            base_url=self.base_url,
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=timeout,
        )
        self._buffer: list[dict] = []
        self._buffer_lock = threading.Lock()
        self._executor = ThreadPoolExecutor(max_workers=2)
        self._start_flush_timer()

    def _start_flush_timer(self):
        """Periodically flush buffered traces."""
        def _run():
            while True:
                time.sleep(self.flush_interval)
                self.flush()
        t = threading.Thread(target=_run, daemon=True)
        t.start()

    # ─── Core Logging ─────────────────────────────────
    def log(
        self,
        model_name: str,
        prompt: str,
        response: str,
        latency_ms: float | None = None,
        tokens_input: int | None = None,
        tokens_output: int | None = None,
        cost_usd: float | None = None,
        tags: dict | None = None,
        session_id: str | None = None,
        user_feedback: float | None = None,
    ) -> dict | None:
        """Log a trace synchronously. Returns the created trace."""
        payload = {
            "model_name": model_name,
            "prompt": prompt,
            "response": response,
            "latency_ms": latency_ms,
            "tokens_input": tokens_input,
            "tokens_output": tokens_output,
            "cost_usd": cost_usd,
            "tags": tags or {},
            "session_id": session_id,
            "user_feedback": user_feedback,
        }
        try:
            resp = self._client.post(
                f"/api/v1/monitoring/traces?project_id={self.project_id}",
                json=payload,
            )
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error logging trace: {e}")
            return None

    def log_async(self, **kwargs):
        """Log a trace asynchronously (non-blocking) via buffer."""
        with self._buffer_lock:
            self._buffer.append(kwargs)
            if len(self._buffer) >= self.batch_size:
                self._executor.submit(self._flush_buffer)

    def flush(self):
        """Flush buffered traces to the API."""
        self._flush_buffer()

    def _flush_buffer(self):
        with self._buffer_lock:
            if not self._buffer:
                return
            batch = self._buffer.copy()
            self._buffer.clear()

        try:
            resp = self._client.post(
                f"/api/v1/monitoring/traces/batch?project_id={self.project_id}",
                json={"traces": batch},
            )
            resp.raise_for_status()
        except Exception as e:
            print(f"[LLMEval SDK] Error flushing {len(batch)} traces: {e}")
            # Re-add to buffer on failure
            with self._buffer_lock:
                self._buffer.extend(batch)

    # ─── Decorator ────────────────────────────────────
    def trace(self, model_name: str = "unknown", tags: dict | None = None):
        """
        Decorator to automatically log function calls as traces.
        
        The decorated function should accept `prompt` as first arg
        and return the response string.
        
        @client.trace(model_name="gpt-4.1")
        def my_ai_function(prompt):
            return call_llm(prompt)
        """
        def decorator(func: Callable) -> Callable:
            @functools.wraps(func)
            def wrapper(prompt: str, *args, **kwargs) -> Any:
                start = time.time()
                result = func(prompt, *args, **kwargs)
                elapsed = (time.time() - start) * 1000

                response_text = str(result)
                self.log_async(
                    model_name=model_name,
                    prompt=prompt,
                    response=response_text,
                    latency_ms=round(elapsed, 2),
                    tags={**(tags or {}), "auto_traced": True, "function": func.__name__},
                )
                return result
            return wrapper
        return decorator

    # ─── Evaluations ──────────────────────────────────
    def create_eval_run(
        self,
        model_name: str,
        dataset_id: str | None = None,
        metrics: list[str] | None = None,
        name: str | None = None,
    ) -> dict | None:
        """Create a new evaluation run."""
        payload = {
            "model_name": model_name,
            "dataset_id": dataset_id,
            "metrics": metrics or ["correctness", "relevance"],
            "name": name,
        }
        try:
            resp = self._client.post(
                f"/api/v1/evaluations?project_id={self.project_id}",
                json=payload,
            )
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error creating eval run: {e}")
            return None

    def get_eval_run(self, run_id: str) -> dict | None:
        """Get evaluation run status."""
        try:
            resp = self._client.get(f"/api/v1/evaluations/{run_id}")
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error getting eval run: {e}")
            return None

    # ─── Projects & Datasets ─────────────────────────
    def create_project(self, name: str) -> dict | None:
        try:
            resp = self._client.post("/api/v1/projects", json={"name": name})
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error creating project: {e}")
            return None

    def list_projects(self) -> list[dict]:
        try:
            resp = self._client.get("/api/v1/projects")
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error listing projects: {e}")
            return []

    def create_dataset(self, name: str, project_id: str | None = None) -> dict | None:
        pid = project_id or self.project_id
        try:
            resp = self._client.post(
                f"/api/v1/datasets?project_id={pid}",
                json={"name": name},
            )
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error creating dataset: {e}")
            return None

    def add_records(self, dataset_id: str, records: list[dict]) -> dict | None:
        try:
            resp = self._client.post(
                f"/api/v1/datasets/{dataset_id}/records",
                json=records,
            )
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"[LLMEval SDK] Error adding records: {e}")
            return None

    # ─── Cleanup ──────────────────────────────────────
    def close(self):
        """Flush remaining traces and close connections."""
        self.flush()
        self._client.close()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()

    def __del__(self):
        try:
            self.close()
        except Exception:
            pass
