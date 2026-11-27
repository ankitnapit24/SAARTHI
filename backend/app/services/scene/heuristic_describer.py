"""Heuristic Vision Scene Description Provider.
Provides deterministic, lightweight, non-hallucinatory scene descriptions
grounded strictly in measurable image statistics, luminance, and color distributions.
Acts as a zero-cloud fallback when heavy neural VLM weights are not loaded.

STRICT ACCESSIBILITY & SAFETY RULES:
- Never invent semantic objects (chairs, tables, furniture, people, vehicles, foliage).
- Honestly disclaim that detailed semantic recognition is unavailable.
- Report only measurable image properties: lighting level, color warmth/tone, clarity.
- Output explicit provider metadata: provider="heuristic", is_neural=False.
"""

import time
import math
from typing import List, Tuple
from PIL import Image, ImageStat
from app.services.scene.base import BaseSceneDescriber
from app.schemas.scene import SceneDescriptionData


class HeuristicVisionDescriber(BaseSceneDescriber):
    """Grounded heuristic vision describer analyzing lighting, color tone, and basic visual properties."""

    async def describe(
        self,
        image: Image.Image,
        language: str = "en",
        detail_level: str = "standard"
    ) -> SceneDescriptionData:
        start_time = time.perf_counter()

        rgb_img = image.convert("RGB")
        width, height = rgb_img.size

        # Compute image statistical averages
        stat = ImageStat.Stat(rgb_img)
        mean_r, mean_g, mean_b = stat.mean[:3]
        std_r, std_g, std_b = stat.stddev[:3]

        # Perceived luminance: Rec. 601 standard formula
        luminance = 0.299 * mean_r + 0.587 * mean_g + 0.114 * mean_b
        contrast = math.sqrt(0.299 * (std_r ** 2) + 0.587 * (std_g ** 2) + 0.114 * (std_b ** 2))

        # Lighting classification
        if luminance < 55:
            lighting = "low_light"
            lighting_en = "The scene has dim, low lighting."
            lighting_hi = "दृश्य में कम रोशनी है।"
        elif luminance > 200:
            lighting = "bright"
            lighting_en = "The scene is brightly illuminated."
            lighting_hi = "दृश्य में तेज रोशनी है।"
        else:
            lighting = "normal"
            lighting_en = "The scene has balanced, normal lighting."
            lighting_hi = "दृश्य में सामान्य रोशनी है।"

        # Overall color tone analysis
        if mean_r > mean_b + 20 and mean_r > mean_g + 10:
            tone_en = "Warm color tones predominate across the frame."
            tone_hi = "फ्रेम में गर्म रंगों की प्रधानता है।"
        elif mean_b > mean_r + 20 and mean_b > mean_g + 10:
            tone_en = "Cool, bluish color tones predominate across the frame."
            tone_hi = "फ्रेम में नीले और ठंडे रंगों की प्रधानता है।"
        elif mean_g > mean_r + 15 and mean_g > mean_b + 15:
            tone_en = "Greenish tones are prominent across the frame."
            tone_hi = "फ्रेम में हरे रंगों का प्रभाव अधिक है।"
        else:
            tone_en = "The frame presents neutral, balanced color tones."
            tone_hi = "फ्रेम में संतुलित और तटस्थ रंग हैं।"

        # Clarity / Contrast observation
        if contrast < 25:
            contrast_en = "Visual contrast is subdued with soft gradients."
            contrast_hi = "दृश्य कंट्रास्ट हल्का और धीमा है।"
        else:
            contrast_en = "Visual contrast across the frame is clear."
            contrast_hi = "दृश्य में कंट्रास्ट स्पष्ट है।"

        # Grounded description: Honest limited capability notice + measurable properties ONLY
        # ZERO semantic object inventions (no furniture, walls, people, rooms, vehicles).
        if language == "hi":
            description = (
                f"मैं तस्वीर की बुनियादी दृश्य विशेषताओं का विश्लेषण कर सकता हूँ, लेकिन विस्तृत दृश्य पहचान अभी उपलब्ध नहीं है। "
                f"{lighting_hi} {tone_hi} {contrast_hi}"
            )
        else:
            description = (
                f"I can analyze basic visual properties, but detailed scene recognition is currently unavailable. "
                f"{lighting_en} {tone_en} {contrast_en}"
            )

        processing_ms = int((time.perf_counter() - start_time) * 1000)

        return SceneDescriptionData(
            description=description,
            language=language,
            confidence=None,  # Heuristic properties are descriptive, not a probabilistic confidence score
            scene_type="ambiguous",
            objects_detected=[],
            people_count=None,
            lighting_condition=lighting,
            engine="heuristic-vision-v2",
            provider="heuristic",
            is_neural=False,
            model_name="heuristic-fallback",
            fallback_reason="Neural Vision-Language Model weights not loaded. Basic visual properties only.",
            processing_time_ms=processing_ms,
        )
