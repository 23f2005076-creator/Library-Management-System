"""Seed borrow/fine/reservation/notification data so dashboards aren't empty.

Idempotent-ish: clears existing Borrow/Fine/Reservation/Notification rows
tied to the seeded member/librarian/admin users before recreating them, so
it can be re-run safely without piling up duplicates. Assumes books have
already been seeded (run seed_books.py first) and the 5 core users exist.
"""

from datetime import datetime, timedelta, timezone

from app.database.database import SessionLocal
from app.models.user import User
from app.models.book import Book
from app.models.borrow import Borrow
from app.models.fine import Fine
from app.models.reservation import Reservation
from app.models.notification import Notification
from app.models.enums import BorrowStatus, ReservationStatus

now = datetime.now(timezone.utc)


def days(n):
    return now + timedelta(days=n)


def main():
    db = SessionLocal()

    emails = [
        "member@library.com",
        "sahayahenithk@gmail.com",
        "sahay@gmail.com",
        "librarian@library.com",
        "admin@library.com",
    ]
    users = {u.email: u for u in db.query(User).filter(User.email.in_(emails)).all()}
    missing = [e for e in emails if e not in users]
    if missing:
        raise SystemExit(f"Missing users, run user setup first: {missing}")

    books = db.query(Book).order_by(Book.id).all()
    if len(books) < 10:
        raise SystemExit("Not enough books seeded — run seed_books.py first")

    member1 = users["member@library.com"]
    member2 = users["sahayahenithk@gmail.com"]
    member3 = users["sahay@gmail.com"]

    # Reset previous seed data for these users (keep books/users intact)
    user_ids = [u.id for u in users.values()]
    old_borrow_ids = [
        b.id for b in db.query(Borrow).filter(Borrow.user_id.in_(user_ids)).all()
    ]
    if old_borrow_ids:
        db.query(Fine).filter(Fine.borrow_id.in_(old_borrow_ids)).delete(
            synchronize_session=False
        )
        db.query(Borrow).filter(Borrow.id.in_(old_borrow_ids)).delete(
            synchronize_session=False
        )
    db.query(Reservation).filter(Reservation.user_id.in_(user_ids)).delete(
        synchronize_session=False
    )
    db.query(Notification).filter(Notification.user_id.in_(user_ids)).delete(
        synchronize_session=False
    )
    # available_copies may have been decremented by a previous seed run
    for b in books:
        b.available_copies = b.total_copies
    db.commit()

    def borrow(user, book, *, borrow_days_ago, due_in_days, return_days_ago=None, status=None):
        b_date = days(-borrow_days_ago)
        due = days(due_in_days)
        ret = days(-return_days_ago) if return_days_ago is not None else None

        if status is None:
            if ret is not None:
                status = BorrowStatus.RETURNED
            elif due < now:
                status = BorrowStatus.OVERDUE
            else:
                status = BorrowStatus.BORROWED

        rec = Borrow(
            user_id=user.id,
            book_id=book.id,
            borrow_date=b_date,
            due_date=due,
            return_date=ret,
            status=status,
        )
        db.add(rec)

        if status in (BorrowStatus.BORROWED, BorrowStatus.OVERDUE):
            book.available_copies = max(0, book.available_copies - 1)

        db.flush()
        return rec

    # --- member@library.com: active borrows, one overdue+fine, some history
    borrow(member1, books[0], borrow_days_ago=5, due_in_days=9)
    borrow(member1, books[1], borrow_days_ago=3, due_in_days=2)
    overdue1 = borrow(member1, books[2], borrow_days_ago=20, due_in_days=-6)
    db.add(Fine(borrow_id=overdue1.id, amount=60.0, paid=False))
    borrow(member1, books[3], borrow_days_ago=30, due_in_days=-16, return_days_ago=14)
    borrow(member1, books[4], borrow_days_ago=45, due_in_days=-31, return_days_ago=28)

    # --- sahayahenithk@gmail.com: mix of active + returned + reservations
    borrow(member2, books[5], borrow_days_ago=2, due_in_days=12)
    borrow(member2, books[6], borrow_days_ago=10, due_in_days=4)
    borrow(member2, books[7], borrow_days_ago=25, due_in_days=-11, return_days_ago=9)
    overdue2 = borrow(member2, books[8], borrow_days_ago=18, due_in_days=-4)
    db.add(Fine(borrow_id=overdue2.id, amount=40.0, paid=False))
    paid_fine_borrow = borrow(member2, books[9], borrow_days_ago=40, due_in_days=-26, return_days_ago=20)
    db.add(Fine(borrow_id=paid_fine_borrow.id, amount=60.0, paid=True, payment_date=days(-19)))

    # --- sahay@gmail.com: lighter activity, mostly returned + one reservation
    borrow(member3, books[10], borrow_days_ago=1, due_in_days=13)
    borrow(member3, books[11], borrow_days_ago=15, due_in_days=-1, return_days_ago=1)
    borrow(member3, books[12], borrow_days_ago=35, due_in_days=-21, return_days_ago=18)

    db.flush()

    # --- Reservations (WAITING/APPROVED) across members for librarian to see pending
    db.add(Reservation(user_id=member1.id, book_id=books[13].id, reservation_date=days(-1), status=ReservationStatus.WAITING))
    db.add(Reservation(user_id=member2.id, book_id=books[14].id, reservation_date=days(-2), status=ReservationStatus.WAITING))
    db.add(Reservation(user_id=member3.id, book_id=books[15].id, reservation_date=days(-3), status=ReservationStatus.APPROVED))
    db.add(Reservation(user_id=member2.id, book_id=books[16].id, reservation_date=days(-5), status=ReservationStatus.CANCELLED))

    # --- Notifications
    db.add(Notification(user_id=member1.id, title="Book overdue", message=f"'{books[2].title}' is overdue. A fine has been applied.", is_read=False, created_at=days(-6)))
    db.add(Notification(user_id=member1.id, title="Reservation placed", message=f"You reserved '{books[13].title}'.", is_read=True, created_at=days(-1)))
    db.add(Notification(user_id=member2.id, title="Fine paid", message=f"Your fine for '{books[9].title}' has been paid.", is_read=True, created_at=days(-19)))
    db.add(Notification(user_id=member2.id, title="Book overdue", message=f"'{books[8].title}' is overdue. A fine has been applied.", is_read=False, created_at=days(-4)))
    db.add(Notification(user_id=member3.id, title="Reservation approved", message=f"Your reservation for '{books[15].title}' was approved.", is_read=False, created_at=days(-3)))
    db.add(Notification(user_id=users["librarian@library.com"].id, title="New reservation", message="A member placed a new reservation.", is_read=False, created_at=days(-1)))
    db.add(Notification(user_id=users["admin@library.com"].id, title="System", message="Weekly report generated.", is_read=True, created_at=days(-2)))

    db.commit()

    print("Seeded dashboard data:")
    print("  borrows:", db.query(Borrow).count())
    print("  fines:", db.query(Fine).count())
    print("  reservations:", db.query(Reservation).count())
    print("  notifications:", db.query(Notification).count())


if __name__ == "__main__":
    main()
