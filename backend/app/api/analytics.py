"""Learning analytics and attempt tracking endpoints."""

from __future__ import annotations

from typing import Any, Dict
from fastapi import APIRouter, Depends, status

from app.schemas.tactix import AnalyticsAttemptRequest, UserProfile
from app.services.analytics_service import get_dashboard_analytics, record_attempt
from app.services.auth_service import get_optional_user

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/dashboard")
async def dashboard_analytics(current_user: UserProfile = Depends(get_optional_user)) -> Dict[str, Any]:
    data = await get_dashboard_analytics(current_user.id)
    return {"success": True, "analytics": data}


@router.post("/attempt", status_code=status.HTTP_201_CREATED)
async def save_learning_attempt(
    payload: AnalyticsAttemptRequest,
    current_user: UserProfile = Depends(get_optional_user),
) -> Dict[str, Any]:
    progress = await record_attempt(current_user.id, payload)
    return {"success": True, "progress": progress}
