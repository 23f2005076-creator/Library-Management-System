from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Boolean
from sqlalchemy import DateTime
from sqlalchemy import Float
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func

from sqlalchemy.orm import relationship



from app.database.database import Base


class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(255), nullable=False)

    author = Column(String(255), nullable=False)

    isbn = Column(String(20), unique=True, nullable=False)

    publisher = Column(String(255), nullable=True)

    # Managed catalog entities (see app.models.genre/language) rather
    # than free-text columns - replaces the old Book.genre/Book.language
    # string columns. Nullable: genre/language remain optional per book,
    # same as before.
    genre_id = Column(Integer, ForeignKey("genres.id"), nullable=True)

    language_id = Column(Integer, ForeignKey("languages.id"), nullable=True)

    description = Column(Text, nullable=True)

    shelf_location = Column(String(50), nullable=True)
    
    published_year = Column(Integer, nullable=True)

    total_copies = Column(Integer, nullable=False, default=1)

    available_copies = Column(Integer, nullable=False, default=1)

    cover_image = Column(String(500), nullable=True)

    replacement_cost = Column(Float, nullable=True)

    is_ebook = Column(Boolean, nullable=False, default=False, server_default="false")

    # Manually set by a librarian/admin per book. Replaces the old
    # age-based "public domain" rule: Free books (is_premium=False) are
    # freely browsable/readable by everyone, logged in or not; Premium
    # books (is_premium=True) require the normal borrow/access rules.
    is_premium = Column(Boolean, nullable=False, default=False, server_default="false")

    ebook_total_pages = Column(Integer, nullable=True)

    ebook_content = Column(Text, nullable=True)

    # Original filename, shown to librarians for identification only.
    pdf_filename = Column(String(255), nullable=True)

    # Server-generated storage filename (never derived from user input);
    # not exposed through the API. Path traversal is impossible by
    # construction since this value is always a uuid4 hex the backend
    # generates itself - see app.services.pdf_service.
    pdf_storage_name = Column(String(255), nullable=True)

    pdf_size = Column(Integer, nullable=True)

    pdf_mime_type = Column(String(100), nullable=True)

    pdf_uploaded_at = Column(DateTime(timezone=True), nullable=True)

    # SHA-256 of the currently attached PDF's raw bytes. Lets a PDF
    # replacement tell "same file re-uploaded" (hash unchanged - keep
    # everyone's reading progress) apart from "genuinely new content"
    # (hash changed - see book_service.attach_pdf_to_book, which resets
    # reading progress only in the latter case). Null for books that
    # have never had a PDF, or predate this field.
    ebook_content_hash = Column(String(64), nullable=True)

    # Soft-delete/archive flag. Archived books are hidden from normal
    # catalog/search and can no longer be borrowed or reserved, but the
    # row (and everything referencing it - borrow history, fines,
    # reviews, reading progress) is kept intact. See
    # book_service.archive_book / delete_book.
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    genre = relationship("Genre", back_populates="books")

    language = relationship("Language", back_populates="books")

    borrow_records = relationship(
        "Borrow",
        back_populates="book"
    )

    reservations = relationship(
        "Reservation",
        back_populates="book"
    )

    reviews = relationship(
        "Review",
        back_populates="book",
        cascade="all, delete-orphan"
    )

    reading_progress = relationship(
        "ReadingProgress",
        back_populates="book",
        cascade="all, delete-orphan"
    )