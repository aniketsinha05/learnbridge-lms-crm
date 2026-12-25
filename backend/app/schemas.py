from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserOut(Out):
    user_id: int
    full_name: str
    email: str
    role: str
    is_active: bool


class NewUser(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class UserIn(NewUser):
    role: Literal["admin", "mentor", "student"]


class UserUpdate(BaseModel):
    full_name: str = Field(None, min_length=2, max_length=120)
    email: EmailStr = None
    password: str = Field(None, min_length=8, max_length=72)
    is_active: bool = None


class LeadIn(BaseModel):
    status: Literal["new", "contacted", "qualified", "lost"] = "new"
    lead_origin: Optional[str] = Field(None, max_length=60)
    lead_source: Optional[str] = Field(None, max_length=60)
    country: Optional[str] = Field(None, max_length=60)
    city: Optional[str] = Field(None, max_length=60)
    specialization: Optional[str] = Field(None, max_length=80)
    occupation: Optional[str] = Field(None, max_length=60)
    lead_quality: Optional[str] = Field(None, max_length=40)
    tags: Optional[str] = Field(None, max_length=100)


class LeadOut(LeadIn, Out):
    lead_id: int
    status: str
    converted: int
    total_visits: Optional[int]
    time_on_website: Optional[int]
    converted_user_id: Optional[int]


class ConvertIn(NewUser):
    course_id: int


class FollowupIn(BaseModel):
    lead_id: int
    note: str = Field(min_length=1, max_length=2000)
    due_date: Optional[date] = None


class FollowupUpdate(BaseModel):
    status: Literal["pending", "done"]


class FollowupOut(Out):
    followup_id: int
    lead_id: int
    mentor_id: int
    note: Optional[str]
    due_date: Optional[date]
    status: str


class CourseIn(BaseModel):
    code_module: str = Field(min_length=1, max_length=10)
    code_presentation: str = Field(min_length=1, max_length=10)
    length_days: Optional[int] = Field(None, gt=0)


class CourseOut(CourseIn, Out):
    course_id: int


class EnrolmentIn(BaseModel):
    user_id: int
    course_id: int


class MentorIn(BaseModel):
    mentor_id: Optional[int]


class Score(Out):
    assessment_id: int
    course: str
    assessment_type: Optional[str]
    weight: Optional[float]
    submitted_day: Optional[int]
    score: Optional[float]


class EnrolmentOut(Out):
    student_name: Optional[str] = None
    mentor_name: Optional[str] = None
    mentor_id: Optional[int]
    enrolment_id: int
    user_id: int
    course_id: int
    final_result: Optional[str]


class Progress(BaseModel):
    enrolment_id: int
    course: str
    final_result: Optional[str]
    average_score: Optional[float]
    total_clicks: int


class FeedbackIn(BaseModel):
    enrolment_id: int
    rating: int = Field(ge=1, le=5)
    comment: str = Field("", max_length=2000)


class FeedbackOut(Out):
    feedback_id: int
    enrolment_id: int
    rating: Optional[int]
    comment: Optional[str]
    created_at: datetime
