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


@router.get("/test-gemini")
async def test_gemini():
    """Diagnostic endpoint to test live connectivity to Google Gemini API."""
    import os
    import httpx

    gemini_key = (
        getattr(settings, "GEMINI_API_KEY", None)
        or getattr(settings, "GOOGLE_API_KEY", None)
        or os.getenv("GEMINI_API_KEY")
        or os.getenv("GOOGLE_API_KEY")
        or os.getenv("gemini_api_key")
        or os.getenv("google_api_key")
    )
    clean_k = gemini_key.strip().strip('"').strip("'") if gemini_key else None
    if not clean_k:
        return {"error": "No GEMINI_API_KEY configured."}

    results = {}
    async with httpx.AsyncClient(timeout=15.0) as client:
        for m in ["gemini-3.5-flash-lite", "gemini-3.8-flash"]:
            for ver in ["v1beta", "v1"]:
                url = f"https://generativelanguage.googleapis.com/{ver}/models/{m}:generateContent?key={clean_k}"
                # Test text
                payload_text = {"contents": [{"parts": [{"text": "Hello in 2 words"}]}]}
                try:
                    r = await client.post(url, json=payload_text)
                    results[f"text-{m}-{ver}"] = {"status": r.status_code, "body": r.text[:200]}
                except Exception as e:
                    results[f"text-{m}-{ver}"] = {"error": str(e)}

                # Test image inlineData
                import base64
                dummy_gif_b64 = "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
                payload_img = {
                    "contents": [{
                        "parts": [
                            {"text": "What is this?"},
                            {"inlineData": {"mimeType": "image/gif", "data": dummy_gif_b64}}
                        ]
                    }]
                }
                try:
                    r = await client.post(url, json=payload_img)
                    results[f"image-{m}-{ver}"] = {"status": r.status_code, "body": r.text[:200]}
                except Exception as e:
                    results[f"image-{m}-{ver}"] = {"error": str(e)}

        # Also test ListModels
        url_models = f"https://generativelanguage.googleapis.com/v1beta/models?key={clean_k}"
        try:
            r = await client.get(url_models)
            if r.status_code == 200:
                models_data = r.json()
                model_names = [m.get("name") for m in models_data.get("models", []) if "generateContent" in m.get("supportedGenerationMethods", [])]
                results["supported_models"] = model_names[:10]
            else:
                results["list_models_status"] = r.status_code
                results["list_models_body"] = r.text[:300]
        except Exception as e:
            results["list_models_error"] = str(e)

    return results
