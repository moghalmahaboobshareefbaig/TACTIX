"""AI Football Coach chat endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.schemas.tactix import CoachChatRequest, CoachChatResponse, UserProfile
from app.services.auth_service import get_optional_user
from app.services.coach_service import ask_ai_coach

router = APIRouter(prefix="/api/coach", tags=["AI Football Coach"])


@router.post("/chat", response_model=CoachChatResponse)
async def coach_chat(
    payload: CoachChatRequest,
    current_user: UserProfile = Depends(get_optional_user),
) -> CoachChatResponse:
    try:
        return await ask_ai_coach(payload, user_id=current_user.id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
