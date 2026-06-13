import pytest

from app.rag.ingest import split_text


def test_split_text_creates_overlapping_chunks() -> None:
    text = " ".join(f"word-{index}" for index in range(100))
    chunks = split_text(text, chunk_size=120, overlap=20)
    assert len(chunks) > 1
    assert all(chunk for chunk in chunks)


def test_split_text_rejects_invalid_overlap() -> None:
    with pytest.raises(ValueError):
        split_text("text", chunk_size=100, overlap=100)

