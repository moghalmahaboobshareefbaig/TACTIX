"""Attacking-to-defensive and defensive-to-attacking transition readiness analysis."""

from __future__ import annotations

from typing import Any, Dict, List


def analyze_transition(
    home_players: List[Dict[str, Any]],
    ball: Dict[str, float],
) -> Dict[str, Any]:
    """Evaluate rest-defence behind the ball and forward counterattack outlets."""
    outfield = [p for p in home_players if p["role"] != "goalkeeper"]
    if not outfield:
        return {
            "transition_readiness_score": 15.0,
            "strengths": [],
            "weaknesses": ["No outfield players positioned for transitions."],
            "recommendations": ["Keep both rest-defence players behind the ball and an outlet ahead."],
        }

    bx = float(ball.get("x", 52.5))
    behind_ball = [p for p in outfield if p["x"] <= bx + 2.0]
    ahead_ball = [p for p in outfield if p["x"] > bx + 4.0]

    # Ideal rest defence: 3-6 players behind ball; ideal outlets: 2-4 players ahead
    rest_count = len(behind_ball)
    outlet_count = len(ahead_ball)

    if 3 <= rest_count <= 7:
        rest_score = 92.0
    elif rest_count == 2 or rest_count == 8:
        rest_score = 72.0
    else:
        rest_score = 42.0

    if 2 <= outlet_count <= 5:
        outlet_score = 90.0
    elif outlet_count == 1 or outlet_count == 6:
        outlet_score = 68.0
    else:
        outlet_score = 40.0

    # Balance penalty if everyone is stacked in one half
    avg_x = sum(p["x"] for p in outfield) / len(outfield)
    balance_penalty = max(0.0, abs(avg_x - 46.0) - 18.0) * 1.4

    transition_score = max(15.0, min(100.0, 0.55 * rest_score + 0.45 * outlet_score - balance_penalty))

    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    if rest_count >= 4 and outlet_count >= 2:
        strengths.append(f"Balanced transition shape: {rest_count} players in rest defence with {outlet_count} forward outlets.")
    if rest_count <= 2:
        weaknesses.append("Too few players behind the ball creates severe counterattack vulnerability.")
        recommendations.append("Keep at least 3 defenders/holding midfielders behind the ball as rest defence.")
    if outlet_count == 0:
        weaknesses.append("No players positioned ahead of the ball to launch a counterattack after winning possession.")
        recommendations.append("Leave one forward higher up the pitch as a fast transition outlet.")

    return {
        "transition_readiness_score": round(transition_score, 1),
        "rest_defence_count": rest_count,
        "forward_outlet_count": outlet_count,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }
