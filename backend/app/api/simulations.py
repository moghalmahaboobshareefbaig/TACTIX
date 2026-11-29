"""Tactical simulation execution, comparison, and history endpoints."""

from __future__ import annotations

from typing import Any, Dict
from fastapi import APIRouter, Depends

from app.database.turso import db_manager
from app.schemas.tactix import (
    SimulationCompareRequest,
    SimulationCompareResponse,
    SimulationRunRequest,
    SimulationRunResponse,
    UserProfile,
)
from app.services.auth_service import get_optional_user
from app.services.simulation_service import compare_strategies, run_simulation

router = APIRouter(prefix="/api/simulations", tags=["Simulations"])


@router.post("/run", response_model=SimulationRunResponse)
async def execute_simulation(
    payload: SimulationRunRequest,
    current_user: UserProfile = Depends(get_optional_user),
) -> SimulationRunResponse:
    return await run_simulation(payload, user_id=current_user.id)


@router.post("/compare", response_model=SimulationCompareResponse)
async def compare_simulation_strategies(
    payload: SimulationCompareRequest,
    current_user: UserProfile = Depends(get_optional_user),
) -> SimulationCompareResponse:
    return await compare_strategies(payload, user_id=current_user.id)


@router.get("/history")
async def get_simulation_history(current_user: UserProfile = Depends(get_optional_user)) -> Dict[str, Any]:
    history = await db_manager.list_simulations(current_user.id, limit=30)
    return {"success": True, "history": history}
