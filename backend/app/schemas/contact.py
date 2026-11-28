from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.models.enums import ContactCategory


class ContactMessageCreate(BaseModel):
    """sender_id is deliberately absent - the backend derives it from the
    authenticated token (see app.api.v1.contact.create_contact_message),
    never from client input.
    """

    subject: str = Field(min_length=1, max_length=200)
    category: ContactCategory = ContactCategory.OTHER
    message: str = Field(min_length=1, max_length=4000)

    @field_validator("subject")
    @classmethod
    def _normalize_subject(cls, value: str) -> str:
        stripped = value.strip()

        if not stripped:
            raise ValueError("Subject cannot be empty.")

        return stripped

    @field_validator("message")
    @classmethod
    def _normalize_message(cls, value: str) -> str:
        stripped = value.strip()

        if not stripped:
            raise ValueError("Message cannot be empty.")

        return stripped


class ContactSenderMini(BaseModel):
    id: int
    full_name: str
    email: str

    class Config:
        from_attributes = True


class ContactMessageResponse(BaseModel):
    id: int
    subject: str
    category: ContactCategory
    message: str
    is_read: bool
    read_at: datetime | None = None
    created_at: datetime
    sender: ContactSenderMini

    class Config:
        from_attributes = True


class ContactMessageSummary(BaseModel):
    """Lighter shape for list views (admin inbox, "My Messages") that
    don't need the full message body up front.
    """

    id: int
    subject: str
    category: ContactCategory
    is_read: bool
    read_at: datetime | None = None
    created_at: datetime
    sender: ContactSenderMini

    class Config:
        from_attributes = True


class PaginatedContactMessages(BaseModel):
    items: list[ContactMessageSummary]
    total: int
    unread: int
    page: int
    page_size: int
    pages: int
