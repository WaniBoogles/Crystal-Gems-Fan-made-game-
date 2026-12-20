#!/usr/bin/env python3
"""
Crystal Gems! — Corrupted Gem Monster & Boss 2D Cel-Shaded Sprite Sheet Exporter.

Renders 2x supersampled, flat Cartoon Network cel-shaded 2-frame sprite sheets
(Cell 0 = Idle/Move A, Cell 1 = Attack/Move B; 512x256 RGBA WebP = 2 cells of 256x256)
with bold 2.0px #0f172a exterior vector ink outlines, organic silhouettes, expressive
monster eyes, faceted cracked gems, and crisp 2-tone cel shading for all 29 enemy & boss types.

Outputs:
  1. assets/enemies/<type>.webp   (512x256 RGBA WebP per enemy/boss type)
  2. src/enemy-sprites-data.js    (window.ENEMY_SPRITE_META + window.ENEMY_SPRITES base64 map)

Usage:
    python3 tools/export_enemy_sprites.py
"""
from __future__ import annotations

import base64
import json
import math
from pathlib import Path
from typing import Callable

import cairo
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "assets" / "enemies"
OUT_JS = ROOT / "src" / "enemy-sprites-data.js"

COLS = 2
ROWS = 1
CELL_W = 256
CELL_H = 256
SHEET_W = COLS * CELL_W
SHEET_H = ROWS * CELL_H
FOOT_Y = 244
SUPERSAMPLE = 2
WEBP_QUALITY = 84
WEBP_METHOD = 5

ALL_ENEMY_TYPES: tuple[str, ...] = (
    # Minions (15)
    "centipeetle",
    "acid_centipeetle",
    "winged_centipeetle",
    "blade_quartz",
    "cluster",
    "ice_monster",
    "snow_monster",
    "ice_gargoyle",
    "spire_harpy",
    "volcanic_firebird",
    "forge_automaton",
    "destabilizer_soldier",
    "robonoid_scout",
    "carnelian_enforcer",
    "obsidian",
    # Bosses (14)
    "boss_spitter",
    "boss_centipeetle",
    "boss_ice_guardian",
    "boss_cluster_titan",
    "boss_cluster_core",
    "boss_forge_guardian",
    "boss_jasper",
    "boss_quartz_beast",
    "boss_agate_warden",
    "boss_topaz_fusion",
    "boss_robonoid_titan",
    "boss_white_diamond",
    "boss_giant_bird",
    "boss_jasper_dummy",
)


# ---------------------------------------------------------------------------
# Color & Cel-Shading Vector Primitives
# ---------------------------------------------------------------------------

def hex_rgba(color: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    c = color.strip().lstrip("#")
    if len(c) == 3:
        c = "".join(ch * 2 for ch in c)
    r = int(c[0:2], 16) / 255.0
    g = int(c[2:4], 16) / 255.0
    b = int(c[4:6], 16) / 255.0
    return (r, g, b, alpha)


def set_col(ctx: cairo.Context, color: str, alpha: float = 1.0) -> None:
    ctx.set_source_rgba(*hex_rgba(color, alpha))


def add_cel_ink_outline(sheet: Image.Image) -> Image.Image:
    """Apply bold 2.0px #0f172a cartoon exterior ink outline around opaque silhouettes."""
    rgba = sheet.convert("RGBA")
    alpha = rgba.getchannel("A")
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
    ink_alpha = outline_mask.point(lambda v: (v * 238) // 255)

    ink_layer = Image.new("RGBA", rgba.size, (15, 23, 42, 0))
    ink_layer.putalpha(ink_alpha)
    return Image.alpha_composite(ink_layer, rgba)


def draw_cel_ellipse(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    rot: float,
    base_col: str,
    shadow_col: str,
    hi_col: str | None = None,
    ink_col: str = "#0f172a",
    lw: float = 1.6,
) -> None:
    ctx.save()
    ctx.translate(cx, cy)
    if rot:
        ctx.rotate(rot)
    ctx.scale(rx, ry)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()

    set_col(ctx, base_col)
    ctx.fill_preserve()

    ctx.save()
    ctx.clip()
    # Hard lower-right 2-tone cel shadow
    ctx.save()
    ctx.translate(cx + rx * 0.22, cy + ry * 0.28)
    if rot:
        ctx.rotate(rot)
    ctx.scale(rx * 1.02, ry * 1.02)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, shadow_col, 0.85)
    # Use inverse clip trick via even-odd or draw shadow crescent directly
    ctx.restore()

    # Cleaner direct shadow + highlight inside clip:
    ctx.save()
    ctx.translate(cx, cy)
    if rot:
        ctx.rotate(rot)
    ctx.scale(rx, ry)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    ctx.save()
    ctx.clip()
    # Lower shadow band
    ctx.save()
    ctx.translate(cx, cy)
    if rot:
        ctx.rotate(rot)
    set_col(ctx, shadow_col)
    ctx.move_to(-rx * 1.2, ry * 0.22)
    ctx.curve_to(-rx * 0.3, ry * 0.45, rx * 0.5, ry * 0.38, rx * 1.2, -ry * 0.1)
    ctx.line_to(rx * 1.2, ry * 1.2)
    ctx.line_to(-rx * 1.2, ry * 1.2)
    ctx.close_path()
    ctx.fill()
    if hi_col:
        set_col(ctx, hi_col, 0.82)
        ctx.save()
        ctx.translate(-rx * 0.22, -ry * 0.46)
        ctx.scale(rx * 0.56, ry * 0.26)
        ctx.arc(0, 0, 1.0, 0, math.tau)
        ctx.restore()
        ctx.fill()
    ctx.restore()
    ctx.restore()

    # Ink stroke
    ctx.save()
    ctx.translate(cx, cy)
    if rot:
        ctx.rotate(rot)
    ctx.scale(rx, ry)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, ink_col)
    ctx.set_line_width(lw)
    ctx.stroke()


def fill_cel_shape(
    ctx: cairo.Context,
    trace_fn: Callable[[], None],
    base_col: str,
    shadow_col: str,
    hi_col: str | None = None,
    ink_col: str = "#0f172a",
    lw: float = 1.7,
    shadow_y_bias: float = 10.0,
    hi_rect: tuple[float, float, float, float] | None = None,
    shadow_rect: tuple[float, float, float, float] | None = None,
) -> None:
    """Fill an arbitrary Bezier silhouette with crisp 2-tone cel shading and dark ink."""
    trace_fn()
    set_col(ctx, base_col)
    ctx.fill_preserve()

    ctx.save()
    ctx.clip()
    x0, y0, x1, y1 = ctx.path_extents()
    w = max(1.0, x1 - x0)
    h = max(1.0, y1 - y0)

    if shadow_rect is not None:
        sx, sy, sw, sh = shadow_rect
        set_col(ctx, shadow_col)
        ctx.rectangle(sx, sy, sw, sh)
        ctx.fill()
    else:
        set_col(ctx, shadow_col)
        ctx.move_to(x0 - 4, y0 + h * 0.58 + shadow_y_bias * 0.15)
        ctx.curve_to(x0 + w * 0.35, y0 + h * 0.72, x0 + w * 0.75, y0 + h * 0.62, x1 + 4, y0 + h * 0.38)
        ctx.line_to(x1 + 4, y1 + 4)
        ctx.line_to(x0 - 4, y1 + 4)
        ctx.close_path()
        ctx.fill()

    if hi_col is not None:
        set_col(ctx, hi_col, 0.86)
        if hi_rect is not None:
            hx, hy, hw, hh = hi_rect
            ctx.rectangle(hx, hy, hw, hh)
            ctx.fill()
        else:
            ctx.move_to(x0 - 4, y0 - 4)
            ctx.line_to(x1 + 4, y0 - 4)
            ctx.line_to(x1 + 4, y0 + h * 0.22)
            ctx.curve_to(x0 + w * 0.65, y0 + h * 0.18, x0 + w * 0.28, y0 + h * 0.26, x0 - 4, y0 + h * 0.36)
            ctx.close_path()
            ctx.fill()
    ctx.restore()

    trace_fn()
    set_col(ctx, ink_col)
    ctx.set_line_width(lw)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()


def draw_cracked_gem(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    r: float,
    core_col: str,
    rim_col: str = "#ffffff",
    shape: str = "pentagon",
    cracked: bool = True,
) -> None:
    ctx.save()
    ctx.translate(cx, cy)

    def trace_outer() -> None:
        ctx.new_path()
        if shape == "diamond":
            ctx.move_to(0, -r * 1.15)
            ctx.line_to(r * 0.88, 0)
            ctx.line_to(0, r * 1.15)
            ctx.line_to(-r * 0.88, 0)
        elif shape == "hex":
            for i in range(6):
                a = i * math.tau / 6 - math.pi / 2
                px, py = math.cos(a) * r, math.sin(a) * r
                ctx.move_to(px, py) if i == 0 else ctx.line_to(px, py)
        else:
            ctx.move_to(0, -r)
            ctx.line_to(r * 0.9, -r * 0.22)
            ctx.line_to(r * 0.58, r * 0.92)
            ctx.line_to(-r * 0.64, r * 0.88)
            ctx.line_to(-r * 0.92, -r * 0.24)
        ctx.close_path()

    trace_outer()
    set_col(ctx, core_col)
    ctx.fill_preserve()

    # Crisp bevel facet
    ctx.save()
    ctx.clip()
    set_col(ctx, "#09090b", 0.26)
    ctx.move_to(-r, r * 0.1)
    ctx.line_to(r, -r * 0.1)
    ctx.line_to(r, r * 1.2)
    ctx.line_to(-r, r * 1.2)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, rim_col, 0.78)
    ctx.move_to(0, -r * 0.65)
    ctx.line_to(r * 0.44, -r * 0.08)
    ctx.line_to(0, r * 0.28)
    ctx.line_to(-r * 0.42, -r * 0.12)
    ctx.close_path()
    ctx.fill()

    set_col(ctx, "#ffffff", 0.92)
    ctx.arc(-r * 0.25, -r * 0.35, max(1.1, r * 0.14), 0, math.tau)
    ctx.fill()
    ctx.restore()

    # Outer border
    trace_outer()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(max(1.3, r * 0.17))
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()

    if cracked:
        set_col(ctx, "#09090b", 0.92)
        ctx.set_line_width(max(1.0, r * 0.13))
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(-r * 0.44, -r * 0.52)
        ctx.line_to(0, 0)
        ctx.line_to(r * 0.52, r * 0.44)
        ctx.move_to(0, 0)
        ctx.line_to(-r * 0.28, r * 0.68)
        ctx.stroke()

    ctx.restore()


def draw_horror_fangs(
    ctx: cairo.Context,
    x: float,
    y: float,
    count: int,
    total_w: float,
    tooth_h: float,
    dir_y: float = 1.0,
    col: str = "#fef9c3",
) -> None:
    ctx.save()
    step = total_w / max(1, count)
    ctx.set_line_width(1.1)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    for i in range(count):
        fx = x + i * step
        h = tooth_h * (1.28 if (i == 0 or i == count - 1) else 1.0)
        ctx.move_to(fx, y)
        ctx.line_to(fx + step * 0.5, y + h * dir_y)
        ctx.line_to(fx + step, y)
        ctx.close_path()
        set_col(ctx, col)
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.stroke()
    ctx.restore()


def draw_predator_eye(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    rot: float = -0.2,
    sclera_col: str = "#fef08a",
    pupil_col: str = "#09090b",
    slit: bool = True,
    angry_brow: bool = True,
) -> None:
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rot)
    ctx.save()
    ctx.scale(rx, ry)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, sclera_col)
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.3)
    ctx.stroke()

    # Pupil
    ctx.save()
    if slit:
        ctx.scale(max(1.0, rx * 0.30), ry * 0.85)
    else:
        ctx.scale(rx * 0.45, ry * 0.45)
    ctx.arc(0.15, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, pupil_col)
    ctx.fill()

    # Crisp cartoon glint
    set_col(ctx, "#ffffff", 0.95)
    ctx.arc(-rx * 0.25, -ry * 0.3, max(1.0, ry * 0.26), 0, math.tau)
    ctx.fill()

    if angry_brow:
        set_col(ctx, "#0f172a")
        ctx.set_line_width(max(1.5, ry * 0.38))
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(-rx * 1.1, -ry * 1.05)
        ctx.line_to(rx * 0.95, -ry * 0.55)
        ctx.stroke()
    ctx.restore()


# ---------------------------------------------------------------------------
# Individual Monster & Boss Cel Vector Artists (Model space: y=0 at feet, facing +X)
# ---------------------------------------------------------------------------

def draw_centipeetle_common(ctx: cairo.Context, frame: int, variant: str) -> None:
    atk = frame == 1
    bob = 2.0 if atk else 0.0
    lunge = 5.0 if atk else 0.0
    leg_sway = 5.0 if atk else -3.0

    is_acid = variant == "acid_centipeetle"
    is_winged = variant == "winged_centipeetle"

    shell_dark = "#14532d" if is_acid else "#052e16"
    shell_mid = "#4d7c0f" if is_acid else "#15803d"
    shell_hi = "#a3e635" if is_acid else "#4ade80"
    spike_col = "#bef264" if is_acid else "#4ade80"
    rim_col = "#ecfccb" if is_acid else "#86efac"

    # Aerial wings (if winged_centipeetle)
    if is_winged:
        wing_angle_a = -0.35 if not atk else 0.42
        wing_angle_b = -0.58 if not atk else 0.24
        for root_x, root_y, ang, wlen, alpha in (
            (-4, -34 + bob, wing_angle_a, 34, 0.72),
            (6, -37 + bob, wing_angle_b, 30, 0.60),
        ):
            ctx.save()
            ctx.translate(root_x, root_y)
            ctx.rotate(ang)
            ctx.move_to(0, 0)
            ctx.curve_to(-wlen * 0.45, -wlen * 0.72, -wlen * 1.05, -wlen * 0.32, -wlen, 4)
            ctx.curve_to(-wlen * 0.58, wlen * 0.22, -wlen * 0.2, 6, 0, 2)
            ctx.close_path()
            set_col(ctx, "#86efac", alpha)
            ctx.fill_preserve()
            set_col(ctx, "#0f172a")
            ctx.set_line_width(1.6)
            ctx.stroke()
            # Wing veins
            set_col(ctx, "#dcfce7", 0.85)
            ctx.set_line_width(1.1)
            ctx.move_to(0, 0)
            ctx.curve_to(-wlen * 0.45, -wlen * 0.35, -wlen * 0.85, -wlen * 0.14, -wlen * 0.94, 1)
            ctx.move_to(-wlen * 0.35, -wlen * 0.22)
            ctx.line_to(-wlen * 0.65, -wlen * 0.42)
            ctx.stroke()
            ctx.restore()

    # Multi-jointed scythe legs (4 pairs visible)
    foot_base = -8.0 if is_winged else 0.0
    for idx in range(4):
        lx = -20 + idx * 11.5 + lunge * 0.3
        wg = leg_sway if idx % 2 == 0 else -leg_sway
        ctx.save()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.move_to(lx, -16 + bob)
        ctx.line_to(lx - 8 + wg * 0.3, -8 + bob * 0.5)
        ctx.line_to(lx - 2 + wg * 0.65, foot_base)
        set_col(ctx, "#022c22")
        ctx.set_line_width(4.8)
        ctx.stroke_preserve()
        set_col(ctx, spike_col)
        ctx.set_line_width(2.0)
        ctx.stroke()
        ctx.restore()

    # Swept back whip antennae
    ctx.save()
    set_col(ctx, "#052e16")
    ctx.set_line_width(3.4)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(14 + lunge, -40 + bob)
    ctx.curve_to(4 + lunge, -58 + bob, -10, -56 + bob + (3 if atk else -2), -18, -48 + bob)
    ctx.stroke_preserve()
    set_col(ctx, rim_col)
    ctx.set_line_width(1.6)
    ctx.stroke()
    ctx.restore()

    # Segmented armored chitin thorax (3 overlapping organic segments)
    segs = [
        (-21, -20 + bob, 12.5, 10.5),
        (-6, -25 + bob, 14.8, 12.8),
        (11 + lunge * 0.7, -28 + bob, 16.5, 14.5),
    ]
    for si, (sx, sy, srx, sry) in enumerate(segs):
        # Dorsal spike behind segment
        ctx.move_to(sx - 4, sy - sry * 0.75)
        ctx.line_to(sx - 12 - (2 if atk else 0), sy - sry * 1.58)
        ctx.line_to(sx + 4, sy - sry * 0.80)
        ctx.close_path()
        set_col(ctx, spike_col)
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.5)
        ctx.stroke()

        draw_cel_ellipse(ctx, sx, sy, srx, sry, -0.14, shell_mid, shell_dark, shell_hi, "#0f172a", 1.8)

        # Acid pustule sacs on acid_centipeetle
        if is_acid:
            pr = 3.8 if not atk else 4.5
            draw_cel_ellipse(ctx, sx, sy + 3.5, pr, pr * 0.85, 0, "#a3e635", "#65a30d", "#ecfccb", "#14532d", 1.2)

    # Acid spit droplets on attack frame
    if is_acid:
        for dx, dy, dr in ((34 + lunge, -15 + bob, 2.8), (41 + lunge, -24 + bob, 2.1)):
            ctx.arc(dx, dy, dr, 0, math.tau)
            set_col(ctx, "#bef264")
            ctx.fill_preserve()
            set_col(ctx, "#14532d")
            ctx.set_line_width(1.0)
            ctx.stroke()

    # Serrated pincher mandibles (open wide on Frame 1)
    jaw_open = 6.5 if atk else 1.0
    for sgn in (-1, 1):
        ctx.move_to(22 + lunge, -28 + sgn * 8 + bob)
        ctx.curve_to(
            38 + lunge, -28 + sgn * (16 + jaw_open) + bob,
            43 + lunge, -28 + sgn * (4 + jaw_open * 0.6) + bob,
            26 + lunge, -28 + sgn * 3 + bob,
        )
        ctx.close_path()
        set_col(ctx, rim_col)
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.6)
        ctx.stroke()
    draw_horror_fangs(ctx, 23 + lunge, -28 - jaw_open * 0.3 + bob, 3, 12, 4.8, 1)

    # Cyclops cracked gem-eye
    eye_col = "#ef4444" if (atk and is_acid) else ("#84cc16" if is_acid else "#22c55e")
    draw_cracked_gem(ctx, 21 + lunge, -28 + bob, 11.5, eye_col, "#dcfce7")
    ctx.save()
    ctx.translate(23.5 + lunge, -28 + bob)
    ctx.scale(2.4 if not atk else 1.9, 7.2)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, "#021c0e")
    ctx.fill()
    set_col(ctx, "#fef9c3")
    ctx.arc(24.2 + lunge, -31.5 + bob, 2.0, 0, math.tau)
    ctx.fill()


def draw_mother_centipeetle(ctx: cairo.Context, frame: int, is_queen: bool) -> None:
    atk = frame == 1
    bob = 3.5 if atk else 0.0
    lunge = 7.0 if atk else 0.0
    leg_sway = 7.0 if atk else -4.0

    # 6 heavy scythe legs
    for i in range(6):
        lx = -46 + i * 16 + lunge * 0.25
        wg = leg_sway if i % 2 == 0 else -leg_sway
        ctx.save()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.move_to(lx, -34 + bob * 0.5)
        ctx.line_to(lx - 14 + wg * 0.35, -14 + bob * 0.3)
        ctx.line_to(lx - 5 + wg * 0.75, 0)
        set_col(ctx, "#022c22")
        ctx.set_line_width(6.4)
        ctx.stroke_preserve()
        set_col(ctx, "#4ade80" if not is_queen else "#2dd4bf")
        ctx.set_line_width(2.4)
        ctx.stroke()
        ctx.restore()

    # 4 massive armored brood-queen segments
    humps = [
        (-50, -48 + bob, 27, 23),
        (-19, -58 + bob, 34, 29),
        (16, -66 + bob, 39, 34),
        (48 + lunge * 0.6, -66 + bob, 32, 29),
    ]
    base_c = "#15803d" if not is_queen else "#0f766e"
    dark_c = "#052e16" if not is_queen else "#042f2e"
    hi_c = "#4ade80" if not is_queen else "#5eead4"
    for hx, hy, hrx, hry in humps:
        ctx.move_to(hx - 6, hy - hry * 0.8)
        ctx.line_to(hx - 17, hy - hry * 1.48)
        ctx.line_to(hx + 8, hy - hry * 0.88)
        ctx.close_path()
        set_col(ctx, hi_c)
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.8)
        ctx.stroke()
        draw_cel_ellipse(ctx, hx, hy, hrx, hry, -0.08, base_c, dark_c, hi_c, "#0f172a", 2.0)

    # Spiky cream-white mane (canon Mother Centipeetle!)
    def trace_mane() -> None:
        ctx.new_path()
        ctx.move_to(44 + lunge * 0.6, -90 + bob)
        ctx.line_to(20, -128 + bob)
        ctx.line_to(30, -96 + bob)
        ctx.line_to(-4, -122 + bob)
        ctx.line_to(14, -88 + bob)
        ctx.line_to(-20, -106 + bob)
        ctx.line_to(16, -74 + bob)
        ctx.line_to(54 + lunge * 0.6, -88 + bob)
        ctx.close_path()

    fill_cel_shape(ctx, trace_mane, "#f8fafc", "#cbd5e1", "#ffffff", "#0f172a", 1.8)

    if is_queen:
        # Twin jagged teal crown horns on boss_centipeetle
        for dx, tip_x, tip_y in ((40, 26, -138), (54, 62, -134)):
            ctx.move_to(dx + lunge, -90 + bob)
            ctx.line_to(tip_x + lunge, tip_y + bob)
            ctx.line_to(dx + 11 + lunge, -86 + bob)
            ctx.close_path()
            set_col(ctx, "#2dd4bf")
            ctx.fill_preserve()
            set_col(ctx, "#0f172a")
            ctx.set_line_width(1.8)
            ctx.stroke()

    # Crushing acid mandibles
    jaw = 11.0 if atk else 2.0
    for sgn in (-1, 1):
        ctx.move_to(62 + lunge, -66 + sgn * 14 + bob)
        ctx.curve_to(
            94 + lunge, -66 + sgn * (28 + jaw) + bob,
            102 + lunge, -66 + sgn * (8 + jaw * 0.5) + bob,
            72 + lunge, -66 + sgn * 5 + bob,
        )
        ctx.close_path()
        set_col(ctx, "#14532d")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(2.0)
        ctx.stroke()
    draw_horror_fangs(ctx, 61 + lunge, -68 - jaw * 0.25 + bob, 4, 24, 8.5, 1)

    # Acid droplets
    for ax, ay, ar in ((86 + lunge, -42 + bob, 3.8), (97 + lunge, -53 + bob, 3.0)):
        ctx.arc(ax, ay + (4 if atk else 0), ar, 0, math.tau)
        set_col(ctx, "#a3e635")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.2)
        ctx.stroke()

    # Massive fractured cyclops gem eye
    draw_cracked_gem(ctx, 59 + lunge, -66 + bob, 20.5, "#ef4444" if atk else "#22c55e", "#dcfce7")
    ctx.save()
    ctx.translate(63 + lunge, -66 + bob)
    ctx.scale(4.2 if not atk else 3.2, 12.5)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, "#052e16")
    ctx.fill()
    set_col(ctx, "#ffffff")
    ctx.arc(65 + lunge, -71 + bob, 3.4, 0, math.tau)
    ctx.fill()


def draw_blade_quartz(ctx: cairo.Context, frame: int, is_carnelian: bool = False) -> None:
    atk = frame == 1
    bob = 2.5 if atk else 0.0
    lunge = 5.0 if atk else 0.0

    dark = "#7c2d12" if is_carnelian else "#4c0519"
    mid = "#ea580c" if is_carnelian else "#9f1239"
    hi = "#fb923c" if is_carnelian else "#e11d48"
    gem_c = "#fb923c" if is_carnelian else "#f43f5e"
    stripe_c = "#9a3412" if is_carnelian else "#e11d48"

    # Muscular clawed legs
    stride = 6.0 if atk else 0.0
    for idx, hx in enumerate((-11 - stride * 0.5, 11 + stride * 0.8)):
        def trace_leg() -> None:
            ctx.new_path()
            ctx.move_to(hx - 6.5, -20 + bob)
            ctx.line_to(hx + 6.5, -20 + bob)
            ctx.line_to(hx + 7.5, 0)
            ctx.line_to(hx - 7.5, 0)
            ctx.close_path()
        fill_cel_shape(ctx, trace_leg, mid, dark, None, "#0f172a", 1.7)
        # Toe claws
        for cx in (hx - 4, hx + 2):
            ctx.move_to(cx, -1)
            ctx.line_to(cx + 5, 0)
            ctx.line_to(cx + 3, -4)
            ctx.close_path()
            set_col(ctx, "#f8fafc")
            ctx.fill()

    # Hunched Quartz beast torso
    def trace_torso() -> None:
        ctx.new_path()
        ctx.move_to(-19, -18 + bob)
        ctx.curve_to(-22, -32 + bob, -17 + lunge * 0.4, -46 + bob, 0 + lunge * 0.5, -50 + bob)
        ctx.curve_to(14 + lunge * 0.5, -50 + bob, 20 + lunge * 0.5, -36 + bob, 19 + lunge * 0.3, -18 + bob)
        ctx.close_path()

    fill_cel_shape(ctx, trace_torso, mid, dark, hi, "#0f172a", 1.9)

    # Tiger stripes
    set_col(ctx, stripe_c)
    for i in range(3):
        ctx.move_to(-13, -36 + bob + i * 6)
        ctx.line_to(-3, -32 + bob + i * 6)
        ctx.line_to(-8, -28 + bob + i * 6)
        ctx.close_path()
        ctx.fill()

    # Dorsal crystal spines
    for s in (-13, -4, 5):
        ctx.move_to(s, -44 + bob)
        ctx.line_to(s - 4, -59 + bob)
        ctx.line_to(s + 4, -44 + bob)
        ctx.close_path()
        set_col(ctx, "#fdba74" if is_carnelian else "#fb7185")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.4)
        ctx.stroke()

    if is_carnelian:
        # Wild spiky crimson-orange mane for Carnelian Enforcer
        def trace_cmane() -> None:
            ctx.new_path()
            ctx.move_to(-12, -46 + bob)
            ctx.line_to(-24, -64 + bob)
            ctx.line_to(-8, -54 + bob)
            ctx.line_to(-12, -68 + bob)
            ctx.line_to(2, -55 + bob)
            ctx.line_to(14, -64 + bob)
            ctx.line_to(14, -46 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_cmane, "#fef3c7", "#fdba74", "#ffffff", "#0f172a", 1.6)

    # Cracked shoulder gem
    draw_cracked_gem(ctx, -5, -32 + bob, 7.5, gem_c, "#ffe4e6")

    # Snarling skull-mask head
    def trace_head() -> None:
        ctx.new_path()
        ctx.move_to(-8 + lunge * 0.6, -46 + bob)
        ctx.line_to(10 + lunge * 0.7, -58 + bob)
        ctx.line_to(22 + lunge * 0.8, -46 + bob)
        ctx.line_to(16 + lunge * 0.8, -33 + bob)
        ctx.line_to(-1 + lunge * 0.6, -35 + bob)
        ctx.close_path()

    fill_cel_shape(ctx, trace_head, mid, dark, hi, "#0f172a", 1.8)
    draw_horror_fangs(ctx, 5 + lunge * 0.7, -38 + bob, 4, 14, 5.2, 1)
    draw_predator_eye(ctx, 8 + lunge * 0.7, -46 + bob, 4.5, 2.7, -0.22, "#fef08a", "#7f1d1d")

    if is_carnelian:
        # Heavy spiked quartz gauntlet punch!
        ctx.save()
        ctx.translate(16 + lunge, -34 + bob)
        ctx.rotate(0.15 if atk else -0.45)
        def trace_fist() -> None:
            ctx.new_path()
            ctx.move_to(0, -6)
            ctx.line_to(24, -10)
            ctx.line_to(30, 0)
            ctx.line_to(22, 10)
            ctx.line_to(0, 6)
            ctx.close_path()
        fill_cel_shape(ctx, trace_fist, "#fb923c", "#9a3412", "#fef08a", "#0f172a", 1.8)
        ctx.restore()
    else:
        # Massive faceted rose-quartz blade forearm
        ctx.save()
        ctx.translate(15 + lunge, -30 + bob)
        ctx.rotate(0.58 if atk else -0.22)
        def trace_blade() -> None:
            ctx.new_path()
            ctx.move_to(-2, -6)
            ctx.line_to(12, -2)
            ctx.line_to(36, -24)
            ctx.line_to(16, 8)
            ctx.line_to(-2, 6)
            ctx.close_path()
        fill_cel_shape(ctx, trace_blade, "#f43f5e", "#9f1239", "#fff1f2", "#0f172a", 1.8)
        set_col(ctx, "#ffffff")
        ctx.set_line_width(1.3)
        ctx.move_to(6, -1)
        ctx.line_to(34, -22)
        ctx.stroke()
        ctx.restore()


def draw_cluster_mutant(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    wob = 3.0 if atk else 0.0
    reach = 8.0 if atk else 0.0

    # Clutching severed pale gem-hands
    def draw_hand(sx: float, sy: float, ex: float, ey: float, col: str, shade: str) -> None:
        ctx.save()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(sx, sy)
        ctx.curve_to((sx + ex) * 0.5, ey - 8, ex - 2, ey - 2, ex, ey)
        set_col(ctx, "#0f172a")
        ctx.set_line_width(7.4)
        ctx.stroke_preserve()
        set_col(ctx, shade)
        ctx.set_line_width(4.8)
        ctx.stroke_preserve()
        set_col(ctx, col)
        ctx.set_line_width(2.6)
        ctx.stroke()

        # Palm + 4 splayed fingers
        ang = math.atan2(ey - sy, ex - sx)
        for df in (-0.58, -0.2, 0.2, 0.58):
            ctx.move_to(ex, ey)
            ctx.line_to(ex + math.cos(ang + df) * 10.5, ey + math.sin(ang + df) * 10.5)
            set_col(ctx, "#0f172a")
            ctx.set_line_width(2.8)
            ctx.stroke_preserve()
            set_col(ctx, col)
            ctx.set_line_width(1.4)
            ctx.stroke()
        draw_cel_ellipse(ctx, ex, ey, 4.6, 4.2, ang, col, shade, "#ffffff", "#0f172a", 1.4)
        ctx.restore()

    draw_hand(-18, -24 + wob, -37 - reach, -44 + wob, "#fbcfe8", "#be185d")
    draw_hand(16, -24 - wob * 0.5, 38 + reach, -36 - wob, "#bae6fd", "#0369a1")
    draw_hand(-4, -36 + wob, -10 + reach * 0.4, -58 - reach * 0.5, "#e9d5ff", "#6b21a8")

    # Twisted crawling feet
    for fx, dir_x in ((-15, -1), (15, 1)):
        ctx.move_to(fx - 6, -8)
        ctx.line_to(fx + dir_x * (12 if atk else 9), 0)
        ctx.line_to(fx + dir_x * 2, 0)
        ctx.line_to(fx + 5, -8)
        ctx.close_path()
        set_col(ctx, "#3b0764")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.6)
        ctx.stroke()

    # Distorted forced-fusion torso mass
    def trace_mass() -> None:
        ctx.new_path()
        ctx.move_to(-27, -3)
        ctx.curve_to(-37, -22 + wob, -25, -44 - wob, -3, -46 + wob)
        ctx.curve_to(19, -48 - wob, 35, -28 + wob, 29, -4)
        ctx.close_path()

    fill_cel_shape(ctx, trace_mass, "#6b21a8", "#2e1065", "#a855f7", "#0f172a", 1.9)

    # Embedded mismatched cracked gem shards
    draw_cracked_gem(ctx, -15, -20 + wob, 8.2, "#f43f5e", "#fecdd3")
    draw_cracked_gem(ctx, 4, -29 + wob * 0.5, 9.4, "#38bdf8", "#e0f2fe")
    draw_cracked_gem(ctx, 18, -16 - wob * 0.4, 7.6, "#fbbf24", "#fef9c3")

    # Multiple staring mismatched eyes
    for ex, ey, er in ((-9, -35 + wob, 5.0), (11, -36 - wob * 0.5, 3.8), (-1, -16 + wob, 3.1)):
        draw_predator_eye(ctx, ex, ey, er, er * 0.9, 0.0, "#fef2f2", "#dc2626" if atk else "#09090b", slit=False, angry_brow=False)

    # Screaming jagged maw
    draw_cel_ellipse(ctx, 2, -9 + wob * 0.5, 11.5, 6.8 if atk else 4.8, 0, "#09090b", "#020617", None, "#0f172a", 1.5)
    draw_horror_fangs(ctx, -8, -14 + wob * 0.5, 4, 20, 5.5, 1)


def draw_ice_or_snow_monster(ctx: cairo.Context, frame: int, is_snow: bool) -> None:
    atk = frame == 1
    bob = 2.5 if atk else 0.0
    lunge = 5.0 if atk else 0.0

    if not is_snow:
        # ICE MONSTER: Faceted glacial quadruped beast with jagged ice spines
        for px in (-17, 19 + lunge * 0.5):
            def trace_paw() -> None:
                ctx.new_path()
                ctx.move_to(px - 6.5, -14 + bob)
                ctx.line_to(px + 6.5, -14 + bob)
                ctx.line_to(px + 8.5, 0)
                ctx.line_to(px - 7.5, 0)
                ctx.close_path()
            fill_cel_shape(ctx, trace_paw, "#0369a1", "#082f49", "#38bdf8", "#0f172a", 1.6)
            draw_horror_fangs(ctx, px - 5, -2, 3, 12, 4.0, 1, "#e0f2fe")

        # Ice spines on back
        for sx0, sx1, sy1 in ((-20, -29, -56), (-6, 0, -64)):
            ctx.move_to(sx0, -38 + bob)
            ctx.line_to(sx1, sy1 + bob)
            ctx.line_to(sx0 + 13, -40 + bob)
            ctx.close_path()
            set_col(ctx, "#e0f2fe")
            ctx.fill_preserve()
            set_col(ctx, "#0f172a")
            ctx.set_line_width(1.6)
            ctx.stroke()

        def trace_ice_body() -> None:
            ctx.new_path()
            ctx.move_to(-25, -14 + bob)
            ctx.line_to(-29, -32 + bob)
            ctx.line_to(-12, -45 + bob)
            ctx.line_to(16, -43 + bob)
            ctx.line_to(27 + lunge * 0.5, -24 + bob)
            ctx.line_to(20 + lunge * 0.4, -10 + bob)
            ctx.close_path()

        fill_cel_shape(ctx, trace_ice_body, "#0284c7", "#0c4a6e", "#bae6fd", "#0f172a", 1.8)

        # Facet seams
        set_col(ctx, "#e0f2fe", 0.72)
        ctx.set_line_width(1.3)
        ctx.move_to(-28, -32 + bob)
        ctx.line_to(-4, -28 + bob)
        ctx.line_to(15, -42 + bob)
        ctx.move_to(-4, -28 + bob)
        ctx.line_to(6, -13 + bob)
        ctx.stroke()

        draw_cracked_gem(ctx, -4, -26 + bob, 8.5, "#1d4ed8", "#bae6fd")

        # Snarling head
        def trace_head() -> None:
            ctx.new_path()
            ctx.move_to(12 + lunge * 0.6, -41 + bob)
            ctx.line_to(28 + lunge * 0.8, -48 + bob)
            ctx.line_to(38 + lunge, -34 + bob)
            ctx.line_to(27 + lunge * 0.8, -24 + bob)
            ctx.line_to(14 + lunge * 0.6, -29 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_head, "#7dd3fc", "#0284c7", "#f0f9ff", "#0f172a", 1.8)
        draw_horror_fangs(ctx, 24 + lunge * 0.8, -33 + bob, 4, 13, 6.5 if atk else 5.0, 1, "#e0f2fe")
        draw_predator_eye(ctx, 26 + lunge * 0.8, -39 + bob, 3.6, 2.5, -0.2, "#ef4444" if atk else "#38bdf8", "#082f49")
    else:
        # SNOW MONSTER: Hulking shaggy yeti-like Tundra Snow Beast with massive frost fists!
        for lx in (-16, 14):
            def trace_sleg() -> None:
                ctx.new_path()
                ctx.move_to(lx - 7, -20 + bob)
                ctx.line_to(lx + 7, -20 + bob)
                ctx.line_to(lx + 9, 0)
                ctx.line_to(lx - 8, 0)
                ctx.close_path()
            fill_cel_shape(ctx, trace_sleg, "#bae6fd", "#0369a1", "#ffffff", "#0f172a", 1.8)

        # Shaggy snow-fur torso
        def trace_yeti() -> None:
            ctx.new_path()
            ctx.move_to(-24, -14 + bob)
            ctx.curve_to(-32, -34 + bob, -26, -54 + bob, -8, -58 + bob)
            ctx.line_to(0, -64 + bob)
            ctx.line_to(12, -57 + bob)
            ctx.curve_to(26, -50 + bob, 28, -30 + bob, 22, -14 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_yeti, "#e0f2fe", "#7dd3fc", "#ffffff", "#0f172a", 1.9)

        # Shaggy shoulder fur tufts & ice crystal ridge
        for sx, sy in ((-18, -54), (16, -52)):
            ctx.move_to(sx - 5, sy + bob)
            ctx.line_to(sx, sy - 12 + bob)
            ctx.line_to(sx + 6, sy + bob)
            ctx.close_path()
            set_col(ctx, "#bae6fd")
            ctx.fill_preserve()
            set_col(ctx, "#0f172a")
            ctx.set_line_width(1.5)
            ctx.stroke()

        # Deep frost face recess + glaring cyan eyes + tusks
        draw_cel_ellipse(ctx, 8 + lunge * 0.4, -42 + bob, 13, 10, 0, "#0c4a6e", "#082f49", None, "#0f172a", 1.6)
        draw_predator_eye(ctx, 4 + lunge * 0.5, -44 + bob, 3.6, 2.3, 0.2, "#38bdf8", "#020617")
        draw_predator_eye(ctx, 14 + lunge * 0.5, -44 + bob, 3.6, 2.3, -0.2, "#38bdf8", "#020617")
        draw_horror_fangs(ctx, 1 + lunge * 0.5, -34 + bob, 4, 15, 5.2, -1, "#ffffff")

        draw_cracked_gem(ctx, -2, -24 + bob, 7.5, "#38bdf8", "#ffffff")

        # Giant smashing frost-club fist (swings forward in Frame 1!)
        fx = 25 + (11 if atk else -2)
        fy = -18 + (-10 if atk else 2) + bob
        draw_cel_ellipse(ctx, fx, fy, 12.5, 11.5, 0.2 if atk else -0.2, "#7dd3fc", "#0284c7", "#f0f9ff", "#0f172a", 1.9)
        draw_horror_fangs(ctx, fx - 8, fy + 8, 3, 16, 4.5, 1, "#ffffff")


def draw_ice_gargoyle(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    flap = 14.0 if atk else -14.0
    bob = 2.0 if atk else -2.0

    # Jagged crystal bat wings
    def trace_wings() -> None:
        ctx.new_path()
        ctx.move_to(0, -26 + bob)
        ctx.line_to(-38, -54 + flap + bob)
        ctx.line_to(-27, -28 + flap * 0.4 + bob)
        ctx.line_to(-16, -12 + bob)
        ctx.line_to(16, -12 + bob)
        ctx.line_to(27, -28 + flap * 0.4 + bob)
        ctx.line_to(38, -54 + flap + bob)
        ctx.close_path()

    fill_cel_shape(ctx, trace_wings, "#0ea5e9", "#0369a1", "#bae6fd", "#0f172a", 1.8)

    # Obsidian gargoyle body
    def trace_body() -> None:
        ctx.new_path()
        ctx.move_to(-14, -12 + bob)
        ctx.line_to(-18, -30 + bob)
        ctx.line_to(0, -37 + bob)
        ctx.line_to(18, -30 + bob)
        ctx.line_to(14, -12 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_body, "#0c4a6e", "#082f49", "#38bdf8", "#0f172a", 1.8)

    # Ice horns
    for sgn in (-1, 1):
        ctx.move_to(sgn * 8, -32 + bob)
        ctx.line_to(sgn * 21, -49 + bob)
        ctx.line_to(sgn * 3, -34 + bob)
        ctx.close_path()
        set_col(ctx, "#bae6fd")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.5)
        ctx.stroke()

    draw_cracked_gem(ctx, 0, -22 + bob, 6.2, "#38bdf8", "#e0f2fe")
    draw_predator_eye(ctx, -5.5, -29 + bob, 3.0, 1.9, 0.35, "#f43f5e", "#09090b")
    draw_predator_eye(ctx, 5.5, -29 + bob, 3.0, 1.9, -0.35, "#f43f5e", "#09090b")
    draw_horror_fangs(ctx, -7, -15 + bob, 4, 14, 5.0 if atk else 4.0, 1)


def draw_spire_harpy(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    wing_rot = 0.45 if atk else -0.35
    bob = 3.0 if atk else -2.0

    # Feathered raptor wings
    for sgn in (-1, 1):
        ctx.save()
        ctx.translate(sgn * 6, -26 + bob)
        ctx.rotate(sgn * wing_rot)
        def trace_w() -> None:
            ctx.new_path()
            ctx.move_to(0, 0)
            ctx.curve_to(sgn * 20, -34, sgn * 36, -26, sgn * 45, -18)
            ctx.line_to(sgn * 34, -8)
            ctx.line_to(sgn * 40, 0)
            ctx.line_to(sgn * 26, 5)
            ctx.line_to(sgn * 30, 11)
            ctx.curve_to(sgn * 14, 11, sgn * 4, 6, 0, 4)
            ctx.close_path()
        fill_cel_shape(ctx, trace_w, "#06b6d4", "#0e7490", "#cffafe", "#0f172a", 1.7)
        ctx.restore()

    # Swept tail plumes
    ctx.move_to(-6, -12 + bob)
    ctx.line_to(-19, 4 + bob)
    ctx.line_to(-4, -2 + bob)
    ctx.line_to(-8, 8 + bob)
    ctx.line_to(5, -8 + bob)
    ctx.close_path()
    set_col(ctx, "#164e63")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.6)
    ctx.stroke()

    # Curved raptor talons
    set_col(ctx, "#0f172a")
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for tx in (-5, 5):
        ctx.move_to(tx, -7 + bob)
        ctx.line_to(tx - 3 + (4 if atk else 0), 2 + bob)
        ctx.line_to(tx + 4 + (5 if atk else 0), 5 + bob)
        set_col(ctx, "#0f172a")
        ctx.set_line_width(4.2)
        ctx.stroke_preserve()
        set_col(ctx, "#fde047")
        ctx.set_line_width(2.0)
        ctx.stroke()

    # Torso
    draw_cel_ellipse(ctx, 0, -21 + bob, 13.5, 16.0, 0.14, "#1e3a5f", "#090d1a", "#38bdf8", "#0f172a", 1.8)

    # Head crest plumes
    ctx.move_to(-4, -34 + bob)
    ctx.line_to(-24, -48 + bob)
    ctx.line_to(-10, -32 + bob)
    ctx.line_to(-25, -36 + bob)
    ctx.line_to(-7, -26 + bob)
    ctx.close_path()
    set_col(ctx, "#67e8f9")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.6)
    ctx.stroke()

    # Hooked screaming beak + fangs
    def trace_beak() -> None:
        ctx.new_path()
        ctx.move_to(8, -28 + bob)
        ctx.curve_to(22, -29 + bob, 28, -23 + bob, 31, -15 + bob)
        ctx.line_to(21, -14 + bob)
        ctx.line_to(9, -17 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_beak, "#facc15", "#ca8a04", "#fef9c3", "#0f172a", 1.6)
    draw_horror_fangs(ctx, 11, -18 + bob, 3, 12, 4.8 if atk else 3.8, 1)

    draw_predator_eye(ctx, 7.5, -26 + bob, 4.2, 2.5, -0.32, "#f43f5e", "#020617")
    draw_cracked_gem(ctx, -1, -31 + bob, 6.2, "#06b6d4", "#cffafe")


def draw_volcanic_firebird(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    gy = -26 + (3.0 if atk else -2.0)
    flap = -0.38 if atk else 0.42

    # Phoenix tail plumes
    for i in (-1, 0, 1):
        ctx.save()
        ctx.translate(-14, gy + 5)
        ctx.rotate(0.35 + i * 0.32)
        def trace_tail() -> None:
            ctx.new_path()
            ctx.move_to(0, -2.5)
            ctx.curve_to(-12, -8, -20, -4, -27, i * 2)
            ctx.curve_to(-18, 6, -9, 6, 0, 3)
            ctx.close_path()
        fill_cel_shape(ctx, trace_tail, "#f97316", "#dc2626", "#fef08a", "#0f172a", 1.5)
        ctx.restore()

    # Flame-feathered wings
    for wx, dir_x, mul in ((-5, -1, 1), (6, 1, -1)):
        ctx.save()
        ctx.translate(wx, gy - 4)
        ctx.rotate(dir_x * (0.25 + flap * mul))
        def trace_fw() -> None:
            ctx.new_path()
            ctx.move_to(0, 0)
            ctx.curve_to(dir_x * 16, -28, dir_x * 26, -25, dir_x * 35, -20)
            ctx.line_to(dir_x * 24, -8)
            ctx.line_to(dir_x * 31, -2)
            ctx.line_to(dir_x * 14, 5)
            ctx.close_path()
        fill_cel_shape(ctx, trace_fw, "#f97316", "#991b1b", "#fef08a", "#0f172a", 1.7)
        ctx.restore()

    # Obsidian volcanic body & head
    draw_cel_ellipse(ctx, 0, gy + 6, 15.0, 11.5, 0.12, "#7f1d1d", "#290707", "#ef4444", "#0f172a", 1.8)
    draw_cel_ellipse(ctx, 10, gy - 6, 9.0, 8.8, 0, "#991b1b", "#290707", "#f97316", "#0f172a", 1.8)

    # Flaming crown plume
    ctx.move_to(6, gy - 13)
    ctx.line_to(-5, gy - 27)
    ctx.line_to(10, gy - 16)
    ctx.line_to(5, gy - 24)
    ctx.line_to(14, gy - 12)
    ctx.close_path()
    set_col(ctx, "#facc15")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.5)
    ctx.stroke()

    draw_cracked_gem(ctx, 1, gy + 6, 6.8, "#f97316", "#fef08a")

    # Blazing beak + fangs + eye
    def trace_fb_beak() -> None:
        ctx.new_path()
        ctx.move_to(15, gy - 10)
        ctx.curve_to(24, gy - 9, 28, gy - 5, 29, gy)
        ctx.line_to(15, gy + 2)
        ctx.close_path()
    fill_cel_shape(ctx, trace_fb_beak, "#fbbf24", "#d97706", "#fef9c3", "#0f172a", 1.5)
    draw_horror_fangs(ctx, 15, gy - 3, 2, 9, 4.0 if atk else 3.2, 1)
    draw_predator_eye(ctx, 11.5, gy - 8, 3.4, 2.2, -0.3, "#fef08a", "#09090b")


def draw_forge_automaton(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 3.0 if atk else 0.0
    arm_l = -10.0 if atk else 3.0
    arm_r = 8.0 if atk else -3.0

    # Contoured heavy forged-iron piston legs with bolted knee guards
    for lx, sgn in ((-11.0, -1), (11.0, 1)):
        def trace_piston() -> None:
            ctx.new_path()
            ctx.move_to(lx - 5.5, -18 + bob)
            ctx.curve_to(lx - 7.5, -10 + bob * 0.5, lx - 8.5, -4, lx - 7.5, 0)
            ctx.line_to(lx + 7.5, 0)
            ctx.curve_to(lx + 8.5, -4, lx + 7.5, -10 + bob * 0.5, lx + 5.5, -18 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_piston, "#7c2d12", "#451a03", "#d97706", "#0f172a", 1.7)
        # Knee bolt cap
        draw_cel_ellipse(ctx, lx, -11 + bob * 0.5, 4.5, 3.2, 0, "#f59e0b", "#b45309", "#fef08a", "#0f172a", 1.3)

    # Rounded armored shoulder pauldrons behind torso
    for sgn in (-1, 1):
        draw_cel_ellipse(ctx, sgn * 19, -43 + bob, 9.5, 8.5, sgn * -0.3, "#b45309", "#451a03", "#fbbf24", "#0f172a", 1.8)

    # Organic curved cast-iron furnace hull (broad shoulders, tapered waist)
    def trace_hull() -> None:
        ctx.new_path()
        ctx.move_to(-20, -47 + bob)
        ctx.curve_to(-10, -54 + bob, 10, -54 + bob, 20, -47 + bob)
        ctx.curve_to(25, -36 + bob, 23, -22 + bob, 15, -14 + bob)
        ctx.curve_to(5, -12 + bob, -5, -12 + bob, -15, -14 + bob)
        ctx.curve_to(-23, -22 + bob, -25, -36 + bob, -20, -47 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_hull, "#92400e", "#451a03", "#f59e0b", "#0f172a", 2.0)

    # Angry brow plate & glowing cyclops heat-visor
    def trace_brow() -> None:
        ctx.new_path()
        ctx.move_to(-15, -46 + bob)
        ctx.curve_to(-6, -49 + bob, 6, -49 + bob, 15, -46 + bob)
        ctx.line_to(11, -39 + bob)
        ctx.curve_to(0, -42 + bob, 0, -42 + bob, -11, -39 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_brow, "#292524", "#09090b", "#78716c", "#0f172a", 1.6)
    draw_predator_eye(ctx, -5, -43 + bob, 3.8, 2.2, 0.25, "#fef08a", "#dc2626")
    draw_predator_eye(ctx, 5, -43 + bob, 3.8, 2.2, -0.25, "#fef08a", "#dc2626")

    # Curved glowing molten furnace maw with vertical iron grate bars & fangs
    def trace_maw() -> None:
        ctx.new_path()
        ctx.move_to(-12, -35 + bob)
        ctx.curve_to(-4, -37 + bob, 4, -37 + bob, 12, -35 + bob)
        ctx.curve_to(13, -26 + bob, 11, -20 + bob, 0, -19 + bob)
        ctx.curve_to(-11, -20 + bob, -13, -26 + bob, -12, -35 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_maw, "#f97316", "#c2410c", "#fef08a", "#0f172a", 1.6)
    set_col(ctx, "#290d05")
    ctx.set_line_width(2.0)
    for gx in (-5, 0, 5):
        ctx.move_to(gx, -35 + bob)
        ctx.line_to(gx, -20 + bob)
    ctx.stroke()
    draw_horror_fangs(ctx, -9, -35 + bob, 4, 18, 5.5 if atk else 4.2, 1)

    # Articulated hydraulic hammer-piston arms & spiked gauntlets
    for ax, dir_x, p_off in ((-24, -1, arm_l), (25, 1, arm_r)):
        ctx.save()
        ctx.translate(ax, -41 + bob + p_off * 0.4)
        ctx.rotate(dir_x * (-0.28 if atk else 0.08))
        def trace_arm() -> None:
            ctx.new_path()
            ctx.move_to(-5, -3)
            ctx.curve_to(-7, 7, -8, 16, -6, 23)
            ctx.line_to(6, 23)
            ctx.curve_to(8, 16, 7, 7, 5, -3)
            ctx.close_path()
        fill_cel_shape(ctx, trace_arm, "#78350f", "#290d05", "#fbbf24", "#0f172a", 1.7)
        draw_cel_ellipse(ctx, 0, 24, 7.5, 6.5, 0, "#b45309", "#451a03", "#fde047", "#0f172a", 1.7)
        ctx.restore()

    draw_cracked_gem(ctx, 0, -54 + bob, 7.0, "#f97316", "#fef08a")


def draw_obsidian_brute(ctx: cairo.Context, frame: int) -> None:
    """Volcanic obsidian brute — distinct horned magma-cracked silhouette."""
    atk = frame == 1
    bob = 2.5 if atk else 0.0
    lunge = 5.0 if atk else 0.0

    # Heavy volcanic stone legs
    for lx in (-12, 12 + lunge * 0.4):
        def trace_ol() -> None:
            ctx.new_path()
            ctx.move_to(lx - 6, -20 + bob)
            ctx.line_to(lx + 6, -20 + bob)
            ctx.line_to(lx + 8, 0)
            ctx.line_to(lx - 7, 0)
            ctx.close_path()
        fill_cel_shape(ctx, trace_ol, "#334155", "#0f172a", "#64748b", "#0f172a", 1.8)

    # Jagged volcanic-glass torso with magma cracks
    def trace_ot() -> None:
        ctx.new_path()
        ctx.move_to(-22, -16 + bob)
        ctx.line_to(-26, -40 + bob)
        ctx.line_to(-12, -56 + bob)
        ctx.line_to(14 + lunge * 0.4, -54 + bob)
        ctx.line_to(25 + lunge * 0.5, -34 + bob)
        ctx.line_to(18 + lunge * 0.3, -16 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_ot, "#1e293b", "#09090b", "#475569", "#0f172a", 1.9)

    # Glowing molten lava fissure seams across chest
    set_col(ctx, "#f43f5e")
    ctx.set_line_width(2.2)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(-14, -42 + bob)
    ctx.line_to(-4, -32 + bob)
    ctx.line_to(-10, -21 + bob)
    ctx.move_to(14 + lunge * 0.3, -44 + bob)
    ctx.line_to(6 + lunge * 0.2, -32 + bob)
    ctx.line_to(15 + lunge * 0.3, -22 + bob)
    ctx.stroke()

    # Twin curved obsidian horns
    for sx, tx in ((-6, -18), (8, 22)):
        ctx.move_to(sx + lunge * 0.4, -54 + bob)
        ctx.line_to(tx + lunge * 0.5, -70 + bob)
        ctx.line_to(sx + 6 + lunge * 0.4, -52 + bob)
        ctx.close_path()
        set_col(ctx, "#fb7185" if atk else "#475569")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.6)
        ctx.stroke()

    draw_cracked_gem(ctx, 2 + lunge * 0.3, -34 + bob, 7.6, "#f43f5e", "#fecdd3")
    draw_predator_eye(ctx, 11 + lunge * 0.5, -45 + bob, 4.0, 2.3, -0.25, "#fb923c", "#09090b")

    # Massive magma fist
    fx = 25 + (11 if atk else 1)
    fy = -24 + (-7 if atk else 2) + bob
    draw_cel_ellipse(ctx, fx, fy, 10.5, 11.5, 0.25 if atk else 0, "#334155", "#09090b", "#f43f5e", "#0f172a", 1.8)


def draw_destabilizer_soldier(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 2.5 if atk else 0.0
    lunge = 5.0 if atk else 0.0

    # Contoured Homeworld combat greaves with knee plates
    for idx, bx in enumerate((-10.5 - (3 if atk else 0), 10.5 + (5 if atk else 0))):
        def trace_gr() -> None:
            ctx.new_path()
            ctx.move_to(bx - 5.5, -20 + bob)
            ctx.curve_to(bx - 6.5, -12 + bob * 0.5, bx - 7.5, -4, bx - 6.5, 0)
            ctx.line_to(bx + 7.0, 0)
            ctx.curve_to(bx + 7.5, -4, bx + 6.5, -12 + bob * 0.5, bx + 5.5, -20 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_gr, "#1e293b", "#090d1a", "#38bdf8", "#0f172a", 1.7)
        draw_cel_ellipse(ctx, bx, -10 + bob * 0.5, 4.5, 2.4, 0, "#38bdf8", "#0284c7", "#e0f2fe", "#0f172a", 1.2)

    # Rear guard arm with cyan gauntlet
    ctx.save()
    ctx.translate(-18, -42 + bob)
    ctx.rotate(0.35 if atk else 0.12)
    draw_cel_ellipse(ctx, -4, 10, 5.2, 11.5, 0.15, "#1e293b", "#090d1a", "#38bdf8", "#0f172a", 1.6)
    ctx.restore()

    # Contoured athletic Homeworld armor torso
    def trace_arm() -> None:
        ctx.new_path()
        ctx.move_to(-19, -48 + bob)
        ctx.curve_to(-8, -53 + bob, 8, -53 + bob, 19, -48 + bob)
        ctx.curve_to(21, -36 + bob, 18, -24 + bob, 14, -17 + bob)
        ctx.curve_to(5, -15 + bob, -5, -15 + bob, -14, -17 + bob)
        ctx.curve_to(-18, -24 + bob, -21, -36 + bob, -19, -48 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_arm, "#1e293b", "#090d1a", "#334155", "#0f172a", 1.9)

    # Curved diamond shoulder pauldrons
    for sgn in (-1, 1):
        def trace_pauldron() -> None:
            ctx.new_path()
            ctx.move_to(sgn * 14, -50 + bob)
            ctx.curve_to(sgn * 25, -50 + bob, sgn * 31, -43 + bob, sgn * 28, -36 + bob)
            ctx.curve_to(sgn * 22, -33 + bob, sgn * 16, -34 + bob, sgn * 14, -39 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_pauldron, "#0ea5e9", "#0369a1", "#bae6fd", "#0f172a", 1.7)

    draw_cracked_gem(ctx, 0, -34 + bob, 6.6, "#38bdf8", "#e0f2fe")

    # Sculpted crested Homeworld helmet + glowing predator visor
    def trace_helm() -> None:
        ctx.new_path()
        ctx.move_to(-13, -53 + bob)
        ctx.curve_to(-14, -64 + bob, -7, -72 + bob, 0, -75 + bob)
        ctx.curve_to(7, -72 + bob, 14, -64 + bob, 13, -53 + bob)
        ctx.curve_to(7, -47 + bob, -7, -47 + bob, -13, -53 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_helm, "#1e293b", "#020617", "#38bdf8", "#0f172a", 1.9)

    # Glowing yellow predator visor + fierce scowl lines
    def trace_visor() -> None:
        ctx.new_path()
        ctx.move_to(-10, -61 + bob)
        ctx.curve_to(-4, -59 + bob, 4, -59 + bob, 10, -61 + bob)
        ctx.line_to(7, -54 + bob)
        ctx.line_to(0, -56 + bob)
        ctx.line_to(-7, -54 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_visor, "#fde047", "#eab308", "#ffffff", "#0f172a", 1.2)

    # Gem Destabilizer tuning-fork staff (thrusts forward in Frame 1!)
    ctx.save()
    ctx.translate(14 + lunge, -37 + bob)
    ctx.rotate(0.45 if atk else -0.15)
    draw_cel_ellipse(ctx, 1, 2, 5.2, 6.0, 0, "#0284c7", "#0f172a", "#7dd3fc", "#0f172a", 1.5)
    set_col(ctx, "#0f172a")
    ctx.set_line_width(5.2)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(-2, 0)
    ctx.line_to(18, -10)
    ctx.stroke_preserve()
    set_col(ctx, "#94a3b8")
    ctx.set_line_width(2.6)
    ctx.stroke()

    for px, py in ((27, -21), (29, -4)):
        ctx.move_to(18, -10)
        ctx.line_to(px, py)
        set_col(ctx, "#0f172a")
        ctx.set_line_width(4.2)
        ctx.stroke_preserve()
        set_col(ctx, "#facc15")
        ctx.set_line_width(2.2)
        ctx.stroke()

    set_col(ctx, "#fef08a")
    ctx.set_line_width(1.8)
    ctx.move_to(26, -19)
    ctx.line_to(22 if atk else 29, -12)
    ctx.line_to(28, -5)
    ctx.stroke()
    ctx.restore()


def draw_robonoid_scout(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    hover = 2.5 if atk else -3.0

    # 3 articulated spider claw legs
    for dx in (-10, 0, 10):
        ctx.move_to(dx * 0.6, -20 + hover)
        ctx.curve_to(dx * 1.0, -12 + hover, dx * 1.25, -8 + hover, dx * (1.55 if atk else 1.3), -2 + hover)
        set_col(ctx, "#0f172a")
        ctx.set_line_width(4.2)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke_preserve()
        set_col(ctx, "#4d7c0f")
        ctx.set_line_width(2.0)
        ctx.stroke()

    # Antenna blinker
    ctx.move_to(-6, -44 + hover)
    ctx.line_to(-11, -55 + hover)
    set_col(ctx, "#0f172a")
    ctx.set_line_width(3.4)
    ctx.stroke_preserve()
    set_col(ctx, "#a3e635")
    ctx.set_line_width(1.6)
    ctx.stroke()
    draw_cel_ellipse(ctx, -11, -56 + hover, 3.0, 3.0, 0, "#f43f5e" if atk else "#991b1b", "#450a0a", "#fecdd3", "#0f172a", 1.2)

    # Armored lime dome shell
    draw_cel_ellipse(ctx, 0, -30 + hover, 17.5, 15.5, 0, "#84cc16", "#3f6212", "#bef264", "#0f172a", 1.9)

    # Threat scanner lens
    draw_cel_ellipse(ctx, 4.0, -32 + hover, 8.2, 8.2, 0, "#bef264", "#4d7c0f", "#ecfccb", "#052e16", 2.0)
    ctx.save()
    ctx.translate(5.5, -32 + hover)
    ctx.scale(1.6 if atk else 2.0, 4.8)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, "#dc2626")
    ctx.fill()


def draw_corrupted_quartz_beast(ctx: cairo.Context, frame: int) -> None:
    """boss_quartz_beast — Corrupted Ocean Quartz Titan."""
    atk = frame == 1
    bob = 4.0 if atk else 0.0
    lunge = 7.0 if atk else 0.0

    # Hulking clawed legs
    for lx, lw_ in ((-42, 18), (-14, 16), (14 + lunge * 0.6, 20)):
        def trace_ql() -> None:
            ctx.new_path()
            ctx.move_to(lx, -26)
            ctx.line_to(lx + lw_, -26)
            ctx.line_to(lx + lw_ + 2, 0)
            ctx.line_to(lx - 2, 0)
            ctx.close_path()
        fill_cel_shape(ctx, trace_ql, "#0369a1", "#0c4a6e", "#38bdf8", "#0f172a", 1.9)
        draw_horror_fangs(ctx, lx, -1, 2, lw_, 4.5, 1, "#e0f2fe")

    # Dorsal crystal spines
    for x in range(-40, 28, 14):
        ctx.move_to(x, -72 + bob)
        ctx.line_to(x - 6, -106 + bob)
        ctx.line_to(x + 12, -70 + bob)
        ctx.close_path()
        set_col(ctx, "#e0f2fe")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.7)
        ctx.stroke()

    # Hunched muscular beast torso
    def trace_qb() -> None:
        ctx.new_path()
        ctx.move_to(-48, -22 + bob)
        ctx.curve_to(-56, -54 + bob, -30, -84 + bob, 8 + lunge * 0.4, -82 + bob)
        ctx.line_to(44 + lunge * 0.6, -66 + bob)
        ctx.curve_to(50 + lunge * 0.6, -38 + bob, 32 + lunge * 0.4, -16 + bob, -48, -22 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_qb, "#0284c7", "#082f49", "#7dd3fc", "#0f172a", 2.1)

    # Tiger stripes
    set_col(ctx, "#0f172a")
    for sx in range(-32, 18, 16):
        ctx.move_to(sx, -72 + bob)
        ctx.line_to(sx + 6, -42 + bob)
        ctx.line_to(sx - 4, -38 + bob)
        ctx.close_path()
        ctx.fill()

    draw_cracked_gem(ctx, 4, -50 + bob, 11.5, "#38bdf8", "#ffffff")

    # Snarling head + fangs
    draw_cel_ellipse(ctx, 38 + lunge, -62 + bob, 24, 21, -0.15, "#0284c7", "#0c4a6e", "#7dd3fc", "#0f172a", 2.0)
    draw_cel_ellipse(ctx, 46 + lunge, -51 + bob, 14, 10 if atk else 7.5, 0.1, "#082f49", "#020617", None, "#0f172a", 1.5)
    draw_horror_fangs(ctx, 34 + lunge, -58 + bob, 5, 24, 8.0, 1)
    draw_horror_fangs(ctx, 36 + lunge, -43 + bob, 4, 20, 7.0, -1)
    draw_predator_eye(ctx, 40 + lunge, -68 + bob, 6.5, 4.5, -0.25, "#ef4444" if atk else "#fbbf24", "#09090b")

    # Sweeping ram horn
    ctx.save()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(28 + lunge, -80 + bob)
    ctx.curve_to(48 + lunge, -108 + bob, 36 + lunge, -124 + bob, 16 + lunge, -122 + bob)
    set_col(ctx, "#0f172a")
    ctx.set_line_width(10.0)
    ctx.stroke_preserve()
    set_col(ctx, "#e0f2fe")
    ctx.set_line_width(6.4)
    ctx.stroke()
    ctx.restore()


def draw_corrupted_jasper(ctx: cairo.Context, frame: int, is_dummy: bool = False) -> None:
    atk = frame == 1
    bob = 3.5 if atk else 0.0
    lunge = 6.0 if atk else 0.0

    # Clawed forelimbs & haunches
    for lx, lw_ in ((-36, 18), (14 + lunge * 0.5, 20)):
        def trace_jl() -> None:
            ctx.new_path()
            ctx.move_to(lx, -25)
            ctx.line_to(lx + lw_, -25)
            ctx.line_to(lx + lw_ + 2, 0)
            ctx.line_to(lx - 2, 0)
            ctx.close_path()
        fill_cel_shape(ctx, trace_jl, "#c2410c", "#7c2d12", "#fb923c", "#0f172a", 1.8)
        draw_horror_fangs(ctx, lx + 1, -1, 2, lw_ - 2, 4.2, 1, "#f8fafc")

    # Turquoise corruption spine horns
    for x in range(-32, 20, 13):
        ctx.move_to(x, -68 + bob)
        ctx.line_to(x - 5, -101 + bob)
        ctx.line_to(x + 10, -68 + bob)
        ctx.close_path()
        set_col(ctx, "#14b8a6")
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.6)
        ctx.stroke()

    # Wild cream-white mane
    def trace_jmane() -> None:
        ctx.new_path()
        ctx.move_to(28 + lunge * 0.5, -72 + bob)
        ctx.line_to(6, -108 + bob)
        ctx.line_to(14, -76 + bob)
        ctx.line_to(-14, -105 + bob)
        ctx.line_to(-4, -74 + bob)
        ctx.line_to(-32, -96 + bob)
        ctx.line_to(-20, -66 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_jmane, "#fef3c7", "#fde68a", "#ffffff", "#0f172a", 1.8)

    # Hulking orange & teal-striped torso
    def trace_jb() -> None:
        ctx.new_path()
        ctx.move_to(-40, -18 + bob)
        ctx.curve_to(-48, -50 + bob, -26, -78 + bob, 12 + lunge * 0.4, -74 + bob)
        ctx.line_to(40 + lunge * 0.6, -56 + bob)
        ctx.curve_to(44 + lunge * 0.6, -30 + bob, 26 + lunge * 0.4, -14 + bob, -40, -18 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_jb, "#ea580c", "#9a3412", "#fdba74", "#0f172a", 2.0)

    # Teal tiger stripes
    set_col(ctx, "#0f766e")
    for sx in range(-26, 18, 14):
        ctx.move_to(sx, -68 + bob)
        ctx.line_to(sx + 8, -36 + bob)
        ctx.line_to(sx - 2, -32 + bob)
        ctx.close_path()
        ctx.fill()

    # Snarling head
    draw_cel_ellipse(ctx, 34 + lunge, -56 + bob, 22, 20, -0.1, "#ea580c", "#9a3412", "#fdba74", "#0f172a", 1.9)
    draw_cel_ellipse(ctx, 42 + lunge, -45 + bob, 12, 9 if atk else 7, 0.1, "#450a0a", "#1c0404", None, "#0f172a", 1.5)
    draw_horror_fangs(ctx, 31 + lunge, -50 + bob, 4, 20, 7.2, 1)
    draw_predator_eye(ctx, 34 + lunge, -63 + bob, 5.5, 4.0, -0.2, "#ef4444" if atk else "#fde047", "#09090b")
    draw_cracked_gem(ctx, 48 + lunge, -54 + bob, 7.5, "#b91c1c", "#fca5a5", shape="diamond")

    # Sweeping ram horn
    ctx.save()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(24 + lunge, -73 + bob)
    ctx.curve_to(46 + lunge, -104 + bob, 32 + lunge, -112 + bob, 15 + lunge, -106 + bob)
    set_col(ctx, "#0f172a")
    ctx.set_line_width(9.2)
    ctx.stroke_preserve()
    set_col(ctx, "#f8fafc")
    ctx.set_line_width(5.8)
    ctx.stroke()
    ctx.restore()

    if is_dummy:
        # Holo-Jasper cyan hologram projection ring & scan accents
        ctx.save()
        set_col(ctx, "#22d3ee", 0.30)
        ctx.rectangle(-54, -124, 120, 128)
        # Subtle cyan scan lines using source-atop
        ctx.restore()
        set_col(ctx, "#22d3ee", 0.85)
        ctx.set_line_width(2.4)
        ctx.save()
        ctx.translate(4, -52 + (12 if atk else -12))
        ctx.scale(54, 10)
        ctx.arc(0, 0, 1.0, 0, math.tau)
        ctx.restore()
        ctx.stroke()


def draw_cluster_titan(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 4.0 if atk else 0.0
    reach = 9.0 if atk else -3.0

    # Towering forced-fusion arms ending in huge clutching pale gem-hands
    for sgn, col, rim in ((-1, "#fbcfe8", "#be185d"), (1, "#bae6fd", "#0369a1")):
        def trace_tarm() -> None:
            ctx.new_path()
            ctx.move_to(sgn * 34, -58 + bob)
            ctx.curve_to(sgn * 66, -48 + bob, sgn * 64, -24 + reach * sgn, sgn * 62, -12 + reach * sgn)
            ctx.line_to(sgn * 44, -8 + reach * sgn)
            ctx.curve_to(sgn * 42, -32 + bob, sgn * 26, -40 + bob, sgn * 24, -42 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_tarm, "#4c1d95", "#2e1065", "#9333ea", "#0f172a", 2.0)

        hx, hy = sgn * 56, -6 + reach * sgn
        draw_cel_ellipse(ctx, hx, hy, 12.5, 9.5, sgn * 0.3, col, rim, "#ffffff", "#0f172a", 1.8)
        for df in (-10, -3, 4, 11):
            ctx.move_to(hx + df * 0.5, hy + 4)
            ctx.line_to(hx + df * 0.9 + sgn * 4, hy + 19)
            ctx.line_to(hx + df * 0.5 + 4, hy + 6)
            ctx.close_path()
            set_col(ctx, col)
            ctx.fill_preserve()
            set_col(ctx, "#0f172a")
            ctx.set_line_width(1.4)
            ctx.stroke()

    # Prismatic crown crystals
    shards = (
        (-34, -122, "#f43f5e", "#ffe4e6"),
        (-10, -142, "#38bdf8", "#e0f2fe"),
        (16, -134, "#fbbf24", "#fef9c3"),
        (38, -114, "#c084fc", "#f3e8ff"),
    )
    for sx, sy, sc, ss in shards:
        ctx.move_to(sx - 11, -78 + bob)
        ctx.line_to(sx, sy + bob)
        ctx.line_to(sx + 11, -78 + bob)
        ctx.close_path()
        set_col(ctx, sc)
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.8)
        ctx.stroke()
        ctx.move_to(sx - 3, -82 + bob)
        ctx.line_to(sx, sy + 10 + bob)
        ctx.line_to(sx + 2, -82 + bob)
        ctx.close_path()
        set_col(ctx, ss)
        ctx.fill()

    # Gargantuan organic forced-fusion torso (curved bottom & bulging shoulders)
    def trace_ct() -> None:
        ctx.new_path()
        ctx.move_to(-44, -8 + bob)
        ctx.curve_to(-58, -42 + bob, -46, -92 + bob, 0, -96 + bob)
        ctx.curve_to(46, -92 + bob, 58, -42 + bob, 44, -8 + bob)
        ctx.curve_to(24, 2 + bob * 0.4, -24, 2 + bob * 0.4, -44, -8 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_ct, "#7e22ce", "#2e1065", "#c084fc", "#0f172a", 2.2)

    # Organic bulbous secondary flesh lumps + eerie staring cluster eyes
    draw_cel_ellipse(ctx, -26, -26 + bob, 14, 11, -0.3, "#6b21a8", "#3b0764", "#a855f7", "#0f172a", 1.5)
    draw_cel_ellipse(ctx, 27, -24 + bob, 13, 10, 0.3, "#6b21a8", "#3b0764", "#a855f7", "#0f172a", 1.5)

    draw_cracked_gem(ctx, -20, -60 + bob, 12.5, "#f43f5e", "#fecdd3")
    draw_cracked_gem(ctx, 20, -54 + bob, 11.5, "#38bdf8", "#e0f2fe")
    draw_cracked_gem(ctx, 2, -76 + bob, 8.5, "#fbbf24", "#fef9c3")

    # Eerie uneven staring eyes around cores
    for ex, ey, er in ((-7, -48 + bob, 4.4), (9, -46 + bob, 3.8), (-1, -64 + bob, 3.2)):
        draw_predator_eye(ctx, ex, ey, er, er * 0.85, 0.0, "#fef2f2", "#dc2626" if atk else "#09090b", slit=False, angry_brow=False)

    draw_cel_ellipse(ctx, 0, -28 + bob, 22, 13 if atk else 10, 0, "#05020a", "#020617", None, "#0f172a", 1.8)
    draw_horror_fangs(ctx, -19, -35 + bob, 6, 38, 8.5, 1)
    draw_horror_fangs(ctx, -17, -18 + bob, 5, 34, 7.0, -1)


def draw_cluster_core(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    rot_off = 0.38 if atk else 0.0
    pulse = 4.0 if atk else 0.0

    # Spectral horror tendrils
    set_col(ctx, "#0f172a")
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for t in range(6):
        ang = (t * math.tau) / 6 + rot_off
        tip_x = math.cos(ang) * (68 + (8 if t % 2 == 0 else -4))
        tip_y = -62 + MathSin(ang) * (68 + (8 if t % 2 == 0 else -4)) if False else -62 + math.sin(ang) * 68
        ctx.move_to(0, -62)
        ctx.curve_to(tip_x * 0.45 + 10, tip_y * 0.45 - 24, tip_x * 0.75, tip_y * 0.75, tip_x, tip_y)
        set_col(ctx, "#0f172a")
        ctx.set_line_width(7.0)
        ctx.stroke_preserve()
        set_col(ctx, "#581c87")
        ctx.set_line_width(4.2)
        ctx.stroke()

    # Orbiting perimeter crystal spikes
    colors = ("#f43f5e", "#38bdf8", "#fbbf24", "#c084fc", "#4ade80")
    for i in range(8):
        a = (i * math.tau) / 8 + rot_off
        r_base = 44 + pulse * 0.5
        sx = math.cos(a) * r_base
        sy = -62 + math.sin(a) * r_base
        ctx.move_to(sx + math.cos(a - 0.25) * 9, sy + math.sin(a - 0.25) * 9)
        ctx.line_to(sx + math.cos(a) * 34, sy + math.sin(a) * 34)
        ctx.line_to(sx + math.cos(a + 0.25) * 9, sy + math.sin(a + 0.25) * 9)
        ctx.close_path()
        set_col(ctx, colors[i % len(colors)])
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.7)
        ctx.stroke()

    # Pulsing central core sphere
    draw_cel_ellipse(ctx, 0, -62, 46 + pulse * 0.4, 46 + pulse * 0.4, 0, "#7e22ce", "#3b0764", "#c084fc", "#0f172a", 2.2)
    draw_cracked_gem(ctx, -16, -70, 10.5, "#f43f5e", "#ffe4e6")
    draw_cracked_gem(ctx, 16, -68, 10.5, "#38bdf8", "#e0f2fe")
    draw_horror_fangs(ctx, -16, -48, 5, 32, 9.0 if atk else 7.5, 1)


def draw_ice_guardian(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 3.0 if atk else 0.0
    orb_off = 0.42 if atk else 0.0

    # Orbiting cryo shards
    for i in range(4):
        ang = orb_off + i * (math.pi / 2)
        sx = math.cos(ang) * 70
        sy = -70 + MathSin if False else -70 + math.sin(ang) * 20 + bob
        ctx.move_to(sx, sy - 12)
        ctx.line_to(sx + 7, sy)
        ctx.line_to(sx, sy + 12)
        ctx.line_to(sx - 7, sy)
        ctx.close_path()
        set_col(ctx, "#bae6fd", 0.92)
        ctx.fill_preserve()
        set_col(ctx, "#0f172a")
        ctx.set_line_width(1.6)
        ctx.stroke()

    # Pillar greaves
    for lx in (-34, 14):
        def trace_ig_leg() -> None:
            ctx.new_path()
            ctx.move_to(lx, -30)
            ctx.line_to(lx + 20, -30)
            ctx.line_to(lx + 20, 0)
            ctx.line_to(lx, 0)
            ctx.close_path()
        fill_cel_shape(ctx, trace_ig_leg, "#0369a1", "#082f49", "#38bdf8", "#0f172a", 1.9)

    # Branching glacier crown antlers
    for sgn in (-1, 1):
        def trace_antler() -> None:
            ctx.new_path()
            ctx.move_to(sgn * 14, -96 + bob)
            ctx.line_to(sgn * 54, -148 + bob)
            ctx.line_to(sgn * 40, -112 + bob)
            ctx.line_to(sgn * 62, -122 + bob)
            ctx.line_to(sgn * 38, -88 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_antler, "#e0f2fe", "#7dd3fc", "#ffffff", "#0f172a", 2.0)

    # Colossal faceted ice-armor chest
    def trace_ig_body() -> None:
        ctx.new_path()
        ctx.move_to(-40, -18 + bob)
        ctx.line_to(-62, -62 + bob)
        ctx.line_to(-42, -98 + bob)
        ctx.line_to(0, -108 + bob)
        ctx.line_to(42, -98 + bob)
        ctx.line_to(62, -62 + bob)
        ctx.line_to(40, -18 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_ig_body, "#0284c7", "#082f49", "#bae6fd", "#0f172a", 2.2)

    # Faceted seams
    set_col(ctx, "#ffffff", 0.65)
    ctx.set_line_width(1.5)
    ctx.move_to(0, -108 + bob)
    ctx.line_to(0, -18 + bob)
    ctx.move_to(-62, -62 + bob)
    ctx.line_to(0, -52 + bob)
    ctx.line_to(62, -62 + bob)
    ctx.stroke()

    draw_cracked_gem(ctx, 0, -50 + bob, 19.0, "#0ea5e9", "#ffffff")

    # Dark visor recess + glowing predator slits + fangs
    draw_cel_ellipse(ctx, 0, -73 + bob, 24, 12, 0, "#041b2d", "#020617", None, "#0f172a", 1.6)
    eye_c = "#f43f5e" if atk else "#7dd3fc"
    for sgn in (-1, 1):
        ctx.move_to(sgn * 18, -79 + bob)
        ctx.line_to(sgn * 4, -74 + bob)
        ctx.line_to(sgn * 15, -70 + bob)
        ctx.close_path()
        set_col(ctx, eye_c)
        ctx.fill()
    draw_horror_fangs(ctx, -18, -68 + bob, 5, 36, 7.5, 1, "#e0f2fe")


def draw_giant_bird(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    hover = 4.0 if atk else -4.0
    wing_rot = 0.28 if atk else -0.32

    # Colossal multi-layered feathered wingspan with scalloped pinions
    for sgn in (-1, 1):
        ctx.save()
        ctx.translate(sgn * 18, -64 + hover)
        ctx.rotate(sgn * wing_rot)
        def trace_gw() -> None:
            ctx.new_path()
            ctx.move_to(0, 0)
            ctx.curve_to(sgn * 34, -56, sgn * 76, -54, sgn * 106, -26)
            ctx.curve_to(sgn * 94, -18, sgn * 88, -12, sgn * 82, -10)
            ctx.line_to(sgn * 95, 2)
            ctx.curve_to(sgn * 82, 8, sgn * 74, 10, sgn * 66, 12)
            ctx.line_to(sgn * 73, 23)
            ctx.curve_to(sgn * 38, 28, sgn * 14, 18, 0, 12)
            ctx.close_path()
        fill_cel_shape(ctx, trace_gw, "#0891b2", "#1e1b4b", "#a5f3fc", "#0f172a", 2.1)
        # Inner dark-indigo feather covert layer
        def trace_covert() -> None:
            ctx.new_path()
            ctx.move_to(0, 1)
            ctx.curve_to(sgn * 20, -28, sgn * 36, -22, sgn * 44, -14)
            ctx.line_to(sgn * 30, 13)
            ctx.curve_to(sgn * 16, 15, sgn * 6, 12, 0, 10)
            ctx.close_path()
        fill_cel_shape(ctx, trace_covert, "#312e81", "#1e1b4b", "#6366f1", "#0f172a", 1.5)

        set_col(ctx, "#cffafe", 0.72)
        ctx.set_line_width(1.6)
        ctx.move_to(sgn * 36, -12)
        ctx.line_to(sgn * 88, -22)
        ctx.move_to(sgn * 32, 0)
        ctx.line_to(sgn * 74, 1)
        ctx.stroke()
        ctx.restore()

    # Sweeping tail plumes
    def trace_gtail() -> None:
        ctx.new_path()
        ctx.move_to(-20, -34 + hover)
        ctx.line_to(-34, 6 + hover)
        ctx.line_to(-10, -8 + hover)
        ctx.line_to(0, 12 + hover)
        ctx.line_to(10, -8 + hover)
        ctx.line_to(34, 6 + hover)
        ctx.line_to(20, -34 + hover)
        ctx.close_path()
    fill_cel_shape(ctx, trace_gtail, "#312e81", "#1e1b4b", "#38bdf8", "#0f172a", 1.9)

    # Curved raptor talons gripping the air
    for tx in (-12, 12):
        ctx.save()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(tx, -22 + hover)
        ctx.line_to(tx + (-5 if tx < 0 else 5), -8 + hover)
        ctx.line_to(tx + (-10 if tx < 0 else 10), -2 + hover)
        set_col(ctx, "#0f172a")
        ctx.set_line_width(5.6)
        ctx.stroke_preserve()
        set_col(ctx, "#facc15")
        ctx.set_line_width(2.6)
        ctx.stroke()
        ctx.restore()

    # Plumed avian torso
    draw_cel_ellipse(ctx, 0, -58 + hover, 34, 40, 0, "#4338ca", "#1e1b4b", "#67e8f9", "#0f172a", 2.2)

    # Spiky 3-spire head crest
    def trace_ghead() -> None:
        ctx.new_path()
        ctx.move_to(-15, -90 + hover)
        ctx.line_to(-36, -132 + hover)
        ctx.line_to(-6, -108 + hover)
        ctx.line_to(4, -142 + hover)
        ctx.line_to(18, -106 + hover)
        ctx.line_to(36, -124 + hover)
        ctx.line_to(20, -88 + hover)
        ctx.close_path()
    fill_cel_shape(ctx, trace_ghead, "#312e81", "#1e1b4b", "#a5f3fc", "#0f172a", 2.0)

    # Hooked ivory-gold beak + fangs
    def trace_gbeak() -> None:
        ctx.new_path()
        ctx.move_to(14, -94 + hover)
        ctx.curve_to(44, -98 + hover, 58, -86 + hover, 64, -67 + hover)
        ctx.line_to(45, -63 + hover)
        ctx.line_to(14, -71 + hover)
        ctx.close_path()
    fill_cel_shape(ctx, trace_gbeak, "#facc15", "#ca8a04", "#fef9c3", "#0f172a", 2.0)
    draw_horror_fangs(ctx, 18, -73 + hover, 5, 28, 8.5 if atk else 7.0, 1)

    # Four eerie glowing multi-eyes (canon Giant Bird!)
    eye_col = "#f43f5e" if atk else "#fef08a"
    for ex, ey, er in ((6, -96, 5.2), (18, -94, 4.4), (-4, -88, 3.8), (14, -85, 3.5)):
        draw_predator_eye(ctx, ex, ey + hover, er, er * 0.75, -0.2, eye_col, "#09090b", angry_brow=False)

    draw_cracked_gem(ctx, 0, -52 + hover, 15.0, "#22d3ee", "#ffffff")


def draw_forge_guardian(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 3.0 if atk else 0.0
    arm_y = 14.0 if atk else -6.0

    # Shoulder smokestacks + rising embers
    for sx in (-33, 23):
        def trace_stack() -> None:
            ctx.new_path()
            ctx.move_to(sx - 1, -124 + bob)
            ctx.line_to(sx + 11, -124 + bob)
            ctx.line_to(sx + 12, -96 + bob)
            ctx.line_to(sx - 2, -96 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_stack, "#57534e", "#1c1917", "#f97316", "#0f172a", 1.8)
        draw_cel_ellipse(ctx, sx + 5, -132 + bob - (5 if atk else 0), 5.5, 5.5, 0, "#fb923c", "#ea580c", "#fef08a", "#0f172a", 1.3)

    # Contoured heavy piston greaves with spiked knee armor
    for lx in (-31, 9):
        def trace_fleg() -> None:
            ctx.new_path()
            ctx.move_to(lx, -30)
            ctx.curve_to(lx - 2, -16, lx - 3, -6, lx - 2, 0)
            ctx.line_to(lx + 24, 0)
            ctx.curve_to(lx + 25, -6, lx + 24, -16, lx + 22, -30)
            ctx.close_path()
        fill_cel_shape(ctx, trace_fleg, "#44403c", "#1c1917", "#78716c", "#0f172a", 1.9)
        draw_cel_ellipse(ctx, lx + 11, -18, 8.5, 4.5, 0, "#ea580c", "#7c2d12", "#fbbf24", "#0f172a", 1.4)

    # Sculpted curved shoulder pauldrons behind torso
    for sgn in (-1, 1):
        draw_cel_ellipse(ctx, sgn * 44, -84 + bob, 16, 14, sgn * -0.35, "#57534e", "#1c1917", "#f97316", "#0f172a", 2.0)

    # Colossal sculpted obsidian furnace hull (curved dome shoulders & tapered waist)
    def trace_fhull() -> None:
        ctx.new_path()
        ctx.move_to(-37, -25 + bob)
        ctx.curve_to(-48, -46 + bob, -55, -72 + bob, -49, -91 + bob)
        ctx.curve_to(-30, -110 + bob, 30, -110 + bob, 49, -91 + bob)
        ctx.curve_to(55, -72 + bob, 48, -46 + bob, 37, -25 + bob)
        ctx.curve_to(16, -21 + bob, -16, -21 + bob, -37, -25 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_fhull, "#44403c", "#1c1917", "#78716c", "#0f172a", 2.2)

    # Glowing molten ribcage grate + core
    draw_cel_ellipse(ctx, 0, -56 + bob, 23, 18, 0, "#ea580c", "#9a3412", "#fef08a", "#0f172a", 1.8)
    set_col(ctx, "#1c1917")
    ctx.set_line_width(3.6)
    for gy in (-66, -56, -46):
        ctx.move_to(-21, gy + bob)
        ctx.line_to(21, gy + bob)
    ctx.stroke()
    draw_cracked_gem(ctx, 0, -56 + bob, 14.5, "#ea580c", "#fef08a")

    # Armored visor helmet with fierce molten glowing brow
    draw_cel_ellipse(ctx, 0, -92 + bob, 25, 11, 0, "#1c1917", "#09090b", "#57534e", "#0f172a", 1.9)
    ctx.move_to(-18, -94 + bob)
    ctx.line_to(18, -94 + bob)
    ctx.line_to(12, -87 + bob)
    ctx.line_to(0, -89 + bob)
    ctx.line_to(-12, -87 + bob)
    ctx.close_path()
    set_col(ctx, "#ef4444" if atk else "#fef08a")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.2)
    ctx.stroke()

    # Heavy pneumatic anvil-fist shield claw (sculpted beveled bevels!)
    def trace_fclaw() -> None:
        ctx.new_path()
        ctx.move_to(36, -78 + bob + arm_y)
        ctx.line_to(54, -80 + bob + arm_y)
        ctx.curve_to(58, -98 + bob + arm_y, 74, -99 + bob + arm_y, 79, -91 + bob + arm_y)
        ctx.curve_to(82, -72 + bob + arm_y, 82, -56 + bob + arm_y, 79, -39 + bob + arm_y)
        ctx.curve_to(74, -31 + bob + arm_y, 58, -32 + bob + arm_y, 54, -50 + bob + arm_y)
        ctx.line_to(36, -52 + bob + arm_y)
        ctx.close_path()
    fill_cel_shape(ctx, trace_fclaw, "#92400e", "#451a03", "#fbbf24", "#0f172a", 2.0)
    set_col(ctx, "#fb923c")
    ctx.rectangle(62, -86 + bob + arm_y, 8, 40)
    ctx.fill()


def draw_agate_warden(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 2.5 if atk else 0.0

    # Officer boots
    for lx in (-15, 4):
        def trace_ab() -> None:
            ctx.new_path()
            ctx.move_to(lx, -38)
            ctx.line_to(lx + 11, -38)
            ctx.line_to(lx + 11, 0)
            ctx.line_to(lx, 0)
            ctx.close_path()
        fill_cel_shape(ctx, trace_ab, "#0c4a6e", "#082f49", "#38bdf8", "#0f172a", 1.6)

    # Sweeping Holly Blue cape
    def trace_cape() -> None:
        ctx.new_path()
        ctx.move_to(-26, -92 + bob)
        ctx.line_to(26, -92 + bob)
        ctx.line_to(39, -10 + bob)
        ctx.line_to(-39, -10 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_cape, "#0c4a6e", "#082f49", "#0284c7", "#0f172a", 1.9)

    # Tailored uniform tunic
    def trace_tunic() -> None:
        ctx.new_path()
        ctx.move_to(-24, -92 + bob)
        ctx.line_to(24, -92 + bob)
        ctx.line_to(15, -36 + bob)
        ctx.line_to(-15, -36 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_tunic, "#0284c7", "#075985", "#38bdf8", "#0f172a", 1.8)

    # Blue Diamond chest insignia
    ctx.move_to(0, -78 + bob)
    ctx.line_to(8, -66 + bob)
    ctx.line_to(0, -54 + bob)
    ctx.line_to(-8, -66 + bob)
    ctx.close_path()
    set_col(ctx, "#e0f2fe")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.2)
    ctx.stroke()

    # Iconic twin swept white hair cones!
    for sgn in (-1, 1):
        def trace_cone() -> None:
            ctx.new_path()
            ctx.move_to(sgn * 9, -106 + bob)
            ctx.curve_to(sgn * 28, -130 + bob, sgn * 44, -134 + bob, sgn * 42, -106 + bob)
            ctx.curve_to(sgn * 34, -96 + bob, sgn * 22, -90 + bob, sgn * 13, -92 + bob)
            ctx.close_path()
        fill_cel_shape(ctx, trace_cone, "#f0f9ff", "#bae6fd", "#ffffff", "#0f172a", 1.8)

    # Chiseled Agate face + scowl
    draw_cel_ellipse(ctx, 0, -102 + bob, 14.5, 16.0, 0, "#7dd3fc", "#0284c7", "#bae6fd", "#0f172a", 1.7)
    for sgn in (-1, 1):
        draw_predator_eye(ctx, sgn * 6.5, -103 + bob, 3.2, 2.0, sgn * -0.25, "#ffffff", "#082f49")
    set_col(ctx, "#0c4a6e")
    ctx.set_line_width(2.0)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(-5, -93 + bob)
    ctx.curve_to(-2, -96 + bob, 2, -96 + bob, 5, -93 + bob)
    ctx.stroke()

    # Electric shock-whip (crackles forward in Frame 1!)
    ctx.save()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(20, -68 + bob)
    if atk:
        ctx.curve_to(48, -74 + bob, 68, -42 + bob, 86, -48 + bob)
    else:
        ctx.curve_to(46, -58 + bob, 58, -36 + bob, 68, -20 + bob)
    set_col(ctx, "#0f172a")
    ctx.set_line_width(7.2)
    ctx.stroke_preserve()
    set_col(ctx, "#38bdf8")
    ctx.set_line_width(4.8)
    ctx.stroke_preserve()
    set_col(ctx, "#ffffff")
    ctx.set_line_width(2.0)
    ctx.stroke()
    ctx.restore()


def draw_topaz_fusion(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    bob = 3.0 if atk else 0.0

    # Contoured heavy golden juggernaut boots
    for lx in (-35, 9):
        def trace_tb() -> None:
            ctx.new_path()
            ctx.move_to(lx, -34)
            ctx.curve_to(lx - 2, -20, lx - 3, -8, lx - 2, 0)
            ctx.line_to(lx + 28, 0)
            ctx.curve_to(lx + 28, -8, lx + 27, -20, lx + 25, -34)
            ctx.close_path()
        fill_cel_shape(ctx, trace_tb, "#b45309", "#78350f", "#fbbf24", "#0f172a", 1.9)

    # Rear muscular Topaz arm & fist
    draw_cel_ellipse(ctx, -46, -56 + bob, 11, 24, 0.12, "#f59e0b", "#b45309", "#fde047", "#0f172a", 1.9)

    # Colossal sculpted Topaz torso & muscular shoulders (curved trapezius + tapered waist)
    def trace_tt() -> None:
        ctx.new_path()
        ctx.move_to(-41, -30 + bob)
        ctx.curve_to(-50, -52 + bob, -58, -80 + bob, -50, -98 + bob)
        ctx.curve_to(-22, -104 + bob, 22, -104 + bob, 50, -98 + bob)
        ctx.curve_to(58, -80 + bob, 50, -52 + bob, 41, -30 + bob)
        ctx.curve_to(16, -26 + bob, -16, -26 + bob, -41, -30 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_tt, "#d97706", "#78350f", "#fde047", "#0f172a", 2.1)

    # Yellow Diamond chest emblem
    ctx.move_to(0, -86 + bob)
    ctx.line_to(15, -70 + bob)
    ctx.line_to(0, -54 + bob)
    ctx.line_to(-15, -70 + bob)
    ctx.close_path()
    set_col(ctx, "#fef08a")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.6)
    ctx.stroke()

    # Sculpted squared-jaw Topaz head (rounded cheeks & strong chin)
    def trace_th() -> None:
        ctx.new_path()
        ctx.move_to(-24, -132 + bob)
        ctx.curve_to(-26, -112 + bob, -23, -98 + bob, -14, -95 + bob)
        ctx.line_to(14, -95 + bob)
        ctx.curve_to(23, -98 + bob, 26, -112 + bob, 24, -132 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_th, "#f59e0b", "#b45309", "#fbbf24", "#0f172a", 1.9)

    # Flat-top sculpted golden hair cap
    def trace_hair() -> None:
        ctx.new_path()
        ctx.move_to(-26, -137 + bob)
        ctx.curve_to(-10, -140 + bob, 10, -140 + bob, 26, -137 + bob)
        ctx.line_to(25, -125 + bob)
        ctx.curve_to(10, -127 + bob, -10, -127 + bob, -25, -125 + bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_hair, "#fef08a", "#facc15", "#ffffff", "#0f172a", 1.8)

    # Expressive scowling eyes & stern brow
    draw_predator_eye(ctx, -10, -116 + bob, 4.6, 2.6, 0.12, "#ffffff", "#451a03", slit=False)
    draw_predator_eye(ctx, 10, -116 + bob, 4.6, 2.6, -0.12, "#ffffff", "#451a03", slit=False)
    set_col(ctx, "#451a03")
    ctx.set_line_width(2.4)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(-7, -104 + bob)
    ctx.curve_to(-2, -106 + bob, 2, -106 + bob, 7, -104 + bob)
    ctx.stroke()

    # Twin Topaz ear gems
    draw_cracked_gem(ctx, -26, -116 + bob, 8.2, "#fde047", "#ffffff", cracked=False)
    draw_cracked_gem(ctx, 26, -116 + bob, 8.2, "#fde047", "#ffffff", cracked=False)

    # Muscular lead arm & giant double-headed golden energy war-club (swings forward in Frame 1!)
    ctx.save()
    ctx.translate(45, -82 + bob)
    ctx.rotate(-0.68 if atk else 0.15)
    draw_cel_ellipse(ctx, 6, 14, 9.5, 18.0, -0.25, "#f59e0b", "#b45309", "#fde047", "#0f172a", 1.8)
    set_col(ctx, "#0f172a")
    ctx.set_line_width(7.8)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(0, 0)
    ctx.line_to(24, 52)
    ctx.stroke_preserve()
    set_col(ctx, "#78350f")
    ctx.set_line_width(4.6)
    ctx.stroke()

    def trace_club() -> None:
        ctx.new_path()
        ctx.move_to(10, 46)
        ctx.curve_to(16, 40, 32, 40, 38, 46)
        ctx.curve_to(42, 54, 42, 58, 38, 66)
        ctx.curve_to(32, 70, 16, 70, 10, 66)
        ctx.curve_to(6, 58, 6, 54, 10, 46)
        ctx.close_path()
    fill_cel_shape(ctx, trace_club, "#facc15", "#ca8a04", "#ffffff", "#0f172a", 1.9)
    ctx.restore()


def draw_robonoid_titan(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    hover = 4.0 if atk else -2.0
    leg_w = 8.0 if atk else -5.0

    # 4 hydraulic spider dreadnought legs
    for rx, fx, w_off in ((-30, -64, leg_w), (30, 64, -leg_w), (-14, -34, -leg_w * 0.6), (14, 34, leg_w * 0.6)):
        ctx.save()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.move_to(rx, -64 + hover)
        ctx.line_to(fx * 0.85, -30 + hover * 0.5)
        ctx.line_to(fx, min(0.0, w_off))
        set_col(ctx, "#022c22")
        ctx.set_line_width(8.4)
        ctx.stroke_preserve()
        set_col(ctx, "#4ade80")
        ctx.set_line_width(3.0)
        ctx.stroke()
        ctx.restore()

    # EMP ring
    ctx.save()
    ctx.translate(0, -78 + hover)
    ctx.rotate(0.18 if atk else -0.12)
    ctx.scale(58, 16)
    ctx.arc(0, 0, 1.0, 0, math.tau)
    ctx.restore()
    set_col(ctx, "#a3e635", 0.85)
    ctx.set_line_width(3.2)
    ctx.stroke()

    # Armored ribbed Flask-Robonoid war dome
    draw_cel_ellipse(ctx, 0, -78 + hover, 46, 46, 0, "#15803d", "#022c22", "#86efac", "#0f172a", 2.2)

    # Threat scanner housing & gem eye
    draw_cel_ellipse(ctx, 10, -78 + hover, 19.5, 19.5, 0, "#052e16", "#021c0e", None, "#0f172a", 1.8)
    draw_cracked_gem(ctx, 11, -78 + hover, 14.5, "#ef4444" if atk else "#4ade80", "#fef08a")
    draw_horror_fangs(ctx, -18, -50 + hover, 5, 36, 7.5, 1)


def draw_white_diamond(ctx: cairo.Context, frame: int) -> None:
    atk = frame == 1
    float_bob = 4.0 if atk else -4.0

    # 1. Blinding cosmic diamond halo & god-rays
    ctx.save()
    ctx.translate(0, -118 + float_bob)
    set_col(ctx, "#0f172a", 0.42)
    ctx.arc(0, 0, 108, 0, math.tau)
    ctx.fill()
    set_col(ctx, "#ffffff" if atk else "#e2e8f0", 0.34 if atk else 0.22)
    for r in range(12):
        a = (r * math.tau) / 12 + (0.14 if atk else 0.0)
        ln = 108 if r % 2 == 0 else 82
        ctx.move_to(0, 0)
        ctx.line_to(math.cos(a - 0.06) * ln, math.sin(a - 0.06) * ln)
        ctx.line_to(math.cos(a + 0.06) * ln, math.sin(a + 0.06) * ln)
        ctx.close_path()
        ctx.fill()

    set_col(ctx, "#ffffff", 0.88 if atk else 0.65)
    ctx.set_line_width(2.2)
    ctx.arc(0, 0, 72, 0, math.tau)
    ctx.stroke()
    ctx.move_to(0, -84)
    ctx.line_to(64, 0)
    ctx.line_to(0, 84)
    ctx.line_to(-64, 0)
    ctx.close_path()
    set_col(ctx, "#ffffff", 0.45)
    ctx.set_line_width(1.3)
    ctx.stroke()
    ctx.restore()

    # 2. Flowing starry nebula cape
    def trace_cape() -> None:
        ctx.new_path()
        ctx.move_to(-46, -98 + float_bob)
        ctx.curve_to(-68, -62 + float_bob, -78, -28 + float_bob, -84, 0)
        ctx.curve_to(-32, 6, 32, 6, 84, 0)
        ctx.curve_to(78, -28 + float_bob, 68, -62 + float_bob, 46, -98 + float_bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_cape, "#0f172a", "#020617", "#475569", "#0f172a", 2.0)

    # Stars inside cape
    set_col(ctx, "#ffffff")
    for st in range(14):
        sx = math.sin(st * 2.7 + 0.4) * (24 + (st % 4) * 11)
        sy = -14 - st * 5.2 + float_bob * 0.4
        ctx.arc(sx, sy, 1.8 if st % 3 == 0 else 1.2, 0, math.tau)
        ctx.fill()

    # 3. Imperious T-pose puppeteer arms & elongated clawed fingers
    arm_lift = -7.0 if atk else 4.0
    for sgn in (-1, 1):
        ctx.save()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(sgn * 28, -94 + float_bob)
        ctx.curve_to(sgn * 52, -90 + float_bob + arm_lift, sgn * 72, -82 + float_bob - arm_lift, sgn * 84, -76 + float_bob - arm_lift)
        set_col(ctx, "#09090b")
        ctx.set_line_width(8.8)
        ctx.stroke_preserve()
        set_col(ctx, "#ffffff")
        ctx.set_line_width(5.6)
        ctx.stroke()

        hx, hy = sgn * 86, -75 + float_bob - arm_lift
        draw_cel_ellipse(ctx, hx, hy, 5.5, 4.2, sgn * 0.25, "#ffffff", "#cbd5e1", None, "#09090b", 1.4)
        for f in range(-2, 3):
            fa = (0.35 if sgn > 0 else math.pi - 0.35) + f * 0.26
            ctx.move_to(hx, hy)
            ctx.line_to(hx + math.cos(fa) * 16, hy + math.sin(fa) * 16)
            set_col(ctx, "#09090b")
            ctx.set_line_width(2.6)
            ctx.stroke_preserve()
            set_col(ctx, "#f8fafc")
            ctx.set_line_width(1.3)
            ctx.stroke()
            if atk and abs(f) <= 1:
                set_col(ctx, "#ffffff", 0.72)
                ctx.set_line_width(1.2)
                ctx.move_to(hx + math.cos(fa) * 16, hy + math.sin(fa) * 16)
                ctx.line_to(hx + math.cos(fa) * 26, 2)
                ctx.stroke()
        ctx.restore()

    # 4. Monumental hourglass ivory gown with chiaroscuro shadow
    def trace_gown() -> None:
        ctx.new_path()
        ctx.move_to(-34, -100 + float_bob)
        ctx.line_to(34, -100 + float_bob)
        ctx.curve_to(22, -78 + float_bob, 16, -64 + float_bob, 15, -58 + float_bob)
        ctx.curve_to(28, -36 + float_bob, 38, -14 + float_bob, 42, 0)
        ctx.line_to(-42, 0)
        ctx.curve_to(-38, -14 + float_bob, -28, -36 + float_bob, -15, -58 + float_bob)
        ctx.curve_to(-16, -64 + float_bob, -22, -78 + float_bob, -34, -100 + float_bob)
        ctx.close_path()
    fill_cel_shape(
        ctx, trace_gown, "#f8fafc", "#334155", "#ffffff", "#09090b", 2.2,
        shadow_rect=(12, -102 + float_bob, 34, 108),
        hi_rect=(-44, -102 + float_bob, 40, 108),
    )

    # Shoulder mantle pads + chest Diamond emblem
    for sgn in (-1, 1):
        ctx.move_to(sgn * 48, -104 + float_bob)
        ctx.line_to(sgn * 22, -100 + float_bob)
        ctx.line_to(sgn * 28, -86 + float_bob)
        ctx.close_path()
        set_col(ctx, "#ffffff")
        ctx.fill_preserve()
        set_col(ctx, "#09090b")
        ctx.set_line_width(1.9)
        ctx.stroke()

    ctx.move_to(0, -90 + float_bob)
    ctx.line_to(10, -76 + float_bob)
    ctx.line_to(0, -62 + float_bob)
    ctx.line_to(-10, -76 + float_bob)
    ctx.close_path()
    set_col(ctx, "#ffffff")
    ctx.fill_preserve()
    set_col(ctx, "#0f172a")
    ctx.set_line_width(1.5)
    ctx.stroke()

    # Neck
    ctx.rectangle(-6.5, -114 + float_bob, 13, 16)
    set_col(ctx, "#ffffff")
    ctx.fill_preserve()
    set_col(ctx, "#09090b")
    ctx.set_line_width(1.7)
    ctx.stroke()

    # 5. Towering 5-point supernova hair halo
    def trace_hair() -> None:
        ctx.new_path()
        ctx.move_to(-34, -124 + float_bob)
        ctx.line_to(-76, -138 + float_bob)
        ctx.line_to(-42, -146 + float_bob)
        ctx.line_to(-56, -182 + float_bob)
        ctx.line_to(-20, -158 + float_bob)
        ctx.line_to(0, -206 + float_bob)
        ctx.line_to(20, -158 + float_bob)
        ctx.line_to(56, -182 + float_bob)
        ctx.line_to(42, -146 + float_bob)
        ctx.line_to(76, -138 + float_bob)
        ctx.line_to(34, -124 + float_bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_hair, "#ffffff", "#94a3b8", None, "#0f172a", 2.1, shadow_rect=(12, -208 + float_bob, 70, 90))

    # 6. Chiseled porcelain face
    def trace_face() -> None:
        ctx.new_path()
        ctx.move_to(-22, -148 + float_bob)
        ctx.line_to(22, -148 + float_bob)
        ctx.curve_to(24, -132 + float_bob, 16, -114 + float_bob, 0, -104 + float_bob)
        ctx.curve_to(-16, -114 + float_bob, -24, -132 + float_bob, -22, -148 + float_bob)
        ctx.close_path()
    fill_cel_shape(ctx, trace_face, "#ffffff", "#cbd5e1", None, "#09090b", 2.0, shadow_rect=(6, -150 + float_bob, 20, 50))

    # 7. Unblinking monochrome eyes with lashes & diamond pupils
    for sgn in (-1, 1):
        ctx.move_to(sgn * 4, -131 + float_bob)
        ctx.curve_to(sgn * 10, -137 + float_bob, sgn * 16, -137 + float_bob, sgn * 22, -135 + float_bob)
        ctx.line_to(sgn * 17, -129 + float_bob)
        ctx.close_path()
        set_col(ctx, "#09090b")
        ctx.fill()

        draw_cel_ellipse(ctx, sgn * 11, -130.5 + float_bob, 5.8, 3.6, sgn * -0.1, "#020617" if atk else "#f1f5f9", "#020617" if atk else "#cbd5e1", None, "#09090b", 1.3)
        ctx.move_to(sgn * 11, -133.2 + float_bob)
        ctx.line_to(sgn * 12.6, -130.5 + float_bob)
        ctx.line_to(sgn * 11, -127.8 + float_bob)
        ctx.line_to(sgn * 9.4, -130.5 + float_bob)
        ctx.close_path()
        set_col(ctx, "#ffffff" if atk else "#020617")
        ctx.fill()

    # Glossy black lips / sinister grin
    set_col(ctx, "#09090b")
    ctx.move_to(-10, -116 + float_bob)
    if atk:
        ctx.curve_to(-4, -110 + float_bob, 4, -110 + float_bob, 10, -116 + float_bob)
        ctx.curve_to(4, -106 + float_bob, -4, -106 + float_bob, -10, -116 + float_bob)
        ctx.fill()
        set_col(ctx, "#ffffff")
        ctx.move_to(-6.5, -114 + float_bob)
        ctx.curve_to(0, -111.5 + float_bob, 0, -111.5 + float_bob, 6.5, -114 + float_bob)
        ctx.curve_to(0, -109.5 + float_bob, 0, -109.5 + float_bob, -6.5, -114 + float_bob)
        ctx.fill()
    else:
        ctx.curve_to(-3, -118.5 + float_bob, 3, -118.5 + float_bob, 9, -115.5 + float_bob)
        ctx.curve_to(3, -110 + float_bob, -3, -110 + float_bob, -9, -115.5 + float_bob)
        ctx.fill()

    # Forehead White Diamond gem + 4-point star flare
    gx, gy = 0, -152 + float_bob
    draw_cracked_gem(ctx, gx, gy, 11.5, "#ffffff", "#e2e8f0", shape="diamond", cracked=False)
    fl_r = 18.0 if atk else 13.0
    set_col(ctx, "#ffffff", 0.94)
    ctx.move_to(gx, gy - fl_r)
    ctx.line_to(gx + 2.4, gy - 2.4)
    ctx.line_to(gx + fl_r, gy)
    ctx.line_to(gx + 2.4, gy + 2.4)
    ctx.line_to(gx, gy + fl_r)
    ctx.line_to(gx - 2.4, gy + 2.4)
    ctx.line_to(gx - fl_r, gy)
    ctx.line_to(gx - 2.4, gy - 2.4)
    ctx.close_path()
    ctx.fill()


# Dispatch map for all 29 types
DRAW_ENEMY_FN: dict[str, Callable[[cairo.Context, int], None]] = {
    "centipeetle": lambda c, f: draw_centipeetle_common(c, f, "centipeetle"),
    "acid_centipeetle": lambda c, f: draw_centipeetle_common(c, f, "acid_centipeetle"),
    "winged_centipeetle": lambda c, f: draw_centipeetle_common(c, f, "winged_centipeetle"),
    "blade_quartz": lambda c, f: draw_blade_quartz(c, f, is_carnelian=False),
    "carnelian_enforcer": lambda c, f: draw_blade_quartz(c, f, is_carnelian=True),
    "cluster": draw_cluster_mutant,
    "ice_monster": lambda c, f: draw_ice_or_snow_monster(c, f, is_snow=False),
    "snow_monster": lambda c, f: draw_ice_or_snow_monster(c, f, is_snow=True),
    "ice_gargoyle": draw_ice_gargoyle,
    "spire_harpy": draw_spire_harpy,
    "volcanic_firebird": draw_volcanic_firebird,
    "forge_automaton": draw_forge_automaton,
    "obsidian": draw_obsidian_brute,
    "destabilizer_soldier": draw_destabilizer_soldier,
    "robonoid_scout": draw_robonoid_scout,
    "boss_spitter": lambda c, f: draw_mother_centipeetle(c, f, is_queen=False),
    "boss_centipeetle": lambda c, f: draw_mother_centipeetle(c, f, is_queen=True),
    "boss_ice_guardian": draw_ice_guardian,
    "boss_cluster_titan": draw_cluster_titan,
    "boss_cluster_core": draw_cluster_core,
    "boss_forge_guardian": draw_forge_guardian,
    "boss_jasper": lambda c, f: draw_corrupted_jasper(c, f, is_dummy=False),
    "boss_jasper_dummy": lambda c, f: draw_corrupted_jasper(c, f, is_dummy=True),
    "boss_quartz_beast": draw_corrupted_quartz_beast,
    "boss_agate_warden": draw_agate_warden,
    "boss_topaz_fusion": draw_topaz_fusion,
    "boss_robonoid_titan": draw_robonoid_titan,
    "boss_white_diamond": draw_white_diamond,
    "boss_giant_bird": draw_giant_bird,
}


# ---------------------------------------------------------------------------
# 2x Supersampled Cell Renderer & Sheet Compiler
# ---------------------------------------------------------------------------

def render_cell_raw(etype: str, frame: int) -> Image.Image:
    """Render one 256x256 RGBA frame at 2x supersampling, fitted consistently."""
    pad_w = 420 * SUPERSAMPLE
    pad_h = 420 * SUPERSAMPLE
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, pad_w, pad_h)
    ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    ctx.scale(SUPERSAMPLE, SUPERSAMPLE)

    # Render at large crisp vector scale before normalized cell packing
    ctx.save()
    ctx.translate(210.0, 320.0)
    DRAW_ENEMY_FN[etype](ctx, frame)
    ctx.restore()

    full_img = Image.frombuffer("RGBA", (pad_w, pad_h), surf.get_data(), "raw", "BGRa").copy()
    img_1x = full_img.resize((420, 420), Image.Resampling.LANCZOS)
    return img_1x


def pack_two_frame_sheet(etype: str) -> Image.Image:
    """Fit both frames of `etype` with a shared scale so Frame 0 & Frame 1 align cleanly."""
    raw0 = render_cell_raw(etype, 0)
    raw1 = render_cell_raw(etype, 1)
    b0 = raw0.getbbox()
    b1 = raw1.getbbox()
    assert b0 is not None and b1 is not None, f"Empty render for {etype}"

    # Combined bounding box across both frames so animation never jumps or clips!
    x0 = min(b0[0], b1[0])
    y0 = min(b0[1], b1[1])
    x1 = max(b0[2], b1[2])
    y1 = max(b0[3], b1[3])
    bw = x1 - x0
    bh = y1 - y0

    margin_x = 12
    margin_top = 12
    max_w = CELL_W - margin_x * 2
    max_h = FOOT_Y - margin_top
    fit = min(max_w / max(1, bw), max_h / max(1, bh))

    # Grounded baseline anchor at y1 (bottom of creature) -> FOOT_Y=244
    sheet = Image.new("RGBA", (SHEET_W, SHEET_H), (0, 0, 0, 0))
    for idx, raw in enumerate((raw0, raw1)):
        crop = raw.crop((x0, y0, x1, y1))
        nw = max(1, round(bw * fit))
        nh = max(1, round(bh * fit))
        resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)
        paste_x = idx * CELL_W + (CELL_W - nw) // 2
        paste_y = FOOT_Y - nh
        sheet.paste(resized, (paste_x, paste_y), resized)

    return add_cel_ink_outline(sheet)


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sprites_b64: dict[str, str] = {}

    for etype in ALL_ENEMY_TYPES:
        sheet = pack_two_frame_sheet(etype)
        assert sheet.size == (SHEET_W, SHEET_H), f"Unexpected size for {etype}: {sheet.size}"
        assert sheet.mode == "RGBA"

        out_path = OUT_DIR / f"{etype}.webp"
        sheet.save(out_path, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        payload = base64.b64encode(out_path.read_bytes()).decode("ascii")
        sprites_b64[etype] = f"data:image/webp;base64,{payload}"
        kb = out_path.stat().st_size / 1024.0
        print(f"Exported {etype:22s} -> {out_path.relative_to(ROOT)} ({kb:.1f} KB)")

    meta_json = json.dumps(
        {
            "cols": COLS,
            "rows": ROWS,
            "cellW": CELL_W,
            "cellH": CELL_H,
            "footPadRatio": (CELL_H - FOOT_Y) / CELL_H,
        },
        separators=(",", ":"),
    )
    sprites_json = json.dumps(sprites_b64, separators=(",", ":"))
    js_content = (
        "// Auto-generated by tools/export_enemy_sprites.py — do not edit manually.\n"
        f"window.ENEMY_SPRITE_META = {meta_json};\n"
        f"window.ENEMY_SPRITES = {sprites_json};\n"
    )
    OUT_JS.write_text(js_content, encoding="utf-8")
    total_kb = OUT_JS.stat().st_size / 1024.0
    print(f"Packed {len(sprites_b64)} enemy/boss sheets -> {OUT_JS.relative_to(ROOT)} ({total_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
