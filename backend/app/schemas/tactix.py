"""Pydantic schemas for TACTIX API requests and responses."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


PitchRole = Literal["goalkeeper", "defender", "midfielder", "forward"]
TeamSide = Literal["home", "away"]
TacticalMode = Literal["balanced", "attacking", "defensive", "pressing", "transition"]


class PlayerAttributes(BaseModel):
    speed: int = Field(default=75, ge=1, le=99)
    passing: int = Field(default=75, ge=1, le=99)
    defending: int = Field(default=70, ge=1, le=99)
    stamina: int = Field(default=80, ge=1, le=99)


class PlayerPosition(BaseModel):
    x: float
    y: Optional[float] = None
    z: Optional[float] = None

    @property
    def pitch_z(self) -> float:
        if self.z is not None:
            return float(self.z)
        if self.y is not None:
            return float(self.y)
        return 34.0


class PlayerInput(BaseModel):
    id: str = Field(..., min_length=1)
    team: TeamSide = "home"
    number: int = Field(default=1, ge=1, le=99)
    name: Optional[str] = None
    role: PitchRole = "midfielder"
    tactical_role: Optional[str] = None
    x: Optional[float] = None
    z: Optional[float] = None
    position: Optional[PlayerPosition] = None
    attributes: PlayerAttributes = Field(default_factory=PlayerAttributes)
    movement_state: str = "idle"

    def resolved_x(self) -> float:
        if self.x is not None:
            return float(self.x)
        if self.position is not None:
            return float(self.position.x)
        return 52.5

    def resolved_z(self) -> float:
        if self.z is not None:
            return float(self.z)
        if self.position is not None:
            return self.position.pitch_z
        return 34.0


class TacticalPath(BaseModel):
    id: Optional[str] = None
    player_id: str
    path_type: Literal["pass", "run"] = "pass"
    points: List[List[float]] = Field(default_factory=list)


class UserRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: Literal["student", "coach"] = "student"


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserProfile(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


class FormationCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    formation_type: str = Field(..., min_length=2, max_length=32)
    description: str = ""
    players: List[PlayerInput] = Field(..., min_length=1, max_length=11)


class FormationRecord(BaseModel):
    id: str
    name: str
    formation_type: str
    description: str = ""
    is_default: bool = False
    players: List[Dict[str, Any]]
    created_at: Optional[str] = None


class SimulationRunRequest(BaseModel):
    sport: Literal["football"] = "football"
    scenario_id: str = "SC_FOOTBALL_001"
    formation: str = "4-3-3"
    players: List[PlayerInput] = Field(..., min_length=1, max_length=22)
    ball: Optional[Dict[str, float]] = None
    paths: List[TacticalPath] = Field(default_factory=list)
    tactical_mode: TacticalMode = "balanced"
    save_history: bool = True


class PassingLaneVisual(BaseModel):
    from_id: str
    to_id: str
    from_pos: List[float]
    to_pos: List[float]
    quality: float
    blocked: bool = False


class HeatmapZone(BaseModel):
    label: str
    x: float
    z: float
    radius: float
    intensity: float
    status: Literal["covered", "caution", "exposed"]


class PlaybackFrame(BaseModel):
    t: float
    players: Dict[str, List[float]]
    ball: List[float]


class KickEvent(BaseModel):
    step: int
    kick_t: float
    arrive_t: float
    actor_id: str
    actor_label: str
    target_id: Optional[str] = None
    target_label: str
    action_type: Literal["pass", "through_ball", "cross", "shot", "clearance", "press_trap"]
    description: str
    from_pos: List[float]
    to_pos: List[float]
    loft_height: float = 0.25


class StrategyVisuals(BaseModel):
    strategy_name: str
    strategy_summary: str
    defensive_line_x: float
    midfield_line_x: float
    press_target: Optional[List[float]] = None
    target_zone: Optional[List[float]] = None


class PlayerTrajectory(BaseModel):
    player_id: str
    team: TeamSide
    label: str
    points: List[List[float]]


class MoveStep(BaseModel):
    step: int
    start_t: float
    end_t: float
    move_type: Literal["pass", "run", "tackle_intercept", "shift", "shot", "clearance", "cross", "press"]
    actor_id: str
    actor_label: str
    target_id: Optional[str] = None
    title: str
    description: str
    from_pos: List[float]
    to_pos: List[float]


class NextMovePrediction(BaseModel):
    strategy: str
    action_type: str
    headline: str
    actor_id: str
    target_id: Optional[str] = None
    from_pos: List[float]
    to_pos: List[float]
    confidence: int
    reasoning: str
    alternative_move: str


class TacticalMetrics(BaseModel):
    attacking_structure: float
    defensive_coverage: float
    passing_options: float
    transition_readiness: float
    team_compactness: float
    pressing_effectiveness: float
    team_width_m: float
    team_depth_m: float
    average_separation_m: float
    counterattack_exposure: float


class SimulationRunResponse(BaseModel):
    success: bool = True
    simulation_id: str
    scenario_id: str
    formation: str
    tactical_score: int
    methodology_note: str
    metrics: TacticalMetrics
    strengths: List[str]
    weaknesses: List[str]
    recommendations: List[str]
    warnings: List[str] = Field(default_factory=list)
    passing_lanes: List[PassingLaneVisual] = Field(default_factory=list)
    heatmap_zones: List[HeatmapZone] = Field(default_factory=list)
    playback_frames: List[PlaybackFrame] = Field(default_factory=list)
    kick_events: List[KickEvent] = Field(default_factory=list)
    move_sequence: List[MoveStep] = Field(default_factory=list)
    player_trajectories: List[PlayerTrajectory] = Field(default_factory=list)
    strategy_visuals: Optional[StrategyVisuals] = None
    next_move_prediction: Optional[NextMovePrediction] = None
    created_at: Optional[str] = None


class SimulationCompareRequest(BaseModel):
    scenario_id: str = "SC_FOOTBALL_001"
    strategy_a: SimulationRunRequest
    strategy_b: SimulationRunRequest


class SimulationCompareResponse(BaseModel):
    success: bool = True
    scenario_id: str
    strategy_a: SimulationRunResponse
    strategy_b: SimulationRunResponse
    score_delta: int
    winner: Literal["strategy_a", "strategy_b", "tie"]
    metric_deltas: Dict[str, float]
    summary: str


class CoachChatRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1500)
    formation: str = "4-3-3"
    scenario_id: str = "SC_FOOTBALL_001"
    learner_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    players: List[PlayerInput] = Field(default_factory=list)
    simulation_result: Optional[Dict[str, Any]] = None


class CoachChatResponse(BaseModel):
    success: bool = True
    source: Literal["gemini", "fallback"]
    answer: str
    sections: Dict[str, str]
    grounded_metrics: Dict[str, Any] = Field(default_factory=dict)


class AnalyticsAttemptRequest(BaseModel):
    scenario_id: str
    formation: str
    tactical_score: int = Field(..., ge=0, le=100)
    notes: str = ""
