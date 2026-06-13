from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(PROJECT_ROOT / ".env", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    app_name: str = "CrewAI Business Agent System"
    app_version: str = "1.0.0"
    environment: Literal["development", "test", "staging", "production"] = (
        "development"
    )
    log_level: str = "INFO"
    json_logs: bool = False
    docs_enabled: bool = True

    openai_api_key: SecretStr | None = Field(default=None, alias="OPENAI_API_KEY")
    openai_model: str = Field(default="gpt-5.4-mini", alias="OPENAI_MODEL")
    openai_embedding_model: str = Field(
        default="text-embedding-3-small",
        alias="OPENAI_EMBEDDING_MODEL",
    )
    llm_timeout_seconds: int = Field(default=120, ge=10, le=600)

    chroma_collection_name: str = "business_documents"
    upload_dir: Path = BACKEND_DIR / "data" / "uploads"
    chroma_dir: Path = BACKEND_DIR / "data" / "chroma"
    max_upload_size_mb: int = Field(default=10, ge=1, le=100)
    max_request_size_mb: int = Field(default=12, ge=1, le=110)
    chunk_size: int = Field(default=1200, ge=200, le=10000)
    chunk_overlap: int = Field(default=200, ge=0, le=5000)
    retrieval_top_k: int = Field(default=5, ge=1, le=10)
    retain_uploads: bool = True

    crewai_verbose: bool = False
    max_concurrent_workflows: int = Field(default=4, ge=1, le=32)
    workflow_queue_timeout_seconds: float = Field(default=3.0, ge=0.1, le=30)

    app_api_key: SecretStr | None = Field(default=None, alias="APP_API_KEY")
    api_key_required: bool = False
    rate_limit_enabled: bool = True
    rate_limit_requests: int = Field(default=60, ge=1, le=10000)
    rate_limit_window_seconds: int = Field(default=60, ge=1, le=3600)

    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    cors_allow_credentials: bool = False
    trusted_hosts: list[str] = ["localhost", "127.0.0.1", "testserver"]

    @model_validator(mode="after")
    def validate_runtime_configuration(self) -> "Settings":
        if self.chunk_overlap >= self.chunk_size:
            raise ValueError("CHUNK_OVERLAP must be smaller than CHUNK_SIZE.")
        if self.max_request_size_mb < self.max_upload_size_mb:
            raise ValueError(
                "MAX_REQUEST_SIZE_MB must be greater than or equal to "
                "MAX_UPLOAD_SIZE_MB."
            )
        if self.api_key_required and self.app_api_key is None:
            raise ValueError(
                "APP_API_KEY must be configured when API_KEY_REQUIRED is true."
            )
        if self.environment == "production":
            if "*" in self.cors_origins:
                raise ValueError("Wildcard CORS origins are not allowed in production.")
            if "*" in self.trusted_hosts:
                raise ValueError("Wildcard trusted hosts are not allowed in production.")
        return self

    def ensure_directories(self) -> None:
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        self.chroma_dir.mkdir(parents=True, exist_ok=True)

    def require_openai_api_key(self) -> str:
        if self.openai_api_key is None:
            raise RuntimeError(
                "OPENAI_API_KEY is not configured. Add it to the project .env "
                "or backend/.env file."
            )
        return self.openai_api_key.get_secret_value()

    def get_app_api_key(self) -> str | None:
        if self.app_api_key is None:
            return None
        return self.app_api_key.get_secret_value()


@lru_cache
def get_settings() -> Settings:
    return Settings()
