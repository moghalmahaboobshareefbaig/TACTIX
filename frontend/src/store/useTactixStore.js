import { create } from "zustand";
import {
  DEFAULT_AWAY_PLAYERS_LOCAL,
  DEFAULT_FORMATIONS_LOCAL,
  DEFAULT_SCENARIOS_LOCAL,
} from "../data/fallbackFootballData";
import { analyticsApi, coachApi, footballApi, simulationApi } from "../services/api";
import { playbackClock } from "./playbackClock";

const clonePlayers = (list) =>
  list.map((p) => ({
    ...p,
    position: { x: p.x, y: p.z, z: p.z },
    attributes: { ...(p.attributes || { speed: 75, passing: 75, defending: 72, stamina: 82 }) },
  }));

const initialHome = clonePlayers(DEFAULT_FORMATIONS_LOCAL[0].players);
const initialAway = clonePlayers(DEFAULT_AWAY_PLAYERS_LOCAL);

const storedUser = (() => {
  try {
    const raw = localStorage.getItem("tactix_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

const storedTheme = localStorage.getItem("tactix_theme");
const initialTheme = ["dark", "light", "premium"].includes(storedTheme) ? storedTheme : "dark";

export const useTactixStore = create((set, get) => ({
  user: storedUser,
  token: localStorage.getItem("tactix_token") || null,
  backendOnline: false,
  theme: initialTheme,

  formations: DEFAULT_FORMATIONS_LOCAL,
  scenarios: DEFAULT_SCENARIOS_LOCAL,
  activeScenarioId: "SC_FOOTBALL_001",
  activeFormationType: "4-3-3",
  tacticalMode: "defensive",

  players: [...initialHome, ...initialAway],
  ball: { x: 45, z: 36 },
  selectedPlayerId: "H06",
  techniquePopupOpen: false,
  activeTeamTab: "home",

  interactionMode: "move", // "move" | "draw_pass" | "draw_run"
  cameraPreset: "broadcast", // "broadcast" | "topdown" | "thirdperson" | "touchline"
  showPassingLanes: true,
  showHeatmap: true,
  showStrategyOverlay: true,
  holoMode: false,
  isDraggingPlayer: false,

  customPaths: [],
  simulationResult: null,
  simulationLoading: false,
  simulationError: null,

  snapshotA: null,
  comparisonResult: null,
  comparisonLoading: false,

  isPlaying: false,
  playbackProgress: 0,
  playbackSpeed: 1,

  coachMessages: [
    {
      id: "welcome",
      sender: "coach",
      source: "system",
      text: "Welcome to TACTIX! Select or drag players on the 3D pitch, run a tactical simulation, and ask me why your shape works or where spaces are exposed.",
    },
  ],
  coachLoading: false,

  setAuth: (token, user) => {
    if (token) localStorage.setItem("tactix_token", token);
    if (user) localStorage.setItem("tactix_user", JSON.stringify(user));
    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem("tactix_token");
    localStorage.removeItem("tactix_user");
    set({
      token: null,
      user: null,
    });
  },

  setTheme: (theme) => {
    localStorage.setItem("tactix_theme", theme);
    set({ theme });
  },

  bootstrapData: async () => {
    try {
      const [fRes, sRes] = await Promise.all([footballApi.getFormations(), footballApi.getScenarios()]);
      set({
        formations: fRes.formations?.length ? fRes.formations : DEFAULT_FORMATIONS_LOCAL,
        scenarios: sRes.scenarios?.length ? sRes.scenarios : DEFAULT_SCENARIOS_LOCAL,
        backendOnline: true,
      });
      await get().loadScenario(get().activeScenarioId);
    } catch {
      set({ backendOnline: false });
    }
  },

  setCameraPreset: (preset) => set({ cameraPreset: preset }),
  setInteractionMode: (mode) => set({ interactionMode: mode }),
  setActiveTeamTab: (team) => set({ activeTeamTab: team }),
  setIsDraggingPlayer: (val) => set({ isDraggingPlayer: val }),
  togglePassingLanes: () => set((s) => ({ showPassingLanes: !s.showPassingLanes })),
  toggleHeatmap: () => set((s) => ({ showHeatmap: !s.showHeatmap })),
  toggleStrategyOverlay: () => set((s) => ({ showStrategyOverlay: !s.showStrategyOverlay })),
  toggleHoloMode: () => set((s) => ({ holoMode: !s.holoMode })),
  setTacticalMode: (mode) => set({ tacticalMode: mode }),
  setPlaybackSpeed: (speed) => {
    playbackClock.speed = speed;
    set({ playbackSpeed: speed });
  },
  selectPlayer: (id, openPopup = true) =>
    set({ selectedPlayerId: id, ...(openPopup ? { techniquePopupOpen: true } : {}) }),
  setTechniquePopupOpen: (open) => set({ techniquePopupOpen: open }),

  movePlayer: (id, x, z) => {
    playbackClock.progress = 0;
    set((state) => ({
      isPlaying: false,
      playbackProgress: 0,
      players: state.players.map((pl) =>
        pl.id === id
          ? {
              ...pl,
              x: Number(x.toFixed(2)),
              z: Number(z.toFixed(2)),
              position: { x: Number(x.toFixed(2)), y: Number(z.toFixed(2)), z: Number(z.toFixed(2)) },
            }
          : pl
      ),
    }));
  },

  updatePlayerRole: (id, role, tacticalRole) =>
    set((state) => ({
      players: state.players.map((pl) =>
        pl.id === id
          ? { ...pl, role, tactical_role: tacticalRole || pl.tactical_role }
          : pl
      ),
    })),

  loadFormation: (formationTypeOrId) => {
    const { formations, players } = get();
    const found =
      formations.find((f) => f.formation_type === formationTypeOrId || f.id === formationTypeOrId) ||
      DEFAULT_FORMATIONS_LOCAL[0];

    const awayPlayers = players.filter((p) => p.team === "away");
    const newHome = clonePlayers(found.players).map((p) => ({ ...p, team: "home" }));
    playbackClock.progress = 0;
    set({
      activeFormationType: found.formation_type,
      players: [...newHome, ...(awayPlayers.length ? awayPlayers : clonePlayers(DEFAULT_AWAY_PLAYERS_LOCAL))],
      isPlaying: false,
      playbackProgress: 0,
    });
  },

  loadScenario: async (scenarioId) => {
    playbackClock.progress = 0;
    set({ activeScenarioId: scenarioId, isPlaying: false, playbackProgress: 0, customPaths: [] });
    try {
      const res = await footballApi.getScenarioById(scenarioId);
      const sc = res.scenario;
      if (sc) {
        set({
          players: [...clonePlayers(sc.home_players), ...clonePlayers(sc.away_players)],
          ball: sc.ball || { x: 52.5, z: 34 },
          tacticalMode: sc.tactical_mode || "balanced",
          activeFormationType: sc.recommended_formation || get().activeFormationType,
          backendOnline: true,
        });
        await get().runSimulation(false);
      }
    } catch {
      const sc = DEFAULT_SCENARIOS_LOCAL.find((s) => s.id === scenarioId) || DEFAULT_SCENARIOS_LOCAL[0];
      set({
        ball: sc.ball,
        tacticalMode: sc.tactical_mode,
      });
    }
  },

  addCustomPath: (playerId, pathType, targetPoint) =>
    set((state) => {
      const pl = state.players.find((item) => item.id === playerId);
      if (!pl) return state;
      const newPath = {
        id: `PATH_${Date.now()}`,
        player_id: playerId,
        path_type: pathType,
        points: [
          [pl.x, pl.z],
          [targetPoint.x, targetPoint.z],
        ],
      };
      return { customPaths: [...state.customPaths, newPath] };
    }),

  clearCustomPaths: () => set({ customPaths: [] }),

  runSimulation: async (saveHistory = true) => {
    const { activeScenarioId, activeFormationType, players, ball, customPaths, tacticalMode } = get();
    set({ simulationLoading: true, simulationError: null });
    try {
      const res = await simulationApi.run({
        sport: "football",
        scenario_id: activeScenarioId,
        formation: activeFormationType,
        players,
        ball,
        paths: customPaths,
        tactical_mode: tacticalMode,
        save_history: saveHistory,
      });
      const shouldAutoPlay = saveHistory;
      if (shouldAutoPlay) {
        playbackClock.progress = 0;
      }
      set({
        simulationResult: res,
        simulationLoading: false,
        backendOnline: true,
        ...(shouldAutoPlay ? { isPlaying: true, playbackProgress: 0 } : {}),
      });
      if (saveHistory) {
        analyticsApi
          .saveAttempt({
            scenario_id: activeScenarioId,
            formation: activeFormationType,
            tactical_score: res.tactical_score,
            notes: `Simulated ${activeFormationType} (${tacticalMode})`,
          })
          .catch(() => {});
      }
      return res;
    } catch (err) {
      set({
        simulationLoading: false,
        simulationError: err?.response?.data?.detail || "Backend simulation server unreachable.",
      });
      return null;
    }
  },

  saveSnapshotA: () => {
    const { activeFormationType, players, ball, tacticalMode, simulationResult } = get();
    set({
      snapshotA: {
        formation: activeFormationType,
        players: clonePlayers(players),
        ball: { ...ball },
        tactical_mode: tacticalMode,
        tactical_score: simulationResult?.tactical_score ?? null,
      },
    });
  },

  compareWithSnapshotA: async () => {
    const { snapshotA, activeScenarioId, activeFormationType, players, ball, tacticalMode } = get();
    if (!snapshotA) {
      get().saveSnapshotA();
      return null;
    }
    set({ comparisonLoading: true });
    try {
      const res = await simulationApi.compare({
        scenario_id: activeScenarioId,
        strategy_a: {
          scenario_id: activeScenarioId,
          formation: snapshotA.formation,
          players: snapshotA.players,
          ball: snapshotA.ball,
          tactical_mode: snapshotA.tactical_mode,
        },
        strategy_b: {
          scenario_id: activeScenarioId,
          formation: activeFormationType,
          players: players,
          ball,
          tactical_mode: tacticalMode,
        },
      });
      set({ comparisonResult: res, comparisonLoading: false });
      return res;
    } catch {
      set({ comparisonLoading: false });
      return null;
    }
  },

  saveCustomFormation: async (name) => {
    const { activeFormationType, players } = get();
    const homePlayers = players.filter((p) => p.team === "home").slice(0, 11);
    const res = await footballApi.saveFormation({
      name,
      formation_type: activeFormationType,
      description: `Custom ${activeFormationType} setup`,
      players: homePlayers,
    });
    if (res.formation) {
      set((s) => ({ formations: [...s.formations, res.formation] }));
    }
    return res.formation;
  },

  setIsPlaying: (val) => set({ isPlaying: val }),
  setPlaybackProgress: (val) => {
    playbackClock.progress = val;
    set({ playbackProgress: val });
  },

  askCoach: async (question, learnerLevel = "beginner") => {
    const { activeFormationType, activeScenarioId, players, simulationResult } = get();
    const userMsg = { id: `u_${Date.now()}`, sender: "user", text: question };
    set((s) => ({ coachMessages: [...s.coachMessages, userMsg], coachLoading: true }));

    try {
      const res = await coachApi.chat({
        question,
        formation: activeFormationType,
        scenario_id: activeScenarioId,
        learner_level: learnerLevel,
        players,
        simulation_result: simulationResult,
      });
      const coachMsg = {
        id: `c_${Date.now()}`,
        sender: "coach",
        source: res.source,
        text: res.answer,
        sections: res.sections,
        grounded_metrics: res.grounded_metrics,
      };
      set((s) => ({ coachMessages: [...s.coachMessages, coachMsg], coachLoading: false }));
      return res;
    } catch (err) {
      const errMsg = {
        id: `e_${Date.now()}`,
        sender: "coach",
        source: "error",
        text: err?.response?.data?.detail || "AI Coach could not reach the backend. Ensure FastAPI is running on port 8000.",
      };
      set((s) => ({ coachMessages: [...s.coachMessages, errMsg], coachLoading: false }));
      return null;
    }
  },
}));
