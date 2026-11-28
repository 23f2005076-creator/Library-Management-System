from sqlalchemy.orm import Session

from app.models.user import User
from app.models.borrow import Borrow
from app.models.reservation import Reservation
from app.core.security import verify_password, hash_password


class UserValidationError(Exception):
    """A user-facing reason a user mutation was rejected."""

def get_all_users(
    db: Session
):

    return db.query(User).all()


def get_user_by_membership_id(db: Session, membership_id: str) -> User | None:
    """Looks a member up by their library card ID - the primary search
    key for the Librarian's staff-assisted "Issue Books" flow, since a
    member arriving in person may not have their phone/email handy.
    """
    return (
        db.query(User)
        .filter(User.membership_id == membership_id.strip())
        .first()
    )


def update_user_role(
    db: Session,
    user_id: int,
    role
):

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        return None

    user.role = role

    db.commit()

    db.refresh(user)

    return user


def change_password(
    db: Session,
    current_user: User,
    password_data
):

    if not verify_password(
        password_data.current_password,
        current_user.password
    ):
        raise ValueError(
            "Current password is incorrect."
        )

    current_user.password = hash_password(
        password_data.new_password
    )

    db.commit()

    return {
        "message": "Password changed successfully."
    }


def update_profile(
    db: Session,
    current_user: User,
    profile_data
):

    current_user.full_name = profile_data.full_name
    current_user.phone = profile_data.phone

    db.commit()
    db.refresh(current_user)

    return current_user

def delete_user(
    db: Session,
    user_id: int
):
    """Hard-delete a user - only when genuinely safe.

    Borrow/Reservation/Fine all cascade-delete with the user (see the
    User model), so deleting someone with any borrow or reservation
    history - active or not - would silently erase that history and
    any fines tied to it. deactivate_user is the normal way to remove
    someone's access without that risk; hard delete is left available
    only for a user who has never actually used the library.
    """

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        return False

    has_history = (
        db.query(Borrow).filter(Borrow.user_id == user_id).first() is not None
        or db.query(Reservation).filter(Reservation.user_id == user_id).first() is not None
    )

    if has_history:
        raise UserValidationError(
            "This user has borrow or reservation history and cannot be "
            "permanently deleted. Deactivate the account instead to "
            "revoke access while preserving that history."
        )

    db.delete(user)

    db.commit()

    return True


def deactivate_user(
    db: Session,
    user_id: int
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        return None

    user.is_active = False

    db.commit()
    db.refresh(user)

    return user


def reactivate_user(
    db: Session,
    user_id: int
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        return None

    user.is_active = True

    db.commit()
    db.refresh(user)

    return user