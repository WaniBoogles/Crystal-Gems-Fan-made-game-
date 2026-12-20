#!/usr/bin/env python3
"""
Canon Steven Universe 6-Frame (6x1) Cel-Shaded Enemy & Boss Renderer using PyCairo.

Renders 2x supersampled (448x448 per cell -> 2688x448 strip, LANCZOS downsampled to
1344x224) Cartoon Network cel-shaded sprites facing LEFT with bold #0f172a ink
outlines, 2-tone cel shading, specular highlights, and true 6-frame animation:
  - Cell 0: Idle / Ready
  - Cell 1: Walk / Stride A (left/front leg forward)
  - Cell 2: Walk / Stride B (opposite leg forward + contact bounce)
  - Cell 3: Jump / Pounce / Leap (airborne tucked/leaping pose)
  - Cell 4: Attack Windup / Telegraph (coiled pullback + energy charge)
  - Cell 5: Attack Strike / Release (full forward weapon lunge)
"""
from __future__ import annotations

import math
from typing import Callable

import cairo
import numpy as np
from PIL import Image

COLS = 6
CELL_W = 224
CELL_H = 224
SS = 2  # 2x supersampling -> 448x448 per cell (2688x448 strip)
SCW = CELL_W * SS
SCH = CELL_H * SS
INK = (0.059, 0.090, 0.165, 1.0)  # #0f172a


def _rgba(hex_color: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    h = hex_color.lstrip("#")
    return (
        int(h[0:2], 16) / 255.0,
        int(h[2:4], 16) / 255.0,
        int(h[4:6], 16) / 255.0,
        alpha,
    )


def _set(ctx: cairo.Context, col: tuple[float, float, float, float]) -> None:
    ctx.set_source_rgba(*col)


def _stroke_ink(ctx: cairo.Context, width: float = 6.0) -> None:
    ctx.set_source_rgba(*INK)
    ctx.set_line_width(width)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()


def _fill_and_ink(
    ctx: cairo.Context,
    fill_col: tuple[float, float, float, float],
    ink_w: float = 6.0,
) -> None:
    _set(ctx, fill_col)
    ctx.fill_preserve()
    _stroke_ink(ctx, ink_w)


def _mix_rgba(
    c1: tuple[float, float, float, float],
    c2: tuple[float, float, float, float],
    t: float,
) -> tuple[float, float, float, float]:
    u = 1.0 - t
    return (
        c1[0] * u + c2[0] * t,
        c1[1] * u + c2[1] * t,
        c1[2] * u + c2[2] * t,
        c1[3] * u + c2[3] * t,
    )


def _warm_key(col: tuple[float, float, float, float], amount: float = 0.28) -> tuple[float, float, float, float]:
    """Lift a base color toward warm top-left sunlight (#fff6de)."""
    return _mix_rgba(col, (1.0, 0.965, 0.87, col[3]), amount)


def _cool_ambient(col: tuple[float, float, float, float], amount: float = 0.26) -> tuple[float, float, float, float]:
    """Shift a shadow color toward rich cool indigo-violet ambient bounce (#1a163d)."""
    return _mix_rgba(col, (0.102, 0.086, 0.24, col[3]), amount)


def _cel_shape(
    ctx: cairo.Context,
    path_fn: Callable[[cairo.Context], None],
    base: tuple[float, float, float, float],
    shadow: tuple[float, float, float, float],
    highlight: tuple[float, float, float, float] | None = None,
    shadow_offset: tuple[float, float] = (10.0, 8.0),
    hl_offset: tuple[float, float] = (-9.0, -9.0),
    ink_w: float = 6.0,
    rim_alpha: float = 0.52,
    rim_w: float = 7.5,
) -> None:
    """
    Painterly cel-shaded closed shape:
      1. Multi-stop directional cel gradient (warm key top-left -> base -> cool indigo/violet shadow bottom-right)
      2. Crisp clipped hard-cel shadow terminator band
      3. Optional upper-left specular highlight pool
      4. Directional upper-left rim-light highlight stroke clipped cleanly inside the silhouette
      5. Bold #0f172a cartoon ink outline
    """
    ctx.save()
    path_fn(ctx)
    x1, y1, x2, y2 = ctx.path_extents()
    ctx.clip()

    # 1. Multi-stop directional painterly gradient (warm key -> base -> cool violet-indigo ambient)
    key_col = _warm_key(base, 0.26)
    mid_sh = _mix_rgba(base, shadow, 0.45)
    deep_sh = _cool_ambient(shadow, 0.28)
    if (x2 - x1) > 2.0 and (y2 - y1) > 2.0:
        grad = cairo.LinearGradient(x1, y1, x2, y2)
        grad.add_color_stop_rgba(0.0, *key_col)
        grad.add_color_stop_rgba(0.36, *base)
        grad.add_color_stop_rgba(0.76, *mid_sh)
        grad.add_color_stop_rgba(1.0, *deep_sh)
        ctx.set_source(grad)
    else:
        _set(ctx, base)
    ctx.paint()

    # 2. Hard-edged cel shadow band on bottom-right (cool-tinted)
    ctx.save()
    ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    ctx.rectangle(x1 - 40, y1 - 40, (x2 - x1) + 80, (y2 - y1) + 80)
    ctx.save()
    ctx.translate(-shadow_offset[0], -shadow_offset[1])
    path_fn(ctx)
    ctx.restore()
    _set(ctx, (deep_sh[0], deep_sh[1], deep_sh[2], 0.62))
    ctx.fill()
    ctx.restore()

    # 3. Optional crisp specular highlight offset
    if highlight is not None:
        ctx.save()
        ctx.translate(hl_offset[0], hl_offset[1])
        path_fn(ctx)
        _set(ctx, highlight)
        ctx.fill()
        ctx.restore()

    # 4. Crisp upper-left rim-light stroke clipped inside the shape
    if rim_alpha > 0.0 and (x2 - x1) > 6.0 and (y2 - y1) > 6.0:
        rim_col = _warm_key(base, 0.68)
        rim_grad = cairo.LinearGradient(x1, y1, x1 + (x2 - x1) * 0.62, y1 + (y2 - y1) * 0.62)
        rim_grad.add_color_stop_rgba(0.0, rim_col[0], rim_col[1], rim_col[2], rim_alpha)
        rim_grad.add_color_stop_rgba(0.55, rim_col[0], rim_col[1], rim_col[2], rim_alpha * 0.35)
        rim_grad.add_color_stop_rgba(1.0, rim_col[0], rim_col[1], rim_col[2], 0.0)
        ctx.save()
        path_fn(ctx)
        ctx.set_source(rim_grad)
        ctx.set_line_width(rim_w + ink_w * 0.65)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()
        ctx.restore()

    ctx.restore()

    # 5. Bold #0f172a cartoon ink outline on top
    path_fn(ctx)
    _stroke_ink(ctx, ink_w)


def _faceted_gem(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    base_col: tuple[float, float, float, float],
    ink_w: float = 4.5,
) -> None:
    """Draw a multi-faceted luminous Steven Universe gemstone with specular table & crisp facets."""
    hi = _warm_key(base_col, 0.65)
    mid = base_col
    sh = _cool_ambient(_mix_rgba(base_col, INK, 0.35), 0.3)
    deep = _cool_ambient(_mix_rgba(base_col, INK, 0.55), 0.35)

    # Top-left bright facet
    ctx.new_path()
    ctx.move_to(cx, cy - ry)
    ctx.line_to(cx, cy)
    ctx.line_to(cx - rx, cy)
    ctx.close_path()
    _set(ctx, hi)
    ctx.fill()

    # Top-right mid facet
    ctx.new_path()
    ctx.move_to(cx, cy - ry)
    ctx.line_to(cx + rx, cy)
    ctx.line_to(cx, cy)
    ctx.close_path()
    _set(ctx, mid)
    ctx.fill()

    # Bottom-left shade facet
    ctx.new_path()
    ctx.move_to(cx - rx, cy)
    ctx.line_to(cx, cy)
    ctx.line_to(cx, cy + ry)
    ctx.close_path()
    _set(ctx, sh)
    ctx.fill()

    # Bottom-right deep facet
    ctx.new_path()
    ctx.move_to(cx + rx, cy)
    ctx.line_to(cx, cy + ry)
    ctx.line_to(cx, cy)
    ctx.close_path()
    _set(ctx, deep)
    ctx.fill()

    # Inner table facet + crisp white specular glint
    _diamond_path(ctx, cx - rx * 0.08, cy - ry * 0.08, rx * 0.44, ry * 0.44)
    _set(ctx, _warm_key(base_col, 0.48))
    ctx.fill()
    _diamond_path(ctx, cx - rx * 0.22, cy - ry * 0.24, rx * 0.18, ry * 0.20)
    _set(ctx, (1.0, 1.0, 1.0, 0.92))
    ctx.fill()

    # Subtle internal facet creases
    ctx.new_path()
    ctx.move_to(cx, cy - ry)
    ctx.line_to(cx, cy + ry)
    ctx.move_to(cx - rx, cy)
    ctx.line_to(cx + rx, cy)
    _set(ctx, (1.0, 1.0, 1.0, 0.32))
    ctx.set_line_width(max(1.5, ink_w * 0.38))
    ctx.stroke()

    # Crisp outer ink outline
    _diamond_path(ctx, cx, cy, rx, ry)
    _stroke_ink(ctx, ink_w)


def _contour_stroke(
    ctx: cairo.Context,
    pts: list[tuple[float, float]],
    col: tuple[float, float, float, float],
    width: float = 3.5,
) -> None:
    """Draw a smooth painterly cloth-fold, muscle-contour, or rim-glint curve."""
    if len(pts) < 2:
        return
    ctx.save()
    ctx.new_path()
    ctx.move_to(*pts[0])
    if len(pts) == 3:
        ctx.curve_to(pts[1][0], pts[1][1], pts[1][0], pts[1][1], pts[2][0], pts[2][1])
    elif len(pts) >= 4:
        ctx.curve_to(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1])
    else:
        ctx.line_to(*pts[1])
    _set(ctx, col)
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()
    ctx.restore()


def _ellipse_path(ctx: cairo.Context, cx: float, cy: float, rx: float, ry: float, rot: float = 0.0) -> None:
    ctx.save()
    ctx.translate(cx, cy)
    if rot:
        ctx.rotate(rot)
    ctx.scale(rx, ry)
    ctx.arc(0.0, 0.0, 1.0, 0.0, math.tau)
    ctx.restore()


def _diamond_path(ctx: cairo.Context, cx: float, cy: float, rx: float, ry: float) -> None:
    ctx.new_path()
    ctx.move_to(cx, cy - ry)
    ctx.line_to(cx + rx, cy)
    ctx.line_to(cx, cy + ry)
    ctx.line_to(cx - rx, cy)
    ctx.close_path()


def _capsule_limb(
    ctx: cairo.Context,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    r0: float,
    r1: float,
    bend: float = 0.0,
) -> None:
    """Organic tapered limb with optional Bezier bend."""
    dx, dy = x1 - x0, y1 - y0
    dist = max(1e-4, math.hypot(dx, dy))
    nx, ny = -dy / dist, dx / dist
    mx, my = (x0 + x1) * 0.5 + nx * bend, (y0 + y1) * 0.5 + ny * bend
    mr = (r0 + r1) * 0.5

    ang0 = math.atan2(y1 - y0, x1 - x0)
    ctx.new_path()
    ctx.move_to(x0 + nx * r0, y0 + ny * r0)
    ctx.curve_to(
        mx + nx * mr,
        my + ny * mr,
        mx + nx * mr,
        my + ny * mr,
        x1 + nx * r1,
        y1 + ny * r1,
    )
    ctx.arc_negative(x1, y1, r1, ang0 + math.pi * 0.5, ang0 - math.pi * 0.5)
    ctx.curve_to(
        mx - nx * mr,
        my - ny * mr,
        mx - nx * mr,
        my - ny * mr,
        x0 - nx * r0,
        y0 - ny * r0,
    )
    ctx.arc_negative(x0, y0, r0, ang0 - math.pi * 0.5, ang0 + math.pi * 0.5)
    ctx.close_path()


def _draw_lightning(
    ctx: cairo.Context,
    pts: list[tuple[float, float]],
    outer_col: tuple[float, float, float, float],
    core_col: tuple[float, float, float, float] = (1.0, 1.0, 1.0, 0.98),
    outer_w: float = 16.0,
    core_w: float = 6.0,
) -> None:
    if len(pts) < 2:
        return
    ctx.save()
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    # Soft outer glow
    ctx.new_path()
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    _set(ctx, (outer_col[0], outer_col[1], outer_col[2], outer_col[3] * 0.35))
    ctx.set_line_width(outer_w * 1.75)
    ctx.stroke_preserve()
    # Main energy stroke
    _set(ctx, outer_col)
    ctx.set_line_width(outer_w)
    ctx.stroke_preserve()
    # Hot core
    _set(ctx, core_col)
    ctx.set_line_width(core_w)
    ctx.stroke()
    ctx.restore()


def _draw_spark_star(
    ctx: cairo.Context,
    cx: float,
    cy: float,
    r_outer: float,
    r_inner: float,
    spikes: int,
    fill_col: tuple[float, float, float, float],
    rot: float = 0.0,
    ink_w: float = 4.0,
) -> None:
    ctx.new_path()
    for i in range(spikes * 2):
        ang = rot + i * math.pi / spikes
        r = r_outer if i % 2 == 0 else r_inner
        px = cx + math.cos(ang) * r
        py = cy + math.sin(ang) * r
        if i == 0:
            ctx.move_to(px, py)
        else:
            ctx.line_to(px, py)
    ctx.close_path()
    _fill_and_ink(ctx, fill_col, ink_w)


# ==============================================================================
# 1. HOLLY BLUE AGATE (boss_agate_warden)
# ==============================================================================
def draw_holly_blue_agate(ctx: cairo.Context, frame: int) -> None:
    skin = _rgba("#a8dce8")
    skin_sh = _rgba("#7ab9cc")
    hair = _rgba("#f2fbff")
    hair_sh = _rgba("#b9dde8")
    tunic = _rgba("#2f6fc2")
    tunic_sh = _rgba("#1c4685")
    collar = _rgba("#488de0")
    collar_sh = _rgba("#24579e")
    boots = _rgba("#192c57")
    boots_sh = _rgba("#0f1b38")
    cyan_glow = _rgba("#48f0ff")

    # Frame kinematics (facing LEFT):
    # 0=Idle, 1=Stride A, 2=Stride B, 3=Jump/Leap, 4=Windup, 5=Strike
    lean = [0.0, -0.08, -0.04, -0.11, 0.13, -0.16][frame]
    bob = [0.0, -10.0, 7.0, -36.0, 6.0, -4.0][frame]
    tx = [282.0, 272.0, 286.0, 268.0, 306.0, 260.0][frame]
    foot_y = 486.0

    # Grounded / airborne legs & boots
    stride_f = [(-22, 0), (-64, -14), (24, -4), (-52, -74), (-12, 0), (-64, 0)][frame]
    stride_b = [(24, 0), (58, -16), (-36, -6), (48, -58), (42, 0), (56, -4)][frame]

    hip_x = tx + lean * 30
    hip_y = 320.0 + bob

    # Back leg + tall navy boot
    bx, by = tx + stride_b[0], foot_y + stride_b[1]
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, hip_x + 12, hip_y, bx, by - 14, 17, 13, bend=-8),
        boots,
        boots_sh,
        ink_w=5.5,
    )
    # Back boot foot
    _cel_shape(
        ctx,
        lambda c: _ellipse_path(c, bx - 10, by - 10, 22, 11, -0.08),
        boots,
        boots_sh,
        ink_w=5.5,
    )

    # Back arm (poised on hip or counter-balanced)
    sh_x = tx + lean * 85
    sh_y = 212.0 + bob
    ba_x = sh_x + [48, 66, 36, 76, 68, 72][frame]
    ba_y = sh_y + [64, 46, 70, 12, 34, 42][frame]
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, sh_x + 16, sh_y + 10, ba_x, ba_y, 13, 10, bend=12),
        skin,
        skin_sh,
        ink_w=5.5,
    )

    # Front leg + tall navy boot + sculpted boot cuff
    fx, fy = tx + stride_f[0], foot_y + stride_f[1]
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, hip_x - 10, hip_y, fx, fy - 14, 18, 13, bend=6),
        boots,
        boots_sh,
        ink_w=5.5,
    )
    # Sculpted Homeworld boot cuffs on both legs
    for lx, ly, rx_off in ((bx, by, 0.52), (fx, fy, 0.50)):
        cuff_x = hip_x + (lx - hip_x) * rx_off
        cuff_y = hip_y + (ly - hip_y) * rx_off
        _cel_shape(
            ctx,
            lambda c, cx=cuff_x, cy=cuff_y: _ellipse_path(c, cx, cy, 20, 9, -0.06),
            collar,
            collar_sh,
            _rgba("#a8e6ff", 0.55),
            (5, 4),
            (-5, -4),
            4.5,
        )
    _cel_shape(
        ctx,
        lambda c: _ellipse_path(c, fx - 12, fy - 10, 24, 11, 0.05),
        boots,
        boots_sh,
        _rgba("#7698d6", 0.4),
        (5, 4),
        (-6, -4),
        5.5,
    )

    # Flowing Homeworld tunic skirt & torso with painterly cloth folds
    def tunic_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(sh_x - 28, sh_y)
        c.curve_to(sh_x - 32, sh_y + 58, hip_x - 36, hip_y - 10, hip_x - 44, hip_y + 58)
        c.curve_to(hip_x - 12, hip_y + 74, hip_x + 24, hip_y + 72, hip_x + 50, hip_y + 52)
        c.curve_to(hip_x + 42, hip_y - 8, sh_x + 36, sh_y + 52, sh_x + 32, sh_y)
        c.close_path()

    _cel_shape(ctx, tunic_path, tunic, tunic_sh, _rgba("#6fb3ff", 0.48), (14, 9), (-10, -7), 6.0)

    # Expressive cloth folds, hem trim & waist sash clipped to tunic
    ctx.save()
    tunic_path(ctx)
    ctx.clip()
    # Tunic skirt drapery folds
    _contour_stroke(ctx, [(hip_x - 20, hip_y + 8), (hip_x - 28, hip_y + 36), (hip_x - 24, hip_y + 66)], _rgba("#102652", 0.65), 4.5)
    _contour_stroke(ctx, [(hip_x - 15, hip_y + 10), (hip_x - 22, hip_y + 36), (hip_x - 19, hip_y + 64)], _rgba("#88c8ff", 0.45), 2.8)
    _contour_stroke(ctx, [(hip_x + 12, hip_y + 6), (hip_x + 20, hip_y + 34), (hip_x + 26, hip_y + 62)], _rgba("#102652", 0.65), 4.5)
    _contour_stroke(ctx, [(hip_x + 17, hip_y + 8), (hip_x + 25, hip_y + 34), (hip_x + 30, hip_y + 60)], _rgba("#88c8ff", 0.35), 2.5)
    # Waist sash band
    _contour_stroke(ctx, [(hip_x - 34, hip_y - 4), (hip_x, hip_y + 6), (hip_x + 36, hip_y - 4)], boots, 10.0)
    _contour_stroke(ctx, [(hip_x - 32, hip_y - 6), (hip_x, hip_y + 3), (hip_x + 34, hip_y - 6)], _rgba("#7ec8ff", 0.65), 3.0)
    # Pale-blue hem trim
    _contour_stroke(ctx, [(hip_x - 42, hip_y + 52), (hip_x + 2, hip_y + 65), (hip_x + 48, hip_y + 46)], _rgba("#8ad8ff", 0.72), 4.0)
    ctx.restore()
    tunic_path(ctx)
    _stroke_ink(ctx, 6.0)

    # Flared cobalt Homeworld collar with crisp lapel folds
    def collar_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(sh_x - 42, sh_y + 6)
        c.curve_to(sh_x - 48, sh_y - 24, sh_x - 24, sh_y - 38, sh_x - 8, sh_y - 16)
        c.line_to(sh_x + 12, sh_y - 16)
        c.curve_to(sh_x + 28, sh_y - 42, sh_x + 56, sh_y - 24, sh_x + 44, sh_y + 8)
        c.curve_to(sh_x + 18, sh_y + 24, sh_x - 18, sh_y + 24, sh_x - 42, sh_y + 6)
        c.close_path()

    _cel_shape(ctx, collar_path, collar, collar_sh, _rgba("#9ed6ff", 0.45), (9, 7), (-7, -6), 5.5)
    _contour_stroke(ctx, [(sh_x - 28, sh_y - 14), (sh_x - 12, sh_y + 6), (sh_x + 14, sh_y + 6)], _rgba("#163973", 0.55), 3.0)

    # Multi-faceted glowing Blue Diamond chest insignia
    _faceted_gem(ctx, sh_x - 6, sh_y + 42, 16, 22, cyan_glow, 4.5)

    # Neck & Head
    hx = sh_x + lean * 22 - 4
    hy = sh_y - 54
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, sh_x, sh_y - 8, hx + 4, hy + 24, 11, 10),
        skin,
        skin_sh,
        ink_w=5.0,
    )

    # Iconic sweeping tapered white hair cones/buns arching up like crescents!
    def back_bun(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx + 6, hy - 22)
        c.curve_to(hx + 22, hy - 64, hx + 62, hy - 102, hx + 86, hy - 78)
        c.curve_to(hx + 88, hy - 44, hx + 56, hy - 10, hx + 20, hy - 10)
        c.close_path()

    def front_bun(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 4, hy - 26)
        c.curve_to(hx - 28, hy - 76, hx - 74, hy - 102, hx - 92, hy - 68)
        c.curve_to(hx - 82, hy - 34, hx - 46, hy - 8, hx - 12, hy - 14)
        c.close_path()

    _cel_shape(ctx, back_bun, hair, hair_sh, (1, 1, 1, 0.55), (10, 9), (-8, -8), 6.0)
    _contour_stroke(ctx, [(hx + 20, hy - 34), (hx + 50, hy - 64), (hx + 74, hy - 72)], _rgba("#88b9d1", 0.55), 3.2)
    _cel_shape(ctx, front_bun, hair, hair_sh, (1, 1, 1, 0.65), (10, 9), (-8, -8), 6.0)
    _contour_stroke(ctx, [(hx - 18, hy - 34), (hx - 54, hy - 66), (hx - 78, hy - 64)], (1, 1, 1, 0.85), 3.6)
    _contour_stroke(ctx, [(hx - 24, hy - 22), (hx - 52, hy - 44), (hx - 74, hy - 48)], _rgba("#88b9d1", 0.5), 3.0)

    # Head oval
    def head_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 32, hy - 18)
        c.curve_to(hx - 36, hy + 18, hx - 20, hy + 36, hx - 2, hy + 36)
        c.curve_to(hx + 24, hy + 36, hx + 34, hy + 12, hx + 30, hy - 18)
        c.curve_to(hx + 24, hy - 40, hx - 24, hy - 40, hx - 32, hy - 18)
        c.close_path()

    _cel_shape(ctx, head_path, skin, skin_sh, _rgba("#d4f4fc", 0.45), (9, 6), (-8, -8), 5.5)

    # Sweeping white side bangs
    def bangs_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 34, hy - 10)
        c.curve_to(hx - 24, hy - 44, hx + 28, hy - 44, hx + 36, hy - 6)
        c.curve_to(hx + 18, hy - 22, hx - 8, hy - 22, hx - 34, hy - 10)
        c.close_path()

    _cel_shape(ctx, bangs_path, hair, hair_sh, ink_w=5.0)

    # Expressive stern eyes & furrowed brows (facing LEFT)
    for ex in (hx - 18, hx + 2):
        _ellipse_path(ctx, ex, hy - 2, 7.5, 5.5)
        _fill_and_ink(ctx, (1, 1, 1, 1), 3.0)
        _ellipse_path(ctx, ex - 2.2, hy - 2, 3.2, 3.8)
        _set(ctx, INK)
        ctx.fill()
    # Furrowed brows
    ctx.set_source_rgba(*INK)
    ctx.set_line_width(4.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(hx - 26, hy - 12)
    ctx.line_to(hx - 10, hy - 8)
    ctx.move_to(hx - 4, hy - 8)
    ctx.line_to(hx + 12, hy - 13)
    ctx.stroke()
    # Mouth (pursed stern in 0-2, fierce shout in 3-5)
    if frame >= 3:
        _ellipse_path(ctx, hx - 12, hy + 18, 9, 6.5)
        _fill_and_ink(ctx, _rgba("#4a1830"), 3.2)
    else:
        ctx.move_to(hx - 19, hy + 17)
        ctx.curve_to(hx - 12, hy + 14, hx - 6, hy + 15, hx - 2, hy + 18)
        _stroke_ink(ctx, 3.5)

    # Front arm + crackling electric whip
    hand_pos = [
        (sh_x - 56, sh_y + 62),
        (sh_x - 74, sh_y + 42),
        (sh_x - 42, sh_y + 72),
        (sh_x - 68, sh_y - 16),
        (sh_x + 44, sh_y - 36),
        (sh_x - 86, sh_y + 12),
    ][frame]
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, sh_x - 16, sh_y + 10, hand_pos[0], hand_pos[1], 14, 10, bend=-10),
        skin,
        skin_sh,
        ink_w=5.5,
    )
    # Whip handle
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(
            c, hand_pos[0] + 6, hand_pos[1] + 6, hand_pos[0] - 16, hand_pos[1] - 12, 7, 6
        ),
        boots,
        boots_sh,
        ink_w=4.5,
    )

    # Electric whip trajectory per frame (strictly inside [22..490])
    wx, wy = hand_pos[0] - 16, hand_pos[1] - 12
    if frame == 0:
        pts = [
            (wx, wy),
            (wx - 44, wy + 22),
            (wx - 72, wy + 72),
            (wx - 48, wy + 120),
            (wx - 88, wy + 148),
        ]
        _draw_lightning(ctx, pts, cyan_glow, outer_w=11, core_w=4.5)
    elif frame == 1:
        pts = [
            (wx, wy),
            (wx - 50, wy + 12),
            (wx - 82, wy + 54),
            (wx - 58, wy + 106),
            (wx - 102, wy + 130),
        ]
        _draw_lightning(ctx, pts, cyan_glow, outer_w=12, core_w=5.0)
    elif frame == 2:
        pts = [
            (wx, wy),
            (wx - 34, wy + 34),
            (wx - 64, wy + 86),
            (wx - 36, wy + 132),
            (wx - 78, wy + 152),
        ]
        _draw_lightning(ctx, pts, cyan_glow, outer_w=11, core_w=4.5)
    elif frame == 3:
        # Airborne leap: whip arcing dynamically forward-high!
        pts = [
            (wx, wy),
            (wx - 44, wy - 36),
            (max(36, wx - 96), wy - 10),
            (max(28, wx - 118), wy + 46),
            (max(32, wx - 84), wy + 94),
        ]
        _draw_lightning(ctx, pts, cyan_glow, outer_w=13, core_w=5.5)
    elif frame == 4:
        # Coiled back overhead with electric charge!
        pts = [
            (wx, wy),
            (wx + 42, wy - 44),
            (min(484, wx + 86), wy - 12),
            (min(480, wx + 72), wy + 52),
            (wx + 32, wy + 96),
        ]
        _draw_lightning(ctx, pts, cyan_glow, outer_w=15, core_w=6.5)
        _draw_spark_star(ctx, wx + 22, wy - 24, 24, 9, 6, cyan_glow, 0.3, 3.5)
    else:
        # Dramatic forward whip crack to the left!
        pts = [
            (wx, wy),
            (wx - 42, wy - 28),
            (wx - 88, wy + 14),
            (max(42, wx - 134), wy - 22),
            (max(38, wx - 150), wy + 12),
        ]
        _draw_lightning(ctx, pts, cyan_glow, outer_w=16, core_w=7.0)
        _draw_spark_star(ctx, max(50, wx - 132), wy - 6, 32, 12, 8, (1, 1, 1, 0.95), 0.2, 4.0)


# ==============================================================================
# 2. TOPAZ FUSION (boss_topaz_fusion)
# ==============================================================================
def draw_topaz_fusion(ctx: cairo.Context, frame: int) -> None:
    skin = _rgba("#f6c945")
    skin_sh = _rgba("#cf941c")
    hair = _rgba("#fff08a")
    hair_sh = _rgba("#e0b738")
    suit = _rgba("#e09b20")
    suit_sh = _rgba("#9e620e")
    armor = _rgba("#6e430b")
    armor_sh = _rgba("#452704")
    gold_glow = _rgba("#ffe866")

    lean = [0.0, -0.07, -0.02, -0.10, 0.11, -0.14][frame]
    bob = [0.0, -8.0, 9.0, -34.0, 8.0, 4.0][frame]
    tx = [278.0, 270.0, 284.0, 266.0, 296.0, 256.0][frame]
    foot_y = 486.0

    # Massive legs
    lf = [(-48, 0), (-80, -16), (18, -6), (-62, -68), (-38, 0), (-74, 0)][frame]
    lb = [(46, 0), (76, -10), (-42, -4), (66, -54), (62, 0), (72, 0)][frame]
    hip_y = 342.0 + bob

    for lx, ly, bend in ((tx + lb[0], foot_y + lb[1], -6), (tx + lf[0], foot_y + lf[1], 6)):
        _cel_shape(
            ctx,
            lambda c, x=lx, y=ly, b=bend: _capsule_limb(c, tx + (x - tx) * 0.55, hip_y, x, y - 16, 30, 26, b),
            armor,
            armor_sh,
            ink_w=6.5,
        )
        _cel_shape(
            ctx,
            lambda c, x=lx, y=ly: _ellipse_path(c, x - 10, y - 12, 34, 15),
            armor,
            armor_sh,
            ink_w=6.0,
        )

    # Colossal broad-shouldered torso
    sh_x = tx + lean * 70
    sh_y = 196.0 + bob

    def torso_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(sh_x - 86, sh_y - 12)
        c.curve_to(sh_x - 98, sh_y + 62, tx - 72, hip_y + 18, tx - 62, hip_y + 24)
        c.curve_to(tx - 16, hip_y + 38, tx + 24, hip_y + 38, tx + 64, hip_y + 22)
        c.curve_to(tx + 78, hip_y + 12, sh_x + 98, sh_y + 58, sh_x + 86, sh_y - 12)
        c.curve_to(sh_x + 42, sh_y - 32, sh_x - 42, sh_y - 32, sh_x - 86, sh_y - 12)
        c.close_path()

    _cel_shape(ctx, torso_path, suit, suit_sh, _rgba("#ffda5c", 0.45), (16, 10), (-12, -10), 6.5)

    # Expressive pectoral muscle shading, armor seams & waist belt clipped to torso
    ctx.save()
    torso_path(ctx)
    ctx.clip()
    # Sculpted chest musculature contour
    _contour_stroke(ctx, [(sh_x - 62, sh_y + 42), (sh_x - 32, sh_y + 52), (sh_x - 16, sh_y + 38)], _rgba("#6e430b", 0.55), 5.0)
    _contour_stroke(ctx, [(sh_x + 48, sh_y + 42), (sh_x + 22, sh_y + 52), (sh_x + 8, sh_y + 38)], _rgba("#6e430b", 0.55), 5.0)
    # Waist armor belt with gold buckle trim
    _contour_stroke(ctx, [(tx - 66, hip_y - 6), (tx, hip_y + 6), (tx + 66, hip_y - 6)], armor, 16.0)
    _contour_stroke(ctx, [(tx - 62, hip_y - 10), (tx, hip_y + 1), (tx + 62, hip_y - 10)], _rgba("#ffe866", 0.7), 3.2)
    ctx.restore()
    torso_path(ctx)
    _stroke_ink(ctx, 6.5)

    # Beveled armored shoulder pauldrons
    for side in (-1, 1):
        px = sh_x + side * 78
        py = sh_y + 6
        def pauldron_path(c: cairo.Context, cx=px, cy=py, s=side) -> None:
            c.new_path()
            c.move_to(cx - s * 22, cy - 26)
            c.curve_to(cx + s * 14, cy - 32, cx + s * 36, cy - 6, cx + s * 30, cy + 24)
            c.curve_to(cx + s * 8, cy + 32, cx - s * 18, cy + 20, cx - s * 22, cy - 26)
            c.close_path()
        _cel_shape(ctx, pauldron_path, armor, armor_sh, _rgba("#f6c945", 0.45), (8, 7), (-6, -6), 5.5)
        _contour_stroke(ctx, [(px - side * 8, py - 14), (px + side * 12, py - 6), (px + side * 18, py + 12)], _rgba("#ffe866", 0.65), 3.0)

    # Multi-faceted Yellow Diamond chest insignia
    _faceted_gem(ctx, sh_x - 10, sh_y + 54, 24, 30, gold_glow, 5.0)

    # Iconic Topaz flat-top boxy-rounded head
    hx = sh_x - 10 + lean * 24
    hy = sh_y - 54

    def head_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 48, hy - 34)
        c.curve_to(hx - 54, hy - 44, hx + 46, hy - 44, hx + 48, hy - 32)
        c.curve_to(hx + 54, hy + 8, hx + 46, hy + 40, hx + 30, hy + 44)
        c.curve_to(hx + 6, hy + 50, hx - 22, hy + 50, hx - 38, hy + 42)
        c.curve_to(hx - 52, hy + 34, hx - 54, hy + 4, hx - 48, hy - 34)
        c.close_path()

    _cel_shape(ctx, head_path, skin, skin_sh, _rgba("#ffe985", 0.4), (12, 8), (-10, -8), 6.0)

    # Flat-top cropped golden hair cap
    def hair_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 52, hy - 14)
        c.curve_to(hx - 54, hy - 54, hx - 34, hy - 58, hx, hy - 58)
        c.curve_to(hx + 36, hy - 58, hx + 56, hy - 50, hx + 52, hy - 10)
        c.curve_to(hx + 22, hy - 26, hx - 22, hy - 26, hx - 52, hy - 14)
        c.close_path()

    _cel_shape(ctx, hair_path, hair, hair_sh, ink_w=5.5)

    # Circular Topaz ear-gem on side of head!
    _cel_shape(ctx, lambda c: _ellipse_path(c, hx + 46, hy + 4, 14, 16), gold_glow, skin_sh, (1, 1, 1, 0.7), (4, 4), (-4, -4), 4.5)

    # Stoic thick eyebrows & eyes (facing LEFT)
    for ex in (hx - 28, hx - 2):
        _ellipse_path(ctx, ex, hy + 4, 7.5, 5.5)
        _fill_and_ink(ctx, (1, 1, 1, 1), 3.0)
        _ellipse_path(ctx, ex - 2, hy + 4, 3.2, 3.6)
        _set(ctx, INK)
        ctx.fill()
    ctx.set_source_rgba(*armor)
    ctx.set_line_width(7.5)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(hx - 40, hy - 8)
    ctx.line_to(hx - 18, hy - 5)
    ctx.move_to(hx - 10, hy - 5)
    ctx.line_to(hx + 12, hy - 9)
    ctx.stroke()
    # Stoic jaw mouth
    if frame in (3, 5):
        _ellipse_path(ctx, hx - 16, hy + 26, 13, 8)
        _fill_and_ink(ctx, _rgba("#542808"), 3.5)
    else:
        ctx.move_to(hx - 28, hy + 26)
        ctx.line_to(hx - 4, hy + 25)
        _stroke_ink(ctx, 4.0)

    # Massive Double-Headed Golden War-Mace + Armored Gauntlet Arms
    if frame == 0:
        grip = (sh_x - 86, sh_y + 82)
        mace_a = (grip[0] - 52, grip[1] - 66)
        mace_b = (grip[0] + 54, grip[1] + 62)
    elif frame == 1:
        grip = (sh_x - 94, sh_y + 72)
        mace_a = (grip[0] - 58, grip[1] - 54)
        mace_b = (grip[0] + 56, grip[1] + 56)
    elif frame == 2:
        grip = (sh_x - 70, sh_y + 92)
        mace_a = (grip[0] - 44, grip[1] - 72)
        mace_b = (grip[0] + 46, grip[1] + 64)
    elif frame == 3:
        # Airborne leap: war-mace hoisted high forward-diagonal for diving smash!
        grip = (sh_x - 28, sh_y - 54)
        mace_a = (grip[0] - 72, grip[1] - 28)
        mace_b = (grip[0] + 74, grip[1] + 28)
    elif frame == 4:
        # Raised high overhead!
        grip = (sh_x + 12, sh_y - 96)
        mace_a = (grip[0] - 78, grip[1] - 18)
        mace_b = (grip[0] + 84, grip[1] + 18)
    else:
        # Crushing forward smash to the left!
        grip = (sh_x - 118, sh_y + 62)
        mace_a = (max(48, grip[0] - 74), grip[1] + 22)
        mace_b = (grip[0] + 74, grip[1] - 24)

    # Back arm gripping shaft
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, sh_x + 68, sh_y + 12, grip[0] + 22, grip[1] - 4, 24, 22, bend=16),
        skin,
        skin_sh,
        ink_w=6.0,
    )

    # War-mace shaft
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, mace_a[0], mace_a[1], mace_b[0], mace_b[1], 11, 11),
        armor,
        armor_sh,
        ink_w=5.5,
    )
    # Double-headed heavy golden war-mace heads with metallic bevel facets
    ang = math.atan2(mace_b[1] - mace_a[1], mace_b[0] - mace_a[0])
    for mx, my in (mace_a, mace_b):
        _cel_shape(
            ctx,
            lambda c, x=mx, y=my: _ellipse_path(c, x, y, 28, 36, ang),
            gold_glow,
            suit_sh,
            (1, 1, 1, 0.72),
            (10, 9),
            (-9, -9),
            6.0,
        )
        # Metallic bevel ridge band across mace head
        ctx.save()
        ctx.translate(mx, my)
        ctx.rotate(ang)
        _contour_stroke(ctx, [(-22, -4), (0, -8), (22, -4)], (1, 1, 1, 0.78), 3.5)
        _contour_stroke(ctx, [(-20, 10), (0, 6), (20, 10)], _rgba("#6e430b", 0.65), 3.5)
        ctx.restore()

    # Front massive arm + muscle contour + armored gauntlet
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, sh_x - 74, sh_y + 16, grip[0], grip[1], 28, 25, bend=-14),
        skin,
        skin_sh,
        _rgba("#fff0a8", 0.4),
        (11, 8),
        (-9, -8),
        6.5,
    )
    # Muscular bicep/forearm shading line
    _contour_stroke(
        ctx,
        [(sh_x - 72, sh_y + 34), ((sh_x - 74 + grip[0]) * 0.5 - 6, (sh_y + 16 + grip[1]) * 0.5 + 4), (grip[0] + 6, grip[1] - 12)],
        _rgba("#9e620e", 0.55),
        4.0,
    )
    _cel_shape(
        ctx,
        lambda c: _ellipse_path(c, grip[0], grip[1], 24, 22),
        armor,
        armor_sh,
        _rgba("#ffe070", 0.45),
        (7, 7),
        (-7, -7),
        5.5,
    )

    # Windup charge / Smash shockwave FX
    if frame == 4:
        _draw_spark_star(ctx, mace_a[0], mace_a[1], 32, 12, 6, gold_glow, 0.2, 4.0)
    elif frame == 5:
        _draw_lightning(
            ctx,
            [
                (max(34, mace_a[0] - 28), mace_a[1] - 68),
                (max(32, mace_a[0] - 42), mace_a[1]),
                (max(34, mace_a[0] - 20), mace_a[1] + 68),
            ],
            gold_glow,
            outer_w=14,
            core_w=6,
        )


# ==============================================================================
# 3. PERIDOT'S FLASK ROBONOID (robonoid_scout, boss_robonoid_titan)
# ==============================================================================
def draw_flask_robonoid(ctx: cairo.Context, frame: int, titan: bool = False) -> None:
    body = _rgba("#55e364") if not titan else _rgba("#3fd978")
    body_sh = _rgba("#1a8044") if not titan else _rgba("#135c3b")
    body_hl = _rgba("#c7ffa8", 0.65)
    leg_col = _rgba("#1b5c3a")
    leg_sh = _rgba("#0f3822")
    visor = _rgba("#e2ff4d")
    trim = _rgba("#ffe052")

    cx = [268.0, 256.0, 274.0, 254.0, 294.0, 246.0][frame]
    cy = [256.0, 240.0, 268.0, 178.0, 266.0, 250.0][frame]
    r = 104.0 if titan else 86.0
    foot_y = 482.0

    # 4 Articulated slender Homeworld spider legs
    # (hip_offset_x, knee_dx, knee_dy, foot_dx, foot_lift)
    leg_configs = [
        # 0: Idle
        [
            (46, 98, 48, 120, 0),
            (-36, -98, 42, -118, 0),
            (22, 62, 68, 76, 0),
            (-18, -68, 66, -86, 0),
        ],
        # 1: Stride A (back-right & front-left lifted)
        [
            (46, 110, 26, 134, -26),
            (-36, -116, 22, -138, 0),
            (22, 54, 72, 62, 0),
            (-18, -82, 34, -104, -30),
        ],
        # 2: Stride B (opposite diagonal pair: back-left & front-right lifted + lower bounce)
        [
            (46, 86, 62, 102, 0),
            (-36, -108, 18, -128, -28),
            (22, 78, 36, 98, -26),
            (-18, -56, 76, -68, 0),
        ],
        # 3: Jump / Pounce (airborne spider leap with all 4 legs tucked & splayed!)
        [
            (46, 116, 12, 126, -104),
            (-36, -114, 6, -124, -108),
            (22, 74, 38, 86, -88),
            (-18, -78, 34, -92, -92),
        ],
        # 4: Windup (braced back & crouched)
        [
            (46, 114, 54, 136, 0),
            (-36, -88, 66, -106, 0),
            (22, 74, 76, 92, 0),
            (-18, -60, 82, -74, 0),
        ],
        # 5: Strike (lunging forward)
        [
            (46, 122, 36, 144, -10),
            (-36, -110, 44, -132, 0),
            (22, 70, 62, 86, 0),
            (-18, -76, 62, -92, 0),
        ],
    ][frame]

    def draw_leg(hx_off: float, kdx: float, kdy: float, fdx: float, flift: float) -> None:
        hx, hy = cx + hx_off, cy + r * 0.45
        kx = max(24.0, min(488.0, cx + kdx))
        ky = max(140.0, min(420.0, cy + kdy))
        fx = max(22.0, min(490.0, cx + fdx))
        fy = foot_y + flift
        _cel_shape(ctx, lambda c: _capsule_limb(c, hx, hy, kx, ky, 10, 8), leg_col, leg_sh, ink_w=5.0)
        _cel_shape(ctx, lambda c: _capsule_limb(c, kx, ky, fx, fy, 8, 4.5), leg_col, leg_sh, ink_w=5.0)
        _cel_shape(ctx, lambda c: _ellipse_path(c, kx, ky, 9, 9), body, body_sh, ink_w=4.0)

    # Back legs first
    draw_leg(*leg_configs[0])
    draw_leg(*leg_configs[1])

    # Main glossy brushed-metallic spherical drone body
    _cel_shape(ctx, lambda c: _ellipse_path(c, cx, cy, r, r * 0.96), body, body_sh, body_hl, (24, 22), (-24, -26), 6.5)

    # Brushed metallic dome sheen, panel seams & recessed equatorial flange clipped to sphere
    ctx.save()
    _ellipse_path(ctx, cx, cy, r, r * 0.96)
    ctx.clip()

    # Radial brushed metallic dome luster from top-left key light
    dome_grad = cairo.RadialGradient(cx - r * 0.34, cy - r * 0.42, r * 0.06, cx, cy, r * 1.12)
    dome_grad.add_color_stop_rgba(0.0, 0.96, 1.0, 0.88, 0.58)
    dome_grad.add_color_stop_rgba(0.35, 0.78, 1.0, 0.75, 0.16)
    dome_grad.add_color_stop_rgba(0.75, 0.08, 0.25, 0.22, 0.14)
    dome_grad.add_color_stop_rgba(1.0, 0.06, 0.10, 0.24, 0.45)
    ctx.set_source(dome_grad)
    ctx.paint()

    # Subtle brushed metallic meridian panel seams
    _contour_stroke(ctx, [(cx + r * 0.14, cy - r), (cx + r * 0.38, cy), (cx + r * 0.12, cy + r)], _rgba("#0f3822", 0.45), 3.2)
    _contour_stroke(ctx, [(cx + r * 0.18, cy - r), (cx + r * 0.42, cy), (cx + r * 0.16, cy + r)], (0.85, 1.0, 0.85, 0.35), 2.0)

    # Recessed equatorial seam ring + metallic lip highlight
    ctx.move_to(cx - r - 10, cy + 12)
    ctx.curve_to(cx - r * 0.3, cy + 32, cx + r * 0.3, cy + 28, cx + r + 10, cy + 4)
    _stroke_ink(ctx, 7.5)
    _contour_stroke(ctx, [(cx - r, cy + 7), (cx - r * 0.25, cy + 25), (cx + r * 0.35, cy + 21), (cx + r, cy - 1)], (0.85, 1.0, 0.82, 0.65), 3.0)

    if titan:
        # Armored golden crest cap on Titan with metallic bevel
        _cel_shape(ctx, lambda c: _ellipse_path(c, cx + 6, cy - r * 0.78, 56, 26), trim, _rgba("#b57e0e"), (1, 1, 0.85, 0.6), (6, 6), (-6, -5), 5.5)
    ctx.restore()
    _ellipse_path(ctx, cx, cy, r, r * 0.96)
    _stroke_ink(ctx, 6.5)

    # Crisp curved specular highlight crescent on upper-left brushed dome
    _ellipse_path(ctx, cx - r * 0.26, cy - r * 0.48, r * 0.36, r * 0.15, -0.42)
    _set(ctx, (0.95, 1.0, 0.90, 0.78))
    ctx.fill()

    # Glowing multi-ring Diamond Camera Lens Iris (facing LEFT)
    vx, vy = cx - r * 0.48, cy - 8.0
    vrx = 30 if titan else 24
    vry = 34 if titan else 28
    _cel_shape(ctx, lambda c: _diamond_path(c, vx, vy, vrx, vry), leg_col, leg_sh, None, (5, 5), (-4, -4), 5.0)

    # Glowing radial iris glass inside diamond bezel
    ctx.save()
    _diamond_path(ctx, vx - 2, vy, vrx * 0.72, vry * 0.72)
    iris_grad = cairo.RadialGradient(vx - 6, vy - 5, 2.0, vx - 2, vy, vry * 0.75)
    iris_grad.add_color_stop_rgba(0.0, 1.0, 1.0, 0.94, 1.0)
    iris_grad.add_color_stop_rgba(0.38, 0.92, 1.0, 0.38, 1.0)
    iris_grad.add_color_stop_rgba(0.78, 0.34, 0.88, 0.28, 1.0)
    iris_grad.add_color_stop_rgba(1.0, 0.08, 0.36, 0.20, 1.0)
    ctx.set_source(iris_grad)
    ctx.fill_preserve()
    ctx.clip()
    # Concentric optical aperture ring
    _ellipse_path(ctx, vx - 2, vy, vrx * 0.36, vry * 0.36)
    _set(ctx, (0.09, 0.35, 0.20, 0.55))
    ctx.set_line_width(3.0)
    ctx.stroke()
    ctx.restore()
    _diamond_path(ctx, vx - 2, vy, vrx * 0.72, vry * 0.72)
    _stroke_ink(ctx, 3.5)

    # Crisp lens specular glint
    _ellipse_path(ctx, vx - 8, vy - 7, 5.5, 8.0, -0.35)
    _set(ctx, (1, 1, 1, 0.95))
    ctx.fill()

    # Front legs
    draw_leg(*leg_configs[2])
    draw_leg(*leg_configs[3])

    # Frame 4: Plasma Charge / Frame 5: Lime Beam Fire!
    if frame == 4:
        _ellipse_path(ctx, vx - 34, vy, 22, 22)
        _set(ctx, (0.85, 1.0, 0.3, 0.45))
        ctx.fill()
        _draw_spark_star(ctx, vx - 34, vy, 28, 11, 6, visor, 0.25, 3.5)
    elif frame == 5:
        bx0, by0 = vx - 20, vy
        bx1 = max(48.0, bx0 - 140.0)
        _draw_lightning(
            ctx,
            [(bx0, by0), (bx0 - 44, by0 - 6), (bx0 - 88, by0 + 5), (bx1, by0)],
            visor,
            outer_w=24 if titan else 18,
            core_w=10 if titan else 7,
        )
        _draw_spark_star(ctx, bx1 + 6, by0, 26, 11, 8, (1, 1, 1, 0.95), 0.1, 3.5)


# ==============================================================================
# 4. HOMEWORLD RUBY / QUARTZ SOLDIER (destabilizer_soldier, carnelian_enforcer)
# ==============================================================================
def draw_homeworld_soldier(ctx: cairo.Context, frame: int, variant: str = "ruby") -> None:
    if variant == "carnelian":
        skin = _rgba("#e87b46")
        skin_sh = _rgba("#b54b20")
        hair = _rgba("#7d2716")
        hair_sh = _rgba("#4d1308")
        suit = _rgba("#9e3520")
        suit_sh = _rgba("#631d10")
        visor = _rgba("#ffb833")
        gem_col = _rgba("#ffda66")
    else:
        skin = _rgba("#db445c")
        skin_sh = _rgba("#9c2239")
        hair = _rgba("#4a1326")
        hair_sh = _rgba("#290714")
        suit = _rgba("#7d1a38")
        suit_sh = _rgba("#4d0c21")
        visor = _rgba("#ffe84a")
        gem_col = _rgba("#ffeb75")

    lean = [0.0, -0.09, -0.03, -0.12, 0.12, -0.18][frame]
    bob = [0.0, -10.0, 8.0, -48.0, 8.0, 2.0][frame]
    tx = [282.0, 272.0, 286.0, 268.0, 306.0, 258.0][frame]
    foot_y = 484.0

    # Sturdy legs
    lf = [(-30, 0), (-66, -14), (22, -6), (-54, -76), (-22, 0), (-68, 0)][frame]
    lb = [(30, 0), (60, -16), (-38, -4), (56, -62), (48, 0), (62, -6)][frame]
    hip_y = 358.0 + bob

    for lx, ly, bend in ((tx + lb[0], foot_y + lb[1], -8), (tx + lf[0], foot_y + lf[1], 8)):
        _cel_shape(
            ctx,
            lambda c, x=lx, y=ly, b=bend: _capsule_limb(c, tx + (x - tx) * 0.45, hip_y, x, y - 14, 21, 17, b),
            suit,
            suit_sh,
            ink_w=6.0,
        )
        _cel_shape(
            ctx,
            lambda c, x=lx, y=ly: _ellipse_path(c, x - 8, y - 11, 26, 12),
            hair,
            hair_sh,
            ink_w=5.5,
        )

    # Compact sturdy torso
    sh_x = tx + lean * 60
    sh_y = 248.0 + bob

    def torso_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(sh_x - 48, sh_y)
        c.curve_to(sh_x - 54, sh_y + 56, tx - 46, hip_y + 16, tx - 38, hip_y + 20)
        c.curve_to(tx, hip_y + 30, tx + 38, hip_y + 20, tx + 42, hip_y + 14)
        c.curve_to(tx + 50, hip_y - 10, sh_x + 54, sh_y + 44, sh_x + 48, sh_y)
        c.curve_to(sh_x + 22, sh_y - 18, sh_x - 22, sh_y - 18, sh_x - 48, sh_y)
        c.close_path()

    _cel_shape(ctx, torso_path, suit, suit_sh, _rgba("#ff7a8a", 0.25), (12, 8), (-10, -8), 6.0)

    # Armor seam lines & waist sash clipped to torso
    ctx.save()
    torso_path(ctx)
    ctx.clip()
    _contour_stroke(ctx, [(sh_x - 42, sh_y + 18), (sh_x, sh_y + 28), (sh_x + 42, sh_y + 18)], _rgba("#2b0816", 0.52), 3.5)
    _contour_stroke(ctx, [(tx - 44, hip_y - 2), (tx, hip_y + 6), (tx + 44, hip_y - 2)], hair, 12.0)
    _contour_stroke(ctx, [(tx - 40, hip_y - 5), (tx, hip_y + 2), (tx + 40, hip_y - 5)], _rgba("#ffeb75", 0.65), 2.8)
    ctx.restore()
    torso_path(ctx)
    _stroke_ink(ctx, 6.0)

    # Compact armored shoulder caps
    for sx_off in (-44, 42):
        _cel_shape(ctx, lambda c, ox=sx_off: _ellipse_path(c, sh_x + ox, sh_y + 6, 18, 13, 0.15 if ox > 0 else -0.15), hair, hair_sh, _rgba("#ff9aa8", 0.3), (5, 5), (-5, -5), 4.5)

    # Multi-faceted Diamond chest insignia
    _faceted_gem(ctx, sh_x - 8, sh_y + 46, 18, 22, gem_col, 4.5)

    # Back arm
    ba_x = sh_x + [48, 66, 36, 74, 62, 74][frame]
    ba_y = sh_y + [58, 34, 64, 10, 48, 36][frame]
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, sh_x + 38, sh_y + 12, ba_x, ba_y, 17, 15, bend=12),
        skin,
        skin_sh,
        ink_w=5.5,
    )

    # Head & Iconic Ruby Boxy Hair (or Carnelian wild spiked hair)
    hx = sh_x - 6 + lean * 24
    hy = sh_y - 54

    if variant == "carnelian":
        def hair_path(c: cairo.Context) -> None:
            c.new_path()
            c.move_to(hx - 62, hy + 12)
            c.curve_to(hx - 82, hy - 34, hx - 54, hy - 78, hx - 16, hy - 64)
            c.curve_to(hx + 6, hy - 94, hx + 52, hy - 84, hx + 62, hy - 48)
            c.curve_to(hx + 94, hy - 34, hx + 86, hy + 18, hx + 52, hy + 26)
            c.curve_to(hx + 16, hy + 38, hx - 32, hy + 34, hx - 62, hy + 12)
            c.close_path()
    else:
        def hair_path(c: cairo.Context) -> None:
            c.new_path()
            c.move_to(hx - 62, hy - 14)
            c.curve_to(hx - 68, hy - 68, hx - 44, hy - 74, hx, hy - 74)
            c.curve_to(hx + 48, hy - 74, hx + 72, hy - 64, hx + 68, hy - 10)
            c.curve_to(hx + 72, hy + 24, hx + 54, hy + 36, hx + 28, hy + 34)
            c.curve_to(hx - 12, hy + 38, hx - 58, hy + 26, hx - 62, hy - 14)
            c.close_path()

    _cel_shape(ctx, hair_path, hair, hair_sh, None, (12, 10), (-8, -8), 6.5)

    # Face
    _cel_shape(ctx, lambda c: _ellipse_path(c, hx - 10, hy + 6, 42, 38), skin, skin_sh, _rgba("#ff9aa8", 0.3), (10, 7), (-8, -8), 5.5)

    # Homeworld Tactical Visor (facing LEFT)
    def visor_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 54, hy - 8)
        c.curve_to(hx - 36, hy - 18, hx + 4, hy - 16, hx + 18, hy - 4)
        c.line_to(hx + 10, hy + 14)
        c.curve_to(hx - 12, hy + 18, hx - 38, hy + 16, hx - 52, hy + 8)
        c.close_path()

    _cel_shape(ctx, visor_path, visor, _rgba("#c97e0a"), (1, 1, 1, 0.65), (5, 5), (-8, -6), 4.5)
    # Crisp diagonal glass reflection bars clipped to visor
    ctx.save()
    visor_path(ctx)
    ctx.clip()
    _contour_stroke(ctx, [(hx - 36, hy - 18), (hx - 20, hy + 18)], (1, 1, 1, 0.78), 6.5)
    _contour_stroke(ctx, [(hx - 14, hy - 18), (hx + 2, hy + 18)], (1, 1, 1, 0.45), 3.2)
    ctx.restore()
    visor_path(ctx)
    _stroke_ink(ctx, 4.5)

    # Fierce grin / shout
    if frame >= 3:
        _ellipse_path(ctx, hx - 22, hy + 28, 13, 8)
        _fill_and_ink(ctx, (1, 1, 1, 1), 3.5)
    else:
        ctx.move_to(hx - 34, hy + 28)
        ctx.curve_to(hx - 24, hy + 24, hx - 14, hy + 25, hx - 8, hy + 29)
        _stroke_ink(ctx, 4.0)

    # Front Arm + Crackling Golden Gem Destabilizer
    hand = [
        (sh_x - 62, sh_y + 48),
        (sh_x - 74, sh_y + 38),
        (sh_x - 48, sh_y + 56),
        (sh_x - 74, sh_y + 8),
        (sh_x + 36, sh_y - 24),
        (sh_x - 86, sh_y + 18),
    ][frame]
    tip_dir = [(-1.0, -0.35), (-1.0, -0.2), (-0.92, -0.45), (-0.95, 0.30), (0.65, -0.75), (-1.0, 0.0)][frame]
    dlen = math.hypot(*tip_dir)
    ux, uy = tip_dir[0] / dlen, tip_dir[1] / dlen
    px, py = -uy, ux

    # Destabilizer handle & tuning-fork prongs
    h0 = (hand[0] - ux * 20, hand[1] - uy * 20)
    h1 = (hand[0] + ux * 42, hand[1] + uy * 42)
    p1 = (h1[0] + ux * 58 + px * 22, h1[1] + uy * 58 + py * 22)
    p2 = (h1[0] + ux * 58 - px * 22, h1[1] + uy * 58 - py * 22)

    _cel_shape(ctx, lambda c: _capsule_limb(c, h0[0], h0[1], h1[0], h1[1], 10, 10), _rgba("#e6b022"), _rgba("#9c6b08"), ink_w=5.0)
    _cel_shape(ctx, lambda c: _capsule_limb(c, h1[0], h1[1], p1[0], p1[1], 8, 6, bend=10), gem_col, _rgba("#b57e0e"), ink_w=5.0)
    _cel_shape(ctx, lambda c: _capsule_limb(c, h1[0], h1[1], p2[0], p2[1], 8, 6, bend=-10), gem_col, _rgba("#b57e0e"), ink_w=5.0)

    # Front arm & fist over handle
    _cel_shape(ctx, lambda c: _capsule_limb(c, sh_x - 36, sh_y + 12, hand[0], hand[1], 19, 16, bend=-10), skin, skin_sh, ink_w=6.0)
    _cel_shape(ctx, lambda c: _ellipse_path(c, hand[0], hand[1], 17, 16), skin, skin_sh, ink_w=5.0)

    # Crackling destabilizer lightning between prongs!
    mid_p = ((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5)
    _draw_lightning(ctx, [p1, (mid_p[0] + ux * 12, mid_p[1] + uy * 12), p2], visor, outer_w=10, core_w=4.5)
    if frame == 4:
        _draw_spark_star(ctx, mid_p[0], mid_p[1], 28, 10, 6, visor, 0.2, 3.5)
    elif frame == 5:
        ex = max(44.0, mid_p[0] - 46.0)
        x1 = mid_p[0] * 0.67 + ex * 0.33
        x2 = mid_p[0] * 0.33 + ex * 0.67
        _draw_lightning(
            ctx,
            [mid_p, (x1, mid_p[1] - 14), (x2, mid_p[1] + 12), (ex, mid_p[1])],
            visor,
            outer_w=16,
            core_w=7,
        )
        _draw_spark_star(ctx, ex, mid_p[1], 24, 10, 8, (1, 1, 1, 0.95), 0.15, 3.5)


# ==============================================================================
# 5. FORCED GEM SHARD CLUSTER MUTANT (boss_cluster_titan, boss_cluster_core, cluster)
# ==============================================================================
def draw_cluster_mutant(ctx: cairo.Context, frame: int, variant: str = "titan") -> None:
    if variant == "core":
        lav = _rgba("#d68cf8")
        lav_sh = _rgba("#8a46b8")
        pink = _rgba("#ff7cb8")
        pink_sh = _rgba("#b83578")
        mint = _rgba("#6ef2d6")
        mint_sh = _rgba("#269984")
        core_col = _rgba("#ff54b8")
    else:
        lav = _rgba("#c9a4f8")
        lav_sh = _rgba("#855cc2")
        pink = _rgba("#f59bc4")
        pink_sh = _rgba("#b55586")
        mint = _rgba("#8debd2")
        mint_sh = _rgba("#3fa38b")
        core_col = _rgba("#ff82cc")

    scale = 0.84 if variant == "cluster" else 1.0
    cx = [272.0, 260.0, 278.0, 258.0, 296.0, 248.0][frame]
    cy = [268.0, 252.0, 280.0, 204.0, 282.0, 262.0][frame]
    foot_y = 484.0

    def draw_giant_hand(
        sx: float,
        sy: float,
        ex: float,
        ey: float,
        base: tuple[float, float, float, float],
        sh: tuple[float, float, float, float],
        bend: float,
        palm_r: float = 34.0,
    ) -> None:
        _cel_shape(
            ctx,
            lambda c: _capsule_limb(c, sx, sy, ex, ey, 26 * scale, 22 * scale, bend),
            base,
            sh,
            ink_w=6.0,
        )
        # Palm
        _cel_shape(ctx, lambda c: _ellipse_path(c, ex, ey, palm_r * scale, palm_r * 0.85 * scale), base, sh, ink_w=5.5)
        # 4 organic grasping fingers pointing outward
        ang0 = math.atan2(ey - sy, ex - sx)
        for fi in (-0.65, -0.22, 0.22, 0.65):
            fa = ang0 + fi
            fx = ex + math.cos(fa) * palm_r * 1.42 * scale
            fy = ey + math.sin(fa) * palm_r * 1.42 * scale
            _cel_shape(
                ctx,
                lambda c, x1=fx, y1=fy: _capsule_limb(c, ex, ey, x1, y1, 10 * scale, 6.5 * scale, bend=6),
                base,
                sh,
                ink_w=4.5,
            )

    # Lower fused legs/arms supporting the mutant
    st_f = [(-66, 0), (-94, -18), (22, -8), (-78, -82), (-50, 0), (-96, 0)][frame]
    st_b = [(68, 0), (90, -16), (-44, -6), (76, -68), (82, 0), (88, -6)][frame]
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, cx + 24, cy + 54, cx + st_b[0], foot_y - 16 + st_b[1], 28 * scale, 22 * scale, -18),
        mint,
        mint_sh,
        ink_w=6.0,
    )
    _cel_shape(
        ctx,
        lambda c: _capsule_limb(c, cx - 24, cy + 54, cx + st_f[0], foot_y - 16 + st_f[1], 30 * scale, 24 * scale, 18),
        lav,
        lav_sh,
        ink_w=6.0,
    )

    # Back reaching mint arm
    ba = [
        (cx + 88 * scale, cy - 88 * scale),
        (cx + 102 * scale, cy - 104 * scale),
        (cx + 68 * scale, cy - 72 * scale),
        (cx + 108 * scale, cy - 84 * scale),
        (min(450, cx + 118 * scale), cy - 64 * scale),
        (cx - 108 * scale, cy - 92 * scale),
    ][frame]
    draw_giant_hand(cx + 28 * scale, cy - 18 * scale, ba[0], ba[1], mint, mint_sh, 24, 30)

    # Central fused organic body mass (stitched lavender + rose-pink shards)
    def body_mass(c: cairo.Context) -> None:
        r = 96 * scale
        c.new_path()
        c.move_to(cx - r, cy)
        c.curve_to(cx - r * 1.1, cy - r * 0.9, cx - r * 0.2, cy - r * 1.15, cx + r * 0.35, cy - r * 0.92)
        c.curve_to(cx + r * 1.12, cy - r * 0.65, cx + r * 1.05, cy + r * 0.45, cx + r * 0.52, cy + r * 0.88)
        c.curve_to(cx, cy + r * 1.1, cx - r * 0.92, cy + r * 0.85, cx - r, cy)
        c.close_path()

    _cel_shape(ctx, body_mass, lav, lav_sh, _rgba("#f0dcff", 0.4), (16, 14), (-14, -14), 6.5)

    # Stitched sinew & anatomical fusion seam shading clipped to fused body mass
    ctx.save()
    body_mass(ctx)
    ctx.clip()
    _contour_stroke(ctx, [(cx - 72 * scale, cy + 28 * scale), (cx - 18 * scale, cy + 44 * scale), (cx + 54 * scale, cy + 12 * scale)], _rgba("#4a2578", 0.65), 4.5)
    _contour_stroke(ctx, [(cx - 68 * scale, cy + 23 * scale), (cx - 18 * scale, cy + 38 * scale), (cx + 50 * scale, cy + 7 * scale)], _rgba("#f5e6ff", 0.55), 2.5)
    _contour_stroke(ctx, [(cx + 22 * scale, cy - 74 * scale), (cx + 38 * scale, cy - 12 * scale), (cx + 28 * scale, cy + 68 * scale)], _rgba("#4a2578", 0.58), 4.2)
    # Cross-stitch sinew marks along the fusion seam
    for t_i in range(-2, 3):
        sx = cx + t_i * 22 * scale
        sy = cy + 34 * scale - t_i * 4 * scale
        _contour_stroke(ctx, [(sx - 5 * scale, sy - 8 * scale), (sx + 5 * scale, sy + 8 * scale)], _rgba("#2e1252", 0.7), 3.0)
    ctx.restore()
    body_mass(ctx)
    _stroke_ink(ctx, 6.5)

    # Stitched rose-pink upper shoulder mass with sinew highlights
    _cel_shape(
        ctx,
        lambda c: _ellipse_path(c, cx - 26 * scale, cy - 36 * scale, 58 * scale, 48 * scale, -0.3),
        pink,
        pink_sh,
        _rgba("#ffd9ec", 0.45),
        (11, 9),
        (-9, -8),
        5.5,
    )
    _contour_stroke(ctx, [(cx - 64 * scale, cy - 12 * scale), (cx - 24 * scale, cy - 2 * scale), (cx + 18 * scale, cy - 24 * scale)], _rgba("#7a1f52", 0.6), 3.8)

    # Multi-Faceted Glowing Gem-Shard Core in the center!
    for dx, dy, rx, ry, col in (
        (-16 * scale, 12 * scale, 24 * scale, 30 * scale, core_col),
        (18 * scale, -8 * scale, 20 * scale, 26 * scale, mint),
        (0.0, -24 * scale, 18 * scale, 22 * scale, _rgba("#fff0a8")),
    ):
        _faceted_gem(ctx, cx + dx, cy + dy, rx, ry, col, 4.5)

    # Eerie glowing shard-eyes peeking from the stitched mass
    for ex, ey in ((cx - 46 * scale, cy - 36 * scale), (cx - 18 * scale, cy - 42 * scale)):
        _ellipse_path(ctx, ex, ey, 8 * scale, 6 * scale)
        _fill_and_ink(ctx, (1, 1, 0.92, 1), 3.0)
        _ellipse_path(ctx, ex - 2, ey, 3 * scale, 3.5 * scale)
        _set(ctx, INK)
        ctx.fill()

    # Giant Front Reaching / Slamming Rose-Pink Hand
    fa = [
        (cx - 118 * scale, cy - 18 * scale),
        (cx - 136 * scale, cy - 36 * scale),
        (cx - 98 * scale, cy + 12 * scale),
        (cx - 126 * scale, cy - 64 * scale),
        (cx + 42 * scale, cy - 122 * scale),
        (max(62.0, cx - 166 * scale), cy + 16 * scale),
    ][frame]
    draw_giant_hand(cx - 38 * scale, cy + 4 * scale, fa[0], fa[1], pink, pink_sh, -22, 36)

    # Frame 4 charge / Frame 5 slam shockwave
    if frame == 4:
        _draw_spark_star(ctx, cx - 8, cy, 42 * scale, 16 * scale, 8, (1, 1, 1, 0.85), 0.2, 3.5)
    elif frame == 5:
        _draw_lightning(
            ctx,
            [
                (max(24.0, fa[0] - 28), fa[1] - 62),
                (max(20.0, fa[0] - 42), fa[1]),
                (max(24.0, fa[0] - 24), fa[1] + 64),
            ],
            core_col,
            outer_w=14,
            core_w=6,
        )


# ==============================================================================
# 6. CORRUPTED SLINKER (boss_forge_guardian, forge_automaton, obsidian)
# ==============================================================================
def draw_corrupted_slinker(ctx: cairo.Context, frame: int, variant: str = "slinker") -> None:
    if variant == "molten":
        body = _rgba("#3b3440")
        body_sh = _rgba("#1e1824")
        accent = _rgba("#ff7a24")
        accent_sh = _rgba("#b83e0a")
        eye_col = _rgba("#ffe04a")
    elif variant == "obsidian":
        body = _rgba("#201b2e")
        body_sh = _rgba("#0e0b17")
        accent = _rgba("#e83872")
        accent_sh = _rgba("#911442")
        eye_col = _rgba("#ff5e8a")
    else:
        body = _rgba("#2d3140")
        body_sh = _rgba("#151822")
        accent = _rgba("#e83344")
        accent_sh = _rgba("#961425")
        eye_col = _rgba("#ff762b")

    tx = [268.0, 256.0, 276.0, 254.0, 304.0, 240.0][frame]
    ty = [312.0, 294.0, 326.0, 232.0, 326.0, 290.0][frame]
    foot_y = 482.0

    # Long whipping predatory tail / shadow tendril
    tail_wave = [0.0, -28.0, 22.0, 26.0, 32.0, -18.0][frame]
    def tail_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(tx + 78, ty + 10)
        c.curve_to(tx + 148, ty - 28 + tail_wave, tx + 172, ty - 118 + tail_wave, min(488, tx + 196), ty - 134 + tail_wave)
        c.curve_to(min(486, tx + 186), ty - 84 + tail_wave, tx + 158, ty + 18 + tail_wave * 0.5, tx + 86, ty + 42)
        c.close_path()

    _cel_shape(ctx, tail_path, body, body_sh, None, (8, 8), (-6, -6), 5.5)

    # Back legs
    bl_f = [(-44, 0), (-82, -24), (16, -6), (-92, -84), (-24, 0), (-82, -14)][frame]
    bl_b = [(86, 0), (118, -18), (48, -4), (126, -74), (98, 0), (126, -8)][frame]
    _cel_shape(ctx, lambda c: _capsule_limb(c, tx + 68, ty + 32, min(478, tx + bl_b[0]), foot_y - 16 + bl_b[1], 24, 16, -18), body, body_sh, ink_w=6.0)
    _cel_shape(ctx, lambda c: _capsule_limb(c, tx - 38, ty + 28, max(44, tx + bl_f[0]), foot_y - 16 + bl_f[1], 24, 16, 16), body, body_sh, ink_w=6.0)

    # Jagged crimson dorsal fins along sleek arched back with glowing inner veins
    for i, (dx, dy, h) in enumerate(((-44, -46, 52), (-2, -56, 60), (42, -46, 52), (82, -26, 40))):
        fx, fy = tx + dx, ty + dy
        def fin_path(c: cairo.Context, x=fx, y=fy, fh=h) -> None:
            c.new_path()
            c.move_to(x - 18, y + 14)
            c.curve_to(x - 4, y - fh * 0.7, x + 22, y - fh, x + 30, y - fh * 0.85)
            c.curve_to(x + 22, y - fh * 0.2, x + 18, y + 12, x + 14, y + 18)
            c.close_path()
        _cel_shape(ctx, fin_path, accent, accent_sh, (1, 1, 1, 0.38), (6, 6), (-5, -5), 5.0)
        _contour_stroke(ctx, [(fx - 2, fy + 8), (fx + 10, fy - h * 0.45), (fx + 22, fy - h * 0.72)], (1, 0.92, 0.7, 0.65), 2.8)

    # Sleek predatory feline/serpentine torso
    def torso_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(tx - 88, ty - 14)
        c.curve_to(tx - 54, ty - 68, tx + 42, ty - 66, tx + 96, ty - 18)
        c.curve_to(tx + 116, ty + 14, tx + 92, ty + 54, tx + 44, ty + 50)
        c.curve_to(tx - 12, ty + 46, tx - 68, ty + 56, tx - 92, ty + 22)
        c.close_path()

    _cel_shape(ctx, torso_path, body, body_sh, _rgba("#606785", 0.38), (14, 12), (-12, -12), 6.5)

    # Dramatic jagged fur/shadow streaks & predatory rib/shoulder contours clipped to torso
    ctx.save()
    torso_path(ctx)
    ctx.clip()
    # Jagged glowing-edged shadow fur stripes along flank
    for sx_off, sy_off, s_len in ((-54, -22, 46), (-18, -30, 56), (22, -26, 52), (58, -14, 42)):
        sx0, sy0 = tx + sx_off, ty + sy_off
        ctx.new_path()
        ctx.move_to(sx0, sy0)
        ctx.line_to(sx0 + 18, sy0 + s_len * 0.55)
        ctx.line_to(sx0 + 6, sy0 + s_len * 0.62)
        ctx.line_to(sx0 + 24, sy0 + s_len)
        ctx.line_to(sx0 - 4, sy0 + s_len * 0.65)
        ctx.line_to(sx0 + 4, sy0 + s_len * 0.50)
        ctx.close_path()
        _set(ctx, (body_sh[0], body_sh[1], body_sh[2], 0.85))
        ctx.fill()
        _contour_stroke(ctx, [(sx0 - 2, sy0 + 4), (sx0 + 10, sy0 + s_len * 0.52)], (accent[0], accent[1], accent[2], 0.52), 2.8)
    # Upper-back cool rim-light fur streak
    _contour_stroke(ctx, [(tx - 72, ty - 28), (tx - 6, ty - 52), (tx + 72, ty - 26)], (0.78, 0.84, 1.0, 0.50), 4.2)
    ctx.restore()
    torso_path(ctx)
    _stroke_ink(ctx, 6.5)

    # Predatory Head & Snarling Jaws (facing LEFT)
    hx = tx - [96, 104, 90, 112, 82, 114][frame]
    hy = ty - [34, 42, 24, 44, 22, 40][frame]

    def head_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx - 64, hy + 4)
        c.curve_to(hx - 54, hy - 34, hx - 8, hy - 48, hx + 36, hy - 34)
        c.curve_to(hx + 58, hy - 14, hx + 48, hy + 28, hx + 16, hy + 34)
        c.curve_to(hx - 14, hy + 38, hx - 48, hy + 24, hx - 64, hy + 4)
        c.close_path()

    _cel_shape(ctx, head_path, body, body_sh, _rgba("#5e6480", 0.35), (10, 8), (-8, -8), 6.0)

    # Swept-back predatory ear-fins
    def ear_path(c: cairo.Context) -> None:
        c.new_path()
        c.move_to(hx + 6, hy - 32)
        c.curve_to(hx + 34, hy - 78, hx + 72, hy - 74, hx + 78, hy - 54)
        c.curve_to(hx + 52, hy - 38, hx + 36, hy - 22, hx + 24, hy - 18)
        c.close_path()

    _cel_shape(ctx, ear_path, accent, accent_sh, ink_w=5.0)

    # Open roaring jaw & sharp white fangs in frames 3-5
    if frame >= 3:
        def jaw_path(c: cairo.Context) -> None:
            c.new_path()
            c.move_to(hx - 54, hy + 16)
            c.curve_to(hx - 34, hy + 52, hx + 8, hy + 48, hx + 16, hy + 24)
            c.close_path()
        _cel_shape(ctx, jaw_path, accent_sh, INK, ink_w=5.0)
        # White fangs
        for fx in (hx - 44, hx - 28, hx - 12):
            ctx.new_path()
            ctx.move_to(fx - 5, hy + 16)
            ctx.line_to(fx, hy + 31)
            ctx.line_to(fx + 5, hy + 16)
            ctx.close_path()
            _fill_and_ink(ctx, (1, 1, 1, 1), 3.0)

    # Glowing fiery orange-red predator eyes
    _ellipse_path(ctx, hx - 22, hy - 10, 15, 9, -0.22)
    _fill_and_ink(ctx, eye_col, 3.5)
    _ellipse_path(ctx, hx - 26, hy - 10, 4, 8, -0.1)
    _set(ctx, (1, 0.96, 0.72, 1))
    ctx.fill()

    # Slashing Front Claw Arm
    paw = [
        (tx - 96, foot_y - 18),
        (tx - 130, foot_y - 34),
        (tx - 70, foot_y - 12),
        (max(64.0, tx - 146), ty + 28),
        (tx - 58, ty - 62),
        (max(58.0, tx - 178), ty - 14),
    ][frame]
    _cel_shape(ctx, lambda c: _capsule_limb(c, tx - 56, ty + 6, paw[0], paw[1], 24, 18, -14), body, body_sh, ink_w=6.0)
    # Razor crimson claws!
    for ci in (-18, 0, 18):
        cx1 = max(24.0, paw[0] - 34)
        cy1 = paw[1] + ci * 0.85 + (10 if frame < 3 else -4)
        _cel_shape(ctx, lambda c, x1=cx1, y1=cy1, dy=ci: _capsule_limb(c, paw[0] - 4, paw[1] + dy * 0.35, x1, y1, 7, 3, -6), accent, accent_sh, ink_w=4.0)

    # Frame 4 telegraph glint / Frame 5 fiery claw-slash arcs!
    if frame == 4:
        _draw_spark_star(ctx, paw[0] - 18, paw[1], 26, 10, 6, eye_col, 0.25, 3.5)
    elif frame == 5:
        for off in (-34, 0, 34):
            sx0 = max(28.0, paw[0] - 12)
            _draw_lightning(
                ctx,
                [
                    (sx0 + 28, paw[1] - 58 + off * 0.5),
                    (max(22.0, sx0 - 24), paw[1] + off * 0.7),
                    (sx0 + 10, paw[1] + 64 + off * 0.5),
                ],
                accent,
                outer_w=12,
                core_w=5,
            )


# ==============================================================================
# SHEET RENDERER + REGISTRY
# ==============================================================================
CAIRO_ENEMY_BUILDERS: dict[str, Callable[[cairo.Context, int], None]] = {
    "boss_agate_warden": draw_holly_blue_agate,
    "boss_topaz_fusion": draw_topaz_fusion,
    "robonoid_scout": lambda ctx, f: draw_flask_robonoid(ctx, f, titan=False),
    "boss_robonoid_titan": lambda ctx, f: draw_flask_robonoid(ctx, f, titan=True),
    "destabilizer_soldier": lambda ctx, f: draw_homeworld_soldier(ctx, f, variant="ruby"),
    "carnelian_enforcer": lambda ctx, f: draw_homeworld_soldier(ctx, f, variant="carnelian"),
    "boss_cluster_titan": lambda ctx, f: draw_cluster_mutant(ctx, f, variant="titan"),
    "boss_cluster_core": lambda ctx, f: draw_cluster_mutant(ctx, f, variant="core"),
    "cluster": lambda ctx, f: draw_cluster_mutant(ctx, f, variant="cluster"),
    "boss_forge_guardian": lambda ctx, f: draw_corrupted_slinker(ctx, f, variant="slinker"),
    "forge_automaton": lambda ctx, f: draw_corrupted_slinker(ctx, f, variant="molten"),
    "obsidian": lambda ctx, f: draw_corrupted_slinker(ctx, f, variant="obsidian"),
}


def render_6x1_sheet(key: str) -> Image.Image:
    """Render a 2x-supersampled 6x1 (1344x224) RGBA PIL Image for a canon PyCairo enemy."""
    builder = CAIRO_ENEMY_BUILDERS[key]
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, SCW * COLS, SCH)
    ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)

    for frame in range(COLS):
        ctx.save()
        ctx.rectangle(frame * SCW, 0, SCW, SCH)
        ctx.clip()
        ctx.translate(frame * SCW, 0)
        ctx.scale(SCW / 512.0, SCH / 512.0)
        builder(ctx, frame)
        ctx.restore()

    # Convert Cairo premultiplied BGRA -> straight RGBA PIL Image
    buf = np.frombuffer(surf.get_data(), dtype=np.uint8).reshape((SCH, SCW * COLS, 4)).copy()
    # BGRA -> RGBA
    rgba = np.empty_like(buf)
    rgba[..., 0] = buf[..., 2]
    rgba[..., 1] = buf[..., 1]
    rgba[..., 2] = buf[..., 0]
    rgba[..., 3] = buf[..., 3]

    # Un-premultiply RGB by alpha where alpha > 0
    a = rgba[..., 3].astype(np.float32)
    mask = a > 0
    inv_a = np.where(mask, 255.0 / np.maximum(a, 1.0), 0.0)
    for c in range(3):
        rgba[..., c] = np.clip(np.round(rgba[..., c].astype(np.float32) * inv_a), 0, 255).astype(np.uint8)

    hi_res = Image.fromarray(rgba, mode="RGBA")
    return hi_res.resize((CELL_W * COLS, CELL_H), Image.Resampling.LANCZOS)


render_4x1_sheet = render_6x1_sheet
