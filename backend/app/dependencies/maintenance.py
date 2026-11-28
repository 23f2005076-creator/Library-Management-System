from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.settings import Settings


def block_new_circulation_during_maintenance(db: Session = Depends(get_db)):
    """Rejects *new* circulation (borrow/reserve) while maintenance mode
    is on, for every role - including staff issuing a borrow on a
    member's behalf. Deliberately not applied to returns, renewals,
    lost/damaged handling, or reading an already-borrowed e-book: those
    resolve or continue a loan that already exists rather than creating
    new circulation, and maintenance mode must never trap someone with
    a book they can no longer return.
    """

    settings = db.query(Settings).first()

    if settings and settings.maintenance_mode:
        raise HTTPException(
            status_code=503,
            detail=(
                "The library is currently under maintenance. New borrowing "
                "and reservations are temporarily paused - please try again "
                "later."
            ),
        )
