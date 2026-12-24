# Frontend

Not started. Plan: React (Vite) with plain tables and forms, calling the FastAPI backend.

## Create it (from the project root, after the API has login)

```powershell
Remove-Item frontend\.gitkeep
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install react-router-dom
npm run dev
```

## Screens

| Screen | Roles |
| --- | --- |
| Login | all |
| Leads (filter, add, update, convert) | admin, mentor |
| Follow-ups | admin, mentor |
| Courses and enrolments | admin, mentor |
| My courses, scores and feedback | student |
| CSV upload and Excel export | admin |

## Rules

- Keep the API address in `frontend/.env.local` as `VITE_API_URL=http://localhost:8000` (the root `.gitignore` excludes it).
- Send the JWT in the `Authorization: Bearer` header. The API enforces roles; hiding a button is not enough.
- Paginate lists: there are thousands of leads and students.
- For deployment, `npm run build` creates `dist/`, which FastAPI will serve.
