import json
from typing import Type

from crewai.tools import BaseTool
from pydantic import BaseModel, ConfigDict, Field

from app.rag.retriever import DocumentRetriever


class RetrievalQuery(BaseModel):
    query: str = Field(
        ...,
        min_length=2,
        description="A focused question to search for in uploaded business documents.",
    )


class DocumentRetrievalTool(BaseTool):
    model_config = ConfigDict(arbitrary_types_allowed=True)

    name: str = "Search uploaded business documents"
    description: str = (
        "Searches the Chroma knowledge base and returns relevant text chunks with "
        "source filenames, chunk indexes, and relevance scores. Use this before "
        "answering questions about the uploaded business."
    )
    args_schema: Type[BaseModel] = RetrievalQuery
    retriever: DocumentRetriever = Field(exclude=True)
    top_k: int = 5

    def _run(self, query: str) -> str:
        matches = self.retriever.search(query, top_k=self.top_k)
        payload = [
            {
                "text": match.text,
                "source": match.source,
                "chunk_index": match.chunk_index,
                "relevance": round(match.relevance, 4),
            }
            for match in matches
        ]
        return json.dumps(payload, ensure_ascii=True)

