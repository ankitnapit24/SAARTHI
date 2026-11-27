"""Master Scene Description Service coordinating provider dispatch and validation."""

import io
import time
import logging
from typing import Optional
from PIL import Image, UnidentifiedImageError

from app.schemas.scene import SceneDescriptionData
from app.services.scene.base import BaseSceneDescriber
from app.services.scene.heuristic_describer import HeuristicVisionDescriber
from app.services.scene.blip_describer import BlipSceneDescriber

logger = logging.getLogger("saarthi.scene.service")


class SceneDescriptionService:
    """Coordinates Vision-Language Model inference with zero-cloud fallback."""

    _instance: Optional["SceneDescriptionService"] = None

    def __init__(self):
        self._heuristic_describer = HeuristicVisionDescriber()
        self._blip_describer = BlipSceneDescriber()

    @classmethod
    def get_instance(cls) -> "SceneDescriptionService":
        if cls._instance is None:
            cls._instance = SceneDescriptionService()
        return cls._instance

    def _select_provider(self) -> BaseSceneDescriber:
        """Choose the optimal available provider based on configuration and availability."""
        from app.core.config import settings

        engine_cfg = getattr(settings, "SCENE_DESCRIPTION_ENGINE", "auto").lower().strip()
        if engine_cfg == "heuristic":
            return self._heuristic_describer
        if engine_cfg == "blip":
            return self._blip_describer

        # Auto mode: Use BLIP if dependencies are available and model is cached/ready
        if self._blip_describer.is_available() and self._blip_describer.is_cached_locally():
            return self._blip_describer
        return self._heuristic_describer

    async def describe_image_bytes(
        self,
        image_bytes: bytes,
        language: str = "en",
        detail_level: str = "standard"
    ) -> SceneDescriptionData:
        """Validate uploaded image bytes in-memory and execute scene description."""
        if not image_bytes or len(image_bytes) == 0:
            raise ValueError("Empty image data provided.")

        if len(image_bytes) > 10 * 1024 * 1024:
            raise ValueError("Image file size exceeds maximum permitted limit (10 MB).")

        try:
            # Strictly in-memory image validation - NEVER writes to disk
            img = Image.open(io.BytesIO(image_bytes))
            img.verify()  # verify integrity
            # Reopen after verify() as recommended by Pillow docs
            img = Image.open(io.BytesIO(image_bytes))
        except (UnidentifiedImageError, Exception) as exc:
            raise ValueError(f"Invalid or corrupted image format: {str(exc)}")

        # Dimension clamp to prevent memory or CPU exhaustion
        max_dim = 2048
        if img.width > max_dim or img.height > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.BILINEAR)

        provider = self._select_provider()
        try:
            return await provider.describe(img, language=language, detail_level=detail_level)
        except Exception as exc:
            logger.warning(f"Primary provider failed: {exc}. Falling back to HeuristicVisionDescriber.")
            return await self._heuristic_describer.describe(img, language=language, detail_level=detail_level)
