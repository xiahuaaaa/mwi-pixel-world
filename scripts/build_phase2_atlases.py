#!/usr/bin/env python3
"""
Phase 2 Offline Hi-Bit Pixel Art Atlas Builder for MWI Pixel World.

Builds 3 additional lossless RGBA WebP Texture Atlases + JSON manifests
covering all 13 MWI skills + Idle at 480x270 logical resolution (4x integer scale -> 1920x1080):
  1. assets/atlases/arcane-sanctuary.webp + .json  (enhancing, alchemy, labyrinth)
  2. assets/atlases/indoor-workshop.webp  + .json  (cheesesmithing, crafting, tailoring, cooking, brewing)
  3. assets/atlases/wilds-town.webp       + .json  (milking, foraging, woodcutting, market, idle)
"""

from __future__ import annotations

import json
import math
import os
from pathlib import Path
from typing import Callable, Dict, List, Tuple
from PIL import Image

RGBA = Tuple[int, int, int, int]

# Additional hue-shifted Hi-Bit color ramps
WOOD_RAMP: List[RGBA] = [
    (30, 18, 22, 255),
    (56, 32, 28, 255),
    (92, 54, 38, 255),
    (132, 82, 52, 255),
    (174, 118, 72, 255),
    (214, 162, 108, 255),
]

WARM_STONE_RAMP: List[RGBA] = [
    (32, 26, 38, 255),
    (54, 44, 58, 255),
    (82, 68, 82, 255),
    (118, 102, 114, 255),
    (158, 142, 148, 255),
    (196, 182, 182, 255),
]

FIRE_RAMP: List[RGBA] = [
    (128, 26, 22, 255),
    (196, 62, 24, 255),
    (242, 126, 34, 255),
    (255, 194, 68, 255),
    (255, 244, 178, 255),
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
    (28, 74, 58, 255),
    (46, 114, 72, 255),
    (78, 154, 84, 255),
    (126, 194, 102, 255),
    (178, 224, 134, 255),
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


def pack_named_atlas(
    atlas_id: str,
    sprites: List[Tuple[str, Image.Image, Tuple[float, float]]],
    atlas_w: int = 1024,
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
        "version": 1,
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
        for ch in FONT_5X7:
            items.append((f"glyph_{ch}", build_glyph(ch), (0.0, 0.0)))
        return items

    # ==========================================================================
    # ATLAS 2: ARCANE SANCTUARY (enhancing, alchemy, labyrinth)
    # ==========================================================================
    def build_sanctum_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        sky_top = (10, 10, 28, 255)
        sky_mid = (24, 18, 56, 255)
        sky_low = (44, 26, 78, 255)
        for y in range(270):
            ty = y / 269.0
            base = lerp_rgba(sky_top, sky_mid, ty * 1.4) if ty < 0.55 else lerp_rgba(sky_mid, sky_low, (ty - 0.55) / 0.45)
            for x in range(480):
                # Subtle cosmic nebula bands
                neb = 0.5 + 0.5 * math.sin(x * 0.018 + y * 0.025) * math.cos(y * 0.03 - x * 0.01)
                col = lerp_rgba(base, (72, 40, 124, 255), neb * 0.28 * (1.0 - ty * 0.4))
                c.set(x, y, col)
                # Twinkling starfield in upper arches
                if y < 145 and hash2(x, y, 701) > 0.992:
                    star_c = (240, 242, 255, 255) if hash2(x, y, 709) > 0.5 else (188, 218, 255, 255)
                    c.set(x, y, star_c)

        # Gothic stone sanctum back wall with 3 tall arched starlight windows
        wall_top = 28
        floor_y = 166
        win_centers = [110, 240, 370]
        for y in range(wall_top, floor_y):
            for x in range(480):
                in_window = False
                for wx in win_centers:
                    dx = abs(x - wx)
                    if dx < 34 and y > 46 and y < 146:
                        if y > 78 or (dx * dx + (y - 78) * (y - 78) <= 34 * 34):
                            in_window = True
                            # Stained-glass lattice mullions
                            if dx < 2 or abs(y - 96) < 2 or abs(y - 122) < 2:
                                in_window = False
                            break
                if in_window:
                    continue
                # Carved ashlar stone blocks
                row = (y - wall_top) // 12
                bx = (x + (row % 2) * 14) % 28
                by = (y - wall_top) % 12
                mortar = bx == 0 or by == 0
                dist_center = abs(x - 240) / 240.0
                shade = clamp(0.46 - dist_center * 0.20 + (0.08 if by == 1 else 0.0) - (0.18 if mortar else 0.0))
                shade += (hash2(x // 2, y // 2, 811) - 0.5) * 0.08
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.22))

        # Sanctum stone floor with perspective flagstone tiles
        for y in range(floor_y, 270):
            ty = (y - floor_y) / max(1, 270 - floor_y)
            for x in range(480):
                px_persp = (x - 240) / (0.65 + ty * 0.85)
                tile_x = int(math.floor(px_persp / 24.0))
                tile_y = int(math.floor(ty * 8.0))
                fx = abs(px_persp / 24.0 - tile_x)
                fy = abs(ty * 8.0 - tile_y)
                grout = fx < 0.05 or fy < 0.07
                shade = clamp(0.42 - ty * 0.14 + ((tile_x + tile_y) & 1) * 0.06 - (0.18 if grout else 0.0))
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.2))
        return c.img

    def build_sanctum_floor_dais() -> Image.Image:
        c = PixelCanvas(340, 108)
        cx, cy = 170.0, 54.0
        for y in range(108):
            for x in range(340):
                nx = (x - cx) / 162.0
                ny = (y - cy) / 48.0
                d = math.hypot(nx, ny)
                if d <= 1.0:
                    if d > 0.90:
                        shade = clamp(0.75 - ny * 0.25)
                        c.set(x, y, pick_ramp(GOLD_RAMP, shade, x, y, 0.18))
                    elif d > 0.84:
                        c.set(x, y, pick_ramp(VIOLET_DRAGON_RAMP, 0.55, x, y, 0.18))
                    else:
                        ang = math.atan2(ny, nx)
                        ring = abs(d - 0.56) < 0.035 or abs(d - 0.30) < 0.03
                        spoke = abs(math.sin(ang * 4.0)) < 0.04 and d > 0.3
                        if ring or spoke:
                            c.set(x, y, pick_ramp(VIOLET_DRAGON_RAMP, 0.72, x, y, 0.15))
                        else:
                            shade = clamp(0.35 + (1.0 - d) * 0.28 + (hash2(x // 2, y // 2, 919) - 0.5) * 0.1)
                            c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.22))
        c.apply_selout()
        return c.img

    def build_sanctum_rune_ring() -> Image.Image:
        c = PixelCanvas(192, 80)
        cx, cy = 96.0, 40.0
        for y in range(80):
            for x in range(192):
                nx = (x - cx) / 86.0
                ny = (y - cy) / 34.0
                d = math.hypot(nx, ny)
                ang = math.atan2(ny, nx)
                r1 = abs(d - 0.90) < 0.045 and (math.sin(ang * 12.0) > -0.25)
                r2 = abs(d - 0.62) < 0.038
                r3 = abs(d - 0.36) < 0.035 and (math.cos(ang * 6.0) > 0.0)
                if r1 or r2 or r3:
                    c.set(x, y, (226, 200, 255, 220))
        return c.img

    def build_enhancing_altar() -> Image.Image:
        c = PixelCanvas(96, 88)
        # Stepped obsidian-stone pedestal
        for y in range(60, 82):
            w_half = 38 if y > 72 else 30
            for x in range(48 - w_half, 48 + w_half):
                shade = clamp(0.52 - abs(x - 48) / 52.0 - (y - 60) * 0.012)
                c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.18))
        # Golden trim band
        for x in range(20, 76):
            c.set(x, 60, GOLD_RAMP[4])
            c.set(x, 61, GOLD_RAMP[3])
            c.set(x, 72, GOLD_RAMP[3])
        # Celestial anvil / altar body
        for y in range(34, 60):
            t = (y - 34) / 26.0
            hw = int(28 - 10 * math.sin(t * math.pi))
            for x in range(48 - hw, 48 + hw):
                shade = clamp(0.68 - abs(x - 48) / 34.0 - t * 0.22)
                ramp = GOLD_RAMP if (y < 39 or abs(x - 48) > hw - 3) else VIOLET_DRAGON_RAMP
                c.set(x, y, pick_ramp(ramp, shade, x, y, 0.18))
        # Glowing amethyst crystal core in altar front
        c.fill_ellipse(48, 49, 7, 9, CYAN_RUNE_RAMP, (-0.4, -0.7), 0.15)
        # Side floating runes / corner spires
        for sx in (18, 78):
            for y in range(44, 62):
                for x in range(sx - 3, sx + 4):
                    c.set(x, y, pick_ramp(GOLD_RAMP, 0.65 - abs(x - sx) * 0.12, x, y, 0.12))
            c.fill_ellipse(sx, 42, 4, 5, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_levitating_item(frame: int) -> Image.Image:
        """Levitating celestial armor/weapon silhouette pulsing over the Enhancement Altar."""
        c = PixelCanvas(48, 48)
        # Radiant aura halo
        halo_r = 18 if frame == 0 else 20
        for y in range(48):
            for x in range(48):
                d = math.hypot(x - 24, y - 24)
                if abs(d - halo_r) < 1.6:
                    c.set(x, y, (255, 224, 128, 190))
                elif d < halo_r - 2:
                    a = int(68 * (1.0 - d / halo_r))
                    c.set(x, y, (176, 118, 255, a))
        # Ornate celestial tunic / breastplate + sword emblem
        for y in range(12, 36):
            hw = 10 if y < 22 else 8
            if y < 16:
                hw = 12
            for x in range(24 - hw, 24 + hw):
                shade = clamp(0.76 - abs(x - 24) / 14.0 - (y - 12) * 0.015)
                c.set(x, y, pick_ramp(GOLD_RAMP if abs(x - 24) < 3 or y in (13, 25, 34) else STEEL_RAMP, shade, x, y, 0.14))
        c.fill_ellipse(24, 20, 4, 4, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_alchemy_cauldron() -> Image.Image:
        c = PixelCanvas(88, 80)
        # Glowing ember bed underneath
        c.fill_ellipse(44, 70, 24, 7, FIRE_RAMP)
        # Heavy iron cauldron bowl
        c.fill_ellipse(44, 50, 28, 22, STONE_RAMP, (-0.5, -0.6), 0.2)
        # Brass rim & handles
        for y in range(28, 35):
            for x in range(16, 72):
                if abs(x - 44) <= 27:
                    shade = clamp(0.75 - abs(x - 44) / 36.0)
                    c.set(x, y, pick_ramp(GOLD_RAMP, shade, x, y, 0.16))
        # Bubbling emerald potion surface
        c.fill_ellipse(44, 30, 22, 6, EMERALD_RAMP, (-0.3, -0.8), 0.14)
        c.fill_ellipse(36, 28, 4, 3, EMERALD_RAMP)
        c.fill_ellipse(52, 27, 5, 4, EMERALD_RAMP)
        c.apply_selout()
        return c.img

    def build_potion_shelf() -> Image.Image:
        c = PixelCanvas(58, 92)
        # Dark oak cabinet frame
        for y in range(8, 88):
            for x in range(6, 52):
                border = x < 10 or x >= 48 or y < 12 or y >= 84 or (y in (34, 35, 58, 59))
                if border:
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.45 + (0.15 if y in (12, 34, 58) else 0.0), x, y, 0.18))
                else:
                    c.set(x, y, (20, 14, 30, 255))
        # Glowing potion flasks on 3 shelves
        ramps = [EMERALD_RAMP, CYAN_RUNE_RAMP, FIRE_RAMP, VIOLET_DRAGON_RAMP, GOLD_RAMP]
        for row_i, sy in enumerate((33, 57, 83)):
            for col_i, fx in enumerate((16, 26, 36, 44)):
                ramp = ramps[(row_i * 3 + col_i) % len(ramps)]
                c.fill_ellipse(fx, sy - 7, 4, 6, ramp)
                for ny in range(sy - 15, sy - 11):
                    c.set(fx, ny, STEEL_RAMP[4])
                    c.set(fx - 1, ny, STEEL_RAMP[3])
        c.apply_selout()
        return c.img

    def build_labyrinth_portal() -> Image.Image:
        c = PixelCanvas(118, 124)
        cx, cy = 59.0, 68.0
        # Outer carved megalith arch
        for y in range(10, 118):
            for x in range(10, 108):
                nx = (x - cx) / 46.0
                ny = (y - cy) / 54.0
                d = math.hypot(nx, ny) if y < 68 else abs(nx)
                if d <= 1.0 and d >= 0.66:
                    shade = clamp(0.55 - nx * 0.22 - ny * 0.18 + (hash2(x // 2, y // 2, 411) - 0.5) * 0.12)
                    c.set(x, y, pick_ramp(STONE_RAMP, shade, x, y, 0.2))
                elif d < 0.66:
                    # Swirling abyssal portal core
                    ang = math.atan2(ny, nx)
                    swirl = 0.5 + 0.5 * math.sin(ang * 3.0 + d * 10.0)
                    ramp = CYAN_RUNE_RAMP if d < 0.34 else VIOLET_DRAGON_RAMP
                    c.set(x, y, pick_ramp(ramp, clamp(0.35 + swirl * 0.55), x, y, 0.16))
        # Glowing runes along arch pillars
        for ry in (36, 54, 72, 90):
            c.fill_ellipse(21, ry, 2, 3, CYAN_RUNE_RAMP)
            c.fill_ellipse(97, ry, 2, 3, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_blue_torch(frame: int) -> Image.Image:
        c = PixelCanvas(24, 54)
        # Iron brazier stand
        for y in range(22, 50):
            hw = 5 if y > 44 else (6 if y < 28 else 2)
            for x in range(12 - hw, 12 + hw):
                c.set(x, y, pick_ramp(STEEL_RAMP, 0.45 - abs(x - 12) * 0.08, x, y, 0.15))
        # Spectral blue flame
        ox = -1 if frame == 0 else 1
        c.fill_ellipse(12 + ox, 15, 5, 8, CYAN_RUNE_RAMP)
        c.fill_ellipse(12, 17, 3, 5, [CYAN_RUNE_RAMP[3], CYAN_RUNE_RAMP[4]])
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
        c.fill_ellipse(6, 6, 4, 4, EMERALD_RAMP)
        c.set(4, 4, (230, 255, 242, 255))
        return c.img

    arcane_sprites = shared_hero_and_ui_sprites() + [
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
    # ATLAS 3: INDOOR WORKSHOP (cheesesmithing, crafting, tailoring, cooking, brewing)
    # ==========================================================================
    def build_workshop_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        wall_bottom = 158
        # Warm timber & stone wall
        for y in range(wall_bottom):
            for x in range(480):
                # Ceiling rafters at top
                if y < 26:
                    beam = (x % 64) < 10 or y < 8
                    shade = 0.25 if beam else 0.14
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.18))
                    continue
                # Stone chimney hearth on left (x: 40..130)
                if 40 <= x <= 130 and y >= 26:
                    row = y // 10
                    bx = (x + (row % 2) * 10) % 20
                    by = y % 10
                    mortar = bx == 0 or by == 0
                    # Fireplace opening
                    if 58 <= x <= 112 and y >= 108:
                        c.set(x, y, (18, 12, 16, 255))
                    else:
                        shade = clamp(0.45 - abs(x - 85) * 0.004 - (0.16 if mortar else 0.0))
                        c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.2))
                    continue
                # Arched starry window on right (x: 332..412, y: 48..120)
                if 332 <= x <= 412 and 48 <= y <= 120:
                    dx = abs(x - 372)
                    in_pane = y > 72 or (dx * dx + (y - 72) * (y - 72) <= 38 * 38)
                    if in_pane:
                        mullion = dx < 2 or abs(y - 84) < 2 or abs(dx - 38) < 3 or y > 117
                        if mullion:
                            c.set(x, y, WOOD_RAMP[2])
                        else:
                            # Starlit night sky visible outside
                            col = lerp_rgba((14, 18, 46, 255), (34, 46, 92, 255), (y - 48) / 72.0)
                            if hash2(x, y, 613) > 0.985:
                                col = (232, 240, 255, 255)
                            c.set(x, y, col)
                        continue
                # Timber wainscoting + warm plaster/wood planks
                if y > 118:
                    plank = (x % 16) == 0
                    shade = clamp(0.42 - (0.14 if plank else 0.0) + (hash2(x // 4, y // 4, 307) - 0.5) * 0.08)
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.2))
                else:
                    # Timber posts every 110px
                    if (x % 110) < 12:
                        c.set(x, y, pick_ramp(WOOD_RAMP, 0.36, x, y, 0.18))
                    else:
                        shade = clamp(0.48 - abs(x - 240) / 420.0 + (hash2(x // 3, y // 3, 311) - 0.5) * 0.08)
                        c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.22))

        # Horizontal wainscoting rail
        for x in range(480):
            if not (40 <= x <= 130):
                c.set(x, 118, WOOD_RAMP[4])
                c.set(x, 119, WOOD_RAMP[2])

        # Warm wooden plank floor
        for y in range(wall_bottom, 270):
            ty = (y - wall_bottom) / max(1, 270 - wall_bottom)
            for x in range(480):
                plank_row = int((y - wall_bottom) / 14)
                seam_y = (y - wall_bottom) % 14 == 0
                seam_x = ((x + plank_row * 37) % 72) == 0
                warmth = 0.52 - abs(x - 210) / 520.0 - ty * 0.12
                shade = clamp(warmth - (0.18 if seam_y or seam_x else 0.0) + (hash2(x // 4, plank_row, 503) - 0.5) * 0.08)
                c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.22))

        # Cozy woven rug in center of workshop
        for y in range(180, 242):
            for x in range(118, 362):
                border = x < 126 or x >= 354 or y < 186 or y >= 236
                if border:
                    c.set(x, y, GOLD_RAMP[3] if ((x + y) & 2) else GOLD_RAMP[2])
                else:
                    pat = ((x // 8) + (y // 6)) % 2 == 0
                    c.set(x, y, (98, 34, 48, 255) if pat else (76, 26, 40, 255))
        return c.img

    def build_hearth_fire(frame: int) -> Image.Image:
        c = PixelCanvas(48, 46)
        # Logs
        for x in range(8, 40):
            for y in range(36, 42):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.32, x, y, 0.15))
        ox = -2 if frame == 0 else 2
        c.fill_ellipse(24 + ox, 26, 13, 13, FIRE_RAMP)
        c.fill_ellipse(16, 30, 8, 9, FIRE_RAMP)
        c.fill_ellipse(32, 29, 8, 9, FIRE_RAMP)
        c.fill_ellipse(24, 30, 7, 7, [FIRE_RAMP[3], FIRE_RAMP[4]])
        return c.img

    def build_station_cheesesmithing() -> Image.Image:
        c = PixelCanvas(96, 76)
        # Stone forge base + molten golden cheese crucible
        for y in range(44, 70):
            for x in range(12, 84):
                shade = clamp(0.5 - abs(x - 48) / 60.0)
                c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.18))
        # Heavy steel anvil on right
        for y in range(28, 46):
            hw = 22 if y < 35 else 12
            for x in range(58 - hw, 58 + hw):
                c.set(x, y, pick_ramp(STEEL_RAMP, 0.62 - (y - 28) * 0.02, x, y, 0.15))
        # Glowing cheese ingot on anvil
        c.fill_ellipse(56, 26, 10, 5, GOLD_RAMP)
        # Crucible glowing on left
        c.fill_ellipse(26, 38, 12, 8, FIRE_RAMP)
        c.apply_selout()
        return c.img

    def build_station_crafting() -> Image.Image:
        c = PixelCanvas(96, 74)
        # Oak workbench top & sturdy legs
        for y in range(32, 42):
            for x in range(8, 88):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.72 - (y - 32) * 0.03, x, y, 0.16))
        for lx in (14, 74):
            for y in range(42, 70):
                for x in range(lx, lx + 8):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.45, x, y, 0.16))
        # Blueprint scroll + carved bow + toolbox on bench
        for y in range(22, 32):
            for x in range(20, 44):
                c.set(x, y, (226, 214, 182, 255))
        c.fill_line(50, 28, 76, 18, GOLD_RAMP[3], 3)
        c.fill_line(52, 29, 76, 20, STEEL_RAMP[4], 1)
        c.apply_selout()
        return c.img

    def build_station_tailoring() -> Image.Image:
        c = PixelCanvas(96, 84)
        # Tall wooden astral spinning loom frame
        for lx in (14, 74):
            for y in range(12, 78):
                for x in range(lx, lx + 7):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.56, x, y, 0.16))
        for y in (14, 48, 70):
            for x in range(14, 81):
                for dy in range(5):
                    c.set(x, y + dy, pick_ramp(WOOD_RAMP, 0.62 - dy * 0.06, x, y + dy, 0.15))
        # Shimmering indigo-violet woven cloth & golden threads
        for y in range(20, 50):
            for x in range(24, 72):
                stripe = (x % 4) == 0
                c.set(x, y, pick_ramp(GOLD_RAMP if stripe else INDIGO_CLOTH_RAMP, 0.65 - abs(x - 48) * 0.008, x, y, 0.15))
        c.apply_selout()
        return c.img

    def build_station_cooking() -> Image.Image:
        c = PixelCanvas(96, 78)
        # Brick hearth stove body
        for y in range(36, 72):
            for x in range(12, 84):
                brick = ((x + (y // 6) * 6) % 12 == 0) or (y % 6 == 0)
                c.set(x, y, pick_ramp(WARM_STONE_RAMP, 0.52 - (0.14 if brick else 0.0), x, y, 0.18))
        # Glowing oven firebox
        c.fill_ellipse(48, 58, 14, 8, FIRE_RAMP)
        # Iron stove top + simmering copper stew pot
        for x in range(10, 86):
            for y in range(33, 38):
                c.set(x, y, STEEL_RAMP[2])
        c.fill_ellipse(44, 24, 18, 12, GOLD_RAMP, (-0.5, -0.6), 0.18)
        c.fill_ellipse(44, 16, 15, 4, FIRE_RAMP)
        # Spice jar on right
        c.fill_ellipse(72, 26, 6, 7, EMERALD_RAMP)
        c.apply_selout()
        return c.img

    def build_station_brewing() -> Image.Image:
        c = PixelCanvas(92, 78)
        # Jade-inlaid ceramic tea kiln
        for y in range(34, 72):
            hw = 28 if y > 44 else 22
            for x in range(46 - hw, 46 + hw):
                shade = clamp(0.62 - abs(x - 46) / 38.0)
                c.set(x, y, pick_ramp(JADE_RAMP, shade, x, y, 0.18))
        # Glowing firebox slot
        c.fill_ellipse(46, 58, 11, 6, FIRE_RAMP)
        # Copper/jade kettle on top
        c.fill_ellipse(46, 26, 14, 10, GOLD_RAMP)
        c.fill_line(58, 24, 68, 18, GOLD_RAMP[4], 3)
        c.apply_selout()
        return c.img

    def build_workshop_rack() -> Image.Image:
        c = PixelCanvas(56, 86)
        for y in range(10, 82):
            for x in range(6, 50):
                frame = x < 10 or x >= 46 or y < 14 or y in (36, 37, 58, 59) or y >= 78
                if frame:
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.52, x, y, 0.18))
                else:
                    c.set(x, y, (28, 18, 20, 255))
        # Stacked crates, bolts, and bottles
        for sx, sy, ramp in ((18, 28, GOLD_RAMP), (36, 28, JADE_RAMP), (20, 50, INDIGO_CLOTH_RAMP), (36, 50, FIRE_RAMP), (28, 70, WOOD_RAMP)):
            c.fill_ellipse(sx, sy, 7, 6, ramp)
        c.apply_selout()
        return c.img

    def build_steam_puff() -> Image.Image:
        c = PixelCanvas(16, 16)
        c.fill_ellipse(8, 8, 6, 5, [(180, 198, 224, 110), (226, 238, 255, 165), (255, 255, 255, 190)])
        return c.img

    workshop_sprites = shared_hero_and_ui_sprites() + [
        ("backdrop_workshop", build_workshop_backdrop(), (0.0, 0.0)),
        ("hearth_fire_0", build_hearth_fire(0), (0.5, 0.90)),
        ("hearth_fire_1", build_hearth_fire(1), (0.5, 0.90)),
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
    # ATLAS 4: WILDS & TOWN (milking, foraging, woodcutting, market, idle)
    # ==========================================================================
    def build_wilds_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        # Starlit twilight-emerald sky
        for y in range(146):
            ty = y / 145.0
            col = lerp_rgba((18, 26, 62, 255), (54, 88, 128, 255), ty)
            for x in range(480):
                c.set(x, y, col)
                if y < 86 and hash2(x, y, 211) > 0.992:
                    c.set(x, y, (236, 244, 255, 255))
        # Twin glowing moons
        c.fill_ellipse(396, 44, 16, 16, [(196, 224, 255, 255), (242, 250, 255, 255)])
        # Distant mountain range silhouette
        for x in range(480):
            mh = int(112 - 28 * math.sin(x * 0.015) - 14 * math.cos(x * 0.042))
            for y in range(mh, 142):
                c.set(x, y, pick_ramp(STONE_RAMP, 0.28 + (142 - y) * 0.004, x, y, 0.16))
        # Rolling emerald hills + lush 3/4 meadow ground
        for y in range(132, 270):
            ty = (y - 132) / 138.0
            for x in range(480):
                hill_y = 132 + int(6 * math.sin(x * 0.022))
                if y < hill_y:
                    continue
                # Winding dirt path in foreground
                path_cx = 230 + int(32 * math.sin(ty * 3.0))
                if abs(x - path_cx) < 28 + int(ty * 24) and y > 176:
                    shade = clamp(0.56 - abs(x - path_cx) / 70.0 + (hash2(x // 2, y // 2, 223) - 0.5) * 0.12)
                    c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.2))
                else:
                    tuft = hash2(x // 3, y // 3, 227)
                    shade = clamp(0.45 + ty * 0.22 + (tuft - 0.5) * 0.2)
                    c.set(x, y, pick_ramp(GRASS_RAMP, shade, x, y, 0.24))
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
        # Crescent moon
        c.fill_ellipse(92, 42, 13, 13, [(212, 232, 255, 255), (255, 252, 232, 255)])
        # Pine tree treeline silhouettes
        for x in range(480):
            tree_h = 120 + int(16 * math.sin(x * 0.07) + 10 * math.cos(x * 0.17))
            for y in range(tree_h, 152):
                c.set(x, y, (14, 24, 34, 255))
        # Dark mossy clearing
        for y in range(148, 270):
            ty = (y - 148) / 122.0
            for x in range(480):
                d_camp = math.hypot((x - 240) / 140.0, (y - 200) / 54.0)
                warm = clamp(1.0 - d_camp) * 0.24
                shade = clamp(0.22 + warm + (hash2(x // 3, y // 3, 337) - 0.5) * 0.12)
                c.set(x, y, pick_ramp(GRASS_RAMP, shade, x, y, 0.22))
        return c.img

    def build_market_backdrop() -> Image.Image:
        c = PixelCanvas(480, 270)
        # Dusk town sky
        for y in range(140):
            ty = y / 139.0
            col = lerp_rgba((18, 16, 46, 255), (68, 42, 84, 255), ty)
            for x in range(480):
                c.set(x, y, col)
                if y < 74 and hash2(x, y, 443) > 0.992:
                    c.set(x, y, (255, 244, 212, 255))
        # Timber-framed town buildings in background
        for bx, bw, bh in ((10, 110, 90), (130, 96, 78), (254, 102, 86), (366, 104, 96)):
            top_y = 148 - bh
            for y in range(top_y, 152):
                for x in range(bx, bx + bw):
                    timber = x in (bx, bx + 1, bx + bw - 1, bx + bw - 2) or y in (top_y, top_y + 1)
                    c.set(x, y, WOOD_RAMP[2] if timber else WARM_STONE_RAMP[2])
            # Warm lit windows
            for wx in (bx + 22, bx + bw - 38):
                for y in range(top_y + 24, top_y + 44):
                    for x in range(wx, wx + 16):
                        c.set(x, y, GOLD_RAMP[4])
        # Cobblestone plaza floor
        for y in range(152, 270):
            for x in range(480):
                row = (y - 152) // 10
                cx = (x + (row % 2) * 8) % 16
                cy = (y - 152) % 10
                grout = cx == 0 or cy == 0
                shade = clamp(0.42 - (0.16 if grout else 0.0) + (hash2(x // 4, row, 449) - 0.5) * 0.1)
                c.set(x, y, pick_ramp(WARM_STONE_RAMP, shade, x, y, 0.2))
        return c.img

    def build_ancient_tree() -> Image.Image:
        c = PixelCanvas(132, 152)
        # Gnarled trunk & roots
        for y in range(74, 144):
            t = (y - 74) / 70.0
            hw = int(14 + t * 14 + 3 * math.sin(y * 0.18))
            for x in range(66 - hw, 66 + hw):
                shade = clamp(0.56 - abs(x - 66) / (hw + 4.0))
                c.set(x, y, pick_ramp(WOOD_RAMP, shade, x, y, 0.2))
        # Glowing rune mark on bark
        c.fill_ellipse(66, 108, 3, 7, CYAN_RUNE_RAMP)
        # Lush layered pixel canopy clusters
        clusters = [
            (66, 42, 42, 30),
            (38, 58, 30, 22),
            (94, 58, 30, 22),
            (54, 28, 28, 20),
            (80, 30, 26, 18),
        ]
        for cx, cy, rx, ry in clusters:
            c.fill_ellipse(cx, cy, rx, ry, LEAF_RAMP, (-0.5, -0.75), 0.26)
        # Starlight blossoms in canopy
        for sx, sy in ((46, 38), (78, 34), (62, 52), (92, 54), (34, 62)):
            c.fill_ellipse(sx, sy, 3, 3, CYAN_RUNE_RAMP)
        c.apply_selout()
        return c.img

    def build_stump() -> Image.Image:
        c = PixelCanvas(44, 28)
        for y in range(10, 24):
            hw = 12 + (y - 10) // 3
            for x in range(22 - hw, 22 + hw):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.48 - abs(x - 22) * 0.02, x, y, 0.18))
        c.fill_ellipse(22, 10, 12, 5, GOLD_RAMP)
        c.apply_selout()
        return c.img

    def build_sacred_cow(frame: int) -> Image.Image:
        c = PixelCanvas(88, 64)
        # Cream-white starlight cow body
        body_ramp = [(126, 134, 162, 255), (186, 194, 218, 255), (236, 240, 250, 255), (255, 255, 255, 255)]
        # Legs
        for lx in (24, 34, 54, 64):
            for y in range(42, 58):
                for x in range(lx, lx + 5):
                    c.set(x, y, body_ramp[1])
        c.fill_ellipse(44, 34, 26, 15, body_ramp, (-0.4, -0.7), 0.16)
        # Celestial indigo spots
        c.fill_ellipse(36, 30, 8, 6, INDIGO_CLOTH_RAMP)
        c.fill_ellipse(54, 35, 7, 5, INDIGO_CLOTH_RAMP)
        # Head + golden horns
        hy = 28 if frame == 0 else 30
        c.fill_ellipse(20, hy, 11, 9, body_ramp)
        c.fill_line(14, hy - 7, 10, hy - 14, GOLD_RAMP[4], 2)
        c.fill_line(24, hy - 7, 28, hy - 14, GOLD_RAMP[4], 2)
        c.set(16, hy - 1, (24, 26, 48, 255))
        # Milk pail next to cow
        for y in range(46, 58):
            for x in range(72, 82):
                c.set(x, y, STEEL_RAMP[3])
        c.apply_selout()
        return c.img

    def build_starlit_herbs(frame: int) -> Image.Image:
        c = PixelCanvas(84, 68)
        c.fill_ellipse(42, 46, 30, 18, LEAF_RAMP, (-0.4, -0.7), 0.24)
        c.fill_ellipse(26, 42, 18, 14, LEAF_RAMP)
        c.fill_ellipse(58, 42, 18, 14, LEAF_RAMP)
        # Luminous crystal flowers
        dy = 0 if frame == 0 else -2
        for fx, fy, ramp in ((28, 32 + dy, CYAN_RUNE_RAMP), (44, 26 + dy, GOLD_RAMP), (58, 34 + dy, VIOLET_DRAGON_RAMP)):
            c.fill_ellipse(fx, fy, 6, 6, ramp)
            c.set(fx, fy, (255, 255, 255, 255))
        c.apply_selout()
        return c.img

    def build_market_stall() -> Image.Image:
        c = PixelCanvas(144, 114)
        # Wooden posts & counter
        for px_l in (16, 120):
            for y in range(36, 104):
                for x in range(px_l, px_l + 8):
                    c.set(x, y, pick_ramp(WOOD_RAMP, 0.5, x, y, 0.16))
        for y in range(66, 104):
            for x in range(16, 128):
                c.set(x, y, pick_ramp(WOOD_RAMP, 0.54 - (y - 66) * 0.008, x, y, 0.18))
        # Striped crimson & gold awning
        for y in range(16, 42):
            for x in range(8, 136):
                stripe = ((x - 8) // 16) % 2 == 0
                ramp = FIRE_RAMP if stripe else GOLD_RAMP
                c.set(x, y, pick_ramp(ramp, 0.72 - (y - 16) * 0.015, x, y, 0.16))
        # Goods on counter (gold coins, potions, gems)
        c.fill_ellipse(42, 62, 10, 6, GOLD_RAMP)
        c.fill_ellipse(72, 60, 8, 8, CYAN_RUNE_RAMP)
        c.fill_ellipse(100, 62, 9, 6, EMERALD_RAMP)
        # Hanging lantern
        c.fill_ellipse(24, 48, 5, 7, GOLD_RAMP)
        c.apply_selout()
        return c.img

    def build_campfire(frame: int) -> Image.Image:
        c = PixelCanvas(64, 54)
        # Stone fire ring
        for ang_i in range(12):
            ang = (math.pi * 2 * ang_i) / 12.0
            sx = int(32 + math.cos(ang) * 20)
            sy = int(40 + math.sin(ang) * 7)
            c.fill_ellipse(sx, sy, 5, 4, STONE_RAMP)
        # Crossed logs
        c.fill_line(18, 42, 46, 36, WOOD_RAMP[2], 4)
        c.fill_line(18, 36, 46, 42, WOOD_RAMP[3], 4)
        # Crackling flame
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
                    # Warm interior tent glow
                    c.set(x, y, pick_ramp(GOLD_RAMP, 0.65 - abs(x - 48) * 0.04, x, y, 0.14))
                else:
                    shade = clamp(0.58 - abs(x - 48) / 54.0)
                    c.set(x, y, pick_ramp(INDIGO_CLOTH_RAMP, shade, x, y, 0.18))
        c.apply_selout()
        return c.img

    wilds_sprites = shared_hero_and_ui_sprites() + [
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

    for atlas_id, sprite_list in (
        ("arcane-sanctuary", arcane_sprites),
        ("indoor-workshop", workshop_sprites),
        ("wilds-town", wilds_sprites),
    ):
        sheet, manifest = pack_named_atlas(atlas_id, sprite_list)
        out_webp = out_dir / f"{atlas_id}.webp"
        out_json = out_dir / f"{atlas_id}.json"
        sheet.save(out_webp, format="WEBP", lossless=True, quality=100, method=6)
        out_json.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        webp_kb = os.path.getsize(out_webp) / 1024.0
        print(
            f"[build-atlases] Generated {out_webp} ({sheet.width}x{sheet.height}, "
            f"{webp_kb:.1f} KB, {len(manifest['frames'])} frames) + {out_json}"
        )
