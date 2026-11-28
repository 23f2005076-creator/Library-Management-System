"""add ebook content hash and book active flag

Revision ID: f2a6c1e8d3b5
Revises: 910b358fbe2a
Create Date: 2026-08-23 16:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f2a6c1e8d3b5'
down_revision: Union[str, Sequence[str], None] = '910b358fbe2a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('books', sa.Column('ebook_content_hash', sa.String(length=64), nullable=True))
    op.add_column('books', sa.Column('is_active', sa.Boolean(), server_default='true', nullable=False))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('books', 'is_active')
    op.drop_column('books', 'ebook_content_hash')
