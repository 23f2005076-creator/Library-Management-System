import hashlib
import io
import uuid
from pathlib import Path

from fastapi import UploadFile
from pypdf import PdfReader

from app.core.config import settings

PDF_MAGIC_BYTES = b"%PDF-"
MAX_PDF_SIZE_BYTES = settings.PDF_MAX_SIZE_MB * 1024 * 1024

# backend/app/services/pdf_service.py -> backend/
_BACKEND_ROOT = Path(__file__).resolve().parent.parent.parent


def _storage_dir() -> Path:
    configured = Path(settings.PDF_STORAGE_PATH)
    return configured if configured.is_absolute() else _BACKEND_ROOT / configured


class PdfValidationError(Exception):
    """A user-facing reason an uploaded file was rejected."""


def _resolved_path(storage_name: str) -> Path:
    """Join storage_name onto the storage dir and verify it didn't escape.

    storage_name is always server-generated (see generate_storage_name),
    never taken from client input, so this can't actually be tricked into
    traversing - the check here is defense in depth, not the primary
    control.
    """
    base = _storage_dir().resolve()
    candidate = (base / storage_name).resolve()

    if base not in candidate.parents and candidate != base:
        raise PdfValidationError("Invalid file reference")

    return candidate


def generate_storage_name(book_id: int) -> str:
    return f"book_{book_id}_{uuid.uuid4().hex}.pdf"


def compute_content_hash(content: bytes) -> str:
    """Stable identity for a PDF's content, used to tell a re-upload of
    the same file apart from a genuinely different replacement.
    """
    return hashlib.sha256(content).hexdigest()


def sanitize_display_filename(original_filename: str | None) -> str:
    """The original filename is stored purely for librarian display and
    must never be used to build a filesystem path - but it also should
    never be shown back containing path separators or traversal
    sequences, so reduce it to a bare, safe basename first.
    """
    name = Path(original_filename or "").name  # drops any directory parts
    name = name.replace("\\", "_").strip() or "document.pdf"

    return name[-255:]


async def validate_and_read(file: UploadFile) -> tuple[bytes, int]:
    """Read an uploaded file, enforce it is really a PDF within the size
    limit, and return (raw_bytes, page_count).

    Reads in chunks so an oversized upload is rejected without ever
    holding more than MAX_PDF_SIZE_BYTES (+1 chunk) in memory.
    """
    chunks = []
    total = 0
    chunk_size = 1024 * 1024

    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break

        total += len(chunk)

        if total > MAX_PDF_SIZE_BYTES:
            raise PdfValidationError(
                f"PDF exceeds the maximum allowed size of {settings.PDF_MAX_SIZE_MB} MB"
            )

        chunks.append(chunk)

    content = b"".join(chunks)

    if not content:
        raise PdfValidationError("The uploaded file is empty")

    # Don't trust the filename extension or the client-supplied
    # Content-Type header - check the actual file signature.
    if not content.startswith(PDF_MAGIC_BYTES):
        raise PdfValidationError("The uploaded file is not a valid PDF")

    try:
        reader = PdfReader(io.BytesIO(content))
        page_count = len(reader.pages)
    except Exception as exc:
        raise PdfValidationError("The PDF could not be read - it may be corrupted") from exc

    if page_count < 1:
        raise PdfValidationError("The PDF has no readable pages")

    return content, page_count


def save_pdf_file(storage_name: str, content: bytes) -> None:
    directory = _storage_dir()
    directory.mkdir(parents=True, exist_ok=True)

    path = _resolved_path(storage_name)
    path.write_bytes(content)


def delete_pdf_file(storage_name: str | None) -> None:
    if not storage_name:
        return

    try:
        path = _resolved_path(storage_name)
        path.unlink(missing_ok=True)
    except PdfValidationError:
        pass


def extract_page_text(storage_name: str, page_number: int) -> str:
    path = _resolved_path(storage_name)

    if not path.exists():
        raise PdfValidationError("The e-book file is missing from storage")

    reader = PdfReader(path)
    page = reader.pages[page_number - 1]
    text = (page.extract_text() or "").strip()

    return text or "(This page has no extractable text.)"


def extract_outline(storage_name: str) -> list[dict]:
    """Flatten a PDF's bookmarks/table-of-contents (if any) into a simple
    ordered list of {title, page} entries the reader can jump to.

    Not every PDF has bookmarks, and pypdf can raise on malformed ones -
    both are treated as "no outline available" rather than an error, so
    the reader can fall back to plain page navigation.
    """
    path = _resolved_path(storage_name)

    if not path.exists():
        return []

    try:
        reader = PdfReader(path)
        raw_outline = reader.outline
    except Exception:
        return []

    if not raw_outline:
        return []

    entries: list[dict] = []

    def walk(items):
        for item in items:
            if isinstance(item, list):
                walk(item)
                continue

            try:
                page_index = reader.get_destination_page_number(item)
            except Exception:
                continue

            title = (getattr(item, "title", None) or "").strip()

            if title and page_index is not None:
                entries.append({"title": title, "page": page_index + 1})

    try:
        walk(raw_outline)
    except Exception:
        return []

    return entries
