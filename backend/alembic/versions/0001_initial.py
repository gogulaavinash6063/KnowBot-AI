"""initial schema

Revision ID: 0001
Revises:
"""
import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

TS = lambda: sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False)  # noqa: E731
FK = lambda col, target, **kw: sa.Column(col, sa.Integer, sa.ForeignKey(target, ondelete=kw.pop("ondelete", "CASCADE")), **kw)  # noqa: E731


def upgrade() -> None:
    op.create_table("users", sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("first_name", sa.String(100), nullable=False), sa.Column("last_name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(255), nullable=False), sa.Column("password_hash", sa.String(255), nullable=False), TS())
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table("knowledge_bases", sa.Column("id", sa.Integer, primary_key=True), FK("user_id", "users.id", nullable=False),
        sa.Column("name", sa.String(150), nullable=False), sa.Column("description", sa.Text, nullable=False, server_default=""),
        sa.Column("status", sa.String(20), nullable=False, server_default="ready"), TS())
    op.create_index("ix_knowledge_bases_user_id", "knowledge_bases", ["user_id"])

    op.create_table("knowledge_sources", sa.Column("id", sa.Integer, primary_key=True), FK("user_id", "users.id", nullable=False),
        FK("kb_id", "knowledge_bases.id", nullable=False), sa.Column("type", sa.String(20), nullable=False),
        sa.Column("name", sa.String(255), nullable=False), sa.Column("url", sa.String(2048)),
        sa.Column("status", sa.String(20), nullable=False, server_default="pending"),
        sa.Column("progress", sa.Integer, nullable=False, server_default="0"), TS())
    op.create_index("ix_knowledge_sources_user_id", "knowledge_sources", ["user_id"])
    op.create_index("ix_knowledge_sources_kb_id", "knowledge_sources", ["kb_id"])

    op.create_table("documents", sa.Column("id", sa.Integer, primary_key=True), FK("user_id", "users.id", nullable=False),
        FK("source_id", "knowledge_sources.id", nullable=False, unique=True), sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("content_type", sa.String(120)), sa.Column("size", sa.Integer, nullable=False),
        sa.Column("stored_path", sa.String(500), nullable=False), TS())
    op.create_index("ix_documents_user_id", "documents", ["user_id"])

    op.create_table("conversations", sa.Column("id", sa.Integer, primary_key=True), FK("user_id", "users.id", nullable=False),
        FK("kb_id", "knowledge_bases.id", ondelete="SET NULL"), sa.Column("title", sa.String(255), nullable=False), TS(),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_conversations_user_id", "conversations", ["user_id"])

    op.create_table("messages", sa.Column("id", sa.Integer, primary_key=True), FK("conversation_id", "conversations.id", nullable=False),
        sa.Column("role", sa.String(10), nullable=False), sa.Column("content", sa.Text, nullable=False),
        sa.Column("status", sa.String(30)), sa.Column("sources", sa.JSON, nullable=False, server_default="[]"), TS())
    op.create_index("ix_messages_conversation_id", "messages", ["conversation_id"])

    op.create_table("feedback", sa.Column("id", sa.Integer, primary_key=True), FK("message_id", "messages.id", nullable=False),
        FK("user_id", "users.id", nullable=False), sa.Column("helpful", sa.Boolean, nullable=False), sa.Column("comment", sa.Text), TS(),
        sa.UniqueConstraint("message_id", "user_id"))


def downgrade() -> None:
    for t in ("feedback", "messages", "conversations", "documents", "knowledge_sources", "knowledge_bases", "users"):
        op.drop_table(t)
