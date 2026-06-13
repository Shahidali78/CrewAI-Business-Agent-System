from typing import TypeVar
from uuid import uuid4

from crewai import Crew, Process
from pydantic import BaseModel

from app.config import Settings
from app.crew.agents import AgentFactory
from app.crew.tasks import TaskFactory
from app.crew.tools import DocumentRetrievalTool
from app.rag.retriever import DocumentRetriever, RetrievalMatch
from app.schemas.request_models import (
    ChatRequest,
    LeadQualificationRequest,
    ProposalRequest,
)
from app.schemas.response_models import (
    ChatAnswerOutput,
    ChatResponse,
    LeadQualificationResponse,
    LeadQualificationResult,
    ProposalResponse,
    ProposalResult,
    SourceReference,
)


OutputModel = TypeVar("OutputModel", bound=BaseModel)


class BusinessAgentService:
    def __init__(
        self,
        settings: Settings,
        retriever: DocumentRetriever,
    ) -> None:
        self.settings = settings
        self.retriever = retriever

    def _team(self):
        retrieval_tool = DocumentRetrievalTool(
            retriever=self.retriever,
            top_k=self.settings.retrieval_top_k,
        )
        return AgentFactory(self.settings, retrieval_tool).create_team()

    @staticmethod
    def _crew(agents: list, tasks: list) -> Crew:
        return Crew(
            agents=agents,
            tasks=tasks,
            process=Process.sequential,
            verbose=False,
            memory=False,
            cache=False,
            share_crew=False,
            tracing=False,
        )

    @staticmethod
    def _parse_output(result: object, model: type[OutputModel]) -> OutputModel:
        pydantic_output = getattr(result, "pydantic", None)
        if isinstance(pydantic_output, model):
            return pydantic_output

        json_output = getattr(result, "json_dict", None)
        if isinstance(json_output, dict):
            return model.model_validate(json_output)

        raw_output = getattr(result, "raw", None)
        if isinstance(raw_output, str):
            return model.model_validate_json(raw_output)

        raise RuntimeError("CrewAI returned an invalid structured response.")

    @staticmethod
    def _format_context(matches: list[RetrievalMatch]) -> str:
        if not matches:
            return (
                "No matching document chunks were found. State that the uploaded "
                "knowledge base does not contain enough information."
            )
        return "\n\n".join(
            (
                f"[Source: {match.source}; chunk: {match.chunk_index}; "
                f"relevance: {match.relevance:.3f}]\n{match.text}"
            )
            for match in matches
        )

    def chat(self, request: ChatRequest) -> ChatResponse:
        top_k = request.top_k or self.settings.retrieval_top_k
        matches = self.retriever.search(request.message, top_k=top_k)
        team = self._team()
        tasks = TaskFactory.chat_tasks(
            question=request.message,
            retrieved_context=self._format_context(matches),
            rag_agent=team.rag_researcher,
            manager_agent=team.manager,
            quality_agent=team.quality_checker,
        )
        result = self._crew(
            [team.rag_researcher, team.manager, team.quality_checker],
            tasks,
        ).kickoff()
        output = self._parse_output(result, ChatAnswerOutput)
        sources = [
            SourceReference(
                filename=match.source,
                chunk_index=match.chunk_index,
                relevance=round(match.relevance, 4),
            )
            for match in matches
        ]
        return ChatResponse(answer=output.answer, sources=sources)

    def qualify_lead(
        self,
        request: LeadQualificationRequest,
    ) -> LeadQualificationResponse:
        team = self._team()
        tasks = TaskFactory.lead_tasks(
            request=request,
            lead_agent=team.lead_qualifier,
            manager_agent=team.manager,
            quality_agent=team.quality_checker,
        )
        result = self._crew(
            [team.lead_qualifier, team.manager, team.quality_checker],
            tasks,
        ).kickoff()
        output = self._parse_output(result, LeadQualificationResult)
        return LeadQualificationResponse(
            workflow_id=str(uuid4()),
            result=output,
        )

    def generate_proposal(self, request: ProposalRequest) -> ProposalResponse:
        team = self._team()
        tasks = TaskFactory.proposal_tasks(
            request=request,
            proposal_agent=team.proposal_writer,
            manager_agent=team.manager,
            quality_agent=team.quality_checker,
        )
        result = self._crew(
            [team.proposal_writer, team.manager, team.quality_checker],
            tasks,
        ).kickoff()
        output = self._parse_output(result, ProposalResult)
        return ProposalResponse(
            workflow_id=str(uuid4()),
            result=output,
        )
