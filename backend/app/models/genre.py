from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Boolean
from sqlalchemy import DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.database import Base


class Genre(Base):
    """A managed catalog category for books - replaces the old
    hardcoded Python/JS genre lists (see app.core.catalog, now removed)
    so librarians/admins can manage the list without a code change.

    Deactivating (rather than deleting) is the normal way to retire a
    genre still referenced by books, mirroring Book.is_active /
    User.is_active elsewhere in this app: it stops appearing for new
    book creation but existing books keep it intact.
    """

    __tablename__ = "genres"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), unique=True, nullable=False, index=True)

    is_active = Column(Boolean, nullable=False, default=True, server_default="true")

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    books = relationship("Book", back_populates="genre")
