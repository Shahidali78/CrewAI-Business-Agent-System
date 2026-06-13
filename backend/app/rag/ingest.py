from dataclasses import dataclass
from hashlib import sha256
from uuid import uuid4

from app.config import Settings
from app.rag.vectorstore import VectorStore


@dataclass(frozen=True)
class IngestionResult:
    document_id: str
    filename: str
    chunks: int


def split_text(text: str, chunk_size: int, overlap: int) -> list[str]:
    normalized = " ".join(text.split())
    if not normalized:
        return []
    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than zero.")
    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("chunk_overlap must be between zero and chunk_size.")

    chunks: list[str] = []
    start = 0
    while start < len(normalized):
        end = min(start + chunk_size, len(normalized))
        if end < len(normalized):
            boundary = normalized.rfind(" ", start, end)
            if boundary > start + (chunk_size // 2):
                end = boundary
        chunk = normalized[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(normalized):
            break
        start = end - overlap
    return chunks


class DocumentIngestor:
    def __init__(self, vector_store: VectorStore, settings: Settings) -> None:
        self.vector_store = vector_store
        self.settings = settings

    def ingest_text(self, text: str, filename: str) -> IngestionResult:
        chunks = split_text(
            text,
            chunk_size=self.settings.chunk_size,
            overlap=self.settings.chunk_overlap,
        )
        if not chunks:
            raise ValueError("The document does not contain extractable text.")

        document_id = str(uuid4())
        ids = [
            sha256(f"{document_id}:{index}".encode("utf-8")).hexdigest()
            for index in range(len(chunks))
        ]
        metadatas = [
            {
                "document_id": document_id,
                "source": filename,
                "chunk_index": index,
            }
            for index in range(len(chunks))
        ]
        try:
            self.vector_store.upsert(
                ids=ids,
                documents=chunks,
                metadatas=metadatas,
            )
        except Exception as exc:
            raise RuntimeError("Could not index the document in ChromaDB.") from exc

        return IngestionResult(
            document_id=document_id,
            filename=filename,
            chunks=len(chunks),
        )

