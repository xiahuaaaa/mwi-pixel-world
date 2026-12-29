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
    """72x80, 8 frames: thorny emerald vines erupting upward around target + base rune."""
    c = PixelCanvas(72, 80)
    t = f / (n - 1)
    cx, base_y = 36, 70
    grow = min(1.0, t * 1.95)
    erode = max(0.0, (t - 0.62) / 0.38)

    # Ground emerald rune ring
    ring_rx = 26 * (0.45 + 0.55 * grow)
    ring_ry = 9 * (0.45 + 0.55 * grow)
    c.draw_ring_ellipse(cx, base_y, ring_rx, ring_ry, 3.0, 2)
    c.draw_ring_ellipse(cx, base_y, ring_rx - 2, max(2, ring_ry - 1), 1.5, 4 if t < 0.55 else 3)

    # 4 thick coiling thorny vines spiraling up
    vine_specs = [
        (-18, -8, 1.0, 0.0),
        (18, 6, -1.0, 1.6),
        (-10, 14, 1.0, 3.1),
        (12, -14, -1.0, 4.7),
    ]
    max_h = 56 * grow
    for idx, (ox, sway, spin, phase) in enumerate(vine_specs):
        steps = 26
        for s in range(steps):
            u = s / (steps - 1)
            if u > grow:
                break
            ang = phase + u * 4.4 * spin + t * 2.2
            rad = (22 - u * 7) * (0.85 + 0.15 * math.sin(u * 6))
            vx = cx + math.cos(ang) * rad + ox * 0.15
            vy = base_y - u * max_h
            thick = 3.2 * (1.0 - u * 0.45)
            c.fill_disc(vx, vy, thick, 1)
            c.fill_disc(vx - 0.4, vy - 0.4, max(1.0, thick - 1.1), 2)
            if s % 2 == 0:
                c.fill_disc(vx, vy - 0.6, max(0.7, thick - 1.9), 3)
            # Sharp thorn spikes sticking out
            if s % 4 == 2 and u > 0.12:
                dir_x = 1 if (s + idx) % 2 == 0 else -1
                c.draw_line(vx, vy, vx + dir_x * 6, vy - 4, 1.0, 3)
                c.set_max(int(round(vx + dir_x * 6)), int(round(vy - 4)), 4)

    # Bright white-green core runes / leaf petals snapping off
    for k in range(8):
        ang = k * (math.pi * 2 / 8) + t * 3.0
        px = int(round(cx + math.cos(ang) * (14 + t * 18)))
        py = int(round(base_y - 16 - k * 5 - t * 18))
        c.fill_rect(px - 1, py - 1, 2, 2, 4 if (k + f) % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=100 + f * 31)
    return c


def gen_toxic_bloom(f: int, n: int) -> PixelCanvas:
    """72x72, 8 frames: billowing violet-emerald spore cloud + bursting acid bubbles."""
    c = PixelCanvas(72, 72)
    t = f / (n - 1)
    cx, cy = 36, 44
    grow = min(1.0, t * 2.1)
    erode = max(0.0, (t - 0.60) / 0.40)

    # Billowing purple cloud puffs
    puffs = [
        (0, -6, 17),
        (-15, 2, 13),
        (15, 1, 13),
        (-9, -16, 12),
        (10, -15, 11),
        (0, 8, 12),
    ]
    for i, (ox, oy, rad) in enumerate(puffs):
        scale = 0.35 + 0.72 * grow
        drift_y = -t * (10 + (i % 3) * 4)
        px = cx + ox * scale
        py = cy + oy * scale + drift_y
        r = rad * scale
        c.fill_disc(px, py, r, 1)
        c.fill_disc(px - 1, py - 2, r * 0.76, 2)

    # Bright acid-lime bursting bubbles & cores
    bubbles = [
        (-12, -10, 6.5, 0.15),
        (11, -8, 6.0, 0.25),
        (0, -18, 7.0, 0.10),
        (-6, 4, 5.5, 0.30),
        (8, 2, 5.5, 0.35),
        (2, -4, 7.5, 0.05),
    ]
    for i, (bx, by, br, delay) in enumerate(bubbles):
        bt = max(0.0, min(1.0, (t - delay) * 1.9))
        if bt <= 0:
            continue
        px = cx + bx * (0.6 + 0.5 * bt)
        py = cy + by * (0.6 + 0.5 * bt) - bt * 12
        r = br * (0.5 + 0.6 * bt)
        if bt < 0.72:
            c.fill_disc(px, py, r, 3)
            c.fill_disc(px - 1, py - 1, max(1.2, r * 0.45), 4)
        else:
            # Popped bubble ring + toxic droplets
            c.draw_ring_ellipse(px, py, r * 1.2, r * 1.2, 1.5, 3)
            for d in range(4):
                a = d * math.pi / 2 + i
                c.set_max(int(round(px + math.cos(a) * (r + 3))), int(round(py + math.sin(a) * (r + 3))), 4)

    # Rising spore motes
    for k in range(10):
        sx = int(round(cx + math.sin(k * 2.1 + t * 4) * (10 + k * 2)))
        sy = int(round(cy + 14 - t * 48 - (k % 4) * 5))
        c.fill_rect(sx, sy, 2, 2, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=200 + f * 37)
    return c


def gen_crescent_slash(f: int, n: int) -> PixelCanvas:
    """96x80, 8 frames: sweeping wide-arc smear crescent (white-cyan-violet)."""
    c = PixelCanvas(96, 80)
    t = f / (n - 1)
    cx, cy = 44, 42
    erode = max(0.0, (t - 0.58) / 0.42)

    # Sweeping arc angle window advances swiftly across target
    head_ang = -2.35 + min(1.0, t * 1.45) * 3.75
    arc_span = 2.25 * (1.0 - max(0.0, t - 0.55) * 0.9)
    tail_ang = head_ang - arc_span

    r_outer = 34 + t * 5
    r_inner = 16 + t * 9

    for y in range(c.h):
        dy = (y - cy) * 1.12
        for x in range(c.w):
            dx = x - cx
            dist = math.hypot(dx, dy)
            if dist < r_inner or dist > r_outer:
                continue
            ang = math.atan2(dy, dx)
            # Check angle inside [tail_ang, head_ang]
            rel = ang - tail_ang
            while rel < -math.pi:
                rel += math.pi * 2
            while rel > math.pi:
                rel -= math.pi * 2
            if 0 <= rel <= arc_span:
                u = rel / max(0.01, arc_span)  # 0=tail, 1=leading edge
                # Taper width at tail and sharp tip at head
                taper = math.sin(u * math.pi) ** 0.55
                local_in = r_outer - (r_outer - r_inner) * taper
                if dist >= local_in:
                    radial_u = (dist - local_in) / max(1.0, r_outer - local_in)
                    if radial_u > 0.72 and u > 0.35:
                        c.set_max(x, y, 4)
                    elif radial_u > 0.44 and u > 0.20:
                        c.set_max(x, y, 3)
                    elif u > 0.12:
                        c.set_max(x, y, 2)
                    else:
                        c.set_max(x, y, 1)

    # Impact flash & flying slash sparks along leading edge
    tip_x = cx + math.cos(head_ang) * (r_outer - 4)
    tip_y = cy + math.sin(head_ang) * (r_outer - 4) / 1.12
    if t < 0.75:
        c.draw_cross(int(round(tip_x)), int(round(tip_y)), 6, 4)
    for k in range(7):
        a = head_ang - k * 0.28
        sx = int(round(cx + math.cos(a) * (r_outer + 2 + (k % 3) * 3)))
        sy = int(round(cy + math.sin(a) * (r_outer + 2) / 1.12))
        c.fill_rect(sx, sy, 2, 2, 4 if k < 3 else 3)

    if erode > 0:
        c.erode(erode * 0.90, seed=300 + f * 41)
    return c


def gen_lightning_rift(f: int, n: int) -> PixelCanvas:
    """96x72, 8 frames: jagged black-outlined cyan/white lightning tendrils cracking outward."""
    c = PixelCanvas(96, 72)
    t = f / (n - 1)
    cx, cy = 48, 38
    erode = max(0.0, (t - 0.62) / 0.38)

    # Central vertical sky bolt + jagged zigzag segments
    pts = [
        (cx + int(math.sin(f * 2.1) * 5), 4),
        (cx - 10 + (f % 3) * 3, 18),
        (cx + 8 - (f % 2) * 4, 30),
        (cx - 4, 44),
        (cx + 6, 60),
    ]
    core_r = 3.2 if t < 0.45 else 2.0
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        c.draw_line(x0, y0, x1, y1, core_r + 2.2, 1)
        c.draw_line(x0, y0, x1, y1, core_r + 1.0, 2)
        c.draw_line(x0, y0, x1, y1, core_r, 3)
        c.draw_line(x0, y0, x1, y1, max(1.0, core_r - 1.2), 4)

    # Radial cracking lightning branches
    branch_angles = [-2.6, -1.9, -0.5, 0.25, 0.95, 2.4, 3.0]
    reach = 22 + min(1.0, t * 2.0) * 20
    for bi, ang in enumerate(branch_angles):
        bx, by = float(cx), float(cy)
        segs = 4
        for s in range(segs):
            jitter = (hash2(bi, s + f * 7, 404) - 0.5) * 0.95
            a2 = ang + jitter
            step = reach / segs
            nx = bx + math.cos(a2) * step
            ny = by + math.sin(a2) * step * 0.78
            rad = max(0.6, (2.2 - s * 0.45) * (1.0 - erode * 0.5))
            c.draw_line(bx, by, nx, ny, rad + 1.0, 2)
            c.draw_line(bx, by, nx, ny, rad, 4 if s < 2 else 3)
            bx, by = nx, ny

    # Peak center discharge star
    if 0.1 <= t <= 0.65:
        c.fill_disc(cx, cy, 8, 3)
        c.fill_disc(cx, cy, 5, 4)
        c.draw_cross(cx, cy, 14, 4)

    if erode > 0:
        c.erode(erode * 0.88, seed=400 + f * 43)
    return c


def gen_void_vortex(f: int, n: int) -> PixelCanvas:
    """96x96, 10 frames: dark obsidian core with swirling magenta/cyan accretion ring & debris."""
    c = PixelCanvas(96, 96)
    t = f / (n - 1)
    cx, cy = 48, 48
    grow = min(1.0, t * 2.2)
    erode = max(0.0, (t - 0.68) / 0.32)

    # Outer swirling spiral accretion arms
    max_r = 40 * (0.45 + 0.55 * grow)
    arms = 4
    for a_idx in range(arms):
        base_ang = a_idx * (math.pi * 2 / arms) + t * 5.2
        for s in range(28):
            u = s / 27.0
            r = 10 + u * (max_r - 10)
            ang = base_ang + u * 2.8
            px = cx + math.cos(ang) * r
            py = cy + math.sin(ang) * r * 0.82
            thick = 3.4 * (1.0 - u * 0.55)
            lvl = 3 if (a_idx % 2 == 0 and u < 0.55) else 2
            c.fill_disc(px, py, thick + 1.0, 1)
            c.fill_disc(px, py, thick, lvl)
            if u < 0.28:
                c.fill_disc(px, py, max(1.0, thick - 1.2), 4)

    # Bright accretion rim ring
    ring_r = 16 + 6 * math.sin(t * math.pi)
    c.draw_ring_ellipse(cx, cy, ring_r + 3, (ring_r + 3) * 0.82, 3.0, 2)
    c.draw_ring_ellipse(cx, cy, ring_r, ring_r * 0.82, 2.2, 3)
    c.draw_ring_ellipse(cx, cy, ring_r - 1, (ring_r - 1) * 0.82, 1.2, 4)

    # Dark obsidian singularity core (carved inside then filled with outline/shadow)
    core_r = 11 * (0.5 + 0.5 * math.sin(min(1.0, t * 1.25) * math.pi))
    if core_r > 2:
        c.carve_disc(cx, cy, core_r)
        # Keep inner obsidian rim dark via shadow level
        c.fill_disc(cx, cy, core_r - 1.5, 1)

    # Orbiting pixel debris shards
    for k in range(10):
        ang = k * 0.63 + t * 6.5
        r = 22 + (k % 4) * 5 + t * 6
        px = int(round(cx + math.cos(ang) * r))
        py = int(round(cy + math.sin(ang) * r * 0.82))
        c.fill_rect(px - 1, py - 1, 2, 2, 4 if k % 3 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=500 + f * 47)
    return c


def gen_fire_blast(f: int, n: int) -> PixelCanvas:
    """72x72, 8 frames: blazing white-yellow core explosion + crimson dark-rimmed shockwave."""
    c = PixelCanvas(72, 72)
    t = f / (n - 1)
    cx, cy = 36, 38
    grow = min(1.0, t * 2.2)
    erode = max(0.0, (t - 0.58) / 0.42)

    # Expanding shockwave ring
    ring_r = 10 + t * 24
    c.draw_ring_ellipse(cx, cy, ring_r, ring_r * 0.85, 3.2 * (1.0 - t * 0.5), 1)
    c.draw_ring_ellipse(cx, cy, ring_r - 1, (ring_r - 1) * 0.85, 2.0 * (1.0 - t * 0.5), 2)

    # Jagged flame crown petals
    petals = 10
    base_r = 22 * math.sin(min(1.0, t * 1.25) * math.pi)
    if base_r > 2:
        c.fill_disc(cx, cy, base_r, 1)
        c.fill_disc(cx, cy, base_r * 0.82, 2)
        for p_i in range(petals):
            ang = p_i * (math.pi * 2 / petals) + t * 1.2
            spike_len = base_r * (1.28 + 0.25 * math.sin(p_i * 2.7 + f))
            tx = cx + math.cos(ang) * spike_len
            ty = cy + math.sin(ang) * spike_len - 3
            c.draw_line(cx, cy, tx, ty, 3.2 * (1.0 - t * 0.4), 2)
            c.draw_line(cx, cy, cx + (tx - cx) * 0.72, cy + (ty - cy) * 0.72, 2.2, 3)

        # Blazing white-yellow hot core
        if t < 0.65:
            c.fill_disc(cx, cy - 1, base_r * 0.52, 3)
            c.fill_disc(cx, cy - 1, base_r * 0.30, 4)

    # Flying sparks / embers
    for k in range(10):
        ang = k * 0.65 + 0.3
        dist = 14 + t * 22 + (k % 3) * 4
        ex = int(round(cx + math.cos(ang) * dist))
        ey = int(round(cy + math.sin(ang) * dist - t * 8))
        c.fill_rect(ex, ey, 2, 2, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.90, seed=600 + f * 53)
    return c


def gen_frost_nova(f: int, n: int) -> PixelCanvas:
    """80x72, 8 frames: sharp radial ice crystal spikes + pale cyan shards."""
    c = PixelCanvas(80, 72)
    t = f / (n - 1)
    cx, cy = 40, 44
    grow = min(1.0, t * 2.3)
    erode = max(0.0, (t - 0.60) / 0.40)

    # Ground frost ring
    c.draw_ring_ellipse(cx, cy + 6, 32 * grow, 11 * grow, 3.0, 1)
    c.draw_ring_ellipse(cx, cy + 6, 30 * grow, 10 * grow, 1.8, 3)

    # 8 razor-sharp ice crystal spikes bursting radially upward & outward
    spikes = [
        (-math.pi * 0.5, 34),
        (-math.pi * 0.72, 30),
        (-math.pi * 0.28, 30),
        (-math.pi * 0.90, 28),
        (-math.pi * 0.10, 28),
        (math.pi * 0.12, 22),
        (math.pi * 0.88, 22),
        (math.pi * 0.5, 16),
    ]
    for i, (ang, length) in enumerate(spikes):
        L = length * grow
        ex = cx + math.cos(ang) * L
        ey = cy + math.sin(ang) * L * 0.86
        # Tapered faceted crystal spike
        steps = 16
        for s in range(steps):
            u = s / (steps - 1)
            px = cx + (ex - cx) * u
            py = cy + (ey - cy) * u
            w_rad = (1.0 - u) * 4.5 + 0.6
            c.fill_disc(px, py, w_rad, 1)
            c.fill_disc(px - 0.5, py - 0.5, max(0.8, w_rad * 0.72), 2)
            c.fill_disc(px - 0.8, py - 0.8, max(0.6, w_rad * 0.42), 3)
            if u > 0.45 or u < 0.2:
                c.set_max(int(round(px)), int(round(py)), 4)

    # Central glacial star flash
    if t < 0.6:
        c.fill_disc(cx, cy, 6, 4)
        c.draw_cross(cx, cy, 11, 4)

    # Flying diamond ice shards
    for k in range(10):
        ang = k * (math.pi * 2 / 10) + 0.2
        d = 16 + t * 24
        sx = int(round(cx + math.cos(ang) * d))
        sy = int(round(cy + math.sin(ang) * d * 0.75))
        c.draw_cross(sx, sy, 1, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.88, seed=700 + f * 59)
    return c


def gen_heal_pillar(f: int, n: int) -> PixelCanvas:
    """64x88, 8 frames: tall emerald-gold-white vertical sanctuary beam + rising pixel crosses."""
    c = PixelCanvas(64, 88)
    t = f / (n - 1)
    cx, base_y = 32, 76
    erode = max(0.0, (t - 0.65) / 0.35)

    # Base sanctuary halo ring
    ring_rx = 22 * (0.6 + 0.4 * math.sin(min(1.0, t * 1.3) * math.pi))
    c.draw_ring_ellipse(cx, base_y, ring_rx, 7.5, 3.0, 1)
    c.draw_ring_ellipse(cx, base_y, ring_rx - 1, 6.5, 1.8, 3)
    c.draw_ring_ellipse(cx, base_y, ring_rx * 0.65, 4.5, 1.2, 4)

    # Tall luminous vertical beam column
    beam_w = int(round(16 * math.sin(min(1.0, t * 1.15 + 0.12) * math.pi)))
    top_y = int(round(base_y - 68 * min(1.0, t * 2.4 + 0.25)))
    if beam_w >= 2:
        c.fill_rect(cx - beam_w, top_y, beam_w * 2, base_y - top_y, 1)
        inner1 = max(1, int(beam_w * 0.72))
        c.fill_rect(cx - inner1, top_y + 2, inner1 * 2, base_y - top_y - 2, 2)
        inner2 = max(1, int(beam_w * 0.44))
        c.fill_rect(cx - inner2, top_y + 4, inner2 * 2, base_y - top_y - 4, 3)
        inner3 = max(1, int(beam_w * 0.22))
        c.fill_rect(cx - inner3, top_y + 6, inner3 * 2, base_y - top_y - 6, 4)

    # Rising pixel '+' crosses and golden-white sparkles
    crosses = [(-14, 0.0), (13, 0.15), (-8, 0.30), (10, 0.45), (0, 0.20)]
    for ox, phase in crosses:
        u = (t * 1.15 + phase) % 1.0
        px = int(round(cx + ox + math.sin(u * 6.0) * 2))
        py = int(round(base_y - 8 - u * 62))
        c.draw_cross(px, py, 3, 3)
        c.draw_cross(px, py, 2, 4)

    for k in range(8):
        px = int(round(cx + math.sin(k * 1.9 + t * 4) * 18))
        py = int(round(base_y - 6 - ((t * 68 + k * 9) % 66)))
        c.fill_rect(px, py, 2, 2, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.85, seed=800 + f * 61)
    return c


def gen_meteor_impact(f: int, n: int) -> PixelCanvas:
    """88x88, 8 frames: descending fiery meteor -> ground shockwave + rock debris."""
    c = PixelCanvas(88, 88)
    t = f / (n - 1)
    cx, gy = 44, 68
    erode = max(0.0, (t - 0.65) / 0.35)

    if t < 0.40:
        # Descending blazing meteor from top-left to ground center
        u = t / 0.40
        mx = 18 + (cx - 18) * u
        my = 14 + (gy - 14) * u
        # Fiery tail streak
        c.draw_line(mx - 22, my - 26, mx, my, 6.0, 1)
        c.draw_line(mx - 18, my - 21, mx, my, 4.5, 2)
        c.draw_line(mx - 12, my - 14, mx, my, 3.0, 3)
        # Meteor boulder core
        c.fill_disc(mx, my, 10, 1)
        c.fill_disc(mx, my, 7.5, 2)
        c.fill_disc(mx + 1, my + 1, 5.0, 3)
        c.fill_disc(mx + 1, my + 1, 2.8, 4)
    else:
        # Impact detonation + expanding isometric shockwave + flying rock chunks
        u = (t - 0.40) / 0.60
        ring_rx = 14 + u * 28
        ring_ry = 6 + u * 11
        c.draw_ring_ellipse(cx, gy, ring_rx, ring_ry, 4.0 * (1.0 - u * 0.4), 1)
        c.draw_ring_ellipse(cx, gy, ring_rx - 1, ring_ry - 0.5, 2.4 * (1.0 - u * 0.4), 3)

        # Vertical fire plume eruption
        plume_h = 44 * math.sin(min(1.0, u * 1.15) * math.pi)
        if plume_h > 4:
            c.fill_ellipse(cx, gy - plume_h * 0.45, 16 * (1.0 - u * 0.3), plume_h * 0.55, 1)
            c.fill_ellipse(cx, gy - plume_h * 0.45, 12 * (1.0 - u * 0.3), plume_h * 0.45, 2)
            c.fill_ellipse(cx, gy - plume_h * 0.38, 8 * (1.0 - u * 0.35), plume_h * 0.32, 3)
            if u < 0.45:
                c.fill_disc(cx, gy - 8, 8, 4)

        # Flying rock debris chunks
        debris = [(-1.0, 34), (-0.55, 42), (0.55, 40), (1.0, 32), (-0.25, 48), (0.28, 46)]
        for di, (dx_dir, peak_h) in enumerate(debris):
            rx = cx + dx_dir * (10 + u * 30)
            ry = gy - math.sin(u * math.pi) * peak_h - 4
            c.fill_disc(rx, ry, 3.0 if di % 2 == 0 else 2.2, 1)
            c.fill_disc(rx - 0.5, ry - 0.5, 1.5, 3 if di % 2 == 0 else 2)

    if erode > 0:
        c.erode(erode * 0.88, seed=900 + f * 67)
    return c


def gen_dragon_beam(f: int, n: int) -> PixelCanvas:
    """96x48, 8 frames: wide horizontal energy torrent with white core & crackling arcs."""
    c = PixelCanvas(96, 48)
    t = f / (n - 1)
    cy = 24
    erode = max(0.0, (t - 0.65) / 0.35)

    beam_len = int(round(88 * min(1.0, t * 2.8 + 0.22)))
    half_h = 12 * math.sin(min(1.0, t * 1.15 + 0.1) * math.pi)
    half_h = max(3.0, half_h)

    # Beam muzzle flare on left
    c.fill_disc(10, cy, half_h * 1.15, 2)
    c.fill_disc(10, cy, half_h * 0.72, 4)

    # Main horizontal torrent with rippling plasma edge
    for x in range(8, min(c.w - 4, 8 + beam_len)):
        wave = math.sin(x * 0.25 - t * 14.0) * 2.2
        local_h = half_h + wave
        for dy in range(-int(local_h) - 1, int(local_h) + 2):
            ad = abs(dy)
            if ad <= local_h * 0.28:
                c.set_max(x, cy + dy, 4)
            elif ad <= local_h * 0.56:
                c.set_max(x, cy + dy, 3)
            elif ad <= local_h * 0.84:
                c.set_max(x, cy + dy, 2)
            elif ad <= local_h:
                c.set_max(x, cy + dy, 1)

    # Crackling edge plasma arcs
    for k in range(3):
        prev_x, prev_y = 12.0, float(cy)
        for s in range(1, 7):
            nx = 12 + (beam_len - 10) * (s / 6.0)
            ny = cy + math.sin(s * 2.3 + k * 2.1 + f * 1.7) * (half_h + 4.5)
            c.draw_line(prev_x, prev_y, nx, ny, 0.9, 3 if k > 0 else 4)
            prev_x, prev_y = nx, ny

    # Impact burst at beam tip
    tip_x = min(c.w - 8, 8 + beam_len)
    c.fill_disc(tip_x, cy, half_h * 0.9, 3)
    c.fill_disc(tip_x, cy, half_h * 0.45, 4)

    if erode > 0:
        c.erode(erode * 0.88, seed=1000 + f * 71)
    return c


def gen_arrow_barrage(f: int, n: int) -> PixelCanvas:
    """80x80, 8 frames: dense diagonal smear-frame arrow rain + ground impact sparks."""
    c = PixelCanvas(80, 80)
    t = f / (n - 1)
    erode = max(0.0, (t - 0.68) / 0.32)

    arrows = [
        (16, 60, 0.00),
        (30, 66, 0.08),
        (44, 62, 0.04),
        (56, 68, 0.14),
        (24, 70, 0.20),
        (38, 72, 0.26),
        (52, 64, 0.18),
        (64, 70, 0.30),
    ]
    for i, (tx, ty, delay) in enumerate(arrows):
        u = (t - delay) * 1.75
        if u < 0.0:
            continue
        if u < 0.78:
            # Diagonal streak falling down-right onto target zone
            prog = u / 0.78
            hx = tx - 26 * (1.0 - prog)
            hy = ty - 54 * (1.0 - prog)
            sx = hx - 10
            sy = hy - 20
            c.draw_line(sx, sy, hx, hy, 1.8, 1)
            c.draw_line(sx, sy, hx, hy, 1.1, 2)
            c.draw_line(hx - 4, hy - 8, hx, hy, 1.0, 3)
            c.fill_disc(hx, hy, 1.8, 4)
        else:
            # Ground impact star spark + embedded shaft
            iu = min(1.0, (u - 0.78) / 0.22)
            spark_r = int(round(6 * (1.0 - iu * 0.5)))
            c.draw_cross(tx, ty, spark_r, 4 if iu < 0.5 else 3)
            c.draw_line(tx - 5, ty - 10, tx, ty, 1.0, 2)
            c.draw_ring_ellipse(tx, ty, 4 + iu * 6, 2 + iu * 2.5, 1.2, 3)

    if erode > 0:
        c.erode(erode * 0.85, seed=1100 + f * 73)
    return c


def gen_hit_spark(f: int, n: int) -> PixelCanvas:
    """40x40, 6 frames: punchy 4-point star flash + radial pixel shards."""
    c = PixelCanvas(40, 40)
    t = f / (n - 1)
    cx, cy = 20, 20
    erode = max(0.0, (t - 0.55) / 0.45)

    arm = int(round(16 * math.sin(min(1.0, t * 1.3 + 0.15) * math.pi)))
    if arm > 1:
        # Bold 4-point star cross
        c.draw_line(cx - arm, cy, cx + arm, cy, 2.0 * (1.0 - t * 0.5), 2)
        c.draw_line(cx, cy - arm, cx, cy + arm, 2.0 * (1.0 - t * 0.5), 2)
        c.draw_line(cx - arm, cy, cx + arm, cy, 1.0, 4)
        c.draw_line(cx, cy - arm, cx, cy + arm, 1.0, 4)

        # Diagonal X spikes
        diag = int(round(arm * 0.65))
        c.draw_line(cx - diag, cy - diag, cx + diag, cy + diag, 1.1, 3)
        c.draw_line(cx - diag, cy + diag, cx + diag, cy - diag, 1.1, 3)

        if t < 0.5:
            c.fill_disc(cx, cy, 4.5, 4)

    # Radial pixel shards flying outward
    for k in range(8):
        ang = k * (math.pi / 4) + 0.35
        d = 6 + t * 12
        sx = int(round(cx + math.cos(ang) * d))
        sy = int(round(cy + math.sin(ang) * d))
        c.fill_rect(sx, sy, 2, 2, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode * 0.90, seed=1200 + f * 79)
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
        "version": 1,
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
