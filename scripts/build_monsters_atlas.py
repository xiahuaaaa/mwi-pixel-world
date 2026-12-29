#!/usr/bin/env python3
"""
Offline 105-Monster Hi-Bit Pixel Art Atlas Builder for MWI Pixel World (Phase 3, v0.6.0).

Generates:
  - assets/atlases/monsters.webp
  - assets/atlases/monsters.json

Behavior:
  1. Attempts to probe the official MWI combat_monsters_sprite SVG if reachable
     (3s timeout) when --fetch-svg is enabled or online.
  2. Uses a deterministic, high-craft Hi-Bit pixel art synthesizer for all 105
     canonical MWI monster slugs so builds are 100% reproducible even offline.
  3. Every frame uses unified pixel density (44x44 logical pixels, zero Mixels),
     Sel-out outlines, directional shading, emissive eyes/cores, and grounded
     anchors (anchorX=0.5, anchorY=0.92).
"""

from __future__ import annotations

import hashlib
import json
import math
import urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "atlases"
OUT_WEBP = OUT_DIR / "monsters.webp"
OUT_JSON = OUT_DIR / "monsters.json"

OFFICIAL_SVG_URL = (
    "https://www.milkywayidle.com/static/media/combat_monsters_sprite.cf594018.svg"
)

CELL_W = 44
CELL_H = 44
PAD = 2

# 105 Canonical MWI Monster Slugs across all 17 Combat Zones (12 normal + 5 dungeons) + Cow
# Format: (slug, archetype, primary_hex, secondary_hex, glow_hex, variant)
MONSTER_SPECS: list[tuple[str, str, str, str, str, int]] = [
    # --- 1. Smelly Planet (6) ---
    ("fly", "insect", "#5a6875", "#9fb8c9", "#d4ff4d", 0),
    ("jerry", "beast", "#8b6d5c", "#c9a88e", "#ffd166", 0),
    ("skunk", "beast", "#2c2f3b", "#e4e8f0", "#7cff6b", 1),
    ("porcupine", "beast", "#78553a", "#d9c2a3", "#ffaa44", 2),
    ("slimy", "slime", "#5ec956", "#a8f58c", "#d8ff7a", 0),
    ("cow", "cow", "#e8e4dc", "#3a3532", "#7ec8ff", 0),

    # --- 2. Swamp Planet (7) ---
    ("frog", "frog", "#4ea84b", "#9be378", "#ffe066", 0),
    ("snake", "serpent", "#4c8f44", "#8fd16a", "#ffea54", 0),
    ("swampy", "slime", "#3c7a57", "#6db57d", "#b5ff5c", 1),
    ("alligator", "beast", "#3c6e47", "#76a86c", "#ffd644", 3),
    ("venomous_frog", "frog", "#7b3fa8", "#c26ee8", "#8dff4d", 1),
    ("bog_monster", "golem", "#395942", "#658c58", "#9eff5e", 0),
    ("swamp_giant", "golem", "#2d4c3b", "#567d57", "#c4ff4d", 1),

    # --- 3. Aqua Planet (7) ---
    ("sea_snail", "slime", "#4d94c4", "#91d2f2", "#7efce0", 2),
    ("crab", "crab", "#d94e3b", "#ff8b6b", "#ffe26a", 0),
    ("aquahorse", "serpent", "#3c88c9", "#7dd4f5", "#b8ffff", 1),
    ("nom_nom", "crab", "#c95b7a", "#ff99b6", "#ffdf59", 1),
    ("turuto", "crab", "#398a6b", "#6ccfa2", "#7cf7ff", 2),
    ("marine_huntress", "knight", "#2e6d9e", "#6ec2eb", "#7fffe4", 0),
    ("leviathan", "dragon", "#1d5b8c", "#4db3e6", "#7efce0", 0),

    # --- 4. Jungle Planet (7) ---
    ("jungle_sprite", "wizard", "#45a654", "#9cf089", "#e0ff66", 0),
    ("myconid", "slime", "#b84f5c", "#f2a096", "#ffe382", 3),
    ("treant", "golem", "#5c422c", "#4b8c42", "#9eff6b", 2),
    ("centaur_archer", "knight", "#8c5b3c", "#d49b6a", "#8cff78", 1),
    ("luna_moth", "insect", "#7ab8d9", "#c9f2ff", "#99ffea", 1),
    ("panther", "beast", "#292738", "#4f4b6e", "#ffd24d", 4),
    ("ancient_treant", "golem", "#473322", "#3a7a3e", "#6eff8f", 3),

    # --- 5. Gobo Planet (7) ---
    ("gobo_stabby", "gobo", "#5b9e47", "#96d16b", "#ffd24d", 0),
    ("gobo_slashy", "gobo", "#4f8f42", "#88c45e", "#ff7755", 1),
    ("gobo_smashy", "gobo", "#63963c", "#a3cc66", "#ffaa44", 2),
    ("gobo_shooty", "gobo", "#4e8a52", "#84c77f", "#66e8ff", 3),
    ("gobo_boomy", "gobo", "#7c943b", "#c4d665", "#ff5533", 4),
    ("gobo_chieftain", "gobo", "#3e7835", "#d9a23b", "#ff4455", 5),
    ("gobo_ragpicker", "gobo", "#698a4a", "#a69c74", "#ffdd66", 6),

    # --- 6. Planet of the Eyes (6) ---
    ("eye", "eyeball", "#d9d6e8", "#5b7ee6", "#66e0ff", 0),
    ("eyes", "eyeball", "#c9c4e0", "#8c5be6", "#d47aff", 1),
    ("veyes", "eyeball", "#b8a8d9", "#c94b88", "#ff66aa", 2),
    ("the_watcher", "eyeball", "#8b72bd", "#e6496b", "#ffaa33", 3),
    ("abyssal_eye", "eyeball", "#4b3878", "#9c4de6", "#5ef2ff", 4),
    ("ocular_overlord", "eyeball", "#33265c", "#ff4d6d", "#ffe066", 5),

    # --- 7. Sorcerer's Tower (7) ---
    ("novice_sorcerer", "wizard", "#4559a8", "#8098eb", "#7ec8ff", 1),
    ("ice_sorcerer", "wizard", "#3b82b8", "#8cd4ff", "#c4f7ff", 2),
    ("flame_sorcerer", "wizard", "#a83b2e", "#f07c4a", "#ffdf59", 3),
    ("elementalist", "wizard", "#6b3fa8", "#b374eb", "#5ef2ff", 4),
    ("archmage", "wizard", "#392c7a", "#d9b44a", "#8cffea", 5),
    ("arcane_golem", "golem", "#493e7a", "#8b74cf", "#6be8ff", 4),
    ("crystal_elemental", "elemental", "#4da3d9", "#9ce4ff", "#ffffff", 0),

    # --- 8. Bear With It (6) ---
    ("black_bear", "bear", "#2c2b36", "#545266", "#ffb84d", 0),
    ("grizzly_bear", "bear", "#6e472f", "#a8744f", "#ffd166", 1),
    ("polar_bear", "bear", "#d6e2f0", "#ffffff", "#7ce8ff", 2),
    ("panda", "bear", "#e8ecf2", "#262833", "#7cff8a", 3),
    ("red_panda", "bear", "#b84e2c", "#e89254", "#ffe066", 4),
    ("ursa_major", "bear", "#39487a", "#7896e8", "#a8f0ff", 5),

    # --- 9. Golem Cave (7) ---
    ("magnetic_golem", "golem", "#465878", "#8ca6cc", "#4de8ff", 5),
    ("granite_golem", "golem", "#6b6661", "#a39c93", "#ffaa44", 6),
    ("stalactite_golem", "golem", "#4f6473", "#8cb2c4", "#7efce0", 7),
    ("obsidian_golem", "golem", "#2c2438", "#574870", "#d466ff", 8),
    ("crystal_colossus", "golem", "#3b76a8", "#85d2ff", "#b8ffff", 9),
    ("lava_golem", "golem", "#4a2a24", "#c94a24", "#ffcf40", 10),
    ("iron_golem", "golem", "#5c6673", "#9aa8b8", "#ff8844", 11),

    # --- 10. Twilight Zone (7) ---
    ("zombie", "undead", "#567354", "#84a67c", "#c8ff59", 0),
    ("vampire", "vampire", "#362238", "#8c263b", "#ff4d6d", 0),
    ("werewolf", "beast", "#4d4654", "#8a7f94", "#ff5e5e", 5),
    ("wraith", "undead", "#3a4566", "#7a94c9", "#6ef2ff", 1),
    ("banshee", "undead", "#4d386b", "#9a74cc", "#d48cff", 2),
    ("vampire_lord", "vampire", "#26162b", "#b82542", "#ff3b5c", 2),

    # --- 11. Infernal Abyss (7) ---
    ("imp", "demon", "#a8322c", "#e66449", "#ffe054", 0),
    ("hellhound", "beast", "#4d1f1f", "#b83b24", "#ffae33", 6),
    ("fiend", "demon", "#7a2233", "#c9424b", "#ff7744", 1),
    ("flame_elemental", "elemental", "#c9421c", "#ff9933", "#fff078", 1),
    ("abyssal_knight", "knight", "#331e2b", "#8a293b", "#ff5533", 2),
    ("balrog", "demon", "#451818", "#c9381e", "#ffcf40", 2),
    ("infernal_warlock", "wizard", "#471929", "#b8324a", "#ff8833", 6),

    # --- 12. Dragon Planet (7) ---
    ("green_dragon", "dragon", "#327a42", "#6bc46e", "#c4ff59", 1),
    ("blue_dragon", "dragon", "#29589e", "#62a4f0", "#7efce0", 2),
    ("red_dragon", "dragon", "#9e2929", "#e65c40", "#ffd147", 3),
    ("black_dragon", "dragon", "#262333", "#544c6e", "#c266ff", 4),
    ("frostfire_dragon", "dragon", "#3b6eb8", "#e8643b", "#8cf7ff", 5),
    ("elder_dragon", "dragon", "#54328c", "#9c66e6", "#ffd866", 6),
    ("ancient_dragon", "dragon", "#33225c", "#744ec2", "#66e8ff", 7),

    # --- 13. Chimerical Den (Dungeon - 5) ---
    ("butterjerry", "insect", "#d48f44", "#ffdb78", "#fff3a6", 2),
    ("jackalope", "beast", "#8c694a", "#d9b896", "#8aff9e", 7),
    ("dodocamel", "beast", "#b88a4d", "#e8c47a", "#7ec8ff", 8),
    ("manticore", "chimera", "#9e4b2c", "#e08448", "#ffdf59", 0),
    ("griffin", "chimera", "#c9963b", "#f5d782", "#7efce0", 1),

    # --- 14. Sinister Circus (Dungeon - 5) ---
    ("juggler", "clown", "#c93855", "#f5c242", "#66e8ff", 0),
    ("acrobat", "clown", "#5938a8", "#e05ca8", "#ffe066", 1),
    ("magician", "clown", "#2a2b4d", "#7a52cc", "#7efce0", 2),
    ("ringmaster", "clown", "#8f1d2c", "#e6b83b", "#ff5277", 3),
    ("wicked_clown", "clown", "#3a2247", "#d93654", "#8cff4d", 4),

    # --- 15. Enchanted Fortress (Dungeon - 5) ---
    ("enchanted_pawn", "knight", "#5b6c8c", "#9cb2d6", "#7ec8ff", 3),
    ("enchanted_rook", "golem", "#4c5b78", "#8ca0c4", "#66e8ff", 12),
    ("enchanted_knight", "knight", "#42568a", "#88a4e8", "#a8e6ff", 4),
    ("enchanted_bishop", "wizard", "#5c428a", "#a682e8", "#d49eff", 7),
    ("enchanted_queen", "knight", "#7a326b", "#e87cd2", "#ffd866", 5),

    # --- 16. Pirate Cove (Dungeon - 5) ---
    ("pirate_deckhand", "pirate", "#6e4b3a", "#b8865c", "#ffe066", 0),
    ("pirate_buccaneer", "pirate", "#7a2c38", "#c95b63", "#ffaa44", 1),
    ("pirate_cannoneer", "pirate", "#3e4659", "#8c96ab", "#ff6633", 2),
    ("pirate_first_mate", "pirate", "#2e4d5c", "#5fa3b8", "#7efce0", 3),
    ("pirate_captain", "pirate", "#241d33", "#b8293d", "#ffd24d", 4),

    # --- 17. Constellation Temple (Dungeon - 5) ---
    ("star_guardian", "celestial", "#39488a", "#7e9cf5", "#8cf7ff", 0),
    ("astral_sentinel", "celestial", "#4b388c", "#9e7ef5", "#ffd866", 1),
    ("nebula_weaver", "celestial", "#66328a", "#c974f0", "#7efce0", 2),
    ("solar_archon", "celestial", "#b86b24", "#ffc247", "#fff6a8", 3),
    ("celestial_sovereign", "celestial", "#2e3570", "#d4b24c", "#7efce0", 4),

    # --- 18. Shroud Labyrinth Exclusive Monsters (10) ---
    ("shadow_archer", "archer", "#261b3a", "#563b82", "#c866ff", 0),
    ("pyre_hunter", "archer", "#6e221a", "#d9572b", "#ffcf40", 1),
    ("frost_sniper", "archer", "#2a527a", "#8cd4ff", "#d4ffff", 2),
    ("siren", "siren", "#28668a", "#7a52cc", "#7efce0", 0),
    ("salamander", "salamander", "#5e1e18", "#e65c29", "#ffdf59", 0),
    ("dryad", "dryad", "#4a3828", "#3ea854", "#9eff6b", 0),
    ("giant_scorpion", "scorpion", "#282233", "#a8293b", "#ff5e6c", 0),
    ("giant_mantis", "mantis", "#2d7a42", "#6be078", "#d4ff66", 0),
    ("cyclops", "cyclops", "#6e655c", "#a39686", "#ff6644", 0),
    ("mimic", "mimic", "#6e4424", "#e6b83b", "#c852ff", 0),
]

assert len(MONSTER_SPECS) == 115, f"Expected exactly 115 monsters, got {len(MONSTER_SPECS)}"


def hex_to_rgba(h: str, a: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def shade(col: tuple[int, int, int, int], factor: float) -> tuple[int, int, int, int]:
    return (
        max(0, min(255, int(col[0] * factor))),
        max(0, min(255, int(col[1] * factor))),
        max(0, min(255, int(col[2] * factor))),
        col[3],
    )


def mix(
    c1: tuple[int, int, int, int], c2: tuple[int, int, int, int], t: float
) -> tuple[int, int, int, int]:
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t),
        255,
    )


class PixelCanvas:
    def __init__(self, w: int, h: int) -> None:
        self.w = w
        self.h = h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def set(self, x: int, y: int, col: tuple[int, int, int, int]) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[x, y] = col

    def get(self, x: int, y: int) -> tuple[int, int, int, int]:
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def rect(self, x: int, y: int, w: int, h: int, col: tuple[int, int, int, int]) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, col)

    def ellipse(
        self, cx: float, cy: float, rx: float, ry: float, col: tuple[int, int, int, int]
    ) -> None:
        for yy in range(int(cy - ry - 1), int(cy + ry + 2)):
            for xx in range(int(cx - rx - 1), int(cx + rx + 2)):
                dx = (xx + 0.5 - cx) / max(0.5, rx)
                dy = (yy + 0.5 - cy) / max(0.5, ry)
                if dx * dx + dy * dy <= 1.0:
                    self.set(xx, yy, col)

    def line(
        self, x0: int, y0: int, x1: int, y1: int, col: tuple[int, int, int, int]
    ) -> None:
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps + 1):
            t = i / steps
            self.set(round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t), col)

    def add_sel_out(self, outline_col: tuple[int, int, int, int]) -> None:
        """Apply crisp 1px Sel-out outline around opaque sprite silhouette."""
        to_outline: list[tuple[int, int]] = []
        for y in range(self.h):
            for x in range(self.w):
                if self.get(x, y)[3] == 0:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if self.get(nx, ny)[3] > 0:
                            to_outline.append((x, y))
                            break
        for x, y in to_outline:
            self.set(x, y, outline_col)

    def directional_shade(self, hi: tuple[int, int, int, int], lo: tuple[int, int, int, int]) -> None:
        """Subtle top-left specular & bottom-right shadow dithering for Hi-Bit depth."""
        for y in range(1, self.h - 1):
            for x in range(1, self.w - 1):
                c = self.get(x, y)
                if c[3] == 0:
                    continue
                if self.get(x, y - 1)[3] == 0 or self.get(x - 1, y)[3] == 0:
                    if (x + y) % 2 == 0:
                        self.set(x, y, mix(c, hi, 0.28))
                elif self.get(x, y + 1)[3] == 0:
                    self.set(x, y, mix(c, lo, 0.35))


def synthesize_monster(
    slug: str, archetype: str, p_hex: str, s_hex: str, g_hex: str, variant: int
) -> Image.Image:
    c = PixelCanvas(CELL_W, CELL_H)
    p = hex_to_rgba(p_hex)
    s = hex_to_rgba(s_hex)
    g = hex_to_rgba(g_hex)
    p_dark = shade(p, 0.62)
    p_hi = mix(p, (255, 255, 255, 255), 0.28)
    s_dark = shade(s, 0.68)
    outline = shade(p, 0.25)

    # Deterministic micro-seed per slug so every monster has unique silhouette detail
    h_val = int(hashlib.md5(slug.encode("utf-8")).hexdigest()[:8], 16)
    cx = CELL_W // 2

    if archetype == "golem":
        # Massive stony/crystalline torso + shoulders + fists + glowing core
        # Legs
        c.rect(cx - 9, 32, 6, 9, p_dark)
        c.rect(cx + 3, 32, 6, 9, p_dark)
        # Torso boulder
        c.ellipse(cx, 23, 12, 11, p)
        c.ellipse(cx - 2, 20, 8, 7, s)
        # Heavy shoulder pauldrons
        c.ellipse(cx - 12, 17, 6, 6, p_dark)
        c.ellipse(cx + 12, 17, 6, 6, p_dark)
        c.rect(cx - 16, 22, 5, 10, p)
        c.rect(cx + 11, 22, 5, 10, p)
        c.rect(cx - 17, 30, 6, 5, s_dark)
        c.rect(cx + 11, 30, 6, 5, s_dark)
        # Head block
        c.rect(cx - 6, 8, 12, 9, p)
        c.rect(cx - 5, 9, 10, 4, s)
        # Special golem features by slug
        if "magnetic" in slug:
            # Magnetic coil arcs + levitating iron shards
            c.rect(cx - 18, 9, 3, 6, g)
            c.rect(cx + 15, 9, 3, 6, g)
            c.line(cx - 15, 11, cx - 10, 14, g)
            c.line(cx + 15, 11, cx + 10, 14, g)
            c.rect(cx - 3, 21, 6, 5, g)
        elif "stalactite" in slug or "crystal" in slug:
            # Jagged crystal crown & shoulder spikes
            c.line(cx - 5, 8, cx - 7, 2, g)
            c.line(cx, 8, cx, 1, s)
            c.line(cx + 5, 8, cx + 7, 2, g)
            c.line(cx - 13, 12, cx - 16, 5, g)
            c.line(cx + 13, 12, cx + 16, 5, g)
            c.rect(cx - 2, 20, 4, 6, g)
        elif "granite" in slug:
            # Rugged stone crest + warm amber fissure core
            c.rect(cx - 8, 6, 16, 3, s_dark)
            c.rect(cx - 3, 21, 6, 4, g)
            c.line(cx - 6, 24, cx + 6, 20, g)
        else:
            c.rect(cx - 3, 21, 6, 4, g)
        # Glowing eyes
        c.rect(cx - 4, 12, 3, 2, g)
        c.rect(cx + 1, 12, 3, 2, g)

    elif archetype == "dragon":
        # Sweeping wings + horned head + serpentine neck + armored chest + tail
        # Wings
        for wy in range(8, 22):
            span = int(14 - abs(wy - 13) * 0.7)
            c.line(cx - 4, wy, cx - 4 - span, wy - 4, p_dark)
            c.line(cx + 4, wy, cx + 4 + span, wy - 4, p_dark)
        c.line(cx - 4, 12, cx - 18, 6, s)
        c.line(cx + 4, 12, cx + 18, 6, s)
        # Body & belly plates
        c.ellipse(cx, 27, 10, 9, p)
        c.ellipse(cx - 1, 28, 6, 6, s)
        # Tail
        c.line(cx + 8, 32, cx + 18, 36, p_dark)
        c.line(cx + 18, 36, cx + 15, 39, g)
        # Legs & claws
        c.rect(cx - 8, 34, 4, 7, p_dark)
        c.rect(cx + 4, 34, 4, 7, p_dark)
        # Neck & Head (facing left toward party!)
        c.rect(cx - 7, 14, 7, 9, p)
        c.ellipse(cx - 7, 12, 7, 5, p)
        c.rect(cx - 15, 11, 6, 4, s)  # Snout
        # Horns
        c.line(cx - 3, 8, cx + 2, 3, s)
        c.line(cx - 6, 8, cx - 2, 3, g)
        # Eye & chest core
        c.rect(cx - 10, 10, 2, 2, g)
        c.rect(cx - 2, 25, 4, 4, g)

    elif archetype == "slime":
        # Glossy dome + inner core + bounce base
        c.ellipse(cx, 29, 13, 10, p)
        c.ellipse(cx - 2, 26, 9, 6, s)
        c.rect(cx - 11, 35, 22, 4, p_dark)
        c.rect(cx - 6, 22, 4, 2, p_hi)
        # Eyes
        c.rect(cx - 6, 27, 3, 3, outline)
        c.rect(cx + 1, 27, 3, 3, outline)
        c.set(cx - 5, 27, g)
        c.set(cx + 2, 27, g)
        if variant == 3:  # Myconid mushroom cap
            c.ellipse(cx, 18, 14, 6, p)
            c.rect(cx - 6, 15, 3, 2, g)
            c.rect(cx + 3, 16, 3, 2, g)

    elif archetype == "eyeball":
        # Floating orb + sclera + vivid iris + trailing optic tendrils
        c.ellipse(cx, 20, 12, 12, p)
        c.ellipse(cx - 2, 20, 6, 7, s)
        c.ellipse(cx - 3, 20, 3, 4, outline)
        c.set(cx - 4, 18, g)
        c.set(cx - 2, 19, g)
        # Floating tendrils below
        for tx in (-8, -3, 3, 8):
            c.line(cx + tx, 31, cx + tx + ((tx + variant) % 3) - 1, 39, s_dark)
        if variant >= 2:
            # Extra mini eyes
            c.ellipse(cx - 13, 13, 4, 4, p)
            c.set(cx - 14, 13, g)
            c.ellipse(cx + 13, 14, 4, 4, p)
            c.set(cx + 12, 14, g)

    elif archetype == "gobo":
        # Pointy-eared goblin warrior with weapon
        c.rect(cx - 5, 33, 4, 8, p_dark)
        c.rect(cx + 1, 33, 4, 8, p_dark)
        c.ellipse(cx, 26, 7, 8, s_dark)  # Tunic
        c.ellipse(cx, 16, 7, 6, p)  # Head
        # Big pointy ears
        c.line(cx - 7, 15, cx - 14, 12, p)
        c.line(cx + 7, 15, cx + 14, 12, p)
        c.rect(cx - 4, 15, 2, 2, g)
        c.rect(cx + 1, 15, 2, 2, g)
        # Weapon held left
        c.line(cx - 9, 25, cx - 16, 15, s)
        c.rect(cx - 17, 13, 3, 4, g)

    elif archetype == "wizard":
        # Pointed wizard hat + flowing robe + glowing staff
        c.ellipse(cx, 31, 9, 10, p)
        c.rect(cx - 7, 36, 14, 5, p_dark)
        c.ellipse(cx, 19, 6, 5, s)
        # Pointed hat
        for hy in range(4, 15):
            w = max(1, (hy - 3) // 2 + 1)
            c.rect(cx - w, hy, w * 2, 1, p_dark)
        c.rect(cx - 10, 14, 20, 2, s)
        # Glowing eyes
        c.rect(cx - 3, 19, 2, 2, g)
        c.rect(cx + 1, 19, 2, 2, g)
        # Staff with glowing orb
        c.line(cx - 11, 14, cx - 11, 39, s_dark)
        c.ellipse(cx - 11, 12, 3, 3, g)

    elif archetype == "bear":
        # Hulking bear with rounded ears, snout, heavy paws
        c.rect(cx - 10, 33, 6, 8, p_dark)
        c.rect(cx + 4, 33, 6, 8, p_dark)
        c.ellipse(cx, 25, 12, 10, p)
        c.ellipse(cx - 1, 26, 7, 6, s)
        c.ellipse(cx - 2, 14, 8, 7, p)
        # Ears
        c.ellipse(cx - 8, 8, 3, 3, p_dark)
        c.ellipse(cx + 4, 8, 3, 3, p_dark)
        # Snout & eyes
        c.ellipse(cx - 6, 16, 4, 3, s)
        c.rect(cx - 6, 12, 2, 2, g)
        c.rect(cx - 1, 12, 2, 2, g)

    elif archetype == "crab":
        # Wide armored carapace + raised pincers + legs
        c.ellipse(cx, 27, 13, 8, p)
        c.ellipse(cx, 25, 9, 5, s)
        # Raised pincers
        c.line(cx - 10, 22, cx - 16, 14, p)
        c.ellipse(cx - 16, 13, 4, 4, s)
        c.line(cx + 10, 22, cx + 16, 14, p)
        c.ellipse(cx + 16, 13, 4, 4, s)
        # Legs
        for lx in (-11, -6, 6, 11):
            c.line(cx + lx, 33, cx + lx + (-2 if lx < 0 else 2), 39, p_dark)
        # Stalk eyes
        c.rect(cx - 5, 18, 2, 4, g)
        c.rect(cx + 3, 18, 2, 4, g)

    elif archetype == "frog":
        # Crouched amphibian + bulging top eyes
        c.ellipse(cx, 29, 12, 8, p)
        c.ellipse(cx - 2, 31, 8, 5, s)
        c.ellipse(cx - 5, 19, 4, 4, p)
        c.ellipse(cx + 3, 19, 4, 4, p)
        c.rect(cx - 6, 18, 2, 2, g)
        c.rect(cx + 2, 18, 2, 2, g)
        c.rect(cx - 12, 35, 6, 4, p_dark)
        c.rect(cx + 6, 35, 6, 4, p_dark)

    elif archetype == "serpent":
        # Coiled S-curve body + hooded head
        c.ellipse(cx + 2, 33, 12, 6, p_dark)
        c.ellipse(cx - 2, 26, 9, 6, p)
        c.ellipse(cx - 5, 16, 7, 5, s)
        c.rect(cx - 11, 15, 4, 3, p)
        c.rect(cx - 8, 14, 2, 2, g)
        c.line(cx - 13, 17, cx - 16, 18, g)  # Forked tongue

    elif archetype == "insect":
        # Translucent wings + segmented body + antennae
        c.ellipse(cx - 9, 16, 7, 4, s)
        c.ellipse(cx + 9, 16, 7, 4, s)
        c.ellipse(cx, 24, 7, 9, p)
        c.rect(cx - 5, 22, 10, 2, s_dark)
        c.rect(cx - 5, 27, 10, 2, s_dark)
        c.ellipse(cx - 2, 15, 5, 4, p_dark)
        c.rect(cx - 5, 14, 2, 2, g)
        c.rect(cx - 1, 14, 2, 2, g)
        c.line(cx - 3, 11, cx - 7, 6, g)
        c.line(cx + 1, 11, cx + 4, 6, g)

    elif archetype in ("vampire", "undead"):
        # High-collared cape + pale/spectral torso + glowing eyes
        c.ellipse(cx, 27, 11, 12, p_dark)
        c.ellipse(cx, 26, 7, 10, p)
        c.ellipse(cx, 14, 6, 6, s)
        # High collar
        c.line(cx - 8, 18, cx - 10, 10, s_dark)
        c.line(cx + 8, 18, cx + 10, 10, s_dark)
        c.rect(cx - 3, 13, 2, 2, g)
        c.rect(cx + 1, 13, 2, 2, g)
        c.rect(cx - 4, 37, 8, 3, p_dark)

    elif archetype == "demon":
        # Curved horns + bat wings + muscular fiery torso
        c.line(cx - 6, 10, cx - 12, 4, g)
        c.line(cx + 6, 10, cx + 12, 4, g)
        c.ellipse(cx - 12, 20, 6, 8, p_dark)
        c.ellipse(cx + 12, 20, 6, 8, p_dark)
        c.ellipse(cx, 25, 9, 10, p)
        c.ellipse(cx, 14, 7, 6, s)
        c.rect(cx - 4, 13, 2, 2, g)
        c.rect(cx + 1, 13, 2, 2, g)
        c.rect(cx - 7, 34, 5, 7, p_dark)
        c.rect(cx + 2, 34, 5, 7, p_dark)

    elif archetype == "chimera":
        # Winged lion/beast hybrid with mane and tail
        c.ellipse(cx + 4, 16, 10, 6, s)
        c.ellipse(cx, 27, 12, 8, p)
        c.ellipse(cx - 9, 18, 7, 7, s)  # Mane + head
        c.rect(cx - 12, 16, 2, 2, g)
        c.rect(cx - 8, 16, 2, 2, g)
        c.rect(cx - 9, 34, 4, 7, p_dark)
        c.rect(cx + 5, 34, 4, 7, p_dark)
        c.line(cx + 11, 26, cx + 18, 18, g)

    elif archetype == "clown":
        # Jester hat + ruff collar + colorful coat
        c.rect(cx - 6, 33, 4, 8, p_dark)
        c.rect(cx + 2, 33, 4, 8, p_dark)
        c.ellipse(cx, 25, 8, 9, p)
        c.rect(cx - 9, 18, 18, 3, s)  # Ruff collar
        c.ellipse(cx, 13, 6, 5, (242, 240, 248, 255))
        # Jester prongs
        c.line(cx - 4, 9, cx - 12, 5, p)
        c.line(cx + 4, 9, cx + 12, 5, s)
        c.rect(cx - 13, 4, 3, 3, g)
        c.rect(cx + 10, 4, 3, 3, g)
        c.rect(cx - 3, 12, 2, 2, g)
        c.rect(cx + 1, 12, 2, 2, g)

    elif archetype == "knight":
        # Armored helm + crest + shield + spear/sword
        c.rect(cx - 6, 33, 5, 8, p_dark)
        c.rect(cx + 1, 33, 5, 8, p_dark)
        c.ellipse(cx, 25, 9, 9, p)
        c.rect(cx - 6, 10, 12, 9, s)  # Helm
        c.rect(cx - 4, 14, 8, 2, g)  # Visor glow
        c.line(cx, 10, cx + 4, 4, g)  # Plume
        # Shield on left
        c.ellipse(cx - 10, 25, 5, 7, s)
        c.rect(cx - 11, 23, 2, 4, g)

    elif archetype == "pirate":
        # Tricorn hat + coat + cutlass
        c.rect(cx - 6, 33, 4, 8, p_dark)
        c.rect(cx + 2, 33, 4, 8, p_dark)
        c.ellipse(cx, 26, 8, 8, p)
        c.ellipse(cx, 15, 6, 5, s)
        # Tricorn hat
        c.rect(cx - 10, 9, 20, 3, p_dark)
        c.ellipse(cx, 8, 7, 3, p_dark)
        c.rect(cx - 2, 8, 4, 2, g)
        c.rect(cx - 3, 14, 2, 2, g)
        c.rect(cx + 1, 14, 2, 2, outline)  # Eyepatch!
        # Cutlass
        c.line(cx - 9, 26, cx - 17, 16, (220, 232, 245, 255))

    elif archetype == "celestial":
        # Radiant halo + floating angelic wings + armored star core
        c.ellipse(cx, 6, 8, 2, g)  # Halo
        c.ellipse(cx - 12, 20, 6, 10, s)
        c.ellipse(cx + 12, 20, 6, 10, s)
        c.ellipse(cx, 25, 8, 11, p)
        c.ellipse(cx, 14, 5, 5, s)
        c.rect(cx - 3, 13, 2, 2, g)
        c.rect(cx + 1, 13, 2, 2, g)
        c.rect(cx - 2, 23, 4, 5, g)

    elif archetype == "elemental":
        # Swirling energy vortex + floating core + orbiting shards
        c.ellipse(cx, 22, 10, 12, p)
        c.ellipse(cx, 20, 6, 7, s)
        c.ellipse(cx, 19, 3, 3, g)
        c.ellipse(cx, 35, 6, 3, s_dark)
        c.rect(cx - 15, 16, 4, 4, g)
        c.rect(cx + 11, 24, 4, 4, g)

    elif archetype == "cow":
        # Classic MWI cow with spots & horns
        c.ellipse(cx + 1, 27, 12, 8, p)
        c.ellipse(cx + 3, 25, 5, 4, s)
        c.ellipse(cx - 10, 20, 6, 5, p)
        c.rect(cx - 15, 21, 4, 3, (240, 178, 186, 255))
        c.line(cx - 10, 15, cx - 12, 11, g)
        c.line(cx - 7, 15, cx - 5, 11, g)
        c.rect(cx - 8, 34, 3, 7, s)
        c.rect(cx + 6, 34, 3, 7, s)
        c.set(cx - 12, 19, outline)

    elif archetype == "archer":
        # Hooded Labyrinth ranger / pyre hunter / frost sniper with glowing bow or crossbow
        # Cloak & boots
        c.rect(cx - 5, 33, 4, 8, p_dark)
        c.rect(cx + 2, 33, 4, 8, p_dark)
        c.ellipse(cx + 1, 26, 8, 9, p)
        c.rect(cx + 4, 18, 6, 15, s_dark)  # Flowing mantle/quiver
        c.line(cx + 6, 15, cx + 10, 11, g)  # Arrow fletching in quiver
        # Deep pointed hood & glowing eyes
        c.ellipse(cx, 14, 7, 6, p)
        c.rect(cx - 5, 12, 9, 5, outline)  # Shadowed hood interior
        c.rect(cx - 4, 14, 2, 2, g)  # Left eye
        c.rect(cx, 14, 2, 2, g)  # Right eye
        c.line(cx + 4, 10, cx + 8, 12, s)  # Hood peak
        if variant == 2:
            # Frost Sniper: horizontal frost crossbow
            c.rect(cx - 16, 22, 12, 3, s)
            c.line(cx - 13, 17, cx - 13, 29, g)
            c.line(cx - 13, 17, cx - 7, 23, (220, 245, 255, 255))
            c.line(cx - 13, 29, cx - 7, 23, (220, 245, 255, 255))
            c.rect(cx - 18, 22, 4, 2, g)  # Frost bolt tip
        else:
            # Shadow Archer / Pyre Hunter: tall recurve energy bow
            c.line(cx - 12, 11, cx - 16, 22, s)
            c.line(cx - 16, 22, cx - 12, 33, s)
            c.line(cx - 12, 12, cx - 11, 32, (230, 235, 255, 255))  # Bowstring
            c.line(cx - 17, 22, cx - 8, 22, g)  # Nocked glowing arrow
            c.rect(cx - 18, 21, 3, 3, g)  # Glowing arrowhead
            if variant == 1:
                # Pyre Hunter flame crest
                c.rect(cx - 2, 7, 4, 3, g)
                c.rect(cx - 15, 19, 3, 2, g)

    elif archetype == "siren":
        # Aquatic cyan-violet siren with flowing hair, fin tail & water aura
        # Swirling water aura base
        c.ellipse(cx, 36, 13, 4, (56, 178, 224, 255))
        c.ellipse(cx + 2, 34, 9, 5, p)
        c.line(cx + 8, 35, cx + 15, 30, g)  # Tail fin
        c.line(cx + 8, 36, cx + 15, 39, g)
        # Torso & flowing violet-cyan hair
        c.ellipse(cx, 25, 6, 8, p)
        c.ellipse(cx + 5, 19, 6, 9, s)  # Swept hair
        c.ellipse(cx - 4, 18, 4, 7, s)
        # Head & luminous eyes
        c.ellipse(cx, 14, 5, 5, (190, 236, 248, 255))
        c.rect(cx - 3, 13, 2, 2, g)
        c.rect(cx + 1, 13, 2, 2, g)
        # Aquatic orb in hand
        c.ellipse(cx - 11, 22, 4, 4, g)
        c.set(cx - 12, 21, (255, 255, 255, 255))

    elif archetype == "salamander":
        # Magma-striped fiery salamander
        # Curled flame tail
        c.line(cx + 9, 32, cx + 17, 26, p)
        c.line(cx + 17, 26, cx + 15, 19, s)
        c.rect(cx + 14, 16, 4, 4, g)  # Tail flame
        # Body & magma dorsal stripes
        c.ellipse(cx + 1, 29, 12, 7, p)
        c.rect(cx - 4, 24, 3, 4, s)
        c.rect(cx + 2, 24, 3, 4, s)
        c.rect(cx + 7, 25, 3, 3, g)
        # Head & fiery crest
        c.ellipse(cx - 10, 23, 7, 5, p)
        c.rect(cx - 14, 21, 2, 2, g)
        c.rect(cx - 9, 21, 2, 2, g)
        c.line(cx - 10, 18, cx - 7, 14, g)
        # Four clawed legs
        c.rect(cx - 9, 34, 4, 6, p_dark)
        c.rect(cx + 4, 34, 4, 6, p_dark)
        c.rect(cx - 10, 39, 3, 2, s)
        c.rect(cx + 3, 39, 3, 2, s)

    elif archetype == "dryad":
        # Emerald bark & glowing leaf nature spirit
        # Rooted skirt & bark torso
        c.ellipse(cx, 35, 10, 6, p_dark)
        c.ellipse(cx, 25, 6, 9, p)
        c.rect(cx - 2, 22, 4, 5, g)  # Glowing heartwood core
        # Antler-like leafy crown
        c.ellipse(cx, 12, 11, 7, s)
        c.ellipse(cx - 7, 15, 5, 5, s)
        c.ellipse(cx + 7, 15, 5, 5, s)
        c.rect(cx - 8, 9, 3, 3, g)
        c.rect(cx + 5, 10, 3, 3, g)
        # Face inside bark hood
        c.ellipse(cx, 15, 5, 4, p)
        c.rect(cx - 3, 14, 2, 2, g)
        c.rect(cx + 1, 14, 2, 2, g)
        # Vine arms
        c.line(cx - 6, 23, cx - 14, 28, s)
        c.line(cx + 6, 23, cx + 13, 28, s)

    elif archetype == "scorpion":
        # Armored obsidian/crimson giant scorpion with raised stinger
        # Segmented armored body
        c.ellipse(cx, 30, 11, 6, p)
        c.rect(cx - 6, 27, 12, 2, s)  # Crimson carapace bands
        c.rect(cx - 4, 31, 8, 2, s)
        # Legs
        for lx in (-8, -3, 2, 7):
            c.line(cx + lx, 34, cx + lx - 2, 40, p_dark)
        # Raised segmented tail curving overhead with glowing stinger
        c.ellipse(cx + 11, 26, 4, 4, p)
        c.ellipse(cx + 12, 19, 4, 4, s)
        c.ellipse(cx + 8, 12, 4, 3, p)
        c.line(cx + 5, 11, cx - 2, 12, g)  # Venom stinger tip
        c.rect(cx - 4, 11, 3, 3, g)
        # Giant front pincers
        c.line(cx - 9, 28, cx - 15, 22, s)
        c.ellipse(cx - 16, 20, 4, 3, s)
        c.rect(cx - 19, 19, 3, 2, g)
        c.rect(cx - 9, 27, 2, 2, g)  # Glowing eye

    elif archetype == "mantis":
        # Emerald razor-scythe giant mantis
        # Upright thorax & abdomen
        c.ellipse(cx + 5, 31, 7, 6, p)
        c.line(cx + 1, 28, cx - 3, 18, s)
        c.ellipse(cx - 2, 22, 4, 7, p)
        # Triangular mantis head & large glowing compound eyes
        c.ellipse(cx - 5, 13, 5, 4, s)
        c.rect(cx - 9, 11, 3, 3, g)
        c.rect(cx - 4, 11, 3, 3, g)
        c.line(cx - 6, 9, cx - 11, 5, s)  # Antennae
        c.line(cx - 4, 9, cx - 1, 5, s)
        # Twin razor-scythe forelegs
        c.line(cx - 4, 19, cx - 13, 17, s)
        c.line(cx - 13, 17, cx - 17, 27, g)  # Scythe blade 1
        c.line(cx - 1, 20, cx - 9, 21, s)
        c.line(cx - 9, 21, cx - 12, 31, g)  # Scythe blade 2
        # Hind legs
        c.line(cx + 3, 35, cx - 2, 41, p_dark)
        c.line(cx + 8, 35, cx + 13, 41, p_dark)

    elif archetype == "cyclops":
        # Towering one-eyed stone-club giant
        # Heavy legs & torso
        c.rect(cx - 8, 32, 6, 9, p_dark)
        c.rect(cx + 2, 32, 6, 9, p_dark)
        c.ellipse(cx, 23, 11, 11, p)
        c.rect(cx - 9, 29, 18, 4, (90, 58, 38, 255))  # Leather belt
        # Broad head with single huge glowing cyclops eye
        c.ellipse(cx, 11, 7, 6, s)
        c.ellipse(cx - 1, 11, 4, 3, (245, 245, 250, 255))  # Sclera
        c.rect(cx - 2, 10, 3, 3, g)  # Glowing single iris
        # Massive stone club held on left
        c.line(cx - 10, 24, cx - 16, 13, (96, 92, 104, 255))
        c.ellipse(cx - 16, 11, 4, 5, (124, 118, 132, 255))
        c.rect(cx - 18, 9, 2, 2, (200, 198, 212, 255))

    elif archetype == "mimic":
        # Toothed wooden & gold-trimmed monster chest with glowing eyes & purple tongue!
        # Lower chest box
        c.rect(cx - 13, 25, 26, 14, p)
        c.rect(cx - 13, 25, 26, 2, s)  # Gold rim
        c.rect(cx - 13, 37, 26, 2, s)
        c.rect(cx - 13, 25, 2, 14, s)
        c.rect(cx + 11, 25, 2, 14, s)
        c.rect(cx - 2, 29, 4, 5, s)  # Gold lock plate
        # Hinged open lid tilted back
        c.rect(cx - 13, 11, 26, 8, p)
        c.rect(cx - 13, 11, 26, 2, s)
        c.rect(cx - 13, 11, 2, 8, s)
        c.rect(cx + 11, 11, 2, 8, s)
        # Dark gaping maw + glowing eyes inside
        c.rect(cx - 11, 18, 22, 8, (24, 12, 32, 255))
        c.rect(cx - 7, 14, 3, 3, (255, 220, 70, 255))  # Glowing mimic eyes
        c.rect(cx + 4, 14, 3, 3, (255, 220, 70, 255))
        # Sharp white teeth along upper & lower jaw
        for tx in range(cx - 10, cx + 10, 4):
            c.rect(tx, 19, 2, 3, (246, 244, 238, 255))
            c.rect(tx + 1, 23, 2, 2, (246, 244, 238, 255))
        # Lolling purple tongue!
        c.ellipse(cx - 1, 26, 5, 3, g)
        c.ellipse(cx - 4, 29, 4, 3, g)
        c.line(cx - 2, 25, cx - 5, 30, (255, 160, 255, 255))

    else:  # beast
        c.ellipse(cx + 1, 27, 12, 8, p)
        c.ellipse(cx - 9, 20, 7, 6, s)
        c.rect(cx - 12, 18, 2, 2, g)
        c.rect(cx - 8, 18, 2, 2, g)
        c.rect(cx - 8, 34, 4, 7, p_dark)
        c.rect(cx + 5, 34, 4, 7, p_dark)
        c.line(cx + 12, 25, cx + 17, 21, s)

    # Subtle deterministic variation accent so every one of 105 slugs is unique
    if (h_val & 1) == 1:
        c.set(cx, 24, g)
    c.directional_shade(p_hi, p_dark)
    c.add_sel_out(outline)
    return c.img


def probe_official_svg() -> bool:
    """Non-blocking probe of official MWI monster SVG (strictly optional)."""
    try:
        req = urllib.request.Request(
            OFFICIAL_SVG_URL,
            method="HEAD",
            headers={"User-Agent": "mwi-pixel-world-atlas-builder/0.6.0"},
        )
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            return resp.status == 200
    except Exception:
        return False


def build_monsters_atlas() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    svg_reachable = probe_official_svg()

    cols = 11
    rows = math.ceil(len(MONSTER_SPECS) / cols)
    stride_x = CELL_W + PAD
    stride_y = CELL_H + PAD

    # Power-of-two atlas dimensions: 11 * 46 = 506 -> 512, 10 * 46 = 460 -> 512
    atlas_w = 512
    atlas_h = 512
    assert cols * stride_x + PAD <= atlas_w
    assert rows * stride_y + PAD <= atlas_h

    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames: dict[str, dict[str, float | int]] = {}

    for idx, (slug, archetype, p_hex, s_hex, g_hex, variant) in enumerate(MONSTER_SPECS):
        col = idx % cols
        row = idx // cols
        x = PAD + col * stride_x
        y = PAD + row * stride_y

        sprite = synthesize_monster(slug, archetype, p_hex, s_hex, g_hex, variant)
        sheet.paste(sprite, (x, y))
        frames[slug] = {
            "x": x,
            "y": y,
            "w": CELL_W,
            "h": CELL_H,
            "anchorX": 0.5,
            "anchorY": 0.92,
        }

    # Add a 4x4 white_px utility frame in the remaining bottom-right corner
    wx = atlas_w - 8
    wy = atlas_h - 8
    for yy in range(wy, wy + 4):
        for xx in range(wx, wx + 4):
            sheet.putpixel((xx, yy), (255, 255, 255, 255))
    frames["white_px"] = {
        "x": wx,
        "y": wy,
        "w": 4,
        "h": 4,
        "anchorX": 0.0,
        "anchorY": 0.0,
    }

    sheet.save(OUT_WEBP, format="WEBP", lossless=True, quality=100, method=6)

    manifest = {
        "id": "monsters",
        "version": 2,
        "image": "monsters.webp",
        "width": atlas_w,
        "height": atlas_h,
        "logicalWidth": 480,
        "logicalHeight": 270,
        "monsterCount": len(MONSTER_SPECS),
        "svgProbed": svg_reachable,
        "frames": frames,
    }
    OUT_JSON.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    size_kb = OUT_WEBP.stat().st_size / 1024.0
    print(
        f"[build_monsters_atlas] Built {OUT_WEBP.name} ({atlas_w}x{atlas_h}, "
        f"{len(MONSTER_SPECS)} monsters, {size_kb:.1f} KB, svgProbed={svg_reachable})"
    )


if __name__ == "__main__":
    build_monsters_atlas()
