from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth, crm, files, lms, manage, stats

app = FastAPI(title="LearnBridge API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])

for module in (auth, crm, lms, files, manage, stats):
    app.include_router(module.router)


@app.get("/health")
def health():
    return {"status": "ok"}
