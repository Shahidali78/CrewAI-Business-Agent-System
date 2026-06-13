from dataclasses import dataclass

from app.rag.vectorstore import VectorStore


@dataclass(frozen=True)
class RetrievalMatch:
    text: str
    source: str
    chunk_index: int
    relevance: float


class DocumentRetriever:
    def __init__(self, vector_store: VectorStore) -> None:
        self.vector_store = vector_store

    def search(self, query: str, top_k: int = 5) -> list[RetrievalMatch]:
        results = self.vector_store.query(query, top_k)
        return [
            RetrievalMatch(
                text=result.text,
                source=str(result.metadata.get("source", "unknown")),
                chunk_index=int(result.metadata.get("chunk_index", 0)),
                relevance=1.0 / (1.0 + max(result.distance, 0.0)),
            )
            for result in results
        ]

