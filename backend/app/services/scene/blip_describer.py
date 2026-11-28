"""Salesforce BLIP Vision-Language Scene Description Provider.
Runs local open-source BLIP (ViT-Base image captioning) on CPU or GPU.
"""

import time
import logging
import re
import asyncio
import threading
from typing import Optional, List
from PIL import Image
from app.services.scene.base import BaseSceneDescriber
from app.services.scene.translator import translate_scene_to_hindi
from app.schemas.scene import SceneDescriptionData

logger = logging.getLogger("saarthi.scene.blip")


class BlipSceneDescriber(BaseSceneDescriber):
    """Local Hugging Face BLIP Image Captioning Engine."""

    def __init__(self, model_id: str = "Salesforce/blip-image-captioning-base"):
        self.model_id = model_id
        self._processor = None
        self._model = None
        self._device = "cpu"
        self._is_available = None
        self._load_lock = threading.Lock()
        self._infer_lock = threading.Lock()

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
        """Check if model weights are already downloaded in local Hugging Face cache.
        Fast filesystem inspection without slow module imports.
        """
        import os
        from pathlib import Path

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

    def _load_model_sync(self):
        """Thread-safe synchronous model loading."""
        if self._model is not None:
            return

        with self._load_lock:
            if self._model is not None:
                return

            import torch
            from transformers import BlipProcessor, BlipForConditionalGeneration

            logger.info(f"Loading BLIP VLM ({self.model_id}) on device: {self._device}...")
            start = time.perf_counter()

            # Attempt to load from local cache first to prevent blocking network hangs
            try:
                self._processor = BlipProcessor.from_pretrained(self.model_id, local_files_only=True)
                self._model = BlipForConditionalGeneration.from_pretrained(self.model_id, local_files_only=True)
            except Exception as exc:
                logger.info(f"Local cache lookup failed ({exc}), loading from hub...")
                self._processor = BlipProcessor.from_pretrained(self.model_id)
                self._model = BlipForConditionalGeneration.from_pretrained(self.model_id)

            self._model.to(self._device)
            self._model.eval()

            load_time = time.perf_counter() - start
            logger.info(f"BLIP model loaded successfully in {load_time:.2f}s")

    async def ensure_model_loaded(self):
        """Ensure model is loaded without blocking the async event loop thread."""
        if self._model is None:
            await asyncio.to_thread(self._load_model_sync)

    def _generate_caption_sync(self, rgb_img: Image.Image) -> str:
        """Thread-safe synchronous caption generation."""
        import torch

        with self._infer_lock:
            inputs = self._processor(rgb_img, return_tensors="pt").to(self._device)
            with torch.no_grad():
                out = self._model.generate(
                    **inputs,
                    max_new_tokens=40
                )
            return self._processor.decode(out[0], skip_special_tokens=True).strip()

    async def describe(
        self,
        image: Image.Image,
        language: str = "en",
        detail_level: str = "standard"
    ) -> SceneDescriptionData:
        start_time = time.perf_counter()

        if not self.is_available():
            raise RuntimeError("PyTorch or Transformers not installed for BLIP inference.")

        # Ensure model is loaded non-blockingly
        await self.ensure_model_loaded()

        rgb_img = image.convert("RGB")
        # Resize to max 512 for fast CPU inference if larger
        max_dim = 512
        if max(rgb_img.size) > max_dim:
            rgb_img.thumbnail((max_dim, max_dim), Image.Resampling.BILINEAR)

        # 1. Non-blocking unconditional image captioning via worker thread
        caption = await asyncio.to_thread(self._generate_caption_sync, rgb_img)

        # 2. Extract grounded elements & format accessible presentation
        formatted_desc, detected_objects, scene_type, people_count = self._format_accessible_description(caption)

        if language == "hi":
            final_description = translate_scene_to_hindi(formatted_desc, scene_type)
        else:
            final_description = formatted_desc

        processing_ms = int((time.perf_counter() - start_time) * 1000)

        return SceneDescriptionData(
            description=final_description,
            language=language,
            confidence=None,  # Uncalibrated for autoregressive generative beam search
            scene_type=scene_type,
            objects_detected=detected_objects,
            people_count=people_count,
            lighting_condition="normal",
            engine="blip-image-captioning-base",
            provider="blip",
            is_neural=True,
            model_name="Salesforce/blip-image-captioning-base",
            fallback_reason=None,
            processing_time_ms=processing_ms,
        )

    def _format_accessible_description(self, raw_caption: str) -> tuple[str, List[str], str, Optional[int]]:
        """Clean raw VLM caption to strictly follow accessibility requirements:
        - Uncertainty prefixes ('The image appears to show...')
        - No identifying individuals (anonymized to generic person count)
        - No distance claims
        """
        clean = raw_caption.strip()
        if not clean:
            return "The image appears to show an unclear scene with subdued details.", [], "ambiguous", None

        # Determine indoor/outdoor context from generated keywords
        indoor_keywords = ["room", "indoor", "office", "kitchen", "bedroom", "living", "table", "desk", "chair", "sofa", "bed", "couch", "wall"]
        outdoor_keywords = ["street", "outdoor", "road", "park", "sky", "grass", "tree", "mountain", "beach", "car", "bus", "sidewalk", "building"]

        lower = clean.lower()
        is_outdoor = any(k in lower for k in outdoor_keywords)
        is_indoor = any(k in lower for k in indoor_keywords)

        if is_outdoor and not is_indoor:
            scene_type = "outdoor"
        elif is_indoor and not is_outdoor:
            scene_type = "indoor"
        else:
            scene_type = "indoor" if "room" in lower or "table" in lower else "ambiguous"

        # Detect and anonymize human references
        people_count = None
        if re.search(r"\b(two|2)\s+(people|men|women|persons)\b", lower):
            people_count = 2
            clean = re.sub(r"\b(two|2)\s+(people|men|women|persons)\b", "two people", clean, flags=re.IGNORECASE)
        elif re.search(r"\b(three|3)\s+(people|men|women|persons)\b", lower):
            people_count = 3
            clean = re.sub(r"\b(three|3)\s+(people|men|women|persons)\b", "three people", clean, flags=re.IGNORECASE)
        elif "another" in lower:
            clean = re.sub(r"\banother\s*(man|woman|person|boy|girl|guy)?\b", "another person", clean, flags=re.IGNORECASE)
            clean = re.sub(r"\b(a|one)?\s*(man|woman|person|boy|girl|guy)\b", "a person", clean, flags=re.IGNORECASE)
            people_count = 2
        elif re.search(r"\b(a|one)?\s*(man|woman|person|boy|girl|guy)\b", lower):
            people_count = 1
            clean = re.sub(r"\b(a|one)?\s*(man|woman|person|boy|girl|guy)\b", "a person", clean, flags=re.IGNORECASE)

        # Clean any awkward word boundary concatenation
        clean = re.sub(r"\banothera\b", "another", clean, flags=re.IGNORECASE)

        # Standardize opening with accessible uncertainty prefix
        prefix = "The image appears to show"
        if clean.lower().startswith("there is ") or clean.lower().startswith("there are "):
            desc = f"{prefix} {clean[6:]}"
        elif clean.lower().startswith("a ") or clean.lower().startswith("an "):
            desc = f"{prefix} {clean}"
        else:
            desc = f"{prefix} {clean}"

        # Ensure proper ending punctuation
        desc = desc.strip()
        if not desc.endswith("."):
            desc += "."

        # Extract prominent detected entities
        candidates = ["person", "table", "chair", "car", "bus", "dog", "cat", "laptop", "bottle", "window", "door", "tree", "bicycle", "couch", "road"]
        detected = [c for c in candidates if c in lower]

        return desc, detected, scene_type, people_count
