import pytest
import uuid
import asyncio
from api_client import BaseApiClient

async def setup_project(api: BaseApiClient):
    unique_id = str(uuid.uuid4())[:8]
    email = f"test_{unique_id}@example.com"
    password = "secure_password_123"
    
    # Register
    register_data = {
        "email": email,
        "password": password,
        "full_name": "Test User",
        "org_name": f"Test Org {unique_id}"
    }
    response = await api.post("/auth/register", json=register_data)
    data = response.json()
    api.set_token(data["access_token"])
    
    # Create Project
    response = await api.post("/projects", json={"name": "Monitoring Test Project"})
    return response.json()["id"]

@pytest.mark.asyncio
async def test_monitoring_flow():
    async with BaseApiClient() as api:
        project_id = await setup_project(api)

        # 1. Log Trace
        trace_data = {
            "model_name": "gpt-4",
            "prompt": "Say hello",
            "response": "Hello!",
            "latency_ms": 150,
            "tokens_input": 5,
            "tokens_output": 2,
            "cost_usd": 0.0001
        }
        response = await api.post(f"/monitoring/traces?project_id={project_id}", json=trace_data)
        assert response.status_code == 201
        trace = response.json()
        assert trace["model_name"] == "gpt-4"

        # 2. List Traces
        response = await api.get(f"/monitoring/traces?project_id={project_id}")
        assert response.status_code == 200
        assert len(response.json()) >= 1

        # 3. Get KPIs
        response = await api.get(f"/monitoring/kpis?project_id={project_id}")
        assert response.status_code == 200
        kpis = response.json()
        assert any(k["label"] == "Requests" for k in kpis)
        assert any(k["label"] == "Avg Latency" for k in kpis)

        # 4. List Alerts
        response = await api.get("/monitoring/alerts")
        assert response.status_code == 200
        # Might be empty, but should succeed

if __name__ == "__main__":
    asyncio.run(test_monitoring_flow())
