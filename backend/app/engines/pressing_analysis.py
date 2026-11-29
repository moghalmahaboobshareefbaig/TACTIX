"""High-pressing proximity, support distance, and outlet obstruction analysis."""

from __future__ import annotations

import math
from typing import Any, Dict, List


def analyze_pressing(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
    ball: Dict[str, float],
) -> Dict[str, Any]:
    """Evaluate pressing intensity near the ball and midfield support behind the press."""
    outfield = [p for p in home_players if p["role"] != "goalkeeper"]
    if not outfield:
        return {
            "pressing_effectiveness_score": 15.0,
            "strengths": [],
            "weaknesses": ["No outfield players to apply pressure."],
            "recommendations": ["Position forwards closer to the ball carrier."],
        }

    bx = float(ball.get("x", 52.5))
    bz = float(ball.get("z", 34.0))

    dists_to_ball = sorted(math.hypot(p["x"] - bx, p["z"] - bz) for p in outfield)
    nearest = dists_to_ball[0]
    second_nearest = dists_to_ball[1] if len(dists_to_ball) > 1 else nearest
    third_nearest = dists_to_ball[2] if len(dists_to_ball) > 2 else second_nearest

    # Ideal first presser <= 7m, second cover <= 14m, third <= 20m
    first_press = max(0.0, 100.0 - max(0.0, nearest - 4.0) * 5.0)
    support_press = max(0.0, 100.0 - max(0.0, second_nearest - 10.0) * 3.8 - max(0.0, third_nearest - 15.0) * 2.2)

    # Check how many away midfield/defender outlets near ball have a home marker within 9m
    ball_half_opps = [o for o in away_players if o["role"] != "goalkeeper" and abs(o["x"] - bx) < 28.0]
    marked = 0
    for opp in ball_half_opps:
        if any(math.hypot(p["x"] - opp["x"], p["z"] - opp["z"]) <= 9.5 for p in outfield):
            marked += 1
    outlet_ratio = (marked / len(ball_half_opps) * 100.0) if ball_half_opps else 75.0

    pressing_score = max(12.0, min(100.0, 0.40 * first_press + 0.35 * support_press + 0.25 * outlet_ratio))

    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    if nearest <= 8.0 and second_nearest <= 15.0:
        strengths.append("Coordinated pressing unit with immediate second-player cover around the ball.")
    if nearest > 14.0:
        weaknesses.append(f"Nearest presser is {nearest:.1f}m from the ball, giving the opponent time on possession.")
        recommendations.append("Step the nearest forward or midfielder within 6–8m of the ball to initiate the press.")
    if second_nearest > 20.0:
        weaknesses.append("First presser lacks nearby cover, making it easy to bypass the press with a one-two.")
        recommendations.append("Bring the closest midfielder up within 12–15m to lock down short passing outlets.")

    return {
        "pressing_effectiveness_score": round(pressing_score, 1),
        "nearest_presser_m": round(nearest, 1),
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }
