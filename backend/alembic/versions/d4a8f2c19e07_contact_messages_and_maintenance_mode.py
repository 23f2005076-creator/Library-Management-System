"""contact messages table + settings.maintenance_mode

Revision ID: d4a8f2c19e07
Revises: b3f7e1a9c2d4
Create Date: 2026-08-23 18:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "d4a8f2c19e07"
down_revision = "b3f7e1a9c2d4"
branch_labels = None
depends_on = None


contact_category = sa.Enum(
    "BUG_REPORT",
    "BOOK_ISSUE",
    "BORROWING_ISSUE",
    "RESERVATION_ISSUE",
    "EBOOK_ISSUE",
    "ACCOUNT_ISSUE",
    "FINE_ISSUE",
    "OTHER",
    name="contactcategory",
)


def upgrade() -> None:
    # create_table() below creates this ENUM type as part of the column
    # DDL on its own - do not also call contact_category.create()
    # separately, that emits a second CREATE TYPE for the same name and
    # fails with DuplicateObject.
    op.create_table(
        "contact_messages",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("sender_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("subject", sa.String(length=200), nullable=False),
        sa.Column("category", contact_category, nullable=False, server_default="OTHER"),
        sa.Column("message", sa.String(length=4000), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
        ),
    )
    op.create_index(
        "ix_contact_messages_sender_id", "contact_messages", ["sender_id"]
    )

    op.add_column(
        "settings",
        sa.Column(
            "maintenance_mode",
            sa.Boolean(),
            nullable=False,
            server_default="false",
        ),
    )


def downgrade() -> None:
    op.drop_column("settings", "maintenance_mode")

    op.drop_index("ix_contact_messages_sender_id", table_name="contact_messages")
    op.drop_table("contact_messages")

    contact_category.drop(op.get_bind(), checkfirst=True)
