"""Inference service for TACTIX outcome prediction and curriculum drill recommendations."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

import joblib
import pandas as pd

from app.ml.train_models import (
    ARTIFACTS_DIR,
    CURRICULUM_JSON,
    FORMATION_STATS,
    _compute_engine_profile,
    train_and_evaluate,
)

_CLS_PIPE = None
_REG_PIPE = None
_REPORT: Dict[str, Any] | None = None


def _ensure_loaded() -> None:
    global _CLS_PIPE, _REG_PIPE, _REPORT
    cls_path = ARTIFACTS_DIR / "outcome_classifier.joblib"
    reg_path = ARTIFACTS_DIR / "score_regressor.joblib"
    rep_path = ARTIFACTS_DIR / "model_report.json"

    if not (cls_path.exists() and reg_path.exists() and rep_path.exists()):
        _REPORT = train_and_evaluate()

    if _CLS_PIPE is None:
        _CLS_PIPE = joblib.load(cls_path)
    if _REG_PIPE is None:
        _REG_PIPE = joblib.load(reg_path)
    if _REPORT is None:
        _REPORT = json.loads(rep_path.read_text(encoding="utf-8"))


def get_model_report() -> Dict[str, Any]:
    _ensure_loaded()
    assert _REPORT is not None
    return _REPORT


def get_curriculum_dataset() -> Dict[str, Any]:
    return json.loads(CURRICULUM_JSON.read_text(encoding="utf-8"))


def predict_tactical_outcome(
    formation: str,
    opponent_formation: str,
    tactical_focus: str,
    progression_phase: str,
    weekly_training_minutes: float | None,
    drill_completion_rate: float | None,
    gk_drills_completed: int = 4,
    def_drills_completed: int = 8,
    mid_drills_completed: int = 13,
    fwd_drills_completed: int = 7,
) -> Dict[str, Any]:
    _ensure_loaded()
    assert _CLS_PIPE is not None and _REG_PIPE is not None

    f_stats = FORMATION_STATS.get(formation, FORMATION_STATS["4-3-3"])
    eng = _compute_engine_profile(formation, opponent_formation, tactical_focus)

    row = pd.DataFrame(
        [
            {
                "formation": formation,
                "opponent_formation": opponent_formation,
                "tactical_focus": tactical_focus,
                "progression_phase": progression_phase,
                "def_count": f_stats["def"],
                "mid_count": f_stats["mid"],
                "fwd_count": f_stats["fwd"],
                "weekly_training_minutes": weekly_training_minutes,
                "drill_completion_rate": drill_completion_rate,
                "gk_drills_completed": gk_drills_completed,
                "def_drills_completed": def_drills_completed,
                "mid_drills_completed": mid_drills_completed,
                "fwd_drills_completed": fwd_drills_completed,
                "attacking_structure": eng["attacking_structure"],
                "defensive_coverage": eng["defensive_coverage"],
                "passing_options": eng["passing_options"],
                "transition_readiness": eng["transition_readiness"],
                "team_compactness": eng["team_compactness"],
                "pressing_effectiveness": eng["pressing_effectiveness"],
            }
        ]
    )

    predicted_outcome = str(_CLS_PIPE.predict(row)[0])
    classes = list(_CLS_PIPE.classes_)
    probs = _CLS_PIPE.predict_proba(row)[0]
    probabilities = {cls: round(float(prob) * 100.0, 1) for cls, prob in zip(classes, probs)}
    predicted_score = round(float(_REG_PIPE.predict(row)[0]), 1)

    # Pick tailored drills from user's curriculum based on weakest tactical dimension
    curriculum = get_curriculum_dataset()
    weakest = min(
        [
            ("Goalkeeper", eng["defensive_coverage"]),
            ("Defender", eng["team_compactness"]),
            ("Midfielder", eng["passing_options"]),
            ("Forward", eng["attacking_structure"]),
        ],
        key=lambda x: x[1],
    )[0]
    recommended_drills: List[Dict[str, Any]] = [
        d for d in curriculum["drills"] if d["position_group"] == weakest
    ][:4]

    formation_meta = next(
        (f for f in curriculum["formations"] if f["formation"] == formation),
        curriculum["formations"][0],
    )

    return {
        "success": True,
        "predicted_outcome": predicted_outcome,
        "probabilities": probabilities,
        "predicted_performance_score": predicted_score,
        "engine_profile": eng,
        "formation_notes": {
            "strengths": formation_meta["strengths"],
            "weaknesses": formation_meta["weaknesses"],
        },
        "priority_position_focus": weakest,
        "recommended_drills": recommended_drills,
        "models_used": {
            "classifier": get_model_report()["selected_classifier"],
            "regressor": get_model_report()["selected_regressor"],
        },
    }
