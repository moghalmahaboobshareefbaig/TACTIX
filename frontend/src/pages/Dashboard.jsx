import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Box,
  CheckCircle2,
  Clock,
  Compass,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import Sidebar from "../components/Sidebar";
import { analyticsApi } from "../services/api";
import { useTactixStore } from "../store/useTactixStore";

function MiniMatchPitch({ players, ball, simulationResult }) {
  const lanes = simulationResult?.passing_lanes || [];
  const zones = simulationResult?.heatmap_zones || [];
  const nextMove = simulationResult?.next_move_prediction;

  return (
    <div className="rounded-xl bg-[#041021] border border-cyan-500/30 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-cyan-300 font-semibold uppercase tracking-wider">
        <span>Live Tactical Pitch Map (105m × 68m)</span>
        <span className="text-slate-400 font-mono">
          Ball: ({ball?.x?.toFixed(0)}m, {ball?.z?.toFixed(0)}m)
        </span>
      </div>
      <svg
        viewBox="0 0 155 68"
        className="w-full h-48 rounded-lg bg-[#030b18] border border-cyan-500/20"
        role="img"
        aria-label="Live football pitch showing player positions, passing routes and coverage zones"
      >
        <image href="/images/football-pitch-map.svg" x="0" y="0" width="155" height="68" />
        <g transform="translate(25 0)">
          {zones.map((z) => (
            <circle
              key={z.label}
              cx={z.x}
              cy={z.z}
              r={Math.min(7, z.radius * 0.55)}
              fill={z.status === "exposed" ? "#ef4444" : z.status === "caution" ? "#f59e0b" : "#10b981"}
              fillOpacity={z.status === "exposed" ? 0.28 : 0.16}
            />
          ))}

          {lanes.map((lane, i) => (
            <line
              key={i}
              x1={lane.from_pos[0]}
              y1={lane.from_pos[1]}
              x2={lane.to_pos[0]}
              y2={lane.to_pos[1]}
              stroke={lane.blocked ? "#fda4af" : "#a5f3fc"}
              strokeOpacity={lane.blocked ? 0.78 : 0.88}
              strokeDasharray={lane.blocked ? "1.5 1.2" : undefined}
              strokeWidth="0.8"
            />
          ))}

          {nextMove?.from_pos && nextMove?.to_pos && (
            <line
              x1={nextMove.from_pos[0]}
              y1={nextMove.from_pos[1]}
              x2={nextMove.to_pos[0]}
              y2={nextMove.to_pos[1]}
              stroke="#d8b4fe"
              strokeWidth="1.3"
              strokeDasharray="2 1"
            />
          )}

          {players.map((p) => {
            const color = p.role === "goalkeeper" ? "#fbbf24" : p.team === "home" ? "#67e8f9" : "#fb7185";
            return (
              <g key={p.id}>
                <circle cx={p.x} cy={p.z} r="3" fill={color} fillOpacity="0.2" />
                <circle cx={p.x} cy={p.z} r="1.65" fill={color} stroke="#f8fafc" strokeWidth="0.45" />
                <circle cx={p.x} cy={p.z} r="0.45" fill="#ffffff" fillOpacity="0.9" />
              </g>
            );
          })}

          <circle cx={ball.x} cy={ball.z} r="2.6" fill="#38bdf8" fillOpacity="0.25" />
          <circle cx={ball.x} cy={ball.z} r="1.45" fill="#ffffff" stroke="#38bdf8" strokeWidth="0.65" />
        </g>
      </svg>
    </div>
  );
}

export default function Dashboard() {
  const user = useTactixStore((s) => s.user);
  const scenarios = useTactixStore((s) => s.scenarios);
  const activeScenarioId = useTactixStore((s) => s.activeScenarioId);
  const activeFormationType = useTactixStore((s) => s.activeFormationType);
  const tacticalMode = useTactixStore((s) => s.tacticalMode);
  const players = useTactixStore((s) => s.players);
  const ball = useTactixStore((s) => s.ball);
  const simulationResult = useTactixStore((s) => s.simulationResult);
  const simulationLoading = useTactixStore((s) => s.simulationLoading);
  const loadScenario = useTactixStore((s) => s.loadScenario);
  const runSimulation = useTactixStore((s) => s.runSimulation);
  const setTacticalMode = useTactixStore((s) => s.setTacticalMode);

  const [analytics, setAnalytics] = useState(null);

  const refreshAll = async () => {
    await runSimulation(false);
    analyticsApi
      .dashboard()
      .then((res) => setAnalytics(res.analytics))
      .catch(() => {});
  };

  useEffect(() => {
    analyticsApi
      .dashboard()
      .then((res) => setAnalytics(res.analytics))
      .catch(() => {});
    if (!useTactixStore.getState().simulationResult) {
      runSimulation(false);
    }
  }, [runSimulation]);

  const activeScenario = scenarios.find((s) => s.id === activeScenarioId);
  const metrics = simulationResult?.metrics;

  const radarData = metrics
    ? [
        { metric: "Attacking", score: metrics.attacking_structure },
        { metric: "Defense", score: metrics.defensive_coverage },
        { metric: "Passing", score: metrics.passing_options },
        { metric: "Transition", score: metrics.transition_readiness },
        { metric: "Compact", score: metrics.team_compactness },
        { metric: "Pressing", score: metrics.pressing_effectiveness },
      ]
    : [];

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] bg-slate-950">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 space-y-6 max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Welcome back, {user?.name || "Student"}</h1>
            <p className="text-xs text-slate-400 mt-1">
              Live tactical analysis of the active match arrangement alongside your learning progress.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={refreshAll}
              disabled={simulationLoading}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${simulationLoading ? "animate-spin" : ""}`} />
              Refresh Live Analysis
            </button>
            <Link
              to="/simulator"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <Box className="w-4 h-4" />
              Open 3D Simulator
            </Link>
          </div>
        </div>

        {/* LIVE MATCH ANALYSIS HUB */}
        <section className="rounded-2xl bg-slate-900/75 border border-cyan-500/30 p-5 space-y-5 shadow-xl shadow-cyan-950/20">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Match Analysis
                </span>
                <span className="text-xs font-mono text-cyan-300">{activeFormationType}</span>
                <span className="text-xs text-slate-500">·</span>
                <span className="text-xs text-slate-300 font-medium">
                  {activeScenario?.title || "Active Match Scenario"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {simulationResult?.strategy_visuals?.strategy_summary || activeScenario?.objective}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={tacticalMode}
                onChange={async (e) => {
                  setTacticalMode(e.target.value);
                  setTimeout(() => runSimulation(false), 0);
                }}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                title="Switch live strategy mode"
              >
                <option value="defensive">Strategy: Defensive</option>
                <option value="attacking">Strategy: Attacking</option>
                <option value="pressing">Strategy: Pressing</option>
                <option value="transition">Strategy: Transition</option>
                <option value="balanced">Strategy: Balanced</option>
              </select>

              <div className="px-4 py-2 rounded-xl bg-slate-950 border border-cyan-500/40 text-right">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Live Score</div>
                <div className="text-2xl font-black text-cyan-300 leading-none">
                  {simulationResult?.tactical_score ?? "--"}
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Live Match Telemetry */}
          <div className="grid lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Live Pitch Map + Spatial Numbers */}
            <div className="lg:col-span-5 space-y-3">
              <MiniMatchPitch players={players} ball={ball} simulationResult={simulationResult} />
              {metrics && (
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Width</div>
                    <div className="text-xs font-mono font-bold text-slate-100">{metrics.team_width_m}m</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Depth</div>
                    <div className="text-xs font-mono font-bold text-slate-100">{metrics.team_depth_m}m</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Spacing</div>
                    <div className="text-xs font-mono font-bold text-slate-100">{metrics.average_separation_m}m</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Counter Risk</div>
                    <div className="text-xs font-mono font-bold text-rose-400">{metrics.counterattack_exposure}%</div>
                  </div>
                </div>
              )}
            </div>

            {/* Middle: 6-Dimension Tactical Radar */}
            <div className="lg:col-span-4 rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-1">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                Tactical Shape Profile
              </div>
              <div className="flex-1 min-h-[210px]">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#31505b" />
                      <PolarAngleAxis dataKey="metric" stroke="#94a3b8" fontSize={10} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 11 }} />
                      <Radar
                        dataKey="score"
                        stroke="#67e8f9"
                        fill="#22d3ee"
                        fillOpacity={0.38}
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: "#a5f3fc", stroke: "#082f49", strokeWidth: 1 }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Evaluating live match shape...
                  </div>
                )}
              </div>
            </div>

            {/* Right: Live Predicted Next Move & Danger Zones */}
            <div className="lg:col-span-3 space-y-3 flex flex-col justify-between">
              {simulationResult?.next_move_prediction && (
                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/35 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-300">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Next Move
                    </span>
                    <span className="font-mono">{simulationResult.next_move_prediction.confidence}%</span>
                  </div>
                  <div className="text-xs font-bold text-white leading-snug">
                    {simulationResult.next_move_prediction.headline}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    {simulationResult.next_move_prediction.reasoning}
                  </p>
                </div>
              )}

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  Danger Zone Coverage
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(simulationResult?.heatmap_zones || []).map((z) => (
                    <div
                      key={z.label}
                      className={`px-2 py-1 rounded text-[10px] border truncate ${
                        z.status === "covered"
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : z.status === "caution"
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                            : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                      }`}
                      title={`${z.label}: ${z.status}`}
                    >
                      {z.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live Insights Row */}
          {simulationResult && (
            <div className="grid md:grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Live Strengths
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{simulationResult.strengths?.[0]}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Exposed Risk
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{simulationResult.weaknesses?.[0]}</p>
              </div>
              <div className="p-3 rounded-xl bg-sky-500/5 border border-sky-500/20 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" /> Tactical Adjustment
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{simulationResult.recommendations?.[0]}</p>
              </div>
            </div>
          )}
        </section>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Simulations", value: analytics?.total_simulations ?? 0, icon: Target },
            { label: "Average Tactical Score", value: analytics?.average_score ?? 0, icon: Award },
            { label: "Best Score", value: analytics?.best_score ?? 0, icon: CheckCircle2 },
            {
              label: "Scenarios Mastered",
              value: `${analytics?.completed_scenarios?.length ?? 0} / ${scenarios.length}`,
              icon: Clock,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs">{card.label}</span>
                  <Icon className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-black text-white">{card.value}</div>
              </div>
            );
          })}
        </div>

        {/* Tactical Challenges */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Tactical Challenges</h2>
            <Link to="/analytics" className="text-xs text-emerald-400 hover:underline">
              View full analytics →
            </Link>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {scenarios.map((sc) => (
              <div
                key={sc.id}
                className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                      {sc.difficulty}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">Rec: {sc.recommended_formation}</span>
                  </div>
                  <h3 className="font-bold text-slate-100">{sc.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{sc.objective}</p>
                </div>
                <Link
                  to="/simulator"
                  onClick={() => loadScenario(sc.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Launch challenge in 3D <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Simulations */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Recent Simulations</h2>
          {!analytics?.recent_simulations?.length ? (
            <div className="p-6 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
              No simulations saved in this session yet. Open the 3D Simulator and click <strong>Run Simulation</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5">Scenario</th>
                    <th className="px-4 py-2.5">Formation</th>
                    <th className="px-4 py-2.5">Mode</th>
                    <th className="px-4 py-2.5 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-950">
                  {analytics.recent_simulations.map((sim) => (
                    <tr key={sim.id || sim._id}>
                      <td className="px-4 py-2.5 font-medium text-slate-200">{sim.scenario_title}</td>
                      <td className="px-4 py-2.5 font-mono text-emerald-300">{sim.formation}</td>
                      <td className="px-4 py-2.5 text-slate-400 capitalize">{sim.tactical_mode}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-white">{sim.tactical_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
