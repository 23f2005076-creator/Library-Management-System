"""add reviews table, borrow.reminder_sent, and fuzzy search support

Revision ID: d4b2c8f1a6e3
Revises: c3f4a1d9e7b2
Create Date: 2026-08-20 13:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd4b2c8f1a6e3'
down_revision: Union[str, Sequence[str], None] = 'c3f4a1d9e7b2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    op.add_column(
        'borrow_records',
        sa.Column(
            'reminder_sent',
            sa.Boolean(),
            nullable=False,
            server_default=sa.false()
        )
    )
    op.alter_column('borrow_records', 'reminder_sent', server_default=None)

    op.create_table(
        'reviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('book_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('rating', sa.Integer(), nullable=False),
        sa.Column('comment', sa.String(length=1000), nullable=True),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=True
        ),
        sa.ForeignKeyConstraint(['book_id'], ['books.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('book_id', 'user_id', name='uq_review_book_user'),
        sa.CheckConstraint(
            'rating >= 1 AND rating <= 5',
            name='ck_review_rating_range'
        ),
    )
    op.create_index(
        op.f('ix_reviews_id'), 'reviews', ['id'], unique=False
    )

    # Fuzzy/typo-tolerant search support.
    op.execute('CREATE EXTENSION IF NOT EXISTS pg_trgm')
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_books_title_trgm '
        'ON books USING gin (title gin_trgm_ops)'
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_books_author_trgm '
        'ON books USING gin (author gin_trgm_ops)'
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.execute('DROP INDEX IF EXISTS ix_books_author_trgm')
    op.execute('DROP INDEX IF EXISTS ix_books_title_trgm')

    op.drop_index(op.f('ix_reviews_id'), table_name='reviews')
    op.drop_table('reviews')

    op.drop_column('borrow_records', 'reminder_sent')
