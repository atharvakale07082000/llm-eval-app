"""
LLM Eval Platform — Playground Router
Multi-model testing with live evaluations.
"""
import time
import httpx
from fastapi import APIRouter, Depends, HTTPException
from app.schemas.schemas import PlaygroundRequest, PlaygroundResponse
from app.services.evaluation_engine import BUILTIN_METRICS
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/playground", tags=["Playground"])

async def call_llm(provider: str, model: str, prompt: str, api_key: str):
    start_time = time.time()
    output = ""
    cost = 0.0

    async with httpx.AsyncClient() as client:
        try:
            if provider == "openai":
                response = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": model,
                        "messages": [{"role": "user", "content": prompt}]
                    },
                    timeout=30.0
                )
                if response.status_code != 200:
                    raise HTTPException(status_code=response.status_code, detail=f"OpenAI Error: {response.text}")
                data = response.json()
                output = data["choices"][0]["message"]["content"]
                cost = (data["usage"]["total_tokens"] / 1000) * 0.002
            
            elif provider == "anthropic":
                response = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": api_key,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json"
                    },
                    json={
                        "model": model,
                        "max_tokens": 1024,
                        "messages": [{"role": "user", "content": prompt}]
                    },
                    timeout=30.0
                )
                if response.status_code != 200:
                    raise HTTPException(status_code=response.status_code, detail=f"Anthropic Error: {response.text}")
                data = response.json()
                output = data["content"][0]["text"]
                cost = 0.015 # Hardcoded for demo
            
            elif provider == "google":
                # Google Gemini API
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
                response = await client.post(
                    url,
                    json={
                        "contents": [{"parts": [{"text": prompt}]}]
                    },
                    timeout=30.0
                )
                if response.status_code != 200:
                    raise HTTPException(status_code=response.status_code, detail=f"Google Error: {response.text}")
                data = response.json()
                output = data["candidates"][0]["content"]["parts"][0]["text"]
                cost = 0.0005

            else:
                raise HTTPException(status_code=400, detail=f"Provider {provider} not supported.")
        except httpx.TimeoutException:
            raise HTTPException(status_code=504, detail="LLM Provider Timeout")
        except Exception as e:
            if isinstance(e, HTTPException): raise e
            raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")

    latency = (time.time() - start_time) * 1000
    return output, latency, cost

@router.post("/test", response_model=PlaygroundResponse)
async def test_prompt(data: PlaygroundRequest, user: dict = Depends(get_current_user)):
    """Test a prompt against a specific model with user-provided API key."""
    # 1. Call the LLM
    output, latency, cost = await call_llm(data.provider, data.model_name, data.prompt, data.api_key)

    # 2. Run Live Evals
    scores = {}
    if data.reference:
        for metric_name in data.metrics:
            if metric_name in BUILTIN_METRICS:
                scores[metric_name] = BUILTIN_METRICS[metric_name](output, data.reference)
    
    return PlaygroundResponse(
        model_output=output,
        scores=scores,
        latency_ms=latency,
        cost_usd=cost
    )
