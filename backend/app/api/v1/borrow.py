from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.services.borrow_service import get_all_borrows
from app.database.database import get_db
from app.dependencies.roles import get_current_admin,get_current_librarian
from app.dependencies.auth import get_current_user
from app.dependencies.maintenance import block_new_circulation_during_maintenance
from app.models.user import User
from app.models.enums import UserRole
from app.services.borrow_service import renew_book

from app.schemas.borrow import (
    BorrowCreate,
    BorrowRequestCreate,
    BorrowResponse,
    PaginatedBorrows
)

from app.services.borrow_service import (
    borrow_book,
    return_book,
    get_borrow_history,
    get_current_borrowed_books,
    get_borrow_by_id,
    mark_lost,
    mark_damaged,
    request_borrow_book,
    approve_borrow_request,
    reject_borrow_request,
    confirm_collection,
    cancel_approved_borrow,
    request_return,
    cancel_return_request,
)

router = APIRouter()


@router.post(
    "/",
    response_model=BorrowResponse,
    status_code=201
)
def borrow(
    request: BorrowCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
    _maintenance: None = Depends(block_new_circulation_during_maintenance),
):
    """Staff-issued walk-in checkout only - a Member can never reach
    this for either borrow type; every member-initiated borrow (physical
    or e-book) goes through POST /borrow/request and a librarian's
    approval instead. get_current_librarian already rejects a Member
    with 403 before this body ever runs.
    """
    try:
        return borrow_book(
            db,
            request.user_id,
            request.book_id,
            request.borrow_type,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.post(
    "/request",
    response_model=BorrowResponse,
    status_code=201
)
def request_borrow_api(
    request: BorrowRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _maintenance: None = Depends(block_new_circulation_during_maintenance),
):
    try:
        return request_borrow_book(
            db,
            current_user.id,
            request.book_id,
            request.borrow_type,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/{borrow_id}/approve",
    response_model=BorrowResponse
)
def approve_borrow_request_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
    _maintenance: None = Depends(block_new_circulation_during_maintenance),
):
    try:
        return approve_borrow_request(db, borrow_id)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/{borrow_id}/reject",
    response_model=BorrowResponse
)
def reject_borrow_request_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return reject_borrow_request(db, borrow_id)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/{borrow_id}/confirm-collection",
    response_model=BorrowResponse
)
def confirm_collection_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return confirm_collection(db, borrow_id)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/{borrow_id}/cancel-approved",
    response_model=BorrowResponse
)
def cancel_approved_borrow_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return cancel_approved_borrow(db, borrow_id)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.post(
    "/{borrow_id}/request-return",
    response_model=BorrowResponse
)
def request_return_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return request_return(db, borrow_id, current_user)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/{borrow_id}/cancel-return-request",
    response_model=BorrowResponse
)
def cancel_return_request_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return cancel_return_request(db, borrow_id)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/return/{borrow_id}",
    response_model=BorrowResponse
)
def return_book_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return return_book(db, borrow_id, current_user)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


# Logged in user's borrow history
@router.get(
    "/history",
    response_model=List[BorrowResponse]
)
def borrow_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_borrow_history(
        db,
        current_user.id
    )


# Logged in user's current books
@router.get(
    "/current",
    response_model=List[BorrowResponse]
)
def current_books(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_current_borrowed_books(
        db,
        current_user.id
    )

@router.get(
    "/",
    response_model=PaginatedBorrows
)
def get_all_borrows_api(
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
    status: Optional[str] = None,
    return_requested: Optional[bool] = None,
    borrow_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return get_all_borrows(
            db,
            search=search,
            page=page,
            page_size=page_size,
            borrow_type=borrow_type,
            status=status,
            return_requested=return_requested,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

@router.get(
    "/{borrow_id}",
    response_model=BorrowResponse
)
def borrow_details(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    borrow = get_borrow_by_id(
        db,
        borrow_id
    )

    if not borrow:
        raise HTTPException(
            status_code=404,
            detail="Borrow record not found"
        )

    is_staff = current_user.role in (
        UserRole.LIBRARIAN,
        UserRole.ADMIN
    )

    if not is_staff and borrow.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to view this borrow record"
        )

    return borrow


@router.put(
    "/{borrow_id}/lost",
    response_model=BorrowResponse
)
def mark_lost_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return mark_lost(db, borrow_id, current_user)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/{borrow_id}/damaged",
    response_model=BorrowResponse
)
def mark_damaged_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    try:
        return mark_damaged(db, borrow_id, current_user)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


@router.put(
    "/renew/{borrow_id}",
    response_model=BorrowResponse
)
def renew_book_api(
    borrow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return renew_book(
            db,
            borrow_id,
            current_user
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )
