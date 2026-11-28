from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.user import UserResponse, UserRoleUpdate
from app.schemas.user import UserProfileResponse
from app.services.user_service import (
    get_all_users,
    update_user_role,
    delete_user,
    deactivate_user,
    reactivate_user,
    get_user_by_membership_id,
    UserValidationError,
)
from app.schemas.user import UserProfileUpdate
from app.services.user_service import update_profile
from app.dependencies.roles import get_current_admin, get_current_librarian
from app.schemas.user import (
    ChangePasswordRequest,
    MessageResponse
)

from app.services.user_service import (
    change_password
)
from typing import List

router = APIRouter()


@router.get(
    "/",
    response_model=List[UserResponse]
)
def get_users(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_admin)
):

    return get_all_users(db)


@router.get(
    "/me",
    response_model=UserProfileResponse
)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user

@router.put(
    "/me",
    response_model=UserProfileResponse
)
def update_my_profile(
    profile: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return update_profile(
        db,
        current_user,
        profile
    )


@router.get(
    "/by-membership/{membership_id}",
    response_model=UserResponse
)
def get_by_membership_id(
    membership_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_librarian)
):
    """Looks a member up by their library card ID - see the Issue
    Books staff-assisted circulation flow, for a member arriving in
    person without their phone/email.
    """
    user = get_user_by_membership_id(db, membership_id)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="No member found with that membership ID."
        )

    return user


@router.put(
    "/change-password",
    response_model=MessageResponse
)
def change_my_password(
    password_data: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:

        return change_password(
            db,
            current_user,
            password_data
        )

    except ValueError as e:

        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

@router.put(
    "/{user_id}",
    response_model=UserResponse
)
def update_role(
    user_id: int,
    user: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_admin)
):

    updated = update_user_role(
        db,
        user_id,
        user.role
    )

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return updated


@router.delete("/{user_id}")
def delete_user_api(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_admin)
):

    try:
        deleted = delete_user(
            db,
            user_id
        )

    except UserValidationError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return {
        "message": "User deleted successfully"
    }


@router.put(
    "/{user_id}/deactivate",
    response_model=UserResponse
)
def deactivate_user_api(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_admin)
):

    if user_id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account."
        )

    updated = deactivate_user(db, user_id)

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return updated


@router.put(
    "/{user_id}/reactivate",
    response_model=UserResponse
)
def reactivate_user_api(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_admin)
):

    updated = reactivate_user(db, user_id)

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return updated