# LearnBridge: LMS & CRM Analytics Platform

Follows a learner from first enquiry (CRM) to course completion (LMS), with Power BI dashboards on top.

Repository: https://github.com/aniketsinha05/learnbridge-lms-crm
Database Diagram: https://dbdiagram.io/d/LearnBridge-6b2d8085eefe4682a5d20cf3

## Status (25 December 2026)

| Part | State |
| --- | --- |
| Datasets downloaded | Done |
| MySQL, models, Alembic migration `0001` | Done |
| Data pipeline (`backend/etl/load.py`) | Done, loaded into local MySQL |
| API with login and roles | Not started |
| CSV upload and Excel export | Not started |
| React frontend | Not started |
| Power BI dashboards | Not started |
| Tests, Docker, deployment | Not started |

## Stack

Python, Pandas, FastAPI, SQLAlchemy, Alembic, MySQL 26.10, React, Power BI, Excel, Docker.

## Layout

```
backend/    app (config, database, models), alembic, etl   see backend/README.md
frontend/   React app                                      see frontend/README.md
docs/       database diagram, dashboard screenshots
data/raw/   oulad/ and leads/ (never committed)
.env        secrets (never committed)
```

## Data

| Data | Source |
| --- | --- |
| Learning records | OULAD (CC BY 4.0): https://archive.ics.uci.edu/dataset/349 |
| Leads | https://www.kaggle.com/datasets/pramod0308/lead-scoring-dataset (check the licence) |

**Synthetic:** names, emails, mentors, follow-ups, feedback, and the link between a converted lead and a student. Trends that span leads and courses are illustrative, not real findings.

## Setup on a new machine (Windows PowerShell)

1. Install Python, Git, MySQL Server and (later) Node.js and Power BI Desktop.
2. In MySQL: `CREATE DATABASE learnbridge CHARACTER SET utf8mb4;`
3. Put the CSVs in `data\raw\oulad` and `data\raw\leads`.
4. Copy `.env.example` to `.env` and fill it in, including `DEMO_PASSWORD`.
5. Run:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd backend
alembic upgrade head
python -m etl.load
```

## Remaining, in order

1. API: login, roles, then lead, follow-up, course, enrolment, progress and feedback routes.
2. CSV upload with validation, and Excel export.
3. React screens.
4. Power BI dashboards: conversion by source, enrolments, completion and withdrawal, average scores.
5. Tests, Docker, deployment (Render for the app, a hosted MySQL such as Aiven with a data sample).
6. Screenshots in `docs/`, then update this status table.

## For a new AI session

Paste this file and `backend/README.md`, then say which remaining item to start. Preference: for code changes, give find-and-replace snippets instead of whole files. Never paste `.env`.
