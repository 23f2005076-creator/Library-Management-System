from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import Float
from sqlalchemy import DateTime
from sqlalchemy import ForeignKey
from sqlalchemy import UniqueConstraint
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.database import Base


class ReadingProgress(Base):
    """Per-user, per-book e-book reading position.

    Progress is intentionally NOT stored on the Book table: many users
    read the same book at different pages, so the position belongs to
    the (user, book) pair, enforced by a unique constraint below.
    """

    __tablename__ = "reading_progress"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    book_id = Column(
        Integer,
        ForeignKey("books.id"),
        nullable=False
    )

    current_page = Column(Integer, nullable=False, default=1)

    total_pages = Column(Integer, nullable=False)

    progress_percentage = Column(Float, nullable=False, default=0.0)

    last_read_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    user = relationship(
        "User",
        back_populates="reading_progress"
    )

    book = relationship(
        "Book",
        back_populates="reading_progress"
    )

    __table_args__ = (
        # Enforces one progress row per (user, book) pair and doubles as
        # the lookup index for progress queries scoped to a user+book.
        UniqueConstraint(
            "user_id", "book_id",
            name="uq_reading_progress_user_book"
        ),
    )
