from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User

from app.schemas.reading import (
    ReadingProgressUpdate,
    ReadingProgressResponse,
    EbookPageResponse,
    MyBookItem,
    OutlineEntry,
)

from app.services.reading_service import (
    ReadingAccessError,
    get_my_books,
    get_progress_view,
    update_progress,
    get_ebook_page,
    get_outline,
)

router = APIRouter()


@router.get(
    "/my-books",
    response_model=List[MyBookItem]
)
def my_books_api(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # current_user comes only from the auth token - there is no way for a
    # caller to request another user's books via this endpoint.
    return get_my_books(db, current_user)


@router.get(
    "/{book_id}/progress",
    response_model=ReadingProgressResponse
)
def get_progress_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return get_progress_view(db, current_user, book_id)

    except ReadingAccessError as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)


@router.put(
    "/{book_id}/progress",
    response_model=ReadingProgressResponse
)
def update_progress_api(
    book_id: int,
    payload: ReadingProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return update_progress(
            db,
            current_user,
            book_id,
            payload.current_page
        )

    except ReadingAccessError as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)


@router.get(
    "/{book_id}/outline",
    response_model=List[OutlineEntry]
)
def get_outline_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return get_outline(db, current_user, book_id)

    except ReadingAccessError as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)


@router.get(
    "/{book_id}/content/{page_number}",
    response_model=EbookPageResponse
)
def get_ebook_page_api(
    book_id: int,
    page_number: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return get_ebook_page(db, current_user, book_id, page_number)

    except ReadingAccessError as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)
