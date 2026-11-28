from pydantic import BaseModel, Field, field_validator


class SettingsBase(BaseModel):
    """Plain, unconstrained shape - also used for SettingsResponse, which
    must always be able to reflect whatever is actually stored (even a
    value that predates validation, or was written before a bound
    changed) without failing to serialize. Strict bounds live only on
    SettingsUpdate, below, where they belong: at the point new data is
    accepted, not when existing data is read back.
    """

    library_name: str

    max_borrow_days: int

    max_books: int

    fine_per_day: int

    max_renewals: int

    maintenance_mode: bool = False


class SettingsUpdate(SettingsBase):

    # Bounds are deliberately generous (a real library could plausibly
    # want any of these), but still rule out nonsensical values that
    # would otherwise reach the database untouched - a zero/negative
    # borrow window, a borrow limit of zero, a runaway fine rate, etc.
    # Existing loans/fines are never retroactively affected by a change
    # here - see borrow_service/reading_service, which only ever read
    # settings at the moment a *new* borrow/fine/renewal is created.
    max_borrow_days: int = Field(ge=1, le=365)

    max_books: int = Field(ge=1, le=1000)

    fine_per_day: int = Field(ge=0, le=100000)

    max_renewals: int = Field(ge=0, le=100)

    @field_validator("library_name")
    @classmethod
    def _validate_library_name(cls, value):
        stripped = value.strip()

        if not stripped:
            raise ValueError("Library name cannot be empty.")

        if len(stripped) > 100:
            raise ValueError("Library name must be 100 characters or fewer.")

        return stripped


class SettingsResponse(SettingsBase):

    id: int

    class Config:
        from_attributes = True


class PublicSettingsResponse(BaseModel):
    """Subset of settings safe to expose to any visitor, logged in or
    not, so branding (e.g. library_name) and maintenance state can be
    shown on public pages without requiring login.
    """

    library_name: str
    maintenance_mode: bool = False

    class Config:
        from_attributes = True
