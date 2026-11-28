from fastapi import Depends
from fastapi import HTTPException, Depends

from app.models.user import User
from app.dependencies.auth import get_current_user
from app.models.enums import UserRole


def get_current_member(
    current_user=Depends(get_current_user)
):
    return current_user


def get_current_librarian(
    current_user=Depends(get_current_user)
):

    if current_user.role not in [
        UserRole.LIBRARIAN,
        UserRole.ADMIN
    ]:
        raise HTTPException(
            status_code=403,
            detail="Only Librarians are allowed."
        )

    return current_user


def get_current_member_or_librarian(
    current_user: User = Depends(get_current_user)
):
    """Contact Messages are submitted by the people who need help (members,
    librarians) to the people who answer them (admin) - so the admin is
    deliberately excluded here rather than just being "any authenticated
    user", even though they'd otherwise pass get_current_user.
    """

    if current_user.role not in [
        UserRole.MEMBER,
        UserRole.LIBRARIAN,
    ]:
        raise HTTPException(
            status_code=403,
            detail="Only members and librarians can use this."
        )

    return current_user


def get_current_admin(

    current_user: User = Depends(get_current_user)

):

    if current_user.role.value != "admin":

        raise HTTPException(

            status_code=403,

            detail="Admin access required"

        )

    return current_user


