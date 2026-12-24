"""add user active flag, lead status and enrolment mentor

Revision ID: 0002
Revises: 0001
"""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("is_active", sa.Boolean(), nullable=False,
                                     server_default=sa.text("1")))
    op.add_column("leads", sa.Column("status", sa.String(20), nullable=False,
                                     server_default="new"))
    op.add_column("enrolments", sa.Column("mentor_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_enrolments_mentor_id", "enrolments", "users",
                          ["mentor_id"], ["user_id"])

    # Fill in values for data that is already loaded
    op.execute("UPDATE leads SET status = 'contacted' "
               "WHERE lead_id IN (SELECT lead_id FROM followups)")
    op.execute("UPDATE leads SET status = 'converted' WHERE converted = 1")
    db = op.get_bind()
    mentors = db.execute(sa.text(
        "SELECT user_id FROM users WHERE role = 'mentor' ORDER BY user_id")).scalars().all()
    for i, mentor in enumerate(mentors):
        db.execute(sa.text("UPDATE enrolments SET mentor_id = :m "
                           "WHERE MOD(enrolment_id, :n) = :i"),
                   {"m": mentor, "n": len(mentors), "i": i})


def downgrade():
    op.drop_constraint("fk_enrolments_mentor_id", "enrolments", type_="foreignkey")
    op.drop_column("enrolments", "mentor_id")
    op.drop_column("leads", "status")
    op.drop_column("users", "is_active")
