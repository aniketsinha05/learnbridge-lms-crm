import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth, crm, files, lms, manage, stats

# Comma-separated list, e.g. "https://my-app.onrender.com,http://localhost:5173"
origins = [o.strip().rstrip("/") for o in
           os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")]

app = FastAPI(title="LearnBridge API")
app.add_middleware(CORSMiddleware, allow_origins=origins,
                   allow_methods=["*"], allow_headers=["*"])

for module in (auth, crm, lms, files, manage, stats):
    app.include_router(module.router)


@app.get("/health")
def health():
    return {"status": "ok"}
