import React from "react";
import { pitchTo3D } from "../../data/fallbackFootballData";
import { useTactixStore } from "../../store/useTactixStore";

const STATUS_COLOR = {
  covered: "#10b981",
  caution: "#f59e0b",
  exposed: "#ef4444",
};

export default function HeatmapRenderer() {
  const showHeatmap = useTactixStore((s) => s.showHeatmap);
  const simulationResult = useTactixStore((s) => s.simulationResult);

  if (!showHeatmap || !simulationResult?.heatmap_zones?.length) {
    return null;
  }

  return (
    <group>
      {simulationResult.heatmap_zones.map((zone) => {
        const [x3d, , z3d] = pitchTo3D(zone.x, zone.z, 0.025);
        const color = STATUS_COLOR[zone.status] || "#f59e0b";
        return (
          <mesh key={zone.label} position={[x3d, 0.025, z3d]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[Math.min(11, zone.radius * 0.65), 32]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={zone.status === "exposed" ? 0.28 : 0.16}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
