"""add max_renewals to settings

Revision ID: b9926d2d7d42
Revises: 9ca759dc1be2
Create Date: 2026-08-19 20:38:42.080422

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b9926d2d7d42'
down_revision: Union[str, Sequence[str], None] = '9ca759dc1be2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        'settings',
        sa.Column('max_renewals', sa.Integer(), nullable=False, server_default='1')
    )
    op.alter_column('settings', 'max_renewals', server_default=None)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('settings', 'max_renewals')
