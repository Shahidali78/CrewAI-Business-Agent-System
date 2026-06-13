from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.crew.crew import BusinessAgentService
from app.dependencies import (
    acquire_workflow_slot,
    get_business_agent_service,
    require_api_key,
)
from app.schemas.request_models import ProposalRequest
from app.schemas.response_models import ProposalResponse
from app.utils.logger import get_logger


router = APIRouter(
    tags=["proposals"],
    dependencies=[Depends(require_api_key), Depends(acquire_workflow_slot)],
)
logger = get_logger(__name__)


@router.post("/generate-proposal", response_model=ProposalResponse)
async def generate_proposal(
    request: ProposalRequest,
    service: BusinessAgentService = Depends(get_business_agent_service),
) -> ProposalResponse:
    try:
        return await run_in_threadpool(service.generate_proposal, request)
    except RuntimeError as exc:
        logger.exception("Proposal workflow failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
