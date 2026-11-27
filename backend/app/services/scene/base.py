"""Abstract base interface for scene description engines."""

from abc import ABC, abstractmethod
from PIL import Image
from app.schemas.scene import SceneDescriptionData


class BaseSceneDescriber(ABC):
    """Abstract base class for vision-language scene description providers."""

    @abstractmethod
    async def describe(
        self,
        image: Image.Image,
        language: str = "en",
        detail_level: str = "standard"
    ) -> SceneDescriptionData:
        """Analyze the input image and return a structured, grounded scene description."""
        pass
