from typing import List

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.database.database import get_db

from app.dependencies.auth import get_current_user

from app.models.user import User

from app.schemas.notification import NotificationResponse

from app.services.notification_service import (

    get_user_notifications,

    mark_notification_read,

    mark_all_notifications_read,

    NotificationAccessError,

)

router = APIRouter()


@router.get(

    "/me",

    response_model=List[NotificationResponse]

)

def my_notifications(

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    return get_user_notifications(

        db,

        current_user.id

    )


@router.put(

    "/read/{notification_id}",

    response_model=NotificationResponse

)

def read_notification(

    notification_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    try:

        return mark_notification_read(

            db,

            notification_id,

            current_user.id

        )

    except NotificationAccessError as e:

        raise HTTPException(

            status_code=403,

            detail=str(e)

        )

    except ValueError as e:

        raise HTTPException(

            status_code=404,

            detail=str(e)

        )


@router.put(

    "/read-all",

    response_model=List[NotificationResponse]

)

def read_all_notifications(

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    return mark_all_notifications_read(

        db,

        current_user.id

    )