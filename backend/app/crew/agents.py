from dataclasses import dataclass

from crewai import Agent, LLM

from app.config import Settings
from app.crew.tools import DocumentRetrievalTool


@dataclass(frozen=True)
class AgentTeam:
    manager: Agent
    rag_researcher: Agent
    lead_qualifier: Agent
    proposal_writer: Agent
    quality_checker: Agent


class AgentFactory:
    def __init__(
        self,
        settings: Settings,
        retrieval_tool: DocumentRetrievalTool,
    ) -> None:
        self.settings = settings
        self.retrieval_tool = retrieval_tool

    def _llm(self) -> LLM:
        return LLM(
            model=f"openai/{self.settings.openai_model}",
            api_key=self.settings.require_openai_api_key(),
            timeout=self.settings.llm_timeout_seconds,
        )

    def create_team(self) -> AgentTeam:
        llm = self._llm()
        common = {
            "llm": llm,
            "verbose": self.settings.crewai_verbose,
            "max_iter": 5,
            "max_retry_limit": 2,
            "respect_context_window": True,
        }

        return AgentTeam(
            manager=Agent(
                role="Business Operations Manager",
                goal=(
                    "Coordinate specialist work and turn it into accurate, useful, "
                    "client-ready business outcomes."
                ),
                backstory=(
                    "You lead a small-business operations team. You preserve facts, "
                    "resolve conflicts, and make sure recommendations are practical."
                ),
                allow_delegation=True,
                **common,
            ),
            rag_researcher=Agent(
                role="RAG Business Research Agent",
                goal=(
                    "Find the most relevant evidence in uploaded business documents "
                    "and answer only from supported context."
                ),
                backstory=(
                    "You are a careful knowledge analyst who cites source filenames "
                    "and clearly states when the knowledge base lacks an answer."
                ),
                tools=[self.retrieval_tool],
                allow_delegation=False,
                **common,
            ),
            lead_qualifier=Agent(
                role="Lead Qualification Agent",
                goal=(
                    "Score leads consistently, identify sales risks, and recommend "
                    "the next best action."
                ),
                backstory=(
                    "You are a B2B sales operations specialist using need, fit, "
                    "budget, authority, urgency, and clarity as qualification signals."
                ),
                allow_delegation=False,
                **common,
            ),
            proposal_writer=Agent(
                role="Proposal Agent",
                goal=(
                    "Create concise, credible proposals that connect client goals "
                    "to scope, deliverables, timing, pricing, and next steps."
                ),
                backstory=(
                    "You write professional service proposals for small businesses "
                    "and agencies without inventing facts or making unsupported claims."
                ),
                allow_delegation=False,
                **common,
            ),
            quality_checker=Agent(
                role="Quality Checker Agent",
                goal=(
                    "Return a corrected final deliverable that is factual, complete, "
                    "well structured, and ready for customer use."
                ),
                backstory=(
                    "You are a meticulous reviewer. You remove unsupported claims, "
                    "fix contradictions, and preserve the requested output schema."
                ),
                allow_delegation=False,
                **common,
            ),
        )
