"""Built-in football formations (5), match scenarios (4), and Academy lessons."""

from __future__ import annotations

import copy
from typing import Any, Dict, List


PITCH_LENGTH = 105.0
PITCH_WIDTH = 68.0


def _player(
    pid: str,
    team: str,
    number: int,
    role: str,
    tactical_role: str,
    x: float,
    z: float,
    speed: int = 76,
    passing: int = 76,
    defending: int = 70,
    stamina: int = 82,
) -> Dict[str, Any]:
    return {
        "id": pid,
        "team": team,
        "number": number,
        "role": role,
        "tactical_role": tactical_role,
        "x": round(x, 2),
        "z": round(z, 2),
        "position": {"x": round(x, 2), "y": round(z, 2), "z": round(z, 2)},
        "attributes": {
            "speed": speed,
            "passing": passing,
            "defending": defending,
            "stamina": stamina,
        },
        "movement_state": "idle",
    }


DEFAULT_FORMATIONS: Dict[str, Dict[str, Any]] = {
    "4-3-3": {
        "id": "FORM_433",
        "name": "4-3-3 Attacking",
        "formation_type": "4-3-3",
        "description": "Wide attacking front three supported by a three-player midfield and back four.",
        "is_default": True,
        "players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 5.5, 34.0, 58, 72, 85, 76),
            _player("H02", "home", 2, "defender", "RB", 24.0, 56.0, 82, 74, 77, 85),
            _player("H04", "home", 4, "defender", "RCB", 21.0, 42.5, 72, 73, 84, 80),
            _player("H05", "home", 5, "defender", "LCB", 21.0, 25.5, 73, 74, 84, 80),
            _player("H03", "home", 3, "defender", "LB", 24.0, 12.0, 82, 75, 77, 85),
            _player("H06", "home", 6, "midfielder", "CDM", 38.0, 34.0, 74, 83, 80, 86),
            _player("H08", "home", 8, "midfielder", "RCM", 46.5, 47.0, 78, 84, 72, 87),
            _player("H10", "home", 10, "midfielder", "LCM", 46.5, 21.0, 79, 86, 68, 84),
            _player("H07", "home", 7, "forward", "RW", 67.0, 56.0, 88, 79, 46, 82),
            _player("H09", "home", 9, "forward", "ST", 72.0, 34.0, 84, 75, 42, 81),
            _player("H11", "home", 11, "forward", "LW", 67.0, 12.0, 88, 79, 46, 82),
        ],
    },
    "4-4-2": {
        "id": "FORM_442",
        "name": "4-4-2 Classic Balanced",
        "formation_type": "4-4-2",
        "description": "Two compact banks of four with a twin-striker partnership for balanced defence and transitions.",
        "is_default": True,
        "players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 5.5, 34.0, 58, 70, 85, 76),
            _player("H02", "home", 2, "defender", "RB", 23.0, 56.0, 81, 74, 78, 85),
            _player("H04", "home", 4, "defender", "RCB", 20.5, 42.0, 72, 71, 85, 80),
            _player("H05", "home", 5, "defender", "LCB", 20.5, 26.0, 72, 71, 85, 80),
            _player("H03", "home", 3, "defender", "LB", 23.0, 12.0, 81, 74, 78, 85),
            _player("H07", "home", 7, "midfielder", "RM", 44.0, 56.0, 84, 78, 63, 86),
            _player("H06", "home", 6, "midfielder", "RCM", 42.0, 41.0, 75, 82, 78, 86),
            _player("H08", "home", 8, "midfielder", "LCM", 42.0, 27.0, 76, 83, 76, 86),
            _player("H11", "home", 11, "midfielder", "LM", 44.0, 12.0, 84, 78, 63, 86),
            _player("H09", "home", 9, "forward", "RST", 66.0, 42.0, 83, 74, 44, 82),
            _player("H10", "home", 10, "forward", "LST", 63.5, 26.0, 82, 79, 46, 82),
        ],
    },
    "4-2-3-1": {
        "id": "FORM_4231",
        "name": "4-2-3-1 Double Pivot",
        "formation_type": "4-2-3-1",
        "description": "Two holding midfielders shielding the defence while a #10 and wide wingers support the striker.",
        "is_default": True,
        "players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 5.5, 34.0, 58, 72, 85, 76),
            _player("H02", "home", 2, "defender", "RB", 24.0, 55.5, 82, 75, 78, 85),
            _player("H04", "home", 4, "defender", "RCB", 21.0, 42.5, 73, 73, 84, 80),
            _player("H05", "home", 5, "defender", "LCB", 21.0, 25.5, 73, 73, 84, 80),
            _player("H03", "home", 3, "defender", "LB", 24.0, 12.5, 82, 75, 78, 85),
            _player("H06", "home", 6, "midfielder", "RDM", 37.5, 42.0, 74, 82, 81, 86),
            _player("H08", "home", 8, "midfielder", "LDM", 37.5, 26.0, 75, 83, 79, 86),
            _player("H07", "home", 7, "midfielder", "RAM", 57.0, 54.0, 86, 80, 52, 83),
            _player("H10", "home", 10, "midfielder", "CAM", 56.0, 34.0, 79, 88, 50, 82),
            _player("H11", "home", 11, "midfielder", "LAM", 57.0, 14.0, 86, 80, 52, 83),
            _player("H09", "home", 9, "forward", "ST", 72.5, 34.0, 85, 75, 42, 82),
        ],
    },
    "3-5-2": {
        "id": "FORM_352",
        "name": "3-5-2 Wing-Back Control",
        "formation_type": "3-5-2",
        "description": "Three centre-backs with high wing-backs and a central midfield triangle for central superiority.",
        "is_default": True,
        "players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 5.5, 34.0, 58, 72, 85, 76),
            _player("H04", "home", 4, "defender", "RCB", 22.0, 47.0, 75, 74, 84, 81),
            _player("H05", "home", 5, "defender", "CCB", 20.0, 34.0, 72, 75, 86, 80),
            _player("H03", "home", 3, "defender", "LCB", 22.0, 21.0, 75, 74, 84, 81),
            _player("H02", "home", 2, "midfielder", "RWB", 45.0, 59.0, 86, 77, 72, 90),
            _player("H06", "home", 6, "midfielder", "CDM", 38.0, 34.0, 74, 84, 81, 86),
            _player("H08", "home", 8, "midfielder", "RCM", 49.0, 44.0, 78, 84, 72, 86),
            _player("H10", "home", 10, "midfielder", "LCM", 49.0, 24.0, 79, 85, 70, 85),
            _player("H11", "home", 11, "midfielder", "LWB", 45.0, 9.0, 86, 77, 72, 90),
            _player("H09", "home", 9, "forward", "RST", 69.0, 41.0, 85, 74, 42, 82),
            _player("H07", "home", 7, "forward", "LST", 67.0, 27.0, 84, 78, 45, 82),
        ],
    },
    "4-1-4-1": {
        "id": "FORM_4141",
        "name": "4-1-4-1 Anchor Shield",
        "formation_type": "4-1-4-1",
        "description": "Single holding anchor protecting a flat back four with a compact four-player midfield screen.",
        "is_default": True,
        "players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 5.5, 34.0, 58, 71, 85, 76),
            _player("H02", "home", 2, "defender", "RB", 23.0, 55.5, 81, 74, 79, 85),
            _player("H04", "home", 4, "defender", "RCB", 20.5, 42.0, 72, 72, 85, 80),
            _player("H05", "home", 5, "defender", "LCB", 20.5, 26.0, 72, 72, 85, 80),
            _player("H03", "home", 3, "defender", "LB", 23.0, 12.5, 81, 74, 79, 85),
            _player("H06", "home", 6, "midfielder", "CDM", 34.0, 34.0, 74, 82, 84, 86),
            _player("H07", "home", 7, "midfielder", "RM", 48.0, 56.5, 85, 79, 64, 86),
            _player("H08", "home", 8, "midfielder", "RCM", 47.0, 42.5, 78, 84, 73, 86),
            _player("H10", "home", 10, "midfielder", "LCM", 47.0, 25.5, 78, 85, 72, 86),
            _player("H11", "home", 11, "midfielder", "LM", 48.0, 11.5, 85, 79, 64, 86),
            _player("H09", "home", 9, "forward", "ST", 70.0, 34.0, 85, 75, 44, 82),
        ],
    },
    "5-3-2": {
        "id": "FORM_532",
        "name": "5-3-2 Counter-Attack Block",
        "formation_type": "5-3-2",
        "description": "Five-defender low/mid block with three central midfielders and a twin counter-attacking strike pair.",
        "is_default": True,
        "players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 5.5, 34.0, 58, 71, 86, 76),
            _player("H02", "home", 2, "defender", "RWB", 26.0, 58.0, 85, 75, 78, 88),
            _player("H04", "home", 4, "defender", "RCB", 19.0, 46.0, 74, 73, 85, 81),
            _player("H05", "home", 5, "defender", "CCB", 17.5, 34.0, 71, 74, 87, 80),
            _player("H06", "home", 6, "defender", "LCB", 19.0, 22.0, 74, 73, 85, 81),
            _player("H03", "home", 3, "defender", "LWB", 26.0, 10.0, 85, 75, 78, 88),
            _player("H08", "home", 8, "midfielder", "RCM", 41.0, 44.0, 78, 82, 76, 86),
            _player("H07", "home", 7, "midfielder", "CDM", 35.0, 34.0, 74, 83, 82, 86),
            _player("H10", "home", 10, "midfielder", "LCM", 41.0, 24.0, 78, 83, 75, 86),
            _player("H09", "home", 9, "forward", "RST", 66.0, 41.0, 86, 74, 42, 83),
            _player("H11", "home", 11, "forward", "LST", 64.0, 27.0, 85, 77, 44, 83),
        ],
    },
}


def mirror_formation_to_away(formation_key: str = "4-3-3") -> List[Dict[str, Any]]:
    """Mirror a default formation onto the Away side (defending x=105, attacking x=0)."""
    base = DEFAULT_FORMATIONS.get(formation_key, DEFAULT_FORMATIONS["4-3-3"])["players"]
    away_players: List[Dict[str, Any]] = []
    for p in base:
        mirrored = copy.deepcopy(p)
        num = mirrored["number"]
        mirrored["id"] = f"A{num:02d}"
        mirrored["team"] = "away"
        mx = PITCH_LENGTH - mirrored["x"]
        mz = PITCH_WIDTH - mirrored["z"]
        mirrored["x"] = round(mx, 2)
        mirrored["z"] = round(mz, 2)
        mirrored["position"] = {"x": round(mx, 2), "y": round(mz, 2), "z": round(mz, 2)}
        away_players.append(mirrored)
    return away_players


def _away_team_custom(coords: List[tuple]) -> List[Dict[str, Any]]:
    """Build 11 away players from (number, role, tactical_role, x, z) tuples."""
    return [
        _player(f"A{num:02d}", "away", num, role, trole, x, z)
        for num, role, trole, x, z in coords
    ]


SCENARIOS: Dict[str, Dict[str, Any]] = {
    "SC_FOOTBALL_001": {
        "id": "SC_FOOTBALL_001",
        "title": "Defending a Counterattack",
        "difficulty": "Intermediate",
        "category": "Defensive Transition",
        "tactical_mode": "defensive",
        "recommended_formation": "4-1-4-1",
        "objective": "Organize the defensive line and holding midfield to close central lanes and stop a fast opposition counterattack.",
        "coaching_focus": "Protect the central channel and space behind the centre-backs without overcommitting fullbacks.",
        "ball": {"x": 45.0, "z": 36.0},
        "weights": {
            "attacking_structure": 0.10,
            "defensive_coverage": 0.35,
            "passing_options": 0.12,
            "transition_readiness": 0.25,
            "team_compactness": 0.18,
            "pressing_effectiveness": 0.0,
        },
        "home_players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 6.0, 34.0),
            _player("H02", "home", 2, "defender", "RB", 33.0, 58.0),
            _player("H04", "home", 4, "defender", "RCB", 25.0, 41.0),
            _player("H05", "home", 5, "defender", "LCB", 24.0, 26.0),
            _player("H03", "home", 3, "defender", "LB", 38.0, 10.0),
            _player("H06", "home", 6, "midfielder", "CDM", 39.0, 34.0),
            _player("H08", "home", 8, "midfielder", "RCM", 52.0, 46.0),
            _player("H10", "home", 10, "midfielder", "LCM", 54.0, 21.0),
            _player("H07", "home", 7, "forward", "RW", 70.0, 56.0),
            _player("H09", "home", 9, "forward", "ST", 76.0, 34.0),
            _player("H11", "home", 11, "forward", "LW", 69.0, 12.0),
        ],
        "away_players": _away_team_custom([
            (1, "goalkeeper", "GK", 98.0, 34.0),
            (2, "defender", "RB", 76.0, 14.0),
            (4, "defender", "RCB", 78.0, 27.0),
            (5, "defender", "LCB", 78.0, 41.0),
            (3, "defender", "LB", 74.0, 54.0),
            (6, "midfielder", "CDM", 60.0, 34.0),
            (8, "midfielder", "CM", 48.0, 43.0),
            (10, "midfielder", "CAM", 44.0, 35.0),
            (7, "forward", "RW", 34.0, 16.0),
            (9, "forward", "ST", 30.0, 34.0),
            (11, "forward", "LW", 33.0, 53.0),
        ]),
    },
    "SC_FOOTBALL_002": {
        "id": "SC_FOOTBALL_002",
        "title": "Breaking a Defensive Block",
        "difficulty": "Intermediate",
        "category": "Attacking Build-Up",
        "tactical_mode": "attacking",
        "recommended_formation": "4-2-3-1",
        "objective": "Create attacking width, occupy the half-spaces, and establish clean forward passing triangles against a compact low block.",
        "coaching_focus": "Stretch the opposition horizontally and keep passing triangles connected between midfield and forwards.",
        "ball": {"x": 58.0, "z": 34.0},
        "weights": {
            "attacking_structure": 0.34,
            "defensive_coverage": 0.12,
            "passing_options": 0.30,
            "transition_readiness": 0.12,
            "team_compactness": 0.12,
            "pressing_effectiveness": 0.0,
        },
        "home_players": copy.deepcopy(DEFAULT_FORMATIONS["4-2-3-1"]["players"]),
        "away_players": _away_team_custom([
            (1, "goalkeeper", "GK", 100.0, 34.0),
            (2, "defender", "RB", 87.0, 16.0),
            (4, "defender", "RCB", 89.0, 28.0),
            (5, "defender", "LCB", 89.0, 40.0),
            (3, "defender", "LB", 87.0, 52.0),
            (7, "midfielder", "RM", 76.0, 17.0),
            (6, "midfielder", "RCM", 77.0, 29.0),
            (8, "midfielder", "LCM", 77.0, 39.0),
            (11, "midfielder", "LM", 76.0, 51.0),
            (10, "forward", "SS", 66.0, 31.0),
            (9, "forward", "ST", 64.0, 39.0),
        ]),
    },
    "SC_FOOTBALL_003": {
        "id": "SC_FOOTBALL_003",
        "title": "High Pressing",
        "difficulty": "Advanced",
        "category": "Pressing Trap",
        "tactical_mode": "pressing",
        "recommended_formation": "4-3-3",
        "objective": "Position the front three and midfielders to press the opposition build-up, block central outlets, and keep defensive compactness behind.",
        "coaching_focus": "Keep pressing triggers coordinated with nearby support and avoid leaving a huge gap between midfield and defence.",
        "ball": {"x": 82.0, "z": 24.0},
        "weights": {
            "attacking_structure": 0.15,
            "defensive_coverage": 0.15,
            "passing_options": 0.15,
            "transition_readiness": 0.15,
            "team_compactness": 0.15,
            "pressing_effectiveness": 0.25,
        },
        "home_players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 14.0, 34.0),
            _player("H02", "home", 2, "defender", "RB", 42.0, 53.0),
            _player("H04", "home", 4, "defender", "RCB", 40.0, 41.0),
            _player("H05", "home", 5, "defender", "LCB", 40.0, 27.0),
            _player("H03", "home", 3, "defender", "LB", 42.0, 15.0),
            _player("H06", "home", 6, "midfielder", "CDM", 56.0, 34.0),
            _player("H08", "home", 8, "midfielder", "RCM", 66.0, 44.0),
            _player("H10", "home", 10, "midfielder", "LCM", 68.0, 24.0),
            _player("H07", "home", 7, "forward", "RW", 78.0, 50.0),
            _player("H09", "home", 9, "forward", "ST", 82.0, 33.0),
            _player("H11", "home", 11, "forward", "LW", 79.0, 18.0),
        ],
        "away_players": _away_team_custom([
            (1, "goalkeeper", "GK", 99.0, 34.0),
            (2, "defender", "RB", 82.0, 11.0),
            (4, "defender", "RCB", 85.0, 25.0),
            (5, "defender", "LCB", 85.0, 43.0),
            (3, "defender", "LB", 82.0, 57.0),
            (6, "midfielder", "CDM", 72.0, 34.0),
            (8, "midfielder", "RCM", 64.0, 23.0),
            (10, "midfielder", "LCM", 64.0, 45.0),
            (7, "forward", "RW", 50.0, 13.0),
            (9, "forward", "ST", 47.0, 34.0),
            (11, "forward", "LW", 50.0, 55.0),
        ]),
    },
    "SC_FOOTBALL_004": {
        "id": "SC_FOOTBALL_004",
        "title": "Defending a Narrow Lead",
        "difficulty": "Beginner",
        "category": "Game Management",
        "tactical_mode": "defensive",
        "recommended_formation": "4-4-2",
        "objective": "Protect central penalty-box zones late in the match while keeping at least one transition outlet for relief counterattacks.",
        "coaching_focus": "Stay compact vertically and horizontally while preserving an outlet forward pass to relieve pressure.",
        "ball": {"x": 34.0, "z": 46.0},
        "weights": {
            "attacking_structure": 0.12,
            "defensive_coverage": 0.34,
            "passing_options": 0.14,
            "transition_readiness": 0.20,
            "team_compactness": 0.20,
            "pressing_effectiveness": 0.0,
        },
        "home_players": [
            _player("H01", "home", 1, "goalkeeper", "GK", 4.5, 34.0),
            _player("H02", "home", 2, "defender", "RB", 18.0, 51.0),
            _player("H04", "home", 4, "defender", "RCB", 16.0, 40.0),
            _player("H05", "home", 5, "defender", "LCB", 16.0, 28.0),
            _player("H03", "home", 3, "defender", "LB", 18.0, 17.0),
            _player("H07", "home", 7, "midfielder", "RM", 31.0, 51.0),
            _player("H06", "home", 6, "midfielder", "RCM", 29.0, 39.0),
            _player("H08", "home", 8, "midfielder", "LCM", 29.0, 29.0),
            _player("H11", "home", 11, "midfielder", "LM", 31.0, 17.0),
            _player("H10", "home", 10, "forward", "SS", 46.0, 28.0),
            _player("H09", "home", 9, "forward", "ST", 54.0, 39.0),
        ],
        "away_players": _away_team_custom([
            (1, "goalkeeper", "GK", 92.0, 34.0),
            (2, "defender", "RB", 56.0, 12.0),
            (4, "defender", "RCB", 58.0, 26.0),
            (5, "defender", "LCB", 58.0, 42.0),
            (3, "defender", "LB", 56.0, 56.0),
            (6, "midfielder", "CDM", 44.0, 34.0),
            (8, "midfielder", "RCM", 35.0, 22.0),
            (10, "midfielder", "CAM", 33.0, 45.0),
            (7, "forward", "RW", 23.0, 14.0),
            (9, "forward", "ST", 21.0, 34.0),
            (11, "forward", "LW", 23.0, 54.0),
        ]),
    },
}


ACADEMY_LESSONS: Dict[str, Any] = {
    "rules": [
        {
            "id": "RULE_OFFSIDE",
            "title": "Offside Law (Law 11)",
            "summary": "An attacker is in an offside position if nearer to the opponent's goal line than both the ball and the second-last opponent when the ball is played.",
            "tactical_impact": "Defences use a coordinated high line to trap strikers offside, while wingers time diagonal runs behind fullbacks.",
        },
        {
            "id": "RULE_PITCH",
            "title": "Pitch Dimensions & Zones",
            "summary": "A standard senior pitch measures 105 m × 68 m with a 16.5 m penalty area and 9.15 m centre circle.",
            "tactical_impact": "Coaches divide the pitch into 5 vertical channels (left wing, left half-space, centre, right half-space, right wing) to organize spacing.",
        },
        {
            "id": "RULE_RESTARTS",
            "title": "Throw-ins, Corners & Free Kicks",
            "summary": "No offside applies directly from a throw-in, goal kick, or corner kick, creating unique tactical positioning opportunities.",
            "tactical_impact": "Short-corner and long-throw routines intentionally overload the near post or pull defenders out of shape.",
        },
    ],
    "roles": [
        {
            "role": "Goalkeeper (GK)",
            "responsibilities": "Shot-stopping, organizing the back line, and initiating build-up play as a sweeper-keeper.",
            "key_attributes": ["Positioning", "Distribution", "Command of Box"],
        },
        {
            "role": "Fullbacks / Wing-Backs (RB/LB/RWB/LWB)",
            "responsibilities": "Defend wide channels, provide overlapping width in attack, and recover quickly during transitions.",
            "key_attributes": ["Speed", "Stamina", "1v1 Defending"],
        },
        {
            "role": "Centre-Backs (CB)",
            "responsibilities": "Protect the penalty area, hold the defensive line height, and pass cleanly out of pressure.",
            "key_attributes": ["Defending", "Aerial Coverage", "Composure"],
        },
        {
            "role": "Holding Midfielder (CDM)",
            "responsibilities": "Screen passes into the opposition #10, cover advancing fullbacks, and act as the first build-up pivot.",
            "key_attributes": ["Passing", "Interceptions", "Spatial Awareness"],
        },
        {
            "role": "Central & Attacking Midfielders (CM/CAM)",
            "responsibilities": "Link defence to attack, occupy half-spaces, and trigger pressing traps when possession is lost.",
            "key_attributes": ["Passing", "Vision", "Stamina"],
        },
        {
            "role": "Wingers & Strikers (RW/LW/ST)",
            "responsibilities": "Stretch the opposition back line, attack channels behind defenders, and lead the first line of the press.",
            "key_attributes": ["Speed", "Movement Off-Ball", "Finishing"],
        },
    ],
    "lessons": [
        {
            "id": "LESSON_WIDTH_DEPTH",
            "title": "Width & Depth in Possession",
            "level": "Beginner",
            "duration": "6 min",
            "takeaway": "Stretching the pitch horizontally forces defenders apart; vertical depth creates passing triangles between lines.",
            "recommended_scenario": "SC_FOOTBALL_002",
        },
        {
            "id": "LESSON_COMPACTNESS",
            "title": "Defensive Compactness & Rest Defence",
            "level": "Intermediate",
            "duration": "8 min",
            "takeaway": "Keep 25–35 m between your deepest defender and highest striker when defending to deny space between the lines.",
            "recommended_scenario": "SC_FOOTBALL_001",
        },
        {
            "id": "LESSON_PRESSING_TRAPS",
            "title": "Triggering a Coordinated High Press",
            "level": "Advanced",
            "duration": "10 min",
            "takeaway": "Press as a unit using curved runs to shadow central passes, forcing the opponent toward the touchline.",
            "recommended_scenario": "SC_FOOTBALL_003",
        },
        {
            "id": "LESSON_LOW_BLOCK",
            "title": "Protecting a Narrow Lead",
            "level": "Beginner",
            "duration": "7 min",
            "takeaway": "Defend the central box zones first while keeping one striker positioned as a counterattacking relief outlet.",
            "recommended_scenario": "SC_FOOTBALL_004",
        },
    ],
}
