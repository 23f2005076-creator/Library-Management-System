from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies.roles import get_current_member_or_librarian, get_current_admin
from app.models.user import User

from app.schemas.contact import (
    ContactMessageCreate,
    ContactMessageResponse,
    ContactMessageSummary,
    PaginatedContactMessages,
)

from app.services import contact_service

router = APIRouter()


@router.post(
    "/",
    response_model=ContactMessageResponse,
    status_code=201,
)
def create_contact_message(
    data: ContactMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_member_or_librarian),
):
    return contact_service.create_message(db, current_user, data)


@router.get(
    "/mine",
    response_model=list[ContactMessageSummary],
)
def my_contact_messages(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_member_or_librarian),
):
    return contact_service.get_my_messages(db, current_user.id)


@router.get(
    "/unread-count",
)
def contact_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    return {"unread": contact_service.get_unread_count(db)}


@router.get(
    "/",
    response_model=PaginatedContactMessages,
)
def all_contact_messages(
    page: int = 1,
    page_size: int = 20,
    unread_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    return contact_service.get_all_messages(
        db, page=page, page_size=page_size, unread_only=unread_only
    )


@router.get(
    "/{message_id}",
    response_model=ContactMessageResponse,
)
def get_contact_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    message = contact_service.get_message_for_admin(db, message_id)

    if not message:
        raise HTTPException(status_code=404, detail="Message not found")

    return message


@router.post(
    "/{message_id}/mark-unread",
    response_model=ContactMessageResponse,
)
def mark_contact_message_unread(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    message = contact_service.mark_unread(db, message_id)

    if not message:
        raise HTTPException(status_code=404, detail="Message not found")

    return message


@router.delete("/{message_id}")
def delete_contact_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    deleted = contact_service.delete_message(db, message_id)

    if not deleted:
        raise HTTPException(status_code=404, detail="Message not found")

    return {"message": "Message deleted successfully"}
