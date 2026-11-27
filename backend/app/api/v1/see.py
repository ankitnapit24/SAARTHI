"""API endpoints for SEE module (Phase 3: Scene Description)."""

import logging
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, status
from app.schemas.common import APIResponse
from app.schemas.scene import SceneDescriptionData
from app.services.scene.service import SceneDescriptionService

logger = logging.getLogger("saarthi.api.see")
router = APIRouter(prefix="/see", tags=["SEE Module"])

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/bmp",
}


@router.post(
    "/describe-scene",
    response_model=APIResponse[SceneDescriptionData],
    summary="Generate Grounded Scene Description",
    description="Analyzes an uploaded camera frame or image and returns a concise, accessible scene description."
)
async def describe_scene(
    file: UploadFile = File(..., description="Captured image file (JPEG, PNG, WebP)"),
    language: str = Form("en", description="Target output language ('en' or 'hi')"),
    detail_level: str = Form("standard", description="Detail level ('brief' or 'standard')")
) -> APIResponse[SceneDescriptionData]:
    """Process an image in-memory and generate an accessible scene description."""
    content_type = file.content_type or ""
    if content_type.lower() not in ALLOWED_CONTENT_TYPES and not file.filename.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".bmp")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image format '{content_type}'. Allowed formats: JPEG, PNG, WebP, BMP."
        )

    try:
        image_bytes = await file.read()
        service = SceneDescriptionService.get_instance()
        data = await service.describe_image_bytes(
            image_bytes=image_bytes,
            language=language.lower().strip(),
            detail_level=detail_level.lower().strip()
        )
        return APIResponse(
            success=True,
            data=data,
            error=None
        )
    except ValueError as val_err:
        err_status = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", status.HTTP_422_UNPROCESSABLE_ENTITY)
        raise HTTPException(
            status_code=err_status,
            detail=str(val_err)
        )
    except Exception as exc:
        logger.error(f"Scene description failure: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while analyzing the scene image."
        )
    finally:
        await file.close()
