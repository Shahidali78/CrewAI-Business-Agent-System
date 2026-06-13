from dataclasses import dataclass
from typing import Any

import chromadb
from chromadb.api.models.Collection import Collection
from chromadb.config import Settings as ChromaSettings
from chromadb.utils.embedding_functions import OpenAIEmbeddingFunction

from app.config import Settings


@dataclass(frozen=True)
class VectorSearchResult:
    text: str
    metadata: dict[str, Any]
    distance: float


class VectorStore:
    def __init__(self, settings: Settings) -> None:
        settings.ensure_directories()
        embedding_function = OpenAIEmbeddingFunction(
            api_key=settings.require_openai_api_key(),
            model_name=settings.openai_embedding_model,
        )
        self.client = chromadb.PersistentClient(
            path=str(settings.chroma_dir),
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self.collection: Collection = self.client.get_or_create_collection(
            name=settings.chroma_collection_name,
            embedding_function=embedding_function,
            metadata={"description": "Uploaded small-business documents"},
        )

    def upsert(
        self,
        *,
        ids: list[str],
        documents: list[str],
        metadatas: list[dict[str, str | int | float | bool]],
    ) -> None:
        if not documents:
            raise ValueError("At least one document chunk is required.")
        self.collection.upsert(
            ids=ids,
            documents=documents,
            metadatas=metadatas,
        )

    def query(self, text: str, top_k: int) -> list[VectorSearchResult]:
        if not text.strip() or self.count() == 0:
            return []
        results = self.collection.query(
            query_texts=[text],
            n_results=min(top_k, self.count()),
            include=["documents", "metadatas", "distances"],
        )
        documents = (results.get("documents") or [[]])[0]
        metadatas = (results.get("metadatas") or [[]])[0]
        distances = (results.get("distances") or [[]])[0]
        return [
            VectorSearchResult(
                text=document,
                metadata=metadata or {},
                distance=float(distance),
            )
            for document, metadata, distance in zip(
                documents,
                metadatas,
                distances,
                strict=True,
            )
            if document
        ]

    def count(self) -> int:
        return self.collection.count()
