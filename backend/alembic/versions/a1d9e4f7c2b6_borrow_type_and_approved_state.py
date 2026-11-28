"""borrow_type column + APPROVED/CANCELLED borrow states

Revision ID: a1d9e4f7c2b6
Revises: f7c3b8e21a4d
Create Date: 2026-08-24 12:00:00.000000

Both physical and e-book borrows now go through the same
member-request -> librarian-approval workflow (see
app/services/borrow_service.py's module docstring for the state
machine). A book can offer both a physical copy and an e-book edition,
so which one a given Borrow row grants is no longer derivable from
Book.is_ebook alone - it has to be its own column.

Existing rows are backfilled from Book.is_ebook (the closest available
signal for historical data, since the distinction didn't exist before
this migration) before the column is made required.
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "a1d9e4f7c2b6"
down_revision = "f7c3b8e21a4d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()

    # Matches the existing convention for this enum (uppercase member
    # names, e.g. 'BORROWED' - see borrowstatus in the DB).
    op.execute("ALTER TYPE borrowstatus ADD VALUE IF NOT EXISTS 'APPROVED'")
    op.execute("ALTER TYPE borrowstatus ADD VALUE IF NOT EXISTS 'CANCELLED'")

    # Unlike create_table(), add_column() does NOT auto-create a bare
    # Enum's Postgres type - it just references the type name and
    # expects it to already exist, so this one does need an explicit
    # create() first (the opposite issue from the genre/language
    # catalog migration, which hit a double-CREATE TYPE from
    # create_table() instead).
    borrow_type = sa.Enum("PHYSICAL", "EBOOK", name="borrowtype")
    borrow_type.create(bind, checkfirst=True)

    op.add_column(
        "borrow_records",
        sa.Column("borrow_type", borrow_type, nullable=True),
    )

    # Backfill from the book's is_ebook flag.
    bind.execute(sa.text("""
        UPDATE borrow_records br
        SET borrow_type = (CASE WHEN b.is_ebook THEN 'EBOOK' ELSE 'PHYSICAL' END)::borrowtype
        FROM books b
        WHERE b.id = br.book_id
    """))

    unmapped = bind.execute(sa.text(
        "SELECT count(*) FROM borrow_records WHERE borrow_type IS NULL"
    )).scalar()

    if unmapped:
        raise RuntimeError(
            f"borrow_type backfill left {unmapped} row(s) unmapped - "
            "aborting before making the column NOT NULL."
        )

    op.alter_column("borrow_records", "borrow_type", nullable=False)


def downgrade() -> None:
    op.drop_column("borrow_records", "borrow_type")

    bind = op.get_bind()
    sa.Enum(name="borrowtype").drop(bind, checkfirst=True)

    # Postgres has no ALTER TYPE ... DROP VALUE for APPROVED/CANCELLED -
    # same limitation noted in the previous migration's downgrade.
