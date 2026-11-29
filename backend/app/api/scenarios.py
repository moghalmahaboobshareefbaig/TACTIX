"""Match scenarios and football techniques endpoints."""

from __future__ import annotations

from typing import Any, Dict
from fastapi import APIRouter, HTTPException, status

from app.models.football_data import SCENARIOS
from app.models.techniques_data import ALL_TECHNIQUES, TECHNIQUE_CATEGORIES

router = APIRouter(prefix="/api/football", tags=["Scenarios & Techniques"])


@router.get("/scenarios")
async def list_scenarios() -> Dict[str, Any]:
    summaries = [
        {
            "id": sc["id"],
            "title": sc["title"],
            "difficulty": sc["difficulty"],
            "category": sc["category"],
            "tactical_mode": sc["tactical_mode"],
            "recommended_formation": sc["recommended_formation"],
            "objective": sc["objective"],
            "coaching_focus": sc["coaching_focus"],
            "ball": sc["ball"],
            "weights": sc["weights"],
        }
        for sc in SCENARIOS.values()
    ]
    return {"success": True, "scenarios": summaries}


@router.get("/scenarios/{scenario_id}")
async def get_scenario(scenario_id: str) -> Dict[str, Any]:
    sc = SCENARIOS.get(scenario_id)
    if not sc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Scenario '{scenario_id}' not found")
    return {"success": True, "scenario": sc}


@router.get("/techniques")
async def list_techniques() -> Dict[str, Any]:
    return {
        "success": True,
        "total": len(ALL_TECHNIQUES),
        "categories": TECHNIQUE_CATEGORIES,
        "techniques": ALL_TECHNIQUES,
    }
