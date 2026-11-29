"""Learning analytics, progress tracking, and scenario mastery aggregation."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List
import uuid

from app.database.turso import db_manager
from app.models.football_data import SCENARIOS
from app.schemas.tactix import AnalyticsAttemptRequest


async def record_attempt(user_id: str, attempt: AnalyticsAttemptRequest) -> Dict[str, Any]:
    """Save a student's scenario attempt and update learning_progress summary in Turso DB."""
    existing = await db_manager.get_learning_progress(user_id)

    now = datetime.now(timezone.utc).isoformat()
    entry = {
        "attempt_id": f"ATT_{uuid.uuid4().hex[:8].upper()}",
        "scenario_id": attempt.scenario_id,
        "scenario_title": SCENARIOS.get(attempt.scenario_id, {}).get("title", attempt.scenario_id),
        "formation": attempt.formation,
        "tactical_score": attempt.tactical_score,
        "notes": attempt.notes,
        "timestamp": now,
    }

    if not existing:
        completed = [attempt.scenario_id] if attempt.tactical_score >= 70 else []
        doc = {
            "user_id": user_id,
            "completed_scenarios": completed,
            "attempts": 1,
            "average_score": float(attempt.tactical_score),
            "improvement_history": [entry],
        }
        await db_manager.upsert_learning_progress(doc)
        return doc

    history: List[Dict[str, Any]] = list(existing.get("improvement_history", []))
    history.append(entry)
    attempts = len(history)
    avg_score = round(sum(h["tactical_score"] for h in history) / attempts, 1)
    completed = list(existing.get("completed_scenarios", []))
    if attempt.tactical_score >= 70 and attempt.scenario_id not in completed:
        completed.append(attempt.scenario_id)

    updated = {
        "user_id": user_id,
        "completed_scenarios": completed,
        "attempts": attempts,
        "average_score": avg_score,
        "improvement_history": history,
    }
    await db_manager.upsert_learning_progress(updated)
    return updated


async def get_dashboard_analytics(user_id: str) -> Dict[str, Any]:
    """Return user's simulation history, learning progress, and scenario mastery breakdown."""
    sims = await db_manager.list_simulations(user_id, limit=30)
    progress = await db_manager.get_learning_progress(user_id)
    coach_logs = await db_manager.list_coach_messages(user_id, limit=10)

    attempts_history = (progress or {}).get("improvement_history", [])
    sim_scores = [s["tactical_score"] for s in sims]
    all_scores = [a["tactical_score"] for a in attempts_history] or sim_scores

    avg_score = round(sum(all_scores) / len(all_scores), 1) if all_scores else 0.0
    best_score = max(all_scores) if all_scores else 0

    metric_totals = {
        "attacking_structure": 0.0,
        "defensive_coverage": 0.0,
        "passing_options": 0.0,
        "transition_readiness": 0.0,
        "team_compactness": 0.0,
        "pressing_effectiveness": 0.0,
    }
    if sims:
        for s in sims:
            m = s.get("metrics", {})
            for k in metric_totals:
                metric_totals[k] += float(m.get(k, 0.0))
        for k in metric_totals:
            metric_totals[k] = round(metric_totals[k] / len(sims), 1)

    scenario_mastery = []
    for sid, sc in SCENARIOS.items():
        sc_sims = [s for s in sims if s.get("scenario_id") == sid]
        sc_atts = [a for a in attempts_history if a.get("scenario_id") == sid]
        scores = [x["tactical_score"] for x in sc_atts] + [x["tactical_score"] for x in sc_sims]
        scenario_mastery.append(
            {
                "scenario_id": sid,
                "title": sc["title"],
                "difficulty": sc["difficulty"],
                "attempts": len(scores),
                "best_score": max(scores) if scores else 0,
                "completed": sid in ((progress or {}).get("completed_scenarios") or [])
                or (max(scores) >= 70 if scores else False),
            }
        )

    score_trend = [
        {
            "label": f"Run {idx + 1}",
            "score": s["tactical_score"],
            "formation": s.get("formation", "4-3-3"),
            "scenario": s.get("scenario_title", s.get("scenario_id", "")),
        }
        for idx, s in enumerate(reversed(sims[:12]))
    ]

    return {
        "user_id": user_id,
        "total_simulations": len(sims),
        "total_attempts": (progress or {}).get("attempts", len(sims)),
        "average_score": avg_score,
        "best_score": best_score,
        "completed_scenarios": (progress or {}).get("completed_scenarios", []),
        "average_metrics": metric_totals,
        "scenario_mastery": scenario_mastery,
        "score_trend": score_trend,
        "recent_simulations": sims[:10],
        "recent_coach_questions": coach_logs[:5],
    }
