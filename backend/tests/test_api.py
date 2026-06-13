import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app import dependencies
from app.dependencies import (
    get_business_agent_service,
    get_document_ingestor,
    get_vector_store,
)
from app.main import app
from app.rag.ingest import IngestionResult
from app.schemas.response_models import (
    ChatResponse,
    LeadAutomationOutput,
    LeadQualificationResponse,
    LeadQualificationResult,
    ProposalAutomationOutput,
    ProposalResponse,
    ProposalResult,
    SourceReference,
)


class FakeVectorStore:
    def count(self) -> int:
        return 3


class FakeIngestor:
    def ingest_text(self, text: str, filename: str) -> IngestionResult:
        assert text
        return IngestionResult(
            document_id="doc-123",
            filename=filename,
            chunks=1,
        )


class FakeBusinessAgentService:
    def chat(self, _request) -> ChatResponse:
        return ChatResponse(
            answer="ACME offers CRM setup.",
            sources=[
                SourceReference(
                    filename="acme.txt",
                    chunk_index=0,
                    relevance=0.91,
                )
            ],
        )

    def qualify_lead(self, _request) -> LeadQualificationResponse:
        return LeadQualificationResponse(
            workflow_id="lead-workflow",
            result=LeadQualificationResult(
                score=88,
                status="hot",
                summary="Strong fit with budget and urgency.",
                strengths=["Clear need", "Budget confirmed"],
                risks=[],
                recommended_action="Schedule discovery.",
                automation_output=LeadAutomationOutput(
                    route_to="sales",
                    priority="high",
                    create_crm_record=True,
                    follow_up_action="Schedule discovery.",
                    follow_up_timing="Within one business day",
                    tags=["crm", "qualified"],
                ),
            ),
        )

    def generate_proposal(self, _request) -> ProposalResponse:
        return ProposalResponse(
            workflow_id="proposal-workflow",
            result=ProposalResult(
                title="CRM Implementation Proposal",
                executive_summary="A focused CRM rollout.",
                scope=["Configure CRM"],
                deliverables=["Configured pipeline"],
                timeline="6 weeks",
                pricing="$12,000",
                assumptions=["Client provides CRM access"],
                next_steps=["Approve proposal"],
                client_email="Please review the attached proposal.",
                automation_output=ProposalAutomationOutput(
                    crm_stage="proposal_ready",
                    send_to_client=False,
                    approval_required=True,
                    next_action="Approve proposal",
                    tags=["crm", "proposal"],
                ),
            ),
        )


def make_settings(tmp_path: Path) -> Settings:
    return Settings(
        openai_api_key="test-key",
        upload_dir=tmp_path / "uploads",
        chroma_dir=tmp_path / "chroma",
    )


def test_health(tmp_path: Path) -> None:
    app.dependency_overrides[get_settings] = lambda: make_settings(tmp_path)
    app.dependency_overrides[get_vector_store] = lambda: FakeVectorStore()
    with TestClient(app) as client:
        response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["vector_documents"] == 3
    assert response.json()["environment"] == "development"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-request-id"]
    app.dependency_overrides.clear()


def test_liveness_does_not_require_vector_store(tmp_path: Path) -> None:
    app.dependency_overrides[get_settings] = lambda: make_settings(tmp_path)
    with TestClient(app) as client:
        response = client.get("/health/live")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    app.dependency_overrides.clear()


def test_vector_store_initialization_is_thread_safe(monkeypatch) -> None:
    created = 0

    class SlowVectorStore:
        def __init__(self, _settings) -> None:
            nonlocal created
            time.sleep(0.02)
            created += 1

    monkeypatch.setattr(dependencies, "VectorStore", SlowVectorStore)
    monkeypatch.setattr(dependencies, "_vector_store", None)
    with ThreadPoolExecutor(max_workers=8) as executor:
        stores = list(executor.map(lambda _: dependencies.get_vector_store(), range(8)))

    assert created == 1
    assert all(store is stores[0] for store in stores)
    monkeypatch.setattr(dependencies, "_vector_store", None)


def test_root_redirects_to_docs() -> None:
    with TestClient(app, follow_redirects=False) as client:
        response = client.get("/")
    assert response.status_code == 307
    assert response.headers["location"] == "/docs"


def test_upload_txt(tmp_path: Path) -> None:
    app.dependency_overrides[get_settings] = lambda: make_settings(tmp_path)
    app.dependency_overrides[get_document_ingestor] = lambda: FakeIngestor()
    with TestClient(app) as client:
        response = client.post(
            "/upload-document",
            files={"file": ("sample.txt", b"Useful business text.", "text/plain")},
        )
    assert response.status_code == 201
    assert response.json()["document_id"] == "doc-123"
    app.dependency_overrides.clear()


def test_upload_rejects_forged_pdf(tmp_path: Path) -> None:
    app.dependency_overrides[get_settings] = lambda: make_settings(tmp_path)
    app.dependency_overrides[get_document_ingestor] = lambda: FakeIngestor()
    with TestClient(app) as client:
        response = client.post(
            "/upload-document",
            files={"file": ("sample.pdf", b"not really a pdf", "application/pdf")},
        )
    assert response.status_code == 415
    app.dependency_overrides.clear()


def test_chat() -> None:
    app.dependency_overrides[get_business_agent_service] = (
        lambda: FakeBusinessAgentService()
    )
    with TestClient(app) as client:
        response = client.post("/chat", json={"message": "What does ACME offer?"})
    assert response.status_code == 200
    assert response.json()["sources"][0]["filename"] == "acme.txt"
    app.dependency_overrides.clear()


def test_protected_route_requires_api_key(tmp_path: Path) -> None:
    protected_settings = Settings(
        openai_api_key="test-key",
        upload_dir=tmp_path / "uploads",
        chroma_dir=tmp_path / "chroma",
        api_key_required=True,
        app_api_key="workspace-secret",
    )
    app.dependency_overrides[get_settings] = lambda: protected_settings
    app.dependency_overrides[get_business_agent_service] = (
        lambda: FakeBusinessAgentService()
    )
    with TestClient(app) as client:
        unauthorized = client.post("/chat", json={"message": "What does ACME offer?"})
        authorized = client.post(
            "/chat",
            json={"message": "What does ACME offer?"},
            headers={"X-API-Key": "workspace-secret"},
        )
    assert unauthorized.status_code == 401
    assert authorized.status_code == 200
    app.dependency_overrides.clear()


def test_request_models_reject_unknown_fields() -> None:
    app.dependency_overrides[get_business_agent_service] = (
        lambda: FakeBusinessAgentService()
    )
    with TestClient(app) as client:
        response = client.post(
            "/chat",
            json={"message": "What does ACME offer?", "unexpected": True},
        )
    assert response.status_code == 422
    app.dependency_overrides.clear()


def test_qualify_lead() -> None:
    app.dependency_overrides[get_business_agent_service] = (
        lambda: FakeBusinessAgentService()
    )
    with TestClient(app) as client:
        response = client.post(
            "/qualify-lead",
            json={
                "contact_name": "Maya Chen",
                "need": "We need a CRM implementation within the next month.",
            },
        )
    assert response.status_code == 200
    assert response.json()["result"]["status"] == "hot"
    app.dependency_overrides.clear()


def test_generate_proposal() -> None:
    app.dependency_overrides[get_business_agent_service] = (
        lambda: FakeBusinessAgentService()
    )
    with TestClient(app) as client:
        response = client.post(
            "/generate-proposal",
            json={
                "client_name": "Maya Chen",
                "project_summary": (
                    "Implement a CRM and an automated lead follow-up workflow."
                ),
            },
        )
    assert response.status_code == 200
    assert response.json()["result"]["pricing"] == "$12,000"
    app.dependency_overrides.clear()
