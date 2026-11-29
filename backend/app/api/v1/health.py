"""Health check and readiness endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.database import get_db
from app.schemas.common import APIResponse, HealthStatusData, DatabaseHealth

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=APIResponse[HealthStatusData],
    status_code=status.HTTP_200_OK,
    summary="Application and Database Health Check"
)
async def check_health(db: AsyncSession = Depends(get_db)) -> APIResponse[HealthStatusData]:
    """Verify backend responsiveness and database connectivity."""
    db_status = "healthy"
    try:
        # Simple fast query to verify SQLite async connection
        result = await db.execute(text("SELECT 1"))
        _ = result.scalar()
    except Exception as e:
        db_status = f"unhealthy: {str(e)}"

    db_engine = "postgresql+asyncpg" if "postgres" in settings.DATABASE_URL else "sqlite+aiosqlite"

    import os
    gemini_key = (
        getattr(settings, "GEMINI_API_KEY", None)
        or getattr(settings, "GOOGLE_API_KEY", None)
        or os.getenv("GEMINI_API_KEY")
        or os.getenv("GOOGLE_API_KEY")
        or os.getenv("gemini_api_key")
        or os.getenv("google_api_key")
    )
    clean_k = gemini_key.strip().strip('"').strip("'") if gemini_key else None

    health_data = HealthStatusData(
        status="healthy" if db_status == "healthy" else "degraded",
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        database=DatabaseHealth(
            status=db_status,
            engine=db_engine
        ),
        modules_registered=["core", "see", "express", "speak"],
        ai_vision_status={
            "gemini_key_detected": bool(clean_k),
            "key_prefix": (clean_k[:6] + "...") if clean_k else "NONE",
            "key_len": len(clean_k) if clean_k else 0,
            "engine": getattr(settings, "SCENE_DESCRIPTION_ENGINE", "auto")
        }
    )

    return APIResponse(
        success=True,
        data=health_data,
        error=None
    )
