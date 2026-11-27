"""Unit tests for configuration management."""

import pytest
from app.core.config import Settings, settings


def test_settings_defaults():
    """Verify default configuration settings are loaded properly."""
    assert settings.PROJECT_NAME == "SAARTHI"
    assert settings.VERSION == "0.1.0"
    assert settings.API_PREFIX == "/api"
    assert isinstance(settings.CORS_ORIGINS, list)
    assert len(settings.CORS_ORIGINS) > 0


def test_cors_origins_parsing():
    """Verify comma-separated string parsing for CORS origins."""
    s = Settings(CORS_ORIGINS="http://test.com,http://example.com")
    assert "http://test.com" in s.CORS_ORIGINS
    assert "http://example.com" in s.CORS_ORIGINS
