import React, { useMemo, useState } from "react";

function computePoseAnchors(technique) {
  const rig = technique?.rig || {};
  const id = technique?.id || "";
  const cat = technique?.category_code || "A";

  const px = id === "TECH_G04" || id === "TECH_G05" ? 520 : cat === "G" ? 360 : 290;
  const py = id === "TECH_E02" ? 400 : 360;

  const lean = Number(rig.torsoLean ?? 0.15);
  const bodyY = Number(rig.bodyY ?? 0) * 55;
  const lHip = Number(rig.lHip ?? 0.15);
  const lKnee = Number(rig.lKnee ?? 0.25);
  const rHip = Number(rig.rHip ?? -0.5);
  const rKnee = Number(rig.rKnee ?? 0.35);
  const rSh = Number(rig.rShoulder ?? -0.45);
  const headTilt = Number(rig.headTilt ?? 0.1);

  const hipX = px;
  const hipY = py - bodyY;
  const shX = hipX + Math.sin(lean) * 78;
  const shY = hipY - Math.cos(lean) * 78;
  const hdX = shX + Math.sin(lean + headTilt * 0.45) * 28;
  const hdY = shY - Math.cos(lean + headTilt * 0.45) * 28;

  const lkX = hipX + Math.sin(lHip) * 44;
  const lkY = hipY + Math.cos(lHip) * 44;
  const lfX = lkX - Math.sin(lKnee) * 42;
  const lfY = lkY + Math.cos(lKnee) * 42;

  const rkX = hipX + Math.sin(-rHip) * 46;
  const rkY = hipY + Math.cos(-rHip) * 46;
  const rfX = rkX + Math.sin(-rHip - rKnee) * 44;
  const rfY = rkY + Math.cos(-rHip - rKnee) * 44;

  const raX = shX + Math.sin(-rSh * 0.85) * 48;
  const raY = shY + Math.cos(-rSh * 0.85) * 48;

  const bx = Math.max(70, Math.min(720, px + Number(rig.ballX ?? 0.6) * 105));
  const by = Math.max(120, Math.min(465, 450 - Number(rig.ballY ?? 0.22) * 95));

  const torsoTarget =
    id === "TECH_A05"
      ? { x: (shX + hipX) / 2, y: (shY + hipY) / 2 }
      : { x: hdX, y: hdY };

  const contactTarget =
    cat === "F"
      ? { x: hdX, y: hdY }
      : cat === "G" && ["TECH_G02", "TECH_G03", "TECH_G04", "TECH_G05", "TECH_G08", "TECH_G09"].includes(id)
        ? { x: raX, y: raY }
        : id === "TECH_A05"
          ? { x: (shX + hipX) / 2, y: (shY + hipY) / 2 }
          : id === "TECH_A06"
            ? { x: (hipX + rkX) / 2, y: (hipY + rkY) / 2 }
            : { x: rfX, y: rfY };

  const followTarget =
    rig.arcType === "none"
      ? { x: bx, y: by }
      : { x: Math.min(710, Math.max(120, bx + (id === "TECH_B09" ? -85 : 90))), y: Math.max(130, by - 25) };

  return [
    {
      key: "torso",
      num: "1",
      title: "Torso & Head",
      color: "#34d399",
      box: { x: 18, y: 92, w: 222, side: "left" },
      anchor: { x: 240, y: 128 },
      target: torsoTarget,
    },
    {
      key: "arms",
      num: "2",
      title: "Arms & Balance",
      color: "#a78bfa",
      box: { x: 18, y: 235, w: 222, side: "left" },
      anchor: { x: 240, y: 271 },
      target: { x: raX, y: raY },
    },
    {
      key: "stance",
      num: "3",
      title: "Stance & Footwork",
      color: "#fbbf24",
      box: { x: 18, y: 405, w: 222, side: "left" },
      anchor: { x: 240, y: 441 },
      target: { x: lfX, y: lfY },
    },
    {
      key: "contact_surface",
      num: "4",
      title: "Contact Surface",
      color: "#38bdf8",
      box: { x: 556, y: 92, w: 226, side: "right" },
      anchor: { x: 556, y: 128 },
      target: contactTarget,
    },
    {
      key: "follow_through",
      num: "5",
      title: "Follow-Through",
      color: "#fb7185",
      box: { x: 556, y: 405, w: 226, side: "right" },
      anchor: { x: 556, y: 441 },
      target: followTarget,
    },
  ];
}

export default function TechniquePhotoPoseOverlay({ technique }) {
  const [activeKey, setActiveKey] = useState(null);
  const callouts = useMemo(() => computePoseAnchors(technique), [technique]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x800 = ((e.clientX - rect.left) / rect.width) * 800;
    const y600 = ((e.clientY - rect.top) / rect.height) * 600;
    let nearest = null;
    let bestDist = Infinity;
    for (const c of callouts) {
      const d = Math.hypot(x800 - c.target.x, y600 - c.target.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = c.key;
      }
    }
    if (bestDist < 140) {
      setActiveKey(nearest);
    }
  };

  return (
    <div
      className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-950 border border-slate-800 relative select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setActiveKey(null)}
    >
      <img
        src={technique.image}
        alt={technique.name}
        className="w-full h-full object-contain"
      />

      {/* Pointing Arrows SVG Layer aligned 1:1 with 800x600 scene */}
      <svg
        viewBox="0 0 800 600"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {callouts.map((c) => (
            <marker
              key={`arrow-${c.key}`}
              id={`arrow-${c.key}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={c.color} />
            </marker>
          ))}
        </defs>

        {callouts.map((c) => {
          const isActive = activeKey === null || activeKey === c.key;
          const midX = (c.anchor.x + c.target.x) / 2;
          const midY = c.anchor.y;
          return (
            <g key={c.key} opacity={isActive ? 1 : 0.25}>
              <path
                d={`M ${c.anchor.x} ${c.anchor.y} Q ${midX} ${midY} ${c.target.x} ${c.target.y}`}
                fill="none"
                stroke={c.color}
                strokeWidth={activeKey === c.key ? 3.5 : 2.2}
                strokeDasharray={activeKey === c.key ? "none" : "5 3"}
                markerEnd={`url(#arrow-${c.key})`}
              />
              <circle
                cx={c.target.x}
                cy={c.target.y}
                r={activeKey === c.key ? 10 : 6.5}
                fill={c.color}
                fillOpacity="0.25"
                stroke={c.color}
                strokeWidth="2"
              />
              <circle cx={c.target.x} cy={c.target.y} r="3" fill="#ffffff" />
            </g>
          );
        })}
      </svg>

      {/* 5 Annotated Body Pose & Biomechanics Breakdown Callout Cards */}
      {callouts.map((c) => {
        const isFocused = activeKey === c.key;
        const dimmed = activeKey !== null && !isFocused;
        return (
          <div
            key={c.key}
            onMouseEnter={() => setActiveKey(c.key)}
            style={{
              left: `${(c.box.x / 800) * 100}%`,
              top: `${(c.box.y / 600) * 100}%`,
              width: `${(c.box.w / 800) * 100}%`,
            }}
            className={`absolute rounded-lg px-2.5 py-1.5 backdrop-blur-md border transition-all duration-150 cursor-pointer ${
              isFocused
                ? "bg-slate-950/95 border-white shadow-lg z-20 scale-[1.03]"
                : dimmed
                  ? "bg-slate-950/70 border-slate-800/70 opacity-50 z-10"
                  : "bg-slate-950/88 border-slate-700/80 z-10"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span
                className="w-4 h-4 rounded-full text-[9px] font-black text-slate-950 flex items-center justify-center shrink-0"
                style={{ backgroundColor: c.color }}
              >
                {c.num}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-white truncate">
                {c.title}
              </span>
            </div>
            <p className="text-[9.5px] sm:text-[10.5px] text-slate-200 leading-snug mt-0.5 line-clamp-3">
              {technique.pose?.[c.key]}
            </p>
          </div>
        );
      })}
    </div>
  );
}
