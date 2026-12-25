"""Tests use a temporary SQLite database. Your MySQL data is never touched."""
import os

os.environ["JWT_SECRET"] = "test-secret-" * 4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models as m
from app.database import Base, get_db
from app.main import app
from app.security import create_token, hash_password

PASSWORD = "password123"
ADMIN, MENTOR, OTHER_MENTOR, STUDENT, INACTIVE = 1, 2, 3, 4, 5


@pytest.fixture
def client():
    engine = create_engine("sqlite://", poolclass=StaticPool,
                           connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False)
    hashed = hash_password(PASSWORD)
    roles = ["admin", "mentor", "mentor", "student", "student"]
    with Session() as db:
        for i, role in enumerate(roles, start=1):
            db.add(m.User(user_id=i, full_name=f"User {i}", role=role,
                          email=f"user{i}@example.com", password_hash=hashed,
                          is_active=i != INACTIVE))
        db.add(m.Course(course_id=1, code_module="AAA", code_presentation="2013J"))
        db.add(m.Enrolment(enrolment_id=1, user_id=STUDENT, course_id=1,
                           mentor_id=MENTOR))
        db.commit()

    def test_db():
        with Session() as session:
            yield session

    app.dependency_overrides[get_db] = test_db
    yield TestClient(app)
    app.dependency_overrides.clear()
    engine.dispose()


def auth(user_id: int) -> dict:
    return {"Authorization": f"Bearer {create_token(user_id)}"}
