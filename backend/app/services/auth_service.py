"""Authentication, password hashing, and JWT token management."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import get_settings
from app.database.turso import db_manager
from app.schemas.tactix import UserProfile

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(user_id: str, email: str, role: str) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": expire,
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10].upper()}"


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> UserProfile:
    """Return authenticated user if Bearer token is valid, otherwise demo guest profile."""
    if credentials is None or not credentials.credentials:
        return UserProfile(
            id="DEMO_STUDENT",
            name="Demo Student",
            email="student@tactix.edu",
            role="student",
        )

    settings = get_settings()
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        user_id = str(payload.get("sub") or "")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        ) from exc

    doc = await db_manager.get_user_by_id(user_id)
    if not doc:
        return UserProfile(
            id=user_id,
            name=str(payload.get("email", "Student")).split("@")[0],
            email=str(payload.get("email", "student@tactix.edu")),
            role=str(payload.get("role", "student")),
        )
    return UserProfile(
        id=str(doc["id"]),
        name=doc["name"],
        email=doc["email"],
        role=doc.get("role", "student"),
    )
