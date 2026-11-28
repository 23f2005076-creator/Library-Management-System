from sqlalchemy.orm import Session

from app.models.user import User
from app.models.settings import Settings
from app.models.enums import UserRole
from app.schemas.user import UserRegister
from app.core.security import hash_password
from app.core.security import verify_password
from app.core.security import create_access_token


def _maintenance_mode_active(db: Session) -> bool:
    settings = db.query(Settings).first()
    return bool(settings and settings.maintenance_mode)


def register_user(db: Session, user: UserRegister):
    # Check if email already exists
    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if existing_user:
        raise ValueError("Email already registered")

    new_user = User(
        full_name=user.full_name,
        email=user.email,
        password_hash=hash_password(user.password),
        phone=user.phone
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # The library membership/card ID a librarian looks members up by
    # for in-person circulation (Issue Books) - only knowable once the
    # row has a real id, hence the second write.
    new_user.membership_id = f"M{new_user.id:04d}"
    db.commit()
    db.refresh(new_user)

    return new_user




def login_user(db: Session, email: str, password: str):

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        raise ValueError("Invalid email or password")

    if not verify_password(
        password,
        user.password_hash
    ):
        raise ValueError("Invalid email or password")

    if not user.is_active:
        raise ValueError(
            "This account has been deactivated. Contact the library for assistance."
        )

    # Admin always retains access (otherwise enabling maintenance mode
    # could lock the admin out of turning it back off) - members and
    # librarians cannot sign in at all while it's on.
    if user.role != UserRole.ADMIN and _maintenance_mode_active(db):
        raise ValueError(
            "The library is currently under maintenance. Please try again later."
        )

    token = create_access_token(
        {
            "sub": user.email,
            "role": user.role.value
        }
    )

    return {

        "access_token": token,

        "token_type": "bearer",

        "user": {

            "id": user.id,

            "full_name": user.full_name,

            "email": user.email,

            "phone": user.phone,

            "role": user.role.value,

            "membership_id": user.membership_id,

        }

    }