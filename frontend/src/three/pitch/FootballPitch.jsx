import React, { useMemo } from "react";
import * as THREE from "three";
import { Line } from "@react-three/drei";
import { PITCH_LENGTH, PITCH_WIDTH } from "../../data/fallbackFootballData";
import { useTactixStore } from "../../store/useTactixStore";

function createArcPoints(cx, cz, radius, startAngle, endAngle, segments = 32) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + ((endAngle - startAngle) * i) / segments;
    pts.push([cx + Math.cos(a) * radius, 0.04, cz + Math.sin(a) * radius]);
  }
  return pts;
}

function Goal({ xPos, flip = 1, holoMode = true }) {
  const goalWidth = 7.32;
  const goalHeight = 2.44;
  const goalDepth = 2.2;
  const halfW = goalWidth / 2;
  const frameColor = holoMode ? "#22d3ee" : "#f8fafc";
  const netColor = holoMode ? "#22d3ee" : "#e2e8f0";

  return (
    <group position={[xPos, 0, 0]}>
      {/* Posts & Crossbar */}
      <mesh position={[0, goalHeight / 2, -halfW]}>
        <cylinderGeometry args={[0.075, 0.075, goalHeight, 12]} />
        <meshStandardMaterial color={frameColor} emissive={holoMode ? "#06b6d4" : "#000000"} emissiveIntensity={holoMode ? 1.4 : 0} />
      </mesh>
      <mesh position={[0, goalHeight / 2, halfW]}>
        <cylinderGeometry args={[0.075, 0.075, goalHeight, 12]} />
        <meshStandardMaterial color={frameColor} emissive={holoMode ? "#06b6d4" : "#000000"} emissiveIntensity={holoMode ? 1.4 : 0} />
      </mesh>
      <mesh position={[0, goalHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.075, 0.075, goalWidth + 0.14, 12]} />
        <meshStandardMaterial color={frameColor} emissive={holoMode ? "#06b6d4" : "#000000"} emissiveIntensity={holoMode ? 1.4 : 0} />
      </mesh>

      {/* Back Frame */}
      <mesh position={[flip * goalDepth, goalHeight / 2, -halfW]}>
        <cylinderGeometry args={[0.045, 0.045, goalHeight, 8]} />
        <meshBasicMaterial color={frameColor} />
      </mesh>
      <mesh position={[flip * goalDepth, goalHeight / 2, halfW]}>
        <cylinderGeometry args={[0.045, 0.045, goalHeight, 8]} />
        <meshBasicMaterial color={frameColor} />
      </mesh>
      <mesh position={[flip * goalDepth, goalHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, goalWidth, 8]} />
        <meshBasicMaterial color={frameColor} />
      </mesh>

      {/* Holographic Grid Net Panels */}
      <mesh position={[flip * goalDepth, goalHeight / 2, 0]}>
        <boxGeometry args={[0.02, goalHeight, goalWidth]} />
        <meshBasicMaterial color={netColor} transparent opacity={holoMode ? 0.32 : 0.18} wireframe />
      </mesh>
      <mesh position={[(flip * goalDepth) / 2, goalHeight, 0]}>
        <boxGeometry args={[goalDepth, 0.02, goalWidth]} />
        <meshBasicMaterial color={netColor} transparent opacity={holoMode ? 0.32 : 0.18} wireframe />
      </mesh>
      <mesh position={[(flip * goalDepth) / 2, goalHeight / 2, -halfW]}>
        <boxGeometry args={[goalDepth, goalHeight, 0.02]} />
        <meshBasicMaterial color={netColor} transparent opacity={holoMode ? 0.32 : 0.18} wireframe />
      </mesh>
      <mesh position={[(flip * goalDepth) / 2, goalHeight / 2, halfW]}>
        <boxGeometry args={[goalDepth, goalHeight, 0.02]} />
        <meshBasicMaterial color={netColor} transparent opacity={holoMode ? 0.32 : 0.18} wireframe />
      </mesh>
    </group>
  );
}

export default function FootballPitch() {
  const holoMode = useTactixStore((s) => s.holoMode);
  const halfL = PITCH_LENGTH / 2; // 52.5
  const halfW = PITCH_WIDTH / 2; // 34.0

  const grassTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const stripes = 18;
    const stripeW = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#166534" : "#15803d";
      ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  const lineColor = holoMode ? "#22d3ee" : "#f8fafc";
  const lineWidth = holoMode ? 2.6 : 2.2;

  const gridLines = useMemo(() => {
    const lines = [];
    for (let x = -halfL + 10.5; x < halfL; x += 10.5) {
      lines.push([
        [x, 0.02, -halfW],
        [x, 0.02, halfW],
      ]);
    }
    for (let z = -halfW + 8.5; z < halfW; z += 8.5) {
      lines.push([
        [-halfL, 0.02, z],
        [halfL, 0.02, z],
      ]);
    }
    return lines;
  }, [halfL, halfW]);

  const outerBoundary = [
    [-halfL, 0.04, -halfW],
    [halfL, 0.04, -halfW],
    [halfL, 0.04, halfW],
    [-halfL, 0.04, halfW],
    [-halfL, 0.04, -halfW],
  ];

  const halfwayLine = [
    [0, 0.04, -halfW],
    [0, 0.04, halfW],
  ];

  const centerCircle = useMemo(() => createArcPoints(0, 0, 9.15, 0, Math.PI * 2, 56), []);

  const leftPenaltyBox = [
    [-halfL, 0.04, -20.16],
    [-halfL + 16.5, 0.04, -20.16],
    [-halfL + 16.5, 0.04, 20.16],
    [-halfL, 0.04, 20.16],
  ];

  const rightPenaltyBox = [
    [halfL, 0.04, -20.16],
    [halfL - 16.5, 0.04, -20.16],
    [halfL - 16.5, 0.04, 20.16],
    [halfL, 0.04, 20.16],
  ];

  const leftSixYard = [
    [-halfL, 0.04, -9.16],
    [-halfL + 5.5, 0.04, -9.16],
    [-halfL + 5.5, 0.04, 9.16],
    [-halfL, 0.04, 9.16],
  ];

  const rightSixYard = [
    [halfL, 0.04, -9.16],
    [halfL - 5.5, 0.04, -9.16],
    [halfL - 5.5, 0.04, 9.16],
    [halfL, 0.04, 9.16],
  ];

  const leftArc = useMemo(() => createArcPoints(-halfL + 11, 0, 9.15, -0.92, 0.92, 24), [halfL]);
  const rightArc = useMemo(
    () => createArcPoints(halfL - 11, 0, 9.15, Math.PI - 0.92, Math.PI + 0.92, 24),
    [halfL]
  );

  const corners = useMemo(
    () => [
      createArcPoints(-halfL, -halfW, 1.3, 0, Math.PI / 2, 12),
      createArcPoints(halfL, -halfW, 1.3, Math.PI / 2, Math.PI, 12),
      createArcPoints(halfL, halfW, 1.3, Math.PI, Math.PI * 1.5, 12),
      createArcPoints(-halfL, halfW, 1.3, Math.PI * 1.5, Math.PI * 2, 12),
    ],
    [halfL, halfW]
  );

  return (
    <group>
      {/* Outer Space/Stadium Base */}
      {!holoMode && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
          <planeGeometry args={[128, 88]} />
          <meshStandardMaterial color="#0f172a" roughness={0.95} />
        </mesh>
      )}

      {/* Main 105m x 68m Pitch Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[PITCH_LENGTH, PITCH_WIDTH]} />
        {holoMode ? (
          <meshStandardMaterial
            color="#041021"
            emissive="#03152a"
            emissiveIntensity={0.45}
            roughness={0.6}
            metalness={0.2}
          />
        ) : (
          <meshStandardMaterial map={grassTexture} roughness={0.85} metalness={0.02} />
        )}
      </mesh>

      {/* Holographic Tactical Sector Grid */}
      {holoMode &&
        gridLines.map((pts, idx) => (
          <Line
            key={`grid-${idx}`}
            points={pts}
            color="#0ea5e9"
            lineWidth={1}
            transparent
            opacity={0.16}
          />
        ))}

      {/* Corner Poles */}
      {[
        [-halfL, 1.1, -halfW],
        [halfL, 1.1, -halfW],
        [halfL, 1.1, halfW],
        [-halfL, 1.1, halfW],
      ].map((pos, idx) => (
        <mesh key={`flag-${idx}`} position={pos}>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
          <meshBasicMaterial color={lineColor} transparent opacity={0.65} />
        </mesh>
      ))}

      {/* Glowing FIFA Pitch Markings */}
      <Line points={outerBoundary} color={lineColor} lineWidth={lineWidth} />
      <Line points={halfwayLine} color={lineColor} lineWidth={lineWidth} />
      <Line points={centerCircle} color={lineColor} lineWidth={lineWidth} />
      <Line points={leftPenaltyBox} color={lineColor} lineWidth={lineWidth} />
      <Line points={rightPenaltyBox} color={lineColor} lineWidth={lineWidth} />
      <Line points={leftSixYard} color={lineColor} lineWidth={lineWidth} />
      <Line points={rightSixYard} color={lineColor} lineWidth={lineWidth} />
      <Line points={leftArc} color={lineColor} lineWidth={lineWidth} />
      <Line points={rightArc} color={lineColor} lineWidth={lineWidth} />
      {corners.map((pts, i) => (
        <Line key={i} points={pts} color={lineColor} lineWidth={lineWidth} />
      ))}

      {/* Center & Penalty spots */}
      {[
        [0, 0.04, 0],
        [-halfL + 11, 0.04, 0],
        [halfL - 11, 0.04, 0],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.28, 16]} />
          <meshBasicMaterial color={lineColor} />
        </mesh>
      ))}

      {/* Home goal (-X) & Away goal (+X) */}
      <Goal xPos={-halfL} flip={-1} holoMode={holoMode} />
      <Goal xPos={halfL} flip={1} holoMode={holoMode} />
    </group>
  );
}
