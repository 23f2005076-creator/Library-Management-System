import csv
import io
import os
import uuid

from fastapi import APIRouter
from fastapi import Depends
from fastapi import File
from fastapi import UploadFile
from sqlalchemy.orm import Session
from typing import List, Optional
from fastapi import HTTPException
from app.database.database import get_db
from app.schemas.book import BookCreate
from app.schemas.book import BookResponse
from app.schemas.book import BookUpdate
from app.schemas.book import PaginatedBooks
from app.services.book_service import update_book, delete_book
from app.services.book_service import create_book
from app.services.book_service import get_books, get_book_by_id
from app.services.book_service import set_book_cover
from app.services.book_service import get_recommended_books
from app.services.book_service import bulk_import_books
from app.services.book_service import attach_pdf_to_book
from app.services.book_service import remove_pdf_from_book
from app.services.book_service import archive_book, unarchive_book
from app.services.book_service import BookValidationError
from app.services.book_service import validate_cover_image
from app.services.pdf_service import PdfValidationError
from app.dependencies.roles import get_current_librarian
from app.dependencies.auth import get_current_user
from sqlalchemy import func
from app.models.book import Book
from app.models.genre import Genre
from app.models.user import User

COVER_DIR = os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "static", "covers"
)

from app.schemas.review import (
    ReviewCreate,
    ReviewResponse,
    ReviewSummary
)
from app.services.review_service import (
    create_review,
    get_book_reviews,
    get_review_summary,
    delete_review
)


router = APIRouter()


@router.post(
    "/",
    response_model=BookResponse
)
def create_book_api(
    book: BookCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        get_current_librarian
    )
):

    try:
        return create_book(
            db,
            book
        )

    except BookValidationError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(Genre.name, func.count(Book.id))
        .join(Book, Book.genre_id == Genre.id)
        .filter(Genre.is_active.is_(True))
        .group_by(Genre.name)
        .order_by(Genre.name.asc())
        .all()
    )

    return [
        {
            "name": name,
            "count": count
        }
        for name, count in rows
    ]


@router.get(
    "/{book_id}",
    response_model=BookResponse
)
def get_book(
    book_id: int,
    db: Session = Depends(get_db)
):

    book = get_book_by_id(db, book_id)

    if not book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return book


@router.get(
    "/{book_id}/recommendations",
    response_model=List[BookResponse]
)
def get_recommendations_api(
    book_id: int,
    db: Session = Depends(get_db)
):
    return get_recommended_books(db, book_id)


@router.post(
    "/{book_id}/cover",
    response_model=BookResponse
)
def upload_book_cover_api(
    book_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):
    book = get_book_by_id(db, book_id)

    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    content = file.file.read()

    try:
        ext = validate_cover_image(content)
    except BookValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    filename = f"{book_id}_{uuid.uuid4().hex}{ext}"

    os.makedirs(COVER_DIR, exist_ok=True)

    with open(os.path.join(COVER_DIR, filename), "wb") as out_file:
        out_file.write(content)

    return set_book_cover(db, book_id, f"/static/covers/{filename}")


@router.post(
    "/{book_id}/pdf",
    response_model=BookResponse
)
async def upload_book_pdf_api(
    book_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):
    try:
        updated_book = await attach_pdf_to_book(db, book_id, file)

    except PdfValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not updated_book:
        raise HTTPException(status_code=404, detail="Book not found")

    return updated_book


@router.delete(
    "/{book_id}/pdf",
    response_model=BookResponse
)
def remove_book_pdf_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):
    updated_book = remove_pdf_from_book(db, book_id)

    if not updated_book:
        raise HTTPException(status_code=404, detail="Book not found")

    return updated_book


@router.post("/import")
def import_books_api(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV.")

    raw = file.file.read().decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw))

    return bulk_import_books(db, list(reader))


@router.get(
    "/",
    response_model=PaginatedBooks
)
def get_books_api(
    search: Optional[str] = None,
    title: Optional[str] = None,
    author: Optional[str] = None,
    isbn: Optional[str] = None,
    genre: Optional[str] = None,
    language: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
    public_only: bool = False,
    premium_only: bool = False,
    include_inactive: bool = False,
    db: Session = Depends(get_db)
):

    return get_books(
        db=db,
        search=search,
        title=title,
        author=author,
        isbn=isbn,
        genre=genre,
        language=language,
        page=page,
        page_size=page_size,
        public_only=public_only,
        premium_only=premium_only,
        include_inactive=include_inactive,
    )

@router.put(
    "/{book_id}",
    response_model=BookResponse
)
def update_book_api(
    book_id: int,
    book: BookUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):

    try:
        updated_book = update_book(
            db,
            book_id,
            book
        )

    except BookValidationError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    if not updated_book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return updated_book


@router.delete("/{book_id}")
def delete_book_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):

    try:
        deleted = delete_book(
            db,
            book_id
        )

    except BookValidationError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return {
        "message": "Book deleted successfully"
    }


@router.post(
    "/{book_id}/archive",
    response_model=BookResponse
)
def archive_book_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):

    result = archive_book(db, book_id)

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return result["book"]


@router.post(
    "/{book_id}/unarchive",
    response_model=BookResponse
)
def unarchive_book_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):

    updated_book = unarchive_book(db, book_id)

    if not updated_book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return updated_book


@router.get(
    "/{book_id}/reviews",
    response_model=List[ReviewResponse]
)
def get_book_reviews_api(
    book_id: int,
    db: Session = Depends(get_db)
):
    return get_book_reviews(db, book_id)


@router.get(
    "/{book_id}/reviews/summary",
    response_model=ReviewSummary
)
def get_book_review_summary_api(
    book_id: int,
    db: Session = Depends(get_db)
):
    return get_review_summary(db, book_id)


@router.post(
    "/{book_id}/reviews",
    response_model=ReviewResponse,
    status_code=201
)
def create_review_api(
    book_id: int,
    review: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return create_review(
            db,
            book_id,
            current_user.id,
            review
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.delete(
    "/{book_id}/reviews/{review_id}",
    status_code=204
)
def delete_review_api(
    book_id: int,
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        delete_review(db, review_id, current_user)

    except ValueError as e:
        detail = str(e)
        status_code = 404 if detail == "Review not found" else 403
        raise HTTPException(status_code=status_code, detail=detail)




