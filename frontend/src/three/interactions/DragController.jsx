import React from "react";
import { PITCH_LENGTH, PITCH_WIDTH, threeDToPitch } from "../../data/fallbackFootballData";
import { useTactixStore } from "../../store/useTactixStore";

export default function DragController() {
  const isDraggingPlayer = useTactixStore((s) => s.isDraggingPlayer);
  const selectedPlayerId = useTactixStore((s) => s.selectedPlayerId);
  const interactionMode = useTactixStore((s) => s.interactionMode);
  const movePlayer = useTactixStore((s) => s.movePlayer);
  const setIsDraggingPlayer = useTactixStore((s) => s.setIsDraggingPlayer);
  const addCustomPath = useTactixStore((s) => s.addCustomPath);

  const handlePointerMove = (e) => {
    if (!isDraggingPlayer || !selectedPlayerId || interactionMode !== "move") return;
    e.stopPropagation();
    const { x, z } = threeDToPitch(e.point.x, e.point.z);
    movePlayer(selectedPlayerId, x, z);
  };

  const handlePointerUp = () => {
    if (isDraggingPlayer) {
      setIsDraggingPlayer(false);
      document.body.style.cursor = "auto";
    }
  };

  const handleClick = (e) => {
    if (interactionMode === "move" || !selectedPlayerId) return;
    e.stopPropagation();
    const target = threeDToPitch(e.point.x, e.point.z);
    addCustomPath(
      selectedPlayerId,
      interactionMode === "draw_pass" ? "pass" : "run",
      target
    );
  };

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.02, 0]}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleClick}
    >
      <planeGeometry args={[PITCH_LENGTH + 8, PITCH_WIDTH + 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}
