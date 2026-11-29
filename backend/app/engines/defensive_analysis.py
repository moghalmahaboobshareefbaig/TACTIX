"""Defensive coverage, danger-zone protection, and defensive line height analysis."""

from __future__ import annotations

import math
from typing import Any, Dict, List


DANGER_ZONES = [
    ("Central Box Edge", 17.5, 34.0, 12.0),
    ("Left Half-Space", 24.0, 21.0, 11.5),
    ("Right Half-Space", 24.0, 47.0, 11.5),
    ("Zone 14 (Pivot Pocket)", 30.0, 34.0, 11.0),
    ("Left Channel Behind", 14.0, 14.0, 12.0),
    ("Right Channel Behind", 14.0, 54.0, 12.0),
]


def analyze_defense(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
    ball: Dict[str, float],
) -> Dict[str, Any]:
    """Evaluate defensive zone coverage, defensive line height, and counterattack exposure."""
    defenders = [p for p in home_players if p["role"] == "defender"]
    outfield = [p for p in home_players if p["role"] != "goalkeeper"]
    gk = next((p for p in home_players if p["role"] == "goalkeeper"), None)

    if not outfield:
        return {
            "defensive_coverage_score": 15.0,
            "counterattack_exposure": 90.0,
            "defensive_line_x": 0.0,
            "heatmap_zones": [],
            "strengths": [],
            "weaknesses": ["No outfield defenders configured."],
            "recommendations": ["Add defenders to protect the penalty area."],
        }

    def_xs = [p["x"] for p in defenders] if defenders else [min(p["x"] for p in outfield)]
    def_line_x = sum(def_xs) / len(def_xs)

    heatmap_zones: List[Dict[str, Any]] = []
    zone_scores: List[float] = []

    for label, zx, zz, radius in DANGER_ZONES:
        # Weight defenders & midfielders stronger than forwards
        best_cover = 0.0
        for p in outfield:
            dist = math.hypot(p["x"] - zx, p["z"] - zz)
            role_weight = 1.0 if p["role"] == "defender" else (0.9 if p["role"] == "midfielder" else 0.5)
            cover = max(0.0, 1.0 - dist / (radius * 1.65)) * role_weight
            best_cover = max(best_cover, cover)

        # Penalize if an away attacker sits unchallenged near this zone
        threat = 0.0
        for opp in away_players:
            if opp["role"] in ("forward", "midfielder"):
                odist = math.hypot(opp["x"] - zx, opp["z"] - zz)
                if odist < radius:
                    threat = max(threat, 1.0 - odist / radius)

        net_cover = max(0.0, min(1.0, best_cover - 0.25 * threat))
        zone_scores.append(net_cover * 100.0)
        status = "covered" if net_cover >= 0.6 else ("caution" if net_cover >= 0.35 else "exposed")
        heatmap_zones.append(
            {
                "label": label,
                "x": zx,
                "z": zz,
                "radius": radius,
                "intensity": round(1.0 - net_cover, 2),
                "status": status,
            }
        )

    avg_zone_cover = sum(zone_scores) / len(zone_scores)

    # Check high line vs opponent forwards
    away_forwards = [p for p in away_players if p["role"] == "forward"]
    deepest_away_fwd = min((p["x"] for p in away_forwards), default=52.5)
    behind_space = max(0.0, def_line_x - 18.0)

    # Fullback advancement check
    wide_defenders = [p for p in defenders if abs(p["z"] - 34.0) > 15.0]
    advanced_fullbacks = [p for p in wide_defenders if p["x"] > 48.0]

    exposure = min(
        100.0,
        max(
            5.0,
            (behind_space * 1.15)
            + (18.0 if def_line_x > deepest_away_fwd + 4.0 else 0.0)
            + len(advanced_fullbacks) * 12.0
            + (15.0 if len(defenders) < 3 else 0.0),
        ),
    )

    gk_penalty = 0.0
    if gk and gk["x"] > 22.0 and ball.get("x", 52.5) < 48.0:
        gk_penalty = 12.0

    defensive_score = max(10.0, min(100.0, avg_zone_cover * 0.72 + (100.0 - exposure) * 0.28 - gk_penalty))

    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    if defensive_score >= 74.0:
        strengths.append("Central penalty-box lanes and half-spaces are well shielded.")
    if len(advanced_fullbacks) == 2:
        weaknesses.append("Both fullbacks are pushed high simultaneously, exposing both defensive flanks.")
        recommendations.append("Keep one fullback deeper to form a three-player rest-defence line.")
    elif len(advanced_fullbacks) == 1:
        side = "right" if advanced_fullbacks[0]["z"] > 34.0 else "left"
        weaknesses.append(f"The {side} defensive channel is exposed behind an advanced fullback.")
        recommendations.append(f"Tuck the {side} fullback inward or slide a holding midfielder to cover the {side} channel.")

    if def_line_x > 46.0 and ball.get("x", 52.5) < 55.0:
        weaknesses.append(f"Defensive line is very high ({def_line_x:.1f}m) while the ball is in your half, leaving space behind.")
        recommendations.append("Drop the centre-backs 8–12m toward goal to reduce through-ball space.")

    exposed_zones = [z["label"] for z in heatmap_zones if z["status"] == "exposed"]
    if exposed_zones:
        weaknesses.append(f"Uncovered defensive danger zone(s): {', '.join(exposed_zones[:2])}.")
        recommendations.append(f"Position a defender or pivot closer to {exposed_zones[0]}.")

    return {
        "defensive_coverage_score": round(defensive_score, 1),
        "counterattack_exposure": round(exposure, 1),
        "defensive_line_x": round(def_line_x, 1),
        "heatmap_zones": heatmap_zones,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }
