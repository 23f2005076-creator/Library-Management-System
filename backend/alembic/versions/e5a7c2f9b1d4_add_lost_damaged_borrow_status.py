"""add LOST/DAMAGED to borrowstatus, book.replacement_cost, settings.lost_book_fine_default

Revision ID: e5a7c2f9b1d4
Revises: d4b2c8f1a6e3
Create Date: 2026-08-21 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e5a7c2f9b1d4'
down_revision: Union[str, Sequence[str], None] = 'd4b2c8f1a6e3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("ALTER TYPE borrowstatus ADD VALUE IF NOT EXISTS 'LOST'")
    op.execute("ALTER TYPE borrowstatus ADD VALUE IF NOT EXISTS 'DAMAGED'")

    op.add_column(
        'books',
        sa.Column('replacement_cost', sa.Float(), nullable=True)
    )

    op.add_column(
        'settings',
        sa.Column(
            'lost_book_fine_default',
            sa.Float(),
            nullable=False,
            server_default='500'
        )
    )
    op.alter_column('settings', 'lost_book_fine_default', server_default=None)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('settings', 'lost_book_fine_default')
    op.drop_column('books', 'replacement_cost')
    # Postgres does not support removing a value from an enum type.
