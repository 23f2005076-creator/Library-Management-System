from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.user import User
from app.core.email import send_email


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str
):

    notification = Notification(

        user_id=user_id,

        title=title,

        message=message

    )

    db.add(notification)

    db.commit()

    db.refresh(notification)

    return notification


def notify_user(
    db: Session,
    user: User,
    title: str,
    message: str
):
    """Create an in-app notification and email the user about it.

    Prefer this over create_notification when a User object is already
    available, so the notification also reaches the user outside the app.
    """

    notification = create_notification(
        db,
        user.id,
        title,
        message
    )

    send_email(
        user.email,
        title,
        message
    )

    return notification


def get_user_notifications(
    db: Session,
    user_id: int
):

    return (

        db.query(Notification)

        .filter(

            Notification.user_id == user_id

        )

        .order_by(

            Notification.created_at.desc()

        )

        .all()

    )


class NotificationAccessError(Exception):
    """A notification exists but doesn't belong to the requesting user."""


def mark_notification_read(
    db: Session,
    notification_id: int,
    user_id: int
):

    notification = (

        db.query(Notification)

        .filter(

            Notification.id == notification_id

        )

        .first()

    )

    if not notification:

        raise ValueError("Notification not found")

    if notification.user_id != user_id:

        raise NotificationAccessError(
            "You are not allowed to access this notification"
        )

    notification.is_read = True

    db.commit()

    db.refresh(notification)

    return notification


def mark_all_notifications_read(
    db: Session,
    user_id: int
):

    (
        db.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )
        .update({"is_read": True})
    )

    db.commit()

    return get_user_notifications(db, user_id)