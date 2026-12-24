# Backend

FastAPI (to be built), SQLAlchemy 2, Alembic, MySQL through PyMySQL.

## Files

| File | Purpose |
| --- | --- |
| `app/config.py` | Reads the root `.env` and builds `DATABASE_URL` |
| `app/database.py` | `Base`, `engine`, `SessionLocal`, `get_db()` |
| `app/models.py` | All table definitions |
| `alembic/versions/0001_create_initial_tables.py` | First migration |
| `etl/load.py` | Cleans the CSVs and loads MySQL |

There is no `app/main.py` yet.

## Environment (`.env` in the project root)

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=learnbridge
DEMO_PASSWORD=
```

Add `DEMO_PASSWORD=` to `.env.example` too. The API will also need a `JWT_SECRET`.

## Tables

| Table | Key points |
| --- | --- |
| `users` | roles admin, mentor, student; bcrypt `password_hash`; `oulad_student_id` |
| `courses` | unique on module + presentation |
| `enrolments` | user + course, `final_result`, registration days |
| `assessments`, `assessment_results` | due day, weight, score |
| `activity_summary` | total clicks and active days per enrolment and activity type |
| `leads` | `converted`, `converted_user_id` (synthetic link) |
| `followups` | lead, mentor, note, due date, status |
| `feedback` | enrolment, rating, comment |

Course dates are day numbers relative to the course start.

## Commands (from `backend/`)

```powershell
alembic upgrade head                              # apply migrations
alembic current                                   # show version
alembic revision --autogenerate -m "what changed" # after editing models.py
python -m etl.load                                # WARNING: empties all tables, then reloads
```

## Loaded on 25 December 2026

users 28,796 · courses 22 · enrolments 32,593 · assessments 206 · assessment_results 173,912 · activity_summary 240,357 · leads 9,240 · followups 500 · feedback 3,000

Demo logins: `admin@example.com`, `mentor1@example.com` to `mentor10@example.com`, `student<oulad id>@example.com`. All use `DEMO_PASSWORD`.

## Done

- Requirements installed, `.gitignore` in place
- Models and Alembic migration applied
- Data pipeline: missing and duplicate keys rejected, `Select` treated as missing, click log summarised

## Remaining

- [ ] `app/main.py` with FastAPI and CORS
- [ ] `POST /auth/login` (JWT), `GET /auth/me`, role checks on every route
- [ ] Leads: list, filter, add, update, convert to student
- [ ] Follow-ups: list, add, mark done (mentor, admin)
- [ ] Courses and enrolments; student progress (students see only their own)
- [ ] Feedback: submit and list
- [ ] CSV upload with a report of rejected rows, including free-text feedback cleaning
- [ ] Excel export (openpyxl)
- [ ] pytest for login, roles and upload validation

New packages go in the root `requirements.txt`. Run the API later with `uvicorn app.main:app --reload`.
