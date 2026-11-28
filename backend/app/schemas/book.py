from datetime import datetime

from pydantic import BaseModel, Field, computed_field

from app.core.business_rules import is_book_free
from app.schemas.catalog import CatalogItemMini


class BookCreate(BaseModel):
    title: str
    author: str
    isbn: str
    publisher: str | None = None
    # References into the managed genres/languages catalog (see
    # app.services.catalog_service) rather than free text - replaces the
    # old hardcoded Python/JS genre/language lists entirely. Validated
    # against the actual catalog (existence + active-for-new-books) in
    # book_service.create_book/update_book, since that requires a DB
    # lookup a Pydantic validator can't do on its own.
    genre_id: int | None = None
    language_id: int | None = None
    description: str | None = None
    shelf_location: str | None = None
    published_year: int | None = None
    total_copies: int
    available_copies: int
    cover_image: str | None = None
    replacement_cost: float | None = None
    is_ebook: bool = False
    ebook_total_pages: int | None = None
    ebook_content: str | None = None
    is_premium: bool = False


class BookUpdate(BaseModel):
    title: str | None = None
    author: str | None = None
    isbn: str | None = None
    publisher: str | None = None
    genre_id: int | None = None
    language_id: int | None = None
    description: str | None = None
    shelf_location: str | None = None
    published_year: int | None = None
    total_copies: int | None = None
    available_copies: int | None = None
    cover_image: str | None = None
    replacement_cost: float | None = None
    is_ebook: bool | None = None
    ebook_total_pages: int | None = None
    ebook_content: str | None = None
    is_premium: bool | None = None


class BookResponse(BookCreate):
    id: int

    # The full e-book body is large and only ever needed one page at a
    # time via the dedicated reading-content endpoint, so it is kept out
    # of every book list/detail response.
    ebook_content: str | None = Field(default=None, exclude=True)

    # PDF metadata is read-only here - it can only be changed via the
    # dedicated upload/remove endpoints, never through create/update JSON,
    # so it is not present on BookCreate/BookUpdate at all.
    pdf_filename: str | None = None
    pdf_size: int | None = None
    pdf_uploaded_at: datetime | None = None

    # Read-only: only book_service.archive_book/unarchive_book (via their
    # own dedicated endpoints) may change this, never a plain create/
    # update JSON payload, so the notify-on-archive flow can never be
    # silently bypassed.
    is_active: bool = True

    # Nested alongside the raw *_id above so the frontend can show the
    # name (and whether it's still active) without a second lookup -
    # same pattern as BorrowResponse.user/.book elsewhere in this app.
    genre: CatalogItemMini | None = None
    language: CatalogItemMini | None = None

    # Server-computed; the frontend must never decide this itself.
    @computed_field
    @property
    def is_public(self) -> bool:
        return is_book_free(self.is_premium)

    @computed_field
    @property
    def has_pdf(self) -> bool:
        return self.pdf_filename is not None

    class Config:
        from_attributes = True


class PaginatedBooks(BaseModel):
    items: list[BookResponse]
    total: int
    page: int
    page_size: int
    pages: int
