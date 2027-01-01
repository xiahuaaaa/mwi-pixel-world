/**
 * v0.13.0: Hi-Bit 48x64 Pre-Baked Multi-Layer Paper-Doll Hero Renderer,
 * 3-Stop Color-Ramp Equipment Shading, Choreography Hand Sockets & +7/+12/+16 Enhancement Aura.
 *
 * Exact back-to-front Z-order:
 *   1. back        (flowing shoulder scarf + billowing cape, 1-frame follow-through lag, 3-stop ramp)
 *   2. base_body   (pre-baked 48x64 JRPG adventurer base body: silver-white hair, expressive eyes, peach skin)
 *   3. legs        (sculpted trousers with knee folds, 3-stop ramp)
 *   4. feet        (thick cuffed adventurer boots, 3-stop ramp)
 *   5. body        (armored plate tunic with pauldrons/belts OR arcane robe with sash, 3-stop ramp)
 *   6. hands       (cuffed gloves/gauntlets aligned to hand sockets, 3-stop ramp)
 *   7. head        (5 detailed Hi-Bit headgear silhouettes sitting above hair bangs & eyes, 3-stop ramp)
 *   8. hand_items  (real 24x24 pixelized official item sprites for main_hand / activeToolHrid & off_hand)
 */

import type { AvatarPixelAtlas } from '../assets/avatar-pixel-atlas.ts';
import {
  normalizeItemSlug,
  type ItemPalette,
  type ItemPixelAtlas,
  type RgbTuple,
} from '../assets/item-pixel-atlas.ts';
import type { EquipmentSlotId, EquipmentState, EquippedItemEntry } from '../core/state-mirror.ts';
import type { AppearanceMode } from '../core/storage.ts';
import type { ColorRampStops, WebGL2SpriteBatcher } from '../render/webgl2-batcher.ts';
import type { SecondaryAtlasBinding } from './scene-registry.ts';
import {
  computeActionCycle,
  sampleChoreographyPose,
  type SkillChoreographyId,
} from './skilling-choreography.ts';

export type PaperDollLayerId =
  | 'back'
  | 'base_body'
  | 'legs'
  | 'feet'
  | 'body'
  | 'hands'
  | 'head'
  | 'hand_items';

export const PAPER_DOLL_LAYER_ORDER: readonly PaperDollLayerId[] = Object.freeze([
  'back',
  'base_body',
  'legs',
  'feet',
  'body',
  'hands',
  'head',
  'hand_items',
]);

export type HeadArchetype = 'chef' | 'hood' | 'helm' | 'crown' | 'hat';
export type TorsoArchetype = 'plate' | 'robe';
export type EnhancementAuraTier = 'none' | 'azure' | 'golden' | 'prismatic';
export type WeaponEnhancementTier = 'none' | 'glow' | 'sparks' | 'wisps' | 'flames';
export type WeaponCategory =
  | 'sword'
  | 'dagger'
  | 'axe'
  | 'mace'
  | 'spear'
  | 'bow'
  | 'crossbow'
  | 'staff'
  | 'wand'
  | 'tool';
export type OffHandMode = 'back_quiver' | 'shield' | 'floating_tome' | 'offhand_blade';
export type ThreeStopColorRamp = ColorRampStops;

export interface WeaponMountSpec {
  readonly category: WeaponCategory;
  /** Whether the raw MWI icon needs horizontal flip to face right (toward enemies). */
  readonly flipX: boolean;
  /** Normalized grip pivot X in [0..1] for right-facing orientation. */
  readonly pivotX: number;
  /** Normalized grip pivot Y in [0..1]. */
  readonly pivotY: number;
  /** Resting mount angle in radians (screen Y-down, clockwise positive). */
  readonly baseAngle: number;
  /** Windup anticipation angle offset (radians, keyframe 1). */
  readonly windupAngle: number;
  /** Strike lunge angle offset (radians, keyframe 2). */
  readonly strikeAngle: number;
  /** Follow-through angle offset (radians, keyframe 3). */
  readonly followAngle: number;
  /** Render pixel size (logical px). */
  readonly size: number;
  /** Weapon VFX anchor offset from hand socket (right-facing, logical px). */
  readonly vfxOffsetX: number;
  readonly vfxOffsetY: number;
}

export const WEAPON_MOUNT_TABLE: Readonly<Record<WeaponCategory, WeaponMountSpec>> = Object.freeze({
  sword: Object.freeze({
    category: 'sword', flipX: false, pivotX: 0.24, pivotY: 0.78,
    baseAngle: -0.22, windupAngle: -0.78, strikeAngle: 0.92, followAngle: 0.36,
    size: 20, vfxOffsetX: 6, vfxOffsetY: -6,
  }),
  dagger: Object.freeze({
    category: 'dagger', flipX: false, pivotX: 0.26, pivotY: 0.76,
    baseAngle: 0.14, windupAngle: -0.52, strikeAngle: 0.74, followAngle: 0.28,
    size: 16, vfxOffsetX: 5, vfxOffsetY: -3,
  }),
  axe: Object.freeze({
    category: 'axe', flipX: false, pivotX: 0.26, pivotY: 0.80,
    baseAngle: -0.18, windupAngle: -0.96, strikeAngle: 1.08, followAngle: 0.44,
    size: 20, vfxOffsetX: 6, vfxOffsetY: -7,
  }),
  mace: Object.freeze({
    category: 'mace', flipX: false, pivotX: 0.26, pivotY: 0.80,
    baseAngle: -0.16, windupAngle: -0.92, strikeAngle: 1.04, followAngle: 0.42,
    size: 20, vfxOffsetX: 6, vfxOffsetY: -7,
  }),
  spear: Object.freeze({
    category: 'spear', flipX: false, pivotX: 0.30, pivotY: 0.74,
    baseAngle: 0.32, windupAngle: -0.26, strikeAngle: 0.62, followAngle: 0.22,
    size: 22, vfxOffsetX: 9, vfxOffsetY: -4,
  }),
  bow: Object.freeze({
    category: 'bow', flipX: false, pivotX: 0.46, pivotY: 0.52,
    baseAngle: 0.06, windupAngle: -0.20, strikeAngle: 0.14, followAngle: 0.06,
    size: 20, vfxOffsetX: 4, vfxOffsetY: -2,
  }),
  crossbow: Object.freeze({
    category: 'crossbow', flipX: false, pivotX: 0.34, pivotY: 0.62,
    baseAngle: 0.02, windupAngle: -0.12, strikeAngle: 0.10, followAngle: 0.04,
    size: 18, vfxOffsetX: 5, vfxOffsetY: -2,
  }),
  staff: Object.freeze({
    category: 'staff', flipX: false, pivotX: 0.32, pivotY: 0.76,
    baseAngle: -0.14, windupAngle: -0.44, strikeAngle: 0.46, followAngle: 0.16,
    size: 22, vfxOffsetX: 6, vfxOffsetY: -9,
  }),
  wand: Object.freeze({
    category: 'wand', flipX: false, pivotX: 0.24, pivotY: 0.78,
    baseAngle: -0.10, windupAngle: -0.40, strikeAngle: 0.52, followAngle: 0.18,
    size: 17, vfxOffsetX: 6, vfxOffsetY: -6,
  }),
  tool: Object.freeze({
    category: 'tool', flipX: false, pivotX: 0.30, pivotY: 0.76,
    baseAngle: -0.12, windupAngle: -0.64, strikeAngle: 0.72, followAngle: 0.24,
    size: 18, vfxOffsetX: 5, vfxOffsetY: -5,
  }),
});

export interface CosmeticHandSocket {
  readonly frontHandX: number;
  readonly frontHandY: number;
  readonly backHandX: number;
  readonly backHandY: number;
  readonly backQuiverX: number;
  readonly backQuiverY: number;
  readonly shieldX: number;
  readonly shieldY: number;
  readonly tomeX: number;
  readonly tomeY: number;
}

/**
 * Dedicated hand & off-hand sockets tuned for official 48x64 MWI cosmetic avatars
 * (frog/mermaid/cow/santa outfits where arms sit lower & wider than `hero-paperdoll`).
 */
export const COSMETIC_HAND_SOCKETS: readonly [
  CosmeticHandSocket,
  CosmeticHandSocket,
  CosmeticHandSocket,
  CosmeticHandSocket,
] = Object.freeze([
  Object.freeze({ frontHandX: 14, frontHandY: -14, backHandX: -13, backHandY: -14, backQuiverX: -10, backQuiverY: -24, shieldX: 12, shieldY: -13, tomeX: -15, tomeY: -22 }),
  Object.freeze({ frontHandX: 11, frontHandY: -19, backHandX: -14, backHandY: -16, backQuiverX: -11, backQuiverY: -25, shieldX: 10, shieldY: -15, tomeX: -16, tomeY: -24 }),
  Object.freeze({ frontHandX: 17, frontHandY: -13, backHandX: -11, backHandY: -15, backQuiverX: -9, backQuiverY: -23, shieldX: 14, shieldY: -12, tomeX: -13, tomeY: -21 }),
  Object.freeze({ frontHandX: 15, frontHandY: -12, backHandX: -12, backHandY: -14, backQuiverX: -10, backQuiverY: -24, shieldX: 13, shieldY: -13, tomeX: -14, tomeY: -22 }),
]);

export interface PaperDollLayerSpec {
  readonly id: PaperDollLayerId;
  readonly zIndex: number;
  readonly itemHrid: string | null;
  readonly enhancementLevel: number;
}

export interface PaperDollFrameKinematics {
  readonly headDx: number;
  readonly headDy: number;
  readonly frontHandX: number;
  readonly frontHandY: number;
  readonly backHandX: number;
  readonly backHandY: number;
}

/**
 * Exact per-frame head-tracking & hand-socket offsets relative to the 48x64 cell foot anchor (24, 59),
 * synchronized 1:1 with `scripts/build_hero_paperdoll_atlas.py`.
 */
export const PAPER_DOLL_FRAME_KINEMATICS: readonly [
  PaperDollFrameKinematics,
  PaperDollFrameKinematics,
  PaperDollFrameKinematics,
  PaperDollFrameKinematics,
] = Object.freeze([
  Object.freeze({ headDx: 0, headDy: 0, frontHandX: 8, frontHandY: -18, backHandX: -9, backHandY: -18 }),
  Object.freeze({ headDx: -1, headDy: -1, frontHandX: 5, frontHandY: -25, backHandX: -10, backHandY: -20 }),
  Object.freeze({ headDx: 2, headDy: 1, frontHandX: 12, frontHandY: -17, backHandX: -7, backHandY: -19 }),
  Object.freeze({ headDx: 1, headDy: 0, frontHandX: 10, frontHandY: -16, backHandX: -8, backHandY: -18 }),
]);

export interface PaperDollRenderOptions {
  readonly x: number;
  readonly y: number;
  readonly elapsed: number;
  readonly equipment: EquipmentState | null | undefined;
  readonly itemAtlas: ItemPixelAtlas | null | undefined;
  /** Shared pre-baked 48x64 Hi-Bit Paper-Doll atlas binding (`hero-paperdoll:v1`). */
  readonly paperDollAtlas?: SecondaryAtlasBinding | null;
  /** Skill-specific choreography driving pose, hand socket arc & cape follow-through. */
  readonly choreography?: SkillChoreographyId;
  /** Optional explicit keyframe index [0..3] from scene choreography. */
  readonly frameIndex?: 0 | 1 | 2 | 3;
  /** Active skilling tool HRID (overrides main_hand when skilling). */
  readonly activeToolHrid?: string | null;
  /** Swing/attack/work animation phase [0..1] for hand socket motion. */
  readonly swingPhase?: number;
  /** True when hero is actively working or attacking. */
  readonly isActing?: boolean;
  /** Optional vertical scale (e.g. downed ally in combat = 0.72). */
  readonly scaleY?: number;
  /** Optional hit-flash / damage multiplier (default 1.0). */
  readonly flash?: number;
  /** Optional alpha (default 1.0). */
  readonly alpha?: number;
  /** Optional facing flip. */
  readonly flipX?: boolean;
  /** Cosmetic override mode ('equipment' | 'cosmetic'). */
  readonly appearanceMode?: AppearanceMode;
  /** Shared dynamic 512x512 dual-layer SVG-to-Pixel avatar+outfit atlas. */
  readonly avatarAtlas?: AvatarPixelAtlas | null;
  readonly avatarHrid?: string | null;
  readonly avatarOutfitHrid?: string | null;
  /** Attenuates weapon VFX intensity & density to ~60% in ambient banner mode. */
  readonly bannerMode?: boolean;
  /** Enables combat battle lean (`skewX`) on front-facing cosmetic avatars. */
  readonly combatLean?: boolean;
  /** True when the actor is currently in hurt/recoil frames (drives `-3px` battle lean). */
  readonly isHurt?: boolean;
  /** Optional explicit real weapon enhancement level (e.g. from Fiber for teammates; never faked). */
  readonly weaponEnhancementOverride?: number;
}

const VISIBLE_WEARABLE_SLOTS: readonly EquipmentSlotId[] = Object.freeze([
  'back',
  'head',
  'body',
  'legs',
  'hands',
  'feet',
  'main_hand',
  'off_hand',
]);

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Computes a hue-shifted 3-Stop Color-Ramp `[shadow (cool-shifted), mid (primary), highlight (warm-shifted)]`
 * from an extracted `ItemPalette` so grayscale equipment layers retain rich fabric folds & specular depth.
 */
export function computeThreeStopColorRamp(palette: ItemPalette): ThreeStopColorRamp {
  const [pr, pg, pb] = palette.primary;
  // Cool-shifted deep shadow (leans slightly toward cool indigo/blue for Hi-Bit depth)
  const shadow: RgbTuple = Object.freeze([
    clamp01(pr * 0.44),
    clamp01(pg * 0.48 + 0.01),
    clamp01(pb * 0.62 + 0.06),
  ]);
  const mid: RgbTuple = Object.freeze([clamp01(pr), clamp01(pg), clamp01(pb)]);
  // Warm-shifted highlight (leans slightly toward warm gold/ivory specular rim)
  const highlight: RgbTuple = Object.freeze([
    clamp01(Math.max(palette.highlight[0], pr * 0.74 + 0.28)),
    clamp01(Math.max(palette.highlight[1], pg * 0.74 + 0.24)),
    clamp01(Math.min(1, pb * 0.68 + 0.16)),
  ]);
  return Object.freeze({ shadow, mid, highlight });
}

/**
 * Classifies enhancement aura tier from enhancement level:
 * - 0..6:   'none'
 * - 7..11:  'azure'     (subtle azure/violet pixel sparkles)
 * - 12..15: 'golden'    (warm golden/crimson orbiting pixel motes)
 * - 16+:    'prismatic' (celestial prismatic starlight aura)
 */
export function resolveEnhancementAuraTier(level: number | null | undefined): EnhancementAuraTier {
  const n = typeof level === 'number' && Number.isFinite(level) ? Math.floor(level) : 0;
  if (n >= 16) return 'prismatic';
  if (n >= 12) return 'golden';
  if (n >= 7) return 'azure';
  return 'none';
}

/**
 * Classifies tiered weapon enhancement VFX at exact +10 / +12 / +15 / +18 thresholds:
 * - < 10:   'none'   (no weapon glow)
 * - 10..11: 'glow'   (subtle pulsing starlight glow behind weapon)
 * - 12..14: 'sparks' (glow + rising embers/sparks)
 * - 15..17: 'wisps'  (glow + sparks + orbiting luminous energy wisps)
 * - 18+:    'flames' (blazing prismatic/solar flame tongues + embers + intense aura)
 */
export function resolveWeaponEnhancementTier(
  level: number | null | undefined,
): WeaponEnhancementTier {
  const n = typeof level === 'number' && Number.isFinite(level) ? Math.floor(level) : 0;
  if (n >= 18) return 'flames';
  if (n >= 15) return 'wisps';
  if (n >= 12) return 'sparks';
  if (n >= 10) return 'glow';
  return 'none';
}

/**
 * Classifies a main-hand weapon or skilling tool HRID into a `WEAPON_MOUNT_TABLE` category.
 */
export function classifyWeaponCategory(itemHrid: string | null | undefined): WeaponCategory {
  const slug = (normalizeItemSlug(itemHrid) ?? '').toLowerCase();
  if (!slug) return 'tool';
  if (/crossbow/.test(slug)) return 'crossbow';
  if (/(?:longbow|shortbow|recurve|bow)(?:$|_)/.test(slug)) return 'bow';
  if (/(?:staff|stave|quarterstaff|trident|scepter)/.test(slug)) return 'staff';
  if (/(?:wand|rod)(?:$|_)/.test(slug)) return 'wand';
  if (/(?:spear|lance|halberd|pike|glaive|polearm|harpoon)/.test(slug)) return 'spear';
  if (/(?:dagger|dirk|knife|stiletto|kris|shiv)/.test(slug)) return 'dagger';
  if (/(?:greataxe|battleaxe|hatchet|cleaver|axe)(?:$|_)/.test(slug)) return 'axe';
  if (/(?:warhammer|morningstar|hammer|mace|maul|flail|club)(?:$|_)/.test(slug)) return 'mace';
  if (/(?:greatsword|claymore|scimitar|katana|rapier|sabre|saber|cutlass|sword|blade)/.test(slug)) return 'sword';
  return 'tool';
}

/**
 * Classifies an off-hand item HRID into one of 4 semantic mounting modes:
 * - 'back_quiver':   quivers mounted BEHIND the character body (never held in hand)
 * - 'shield':        shields/bucklers/bulwarks on the enemy-facing front forearm
 * - 'floating_tome': tomes/codices/orbs/relics/books hovering above the off-hand palm
 * - 'offhand_blade': defenders/dirks/daggers angled ready in the off-hand
 */
export function classifyOffHandMode(itemHrid: string | null | undefined): OffHandMode {
  const slug = (normalizeItemSlug(itemHrid) ?? '').toLowerCase();
  if (/quiver/.test(slug)) return 'back_quiver';
  if (/(?:shield|buckler|aegis|bulwark|ward|targe|kite)/.test(slug)) return 'shield';
  if (/(?:tome|codex|orb|relic|book|grimoire|spellbook|chronicle|lantern|focus)/.test(slug)) return 'floating_tome';
  return 'offhand_blade';
}

/**
 * Computes horizontal shear (`skewX` in logical px) for front-facing cosmetic avatars in combat:
 * - Hurt recoil:       -3 * dir
 * - Windup (frame 1):  -2 * dir
 * - Strike (frame 2):  +4 * dir
 * - Idle / follow:     +2 * dir
 * Returns 0 outside combat when idle.
 */
export function computeAvatarBattleLean(opts: {
  readonly isCombat: boolean;
  readonly isActing: boolean;
  readonly frameIndex: 0 | 1 | 2 | 3;
  readonly isHurt?: boolean;
  readonly dir?: 1 | -1;
}): number {
  const dir = opts.dir ?? 1;
  if (!opts.isCombat) {
    if (!opts.isActing) return 0;
    if (opts.frameIndex === 1) return -1 * dir;
    if (opts.frameIndex === 2) return 2 * dir;
    return 0;
  }
  if (opts.isHurt) return -3 * dir;
  if (opts.isActing) {
    if (opts.frameIndex === 1) return -2 * dir;
    if (opts.frameIndex === 2) return 4 * dir;
    if (opts.frameIndex === 3) return 2 * dir;
  }
  return 2 * dir;
}

/**
 * Infers distinct head silhouette archetype from the equipped head item slug.
 */
export function inferHeadArchetype(itemHrid: string | null | undefined): HeadArchetype {
  const slug = normalizeItemSlug(itemHrid) ?? '';
  if (!slug) return 'hat';
  if (/(?:chef|cook|baker|toque)/.test(slug)) return 'chef';
  if (/(?:crown|tiara|circlet|diadem|halo)/.test(slug)) return 'crown';
  if (/(?:hood|cowl|cloak|shroud|veil|bandana)/.test(slug)) return 'hood';
  if (/(?:helm|helmet|plate|visage|greathelm|coif|mask|knight)/.test(slug)) return 'helm';
  return 'hat';
}

/**
 * Infers torso silhouette archetype (`plate` vs `robe`) from equipped body item slug.
 */
export function inferTorsoArchetype(itemHrid: string | null | undefined): TorsoArchetype {
  const slug = normalizeItemSlug(itemHrid) ?? '';
  if (!slug) return 'plate';
  if (/(?:robe|vestment|silk|linen|cotton|mage|wizard|sorcerer|arcane|priest|apron|tunic|cloak|shirt)/.test(slug)) {
    return 'robe';
  }
  return 'plate';
}

/**
 * Builds the deterministic 8-layer Z-ordered Paper-Doll draw list for an equipment state.
 */
export function buildPaperDollLayers(
  equipment: EquipmentState | null | undefined,
  activeToolHrid?: string | null,
): readonly PaperDollLayerSpec[] {
  const s = equipment?.slots ?? {};
  const hand: EquippedItemEntry | undefined = activeToolHrid
    ? { itemHrid: activeToolHrid, enhancementLevel: findSlotEnhancement(s, activeToolHrid) }
    : s.main_hand;
  const byId: Partial<Record<PaperDollLayerId, EquippedItemEntry>> = {
    back: s.back, legs: s.legs, feet: s.feet, body: s.body, hands: s.hands, head: s.head, hand_items: hand ?? s.off_hand,
  };
  return PAPER_DOLL_LAYER_ORDER.map((id, zIndex) => {
    const e = byId[id];
    return Object.freeze({ id, zIndex, itemHrid: e?.itemHrid ?? null, enhancementLevel: e?.enhancementLevel ?? 0 });
  });
}

function findSlotEnhancement(
  slots: Readonly<Partial<Record<EquipmentSlotId, EquippedItemEntry>>>,
  itemHrid: string,
): number {
  for (const entry of Object.values(slots)) {
    if (entry && entry.itemHrid === itemHrid) return entry.enhancementLevel;
  }
  return 0;
}

/**
 * Returns true if the player has any visible wearable slot or active skilling tool equipped.
 */
export function hasPaperDollEquipment(
  equipment: EquipmentState | null | undefined,
  activeToolHrid?: string | null,
): boolean {
  if (activeToolHrid) return true;
  if (!equipment?.slots) return false;
  for (const slotId of VISIBLE_WEARABLE_SLOTS) {
    if (equipment.slots[slotId]?.itemHrid) return true;
  }
  return false;
}

/**
 * Deterministic fallback palette when an item's SVG pixels are still warming up in the atlas.
 */
const FALLBACK_PALETTES: readonly (readonly [RegExp, RgbTuple])[] = [
  [/celestial|starlight|eternal|astral|cosmic/, [0.36, 0.56, 0.98]],
  [/holy|radiant|sun|gold|solar|paladin/, [0.96, 0.78, 0.30]],
  [/crimson|infernal|ruby|red|flame|fire|dragon/, [0.84, 0.26, 0.30]],
  [/burble|purple|arcane|void|shadow|amethyst/, [0.56, 0.34, 0.88]],
  [/azure|frost|ice|sapphire|aqua|cobalt/, [0.24, 0.62, 0.96]],
  [/verdant|emerald|nature|jade|forest|bamboo/, [0.22, 0.76, 0.48]],
  [/chef|linen|cotton|silk|white|milk/, [0.90, 0.92, 0.96]],
  [/leather|beast|hide|brown|wood|oak|birch/, [0.58, 0.38, 0.24]],
];

function fallbackPaletteForSlug(itemHrid: string | null | undefined, defaultPrimary: RgbTuple): ItemPalette {
  const s = (normalizeItemSlug(itemHrid) ?? '').toLowerCase();
  let p: RgbTuple = defaultPrimary;
  for (const [re, rgb] of FALLBACK_PALETTES) {
    if (re.test(s)) { p = rgb; break; }
  }
  return {
    primary: p,
    highlight: [Math.min(1, p[0] * 0.7 + 0.3), Math.min(1, p[1] * 0.7 + 0.3), Math.min(1, p[2] * 0.7 + 0.3)],
    shadow: [p[0] * 0.52, p[1] * 0.52, p[2] * 0.52],
  };
}

function resolvePalette(
  itemHrid: string | null | undefined,
  itemAtlas: ItemPixelAtlas | null | undefined,
  defaultPrimary: RgbTuple,
): ItemPalette {
  if (itemHrid && itemAtlas) {
    const extracted = itemAtlas.getItemPalette(itemHrid);
    if (extracted) return extracted;
  }
  return fallbackPaletteForSlug(itemHrid, defaultPrimary);
}

/**
 * Renders the 8-layer Hi-Bit 48x64 Paper-Doll Hero + 3-Stop Color-Ramp Equipment Shading + Enhancement Aura.
 * Uses ONLY pre-baked `hero-paperdoll` sprite layers when loaded (zero `drawRect` body/head/limb boxes!).
 * Returns `false` if no wearable/tool equipment is present so callers can seamlessly fall back.
 */
export function renderPaperDollHero(
  batcher: WebGL2SpriteBatcher,
  opts: PaperDollRenderOptions,
): boolean {
  const { equipment, itemAtlas, activeToolHrid } = opts;
  const cosmeticSlot =
    opts.appearanceMode === 'cosmetic' &&
    opts.avatarAtlas &&
    Boolean(opts.avatarHrid || opts.avatarOutfitHrid)
      ? opts.avatarAtlas.requestAvatar(opts.avatarHrid, opts.avatarOutfitHrid)
      : null;
  const useCosmetic = Boolean(cosmeticSlot && typeof batcher.drawAvatarSprite === 'function');
  if (!useCosmetic && !hasPaperDollEquipment(equipment, activeToolHrid)) {
    return false;
  }

  const slots = equipment?.slots ?? {};
  const t = opts.elapsed;
  const flash = opts.flash ?? 1;
  const alpha = opts.alpha ?? 1;
  const sy = opts.scaleY ?? 1;
  const dir = opts.flipX ? -1 : 1;
  const acting = Boolean(opts.isActing);
  const swing = opts.swingPhase ?? 0;

  const choreography: SkillChoreographyId = opts.choreography ?? (acting ? 'strike_forge' : 'idle');
  const synthCycle = computeActionCycle(swing, t, 0, acting);
  const pose = sampleChoreographyPose(choreography, t, synthCycle, acting);
  const frameIdx: 0 | 1 | 2 | 3 = opts.frameIndex ?? pose.frameIndex;
  const capeIdx: 0 | 1 | 2 | 3 = pose.capeLagFrame;
  const kin = PAPER_DOLL_FRAME_KINEMATICS[frameIdx];

  const px = Math.round(opts.x + dir * (opts.choreography ? pose.bodyOffsetX : 0));
  const py = Math.round(opts.y + pose.bodyOffsetY);

  if (useCosmetic && cosmeticSlot && opts.avatarAtlas) {
    let csx = 1;
    let csy = sy;
    let lunge = 0;
    if (acting) {
      if (frameIdx === 1) { csx = 1.07; csy = sy * 0.93; lunge = -dir; }
      else if (frameIdx === 2) { csx = 0.94; csy = sy * 1.07; lunge = dir * 2; }
      else if (frameIdx === 3) { csx = 1.02; csy = sy * 0.98; lunge = dir; }
    } else {
      const b = Math.sin(t * 3.4);
      csx = 1 - 0.02 * b;
      csy = sy * (1 + 0.025 * b);
    }
    const skewX = computeAvatarBattleLean({
      isCombat: Boolean(opts.combatLean),
      isActing: acting,
      frameIndex: frameIdx,
      isHurt: Boolean(opts.isHurt || flash > 1.25),
      dir: dir === -1 ? -1 : 1,
    });
    // Back layer (quiver / far-side off-hand blade) drawn & flushed BEFORE avatar body
    renderBackHandLayer(batcher, opts, px + lunge, py, sy, dir, flash, alpha, frameIdx, pose, true);
    batcher.drawAvatarSprite({
      atlas: opts.avatarAtlas,
      slot: cosmeticSlot,
      x: px + lunge,
      y: py,
      scaleX: csx,
      scaleY: csy,
      flipX: opts.flipX,
      skewX,
      flash,
      alpha,
    });
    // Front layer (weapon + enhancement VFX behind weapon + shield / floating tome) drawn AFTER avatar body
    renderFrontHandLayer(batcher, opts, px + lunge, py, sy, dir, flash, alpha, frameIdx, pose, true);
  } else {
    const pdBinding = opts.paperDollAtlas ?? null;
    const hasHiBitAtlas =
      Boolean(pdBinding?.atlas?.manifest?.frames?.hero_base_f0) &&
      typeof batcher.drawPaperDollLayer === 'function';

    const layers = buildPaperDollLayers(equipment, activeToolHrid);

    if (hasHiBitAtlas && pdBinding) {
      const draw = (frame: string, colorRamp: ThreeStopColorRamp | null, ox = 0, oy = 0): void => {
        batcher.drawPaperDollLayer({
          atlas: pdBinding.atlas, texture: pdBinding.texture, frame,
          x: px + dir * ox, y: py + Math.round(oy * sy), scaleY: sy, flipX: opts.flipX, flash, alpha, colorRamp,
        });
      };
      const rampOf = (hrid: string | null | undefined, def: RgbTuple): ThreeStopColorRamp =>
        computeThreeStopColorRamp(resolvePalette(hrid, itemAtlas, def));
      for (const layer of layers) {
        if (layer.id === 'back') {
          if (slots.back?.itemHrid) draw(`layer_cape_f${capeIdx}`, rampOf(slots.back.itemHrid, [0.58, 0.24, 0.34]));
          renderBackHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
        } else if (layer.id === 'base_body') draw(`hero_base_f${frameIdx}`, null);
        else if (layer.id === 'legs') draw(`layer_legs_f${frameIdx}`, rampOf(slots.legs?.itemHrid, [0.28, 0.34, 0.50]));
        else if (layer.id === 'feet') draw(`layer_feet_f${frameIdx}`, rampOf(slots.feet?.itemHrid, [0.42, 0.28, 0.20]));
        else if (layer.id === 'body') draw(`layer_torso_${inferTorsoArchetype(slots.body?.itemHrid)}_f${frameIdx}`, rampOf(slots.body?.itemHrid, [0.34, 0.48, 0.76]));
        else if (layer.id === 'hands') draw(`layer_hands_f${frameIdx}`, rampOf(slots.hands?.itemHrid, [0.48, 0.44, 0.58]));
        else if (layer.id === 'head' && slots.head?.itemHrid) draw(`layer_head_${inferHeadArchetype(slots.head.itemHrid)}`, rampOf(slots.head.itemHrid, [0.42, 0.52, 0.78]), kin.headDx, kin.headDy);
        else if (layer.id === 'hand_items') renderFrontHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
      }
    } else {
      renderLoadingFallback(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose);
    }
  }

  // Enhancement Aura (+7..+11 azure/violet, +12..+15 golden/crimson, +16+ prismatic starlight)
  const toolEnh = activeToolHrid ? findSlotEnhancement(slots, activeToolHrid) : 0;
  const bestEnh = Math.max(
    toolEnh,
    equipment?.weaponEnhancement ?? 0,
    equipment?.maxEnhancement ?? 0,
  );
  const auraTier = resolveEnhancementAuraTier(bestEnh);
  if (auraTier !== 'none') {
    drawEnhancementAura(batcher, px, py - Math.round(24 * sy), t, auraTier, alpha);
  }

  return true;
}

function resolveSocketFrame(
  useCosmetic: boolean,
  frameIdx: 0 | 1 | 2 | 3,
): CosmeticHandSocket {
  if (useCosmetic) return COSMETIC_HAND_SOCKETS[frameIdx];
  const k = PAPER_DOLL_FRAME_KINEMATICS[frameIdx];
  return {
    frontHandX: k.frontHandX + 4,
    frontHandY: k.frontHandY - 2,
    backHandX: k.backHandX - 3,
    backHandY: k.backHandY,
    backQuiverX: k.backHandX - 1,
    backQuiverY: k.backHandY - 8,
    shieldX: k.frontHandX - 1,
    shieldY: k.frontHandY + 2,
    tomeX: k.backHandX - 5,
    tomeY: k.backHandY - 7,
  };
}

/**
 * Draws back-layer hand/off-hand items BEFORE the character body (e.g. `back_quiver` behind
 * shoulders and far-side `offhand_blade` so nothing pokes across the character's face),
 * then flushes items so WebGL2/Canvas2D rasterizes them strictly behind the body.
 */
export function renderBackHandLayer(
  batcher: WebGL2SpriteBatcher,
  opts: PaperDollRenderOptions,
  px: number,
  py: number,
  sy: number,
  dir: number,
  flash: number,
  alpha: number,
  frameIdx: 0 | 1 | 2 | 3,
  pose: ReturnType<typeof sampleChoreographyPose>,
  useCosmetic: boolean,
): boolean {
  const { equipment, itemAtlas, activeToolHrid } = opts;
  if (!itemAtlas || activeToolHrid) return false;
  const offHrid = equipment?.slots?.off_hand?.itemHrid;
  if (!offHrid) return false;

  const mode = classifyOffHandMode(offHrid);
  if (mode !== 'back_quiver' && mode !== 'offhand_blade') return false;

  const slot = itemAtlas.requestItem(offHrid);
  if (!slot) return false;

  const sock = resolveSocketFrame(useCosmetic, frameIdx);
  if (mode === 'back_quiver') {
    batcher.drawItemSprite({
      slot,
      x: px + dir * sock.backQuiverX,
      y: py + Math.round(sock.backQuiverY * sy),
      w: 16,
      h: 16,
      flipX: opts.flipX,
      rotation: dir * -0.34,
      pivotX: 0.5,
      pivotY: 0.5,
      r: flash,
      g: flash,
      b: flash,
      a: alpha,
    });
  } else {
    // Far-side off-hand blade angled ready toward the enemy
    const swingOff = opts.isActing ? (frameIdx === 1 ? -0.38 : frameIdx === 2 ? 0.52 : 0.16) : 0;
    const baseFlip = Boolean(opts.flipX);
    batcher.drawItemSprite({
      slot,
      x: px + dir * (sock.backHandX + pose.offHandOffsetX),
      y: py + Math.round((sock.backHandY + pose.offHandOffsetY) * sy),
      w: 15,
      h: 15,
      flipX: baseFlip,
      rotation: dir * (0.28 + swingOff),
      pivotX: baseFlip ? 0.74 : 0.26,
      pivotY: 0.76,
      r: flash,
      g: flash,
      b: flash,
      a: alpha,
    });
  }
  batcher.flushItems?.(itemAtlas);
  return true;
}

/**
 * Draws front-layer hand items AFTER the character body:
 * 1. Main-hand weapon / active skilling tool with `WEAPON_MOUNT_TABLE` pivot & swing rotation,
 *    preceded by additive `+10/+12/+15/+18` weapon enhancement VFX flushed BEHIND the weapon.
 * 2. Front-layer off-hand (`shield` on enemy-facing forearm, or `floating_tome` with sine bob & arcane glow).
 */
export function renderFrontHandLayer(
  batcher: WebGL2SpriteBatcher,
  opts: PaperDollRenderOptions,
  px: number,
  py: number,
  sy: number,
  dir: number,
  flash: number,
  alpha: number,
  frameIdx: 0 | 1 | 2 | 3,
  pose: ReturnType<typeof sampleChoreographyPose>,
  useCosmetic: boolean,
): boolean {
  const { equipment, itemAtlas, activeToolHrid } = opts;
  if (!itemAtlas) return false;
  const slots = equipment?.slots ?? {};
  const sock = resolveSocketFrame(useCosmetic, frameIdx);
  const t = opts.elapsed;
  const bannerMode = Boolean(opts.bannerMode);
  let drewAny = false;

  // 1. Main-hand weapon / active tool + tiered enhancement VFX (drawn BEHIND weapon)
  const mainHrid = activeToolHrid ?? slots.main_hand?.itemHrid;
  if (mainHrid) {
    const mainSlot = itemAtlas.requestItem(mainHrid);
    if (mainSlot) {
      const cat = classifyWeaponCategory(mainHrid);
      const spec = WEAPON_MOUNT_TABLE[cat];
      const wx = px + dir * (sock.frontHandX + pose.toolOffsetX);
      const wy = py + Math.round((sock.frontHandY + pose.toolOffsetY) * sy);

      const swingAngle = opts.isActing
        ? frameIdx === 1
          ? spec.windupAngle
          : frameIdx === 2
            ? spec.strikeAngle
            : frameIdx === 3
              ? spec.followAngle
              : 0
        : Math.sin(t * 2.6) * 0.05;
      const rotation = dir * (spec.baseAngle + swingAngle);
      const effFlipX = opts.flipX ? !spec.flipX : spec.flipX;
      const effPivotX = effFlipX ? 1 - spec.pivotX : spec.pivotX;

      const realWeaponEnh =
        opts.weaponEnhancementOverride !== undefined
          ? opts.weaponEnhancementOverride
          : activeToolHrid
            ? findSlotEnhancement(slots, activeToolHrid)
            : (slots.main_hand?.enhancementLevel ?? equipment?.weaponEnhancement ?? 0);
      const weaponTier = resolveWeaponEnhancementTier(realWeaponEnh);
      if (weaponTier !== 'none') {
        drawWeaponEnhancementVfx(
          batcher,
          wx + dir * spec.vfxOffsetX,
          wy + Math.round(spec.vfxOffsetY * sy),
          t,
          weaponTier,
          alpha,
          bannerMode,
        );
        batcher.flushAdditive?.();
      }

      batcher.drawItemSprite({
        slot: mainSlot,
        x: wx,
        y: wy,
        w: spec.size,
        h: spec.size,
        flipX: effFlipX,
        rotation,
        pivotX: effPivotX,
        pivotY: spec.pivotY,
        r: flash,
        g: flash,
        b: flash,
        a: alpha,
      });
      drewAny = true;
    }
  }

  // 2. Front-layer off-hand (`shield` or `floating_tome`)
  if (!activeToolHrid && slots.off_hand?.itemHrid) {
    const offHrid = slots.off_hand.itemHrid;
    const mode = classifyOffHandMode(offHrid);
    if (mode === 'shield' || mode === 'floating_tome') {
      const offSlot = itemAtlas.requestItem(offHrid);
      if (offSlot) {
        if (mode === 'shield') {
          const guardTilt = opts.isActing && frameIdx === 1 ? -0.14 : 0.06;
          batcher.drawItemSprite({
            slot: offSlot,
            x: px + dir * sock.shieldX,
            y: py + Math.round(sock.shieldY * sy),
            w: 16,
            h: 16,
            flipX: opts.flipX,
            rotation: dir * guardTilt,
            pivotX: 0.5,
            pivotY: 0.5,
            r: flash,
            g: flash,
            b: flash,
            a: alpha,
          });
        } else {
          // Floating tome/codex/orb hovering above off-hand palm with soft arcane glow
          const hoverY = Math.round(Math.sin(t * 3.2) * 2);
          const tx = px + dir * sock.tomeX;
          const ty = py + Math.round((sock.tomeY + hoverY) * sy);
          const glowA = (0.34 + 0.16 * Math.sin(t * 4.4)) * alpha * (bannerMode ? 0.6 : 1);
          batcher.drawRect(tx - 6, ty - 6, 12, 12, 0.42, 0.72, 1.0, glowA, true);
          batcher.drawRect(tx - 3, ty - 3, 6, 6, 0.78, 0.92, 1.0, glowA * 1.1, true);
          batcher.flushAdditive?.();
          batcher.drawItemSprite({
            slot: offSlot,
            x: tx,
            y: ty,
            w: 15,
            h: 15,
            flipX: opts.flipX,
            rotation: Math.sin(t * 2.1) * 0.08,
            pivotX: 0.5,
            pivotY: 0.5,
            r: flash,
            g: flash,
            b: flash,
            a: alpha,
          });
        }
        drewAny = true;
      }
    }
  }

  if (drewAny) {
    batcher.flushItems?.(itemAtlas);
  }
  return drewAny;
}

/**
 * Zero-GC deterministic weapon enhancement VFX drawn BEHIND the weapon at its hand socket.
 * Tiers: +10..+11 'glow', +12..+14 'sparks', +15..+17 'wisps', +18+ 'flames'.
 * Attenuated to ~60% intensity & density in `bannerMode`.
 */
export function drawWeaponEnhancementVfx(
  batcher: WebGL2SpriteBatcher,
  wx: number,
  wy: number,
  t: number,
  tier: Exclude<WeaponEnhancementTier, 'none'>,
  alpha: number,
  bannerMode = false,
): void {
  const atten = bannerMode ? 0.6 : 1.0;
  const pulse = 0.68 + 0.32 * Math.sin(t * 5.2);
  const cx = Math.round(wx);
  const cy = Math.round(wy);

  // Layer 1 (all tiers >= +10): pulsing starlight core glow behind weapon
  const glowR = tier === 'flames' ? 1.0 : tier === 'wisps' ? 0.56 : tier === 'sparks' ? 1.0 : 0.48;
  const glowG = tier === 'flames' ? 0.64 : tier === 'wisps' ? 0.84 : tier === 'sparks' ? 0.78 : 0.82;
  const glowB = tier === 'flames' ? 0.24 : tier === 'wisps' ? 1.0 : tier === 'sparks' ? 0.32 : 1.0;
  const haloSz = tier === 'flames' ? 14 : tier === 'wisps' ? 12 : 10;
  const haloHalf = haloSz >> 1;
  batcher.drawRect(
    cx - haloHalf,
    cy - haloHalf,
    haloSz,
    haloSz,
    glowR,
    glowG,
    glowB,
    0.26 * pulse * alpha * atten,
    true,
  );
  batcher.drawRect(cx - 3, cy - 3, 6, 6, 1.0, 0.96, 0.88, 0.34 * pulse * alpha * atten, true);

  if (tier === 'glow') return;

  // Layer 2 (+12+): rising embers/sparks (zero-GC deterministic loop)
  const sparkCount = bannerMode ? 3 : 5;
  for (let i = 0; i < sparkCount; i++) {
    const phase = (t * 1.45 + i * 0.23) % 1;
    const ox = Math.round(Math.sin(t * 4.1 + i * 2.1) * 5 + (i - 2) * 2);
    const oy = Math.round(3 - phase * 14);
    const sa = Math.sin(phase * Math.PI) * 0.85 * alpha * atten;
    const isWarm = tier === 'flames' || i % 2 === 0;
    batcher.drawRect(
      cx + ox,
      cy + oy,
      2,
      2,
      isWarm ? 1.0 : 0.56,
      isWarm ? 0.76 : 0.90,
      isWarm ? 0.24 : 1.0,
      sa,
      true,
    );
  }

  if (tier === 'sparks') return;

  // Layer 3 (+15+): orbiting luminous energy wisps along the weapon
  const wispCount = bannerMode ? 2 : 4;
  for (let i = 0; i < wispCount; i++) {
    const ang = t * 4.2 + (i * Math.PI * 2) / wispCount;
    const ox = Math.round(Math.cos(ang) * 8);
    const oy = Math.round(Math.sin(ang) * 6 - 1);
    const wa = (0.62 + 0.38 * Math.sin(t * 7.0 + i * 1.7)) * alpha * atten;
    const wr = tier === 'flames' ? 1.0 : 0.54 + 0.42 * Math.sin(t * 3.5 + i);
    const wg = tier === 'flames' ? 0.82 : 0.78 + 0.20 * Math.cos(t * 3.5 + i);
    const wb = tier === 'flames' ? 0.34 : 1.0;
    batcher.drawRect(cx + ox - 1, cy + oy - 1, 3, 3, wr, wg, wb, wa, true);
  }

  if (tier === 'wisps') return;

  // Layer 4 (+18+): blazing prismatic/solar flame tongues behind the weapon
  const flameCount = bannerMode ? 3 : 5;
  for (let i = 0; i < flameCount; i++) {
    const phase = (t * 2.2 + i * 0.19) % 1;
    const fx = cx + Math.round((i - (flameCount - 1) * 0.5) * 3 + Math.sin(t * 8.5 + i) * 1.5);
    const fy = cy + Math.round(2 - phase * 13);
    const fh = Math.max(2, Math.round((1 - phase) * 6));
    const fa = (1 - phase * 0.8) * 0.92 * alpha * atten;
    // Prismatic solar tongue: gold/orange core with violet-cyan rim shimmer
    const isPrismatic = i % 2 === 1;
    batcher.drawRect(
      fx - 1,
      fy - fh,
      3,
      fh,
      isPrismatic ? 0.92 : 1.0,
      isPrismatic ? 0.52 : 0.54,
      isPrismatic ? 0.96 : 0.14,
      fa,
      true,
    );
    batcher.drawRect(fx, fy - Math.max(1, fh - 2), 1, Math.max(1, fh - 2), 1.0, 0.96, 0.62, fa, true);
  }
}

function renderLoadingFallback(
  batcher: WebGL2SpriteBatcher,
  opts: PaperDollRenderOptions,
  px: number,
  py: number,
  sy: number,
  dir: number,
  flash: number,
  alpha: number,
  frameIdx: 0 | 1 | 2 | 3,
  pose: ReturnType<typeof sampleChoreographyPose>,
): void {
  renderBackHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
  const body = resolvePalette(opts.equipment?.slots?.body?.itemHrid, opts.itemAtlas, [0.34, 0.48, 0.72]).primary;
  const o: RgbTuple = [0.06, 0.075, 0.13];
  const boxes: readonly (readonly [number, number, number, number, RgbTuple])[] = [
    [-6, -40, 12, 12, o], [-5, -39, 10, 10, [0.95, 0.80, 0.66]],
    [-7, -28, 14, 15, o], [-6, -27, 12, 13, body], [-6, -13, 5, 11, o], [1, -13, 5, 11, o],
  ];
  for (const [ox, oy, w, h, c] of boxes) {
    batcher.drawRect(dir === 1 ? px + ox : px - ox - w, py + Math.round(oy * sy), w, Math.max(1, Math.round(h * sy)), c[0] * flash, c[1] * flash, c[2] * flash, alpha, false);
  }
  renderFrontHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
}

function drawEnhancementAura(
  batcher: WebGL2SpriteBatcher,
  cx: number,
  cy: number,
  t: number,
  tier: Exclude<EnhancementAuraTier, 'none'>,
  alpha: number,
): void {
  const n = tier === 'prismatic' ? 7 : tier === 'golden' ? 5 : 4;
  const spd = tier === 'prismatic' ? 3.2 : 2.2;
  const rx = tier === 'prismatic' ? 18 : 15;
  const ry = tier === 'prismatic' ? 22 : 18;
  for (let i = 0; i < n; i++) {
    const a = t * spd + (i * Math.PI * 2) / n;
    const tw = (0.55 + 0.45 * Math.sin(t * 7 + i * 2.1)) * alpha * 0.9;
    const [r, g, b] =
      tier === 'azure' ? (i % 2 ? [0.68, 0.44, 1] : [0.38, 0.76, 1])
      : tier === 'golden' ? (i % 2 ? [1, 0.38, 0.28] : [1, 0.84, 0.26])
      : [0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.1), 0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.1 + 2.094), 0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.1 + 4.188)];
    const sz = tier === 'prismatic' && i % 2 === 0 ? 3 : 2;
    batcher.drawRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), sz, sz, r, g, b, tw, true);
  }
}
