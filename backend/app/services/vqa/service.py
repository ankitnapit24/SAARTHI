"""Master Visual Question Answering Service coordinating provider dispatch and image validation."""

import io
import time
import logging
from typing import Optional
from PIL import Image, UnidentifiedImageError

from app.schemas.vqa import VQAData
from app.services.vqa.base import BaseVQADescriber
from app.services.vqa.blip_vqa import BlipVQADescriber
from app.services.vqa.heuristic_vqa import HeuristicVQADescriber
from app.services.vqa.guardrails import evaluate_vqa_guardrails

logger = logging.getLogger("saarthi.vqa.service")


class VQAService:
    """Coordinates Visual Question Answering inference with zero-cloud fallback."""

    _instance: Optional["VQAService"] = None

    def __init__(self):
        self._heuristic_vqa = HeuristicVQADescriber()
        self._blip_vqa = BlipVQADescriber()

    @classmethod
    def get_instance(cls) -> "VQAService":
        if cls._instance is None:
            cls._instance = VQAService()
        return cls._instance

    def _select_provider(self) -> BaseVQADescriber:
        """Choose the optimal available provider based on local weights and environment."""
        if self._blip_vqa.is_available():
            return self._blip_vqa
        return self._heuristic_vqa

    async def answer_image_question(
        self,
        image_bytes: bytes,
        question: str,
        language: str = "en"
    ) -> VQAData:
        """Validate uploaded image bytes in-memory and execute question answering."""
        start_time = time.perf_counter()
        if not image_bytes or len(image_bytes) == 0:
            raise ValueError("Empty image data provided.")

        if len(image_bytes) > 10 * 1024 * 1024:
            raise ValueError("Image file size exceeds maximum permitted limit (10 MB).")

        clean_q = question.strip() if question else ""
        if not clean_q:
            raise ValueError("Question cannot be empty.")

        if len(clean_q) > 300:
            raise ValueError("Question exceeds maximum length of 300 characters.")

        try:
            # Strictly in-memory image validation - NEVER writes to disk
            img = Image.open(io.BytesIO(image_bytes))
            img.verify()
            img = Image.open(io.BytesIO(image_bytes))
        except (UnidentifiedImageError, Exception) as exc:
            raise ValueError(f"Invalid or corrupted image format: {str(exc)}")

        # Dimension clamp to prevent memory or CPU exhaustion
        max_dim = 2048
        if img.width > max_dim or img.height > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.BILINEAR)

        # Check deterministic safety guardrails before allocating neural resources or dispatching inference
        guardrail = evaluate_vqa_guardrails(clean_q)
        if not guardrail.is_safe:
            lang_code = language.lower().strip()
            refusal = guardrail.get_refusal(language=lang_code)
            elapsed_ms = int((time.perf_counter() - start_time) * 1000)
            logger.info(f"VQA safety guardrail triggered: {guardrail.category} for question '{clean_q}'")
            return VQAData(
                original_question=clean_q,
                answer=refusal,
                confidence=None,
                language=lang_code,
                provider="guardrail",
                model_name="DeterministicSafetyPolicy",
                is_neural=False,
                processing_time_ms=elapsed_ms,
                guardrail_triggered=guardrail.category,
                disclaimer="Safety Policy Refusal: This question involves physical navigation or identity safety."
            )

        # Check Cloud AI (Gemini Flash / Hugging Face Serverless)
        import os
        from app.core.config import settings

        gemini_key = (
            getattr(settings, "GEMINI_API_KEY", None)
            or getattr(settings, "GOOGLE_API_KEY", None)
            or os.getenv("GEMINI_API_KEY")
            or os.getenv("GOOGLE_API_KEY")
            or os.getenv("gemini_api_key")
            or os.getenv("google_api_key")
        )
        logger.info(f"VQA requested for question '{clean_q}'. Cloud vision key available: {bool(gemini_key)}")
        if gemini_key:
            try:
                from app.services.vqa.cloud_vqa import answer_vqa_with_gemini
                cloud_ans = await answer_vqa_with_gemini(image_bytes, clean_q, gemini_key, language=language)
                if cloud_ans:
                    return cloud_ans
                logger.warning("Cloud Gemini VQA returned None, proceeding to fallback.")
            except Exception as e:
                logger.warning(f"Cloud Gemini VQA failed, falling back: {e}", exc_info=True)

        hf_token = getattr(settings, "HF_TOKEN", None) or getattr(settings, "HUGGINGFACE_API_KEY", None) or os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_API_KEY")
        if hf_token:
            try:
                from app.services.vqa.cloud_vqa import answer_vqa_with_hf
                cloud_ans = await answer_vqa_with_hf(image_bytes, clean_q, hf_token=hf_token, language=language)
                if cloud_ans:
                    return cloud_ans
            except Exception as e:
                logger.warning(f"Cloud HF VQA failed, falling back: {e}")

        provider = self._select_provider()
        try:
            return await provider.answer_question(img, question=clean_q, language=language)
        except Exception as exc:
            logger.warning(f"Primary VQA provider failed: {exc}. Falling back to HeuristicVQADescriber.")
            return await self._heuristic_vqa.answer_question(img, question=clean_q, language=language)
