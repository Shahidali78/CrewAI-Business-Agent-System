from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RequestModel(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class ChatRequest(RequestModel):
    message: str = Field(..., min_length=2, max_length=4000)
    top_k: int | None = Field(default=None, ge=1, le=10)


class LeadQualificationRequest(RequestModel):
    contact_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr | None = None
    company_name: str | None = Field(default=None, max_length=160)
    business_type: str | None = Field(default=None, max_length=160)
    need: str = Field(..., min_length=10, max_length=3000)
    budget: str | None = Field(default=None, max_length=300)
    timeline: str | None = Field(default=None, max_length=300)
    decision_authority: str | None = Field(default=None, max_length=500)
    notes: str | None = Field(default=None, max_length=3000)


class ProposalRequest(RequestModel):
    client_name: str = Field(..., min_length=2, max_length=120)
    company_name: str | None = Field(default=None, max_length=160)
    project_summary: str = Field(..., min_length=20, max_length=5000)
    objectives: list[str] = Field(
        default_factory=list,
        max_length=20,
    )
    deliverables: list[str] = Field(
        default_factory=list,
        max_length=30,
    )
    budget: str | None = Field(default=None, max_length=300)
    timeline: str | None = Field(default=None, max_length=300)
    assumptions: list[str] = Field(default_factory=list, max_length=20)
    tone: Literal["professional", "friendly", "formal", "concise"] = "professional"
