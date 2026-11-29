import React, { useMemo } from "react";
import { Line } from "@react-three/drei";
import { pitchTo3D } from "../../data/fallbackFootballData";
import { useTactixStore } from "../../store/useTactixStore";

function ArrowTip({ from, to, color, size = 0.42 }) {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const angle = Math.atan2(dx, dz);
  return (
    <mesh position={[to[0], to[1], to[2]]} rotation={[Math.PI / 2, 0, -angle]}>
      <coneGeometry args={[size, size * 2.2, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function buildArc(fromPos, toPos, loftHeight = 0.6, segments = 16) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const k = i / segments;
    const xm = fromPos[0] + (toPos[0] - fromPos[0]) * k;
    const zm = fromPos[1] + (toPos[1] - fromPos[1]) * k;
    const ym = 0.25 + 4 * k * (1 - k) * loftHeight;
    pts.push(pitchTo3D(xm, zm, ym));
  }
  return pts;
}

export default function PathRenderer() {
  const players = useTactixStore((s) => s.players);
  const customPaths = useTactixStore((s) => s.customPaths);
  const showPassingLanes = useTactixStore((s) => s.showPassingLanes);
  const showStrategyOverlay = useTactixStore((s) => s.showStrategyOverlay);
  const holoMode = useTactixStore((s) => s.holoMode);
  const playbackProgress = useTactixStore((s) => s.playbackProgress);
  const simulationResult = useTactixStore((s) => s.simulationResult);

  const engineLanes = showPassingLanes ? simulationResult?.passing_lanes || [] : [];
  const kickEvents = showStrategyOverlay ? simulationResult?.kick_events || [] : [];
  const trajectories = showStrategyOverlay ? simulationResult?.player_trajectories || [] : [];
  const moveSequence = showStrategyOverlay ? simulationResult?.move_sequence || [] : [];
  const strategyVisuals = showStrategyOverlay ? simulationResult?.strategy_visuals : null;
  const nextMove = showStrategyOverlay ? simulationResult?.next_move_prediction : null;

  // Holographic Tactical Network linking nearby Home players (like the geometric tactical mesh)
  const networkSegments = useMemo(() => {
    if (!holoMode) return [];
    const home = players.filter((p) => p.team === "home");
    const segs = [];
    for (let i = 0; i < home.length; i++) {
      const a = home[i];
      const neighbors = home
        .filter((b) => b.id !== a.id)
        .map((b) => ({ b, d: Math.hypot(a.x - b.x, a.z - b.z) }))
        .filter((item) => item.d <= 32)
        .sort((x, y) => x.d - y.d)
        .slice(0, 2);
      for (const n of neighbors) {
        if (a.id < n.b.id) {
          segs.push([pitchTo3D(a.x, a.z, 0.05), pitchTo3D(n.b.x, n.b.z, 0.05)]);
        }
      }
    }
    return segs;
  }, [players, holoMode]);

  const activeMove = useMemo(() => {
    if (!moveSequence.length) return null;
    return (
      moveSequence.find((m) => playbackProgress >= m.start_t && playbackProgress <= m.end_t + 0.04) ||
      moveSequence[0]
    );
  }, [moveSequence, playbackProgress]);

  const kickArcs = useMemo(
    () =>
      kickEvents.map((ev) => ({
        key: `kick-${ev.step}`,
        pts: buildArc(ev.from_pos, ev.to_pos, ev.loft_height || 0.7),
        color: ev.action_type === "shot" ? "#fbbf24" : ev.action_type === "clearance" ? "#a78bfa" : "#22d3ee",
      })),
    [kickEvents]
  );

  const nextMoveArc = useMemo(() => {
    if (!nextMove?.from_pos || !nextMove?.to_pos) return null;
    return buildArc(nextMove.from_pos, nextMove.to_pos, 0.9);
  }, [nextMove]);

  return (
    <group>
      {/* Holographic Formation Network Polygon */}
      {networkSegments.map((seg, idx) => (
        <Line
          key={`net-${idx}`}
          points={seg}
          color="#22d3ee"
          lineWidth={1.2}
          transparent
          opacity={0.22}
        />
      ))}

      {/* Every Player's Individual Move Trajectory Trail */}
      {trajectories.map((tr) => {
        if (!tr.points || tr.points.length < 2) return null;
        const pts3d = tr.points.map((pt) => pitchTo3D(pt[0], pt[1], 0.08));
        const isCurrentActor = activeMove?.actor_id === tr.player_id;
        const color = isCurrentActor ? "#fbbf24" : tr.team === "home" ? "#22d3ee" : "#fb7185";
        return (
          <group key={`traj-${tr.player_id}`}>
            <Line
              points={pts3d}
              color={color}
              lineWidth={isCurrentActor ? 3.0 : 1.5}
              dashed
              dashSize={0.9}
              gapSize={0.55}
              transparent
              opacity={isCurrentActor ? 0.95 : 0.42}
            />
            <ArrowTip
              from={pts3d[pts3d.length - 2]}
              to={pts3d[pts3d.length - 1]}
              color={color}
              size={isCurrentActor ? 0.38 : 0.24}
            />
          </group>
        );
      })}

      {/* Active Move Spotlight Rings (from -> to) */}
      {activeMove && (
        <group>
          <mesh position={pitchTo3D(activeMove.from_pos[0], activeMove.from_pos[1], 0.07)} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.3, 1.85, 28]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
          </mesh>
          <mesh position={pitchTo3D(activeMove.to_pos[0], activeMove.to_pos[1], 0.07)} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.1, 1.6, 28]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.8} />
          </mesh>
        </group>
      )}

      {/* Strategy Defensive & Midfield Line Bands */}
      {strategyVisuals && (
        <group>
          <Line
            points={[
              pitchTo3D(strategyVisuals.defensive_line_x, 3, 0.06),
              pitchTo3D(strategyVisuals.defensive_line_x, 65, 0.06),
            ]}
            color="#34d399"
            lineWidth={2}
            dashed
            dashSize={2}
            gapSize={1.5}
            transparent
            opacity={0.45}
          />
          <Line
            points={[
              pitchTo3D(strategyVisuals.midfield_line_x, 5, 0.06),
              pitchTo3D(strategyVisuals.midfield_line_x, 63, 0.06),
            ]}
            color="#38bdf8"
            lineWidth={1.6}
            dashed
            dashSize={1.8}
            gapSize={1.8}
            transparent
            opacity={0.35}
          />
          {strategyVisuals.press_target && (
            <mesh
              position={pitchTo3D(strategyVisuals.press_target[0], strategyVisuals.press_target[1], 0.05)}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[4.5, 5.2, 32]} />
              <meshBasicMaterial color="#f59e0b" transparent opacity={0.55} />
            </mesh>
          )}
        </group>
      )}

      {/* Engine-computed passing lanes */}
      {engineLanes.map((lane, idx) => {
        const start = pitchTo3D(lane.from_pos[0], lane.from_pos[1], 0.12);
        const end = pitchTo3D(lane.to_pos[0], lane.to_pos[1], 0.12);
        const color = lane.blocked ? "#f43f5e" : "#10b981";
        return (
          <Line
            key={`${lane.from_id}-${lane.to_id}-${idx}`}
            points={[start, end]}
            color={color}
            lineWidth={lane.blocked ? 1.2 : 1.8}
            dashed={lane.blocked}
            dashSize={1.2}
            gapSize={0.8}
            transparent
            opacity={lane.blocked ? 0.35 : 0.52}
          />
        );
      })}

      {/* Active Kick / Strategy Execution Trajectories */}
      {kickArcs.map((arc) => (
        <group key={arc.key}>
          <Line points={arc.pts} color={arc.color} lineWidth={3.2} />
          <ArrowTip
            from={arc.pts[arc.pts.length - 2]}
            to={arc.pts[arc.pts.length - 1]}
            color={arc.color}
            size={0.5}
          />
        </group>
      ))}

      {/* Strategy-Predicted Next Move Arc & Target Ring */}
      {nextMoveArc && (
        <group>
          <Line
            points={nextMoveArc}
            color="#c084fc"
            lineWidth={3.6}
            dashed
            dashSize={1.4}
            gapSize={0.65}
          />
          <ArrowTip
            from={nextMoveArc[nextMoveArc.length - 2]}
            to={nextMoveArc[nextMoveArc.length - 1]}
            color="#c084fc"
            size={0.58}
          />
          <mesh
            position={pitchTo3D(nextMove.to_pos[0], nextMove.to_pos[1], 0.06)}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[1.6, 2.2, 32]} />
            <meshBasicMaterial color="#c084fc" transparent opacity={0.75} />
          </mesh>
        </group>
      )}

      {/* User-drawn passing routes and running paths */}
      {customPaths.map((path) => {
        if (!path.points || path.points.length < 2) return null;
        const p0 = pitchTo3D(path.points[0][0], path.points[0][1], 0.22);
        const p1 = pitchTo3D(path.points[1][0], path.points[1][1], 0.22);
        const mid = [(p0[0] + p1[0]) / 2, path.path_type === "pass" ? 0.9 : 0.28, (p0[2] + p1[2]) / 2];
        const color = path.path_type === "pass" ? "#38bdf8" : "#fbbf24";
        return (
          <group key={path.id}>
            <Line
              points={[p0, mid, p1]}
              color={color}
              lineWidth={3}
              dashed={path.path_type === "run"}
              dashSize={1.1}
              gapSize={0.6}
            />
            <ArrowTip from={mid} to={p1} color={color} />
          </group>
        );
      })}
    </group>
  );
}
