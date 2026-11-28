"""add REJECTED to reservationstatus enum

Revision ID: c3f4a1d9e7b2
Revises: b9926d2d7d42
Create Date: 2026-08-20 12:45:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c3f4a1d9e7b2'
down_revision: Union[str, Sequence[str], None] = 'b9926d2d7d42'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("ALTER TYPE reservationstatus ADD VALUE IF NOT EXISTS 'REJECTED'")


def downgrade() -> None:
    """Downgrade schema."""
    # Postgres does not support removing a value from an enum type.
    pass
