from datetime import datetime
from pydantic import BaseModel


class UserMini(BaseModel):
    id: int
    full_name: str
    membership_id: str | None = None

    class Config:
        from_attributes = True


class BookMini(BaseModel):
    id: int
    title: str

    class Config:
        from_attributes = True


class ReservationCreate(BaseModel):
    user_id: int
    book_id: int


class ReservationResponse(BaseModel):
    id: int
    user_id: int
    book_id: int

    reservation_date: datetime
    status: str

    user: UserMini
    book: BookMini

    class Config:
        from_attributes = True


class PaginatedReservations(BaseModel):
    items: list[ReservationResponse]
    total: int
    page: int
    page_size: int
    pages: int