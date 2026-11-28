from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Boolean
from sqlalchemy import DateTime
from sqlalchemy.sql import func
from sqlalchemy import Enum
from app.models.enums import UserRole
from app.database.database import Base
from sqlalchemy.orm import relationship

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(100), nullable=False)

    email = Column(String(150), unique=True, nullable=False, index=True)

    password_hash = Column(String(255), nullable=False)

    phone = Column(String(20), nullable=True)

    role = Column(
        Enum(UserRole),
        nullable=False,
        default=UserRole.MEMBER
    )

    # Soft-delete/deactivation flag. A user with any borrow/reservation
    # history can't be hard-deleted (see user_service.delete_user -
    # Borrow/Reservation/Fine all cascade-delete with the user, which
    # would silently destroy that history), so deactivating is the
    # normal way to remove someone's access without losing records.
    # Deactivated users can't log in - see auth_service.login_user.
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")

    membership_id = Column(String(50), unique=True, nullable=True)

    membership_expiry = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
    
    borrow_records = relationship(
        "Borrow",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    reservations = relationship(
        "Reservation",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    notifications = relationship(
        "Notification",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    reviews = relationship(
        "Review",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    reading_progress = relationship(
        "ReadingProgress",
        back_populates="user",
        cascade="all, delete-orphan"
    )


    