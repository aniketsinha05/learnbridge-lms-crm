"""Clean OULAD and the leads CSV, then load them into MySQL.

Run from the backend folder:  python -m etl.load
Each run empties the tables first, so reruns never create duplicates.
"""
import os
import random
from pathlib import Path

import bcrypt
import pandas as pd
from faker import Faker
from sqlalchemy import delete, insert, update

from app import models as m
from app.database import Base, engine  # app.config also loads .env

RAW = Path(__file__).resolve().parents[2] / "data" / "raw"
CHUNK = 5000
random.seed(42)
Faker.seed(42)
fake = Faker("en_IN")


def read(path, **kwargs):
    return pd.read_csv(RAW / path, na_values=["?"], **kwargs)


def clean(df, keys, name):
    """Drop rows with a missing or duplicated key and report how many."""
    out = df.dropna(subset=keys).drop_duplicates(subset=keys)
    print(f"{name}: {len(out):,} rows kept, {len(df) - len(out):,} rejected")
    return out


def save(conn, model, df):
    for start in range(0, len(df), CHUNK):
        part = df.iloc[start:start + CHUNK].astype(object)
        conn.execute(insert(model), part.where(part.notna(), None).to_dict("records"))
    print(f"  loaded {len(df):,} into {model.__tablename__}")


def build_courses():
    df = clean(read("oulad/courses.csv"), ["code_module", "code_presentation"], "courses")
    df = df.rename(columns={"module_presentation_length": "length_days"})
    df.insert(0, "course_id", range(1, len(df) + 1))
    return df


def build_users(info, password_hash):
    staff = [("Admin User", "admin@example.com", "admin")]
    staff += [(fake.name(), f"mentor{i}@example.com", "mentor") for i in range(1, 11)]
    users = [dict(full_name=n, email=e, role=r, oulad_student_id=None) for n, e, r in staff]
    users += [dict(full_name=fake.name(), email=f"student{s}@example.com",
                   role="student", oulad_student_id=int(s))
              for s in sorted(info["id_student"].unique())]
    df = pd.DataFrame(users)
    df["oulad_student_id"] = df["oulad_student_id"].astype("Int64")
    df.insert(0, "user_id", range(1, len(df) + 1))
    df["password_hash"] = password_hash
    return df


def build_enrolments(info, users, courses):
    keys = ["code_module", "code_presentation", "id_student"]
    reg = clean(read("oulad/studentRegistration.csv"), keys, "registrations")
    df = info.merge(reg, on=keys, how="left")
    df = df.merge(courses[["course_id", "code_module", "code_presentation"]],
                  on=["code_module", "code_presentation"])
    df = df.merge(users[["user_id", "oulad_student_id"]].dropna(),
                  left_on="id_student", right_on="oulad_student_id")
    df = df.rename(columns={"num_of_prev_attempts": "prev_attempts",
                            "date_registration": "registration_day",
                            "date_unregistration": "unregistration_day"})
    for col in ["registration_day", "unregistration_day"]:
        df[col] = df[col].astype("Int64")
    mentors = users.loc[users["role"] == "mentor", "user_id"].tolist()
    df["mentor_id"] = [mentors[i % len(mentors)] for i in range(len(df))]
    df.insert(0, "enrolment_id", range(1, len(df) + 1))
    return df


def build_assessments(courses):
    df = clean(read("oulad/assessments.csv"), ["id_assessment"], "assessments")
    df = df.merge(courses[["course_id", "code_module", "code_presentation"]],
                  on=["code_module", "code_presentation"])
    df = df.rename(columns={"id_assessment": "assessment_id", "date": "due_day"})
    df["due_day"] = df["due_day"].astype("Int64")
    return df[["assessment_id", "course_id", "assessment_type", "due_day", "weight"]]


def build_results(users, assessments):
    df = clean(read("oulad/studentAssessment.csv"),
               ["id_assessment", "id_student"], "assessment results")
    df = df.rename(columns={"id_assessment": "assessment_id",
                            "date_submitted": "submitted_day"})
    df = df[df["assessment_id"].isin(assessments["assessment_id"])]
    df = df[df["score"].isna() | df["score"].between(0, 100)]
    df = df.merge(users[["user_id", "oulad_student_id"]].dropna(),
                  left_on="id_student", right_on="oulad_student_id")
    return df[["assessment_id", "user_id", "submitted_day", "is_banked", "score"]]


def build_activity(enrolments):
    print("studentVle: summarising in chunks, this takes a while...")
    keys = ["code_module", "code_presentation", "id_student"]
    types = read("oulad/vle.csv").set_index("id_site")["activity_type"]
    daily = []
    for chunk in read("oulad/studentVle.csv", chunksize=500_000):
        chunk["activity_type"] = chunk["id_site"].map(types).fillna("unknown")
        daily.append(chunk.groupby(keys + ["activity_type", "date"],
                                   as_index=False)["sum_click"].sum())
    df = pd.concat(daily).groupby(keys + ["activity_type", "date"],
                                  as_index=False)["sum_click"].sum()
    df = df.groupby(keys + ["activity_type"], as_index=False).agg(
        total_clicks=("sum_click", "sum"), active_days=("date", "count"))
    df = df.merge(enrolments[keys + ["enrolment_id"]], on=keys)
    return df[["enrolment_id", "activity_type", "total_clicks", "active_days"]]


def build_leads(users):
    raw = clean(read("leads/Leads.csv"), ["Lead Number"], "leads")
    raw = raw.replace("Select", None)
    columns = {
        "Prospect ID": "prospect_id", "Lead Number": "lead_number",
        "Lead Origin": "lead_origin", "Lead Source": "lead_source",
        "Converted": "converted", "TotalVisits": "total_visits",
        "Total Time Spent on Website": "time_on_website",
        "Page Views Per Visit": "page_views_visit",
        "Last Activity": "last_activity", "Country": "country", "City": "city",
        "Specialization": "specialization",
        "What is your current occupation": "occupation",
        "Lead Quality": "lead_quality", "Tags": "tags",
    }
    df = raw[list(columns)].rename(columns=columns).reset_index(drop=True)
    df["total_visits"] = df["total_visits"].round().astype("Int64")
    df["lead_source"] = df["lead_source"].replace("google", "Google")

    # Synthetic link: give each converted lead a random student.
    students = users.loc[users["role"] == "student", "user_id"].tolist()
    converted = df.index[df["converted"] == 1][:len(students)]
    df["converted_user_id"] = pd.Series(
        random.sample(students, len(converted)), index=converted, dtype="Int64")
    df["status"] = df["converted"].map({1: "converted", 0: "new"})
    df.insert(0, "lead_id", range(1, len(df) + 1))
    return df


def build_followups(leads, users):
    mentors = users.loc[users["role"] == "mentor", "user_id"].tolist()
    open_leads = leads.loc[leads["converted"] == 0, "lead_id"].head(500)
    today = pd.Timestamp.today().normalize()
    return pd.DataFrame([dict(
        lead_id=int(lead), mentor_id=random.choice(mentors),
        note=random.choice(["Call back about course fees", "Send the syllabus",
                            "Confirm the preferred batch"]),
        due_date=(today + pd.Timedelta(days=random.randint(-7, 14))).date(),
        status=random.choice(["pending", "done"])) for lead in open_leads])


def build_feedback(enrolments):
    comments = {
        1: "I found the course hard to follow and fell behind.",
        2: "The pace was too fast and I needed more examples.",
        3: "The material was fine, but feedback came slowly.",
        4: "Clear lessons and useful assignments.",
        5: "Excellent course. I would recommend it.",
    }
    sample = enrolments.sample(min(3000, len(enrolments)), random_state=42)
    rows = []
    for row in sample.itertuples():
        good = row.final_result in ("Pass", "Distinction")
        rating = random.choice([3, 4, 5] if good else [1, 2, 3])
        rows.append(dict(enrolment_id=row.enrolment_id, rating=rating,
                         comment=comments[rating]))
    return pd.DataFrame(rows)


def main():
    password = os.getenv("DEMO_PASSWORD")
    if not password:
        raise SystemExit("Add DEMO_PASSWORD to your .env file first.")
    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

    courses = build_courses()
    info = clean(read("oulad/studentInfo.csv"),
                 ["code_module", "code_presentation", "id_student"], "student info")
    users = build_users(info, password_hash)
    enrolments = build_enrolments(info, users, courses)
    assessments = build_assessments(courses)
    leads = build_leads(users)

    def pick(df, model):
        return df[[c.name for c in model.__table__.columns if c.name in df]]

    with engine.begin() as conn:  # all or nothing
        for table in reversed(Base.metadata.sorted_tables):
            conn.execute(delete(table))
        save(conn, m.User, pick(users, m.User))
        save(conn, m.Course, pick(courses, m.Course))
        save(conn, m.Enrolment, pick(enrolments, m.Enrolment))
        save(conn, m.Assessment, assessments)
        save(conn, m.AssessmentResult, build_results(users, assessments))
        save(conn, m.ActivitySummary, build_activity(enrolments))
        save(conn, m.Lead, pick(leads, m.Lead))
        followups = build_followups(leads, users)
        save(conn, m.Followup, followups)
        conn.execute(update(m.Lead).where(m.Lead.lead_id.in_(followups["lead_id"].tolist()))
                     .values(status="contacted"))
        save(conn, m.Feedback, build_feedback(enrolments))
    print("Done.")


if __name__ == "__main__":
    main()
