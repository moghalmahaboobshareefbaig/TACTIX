"""Passing lanes, interception risk, and forward passing availability analysis."""

from __future__ import annotations

import math
from typing import Any, Dict, List, Tuple


def _point_to_segment_distance(
    px: float, pz: float, ax: float, az: float, bx: float, bz: float
) -> Tuple[float, float]:
    """Return (perpendicular distance from P to segment AB, projection t in [0, 1])."""
    abx = bx - ax
    abz = bz - az
    len_sq = abx * abx + abz * abz
    if len_sq < 1e-6:
        return math.hypot(px - ax, pz - az), 0.0
    t = max(0.0, min(1.0, ((px - ax) * abx + (pz - az) * abz) / len_sq))
    cx = ax + t * abx
    cz = az + t * abz
    return math.hypot(px - cx, pz - cz), t


def analyze_passing(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
    ball: Dict[str, float],
) -> Dict[str, Any]:
    """Evaluate unobstructed passing lanes, progressive options, and passing network density."""
    if len(home_players) < 2:
        return {
            "passing_options_score": 10.0,
            "forward_pass_count": 0,
            "open_lane_count": 0,
            "passing_lanes": [],
            "strengths": [],
            "weaknesses": ["Not enough teammates to evaluate passing options."],
            "recommendations": ["Place outfield teammates across midfield and wide channels."],
        }

    bx = float(ball.get("x", 52.5))
    bz = float(ball.get("z", 34.0))

    # Identify ball-nearest home player as primary passer
    carrier = min(home_players, key=lambda p: math.hypot(p["x"] - bx, p["z"] - bz))

    lanes: List[Dict[str, Any]] = []
    open_lanes = 0
    forward_lanes = 0

    # Evaluate carrier's direct options and key outfield triangle connections
    for target in home_players:
        if target["id"] == carrier["id"]:
            continue
        dist = math.hypot(target["x"] - carrier["x"], target["z"] - carrier["z"])
        if dist < 3.0 or dist > 46.0:
            continue

        # Check opposition interception corridor (within 3.2m of segment)
        min_opp_dist = 999.0
        for opp in away_players:
            d, t = _point_to_segment_distance(
                opp["x"], opp["z"], carrier["x"], carrier["z"], target["x"], target["z"]
            )
            if 0.08 <= t <= 0.94:
                min_opp_dist = min(min_opp_dist, d)

        blocked = min_opp_dist < 3.2
        ideal_dist_score = 1.0 - abs(dist - 18.0) / 34.0
        safety_score = min(1.0, min_opp_dist / 8.0)
        quality = max(0.05, min(1.0, 0.45 * ideal_dist_score + 0.55 * safety_score))

        if not blocked:
            open_lanes += 1
            if target["x"] > carrier["x"] + 3.0:
                forward_lanes += 1

        lanes.append(
            {
                "from_id": carrier["id"],
                "to_id": target["id"],
                "from_pos": [round(carrier["x"], 2), round(carrier["z"], 2)],
                "to_pos": [round(target["x"], 2), round(target["z"], 2)],
                "quality": round(quality, 2),
                "blocked": blocked,
            }
        )

    # Also compute overall team passing connectivity (pairs 7–28m apart unobstructed)
    team_connections = 0
    outfield = [p for p in home_players if p["role"] != "goalkeeper"]
    for i in range(len(outfield)):
        for j in range(i + 1, len(outfield)):
            p1, p2 = outfield[i], outfield[j]
            d = math.hypot(p1["x"] - p2["x"], p1["z"] - p2["z"])
            if 7.0 <= d <= 28.0:
                blocked = any(
                    _point_to_segment_distance(o["x"], o["z"], p1["x"], p1["z"], p2["x"], p2["z"])[0] < 2.8
                    for o in away_players
                )
                if not blocked:
                    team_connections += 1

    # Normalize score: good team has >=5 open carrier lanes, >=2 forward lanes, >=12 team connections
    carrier_score = min(100.0, open_lanes * 14.0)
    forward_score = min(100.0, forward_lanes * 25.0)
    network_score = min(100.0, (team_connections / 14.0) * 100.0)

    passing_score = max(12.0, min(100.0, 0.40 * carrier_score + 0.30 * forward_score + 0.30 * network_score))

    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    if open_lanes >= 4:
        strengths.append(f"Ball carrier ({carrier['id']}) has {open_lanes} unobstructed passing options.")
    if forward_lanes >= 2:
        strengths.append(f"{forward_lanes} progressive forward passing lanes are open.")
    if forward_lanes == 0:
        weaknesses.append("No unobstructed forward passing routes are available from the ball carrier.")
        recommendations.append("Move a midfielder or winger into a half-space pocket between opposition lines to create a forward lane.")
    if open_lanes <= 2:
        weaknesses.append("Passing options around the ball are tightly congested or blocked.")
        recommendations.append("Create 12–20m supporting angles on both sides of the ball carrier.")

    lanes.sort(key=lambda l: (l["blocked"], -l["quality"]))
    return {
        "passing_options_score": round(passing_score, 1),
        "forward_pass_count": forward_lanes,
        "open_lane_count": open_lanes,
        "passing_lanes": lanes[:8],
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }
