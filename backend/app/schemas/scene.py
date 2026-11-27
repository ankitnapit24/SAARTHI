"""Pydantic schemas for SEE Scene Description (Phase 3)."""

from typing import List, Optional
from pydantic import BaseModel, Field


class SceneDescriptionRequest(BaseModel):
    """Optional JSON parameters for scene description."""
    language: str = Field(default="en", description="Target description language: 'en' or 'hi'")
    detail_level: str = Field(default="standard", description="Detail level: 'brief' or 'standard'")


class SceneDescriptionData(BaseModel):
    """Payload data returned by the scene description endpoint."""
    description: str = Field(
        ...,
        description="Grounded, accessible natural language description of the scene",
        json_schema_extra={"example": "The image appears to show an indoor room. A person is seated near the center, with a table on the right."}
    )
    language: str = Field(
        ...,
        description="Output language code: 'en' for English, 'hi' for Hindi",
        json_schema_extra={"example": "en"}
    )
    confidence: Optional[float] = Field(
        default=None,
        description="Optional calibrated confidence score (null when using generative VLM captioning where per-token or sequence confidence is uncalibrated)",
        ge=0.0,
        le=1.0,
        json_schema_extra={"example": None}
    )
    scene_type: str = Field(
        ...,
        description="Inferred environmental context: 'indoor', 'outdoor', or 'ambiguous'",
        json_schema_extra={"example": "indoor"}
    )
    objects_detected: List[str] = Field(
        default_factory=list,
        description="List of prominent grounded objects visible in the scene",
        json_schema_extra={"example": ["person", "table", "chair"]}
    )
    people_count: Optional[int] = Field(
        default=None,
        description="Generic count of visible persons without identifying individuals",
        json_schema_extra={"example": 1}
    )
    lighting_condition: Optional[str] = Field(
        default="normal",
        description="Estimated illumination: 'bright', 'normal', 'low_light', or 'underexposed'",
        json_schema_extra={"example": "normal"}
    )
    engine: str = Field(
        ...,
        description="Inference engine or model identifier used to produce the description",
        json_schema_extra={"example": "blip-image-captioning-base"}
    )
    provider: str = Field(
        default="heuristic",
        description="Active provider type: 'blip' or 'heuristic'",
        json_schema_extra={"example": "blip"}
    )
    is_neural: bool = Field(
        default=False,
        description="True if a deep learning Vision-Language Model executed; False if heuristic fallback ran",
        json_schema_extra={"example": True}
    )
    model_name: str = Field(
        default="heuristic-fallback",
        description="Explicit name of the model or algorithm that generated the description",
        json_schema_extra={"example": "Salesforce/blip-image-captioning-base"}
    )
    fallback_reason: Optional[str] = Field(
        default=None,
        description="Explanation if neural VLM was bypassed or unavailable",
        json_schema_extra={"example": None}
    )
    processing_time_ms: int = Field(
        ...,
        description="Total server-side processing latency in milliseconds",
        json_schema_extra={"example": 450}
    )
    disclaimer: str = Field(
        default="This AI-generated description is an assistive aid and may not capture all details or hazards. Single-camera imagery does not measure physical distance.",
        description="Mandatory accessibility safety notice"
    )
