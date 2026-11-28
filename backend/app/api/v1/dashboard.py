from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List

from app.database.database import get_db
from app.schemas.dashboard import PublicStats
from app.services.dashboard_service import get_public_stats
from app.schemas.dashboard import LibrarianStats
from app.services.dashboard_service import get_librarian_stats
from app.dependencies.roles import get_current_librarian
from app.models.user import User
from app.schemas.dashboard import ActivityResponse
from app.services.dashboard_service import get_member_activity
from app.dependencies.auth import get_current_user
from app.schemas.dashboard import AdminStats
from app.services.dashboard_service import (
    get_admin_stats,
    get_admin_activity,
    export_books_csv,
    export_borrows_csv,
    export_fines_csv,
    get_admin_analytics,
    get_librarian_analytics,
    get_member_analytics,
    get_reports_overview,
)
from app.services.reminder_service import run_due_date_reminders
from app.dependencies.roles import get_current_admin
from app.schemas.dashboard import (
    AdminAnalytics,
    LibrarianAnalytics,
    MemberAnalytics,
    ReportsOverview,
)

router = APIRouter()


def _csv_response(content: str, filename: str) -> StreamingResponse:
    return StreamingResponse(
        iter([content]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        },
    )


@router.get(
    "/public-stats",
    response_model=PublicStats,
)
def public_stats(
    db: Session = Depends(get_db),
):
    return get_public_stats(db)


@router.get(
    "/librarian-stats",
    response_model=LibrarianStats
)
def librarian_stats(

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_librarian
    )

):

    return get_librarian_stats(db)


@router.get(
    "/member-activity",
    response_model=List[ActivityResponse]
)
def member_activity(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_member_activity(
        db,
        current_user.id
    )




@router.get(
    "/admin-stats",
    response_model=AdminStats
)
def admin_stats(

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_admin
    )

):

    return get_admin_stats(db)

@router.get(
    "/admin-activity",
    response_model=list[ActivityResponse]
)
def admin_activity(

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_admin
    )

):

    return get_admin_activity(db)


@router.get(
    "/admin/analytics",
    response_model=AdminAnalytics
)
def admin_analytics(
    trend_days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return get_admin_analytics(db, trend_days)


@router.get(
    "/librarian/analytics",
    response_model=LibrarianAnalytics
)
def librarian_analytics(
    trend_days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    return get_librarian_analytics(db, trend_days)


@router.get(
    "/member/analytics",
    response_model=MemberAnalytics
)
def member_analytics(
    db: Session = Depends(get_db),
    # current_user comes only from the auth token, so a member can never
    # request another member's analytics by supplying a different id.
    current_user: User = Depends(get_current_user)
):
    return get_member_analytics(db, current_user)


@router.get(
    "/reports/overview",
    response_model=ReportsOverview
)
def reports_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return get_reports_overview(db)


@router.get("/reports/books")
def export_books_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return _csv_response(
        export_books_csv(db),
        "books-report.csv"
    )


@router.get("/reports/borrows")
def export_borrows_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return _csv_response(
        export_borrows_csv(db),
        "borrow-report.csv"
    )


@router.get("/reports/fines")
def export_fines_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    return _csv_response(
        export_fines_csv(db),
        "fine-report.csv"
    )


@router.post("/run-reminders")
def run_reminders_now(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Manually trigger the due-date reminder sweep (also runs on a schedule)."""

    return run_due_date_reminders(db)


