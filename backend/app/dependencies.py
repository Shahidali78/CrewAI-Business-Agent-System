import asyncio
from collections.abc import AsyncIterator
from functools import lru_cache
from secrets import compare_digest
from threading import Lock
from typing import Annotated

from fastapi import Depends, Header, HTTPException, status

from app.config import Settings, get_settings
from app.crew.crew import BusinessAgentService
from app.rag.ingest import DocumentIngestor
from app.rag.retriever import DocumentRetriever
from app.rag.vectorstore import VectorStore


_workflow_semaphore: asyncio.Semaphore | None = None
_workflow_limit: int | None = None
_vector_store: VectorStore | None = None
_vector_store_lock = Lock()


def _get_workflow_semaphore(limit: int) -> asyncio.Semaphore:
    global _workflow_limit, _workflow_semaphore
    if _workflow_semaphore is None or _workflow_limit != limit:
        _workflow_semaphore = asyncio.Semaphore(limit)
        _workflow_limit = limit
    return _workflow_semaphore


def require_api_key(
    provided_key: Annotated[str | None, Header(alias="X-API-Key")] = None,
    settings: Settings = Depends(get_settings),
) -> None:
    if not settings.api_key_required:
        return
    expected_key = settings.get_app_api_key()
    if (
        expected_key is None
        or provided_key is None
        or not compare_digest(provided_key, expected_key)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid API key is required.",
            headers={"WWW-Authenticate": "ApiKey"},
        )


async def acquire_workflow_slot(
    settings: Settings = Depends(get_settings),
) -> AsyncIterator[None]:
    semaphore = _get_workflow_semaphore(settings.max_concurrent_workflows)
    try:
        await asyncio.wait_for(
            semaphore.acquire(),
            timeout=settings.workflow_queue_timeout_seconds,
        )
    except TimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI workflow queue is full. Try again shortly.",
            headers={"Retry-After": "5"},
        ) from exc
    try:
        yield
    finally:
        semaphore.release()


def get_vector_store() -> VectorStore:
    global _vector_store
    if _vector_store is None:
        with _vector_store_lock:
            if _vector_store is None:
                _vector_store = VectorStore(get_settings())
    return _vector_store


@lru_cache
def get_document_retriever() -> DocumentRetriever:
    return DocumentRetriever(get_vector_store())


@lru_cache
def get_document_ingestor() -> DocumentIngestor:
    settings = get_settings()
    return DocumentIngestor(get_vector_store(), settings)


@lru_cache
def get_business_agent_service() -> BusinessAgentService:
    settings: Settings = get_settings()
    return BusinessAgentService(settings, get_document_retriever())
