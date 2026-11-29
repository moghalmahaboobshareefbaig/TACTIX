import React from "react";
import PlayerModel from "./PlayerModel";
import { useTactixStore } from "../../store/useTactixStore";

export default function PlayerManager() {
  const players = useTactixStore((s) => s.players);
  const selectedPlayerId = useTactixStore((s) => s.selectedPlayerId);
  const interactionMode = useTactixStore((s) => s.interactionMode);
  const selectPlayer = useTactixStore((s) => s.selectPlayer);
  const setIsDraggingPlayer = useTactixStore((s) => s.setIsDraggingPlayer);
  const isPlaying = useTactixStore((s) => s.isPlaying);
  const simulationResult = useTactixStore((s) => s.simulationResult);

  const frames = simulationResult?.playback_frames;
  const kickEvents = simulationResult?.kick_events;

  return (
    <group>
      {players.map((player) => (
        <PlayerModel
          key={player.id}
          player={player}
          frames={frames}
          kickEvents={kickEvents}
          isSelected={selectedPlayerId === player.id}
          isPlaying={isPlaying}
          onSelect={selectPlayer}
          onStartDrag={(pid) => {
            if (interactionMode === "move") {
              selectPlayer(pid);
              setIsDraggingPlayer(true);
            }
          }}
        />
      ))}
    </group>
  );
}
