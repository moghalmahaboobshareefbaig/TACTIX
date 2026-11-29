"""Train and evaluate TACTIX football outcome classification & performance regression models.

Follows ml-best-practices:
- Strict Train / Validation / Test split BEFORE fitting any preprocessing pipeline.
- Explicit missing-value handling via SimpleImputer inside ColumnTransformer.
- Baseline + linear + tree ensemble model comparisons with CV and held-out test metrics.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.ensemble import (
    GradientBoostingClassifier,
    GradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    r2_score,
    root_mean_squared_error,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler

from app.engines.attacking_analysis import analyze_attack
from app.engines.defensive_analysis import analyze_defense
from app.engines.passing_analysis import analyze_passing
from app.engines.pressing_analysis import analyze_pressing
from app.engines.spatial_analysis import analyze_spatial_structure, clamp_and_normalize_players
from app.engines.transition_analysis import analyze_transition
from app.models.football_data import DEFAULT_FORMATIONS, mirror_formation_to_away

APP_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = APP_DIR / "data"
ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"

CURRICULUM_JSON = DATA_DIR / "football_curriculum_dataset.json"
DRILLS_CSV = DATA_DIR / "position_drills.csv"
OUTCOMES_CSV = DATA_DIR / "tactical_training_outcomes.csv"

FORMATION_STATS = {
    "4-4-2": {"def": 4, "mid": 4, "fwd": 2, "wing_vuln": 1.0, "control_bonus": 0.5},
    "4-3-3": {"def": 4, "mid": 3, "fwd": 3, "wing_vuln": 0.3, "control_bonus": 1.8},
    "3-5-2": {"def": 3, "mid": 5, "fwd": 2, "wing_vuln": 0.4, "control_bonus": 1.5},
    "5-3-2": {"def": 5, "mid": 3, "fwd": 2, "wing_vuln": 0.2, "control_bonus": 0.8},
    "4-2-3-1": {"def": 4, "mid": 5, "fwd": 1, "wing_vuln": 0.4, "control_bonus": 2.2},
}

TACTICAL_STYLE_AFFINITY = {
    ("4-3-3", "Pressing"): 4.5,
    ("4-3-3", "Possession"): 3.2,
    ("4-2-3-1", "Possession"): 4.2,
    ("4-2-3-1", "Positioning"): 3.8,
    ("3-5-2", "Possession"): 3.5,
    ("3-5-2", "Transition"): 2.8,
    ("5-3-2", "Transition"): 4.4,
    ("5-3-2", "Set Pieces"): 3.0,
    ("4-4-2", "Transition"): 3.2,
    ("4-4-2", "Set Pieces"): 2.6,
}

# Rock-paper-scissors tactical matchup modifiers derived from formation structure notes
MATCHUP_EDGE = {
    ("4-3-3", "4-4-2"): 2.4,   # Exploits 4-4-2 wings
    ("4-2-3-1", "4-3-3"): 1.8, # Double pivot screens 4-3-3 front 3
    ("3-5-2", "4-4-2"): 2.0,   # Midfield 5v4 overload
    ("4-3-3", "3-5-2"): 2.1,   # Wingers exploit exposed 3-CB channels
    ("5-3-2", "4-3-3"): 1.5,   # Extra CB absorbs front 3, counters wide
    ("4-2-3-1", "5-3-2"): 1.7, # Half-space #10 probes low block
}

PHASES = ["Technical", "Tactical", "Game-Speed", "Competition"]
PHASE_BONUS = {"Technical": -2.5, "Tactical": 1.5, "Game-Speed": 4.2, "Competition": 6.0}


def _compute_engine_profile(home_form: str, away_form: str, focus: str) -> Dict[str, float]:
    home_raw = DEFAULT_FORMATIONS[home_form]["players"]
    away_raw = mirror_formation_to_away(away_form)
    normalized, _ = clamp_and_normalize_players(home_raw + away_raw)
    home = [p for p in normalized if p["team"] == "home"]
    away = [p for p in normalized if p["team"] == "away"]

    ball_x = 74.0 if focus == "Pressing" else (58.0 if focus == "Possession" else 42.0)
    ball = {"x": ball_x, "z": 34.0}

    spatial = analyze_spatial_structure(home)
    defense = analyze_defense(home, away, ball)
    passing = analyze_passing(home, away, ball)
    attack = analyze_attack(home, away)
    pressing = analyze_pressing(home, away, ball)
    transition = analyze_transition(home, ball)

    return {
        "attacking_structure": attack["attacking_structure_score"],
        "defensive_coverage": defense["defensive_coverage_score"],
        "passing_options": passing["passing_options_score"],
        "transition_readiness": transition["transition_readiness_score"],
        "team_compactness": spatial["compactness_score"],
        "pressing_effectiveness": pressing["pressing_effectiveness_score"],
    }


def build_datasets(seed: int = 42, n_samples: int = 720) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """Export position drills CSV and generate engine-grounded tactical training outcome dataset."""
    curriculum = json.loads(CURRICULUM_JSON.read_text(encoding="utf-8"))
    drills_df = pd.DataFrame(curriculum["drills"])
    drills_df.to_csv(DRILLS_CSV, index=False)

    rng = np.random.default_rng(seed)
    formations = list(FORMATION_STATS.keys())
    focuses = [c["concept"] for c in curriculum["tactical_concepts"]]

    # Precompute spatial engine profiles for all 5x5x5 = 125 formation/opponent/focus combinations
    profile_cache: Dict[Tuple[str, str, str], Dict[str, float]] = {}
    for hf in formations:
        for af in formations:
            for foc in focuses:
                profile_cache[(hf, af, foc)] = _compute_engine_profile(hf, af, foc)

    rows: List[Dict[str, Any]] = []
    for _ in range(n_samples):
        home_form = str(rng.choice(formations))
        away_form = str(rng.choice(formations))
        focus = str(rng.choice(focuses))
        phase = str(rng.choice(PHASES, p=[0.20, 0.30, 0.30, 0.20]))

        # Base weekly microcycle in handbook = 490 mins (60+75+70+60+75+60+90)
        weekly_minutes = float(np.clip(rng.normal(490.0, 70.0), 240.0, 680.0))
        drill_completion = float(np.clip(rng.normal(0.80, 0.12), 0.35, 1.0))

        gk_drills = int(np.clip(round(drill_completion * 5 + rng.normal(0, 0.6)), 1, 5))
        def_drills = int(np.clip(round(drill_completion * 10 + rng.normal(0, 1.0)), 2, 10))
        mid_drills = int(np.clip(round(drill_completion * 16 + rng.normal(0, 1.4)), 4, 16))
        fwd_drills = int(np.clip(round(drill_completion * 9 + rng.normal(0, 0.9)), 2, 9))

        eng = profile_cache[(home_form, away_form, focus)]
        opp_eng = profile_cache[(away_form, home_form, "Positioning")]

        f_stats = FORMATION_STATS[home_form]
        style_bonus = TACTICAL_STYLE_AFFINITY.get((home_form, focus), 0.5)
        matchup_bonus = MATCHUP_EDGE.get((home_form, away_form), 0.0) - MATCHUP_EDGE.get((away_form, home_form), 0.0)
        phase_mod = PHASE_BONUS[phase]

        # Optimal weekly load peaks near ~480–540 min; overtraining (>620) adds fatigue penalty
        load_bonus = 4.0 * drill_completion + (2.2 if 420 <= weekly_minutes <= 560 else -1.8)
        drill_balance = (gk_drills / 5.0 + def_drills / 10.0 + mid_drills / 16.0 + fwd_drills / 9.0) / 4.0

        engine_composite = (
            0.22 * eng["attacking_structure"]
            + 0.24 * eng["defensive_coverage"]
            + 0.20 * eng["passing_options"]
            + 0.14 * eng["transition_readiness"]
            + 0.12 * eng["team_compactness"]
            + 0.08 * eng["pressing_effectiveness"]
        )
        opp_composite = (
            0.22 * opp_eng["attacking_structure"]
            + 0.24 * opp_eng["defensive_coverage"]
            + 0.20 * opp_eng["passing_options"]
            + 0.14 * opp_eng["transition_readiness"]
            + 0.12 * opp_eng["team_compactness"]
            + 0.08 * opp_eng["pressing_effectiveness"]
        )

        noise = float(rng.normal(0.0, 2.2))
        expected_score = float(
            np.clip(
                engine_composite * 0.78
                + drill_balance * 14.0
                + style_bonus
                + matchup_bonus
                + phase_mod
                + load_bonus
                + noise,
                25.0,
                98.0,
            )
        )

        # Match outcome driven by tactical score differential + opponent strength + football stochasticity
        edge = (expected_score - (opp_composite * 0.78 + 14.0)) + float(rng.normal(0.0, 3.8))
        if edge >= 3.2:
            outcome = "Win"
        elif edge <= -3.2:
            outcome = "Loss"
        else:
            outcome = "Draw"

        rows.append(
            {
                "formation": home_form,
                "opponent_formation": away_form,
                "tactical_focus": focus,
                "progression_phase": phase,
                "def_count": f_stats["def"],
                "mid_count": f_stats["mid"],
                "fwd_count": f_stats["fwd"],
                "weekly_training_minutes": round(weekly_minutes, 1),
                "drill_completion_rate": round(drill_completion, 3),
                "gk_drills_completed": gk_drills,
                "def_drills_completed": def_drills,
                "mid_drills_completed": mid_drills,
                "fwd_drills_completed": fwd_drills,
                "attacking_structure": round(eng["attacking_structure"], 1),
                "defensive_coverage": round(eng["defensive_coverage"], 1),
                "passing_options": round(eng["passing_options"], 1),
                "transition_readiness": round(eng["transition_readiness"], 1),
                "team_compactness": round(eng["team_compactness"], 1),
                "pressing_effectiveness": round(eng["pressing_effectiveness"], 1),
                "expected_performance_score": round(expected_score, 2),
                "match_outcome": outcome,
            }
        )

    df = pd.DataFrame(rows)

    # Inject ~3% realistic missingness on training log columns to test imputation pipeline
    mask_min = rng.random(len(df)) < 0.03
    mask_rate = rng.random(len(df)) < 0.03
    df.loc[mask_min, "weekly_training_minutes"] = np.nan
    df.loc[mask_rate, "drill_completion_rate"] = np.nan

    df.to_csv(OUTCOMES_CSV, index=False)
    return drills_df, df


def _make_preprocessor() -> ColumnTransformer:
    ordinal_cols = ["progression_phase"]
    nominal_cols = ["formation", "opponent_formation", "tactical_focus"]
    numeric_cols = [
        "def_count",
        "mid_count",
        "fwd_count",
        "weekly_training_minutes",
        "drill_completion_rate",
        "gk_drills_completed",
        "def_drills_completed",
        "mid_drills_completed",
        "fwd_drills_completed",
        "attacking_structure",
        "defensive_coverage",
        "passing_options",
        "transition_readiness",
        "team_compactness",
        "pressing_effectiveness",
    ]

    return ColumnTransformer(
        transformers=[
            (
                "ord",
                Pipeline([("ord", OrdinalEncoder(categories=[PHASES]))]),
                ordinal_cols,
            ),
            (
                "nom",
                Pipeline([("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]),
                nominal_cols,
            ),
            (
                "num",
                Pipeline(
                    [
                        ("imp", SimpleImputer(strategy="median")),
                        ("scaler", StandardScaler()),
                    ]
                ),
                numeric_cols,
            ),
        ]
    )


def train_and_evaluate() -> Dict[str, Any]:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    drills_df, df = build_datasets()

    feature_cols = [
        "formation",
        "opponent_formation",
        "tactical_focus",
        "progression_phase",
        "def_count",
        "mid_count",
        "fwd_count",
        "weekly_training_minutes",
        "drill_completion_rate",
        "gk_drills_completed",
        "def_drills_completed",
        "mid_drills_completed",
        "fwd_drills_completed",
        "attacking_structure",
        "defensive_coverage",
        "passing_options",
        "transition_readiness",
        "team_compactness",
        "pressing_effectiveness",
    ]

    X = df[feature_cols]
    y_cls = df["match_outcome"]
    y_reg = df["expected_performance_score"]

    # Strict Train (70%) / Temp (30%) -> Val (15%) / Test (15%) BEFORE any preprocessing
    X_train, X_temp, y_cls_train, y_cls_temp, y_reg_train, y_reg_temp = train_test_split(
        X, y_cls, y_reg, test_size=0.30, random_state=42, stratify=y_cls
    )
    X_val, X_test, y_cls_val, y_cls_test, y_reg_val, y_reg_test = train_test_split(
        X_temp, y_cls_temp, y_reg_temp, test_size=0.50, random_state=42, stratify=y_cls_temp
    )

    # --- Classification Models ---
    cls_candidates = {
        "Majority Baseline": DummyClassifier(strategy="most_frequent"),
        "Logistic Regression": LogisticRegression(C=1.0, max_iter=1000, random_state=42),
        "Random Forest": RandomForestClassifier(
            n_estimators=220, max_depth=8, min_samples_leaf=4, random_state=42
        ),
        "Gradient Boosting": GradientBoostingClassifier(
            n_estimators=160, learning_rate=0.06, max_depth=3, random_state=42
        ),
    }

    cls_results = []
    best_cls_name = ""
    best_cls_val_f1 = -1.0
    best_cls_pipe = None
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    for name, est in cls_candidates.items():
        pipe = Pipeline([("prep", _make_preprocessor()), ("model", est)])
        cv_f1 = float(np.mean(cross_val_score(pipe, X_train, y_cls_train, cv=cv, scoring="f1_macro")))
        pipe.fit(X_train, y_cls_train)
        val_pred = pipe.predict(X_val)
        test_pred = pipe.predict(X_test)
        val_acc = float(accuracy_score(y_cls_val, val_pred))
        val_f1 = float(f1_score(y_cls_val, val_pred, average="macro"))
        test_acc = float(accuracy_score(y_cls_test, test_pred))
        test_f1 = float(f1_score(y_cls_test, test_pred, average="macro"))

        cls_results.append(
            {
                "model": name,
                "cv_macro_f1": round(cv_f1, 4),
                "val_accuracy": round(val_acc, 4),
                "val_macro_f1": round(val_f1, 4),
                "test_accuracy": round(test_acc, 4),
                "test_macro_f1": round(test_f1, 4),
            }
        )
        if name != "Majority Baseline" and val_f1 > best_cls_val_f1:
            best_cls_val_f1 = val_f1
            best_cls_name = name
            best_cls_pipe = pipe

    assert best_cls_pipe is not None
    labels = ["Win", "Draw", "Loss"]
    test_pred_best = best_cls_pipe.predict(X_test)
    cm = confusion_matrix(y_cls_test, test_pred_best, labels=labels).tolist()
    cls_rep = classification_report(y_cls_test, test_pred_best, labels=labels, output_dict=True)

    # --- Regression Models ---
    reg_candidates = {
        "Mean Baseline": DummyRegressor(strategy="mean"),
        "Ridge Regression": Ridge(alpha=1.0),
        "Random Forest": RandomForestRegressor(
            n_estimators=220, max_depth=8, min_samples_leaf=4, random_state=42
        ),
        "Gradient Boosting": GradientBoostingRegressor(
            n_estimators=160, learning_rate=0.06, max_depth=3, random_state=42
        ),
    }

    reg_results = []
    best_reg_name = ""
    best_reg_val_rmse = 1e9
    best_reg_pipe = None

    for name, est in reg_candidates.items():
        pipe = Pipeline([("prep", _make_preprocessor()), ("model", est)])
        pipe.fit(X_train, y_reg_train)
        val_pred = pipe.predict(X_val)
        test_pred = pipe.predict(X_test)
        val_rmse = float(root_mean_squared_error(y_reg_val, val_pred))
        val_mae = float(mean_absolute_error(y_reg_val, val_pred))
        val_r2 = float(r2_score(y_reg_val, val_pred))
        test_rmse = float(root_mean_squared_error(y_reg_test, test_pred))
        test_mae = float(mean_absolute_error(y_reg_test, test_pred))
        test_r2 = float(r2_score(y_reg_test, test_pred))

        reg_results.append(
            {
                "model": name,
                "val_rmse": round(val_rmse, 3),
                "val_mae": round(val_mae, 3),
                "val_r2": round(val_r2, 4),
                "test_rmse": round(test_rmse, 3),
                "test_mae": round(test_mae, 3),
                "test_r2": round(test_r2, 4),
            }
        )
        if name != "Mean Baseline" and val_rmse < best_reg_val_rmse:
            best_reg_val_rmse = val_rmse
            best_reg_name = name
            best_reg_pipe = pipe

    assert best_reg_pipe is not None

    # Extract top feature importances from best regressor if tree-based
    feat_names = list(best_reg_pipe.named_steps["prep"].get_feature_names_out())
    model_step = best_reg_pipe.named_steps["model"]
    top_features: List[Dict[str, Any]] = []
    if hasattr(model_step, "feature_importances_"):
        pairs = sorted(
            zip(feat_names, model_step.feature_importances_),
            key=lambda x: x[1],
            reverse=True,
        )[:10]
        top_features = [
            {"feature": fn.split("__", 1)[-1], "importance": round(float(imp), 4)}
            for fn, imp in pairs
        ]

    # Save trained pipelines & report
    joblib.dump(best_cls_pipe, ARTIFACTS_DIR / "outcome_classifier.joblib")
    joblib.dump(best_reg_pipe, ARTIFACTS_DIR / "score_regressor.joblib")

    report = {
        "dataset_summary": {
            "curriculum_drills_count": int(len(drills_df)),
            "outcomes_rows": int(len(df)),
            "train_rows": int(len(X_train)),
            "val_rows": int(len(X_val)),
            "test_rows": int(len(X_test)),
            "missing_values_handled": {
                "weekly_training_minutes": int(df["weekly_training_minutes"].isna().sum()),
                "drill_completion_rate": int(df["drill_completion_rate"].isna().sum()),
                "strategy": "Median imputation inside ColumnTransformer fitted strictly on training split",
            },
            "outcome_distribution": {str(k): int(v) for k, v in df["match_outcome"].value_counts().items()},
        },
        "selected_classifier": best_cls_name,
        "selected_regressor": best_reg_name,
        "classification_comparison": cls_results,
        "regression_comparison": reg_results,
        "confusion_matrix": {"labels": labels, "matrix": cm},
        "test_classification_report": {
            lbl: {
                "precision": round(cls_rep[lbl]["precision"], 3),
                "recall": round(cls_rep[lbl]["recall"], 3),
                "f1": round(cls_rep[lbl]["f1-score"], 3),
            }
            for lbl in labels
        },
        "top_features": top_features,
    }
    (ARTIFACTS_DIR / "model_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    summary = train_and_evaluate()
    print(json.dumps(summary, indent=2))
