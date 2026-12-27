from fastapi import APIRouter, Depends, HTTPException, status
import re
from typing import Optional
from pydantic import BaseModel
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.orm import Session

from db.session import get_db
from db.models import User
from auth.security import verify_password, get_password_hash, create_access_token

router = APIRouter()


class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str


@router.post("/register")
def register(
    payload: Optional[RegisterRequest] = None,
    username: Optional[str] = None,
    email: Optional[str] = None,
    password: Optional[str] = None,
    db: Session = Depends(get_db),
):
    raw_user = payload.username if payload else (username or "")
    raw_email = payload.email if payload else (email or "")
    raw_pass = payload.password if payload else (password or "")

    clean_username = raw_user.strip()
    clean_email = raw_email.strip().lower()

    # Username validation
    if len(clean_username) < 3 or len(clean_username) > 30:
        raise HTTPException(status_code=400, detail="Username must be between 3 and 30 characters")
    if not re.match(r"^[a-zA-Z0-9_]+$", clean_username):
        raise HTTPException(status_code=400, detail="Username may only contain letters, numbers, and underscores")

    # Email validation
    email_regex = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    if not re.match(email_regex, clean_email):
        raise HTTPException(status_code=400, detail="Invalid email format")

    # Password Validation
    if len(raw_pass) < 8 or len(raw_pass) > 128:
        raise HTTPException(status_code=400, detail="Password must be between 8 and 128 characters long")
    if not re.search(r"\d", raw_pass):
        raise HTTPException(status_code=400, detail="Password must contain at least one number")
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", raw_pass):
        raise HTTPException(status_code=400, detail="Password must contain at least one special character")

    db_user = db.query(User).filter(func.lower(User.username) == clean_username.lower()).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")

    db_email = db.query(User).filter(func.lower(User.email) == clean_email).first()
    if db_email:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(raw_pass)
    new_user = User(username=clean_username, email=clean_email, hashed_password=hashed_password)

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {"message": "User created successfully", "user_id": new_user.id}


@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    uname = form_data.username.strip()
    user = db.query(User).filter(func.lower(User.username) == uname.lower()).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}
