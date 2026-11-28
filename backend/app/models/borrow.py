from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import Boolean
from sqlalchemy import DateTime
from sqlalchemy import Enum
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.database import Base
from app.models.enums import BorrowStatus, BorrowType


class Borrow(Base):
    __tablename__ = "borrow_records"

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

    borrow_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Nullable: a PENDING_APPROVAL request has no due date yet - it's
    # only computed (from Settings.max_borrow_days, at that moment) when
    # a librarian approves it into an actual BORROWED loan. See
    # app.services.borrow_service.approve_borrow_request.
    due_date = Column(
        DateTime(timezone=True),
        nullable=True
    )

    return_date = Column(
        DateTime(timezone=True),
        nullable=True
    )

    status = Column(
        Enum(BorrowStatus),
        default=BorrowStatus.BORROWED,
        nullable=False
    )

    # What this request/loan actually grants - a book can offer both a
    # physical copy and an e-book edition, so this isn't derivable from
    # Book.is_ebook alone. Required on every new row; existing rows were
    # backfilled from Book.is_ebook (the closest available signal) in
    # the migration that added this column.
    borrow_type = Column(
        Enum(BorrowType),
        nullable=False
    )

    renew_count = Column(
        Integer,
        default=0,
        nullable=False
    )

    reminder_sent = Column(
        Boolean,
        default=False,
        nullable=False
    )

    # Set by the member (request_return), cleared by the librarian once
    # the return is actually processed (return_book/mark_lost/
    # mark_damaged) or the request is cancelled. Only meaningful while
    # status is BORROWED/OVERDUE - orthogonal to `status` itself so the
    # existing active-borrow/fine/reminder logic (which all key off
    # `status`) needs no changes.
    return_requested = Column(
        Boolean,
        default=False,
        nullable=False,
        server_default="false"
    )

    user = relationship(
        "User",
        back_populates="borrow_records"
    )

    book = relationship(
        "Book",
        back_populates="borrow_records"
    )

    fine = relationship(
        "Fine",
        back_populates="borrow",
        uselist=False,
        cascade="all, delete-orphan"
    )
