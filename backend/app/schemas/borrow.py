from pydantic import BaseModel
from datetime import datetime

from app.models.enums import BorrowType


class BorrowCreate(BaseModel):
    """Staff-issued walk-in checkout (see api.v1.borrow.borrow) - the
    librarian/admin picks the member, book, and mode explicitly.
    """
    user_id: int
    book_id: int
    borrow_type: BorrowType


class BorrowRequestCreate(BaseModel):
    """Member-initiated borrow request - no user_id: the requester is
    always the caller, taken from the auth token, never supplied by the
    client (see api.v1.borrow.request_borrow_api). Physical AND e-book
    both require librarian approval, so the member picks which one
    they're requesting.
    """
    book_id: int
    borrow_type: BorrowType


class BorrowUser(BaseModel):
    id: int
    full_name: str
    membership_id: str | None = None

    class Config:
        from_attributes = True


class BorrowBook(BaseModel):
    id: int
    title: str
    is_ebook: bool = False
    available_copies: int = 0

    class Config:
        from_attributes = True


class BorrowResponse(BaseModel):

    id: int

    borrow_date: datetime

    due_date: datetime | None = None

    return_date: datetime | None = None

    status: str

    borrow_type: BorrowType

    return_requested: bool = False

    user: BorrowUser

    book: BorrowBook

    class Config:
        from_attributes = True


class PaginatedBorrows(BaseModel):
    items: list[BorrowResponse]
    total: int
    page: int
    page_size: int
    pages: int
