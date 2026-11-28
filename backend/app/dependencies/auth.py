from fastapi import Depends
from fastapi import HTTPException
from fastapi.security import HTTPBearer
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.core.security import decode_access_token
from app.models.user import User
from app.models.settings import Settings
from app.models.enums import UserRole

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    payload = decode_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid Token"
        )

    email = payload.get("sub")

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    if not user.is_active:
        # Deactivation must take effect immediately, not just at the next
        # login - an already-issued token would otherwise stay valid
        # against every endpoint until it naturally expires.
        raise HTTPException(
            status_code=401,
            detail="This account has been deactivated."
        )

    if user.role != UserRole.ADMIN:
        # Same idea as deactivation above: enabling maintenance mode must
        # end every member/librarian session immediately, not just block
        # new logins - the frontend force-logs-out on a 401 from any
        # authenticated request (see api/axios.js), so the very next
        # request an already-signed-in member/librarian makes ends
        # their session. Admin is exempt so they can turn it back off.
        settings = db.query(Settings).first()

        if settings and settings.maintenance_mode:
            raise HTTPException(
                status_code=401,
                detail="The library is currently under maintenance. You have been signed out.",
            )

    return user