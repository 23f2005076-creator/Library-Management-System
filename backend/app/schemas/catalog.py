from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class CatalogItemCreate(BaseModel):
    """Shared shape for creating/renaming a Genre or a Language - both
    are just a managed name + active flag, so one schema covers both
    (see app.services.catalog_service, which is generic the same way).
    """

    name: str = Field(min_length=1, max_length=100)

    @field_validator("name")
    @classmethod
    def _normalize_name(cls, value: str) -> str:
        # Collapses "  Science   Fiction " -> "Science Fiction" so
        # whitespace variants can't slip past the emptiness check or
        # create a near-duplicate that differs only in spacing.
        normalized = " ".join(value.split())

        if not normalized:
            raise ValueError("Name cannot be empty.")

        return normalized


class CatalogItemResponse(BaseModel):
    id: int
    name: str
    is_active: bool
    created_at: datetime
    updated_at: datetime | None = None

    class Config:
        from_attributes = True


class CatalogItemMini(BaseModel):
    """Nested inside BookResponse - just enough for the frontend to
    display the current genre/language and know whether it's active.
    """

    id: int
    name: str
    is_active: bool

    class Config:
        from_attributes = True
