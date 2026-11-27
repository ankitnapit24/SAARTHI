"""Main API v1 router consolidating all sub-routers."""

from fastapi import APIRouter
from app.api.v1.health import router as health_router
from app.api.v1.see import router as see_router

api_v1_router = APIRouter()

# Register health check
api_v1_router.include_router(health_router)

# Register SEE module routes (Phase 3: Scene Description)
api_v1_router.include_router(see_router)
