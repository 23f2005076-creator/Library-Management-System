from datetime import datetime, timezone

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, func
from app.models.book import Book
from app.models.borrow import Borrow
from app.models.reservation import Reservation
from app.models.genre import Genre
from app.models.language import Language
from app.models.enums import BorrowStatus, ReservationStatus
from app.schemas.book import BookCreate, BookUpdate
from app.services import pdf_service
from app.services import reading_service
from app.services import catalog_service
from app.services.notification_service import notify_user

# word_similarity threshold below which a fuzzy/typo match is discarded.
# (word_similarity finds the best-matching substring of the target for the
# query, which handles a short search term against a long title/author.)
FUZZY_SEARCH_THRESHOLD = 0.25


class BookValidationError(Exception):
    """A user-facing reason a book mutation was rejected (bad copy
    counts, unsafe delete, ...). Callers in the API layer turn this into
    a 400 with the message intact.
    """


_IMAGE_SIGNATURES = (
    (b"\x89PNG\r\n\x1a\n", ".png"),
    (b"\xff\xd8\xff", ".jpg"),
    (b"GIF87a", ".gif"),
    (b"GIF89a", ".gif"),
)


def validate_cover_image(content: bytes) -> str:
    """Sniff the actual file bytes and return the matching extension.

    The client-supplied Content-Type header and filename are trivially
    spoofable (an attacker can label any file as "image/png"), so - same
    principle as pdf_service.validate_and_read - the real signature is
    what decides whether this is genuinely an image, not what the
    request claims. Raises BookValidationError otherwise.
    """
    if content.startswith(b"RIFF") and content[8:12] == b"WEBP":
        return ".webp"

    for magic, ext in _IMAGE_SIGNATURES:
        if content.startswith(magic):
            return ext

    raise BookValidationError(
        "Cover must be a valid image file (jpeg, png, webp, or gif)."
    )


def _validate_catalog_reference(
    db: Session,
    model,
    item_id: int | None,
    current_id: int | None,
):
    """genre_id/language_id must reference an existing catalog row. A
    row that's been deactivated is only acceptable if it's exactly what
    the book already had - so deactivating a genre never breaks the
    books that already use it (see Book.genre relationship), but nobody
    can newly assign an inactive one to a create or a different book.
    """
    if item_id is None:
        return

    item = db.query(model).filter(model.id == item_id).first()
    label = "genre" if model.__name__ == "Genre" else "language"

    if not item:
        raise BookValidationError(f"Selected {label} does not exist.")

    if not item.is_active and item_id != current_id:
        raise BookValidationError(
            f"'{item.name}' is no longer active and cannot be assigned "
            f"to a book. Choose an active {label} instead."
        )


def _active_borrow_count(db: Session, book_id: int) -> int:
    return (
        db.query(Borrow)
        .filter(
            Borrow.book_id == book_id,
            Borrow.status.in_([BorrowStatus.BORROWED, BorrowStatus.OVERDUE]),
        )
        .count()
    )


def get_books(
    db: Session,
    search: str | None = None,
    title: str | None = None,
    author: str | None = None,
    isbn: str | None = None,
    genre: str | None = None,
    language: str | None = None,
    page: int = 1,
    page_size: int = 12,
    public_only: bool = False,
    premium_only: bool = False,
    include_inactive: bool = False,
):

    query = db.query(Book)

    if not include_inactive:
        # Archived books are hidden from the normal catalog/search by
        # default; only the librarian's Manage Books view asks for them.
        query = query.filter(Book.is_active.is_(True))

    if public_only:
        query = query.filter(Book.is_premium.is_(False))

    if premium_only:
        query = query.filter(Book.is_premium.is_(True))

    # Joined at most once regardless of how many filters below need it.
    genre_joined = False
    language_joined = False

    similarity_score = None

    if search:
        similarity_score = func.greatest(
            func.word_similarity(search, Book.title),
            func.word_similarity(search, Book.author)
        )

        query = query.outerjoin(Genre, Book.genre_id == Genre.id)
        genre_joined = True

        query = query.filter(
            or_(
                Book.title.ilike(f"%{search}%"),
                Book.author.ilike(f"%{search}%"),
                Book.isbn.ilike(f"%{search}%"),
                Genre.name.ilike(f"%{search}%"),
                similarity_score > FUZZY_SEARCH_THRESHOLD,
            )
        )

    if title:
        query = query.filter(
            Book.title.ilike(f"%{title}%")
        )

    if author:
        query = query.filter(
            Book.author.ilike(f"%{author}%")
        )

    if isbn:
        query = query.filter(
            Book.isbn.ilike(f"%{isbn}%")
        )

    # Genre/language are now looked up by name (kept backward-compatible
    # with the existing ?genre=Name / ?language=Name query contract) via
    # a join into the catalog tables, rather than an ilike on a string
    # column that no longer exists on Book.
    if genre:
        if not genre_joined:
            query = query.join(Genre, Book.genre_id == Genre.id)
        query = query.filter(Genre.name.ilike(f"%{genre}%"))

    if language:
        if not language_joined:
            query = query.join(Language, Book.language_id == Language.id)
        query = query.filter(Language.name.ilike(f"%{language}%"))

    if similarity_score is not None:
        query = query.order_by(similarity_score.desc())

    total = query.order_by(None).count()

    page = max(page, 1)
    page_size = max(min(page_size, 100), 1)

    items = (
        query
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size if total else 0,
    }

def get_book_by_id(
    db: Session,
    book_id: int
):
    return db.query(Book).filter(
        Book.id == book_id
    ).first()



def create_book(
    db: Session,
    book: BookCreate
):
    # A brand-new book can only be given an *active* genre/language -
    # there's no existing assignment to preserve, unlike update_book.
    _validate_catalog_reference(db, Genre, book.genre_id, current_id=None)
    _validate_catalog_reference(db, Language, book.language_id, current_id=None)

    new_book = Book(**book.model_dump())

    db.add(new_book)

    db.commit()

    db.refresh(new_book)

    return new_book



def update_book(
    db: Session,
    book_id: int,
    book_data: BookUpdate
):
    # Locked FOR UPDATE so a copy-count edit can't race a concurrent
    # borrow/return that's also reading/writing available_copies.
    book = db.query(Book).filter(Book.id == book_id).with_for_update().first()

    if not book:
        return None

    update_data = book_data.model_dump(exclude_unset=True)

    if "genre_id" in update_data:
        _validate_catalog_reference(
            db, Genre, update_data["genre_id"], current_id=book.genre_id
        )

    if "language_id" in update_data:
        _validate_catalog_reference(
            db, Language, update_data["language_id"], current_id=book.language_id
        )

    if "total_copies" in update_data or "available_copies" in update_data:

        active_borrows = _active_borrow_count(db, book_id)
        new_total = update_data.get("total_copies", book.total_copies)

        if new_total < active_borrows:
            raise BookValidationError(
                "Cannot reduce total copies below the number of "
                f"currently borrowed copies ({active_borrows})."
            )

        max_available = new_total - active_borrows

        if "available_copies" in update_data:
            new_available = update_data["available_copies"]

            if new_available < 0 or new_available > max_available:
                raise BookValidationError(
                    f"Available copies must be between 0 and {max_available} "
                    f"({active_borrows} currently borrowed)."
                )
        else:
            # total_copies changed but available_copies wasn't specified
            # in this request - keep the invariant intact automatically
            # rather than leaving a stale value.
            update_data["available_copies"] = max_available

    for key, value in update_data.items():
        setattr(book, key, value)

    db.commit()
    db.refresh(book)

    return book


def delete_book(
    db: Session,
    book_id: int
):
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return False

    # A hard delete is only safe when nothing references this book at
    # all - borrow_records/reservations have no ON DELETE CASCADE, so an
    # unconditional delete here would either corrupt referential
    # integrity or simply fail; either way, historical data must be
    # preserved via archive_book instead once any history exists.
    has_history = (
        db.query(Borrow).filter(Borrow.book_id == book_id).first() is not None
        or db.query(Reservation).filter(Reservation.book_id == book_id).first() is not None
    )

    if has_history:
        raise BookValidationError(
            "This book has borrow or reservation history and cannot be "
            "permanently deleted. Archive it instead to remove it from "
            "the active catalogue while preserving that history."
        )

    old_pdf_storage_name = book.pdf_storage_name

    db.delete(book)
    db.commit()

    pdf_service.delete_pdf_file(old_pdf_storage_name)

    return True


def archive_book(db: Session, book_id: int):
    """Remove a book from the active catalogue without deleting it or
    anything that references it: existing borrows keep their due dates
    and status, existing fines/reviews/reading progress are untouched,
    and only WAITING/APPROVED reservations are cancelled (there's no
    point queuing for a book that can never become available again).
    Every affected user is notified. Runs as one transaction - either
    everything below is committed together, or (on an exception before
    commit) none of it is.
    """
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return None

    active_borrows = (
        db.query(Borrow)
        .options(joinedload(Borrow.user))
        .filter(
            Borrow.book_id == book_id,
            Borrow.status.in_([BorrowStatus.BORROWED, BorrowStatus.OVERDUE]),
        )
        .all()
    )

    active_reservations = (
        db.query(Reservation)
        .options(joinedload(Reservation.user))
        .filter(
            Reservation.book_id == book_id,
            Reservation.status.in_([ReservationStatus.WAITING, ReservationStatus.APPROVED]),
        )
        .all()
    )

    book.is_active = False

    for borrow in active_borrows:
        notify_user(
            db,
            borrow.user,
            "Book Archived",
            f"The book '{book.title}' has been removed from the active "
            "library catalogue. Please return your borrowed copy "
            "according to the existing return process."
        )

    for reservation in active_reservations:
        reservation.status = ReservationStatus.CANCELLED

        notify_user(
            db,
            reservation.user,
            "Reservation Cancelled",
            f"'{book.title}' is no longer available in the library, so "
            "your reservation has been cancelled."
        )

    db.commit()
    db.refresh(book)

    return {
        "book": book,
        "borrowers_notified": len(active_borrows),
        "reservations_cancelled": len(active_reservations),
    }


def unarchive_book(db: Session, book_id: int):
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return None

    book.is_active = True

    db.commit()
    db.refresh(book)

    return book


def set_book_cover(
    db: Session,
    book_id: int,
    cover_path: str
):
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return None

    book.cover_image = cover_path

    db.commit()
    db.refresh(book)

    return book


async def attach_pdf_to_book(
    db: Session,
    book_id: int,
    file
):
    """Validate and save an uploaded PDF, then point the book at it.

    The new file is written to disk and the DB row is committed before
    the old file (if any) is removed, so a failure partway through never
    leaves the book pointing at a missing file.

    Reading progress is only reset when the new file's content hash
    genuinely differs from what was stored - re-uploading the exact same
    PDF (same hash) leaves every reader's saved page untouched.
    """
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return None

    content, page_count = await pdf_service.validate_and_read(file)
    new_hash = pdf_service.compute_content_hash(content)

    # A prior hash of None means there's nothing meaningful to compare
    # against (first-ever upload, or a book that predates this field) -
    # nothing to reset either way.
    is_new_version = book.ebook_content_hash is not None and book.ebook_content_hash != new_hash

    storage_name = pdf_service.generate_storage_name(book_id)
    pdf_service.save_pdf_file(storage_name, content)

    old_storage_name = book.pdf_storage_name

    book.pdf_filename = pdf_service.sanitize_display_filename(file.filename)
    book.pdf_storage_name = storage_name
    book.pdf_size = len(content)
    book.pdf_mime_type = "application/pdf"
    book.pdf_uploaded_at = datetime.now(timezone.utc)
    book.ebook_total_pages = page_count
    book.ebook_content_hash = new_hash
    book.is_ebook = True

    if is_new_version:
        reading_service.reset_progress_for_new_pdf(db, book)

    db.commit()
    db.refresh(book)

    if old_storage_name and old_storage_name != storage_name:
        pdf_service.delete_pdf_file(old_storage_name)

    return book


def remove_pdf_from_book(
    db: Session,
    book_id: int
):
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return None

    old_storage_name = book.pdf_storage_name

    if old_storage_name is None:
        return book

    book.pdf_filename = None
    book.pdf_storage_name = None
    book.pdf_size = None
    book.pdf_mime_type = None
    book.pdf_uploaded_at = None
    book.ebook_content_hash = None
    # A book with legacy plain-text e-book content (if any) stays
    # readable; otherwise it's no longer an e-book once its only PDF is
    # removed. ebook_total_pages is left as-is - it only ever mattered
    # for the file/content that's now gone, and is overwritten again the
    # next time a PDF is attached.
    book.is_ebook = bool(book.ebook_content)

    # Only worth alarming readers if the book is genuinely unreadable now
    # (no legacy text fallback) - not just because the PDF specifically
    # was swapped out for a still-present plain-text version.
    if not book.is_ebook:
        reading_service.notify_ebook_removed(db, book)

    db.commit()
    db.refresh(book)

    pdf_service.delete_pdf_file(old_storage_name)

    return book


def get_recommended_books(
    db: Session,
    book_id: int,
    limit: int = 6
):
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book or not book.genre_id:
        return []

    return (
        db.query(Book)
        .filter(
            Book.genre_id == book.genre_id,
            Book.id != book_id
        )
        .order_by(Book.available_copies.desc(), Book.id.desc())
        .limit(limit)
        .all()
    )


REQUIRED_IMPORT_FIELDS = ("title", "author", "isbn", "total_copies", "available_copies")


def _resolve_or_create_catalog_id(db: Session, model, name: str | None) -> int | None:
    """CSV import still supplies genre/language as plain text - look up
    the matching catalog row case-insensitively, or create one (active)
    if this is a name the catalog hasn't seen before, rather than
    silently dropping it or rejecting the whole row.
    """
    if not name or not name.strip():
        return None

    normalized = " ".join(name.split())

    existing = (
        db.query(model)
        .filter(func.lower(model.name) == normalized.lower())
        .first()
    )

    if existing:
        return existing.id

    created = catalog_service.create_item(db, model, normalized)
    return created.id


def bulk_import_books(
    db: Session,
    rows: list[dict]
):
    created = 0
    skipped = []
    errors = []

    for index, row in enumerate(rows, start=2):  # header is row 1

        isbn = (row.get("isbn") or "").strip()

        missing = [
            field for field in REQUIRED_IMPORT_FIELDS
            if not (row.get(field) or "").strip()
        ]

        if missing:
            errors.append(
                f"Row {index}: missing required field(s) {', '.join(missing)}"
            )
            continue

        existing = db.query(Book).filter(Book.isbn == isbn).first()

        if existing:
            skipped.append(f"Row {index}: ISBN '{isbn}' already exists")
            continue

        try:
            book_data = BookCreate(
                title=row["title"].strip(),
                author=row["author"].strip(),
                isbn=isbn,
                publisher=(row.get("publisher") or "").strip() or None,
                genre_id=_resolve_or_create_catalog_id(db, Genre, row.get("genre")),
                language_id=_resolve_or_create_catalog_id(db, Language, row.get("language")),
                description=(row.get("description") or "").strip() or None,
                shelf_location=(row.get("shelf_location") or "").strip() or None,
                published_year=int(row["published_year"]) if (row.get("published_year") or "").strip() else None,
                total_copies=int(row["total_copies"]),
                available_copies=int(row["available_copies"]),
                cover_image=(row.get("cover_image") or "").strip() or None,
            )
        except (ValueError, TypeError) as e:
            errors.append(f"Row {index}: {e}")
            continue

        create_book(db, book_data)
        created += 1

    return {
        "created": created,
        "skipped": skipped,
        "errors": errors,
    }





