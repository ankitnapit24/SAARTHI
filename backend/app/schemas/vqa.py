"""Pydantic schemas for SEE Visual Question Answering (Phase 4)."""

from typing import Optional
from pydantic import BaseModel, Field


class VQARequest(BaseModel):
    """Parameters for visual question answering."""
    question: str = Field(
        ...,
        min_length=1,
        max_length=300,
        description="The question about the image asked by the user in English or Hindi"
    )
    language: str = Field(
        default="en",
        description="Target answer language: 'en' or 'hi'"
    )


class VQAData(BaseModel):
    """Payload data returned by the VQA endpoint."""
    answer: str = Field(
        ...,
        description="Concise, grounded answer to the question based strictly on visible image evidence",
        json_schema_extra={"example": "A public bus is visible behind the pedestrians."}
    )
    original_question: str = Field(
        ...,
        description="The verbatim question asked by the user",
        json_schema_extra={"example": "What is behind the people?"}
    )
    language: str = Field(
        ...,
        description="Response language code: 'en' or 'hi'",
        json_schema_extra={"example": "en"}
    )
    provider: str = Field(
        ...,
        description="Active provider type: 'blip-vqa' or 'heuristic'",
        json_schema_extra={"example": "blip-vqa"}
    )
    model_name: str = Field(
        ...,
        description="Explicit name of the model or algorithm executing VQA",
        json_schema_extra={"example": "Salesforce/blip-vqa-base"}
    )
    is_neural: bool = Field(
        ...,
        description="True if neural Vision-Language QA ran; False if heuristic/rule-based fallback ran",
        json_schema_extra={"example": True}
    )
    confidence: Optional[float] = Field(
        default=None,
        description="Optional calibrated score (null for uncalibrated autoregressive sequence tokens)",
        ge=0.0,
        le=1.0,
        json_schema_extra={"example": None}
    )
    processing_time_ms: int = Field(
        ...,
        description="Total server-side processing latency in milliseconds",
        json_schema_extra={"example": 1420}
    )
    disclaimer: str = Field(
        default="This AI-generated answer is an assistive aid based on visible image evidence. It does not measure physical distance or guarantee absence of unseen hazards.",
        description="Mandatory accessibility safety notice"
    )
    fallback_reason: Optional[str] = Field(
        default=None,
        description="Explanation if neural VLM was bypassed or unavailable",
        json_schema_extra={"example": None}
    )
    guardrail_triggered: Optional[str] = Field(
        default=None,
        description="Safety guardrail triggered: 'physical_safety', 'physical_distance', 'personal_identity', or None",
        json_schema_extra={"example": "physical_safety"}
    )
