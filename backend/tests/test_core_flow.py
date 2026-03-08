import pytest
import uuid
import asyncio
from api_client import BaseApiClient

async def setup_auth(api: BaseApiClient):
    unique_id = str(uuid.uuid4())[:8]
    email = f"test_{unique_id}@example.com"
    password = "secure_password_123"
    
    register_data = {
        "email": email,
        "password": password,
        "full_name": "Test User",
        "org_name": f"Test Org {unique_id}"
    }
    response = await api.post("/auth/register", json=register_data)
    data = response.json()
    api.set_token(data["access_token"])
    api.org_id = data["user"]["org_id"]
    return data

@pytest.mark.asyncio
async def test_projects_datasets_evals_flow():
    async with BaseApiClient() as api:
        await setup_auth(api)

        # 1. Create Project
        project_name = f"Test Project {uuid.uuid4().hex[:6]}"
        response = await api.post("/projects", json={"name": project_name})
        assert response.status_code == 201
        project = response.json()
        project_id = project["id"]
        assert project["name"] == project_name

        # 2. List Projects
        response = await api.get("/projects")
        assert response.status_code == 200
        assert any(p["id"] == project_id for p in response.json())

        # 3. Create Dataset
        dataset_name = f"Test Dataset {uuid.uuid4().hex[:6]}"
        response = await api.post(f"/datasets?project_id={project_id}", json={
            "name": dataset_name,
            "description": "A test dataset",
            "format": "jsonl"
        })
        assert response.status_code == 201
        dataset = response.json()
        dataset_id = dataset["id"]

        # 4. Add Records to Dataset
        records = [
            {"input_text": "Hello", "expected_output": "Hi there", "context": "Greeting"},
            {"input_text": "What is 2+2?", "expected_output": "4", "context": "Math"}
        ]
        response = await api.post(f"/datasets/{dataset_id}/records", json=records)
        assert response.status_code == 201
        assert "Added 2 records" in response.json()["message"]

        # 5. Create Eval Run
        eval_data = {
            "name": "Test Eval Run",
            "model_name": "gpt-3.5-turbo",
            "model_provider": "openai",
            "dataset_id": dataset_id,
            "metrics": ["correctness"]
        }
        response = await api.post(f"/evaluations?project_id={project_id}", json=eval_data)
        assert response.status_code == 201
        eval_run = response.json()
        eval_run_id = eval_run["id"]

        # 6. List Eval Runs
        response = await api.get(f"/evaluations?project_id={project_id}")
        assert response.status_code == 200
        assert any(r["id"] == eval_run_id for r in response.json())

        # 7. Get Eval Run
        response = await api.get(f"/evaluations/{eval_run_id}")
        assert response.status_code == 200
        assert response.json()["id"] == eval_run_id

if __name__ == "__main__":
    asyncio.run(test_projects_datasets_evals_flow())
