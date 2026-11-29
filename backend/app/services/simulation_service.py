"""Orchestrates tactical analysis engines, multi-step kick playback, strategy visuals, and next-move prediction."""

from __future__ import annotations

from datetime import datetime, timezone
import math
from typing import Any, Dict, List, Optional, Tuple
import uuid

from app.database.turso import db_manager
from app.engines.attacking_analysis import analyze_attack
from app.engines.defensive_analysis import analyze_defense
from app.engines.passing_analysis import analyze_passing
from app.engines.pressing_analysis import analyze_pressing
from app.engines.spatial_analysis import analyze_spatial_structure, clamp_and_normalize_players
from app.engines.transition_analysis import analyze_transition
from app.models.football_data import PITCH_LENGTH, PITCH_WIDTH, SCENARIOS, mirror_formation_to_away
from app.schemas.tactix import (
    SimulationCompareRequest,
    SimulationCompareResponse,
    SimulationRunRequest,
    SimulationRunResponse,
    TacticalMetrics,
)


def _dedupe(items: List[str], limit: int = 5) -> List[str]:
    seen = set()
    result = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
        if len(result) >= limit:
            break
    return result


def _label(p: Dict[str, Any]) -> str:
    return f"#{p.get('number', '?')} {p.get('tactical_role') or p.get('role', '')}".strip()


def _smooth(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def _plan_kicks_and_prediction(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
    ball: Dict[str, float],
    paths: List[Any],
    passing: Dict[str, Any],
    defense: Dict[str, Any],
    tactical_mode: str,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any], Dict[str, Any]]:
    """Build 2-step kick sequence, strategy overlays, and strategy-based next-move prediction."""
    bx0 = float(ball.get("x", 52.5))
    bz0 = float(ball.get("z", 34.0))

    # Check user-drawn pass paths first
    user_passes = [
        p for p in paths
        if (p.path_type if hasattr(p, "path_type") else p.get("path_type")) == "pass"
        and len(p.points if hasattr(p, "points") else p.get("points", [])) >= 2
    ]

    all_outfield = [p for p in home_players if p["role"] != "goalkeeper"] or home_players
    carrier = min(home_players, key=lambda p: math.hypot(p["x"] - bx0, p["z"] - bz0))

    open_lanes = [l for l in passing.get("passing_lanes", []) if not l.get("blocked")]
    if not open_lanes:
        open_lanes = passing.get("passing_lanes", [])

    def _find_p(pid: str) -> Optional[Dict[str, Any]]:
        return next((p for p in home_players if p["id"] == pid), None)

    forwards = sorted([p for p in all_outfield if p["role"] == "forward"], key=lambda p: -p["x"])
    mids = sorted([p for p in all_outfield if p["role"] == "midfielder"], key=lambda p: -p["x"])
    defs = sorted([p for p in all_outfield if p["role"] == "defender"], key=lambda p: p["x"])

    kick_events: List[Dict[str, Any]] = []

    if user_passes:
        up = user_passes[0]
        pid = up.player_id if hasattr(up, "player_id") else up.get("player_id")
        pts = up.points if hasattr(up, "points") else up.get("points")
        actor = _find_p(pid) or carrier
        target_pt = [float(pts[-1][0]), float(pts[-1][1])]
        target = min(
            [p for p in home_players if p["id"] != actor["id"]] or [actor],
            key=lambda p: math.hypot(p["x"] - target_pt[0], p["z"] - target_pt[1]),
        )
        kick_events.append(
            {
                "step": 1,
                "kick_t": 0.14,
                "arrive_t": 0.48,
                "actor_id": actor["id"],
                "actor_label": _label(actor),
                "target_id": target["id"],
                "target_label": _label(target),
                "action_type": "pass",
                "description": f"{_label(actor)} executes drawn pass toward {_label(target)}",
                "from_pos": [round(actor["x"], 2), round(actor["z"], 2)],
                "to_pos": [round(target_pt[0], 2), round(target_pt[1], 2)],
                "loft_height": 1.1,
            }
        )
        second_actor = target
    elif tactical_mode == "defensive":
        # Defensive mode: away carrier passes forward into half-space, home defender/CDM clears or counters
        away_carrier = min(away_players, key=lambda p: math.hypot(p["x"] - bx0, p["z"] - bz0))
        away_target = min(
            [p for p in away_players if p["id"] != away_carrier["id"]] or [away_carrier],
            key=lambda p: p["x"],
        )
        home_interceptor = min(
            all_outfield,
            key=lambda p: math.hypot(p["x"] - away_target["x"], p["z"] - away_target["z"]),
        )
        kick_events.append(
            {
                "step": 1,
                "kick_t": 0.12,
                "arrive_t": 0.45,
                "actor_id": away_carrier["id"],
                "actor_label": f"Away {_label(away_carrier)}",
                "target_id": away_target["id"],
                "target_label": f"Away {_label(away_target)}",
                "action_type": "through_ball",
                "description": f"Opposition probes forward lane toward Away {_label(away_target)}",
                "from_pos": [round(bx0, 2), round(bz0, 2)],
                "to_pos": [round((away_target["x"] + home_interceptor["x"]) / 2, 2), round((away_target["z"] + home_interceptor["z"]) / 2, 2)],
                "loft_height": 0.7,
            }
        )
        relief_target = forwards[0] if forwards else (mids[0] if mids else home_interceptor)
        kick_events.append(
            {
                "step": 2,
                "kick_t": 0.56,
                "arrive_t": 0.90,
                "actor_id": home_interceptor["id"],
                "actor_label": _label(home_interceptor),
                "target_id": relief_target["id"],
                "target_label": _label(relief_target),
                "action_type": "clearance",
                "description": f"{_label(home_interceptor)} steps in, wins possession & kicks long to {_label(relief_target)}",
                "from_pos": kick_events[0]["to_pos"],
                "to_pos": [round(min(96.0, relief_target["x"] + 6.0), 2), round(relief_target["z"], 2)],
                "loft_height": 2.4,
            }
        )
        second_actor = relief_target
    elif tactical_mode == "pressing":
        # Pressing mode: away defender tries short pass, home front press traps & strikes
        away_carrier = min(away_players, key=lambda p: math.hypot(p["x"] - bx0, p["z"] - bz0))
        presser = min(all_outfield, key=lambda p: math.hypot(p["x"] - bx0, p["z"] - bz0))
        second_presser = forwards[0] if forwards and forwards[0]["id"] != presser["id"] else (mids[0] if mids else presser)
        trap_pt = [round((bx0 + presser["x"]) / 2, 2), round((bz0 + presser["z"]) / 2, 2)]
        kick_events.append(
            {
                "step": 1,
                "kick_t": 0.14,
                "arrive_t": 0.44,
                "actor_id": away_carrier["id"],
                "actor_label": f"Away {_label(away_carrier)}",
                "target_id": presser["id"],
                "target_label": _label(presser),
                "action_type": "press_trap",
                "description": f"{_label(presser)} closes cover shadow, forcing rushed pass into trap",
                "from_pos": [round(bx0, 2), round(bz0, 2)],
                "to_pos": trap_pt,
                "loft_height": 0.35,
            }
        )
        kick_events.append(
            {
                "step": 2,
                "kick_t": 0.54,
                "arrive_t": 0.88,
                "actor_id": presser["id"],
                "actor_label": _label(presser),
                "target_id": second_presser["id"],
                "target_label": _label(second_presser),
                "action_type": "through_ball",
                "description": f"{_label(presser)} intercepts & threads quick vertical pass to {_label(second_presser)}",
                "from_pos": trap_pt,
                "to_pos": [round(min(98.0, second_presser["x"] + 8.0), 2), round(second_presser["z"], 2)],
                "loft_height": 0.55,
            }
        )
        second_actor = second_presser
    else:
        # Attacking / Transition / Balanced: progressive pass -> box shot or wide cross
        best_lane = max(
            open_lanes,
            key=lambda l: (l["to_pos"][0] - l["from_pos"][0]) * 0.6 + l["quality"] * 25.0,
            default=None,
        )
        t1 = (_find_p(best_lane["to_id"]) if best_lane else None) or (mids[0] if mids else carrier)
        kick_events.append(
            {
                "step": 1,
                "kick_t": 0.14,
                "arrive_t": 0.48,
                "actor_id": carrier["id"],
                "actor_label": _label(carrier),
                "target_id": t1["id"],
                "target_label": _label(t1),
                "action_type": "pass",
                "description": f"{_label(carrier)} drives crisp pass into {_label(t1)}",
                "from_pos": [round(carrier["x"], 2), round(carrier["z"], 2)],
                "to_pos": [round(min(96.0, t1["x"] + 2.5), 2), round(t1["z"], 2)],
                "loft_height": 0.65,
            }
        )
        striker = forwards[0] if forwards and forwards[0]["id"] != t1["id"] else t1
        if t1["x"] > 64.0 and abs(t1["z"] - 34.0) > 15.0:
            action2 = "cross"
            to_pt2 = [91.0, 34.0]
            loft2 = 2.6
            desc2 = f"{_label(t1)} whips curved cross into central box for {_label(striker)}"
        elif striker["x"] >= 74.0:
            action2 = "shot"
            to_pt2 = [103.5, 34.0]
            loft2 = 1.4
            desc2 = f"{_label(t1)} feeds {_label(striker)} attacking the penalty box"
        else:
            action2 = "through_ball"
            to_pt2 = [round(min(97.0, striker["x"] + 9.0), 2), round(striker["z"], 2)]
            loft2 = 0.85
            desc2 = f"{_label(t1)} plays line-breaking through ball ahead of {_label(striker)}"

        kick_events.append(
            {
                "step": 2,
                "kick_t": 0.56,
                "arrive_t": 0.90,
                "actor_id": t1["id"],
                "actor_label": _label(t1),
                "target_id": striker["id"],
                "target_label": _label(striker),
                "action_type": action2,
                "description": desc2,
                "from_pos": kick_events[0]["to_pos"],
                "to_pos": to_pt2,
                "loft_height": loft2,
            }
        )
        second_actor = striker

    # Strategy Visuals
    def_line_x = defense.get("defensive_line_x", 22.0)
    mid_line_x = sum(p["x"] for p in mids) / len(mids) if mids else (def_line_x + 20.0)
    strategy_titles = {
        "defensive": ("Compact Block & Counter Relief", "Back four slides centrally to seal Zone 14 while preserving a fast forward relief outlet."),
        "attacking": ("Half-Space Penetration & Box Overload", "Wide forwards pin fullbacks while midfielders thread passes into half-spaces and the box."),
        "pressing": ("Cover-Shadow High Pressing Trap", "Front line curves runs to block central pivots, forcing play toward the touchline trap."),
        "transition": ("Rapid Vertical Counterattack", "Immediate vertical pass into advanced outlets before the opposition rest defence can reset."),
        "balanced": ("Structured Passing Triangles", "Balanced spacing between lines keeps 3+ unobstructed progressive passing lanes open."),
    }
    st_name, st_summary = strategy_titles.get(tactical_mode, strategy_titles["balanced"])
    strategy_visuals = {
        "strategy_name": st_name,
        "strategy_summary": st_summary,
        "defensive_line_x": round(def_line_x, 1),
        "midfield_line_x": round(mid_line_x, 1),
        "press_target": [round(bx0, 1), round(bz0, 1)] if tactical_mode == "pressing" else None,
        "target_zone": kick_events[-1]["to_pos"] if kick_events else [82.0, 34.0],
    }

    # Strategy-Based Next-Move Prediction
    last_pos = kick_events[-1]["to_pos"] if kick_events else [bx0, bz0]
    exposed_zones = [z for z in defense.get("heatmap_zones", []) if z.get("status") == "exposed"]
    top_lane = open_lanes[0] if open_lanes else None

    if tactical_mode == "defensive":
        if exposed_zones:
            ez = exposed_zones[0]
            nearest_def = min(defs or all_outfield, key=lambda p: math.hypot(p["x"] - ez["x"], p["z"] - ez["z"]))
            next_pred = {
                "strategy": "Defensive Block",
                "action_type": "Tactical Shift / Cover",
                "headline": f"Shift {_label(nearest_def)} to seal {ez['label']}",
                "actor_id": nearest_def["id"],
                "target_id": None,
                "from_pos": [round(nearest_def["x"], 2), round(nearest_def["z"], 2)],
                "to_pos": [round(ez["x"], 2), round(ez["z"], 2)],
                "confidence": int(min(94, 72 + (100 - defense["defensive_coverage_score"]) * 0.3)),
                "reasoning": f"Under Defensive strategy, {ez['label']} is currently exposed. Sliding {_label(nearest_def)} inward cuts off the central shooting/through-ball lane.",
                "alternative_move": f"Drop holding midfielder 5 m deeper to screen Zone 14 before springing counter to {_label(second_actor)}.",
            }
        else:
            outlet = forwards[0] if forwards else second_actor
            next_pred = {
                "strategy": "Defensive Counter",
                "action_type": "Counterattack Release",
                "headline": f"Release early diagonal ball to {_label(outlet)}",
                "actor_id": second_actor["id"],
                "target_id": outlet["id"],
                "from_pos": last_pos,
                "to_pos": [round(min(96.0, outlet["x"] + 10.0), 2), round(outlet["z"], 2)],
                "confidence": 81,
                "reasoning": "Defensive zones are compact and shielded; the optimal next move after winning possession is an immediate relief pass behind the high opposition fullback.",
                "alternative_move": "Recycle calmly across the back four to draw the press and protect the lead.",
            }
    elif tactical_mode == "pressing":
        away_pivot = min(away_players, key=lambda p: math.hypot(p["x"] - last_pos[0], p["z"] - last_pos[1]))
        next_pred = {
            "strategy": "High Pressing Trap",
            "action_type": "Finishing / Quick Combination",
            "headline": f"{_label(second_actor)} attacks box on turnover vs Away {_label(away_pivot)}",
            "actor_id": second_actor["id"],
            "target_id": None,
            "from_pos": last_pos,
            "to_pos": [96.0, 34.0] if last_pos[0] > 68.0 else [round(min(94.0, last_pos[0] + 15.0), 2), 34.0],
            "confidence": int(min(92, 68 + passing.get("open_lane_count", 2) * 4)),
            "reasoning": "Winning the ball in the pressing zone leaves the opponent unorganized; attacking the central 18-yard corridor within 2 touches maximizes xG.",
            "alternative_move": "If central shot is blocked, lay off square to the arriving #8/#10 at the top of the D.",
        }
    else:
        # Attacking / Transition / Balanced
        if last_pos[0] >= 78.0 and abs(last_pos[1] - 34.0) <= 14.0:
            next_pred = {
                "strategy": tactical_mode.title(),
                "action_type": "Driven / Finesse Shot on Goal",
                "headline": f"{_label(second_actor)} strikes cleanly toward far post",
                "actor_id": second_actor["id"],
                "target_id": None,
                "from_pos": last_pos,
                "to_pos": [104.5, 31.2 if last_pos[1] >= 34.0 else 36.8],
                "confidence": 84,
                "reasoning": "Ball progression has reached central Zone 14 / penalty area with forward support; shooting before the back line resets yields highest expected threat.",
                "alternative_move": "Slip a disguised reverse pass to the weak-side winger arriving at the back post.",
            }
        elif abs(last_pos[1] - 34.0) > 14.0:
            box_target = forwards[0] if forwards else second_actor
            next_pred = {
                "strategy": tactical_mode.title(),
                "action_type": "Cut-Back / Box Cross",
                "headline": f"Cut-back into penalty spot for {_label(box_target)}",
                "actor_id": second_actor["id"],
                "target_id": box_target["id"],
                "from_pos": last_pos,
                "to_pos": [93.0, 34.0],
                "confidence": 82,
                "reasoning": "Width has stretched the opposition back four; cutting the ball back toward the penalty spot catches defenders running toward their own goal.",
                "alternative_move": "Switch diagonally across to the opposite half-space if the near-post lane is crowded.",
            }
        else:
            next_target = (_find_p(top_lane["to_id"]) if top_lane else None) or (forwards[0] if forwards else second_actor)
            next_pred = {
                "strategy": tactical_mode.title(),
                "action_type": "Line-Breaking Pass",
                "headline": f"Thread progressive pass to {_label(next_target)}",
                "actor_id": second_actor["id"],
                "target_id": next_target["id"],
                "from_pos": last_pos,
                "to_pos": [round(min(96.0, next_target["x"] + 8.0), 2), round(next_target["z"], 2)],
                "confidence": 79,
                "reasoning": f"Based on your {tactical_mode} structure, {_label(next_target)} occupies an open pocket between lines ready for a progressive pass.",
                "alternative_move": "Use a quick wall pass (1-2) with the nearest central midfielder to bypass the block.",
            }

    return kick_events, strategy_visuals, next_pred


def _build_move_sequence_and_trajectories(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
    kick_events: List[Dict[str, Any]],
    frames: List[Dict[str, Any]],
    tactical_mode: str,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Generate a clear step-by-step move breakdown plus movement paths for every player."""
    all_players = home_players + away_players
    by_id = {p["id"]: p for p in all_players}

    trajectories: List[Dict[str, Any]] = []
    if frames:
        sample_indices = [0, len(frames) // 2, len(frames) - 1]
        for p in all_players:
            pid = p["id"]
            pts = [frames[idx]["players"][pid] for idx in sample_indices if pid in frames[idx]["players"]]
            if len(pts) >= 2:
                dist = math.hypot(pts[-1][0] - pts[0][0], pts[-1][1] - pts[0][1])
                if dist >= 0.8:
                    trajectories.append(
                        {
                            "player_id": pid,
                            "team": p["team"],
                            "label": _label(p),
                            "points": pts,
                        }
                    )

    # Build 4-5 distinct chronological moves combining kicks & key off-ball player movements
    moves: List[Dict[str, Any]] = []
    home_runs = sorted(
        [tr for tr in trajectories if tr["team"] == "home"],
        key=lambda tr: -math.hypot(tr["points"][-1][0] - tr["points"][0][0], tr["points"][-1][1] - tr["points"][0][1]),
    )
    away_runs = sorted(
        [tr for tr in trajectories if tr["team"] == "away"],
        key=lambda tr: -math.hypot(tr["points"][-1][0] - tr["points"][0][0], tr["points"][-1][1] - tr["points"][0][1]),
    )

    if kick_events:
        k1 = kick_events[0]
        moves.append(
            {
                "step": 1,
                "start_t": 0.0,
                "end_t": k1["arrive_t"],
                "move_type": "press" if k1["action_type"] == "press_trap" else "pass",
                "actor_id": k1["actor_id"],
                "actor_label": k1["actor_label"],
                "target_id": k1.get("target_id"),
                "title": f"Ball Action: {k1['actor_label']}",
                "description": k1["description"],
                "from_pos": k1["from_pos"],
                "to_pos": k1["to_pos"],
            }
        )

    if home_runs:
        r1 = home_runs[0]
        moves.append(
            {
                "step": len(moves) + 1,
                "start_t": 0.15,
                "end_t": 0.55,
                "move_type": "run",
                "actor_id": r1["player_id"],
                "actor_label": r1["label"],
                "target_id": None,
                "title": f"Support Move: {r1['label']}",
                "description": f"{r1['label']} shifts into space ({r1['points'][0][0]:.0f}m → {r1['points'][-1][0]:.0f}m) to support {tactical_mode} shape.",
                "from_pos": r1["points"][0],
                "to_pos": r1["points"][-1],
            }
        )

    if away_runs:
        ar = away_runs[0]
        moves.append(
            {
                "step": len(moves) + 1,
                "start_t": 0.25,
                "end_t": 0.65,
                "move_type": "shift",
                "actor_id": ar["player_id"],
                "actor_label": f"Away {ar['label']}",
                "target_id": None,
                "title": f"Opposition Response: Away {ar['label']}",
                "description": f"Away {ar['label']} adjusts position ({ar['points'][0][0]:.0f}m → {ar['points'][-1][0]:.0f}m) reacting to ball movement.",
                "from_pos": ar["points"][0],
                "to_pos": ar["points"][-1],
            }
        )

    if len(kick_events) >= 2:
        k2 = kick_events[1]
        moves.append(
            {
                "step": len(moves) + 1,
                "start_t": k2["kick_t"] - 0.05,
                "end_t": k2["arrive_t"],
                "move_type": "shot" if k2["action_type"] == "shot" else ("cross" if k2["action_type"] == "cross" else ("clearance" if k2["action_type"] == "clearance" else "pass")),
                "actor_id": k2["actor_id"],
                "actor_label": k2["actor_label"],
                "target_id": k2.get("target_id"),
                "title": f"Execution Kick: {k2['actor_label']}",
                "description": k2["description"],
                "from_pos": k2["from_pos"],
                "to_pos": k2["to_pos"],
            }
        )

    if len(home_runs) >= 2:
        r2 = home_runs[1]
        moves.append(
            {
                "step": len(moves) + 1,
                "start_t": 0.55,
                "end_t": 1.0,
                "move_type": "run",
                "actor_id": r2["player_id"],
                "actor_label": r2["label"],
                "target_id": None,
                "title": f"Secondary Shift: {r2['label']}",
                "description": f"{r2['label']} completes tactical adjustment ({r2['points'][0][0]:.0f}m → {r2['points'][-1][0]:.0f}m) to lock spacing.",
                "from_pos": r2["points"][0],
                "to_pos": r2["points"][-1],
            }
        )

    return moves, trajectories


def _build_playback_frames(
    home_players: List[Dict[str, Any]],
    away_players: List[Dict[str, Any]],
    ball: Dict[str, float],
    paths: List[Any],
    tactical_mode: str,
    kick_events: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Generate 21 smooth tactical keyframes (t=0.00..1.00) with parabolic kick arcs."""
    path_by_player: Dict[str, List[List[float]]] = {}
    for p in paths:
        pts = p.points if hasattr(p, "points") else p.get("points", [])
        pid = p.player_id if hasattr(p, "player_id") else p.get("player_id")
        ptype = p.path_type if hasattr(p, "path_type") else p.get("path_type", "run")
        if pts and ptype == "run" and pid:
            path_by_player[pid] = pts

    all_players = home_players + away_players
    bx0 = float(ball.get("x", 52.5))
    bz0 = float(ball.get("z", 34.0))

    # Map actors/targets from kick events so they move purposefully toward kick & receiving spots
    actor_shift: Dict[str, List[float]] = {}
    for ev in kick_events:
        if ev.get("target_id"):
            actor_shift[ev["target_id"]] = ev["to_pos"]

    frames: List[Dict[str, Any]] = []
    steps = 21
    for s in range(steps):
        t = round(s / (steps - 1), 2)
        e = _smooth(t)
        frame_players: Dict[str, List[float]] = {}

        for p in all_players:
            pid = p["id"]
            x0, z0 = p["x"], p["z"]
            if pid in path_by_player and len(path_by_player[pid]) >= 2:
                end = path_by_player[pid][-1]
                nx = x0 + (float(end[0]) - x0) * e
                nz = z0 + (float(end[-1]) - z0) * e
            elif pid in actor_shift:
                end = actor_shift[pid]
                nx = x0 + (float(end[0]) - x0) * e * 0.72
                nz = z0 + (float(end[1]) - z0) * e * 0.72
            else:
                if p["role"] == "goalkeeper":
                    dx, dz = 0.0, (bz0 - 34.0) * 0.1 * e
                elif p["team"] == "home":
                    if tactical_mode == "attacking":
                        dx = (6.0 if p["role"] == "forward" else (4.2 if p["role"] == "midfielder" else 2.0)) * e
                        dz = (3.5 if p["z"] > 44 else (-3.5 if p["z"] < 24 else 0.0)) * e
                    elif tactical_mode == "defensive":
                        dx = (-5.5 if p["role"] != "forward" else -2.5) * e
                        dz = (34.0 - z0) * 0.16 * e
                    elif tactical_mode == "pressing":
                        dx = (bx0 - x0) * 0.22 * e
                        dz = (bz0 - z0) * 0.18 * e
                    elif tactical_mode == "transition":
                        dx = (8.0 if p["role"] == "forward" else 4.5) * e
                        dz = (bz0 - z0) * 0.06 * e
                    else:
                        dx = 2.4 * math.sin(t * math.pi)
                        dz = (bz0 - z0) * 0.08 * e
                else:
                    dx = (-3.5 if tactical_mode != "attacking" else -1.5) * e
                    dz = (bz0 - z0) * 0.08 * e

                nx = max(1.0, min(PITCH_LENGTH - 1.0, x0 + dx))
                nz = max(1.0, min(PITCH_WIDTH - 1.0, z0 + dz))

            frame_players[pid] = [round(nx, 2), round(nz, 2)]

        # Evaluate ball position & height along kick events
        bx, bz, by = bx0, bz0, 0.28
        if kick_events:
            active_ev = None
            for ev in kick_events:
                if t <= ev["arrive_t"]:
                    active_ev = ev
                    break
            if active_ev is None:
                last_ev = kick_events[-1]
                bx, bz = last_ev["to_pos"]
                by = 0.28
            elif t < active_ev["kick_t"]:
                # Hold at start of this kick event
                bx, bz = active_ev["from_pos"]
                by = 0.28
            else:
                span = max(0.05, active_ev["arrive_t"] - active_ev["kick_t"])
                k = _smooth((t - active_ev["kick_t"]) / span)
                fx, fz = active_ev["from_pos"]
                tx, tz = active_ev["to_pos"]
                bx = fx + (tx - fx) * k
                bz = fz + (tz - fz) * k
                by = 0.28 + 4.0 * k * (1.0 - k) * float(active_ev.get("loft_height", 0.5))

        frames.append({"t": t, "players": frame_players, "ball": [round(bx, 2), round(bz, 2), round(by, 2)]})

    return frames


async def run_simulation(
    request: SimulationRunRequest,
    user_id: str = "DEMO_STUDENT",
) -> SimulationRunResponse:
    """Evaluate tactical positioning and persist simulation summary if requested."""
    scenario = SCENARIOS.get(request.scenario_id, SCENARIOS["SC_FOOTBALL_001"])
    normalized, warnings = clamp_and_normalize_players(request.players)

    home_players = [p for p in normalized if p["team"] == "home"]
    away_players = [p for p in normalized if p["team"] == "away"]

    if not away_players:
        away_players = mirror_formation_to_away("4-3-3")

    if len(home_players) < 11:
        warnings.append(
            f"Home lineup has {len(home_players)} player(s); full 11-player formations yield more accurate evaluations."
        )

    ball = request.ball or scenario["ball"]

    spatial = analyze_spatial_structure(home_players)
    defense = analyze_defense(home_players, away_players, ball)
    passing = analyze_passing(home_players, away_players, ball)
    attack = analyze_attack(home_players, away_players)
    pressing = analyze_pressing(home_players, away_players, ball)
    transition = analyze_transition(home_players, ball)

    weights = scenario["weights"]
    weighted_score = (
        weights["attacking_structure"] * attack["attacking_structure_score"]
        + weights["defensive_coverage"] * defense["defensive_coverage_score"]
        + weights["passing_options"] * passing["passing_options_score"]
        + weights["transition_readiness"] * transition["transition_readiness_score"]
        + weights["team_compactness"] * spatial["compactness_score"]
        + weights.get("pressing_effectiveness", 0.0) * pressing["pressing_effectiveness_score"]
    )
    tactical_score = int(round(max(10.0, min(99.0, weighted_score))))

    strengths = _dedupe(
        attack["strengths"]
        + defense["strengths"]
        + passing["strengths"]
        + transition["strengths"]
        + spatial["strengths"]
        + pressing["strengths"]
    ) or ["Baseline formation structure is established across the pitch."]

    weaknesses = _dedupe(
        defense["weaknesses"]
        + spatial["weaknesses"]
        + passing["weaknesses"]
        + transition["weaknesses"]
        + attack["weaknesses"]
        + pressing["weaknesses"]
    ) or ["Minor spacing trade-offs exist between attacking width and rest-defence cover."]

    recommendations = _dedupe(
        defense["recommendations"]
        + spatial["recommendations"]
        + passing["recommendations"]
        + transition["recommendations"]
        + attack["recommendations"]
        + pressing["recommendations"]
    ) or ["Experiment with shifting one fullback or pivot to test risk-versus-reward balance."]

    sim_id = f"SIM_{uuid.uuid4().hex[:8].upper()}"
    created_at = datetime.now(timezone.utc).isoformat()

    metrics = TacticalMetrics(
        attacking_structure=attack["attacking_structure_score"],
        defensive_coverage=defense["defensive_coverage_score"],
        passing_options=passing["passing_options_score"],
        transition_readiness=transition["transition_readiness_score"],
        team_compactness=spatial["compactness_score"],
        pressing_effectiveness=pressing["pressing_effectiveness_score"],
        team_width_m=spatial["team_width_m"],
        team_depth_m=spatial["team_depth_m"],
        average_separation_m=spatial["average_separation_m"],
        counterattack_exposure=defense["counterattack_exposure"],
    )

    kick_events, strategy_visuals, next_move_prediction = _plan_kicks_and_prediction(
        home_players, away_players, ball, request.paths, passing, defense, request.tactical_mode
    )

    playback_frames = _build_playback_frames(
        home_players, away_players, ball, request.paths, request.tactical_mode, kick_events
    )

    move_sequence, player_trajectories = _build_move_sequence_and_trajectories(
        home_players, away_players, kick_events, playback_frames, request.tactical_mode
    )

    response = SimulationRunResponse(
        success=True,
        simulation_id=sim_id,
        scenario_id=scenario["id"],
        formation=request.formation,
        tactical_score=tactical_score,
        methodology_note=(
            f"Educational tactical indicator weighted for '{scenario['title']}' "
            "(scores normalized 0–100; not a professional match rating)."
        ),
        metrics=metrics,
        strengths=strengths,
        weaknesses=weaknesses,
        recommendations=recommendations,
        warnings=warnings,
        passing_lanes=passing["passing_lanes"],
        heatmap_zones=defense["heatmap_zones"],
        playback_frames=playback_frames,
        kick_events=kick_events,
        move_sequence=move_sequence,
        player_trajectories=player_trajectories,
        strategy_visuals=strategy_visuals,
        next_move_prediction=next_move_prediction,
        created_at=created_at,
    )

    if request.save_history:
        await db_manager.save_simulation(
            {
                "id": sim_id,
                "user_id": user_id,
                "scenario_id": scenario["id"],
                "scenario_title": scenario["title"],
                "formation": request.formation,
                "tactical_mode": request.tactical_mode,
                "tactical_score": tactical_score,
                "metrics": metrics.model_dump(),
                "strengths": strengths,
                "weaknesses": weaknesses,
                "recommendations": recommendations,
                "created_at": created_at,
            }
        )

    return response


async def compare_strategies(
    request: SimulationCompareRequest,
    user_id: str = "DEMO_STUDENT",
) -> SimulationCompareResponse:
    """Evaluate two strategies under the same scenario and return metric deltas."""
    req_a = request.strategy_a.model_copy(update={"scenario_id": request.scenario_id, "save_history": False})
    req_b = request.strategy_b.model_copy(update={"scenario_id": request.scenario_id, "save_history": False})

    res_a = await run_simulation(req_a, user_id=user_id)
    res_b = await run_simulation(req_b, user_id=user_id)

    delta = res_b.tactical_score - res_a.tactical_score
    winner = "strategy_b" if delta > 0 else ("strategy_a" if delta < 0 else "tie")

    m_a = res_a.metrics.model_dump()
    m_b = res_b.metrics.model_dump()
    metric_deltas = {k: round(float(m_b[k]) - float(m_a[k]), 1) for k in m_a}

    if winner == "strategy_b":
        summary = (
            f"Strategy B ({res_b.formation}) scores {res_b.tactical_score} vs "
            f"Strategy A ({res_a.formation}) at {res_a.tactical_score} (+{delta} pts) for this scenario."
        )
    elif winner == "strategy_a":
        summary = (
            f"Strategy A ({res_a.formation}) scores {res_a.tactical_score} vs "
            f"Strategy B ({res_b.formation}) at {res_b.tactical_score} (+{-delta} pts) for this scenario."
        )
    else:
        summary = f"Both strategies scored identically ({res_a.tactical_score}) with different spatial trade-offs."

    return SimulationCompareResponse(
        success=True,
        scenario_id=request.scenario_id,
        strategy_a=res_a,
        strategy_b=res_b,
        score_delta=delta,
        winner=winner,
        metric_deltas=metric_deltas,
        summary=summary,
    )
