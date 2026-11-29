"""Application configuration settings using Pydantic v2 Settings."""

from typing import List, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration class loading from environment and .env."""
    
    PROJECT_NAME: str = "SAARTHI"
    VERSION: str = "0.1.0"
    DESCRIPTION: str = "AI-Powered Accessibility Web Application Backend"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Server settings
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    API_PREFIX: str = "/api"

    # CORS configuration
    CORS_ORIGINS: List[str] = [
        "*",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                import json
                try:
                    return json.loads(v)
                except Exception:
                    pass
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return []

    # Database settings
    DATABASE_URL: str = "sqlite+aiosqlite:///./saarthi.db"

    # Uploads & Rate limits
    MAX_UPLOAD_SIZE_MB: int = 10

    # Vision-Language Models (Phase 3 & Cloud AI)
    SCENE_DESCRIPTION_ENGINE: str = "auto"
    SCENE_DESCRIPTION_MODEL: str = "Salesforce/blip-image-captioning-base"
    OLLAMA_HOST: Union[str, None] = None
    GEMINI_API_KEY: Union[str, None] = None
    GOOGLE_API_KEY: Union[str, None] = None
    HF_TOKEN: Union[str, None] = None
    HUGGINGFACE_API_KEY: Union[str, None] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )


settings = Settings()
