"""backfill membership_id for existing users

Revision ID: b8e2c5a91f34
Revises: a1d9e4f7c2b6
Create Date: 2026-08-24 12:30:00.000000

users.membership_id has existed in the schema since early on but was
never actually populated or used anywhere - the Librarian "Issue
Books" staff-assisted circulation flow now needs it as the primary
lookup key for a member arriving in person, so every existing user
needs a real value (new users get one at registration time - see
app/services/auth_service.py:register_user).

Format matches what's already used for new registrations: 'M' + the
user's id, zero-padded to 4 digits (e.g. M0002).
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "b8e2c5a91f34"
down_revision = "a1d9e4f7c2b6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()

    bind.execute(sa.text("""
        UPDATE users
        SET membership_id = 'M' || lpad(id::text, 4, '0')
        WHERE membership_id IS NULL
    """))


def downgrade() -> None:
    # Data-only backfill - nothing structural to undo, and blanking the
    # column back out would just recreate the original gap for no
    # benefit.
    pass
