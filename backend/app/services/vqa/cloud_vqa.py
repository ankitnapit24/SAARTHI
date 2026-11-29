"""Cloud VQA provider for Visual Question Answering (Gemini 1.5 Flash & Hugging Face BLIP-VQA).
Enables zero-RAM, low-latency multimodal question answering on free cloud tiers.
"""

import time
import base64
import logging
from typing import Optional
import httpx

from app.schemas.vqa import VQAData
from app.services.vqa.guardrails import evaluate_vqa_guardrails
from app.services.vqa.translator import translate_question_to_english, translate_answer_to_hindi

logger = logging.getLogger("saarthi.vqa.cloud")


async def answer_vqa_with_gemini(
    image_bytes: bytes,
    question: str,
    api_key: str,
    language: str = "en"
) -> Optional[VQAData]:
    """Execute Visual Question Answering using Google Gemini 1.5 Flash multimodal API."""
    start_time = time.perf_counter()
    clean_api_key = api_key.strip().strip('"').strip("'")
    b64_image = base64.b64encode(image_bytes).decode("utf-8")

    mime_type = "image/jpeg"
    if image_bytes.startswith(b"\x89PNG"):
        mime_type = "image/png"
    elif image_bytes.startswith(b"RIFF") and b"WEBP" in image_bytes[:16]:
        mime_type = "image/webp"

    # Evaluate safety guardrails first
    guardrail_res = evaluate_vqa_guardrails(question)
    if not guardrail_res.is_safe:
        processing_ms = int((time.perf_counter() - start_time) * 1000)
        return VQAData(
            answer=guardrail_res.get_refusal(language=language) or "This question cannot be answered safely.",
            original_question=question,
            language=language,
            provider="guardrail",
            model_name="safety-guardrails",
            is_neural=False,
            confidence=1.0,
            processing_time_ms=processing_ms,
            disclaimer="Safety policy active.",
            fallback_reason=None,
            guardrail_triggered=guardrail_res.category,
        )

    candidate_models = [
        "gemini-2.5-flash",
        "gemini-flash-latest",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
        "gemini-1.5-flash-latest",
        "gemini-1.5-flash",
    ]

    prompt = (
        f"You are an assistive vision assistant for visually impaired users. "
        f"Answer this question about the image directly, objectively, and concisely (1-2 sentences): '{question}'."
    )
    if language == "hi":
        prompt += " Respond in natural, grammatically correct Hindi (Devanagari script)."
    else:
        prompt += " Respond in clear English."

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
            "maxOutputTokens": 60,
            "temperature": 0.2
        }
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            for model_name in candidate_models:
                for api_ver in ["v1beta", "v1"]:
                    url = f"https://generativelanguage.googleapis.com/{api_ver}/models/{model_name}:generateContent?key={clean_api_key}"
                    logger.info(f"Attempting Gemini VQA call: {model_name} ({api_ver})")
                    resp = await client.post(url, json=payload)
                    logger.info(f"Gemini VQA {model_name} ({api_ver}) status: {resp.status_code}")
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts:
                                raw_text = parts[0].get("text", "").strip()
                                if raw_text:
                                    processing_ms = int((time.perf_counter() - start_time) * 1000)
                                    return VQAData(
                                        answer=raw_text,
                                        original_question=question,
                                        language=language,
                                        provider="blip-vqa",
                                        model_name=f"Google/{model_name}",
                                        is_neural=True,
                                        confidence=None,
                                        processing_time_ms=processing_ms,
                                        disclaimer="This AI-generated answer is an assistive aid.",
                                        fallback_reason=None,
                                        guardrail_triggered=None,
                                    )
                    elif resp.status_code == 404:
                        continue
                    else:
                        logger.warning(f"Gemini VQA returned status {resp.status_code} for {model_name}: {resp.text}")
                        continue
    except Exception as exc:
        logger.warning(f"Gemini VQA failed: {exc}")

    return None


async def answer_vqa_with_hf(
    image_bytes: bytes,
    question: str,
    hf_token: Optional[str] = None,
    language: str = "en"
) -> Optional[VQAData]:
    """Execute VQA using Hugging Face Serverless Inference for Salesforce BLIP-VQA."""
    start_time = time.perf_counter()

    # Evaluate safety guardrails first
    guardrail_res = evaluate_vqa_guardrails(question)
    if not guardrail_res.is_safe:
        processing_ms = int((time.perf_counter() - start_time) * 1000)
        return VQAData(
            answer=guardrail_res.get_refusal(language=language) or "This question cannot be answered safely.",
            original_question=question,
            language=language,
            provider="guardrail",
            model_name="safety-guardrails",
            is_neural=False,
            confidence=1.0,
            processing_time_ms=processing_ms,
            disclaimer="Safety policy active.",
            fallback_reason=None,
            guardrail_triggered=guardrail_res.category,
        )

    clean_q = question.strip()
    if language == "hi":
        clean_q = translate_question_to_english(clean_q)

    b64_image = base64.b64encode(image_bytes).decode("utf-8")
    headers = {"Authorization": f"Bearer {hf_token}"} if hf_token else {}
    url = "https://router.huggingface.co/hf-inference/models/Salesforce/blip-vqa-base"

    payload = {
        "inputs": {
            "image": b64_image,
            "question": clean_q
        }
    }

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                raw_ans = ""
                if isinstance(data, list) and len(data) > 0:
                    raw_ans = data[0].get("answer", "")
                elif isinstance(data, dict):
                    raw_ans = data.get("answer", "")

                if raw_ans:
                    if language == "hi":
                        final_ans = translate_answer_to_hindi(raw_ans, question)
                    else:
                        final_ans = raw_ans.capitalize()

                    processing_ms = int((time.perf_counter() - start_time) * 1000)
                    return VQAData(
                        answer=final_ans,
                        original_question=question,
                        language=language,
                        provider="blip-vqa",
                        model_name="Salesforce/blip-vqa-base",
                        is_neural=True,
                        confidence=None,
                        processing_time_ms=processing_ms,
                        disclaimer="This AI-generated answer is an assistive aid.",
                        fallback_reason=None,
                        guardrail_triggered=None,
                    )
            else:
                logger.warning(f"Hugging Face VQA returned status {resp.status_code}: {resp.text[:200]}")
    except Exception as exc:
        logger.warning(f"Hugging Face VQA failed: {exc}")

    return None
