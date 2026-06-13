from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.crew.crew import BusinessAgentService
from app.dependencies import (
    acquire_workflow_slot,
    get_business_agent_service,
    require_api_key,
)
from app.schemas.request_models import LeadQualificationRequest
from app.schemas.response_models import LeadQualificationResponse
from app.utils.logger import get_logger


router = APIRouter(
    tags=["leads"],
    dependencies=[Depends(require_api_key), Depends(acquire_workflow_slot)],
)
logger = get_logger(__name__)


@router.post("/qualify-lead", response_model=LeadQualificationResponse)
async def qualify_lead(
    request: LeadQualificationRequest,
    service: BusinessAgentService = Depends(get_business_agent_service),
) -> LeadQualificationResponse:
    try:
        return await run_in_threadpool(service.qualify_lead, request)
    except RuntimeError as exc:
        logger.exception("Lead qualification workflow failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
