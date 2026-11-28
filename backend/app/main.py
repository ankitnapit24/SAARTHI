"""SAARTHI Backend Application Main Entry Point."""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import init_db, close_db
from app.core.errors import register_exception_handlers
from app.api.v1.router import api_v1_router
from app.schemas.common import APIResponse

# Configure logging
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("saarthi.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for application startup and shutdown events."""
    logger.info(f"Starting {settings.PROJECT_NAME} v{settings.VERSION} [{settings.ENVIRONMENT}]")
    # Initialize database tables
    await init_db()
    yield
    # Cleanup resources on shutdown
    logger.info(f"Shutting down {settings.PROJECT_NAME}...")
    await close_db()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Store debug flag in app state for exception handlers
app.state.debug = settings.DEBUG

# Configure Cross-Origin Resource Sharing (CORS)
cors_origins = list(settings.CORS_ORIGINS)
allow_all = "*" in cors_origins or settings.ENVIRONMENT == "production"

if allow_all:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|.*\.vercel\.app|.*\.onrender\.com)(:\d+)?$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Register centralized exception handlers
register_exception_handlers(app)

# Include API v1 router under /api/v1 and also provide direct /api/health
app.include_router(api_v1_router, prefix=settings.API_PREFIX)
app.include_router(api_v1_router, prefix=f"{settings.API_PREFIX}/v1")


@app.get("/", response_model=APIResponse[dict], tags=["Root"])
async def root():
    """Root metadata endpoint."""
    return APIResponse(
        success=True,
        data={
            "app": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "description": settings.DESCRIPTION,
            "health_check": f"{settings.API_PREFIX}/health",
            "docs": "/docs"
        },
        error=None
    )
