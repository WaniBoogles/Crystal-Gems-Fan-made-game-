#!/usr/bin/env python3
"""
Crystal Gems! — 2D Sprite Sheet Processor & Base64 Bundler.

Converts raw 4x2 chroma-green sprite sheets in assets/sprites/raw_<hero>.png into:
  1. Clean transparent, foot-aligned HD WebP sheets (assets/sprites/<id>.webp)
     with uniform 384x272 cells (4 cols x 2 rows):
       - Base action sheets (raw_<id>.png):
         Row 0: [0] Idle, [1] Run A, [2] Run B, [3] Jump
         Row 1: [4] Attack 1, [5] Attack 2, [6] Skill, [7] Guard
       - Dedicated run+idle sheets (raw_<id>_run.png):
         Frames 0..5 = 6-frame run cycle, Frames 6..7 = 2-frame idle breathing/blink
       - Dedicated motion sheets (raw_<id>_motion.png):
         Routed to window.SPRITE_MOTION_SHEETS[id]
  2. Inline base64 registries at src/sprites-data.js (auto-inlined by tools/build.py):
       - window.SPRITE_SHEETS
       - window.SPRITE_RUN_SHEETS
       - window.SPRITE_MOTION_SHEETS

Usage:
    python3 tools/make_spritesheets.py
"""
from __future__ import annotations

import base64
import json
import math
import shutil
from collections import deque
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageStat
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SPRITES_DIR = ROOT / "assets" / "sprites"
ANIMATIONS_DIR = ROOT / "assets" / "animations"
OUT_JS = ROOT / "src" / "sprites-data.js"

COLS = 4
ROWS = 2
CELL_W = 384
CELL_H = 272
FOOT_Y = 262
TARGET_H = 220
RUN_FRAMES = 8
WEBP_QUALITY = 82
WEBP_METHOD = 5

# Character-specific cel energy palettes: (primary_rgb, secondary_rgb, accent_rgb)
CHAR_SKILL_PALETTES: dict[str, tuple[tuple[int, int, int], tuple[int, int, int], tuple[int, int, int]]] = {
    "steven": ((255, 102, 174), (255, 178, 222), (255, 232, 132)),
    "garnet": ((236, 52, 104), (255, 118, 198), (255, 212, 118)),
    "amethyst": ((184, 92, 255), (228, 168, 255), (255, 236, 255)),
    "pearl": ((84, 220, 255), (218, 248, 255), (255, 218, 176)),
    "bismuth": ((255, 128, 44), (255, 86, 176), (255, 228, 112)),
    "peridot": ((124, 242, 72), (56, 216, 148), (255, 242, 128)),
    "lapis": ((42, 158, 255), (132, 232, 255), (222, 252, 255)),
    "rose": ((255, 134, 194), (255, 206, 234), (255, 238, 162)),
    "connie": ((255, 108, 176), (112, 208, 255), (255, 246, 198)),
    "jasper": ((255, 112, 42), (228, 48, 42), (255, 214, 94)),
    "stevonnie": ((255, 112, 174), (255, 174, 92), (255, 244, 200)),
    "opal": ((118, 234, 248), (214, 158, 255), (255, 242, 184)),
}

CRYSTAL_GEMS = (
    "steven",
    "garnet",
    "amethyst",
    "pearl",
    "bismuth",
    "peridot",
    "lapis",
    "rose",
    "connie",
    "jasper",
)
FUSIONS = (
    "stevonnie",
    "opal",
    "smoky",
    "rainbow2",
    "sunstone",
    "sugilite",
    "sardonyx",
    "malachite",
    "rainbowClassic",
)
ALL_CHARACTERS = CRYSTAL_GEMS + FUSIONS
PROCEDURAL_FUSIONS = frozenset(
    {
        "smoky",
        "rainbow2",
        "sunstone",
        "sugilite",
        "sardonyx",
        "malachite",
        "rainbowClassic",
    }
)
ANIMATION_FOLDERS = (
    "idle",
    "run",
    "jump",
    "frontflip",
    "attack",
    "k_special",
    "l_skill",
    "ultimate",
    "overdrive",
    "guard",
)


def is_chroma_green(r: int, g: int, b: int) -> bool:
    """Detect bright chroma-key green background pixels."""
    return g > 110 and (g - max(r, b)) > 38


def _is_magenta_border(rgba: Image.Image) -> bool:
    """Return True when the sheet's outer border is bright #FF00FF chroma-key magenta."""
    arr = np.asarray(rgba)
    border = np.concatenate(
        [arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]],
        axis=0,
    )
    opaque = border[border[:, 3] > 0]
    if opaque.shape[0] == 0:
        return False
    med_r, med_g, med_b = np.median(opaque[:, :3], axis=0)
    return bool(med_r > 190 and med_g < 80 and med_b > 190)


def _strip_magenta_chroma_bg(rgba: Image.Image) -> Image.Image:
    """Global + pocket-aware #FF00FF magenta chroma-key removal with 1px edge despill."""
    arr = np.array(rgba, copy=True)
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)
    a = arr[:, :, 3]

    # Seed globally on all bright magenta cores (catches exterior + enclosed limb/hair pockets)
    bg_core = (a == 0) | ((r > 190) & (b > 190) & (g < 80))
    is_magenta = (r > 175) & (b > 170) & (g < 115) & ((r - g) > 85) & ((b - g) > 80)

    mask = bg_core.copy()
    mask[0, :] |= is_magenta[0, :]
    mask[-1, :] |= is_magenta[-1, :]
    mask[:, 0] |= is_magenta[:, 0]
    mask[:, -1] |= is_magenta[:, -1]

    # Expand from core + borders into adjacent near-magenta JPEG/anti-aliased fringe pixels
    while True:
        dilated = np.asarray(
            Image.fromarray((mask.astype(np.uint8) * 255), mode="L").filter(ImageFilter.MaxFilter(3))
        ) > 0
        nxt = mask | (dilated & is_magenta)
        if np.array_equal(nxt, mask):
            break
        mask = nxt

    arr[mask] = (0, 0, 0, 0)

    # 1px magenta edge despill on pixels directly bordering transparency
    alpha0 = arr[:, :, 3] == 0
    edge = (~alpha0) & (
        np.asarray(
            Image.fromarray((alpha0.astype(np.uint8) * 255), mode="L").filter(ImageFilter.MaxFilter(3))
        ) > 0
    )
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)
    fringe = edge & (r > g + 45) & (b > g + 45)

    strong_fringe = fringe & (r > 150) & (b > 145) & (g < 80)
    arr[strong_fringe] = (0, 0, 0, 0)

    soft_fringe = fringe & (~strong_fringe)
    cap = np.clip(g + 22, 0, 255).astype(np.uint8)
    arr[soft_fringe, 0] = np.minimum(arr[soft_fringe, 0], cap[soft_fringe])
    arr[soft_fringe, 2] = np.minimum(arr[soft_fringe, 2], cap[soft_fringe])
    arr[soft_fringe, 3] = np.minimum(arr[soft_fringe, 3], 185)

    return Image.fromarray(arr, "RGBA")


def strip_chroma_bg(img: Image.Image) -> Image.Image:
    """Border flood-fill chroma-key removal + subtle edge green/magenta despill."""
    rgba = img.convert("RGBA")
    if _is_magenta_border(rgba):
        return _strip_magenta_chroma_bg(rgba)
    w, h = rgba.size
    px = rgba.load()
    visited = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()

    def enqueue_if_green(x: int, y: int) -> None:
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = px[x, y]
        if a == 0 or is_chroma_green(r, g, b):
            visited[idx] = 1
            q.append((x, y))

    # Seed from all 4 outer borders + inner grid-seam lines (catches enclosed spaces between legs)
    for x in range(w):
        enqueue_if_green(x, 0)
        enqueue_if_green(x, h - 1)
    for y in range(h):
        enqueue_if_green(0, y)
        enqueue_if_green(w - 1, y)

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (0, 0, 0, 0)
        if cx > 0:
            enqueue_if_green(cx - 1, cy)
        if cx + 1 < w:
            enqueue_if_green(cx + 1, cy)
        if cy > 0:
            enqueue_if_green(cx, cy - 1)
        if cy + 1 < h:
            enqueue_if_green(cx, cy + 1)

    # Also remove bright pure-green pockets inside arm/leg loops (very strict threshold so Peridot stays solid)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 0 and g > 205 and r < 70 and b < 70:
                px[x, y] = (0, 0, 0, 0)

    # Edge despill: clamp green channel on 1-2px fringe pixels bordering transparency
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if (
                px[x - 1, y][3] == 0
                or px[x + 1, y][3] == 0
                or px[x, y - 1][3] == 0
                or px[x, y + 1][3] == 0
            ):
                if g > max(r, b) + 18:
                    new_g = min(g, max(r, b) + 8)
                    new_a = 0 if (g - max(r, b)) > 55 else min(a, 185)
                    px[x, y] = (r, new_g, b, new_a)

    return rgba


def split_row_into_sprites(row_img: Image.Image, expected_cols: int = COLS) -> list[Image.Image | None]:
    """Split a single row into `expected_cols` clean sprites using vertical valley / component grouping.
    Prevents long weapons (like Pearl's spear or Amethyst's whip) from being clipped across uniform w/4 cuts!
    """
    rw, rh = row_img.size
    alpha = row_img.getchannel("A")
    apx = alpha.load()

    # Compute column density (how many opaque pixels in each x column)
    col_counts = [0] * rw
    for x in range(rw):
        c = 0
        for y in range(rh):
            if apx[x, y] > 20:
                c += 1
        col_counts[x] = c

    # Find contiguous non-empty horizontal spans (merged across tiny 1-3px gaps)
    spans: list[tuple[int, int]] = []
    in_span = False
    start = 0
    gap = 0
    for x in range(rw):
        if col_counts[x] > 0:
            if not in_span:
                start = x
                in_span = True
            gap = 0
        elif in_span:
            gap += 1
            if gap > 6:
                spans.append((start, x - gap + 1))
                in_span = False
    if in_span:
        spans.append((start, rw))

    # Filter tiny noise speckles (< 12px wide)
    spans = [(a, b) for (a, b) in spans if (b - a) >= 12]

    # If detached weapon tips / sparkles produced extra spans, merge the closest adjacent pair
    # until exactly `expected_cols` sprite spans remain.
    while len(spans) > expected_cols:
        best_i = 0
        best_gap = spans[1][0] - spans[0][1]
        for i in range(1, len(spans) - 1):
            g = spans[i + 1][0] - spans[i][1]
            if g < best_gap:
                best_gap = g
                best_i = i
        spans[best_i] = (spans[best_i][0], spans[best_i + 1][1])
        spans.pop(best_i + 1)

    # If we found exactly `expected_cols` clean spans, use them directly!
    if len(spans) == expected_cols:
        out: list[Image.Image | None] = []
        for x0, x1 in spans:
            cell = row_img.crop((x0, 0, x1, rh))
            bb = cell.getbbox()
            out.append(cell.crop(bb) if bb else None)
        return out

    # Otherwise find the 3 lowest-density valleys near the expected 1/4, 2/4, 3/4 boundaries
    cuts = [0]
    for k in range(1, expected_cols):
        ideal = int(round(k * rw / expected_cols))
        win_lo = max(cuts[-1] + 20, ideal - rw // 6)
        win_hi = min(rw - 20, ideal + rw // 6)
        best_x = ideal
        best_val = col_counts[ideal]
        for x in range(win_lo, win_hi + 1):
            if col_counts[x] < best_val:
                best_val = col_counts[x]
                best_x = x
        cuts.append(best_x)
    cuts.append(rw)

    out = []
    for k in range(expected_cols):
        cell = row_img.crop((cuts[k], 0, cuts[k + 1], rh))
        bb = cell.getbbox()
        out.append(cell.crop(bb) if bb else None)
    return out


def grade_cel_colors(img: Image.Image) -> Image.Image:
    """Cartoon Network Flat-Cel Vector Filter on RGB channels while preserving Alpha 100% untouched.

    Step A: Edge-preserving denoise (MedianFilter(3) blended 55% with original RGB) to erase AI airbrush grain.
    Step B: Flat cartoon cel quantization (adaptive 32-color MEDIANCUT palette, no dither, blended 70%).
    Step C: Rich saturation (1.18) & crisp contrast (1.12) with subtle highlight richness LUT.
    """
    rgba = img.convert("RGBA")
    alpha = rgba.getchannel("A")
    rgb = rgba.convert("RGB")

    # Compute opaque-pixel mean RGB so filtering, quantization, and contrast scale around the sprite's
    # true midtone rather than being pulled dark by the transparent background.
    stat = ImageStat.Stat(rgb, mask=alpha)
    mean_rgb = tuple(int(round(v)) for v in stat.mean) if stat.count[0] > 0 else (128, 128, 128)
    neutral_bg = Image.new("RGB", rgba.size, mean_rgb)
    rgb = Image.composite(rgb, neutral_bg, alpha)

    # Step A: Denoise painterly AI grain while keeping eyes/mouths razor-sharp
    denoised = rgb.filter(ImageFilter.MedianFilter(3))
    rgb = Image.blend(rgb, denoised, 0.55)

    # Step B: Flat cartoon cel quantization (adaptive 32-color palette, no dithering)
    quantized = rgb.quantize(
        colors=32,
        method=Image.Quantize.MEDIANCUT,
        dither=Image.Dither.NONE,
    ).convert("RGB")
    rgb = Image.blend(rgb, quantized, 0.70)

    # Step C: Rich saturation + crisp contrast
    rgb = ImageEnhance.Color(rgb).enhance(1.18)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.12)

    # Subtle cel warmth & pale-midtone richness LUT (deepens washed-out highlights slightly)
    r_lut = [min(255, int(round(((i / 255.0) ** 1.015) * 255))) for i in range(256)]
    g_lut = [min(255, int(round(((i / 255.0) ** 1.03) * 255))) for i in range(256)]
    b_lut = [min(255, int(round(((i / 255.0) ** 1.045) * 255))) for i in range(256)]
    r_ch, g_ch, b_ch = rgb.split()
    r_ch = r_ch.point(r_lut)
    g_ch = g_ch.point(g_lut)
    b_ch = b_ch.point(b_lut)
    rgb = Image.merge("RGB", (r_ch, g_ch, b_ch))

    # Zero out RGB in fully transparent pixels so WebP compression stays clean
    black = Image.new("RGB", rgba.size, (0, 0, 0))
    rgb = Image.composite(rgb, black, alpha)
    r_out, g_out, b_out = rgb.split()
    return Image.merge("RGBA", (r_out, g_out, b_out, alpha))


def add_cel_ink_outline(sheet: Image.Image) -> Image.Image:
    """Add a bold, uniform 2.0px #0f172a (rgba(15, 23, 42, 235)) cartoon vector exterior outline."""
    rgba = sheet.convert("RGBA")
    alpha = rgba.getchannel("A")

    # Suppress tiny <11% dust specks from seeding blobs while boosting anti-aliased edges for crisp ink
    seed = alpha.point(lambda a: 0 if a < 28 else min(255, int(a * 1.25)))

    # Smooth circular 2.0px dilation via directional offsets (uniform vector weight, no square corners)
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

    # Exterior border mask: dilated silhouette backed behind the sprite at rgba(15, 23, 42, 235).
    # Subtracting solid interior (a >= 250) keeps full ink backing under anti-aliased edges to prevent halos.
    interior = alpha.point(lambda a: 255 if a >= 250 else 0)
    outline_mask = ImageChops.subtract(dilated, interior)
    ink_alpha = outline_mask.point(lambda v: (v * 235) // 255)

    ink_layer = Image.new("RGBA", rgba.size, (15, 23, 42, 0))
    ink_layer.putalpha(ink_alpha)
    return Image.alpha_composite(ink_layer, rgba)


def process_sheet(raw_path: Path, out_webp: Path) -> tuple[Image.Image, int]:
    raw = Image.open(raw_path)
    clean = grade_cel_colors(strip_chroma_bg(raw))
    w, h = clean.size

    # Find horizontal split between Row 0 and Row 1 using lowest-density horizontal valley near h/2
    alpha = clean.getchannel("A")
    apx = alpha.load()
    mid = h // 2
    best_y = mid
    best_cnt = w + 1
    for y in range(max(10, mid - h // 8), min(h - 10, mid + h // 8)):
        cnt = sum(1 for x in range(0, w, 2) if apx[x, y] > 20)
        if cnt < best_cnt:
            best_cnt = cnt
            best_y = y

    row_crops = [
        split_row_into_sprites(clean.crop((0, 0, w, best_y)), COLS),
        split_row_into_sprites(clean.crop((0, best_y, w, h)), COLS),
    ]
    crops: list[Image.Image | None] = row_crops[0] + row_crops[1]

    # Use Row 0 (Idle/Run/Jump) max height as reference so every pose keeps identical head/body proportions!
    max_src_h = max((c.height for c in row_crops[0] if c is not None), default=1)
    base_scale = TARGET_H / max(1, max_src_h)

    sheet = Image.new("RGBA", (COLS * CELL_W, ROWS * CELL_H), (0, 0, 0, 0))
    for idx, trimmed in enumerate(crops):
        if trimmed is None:
            continue
        col = idx % COLS
        row = idx // COLS
        scale = min(base_scale, (CELL_W - 8) / max(1, trimmed.width), (FOOT_Y - 4) / max(1, trimmed.height))
        nw = max(1, int(round(trimmed.width * scale)))
        nh = max(1, int(round(trimmed.height * scale)))
        resized = trimmed.resize((nw, nh), Image.Resampling.LANCZOS)

        # Anchor horizontally on the lower-body median X (y = 55%..95%) so forward-reaching weapons
        # extend cleanly ahead instead of shifting the character's torso/head backward!
        ralpha = resized.getchannel("A")
        rapx = ralpha.load()
        y_lo = int(nh * 0.55)
        y_hi = max(y_lo + 1, int(nh * 0.95))
        xs_sum = 0
        xs_cnt = 0
        for ry in range(y_lo, y_hi):
            for rx in range(nw):
                if rapx[rx, ry] > 28:
                    xs_sum += rx
                    xs_cnt += 1
        spine_x = (xs_sum / xs_cnt) if xs_cnt > 0 else (nw * 0.5)
        # Keep sprite inside its cell bounds while preferring spine_x at CELL_W * 0.46
        desired_left = int(round(CELL_W * 0.46 - spine_x))
        clamped_left = max(4, min(CELL_W - nw - 4, desired_left))

        dx = col * CELL_W + clamped_left
        dy = row * CELL_H + max(2, FOOT_Y - nh)
        sheet.paste(resized, (dx, dy), resized)

    sheet = add_cel_ink_outline(sheet)
    out_webp.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_webp, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
    return sheet, out_webp.stat().st_size


def extract_cell(sheet: Image.Image, idx: int) -> Image.Image:
    """Extract a single 384x272 cell (0..7) from a 4x2 sprite sheet."""
    col = idx % COLS
    row = idx // COLS
    return sheet.crop((col * CELL_W, row * CELL_H, (col + 1) * CELL_W, (row + 1) * CELL_H))


def _measure_cell_metrics(cell: Image.Image) -> tuple[float, int, int]:
    """Return (spine_x, top_y, bottom_y) for an opaque sprite inside a 384x272 cell."""
    bb = cell.getbbox()
    if not bb:
        return CELL_W * 0.46, FOOT_Y - TARGET_H, FOOT_Y
    x0, y0, x1, y1 = bb
    alpha = cell.getchannel("A")
    apx = alpha.load()
    h = max(1, y1 - y0)
    y_lo = y0 + int(h * 0.55)
    y_hi = max(y_lo + 1, y0 + int(h * 0.95))
    xs_sum = 0
    xs_cnt = 0
    for y in range(y_lo, min(CELL_H, y_hi)):
        for x in range(x0, x1):
            if apx[x, y] > 28:
                xs_sum += x
                xs_cnt += 1
    spine_x = (xs_sum / xs_cnt) if xs_cnt > 0 else (x0 + x1) * 0.5
    return spine_x, y0, y1


def _articulated_3zone_transform_cell(
    cell: Image.Image,
    *,
    leg_scale_x: float = 1.0,
    torso_scale_x: float = 1.0,
    head_scale_x: float = 1.0,
    leg_scale_y: float = 1.0,
    torso_sy: float = 1.0,
    head_sy: float = 1.0,
    leg_shear: float = 0.0,
    torso_shear: float = 0.0,
    head_shear: float = 0.0,
    head_dx: float = 0.0,
    lift_y: float = 0.0,
    dx: float = 0.0,
) -> Image.Image:
    """Apply a watertight 3-zone articulated BICUBIC mesh warp anchored at FOOT_Y.

    Zones (strictly C0-continuous across seams — zero cracks or ghosting):
      - Zone 3 (Legs & Feet):      waist_y .. CELL_H (stride-scissor stretch/compress + lift arc)
      - Zone 2 (Mid-Torso & Arms): shoulder_y .. waist_y (counter-swing shear & sprint lean)
      - Zone 1 (Head/Hair/Weapon): 0 .. shoulder_y (trailing hair/skirt/sword whip & secondary motion)
    """
    spine_x, top_y, bottom_y = _measure_cell_metrics(cell)
    sprite_h = max(40, bottom_y - top_y)
    anchor_y = float(FOOT_Y)

    # Fit horizontal scale & dx so wide weapons (sword/spear/blade) never clip past [6, CELL_W - 6]
    bb = cell.getbbox()
    if bb is not None:
        left_span = max(1.0, spine_x - float(bb[0]))
        right_span = max(1.0, float(bb[2]) - spine_x)
        max_sx = max(leg_scale_x, torso_scale_x, head_scale_x)
        shear_margin = abs(leg_shear) * 32.0 + abs(torso_shear) * 28.0 + abs(head_shear) * 20.0 + abs(head_dx)
        avail_w = float(CELL_W - 14) - shear_margin
        needed_w = (left_span + right_span) * max_sx
        if needed_w > avail_w and avail_w > 40.0:
            w_fit = avail_w / max(1.0, needed_w)
            leg_scale_x *= w_fit
            torso_scale_x *= w_fit
            head_scale_x *= w_fit
            max_sx *= w_fit
        proj_left = spine_x + dx - left_span * max_sx - shear_margin * 0.5
        proj_right = spine_x + dx + right_span * max_sx + shear_margin * 0.5
        if proj_right > float(CELL_W - 6):
            dx -= proj_right - float(CELL_W - 6)
        if proj_left < 6.0:
            dx += 6.0 - proj_left

    # Cap upward lift (and gently fit vertical scale if needed) so tall sprites never clip top or bottom of 384x272 cell.
    avg_sy = leg_scale_y * (0.44 + 0.24 * torso_sy + 0.32 * torso_sy * head_sy)
    avail_h = float(FOOT_Y - 6)
    needed_h = (anchor_y - top_y) * avg_sy
    if needed_h > avail_h:
        fit = avail_h / max(1.0, needed_h)
        leg_scale_y *= fit
        avg_sy *= fit
    projected_top = anchor_y + lift_y - (anchor_y - top_y) * avg_sy
    if projected_top < 4.0:
        lift_y += 4.0 - projected_top
    if anchor_y + lift_y > float(CELL_H - 4):
        lift_y = float(CELL_H - 4) - anchor_y

    base_y = anchor_y + lift_y
    waist_y = int(round(base_y - sprite_h * 0.43 * leg_scale_y))
    waist_y = max(48, min(CELL_H - 28, waist_y))

    shoulder_y = int(round(waist_y - sprite_h * 0.24 * leg_scale_y * torso_sy))
    shoulder_y = max(20, min(waist_y - 16, shoulder_y))

    # Source Y coordinates at each horizontal seam (continuous across zones)
    sy_bottom = anchor_y + (float(CELL_H) - base_y) / leg_scale_y
    sy_waist = anchor_y + (float(waist_y) - base_y) / leg_scale_y
    sy_shoulder = sy_waist + (float(shoulder_y) - float(waist_y)) / (leg_scale_y * torso_sy)
    sy_top = sy_shoulder + (0.0 - float(shoulder_y)) / (leg_scale_y * torso_sy * head_sy)

    # Cumulative horizontal shear offsets at each seam (positive shear leans upper body rightward)
    sh_bottom = leg_shear * (float(CELL_H) - base_y)
    sh_waist = leg_shear * (float(waist_y) - base_y)
    sh_shoulder = sh_waist + torso_shear * (float(shoulder_y) - float(waist_y))
    sh_top = sh_shoulder + head_shear * (0.0 - float(shoulder_y)) - head_dx

    # Horizontal scale at each seam (smooth trapezoidal taper between feet, hips, shoulders, head)
    waist_sx = 0.5 * (leg_scale_x + torso_scale_x)

    def map_edge(x: float, sx_scale: float, sh_off: float, sy: float) -> tuple[float, float]:
        sx = spine_x + (x - spine_x - dx) / sx_scale + sh_off
        return (sx, sy)

    # Shared seam vertices guarantee 100% watertight C0 continuity across all 3 zones
    top_l = map_edge(0.0, head_scale_x, sh_top, sy_top)
    top_r = map_edge(float(CELL_W), head_scale_x, sh_top, sy_top)

    sh_l = map_edge(0.0, torso_scale_x, sh_shoulder, sy_shoulder)
    sh_r = map_edge(float(CELL_W), torso_scale_x, sh_shoulder, sy_shoulder)

    wa_l = map_edge(0.0, waist_sx, sh_waist, sy_waist)
    wa_r = map_edge(float(CELL_W), waist_sx, sh_waist, sy_waist)

    bot_l = map_edge(0.0, leg_scale_x, sh_bottom, sy_bottom)
    bot_r = map_edge(float(CELL_W), leg_scale_x, sh_bottom, sy_bottom)

    # Pillow MESH quad corner order: (NW, SW, SE, NE)
    mesh = [
        ((0, 0, CELL_W, shoulder_y), (*top_l, *sh_l, *sh_r, *top_r)),
        ((0, shoulder_y, CELL_W, waist_y), (*sh_l, *wa_l, *wa_r, *sh_r)),
        ((0, waist_y, CELL_W, CELL_H), (*wa_l, *bot_l, *bot_r, *wa_r)),
    ]
    return cell.transform(
        (CELL_W, CELL_H),
        Image.Transform.MESH,
        mesh,
        resample=Image.Resampling.BICUBIC,
    )


def _articulated_transform_cell(
    cell: Image.Image,
    *,
    scale_x: float = 1.0,
    scale_y: float = 1.0,
    torso_sy: float = 1.0,
    leg_shear: float = 0.0,
    torso_shear: float = 0.0,
    lift_y: float = 0.0,
    dx: float = 0.0,
) -> Image.Image:
    """Compatibility wrapper over the 3-zone articulated warp."""
    return _articulated_3zone_transform_cell(
        cell,
        leg_scale_x=scale_x,
        torso_scale_x=scale_x,
        head_scale_x=scale_x,
        leg_scale_y=scale_y,
        torso_sy=torso_sy,
        head_sy=1.0,
        leg_shear=leg_shear,
        torso_shear=torso_shear,
        head_shear=torso_shear,
        lift_y=lift_y,
        dx=dx,
    )


def expand_handdrawn_run_to_8frames(run_sheet: Image.Image) -> Image.Image:
    """Upgrade a hand-drawn 6-frame run + 2-frame idle sheet into a dedicated 8-frame sequential run loop.

    Preserves all 6 hand-drawn run frames (0..5) untouched and inserts 2 zero-ghosting articulated
    passing/drive intermediate frames so all 8 cells (0..7) form an ultra-fluid 8-frame run cycle:
      [0] Hand-drawn Contact A (src 0)
      [1] Hand-drawn Down/Passing A (src 1)
      [2] Synthesized Mid-Drive A (articulated transition from src 1 -> src 2)
      [3] Hand-drawn Push-Off A (src 2)
      [4] Hand-drawn Contact B (src 3)
      [5] Hand-drawn Down/Passing B (src 4)
      [6] Synthesized Mid-Drive B (articulated transition from src 4 -> src 5)
      [7] Hand-drawn Push-Off B (src 5)
    """
    src = [extract_cell(run_sheet, i) for i in range(6)]
    mid_a = _articulated_3zone_transform_cell(
        src[1],
        leg_scale_x=1.045,
        torso_scale_x=0.99,
        head_scale_x=1.00,
        leg_scale_y=1.032,
        torso_sy=1.015,
        head_sy=1.00,
        leg_shear=0.055,
        torso_shear=0.068,
        head_shear=-0.032,
        head_dx=-1.5,
        lift_y=-5.0,
        dx=2.5,
    )
    mid_b = _articulated_3zone_transform_cell(
        src[4],
        leg_scale_x=1.045,
        torso_scale_x=0.99,
        head_scale_x=1.00,
        leg_scale_y=1.032,
        torso_sy=1.015,
        head_sy=1.00,
        leg_shear=0.055,
        torso_shear=0.068,
        head_shear=-0.032,
        head_dx=-1.5,
        lift_y=-5.0,
        dx=2.5,
    )
    ordered = [src[0], src[1], mid_a, src[2], src[3], src[4], mid_b, src[5]]
    out = Image.new("RGBA", (COLS * CELL_W, ROWS * CELL_H), (0, 0, 0, 0))
    for idx, frame in enumerate(ordered):
        col = idx % COLS
        row = idx // COLS
        out.paste(frame, (col * CELL_W, row * CELL_H), frame)
    return out


def synthesize_8frame_run_sheet(base_sheet: Image.Image) -> Image.Image:
    """Synthesize a deep 3-zone articulated 8-frame sequential run sheet (cells 0..7) from a base sheet.

    Alternates Run A (phases 0..3) and Run B (phases 4..7) across 8 distinct stride phases:
      0/8 Contact A      -> wide leg-scissor strike, grounded, trailing hair whip
      1/8 Down/Squash A  -> deep weight-absorb compression, knees driving forward
      2/8 Passing A      -> narrow scissor crossover, rising knee drive, upright counter-lean
      3/8 Push-Off A     -> airborne stride arc, aggressive sprint lean, trailing hair/weapon whip
      4/8 Contact B      -> opposite wide leg-scissor strike, grounded
      5/8 Down/Squash B  -> opposite deep weight-absorb compression
      6/8 Passing B      -> opposite narrow scissor crossover, rising knee drive
      7/8 Push-Off B     -> opposite airborne stride arc, full forward extension
    """
    idle_cell = extract_cell(base_sheet, 0)
    run_a = extract_cell(base_sheet, 1)
    run_b = extract_cell(base_sheet, 2)
    jump_cell = extract_cell(base_sheet, 3)

    if run_a.getbbox() is None:
        run_a = jump_cell if jump_cell.getbbox() is not None else idle_cell
    if run_b.getbbox() is None:
        run_b = run_a

    phase_specs = (
        # (source_cell, params)
        # 0/8: Contact A (Heel Strike — wide leg scissor, grounded, forward torso drive, hair trailing)
        (
            run_a,
            dict(
                leg_scale_x=1.14,
                torso_scale_x=1.02,
                head_scale_x=1.01,
                leg_scale_y=0.95,
                torso_sy=0.98,
                head_sy=1.00,
                leg_shear=-0.095,
                torso_shear=0.078,
                head_shear=-0.075,
                head_dx=-3.0,
                lift_y=0.0,
                dx=-4.5,
            ),
        ),
        # 1/8: Down / Squash A (Weight Absorb — deep crouch compression, knees driving forward)
        (
            run_a,
            dict(
                leg_scale_x=1.08,
                torso_scale_x=1.07,
                head_scale_x=1.03,
                leg_scale_y=0.86,
                torso_sy=0.93,
                head_sy=0.97,
                leg_shear=0.082,
                torso_shear=0.145,
                head_shear=-0.032,
                head_dx=-0.5,
                lift_y=2.0,
                dx=-1.5,
            ),
        ),
        # 2/8: Drive / Passing A (Explosive Push-Off — narrow scissor crossover, rising knee drive)
        (
            run_a,
            dict(
                leg_scale_x=0.84,
                torso_scale_x=0.95,
                head_scale_x=0.98,
                leg_scale_y=1.08,
                torso_sy=1.04,
                head_sy=1.02,
                leg_shear=-0.045,
                torso_shear=0.042,
                head_shear=0.068,
                head_dx=2.5,
                lift_y=-9.0,
                dx=2.0,
            ),
        ),
        # 3/8: Airborne Float A (Peak Flight — full stride extension, sprint lean, trailing hair/weapon whip)
        (
            run_a,
            dict(
                leg_scale_x=1.18,
                torso_scale_x=0.96,
                head_scale_x=1.02,
                leg_scale_y=1.08,
                torso_sy=1.03,
                head_sy=1.01,
                leg_shear=0.160,
                torso_shear=0.190,
                head_shear=-0.115,
                head_dx=-4.5,
                lift_y=-16.0,
                dx=6.5,
            ),
        ),
        # 4/8: Contact B (Opposite Heel Strike — wide leg scissor, grounded, forward torso drive)
        (
            run_b,
            dict(
                leg_scale_x=1.15,
                torso_scale_x=1.03,
                head_scale_x=1.01,
                leg_scale_y=0.94,
                torso_sy=0.98,
                head_sy=1.00,
                leg_shear=-0.102,
                torso_shear=0.086,
                head_shear=-0.082,
                head_dx=-3.2,
                lift_y=0.0,
                dx=-4.5,
            ),
        ),
        # 5/8: Down / Squash B (Opposite Weight Absorb — deep crouch compression)
        (
            run_b,
            dict(
                leg_scale_x=1.09,
                torso_scale_x=1.07,
                head_scale_x=1.03,
                leg_scale_y=0.855,
                torso_sy=0.93,
                head_sy=0.97,
                leg_shear=0.088,
                torso_shear=0.150,
                head_shear=-0.036,
                head_dx=-0.5,
                lift_y=2.0,
                dx=-1.5,
            ),
        ),
        # 6/8: Drive / Passing B (Opposite Explosive Push-Off — narrow scissor crossover, rising arc)
        (
            run_b,
            dict(
                leg_scale_x=0.84,
                torso_scale_x=0.95,
                head_scale_x=0.98,
                leg_scale_y=1.085,
                torso_sy=1.045,
                head_sy=1.02,
                leg_shear=-0.048,
                torso_shear=0.045,
                head_shear=0.072,
                head_dx=2.5,
                lift_y=-9.5,
                dx=2.0,
            ),
        ),
        # 7/8: Airborne Float B (Opposite Peak Flight — full stride extension, trailing hair/weapon whip)
        (
            run_b,
            dict(
                leg_scale_x=1.18,
                torso_scale_x=0.96,
                head_scale_x=1.02,
                leg_scale_y=1.085,
                torso_sy=1.03,
                head_sy=1.01,
                leg_shear=0.165,
                torso_shear=0.195,
                head_shear=-0.120,
                head_dx=-4.5,
                lift_y=-16.5,
                dx=6.5,
            ),
        ),
    )

    run_sheet = Image.new("RGBA", (COLS * CELL_W, ROWS * CELL_H), (0, 0, 0, 0))
    for idx, (src_cell, params) in enumerate(phase_specs):
        frame = _articulated_3zone_transform_cell(src_cell, **params)
        col = idx % COLS
        row = idx // COLS
        run_sheet.paste(frame, (col * CELL_W, row * CELL_H), frame)
    return run_sheet


def _draw_four_point_star(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    outer_r: float,
    inner_r: float,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    width: int = 2,
) -> None:
    """Draw a crisp Steven-Universe-style 4-point diamond star."""
    pts: list[tuple[float, float]] = []
    for i in range(8):
        angle = i * (math.pi / 4.0) - math.pi / 2.0
        r = outer_r if i % 2 == 0 else inner_r
        pts.append((cx + math.cos(angle) * r, cy + math.sin(angle) * r))
    draw.polygon(pts, fill=fill, outline=outline)
    if outline and width > 1:
        draw.line(pts + [pts[0]], fill=outline, width=width, joint="curve")


def _draw_starburst(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    rays: int,
    outer_r: float,
    inner_r: float,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    angle_offset: float = 0.0,
    width: int = 2,
) -> None:
    """Draw a cel-shaded multi-point cartoon energy starburst."""
    pts: list[tuple[float, float]] = []
    for i in range(rays * 2):
        angle = angle_offset + i * (math.pi / rays)
        r = outer_r if i % 2 == 0 else inner_r
        pts.append((cx + math.cos(angle) * r, cy + math.sin(angle) * r))
    draw.polygon(pts, fill=fill)
    if outline:
        draw.line(pts + [pts[0]], fill=outline, width=width)


def _make_silhouette_rim(
    sprite: Image.Image,
    color_rgb: tuple[int, int, int],
    radius: int = 7,
    alpha_strength: int = 215,
    blur_radius: float = 2.5,
) -> Image.Image:
    """Create a glowing cel-shaded silhouette aura behind a sprite (zero edge wraparound)."""
    w, h = sprite.size
    pad = radius + int(math.ceil(blur_radius * 3.0)) + 2
    alpha = sprite.getchannel("A")
    seed_core = alpha.point(lambda a: 255 if a > 40 else 0)
    seed = Image.new("L", (w + pad * 2, h + pad * 2), 0)
    seed.paste(seed_core, (pad, pad))
    dilated = seed
    steps = [
        (-radius, 0), (radius, 0), (0, -radius), (0, radius),
        (-radius, -radius), (radius, -radius), (-radius, radius), (radius, radius),
        (-radius // 2, -radius), (radius // 2, -radius),
        (-radius // 2, radius), (radius // 2, radius),
        (-radius, -radius // 2), (radius, -radius // 2),
        (-radius, radius // 2), (radius, radius // 2),
    ]
    for dx, dy in steps:
        dilated = ImageChops.lighter(dilated, ImageChops.offset(seed, dx, dy))
    if blur_radius > 0:
        dilated = dilated.filter(ImageFilter.GaussianBlur(blur_radius))
    dilated = dilated.crop((pad, pad, pad + w, pad + h))
    glow_a = dilated.point(lambda v: (v * alpha_strength) // 255)
    rim = Image.new("RGBA", sprite.size, (*color_rgb, 0))
    rim.putalpha(glow_a)
    return rim


def synthesize_skills_sheet(hero_id: str, base_sheet: Image.Image) -> Image.Image:
    """Synthesize a dedicated 1536x544 (4x2) K/L/U/V skills sheet with unmistakably distinct poses & cel FX.

    Cells (all strictly bounded inside 384x272 cells):
      [0] K Special Windup          — low sprinter back-coil (Attack 1) + horizontal speed-lines & directional sight-arrow
      [1] K Special Release         — low forward-diving lunge (Attack 2) + sleek forward arrow/spear blast cone
      [2] L Skill Windup            — deep crouched impact coil (Guard) + heavy ground shockwave compression rings
      [3] L Skill Climax            — high upward leap/slam apex (Skill) + bold sweeping crescent arc & ground shockwaves
      [4] U Surge Crouch-Charge     — wide-planted braced coil (Guard) + faceted pink-white diamond crest & rising columns
      [5] U Surge Power-Up Roar     — chest-puffed head-up roar (Skill/Jump) + vertical rising diamond light columns & crest
      [6] V Ultimate Levitation     — high upright zero-lean hover (Jump) + concentric orbital crystal rings below feet
      [7] V Ultimate Full Release   — colossal 1.14x scaled finisher (Skill) + dramatic forward-leaning character-palette beam
    """
    primary, secondary, accent = CHAR_SKILL_PALETTES.get(
        hero_id, ((255, 110, 178), (255, 185, 224), (255, 236, 138))
    )
    ink = (15, 23, 42, 220)
    pink_surge = (255, 88, 178)
    pink_bright = (255, 204, 236)
    ult_core = (255, 255, 255)

    jump_cell = extract_cell(base_sheet, 3)
    atk1_cell = extract_cell(base_sheet, 4)
    atk2_cell = extract_cell(base_sheet, 5)
    skill_cell = extract_cell(base_sheet, 6)
    guard_cell = extract_cell(base_sheet, 7)

    # Fallback safety if any source cell is empty
    idle_cell = extract_cell(base_sheet, 0)
    if atk1_cell.getbbox() is None:
        atk1_cell = idle_cell
    if atk2_cell.getbbox() is None:
        atk2_cell = atk1_cell
    if skill_cell.getbbox() is None:
        skill_cell = atk2_cell
    if guard_cell.getbbox() is None:
        guard_cell = idle_cell
    if jump_cell.getbbox() is None:
        jump_cell = skill_cell

    def sprite_center(sp: Image.Image) -> tuple[float, float]:
        bb = sp.getbbox()
        if not bb:
            return CELL_W * 0.46, CELL_H * 0.54
        return (bb[0] + bb[2]) * 0.5, (bb[1] + bb[3]) * 0.52

    def clamp_x(v: float) -> float:
        return max(6.0, min(float(CELL_W - 6), v))

    def clamp_y(v: float) -> float:
        return max(4.0, min(float(CELL_H - 4), v))

    def draw_crescent_arc(
        draw: ImageDraw.ImageDraw,
        cx: float,
        cy: float,
        r_outer: float,
        r_inner: float,
        a_start: float,
        a_end: float,
        fill: tuple[int, int, int, int],
        outline: tuple[int, int, int, int] | None = None,
        steps: int = 20,
    ) -> None:
        outer_pts: list[tuple[float, float]] = []
        inner_pts: list[tuple[float, float]] = []
        for i in range(steps + 1):
            frac = i / steps
            ang = a_start + (a_end - a_start) * frac
            taper = math.sin(frac * math.pi)
            ro = r_outer * (0.94 + 0.06 * taper)
            ri = r_outer - (r_outer - r_inner) * taper
            outer_pts.append((clamp_x(cx + math.cos(ang) * ro), clamp_y(cy + math.sin(ang) * ro)))
            inner_pts.append((clamp_x(cx + math.cos(ang) * ri), clamp_y(cy + math.sin(ang) * ri)))
        poly = outer_pts + list(reversed(inner_pts))
        draw.polygon(poly, fill=fill, outline=outline)

    cells: list[Image.Image] = []
    spin_heroes = {"amethyst", "jasper", "smoky", "sugilite"}
    leap_heroes = {"garnet", "bismuth", "sunstone", "sardonyx", "stevonnie"}

    # ── [0] K Special Windup: low back-coiled sprinter stance + horizontal speed-lines & directional arrow ──
    pose0 = _articulated_3zone_transform_cell(
        atk1_cell,
        leg_scale_x=1.08,
        torso_scale_x=0.98,
        head_scale_x=1.00,
        leg_scale_y=0.90,
        torso_sy=0.94,
        head_sy=1.00,
        leg_shear=-0.10,
        torso_shear=-0.16,
        head_shear=-0.09,
        lift_y=2.0,
        dx=-18.0,
    )
    cx0, cy0 = sprite_center(pose0)
    bg0 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d0 = ImageDraw.Draw(bg0)
    # Crisp horizontal speed-lines trailing behind coiled dasher
    for oy, ln, w_ln in ((-44, 62, 3), (-16, 84, 4), (16, 76, 4), (42, 54, 3)):
        lx0 = clamp_x(cx0 - 118.0)
        lx1 = clamp_x(lx0 + ln)
        ly = clamp_y(cy0 + oy)
        d0.line((lx0, ly, lx1, ly), fill=(*secondary, 175), width=w_ln)
    # Sleek forward directional sight-arrow ahead (NO circular starburst)
    fg0 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    df0 = ImageDraw.Draw(fg0)
    ax0 = clamp_x(cx0 + 54.0)
    ax1 = clamp_x(cx0 + 112.0)
    ay = clamp_y(cy0 - 10.0)
    df0.polygon(
        [
            (ax0, ay - 14),
            (ax1, ay),
            (ax0, ay + 14),
            (ax0 + 14, ay),
        ],
        fill=(*primary, 215),
        outline=ink,
    )
    df0.polygon(
        [
            (ax0 + 10, ay - 7),
            (ax1 - 6, ay),
            (ax0 + 10, ay + 7),
            (ax0 + 18, ay),
        ],
        fill=(*accent, 240),
    )
    cell0 = Image.alpha_composite(Image.alpha_composite(bg0, pose0), fg0)
    cells.append(cell0)

    # ── [1] K Special Release: low horizontal forward lunge + trailing ghost + spear blast cone ──
    pose1 = _articulated_3zone_transform_cell(
        atk2_cell,
        leg_scale_x=1.14,
        torso_scale_x=1.10,
        head_scale_x=1.04,
        leg_scale_y=0.90,
        torso_sy=0.98,
        head_sy=1.00,
        leg_shear=0.18,
        torso_shear=0.28,
        head_shear=0.10,
        lift_y=0.0,
        dx=22.0,
    )
    cx1, cy1 = sprite_center(pose1)
    bg1 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d1 = ImageDraw.Draw(bg1)
    cone_x0 = clamp_x(cx1 + 6.0)
    cone_x1 = float(CELL_W - 8)
    cone_y = max(56.0, min(CELL_H - 60.0, cy1 - 6.0))
    cone_mid = cone_x0 + (cone_x1 - cone_x0) * 0.54
    # Sleek forward-pointing arrow/spear blast cone (zero starburst)
    d1.polygon(
        [
            (cone_x0, cone_y - 12),
            (cone_mid, cone_y - 52),
            (cone_x1, cone_y),
            (cone_mid, cone_y + 52),
            (cone_x0, cone_y + 12),
        ],
        fill=(*primary, 185),
        outline=ink,
    )
    d1.polygon(
        [
            (cone_x0 + 8, cone_y - 7),
            (cone_mid + 6, cone_y - 30),
            (cone_x1 - 8, cone_y),
            (cone_mid + 6, cone_y + 30),
            (cone_x0 + 8, cone_y + 7),
        ],
        fill=(*secondary, 225),
    )
    d1.polygon(
        [
            (cone_x0 + 16, cone_y - 3),
            (cone_mid + 12, cone_y - 12),
            (cone_x1 - 16, cone_y),
            (cone_mid + 12, cone_y + 12),
            (cone_x0 + 16, cone_y + 3),
        ],
        fill=(*ult_core, 245),
    )
    # Directional thrust chevrons along the spear cone
    for frac, h_ch, col_c in ((0.26, 26, primary), (0.58, 38, accent)):
        chx = cone_x0 + (cone_x1 - cone_x0) * frac
        d1.line(
            [(chx - 12, cone_y - h_ch), (chx + 10, cone_y), (chx - 12, cone_y + h_ch)],
            fill=(*col_c, 235),
            width=4,
        )
    # Crisp horizontal speed-lines trailing behind hero
    for oy, ln, w_ln in ((-52, 86, 3), (-24, 114, 5), (4, 122, 5), (30, 96, 4), (54, 72, 3)):
        sx0 = clamp_x(cx1 - 134.0)
        sx1 = clamp_x(sx0 + ln)
        sy = clamp_y(cy1 + oy)
        d1.line((sx0, sy, sx1, sy), fill=(*primary, 190), width=w_ln)
        d1.line((sx0 + 10, sy, min(sx1, sx0 + ln * 0.65), sy), fill=(*ult_core, 165), width=max(1, w_ln - 2))
    # Subtle horizontal trailing silhouette ghost behind K lunge (clipped strictly inside [6, CELL_W - 6])
    ghost1 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    g1_alpha = pose1.getchannel("A").point(lambda a: (a * 88) // 255)
    g1_tint = Image.new("RGBA", (CELL_W, CELL_H), (*primary, 0))
    g1_tint.putalpha(g1_alpha)
    ghost1.paste(g1_tint.crop((22, 0, CELL_W, CELL_H)), (6, 0))
    rim1 = _make_silhouette_rim(pose1, primary, radius=5, alpha_strength=135, blur_radius=2.0)
    cell1 = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg1, ghost1), rim1), pose1)
    cells.append(cell1)

    # ── [2] L Skill Windup: deep crouched impact coil + ground compression shockwave rings ──
    pose2 = _articulated_3zone_transform_cell(
        guard_cell,
        leg_scale_x=1.16,
        torso_scale_x=1.12,
        head_scale_x=1.04,
        leg_scale_y=0.76,
        torso_sy=0.88,
        head_sy=0.95,
        leg_shear=0.02,
        torso_shear=0.08,
        head_shear=0.03,
        lift_y=4.0,
        dx=0.0,
    )
    cx2, cy2 = sprite_center(pose2)
    bg2 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(bg2)
    gy2 = float(FOOT_Y - 2)
    # Heavy ground shockwave compression rings beneath feet
    d2.ellipse(
        (clamp_x(cx2 - 128), clamp_y(gy2 - 28), clamp_x(cx2 + 128), clamp_y(gy2 + 10)),
        fill=(*primary, 85),
        outline=(*primary, 235),
        width=5,
    )
    d2.ellipse(
        (clamp_x(cx2 - 90), clamp_y(gy2 - 20), clamp_x(cx2 + 90), clamp_y(gy2 + 6)),
        fill=(*secondary, 115),
        outline=(*accent, 240),
        width=3,
    )
    # Curved downward coil tension arcs flanking crouched hero
    draw_crescent_arc(d2, cx2, cy2 + 8, 96, 80, math.pi * 0.72, math.pi * 1.18, (*secondary, 175), outline=ink)
    draw_crescent_arc(d2, cx2, cy2 + 8, 96, 80, -math.pi * 0.18, math.pi * 0.28, (*secondary, 175), outline=ink)
    rim2 = _make_silhouette_rim(pose2, primary, radius=6, alpha_strength=155, blur_radius=2.4)
    fg2 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    df2 = ImageDraw.Draw(fg2)
    df2.arc(
        (clamp_x(cx2 - 112), clamp_y(gy2 - 24), clamp_x(cx2 + 112), clamp_y(gy2 + 8)),
        start=12,
        end=168,
        fill=(*accent, 235),
        width=4,
    )
    cell2 = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg2, rim2), pose2), fg2)
    cells.append(cell2)

    # ── [3] L Skill Climax: Archetype-Tailored Non-Horizontal Pose (Spin / High Leap-Slam / Upright Dome Channel) ──
    if hero_id in spin_heroes:
        # Tucked rotational spin-dash pose + swirling double vortex rings
        base_spin = _articulated_3zone_transform_cell(
            skill_cell,
            leg_scale_x=0.94,
            torso_scale_x=0.96,
            head_scale_x=0.96,
            leg_scale_y=0.92,
            torso_sy=0.94,
            head_sy=0.96,
            lift_y=-16.0,
            dx=0.0,
        )
        sbb = base_spin.getbbox()
        if sbb:
            cropped = base_spin.crop(sbb)
            rot_sp = cropped.rotate(-24, resample=Image.Resampling.BICUBIC, expand=True)
            max_w = CELL_W - 24
            max_h = CELL_H - 20
            sc = min(1.0, max_w / max(1, rot_sp.width), max_h / max(1, rot_sp.height))
            if sc < 1.0:
                rot_sp = rot_sp.resize(
                    (max(1, int(rot_sp.width * sc)), max(1, int(rot_sp.height * sc))),
                    Image.Resampling.LANCZOS,
                )
            pose3 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
            pose3.paste(rot_sp, ((CELL_W - rot_sp.width) // 2, max(6, (CELL_H - rot_sp.height) // 2 - 8)), rot_sp)
        else:
            pose3 = base_spin
    elif hero_id in leap_heroes:
        # High parabolic airborne slam apex
        pose3 = _articulated_3zone_transform_cell(
            skill_cell,
            leg_scale_x=1.02,
            torso_scale_x=1.08,
            head_scale_x=1.03,
            leg_scale_y=1.08,
            torso_sy=1.08,
            head_sy=1.02,
            leg_shear=-0.04,
            torso_shear=-0.08,
            head_shear=-0.04,
            lift_y=-30.0,
            dx=4.0,
        )
    else:
        # Upright channeled stance (zero horizontal lunge) for Dome / Geyser / Holo-Circle heroes
        pose3 = _articulated_3zone_transform_cell(
            skill_cell,
            leg_scale_x=1.04,
            torso_scale_x=1.06,
            head_scale_x=1.03,
            leg_scale_y=1.05,
            torso_sy=1.07,
            head_sy=1.03,
            leg_shear=0.0,
            torso_shear=0.0,
            head_shear=0.0,
            lift_y=-16.0,
            dx=0.0,
        )

    cx3, cy3 = sprite_center(pose3)
    bg3 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d3 = ImageDraw.Draw(bg3)
    gy3 = float(FOOT_Y - 2)
    fg3 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    df3 = ImageDraw.Draw(fg3)
    if hero_id in spin_heroes:
        # Swirling elemental vortex rings wrapping around the spinning hero
        d3.ellipse(
            (clamp_x(cx3 - 136), clamp_y(cy3 - 64), clamp_x(cx3 + 136), clamp_y(cy3 + 64)),
            outline=(*primary, 235),
            width=8,
        )
        d3.ellipse(
            (clamp_x(cx3 - 104), clamp_y(cy3 - 46), clamp_x(cx3 + 104), clamp_y(cy3 + 46)),
            outline=(*secondary, 235),
            width=5,
        )
        draw_crescent_arc(df3, cx3, cy3, 128, 96, -math.pi * 0.20, math.pi * 0.72, (*ult_core, 225))
    elif hero_id in leap_heroes:
        # Expanding ground shockwave crack-rings + overhead slam crescent arc
        d3.ellipse(
            (clamp_x(cx3 - 138), clamp_y(gy3 - 26), clamp_x(cx3 + 138), clamp_y(gy3 + 10)),
            fill=(*primary, 85),
            outline=(*primary, 240),
            width=5,
        )
        d3.ellipse(
            (clamp_x(cx3 - 94), clamp_y(gy3 - 18), clamp_x(cx3 + 94), clamp_y(gy3 + 6)),
            fill=(*secondary, 115),
            outline=(*ult_core, 235),
            width=3,
        )
        arc_cx = clamp_x(cx3 + 10.0)
        arc_cy = clamp_y(cy3 + 4.0)
        draw_crescent_arc(d3, arc_cx, arc_cy, 126, 74, -math.pi * 0.80, math.pi * 0.34, (*primary, 205), outline=ink)
        draw_crescent_arc(df3, arc_cx + 6, arc_cy, 122, 104, -math.pi * 0.66, math.pi * 0.22, (*ult_core, 235))
    else:
        # Faceted crystal dome / hydro-geyser / holo-ring encircling upright channeling hero
        d3.ellipse(
            (clamp_x(cx3 - 122), clamp_y(cy3 - 108), clamp_x(cx3 + 122), clamp_y(cy3 + 108)),
            fill=(*primary, 72),
            outline=(*primary, 240),
            width=6,
        )
        d3.ellipse(
            (clamp_x(cx3 - 98), clamp_y(cy3 - 86), clamp_x(cx3 + 98), clamp_y(cy3 + 86)),
            outline=(*secondary, 225),
            width=3,
        )
        df3.arc(
            (clamp_x(cx3 - 116), clamp_y(cy3 - 102), clamp_x(cx3 + 116), clamp_y(cy3 + 102)),
            start=200,
            end=340,
            fill=(*ult_core, 235),
            width=4,
        )
    rim3 = _make_silhouette_rim(pose3, secondary, radius=6, alpha_strength=175, blur_radius=2.2)
    cell3 = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg3, rim3), pose3), fg3)
    cells.append(cell3)

    # ── [4] U Surge Crouch-Charge: wide planted braced coil + faceted diamond crest + gem-star glint ──
    pose4 = _articulated_3zone_transform_cell(
        guard_cell,
        leg_scale_x=1.14,
        torso_scale_x=1.08,
        head_scale_x=1.02,
        leg_scale_y=0.86,
        torso_sy=0.92,
        head_sy=0.97,
        leg_shear=-0.02,
        torso_shear=-0.06,
        head_shear=-0.04,
        lift_y=2.0,
        dx=0.0,
    )
    cx4, cy4 = sprite_center(pose4)
    bg4 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d4 = ImageDraw.Draw(bg4)
    gy4 = float(FOOT_Y - 2)
    # Rising vertical diamond light columns starting to surge upward on both flanks
    for col_dx, col_w, col_h in ((-92, 26, 170), (92, 26, 170), (-58, 16, 135), (58, 16, 135)):
        x0 = clamp_x(cx4 + col_dx - col_w * 0.5)
        x1 = clamp_x(cx4 + col_dx + col_w * 0.5)
        y0 = clamp_y(gy4 - col_h)
        d4.rectangle((x0, y0, x1, gy4), fill=(*pink_surge, 105))
        d4.rectangle((x0 + col_w * 0.30, y0 + 8, x1 - col_w * 0.30, gy4), fill=(*pink_bright, 175))
    # Faceted pink-white diamond crest behind crouched hero
    d4.polygon(
        [(cx4, clamp_y(cy4 - 92)), (clamp_x(cx4 + 62), cy4), (cx4, clamp_y(cy4 + 82)), (clamp_x(cx4 - 62), cy4)],
        fill=(*pink_surge, 110),
        outline=(*pink_bright, 235),
    )
    d4.polygon(
        [(cx4, clamp_y(cy4 - 64)), (clamp_x(cx4 + 38), cy4), (cx4, clamp_y(cy4 + 54)), (clamp_x(cx4 - 38), cy4)],
        fill=(*pink_bright, 130),
        outline=(255, 255, 255, 230),
    )
    d4.ellipse((clamp_x(cx4 - 110), clamp_y(gy4 - 20), clamp_x(cx4 + 110), clamp_y(gy4 + 8)), fill=(*pink_surge, 95), outline=(*pink_bright, 240), width=4)
    rim4_outer = _make_silhouette_rim(pose4, pink_surge, radius=10, alpha_strength=225, blur_radius=3.4)
    rim4_inner = _make_silhouette_rim(pose4, pink_bright, radius=5, alpha_strength=240, blur_radius=1.2)
    fg4 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    df4 = ImageDraw.Draw(fg4)
    _draw_four_point_star(df4, cx4, clamp_y(cy4 + 4), 22.0, 6.5, (255, 255, 255, 245), outline=(*pink_surge, 240), width=2)
    cell4 = Image.alpha_composite(
        Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg4, rim4_outer), rim4_inner), pose4),
        fg4,
    )
    cells.append(cell4)

    # ── [5] U Surge Power-Up Roar: upright chest-out transformation roar + vertical gem-light pillars + bright Gem Star Flare ──
    roar_src = skill_cell if skill_cell.getbbox() is not None else jump_cell
    pose5 = _articulated_3zone_transform_cell(
        roar_src,
        leg_scale_x=1.12,
        torso_scale_x=1.10,
        head_scale_x=1.04,
        leg_scale_y=1.00,
        torso_sy=1.10,
        head_sy=1.06,
        leg_shear=-0.02,
        torso_shear=-0.10,
        head_shear=-0.14,
        lift_y=-8.0,
        dx=0.0,
    )
    cx5, cy5 = sprite_center(pose5)
    bg5 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d5 = ImageDraw.Draw(bg5)
    gy5 = float(FOOT_Y - 2)
    # Tall vertical rising diamond light columns flanking the transforming hero (zero forward weapon cone)
    for col_dx, col_w, alpha_out in ((-106, 38, 135), (106, 38, 135), (-66, 24, 165), (66, 24, 165)):
        x0 = clamp_x(cx5 + col_dx - col_w * 0.5)
        x1 = clamp_x(cx5 + col_dx + col_w * 0.5)
        d5.rectangle((x0, 6.0, x1, gy5), fill=(*pink_surge, alpha_out))
        d5.rectangle((x0 + col_w * 0.25, 6.0, x1 - col_w * 0.25, gy5), fill=(*pink_bright, 200))
        d5.rectangle((x0 + col_w * 0.40, 6.0, x1 - col_w * 0.40, gy5), fill=(255, 255, 255, 235))
    # 2 expanding concentric transformation rings behind hero
    d5.ellipse(
        (clamp_x(cx5 - 118), clamp_y(cy5 - 110), clamp_x(cx5 + 118), clamp_y(cy5 + 110)),
        outline=(*pink_surge, 225),
        width=5,
    )
    d5.ellipse(
        (clamp_x(cx5 - 86), clamp_y(cy5 - 80), clamp_x(cx5 + 86), clamp_y(cy5 + 80)),
        outline=(255, 255, 255, 235),
        width=3,
    )
    # Faceted pink-white diamond crest behind the hero
    d5.polygon(
        [(cx5, 10.0), (clamp_x(cx5 + 92), cy5 - 4), (cx5, clamp_y(gy5 - 2)), (clamp_x(cx5 - 92), cy5 - 4)],
        fill=(*pink_surge, 145),
        outline=(255, 255, 255, 240),
    )
    d5.polygon(
        [(cx5, 24.0), (clamp_x(cx5 + 62), cy5 - 4), (cx5, clamp_y(gy5 - 14)), (clamp_x(cx5 - 62), cy5 - 4)],
        fill=(*pink_bright, 185),
        outline=(255, 255, 255, 250),
    )
    d5.line((clamp_x(cx5 - 92), cy5 - 4, clamp_x(cx5 + 92), cy5 - 4), fill=(255, 255, 255, 200), width=2)
    d5.line((cx5, 10.0, cx5, clamp_y(gy5 - 2)), fill=(255, 255, 255, 190), width=2)
    d5.ellipse((clamp_x(cx5 - 126), clamp_y(gy5 - 20), clamp_x(cx5 + 126), clamp_y(gy5 + 8)), fill=(*pink_surge, 110), outline=(255, 255, 255, 240), width=4)
    rim5 = _make_silhouette_rim(pose5, pink_bright, radius=8, alpha_strength=230, blur_radius=2.6)
    fg5 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    df5 = ImageDraw.Draw(fg5)
    # Bright faceted Gem Star Flare on torso
    _draw_four_point_star(df5, cx5, clamp_y(cy5 - 4), 32.0, 9.0, (255, 255, 255, 250), outline=(*pink_surge, 245), width=2)
    cell5 = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg5, rim5), pose5), fg5)
    cells.append(cell5)

    # ── [6] V Ultimate Levitation: high floating regal levitation (-36px) + spotlight ring & converging energy rays ──
    pose6 = _articulated_3zone_transform_cell(
        jump_cell,
        leg_scale_x=0.96,
        torso_scale_x=1.04,
        head_scale_x=1.02,
        leg_scale_y=1.06,
        torso_sy=1.06,
        head_sy=1.02,
        leg_shear=0.0,
        torso_shear=0.0,
        head_shear=-0.02,
        lift_y=-36.0,
        dx=0.0,
    )
    cx6, cy6 = sprite_center(pose6)
    bg6 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d6 = ImageDraw.Draw(bg6)
    ring_y = float(FOOT_Y - 12)
    # Radial spotlight ring framing the levitating hero
    d6.ellipse(
        (clamp_x(cx6 - 118), clamp_y(cy6 - 108), clamp_x(cx6 + 118), clamp_y(cy6 + 108)),
        fill=(*primary, 52),
        outline=(*secondary, 225),
        width=4,
    )
    # 8 converging energy lines pulling inward toward the levitating hero
    for i in range(8):
        ang = i * (math.pi / 4.0) + 0.2
        x_out = clamp_x(cx6 + math.cos(ang) * 140.0)
        y_out = clamp_y(cy6 + math.sin(ang) * 112.0)
        x_in = clamp_x(cx6 + math.cos(ang) * 68.0)
        y_in = clamp_y(cy6 + math.sin(ang) * 56.0)
        d6.line((x_out, y_out, x_in, y_in), fill=(*(ult_core if i % 2 == 0 else secondary), 220), width=3)
    # Vertical levitation tether beam & concentric orbital crystal rings below feet
    d6.polygon(
        [
            (clamp_x(cx6 - 44), ring_y),
            (clamp_x(cx6 - 26), clamp_y(cy6 - 68)),
            (clamp_x(cx6 + 26), clamp_y(cy6 - 68)),
            (clamp_x(cx6 + 44), ring_y),
        ],
        fill=(*primary, 72),
    )
    for rx, ry, col_r, w_r in (
        (114, 24, primary, 5),
        (82, 17, secondary, 4),
        (50, 11, ult_core, 3),
    ):
        d6.ellipse(
            (clamp_x(cx6 - rx), clamp_y(ring_y - ry), clamp_x(cx6 + rx), clamp_y(ring_y + ry)),
            outline=(*col_r, 235),
            width=w_r,
        )
    for ox, oy, r_d in ((-106, 0, 10), (106, 0, 10), (-64, -14, 8), (64, -14, 8)):
        dx_d = clamp_x(cx6 + ox)
        dy_d = clamp_y(ring_y + oy)
        d6.polygon(
            [(dx_d, dy_d - r_d), (dx_d + r_d * 0.65, dy_d), (dx_d, dy_d + r_d), (dx_d - r_d * 0.65, dy_d)],
            fill=(*ult_core, 240),
            outline=(*primary, 245),
        )
    rim6 = _make_silhouette_rim(pose6, secondary, radius=7, alpha_strength=205, blur_radius=2.4)
    fg6 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    df6 = ImageDraw.Draw(fg6)
    df6.arc(
        (clamp_x(cx6 - 98), clamp_y(ring_y - 20), clamp_x(cx6 + 98), clamp_y(ring_y + 20)),
        start=10,
        end=170,
        fill=(*secondary, 235),
        width=4,
    )
    cell6 = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg6, rim6), pose6), fg6)
    cells.append(cell6)

    # ── [7] V Ultimate Full-Power Release: colossal 1.16x scaled finisher + staggered silhouette echo + beam emitter ──
    pose7 = _articulated_3zone_transform_cell(
        skill_cell,
        leg_scale_x=1.16,
        torso_scale_x=1.16,
        head_scale_x=1.10,
        leg_scale_y=1.14,
        torso_sy=1.14,
        head_sy=1.08,
        leg_shear=0.10,
        torso_shear=0.16,
        head_shear=0.05,
        lift_y=-16.0,
        dx=10.0,
    )
    cx7, cy7 = sprite_center(pose7)
    bg7 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    d7 = ImageDraw.Draw(bg7)
    emit_x0 = clamp_x(cx7 - 12.0)
    emit_x1 = float(CELL_W - 6)
    emit_y = clamp_y(cy7 - 8.0)
    d7.polygon(
        [
            (emit_x0, clamp_y(emit_y - 26)),
            (emit_x1, clamp_y(emit_y - 102)),
            (emit_x1, clamp_y(emit_y + 102)),
            (emit_x0, clamp_y(emit_y + 26)),
        ],
        fill=(*primary, 175),
        outline=ink,
    )
    d7.polygon(
        [
            (emit_x0 + 8, clamp_y(emit_y - 16)),
            (emit_x1, clamp_y(emit_y - 68)),
            (emit_x1, clamp_y(emit_y + 68)),
            (emit_x0 + 8, clamp_y(emit_y + 16)),
        ],
        fill=(*secondary, 215),
    )
    d7.polygon(
        [
            (emit_x0 + 16, clamp_y(emit_y - 8)),
            (emit_x1, clamp_y(emit_y - 32)),
            (emit_x1, clamp_y(emit_y + 32)),
            (emit_x0 + 16, clamp_y(emit_y + 8)),
        ],
        fill=(*ult_core, 240),
    )
    for frac, rx_e, ry_e, col_e in (
        (0.22, 12, 46, primary),
        (0.52, 16, 72, secondary),
        (0.82, 18, 94, ult_core),
    ):
        ex = emit_x0 + (emit_x1 - emit_x0) * frac
        d7.ellipse(
            (clamp_x(ex - rx_e), clamp_y(emit_y - ry_e), clamp_x(ex + rx_e), clamp_y(emit_y + ry_e)),
            outline=(*col_e, 240),
            width=4,
        )
    draw_crescent_arc(d7, cx7 - 24, cy7, 94, 76, math.pi * 0.62, math.pi * 1.38, (*primary, 195), outline=ink)
    # Staggered character-colored silhouette echo trailing behind colossal finisher (strictly inside [6, CELL_W - 6])
    ghost7 = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    g7_alpha = pose7.getchannel("A").point(lambda a: (a * 96) // 255)
    g7_tint = Image.new("RGBA", (CELL_W, CELL_H), (*primary, 0))
    g7_tint.putalpha(g7_alpha)
    ghost7.paste(g7_tint.crop((20, 0, CELL_W, CELL_H)), (6, 0))
    rim7_primary = _make_silhouette_rim(pose7, primary, radius=9, alpha_strength=225, blur_radius=2.8)
    rim7_hot = _make_silhouette_rim(pose7, ult_core, radius=4, alpha_strength=215, blur_radius=1.0)
    cell7 = Image.alpha_composite(
        Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(bg7, ghost7), rim7_primary), rim7_hot),
        pose7,
    )
    cells.append(cell7)

    skills_sheet = Image.new("RGBA", (COLS * CELL_W, ROWS * CELL_H), (0, 0, 0, 0))
    for idx, cell in enumerate(cells):
        col = idx % COLS
        row = idx // COLS
        skills_sheet.paste(cell, (col * CELL_W, row * CELL_H), cell)
    return skills_sheet


def _make_frontflip_frames(jump_cell: Image.Image) -> list[Image.Image]:
    """Generate 4 forward-tucked frontflip frames (0°, 90°, 180°, 270° clockwise) centered in 384x272 cells."""
    bb = jump_cell.getbbox()
    if not bb:
        return [Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0)) for _ in range(4)]

    sprite = jump_cell.crop(bb)
    # Compact forward tuck so the sprite reads as a dynamic somersault and never clips on 90°/270° turns
    tuck_w = max(1, int(round(sprite.width * 0.94)))
    tuck_h = max(1, int(round(sprite.height * 0.86)))
    max_dim = min(CELL_W, CELL_H) - 16
    fit_scale = min(1.0, max_dim / max(1, max(tuck_w, tuck_h)))
    tw = max(1, int(round(tuck_w * fit_scale)))
    th = max(1, int(round(tuck_h * fit_scale)))
    tucked = sprite.resize((tw, th), Image.Resampling.LANCZOS)

    frames: list[Image.Image] = []
    # Pillow rotate() is counter-clockwise; negative angles rotate clockwise (forward-facing right flip)
    for angle in (0, -90, -180, -270):
        rotated = tucked.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        canvas = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
        px = (CELL_W - rotated.width) // 2
        py = (CELL_H - rotated.height) // 2
        canvas.paste(rotated, (px, py), rotated)
        frames.append(canvas)
    return frames


def export_character_animations(
    base_sheets: dict[str, Image.Image],
    run_sheets: dict[str, Image.Image],
    skills_sheets: dict[str, Image.Image] | None = None,
) -> None:
    """Export complete per-move folders for all 12 sprite characters without touching procedural fusion folders."""
    ANIMATIONS_DIR.mkdir(parents=True, exist_ok=True)
    skills_sheets = skills_sheets or {}
    for char_id in ALL_CHARACTERS:
        char_dir = ANIMATIONS_DIR / char_id
        base_img = base_sheets.get(char_id)
        run_img = run_sheets.get(char_id)
        skills_img = skills_sheets.get(char_id)

        if base_img is None:
            # Never touch or overwrite the 7 procedural fusion folders if they already have files
            if char_id in PROCEDURAL_FUSIONS and char_dir.exists() and any(char_dir.iterdir()):
                continue
            for folder in ANIMATION_FOLDERS:
                (char_dir / folder).mkdir(parents=True, exist_ok=True)
            readme_path = char_dir / "README.txt"
            if not readme_path.exists():
                readme_path.write_text(
                    f"{char_id} — Fusion Animation Folder\n"
                    f"Status: Ready for hand-drawn 4x2 sprite sheets (raw_{char_id}.png / raw_{char_id}_run.png).\n"
                    f"Runtime: Currently driven by the articulated procedural animation rig.\n"
                    f"Subfolders: {', '.join(f'{f}/' for f in ANIMATION_FOLDERS)}\n",
                    encoding="utf-8",
                )
            continue

        for folder in ANIMATION_FOLDERS:
            (char_dir / folder).mkdir(parents=True, exist_ok=True)

        # Remove placeholder README if a base sheet now exists
        placeholder_readme = char_dir / "README.txt"
        if placeholder_readme.exists():
            placeholder_readme.unlink()

        # Export crisp idle (frame_01..02 from base Idle) & full 8-frame run (frame_01..08)
        idle_cell = extract_cell(base_img, 0)
        idle_cell.save(char_dir / "idle" / "frame_01.png", "PNG")
        _articulated_transform_cell(
            idle_cell,
            scale_x=1.022,
            scale_y=0.978,
            torso_sy=0.992,
            leg_shear=0.0,
            torso_shear=0.008,
            lift_y=0.0,
            dx=0.0,
        ).save(char_dir / "idle" / "frame_02.png", "PNG")

        if run_img is not None:
            for i in range(RUN_FRAMES):
                extract_cell(run_img, i).save(char_dir / "run" / f"frame_{i + 1:02d}.png", "PNG")
        else:
            extract_cell(base_img, 1).save(char_dir / "run" / "frame_01.png", "PNG")
            extract_cell(base_img, 2).save(char_dir / "run" / "frame_02.png", "PNG")

        # Export jump & 4-frame frontflip (0°, 90°, 180°, 270° forward-tucked)
        jump_cell = extract_cell(base_img, 3)
        jump_cell.save(char_dir / "jump" / "frame_01.png", "PNG")
        for i, flip_frame in enumerate(_make_frontflip_frames(jump_cell)):
            flip_frame.save(char_dir / "frontflip" / f"frame_{i + 1:02d}.png", "PNG")

        # Export attack (frame_01..02), k_special, l_skill, overdrive, ultimate, and guard
        atk1_cell = extract_cell(base_img, 4)
        atk2_cell = extract_cell(base_img, 5)
        skill_cell = extract_cell(base_img, 6)
        guard_cell = extract_cell(base_img, 7)

        atk1_cell.save(char_dir / "attack" / "frame_01.png", "PNG")
        atk2_cell.save(char_dir / "attack" / "frame_02.png", "PNG")
        if skills_img is not None:
            extract_cell(skills_img, 0).save(char_dir / "k_special" / "frame_01.png", "PNG")
            extract_cell(skills_img, 1).save(char_dir / "k_special" / "frame_02.png", "PNG")
            extract_cell(skills_img, 2).save(char_dir / "l_skill" / "frame_01.png", "PNG")
            extract_cell(skills_img, 3).save(char_dir / "l_skill" / "frame_02.png", "PNG")
            extract_cell(skills_img, 4).save(char_dir / "overdrive" / "frame_01.png", "PNG")
            extract_cell(skills_img, 5).save(char_dir / "overdrive" / "frame_02.png", "PNG")
            extract_cell(skills_img, 6).save(char_dir / "ultimate" / "frame_01.png", "PNG")
            extract_cell(skills_img, 7).save(char_dir / "ultimate" / "frame_02.png", "PNG")
        else:
            skill_cell.save(char_dir / "k_special" / "frame_01.png", "PNG")
            skill_cell.save(char_dir / "l_skill" / "frame_01.png", "PNG")
            skill_cell.save(char_dir / "ultimate" / "frame_01.png", "PNG")
            atk2_cell.save(char_dir / "overdrive" / "frame_01.png", "PNG")
        guard_cell.save(char_dir / "guard" / "frame_01.png", "PNG")

        # Save self-contained WebP sheet copies inside assets/animations/<char>/
        action_src = SPRITES_DIR / f"{char_id}.webp"
        if action_src.exists():
            shutil.copy2(action_src, char_dir / f"{char_id}_action_sheet.webp")
        run_src = SPRITES_DIR / f"{char_id}_run.webp"
        if run_src.exists():
            shutil.copy2(run_src, char_dir / f"{char_id}_run_idle_sheet.webp")
        skills_src = SPRITES_DIR / f"{char_id}_skills.webp"
        if skills_src.exists():
            shutil.copy2(skills_src, char_dir / f"{char_id}_skills_sheet.webp")


def _load_valid_sheet_data_uri(webp_path: Path) -> tuple[str, int] | None:
    """Return (data_uri, size_bytes) if webp_path exists and matches the 4x2 sheet dimensions (1536x544)."""
    if not webp_path.exists():
        return None
    expected_size = (COLS * CELL_W, ROWS * CELL_H)
    try:
        with Image.open(webp_path) as probe:
            if probe.size != expected_size:
                return None
    except Exception:
        return None
    raw_bytes = webp_path.read_bytes()
    b64 = base64.b64encode(raw_bytes).decode("ascii")
    return f"data:image/webp;base64,{b64}", len(raw_bytes)


def main() -> int:
    SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    raw_files = sorted(SPRITES_DIR.glob("raw_*.png"))
    if not raw_files:
        print("No raw_*.png sprite sheets found in assets/sprites/")
        return 1

    registry: dict[str, str] = {}
    run_registry: dict[str, str] = {}
    skills_registry: dict[str, str] = {}
    motion_registry: dict[str, str] = {}
    base_sheets: dict[str, Image.Image] = {}
    run_sheets: dict[str, Image.Image] = {}
    skills_sheets: dict[str, Image.Image] = {}

    for raw_path in raw_files:
        hero_id = raw_path.stem[len("raw_"):]
        base_check = hero_id.replace("_skills", "").replace("_run", "").replace("_motion", "")
        if base_check in PROCEDURAL_FUSIONS:
            continue
        out_webp = SPRITES_DIR / f"{hero_id}.webp"
        sheet_img, size_b = process_sheet(raw_path, out_webp)
        if hero_id.endswith("_run"):
            base_id = hero_id[:-4]
            # Upgrade hand-drawn 6-frame run + 2-frame idle sheet into a full 8-frame sequential run loop (0..7)
            run8_img = expand_handdrawn_run_to_8frames(sheet_img)
            run8_img.save(out_webp, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
            size_b = out_webp.stat().st_size
            b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
            run_registry[base_id] = f"data:image/webp;base64,{b64}"
            run_sheets[base_id] = run8_img
            kind = "run8"
        elif hero_id.endswith("_motion"):
            base_id = hero_id[:-7]
            b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
            motion_registry[base_id] = f"data:image/webp;base64,{b64}"
            kind = "motion"
        else:
            b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
            registry[hero_id] = f"data:image/webp;base64,{b64}"
            base_sheets[hero_id] = sheet_img
            kind = "base"
        print(f"Processed   [{kind:6s}] {hero_id:18s} -> {out_webp.name} ({size_b / 1024:.1f} KB)")

    # Synthesize deep 3-zone 8-frame articulated run sheets for characters without a hand-drawn _run sheet
    for hero_id, base_img in sorted(base_sheets.items()):
        if hero_id in run_registry:
            continue
        synth_run = synthesize_8frame_run_sheet(base_img)
        out_webp = SPRITES_DIR / f"{hero_id}_run.webp"
        synth_run.save(out_webp, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        size_b = out_webp.stat().st_size
        b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
        run_registry[hero_id] = f"data:image/webp;base64,{b64}"
        run_sheets[hero_id] = synth_run
        print(f"Synthesized [run8  ] {hero_id:18s} -> {out_webp.name} ({size_b / 1024:.1f} KB)")

    # Synthesize dedicated 4x2 K/L/U/V skills sheets for all 12 raw-sheet characters
    for hero_id, base_img in sorted(base_sheets.items()):
        synth_skills = synthesize_skills_sheet(hero_id, base_img)
        out_webp = SPRITES_DIR / f"{hero_id}_skills.webp"
        synth_skills.save(out_webp, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        size_b = out_webp.stat().st_size
        b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
        skills_registry[hero_id] = f"data:image/webp;base64,{b64}"
        skills_sheets[hero_id] = synth_skills
        print(f"Synthesized [skills] {hero_id:18s} -> {out_webp.name} ({size_b / 1024:.1f} KB)")

    # Unified 19-character bundler: pick up pre-compiled 1536x544 Fusion WebP sheets placed in assets/sprites/
    for fusion_id in FUSIONS:
        if fusion_id not in registry:
            loaded = _load_valid_sheet_data_uri(SPRITES_DIR / f"{fusion_id}.webp")
            if loaded is not None:
                registry[fusion_id], size_b = loaded
                print(f"Bundled     [fusion] {fusion_id:18s} -> {fusion_id}.webp ({size_b / 1024:.1f} KB)")
        if fusion_id not in run_registry:
            loaded = _load_valid_sheet_data_uri(SPRITES_DIR / f"{fusion_id}_run.webp")
            if loaded is not None:
                run_registry[fusion_id], size_b = loaded
                print(f"Bundled     [f_run8] {fusion_id:18s} -> {fusion_id}_run.webp ({size_b / 1024:.1f} KB)")
        if fusion_id not in skills_registry:
            loaded = _load_valid_sheet_data_uri(SPRITES_DIR / f"{fusion_id}_skills.webp")
            if loaded is not None:
                skills_registry[fusion_id], size_b = loaded
                print(f"Bundled     [f_skil] {fusion_id:18s} -> {fusion_id}_skills.webp ({size_b / 1024:.1f} KB)")

    # Export organized per-character animation folders for all 19 characters
    export_character_animations(base_sheets, run_sheets, skills_sheets)
    print(f"Exported organized animation folders for {len(ALL_CHARACTERS)} characters -> {ANIMATIONS_DIR.relative_to(ROOT)}/")

    foot_pad_ratio = round((CELL_H - FOOT_Y) / CELL_H, 5)
    js_lines = [
        "// Auto-generated by tools/make_spritesheets.py — do not edit manually.",
        f"window.SPRITE_SHEET_META = {{ cols: {COLS}, rows: {ROWS}, cellW: {CELL_W}, cellH: {CELL_H}, footPadRatio: {foot_pad_ratio}, runFrames: {RUN_FRAMES} }};",
        f"window.SPRITE_SHEETS = {json.dumps(registry, separators=(',', ':'))};",
        f"window.SPRITE_RUN_SHEETS = {json.dumps(run_registry, separators=(',', ':'))};",
        f"window.SPRITE_SKILLS_SHEETS = {json.dumps(skills_registry, separators=(',', ':'))};",
        f"window.SPRITE_MOTION_SHEETS = {json.dumps(motion_registry, separators=(',', ':'))};",
        "",
    ]
    OUT_JS.write_text("\n".join(js_lines), encoding="utf-8")
    total_sheets = len(registry) + len(run_registry) + len(skills_registry) + len(motion_registry)
    print(
        f"Wrote {OUT_JS.relative_to(ROOT)} ({OUT_JS.stat().st_size / 1024:.1f} KB, "
        f"{total_sheets} sheets: {len(registry)} base, {len(run_registry)} run8, "
        f"{len(skills_registry)} skills, {len(motion_registry)} motion)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
