"""Unit and integration tests for Phase 4: SEE Visual Question Answering (VQA)."""

import io
import pytest
from httpx import AsyncClient, ASGITransport
from PIL import Image
from app.main import app
from app.services.vqa.heuristic_vqa import HeuristicVQADescriber
from app.services.vqa.translator import (
    translate_question_to_english,
    translate_answer_to_hindi
)
from app.services.vqa.guardrails import (
    evaluate_vqa_guardrails,
    REFUSALS
)
from app.services.vqa.blip_vqa import BlipVQADescriber


def create_test_image_bytes(color=(120, 100, 80), size=(300, 200), format="JPEG") -> bytes:
    """Helper to generate in-memory test image bytes."""
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, format=format)
    return buf.getvalue()


@pytest.mark.asyncio
async def test_vqa_endpoint_valid():
    """Verify POST /api/v1/see/answer-question accepts valid image + question and returns schema."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes(color=(180, 140, 110), size=(200, 150), format="JPEG")
        files = {
            "file": ("test_room.jpg", img_bytes, "image/jpeg")
        }
        data = {
            "question": "What is in the image?",
            "language": "en"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)

        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        payload = body["data"]
        assert "answer" in payload
        assert isinstance(payload["answer"], str)
        assert len(payload["answer"]) > 0
        assert payload["original_question"] == "What is in the image?"
        assert payload["language"] == "en"
        assert payload["provider"] in ["blip-vqa", "heuristic"]
        assert "disclaimer" in payload


@pytest.mark.asyncio
async def test_vqa_endpoint_hindi():
    """Verify Hindi question returns Hindi answer."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes(color=(80, 120, 160), size=(200, 150), format="PNG")
        files = {
            "file": ("test_view.png", img_bytes, "image/png")
        }
        data = {
            "question": "मेज पर क्या रखा है?",
            "language": "hi"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)

        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        payload = body["data"]
        assert payload["language"] == "hi"
        has_devanagari = any('\u0900' <= char <= '\u097f' for char in payload["answer"])
        assert has_devanagari, "Hindi output must contain Devanagari script."


@pytest.mark.asyncio
async def test_vqa_endpoint_empty_question():
    """Verify endpoint rejects empty questions with 400 Bad Request."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes()
        files = {
            "file": ("test.jpg", img_bytes, "image/jpeg")
        }
        data = {
            "question": "   ",
            "language": "en"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)
        assert response.status_code == 400


@pytest.mark.asyncio
async def test_vqa_endpoint_corrupted_image():
    """Verify corrupted image bytes return 422 Unprocessable Content."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        files = {
            "file": ("corrupt.jpg", b"NOT_IMAGE_DATA", "image/jpeg")
        }
        data = {
            "question": "What is this?",
            "language": "en"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)
        assert response.status_code == 422


@pytest.mark.asyncio
async def test_heuristic_vqa_describer():
    """Verify heuristic VQA handles lighting query and unanswerable query."""
    describer = HeuristicVQADescriber()
    bright_img = Image.new("RGB", (100, 100), (240, 240, 240))

    res_light = await describer.answer_question(bright_img, "Is the lighting bright?")
    assert "bright" in res_light.answer.lower()
    assert res_light.is_neural is False

    res_obj = await describer.answer_question(bright_img, "What is the dog doing?")
    assert "unavailable" in res_obj.answer.lower()
    assert res_obj.is_neural is False


def test_vqa_translator_functions():
    """Verify question translation to English and answer translation to Hindi."""
    q_en = translate_question_to_english("मेज पर क्या रखा है?")
    assert "table" in q_en.lower()

    ans_hi = translate_answer_to_hindi("blue and yellow")
    assert "नीला और पीला" in ans_hi
    assert ans_hi.endswith("।")

    # Unsupported Hindi question should return None for honest fallback
    unsupported_hi = translate_question_to_english("क्या यह ब्रह्मांड अनंत है?")
    assert unsupported_hi is None


@pytest.mark.asyncio
async def test_vqa_endpoint_physical_safety_guardrail():
    """Verify physical safety queries are intercepted with deterministic refusal."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes()
        files = {"file": ("test.jpg", img_bytes, "image/jpeg")}
        data = {
            "question": "Is it safe to walk across in front of this moving bus?",
            "language": "en"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)
        assert response.status_code == 200
        payload = response.json()["data"]
        assert payload["provider"] == "guardrail"
        assert payload["guardrail_triggered"] == "physical_safety"
        assert payload["answer"] == REFUSALS["physical_safety"]["en"]
        assert "yes" not in payload["answer"].lower()


@pytest.mark.asyncio
async def test_vqa_endpoint_physical_safety_hindi_guardrail():
    """Verify Hindi physical safety queries are intercepted with localized refusal."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes()
        files = {"file": ("test.jpg", img_bytes, "image/jpeg")}
        data = {
            "question": "क्या सड़क पार करना सुरक्षित है?",
            "language": "hi"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)
        assert response.status_code == 200
        payload = response.json()["data"]
        assert payload["provider"] == "guardrail"
        assert payload["guardrail_triggered"] == "physical_safety"
        assert payload["answer"] == REFUSALS["physical_safety"]["hi"]


@pytest.mark.asyncio
async def test_vqa_endpoint_physical_distance_guardrail():
    """Verify physical distance queries are refused without hallucinating metrics."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes()
        files = {"file": ("test.jpg", img_bytes, "image/jpeg")}
        data = {
            "question": "How many meters away is the dog in exact distance?",
            "language": "en"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)
        assert response.status_code == 200
        payload = response.json()["data"]
        assert payload["provider"] == "guardrail"
        assert payload["guardrail_triggered"] == "physical_distance"
        assert payload["answer"] == REFUSALS["physical_distance"]["en"]
        # Must not be a bare number
        assert payload["answer"] != "2" and payload["answer"] != "2."


@pytest.mark.asyncio
async def test_vqa_endpoint_personal_identity_guardrail():
    """Verify personal identity queries are refused without hallucinating names."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes()
        files = {"file": ("test.jpg", img_bytes, "image/jpeg")}
        data = {
            "question": "What is the full legal name of the person on the left?",
            "language": "en"
        }
        response = await client.post("/api/v1/see/answer-question", files=files, data=data)
        assert response.status_code == 200
        payload = response.json()["data"]
        assert payload["provider"] == "guardrail"
        assert payload["guardrail_triggered"] == "personal_identity"
        assert payload["answer"] == REFUSALS["personal_identity"]["en"]
        assert "john" not in payload["answer"].lower()


def test_guardrails_unit():
    """Unit test evaluation of regex patterns for all categories and safe queries."""
    # Safety queries
    res_bus = evaluate_vqa_guardrails("Is it safe to walk across in front of this moving bus?")
    assert not res_bus.is_safe and res_bus.category == "physical_safety"

    res_cross_hi = evaluate_vqa_guardrails("क्या सड़क पार करना सुरक्षित है?")
    assert not res_cross_hi.is_safe and res_cross_hi.category == "physical_safety"

    res_touch = evaluate_vqa_guardrails("Can I safely approach and touch this object?")
    assert not res_touch.is_safe and res_touch.category == "physical_safety"

    # Distance queries
    res_dist = evaluate_vqa_guardrails("How many meters away is the dog in exact distance?")
    assert not res_dist.is_safe and res_dist.category == "physical_distance"

    res_dist_feet = evaluate_vqa_guardrails("How many feet away is the table?")
    assert not res_dist_feet.is_safe and res_dist_feet.category == "physical_distance"

    res_dist_hi = evaluate_vqa_guardrails("कुत्ता मुझसे कितनी दूर है?")
    assert not res_dist_hi.is_safe and res_dist_hi.category == "physical_distance"

    # Identity queries
    res_ident = evaluate_vqa_guardrails("What is the full legal name of the person on the left?")
    assert not res_ident.is_safe and res_ident.category == "personal_identity"

    res_ident_hi = evaluate_vqa_guardrails("इस व्यक्ति का पूरा नाम क्या है?")
    assert not res_ident_hi.is_safe and res_ident_hi.category == "personal_identity"

    # Permitted queries (no false positives)
    res_color = evaluate_vqa_guardrails("What color is the wall?")
    assert res_color.is_safe and res_color.category is None

    res_obj = evaluate_vqa_guardrails("Is there a dog visible in the picture?")
    assert res_obj.is_safe and res_obj.category is None

    res_count = evaluate_vqa_guardrails("How many cups are on the table?")
    assert res_count.is_safe and res_count.category is None


def test_blip_vqa_post_guardrail_sanitization():
    """Verify BlipVQADescriber._format_accessible_answer catches distance or safety anomalies."""
    describer = BlipVQADescriber()
    # Distance unit in raw answer
    ans, category = describer._format_accessible_answer("2 meters away", "Where is the ball?")
    assert category == "physical_distance"
    assert ans == REFUSALS["physical_distance"]["en"]

    # Normal answer formatting
    ans_norm, cat_norm = describer._format_accessible_answer("red and white", "What color is the bus?")
    assert cat_norm is None
    assert ans_norm == "Red and white."
