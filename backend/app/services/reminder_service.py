import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.models.borrow import Borrow
from app.models.enums import BorrowStatus
from app.services.notification_service import notify_user

logger = logging.getLogger("app.reminders")


def run_due_date_reminders(db: Session) -> dict:
    """Send "due soon" reminders and flip overdue borrows to OVERDUE.

    Idempotent: each borrow is reminded at most once (Borrow.reminder_sent),
    and only transitions BORROWED -> OVERDUE once, so it's safe to call
    repeatedly (scheduler tick or manual trigger).
    """

    now = datetime.now(timezone.utc)
    reminder_window_end = now + timedelta(
        days=settings.REMINDER_DAYS_BEFORE_DUE
    )

    due_soon = (
        db.query(Borrow)
        .options(joinedload(Borrow.book), joinedload(Borrow.user))
        .filter(
            Borrow.status == BorrowStatus.BORROWED,
            Borrow.reminder_sent.is_(False),
            Borrow.due_date <= reminder_window_end,
            Borrow.due_date > now,
        )
        .all()
    )

    for borrow in due_soon:
        notify_user(
            db,
            borrow.user,
            "Book Due Soon",
            f"'{borrow.book.title}' is due on "
            f"{borrow.due_date.strftime('%Y-%m-%d')}. Renew it if you need more time."
        )
        borrow.reminder_sent = True

    newly_overdue = (
        db.query(Borrow)
        .options(joinedload(Borrow.book), joinedload(Borrow.user))
        .filter(
            Borrow.status == BorrowStatus.BORROWED,
            Borrow.due_date <= now,
        )
        .all()
    )

    for borrow in newly_overdue:
        borrow.status = BorrowStatus.OVERDUE
        notify_user(
            db,
            borrow.user,
            "Book Overdue",
            f"'{borrow.book.title}' was due on "
            f"{borrow.due_date.strftime('%Y-%m-%d')} and is now overdue. "
            "Return it as soon as possible to avoid further fines."
        )

    db.commit()

    logger.info(
        "Reminder run: %d due-soon reminder(s), %d borrow(s) marked overdue",
        len(due_soon),
        len(newly_overdue),
    )

    return {
        "reminders_sent": len(due_soon),
        "marked_overdue": len(newly_overdue),
    }
