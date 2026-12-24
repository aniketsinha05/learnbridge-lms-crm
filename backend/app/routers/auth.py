from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models as m, schemas as s
from app.database import get_db
from app.security import (admin_only, create_token, current_user,
                          hash_password, verify_password)

router = APIRouter()


def make_user(db: Session, data: s.NewUser, role: str) -> m.User:
    email = data.email.lower()
    if db.scalar(select(m.User).where(m.User.email == email)):
        raise HTTPException(409, "Email already registered")
    if len(data.password.encode()) > 72:
        raise HTTPException(422, "Password is too long")
    user = m.User(full_name=data.full_name, email=email, role=role,
                  password_hash=hash_password(data.password))
    db.add(user)
    db.flush()
    return user


@router.post("/auth/login", tags=["auth"])
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.scalar(select(m.User).where(m.User.email == form.username.lower()))
    if not user or not user.is_active or not verify_password(form.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"access_token": create_token(user.user_id), "token_type": "bearer",
            "role": user.role}


@router.get("/auth/me", response_model=s.UserOut, tags=["auth"])
def me(user: m.User = Depends(current_user)):
    return user


@router.post("/users", response_model=s.UserOut, status_code=201,
             dependencies=[Depends(admin_only)], tags=["users"])
def add_user(data: s.UserIn, db: Session = Depends(get_db)):
    user = make_user(db, data, data.role)
    db.commit()
    return user
