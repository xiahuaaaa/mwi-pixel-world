#!/usr/bin/env python3
"""
Phase 5.5 (v0.8.5) Offline Hi-Bit Pixel Art Atlas Builder (v3) for MWI Pixel World.

Builds 3 lossless RGBA WebP Texture Atlases + JSON manifests (version: 3, each <= 120 KB)
covering all 13 MWI skills + Idle at 480x270 logical resolution (4x integer scale -> 1920x1080):
  1. assets/atlases/arcane-sanctuary.webp + .json  (enhancing, alchemy, labyrinth)
  2. assets/atlases/indoor-workshop.webp  + .json  (cheesesmithing + 8 official cheeses, crafting, tailoring, cooking, brewing)
  3. assets/atlases/wilds-town.webp       + .json  (milking, foraging, woodcutting, market, idle)
"""

from __future__ import annotations

import json
import math
import os
from pathlib import Path
from typing import Dict, List, Tuple
from PIL import Image

RGBA = Tuple[int, int, int, int]

# Hue-shifted 5-to-6-color Hi-Bit color ramps
WOOD_RAMP: List[RGBA] = [
    (28, 16, 20, 255),
    (54, 30, 26, 255),
    (88, 50, 34, 255),
    (128, 78, 48, 255),
    (170, 114, 68, 255),
    (214, 160, 104, 255),
]

WARM_STONE_RAMP: List[RGBA] = [
    (30, 24, 36, 255),
    (52, 42, 54, 255),
    (80, 66, 78, 255),
    (116, 98, 108, 255),
    (154, 136, 140, 255),
    (194, 178, 176, 255),
]

PLASTER_RAMP: List[RGBA] = [
    (56, 42, 48, 255),
    (88, 68, 66, 255),
    (124, 98, 88, 255),
    (158, 130, 112, 255),
    (190, 162, 138, 255),
]

COPPER_RAMP: List[RGBA] = [
    (64, 26, 24, 255),
    (116, 52, 34, 255),
    (172, 86, 46, 255),
    (220, 132, 74, 255),
    (252, 194, 134, 255),
]

FIRE_RAMP: List[RGBA] = [
    (128, 26, 22, 255),
    (196, 62, 24, 255),
    (242, 126, 34, 255),
    (255, 194, 68, 255),
    (255, 246, 186, 255),
]

EMERALD_RAMP: List[RGBA] = [
    (12, 46, 42, 255),
    (20, 92, 68, 255),
    (38, 158, 104, 255),
    (86, 224, 148, 255),
    (184, 255, 212, 255),
]

GRASS_RAMP: List[RGBA] = [
    (18, 42, 46, 255),
    (28, 72, 56, 255),
    (44, 108, 68, 255),
    (74, 146, 80, 255),
    (118, 186, 96, 255),
    (168, 216, 126, 255),
]

LEAF_RAMP: List[RGBA] = [
    (16, 40, 48, 255),
    (26, 72, 66, 255),
    (44, 116, 86, 255),
    (78, 166, 108, 255),
    (136, 218, 142, 255),
]

JADE_RAMP: List[RGBA] = [
    (16, 52, 60, 255),
    (28, 96, 98, 255),
    (54, 156, 148, 255),
    (112, 216, 198, 255),
    (196, 250, 238, 255),
]

INDIGO_CLOTH_RAMP: List[RGBA] = [
    (26, 20, 56, 255),
    (52, 38, 102, 255),
    (88, 64, 156, 255),
    (138, 108, 214, 255),
    (198, 176, 248, 255),
]

RUG_RED_RAMP: List[RGBA] = [
    (58, 16, 28, 255),
    (92, 26, 42, 255),
    (128, 38, 54, 255),
    (164, 56, 68, 255),
]

# 8 Official MWI Cheese Palettes: (top_dark, top_mid, top_hi, side_shadow, side_light, hole_dark, hole_rim)
CHEESE_SPECS: Dict[str, Tuple[RGBA, RGBA, RGBA, RGBA, RGBA, RGBA, RGBA]] = {
    "standard": (
        (214, 128, 42, 255), (255, 190, 107, 255), (255, 224, 156, 255),
        (236, 218, 176, 255), (255, 246, 224, 255),
        (194, 118, 36, 255), (238, 168, 78, 255),
    ),
    "verdant": (
        (18, 134, 92, 255), (34, 197, 139, 255), (108, 236, 184, 255),
        (178, 236, 212, 255), (212, 255, 238, 255),
        (16, 126, 86, 255), (56, 206, 148, 255),
    ),
    "azure": (
        (22, 98, 204, 255), (43, 149, 255, 255), (124, 202, 255, 255),
        (184, 220, 248, 255), (216, 240, 255, 255),
        (22, 96, 202, 255), (68, 164, 255, 255),
    ),
    "burble": (
        (78, 32, 148, 255), (126, 63, 214, 255), (176, 122, 248, 255),
        (198, 176, 238, 255), (227, 212, 255, 255),
        (72, 28, 142, 255), (132, 74, 214, 255),
    ),
    "crimson": (
        (146, 24, 42, 255), (217, 56, 72, 255), (248, 114, 126, 255),
        (242, 184, 194, 255), (255, 212, 218, 255),
        (148, 26, 44, 255), (220, 66, 82, 255),
    ),
    "rainbow": (
        (196, 68, 172, 255), (255, 107, 214, 255), (100, 244, 255, 255),
        (224, 232, 244, 255), (252, 252, 255, 255),
        (126, 76, 218, 255), (84, 214, 244, 255),
    ),
    "holy": (
        (198, 96, 14, 255), (255, 157, 28, 255), (255, 216, 98, 255),
        (242, 228, 196, 255), (255, 248, 226, 255),
        (206, 104, 18, 255), (255, 168, 46, 255),
    ),
    "eternal": (
        (26, 38, 116, 255), (56, 84, 196, 255), (96, 134, 248, 255),
        (164, 184, 236, 255), (206, 220, 255, 255),
        (216, 156, 32, 255), (255, 216, 102, 255),
    ),
}

RAINBOW_STRIPE_COLORS: List[RGBA] = [
    (232, 58, 76, 255),
    (255, 158, 44, 255),
    (52, 206, 132, 255),
    (56, 174, 255, 255),
    (168, 84, 244, 255),
]


def pack_named_atlas(
    atlas_id: str,
    sprites: List[Tuple[str, Image.Image, Tuple[float, float]]],
    atlas_w: int = 1024,
    version: int = 3,
) -> Tuple[Image.Image, dict]:
    ordered = sorted(sprites, key=lambda s: (-s[1].height, -s[1].width, s[0]))
    pad = 2
    x = pad
    y = pad
    row_h = 0
    placements = []

    for name, img, anchor in ordered:
        w, h = img.size
        if x + w + pad > atlas_w:
            x = pad
            y += row_h + pad
            row_h = 0
        placements.append((name, img, x, y, anchor))
        x += w + pad
        row_h = max(row_h, h)

    raw_h = y + row_h + pad
    atlas_h = 1
    while atlas_h < raw_h:
        atlas_h <<= 1

    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames = {}
    for name, img, px, py, anchor in placements:
        sheet.paste(img, (px, py))
        frames[name] = {
            "x": px,
            "y": py,
            "w": img.width,
            "h": img.height,
            "anchorX": anchor[0],
            "anchorY": anchor[1],
        }

    manifest = {
        "id": atlas_id,
        "version": version,
        "image": f"{atlas_id}.webp",
        "width": atlas_w,
        "height": atlas_h,
        "logicalWidth": 480,
        "logicalHeight": 270,
        "frames": frames,
    }
    return sheet, manifest


def build_colored_spark(core: RGBA, mid: RGBA, outer: RGBA) -> Image.Image:
    img = Image.new("RGBA", (12, 12), (0, 0, 0, 0))
    px = img.load()
    cx, cy = 5.5, 5.5
    for y in range(12):
        for x in range(12):
            dx = abs(x - cx)
            dy = abs(y - cy)
            d = math.hypot(dx, dy)
            star = (dx < 1.2 and dy < 5.0) or (dy < 1.2 and dx < 5.0)
            if d < 1.6:
                px[x, y] = core
            elif star and d < 4.2:
                px[x, y] = mid
            elif d < 3.6:
                px[x, y] = outer
    return img


def build_all_phase2_atlases(helpers: dict, out_dir: Path) -> None:
    PixelCanvas = helpers["PixelCanvas"]
    pick_ramp = helpers["pick_ramp"]
    lerp_rgba = helpers["lerp_rgba"]
    hash2 = helpers["hash2"]
    clamp = helpers["clamp"]
    STONE_RAMP = helpers["STONE_RAMP"]
    GOLD_RAMP = helpers["GOLD_RAMP"]
    CYAN_RUNE_RAMP = helpers["CYAN_RUNE_RAMP"]
    VIOLET_DRAGON_RAMP = helpers["VIOLET_DRAGON_RAMP"]
    STEEL_RAMP = helpers["STEEL_RAMP"]
    FONT_5X7 = helpers["FONT_5X7"]
    build_glyph = helpers["build_glyph"]
    build_white_pixel = helpers["build_white_pixel"]
    build_shadow = helpers["build_shadow"]
    build_player_cape = helpers["build_player_cape"]
    build_player_body = helpers["build_player_body"]
    build_spark = helpers["build_spark"]

    def build_burst_spark(frame: int) -> Image.Image:
        c = PixelCanvas(44, 44)
        cx, cy = 22.0, 22.0
        radii = (7.0, 14.0, 19.0, 12.0)
        inner = (0.0, 4.0, 11.0, 8.0)
        r_out = radii[frame]
        r_in = inner[frame]
        alpha_scale = (0.85, 1.0, 0.92, 0.55)[frame]
        for y in range(44):
            for x in range(44):
                dx = x - cx
                dy = y - cy
                d = math.hypot(dx, dy)
                ang = math.atan2(dy, dx)
                ray = abs(math.cos(ang * 4.0 + frame * 0.35))
                if d <= r_out * (0.65 + 0.38 * ray) and d >= r_in * 0.65:
                    core = d < r_out * 0.48
                    v = 255 if core else 224
                    a = int(clamp((1.0 - (d / (r_out + 2.0)) * 0.55) * alpha_scale) * 245)
                    c.set(x, y, (v, v, v, a))
        return c.img

    def build_burst_celestial(frame: int) -> Image.Image:
        c = PixelCanvas(48, 64)
        widths = (6, 13, 18, 9)
        hw = widths[frame]
        alpha_s = (0.8, 1.0, 0.9, 0.5)[frame]
        for y in range(4, 60):
            ty = (y - 4) / 56.0
            flare = int(hw * (0.65 + 0.55 * math.sin(ty * math.pi)))
            for x in range(24 - flare, 24 + flare + 1):
                dx = abs(x - 24) / max(1.0, float(flare))
                shade = clamp(1.0 - dx * 0.72)
                col = pick_ramp(GOLD_RAMP, shade, x, y, 0.12)
                a = int(clamp((1.0 - dx * 0.6) * alpha_s) * 245)
                c.set(x, y, (col[0], col[1], col[2], a))
        cy = 34 - frame * 3
        for x in range(max(2, 24 - hw - 4), min(46, 24 + hw + 5)):
            c.set(x, cy, (255, 252, 224, int(235 * alpha_s)))
            c.set(x, cy + 1, (255, 224, 128, int(190 * alpha_s)))
        return c.img

    def build_burst_crack(frame: int) -> Image.Image:
        c = PixelCanvas(48, 48)
        scale = (0.65, 1.0, 1.15, 0.85)[frame]
        alpha_s = (0.9, 1.0, 0.85, 0.45)[frame]
        branches = [
            [(24, 24), (16, 14), (8, 8)],
            [(24, 24), (33, 15), (41, 9)],
            [(24, 24), (14, 31), (7, 40)],
            [(24, 24), (34, 33), (42, 41)],
            [(24, 24), (22, 10), (26, 3)],
        ]
        outer_c = (48, 16, 86, int(235 * alpha_s))
        mid_c = (158, 66, 240, int(245 * alpha_s))
        core_c = (236, 206, 255, int(240 * alpha_s))
        for pts in branches:
            scaled = [(int(24 + (px - 24) * scale), int(24 + (py - 24) * scale)) for px, py in pts]
            for i in range(len(scaled) - 1):
                c.fill_line(scaled[i][0], scaled[i][1], scaled[i + 1][0], scaled[i + 1][1], outer_c, 3)
                c.fill_line(scaled[i][0], scaled[i][1], scaled[i + 1][0], scaled[i + 1][1], mid_c, 2)
                if frame <= 2:
                    c.fill_line(scaled[i][0], scaled[i][1], scaled[i + 1][0], scaled[i + 1][1], core_c, 1)
        return c.img

    def build_skilling_hero(skill: str, frame: int) -> Image.Image:
        c = PixelCanvas(48, 56)
        skin = (232, 192, 164, 255)
        skin_hi = (250, 218, 190, 255)
        tunic_map = {
            "woodcutting": LEAF_RAMP,
            "foraging": GRASS_RAMP,
            "milking": CYAN_RUNE_RAMP,
            "smithing": FIRE_RAMP,
            "cheesemaking": GOLD_RAMP,
            "crafting": WOOD_RAMP,
            "tailoring": INDIGO_CLOTH_RAMP,
            "cooking": FIRE_RAMP,
            "brewing": JADE_RAMP,
            "enhancing": VIOLET_DRAGON_RAMP,
            "alchemy": EMERALD_RAMP,
        }
        tunic = tunic_map.get(skill, STEEL_RAMP)
        bob = (0, -1, 1, 0)[frame]
        lean = (-1, -2, 3, 1)[frame]
        stride = (0, 0, 2, 1)[frame]

        for y in range(38 + bob, 51):
            for x in range(15 - stride + lean // 2, 20 - stride + lean // 2):
                c.set(x, y, STONE_RAMP[1 if y < 45 else 2])
            for x in range(23 + stride + lean // 2, 28 + stride + lean // 2):
                c.set(x, y, STONE_RAMP[2 if y < 45 else 3])
        for bx in (15 - stride + lean // 2, 23 + stride + lean // 2):
            for x in range(bx, bx + 6):
                c.set(x, 50, WOOD_RAMP[1])
                c.set(x, 51, WOOD_RAMP[0])

        for y in range(22 + bob, 39 + bob):
            for x in range(15 + lean, 28 + lean):
                shade = clamp(0.62 - (x - (21 + lean)) * 0.045 - (y - 22) * 0.014)
                col = pick_ramp(tunic, shade, x, y, 0.14)
                if skill == "cheesemaking" and 18 + lean <= x <= 26 + lean and y >= 26 + bob:
                    col = (248, 240, 220, 255) if y < 34 + bob else (228, 214, 188, 255)
                if y in (34 + bob, 35 + bob):
                    col = GOLD_RAMP[3] if abs(x - (22 + lean)) <= 1 else WOOD_RAMP[1]
                c.set(x, y, col)

        hx, hy = 21 + lean, 15 + bob
        c.fill_ellipse(hx, hy, 5.5, 5.5, [WOOD_RAMP[1], WOOD_RAMP[2], WOOD_RAMP[3]])
        for y in range(hy - 2, hy + 4):
            for x in range(hx + 1, hx + 6):
                c.set(x, y, skin_hi if y < hy else skin)
        c.set(hx + 4, hy, (26, 22, 36, 255))
        for x in range(hx - 4, hx + 5):
            c.set(x, hy - 3, tunic[min(len(tunic) - 1, 3)])

        hand_offsets = [(28, 28), (24, 18), (33, 30), (30, 32)]
        ax, ay = hand_offsets[frame]
        ax += lean
        ay += bob
        c.fill_line(24 + lean, 25 + bob, ax, ay, tunic[min(len(tunic) - 1, 2)], 2)
        c.fill_ellipse(ax, ay, 2.2, 2.2, [skin, skin_hi])

        if skill == "woodcutting":
            tip = [(ax + 8, ay - 12), (ax - 6, ay - 14), (ax + 12, ay + 4), (ax + 10, ay + 7)][frame]
            c.fill_line(ax - 2, ay + 2, tip[0], tip[1], WOOD_RAMP[3], 2)
            c.fill_ellipse(tip[0], tip[1], 4.5, 3.5, STEEL_RAMP)
            if frame == 2:
                c.fill_line(tip[0] - 2, tip[1] - 9, tip[0] + 2, tip[1] + 2, (235, 252, 255, 220), 1)
        elif skill == "foraging":
            c.fill_ellipse(16 + lean, 34 + bob, 4.5, 4.0, WOOD_RAMP)
            c.fill_ellipse(16 + lean, 31 + bob, 3.5, 2.0, LEAF_RAMP)
            tip = [(ax + 9, ay - 6), (ax + 4, ay - 11), (ax + 12, ay + 3), (ax + 8, ay + 6)][frame]
            c.fill_line(ax, ay, tip[0], tip[1], STEEL_RAMP[4], 2)
            c.fill_line(tip[0], tip[1], tip[0] - 4, tip[1] + 5, STEEL_RAMP[5], 1)
        elif skill == "milking":
            px_p = ax + (2 if frame < 2 else 5)
            py_p = ay + (4 if frame != 1 else 1)
            for y in range(py_p - 4, py_p + 6):
                for x in range(px_p - 4, px_p + 5):
                    c.set(x, y, STEEL_RAMP[3 if x < px_p else 2])
            for x in range(px_p - 3, px_p + 4):
                c.set(x, py_p - 4, (245, 250, 255, 255))
            if frame == 2:
                c.fill_line(px_p + 1, py_p - 11, px_p, py_p - 4, (240, 248, 255, 240), 2)
        elif skill == "smithing":
            tip = [(ax + 6, ay - 12), (ax - 5, ay - 15), (ax + 12, ay + 2), (ax + 9, ay + 5)][frame]
            c.fill_line(ax - 1, ay + 2, tip[0], tip[1], WOOD_RAMP[3], 2)
            c.fill_ellipse(tip[0], tip[1], 5.0, 3.5, STEEL_RAMP)
            c.set(tip[0] + 2, tip[1], GOLD_RAMP[4])
            if frame == 2:
                c.fill_ellipse(tip[0] + 2, tip[1] + 4, 3.0, 2.0, FIRE_RAMP)
        elif skill == "cheesemaking":
            # Wooden cheese curd ladle / slicing knife working smoothly over cheese press
            tip = [(ax + 8, ay - 6), (ax + 4, ay - 11), (ax + 11, ay + 3), (ax + 8, ay + 5)][frame]
            c.fill_line(ax - 1, ay + 1, tip[0], tip[1], WOOD_RAMP[4], 2)
            c.fill_ellipse(tip[0], tip[1], 3.5, 2.4, [WOOD_RAMP[4], WOOD_RAMP[5]])
            c.set(tip[0], tip[1] - 1, (255, 248, 224, 255))
            if frame == 2:
                c.set(tip[0] + 2, tip[1] - 3, (255, 250, 232, 240))
                c.set(tip[0] - 1, tip[1] - 4, (255, 236, 178, 220))
        elif skill == "crafting":
            sx_e = ax + (11 if frame in (0, 2) else 6)
            sy_e = ay + (1 if frame == 2 else -2)
            c.fill_line(ax, ay, sx_e, sy_e, STEEL_RAMP[4], 2)
            for tx in range(ax + 3, sx_e, 2):
                c.set(tx, sy_e + 2, STEEL_RAMP[5])
            if frame == 2:
                c.set(sx_e, sy_e - 3, GOLD_RAMP[4])
                c.set(sx_e - 2, sy_e - 4, WOOD_RAMP[5])
        elif skill == "tailoring":
            tx = ax + (8 if frame == 2 else (4 if frame == 1 else 6))
            ty = ay + (-4 if frame == 1 else (2 if frame == 2 else 0))
            c.fill_line(ax - 2, ay, tx + 3, ty, GOLD_RAMP[4], 2)
            c.fill_line(tx, ty, tx + 6, ty - 6 + frame * 2, INDIGO_CLOTH_RAMP[4], 1)
            c.set(tx + 3, ty, (255, 252, 224, 255))
        elif skill == "cooking":
            px_s = ax + 7
            py_s = ay + (-3 if frame == 1 else (1 if frame == 2 else 0))
            c.fill_line(ax, ay, px_s + 5, py_s, STEEL_RAMP[2], 2)
            c.fill_ellipse(px_s + 3, py_s, 5.5, 2.5, STEEL_RAMP)
            if frame in (1, 2):
                c.fill_ellipse(px_s + 3, py_s - 5, 3.0, 3.0, FIRE_RAMP)
        elif skill == "brewing":
            lx = ax + (8 if frame == 2 else 5)
            ly = ay + (-2 if frame == 1 else 4)
            c.fill_line(ax, ay - 2, lx, ly, GOLD_RAMP[3], 2)
            c.fill_ellipse(lx, ly, 3.2, 2.2, JADE_RAMP)
            if frame in (1, 2):
                c.set(lx, ly - 5, JADE_RAMP[4])
                c.set(lx + 2, ly - 8, (226, 255, 248, 220))
        elif skill == "enhancing":
            tip = [(ax + 6, ay - 13), (ax + 2, ay - 16), (ax + 11, ay - 4), (ax + 8, ay - 1)][frame]
            c.fill_line(ax - 1, ay + 4, tip[0], tip[1], GOLD_RAMP[3], 2)
            c.fill_ellipse(tip[0], tip[1], 4.5, 4.5, VIOLET_DRAGON_RAMP)
            c.fill_ellipse(tip[0], tip[1], 2.5, 2.5, CYAN_RUNE_RAMP)
            if frame in (1, 2):
                c.fill_line(tip[0], tip[1], min(46, tip[0] + 7), max(2, tip[1] - 5), GOLD_RAMP[4], 1)
        elif skill == "alchemy":
            fx = ax + 5
            fy = ay + (-3 if frame == 1 else (1 if frame == 2 else -1))
            c.fill_ellipse(fx, fy, 4.2, 4.5, EMERALD_RAMP)
            c.fill_line(fx + 2, fy - 3, fx + 5, fy - 5, STEEL_RAMP[4], 2)
            if frame == 2:
                c.fill_line(fx + 5, fy - 2, fx + 8, fy + 10, EMERALD_RAMP[4], 2)
                c.set(fx + 7, fy + 6, GOLD_RAMP[4])

        c.apply_selout((16, 14, 28, 255))
        return c.img

    def build_cheese_wedge(tier: str) -> Image.Image:
        """
        1:1 Official MWI triangular Swiss-hole cheese wedge (36x30, crisp 1px dark outline,
        grounded contact shadow, vibrant top rind + light side face with distinct holes / stars).
        """
        top_dark, top_mid, top_hi, side_sh, side_lt, hole_dk, hole_rim = CHEESE_SPECS[tier]
        c = PixelCanvas(36, 30)

        # Top triangular/rhomboid rind face (y: 6..17)
        # Left tip (4, 16) -> back peak (24, 6) -> right corner (32, 13) -> front-right (31, 16)
        for y in range(6, 18):
            t_back = (y - 6) / 10.0
            x_left = int(round(24 - 20 * t_back)) if y <= 16 else 4
            if y <= 13:
                x_right = int(round(24 + 8 * ((y - 6) / 7.0)))
            else:
                x_right = 32 - (y - 13) // 2
            for x in range(max(3, x_left), min(33, x_right + 1)):
                if tier == "rainbow":
                    stripe_idx = ((x + y) // 4) % len(RAINBOW_STRIPE_COLORS)
                    col = RAINBOW_STRIPE_COLORS[stripe_idx]
                    if y <= 8 or x <= x_left + 1:
                        col = lerp_rgba(col, (255, 255, 255, 255), 0.25)
                    c.set(x, y, col)
                else:
                    if y <= 8 or x <= x_left + 1:
                        col = top_hi
                    elif y >= 15 or x >= x_right - 2:
                        col = top_dark
                    else:
                        col = top_mid
                    c.set(x, y, col)

        # Front/side cut face (y: 16..26, x: 4..31)
        for y in range(16, 27):
            x_l = 4 + (1 if y > 24 else 0)
            x_r = 31 - (1 if y > 24 else 0)
            for x in range(x_l, x_r + 1):
                if y == 16:
                    col = top_dark
                elif y >= 25 or x >= x_r - 1:
                    col = side_sh
                else:
                    col = side_lt
                c.set(x, y, col)

        if tier == "eternal":
            # Bright golden crescent moon on top twilight-blue face
            gold_hi = (255, 232, 132, 255)
            gold_mid = (255, 206, 76, 255)
            for y in range(8, 16):
                for x in range(15, 25):
                    d_out = math.hypot(x - 19.5, y - 11.5)
                    d_in = math.hypot(x - 21.4, y - 10.8)
                    if d_out <= 3.6 and d_in >= 2.5:
                        c.set(x, y, gold_hi if x < 19 else gold_mid)
            # Golden 4-point stars on periwinkle side face
            for sx, sy, big in ((11, 21, True), (20, 22, False), (26, 20, True)):
                c.set(sx, sy, gold_hi)
                c.set(sx - 1, sy, gold_mid)
                c.set(sx + 1, sy, gold_mid)
                c.set(sx, sy - 1, gold_mid)
                c.set(sx, sy + 1, gold_mid)
                if big:
                    c.set(sx, sy - 2, (255, 244, 186, 255))
                    c.set(sx, sy + 2, gold_mid)
        else:
            # Distinct circular Swiss cheese holes on side cut face + top edge
            holes = [(11, 21, 2.6), (19, 23, 2.0), (26, 20, 2.3)]
            for idx, (hx, hy, hr) in enumerate(holes):
                h_dk = RAINBOW_STRIPE_COLORS[idx % 5] if tier == "rainbow" else hole_dk
                h_rm = RAINBOW_STRIPE_COLORS[(idx + 2) % 5] if tier == "rainbow" else hole_rim
                for y in range(int(hy - hr - 1), int(hy + hr + 2)):
                    for x in range(int(hx - hr - 1), int(hx + hr + 2)):
                        d = math.hypot(x - hx, y - hy)
                        if d <= hr:
                            c.set(x, y, h_dk if y < hy else h_rm)
            # Small dimple hole on top rind
            for y in range(10, 14):
                for x in range(19, 23):
                    if math.hypot(x - 20.5, y - 11.5) <= 1.6:
                        c.set(x, y, hole_dk)

        c.apply_selout((18, 12, 28, 255))
        # Subtle grounded contact shadow underneath wedge
        for x in range(6, 30):
            c.set(x, 28, (18, 12, 24, 95))
            if 8 <= x <= 28:
                c.set(x, 29, (18, 12, 24, 55))
        return c.img

    def shared_hero_and_ui_sprites() -> List[Tuple[str, Image.Image, Tuple[float, float]]]:
        items: List[Tuple[str, Image.Image, Tuple[float, float]]] = [
            ("hero_shadow", build_shadow(36, 14), (0.5, 0.5)),
            ("hero_cape_0", build_player_cape(0), (0.5, 0.92)),
            ("hero_cape_1", build_player_cape(1), (0.5, 0.92)),
            ("hero_idle_0", build_player_body("idle", 0), (0.5, 0.92)),
            ("hero_idle_1", build_player_body("idle", 1), (0.5, 0.92)),
            ("hero_work_0", build_player_body("attack", 0), (0.5, 0.92)),
            ("hero_work_1", build_player_body("attack", 1), (0.5, 0.92)),
            ("white_px", build_white_pixel(), (0.0, 0.0)),
        ]
        for i in range(4):
            items.append((f"burst_spark_{i}", build_burst_spark(i), (0.5, 0.5)))
        for ch in FONT_5X7:
            items.append((f"glyph_{ch}", build_glyph(ch), (0.0, 0.0)))
        return items

    # ==========================================================================
    # ATLAS 2: ARCANE SANCTUARY v3 (Grand Gothic Starlit Sanctum)
    # ==========================================================================
    def build_sanctum_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        sky_top = (8, 10, 28, 255)
        sky_mid = (20, 18, 56, 255)
        sky_low = (42, 28, 86, 255)
        for y in range(270):
            ty = y / 269.0
            base = lerp_rgba(sky_top, sky_mid, ty * 1.4) if ty < 0.55 else lerp_rgba(sky_mid, sky_low, (ty - 0.55) / 0.45)
            for x in range(480):
                neb = 0.5 + 0.5 * math.sin(x * 0.016 + y * 0.022) * math.cos(y * 0.026 - x * 0.01)
                col = lerp_rgba(base, (76, 48, 146, 255), neb * 0.32 * (1.0 - ty * 0.4))
                c.set(x, y, col)
                if y < 148 and hash2(x, y, 701) > 0.992:
                    c.set(x, y, (238, 244, 255, 255) if hash2(x, y, 709) > 0.4 else (164, 224, 255, 255))

        wall_top = 24
        floor_y = 166
        win_centers = [108, 240, 372]
        # Gothic vaulted ceiling cornice
        for y in range(wall_top):
            for x in range(480):
                arch = abs((x - 240) % 132 - 66)
                shade = clamp(0.24 + (y / 24.0) * 0.14 - (0.08 if arch < 10 else 0.0))
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.16))

        # Back stone wall with 3 tall Gothic stained-glass starlight arches
        for y in range(wall_top, floor_y):
            for x in range(480):
                in_win = False
                for wx in win_centers:
                    dx = abs(x - wx)
                    if dx < 36 and 36 < y < 148:
                        # Pointed Gothic arch top
                        arch_h = 36 + int((dx * dx) / 36.0)
                        if y >= arch_h:
                            in_win = True
                            # Stained-glass tracery & gold border
                            if abs(dx - 34) <= 1 or abs(y - arch_h) <= 1:
                                c.set(x, y, GOLD_RAMP[2])
                                in_win = True
                                break
                            if dx < 2 or abs(dx - 17) < 1 or abs(y - 84) < 2 or abs(y - 118) < 2:
                                in_win = False
                                break
                            # Subtle stained-glass blue/violet tint
                            tint_c = (48, 86, 168, 70) if (dx + y) % 16 < 8 else (92, 54, 166, 60)
                            c.set(x, y, tint_c)
                            break
                if in_win:
                    continue
                row = (y - wall_top) // 14
                bx = (x + (row % 2) * 16) % 32
                by = (y - wall_top) % 14
                mortar = bx == 0 or by == 0
                dist_c = abs(x - 240) / 240.0
                shade = clamp(0.42 - dist_c * 0.18 + (0.07 if by == 1 else 0.0) - (0.16 if mortar else 0.0))
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.16))

        # Carved fluted Gothic stone pillars flanking the arches
        for px_c in (34, 174, 306, 446):
            for y in range(20, floor_y + 4):
                hw = 14 if y < 32 or y > floor_y - 10 else 10
                for x in range(px_c - hw, px_c + hw + 1):
                    flute = ((x - px_c) % 4) == 0 and 32 <= y <= floor_y - 10
                    shade = clamp(0.58 - abs(x - px_c) / (hw + 6.0) - (0.12 if flute else 0.0))
                    c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.14))
                if y in (32, floor_y - 10):
                    for x in range(px_c - 13, px_c + 14):
                        c.set(x, y, GOLD_RAMP[3])

        # Floating rune tablets beside inner pillars
        for rx, ry in ((148, 86), (332, 82)):
            for y in range(ry - 10, ry + 10):
                for x in range(rx - 6, rx + 7):
                    border = x in (rx - 6, rx + 6) or y in (ry - 10, ry + 9)
                    c.set(x, y, GOLD_RAMP[3] if border else STONE_RAMP[1])
            c.fill_line(rx - 2, ry - 5, rx + 2, ry, CYAN_RUNE_RAMP[3], 1)
            c.fill_line(rx + 2, ry, rx - 2, ry + 5, CYAN_RUNE_RAMP[3], 1)

        # Perspective flagstone floor
        for y in range(floor_y, 270):
            ty = (y - floor_y) / max(1, 270 - floor_y)
            for x in range(480):
                px_persp = (x - 240) / (0.65 + ty * 0.85)
                tile_x = int(math.floor(px_persp / 26.0))
                tile_y = int(math.floor(ty * 7.5))
                fx = abs(px_persp / 26.0 - tile_x)
                fy = abs(ty * 7.5 - tile_y)
                grout = fx < 0.05 or fy < 0.07
                shade = clamp(0.38 - ty * 0.12 + ((tile_x + tile_y) & 1) * 0.05 - (0.16 if grout else 0.0))
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.14))

        # Cool-blue diagonal moonlight/starlight shafts streaming from the 3 tall stained-glass arches
        for wx in win_centers:
            for y in range(74, 240):
                ty = (y - 74) / 166.0
                cx = wx + int(ty * 24)
                hw = int(22 + ty * 16)
                a = int(clamp((1.0 - ty * 0.72) * 34, 0, 40))
                for x in range(cx - hw, cx + hw):
                    edge = 1.0 - abs(x - cx) / max(1.0, float(hw))
                    if edge > 0.15:
                        c.set(x, y, (116, 186, 255, int(a * edge)))

        return c.img

    def build_sanctum_floor_dais() -> Image.Image:
        c = PixelCanvas(348, 112)
        cx, cy = 174.0, 56.0
        for y in range(112):
            for x in range(348):
                nx = (x - cx) / 166.0
                ny = (y - cy) / 50.0
                d = math.hypot(nx, ny)
                if d <= 1.0:
                    if d > 0.91:
                        shade = clamp(0.76 - ny * 0.25)
                        c.set(x, y, pick_ramp(GOLD_RAMP, shade, x, y, 0.16))
                    elif d > 0.85:
                        c.set(x, y, pick_ramp(VIOLET_DRAGON_RAMP, 0.58, x, y, 0.16))
                    else:
                        ang = math.atan2(ny, nx)
                        ring = abs(d - 0.62) < 0.032 or abs(d - 0.36) < 0.028
                        spoke = abs(math.sin(ang * 6.0)) < 0.035 and d > 0.36
                        if ring or spoke:
                            c.set(x, y, pick_ramp(GOLD_RAMP if abs(d - 0.62) < 0.032 else CYAN_RUNE_RAMP, 0.72, x, y, 0.14))
                        else:
                            shade = clamp(0.34 + (1.0 - d) * 0.26)
                            c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.16))
        c.apply_selout()
        return c.img

    def build_sanctum_rune_ring() -> Image.Image:
        c = PixelCanvas(196, 82)
        cx, cy = 98.0, 41.0
        for y in range(82):
            for x in range(196):
                nx = (x - cx) / 88.0
                ny = (y - cy) / 35.0
                d = math.hypot(nx, ny)
                ang = math.atan2(ny, nx)
                r1 = abs(d - 0.90) < 0.042 and (math.sin(ang * 12.0) > -0.25)
                r2 = abs(d - 0.62) < 0.036
                r3 = abs(d - 0.36) < 0.032 and (math.cos(ang * 6.0) > 0.0)
                if r1 or r2 or r3:
                    c.set(x, y, (232, 212, 255, 224))
        return c.img

    def build_enhancing_altar() -> Image.Image:
        c = PixelCanvas(100, 90)
        for y in range(62, 84):
            w_half = 40 if y > 74 else 32
            for x in range(50 - w_half, 50 + w_half):
                shade = clamp(0.52 - abs(x - 50) / 54.0 - (y - 62) * 0.012)
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.16))
        for x in range(20, 80):
            c.set(x, 62, GOLD_RAMP[4])
            c.set(x, 63, GOLD_RAMP[3])
            c.set(x, 74, GOLD_RAMP[3])
        for y in range(34, 62):
            t = (y - 34) / 28.0
            hw = int(30 - 11 * math.sin(t * math.pi))
            for x in range(50 - hw, 50 + hw):
                shade = clamp(0.68 - abs(x - 50) / 36.0 - t * 0.22)
                ramp = GOLD_RAMP if (y < 39 or abs(x - 50) > hw - 3) else VIOLET_DRAGON_RAMP
                c.set(x, y, pick_ramp(ramp, shade, x, y, 0.16))
        c.fill_ellipse(50, 49, 7, 9, CYAN_RUNE_RAMP, (-0.4, -0.7), 0.14)
        for sx in (18, 82):
            for y in range(44, 64):
                for x in range(sx - 3, sx + 4):
                    c.set(x, y, pick_ramp(GOLD_RAMP, 0.65 - abs(x - sx) * 0.12, x, y, 0.12))
            c.fill_ellipse(sx, 41, 4, 6, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_levitating_item(frame: int) -> Image.Image:
        """Levitating faceted crystal prism relic pulsing over the Enhancement Altar."""
        c = PixelCanvas(52, 52)
        halo_r = 19 if frame == 0 else 21
        for y in range(52):
            for x in range(52):
                d = math.hypot(x - 26, y - 26)
                if abs(d - halo_r) < 1.5:
                    c.set(x, y, (255, 230, 140, 195))
                elif d < halo_r - 2:
                    a = int(66 * (1.0 - d / halo_r))
                    c.set(x, y, (186, 146, 255, a))
        # Faceted diamond crystal relic with golden filigree frame
        for y in range(9, 43):
            dy = abs(y - 26)
            hw = max(1, int((17 - dy) * 0.72))
            for x in range(26 - hw, 26 + hw + 1):
                dx = x - 26
                if abs(dx) >= hw - 1 or dy == 16:
                    c.set(x, y, GOLD_RAMP[4 if y < 26 else 3])
                else:
                    facet = 0.85 if (dx < 0 and y < 26) else (0.62 if dx >= 0 and y < 26 else 0.44)
                    c.set(x, y, pick_ramp(STEEL_RAMP, facet, x, y, 0.12))
        c.fill_ellipse(26, 25, 4, 6, CYAN_RUNE_RAMP)
        c.set(25, 22, (255, 255, 255, 255))
        c.apply_selout()
        return c.img

    def build_alchemy_cauldron() -> Image.Image:
        c = PixelCanvas(92, 82)
        c.fill_ellipse(46, 72, 26, 7, FIRE_RAMP)
        c.fill_ellipse(46, 51, 30, 22, STONE_RAMP, (-0.5, -0.6), 0.18)
        # Ornate copper-gold band around cauldron belly
        for y in range(47, 53):
            for x in range(18, 74):
                if ((x - 46) / 30.0) ** 2 + ((y - 51) / 22.0) ** 2 <= 0.96:
                    c.set(x, y, pick_ramp(COPPER_RAMP, 0.7 - abs(x - 46) / 42.0, x, y, 0.12))
        for y in range(28, 35):
            for x in range(16, 76):
                if abs(x - 46) <= 29:
                    shade = clamp(0.76 - abs(x - 46) / 38.0)
                    c.set(x, y, pick_ramp(GOLD_RAMP, shade, x, y, 0.14))
        c.fill_ellipse(46, 30, 24, 6, EMERALD_RAMP, (-0.3, -0.8), 0.14)
        c.fill_ellipse(37, 28, 4, 3, EMERALD_RAMP)
        c.fill_ellipse(54, 27, 5, 4, EMERALD_RAMP)
        c.apply_selout()
        return c.img

    def build_potion_shelf() -> Image.Image:
        c = PixelCanvas(62, 94)
        for y in range(8, 90):
            for x in range(6, 56):
                border = x < 10 or x >= 52 or y < 12 or y >= 86 or (y in (35, 36, 60, 61))
                if border:
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.48 + (0.14 if y in (12, 35, 60) else 0.0), x, y, 0.16))
                else:
                    c.set(x, y, (20, 14, 30, 255))
        ramps = [EMERALD_RAMP, CYAN_RUNE_RAMP, FIRE_RAMP, VIOLET_DRAGON_RAMP, GOLD_RAMP]
        for row_i, sy in enumerate((34, 59, 85)):
            for col_i, fx in enumerate((16, 26, 36, 46)):
                ramp = ramps[(row_i * 3 + col_i) % len(ramps)]
                c.fill_ellipse(fx, sy - 7, 4, 6, ramp)
                c.set(fx - 1, sy - 9, (255, 255, 255, 230))
                for ny in range(sy - 15, sy - 11):
                    c.set(fx, ny, STEEL_RAMP[4])
                    c.set(fx - 1, ny, STEEL_RAMP[3])
        c.apply_selout()
        return c.img

    def build_labyrinth_portal() -> Image.Image:
        c = PixelCanvas(118, 124)
        cx, cy = 59.0, 68.0
        for y in range(10, 118):
            for x in range(10, 108):
                nx = (x - cx) / 46.0
                ny = (y - cy) / 54.0
                d = math.hypot(nx, ny) if y < 68 else abs(nx)
                if d <= 1.0 and d >= 0.66:
                    shade = clamp(0.55 - nx * 0.22 - ny * 0.18 + (hash2(x // 2, y // 2, 411) - 0.5) * 0.10)
                    c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.18))
                elif d < 0.66:
                    ang = math.atan2(ny, nx)
                    swirl = 0.5 + 0.5 * math.sin(ang * 3.0 + d * 10.0)
                    ramp = CYAN_RUNE_RAMP if d < 0.34 else VIOLET_DRAGON_RAMP
                    c.set(x, y, pick_ramp(ramp, clamp(0.35 + swirl * 0.55), x, y, 0.14))
        for ry in (36, 54, 72, 90):
            c.fill_ellipse(21, ry, 2, 3, CYAN_RUNE_RAMP)
            c.fill_ellipse(97, ry, 2, 3, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_blue_torch(frame: int) -> Image.Image:
        c = PixelCanvas(28, 56)
        for y in range(22, 52):
            hw = 6 if y > 46 else (7 if y < 28 else 2)
            for x in range(14 - hw, 14 + hw):
                ramp = GOLD_RAMP if y in (23, 24, 47) else STEEL_RAMP
                c.set(x, y, pick_ramp(ramp, 0.52 - abs(x - 14) * 0.08, x, y, 0.14))
        ox = -1 if frame == 0 else 1
        c.fill_ellipse(14 + ox, 15, 6, 8, FIRE_RAMP)
        c.fill_ellipse(14, 17, 3, 5, [FIRE_RAMP[3], FIRE_RAMP[4]])
        c.apply_selout()
        return c.img

    def build_lightning_arc(frame: int) -> Image.Image:
        c = PixelCanvas(44, 64)
        pts = [(22, 2), (16, 18), (28, 30), (14, 46), (24, 60)] if frame == 0 else [(20, 2), (30, 16), (16, 32), (28, 48), (18, 60)]
        for i in range(len(pts) - 1):
            c.fill_line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], (255, 232, 146, 240), 2)
            c.fill_line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], (255, 255, 255, 255), 1)
        return c.img

    def build_bubble() -> Image.Image:
        c = PixelCanvas(12, 12)
        # Neutral luminous bubble so alchemyMode tint (gold/violet/emerald) shines cleanly
        c.fill_ellipse(6, 6, 4, 4, [(148, 172, 176, 220), (206, 226, 232, 240), (244, 252, 255, 255)])
        c.set(4, 4, (255, 255, 255, 255))
        return c.img

    arcane_sprites = shared_hero_and_ui_sprites() + [
        *(
            (f"hero_{sk}_{i}", build_skilling_hero(sk, i), (0.5, 0.92))
            for sk in ("enhancing", "alchemy")
            for i in range(4)
        ),
        *((f"burst_celestial_{i}", build_burst_celestial(i), (0.5, 0.85)) for i in range(4)),
        *((f"burst_crack_{i}", build_burst_crack(i), (0.5, 0.5)) for i in range(4)),
        ("backdrop_sanctum", build_sanctum_backdrop(), (0.0, 0.0)),
        ("sanctum_floor", build_sanctum_floor_dais(), (0.5, 0.5)),
        ("sanctum_rune_ring", build_sanctum_rune_ring(), (0.5, 0.5)),
        ("altar_enhancing", build_enhancing_altar(), (0.5, 0.88)),
        ("item_levitate_0", build_levitating_item(0), (0.5, 0.5)),
        ("item_levitate_1", build_levitating_item(1), (0.5, 0.5)),
        ("cauldron_alchemy", build_alchemy_cauldron(), (0.5, 0.88)),
        ("shelf_potions", build_potion_shelf(), (0.5, 0.92)),
        ("portal_labyrinth", build_labyrinth_portal(), (0.5, 0.90)),
        ("torch_blue_0", build_blue_torch(0), (0.5, 0.92)),
        ("torch_blue_1", build_blue_torch(1), (0.5, 0.92)),
        ("lightning_arc_0", build_lightning_arc(0), (0.5, 0.5)),
        ("lightning_arc_1", build_lightning_arc(1), (0.5, 0.5)),
        ("bubble_emerald", build_bubble(), (0.5, 0.5)),
        ("spark_gold", build_spark("gold"), (0.5, 0.5)),
        ("spark_cyan", build_spark("cyan"), (0.5, 0.5)),
        ("spark_violet", build_colored_spark((255, 236, 255, 255), (204, 132, 255, 240), (128, 56, 212, 165)), (0.5, 0.5)),
        ("spark_emerald", build_colored_spark((236, 255, 244, 255), (96, 238, 162, 240), (32, 152, 92, 165)), (0.5, 0.5)),
    ]

    # ==========================================================================
    # ATLAS 3: INDOOR WORKSHOP v3 (Cozy Hi-Bit Artisan Workshop + 8 Cheeses)
    # ==========================================================================
    def build_workshop_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        wall_bottom = 158

        # Warm plaster & half-timbered artisan wall (NO uniform gray dots!)
        for y in range(wall_bottom):
            for x in range(480):
                if y < 24:
                    # Timber ceiling rafters with warm depth
                    rafter = (x % 72) < 12 or y < 7 or y in (22, 23)
                    shade = 0.34 if rafter else 0.14
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.12))
                    continue
                # Stone chimney hearth on left (x: 36..134)
                if 36 <= x <= 134:
                    row = y // 10
                    bx = (x + (row % 2) * 11) % 22
                    by = y % 10
                    mortar = bx == 0 or by == 0
                    # Arched fireplace opening (x: 56..114, y: 108..158)
                    in_firebox = False
                    if 56 <= x <= 114 and y >= 106:
                        dx = abs(x - 85)
                        if y >= 120 or (dx * dx + (y - 120) * (y - 120) <= 29 * 29):
                            in_firebox = True
                    if in_firebox:
                        soot = clamp((y - 106) / 52.0)
                        c.set(x, y, lerp_rgba((16, 10, 14, 255), (36, 18, 16, 255), soot))
                    else:
                        warm_glow = clamp(1.0 - math.hypot(x - 85, y - 134) / 72.0) * 0.16
                        shade = clamp(0.46 - abs(x - 85) * 0.003 + warm_glow - (0.16 if mortar else 0.0))
                        c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.14))
                    continue
                # Arched starry night window (x: 326..406, y: 44..116)
                if 326 <= x <= 406 and 44 <= y <= 116:
                    dx = abs(x - 366)
                    in_pane = y > 72 or (dx * dx + (y - 72) * (y - 72) <= 38 * 38)
                    if in_pane:
                        mullion = dx < 2 or abs(y - 84) < 2 or abs(dx - 38) < 3 or y > 113
                        if mullion:
                            c.set(x, y, WOOD_RAMP[2])
                        else:
                            col = lerp_rgba((12, 18, 48, 255), (32, 52, 102, 255), (y - 44) / 72.0)
                            if hash2(x, y, 613) > 0.986:
                                col = (234, 242, 255, 255)
                            c.set(x, y, col)
                        continue
                # Wooden wainscoting lower wall (y > 116)
                if y > 116:
                    plank = (x % 18) == 0
                    shade = clamp(0.44 - (0.14 if plank else 0.0) - (y - 116) * 0.003)
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.12))
                else:
                    # Timber structural posts & diagonal braces
                    post = (x % 116) < 10
                    if post:
                        c.set(x, y, pick_ramp(WOOD_RAMP, 0.36 - (x % 116) * 0.015, x, y, 0.12))
                    else:
                        warm_l = clamp(1.0 - abs(x - 210) / 260.0) * 0.22
                        shade = clamp(0.38 + warm_l - (y - 24) * 0.0012)
                        c.set(x, y, pick_ramp(PLASTER_RAMP, shade, x, y, 0.14))

        # Crescent moon visible inside arched window
        for y in range(52, 66):
            for x in range(374, 388):
                if math.hypot(x - 381, y - 59) <= 5.5 and math.hypot(x - 384, y - 58) >= 4.5:
                    c.set(x, y, (248, 244, 212, 255))

        # Thick oak fireplace mantel + candles & amber bottles + hanging black iron cauldron
        for y in range(96, 104):
            for x in range(32, 138):
                c.set(x, y, WOOD_RAMP[4 if y < 99 else (3 if y < 102 else 1)])
        # Mantel bottles & candles
        for bx, bh, ramp in ((44, 12, EMERALD_RAMP), (56, 10, COPPER_RAMP), (114, 11, JADE_RAMP)):
            for y in range(96 - bh, 96):
                for x in range(bx - 3, bx + 4):
                    c.set(x, y, ramp[2 if x < bx else 1])
            c.set(bx, 96 - bh - 1, STEEL_RAMP[4])
        for cx in (72, 98):
            for y in range(88, 96):
                c.set(cx, y, (246, 236, 212, 255))
                c.set(cx + 1, y, (224, 208, 178, 255))
            c.set(cx, 86, FIRE_RAMP[4])
            c.set(cx, 87, FIRE_RAMP[3])
        # Hanging iron cauldron inside hearth opening
        c.fill_line(85, 106, 85, 124, STEEL_RAMP[1], 1)
        c.fill_ellipse(85, 130, 10, 8, [STONE_RAMP[0], STONE_RAMP[1], STONE_RAMP[2]])

        # Hanging warm ceiling lantern (center-left)
        c.fill_line(214, 22, 214, 38, STEEL_RAMP[2], 1)
        c.fill_ellipse(214, 44, 7, 8, FIRE_RAMP)
        for x in range(208, 221):
            c.set(x, 38, STEEL_RAMP[1])
            c.set(x, 51, STEEL_RAMP[1])

        # Wainscoting rail
        for x in range(480):
            if not (36 <= x <= 134):
                c.set(x, 116, WOOD_RAMP[4])
                c.set(x, 117, WOOD_RAMP[2])

        # Hand-crafted staggered wooden floor planks with grain & occasional knots
        for y in range(wall_bottom, 270):
            ty = (y - wall_bottom) / max(1, 270 - wall_bottom)
            plank_row = (y - wall_bottom) // 13
            local_y = (y - wall_bottom) % 13
            for x in range(480):
                seam_y = local_y == 0
                seam_x = ((x + plank_row * 43) % 84) == 0
                grain = 0.04 * math.sin((x + plank_row * 17) * 0.08 + local_y * 0.5)
                warmth = 0.54 - abs(x - 210) / 560.0 - ty * 0.14 + grain
                shade = clamp(warmth - (0.20 if seam_y or seam_x else 0.0) + (0.04 if local_y == 1 else 0.0))
                c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.12))

        # Subtle cool-blue moonlight shaft from arched window onto floor
        for y in range(116, 232):
            ty = (y - 116) / 116.0
            cx = 366 - int(ty * 46)
            hw = int(28 + ty * 18)
            a = int(clamp((1.0 - ty * 0.65) * 32, 0, 36))
            for x in range(cx - hw, cx + hw):
                edge = 1.0 - abs(x - cx) / max(1.0, float(hw))
                if edge > 0.15:
                    c.set(x, y, (118, 178, 255, int(a * edge)))

        # Rich woven Persian-style rug with decorative geometric border, center medallion & tassels
        rx0, rx1, ry0, ry1 = 114, 366, 178, 244
        # Baked rug contact shadow
        for x in range(rx0 - 2, rx1 + 3):
            c.set(x, ry1, (18, 10, 14, 110))
            c.set(x, ry1 + 1, (18, 10, 14, 60))
        for y in range(ry0, ry1):
            for x in range(rx0, rx1):
                dx = abs(x - 240)
                dy = abs(y - 211)
                outer_b = x < rx0 + 6 or x >= rx1 - 6 or y < ry0 + 5 or y >= ry1 - 5
                inner_b = (rx0 + 9 <= x < rx0 + 11 or rx1 - 11 <= x < rx1 - 9 or ry0 + 8 <= y < ry0 + 10 or ry1 - 10 <= y < ry1 - 8)
                if outer_b:
                    pat = ((x // 4) + (y // 4)) & 1
                    c.set(x, y, GOLD_RAMP[3] if pat else RUG_RED_RAMP[0])
                elif inner_b:
                    c.set(x, y, GOLD_RAMP[2])
                else:
                    # Center diamond medallion
                    md = dx / 44.0 + dy / 18.0
                    if md < 1.0:
                        if md > 0.84:
                            c.set(x, y, GOLD_RAMP[3])
                        elif md < 0.36:
                            c.set(x, y, GOLD_RAMP[2])
                        else:
                            c.set(x, y, INDIGO_CLOTH_RAMP[1])
                    else:
                        weave = 1 if ((x + y * 2) % 6 == 0) else 2
                        c.set(x, y, RUG_RED_RAMP[weave])
        # Corner/edge cream fringe tassels
        for y in range(ry0 + 2, ry1 - 2, 3):
            for tx in range(rx0 - 5, rx0):
                c.set(tx, y, (226, 210, 174, 255))
            for tx in range(rx1, rx1 + 5):
                c.set(tx, y, (226, 210, 174, 255))

        return c.img

    def build_hearth_fire(frame: int) -> Image.Image:
        c = PixelCanvas(48, 46)
        # Charred firewood logs & ember bed
        c.fill_ellipse(24, 39, 16, 4, [FIRE_RAMP[0], FIRE_RAMP[1]])
        c.fill_line(10, 39, 36, 35, WOOD_RAMP[1], 4)
        c.fill_line(12, 35, 38, 40, WOOD_RAMP[2], 4)
        # Layered crackling pixel flame tongues (NO round blob!)
        sway = -2 if frame == 0 else 2
        tongues = [
            (24 + sway, 36, 10, 24),
            (16 - sway // 2, 36, 6, 16),
            (32 + sway // 2, 36, 6, 18),
        ]
        for tx, base_y, hw, fh in tongues:
            for dy in range(fh):
                t = dy / max(1.0, float(fh))
                w = max(1, int(hw * (1.0 - t) * (0.85 + 0.25 * math.sin(t * 7.0 + frame))))
                cx = tx + int(math.sin(t * 4.5 + frame * 1.8) * 2.5)
                y = base_y - dy
                for x in range(cx - w, cx + w + 1):
                    edge = abs(x - cx) / max(1.0, float(w))
                    shade = clamp(1.0 - t * 0.55 - edge * 0.45)
                    c.set(x, y, pick_ramp(FIRE_RAMP, shade, x, y, 0.08))
        return c.img

    def build_station_cheese_press() -> Image.Image:
        """v4 Rich wooden cheese press with oak aging barrels, brass bands, copper curding vat & cutting board."""
        c = PixelCanvas(112, 84)
        # Sturdy oak dairy table legs & lower shelf
        for lx in (10, 92):
            for y in range(46, 78):
                for x in range(lx, lx + 9):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.44 - (x - lx) * 0.02, x, y, 0.12))
        for y in range(64, 69):
            for x in range(18, 94):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.40, x, y, 0.12))
        # Twin brass-banded oak aging barrels on lower shelf
        for bx in (34, 72):
            c.fill_ellipse(bx, 58, 11, 7, WOOD_RAMP)
            for x in range(bx - 10, bx + 11):
                c.set(x, 55, GOLD_RAMP[3])
                c.set(x, 61, GOLD_RAMP[2])
        # Thick warm oak tabletop with carved front bevel (y: 36..46)
        for y in range(36, 46):
            for x in range(6, 106):
                shade = clamp(0.76 - (y - 36) * 0.036)
                c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.12))
        for x in range(8, 104):
            c.set(x, 36, WOOD_RAMP[5])
            c.set(x, 45, WOOD_RAMP[1])
        # Left side: copper curding vat brimming with creamy milk
        c.fill_ellipse(28, 28, 14, 10, COPPER_RAMP, (-0.45, -0.65), 0.14)
        c.fill_ellipse(28, 21, 12, 4, [(232, 224, 206, 255), (255, 252, 242, 255)])
        c.fill_line(12, 26, 15, 26, GOLD_RAMP[3], 2)
        c.fill_line(41, 26, 44, 26, GOLD_RAMP[3], 2)
        # Right side: wooden threaded cheese-press frame & pale oak cutting board
        for px_f in (52, 96):
            for y in range(10, 37):
                for x in range(px_f, px_f + 4):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.58, x, y, 0.12))
        for y in range(8, 13):
            for x in range(50, 102):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.68 - (y - 8) * 0.05, x, y, 0.12))
        for y in range(3, 19):
            c.set(75, y, STEEL_RAMP[3 if y % 2 == 0 else 2])
            c.set(76, y, STEEL_RAMP[4 if y % 2 == 0 else 2])
        c.fill_line(64, 4, 87, 4, GOLD_RAMP[3], 2)
        # Pale oak cutting board on right tabletop (dedicated cheese anchor!)
        for y in range(33, 37):
            for x in range(56, 95):
                c.set(x, y, WOOD_RAMP[5 if y < 35 else 4])
        c.apply_selout()
        return c.img

    def build_station_cheesesmithing() -> Image.Image:
        """v4 Crisp stone forge hearth with glowing coals, heavy horned steel anvil & quenching bucket."""
        c = PixelCanvas(112, 82)
        # Stone forge masonry base on left (x: 10..56, y: 42..76)
        for y in range(42, 76):
            for x in range(10, 56):
                brick = ((x + (y // 7) * 7) % 14 == 0) or (y % 7 == 0)
                shade = clamp(0.50 - abs(x - 33) / 48.0 - (0.12 if brick else 0.0))
                c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.14))
        # Arched forge coal firebox & glowing ember bed on top
        c.fill_ellipse(33, 38, 15, 7, FIRE_RAMP)
        c.fill_ellipse(33, 36, 10, 4, [FIRE_RAMP[2], FIRE_RAMP[3], FIRE_RAMP[4]])
        # Chimney hood lip behind coals
        for y in range(28, 34):
            for x in range(16, 50):
                c.set(x, y, pick_ramp(STEEL_RAMP, 0.32 - (y - 28) * 0.03, x, y, 0.10))
        # Oak stump + heavy horned dark-steel anvil on right (x: 56..102)
        for y in range(52, 76):
            for x in range(64, 92):
                grain = 0.06 if (x % 4 == 0) else 0.0
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.44 - abs(x - 78) * 0.015 - grain, x, y, 0.12))
        for x in range(64, 92):
            c.set(x, 60, STEEL_RAMP[2])
            c.set(x, 68, STEEL_RAMP[2])
        # Horned steel anvil body & flat striking face (y: 34..52)
        for y in range(34, 53):
            if y < 40:
                x0, x1 = 56, 100 - (y - 34)
            elif y < 46:
                x0, x1 = 68, 88
            else:
                x0, x1 = 62, 94
            for x in range(x0, x1 + 1):
                shade = clamp(0.68 - (y - 34) * 0.022 - abs(x - 76) * 0.008)
                c.set(x, y, pick_ramp(STEEL_RAMP, shade, x, y, 0.10))
        for x in range(58, 98):
            c.set(x, 34, STEEL_RAMP[5])
        # Quenching water bucket beside anvil
        c.fill_ellipse(54, 68, 7, 7, WOOD_RAMP)
        c.fill_ellipse(54, 63, 6, 2, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_station_crafting() -> Image.Image:
        """v4 Detailed carpenter's bench with wood vise, hanging saw/plane rack, plank stack & resting mat."""
        c = PixelCanvas(112, 82)
        # Sturdy workbench legs & lower plank shelf
        for lx in (12, 90):
            for y in range(44, 76):
                for x in range(lx, lx + 9):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.46 - (x - lx) * 0.02, x, y, 0.12))
        for y in range(62, 66):
            for x in range(20, 92):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.42, x, y, 0.12))
        # Stacked seasoned wood planks on lower shelf
        for py_s, shade_s in ((58, 0.64), (54, 0.72), (50, 0.58)):
            for y in range(py_s, py_s + 4):
                for x in range(28, 82):
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade_s - (y - py_s) * 0.05, x, y, 0.10))
        # Thick joinery tabletop (y: 34..44)
        for y in range(34, 44):
            for x in range(6, 106):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.74 - (y - 34) * 0.035, x, y, 0.12))
        for x in range(8, 104):
            c.set(x, 34, WOOD_RAMP[5])
        # Front carpenter's wood vise with iron screw & crossbar (left front)
        for y in range(40, 54):
            for x in range(18, 32):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.56 - (y - 40) * 0.02, x, y, 0.10))
        c.fill_ellipse(25, 48, 3, 3, STEEL_RAMP)
        c.fill_line(19, 48, 31, 48, STEEL_RAMP[4], 1)
        # Hanging saw & hand-plane tool rack on right leg
        for y in range(45, 63):
            for x in range(95, 101):
                c.set(x, y, STEEL_RAMP[3 if x < 99 else 4])
        c.fill_ellipse(98, 44, 3, 2, WOOD_RAMP)
        # Blueprint scroll on left benchtop
        for y in range(26, 34):
            for x in range(14, 44):
                c.set(x, y, (230, 218, 186, 255) if y > 27 else (246, 236, 210, 255))
        c.fill_line(18, 30, 40, 30, CYAN_RUNE_RAMP[2], 1)
        c.fill_line(22, 28, 36, 32, CYAN_RUNE_RAMP[1], 1)
        # Dedicated stitched leather resting mat on right benchtop (for target crafted item!)
        for y in range(30, 35):
            for x in range(56, 98):
                border = y in (30, 34) or x in (56, 97)
                c.set(x, y, GOLD_RAMP[3] if border else COPPER_RAMP[1])
        # Fine wood shavings scattered on floor
        for sx, sy in ((24, 74), (34, 76), (52, 75), (68, 77), (80, 74)):
            c.set(sx, sy, WOOD_RAMP[5])
            c.set(sx + 1, sy, WOOD_RAMP[4])
        c.apply_selout()
        return c.img

    def build_station_tailoring() -> Image.Image:
        """v4 Ornate wooden loom with taut warp threads, spinning wheel/bobbin, draped silk & display stand."""
        c = PixelCanvas(108, 88)
        # Tall loom frame posts on left-center (x: 14..68)
        for lx in (14, 60):
            for y in range(14, 80):
                for x in range(lx, lx + 6):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.56 - (x - lx) * 0.03, x, y, 0.12))
        for y in (16, 48, 70):
            for x in range(14, 66):
                for dy in range(4):
                    c.set(x, y + dy, pick_ramp(WOOD_RAMP, 0.64 - dy * 0.06, x, y + dy, 0.12))
        # Taut vertical warp threads behind woven silk cloth
        for x in range(22, 58, 3):
            for y in range(20, 48):
                c.set(x, y, (238, 228, 206, 255))
        # Draped luminous indigo/gold silk fabric roll across middle beam
        for y in range(30, 58):
            for x in range(22, 58):
                stripe = (x % 6) == 0
                shade = clamp(0.68 - abs(x - 40) * 0.01 - (y - 30) * 0.008)
                c.set(x, y, pick_ramp(GOLD_RAMP if stripe else INDIGO_CLOTH_RAMP, shade, x, y, 0.10))
        # Spinning wheel / wooden bobbin on left side
        c.fill_ellipse(12, 58, 9, 9, WOOD_RAMP)
        c.fill_ellipse(12, 58, 5, 5, [(24, 18, 32, 255)])
        c.fill_line(4, 58, 20, 58, WOOD_RAMP[4], 1)
        c.fill_line(12, 50, 12, 66, WOOD_RAMP[4], 1)
        c.fill_ellipse(12, 58, 2, 2, GOLD_RAMP)
        # Side tailoring display table & velvet cushion on right (x: 64..102, y: 40..80)
        for lx in (66, 94):
            for y in range(46, 80):
                for x in range(lx, lx + 6):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.48, x, y, 0.12))
        for y in range(42, 48):
            for x in range(62, 104):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.72 - (y - 42) * 0.04, x, y, 0.10))
        # Velvet display cushion for target garment
        for y in range(38, 42):
            for x in range(68, 98):
                c.set(x, y, GOLD_RAMP[3] if y == 41 else INDIGO_CLOTH_RAMP[3 if y == 38 else 2])
        # Colorful thread spools under loom
        for sx, ramp in ((25, FIRE_RAMP), (35, CYAN_RUNE_RAMP), (45, GOLD_RAMP), (55, EMERALD_RAMP)):
            c.fill_ellipse(sx, 67, 3, 4, ramp)
        c.apply_selout()
        return c.img

    def build_station_cooking() -> Image.Image:
        """v4 Brick hearth stove with cast-iron skillet, glowing wood fire, cutting board & serving plate."""
        c = PixelCanvas(112, 84)
        # Warm red-stone brick hearth body (y: 38..78)
        for y in range(38, 78):
            for x in range(8, 104):
                brick = ((x + (y // 6) * 6) % 12 == 0) or (y % 6 == 0)
                warmth = clamp(0.56 - abs(x - 42) * 0.004 - (0.14 if brick else 0.0))
                c.set(x, y, pick_ramp(WARM_STONE_RAMP, warmth, x, y, 0.12))
        # Arched glowing wood-fire oven firebox on left-center
        c.fill_ellipse(38, 62, 16, 11, [(26, 12, 14, 255)])
        c.fill_ellipse(38, 65, 13, 7, FIRE_RAMP)
        c.fill_line(28, 69, 48, 67, WOOD_RAMP[1], 3)
        # Heavy dark-iron stove top plate (y: 34..39)
        for y in range(34, 39):
            for x in range(6, 106):
                c.set(x, y, STEEL_RAMP[3 if y == 34 else (2 if y < 37 else 1)])
        # Cast-iron skillet sizzling over burner (left)
        c.fill_ellipse(34, 30, 16, 6, [STEEL_RAMP[0], STEEL_RAMP[1], STEEL_RAMP[2]])
        c.fill_ellipse(34, 28, 13, 3, [FIRE_RAMP[2], GOLD_RAMP[3], GOLD_RAMP[4]])
        c.fill_line(10, 27, 20, 30, STEEL_RAMP[2], 3)
        # Wooden cutting board + fresh pixel veggies & spice jars (middle)
        for y in range(31, 35):
            for x in range(52, 72):
                c.set(x, y, WOOD_RAMP[4 if y < 33 else 3])
        c.fill_ellipse(57, 29, 3, 2, EMERALD_RAMP)
        c.fill_ellipse(63, 29, 3, 2, FIRE_RAMP)
        c.fill_ellipse(68, 28, 2, 4, GOLD_RAMP)
        # Dedicated white ceramic serving plate on right counter (for target food item!)
        c.fill_ellipse(86, 33, 13, 4, [(192, 198, 214, 255), (236, 240, 248, 255), (255, 255, 255, 255)])
        c.apply_selout()
        return c.img

    def build_station_brewing() -> Image.Image:
        """
        v4 Rich Wooden Tea Counter + Glowing Charcoal Copper Brazier + Simmering Glass/Copper Kettle
        + Stacked Ceramic Teacups & Herb Canisters + Dedicated Wooden Serving Tray (NO teal monolith!).
        """
        c = PixelCanvas(112, 84)
        # 1. Warm carved oak tea counter base with recessed lattice panel & brass corner fittings (y: 40..78)
        for y in range(40, 78):
            for x in range(8, 104):
                frame = x < 14 or x >= 98 or y < 44 or y >= 74 or (52 <= x <= 56)
                if frame:
                    shade = clamp(0.56 - abs(x - 56) * 0.003 - (y - 40) * 0.004)
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.10))
                else:
                    # Subtle wooden lattice tea cabinet doors
                    lattice = ((x + y) % 8 == 0) or ((x - y) % 8 == 0)
                    c.set(x, y, WOOD_RAMP[2 if lattice else 1])
        # Brass corner fittings & drawer handles
        for bx, by in ((10, 42), (100, 42), (10, 74), (100, 74), (32, 56), (76, 56)):
            c.set(bx, by, GOLD_RAMP[3])
            c.set(bx + 1, by, GOLD_RAMP[4])
        # Thick polished warm oak countertop with carved trim (y: 34..42)
        for y in range(34, 42):
            for x in range(5, 107):
                shade = clamp(0.76 - (y - 34) * 0.04)
                c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.10))
        for x in range(7, 105):
            c.set(x, 34, WOOD_RAMP[5])
            c.set(x, 41, WOOD_RAMP[1])

        # 2. Stacked ceramic teacups & jade/amber herb tea canisters on left counter (x: 11..30)
        # Tall jade herb canister
        for y in range(22, 34):
            for x in range(11, 19):
                c.set(x, y, JADE_RAMP[3 if x < 15 else 2])
        for x in range(12, 18):
            c.set(x, 21, WOOD_RAMP[4])  # Wooden lid
            c.set(x, 27, (242, 232, 202, 255))  # Paper label
        # Stacked porcelain ceramic teacups
        for cy_cup in (31, 26):
            for y in range(cy_cup - 2, cy_cup + 3):
                for x in range(21, 28):
                    c.set(x, y, (244, 246, 252, 255) if x < 25 else (204, 214, 228, 255))
            c.set(28, cy_cup, (214, 224, 238, 255))  # Tiny cup handle

        # 3. Glowing Charcoal Copper Brazier (center-left, x: 32..60, y: 26..36)
        c.fill_ellipse(46, 33, 13, 5, COPPER_RAMP)
        # Brazier glowing charcoal vents
        for vx in (39, 44, 49, 53):
            c.set(vx, 33, FIRE_RAMP[3])
            c.set(vx + 1, 33, FIRE_RAMP[4])
            c.set(vx, 34, FIRE_RAMP[2])

        # 4. Simmering Glass & Copper Tea Kettle sitting atop brazier (x: 46, y: 22)
        c.fill_ellipse(46, 23, 11, 8, COPPER_RAMP, (-0.5, -0.6), 0.12)
        # Luminous jade tea visible through glass belly window
        c.fill_ellipse(46, 24, 7, 4, JADE_RAMP)
        for x in range(41, 52):
            c.set(x, 22, JADE_RAMP[4])  # Simmering tea meniscus shimmer
        # Curved copper spout & arched handle + gold lid knob
        c.fill_line(56, 23, 64, 17, COPPER_RAMP[3], 2)
        c.set(65, 16, COPPER_RAMP[4])
        c.fill_line(36, 17, 42, 13, COPPER_RAMP[2], 1)
        c.fill_line(42, 13, 50, 13, COPPER_RAMP[3], 1)
        c.fill_line(50, 13, 56, 17, COPPER_RAMP[2], 1)
        c.fill_ellipse(46, 15, 5, 2, GOLD_RAMP)
        c.set(46, 13, GOLD_RAMP[4])

        # 5. Dedicated Wooden Serving Tray on right counter (x: 66..101, y: 31..36)
        # Dynamic `targetItemHrid` (tea mug) sits naturally right on this tray!
        for y in range(32, 36):
            for x in range(66, 102):
                rim = y == 32 or y == 35 or x in (66, 67, 100, 101)
                c.set(x, y, WOOD_RAMP[5 if y == 32 else 2] if rim else WOOD_RAMP[4])
        # Subtle woven bamboo tea coaster in center of tray
        for x in range(74, 94):
            c.set(x, 33, (232, 218, 178, 255))
            c.set(x, 34, (206, 188, 146, 255))

        c.apply_selout()
        return c.img

    def build_workshop_rack() -> Image.Image:
        """Right-side Aging Cheese & Artisan Shelf stocked with miniature multi-colored Swiss cheeses & oak barrel."""
        c = PixelCanvas(68, 96)
        for y in range(8, 90):
            for x in range(6, 62):
                frame = x < 10 or x >= 58 or y < 12 or y in (36, 37, 60, 61) or y >= 86
                if frame:
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.52, x, y, 0.14))
                else:
                    c.set(x, y, (28, 18, 22, 255))

        # Helper to draw recognizable miniature Swiss cheese wedges on the aging shelves
        def draw_mini_cheese(ox: int, oy: int, tier_name: str) -> None:
            td, tm, th, ss, sl, hd, _ = CHEESE_SPECS[tier_name]
            for dy in range(5):
                for dx in range(12 - dy):
                    c.set(ox + dx + dy // 2, oy - 5 + dy, th if dy == 0 else tm)
            for dy in range(5):
                for dx in range(12):
                    c.set(ox + dx, oy + dy, sl if dy < 4 else ss)
            c.set(ox + 3, oy + 2, hd)
            c.set(ox + 8, oy + 3, hd)

        # Top shelf: Standard, Verdant, Azure mini cheeses
        draw_mini_cheese(13, 30, "standard")
        draw_mini_cheese(29, 30, "verdant")
        draw_mini_cheese(44, 30, "azure")
        # Middle shelf: Burble & Crimson mini cheeses + glowing jar
        draw_mini_cheese(14, 54, "burble")
        draw_mini_cheese(31, 54, "crimson")
        c.fill_ellipse(50, 52, 4, 6, GOLD_RAMP)
        # Bottom shelf: Wooden aging barrel + hanging herb bundle
        c.fill_ellipse(24, 76, 10, 9, WOOD_RAMP)
        for x in range(15, 34):
            c.set(x, 73, STEEL_RAMP[2])
            c.set(x, 79, STEEL_RAMP[2])
        c.fill_ellipse(47, 77, 7, 8, COPPER_RAMP)
        c.apply_selout()
        return c.img

    def build_steam_puff() -> Image.Image:
        c = PixelCanvas(16, 16)
        c.fill_ellipse(8, 8, 6, 5, [(188, 204, 224, 110), (232, 240, 255, 165), (255, 255, 255, 195)])
        return c.img

    workshop_sprites = shared_hero_and_ui_sprites() + [
        *(
            (f"hero_{sk}_{i}", build_skilling_hero(sk, i), (0.5, 0.92))
            for sk in ("smithing", "cheesemaking", "crafting", "tailoring", "cooking", "brewing")
            for i in range(4)
        ),
        *(
            (f"cheese_{tier}", build_cheese_wedge(tier), (0.5, 0.85))
            for tier in ("standard", "verdant", "azure", "burble", "crimson", "rainbow", "holy", "eternal")
        ),
        ("backdrop_workshop", build_workshop_backdrop(), (0.0, 0.0)),
        ("hearth_fire_0", build_hearth_fire(0), (0.5, 0.90)),
        ("hearth_fire_1", build_hearth_fire(1), (0.5, 0.90)),
        ("station_cheese_press", build_station_cheese_press(), (0.5, 0.88)),
        ("station_cheesesmithing", build_station_cheesesmithing(), (0.5, 0.88)),
        ("station_crafting", build_station_crafting(), (0.5, 0.88)),
        ("station_tailoring", build_station_tailoring(), (0.5, 0.88)),
        ("station_cooking", build_station_cooking(), (0.5, 0.88)),
        ("station_brewing", build_station_brewing(), (0.5, 0.88)),
        ("prop_rack", build_workshop_rack(), (0.5, 0.92)),
        ("steam_puff", build_steam_puff(), (0.5, 0.5)),
        ("spark_gold", build_spark("gold"), (0.5, 0.5)),
        ("spark_orange", build_colored_spark((255, 246, 196, 255), (255, 148, 52, 240), (212, 72, 28, 175)), (0.5, 0.5)),
        ("spark_indigo", build_colored_spark((244, 232, 255, 255), (166, 134, 255, 240), (96, 68, 206, 175)), (0.5, 0.5)),
        ("spark_jade", build_colored_spark((236, 255, 250, 255), (96, 232, 208, 240), (36, 154, 144, 175)), (0.5, 0.5)),
    ]

    # ==========================================================================
    # ATLAS 4: WILDS & TOWN v3 (Lush 3/4 Hi-Bit Outdoor Biome, Market & Camp)
    # ==========================================================================
    def build_wilds_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        # Starlit dawn-twilight sky gradient
        for y in range(146):
            ty = y / 145.0
            col = lerp_rgba((16, 24, 58, 255), (72, 114, 156, 255), ty) if ty < 0.72 else lerp_rgba((72, 114, 156, 255), (144, 166, 186, 255), (ty - 0.72) / 0.28)
            for x in range(480):
                c.set(x, y, col)
                if y < 82 and hash2(x, y, 211) > 0.992:
                    c.set(x, y, (238, 246, 255, 255))
        # Soft twilight clouds
        for cx, cy, rx, ry in ((110, 48, 36, 9), (260, 38, 44, 10), (340, 56, 28, 7)):
            c.fill_ellipse(cx, cy, rx, ry, [(86, 114, 156, 130), (142, 172, 204, 150)])
        # Glowing moon
        c.fill_ellipse(402, 42, 14, 14, [(204, 228, 255, 255), (248, 252, 255, 255)])
        # Layer 1: Far distant mountain peaks
        for x in range(480):
            mh1 = int(96 - 24 * math.sin(x * 0.014 + 0.5) - 12 * math.cos(x * 0.038))
            for y in range(mh1, 140):
                c.set(x, y, (34, 46, 78, 255))
        # Layer 2: Closer slate-blue mountain foothills
        for x in range(480):
            mh2 = int(116 - 16 * math.sin(x * 0.021 + 2.1) - 8 * math.cos(x * 0.052))
            for y in range(mh2, 144):
                c.set(x, y, (26, 48, 66, 255))
        # Layer 3: Midground pine/oak treeline silhouette
        for x in range(480):
            th = 128 + int(10 * math.sin(x * 0.09) + 6 * math.cos(x * 0.21))
            for y in range(th, 152):
                c.set(x, y, (20, 52, 54, 255))

        # Rolling lush 3/4 meadow ground (clean layered tone bands, NO flat noisy carpet!)
        for y in range(144, 270):
            ty = (y - 144) / 126.0
            for x in range(480):
                hill = 144 + int(5 * math.sin(x * 0.022))
                if y < hill:
                    continue
                wave = 0.06 * math.sin(x * 0.03 + y * 0.04)
                shade = clamp(0.38 + ty * 0.30 + wave)
                c.set(x, y, pick_ramp(GRASS_RAMP, shade, x, y, 0.14))

        # Winding cobblestone/pebble trail (softly edged warm stone pebbles, NO abrupt black dirt strip!)
        for y in range(178, 270):
            ty = (y - 178) / 92.0
            path_cx = 228 + int(28 * math.sin(ty * 2.8))
            half_w = int(20 + ty * 20)
            for x in range(path_cx - half_w - 3, path_cx + half_w + 4):
                dist = abs(x - path_cx)
                if dist <= half_w:
                    row = (y - 178) // 8
                    peb_x = (x + (row % 2) * 6) % 12
                    peb_y = (y - 178) % 8
                    edge = dist / max(1.0, float(half_w))
                    grout = peb_x == 0 or peb_y == 0
                    shade = clamp(0.64 - edge * 0.18 - (0.14 if grout else 0.0))
                    c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.12))
                elif dist <= half_w + 2 and ((x + y) & 1):
                    c.set(x, y, GRASS_RAMP[2])

        # Wooden pasture fence in midground (y: 152..166)
        for x in range(18, 178):
            c.set(x, 155, WOOD_RAMP[3])
            c.set(x, 156, WOOD_RAMP[2])
            c.set(x, 161, WOOD_RAMP[3])
            c.set(x, 162, WOOD_RAMP[2])
        for px_f in range(22, 180, 26):
            for y in range(150, 167):
                c.set(px_f, y, WOOD_RAMP[4])
                c.set(px_f + 1, y, WOOD_RAMP[3])
                c.set(px_f + 2, y, WOOD_RAMP[1])

        # Wildflowers & glowing mushrooms dotting the meadow
        flower_colors = [(255, 224, 112, 255), (255, 162, 198, 255), (146, 232, 255, 255)]
        for idx, (fx, fy) in enumerate(((56, 186), (92, 214), (138, 196), (344, 182), (398, 206), (432, 228), (116, 242), (368, 244))):
            col = flower_colors[idx % len(flower_colors)]
            c.set(fx, fy, col)
            c.set(fx + 1, fy, col)
            c.set(fx, fy - 1, (255, 255, 255, 255))
            c.set(fx, fy + 1, GRASS_RAMP[1])
        # Glowing mushrooms near right treeline
        for mx, my in ((414, 184), (424, 188), (68, 236)):
            c.set(mx, my + 2, (230, 224, 210, 255))
            c.fill_ellipse(mx, my, 4, 2, CYAN_RUNE_RAMP)

        return c.img

    def build_night_camp_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        for y in range(148):
            ty = y / 147.0
            col = lerp_rgba((8, 10, 26, 255), (22, 30, 62, 255), ty)
            for x in range(480):
                c.set(x, y, col)
                if hash2(x, y, 331) > 0.990:
                    c.set(x, y, (238, 244, 255, 255))
        c.fill_ellipse(92, 42, 13, 13, [(212, 232, 255, 255), (255, 252, 232, 255)])
        for x in range(480):
            tree_h = 120 + int(16 * math.sin(x * 0.07) + 10 * math.cos(x * 0.17))
            for y in range(tree_h, 152):
                c.set(x, y, (14, 24, 34, 255))
        for y in range(148, 270):
            for x in range(480):
                d_camp = math.hypot((x - 240) / 140.0, (y - 204) / 54.0)
                warm = clamp(1.0 - d_camp) * 0.26
                shade = clamp(0.22 + warm)
                c.set(x, y, pick_ramp(GRASS_RAMP, shade, x, y, 0.14))
        # Cozy log seat beside campfire
        for y in range(214, 224):
            for x in range(136, 174):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.48 - (y - 214) * 0.03, x, y, 0.12))
        return c.img

    def build_market_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        for y in range(140):
            ty = y / 139.0
            col = lerp_rgba((18, 16, 46, 255), (68, 42, 84, 255), ty)
            for x in range(480):
                c.set(x, y, col)
                if y < 74 and hash2(x, y, 443) > 0.992:
                    c.set(x, y, (255, 244, 212, 255))
        for bx, bw, bh in ((10, 110, 90), (130, 96, 78), (254, 102, 86), (366, 104, 96)):
            top_y = 148 - bh
            for y in range(top_y, 152):
                for x in range(bx, bx + bw):
                    timber = x in (bx, bx + 1, bx + bw - 1, bx + bw - 2) or y in (top_y, top_y + 1)
                    c.set(x, y, WOOD_RAMP[2] if timber else WARM_STONE_RAMP[2])
            for wx in (bx + 22, bx + bw - 38):
                for y in range(top_y + 24, top_y + 44):
                    for x in range(wx, wx + 16):
                        c.set(x, y, GOLD_RAMP[4])
        for y in range(152, 270):
            for x in range(480):
                row = (y - 152) // 10
                cx = (x + (row % 2) * 8) % 16
                cy = (y - 152) % 10
                grout = cx == 0 or cy == 0
                shade = clamp(0.42 - (0.16 if grout else 0.0))
                c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.14))
        return c.img

    def build_ancient_tree() -> Image.Image:
        """Richly bark-textured towering tree with layered pixel leaf canopy & mossy roots."""
        c = PixelCanvas(136, 156)
        for y in range(74, 146):
            t = (y - 74) / 72.0
            hw = int(15 + t * 15 + 3 * math.sin(y * 0.18))
            for x in range(68 - hw, 68 + hw):
                bark = ((x + int(2 * math.sin(y * 0.25))) % 5) == 0
                shade = clamp(0.58 - abs(x - 68) / (hw + 4.0) - (0.14 if bark else 0.0))
                c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.14))
        # Mossy roots at base
        c.fill_ellipse(54, 142, 10, 5, GRASS_RAMP)
        c.fill_ellipse(82, 143, 10, 4, GRASS_RAMP)
        c.fill_ellipse(68, 108, 3, 7, CYAN_RUNE_RAMP)
        clusters = [
            (68, 44, 44, 30),
            (38, 60, 30, 22),
            (98, 60, 30, 22),
            (54, 28, 28, 20),
            (84, 30, 26, 18),
        ]
        for cx, cy, rx, ry in clusters:
            c.fill_ellipse(cx, cy, rx, ry, LEAF_RAMP, (-0.5, -0.75), 0.20)
        for sx, sy in ((46, 38), (80, 34), (64, 52), (96, 54), (34, 62)):
            c.fill_ellipse(sx, sy, 3, 3, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_stump() -> Image.Image:
        """Cut tree stump with stacked freshly-cut logs beside it."""
        c = PixelCanvas(56, 34)
        for y in range(14, 28):
            hw = 11 + (y - 14) // 3
            for x in range(18 - hw, 18 + hw):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.48 - abs(x - 18) * 0.02, x, y, 0.14))
        c.fill_ellipse(18, 14, 11, 4, GOLD_RAMP)
        # Stacked logs next to stump
        for lx, ly in ((38, 25), (46, 25), (42, 19)):
            c.fill_ellipse(lx, ly, 5, 4, WOOD_RAMP)
            c.fill_ellipse(lx + 2, ly, 3, 3, GOLD_RAMP)
        c.apply_selout()
        return c.img

    def build_sacred_cow(frame: int) -> Image.Image:
        """Expressive pixel MWI Cow next to golden hay bale & brimming milk pail with splashing milk droplets."""
        c = PixelCanvas(104, 70)
        # Golden hay bale behind cow on right
        for y in range(44, 62):
            for x in range(74, 98):
                straw = ((x + y * 3) % 5) == 0
                c.set(x, y, GOLD_RAMP[4 if straw else 3])
        c.fill_line(82, 44, 82, 62, WOOD_RAMP[3], 1)
        c.fill_line(90, 44, 90, 62, WOOD_RAMP[3], 1)

        body_ramp = [(132, 140, 166, 255), (192, 198, 220, 255), (238, 242, 252, 255), (255, 255, 255, 255)]
        for lx in (24, 34, 54, 64):
            for y in range(44, 62):
                for x in range(lx, lx + 5):
                    c.set(x, y, body_ramp[1] if y < 58 else STONE_RAMP[1])
        c.fill_ellipse(45, 36, 26, 15, body_ramp, (-0.4, -0.7), 0.14)
        # Cow spots
        c.fill_ellipse(37, 32, 8, 6, INDIGO_CLOTH_RAMP)
        c.fill_ellipse(56, 37, 7, 5, INDIGO_CLOTH_RAMP)
        # Swishing tail
        tx = 72 if frame == 0 else 74
        c.fill_line(70, 34, tx, 46, body_ramp[2], 2)
        c.fill_ellipse(tx, 47, 3, 3, INDIGO_CLOTH_RAMP)
        # Expressive head, ears, soft pink muzzle & golden horns
        hy = 30 if frame == 0 else 32
        c.fill_ellipse(20, hy, 11, 9, body_ramp)
        c.fill_ellipse(16, hy + 4, 6, 4, [(216, 148, 164, 255), (244, 188, 198, 255)])
        c.fill_line(14, hy - 7, 10, hy - 14, GOLD_RAMP[4], 2)
        c.fill_line(24, hy - 7, 28, hy - 14, GOLD_RAMP[4], 2)
        c.set(15, hy - 1, (22, 22, 40, 255))
        c.set(15, hy - 2, (255, 255, 255, 255))
        # Brimming steel milk pail with splashing milk droplets in front
        for y in range(50, 63):
            for x in range(6, 17):
                c.set(x, y, STEEL_RAMP[3 if x < 11 else 2])
        for x in range(7, 16):
            c.set(x, 50, (250, 252, 255, 255))
        if frame == 1:
            c.set(9, 46, (250, 252, 255, 255))
            c.set(13, 45, (250, 252, 255, 255))
        c.apply_selout()
        return c.img

    def build_starlit_herbs(frame: int) -> Image.Image:
        """Lush layered herb bush, glowing mushroom cluster & berry patch + woven wicker basket."""
        c = PixelCanvas(92, 72)
        c.fill_ellipse(44, 48, 30, 18, LEAF_RAMP, (-0.4, -0.7), 0.18)
        c.fill_ellipse(28, 44, 18, 14, LEAF_RAMP)
        c.fill_ellipse(60, 44, 18, 14, LEAF_RAMP)
        dy = 0 if frame == 0 else -2
        for fx, fy, ramp in ((30, 34 + dy, CYAN_RUNE_RAMP), (46, 28 + dy, GOLD_RAMP), (60, 36 + dy, VIOLET_DRAGON_RAMP)):
            c.fill_ellipse(fx, fy, 6, 6, ramp)
            c.set(fx, fy, (255, 255, 255, 255))
        # Glowing mushrooms & wicker basket in foreground
        for mx, my in ((20, 56), (28, 59)):
            c.set(mx, my + 2, (236, 228, 214, 255))
            c.fill_ellipse(mx, my, 4, 3, FIRE_RAMP)
        for y in range(52, 65):
            for x in range(66, 84):
                weave = ((x + y) & 2) == 0
                c.set(x, y, WOOD_RAMP[4 if weave else 3])
        c.fill_ellipse(75, 51, 8, 3, LEAF_RAMP)
        c.apply_selout()
        return c.img

    def build_market_stall() -> Image.Image:
        c = PixelCanvas(144, 114)
        for px_l in (16, 120):
            for y in range(36, 104):
                for x in range(px_l, px_l + 8):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.5, x, y, 0.14))
        for y in range(66, 104):
            for x in range(16, 128):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.54 - (y - 66) * 0.008, x, y, 0.14))
        for y in range(16, 42):
            for x in range(8, 136):
                stripe = ((x - 8) // 16) % 2 == 0
                ramp = FIRE_RAMP if stripe else GOLD_RAMP
                c.set(x, y, pick_ramp(ramp, 0.72 - (y - 16) * 0.015, x, y, 0.14))
        c.fill_ellipse(42, 62, 10, 6, GOLD_RAMP)
        c.fill_ellipse(72, 60, 8, 8, CYAN_RUNE_RAMP)
        c.fill_ellipse(100, 62, 9, 6, EMERALD_RAMP)
        c.fill_ellipse(24, 48, 5, 7, GOLD_RAMP)
        c.fill_ellipse(120, 48, 5, 7, GOLD_RAMP)
        c.apply_selout()
        return c.img

    def build_campfire(frame: int) -> Image.Image:
        c = PixelCanvas(64, 54)
        for ang_i in range(12):
            ang = (math.pi * 2 * ang_i) / 12.0
            sx = int(32 + math.cos(ang) * 20)
            sy = int(40 + math.sin(ang) * 7)
            c.fill_ellipse(sx, sy, 5, 4, STONE_RAMP)
        c.fill_line(18, 42, 46, 36, WOOD_RAMP[2], 4)
        c.fill_line(18, 36, 46, 42, WOOD_RAMP[3], 4)
        ox = -2 if frame == 0 else 2
        c.fill_ellipse(32 + ox, 26, 11, 14, FIRE_RAMP)
        c.fill_ellipse(32, 30, 6, 8, [FIRE_RAMP[3], FIRE_RAMP[4]])
        c.apply_selout()
        return c.img

    def build_tent() -> Image.Image:
        c = PixelCanvas(96, 72)
        for y in range(14, 66):
            t = (y - 14) / 52.0
            hw = int(6 + t * 40)
            for x in range(48 - hw, 48 + hw):
                if abs(x - 48) < int(10 * t) and y > 36:
                    c.set(x, y, pick_ramp(GOLD_RAMP, 0.65 - abs(x - 48) * 0.04, x, y, 0.14))
                else:
                    shade = clamp(0.58 - abs(x - 48) / 54.0)
                    c.set(x, y, pick_ramp(INDIGO_CLOTH_RAMP, shade, x, y, 0.14))
        c.apply_selout()
        return c.img

    wilds_sprites = shared_hero_and_ui_sprites() + [
        *(
            (f"hero_{sk}_{i}", build_skilling_hero(sk, i), (0.5, 0.92))
            for sk in ("woodcutting", "foraging", "milking")
            for i in range(4)
        ),
        ("backdrop_wilds_day", build_wilds_backdrop(), (0.0, 0.0)),
        ("backdrop_night_camp", build_night_camp_backdrop(), (0.0, 0.0)),
        ("backdrop_market", build_market_backdrop(), (0.0, 0.0)),
        ("prop_tree_ancient", build_ancient_tree(), (0.5, 0.92)),
        ("prop_stump", build_stump(), (0.5, 0.85)),
        ("prop_cow_0", build_sacred_cow(0), (0.5, 0.88)),
        ("prop_cow_1", build_sacred_cow(1), (0.5, 0.88)),
        ("prop_herbs_0", build_starlit_herbs(0), (0.5, 0.88)),
        ("prop_herbs_1", build_starlit_herbs(1), (0.5, 0.88)),
        ("prop_market_stall", build_market_stall(), (0.5, 0.90)),
        ("prop_campfire_0", build_campfire(0), (0.5, 0.88)),
        ("prop_campfire_1", build_campfire(1), (0.5, 0.88)),
        ("prop_tent", build_tent(), (0.5, 0.90)),
        ("spark_gold", build_spark("gold"), (0.5, 0.5)),
        ("spark_cyan", build_spark("cyan"), (0.5, 0.5)),
        ("spark_leaf", build_colored_spark((224, 255, 212, 255), (108, 224, 126, 240), (42, 146, 74, 175)), (0.5, 0.5)),
        ("spark_ember", build_colored_spark((255, 246, 196, 255), (255, 142, 48, 240), (206, 66, 26, 175)), (0.5, 0.5)),
    ]

    for atlas_id, sprite_list, atlas_ver in (
        ("arcane-sanctuary", arcane_sprites, 3),
        ("indoor-workshop", workshop_sprites, 4),
        ("wilds-town", wilds_sprites, 3),
    ):
        sheet, manifest = pack_named_atlas(atlas_id, sprite_list, version=atlas_ver)
        out_webp = out_dir / f"{atlas_id}.webp"
        out_json = out_dir / f"{atlas_id}.json"
        sheet.save(out_webp, format="WEBP", lossless=True, quality=100, method=6)
        out_json.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        webp_kb = os.path.getsize(out_webp) / 1024.0
        print(
            f"[build-atlases] Generated {out_webp} ({sheet.width}x{sheet.height}, "
            f"{webp_kb:.1f} KB, {len(manifest['frames'])} frames) + {out_json}"
        )
