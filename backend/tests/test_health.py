"""Unit and integration tests for the /api/health endpoint."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check_endpoint(async_client: AsyncClient):
    """Test health check returns 200 OK and valid health payload."""
    response = await async_client.get("/api/health")
    assert response.status_code == 200

    data = response.json()
    assert data["success"] is True
    assert data["error"] is None
    assert "timestamp" in data

    payload = data["data"]
    assert payload["status"] == "healthy"
    assert payload["version"] == "0.1.0"
    assert payload["database"]["status"] == "healthy"
    assert payload["database"]["engine"] == "sqlite+aiosqlite"
    assert "core" in payload["modules_registered"]


@pytest.mark.asyncio
async def test_root_endpoint(async_client: AsyncClient):
    """Test root metadata endpoint."""
    response = await async_client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["app"] == "SAARTHI"
