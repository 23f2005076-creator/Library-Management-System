from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Boolean
from sqlalchemy import DateTime
from sqlalchemy import Enum
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database.database import Base
from app.models.enums import ContactCategory


class ContactMessage(Base):
    """A support message from a member/librarian to the admin team (see
    app.dependencies.roles.get_current_member_or_librarian - admins are
    the recipients, not senders, so they're excluded from creating
    these). sender_id always comes from the authenticated token, never
    from the request body.
    """

    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)

    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    subject = Column(String(200), nullable=False)

    category = Column(Enum(ContactCategory), nullable=False, default=ContactCategory.OTHER)

    message = Column(String(4000), nullable=False)

    is_read = Column(Boolean, nullable=False, default=False, server_default="false")

    read_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    sender = relationship("User")
