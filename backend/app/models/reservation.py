from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import DateTime
from sqlalchemy import Enum
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.database import Base
from app.models.enums import ReservationStatus


class Reservation(Base):
    __tablename__ = "reservations"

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

    reservation_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    status = Column(
        Enum(ReservationStatus),
        default=ReservationStatus.WAITING,
        nullable=False
    )

    user = relationship(
        "User",
        back_populates="reservations"
    )

    book = relationship(
        "Book",
        back_populates="reservations"
    )