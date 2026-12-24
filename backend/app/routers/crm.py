import uuid
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models as m, schemas as s
from app.database import get_db
from app.routers.auth import make_user
from app.security import admin_only, staff

router = APIRouter()


def find(db, model, key, **options):
    row = db.get(model, key, **options)
    if not row:
        raise HTTPException(404, f"{model.__name__} not found")
    return row


@router.get("/leads", response_model=list[s.LeadOut],
            dependencies=[Depends(staff)], tags=["leads"])
def list_leads(converted: Optional[bool] = None, source: Optional[str] = None,
               status: Optional[str] = None,
               limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
               db: Session = Depends(get_db)):
    query = select(m.Lead).order_by(m.Lead.lead_id.desc())
    if converted is not None:
        query = query.where(m.Lead.converted == int(converted))
    if source:
        query = query.where(m.Lead.lead_source == source)
    if status:
        query = query.where(m.Lead.status == status)
    return db.scalars(query.limit(limit).offset(offset)).all()


@router.get("/leads/{lead_id}", response_model=s.LeadOut,
            dependencies=[Depends(staff)], tags=["leads"])
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    return find(db, m.Lead, lead_id)


@router.post("/leads", response_model=s.LeadOut, status_code=201,
             dependencies=[Depends(staff)], tags=["leads"])
def add_lead(data: s.LeadIn, db: Session = Depends(get_db)):
    lead = m.Lead(prospect_id=str(uuid.uuid4()), **data.model_dump())
    db.add(lead)
    db.commit()
    return lead


@router.patch("/leads/{lead_id}", response_model=s.LeadOut,
              dependencies=[Depends(staff)], tags=["leads"])
def update_lead(lead_id: int, data: s.LeadIn, db: Session = Depends(get_db)):
    lead = find(db, m.Lead, lead_id)
    if lead.converted and "status" in data.model_fields_set:
        raise HTTPException(409, "A converted lead's status cannot change")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(lead, field, value)
    db.commit()
    return lead


@router.post("/leads/{lead_id}/convert", response_model=s.EnrolmentOut,
             status_code=201, dependencies=[Depends(admin_only)], tags=["leads"])
def convert_lead(lead_id: int, data: s.ConvertIn, db: Session = Depends(get_db)):
    lead = find(db, m.Lead, lead_id, with_for_update=True)
    if lead.converted:
        raise HTTPException(409, "Lead is already converted")
    find(db, m.Course, data.course_id)
    user = make_user(db, data, "student")
    enrolment = m.Enrolment(user_id=user.user_id, course_id=data.course_id)
    lead.converted, lead.converted_user_id = 1, user.user_id
    lead.status = "converted"
    db.add(enrolment)
    db.commit()
    return enrolment


@router.get("/followups", response_model=list[s.FollowupOut],
            dependencies=[Depends(staff)], tags=["followups"])
def list_followups(status: Optional[Literal["pending", "done"]] = None,
                   lead_id: Optional[int] = None,
                   limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
                   db: Session = Depends(get_db)):
    query = select(m.Followup).order_by(m.Followup.due_date, m.Followup.followup_id)
    if status:
        query = query.where(m.Followup.status == status)
    if lead_id:
        query = query.where(m.Followup.lead_id == lead_id)
    return db.scalars(query.limit(limit).offset(offset)).all()


@router.post("/followups", response_model=s.FollowupOut, status_code=201,
             tags=["followups"])
def add_followup(data: s.FollowupIn, user: m.User = Depends(staff),
                 db: Session = Depends(get_db)):
    find(db, m.Lead, data.lead_id)
    followup = m.Followup(mentor_id=user.user_id, **data.model_dump())
    db.add(followup)
    db.commit()
    return followup


@router.patch("/followups/{followup_id}", response_model=s.FollowupOut,
              dependencies=[Depends(staff)], tags=["followups"])
def update_followup(followup_id: int, data: s.FollowupUpdate,
                    db: Session = Depends(get_db)):
    followup = find(db, m.Followup, followup_id)
    followup.status = data.status
    db.commit()
    return followup
