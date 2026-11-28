"""add is_premium to books

Revision ID: 910b358fbe2a
Revises: ee58041cda39
Create Date: 2026-08-22 23:58:21.224702

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '910b358fbe2a'
down_revision: Union[str, Sequence[str], None] = 'ee58041cda39'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('books', sa.Column('is_premium', sa.Boolean(), server_default='false', nullable=False))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('books', 'is_premium')
