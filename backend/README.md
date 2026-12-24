# Backend

FastAPI, SQLAlchemy 2, Alembic, MySQL through PyMySQL. API docs: http://localhost:8000/docs

## Files

| File | Purpose |
| --- | --- |
| `app/main.py` | FastAPI app, CORS, routers, `/health` |
| `app/config.py`, `app/database.py` | Reads `.env`; engine and sessions |
| `app/models.py`, `app/schemas.py` | Tables; request and response shapes |
| `app/security.py` | Password hashing, JWT (8 hours), role checks |
| `app/routers/auth.py` | Login, current user, add user |
| `app/routers/crm.py` | Leads, conversion, follow-ups |
| `app/routers/lms.py` | Courses, enrolments, progress, scores, feedback |
| `app/routers/manage.py` | List and edit users, edit courses, assign mentors |
| `app/routers/files.py` | CSV uploads and Excel report |
| `app/routers/stats.py` | Dashboard figures |
| `etl/load.py` | Cleans the CSVs and loads MySQL |

## Environment (`.env` in the project root)

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=learnbridge
DEMO_PASSWORD=
JWT_SECRET=          # 32+ characters
```

## Routes

| Access | Routes |
| --- | --- |
| Public | `POST /auth/login`, `GET /health` |
| Any signed-in user | `GET /auth/me`, `GET /courses` |
| Admin, mentor | `GET, POST /leads`; `GET, PATCH /leads/{id}`; `GET, POST /followups`; `PATCH /followups/{id}`; `GET /courses/{id}/enrolments`; `GET /users`; `GET /students/{id}/progress`; `GET /students/{id}/scores`; `GET /feedback`; `GET /exports/report`; `GET /stats` |
| Admin | `POST /leads/{id}/convert`; `POST /users`; `PATCH /users/{id}`; `POST /courses`; `PATCH /courses/{id}`; `POST /enrolments`; `PATCH /enrolments/{id}/mentor`; `POST /uploads/leads`; `POST /uploads/feedback` |
| Student | `GET /me/progress`, `GET /me/scores`, `POST /feedback` |

Mentors see only their own students, enrolments and feedback. Leads, follow-ups, the report and dashboard figures cover everyone.

## Tables

`users` (with `is_active`), `courses`, `enrolments` (with `mentor_id`), `assessments`, `assessment_results`, `activity_summary`, `leads` (with `status`), `followups`, `feedback`. Course dates are day numbers relative to the course start.

Lead status: `new`, `contacted`, `qualified`, `lost`, `converted` (set only by converting).

## Uploads

- Leads: Kaggle column names; only `Lead Number` is required.
- Feedback: `enrolment_id,rating,comment`.
- UTF-8, 5 MB maximum. Rejected rows are returned with line number and reason.

## Commands (from `backend/`)

```powershell
uvicorn app.main:app --reload
alembic upgrade head
alembic current                                   # should show 0002 (head)
alembic revision --autogenerate -m "what changed" # after editing models.py
python -m etl.load                                # WARNING: empties all tables, then reloads
```

New packages go in the root `requirements.txt`. There are no pytest tests yet.

Demo logins: `admin@example.com`, `mentor1@example.com` to `mentor10@example.com`, `student<oulad id>@example.com`. All use `DEMO_PASSWORD`.
