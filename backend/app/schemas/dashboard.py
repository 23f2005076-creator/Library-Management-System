from pydantic import BaseModel
from datetime import datetime


class PublicStats(BaseModel):
    books: int
    members: int
    borrowed: int
    available: int
    categories: int


class ActivityItem(BaseModel):
    type: str
    message: str


class LibrarianStats(BaseModel):
    books: int
    members: int
    borrowed: int
    available: int
    pending_reservations: int
    overdue_books: int
    lost_books: int
    damaged_books: int
    recent_activity: list[ActivityItem]


class AdminStats(BaseModel):

    books: int
    members: int
    librarians: int
    borrowed: int
    lost_books: int
    damaged_books: int


class ActivityResponse(BaseModel):

    type: str

    message: str

    date: datetime

    class Config:
        from_attributes = True


# ---- Analytics ----------------------------------------------------------
# Every field below is computed from real rows at request time - nothing
# here is placeholder/mock data. Endpoints live in dashboard.py and reuse
# the Book/Borrow/Reservation/Fine/User/ReadingProgress models exactly as
# defined elsewhere in the app.


class BorrowTrendPoint(BaseModel):
    date: str
    borrowed: int
    returned: int


class InventoryBreakdown(BaseModel):
    available_copies: int
    borrowed_copies: int
    lost_or_damaged_copies: int


class GenreCount(BaseModel):
    genre: str
    count: int


class GenreAnalytics(BaseModel):
    # "borrowed" once there's borrow history to rank by; falls back to
    # "inventory" (book counts per genre) for a library with no borrows
    # yet, so the chart is never empty for a brand-new library.
    basis: str
    items: list[GenreCount]


class TopBook(BaseModel):
    book_id: int
    title: str
    borrow_count: int


class ActiveMember(BaseModel):
    full_name: str
    borrow_count: int


class ReservationBreakdown(BaseModel):
    waiting: int
    approved: int
    cancelled: int
    rejected: int


class ReservationTrendPoint(BaseModel):
    date: str
    count: int


class ReservationAnalytics(BaseModel):
    breakdown: ReservationBreakdown
    trend: list[ReservationTrendPoint]


class FineOverview(BaseModel):
    outstanding: float
    collected: float
    members_with_outstanding: int


class OverdueItem(BaseModel):
    book_title: str
    member_name: str
    days_late: int


class OverdueAnalytics(BaseModel):
    count: int
    items: list[OverdueItem]


class PendingRequestsBreakdown(BaseModel):
    physical: int
    ebook: int
    total: int


class ActiveBorrowsBreakdown(BaseModel):
    physical: int
    ebook: int


class CirculationBreakdown(BaseModel):
    pending_requests: PendingRequestsBreakdown
    awaiting_collection: int
    active_borrows: ActiveBorrowsBreakdown
    rejected_total: int
    cancelled_total: int


class AdminAnalytics(BaseModel):
    borrowing_trend: list[BorrowTrendPoint]
    inventory: InventoryBreakdown
    top_genres: GenreAnalytics
    top_books: list[TopBook]
    active_members: list[ActiveMember]
    circulation: CirculationBreakdown
    reservations: ReservationAnalytics
    fines: FineOverview
    overdue: OverdueAnalytics


class TodayActivity(BaseModel):
    borrowed: int
    returned: int
    new_reservations: int
    overdue: int


class AttentionSummary(BaseModel):
    overdue_count: int
    pending_reservations_count: int
    out_of_stock_count: int


class LibrarianAnalytics(BaseModel):
    today: TodayActivity
    borrow_return_trend: list[BorrowTrendPoint]
    inventory: InventoryBreakdown
    attention: AttentionSummary


class ReadingItem(BaseModel):
    book_id: int
    title: str
    current_page: int
    total_pages: int
    progress_percentage: float


class DueItem(BaseModel):
    book_id: int
    title: str
    due_date: datetime
    days_until_due: int
    is_overdue: bool


class MonthlyBorrowCount(BaseModel):
    month: str
    count: int


class MemberReadingSummary(BaseModel):
    books_read: int
    currently_reading_count: int
    completed_ebooks: int
    total_progress_percentage: float


class MemberAnalytics(BaseModel):
    summary: MemberReadingSummary
    currently_reading: list[ReadingItem]
    continue_reading: ReadingItem | None
    due_items: list[DueItem]
    borrowing_activity: list[MonthlyBorrowCount]


class ReportsOverview(BaseModel):
    total_books: int
    total_borrows: int
    active_members: int
    outstanding_fines: float







