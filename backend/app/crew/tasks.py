import json

from crewai import Agent, Task

from app.schemas.request_models import (
    LeadQualificationRequest,
    ProposalRequest,
)
from app.schemas.response_models import (
    ChatAnswerOutput,
    LeadQualificationResult,
    ProposalResult,
)


class TaskFactory:
    @staticmethod
    def chat_tasks(
        *,
        question: str,
        retrieved_context: str,
        rag_agent: Agent,
        manager_agent: Agent,
        quality_agent: Agent,
    ) -> list[Task]:
        research = Task(
            description=(
                "Answer this business question using only the supplied retrieved "
                f"context: {question}\n\nRetrieved context:\n{retrieved_context}\n\n"
                "You may use your document search tool when more evidence is needed. "
                "Identify supporting filenames and never invent missing information."
            ),
            expected_output=(
                "A grounded research brief with a direct answer, supporting facts, "
                "and source filenames."
            ),
            agent=rag_agent,
        )
        synthesis = Task(
            description=(
                "Turn the research brief into a direct, useful answer for a small "
                "business user. Preserve uncertainty and do not add unsupported facts."
            ),
            expected_output="A concise final answer grounded in the research brief.",
            agent=manager_agent,
            context=[research],
        )
        quality = Task(
            description=(
                "Review the drafted answer for factual grounding, clarity, and "
                "completeness. Return the corrected answer, not a review report."
            ),
            expected_output="A validated answer matching the required schema.",
            agent=quality_agent,
            context=[research, synthesis],
            output_pydantic=ChatAnswerOutput,
        )
        return [research, synthesis, quality]

    @staticmethod
    def lead_tasks(
        *,
        request: LeadQualificationRequest,
        lead_agent: Agent,
        manager_agent: Agent,
        quality_agent: Agent,
    ) -> list[Task]:
        lead_data = json.dumps(request.model_dump(mode="json"), indent=2)
        qualification = Task(
            description=(
                "Qualify the following lead. Score from 0 to 100 using business fit, "
                "need, budget, authority/contact quality, urgency, and information "
                f"completeness. Lead data:\n{lead_data}"
            ),
            expected_output=(
                "A structured qualification with score, status, strengths, risks, "
                "recommended action, and automation-ready fields."
            ),
            agent=lead_agent,
            output_pydantic=LeadQualificationResult,
        )
        manager_review = Task(
            description=(
                "Review the qualification for commercial usefulness and consistency. "
                "Check that the score, status, risks, and next action agree."
            ),
            expected_output="A concise set of corrections for the qualification.",
            agent=manager_agent,
            context=[qualification],
        )
        quality = Task(
            description=(
                "Apply the manager's corrections and return the final lead "
                "qualification. Return only the required structured result."
            ),
            expected_output="A validated lead qualification matching the schema.",
            agent=quality_agent,
            context=[qualification, manager_review],
            output_pydantic=LeadQualificationResult,
        )
        return [qualification, manager_review, quality]

    @staticmethod
    def proposal_tasks(
        *,
        request: ProposalRequest,
        proposal_agent: Agent,
        manager_agent: Agent,
        quality_agent: Agent,
    ) -> list[Task]:
        proposal_data = json.dumps(request.model_dump(mode="json"), indent=2)
        draft = Task(
            description=(
                "Create a professional service proposal from the following brief. "
                "Use only supplied facts. Clearly mark assumptions and do not invent "
                f"case studies, guarantees, or prices. Brief:\n{proposal_data}"
            ),
            expected_output=(
                "A structured proposal with executive summary, scope, deliverables, "
                "timeline, pricing, assumptions, next steps, and client email."
            ),
            agent=proposal_agent,
            output_pydantic=ProposalResult,
        )
        manager_review = Task(
            description=(
                "Review the proposal for strategic fit, internal consistency, clear "
                "scope boundaries, and a practical next step."
            ),
            expected_output="A concise set of proposal corrections.",
            agent=manager_agent,
            context=[draft],
        )
        quality = Task(
            description=(
                "Apply the review, remove unsupported claims, and return the final "
                "client-ready proposal. Return only the required structured result."
            ),
            expected_output="A validated proposal matching the schema.",
            agent=quality_agent,
            context=[draft, manager_review],
            output_pydantic=ProposalResult,
        )
        return [draft, manager_review, quality]

