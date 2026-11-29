import React, { useEffect, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { pitchTo3D } from "../../data/fallbackFootballData";
import { playbackClock } from "../../store/playbackClock";
import { useTactixStore } from "../../store/useTactixStore";

const CAMERA_PRESETS = {
  broadcast: { pos: [0, 52, 58], target: [0, 0, 0] },
  topdown: { pos: [0, 88, 0.01], target: [0, 0, 0] },
  thirdperson: { pos: [-68, 22, 0], target: [18, 0, 0] },
  touchline: { pos: [0, 18, 52], target: [0, 1, 0] },
  followkick: { pos: [0, 9.5, 18], target: [0, 0.8, 0] },
};

export default function CameraController() {
  const controlsRef = useRef();
  const { camera } = useThree();
  const cameraPreset = useTactixStore((s) => s.cameraPreset);
  const isDraggingPlayer = useTactixStore((s) => s.isDraggingPlayer);
  const interactionMode = useTactixStore((s) => s.interactionMode);
  const ball = useTactixStore((s) => s.ball);
  const simulationResult = useTactixStore((s) => s.simulationResult);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset] || CAMERA_PRESETS.broadcast;
    if (cameraPreset === "followkick") {
      const [bx, , bz] = pitchTo3D(ball.x, ball.z, 0.8);
      camera.position.set(bx - 10, 8.5, bz + 14);
      if (controlsRef.current) {
        controlsRef.current.target.set(bx, 0.9, bz);
        controlsRef.current.update();
      }
      return;
    }
    camera.position.set(...preset.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    }
  }, [cameraPreset, camera, ball.x, ball.z]);

  useFrame(() => {
    if (cameraPreset !== "followkick" || !controlsRef.current) return;
    const frames = simulationResult?.playback_frames;
    const prog = playbackClock.progress;
    let bx = ball.x;
    let bz = ball.z;
    if (frames?.length >= 2 && prog > 0) {
      const scaled = prog * (frames.length - 1);
      const idx = Math.min(frames.length - 2, Math.floor(scaled));
      const localT = scaled - idx;
      const b0 = frames[idx]?.ball;
      const b1 = frames[idx + 1]?.ball;
      if (b0 && b1) {
        bx = b0[0] + (b1[0] - b0[0]) * localT;
        bz = b0[1] + (b1[1] - b0[1]) * localT;
      }
    }
    const [wx, , wz] = pitchTo3D(bx, bz, 0);
    controlsRef.current.target.lerp({ x: wx, y: 0.9, z: wz }, 0.12);
    camera.position.lerp({ x: wx - 11, y: 8.5, z: wz + 15 }, 0.08);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingPlayer && interactionMode === "move"}
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={125}
      maxPolarAngle={Math.PI / 2 - 0.05}
    />
  );
}
