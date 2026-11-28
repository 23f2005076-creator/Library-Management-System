import math
from datetime import datetime, timezone

from sqlalchemy.orm import Session, joinedload

from app.models.contact_message import ContactMessage
from app.models.user import User
from app.models.enums import UserRole
from app.services.notification_service import notify_user


class ContactAccessError(Exception):
    """A message exists but doesn't belong to the requesting user."""


def create_message(db: Session, sender: User, data) -> ContactMessage:
    message = ContactMessage(
        sender_id=sender.id,
        subject=data.subject,
        category=data.category,
        message=data.message,
    )

    db.add(message)
    db.commit()
    db.refresh(message)

    # Every admin should hear about a new message, same as any other
    # in-app notification (reuses notify_user rather than a separate
    # broadcast mechanism) - clicking it routes to Admin -> Messages
    # (see frontend/src/utils/notificationMeta.js).
    admins = db.query(User).filter(User.role == UserRole.ADMIN).all()

    category_label = data.category.value.replace("_", " ")

    for admin in admins:
        notify_user(
            db,
            admin,
            "New Contact Message",
            f"{sender.full_name} sent a new {category_label}: '{data.subject}'",
        )

    return message


def get_my_messages(db: Session, sender_id: int):
    return (
        db.query(ContactMessage)
        .options(joinedload(ContactMessage.sender))
        .filter(ContactMessage.sender_id == sender_id)
        .order_by(ContactMessage.created_at.desc())
        .all()
    )


def get_unread_count(db: Session) -> int:
    return (
        db.query(ContactMessage)
        .filter(ContactMessage.is_read.is_(False))
        .count()
    )


def get_all_messages(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    unread_only: bool = False,
):
    query = db.query(ContactMessage).options(joinedload(ContactMessage.sender))

    if unread_only:
        query = query.filter(ContactMessage.is_read.is_(False))

    query = query.order_by(ContactMessage.created_at.desc())

    total = query.order_by(None).count()
    unread = get_unread_count(db)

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
        "unread": unread,
        "page": page,
        "page_size": page_size,
        "pages": max(math.ceil(total / page_size), 1),
    }


def get_message_for_admin(db: Session, message_id: int) -> ContactMessage | None:
    """Fetching a message as admin marks it read - matches the read
    modal spec (opening it persists is_read=True, read_at=now)."""

    message = (
        db.query(ContactMessage)
        .options(joinedload(ContactMessage.sender))
        .filter(ContactMessage.id == message_id)
        .first()
    )

    if not message:
        return None

    if not message.is_read:
        message.is_read = True
        message.read_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(message)

    return message


def get_my_message(db: Session, message_id: int, sender_id: int) -> ContactMessage:
    message = (
        db.query(ContactMessage)
        .options(joinedload(ContactMessage.sender))
        .filter(ContactMessage.id == message_id)
        .first()
    )

    if not message:
        raise ValueError("Message not found")

    if message.sender_id != sender_id:
        raise ContactAccessError("You are not allowed to access this message")

    return message


def mark_unread(db: Session, message_id: int) -> ContactMessage | None:
    message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()

    if not message:
        return None

    message.is_read = False
    message.read_at = None

    db.commit()
    db.refresh(message)

    return message


def delete_message(db: Session, message_id: int) -> bool:
    message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()

    if not message:
        return False

    db.delete(message)
    db.commit()

    return True
