# LearnBridge Frontend

React + TypeScript + Vite. Talks to the FastAPI backend.

## Run

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:8000
```

Then:

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

Start the backend first. Full request and response shapes: http://localhost:8000/docs

## Status

| Screen | State |
| --- | --- |
| Login, logout | Built |
| Leads table with paging | Built (basic) |
| Student: my progress | Built (basic) |
| Excel download and CSV uploads (`Reports.tsx`) | Component written, needs wiring in `App.tsx` and `downloadReport` in `api.ts` |
| Everything else below | To build |

## Pages and APIs

### Everyone

| Page | What it does | API |
| --- | --- | --- |
| Login | Sign in | `POST /auth/login` (form fields `username`, `password`) |
| Header | Name, role, log out | `GET /auth/me` |

### Admin and mentor

| Page | What it does | API |
| --- | --- | --- |
| Leads list | Filter by status, source, converted; page through | `GET /leads?status=&source=&converted=&limit=&offset=` |
| Add lead | Form | `POST /leads` |
| Lead detail | View, edit, change status | `GET /leads/{id}`, `PATCH /leads/{id}` |
| Follow-ups | List by lead or status, add, mark done | `GET /followups?lead_id=&status=`, `POST /followups`, `PATCH /followups/{id}` |
| Courses | List courses | `GET /courses` |
| Course detail | Enrolled students | `GET /courses/{id}/enrolments` |
| Students | Search students | `GET /users?role=student&search=` |
| Student detail | Progress and assessment scores | `GET /students/{id}/progress`, `GET /students/{id}/scores` |
| Feedback | List student feedback | `GET /feedback` |
| Reports | Download Excel | `GET /exports/report` |

Mentors see only their own students, their enrolments and their feedback. Leads and follow-ups are visible to all staff.

### Admin only

| Page or action | What it does | API |
| --- | --- | --- |
| Convert lead | Create a student account and enrol | `POST /leads/{id}/convert` |
| Users | List, add, edit, deactivate | `GET /users`, `POST /users`, `PATCH /users/{id}` |
| Manage courses | Add, edit | `POST /courses`, `PATCH /courses/{id}` |
| Enrol student | Add an enrolment | `POST /enrolments` |
| Assign mentor | Set the mentor on an enrolment | `PATCH /enrolments/{id}/mentor` |
| Uploads | Leads and feedback CSV, show rejected rows | `POST /uploads/leads`, `POST /uploads/feedback` (form field `file`) |

### Student

| Page | What it does | API |
| --- | --- | --- |
| My courses | Result, average score, clicks | `GET /me/progress` |
| My scores | Score per assessment | `GET /me/scores` |
| Give feedback | Rating 1 to 5 and comment, per course | `POST /feedback` |

## Rules for screens

- Lead status: `new`, `contacted`, `qualified`, `lost` can be set by hand. `converted` is set only by converting, and then cannot change.
- Follow-up status: `pending`, `done`.
- Passwords: 8 to 72 characters.
- Lists default to 50 rows, maximum 200. No total count is returned, so use Previous and Next. `GET /courses` returns all courses.
- Token is kept in `sessionStorage`; `api()` in `src/api.ts` adds it to requests.

## API limits that affect the design

- Enrolments and feedback return IDs, not names. There is no single-user route (`GET /users/{id}`).
- Follow-ups return `mentor_id`, not the mentor's name, and mentors can only list their own students in `GET /users`.

Add to the backend if a screen needs these.

## Design notes

_Add your pictures and ideas here: layout, colours, navigation._