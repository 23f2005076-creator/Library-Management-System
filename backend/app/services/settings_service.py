from sqlalchemy.orm import Session

from app.models.settings import Settings


def get_settings(db: Session):

    settings = db.query(Settings).first()

    if not settings:

        settings = Settings()

        db.add(settings)

        db.commit()

        db.refresh(settings)

    return settings


def update_settings(db: Session, data):

    settings = get_settings(db)

    settings.library_name = data.library_name
    settings.max_borrow_days = data.max_borrow_days
    settings.max_books = data.max_books
    settings.fine_per_day = data.fine_per_day
    settings.max_renewals = data.max_renewals
    settings.maintenance_mode = data.maintenance_mode

    db.commit()

    db.refresh(settings)

    return settings