import React, { useState } from "react";
import { AlertTriangle, Bot, CheckCircle2, GitCompare, Lightbulb, Send, TrendingUp } from "lucide-react";
import { useTactixStore } from "../../store/useTactixStore";

function MetricBar({ label, value }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  const color = pct >= 75 ? "bg-emerald-500" : pct >= 55 ? "bg-amber-400" : "bg-rose-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-slate-100">{pct.toFixed(0)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const QUICK_PROMPTS = [
  "Why is my current setup vulnerable to counterattacks?",
  "How can I create better forward passing lanes?",
  "What single positional adjustment improves this score most?",
];

export default function RightSimulatorSidebar() {
  const [tab, setTab] = useState("analysis");
  const [question, setQuestion] = useState("");
  const [learnerLevel, setLearnerLevel] = useState("beginner");

  const simulationResult = useTactixStore((s) => s.simulationResult);
  const simulationLoading = useTactixStore((s) => s.simulationLoading);
  const simulationError = useTactixStore((s) => s.simulationError);
  const coachMessages = useTactixStore((s) => s.coachMessages);
  const coachLoading = useTactixStore((s) => s.coachLoading);
  const snapshotA = useTactixStore((s) => s.snapshotA);
  const comparisonResult = useTactixStore((s) => s.comparisonResult);
  const comparisonLoading = useTactixStore((s) => s.comparisonLoading);

  const askCoach = useTactixStore((s) => s.askCoach);
  const saveSnapshotA = useTactixStore((s) => s.saveSnapshotA);
  const compareWithSnapshotA = useTactixStore((s) => s.compareWithSnapshotA);
  const setIsPlaying = useTactixStore((s) => s.setIsPlaying);
  const setPlaybackProgress = useTactixStore((s) => s.setPlaybackProgress);
  const selectPlayer = useTactixStore((s) => s.selectPlayer);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || coachLoading) return;
    const q = question.trim();
    setQuestion("");
    await askCoach(q, learnerLevel);
  };

  const m = simulationResult?.metrics;

  return (
    <aside className="w-80 lg:w-96 border-l border-slate-800 bg-slate-900/70 flex flex-col h-full">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/60">
        {[
          { id: "analysis", label: "Analysis", icon: TrendingUp },
          { id: "coach", label: "AI Coach", icon: Bot },
          { id: "compare", label: "Compare", icon: GitCompare },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
                active
                  ? "border-emerald-400 text-emerald-300 bg-slate-900/80"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === "analysis" && (
          <>
            {simulationError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {simulationError}
              </div>
            )}

            {!simulationResult ? (
              <div className="text-center py-10 space-y-2">
                <p className="text-sm font-medium text-slate-300">No simulation run yet</p>
                <p className="text-xs text-slate-400">
                  Adjust players on the 3D pitch and click <strong className="text-emerald-400">Run Simulation</strong> below.
                </p>
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">Tactical Indicator</div>
                    <div className="text-xs text-slate-300 mt-0.5">{simulationResult.formation}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-black text-emerald-400 leading-none">
                      {simulationLoading ? "..." : simulationResult.tactical_score}
                    </div>
                    <div className="text-[10px] text-slate-500">out of 100</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {simulationResult.methodology_note}
                </p>

                {simulationResult.next_move_prediction && (
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/35 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-300">
                      <span>Predicted Next Move ({simulationResult.next_move_prediction.strategy})</span>
                      <span className="font-mono">{simulationResult.next_move_prediction.confidence}%</span>
                    </div>
                    <div className="text-xs font-bold text-white">
                      {simulationResult.next_move_prediction.headline}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {simulationResult.next_move_prediction.reasoning}
                    </p>
                    <p className="text-[10px] text-purple-200/90 border-t border-purple-500/20 pt-1">
                      <strong>Alt:</strong> {simulationResult.next_move_prediction.alternative_move}
                    </p>
                  </div>
                )}

                {simulationResult.move_sequence?.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                      Move-by-Move Breakdown ({simulationResult.move_sequence.length})
                    </h4>
                    <div className="space-y-1">
                      {simulationResult.move_sequence.map((m) => (
                        <button
                          key={m.step}
                          onClick={() => {
                            setIsPlaying(false);
                            setPlaybackProgress(Math.min(0.98, (m.start_t + m.end_t) / 2));
                            if (m.actor_id) selectPlayer(m.actor_id, false);
                          }}
                          className="w-full text-left p-2 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-cyan-300">
                              Move {m.step}: {m.title}
                            </span>
                            <span className="uppercase text-amber-300">{m.move_type}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{m.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {m && (
                  <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <MetricBar label="Defensive Coverage" value={m.defensive_coverage} />
                    <MetricBar label="Attacking Structure" value={m.attacking_structure} />
                    <MetricBar label="Passing Availability" value={m.passing_options} />
                    <MetricBar label="Transition Readiness" value={m.transition_readiness} />
                    <MetricBar label="Team Compactness" value={m.team_compactness} />
                    <MetricBar label="Pressing Effectiveness" value={m.pressing_effectiveness} />
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
                      <div>
                        <div className="text-[10px] text-slate-400">Width</div>
                        <div className="text-xs font-mono text-slate-200">{m.team_width_m}m</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Depth</div>
                        <div className="text-xs font-mono text-slate-200">{m.team_depth_m}m</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Exposure</div>
                        <div className="text-xs font-mono text-rose-300">{m.counterattack_exposure}%</div>
                      </div>
                    </div>
                  </div>
                )}

                {simulationResult.warnings?.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-1">
                    {simulationResult.warnings.map((w, i) => (
                      <p key={i} className="text-[11px] text-amber-200 flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                        {w}
                      </p>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {simulationResult.strengths.map((s, i) => (
                      <li key={i} className="bg-emerald-500/5 border border-emerald-500/20 rounded-md px-2.5 py-1.5">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Weaknesses
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {simulationResult.weaknesses.map((w, i) => (
                      <li key={i} className="bg-rose-500/5 border border-rose-500/20 rounded-md px-2.5 py-1.5">
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" /> Recommendations
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {simulationResult.recommendations.map((r, i) => (
                      <li key={i} className="bg-sky-500/5 border border-sky-500/20 rounded-md px-2.5 py-1.5">
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </>
        )}

        {tab === "coach" && (
          <div className="flex flex-col h-full gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Explanation level</span>
              <select
                value={learnerLevel}
                onChange={(e) => setLearnerLevel(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => askCoach(q, learnerLevel)}
                  className="text-[10px] text-left px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {coachMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.sender === "user"
                      ? "bg-emerald-600/20 border border-emerald-500/30 text-emerald-100 ml-6"
                      : "bg-slate-950 border border-slate-800 text-slate-200 mr-2"
                  }`}
                >
                  {msg.sender === "coach" && msg.source && msg.source !== "system" && (
                    <div className="text-[10px] uppercase tracking-wider text-sky-400 mb-1 font-semibold">
                      TACTIX Coach ({msg.source})
                    </div>
                  )}
                  {msg.text}
                </div>
              ))}
              {coachLoading && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 animate-pulse">
                  Analyzing formation metrics and coaching context...
                </div>
              )}
            </div>

            <form onSubmit={handleAsk} className="flex gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask TACTIX Coach..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={coachLoading}
                className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {tab === "compare" && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Save your current arrangement as <strong className="text-slate-200">Strategy A</strong>, modify players or switch formation, then compare both side by side.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={saveSnapshotA}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 border border-slate-700 cursor-pointer"
              >
                {snapshotA ? "Update Strategy A" : "Save Strategy A"}
              </button>
              <button
                onClick={compareWithSnapshotA}
                disabled={!snapshotA || comparisonLoading}
                className="px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                {comparisonLoading ? "Comparing..." : "Compare vs A"}
              </button>
            </div>

            {snapshotA && (
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300">
                Saved Strategy A: <strong className="text-emerald-300">{snapshotA.formation}</strong>
                {snapshotA.tactical_score !== null && ` (Score ${snapshotA.tactical_score})`}
              </div>
            )}

            {comparisonResult && (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-950 border border-sky-500/30">
                <div className="text-xs font-semibold text-sky-300">{comparisonResult.summary}</div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Strategy A ({comparisonResult.strategy_a.formation})</div>
                    <div className="text-xl font-bold text-slate-100">
                      {comparisonResult.strategy_a.tactical_score}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Strategy B ({comparisonResult.strategy_b.formation})</div>
                    <div className="text-xl font-bold text-emerald-400">
                      {comparisonResult.strategy_b.tactical_score}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  {[
                    ["defensive_coverage", "Defensive Coverage"],
                    ["attacking_structure", "Attacking Structure"],
                    ["passing_options", "Passing Options"],
                    ["team_compactness", "Compactness"],
                    ["transition_readiness", "Transition Readiness"],
                  ].map(([key, label]) => {
                    const delta = comparisonResult.metric_deltas?.[key] ?? 0;
                    return (
                      <div key={key} className="flex justify-between">
                        <span className="text-slate-400">{label}</span>
                        <span
                          className={`font-mono font-semibold ${
                            delta > 0 ? "text-emerald-400" : delta < 0 ? "text-rose-400" : "text-slate-300"
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
