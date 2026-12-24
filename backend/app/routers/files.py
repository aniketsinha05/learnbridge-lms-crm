"""CSV uploads (admin) and the Excel report (admin, mentor)."""
import io
import re
import uuid

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import Response
from openpyxl import Workbook
from openpyxl.styles import Font
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app import models as m
from app.database import get_db
from app.security import admin_only, staff

router = APIRouter()
MAX_BYTES = 5 * 1024 * 1024

# Upload headers (same as the Kaggle file) -> column names
LEAD_TEXT = {
    "Lead Origin": "lead_origin", "Lead Source": "lead_source",
    "Last Activity": "last_activity", "Country": "country", "City": "city",
    "Specialization": "specialization",
    "What is your current occupation": "occupation",
    "Lead Quality": "lead_quality", "Tags": "tags",
}
LEAD_NUMBERS = {
    "TotalVisits": "total_visits",
    "Total Time Spent on Website": "time_on_website",
}


def read_csv(file: UploadFile, required: set[str]) -> list[dict]:
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File is larger than 5 MB")
    try:
        df = pd.read_csv(io.BytesIO(data), dtype=str, keep_default_na=False,
                         encoding="utf-8-sig")
    except (ValueError, UnicodeDecodeError):
        raise HTTPException(422, "Could not read the file as a UTF-8 CSV")
    missing = required - set(df.columns)
    if missing:
        raise HTTPException(422, f"Missing columns: {', '.join(sorted(missing))}")
    return df.to_dict("records")


def whole(value: str, name: str, low: int = 0, high: int = 2_147_483_647) -> int:
    """Turn '3' or '3.0' into 3; reject anything else."""
    match = re.fullmatch(r"(\d{1,10})(\.0+)?", value.strip())
    if not match or not low <= int(match[1]) <= high:
        raise ValueError(f"{name} must be a whole number from {low} to {high}")
    return int(match[1])


def report(added: int, rejected: list[dict]) -> dict:
    return {"added": added, "rejected_count": len(rejected), "rejected": rejected}


@router.post("/uploads/leads", dependencies=[Depends(admin_only)], tags=["uploads"])
def upload_leads(file: UploadFile, db: Session = Depends(get_db)):
    rows = read_csv(file, {"Lead Number"})
    numbers = set(db.scalars(select(m.Lead.lead_number)))
    prospects = set(db.scalars(select(m.Lead.prospect_id)))
    leads, rejected = [], []

    for line, row in enumerate(rows, start=2):  # line 1 is the header
        try:
            if not row["Lead Number"].strip():
                raise ValueError("Lead Number is missing")
            number = whole(row["Lead Number"], "Lead Number", 1)
            prospect = row.get("Prospect ID", "").strip().lower() or str(uuid.uuid4())
            if len(prospect) > 36:
                raise ValueError("Prospect ID is longer than 36 characters")
            if number in numbers or prospect in prospects:
                raise ValueError("Duplicate lead")
            converted = row.get("Converted", "").strip() or "0"
            lead = dict(lead_number=number, prospect_id=prospect,
                        converted=whole(converted, "Converted", 0, 1))
            lead["status"] = "converted" if lead["converted"] else "new"
            for header, column in LEAD_TEXT.items():
                value = row.get(header, "").strip()
                if value.lower() in ("", "select"):
                    continue
                if len(value) > m.Lead.__table__.c[column].type.length:
                    raise ValueError(f"{header} is too long")
                lead[column] = "Google" if value == "google" else value
            for header, column in LEAD_NUMBERS.items():
                if row.get(header, "").strip():
                    lead[column] = whole(row[header], header)
            views = row.get("Page Views Per Visit", "").strip()
            if views:
                if not re.fullmatch(r"\d{1,4}(\.\d+)?", views):
                    raise ValueError("Page Views Per Visit must be a number")
                lead["page_views_visit"] = round(float(views), 2)
        except ValueError as error:
            rejected.append({"line": line, "reason": str(error)})
            continue
        numbers.add(number)
        prospects.add(prospect)
        leads.append(m.Lead(**lead))

    db.add_all(leads)
    db.commit()
    return report(len(leads), rejected)


def clean_text(text: str) -> str:
    text = re.sub(r"</?[a-zA-Z][^<>]*>", " ", text)  # HTML tags
    return " ".join(text.split())  # extra spaces and line breaks


@router.post("/uploads/feedback", dependencies=[Depends(admin_only)], tags=["uploads"])
def upload_feedback(file: UploadFile, db: Session = Depends(get_db)):
    rows = read_csv(file, {"enrolment_id", "rating", "comment"})
    enrolments = set(db.scalars(select(m.Enrolment.enrolment_id)))
    seen = {(e, c or "") for e, c in
            db.execute(select(m.Feedback.enrolment_id, m.Feedback.comment))}
    items, rejected = [], []

    for line, row in enumerate(rows, start=2):
        try:
            enrolment = whole(row["enrolment_id"], "enrolment_id", 1)
            rating = whole(row["rating"], "rating", 1, 5)
            comment = clean_text(row["comment"])
            if enrolment not in enrolments:
                raise ValueError("Enrolment does not exist")
            if len(comment) > 2000:
                raise ValueError("Comment is longer than 2000 characters")
            if (enrolment, comment) in seen:
                raise ValueError("Duplicate feedback")
        except ValueError as error:
            rejected.append({"line": line, "reason": str(error)})
            continue
        seen.add((enrolment, comment))
        items.append(m.Feedback(enrolment_id=enrolment, rating=rating, comment=comment))

    db.add_all(items)
    db.commit()
    return report(len(items), rejected)


def add_sheet(book: Workbook, title: str, header: list[str], rows: list[list],
              percent: tuple[int, ...] = ()):
    sheet = book.create_sheet(title)
    sheet.append(header)
    for row in rows:
        sheet.append(row)
        for cell in sheet[sheet.max_row]:
            if cell.data_type == "f":  # uploaded text starting with "=" stays text
                cell.data_type = "s"
        for column in percent:
            sheet.cell(sheet.max_row, column).number_format = "0.0%"
    for cell in sheet[1]:
        cell.font = Font(bold=True)
        sheet.column_dimensions[cell.column_letter].width = 22
    sheet.freeze_panes = "A2"


@router.get("/exports/report", dependencies=[Depends(staff)], tags=["exports"])
def export_report(db: Session = Depends(get_db)):
    sources = db.execute(
        select(func.coalesce(m.Lead.lead_source, "Unknown").label("source"),
               func.count(), func.sum(m.Lead.converted))
        .group_by("source").order_by(func.count().desc())).all()

    def result_count(*results):
        return func.sum(case((m.Enrolment.final_result.in_(results), 1), else_=0))

    counts = {row[0]: row[1:] for row in db.execute(
        select(m.Enrolment.course_id, func.count(),
               result_count("Pass", "Distinction"), result_count("Withdrawn"))
        .group_by(m.Enrolment.course_id))}
    scores = dict(db.execute(
        select(m.Assessment.course_id, func.avg(m.AssessmentResult.score))
        .join(m.AssessmentResult,
              m.AssessmentResult.assessment_id == m.Assessment.assessment_id)
        .group_by(m.Assessment.course_id)).all())

    courses = []
    for c in db.scalars(select(m.Course).order_by(m.Course.code_module,
                                                  m.Course.code_presentation)):
        total, completed, withdrawn = counts.get(c.course_id, (0, 0, 0))
        score = scores.get(c.course_id)
        courses.append([
            c.code_module, c.code_presentation, total,
            float(completed) / total if total else None,
            float(withdrawn) / total if total else None,
            None if score is None else round(float(score), 2)])

    book = Workbook()
    book.remove(book.active)
    add_sheet(book, "Lead conversion", ["Source", "Leads", "Converted", "Conversion rate"],
              [[s, n, int(c), int(c) / n] for s, n, c in sources], percent=(4,))
    add_sheet(book, "Courses", ["Module", "Presentation", "Enrolments",
                                "Completion rate", "Withdrawal rate", "Average score"],
              courses, percent=(4, 5))

    output = io.BytesIO()
    book.save(output)
    return Response(
        output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="learnbridge_report.xlsx"'})
