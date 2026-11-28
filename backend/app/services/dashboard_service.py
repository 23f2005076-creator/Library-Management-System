import csv
import io
from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.book import Book
from app.models.genre import Genre
from app.models.user import User
from app.models.borrow import Borrow
from app.models.reservation import Reservation
from app.models.fine import Fine
from app.models.enums import BorrowStatus
from app.models.enums import ReservationStatus
from app.models.enums import UserRole
from itertools import chain

from sqlalchemy.orm import joinedload

def get_public_stats(db: Session):

    total_books = db.query(Book).count()

    total_members = db.query(User).filter(
        User.role == UserRole.MEMBER
    ).count()

    borrowed_books = db.query(Borrow).filter(
        Borrow.status == BorrowStatus.BORROWED
    ).count()

    available = db.query(func.coalesce(func.sum(Book.available_copies), 0)).scalar()

    categories = db.query(Genre).filter(Genre.is_active.is_(True)).count()

    return {
        "books": total_books,
        "members": total_members,
        "borrowed": borrowed_books,
        "available": available,
        "categories": categories
    }


def get_librarian_stats(db: Session):

    total_books = db.query(Book).count()

    total_members = (
        db.query(User)
        .filter(User.role == UserRole.MEMBER)
        .count()
    )

    borrowed_books = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.BORROWED)
        .count()
    )

    available_books = db.query(func.coalesce(func.sum(Book.available_copies), 0)).scalar()

    pending_reservations = (
        db.query(Reservation)
        .filter(
            Reservation.status == ReservationStatus.WAITING
        )
        .count()
    )

    overdue_books = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.OVERDUE)
        .count()
    )

    lost_books = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.LOST)
        .count()
    )

    damaged_books = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.DAMAGED)
        .count()
    )


    recent_borrows = (
        db.query(Borrow)
        .options(
            joinedload(Borrow.user),
            joinedload(Borrow.book)
        )
        .order_by(Borrow.borrow_date.desc())
        .limit(20)
        .all()
    )

    activities = []

    for borrow in recent_borrows:

        if borrow.status == BorrowStatus.BORROWED:

            activities.append({
                "type": "borrow",
                "message": f"{borrow.user.full_name} borrowed {borrow.book.title}",
                "date": borrow.borrow_date
            })

        elif borrow.status == BorrowStatus.RETURNED:

            activities.append({
                "type": "return",
                "message": f"{borrow.user.full_name} returned {borrow.book.title}",
                "date": borrow.return_date
            })

        elif borrow.status == BorrowStatus.LOST:

            activities.append({
                "type": "lost",
                "message": f"{borrow.user.full_name} reported {borrow.book.title} lost",
                "date": borrow.return_date
            })

        elif borrow.status == BorrowStatus.DAMAGED:

            activities.append({
                "type": "damaged",
                "message": f"{borrow.user.full_name} reported {borrow.book.title} damaged",
                "date": borrow.return_date
            })

    recent_reservations = (
        db.query(Reservation)
        .options(
            joinedload(Reservation.user),
            joinedload(Reservation.book)
        )
        .order_by(
            Reservation.reservation_date.desc()
        )
        .limit(20)
        .all()
    )

    for reservation in recent_reservations:

        activities.append({
            "type": "reservation",
            "message": f"{reservation.user.full_name} reserved {reservation.book.title}",
            "date": reservation.reservation_date
        })

    activities = sorted(
        activities,
        key=lambda x: x["date"],
        reverse=True
    )[:20]

    activities = [
        {
            "type": a["type"],
            "message": a["message"]
        }
        for a in activities
    ]



    return {
        "books": total_books,
        "members": total_members,
        "borrowed": borrowed_books,
        "available": available_books,
        "pending_reservations": pending_reservations,
        "overdue_books": overdue_books,
        "lost_books": lost_books,
        "damaged_books": damaged_books,
        "recent_activity": activities
    }


def get_member_activity(
    db: Session,
    user_id: int
):

    activities = []

    borrows = (
        db.query(Borrow)
        .options(joinedload(Borrow.book))
        .filter(
            Borrow.user_id == user_id,
            # A pending/rejected request never actually became a
            # borrow - see get_admin_activity for the same exclusion.
            Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]),
        )
        .all()
    )

    for borrow in borrows:

        activities.append({

            "type": "borrow",

            "message": f"Borrowed '{borrow.book.title}'",

            "date": borrow.borrow_date

        })

        if borrow.return_date:

            activities.append({

                "type": "return",

                "message": f"Returned '{borrow.book.title}'",

                "date": borrow.return_date

            })

    reservations = (
        db.query(Reservation)
        .options(joinedload(Reservation.book))
        .filter(Reservation.user_id == user_id)
        .all()
    )

    for reservation in reservations:

        activities.append({

            "type": "reservation",

            "message": f"Reserved '{reservation.book.title}'",

            "date": reservation.reservation_date

        })

    activities.sort(
        key=lambda x: x["date"],
        reverse=True
    )

    return activities[:10]


def get_admin_stats(db: Session):

    total_books = db.query(Book).count()

    total_members = (
        db.query(User)
        .filter(User.role == UserRole.MEMBER)
        .count()
    )

    total_librarians = (
        db.query(User)
        .filter(User.role == UserRole.LIBRARIAN)
        .count()
    )

    borrowed = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.BORROWED)
        .count()
    )

    lost_books = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.LOST)
        .count()
    )

    damaged_books = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.DAMAGED)
        .count()
    )

    return {

        "books": total_books,
        "members": total_members,
        "librarians": total_librarians,
        "borrowed": borrowed,
        "lost_books": lost_books,
        "damaged_books": damaged_books

    }

def get_admin_activity(db: Session, limit: int = 20):
    """The 'limit' most recent cross-source activity items.

    Each source is queried with its own ORDER BY + LIMIT at the database
    level rather than pulling entire tables into Python and sorting
    there - the previous version loaded every borrow, reservation, book,
    and user row unconditionally, which only gets slower as the library
    grows. Fetching each source's most-recent `limit` rows and merging
    is enough to guarantee the true overall top `limit` is included.
    """

    activities = []

    recent_borrows = (
        db.query(Borrow)
        .options(
            joinedload(Borrow.user),
            joinedload(Borrow.book)
        )
        # A PENDING_APPROVAL/REJECTED row is only a request - it never
        # actually became a borrow, so it doesn't belong in a "X
        # borrowed Y" activity feed (see borrow_service.request_borrow_book).
        .filter(Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]))
        .order_by(Borrow.borrow_date.desc())
        .limit(limit)
        .all()
    )

    for borrow in recent_borrows:

        activities.append({

            "type": "borrow",

            "message": f"{borrow.user.full_name} borrowed '{borrow.book.title}'",

            "date": borrow.borrow_date

        })

    recent_returns = (
        db.query(Borrow)
        .options(
            joinedload(Borrow.user),
            joinedload(Borrow.book)
        )
        .filter(Borrow.return_date.isnot(None))
        .order_by(Borrow.return_date.desc())
        .limit(limit)
        .all()
    )

    for borrow in recent_returns:

        activities.append({

            "type": "return",

            "message": f"{borrow.user.full_name} returned '{borrow.book.title}'",

            "date": borrow.return_date

        })

    reservations = (
        db.query(Reservation)
        .options(
            joinedload(Reservation.user),
            joinedload(Reservation.book)
        )
        .order_by(Reservation.reservation_date.desc())
        .limit(limit)
        .all()
    )

    for reservation in reservations:

        activities.append({

            "type": "reservation",

            "message": f"{reservation.user.full_name} reserved '{reservation.book.title}'",

            "date": reservation.reservation_date

        })

    books = (
        db.query(Book)
        .order_by(Book.created_at.desc())
        .limit(limit)
        .all()
    )

    for book in books:

        activities.append({

            "type": "book",

            "message": f"Book '{book.title}' added",

            "date": book.created_at

        })


    users = (
        db.query(User)
        .order_by(User.created_at.desc())
        .limit(limit)
        .all()
    )

    for user in users:

        activities.append({

            "type": "user",

            "message": f"New {user.role.lower()} '{user.full_name}' registered",

            "date": user.created_at

        })



    activities.sort(
        key=lambda x: x["date"],
        reverse=True
    )

    return activities[:limit]


def export_books_csv(db: Session) -> str:

    buffer = io.StringIO()
    writer = csv.writer(buffer)

    writer.writerow([
        "id", "title", "author", "isbn", "genre", "language",
        "publisher", "published_year", "total_copies", "available_copies"
    ])

    books = (
        db.query(Book)
        .options(joinedload(Book.genre), joinedload(Book.language))
        .order_by(Book.id)
        .all()
    )

    for book in books:
        writer.writerow([
            book.id, book.title, book.author, book.isbn,
            book.genre.name if book.genre else "",
            book.language.name if book.language else "",
            book.publisher, book.published_year,
            book.total_copies, book.available_copies
        ])

    return buffer.getvalue()


def export_borrows_csv(db: Session) -> str:

    buffer = io.StringIO()
    writer = csv.writer(buffer)

    writer.writerow([
        "id", "member", "book", "borrow_date", "due_date",
        "return_date", "status"
    ])

    borrows = (
        db.query(Borrow)
        .options(joinedload(Borrow.user), joinedload(Borrow.book))
        .order_by(Borrow.borrow_date.desc())
        .all()
    )

    for borrow in borrows:
        writer.writerow([
            borrow.id,
            borrow.user.full_name,
            borrow.book.title,
            borrow.borrow_date,
            borrow.due_date,
            borrow.return_date or "",
            borrow.status.value,
        ])

    return buffer.getvalue()


def export_fines_csv(db: Session) -> str:

    buffer = io.StringIO()
    writer = csv.writer(buffer)

    writer.writerow([
        "id", "member", "book", "amount", "paid",
        "payment_date", "created_at"
    ])

    fines = (
        db.query(Fine)
        .options(
            joinedload(Fine.borrow).joinedload(Borrow.user),
            joinedload(Fine.borrow).joinedload(Borrow.book),
        )
        .order_by(Fine.created_at.desc())
        .all()
    )

    for fine in fines:
        writer.writerow([
            fine.id,
            fine.borrow.user.full_name,
            fine.borrow.book.title,
            fine.amount,
            fine.paid,
            fine.payment_date or "",
            fine.created_at,
        ])

    return buffer.getvalue()


# ---- Analytics ------------------------------------------------------------
# All timestamps in this app are stored and compared in UTC (see
# borrow_service/reservation_service, which always use
# datetime.now(timezone.utc)) - these helpers follow the same convention
# rather than introducing a second, inconsistent notion of "today".


def _day_bounds(days: int, end: datetime | None = None) -> datetime:
    """UTC midnight `days` calendar days before `end` (default: now)."""
    end = end or datetime.now(timezone.utc)
    today = end.replace(hour=0, minute=0, second=0, microsecond=0)
    return today - timedelta(days=days - 1)


def _daily_borrow_return_trend(db: Session, days: int) -> list[dict]:
    start = _day_bounds(days)

    borrowed_rows = (
        db.query(
            func.date_trunc("day", Borrow.borrow_date).label("day"),
            func.count(Borrow.id),
        )
        .filter(Borrow.borrow_date >= start)
        .group_by("day")
        .all()
    )

    returned_rows = (
        db.query(
            func.date_trunc("day", Borrow.return_date).label("day"),
            func.count(Borrow.id),
        )
        .filter(Borrow.return_date.isnot(None), Borrow.return_date >= start)
        .group_by("day")
        .all()
    )

    borrowed_by_day = {row[0].date(): row[1] for row in borrowed_rows}
    returned_by_day = {row[0].date(): row[1] for row in returned_rows}

    trend = []
    for i in range(days):
        day = (start + timedelta(days=i)).date()
        trend.append({
            "date": day.isoformat(),
            "borrowed": borrowed_by_day.get(day, 0),
            "returned": returned_by_day.get(day, 0),
        })

    return trend


def _daily_reservation_trend(db: Session, days: int) -> list[dict]:
    start = _day_bounds(days)

    rows = (
        db.query(
            func.date_trunc("day", Reservation.reservation_date).label("day"),
            func.count(Reservation.id),
        )
        .filter(Reservation.reservation_date >= start)
        .group_by("day")
        .all()
    )

    counts = {row[0].date(): row[1] for row in rows}

    return [
        {
            "date": (start + timedelta(days=i)).date().isoformat(),
            "count": counts.get((start + timedelta(days=i)).date(), 0),
        }
        for i in range(days)
    ]


def _inventory_breakdown(db: Session) -> dict:
    total_copies = db.query(func.coalesce(func.sum(Book.total_copies), 0)).scalar()
    available_copies = db.query(func.coalesce(func.sum(Book.available_copies), 0)).scalar()
    borrowed_copies = max(total_copies - available_copies, 0)

    # Copies permanently removed from circulation via mark_lost/mark_damaged
    # (which already decrement total_copies) - shown as its own bucket
    # rather than folded into "borrowed", since they're no longer part of
    # the active lending pool at all.
    lost_or_damaged = (
        db.query(Borrow)
        .filter(Borrow.status.in_([BorrowStatus.LOST, BorrowStatus.DAMAGED]))
        .count()
    )

    return {
        "available_copies": int(available_copies),
        "borrowed_copies": int(borrowed_copies),
        "lost_or_damaged_copies": lost_or_damaged,
    }


def _top_genres(db: Session, limit: int = 6) -> dict:
    borrowed_rows = (
        db.query(Genre.name, func.count(Borrow.id))
        .join(Book, Book.genre_id == Genre.id)
        .join(Borrow, Borrow.book_id == Book.id)
        .filter(Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]))
        .group_by(Genre.name)
        .order_by(func.count(Borrow.id).desc())
        .limit(limit)
        .all()
    )

    if borrowed_rows:
        return {
            "basis": "borrowed",
            "items": [{"genre": g, "count": c} for g, c in borrowed_rows],
        }

    # No borrow history yet (new library) - fall back to inventory counts
    # per genre so the chart still shows something real rather than empty.
    inventory_rows = (
        db.query(Genre.name, func.count(Book.id))
        .join(Book, Book.genre_id == Genre.id)
        .group_by(Genre.name)
        .order_by(func.count(Book.id).desc())
        .limit(limit)
        .all()
    )

    return {
        "basis": "inventory",
        "items": [{"genre": g, "count": c} for g, c in inventory_rows],
    }


def _top_books(db: Session, limit: int = 5) -> list[dict]:
    rows = (
        db.query(Book.id, Book.title, func.count(Borrow.id).label("cnt"))
        .join(Borrow, Borrow.book_id == Book.id)
        .filter(Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]))
        .group_by(Book.id, Book.title)
        .order_by(func.count(Borrow.id).desc())
        .limit(limit)
        .all()
    )

    return [
        {"book_id": book_id, "title": title, "borrow_count": count}
        for book_id, title, count in rows
    ]


def _active_members(db: Session, limit: int = 5) -> list[dict]:
    rows = (
        db.query(User.full_name, func.count(Borrow.id).label("cnt"))
        .join(Borrow, Borrow.user_id == User.id)
        .filter(
            User.role == UserRole.MEMBER,
            Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]),
        )
        .group_by(User.id, User.full_name)
        .order_by(func.count(Borrow.id).desc())
        .limit(limit)
        .all()
    )

    return [
        {"full_name": full_name, "borrow_count": count}
        for full_name, count in rows
    ]


def _reservation_breakdown(db: Session) -> dict:
    rows = (
        db.query(Reservation.status, func.count(Reservation.id))
        .group_by(Reservation.status)
        .all()
    )

    counts = {status.value: 0 for status in ReservationStatus}

    for status, count in rows:
        counts[status.value] = count

    return counts


def _fine_overview(db: Session) -> dict:
    outstanding = (
        db.query(func.coalesce(func.sum(Fine.amount), 0.0))
        .filter(Fine.paid.is_(False))
        .scalar()
    )

    collected = (
        db.query(func.coalesce(func.sum(Fine.amount), 0.0))
        .filter(Fine.paid.is_(True))
        .scalar()
    )

    members_with_outstanding = (
        db.query(func.count(func.distinct(Borrow.user_id)))
        .join(Fine, Fine.borrow_id == Borrow.id)
        .filter(Fine.paid.is_(False))
        .scalar()
    )

    return {
        "outstanding": float(outstanding),
        "collected": float(collected),
        "members_with_outstanding": members_with_outstanding,
    }


def _overdue_items(db: Session, limit: int = 10) -> list[dict]:
    now = datetime.now(timezone.utc)

    rows = (
        db.query(Borrow)
        .options(joinedload(Borrow.user), joinedload(Borrow.book))
        .filter(Borrow.status == BorrowStatus.OVERDUE)
        .order_by(Borrow.due_date.asc())
        .limit(limit)
        .all()
    )

    return [
        {
            "book_title": borrow.book.title,
            "member_name": borrow.user.full_name,
            "days_late": (now - borrow.due_date).days,
        }
        for borrow in rows
    ]


def _circulation_breakdown(db: Session) -> dict:
    """Request-workflow visibility for Admin (see BorrowStatus's module
    docstring in app/models/enums.py for the full state machine) -
    pending/approved/rejected counts split by physical vs e-book, plus
    how many loans are actually active right now. Read-only reporting;
    Admin gets no approve/reject controls here, those stay Librarian-only.
    """
    rows = (
        db.query(Borrow.status, Borrow.borrow_type, func.count(Borrow.id))
        .filter(
            Borrow.status.in_([
                BorrowStatus.PENDING_APPROVAL,
                BorrowStatus.APPROVED,
                BorrowStatus.REJECTED,
                BorrowStatus.CANCELLED,
                BorrowStatus.BORROWED,
                BorrowStatus.OVERDUE,
            ])
        )
        .group_by(Borrow.status, Borrow.borrow_type)
        .all()
    )

    counts = {(status.value, btype.value): count for status, btype, count in rows}

    def total(status: BorrowStatus) -> int:
        return counts.get((status.value, "physical"), 0) + counts.get((status.value, "ebook"), 0)

    return {
        "pending_requests": {
            "physical": counts.get((BorrowStatus.PENDING_APPROVAL.value, "physical"), 0),
            "ebook": counts.get((BorrowStatus.PENDING_APPROVAL.value, "ebook"), 0),
            "total": total(BorrowStatus.PENDING_APPROVAL),
        },
        "awaiting_collection": counts.get((BorrowStatus.APPROVED.value, "physical"), 0),
        "active_borrows": {
            "physical": (
                counts.get((BorrowStatus.BORROWED.value, "physical"), 0)
                + counts.get((BorrowStatus.OVERDUE.value, "physical"), 0)
            ),
            "ebook": (
                counts.get((BorrowStatus.BORROWED.value, "ebook"), 0)
                + counts.get((BorrowStatus.OVERDUE.value, "ebook"), 0)
            ),
        },
        "rejected_total": total(BorrowStatus.REJECTED),
        "cancelled_total": total(BorrowStatus.CANCELLED),
    }


def get_admin_analytics(db: Session, trend_days: int = 7) -> dict:
    trend_days = trend_days if trend_days in (7, 30, 180) else 7

    overdue_count = (
        db.query(Borrow)
        .filter(Borrow.status == BorrowStatus.OVERDUE)
        .count()
    )

    return {
        "borrowing_trend": _daily_borrow_return_trend(db, trend_days),
        "inventory": _inventory_breakdown(db),
        "top_genres": _top_genres(db),
        "top_books": _top_books(db),
        "active_members": _active_members(db),
        "circulation": _circulation_breakdown(db),
        "reservations": {
            "breakdown": _reservation_breakdown(db),
            "trend": _daily_reservation_trend(db, 30),
        },
        "fines": _fine_overview(db),
        "overdue": {
            "count": overdue_count,
            "items": _overdue_items(db),
        },
    }


def get_librarian_analytics(db: Session, trend_days: int = 7) -> dict:
    trend_days = trend_days if trend_days in (7, 30) else 7
    today_start = _day_bounds(1)

    # A PENDING_APPROVAL/REJECTED row is a request, not an actual loan -
    # "borrowed today" must only count books that actually left the
    # library (see borrow_service.request_borrow_book/approve_borrow_request).
    borrowed_today = (
        db.query(Borrow)
        .filter(
            Borrow.borrow_date >= today_start,
            Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]),
        )
        .count()
    )

    returned_today = (
        db.query(Borrow)
        .filter(Borrow.return_date.isnot(None), Borrow.return_date >= today_start)
        .count()
    )

    new_reservations_today = (
        db.query(Reservation)
        .filter(Reservation.reservation_date >= today_start)
        .count()
    )

    overdue_count = (
        db.query(Borrow).filter(Borrow.status == BorrowStatus.OVERDUE).count()
    )

    pending_reservations_count = (
        db.query(Reservation)
        .filter(Reservation.status == ReservationStatus.WAITING)
        .count()
    )

    out_of_stock_count = (
        db.query(Book).filter(Book.available_copies == 0).count()
    )

    return {
        "today": {
            "borrowed": borrowed_today,
            "returned": returned_today,
            "new_reservations": new_reservations_today,
            "overdue": overdue_count,
        },
        "borrow_return_trend": _daily_borrow_return_trend(db, trend_days),
        "inventory": _inventory_breakdown(db),
        "attention": {
            "overdue_count": overdue_count,
            "pending_reservations_count": pending_reservations_count,
            "out_of_stock_count": out_of_stock_count,
        },
    }


def _month_starts(end: datetime, months: int) -> list[datetime]:
    year, month = end.year, end.month
    starts = []

    for _ in range(months):
        starts.append(datetime(year, month, 1, tzinfo=timezone.utc))
        month -= 1
        if month == 0:
            month = 12
            year -= 1

    return list(reversed(starts))


def _monthly_borrow_counts(db: Session, user_id: int, months: int = 6) -> list[dict]:
    month_starts = _month_starts(datetime.now(timezone.utc), months)

    rows = (
        db.query(
            func.date_trunc("month", Borrow.borrow_date).label("m"),
            func.count(Borrow.id),
        )
        .filter(
            Borrow.user_id == user_id,
            Borrow.borrow_date >= month_starts[0],
            Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]),
        )
        .group_by("m")
        .all()
    )

    counts = {row[0].date(): row[1] for row in rows}

    return [
        {"month": ms.strftime("%b %Y"), "count": counts.get(ms.date(), 0)}
        for ms in month_starts
    ]


def get_member_analytics(db: Session, user: User) -> dict:
    # Reuses reading_service.get_my_books, which already applies the same
    # ebook-access rules used everywhere else in the reader - a lapsed
    # borrow's leftover progress row is correctly excluded here too.
    from app.services.reading_service import get_my_books

    my_books = get_my_books(db, user)

    currently_reading = []
    completed_count = 0

    for item in my_books:
        progress = item["reading_progress"]

        if not item["can_read_ebook"] or not progress:
            continue

        if progress["status"] == "in_progress":
            currently_reading.append({
                "book_id": item["book"].id,
                "title": item["book"].title,
                "current_page": progress["current_page"],
                "total_pages": progress["total_pages"],
                "progress_percentage": progress["progress_percentage"],
            })
        elif progress["status"] == "completed":
            completed_count += 1

    currently_reading.sort(key=lambda b: b["progress_percentage"], reverse=True)

    total_progress_percentage = (
        round(
            sum(b["progress_percentage"] for b in currently_reading)
            / len(currently_reading),
            1,
        )
        if currently_reading
        else 0.0
    )

    books_read = (
        db.query(Borrow)
        .filter(Borrow.user_id == user.id, Borrow.status == BorrowStatus.RETURNED)
        .count()
    )

    now = datetime.now(timezone.utc)

    current_borrows = (
        db.query(Borrow)
        .options(joinedload(Borrow.book))
        .filter(
            Borrow.user_id == user.id,
            Borrow.status.in_([BorrowStatus.BORROWED, BorrowStatus.OVERDUE]),
        )
        .order_by(Borrow.due_date.asc())
        .all()
    )

    due_items = [
        {
            "book_id": borrow.book.id,
            "title": borrow.book.title,
            "due_date": borrow.due_date,
            "days_until_due": (borrow.due_date - now).days,
            "is_overdue": borrow.status == BorrowStatus.OVERDUE,
        }
        for borrow in current_borrows
    ]

    return {
        "summary": {
            "books_read": books_read,
            "currently_reading_count": len(currently_reading),
            "completed_ebooks": completed_count,
            "total_progress_percentage": total_progress_percentage,
        },
        "currently_reading": currently_reading,
        "continue_reading": currently_reading[0] if currently_reading else None,
        "due_items": due_items,
        "borrowing_activity": _monthly_borrow_counts(db, user.id),
    }


def get_reports_overview(db: Session) -> dict:
    """A handful of headline numbers for the top of the Reports page -
    deliberately separate from get_admin_analytics (which powers the
    full Admin Dashboard) so visiting Reports doesn't pay for the whole
    analytics query set just to show four counters.
    """
    total_books = db.query(Book).count()

    # Excludes PENDING_APPROVAL/REJECTED - a request that was never
    # approved never actually happened as a borrow.
    total_borrows = (
        db.query(Borrow)
        .filter(Borrow.status.notin_([BorrowStatus.PENDING_APPROVAL, BorrowStatus.REJECTED, BorrowStatus.CANCELLED]))
        .count()
    )

    active_members = (
        db.query(func.count(func.distinct(Borrow.user_id)))
        .join(User, User.id == Borrow.user_id)
        .filter(User.role == UserRole.MEMBER)
        .scalar()
    )

    outstanding_fines = (
        db.query(func.coalesce(func.sum(Fine.amount), 0.0))
        .filter(Fine.paid.is_(False))
        .scalar()
    )

    return {
        "total_books": total_books,
        "total_borrows": total_borrows,
        "active_members": active_members,
        "outstanding_fines": float(outstanding_fines),
    }
