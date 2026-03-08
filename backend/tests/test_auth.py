import pytest
import uuid
import asyncio
from api_client import BaseApiClient

@pytest.mark.asyncio
async def test_auth_flow():
    async with BaseApiClient() as api:
        unique_id = str(uuid.uuid4())[:8]
        email = f"test_{unique_id}@example.com"
        password = "secure_password_123_long_enough_to_test_pre_hashing"
        full_name = "Test User"
        org_name = f"Test Org {unique_id}"

        # 1. Register
        register_data = {
            "email": email,
            "password": password,
            "full_name": full_name,
            "org_name": org_name
        }
        response = await api.post("/auth/register", json=register_data)
        assert response.status_code == 201
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == email
        
        token = data["access_token"]
        api.set_token(token)
        api.org_id = data["user"]["org_id"]
        api.user_id = data["user"]["id"]

        # 2. Login
        login_data = {"email": email, "password": password}
        response = await api.post("/auth/login", json=login_data)
        assert response.status_code == 200
        assert "access_token" in response.json()

        # 3. Get Me
        response = await api.get("/auth/me")
        assert response.status_code == 200
        assert response.json()["email"] == email

        # 4. Create API Key
        key_data = {"name": "Test API Key"}
        response = await api.post("/auth/api-keys", json=key_data)
        assert response.status_code == 201
        key_data = response.json()
        assert "full_key" in key_data
        assert key_data["name"] == "Test API Key"

        # 5. List API Keys
        response = await api.get("/auth/api-keys")
        assert response.status_code == 200
        assert len(response.json()) >= 1

        # 6. Revoke API Key
        key_id = key_data["id"]
        response = await api.delete(f"/auth/api-keys/{key_id}")
        assert response.status_code == 200
        assert response.json()["message"] == "API key revoked"

if __name__ == "__main__":
    asyncio.run(test_auth_flow())
