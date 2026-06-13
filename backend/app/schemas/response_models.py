from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class StrictOutputModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class HealthResponse(BaseModel):
    status: Literal["ok"]
    app: str
    version: str
    environment: str
    vector_documents: int


class LivenessResponse(BaseModel):
    status: Literal["ok"]
    app: str
    version: str


class ReadinessResponse(HealthResponse):
    dependencies: dict[str, Literal["ok"]]


class UploadDocumentResponse(BaseModel):
    document_id: str
    filename: str
    chunks: int
    message: str


class SourceReference(BaseModel):
    filename: str
    chunk_index: int
    relevance: float = Field(..., ge=0.0, le=1.0)


class ChatAnswerOutput(StrictOutputModel):
    answer: str = Field(..., min_length=1)


class ChatResponse(ChatAnswerOutput):
    sources: list[SourceReference]


class LeadAutomationOutput(StrictOutputModel):
    route_to: str
    priority: Literal["high", "medium", "low"]
    create_crm_record: bool
    follow_up_action: str
    follow_up_timing: str
    tags: list[str]


class LeadQualificationResult(StrictOutputModel):
    score: int = Field(..., ge=0, le=100)
    status: Literal["hot", "warm", "cold", "disqualified"]
    summary: str
    strengths: list[str]
    risks: list[str]
    recommended_action: str
    automation_output: LeadAutomationOutput


class LeadQualificationResponse(BaseModel):
    workflow_id: str
    result: LeadQualificationResult


class ProposalAutomationOutput(StrictOutputModel):
    crm_stage: str
    send_to_client: bool
    approval_required: bool
    next_action: str
    tags: list[str]


class ProposalResult(StrictOutputModel):
    title: str
    executive_summary: str
    scope: list[str]
    deliverables: list[str]
    timeline: str
    pricing: str
    assumptions: list[str]
    next_steps: list[str]
    client_email: str
    automation_output: ProposalAutomationOutput


class ProposalResponse(BaseModel):
    workflow_id: str
    result: ProposalResult
