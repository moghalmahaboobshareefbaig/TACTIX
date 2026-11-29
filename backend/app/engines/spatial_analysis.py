"""Spatial geometry, boundary validation, compactness, width, and depth analysis."""

from __future__ import annotations

import math
from typing import Any, Dict, List, Tuple

from app.models.football_data import PITCH_LENGTH, PITCH_WIDTH


def clamp_and_normalize_players(raw_players: List[Any]) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Normalize player dictionaries to 105x68m coordinates and report boundary/overlap warnings."""
    warnings: List[str] = []
    normalized: List[Dict[str, Any]] = []

    for item in raw_players:
        if hasattr(item, "resolved_x"):
            x = item.resolved_x()
            z = item.resolved_z()
            pid = item.id
            team = item.team
            number = item.number
            role = item.role
            tactical_role = item.tactical_role or role.upper()[:3]
            attrs = item.attributes.model_dump() if hasattr(item.attributes, "model_dump") else dict(item.attributes)
        else:
            pos = item.get("position") or {}
            x = float(item.get("x") if item.get("x") is not None else pos.get("x", 52.5))
            z = float(item.get("z") if item.get("z") is not None else pos.get("z", pos.get("y", 34.0)))
            pid = str(item.get("id") or item.get("player_id") or "P00")
            team = item.get("team", "home")
            number = int(item.get("number", 1))
            role = item.get("role", "midfielder")
            tactical_role = item.get("tactical_role") or role.upper()[:3]
            attrs = dict(item.get("attributes") or {"speed": 75, "passing": 75, "defending": 70, "stamina": 80})

        clamped_x = max(0.5, min(PITCH_LENGTH - 0.5, x))
        clamped_z = max(0.5, min(PITCH_WIDTH - 0.5, z))
        if abs(clamped_x - x) > 0.01 or abs(clamped_z - z) > 0.01:
            warnings.append(
                f"Player {pid} was outside pitch bounds ({x:.1f}, {z:.1f}) and was clamped inside 105×68m."
            )

        normalized.append(
            {
                "id": pid,
                "team": team,
                "number": number,
                "role": role,
                "tactical_role": tactical_role,
                "x": clamped_x,
                "z": clamped_z,
                "attributes": attrs,
            }
        )

    # Check overlapping teammates
    for team in ("home", "away"):
        team_players = [p for p in normalized if p["team"] == team]
        overlaps = 0
        for i in range(len(team_players)):
            for j in range(i + 1, len(team_players)):
                dist = math.hypot(
                    team_players[i]["x"] - team_players[j]["x"],
                    team_players[i]["z"] - team_players[j]["z"],
                )
                if dist < 2.2:
                    overlaps += 1
        if overlaps > 0 and team == "home":
            warnings.append(
                f"{overlaps} pair(s) of home players are overlapping (<2.2m apart), reducing spatial coverage."
            )

    return normalized, warnings


def analyze_spatial_structure(home_players: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Compute width, depth, nearest-neighbor separation, inter-line gaps, and compactness score."""
    outfield = [p for p in home_players if p["role"] != "goalkeeper"]
    if len(outfield) < 2:
        return {
            "team_width_m": 0.0,
            "team_depth_m": 0.0,
            "average_separation_m": 0.0,
            "def_mid_gap_m": 0.0,
            "mid_fwd_gap_m": 0.0,
            "overlap_count": 0,
            "compactness_score": 25.0,
            "strengths": [],
            "weaknesses": ["Insufficient outfield players to form a compact structure."],
            "recommendations": ["Ensure a full 11-player lineup with balanced lines."],
        }

    xs = [p["x"] for p in outfield]
    zs = [p["z"] for p in outfield]
    width = max(zs) - min(zs)
    depth = max(xs) - min(xs)

    # Nearest-neighbor separation and overlap detection
    nearest_dists: List[float] = []
    overlap_count = 0
    for i, p in enumerate(outfield):
        dists = [
            math.hypot(p["x"] - q["x"], p["z"] - q["z"])
            for j, q in enumerate(outfield)
            if i != j
        ]
        min_d = min(dists)
        nearest_dists.append(min_d)
        if min_d < 2.5:
            overlap_count += 1

    avg_sep = sum(nearest_dists) / len(nearest_dists)

    defenders = [p["x"] for p in outfield if p["role"] == "defender"]
    midfielders = [p["x"] for p in outfield if p["role"] == "midfielder"]
    forwards = [p["x"] for p in outfield if p["role"] == "forward"]

    def_x = sum(defenders) / len(defenders) if defenders else min(xs)
    mid_x = sum(midfielders) / len(midfielders) if midfielders else (min(xs) + max(xs)) / 2.0
    fwd_x = sum(forwards) / len(forwards) if forwards else max(xs)

    def_mid_gap = abs(mid_x - def_x)
    mid_fwd_gap = abs(fwd_x - mid_x)

    # Ideal team depth is ~28–40m, ideal inter-line gap ~12–20m, ideal avg nearest neighbor ~10–17m
    depth_penalty = 0.0
    if depth < 18.0:
        depth_penalty = (18.0 - depth) * 2.0
    elif depth > 44.0:
        depth_penalty = (depth - 44.0) * 1.6

    gap_penalty = max(0.0, def_mid_gap - 22.0) * 1.8 + max(0.0, mid_fwd_gap - 24.0) * 1.4
    sep_penalty = max(0.0, 7.0 - avg_sep) * 4.0 + max(0.0, avg_sep - 19.0) * 2.2
    overlap_penalty = overlap_count * 7.0

    compactness = max(10.0, min(100.0, 94.0 - depth_penalty - gap_penalty - sep_penalty - overlap_penalty))

    strengths: List[str] = []
    weaknesses: List[str] = []
    recommendations: List[str] = []

    if compactness >= 78.0:
        strengths.append(f"Compact inter-line distances ({depth:.1f}m team depth, {avg_sep:.1f}m spacing).")
    if def_mid_gap > 24.0:
        weaknesses.append(f"Large {def_mid_gap:.1f}m gap between defenders and midfielders opens space between the lines.")
        recommendations.append("Step the back line up or drop the holding midfielders to keep the defence-to-midfield gap under 20m.")
    if mid_fwd_gap > 25.0:
        weaknesses.append(f"Forwards are isolated ({mid_fwd_gap:.1f}m ahead of midfield).")
        recommendations.append("Push central midfielders closer to the forward line or drop a striker to link play.")
    if overlap_count >= 2:
        weaknesses.append("Multiple players occupy nearly identical zones, causing crowding.")
        recommendations.append("Spread teammates into distinct vertical channels to maximize pitch coverage.")

    return {
        "team_width_m": round(width, 1),
        "team_depth_m": round(depth, 1),
        "average_separation_m": round(avg_sep, 1),
        "def_mid_gap_m": round(def_mid_gap, 1),
        "mid_fwd_gap_m": round(mid_fwd_gap, 1),
        "overlap_count": overlap_count,
        "compactness_score": round(compactness, 1),
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }
