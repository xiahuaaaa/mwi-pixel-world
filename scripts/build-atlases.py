#!/usr/bin/env python3
"""
Offline Hi-Bit Pixel Art Atlas Builder for MWI Pixel World (Phase 1: Boss Arena).

Generates high-craft Hi-Bit pixel art with:
- Hue-shifted color ramps (shadows shift toward cool indigo/violet, highlights toward warm gold/cyan)
- Sel-out (selective dark-tinted outlines, never flat pure-black boxes)
- Ordered Bayer dithering, weathered stone crack textures, moss clusters, and luminous rune channels
- Layered Paper-Doll player sprites (48x56) with 4 weapon tiers + animated cape
- Multi-part Ancient Star Dragon Boss (160x152) with flapping wings, articulated head, torso, claws
- Crisp 5x7 pixel bitmap font glyphs for zero-Mixel floating damage numbers

Outputs:
  assets/atlases/boss-arena.webp  (lossless RGBA WebP)
  assets/atlases/boss-arena.json  (frame manifest & anchor metadata)
"""

from __future__ import annotations

import json
import math
import os
from pathlib import Path
from typing import Dict, List, Tuple
from PIL import Image

RGBA = Tuple[int, int, int, int]

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "atlases"
OUT_WEBP = OUT_DIR / "boss-arena.webp"
OUT_JSON = OUT_DIR / "boss-arena.json"

# 4x4 Bayer matrix normalized 0..15 for crisp Hi-Bit ordered dithering
BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
]


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def hash2(x: int, y: int, seed: int = 1337) -> float:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFF) / 65535.0


def lerp_rgba(c1: RGBA, c2: RGBA, t: float) -> RGBA:
    t = clamp(t)
    return (
        int(round(c1[0] + (c2[0] - c1[0]) * t)),
        int(round(c1[1] + (c2[1] - c1[1]) * t)),
        int(round(c1[2] + (c2[2] - c1[2]) * t)),
        int(round(c1[3] + (c2[3] - c1[3]) * t)),
    )


def pick_ramp(ramp: List[RGBA], t: float, x: int, y: int, dither: float = 0.25) -> RGBA:
    """Hue-shifted palette ramp lookup with subtle Bayer ordered dithering."""
    b = (BAYER4[y & 3][x & 3] / 16.0 - 0.5) * dither
    idx = clamp(t + b, 0.0, 0.999) * (len(ramp) - 1)
    return ramp[int(round(idx))]


class PixelCanvas:
    def __init__(self, w: int, h: int):
        self.w = w
        self.h = h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def set(self, x: int, y: int, c: RGBA) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            if c[3] == 255:
                self.px[x, y] = c
            elif c[3] > 0:
                dst = self.px[x, y]
                sa = c[3] / 255.0
                da = dst[3] / 255.0
                oa = sa + da * (1.0 - sa)
                if oa > 0:
                    r = int((c[0] * sa + dst[0] * da * (1.0 - sa)) / oa)
                    g = int((c[1] * sa + dst[1] * da * (1.0 - sa)) / oa)
                    b = int((c[2] * sa + dst[2] * da * (1.0 - sa)) / oa)
                    self.px[x, y] = (r, g, b, int(oa * 255))

    def get(self, x: int, y: int) -> RGBA:
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def fill_ellipse(
        self,
        cx: float,
        cy: float,
        rx: float,
        ry: float,
        ramp: List[RGBA],
        light_dir: Tuple[float, float] = (-0.55, -0.75),
        dither: float = 0.22,
    ) -> None:
        x0 = max(0, int(math.floor(cx - rx - 1)))
        x1 = min(self.w - 1, int(math.ceil(cx + rx + 1)))
        y0 = max(0, int(math.floor(cy - ry - 1)))
        y1 = min(self.h - 1, int(math.ceil(cy + ry + 1)))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                nx = (x - cx) / max(0.01, rx)
                ny = (y - cy) / max(0.01, ry)
                d2 = nx * nx + ny * ny
                if d2 <= 1.0:
                    nz = math.sqrt(max(0.0, 1.0 - d2))
                    shade = clamp(0.45 + 0.45 * (nx * light_dir[0] + ny * light_dir[1]) + 0.22 * nz)
                    self.set(x, y, pick_ramp(ramp, shade, x, y, dither))

    def fill_line(self, x0: int, y0: int, x1: int, y1: int, c: RGBA, thickness: int = 1) -> None:
        dx = abs(x1 - x0)
        dy = abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx - dy
        x, y = x0, y0
        r = thickness // 2
        while True:
            for oy in range(-r, r + 1):
                for ox in range(-r, r + 1):
                    if ox * ox + oy * oy <= r * r + 1:
                        self.set(x + ox, y + oy, c)
            if x == x1 and y == y1:
                break
            e2 = 2 * err
            if e2 > -dy:
                err -= dy
                x += sx
            if e2 < dx:
                err += dx
                y += sy

    def apply_selout(self, dark_tint: RGBA = (14, 12, 30, 255)) -> None:
        """Selective softened outline: darkens silhouette border using neighbor hue."""
        src = self.img.copy().load()
        for y in range(self.h):
            for x in range(self.w):
                if src[x, y][3] == 0:
                    # Check 4-neighbors
                    neighbors = []
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < self.w and 0 <= ny < self.h:
                            nc = src[nx, ny]
                            if nc[3] >= 180:
                                neighbors.append(nc)
                    if neighbors:
                        avg_r = sum(c[0] for c in neighbors) // len(neighbors)
                        avg_g = sum(c[1] for c in neighbors) // len(neighbors)
                        avg_b = sum(c[2] for c in neighbors) // len(neighbors)
                        # Blend 35% neighbor hue into deep indigo outline (Sel-out)
                        out_c = (
                            int(dark_tint[0] * 0.65 + avg_r * 0.25),
                            int(dark_tint[1] * 0.65 + avg_g * 0.25),
                            int(dark_tint[2] * 0.65 + avg_b * 0.28),
                            255,
                        )
                        self.px[x, y] = out_c


# ==============================================================================
# Hue-Shifted Hi-Bit Color Ramps (Rune Hunters / Celeste / Dead Cells Inspired)
# ==============================================================================
STONE_RAMP: List[RGBA] = [
    (20, 22, 42, 255),    # deep indigo-slate shadow
    (34, 38, 66, 255),    # cool shadow stone
    (52, 58, 92, 255),    # mid slate
    (76, 82, 118, 255),   # lit slate
    (108, 112, 146, 255), # warm-grey stone
    (148, 146, 174, 255), # weathered rim highlight
    (194, 188, 206, 255), # crisp specular bevel
]

MOSS_RAMP: List[RGBA] = [
    (18, 42, 46, 255),
    (28, 72, 64, 255),
    (48, 112, 82, 255),
    (86, 154, 96, 255),
    (138, 194, 114, 255),
]

GOLD_RAMP: List[RGBA] = [
    (66, 34, 24, 255),
    (118, 66, 30, 255),
    (178, 114, 42, 255),
    (230, 172, 68, 255),
    (255, 222, 126, 255),
    (255, 248, 208, 255),
]

CYAN_RUNE_RAMP: List[RGBA] = [
    (22, 48, 86, 255),
    (36, 102, 158, 255),
    (64, 174, 224, 255),
    (136, 232, 255, 255),
    (224, 252, 255, 255),
]

VIOLET_DRAGON_RAMP: List[RGBA] = [
    (20, 14, 38, 255),
    (38, 24, 68, 255),
    (64, 40, 108, 255),
    (98, 62, 154, 255),
    (142, 96, 204, 255),
    (192, 152, 244, 255),
]

WING_MEMBRANE_RAMP: List[RGBA] = [
    (26, 18, 56, 255),
    (52, 30, 102, 255),
    (94, 48, 156, 255),
    (144, 78, 206, 255),
    (186, 134, 246, 255),
]

STEEL_RAMP: List[RGBA] = [
    (32, 38, 62, 255),
    (58, 68, 102, 255),
    (96, 112, 150, 255),
    (148, 166, 202, 255),
    (210, 224, 246, 255),
    (246, 250, 255, 255),
]

CAPE_RAMP: List[RGBA] = [
    (48, 14, 36, 255),
    (96, 22, 52, 255),
    (152, 34, 66, 255),
    (206, 58, 82, 255),
    (244, 112, 114, 255),
]

SKIN_RAMP: List[RGBA] = [
    (118, 72, 62, 255),
    (174, 116, 94, 255),
    (224, 168, 134, 255),
    (252, 214, 182, 255),
]


# ==============================================================================
# 1. Backdrop (480x270) — Deep Astral Ruins & Nebula Horizon
# ==============================================================================
def build_backdrop() -> Image.Image:
    w, h = 480, 270
    c = PixelCanvas(w, h)
    sky_ramp: List[RGBA] = [
        (7, 8, 20, 255),
        (12, 14, 34, 255),
        (20, 20, 52, 255),
        (32, 26, 74, 255),
        (46, 34, 92, 255),
        (58, 44, 108, 255),
    ]

    for y in range(h):
        ny = y / float(h)
        # Curved nebula glow band across upper-mid sky
        for x in range(w):
            nx = x / float(w)
            neb = math.exp(-((ny - (0.34 + 0.08 * math.sin(nx * 5.2))) ** 2) / 0.018)
            neb2 = math.exp(-((nx - 0.68) ** 2) / 0.09) * math.exp(-((ny - 0.26) ** 2) / 0.03)
            base_t = clamp(ny * 0.72 + neb * 0.35 + neb2 * 0.28)
            col = pick_ramp(sky_ramp, base_t, x, y, dither=0.28)
            if neb2 > 0.35 and (BAYER4[y & 3][x & 3] < int(neb2 * 10)):
                col = lerp_rgba(col, (104, 62, 152, 255), 0.35)
            c.px[x, y] = col

    # Distant starfield (crisp 1px and 2px diamond stars)
    for i in range(170):
        sx = int(hash2(i, 1, 77) * w)
        sy = int(hash2(i, 2, 77) * (h * 0.78))
        bright = hash2(i, 3, 77)
        if bright > 0.88:
            sc = (232, 246, 255, 255)
            dim = (118, 154, 214, 255)
            c.set(sx, sy, sc)
            c.set(sx - 1, sy, dim)
            c.set(sx + 1, sy, dim)
            c.set(sx, sy - 1, dim)
            c.set(sx, sy + 1, dim)
        elif bright > 0.55:
            c.set(sx, sy, (166, 186, 232, 255))
        else:
            c.set(sx, sy, (96, 108, 162, 255))

    # Celestial crescent moon / eclipsed astral planet upper-right
    mx, my, mr = 374, 48, 22
    for y in range(my - mr - 4, my + mr + 5):
        for x in range(mx - mr - 4, mx + mr + 5):
            d = math.hypot(x - mx, y - my)
            if d <= mr:
                # Shadow bite for crescent
                d_bite = math.hypot(x - (mx + 7), y - (my - 4))
                if d_bite > mr - 2:
                    t = clamp(1.0 - (d / mr) * 0.55)
                    c.set(x, y, pick_ramp(CYAN_RUNE_RAMP, t, x, y, 0.2))
                else:
                    c.set(x, y, (22, 20, 48, 255))
            elif d <= mr + 3.5:
                if BAYER4[y & 3][x & 3] < 5:
                    c.set(x, y, (68, 118, 178, 160))

    # Distant floating ruined monoliths & shattered arches (silhouette parallax layer)
    monoliths = [
        (36, 78, 26, 74),
        (82, 54, 18, 52),
        (140, 88, 22, 60),
        (314, 68, 20, 56),
        (418, 72, 28, 80),
        (454, 96, 18, 54),
    ]
    for mx0, my0, mw, mh in monoliths:
        for y in range(my0, min(h, my0 + mh)):
            taper = int(max(0, (y - my0 - mh * 0.65) * 0.45))
            for x in range(mx0 + taper, mx0 + mw - taper):
                edge = (x == mx0 + taper)
                col = (44, 42, 82, 255) if edge else (22, 22, 48, 255)
                if hash2(x, y, 91) > 0.94 and not edge:
                    col = (34, 32, 66, 255)
                c.set(x, y, col)
        # Subtle glowing rune seam down monolith center
        cx_m = mx0 + mw // 2
        for y in range(my0 + 10, my0 + int(mh * 0.52), 3):
            c.set(cx_m, y, (88, 168, 222, 200))

    # Distant mountain/abyss cloud mist horizon near bottom
    for y in range(158, h):
        for x in range(w):
            ridge = 168 + int(10 * math.sin(x * 0.035) + 6 * math.cos(x * 0.09))
            if y >= ridge:
                depth = clamp((y - ridge) / 80.0)
                col = lerp_rgba((24, 22, 54, 255), (9, 10, 22, 255), depth)
                if BAYER4[y & 3][x & 3] < 4 and y < ridge + 14:
                    col = (42, 36, 78, 255)
                c.set(x, y, col)

    return c.img


# ==============================================================================
# 2. Octagonal Ancient Carved Stone Boss Arena Floor (400x184)
# ==============================================================================
def build_arena_floor() -> Image.Image:
    w, h = 400, 184
    c = PixelCanvas(w, h)
    cx, cy = w // 2, 80
    rx, ry = 186.0, 66.0

    def in_octagon(x: float, y: float, scale: float = 1.0) -> float:
        """Returns normalized distance <= 1.0 inside an isometric octagonal arena."""
        nx = abs(x - cx) / (rx * scale)
        ny = abs(y - cy) / (ry * scale)
        return max(nx, ny, (nx + ny) * 0.74)

    # First draw 3D stone cliff thickness underneath front rim
    cliff_h = 34
    for y in range(cy, h - 2):
        for x in range(8, w - 8):
            d_top = in_octagon(x, y, 1.0)
            if d_top > 1.0:
                # Check if directly below the arena rim
                d_above = in_octagon(x, y - cliff_h, 1.0)
                if d_above <= 1.0:
                    # Find vertical offset from rim edge
                    rim_y = y
                    while rim_y > cy and in_octagon(x, rim_y, 1.0) > 1.0:
                        rim_y -= 1
                    dy_cliff = y - rim_y
                    if dy_cliff <= cliff_h:
                        # Taper jagged cliff underside
                        jagged = int(5 * math.sin(x * 0.14) + 3 * math.cos(x * 0.37))
                        if dy_cliff <= cliff_h + jagged - 6:
                            shade = clamp(0.45 - (dy_cliff / cliff_h) * 0.36 + (0.12 if x < cx else -0.08))
                            # Vertical stone flutes / cracks
                            if (x % 18) in (0, 1):
                                shade -= 0.16
                            col = pick_ramp(STONE_RAMP, clamp(shade), x, y, 0.25)
                            c.set(x, y, col)

    # Top octagonal carved stone surface
    for y in range(6, h - 20):
        for x in range(6, w - 6):
            d = in_octagon(x, y, 1.0)
            if d <= 1.0:
                # Radial stone tiles + concentric rings
                angle = math.atan2((y - cy) * (rx / ry), x - cx)
                rad = math.hypot((x - cx) / rx, (y - cy) / ry)

                # Bevelled outer rim
                is_rim = d > 0.90
                is_inner_ring = 0.42 < rad < 0.48
                is_center_disc = rad <= 0.42

                # Tile seam grid (radial spokes + concentric circles)
                spoke = abs(((angle + math.pi) / (math.pi / 8.0)) % 1.0 - 0.5)
                ring_seam = abs((rad * 6.0) % 1.0 - 0.5)
                is_seam = (spoke > 0.465 and rad > 0.24) or (ring_seam > 0.455 and not is_rim)

                # Base stone lighting (warm-top-left to cool-bottom-right)
                lx = (x - cx) / rx
                ly = (y - cy) / ry
                shade = 0.56 - lx * 0.14 - ly * 0.18

                # Subtle per-tile tonal variation
                tile_id_a = int((angle + math.pi) / (math.pi / 8.0))
                tile_id_r = int(rad * 6.0)
                tile_var = (hash2(tile_id_a, tile_id_r, 42) - 0.5) * 0.14
                shade += tile_var

                # Fine stone grain
                grain = (hash2(x, y, 19) - 0.5) * 0.08
                shade += grain

                if is_rim:
                    # Raised carved parapet lip
                    shade += 0.20 if ly < 0 else 0.06
                    if d > 0.97:
                        shade -= 0.28
                elif is_inner_ring:
                    # Recessed luminous rune channel!
                    if 0.44 < rad < 0.462:
                        c.set(x, y, pick_ramp(CYAN_RUNE_RAMP, 0.65 + 0.25 * math.sin(angle * 8), x, y, 0.15))
                        continue
                    shade -= 0.18
                elif is_center_disc:
                    shade -= 0.05

                if is_seam:
                    shade -= 0.26

                col = pick_ramp(STONE_RAMP, clamp(shade), x, y, 0.22)

                # Moss clusters along outer weathered perimeter
                if 0.78 < d < 0.96:
                    moss_noise = math.sin(x * 0.11 + y * 0.08) * math.cos(x * 0.07 - y * 0.13)
                    if moss_noise > 0.52 and hash2(x // 2, y // 2, 88) > 0.38:
                        m_t = clamp(0.35 + (moss_noise - 0.52) * 1.4 - ly * 0.2)
                        col = pick_ramp(MOSS_RAMP, m_t, x, y, 0.2)

                # Cracks radiating near perimeter
                if not is_center_disc and hash2(x // 3, y // 3, 55) > 0.988:
                    col = STONE_RAMP[0]

                c.set(x, y, col)

    # Carved golden corner studs on the 8 octagon vertices
    for i in range(8):
        ang = i * (math.pi / 4.0) + math.pi / 8.0
        px_s = int(cx + math.cos(ang) * rx * 0.92)
        py_s = int(cy + math.sin(ang) * ry * 0.92)
        c.fill_ellipse(px_s, py_s, 4.5, 2.5, GOLD_RAMP)

    c.apply_selout((12, 12, 28, 255))
    return c.img


# ==============================================================================
# 3. Arcane Rune Seal Overlay (144x72) — Additive Celestial Geometry
# ==============================================================================
def build_rune_seal() -> Image.Image:
    w, h = 144, 72
    c = PixelCanvas(w, h)
    cx, cy = w / 2.0, h / 2.0
    rx, ry = 66.0, 30.0

    for y in range(h):
        for x in range(w):
            nx = (x - cx) / rx
            ny = (y - cy) / ry
            r = math.hypot(nx, ny)
            ang = math.atan2(ny, nx)

            on_outer = abs(r - 0.94) < 0.045
            on_mid = abs(r - 0.68) < 0.035
            on_inner = abs(r - 0.34) < 0.04
            # 6-pointed star geometry
            star_a = abs(math.cos(ang * 3.0))
            on_star = 0.34 < r < 0.92 and abs(r - (0.48 + 0.42 * star_a)) < 0.038

            # Carved rune dashes between mid & outer rings
            on_glyph = 0.74 < r < 0.87 and ((int((ang + math.pi) * 12) & 1) == 0) and (abs(r - 0.805) < 0.025)

            if on_outer or on_mid or on_inner or on_star or on_glyph:
                t = 0.92 if (on_inner or on_star) else 0.72
                col = pick_ramp(CYAN_RUNE_RAMP, t, x, y, 0.1)
                c.set(x, y, (col[0], col[1], col[2], 215))

    return c.img


# ==============================================================================
# 4. Broken Rune Stone Pillars (36x96)
# ==============================================================================
def build_pillar(flip: bool = False) -> Image.Image:
    w, h = 36, 96
    c = PixelCanvas(w, h)

    # Pedestal base
    for y in range(74, 92):
        for x in range(4, 32):
            lx = (x - 18) / 14.0
            shade = clamp(0.54 - lx * 0.25 - (y - 74) * 0.014)
            if y in (74, 75, 83):
                shade += 0.16
            c.set(x, y, pick_ramp(STONE_RAMP, clamp(shade), x, y, 0.2))

    # Fluted column shaft (broken diagonally at top)
    for y in range(22, 75):
        for x in range(8, 28):
            cut_y = 26 + int((x - 8) * 0.65) if not flip else 39 - int((x - 8) * 0.65)
            if y < cut_y:
                continue
            lx = (x - 18) / 10.0
            flute = -0.14 if x in (12, 18, 24) else 0.04
            shade = clamp(0.55 - lx * 0.32 + flute + (hash2(x, y, 31) - 0.5) * 0.08)
            col = pick_ramp(STONE_RAMP, clamp(shade), x, y, 0.2)
            # Moss hanging from broken top
            if y < cut_y + 9 and hash2(x // 2, y // 2, 66) > 0.45:
                col = pick_ramp(MOSS_RAMP, 0.55 - lx * 0.2, x, y, 0.18)
            c.set(x, y, col)

    # Glowing crystal sconce embedded in pillar
    cx_g, cy_g = 18, 52
    for dy in range(-7, 8):
        for dx in range(-4, 5):
            if abs(dx) * 1.6 + abs(dy) <= 7.5:
                t = clamp(1.0 - (abs(dx) * 0.18 + abs(dy) * 0.09))
                c.set(cx_g + dx, cy_g + dy, pick_ramp(CYAN_RUNE_RAMP, t, cx_g + dx, cy_g + dy, 0.1))

    c.apply_selout((12, 12, 28, 255))
    return c.img


# ==============================================================================
# 5. Layered Paper-Doll Player Character (48x56)
# ==============================================================================
def build_shadow(w: int, h: int) -> Image.Image:
    c = PixelCanvas(w, h)
    cx, cy = w / 2.0, h / 2.0
    rx, ry = w * 0.46, h * 0.42
    for y in range(h):
        for x in range(w):
            # Subtle diagonal skew for directional light
            nx = ((x - cx) - (y - cy) * 0.35) / rx
            ny = (y - cy) / ry
            d = math.hypot(nx, ny)
            if d <= 1.0:
                alpha = int((1.0 - d * d) * 145)
                if BAYER4[y & 3][x & 3] < int((1.0 - d) * 16) + 2:
                    c.px[x, y] = (10, 8, 24, max(65, alpha))
    return c.img


def build_player_cape(frame: int) -> Image.Image:
    w, h = 48, 56
    c = PixelCanvas(w, h)
    billow = 0 if frame == 0 else 3
    for y in range(18, 47):
        t = (y - 18) / 29.0
        left_x = int(12 - t * (8 + billow) + math.sin(t * 4.5 + frame * 1.6) * 2.0)
        right_x = int(24 + t * 2)
        for x in range(max(2, left_x), min(w - 2, right_x)):
            wave = math.sin((x - left_x) * 0.45 + y * 0.2 + frame * 1.4)
            shade = clamp(0.42 + wave * 0.22 + (1.0 - t) * 0.25)
            c.set(x, y, pick_ramp(CAPE_RAMP, shade, x, y, 0.2))
    c.apply_selout((20, 10, 26, 255))
    return c.img


def build_player_body(pose: str, frame: int) -> Image.Image:
    """
    48x56 Hi-Bit armored adventurer facing right (towards the Boss).
    pose: 'idle' | 'attack'
    """
    w, h = 48, 56
    c = PixelCanvas(w, h)
    bob = 0 if frame == 0 else -1
    lean = 4 if (pose == "attack" and frame == 1) else (1 if pose == "attack" else 0)

    # Legs / Armored Greaves
    stride = 3 if pose == "attack" else (1 if frame == 1 else 0)
    # Back leg
    for y in range(37 + bob, 51):
        for x in range(17 - stride + lean // 2, 22 - stride + lean // 2):
            c.set(x, y, pick_ramp(STEEL_RAMP, 0.34 + (x - 17) * 0.08, x, y, 0.15))
    # Front leg
    for y in range(37 + bob, 51):
        for x in range(24 + stride + lean // 2, 29 + stride + lean // 2):
            c.set(x, y, pick_ramp(STEEL_RAMP, 0.56 + (x - 24) * 0.08, x, y, 0.15))
    # Boot soles & knee gold trim
    for bx in (17 - stride + lean // 2, 24 + stride + lean // 2):
        for x in range(bx, bx + 6):
            c.set(x, 50, (36, 24, 34, 255))
            c.set(x, 51, (26, 18, 28, 255))
        for x in range(bx, bx + 5):
            c.set(x, 42 + bob, GOLD_RAMP[3])

    # Torso Breastplate (steel + royal cobalt tunic + gold belt)
    for y in range(22 + bob, 39 + bob):
        for x in range(17 + lean, 30 + lean):
            lx = (x - (23 + lean)) / 7.0
            if y >= 34 + bob:
                # Belt & gold buckle
                col = GOLD_RAMP[4] if abs(x - (24 + lean)) <= 1 else GOLD_RAMP[1]
            else:
                shade = clamp(0.62 - lx * 0.25 - (y - 22) * 0.018)
                col = pick_ramp(STEEL_RAMP, shade, x, y, 0.18)
                # Chest crest
                if 25 + bob <= y <= 29 + bob and abs(x - (24 + lean)) <= 1:
                    col = CYAN_RUNE_RAMP[3]
            c.set(x, y, col)

    # Shoulder Pauldrons (layered gold-trimmed plates)
    c.fill_ellipse(17 + lean, 24 + bob, 4.5, 4.0, STEEL_RAMP)
    c.fill_ellipse(29 + lean, 24 + bob, 4.5, 4.0, STEEL_RAMP)
    for x in range(14 + lean, 20 + lean):
        c.set(x, 26 + bob, GOLD_RAMP[4])
    for x in range(26 + lean, 32 + lean):
        c.set(x, 26 + bob, GOLD_RAMP[4])

    # Head & Visored Knight Helm with flowing crest plume
    hx, hy = 24 + lean, 15 + bob
    c.fill_ellipse(hx, hy, 6.5, 6.5, STEEL_RAMP)
    # Visor face opening + glowing eye
    for y in range(hy - 1, hy + 3):
        for x in range(hx + 1, hx + 6):
            c.set(x, y, SKIN_RAMP[2] if y == hy + 1 else (24, 22, 42, 255))
    c.set(hx + 4, hy, CYAN_RUNE_RAMP[4])
    # Gold crown brow
    for x in range(hx - 4, hx + 6):
        c.set(x, hy - 3, GOLD_RAMP[4])
    # Crimson helm plume
    for i in range(9):
        px_p = hx - 3 - i
        py_p = hy - 6 + int(math.sin(i * 0.45 + frame) * 1.8) + (i // 3)
        c.set(px_p, py_p, CAPE_RAMP[4] if i < 4 else CAPE_RAMP[2])
        c.set(px_p, py_p + 1, CAPE_RAMP[2])

    # Front gauntlet holding weapon
    gx = 31 + lean + (3 if pose == "attack" else 0)
    gy = 29 + bob - (4 if pose == "attack" and frame == 1 else 0)
    c.fill_ellipse(gx, gy, 3.2, 3.0, GOLD_RAMP)

    c.apply_selout((16, 14, 34, 255))
    return c.img


def build_weapon(tier: str) -> Image.Image:
    """48x56 weapon layer aligned to the player's front hand (31, 29)."""
    w, h = 48, 56
    c = PixelCanvas(w, h)
    hx, hy = 31, 29

    if tier == "novice":
        blade_ramp = STEEL_RAMP
        hilt_col = GOLD_RAMP[2]
        gem_col = STEEL_RAMP[4]
        length = 16
        width = 2
    elif tier == "holy":
        blade_ramp = GOLD_RAMP
        hilt_col = GOLD_RAMP[4]
        gem_col = CYAN_RUNE_RAMP[3]
        length = 19
        width = 2
    elif tier == "celestial":
        blade_ramp = CYAN_RUNE_RAMP
        hilt_col = VIOLET_DRAGON_RAMP[4]
        gem_col = (255, 232, 130, 255)
        length = 21
        width = 3
    else:  # radiant
        blade_ramp = [
            (180, 96, 36, 255),
            (238, 162, 54, 255),
            (255, 224, 108, 255),
            (255, 252, 206, 255),
            (210, 252, 255, 255),
        ]
        hilt_col = GOLD_RAMP[5]
        gem_col = CYAN_RUNE_RAMP[4]
        length = 23
        width = 3

    # Diagonal upward-right blade from hand (31, 29) -> (31+len, 29-len)
    for i in range(-3, length):
        bx = hx + int(i * 0.72)
        by = hy - int(i * 0.88)
        if i < 0:
            # Pommel & grip
            c.set(bx, by, (66, 38, 30, 255))
            c.set(bx - 1, by, (46, 24, 22, 255))
        elif i == 0:
            # Crossguard
            for g in range(-4, 5):
                c.set(bx + g, by + int(g * 0.7), hilt_col)
            c.set(bx, by, gem_col)
        else:
            t = clamp(0.25 + (i / float(length)) * 0.75)
            for w_off in range(width):
                shade = clamp(t - w_off * 0.22)
                c.set(bx + w_off, by, pick_ramp(blade_ramp, shade, bx + w_off, by, 0.1))
            # Luminous edge specular
            if tier in ("celestial", "radiant") and i % 3 == 0:
                c.set(bx, by - 1, blade_ramp[-1])

    c.apply_selout((18, 14, 34, 255))
    return c.img


# ==============================================================================
# 6. Multi-Part Ancient Star Dragon Boss (160x152 total assembly)
# ==============================================================================
def build_boss_wings(frame: int) -> Image.Image:
    w, h = 160, 136
    c = PixelCanvas(w, h)
    flap = -10 if frame == 1 else 6

    # Left and Right grand crystalline dragon wings
    for side in (-1, 1):
        root_x = 80 + side * 14
        root_y = 66
        tip_x = 80 + side * 72
        tip_y = 24 + flap
        elbow_x = 80 + side * 44
        elbow_y = 14 + flap // 2

        # Draw wing membrane fan between bone ribs
        ribs = [
            (tip_x, tip_y),
            (80 + side * 64, 56 + flap // 2),
            (80 + side * 52, 82 + flap // 3),
            (80 + side * 34, 98),
        ]
        # Fill polygon between root, elbow, and rib tips
        for y in range(10, 108):
            for x in range(4, 156):
                if (side == -1 and x > root_x) or (side == 1 and x < root_x):
                    continue
                # Normalized wing span
                sx = abs(x - root_x) / 72.0
                if sx > 1.0:
                    continue
                top_y = root_y * (1.0 - sx) + (elbow_y if sx < 0.55 else tip_y) * sx - 18 * math.sin(sx * math.pi)
                bot_y = 98 - sx * 22 + 12 * math.sin(sx * math.pi * 2.5) + flap * sx * 0.5
                if top_y <= y <= bot_y:
                    v = clamp((y - top_y) / max(1.0, bot_y - top_y))
                    shade = clamp(0.75 - v * 0.55 - sx * 0.15)
                    col = pick_ramp(WING_MEMBRANE_RAMP, shade, x, y, 0.25)
                    # Starry constellation veins inside membrane
                    if hash2(x // 2, y // 2, 109) > 0.965:
                        col = CYAN_RUNE_RAMP[3]
                    c.set(x, y, col)

        # Wing bone struts (obsidian violet + gold joints)
        c.fill_line(root_x, root_y, elbow_x, elbow_y, VIOLET_DRAGON_RAMP[4], 3)
        c.fill_line(elbow_x, elbow_y, tip_x, tip_y, VIOLET_DRAGON_RAMP[5], 2)
        for rx_p, ry_p in ribs[1:]:
            c.fill_line(elbow_x, elbow_y, rx_p, ry_p, VIOLET_DRAGON_RAMP[3], 1)
        c.fill_ellipse(elbow_x, elbow_y, 3.5, 3.5, GOLD_RAMP)

    c.apply_selout((12, 8, 28, 255))
    return c.img


def build_boss_body(frame: int) -> Image.Image:
    w, h = 128, 128
    c = PixelCanvas(w, h)
    breathe = 0 if frame == 0 else -2

    # Coiled armored tail wrapping behind right
    for i in range(42):
        t = i / 41.0
        tx = int(84 + math.sin(t * 2.8) * 28 + t * 10)
        ty = int(88 + math.cos(t * 2.4) * 14 - t * 24 + breathe)
        rad = max(2.2, 8.5 * (1.0 - t * 0.72))
        c.fill_ellipse(tx, ty, rad, rad * 0.8, VIOLET_DRAGON_RAMP)
        if i % 5 == 0 and i < 36:
            c.set(tx, int(ty - rad), GOLD_RAMP[4])

    # Massive armored torso
    c.fill_ellipse(64, 68 + breathe, 30, 34, VIOLET_DRAGON_RAMP)
    # Shoulder crest plates
    c.fill_ellipse(44, 48 + breathe, 14, 12, VIOLET_DRAGON_RAMP)
    c.fill_ellipse(84, 48 + breathe, 14, 12, VIOLET_DRAGON_RAMP)

    # Luminous Star-Core Ribcage in center of chest
    c.fill_ellipse(60, 64 + breathe, 13, 17, CYAN_RUNE_RAMP, light_dir=(0.0, -0.3))
    # Armored ribs framing the glowing core
    for r_idx in range(4):
        ry_rib = 53 + r_idx * 7 + breathe
        c.fill_line(46, ry_rib, 56, ry_rib + 2, GOLD_RAMP[3], 2)
        c.fill_line(64, ry_rib + 2, 74, ry_rib, GOLD_RAMP[3], 2)

    # Powerful hind legs & golden knee spurs
    c.fill_ellipse(44, 96, 13, 14, VIOLET_DRAGON_RAMP)
    c.fill_ellipse(86, 96, 13, 14, VIOLET_DRAGON_RAMP)
    c.fill_ellipse(40, 108, 10, 6, STONE_RAMP)
    c.fill_ellipse(88, 108, 10, 6, STONE_RAMP)

    # Neck column rising to articulated head anchor
    for y in range(28 + breathe, 52 + breathe):
        t = (y - (28 + breathe)) / 24.0
        nx_c = int(52 + t * 10)
        c.fill_ellipse(nx_c, y, 11 + t * 4, 5, VIOLET_DRAGON_RAMP)
        if y % 5 == 0:
            c.set(nx_c + 10, y, GOLD_RAMP[4])

    c.apply_selout((12, 8, 28, 255))
    return c.img


def build_boss_head(roar: bool) -> Image.Image:
    """72x64 articulated dragon head facing left toward player."""
    w, h = 72, 64
    c = PixelCanvas(w, h)

    # Sweeping golden-violet horns curving back-right
    for i in range(24):
        t = i / 23.0
        hx1 = int(40 + t * 24)
        hy1 = int(20 - math.sin(t * 2.1) * 14 - t * 4)
        c.fill_ellipse(hx1, hy1, max(1.5, 4.5 * (1.0 - t * 0.7)), max(1.5, 3.5 * (1.0 - t * 0.7)), GOLD_RAMP)
        hx2 = int(46 + t * 20)
        hy2 = int(26 - math.sin(t * 1.9) * 10)
        c.fill_ellipse(hx2, hy2, max(1.3, 3.5 * (1.0 - t * 0.7)), max(1.3, 2.8 * (1.0 - t * 0.7)), GOLD_RAMP)

    # Skull & armored brow
    c.fill_ellipse(36, 28, 17, 13, VIOLET_DRAGON_RAMP)
    # Upper snout jutting left
    c.fill_ellipse(20, 30, 14, 8, VIOLET_DRAGON_RAMP)
    # Nose horn
    c.fill_line(11, 26, 7, 19, GOLD_RAMP[4], 2)

    # Lower jaw (opens wide during roar)
    jaw_drop = 8 if roar else 1
    c.fill_ellipse(23, 39 + jaw_drop // 2, 13, 5, VIOLET_DRAGON_RAMP)

    # Crackling astral energy inside open maw when roaring
    if roar:
        c.fill_ellipse(20, 36, 9, 6, CYAN_RUNE_RAMP)
        # Sharp fangs
        for fx in (12, 16, 21, 26):
            c.set(fx, 34, (248, 252, 255, 255))
            c.set(fx, 35, (248, 252, 255, 255))
            c.set(fx + 1, 41, (248, 252, 255, 255))

    # Piercing glowing amber-gold eye + brow ridge
    for ex in range(25, 33):
        c.set(ex, 24, GOLD_RAMP[4])
    c.fill_ellipse(29, 27, 3.5, 2.2, GOLD_RAMP)
    c.set(28, 27, (255, 255, 240, 255))

    c.apply_selout((12, 8, 28, 255))
    return c.img


def build_boss_claw(flip: bool = False) -> Image.Image:
    w, h = 44, 44
    c = PixelCanvas(w, h)
    c.fill_ellipse(22, 18, 12, 11, VIOLET_DRAGON_RAMP)
    # 3 curved golden talons
    for idx, ox in enumerate((-10, -2, 6)):
        tx = 22 + (-ox if flip else ox)
        c.fill_line(tx, 24, tx - (4 if not flip else -4), 36 + (idx % 2) * 2, GOLD_RAMP[4], 2)
    c.apply_selout((12, 8, 28, 255))
    return c.img


# ==============================================================================
# 7. Crisp VFX Sprites (Slash Arc, Emissive Sparks, AoE Sigil)
# ==============================================================================
def build_slash_arc(frame: int) -> Image.Image:
    w, h = 64, 48
    c = PixelCanvas(w, h)
    cx, cy = 22, 24
    r_out = 26.0 if frame == 0 else 30.0
    r_in = 17.0 if frame == 0 else 23.0
    for y in range(h):
        for x in range(w):
            dx = x - cx
            dy = y - cy
            ang = math.atan2(dy, dx)
            r = math.hypot(dx, dy)
            if -1.35 <= ang <= 1.25 and r_in <= r <= r_out:
                t = (r - r_in) / max(0.1, r_out - r_in)
                tip_fade = 1.0 - abs(ang + 0.05) / 1.4
                if tip_fade > 0.15:
                    col = pick_ramp(CYAN_RUNE_RAMP if frame == 0 else GOLD_RAMP, clamp(t * 0.8 + 0.2), x, y, 0.1)
                    c.set(x, y, (col[0], col[1], col[2], int(clamp(tip_fade) * 245)))
    return c.img


def build_spark(kind: str) -> Image.Image:
    w, h = 12, 12
    c = PixelCanvas(w, h)
    ramp = GOLD_RAMP if kind == "gold" else (CYAN_RUNE_RAMP if kind == "cyan" else CAPE_RAMP)
    cx, cy = 6, 6
    for y in range(h):
        for x in range(w):
            dx = abs(x - cx)
            dy = abs(y - cy)
            # Crisp 4-point star spark
            if (dx == 0 and dy <= 5) or (dy == 0 and dx <= 5) or (dx <= 1 and dy <= 1):
                t = clamp(1.0 - (dx + dy) / 6.0)
                c.set(x, y, pick_ramp(ramp, t, x, y, 0.0))
    return c.img


# ==============================================================================
# 8. Crisp 5x7 Pixel Bitmap Font Atlas (for Zero-Mixel Damage Numbers & Boss HUD)
# ==============================================================================
FONT_5X7: Dict[str, List[str]] = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
}


def build_glyph(ch: str) -> Image.Image:
    """7x9 outlined white glyph (tintable via WebGL2 per-instance color!)."""
    rows = FONT_5X7[ch]
    c = PixelCanvas(7, 9)
    # 1px dark outline
    for r, row in enumerate(rows):
        for col_i, bit in enumerate(row):
            if bit == "1":
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        c.set(col_i + 1 + dx, r + 1 + dy, (12, 10, 26, 255))
    # Crisp white foreground (top-lit slight shading)
    for r, row in enumerate(rows):
        for col_i, bit in enumerate(row):
            if bit == "1":
                v = 255 if r < 4 else 228
                c.set(col_i + 1, r + 1, (v, v, v, 255))
    return c.img


def build_white_pixel() -> Image.Image:
    img = Image.new("RGBA", (4, 4), (255, 255, 255, 255))
    return img


# ==============================================================================
# Atlas Shelf Packer
# ==============================================================================
def pack_atlas(sprites: List[Tuple[str, Image.Image, Tuple[float, float]]]) -> Tuple[Image.Image, dict]:
    """Simple deterministic shelf packer with 2px padding to prevent UV bleed."""
    atlas_w = 1024
    pad = 2
    x, y, row_h = pad, pad, 0
    placements: List[Tuple[str, Image.Image, int, int, Tuple[float, float]]] = []

    # Sort taller sprites first for tight packing
    ordered = sorted(sprites, key=lambda item: (-item[1].height, -item[1].width, item[0]))

    for name, img, anchor in ordered:
        w, h = img.size
        if x + w + pad > atlas_w:
            x = pad
            y += row_h + pad
            row_h = 0
        placements.append((name, img, x, y, anchor))
        x += w + pad
        row_h = max(row_h, h)

    # Next power-of-two height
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
        "id": "boss-arena",
        "version": 1,
        "image": "boss-arena.webp",
        "width": atlas_w,
        "height": atlas_h,
        "logicalWidth": 480,
        "logicalHeight": 270,
        "frames": frames,
    }
    return sheet, manifest


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    sprites: List[Tuple[str, Image.Image, Tuple[float, float]]] = [
        ("backdrop_void", build_backdrop(), (0.0, 0.0)),
        ("arena_floor", build_arena_floor(), (0.5, 0.435)),
        ("rune_seal", build_rune_seal(), (0.5, 0.5)),
        ("pillar_left", build_pillar(False), (0.5, 0.92)),
        ("pillar_right", build_pillar(True), (0.5, 0.92)),
        ("player_shadow", build_shadow(36, 14), (0.5, 0.5)),
        ("player_cape_0", build_player_cape(0), (0.5, 0.92)),
        ("player_cape_1", build_player_cape(1), (0.5, 0.92)),
        ("player_body_idle_0", build_player_body("idle", 0), (0.5, 0.92)),
        ("player_body_idle_1", build_player_body("idle", 1), (0.5, 0.92)),
        ("player_body_attack_0", build_player_body("attack", 0), (0.5, 0.92)),
        ("player_body_attack_1", build_player_body("attack", 1), (0.5, 0.92)),
        ("weapon_novice", build_weapon("novice"), (0.5, 0.92)),
        ("weapon_holy", build_weapon("holy"), (0.5, 0.92)),
        ("weapon_celestial", build_weapon("celestial"), (0.5, 0.92)),
        ("weapon_radiant", build_weapon("radiant"), (0.5, 0.92)),
        ("boss_shadow", build_shadow(144, 38), (0.5, 0.5)),
        ("boss_wings_0", build_boss_wings(0), (0.5, 0.72)),
        ("boss_wings_1", build_boss_wings(1), (0.5, 0.72)),
        ("boss_body_0", build_boss_body(0), (0.5, 0.86)),
        ("boss_body_1", build_boss_body(1), (0.5, 0.86)),
        ("boss_head_idle", build_boss_head(False), (0.55, 0.65)),
        ("boss_head_roar", build_boss_head(True), (0.55, 0.65)),
        ("boss_claw_l", build_boss_claw(False), (0.5, 0.8)),
        ("boss_claw_r", build_boss_claw(True), (0.5, 0.8)),
        ("slash_arc_0", build_slash_arc(0), (0.35, 0.5)),
        ("slash_arc_1", build_slash_arc(1), (0.35, 0.5)),
        ("spark_gold", build_spark("gold"), (0.5, 0.5)),
        ("spark_cyan", build_spark("cyan"), (0.5, 0.5)),
        ("spark_crimson", build_spark("crimson"), (0.5, 0.5)),
        ("white_px", build_white_pixel(), (0.0, 0.0)),
    ]

    for ch in FONT_5X7:
        sprites.append((f"glyph_{ch}", build_glyph(ch), (0.0, 0.0)))

    sheet, manifest = pack_atlas(sprites)
    sheet.save(OUT_WEBP, format="WEBP", lossless=True, quality=100, method=6)
    OUT_JSON.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    webp_kb = os.path.getsize(OUT_WEBP) / 1024.0
    print(
        f"[build-atlases] Generated {OUT_WEBP} ({sheet.width}x{sheet.height}, {webp_kb:.1f} KB, "
        f"{len(manifest['frames'])} frames) + {OUT_JSON}"
    )

    # Phase 2 Atlases: Arcane Sanctuary, Indoor Workshop, Wilds & Town
    from build_phase2_atlases import build_all_phase2_atlases

    build_all_phase2_atlases(
        {
            "PixelCanvas": PixelCanvas,
            "pick_ramp": pick_ramp,
            "lerp_rgba": lerp_rgba,
            "hash2": hash2,
            "clamp": clamp,
            "STONE_RAMP": STONE_RAMP,
            "GOLD_RAMP": GOLD_RAMP,
            "CYAN_RUNE_RAMP": CYAN_RUNE_RAMP,
            "VIOLET_DRAGON_RAMP": VIOLET_DRAGON_RAMP,
            "STEEL_RAMP": STEEL_RAMP,
            "FONT_5X7": FONT_5X7,
            "build_glyph": build_glyph,
            "build_white_pixel": build_white_pixel,
            "build_shadow": build_shadow,
            "build_player_cape": build_player_cape,
            "build_player_body": build_player_body,
            "build_spark": build_spark,
        },
        OUT_DIR,
    )


if __name__ == "__main__":
    main()
