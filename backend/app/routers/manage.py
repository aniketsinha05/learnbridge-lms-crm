"""List and edit users, edit courses, assign mentors."""
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app import models as m, schemas as s
from app.database import get_db
from app.routers.crm import find
from app.security import admin_only, hash_password, staff

router = APIRouter()


@router.get("/users", response_model=list[s.UserOut], tags=["users"])
def list_users(role: Optional[Literal["admin", "mentor", "student"]] = None,
               search: Optional[str] = None,
               limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
               user: m.User = Depends(staff), db: Session = Depends(get_db)):
    query = select(m.User).order_by(m.User.user_id)
    if user.role == "mentor":  # mentors see only their own students
        query = query.where(m.User.user_id.in_(
            select(m.Enrolment.user_id).where(m.Enrolment.mentor_id == user.user_id)))
    if role:
        query = query.where(m.User.role == role)
    if search:
        query = query.where(or_(m.User.full_name.contains(search, autoescape=True),
                                m.User.email.contains(search, autoescape=True)))
    return db.scalars(query.limit(limit).offset(offset)).all()


@router.patch("/users/{user_id}", response_model=s.UserOut, tags=["users"])
def update_user(user_id: int, data: s.UserUpdate, admin: m.User = Depends(admin_only),
                db: Session = Depends(get_db)):
    user = find(db, m.User, user_id)
    changes = data.model_dump(exclude_unset=True)
    if user_id == admin.user_id and changes.get("is_active") is False:
        raise HTTPException(422, "You cannot deactivate yourself")
    if "email" in changes:
        changes["email"] = changes["email"].lower()
        if db.scalar(select(m.User).where(m.User.email == changes["email"],
                                          m.User.user_id != user_id)):
            raise HTTPException(409, "Email already registered")
    if "password" in changes:
        password = changes.pop("password")
        if len(password.encode()) > 72:
            raise HTTPException(422, "Password is too long")
        changes["password_hash"] = hash_password(password)
    for field, value in changes.items():
        setattr(user, field, value)
    db.commit()
    return user


@router.patch("/courses/{course_id}", response_model=s.CourseOut,
              dependencies=[Depends(admin_only)], tags=["courses"])
def update_course(course_id: int, data: s.CourseIn, db: Session = Depends(get_db)):
    course = find(db, m.Course, course_id)
    if db.scalar(select(m.Course).where(
            m.Course.code_module == data.code_module,
            m.Course.code_presentation == data.code_presentation,
            m.Course.course_id != course_id)):
        raise HTTPException(409, "Course already exists")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(course, field, value)
    db.commit()
    return course


@router.patch("/enrolments/{enrolment_id}/mentor", response_model=s.EnrolmentOut,
              dependencies=[Depends(admin_only)], tags=["courses"])
def assign_mentor(enrolment_id: int, data: s.MentorIn, db: Session = Depends(get_db)):
    enrolment = find(db, m.Enrolment, enrolment_id)
    if data.mentor_id is not None and find(db, m.User, data.mentor_id).role != "mentor":
        raise HTTPException(422, "That user is not a mentor")
    enrolment.mentor_id = data.mentor_id
    db.commit()
    return enrolment
