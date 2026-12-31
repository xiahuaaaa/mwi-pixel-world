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
  - assets/atlases/vfx-flipbooks.webp (lossless RGBA WebP, <= 220 KB)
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
    # Batch 1 (v0.14.1): All 13 Melee Ability Unique Flipbooks (48x48, 8 frames each)
    # Stab (4)
    "vfx_ab_poke": (
        hex_rgba("#09162b"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#38bdf8"),
        hex_rgba("#bae6fd"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_impale": (
        hex_rgba("#24070e"),
        hex_rgba("#9f1239"),
        hex_rgba("#f43f5e"),
        hex_rgba("#fda4af"),
        hex_rgba("#fff1f2"),
    ),
    "vfx_ab_puncture": (
        hex_rgba("#1a1026"),
        hex_rgba("#6d28d9"),
        hex_rgba("#a855f7"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_penetrating_strike": (
        hex_rgba("#261205"),
        hex_rgba("#d97706"),
        hex_rgba("#facc15"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    # Slash (4)
    "vfx_ab_scratch": (
        hex_rgba("#260808"),
        hex_rgba("#b91c1c"),
        hex_rgba("#ef4444"),
        hex_rgba("#fca5a5"),
        hex_rgba("#fff5f5"),
    ),
    "vfx_ab_cleave": (
        hex_rgba("#260d06"),
        hex_rgba("#c2410c"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_maim": (
        hex_rgba("#22050c"),
        hex_rgba("#881337"),
        hex_rgba("#e11d48"),
        hex_rgba("#fb7185"),
        hex_rgba("#ffe4e6"),
    ),
    "vfx_ab_crippling_slash": (
        hex_rgba("#1a0826"),
        hex_rgba("#7e22ce"),
        hex_rgba("#d946ef"),
        hex_rgba("#f5d0fe"),
        hex_rgba("#ffffff"),
    ),
    # Smash (5)
    "vfx_ab_smack": (
        hex_rgba("#261405"),
        hex_rgba("#b45309"),
        hex_rgba("#f59e0b"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_sweep": (
        hex_rgba("#241006"),
        hex_rgba("#c2410c"),
        hex_rgba("#fb923c"),
        hex_rgba("#fed7aa"),
        hex_rgba("#fff7ed"),
    ),
    "vfx_ab_stunning_blow": (
        hex_rgba("#241804"),
        hex_rgba("#a16207"),
        hex_rgba("#facc15"),
        hex_rgba("#fef9c3"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_fracturing_impact": (
        hex_rgba("#260905"),
        hex_rgba("#991b1b"),
        hex_rgba("#ea580c"),
        hex_rgba("#fbbf24"),
        hex_rgba("#fffbeb"),
    ),
    "vfx_ab_shield_bash": (
        hex_rgba("#08162b"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#60a5fa"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    # Batch 2 (v0.14.2): All 8 Ranged Ability Unique Flipbooks (48x48, 8 frames each)
    "vfx_ab_quick_shot": (
        hex_rgba("#062014"),
        hex_rgba("#15803d"),
        hex_rgba("#4ade80"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_aqua_arrow": (
        hex_rgba("#06172e"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#38bdf8"),
        hex_rgba("#a5f3fc"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_flame_arrow": (
        hex_rgba("#260806"),
        hex_rgba("#dc2626"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#fffbeb"),
    ),
    "vfx_ab_rain_of_arrows": (
        hex_rgba("#0b1529"),
        hex_rgba("#2563eb"),
        hex_rgba("#60a5fa"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_silencing_shot": (
        hex_rgba("#170826"),
        hex_rgba("#6d28d9"),
        hex_rgba("#a855f7"),
        hex_rgba("#f0abfc"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_steady_shot": (
        hex_rgba("#072217"),
        hex_rgba("#059669"),
        hex_rgba("#34d399"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_pestilent_shot": (
        hex_rgba("#160a24"),
        hex_rgba("#6b21a8"),
        hex_rgba("#84cc16"),
        hex_rgba("#d9f99d"),
        hex_rgba("#f7fee7"),
    ),
    "vfx_ab_penetrating_shot": (
        hex_rgba("#062019"),
        hex_rgba("#0d9488"),
        hex_rgba("#2dd4bf"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    # Batch 3 (v0.14.3): All 16 Magic & Healing Ability Unique Flipbooks (48x48, 8 frames each)
    # Water Magic (4)
    "vfx_ab_water_strike": (
        hex_rgba("#06142e"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#38bdf8"),
        hex_rgba("#a5f3fc"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_ice_spear": (
        hex_rgba("#081b33"),
        hex_rgba("#0284c7"),
        hex_rgba("#7dd3fc"),
        hex_rgba("#e0f2fe"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_frost_surge": (
        hex_rgba("#0c1230"),
        hex_rgba("#3b82f6"),
        hex_rgba("#67e8f9"),
        hex_rgba("#cffafe"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_mana_spring": (
        hex_rgba("#091433"),
        hex_rgba("#2563eb"),
        hex_rgba("#38bdf8"),
        hex_rgba("#67e8f9"),
        hex_rgba("#f0f9ff"),
    ),
    # Nature Magic (4)
    "vfx_ab_entangle": (
        hex_rgba("#071f10"),
        hex_rgba("#15803d"),
        hex_rgba("#22c55e"),
        hex_rgba("#a3e635"),
        hex_rgba("#f7fee7"),
    ),
    "vfx_ab_toxic_pollen": (
        hex_rgba("#180826"),
        hex_rgba("#7e22ce"),
        hex_rgba("#a855f7"),
        hex_rgba("#a3e635"),
        hex_rgba("#f7fee7"),
    ),
    "vfx_ab_natures_veil": (
        hex_rgba("#062115"),
        hex_rgba("#047857"),
        hex_rgba("#34d399"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_life_drain": (
        hex_rgba("#220612"),
        hex_rgba("#be123c"),
        hex_rgba("#f43f5e"),
        hex_rgba("#4ade80"),
        hex_rgba("#fff1f2"),
    ),
    # Fire Magic (4)
    "vfx_ab_fireball": (
        hex_rgba("#260705"),
        hex_rgba("#dc2626"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#fffbeb"),
    ),
    "vfx_ab_flame_blast": (
        hex_rgba("#260904"),
        hex_rgba("#b91c1c"),
        hex_rgba("#ea580c"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_firestorm": (
        hex_rgba("#260505"),
        hex_rgba("#991b1b"),
        hex_rgba("#f97316"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_smoke_burst": (
        hex_rgba("#14111c"),
        hex_rgba("#475569"),
        hex_rgba("#94a3b8"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
    ),
    # Healing Magic (4)
    "vfx_ab_minor_heal": (
        hex_rgba("#06241a"),
        hex_rgba("#059669"),
        hex_rgba("#34d399"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_heal": (
        hex_rgba("#062419"),
        hex_rgba("#10b981"),
        hex_rgba("#6ee7b7"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_quick_aid": (
        hex_rgba("#072026"),
        hex_rgba("#0891b2"),
        hex_rgba("#22d3ee"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_rejuvenate": (
        hex_rgba("#08241d"),
        hex_rgba("#059669"),
        hex_rgba("#4ade80"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    # Batch 4 (v0.15.0): All 22 Remaining Buffs, Group Auras & Special Abilities (48x48, 8 frames each)
    # A. Self Buffs (11)
    "vfx_ab_taunt": (
        hex_rgba("#260707"),
        hex_rgba("#b91c1c"),
        hex_rgba("#ef4444"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_provoke": (
        hex_rgba("#260805"),
        hex_rgba("#dc2626"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_toughness": (
        hex_rgba("#08162b"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#60a5fa"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_elusiveness": (
        hex_rgba("#062018"),
        hex_rgba("#059669"),
        hex_rgba("#34d399"),
        hex_rgba("#a7f3d0"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_precision": (
        hex_rgba("#241804"),
        hex_rgba("#b45309"),
        hex_rgba("#facc15"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_berserk": (
        hex_rgba("#240507"),
        hex_rgba("#991b1b"),
        hex_rgba("#ef4444"),
        hex_rgba("#fb923c"),
        hex_rgba("#fff7ed"),
    ),
    "vfx_ab_frenzy": (
        hex_rgba("#241404"),
        hex_rgba("#d97706"),
        hex_rgba("#f59e0b"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_elemental_affinity": (
        hex_rgba("#100a26"),
        hex_rgba("#2563eb"),
        hex_rgba("#22c55e"),
        hex_rgba("#f97316"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_spike_shell": (
        hex_rgba("#241305"),
        hex_rgba("#92400e"),
        hex_rgba("#f59e0b"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_retribution": (
        hex_rgba("#190a29"),
        hex_rgba("#7e22ce"),
        hex_rgba("#c084fc"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_vampirism": (
        hex_rgba("#1f0512"),
        hex_rgba("#881337"),
        hex_rgba("#e11d48"),
        hex_rgba("#fb7185"),
        hex_rgba("#ffe4e6"),
    ),
    # B. Special & Group Auras (9)
    "vfx_ab_revive": (
        hex_rgba("#071b2e"),
        hex_rgba("#0284c7"),
        hex_rgba("#38bdf8"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_insanity": (
        hex_rgba("#120826"),
        hex_rgba("#4f46e5"),
        hex_rgba("#38bdf8"),
        hex_rgba("#e879f9"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_invincible": (
        hex_rgba("#0a1630"),
        hex_rgba("#2563eb"),
        hex_rgba("#60a5fa"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_fierce_aura": (
        hex_rgba("#260906"),
        hex_rgba("#b91c1c"),
        hex_rgba("#f97316"),
        hex_rgba("#facc15"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_aqua_aura": (
        hex_rgba("#06162e"),
        hex_rgba("#1d4ed8"),
        hex_rgba("#38bdf8"),
        hex_rgba("#a5f3fc"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_sylvan_aura": (
        hex_rgba("#062012"),
        hex_rgba("#15803d"),
        hex_rgba("#22c55e"),
        hex_rgba("#a3e635"),
        hex_rgba("#f7fee7"),
    ),
    "vfx_ab_flame_aura": (
        hex_rgba("#260805"),
        hex_rgba("#dc2626"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
        hex_rgba("#fffbeb"),
    ),
    "vfx_ab_speed_aura": (
        hex_rgba("#062024"),
        hex_rgba("#0891b2"),
        hex_rgba("#22d3ee"),
        hex_rgba("#fde047"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_critical_aura": (
        hex_rgba("#241604"),
        hex_rgba("#d97706"),
        hex_rgba("#facc15"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    # C. Special Ultimates (2)
    "vfx_ab_dragonbreath": (
        hex_rgba("#260509"),
        hex_rgba("#b91c1c"),
        hex_rgba("#f97316"),
        hex_rgba("#fef08a"),
        hex_rgba("#ffffff"),
    ),
    "vfx_ab_meteor_shower": (
        hex_rgba("#1c0912"),
        hex_rgba("#b91c1c"),
        hex_rgba("#f97316"),
        hex_rgba("#fde047"),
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


# ============================================================================
# Batch 1 (v0.14.1): All 13 Melee Ability Unique Flipbooks (48x48, 8 frames)
# ============================================================================


def _tail_erode(f: int) -> float:
    """Discrete pixel erosion curve on tail frames F6-F8 (indices 5, 6, 7)."""
    if f < 5:
        return 0.0
    if f == 5:
        return 0.30
    if f == 6:
        return 0.56
    return 0.80


def gen_ab_poke(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: rapid triple-jab staccato needle flashes at 3 staggered heights with 4-pt tip stars."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)

    # 3 staggered staccato needle thrusts (y, start_f, tip_x)
    jabs = [
        (13, 0, 38),
        (24, 1, 43),
        (35, 2, 39),
    ]
    for ji, (jy, start_f, max_tip) in enumerate(jabs):
        age = f - start_f
        if age < 0 or age > 5:
            continue
        prog = min(1.0, (age + 0.55) / 2.2)
        tip_x = 12 + prog * (max_tip - 12)
        tail_x = max(3.0, tip_x - (28.0 if age <= 2 else 18.0))
        thick = 2.0 if age <= 2 else 1.2

        # Sharp horizontal needle shaft
        c.draw_line(tail_x, jy, tip_x, jy, thick, 1)
        c.draw_line(tail_x + 3, jy, tip_x, jy, max(0.8, thick - 0.6), 2)
        c.draw_line(tail_x + 7, jy, tip_x, jy, 0.7, 3)
        c.draw_line(tail_x + 11, jy, tip_x, jy, 0.4, 4)

        # Crisp tapered tip
        tx = int(round(tip_x))
        c.set_max(tx + 1, jy, 4)
        c.set_max(tx, jy - 1, 3)
        c.set_max(tx, jy + 1, 3)

        # Parallel velocity streaks
        if age <= 3:
            c.draw_line(tail_x + 4, jy - 3, tip_x - 8, jy - 3, 0.4, 2)
            c.draw_line(tail_x + 6, jy + 3, tip_x - 7, jy + 3, 0.4, 2)

        # 4-point tip star flash on peak frames
        if 1 <= age <= 3:
            arm = 7 if age == 1 else (5 if age == 2 else 3)
            c.draw_cross(tx, jy, arm, 3)
            c.draw_cross(tx, jy, max(2, arm - 2), 4)
            c.fill_disc(tx, jy, 1.8 if age == 1 else 1.2, 4)

    # Extra staccato micro-sparks on mid/late frames
    if 2 <= f <= 6:
        for k in range(6):
            sx = int(round(28 + (k * 7 + f * 3) % 16))
            sy = int(round(8 + (k * 11 + f * 5) % 32))
            c.fill_rect(sx, sy, 2, 2, 4 if (k + f) % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=2101 + f * 29)
    return c


def gen_ab_impale(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: heavy barbed spear thrust punching straight through + entry ring + back-exit crimson shards."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cy = 24
    erode = _tail_erode(f)

    # Heavy barbed spear punching straight left -> right
    prog = min(1.0, (f + 0.6) / 3.0)
    tip_x = 14 + prog * 30
    tail_x = max(2.0, tip_x - 36.0)

    if f <= 6:
        # Heavy shaft
        c.draw_line(tail_x, cy, tip_x - 5, cy, 2.8, 1)
        c.draw_line(tail_x + 2, cy, tip_x - 4, cy, 1.8, 2)
        c.draw_line(tail_x + 5, cy, tip_x - 2, cy, 0.9, 3)
        c.draw_line(tail_x + 8, cy, tip_x, cy, 0.5, 4)

        # Heavy barbed spearhead (swept-back twin barbs)
        tx = int(round(min(44.0, tip_x)))
        for dx in range(0, 9):
            half_w = min(4.5, dx * 0.65)
            for dy in range(-int(half_w), int(half_w) + 1):
                lvl = 4 if abs(dy) <= 1 and dx <= 5 else (3 if abs(dy) <= 2 else 2)
                c.set_max(tx - dx, cy + dy, lvl)
        # Rear-pointing razor barbs
        c.draw_line(tx - 6, cy - 3, tx - 11, cy - 7, 1.1, 2)
        c.draw_line(tx - 6, cy - 3, tx - 11, cy - 7, 0.5, 4)
        c.draw_line(tx - 6, cy + 3, tx - 11, cy + 7, 1.1, 2)
        c.draw_line(tx - 6, cy + 3, tx - 11, cy + 7, 0.5, 4)

    # Entry shock ring on left-center (F1-F6)
    if f >= 1:
        ru = min(1.0, (f - 0.5) / 5.0)
        rx = 2.8 + ru * 3.8
        ry = 6.5 + ru * 9.5
        c.draw_ring_ellipse(16, cy, rx, ry, 2.0, 1)
        c.draw_ring_ellipse(16, cy, rx - 0.5, ry - 0.8, 1.3, 3 if f <= 3 else 2)
        if f <= 3:
            c.draw_ring_ellipse(16, cy, rx - 1.0, ry - 1.6, 0.7, 4)

    # Explosive back-exit crimson burst & flying shards on right (F2-F8)
    if f >= 2:
        eu = min(1.0, (f - 1.5) / 4.8)
        ex = 32
        if f <= 4:
            c.fill_disc(ex, cy, 4.2 * (1.0 - eu * 0.4), 4)
            c.draw_cross(ex, cy, int(round(9 * (1.0 - eu * 0.35))), 4)
        # Exit ring
        c.draw_ring_ellipse(ex, cy, 3.0 + eu * 5.0, 7.0 + eu * 11.5, 1.8, 2)
        # Explosive back-exit directional crimson shards fanning rightward
        shard_angles = [-0.95, -0.58, -0.25, 0.0, 0.28, 0.62, 0.98]
        for si, ang in enumerate(shard_angles):
            dist = 4.0 + eu * (13.0 + (si % 3) * 3.0)
            sx0 = ex + math.cos(ang) * max(1.0, dist - 5.0)
            sy0 = cy + math.sin(ang) * max(1.0, dist - 5.0)
            sx1 = min(45.0, ex + math.cos(ang) * dist)
            sy1 = max(3.0, min(44.0, cy + math.sin(ang) * dist))
            c.draw_line(sx0, sy0, sx1, sy1, 1.4 if si % 2 == 0 else 1.0, 2)
            c.set_max(int(round(sx1)), int(round(sy1)), 4 if si % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=2201 + f * 31)
    return c


def gen_ab_puncture(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: spinning conical helical armor-piercing drill + shattering armor shards & spiral rings."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cy = 24
    erode = _tail_erode(f)

    # Spinning conical drill cone advancing left -> right
    prog = min(1.0, (f + 0.7) / 3.4)
    tip_x = 20 + prog * 22
    base_x = max(4.0, tip_x - 28.0)

    if f <= 6:
        steps = 26
        for s in range(steps):
            u = s / (steps - 1)  # 0=base, 1=tip
            px = base_x + (tip_x - base_x) * u
            cone_r = (1.0 - u) * 10.5 + 0.8
            # Solid violet cone silhouette
            for dy in range(-int(cone_r), int(cone_r) + 1):
                ad = abs(dy)
                if ad <= cone_r:
                    lvl = 3 if (u > 0.78 and ad <= 2) else (2 if ad <= cone_r * 0.68 else 1)
                    c.set_max(int(round(px)), int(round(cy + dy)), lvl)

        # Twin golden-white helical drill flutes wrapping around cone
        for strand in (0, 1):
            phase = f * 1.45 + strand * math.pi
            prev_pt = None
            for s in range(28):
                u = s / 27.0
                px = base_x + (tip_x - base_x) * u
                cone_r = (1.0 - u) * 10.5 + 0.6
                ang = u * 11.5 - phase
                if math.cos(ang) >= -0.25:
                    py = cy + math.sin(ang) * cone_r
                    if prev_pt is not None:
                        c.draw_line(prev_pt[0], prev_pt[1], px, py, 1.0, 3)
                        c.draw_line(prev_pt[0], prev_pt[1], px, py, 0.4, 4)
                    prev_pt = (px, py)
                else:
                    prev_pt = None

        # Blazing drill tip flash
        tx = int(round(tip_x))
        c.fill_disc(tx, cy, 2.5 if f <= 4 else 1.5, 4)
        if 1 <= f <= 4:
            c.draw_cross(tx, cy, 7 if f in (2, 3) else 5, 4)

    # Expanding spiral armor-break rings around drill body
    if f >= 1:
        ru = min(1.0, (f - 0.5) / 5.0)
        for ri, rx_off in enumerate((0.28, 0.62)):
            ring_x = base_x + (tip_x - base_x) * rx_off
            rx = 2.4 + ru * 2.5
            ry = (9.5 - ri * 2.5) + ru * 5.5
            c.draw_ring_ellipse(ring_x, cy, rx, ry, 1.5, 3 if ri == 1 else 2)

    # Shattering golden-violet armor shards bursting outward from tip (F2-F8)
    if f >= 2:
        su = min(1.0, (f - 1.5) / 5.0)
        shards = [
            (-1.2, 14),
            (-0.65, 18),
            (0.65, 18),
            (1.2, 14),
            (-0.3, 15),
            (0.3, 15),
        ]
        for si, (ang, spd) in enumerate(shards):
            dist = 4.0 + su * spd
            sx = int(round(min(44.0, max(3.0, 34 + math.cos(ang) * dist))))
            sy = int(round(min(44.0, max(3.0, cy + math.sin(ang) * dist))))
            c.fill_rect(sx - 1, sy - 1, 3 if si % 2 == 0 else 2, 2, 3 if si % 2 == 0 else 2)
            c.set_max(sx, sy, 4)

    if erode > 0:
        c.erode(erode, seed=2301 + f * 37)
    return c


def gen_ab_penetrating_strike(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: charge star -> full-width blazing golden hyper-lance beam with twin vertical sonic boom rings."""
    c = PixelCanvas(48, 48)
    cy = 24
    erode = _tail_erode(f)

    if f == 0:
        # F1: Intense charge star gathering on left
        cx = 12
        c.fill_disc(cx, cy, 6.5, 1)
        c.fill_disc(cx, cy, 4.8, 2)
        c.fill_disc(cx, cy, 3.0, 3)
        c.fill_disc(cx, cy, 1.8, 4)
        c.draw_cross(cx, cy, 11, 3)
        c.draw_cross(cx, cy, 8, 4)
        # Converging charge streaks
        for ang in (-2.4, -1.7, -0.9, 0.9, 1.7, 2.4):
            c.draw_line(
                cx + math.cos(ang) * 14,
                cy + math.sin(ang) * 14,
                cx + math.cos(ang) * 5,
                cy + math.sin(ang) * 5,
                0.7,
                2,
            )
    else:
        # F2-F8: Full-width blazing golden hyper-lance beam
        bu = (f - 1) / 6.0
        half_h = 8.0 if f in (1, 2) else (6.5 if f == 3 else max(2.2, 6.5 * (1.0 - (bu - 0.35) * 1.1)))
        beam_end = 45 if f >= 2 else 38
        # Muzzle flare
        c.fill_disc(7, cy, half_h * 1.15, 2)
        c.fill_disc(7, cy, half_h * 0.72, 4)
        # Hyper-lance beam body
        for x in range(4, beam_end):
            # Taper sharply to lance tip at right end
            tip_taper = min(1.0, (beam_end - x) / 6.0)
            lh = max(1.0, half_h * (0.45 + 0.55 * tip_taper))
            for dy in range(-int(lh) - 1, int(lh) + 2):
                ad = abs(dy)
                if ad <= lh * 0.35:
                    c.set_max(x, cy + dy, 4)
                elif ad <= lh * 0.65:
                    c.set_max(x, cy + dy, 3)
                elif ad <= lh * 0.90:
                    c.set_max(x, cy + dy, 2)
                elif ad <= lh:
                    c.set_max(x, cy + dy, 1)

        # Twin vertical sonic boom rings along the beam
        for ri, bx in enumerate((17, 32)):
            rx = 2.6 + bu * 3.0
            ry = (10.5 + ri * 2.0) + bu * 7.5
            c.draw_ring_ellipse(bx, cy, rx, min(21.0, ry), 2.2, 1)
            c.draw_ring_ellipse(bx, cy, max(1.2, rx - 0.6), min(20.0, ry - 0.8), 1.4, 3)
            if f <= 4:
                c.draw_ring_ellipse(bx, cy, max(0.8, rx - 1.2), min(19.0, ry - 1.6), 0.7, 4)

        # Tip star flash
        if f <= 4:
            c.draw_cross(beam_end - 2, cy, 8 if f == 2 else 5, 4)

    if erode > 0:
        c.erode(erode, seed=2401 + f * 41)
    return c


def gen_ab_scratch(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: 3 clearly separated parallel diagonal beast claw marks (perpendicular offset)."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)

    # Diagonal top-left -> bottom-right direction vector: (1/sqrt2, 1/sqrt2)
    # Perpendicular vector: (-1/sqrt2, 1/sqrt2)
    # Use generous perpendicular spacing (-11, 0, +11) so all 3 claws are unmistakably separated
    inv_s2 = 1.0 / math.sqrt(2.0)
    claws = [
        (-11.0, 0, 26.0),
        (0.0, 0, 32.0),
        (11.0, 1, 26.0),
    ]
    for ci, (perp_off, delay, length) in enumerate(claws):
        age = f - delay
        if age < 0:
            continue
        prog = min(1.0, (age + 0.55) / 2.6)
        # Base center of this claw line
        cx = 24.0 - perp_off * inv_s2
        cy = 24.0 + perp_off * inv_s2
        half_l = length * 0.5
        start_s = -half_l
        end_s = start_s + length * prog

        steps = 28
        for s in range(steps):
            u = s / (steps - 1)
            dist_s = start_s + (end_s - start_s) * u
            # Slight organic beast-claw curve
            curve = math.sin(u * math.pi) * 2.2
            px = cx + dist_s * inv_s2 - curve * inv_s2
            py = cy + dist_s * inv_s2 + curve * inv_s2
            # Sharp tapered claw ends, meaty middle (keep radius <= 2.2 so 11px spacing leaves clean dark gap)
            taper = math.sin(u * math.pi) ** 0.55
            rad = 0.7 + 1.6 * taper
            c.fill_disc(px, py, rad, 1)
            c.fill_disc(px, py, max(0.5, rad * 0.72), 2)
            if u > 0.25 and taper > 0.55:
                c.fill_disc(px, py, max(0.4, rad * 0.44), 3)
            if u > 0.55 and age <= 3:
                c.set_max(int(round(px)), int(round(py)), 4)

        # Crisp tip glint on peak frames
        if 1 <= age <= 3:
            tx = int(round(cx + end_s * inv_s2))
            ty = int(round(cy + end_s * inv_s2))
            c.draw_cross(tx, ty, 3 if age == 2 else 2, 4)

    # Flying crimson slash droplets
    if 2 <= f <= 6:
        for k in range(6):
            sx = int(round(12 + k * 5 + f * 2))
            sy = int(round(10 + ((k * 7 + f * 4) % 28)))
            c.fill_rect(sx, sy, 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=2501 + f * 43)
    return c


def gen_ab_cleave(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide flaming horizontal half-moon sweep crescent across all enemies with flying sparks."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cx, cy = 24, 29
    erode = _tail_erode(f)

    # Wide horizontal flaming half-moon sweep (spanning left -> right across top half)
    head_ang = -math.pi * 0.94 + min(1.0, t * 1.48 + 0.14) * (math.pi * 0.98)
    arc_span = 2.25 * (1.0 - max(0.0, t - 0.60) * 0.65)
    tail_ang = head_ang - arc_span
    rx_out, ry_out = 22.0, 15.0
    rx_in, ry_in = 10.5 + t * 3.0, 6.0 + t * 2.0

    for y in range(2, 46):
        dy = (y - cy) / (ry_out / rx_out)
        for x in range(2, 46):
            dx = x - cx
            dist = math.hypot(dx, dy)
            if dist < rx_in or dist > rx_out:
                continue
            ang = math.atan2(dy, dx)
            rel = ang - tail_ang
            while rel < -math.pi:
                rel += math.pi * 2
            while rel > math.pi:
                rel -= math.pi * 2
            if 0.0 <= rel <= arc_span:
                u = rel / max(0.01, arc_span)
                taper = math.sin(u * math.pi) ** 0.45
                # Flame-tongue edge ripple along outer rim
                ripple = math.sin(ang * 9.0 + f * 1.8) * 1.4
                local_in = rx_out - (rx_out - rx_in) * taper
                if dist >= local_in and dist <= rx_out + ripple:
                    ru = (dist - local_in) / max(1.0, rx_out - local_in)
                    if ru > 0.68 and u > 0.30:
                        c.set_max(x, y, 4)
                    elif ru > 0.40 and u > 0.16:
                        c.set_max(x, y, 3)
                    elif u > 0.08:
                        c.set_max(x, y, 2)
                    else:
                        c.set_max(x, y, 1)

    # Leading flame tip flash
    tip_x = cx + math.cos(head_ang) * (rx_out - 2.0)
    tip_y = cy + math.sin(head_ang) * (ry_out - 1.5)
    if f <= 4:
        c.fill_disc(tip_x, tip_y, 3.0, 4)
        c.draw_cross(int(round(tip_x)), int(round(tip_y)), 6 if f in (1, 2) else 4, 4)

    # Flying orange-gold flame sparks trailing off crescent
    for k in range(10):
        a = head_ang - k * 0.24
        sx = int(round(cx + math.cos(a) * (rx_out + 1.0 + (k % 3))))
        sy = int(round(cy + math.sin(a) * (ry_out + 1.0) - t * 4.0))
        if 2 <= sx <= 45 and 2 <= sy <= 45:
            c.fill_rect(sx, sy, 2, 2, 4 if k < 4 else 3)

    if erode > 0:
        c.erode(erode, seed=2601 + f * 47)
    return c


def gen_ab_maim(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: brutal cross-X twin diagonal slash + dripping downward bleed droplets in tail frames."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 21
    erode = _tail_erode(f)

    # Slash 1: top-left -> bottom-right (starts F1)
    p1 = min(1.0, (f + 0.65) / 2.2)
    # Slash 2: top-right -> bottom-left (starts F2)
    p2 = max(0.0, min(1.0, (f - 0.35) / 2.2))

    def draw_slash_bar(x0: float, y0: float, x1: float, y1: float, prog: float, age: int) -> None:
        if prog <= 0:
            return
        ex = x0 + (x1 - x0) * prog
        ey = y0 + (y1 - y0) * prog
        steps = 28
        for s in range(steps):
            u = s / (steps - 1)
            px = x0 + (ex - x0) * u
            py = y0 + (ey - y0) * u
            taper = math.sin(u * math.pi) ** 0.5
            rad = 1.0 + 3.2 * taper
            c.fill_disc(px, py, rad, 1)
            c.fill_disc(px, py, max(0.8, rad * 0.74), 2)
            c.fill_disc(px, py, max(0.5, rad * 0.44), 3)
            if taper > 0.52 and age <= 4:
                c.fill_disc(px, py, max(0.4, rad * 0.22), 4)

    draw_slash_bar(6, 5, 42, 37, p1, f)
    draw_slash_bar(42, 5, 6, 37, p2, f - 1)

    # Center X-intersection brutal flash
    if 1 <= f <= 4:
        c.fill_disc(cx, cy, 4.2 if f == 2 else 3.0, 4)
        c.draw_cross(cx, cy, 9 if f == 2 else 6, 4)

    # Dripping downward crimson bleed droplets (F3-F8)
    if f >= 2:
        du = (f - 2) / 5.0
        drips = [
            (13, 24, 14),
            (19, 26, 17),
            (24, 23, 19),
            (29, 26, 16),
            (35, 24, 14),
        ]
        for di, (dx, start_y, fall_dist) in enumerate(drips):
            dy = start_y + du * fall_dist
            # Vertical teardrop shape
            iy = int(round(min(44.0, dy)))
            c.set_max(dx, iy - 2, 2)
            c.fill_rect(dx - 1, iy - 1, 3, 2, 2 if di % 2 == 0 else 1)
            c.set_max(dx, iy, 3)
            if f <= 5:
                c.set_max(dx, iy - 1, 4)

    if erode > 0:
        c.erode(erode, seed=2701 + f * 53)
    return c


def gen_ab_crippling_slash(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: dual intersecting opposing arcs + jagged magenta-white lightning crackles."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cx, cy = 24, 24
    erode = _tail_erode(f)

    # Dual opposing sweeping arcs (upper-left->lower-right and lower-left->upper-right)
    for arc_idx, (ocx, ocy, start_a, sweep_dir) in enumerate([
        (20, 29, -2.55, 1.0),
        (28, 19, 0.60, 1.0),
    ]):
        prog = min(1.0, (f + 0.6 - arc_idx * 0.4) / 3.4)
        if prog <= 0:
            continue
        head_ang = start_a + prog * 2.55 * sweep_dir
        span = 1.95 * (1.0 - max(0.0, t - 0.62) * 0.65)
        tail_ang = head_ang - span
        r_out = 19.5
        r_in = 12.0 + t * 2.0
        for y in range(2, 46):
            dy = y - ocy
            for x in range(2, 46):
                dx = x - ocx
                dist = math.hypot(dx, dy)
                if dist < r_in or dist > r_out:
                    continue
                ang = math.atan2(dy, dx)
                rel = ang - tail_ang
                while rel < -math.pi:
                    rel += math.pi * 2
                while rel > math.pi:
                    rel -= math.pi * 2
                if 0.0 <= rel <= span:
                    u = rel / max(0.01, span)
                    taper = math.sin(u * math.pi) ** 0.5
                    local_in = r_out - (r_out - r_in) * taper
                    if dist >= local_in:
                        ru = (dist - local_in) / max(1.0, r_out - local_in)
                        if ru > 0.68 and u > 0.25:
                            c.set_max(x, y, 4)
                        elif ru > 0.36:
                            c.set_max(x, y, 3)
                        else:
                            c.set_max(x, y, 2 if u > 0.12 else 1)

    # Jagged magenta-white lightning crackles radiating from intersection (F2-F7)
    if 1 <= f <= 6:
        bolt_angles = [-2.6, -1.5, -0.5, 0.55, 1.6, 2.65]
        reach = 15.0 + min(1.0, f / 4.0) * 6.0
        for bi, ang in enumerate(bolt_angles):
            bx, by = float(cx), float(cy)
            for s in range(3):
                jitter = (hash2(bi, s + f * 5, 2808) - 0.5) * 0.95
                a2 = ang + jitter
                nx = max(3.0, min(44.0, bx + math.cos(a2) * (reach / 3.0)))
                ny = max(3.0, min(44.0, by + math.sin(a2) * (reach / 3.0)))
                c.draw_line(bx, by, nx, ny, 1.2 if s == 0 else 0.7, 2)
                c.draw_line(bx, by, nx, ny, 0.5, 4 if s < 2 else 3)
                bx, by = nx, ny

    if 1 <= f <= 4:
        c.fill_disc(cx, cy, 3.5, 4)

    if erode > 0:
        c.erode(erode, seed=2801 + f * 59)
    return c


def gen_ab_smack(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: punchy 8-point radial starburst wallop + expanding kinetic shock lines."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cx, cy = 24, 24
    erode = _tail_erode(f)

    # Punchy 8-point radial starburst wallop
    burst_scale = math.sin(min(1.0, t * 1.28 + 0.16) * math.pi)
    if burst_scale > 0.12:
        # Inner core disc
        core_r = 10.5 * burst_scale
        c.fill_disc(cx, cy, core_r, 1)
        c.fill_disc(cx, cy, core_r * 0.80, 2)
        if f <= 4:
            c.fill_disc(cx, cy, core_r * 0.56, 3)
            c.fill_disc(cx, cy, core_r * 0.34, 4)

        # 8 crisp tapered starburst points (alternating long cardinal + mid diagonal)
        for k in range(8):
            ang = k * (math.pi / 4.0) + 0.12
            is_major = k % 2 == 0
            slen = (20.5 if is_major else 15.5) * burst_scale
            steps = 16
            for s in range(steps):
                u = s / (steps - 1)
                px = cx + math.cos(ang) * slen * u
                py = cy + math.sin(ang) * slen * u
                w = (1.0 - u) * (3.8 if is_major else 2.8) + 0.5
                c.fill_disc(px, py, w, 1)
                c.fill_disc(px, py, max(0.5, w * 0.72), 2)
                if u < 0.75:
                    c.fill_disc(px, py, max(0.4, w * 0.44), 3)
                if u < 0.45 and f <= 4:
                    c.set_max(int(round(px)), int(round(py)), 4)

    # Expanding kinetic shock lines & impact ring (F2-F8)
    if f >= 1:
        ku = (f - 1) / 6.0
        ring_r = 9.0 + ku * 12.5
        c.draw_ring_ellipse(cx, cy, ring_r, ring_r * 0.92, 2.0 * (1.0 - ku * 0.35), 2)
        for k in range(8):
            ang = k * (math.pi / 4.0) + 0.50
            r0 = 10.0 + ku * 6.0
            r1 = min(22.0, r0 + 6.5)
            c.draw_line(
                cx + math.cos(ang) * r0,
                cy + math.sin(ang) * r0,
                cx + math.cos(ang) * r1,
                cy + math.sin(ang) * r1,
                0.9,
                3 if k % 2 == 0 else 4,
            )

    if erode > 0:
        c.erode(erode, seed=2901 + f * 61)
    return c


def gen_ab_sweep(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: full 360-degree spinning double-ring whirlwind sweep + orbiting pebbles."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cx, cy = 24, 25
    erode = _tail_erode(f)

    # Full 360-degree spinning double-ring isometric whirlwind
    spin = t * math.pi * 2.6
    rings = [
        (20.5, 11.5, 4.2, 0.0),
        (13.5, 7.5, 3.0, math.pi * 0.85),
    ]
    for ri, (rx, ry, thick, phase) in enumerate(rings):
        scale = 0.72 + 0.32 * min(1.0, t * 2.0 + 0.25)
        arx = rx * scale
        ary = ry * scale
        # Draw full 360-degree ring with bright spinning leading highlight arcs
        steps = 64
        for s in range(steps):
            ang = (s / steps) * math.pi * 2.0
            px = cx + math.cos(ang) * arx
            py = cy + math.sin(ang) * ary
            # Rotating phase determines highlight band
            rel = (ang - spin - phase) % (math.pi * 2.0)
            u = rel / (math.pi * 2.0)
            local_t = thick * (0.55 + 0.45 * math.sin(u * math.pi))
            c.fill_disc(px, py, local_t * 0.65, 1)
            if u < 0.75:
                c.fill_disc(px, py, local_t * 0.48, 2)
            if u < 0.45:
                c.fill_disc(px, py, max(0.7, local_t * 0.32), 3)
            if u < 0.20 and f <= 5:
                c.set_max(int(round(px)), int(round(py)), 4)

    # Orbiting pebbles / dust chunks spun outward around whirlwind
    for k in range(8):
        ang = spin * 1.2 + k * (math.pi / 4.0)
        dist_x = 14.0 + (k % 3) * 3.2 + t * 3.5
        dist_y = 8.0 + (k % 3) * 2.2 + t * 2.0
        px = int(round(cx + math.cos(ang) * dist_x))
        py = int(round(cy + math.sin(ang) * dist_y - (k % 2) * 3))
        if 2 <= px <= 44 and 2 <= py <= 44:
            c.fill_rect(px - 1, py - 1, 3 if k % 2 == 0 else 2, 2, 2 if k % 2 == 0 else 3)
            if k % 3 == 0:
                c.set_max(px, py - 1, 4)

    if erode > 0:
        c.erode(erode, seed=3001 + f * 67)
    return c


def gen_ab_stunning_blow(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: heavy overhead crush impact -> iconic overhead dotted halo with 3 orbiting 4-pt dizzy stars."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cx = 24
    erode = _tail_erode(f)

    # F1-F3: Heavy overhead downward crush slam impact
    if f <= 3:
        iu = f / 3.0
        # Downward slam streak
        top_y = 4 + int(iu * 8)
        c.draw_line(cx, top_y, cx, 34, 4.2 * (1.0 - iu * 0.45), 1)
        c.draw_line(cx, top_y + 2, cx, 34, 2.8 * (1.0 - iu * 0.45), 2)
        c.draw_line(cx, top_y + 4, cx, 34, 1.5, 3)
        c.draw_line(cx, top_y + 6, cx, 34, 0.7, 4)
        # Ground crush shockwave ellipse
        rx = 8.0 + iu * 12.0
        ry = 3.5 + iu * 4.5
        c.draw_ring_ellipse(cx, 36, rx, ry, 2.4, 2)
        c.draw_ring_ellipse(cx, 36, rx * 0.72, ry * 0.72, 1.4, 3)
        c.fill_disc(cx, 34, 4.5 * (1.0 - iu * 0.4), 4)

    # F2-F8: Iconic overhead dotted dizzy halo + 3 orbiting 4-point pixel stars
    if f >= 1:
        hu = (f - 1) / 6.0
        halo_y = 15
        halo_rx = 15.5
        halo_ry = 5.5

        # Dotted elliptical halo ring (12 crisp dots)
        for d in range(12):
            ang = d * (math.pi * 2.0 / 12.0) + hu * 1.4
            dx = int(round(cx + math.cos(ang) * halo_rx))
            dy = int(round(halo_y + math.sin(ang) * halo_ry))
            c.fill_rect(dx - 1, dy - 1, 2, 2, 2 if d % 2 == 0 else 1)

        # 3 orbiting 4-point pixel dizzy stars
        for si in range(3):
            ang = si * (math.pi * 2.0 / 3.0) + hu * math.pi * 2.2
            sx = int(round(cx + math.cos(ang) * halo_rx))
            sy = int(round(halo_y + math.sin(ang) * halo_ry))
            # Larger star when in front (sin(ang) > 0)
            arm = 4 if math.sin(ang) >= 0 else 3
            c.draw_cross(sx, sy, arm, 2)
            c.draw_cross(sx, sy, arm - 1, 3)
            c.fill_disc(sx, sy, 1.5, 4)
            c.set_max(sx, sy - arm, 4)
            c.set_max(sx, sy + arm, 4)
            c.set_max(sx - arm, sy, 4)
            c.set_max(sx + arm, sy, 4)

    if erode > 0:
        c.erode(erode, seed=3101 + f * 71)
    return c


def gen_ab_fracturing_impact(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: vertical ground slam -> 3 jagged molten floor fissures + 3 outward-fanning tapered volcanic rock spikes + flying rock chunks."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    cx, gy = 24, 38
    erode = _tail_erode(f)

    # F1-F2: Vertical ground slam strike
    if f <= 2:
        c.draw_line(cx, 4, cx, gy, 4.0, 1)
        c.draw_line(cx, 6, cx, gy, 2.6, 2)
        c.draw_line(cx, 8, cx, gy, 1.3, 4)
        c.fill_disc(cx, gy - 2, 5.5, 3)
        c.fill_disc(cx, gy - 2, 3.2, 4)

    # F2-F8: 3 jagged molten floor fissures radiating along ground
    if f >= 1:
        grow = min(1.0, (f + 0.2) / 3.2)
        fissures = [
            [(cx, gy), (cx - 7, gy + 2), (cx - 14, gy - 1), (cx - 20, gy + 3)],
            [(cx, gy), (cx + 7, gy + 2), (cx + 14, gy - 1), (cx + 20, gy + 3)],
            [(cx, gy), (cx - 2, gy + 4), (cx + 3, gy + 7)],
        ]
        for pts in fissures:
            for i in range(len(pts) - 1):
                if (i + 1) / len(pts) > grow + 0.25:
                    break
                x0, y0 = pts[i]
                x1, y1 = pts[i + 1]
                c.draw_line(x0, y0, x1, y1, 2.2, 1)
                c.draw_line(x0, y0, x1, y1, 1.3, 2)
                c.draw_line(x0, y0, x1, y1, 0.6, 4 if f <= 4 else 3)

        # 3 outward-fanning tapered jagged volcanic rock spikes
        spikes = [
            (-0.60, 25.0, 5.2),  # left-tilted spike
            (0.00, 30.0, 5.8),   # tall center volcanic spire
            (0.60, 25.0, 5.2),   # right-tilted spike
        ]
        for si, (tilt, max_h, base_w) in enumerate(spikes):
            h = max_h * grow
            steps = 20
            for s in range(steps):
                u = s / (steps - 1)
                # Slight jagged rock edge offset
                jag = math.sin(u * 12.0 + si * 2.0) * 0.8
                px = cx + tilt * h * u + jag
                py = gy - h * u
                w = (1.0 - u) * base_w + 0.7
                c.fill_disc(px, py, w, 1)
                c.fill_disc(px - 0.5, py - 0.4, max(0.7, w * 0.70), 2)
                # Glowing molten core fissure inside rock spike
                if u < 0.72:
                    c.fill_disc(px, py, max(0.5, w * 0.36), 3)
                if u < 0.38 and f <= 4:
                    c.set_max(int(round(px)), int(round(py)), 4)

        # Flying volcanic rock chunks arcing outward
        du = (f - 1) / 6.0
        chunks = [(-1.0, 18), (-0.52, 24), (0.52, 23), (1.0, 17)]
        for ci, (dx_dir, peak_h) in enumerate(chunks):
            rx = int(round(cx + dx_dir * (7.0 + du * 14.0)))
            ry = int(round(gy - math.sin(min(1.0, du * 1.15) * math.pi) * peak_h - 4))
            if 2 <= rx <= 44 and 2 <= ry <= 44:
                c.fill_rect(rx - 1, ry - 1, 3, 3 if ci % 2 == 0 else 2, 1)
                c.set_max(rx, ry, 2)
                c.set_max(rx, ry - 1, 3 if f <= 4 else 2)

    if erode > 0:
        c.erode(erode, seed=3201 + f * 73)
    return c


def gen_ab_shield_bash(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: heater shield with gold cross emblem lunging forward with speed lines -> expanding azure shockwave oval + golden defensive shimmer."""
    c = PixelCanvas(48, 48)
    cy = 24
    erode = _tail_erode(f)

    # Heater shield lunges forward (left -> right) F1-F3, holds & shimmers F4-F6
    lunge = min(1.0, f / 2.2)
    sh_x = int(round(13 + lunge * 13))

    if f <= 6:
        # Speed lines behind lunging shield (F1-F3)
        if f <= 3:
            for sy in (14, 20, 28, 34):
                c.draw_line(max(2, sh_x - 14), sy, sh_x - 6, sy, 0.7, 2)
                c.draw_line(max(3, sh_x - 11), sy, sh_x - 6, sy, 0.4, 4)

        # Heater shield silhouette (top flat, tapered pointed bottom)
        for dy in range(-10, 11):
            # Heater curve: full width in upper half, tapering smoothly to a point at bottom
            if dy <= 1:
                half_w = 7
            else:
                half_w = max(0, int(round(7.0 * (1.0 - ((dy - 1) / 9.5) ** 1.35))))
            for dx in range(-half_w, half_w + 1):
                px = sh_x + dx
                py = cy + dy
                # Steel-blue body with brighter rim and left highlight
                if abs(dx) == half_w or dy == -10:
                    c.set_max(px, py, 3 if f >= 3 else 2)
                elif dx < 0:
                    c.set_max(px, py, 2)
                else:
                    c.set_max(px, py, 1)

        # Iconic gold cross emblem on shield face (level 3 = #fde047 gold)
        c.fill_rect(sh_x - 1, cy - 7, 3, 14, 3)
        c.fill_rect(sh_x - 5, cy - 3, 11, 3, 3)
        # Crisp white specular glint at cross center
        c.fill_rect(sh_x, cy - 2, 2, 2, 4)

    # Impact slam: expanding azure shockwave oval + golden defensive shimmer (F2-F8)
    if f >= 2:
        su = (f - 2) / 5.0
        imp_x = 33
        rx = 3.2 + su * 6.5
        ry = 8.0 + su * 12.5
        c.draw_ring_ellipse(imp_x, cy, rx, min(21.0, ry), 2.4, 1)
        c.draw_ring_ellipse(imp_x, cy, max(1.2, rx - 0.7), min(20.0, ry - 0.9), 1.5, 2)
        if f <= 4:
            c.draw_ring_ellipse(imp_x, cy, max(0.8, rx - 1.3), min(19.0, ry - 1.8), 0.8, 4)
            c.draw_cross(imp_x, cy, 6 if f == 2 else 4, 4)

        # Golden defensive shimmer sparkles orbiting shield
        for k in range(6):
            ang = k * (math.pi / 3.0) + su * 2.4
            gx = int(round(sh_x + math.cos(ang) * (10.0 + su * 4.0)))
            gy = int(round(cy + math.sin(ang) * (12.0 + su * 4.0)))
            if 2 <= gx <= 45 and 2 <= gy <= 45:
                c.draw_cross(gx, gy, 2 if k % 2 == 0 else 1, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=3301 + f * 79)
    return c


# ============================================================================
# Batch 2 (v0.14.2): All 8 Ranged Ability Unique Flipbooks (48x48, 8 frames)
# ============================================================================


def gen_ab_quick_shot(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: rapid staggered 3-arrow volley at 3 heights with crisp wind streaks & tip hit stars."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)

    # 3 staggered arrows at upper, mid, lower heights: (y, start_f, max_tip_x)
    arrows = [
        (12, 0, 39),
        (24, 1, 43),
        (36, 2, 40),
    ]
    for ai, (ay, start_f, max_tip) in enumerate(arrows):
        age = f - start_f
        if age < 0 or age > 5:
            continue
        prog = min(1.0, (age + 0.55) / 2.0)
        tip_x = 12.0 + prog * (max_tip - 12.0)
        tail_x = max(2.0, tip_x - (24.0 if age <= 2 else 15.0))
        tx = int(round(tip_x))
        tlx = int(round(tail_x))

        # Crisp arrow shaft (emerald body -> gold front -> white tip)
        c.draw_line(tail_x, ay, tip_x, ay, 1.4 if age <= 2 else 0.9, 1)
        c.draw_line(tail_x + 2, ay, tip_x, ay, 0.8, 2)
        c.draw_line(tail_x + 8, ay, tip_x, ay, 0.5, 3)

        # Sharp fletching feathers at tail
        if age <= 3:
            c.draw_line(tlx, ay, max(1, tlx - 3), ay - 3, 0.5, 2)
            c.draw_line(tlx, ay, max(1, tlx - 3), ay + 3, 0.5, 2)
            c.set_max(max(1, tlx - 2), ay - 2, 3)
            c.set_max(max(1, tlx - 2), ay + 2, 3)

        # Crisp triangular golden-white arrowhead
        c.set_max(tx + 1, ay, 4)
        c.set_max(tx, ay, 4)
        c.set_max(tx - 1, ay - 1, 3)
        c.set_max(tx - 1, ay + 1, 3)
        c.set_max(tx - 2, ay - 2, 2)
        c.set_max(tx - 2, ay + 2, 2)

        # Crisp horizontal wind streaks flanking arrow
        if age <= 3:
            c.draw_line(tail_x + 2, ay - 4, tip_x - 7, ay - 4, 0.4, 2)
            c.draw_line(tail_x + 5, ay + 4, tip_x - 6, ay + 4, 0.4, 2)
            c.draw_line(tail_x + 7, ay - 4, tip_x - 10, ay - 4, 0.3, 3)

        # Tip hit star flash + micro wind ring on impact frames
        if 1 <= age <= 3:
            arm = 7 if age == 1 else (5 if age == 2 else 3)
            c.draw_cross(tx, ay, arm, 3)
            c.draw_cross(tx, ay, max(2, arm - 2), 4)
            c.fill_disc(tx, ay, 1.8 if age == 1 else 1.2, 4)
            if age == 2:
                c.draw_ring_ellipse(tx, ay, 3.0, 5.5, 1.0, 2)

    # Extra emerald-gold wind sparks on mid/late frames
    if 2 <= f <= 6:
        for k in range(6):
            sx = int(round(26 + (k * 7 + f * 3) % 18))
            sy = int(round(7 + (k * 13 + f * 5) % 34))
            c.fill_rect(sx, sy, 2, 2, 4 if (k + f) % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=3401 + f * 31)
    return c


def gen_ab_aqua_arrow(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: dual spiraling hydro-ribbon arrow -> splashing water radial burst & 12-droplet ring."""
    c = PixelCanvas(48, 48)
    cy = 24
    ix = 29
    erode = _tail_erode(f)

    # Phase 1 (F1-F3): Dual spiraling hydro-ribbon arrow streaking left -> right
    if f <= 3:
        prog = min(1.0, (f + 0.5) / 2.4)
        hx = 14.0 + prog * 18.0
        tx = max(2.0, hx - 26.0)

        # Crystal-blue arrow core shaft
        c.draw_line(tx, cy, hx, cy, 1.8, 1)
        c.draw_line(tx + 2, cy, hx, cy, 1.1, 2)
        c.draw_line(tx + 6, cy, hx, cy, 0.6, 4)

        # Hydro spear-like arrowhead
        ihx = int(round(hx))
        c.fill_disc(ihx, cy, 2.2, 3)
        c.set_max(ihx + 2, cy, 4)
        c.set_max(ihx + 1, cy, 4)
        c.set_max(ihx - 1, cy - 2, 3)
        c.set_max(ihx - 1, cy + 2, 3)

        # Dual counter-phase spiraling hydro-ribbons wrapping around shaft
        steps = 24
        for s in range(steps):
            u = s / (steps - 1)
            rx = tx + (hx - tx - 1.0) * u
            amp = 5.2 * (0.45 + 0.55 * math.sin(u * math.pi))
            phase = u * 10.5 - f * 2.2
            ry1 = cy + math.sin(phase) * amp
            ry2 = cy - math.sin(phase) * amp
            c.fill_disc(rx, ry1, 1.35, 2)
            c.set_max(int(round(rx)), int(round(ry1)), 4 if s % 4 == 0 else 3)
            c.fill_disc(rx, ry2, 1.25, 1 if s % 3 == 0 else 2)
            c.set_max(int(round(rx)), int(round(ry2)), 3)

    # Phase 2 (F2-F8): Splashing water radial burst & 12-droplet ring
    if f >= 2:
        su = (f - 2) / 5.0
        # Concentric water splash wave ring
        ring_r = 5.5 + su * 14.5
        c.draw_ring_ellipse(ix, cy, ring_r, ring_r * 0.92, 2.5 if f <= 4 else 1.6, 1)
        c.draw_ring_ellipse(ix, cy, max(2.0, ring_r - 1.0), max(2.0, (ring_r - 1.0) * 0.92), 1.4, 2)
        if f <= 4:
            c.draw_ring_ellipse(ix, cy, max(1.5, ring_r - 2.0), max(1.5, (ring_r - 2.0) * 0.92), 0.8, 3)

        # 6 radial water splash plumes
        for k in range(6):
            ang = k * (math.pi / 3.0) + 0.25 + su * 0.35
            inner = 3.0 + su * 5.0
            outer = 9.5 + su * 11.0
            x0 = ix + math.cos(ang) * inner
            y0 = cy + math.sin(ang) * inner
            x1 = ix + math.cos(ang) * outer
            y1 = cy + math.sin(ang) * outer
            c.draw_line(x0, y0, x1, y1, 1.7 if f <= 4 else 1.1, 2)
            c.draw_line(x0, y0, x1, y1, 0.8, 3)
            if f <= 4:
                c.set_max(int(round(x1)), int(round(y1)), 4)

        # Crisp center burst star on peak frames
        if f <= 4:
            c.fill_disc(ix, cy, 4.2 if f == 2 else 2.8, 4)
            c.draw_cross(ix, cy, 8 if f == 2 else 6, 3)
            c.draw_cross(ix, cy, 5 if f == 2 else 3, 4)

        # 12-droplet ring bursting radially outward
        for k in range(12):
            ang = k * (math.pi * 2.0 / 12.0) + su * 0.4
            dist = 8.0 + su * 13.5 + (k % 2) * 2.0
            dx = int(round(ix + math.cos(ang) * dist))
            dy = int(round(cy + math.sin(ang) * dist))
            if 2 <= dx <= 45 and 2 <= dy <= 45:
                c.fill_rect(dx - 1, dy - 1, 2, 2, 2 if k % 2 == 0 else 1)
                c.set_max(dx, dy, 4 if (k + f) % 3 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=3501 + f * 37)
    return c


def gen_ab_flame_arrow(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: fiery rocket-arrow with ember trail -> intense cross flame detonation & rising embers."""
    c = PixelCanvas(48, 48)
    cy = 24
    ix = 29
    erode = _tail_erode(f)

    # Phase 1 (F1-F3): Fiery rocket-arrow with blazing cone & ember trail
    if f <= 3:
        prog = min(1.0, (f + 0.5) / 2.3)
        hx = 15.0 + prog * 17.0
        tx = max(3.0, hx - 22.0)

        # Blazing rocket exhaust plume tapering behind shaft
        for s in range(18):
            u = s / 17.0
            px = tx + (hx - tx) * u
            rad = 1.4 + u * 2.4 + math.sin(u * 9.0 + f * 2.0) * 0.5
            c.fill_disc(px, cy, rad, 1)
            c.fill_disc(px, cy, max(0.7, rad * 0.68), 2)
            if u > 0.35:
                c.fill_disc(px, cy, max(0.5, rad * 0.42), 3)
            if u > 0.65:
                c.set_max(int(round(px)), cy, 4)

        # White-hot rocket arrowhead
        ihx = int(round(hx))
        c.fill_disc(ihx, cy, 2.8, 3)
        c.fill_disc(ihx + 1, cy, 1.6, 4)
        c.set_max(ihx + 3, cy, 4)

        # Trailing pixel embers behind rocket
        for k in range(6):
            ex = int(round(max(2.0, tx - 1 + (k * 4) % 16)))
            ey = int(round(cy + ((k % 2) * 2 - 1) * (3 + (k * 2 + f) % 5)))
            c.fill_rect(ex, ey, 2, 2, 3 if k % 2 == 0 else 2)

    # Phase 2 (F2-F8): Intense cross flame detonation & rising embers
    if f >= 2:
        du = (f - 2) / 5.0
        # Outer fiery shock ring
        ring_r = 6.0 + du * 14.0
        c.draw_ring_ellipse(ix, cy, ring_r, ring_r, 2.6 if f <= 4 else 1.6, 1)
        c.draw_ring_ellipse(ix, cy, max(2.0, ring_r - 1.0), max(2.0, ring_r - 1.0), 1.4, 2)

        # Intense 4-way cardinal cross flame detonation
        arm = 9.0 + math.sin(min(1.0, du * 1.3 + 0.15) * math.pi) * 11.5
        for dx_dir, dy_dir in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            steps = 14
            for s in range(steps):
                u = s / (steps - 1)
                px = ix + dx_dir * arm * u
                py = cy + dy_dir * arm * u
                w = (1.0 - u) * 3.8 + 0.7
                c.fill_disc(px, py, w, 1)
                c.fill_disc(px, py, max(0.7, w * 0.72), 2)
                c.fill_disc(px, py, max(0.5, w * 0.44), 3)
                if u < 0.55 and f <= 5:
                    c.set_max(int(round(px)), int(round(py)), 4)

        # Secondary diagonal flame tongues
        diag_arm = arm * 0.68
        for dx_dir, dy_dir in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            x1 = ix + dx_dir * diag_arm
            y1 = cy + dy_dir * diag_arm
            c.draw_line(ix, cy, x1, y1, 2.2 if f <= 4 else 1.3, 2)
            c.draw_line(ix, cy, x1, y1, 1.0, 3)

        # Blinding white-yellow detonation core
        if f <= 5:
            c.fill_disc(ix, cy, 5.2 if f <= 3 else 3.2, 3)
            c.fill_disc(ix, cy, 3.2 if f <= 3 else 1.8, 4)

        # Rising hot embers drifting upward
        for k in range(8):
            ex = int(round(ix + math.sin(k * 1.9 + du * 3.0) * (7.0 + du * 11.0)))
            ey = int(round(cy + 6 - du * 24.0 - (k * 3) % 10))
            if 2 <= ex <= 45 and 2 <= ey <= 45:
                c.fill_rect(ex, ey, 2, 2, 4 if (k + f) % 3 == 0 else (3 if k % 2 == 0 else 2))

    if erode > 0:
        c.erode(erode, seed=3601 + f * 41)
    return c


def gen_ab_rain_of_arrows(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames (AoE): dense diagonal sky volley of 8 staggered arrows slamming into ground with golden hit sparks & dust."""
    c = PixelCanvas(48, 48)
    t = f / (n - 1)
    erode = _tail_erode(f)

    # 8 staggered arrows slamming diagonally onto ground (tx, ty, delay)
    arrows = [
        (11, 36, -0.16),
        (20, 40, -0.10),
        (29, 37, -0.13),
        (38, 41, -0.06),
        (43, 38, -0.02),
        (15, 42, 0.04),
        (32, 43, 0.08),
        (41, 36, 0.12),
    ]
    for ai, (tx, ty, delay) in enumerate(arrows):
        u = (t - delay) * 1.65
        if u < 0.0:
            continue
        if u < 0.62:
            # Airborne diagonal streaking arrow (upper-left -> lower-right)
            prog = u / 0.62
            hx = tx - 13.0 * (1.0 - prog)
            hy = ty - 28.0 * (1.0 - prog)
            sx = hx - 6.0
            sy = hy - 13.0
            c.draw_line(sx, sy, hx, hy, 1.5, 1)
            c.draw_line(sx + 1, sy + 2, hx, hy, 0.9, 2)
            c.draw_line(hx - 3, hy - 6, hx, hy, 0.7, 3)
            c.fill_disc(hx, hy, 1.4, 4)
        else:
            # Ground slam: embedded angled shaft + golden hit spark + ground dust ring
            iu = min(1.0, (u - 0.62) / 0.38)
            # Stuck arrow shaft angled into ground
            c.draw_line(tx - 5, ty - 11, tx, ty, 1.1, 1)
            c.draw_line(tx - 4, ty - 9, tx, ty, 0.6, 2)
            # Fletching tip at top of stuck arrow
            c.set_max(tx - 6, ty - 11, 3)
            c.set_max(tx - 4, ty - 12, 3)

            # Golden hit spark at impact point
            spark_r = max(1, int(round(6.0 * (1.0 - iu * 0.55))))
            c.draw_cross(tx, ty, spark_r, 3)
            if iu < 0.55:
                c.draw_cross(tx, ty, max(1, spark_r - 2), 4)
                c.fill_disc(tx, ty, 1.6, 4)

            # Ground dust ellipse puff
            c.draw_ring_ellipse(tx, ty + 1, 3.0 + iu * 4.5, 1.4 + iu * 1.8, 1.0, 2 if iu > 0.5 else 3)

    # Shared ground shock/dust scatter across the AoE impact strip (F3-F7)
    if 2 <= f <= 6:
        du = (f - 2) / 4.0
        for k in range(7):
            dx = int(round(6 + k * 6 + math.sin(k * 2.1 + f) * 2))
            dy = int(round(41 - du * 6 - (k % 3) * 2))
            if 2 <= dx <= 45 and 2 <= dy <= 45:
                c.fill_rect(dx, dy, 2, 2, 3 if (k + f) % 2 == 0 else 2)

    if erode > 0:
        c.erode(erode, seed=3701 + f * 43)
    return c


def gen_ab_silencing_shot(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: arcane rune arrow -> iconic expanding crossed prohibition silence seal (Ø) with 4 orbiting rune ticks."""
    c = PixelCanvas(48, 48)
    cx, cy = 26, 24
    erode = _tail_erode(f)

    # Phase 1 (F1-F3): Arcane violet rune arrow streaking into target center
    if f <= 2:
        prog = (f + 0.5) / 2.2
        hx = 10.0 + prog * 17.0
        tx = max(2.0, hx - 20.0)
        c.draw_line(tx, cy, hx, cy, 1.6, 1)
        c.draw_line(tx + 2, cy, hx, cy, 0.9, 2)
        c.draw_line(tx + 5, cy, hx, cy, 0.5, 4)
        # Diamond arcane rune head
        ihx = int(round(hx))
        c.draw_cross(ihx, cy, 3, 3)
        c.fill_disc(ihx, cy, 1.8, 4)
        # Small rune glyphs trailing behind
        for k in range(3):
            rx = int(round(tx + 3 + k * 5))
            ry = cy + (-4 if k % 2 == 0 else 4)
            c.set_max(rx, ry, 3)

    # Phase 2 (F2-F8): Iconic expanding crossed prohibition silence seal (Ø) + 4 orbiting rune ticks
    if f >= 1:
        su = min(1.0, (f - 1) / 4.2)
        r = 7.0 + su * 10.0
        thick = 2.8 if f <= 4 else 2.2

        # Prohibition outer circle ring
        c.draw_ring_ellipse(cx, cy, r, r, thick, 1)
        c.draw_ring_ellipse(cx, cy, max(2.0, r - 0.6), max(2.0, r - 0.6), max(1.2, thick - 1.0), 2)
        c.draw_ring_ellipse(cx, cy, max(1.5, r - 1.2), max(1.5, r - 1.2), 0.7, 3 if f > 4 else 4)

        # Bold diagonal prohibition slash bar across the circle (Ø)
        slash_r = r * 0.92
        x0 = cx - slash_r * 0.72
        y0 = cy + slash_r * 0.72
        x1 = cx + slash_r * 0.72
        y1 = cy - slash_r * 0.72
        c.draw_line(x0, y0, x1, y1, 2.2 if f <= 4 else 1.6, 1)
        c.draw_line(x0, y0, x1, y1, 1.3, 2)
        c.draw_line(x0, y0, x1, y1, 0.7, 4 if f <= 4 else 3)

        # Center lock flash on F2-F4
        if 1 <= f <= 3:
            c.fill_disc(cx, cy, 3.0 if f == 2 else 2.0, 4)
            c.draw_cross(cx, cy, 5 if f == 2 else 3, 3)

        # 4 orbiting diamond rune ticks around the silence seal
        orbit_r = r + 4.0
        for k in range(4):
            ang = k * (math.pi / 2.0) + 0.4 + su * 1.8
            rx = int(round(cx + math.cos(ang) * orbit_r))
            ry = int(round(cy + math.sin(ang) * orbit_r))
            if 2 <= rx <= 45 and 2 <= ry <= 45:
                c.draw_cross(rx, ry, 2, 2)
                c.set_max(rx, ry, 4 if (k + f) % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=3801 + f * 47)
    return c


def gen_ab_steady_shot(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: sniper radar crosshair reticle tightening onto target (F1-F2) -> blinding gold pinpoint snipe laser-arrow bullseye hit (F3-F5)."""
    c = PixelCanvas(48, 48)
    cx, cy = 28, 24
    erode = _tail_erode(f)

    # Sniper radar crosshair reticle: tightens rapidly on F1-F2, locks on F3-F6
    if f <= 6:
        ret_r = 16.5 if f == 0 else (11.5 if f == 1 else (8.5 if f <= 4 else 9.5))
        c.draw_ring_ellipse(cx, cy, ret_r, ret_r, 1.8, 1)
        c.draw_ring_ellipse(cx, cy, max(2.0, ret_r - 0.5), max(2.0, ret_r - 0.5), 1.0, 2 if f < 2 else 3)

        # 4 cardinal crosshair tick marks pointing inward
        tick_out = ret_r + 4.0
        tick_in = max(2.5, ret_r - 4.0)
        for dx_dir, dy_dir in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            x0 = cx + dx_dir * tick_in
            y0 = cy + dy_dir * tick_in
            x1 = cx + dx_dir * tick_out
            y1 = cy + dy_dir * tick_out
            c.draw_line(x0, y0, x1, y1, 1.2, 2)
            c.draw_line(x0, y0, x1, y1, 0.5, 3 if f < 2 else 4)

        # Diagonal radar lock-on corner chevrons on F1-F2
        if f <= 2:
            cr = ret_r + 2.5
            for dx_dir, dy_dir in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                px = int(round(cx + dx_dir * cr * 0.72))
                py = int(round(cy + dy_dir * cr * 0.72))
                c.fill_rect(px - 1, py - 1, 2, 2, 3)

        # Center targeting dot on F1-F2
        if f <= 1:
            c.fill_disc(cx, cy, 1.6 if f == 1 else 1.2, 3 if f == 0 else 4)

    # Blinding gold pinpoint snipe laser-arrow bullseye hit (F3-F8, peak on F3-F5)
    if f >= 2:
        bu = (f - 2) / 5.0
        # Full-width pinpoint snipe laser-arrow punching left -> right through reticle
        beam_thick = 2.8 if f in (2, 3) else (1.8 if f == 4 else 1.0)
        c.draw_line(2, cy, 45, cy, beam_thick, 1)
        c.draw_line(2, cy, 45, cy, max(0.9, beam_thick - 0.8), 3)
        if f <= 5:
            c.draw_line(4, cy, 45, cy, 0.6, 4)

        # Crisp snipe arrowhead punching through right edge on F3-F4
        if f in (2, 3):
            ax = 38 if f == 2 else 43
            c.draw_line(ax - 5, cy - 4, ax, cy, 1.0, 3)
            c.draw_line(ax - 5, cy + 4, ax, cy, 1.0, 3)
            c.fill_disc(ax, cy, 1.6, 4)

        # Blinding 8-point bullseye star flash at reticle center
        star_arm = 13 if f == 2 else (11 if f == 3 else (8 if f == 4 else 5))
        c.draw_cross(cx, cy, star_arm, 3)
        c.draw_cross(cx, cy, max(2, star_arm - 3), 4)
        diag = int(round(star_arm * 0.62))
        c.draw_line(cx - diag, cy - diag, cx + diag, cy + diag, 1.1, 3)
        c.draw_line(cx - diag, cy + diag, cx + diag, cy - diag, 1.1, 3)
        if f <= 4:
            c.fill_disc(cx, cy, 4.2 if f == 2 else 3.0, 4)

        # Vertical shock ring around bullseye impact
        c.draw_ring_ellipse(cx, cy, 3.0 + bu * 5.0, 7.0 + bu * 11.0, 1.5 if f <= 4 else 1.0, 2)

    if erode > 0:
        c.erode(erode, seed=3901 + f * 53)
    return c


def gen_ab_pestilent_shot(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: venomous arrow -> bursting toxic acid cloud with rising green/purple specular venom bubbles popping into rings."""
    c = PixelCanvas(48, 48)
    cx, cy = 27, 26
    erode = _tail_erode(f)

    # Phase 1 (F1-F3): Venomous dripping arrow flying left -> right
    if f <= 2:
        prog = (f + 0.5) / 2.2
        hx = 12.0 + prog * 17.0
        tx = max(2.0, hx - 20.0)
        c.draw_line(tx, cy, hx, cy, 1.6, 1)
        c.draw_line(tx + 2, cy, hx, cy, 1.0, 2)
        c.draw_line(tx + 6, cy, hx, cy, 0.6, 3)
        # Barbed venomous head
        ihx = int(round(hx))
        c.fill_disc(ihx, cy, 2.2, 3)
        c.set_max(ihx + 2, cy, 4)
        c.set_max(ihx - 2, cy - 2, 2)
        c.set_max(ihx - 2, cy + 2, 2)
        # Dripping acid droplets below shaft
        for k in range(3):
            dx = int(round(tx + 4 + k * 6))
            dy = cy + 3 + (k + f) % 3
            c.fill_rect(dx, dy, 2, 2, 2 if k % 2 == 0 else 3)

    # Phase 2 (F2-F8): Bursting toxic acid cloud + rising venom bubbles popping into rings
    if f >= 1:
        cu = min(1.0, (f - 1) / 4.5)
        # Lobed billowing toxic acid cloud (purple shadow base + bright lime acid lobes)
        lobes = [
            (0, 0, 7.0),
            (-7, 2, 5.5),
            (7, 2, 5.2),
            (-4, -5, 5.0),
            (5, -4, 4.8),
            (0, 6, 4.6),
        ]
        scale = 0.55 + cu * 0.65
        for lx, ly, lr in lobes:
            px = cx + lx * scale
            py = cy + ly * scale - cu * 2.0
            r = lr * (0.75 + 0.35 * math.sin(cu * math.pi))
            c.fill_disc(px, py, r, 1)
            c.fill_disc(px, py - 0.8, max(1.0, r * 0.70), 2)
            if f <= 4:
                c.fill_disc(px - 0.6, py - 1.2, max(0.8, r * 0.38), 3)

        # Acid splash center flash on F2-F3
        if f in (1, 2):
            c.draw_cross(cx, cy, 7 if f == 2 else 5, 3)
            c.fill_disc(cx, cy, 2.5, 4)

        # Rising specular venom bubbles that pop into hollow pixel rings on F4-F7
        bubbles = [
            (-11, 6, 3.2, 3),
            (-4, 2, 3.8, 4),
            (5, 5, 3.5, 3),
            (11, 1, 3.0, 5),
            (1, -2, 3.4, 4),
            (-8, -3, 2.8, 5),
        ]
        for bi, (bx_off, by_off, br, pop_f) in enumerate(bubbles):
            bx = cx + bx_off * (0.7 + cu * 0.5)
            by = cy + by_off - cu * (11.0 + (bi % 3) * 3.5)
            if by < 4 or by > 43 or bx < 4 or bx > 43:
                continue
            if f < pop_f:
                # Intact round toxic bubble with crisp specular highlight
                c.fill_disc(bx, by, br, 1 if bi % 2 == 0 else 2)
                c.fill_disc(bx, by, max(1.0, br - 0.9), 2 if bi % 2 == 0 else 3)
                c.set_max(int(round(bx - br * 0.35)), int(round(by - br * 0.35)), 4)
            elif f <= pop_f + 2:
                # Popped hollow ring + splash dots
                pr = br + (f - pop_f) * 1.4
                c.draw_ring_ellipse(bx, by, pr, pr, 1.1, 3 if f == pop_f else 2)
                if f == pop_f:
                    c.set_max(int(round(bx - pr - 1)), int(round(by)), 4)
                    c.set_max(int(round(bx + pr + 1)), int(round(by)), 4)

    if erode > 0:
        c.erode(erode, seed=4001 + f * 59)
    return c


def gen_ab_penetrating_shot(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: supersonic full-width arrow wrapped in helical wind corkscrew + twin vertical wind sonic boom rings."""
    c = PixelCanvas(48, 48)
    cy = 24
    erode = _tail_erode(f)

    # Full-width supersonic arrow shaft spanning nearly entire 48px width
    prog = min(1.0, (f + 0.7) / 2.2)
    tip_x = 18.0 + prog * 27.0
    tail_x = max(2.0, tip_x - 42.0)

    if f <= 6:
        thick = 2.2 if f <= 3 else 1.4
        c.draw_line(tail_x, cy, tip_x, cy, thick, 1)
        c.draw_line(tail_x + 2, cy, tip_x, cy, max(0.9, thick - 0.7), 2)
        c.draw_line(tail_x + 5, cy, tip_x, cy, 0.7, 3)
        c.draw_line(tail_x + 9, cy, tip_x, cy, 0.4, 4)

        # Supersonic Mach nose cone at arrowhead
        tx = int(round(min(45.0, tip_x)))
        c.draw_line(tx - 8, cy - 6, tx, cy, 1.2, 2)
        c.draw_line(tx - 8, cy + 6, tx, cy, 1.2, 2)
        c.draw_line(tx - 6, cy - 4, tx, cy, 0.7, 3)
        c.draw_line(tx - 6, cy + 4, tx, cy, 0.7, 3)
        c.fill_disc(tx, cy, 2.0 if f <= 3 else 1.3, 4)

        # Helical wind corkscrew ribbon spiraling tightly around the shaft
        steps = 34
        for s in range(steps):
            u = s / (steps - 1)
            hx = tail_x + (tip_x - tail_x - 3.0) * u
            amp = 5.8 * (0.45 + 0.55 * math.sin(u * math.pi))
            ang = u * 16.0 - f * 2.5
            hy = cy + math.sin(ang) * amp
            front = math.cos(ang) >= 0.0
            lvl = 3 if (front and f <= 4) else 2
            c.fill_disc(hx, hy, 1.25 if front else 0.9, lvl)
            if front and s % 4 == 0 and f <= 4:
                c.set_max(int(round(hx)), int(round(hy)), 4)

    # Twin vertical wind sonic boom rings expanding at x=16 and x=32
    if f >= 1:
        su = (f - 1) / 6.0
        for ri, (rx_pos, delay) in enumerate(((16, 0.0), (32, 0.14))):
            ru = max(0.0, (su - delay) / (1.0 - delay))
            if ru <= 0.0:
                continue
            rad_x = 2.6 + ru * 4.5
            rad_y = 7.0 + ru * 14.0
            c.draw_ring_ellipse(rx_pos, cy, rad_x, min(21.5, rad_y), 2.2 if f <= 4 else 1.4, 1)
            c.draw_ring_ellipse(rx_pos, cy, max(1.2, rad_x - 0.6), min(20.5, rad_y - 0.8), 1.3, 2)
            if f <= 4:
                c.draw_ring_ellipse(rx_pos, cy, max(0.8, rad_x - 1.1), min(19.5, rad_y - 1.5), 0.7, 3 if ri == 0 else 4)

    # Supersonic horizontal wind streaks & exit sparks
    if 2 <= f <= 6:
        for sy_off in (-11, -7, 7, 11):
            c.draw_line(6 + f * 3, cy + sy_off, min(45, 22 + f * 4), cy + sy_off, 0.5, 2 if abs(sy_off) > 8 else 3)

    if erode > 0:
        c.erode(erode, seed=4101 + f * 61)
    return c


# ==============================================================================
# Batch 3 (v0.14.3): All 16 Magic & Healing Ability Unique Flipbooks (48x48, 8 frames)
# ==============================================================================


def _draw_pixel_plus(c: PixelCanvas, cx: int, cy: int, arm: int, thick: int, outer_val: int, inner_val: int) -> None:
    """Draws a crisp thick pixel '+' heal cross with bright inner core."""
    half = thick // 2
    c.fill_rect(cx - arm, cy - half, arm * 2 + 1, thick, outer_val)
    c.fill_rect(cx - half, cy - arm, thick, arm * 2 + 1, outer_val)
    if arm >= 2:
        c.draw_cross(cx, cy, max(1, arm - 1), inner_val)


def gen_ab_water_strike(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: surging curved tidal water wave crest crashing forward + arcing foam spray droplets."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wave crest surges left -> right without clipping left edge
    crest_x = 18.0 + u * 18.0
    base_y = 39.0
    wave_h = 16.0 + math.sin(min(1.0, u * 1.4) * math.pi * 0.78) * 9.0

    # Fill surging triangular-curved wave body (sweeping upward slope on left, concave curl on right)
    for y_off in range(int(wave_h) + 1):
        t = y_off / max(1.0, wave_h)  # 0 at base, 1 at crest top
        py = base_y - y_off
        # Left back-slope curves smoothly forward as it rises
        left_x = max(3.0, crest_x - 16.0 + t * t * 13.0)
        # Right front-face is concave (carved under-wave curl)
        right_x = min(44.0, crest_x - 2.0 + math.sin(t * math.pi * 0.9) * 3.5 + t * 5.0)
        if right_x > left_x:
            for ix in range(int(left_x), int(right_x) + 1):
                frac = (ix - left_x) / max(1.0, right_x - left_x)
                if t > 0.78 or frac > 0.82:
                    lvl = 3
                elif t > 0.42 or frac > 0.45:
                    lvl = 2
                else:
                    lvl = 1
                c.set_max(ix, int(round(py)), lvl)

    # Curling crest lip plunging forward-downward at the wave peak
    lip_x = min(42.0, crest_x + 4.0 + u * 3.0)
    lip_y = base_y - wave_h + 2.0 + max(0.0, u - 0.35) * 14.0
    if f <= 6:
        for s in range(12):
            st = s / 11.0
            ang = -math.pi * 0.45 + st * math.pi * 0.95
            lx = lip_x - 2.0 + math.cos(ang) * 5.5
            ly = lip_y + 3.0 + math.sin(ang) * 4.5
            rad = (2.6 - st * 1.1) * (1.0 - max(0.0, u - 0.65) * 0.7)
            if 3 <= lx <= 44 and 3 <= ly <= 44 and rad > 0.5:
                c.fill_disc(lx, ly, rad, 2 if st < 0.35 else 3)
                if st > 0.5 and f <= 5:
                    c.set_max(int(round(lx)), int(round(ly)), 4)

    # Base foam surge line
    c.fill_ellipse(max(12.0, crest_x - 6.0), base_y, 11.5 * (1.0 - u * 0.3), 3.0, 1)
    c.draw_line(max(4.0, crest_x - 15.0), base_y - 1.0, min(44.0, crest_x + 3.0), base_y - 1.0, 0.9, 3)

    # Arcing foam spray droplets leaping ahead of the crashing crest
    if f >= 1:
        cu = (f - 1) / 6.0
        for k in range(8):
            ang = -1.25 + k * 0.32
            dist = 3.5 + cu * (11.0 + (k % 3) * 3.5)
            dx = lip_x + math.cos(ang) * dist
            dy = lip_y + math.sin(ang) * dist + cu * cu * 7.5
            if 3 <= dx <= 44 and 3 <= dy <= 44:
                c.fill_disc(dx, dy, 1.4 if k % 2 == 0 else 1.0, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=5101 + f * 37)
    return c


def gen_ab_ice_spear(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: razor-sharp faceted hexagonal crystal icicle lance streaking -> shattering into diamond splinters & frost star."""
    c = PixelCanvas(48, 48)
    cy = 24
    erode = _tail_erode(f)

    # Phase 1 (F1-F4): Sleek, razor-sharp faceted hexagonal crystal icicle lance streaking left -> right
    if f <= 3:
        prog = f / 3.0
        tip_x = 27.0 + prog * 17.0
        tail_x = max(3.0, tip_x - 24.0)
        shoulder_x = tip_x - 9.0

        # Draw sleek hexagonal icicle lance silhouette
        for x in range(int(tail_x), int(min(45, tip_x)) + 1):
            if x < shoulder_x:
                frac = (x - tail_x) / max(1.0, shoulder_x - tail_x)
                half_h = 0.8 + frac * 2.6
            else:
                frac = (tip_x - x) / max(1.0, tip_x - shoulder_x)
                half_h = frac * 3.6
            ih = int(round(half_h))
            for dy in range(-ih, ih + 1):
                if dy > ih * 0.35:
                    lvl = 1
                elif dy > -ih * 0.15:
                    lvl = 2
                elif dy > -ih * 0.65:
                    lvl = 3
                else:
                    lvl = 4
                c.set_max(x, cy + dy, lvl)

        # Crisp faceted crystal collar fin near shoulder + bright specular needle ridge
        sx = int(round(shoulder_x))
        c.draw_line(sx - 4, cy - 5, sx + 1, cy - 2, 0.7, 3)
        c.draw_line(sx - 4, cy + 5, sx + 1, cy + 2, 0.7, 2)
        c.draw_line(tail_x + 2.0, cy - 1.0, min(45.0, tip_x), cy, 0.5, 4)
        for k in range(3):
            mx = int(round(tail_x + k * 6.0))
            my = cy + (-6 if k % 2 == 0 else 6)
            if 3 <= mx <= 44:
                c.draw_cross(mx, my, 1, 3)

    # Phase 2 (F3-F8): Impact shatter into crisp diamond ice splinters & 6-point frost star
    if f >= 2:
        su = (f - 2) / 5.0
        ix, iy = 32, cy

        # Crisp 6-point frost star burst on F3-F5
        if f <= 5:
            star_r = 6.0 + su * 11.0
            for k in range(6):
                ang = k * (math.pi / 3.0) + 0.2
                sx = ix + math.cos(ang) * star_r
                sy = iy + math.sin(ang) * star_r
                c.draw_line(ix, iy, sx, sy, 1.1 if f <= 3 else 0.6, 2 if f >= 4 else 3)
                if f <= 3:
                    c.draw_line(ix, iy, ix + math.cos(ang) * star_r * 0.65, iy + math.sin(ang) * star_r * 0.65, 0.5, 4)
            c.fill_disc(ix, iy, 3.8 - su * 2.0, 4)

        # Flying diamond ice splinters radiating outward
        splinters = [
            (-0.9, -0.7, 1.0),
            (0.8, -0.8, 0.9),
            (-1.0, 0.1, 1.1),
            (0.95, 0.2, 0.85),
            (-0.7, 0.85, 1.0),
            (0.65, 0.8, 0.95),
            (0.0, -1.0, 0.9),
            (0.1, 1.0, 0.85),
        ]
        for si, (vx, vy, spd) in enumerate(splinters):
            dist = 4.0 + su * 17.0 * spd
            px = ix + vx * dist
            py = iy + vy * dist
            if 3 <= px <= 44 and 3 <= py <= 44:
                ex = px + vx * 3.5
                ey = py + vy * 3.5
                c.draw_line(px, py, ex, ey, 1.1, 1 if si % 2 == 0 else 2)
                c.set_max(int(round(px)), int(round(py)), 4 if f <= 4 else 3)
                c.set_max(int(round(ex)), int(round(ey)), 3)

    if erode > 0:
        c.erode(erode, seed=5201 + f * 41)
    return c


def gen_ab_frost_surge(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: erupting radial ring of 6 jagged glacial crystal spires + expanding 6-point snowflake frost nova ring."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 30
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Expanding 6-point snowflake frost nova ring on ground
    ring_rx = 7.0 + u * 15.5
    ring_ry = 3.5 + u * 7.5
    c.draw_ring_ellipse(cx, cy, min(22.0, ring_rx), min(11.0, ring_ry), 2.2 if f <= 4 else 1.3, 1)
    c.draw_ring_ellipse(cx, cy, max(2.0, min(21.0, ring_rx - 0.6)), max(1.5, min(10.2, ring_ry - 0.4)), 1.2, 2)
    if f <= 5:
        c.draw_ring_ellipse(cx, cy, max(1.5, min(20.0, ring_rx - 1.2)), max(1.0, min(9.5, ring_ry - 0.8)), 0.7, 3)

    # 6-point snowflake spokes radiating along the ground plane
    if f <= 6:
        for k in range(6):
            ang = k * (math.pi / 3.0)
            sx = cx + math.cos(ang) * min(21.0, ring_rx)
            sy = cy + math.sin(ang) * min(10.5, ring_ry)
            c.draw_line(cx, cy, sx, sy, 0.8, 3 if f <= 3 else 2)

    # Erupting radial ring of 6 jagged glacial crystal spires
    spire_grow = math.sin(min(1.0, (f + 0.5) / 5.5) * math.pi * 0.85)
    spires = [
        (-14, 1, 14.0, -0.22),
        (-8, -3, 17.5, -0.10),
        (0, -4, 21.0, 0.0),
        (8, -3, 17.5, 0.10),
        (14, 1, 14.0, 0.22),
        (0, 4, 12.5, 0.04),
    ]
    for si, (ox, oy, max_h, tilt) in enumerate(spires):
        bx = cx + ox * (0.65 + u * 0.42)
        by = cy + oy * (0.65 + u * 0.42)
        h = max(3.0, max_h * (0.35 + spire_grow * 0.75))
        tx = bx + tilt * h * 1.4
        ty = max(3.0, by - h)
        # Faceted spire body (base thick -> sharp needle tip)
        steps = int(h) + 2
        for s in range(steps):
            t = s / float(max(1, steps - 1))
            px = bx + (tx - bx) * t
            py = by + (ty - by) * t
            half_w = (1.0 - t) * (3.0 if si == 2 else 2.4)
            iw = int(round(half_w))
            for dx in range(-iw, iw + 1):
                if dx > 0:
                    lvl = 1
                elif dx == 0:
                    lvl = 3 if t > 0.45 else 2
                else:
                    lvl = 3
                c.set_max(int(round(px)) + dx, int(round(py)), lvl)
        c.set_max(int(round(tx)), int(round(ty)), 4)
        c.set_max(int(round(tx)), int(round(ty)) + 1, 4)

    # Floating frost sparkles
    if 1 <= f <= 6:
        for k in range(5):
            ang = k * 1.25 + f * 0.5
            fx = int(round(cx + math.cos(ang) * (8 + f * 2.1)))
            fy = int(round(cy - 10 - f * 1.8 + math.sin(ang) * 5))
            if 2 <= fx <= 45 and 2 <= fy <= 45:
                c.draw_cross(fx, fy, 1, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=5301 + f * 43)
    return c


def gen_ab_mana_spring(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: bubbling arcane fountain geyser erupting upward from glowing water-rune circle + cascading sapphire mana droplets."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 38
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Glowing elliptical water-rune circle at base
    rx = 12.0 + math.sin(min(1.0, u * 1.4) * math.pi * 0.7) * 6.5
    ry = rx * 0.34
    c.draw_ring_ellipse(cx, base_y, rx, ry, 2.0 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, rx - 0.8), max(1.0, ry - 0.4), 1.0, 2)
    c.draw_ring_ellipse(cx, base_y, max(1.5, rx - 1.5), max(0.8, ry - 0.7), 0.6, 3)
    # 4 arcane rune ticks around the circle
    for k in range(4):
        ang = k * (math.pi / 2.0) + f * 0.35
        rxp = int(round(cx + math.cos(ang) * (rx + 1.5)))
        ryp = int(round(base_y + math.sin(ang) * (ry + 1.0)))
        if 2 <= rxp <= 45 and 2 <= ryp <= 45:
            c.fill_rect(rxp - 1, ryp - 1, 2, 2, 4 if f <= 4 else 3)

    # Central erupting arcane fountain geyser column
    top_y = max(7.0, base_y - (14.0 + math.sin(min(1.0, (f + 0.6) / 4.8) * math.pi * 0.8) * 19.0))
    if f <= 6:
        col_h = base_y - top_y
        steps = max(4, int(col_h))
        for s in range(steps):
            t = s / float(steps - 1)
            py = base_y - t * col_h
            wobble = math.sin(t * 9.0 - f * 2.2) * 1.2
            half_w = (3.8 - t * 1.3) * (1.0 - max(0.0, u - 0.7) * 0.7)
            c.fill_disc(cx + wobble, py, max(1.0, half_w), 1)
            c.fill_disc(cx + wobble, py, max(0.7, half_w * 0.68), 2)
            if f <= 4:
                c.fill_disc(cx + wobble * 0.5, py, max(0.5, half_w * 0.35), 3 if t < 0.7 else 4)

    # Fountain crown plumes arcing left and right from top of geyser
    if f >= 1:
        pu = (f - 1) / 6.0
        for side in (-1, 1):
            for s in range(12):
                t = s / 11.0
                px = cx + side * (2.0 + t * (10.0 + pu * 6.0))
                py = top_y + 1.0 - math.sin(t * math.pi) * 5.0 + t * t * (11.0 + pu * 9.0)
                if 3 <= px <= 44 and 3 <= py <= 43:
                    rad = 1.6 * (1.0 - t * 0.45)
                    c.fill_disc(px, py, rad, 2 if t > 0.5 else 3)
                    if t < 0.35 and f <= 4:
                        c.set_max(int(round(px)), int(round(py)), 4)

        # Cascading sapphire mana droplets & rising bubbles
        for k in range(6):
            side = -1 if k % 2 == 0 else 1
            bx = cx + side * (5.0 + (k % 3) * 4.5 + pu * 3.0)
            by = top_y + 5.0 + ((k * 7 + f * 4) % 24)
            if 3 <= bx <= 44 and 3 <= by <= 42:
                c.fill_disc(bx, by, 1.5 if k < 3 else 1.1, 3 if k % 2 == 0 else 2)
                c.set_max(int(round(bx)), int(round(by - 0.5)), 4)

    if erode > 0:
        c.erode(erode, seed=5401 + f * 47)
    return c


def gen_ab_entangle(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: thorny coiled vines whipping upward from ground and wrapping in a criss-cross helix cage with bright sprout thorns."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 41
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Ground root ring
    c.draw_ring_ellipse(cx, base_y, 11.0 + u * 4.0, 3.6, 1.8 if f <= 5 else 1.0, 1)
    c.draw_ring_ellipse(cx, base_y, 9.5 + u * 3.5, 2.8, 0.9, 2)

    # Two intertwined criss-cross helix vines whipping upward from ground
    max_h = min(34.0, 14.0 + u * 32.0)
    steps = 40
    for strand in (0, 1):
        phase = 0.0 if strand == 0 else math.pi
        for s in range(steps):
            t = s / float(steps - 1)
            vy = base_y - t * max_h
            amp = 10.5 * math.sin(min(1.0, t * 1.15) * math.pi * 0.85) + 2.5
            ang = t * 9.5 + phase - f * 0.35
            vx = cx + math.sin(ang) * amp
            front = math.cos(ang) >= 0.0
            rad = (2.1 - t * 0.7) * (1.05 if front else 0.82)
            c.fill_disc(vx, vy, max(0.8, rad), 1 if not front else 2)
            if front:
                c.fill_disc(vx, vy - 0.5, max(0.6, rad * 0.55), 3 if (s % 4 == 0) else 2)

            # Sharp bright sprout thorns poking outward along the vines
            if s % 7 == 3 and 0.15 < t < 0.92 and f <= 6:
                dir_x = 1 if math.cos(ang) >= 0 else -1
                tx = vx + dir_x * 3.6
                ty = vy - 2.2
                c.draw_line(vx, vy, tx, ty, 0.8, 3)
                c.set_max(int(round(tx)), int(round(ty)), 4)

    # Central horizontal snare band tightening on peak frames F3-F5
    if 2 <= f <= 5:
        c.draw_ring_ellipse(cx, 25, 11.5, 4.0, 1.5, 2)
        c.draw_ring_ellipse(cx, 25, 10.5, 3.2, 0.7, 3)

    if erode > 0:
        c.erode(erode, seed=5501 + f * 53)
    return c


def gen_ab_toxic_pollen(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: bursting purple-lime toxic flower cloud scattering swirling glowing pollen spores & venom droplets across the stage."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 25
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Bursting 5-petal purple toxic flower cloud expanding from center
    petal_dist = 4.5 + u * 10.5
    petal_r = 5.5 + math.sin(min(1.0, u * 1.3) * math.pi * 0.8) * 3.5
    for k in range(5):
        ang = k * (2.0 * math.pi / 5.0) + u * 0.55
        px = cx + math.cos(ang) * petal_dist
        py = cy + math.sin(ang) * petal_dist
        c.fill_disc(px, py, petal_r, 1)
        c.fill_disc(px, py - 0.6, max(1.0, petal_r * 0.68), 2)
        if f <= 4:
            c.fill_disc(px, py - 1.0, max(0.8, petal_r * 0.34), 3)

    # Bright toxic lime pistil core flash on F1-F4
    if f <= 4:
        core_r = 5.0 - f * 0.6
        c.fill_disc(cx, cy, core_r, 3)
        c.fill_disc(cx, cy, max(1.0, core_r * 0.5), 4)
    elif f <= 6:
        # Hollowing spore cloud center
        c.carve_disc(cx, cy, 4.0 + (f - 4) * 2.5)

    # Swirling glowing lime pollen spores & venom droplets scattering outward
    for k in range(10):
        ang = k * 0.628 + u * 1.65
        dist = 7.0 + u * (13.0 + (k % 3) * 3.5)
        sx = cx + math.cos(ang) * dist
        sy = cy + math.sin(ang) * dist
        if 3 <= sx <= 44 and 3 <= sy <= 44:
            if k % 3 == 0:
                c.fill_disc(sx, sy, 1.8, 3)
                c.set_max(int(round(sx)), int(round(sy)), 4)
            else:
                c.fill_rect(int(round(sx)), int(round(sy)), 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=5601 + f * 59)
    return c


def gen_ab_natures_veil(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: swirling tempest vortex of golden-emerald razor leaves spiralling upward in a protective/damaging wind-leaf veil."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 39
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Spiralling emerald wind ribbons ascending in a cone vortex
    for ribbon in (0, 1):
        phase = ribbon * math.pi + f * 0.9
        for s in range(30):
            t = s / 29.0
            vy = base_y - t * 30.0
            rx = 9.0 + t * 8.5
            ang = t * 8.5 + phase
            vx = cx + math.cos(ang) * rx
            front = math.sin(ang) >= -0.15
            if front or f <= 4:
                rad = 1.6 if front else 1.0
                c.fill_disc(vx, vy, rad, 2 if front else 1)
                if front and s % 3 == 0 and f <= 5:
                    c.set_max(int(round(vx)), int(round(vy)), 3)

    # Golden-emerald razor leaves orbiting and ascending around the vortex
    for k in range(9):
        t = ((k / 9.0) + u * 0.55) % 1.0
        ly = base_y - 2.0 - t * 31.0
        rx = 8.5 + t * 9.0
        ang = k * 1.45 + u * 4.5
        lx = cx + math.cos(ang) * rx
        if 4 <= lx <= 43 and 4 <= ly <= 43:
            # Diagonal pointed leaf silhouette (3x2 / 4x2 diamond)
            dx = 2.4 * math.cos(ang + 0.6)
            dy = 1.8 * math.sin(ang + 0.6)
            lvl = 3 if k % 2 == 0 else 2
            c.draw_line(lx - dx, ly - dy, lx + dx, ly + dy, 1.3, 1)
            c.draw_line(lx - dx * 0.7, ly - dy * 0.7, lx + dx * 0.7, ly + dy * 0.7, 0.8, lvl)
            if k % 2 == 0 and f <= 5:
                c.set_max(int(round(lx)), int(round(ly)), 4)

    # Protective ground wind ring
    c.draw_ring_ellipse(cx, base_y, 13.0 + u * 4.0, 4.0, 1.6 if f <= 5 else 1.0, 2)
    if f <= 4:
        c.draw_ring_ellipse(cx, base_y, 11.5 + u * 3.0, 3.2, 0.7, 3)

    if erode > 0:
        c.erode(erode, seed=5701 + f * 61)
    return c


def gen_ab_life_drain(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: twin crimson-to-emerald soul-siphon energy tendrils draining out of a pulsing heart-core vortex with floating life orbs."""
    c = PixelCanvas(48, 48)
    cy = 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Pulsing crimson heart-core vortex on target side (x=33)
    hx = 33
    pulse = 1.0 + 0.25 * math.sin(u * math.pi * 2.5)
    core_r = 6.5 * pulse * (1.0 - max(0.0, u - 0.65) * 0.85)
    if core_r > 1.0:
        c.fill_disc(hx, cy, core_r + 2.2, 1)
        c.fill_disc(hx, cy, core_r, 2)
        c.draw_ring_ellipse(hx, cy, core_r + 3.5, core_r + 2.0, 1.2, 1)
        if f <= 4:
            c.fill_disc(hx, cy, max(1.0, core_r * 0.45), 4)

    # Twin crimson-to-emerald soul-siphon energy tendrils streaming right -> left (x=33 -> x=5)
    steps = 32
    for strand in (-1, 1):
        for s in range(steps):
            t = s / float(steps - 1)
            if t > min(1.0, (f + 1.5) / 3.5):
                continue
            sx = hx - t * 28.0
            amp = 7.5 * math.sin(t * math.pi)
            wave = math.sin(t * 7.5 - f * 1.4) * 2.2
            sy = cy + strand * amp + wave
            # Crimson near target (t < 0.45), shifting to vibrant emerald siphon (level 3) as it drains
            rad = 1.9 - t * 0.5
            c.fill_disc(sx, sy, rad, 1 if t < 0.45 else 2)
            c.fill_disc(sx, sy, max(0.7, rad * 0.62), 2 if t < 0.4 else 3)
            if t > 0.55 and s % 4 == 0 and f <= 5:
                c.set_max(int(round(sx)), int(round(sy)), 4)

    # Floating emerald life orbs travelling along the siphon stream
    for k in range(5):
        ot = ((k * 0.22) + u * 0.85) % 1.0
        ox = hx - ot * 27.0
        oy = cy + math.sin(ot * 6.0 + k * 1.7) * 7.5
        if 3 <= ox <= 44 and 3 <= oy <= 44:
            c.fill_disc(ox, oy, 2.2 if k % 2 == 0 else 1.7, 3)
            c.set_max(int(round(ox)), int(round(oy)), 4)

    if erode > 0:
        c.erode(erode, seed=5801 + f * 67)
    return c


def gen_ab_fireball(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: roaring round magma-core fireball streaking with comet tail -> compact fiery detonation & ember sparks."""
    c = PixelCanvas(48, 48)
    cy = 24
    erode = _tail_erode(f)

    # Phase 1 (F1-F3): Roaring magma-core fireball streaking left -> right with blazing comet tail
    if f <= 2:
        prog = (f + 0.5) / 2.5
        fx = 14.0 + prog * 17.0
        # Blazing comet tail behind fireball
        for s in range(14):
            t = s / 13.0
            tx = fx - t * 18.0
            ty = cy + math.sin(t * 9.0 + f * 2.0) * 1.8
            r = (5.8 - t * 4.4)
            if tx >= 3 and r > 0.6:
                c.fill_disc(tx, ty, r, 1)
                c.fill_disc(tx + 0.5, ty, max(0.7, r * 0.68), 2)
                if t < 0.45:
                    c.fill_disc(tx + 0.8, ty, max(0.6, r * 0.42), 3)
        # Round magma core head
        c.fill_disc(fx, cy, 7.2, 1)
        c.fill_disc(fx, cy, 5.6, 2)
        c.fill_disc(fx + 0.5, cy, 3.8, 3)
        c.fill_disc(fx + 0.8, cy, 2.0, 4)

    # Phase 2 (F3-F8): Compact fiery detonation & ember sparks at impact
    if f >= 2:
        du = (f - 2) / 5.0
        ix = 30
        blast_r = 7.0 + math.sin(min(1.0, du * 1.25) * math.pi * 0.78) * 9.0
        c.fill_disc(ix, cy, blast_r, 1)
        c.fill_disc(ix, cy, max(1.0, blast_r * 0.78), 2)
        if f <= 5:
            c.fill_disc(ix, cy, max(1.0, blast_r * 0.52), 3)
        if f <= 4:
            c.fill_disc(ix, cy, max(1.0, blast_r * 0.28), 4)
        # Jagged flame tongues around detonation perimeter
        for k in range(8):
            ang = k * (math.pi / 4.0) + du * 0.5
            r_out = blast_r + 3.5 + (k % 2) * 2.0
            c.draw_line(
                ix + math.cos(ang) * (blast_r * 0.55),
                cy + math.sin(ang) * (blast_r * 0.55),
                ix + math.cos(ang) * r_out,
                cy + math.sin(ang) * r_out,
                1.5 if f <= 4 else 0.9,
                2 if k % 2 == 0 else 3,
            )
        # Carve hollow smoke core on late frames
        if f >= 5:
            c.carve_disc(ix, cy, 4.0 + (f - 5) * 2.8)

        # Flying ember sparks
        for k in range(7):
            ang = k * 0.9 + 0.3
            ed = blast_r + 2.0 + du * (7.0 + (k % 3) * 2.5)
            ex = int(round(ix + math.cos(ang) * ed))
            ey = int(round(cy + math.sin(ang) * ed - du * 4.0))
            if 2 <= ex <= 45 and 2 <= ey <= 45:
                c.fill_rect(ex, ey, 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=5901 + f * 71)
    return c


def gen_ab_flame_blast(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: intense expanding radial supernova shockwave ring of flame spikes erupting outward from center."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Expanding supernova shockwave ring
    ring_r = 6.0 + u * 15.5
    thick = 4.2 if f <= 3 else (3.0 if f <= 5 else 2.0)
    c.draw_ring_ellipse(cx, cy, min(21.5, ring_r), min(21.5, ring_r), thick, 1)
    c.draw_ring_ellipse(cx, cy, max(2.0, min(20.5, ring_r - 0.8)), max(2.0, min(20.5, ring_r - 0.8)), max(1.0, thick * 0.65), 2)
    if f <= 5:
        c.draw_ring_ellipse(cx, cy, max(1.5, min(19.8, ring_r - 1.4)), max(1.5, min(19.8, ring_r - 1.4)), max(0.7, thick * 0.35), 3)

    # 12 radial jagged flame spikes erupting outward from the ring
    for k in range(12):
        ang = k * (math.pi / 6.0) + (0.12 if k % 2 else 0.0)
        in_r = max(2.0, ring_r - 3.5)
        out_r = min(22.5, ring_r + (5.5 if k % 2 == 0 else 3.2))
        x0 = cx + math.cos(ang) * in_r
        y0 = cy + math.sin(ang) * in_r
        x1 = cx + math.cos(ang) * out_r
        y1 = cy + math.sin(ang) * out_r
        c.draw_line(x0, y0, x1, y1, 1.8 if k % 2 == 0 else 1.2, 1)
        c.draw_line(x0, y0, x1, y1, 1.0 if k % 2 == 0 else 0.7, 2)
        if f <= 5:
            c.draw_line(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5, 0.7, 3)
            c.set_max(int(round(x1)), int(round(y1)), 4 if k % 2 == 0 else 3)

    # Blazing white-gold supernova center core on F1-F3
    if f <= 3:
        cr = 6.5 - f * 1.4
        c.fill_disc(cx, cy, cr, 3)
        c.fill_disc(cx, cy, max(1.2, cr * 0.55), 4)
        c.draw_cross(cx, cy, int(cr + 4), 4)

    if erode > 0:
        c.erode(erode, seed=6001 + f * 73)
    return c


def gen_ab_firestorm(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: 3 falling diagonal mini-meteors igniting roaring ground fire pillars across AoE."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)

    # 3 staggered diagonal mini-meteors streaking down-right & igniting ground pillars
    meteors = [
        (11, 38, 0),
        (24, 40, 1),
        (37, 37, 2),
    ]
    for mi, (gx, gy, delay) in enumerate(meteors):
        lf = f - delay
        if lf < 0:
            continue
        # Falling diagonal meteor streak (local frames 0..2)
        if lf <= 2:
            prog = (lf + 0.4) / 2.2
            mx = gx - (1.0 - prog) * 14.0
            my = max(4.0, gy - (1.0 - prog) * 32.0)
            tx = max(2.0, mx - 7.0)
            ty = max(2.0, my - 12.0)
            c.draw_line(tx, ty, mx, my, 2.2, 1)
            c.draw_line(tx + 1.5, ty + 2.5, mx, my, 1.3, 2)
            c.fill_disc(mx, my, 2.8, 3)
            c.fill_disc(mx, my, 1.4, 4)

        # Ignited roaring ground fire pillar & swirling flame licks (local frames >= 1)
        if lf >= 1:
            pu = min(1.0, (lf - 1) / 4.5)
            h = 12.0 + math.sin(min(1.0, pu * 1.4) * math.pi * 0.78) * 17.0
            steps = max(5, int(h))
            for s in range(steps):
                t = s / float(steps - 1)
                py = gy - t * h
                sway = math.sin(t * 7.0 - f * 2.2 + mi * 2.0) * 2.2
                rad = (4.2 - t * 2.8) * (1.0 - max(0.0, pu - 0.65) * 0.7)
                if rad > 0.6:
                    c.fill_disc(gx + sway, py, rad, 1)
                    c.fill_disc(gx + sway, py, max(0.6, rad * 0.65), 2)
                    if t < 0.7 and lf <= 4:
                        c.fill_disc(gx + sway * 0.6, py, max(0.5, rad * 0.35), 3 if t > 0.25 else 4)
            # Ground scorch flare ring
            c.draw_ring_ellipse(gx, gy, 5.5 + pu * 3.0, 2.2, 1.2, 2 if lf <= 4 else 1)

    # Rising hellfire ember sparks across AoE
    if f >= 2:
        for k in range(6):
            ex = 6 + ((k * 7 + f * 3) % 36)
            ey = max(4, 36 - f * 4 - (k % 3) * 5)
            c.fill_rect(ex, ey, 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=6101 + f * 79)
    return c


def gen_ab_smoke_burst(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: billowing stylized hard-edge pixel smoke puffs bursting outward with glowing orange-gold cinder sparks flashing inside."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 25
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Billowing hard-edge charcoal/slate smoke cloud puffs bursting outward
    puffs = [
        (0, 0, 7.5),
        (-9, 2, 6.2),
        (9, 2, 6.2),
        (-6, -6, 5.8),
        (6, -6, 5.8),
        (0, -9, 5.2),
        (-5, 7, 5.0),
        (5, 7, 5.0),
    ]
    spread = 0.45 + u * 0.95
    for pi, (ox, oy, base_r) in enumerate(puffs):
        px = cx + ox * spread
        py = cy + oy * spread - u * 2.5
        r = base_r * (0.72 + 0.42 * math.sin(min(1.0, u * 1.2) * math.pi * 0.85))
        c.fill_disc(px, py, r, 1)
        # Upper-left stylized pixel highlight rim on each smoke puff
        c.fill_disc(px - 0.8, py - 1.2, max(1.0, r * 0.65), 2)

    # Carve dramatic hollow smoke pockets on tail frames F5-F8
    if f >= 4:
        c.carve_disc(cx, cy, 3.5 + (f - 4) * 2.6)
        c.carve_disc(cx - 5, cy + 2, 2.0 + (f - 4) * 1.5)
        c.carve_disc(cx + 5, cy - 2, 2.0 + (f - 4) * 1.5)

    # Ignition cinder flash cross in center on F1-F3 (orange-gold levels 3 & 4)
    if f <= 3:
        arm = 6 + f * 2
        c.draw_cross(cx, cy, arm, 3)
        c.fill_disc(cx, cy, 3.2 - f * 0.5, 4)

    # Glowing orange-gold cinder sparks flashing inside & shooting out of the smoke
    for k in range(10):
        ang = k * 0.628 + 0.25 + u * 0.45
        dist = 4.5 + u * (13.5 + (k % 3) * 3.0)
        sx = int(round(cx + math.cos(ang) * dist))
        sy = int(round(cy + math.sin(ang) * dist - u * 3.0))
        if 3 <= sx <= 44 and 3 <= sy <= 44:
            if k % 2 == 0:
                c.draw_cross(sx, sy, 1, 3)
                c.set_max(sx, sy, 4)
            else:
                c.fill_rect(sx, sy, 2, 2, 3 if f >= 5 else 4)

    if erode > 0:
        c.erode(erode, seed=6201 + f * 83)
    return c


def gen_ab_minor_heal(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: gentle rising emerald sparkles + single crisp glowing pixel '+' heal cross rising cleanly."""
    c = PixelCanvas(48, 48)
    cx = 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Soft ground mint-emerald aura ring
    ring_rx = 8.0 + u * 6.0
    c.draw_ring_ellipse(cx, 38, ring_rx, 3.2, 1.5 if f <= 5 else 0.9, 1)
    c.draw_ring_ellipse(cx, 38, max(2.0, ring_rx - 0.8), 2.4, 0.8, 2)

    # Single crisp glowing pixel '+' heal cross rising cleanly from y=32 -> y=12
    cross_y = int(round(32 - u * 19.0))
    arm = 5 if 1 <= f <= 5 else 4
    _draw_pixel_plus(c, cx, cross_y, arm, 3, 2, 4)
    # Soft mint-gold halo corners around the '+'
    if f <= 5:
        c.set_max(cx - arm - 1, cross_y, 3)
        c.set_max(cx + arm + 1, cross_y, 3)
        c.set_max(cx, cross_y - arm - 1, 3)
        c.set_max(cx, cross_y + arm + 1, 3)

    # Gentle rising emerald & gold sparkles
    sparkles = [
        (-10, 34, 15.0),
        (10, 35, 16.0),
        (-6, 28, 18.0),
        (7, 29, 17.0),
        (-12, 24, 13.0),
        (12, 25, 14.0),
    ]
    for si, (ox, sy0, rise) in enumerate(sparkles):
        sx = int(round(cx + ox + math.sin(u * 5.0 + si) * 1.5))
        sy = int(round(sy0 - u * rise))
        if 3 <= sx <= 44 and 3 <= sy <= 44:
            if si % 2 == 0:
                c.draw_cross(sx, sy, 1, 3)
                c.set_max(sx, sy, 4)
            else:
                c.fill_rect(sx, sy, 2, 2, 2 if f >= 5 else 3)

    if erode > 0:
        c.erode(erode, seed=6301 + f * 89)
    return c


def gen_ab_heal(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: radiant vertical golden-emerald light pillar + 3 rising pixel '+' crosses + ground halo ring."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 39
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Ground halo ring
    rx = 11.0 + math.sin(min(1.0, u * 1.4) * math.pi * 0.75) * 6.5
    c.draw_ring_ellipse(cx, base_y, rx, 4.2, 2.0 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, rx - 0.8), 3.2, 1.1, 2)
    if f <= 5:
        c.draw_ring_ellipse(cx, base_y, max(1.5, rx - 1.5), 2.4, 0.6, 3)

    # Radiant vertical golden-emerald light pillar
    pillar_w = int(round((7.5 if f <= 4 else 5.0) * (1.0 - max(0.0, u - 0.65) * 0.7)))
    top_y = max(4, int(round(base_y - (18.0 + min(1.0, (f + 0.8) / 3.0) * 16.0))))
    if pillar_w >= 2:
        c.fill_rect(cx - pillar_w, top_y, pillar_w * 2 + 1, base_y - top_y, 1)
        inner_w = max(1, pillar_w - 2)
        c.fill_rect(cx - inner_w, top_y + 1, inner_w * 2 + 1, base_y - top_y - 1, 2)
        if f <= 5:
            core_w = max(1, inner_w - 2)
            c.fill_rect(cx - core_w, top_y + 2, core_w * 2 + 1, base_y - top_y - 2, 3)
        if f <= 3:
            c.fill_rect(cx, top_y + 3, 1, base_y - top_y - 4, 4)

    # 3 staggered rising pixel '+' crosses (left, center, right)
    crosses = [
        (cx, 32 - int(round(u * 20.0)), 4),
        (cx - 11, 35 - int(round(u * 17.0)), 3),
        (cx + 11, 33 - int(round(u * 18.0)), 3),
    ]
    for px, py, arm in crosses:
        if 5 <= py <= 42:
            _draw_pixel_plus(c, px, py, arm, 3 if arm >= 4 else 2, 3, 4)

    if erode > 0:
        c.erode(erode, seed=6401 + f * 97)
    return c


def gen_ab_quick_aid(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: fast zipping healing pulse ring + heart-and-cross instant rescue flash burst."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Fast zipping concentric teal-white healing pulse ring
    ring_r = 6.0 + u * 16.0
    c.draw_ring_ellipse(cx, cy, min(21.5, ring_r), min(21.5, ring_r), 2.4 if f <= 3 else 1.4, 1)
    c.draw_ring_ellipse(cx, cy, max(2.0, min(20.6, ring_r - 0.7)), max(2.0, min(20.6, ring_r - 0.7)), 1.3, 2)
    if f <= 4:
        c.draw_ring_ellipse(cx, cy, max(1.5, min(19.8, ring_r - 1.3)), max(1.5, min(19.8, ring_r - 1.3)), 0.7, 4)

    # Instant rescue flash star rays on F1-F3
    if f <= 2:
        ray = 11 + f * 4
        c.draw_cross(cx, cy, min(20, ray), 3)
        c.draw_cross(cx, cy, min(14, ray - 4), 4)

    # Crisp pixel heart (left-of-center) + bold '+' rescue cross (right-of-center)
    hy = cy - int(round(u * 4.0))
    hx = cx - 4
    # Pixel heart silhouette (symmetric 9x8 shape)
    heart_rows = [
        (-3, -2, 1, 2),
        (-4, -1, 0, 3),
        (-4, 3, -4, 3),
        (-3, 2, -3, 2),
        (-2, 1, -2, 1),
        (-1, 0, -1, 0),
    ]
    for ri, (a0, a1, b0, b1) in enumerate(heart_rows):
        yy = hy - 3 + ri
        for xx in range(a0, a1 + 1):
            c.set_max(hx + xx, yy, 2 if ri >= 4 else 3)
        for xx in range(b0, b1 + 1):
            c.set_max(hx + xx, yy, 2 if ri >= 4 else 3)
    # Specular heart glint
    c.set_max(hx - 2, hy - 2, 4)
    c.set_max(hx - 1, hy - 2, 4)

    # Crisp instant-rescue '+' badge paired with the heart
    _draw_pixel_plus(c, cx + 7, hy - 1, 4 if f <= 5 else 3, 2, 3, 4)

    # Zipping rescue sparkles
    for k in range(4):
        ang = k * (math.pi / 2.0) + 0.785
        d = 9.0 + u * 11.0
        sx = int(round(cx + math.cos(ang) * d))
        sy = int(round(cy + math.sin(ang) * d))
        if 3 <= sx <= 44 and 3 <= sy <= 44:
            c.draw_cross(sx, sy, 1, 4 if f <= 4 else 3)

    if erode > 0:
        c.erode(erode, seed=6501 + f * 101)
    return c


def gen_ab_rejuvenate(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide blossoming lotus-ring floor aura with ascending golden-green light beams & swirling healing '+' motes."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide blossoming floor aura ring
    rx = 12.0 + math.sin(min(1.0, u * 1.35) * math.pi * 0.75) * 9.0
    ry = rx * 0.36
    c.draw_ring_ellipse(cx, base_y, min(21.5, rx), min(8.5, ry), 2.0 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.5, rx - 0.8)), max(1.0, min(7.8, ry - 0.4)), 1.0, 2)

    # 6 blossoming lotus petals opening around the floor ring
    petal_open = 0.6 + math.sin(min(1.0, u * 1.3) * math.pi * 0.8) * 0.55
    for k in range(6):
        ang = k * (math.pi / 3.0) + 0.25
        px = cx + math.cos(ang) * (rx * 0.82)
        py = base_y + math.sin(ang) * (ry * 0.82)
        tip_x = cx + math.cos(ang) * (rx * (0.95 + 0.22 * petal_open))
        tip_y = py - (4.5 + 3.5 * petal_open)
        c.draw_line(px, py, tip_x, tip_y, 2.0, 1)
        c.draw_line(px, py, tip_x, tip_y, 1.2, 2)
        if f <= 5:
            c.draw_line(px, py - 0.5, tip_x, tip_y, 0.6, 3)
            c.set_max(int(round(tip_x)), int(round(tip_y)), 4)

    # Ascending golden-green light beams rising around the perimeter
    if f <= 6:
        beam_h = 12.0 + min(1.0, (f + 0.6) / 3.5) * 18.0
        for bx_off, lvl_core in ((-12, 3), (-5, 4), (5, 4), (12, 3)):
            bx = cx + bx_off
            by0 = base_y - 2
            by1 = max(5, int(round(by0 - beam_h + abs(bx_off) * 0.35)))
            c.fill_rect(bx - 1, by1, 3, by0 - by1, 2)
            if f <= 4:
                c.fill_rect(bx, by1 + 1, 1, by0 - by1 - 2, lvl_core)

    # Swirling healing '+' motes drifting upward
    motes = [
        (-13, 30, 18.0),
        (0, 28, 21.0),
        (13, 31, 18.0),
        (-7, 22, 16.0),
        (7, 23, 16.0),
    ]
    for mi, (ox, my0, rise) in enumerate(motes):
        mx = int(round(cx + ox + math.sin(u * 4.5 + mi * 1.3) * 2.2))
        my = int(round(my0 - u * rise))
        if 4 <= mx <= 43 and 4 <= my <= 43:
            if mi < 3:
                _draw_pixel_plus(c, mx, my, 2, 1, 3, 4)
            else:
                c.draw_cross(mx, my, 1, 4 if f <= 5 else 3)

    if erode > 0:
        c.erode(erode, seed=6601 + f * 103)
    return c


# ==============================================================================
# Batch 4 (v0.15.0): All 22 Remaining Buffs, Group Auras & Special Abilities (48x48, 8 frames)
# ==============================================================================


def _draw_chevron_up(c: PixelCanvas, cx: int, cy: int, half_w: int, val: int, core_val: int = 0) -> None:
    """Draws a crisp upward pixel chevron (^) for haste/speed buffs."""
    for dx in range(-half_w, half_w + 1):
        py = cy + abs(dx)
        c.set_max(cx + dx, py, val)
        c.set_max(cx + dx, py + 1, val)
        if core_val > 0 and abs(dx) <= max(1, half_w - 1):
            c.set_max(cx + dx, py, core_val)


def _draw_four_star(c: PixelCanvas, cx: int, cy: int, arm: int, outer_val: int, core_val: int) -> None:
    """Draws a crisp 4-point diamond glint star."""
    c.draw_cross(cx, cy, arm, outer_val)
    if arm >= 2:
        c.draw_cross(cx, cy, arm - 1, core_val)
        for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            c.set_max(cx + dx, cy + dy, outer_val)
    c.set_max(cx, cy, 4)


def gen_ab_taunt(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: expanding crimson shout shockwave rings + bold pixel '!' aggro mark pulsing above."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 34
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Expanding crimson shout shockwave rings around caster base
    r1 = 7.0 + u * 14.5
    c.draw_ring_ellipse(cx, base_y, min(21.5, r1), min(8.0, r1 * 0.36), 2.2 if f <= 5 else 1.3, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.5, r1 - 0.8)), max(1.0, min(7.4, r1 * 0.36 - 0.4)), 1.0, 2)
    if f >= 1:
        r2 = 4.5 + max(0.0, u - 0.14) * 14.0
        c.draw_ring_ellipse(cx, base_y - 1, min(19.0, r2), min(7.0, r2 * 0.36), 1.4, 2)
        if f <= 4:
            c.draw_ring_ellipse(cx, base_y - 1, max(1.5, min(18.0, r2 - 0.6)), max(1.0, min(6.4, r2 * 0.36 - 0.3)), 0.8, 3)

    # Bold pixel '!' aggro mark pulsing above
    pulse = 1 if (1 <= f <= 4) else 0
    bang_y = 7 + (0 if f in (2, 3) else 1)
    w_stem = 4 + pulse * 2
    c.fill_rect(cx - w_stem // 2, bang_y, w_stem, 11, 2)
    c.fill_rect(cx - (w_stem // 2 - 1), bang_y + 1, max(2, w_stem - 2), 9, 3)
    if f <= 5:
        c.fill_rect(cx - 1, bang_y + 2, 2, 7, 4)
    # Exclamation dot
    dot_y = bang_y + 13
    c.fill_rect(cx - 2, dot_y, 4, 4, 2)
    c.fill_rect(cx - 1, dot_y + 1, 2, 2, 4 if f <= 5 else 3)

    # Aggressive shout ticks flanking the '!'
    if 1 <= f <= 6:
        sp = 7 + f * 1.6
        for sx in (-1, 1):
            c.draw_line(cx + sx * sp, bang_y + 3, cx + sx * (sp + 4), bang_y + 1, 0.9, 3)
            c.draw_line(cx + sx * sp, bang_y + 9, cx + sx * (sp + 4), bang_y + 10, 0.9, 2)

    if erode > 0:
        c.erode(erode, seed=7101 + f * 41)
    return c


def gen_ab_provoke(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide dual megaphone-like roar wave rings radiating outward + crossed battle sparks."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 25
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide floor shock ring
    rx = 10.0 + u * 11.5
    c.draw_ring_ellipse(cx, 37, min(21.5, rx), min(7.5, rx * 0.34), 2.0 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, 37, max(2.0, min(20.5, rx - 0.8)), max(1.0, min(6.9, rx * 0.34 - 0.4)), 1.0, 2)

    # Dual megaphone-like roar wave arcs radiating left & right
    for wave_i, lag in enumerate((0.0, 0.22)):
        wu = max(0.0, min(1.0, (u - lag) / max(0.1, 1.0 - lag)))
        if wu <= 0.0 and wave_i > 0:
            continue
        dist = 5.0 + wu * 15.0
        arc_h = 6.0 + wu * 9.0
        for side in (-1, 1):
            for s in range(13):
                st = (s / 12.0) * 2.0 - 1.0  # -1..1
                ax = cx + side * (dist - st * st * 3.5)
                ay = cy + st * arc_h
                if 3 <= ax <= 44 and 3 <= ay <= 44:
                    c.fill_disc(ax, ay, 1.6 if wave_i == 0 else 1.1, 2 if wave_i == 0 else 1)
                    if abs(st) < 0.65 and f <= 5:
                        c.set_max(int(round(ax)), int(round(ay)), 3 if wave_i == 0 else 2)

    # Crossed golden battle sparks at upper center
    if f <= 6:
        arm = 6.0 + min(1.0, u * 1.6) * 5.0
        c.draw_line(cx - arm, cy - 8 - arm * 0.5, cx + arm, cy - 8 + arm * 0.5, 1.3, 2)
        c.draw_line(cx + arm, cy - 8 - arm * 0.5, cx - arm, cy - 8 + arm * 0.5, 1.3, 2)
        c.draw_line(cx - arm * 0.75, cy - 8 - arm * 0.38, cx + arm * 0.75, cy - 8 + arm * 0.38, 0.6, 3)
        c.draw_line(cx + arm * 0.75, cy - 8 - arm * 0.38, cx - arm * 0.75, cy - 8 + arm * 0.38, 0.6, 3)
        c.fill_disc(cx, cy - 8, 2.2 if f <= 4 else 1.3, 4)

    if erode > 0:
        c.erode(erode, seed=7201 + f * 43)
    return c


def gen_ab_toughness(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: rising hexagonal/diamond armor-plate barrier walls enclosing the caster."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 38
    erode = _tail_erode(f)
    u = f / float(n - 1)
    rise = min(1.0, u * 1.65 + 0.18)

    # Ground anchor ring
    c.draw_ring_ellipse(cx, base_y, 17.5, 5.5, 1.8 if f <= 5 else 1.0, 1)
    c.draw_ring_ellipse(cx, base_y, 16.5, 4.9, 0.8, 2)

    # 3 rising hexagonal/diamond armor plates (left, center, right)
    plates = [
        (cx - 12, base_y - 4 - int(rise * 12), 5, 8, 1, 2),
        (cx + 12, base_y - 4 - int(rise * 12), 5, 8, 1, 2),
        (cx, base_y - 6 - int(rise * 15), 7, 10, 2, 3),
    ]
    for px, py, hw, hh, fill_lvl, rim_lvl in plates:
        for dy in range(-hh, hh + 1):
            t = abs(dy) / float(hh)
            span = int(round(hw * (1.0 - max(0.0, t - 0.45) / 0.55)))
            for dx in range(-span, span + 1):
                xx, yy = px + dx, py + dy
                if 3 <= xx <= 44 and 3 <= yy <= 44:
                    is_edge = abs(dx) >= max(0, span - 1) or abs(dy) >= hh - 1
                    c.set_max(xx, yy, rim_lvl if is_edge else fill_lvl)
        # Metallic diagonal specular sheen
        if f <= 5:
            c.draw_line(px - hw // 2, py - hh // 3, px + hw // 2, py + hh // 4, 0.7, 4 if px == cx else 3)

    # Golden crest glint above center shield
    if 1 <= f <= 5:
        _draw_four_star(c, cx, max(5, int(base_y - 18 - rise * 13)), 3 if f <= 3 else 2, 3, 4)

    if erode > 0:
        c.erode(erode, seed=7301 + f * 47)
    return c


def gen_ab_elusiveness(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: twin sweeping wind-ribbon afterimage rings + rising nimble breeze feathers."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 26
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Twin sweeping wind-ribbon elliptical arcs swirling upward
    for band_i, (y_off, phase) in enumerate(((7, 0.0), (-5, 1.9))):
        by = cy + y_off - u * 5.0
        for s in range(28):
            st = s / 27.0
            ang = phase + u * 3.4 + st * math.pi * 1.45
            rx = 16.5 - band_i * 2.0
            ry = 6.5 - band_i * 0.8
            px = cx + math.cos(ang) * rx
            py = by + math.sin(ang) * ry - st * 4.0
            if 3 <= px <= 44 and 3 <= py <= 44:
                rad = 1.8 if 0.25 <= st <= 0.78 else 1.1
                c.fill_disc(px, py, rad, 1 if st < 0.25 else 2)
                if 0.35 <= st <= 0.85:
                    c.set_max(int(round(px)), int(round(py)), 3 if st < 0.65 else 4)

    # 4 rising nimble breeze feathers (sleek curved pixel quills)
    feathers = [(-11, 34, 0.2), (10, 32, -0.3), (-5, 24, 0.4), (7, 22, -0.2)]
    for fi, (ox, fy0, tilt) in enumerate(feathers):
        fx = cx + ox + math.sin(u * 4.0 + fi * 1.5) * 3.0
        fy = fy0 - u * 16.0
        if 5 <= fx <= 42 and 5 <= fy <= 42:
            c.draw_line(fx - 2.5, fy + 2.0, fx + 2.5, fy - 2.0 + tilt * 3.0, 1.2, 2)
            c.draw_line(fx - 1.5, fy + 1.0, fx + 2.0, fy - 1.5 + tilt * 2.0, 0.6, 3)
            if f <= 5:
                c.set_max(int(round(fx + 2.0)), int(round(fy - 1.5)), 4)

    if erode > 0:
        c.erode(erode, seed=7401 + f * 53)
    return c


def gen_ab_precision(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: golden crosshair focus reticle snapping inward onto a gleaming 4-point star glint."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Reticle snaps tightly inward during F0-F3, locks at peak F3-F5
    snap = max(0.0, 1.0 - min(1.0, u * 1.9))
    rad = 9.0 + snap * 10.0

    # Outer focus ring
    c.draw_ring_ellipse(cx, cy, rad, rad, 1.5 if f <= 5 else 1.0, 1)
    c.draw_ring_ellipse(cx, cy, max(2.0, rad - 0.6), max(2.0, rad - 0.6), 0.8, 2)

    # 4 cardinal crosshair ticks snapping inward
    ir = int(round(rad))
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        x0, y0 = cx + dx * (ir + 4), cy + dy * (ir + 4)
        x1, y1 = cx + dx * max(4, ir - 4), cy + dy * max(4, ir - 4)
        c.draw_line(x0, y0, x1, y1, 1.1, 2)
        c.draw_line(x0, y0, x1, y1, 0.5, 3)

    # 4 diagonal corner brackets
    b = int(round(rad * 0.78))
    for sx in (-1, 1):
        for sy in (-1, 1):
            bx, by = cx + sx * b, cy + sy * b
            if 4 <= bx <= 43 and 4 <= by <= 43:
                c.draw_line(bx, by, bx - sx * 3, by, 0.7, 3)
                c.draw_line(bx, by, bx, by - sy * 3, 0.7, 3)

    # Gleaming 4-point star glint at center (flashes brightest on lock F2-F5)
    star_arm = 3 if f < 2 else (7 if f <= 4 else 4)
    _draw_four_star(c, cx, cy, star_arm, 2, 3)
    if 2 <= f <= 5:
        c.fill_disc(cx, cy, 2.2, 4)

    if erode > 0:
        c.erode(erode, seed=7501 + f * 59)
    return c


def gen_ab_berserk(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: erupting fiery crimson rage aura pillar rising vertically with fierce ember sparks."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 41
    erode = _tail_erode(f)
    u = f / float(n - 1)
    h = 18.0 + min(1.0, u * 1.6) * 18.0

    # Scorched crimson base ring
    c.draw_ring_ellipse(cx, base_y - 2, 16.5, 4.8, 2.2, 1)
    c.draw_ring_ellipse(cx, base_y - 2, 15.0, 4.0, 1.0, 2)

    # Erupting jagged crimson rage pillar
    for dy in range(int(h)):
        frac = dy / max(1.0, h)
        py = base_y - 2 - dy
        if py < 4:
            break
        wobble = math.sin(frac * 9.0 - u * 10.0) * 2.2
        half_w = (12.0 * (1.0 - frac * 0.62)) + math.sin(frac * 15.0 + f * 1.4) * 1.8
        for ix in range(int(cx + wobble - half_w), int(cx + wobble + half_w) + 1):
            if 3 <= ix <= 44:
                edge_f = abs(ix - (cx + wobble)) / max(1.0, half_w)
                lvl = 1 if edge_f > 0.72 else (2 if edge_f > 0.40 else (3 if edge_f > 0.16 else 4))
                c.set_max(ix, py, lvl)

    # Fierce rising ember sparks
    for k in range(7):
        ex = int(round(cx + math.sin(k * 2.1 + f * 0.9) * (9.0 + (k % 3) * 3.5)))
        ey = int(round(base_y - 6 - ((u * 28.0 + k * 5.0) % 32.0)))
        if 4 <= ex <= 43 and 4 <= ey <= 42:
            c.fill_rect(ex, ey, 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=7601 + f * 61)
    return c


def gen_ab_frenzy(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: twin fast lightning-ring speed loops + upward double chevron (>>) haste arrows."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 28
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Twin tilted fast lightning-ring speed loops
    for loop_i, tilt in enumerate((0.28, -0.28)):
        for s in range(28):
            st = s / 27.0
            ang = u * 4.5 + st * math.pi * 1.65 + loop_i * 1.4
            lx = math.cos(ang) * 17.0
            ly = math.sin(ang) * 7.0
            # Rotate by tilt + add crisp lightning jitter
            rx = cx + lx * math.cos(tilt) - ly * math.sin(tilt)
            ry = cy + lx * math.sin(tilt) + ly * math.cos(tilt) + (1.2 if s % 4 == 0 else -0.6)
            if 3 <= rx <= 44 and 3 <= ry <= 44:
                c.fill_disc(rx, ry, 1.3, 1 if st < 0.3 else 2)
                if st > 0.45:
                    c.set_max(int(round(rx)), int(round(ry)), 3 if st < 0.8 else 4)

    # Upward double chevron haste arrows surging up center
    shift = int(round(u * 10.0))
    for offset in (0, 7):
        ay = 18 + offset - shift
        if 5 <= ay <= 36:
            _draw_chevron_up(c, cx, ay, 6, 2, 3)
            if f <= 5:
                _draw_chevron_up(c, cx, ay, 3, 4)

    if erode > 0:
        c.erode(erode, seed=7701 + f * 67)
    return c


def gen_ab_elemental_affinity(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: 3 orbiting elemental orbs (water/nature/fire) tracing intersecting arcane rings."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Palette levels: 1=Water(#2563eb), 2=Nature(#22c55e), 3=Fire(#f97316), 4=White core
    # Draw 3 intersecting tilted arcane rings, each in its own elemental color
    tilts = (0.0, math.pi / 3.0, -math.pi / 3.0)
    orb_levels = (1, 2, 3)
    for ti, (tilt, lvl) in enumerate(zip(tilts, orb_levels)):
        ct, st_t = math.cos(tilt), math.sin(tilt)
        for s in range(36):
            ang = (s / 36.0) * math.tau
            lx = math.cos(ang) * 16.5
            ly = math.sin(ang) * 6.5
            px = int(round(cx + lx * ct - ly * st_t))
            py = int(round(cy + lx * st_t + ly * ct))
            if 3 <= px <= 44 and 3 <= py <= 44:
                c.set_val(px, py, lvl)

    # Draw 3 vivid orbiting elemental orbs (use set_val discs so water/nature/fire all pop cleanly)
    for ti, (tilt, lvl) in enumerate(zip(tilts, orb_levels)):
        ct, st_t = math.cos(tilt), math.sin(tilt)
        ang = u * math.tau * 0.85 + ti * (math.tau / 3.0)
        lx = math.cos(ang) * 16.5
        ly = math.sin(ang) * 6.5
        ox = cx + lx * ct - ly * st_t
        oy = cy + lx * st_t + ly * ct
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                d2 = dx * dx + dy * dy
                xx, yy = int(round(ox + dx)), int(round(oy + dy))
                if 3 <= xx <= 44 and 3 <= yy <= 44:
                    if d2 <= 2.2:
                        c.set_val(xx, yy, 4)
                    elif d2 <= 11.5:
                        c.set_val(xx, yy, lvl)

    # Center arcane convergence diamond
    if f <= 6:
        _draw_four_star(c, cx, cy, 4 if f <= 4 else 2, 2, 4)

    if erode > 0:
        c.erode(erode, seed=7801 + f * 71)
    return c


def gen_ab_spike_shell(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: armored spherical barrier erupting with 8 sharp outward thorns/spikes."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)
    u = f / float(n - 1)
    burst = min(1.0, u * 1.8 + 0.22)

    # Armored spherical shell barrier ring
    shell_r = 9.5 + burst * 2.5
    c.draw_ring_ellipse(cx, cy, shell_r, shell_r, 2.4 if f <= 5 else 1.5, 1)
    c.draw_ring_ellipse(cx, cy, shell_r - 0.8, shell_r - 0.8, 1.2, 2)
    if f <= 4:
        c.draw_ring_ellipse(cx, cy, shell_r - 1.4, shell_r - 1.4, 0.7, 3)

    # 8 sharp outward thorns/spikes erupting radially at 45-degree intervals
    spike_len = 3.5 + burst * 7.5
    for k in range(8):
        ang = k * (math.pi / 4.0)
        ca, sa = math.cos(ang), math.sin(ang)
        bx = cx + ca * (shell_r - 1.0)
        by = cy + sa * (shell_r - 1.0)
        tx = cx + ca * (shell_r + spike_len)
        ty = cy + sa * (shell_r + spike_len)
        # Tapered spike: wide base -> sharp tip
        steps = 10
        for s in range(steps + 1):
            st = s / float(steps)
            px = bx + (tx - bx) * st
            py = by + (ty - by) * st
            rad = (2.3 * (1.0 - st)) + 0.35
            lvl = 1 if st < 0.25 else (2 if st < 0.6 else (3 if st < 0.88 else 4))
            if 3 <= px <= 44 and 3 <= py <= 44:
                c.fill_disc(px, py, rad, lvl)

    if erode > 0:
        c.erode(erode, seed=7901 + f * 73)
    return c


def gen_ab_retribution(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: holy violet-gold counter-shield crest flashing with a sharp retaliatory lightning cross."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Heater shield crest silhouette
    for dy in range(-12, 13):
        frac = (dy + 12) / 24.0
        half_w = 10 if frac < 0.55 else int(round(10 * (1.0 - (frac - 0.55) / 0.45)))
        for dx in range(-half_w, half_w + 1):
            is_border = abs(dx) >= max(0, half_w - 1) or dy <= -11 or dy >= 11
            c.set_max(cx + dx, cy + dy, 2 if is_border else 1)

    # Sharp retaliatory golden lightning cross flashing across the crest
    flash = 1.0 if (1 <= f <= 5) else 0.55
    arm = int(round((11.0 + u * 8.0) * flash))
    # Vertical + horizontal jagged lightning cross
    for d in range(-arm, arm + 1):
        jitter = 1 if (abs(d) % 5 == 2) else (-1 if (abs(d) % 5 == 4) else 0)
        if 3 <= cy + d <= 44:
            c.fill_disc(cx + jitter, cy + d, 1.3 if abs(d) < arm - 3 else 0.7, 3)
            if f <= 5:
                c.set_max(cx + jitter, cy + d, 4)
        if 3 <= cx + d <= 44:
            c.fill_disc(cx + d, cy + jitter, 1.3 if abs(d) < arm - 3 else 0.7, 3)
            if f <= 5:
                c.set_max(cx + d, cy + jitter, 4)

    # Center judgment flash core
    if f <= 5:
        c.fill_disc(cx, cy, 3.0 if f in (2, 3) else 2.0, 4)

    if erode > 0:
        c.erode(erode, seed=8001 + f * 79)
    return c


def gen_ab_vampirism(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: swirling gothic crimson blood-vortex with stylized bat-wing silhouette & rising ruby drops."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Swirling gothic crimson blood-vortex at base
    for arm_i in range(2):
        for s in range(20):
            st = s / 19.0
            ang = u * 4.2 + arm_i * math.pi + st * math.pi * 1.4
            rx = 4.0 + st * 15.0
            ry = 1.6 + st * 5.2
            px = cx + math.cos(ang) * rx
            py = base_y + math.sin(ang) * ry - st * 3.0
            if 3 <= px <= 44 and 3 <= py <= 44:
                c.fill_disc(px, py, 1.7 - st * 0.6, 1 if st > 0.5 else 2)
                if st < 0.45 and f <= 5:
                    c.set_max(int(round(px)), int(round(py)), 3)

    # Stylized gothic bat-wing silhouette unfolding above center
    spread = 0.55 + math.sin(min(1.0, u * 1.4) * math.pi * 0.75) * 0.55
    wy = 19 - int(round(u * 4.0))
    for side in (-1, 1):
        # Upper wing ridge
        x1 = cx + side * 2
        y1 = wy + 1
        x2 = cx + side * (11.0 * spread)
        y2 = wy - 5.0 * spread
        x3 = cx + side * (17.5 * spread)
        y3 = wy + 1.0
        c.draw_line(x1, y1, x2, y2, 1.8, 2)
        c.draw_line(x2, y2, x3, y3, 1.5, 2)
        # Wing membrane ribs
        c.draw_line(x2, y2, cx + side * (8.5 * spread), wy + 5.0, 1.3, 1)
        c.draw_line(x2, y2, cx + side * (13.0 * spread), wy + 4.5, 1.2, 1)
        c.draw_line(x1, y1, cx + side * (6.0 * spread), wy + 4.5, 1.5, 1)
        # Highlight rim on upper ridge
        if f <= 5:
            c.draw_line(x1, y1 - 1, x2, y2, 0.6, 3)
            c.set_max(int(round(x2)), int(round(y2)), 4)

    # Rising ruby blood drops
    for di, (ox, dy0) in enumerate(((-12, 32), (12, 31), (0, 29), (-6, 22), (6, 21))):
        dx = int(round(cx + ox))
        dy = int(round(dy0 - u * 15.0))
        if 4 <= dx <= 43 and 4 <= dy <= 42:
            c.fill_disc(dx, dy, 1.3, 2)
            c.set_max(dx, dy - 1, 3 if di % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=8101 + f * 83)
    return c


def gen_ab_revive(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: radiant angelic sky-blue & gold wings unfolding around an ascending sacred resurrection pillar."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 41
    erode = _tail_erode(f)
    u = f / float(n - 1)
    unfold = min(1.0, u * 1.55 + 0.2)

    # Ascending sacred resurrection pillar
    pillar_w = 5 if f <= 5 else 3
    pillar_top = max(5, int(round(base_y - 16 - unfold * 20)))
    c.fill_rect(cx - pillar_w, pillar_top, pillar_w * 2 + 1, base_y - pillar_top, 1)
    c.fill_rect(cx - (pillar_w - 2), pillar_top + 1, max(3, (pillar_w - 2) * 2 + 1), base_y - pillar_top - 2, 2)
    if f <= 5:
        c.fill_rect(cx - 1, pillar_top + 2, 3, base_y - pillar_top - 4, 3)
        c.fill_rect(cx, pillar_top + 3, 1, base_y - pillar_top - 6, 4)

    # Sacred halo ring near top of pillar
    c.draw_ring_ellipse(cx, pillar_top + 3, 8.5, 2.8, 1.3, 3)
    if f <= 5:
        c.draw_ring_ellipse(cx, pillar_top + 3, 8.0, 2.4, 0.6, 4)

    # Radiant angelic sky-blue & gold wings unfolding symmetrically
    for side in (-1, 1):
        for feather_i in range(4):
            ft = feather_i / 3.0
            sx = cx + side * 4.0
            sy = 26.0 + feather_i * 2.5
            ex = cx + side * (10.0 + unfold * (10.5 - ft * 2.5))
            ey = 14.0 + feather_i * 4.5 - unfold * 3.0
            c.draw_line(sx, sy, ex, ey, 2.0 - ft * 0.3, 1 if feather_i >= 2 else 2)
            c.draw_line(sx, sy - 0.5, ex, ey - 0.5, 0.9, 3 if feather_i <= 1 else 2)
            if feather_i == 0 and f <= 5:
                c.set_max(int(round(ex)), int(round(ey)), 4)

    if erode > 0:
        c.erode(erode, seed=8201 + f * 89)
    return c


def gen_ab_insanity(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: erratic jagged high-voltage lightning bolts crackling wildly around a manic pulsing core."""
    c = PixelCanvas(48, 48)
    cx, cy = 24, 24
    erode = _tail_erode(f)

    # Manic pulsing core orb
    core_r = 5.5 + (1.8 if f % 2 == 1 else 0.0)
    c.fill_disc(cx, cy, core_r + 2.0, 1)
    c.fill_disc(cx, cy, core_r, 2)
    c.fill_disc(cx, cy, max(2.0, core_r - 2.0), 3)
    if f <= 6:
        c.fill_disc(cx, cy, 2.2, 4)

    # 6 erratic jagged high-voltage lightning bolts crackling wildly outward
    for k in range(6):
        base_ang = k * (math.tau / 6.0) + f * 0.55
        px, py = float(cx), float(cy)
        for seg in range(4):
            jitter = (hash2(k * 7 + seg, f * 13, 8301) - 0.5) * 1.15
            ang = base_ang + jitter
            step = 4.5 + (seg == 1) * 1.5
            nx = max(4.0, min(43.0, px + math.cos(ang) * step))
            ny = max(4.0, min(43.0, py + math.sin(ang) * step))
            lvl = 2 if seg >= 2 else 3
            c.draw_line(px, py, nx, ny, 1.3 if seg < 2 else 0.8, lvl)
            if seg < 2 and f <= 5:
                c.draw_line(px, py, nx, ny, 0.5, 4)
            px, py = nx, ny

    # Erratic crackling outer sparks
    for k in range(4):
        sx = int(round(cx + (hash2(k, f, 8355) - 0.5) * 34.0))
        sy = int(round(cy + (hash2(k + 9, f, 8361) - 0.5) * 34.0))
        if 4 <= sx <= 43 and 4 <= sy <= 43:
            c.draw_cross(sx, sy, 1, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=8301 + f * 97)
    return c


def gen_ab_invincible(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: gleaming dome forcefield crowned with a bright 5-point invulnerability star & sparkling rim."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 38
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Base floor forcefield rim
    c.draw_ring_ellipse(cx, base_y, 17.5, 5.0, 2.0 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, 16.5, 4.4, 0.9, 2)

    # Gleaming hemisphere dome forcefield arc
    dome_r = 16.5
    for s in range(40):
        ang = math.pi + (s / 39.0) * math.pi  # left -> top -> right
        dx = cx + math.cos(ang) * dome_r
        dy = base_y - 2 + math.sin(ang) * (dome_r * 1.12)
        if 3 <= dx <= 44 and 3 <= dy <= 44:
            c.fill_disc(dx, dy, 1.9 if f <= 5 else 1.2, 1)
            c.fill_disc(dx, dy, 1.1, 2)
            if 0.25 <= s / 39.0 <= 0.75 and f <= 5:
                c.set_max(int(round(dx)), int(round(dy)), 3)

    # Inner specular highlight ribs on dome
    if f <= 5:
        for rib_ang in (-2.25, -0.90):
            rx = cx + math.cos(rib_ang) * 11.5
            ry = base_y - 2 + math.sin(rib_ang) * 12.5
            c.draw_line(rx, ry, rx + (2.0 if rib_ang < -1.5 else -2.0), ry - 3.5, 0.8, 3)

    # Bright 5-point invulnerability star crowning the dome apex
    sx, sy = cx, 11
    star_r = 6.0 if f <= 4 else 4.5
    for k in range(5):
        ang = -math.pi / 2.0 + k * (math.tau / 5.0)
        tx = sx + math.cos(ang) * star_r
        ty = sy + math.sin(ang) * star_r
        c.draw_line(sx, sy, tx, ty, 1.3, 3)
        if f <= 5:
            c.draw_line(sx, sy, (sx + tx) * 0.5, (sy + ty) * 0.5, 0.7, 4)
    c.fill_disc(sx, sy, 2.2, 4)

    # Sparkling rim stars orbiting the dome
    for k in range(4):
        ang = math.pi + ((u * 0.8 + k * 0.25) % 1.0) * math.pi
        px = int(round(cx + math.cos(ang) * (dome_r + 1.5)))
        py = int(round(base_y - 2 + math.sin(ang) * (dome_r * 1.12)))
        if 4 <= px <= 43 and 4 <= py <= 43:
            c.draw_cross(px, py, 1, 4 if k % 2 == 0 else 3)

    if erode > 0:
        c.erode(erode, seed=8401 + f * 101)
    return c


def gen_ab_fierce_aura(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide floor war-circle pulsing outward with rising golden-red sword-glint motes."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide pulsing floor war-circle
    rx = 13.0 + math.sin(min(1.0, u * 1.35) * math.pi * 0.75) * 8.5
    ry = rx * 0.35
    c.draw_ring_ellipse(cx, base_y, min(21.5, rx), min(8.0, ry), 2.3 if f <= 5 else 1.3, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.5, rx - 0.9)), max(1.0, min(7.4, ry - 0.4)), 1.1, 2)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(14.0, rx * 0.62)), max(1.0, min(5.0, ry * 0.62)), 1.0, 2)

    # Rising golden-red sword-glint motes (crisp upright mini pixel blades)
    motes = [(-14, 31, 18.0), (-5, 29, 22.0), (5, 30, 21.0), (14, 31, 18.0), (0, 26, 20.0)]
    for mi, (ox, my0, rise) in enumerate(motes):
        mx = cx + ox
        my = int(round(my0 - u * rise))
        if 6 <= mx <= 41 and 6 <= my <= 40:
            # Vertical blade + crossguard
            c.fill_rect(mx, my - 4, 1, 7, 3)
            c.fill_rect(mx - 2, my + 1, 5, 1, 2)
            c.set_max(mx, my - 4, 4)
            c.set_max(mx, my - 3, 4 if f <= 5 else 3)

    if erode > 0:
        c.erode(erode, seed=8501 + f * 103)
    return c


def gen_ab_aqua_aura(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide rippling ocean floor circle with ascending crystalline water droplets & mist sparkles."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide concentric rippling ocean floor rings
    rx1 = 12.5 + u * 9.0
    c.draw_ring_ellipse(cx, base_y, min(21.5, rx1), min(8.0, rx1 * 0.35), 2.1 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.5, rx1 - 0.8)), max(1.0, min(7.4, rx1 * 0.35 - 0.4)), 1.0, 2)
    rx2 = 6.0 + ((u + 0.4) % 1.0) * 14.0
    c.draw_ring_ellipse(cx, base_y, min(19.5, rx2), min(7.0, rx2 * 0.35), 1.2, 2)
    if f <= 5:
        c.draw_ring_ellipse(cx, base_y, max(1.5, min(18.5, rx2 - 0.6)), max(1.0, min(6.4, rx2 * 0.35 - 0.3)), 0.7, 3)

    # Ascending crystalline water droplets (teardrop silhouette)
    drops = [(-13, 32, 18.0), (0, 28, 22.0), (13, 31, 19.0), (-6, 25, 17.0), (7, 26, 17.0)]
    for di, (ox, dy0, rise) in enumerate(drops):
        dx = int(round(cx + ox + math.sin(u * 4.0 + di) * 1.5))
        dy = int(round(dy0 - u * rise))
        if 5 <= dx <= 42 and 6 <= dy <= 41:
            c.fill_disc(dx, dy + 1, 1.8 if di < 3 else 1.3, 2)
            c.set_max(dx, dy - 1, 3)
            c.set_max(dx, dy - 2, 4 if f <= 5 else 3)
            c.set_max(dx, dy + 1, 3)

    if erode > 0:
        c.erode(erode, seed=8601 + f * 107)
    return c


def gen_ab_sylvan_aura(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide blossoming forest rune ring with spiraling emerald leaves & spore motes rising upward."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide forest rune ring
    rx = 13.0 + math.sin(min(1.0, u * 1.3) * math.pi * 0.75) * 8.5
    ry = rx * 0.35
    c.draw_ring_ellipse(cx, base_y, min(21.5, rx), min(8.0, ry), 2.2 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.5, rx - 0.8)), max(1.0, min(7.4, ry - 0.4)), 1.0, 2)

    # 6 spiraling emerald leaves & spore motes rising upward
    for k in range(6):
        ang = u * 3.8 + k * (math.tau / 6.0)
        lr = 14.5 - (k % 2) * 4.5
        lx = int(round(cx + math.cos(ang) * lr))
        ly = int(round(base_y - 3 - u * 21.0 + math.sin(ang) * 4.0 - (k % 3) * 3.0))
        if 4 <= lx <= 43 and 4 <= ly <= 42:
            # Crisp diagonal pixel leaf
            c.draw_line(lx - 2, ly + 1, lx + 2, ly - 1, 1.1, 2)
            c.set_max(lx, ly, 3)
            if f <= 5:
                c.set_max(lx + 1, ly - 1, 4)

    # Luminous spore motes
    for k in range(4):
        sx = int(round(cx + math.cos(u * 2.5 + k * 1.7) * 9.0))
        sy = int(round(29 - u * 18.0 - k * 2.5))
        if 4 <= sx <= 43 and 4 <= sy <= 42:
            c.draw_cross(sx, sy, 1, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=8701 + f * 109)
    return c


def gen_ab_flame_aura(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide burning ring of circling flame tongues on the floor with rising hot embers."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide burning floor ring
    rx = 13.5 + math.sin(min(1.0, u * 1.35) * math.pi * 0.75) * 7.5
    ry = rx * 0.35
    c.draw_ring_ellipse(cx, base_y, min(21.0, rx), min(7.8, ry), 2.2 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.0, rx - 0.8)), max(1.0, min(7.2, ry - 0.4)), 1.0, 2)

    # 6 circling flame tongues dancing around the floor ring
    for k in range(6):
        ang = u * 2.6 + k * (math.tau / 6.0)
        fx = cx + math.cos(ang) * (rx * 0.88)
        fy = base_y + math.sin(ang) * (ry * 0.88)
        fh = 8.0 + math.sin(u * 8.0 + k * 1.5) * 3.0
        for dy in range(int(fh)):
            t = dy / max(1.0, fh)
            wx = fx + math.sin(t * 5.0 + f + k) * 1.4
            wy = fy - dy
            rad = max(0.5, (2.4 - t * 1.8))
            if 3 <= wx <= 44 and 4 <= wy <= 43:
                c.fill_disc(wx, wy, rad, 1 if t > 0.75 else (2 if t > 0.35 else 3))
                if t < 0.35 and f <= 5:
                    c.set_max(int(round(wx)), int(round(wy)), 4)

    # Rising hot embers
    for k in range(5):
        ex = int(round(cx + math.sin(k * 2.3 + u * 5.0) * 14.0))
        ey = int(round(27 - u * 18.0 - (k % 3) * 3.0))
        if 4 <= ex <= 43 and 4 <= ey <= 42:
            c.fill_rect(ex, ey, 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=8801 + f * 113)
    return c


def gen_ab_speed_aura(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide dual spinning wind-turbine floor ring with rising haste chevrons."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide floor speed ring
    rx = 13.0 + math.sin(min(1.0, u * 1.35) * math.pi * 0.75) * 8.0
    ry = rx * 0.35
    c.draw_ring_ellipse(cx, base_y, min(21.0, rx), min(7.8, ry), 2.0 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.0, rx - 0.8)), max(1.0, min(7.2, ry - 0.4)), 1.0, 2)

    # Dual spinning wind-turbine vane arcs sweeping across the ring
    for vane_i in range(2):
        for s in range(16):
            st = s / 15.0
            ang = u * 5.0 + vane_i * math.pi + st * 1.35
            vr = rx * (0.45 + st * 0.52)
            vx = cx + math.cos(ang) * vr
            vy = base_y + math.sin(ang) * (vr * 0.35)
            if 3 <= vx <= 44 and 3 <= vy <= 44:
                c.fill_disc(vx, vy, 1.4 - st * 0.4, 2 if st < 0.5 else 3)

    # Rising teal-gold haste chevrons (^)
    chevs = [(-12, 30, 18.0, 4), (0, 26, 20.0, 5), (12, 30, 18.0, 4)]
    for ox, cy0, rise, hw in chevs:
        ay = int(round(cy0 - u * rise))
        if 5 <= ay <= 36:
            _draw_chevron_up(c, cx + ox, ay, hw, 2, 3)
            if f <= 5:
                _draw_chevron_up(c, cx + ox, ay, max(2, hw - 2), 4)

    if erode > 0:
        c.erode(erode, seed=8901 + f * 127)
    return c


def gen_ab_critical_aura(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: wide shimmering golden floor star-ring launching crisp 4-point crit stars upward."""
    c = PixelCanvas(48, 48)
    cx, base_y = 24, 36
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Wide shimmering golden floor star-ring
    rx = 13.0 + math.sin(min(1.0, u * 1.35) * math.pi * 0.75) * 8.5
    ry = rx * 0.35
    c.draw_ring_ellipse(cx, base_y, min(21.5, rx), min(8.0, ry), 2.2 if f <= 5 else 1.2, 1)
    c.draw_ring_ellipse(cx, base_y, max(2.0, min(20.5, rx - 0.8)), max(1.0, min(7.4, ry - 0.4)), 1.0, 2)
    if f <= 5:
        c.draw_ring_ellipse(cx, base_y, max(2.0, min(19.5, rx - 1.5)), max(1.0, min(6.8, ry - 0.7)), 0.6, 3)

    # 5 crisp 4-point crit stars launching upward from the ring
    stars = [(-14, 31, 18.0, 3), (-6, 28, 21.0, 4), (0, 24, 19.0, 5), (7, 28, 21.0, 4), (14, 31, 18.0, 3)]
    for si, (ox, sy0, rise, arm) in enumerate(stars):
        sx = cx + ox
        sy = int(round(sy0 - u * rise))
        if 6 <= sx <= 41 and 6 <= sy <= 40:
            cur_arm = arm if f <= 4 else max(2, arm - 1)
            _draw_four_star(c, sx, sy, cur_arm, 2, 3)

    if erode > 0:
        c.erode(erode, seed=9001 + f * 131)
    return c


def gen_ab_dragonbreath(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: roaring wide fan-shaped torrent of dragon fire & embers sweeping left->right (directional flipX)."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # Roaring wide fan-shaped torrent sweeping left -> right
    reach = 18.0 + min(1.0, u * 1.65) * 24.0
    origin_x, origin_y = 4.0, 24.0

    for ix in range(int(origin_x), min(45, int(origin_x + reach) + 1)):
        frac = (ix - origin_x) / max(1.0, reach)
        half_h = 3.0 + frac * 15.5 + math.sin(frac * 10.0 - u * 12.0) * 1.8
        for iy in range(int(origin_y - half_h), int(origin_y + half_h) + 1):
            if 3 <= iy <= 44:
                edge_f = abs(iy - origin_y) / max(1.0, half_h)
                # Tapered noisy fiery front tip
                if frac > 0.85 and edge_f > (1.0 - (frac - 0.85) * 4.5):
                    continue
                lvl = 1 if edge_f > 0.74 else (2 if edge_f > 0.42 else (3 if edge_f > 0.18 else 4))
                c.set_max(ix, iy, lvl)

    # Swirling flame tongues along upper & lower fan edges
    for k in range(5):
        ft = 0.25 + k * 0.16
        fx = origin_x + ft * reach
        for side in (-1, 1):
            fy = origin_y + side * (4.0 + ft * 13.5 + math.sin(u * 9.0 + k) * 2.0)
            if 4 <= fx <= 43 and 4 <= fy <= 43:
                c.fill_disc(fx, fy, 2.2 - ft * 0.6, 2)
                if f <= 5:
                    c.set_max(int(round(fx)), int(round(fy)), 3)

    # Leading molten embers blasting ahead
    for k in range(6):
        ex = int(round(min(44.0, origin_x + reach + 2.0 + (k % 3) * 2.0 - u * 3.0)))
        ey = int(round(origin_y + (k - 2.5) * 6.5 + math.sin(f + k) * 2.0))
        if 4 <= ex <= 43 and 4 <= ey <= 43:
            c.fill_rect(ex, ey, 2, 2, 3 if k % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=9101 + f * 137)
    return c


def gen_ab_meteor_shower(f: int, n: int) -> PixelCanvas:
    """48x48, 8 frames: 3 blazing diagonal meteors streaking down and erupting into fiery ground impact shockwaves."""
    c = PixelCanvas(48, 48)
    erode = _tail_erode(f)
    u = f / float(n - 1)

    # 3 staggered diagonal meteors: (impact_x, impact_y, delay)
    meteors = [
        (17.0, 35.0, 0.00),
        (28.0, 38.0, 0.14),
        (37.0, 33.0, 0.28),
    ]
    for mi, (ix, iy, delay) in enumerate(meteors):
        mu = (u - delay) / max(0.1, 1.0 - delay)
        if mu < 0.0:
            continue
        if mu < 0.45:
            # Streaking diagonally down-right from sky
            su = mu / 0.45
            mx = ix - (1.0 - su) * 8.0
            my = iy - (1.0 - su) * 22.0
            tx = max(4.0, mx - 5.5)
            ty = max(4.0, my - 9.5)
            c.draw_line(tx, ty, mx, my, 2.4, 1)
            c.draw_line(tx + 1.5, ty + 2.5, mx, my, 1.5, 2)
            c.draw_line(tx + 3.0, ty + 5.0, mx, my, 0.8, 3)
            c.fill_disc(mx, my, 3.0, 3)
            c.fill_disc(mx, my, 1.6, 4)
        else:
            # Erupting into fiery ground impact shockwave + explosion plume
            eu = min(1.0, (mu - 0.45) / 0.55)
            rx = 4.0 + eu * 10.5
            ry = rx * 0.40
            c.draw_ring_ellipse(ix, iy, min(14.0, rx), min(5.8, ry), 2.0 if f <= 5 else 1.2, 1)
            c.draw_ring_ellipse(ix, iy, max(1.5, min(13.0, rx - 0.8)), max(1.0, min(5.2, ry - 0.4)), 1.0, 2)
            if eu < 0.72:
                plume_r = 4.5 + math.sin(eu * math.pi) * 3.5
                c.fill_disc(ix, iy - 3.0 - eu * 4.0, plume_r, 2)
                c.fill_disc(ix, iy - 3.0 - eu * 3.0, plume_r * 0.62, 3)
                if eu < 0.4:
                    c.fill_disc(ix, iy - 3.0, 2.2, 4)
            # Flying impact sparks
            for sk in range(4):
                ang = -math.pi * 0.15 - sk * 0.85
                sx = int(round(ix + math.cos(ang) * (4.0 + eu * 9.0)))
                sy = int(round(iy - 2.0 + math.sin(ang) * (4.0 + eu * 9.0)))
                if 4 <= sx <= 43 and 4 <= sy <= 43:
                    c.set_max(sx, sy, 3 if sk % 2 == 0 else 4)

    if erode > 0:
        c.erode(erode, seed=9201 + f * 139)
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
    # Batch 1 (v0.14.1): All 13 Melee Ability Unique Flipbooks (48x48, 8 frames each)
    ("vfx_ab_poke", 8, 48, 48, 0.5, 0.55, gen_ab_poke),
    ("vfx_ab_impale", 8, 48, 48, 0.5, 0.55, gen_ab_impale),
    ("vfx_ab_puncture", 8, 48, 48, 0.5, 0.55, gen_ab_puncture),
    ("vfx_ab_penetrating_strike", 8, 48, 48, 0.5, 0.55, gen_ab_penetrating_strike),
    ("vfx_ab_scratch", 8, 48, 48, 0.5, 0.55, gen_ab_scratch),
    ("vfx_ab_cleave", 8, 48, 48, 0.5, 0.62, gen_ab_cleave),
    ("vfx_ab_maim", 8, 48, 48, 0.5, 0.55, gen_ab_maim),
    ("vfx_ab_crippling_slash", 8, 48, 48, 0.5, 0.55, gen_ab_crippling_slash),
    ("vfx_ab_smack", 8, 48, 48, 0.5, 0.55, gen_ab_smack),
    ("vfx_ab_sweep", 8, 48, 48, 0.5, 0.62, gen_ab_sweep),
    ("vfx_ab_stunning_blow", 8, 48, 48, 0.5, 0.72, gen_ab_stunning_blow),
    ("vfx_ab_fracturing_impact", 8, 48, 48, 0.5, 0.80, gen_ab_fracturing_impact),
    ("vfx_ab_shield_bash", 8, 48, 48, 0.5, 0.58, gen_ab_shield_bash),
    # Batch 2 (v0.14.2): All 8 Ranged Ability Unique Flipbooks (48x48, 8 frames each)
    ("vfx_ab_quick_shot", 8, 48, 48, 0.5, 0.55, gen_ab_quick_shot),
    ("vfx_ab_aqua_arrow", 8, 48, 48, 0.5, 0.55, gen_ab_aqua_arrow),
    ("vfx_ab_flame_arrow", 8, 48, 48, 0.5, 0.55, gen_ab_flame_arrow),
    ("vfx_ab_rain_of_arrows", 8, 48, 48, 0.5, 0.78, gen_ab_rain_of_arrows),
    ("vfx_ab_silencing_shot", 8, 48, 48, 0.5, 0.55, gen_ab_silencing_shot),
    ("vfx_ab_steady_shot", 8, 48, 48, 0.5, 0.55, gen_ab_steady_shot),
    ("vfx_ab_pestilent_shot", 8, 48, 48, 0.5, 0.58, gen_ab_pestilent_shot),
    ("vfx_ab_penetrating_shot", 8, 48, 48, 0.5, 0.55, gen_ab_penetrating_shot),
    # Batch 3 (v0.14.3): All 16 Magic & Healing Ability Unique Flipbooks (48x48, 8 frames each)
    # Water Magic (4)
    ("vfx_ab_water_strike", 8, 48, 48, 0.5, 0.62, gen_ab_water_strike),
    ("vfx_ab_ice_spear", 8, 48, 48, 0.5, 0.55, gen_ab_ice_spear),
    ("vfx_ab_frost_surge", 8, 48, 48, 0.5, 0.72, gen_ab_frost_surge),
    ("vfx_ab_mana_spring", 8, 48, 48, 0.5, 0.80, gen_ab_mana_spring),
    # Nature Magic (4)
    ("vfx_ab_entangle", 8, 48, 48, 0.5, 0.82, gen_ab_entangle),
    ("vfx_ab_toxic_pollen", 8, 48, 48, 0.5, 0.62, gen_ab_toxic_pollen),
    ("vfx_ab_natures_veil", 8, 48, 48, 0.5, 0.78, gen_ab_natures_veil),
    ("vfx_ab_life_drain", 8, 48, 48, 0.5, 0.55, gen_ab_life_drain),
    # Fire Magic (4)
    ("vfx_ab_fireball", 8, 48, 48, 0.5, 0.55, gen_ab_fireball),
    ("vfx_ab_flame_blast", 8, 48, 48, 0.5, 0.60, gen_ab_flame_blast),
    ("vfx_ab_firestorm", 8, 48, 48, 0.5, 0.78, gen_ab_firestorm),
    ("vfx_ab_smoke_burst", 8, 48, 48, 0.5, 0.60, gen_ab_smoke_burst),
    # Healing Magic (4)
    ("vfx_ab_minor_heal", 8, 48, 48, 0.5, 0.76, gen_ab_minor_heal),
    ("vfx_ab_heal", 8, 48, 48, 0.5, 0.80, gen_ab_heal),
    ("vfx_ab_quick_aid", 8, 48, 48, 0.5, 0.58, gen_ab_quick_aid),
    ("vfx_ab_rejuvenate", 8, 48, 48, 0.5, 0.78, gen_ab_rejuvenate),
    # Batch 4 (v0.15.0): All 22 Remaining Buffs, Group Auras & Special Abilities (48x48, 8 frames each)
    # A. Self Buffs (11)
    ("vfx_ab_taunt", 8, 48, 48, 0.5, 0.74, gen_ab_taunt),
    ("vfx_ab_provoke", 8, 48, 48, 0.5, 0.76, gen_ab_provoke),
    ("vfx_ab_toughness", 8, 48, 48, 0.5, 0.78, gen_ab_toughness),
    ("vfx_ab_elusiveness", 8, 48, 48, 0.5, 0.64, gen_ab_elusiveness),
    ("vfx_ab_precision", 8, 48, 48, 0.5, 0.55, gen_ab_precision),
    ("vfx_ab_berserk", 8, 48, 48, 0.5, 0.82, gen_ab_berserk),
    ("vfx_ab_frenzy", 8, 48, 48, 0.5, 0.66, gen_ab_frenzy),
    ("vfx_ab_elemental_affinity", 8, 48, 48, 0.5, 0.58, gen_ab_elemental_affinity),
    ("vfx_ab_spike_shell", 8, 48, 48, 0.5, 0.58, gen_ab_spike_shell),
    ("vfx_ab_retribution", 8, 48, 48, 0.5, 0.58, gen_ab_retribution),
    ("vfx_ab_vampirism", 8, 48, 48, 0.5, 0.74, gen_ab_vampirism),
    # B. Special & Group Auras (9)
    ("vfx_ab_revive", 8, 48, 48, 0.5, 0.82, gen_ab_revive),
    ("vfx_ab_insanity", 8, 48, 48, 0.5, 0.56, gen_ab_insanity),
    ("vfx_ab_invincible", 8, 48, 48, 0.5, 0.78, gen_ab_invincible),
    ("vfx_ab_fierce_aura", 8, 48, 48, 0.5, 0.78, gen_ab_fierce_aura),
    ("vfx_ab_aqua_aura", 8, 48, 48, 0.5, 0.78, gen_ab_aqua_aura),
    ("vfx_ab_sylvan_aura", 8, 48, 48, 0.5, 0.78, gen_ab_sylvan_aura),
    ("vfx_ab_flame_aura", 8, 48, 48, 0.5, 0.78, gen_ab_flame_aura),
    ("vfx_ab_speed_aura", 8, 48, 48, 0.5, 0.78, gen_ab_speed_aura),
    ("vfx_ab_critical_aura", 8, 48, 48, 0.5, 0.78, gen_ab_critical_aura),
    # C. Special Ultimates (2)
    ("vfx_ab_dragonbreath", 8, 48, 48, 0.5, 0.58, gen_ab_dragonbreath),
    ("vfx_ab_meteor_shower", 8, 48, 48, 0.5, 0.78, gen_ab_meteor_shower),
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
        "version": 6,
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
    assert size_kb <= 220.0, f"vfx-flipbooks.webp ({size_kb:.1f} KB) exceeds 220 KB budget!"


if __name__ == "__main__":
    build_vfx_flipbooks()
