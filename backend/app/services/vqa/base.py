"""Base abstract class for Visual Question Answering providers."""

from abc import ABC, abstractmethod
from PIL import Image
from app.schemas.vqa import VQAData


class BaseVQADescriber(ABC):
    """Abstract interface defining the visual question answering contract."""

    @abstractmethod
    async def answer_question(
        self,
        image: Image.Image,
        question: str,
        language: str = "en"
    ) -> VQAData:
        """Answer a question about the given image."""
        pass
