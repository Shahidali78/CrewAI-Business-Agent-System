from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.crew.crew import BusinessAgentService
from app.dependencies import (
    acquire_workflow_slot,
    get_business_agent_service,
    require_api_key,
)
from app.schemas.request_models import ChatRequest
from app.schemas.response_models import ChatResponse
from app.utils.logger import get_logger


router = APIRouter(
    tags=["chat"],
    dependencies=[Depends(require_api_key), Depends(acquire_workflow_slot)],
)
logger = get_logger(__name__)


@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    service: BusinessAgentService = Depends(get_business_agent_service),
) -> ChatResponse:
    try:
        return await run_in_threadpool(service.chat, request)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except RuntimeError as exc:
        logger.exception("Chat workflow failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
