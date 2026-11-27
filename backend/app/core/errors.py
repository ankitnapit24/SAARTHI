"""Centralized exception handling for standard JSON error responses."""

import logging
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.schemas.common import APIResponse, APIErrorDetail

logger = logging.getLogger("saarthi.errors")


class SaarthiException(Exception):
    """Base application exception for business logic errors."""
    def __init__(self, code: str, message: str, status_code: int = status.HTTP_400_BAD_REQUEST, details: any = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details


def register_exception_handlers(app: FastAPI) -> None:
    """Register uniform exception handlers returning standardized APIResponse payloads."""

    @app.exception_handler(SaarthiException)
    async def saarthi_exception_handler(request: Request, exc: SaarthiException) -> JSONResponse:
        logger.warning(f"Business error [{exc.code}] on {request.url.path}: {exc.message}")
        payload = APIResponse(
            success=False,
            data=None,
            error=APIErrorDetail(
                code=exc.code,
                message=exc.message,
                details=exc.details
            )
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=payload.model_dump()
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        logger.warning(f"HTTP {exc.status_code} on {request.url.path}: {exc.detail}")
        payload = APIResponse(
            success=False,
            data=None,
            error=APIErrorDetail(
                code=f"HTTP_{exc.status_code}",
                message=str(exc.detail),
                details=None
            )
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=payload.model_dump()
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        logger.info(f"Validation failure on {request.url.path}: {exc.errors()}")
        payload = APIResponse(
            success=False,
            data=None,
            error=APIErrorDetail(
                code="VALIDATION_ERROR",
                message="Request validation failed. Please check your parameters.",
                details=exc.errors()
            )
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=payload.model_dump()
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error(f"Unhandled exception on {request.url.path}: {str(exc)}", exc_info=True)
        payload = APIResponse(
            success=False,
            data=None,
            error=APIErrorDetail(
                code="INTERNAL_SERVER_ERROR",
                message="An unexpected internal server error occurred.",
                details=str(exc) if getattr(request.app.state, "debug", False) else None
            )
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=payload.model_dump()
        )
