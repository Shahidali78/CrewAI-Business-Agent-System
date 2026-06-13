from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from starlette.concurrency import run_in_threadpool

from app.config import Settings, get_settings
from app.dependencies import (
    acquire_workflow_slot,
    get_document_ingestor,
    require_api_key,
)
from app.rag.ingest import DocumentIngestor
from app.schemas.response_models import UploadDocumentResponse
from app.utils.file_loader import (
    FileTooLargeError,
    UnsupportedFileTypeError,
    load_document,
    save_upload_file,
    validate_file_content,
)
from app.utils.logger import get_logger


router = APIRouter(
    tags=["documents"],
    dependencies=[Depends(require_api_key), Depends(acquire_workflow_slot)],
)
logger = get_logger(__name__)


@router.post(
    "/upload-document",
    response_model=UploadDocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    ingestor: DocumentIngestor = Depends(get_document_ingestor),
) -> UploadDocumentResponse:
    saved_path: Path | None = None
    completed = False
    try:
        original_name = Path(file.filename or "document").name
        saved_path = await save_upload_file(
            upload=file,
            destination_dir=settings.upload_dir,
            max_size_bytes=settings.max_upload_size_mb * 1024 * 1024,
        )
        await run_in_threadpool(
            validate_file_content,
            saved_path,
            max_uncompressed_bytes=settings.max_upload_size_mb * 5 * 1024 * 1024,
        )
        text = await run_in_threadpool(load_document, saved_path)
        result = await run_in_threadpool(
            ingestor.ingest_text,
            text,
            original_name,
        )
        response = UploadDocumentResponse(
            document_id=result.document_id,
            filename=result.filename,
            chunks=result.chunks,
            message="Document uploaded and indexed successfully.",
        )
        completed = True
        return response
    except UnsupportedFileTypeError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=str(exc),
        ) from exc
    except FileTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except RuntimeError as exc:
        logger.exception("Document ingestion failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    finally:
        if saved_path is not None and (
            not completed or not settings.retain_uploads
        ):
            saved_path.unlink(missing_ok=True)
        await file.close()
