import React, { useState } from "react";
import { Layers, Move, Route, Save, Send, ShieldAlert, Sparkles, Trash2 } from "lucide-react";
import { useTactixStore } from "../../store/useTactixStore";

const ROLES = [
  { value: "goalkeeper", label: "Goalkeeper" },
  { value: "defender", label: "Defender" },
  { value: "midfielder", label: "Midfielder" },
  { value: "forward", label: "Forward" },
];

export default function LeftSimulatorSidebar() {
  const formations = useTactixStore((s) => s.formations);
  const scenarios = useTactixStore((s) => s.scenarios);
  const activeScenarioId = useTactixStore((s) => s.activeScenarioId);
  const activeFormationType = useTactixStore((s) => s.activeFormationType);
  const players = useTactixStore((s) => s.players);
  const selectedPlayerId = useTactixStore((s) => s.selectedPlayerId);
  const activeTeamTab = useTactixStore((s) => s.activeTeamTab);
  const interactionMode = useTactixStore((s) => s.interactionMode);
  const showPassingLanes = useTactixStore((s) => s.showPassingLanes);
  const showHeatmap = useTactixStore((s) => s.showHeatmap);
  const showStrategyOverlay = useTactixStore((s) => s.showStrategyOverlay);

  const loadFormation = useTactixStore((s) => s.loadFormation);
  const loadScenario = useTactixStore((s) => s.loadScenario);
  const selectPlayer = useTactixStore((s) => s.selectPlayer);
  const setActiveTeamTab = useTactixStore((s) => s.setActiveTeamTab);
  const setInteractionMode = useTactixStore((s) => s.setInteractionMode);
  const updatePlayerRole = useTactixStore((s) => s.updatePlayerRole);
  const togglePassingLanes = useTactixStore((s) => s.togglePassingLanes);
  const toggleHeatmap = useTactixStore((s) => s.toggleHeatmap);
  const toggleStrategyOverlay = useTactixStore((s) => s.toggleStrategyOverlay);
  const clearCustomPaths = useTactixStore((s) => s.clearCustomPaths);
  const saveCustomFormation = useTactixStore((s) => s.saveCustomFormation);

  const [customName, setCustomName] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const teamPlayers = players.filter((p) => p.team === activeTeamTab);
  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);
  const currentScenario = scenarios.find((s) => s.id === activeScenarioId);

  const handleSaveCustom = async (e) => {
    e.preventDefault();
    if (!customName.trim()) return;
    try {
      await saveCustomFormation(customName.trim());
      setCustomName("");
      setSaveMessage("Saved!");
      setTimeout(() => setSaveMessage(""), 2500);
    } catch {
      setSaveMessage("Backend offline");
    }
  };

  return (
    <aside className="w-72 lg:w-80 border-r border-slate-800 bg-slate-900/70 flex flex-col h-full overflow-y-auto">
      {/* Scenario Selector */}
      <div className="p-3.5 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            Match Scenario
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
            {currentScenario?.difficulty || "Intermediate"}
          </span>
        </div>
        <select
          value={activeScenarioId}
          onChange={(e) => loadScenario(e.target.value)}
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
        >
          {scenarios.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.title}
            </option>
          ))}
        </select>
        {currentScenario?.objective && (
          <p className="text-[11px] text-slate-400 leading-relaxed">{currentScenario.objective}</p>
        )}
      </div>

      {/* Formation Builder */}
      <div className="p-3.5 border-b border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            Formation Builder
          </span>
          <span className="text-[11px] font-mono text-emerald-400">{activeFormationType}</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {formations.slice(0, 6).map((f) => (
            <button
              key={f.id}
              onClick={() => loadFormation(f.formation_type)}
              className={`px-2 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${activeFormationType === f.formation_type
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600"
                }`}
            >
              {f.formation_type}
            </button>
          ))}
        </div>

        {formations.length > 6 && (
          <select
            onChange={(e) => e.target.value && loadFormation(e.target.value)}
            defaultValue=""
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
          >
            <option value="">Load saved custom formation...</option>
            {formations.slice(6).map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.formation_type})
              </option>
            ))}
          </select>
        )}

        <form onSubmit={handleSaveCustom} className="flex gap-1.5 pt-1">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Custom formation name..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-md px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3 h-3" />
            {saveMessage || "Save"}
          </button>
        </form>
      </div>

      {/* Pitch Interaction & Overlays */}
      <div className="p-3.5 border-b border-slate-800 space-y-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          Pitch Tools
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => setInteractionMode("move")}
            className={`px-2 py-1.5 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 border cursor-pointer ${interactionMode === "move"
                ? "bg-sky-500/20 text-sky-300 border-sky-500/50"
                : "bg-slate-950 text-slate-400 border-slate-800"
              }`}
          >
            <Move className="w-3 h-3" /> Drag
          </button>
          <button
            onClick={() => setInteractionMode("draw_pass")}
            className={`px-2 py-1.5 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 border cursor-pointer ${interactionMode === "draw_pass"
                ? "bg-sky-500/20 text-sky-300 border-sky-500/50"
                : "bg-slate-950 text-slate-400 border-slate-800"
              }`}
          >
            <Send className="w-3 h-3" /> Pass
          </button>
          <button
            onClick={() => setInteractionMode("draw_run")}
            className={`px-2 py-1.5 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 border cursor-pointer ${interactionMode === "draw_run"
                ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                : "bg-slate-950 text-slate-400 border-slate-800"
              }`}
          >
            <Route className="w-3 h-3" /> Run
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showStrategyOverlay}
              onChange={toggleStrategyOverlay}
              className="accent-purple-500"
            />
            Strategy & Next Move
          </label>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showPassingLanes}
              onChange={togglePassingLanes}
              className="accent-emerald-500"
            />
            Lanes
          </label>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showHeatmap}
              onChange={toggleHeatmap}
              className="accent-emerald-500"
            />
            Zones
          </label>
          <button
            onClick={clearCustomPaths}
            className="text-slate-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
            title="Clear drawn paths"
          >
            <Trash2 className="w-3 h-3" /> Clear
          </button>
        </div>
      </div>

      {/* Selected Player Editor & Squad List */}
      <div className="p-3.5 flex-1 flex flex-col gap-2.5 min-h-0">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Squad ({teamPlayers.length})
          </span>
          <div className="flex rounded-md overflow-hidden border border-slate-700 text-[11px]">
            <button
              onClick={() => setActiveTeamTab("home")}
              className={`px-2.5 py-0.5 cursor-pointer ${activeTeamTab === "home" ? "bg-emerald-600 text-white" : "bg-slate-950 text-slate-400"
                }`}
            >
              Home
            </button>
            <button
              onClick={() => setActiveTeamTab("away")}
              className={`px-2.5 py-0.5 cursor-pointer ${activeTeamTab === "away" ? "bg-rose-600 text-white" : "bg-slate-950 text-slate-400"
                }`}
            >
              Away
            </button>
          </div>
        </div>

        {selectedPlayer && (
          <div className="p-2.5 rounded-lg bg-slate-950 border border-sky-500/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-300">
                {selectedPlayer.id} · #{selectedPlayer.number} ({selectedPlayer.team.toUpperCase()})
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {selectedPlayer.x}m, {selectedPlayer.z}m
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={selectedPlayer.role}
                onChange={(e) => updatePlayerRole(selectedPlayer.id, e.target.value, selectedPlayer.tactical_role)}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                maxLength={6}
                value={selectedPlayer.tactical_role || ""}
                onChange={(e) =>
                  updatePlayerRole(selectedPlayer.id, selectedPlayer.role, e.target.value.toUpperCase())
                }
                placeholder="Role tag (e.g. CDM)"
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 uppercase"
              />
            </div>
          </div>
        )}

        <div className="space-y-1 overflow-y-auto pr-1 flex-1">
          {teamPlayers.map((pl) => (
            <button
              key={pl.id}
              onClick={() => selectPlayer(pl.id)}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs border transition cursor-pointer ${selectedPlayerId === pl.id
                  ? "bg-sky-500/15 border-sky-500/50 text-sky-200"
                  : "bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700"
                }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${pl.team === "home" ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                    }`}
                >
                  {pl.number}
                </span>
                {pl.tactical_role || pl.role}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {pl.x.toFixed(0)}m, {pl.z.toFixed(0)}m
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
