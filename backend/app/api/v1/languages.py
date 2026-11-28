from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies.roles import get_current_librarian
from app.models.user import User
from app.models.language import Language
from app.schemas.catalog import CatalogItemCreate, CatalogItemResponse
from app.services import catalog_service
from app.services.catalog_service import CatalogValidationError

router = APIRouter()


@router.get(
    "/",
    response_model=List[CatalogItemResponse]
)
def list_languages(
    include_inactive: bool = False,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    return catalog_service.list_items(db, Language, include_inactive, search)


@router.post(
    "/",
    response_model=CatalogItemResponse,
    status_code=201
)
def create_language(
    payload: CatalogItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    try:
        return catalog_service.create_item(db, Language, payload.name)
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put(
    "/{language_id}",
    response_model=CatalogItemResponse
)
def update_language(
    language_id: int,
    payload: CatalogItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    try:
        updated = catalog_service.update_item(db, Language, language_id, payload.name)
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not updated:
        raise HTTPException(status_code=404, detail="Language not found")

    return updated


@router.post(
    "/{language_id}/deactivate",
    response_model=CatalogItemResponse
)
def deactivate_language(
    language_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    updated = catalog_service.deactivate_item(db, Language, language_id)

    if not updated:
        raise HTTPException(status_code=404, detail="Language not found")

    return updated


@router.post(
    "/{language_id}/reactivate",
    response_model=CatalogItemResponse
)
def reactivate_language(
    language_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    updated = catalog_service.reactivate_item(db, Language, language_id)

    if not updated:
        raise HTTPException(status_code=404, detail="Language not found")

    return updated


@router.delete("/{language_id}")
def delete_language(
    language_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    try:
        deleted = catalog_service.delete_item(db, Language, language_id)
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not deleted:
        raise HTTPException(status_code=404, detail="Language not found")

    return {"message": "Language deleted successfully"}
