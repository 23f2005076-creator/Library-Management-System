"""Circulation - see app/models/enums.py:BorrowStatus for the full state
machine docstring. Summary:

    PENDING_APPROVAL --(librarian approves)--> APPROVED --(librarian
        confirms collection, physical only)--> BORROWED --(return/lost/
        damaged)--> RETURNED / LOST / DAMAGED
    PENDING_APPROVAL --(librarian rejects)--> REJECTED
    APPROVED --(librarian cancels, physical only)--> CANCELLED

E-book approval skips APPROVED entirely and goes straight to BORROWED
(granting read access) - there's no physical hand-off to wait for.

A staff-issued walk-in checkout (borrow_book) also goes straight to
BORROWED, skipping the whole request/approval dance, since the staff
member handing the book over in person *is* the approval + collection
step. This is the one path members can never reach directly (see
api.v1.borrow.borrow, which blocks it at the router for non-staff).
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_

from app.models.fine import Fine
from app.models.book import Book
from app.models.borrow import Borrow
from app.models.user import User
from app.models.enums import BorrowStatus, BorrowType, ReservationStatus, UserRole
from app.models.settings import Settings
from app.models.reservation import Reservation
from app.services.notification_service import notify_user


ACTIVE_OR_PENDING_STATUSES = [
    BorrowStatus.PENDING_APPROVAL,
    BorrowStatus.APPROVED,
    BorrowStatus.BORROWED,
    BorrowStatus.OVERDUE,
]


def _active_borrow_request_count(db: Session, user_id: int) -> int:
    """Counts toward the member's borrow limit: books already out, plus
    anything still awaiting approval/collection - otherwise a member
    could submit unlimited pending requests and blow past the limit the
    moment they're all approved.
    """
    return (
        db.query(Borrow)
        .filter(
            Borrow.user_id == user_id,
            Borrow.status.in_(ACTIVE_OR_PENDING_STATUSES),
        )
        .count()
    )


def _get_settings(db: Session):
    settings = db.query(Settings).first()
    max_books = settings.max_books if settings else 5
    max_borrow_days = settings.max_borrow_days if settings else 14
    return max_books, max_borrow_days


def _priority_reservation(db: Session, book_id: int) -> Reservation | None:
    """Whoever's reservation is currently earmarked (see
    process_next_reservation) for the next copy of this book - everyone
    else must wait rather than take it. Physical books only.
    """
    return (
        db.query(Reservation)
        .filter(
            Reservation.book_id == book_id,
            Reservation.status == ReservationStatus.APPROVED
        )
        .order_by(Reservation.reservation_date.asc())
        .first()
    )


def borrow_book(
    db: Session,
    user_id: int,
    book_id: int,
    borrow_type: BorrowType
):
    """Staff-issued walk-in checkout - the one path that skips the
    request/approval workflow entirely (the librarian handing the book
    over, or granting e-book access, in person *is* the approval).
    Reachable only by staff - see api.v1.borrow.borrow, which blocks any
    other caller before this is ever invoked. Shared by both the "Issue
    Books" page's manual-issue form and the "Manage Books" page's
    per-book Issue Book modal, so issuing behaves identically everywhere.
    """
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise ValueError("User not found")

    if not user.is_active:
        raise ValueError("This member's account has been deactivated")

    book = db.query(Book).filter(Book.id == book_id).with_for_update().first()

    if not book:
        raise ValueError("Book not found")

    if not book.is_active:
        raise ValueError("This book is no longer available in the library")

    if borrow_type == BorrowType.EBOOK and not book.is_ebook:
        raise ValueError("This book has no e-book edition available")

    is_physical = borrow_type == BorrowType.PHYSICAL

    if is_physical and book.available_copies <= 0:
        raise ValueError("Book not available")

    existing_borrow = (
        db.query(Borrow)
        .filter(
            Borrow.user_id == user_id,
            Borrow.book_id == book_id,
            Borrow.status.in_(ACTIVE_OR_PENDING_STATUSES),
        )
        .first()
    )

    if existing_borrow:
        raise ValueError("This member already has a pending or active borrow for this book")

    priority_reservation = _priority_reservation(db, book_id) if is_physical else None

    if priority_reservation and priority_reservation.user_id != user_id:
        raise ValueError(
            "This book is reserved for another member. "
            "Please wait until their reservation is fulfilled or cancelled."
        )

    max_books, max_borrow_days = _get_settings(db)

    if _active_borrow_request_count(db, user_id) >= max_books:
        raise ValueError(
            f"Borrow limit reached. Members can borrow up to {max_books} books at a time."
        )

    borrow = Borrow(
        user_id=user.id,
        book_id=book.id,
        due_date=datetime.now(timezone.utc) + timedelta(days=max_borrow_days),
        status=BorrowStatus.BORROWED,
        borrow_type=borrow_type,
    )

    db.add(borrow)

    if is_physical:
        book.available_copies -= 1

        if priority_reservation and priority_reservation.user_id == user_id:
            priority_reservation.status = ReservationStatus.CANCELLED

    db.commit()
    db.refresh(borrow)

    notify_user(
        db,
        user,
        "Book Borrowed",
        f"You borrowed '{book.title}' ({borrow_type.value}). It is due on "
        f"{borrow.due_date.strftime('%Y-%m-%d')}."
    )

    return borrow


def request_borrow_book(
    db: Session,
    user_id: int,
    book_id: int,
    borrow_type: BorrowType
):
    """Member-initiated request - physical AND e-book both require
    librarian approval now (see approve_borrow_request/
    reject_borrow_request). Nothing is granted here: no copy touched,
    no e-book access, status is just PENDING_APPROVAL.
    """
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise ValueError("User not found")

    book = db.query(Book).filter(Book.id == book_id).with_for_update().first()

    if not book:
        raise ValueError("Book not found")

    if not book.is_active:
        raise ValueError("This book is no longer available in the library")

    if borrow_type == BorrowType.EBOOK and not book.is_ebook:
        raise ValueError("This book has no e-book edition available")

    is_physical = borrow_type == BorrowType.PHYSICAL

    if is_physical and book.available_copies <= 0:
        raise ValueError(
            "No copies are currently available. Reserve this book instead "
            "to join the waiting list."
        )

    # Fail fast if the one available copy is already earmarked for
    # someone else's fulfilled reservation, rather than letting the
    # request sit until a librarian discovers the conflict at approval.
    if is_physical:
        priority_reservation = _priority_reservation(db, book_id)

        if priority_reservation and priority_reservation.user_id != user_id:
            raise ValueError(
                "This book is reserved for another member. "
                "Please wait until their reservation is fulfilled or cancelled."
            )

    duplicate = (
        db.query(Borrow)
        .filter(
            Borrow.user_id == user_id,
            Borrow.book_id == book_id,
            Borrow.status.in_(ACTIVE_OR_PENDING_STATUSES),
        )
        .first()
    )

    if duplicate:
        raise ValueError(
            "You already have a pending or active borrow for this book."
        )

    max_books, _ = _get_settings(db)

    if _active_borrow_request_count(db, user_id) >= max_books:
        raise ValueError(
            f"Borrow limit reached. Members can borrow up to {max_books} books at a time."
        )

    request = Borrow(
        user_id=user.id,
        book_id=book.id,
        status=BorrowStatus.PENDING_APPROVAL,
        borrow_type=borrow_type,
        due_date=None,
    )

    db.add(request)
    db.commit()
    db.refresh(request)

    notify_user(
        db,
        user,
        "Borrow Request Submitted",
        f"Your request to borrow '{book.title}' ({borrow_type.value}) has "
        "been sent to the library and is awaiting approval."
    )

    for librarian in db.query(User).filter(User.role == UserRole.LIBRARIAN).all():
        notify_user(
            db,
            librarian,
            "New Borrow Request",
            f"{user.full_name} requested to borrow '{book.title}' ({borrow_type.value})."
        )

    return request


def approve_borrow_request(
    db: Session,
    borrow_id: int
):
    """Physical: -> APPROVED (awaiting collection) - due date set, copy
    committed, but the member doesn't have it in hand yet.
    E-book: -> BORROWED directly - approval *is* the grant, there's no
    collection step.
    """
    # No joinedload here - Postgres rejects FOR UPDATE combined with a
    # LEFT OUTER JOIN. .book/.user below lazy-load normally instead.
    request = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not request:
        raise ValueError("Borrow request not found")

    if request.status != BorrowStatus.PENDING_APPROVAL:
        raise ValueError("This request has already been processed.")

    user = db.query(User).filter(User.id == request.user_id).first()

    if not user.is_active:
        raise ValueError("This member's account has been deactivated")

    book = db.query(Book).filter(Book.id == request.book_id).with_for_update().first()

    if not book.is_active:
        raise ValueError("This book is no longer available in the library")

    is_physical = request.borrow_type == BorrowType.PHYSICAL

    if is_physical and book.available_copies <= 0:
        raise ValueError(
            "No copies are currently available to approve this request."
        )

    if request.borrow_type == BorrowType.EBOOK and not book.is_ebook:
        raise ValueError("This book no longer has an e-book edition available")

    priority_reservation = _priority_reservation(db, book.id) if is_physical else None

    if priority_reservation and priority_reservation.user_id != request.user_id:
        raise ValueError(
            "This book is reserved for another member. "
            "Please wait until their reservation is fulfilled or cancelled."
        )

    max_books, max_borrow_days = _get_settings(db)

    # Re-checked, not just at request time: the member's own borrow
    # count may have changed since they submitted the request.
    other_active = (
        db.query(Borrow)
        .filter(
            Borrow.user_id == request.user_id,
            Borrow.id != request.id,
            Borrow.status.in_(ACTIVE_OR_PENDING_STATUSES),
        )
        .count()
    )

    if other_active >= max_books:
        raise ValueError(
            "This member has reached their borrow limit and cannot be "
            "approved right now."
        )

    request.due_date = datetime.now(timezone.utc) + timedelta(days=max_borrow_days)

    if is_physical:
        request.status = BorrowStatus.APPROVED
        book.available_copies -= 1

        if priority_reservation and priority_reservation.user_id == request.user_id:
            priority_reservation.status = ReservationStatus.CANCELLED

        notification = (
            f"Your request to borrow '{book.title}' has been approved. "
            "Please collect the physical book from the library."
        )
    else:
        request.status = BorrowStatus.BORROWED

        notification = (
            f"Your e-book request for '{book.title}' has been approved. "
            "You can now start reading."
        )

    db.commit()
    db.refresh(request)

    notify_user(db, user, "Borrow Request Approved", notification)

    return request


def reject_borrow_request(
    db: Session,
    borrow_id: int
):
    request = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not request:
        raise ValueError("Borrow request not found")

    if request.status != BorrowStatus.PENDING_APPROVAL:
        raise ValueError("This request has already been processed.")

    request.status = BorrowStatus.REJECTED

    db.commit()
    db.refresh(request)

    notify_user(
        db,
        request.user,
        "Borrow Request Rejected",
        f"Your request to borrow '{request.book.title}' was rejected."
    )

    return request


def confirm_collection(
    db: Session,
    borrow_id: int
):
    """The librarian hands over an already-APPROVED physical book -
    finalizes the loan (-> BORROWED). No inventory/date change: both
    were already committed at approval time.
    """
    request = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not request:
        raise ValueError("Borrow request not found")

    if request.status != BorrowStatus.APPROVED:
        raise ValueError("Only an approved, awaiting-collection request can be marked collected.")

    if request.borrow_type != BorrowType.PHYSICAL:
        raise ValueError("Only physical books have a collection step.")

    request.status = BorrowStatus.BORROWED

    db.commit()
    db.refresh(request)

    return request


def cancel_approved_borrow(
    db: Session,
    borrow_id: int
):
    """The member never came to collect an APPROVED physical book - free
    the copy back up (-> CANCELLED) and let the reservation queue (if
    any) claim it.
    """
    request = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not request:
        raise ValueError("Borrow request not found")

    if request.status != BorrowStatus.APPROVED:
        raise ValueError("Only an approved, awaiting-collection request can be cancelled.")

    book = db.query(Book).filter(Book.id == request.book_id).with_for_update().first()

    request.status = BorrowStatus.CANCELLED
    book.available_copies = min(book.available_copies + 1, book.total_copies)

    db.commit()
    db.refresh(request)

    notify_user(
        db,
        request.user,
        "Borrow Request Cancelled",
        f"Your approved request for '{book.title}' was cancelled since it "
        "was never collected. Please submit a new request if you still want it."
    )

    process_next_reservation(db, book.id)

    return request


def request_return(
    db: Session,
    borrow_id: int,
    current_user: User
):
    """Kept for API completeness (a member flagging "I'd like to return
    this" is still a valid, harmless signal a librarian can see on the
    Return Books page), but the member-facing UI no longer surfaces
    this as the primary action - see return_book, which is the actual
    return path and is librarian-only for physical books regardless of
    whether this was ever called.
    """
    borrow = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not borrow:
        raise ValueError("Borrow record not found")

    if borrow.user_id != current_user.id:
        raise ValueError("You are not allowed to act on this borrow record")

    if borrow.borrow_type == BorrowType.EBOOK:
        raise ValueError(
            "E-books are returned immediately and don't need a request."
        )

    if borrow.status not in (BorrowStatus.BORROWED, BorrowStatus.OVERDUE):
        raise ValueError("Only currently borrowed books can be returned.")

    if borrow.return_requested:
        raise ValueError("A return request for this book is already pending.")

    borrow.return_requested = True

    db.commit()
    db.refresh(borrow)

    notify_user(
        db,
        borrow.user,
        "Return Request Submitted",
        f"Your request to return '{borrow.book.title}' has been sent to "
        "the library."
    )

    for librarian in db.query(User).filter(User.role == UserRole.LIBRARIAN).all():
        notify_user(
            db,
            librarian,
            "New Return Request",
            f"{borrow.user.full_name} requested to return '{borrow.book.title}'."
        )

    return borrow


def cancel_return_request(
    db: Session,
    borrow_id: int
):
    borrow = (
        db.query(Borrow)
        .options(joinedload(Borrow.book), joinedload(Borrow.user))
        .filter(Borrow.id == borrow_id)
        .first()
    )

    if not borrow:
        raise ValueError("Borrow record not found")

    if not borrow.return_requested:
        raise ValueError("This borrow has no pending return request.")

    borrow.return_requested = False

    db.commit()
    db.refresh(borrow)

    notify_user(
        db,
        borrow.user,
        "Return Request Declined",
        f"Your return request for '{borrow.book.title}' was declined. "
        "The book remains borrowed."
    )

    return borrow


def _assert_owner_or_staff(borrow: Borrow, current_user: User | None):

    if current_user is None:
        return

    is_owner = borrow.user_id == current_user.id
    is_staff = current_user.role in (
        UserRole.LIBRARIAN,
        UserRole.ADMIN
    )

    if not is_owner and not is_staff:
        raise ValueError(
            "You are not allowed to act on this borrow record"
        )


def return_book(
    db: Session,
    borrow_id: int,
    current_user: User | None = None
):
    """Physical: librarian/admin only, full stop - a member can never
    return their own physical loan, whether or not they flagged
    request_return first (see the module docstring on request_return).
    E-book: the owner can return it directly, same as staff.
    """
    # No joinedload here - Postgres rejects FOR UPDATE combined with a
    # LEFT OUTER JOIN. borrow.book below lazy-loads normally instead.
    borrow = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not borrow:
        raise ValueError("Borrow record not found")

    _assert_owner_or_staff(borrow, current_user)

    if current_user is not None:
        is_staff = current_user.role in (UserRole.LIBRARIAN, UserRole.ADMIN)
        is_owner = borrow.user_id == current_user.id

        if is_owner and not is_staff and borrow.borrow_type != BorrowType.EBOOK:
            raise ValueError(
                "Physical books can only be returned at the library. "
                "Please bring it to a librarian."
            )

    if borrow.status == BorrowStatus.RETURNED:
        raise ValueError("Book already returned")

    if borrow.status not in (BorrowStatus.BORROWED, BorrowStatus.OVERDUE):
        raise ValueError("Only an active borrow can be returned.")

    borrow.status = BorrowStatus.RETURNED
    borrow.return_date = datetime.now(timezone.utc)
    borrow.return_requested = False

    is_physical = borrow.borrow_type == BorrowType.PHYSICAL

    book = (
        db.query(Book)
        .filter(Book.id == borrow.book_id)
        .with_for_update()
        .first()
    )

    if is_physical:
        book.available_copies = min(book.available_copies + 1, book.total_copies)

    today = datetime.now(timezone.utc)

    if today > borrow.due_date:

        late_days = (today - borrow.due_date).days

        existing_fine = (
            db.query(Fine)
            .filter(Fine.borrow_id == borrow.id)
            .first()
        )

        if not existing_fine:

            settings = db.query(Settings).first()
            fine_per_day = settings.fine_per_day if settings else 10

            fine = Fine(
                borrow_id=borrow.id,
                amount=late_days * fine_per_day,
                paid=False
            )

            db.add(fine)

            notify_user(

                db,

                borrow.user,

                "Fine Generated",

                f"A fine of ₹{fine.amount} has been added."

            )

    db.commit()
    db.refresh(borrow)

    notify_user(

        db,

        borrow.user,

        "Book Returned",

        f"You returned '{book.title}'."

    )

    if is_physical:
        process_next_reservation(db, book.id)

    return borrow


def _mark_unreturnable(
    db: Session,
    borrow_id: int,
    current_user: User | None,
    status: BorrowStatus,
    notification_title: str,
    notification_verb: str
):
    # No joinedload here - Postgres rejects FOR UPDATE combined with a
    # LEFT OUTER JOIN (see return_book for the same fix). .book/.user
    # below lazy-load normally within this session instead.
    borrow = (
        db.query(Borrow)
        .filter(Borrow.id == borrow_id)
        .with_for_update()
        .first()
    )

    if not borrow:
        raise ValueError("Borrow record not found")

    _assert_owner_or_staff(borrow, current_user)

    if borrow.status != BorrowStatus.BORROWED and borrow.status != BorrowStatus.OVERDUE:
        raise ValueError(
            "Only currently borrowed or overdue books can be marked "
            f"{notification_verb}."
        )

    if borrow.borrow_type == BorrowType.EBOOK:
        raise ValueError(
            f"E-books have no physical form and cannot be marked {notification_verb}."
        )

    borrow.status = status
    borrow.return_date = datetime.now(timezone.utc)
    borrow.return_requested = False

    book = borrow.book
    is_physical = borrow.borrow_type == BorrowType.PHYSICAL

    if is_physical:
        book.total_copies = max(book.total_copies - 1, 0)

    existing_fine = (
        db.query(Fine)
        .filter(Fine.borrow_id == borrow.id)
        .first()
    )

    if not existing_fine:

        settings = db.query(Settings).first()
        fine_amount = (
            book.replacement_cost
            or (settings.lost_book_fine_default if settings else 500)
        )

        fine = Fine(
            borrow_id=borrow.id,
            amount=fine_amount,
            paid=False
        )
        db.add(fine)

    db.commit()
    db.refresh(borrow)

    fine_note = (
        f" A fine of ₹{existing_fine.amount} was already on your account."
        if existing_fine
        else f" A fine of ₹{fine_amount} has been added to your account."
    )

    notify_user(
        db,
        borrow.user,
        notification_title,
        f"'{book.title}' was marked {notification_verb}.{fine_note}"
    )

    return borrow


def mark_lost(
    db: Session,
    borrow_id: int,
    current_user: User | None = None
):
    return _mark_unreturnable(
        db,
        borrow_id,
        current_user,
        BorrowStatus.LOST,
        "Book Reported Lost",
        "lost"
    )


def mark_damaged(
    db: Session,
    borrow_id: int,
    current_user: User | None = None
):
    return _mark_unreturnable(
        db,
        borrow_id,
        current_user,
        BorrowStatus.DAMAGED,
        "Book Reported Damaged",
        "damaged"
    )


def process_next_reservation(db: Session, book_id: int):
    """The single reusable place availability-changing events (physical
    return, an APPROVED-but-uncollected request being cancelled, ...)
    go to hand a freed-up copy to whoever's been waiting longest. Never
    requires librarian action - see the module docstring.

    Finds the oldest WAITING reservation, marks it APPROVED (which
    earns it priority over regular borrow requests/staff issues until
    it's claimed or cancelled - see _priority_reservation), and
    notifies that member. Everyone else already behind them in the
    queue simply stays WAITING, in the same order.

    Only ever called for physical books (see return_book/
    cancel_approved_borrow) - e-books have unlimited simultaneous
    access in this app (borrow_book/request_borrow_book never check
    available_copies for them) and reservation_service.reserve_book
    already refuses to let anyone reserve one in the first place, so
    there's never a WAITING e-book reservation to find here.
    """
    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        return None

    next_reservation = (
        db.query(Reservation)
        .filter(
            Reservation.book_id == book_id,
            Reservation.status == ReservationStatus.WAITING
        )
        # Creation timestamp first, id as a deterministic tie-breaker
        # for two reservations landing in the same instant.
        .order_by(Reservation.reservation_date.asc(), Reservation.id.asc())
        .first()
    )

    if not next_reservation:
        return None

    next_reservation.status = ReservationStatus.APPROVED
    db.commit()
    db.refresh(next_reservation)

    notify_user(
        db,
        next_reservation.user,
        "Reserved Book Available",
        f"'{book.title}' is now available for you. Your reservation has "
        "been fulfilled - visit the library to borrow it before your "
        "reservation expires."
    )

    return next_reservation


def get_all_borrows(
    db: Session,
    search: str | None = None,
    page: int = 1,
    page_size: int = 12,
    status: str | None = None,
    return_requested: bool | None = None,
    borrow_type: str | None = None,
):

    query = (
        db.query(Borrow)
        .options(
            joinedload(Borrow.user),
            joinedload(Borrow.book)
        )
    )

    if search:
        query = query.join(User).join(Book).filter(
            or_(
                User.full_name.ilike(f"%{search}%"),
                Book.title.ilike(f"%{search}%"),
                User.membership_id.ilike(f"%{search}%"),
            )
        )

    if status:
        try:
            query = query.filter(Borrow.status == BorrowStatus[status.upper()])
        except KeyError:
            raise ValueError(f"Unknown status '{status}'.")

    if borrow_type:
        try:
            query = query.filter(Borrow.borrow_type == BorrowType[borrow_type.upper()])
        except KeyError:
            raise ValueError(f"Unknown borrow_type '{borrow_type}'.")

    if return_requested is not None:
        query = query.filter(Borrow.return_requested.is_(return_requested))

    query = query.order_by(Borrow.borrow_date.desc())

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

def get_borrow_history(
    db: Session,
    user_id: int
):

    return (
        db.query(Borrow)
        .options(
            joinedload(Borrow.book)
        )
        .filter(Borrow.user_id == user_id)
        .order_by(Borrow.borrow_date.desc())
        .all()
    )

def get_current_borrowed_books(
    db: Session,
    user_id: int
):

    return (
        db.query(Borrow)
        .options(
            joinedload(Borrow.book)
        )
        .filter(
            Borrow.user_id == user_id,
            Borrow.status == BorrowStatus.BORROWED
        )
        .all()
    )

def get_borrow_by_id(
    db: Session,
    borrow_id: int
):

    return (
        db.query(Borrow)
        .options(
            joinedload(Borrow.user),
            joinedload(Borrow.book)
        )
        .filter(Borrow.id == borrow_id)
        .first()
    )


def renew_book(
    db: Session,
    borrow_id: int,
    current_user: User | None = None
):

    borrow = (
        db.query(Borrow)
        .options(joinedload(Borrow.book))
        .filter(Borrow.id == borrow_id)
        .first()
    )

    if not borrow:
        raise ValueError(
            "Borrow record not found."
        )

    _assert_owner_or_staff(borrow, current_user)

    if borrow.return_date:

        raise ValueError(
            "Returned books cannot be renewed."
        )

    if not borrow.book.is_active:

        raise ValueError(
            "This book has been removed from the active catalogue and "
            "can no longer be renewed. Please return it."
        )


    if borrow.due_date < datetime.now(timezone.utc):

        raise ValueError(
            "Overdue books cannot be renewed."
        )


    settings = db.query(Settings).first()

    max_days = settings.max_borrow_days if settings else 14

    max_renewals = settings.max_renewals if settings else 1

    if borrow.renew_count >= max_renewals:

        raise ValueError(
            f"Book can only be renewed {max_renewals} time(s)."
        )


    if borrow.borrow_type == BorrowType.PHYSICAL:

        reservation = db.query(Reservation).filter(

            Reservation.book_id == borrow.book_id,

            Reservation.status == ReservationStatus.WAITING

        ).first()

        if reservation:

            raise ValueError(
                "Book cannot be renewed because another member has reserved it."
            )

    settings = db.query(Settings).first()

    max_days = settings.max_borrow_days if settings else 14

    borrow.due_date += timedelta(days=max_days)

    borrow.renew_count += 1

    db.commit()

    db.refresh(borrow)

    return borrow
