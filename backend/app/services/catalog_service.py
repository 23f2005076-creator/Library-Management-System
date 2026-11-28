"""Generic CRUD/lifecycle logic shared by Genre and Language.

Both entities are structurally and behaviorally identical - a managed
name with an active flag, referenced by Book.genre_id/language_id - so
one generic service (parameterized by the model class) avoids
maintaining two near-duplicate copies of the same create/rename/
deactivate/delete logic. The API layer (app/api/v1/genres.py,
app/api/v1/languages.py) stays as two separate, conventional routers -
only the business logic underneath is shared.
"""

from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.book import Book


class CatalogValidationError(Exception):
    """A user-facing reason a genre/language mutation was rejected."""


def list_items(db: Session, model, include_inactive: bool = False, search: str | None = None):
    query = db.query(model)

    if not include_inactive:
        query = query.filter(model.is_active.is_(True))

    if search:
        query = query.filter(model.name.ilike(f"%{search}%"))

    return query.order_by(model.name.asc()).all()


def get_item(db: Session, model, item_id: int):
    return db.query(model).filter(model.id == item_id).first()


def _find_duplicate(db: Session, model, name: str, exclude_id: int | None = None):
    query = db.query(model).filter(func.lower(model.name) == name.lower())

    if exclude_id is not None:
        query = query.filter(model.id != exclude_id)

    return query.first()


def create_item(db: Session, model, name: str):
    if _find_duplicate(db, model, name):
        raise CatalogValidationError(f"'{name}' already exists.")

    item = model(name=name, is_active=True)

    db.add(item)
    db.commit()
    db.refresh(item)

    return item


def update_item(db: Session, model, item_id: int, name: str):
    item = get_item(db, model, item_id)

    if not item:
        return None

    duplicate = _find_duplicate(db, model, name, exclude_id=item_id)

    if duplicate:
        raise CatalogValidationError(f"'{name}' already exists.")

    item.name = name

    db.commit()
    db.refresh(item)

    return item


def _fk_column(model):
    return Book.genre_id if model.__name__ == "Genre" else Book.language_id


def usage_count(db: Session, model, item_id: int) -> int:
    return db.query(Book).filter(_fk_column(model) == item_id).count()


def deactivate_item(db: Session, model, item_id: int):
    item = get_item(db, model, item_id)

    if not item:
        return None

    item.is_active = False

    db.commit()
    db.refresh(item)

    return item


def reactivate_item(db: Session, model, item_id: int):
    item = get_item(db, model, item_id)

    if not item:
        return None

    item.is_active = True

    db.commit()
    db.refresh(item)

    return item


def delete_item(db: Session, model, item_id: int):
    item = get_item(db, model, item_id)

    if not item:
        return False

    count = usage_count(db, model, item_id)

    if count > 0:
        label = "genre" if model.__name__ == "Genre" else "language"

        raise CatalogValidationError(
            f"Cannot delete '{item.name}'. {count} book(s) currently use "
            f"this {label}. Reassign those books to another {label} or "
            f"deactivate it instead."
        )

    db.delete(item)
    db.commit()

    return True
