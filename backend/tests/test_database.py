"""Unit tests for database connection and model operations."""

import pytest
from sqlalchemy import text
from app.models.base import SystemMetric


@pytest.mark.asyncio
async def test_database_connection(db_session):
    """Verify executing async raw SQL statement."""
    result = await db_session.execute(text("SELECT 1 AS num"))
    row = result.mappings().first()
    assert row["num"] == 1


@pytest.mark.asyncio
async def test_system_metric_crud(db_session):
    """Verify inserting and querying an ORM model."""
    metric = SystemMetric(
        module="see",
        action="ocr_read",
        latency_ms=125.4,
        status="success"
    )
    db_session.add(metric)
    await db_session.commit()
    await db_session.refresh(metric)

    assert metric.id is not None
    assert metric.module == "see"
    assert metric.latency_ms == 125.4
    assert metric.created_at is not None
