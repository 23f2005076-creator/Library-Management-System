from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies.roles import get_current_librarian
from app.models.user import User
from app.models.genre import Genre
from app.schemas.catalog import CatalogItemCreate, CatalogItemResponse
from app.services import catalog_service
from app.services.catalog_service import CatalogValidationError

router = APIRouter()


@router.get(
    "/",
    response_model=List[CatalogItemResponse]
)
def list_genres(
    include_inactive: bool = False,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    # Open to everyone, same as the book catalog itself (GET /books/) -
    # a genre name isn't sensitive. Only creating/renaming/deactivating/
    # deleting is admin-gated, below.
    return catalog_service.list_items(db, Genre, include_inactive, search)


@router.post(
    "/",
    response_model=CatalogItemResponse,
    status_code=201
)
def create_genre(
    payload: CatalogItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    try:
        return catalog_service.create_item(db, Genre, payload.name)
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put(
    "/{genre_id}",
    response_model=CatalogItemResponse
)
def update_genre(
    genre_id: int,
    payload: CatalogItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    try:
        updated = catalog_service.update_item(db, Genre, genre_id, payload.name)
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not updated:
        raise HTTPException(status_code=404, detail="Genre not found")

    return updated


@router.post(
    "/{genre_id}/deactivate",
    response_model=CatalogItemResponse
)
def deactivate_genre(
    genre_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    updated = catalog_service.deactivate_item(db, Genre, genre_id)

    if not updated:
        raise HTTPException(status_code=404, detail="Genre not found")

    return updated


@router.post(
    "/{genre_id}/reactivate",
    response_model=CatalogItemResponse
)
def reactivate_genre(
    genre_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    updated = catalog_service.reactivate_item(db, Genre, genre_id)

    if not updated:
        raise HTTPException(status_code=404, detail="Genre not found")

    return updated


@router.delete("/{genre_id}")
def delete_genre(
    genre_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_librarian),
):
    try:
        deleted = catalog_service.delete_item(db, Genre, genre_id)
    except CatalogValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not deleted:
        raise HTTPException(status_code=404, detail="Genre not found")

    return {"message": "Genre deleted successfully"}
