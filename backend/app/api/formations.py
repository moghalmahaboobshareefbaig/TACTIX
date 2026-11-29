"""Football formations endpoints (built-in 5 formations + custom user formations)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List
import uuid

from fastapi import APIRouter, Depends, status

from app.database.turso import db_manager
from app.models.football_data import DEFAULT_FORMATIONS
from app.schemas.tactix import FormationCreateRequest, FormationRecord, UserProfile
from app.services.auth_service import get_optional_user

router = APIRouter(prefix="/api/football", tags=["Formations"])


@router.get("/formations")
async def list_formations(current_user: UserProfile = Depends(get_optional_user)) -> Dict[str, Any]:
    defaults: List[Dict[str, Any]] = list(DEFAULT_FORMATIONS.values())
    custom_docs = await db_manager.list_formations_for_user(current_user.id)

    custom_records = [
        FormationRecord(
            id=str(doc["id"]),
            name=doc["name"],
            formation_type=doc["formation_type"],
            description=doc.get("description", "Custom formation"),
            is_default=False,
            players=doc["players"],
            created_at=doc.get("created_at"),
        ).model_dump()
        for doc in custom_docs
    ]

    return {
        "success": True,
        "formations": defaults + custom_records,
    }


@router.post("/formations", status_code=status.HTTP_201_CREATED)
async def save_formation(
    payload: FormationCreateRequest,
    current_user: UserProfile = Depends(get_optional_user),
) -> Dict[str, Any]:
    fid = f"FORM_{uuid.uuid4().hex[:8].upper()}"
    created_at = datetime.now(timezone.utc).isoformat()

    serialized_players = []
    for p in payload.players:
        x = p.resolved_x()
        z = p.resolved_z()
        serialized_players.append(
            {
                "id": p.id,
                "team": p.team,
                "number": p.number,
                "role": p.role,
                "tactical_role": p.tactical_role or p.role.upper()[:3],
                "x": round(x, 2),
                "z": round(z, 2),
                "position": {"x": round(x, 2), "y": round(z, 2), "z": round(z, 2)},
                "attributes": p.attributes.model_dump(),
                "movement_state": p.movement_state,
            }
        )

    doc = {
        "id": fid,
        "user_id": current_user.id,
        "name": payload.name.strip(),
        "formation_type": payload.formation_type.strip(),
        "description": payload.description.strip() or "Custom student formation",
        "players": serialized_players,
        "created_at": created_at,
    }
    await db_manager.create_formation(doc)

    return {
        "success": True,
        "formation": {
            "id": fid,
            "name": doc["name"],
            "formation_type": doc["formation_type"],
            "description": doc["description"],
            "is_default": False,
            "players": serialized_players,
            "created_at": created_at,
        },
    }
