from sqlalchemy import Column, Integer, String, Float, Boolean

from app.database.database import Base


class Settings(Base):

    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)

    library_name = Column(String, default="LibHub")

    max_borrow_days = Column(Integer, default=14)

    max_books = Column(Integer, default=5)

    max_renewals = Column(Integer,default=1,nullable=False)

    fine_per_day = Column(Integer, default=10)

    lost_book_fine_default = Column(Float, default=500, nullable=False)

    # Backend-enforced (app.dependencies.maintenance), not just a UI flag -
    # stored here rather than in React state/localStorage so it survives a
    # restart and applies consistently to every client.
    maintenance_mode = Column(Boolean, default=False, nullable=False, server_default="false")