/**
 * Phase B (v0.12.0): Strict Z-Ordered 8-Layer Paper-Doll Hero Equipment Renderer,
 * 10 Real Skilling Tools & +7/+12/+16 Enhancement Aura.
 *
 * Exact back-to-front Z-order:
 *   1. back        (flowing pixel cape, tinted from equipped `back` item, animated sway)
 *   2. base_body   (clean Hi-Bit adventurer silhouette)
 *   3. legs        (trousers/skirt tinted from equipped `legs` item)
 *   4. feet        (boots tinted from equipped `feet` item)
 *   5. body        (tunic/robe/plate torso tinted from equipped `body` item)
 *   6. hands       (gloves/gauntlets tinted from equipped `hands` item)
 *   7. head        (hat/hood/helmet/crown silhouette tinted from equipped `head` item)
 *   8. hand_items  (actual pixelized official item sprite for main_hand / active_skilling_tool & off_hand)
 */

import {
  normalizeItemSlug,
  type ItemPalette,
  type ItemPixelAtlas,
  type RgbTuple,
} from '../assets/item-pixel-atlas.ts';
import type { EquipmentSlotId, EquipmentState, EquippedItemEntry } from '../core/state-mirror.ts';
import type { WebGL2SpriteBatcher } from '../render/webgl2-batcher.ts';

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
export type EnhancementAuraTier = 'none' | 'azure' | 'golden' | 'prismatic';

export interface PaperDollLayerSpec {
  readonly id: PaperDollLayerId;
  readonly zIndex: number;
  readonly itemHrid: string | null;
  readonly enhancementLevel: number;
}

export interface PaperDollRenderOptions {
  readonly x: number;
  readonly y: number;
  readonly elapsed: number;
  readonly equipment: EquipmentState | null | undefined;
  readonly itemAtlas: ItemPixelAtlas | null | undefined;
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
 * Builds the deterministic 8-layer Z-ordered Paper-Doll draw list for an equipment state.
 */
export function buildPaperDollLayers(
  equipment: EquipmentState | null | undefined,
  activeToolHrid?: string | null,
): readonly PaperDollLayerSpec[] {
  const slots = equipment?.slots ?? {};
  const handEntry: EquippedItemEntry | undefined = activeToolHrid
    ? { itemHrid: activeToolHrid, enhancementLevel: findSlotEnhancement(slots, activeToolHrid) }
    : slots.main_hand;

  const mapSlot = (id: PaperDollLayerId): EquippedItemEntry | undefined => {
    switch (id) {
      case 'back':
        return slots.back;
      case 'legs':
        return slots.legs;
      case 'feet':
        return slots.feet;
      case 'body':
        return slots.body;
      case 'hands':
        return slots.hands;
      case 'head':
        return slots.head;
      case 'hand_items':
        return handEntry ?? slots.off_hand;
      case 'base_body':
      default:
        return undefined;
    }
  };

  return PAPER_DOLL_LAYER_ORDER.map((id, zIndex) => {
    const entry = mapSlot(id);
    return Object.freeze({
      id,
      zIndex,
      itemHrid: entry?.itemHrid ?? null,
      enhancementLevel: entry?.enhancementLevel ?? 0,
    });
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
function fallbackPaletteForSlug(itemHrid: string | null | undefined, defaultPrimary: RgbTuple): ItemPalette {
  const s = (normalizeItemSlug(itemHrid) ?? '').toLowerCase();
  let p: RgbTuple = defaultPrimary;
  if (/(?:celestial|starlight|eternal|astral|cosmic)/.test(s)) p = [0.36, 0.56, 0.98];
  else if (/(?:holy|radiant|sun|gold|solar|paladin)/.test(s)) p = [0.96, 0.78, 0.30];
  else if (/(?:crimson|infernal|ruby|red|flame|fire|dragon)/.test(s)) p = [0.84, 0.26, 0.30];
  else if (/(?:burble|purple|arcane|void|shadow|amethyst)/.test(s)) p = [0.56, 0.34, 0.88];
  else if (/(?:azure|frost|ice|sapphire|aqua|cobalt)/.test(s)) p = [0.24, 0.62, 0.96];
  else if (/(?:verdant|emerald|nature|jade|forest|bamboo)/.test(s)) p = [0.22, 0.76, 0.48];
  else if (/(?:chef|linen|cotton|silk|white|milk)/.test(s)) p = [0.90, 0.92, 0.96];
  else if (/(?:leather|beast|hide|brown|wood|oak|birch)/.test(s)) p = [0.58, 0.38, 0.24];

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
 * Renders the 8-layer Paper-Doll Hero + Enhancement Aura.
 * Returns `false` if no wearable/tool equipment is present so callers can seamlessly
 * fall back to their existing hero sprite frames without flicker.
 */
export function renderPaperDollHero(
  batcher: WebGL2SpriteBatcher,
  opts: PaperDollRenderOptions,
): boolean {
  const { equipment, itemAtlas, activeToolHrid } = opts;
  if (!hasPaperDollEquipment(equipment, activeToolHrid)) {
    return false;
  }

  const slots = equipment?.slots ?? {};
  const t = opts.elapsed;
  const flash = opts.flash ?? 1;
  const alpha = opts.alpha ?? 1;
  const sy = opts.scaleY ?? 1;
  const dir = opts.flipX ? -1 : 1;
  const px = Math.round(opts.x);
  const py = Math.round(opts.y);
  const acting = Boolean(opts.isActing);
  const swing = opts.swingPhase ?? 0;

  // Helper to draw an outline-snapped pixel rect relative to hero foot anchor (px, py)
  const rect = (
    ox: number,
    oy: number,
    w: number,
    h: number,
    c: RgbTuple,
    a = alpha,
    additive = false,
  ): void => {
    const rx = dir === 1 ? px + ox : px - ox - w;
    const ry = py + Math.round(oy * sy);
    const rh = Math.max(1, Math.round(h * sy));
    batcher.drawRect(rx, ry, w, rh, c[0] * flash, c[1] * flash, c[2] * flash, a, additive);
  };

  const outline: RgbTuple = [0.06, 0.075, 0.13];
  const skin: RgbTuple = [0.95, 0.80, 0.66];
  const skinShadow: RgbTuple = [0.78, 0.60, 0.48];
  const layers = buildPaperDollLayers(equipment, activeToolHrid);

  for (const layer of layers) {
    switch (layer.id) {
      case 'back': {
        if (!slots.back?.itemHrid) break;
        const pal = resolvePalette(slots.back.itemHrid, itemAtlas, [0.58, 0.24, 0.34]);
        const sway = Math.round(Math.sin(t * 4.4) * 1.4);
        rect(-10 + sway, -30, 8, 22, outline);
        rect(-9 + sway, -29, 6, 20, pal.shadow);
        rect(-8 + sway, -28, 4, 17, pal.primary);
        rect(-7 + sway, -27, 2, 10, pal.highlight);
        break;
      }

      case 'base_body': {
        // Clean Hi-Bit adventurer silhouette (head, torso, arms, legs)
        // Head + neck
        rect(-6, -42, 12, 12, outline);
        rect(-5, -41, 10, 10, skin);
        rect(-5, -34, 10, 3, skinShadow);
        // Eyes
        rect(1, -38, 2, 2, outline);
        rect(4, -38, 1, 2, outline);
        // Torso silhouette
        rect(-7, -30, 14, 16, outline);
        rect(-6, -29, 12, 14, [0.24, 0.28, 0.38]);
        // Legs silhouette
        rect(-6, -14, 5, 11, outline);
        rect(1, -14, 5, 11, outline);
        break;
      }

      case 'legs': {
        const pal = resolvePalette(slots.legs?.itemHrid, itemAtlas, [0.26, 0.32, 0.46]);
        rect(-5, -14, 4, 9, pal.primary);
        rect(-5, -14, 1, 9, pal.shadow);
        rect(1, -14, 4, 9, pal.primary);
        rect(4, -14, 1, 9, pal.highlight);
        break;
      }

      case 'feet': {
        const pal = resolvePalette(slots.feet?.itemHrid, itemAtlas, [0.36, 0.26, 0.20]);
        rect(-6, -5, 5, 5, outline);
        rect(-5, -4, 4, 3, pal.primary);
        rect(-4, -4, 2, 1, pal.highlight);
        rect(1, -5, 6, 5, outline);
        rect(2, -4, 4, 3, pal.primary);
        rect(3, -4, 2, 1, pal.highlight);
        break;
      }

      case 'body': {
        const pal = resolvePalette(slots.body?.itemHrid, itemAtlas, [0.34, 0.48, 0.72]);
        rect(-6, -29, 12, 14, pal.primary);
        rect(-6, -29, 3, 14, pal.shadow);
        rect(-2, -28, 5, 6, pal.highlight);
        // Belt / waist accent
        rect(-6, -17, 12, 2, outline);
        rect(-2, -17, 4, 2, pal.highlight);
        break;
      }

      case 'hands': {
        const pal = resolvePalette(slots.hands?.itemHrid, itemAtlas, [0.48, 0.44, 0.56]);
        const armSwingY = acting ? Math.round(Math.sin(swing * Math.PI) * -4) : 0;
        // Back hand (off-hand side)
        rect(-9, -24 - Math.round(armSwingY * 0.4), 4, 5, outline);
        rect(-8, -23 - Math.round(armSwingY * 0.4), 2, 3, pal.primary);
        // Front hand (main-hand side)
        rect(6, -24 + armSwingY, 4, 5, outline);
        rect(7, -23 + armSwingY, 2, 3, pal.highlight);
        break;
      }

      case 'head': {
        if (!slots.head?.itemHrid) {
          // Default adventurer hair cap
          rect(-6, -43, 12, 4, outline);
          rect(-5, -42, 10, 3, [0.32, 0.24, 0.18]);
          break;
        }
        const pal = resolvePalette(slots.head.itemHrid, itemAtlas, [0.42, 0.52, 0.78]);
        const arch = inferHeadArchetype(slots.head.itemHrid);
        if (arch === 'chef') {
          rect(-7, -50, 14, 9, outline);
          rect(-6, -49, 12, 7, pal.primary);
          rect(-4, -48, 8, 3, pal.highlight);
          rect(-6, -43, 12, 2, pal.shadow);
        } else if (arch === 'crown') {
          rect(-6, -46, 12, 5, outline);
          rect(-5, -45, 2, 3, pal.highlight);
          rect(-1, -46, 2, 4, pal.highlight);
          rect(3, -45, 2, 3, pal.highlight);
          rect(-5, -43, 10, 2, pal.primary);
        } else if (arch === 'hood') {
          rect(-7, -44, 14, 12, outline);
          rect(-6, -43, 12, 4, pal.primary);
          rect(-6, -39, 3, 7, pal.shadow);
          rect(-4, -42, 8, 2, pal.highlight);
        } else if (arch === 'helm') {
          rect(-7, -45, 14, 10, outline);
          rect(-6, -44, 12, 8, pal.primary);
          rect(-4, -43, 7, 3, pal.highlight);
          // Visor slit
          rect(0, -39, 5, 2, outline);
        } else {
          // Pointed / brimmed hat
          rect(-8, -43, 16, 3, outline);
          rect(-7, -42, 14, 2, pal.shadow);
          rect(-5, -47, 10, 5, outline);
          rect(-4, -46, 8, 4, pal.primary);
          rect(-2, -46, 4, 2, pal.highlight);
        }
        break;
      }

      case 'hand_items': {
        const handSwingX = acting ? Math.round(Math.sin(swing * Math.PI) * 5) : 0;
        const handSwingY = acting ? Math.round(Math.sin(swing * Math.PI) * -5) : Math.round(Math.sin(t * 2.6) * 1);

        // Off-hand socket (only in combat / when not holding a 2-handed skilling tool)
        if (!activeToolHrid && slots.off_hand?.itemHrid && itemAtlas) {
          const offSlot = itemAtlas.requestItem(slots.off_hand.itemHrid);
          if (offSlot) {
            batcher.drawItemSprite({
              slot: offSlot,
              x: px - dir * 11,
              y: py - Math.round(21 * sy),
              w: 16,
              h: 16,
              flipX: opts.flipX,
              r: flash,
              g: flash,
              b: flash,
              a: alpha,
            });
          }
        }

        // Main-hand or Active Skilling Tool socket
        const mainHrid = activeToolHrid ?? slots.main_hand?.itemHrid ?? null;
        if (mainHrid && itemAtlas) {
          const mainSlot = itemAtlas.requestItem(mainHrid);
          if (mainSlot) {
            batcher.drawItemSprite({
              slot: mainSlot,
              x: px + dir * (13 + handSwingX),
              y: py - Math.round((24 - handSwingY) * sy),
              w: 18,
              h: 18,
              flipX: opts.flipX,
              r: flash,
              g: flash,
              b: flash,
              a: alpha,
            });
          }
        }
        break;
      }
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

function drawEnhancementAura(
  batcher: WebGL2SpriteBatcher,
  cx: number,
  cy: number,
  t: number,
  tier: Exclude<EnhancementAuraTier, 'none'>,
  alpha: number,
): void {
  const count = tier === 'prismatic' ? 7 : tier === 'golden' ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const ang = t * (tier === 'prismatic' ? 3.2 : 2.2) + (i * Math.PI * 2) / count;
    const rx = tier === 'prismatic' ? 17 : 14;
    const ry = tier === 'prismatic' ? 21 : 17;
    const mx = Math.round(cx + Math.cos(ang) * rx);
    const my = Math.round(cy + Math.sin(ang) * ry);
    const twinkle = 0.55 + 0.45 * Math.sin(t * 7 + i * 2.1);

    let r = 0.38;
    let g = 0.76;
    let b = 1.0;
    if (tier === 'azure') {
      if (i % 2 === 1) {
        r = 0.68;
        g = 0.44;
        b = 1.0;
      }
    } else if (tier === 'golden') {
      r = 1.0;
      g = i % 2 === 0 ? 0.84 : 0.38;
      b = i % 2 === 0 ? 0.26 : 0.28;
    } else {
      // Prismatic celestial starlight
      r = 0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.1);
      g = 0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.1 + 2.094);
      b = 0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.1 + 4.188);
    }

    const sz = tier === 'prismatic' && i % 2 === 0 ? 3 : 2;
    batcher.drawRect(mx, my, sz, sz, r, g, b, twinkle * alpha * 0.9, true);
  }
}
