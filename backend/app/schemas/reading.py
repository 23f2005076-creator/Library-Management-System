from datetime import datetime

from pydantic import BaseModel

from app.schemas.book import BookResponse


class ReadingProgressUpdate(BaseModel):
    """Request body for saving progress. Deliberately has no user_id or
    book_id: the user comes from the auth token and the book comes from
    the URL path, never from client-supplied identifiers.
    """
    current_page: int


class ReadingProgressSummary(BaseModel):
    current_page: int
    total_pages: int
    progress_percentage: float
    status: str  # "not_started" | "in_progress" | "completed"
    last_read_at: datetime | None = None


class ReadingProgressResponse(ReadingProgressSummary):
    book_id: int


class EbookPageResponse(BaseModel):
    book_id: int
    title: str
    page_number: int
    total_pages: int
    content: str


class OutlineEntry(BaseModel):
    title: str
    page: int


class MyBookItem(BaseModel):
    book: BookResponse
    borrow_id: int | None = None
    borrow_status: str | None = None
    borrow_date: datetime | None = None
    due_date: datetime | None = None
    return_date: datetime | None = None
    can_read_ebook: bool
    reading_progress: ReadingProgressSummary | None = None
