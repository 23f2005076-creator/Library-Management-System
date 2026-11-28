"""borrow request/return workflow - new BorrowStatus values, nullable due_date, return_requested

Revision ID: f7c3b8e21a4d
Revises: d4a8f2c19e07
Create Date: 2026-08-24 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "f7c3b8e21a4d"
down_revision = "d4a8f2c19e07"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Matches the existing convention for this enum (uppercase member
    # names, e.g. 'BORROWED' - see borrowstatus in the DB, not the
    # lowercase .value the Python enum exposes over the API).
    op.execute("ALTER TYPE borrowstatus ADD VALUE IF NOT EXISTS 'PENDING_APPROVAL'")
    op.execute("ALTER TYPE borrowstatus ADD VALUE IF NOT EXISTS 'REJECTED'")

    op.alter_column(
        "borrow_records",
        "due_date",
        existing_type=sa.DateTime(timezone=True),
        nullable=True,
    )

    op.add_column(
        "borrow_records",
        sa.Column(
            "return_requested",
            sa.Boolean(),
            nullable=False,
            server_default="false",
        ),
    )


def downgrade() -> None:
    op.drop_column("borrow_records", "return_requested")

    op.alter_column(
        "borrow_records",
        "due_date",
        existing_type=sa.DateTime(timezone=True),
        nullable=False,
    )

    # Postgres has no ALTER TYPE ... DROP VALUE - removing
    # PENDING_APPROVAL/REJECTED from borrowstatus would require rebuilding
    # the type from scratch (rename old, create new, migrate column,
    # drop old), which is only safe if no row uses either value. Left
    # as a manual step since this app has no automated rollback path
    # that verifies that precondition.
    pass
