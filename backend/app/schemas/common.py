"""Standard JSON response schemas and health contract."""

import datetime
from typing import Generic, Optional, TypeVar, Any, List
from pydantic import BaseModel, Field

T = TypeVar("T")


class APIErrorDetail(BaseModel):
    """Detailed error object conforming to standard envelope."""
    code: str = Field(..., description="Machine-readable error code")
    message: str = Field(..., description="Human-readable error description")
    details: Optional[Any] = Field(None, description="Optional extra error details or validation context")


class APIResponse(BaseModel, Generic[T]):
    """Standardized top-level API response envelope for all endpoints."""
    success: bool = Field(..., description="True if operation succeeded, false otherwise")
    data: Optional[T] = Field(None, description="Payload data returned on success")
    error: Optional[APIErrorDetail] = Field(None, description="Error details returned on failure")
    timestamp: str = Field(
        default_factory=lambda: datetime.datetime.now(datetime.timezone.utc).isoformat(),
        description="ISO 8601 UTC timestamp"
    )


class DatabaseHealth(BaseModel):
    status: str
    engine: str


class HealthStatusData(BaseModel):
    """Payload for the /api/health endpoint."""
    status: str = Field(..., json_schema_extra={"example": "healthy"})
    version: str = Field(..., json_schema_extra={"example": "0.1.0"})
    environment: str = Field(..., json_schema_extra={"example": "development"})
    database: DatabaseHealth
    modules_registered: List[str] = Field(default_factory=lambda: ["core", "see", "express", "speak"])
    ai_vision_status: Optional[dict] = None
