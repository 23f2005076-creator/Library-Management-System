from datetime import datetime, timezone
from math import ceil

from sqlalchemy.orm import Session, joinedload
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.models.book import Book
from app.models.borrow import Borrow
from app.models.reading_progress import ReadingProgress
from app.models.user import User
from app.models.enums import BorrowStatus, BorrowType
from app.core.business_rules import is_book_free
from app.services import pdf_service
from app.services.pdf_service import PdfValidationError
from app.services.notification_service import notify_user


class ReadingAccessError(Exception):
    """Carries the HTTP status code a reading endpoint should return.

    Lets the service layer distinguish 404 (book/e-book missing) from 403
    (no access) and 400 (invalid input), which a single ValueError cannot.
    """

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


def _active_borrow_for(db: Session, user_id: int, book_id: int) -> Borrow | None:
    # borrow_type=EBOOK specifically - a member who chose to borrow the
    # *physical* copy of a book that also has an e-book edition doesn't
    # automatically get digital access too; they'd need their own
    # separate e-book request/approval (see borrow_service.py's module
    # docstring - a book can offer both, and each grants only what it
    # says on the tin).
    return (
        db.query(Borrow)
        .filter(
            Borrow.user_id == user_id,
            Borrow.book_id == book_id,
            Borrow.borrow_type == BorrowType.EBOOK,
            Borrow.status.in_([BorrowStatus.BORROWED, BorrowStatus.OVERDUE]),
        )
        .first()
    )


def _has_ebook_access(book: Book, active_borrow: Borrow | None) -> bool:
    """Single rule for whether a user may read a book's e-book content.

    A Free book (see business_rules.is_book_free) never requires a
    borrow. Otherwise the user must currently hold an active *e-book*
    loan (status BORROWED or OVERDUE, borrow_type EBOOK) - once
    returned, lost, or marked damaged, e-book access ends along with
    the loan.
    """
    if not book.is_ebook:
        return False

    if is_book_free(book.is_premium):
        return True

    return active_borrow is not None


def user_has_ebook_access(db: Session, user: User, book: Book) -> bool:
    return _has_ebook_access(book, _active_borrow_for(db, user.id, book.id))


def _get_book_or_404(db: Session, book_id: int) -> Book:
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        raise ReadingAccessError(404, "Book not found")

    return book


def _require_ebook_access(db: Session, user: User, book: Book) -> None:
    if not book.is_ebook:
        raise ReadingAccessError(404, "This book has no e-book version")

    if not user_has_ebook_access(db, user, book):
        raise ReadingAccessError(
            403,
            "You do not have access to this book's e-book content"
        )

    if not book.ebook_total_pages or book.ebook_total_pages < 1:
        raise ReadingAccessError(404, "This e-book has no readable content yet")


def paginate_content(content: str, total_pages: int) -> list[str]:
    """Split raw e-book text into a stable, deterministic set of pages.

    The same (content, total_pages) pair always yields the same page N,
    so page numbers stay meaningful across requests without needing to
    store pre-split pages separately.
    """
    total_pages = max(total_pages, 1)
    words = content.split()

    if not words:
        return ["" for _ in range(total_pages)]

    per_page = max(1, ceil(len(words) / total_pages))
    pages = [
        " ".join(words[i * per_page:(i + 1) * per_page])
        for i in range(total_pages)
    ]

    while len(pages) < total_pages:
        pages.append("")

    return pages[:total_pages]


def _progress_summary(progress: ReadingProgress | None, total_pages: int) -> dict:
    if progress is None:
        return {
            "current_page": 1,
            "total_pages": total_pages,
            "progress_percentage": 0.0,
            "status": "not_started",
            "last_read_at": None,
        }

    current_page = (
        min(progress.current_page, total_pages) if total_pages else progress.current_page
    )
    percentage = round((current_page / total_pages) * 100, 1) if total_pages else 0.0
    status = "completed" if total_pages and current_page >= total_pages else "in_progress"

    return {
        "current_page": current_page,
        "total_pages": total_pages,
        "progress_percentage": percentage,
        "status": status,
        "last_read_at": progress.last_read_at,
    }


def get_progress_view(db: Session, user: User, book_id: int) -> dict:
    book = _get_book_or_404(db, book_id)
    _require_ebook_access(db, user, book)

    progress = (
        db.query(ReadingProgress)
        .filter(
            ReadingProgress.user_id == user.id,
            ReadingProgress.book_id == book.id,
        )
        .first()
    )

    summary = _progress_summary(progress, book.ebook_total_pages or 0)
    summary["book_id"] = book.id

    return summary


def update_progress(
    db: Session,
    user: User,
    book_id: int,
    current_page: int
) -> dict:
    book = _get_book_or_404(db, book_id)
    _require_ebook_access(db, user, book)

    total_pages = book.ebook_total_pages

    if current_page < 1 or current_page > total_pages:
        raise ReadingAccessError(
            400,
            f"Page must be between 1 and {total_pages}"
        )

    # Progress represents the furthest page ever reached, not just the
    # most recently viewed one - jumping or navigating backward to
    # re-read earlier pages must never un-complete a book or make
    # progress appear to regress (see Reader.jsx, which relies on this
    # backend guarantee rather than tracking a "furthest page" itself).
    existing = (
        db.query(ReadingProgress)
        .filter(
            ReadingProgress.user_id == user.id,
            ReadingProgress.book_id == book.id,
        )
        .first()
    )

    final_page = max(current_page, existing.current_page) if existing else current_page
    percentage = round((final_page / total_pages) * 100, 1)
    now = datetime.now(timezone.utc)

    # Upsert via INSERT ... ON CONFLICT so two concurrent saves (e.g. the
    # same book open in two tabs) race safely at the database level
    # instead of racing on a Python-level "select then insert/update".
    stmt = pg_insert(ReadingProgress).values(
        user_id=user.id,
        book_id=book.id,
        current_page=final_page,
        total_pages=total_pages,
        progress_percentage=percentage,
        last_read_at=now,
    ).on_conflict_do_update(
        index_elements=["user_id", "book_id"],
        set_={
            "current_page": final_page,
            "total_pages": total_pages,
            "progress_percentage": percentage,
            "last_read_at": now,
        },
    )

    db.execute(stmt)
    db.commit()

    progress = (
        db.query(ReadingProgress)
        .filter(
            ReadingProgress.user_id == user.id,
            ReadingProgress.book_id == book.id,
        )
        .first()
    )

    summary = _progress_summary(progress, total_pages)
    summary["book_id"] = book.id

    return summary


def get_ebook_page(
    db: Session,
    user: User,
    book_id: int,
    page_number: int
) -> dict:
    book = _get_book_or_404(db, book_id)
    _require_ebook_access(db, user, book)

    total_pages = book.ebook_total_pages

    if page_number < 1 or page_number > total_pages:
        raise ReadingAccessError(
            400,
            f"Page must be between 1 and {total_pages}"
        )

    if book.pdf_storage_name:
        # A real PDF is attached - extract that page's text server-side.
        # The raw PDF file itself never leaves the server, so this reuses
        # the exact same reader/response shape as the plain-text path
        # below without any frontend changes and without ever exposing a
        # downloadable file URL.
        try:
            content = pdf_service.extract_page_text(book.pdf_storage_name, page_number)
        except PdfValidationError as e:
            raise ReadingAccessError(404, str(e))
    else:
        pages = paginate_content(book.ebook_content or "", total_pages)
        content = pages[page_number - 1]

    return {
        "book_id": book.id,
        "title": book.title,
        "page_number": page_number,
        "total_pages": total_pages,
        "content": content,
    }


def get_outline(db: Session, user: User, book_id: int) -> list[dict]:
    """Table-of-contents entries from the PDF's own bookmarks, if any.

    Only real PDFs can carry an outline - legacy plain-text e-books have
    none, and an empty list here means the reader should fall back to
    plain page navigation rather than inventing chapters.
    """
    book = _get_book_or_404(db, book_id)
    _require_ebook_access(db, user, book)

    if not book.pdf_storage_name:
        return []

    return pdf_service.extract_outline(book.pdf_storage_name)


def get_my_books(db: Session, user: User) -> list[dict]:
    """All books the user has legitimate access to: everything from their
    borrow history, plus any public e-book they've started reading
    without ever needing to borrow it.
    """

    borrows = (
        db.query(Borrow)
        .options(joinedload(Borrow.book))
        .filter(
            Borrow.user_id == user.id,
            # A request that's still pending, was rejected, or was an
            # approved-but-never-collected pickup that got cancelled
            # never actually gave the member the book - none of those
            # belong in "My Books" (see get_borrow_history, which still
            # shows every status including these, for tracking request
            # status end to end).
            Borrow.status.notin_([
                BorrowStatus.PENDING_APPROVAL,
                BorrowStatus.REJECTED,
                BorrowStatus.CANCELLED,
            ]),
        )
        .order_by(Borrow.borrow_date.desc())
        .all()
    )

    progress_rows = (
        db.query(ReadingProgress)
        .options(joinedload(ReadingProgress.book))
        .filter(ReadingProgress.user_id == user.id)
        .all()
    )
    progress_by_book = {p.book_id: p for p in progress_rows}

    items = []
    seen_book_ids = set()

    for borrow in borrows:
        book = borrow.book

        if book.id in seen_book_ids:
            # Borrows are ordered newest-first; the first one we see per
            # book is the most recent loan, which is what should govern
            # ebook access/status for that book in this list.
            continue

        seen_book_ids.add(book.id)

        progress = progress_by_book.get(book.id)

        items.append({
            "book": book,
            "borrow_id": borrow.id,
            "borrow_status": borrow.status.value,
            "borrow_date": borrow.borrow_date,
            "due_date": borrow.due_date,
            "return_date": borrow.return_date,
            "can_read_ebook": _has_ebook_access(book, borrow if (
                borrow.borrow_type == BorrowType.EBOOK
                and borrow.status in (BorrowStatus.BORROWED, BorrowStatus.OVERDUE)
            ) else None),
            "reading_progress": (
                _progress_summary(progress, book.ebook_total_pages or 0)
                if book.is_ebook else None
            ),
            "_activity": progress.last_read_at if progress else borrow.borrow_date,
        })

    for progress in progress_rows:
        book = progress.book

        if book.id in seen_book_ids or not is_book_free(book.is_premium):
            continue

        seen_book_ids.add(book.id)

        items.append({
            "book": book,
            "borrow_id": None,
            "borrow_status": None,
            "borrow_date": None,
            "due_date": None,
            "return_date": None,
            "can_read_ebook": True,
            "reading_progress": _progress_summary(progress, book.ebook_total_pages or 0),
            "_activity": progress.last_read_at,
        })

    items.sort(
        key=lambda item: item["_activity"] or datetime.min.replace(tzinfo=timezone.utc),
        reverse=True,
    )

    for item in items:
        item.pop("_activity", None)

    return items


def reset_progress_for_new_pdf(db: Session, book: Book) -> int:
    """Wipe every saved reading position on this book and let those
    readers know why.

    Called only when a PDF replacement's content hash genuinely differs
    from what was stored before (see book_service.attach_pdf_to_book) -
    never for a re-upload of the identical file. Deleting the row (rather
    than zeroing its page) is deliberate: it's the same "not started"
    representation get_progress_view already uses for a book nobody has
    opened yet, so this doesn't invent a new state.
    """
    affected = (
        db.query(ReadingProgress)
        .options(joinedload(ReadingProgress.user))
        .filter(ReadingProgress.book_id == book.id)
        .all()
    )

    affected_users = [progress.user for progress in affected]

    for progress in affected:
        db.delete(progress)

    for user in affected_users:
        notify_user(
            db,
            user,
            "E-book Updated",
            f"The e-book version of '{book.title}' has been updated. "
            "Your previous reading progress was reset because the new "
            "file has different content."
        )

    return len(affected_users)


def notify_ebook_removed(db: Session, book: Book) -> int:
    """Let anyone with a saved reading position know the e-book itself
    is gone. Progress rows are deliberately left in place (in case the
    same content is reattached later) - only the notification fires here.
    """
    affected_users = [
        progress.user
        for progress in (
            db.query(ReadingProgress)
            .options(joinedload(ReadingProgress.user))
            .filter(ReadingProgress.book_id == book.id)
            .all()
        )
    ]

    for user in affected_users:
        notify_user(
            db,
            user,
            "E-book Removed",
            f"The e-book version of '{book.title}' is no longer "
            "available. Your reading progress has been kept in case it's "
            "added back."
        )

    return len(affected_users)
