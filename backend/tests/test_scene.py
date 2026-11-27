"""Unit and integration tests for Phase 3: SEE Scene Description Engine."""

import io
import pytest
from httpx import AsyncClient, ASGITransport
from PIL import Image
from app.main import app
from app.services.scene.heuristic_describer import HeuristicVisionDescriber
from app.services.scene.translator import translate_scene_to_hindi


def create_test_image_bytes(color=(120, 100, 80), size=(300, 200), format="JPEG") -> bytes:
    """Helper to generate in-memory test image bytes."""
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, format=format)
    return buf.getvalue()


@pytest.mark.asyncio
async def test_describe_scene_endpoint_valid():
    """Verify POST /api/v1/see/describe-scene accepts valid image and returns schema."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes(color=(180, 140, 110), size=(200, 150), format="JPEG")
        files = {
            "file": ("test_room.jpg", img_bytes, "image/jpeg")
        }
        data = {
            "language": "en",
            "detail_level": "standard"
        }
        response = await client.post("/api/v1/see/describe-scene", files=files, data=data)

        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        payload = body["data"]
        assert "description" in payload
        assert isinstance(payload["description"], str)
        assert len(payload["description"]) > 10
        assert payload["language"] == "en"
        assert payload["scene_type"] in ["indoor", "outdoor", "ambiguous"]
        assert payload.get("confidence") is None or payload.get("confidence") > 0
        assert "disclaimer" in payload


@pytest.mark.asyncio
async def test_describe_scene_endpoint_hindi():
    """Verify Hindi scene description returns Devanagari text."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        img_bytes = create_test_image_bytes(color=(80, 120, 160), size=(200, 150), format="PNG")
        files = {
            "file": ("test_view.png", img_bytes, "image/png")
        }
        data = {
            "language": "hi",
            "detail_level": "standard"
        }
        response = await client.post("/api/v1/see/describe-scene", files=files, data=data)

        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        payload = body["data"]
        assert payload["language"] == "hi"
        # Verify presence of Devanagari Unicode characters (U+0900 to U+097F)
        has_devanagari = any('\u0900' <= char <= '\u097f' for char in payload["description"])
        assert has_devanagari, "Hindi output must contain Devanagari script."


@pytest.mark.asyncio
async def test_describe_scene_invalid_content_type():
    """Verify endpoint rejects unsupported file types with 400 Bad Request."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        files = {
            "file": ("document.pdf", b"%PDF-1.4...", "application/pdf")
        }
        response = await client.post("/api/v1/see/describe-scene", files=files)
        assert response.status_code == 400
        error_msg = response.json()["error"]["message"]
        assert "Unsupported image format" in error_msg


@pytest.mark.asyncio
async def test_describe_scene_corrupted_image():
    """Verify corrupted image bytes return 422 Unprocessable Entity."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        files = {
            "file": ("corrupt.jpg", b"NOT_AN_IMAGE_PAYLOAD", "image/jpeg")
        }
        response = await client.post("/api/v1/see/describe-scene", files=files)
        assert response.status_code == 422
        error_msg = response.json()["error"]["message"]
        assert "Invalid or corrupted image format" in error_msg


@pytest.mark.asyncio
async def test_heuristic_vision_describer():
    """Verify the heuristic vision describer processes synthetic images without error and without hallucinating objects."""
    describer = HeuristicVisionDescriber()

    # Create synthetic indoor image (warm tones)
    indoor_img = Image.new("RGB", (200, 200), (160, 110, 80))
    res = await describer.describe(indoor_img, language="en")
    assert res.scene_type == "ambiguous"
    assert res.provider == "heuristic"
    assert res.is_neural is False
    assert res.model_name == "heuristic-fallback"
    assert res.objects_detected == []
    assert res.people_count is None
    assert "detailed scene recognition is currently unavailable" in res.description
    assert res.processing_time_ms >= 0


def test_hindi_translator_grounding():
    """Verify Hindi translator properly handles grounded accessibility sentences."""
    en_sample = "The image appears to show an indoor room. A person is sitting near the center."
    hi_trans = translate_scene_to_hindi(en_sample, scene_type="indoor")

    assert "छवि" in hi_trans or "कमरा" in hi_trans or "व्यक्ति" in hi_trans
    assert hi_trans.endswith("।")
