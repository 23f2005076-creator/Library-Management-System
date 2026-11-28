from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db

from app.dependencies.auth import get_current_user
from app.dependencies.roles import get_current_librarian
from app.models.user import User
from app.models.enums import UserRole
from app.models.fine import Fine
from app.models.borrow import Borrow

router = APIRouter()


# Admin endpoint
@router.get("/")
def get_all_fines(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian)
):
    return db.query(Fine).all()


# Logged in user's fines
@router.get("/me")
def get_my_fines(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    return (
        db.query(Fine)
        .join(Borrow)
        .filter(Borrow.user_id == current_user.id)
        .all()
    )


@router.put("/{fine_id}/pay")
def pay_fine(
    fine_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    fine = (
        db.query(Fine)
        .join(Borrow)
        .filter(Fine.id == fine_id)
        .first()
    )

    if not fine:
        raise HTTPException(
            status_code=404,
            detail="Fine not found"
        )

    is_owner = fine.borrow.user_id == current_user.id
    is_staff = current_user.role in (
        UserRole.LIBRARIAN,
        UserRole.ADMIN
    )

    if not is_owner and not is_staff:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to pay this fine"
        )

    fine.paid = True
    fine.payment_date = datetime.now(timezone.utc)

    db.commit()
    db.refresh(fine)

    return {
        "message": "Fine paid successfully"
    }