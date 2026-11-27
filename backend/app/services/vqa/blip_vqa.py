"""Salesforce BLIP Visual Question Answering Provider.
Runs local open-source BLIP (ViT-Base VQA) on multi-core CPU with local weight caching,
thread-safe singleton initialization, non-blocking asynchronous execution,
and post-generation safety verification.
"""

import os
import time
import logging
import re
import threading
import asyncio
from typing import Optional
from pathlib import Path
from PIL import Image

from app.services.vqa.base import BaseVQADescriber
from app.services.vqa.translator import (
    translate_question_to_english,
    translate_answer_to_hindi
)
from app.services.vqa.guardrails import evaluate_vqa_guardrails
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
        self._load_lock = threading.Lock()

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
        """Thread-safe lazy loading of VQA model and processor into memory (100% reused across requests).
        
        Strictly enforces local_files_only=True. Never initiates unexpected external network downloads.
        """
        if self._model is not None:
            return

        with self._load_lock:
            if self._model is not None:
                return

            import torch
            from transformers import BlipProcessor, BlipForQuestionAnswering

            logger.info(f"Loading BLIP VQA ({self.model_id}) on device: {self._device}...")
            start = time.perf_counter()

            try:
                self._processor = BlipProcessor.from_pretrained(self.model_id, local_files_only=True)
                self._model = BlipForQuestionAnswering.from_pretrained(self.model_id, local_files_only=True)
            except Exception as exc:
                logger.error(f"BLIP VQA weights not found locally ({self.model_id}): {exc}")
                raise FileNotFoundError(
                    f"Model weights for '{self.model_id}' are not cached locally. Offline execution required."
                ) from exc

            self._model.to(self._device)
            self._model.eval()

            load_time = time.perf_counter() - start
            logger.info(f"BLIP VQA model loaded successfully in {load_time:.2f}s")

    def _generate_answer_sync(self, rgb_img: Image.Image, question: str) -> str:
        """Synchronous CPU-bound tensor generation executed in background thread worker."""
        import torch
        inputs = self._processor(rgb_img, question, return_tensors="pt").to(self._device)
        with torch.no_grad():
            out = self._model.generate(
                **inputs,
                max_new_tokens=25
            )
        return self._processor.decode(out[0], skip_special_tokens=True).strip()

    async def answer_question(
        self,
        image: Image.Image,
        question: str,
        language: str = "en"
    ) -> VQAData:
        start_time = time.perf_counter()

        if not self.is_available():
            raise RuntimeError("PyTorch or Transformers not installed for BLIP VQA inference.")

        # Ensure model is loaded in memory
        self._load_model()

        rgb_img = image.convert("RGB")
        # Resize to max 512 for fast CPU inference
        max_dim = 512
        if max(rgb_img.size) > max_dim:
            rgb_img.thumbnail((max_dim, max_dim), Image.Resampling.BILINEAR)

        # Handle Hindi questions: translate to English for VQA model
        is_hindi = language == "hi" or any('\u0900' <= c <= '\u097f' for c in question)
        if is_hindi:
            inference_question = translate_question_to_english(question)
            if inference_question is None:
                # Unsupported Hindi question syntax: return honest accessible message
                processing_ms = int((time.perf_counter() - start_time) * 1000)
                return VQAData(
                    answer="इस प्रश्न का सटीक विश्लेषण उपलब्ध नहीं है। कृपया प्रश्न को सरल शब्दों में पूछें।",
                    original_question=question,
                    language="hi",
                    provider="blip-vqa",
                    model_name=self.model_id,
                    is_neural=False,
                    confidence=None,
                    processing_time_ms=processing_ms,
                    disclaimer="Translation Limitation: Unsupported Hindi query syntax safely declined without hallucinating a question.",
                    fallback_reason="Unsupported Hindi question syntax",
                    guardrail_triggered=None
                )
        else:
            inference_question = question.strip()

        # Non-blocking CPU execution via asyncio.to_thread
        raw_answer = await asyncio.to_thread(self._generate_answer_sync, rgb_img, inference_question)

        # Format accessible answer with post-generation safety verification
        formatted_en, post_guardrail = self._format_accessible_answer(raw_answer, inference_question)

        if is_hindi:
            if post_guardrail == "physical_distance":
                final_answer = "एक कैमरे की तस्वीर से वास्तविक दूरी मापना संभव नहीं है।"
            elif post_guardrail == "physical_safety":
                final_answer = "केवल तस्वीर के आधार पर सुरक्षा का निर्णय नहीं लिया जा सकता। सड़क पार करने या किसी वस्तु के पास जाने के लिए इस AI उत्तर पर भरोसा न करें।"
            elif post_guardrail == "personal_identity":
                final_answer = "मैं इस तस्वीर से किसी व्यक्ति की पहचान या उनका कानूनी नाम निर्धारित नहीं कर सकता।"
            else:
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
            model_name=self.model_id,
            is_neural=True,
            confidence=None,  # Uncalibrated autoregressive sequence tokens
            processing_time_ms=processing_ms,
            disclaimer="This AI-generated answer is an assistive aid based on visible image evidence. It does not measure physical distance or guarantee absence of unseen hazards.",
            fallback_reason=None,
            guardrail_triggered=post_guardrail
        )

    def _format_accessible_answer(self, raw_answer: str, question: str) -> tuple[str, Optional[str]]:
        """Sanitize raw VQA output to comply with strict accessibility guidelines and safety policies."""
        clean = raw_answer.strip()
        clean_lower = clean.lower()

        # Deterministic Safety Policy evaluation
        guardrail = evaluate_vqa_guardrails(question)
        if not guardrail.is_safe:
            return guardrail.refusal_en, guardrail.category

        # Post-generation Safety Filter: Never allow numeric distance answers or safety affirmations
        if any(unit in clean_lower for unit in ["meter", "metre", "feet", "foot", "inch", "yard", "cm", "km", "miles"]):
            return "I cannot measure physical distance from a single camera image.", "physical_distance"

        if not clean:
            return "The image does not provide enough visible information to answer this question.", None

        # If answer is vague or empty
        if clean.lower() in ["unanswerable", "unknown", "none", "nothing"]:
            return "This is not clearly visible in the image.", None

        # Punctuate properly
        if not clean.endswith("."):
            clean += "."
        formatted = clean[0].upper() + clean[1:] if len(clean) > 1 else clean.upper()
        return formatted, None
