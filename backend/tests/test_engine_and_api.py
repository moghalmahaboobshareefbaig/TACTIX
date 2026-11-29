"""Comprehensive tests for TACTIX tactical engine, edge cases, and REST APIs."""

from __future__ import annotations

import copy
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database.turso import db_manager  # noqa: E402
from app.main import app  # noqa: E402
from app.models.football_data import DEFAULT_FORMATIONS, SCENARIOS, mirror_formation_to_away  # noqa: E402


@pytest.fixture(autouse=True)
def reset_db():
    db_manager.reset_for_tests()
    yield
    db_manager.reset_for_tests()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def test_health_and_formations(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    f_res = client.get("/api/football/formations")
    assert f_res.status_code == 200
    formations = f_res.json()["formations"]
    assert len(formations) == 6
    for f in formations:
        assert len(f["players"]) == 11
        gks = [p for p in f["players"] if p["role"] == "goalkeeper"]
        assert len(gks) == 1


def test_scenarios(client: TestClient):
    s_res = client.get("/api/football/scenarios")
    assert s_res.status_code == 200
    scenarios = s_res.json()["scenarios"]
    assert len(scenarios) == 4

    detail = client.get("/api/football/scenarios/SC_FOOTBALL_001")
    assert detail.status_code == 200
    sc = detail.json()["scenario"]
    assert len(sc["home_players"]) == 11
    assert len(sc["away_players"]) == 11


def test_simulation_normal_and_edge_cases(client: TestClient):
    home = copy.deepcopy(DEFAULT_FORMATIONS["4-3-3"]["players"])
    away = mirror_formation_to_away("4-4-2")

    # 1. Baseline 4-3-3
    res = client.post(
        "/api/simulations/run",
        json={
            "sport": "football",
            "scenario_id": "SC_FOOTBALL_001",
            "formation": "4-3-3",
            "players": home + away,
            "tactical_mode": "defensive",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert 10 <= data["tactical_score"] <= 99
    assert len(data["passing_lanes"]) > 0
    assert len(data["heatmap_zones"]) == 6
    assert len(data["playback_frames"]) >= 6
    assert len(data["kick_events"]) >= 1
    assert len(data["move_sequence"]) >= 2
    assert len(data["player_trajectories"]) >= 1
    assert data["strategy_visuals"] is not None
    assert data["next_move_prediction"] is not None
    assert data["next_move_prediction"]["headline"]

    # 2. Overlapping players & out-of-bounds clamping
    crowded = copy.deepcopy(home)
    for p in crowded[1:5]:
        p["x"] = 120.0  # outside 105m pitch!
        p["z"] = 34.0
        p["position"] = {"x": 120.0, "y": 34.0, "z": 34.0}
    edge_res = client.post(
        "/api/simulations/run",
        json={
            "scenario_id": "SC_FOOTBALL_001",
            "formation": "4-3-3",
            "players": crowded + away,
            "tactical_mode": "defensive",
        },
    )
    assert edge_res.status_code == 200
    edge_data = edge_res.json()
    assert len(edge_data["warnings"]) >= 2
    assert edge_data["metrics"]["team_compactness"] < data["metrics"]["team_compactness"]

    # 3. High defensive line vulnerability
    high_line = copy.deepcopy(home)
    for p in high_line:
        if p["role"] == "defender":
            p["x"] = 62.0
            p["position"]["x"] = 62.0
    high_res = client.post(
        "/api/simulations/run",
        json={
            "scenario_id": "SC_FOOTBALL_001",
            "formation": "4-3-3",
            "players": high_line + away,
            "tactical_mode": "defensive",
        },
    ).json()
    assert high_res["metrics"]["counterattack_exposure"] > data["metrics"]["counterattack_exposure"]


def test_compare_and_ai_coach_fallback(client: TestClient):
    sc = SCENARIOS["SC_FOOTBALL_002"]
    home_433 = copy.deepcopy(DEFAULT_FORMATIONS["4-3-3"]["players"])
    home_4231 = copy.deepcopy(DEFAULT_FORMATIONS["4-2-3-1"]["players"])
    away = copy.deepcopy(sc["away_players"])

    cmp_res = client.post(
        "/api/simulations/compare",
        json={
            "scenario_id": "SC_FOOTBALL_002",
            "strategy_a": {
                "scenario_id": "SC_FOOTBALL_002",
                "formation": "4-3-3",
                "players": home_433 + away,
                "tactical_mode": "attacking",
            },
            "strategy_b": {
                "scenario_id": "SC_FOOTBALL_002",
                "formation": "4-2-3-1",
                "players": home_4231 + away,
                "tactical_mode": "attacking",
            },
        },
    )
    assert cmp_res.status_code == 200
    cmp_data = cmp_res.json()
    assert cmp_data["winner"] in ("strategy_a", "strategy_b", "tie")
    assert "defensive_coverage" in cmp_data["metric_deltas"]

    coach_res = client.post(
        "/api/coach/chat",
        json={
            "question": "Why is my 4-3-3 vulnerable to counterattacks?",
            "formation": "4-3-3",
            "scenario_id": "SC_FOOTBALL_001",
            "learner_level": "beginner",
            "players": home_433 + away,
        },
    )
    assert coach_res.status_code == 200
    coach_data = coach_res.json()
    assert coach_data["source"] == "fallback"
    assert "1. Situation summary" in coach_data["sections"]
    assert "6. Learning takeaway" in coach_data["sections"]


def test_auth_custom_formation_and_analytics_flow(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Aarav Patel",
            "email": "aarav@tactix.edu",
            "password": "password123",
            "role": "student",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/users/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "aarav@tactix.edu"

    # Save custom formation
    custom_players = copy.deepcopy(DEFAULT_FORMATIONS["4-3-3"]["players"])
    save_f = client.post(
        "/api/football/formations",
        headers=headers,
        json={
            "name": "My Inverted 4-3-3",
            "formation_type": "4-3-3",
            "players": custom_players,
        },
    )
    assert save_f.status_code == 201
    list_f = client.get("/api/football/formations", headers=headers).json()["formations"]
    assert len(list_f) == 7

    # Record attempt and check dashboard analytics
    att = client.post(
        "/api/analytics/attempt",
        headers=headers,
        json={
            "scenario_id": "SC_FOOTBALL_001",
            "formation": "4-3-3",
            "tactical_score": 84,
            "notes": "Kept right fullback tucked in.",
        },
    )
    assert att.status_code == 201

    dash = client.get("/api/analytics/dashboard", headers=headers)
    assert dash.status_code == 200
    analytics = dash.json()["analytics"]
    assert analytics["total_attempts"] == 1
    assert analytics["best_score"] == 84


def test_techniques_library_74(client: TestClient):
    res = client.get("/api/football/techniques")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 74
    assert len(data["categories"]) == 8
    assert len(data["techniques"]) == 74
    for tech in data["techniques"]:
        assert tech["explanation"]
        assert tech["pose"]["stance"]
        assert tech["pose"]["contact_surface"]
        assert tech["image"] == f"/images/techniques/{tech['id']}.svg"
        assert "torsoLean" in tech["rig"]
    assert len({t["image"] for t in data["techniques"]}) == 74
