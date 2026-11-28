"""Database connection and session lifecycle management using SQLAlchemy 2.x async."""

import logging
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings

logger = logging.getLogger("saarthi.database")

# Normalize database URL for async drivers (e.g. Render / Supabase / Neon postgres://)
raw_db_url = settings.DATABASE_URL.strip()
if raw_db_url.startswith("postgres://"):
    resolved_db_url = raw_db_url.replace("postgres://", "postgresql+asyncpg://", 1)
elif raw_db_url.startswith("postgresql://") and not raw_db_url.startswith("postgresql+asyncpg://"):
    resolved_db_url = raw_db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
else:
    resolved_db_url = raw_db_url

connect_args = {}
if "sqlite" in resolved_db_url:
    connect_args = {"check_same_thread": False}

# Async engine configured with SQLite or PostgreSQL parameters
engine = create_async_engine(
    resolved_db_url,
    echo=settings.DEBUG,
    future=True,
    connect_args=connect_args
)

# Async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency for yielding database sessions."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """Initialize database tables during application startup."""
    logger.info("Initializing database tables...")
    try:
        async with engine.begin() as conn:
            # Import models here to register them with Base.metadata
            from app.models import base  # noqa: F401
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database initialized successfully.")
    except Exception as e:
        logger.warning(f"Database table creation check: {e}")


async def close_db() -> None:
    """Dispose of the database engine upon application shutdown."""
    logger.info("Disposing database engine connection pool...")
    await engine.dispose()
