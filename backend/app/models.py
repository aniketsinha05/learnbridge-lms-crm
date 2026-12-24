from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (CHAR, Enum, ForeignKey, Numeric, SmallInteger, String,
                        Text, UniqueConstraint, func, text)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class User(Base):
    __tablename__ = "users"
    user_id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(190), unique=True)
    password_hash: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(Enum("admin", "mentor", "student", name="user_role"))
    oulad_student_id: Mapped[Optional[int]] = mapped_column(unique=True)
    is_active: Mapped[bool] = mapped_column(server_default=text("1"))


class Course(Base):
    __tablename__ = "courses"
    __table_args__ = (UniqueConstraint("code_module", "code_presentation"),)
    course_id: Mapped[int] = mapped_column(primary_key=True)
    code_module: Mapped[str] = mapped_column(String(10))
    code_presentation: Mapped[str] = mapped_column(String(10))
    length_days: Mapped[Optional[int]]


class Enrolment(Base):
    __tablename__ = "enrolments"
    __table_args__ = (UniqueConstraint("user_id", "course_id"),)
    enrolment_id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"))
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.course_id"))
    mentor_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.user_id"))
    region: Mapped[Optional[str]] = mapped_column(String(60))
    highest_education: Mapped[Optional[str]] = mapped_column(String(60))
    age_band: Mapped[Optional[str]] = mapped_column(String(10))
    prev_attempts: Mapped[Optional[int]]
    studied_credits: Mapped[Optional[int]]
    final_result: Mapped[Optional[str]] = mapped_column(String(20))
    registration_day: Mapped[Optional[int]]
    unregistration_day: Mapped[Optional[int]]


class Assessment(Base):
    __tablename__ = "assessments"
    assessment_id: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.course_id"))
    assessment_type: Mapped[Optional[str]] = mapped_column(String(10))
    due_day: Mapped[Optional[int]]
    weight: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))


class AssessmentResult(Base):
    __tablename__ = "assessment_results"
    assessment_id: Mapped[int] = mapped_column(
        ForeignKey("assessments.assessment_id"), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), primary_key=True)
    submitted_day: Mapped[Optional[int]]
    is_banked: Mapped[Optional[int]] = mapped_column(SmallInteger)
    score: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))


class ActivitySummary(Base):
    __tablename__ = "activity_summary"
    enrolment_id: Mapped[int] = mapped_column(
        ForeignKey("enrolments.enrolment_id"), primary_key=True)
    activity_type: Mapped[str] = mapped_column(String(40), primary_key=True)
    total_clicks: Mapped[int]
    active_days: Mapped[int]


class Lead(Base):
    __tablename__ = "leads"
    lead_id: Mapped[int] = mapped_column(primary_key=True)
    prospect_id: Mapped[Optional[str]] = mapped_column(CHAR(36), unique=True)
    lead_number: Mapped[Optional[int]] = mapped_column(unique=True)
    lead_origin: Mapped[Optional[str]] = mapped_column(String(60))
    lead_source: Mapped[Optional[str]] = mapped_column(String(60))
    converted: Mapped[int] = mapped_column(SmallInteger, server_default=text("0"))
    status: Mapped[str] = mapped_column(String(20), server_default="new")
    total_visits: Mapped[Optional[int]]
    time_on_website: Mapped[Optional[int]]
    page_views_visit: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2))
    last_activity: Mapped[Optional[str]] = mapped_column(String(80))
    country: Mapped[Optional[str]] = mapped_column(String(60))
    city: Mapped[Optional[str]] = mapped_column(String(60))
    specialization: Mapped[Optional[str]] = mapped_column(String(80))
    occupation: Mapped[Optional[str]] = mapped_column(String(60))
    lead_quality: Mapped[Optional[str]] = mapped_column(String(40))
    tags: Mapped[Optional[str]] = mapped_column(String(100))
    converted_user_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.user_id"), unique=True)


class Followup(Base):
    __tablename__ = "followups"
    followup_id: Mapped[int] = mapped_column(primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.lead_id"))
    mentor_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"))
    note: Mapped[Optional[str]] = mapped_column(Text)
    due_date: Mapped[Optional[date]]
    status: Mapped[str] = mapped_column(
        Enum("pending", "done", name="followup_status"), server_default="pending")


class Feedback(Base):
    __tablename__ = "feedback"
    feedback_id: Mapped[int] = mapped_column(primary_key=True)
    enrolment_id: Mapped[int] = mapped_column(ForeignKey("enrolments.enrolment_id"))
    rating: Mapped[Optional[int]] = mapped_column(SmallInteger)
    comment: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
