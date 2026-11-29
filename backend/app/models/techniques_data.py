"""Complete Football Techniques Library combining Categories A–H (74 techniques)."""

from __future__ import annotations
from typing import Any, Dict, List

from app.models.techniques_part1 import TECHNIQUES_A_TO_D
from app.models.techniques_part2 import TECHNIQUES_E_TO_H

TECHNIQUE_CATEGORIES: List[Dict[str, str]] = [
    {"code": "A", "name": "Ball Control Techniques", "image": "/images/techniques/ball-control.jpg", "count": "8"},
    {"code": "B", "name": "Passing Techniques", "image": "/images/techniques/passing.jpg", "count": "10"},
    {"code": "C", "name": "Dribbling Techniques", "image": "/images/techniques/dribbling.jpg", "count": "12"},
    {"code": "D", "name": "Shooting Techniques", "image": "/images/techniques/shooting.jpg", "count": "10"},
    {"code": "E", "name": "Defensive Techniques", "image": "/images/techniques/defensive.jpg", "count": "10"},
    {"code": "F", "name": "Heading Techniques", "image": "/images/techniques/heading.jpg", "count": "6"},
    {"code": "G", "name": "Goalkeeping Techniques", "image": "/images/techniques/goalkeeping.jpg", "count": "10"},
    {"code": "H", "name": "Set-Piece Techniques", "image": "/images/techniques/set-pieces.jpg", "count": "8"},
]

ALL_TECHNIQUES: List[Dict[str, Any]] = [
    {**t, "image": f"/images/techniques/{t['id']}.svg"}
    for t in (TECHNIQUES_A_TO_D + TECHNIQUES_E_TO_H)
]
