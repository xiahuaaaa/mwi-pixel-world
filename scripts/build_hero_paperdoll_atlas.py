#!/usr/bin/env python3
"""
Hi-Bit 48x64 Pre-Baked Multi-Layer Paper-Doll Hero Atlas Builder (v0.13.0).

Inspired by Rune Hunters & comfy-sprite-lab JRPG 1:2.2 Chibi/Hi-Bit proportions:
- Crisp 1px pixel art, ZERO Mixels, clean alpha, Selective Outlining (#101322 outer silhouette
  + hue-shifted darker interior structural lines).
- 4 animation keyframes (f0 idle low, f1 breath high/windup, f2 active peak/forward lean,
  f3 follow-through/recovery) with 1-frame cape follow-through lag.
- Full-color expressive adventurer base body (`hero_base_f0..f3`) with fluffy layered
  silver-white hair, warm peach skin, and expressive dark-indigo eyes with white catchlights.
- 4-tone neutral grayscale luminance ramp layers (`layer_cape_f0..f3`, `layer_legs_f0..f3`,
  `layer_feet_f0..f3`, `layer_torso_plate_f0..f3`, `layer_torso_robe_f0..f3`,
  `layer_hands_f0..f3`, and 5 headgear silhouettes) engineered for runtime 3-Stop Color-Ramp
  equipment shading while preserving crisp #101322 outlines!

Outputs:
  assets/atlases/hero-paperdoll.webp  (lossless RGBA WebP, < 65 KB)
  assets/atlases/hero-paperdoll.json  (manifest version 1, 48x64 cells, anchor 0.5, 0.92)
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
OUT_WEBP = OUT_DIR / "hero-paperdoll.webp"
OUT_JSON = OUT_DIR / "hero-paperdoll.json"

CELL_W = 48
CELL_H = 64

# Crisp dark-navy Selective Outlining color (preserved untouched by 3-stop ramp shader for lum < 0.16)
SEL_OUT: RGBA = (16, 19, 34, 255)  # #101322

# Full-color JRPG Adventurer Base Palettes (hue-shifted shadows -> cool purple/navy, highlights -> warm ivory)
SKIN_OUT: RGBA = (118, 66, 62, 255)
SKIN_SH: RGBA = (196, 134, 108, 255)
SKIN_MID: RGBA = (238, 184, 148, 255)
SKIN_HI: RGBA = (252, 218, 190, 255)
CHEEK_BLUSH: RGBA = (234, 146, 138, 255)

EYE_DARK: RGBA = (22, 24, 52, 255)
EYE_MID: RGBA = (46, 58, 120, 255)
EYE_GLOW: RGBA = (104, 134, 214, 255)
EYE_CATCH: RGBA = (255, 255, 255, 255)

HAIR_DEEP: RGBA = (78, 82, 122, 255)
HAIR_SH: RGBA = (122, 132, 174, 255)
HAIR_MID: RGBA = (182, 194, 224, 255)
HAIR_HI: RGBA = (232, 238, 252, 255)
HAIR_SPEC: RGBA = (255, 255, 255, 255)

INNER_DARK: RGBA = (36, 40, 62, 255)
INNER_MID: RGBA = (58, 64, 92, 255)
INNER_HI: RGBA = (86, 94, 128, 255)

# 4-Tone Neutral Grayscale Luminance Ramp for Runtime 3-Stop Color-Ramp Equipment Shading
# Luminance stops: 0.30 (deep shadow), 0.56 (midtone), 0.80 (highlight), 0.96 (specular trim)
# All >= 0.25 so shader cleanly distinguishes them from SEL_OUT (#101322, lum ~0.075).
G_DARK: RGBA = (78, 78, 78, 255)
G_MID: RGBA = (146, 146, 146, 255)
G_HI: RGBA = (208, 208, 208, 255)
G_SPEC: RGBA = (246, 246, 246, 255)
G_LINE: RGBA = (52, 52, 52, 255)  # Darker interior structural fold line (still > 0.16)

# Frame motion specs: (bob_y, lean_x, stride_x, front_hand_xy, back_hand_xy)
FRAME_KINEMATICS: List[Tuple[int, int, int, Tuple[int, int], Tuple[int, int]]] = [
    (0, 0, 0, (32, 41), (15, 41)),    # f0: idle breath low
    (-1, -1, -1, (29, 34), (14, 39)),  # f1: idle breath high / windup anticipation
    (1, 2, 2, (36, 42), (17, 40)),    # f2: active action peak / forward lean
    (0, 1, 1, (34, 43), (16, 41)),    # f3: follow-through / recovery
]


class PixelCanvas:
    def __init__(self, w: int = CELL_W, h: int = CELL_H):
        self.w = w
        self.h = h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def set(self, x: int, y: int, c: RGBA) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[x, y] = c

    def get(self, x: int, y: int) -> RGBA:
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def rect(self, x0: int, y0: int, x1: int, y1: int, c: RGBA) -> None:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.set(x, y, c)

    def hline(self, x0: int, x1: int, y: int, c: RGBA) -> None:
        if x0 > x1:
            x0, x1 = x1, x0
        for x in range(x0, x1 + 1):
            self.set(x, y, c)

    def vline(self, x: int, y0: int, y1: int, c: RGBA) -> None:
        if y0 > y1:
            y0, y1 = y1, y0
        for y in range(y0, y1 + 1):
            self.set(x, y, c)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float, c: RGBA) -> None:
        x0 = max(0, int(math.floor(cx - rx)))
        x1 = min(self.w - 1, int(math.ceil(cx + rx)))
        y0 = max(0, int(math.floor(cy - ry)))
        y1 = min(self.h - 1, int(math.ceil(cy + ry)))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                nx = (x - cx) / max(0.01, rx)
                ny = (y - cy) / max(0.01, ry)
                if nx * nx + ny * ny <= 1.0:
                    self.set(x, y, c)

    def line(self, x0: int, y0: int, x1: int, y1: int, c: RGBA, thick: int = 1) -> None:
        steps = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) * 2))
        r = thick // 2
        for i in range(steps + 1):
            t = i / steps
            px = int(round(x0 + (x1 - x0) * t))
            py = int(round(y0 + (y1 - y0) * t))
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    self.set(px + dx, py + dy, c)

    def apply_selout(self, outline: RGBA = SEL_OUT) -> None:
        """Applies crisp 1px outer silhouette Sel-Out (4-neighbor) around opaque pixels."""
        to_outline: List[Tuple[int, int]] = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[x, y][3] == 0:
                    if (
                        (x > 0 and self.px[x - 1, y][3] > 200)
                        or (x + 1 < self.w and self.px[x + 1, y][3] > 200)
                        or (y > 0 and self.px[x, y - 1][3] > 200)
                        or (y + 1 < self.h and self.px[x, y + 1][3] > 200)
                    ):
                        to_outline.append((x, y))
        for x, y in to_outline:
            self.px[x, y] = outline


def build_hero_base(frame: int) -> Image.Image:
    """
    Expressive JRPG 1:2.2 Chibi/Hi-Bit adventurer base body:
    - Layered fluffy silver-white hair with spiky bangs & cool-purple shadows
    - Warm peach face with expressive dark-indigo eyes & white catchlights
    - Neutral dark-slate inner tunic, articulated arms, hands & legs
    """
    bob, lean, stride, fhand, bhand = FRAME_KINEMATICS[frame]
    c = PixelCanvas()

    cx = 23 + lean
    hy = 24 + bob  # Head center Y (snug JRPG 1:2.2 chibi proportion)
    ty = 34 + bob  # Torso top Y

    # 1. Back hair tufts behind neck/shoulders (fluffy layered silver-white)
    for y in range(hy - 4, hy + 11):
        w_left = 8 + (1 if y > hy + 3 else 0)
        for x in range(cx - w_left, cx - 2):
            col = HAIR_DEEP if y > hy + 5 else (HAIR_SH if x < cx - 5 else HAIR_MID)
            c.set(x, y, col)
    # Fluttering back hair tips (subtle 1px motion per frame)
    tip_shift = -1 if frame == 2 else (1 if frame == 1 else 0)
    c.hline(cx - 10 + tip_shift, cx - 7, hy + 5, HAIR_SH)
    c.hline(cx - 11 + tip_shift, cx - 8, hy + 6, HAIR_DEEP)
    c.hline(cx - 9 + tip_shift, cx - 6, hy + 8, HAIR_DEEP)

    # 2. Inner legs & feet base silhouette (covered by layer_legs & layer_feet)
    l_leg_x = 19 + lean - stride // 2
    r_leg_x = 25 + lean + (stride + 1) // 2
    c.rect(l_leg_x, 46 + bob, l_leg_x + 3, 56, INNER_DARK)
    c.rect(l_leg_x + 1, 46 + bob, l_leg_x + 2, 55, INNER_MID)
    c.rect(r_leg_x, 46 + bob, r_leg_x + 3, 56, INNER_DARK)
    c.rect(r_leg_x + 1, 46 + bob, r_leg_x + 2, 55, INNER_HI)
    # Bare boot sole base
    c.rect(l_leg_x - 1, 55, l_leg_x + 4, 58, INNER_DARK)
    c.rect(r_leg_x, 55, r_leg_x + 5, 58, INNER_DARK)

    # 3. Back arm (left side of sprite)
    c.line(cx - 6, ty + 3, bhand[0], bhand[1], INNER_DARK, 3)
    c.line(cx - 6, ty + 3, bhand[0], bhand[1], INNER_MID, 1)
    # Back hand skin
    c.rect(bhand[0] - 1, bhand[1] - 1, bhand[0] + 1, bhand[1] + 1, SKIN_SH)
    c.set(bhand[0], bhand[1] - 1, SKIN_MID)

    # 4. Inner torso undershirt (covered by layer_torso_plate / layer_torso_robe)
    for y in range(ty, ty + 13):
        hw = 6 if y < ty + 9 else 5
        for x in range(cx - hw, cx + hw + 1):
            col = INNER_DARK if x <= cx - 4 else (INNER_HI if x >= cx + 2 and y < ty + 8 else INNER_MID)
            c.set(x, y, col)

    # 5. Neck with soft chin cast shadow
    c.rect(cx - 2, hy + 7, cx + 2, hy + 10, SKIN_SH)
    c.hline(cx - 1, cx + 1, hy + 9, SKIN_MID)
    c.hline(cx - 2, cx + 2, hy + 7, SKIN_OUT)

    # 6. Head & warm peach face (3/4 right-facing oval)
    for y in range(hy - 6, hy + 8):
        dy = (y - hy) / 7.2
        half_w = math.sqrt(max(0.0, 1.0 - dy * dy)) * 7.2
        x_l = int(round(cx - half_w + 0.4))
        x_r = int(round(cx + half_w + 1.2))
        for x in range(x_l, x_r + 1):
            if y >= hy + 5 or x <= x_l + 1:
                col = SKIN_SH
            elif x >= cx + 1 and y <= hy + 2:
                col = SKIN_HI
            else:
                col = SKIN_MID
            c.set(x, y, col)
    # Ear peeking out on left side
    c.rect(cx - 6, hy + 1, cx - 5, hy + 3, SKIN_MID)
    c.set(cx - 6, hy + 2, SKIN_SH)
    # Subtle warm cheek blush pixels
    c.set(cx - 1, hy + 4, CHEEK_BLUSH)
    c.set(cx + 6, hy + 4, CHEEK_BLUSH)
    # Soft confident smile / mouth pixel
    c.hline(cx + 2, cx + 3, hy + 5, SKIN_OUT)

    # 7. Expressive JRPG Dark-Indigo Eyes with Crisp White Catchlights!
    # Left eye (closer to center-left)
    ex1, ey = cx, hy + 1
    c.rect(ex1, ey, ex1 + 1, ey + 2, EYE_DARK)
    c.set(ex1, ey, EYE_CATCH)      # Bright white upper catchlight
    c.set(ex1 + 1, ey + 2, EYE_GLOW)  # Luminous lower iris accent
    c.set(ex1, ey + 2, EYE_MID)
    # Right eye (closer to right edge of 3/4 face)
    ex2 = cx + 4
    c.rect(ex2, ey, ex2 + 1, ey + 2, EYE_DARK)
    c.set(ex2, ey, EYE_CATCH)      # Bright white upper catchlight
    c.set(ex2 + 1, ey + 2, EYE_GLOW)
    c.set(ex2, ey + 2, EYE_MID)
    # Delicate brow hints above eyes
    c.hline(ex1, ex1 + 1, ey - 2, HAIR_DEEP)
    c.hline(ex2, ex2 + 1, ey - 2, HAIR_DEEP)

    # 8. Fluffy Layered Silver-White Hair Crown, Spiky Bangs & Side Locks
    # Crown dome
    for y in range(hy - 10, hy - 1):
        dy = (y - (hy - 4)) / 6.8
        hw = math.sqrt(max(0.0, 1.0 - dy * dy)) * 8.6
        x_l = int(round(cx - hw - 0.5))
        x_r = int(round(cx + hw + 1.0))
        for x in range(x_l, x_r + 1):
            if y <= hy - 8:
                col = HAIR_HI if x >= cx - 2 else HAIR_MID
            elif y <= hy - 5:
                col = HAIR_SPEC if (cx - 1 <= x <= cx + 4) else (HAIR_HI if x >= cx - 4 else HAIR_MID)
            elif x <= cx - 5:
                col = HAIR_SH
            else:
                col = HAIR_MID
            c.set(x, y, col)

    # Spiky hair cowlicks on crown (Rune Hunters silhouette flair!)
    c.vline(cx - 2, hy - 11, hy - 9, HAIR_HI)
    c.set(cx - 1, hy - 11, HAIR_SPEC)
    c.vline(cx + 2, hy - 11, hy - 9, HAIR_SPEC)
    c.set(cx + 3, hy - 10, HAIR_HI)
    c.set(cx - 6, hy - 9, HAIR_MID)
    c.set(cx - 7, hy - 8, HAIR_SH)

    # Layered spiky bangs framing forehead WITHOUT covering the expressive eyes
    # Left side lock sweeping past ear
    c.rect(cx - 7, hy - 3, cx - 4, hy + 4, HAIR_SH)
    c.vline(cx - 5, hy - 2, hy + 3, HAIR_MID)
    c.vline(cx - 4, hy - 2, hy + 2, HAIR_HI)
    c.set(cx - 5, hy + 5, HAIR_DEEP)
    # Center-left bang spike (between brow and left side)
    c.rect(cx - 3, hy - 3, cx - 1, hy - 1, HAIR_HI)
    c.set(cx - 2, hy, HAIR_MID)
    c.set(cx - 2, hy + 1, HAIR_SH)
    # Center bang spike between the two eyes
    c.rect(cx + 2, hy - 4, cx + 3, hy - 1, HAIR_SPEC)
    c.set(cx + 2, hy, HAIR_HI)
    c.set(cx + 3, hy, HAIR_MID)
    c.set(cx + 2, hy + 1, HAIR_SH)
    # Right side bang framing outer cheek
    c.rect(cx + 6, hy - 4, cx + 8, hy + 1, HAIR_HI)
    c.vline(cx + 7, hy - 3, hy + 2, HAIR_MID)
    c.set(cx + 7, hy + 3, HAIR_SH)

    # 9. Front arm & hand (right side of sprite, reaching to front_hand_xy)
    c.line(cx + 5, ty + 3, fhand[0], fhand[1], INNER_MID, 3)
    c.line(cx + 5, ty + 3, fhand[0], fhand[1], INNER_HI, 1)
    # Front hand skin
    c.rect(fhand[0] - 1, fhand[1] - 1, fhand[0] + 1, fhand[1] + 1, SKIN_MID)
    c.set(fhand[0], fhand[1] - 1, SKIN_HI)
    c.set(fhand[0] - 1, fhand[1] + 1, SKIN_SH)

    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_cape(frame: int) -> Image.Image:
    """
    Flowing layered shoulder scarf + billowing cape (4-tone grayscale ramp).
    Tips lag 1 frame behind body motion for authentic Follow-Through animation!
    """
    # 1-frame follow-through lag for cape billow
    lag_frame = (frame - 1) % 4
    bob, lean, _, _, _ = FRAME_KINEMATICS[frame]
    _, lag_lean, _, _, _ = FRAME_KINEMATICS[lag_frame]
    c = PixelCanvas()

    cx = 23 + lean
    ty = 33 + bob
    billow = [-2, -4, 1, -1][lag_frame] + lag_lean

    # Sweeping cape body behind shoulders (x: 4..24, y: 33..56)
    for y in range(ty + 1, 57):
        prog = (y - ty) / 24.0
        sway = int(round(billow * prog * 1.4 + math.sin(prog * 3.1 + lag_frame * 1.3) * 1.6))
        x_left = max(3, int(round(cx - 7 - prog * 9 + sway)))
        x_right = min(cx + 1, int(round(cx - 1 - prog * 1.5 + sway * 0.4)))
        for x in range(x_left, x_right + 1):
            # Vertical fabric fold shading across cape width
            u = (x - x_left) / max(1.0, float(x_right - x_left))
            fold = math.sin(u * math.pi * 2.5 + prog * 1.4)
            if y >= 55:
                col = G_DARK
            elif fold > 0.45 and y < 52:
                col = G_HI
            elif fold > -0.25:
                col = G_MID
            else:
                col = G_DARK
            # Specular shoulder rim highlight near top
            if y <= ty + 4 and u > 0.5:
                col = G_SPEC
            c.set(x, y, col)
        # Subtle hem scalloped trim
        if y == 54:
            for x in range(x_left + 1, x_right):
                if (x + frame) % 3 != 0:
                    c.set(x, y, G_HI)

    # Flowing layered scarf tail trailing from shoulder
    for i in range(11):
        t = i / 10.0
        sx = int(round(cx - 6 - t * 8 + billow * t))
        sy = int(round(ty + 1 + t * 8 + math.sin(t * 4.0 + lag_frame) * 1.5))
        c.rect(sx - 1, sy, sx + 1, sy + 2, G_MID if i < 7 else G_DARK)
        if i < 6:
            c.set(sx, sy, G_HI)

    # Collar wrap at neck base
    c.hline(cx - 6, cx + 4, ty, G_HI)
    c.hline(cx - 5, cx + 3, ty + 1, G_MID)
    c.hline(cx - 4, cx + 2, ty - 1, G_SPEC)

    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_legs(frame: int) -> Image.Image:
    """Sculpted trousers with knee folds & stride shading (4-tone grayscale ramp)."""
    bob, lean, stride, _, _ = FRAME_KINEMATICS[frame]
    c = PixelCanvas()

    l_x = 18 + lean - stride // 2
    r_x = 24 + lean + (stride + 1) // 2
    top_y = 45 + bob
    bot_y = 53

    # Waistband connecting legs
    c.rect(18 + lean, top_y, 28 + lean, top_y + 2, G_DARK)
    c.hline(19 + lean, 27 + lean, top_y + 1, G_MID)

    # Back leg (left)
    for y in range(top_y + 1, bot_y + 1):
        for x in range(l_x, l_x + 5):
            if y == top_y + 4:
                col = G_LINE  # Knee fold crease
            elif x == l_x:
                col = G_DARK
            elif x == l_x + 3:
                col = G_HI
            else:
                col = G_MID
            c.set(x, y, col)

    # Front leg (right, slightly brighter key-lit thigh)
    for y in range(top_y + 1, bot_y + 1):
        for x in range(r_x, r_x + 5):
            if y == top_y + 4 and x < r_x + 4:
                col = G_LINE  # Knee fold crease
            elif x == r_x:
                col = G_DARK
            elif x >= r_x + 3 and y < bot_y:
                col = G_SPEC if y < top_y + 4 else G_HI
            else:
                col = G_HI if x == r_x + 2 else G_MID
            c.set(x, y, col)

    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_feet(frame: int) -> Image.Image:
    """Thick cuffed adventurer boots with sole shadow & toe-cap highlight (4-tone grayscale ramp)."""
    _, lean, stride, _, _ = FRAME_KINEMATICS[frame]
    c = PixelCanvas()

    l_x = 17 + lean - stride // 2
    r_x = 24 + lean + (stride + 1) // 2

    def draw_boot(bx: int, is_front: bool) -> None:
        # Folded boot cuff (y: 52..54)
        c.rect(bx, 52, bx + 5, 54, G_MID)
        c.hline(bx + 1, bx + 4, 52, G_SPEC if is_front else G_HI)
        c.hline(bx, bx + 5, 54, G_LINE)
        # Boot shaft & vamp (y: 55..57)
        c.rect(bx, 55, bx + 6, 57, G_MID)
        c.vline(bx, 55, 57, G_DARK)
        # Sculpted toe highlight
        c.hline(bx + 3, bx + 5, 55, G_HI)
        c.set(bx + 4, 56, G_SPEC if is_front else G_HI)
        c.set(bx + 5, 56, G_HI)
        # Thick dark boot sole (y: 58)
        c.hline(bx, bx + 6, 58, G_DARK)

    draw_boot(l_x, False)
    draw_boot(r_x, True)
    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_torso_plate(frame: int) -> Image.Image:
    """
    Armored tunic with metallic pauldrons, chestplate bevel, leather cross-straps,
    twin waist belts, buckle & side pouches (4-tone grayscale ramp).
    """
    bob, lean, _, _, _ = FRAME_KINEMATICS[frame]
    c = PixelCanvas()
    cx = 23 + lean
    ty = 33 + bob

    # Main armored cuirass / tunic body (y: ty..ty+13)
    for y in range(ty + 1, ty + 14):
        hw = 7 if y < ty + 6 else (6 if y < ty + 11 else 7)
        for x in range(cx - hw, cx + hw + 1):
            if x <= cx - 5:
                col = G_DARK
            elif x >= cx + 4:
                col = G_DARK if y > ty + 9 else G_MID
            elif cx - 1 <= x <= cx + 3 and ty + 2 <= y <= ty + 6:
                col = G_SPEC if (y == ty + 3 and cx <= x <= cx + 2) else G_HI
            else:
                col = G_MID
            c.set(x, y, col)

    # Central chestplate vertical ridge & bevel highlight
    c.vline(cx + 1, ty + 2, ty + 9, G_SPEC)
    c.vline(cx, ty + 2, ty + 9, G_HI)
    # Interior structural plate seam
    c.hline(cx - 5, cx + 5, ty + 8, G_LINE)

    # Diagonal leather cross-strap across chest
    for i in range(9):
        sx = cx - 5 + i
        sy = ty + 2 + int(round(i * 0.78))
        c.set(sx, sy, G_LINE)
        c.set(sx + 1, sy, G_DARK)

    # Layered metallic shoulder pauldrons (left & right)
    # Back pauldron (left)
    c.rect(cx - 9, ty, cx - 5, ty + 4, G_MID)
    c.hline(cx - 8, cx - 5, ty, G_HI)
    c.hline(cx - 9, cx - 5, ty + 4, G_LINE)
    # Front pauldron (right — larger, bright specular bevel)
    c.rect(cx + 4, ty, cx + 9, ty + 5, G_MID)
    c.rect(cx + 5, ty, cx + 8, ty + 2, G_HI)
    c.hline(cx + 6, cx + 8, ty + 1, G_SPEC)
    c.hline(cx + 4, cx + 9, ty + 4, G_LINE)

    # Twin waist belts + bright metallic center buckle + side pouch
    c.hline(cx - 6, cx + 6, ty + 10, G_LINE)
    c.hline(cx - 6, cx + 6, ty + 11, G_DARK)
    c.hline(cx - 6, cx + 6, ty + 12, G_LINE)
    # Ornate center belt buckle
    c.rect(cx, ty + 10, cx + 2, ty + 12, G_SPEC)
    c.set(cx + 1, ty + 11, G_DARK)
    # Adventurer belt pouch on left hip
    c.rect(cx - 6, ty + 10, cx - 4, ty + 13, G_MID)
    c.hline(cx - 6, cx - 4, ty + 10, G_HI)
    # Tasset skirt hem below belt
    c.hline(cx - 5, cx + 5, ty + 13, G_MID)
    c.hline(cx - 2, cx + 3, ty + 13, G_HI)

    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_torso_robe(frame: int) -> Image.Image:
    """
    Arcane robe with high layered collar, embroidered V-trim, waist sash & flowing hem
    (4-tone grayscale ramp).
    """
    bob, lean, _, _, _ = FRAME_KINEMATICS[frame]
    c = PixelCanvas()
    cx = 23 + lean
    ty = 33 + bob

    # Flowing robe silhouette flaring slightly toward hem
    for y in range(ty + 1, ty + 16):
        flare = 0 if y < ty + 9 else (y - (ty + 8)) // 2
        hw = 6 + flare
        for x in range(cx - hw, cx + hw + 1):
            # Vertical fabric drape folds
            fold = ((x - cx) % 4 == 0) and y > ty + 8
            if fold or x <= cx - hw + 1:
                col = G_DARK
            elif cx - 1 <= x <= cx + 3 and y < ty + 9:
                col = G_HI
            elif x >= cx + hw - 1:
                col = G_DARK
            else:
                col = G_MID
            c.set(x, y, col)

    # High draped arcane collar & V-neck trim
    c.rect(cx - 7, ty, cx - 3, ty + 3, G_HI)
    c.rect(cx + 3, ty, cx + 7, ty + 3, G_SPEC)
    for i in range(6):
        c.set(cx - 3 + i // 2, ty + 2 + i, G_SPEC)
        c.set(cx + 4 - i // 2, ty + 2 + i, G_SPEC)

    # Ornate embroidered waist sash + hanging ribbon
    c.hline(cx - 6, cx + 6, ty + 9, G_LINE)
    c.hline(cx - 6, cx + 6, ty + 10, G_HI)
    c.hline(cx - 6, cx + 6, ty + 11, G_LINE)
    c.rect(cx, ty + 10, cx + 2, ty + 15, G_SPEC)
    c.vline(cx + 1, ty + 11, ty + 15, G_HI)

    # Embroidered bottom robe hem
    c.hline(cx - 8, cx + 8, ty + 15, G_HI)
    c.hline(cx - 6, cx + 6, ty + 14, G_LINE)

    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_hands(frame: int) -> Image.Image:
    """Detailed gloves/gauntlets with cuff trim aligned to hand sockets (4-tone grayscale ramp)."""
    _, _, _, fhand, bhand = FRAME_KINEMATICS[frame]
    c = PixelCanvas()

    # Back glove/gauntlet (left)
    bx, by = bhand
    c.rect(bx - 2, by - 2, bx + 1, by + 2, G_MID)
    c.hline(bx - 2, bx + 1, by - 2, G_HI)  # Cuff trim
    c.vline(bx - 2, by - 1, by + 2, G_DARK)
    c.set(bx, by, G_HI)

    # Front glove/gauntlet (right — key-lit)
    fx, fy = fhand
    c.rect(fx - 2, fy - 2, fx + 2, fy + 2, G_MID)
    c.hline(fx - 2, fx + 2, fy - 2, G_SPEC)  # Bright gauntlet cuff
    c.hline(fx - 2, fx + 2, fy - 1, G_LINE)
    c.rect(fx, fy, fx + 2, fy + 1, G_HI)
    c.set(fx + 1, fy, G_SPEC)

    c.apply_selout(SEL_OUT)
    return c.img


def build_layer_head(archetype: str) -> Image.Image:
    """
    5 detailed Hi-Bit headgear silhouettes (4-tone grayscale ramp) sitting naturally
    on top of the adventurer's hair/brows (y <= 22) so spiky bangs & expressive eyes
    ALWAYS remain crisp and visible underneath!
    """
    c = PixelCanvas()
    cx = 23
    top_y = 15  # Hair crown reference Y in f0

    if archetype == "helm":
        # Open-face knightly crest helm with metallic dome, brow guard & flowing plume
        for y in range(top_y - 4, top_y + 7):
            dy = (y - (top_y + 3)) / 7.5
            hw = math.sqrt(max(0.0, 1.0 - dy * dy)) * 8.8
            for x in range(int(round(cx - hw)), int(round(cx + hw + 1.5))):
                if y >= top_y + 4 and x > cx - 3:
                    continue  # Open visor cutout exposing bangs & eyes!
                if y <= top_y - 2:
                    col = G_SPEC if x >= cx - 1 else G_HI
                elif x <= cx - 5:
                    col = G_DARK
                elif cx - 1 <= x <= cx + 4:
                    col = G_HI
                else:
                    col = G_MID
                c.set(x, y, col)
        # Beveled brow guard rim
        c.hline(cx - 7, cx + 8, top_y + 3, G_SPEC)
        c.hline(cx - 7, cx + 8, top_y + 4, G_LINE)
        # Cheek guard plate on left side
        c.rect(cx - 8, top_y + 4, cx - 5, top_y + 10, G_MID)
        c.vline(cx - 6, top_y + 5, top_y + 9, G_HI)
        # Heroic crest plume sweeping back
        c.rect(cx - 4, top_y - 7, cx + 2, top_y - 4, G_HI)
        c.hline(cx - 3, cx + 1, top_y - 7, G_SPEC)
        c.rect(cx - 8, top_y - 6, cx - 4, top_y - 3, G_MID)
        c.set(cx - 9, top_y - 4, G_DARK)

    elif archetype == "hood":
        # Soft rounded draped adventurer hood/cowl framing top & back of head
        for y in range(top_y - 4, top_y + 13):
            if y < top_y + 3:
                dy = (y - (top_y + 2)) / 6.5
                hw = math.sqrt(max(0.0, 1.0 - dy * dy)) * 9.2
                for x in range(int(round(cx - hw - 0.5)), int(round(cx + hw + 1.0))):
                    col = G_HI if (y <= top_y - 1 and x >= cx - 2) else (G_DARK if x < cx - 5 else G_MID)
                    c.set(x, y, col)
            else:
                # Open front face cutout; hood drapes down left & back
                for x in range(cx - 10, cx - 4):
                    col = G_DARK if x < cx - 8 else (G_HI if x == cx - 5 else G_MID)
                    c.set(x, y, col)
                # Subtle right hood edge framing cheek
                if y < top_y + 9:
                    c.set(cx + 8, y, G_MID)
                    c.set(cx + 9, y, G_DARK)
        # Folded hood brow rim & pointed back tail
        c.hline(cx - 7, cx + 8, top_y + 2, G_SPEC)
        c.hline(cx - 7, cx + 8, top_y + 3, G_LINE)
        c.rect(cx - 11, top_y - 1, cx - 8, top_y + 3, G_DARK)
        c.set(cx - 12, top_y + 1, G_DARK)

    elif archetype == "chef":
        # Tall puffed pleated chef toque with crisp headband
        # Puffed crown lobes (y: top_y-10 .. top_y)
        c.ellipse(cx - 4, top_y - 5, 4.5, 4.5, G_MID)
        c.ellipse(cx + 4, top_y - 5, 4.5, 4.5, G_HI)
        c.ellipse(cx, top_y - 6, 5.5, 5.2, G_HI)
        c.ellipse(cx + 1, top_y - 7, 3.5, 3.0, G_SPEC)
        # Crisp vertical toque pleats
        for px in (cx - 4, cx, cx + 4):
            c.vline(px, top_y - 6, top_y - 1, G_LINE)
        # Headband sitting cleanly above bangs (y: top_y..top_y+3)
        c.rect(cx - 7, top_y, cx + 7, top_y + 3, G_MID)
        c.hline(cx - 6, cx + 6, top_y, G_HI)
        c.hline(cx - 7, cx + 7, top_y + 3, G_DARK)

    elif archetype == "crown":
        # Ornate royal circlet with 3 pointed spires & central gem bezel
        # Base circlet band sitting cleanly on forehead/hairline
        c.rect(cx - 7, top_y, cx + 7, top_y + 3, G_MID)
        c.hline(cx - 6, cx + 6, top_y + 1, G_HI)
        c.hline(cx - 7, cx + 7, top_y + 3, G_DARK)
        # Left spire
        c.rect(cx - 6, top_y - 4, cx - 4, top_y, G_MID)
        c.set(cx - 5, top_y - 5, G_HI)
        # Tall center spire
        c.rect(cx - 1, top_y - 6, cx + 2, top_y, G_HI)
        c.hline(cx, cx + 1, top_y - 7, G_SPEC)
        c.set(cx + 1, top_y - 5, G_SPEC)
        # Right spire
        c.rect(cx + 4, top_y - 4, cx + 6, top_y, G_HI)
        c.set(cx + 5, top_y - 5, G_SPEC)
        # Central gem bezel
        c.rect(cx, top_y + 1, cx + 1, top_y + 2, G_SPEC)

    else:  # "hat"
        # Wide-brimmed adventurer / wizard hat with tilted crown & band
        # Sweeping brim (y: top_y+1..top_y+3)
        c.rect(cx - 11, top_y + 1, cx + 11, top_y + 3, G_MID)
        c.hline(cx - 10, cx + 10, top_y + 1, G_HI)
        c.hline(cx - 11, cx + 11, top_y + 3, G_DARK)
        # Tilted pointed crown (y: top_y-8..top_y)
        for dy in range(9):
            y = top_y - dy
            w = max(1, int(round(7 - dy * 0.72)))
            shift = -int(round(dy * 0.35))
            for x in range(cx + shift - w, cx + shift + w + 1):
                col = G_SPEC if (x >= cx + shift + 1 and dy < 6) else (G_DARK if x <= cx + shift - w + 1 else G_MID)
                c.set(x, y, col)
        # Hatband & small buckle
        c.hline(cx - 7, cx + 6, top_y, G_LINE)
        c.rect(cx + 1, top_y - 1, cx + 3, top_y, G_SPEC)

    c.apply_selout(SEL_OUT)
    return c.img


def build_atlas() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    sprites: List[Tuple[str, Image.Image]] = []
    # 1. Base adventurer body (4 frames)
    for f in range(4):
        sprites.append((f"hero_base_f{f}", build_hero_base(f)))
    # 2. Flowing cape (4 frames, 1-frame follow-through lag)
    for f in range(4):
        sprites.append((f"layer_cape_f{f}", build_layer_cape(f)))
    # 3. Sculpted trousers (4 frames)
    for f in range(4):
        sprites.append((f"layer_legs_f{f}", build_layer_legs(f)))
    # 4. Cuffed boots (4 frames)
    for f in range(4):
        sprites.append((f"layer_feet_f{f}", build_layer_feet(f)))
    # 5. Torso silhouettes: plate & robe (4 frames each)
    for f in range(4):
        sprites.append((f"layer_torso_plate_f{f}", build_layer_torso_plate(f)))
    for f in range(4):
        sprites.append((f"layer_torso_robe_f{f}", build_layer_torso_robe(f)))
    # 6. Gloves / gauntlets (4 frames)
    for f in range(4):
        sprites.append((f"layer_hands_f{f}", build_layer_hands(f)))
    # 7. 5 Detailed Hi-Bit Headgear Silhouettes
    for arch in ("helm", "hood", "chef", "crown", "hat"):
        sprites.append((f"layer_head_{arch}", build_layer_head(arch)))

    # Pack cleanly into a tight power-of-two-friendly grid (8 cols x 5 rows -> 384x320 with 2px padding)
    pad = 2
    cols = 8
    rows = math.ceil(len(sprites) / cols)
    sheet_w = cols * (CELL_W + pad) + pad
    sheet_h = rows * (CELL_H + pad) + pad
    sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))

    frames_meta: Dict[str, Dict[str, float | int]] = {}
    for idx, (name, img) in enumerate(sprites):
        col = idx % cols
        row = idx // cols
        x = pad + col * (CELL_W + pad)
        y = pad + row * (CELL_H + pad)
        sheet.paste(img, (x, y))
        frames_meta[name] = {
            "x": x,
            "y": y,
            "w": CELL_W,
            "h": CELL_H,
            "anchorX": 0.5,
            "anchorY": 0.92,
        }

    manifest = {
        "id": "hero-paperdoll",
        "version": 1,
        "image": "hero-paperdoll.webp",
        "width": sheet_w,
        "height": sheet_h,
        "logicalWidth": 480,
        "logicalHeight": 270,
        "frames": frames_meta,
    }

    sheet.save(OUT_WEBP, format="WEBP", lossless=True, quality=100, method=6)
    OUT_JSON.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    webp_kb = os.path.getsize(OUT_WEBP) / 1024.0
    print(
        f"[build-hero-paperdoll] Generated {OUT_WEBP} ({sheet_w}x{sheet_h}, "
        f"{webp_kb:.1f} KB, {len(frames_meta)} frames) + {OUT_JSON}"
    )


if __name__ == "__main__":
    build_atlas()
