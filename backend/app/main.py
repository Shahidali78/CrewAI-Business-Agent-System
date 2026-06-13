from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.api.routes_chat import router as chat_router
from app.api.routes_leads import router as leads_router
from app.api.routes_proposals import router as proposals_router
from app.api.routes_upload import router as upload_router
from app.config import Settings, get_settings
from app.dependencies import get_vector_store
from app.middleware import ProductMiddleware
from app.rag.vectorstore import VectorStore
from app.schemas.response_models import (
    HealthResponse,
    LivenessResponse,
    ReadinessResponse,
)
from app.utils.logger import configure_logging, get_logger


settings = get_settings()
configure_logging(settings.log_level, json_logs=settings.json_logs)
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.ensure_directories()
    logger.info("Starting %s %s", settings.app_name, settings.app_version)
    yield
    logger.info("Stopping %s", settings.app_name)


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "CrewAI-powered document Q&A, lead qualification, and proposal generation."
    ),
    lifespan=lifespan,
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    openapi_url="/openapi.json" if settings.docs_enabled else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=settings.cors_allow_credentials,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-API-Key", "X-Request-ID"],
    expose_headers=["X-Request-ID", "X-Process-Time"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.trusted_hosts,
)
app.add_middleware(ProductMiddleware, settings=settings)

app.include_router(upload_router)
app.include_router(chat_router)
app.include_router(leads_router)
app.include_router(proposals_router)


@app.get("/", include_in_schema=False)
def root() -> RedirectResponse:
    return RedirectResponse(url="/docs" if settings.docs_enabled else "/health")


@app.get("/health", response_model=HealthResponse, tags=["system"])
def health(
    app_settings: Settings = Depends(get_settings),
    vector_store: VectorStore = Depends(get_vector_store),
) -> HealthResponse:
    return HealthResponse(
        status="ok",
        app=app_settings.app_name,
        version=app_settings.app_version,
        environment=app_settings.environment,
        vector_documents=vector_store.count(),
    )


@app.get(
    "/health/live",
    response_model=LivenessResponse,
    tags=["system"],
)
def liveness(app_settings: Settings = Depends(get_settings)) -> LivenessResponse:
    return LivenessResponse(
        status="ok",
        app=app_settings.app_name,
        version=app_settings.app_version,
    )


@app.get(
    "/health/ready",
    response_model=ReadinessResponse,
    tags=["system"],
)
def readiness(
    app_settings: Settings = Depends(get_settings),
    vector_store: VectorStore = Depends(get_vector_store),
) -> ReadinessResponse:
    return ReadinessResponse(
        status="ok",
        app=app_settings.app_name,
        version=app_settings.app_version,
        environment=app_settings.environment,
        vector_documents=vector_store.count(),
        dependencies={"chromadb": "ok", "filesystem": "ok"},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    logger.exception("Unhandled error for %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred.",
            "request_id": getattr(request.state, "request_id", None),
        },
    )
