import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { pitchTo3D } from "../../data/fallbackFootballData";
import { playbackClock } from "../../store/playbackClock";
import { useTactixStore } from "../../store/useTactixStore";

function interpolateBall(ball, frames, progress) {
  if (!frames || frames.length < 2 || progress <= 0) {
    return [ball.x, ball.z, 0.28, false];
  }
  const scaled = progress * (frames.length - 1);
  const idx = Math.min(frames.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const b0 = frames[idx]?.ball;
  const b1 = frames[idx + 1]?.ball;
  if (!b0 || !b1) return [ball.x, ball.z, 0.28, false];
  const x = b0[0] + (b1[0] - b0[0]) * localT;
  const z = b0[1] + (b1[1] - b0[1]) * localT;
  const y0 = b0[2] ?? 0.28;
  const y1 = b1[2] ?? 0.28;
  const y = y0 + (y1 - y0) * localT;
  const moving = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) > 0.08;
  return [x, z, y, moving];
}

export default function BallController() {
  const ball = useTactixStore((s) => s.ball);
  const isPlaying = useTactixStore((s) => s.isPlaying);
  const simulationResult = useTactixStore((s) => s.simulationResult);

  const rootRef = useRef();
  const sphereRef = useRef();
  const shadowRef = useRef();
  const kickWaveRef = useRef();

  const [initX, , initZ] = pitchTo3D(ball.x, ball.z, 0);

  useFrame((_, delta) => {
    const frames = simulationResult?.playback_frames;
    const kickEvents = simulationResult?.kick_events || [];
    const prog = playbackClock.progress;
    const usePlayback = isPlaying || prog > 0;

    const [bx, bz, by, moving] = usePlayback
      ? interpolateBall(ball, frames, prog)
      : [ball.x, ball.z, 0.28, false];

    const [x3d, , z3d] = pitchTo3D(bx, bz, 0);

    if (rootRef.current) {
      rootRef.current.position.set(x3d, 0, z3d);
    }
    if (sphereRef.current) {
      sphereRef.current.position.y = by;
      if (moving && isPlaying) {
        sphereRef.current.rotation.x += delta * 10;
        sphereRef.current.rotation.z -= delta * 7;
      }
    }
    if (shadowRef.current) {
      const s = Math.max(0.45, 1 - (by - 0.28) * 0.18);
      shadowRef.current.scale.set(s, s, 1);
    }
    if (kickWaveRef.current) {
      const activeKick = kickEvents.find(
        (ev) => usePlayback && prog >= ev.kick_t && prog <= ev.kick_t + 0.12
      );
      kickWaveRef.current.visible = Boolean(activeKick);
      if (activeKick) {
        const k = (prog - activeKick.kick_t) / 0.12;
        const scale = 0.8 + k * 2.4;
        kickWaveRef.current.scale.set(scale, scale, 1);
      }
    }
  });

  return (
    <group ref={rootRef} position={[initX, 0, initZ]}>
      <mesh ref={sphereRef} position={[0, 0.28, 0]} castShadow>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.32} metalness={0.05} />
      </mesh>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <circleGeometry args={[0.38, 16]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.48} />
      </mesh>
      <mesh ref={kickWaveRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.45, 0.72, 24]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}
