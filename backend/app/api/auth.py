"""Authentication and user profile endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status

from app.database.turso import db_manager
from app.schemas.tactix import TokenResponse, UserLoginRequest, UserProfile, UserRegisterRequest
from app.services.auth_service import (
    create_access_token,
    get_optional_user,
    hash_password,
    new_id,
    verify_password,
)

router = APIRouter(tags=["Authentication"])


@router.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegisterRequest) -> TokenResponse:
    email = payload.email.lower().strip()
    existing = await db_manager.get_user_by_email(email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    user_id = new_id("USR")
    user_doc = {
        "id": user_id,
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db_manager.create_user(user_doc)
    token = create_access_token(user_id=user_id, email=email, role=payload.role)
    return TokenResponse(
        access_token=token,
        user=UserProfile(id=user_id, name=user_doc["name"], email=email, role=payload.role),
    )


@router.post("/api/auth/login", response_model=TokenResponse)
async def login(payload: UserLoginRequest) -> TokenResponse:
    email = payload.email.lower().strip()
    user_doc = await db_manager.get_user_by_email(email)
    if not user_doc or not verify_password(payload.password, user_doc["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    user_id = str(user_doc["id"])
    role = user_doc.get("role", "student")
    token = create_access_token(user_id=user_id, email=email, role=role)
    return TokenResponse(
        access_token=token,
        user=UserProfile(id=user_id, name=user_doc["name"], email=email, role=role),
    )


@router.get("/api/users/me", response_model=UserProfile)
async def get_me(current_user: UserProfile = Depends(get_optional_user)) -> UserProfile:
    return current_user
