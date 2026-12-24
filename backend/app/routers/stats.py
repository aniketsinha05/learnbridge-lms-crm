from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import models as m
from app.database import get_db
from app.security import staff

router = APIRouter()


@router.get("/stats", dependencies=[Depends(staff)], tags=["dashboard"])
def stats(db: Session = Depends(get_db)):
    rows = db.execute(
        select(func.coalesce(m.Lead.lead_source, "Unknown").label("source"),
               func.count(), func.sum(m.Lead.converted))
        .group_by("source").order_by(func.count().desc())).all()
    rating = db.scalar(select(func.avg(m.Feedback.rating)))
    return {
        "leads": sum(n for _, n, _ in rows),
        "converted": sum(int(c) for _, _, c in rows),
        "students": db.scalar(select(func.count(func.distinct(m.Enrolment.user_id)))),
        "courses": db.scalar(select(func.count()).select_from(m.Course)),
        "rating": None if rating is None else round(float(rating), 1),
        "sources": [{"source": s, "leads": n, "converted": int(c)} for s, n, c in rows[:6]],
    }
