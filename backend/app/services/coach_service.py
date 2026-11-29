"""AI Football Coach service with Gemini integration, rate limiting, timeouts, and grounded fallback."""

from __future__ import annotations

import asyncio
from collections import defaultdict
from datetime import datetime, timezone
import json
import logging
import time
from typing import Any, Dict, List
import uuid

from app.config import get_settings
from app.database.turso import db_manager
from app.models.football_data import SCENARIOS
from app.schemas.tactix import CoachChatRequest, CoachChatResponse, SimulationRunRequest
from app.services.simulation_service import run_simulation

logger = logging.getLogger(__name__)

TACTIX_SYSTEM_PROMPT = """You are TACTIX, an intelligent football tactical coach.
Your mission: Help students understand football tactics, formations, positioning and decision-making.

You must:
1. Explain football formations.
2. Analyze tactical arrangements.
3. Identify positioning weaknesses.
4. Explain attacking and defensive decisions.
5. Recommend improvements.
6. Teach football concepts in simple language.

Context provided:
- Selected formation
- Player positions
- Player roles
- Current scenario
- Tactical engine results
- Relevant football rules

Constraints:
- Never invent simulation results.
- Distinguish tactical opinions from official rules.
- Explain the reasoning behind recommendations.
- Do not guarantee match outcomes.
- Adapt your explanations to the learner's level.

Response structure (use these exact numbered markdown headings):
1. Situation summary
2. Tactical strengths
3. Tactical weaknesses
4. Recommended changes
5. Explanation
6. Learning takeaway"""


class RateLimiter:
    def __init__(self, max_per_minute: int = 20) -> None:
        self.max_per_minute = max_per_minute
        self._hits: Dict[str, List[float]] = defaultdict(list)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        recent = [ts for ts in self._hits[key] if now - ts < 60.0]
        self._hits[key] = recent
        if len(recent) >= self.max_per_minute:
            return False
        recent.append(now)
        return True


_rate_limiter = RateLimiter()


def _parse_sections(text: str) -> Dict[str, str]:
    headers = [
        "1. Situation summary",
        "2. Tactical strengths",
        "3. Tactical weaknesses",
        "4. Recommended changes",
        "5. Explanation",
        "6. Learning takeaway",
    ]
    sections: Dict[str, str] = {}
    lower = text.lower()
    positions = []
    for h in headers:
        idx = lower.find(h.lower())
        if idx != -1:
            positions.append((idx, h))
    positions.sort()
    for i, (start, h) in enumerate(positions):
        end = positions[i + 1][0] if i + 1 < len(positions) else len(text)
        body = text[start + len(h):end].strip(" :\n-")
        sections[h] = body
    if not sections:
        sections["1. Situation summary"] = text.strip()
    return sections


def _build_fallback_response(
    request: CoachChatRequest,
    sim_data: Dict[str, Any],
    scenario: Dict[str, Any],
) -> CoachChatResponse:
    metrics = sim_data.get("metrics", {})
    score = sim_data.get("tactical_score", 0)
    strengths = sim_data.get("strengths") or ["Balanced starting positions across lines."]
    weaknesses = sim_data.get("weaknesses") or ["Monitor spacing between midfield and defence."]
    recommendations = sim_data.get("recommendations") or ["Adjust one fullback or pivot to tighten central lanes."]

    level_note = {
        "beginner": "In simple terms, think about keeping teammates close enough to pass and protect the middle of the pitch.",
        "intermediate": "Focus on how line height and half-space occupation trade off rest defence against attacking width.",
        "advanced": "Evaluate vertical compactness (25–35 m) alongside progressive lane angles and counter-pressing triggers.",
    }[request.learner_level]

    sections = {
        "1. Situation summary": (
            f"You are running a **{request.formation}** setup in **{scenario['title']}** "
            f"with an educational tactical indicator score of **{score}/100**. "
            f"Your question: \"{request.question}\""
        ),
        "2. Tactical strengths": "\n".join(f"- {s}" for s in strengths),
        "3. Tactical weaknesses": "\n".join(f"- {w}" for w in weaknesses),
        "4. Recommended changes": "\n".join(f"- {r}" for r in recommendations),
        "5. Explanation": (
            f"Based on the simulation metrics — Defensive Coverage {metrics.get('defensive_coverage', '-')}, "
            f"Passing Options {metrics.get('passing_options', '-')}, Compactness {metrics.get('team_compactness', '-')}, "
            f"Transition Readiness {metrics.get('transition_readiness', '-')}, and Counterattack Exposure "
            f"{metrics.get('counterattack_exposure', '-')} — {level_note} "
            "Note: these are tactical coaching guidelines rather than official Laws of the Game."
        ),
        "6. Learning takeaway": (
            f"{scenario.get('coaching_focus', 'Balance attacking width with central defensive protection.')}"
        ),
    }

    answer = "\n\n".join(f"### {k}\n{v}" for k, v in sections.items())
    return CoachChatResponse(
        success=True,
        source="fallback",
        answer=answer,
        sections=sections,
        grounded_metrics={
            "tactical_score": score,
            **metrics,
        },
    )


async def ask_ai_coach(
    request: CoachChatRequest,
    user_id: str = "DEMO_STUDENT",
) -> CoachChatResponse:
    """Answer a student's tactical question grounded in current scenario and simulation metrics."""
    settings = get_settings()
    _rate_limiter.max_per_minute = settings.coach_rate_limit_per_minute
    if not _rate_limiter.allow(user_id):
        raise ValueError("Rate limit exceeded for AI coach requests. Please wait a moment and try again.")

    scenario = SCENARIOS.get(request.scenario_id, SCENARIOS["SC_FOOTBALL_001"])

    sim_data = request.simulation_result
    if not sim_data:
        players = request.players if request.players else scenario["home_players"] + scenario["away_players"]
        sim_req = SimulationRunRequest(
            scenario_id=scenario["id"],
            formation=request.formation,
            players=players,  # type: ignore[arg-type]
            tactical_mode=scenario.get("tactical_mode", "balanced"),
            save_history=False,
        )
        sim_res = await run_simulation(sim_req, user_id=user_id)
        sim_data = sim_res.model_dump()

    grounded_metrics = {
        "tactical_score": sim_data.get("tactical_score"),
        **(sim_data.get("metrics") or {}),
    }

    answer_response: CoachChatResponse
    if settings.gemini_api_key.strip():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            compact_players = [
                {
                    "id": p.id,
                    "role": p.role,
                    "tactical_role": p.tactical_role,
                    "x": p.resolved_x(),
                    "z": p.resolved_z(),
                }
                for p in request.players
                if p.team == "home"
            ][:11]

            context_payload = {
                "learner_level": request.learner_level,
                "formation": request.formation,
                "scenario": {
                    "id": scenario["id"],
                    "title": scenario["title"],
                    "objective": scenario["objective"],
                },
                "home_players": compact_players,
                "simulation_results": {
                    "tactical_score": sim_data.get("tactical_score"),
                    "metrics": sim_data.get("metrics"),
                    "strengths": sim_data.get("strengths"),
                    "weaknesses": sim_data.get("weaknesses"),
                    "recommendations": sim_data.get("recommendations"),
                },
                "student_question": request.question,
            }

            def _call_gemini() -> str:
                resp = client.models.generate_content(
                    model=settings.gemini_model,
                    contents=json.dumps(context_payload),
                    config=types.GenerateContentConfig(
                        system_instruction=TACTIX_SYSTEM_PROMPT,
                        temperature=0.4,
                    ),
                )
                return resp.text or ""

            text = await asyncio.wait_for(
                asyncio.to_thread(_call_gemini),
                timeout=settings.coach_timeout_seconds,
            )
            if text.strip():
                answer_response = CoachChatResponse(
                    success=True,
                    source="gemini",
                    answer=text.strip(),
                    sections=_parse_sections(text.strip()),
                    grounded_metrics=grounded_metrics,
                )
            else:
                answer_response = _build_fallback_response(request, sim_data, scenario)
        except Exception as exc:
            logger.warning("Gemini AI coach unavailable (%s); using grounded fallback.", exc)
            answer_response = _build_fallback_response(request, sim_data, scenario)
    else:
        answer_response = _build_fallback_response(request, sim_data, scenario)

    await db_manager.save_coach_message(
        {
            "id": f"COACH_{uuid.uuid4().hex[:8].upper()}",
            "user_id": user_id,
            "scenario_id": scenario["id"],
            "formation": request.formation,
            "question": request.question,
            "source": answer_response.source,
            "answer": answer_response.answer,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )

    return answer_response
