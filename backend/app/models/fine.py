from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import Float
from sqlalchemy import Boolean
from sqlalchemy import DateTime
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.database import Base


class Fine(Base):
    __tablename__ = "fines"

    id = Column(Integer, primary_key=True, index=True)

    borrow_id = Column(
        Integer,
        ForeignKey("borrow_records.id"),
        nullable=False,
        unique=True
    )

    amount = Column(
        Float,
        nullable=False,
        default=0.0
    )

    paid = Column(
        Boolean,
        default=False
    )

    payment_date = Column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    borrow = relationship(
        "Borrow",
        back_populates="fine"
    )