"""Attacking width, final-third presence, half-space occupation, and goal threat analysis."""

from __future__ import annotations

from typing import Any, Dict, List


def analyze_attack(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Evaluate attacking width, depth, final-third occupation, and 5-channel spread."""
    outfield = [p for p in home_players if p["role"] != "goalkeeper"]
    if not outfield:
        return {
            "attacking_structure_score": 10.0,
            "strengths": [],
            "weaknesses": ["No outfield attackers available."],
            "recommendations": ["Position forwards and wide players in the attacking half."],
        }

    zs = [p["z"] for p in outfield]
    attacking_width = max(zs) - min(zs)
    width_score = min(100.0, (attacking_width / 48.0) * 100.0)

    # Final third & attacking half presence
    final_third = [p for p in outfield if p["x"] >= 70.0]
    adv_mid = [p for p in outfield if 55.0 <= p["x"] < 70.0]
    depth_presence = min(100.0, len(final_third) * 24.0 + len(adv_mid) * 12.0)

    # 5 vertical channels across 68m width (0-13.6, 13.6-27.2, 27.2-40.8, 40.8-54.4, 54.4-68)
    attacking_players = [p for p in outfield if p["x"] >= 50.0]
    occupied_channels = {min(4, max(0, int(p["z"] / 13.6))) for p in attacking_players}
    channel_score = (len(occupied_channels) / 5.0) * 100.0

    # Check if attacking players pin the away back line
    away_defs = [p for p in away_players if p["role"] == "defender"]
    away_line_x = (sum(p["x"] for p in away_defs) / len(away_defs)) if away_defs else 82.0
    pinning = sum(1 for p in final_third if p["x"] >= away_line_x - 14.0)
    pin_score = min(100.0, pinning * 30.0)

    attacking_score = max(
        15.0,
        min(100.0, 0.30 * width_score + 0.30 * depth_presence + 0.25 * channel_score + 0.15 * pin_score),
    )

    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    if attacking_width >= 42.0:
        strengths.append(f"Strong attacking width ({attacking_width:.1f}m) stretches the opposition back line.")
    else:
        weaknesses.append(f"Narrow attacking shape ({attacking_width:.1f}m width) allows opponents to defend centrally.")
        recommendations.append("Push wingers or fullbacks closer to the touchlines to stretch the defensive block.")

    if len(occupied_channels) >= 4:
        strengths.append(f"Attackers occupy {len(occupied_channels)} of 5 vertical channels.")
    elif len(attacking_players) <= 2:
        weaknesses.append("Too few players positioned ahead of the ball to threaten the opposition defence.")
        recommendations.append("Advance at least one central midfielder into the half-spaces to support the striker.")

    return {
        "attacking_structure_score": round(attacking_score, 1),
        "occupied_channels": len(occupied_channels),
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }
