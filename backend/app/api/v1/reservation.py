from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.dependencies.roles import get_current_librarian
from app.dependencies.auth import get_current_user
from app.dependencies.maintenance import block_new_circulation_during_maintenance
from app.models.user import User
from typing import Optional

from app.schemas.reservation import (
    ReservationCreate,
    ReservationResponse,
    PaginatedReservations
)

from app.services.reservation_service import (
    reserve_book,
    get_user_reservations,
    cancel_reservation,
    get_all_reservations,
    get_reservation_queue,
    reject_reservation
)

router = APIRouter()


@router.post(
    "/",
    response_model=ReservationResponse,
    status_code=201
)
def reserve(
    request: ReservationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _maintenance: None = Depends(block_new_circulation_during_maintenance),
):
    try:
        return reserve_book(
            db,
            current_user.id,
            request.book_id
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )


# Logged in user's reservations
@router.get(
    "/me",
    response_model=List[ReservationResponse]
)
def reservations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_user_reservations(
        db,
        current_user.id
    )


@router.put(
    "/cancel/{reservation_id}",
    response_model=ReservationResponse
)
def cancel(
    reservation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return cancel_reservation(
            db,
            reservation_id,
            current_user
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )




@router.get(
    "/",
    response_model=PaginatedReservations
)
def get_all_reservations_api(
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
    book_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):

    return get_all_reservations(
        db,
        search=search,
        page=page,
        page_size=page_size,
        book_id=book_id,
    )


@router.get(
    "/queue/{book_id}",
    response_model=List[ReservationResponse]
)
def get_reservation_queue_api(
    book_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    """Informational only - see get_reservation_queue's docstring.
    There is deliberately no "approve" action here.
    """
    return get_reservation_queue(db, book_id)

@router.put(
    "/reject/{reservation_id}",
    response_model=ReservationResponse
)
def reject_reservation_api(
    reservation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):

    try:

        return reject_reservation(
            db,
            reservation_id
        )

    except ValueError as e:

        raise HTTPException(
            status_code=404,
            detail=str(e)
        )






