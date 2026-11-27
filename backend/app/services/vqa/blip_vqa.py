"""Salesforce BLIP Visual Question Answering Provider.
Runs local open-source BLIP (ViT-Base VQA) on CPU with local weight caching.
"""

import time
import logging
import re
from typing import Optional
from pathlib import Path
import os
from PIL import Image

from app.services.vqa.base import BaseVQADescriber
from app.services.vqa.translator import (
    translate_question_to_english,
    translate_answer_to_hindi
)
from app.schemas.vqa import VQAData

logger = logging.getLogger("saarthi.vqa.blip")


class BlipVQADescriber(BaseVQADescriber):
    """Local Hugging Face BLIP Visual Question Answering Engine."""

    def __init__(self, model_id: str = "Salesforce/blip-vqa-base"):
        self.model_id = model_id
        self._processor = None
        self._model = None
        self._device = "cpu"
        self._is_available = None

    def is_available(self) -> bool:
        """Check if torch and transformers dependencies are installed."""
        if self._is_available is None:
            try:
                import torch
                import transformers
                self._is_available = True
                self._device = "cuda" if torch.cuda.is_available() else "cpu"
            except ImportError:
                self._is_available = False
        return self._is_available

    def is_cached_locally(self) -> bool:
        """Check if model weights are already downloaded in local Hugging Face cache."""
        hf_home = os.getenv("HF_HOME")
        if hf_home:
            cache_dir = Path(hf_home) / "hub"
        else:
            cache_dir = Path.home() / ".cache" / "huggingface" / "hub"

        model_dir = cache_dir / f"models--{self.model_id.replace('/', '--')}"
        snapshots_dir = model_dir / "snapshots"
        if not snapshots_dir.exists():
            return False

        try:
            for snapshot in snapshots_dir.iterdir():
                if (snapshot / "model.safetensors").exists() or (snapshot / "pytorch_model.bin").exists():
                    return True
        except Exception:
            pass

        return False

    def _load_model(self):
        """Lazily load the VQA model and processor into memory (100% reused across requests)."""
        if self._model is not None:
            return

        import torch
        from transformers import BlipProcessor, BlipForQuestionAnswering

        logger.info(f"Loading BLIP VQA ({self.model_id}) on device: {self._device}...")
        start = time.perf_counter()

        try:
            self._processor = BlipProcessor.from_pretrained(self.model_id, local_files_only=True)
            self._model = BlipForQuestionAnswering.from_pretrained(self.model_id, local_files_only=True)
        except Exception:
            self._processor = BlipProcessor.from_pretrained(self.model_id)
            self._model = BlipForQuestionAnswering.from_pretrained(self.model_id)

        self._model.to(self._device)
        self._model.eval()

        load_time = time.perf_counter() - start
        logger.info(f"BLIP VQA model loaded successfully in {load_time:.2f}s")

    async def answer_question(
        self,
        image: Image.Image,
        question: str,
        language: str = "en"
    ) -> VQAData:
        start_time = time.perf_counter()

        if not self.is_available():
            raise RuntimeError("PyTorch or Transformers not installed for BLIP VQA inference.")

        self._load_model()
        import torch

        rgb_img = image.convert("RGB")
        # Resize to max 512 for fast CPU inference
        max_dim = 512
        if max(rgb_img.size) > max_dim:
            rgb_img.thumbnail((max_dim, max_dim), Image.Resampling.BILINEAR)

        # Handle Hindi questions: translate to English for VQA model
        is_hindi = language == "hi" or any('\u0900' <= c <= '\u097f' for c in question)
        if is_hindi:
            inference_question = translate_question_to_english(question)
        else:
            inference_question = question.strip()

        # Execute VQA inference
        inputs = self._processor(rgb_img, inference_question, return_tensors="pt").to(self._device)
        with torch.no_grad():
            out = self._model.generate(
                **inputs,
                max_new_tokens=25
            )
        raw_answer = self._processor.decode(out[0], skip_special_tokens=True).strip()

        # Format accessible answer
        formatted_en = self._format_accessible_answer(raw_answer, inference_question)

        if is_hindi:
            final_answer = translate_answer_to_hindi(formatted_en)
            ans_lang = "hi"
        else:
            final_answer = formatted_en
            ans_lang = "en"

        processing_ms = int((time.perf_counter() - start_time) * 1000)

        return VQAData(
            answer=final_answer,
            original_question=question,
            language=ans_lang,
            provider="blip-vqa",
            model_name="Salesforce/blip-vqa-base",
            is_neural=True,
            confidence=None,  # Uncalibrated autoregressive sequence tokens
            processing_time_ms=processing_ms,
            disclaimer="This AI-generated answer is an assistive aid based on visible image evidence. It does not measure physical distance or guarantee absence of unseen hazards.",
            fallback_reason=None
        )

    def _format_accessible_answer(self, raw_answer: str, question: str) -> str:
        """Sanitize raw VQA output to comply with strict accessibility guidelines."""
        clean = raw_answer.strip()
        if not clean:
            return "The image does not provide enough visible information to answer this question."

        # If answer is vague or empty
        if clean.lower() in ["unanswerable", "unknown", "none", "nothing"]:
            return "This is not clearly visible in the image."

        # Punctuate properly
        if not clean.endswith("."):
            clean += "."
        return clean[0].upper() + clean[1:] if len(clean) > 1 else clean.upper()
