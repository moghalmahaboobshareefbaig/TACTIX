import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { analyticsApi } from "../services/api";

function ScoreTrendEmptyState() {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6">
      <svg viewBox="0 0 280 92" className="w-full max-w-[280px] h-24" role="img" aria-label="Illustration of a future tactical score trend">
        <path d="M8 78H272M8 52H272M8 26H272" stroke="currentColor" strokeOpacity=".12" />
        <path d="M12 68C48 66 52 38 92 46S146 61 176 36 221 30 268 14" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" />
        <circle cx="92" cy="46" r="4" fill="#34d399" />
        <circle cx="176" cy="36" r="4" fill="#34d399" />
        <circle cx="268" cy="14" r="4" fill="#34d399" />
      </svg>
      <p className="text-xs text-slate-500">Run your first simulation to start tracking tactical score progression.</p>
    </div>
  );
}

function TacticalPitchEmptyState() {
  const players = [
    [35, 40], [35, 100], [35, 160], [75, 26], [75, 72], [75, 128], [75, 174],
    [120, 40], [120, 100], [120, 160], [157, 100],
  ];

  return (
    <div className="h-full flex flex-wrap items-center justify-center gap-6 py-3">
      <svg viewBox="0 0 180 200" className="w-36 h-40 shrink-0" role="img" aria-label="Illustrated 4-3-3 football formation">
        <rect x="4" y="4" width="172" height="192" rx="8" fill="#14532d" stroke="#86efac" strokeOpacity=".7" strokeWidth="2" />
        <path d="M4 100H176M90 4V196" stroke="#dcfce7" strokeOpacity=".55" />
        <circle cx="90" cy="100" r="21" fill="none" stroke="#dcfce7" strokeOpacity=".55" />
        <rect x="48" y="4" width="84" height="28" fill="none" stroke="#dcfce7" strokeOpacity=".55" />
        <rect x="48" y="168" width="84" height="28" fill="none" stroke="#dcfce7" strokeOpacity=".55" />
        {players.map(([x, y], index) => (
          <g key={index}>
            <circle cx={x} cy={y} r="7" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <circle cx={x} cy={y} r="3" fill="#10b981" />
          </g>
        ))}
        <circle cx="97" cy="96" r="4" fill="#fbbf24" />
      </svg>
      <div className="max-w-[240px] space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-200">Your tactical picture</h3>
          <p className="text-xs text-slate-500 mt-1">This 4-3-3 shows how team shape creates passing lanes and balanced coverage.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[10px]">
          {[
            ["Attacking structure", "#34d399"],
            ["Defensive coverage", "#38bdf8"],
            ["Passing options", "#a78bfa"],
            ["Team compactness", "#fbbf24"],
          ].map(([label, color]) => (
            <div key={label} className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    analyticsApi
      .dashboard()
      .then((res) => setData(res.analytics))
      .catch(() => setLoadError("Unable to load analytics. Check that the backend is running and try again."));
  }, []);

  const metricBars = data?.average_metrics
    ? [
        { name: "Attacking", value: data.average_metrics.attacking_structure },
        { name: "Defensive", value: data.average_metrics.defensive_coverage },
        { name: "Passing", value: data.average_metrics.passing_options },
        { name: "Transition", value: data.average_metrics.transition_readiness },
        { name: "Compactness", value: data.average_metrics.team_compactness },
        { name: "Pressing", value: data.average_metrics.pressing_effectiveness },
      ]
    : [];

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] bg-slate-950">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 space-y-6 max-w-6xl">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-400" />
            Performance Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Review tactical indicator scores, category averages, and scenario progression.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
            <h2 className="text-sm font-bold text-slate-200">Tactical Score Trend</h2>
            <div className="h-64">
              {loadError ? (
                <div role="alert" className="h-full flex items-center justify-center text-xs text-rose-400 text-center px-6">{loadError}</div>
              ) : data?.score_trend?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.score_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                    />
                    <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <ScoreTrendEmptyState />
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
            <h2 className="text-sm font-bold text-slate-200">Average Tactical Dimensions</h2>
            <div className="h-64">
              {loadError ? (
                <div role="alert" className="h-full flex items-center justify-center text-xs text-rose-400 text-center px-6">{loadError}</div>
              ) : metricBars.some((m) => m.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metricBars}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: 12 }}
                    />
                    <Bar dataKey="value" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <TacticalPitchEmptyState />
              )}
            </div>
          </div>
        </div>

        {/* Scenario Mastery */}
        <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-slate-200">Scenario Mastery</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(data?.scenario_mastery || []).map((sc) => (
              <div key={sc.scenario_id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{sc.difficulty}</div>
                <div className="text-xs font-bold text-slate-100">{sc.title}</div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-400">Best: {sc.best_score}</span>
                  <span className={sc.completed ? "text-emerald-400 font-semibold" : "text-amber-400"}>
                    {sc.completed ? "Mastered" : "In Progress"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
