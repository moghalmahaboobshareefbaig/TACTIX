import React, { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { pitchTo3D } from "../../data/fallbackFootballData";
import { playbackClock } from "../../store/playbackClock";
import { useTactixStore } from "../../store/useTactixStore";

const FULL_ROLE_NAME = {
  GK: "GOALKEEPER",
  CB: "CENTER BACK",
  RCB: "CENTER BACK",
  LCB: "CENTER BACK",
  CCB: "CENTER BACK",
  RB: "RIGHT BACK",
  LB: "LEFT BACK",
  RWB: "RIGHT WING-BACK",
  LWB: "LEFT WING-BACK",
  CDM: "DEFENSIVE MIDFIELDER",
  RDM: "DEFENSIVE MIDFIELDER",
  LDM: "DEFENSIVE MIDFIELDER",
  CM: "CENTER MIDFIELDER",
  RCM: "CENTER MIDFIELDER",
  LCM: "CENTER MIDFIELDER",
  RM: "RIGHT MIDFIELDER",
  LM: "LEFT MIDFIELDER",
  CAM: "ATTACKING MIDFIELDER",
  RAM: "RIGHT WINGER",
  LAM: "LEFT WINGER",
  RW: "RIGHT WINGER",
  LW: "LEFT WINGER",
  ST: "FORWARD",
  RST: "FORWARD",
  LST: "FORWARD",
  SS: "SHADOW STRIKER",
};

function samplePlayerFrame(playerId, fallbackX, fallbackZ, frames, progress) {
  if (!frames || frames.length < 2 || progress <= 0) {
    return [fallbackX, fallbackZ, 0, 0];
  }
  const scaled = progress * (frames.length - 1);
  const idx = Math.min(frames.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const p0 = frames[idx]?.players?.[playerId];
  const p1 = frames[idx + 1]?.players?.[playerId];
  if (!p0 || !p1) return [fallbackX, fallbackZ, 0, 0];
  const x = p0[0] + (p1[0] - p0[0]) * localT;
  const z = p0[1] + (p1[1] - p0[1]) * localT;
  return [x, z, p1[0] - p0[0], p1[1] - p0[1]];
}

export default function PlayerModel({
  player,
  frames,
  kickEvents,
  isSelected,
  isPlaying,
  onSelect,
  onStartDrag,
}) {
  const holoMode = useTactixStore((s) => s.holoMode);
  const rootRef = useRef();
  const bodyRef = useRef();
  const torsoRef = useRef();
  const leftHipRef = useRef();
  const leftKneeRef = useRef();
  const rightHipRef = useRef();
  const rightKneeRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const kickRingRef = useRef();
  const [kickingNow, setKickingNow] = useState(false);

  const [initX, , initZ] = pitchTo3D(player.x, player.z, 0);

  const isHome = player.team === "home";
  const isGK = player.role === "goalkeeper";

  const holoColor = isGK
    ? isHome
      ? "#fbbf24"
      : "#c084fc"
    : isHome
      ? "#22d3ee"
      : "#fb7185";
  const jerseyColor = holoMode
    ? holoColor
    : isGK
      ? isHome
        ? "#f59e0b"
        : "#a855f7"
      : isHome
        ? "#10b981"
        : "#ef4444";
  const shortsColor = holoMode ? holoColor : isHome ? "#064e3b" : "#7f1d1d";

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const prog = playbackClock.progress;
    const usePlayback = isPlaying || prog > 0;

    let vx = 0;
    let vz = 0;
    if (rootRef.current) {
      if (usePlayback && frames?.length >= 2) {
        const [px, pz, dx, dz] = samplePlayerFrame(player.id, player.x, player.z, frames, prog);
        const [wx, , wz] = pitchTo3D(px, pz, 0);
        rootRef.current.position.set(wx, 0, wz);
        vx = dx;
        vz = dz;
      } else {
        const [wx, , wz] = pitchTo3D(player.x, player.z, 0);
        rootRef.current.position.set(wx, 0, wz);
      }
    }

    let activeKick = null;
    if (usePlayback && kickEvents?.length) {
      for (const ev of kickEvents) {
        if (ev.actor_id === player.id && prog >= ev.kick_t - 0.14 && prog <= ev.kick_t + 0.16) {
          activeKick = ev;
          break;
        }
      }
    }
    const isKickingBool = Boolean(activeKick);
    if (isKickingBool !== kickingNow) {
      setKickingNow(isKickingBool);
    }

    if (bodyRef.current) {
      if (activeKick) {
        const dx = activeKick.to_pos[0] - activeKick.from_pos[0];
        const dz = activeKick.to_pos[1] - activeKick.from_pos[1];
        bodyRef.current.rotation.y = Math.atan2(dx, dz);
      } else if (Math.hypot(vx, vz) > 0.04) {
        bodyRef.current.rotation.y = Math.atan2(vx, vz);
      } else {
        bodyRef.current.rotation.y = isHome ? Math.PI / 2 : -Math.PI / 2;
      }

      if (isSelected && !isPlaying) {
        bodyRef.current.position.y = Math.sin(t * 4) * 0.06;
      } else {
        bodyRef.current.position.y = 0;
      }
    }

    if (
      torsoRef.current &&
      leftHipRef.current &&
      leftKneeRef.current &&
      rightHipRef.current &&
      rightKneeRef.current &&
      leftArmRef.current &&
      rightArmRef.current
    ) {
      if (activeKick) {
        const kPhase = Math.max(0, Math.min(1, (prog - (activeKick.kick_t - 0.14)) / 0.30));
        const hipAngle =
          kPhase < 0.42
            ? 0.85 * (kPhase / 0.42)
            : 0.85 - 1.8 * Math.min(1, (kPhase - 0.42) / 0.36);
        const kneeAngle =
          kPhase < 0.42
            ? 1.15 * (kPhase / 0.42)
            : 1.15 * (1 - Math.min(1, (kPhase - 0.42) / 0.32));

        rightHipRef.current.rotation.x = hipAngle;
        rightKneeRef.current.rotation.x = kneeAngle;
        leftHipRef.current.rotation.x = -0.22;
        leftKneeRef.current.rotation.x = 0.3;
        torsoRef.current.rotation.x = kPhase < 0.42 ? -0.1 : 0.22;
        leftArmRef.current.rotation.x = -0.75;
        rightArmRef.current.rotation.x = 0.55;
      } else if (isPlaying) {
        const strideAmp = Math.min(0.65, 0.25 + Math.hypot(vx, vz) * 0.6);
        const phase = t * 9.5 + player.number;
        leftHipRef.current.rotation.x = Math.sin(phase) * strideAmp;
        rightHipRef.current.rotation.x = -Math.sin(phase) * strideAmp;
        leftKneeRef.current.rotation.x = Math.max(0, -Math.sin(phase) * 0.55);
        rightKneeRef.current.rotation.x = Math.max(0, Math.sin(phase) * 0.55);
        torsoRef.current.rotation.x = 0.12;
        leftArmRef.current.rotation.x = -Math.sin(phase) * strideAmp * 0.7;
        rightArmRef.current.rotation.x = Math.sin(phase) * strideAmp * 0.7;
      } else {
        leftHipRef.current.rotation.x = 0;
        rightHipRef.current.rotation.x = 0;
        leftKneeRef.current.rotation.x = 0;
        rightKneeRef.current.rotation.x = 0;
        torsoRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = 0;
        rightArmRef.current.rotation.x = 0;
      }
    }

    if (kickRingRef.current) {
      kickRingRef.current.visible = isKickingBool;
      if (isKickingBool) {
        const pulse = 1 + Math.abs(Math.sin(t * 14)) * 0.55;
        kickRingRef.current.scale.set(pulse, pulse, 1);
      }
    }
  });

  const holoMatProps = holoMode
    ? {
        color: holoColor,
        emissive: holoColor,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.48,
        wireframe: true,
      }
    : { color: jerseyColor, roughness: 0.45, metalness: 0.08 };

  const skinOrHoloProps = holoMode
    ? {
        color: holoColor,
        emissive: holoColor,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.62,
        wireframe: true,
      }
    : { color: "#e2c7a8", roughness: 0.7 };

  const fullRole =
    FULL_ROLE_NAME[(player.tactical_role || "").toUpperCase()] ||
    (player.role || "PLAYER").toUpperCase();

  return (
    <group
      ref={rootRef}
      position={[initX, 0, initZ]}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(player.id);
        onStartDrag(player.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "grab";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Holographic Ground Pad & Selection Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[isSelected ? 1.1 : 0.75, isSelected ? 1.55 : 0.98, 28]} />
        <meshBasicMaterial
          color={isSelected ? "#ffffff" : holoColor}
          transparent
          opacity={isSelected ? 0.95 : 0.6}
        />
      </mesh>
      {holoMode && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[1.15, 24]} />
          <meshBasicMaterial color={holoColor} transparent opacity={0.14} />
        </mesh>
      )}

      {/* Active Kick Ring */}
      <mesh ref={kickRingRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[1.45, 2.05, 28]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.95} />
      </mesh>

      {/* Articulated 3D Hologram / Solid Footballer */}
      <group ref={bodyRef} scale={holoMode ? 1.18 : 1.0}>
        {/* Pelvis / Shorts */}
        <mesh position={[0, 0.92, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.27, 0.28, 10]} />
          <meshStandardMaterial
            {...(holoMode
              ? { color: shortsColor, emissive: shortsColor, emissiveIntensity: 0.75, transparent: true, opacity: 0.52 }
              : { color: shortsColor, roughness: 0.65 })}
          />
        </mesh>

        {/* Left Leg */}
        <group ref={leftHipRef} position={[-0.14, 0.86, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.085, 0.4, 8]} />
            <meshStandardMaterial {...holoMatProps} />
          </mesh>
          <group ref={leftKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.065, 0.4, 8]} />
              <meshStandardMaterial {...skinOrHoloProps} />
            </mesh>
            <mesh position={[0, -0.42, 0.05]} castShadow>
              <boxGeometry args={[0.12, 0.09, 0.24]} />
              <meshStandardMaterial {...holoMatProps} />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightHipRef} position={[0.14, 0.86, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.085, 0.4, 8]} />
            <meshStandardMaterial {...holoMatProps} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.4, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.065, 0.4, 8]} />
              <meshStandardMaterial {...skinOrHoloProps} />
            </mesh>
            <mesh position={[0, -0.42, 0.05]} castShadow>
              <boxGeometry args={[0.12, 0.09, 0.24]} />
              <meshStandardMaterial
                color={kickingNow ? "#ffffff" : holoColor}
                emissive={kickingNow ? "#38bdf8" : holoColor}
                emissiveIntensity={kickingNow ? 1.5 : 0.8}
              />
            </mesh>
          </group>
        </group>

        {/* Upper Torso + Inner Translucent Holo Core */}
        <group ref={torsoRef} position={[0, 1.05, 0]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.31, 0.24, 0.72, 10]} />
            <meshStandardMaterial {...holoMatProps} />
          </mesh>
          {holoMode && (
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.28, 0.21, 0.68, 10]} />
              <meshBasicMaterial color={holoColor} transparent opacity={0.22} />
            </mesh>
          )}

          <mesh ref={leftArmRef} position={[-0.4, 0.56, 0]} rotation={[0, 0, 0.16]} castShadow>
            <cylinderGeometry args={[0.08, 0.065, 0.58, 8]} />
            <meshStandardMaterial {...holoMatProps} />
          </mesh>
          <mesh ref={rightArmRef} position={[0.4, 0.56, 0]} rotation={[0, 0, -0.16]} castShadow>
            <cylinderGeometry args={[0.08, 0.065, 0.58, 8]} />
            <meshStandardMaterial {...holoMatProps} />
          </mesh>

          <mesh position={[0, 0.92, 0]} castShadow>
            <sphereGeometry args={[0.22, 12, 12]} />
            <meshStandardMaterial
              {...(holoMode
                ? { color: holoColor, emissive: holoColor, emissiveIntensity: 1.0, transparent: true, opacity: 0.75, wireframe: true }
                : { color: "#f1c29b", roughness: 0.65 })}
            />
          </mesh>
        </group>
      </group>

      {/* Holographic Floating Role Label */}
      <Html position={[0, 3.05, 0]} center distanceFactor={46} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <div
          className={`px-2 py-0.5 rounded text-[9.5px] font-bold tracking-wider whitespace-nowrap shadow-md border ${
            kickingNow
              ? "bg-cyan-400 text-slate-950 border-white animate-pulse"
              : isSelected
                ? "bg-sky-500 text-slate-950 border-white"
                : holoMode
                  ? isHome
                    ? "bg-slate-950/75 text-cyan-300 border-cyan-400/50"
                    : "bg-slate-950/75 text-rose-300 border-rose-400/45"
                  : isHome
                    ? "bg-slate-900/90 text-emerald-300 border-emerald-500/50"
                    : "bg-slate-900/90 text-rose-300 border-rose-500/50"
          }`}
        >
          {kickingNow
            ? `KICK · #${player.number}`
            : holoMode
              ? isHome
                ? `${fullRole} #${player.number}`
                : `AWAY #${player.number}`
              : `#${player.number} ${player.tactical_role || ""}`}
        </div>
      </Html>
    </group>
  );
}
