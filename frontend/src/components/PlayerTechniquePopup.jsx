import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import TechniquePoseViewer from "./TechniquePoseViewer";
import { footballApi } from "../services/api";

const ROLE_TECH_IDS = {
  GK: ["TECH_G04", "TECH_G02", "TECH_G03", "TECH_G07", "TECH_G09"],
  CB: ["TECH_E01", "TECH_F02", "TECH_E04", "TECH_E05", "TECH_B01"],
  FB: ["TECH_E03", "TECH_B08", "TECH_E02", "TECH_E07", "TECH_B10"],
  CDM: ["TECH_E04", "TECH_E10", "TECH_A08", "TECH_B07", "TECH_A01"],
  CAM: ["TECH_B03", "TECH_A01", "TECH_B04", "TECH_D03", "TECH_C11"],
  WING: ["TECH_C03", "TECH_B08", "TECH_C12", "TECH_D09", "TECH_C08"],
  ST: ["TECH_D01", "TECH_D02", "TECH_D04", "TECH_F01", "TECH_D08"],
};

const ACTION_TO_TECH_ID = {
  pass: "TECH_B01",
  through_ball: "TECH_B03",
  cross: "TECH_B08",
  shot: "TECH_D01",
  clearance: "TECH_B02",
  press_trap: "TECH_E09",
};

const FALLBACK_TECHS = {
  TECH_B01: { id: "TECH_B01", category_code: "B", name: "Short passing", pose: { contact_surface: "Inside arch of the boot" }, rig: { torsoLean: 0.15, torsoTwist: 0.22, headTilt: 0.2, lShoulder: 0.45, rShoulder: -0.5, lHip: 0.15, lKnee: 0.25, rHip: -0.55, rKnee: 0.35, ballX: 0.58, ballY: 0.22, ballZ: 0.08, arcType: "ground" } },
  TECH_B03: { id: "TECH_B03", category_code: "B", name: "Through balls", pose: { contact_surface: "Inside front edge of the boot" }, rig: { torsoLean: 0.16, torsoTwist: 0.25, headTilt: 0.12, lShoulder: 0.5, rShoulder: -0.45, lHip: 0.18, lKnee: 0.25, rHip: -0.62, rKnee: 0.3, ballX: 0.72, ballY: 0.22, ballZ: 0.1, arcType: "driven" } },
  TECH_D01: { id: "TECH_D01", category_code: "D", name: "Instep drive", pose: { contact_surface: "Locked instep shoelaces" }, rig: { torsoLean: 0.3, torsoTwist: 0.32, headTilt: 0.22, lShoulder: 0.85, rShoulder: -0.6, lHip: 0.22, lKnee: 0.32, rHip: 0.85, rKnee: 0.75, ballX: 0.62, ballY: 0.24, ballZ: 0.0, arcType: "driven" } },
  TECH_E01: { id: "TECH_E01", category_code: "E", name: "Standing tackle", pose: { contact_surface: "Firm inside arch / laces" }, rig: { torsoLean: 0.3, torsoTwist: 0.35, headTilt: 0.14, lShoulder: 0.45, rShoulder: -0.45, lElbow: 0.5, rElbow: 0.5, lHip: 0.3, lKnee: 0.6, rHip: -0.65, rKnee: 0.25, ballX: 0.65, ballY: 0.22, ballZ: 0.05, arcType: "ground" } },
  TECH_G04: { id: "TECH_G04", category_code: "G", name: "Diving saves", pose: { contact_surface: "Gloved palms" }, rig: { torsoLean: 0.15, torsoTwist: 0.2, headTilt: 0.1, lShoulder: 2.1, rShoulder: -2.1, lHip: -0.15, lKnee: 0.25, rHip: -0.2, rKnee: 0.2, bodyY: 0.25, bodyRoll: 1.25, ballX: 0.4, ballY: 1.15, ballZ: -1.25, arcType: "lateral" } },
};

function resolveRoleGroup(player) {
  const tr = (player?.tactical_role || "").toUpperCase();
  const r = (player?.role || "").toLowerCase();
  if (r === "goalkeeper" || tr === "GK") return "GK";
  if (["RB", "LB", "RWB", "LWB"].includes(tr)) return "FB";
  if (r === "defender" || ["CB", "RCB", "LCB", "CCB"].includes(tr)) return "CB";
  if (["CDM", "RDM", "LDM"].includes(tr)) return "CDM";
  if (["RW", "LW", "RM", "LM", "RAM", "LAM"].includes(tr)) return "WING";
  if (r === "forward" || ["ST", "CF", "RST", "LST", "SS"].includes(tr)) return "ST";
  return "CAM";
}

export default function PlayerTechniquePopup({ player, kickEvents = [], onClose }) {
  const [allTechs, setAllTechs] = useState([]);
  const [selectedTechId, setSelectedTechId] = useState(null);

  useEffect(() => {
    footballApi
      .getTechniques()
      .then((res) => setAllTechs(res.techniques || []))
      .catch(() => {});
  }, []);

  const roleGroup = resolveRoleGroup(player);
  const playerKick = kickEvents.find((ev) => ev.actor_id === player?.id);
  const kickTechId = playerKick ? ACTION_TO_TECH_ID[playerKick.action_type] : null;

  const relevantTechs = useMemo(() => {
    const ids = [...(ROLE_TECH_IDS[roleGroup] || ROLE_TECH_IDS.CAM)];
    if (kickTechId && !ids.includes(kickTechId)) {
      ids.unshift(kickTechId);
    }
    const list = ids
      .map((id) => allTechs.find((t) => t.id === id) || FALLBACK_TECHS[id])
      .filter(Boolean);
    return list.length ? list : [FALLBACK_TECHS.TECH_B01];
  }, [roleGroup, kickTechId, allTechs]);

  useEffect(() => {
    setSelectedTechId(kickTechId || relevantTechs[0]?.id || "TECH_B01");
  }, [player?.id, kickTechId, relevantTechs]);

  if (!player) return null;

  const activeTech = relevantTechs.find((t) => t.id === selectedTechId) || relevantTechs[0];
  const isAway = player.team === "away";

  return (
    <div className="absolute top-16 right-3 z-30 w-80 rounded-2xl overflow-hidden shadow-2xl border border-sky-500/45 bg-slate-950/95 backdrop-blur-md">
      {/* Clean Header Outside 3D Canvas */}
      <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/90">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
            <span className={isAway ? "text-rose-400" : "text-emerald-400"}>
              {player.team.toUpperCase()} · #{player.number} {player.tactical_role || player.role}
            </span>
            {playerKick && (
              <span className="px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                Active Kick
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-white mt-0.5">{activeTech?.name}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          title="Close technique popup"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Role-Relevant Technique Tabs */}
      <div className="px-2.5 py-1.5 border-b border-slate-800/80 flex flex-wrap gap-1 bg-slate-950">
        {relevantTechs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSelectedTechId(t.id)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-medium border cursor-pointer transition ${
              activeTech?.id === t.id
                ? "bg-sky-500/20 text-sky-300 border-sky-500/50"
                : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>

      {/* 3D Real-Kick Animation Demo (with badge hidden so player's head is completely clear) */}
      <div className="p-2">
        <TechniquePoseViewer
          technique={activeTech}
          teamSide={player.team}
          compact
          hideTopBadge
        />
        {activeTech?.pose?.contact_surface && (
          <div className="mt-2 px-2 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] text-slate-300 leading-snug">
            <strong className="text-sky-400">Contact:</strong> {activeTech.pose.contact_surface}
          </div>
        )}
      </div>
    </div>
  );
}
