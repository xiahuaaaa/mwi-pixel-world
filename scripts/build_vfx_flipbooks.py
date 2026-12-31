#!/usr/bin/env python3
"""
Offline Hi-Bit Pixel Flipbook VFX Atlas Builder for MWI Pixel World (Phase 4, v0.7.0).

Craftsmanship rules (inspired by pixel VFX code-as-clay techniques):
  - Strict Hard-Edge Pixel Art: alpha is strictly 0 or 255 (zero soft alpha, zero AA blur).
  - Palette-Locked 5-Color Ramps: dark outline rim, shadow, mid-tone, saturated glow, white hot core.
  - 1px Dark-Hue Rim Outline around every opaque silhouette so VFX pop on both dark caverns and bright outdoor floors.
  - Discrete Pixel Erosion Dissipation: tail frames shatter into crisp pixel embers/sparks rather than fading alpha.
  - Bold Silhouette Scale: 64x64 to 96x96 logical pixels (40x40 for vfx_hit_spark) at 1:1 with 480x270 canvas.

Outputs:
  - assets/atlases/vfx-flipbooks.webp (lossless RGBA WebP, <= 150 KB)
  - assets/atlases/vfx-flipbooks.json (frame manifest & anchor metadata)
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Callable, Dict, List, Tuple
from PIL import Image

RGBA = Tuple[int, int, int, int]
Palette = Tuple[RGBA, RGBA, RGBA, RGBA, RGBA]  # (outline, shadow, mid, glow, core)

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "atlases"
OUT_WEBP = OUT_DIR / "vfx-flipbooks.webp"
OUT_JSON = OUT_DIR / "vfx-flipbooks.json"


def hex_rgba(h: str) -> RGBA:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def hash2(x: int, y: int, seed: int = 1337) -> float:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFF) / 65535.0


# 5-color palette-locked ramps: (outline, shadow, mid, glow, core)
PALETTES: Dict[str, Palette] = {
    "vfx_vine_eruption": (
        hex_rgba("#091e12"),
        hex_rgba("#145932"),
        hex_rgba("#24b85a"),
        hex_rgba("#82ff6e"),
        hex_rgba("#f2fff6"),
    ),
    "vfx_toxic_bloom": (
        hex_rgba("#160a24"),
        hex_rgba("#4c1d7a"),
        hex_rgba("#9b3ce6"),
        hex_rgba("#8cff3b"),
        hex_rgba("#f3ffe8"),
    ),
    "vfx_crescent_slash": (
        hex_rgba("#0c0e29"),
        hex_rgba("#4828b8"),
        hex_rgba("#1eb6ff"),
        hex_rgba("#90f7ff"),
        hex_rgba("#ffffff"),
    ),
    "vfx_lightning_rift": (
        hex_rgba("#070c1f"),
        hex_rgba("#1e40af"),
        hex_rgba("#38bdf8"),
        hex_rgba("#bae6fd"),
        hex_rgba("#ffffff"),
    ),
    "vfx_void_vortex": (
        hex_rgba("#080412"),
        hex_rgba("#311066"),
        hex_rgba("#c026d3"),
        hex_rgba("#22d3ee"),
        hex_rgba("#fdf4ff"),
    ),
    "vfx_fire_blast": (
        hex_rgba("#220808"),
        hex_rgba("#a81c1c"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_frost_nova": (
        hex_rgba("#07182b"),
        hex_rgba("#1b6ca8"),
        hex_rgba("#38bdf8"),
        hex_rgba("#cffafe"),
        hex_rgba("#ffffff"),
    ),
    "vfx_heal_pillar": (
        hex_rgba("#08241c"),
        hex_rgba("#0f8558"),
        hex_rgba("#34d399"),
        hex_rgba("#fde68a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_meteor_impact": (
        hex_rgba("#1e0a07"),
        hex_rgba("#9a2416"),
        hex_rgba("#f97316"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_dragon_beam": (
        hex_rgba("#210814"),
        hex_rgba("#b91c1c"),
        hex_rgba("#fb923c"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_arrow_barrage": (
        hex_rgba("#0d1626"),
        hex_rgba("#3b5b8c"),
        hex_rgba("#38bdf8"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_hit_spark": (
        hex_rgba("#1c1008"),
        hex_rgba("#d97706"),
        hex_rgba("#facc15"),
        hex_rgba("#fef9c3"),
        hex_rgba("#ffffff"),
    ),
    # Batch 0 (v0.14.0): 7 Per-Class Auto-Attack Flipbooks (36x36, 6 frames each)
    "vfx_auto_stab": (
        hex_rgba("#091529"),
        hex_rgba("#1e4e8c"),
        hex_rgba("#38bdf8"),
        hex_rgba("#bae6fd"),
        hex_rgba("#ffffff"),
    ),
    "vfx_auto_slash": (
        hex_rgba("#241206"),
        hex_rgba("#b45309"),
        hex_rgba("#facc15"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_auto_smash": (
        hex_rgba("#260c07"),
        hex_rgba("#b91c1c"),
        hex_rgba("#f97316"),
        hex_rgba("#fed7aa"),
        hex_rgba("#fff7ed"),
    ),
    "vfx_auto_ranged": (
        hex_rgba("#072116"),
        hex_rgba("#15803d"),
        hex_rgba("#4ade80"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_auto_magic_fire": (
        hex_rgba("#260707"),
        hex_rgba("#dc2626"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#fffbeb"),
    ),
    "vfx_auto_magic_water": (
        hex_rgba("#06162e"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#38bdf8"),
        hex_rgba("#a5f3fc"),
        hex_rgba("#ffffff"),
    ),
    "vfx_auto_magic_nature": (
        hex_rgba("#062012"),
        hex_rgba("#15803d"),
        hex_rgba("#22c55e"),
        hex_rgba("#a3e635"),
        hex_rgba("#f7fee7"),
    ),
}


class PixelCanvas:
    """Hard-edge integer level buffer: 0=empty, 1=shadow, 2=mid, 3=glow, 4=core, -1=outline."""

    def __init__(self, w: int, h: int) -> None:
        self.w = w
        self.h = h
        self.buf = [[0] * w for _ in range(h)]

    def set_max(self, x: int, y: int, val: int) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            if val > self.buf[y][x]:
                self.buf[y][x] = val

    def set_val(self, x: int, y: int, val: int) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            self.buf[y][x] = val

    def fill_disc(self, cx: float, cy: float, r: float, val: int) -> None:
        if r <= 0:
            return
        x0 = max(0, int(math.floor(cx - r - 1)))
        x1 = min(self.w - 1, int(math.ceil(cx + r + 1)))
        y0 = max(0, int(math.floor(cy - r - 1)))
        y1 = min(self.h - 1, int(math.ceil(cy + r + 1)))
        r2 = r * r
        for y in range(y0, y1 + 1):
            dy = y - cy
            for x in range(x0, x1 + 1):
                dx = x - cx
                if dx * dx + dy * dy <= r2:
                    self.set_max(x, y, val)

    def carve_disc(self, cx: float, cy: float, r: float) -> None:
        if r <= 0:
            return
        x0 = max(0, int(math.floor(cx - r - 1)))
        x1 = min(self.w - 1, int(math.ceil(cx + r + 1)))
        y0 = max(0, int(math.floor(cy - r - 1)))
        y1 = min(self.h - 1, int(math.ceil(cy + r + 1)))
        r2 = r * r
        for y in range(y0, y1 + 1):
            dy = y - cy
            for x in range(x0, x1 + 1):
                dx = x - cx
                if dx * dx + dy * dy <= r2:
                    self.buf[y][x] = 0

    def fill_ellipse(self, cx: float, cy: float, rx: float, ry: float, val: int) -> None:
        if rx <= 0 or ry <= 0:
            return
        x0 = max(0, int(math.floor(cx - rx - 1)))
        x1 = min(self.w - 1, int(math.ceil(cx + rx + 1)))
        y0 = max(0, int(math.floor(cy - ry - 1)))
        y1 = min(self.h - 1, int(math.ceil(cy + ry + 1)))
        for y in range(y0, y1 + 1):
            ny = (y - cy) / ry
            for x in range(x0, x1 + 1):
                nx = (x - cx) / rx
                if nx * nx + ny * ny <= 1.0:
                    self.set_max(x, y, val)

    def draw_ring_ellipse(
        self, cx: float, cy: float, rx: float, ry: float, thickness: float, val: int
    ) -> None:
        if rx <= 0 or ry <= 0:
            return
        x0 = max(0, int(math.floor(cx - rx - thickness - 1)))
        x1 = min(self.w - 1, int(math.ceil(cx + rx + thickness + 1)))
        y0 = max(0, int(math.floor(cy - ry - thickness - 1)))
        y1 = min(self.h - 1, int(math.ceil(cy + ry + thickness + 1)))
        in_rx = max(0.5, rx - thickness)
        in_ry = max(0.5, ry - thickness * (ry / max(1.0, rx)))
        for y in range(y0, y1 + 1):
            dy = y - cy
            for x in range(x0, x1 + 1):
                dx = x - cx
                outer = (dx / rx) ** 2 + (dy / ry) ** 2
                inner = (dx / in_rx) ** 2 + (dy / in_ry) ** 2
                if outer <= 1.0 and inner >= 1.0:
                    self.set_max(x, y, val)

    def draw_line(
        self, x0: float, y0: float, x1: float, y1: float, radius: float, val: int
    ) -> None:
        dist = math.hypot(x1 - x0, y1 - y0)
        steps = max(1, int(math.ceil(dist * 1.5)))
        for i in range(steps + 1):
            t = i / steps
            px = x0 + (x1 - x0) * t
            py = y0 + (y1 - y0) * t
            if radius <= 0.6:
                self.set_max(int(round(px)), int(round(py)), val)
            else:
                self.fill_disc(px, py, radius, val)

    def fill_rect(self, x: int, y: int, w: int, h: int, val: int) -> None:
        for yy in range(max(0, y), min(self.h, y + h)):
            for xx in range(max(0, x), min(self.w, x + w)):
                self.set_max(xx, yy, val)

    def draw_cross(self, cx: int, cy: int, arm: int, val: int) -> None:
        for d in range(-arm, arm + 1):
            self.set_max(cx + d, cy, val)
            self.set_max(cx, cy + d, val)

    def erode(self, strength: float, seed: int) -> None:
        """Discrete hard-edge pixel erosion for crisp dissipation (zero soft alpha)."""
        if strength <= 0.0:
            return
        out = [row[:] for row in self.buf]
        for y in range(self.h):
            for x in range(self.w):
                v = self.buf[y][x]
                if v <= 0:
                    continue
                # Higher levels resist erosion slightly longer than outer rim
                n = hash2(x // 2, y // 2, seed) * 0.65 + hash2(x, y, seed + 17) * 0.35
                threshold = strength * (1.18 - v * 0.12)
                if n < threshold:
                    out[y][x] = 0
                elif n < threshold + 0.14 and v > 1:
                    out[y][x] = v - 1
        self.buf = out

    def to_image(self, palette: Palette, outline: bool = True) -> Image.Image:
        img = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        px = img.load()
        c_out, c1, c2, c3, c4 = palette
        ramp = {1: c1, 2: c2, 3: c3, 4: c4}

        # First pass: draw opaque levels
        for y in range(self.h):
            row = self.buf[y]
            for x in range(self.w):
                v = row[x]
                if v >= 1:
                    px[x, y] = ramp[min(4, v)]

        # Second pass: crisp 1px dark-hue rim outline on 4-neighbors
        if outline:
            for y in range(self.h):
                for x in range(self.w):
                    if self.buf[y][x] != 0:
                        continue
                    if (
                        (x > 0 and self.buf[y][x - 1] >= 1)
                        or (x + 1 < self.w and self.buf[y][x + 1] >= 1)
                        or (y > 0 and self.buf[y - 1][x] >= 1)
                        or (y + 1 < self.h and self.buf[y + 1][x] >= 1)
                    ):
                        px[x, y] = c_out
        return img


# ============================================================================
# 12 Canonical Hi-Bit Pixel VFX Flipbook Generators
# ============================================================================

def gen_vine_eruption(f: int, n: int) -> PixelCanvas:
    """72x80, 8 frames: massive thorny emerald vine cage erupting upward + wide rune ring."""
    c = PixelCanvas(72, 80)
    t = f / (n - 1)
    cx, base_y = 36, 72
    grow = min(1.0, t * 2.15 + 0.14)
    erode = max(0.0, (t - 0.68) / 0.32)

    # Wide bold ground emerald rune ring (fills ~92% of 72px width)
    ring_rx = 33 * (0.55 + 0.45 * grow)
    ring_ry = 11.5 * (0.55 + 0.45 * grow)
    c.draw_ring_ellipse(cx, base_y, ring_rx, ring_ry, 4.2, 1)
    c.draw_ring_ellipse(cx, base_y, ring_rx - 1.2, max(3, ring_ry - 0.8), 3.0, 2)
    c.draw_ring_ellipse(cx, base_y, ring_rx - 2.4, max(2, ring_ry - 1.6), 1.8, 4 if t < 0.60 else 3)

    # Central erupting emerald energy surge inside the vine cage
    surge_h = 62 * math.sin(min(1.0, t * 1.25 + 0.1) * math.pi)
    if surge_h > 6:
        c.fill_ellipse(cx, base_y - surge_h * 0.48, 12, surge_h * 0.48, 2)
        c.fill_ellipse(cx, base_y - surge_h * 0.46, 7, surge_h * 0.40, 3)
        if t < 0.55:
            c.fill_ellipse(cx, base_y - surge_h * 0.42, 3.5, surge_h * 0.30, 4)

    # 6 thick coiling thorny vines spiraling up to fill 90%+ of cell height & width
    vine_specs = [
        (-24, 1.0, 0.0),
        (24, -1.0, 1.05),
        (-16, 1.0, 2.1),
        (16, -1.0, 3.15),
        (-8, 1.0, 4.2),
        (8, -1.0, 5.25),
    ]
    max_h = 68 * grow
    for idx, (ox, spin, phase) in enumerate(vine_specs):
        steps = 30
        for s in range(steps):
            u = s / (steps - 1)
            if u > grow:
                break
            ang = phase + u * 4.8 * spin + t * 2.4
            rad = (29 - u * 5) * (0.88 + 0.12 * math.sin(u * 6))
            vx = cx + math.cos(ang) * rad + ox * 0.12
            vy = base_y - u * max_h
            thick = 4.6 * (1.0 - u * 0.38)
            c.fill_disc(vx, vy, thick, 1)
            c.fill_disc(vx - 0.5, vy - 0.5, max(1.4, thick - 1.3), 2)
            if s % 2 == 0:
                c.fill_disc(vx, vy - 0.8, max(1.0, thick - 2.3), 3)
            # Bold sharp thorn spikes sticking outward
            if s % 4 == 2 and u > 0.10:
                dir_x = 1 if (s + idx) % 2 == 0 else -1
                c.draw_line(vx, vy, vx + dir_x * 9, vy - 6, 1.6, 2)
                c.draw_line(vx, vy, vx + dir_x * 9, vy - 6, 1.0, 3)
                c.set_max(int(round(vx + dir_x * 9)), int(round(vy - 6)), 4)

    # Bright white-green core runes / leaf shards snapping off across full frame
    for k in range(12):
        ang = k * (math.pi * 2 / 12) + t * 3.2
        px = int(round(cx + math.cos(ang) * (18 + t * 15)))
        py = int(round(base_y - 10 - (k % 6) * 10 - t * 14))
        c.fill_rect(px - 1, py - 1, 3, 3, 4 if (k + f) % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.86, seed=100 + f * 31)
    return c


def gen_toxic_bloom(f: int, n: int) -> PixelCanvas:
    """72x72, 8 frames: massive billowing violet-emerald spore cloud + bold bursting acid bubbles."""
    c = PixelCanvas(72, 72)
    t = f / (n - 1)
    cx, cy = 36, 40
    grow = min(1.0, t * 2.25 + 0.16)
    erode = max(0.0, (t - 0.66) / 0.34)

    # Massive billowing purple cloud puffs filling 88-94% of 72x72 box
    puffs = [
        (0, -4, 23),
        (-20, 4, 17),
        (20, 3, 17),
        (-14, -18, 16),
        (15, -17, 15),
        (0, 14, 16),
        (-22, -10, 13),
        (22, -9, 13),
        (0, -22, 14),
    ]
    for i, (ox, oy, rad) in enumerate(puffs):
        scale = 0.48 + 0.58 * grow
        drift_y = -t * (7 + (i % 3) * 3)
        px = cx + ox * scale
        py = cy + oy * scale + drift_y
        r = rad * scale
        c.fill_disc(px, py, r, 1)
        c.fill_disc(px - 1.2, py - 2.0, r * 0.78, 2)

    # Large bright acid-lime bursting bubbles & glowing cores
    bubbles = [
        (-18, -10, 9.0, 0.10),
        (17, -8, 8.5, 0.18),
        (0, -21, 9.5, 0.06),
        (-10, 9, 8.0, 0.22),
        (12, 8, 8.0, 0.26),
        (1, -3, 10.5, 0.02),
        (-22, 4, 7.0, 0.28),
        (22, 2, 7.0, 0.30),
    ]
    for i, (bx, by, br, delay) in enumerate(bubbles):
        bt = max(0.0, min(1.0, (t - delay) * 2.0))
        if bt <= 0:
            continue
        px = cx + bx * (0.68 + 0.38 * bt)
        py = cy + by * (0.68 + 0.38 * bt) - bt * 8
        r = br * (0.58 + 0.50 * bt)
        if bt < 0.72:
            c.fill_disc(px, py, r, 3)
            c.fill_disc(px - 1.5, py - 1.5, max(1.8, r * 0.48), 4)
        else:
            # Bold popped bubble ring + toxic droplets
            c.draw_ring_ellipse(px, py, r * 1.22, r * 1.22, 2.2, 3)
            for d in range(6):
                a = d * math.pi / 3 + i
                c.fill_rect(
                    int(round(px + math.cos(a) * (r + 3))),
                    int(round(py + math.sin(a) * (r + 3))),
                    2,
                    2,
                    4,
                )

    # Dense rising spore motes across the full width
    for k in range(14):
        sx = int(round(cx + math.sin(k * 2.1 + t * 4.2) * (12 + (k % 5) * 5)))
        sy = int(round(cy + 24 - t * 54 - (k % 4) * 5))
        c.fill_rect(sx, sy, 3, 3, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.86, seed=200 + f * 37)
    return c


def gen_crescent_slash(f: int, n: int) -> PixelCanvas:
    """96x80, 8 frames: massive sweeping wide-arc smear crescent filling 92% of cell."""
    c = PixelCanvas(96, 80)
    t = f / (n - 1)
    cx, cy = 46, 41
    erode = max(0.0, (t - 0.64) / 0.36)

    # Wide sweeping arc angle window advances swiftly across full 96x80 frame
    head_ang = -2.45 + min(1.0, t * 1.48) * 3.95
    arc_span = 2.68 * (1.0 - max(0.0, t - 0.62) * 0.85)
    tail_ang = head_ang - arc_span

    r_outer = 43 + t * 4
    r_inner = 15 + t * 8

    for y in range(c.h):
        dy = (y - cy) * 1.14
        for x in range(c.w):
            dx = x - cx
            dist = math.hypot(dx, dy)
            if dist < r_inner or dist > r_outer:
                continue
            ang = math.atan2(dy, dx)
            rel = ang - tail_ang
            while rel < -math.pi:
                rel += math.pi * 2
            while rel > math.pi:
                rel -= math.pi * 2
            if 0 <= rel <= arc_span:
                u = rel / max(0.01, arc_span)  # 0=tail, 1=leading edge
                taper = math.sin(u * math.pi) ** 0.45
                local_in = r_outer - (r_outer - r_inner) * taper
                if dist >= local_in:
                    radial_u = (dist - local_in) / max(1.0, r_outer - local_in)
                    if radial_u > 0.64 and u > 0.28:
                        c.set_max(x, y, 4)
                    elif radial_u > 0.36 and u > 0.16:
                        c.set_max(x, y, 3)
                    elif u > 0.08:
                        c.set_max(x, y, 2)
                    else:
                        c.set_max(x, y, 1)

    # Secondary inner speed-line crescent echo for ARPG smear weight
    for y in range(c.h):
        dy = (y - cy) * 1.14
        for x in range(c.w):
            dx = x - cx
            dist = math.hypot(dx, dy)
            if dist < r_inner - 6 or dist > r_inner - 1:
                continue
            ang = math.atan2(dy, dx)
            rel = ang - (tail_ang + 0.35)
            while rel < -math.pi:
                rel += math.pi * 2
            while rel > math.pi:
                rel -= math.pi * 2
            if 0 <= rel <= arc_span * 0.72:
                c.set_max(x, y, 3 if rel > arc_span * 0.35 else 2)

    # Bold impact flash & flying slash sparks along leading edge
    tip_x = cx + math.cos(head_ang) * (r_outer - 5)
    tip_y = cy + math.sin(head_ang) * (r_outer - 5) / 1.14
    if t < 0.78:
        c.fill_disc(tip_x, tip_y, 5.5, 4)
        c.draw_cross(int(round(tip_x)), int(round(tip_y)), 11, 4)
    for k in range(10):
        a = head_ang - k * 0.24
        sx = int(round(cx + math.cos(a) * (r_outer + 1 + (k % 3) * 2)))
        sy = int(round(cy + math.sin(a) * (r_outer + 1) / 1.14))
        c.fill_rect(sx - 1, sy - 1, 3, 3, 4 if k < 4 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=300 + f * 41)
    return c


def gen_lightning_rift(f: int, n: int) -> PixelCanvas:
    """96x72, 8 frames: massive jagged radial lightning rift cracking across 92% of cell."""
    c = PixelCanvas(96, 72)
    t = f / (n - 1)
    cx, cy = 48, 36
    erode = max(0.0, (t - 0.66) / 0.34)

    # Thick central vertical sky bolt + jagged zigzag segments
    pts = [
        (cx + int(math.sin(f * 2.1) * 8), 2),
        (cx - 14 + (f % 3) * 4, 16),
        (cx + 12 - (f % 2) * 5, 30),
        (cx - 8, 46),
        (cx + 10, 68),
    ]
    core_r = 4.4 if t < 0.55 else 2.8
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        c.draw_line(x0, y0, x1, y1, core_r + 2.8, 1)
        c.draw_line(x0, y0, x1, y1, core_r + 1.4, 2)
        c.draw_line(x0, y0, x1, y1, core_r, 3)
        c.draw_line(x0, y0, x1, y1, max(1.4, core_r - 1.4), 4)

    # Wide radial cracking lightning branches reaching 90%+ of 96x72 frame
    branch_angles = [-2.9, -2.35, -1.75, -0.95, -0.35, 0.2, 0.8, 1.5, 2.25, 2.85]
    reach = 30 + min(1.0, t * 2.2 + 0.15) * 16
    for bi, ang in enumerate(branch_angles):
        bx, by = float(cx), float(cy)
        segs = 4
        for s in range(segs):
            jitter = (hash2(bi, s + f * 7, 404) - 0.5) * 0.90
            a2 = ang + jitter
            step = reach / segs
            nx = bx + math.cos(a2) * step
            ny = by + math.sin(a2) * step * 0.76
            rad = max(1.0, (3.2 - s * 0.55) * (1.0 - erode * 0.45))
            c.draw_line(bx, by, nx, ny, rad + 1.8, 1)
            c.draw_line(bx, by, nx, ny, rad + 0.9, 2)
            c.draw_line(bx, by, nx, ny, rad, 4 if s < 2 else 3)
            bx, by = nx, ny

    # Bold peak center discharge star + shock ring
    if 0.05 <= t <= 0.72:
        c.draw_ring_ellipse(cx, cy, 24 + t * 18, 14 + t * 10, 2.5, 2)
        c.fill_disc(cx, cy, 12, 3)
        c.fill_disc(cx, cy, 7.5, 4)
        c.draw_cross(cx, cy, 22, 4)

    if erode > 0:
        c.erode(erode * 0.86, seed=400 + f * 43)
    return c


def gen_void_vortex(f: int, n: int) -> PixelCanvas:
    """96x96, 10 frames: massive obsidian singularity with wide swirling magenta/cyan arms."""
    c = PixelCanvas(96, 96)
    t = f / (n - 1)
    cx, cy = 48, 48
    grow = min(1.0, t * 2.3 + 0.15)
    erode = max(0.0, (t - 0.70) / 0.30)

    # Wide outer swirling spiral accretion arms filling 92% of 96x96 box
    max_r = 45 * (0.55 + 0.45 * grow)
    arms = 5
    for a_idx in range(arms):
        base_ang = a_idx * (math.pi * 2 / arms) + t * 5.2
        for s in range(30):
            u = s / 29.0
            r = 12 + u * (max_r - 12)
            ang = base_ang + u * 2.9
            px = cx + math.cos(ang) * r
            py = cy + math.sin(ang) * r * 0.86
            thick = 4.6 * (1.0 - u * 0.45)
            lvl = 3 if (a_idx % 2 == 0 and u < 0.62) else 2
            c.fill_disc(px, py, thick + 1.4, 1)
            c.fill_disc(px, py, thick, lvl)
            if u < 0.34:
                c.fill_disc(px, py, max(1.4, thick - 1.4), 4)

    # Thick bright accretion rim ring
    ring_r = 21 + 7 * math.sin(t * math.pi)
    c.draw_ring_ellipse(cx, cy, ring_r + 4, (ring_r + 4) * 0.86, 4.0, 2)
    c.draw_ring_ellipse(cx, cy, ring_r, ring_r * 0.86, 3.0, 3)
    c.draw_ring_ellipse(cx, cy, ring_r - 1.5, (ring_r - 1.5) * 0.86, 1.8, 4)

    # Dark obsidian singularity core
    core_r = 14 * (0.55 + 0.45 * math.sin(min(1.0, t * 1.25) * math.pi))
    if core_r > 2:
        c.carve_disc(cx, cy, core_r)
        c.fill_disc(cx, cy, core_r - 1.8, 1)

    # Dense orbiting pixel debris shards
    for k in range(14):
        ang = k * 0.45 + t * 6.5
        r = 26 + (k % 4) * 5 + t * 5
        px = int(round(cx + math.cos(ang) * r))
        py = int(round(cy + math.sin(ang) * r * 0.86))
        c.fill_rect(px - 1, py - 1, 3, 3, 4 if k % 3 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.86, seed=500 + f * 47)
    return c


def gen_fire_blast(f: int, n: int) -> PixelCanvas:
    """72x72, 8 frames: massive blazing white-yellow explosion + wide crimson shockwave."""
    c = PixelCanvas(72, 72)
    t = f / (n - 1)
    cx, cy = 36, 37
    erode = max(0.0, (t - 0.64) / 0.36)

    # Wide expanding shockwave ring filling ~94% of 72x72
    ring_r = 14 + t * 20
    c.draw_ring_ellipse(cx, cy, ring_r, ring_r * 0.88, 4.2 * (1.0 - t * 0.4), 1)
    c.draw_ring_ellipse(cx, cy, ring_r - 1.2, (ring_r - 1.2) * 0.88, 2.8 * (1.0 - t * 0.4), 2)

    # Huge jagged flame crown petals
    petals = 12
    base_r = 27 * math.sin(min(1.0, t * 1.2 + 0.14) * math.pi)
    if base_r > 3:
        c.fill_disc(cx, cy, base_r, 1)
        c.fill_disc(cx, cy, base_r * 0.84, 2)
        for p_i in range(petals):
            ang = p_i * (math.pi * 2 / petals) + t * 1.2
            spike_len = min(34.0, base_r * (1.28 + 0.22 * math.sin(p_i * 2.7 + f)))
            tx = cx + math.cos(ang) * spike_len
            ty = cy + math.sin(ang) * spike_len - 2
            c.draw_line(cx, cy, tx, ty, 4.2 * (1.0 - t * 0.35), 2)
            c.draw_line(cx, cy, cx + (tx - cx) * 0.76, cy + (ty - cy) * 0.76, 3.0, 3)

        if t < 0.70:
            c.fill_disc(cx, cy - 1, base_r * 0.56, 3)
            c.fill_disc(cx, cy - 1, base_r * 0.34, 4)

    # Flying sparks / embers
    for k in range(14):
        ang = k * 0.46 + 0.3
        dist = 18 + t * 17 + (k % 3) * 3
        ex = int(round(cx + math.cos(ang) * dist))
        ey = int(round(cy + math.sin(ang) * dist - t * 6))
        c.fill_rect(ex - 1, ey - 1, 3, 3, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=600 + f * 53)
    return c


def gen_frost_nova(f: int, n: int) -> PixelCanvas:
    """80x72, 8 frames: massive radial ice crystal spikes filling 92% of cell."""
    c = PixelCanvas(80, 72)
    t = f / (n - 1)
    cx, cy = 40, 46
    grow = min(1.0, t * 2.3 + 0.16)
    erode = max(0.0, (t - 0.65) / 0.35)

    # Wide ground frost ring
    c.draw_ring_ellipse(cx, cy + 7, 37 * grow, 13 * grow, 4.0, 1)
    c.draw_ring_ellipse(cx, cy + 7, 35 * grow, 12 * grow, 2.5, 3)

    # 9 tall, thick razor-sharp ice crystal spikes bursting outward
    spikes = [
        (-math.pi * 0.5, 43),
        (-math.pi * 0.68, 40),
        (-math.pi * 0.32, 40),
        (-math.pi * 0.85, 37),
        (-math.pi * 0.15, 37),
        (-math.pi * 0.96, 34),
        (-math.pi * 0.04, 34),
        (math.pi * 0.12, 26),
        (math.pi * 0.88, 26),
    ]
    for i, (ang, length) in enumerate(spikes):
        L = length * grow
        ex = cx + math.cos(ang) * L
        ey = cy + math.sin(ang) * L * 0.90
        steps = 18
        for s in range(steps):
            u = s / (steps - 1)
            px = cx + (ex - cx) * u
            py = cy + (ey - cy) * u
            w_rad = (1.0 - u) * 5.8 + 0.9
            c.fill_disc(px, py, w_rad, 1)
            c.fill_disc(px - 0.6, py - 0.6, max(1.0, w_rad * 0.74), 2)
            c.fill_disc(px - 1.0, py - 1.0, max(0.8, w_rad * 0.45), 3)
            if u > 0.40 or u < 0.22:
                c.set_max(int(round(px)), int(round(py)), 4)

    # Central glacial star flash
    if t < 0.68:
        c.fill_disc(cx, cy, 8.5, 4)
        c.draw_cross(cx, cy, 16, 4)

    # Flying diamond ice shards
    for k in range(12):
        ang = k * (math.pi * 2 / 12) + 0.2
        d = 20 + t * 18
        sx = int(round(cx + math.cos(ang) * d))
        sy = int(round(cy + math.sin(ang) * d * 0.78))
        c.draw_cross(sx, sy, 2, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.86, seed=700 + f * 59)
    return c


def gen_heal_pillar(f: int, n: int) -> PixelCanvas:
    """64x88, 8 frames: wide towering emerald-gold sanctuary pillar + bold pixel crosses."""
    c = PixelCanvas(64, 88)
    t = f / (n - 1)
    cx, base_y = 32, 78
    erode = max(0.0, (t - 0.68) / 0.32)

    # Wide base sanctuary halo ring filling ~92% of 64px width
    ring_rx = 29 * (0.65 + 0.35 * math.sin(min(1.0, t * 1.3) * math.pi))
    c.draw_ring_ellipse(cx, base_y, ring_rx, 9.5, 4.0, 1)
    c.draw_ring_ellipse(cx, base_y, ring_rx - 1.2, 8.2, 2.5, 3)
    c.draw_ring_ellipse(cx, base_y, ring_rx * 0.68, 5.5, 1.6, 4)

    # Wide towering luminous vertical beam column
    beam_w = int(round(22 * math.sin(min(1.0, t * 1.12 + 0.16) * math.pi)))
    top_y = int(round(base_y - 74 * min(1.0, t * 2.5 + 0.30)))
    if beam_w >= 2:
        c.fill_rect(cx - beam_w, top_y, beam_w * 2, base_y - top_y, 1)
        inner1 = max(2, int(beam_w * 0.76))
        c.fill_rect(cx - inner1, top_y + 2, inner1 * 2, base_y - top_y - 2, 2)
        inner2 = max(1, int(beam_w * 0.50))
        c.fill_rect(cx - inner2, top_y + 3, inner2 * 2, base_y - top_y - 3, 3)
        inner3 = max(1, int(beam_w * 0.26))
        c.fill_rect(cx - inner3, top_y + 5, inner3 * 2, base_y - top_y - 5, 4)

    # Bold rising pixel '+' crosses and golden-white sparkles
    crosses = [(-18, 0.0), (17, 0.14), (-10, 0.28), (12, 0.42), (0, 0.18), (-4, 0.58)]
    for ox, phase in crosses:
        u = (t * 1.15 + phase) % 1.0
        px = int(round(cx + ox + math.sin(u * 6.0) * 2.5))
        py = int(round(base_y - 8 - u * 68))
        c.draw_cross(px, py, 5, 2)
        c.draw_cross(px, py, 4, 3)
        c.draw_cross(px, py, 3, 4)

    for k in range(10):
        px = int(round(cx + math.sin(k * 1.9 + t * 4) * 24))
        py = int(round(base_y - 6 - ((t * 72 + k * 9) % 72)))
        c.fill_rect(px - 1, py - 1, 3, 3, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.84, seed=800 + f * 61)
    return c


def gen_meteor_impact(f: int, n: int) -> PixelCanvas:
    """88x88, 8 frames: giant blazing meteor -> massive shockwave, fire plume & rock debris."""
    c = PixelCanvas(88, 88)
    t = f / (n - 1)
    cx, gy = 44, 70
    erode = max(0.0, (t - 0.68) / 0.32)

    if t < 0.36:
        # Giant descending blazing meteor from top-left to ground center
        u = t / 0.36
        mx = 16 + (cx - 16) * u
        my = 14 + (gy - 14) * u
        c.draw_line(mx - 26, my - 30, mx, my, 9.0, 1)
        c.draw_line(mx - 22, my - 25, mx, my, 6.8, 2)
        c.draw_line(mx - 15, my - 17, mx, my, 4.5, 3)
        c.fill_disc(mx, my, 14, 1)
        c.fill_disc(mx, my, 10.5, 2)
        c.fill_disc(mx + 1, my + 1, 7.0, 3)
        c.fill_disc(mx + 1, my + 1, 4.0, 4)
    else:
        # Massive impact detonation + wide isometric shockwave + towering fire plume
        u = (t - 0.36) / 0.64
        ring_rx = 18 + u * 24
        ring_ry = 7 + u * 10
        c.draw_ring_ellipse(cx, gy, ring_rx, ring_ry, 5.0 * (1.0 - u * 0.35), 1)
        c.draw_ring_ellipse(cx, gy, ring_rx - 1.2, ring_ry - 0.6, 3.2 * (1.0 - u * 0.35), 3)

        plume_h = 62 * math.sin(min(1.0, u * 1.12 + 0.12) * math.pi)
        if plume_h > 5:
            c.fill_ellipse(cx, gy - plume_h * 0.48, 24 * (1.0 - u * 0.25), plume_h * 0.56, 1)
            c.fill_ellipse(cx, gy - plume_h * 0.48, 18 * (1.0 - u * 0.25), plume_h * 0.46, 2)
            c.fill_ellipse(cx, gy - plume_h * 0.40, 12 * (1.0 - u * 0.30), plume_h * 0.34, 3)
            if u < 0.52:
                c.fill_disc(cx, gy - 10, 11, 4)

        debris = [
            (-1.0, 44),
            (-0.62, 56),
            (0.62, 54),
            (1.0, 42),
            (-0.30, 62),
            (0.32, 60),
            (-0.85, 30),
            (0.85, 32),
        ]
        for di, (dx_dir, peak_h) in enumerate(debris):
            rx = cx + dx_dir * (12 + u * 30)
            ry = gy - math.sin(u * math.pi) * peak_h - 4
            c.fill_disc(rx, ry, 4.0 if di % 2 == 0 else 3.0, 1)
            c.fill_disc(rx - 0.6, ry - 0.6, 2.2, 3 if di % 2 == 0 else 2)

    if erode > 0:
        c.erode(erode * 0.86, seed=900 + f * 67)
    return c


def gen_dragon_beam(f: int, n: int) -> PixelCanvas:
    """96x48, 8 frames: massive full-height horizontal energy torrent + crackling plasma arcs."""
    c = PixelCanvas(96, 48)
    t = f / (n - 1)
    cy = 24
    erode = max(0.0, (t - 0.68) / 0.32)

    beam_len = int(round(90 * min(1.0, t * 2.9 + 0.28)))
    half_h = 17.5 * math.sin(min(1.0, t * 1.12 + 0.14) * math.pi)
    half_h = max(4.5, half_h)

    # Massive beam muzzle flare on left
    c.fill_disc(10, cy, min(21.0, half_h * 1.18), 2)
    c.fill_disc(10, cy, min(14.0, half_h * 0.78), 4)

    # Full-width horizontal torrent with rippling plasma edge
    for x in range(6, min(c.w - 3, 6 + beam_len)):
        wave = math.sin(x * 0.25 - t * 14.0) * 2.6
        local_h = min(21.0, half_h + wave)
        for dy in range(-int(local_h) - 1, int(local_h) + 2):
            ad = abs(dy)
            if ad <= local_h * 0.34:
                c.set_max(x, cy + dy, 4)
            elif ad <= local_h * 0.62:
                c.set_max(x, cy + dy, 3)
            elif ad <= local_h * 0.86:
                c.set_max(x, cy + dy, 2)
            elif ad <= local_h:
                c.set_max(x, cy + dy, 1)

    # Bold crackling edge plasma arcs
    for k in range(3):
        prev_x, prev_y = 10.0, float(cy)
        for s in range(1, 7):
            nx = 10 + (beam_len - 8) * (s / 6.0)
            ny = cy + math.sin(s * 2.3 + k * 2.1 + f * 1.7) * min(21.0, half_h + 4.0)
            c.draw_line(prev_x, prev_y, nx, ny, 1.3, 3 if k > 0 else 4)
            prev_x, prev_y = nx, ny

    # Giant impact burst at beam tip
    tip_x = min(c.w - 6, 6 + beam_len)
    c.fill_disc(tip_x, cy, min(20.0, half_h * 1.05), 3)
    c.fill_disc(tip_x, cy, min(12.0, half_h * 0.56), 4)

    if erode > 0:
        c.erode(erode * 0.86, seed=1000 + f * 71)
    return c


def gen_arrow_barrage(f: int, n: int) -> PixelCanvas:
    """80x80, 8 frames: dense bold diagonal smear-frame arrow rain filling 90% of cell."""
    c = PixelCanvas(80, 80)
    t = f / (n - 1)
    erode = max(0.0, (t - 0.70) / 0.30)

    arrows = [
        (12, 62, 0.00),
        (26, 68, 0.06),
        (40, 62, 0.03),
        (54, 70, 0.10),
        (68, 64, 0.14),
        (18, 72, 0.18),
        (34, 74, 0.22),
        (48, 66, 0.16),
        (62, 72, 0.26),
        (72, 70, 0.28),
    ]
    for i, (tx, ty, delay) in enumerate(arrows):
        u = (t - delay) * 1.85
        if u < 0.0:
            continue
        if u < 0.76:
            prog = u / 0.76
            hx = tx - 28 * (1.0 - prog)
            hy = ty - 60 * (1.0 - prog)
            sx = hx - 14
            sy = hy - 26
            c.draw_line(sx, sy, hx, hy, 2.5, 1)
            c.draw_line(sx, sy, hx, hy, 1.6, 2)
            c.draw_line(hx - 6, hy - 12, hx, hy, 1.4, 3)
            c.fill_disc(hx, hy, 2.6, 4)
        else:
            iu = min(1.0, (u - 0.76) / 0.24)
            spark_r = int(round(9 * (1.0 - iu * 0.45)))
            c.draw_cross(tx, ty, spark_r, 4 if iu < 0.55 else 3)
            c.draw_line(tx - 7, ty - 14, tx, ty, 1.5, 2)
            c.draw_ring_ellipse(tx, ty, 6 + iu * 8, 2.5 + iu * 3.5, 1.8, 3)

    if erode > 0:
        c.erode(erode * 0.84, seed=1100 + f * 73)
    return c


def gen_hit_spark(f: int, n: int) -> PixelCanvas:
    """40x40, 6 frames: bold 4-point star flash + diagonal spikes filling 92% of cell."""
    c = PixelCanvas(40, 40)
    t = f / (n - 1)
    cx, cy = 20, 20
    erode = max(0.0, (t - 0.58) / 0.42)

    arm = int(round(18 * math.sin(min(1.0, t * 1.25 + 0.18) * math.pi)))
    if arm > 1:
        c.draw_line(cx - arm, cy, cx + arm, cy, 2.8 * (1.0 - t * 0.45), 2)
        c.draw_line(cx, cy - arm, cx, cy + arm, 2.8 * (1.0 - t * 0.45), 2)
        c.draw_line(cx - arm, cy, cx + arm, cy, 1.4, 4)
        c.draw_line(cx, cy - arm, cx, cy + arm, 1.4, 4)

        diag = int(round(arm * 0.72))
        c.draw_line(cx - diag, cy - diag, cx + diag, cy + diag, 1.6, 3)
        c.draw_line(cx - diag, cy + diag, cx + diag, cy - diag, 1.6, 3)

        if t < 0.55:
            c.fill_disc(cx, cy, 6.0, 4)

    for k in range(8):
        ang = k * (math.pi / 4) + 0.35
        d = 7 + t * 11
        sx = int(round(cx + math.cos(ang) * d))
        sy = int(round(cy + math.sin(ang) * d))
        c.fill_rect(sx - 1, sy - 1, 3, 3, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=1200 + f * 79)
    return c


# ============================================================================
# Batch 0 (v0.14.0): 7 Per-Class Compact Auto-Attack Flipbooks (36x36, 6 frames)
# ============================================================================


def gen_auto_stab(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: silver-cyan needle-sharp horizontal spear smear + 4-pt glint + piercing ring."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cy = 18
    erode = 0.0 if f < 4 else (0.42 if f == 4 else 0.78)

    # Needle-sharp horizontal thrust smear advancing left -> right
    prog = min(1.0, t * 1.65 + 0.15)
    tip_x = 12 + prog * 21
    tail_x = max(2.0, tip_x - (24.0 * (1.0 - max(0.0, t - 0.5) * 0.7)))

    if f <= 4:
        # Outer thrust smear + razor-bright white core
        c.draw_line(tail_x, cy, tip_x, cy, 2.2 * (1.0 - t * 0.35), 1)
        c.draw_line(tail_x + 2, cy, tip_x, cy, 1.5 * (1.0 - t * 0.25), 2)
        c.draw_line(tail_x + 5, cy, tip_x, cy, 0.9, 3)
        c.draw_line(tail_x + 8, cy, tip_x, cy, 0.5, 4)
        # Sharp tapered needle tip
        tx = int(round(tip_x))
        c.set_max(tx + 1, cy, 4)
        c.set_max(tx, cy - 1, 3)
        c.set_max(tx, cy + 1, 3)
        # Parallel speed lines above & below shaft
        c.draw_line(tail_x + 3, cy - 4, tip_x - 6, cy - 4, 0.5, 2)
        c.draw_line(tail_x + 5, cy + 4, tip_x - 5, cy + 4, 0.5, 2)

    # Piercing vertical shock ring around impact point (F2-F5)
    if f >= 1:
        ru = min(1.0, (f - 0.5) / 4.0)
        rx = 2.6 + ru * 3.2
        ry = 5.5 + ru * 7.5
        c.draw_ring_ellipse(23, cy, rx, ry, 1.6, 2 if f >= 3 else 3)
        if f in (1, 2):
            c.draw_ring_ellipse(23, cy, rx - 0.8, ry - 1.2, 0.9, 4)

    # Crisp 4-point star glint at piercing impact point
    if 1 <= f <= 4:
        arm = 9 if f == 2 else (7 if f in (1, 3) else 4)
        c.draw_cross(26, cy, arm, 3)
        c.draw_cross(26, cy, max(2, arm - 2), 4)
        c.fill_disc(26, cy, 2.2 if f == 2 else 1.5, 4)

    if erode > 0:
        c.erode(erode, seed=1301 + f * 29)
    return c


def gen_auto_slash(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: bright gold-white compact diagonal crescent smear arc + sharp impact glint."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cx, cy = 17, 19
    erode = 0.0 if f < 4 else (0.42 if f == 4 else 0.78)

    head_ang = -2.2 + min(1.0, t * 1.55 + 0.12) * 3.35
    arc_span = 2.05 * (1.0 - max(0.0, t - 0.55) * 0.65)
    tail_ang = head_ang - arc_span
    r_outer = 15.0 + t * 1.5
    r_inner = 6.0 + t * 3.0

    for y in range(c.h):
        dy = (y - cy) * 1.08
        for x in range(c.w):
            dx = x - cx
            dist = math.hypot(dx, dy)
            if dist < r_inner or dist > r_outer:
                continue
            ang = math.atan2(dy, dx)
            rel = ang - tail_ang
            while rel < -math.pi:
                rel += math.pi * 2
            while rel > math.pi:
                rel -= math.pi * 2
            if 0.0 <= rel <= arc_span:
                u = rel / max(0.01, arc_span)
                taper = math.sin(u * math.pi) ** 0.5
                local_in = r_outer - (r_outer - r_inner) * taper
                if dist >= local_in:
                    ru = (dist - local_in) / max(1.0, r_outer - local_in)
                    if ru > 0.66 and u > 0.30:
                        c.set_max(x, y, 4)
                    elif ru > 0.38 and u > 0.16:
                        c.set_max(x, y, 3)
                    elif u > 0.08:
                        c.set_max(x, y, 2)
                    else:
                        c.set_max(x, y, 1)

    # Sharp impact glint at arc leading edge
    tip_x = cx + math.cos(head_ang) * (r_outer - 2.0)
    tip_y = cy + math.sin(head_ang) * (r_outer - 2.0) / 1.08
    if f <= 3:
        c.draw_cross(int(round(tip_x)), int(round(tip_y)), 5 if f in (1, 2) else 3, 4)
        c.fill_disc(tip_x, tip_y, 2.0, 4)

    # Crisp golden slash sparks
    for k in range(5):
        a = head_ang - k * 0.35
        sx = int(round(cx + math.cos(a) * (r_outer + 1.2)))
        sy = int(round(cy + math.sin(a) * (r_outer + 1.2) / 1.08))
        c.set_max(sx, sy, 4 if k < 2 else 3)

    if erode > 0:
        c.erode(erode, seed=1401 + f * 31)
    return c


def gen_auto_smash(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: fiery orange-amber overhead hammer swing + ground shockwave + stone debris."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cx, gy = 18, 27
    erode = 0.0 if f < 4 else (0.40 if f == 4 else 0.78)

    # Overhead diagonal heavy hammer swing arc (F1-F3)
    if f <= 3:
        prog = min(1.0, (f + 0.5) / 2.6)
        head_ang = -2.45 + prog * 2.15
        tail_ang = head_ang - 1.45
        for y in range(2, 29):
            dy = y - 22
            for x in range(2, 34):
                dx = x - 16
                dist = math.hypot(dx, dy)
                if dist < 8.0 or dist > 16.5:
                    continue
                ang = math.atan2(dy, dx)
                rel = ang - tail_ang
                while rel < -math.pi:
                    rel += math.pi * 2
                while rel > math.pi:
                    rel -= math.pi * 2
                if 0.0 <= rel <= 1.45:
                    u = rel / 1.45
                    c.set_max(x, y, 4 if u > 0.78 else (3 if u > 0.5 else (2 if u > 0.22 else 1)))

    # Ground shockwave ellipse + central impact crunch (F2-F6)
    if f >= 1:
        iu = min(1.0, (f - 0.5) / 4.2)
        rx = 7.0 + iu * 9.5
        ry = 3.0 + iu * 3.5
        c.draw_ring_ellipse(cx, gy, rx, ry, 2.5 * (1.0 - iu * 0.35), 1)
        c.draw_ring_ellipse(cx, gy, rx - 0.8, ry - 0.4, 1.5, 2)
        if f <= 3:
            c.draw_ring_ellipse(cx, gy, rx * 0.65, ry * 0.65, 1.1, 3)
            c.fill_disc(cx, gy - 2, 4.5 if f == 2 else 3.2, 4)

        # Flying stone debris chunks arcing outward
        debris = [(-1.0, 12), (-0.55, 17), (0.55, 16), (1.0, 11)]
        for di, (dx_dir, peak_h) in enumerate(debris):
            rx_p = int(round(cx + dx_dir * (5.0 + iu * 11.0)))
            ry_p = int(round(gy - math.sin(min(1.0, iu * 1.15) * math.pi) * peak_h - 2))
            c.fill_rect(rx_p - 1, ry_p - 1, 3 if di % 2 == 0 else 2, 2, 2 if di % 2 == 0 else 3)
            if f <= 3:
                c.set_max(rx_p, ry_p - 1, 4)

    if erode > 0:
        c.erode(erode, seed=1501 + f * 37)
    return c


def gen_auto_ranged(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: emerald-gold high-speed fletched arrow + spiral wind trail + pinpoint flash & ring."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cy = 18
    erode = 0.0 if f < 4 else (0.42 if f == 4 else 0.78)

    # High-speed fletched arrow streaking left -> right into impact point (F1-F3)
    if f <= 3:
        prog = min(1.0, f / 2.2)
        hx = int(round(13 + prog * 15))
        tx = max(2, hx - 16)
        # Arrow shaft
        c.draw_line(tx, cy, hx, cy, 0.9, 2)
        c.draw_line(tx + 3, cy, hx, cy, 0.5, 3)
        # Golden-white arrowhead
        c.set_max(hx + 1, cy, 4)
        c.set_max(hx, cy, 4)
        c.set_max(hx - 1, cy - 1, 3)
        c.set_max(hx - 1, cy + 1, 3)
        c.set_max(hx - 2, cy - 2, 2)
        c.set_max(hx - 2, cy + 2, 2)
        # Fletching feathers at tail
        c.draw_line(tx, cy, tx - 2, cy - 3, 0.5, 3)
        c.draw_line(tx, cy, tx - 2, cy + 3, 0.5, 3)
        # Spiral wind trail behind shaft
        for s in range(14):
            u = s / 13.0
            wx = int(round(tx + (hx - tx - 2) * u))
            wy = int(round(cy + math.sin(u * 9.0 - f * 2.4) * 3.2))
            c.set_max(wx, wy, 2 if s % 2 == 0 else 1)

    # Pinpoint hit flash & emerald-gold wind ring (F2-F6)
    if f >= 1:
        iu = min(1.0, (f - 0.5) / 4.2)
        ix = 26
        c.draw_ring_ellipse(ix, cy, 3.0 + iu * 4.5, 5.5 + iu * 8.0, 1.5, 2)
        if f <= 3:
            c.draw_ring_ellipse(ix, cy, 2.2 + iu * 3.0, 4.0 + iu * 5.5, 0.9, 3)
            c.draw_cross(ix, cy, 7 if f == 2 else 5, 4)
            c.fill_disc(ix, cy, 2.2 if f == 2 else 1.5, 4)

    if erode > 0:
        c.erode(erode, seed=1601 + f * 41)
    return c


def gen_auto_magic_fire(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: blazing red-orange compact fireball with ember tail + tight burst + rising sparks."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cx, cy = 19, 19
    erode = 0.0 if f < 4 else (0.42 if f == 4 else 0.78)

    if f <= 1:
        # Compact blazing fireball arriving with curved ember tail
        bx = 13 + f * 6
        by = 20 - f * 1
        c.draw_line(bx - 11, by + 3, bx, by, 2.6, 1)
        c.draw_line(bx - 8, by + 2, bx, by, 1.8, 2)
        c.fill_disc(bx, by, 5.5, 1)
        c.fill_disc(bx, by, 4.2, 2)
        c.fill_disc(bx + 0.5, by - 0.5, 2.8, 3)
        c.fill_disc(bx + 0.5, by - 0.5, 1.5, 4)
    else:
        # Tight fiery burst + flame tongues
        iu = (f - 1.5) / 4.0
        base_r = 10.5 * math.sin(min(1.0, iu * 1.15 + 0.2) * math.pi)
        if base_r > 1.5:
            c.fill_disc(cx, cy, base_r, 1)
            c.fill_disc(cx, cy, base_r * 0.78, 2)
            for p_i in range(7):
                ang = p_i * (math.pi * 2 / 7) + t * 1.8
                slen = min(14.5, base_r * 1.35)
                tx = cx + math.cos(ang) * slen
                ty = cy + math.sin(ang) * slen - 1.5
                c.draw_line(cx, cy, tx, ty, 1.8, 2)
                c.draw_line(cx, cy, cx + (tx - cx) * 0.7, cy + (ty - cy) * 0.7, 1.2, 3)
            if f <= 3:
                c.fill_disc(cx, cy, base_r * 0.45, 3)
                c.fill_disc(cx, cy, base_r * 0.26, 4)

    # Rising pixel embers / sparks
    for k in range(7):
        ex = int(round(cx + math.sin(k * 2.1 + f * 0.9) * (6 + (k % 3) * 3.5)))
        ey = int(round(cy + 8 - t * 20 - (k % 3) * 3))
        c.fill_rect(ex, ey, 2, 2, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=1701 + f * 43)
    return c


def gen_auto_magic_water(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: crystal blue frost lance + 6-point snowflake crystal shatter + water droplets."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cx, cy = 19, 18
    erode = 0.0 if f < 4 else (0.42 if f == 4 else 0.78)

    # Frost lance darting in on F1-F2
    if f <= 2:
        prog = f / 2.0
        tip_x = 16 + prog * 11
        tail_x = max(3.0, tip_x - 14.0)
        c.draw_line(tail_x, cy, tip_x, cy, 2.2, 1)
        c.draw_line(tail_x + 2, cy, tip_x, cy, 1.4, 2)
        c.draw_line(tail_x + 4, cy, tip_x, cy, 0.8, 4)
        # Ice barb fins
        c.draw_line(tip_x - 5, cy, tip_x - 8, cy - 4, 0.8, 3)
        c.draw_line(tip_x - 5, cy, tip_x - 8, cy + 4, 0.8, 3)

    # 6-point snowflake crystal shatter (F2-F6)
    if f >= 1:
        iu = min(1.0, (f - 0.5) / 4.2)
        arm = 6.5 + iu * 7.0
        for k in range(6):
            ang = k * (math.pi / 3.0) + 0.15
            ex = cx + math.cos(ang) * arm
            ey = cy + math.sin(ang) * arm
            c.draw_line(cx, cy, ex, ey, 1.4 * (1.0 - iu * 0.3), 1)
            c.draw_line(cx, cy, ex, ey, 0.8, 3 if f >= 3 else 4)
            # Snowflake side barbs
            mx = cx + math.cos(ang) * (arm * 0.6)
            my = cy + math.sin(ang) * (arm * 0.6)
            for sgn in (-1, 1):
                ba = ang + sgn * 0.7
                c.draw_line(mx, my, mx + math.cos(ba) * 3.2, my + math.sin(ba) * 3.2, 0.5, 3)
        if f <= 3:
            c.fill_disc(cx, cy, 3.0 if f == 2 else 2.2, 4)

        # Scattering crystal water droplets
        for k in range(6):
            ang = k * (math.pi / 3.0) + 0.55
            d = 7.5 + iu * 8.0
            dx = int(round(cx + math.cos(ang) * d))
            dy = int(round(cy + math.sin(ang) * d + iu * 3.0))
            c.fill_rect(dx, dy, 2, 2, 3 if k % 2 == 0 else 2)

    if erode > 0:
        c.erode(erode, seed=1801 + f * 47)
    return c


def gen_auto_magic_nature(f: int, n: int) -> PixelCanvas:
    """36x36, 6 frames: emerald-lime twin spinning razor leaf-blades + 5-petal burst + scattering leaves."""
    c = PixelCanvas(36, 36)
    t = f / (n - 1)
    cx, cy = 18, 18
    erode = 0.0 if f < 4 else (0.42 if f == 4 else 0.78)

    # Twin spinning razor leaf-blades (F1-F3)
    if f <= 3:
        spin = f * 1.15
        for side in (0, 1):
            ang = spin + side * math.pi
            r = 7.5 + f * 1.2
            lx = cx + math.cos(ang) * r
            ly = cy + math.sin(ang) * r
            # Curved crescent leaf silhouette
            tx = lx + math.cos(ang + 1.2) * 5.0
            ty = ly + math.sin(ang + 1.2) * 5.0
            bx = lx - math.cos(ang + 1.2) * 4.5
            by = ly - math.sin(ang + 1.2) * 4.5
            c.draw_line(bx, by, tx, ty, 2.0, 1)
            c.draw_line(bx, by, tx, ty, 1.3, 2)
            c.draw_line(lx, ly, tx, ty, 0.8, 3)
            c.set_max(int(round(tx)), int(round(ty)), 4)

    # 5-petal emerald burst at center (F2-F5)
    if f >= 1:
        iu = min(1.0, (f - 0.5) / 4.2)
        petal_r = 5.5 + iu * 6.5
        for k in range(5):
            ang = k * (math.pi * 2 / 5.0) - math.pi / 2 + iu * 0.6
            px = cx + math.cos(ang) * petal_r
            py = cy + math.sin(ang) * petal_r
            c.draw_line(cx, cy, px, py, 2.0 * (1.0 - iu * 0.3), 2)
            c.draw_line(cx, cy, px, py, 1.1, 3)
            c.set_max(int(round(px)), int(round(py)), 4 if f <= 3 else 3)
        if f <= 3:
            c.fill_disc(cx, cy, 2.8 if f == 2 else 2.0, 4)

        # Scattering pixel leaves
        for k in range(6):
            ang = k * (math.pi / 3.0) + 0.3 + iu * 0.8
            d = 8.0 + iu * 7.5
            sx = int(round(cx + math.cos(ang) * d))
            sy = int(round(cy + math.sin(ang) * d))
            c.fill_rect(sx, sy, 2, 2, 3 if k % 2 == 0 else 2)
            c.set_max(sx + 1, sy, 4 if k % 3 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=1901 + f * 53)
    return c


# Archetype specs: (name, frame_count, w, h, anchor_x, anchor_y, generator)
ARCHETYPE_SPECS: List[Tuple[str, int, int, int, float, float, Callable[[int, int], PixelCanvas]]] = [
    ("vfx_vine_eruption", 8, 72, 80, 0.5, 0.88, gen_vine_eruption),
    ("vfx_toxic_bloom", 8, 72, 72, 0.5, 0.72, gen_toxic_bloom),
    ("vfx_crescent_slash", 8, 96, 80, 0.5, 0.62, gen_crescent_slash),
    ("vfx_lightning_rift", 8, 96, 72, 0.5, 0.65, gen_lightning_rift),
    ("vfx_void_vortex", 10, 96, 96, 0.5, 0.62, gen_void_vortex),
    ("vfx_fire_blast", 8, 72, 72, 0.5, 0.68, gen_fire_blast),
    ("vfx_frost_nova", 8, 80, 72, 0.5, 0.72, gen_frost_nova),
    ("vfx_heal_pillar", 8, 64, 88, 0.5, 0.90, gen_heal_pillar),
    ("vfx_meteor_impact", 8, 88, 88, 0.5, 0.82, gen_meteor_impact),
    ("vfx_dragon_beam", 8, 96, 48, 0.12, 0.50, gen_dragon_beam),
    ("vfx_arrow_barrage", 8, 80, 80, 0.5, 0.80, gen_arrow_barrage),
    ("vfx_hit_spark", 6, 40, 40, 0.5, 0.50, gen_hit_spark),
    # Batch 0 (v0.14.0): 7 Per-Class Auto-Attack Flipbooks (36x36, 6 frames each)
    ("vfx_auto_stab", 6, 36, 36, 0.5, 0.50, gen_auto_stab),
    ("vfx_auto_slash", 6, 36, 36, 0.5, 0.50, gen_auto_slash),
    ("vfx_auto_smash", 6, 36, 36, 0.5, 0.62, gen_auto_smash),
    ("vfx_auto_ranged", 6, 36, 36, 0.5, 0.50, gen_auto_ranged),
    ("vfx_auto_magic_fire", 6, 36, 36, 0.5, 0.50, gen_auto_magic_fire),
    ("vfx_auto_magic_water", 6, 36, 36, 0.5, 0.50, gen_auto_magic_water),
    ("vfx_auto_magic_nature", 6, 36, 36, 0.5, 0.50, gen_auto_magic_nature),
]


def build_vfx_flipbooks() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pad = 2
    atlas_w = 1024

    # Shelf-pack all frames neatly by row
    placements: List[Tuple[str, Image.Image, int, int, int, int, float, float]] = []
    cur_x = pad
    cur_y = pad
    row_h = 0

    archetype_meta: Dict[str, dict] = {}

    for name, count, fw, fh, ax, ay, gen_fn in ARCHETYPE_SPECS:
        pal = PALETTES[name]
        archetype_meta[name] = {
            "frames": count,
            "w": fw,
            "h": fh,
            "anchorX": ax,
            "anchorY": ay,
        }
        for fi in range(count):
            canvas = gen_fn(fi, count)
            img = canvas.to_image(pal, outline=True)
            if cur_x + fw + pad > atlas_w:
                cur_x = pad
                cur_y += row_h + pad
                row_h = 0
            placements.append((f"{name}_{fi}", img, cur_x, cur_y, fw, fh, ax, ay))
            cur_x += fw + pad
            if fh > row_h:
                row_h = fh

    total_h = cur_y + row_h + pad
    # Round height up to next multiple of 64 for clean GPU texture layout
    atlas_h = ((total_h + 63) // 64) * 64

    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames_manifest: Dict[str, dict] = {}

    for frame_name, img, x, y, w, h, ax, ay in placements:
        sheet.paste(img, (x, y))
        frames_manifest[frame_name] = {
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "anchorX": ax,
            "anchorY": ay,
        }

    # Add 4x4 white_px utility frame at bottom-right
    wx = atlas_w - 8
    wy = atlas_h - 8
    for yy in range(wy, wy + 4):
        for xx in range(wx, wx + 4):
            sheet.putpixel((xx, yy), (255, 255, 255, 255))
    frames_manifest["white_px"] = {
        "x": wx,
        "y": wy,
        "w": 4,
        "h": 4,
        "anchorX": 0.0,
        "anchorY": 0.0,
    }

    sheet.save(OUT_WEBP, format="WEBP", lossless=True, quality=100, method=6)

    manifest = {
        "id": "vfx-flipbooks",
        "version": 2,
        "image": "vfx-flipbooks.webp",
        "width": atlas_w,
        "height": atlas_h,
        "logicalWidth": 480,
        "logicalHeight": 270,
        "archetypeCount": len(ARCHETYPE_SPECS),
        "archetypes": archetype_meta,
        "frames": frames_manifest,
    }
    OUT_JSON.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    size_kb = OUT_WEBP.stat().st_size / 1024.0
    print(
        f"[build_vfx_flipbooks] Built {OUT_WEBP.name} ({atlas_w}x{atlas_h}, "
        f"{len(ARCHETYPE_SPECS)} archetypes, {len(placements)} frames, {size_kb:.1f} KB)"
    )
    assert size_kb <= 150.0, f"vfx-flipbooks.webp ({size_kb:.1f} KB) exceeds 150 KB budget!"


if __name__ == "__main__":
    build_vfx_flipbooks()
