#!/usr/bin/env python3
"""
Pack studio-grade Steven Universe stage/storyboard paintings into src/stage-art-data.js
and build 6-frame (6x1, 1344x224) canon studio + PyCairo enemy/boss sprite sheets
in assets/enemies/ and src/enemy-sprites-data.js.
"""
from __future__ import annotations

import base64
from collections import deque
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import cairo_canon_enemies as cce
import make_spritesheets as ms  # reuse chroma-key, flat-cel & 2px ink outline!

BRAIN = Path("/home/wanibur/.gemini/antigravity/brain/62bb9473-b171-4b02-8bf5-5c25caf4c285")
BACKDROPS_DIR = ROOT / "assets" / "backdrops"
ENEMIES_DIR = ROOT / "assets" / "enemies"
STUDIO_CACHE_DIR = ENEMIES_DIR / "_studio_2x1"
OUT_STAGE_JS = ROOT / "src" / "stage-art-data.js"
OUT_ENEMY_JS = ROOT / "src" / "enemy-sprites-data.js"

COLS = 6
CELL_W = 224
CELL_H = 224
FOOT_PAD_RATIO = 0.046875  # 12/256 -> exact foot pad ratio (10.5px on 224px cell)
FOOT_Y = int(round(CELL_H * (1.0 - FOOT_PAD_RATIO)))  # 214 (strictly inside [4, 220])
WEBP_QUALITY = 78

BACKDROP_SOURCES = {
    "sky_arena": BRAIN / "ancient_sky_arena_bg_1797679536417.jpg",
    "beach": BRAIN / "steven_universe_beach_city_sunset_1797679404055.jpg",
    "warp": BRAIN / "steven_universe_galaxy_warp_sea_spire_1797679472590.jpg",
    "kindergarten": BRAIN / "prime_kindergarten_canyon_v2_1797679498200.jpg",
    "forge": BRAIN / "bismuth_volcanic_forge_su_1797679557060.jpg",
    "ice": BRAIN / "frozen_north_ice_spire_1797679545558.jpg",
    "palace": BRAIN / "homeworld_diamond_palace_bg_1797679539755.jpg",
    "citadel": BRAIN / "white_diamond_citadel_homeworld_1797679475037.jpg",
}

STAGE_TO_KEY = {
    "0": "sky_arena",
    "1": "beach",
    "2": "warp",
    "3": "kindergarten",
    "4": "forge",
    "5": "forge",
    "6": "ice",
    "7": "sky_arena",
    "8": "palace",
    "9": "palace",
    "10": "citadel",
}

# Base studio 2-pose sheets -> (raw_brain_path, existing_webp_fallback_key, motion_style)
STUDIO_BASES: dict[str, tuple[Path, str, str]] = {
    "white_diamond": (
        BRAIN / "white_diamond_boss_spritesheet_1797679399344.jpg",
        "boss_white_diamond",
        "hover",
    ),
    "corrupted_jasper": (
        BRAIN / "corrupted_jasper_boss_spritesheet_1797679409918.jpg",
        "boss_jasper",
        "prowl",
    ),
    "centipeetle": (
        BRAIN / "centipeetle_sprite_sheet_1797679403607.jpg",
        "centipeetle",
        "crawl",
    ),
    "giant_bird": (
        BRAIN / "giant_corrupted_bird_spritesheet_1797679482879.jpg",
        "boss_giant_bird",
        "fly",
    ),
    "holly_blue_agate": (
        BRAIN / "holly_blue_agate_sheet_1797731480928.jpg",
        "boss_agate_warden",
        "prowl",
    ),
    "topaz_fusion": (
        BRAIN / "topaz_fusion_sprite_sheet_1797731479777.jpg",
        "boss_topaz_fusion",
        "prowl",
    ),
    "flask_robonoid": (
        BRAIN / "flask_robonoid_sprite_sheet_1797731473761.jpg",
        "robonoid_scout",
        "hover",
    ),
    "homeworld_soldier": (
        BRAIN / "homeworld_soldier_sheet_1797731472162.jpg",
        "destabilizer_soldier",
        "prowl",
    ),
    "cluster_mutant": (
        BRAIN / "gem_shard_cluster_mutant_sheet_1797731479419.jpg",
        "boss_cluster_titan",
        "crawl",
    ),
}

# Mapping of (base_id, palette_mode) -> list of enemy keys in window.ENEMY_SPRITES
STUDIO_TARGETS: list[tuple[str, str | None, list[str]]] = [
    ("white_diamond", None, ["boss_white_diamond"]),
    ("corrupted_jasper", None, ["boss_jasper", "boss_jasper_dummy"]),
    ("corrupted_jasper", "crimson_quartz", ["boss_quartz_beast", "blade_quartz"]),
    (
        "corrupted_jasper",
        "snow_monster",
        ["boss_ice_guardian", "snow_monster", "ice_monster"],
    ),
    ("centipeetle", None, ["centipeetle", "boss_centipeetle", "boss_spitter"]),
    ("centipeetle", "acid_centipeetle", ["acid_centipeetle", "winged_centipeetle"]),
    ("giant_bird", None, ["boss_giant_bird", "spire_harpy"]),
    ("giant_bird", "snow_monster", ["ice_gargoyle"]),
    ("giant_bird", "volcanic_firebird", ["volcanic_firebird"]),
    ("holly_blue_agate", None, ["boss_agate_warden"]),
    ("topaz_fusion", None, ["boss_topaz_fusion"]),
    ("flask_robonoid", None, ["robonoid_scout", "boss_robonoid_titan"]),
    ("homeworld_soldier", None, ["destabilizer_soldier"]),
    ("homeworld_soldier", "carnelian_enforcer", ["carnelian_enforcer"]),
    ("cluster_mutant", None, ["boss_cluster_titan", "boss_cluster_core", "cluster"]),
]


def pack_backdrops() -> None:
    BACKDROPS_DIR.mkdir(parents=True, exist_ok=True)
    key_uris: dict[str, str] = {}
    for key, src in BACKDROP_SOURCES.items():
        out_webp = BACKDROPS_DIR / f"{key}.webp"
        if src.exists():
            im = Image.open(src).convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
            im.save(out_webp, "WEBP", quality=78, method=5)
        elif not out_webp.exists():
            print(f"[WARN] Missing backdrop source: {src}")
            continue
        b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
        key_uris[key] = f"data:image/webp;base64,{b64}"
        print(f"Backdrop  [{key:13s}] -> {out_webp.name} ({out_webp.stat().st_size / 1024:.1f} KB)")

    if not key_uris:
        print("[SKIP] No backdrop sources found; preserving existing src/stage-art-data.js")
        return

    js = (
        "// Auto-generated by tools/pack_studio_art.py — Steven Universe stage & storyboard backdrops.\n"
        f"window.STAGE_BACKDROP_ART = {json.dumps(key_uris, separators=(',', ':'))};\n"
        f"window.STAGE_BACKDROP_MAP = {json.dumps(STAGE_TO_KEY, separators=(',', ':'))};\n"
    )
    OUT_STAGE_JS.write_text(js, encoding="utf-8")
    print(f"Wrote {OUT_STAGE_JS.relative_to(ROOT)} ({OUT_STAGE_JS.stat().st_size / 1024:.1f} KB, {len(key_uris)} paintings)")


def _trim_rgba(im: Image.Image) -> Image.Image:
    # Remove tiny stray dust specks (< 20px) on edges before tight bbox crop
    arr = np.asarray(im.convert("RGBA"), dtype=np.uint8).copy()
    a = arr[..., 3] > 24
    if a.any():
        # Zero out isolated small margin islands in leftmost/rightmost 14px strips if tiny
        h, w = a.shape
        for x0, x1 in ((0, min(14, w)), (max(0, w - 14), w)):
            strip = a[:, x0:x1]
            if 0 < int(strip.sum()) < 45:
                arr[:, x0:x1, 3] = 0
    cleaned = Image.fromarray(arr, mode="RGBA")
    bbox = cleaned.getbbox()
    return cleaned.crop(bbox) if bbox else cleaned


def _strip_studio_chroma_bg(img: Image.Image) -> Image.Image:
    """
    Remove both exterior and interior enclosed #FF00FF magenta pockets (or green chroma bg).
    Preserves pastel pink/lavender highlights on Cluster Mutant & Holly Blue Agate while
    eliminating pure-magenta pockets and applying 1px edge despill.
    """
    rgba = img.convert("RGBA")
    arr = np.array(rgba, copy=True)
    border = np.concatenate(
        [arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]],
        axis=0,
    )
    opaque = border[border[:, 3] > 0]
    if opaque.shape[0] == 0:
        return rgba
    med_r, med_g, med_b = np.median(opaque[:, :3], axis=0)
    if not (med_r > 180 and med_g < 105 and med_b > 175):
        return ms.strip_chroma_bg(img)

    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)
    a = arr[:, :, 3]

    # Global seed catches both exterior background AND enclosed interior #FF00FF pockets
    bg_core = (a == 0) | ((r > 180) & (b > 175) & (g < 105) & ((r - g) > 85) & ((b - g) > 80))
    is_magenta = (r > 165) & (b > 160) & (g < 115) & ((r - g) > 75) & ((b - g) > 70)

    mask = bg_core.copy()
    mask[0, :] |= is_magenta[0, :]
    mask[-1, :] |= is_magenta[-1, :]
    mask[:, 0] |= is_magenta[:, 0]
    mask[:, -1] |= is_magenta[:, -1]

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
    fringe = edge & (r > g + 40) & (b > g + 40)

    strong_fringe = fringe & (r > 140) & (b > 135) & (g < 95)
    arr[strong_fringe] = (0, 0, 0, 0)

    soft_fringe = fringe & (~strong_fringe)
    cap = np.clip(g + 22, 0, 255).astype(np.uint8)
    arr[soft_fringe, 0] = np.minimum(arr[soft_fringe, 0], cap[soft_fringe])
    arr[soft_fringe, 2] = np.minimum(arr[soft_fringe, 2], cap[soft_fringe])
    arr[soft_fringe, 3] = np.minimum(arr[soft_fringe, 3], 185)
    return Image.fromarray(arr, mode="RGBA")


def _split_2poses_2d(clean: Image.Image) -> tuple[Image.Image, Image.Image]:
    """
    Split a 2-pose horizontal studio sheet using 2D connected components so poses whose
    weapons/limbs slightly overlap in X (e.g. Topaz's maces) never get sliced vertically.
    """
    rgba = clean.convert("RGBA")
    w, h = rgba.size
    ds = 4
    sw, sh = max(1, w // ds), max(1, h // ds)
    alpha_small = rgba.getchannel("A").resize((sw, sh), Image.Resampling.BILINEAR)
    fg = np.asarray(alpha_small) > 8

    labels = np.zeros((sh, sw), dtype=np.int32)
    comps: list[tuple[int, int, int, int, int, int, float]] = []
    cur = 0
    for y in range(sh):
        for x in range(sw):
            if fg[y, x] and labels[y, x] == 0:
                cur += 1
                q = deque([(x, y)])
                labels[y, x] = cur
                area = 0
                sum_x = 0
                minx = maxx = x
                miny = maxy = y
                while q:
                    cx0, cy0 = q.popleft()
                    area += 1
                    sum_x += cx0
                    if cx0 < minx:
                        minx = cx0
                    if cx0 > maxx:
                        maxx = cx0
                    if cy0 < miny:
                        miny = cy0
                    if cy0 > maxy:
                        maxy = cy0
                    for nx, ny in ((cx0 - 1, cy0), (cx0 + 1, cy0), (cx0, cy0 - 1), (cx0, cy0 + 1)):
                        if 0 <= nx < sw and 0 <= ny < sh and fg[ny, nx] and labels[ny, nx] == 0:
                            labels[ny, nx] = cur
                            q.append((nx, ny))
                comps.append((cur, area, minx, maxx, miny, maxy, sum_x / area))

    comps_sorted = sorted(comps, key=lambda c: c[1], reverse=True)
    if len(comps_sorted) < 2:
        crops = ms.split_row_into_sprites(rgba, expected_cols=2)
        left = crops[0] if crops[0] is not None else rgba
        right = crops[1] if len(crops) > 1 and crops[1] is not None else left
        return left, right

    p1, p2 = sorted(comps_sorted[:2], key=lambda c: c[6])
    left_ids = {p1[0]}
    right_ids = {p2[0]}

    def _dist_bbox(c: tuple[int, int, int, int, int, int, float], p: tuple[int, int, int, int, int, int, float]) -> int:
        dx = max(0, p[2] - c[3], c[2] - p[3])
        dy = max(0, p[4] - c[5], c[4] - p[5])
        return dx * dx + dy * dy

    for c in comps_sorted[2:]:
        if c[1] < 2:
            continue
        if _dist_bbox(c, p1) <= _dist_bbox(c, p2):
            left_ids.add(c[0])
        else:
            right_ids.add(c[0])

    m_left_s = np.isin(labels, list(left_ids))
    m_right_s = np.isin(labels, list(right_ids))
    dil_l = np.asarray(
        Image.fromarray((m_left_s.astype(np.uint8) * 255), "L").filter(ImageFilter.MaxFilter(3))
    ) > 0
    dil_r = np.asarray(
        Image.fromarray((m_right_s.astype(np.uint8) * 255), "L").filter(ImageFilter.MaxFilter(3))
    ) > 0
    # Only expand into unclaimed background cells so neither pose steals pixels from the other
    unclaimed = ~(m_left_s | m_right_s)
    m_left_s = m_left_s | (dil_l & unclaimed & ~dil_r)
    m_right_s = m_right_s | (dil_r & unclaimed & ~dil_l)

    m_left = np.asarray(
        Image.fromarray((m_left_s.astype(np.uint8) * 255), "L").resize((w, h), Image.Resampling.NEAREST)
    ) > 0
    m_right = np.asarray(
        Image.fromarray((m_right_s.astype(np.uint8) * 255), "L").resize((w, h), Image.Resampling.NEAREST)
    ) > 0

    arr = np.asarray(rgba)
    out: list[Image.Image] = []
    for m in (m_left, m_right):
        sub = arr.copy()
        sub[~m] = (0, 0, 0, 0)
        im_sub = Image.fromarray(sub, "RGBA")
        bb = im_sub.getbbox()
        out.append(im_sub.crop(bb) if bb else im_sub)
    return out[0], out[1]


def _load_2pose_studio_crops(base_id: str) -> tuple[Image.Image, Image.Image, bool]:
    """
    Return (idle_crop, attack_crop, needs_ink_outline) for one of the hand-painted studio sheets.
    Prefers raw BRAIN JPGs; otherwise caches and reuses the clean 512x256 studio WebP in assets/enemies/.
    """
    raw_path, fallback_key, _ = STUDIO_BASES[base_id]
    STUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_png = STUDIO_CACHE_DIR / f"{base_id}_2x1.png"

    if raw_path.exists():
        raw = Image.open(raw_path)
        clean = _strip_studio_chroma_bg(raw)
        clean = ms.grade_cel_colors(clean)
        left, right = _split_2poses_2d(clean)
        idle = _trim_rgba(left)
        atk = _trim_rgba(right)
        return idle, atk, True

    if not cache_png.exists():
        fb = ENEMIES_DIR / f"{fallback_key}.webp"
        if fb.exists():
            im = Image.open(fb).convert("RGBA")
            if im.width == 512 and im.height == 256:
                im.save(cache_png, "PNG")
            elif im.width == 1024 and im.height == 256:
                # Extract cell 0 (idle) and cell 3 (attack) into 512x256 cache
                rebuilt = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
                rebuilt.paste(im.crop((0, 0, 256, 256)), (0, 0))
                rebuilt.paste(im.crop((768, 0, 1024, 256)), (256, 0))
                rebuilt.save(cache_png, "PNG")
            elif im.width == 1344 and im.height == 224:
                # Extract cell 0 (idle) and cell 5 (attack) into 512x256 cache
                rebuilt = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
                rebuilt.paste(im.crop((0, 0, 224, 224)).resize((256, 256), Image.Resampling.LANCZOS), (0, 0))
                rebuilt.paste(im.crop((1120, 0, 1344, 224)).resize((256, 256), Image.Resampling.LANCZOS), (256, 0))
                rebuilt.save(cache_png, "PNG")

    if not cache_png.exists():
        raise FileNotFoundError(f"Could not locate studio sheet for {base_id}: {raw_path} or {cache_png}")

    cached = Image.open(cache_png).convert("RGBA")
    idle = _trim_rgba(cached.crop((0, 0, 256, 256)))
    atk = _trim_rgba(cached.crop((256, 0, 512, 256)))
    return idle, atk, False


def _smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / max(1e-6, edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _articulate_3zone(
    sprite: Image.Image,
    head_dx: float = 0.0,
    torso_dx: float = 0.0,
    legs_dx: float = 0.0,
    head_sx: float = 0.0,
    torso_sx: float = 0.0,
    legs_sx: float = 0.0,
    scale_x: float = 1.0,
    scale_y: float = 1.0,
    rot_deg: float = 0.0,
    arch_y: float = 0.0,
) -> Image.Image:
    """
    Smooth 3-zone (head / torso / legs) articulated warp around bottom-center pivot
    using premultiplied-alpha bilinear resampling for crisp edges and zero clipping.
    - head_dx, torso_dx, legs_dx: horizontal zone shifts (fraction of sprite width; negative = forward/left)
    - head_sx, torso_sx, legs_sx: horizontal zone scale deltas (e.g. +0.10 widens stride/wings, -0.10 tucks)
    - scale_x, scale_y: global squash & stretch
    - rot_deg: global lean rotation around feet
    - arch_y: parabolic vertical pounce arch (fraction of sprite height; positive lifts center)
    """
    pad = 56
    w, h = sprite.size
    cw, ch = w + pad * 2, h + pad * 2
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    canvas.paste(sprite, (pad, pad), sprite)

    src = np.asarray(canvas, dtype=np.float32)
    alpha = src[..., 3:4] / 255.0
    # Premultiply RGB by alpha to avoid dark halos during resampling
    premul = np.concatenate([src[..., :3] * alpha, src[..., 3:4]], axis=-1)

    px = cw * 0.5
    py = pad + h * 0.92

    yy, xx = np.mgrid[0:ch, 0:cw].astype(np.float32)

    # Inverse global transform: dst -> pre-zone space
    rad = np.deg2rad(-rot_deg)
    c, s = float(np.cos(rad)), float(np.sin(rad))
    dx0 = xx - px
    dy0 = yy - py
    rx = c * dx0 - s * dy0
    ry = s * dx0 + c * dy0
    gx = rx / max(0.1, scale_x) + px
    gy = ry / max(0.1, scale_y) + py

    # Normalized height v in [0, 1] (0 = head top, 1 = feet bottom)
    v = np.clip((gy - pad) / max(1.0, float(h)), 0.0, 1.0)
    t_ht = _smoothstep(0.26, 0.44, v)  # head -> torso transition
    t_tl = _smoothstep(0.60, 0.78, v)  # torso -> legs transition
    w_head = 1.0 - t_ht
    w_torso = t_ht * (1.0 - t_tl)
    w_legs = t_tl

    zone_dx = (head_dx * w_head + torso_dx * w_torso + legs_dx * w_legs) * float(w)
    zone_sx = np.maximum(0.4, 1.0 + head_sx * w_head + torso_sx * w_torso + legs_sx * w_legs)

    # Inverse zone warp (subtract forward displacement, divide horizontal stretch)
    u = np.clip((gx - px) / max(1.0, float(w) * 0.5), -1.4, 1.4)
    sx = (gx - px - zone_dx) / zone_sx + px
    sy = gy + (arch_y * float(h)) * (1.0 - np.minimum(1.0, u * u))

    # Vectorized bilinear sampling
    x0 = np.floor(sx).astype(np.int32)
    y0 = np.floor(sy).astype(np.int32)
    fx = (sx - x0)[..., None]
    fy = (sy - y0)[..., None]

    valid = (x0 >= 0) & (x0 < cw - 1) & (y0 >= 0) & (y0 < ch - 1)
    x0c = np.clip(x0, 0, cw - 2)
    y0c = np.clip(y0, 0, ch - 2)

    p00 = premul[y0c, x0c]
    p10 = premul[y0c, x0c + 1]
    p01 = premul[y0c + 1, x0c]
    p11 = premul[y0c + 1, x0c + 1]

    out = (
        p00 * (1.0 - fx) * (1.0 - fy)
        + p10 * fx * (1.0 - fy)
        + p01 * (1.0 - fx) * fy
        + p11 * fx * fy
    )
    out[~valid] = 0.0

    # Un-premultiply RGB
    out_a = out[..., 3:4]
    inv_a = np.where(out_a > 1.0, 255.0 / np.maximum(out_a, 1.0), 0.0)
    rgba = np.empty_like(out, dtype=np.uint8)
    rgba[..., :3] = np.clip(np.round(out[..., :3] * inv_a), 0, 255).astype(np.uint8)
    rgba[..., 3:4] = np.clip(np.round(out_a), 0, 255).astype(np.uint8)
    return _trim_rgba(Image.fromarray(rgba, mode="RGBA"))


def _paste_clamped(
    sheet: Image.Image,
    cell_idx: int,
    sprite: Image.Image,
    base_scale: float,
    dx_off: int = 0,
    dy_off: int = 0,
    margin_x: int = 4,
    margin_top: int = 4,
    margin_bottom: int = 4,
) -> None:
    """Scale and paste a sprite strictly inside [4, 220] of its 224x224 cell with zero clipping."""
    max_w = CELL_W - margin_x * 2  # 216
    max_h = CELL_H - margin_top - margin_bottom  # 216
    scale = min(base_scale, max_w / max(1, sprite.width), max_h / max(1, sprite.height))
    nw = max(1, int(round(sprite.width * scale)))
    nh = max(1, int(round(sprite.height * scale)))
    resized = sprite.resize((nw, nh), Image.Resampling.LANCZOS)

    cx = (CELL_W - nw) // 2 + dx_off
    cx = max(margin_x, min(CELL_W - margin_x - nw, cx))
    cy = FOOT_Y - nh + dy_off
    cy = max(margin_top, min(CELL_H - margin_bottom - nh, cy))
    sheet.paste(resized, (cell_idx * CELL_W + cx, cy), resized)


def _add_windup_glint(sheet: Image.Image, cell_idx: int, color: tuple[int, int, int]) -> None:
    """Add a crisp cel-shaded cartoon telegraph charge star in Cell 4 strictly inside [4, 220]."""
    overlay = Image.new("RGBA", sheet.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    cx = cell_idx * CELL_W + 64
    cy = 88
    pts = []
    for i in range(8):
        ang = i * np.pi / 4.0
        r = 12 if i % 2 == 0 else 4.5
        pts.append((cx + np.cos(ang) * r, cy + np.sin(ang) * r))
    draw.polygon(pts, fill=(*color, 215), outline=(15, 23, 42, 235))
    inner = []
    for i in range(8):
        ang = i * np.pi / 4.0
        r = 6 if i % 2 == 0 else 2.2
        inner.append((cx + np.cos(ang) * r, cy + np.sin(ang) * r))
    draw.polygon(inner, fill=(255, 255, 255, 240))
    sheet.alpha_composite(overlay)


def _expand_2x1_to_6x1(
    idle: Image.Image,
    atk: Image.Image,
    motion: str,
    needs_ink: bool,
    base_id: str,
) -> Image.Image:
    """
    Expand a 2-pose studio sheet (idle, attack) into a smooth 6-frame (1344x224)
    articulated sprite sheet with 3-zone (head/torso/legs) warping strictly bounded in [4, 220]:
      - Cell 0: Idle / Ready
      - Cell 1: Walk / Stride A (forward stride lean, legs/wings pushing off)
      - Cell 2: Walk / Stride B (opposite stride phase — lowered contact squash / alternate drive)
      - Cell 3: Jump / Pounce / Leap (airborne arched pounce with clean vertical lift)
      - Cell 4: Attack Windup / Telegraph (coiled pullback + cel telegraph glint)
      - Cell 5: Attack Strike / Release (dramatic forward lunge)
    """
    max_h = max(idle.height, atk.height, 1)
    base_scale = 186.0 / max_h

    if motion == "hover":
        # Cell 1: Float forward-high, regal glide
        f1 = _articulate_3zone(
            idle, head_dx=-0.04, torso_dx=-0.02, legs_dx=0.05,
            legs_sx=0.04, scale_x=0.98, scale_y=1.03, rot_deg=-2.5,
        )
        f1_dx, f1_dy = -4, -9
        # Cell 2: Opposite hover dip & robe billow
        f2 = _articulate_3zone(
            idle, head_dx=0.02, torso_dx=-0.01, legs_dx=-0.05,
            legs_sx=0.08, scale_x=1.03, scale_y=0.96, rot_deg=1.5,
        )
        f2_dx, f2_dy = 2, -2
        # Cell 3: Ascending levitation / aerial surge
        f3 = _articulate_3zone(
            idle, head_dx=-0.05, torso_dx=-0.03, legs_dx=0.07,
            legs_sx=-0.08, scale_x=0.95, scale_y=1.07, rot_deg=-4.5, arch_y=0.06,
        )
        f3_dx, f3_dy = -4, -22
    elif motion == "fly":
        # Cell 1: Wing upstroke / forward soar
        f1 = _articulate_3zone(
            idle, head_dx=-0.06, torso_dx=-0.03, legs_dx=0.06,
            torso_sx=0.08, scale_x=1.04, scale_y=0.94, rot_deg=-4.5,
        )
        f1_dx, f1_dy = -4, -12
        # Cell 2: Wing downstroke / compressed swoop
        f2 = _articulate_3zone(
            idle, head_dx=-0.02, torso_dx=0.02, legs_dx=-0.05,
            torso_sx=-0.07, legs_sx=0.06, scale_x=0.96, scale_y=1.05, rot_deg=2.5,
        )
        f2_dx, f2_dy = 2, 2
        # Cell 3: High aerial dive-pounce arch!
        f3 = _articulate_3zone(
            idle, head_dx=-0.09, torso_dx=-0.04, legs_dx=0.08,
            torso_sx=0.10, legs_sx=-0.08, scale_x=1.05, scale_y=0.96, rot_deg=-7.5, arch_y=0.08,
        )
        f3_dx, f3_dy = -6, -24
    elif motion == "crawl":
        # Cell 1: Slither-extend forward
        f1 = _articulate_3zone(
            idle, head_dx=-0.08, torso_dx=-0.03, legs_dx=0.07,
            legs_sx=0.09, scale_x=1.06, scale_y=0.94, rot_deg=-2.5,
        )
        f1_dx, f1_dy = -5, -4
        # Cell 2: Opposite coil-compress stride
        f2 = _articulate_3zone(
            idle, head_dx=0.03, torso_dx=-0.02, legs_dx=-0.07,
            torso_sx=0.06, legs_sx=-0.06, scale_x=0.96, scale_y=1.05, rot_deg=2.0,
        )
        f2_dx, f2_dy = 3, 2
        # Cell 3: Springing lunge-pounce arch!
        f3 = _articulate_3zone(
            idle, head_dx=-0.10, torso_dx=-0.04, legs_dx=0.09,
            legs_sx=-0.10, scale_x=1.02, scale_y=1.04, rot_deg=-6.5, arch_y=0.09,
        )
        f3_dx, f3_dy = -6, -22
    else:  # prowl (quadruped/beast)
        # Cell 1: Forward stride reach
        f1 = _articulate_3zone(
            idle, head_dx=-0.07, torso_dx=-0.03, legs_dx=0.08,
            legs_sx=0.10, scale_x=1.05, scale_y=0.96, rot_deg=-3.0,
        )
        f1_dx, f1_dy = -5, -6
        # Cell 2: Opposite contact squash & leg gather
        f2 = _articulate_3zone(
            idle, head_dx=0.02, torso_dx=-0.01, legs_dx=-0.08,
            legs_sx=-0.08, scale_x=1.04, scale_y=0.92, rot_deg=2.0,
        )
        f2_dx, f2_dy = 3, 3
        # Cell 3: Airborne arched predatory pounce!
        f3 = _articulate_3zone(
            idle, head_dx=-0.09, torso_dx=-0.03, legs_dx=0.10,
            legs_sx=-0.09, scale_x=1.02, scale_y=1.05, rot_deg=-7.0, arch_y=0.09,
        )
        f3_dx, f3_dy = -6, -22

    # Cell 4: Attack Windup / Telegraph Coil (leans back right, crouched & coiled)
    f4 = _articulate_3zone(
        idle, head_dx=0.10, torso_dx=0.06, legs_dx=-0.04,
        legs_sx=0.08, scale_x=1.04, scale_y=0.92, rot_deg=5.0,
    )
    f4_dx, f4_dy = 7, 2

    # Cell 5: Attack Strike / Release (dramatic forward lunge to the left)
    f5 = _articulate_3zone(
        atk, head_dx=-0.06, torso_dx=-0.03, legs_dx=0.04,
        scale_x=1.03, scale_y=1.0, rot_deg=-2.5,
    )
    f5_dx, f5_dy = -6, 0

    sheet = Image.new("RGBA", (CELL_W * COLS, CELL_H), (0, 0, 0, 0))
    _paste_clamped(sheet, 0, idle, base_scale, 0, 0)
    _paste_clamped(sheet, 1, f1, base_scale, f1_dx, f1_dy)
    _paste_clamped(sheet, 2, f2, base_scale, f2_dx, f2_dy)
    _paste_clamped(sheet, 3, f3, base_scale, f3_dx, f3_dy)
    _paste_clamped(sheet, 4, f4, base_scale, f4_dx, f4_dy)
    _paste_clamped(sheet, 5, f5, base_scale, f5_dx, f5_dy)

    if needs_ink:
        sheet = ms.add_cel_ink_outline(sheet)

    glint_colors = {
        "white_diamond": (232, 248, 255),
        "corrupted_jasper": (255, 192, 82),
        "centipeetle": (118, 255, 152),
        "giant_bird": (92, 245, 255),
        "holly_blue_agate": (110, 232, 255),
        "topaz_fusion": (255, 224, 92),
        "flask_robonoid": (132, 255, 148),
        "homeworld_soldier": (255, 224, 96),
        "cluster_mutant": (255, 168, 232),
    }
    _add_windup_glint(sheet, 4, glint_colors.get(base_id, (255, 240, 140)))
    return sheet


def build_6x1_studio_sheet(base_id: str) -> Image.Image:
    """Expand a 2-pose studio sheet into a 6-frame (1344x224) articulated sprite sheet."""
    _, _, motion = STUDIO_BASES[base_id]
    idle, atk, needs_ink = _load_2pose_studio_crops(base_id)
    return _expand_2x1_to_6x1(idle, atk, motion, needs_ink, base_id)


def _rgb_to_hsv_np(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    df = mx - mn
    h = np.zeros_like(mx)
    nz = df > 1e-6
    rm = nz & (mx == r)
    gm = nz & (mx == g)
    bm = nz & (mx == b)
    h[rm] = (60.0 * ((g[rm] - b[rm]) / df[rm]) + 360.0) % 360.0
    h[gm] = (60.0 * ((b[gm] - r[gm]) / df[gm]) + 120.0) % 360.0
    h[bm] = (60.0 * ((r[bm] - g[bm]) / df[bm]) + 240.0) % 360.0
    s = np.where(mx > 1e-6, df / np.maximum(mx, 1e-6), 0.0)
    return h, s, mx


def _hsv_to_rgb_np(h: np.ndarray, s: np.ndarray, v: np.ndarray) -> np.ndarray:
    h = np.mod(h, 360.0)
    c = v * s
    x = c * (1.0 - np.abs(np.mod(h / 60.0, 2.0) - 1.0))
    m = v - c
    z = np.zeros_like(h)
    hi = (h // 60.0).astype(np.int32)
    r = np.select([hi == 0, hi == 1, hi == 2, hi == 3, hi == 4, hi == 5], [c, x, z, z, x, c], default=z)
    g = np.select([hi == 0, hi == 1, hi == 2, hi == 3, hi == 4, hi == 5], [x, c, c, x, z, z], default=z)
    b = np.select([hi == 0, hi == 1, hi == 2, hi == 3, hi == 4, hi == 5], [z, z, x, c, c, x], default=z)
    return np.stack([r + m, g + m, b + m], axis=-1)


def recolor_studio_cel(sheet: Image.Image, mode: str) -> Image.Image:
    """
    Create crisp canon cel-palette variants from a 4-frame studio sheet while preserving
    dark #0f172a ink outlines and smooth alpha edges.
    """
    arr = np.asarray(sheet.convert("RGBA"), dtype=np.float32)
    rgb = arr[..., :3] / 255.0
    alpha = arr[..., 3]
    h, s, v = _rgb_to_hsv_np(rgb)

    # Protect dark ink outlines (v < 0.22) and transparent pixels
    ink_mask = (v < 0.22) | (alpha < 10)
    nh, ns, nv = h.copy(), s.copy(), v.copy()

    if mode == "crimson_quartz":
        # Orange fur -> deep crimson ruby; teal stripes -> dark onyx-violet; cream mane -> pale ash-lavender
        warm = (~ink_mask) & ((h < 65) | (h > 330)) & (s > 0.28)
        nh[warm] = (h[warm] - 24.0) % 360.0
        ns[warm] = np.clip(s[warm] * 1.12, 0.0, 1.0)
        nv[warm] = np.clip(v[warm] * 0.86, 0.0, 1.0)

        teal = (~ink_mask) & (h >= 110) & (h <= 220) & (s > 0.15)
        nh[teal] = 275.0
        ns[teal] = np.clip(s[teal] * 0.42, 0.0, 1.0)
        nv[teal] = np.clip(v[teal] * 0.48, 0.0, 1.0)

        mane = (~ink_mask) & (s <= 0.35) & (v >= 0.55)
        nh[mane] = 280.0
        ns[mane] = np.clip(s[mane] * 0.45, 0.0, 0.18)
        nv[mane] = np.clip(v[mane] * 0.96, 0.0, 1.0)

    elif mode == "snow_monster":
        # Canon Monster Reunion Corrupted Snow Monster:
        # Orange fur -> frost-blue; teal stripes & horns -> glowing icy cyan; cream mane -> snowy white!
        fur = (~ink_mask) & ((h < 58) | (h > 335)) & (s > 0.34)
        nh[fur] = 206.0 + (h[fur] - 20.0) * 0.35
        ns[fur] = np.clip(s[fur] * 0.72, 0.0, 0.78)
        nv[fur] = np.clip(v[fur] * 1.04, 0.0, 1.0)

        stripes = (~ink_mask) & (h >= 110) & (h <= 230) & (s > 0.15)
        nh[stripes] = 192.0
        ns[stripes] = np.clip(s[stripes] * 1.15, 0.0, 0.95)
        nv[stripes] = np.clip(v[stripes] * 1.48, 0.0, 1.0)

        mane = (~ink_mask) & (s <= 0.36) & (v >= 0.50)
        nh[mane] = 198.0
        ns[mane] = np.clip(s[mane] * 0.25, 0.0, 0.14)
        nv[mane] = np.clip(v[mane] * 1.05, 0.0, 1.0)

    elif mode == "acid_centipeetle":
        # Emerald-teal body -> vibrant toxic lime-acid green & chartreuse highlights
        green = (~ink_mask) & (h >= 95) & (h <= 220) & (s > 0.14)
        nh[green] = 96.0 + (h[green] - 155.0) * 0.45
        ns[green] = np.clip(s[green] * 1.32, 0.0, 1.0)
        nv[green] = np.clip(v[green] * 1.18, 0.0, 1.0)

    elif mode == "volcanic_firebird":
        # Cyan crystal wings & breath -> blazing magma orange-gold; navy feathers -> volcanic crimson-charcoal
        cyan = (~ink_mask) & (h >= 150) & (h <= 215) & (s > 0.18)
        nh[cyan] = 22.0 + (h[cyan] - 180.0) * 0.45
        ns[cyan] = np.clip(s[cyan] * 1.15, 0.0, 1.0)
        nv[cyan] = np.clip(v[cyan] * 1.08, 0.0, 1.0)

        navy = (~ink_mask) & (h > 215) & (h <= 275) & (s > 0.12)
        nh[navy] = 352.0
        ns[navy] = np.clip(s[navy] * 1.05, 0.0, 0.85)
        nv[navy] = np.clip(v[navy] * 0.88, 0.0, 1.0)

    elif mode == "carnelian_enforcer":
        # Ruby crimson-berry skin & maroon suit -> warm Carnelian terracotta-orange & burnt russet
        ruby_red = (~ink_mask) & ((h >= 315.0) | (h < 22.0)) & (s > 0.25)
        wrapped_h = np.where(h >= 315.0, h - 360.0, h)
        nh[ruby_red] = 24.0 + wrapped_h[ruby_red] * 0.28
        ns[ruby_red] = np.clip(s[ruby_red] * 0.88, 0.0, 0.92)
        nv[ruby_red] = np.clip(v[ruby_red] * 1.12, 0.0, 1.0)

    out_rgb = _hsv_to_rgb_np(nh, ns, nv)
    out = np.empty_like(arr, dtype=np.uint8)
    out[..., :3] = np.clip(np.round(out_rgb * 255.0), 0, 255).astype(np.uint8)
    out[..., 3] = np.clip(np.round(alpha), 0, 255).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def upgrade_enemy_sprites() -> None:
    ENEMIES_DIR.mkdir(parents=True, exist_ok=True)
    sprites_map: dict[str, str] = {}

    # 1. Build 6x1 articulated sheets from the hand-painted studio bases + canon cel variants
    base_sheets: dict[str, Image.Image] = {}
    for base_id in STUDIO_BASES:
        base_sheets[base_id] = build_6x1_studio_sheet(base_id)

    for base_id, palette_mode, targets in STUDIO_TARGETS:
        sheet = base_sheets[base_id]
        if palette_mode is not None:
            sheet = recolor_studio_cel(sheet, palette_mode)
        for tid in targets:
            out_webp = ENEMIES_DIR / f"{tid}.webp"
            sheet.save(out_webp, "WEBP", quality=WEBP_QUALITY, method=5)
            b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
            sprites_map[tid] = f"data:image/webp;base64,{b64}"
            tag = palette_mode or "studio"
            print(f"Studio 6x1 [{tag:17s}] {tid:22s} -> {out_webp.name} ({out_webp.stat().st_size / 1024:.1f} KB)")

    # 2. Build 6x1 2x-supersampled PyCairo cel-shaded fallback sheets only for enemies without studio art
    for tid in cce.CAIRO_ENEMY_BUILDERS:
        if tid in sprites_map:
            continue
        sheet = cce.render_6x1_sheet(tid)
        out_webp = ENEMIES_DIR / f"{tid}.webp"
        sheet.save(out_webp, "WEBP", quality=WEBP_QUALITY, method=5)
        b64 = base64.b64encode(out_webp.read_bytes()).decode("ascii")
        sprites_map[tid] = f"data:image/webp;base64,{b64}"
        print(f"Cairo  6x1 [{'canon_cel':17s}] {tid:22s} -> {out_webp.name} ({out_webp.stat().st_size / 1024:.1f} KB)")

    meta = {
        "cols": COLS,
        "rows": 1,
        "cellW": CELL_W,
        "cellH": CELL_H,
        "footPadRatio": FOOT_PAD_RATIO,
    }
    ordered_sprites = {k: sprites_map[k] for k in sorted(sprites_map)}
    out_js = (
        "// Auto-generated by tools/pack_studio_art.py + tools/cairo_canon_enemies.py (6x1 canon sheets).\n"
        f"window.ENEMY_SPRITE_META = {json.dumps(meta, separators=(',', ':'))};\n"
        f"window.ENEMY_SPRITES = {json.dumps(ordered_sprites, separators=(',', ':'))};\n"
    )
    OUT_ENEMY_JS.write_text(out_js, encoding="utf-8")
    print(
        f"Updated {OUT_ENEMY_JS.relative_to(ROOT)} "
        f"({OUT_ENEMY_JS.stat().st_size / 1024:.1f} KB, {len(ordered_sprites)} enemies/bosses, 6x1)"
    )


if __name__ == "__main__":
    pack_backdrops()
    upgrade_enemy_sprites()
