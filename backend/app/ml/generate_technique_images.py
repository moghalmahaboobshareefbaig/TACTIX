"""Generate 74 unique, technique-specific coaching SVG illustrations (800x600) in frontend/public/images/techniques/."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any, Dict, List

from app.models.techniques_data import ALL_TECHNIQUES

ROOT_DIR = Path(__file__).resolve().parents[3]
OUT_DIR = ROOT_DIR / "frontend" / "public" / "images" / "techniques"


def _draw_player_figure(
    cx: float,
    cy: float,
    rig: Dict[str, Any],
    kit_color: str = "#10b981",
    shorts_color: str = "#064e3b",
    scale: float = 1.0,
    flip_x: bool = False,
    gloves: bool = False,
) -> str:
    """Render an athletic shaded footballer SVG group from articulated rig angles."""
    lean = float(rig.get("torsoLean", 0.15))
    body_y = float(rig.get("bodyY", 0.0)) * 55.0
    l_hip = float(rig.get("lHip", 0.15))
    l_knee = float(rig.get("lKnee", 0.25))
    r_hip = float(rig.get("rHip", -0.5))
    r_knee = float(rig.get("rKnee", 0.35))
    l_sh = float(rig.get("lShoulder", 0.45))
    r_sh = float(rig.get("rShoulder", -0.45))
    head_tilt = float(rig.get("headTilt", 0.1))

    hip_x, hip_y = 0.0, -body_y
    sh_x = hip_x + math.sin(lean) * 78.0
    sh_y = hip_y - math.cos(lean) * 78.0
    hd_x = sh_x + math.sin(lean + head_tilt * 0.45) * 28.0
    hd_y = sh_y - math.cos(lean + head_tilt * 0.45) * 28.0

    # Plant / support leg
    lk_x = hip_x + math.sin(l_hip) * 44.0
    lk_y = hip_y + math.cos(l_hip) * 44.0
    lf_x = lk_x - math.sin(l_knee) * 42.0
    lf_y = lk_y + math.cos(l_knee) * 42.0

    # Active leg
    rk_x = hip_x + math.sin(-r_hip) * 46.0
    rk_y = hip_y + math.cos(-r_hip) * 46.0
    rf_x = rk_x + math.sin(-r_hip - r_knee) * 44.0
    rf_y = rk_y + math.cos(-r_hip - r_knee) * 44.0

    # Arms
    la_x = sh_x - math.sin(l_sh * 0.85) * 46.0
    la_y = sh_y + math.cos(l_sh * 0.85) * 46.0
    ra_x = sh_x + math.sin(-r_sh * 0.85) * 48.0
    ra_y = sh_y + math.cos(-r_sh * 0.85) * 48.0

    hand_color = "#fde68a" if gloves else "#f1c29b"
    hand_r = 7.5 if gloves else 5.5
    sx = -scale if flip_x else scale

    return f"""
    <g transform="translate({cx:.1f},{cy:.1f}) scale({sx:.2f},{scale:.2f})">
      <ellipse cx="0" cy="96" rx="48" ry="12" fill="#020617" opacity="0.45"/>
      <!-- Back Arm -->
      <line x1="{sh_x:.1f}" y1="{sh_y:.1f}" x2="{la_x:.1f}" y2="{la_y:.1f}" stroke="{kit_color}" stroke-width="11" stroke-linecap="round" opacity="0.82"/>
      <circle cx="{la_x:.1f}" cy="{la_y:.1f}" r="{hand_r}" fill="{hand_color}"/>
      <!-- Support Leg -->
      <line x1="{hip_x:.1f}" y1="{hip_y:.1f}" x2="{lk_x:.1f}" y2="{lk_y:.1f}" stroke="{shorts_color}" stroke-width="16" stroke-linecap="round"/>
      <line x1="{lk_x:.1f}" y1="{lk_y:.1f}" x2="{lf_x:.1f}" y2="{lf_y:.1f}" stroke="#e2e8f0" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="{lf_x + 7:.1f}" cy="{lf_y + 3:.1f}" rx="12" ry="6" fill="#0f172a"/>
      <!-- Active Leg -->
      <line x1="{hip_x:.1f}" y1="{hip_y:.1f}" x2="{rk_x:.1f}" y2="{rk_y:.1f}" stroke="{shorts_color}" stroke-width="17" stroke-linecap="round"/>
      <line x1="{rk_x:.1f}" y1="{rk_y:.1f}" x2="{rf_x:.1f}" y2="{rf_y:.1f}" stroke="#38bdf8" stroke-width="12" stroke-linecap="round"/>
      <ellipse cx="{rf_x + 8:.1f}" cy="{rf_y + 3:.1f}" rx="13" ry="6.5" fill="#0284c7" stroke="#bae6fd" stroke-width="1.5"/>
      <!-- Torso Jersey -->
      <line x1="{hip_x:.1f}" y1="{hip_y:.1f}" x2="{sh_x:.1f}" y2="{sh_y:.1f}" stroke="{kit_color}" stroke-width="26" stroke-linecap="round"/>
      <!-- Front Arm -->
      <line x1="{sh_x:.1f}" y1="{sh_y:.1f}" x2="{ra_x:.1f}" y2="{ra_y:.1f}" stroke="{kit_color}" stroke-width="11" stroke-linecap="round"/>
      <circle cx="{ra_x:.1f}" cy="{ra_y:.1f}" r="{hand_r}" fill="{hand_color}"/>
      <!-- Head -->
      <circle cx="{hd_x:.1f}" cy="{hd_y:.1f}" r="17" fill="#f1c29b" stroke="#0f172a" stroke-width="2"/>
      <path d="M {hd_x - 14:.1f} {hd_y - 6:.1f} Q {hd_x:.1f} {hd_y - 22:.1f} {hd_x + 14:.1f} {hd_y - 5:.1f}" fill="#1e293b"/>
    </g>
    """


def _draw_goal_scene(x: float = 590, y: float = 215, w: float = 175, h: float = 145) -> str:
    net_lines = []
    for i in range(1, 7):
        nx = x + (w * i) / 7
        net_lines.append(f'<line x1="{nx:.1f}" y1="{y}" x2="{nx + 12:.1f}" y2="{y + h}" stroke="#cbd5e1" stroke-opacity="0.22" stroke-width="1.2"/>')
    for j in range(1, 5):
        ny = y + (h * j) / 5
        net_lines.append(f'<line x1="{x}" y1="{ny:.1f}" x2="{x + w + 15:.1f}" y2="{ny:.1f}" stroke="#cbd5e1" stroke-opacity="0.22" stroke-width="1.2"/>')
    return f"""
    <g>
      <polygon points="{x},{y} {x+w},{y} {x+w+18},{y+h} {x+14},{y+h}" fill="#0f172a" fill-opacity="0.35"/>
      {''.join(net_lines)}
      <polyline points="{x},{y+h} {x},{y} {x+w},{y} {x+w},{y+h}" fill="none" stroke="#f8fafc" stroke-width="6" stroke-linejoin="round"/>
    </g>
    """


def _draw_ball(x: float, y: float, r: float = 15.0) -> str:
    return f"""
    <g transform="translate({x:.1f},{y:.1f})">
      <circle cx="0" cy="0" r="{r + 6}" fill="#38bdf8" opacity="0.18"/>
      <circle cx="0" cy="0" r="{r}" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
      <polygon points="0,-6 6,-2 4,5 -4,5 -6,-2" fill="#1e293b"/>
      <line x1="0" y1="-6" x2="0" y2="{-r}" stroke="#334155" stroke-width="1.5"/>
      <line x1="6" y1="-2" x2="{r*0.92:.1f}" y2="-4" stroke="#334155" stroke-width="1.5"/>
      <line x1="-6" y1="-2" x2="{-r*0.92:.1f}" y2="-4" stroke="#334155" stroke-width="1.5"/>
    </g>
    """


def _scene_extras(tech: Dict[str, Any], px: float, py: float, bx: float, by: float) -> str:
    tid = tech["id"]
    cat = tech["category_code"]
    name_low = tech["name"].lower()
    parts: List[str] = []

    # Goal frame for shooting, goalkeeping, and attacking/defensive headers
    if cat in ("D", "G") or tid in ("TECH_F01", "TECH_F03", "TECH_H02", "TECH_H04", "TECH_H06"):
        gx = 575 if cat != "G" else 560
        parts.append(_draw_goal_scene(gx, 215, 185, 155))

    # Defensive wall for Direct/Indirect free kicks
    if tid in ("TECH_H02", "TECH_H03"):
        for wx in (445, 472, 499):
            parts.append(_draw_player_figure(wx, 338, {"torsoLean": 0.05, "lShoulder": -0.2, "rShoulder": 0.2}, "#ef4444", "#7f1d1d", 0.72))

    # Corner flag for Corner kicks & Short corners
    if tid in ("TECH_H01", "TECH_H07"):
        parts.append('<path d="M 140 430 Q 210 410 245 460" fill="none" stroke="#f8fafc" stroke-width="3" opacity="0.7"/>')
        parts.append('<line x1="155" y1="425" x2="155" y2="310" stroke="#facc15" stroke-width="4"/>')
        parts.append('<polygon points="155,310 198,325 155,342" fill="#ef4444"/>')
        if tid == "TECH_H07":
            parts.append(_draw_player_figure(390, 390, {"torsoLean": 0.12}, "#34d399", "#064e3b", 0.85, flip_x=True))

    # Touchline for Throw-ins
    if tid == "TECH_H05":
        parts.append('<line x1="180" y1="465" x2="680" y2="465" stroke="#f8fafc" stroke-width="4" opacity="0.8"/>')
        parts.append(_draw_player_figure(520, 365, {"torsoLean": 0.1}, "#34d399", "#064e3b", 0.85, flip_x=True))

    # Teammate target for passing & set-piece routines
    if cat == "B" or tid in ("TECH_H08", "TECH_G09", "TECH_F04"):
        tx = 640 if tid != "TECH_B09" else 135
        ty = 365 if tid != "TECH_B02" and tid != "TECH_B08" else 330
        parts.append(_draw_player_figure(tx, ty, {"torsoLean": 0.12}, "#34d399", "#064e3b", 0.85, flip_x=(tx > px)))
        if tid == "TECH_B03" or tid == "TECH_B10":
            # Defender between passer and target
            parts.append(_draw_player_figure(445, 360, {"torsoLean": 0.2}, "#ef4444", "#7f1d1d", 0.88, flip_x=True))

    # Opponent defender for dribbling, shielding, and defensive categories
    if cat in ("C", "E") or tid in ("TECH_A08", "TECH_D03", "TECH_G07"):
        opp_x = 490 if tid != "TECH_A08" else 225
        opp_rig = {"torsoLean": 0.25, "lHip": 0.35, "rHip": -0.35, "lKnee": 0.55, "rKnee": 0.55}
        if "nutmeg" in name_low:
            opp_rig = {"torsoLean": 0.2, "lHip": 0.55, "rHip": -0.55, "lKnee": 0.3, "rKnee": 0.3}
            opp_x = 470
        parts.append(_draw_player_figure(opp_x, 365, opp_rig, "#ef4444", "#7f1d1d", 0.92, flip_x=(opp_x > px)))

    # Motion trails & tactical arcs specific to technique
    arc_type = str(tech["rig"].get("arcType", "ground"))
    if tid == "TECH_C09":  # Roulette 360 ring
        parts.append(f'<ellipse cx="{px}" cy="{py + 88}" rx="75" ry="22" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-dasharray="10 6"/>')
    elif tid == "TECH_C08":  # Cruyff 180 hook
        parts.append(f'<path d="M {px+75} {py+82} C {px+20} {py+110}, {px-45} {py+110}, {px-95} {py+78}" fill="none" stroke="#fbbf24" stroke-width="4" stroke-dasharray="9 5"/>')
    elif tid in ("TECH_E03", "TECH_E09", "TECH_E10"):  # Tactical containment / cover shadow cone
        parts.append(f'<polygon points="{px+20},{py+40} {px+240},{py-40} {px+240},{py+110}" fill="#10b981" opacity="0.14"/>')
    elif arc_type == "loft" or arc_type == "curve":
        parts.append(f'<path d="M {bx} {by} Q {(bx+640)/2:.1f} {min(by,220)-95:.1f} 640 270" fill="none" stroke="#38bdf8" stroke-width="4" stroke-dasharray="10 6"/>')
    elif arc_type in ("cushion", "down"):
        parts.append(f'<path d="M {bx+180} {by-120} Q {bx+90} {by-85} {bx} {by}" fill="none" stroke="#fbbf24" stroke-width="4" stroke-dasharray="8 5"/>')
    elif arc_type == "lateral":
        parts.append(f'<path d="M {bx} {by} Q {bx+95} {by+28} {bx+190} {by-22}" fill="none" stroke="#38bdf8" stroke-width="4" stroke-dasharray="9 5"/>')
    elif arc_type in ("driven", "ground"):
        end_x = 640 if tid != "TECH_B09" else 135
        end_y = 295 if cat == "D" else by + 8
        parts.append(f'<line x1="{bx}" y1="{by}" x2="{end_x}" y2="{end_y}" stroke="#38bdf8" stroke-width="4.5" stroke-dasharray="12 6"/>')

    return "\n".join(parts)


def render_technique_svg(tech: Dict[str, Any]) -> str:
    rig = tech["rig"]
    is_gk = tech["category_code"] == "G"
    kit = "#f59e0b" if is_gk else "#10b981"
    shorts = "#78350f" if is_gk else "#064e3b"

    px, py = 290.0, 360.0
    if tech["id"] == "TECH_E02":  # Slide tackle low
        py = 400.0
    elif tech["category_code"] == "G":
        px, py = 520.0 if tech["id"] in ("TECH_G04", "TECH_G05") else 360.0, 360.0

    bx = px + float(rig.get("ballX", 0.6)) * 105.0
    by = 450.0 - (float(rig.get("ballY", 0.22)) * 95.0)
    bx = max(70.0, min(720.0, bx))
    by = max(120.0, min(465.0, by))

    extras = _scene_extras(tech, px, py, bx, by)
    player_svg = _draw_player_figure(px, py, rig, kit, shorts, scale=1.0, gloves=is_gk)
    ball_svg = _draw_ball(bx, by, 14.5)

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <radialGradient id="flood" cx="50%" cy="22%" r="60%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#020617" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="turf" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#14532d"/>
      <stop offset="100%" stop-color="#052e16"/>
    </linearGradient>
  </defs>

  <!-- Stadium Backdrop & Floodlights -->
  <rect width="800" height="600" fill="url(#sky)"/>
  <rect width="800" height="360" fill="url(#flood)"/>
  <circle cx="140" cy="68" r="18" fill="#e0f2fe" opacity="0.25"/>
  <circle cx="660" cy="68" r="18" fill="#e0f2fe" opacity="0.25"/>

  <!-- Striped Football Pitch -->
  <rect x="0" y="340" width="800" height="260" fill="url(#turf)"/>
  <g opacity="0.18">
    <polygon points="80,340 180,340 120,600 0,600" fill="#22c55e"/>
    <polygon points="280,340 380,340 360,600 240,600" fill="#22c55e"/>
    <polygon points="480,340 580,340 600,600 480,600" fill="#22c55e"/>
    <polygon points="680,340 780,340 800,600 720,600" fill="#22c55e"/>
  </g>
  <line x1="0" y1="340" x2="800" y2="340" stroke="#f8fafc" stroke-opacity="0.28" stroke-width="2"/>

  <!-- Tactical Ground Ring -->
  <ellipse cx="{px}" cy="456" rx="115" ry="26" fill="none" stroke="#34d399" stroke-opacity="0.45" stroke-width="2.5"/>

  {extras}
  {player_svg}
  {ball_svg}

  <!-- Subtle Technique Watermark Badge -->
  <rect x="24" y="24" width="330" height="54" rx="12" fill="#020617" fill-opacity="0.78" stroke="#1e293b"/>
  <text x="40" y="47" fill="#34d399" font-family="system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1.2">CATEGORY {tech['category_code']} · {tech['category_name'].upper()}</text>
  <text x="40" y="67" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="17" font-weight="800">{tech['name']}</text>
</svg>"""


def generate_all() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for tech in ALL_TECHNIQUES:
        svg = render_technique_svg(tech)
        (OUT_DIR / f"{tech['id']}.svg").write_text(svg, encoding="utf-8")
    return len(ALL_TECHNIQUES)


if __name__ == "__main__":
    count = generate_all()
    print(f"Generated {count} unique technique SVG illustrations in {OUT_DIR}")
