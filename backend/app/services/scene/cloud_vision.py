"""Cloud Vision provider for Scene Description (Gemini 1.5 Flash & Hugging Face BLIP).
Enables zero-RAM, low-latency, state-of-the-art neural scene descriptions on free tiers.
"""

import time
import base64
import logging
from typing import Optional, List, Tuple
import httpx
from PIL import Image

from app.schemas.scene import SceneDescriptionData
from app.services.scene.blip_describer import BlipSceneDescriber
from app.services.scene.translator import translate_scene_to_hindi

logger = logging.getLogger("saarthi.scene.cloud")


async def describe_scene_with_gemini(
    image_bytes: bytes,
    api_key: str,
    language: str = "en",
    detail_level: str = "standard"
) -> Optional[SceneDescriptionData]:
    """Execute scene description using Google Gemini multimodal API.
    Zero RAM impact, high accuracy, and fast response on free tier.
    """
    start_time = time.perf_counter()
    clean_api_key = api_key.strip().strip('"').strip("'")
    b64_image = base64.b64encode(image_bytes).decode("utf-8")

    mime_type = "image/jpeg"
    if image_bytes.startswith(b"\x89PNG"):
        mime_type = "image/png"
    elif image_bytes.startswith(b"RIFF") and b"WEBP" in image_bytes[:16]:
        mime_type = "image/webp"

    candidate_models = [
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-flash-latest",
        "gemini-pro-latest",
        "gemini-2.5-flash",
    ]

    prompt = (
        "You are an assistive vision assistant for visually impaired users. "
        "Describe this scene concisely and objectively in 1-2 sentences. "
        "Mention prominent people (clothing colors, seating or posture, actions), "
        "main objects in view (laptops, chairs, desks, walls), setting (indoor/outdoor/classroom/room), "
        "and lighting. Do not invent details. Keep under 35 words. Always start with 'The image appears to show'."
    )
    if language == "hi":
        prompt += " Provide the response in clear, natural Hindi (Devanagari script)."
    elif language in ("hinglish", "hi-en", "en-hi"):
        prompt += " Provide the response in natural, conversational Hinglish (Hindi words written using English alphabet, e.g. 'Photo me ek ladka dikh raha hai...')."

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inlineData": {
                            "mimeType": mime_type,
                            "data": b64_image
                        }
                    }
                ]
            }
        ],
        "generationConfig": {
            "maxOutputTokens": 80,
            "temperature": 0.2
        }
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            for model_name in candidate_models:
                for api_ver in ["v1beta", "v1"]:
                    url = f"https://generativelanguage.googleapis.com/{api_ver}/models/{model_name}:generateContent?key={clean_api_key}"
                    logger.info(f"Attempting Gemini scene call: {model_name} ({api_ver})")
                    resp = await client.post(url, json=payload)
                    logger.info(f"Gemini {model_name} ({api_ver}) status: {resp.status_code}")
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts:
                                raw_text = parts[0].get("text", "").strip()
                                if raw_text:
                                    formatter = BlipSceneDescriber()
                                    _, detected_objects, scene_type, people_count = formatter._format_accessible_description(raw_text)

                                    processing_ms = int((time.perf_counter() - start_time) * 1000)
                                    return SceneDescriptionData(
                                        description=raw_text,
                                        language=language,
                                        confidence=None,
                                        scene_type=scene_type,
                                        objects_detected=detected_objects,
                                        people_count=people_count,
                                        lighting_condition="normal",
                                        engine=f"gemini-{model_name}",
                                        provider="blip",
                                        is_neural=True,
                                        model_name=f"Google/{model_name}",
                                        disclaimer="AI Scene Description (Zero-RAM Cloud Multimodal Vision)",
                                        fallback_reason=None,
                                        processing_time_ms=processing_ms
                                    )
                    elif resp.status_code == 404:
                        # Model not available on this version/endpoint, try next
                        continue
                    else:
                        logger.warning(f"Gemini API returned status {resp.status_code} for {model_name}: {resp.text}")
                        continue
    except Exception as exc:
        logger.warning(f"Gemini Scene Description failed: {exc}")

    return None


async def describe_scene_with_hf(
    image_bytes: bytes,
    hf_token: Optional[str] = None,
    language: str = "en"
) -> Optional[SceneDescriptionData]:
    """Execute scene description using Hugging Face Serverless Inference for Salesforce BLIP."""
    start_time = time.perf_counter()
    headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}
    url = "https://router.huggingface.co/hf-inference/models/Salesforce/blip-image-captioning-base"

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, headers=headers, content=image_bytes)
            if resp.status_code == 200:
                data = resp.json()
                caption = ""
                if isinstance(data, list) and len(data) > 0:
                    caption = data[0].get("generated_text", "")
                elif isinstance(data, dict):
                    caption = data.get("generated_text", "")

                if caption:
                    formatter = BlipSceneDescriber()
                    desc, detected_objects, scene_type, people_count = formatter._format_accessible_description(caption)

                    if language == "hi":
                        final_desc = translate_scene_to_hindi(desc, scene_type)
                    else:
                        final_desc = desc

                    processing_ms = int((time.perf_counter() - start_time) * 1000)
                    return SceneDescriptionData(
                        description=final_desc,
                        language=language,
                        confidence=None,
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
            else:
                logger.warning(f"Hugging Face Inference returned status {resp.status_code}: {resp.text[:200]}")
    except Exception as exc:
        logger.warning(f"Hugging Face Scene Description failed: {exc}")

    return None
