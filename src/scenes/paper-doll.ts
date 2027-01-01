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
export type ThreeStopColorRamp = ColorRampStops;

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
    batcher.drawAvatarSprite({
      atlas: opts.avatarAtlas,
      slot: cosmeticSlot,
      x: px + lunge,
      y: py,
      scaleX: csx,
      scaleY: csy,
      flipX: opts.flipX,
      flash,
      alpha,
    });
    renderHandItemSockets(batcher, opts, px + lunge, py, sy, dir, flash, alpha, kin, pose);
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
        if (layer.id === 'back' && slots.back?.itemHrid) draw(`layer_cape_f${capeIdx}`, rampOf(slots.back.itemHrid, [0.58, 0.24, 0.34]));
        else if (layer.id === 'base_body') draw(`hero_base_f${frameIdx}`, null);
        else if (layer.id === 'legs') draw(`layer_legs_f${frameIdx}`, rampOf(slots.legs?.itemHrid, [0.28, 0.34, 0.50]));
        else if (layer.id === 'feet') draw(`layer_feet_f${frameIdx}`, rampOf(slots.feet?.itemHrid, [0.42, 0.28, 0.20]));
        else if (layer.id === 'body') draw(`layer_torso_${inferTorsoArchetype(slots.body?.itemHrid)}_f${frameIdx}`, rampOf(slots.body?.itemHrid, [0.34, 0.48, 0.76]));
        else if (layer.id === 'hands') draw(`layer_hands_f${frameIdx}`, rampOf(slots.hands?.itemHrid, [0.48, 0.44, 0.58]));
        else if (layer.id === 'head' && slots.head?.itemHrid) draw(`layer_head_${inferHeadArchetype(slots.head.itemHrid)}`, rampOf(slots.head.itemHrid, [0.42, 0.52, 0.78]), kin.headDx, kin.headDy);
        else if (layer.id === 'hand_items') renderHandItemSockets(batcher, opts, px, py, sy, dir, flash, alpha, kin, pose);
      }
    } else {
      renderLoadingFallback(batcher, opts, px, py, sy, dir, flash, alpha, kin, pose);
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

function renderHandItemSockets(
  batcher: WebGL2SpriteBatcher,
  opts: PaperDollRenderOptions,
  px: number,
  py: number,
  sy: number,
  dir: number,
  flash: number,
  alpha: number,
  kin: PaperDollFrameKinematics,
  pose: ReturnType<typeof sampleChoreographyPose>,
): void {
  const { equipment, itemAtlas, activeToolHrid } = opts;
  if (!itemAtlas) return;
  const slots = equipment?.slots ?? {};
  const drawSock = (hrid: string | null | undefined, ox: number, oy: number, sz: number): void => {
    const slot = hrid ? itemAtlas.requestItem(hrid) : null;
    if (slot) {
      batcher.drawItemSprite({
        slot, x: px + dir * ox, y: py + Math.round(oy * sy), w: sz, h: sz,
        flipX: opts.flipX, r: flash, g: flash, b: flash, a: alpha,
      });
    }
  };
  if (!activeToolHrid) drawSock(slots.off_hand?.itemHrid, kin.backHandX + pose.offHandOffsetX - 3, kin.backHandY + pose.offHandOffsetY, 16);
  drawSock(activeToolHrid ?? slots.main_hand?.itemHrid, kin.frontHandX + pose.toolOffsetX + 4, kin.frontHandY + pose.toolOffsetY - 2, 18);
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
  kin: PaperDollFrameKinematics,
  pose: ReturnType<typeof sampleChoreographyPose>,
): void {
  const body = resolvePalette(opts.equipment?.slots?.body?.itemHrid, opts.itemAtlas, [0.34, 0.48, 0.72]).primary;
  const o: RgbTuple = [0.06, 0.075, 0.13];
  const boxes: readonly (readonly [number, number, number, number, RgbTuple])[] = [
    [-6, -40, 12, 12, o], [-5, -39, 10, 10, [0.95, 0.80, 0.66]],
    [-7, -28, 14, 15, o], [-6, -27, 12, 13, body], [-6, -13, 5, 11, o], [1, -13, 5, 11, o],
  ];
  for (const [ox, oy, w, h, c] of boxes) {
    batcher.drawRect(dir === 1 ? px + ox : px - ox - w, py + Math.round(oy * sy), w, Math.max(1, Math.round(h * sy)), c[0] * flash, c[1] * flash, c[2] * flash, alpha, false);
  }
  renderHandItemSockets(batcher, opts, px, py, sy, dir, flash, alpha, kin, pose);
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
