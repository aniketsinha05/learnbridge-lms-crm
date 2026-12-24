# LearnBridge: LMS & CRM Analytics Platform

Follows a learner from first enquiry (CRM) to course completion (LMS), with Power BI dashboards on top.

- Repository: https://github.com/aniketsinha05/learnbridge-lms-crm
- Database diagram: https://dbdiagram.io/d/LearnBridge-6b2d8085eefe4682a5d20cf3

## Status (25 December 2026)

| Part | State |
| --- | --- |
| Datasets, data pipeline, MySQL | Done |
| Alembic migrations `0001`, `0002` | Done |
| API with login and roles | Done |
| CSV upload and Excel export | Done |
| React frontend | First version; some screens left |
| Power BI dashboards | Not started |
| Tests, Docker, deployment | Not started |

## Stack

Python, Pandas, FastAPI, SQLAlchemy, Alembic, MySQL, React, TypeScript, Vite, Power BI, Excel, Docker (planned).

## Layout

```
backend/    API, database models, migrations, ETL    see backend/README.md
frontend/   React app                                see frontend/README.md
data/raw/   oulad/ and leads/ (never committed)
.env        backend secrets (never committed)
```

## Setup (Windows PowerShell)

1. Install Python, Git, MySQL Server and Node.js (Power BI Desktop later).
2. In MySQL: `CREATE DATABASE learnbridge CHARACTER SET utf8mb4;`
3. Put the CSVs in `data\raw\oulad` and `data\raw\leads`.
4. Copy `.env.example` to `.env` and fill it in, including `DEMO_PASSWORD` and `JWT_SECRET` (32+ characters).
5. Set up and start the backend:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd backend
alembic upgrade head
python -m etl.load      # first time only: empties all tables, then loads
uvicorn app.main:app --reload
```

6. In a second terminal, create `frontend\.env` with `VITE_API_URL=http://localhost:8000`, then:

```powershell
cd frontend
npm install
npm run dev             # http://localhost:5173
```

## Data

| Data | Source |
| --- | --- |
| Learning records | OULAD (CC BY 4.0): https://archive.ics.uci.edu/dataset/349 |
| Leads | https://www.kaggle.com/datasets/pramod0308/lead-scoring-dataset (check the licence) |

**Synthetic:** names, emails, mentors and their assignments, follow-ups, feedback, and the link between a converted lead and a student. Trends that span leads and courses are illustrative, not real findings.

## Remaining

1. Screens: add users, manage courses, enrolments and mentor assignment, student detail.
2. Power BI dashboards: conversion by source, enrolments, completion and withdrawal, average scores.
3. Tests with pytest.
4. Full flow check, lead to completion.
5. Docker and deployment (Render, hosted MySQL such as Aiven with a data sample).
6. Screenshots and `.pbix` file.

## For a new AI session

Paste this file and `backend/README.md`, then say which remaining item to start. For code changes, prefer find-and-replace snippets over whole files. Never paste `.env`.
