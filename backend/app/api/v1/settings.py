from fastapi import APIRouter, Depends

from sqlalchemy.orm import Session

from app.database.database import get_db

from app.schemas.settings import SettingsResponse

from app.services.settings_service import (
    get_settings,
    update_settings
)

from app.schemas.settings import (
    SettingsResponse,
    SettingsUpdate,
    PublicSettingsResponse
)

from app.dependencies.roles import get_current_admin

from app.models.user import User

router = APIRouter()


@router.get(
    "/public",
    response_model=PublicSettingsResponse
)
def public_settings(
    db: Session = Depends(get_db)
):
    """Branding info (currently just the library name) needed on pages
    that render before/without login - the landing page, navbar,
    sidebar, auth screens, etc. Deliberately unauthenticated and
    limited to non-sensitive fields; the full settings record (borrow
    limits, fines, ...) still requires admin access below.
    """

    return get_settings(db)


@router.get(
    "/",
    response_model=SettingsResponse
)
def settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):

    return get_settings(db)



@router.put(
    "/",
    response_model=SettingsResponse
)
def save_settings(
    data: SettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):

    return update_settings(db, data)