import React from "react";
import { Compass, Sparkles, Video } from "lucide-react";
import SceneManager from "../three/core/SceneManager";
import PlayerTechniquePopup from "../components/PlayerTechniquePopup";
import LeftSimulatorSidebar from "../features/formations/LeftSimulatorSidebar";
import RightSimulatorSidebar from "../features/simulation/RightSimulatorSidebar";
import BottomToolbar from "../features/simulation/BottomToolbar";
import { useTactixStore } from "../store/useTactixStore";

export default function Simulator() {
  const activeFormationType = useTactixStore((s) => s.activeFormationType);
  const tacticalMode = useTactixStore((s) => s.tacticalMode);
  const interactionMode = useTactixStore((s) => s.interactionMode);
  const simulationResult = useTactixStore((s) => s.simulationResult);
  const selectedPlayerId = useTactixStore((s) => s.selectedPlayerId);
  const techniquePopupOpen = useTactixStore((s) => s.techniquePopupOpen);
  const setTechniquePopupOpen = useTactixStore((s) => s.setTechniquePopupOpen);
  const setIsPlaying = useTactixStore((s) => s.setIsPlaying);
  const setPlaybackProgress = useTactixStore((s) => s.setPlaybackProgress);
  const selectPlayer = useTactixStore((s) => s.selectPlayer);
  const players = useTactixStore((s) => s.players);
  const playbackProgress = useTactixStore((s) => s.playbackProgress);

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);
  const kickEvents = simulationResult?.kick_events || [];
  const moveSequence = simulationResult?.move_sequence || [];
  const activeMove =
    moveSequence.find((m) => playbackProgress >= m.start_t && playbackProgress <= m.end_t + 0.04) ||
    moveSequence[moveSequence.length - 1] ||
    null;
  const nextMove = simulationResult?.next_move_prediction;
  const strategy = simulationResult?.strategy_visuals;

  const handleJumpMove = (move) => {
    setIsPlaying(false);
    setPlaybackProgress(Math.min(0.98, (move.start_t + move.end_t) / 2));
    if (move.actor_id) {
      selectPlayer(move.actor_id, false);
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col bg-slate-950 overflow-hidden">
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSimulatorSidebar />

        {/* Center 3D Pitch */}
        <div className="flex-1 relative min-w-0">
          <SceneManager />

          {/* Top Floating HUD */}
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between pointer-events-none gap-2 z-20">
            <div className="px-3 py-2 rounded-xl bg-slate-950/85 backdrop-blur border border-cyan-500/25 text-xs space-y-0.5 pointer-events-auto">
              <div className="flex items-center gap-2">
                <span className="font-bold text-cyan-300">{activeFormationType}</span>
                <span className="text-slate-500">·</span>
                <span className="text-amber-300 capitalize font-semibold">{tacticalMode} Strategy</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">
                  {interactionMode === "move"
                    ? "Click any player for technique demo · Drag to move"
                    : interactionMode === "draw_pass"
                      ? `Click pitch for PASS from ${selectedPlayerId}`
                      : `Click pitch for RUN for ${selectedPlayerId}`}
                </span>
              </div>
              {selectedPlayer && (
                <div className="text-[11px] text-slate-400">
                  Selected:{" "}
                  <strong className="text-cyan-300">
                    #{selectedPlayer.number} {selectedPlayer.tactical_role}
                  </strong>{" "}
                  at ({selectedPlayer.x}m, {selectedPlayer.z}m)
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 pointer-events-auto">
              {selectedPlayer && (
                <button
                  onClick={() => setTechniquePopupOpen(!techniquePopupOpen)}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer backdrop-blur ${
                    techniquePopupOpen
                      ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200"
                      : "bg-slate-950/85 border-slate-800 text-slate-300 hover:border-cyan-500/40"
                  }`}
                  title="Show clicked player's relevant 3D technique"
                >
                  <Video className="w-3.5 h-3.5" />
                  Player Technique
                </button>
              )}

              {simulationResult && (
                <div className="px-3.5 py-2 rounded-xl bg-slate-950/85 backdrop-blur border border-cyan-500/40 text-right">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Tactical Score</div>
                  <div className="text-2xl font-black text-cyan-300 leading-none">
                    {simulationResult.tactical_score}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* On-Click Player Relevant Technique 3D Pop-Up */}
          {techniquePopupOpen && selectedPlayer && (
            <PlayerTechniquePopup
              player={selectedPlayer}
              kickEvents={kickEvents}
              onClose={() => setTechniquePopupOpen(false)}
            />
          )}

          {/* Bottom Interactive Move-by-Move Strip + Strategy & Predicted Next Move */}
          {simulationResult && (
            <div className="absolute bottom-3 left-3 right-3 z-20 space-y-2 pointer-events-none">
              {/* Interactive Each-and-Every-Move Stepper */}
              {moveSequence.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                  {moveSequence.map((m) => {
                    const isCurrent = activeMove?.step === m.step;
                    return (
                      <button
                        key={m.step}
                        onClick={() => handleJumpMove(m)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border backdrop-blur transition cursor-pointer ${
                          isCurrent
                            ? "bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-lg shadow-cyan-950/50"
                            : "bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                        }`}
                      >
                        <span className="text-amber-300 mr-1">M{m.step}</span>
                        {m.actor_label} ({m.move_type})
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-2.5">
                <div className="px-3 py-2 rounded-xl bg-slate-950/88 backdrop-blur border border-cyan-500/35 text-xs space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-cyan-300 font-bold">
                    <span className="flex items-center gap-1">
                      <Compass className="w-3 h-3" />
                      {strategy?.strategy_name || "Active Strategy"}
                    </span>
                    {activeMove && (
                      <span className="font-mono text-amber-300">
                        Move {activeMove.step}/{moveSequence.length} · {activeMove.move_type.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-200 leading-snug">
                    {activeMove ? activeMove.description : strategy?.strategy_summary}
                  </p>
                </div>

                {nextMove && (
                  <div className="px-3 py-2 rounded-xl bg-slate-950/88 backdrop-blur border border-purple-500/45 text-xs space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-purple-300 font-bold">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Predicted Next Move ({nextMove.strategy})
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-200 font-mono">
                        {nextMove.confidence}% conf
                      </span>
                    </div>
                    <p className="font-semibold text-white leading-snug">{nextMove.headline}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <RightSimulatorSidebar />
      </div>

      <BottomToolbar />
    </div>
  );
}
