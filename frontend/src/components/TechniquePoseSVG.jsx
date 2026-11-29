import React from "react";

export default function TechniquePoseSVG({ technique }) {
  const rig = technique?.rig || {};
  const isGK = technique?.category_code === "G";
  const kitColor = isGK ? "#f59e0b" : "#10b981";

  // Map 3D rig angles into a clear 2D biomechanical side-view stick/silhouette diagram
  const hipX = 140;
  const hipY = 145 - (rig.bodyY || 0) * 32;
  const lean = rig.torsoLean || 0;

  const shoulderX = hipX + Math.sin(lean) * 56;
  const shoulderY = hipY - Math.cos(lean) * 56;
  const headX = shoulderX + Math.sin(lean + (rig.headTilt || 0) * 0.5) * 20;
  const headY = shoulderY - Math.cos(lean + (rig.headTilt || 0) * 0.5) * 20;

  // Plant leg
  const lHipA = rig.lHip || 0.15;
  const lKneeA = lHipA + (rig.lKnee || 0.25);
  const lKneeX = hipX + Math.sin(lHipA) * 32;
  const lKneeY = hipY + Math.cos(lHipA) * 32;
  const lFootX = lKneeX - Math.sin(lKneeA - lHipA) * 30;
  const lFootY = lKneeY + Math.cos(lKneeA - lHipA) * 30;

  // Active striking/control leg
  const rHipA = rig.rHip || -0.5;
  const rKneeX = hipX + Math.sin(-rHipA) * 34;
  const rKneeY = hipY + Math.cos(-rHipA) * 34;
  const rFootX = rKneeX + Math.sin(-rHipA - (rig.rKnee || 0.35)) * 32;
  const rFootY = rKneeY + Math.cos(-rHipA - (rig.rKnee || 0.35)) * 32;

  // Active arm
  const rArmA = (rig.rShoulder || -0.5) * -0.7;
  const rElbowX = shoulderX + Math.sin(rArmA) * 26;
  const rElbowY = shoulderY + Math.cos(rArmA) * 26;
  const rHandX = rElbowX + Math.sin(rArmA + (rig.rElbow || 0.35)) * 24;
  const rHandY = rElbowY + Math.cos(rArmA + (rig.rElbow || 0.35)) * 24;

  const ballX = Math.max(40, Math.min(280, hipX + (rig.ballX || 0.6) * 65));
  const ballY = Math.max(25, Math.min(205, 205 - ((rig.ballY || 0.22) - 0.22) * 58));

  return (
    <div className="w-full h-72 rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col justify-between">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-slate-300">Biomechanical Pose Diagram</span>
        <span className="text-sky-400 font-mono">Contact: {technique?.pose?.contact_surface?.split(" ")[0]}</span>
      </div>
      <svg viewBox="0 0 320 220" className="w-full h-56">
        {/* Ground turf line */}
        <line x1="20" y1="208" x2="300" y2="208" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
        {/* Center of mass plumb line */}
        <line x1={hipX} y1={hipY} x2={hipX} y2="208" stroke="#334155" strokeDasharray="4 4" strokeWidth="1.5" />

        {/* Plant leg */}
        <line x1={hipX} y1={hipY} x2={lKneeX} y2={lKneeY} stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
        <line x1={lKneeX} y1={lKneeY} x2={lFootX} y2={lFootY} stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />

        {/* Active leg */}
        <line x1={hipX} y1={hipY} x2={rKneeX} y2={rKneeY} stroke={kitColor} strokeWidth="7" strokeLinecap="round" />
        <line x1={rKneeX} y1={rKneeY} x2={rFootX} y2={rFootY} stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />

        {/* Torso */}
        <line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={kitColor} strokeWidth="10" strokeLinecap="round" />

        {/* Active arm */}
        <line x1={shoulderX} y1={shoulderY} x2={rElbowX} y2={rElbowY} stroke="#cbd5e1" strokeWidth="4.5" strokeLinecap="round" />
        <line x1={rElbowX} y1={rElbowY} x2={rHandX} y2={rHandY} stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />

        {/* Head */}
        <circle cx={headX} cy={headY} r="12" fill="#f1c29b" stroke="#0f172a" strokeWidth="2" />

        {/* Ball & trajectory */}
        <circle cx={ballX} cy={ballY} r="9" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" />
        {rig.arcType !== "none" && (
          <path
            d={`M ${ballX} ${ballY} Q ${Math.min(300, ballX + 35)} ${Math.max(20, ballY - 25)} ${Math.min(305, ballX + 70)} ${ballY - 5}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
        )}
      </svg>
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>Dashed gray = Center of Mass</span>
        <span className="text-sky-400">Blue limb = Active striking / control surface</span>
      </div>
    </div>
  );
}
