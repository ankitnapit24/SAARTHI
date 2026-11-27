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
