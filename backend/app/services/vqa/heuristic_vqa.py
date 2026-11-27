"""Heuristic / Rule-based Fallback Visual Question Answering Provider.
Engaged only when deep learning VLM weights are not loaded.
Provides an honest notice about limited capability without hallucinating objects or activities.
"""

import time
from PIL import Image, ImageStat
from app.services.vqa.base import BaseVQADescriber
from app.schemas.vqa import VQAData


class HeuristicVQADescriber(BaseVQADescriber):
    """Deterministic, grounded fallback answering basic physical property questions only."""

    async def answer_question(
        self,
        image: Image.Image,
        question: str,
        language: str = "en"
    ) -> VQAData:
        start_time = time.perf_counter()

        rgb_img = image.convert("RGB")
        stat = ImageStat.Stat(rgb_img)
        mean_r, mean_g, mean_b = stat.mean[:3]
        luminance = 0.299 * mean_r + 0.587 * mean_g + 0.114 * mean_b

        q_lower = question.lower()
        is_hindi = language == "hi" or any('\u0900' <= c <= '\u097f' for c in question)

        # Basic lighting questions can be answered factually from image statistics
        if "light" in q_lower or "bright" in q_lower or "dark" in q_lower or "रोशनी" in question:
            if luminance < 55:
                ans_en = "The scene has dim, low lighting."
                ans_hi = "दृश्य में कम रोशनी है।"
            elif luminance > 200:
                ans_en = "The scene is brightly illuminated."
                ans_hi = "दृश्य में तेज रोशनी है।"
            else:
                ans_en = "The scene has normal, balanced lighting."
                ans_hi = "दृश्य में सामान्य रोशनी है।"
            answer = ans_hi if is_hindi else ans_en
        else:
            # Honest disclaimer: semantic question answering is unavailable in fallback mode
            if is_hindi:
                answer = "बुनियादी दृश्य विश्लेषण उपलब्ध है, लेकिन विस्तृत प्रश्नों के उत्तर देने के लिए AI विज़न मॉडल अभी उपलब्ध नहीं है।"
            else:
                answer = "Detailed visual question answering is currently unavailable because neural model weights are not loaded."

        processing_ms = int((time.perf_counter() - start_time) * 1000)

        return VQAData(
            answer=answer,
            original_question=question,
            language="hi" if is_hindi else "en",
            provider="heuristic",
            model_name="heuristic-fallback",
            is_neural=False,
            confidence=None,
            processing_time_ms=processing_ms,
            disclaimer="This AI-generated answer is an assistive aid based on visible image evidence. It does not measure physical distance or guarantee absence of unseen hazards.",
            fallback_reason="Neural Visual Question Answering weights not loaded. Basic visual properties only."
        )
