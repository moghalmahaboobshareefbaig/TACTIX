import React from "react";
import { Camera, GitCompare, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { useTactixStore } from "../../store/useTactixStore";

const CAMERA_OPTIONS = [
  { id: "broadcast", label: "3D Broadcast" },
  { id: "followkick", label: "Follow Kick" },
  { id: "topdown", label: "Top-Down" },
  { id: "thirdperson", label: "Attacking View" },
  { id: "touchline", label: "Touchline" },
];

export default function BottomToolbar() {
  const activeScenarioId = useTactixStore((s) => s.activeScenarioId);
  const tacticalMode = useTactixStore((s) => s.tacticalMode);
  const cameraPreset = useTactixStore((s) => s.cameraPreset);
  const isPlaying = useTactixStore((s) => s.isPlaying);
  const playbackProgress = useTactixStore((s) => s.playbackProgress);
  const playbackSpeed = useTactixStore((s) => s.playbackSpeed);
  const holoMode = useTactixStore((s) => s.holoMode);
  const simulationLoading = useTactixStore((s) => s.simulationLoading);
  const snapshotA = useTactixStore((s) => s.snapshotA);

  const setTacticalMode = useTactixStore((s) => s.setTacticalMode);
  const setCameraPreset = useTactixStore((s) => s.setCameraPreset);
  const setIsPlaying = useTactixStore((s) => s.setIsPlaying);
  const setPlaybackProgress = useTactixStore((s) => s.setPlaybackProgress);
  const setPlaybackSpeed = useTactixStore((s) => s.setPlaybackSpeed);
  const toggleHoloMode = useTactixStore((s) => s.toggleHoloMode);
  const runSimulation = useTactixStore((s) => s.runSimulation);
  const loadScenario = useTactixStore((s) => s.loadScenario);
  const saveSnapshotA = useTactixStore((s) => s.saveSnapshotA);
  const compareWithSnapshotA = useTactixStore((s) => s.compareWithSnapshotA);

  const handlePlayToggle = async () => {
    if (!useTactixStore.getState().simulationResult) {
      await runSimulation(false);
    }
    if (playbackProgress >= 1) {
      setPlaybackProgress(0);
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="h-14 border-t border-slate-800 bg-slate-950/95 px-4 flex items-center justify-between gap-3 overflow-x-auto">
      <div className="flex items-center gap-2">
        <button
          onClick={() => runSimulation(true)}
          disabled={simulationLoading}
          className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-950/40 disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Zap className="w-3.5 h-3.5" />
          {simulationLoading ? "Simulating..." : "Run Simulation"}
        </button>

        <button
          onClick={handlePlayToggle}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 border border-slate-700 cursor-pointer whitespace-nowrap"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
          {isPlaying ? "Pause" : "Playback"}
        </button>

        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={playbackProgress}
          onChange={(e) => {
            setIsPlaying(false);
            setPlaybackProgress(parseFloat(e.target.value));
          }}
          className="w-24 accent-emerald-500 hidden sm:block"
          title="Simulation playback timeline"
        />

        <button
          onClick={() => setPlaybackSpeed(playbackSpeed === 1 ? 0.5 : playbackSpeed === 0.5 ? 1.5 : 1)}
          className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 font-mono text-[11px] border border-slate-800 cursor-pointer"
          title="Playback speed"
        >
          {playbackSpeed}x
        </button>

        <button
          onClick={() => loadScenario(activeScenarioId)}
          className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs flex items-center gap-1.5 border border-slate-800 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={tacticalMode}
          onChange={(e) => setTacticalMode(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
          title="Tactical simulation mode"
        >
          <option value="defensive">Mode: Defensive</option>
          <option value="attacking">Mode: Attacking</option>
          <option value="pressing">Mode: Pressing</option>
          <option value="transition">Mode: Transition</option>
          <option value="balanced">Mode: Balanced</option>
        </select>

        <div className="hidden xl:flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
          <Camera className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1" />
          {CAMERA_OPTIONS.map((cam) => (
            <button
              key={cam.id}
              onClick={() => setCameraPreset(cam.id)}
              className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                cameraPreset === cam.id
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <button
          onClick={toggleHoloMode}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
            holoMode
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
              : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
          }`}
          title="Toggle Holographic Blueprint vs Classic Grass Turf"
        >
          {holoMode ? "Holo 3D" : "Turf 3D"}
        </button>

        <button
          onClick={snapshotA ? compareWithSnapshotA : saveSnapshotA}
          className="px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <GitCompare className="w-3.5 h-3.5" />
          {snapshotA ? "Compare vs A" : "Save A"}
        </button>
      </div>
    </div>
  );
}
