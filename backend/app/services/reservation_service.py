from sqlalchemy.orm import Session
from sqlalchemy.orm import joinedload
from sqlalchemy import or_
from app.models.book import Book
from app.models.user import User
from app.models.borrow import Borrow
from app.models.reservation import Reservation
from app.models.enums import BorrowType, ReservationStatus, UserRole
from app.services.notification_service import notify_user
from app.services.borrow_service import ACTIVE_OR_PENDING_STATUSES


def get_user_reservations(
    db: Session,
    user_id: int
):

    return (
        db.query(Reservation)
        .options(
            joinedload(Reservation.user),
            joinedload(Reservation.book)
        )
        .filter(Reservation.user_id == user_id)
        .all()
    )


def get_reservation_queue(db: Session, book_id: int):
    """The live, ordered waiting list for one book - what the Return
    Books page shows a librarian alongside an active physical loan
    (informational only; nothing here can be manually approved, see
    process_next_reservation for the one place fulfillment happens).
    """
    return (
        db.query(Reservation)
        .options(joinedload(Reservation.user))
        .filter(
            Reservation.book_id == book_id,
            Reservation.status.in_([ReservationStatus.WAITING, ReservationStatus.APPROVED]),
        )
        .order_by(Reservation.reservation_date.asc(), Reservation.id.asc())
        .all()
    )


def get_all_reservations(
    db: Session,
    search: str | None = None,
    page: int = 1,
    page_size: int = 12,
    book_id: int | None = None,
):

    query = (
        db.query(Reservation)
        .options(
            joinedload(Reservation.user),
            joinedload(Reservation.book)
        )
    )

    if book_id is not None:
        query = query.filter(Reservation.book_id == book_id)

    if search:

        query = query.join(User).join(Book).filter(

            or_(

                User.full_name.ilike(f"%{search}%"),

                Book.title.ilike(f"%{search}%"),

            )

        )

    query = query.order_by(Reservation.reservation_date.desc())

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

def reserve_book(
    db: Session,
    user_id: int,
    book_id: int
):

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise ValueError("User not found")

    book = db.query(Book).filter(
        Book.id == book_id
    ).first()

    if not book:
        raise ValueError("Book not found")

    if not book.is_active:
        raise ValueError("This book is no longer available in the library")

    if book.is_ebook:
        raise ValueError(
            "E-books are borrowed immediately and don't need to be reserved."
        )

    if book.available_copies > 0:
        raise ValueError(
            "Book is available. Borrow instead of reserving."
        )

    # Only the physical side matters here - an active/pending *e-book*
    # borrow of this title doesn't stop someone from also wanting the
    # physical copy (see borrow_service.py's module docstring: a book
    # can grant either independently).
    active_or_pending_physical_borrow = (
        db.query(Borrow)
        .filter(
            Borrow.user_id == user_id,
            Borrow.book_id == book_id,
            Borrow.borrow_type == BorrowType.PHYSICAL,
            Borrow.status.in_(ACTIVE_OR_PENDING_STATUSES),
        )
        .first()
    )

    if active_or_pending_physical_borrow:
        raise ValueError(
            "You already have an active or pending physical borrow for this book."
        )

    existing_reservation = (
        db.query(Reservation)
        .filter(
            Reservation.user_id == user_id,
            Reservation.book_id == book_id,
            Reservation.status == ReservationStatus.WAITING
        )
        .first()
    )

    if existing_reservation:
        raise ValueError(
            "You already have a pending reservation for this book."
        )

    reservation = Reservation(
        user_id=user.id,
        book_id=book.id,
        status=ReservationStatus.WAITING
    )

    db.add(reservation)
    db.commit()
    db.refresh(reservation)

    notify_user(

        db,

        user,

        "Reservation Created",

        f"You reserved '{book.title}'."

    )

    return reservation

def cancel_reservation(
    db: Session,
    reservation_id: int,
    current_user: User | None = None
):

    reservation = (
        db.query(Reservation)
        .filter(
            Reservation.id == reservation_id
        )
        .first()
    )

    if not reservation:
        raise ValueError(
            "Reservation not found"
        )

    if current_user is not None:
        is_owner = reservation.user_id == current_user.id
        is_staff = current_user.role in (
            UserRole.LIBRARIAN,
            UserRole.ADMIN
        )

        if not is_owner and not is_staff:
            raise ValueError(
                "You are not allowed to cancel this reservation"
            )

    reservation.status = ReservationStatus.CANCELLED

    db.commit()

    return reservation


def reject_reservation(
    db: Session,
    reservation_id: int
):

    reservation = (
        db.query(Reservation)
        .filter(Reservation.id == reservation_id)
        .first()
    )

    if not reservation:
        raise ValueError("Reservation not found")

    reservation.status = ReservationStatus.REJECTED

    db.commit()
    db.refresh(reservation)

    notify_user(

        db,

        reservation.user,

        "Reservation Rejected",

        f"Your reservation for '{reservation.book.title}' was rejected."

    )

    return reservation

