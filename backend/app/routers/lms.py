from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, aliased

from app import models as m, schemas as s
from app.database import get_db
from app.routers.crm import find
from app.security import admin_only, current_user, staff, student_only

router = APIRouter()


@router.get("/courses", response_model=list[s.CourseOut],
            dependencies=[Depends(current_user)], tags=["courses"])
def list_courses(db: Session = Depends(get_db)):
    return db.scalars(select(m.Course).order_by(m.Course.code_module,
                                                m.Course.code_presentation)).all()


@router.post("/courses", response_model=s.CourseOut, status_code=201,
             dependencies=[Depends(admin_only)], tags=["courses"])
def add_course(data: s.CourseIn, db: Session = Depends(get_db)):
    if db.scalar(select(m.Course).where(
            m.Course.code_module == data.code_module,
            m.Course.code_presentation == data.code_presentation)):
        raise HTTPException(409, "Course already exists")
    course = m.Course(**data.model_dump())
    db.add(course)
    db.commit()
    return course


@router.get("/courses/{course_id}/enrolments", response_model=list[s.EnrolmentOut],
            dependencies=[Depends(staff)], tags=["courses"])
def course_enrolments(course_id: int, user: m.User = Depends(staff),
                      limit: int = Query(50, ge=1, le=200),
                      offset: int = Query(0, ge=0), db: Session = Depends(get_db)):
    find(db, m.Course, course_id)
    mentor = aliased(m.User)
    query = (select(m.Enrolment, m.User.full_name, mentor.full_name)
             .join(m.User, m.User.user_id == m.Enrolment.user_id)
             .outerjoin(mentor, mentor.user_id == m.Enrolment.mentor_id)
             .where(m.Enrolment.course_id == course_id)
             .order_by(m.Enrolment.enrolment_id))
    if user.role == "mentor":
        query = query.where(m.Enrolment.mentor_id == user.user_id)
    return [s.EnrolmentOut.model_validate(e).model_copy(
                update={"student_name": student, "mentor_name": name})
            for e, student, name in db.execute(query.limit(limit).offset(offset))]


@router.post("/enrolments", response_model=s.EnrolmentOut, status_code=201,
             dependencies=[Depends(admin_only)], tags=["courses"])
def enrol(data: s.EnrolmentIn, db: Session = Depends(get_db)):
    if find(db, m.User, data.user_id).role != "student":
        raise HTTPException(422, "Only students can be enrolled")
    find(db, m.Course, data.course_id)
    if db.scalar(select(m.Enrolment).where(
            m.Enrolment.user_id == data.user_id,
            m.Enrolment.course_id == data.course_id)):
        raise HTTPException(409, "Already enrolled")
    enrolment = m.Enrolment(**data.model_dump())
    db.add(enrolment)
    db.commit()
    return enrolment


def check_access(db: Session, user: m.User, student_id: int):
    """404 unless this is a student the signed-in staff member may see."""
    if find(db, m.User, student_id).role != "student" or (
            user.role == "mentor" and not db.scalar(select(m.Enrolment.enrolment_id).where(
                m.Enrolment.user_id == student_id,
                m.Enrolment.mentor_id == user.user_id).limit(1))):
        raise HTTPException(404, "Student not found")


def progress_for(db: Session, user_id: int,
                 mentor_id: int | None = None) -> list[s.Progress]:
    query = (
        select(m.Enrolment, m.Course)
        .join(m.Course, m.Course.course_id == m.Enrolment.course_id)
        .where(m.Enrolment.user_id == user_id))
    if mentor_id:
        query = query.where(m.Enrolment.mentor_id == mentor_id)
    rows = db.execute(query).all()
    result = []
    for enrolment, course in rows:
        score = db.scalar(
            select(func.avg(m.AssessmentResult.score))
            .join(m.Assessment,
                  m.Assessment.assessment_id == m.AssessmentResult.assessment_id)
            .where(m.AssessmentResult.user_id == user_id,
                   m.Assessment.course_id == course.course_id))
        clicks = db.scalar(
            select(func.sum(m.ActivitySummary.total_clicks))
            .where(m.ActivitySummary.enrolment_id == enrolment.enrolment_id))
        result.append(s.Progress(
            enrolment_id=enrolment.enrolment_id,
            course=f"{course.code_module} {course.code_presentation}",
            final_result=enrolment.final_result,
            average_score=None if score is None else round(float(score), 2),
            total_clicks=int(clicks or 0)))
    return result


@router.get("/me/progress", response_model=list[s.Progress], tags=["progress"])
def my_progress(user: m.User = Depends(student_only), db: Session = Depends(get_db)):
    return progress_for(db, user.user_id)


@router.get("/students/{user_id}/progress", response_model=list[s.Progress],
            tags=["progress"])
def student_progress(user_id: int, user: m.User = Depends(staff),
                     db: Session = Depends(get_db)):
    check_access(db, user, user_id)
    return progress_for(db, user_id, user.user_id if user.role == "mentor" else None)


def scores_for(db: Session, user_id: int, mentor_id: int | None = None):
    query = (select(m.Assessment, m.AssessmentResult, m.Course)
             .join(m.AssessmentResult,
                   m.AssessmentResult.assessment_id == m.Assessment.assessment_id)
             .join(m.Course, m.Course.course_id == m.Assessment.course_id)
             .where(m.AssessmentResult.user_id == user_id)
             .order_by(m.Course.course_id, m.Assessment.due_day))
    if mentor_id:
        query = query.join(m.Enrolment, (m.Enrolment.course_id == m.Course.course_id)
                           & (m.Enrolment.user_id == user_id)
                           ).where(m.Enrolment.mentor_id == mentor_id)
    return [s.Score(assessment_id=a.assessment_id,
                    course=f"{c.code_module} {c.code_presentation}",
                    assessment_type=a.assessment_type, weight=a.weight,
                    submitted_day=r.submitted_day, score=r.score)
            for a, r, c in db.execute(query)]


@router.get("/me/scores", response_model=list[s.Score], tags=["progress"])
def my_scores(user: m.User = Depends(student_only), db: Session = Depends(get_db)):
    return scores_for(db, user.user_id)


@router.get("/students/{user_id}/scores", response_model=list[s.Score],
            tags=["progress"])
def student_scores(user_id: int, user: m.User = Depends(staff),
                   db: Session = Depends(get_db)):
    check_access(db, user, user_id)
    return scores_for(db, user_id, user.user_id if user.role == "mentor" else None)


@router.post("/feedback", response_model=s.FeedbackOut, status_code=201,
             tags=["feedback"])
def add_feedback(data: s.FeedbackIn, user: m.User = Depends(student_only),
                 db: Session = Depends(get_db)):
    enrolment = db.get(m.Enrolment, data.enrolment_id)
    if not enrolment or enrolment.user_id != user.user_id:
        raise HTTPException(404, "Enrolment not found")
    feedback = m.Feedback(**data.model_dump())
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback


@router.get("/feedback", response_model=list[s.FeedbackOut], tags=["feedback"])
def list_feedback(user: m.User = Depends(staff), limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
                  db: Session = Depends(get_db)):
    query = select(m.Feedback).order_by(m.Feedback.feedback_id.desc())
    if user.role == "mentor":
        query = query.join(m.Enrolment, m.Enrolment.enrolment_id == m.Feedback.enrolment_id
                           ).where(m.Enrolment.mentor_id == user.user_id)
    return db.scalars(query.limit(limit).offset(offset)).all()
