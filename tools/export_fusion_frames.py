#!/usr/bin/env python3
"""
Crystal Gems! — Canon Fusion 2D Cel-Shaded Sprite Sheet & Animation Compiler.

Generates unified flat cel-shaded HD 4x2 sprite sheets (1536x544 RGBA, 384x272
per cell, bold 2.0px #0f172a cartoon exterior ink outlines) and per-move PNG
frame folders for all 7 remaining Canonical Fusions:
  smoky, rainbow2, sunstone, sugilite, sardonyx, malachite, rainbowClassic

Outputs per fusion <fid>:
  1. assets/sprites/raw_<fid>.png          (1536x544 RGBA PNG)
     assets/sprites/<fid>.webp             (1536x544 RGBA WebP, quality=82, method=5)
     assets/animations/<fid>/<fid>_action_sheet.webp
     Row 0: [0] Idle, [1] Run A, [2] Run B, [3] Jump
     Row 1: [4] Attack 1, [5] Attack 2, [6] L Skill, [7] Guard

  2. assets/sprites/raw_<fid>_run.png      (1536x544 RGBA PNG)
     assets/sprites/<fid>_run.webp         (1536x544 RGBA WebP, quality=82, method=5)
     assets/animations/<fid>/<fid>_run_idle_sheet.webp
     8 full sequential run frames [0..7] (phase-stepped 0/8 .. 7/8)

  3. assets/sprites/raw_<fid>_skills.png   (1536x544 RGBA PNG)
     assets/sprites/<fid>_skills.webp      (1536x544 RGBA WebP, quality=82, method=5)
     assets/animations/<fid>/<fid>_skills_sheet.webp
     [0] K Windup, [1] K Release, [2] L Windup, [3] L Climax,
     [4] U Surge Crouch-Charge, [5] U Surge Roaring Power-Up,
     [6] V Ultimate Dramatic Levitation Charge, [7] V Ultimate Full-Power Release

  4. Individual 384x272 inked RGBA PNG frames in assets/animations/<fid>/<anim>/
     including 8 sequential run frames (run/frame_01.png .. frame_08.png).

Usage:
    python3 tools/export_fusion_frames.py
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import cairo
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
SPRITES_DIR = ROOT / "assets" / "sprites"
ANIMATIONS_DIR = ROOT / "assets" / "animations"

COLS = 4
ROWS = 2
OUT_W = 384
OUT_H = 272
SHEET_W = COLS * OUT_W
SHEET_H = ROWS * OUT_H
FOOT_Y = 260
SUPERSAMPLE = 2

FUSIONS = (
    "smoky",
    "rainbow2",
    "sunstone",
    "sugilite",
    "sardonyx",
    "malachite",
    "rainbowClassic",
)

ANIM_SPECS: tuple[tuple[str, int], ...] = (
    ("idle", 2),
    ("run", 8),
    ("jump", 1),
    ("frontflip", 4),
    ("attack", 2),
    ("k_special", 1),
    ("l_skill", 1),
    ("ultimate", 1),
    ("overdrive", 1),
    ("guard", 1),
)

ACTION_SHEET_SPECS: tuple[tuple[str, int], ...] = (
    ("idle", 0),
    ("run", 0),
    ("run", 4),
    ("jump", 0),
    ("attack", 0),
    ("attack", 1),
    ("l_skill", 0),
    ("guard", 0),
)

RUN_SHEET_SPECS: tuple[tuple[str, int], ...] = tuple(("run", i) for i in range(8))

SKILLS_SHEET_SPECS: tuple[tuple[str, int], ...] = (
    ("k_windup", 0),
    ("k_special", 0),
    ("l_windup", 0),
    ("l_skill", 0),
    ("u_surge_charge", 0),
    ("overdrive", 0),
    ("v_ult_charge", 0),
    ("ultimate", 0),
)

FUSION_PALETTES: dict[str, dict[str, str]] = {
    "smoky": {"primary": "#a855f7", "glow": "#fde047", "accent": "#fb923c"},
    "rainbow2": {"primary": "#38bdf8", "glow": "#f472b6", "accent": "#fde047"},
    "sunstone": {"primary": "#f97316", "glow": "#fde047", "accent": "#ec4899"},
    "sugilite": {"primary": "#9333ea", "glow": "#e879f9", "accent": "#38bdf8"},
    "sardonyx": {"primary": "#fb7185", "glow": "#fde047", "accent": "#e11d48"},
    "malachite": {"primary": "#14b8a6", "glow": "#a3e635", "accent": "#38bdf8"},
    "rainbowClassic": {"primary": "#f472b6", "glow": "#67e8f9", "accent": "#fde047"},
}

FUSION_SCALE: dict[str, float] = {
    "smoky": 1.84,
    "rainbow2": 1.86,
    "sunstone": 1.82,
    "sugilite": 1.76,
    "sardonyx": 1.78,
    "malachite": 1.74,
    "rainbowClassic": 1.86,
}


def hex_rgba(color: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    """Convert '#rrggbb' or '#rgb' hex string to normalized (r, g, b, a)."""
    c = color.strip().lstrip("#")
    if len(c) == 3:
        c = "".join(ch * 2 for ch in c)
    r = int(c[0:2], 16) / 255.0
    g = int(c[2:4], 16) / 255.0
    b = int(c[4:6], 16) / 255.0
    return (r, g, b, alpha)


def set_col(ctx: cairo.Context, color: str, alpha: float = 1.0) -> None:
    """Set Cairo source RGBA from hex string."""
    ctx.set_source_rgba(*hex_rgba(color, alpha))


@dataclass
class PoseState:
    """Pose kinematics driving one rendered frame."""

    anim: str
    frame_idx: int
    bob: float = 0.0
    torso_tilt: float = 0.0
    sx: float = 1.0
    sy: float = 1.0
    lunge_x: float = 0.0
    lift_y: float = 0.0
    spin_angle: float = 0.0
    action_type: str = ""
    anim_p: float = 0.5
    strike: float = 0.0
    combo_step: int = 0
    walk_phase: float = 0.0
    is_moving: bool = False
    is_grounded: bool = True
    is_shielding: bool = False
    is_overdrive: bool = False
    is_ultimate: bool = False
    is_windup: bool = False
    is_charge: bool = False
    mood: str = "neutral"  # neutral | happy | fierce | guard | charge | roar
    hair_sway_x: float = 0.0
    hair_sway_y: float = 0.0
    arm_swing_f: float = 0.0
    arm_swing_b: float = 0.0
    leg_back_x: float = -4.0
    leg_back_y: float = 0.0
    leg_back_rot: float = 0.06
    leg_front_x: float = 4.0
    leg_front_y: float = 0.0
    leg_front_rot: float = -0.06
    time_phase: float = 0.0


def build_pose(fid: str, anim: str, frame_idx: int) -> PoseState:
    """Compute expressive per-animation pose parameters."""
    p = PoseState(anim=anim, frame_idx=frame_idx)

    if anim == "idle":
        if frame_idx == 0:
            p.bob = 0.0
            p.sx, p.sy = 1.0, 1.0
            p.arm_swing_f = 0.08
            p.arm_swing_b = -0.06
            p.hair_sway_x = -2.0
            p.hair_sway_y = 0.0
            p.leg_back_x = -4.5
            p.leg_front_x = 5.5
            p.time_phase = 0.0
        else:
            p.bob = 2.2
            p.sx, p.sy = 1.018, 0.982
            p.torso_tilt = 0.025
            p.arm_swing_f = -0.08
            p.arm_swing_b = 0.08
            p.hair_sway_x = -5.0
            p.hair_sway_y = 1.8
            p.leg_back_x = -5.2
            p.leg_front_x = 6.2
            p.time_phase = 1.4

    elif anim == "run":
        # Full 8-frame phase-stepped stride cycle: 0/8 .. 7/8
        # Offset +0.35 rad so frame 0 (Run A) & frame 4 (Run B) show crisp full-stride extension
        phase = (frame_idx / 8.0) * math.pi * 2.0 + 0.35
        ws = math.sin(phase)
        wc = math.cos(phase)
        p.is_moving = True
        p.walk_phase = phase
        # Double-frequency vertical stride bounce
        p.bob = -abs(ws) * 4.2 + math.cos(phase * 2.0) * 1.8
        p.lift_y = -max(0.0, abs(ws) - 0.50) * 8.5
        p.torso_tilt = 0.15 + math.sin(phase * 2.0) * 0.035
        p.sx, p.sy = 0.985, 1.015
        # Opposite arm pump
        p.arm_swing_f = -wc * 0.88
        p.arm_swing_b = wc * 0.85
        # Flowing hair & ribbon wave
        p.hair_sway_x = -11.0 + math.sin(phase * 2.0 - 0.7) * 4.0
        p.hair_sway_y = math.cos(phase * 2.0 - 0.4) * 3.4
        # Smooth alternating scissor stride with high knee drive + trailing heel kick-up
        p.leg_front_x = wc * 18.0 + ws * 3.0
        p.leg_front_y = -max(0.0, ws) * 12.0 - max(0.0, -wc) * 7.5
        p.leg_front_rot = -wc * 0.32 + max(0.0, ws) * 0.14
        p.leg_back_x = -wc * 18.0 - ws * 3.0
        p.leg_back_y = -max(0.0, -ws) * 12.0 - max(0.0, wc) * 7.5
        p.leg_back_rot = wc * 0.32 + max(0.0, -ws) * 0.14
        p.mood = "fierce" if fid in ("sugilite", "malachite") else "happy"
        p.time_phase = phase

    elif anim == "jump":
        p.is_grounded = False
        p.lift_y = -15.0
        p.bob = -2.0
        p.torso_tilt = -0.10
        p.sx, p.sy = 0.96, 1.05
        p.arm_swing_f = -0.52
        p.arm_swing_b = 0.44
        p.hair_sway_x = -6.5
        p.hair_sway_y = 6.5
        p.leg_back_x = -9.0
        p.leg_back_y = -3.0
        p.leg_back_rot = 0.28
        p.leg_front_x = 10.5
        p.leg_front_y = -12.0
        p.leg_front_rot = -0.35
        p.mood = "happy"
        p.time_phase = 0.8

    elif anim == "frontflip":
        p.is_grounded = False
        p.lift_y = -18.0 - math.sin((frame_idx + 0.5) / 4.0 * math.pi) * 8.0
        p.spin_angle = 0.65 + frame_idx * 1.52
        p.sx, p.sy = 0.92, 0.90
        p.hair_sway_x = -9.0
        p.hair_sway_y = 4.0
        p.leg_back_x = -5.0
        p.leg_back_y = -10.5
        p.leg_back_rot = 0.45
        p.leg_front_x = 6.0
        p.leg_front_y = -11.5
        p.leg_front_rot = -0.42
        p.mood = "fierce"
        p.time_phase = frame_idx * 1.2

    elif anim == "attack":
        p.action_type = "punch"
        p.combo_step = frame_idx
        p.anim_p = 0.38 if frame_idx == 0 else 0.58
        p.strike = 0.78 if frame_idx == 0 else 1.12
        p.lunge_x = 8.0 if frame_idx == 0 else 18.0
        p.lift_y = -5.0 if frame_idx == 0 else 0.0
        p.torso_tilt = 0.08 if frame_idx == 0 else 0.22
        p.sx, p.sy = (1.02, 0.99) if frame_idx == 0 else (1.08, 0.93)
        p.bob = 0.0 if frame_idx == 0 else 4.0
        p.arm_swing_f = 0.45 if frame_idx == 0 else 0.90
        p.arm_swing_b = -0.35 if frame_idx == 0 else -0.75
        p.hair_sway_x = -8.5 if frame_idx == 0 else -12.5
        p.hair_sway_y = -2.5 if frame_idx == 0 else 1.5
        p.leg_back_x = -10.5 if frame_idx == 0 else -15.5
        p.leg_back_rot = 0.18 if frame_idx == 0 else 0.28
        p.leg_front_x = 11.5 if frame_idx == 0 else 16.5
        p.leg_front_y = -4.0 if frame_idx == 0 else -1.0
        p.leg_front_rot = -0.16 if frame_idx == 0 else -0.24
        p.mood = "fierce"
        p.time_phase = 1.0 + frame_idx * 1.5

    elif anim == "k_windup":
        p.action_type = "throw"
        p.is_windup = True
        p.anim_p = 0.22
        p.strike = -0.45
        p.lunge_x = -8.0
        p.bob = 4.0
        p.torso_tilt = -0.16
        p.sx, p.sy = 0.96, 1.02
        p.arm_swing_f = -0.68
        p.arm_swing_b = 0.45
        p.hair_sway_x = 6.0
        p.hair_sway_y = 2.0
        p.leg_back_x = -11.0
        p.leg_back_y = 0.0
        p.leg_back_rot = 0.15
        p.leg_front_x = 8.0
        p.leg_front_y = -3.0
        p.leg_front_rot = -0.12
        p.mood = "charge"
        p.time_phase = 1.7

    elif anim == "k_special":
        p.action_type = "throw"
        p.anim_p = 0.55
        p.strike = 1.0
        p.lunge_x = 12.0
        p.lift_y = -8.0 if fid == "rainbow2" else 0.0
        p.torso_tilt = -0.06 if fid == "rainbow2" else 0.16
        p.sx, p.sy = 1.06, 0.95
        p.arm_swing_f = 0.85
        p.arm_swing_b = -0.65
        p.hair_sway_x = -11.0
        p.leg_back_x = -12.5
        p.leg_back_rot = 0.24
        p.leg_front_x = 14.0
        p.leg_front_y = -3.5
        p.leg_front_rot = -0.22
        p.mood = "fierce"
        p.time_phase = 2.1

    elif anim == "l_windup":
        p.action_type = "skill"
        p.is_windup = True
        p.anim_p = 0.25
        p.strike = -0.30
        p.bob = 5.5
        p.lift_y = -4.0 if fid in ("rainbow2", "rainbowClassic") else 0.0
        p.torso_tilt = -0.14
        p.sx, p.sy = 1.03, 0.95
        p.arm_swing_f = -0.75
        p.arm_swing_b = -0.50
        p.hair_sway_x = -6.0
        p.hair_sway_y = -6.0
        p.leg_back_x = -10.5
        p.leg_back_rot = 0.16
        p.leg_front_x = 11.5
        p.leg_front_y = -2.0
        p.leg_front_rot = -0.18
        p.mood = "charge"
        p.time_phase = 2.7

    elif anim == "l_skill":
        p.action_type = "skill"
        p.anim_p = 0.60
        p.strike = 1.0
        p.lift_y = -11.0 if fid in ("rainbow2", "sardonyx", "rainbowClassic") else -4.0
        p.torso_tilt = -0.09 if fid in ("rainbow2", "rainbowClassic") else 0.15
        p.sx, p.sy = 1.05, 0.97
        p.arm_swing_f = 0.80
        p.arm_swing_b = -0.55
        p.hair_sway_x = -11.5
        p.hair_sway_y = -3.0
        p.leg_back_x = -11.5
        p.leg_back_y = -2.0
        p.leg_back_rot = 0.22
        p.leg_front_x = 13.0
        p.leg_front_y = -5.0
        p.leg_front_rot = -0.24
        p.mood = "fierce"
        p.time_phase = 3.2

    elif anim == "u_surge_charge":
        # U Surge Crouch-Charge: deep grounded power-gathering crouch
        p.is_overdrive = True
        p.is_charge = True
        p.bob = 9.0
        p.torso_tilt = 0.16
        p.sx, p.sy = 1.07, 0.91
        p.arm_swing_f = -0.45
        p.arm_swing_b = -0.45
        p.hair_sway_x = -8.0
        p.hair_sway_y = -7.0
        p.leg_back_x = -13.0
        p.leg_back_y = 0.0
        p.leg_back_rot = 0.24
        p.leg_front_x = 13.5
        p.leg_front_y = 0.0
        p.leg_front_rot = -0.24
        p.mood = "charge"
        p.time_phase = 4.6

    elif anim == "overdrive":
        # U Surge Roaring Power-Up: chest out, head tilted back roaring, upward blaze
        p.is_overdrive = True
        p.lift_y = -8.0
        p.bob = -3.0
        p.torso_tilt = -0.10
        p.sx, p.sy = 1.04, 1.04
        p.arm_swing_f = -0.62
        p.arm_swing_b = 0.62
        p.hair_sway_x = -9.5
        p.hair_sway_y = -9.0
        p.leg_back_x = -10.5
        p.leg_back_rot = 0.18
        p.leg_front_x = 11.0
        p.leg_front_rot = -0.18
        p.mood = "roar"
        p.time_phase = 5.1

    elif anim == "v_ult_charge":
        # V Ultimate Dramatic Levitation Charge
        p.is_ultimate = True
        p.is_charge = True
        p.is_grounded = False
        p.lift_y = -18.0
        p.bob = -2.0
        p.torso_tilt = -0.11
        p.sx, p.sy = 0.98, 1.04
        p.arm_swing_f = -0.82
        p.arm_swing_b = -0.78
        p.hair_sway_x = -8.0
        p.hair_sway_y = -10.5
        p.leg_back_x = -6.0
        p.leg_back_y = 2.0
        p.leg_back_rot = 0.14
        p.leg_front_x = 7.5
        p.leg_front_y = -7.0
        p.leg_front_rot = -0.22
        p.mood = "roar"
        p.time_phase = 3.9

    elif anim == "ultimate":
        # V Ultimate Full-Power Release
        p.is_ultimate = True
        p.action_type = "skill"
        p.anim_p = 0.65
        p.strike = 1.08
        p.is_grounded = False
        p.lift_y = -10.0
        p.torso_tilt = 0.06 if fid not in ("rainbow2", "rainbowClassic") else -0.06
        p.sx, p.sy = 1.05, 1.02
        p.arm_swing_f = 0.92
        p.arm_swing_b = -0.72
        p.hair_sway_x = -12.0
        p.hair_sway_y = -5.0
        p.leg_back_x = -11.5
        p.leg_back_rot = 0.22
        p.leg_front_x = 12.5
        p.leg_front_y = -5.5
        p.leg_front_rot = -0.24
        p.mood = "fierce"
        p.time_phase = 4.4

    elif anim == "guard":
        p.is_shielding = True
        p.action_type = "shield"
        p.bob = 3.5
        p.torso_tilt = 0.04
        p.sx, p.sy = 1.03, 0.96
        p.arm_swing_f = 0.24
        p.arm_swing_b = -0.20
        p.hair_sway_x = -3.0
        p.leg_back_x = -10.5
        p.leg_back_y = 0.0
        p.leg_back_rot = 0.18
        p.leg_front_x = 11.0
        p.leg_front_y = 0.0
        p.leg_front_rot = -0.18
        p.mood = "guard"
        p.time_phase = 0.4

    return p


# ---------------------------------------------------------------------------
# Shared Vector Drawing Helpers (Cartoon Network / Unleash the Light Cel Style)
# ---------------------------------------------------------------------------

def draw_round_rect(ctx: cairo.Context, x: float, y: float, w: float, h: float, r: float) -> None:
    """Trace a rounded rectangle path."""
    r = min(r, abs(w) * 0.5, abs(h) * 0.5)
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi * 0.5, 0.0)
    ctx.arc(x + w - r, y + h - r, r, 0.0, math.pi * 0.5)
    ctx.arc(x + r, y + h - r, r, math.pi * 0.5, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, math.pi * 1.5)
    ctx.close_path()


def draw_ellipse(ctx: cairo.Context, cx: float, cy: float, rx: float, ry: float, rot: float = 0.0) -> None:
    """Trace an ellipse path at (cx, cy) with radii (rx, ry) and rotation."""
    ctx.save()
    ctx.translate(cx, cy)
    if rot:
        ctx.rotate(rot)
    ctx.scale(max(0.01, rx), max(0.01, ry))
    ctx.new_sub_path()
    ctx.arc(0.0, 0.0, 1.0, 0.0, math.pi * 2.0)
    ctx.restore()


def draw_mini_star(ctx: cairo.Context, cx: float, cy: float, r: float, color: str | None = None) -> None:
    """Draw a 5-point Cartoon Network Steven Universe star."""
    if color:
        set_col(ctx, color)
    ctx.new_path()
    for i in range(10):
        a = (i * math.pi / 5.0) - math.pi * 0.5
        rad = r if i % 2 == 0 else r * 0.44
        px = cx + math.cos(a) * rad
        py = cy + math.sin(a) * rad
        if i == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.close_path()
    ctx.fill()


def draw_diamond(ctx: cairo.Context, cx: float, cy: float, r: float, color: str | None = None) -> None:
    """Draw a 4-point diamond insignia."""
    if color:
        set_col(ctx, color)
    ctx.new_path()
    ctx.move_to(cx, cy - r)
    ctx.line_to(cx + r * 0.72, cy)
    ctx.line_to(cx, cy + r)
    ctx.line_to(cx - r * 0.72, cy)
    ctx.close_path()
    ctx.fill()


def draw_cel_star_burst(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    outer_r: float,
    primary_col: str = "#ffffff",
    accent_col: str = "#fde047",
    points: int = 4,
    rot: float = 0.0,
) -> None:
    """Draw crisp 2-tone cel starburst flare."""
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rot)
    for r_out, r_in, col in (
        (outer_r * 1.25, outer_r * 0.30, accent_col),
        (outer_r * 0.85, outer_r * 0.22, primary_col),
    ):
        set_col(ctx, col)
        ctx.new_path()
        for i in range(points * 2):
            a = (i * math.pi) / points - math.pi * 0.5
            rad = r_out if i % 2 == 0 else r_in
            px, py = math.cos(a) * rad, math.sin(a) * rad
            if i == 0:
                ctx.move_to(px, py)
            else:
                ctx.line_to(px, py)
        ctx.close_path()
        ctx.fill()
    ctx.restore()


def solve_knee_ik(
    hx: float,
    hy: float,
    fx: float,
    fy: float,
    l1: float,
    l2: float,
    bend_dir: float = 1.0,
) -> tuple[float, float]:
    """Solve 2-bone leg knee joint position so legs bend naturally in runs, jumps, and stances."""
    dx = fx - hx
    dy = fy - hy
    dist = math.hypot(dx, dy)
    max_reach = (l1 + l2) * 0.992
    min_reach = max(1.0, abs(l1 - l2) + 0.5)
    d = max(min_reach, min(max_reach, dist))
    cos_a = max(-1.0, min(1.0, (l1 * l1 + d * d - l2 * l2) / (2.0 * l1 * d)))
    ang_base = math.atan2(dy, dx)
    ang_off = math.acos(cos_a)
    # bend_dir > 0 bends the knee forward (+X)
    ang = ang_base - bend_dir * ang_off
    return (hx + math.cos(ang) * l1, hy + math.sin(ang) * l1)


def draw_cel_tapered_limb(
    ctx: cairo.Context,
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    r1: float,
    r2: float,
    fill_col: str,
    shadow_col: str | None = None,
    shadow_side: int = 1,
    ink_col: str = "#160d28",
) -> None:
    """Draw tapered cel-shaded limb with rounded caps, clipped shadow band, rim highlight, and ink outline."""
    dx = x2 - x1
    dy = y2 - y1
    length = math.hypot(dx, dy)
    if length < 0.05:
        return
    nx = -dy / length
    ny = dx / length
    a_plus = math.atan2(ny, nx)
    a_minus = math.atan2(-ny, -nx)

    def trace() -> None:
        mx = (x1 + x2) * 0.5
        my = (y1 + y2) * 0.5
        mr = (r1 + r2) * 0.52
        ctx.new_path()
        ctx.move_to(x1 + nx * r1, y1 + ny * r1)
        ctx.curve_to(
            x1 + nx * r1 + (mx + nx * mr - (x1 + nx * r1)) * 0.66,
            y1 + ny * r1 + (my + ny * mr - (y1 + ny * r1)) * 0.66,
            mx + nx * mr + (x2 + nx * r2 - (mx + nx * mr)) * 0.34,
            my + ny * mr + (y2 + ny * r2 - (my + ny * mr)) * 0.34,
            x2 + nx * r2,
            y2 + ny * r2,
        )
        ctx.arc_negative(x2, y2, r2, a_plus, a_minus)
        ctx.curve_to(
            x2 - nx * r2 + (mx - nx * mr - (x2 - nx * r2)) * 0.66,
            y2 - ny * r2 + (my - ny * mr - (y2 - ny * r2)) * 0.66,
            mx - nx * mr + (x1 - nx * r1 - (mx - nx * mr)) * 0.34,
            my - ny * mr + (y1 - ny * r1 - (my - ny * mr)) * 0.34,
            x1 - nx * r1,
            y1 - ny * r1,
        )
        ctx.arc_negative(x1, y1, r1, a_minus, a_plus)
        ctx.close_path()

    ctx.save()
    trace()
    set_col(ctx, fill_col)
    ctx.fill()

    if shadow_col:
        ctx.save()
        trace()
        ctx.clip()
        s = -1.0 if shadow_side >= 0 else 1.0
        set_col(ctx, shadow_col, 0.78)
        ctx.new_path()
        ctx.move_to(x1 + nx * s * r1 * 0.20, y1 + ny * s * r1 * 0.20)
        ctx.line_to(x2 + nx * s * r2 * 0.20, y2 + ny * s * r2 * 0.20)
        ctx.line_to(x2 + nx * s * (r2 + 5.0), y2 + ny * s * (r2 + 5.0))
        ctx.line_to(x1 + nx * s * (r1 + 5.0), y1 + ny * s * (r1 + 5.0))
        ctx.close_path()
        ctx.fill()
        ctx.restore()

    lit = 1.0 if shadow_side >= 0 else -1.0
    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.24)
    ctx.set_line_width(1.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.move_to(x1 + nx * lit * r1 * 0.56, y1 + ny * lit * r1 * 0.56)
    ctx.line_to(x2 + nx * lit * r2 * 0.56, y2 + ny * lit * r2 * 0.56)
    ctx.stroke()

    trace()
    set_col(ctx, ink_col, 0.90)
    ctx.set_line_width(1.35)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()
    ctx.restore()


def draw_cel_hand_mitten(
    ctx: cairo.Context,
    x: float,
    y: float,
    r: float,
    fill_col: str,
    angle: float = 0.0,
) -> None:
    """Draw stylized comic mitten/fist hand."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    draw_ellipse(ctx, r * 0.12, 0.0, r * 1.15, r * 0.92)
    set_col(ctx, fill_col)
    ctx.fill_preserve()
    set_col(ctx, "#160d28", 0.90)
    ctx.set_line_width(1.25)
    ctx.stroke()

    draw_ellipse(ctx, -r * 0.1, -r * 0.65, r * 0.58, r * 0.42, -0.35)
    set_col(ctx, fill_col)
    ctx.fill_preserve()
    set_col(ctx, "#160d28", 0.90)
    ctx.stroke()

    draw_ellipse(ctx, r * 0.25, -r * 0.35, r * 0.44, r * 0.24, 0.2)
    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.24)
    ctx.fill()
    ctx.restore()


def draw_articulated_arm(
    ctx: cairo.Context,
    sx: float,
    sy: float,
    ex: float,
    ey: float,
    hx: float,
    hy: float,
    upper_col: str,
    lower_col: str,
    upper_w: float = 8.0,
    lower_w: float = 7.0,
    hand_col: str | None = None,
    hand_r: float = 0.0,
    shadow_col: str = "#120822",
) -> None:
    """Draw 2-segment articulated cartoon arm with optional mitten hand."""
    draw_cel_tapered_limb(
        ctx, sx, sy, ex, ey,
        upper_w * 0.56, max(upper_w * 0.44, lower_w * 0.48),
        upper_col, shadow_col, 1,
    )
    draw_cel_tapered_limb(
        ctx, ex, ey, hx, hy,
        max(lower_w * 0.52, 2.2), lower_w * 0.40,
        lower_col, shadow_col, 1,
    )
    if hand_col and hand_r > 0:
        draw_cel_hand_mitten(ctx, hx, hy, hand_r, hand_col, math.atan2(hy - ey, hx - ex))


def draw_cel_boot(
    ctx: cairo.Context,
    foot_x: float,
    foot_y: float,
    toe_len: float = 11.0,
    ankle_h: float = 9.0,
    boot_col: str = "#27272a",
    sole_col: str = "#f8fafc",
    cuff_col: str | None = None,
    angle: float = 0.0,
) -> None:
    """Draw cel-inked cartoon boot or sneaker with optional rotation."""
    ctx.save()
    ctx.translate(foot_x, foot_y)
    if angle:
        ctx.rotate(angle)
    if cuff_col:
        draw_round_rect(ctx, -toe_len * 0.48, -ankle_h - 3.6, toe_len * 0.90, 5.2, 2.6)
        set_col(ctx, cuff_col)
        ctx.fill_preserve()
        set_col(ctx, "#160d28", 0.88)
        ctx.set_line_width(1.2)
        ctx.stroke()

    def trace_boot() -> None:
        ctx.new_path()
        ctx.move_to(-toe_len * 0.42, -ankle_h)
        ctx.line_to(toe_len * 0.32, -ankle_h * 0.92)
        ctx.curve_to(
            toe_len * 0.52, -ankle_h * 0.65,
            toe_len * 0.76, -ankle_h * 0.35,
            toe_len * 0.98, -2.5,
        )
        ctx.curve_to(
            toe_len * 1.04, 0.2,
            toe_len * 0.90, 1.9,
            toe_len * 0.72, 2.2,
        )
        ctx.line_to(-toe_len * 0.46, 2.2)
        ctx.curve_to(
            -toe_len * 0.55, -ankle_h * 0.25,
            -toe_len * 0.52, -ankle_h * 0.65,
            -toe_len * 0.42, -ankle_h,
        )
        ctx.close_path()

    trace_boot()
    set_col(ctx, boot_col)
    ctx.fill()

    ctx.set_source_rgba(0.0, 0.0, 0.0, 0.22)
    ctx.new_path()
    ctx.move_to(-toe_len * 0.42, -ankle_h)
    ctx.line_to(-toe_len * 0.08, -ankle_h * 0.85)
    ctx.line_to(-toe_len * 0.12, 2.2)
    ctx.line_to(-toe_len * 0.46, 2.2)
    ctx.close_path()
    ctx.fill()

    draw_ellipse(ctx, toe_len * 0.42, -ankle_h * 0.32, toe_len * 0.26, 1.6, 0.35)
    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.26)
    ctx.fill()

    trace_boot()
    set_col(ctx, "#160d28", 0.90)
    ctx.set_line_width(1.25)
    ctx.stroke()

    if sole_col:
        set_col(ctx, sole_col)
        ctx.new_path()
        ctx.move_to(-toe_len * 0.46, 0.2)
        ctx.line_to(toe_len * 0.92, 0.0)
        ctx.curve_to(toe_len * 0.98, 1.6, toe_len * 0.86, 2.5, toe_len * 0.70, 2.6)
        ctx.line_to(-toe_len * 0.44, 2.6)
        ctx.close_path()
        ctx.fill()
    ctx.restore()


def draw_cel_face(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    skin: str,
    shadow: str,
    eye_y: float,
    eye_x_back: float,
    eye_x_front: float,
    eye_w: float,
    eye_h: float,
    iris_col: str,
    sclera_col: str = "#ffffff",
    brow_col: str = "#18181b",
    nose_style: str = "button",
    nose_x: float = 4.0,
    nose_y: float = -73.0,
    mouth_y: float = -69.0,
    mouth_style: str = "auto",
    mood: str = "neutral",
    extra_eyes: list[dict] | None = None,
    gem_forehead: dict | None = None,
    is_overdrive: bool = False,
) -> None:
    """Draw sculpted Cartoon Network cel-shaded face with sclera+iris+catchlight eyes and gem."""
    ctx.save()

    def trace_head() -> None:
        ctx.new_path()
        ctx.move_to(cx - rx * 0.88, cy - ry * 0.35)
        ctx.curve_to(cx - rx * 1.02, cy - ry * 1.15, cx + rx * 0.95, cy - ry * 1.15, cx + rx * 0.96, cy - ry * 0.25)
        ctx.curve_to(cx + rx * 1.05, cy + ry * 0.48, cx + rx * 0.62, cy + ry * 0.98, cx + rx * 0.14, cy + ry)
        ctx.curve_to(cx - rx * 0.48, cy + ry * 0.98, cx - rx * 0.96, cy + ry * 0.48, cx - rx * 0.88, cy - ry * 0.35)
        ctx.close_path()

    trace_head()
    set_col(ctx, skin)
    ctx.fill()

    # Back cheek / jaw cel shadow
    ctx.save()
    trace_head()
    ctx.clip()
    set_col(ctx, shadow)
    ctx.new_path()
    ctx.move_to(cx - rx * 0.88, cy - ry * 0.18)
    ctx.curve_to(cx - rx * 0.64, cy + ry * 0.38, cx - rx * 0.16, cy + ry * 0.82, cx + rx * 0.34, cy + ry * 0.92)
    ctx.curve_to(cx - rx * 0.34, cy + ry * 1.08, cx - rx * 0.96, cy + ry * 0.64, cx - rx * 0.96, cy + ry * 0.15)
    ctx.close_path()
    ctx.fill()
    ctx.restore()

    # Specular front temple rim highlight + soft cheek blush
    ctx.set_source_rgba(1.0, 1.0, 1.0, 0.34)
    ctx.set_line_width(1.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.move_to(cx + rx * 0.58, cy - ry * 0.72)
    ctx.curve_to(cx + rx * 0.86, cy - ry * 0.36, cx + rx * 0.90, cy + ry * 0.08, cx + rx * 0.76, cy + ry * 0.42)
    ctx.stroke()

    draw_ellipse(ctx, eye_x_front + 0.6, eye_y + eye_h * 1.45, max(1.8, eye_w * 0.9), max(1.1, eye_h * 0.42))
    set_col(ctx, "#f472b6", 0.24)
    ctx.fill()

    trace_head()
    set_col(ctx, "#160d28", 0.90)
    ctx.set_line_width(1.4)
    ctx.stroke()

    # Forehead gem
    if gem_forehead:
        gx = gem_forehead.get("x", cx + 1.2)
        gy = gem_forehead.get("y", cy - ry * 0.62)
        gw = gem_forehead.get("w", 2.6)
        gh = gem_forehead.get("h", 3.4)
        draw_ellipse(ctx, gx, gy, gw, gh, 0.08)
        set_col(ctx, gem_forehead.get("col", "#f8fafc"))
        ctx.fill_preserve()
        set_col(ctx, "#475569", 0.85)
        ctx.set_line_width(1.05)
        ctx.stroke()
        ctx.set_source_rgba(1.0, 1.0, 1.0, 0.92)
        ctx.arc(gx - 0.7, gy - 1.0, 1.15, 0.0, math.pi * 2.0)
        ctx.fill()

    def draw_eye(ex: float, ey: float, ew: float, eh: float, iris: str, brow_tilt: float = 0.0) -> None:
        draw_ellipse(ctx, ex, ey, ew * 1.18, eh * 1.08)
        set_col(ctx, sclera_col)
        ctx.fill()

        set_col(ctx, "#160d28", 0.85)
        ctx.set_line_width(1.05)
        ctx.new_path()
        ctx.arc(ex, ey, ew * 1.10, math.pi * 1.10, math.pi * 1.90)
        ctx.stroke()

        iris_use = "#f472b6" if is_overdrive else iris
        draw_ellipse(ctx, ex + ew * 0.22, ey + 0.1, ew * 0.66, eh * 0.74)
        set_col(ctx, iris_use)
        ctx.fill()

        draw_ellipse(ctx, ex + ew * 0.26, ey + 0.14, ew * 0.35, eh * 0.42)
        set_col(ctx, "#0f071c")
        ctx.fill()

        ctx.set_source_rgba(1.0, 1.0, 1.0, 0.96)
        ctx.new_path()
        ctx.arc(ex + ew * 0.40, ey - eh * 0.28, max(0.80, ew * 0.30), 0.0, math.pi * 2.0)
        ctx.fill()
        ctx.new_path()
        ctx.arc(ex - ew * 0.05, ey + eh * 0.25, max(0.42, ew * 0.15), 0.0, math.pi * 2.0)
        ctx.fill()

        # Expressive brow
        if mood in ("fierce", "roar"):
            mood_tilt = 0.34
        elif mood in ("guard", "charge"):
            mood_tilt = 0.22
        elif mood == "happy":
            mood_tilt = -0.16
        else:
            mood_tilt = -0.04
        ang = mood_tilt + brow_tilt
        set_col(ctx, brow_col)
        ctx.set_line_width(1.7 if mood in ("fierce", "roar", "charge") else 1.4)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.new_path()
        ctx.move_to(ex - ew * 0.95, ey - eh * 1.24 - math.sin(ang) * 1.6)
        ctx.line_to(ex + ew * 0.95, ey - eh * 1.24 + math.sin(ang) * 1.6)
        ctx.stroke()

    if eye_x_back is not None:
        draw_eye(eye_x_back, eye_y, eye_w * 0.92, eye_h, iris_col, -0.05)
    draw_eye(eye_x_front, eye_y, eye_w, eye_h, iris_col, 0.05)
    if extra_eyes:
        for ee in extra_eyes:
            draw_eye(ee["x"], ee["y"], ee.get("w", eye_w * 0.85), ee.get("h", eye_h * 0.85), ee.get("iris", iris_col))

    # Nose
    if nose_style == "pointed":
        set_col(ctx, skin)
        ctx.new_path()
        ctx.move_to(cx + rx * 0.72, nose_y - 2.3)
        ctx.line_to(cx + rx * 1.30, nose_y + 0.1)
        ctx.line_to(cx + rx * 0.76, nose_y + 2.0)
        ctx.close_path()
        ctx.fill_preserve()
        set_col(ctx, "#160d28", 0.82)
        ctx.set_line_width(1.0)
        ctx.stroke()
    elif nose_style == "broad":
        draw_ellipse(ctx, nose_x + 0.4, nose_y + 0.4, 2.5, 1.8, 0.1)
        set_col(ctx, shadow)
        ctx.fill()
    elif nose_style == "button":
        draw_ellipse(ctx, nose_x, nose_y + 0.5, 1.9, 1.35)
        set_col(ctx, shadow)
        ctx.fill()
        draw_ellipse(ctx, nose_x - 0.3, nose_y, 1.5, 1.1)
        set_col(ctx, skin)
        ctx.fill()

    # Mouth
    if mood == "roar":
        m_mode = "roar"
    elif mood == "charge":
        m_mode = "charge"
    elif mood == "fierce" and mouth_style != "smirk":
        m_mode = "battle"
    elif mood == "guard":
        m_mode = "guard"
    else:
        m_mode = ("battle" if mood == "fierce" else "grin") if mouth_style == "auto" else mouth_style
    mx = max(0.5, nose_x - 0.8)

    if m_mode == "guard":
        set_col(ctx, "#4c1d24")
        ctx.set_line_width(1.65)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.new_path()
        ctx.move_to(mx - 3.0, mouth_y + 0.3)
        ctx.line_to(mx + 3.2, mouth_y - 0.2)
        ctx.stroke()
    elif m_mode == "charge":
        draw_round_rect(ctx, mx - 3.8, mouth_y - 1.3, 7.6, 2.8, 1.2)
        set_col(ctx, "#ffffff")
        ctx.fill_preserve()
        set_col(ctx, "#4c1d24")
        ctx.set_line_width(1.1)
        ctx.stroke()
        ctx.new_path()
        ctx.move_to(mx - 1.5, mouth_y - 1.2)
        ctx.line_to(mx - 1.5, mouth_y + 1.4)
        ctx.move_to(mx + 1.5, mouth_y - 1.2)
        ctx.line_to(mx + 1.5, mouth_y + 1.4)
        ctx.stroke()
    elif m_mode == "roar":
        draw_ellipse(ctx, mx + 0.4, mouth_y + 0.6, 4.4, 3.3)
        set_col(ctx, "#881337")
        ctx.fill_preserve()
        set_col(ctx, "#160d28")
        ctx.set_line_width(1.0)
        ctx.stroke()
        draw_round_rect(ctx, mx - 3.0, mouth_y - 2.1, 6.8, 1.4, 0.6)
        set_col(ctx, "#ffffff")
        ctx.fill()
        draw_ellipse(ctx, mx + 0.4, mouth_y + 2.2, 2.4, 1.1)
        set_col(ctx, "#fb7185")
        ctx.fill()
    elif m_mode == "battle":
        draw_round_rect(ctx, mx - 3.6, mouth_y - 1.4, 7.2, 4.0, 1.8)
        set_col(ctx, "#881337")
        ctx.fill()
        draw_round_rect(ctx, mx - 3.0, mouth_y - 1.1, 6.0, 1.4, 0.6)
        set_col(ctx, "#ffffff")
        ctx.fill()
        draw_ellipse(ctx, mx + 0.4, mouth_y + 1.5, 2.0, 1.0)
        set_col(ctx, "#fb7185")
        ctx.fill()
    elif m_mode == "grin":
        set_col(ctx, "#881337")
        ctx.new_path()
        ctx.arc(mx, mouth_y - 0.6, 3.8, 0.0, math.pi)
        ctx.close_path()
        ctx.fill()
        set_col(ctx, "#ffffff")
        ctx.rectangle(mx - 3.1, mouth_y - 0.6, 6.2, 1.1)
        ctx.fill()
        set_col(ctx, "#fb7185")
        ctx.new_path()
        ctx.arc(mx, mouth_y + 1.8, 1.8, math.pi, math.pi * 2.0)
        ctx.fill()
    else:
        set_col(ctx, "#6b2737")
        ctx.set_line_width(1.55)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.new_path()
        ctx.arc(mx, mouth_y - 0.8, 3.3, 0.15, math.pi * 0.72)
        ctx.stroke()

    ctx.restore()


# ---------------------------------------------------------------------------
# Combat VFX & Pose Overlays (Crisp Flat-Cel Smears, Sparks, Barriers, Auras)
# ---------------------------------------------------------------------------

def draw_speed_lines(
    ctx: cairo.Context,
    x_start: float,
    y_center: float,
    length: float,
    spread_y: float,
    count: int,
    color: str,
    alpha: float = 0.92,
) -> None:
    """Draw crisp anime speed streaks."""
    ctx.save()
    set_col(ctx, color, alpha)
    ctx.set_line_width(2.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    for i in range(count):
        frac = (i / (count - 1)) - 0.5 if count > 1 else 0.0
        ly = y_center + frac * spread_y
        off = 0.0 if i % 2 == 0 else 7.0
        ctx.move_to(x_start + off, ly)
        ctx.line_to(x_start + length + off * 0.5, ly)
    ctx.stroke()
    ctx.restore()


def draw_crescent_slash(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    radius: float,
    start_a: float,
    end_a: float,
    outer_col: str,
    blade_col: str,
    edge_col: str = "#ffffff",
    thickness: float = 15.0,
) -> None:
    """Draw crisp opaque cel-shaded crescent weapon smear arc."""
    ctx.save()
    ccw = end_a < start_a
    mid_a = (start_a + end_a) * 0.5
    ix = -math.cos(mid_a) * (thickness * 0.55)
    iy = -math.sin(mid_a) * (thickness * 0.55)
    inner_r = max(6.0, radius - thickness * 0.45)

    def arc_fwd(x: float, y: float, r: float, a0: float, a1: float) -> None:
        if ccw:
            ctx.arc_negative(x, y, r, a0, a1)
        else:
            ctx.arc(x, y, r, a0, a1)

    def arc_rev(x: float, y: float, r: float, a0: float, a1: float) -> None:
        if ccw:
            ctx.arc(x, y, r, a0, a1)
        else:
            ctx.arc_negative(x, y, r, a0, a1)

    set_col(ctx, outer_col)
    ctx.new_path()
    arc_fwd(cx, cy, radius + thickness * 0.18, start_a, end_a)
    arc_rev(cx + ix * 1.1, cy + iy * 1.1, max(4.0, inner_r - 2.0), end_a, start_a)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, blade_col)
    ctx.new_path()
    arc_fwd(cx, cy, radius, start_a, end_a)
    arc_rev(cx + ix, cy + iy, inner_r, end_a, start_a)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, edge_col)
    ctx.set_line_width(2.2)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    arc_fwd(cx, cy, radius - 0.5, start_a + (end_a - start_a) * 0.08, end_a - (end_a - start_a) * 0.04)
    ctx.stroke()

    tip_x = cx + math.cos(end_a) * (radius - thickness * 0.06)
    tip_y = cy + math.sin(end_a) * (radius - thickness * 0.06)
    draw_cel_star_burst(ctx, tip_x, tip_y, max(8.0, thickness * 0.56), "#ffffff", blade_col, 4, end_a)
    ctx.restore()


def draw_spin_ribbon(ctx: cairo.Context, pivot_y: float, radius: float, spin_angle: float, color: str) -> None:
    """Draw curved acrobatic frontflip glow ribbon."""
    ctx.save()
    set_col(ctx, color)
    ctx.set_line_width(4.6)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.arc(0.0, pivot_y, radius, spin_angle - 0.5, spin_angle + 1.4)
    ctx.stroke()

    ctx.set_source_rgba(1.0, 1.0, 1.0, 1.0)
    ctx.set_line_width(2.0)
    ctx.new_path()
    ctx.arc(0.0, pivot_y, radius * 1.04, spin_angle - 0.2, spin_angle + 1.05)
    ctx.stroke()
    ctx.restore()


def draw_guard_barrier(ctx: cairo.Context, fid: str, bob: float) -> None:
    """Draw crisp cel-shaded energy guard buckler & rim shield arcs (clean hollow interior)."""
    pal = FUSION_PALETTES[fid]
    cy = -54.0 + bob
    ctx.save()
    # Forward-held hexagonal/circular cel energy buckler rim
    set_col(ctx, pal["primary"])
    ctx.set_line_width(4.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.arc(10.0, cy, 44.0, -math.pi * 0.42, math.pi * 0.42)
    ctx.stroke()

    set_col(ctx, pal["glow"])
    ctx.set_line_width(2.4)
    ctx.new_path()
    ctx.arc(10.0, cy, 40.0, -math.pi * 0.38, math.pi * 0.38)
    ctx.stroke()

    set_col(ctx, "#ffffff")
    ctx.set_line_width(1.6)
    ctx.new_path()
    ctx.arc(10.0, cy, 44.0, -math.pi * 0.30, -math.pi * 0.04)
    ctx.stroke()

    # Back counterbalance rim + diamond star glints
    set_col(ctx, pal["accent"])
    ctx.set_line_width(2.5)
    ctx.new_path()
    ctx.arc(-6.0, cy, 42.0, math.pi * 0.72, math.pi * 1.28)
    ctx.stroke()

    draw_cel_star_burst(ctx, 48.0, cy - 20.0, 8.5, "#ffffff", pal["glow"], 4, 0.2)
    draw_cel_star_burst(ctx, 50.0, cy + 16.0, 7.0, "#ffffff", pal["primary"], 4, 0.5)
    ctx.restore()


def draw_aura_back(ctx: cairo.Context, fid: str, p: PoseState) -> None:
    """Draw crisp flat-cel back-layer aura for windups, surge, and ultimate."""
    pal = FUSION_PALETTES[fid]
    cy = -54.0 + p.bob
    ctx.save()

    if p.is_overdrive:
        if p.is_charge:
            # U Surge Crouch-Charge: jagged ground shock ripples & coiled lightning rings
            set_col(ctx, "#fde047")
            ctx.set_line_width(3.0)
            draw_ellipse(ctx, 0.0, 0.0, 40.0, 7.5)
            ctx.stroke()
            set_col(ctx, "#f472b6")
            ctx.set_line_width(2.2)
            draw_ellipse(ctx, 0.0, 0.0, 52.0, 10.0)
            ctx.stroke()
            for side in (-1.0, 1.0):
                set_col(ctx, "#f472b6" if side < 0 else "#fde047")
                ctx.set_line_width(2.6)
                ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                ctx.new_path()
                ctx.move_to(side * 22.0, -6.0)
                ctx.line_to(side * 36.0, -32.0)
                ctx.line_to(side * 26.0, -52.0)
                ctx.line_to(side * 42.0, -82.0)
                ctx.stroke()
        else:
            # U Surge Roaring Power-Up: blazing curved anime cel flame tongues
            for i in range(5):
                rx = -32.0 + i * 16.0
                top_y = -114.0 - (i % 2) * 14.0
                bend = -8.0 if i < 2 else (8.0 if i > 2 else 2.0)
                set_col(ctx, "#f472b6" if i % 2 == 0 else "#fde047")
                ctx.new_path()
                ctx.move_to(rx - 6.0, 2.0)
                ctx.curve_to(rx - 9.0, -45.0, rx + bend - 4.0, -82.0, rx + bend * 0.6, top_y)
                ctx.curve_to(rx + bend + 5.0, -80.0, rx + 9.0, -42.0, rx + 6.0, 2.0)
                ctx.close_path()
                ctx.fill()
            set_col(ctx, "#fbcfe8")
            ctx.set_line_width(2.6)
            ctx.new_path()
            ctx.arc(0.0, cy, 48.0, math.pi * 0.65, math.pi * 2.35)
            ctx.stroke()

    elif p.is_ultimate:
        if p.is_charge:
            # V Ultimate Levitation Charge: crisp multi-ring cel mandala behind levitating fusion
            set_col(ctx, pal["glow"])
            ctx.set_line_width(3.4)
            ctx.new_path()
            ctx.arc(0.0, cy, 52.0, 0.0, math.pi * 2.0)
            ctx.stroke()
            set_col(ctx, pal["primary"])
            ctx.set_line_width(2.4)
            ctx.new_path()
            ctx.arc(0.0, cy, 41.0, 0.3, math.pi * 1.9)
            ctx.stroke()
            for k in range(8):
                a = k * math.pi / 4.0
                sx = math.cos(a) * 52.0
                sy = cy + math.sin(a) * 52.0
                draw_cel_star_burst(ctx, sx, sy, 8.0 if k % 2 == 0 else 5.5, "#ffffff", pal["accent"], 4, a)
        else:
            # V Ultimate Full-Power Release: grand radiant prism crest behind
            set_col(ctx, pal["glow"])
            ctx.set_line_width(3.5)
            ctx.new_path()
            ctx.arc(-4.0, cy, 52.0, math.pi * 0.55, math.pi * 1.45)
            ctx.stroke()
            set_col(ctx, pal["accent"])
            ctx.set_line_width(2.4)
            ctx.new_path()
            ctx.arc(-4.0, cy, 42.0, math.pi * 0.62, math.pi * 1.38)
            ctx.stroke()
            for k in range(5):
                a = math.pi * (0.65 + k * 0.175)
                draw_cel_star_burst(
                    ctx, -4.0 + math.cos(a) * 52.0, cy + math.sin(a) * 52.0,
                    7.5, "#ffffff", pal["primary"], 4, a,
                )

    elif p.is_windup:
        # K Windup / L Windup: coiled anticipation spiral arcs
        set_col(ctx, pal["glow"])
        ctx.set_line_width(2.8)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.new_path()
        ctx.arc(0.0, cy, 42.0, math.pi * 0.72, math.pi * 1.65)
        ctx.stroke()
        set_col(ctx, pal["primary"])
        ctx.set_line_width(2.2)
        ctx.new_path()
        ctx.arc(0.0, cy, 34.0, math.pi * 0.90, math.pi * 1.80)
        ctx.stroke()

    ctx.restore()


def draw_aura_front(ctx: cairo.Context, fid: str, p: PoseState) -> None:
    """Draw foreground cel VFX bursts for run, guard, windups, skills, surge, and ultimate."""
    pal = FUSION_PALETTES[fid]
    bob = p.bob
    strike = max(0.0, p.strike)
    ctx.save()

    if p.anim == "run":
        draw_speed_lines(ctx, -64.0, -38.0 + bob, 26.0, 34.0, 4, "#38bdf8", 0.90)
        ctx.restore()
        return

    if p.is_overdrive:
        if p.is_charge:
            for sx, sy, r, col in (
                (-30.0, -68.0 + bob, 7.5, "#fde047"),
                (30.0, -64.0 + bob, 8.0, "#f472b6"),
                (0.0, -102.0 + bob, 7.0, "#ffffff"),
            ):
                draw_cel_star_burst(ctx, sx, sy, r, "#ffffff", col, 4, 0.25)
        else:
            for sx, sy, r, col in (
                (-34.0, -86.0 + bob, 8.5, "#fde047"),
                (34.0, -80.0 + bob, 9.5, "#f472b6"),
                (-28.0, -24.0 + bob, 7.0, "#ffffff"),
                (34.0, -30.0 + bob, 8.0, "#fbcfe8"),
            ):
                draw_cel_star_burst(ctx, sx, sy, r, "#ffffff", col, 4, 0.3)
        ctx.restore()
        return

    if p.anim == "guard":
        draw_guard_barrier(ctx, fid, bob)
        ctx.restore()
        return

    if p.is_windup:
        if p.anim == "l_windup":
            for idx, col in enumerate((pal["primary"], pal["glow"], pal["accent"])):
                set_col(ctx, col)
                ctx.set_line_width(2.6)
                ctx.set_line_cap(cairo.LINE_CAP_ROUND)
                ctx.new_path()
                ctx.arc(0.0, -54.0 + bob, 36.0 + idx * 6.0, -0.35 + idx * 0.4, 1.35 + idx * 0.3)
                ctx.stroke()
            draw_cel_star_burst(ctx, -18.0, -90.0 + bob, 11.0, "#ffffff", pal["glow"], 5, 0.2)
        else:
            draw_cel_star_burst(ctx, -24.0, -56.0 + bob, 10.5, "#ffffff", pal["glow"], 4, 0.4)
        ctx.restore()
        return

    if p.is_ultimate and p.is_charge:
        for sx, sy, r, col in (
            (-34.0, -96.0 + bob, 9.0, pal["glow"]),
            (36.0, -92.0 + bob, 9.5, pal["accent"]),
            (0.0, -118.0 + bob, 11.5, "#ffffff"),
        ):
            draw_cel_star_burst(ctx, sx, sy, r, "#ffffff", col, 5, 0.15)
        ctx.restore()
        return

    if p.anim not in ("attack", "k_special", "l_skill", "ultimate"):
        ctx.restore()
        return

    is_ult = p.anim == "ultimate"
    is_l = p.anim in ("l_skill", "ultimate")
    is_k = p.anim == "k_special"
    combo = p.combo_step

    if fid == "smoky":
        cx = 36.0 + strike * 16.0
        cy = -42.0 + bob
        set_col(ctx, "#a855f7")
        ctx.set_line_width(4.8 if is_l else 3.6)
        ctx.new_path()
        ctx.arc(cx, cy, (42.0 if is_l else 32.0) + strike * 6.0, 0.0, math.pi * 1.65)
        ctx.stroke()
        set_col(ctx, "#fb923c")
        ctx.set_line_width(2.6)
        ctx.new_path()
        ctx.arc(cx, cy, (30.0 if is_l else 22.0) + strike * 5.0, 0.9, math.pi * 2.2)
        ctx.stroke()
        if is_l:
            set_col(ctx, "#e9d5ff")
            ctx.set_line_width(2.2)
            for fl in (-14.0, -34.0, -54.0, -74.0):
                draw_ellipse(ctx, cx, fl + bob, 18.0 + (-fl) * 0.28, 5.5)
                ctx.stroke()
        draw_cel_star_burst(ctx, cx + 20.0, cy, 16.0 if is_ult else (14.0 if is_l else 11.0), "#ffffff", "#fde047", 5, 0.4)

    elif fid == "rainbow2":
        colors = ("#f43f5e", "#fb923c", "#facc15", "#4ade80", "#38bdf8", "#a855f7")
        s_a = -math.pi * 0.56 if (p.anim == "attack" and combo == 0) else -math.pi * 0.44
        e_a = math.pi * 0.24 if (p.anim == "attack" and combo == 0) else math.pi * 0.48
        for idx, c in enumerate(colors):
            set_col(ctx, c)
            ctx.set_line_width(3.4 if is_l else 2.4)
            ctx.new_path()
            ctx.arc(24.0 + strike * 10.0, -54.0 + bob, (36.0 if is_l else 26.0) + idx * 3.2, s_a, e_a)
            ctx.stroke()
        if is_l or is_k:
            beam_len = 76.0 if is_ult else (66.0 if is_l else 54.0)
            bands = ("#f43f5e", "#facc15", "#ffffff", "#38bdf8", "#a855f7")
            for b, bcol in enumerate(bands):
                yt = -69.0 + b * 6.5
                set_col(ctx, bcol)
                ctx.new_path()
                ctx.move_to(38.0, -54.0 + bob)
                ctx.line_to(38.0 + beam_len, yt + bob)
                ctx.line_to(38.0 + beam_len, yt + 6.5 + bob)
                ctx.close_path()
                ctx.fill()
        star_y = -68.0 + bob if (p.anim == "attack" and combo == 0) else -54.0 + bob
        draw_cel_star_burst(ctx, 60.0 + strike * 10.0, star_y, 16.0 if is_ult else (14.0 if is_l else 11.0), "#ffffff", "#fde047", 5, 0.3)

    elif fid == "sunstone":
        cr_x = 46.0 + strike * 12.0
        cr_y = -46.0 + bob
        cr_r = 30.0 if is_l else 22.0
        set_col(ctx, "#fde047")
        ctx.set_line_width(3.0)
        ctx.new_path()
        ctx.arc(cr_x, cr_y, cr_r * 1.32, 0.0, math.pi * 2.0)
        ctx.stroke()
        set_col(ctx, "#ea580c")
        ctx.new_path()
        for s in range(16):
            a = s * math.pi / 8.0 + 0.2
            rad = cr_r * (1.30 if s % 2 == 0 else 0.62)
            px, py = cr_x + math.cos(a) * rad, cr_y + math.sin(a) * rad
            if s == 0:
                ctx.move_to(px, py)
            else:
                ctx.line_to(px, py)
        ctx.close_path()
        ctx.fill()
        set_col(ctx, "#fde047")
        ctx.new_path()
        for s in range(12):
            a = s * math.pi / 6.0 - 0.1
            rad = cr_r * (0.90 if s % 2 == 0 else 0.42)
            px, py = cr_x + math.cos(a) * rad, cr_y + math.sin(a) * rad
            if s == 0:
                ctx.move_to(px, py)
            else:
                ctx.line_to(px, py)
        ctx.close_path()
        ctx.fill()
        draw_cel_star_burst(ctx, cr_x + 10.0, cr_y - 4.0, 15.0 if is_ult else 11.5, "#ffffff", "#fde047", 5, 0.2)

    elif fid == "sugilite":
        s_a = math.pi * 0.46 if combo % 2 == 1 else -math.pi * 0.65
        e_a = -math.pi * 0.56 if combo % 2 == 1 else math.pi * 0.46
        draw_crescent_slash(ctx, 30.0 + strike * 10.0, -44.0 + bob, 62.0 if is_l else 50.0, s_a, e_a, "#7e22ce", "#9333ea", "#e9d5ff", 18.0)
        set_col(ctx, "#fde047")
        ctx.set_line_width(2.5)
        ctx.new_path()
        ctx.move_to(24.0, -72.0 + bob)
        ctx.line_to(46.0 + strike * 10.0, -46.0 + bob)
        ctx.line_to(38.0 + strike * 8.0, -26.0 + bob)
        ctx.line_to(62.0 + strike * 10.0, -8.0 + bob)
        ctx.stroke()
        if is_l or is_k:
            set_col(ctx, "#c084fc")
            ctx.set_line_width(2.8)
            draw_ellipse(ctx, 44.0, -2.0, 40.0, 9.0)
            ctx.stroke()

    elif fid == "sardonyx":
        if is_l:
            set_col(ctx, "#fde047")
            ctx.set_line_width(2.4)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            for rx_end in (24.0, 52.0, 78.0):
                ctx.new_path()
                ctx.move_to(48.0, -112.0 + bob)
                ctx.line_to(rx_end, -18.0 + bob)
                ctx.stroke()
        s_a = math.pi * 0.44 if combo % 2 == 1 else -math.pi * 0.68
        e_a = -math.pi * 0.54 if combo % 2 == 1 else math.pi * 0.40
        draw_crescent_slash(ctx, 28.0 + strike * 10.0, -50.0 + bob, 58.0 if is_l else 48.0, s_a, e_a, "#fb923c", "#fb7185", "#fde047", 16.0)
        draw_cel_star_burst(ctx, 58.0 + strike * 10.0, -58.0 + bob, 15.0 if is_l else 11.5, "#ffffff", "#fde047", 4, 0.2)
        draw_cel_star_burst(ctx, 42.0, -84.0 + bob, 10.0, "#ffffff", "#fb7185", 4, 0.5)

    elif fid == "malachite":
        s_a = math.pi * 0.44 if combo % 2 == 1 else -math.pi * 0.58
        e_a = -math.pi * 0.52 if combo % 2 == 1 else math.pi * 0.46
        draw_crescent_slash(ctx, 30.0 + strike * 10.0, -48.0 + bob, 60.0 if is_l else 48.0, s_a, e_a, "#2dd4bf", "#0d9488", "#ccfbf1", 17.0)
        for i in range(3 if is_l else 2):
            ix = 42.0 + strike * 10.0 + i * 12.0
            ih = 22.0 + (i % 2) * 14.0
            set_col(ctx, "#bae6fd")
            ctx.new_path()
            ctx.move_to(ix - 5.5, -2.0)
            ctx.line_to(ix, -2.0 - ih)
            ctx.line_to(ix + 5.5, -2.0)
            ctx.close_path()
            ctx.fill_preserve()
            set_col(ctx, "#0f766e")
            ctx.set_line_width(1.4)
            ctx.stroke()
        draw_cel_star_burst(ctx, 62.0 + strike * 10.0, -48.0 + bob, 15.0 if is_l else 11.5, "#ffffff", "#2dd4bf", 4, 0.3)

    elif fid == "rainbowClassic":
        s_a = math.pi * 0.46 if combo % 2 == 1 else -math.pi * 0.54
        e_a = -math.pi * 0.52 if combo % 2 == 1 else math.pi * 0.46
        draw_crescent_slash(ctx, 26.0 + strike * 10.0, -52.0 + bob, 54.0 if is_l else 44.0, s_a, e_a, "#fbcfe8", "#f472b6", "#ffffff", 15.0)
        for idx, pcol in enumerate(("#f472b6", "#fde047", "#38bdf8")):
            set_col(ctx, pcol)
            ctx.set_line_width(2.4)
            ctx.new_path()
            ctx.arc(24.0 + strike * 8.0, -52.0 + bob, 28.0 + idx * 6.5, -math.pi * 0.38, math.pi * 0.38)
            ctx.stroke()
        draw_cel_star_burst(ctx, 58.0 + strike * 10.0, -52.0 + bob, 15.0 if is_l else 11.0, "#ffffff", "#f472b6", 5, 0.4)

    ctx.restore()


# ---------------------------------------------------------------------------
# The 7 Canon Fusion Character Rig Renderers
# ---------------------------------------------------------------------------

def draw_smoky_quartz(ctx: cairo.Context, p: PoseState) -> None:
    """Render Smoky Quartz (Steven + Amethyst) with 2-bone knee-bent legs & star yo-yos."""
    bob = p.bob
    strike = p.strike
    sw_x = p.hair_sway_x * 0.85
    sw_y = p.hair_sway_y * 0.45

    # 1. Back tousled chocolate-brown curls
    set_col(ctx, "#291c19")
    ctx.new_path()
    ctx.move_to(6.0, -96.0 + bob)
    ctx.curve_to(-15.0, -102.0 + bob, -30.0 + sw_x * 0.5, -88.0 + bob, -28.0 + sw_x * 0.8, -68.0 + bob + sw_y)
    ctx.curve_to(-34.0 + sw_x, -55.0 + bob + sw_y, -23.0 + sw_x, -44.0 + bob + sw_y, -13.0 + sw_x * 0.7, -47.0 + bob)
    ctx.line_to(9.0, -70.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#160d28")
    ctx.set_line_width(1.5)
    ctx.stroke()

    draw_ellipse(ctx, -13.0 + sw_x * 0.35, -80.0 + bob, 7.5, 4.2, -0.45)
    set_col(ctx, "#4a322c")
    ctx.fill()

    # 2. Articulated 2-bone legs: denim shorts w/ frayed lavender cuffs + dark tights + white sneakers
    def draw_leg(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -32.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 4.0, 15.0, 15.0, 1.0)
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 7.2, 5.8, "#1e3a8a" if darken else "#2563eb", "#172554", 1)
        # Frayed lavender denim cuff around knee
        ctx.save()
        ctx.translate(kx, ky)
        ctx.rotate(math.atan2(ky - hy, kx - hx) - math.pi * 0.5)
        set_col(ctx, "#c4b5fd")
        ctx.new_path()
        ctx.move_to(-6.5, -1.0)
        ctx.line_to(-3.0, 2.5)
        ctx.line_to(0.0, -0.6)
        ctx.line_to(3.2, 2.6)
        ctx.line_to(6.5, -1.0)
        ctx.close_path()
        ctx.fill()
        ctx.restore()
        # Lower dark tight shin + slip-on sneaker
        draw_cel_tapered_limb(ctx, kx, ky, fx, fy - 4.5, 4.6, 3.8, "#18181b", "#09090b", 1)
        draw_cel_boot(ctx, fx + 0.5, fy, 10.0, 5.8, "#f8fafc", "#18181b", None, rot * 0.45)

    draw_leg(-6.5, -8.5 + p.leg_back_x, p.leg_back_y, p.leg_back_rot, True)
    draw_leg(6.5, 8.5 + p.leg_front_x, p.leg_front_y, p.leg_front_rot, False)

    # 3. Exposed midriff w/ Rose navel gem + cropped dark tee w/ red-orange keyhole cutout
    draw_ellipse(ctx, 0.0, -32.0 + bob, 14.2, 6.2)
    set_col(ctx, "#8b797d")
    ctx.fill_preserve()
    set_col(ctx, "#160d28", 0.85)
    ctx.set_line_width(1.25)
    ctx.stroke()
    # Rose navel gem
    draw_ellipse(ctx, 1.5, -33.0 + bob, 3.4, 3.4)
    set_col(ctx, "#f472b6")
    ctx.fill_preserve()
    set_col(ctx, "#831843")
    ctx.set_line_width(1.0)
    ctx.stroke()
    draw_mini_star(ctx, 1.5, -33.0 + bob, 2.0, "#fce7f3")

    set_col(ctx, "#18181b")
    ctx.new_path()
    ctx.move_to(-17.0, -66.0 + bob)
    ctx.curve_to(-6.0, -69.0 + bob, 6.0, -69.0 + bob, 17.0, -66.0 + bob)
    ctx.curve_to(18.0, -51.0 + bob, 16.0, -40.0 + bob, 13.5, -35.5 + bob)
    ctx.curve_to(4.0, -33.5 + bob, -4.0, -33.5 + bob, -13.5, -35.5 + bob)
    ctx.curve_to(-16.0, -41.0 + bob, -18.0, -53.0 + bob, -17.0, -66.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#ef4444")
    ctx.set_line_width(2.0)
    ctx.stroke()

    # Keyhole cutout + Amethyst chest gem
    draw_ellipse(ctx, 0.5, -57.0 + bob, 9.2, 4.4)
    set_col(ctx, "#ef4444")
    ctx.set_line_width(2.6)
    ctx.stroke()
    draw_ellipse(ctx, 0.5, -57.0 + bob, 10.6, 5.4)
    set_col(ctx, "#f59e0b")
    ctx.set_line_width(1.6)
    ctx.stroke()
    draw_ellipse(ctx, 0.5, -57.0 + bob, 7.6, 3.3)
    set_col(ctx, "#8b797d")
    ctx.fill()
    draw_ellipse(ctx, 1.5, -57.0 + bob, 3.2, 3.2)
    set_col(ctx, "#a855f7")
    ctx.fill_preserve()
    set_col(ctx, "#4c1d95")
    ctx.set_line_width(1.0)
    ctx.stroke()

    # 4. Neck, face, freckles, fang smile, and tousled bangs covering right eye
    draw_cel_tapered_limb(ctx, 0.0, -65.0 + bob, 0.5, -72.0 + bob, 5.2, 4.6, "#8b797d", "#6d5c60", 1)
    draw_cel_face(
        ctx, cx=0.5, cy=-81.0 + bob, rx=14.0, ry=13.4,
        skin="#8b797d", shadow="#6d5c60",
        eye_y=-81.5 + bob, eye_x_back=-2.4, eye_x_front=6.6, eye_w=3.0, eye_h=3.4,
        iris_col="#1e102d", brow_col="#18181b",
        nose_style="button", nose_x=4.5, nose_y=-78.0 + bob,
        mouth_y=-73.5 + bob, mouth_style="auto",
        mood=p.mood, is_overdrive=p.is_overdrive,
    )

    set_col(ctx, "#fde68a", 0.85)
    for fx, fy in ((-5.5, -77.0), (-3.2, -76.0), (8.5, -77.5), (10.6, -76.0)):
        ctx.new_path()
        ctx.arc(fx, fy + bob, 0.95, 0.0, math.pi * 2.0)
        ctx.fill()

    set_col(ctx, "#ffffff")
    ctx.new_path()
    ctx.move_to(4.2, -73.8 + bob)
    ctx.line_to(6.2, -73.8 + bob)
    ctx.line_to(5.2, -71.4 + bob)
    ctx.close_path()
    ctx.fill()

    # Front curls (swooping over back eye like canon Smoky!)
    set_col(ctx, "#291c19")
    ctx.new_path()
    ctx.move_to(-14.5, -77.0 + bob)
    ctx.curve_to(-18.0, -96.0 + bob, -3.0, -102.0 + bob, 9.0, -97.0 + bob)
    ctx.curve_to(17.0, -94.0 + bob, 17.0, -84.0 + bob, 13.0, -78.5 + bob)
    ctx.curve_to(9.0, -85.0 + bob, 3.0, -88.0 + bob, -2.0, -82.0 + bob)
    ctx.curve_to(-6.0, -76.5 + bob, -11.5, -79.0 + bob, -14.5, -77.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#160d28")
    ctx.set_line_width(1.5)
    ctx.stroke()

    draw_ellipse(ctx, -1.0, -93.5 + bob, 7.2, 2.5, -0.1)
    set_col(ctx, "#5c3f38")
    ctx.fill()

    # 5. Three articulated arms + giant star yo-yos
    def draw_yoyo(yx: float, yy: float, r: float, ang: float) -> None:
        ctx.save()
        ctx.translate(yx, yy)
        ctx.rotate(ang)
        set_col(ctx, "#fb923c")
        ctx.set_line_width(1.6)
        ctx.new_path()
        ctx.arc(0.0, 0.0, r + 2.5, 0.2, math.pi * 1.35)
        ctx.stroke()

        set_col(ctx, "#78350f")
        ctx.new_path()
        ctx.arc(0.0, 0.0, r, 0.0, math.pi * 2.0)
        ctx.fill_preserve()
        set_col(ctx, "#291c19")
        ctx.set_line_width(1.8)
        ctx.stroke()

        set_col(ctx, "#d97706")
        ctx.set_line_width(1.3)
        ctx.new_path()
        ctx.arc(0.0, 0.0, r * 0.78, 0.0, math.pi * 2.0)
        ctx.stroke()

        set_col(ctx, "#b45309")
        ctx.new_path()
        ctx.arc(-r * 0.22, -r * 0.22, r * 0.44, 0.0, math.pi * 2.0)
        ctx.fill()

        draw_mini_star(ctx, 0.0, 0.0, r * 0.58, "#fef3c7")
        set_col(ctx, "#ffffff")
        ctx.new_path()
        ctx.arc(-r * 0.25, -r * 0.28, r * 0.14, 0.0, math.pi * 2.0)
        ctx.fill()
        ctx.restore()

    sw_b = p.arm_swing_b * 12.0
    sw_f = p.arm_swing_f * 12.0
    is_cyc = p.action_type == "skill"
    is_bar = p.action_type == "throw"
    rear_whip = 18.0 if is_cyc else (max(0.0, strike) * 20.0 if is_bar else 0.0)
    roar_lift = -18.0 if p.mood == "roar" or p.is_charge and p.is_ultimate else 0.0

    yo1x = -29.0 - sw_b + rear_whip
    yo1y = -60.0 + bob - (12.0 if is_cyc else 0.0) + roar_lift
    draw_articulated_arm(
        ctx, -14.0, -61.0 + bob,
        -22.0 - sw_b * 0.4 + rear_whip * 0.4, -68.0 + bob + roar_lift * 0.5,
        yo1x, yo1y, "#18181b", "#8b797d", 7.4, 5.8, "#8b797d", 4.3,
    )
    draw_yoyo(yo1x, yo1y, 9.2, p.time_phase * 2.2)

    yo2x = -24.0 + sw_f * 0.8 + (max(0.0, strike) * 24.0 if is_bar else -rear_whip * 0.5)
    yo2y = -36.0 + bob + roar_lift * 0.4
    draw_articulated_arm(
        ctx, -14.0, -56.0 + bob,
        -20.0 + sw_f * 0.4 + rear_whip * 0.3, -48.0 + bob,
        yo2x, yo2y, "#18181b", "#8b797d", 7.0, 5.4, "#8b797d", 4.1,
    )
    draw_yoyo(yo2x, yo2y, 9.4, -p.time_phase * 2.0)

    yoyo_reach = 34.0 + strike * 32.0
    yoyo_y = -41.0 + bob - strike * 7.0 + roar_lift * 0.8
    hand_x = 14.0 + strike * 14.0
    hand_y = -50.0 + bob - strike * 4.0 + roar_lift * 0.8
    draw_articulated_arm(
        ctx, 13.0, -60.0 + bob,
        16.0 + strike * 8.0, -54.0 + bob + roar_lift * 0.4,
        hand_x, hand_y, "#ef4444", "#8b797d", 7.5, 6.2, "#8b797d", 4.6,
    )

    for w, col in ((4.2, "#fde047"), (2.2, "#d97706")):
        set_col(ctx, col)
        ctx.set_line_width(w)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.new_path()
        ctx.move_to(hand_x, hand_y)
        ctx.curve_to(
            hand_x + strike * 8.0, -50.0 + bob,
            (hand_x + yoyo_reach) * 0.5 + strike * 8.0, -49.0 + bob,
            yoyo_reach, yoyo_y,
        )
        ctx.stroke()

    draw_yoyo(yoyo_reach, yoyo_y, 13.8, p.time_phase * 2.8)


def draw_rainbow_quartz_2(ctx: cairo.Context, p: PoseState) -> None:
    """Render Rainbow Quartz 2.0 (Steven + Pearl) matching canon proportions, cropped blazer, and parasol."""
    bob = p.bob
    strike = p.strike
    sw_x = p.hair_sway_x * 0.82
    sw_y = p.hair_sway_y * 0.45

    # 1. Back voluminous lilac-periwinkle curls framing the neck & shoulders
    set_col(ctx, "#8e7ab5")
    ctx.new_path()
    ctx.move_to(-2.0, -104.0 + bob)
    ctx.curve_to(-20.0 + sw_x * 0.3, -106.0 + bob, -26.0 + sw_x * 0.7, -92.0 + bob, -22.0 + sw_x * 0.8, -77.0 + bob + sw_y)
    ctx.curve_to(-18.0 + sw_x * 0.5, -72.0 + bob + sw_y, -8.0, -73.0 + bob, -2.0, -78.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#312e81")
    ctx.set_line_width(1.35)
    ctx.stroke()

    # Soft periwinkle cheek-curl on back side
    set_col(ctx, "#a78bfa")
    ctx.new_path()
    ctx.move_to(-6.0, -98.0 + bob)
    ctx.curve_to(-18.0 + sw_x * 0.3, -95.0 + bob, -19.0 + sw_x * 0.5, -80.0 + bob, -11.0 + sw_x * 0.4, -77.0 + bob)
    ctx.curve_to(-5.0, -79.0 + bob, -4.0, -88.0 + bob, -6.0, -98.0 + bob)
    ctx.close_path()
    ctx.fill()

    # 2. Long slender articulated legs: blue jeans, cuffed periwinkle hems, tall pastel-pink boots
    # Denim pelvis/hip brief so thighs connect seamlessly without a gap
    draw_ellipse(ctx, 0.5, -45.5 + bob, 9.2, 4.2)
    set_col(ctx, "#1e40af")
    ctx.fill_preserve()
    set_col(ctx, "#160d28")
    ctx.set_line_width(1.2)
    ctx.stroke()

    def draw_leg(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -46.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 2.0, 23.0, 24.0, 1.0)
        # Rolled blue jeans thigh
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 5.8, 4.7, "#1e40af" if darken else "#2563eb", "#172554", 1)
        # Cuffed periwinkle jean hem at knee
        ctx.save()
        ctx.translate(kx, ky)
        ctx.rotate(math.atan2(fy - ky, fx - kx) - math.pi * 0.5)
        draw_round_rect(ctx, -5.6, -2.8, 11.2, 5.2, 2.5)
        set_col(ctx, "#94a3b8" if darken else "#a5b4fc")
        ctx.fill_preserve()
        set_col(ctx, "#160d28")
        ctx.set_line_width(1.15)
        ctx.stroke()
        ctx.restore()
        # Tall pastel-pink boot shaft + foot
        draw_cel_tapered_limb(ctx, kx, ky + 1.0, fx, fy - 4.0, 4.8, 4.0, "#f472b6" if darken else "#f9a8d4", "#db2777", 1)
        draw_cel_boot(ctx, fx + 0.5, fy, 10.2, 7.0, "#f472b6" if darken else "#f9a8d4", "#ec4899", None, rot * 0.45)

    draw_leg(-5.0, -7.0 + p.leg_back_x, p.leg_back_y, p.leg_back_rot, True)
    draw_leg(5.5, 7.5 + p.leg_front_x, p.leg_front_y, p.leg_front_rot, False)

    # 3. Exposed pastel-pink midriff w/ oval Rose navel gem + cropped mint blazer over red star tee
    set_col(ctx, "#f9b4d0")
    ctx.new_path()
    ctx.move_to(-10.0, -55.0 + bob)
    ctx.line_to(10.0, -55.0 + bob)
    ctx.curve_to(10.5, -48.0 + bob, 9.5, -44.0 + bob, 8.5, -43.0 + bob)
    ctx.curve_to(3.0, -41.5 + bob, -3.0, -41.5 + bob, -8.5, -43.0 + bob)
    ctx.curve_to(-9.5, -44.0 + bob, -10.5, -48.0 + bob, -10.0, -55.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#160d28")
    ctx.set_line_width(1.25)
    ctx.stroke()

    # Oval Pink Diamond / Rose Quartz navel gem
    draw_ellipse(ctx, 1.0, -48.0 + bob, 2.7, 3.6)
    set_col(ctx, "#f472b6")
    ctx.fill_preserve()
    set_col(ctx, "#9d174d")
    ctx.set_line_width(1.0)
    ctx.stroke()
    draw_ellipse(ctx, 0.5, -49.0 + bob, 1.1, 1.5)
    set_col(ctx, "#fce7f3")
    ctx.fill()

    # Red Steven tee inside the cropped blazer
    set_col(ctx, "#f43f5e")
    ctx.new_path()
    ctx.move_to(-7.5, -73.0 + bob)
    ctx.line_to(7.5, -73.0 + bob)
    ctx.line_to(6.8, -53.5 + bob)
    ctx.line_to(-6.8, -53.5 + bob)
    ctx.close_path()
    ctx.fill()
    draw_mini_star(ctx, 1.2, -62.5 + bob, 5.2, "#fde047")

    # Cropped seafoam-mint blazer (two open panels ending at waist -52, NOT covering midriff!)
    set_col(ctx, "#6ee7b7")
    ctx.new_path()
    ctx.move_to(-12.5, -74.0 + bob)
    ctx.line_to(-5.0, -74.0 + bob)
    ctx.line_to(-4.2, -52.5 + bob)
    ctx.line_to(-12.8, -53.0 + bob)
    ctx.close_path()
    ctx.move_to(12.5, -74.0 + bob)
    ctx.line_to(5.0, -74.0 + bob)
    ctx.line_to(5.0, -52.5 + bob)
    ctx.line_to(12.8, -53.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#0f3d3e")
    ctx.set_line_width(1.4)
    ctx.stroke()

    # Cel shadow on left side of blazer + pointed light-mint lapels
    set_col(ctx, "#2dd4bf")
    ctx.new_path()
    ctx.move_to(-12.5, -74.0 + bob)
    ctx.line_to(-8.0, -74.0 + bob)
    ctx.line_to(-8.0, -52.8 + bob)
    ctx.line_to(-12.8, -53.0 + bob)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#a7f3d0")
    ctx.new_path()
    ctx.move_to(-10.0, -74.0 + bob)
    ctx.line_to(-3.8, -62.0 + bob)
    ctx.line_to(-8.5, -59.5 + bob)
    ctx.close_path()
    ctx.move_to(10.0, -74.0 + bob)
    ctx.line_to(4.2, -62.0 + bob)
    ctx.line_to(8.8, -59.5 + bob)
    ctx.close_path()
    ctx.fill()

    # 4. Slender neck, 4-eyed pastel face, Pearl forehead gem, sweeping lavender crest hair
    draw_cel_tapered_limb(ctx, 0.0, -72.0 + bob, 0.5, -79.0 + bob, 3.3, 2.9, "#f9b4d0", "#e88fb5", 1)
    draw_cel_face(
        ctx, cx=0.5, cy=-89.0 + bob, rx=11.4, ry=12.4,
        skin="#f9b4d0", shadow="#e88fb5",
        eye_y=-85.8 + bob, eye_x_back=-2.0, eye_x_front=5.4, eye_w=2.15, eye_h=2.45,
        iris_col="#0284c7", brow_col="#5b21b6",
        nose_style="pointed", nose_x=5.2, nose_y=-86.6 + bob,
        mouth_y=-79.8 + bob, mouth_style="grin",
        mood=p.mood,
        gem_forehead={"col": "#f8fafc", "x": 1.2, "y": -97.0 + bob, "w": 2.4, "h": 3.1},
        extra_eyes=[
            {"x": -2.4, "y": -91.5 + bob, "w": 2.05, "h": 2.25, "iris": "#38bdf8"},
            {"x": 5.8, "y": -91.5 + bob, "w": 2.05, "h": 2.25, "iris": "#38bdf8"},
        ],
        is_overdrive=p.is_overdrive,
    )

    # Canon Rainbow 2.0 swooping lavender & periwinkle hair crest + side curls
    set_col(ctx, "#8e7ab5")
    ctx.new_path()
    ctx.move_to(-13.5, -91.0 + bob)
    ctx.curve_to(-18.5, -104.0 + bob, -6.0, -114.0 + bob, 8.0, -108.0 + bob)
    ctx.curve_to(14.5, -105.0 + bob, 14.5, -97.5 + bob, 10.5, -96.5 + bob)
    ctx.curve_to(5.0, -98.5 + bob, 0.0, -98.5 + bob, -5.0, -94.0 + bob)
    ctx.curve_to(-8.0, -89.0 + bob, -7.5, -80.0 + bob, -13.0, -80.0 + bob)
    ctx.curve_to(-16.5, -83.0 + bob, -16.0, -88.0 + bob, -13.5, -91.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#312e81")
    ctx.set_line_width(1.45)
    ctx.stroke()

    # Smooth periwinkle wave highlight on top crest + lavender side curl highlight
    set_col(ctx, "#93c5fd")
    ctx.new_path()
    ctx.move_to(-11.0, -98.0 + bob)
    ctx.curve_to(-7.0, -109.0 + bob, 5.0, -110.0 + bob, 10.5, -103.5 + bob)
    ctx.curve_to(4.0, -105.5 + bob, -4.0, -103.0 + bob, -11.0, -98.0 + bob)
    ctx.close_path()
    ctx.fill()

    draw_ellipse(ctx, -11.5, -86.0 + bob, 2.2, 4.4, 0.2)
    set_col(ctx, "#c4b5fd")
    ctx.fill()

    # 5. Slender arms + Rainbow Parasol
    sw_b = p.arm_swing_b * 11.0
    sw_f = p.arm_swing_f * 11.0
    is_rocket = p.action_type == "throw"
    is_shoot = p.action_type in ("punch", "throw", "skill")
    rear_fl = max(0.0, strike) * 14.0 if is_shoot else 0.0
    roar_lift = -18.0 if p.mood == "roar" or (p.is_charge and p.is_ultimate) else 0.0

    draw_articulated_arm(
        ctx, -11.0, -69.0 + bob,
        -19.0 - sw_b * 0.45 - rear_fl * 0.35, -66.0 + bob - rear_fl * 0.4 + roar_lift * 0.5,
        -25.0 - sw_b - rear_fl, -55.0 + bob + sw_b * 0.35 - rear_fl + roar_lift,
        "#2dd4bf", "#f9b4d0", 5.6, 4.3, "#f9b4d0", 3.6,
    )

    hand_x = 12.5 + strike * 16.0 + sw_f * 0.45
    hand_y = -58.0 + bob - strike * 5.0 - (10.0 if is_rocket else 0.0) + sw_f * 0.3 + roar_lift * 0.7
    draw_articulated_arm(
        ctx, 11.0, -69.0 + bob,
        14.0 + strike * 7.5 + sw_f * 0.2, -62.0 + bob + roar_lift * 0.3,
        hand_x, hand_y,
        "#5eead4", "#f9b4d0", 5.8, 4.5, "#f9b4d0", 3.9,
    )

    # Rainbow Parasol! Closed/poised in idle/run, open radiant 6-color canopy in skills/attacks!
    ctx.save()
    ctx.translate(hand_x, hand_y)
    if p.is_windup and is_rocket:
        angle = -0.58
    elif is_rocket:
        angle = 0.24 + max(0.0, strike) * 0.25
    elif p.action_type == "punch":
        angle = 0.92 if p.combo_step == 0 else (math.pi * 0.50 + max(0.0, strike) * 0.10)
    elif is_shoot:
        angle = math.pi * 0.42 + max(0.0, strike) * 0.14
    elif p.is_shielding:
        angle = 0.78
    elif p.mood == "roar" or p.is_charge:
        angle = 0.74
    else:
        # Stylish Mary-Poppins slant forward/up
        angle = 0.58 + p.arm_swing_f * 0.14
    ctx.rotate(angle)

    # Sleek shaft + curved hot-pink handle
    draw_round_rect(ctx, -1.8, -56.0, 3.6, 68.0, 1.8)
    set_col(ctx, "#f8fafc")
    ctx.fill_preserve()
    set_col(ctx, "#475569")
    ctx.set_line_width(1.0)
    ctx.stroke()

    set_col(ctx, "#ec4899")
    ctx.set_line_width(2.6)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.arc(-4.0, 12.0, 4.8, 0.0, math.pi)
    ctx.stroke()

    colors = ("#f43f5e", "#fb923c", "#facc15", "#4ade80", "#38bdf8", "#a855f7")
    if is_shoot or p.is_shielding or p.is_ultimate:
        # Blooming open rainbow parasol canopy
        open_sp = 0.34 if is_rocket else 0.28
        rim_r = 30.0 if (is_rocket or p.action_type == "skill") else 26.0
        for idx, col in enumerate(colors):
            a0 = -math.pi * 0.5 - (len(colors) * open_sp) * 0.5 + idx * open_sp
            a1 = a0 + open_sp
            set_col(ctx, col)
            ctx.new_path()
            ctx.arc(0.0, -34.0, rim_r, a0, a1)
            ctx.line_to(0.0, -34.0)
            ctx.close_path()
            ctx.fill_preserve()
            set_col(ctx, "#1e293b", 0.55)
            ctx.set_line_width(0.95)
            ctx.stroke()
    else:
        # Sleek folded pastel-rainbow umbrella cone (canon Rainbow 2.0 look!)
        set_col(ctx, "#ec4899")
        draw_round_rect(ctx, -4.5, -18.0, 9.0, 5.5, 2.5)
        ctx.fill()
        for idx, col in enumerate(("#f9a8d4", "#fef08a", "#bae6fd")):
            x_off = -5.5 + idx * 3.6
            set_col(ctx, col)
            ctx.new_path()
            ctx.move_to(x_off, -17.0)
            ctx.line_to(0.0, -56.0)
            ctx.line_to(x_off + 3.8, -17.0)
            ctx.close_path()
            ctx.fill()
        set_col(ctx, "#475569")
        ctx.set_line_width(1.1)
        ctx.new_path()
        ctx.move_to(-6.0, -17.0)
        ctx.line_to(0.0, -56.0)
        ctx.line_to(6.0, -17.0)
        ctx.close_path()
        ctx.stroke()

    draw_mini_star(ctx, 0.0, -58.0, 4.8, "#fde047")
    if is_shoot and strike > 0.2:
        draw_cel_star_burst(ctx, 0.0, -64.0, 14.0, "#ffffff", "#fde047", 5, strike * 2.5)
    ctx.restore()


def draw_sunstone(ctx: cairo.Context, p: PoseState) -> None:
    """Render Sunstone (Steven + Garnet) with 2-bone knee-bent legs & colossal suction gauntlets."""
    bob = p.bob
    strike = p.strike

    # 1. Articulated legs: cuffed denim shorts + muscular orange calves + coral flip-flops
    def draw_leg(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -32.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 2.0, 15.0, 15.5, 1.0)
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 7.2, 5.4, "#1e3a8a" if darken else "#2563eb", "#172554", 1)
        ctx.save()
        ctx.translate(kx, ky)
        ctx.rotate(math.atan2(fy - ky, fx - kx) - math.pi * 0.5)
        draw_ellipse(ctx, 0.0, 0.0, 6.2, 2.5)
        set_col(ctx, "#60a5fa")
        ctx.fill_preserve()
        set_col(ctx, "#172554")
        ctx.set_line_width(1.1)
        ctx.stroke()
        ctx.restore()

        draw_cel_tapered_limb(ctx, kx, ky + 1.0, fx, fy - 4.0, 4.9, 3.6, "#c2410c" if darken else "#ea580c", "#7c2d12", 1)
        # Coral flip-flop sandal
        ctx.save()
        ctx.translate(fx, fy)
        ctx.rotate(rot * 0.4)
        draw_ellipse(ctx, 1.5, -2.5, 6.2, 2.8)
        set_col(ctx, "#fb923c")
        ctx.fill_preserve()
        set_col(ctx, "#7c2d12")
        ctx.set_line_width(1.1)
        ctx.stroke()
        set_col(ctx, "#f43f5e")
        ctx.rectangle(-5.0, -0.8, 13.0, 2.6)
        ctx.fill()
        ctx.restore()

    draw_leg(-7.5, -9.0 + p.leg_back_x, p.leg_back_y, p.leg_back_rot, True)
    draw_leg(7.5, 9.0 + p.leg_front_x, p.leg_front_y, p.leg_front_rot, False)

    # 2. Exposed orange tummy w/ navel gem + black crop top + pink varsity jacket
    draw_ellipse(ctx, 0.0, -37.0 + bob, 14.2, 8.6)
    set_col(ctx, "#f97316")
    ctx.fill_preserve()
    set_col(ctx, "#7c2d12")
    ctx.set_line_width(1.3)
    ctx.stroke()
    draw_ellipse(ctx, 1.0, -36.0 + bob, 3.3, 3.3)
    set_col(ctx, "#f472b6")
    ctx.fill_preserve()
    set_col(ctx, "#831843")
    ctx.set_line_width(1.0)
    ctx.stroke()
    draw_mini_star(ctx, 1.0, -36.0 + bob, 2.0, "#fde047")

    set_col(ctx, "#18181b")
    ctx.new_path()
    ctx.move_to(-16.0, -68.0 + bob)
    ctx.curve_to(-5.0, -72.0 + bob, 5.0, -72.0 + bob, 16.0, -68.0 + bob)
    ctx.line_to(14.5, -44.0 + bob)
    ctx.line_to(-14.5, -44.0 + bob)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#ec4899")
    ctx.new_path()
    ctx.move_to(-21.0, -69.0 + bob)
    ctx.line_to(-9.0, -69.0 + bob)
    ctx.line_to(-10.0, -42.0 + bob)
    ctx.line_to(-17.0, -43.0 + bob)
    ctx.close_path()
    ctx.move_to(21.0, -69.0 + bob)
    ctx.line_to(9.0, -69.0 + bob)
    ctx.line_to(10.0, -42.0 + bob)
    ctx.line_to(17.0, -43.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#831843")
    ctx.set_line_width(1.4)
    ctx.stroke()

    set_col(ctx, "#ffffff")
    ctx.set_line_width(1.6)
    ctx.new_path()
    ctx.move_to(-9.0, -69.0 + bob)
    ctx.line_to(-10.0, -42.0 + bob)
    ctx.move_to(9.0, -69.0 + bob)
    ctx.line_to(10.0, -42.0 + bob)
    ctx.stroke()

    draw_mini_star(ctx, 1.0, -56.0 + bob, 8.6, "#ffd166")

    # 3. Four articulated arms (lower thin arms + massive varsity upper arms & gauntlets)
    sw_f = p.arm_swing_f * 13.0
    sw_b = p.arm_swing_b * 13.0
    is_skill = p.action_type == "skill"
    is_atk = p.action_type in ("punch", "throw", "skill")
    lower_kick = max(0.0, strike) * 14.0 if is_atk else 0.0
    roar_lift = -18.0 if p.mood == "roar" or (p.is_charge and p.is_ultimate) else 0.0

    draw_articulated_arm(
        ctx, -15.0, -49.0 + bob,
        -23.0 - sw_b * 0.4, -44.0 + bob - lower_kick * 0.3,
        -26.0 - sw_b - lower_kick * 0.4, -34.0 + bob + sw_b * 0.3 - lower_kick * 0.4,
        "#ea580c", "#881337", 5.2, 4.4, "#881337", 4.6,
    )
    draw_articulated_arm(
        ctx, 15.0, -49.0 + bob,
        22.0 + sw_f * 0.3 + lower_kick * 0.3, -44.0 + bob,
        26.0 + sw_f + lower_kick * 0.85, -34.0 + bob - sw_f * 0.3 - lower_kick * 0.3,
        "#f97316", "#881337", 5.2, 4.4, "#881337", 4.6,
    )

    rear_punch = max(0.0, strike) * 34.0 if (is_atk and (p.combo_step % 2 == 0 or is_skill)) else 0.0
    rear_gx = (12.0 + rear_punch * 0.65) if is_skill else (-28.0 - sw_b * 0.7 + rear_punch * 1.25)
    rear_gy = (-78.0 + bob + max(0.0, strike) * 40.0 + roar_lift) if is_skill else (-84.0 + bob + abs(sw_b) * 0.3 + rear_punch * 0.12 + roar_lift)
    draw_articulated_arm(
        ctx, -16.0, -65.0 + bob,
        -26.0 - sw_b * 0.3 + rear_punch * 0.45, -72.0 + bob + roar_lift * 0.4,
        rear_gx, rear_gy,
        "#ec4899", "#ec4899", 11.4, 9.2, "#f97316", 7.6,
    )

    ctx.save()
    ctx.translate(rear_gx, rear_gy)
    set_col(ctx, "#ea580c")
    ctx.new_path()
    ctx.arc(0.0, 0.0, 12.2, 0.0, math.pi * 2.0)
    ctx.fill_preserve()
    set_col(ctx, "#7c2d12")
    ctx.set_line_width(1.6)
    ctx.stroke()
    set_col(ctx, "#fde047")
    ctx.new_path()
    ctx.arc(-2.0, -2.5, 5.5, 0.0, math.pi * 2.0)
    ctx.fill()
    ctx.restore()

    reach = strike * 34.0
    fx = (20.0 + max(0.0, reach) * 0.65) if is_skill else (24.0 + reach + sw_f * 0.65)
    fy = (-74.0 + bob + max(0.0, strike) * 44.0 + roar_lift) if is_skill else (-58.0 + bob - max(0.0, strike) * 9.0 + sw_f * 0.35 + roar_lift)
    draw_articulated_arm(
        ctx, 16.0, -65.0 + bob,
        20.0 + max(0.0, reach) * 0.45 + sw_f * 0.3, -61.0 + bob + roar_lift * 0.4,
        fx, fy,
        "#ec4899", "#ec4899", 12.0, 9.6, "#ea580c", 8.5,
    )

    # Front giant suction-cup gauntlet
    ctx.save()
    ctx.translate(fx, fy)
    set_col(ctx, "#ea580c")
    ctx.new_path()
    ctx.arc(0.0, 0.0, 14.5, 0.0, math.pi * 2.0)
    ctx.fill_preserve()
    set_col(ctx, "#7c2d12")
    ctx.set_line_width(1.6)
    ctx.stroke()
    set_col(ctx, "#fb923c")
    ctx.new_path()
    ctx.arc(-2.5, -3.5, 7.8, 0.0, math.pi * 2.0)
    ctx.fill()
    set_col(ctx, "#fde047")
    ctx.new_path()
    ctx.arc(-4.5, -5.2, 3.6, 0.0, math.pi * 2.0)
    ctx.fill()
    set_col(ctx, "#c2410c")
    ctx.new_path()
    ctx.move_to(8.0, -10.5)
    ctx.curve_to(13.0, -11.5, 17.5, -8.0, 17.0, 0.0)
    ctx.curve_to(17.5, 8.0, 13.0, 11.5, 8.0, 10.5)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#7c2d12")
    ctx.stroke()
    if strike > 0.2:
        draw_cel_star_burst(ctx, 21.0, 0.0, 15.0, "#ffffff", "#fde047", 5, 0.3)
    ctx.restore()

    # 4. Blazing 3-tier sun-flame head + crimson shades + wide smile
    ctx.save()
    ctx.translate(0.5, -86.0 + bob)
    set_col(ctx, "#ea580c")
    ctx.new_path()
    for s in range(18):
        a = s * math.pi / 9.0 - math.pi * 0.5 + math.sin(p.time_phase + s * 0.7) * 0.06
        rad = (32.0 if s == 0 else 28.0) if s % 2 == 0 else 16.0
        px, py = math.cos(a) * rad, math.sin(a) * rad
        if s == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#7c2d12")
    ctx.set_line_width(1.6)
    ctx.stroke()

    set_col(ctx, "#f97316")
    ctx.new_path()
    for s in range(16):
        a = s * math.pi / 8.0 - math.pi * 0.5 - math.sin(p.time_phase + s) * 0.05
        rad = 24.5 if s % 2 == 0 else 14.5
        px, py = math.cos(a) * rad, math.sin(a) * rad
        if s == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#fde047")
    ctx.new_path()
    for s in range(12):
        a = s * math.pi / 6.0 + math.sin(p.time_phase + s) * 0.04
        rad = 19.5 if s % 2 == 0 else 13.5
        px, py = math.cos(a) * rad, math.sin(a) * rad
        if s == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#be123c")
    ctx.new_path()
    ctx.move_to(-13.0, -7.0)
    ctx.line_to(0.0, -4.0)
    ctx.line_to(15.0, -8.5)
    ctx.line_to(12.5, 2.5)
    ctx.line_to(1.5, 1.5)
    ctx.line_to(-10.5, 3.0)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#4c0519")
    ctx.set_line_width(1.5)
    ctx.stroke()

    set_col(ctx, "#ffffff", 0.92)
    ctx.new_path()
    ctx.move_to(-9.0, -4.5)
    ctx.line_to(-3.5, -4.0)
    ctx.line_to(-7.0, 1.5)
    ctx.close_path()
    ctx.move_to(4.5, -4.5)
    ctx.line_to(10.0, -6.0)
    ctx.line_to(7.0, 1.0)
    ctx.close_path()
    ctx.fill()

    draw_mini_star(ctx, 13.5, -8.2, 4.2, "#fde047")

    if p.mood == "guard":
        set_col(ctx, "#991b1b")
        ctx.set_line_width(2.0)
        ctx.new_path()
        ctx.move_to(-4.0, 7.0)
        ctx.line_to(7.0, 6.5)
        ctx.stroke()
    elif p.mood == "roar":
        draw_ellipse(ctx, 1.5, 6.8, 6.4, 4.2)
        set_col(ctx, "#881337")
        ctx.fill()
        set_col(ctx, "#ffffff")
        ctx.rectangle(-3.5, 4.0, 10.0, 1.8)
        ctx.fill()
    else:
        set_col(ctx, "#991b1b")
        ctx.new_path()
        ctx.arc(1.5, 5.5, 7.0 if p.mood == "fierce" else 6.2, 0.0, math.pi)
        ctx.close_path()
        ctx.fill()
        set_col(ctx, "#ffffff")
        ctx.new_path()
        ctx.move_to(-4.0, 5.5)
        ctx.line_to(7.0, 5.5)
        ctx.curve_to(4.0, 8.2, -1.0, 8.2, -4.0, 5.5)
        ctx.close_path()
        ctx.fill()
    ctx.restore()


def draw_sugilite(ctx: cairo.Context, p: PoseState) -> None:
    """Render Sugilite (Garnet + Amethyst) with articulated legs, 4 arms, and giant spiked flail."""
    bob = p.bob
    strike = p.strike
    sw_x = p.hair_sway_x * 0.9
    sw_y = p.hair_sway_y * 0.55

    # 1. Massive spiky midnight-indigo anime mane
    set_col(ctx, "#1e102d")
    ctx.new_path()
    ctx.move_to(6.0, -106.0 + bob)
    ctx.line_to(-10.0 + sw_x * 0.3, -126.0 + bob)
    ctx.line_to(-16.0 + sw_x * 0.4, -109.0 + bob)
    ctx.line_to(-37.0 + sw_x * 0.7, -116.0 + bob)
    ctx.line_to(-27.0 + sw_x * 0.6, -95.0 + bob)
    ctx.curve_to(-45.0 + sw_x, -83.0 + bob, -39.0 + sw_x * 1.1, -57.0 + bob + sw_y, -46.0 + sw_x * 1.3, -35.0 + bob + sw_y)
    ctx.curve_to(-30.0 + sw_x, -33.0 + bob, -18.0 + sw_x * 0.7, -44.0 + bob, -8.0, -58.0 + bob)
    ctx.line_to(10.0, -90.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#09090b")
    ctx.set_line_width(1.6)
    ctx.stroke()

    set_col(ctx, "#4c1d95")
    ctx.new_path()
    ctx.move_to(-10.0, -110.0 + bob)
    ctx.curve_to(-24.0 + sw_x * 0.5, -96.0 + bob, -31.0 + sw_x * 0.8, -70.0 + bob, -33.0 + sw_x, -44.0 + bob + sw_y)
    ctx.curve_to(-24.0 + sw_x * 0.7, -62.0 + bob, -14.0 + sw_x * 0.5, -80.0 + bob, -4.0, -94.0 + bob)
    ctx.close_path()
    ctx.fill()

    # 2. Articulated muscular dark-indigo legs w/ purple star knee cutouts & boots
    def draw_leg(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -34.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 4.0, 16.5, 16.5, 1.0)
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 9.6, 7.2, "#1e1b4b" if darken else "#312e81", "#0f0717", 1)
        draw_cel_tapered_limb(ctx, kx, ky, fx, fy - 5.0, 6.8, 5.2, "#1e1b4b" if darken else "#312e81", "#0f0717", 1)
        draw_mini_star(ctx, kx + 1.5, ky, 4.2, "#a855f7")
        draw_cel_boot(ctx, fx + 1.0, fy, 12.5, 8.5, "#3b0764" if darken else "#4c1d95", "#e9d5ff", "#7e22ce", rot * 0.4)

    draw_leg(-9.0, -10.0 + p.leg_back_x, p.leg_back_y, p.leg_back_rot, True)
    draw_leg(9.0, 10.0 + p.leg_front_x, p.leg_front_y, p.leg_front_rot, False)

    # 3. Broad shredded purple/indigo vest torso & Amethyst chest gem
    set_col(ctx, "#7e22ce")
    ctx.new_path()
    ctx.move_to(-25.0, -78.0 + bob)
    ctx.curve_to(-8.0, -83.0 + bob, 8.0, -83.0 + bob, 25.0, -78.0 + bob)
    ctx.curve_to(24.0, -55.0 + bob, 19.0, -37.0 + bob, 15.0, -31.0 + bob)
    ctx.curve_to(5.0, -28.0 + bob, -5.0, -28.0 + bob, -15.0, -31.0 + bob)
    ctx.curve_to(-19.0, -37.0 + bob, -24.0, -55.0 + bob, -25.0, -78.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#1e0b36")
    ctx.set_line_width(1.8)
    ctx.stroke()

    set_col(ctx, "#1e1b4b")
    ctx.new_path()
    ctx.move_to(-25.0, -78.0 + bob)
    ctx.line_to(-10.0, -79.0 + bob)
    ctx.line_to(-4.0, -37.0 + bob)
    ctx.line_to(-15.0, -31.0 + bob)
    ctx.close_path()
    ctx.move_to(25.0, -78.0 + bob)
    ctx.line_to(10.0, -79.0 + bob)
    ctx.line_to(5.0, -37.0 + bob)
    ctx.line_to(15.0, -31.0 + bob)
    ctx.close_path()
    ctx.fill()

    draw_mini_star(ctx, 0.5, -62.0 + bob, 6.8, "#a855f7")
    draw_ellipse(ctx, 0.5, -62.0 + bob, 3.4, 3.4)
    set_col(ctx, "#c084fc")
    ctx.fill_preserve()
    set_col(ctx, "#3b0764")
    ctx.set_line_width(1.0)
    ctx.stroke()

    # 4. Four muscular arms
    ug_b = p.arm_swing_b * 13.0
    ug_f = p.arm_swing_f * 13.0
    is_slam = p.action_type in ("skill", "throw") or (p.action_type == "punch" and p.combo_step >= 1)
    slam_drop = max(0.0, strike) * 52.0 if is_slam else max(0.0, strike) * 16.0

    draw_articulated_arm(
        ctx, -20.0, -76.0 + bob,
        -26.0 - ug_b * 0.4 + slam_drop * 0.45, -90.0 + bob + slam_drop * 0.45,
        -24.0 - ug_b + slam_drop * 0.85, -106.0 + bob + ug_b * 0.25 + slam_drop,
        "#3b0764", "#9333ea", 11.0, 9.0, "#7e22ce", 7.0,
    )
    draw_articulated_arm(
        ctx, -18.0, -57.0 + bob,
        -26.0 + ug_b * 0.3 + max(0.0, strike) * 10.0, -54.0 + bob,
        -20.0 + ug_b * 0.6 + max(0.0, strike) * 20.0, -38.0 + bob - max(0.0, strike) * 10.0,
        "#3b0764", "#9333ea", 10.0, 8.2, "#7e22ce", 7.0,
    )
    draw_articulated_arm(
        ctx, 19.0, -76.0 + bob,
        31.0 + ug_f * 0.4 + slam_drop * 0.25, -88.0 + bob + slam_drop * 0.4,
        34.0 + ug_f + slam_drop * 0.45, -103.0 + bob - ug_f * 0.25 + slam_drop,
        "#4c1d95", "#9333ea", 11.0, 9.0, "#7e22ce", 7.0,
    )

    hand_x = 22.0 + strike * 20.0 + ug_f * 0.55
    hand_y = -51.0 + bob - max(0.0, strike) * 8.0 + (max(0.0, strike) * 22.0 if p.action_type == "skill" else 0.0) + ug_f * 0.35
    draw_articulated_arm(
        ctx, 18.0, -57.0 + bob,
        22.0 + strike * 9.0 + ug_f * 0.25, -54.0 + bob,
        hand_x, hand_y,
        "#4c1d95", "#9333ea", 11.0, 9.0, "#7e22ce", 7.5,
    )

    # 5. Neck, broad jaw face, widow's peak, pointed cyan visor, 3rd forehead eye
    draw_cel_tapered_limb(ctx, 0.0, -77.0 + bob, 0.5, -83.0 + bob, 7.5, 6.8, "#7e22ce", "#581c87", 1)
    draw_cel_face(
        ctx, cx=0.5, cy=-92.0 + bob, rx=16.5, ry=15.0,
        skin="#8b5cf6", shadow="#6b21a8",
        eye_y=-90.0 + bob, eye_x_back=-5.0, eye_x_front=5.5, eye_w=2.3, eye_h=2.5,
        iris_col="#f3e8ff", sclera_col="#2e1065", brow_col="#1e102d",
        nose_style="broad", nose_x=2.2, nose_y=-87.0 + bob,
        mouth_y=-81.5 + bob, mouth_style="battle",
        mood=p.mood,
        extra_eyes=[
            {"x": -7.5, "y": -94.5 + bob, "w": 2.3, "h": 2.4, "iris": "#f3e8ff"},
            {"x": 8.0, "y": -94.5 + bob, "w": 2.3, "h": 2.4, "iris": "#f3e8ff"},
        ],
        is_overdrive=p.is_overdrive,
    )

    set_col(ctx, "#1e102d")
    ctx.new_path()
    ctx.move_to(-16.0, -96.0 + bob)
    ctx.line_to(-10.0, -116.0 + bob)
    ctx.line_to(0.0, -104.0 + bob)
    ctx.line_to(10.0, -117.0 + bob)
    ctx.line_to(16.0, -97.0 + bob)
    ctx.curve_to(6.0, -103.0 + bob, -6.0, -103.0 + bob, -16.0, -96.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#09090b")
    ctx.set_line_width(1.6)
    ctx.stroke()

    # Pointed cyan Kamina visor
    set_col(ctx, "#38bdf8", 0.88)
    ctx.new_path()
    ctx.move_to(0.5, -93.0 + bob)
    ctx.line_to(20.0, -103.0 + bob)
    ctx.line_to(11.5, -88.0 + bob)
    ctx.line_to(0.5, -87.0 + bob)
    ctx.line_to(-10.5, -88.0 + bob)
    ctx.line_to(-19.0, -103.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#0284c7")
    ctx.set_line_width(1.5)
    ctx.stroke()

    draw_ellipse(ctx, 0.5, -100.5 + bob, 3.0, 2.3)
    set_col(ctx, "#f43f5e")
    ctx.fill()
    set_col(ctx, "#ffffff")
    ctx.new_path()
    ctx.arc(0.8, -100.5 + bob, 1.1, 0.0, math.pi * 2.0)
    ctx.fill()

    # 6. Whip cord + colossal spiked wrecking-ball flail
    ctx.save()
    ctx.translate(hand_x, hand_y)
    flail_x = 26.0 + strike * 28.0
    flail_y = 14.0 - strike * 20.0

    set_col(ctx, "#312e81")
    ctx.set_line_width(4.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.move_to(0.0, 0.0)
    ctx.curve_to(flail_x * 0.35, -8.0 * strike, flail_x * 0.70, -6.0 * strike + flail_y * 0.5, flail_x, flail_y)
    ctx.stroke()

    set_col(ctx, "#581c87")
    ctx.new_path()
    ctx.arc(flail_x, flail_y, 17.0, 0.0, math.pi * 2.0)
    ctx.fill_preserve()
    set_col(ctx, "#1e102d")
    ctx.set_line_width(2.0)
    ctx.stroke()

    set_col(ctx, "#a21caf")
    ctx.new_path()
    ctx.arc(flail_x + 3.0, flail_y - 3.0, 9.5, 0.0, math.pi * 2.0)
    ctx.fill()
    draw_mini_star(ctx, flail_x, flail_y, 5.6, "#facc15")

    for s in range(6):
        a = s * math.pi / 3.0 + strike * 1.5
        set_col(ctx, "#e9d5ff")
        ctx.new_path()
        ctx.move_to(flail_x + math.cos(a) * 15.5, flail_y + math.sin(a) * 15.5)
        ctx.line_to(flail_x + math.cos(a) * 26.5, flail_y + math.sin(a) * 26.5)
        ctx.line_to(flail_x + math.cos(a + 0.34) * 15.5, flail_y + math.sin(a + 0.34) * 15.5)
        ctx.close_path()
        ctx.fill_preserve()
        set_col(ctx, "#3b0764")
        ctx.set_line_width(1.2)
        ctx.stroke()
    ctx.restore()


def draw_sardonyx(ctx: cairo.Context, p: PoseState) -> None:
    """Render Sardonyx (Garnet + Pearl) with tall showbiz legs, 4 arms, and giant warhammer."""
    bob = p.bob
    strike = p.strike
    sw_x = p.hair_sway_x * 0.4

    # 1. Pale-peach rounded-triangle ("dorito") coiffure
    set_col(ctx, "#fdba74")
    ctx.new_path()
    ctx.move_to(0.0 + sw_x * 0.2, -124.0 + bob)
    ctx.curve_to(13.0, -113.0 + bob, 22.0, -100.0 + bob, 25.0, -87.0 + bob)
    ctx.curve_to(8.0, -84.0 + bob, -8.0, -84.0 + bob, -25.0, -87.0 + bob)
    ctx.curve_to(-22.0, -100.0 + bob, -13.0, -113.0 + bob, 0.0 + sw_x * 0.2, -124.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#9a3412")
    ctx.set_line_width(1.6)
    ctx.stroke()

    set_col(ctx, "#fed7aa")
    ctx.new_path()
    ctx.move_to(0.0 + sw_x * 0.2, -123.0 + bob)
    ctx.line_to(0.0, -86.0 + bob)
    ctx.line_to(-24.0, -87.0 + bob)
    ctx.curve_to(-20.0, -100.0 + bob, -11.0, -112.0 + bob, 0.0 + sw_x * 0.2, -123.0 + bob)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#ffedd5")
    ctx.new_path()
    ctx.move_to(-2.0, -116.0 + bob)
    ctx.line_to(-4.0, -92.0 + bob)
    ctx.line_to(-14.0, -93.0 + bob)
    ctx.close_path()
    ctx.fill()

    # 2. Tall articulated maroon tuxedo trousers & black-white showbiz heels
    def draw_leg(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -42.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 3.0, 21.0, 21.0, 1.0)
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 6.2, 4.4, "#4c0519" if darken else "#6b0f26", "#2a040f", 1)
        draw_cel_tapered_limb(ctx, kx, ky, fx, fy - 4.0, 4.4, 3.2, "#2a040f" if darken else "#3f0716", "#140208", 1)
        draw_cel_boot(ctx, fx + 1.0, fy, 10.0, 6.2, "#0f172a", "#f8fafc", "#be123c", rot * 0.45)

    draw_leg(-5.5, -7.5 + p.leg_back_x, p.leg_back_y, p.leg_back_rot, True)
    draw_leg(6.0, 8.0 + p.leg_front_x, p.leg_front_y, p.leg_front_rot, False)

    # 3. Tuxedo coat w/ coral coat tails, cummerbund, lapels, red bowtie, star
    set_col(ctx, "#fb7185")
    ctx.new_path()
    ctx.move_to(-13.0, -47.0 + bob)
    ctx.line_to(-23.0 + sw_x * 0.9, -24.0 + bob)
    ctx.line_to(-7.0, -34.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#4c0519")
    ctx.set_line_width(1.2)
    ctx.stroke()

    set_col(ctx, "#0f172a")
    ctx.new_path()
    ctx.move_to(-16.0, -80.0 + bob)
    ctx.curve_to(-6.0, -82.0 + bob, 6.0, -82.0 + bob, 16.0, -80.0 + bob)
    ctx.curve_to(15.0, -62.0 + bob, 14.0, -48.0 + bob, 11.5, -43.0 + bob)
    ctx.line_to(-11.5, -43.0 + bob)
    ctx.curve_to(-14.0, -48.0 + bob, -15.0, -62.0 + bob, -16.0, -80.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#4c0519")
    ctx.set_line_width(1.6)
    ctx.stroke()

    draw_ellipse(ctx, 0.0, -41.0 + bob, 11.0, 3.2)
    set_col(ctx, "#ffffff")
    ctx.fill()

    set_col(ctx, "#ffffff")
    ctx.new_path()
    ctx.move_to(-6.0, -80.0 + bob)
    ctx.line_to(6.0, -80.0 + bob)
    ctx.line_to(0.5, -56.0 + bob)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#fde047")
    ctx.set_line_width(1.4)
    ctx.new_path()
    ctx.move_to(-8.5, -80.0 + bob)
    ctx.line_to(-1.0, -55.0 + bob)
    ctx.move_to(8.5, -80.0 + bob)
    ctx.line_to(2.0, -55.0 + bob)
    ctx.stroke()

    set_col(ctx, "#e11d48")
    ctx.new_path()
    ctx.move_to(-5.0, -77.0 + bob)
    ctx.line_to(0.0, -74.0 + bob)
    ctx.line_to(5.0, -77.0 + bob)
    ctx.line_to(5.0, -71.0 + bob)
    ctx.line_to(0.0, -74.0 + bob)
    ctx.line_to(-5.0, -71.0 + bob)
    ctx.close_path()
    ctx.fill()

    draw_mini_star(ctx, 1.0, -63.0 + bob, 4.6, "#fde047")

    # 4. Neck, crimson cel face, 4 eyes, forehead pearl, ruby butterfly glasses
    draw_cel_tapered_limb(ctx, 0.0, -79.0 + bob, 0.5, -84.0 + bob, 3.8, 3.4, "#be123c", "#881337", 1)
    draw_cel_face(
        ctx, cx=0.5, cy=-91.0 + bob, rx=11.6, ry=12.6,
        skin="#be123c", shadow="#881337",
        eye_y=-87.5 + bob, eye_x_back=-2.0, eye_x_front=5.5, eye_w=2.2, eye_h=2.5,
        iris_col="#0f172a", brow_col="#4c0519",
        nose_style="pointed", nose_x=5.0, nose_y=-88.5 + bob,
        mouth_y=-83.0 + bob, mouth_style="grin",
        mood=p.mood,
        gem_forehead={"col": "#ffffff", "x": 1.0, "y": -98.5 + bob, "w": 2.5, "h": 3.3},
        extra_eyes=[
            {"x": -2.5, "y": -92.0 + bob, "w": 2.1, "h": 2.3, "iris": "#0f172a"},
            {"x": 5.8, "y": -92.0 + bob, "w": 2.1, "h": 2.3, "iris": "#0f172a"},
        ],
        is_overdrive=p.is_overdrive,
    )

    set_col(ctx, "#f43f5e", 0.85)
    ctx.new_path()
    ctx.move_to(0.5, -91.5 + bob)
    ctx.line_to(13.5, -98.0 + bob)
    ctx.line_to(9.5, -86.5 + bob)
    ctx.line_to(0.5, -88.5 + bob)
    ctx.line_to(-8.5, -86.5 + bob)
    ctx.line_to(-12.5, -98.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#4c0519")
    ctx.set_line_width(1.4)
    ctx.stroke()

    # 5. Four crimson arms w/ white cuffs + showbiz war hammer
    s_b = p.arm_swing_b * 10.0
    s_f = p.arm_swing_f * 10.0
    is_drill = p.action_type == "throw"
    is_show = p.action_type == "skill"
    fl_lift = 16.0 if is_show else max(0.0, strike) * 8.0

    draw_articulated_arm(ctx, -14.0, -78.0 + bob, -24.0 - s_b * 0.4, -86.0 + bob - fl_lift * 0.5, -28.0 - s_b - fl_lift * 0.3, -100.0 + bob + s_b * 0.3 - fl_lift, "#0f172a", "#ffffff", 6.0, 4.8, "#be123c", 4.0)
    draw_articulated_arm(ctx, 14.0, -78.0 + bob, 22.0 + s_f * 0.4, -88.0 + bob - fl_lift * 0.5, 26.0 + s_f + fl_lift * 0.3, -102.0 + bob - s_f * 0.3 - fl_lift, "#0f172a", "#ffffff", 6.0, 4.8, "#be123c", 4.0)

    hand_x = (24.0 if p.action_type == "" else 16.0) + (strike * 22.0 if is_drill else strike * 14.0) + s_f * 0.5
    hand_y = (-56.0 if p.action_type == "" else -60.0) + bob - max(0.0, strike) * 4.0 + s_f * 0.3
    draw_articulated_arm(ctx, -10.0, -60.0 + bob, 4.0, -57.0 + bob, hand_x - 4.0, hand_y, "#0f172a", "#ffffff", 5.8, 4.8, "#be123c", 3.9)
    draw_articulated_arm(ctx, 12.0, -60.0 + bob, 19.0 + max(0.0, strike) * 8.0, -56.0 + bob, hand_x + 4.0, hand_y, "#0f172a", "#ffffff", 6.0, 4.8, "#be123c", 4.0)

    ctx.save()
    ctx.translate(hand_x, hand_y)
    if is_drill:
        hammer_rot = math.pi * 0.5 if strike >= 0 else -0.35
    elif is_show:
        hammer_rot = 0.78 if strike >= 0 else -0.45
    elif p.is_shielding:
        hammer_rot = 0.32
    elif p.action_type == "punch":
        hammer_rot = max(0.0, strike) * 1.24 + p.arm_swing_f * 0.14
    else:
        hammer_rot = 0.58 + p.arm_swing_f * 0.12
    ctx.rotate(hammer_rot)

    draw_cel_tapered_limb(ctx, 0.0, 24.0, 0.0, -44.0, 3.0, 2.6, "#f43f5e", "#881337", 1)

    set_col(ctx, "#9f1239")
    ctx.new_path()
    for i, (hx, hy) in enumerate(((-21, -53), (-13, -59), (13, -59), (21, -53), (21, -34), (13, -30), (-13, -30), (-21, -34))):
        if i == 0:
            ctx.move_to(hx, hy)
        else:
            ctx.line_to(hx, hy)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#4c0519")
    ctx.set_line_width(2.0)
    ctx.stroke()

    set_col(ctx, "#e11d48")
    ctx.rectangle(-16.0, -54.0, 32.0, 10.0)
    ctx.fill()
    set_col(ctx, "#fbbf24")
    ctx.rectangle(-3.5, -58.0, 7.0, 26.0)
    ctx.fill()
    set_col(ctx, "#ffffff")
    ctx.new_path()
    ctx.arc(0.0, -44.0, 3.2, 0.0, math.pi * 2.0)
    ctx.fill()
    draw_mini_star(ctx, 0.0, -60.0, 7.0, "#fde047")
    draw_mini_star(ctx, -12.0, -43.0, 4.3, "#fde047")
    draw_mini_star(ctx, 12.0, -43.0, 4.3, "#fde047")
    ctx.restore()


def draw_malachite(ctx: cairo.Context, p: PoseState) -> None:
    """Render Malachite (Lapis + Jasper) with 4 articulated hand-legs, water wings, and fierce lion mane."""
    bob = p.bob
    strike = p.strike
    sw_x = p.hair_sway_x * 0.9
    sw_y = p.hair_sway_y * 0.55
    w_flap = math.sin(p.time_phase) * 5.0

    # 1. Twin sweeping cel-shaded hydro-ice wings + wild mint-cream lion mane
    ctx.save()
    set_col(ctx, "#38bdf8")
    ctx.new_path()
    ctx.move_to(-16.0, -68.0 + bob)
    ctx.curve_to(-58.0 + sw_x * 0.6, -116.0 + bob + w_flap, -68.0 + sw_x, -44.0 + bob + sw_y - w_flap * 0.5, -24.0, -46.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#e0f2fe")
    ctx.set_line_width(2.0)
    ctx.stroke()

    set_col(ctx, "#7dd3fc")
    ctx.new_path()
    ctx.move_to(-22.0, -63.0 + bob)
    ctx.curve_to(-44.0 + sw_x * 0.4, -92.0 + bob + w_flap * 0.6, -54.0 + sw_x * 0.7, -58.0 + bob, -26.0, -52.0 + bob)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#38bdf8")
    ctx.new_path()
    ctx.move_to(16.0, -68.0 + bob)
    ctx.curve_to(56.0 + sw_x * 0.4, -112.0 + bob - w_flap, 64.0 + sw_x * 0.6, -44.0 + bob + sw_y + w_flap * 0.5, 22.0, -48.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#e0f2fe")
    ctx.set_line_width(2.0)
    ctx.stroke()
    ctx.restore()

    set_col(ctx, "#a7f3d0")
    ctx.new_path()
    ctx.move_to(8.0, -110.0 + bob)
    ctx.curve_to(-10.0, -128.0 + bob, -34.0 + sw_x * 0.5, -112.0 + bob, -31.0 + sw_x * 0.8, -90.0 + bob)
    ctx.curve_to(-45.0 + sw_x, -72.0 + bob, -35.0 + sw_x * 1.1, -48.0 + bob + sw_y, -42.0 + sw_x * 1.3, -26.0 + bob + sw_y)
    ctx.curve_to(-24.0 + sw_x, -24.0 + bob, -12.0 + sw_x * 0.6, -40.0 + bob, -4.0, -58.0 + bob)
    ctx.line_to(10.0, -92.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#064e3b")
    ctx.set_line_width(1.5)
    ctx.stroke()

    set_col(ctx, "#6ee7b7")
    ctx.new_path()
    ctx.move_to(-12.0, -106.0 + bob)
    ctx.curve_to(-28.0 + sw_x * 0.6, -82.0 + bob, -22.0 + sw_x * 0.9, -56.0 + bob, -31.0 + sw_x, -32.0 + bob + sw_y)
    ctx.curve_to(-20.0 + sw_x * 0.7, -52.0 + bob, -16.0 + sw_x * 0.5, -78.0 + bob, -4.0, -94.0 + bob)
    ctx.close_path()
    ctx.fill()

    # 2. Four articulated clawed hand-feet
    def draw_hand_foot(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -27.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 4.0, 14.0, 14.0, 1.0)
        col = "#0f766e" if darken else "#2dd4bf"
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 6.4, 5.2, col, "#064e3b", 1)
        draw_cel_tapered_limb(ctx, kx, ky, fx, fy - 4.0, 5.2, 4.4, col, "#064e3b", 1)
        ctx.save()
        ctx.translate(fx, fy - 2.0)
        ctx.rotate(rot * 0.35)
        draw_ellipse(ctx, 0.0, 0.0, 8.8, 3.8)
        set_col(ctx, "#0d9488" if darken else "#5eead4")
        ctx.fill_preserve()
        set_col(ctx, "#064e3b")
        ctx.set_line_width(1.2)
        ctx.stroke()
        for cx_off in (-5.8, -1.8, 2.2, 6.2):
            ctx.new_path()
            ctx.move_to(cx_off - 1.3, 1.0)
            ctx.line_to(cx_off, 5.2)
            ctx.line_to(cx_off + 1.6, 1.0)
            ctx.close_path()
            ctx.fill()
        ctx.restore()

    draw_hand_foot(-19.0, -21.0 + p.leg_back_x * 0.8, p.leg_back_y, p.leg_back_rot, True)
    draw_hand_foot(-7.5, -8.5 + p.leg_front_x * 0.7, p.leg_front_y * 0.7, p.leg_front_rot, False)
    draw_hand_foot(7.5, 8.5 + p.leg_back_x * 0.7, p.leg_back_y * 0.7, p.leg_back_rot, True)
    draw_hand_foot(19.0, 21.0 + p.leg_front_x * 0.8, p.leg_front_y, p.leg_front_rot, False)

    # 3. Neon-mint juggernaut torso w/ dark-teal X-halter & yellow diamond belt
    set_col(ctx, "#5eead4")
    ctx.new_path()
    ctx.move_to(-26.0, -79.0 + bob)
    ctx.curve_to(-9.0, -84.0 + bob, 9.0, -84.0 + bob, 26.0, -79.0 + bob)
    ctx.curve_to(25.0, -56.0 + bob, 21.0, -36.0 + bob, 16.0, -26.0 + bob)
    ctx.curve_to(6.0, -23.0 + bob, -6.0, -23.0 + bob, -16.0, -26.0 + bob)
    ctx.curve_to(-21.0, -36.0 + bob, -25.0, -56.0 + bob, -26.0, -79.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#064e3b")
    ctx.set_line_width(1.8)
    ctx.stroke()

    set_col(ctx, "#065f46")
    ctx.new_path()
    ctx.move_to(-21.0, -79.0 + bob)
    ctx.line_to(0.0, -58.0 + bob)
    ctx.line_to(21.0, -79.0 + bob)
    ctx.line_to(14.0, -57.0 + bob)
    ctx.line_to(15.0, -37.0 + bob)
    ctx.line_to(-15.0, -37.0 + bob)
    ctx.line_to(-14.0, -57.0 + bob)
    ctx.close_path()
    ctx.fill()

    draw_diamond(ctx, 1.0, -41.0 + bob, 8.0, "#fde047")

    # 4. Hydro-ice clawed thrashing arms
    sw_f = p.arm_swing_f * 14.0
    sw_b = p.arm_swing_b * 14.0
    is_skill = p.action_type == "skill"
    is_throw = p.action_type == "throw"
    reach = strike * (36.0 if is_throw else 28.0)
    rear_reach = max(0.0, strike) * 30.0 if (is_skill or is_throw or (p.action_type == "punch" and p.combo_step >= 1)) else 0.0
    mal_lift = -20.0 if (is_skill or p.mood == "roar" or p.is_charge and p.is_ultimate) else 0.0

    draw_articulated_arm(
        ctx, -18.0, -74.0 + bob,
        -26.0 - sw_b * 0.4 + rear_reach * 0.7, -70.0 + bob + mal_lift * 0.6,
        -24.0 - sw_b + rear_reach * 1.4, -52.0 + bob + sw_b * 0.35 + mal_lift,
        "#2dd4bf", "#0f766e", 10.5, 8.5, "#0d9488", 8.0,
    )
    draw_articulated_arm(
        ctx, 18.0, -74.0 + bob,
        26.0 + max(0.0, reach) * 0.5 + sw_f * 0.4, -68.0 + bob + mal_lift * 0.5,
        34.0 + reach + sw_f, -50.0 + bob - max(0.0, strike) * 8.0 + sw_f * 0.35 + mal_lift,
        "#2dd4bf", "#0f766e", 10.5, 8.5, "#0d9488", 8.5,
    )

    if reach > 6.0:
        set_col(ctx, "#ccfbf1")
        ctx.new_path()
        ctx.move_to(36.0 + reach, -58.0 + bob + mal_lift)
        ctx.line_to(54.0 + reach, -50.0 + bob + mal_lift)
        ctx.line_to(36.0 + reach, -42.0 + bob + mal_lift)
        ctx.close_path()
        ctx.fill()

    # 5. Neck, 6-eyed fierce face, mint widow's peak, Jasper orange nose gem
    draw_cel_tapered_limb(ctx, 0.0, -78.0 + bob, 0.5, -83.0 + bob, 7.5, 6.8, "#0d9488", "#0f766e", 1)
    draw_cel_face(
        ctx, cx=0.5, cy=-93.0 + bob, rx=17.5, ry=15.6,
        skin="#0d9488", shadow="#065f46",
        eye_y=-92.0 + bob, eye_x_back=-5.0, eye_x_front=7.0, eye_w=2.3, eye_h=2.5,
        iris_col="#a3e635", sclera_col="#042f2e", brow_col="#022c22",
        nose_style="none", nose_x=3.5, nose_y=-88.5 + bob,
        mouth_y=-82.0 + bob, mouth_style="battle",
        mood=p.mood,
        extra_eyes=[
            {"x": -8.5, "y": -98.0 + bob, "w": 2.1, "h": 2.2, "iris": "#a3e635"},
            {"x": 0.5, "y": -98.0 + bob, "w": 2.1, "h": 2.2, "iris": "#a3e635"},
            {"x": 9.5, "y": -98.0 + bob, "w": 2.1, "h": 2.2, "iris": "#a3e635"},
            {"x": 0.8, "y": -91.5 + bob, "w": 2.1, "h": 2.2, "iris": "#a3e635"},
        ],
        is_overdrive=p.is_overdrive,
    )

    set_col(ctx, "#a7f3d0")
    ctx.new_path()
    ctx.move_to(-17.5, -98.0 + bob)
    ctx.curve_to(-18.0, -118.0 + bob, 4.0, -122.0 + bob, 17.0, -104.0 + bob)
    ctx.curve_to(8.0, -107.0 + bob, 3.0, -105.5 + bob, 0.5, -103.0 + bob)
    ctx.curve_to(-4.0, -107.0 + bob, -10.0, -106.0 + bob, -17.5, -98.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#064e3b")
    ctx.set_line_width(1.6)
    ctx.stroke()

    set_col(ctx, "#ea580c")
    ctx.new_path()
    ctx.move_to(0.5, -90.5 + bob)
    ctx.line_to(8.5, -88.5 + bob)
    ctx.line_to(3.0, -85.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#7c2d12")
    ctx.set_line_width(1.2)
    ctx.stroke()


def draw_rainbow_quartz_classic(ctx: cairo.Context, p: PoseState) -> None:
    """Render Rainbow Quartz Classic (Rose + Pearl) with articulated dancer legs, 80s hair, and ribbon foil."""
    bob = p.bob
    strike = p.strike
    sw_x = p.hair_sway_x * 0.88
    sw_y = p.hair_sway_y * 0.5

    # 1. Voluminous 80s cascading blonde & pastel-rose spiral mane
    set_col(ctx, "#fde68a")
    ctx.new_path()
    ctx.move_to(6.0, -103.0 + bob)
    ctx.curve_to(-14.0, -111.0 + bob, -28.0 + sw_x * 0.5, -93.0 + bob, -24.0 + sw_x * 0.8, -71.0 + bob + sw_y)
    ctx.curve_to(-34.0 + sw_x, -53.0 + bob + sw_y, -22.0 + sw_x * 1.1, -31.0 + bob + sw_y, -28.0 + sw_x * 1.3, -18.0 + bob + sw_y)
    ctx.curve_to(-14.0 + sw_x, -16.0 + bob, -4.0 + sw_x * 0.6, -30.0 + bob, 4.0, -52.0 + bob)
    ctx.line_to(8.0, -86.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#a16207")
    ctx.set_line_width(1.4)
    ctx.stroke()

    set_col(ctx, "#fbcfe8")
    ctx.new_path()
    ctx.move_to(-6.0, -96.0 + bob)
    ctx.curve_to(-22.0 + sw_x * 0.6, -78.0 + bob, -16.0 + sw_x * 0.9, -52.0 + bob, -22.0 + sw_x, -26.0 + bob + sw_y)
    ctx.curve_to(-14.0 + sw_x * 0.8, -26.0 + bob, -10.0 + sw_x * 0.6, -50.0 + bob, -2.0, -82.0 + bob)
    ctx.close_path()
    ctx.fill()

    # 2. Long articulated dancer legs: pink tights + scrunched leg warmers + bare dancer feet
    def draw_leg(hx: float, fx: float, fy: float, rot: float, darken: bool) -> None:
        hy = -42.0 + bob
        kx, ky = solve_knee_ik(hx, hy, fx, fy - 2.0, 21.0, 21.0, 1.0)
        draw_cel_tapered_limb(ctx, hx, hy, kx, ky, 5.4, 4.3, "#f472b6" if darken else "#f9a8d4", "#db2777", 1)
        draw_cel_tapered_limb(ctx, kx, ky, fx, fy - 2.5, 5.4, 4.8, "#db2777" if darken else "#ec4899", "#9d174d", 1)
        # Scrunched warmer top cuff at knee
        ctx.save()
        ctx.translate(kx, ky)
        draw_ellipse(ctx, 0.0, 0.0, 5.6, 2.8)
        set_col(ctx, "#9333ea" if darken else "#c084fc")
        ctx.fill()
        ctx.restore()
        # Bare dancer foot
        ctx.save()
        ctx.translate(fx + 1.5, fy - 1.5)
        ctx.rotate(rot * 0.45)
        draw_ellipse(ctx, 0.0, 0.0, 6.4, 2.6, 0.12)
        set_col(ctx, "#d1fae5")
        ctx.fill_preserve()
        set_col(ctx, "#065f46")
        ctx.set_line_width(1.1)
        ctx.stroke()
        ctx.restore()

    draw_leg(-5.5, -7.5 + p.leg_back_x, p.leg_back_y, p.leg_back_rot, True)
    draw_leg(6.0, 8.0 + p.leg_front_x, p.leg_front_y, p.leg_front_rot, False)

    # 3. White strapless leotard (tapered V-hip) + cel cyan sheer wrap + Rose navel gem
    set_col(ctx, "#f8fafc")
    ctx.new_path()
    ctx.move_to(-13.0, -76.0 + bob)
    ctx.curve_to(-5.0, -78.0 + bob, 5.0, -78.0 + bob, 13.0, -76.0 + bob)
    ctx.curve_to(13.0, -58.0 + bob, 11.5, -47.0 + bob, 8.5, -41.0 + bob)
    ctx.line_to(1.0, -34.5 + bob)
    ctx.line_to(-8.5, -41.0 + bob)
    ctx.curve_to(-11.5, -47.0 + bob, -13.0, -58.0 + bob, -13.0, -76.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#64748b")
    ctx.set_line_width(1.3)
    ctx.stroke()

    set_col(ctx, "#67e8f9", 0.85)
    ctx.new_path()
    ctx.move_to(-14.5, -74.0 + bob)
    ctx.curve_to(-5.0, -67.0 + bob, 5.0, -67.0 + bob, 14.5, -74.0 + bob)
    ctx.line_to(13.5, -62.0 + bob)
    ctx.curve_to(5.0, -56.0 + bob, -5.0, -56.0 + bob, -13.5, -62.0 + bob)
    ctx.close_path()
    ctx.fill()

    draw_ellipse(ctx, 0.0, -51.0 + bob, 12.2, 3.4, -0.05)
    set_col(ctx, "#14b8a6")
    ctx.fill()
    # Rose navel gem in diamond cutout
    draw_diamond(ctx, 1.0, -44.0 + bob, 6.2, "#bae6fd")
    draw_ellipse(ctx, 1.0, -44.0 + bob, 2.5, 3.2)
    set_col(ctx, "#f43f5e")
    ctx.fill()

    # 4. Neck, 4-eyed face, violet eye mask, feathered 80s bangs
    draw_cel_tapered_limb(ctx, 0.0, -75.0 + bob, 0.5, -80.0 + bob, 3.8, 3.3, "#e2f7f0", "#bae6fd", 1)
    draw_cel_face(
        ctx, cx=0.5, cy=-88.0 + bob, rx=11.8, ry=12.6,
        skin="#e2f7f0", shadow="#bae6fd",
        eye_y=-85.5 + bob, eye_x_back=-2.0, eye_x_front=5.5, eye_w=2.3, eye_h=2.6,
        iris_col="#38bdf8", brow_col="#9d174d",
        nose_style="button", nose_x=4.8, nose_y=-86.5 + bob,
        mouth_y=-81.5 + bob, mouth_style="grin",
        mood=p.mood,
        gem_forehead={"col": "#ffffff", "x": 1.0, "y": -95.0 + bob, "w": 2.6, "h": 3.4},
        extra_eyes=[
            {"x": -2.5, "y": -90.5 + bob, "w": 2.1, "h": 2.3, "iris": "#f43f5e"},
            {"x": 5.5, "y": -90.5 + bob, "w": 2.1, "h": 2.3, "iris": "#f43f5e"},
        ],
        is_overdrive=p.is_overdrive,
    )

    draw_ellipse(ctx, 2.0, -88.0 + bob, 11.2, 4.8)
    set_col(ctx, "#a78bfa", 0.55)
    ctx.fill_preserve()
    set_col(ctx, "#7c3aed")
    ctx.set_line_width(1.2)
    ctx.stroke()

    set_col(ctx, "#fbcfe8")
    ctx.new_path()
    ctx.move_to(-13.5, -80.0 + bob)
    ctx.curve_to(-16.0, -104.0 + bob, 1.0, -109.0 + bob, 13.5, -97.0 + bob)
    ctx.curve_to(12.0, -86.0 + bob, 11.5, -77.0 + bob, 8.5, -74.0 + bob)
    ctx.curve_to(7.5, -82.0 + bob, 8.0, -91.0 + bob, 2.0, -95.0 + bob)
    ctx.curve_to(-4.0, -97.0 + bob, -8.5, -92.0 + bob, -9.0, -80.0 + bob)
    ctx.close_path()
    ctx.fill_preserve()
    set_col(ctx, "#9d174d")
    ctx.set_line_width(1.4)
    ctx.stroke()

    # 5. Dancer arms + 80s neon-prism ribbons + fencing foil
    rc_b = p.arm_swing_b * 12.0
    rc_f = p.arm_swing_f * 12.0
    rear_rx = -22.0 - rc_b
    rear_ry = -89.0 + bob + rc_b * 0.3
    draw_articulated_arm(ctx, -10.0, -70.0 + bob, -18.0 - rc_b * 0.4, -78.0 + bob, rear_rx, rear_ry, "#d1fae5", "#d1fae5", 5.8, 4.6, "#d1fae5", 3.7)

    ctx.save()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    set_col(ctx, "#f472b6")
    ctx.set_line_width(3.0)
    ctx.new_path()
    ctx.move_to(rear_rx, rear_ry)
    ctx.curve_to(rear_rx - 16.0 + sw_x * 0.6, rear_ry + 12.0, rear_rx - 8.0 + sw_x, rear_ry + 30.0 + sw_y, rear_rx - 22.0 + sw_x * 1.1, rear_ry + 42.0 + sw_y)
    ctx.stroke()
    set_col(ctx, "#67e8f9")
    ctx.set_line_width(1.8)
    ctx.new_path()
    ctx.move_to(rear_rx, rear_ry)
    ctx.curve_to(rear_rx - 12.0 + sw_x * 0.5, rear_ry + 16.0, rear_rx - 14.0 + sw_x * 0.9, rear_ry + 28.0 + sw_y, rear_rx - 20.0 + sw_x, rear_ry + 40.0 + sw_y)
    ctx.stroke()
    ctx.restore()

    hand_x = 14.0 + strike * 16.0 + rc_f * 0.55
    hand_y = -58.0 + bob - max(0.0, strike) * 4.0 + rc_f * 0.35
    draw_articulated_arm(ctx, 10.0, -70.0 + bob, 14.0 + strike * 8.0 + rc_f * 0.25, -62.0 + bob, hand_x, hand_y, "#d1fae5", "#d1fae5", 6.2, 5.0, "#d1fae5", 3.9)

    ctx.save()
    ctx.translate(hand_x, hand_y)
    ctx.rotate(-0.42 if p.is_shielding else p.arm_swing_f * 0.14)
    set_col(ctx, "#f472b6")
    ctx.set_line_width(4.8)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.new_path()
    ctx.move_to(4.0, -1.0)
    ctx.line_to(39.0 + max(0.0, strike) * 10.0, -8.0 + max(0.0, strike) * 6.0)
    ctx.stroke()

    draw_cel_tapered_limb(ctx, 0.0, 0.0, 40.0 + max(0.0, strike) * 10.0, -8.0 + max(0.0, strike) * 6.0, 2.5, 0.8, "#f8fafc", "#cbd5e1", 1)
    set_col(ctx, "#f43f5e")
    ctx.new_path()
    ctx.arc(0.0, 0.0, 5.0, 0.0, math.pi * 2.0)
    ctx.fill_preserve()
    set_col(ctx, "#881337")
    ctx.set_line_width(1.4)
    ctx.stroke()
    draw_mini_star(ctx, 0.0, 0.0, 3.0, "#fde047")
    draw_mini_star(ctx, 40.0 + max(0.0, strike) * 10.0, -8.0 + max(0.0, strike) * 6.0, 3.8, "#ffffff")
    ctx.restore()


DRAW_FUSION_FN: dict[str, Callable[[cairo.Context, PoseState], None]] = {
    "smoky": draw_smoky_quartz,
    "rainbow2": draw_rainbow_quartz_2,
    "sunstone": draw_sunstone,
    "sugilite": draw_sugilite,
    "sardonyx": draw_sardonyx,
    "malachite": draw_malachite,
    "rainbowClassic": draw_rainbow_quartz_classic,
}


# ---------------------------------------------------------------------------
# Frame Renderer, 2.0px #0f172a Cel Exterior Ink Outline & 4x2 Sheet Compiler
# ---------------------------------------------------------------------------

def add_cel_ink_outline(sheet: Image.Image) -> Image.Image:
    """Add a bold, uniform 2.0px #0f172a (rgba(15, 23, 42, 235)) cartoon vector exterior outline."""
    rgba = sheet.convert("RGBA")
    alpha = rgba.getchannel("A")

    # Suppress tiny <11% dust specks while sharpening anti-aliased silhouettes for crisp vector ink
    seed = alpha.point(lambda a: 0 if a < 28 else min(255, int(a * 1.25)))

    dilated = seed
    for dx, dy, scale in (
        (-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
        (-1, -1, 1.0), (1, -1, 1.0), (-1, 1, 1.0), (1, 1, 1.0),
        (-2, 0, 1.0), (2, 0, 1.0), (0, -2, 1.0), (0, 2, 1.0),
        (-2, -1, 0.62), (2, -1, 0.62), (-2, 1, 0.62), (2, 1, 0.62),
        (-1, -2, 0.62), (1, -2, 0.62), (-1, 2, 0.62), (1, 2, 0.62),
    ):
        shifted = ImageChops.offset(seed, dx, dy)
        if scale < 1.0:
            shifted = shifted.point(lambda v, s=scale: int(v * s))
        dilated = ImageChops.lighter(dilated, shifted)

    interior = alpha.point(lambda a: 255 if a >= 250 else 0)
    outline_mask = ImageChops.subtract(dilated, interior)
    ink_alpha = outline_mask.point(lambda v: (v * 235) // 255)

    ink_layer = Image.new("RGBA", rgba.size, (15, 23, 42, 0))
    ink_layer.putalpha(ink_alpha)
    return Image.alpha_composite(ink_layer, rgba)


def render_frame(fid: str, anim: str, frame_idx: int) -> Image.Image:
    """Render one un-outlined 384x272 RGBA frame anchored consistently at FOOT_Y=260."""
    p = build_pose(fid, anim, frame_idx)
    scale = FUSION_SCALE[fid]

    # Oversized 2x supersampled scratch canvas so wide weapons & energy waves never clip
    pad_w = 560 * SUPERSAMPLE
    pad_h = 400 * SUPERSAMPLE
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, pad_w, pad_h)
    ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    ctx.scale(SUPERSAMPLE, SUPERSAMPLE)

    anchor_x = 260.0 + p.lunge_x
    anchor_y = 320.0 + p.lift_y

    ctx.save()
    ctx.translate(anchor_x, anchor_y)
    ctx.scale(scale * p.sx, scale * p.sy)
    if p.torso_tilt:
        ctx.rotate(p.torso_tilt)

    if p.spin_angle:
        pivot_y = -54.0
        draw_spin_ribbon(ctx, pivot_y, 44.0, p.spin_angle, FUSION_PALETTES[fid]["glow"])
        ctx.translate(0.0, pivot_y)
        ctx.rotate(p.spin_angle)
        ctx.translate(0.0, -pivot_y)

    draw_aura_back(ctx, fid, p)
    DRAW_FUSION_FN[fid](ctx, p)
    draw_aura_front(ctx, fid, p)
    ctx.restore()

    full_img = Image.frombuffer("RGBA", (pad_w, pad_h), surf.get_data(), "raw", "BGRa").copy()
    padded_1x = full_img.resize((560, 400), Image.Resampling.LANCZOS)
    bbox = padded_1x.getbbox()
    assert bbox is not None

    x0, y0, x1, y1 = bbox
    bw, bh = x1 - x0, y1 - y0
    margin_x = 10
    margin_y = 6
    max_w = OUT_W - margin_x * 2
    max_h = OUT_H - margin_y * 2

    out = Image.new("RGBA", (OUT_W, OUT_H), (0, 0, 0, 0))
    if bw <= max_w and bh <= max_h:
        crop = padded_1x.crop(bbox)
        # Anchor horizontally around cell spine (180), shifting only if needed to preserve >=10px cell margin
        paste_x = round(180 - (260 - x0))
        paste_x = max(margin_x, min(OUT_W - margin_x - bw, paste_x))
        # Map anchor_y=320 to FOOT_Y=260 (-60 offset), clamping safely inside cell bounds
        paste_y = round(y0 - (320 - FOOT_Y))
        paste_y = max(margin_y, min(OUT_H - margin_y - bh, paste_y))
        out.paste(crop, (paste_x, paste_y), crop)
    else:
        fit = min(max_w / bw, max_h / bh)
        nw = max(1, round(bw * fit))
        nh = max(1, round(bh * fit))
        crop = padded_1x.crop(bbox).resize((nw, nh), Image.Resampling.LANCZOS)
        paste_x = (OUT_W - nw) // 2
        paste_y = (OUT_H - nh) // 2 if anim in ("jump", "frontflip", "v_ult_charge") else (FOOT_Y - nh)
        paste_y = max(margin_y, min(OUT_H - margin_y - nh, paste_y))
        out.paste(crop, (paste_x, paste_y), crop)
    return out


def assemble_4x2_sheet(cells: list[Image.Image]) -> Image.Image:
    """Assemble 8 (384x272) cells into a 1536x544 RGBA sprite sheet."""
    assert len(cells) == COLS * ROWS
    sheet = Image.new("RGBA", (SHEET_W, SHEET_H), (0, 0, 0, 0))
    for idx, cell in enumerate(cells):
        col = idx % COLS
        row = idx // COLS
        sheet.paste(cell, (col * OUT_W, row * OUT_H), cell)
    return sheet


def save_sheet_bundle(
    raw_sheet: Image.Image,
    raw_png_path: Path,
    out_webp_path: Path,
    anim_copy_path: Path,
) -> tuple[Image.Image, int]:
    """Save clean raw 1536x544 PNG, apply 2.0px #0f172a cel outline, and save WebP sheets."""
    assert raw_sheet.size == (SHEET_W, SHEET_H)
    assert raw_sheet.mode == "RGBA"

    raw_png_path.parent.mkdir(parents=True, exist_ok=True)
    raw_sheet.save(raw_png_path, "PNG", optimize=True)

    inked_sheet = add_cel_ink_outline(raw_sheet)
    out_webp_path.parent.mkdir(parents=True, exist_ok=True)
    inked_sheet.save(out_webp_path, "WEBP", quality=82, method=5)

    anim_copy_path.parent.mkdir(parents=True, exist_ok=True)
    inked_sheet.save(anim_copy_path, "WEBP", quality=82, method=5)

    return inked_sheet, out_webp_path.stat().st_size


def main() -> int:
    SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    ANIMATIONS_DIR.mkdir(parents=True, exist_ok=True)

    total_frames = 0
    total_sheets = 0

    for fid in FUSIONS:
        char_dir = ANIMATIONS_DIR / fid
        char_dir.mkdir(parents=True, exist_ok=True)

        readme = char_dir / "README.txt"
        if readme.exists():
            readme.unlink()

        # Render & cache all individual poses for this fusion
        cache: dict[tuple[str, int], Image.Image] = {}

        def get_raw_cell(anim_name: str, idx: int) -> Image.Image:
            key = (anim_name, idx)
            if key not in cache:
                cell = render_frame(fid, anim_name, idx)
                assert cell.size == (OUT_W, OUT_H)
                assert cell.mode == "RGBA"
                assert cell.getbbox() is not None, f"Empty frame: {fid}/{anim_name}/{idx}"
                cache[key] = cell
            return cache[key]

        # 1. Base Action 4x2 Sheet
        action_raw = assemble_4x2_sheet([get_raw_cell(a, i) for a, i in ACTION_SHEET_SPECS])
        _, action_kb = save_sheet_bundle(
            action_raw,
            SPRITES_DIR / f"raw_{fid}.png",
            SPRITES_DIR / f"{fid}.webp",
            char_dir / f"{fid}_action_sheet.webp",
        )

        # 2. Dedicated 8-Frame Run 4x2 Sheet
        run_raw = assemble_4x2_sheet([get_raw_cell(a, i) for a, i in RUN_SHEET_SPECS])
        inked_run_sheet, run_kb = save_sheet_bundle(
            run_raw,
            SPRITES_DIR / f"raw_{fid}_run.png",
            SPRITES_DIR / f"{fid}_run.webp",
            char_dir / f"{fid}_run_idle_sheet.webp",
        )

        # 3. Dedicated 8-Frame Skills & Power 4x2 Sheet
        skills_raw = assemble_4x2_sheet([get_raw_cell(a, i) for a, i in SKILLS_SHEET_SPECS])
        _, skills_kb = save_sheet_bundle(
            skills_raw,
            SPRITES_DIR / f"raw_{fid}_skills.png",
            SPRITES_DIR / f"{fid}_skills.webp",
            char_dir / f"{fid}_skills_sheet.webp",
        )
        total_sheets += 3

        # 4. Individual inked 384x272 RGBA PNG frames in assets/animations/<fid>/<anim>/
        char_frames = 0
        for anim_name, count in ANIM_SPECS:
            sub_dir = char_dir / anim_name
            sub_dir.mkdir(parents=True, exist_ok=True)
            for idx in range(count):
                out_path = sub_dir / f"frame_{idx + 1:02d}.png"
                if anim_name == "run":
                    col = idx % COLS
                    row = idx // COLS
                    inked_cell = inked_run_sheet.crop((col * OUT_W, row * OUT_H, (col + 1) * OUT_W, (row + 1) * OUT_H))
                else:
                    inked_cell = add_cel_ink_outline(get_raw_cell(anim_name, idx))
                inked_cell.save(out_path, "PNG", optimize=True)
                char_frames += 1
                total_frames += 1

        print(
            f"Compiled {fid:14s}: "
            f"{fid}.webp ({action_kb / 1024:.1f} KB), "
            f"{fid}_run.webp ({run_kb / 1024:.1f} KB), "
            f"{fid}_skills.webp ({skills_kb / 1024:.1f} KB), "
            f"{char_frames} PNG frames"
        )

    print(
        f"Done! Compiled {total_sheets} HD 4x2 sheets (1536x544) and "
        f"{total_frames} animation frames across {len(FUSIONS)} Canonical Fusions."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
