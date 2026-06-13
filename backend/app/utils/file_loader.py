from pathlib import Path
from uuid import uuid4
from zipfile import BadZipFile, ZipFile, is_zipfile

from docx import Document
from fastapi import UploadFile
from pypdf import PdfReader


ALLOWED_EXTENSIONS = {".pdf", ".txt", ".docx"}
READ_BLOCK_SIZE = 1024 * 1024
PDF_SIGNATURE = b"%PDF-"
ZIP_SIGNATURES = (b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")


class UnsupportedFileTypeError(ValueError):
    pass


class FileTooLargeError(ValueError):
    pass


def validate_extension(filename: str) -> str:
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        supported = ", ".join(sorted(ALLOWED_EXTENSIONS))
        raise UnsupportedFileTypeError(
            f"Unsupported file type '{suffix or 'none'}'. Supported: {supported}."
        )
    return suffix


def validate_file_content(path: Path, *, max_uncompressed_bytes: int) -> None:
    suffix = validate_extension(path.name)
    with path.open("rb") as uploaded_file:
        signature = uploaded_file.read(8)

    if suffix == ".pdf" and not signature.startswith(PDF_SIGNATURE):
        raise UnsupportedFileTypeError(
            "The uploaded file does not contain a valid PDF signature."
        )

    if suffix == ".txt":
        sample = path.read_bytes()[:READ_BLOCK_SIZE]
        if b"\x00" in sample:
            raise UnsupportedFileTypeError(
                "The uploaded TXT file appears to contain binary data."
            )

    if suffix == ".docx":
        if not signature.startswith(ZIP_SIGNATURES) or not is_zipfile(path):
            raise UnsupportedFileTypeError(
                "The uploaded file does not contain a valid DOCX archive."
            )
        try:
            with ZipFile(path) as archive:
                names = set(archive.namelist())
                required = {"[Content_Types].xml", "word/document.xml"}
                if not required.issubset(names):
                    raise UnsupportedFileTypeError(
                        "The uploaded archive is not a valid DOCX document."
                    )
                expanded_size = sum(item.file_size for item in archive.infolist())
                if expanded_size > max_uncompressed_bytes:
                    raise FileTooLargeError(
                        "The expanded DOCX document exceeds the processing limit."
                    )
                if any(
                    Path(item.filename).is_absolute()
                    or ".." in Path(item.filename).parts
                    for item in archive.infolist()
                ):
                    raise UnsupportedFileTypeError(
                        "The DOCX archive contains unsafe file paths."
                    )
        except BadZipFile as exc:
            raise UnsupportedFileTypeError(
                "The uploaded file does not contain a valid DOCX archive."
            ) from exc


async def save_upload_file(
    *,
    upload: UploadFile,
    destination_dir: Path,
    max_size_bytes: int,
) -> Path:
    original_name = Path(upload.filename or "document").name
    suffix = validate_extension(original_name)
    destination_dir.mkdir(parents=True, exist_ok=True)
    safe_stem = "".join(
        character if character.isalnum() or character in {"-", "_"} else "_"
        for character in Path(original_name).stem
    ).strip("_") or "document"
    destination = destination_dir / f"{uuid4().hex}_{safe_stem}{suffix}"

    total_size = 0
    try:
        with destination.open("wb") as output:
            while chunk := await upload.read(READ_BLOCK_SIZE):
                total_size += len(chunk)
                if total_size > max_size_bytes:
                    raise FileTooLargeError(
                        f"File exceeds the {max_size_bytes // (1024 * 1024)} MB limit."
                    )
                output.write(chunk)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    return destination


def load_document(path: Path) -> str:
    suffix = validate_extension(path.name)
    if suffix == ".txt":
        return path.read_text(encoding="utf-8-sig", errors="replace").strip()
    if suffix == ".pdf":
        reader = PdfReader(str(path))
        return "\n\n".join(
            text
            for page in reader.pages
            if (text := (page.extract_text() or "").strip())
        )
    if suffix == ".docx":
        document = Document(str(path))
        paragraphs = [
            paragraph.text.strip()
            for paragraph in document.paragraphs
            if paragraph.text.strip()
        ]
        table_rows = [
            " | ".join(cell.text.strip() for cell in row.cells)
            for table in document.tables
            for row in table.rows
        ]
        return "\n".join(paragraphs + table_rows).strip()
    raise UnsupportedFileTypeError(f"Unsupported file type: {suffix}")
