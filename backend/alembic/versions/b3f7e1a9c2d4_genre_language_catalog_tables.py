"""genre/language catalog tables

Replaces the free-text books.genre/books.language string columns with
proper genres/languages tables and FK columns, so librarians/admins can
manage the category list without a code change (see app/models/genre.py
and app/models/language.py). Data-preserving: every distinct existing
genre/language string becomes a catalog row, and every book is re-pointed
at the matching row before the old string columns are dropped.

Revision ID: b3f7e1a9c2d4
Revises: a7d3e9f2c4b6
Create Date: 2026-08-23 18:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b3f7e1a9c2d4'
down_revision: Union[str, Sequence[str], None] = 'a7d3e9f2c4b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    bind = op.get_bind()

    # 1. New catalog tables.
    op.create_table(
        'genres',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_genres_name', 'genres', ['name'], unique=True)

    op.create_table(
        'languages',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_languages_name', 'languages', ['name'], unique=True)

    # 2. New FK columns on books - nullable so existing rows aren't
    # touched by the ALTER itself; backfilled explicitly below.
    op.add_column('books', sa.Column('genre_id', sa.Integer(), nullable=True))
    op.add_column('books', sa.Column('language_id', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_books_genre_id', 'books', 'genres', ['genre_id'], ['id'])
    op.create_foreign_key('fk_books_language_id', 'books', 'languages', ['language_id'], ['id'])

    # 3. Create one catalog row per distinct existing string value...
    bind.execute(sa.text(
        "INSERT INTO genres (name, is_active) "
        "SELECT DISTINCT trim(genre), true FROM books "
        "WHERE genre IS NOT NULL AND trim(genre) <> ''"
    ))
    bind.execute(sa.text(
        "INSERT INTO languages (name, is_active) "
        "SELECT DISTINCT trim(language), true FROM books "
        "WHERE language IS NOT NULL AND trim(language) <> ''"
    ))

    # ...then point every book at the matching row.
    bind.execute(sa.text(
        "UPDATE books SET genre_id = genres.id "
        "FROM genres WHERE trim(books.genre) = genres.name"
    ))
    bind.execute(sa.text(
        "UPDATE books SET language_id = languages.id "
        "FROM languages WHERE trim(books.language) = languages.name"
    ))

    # 4. Safety check: every book that had a non-blank genre/language
    # string must now have the matching *_id set. Abort the whole
    # migration (transactional DDL - nothing above is kept) rather than
    # silently drop the old columns over an incomplete mapping.
    unmapped_genre = bind.execute(sa.text(
        "SELECT count(*) FROM books "
        "WHERE genre IS NOT NULL AND trim(genre) <> '' AND genre_id IS NULL"
    )).scalar()
    unmapped_language = bind.execute(sa.text(
        "SELECT count(*) FROM books "
        "WHERE language IS NOT NULL AND trim(language) <> '' AND language_id IS NULL"
    )).scalar()

    if unmapped_genre or unmapped_language:
        raise RuntimeError(
            f"Genre/language migration verification failed: "
            f"{unmapped_genre} book(s) with an unmapped genre, "
            f"{unmapped_language} book(s) with an unmapped language. "
            f"Aborting before dropping the old columns."
        )

    # 5. Only now safe to drop the old free-text columns - one source of
    # truth (the catalog tables) going forward.
    op.drop_column('books', 'genre')
    op.drop_column('books', 'language')


def downgrade() -> None:
    """Downgrade schema."""
    bind = op.get_bind()

    op.add_column('books', sa.Column('genre', sa.String(length=100), nullable=True))
    op.add_column('books', sa.Column('language', sa.String(length=50), nullable=True))

    bind.execute(sa.text(
        "UPDATE books SET genre = genres.name "
        "FROM genres WHERE books.genre_id = genres.id"
    ))
    bind.execute(sa.text(
        "UPDATE books SET language = languages.name "
        "FROM languages WHERE books.language_id = languages.id"
    ))

    op.drop_constraint('fk_books_genre_id', 'books', type_='foreignkey')
    op.drop_constraint('fk_books_language_id', 'books', type_='foreignkey')
    op.drop_column('books', 'genre_id')
    op.drop_column('books', 'language_id')

    op.drop_index('ix_languages_name', table_name='languages')
    op.drop_table('languages')
    op.drop_index('ix_genres_name', table_name='genres')
    op.drop_table('genres')
