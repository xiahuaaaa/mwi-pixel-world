import type { ItemPixelAtlas } from '../assets/item-pixel-atlas.ts';
import type { AlchemyMode, EnhancingOutcome, IslandZone, LabyrinthTelemetry, MaterialTier } from '../core/state-mirror.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, type WebGL2SpriteBatcher } from '../render/webgl2-batcher.ts';
import type { SecondaryAtlasBinding } from './scene-registry.ts';

/**
 * Renders the Torchlit Labyrinth Room Context Overlay over any flyweight-reused skilling scene:
 * - Dark obsidian stone vignette borders
 * - Flickering warm-orange & cyan labyrinth wall torches
 * - Top-center Labyrinth room progress bar (`Floor N · 120s`)
 * - Golden `×2!` double-progress burst aura when `doubleBurstTimer > 0`
 */
export function drawLabyrinthRoomOverlay(
  batcher: WebGL2SpriteBatcher,
  elapsed: number,
  labyrinth: LabyrinthTelemetry | null | undefined,
  doubleBurstTimer = 0,
): void {
  if (!labyrinth?.active || labyrinth.roomType !== 'skilling') return;

  // 1. Dark torchlit obsidian stone vignette borders
  batcher.drawRect(0, 0, LOGICAL_WIDTH, 22, 0.04, 0.04, 0.08, 0.62);
  batcher.drawRect(0, LOGICAL_HEIGHT - 12, LOGICAL_WIDTH, 12, 0.04, 0.04, 0.08, 0.56);
  batcher.drawRect(0, 22, 18, LOGICAL_HEIGHT - 34, 0.05, 0.05, 0.09, 0.68);
  batcher.drawRect(LOGICAL_WIDTH - 18, 22, 18, LOGICAL_HEIGHT - 34, 0.05, 0.05, 0.09, 0.68);
  // Subtle stone masonry seams along side walls
  for (let sy = 36; sy < LOGICAL_HEIGHT - 24; sy += 24) {
    batcher.drawRect(2, sy, 14, 2, 0.14, 0.14, 0.22, 0.52);
    batcher.drawRect(LOGICAL_WIDTH - 16, sy + 10, 14, 2, 0.14, 0.14, 0.22, 0.52);
  }

  // 2. Flickering Labyrinth wall torches on left & right stone columns
  const flL = 0.72 + 0.28 * Math.sin(elapsed * 11.2);
  const flR = 0.72 + 0.28 * Math.cos(elapsed * 10.4 + 1.1);
  const drawTorch = (tx: number, ty: number, fl: number, warm: boolean): void => {
    batcher.drawRect(tx - 2, ty, 4, 14, 0.20, 0.16, 0.24, 0.96);
    batcher.drawRect(tx - 4, ty - 2, 8, 3, 0.36, 0.30, 0.42, 0.96);
    const fh = Math.round(6 + fl * 4);
    if (warm) {
      batcher.drawRect(tx - 8, ty - 14, 16, 15, 1.0, 0.48, 0.14, 0.28 * fl, true);
      batcher.drawRect(tx - 3, ty - fh - 1, 6, fh, 1.0, 0.56, 0.18, 0.96);
      batcher.drawRect(tx - 1, ty - fh + 1, 2, Math.max(2, fh - 3), 1.0, 0.92, 0.52, 1.0);
    } else {
      batcher.drawRect(tx - 8, ty - 14, 16, 15, 0.22, 0.80, 1.0, 0.28 * fl, true);
      batcher.drawRect(tx - 3, ty - fh - 1, 6, fh, 0.26, 0.86, 1.0, 0.96);
      batcher.drawRect(tx - 1, ty - fh + 1, 2, Math.max(2, fh - 3), 0.82, 0.98, 1.0, 1.0);
    }
  };
  drawTorch(26, 112, flL, true);
  drawTorch(LOGICAL_WIDTH - 26, 112, flR, false);

  // 3. Top-center Labyrinth Room Progress Bar (Floor N · 120s)
  const barW = 160;
  const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
  const barY = 30;
  const pct = Math.min(1, Math.max(0, labyrinth.roomProgress));
  const boost = doubleBurstTimer > 0 ? 1.0 : 0.0;
  batcher.drawRect(barX - 2, barY - 2, barW + 4, 9, 0.04, 0.04, 0.09, 0.92);
  batcher.drawRect(
    barX - 1,
    barY - 1,
    barW + 2,
    7,
    0.42 + boost * 0.58,
    0.58 + boost * 0.34,
    0.86 - boost * 0.48,
    1.0,
  );
  batcher.drawRect(barX, barY, barW, 5, 0.10, 0.09, 0.16, 1.0);
  const fillW = Math.round(barW * pct);
  if (fillW > 0) {
    batcher.drawRect(
      barX,
      barY,
      fillW,
      5,
      boost > 0 ? 1.0 : 0.92,
      boost > 0 ? 0.86 : 0.68,
      boost > 0 ? 0.30 : 0.24,
      1.0,
    );
    batcher.drawRect(barX, barY, fillW, 2, 1.0, 0.95, 0.62, 1.0);
  }

  // 4. Golden ×2! double-progress burst flash ring
  if (doubleBurstTimer > 0) {
    const a = Math.min(1, doubleBurstTimer / 0.55);
    batcher.drawRect(barX - 6, barY - 6, barW + 12, 17, 1.0, 0.86, 0.28, 0.28 * a, true);
  }
}

export function drawSkillingProgressBar(batcher: WebGL2SpriteBatcher, progress: number, pal: SkillingPalette): void {
  const barW = 184;
  const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
  const barY = LOGICAL_HEIGHT - 22;
  batcher.drawRect(barX - 2, barY - 2, barW + 4, 10, 0.05, 0.05, 0.1, 0.92);
  batcher.drawRect(barX - 1, barY - 1, barW + 2, 8, pal.primary[0] * 0.7, pal.primary[1] * 0.7, pal.primary[2] * 0.7, 1);
  batcher.drawRect(barX, barY, barW, 6, 0.1, 0.09, 0.14, 1);
  const fillW = Math.round(barW * progress);
  if (fillW > 0) {
    batcher.drawRect(barX, barY, fillW, 6, pal.bar[0], pal.bar[1], pal.bar[2], 1);
    batcher.drawRect(barX, barY, fillW, 2, pal.barHighlight[0], pal.barHighlight[1], pal.barHighlight[2], 1);
  }
}

export function drawSkillingShaderFx(
  batcher: WebGL2SpriteBatcher,
  time: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  px: number,
  py: number,
  aura: number,
  hitFlash: number,
  pal: SkillingPalette,
  runeIntensity = 0,
  sconceIntensity = 0,
  weaponGlow: RGB = pal.secondary,
): void {
  batcher.drawArenaShaderFx({
    time,
    arenaCenterX: cx,
    arenaCenterY: cy,
    bossX: bx,
    bossY: by,
    playerX: px,
    playerY: py,
    weaponGlowR: weaponGlow[0],
    weaponGlowG: weaponGlow[1],
    weaponGlowB: weaponGlow[2],
    bossAuraIntensity: aura,
    hitFlash,
    aoeActive: false,
    aoeProgress: 0,
    aoeKind: 'ring',
    aoeCenterX: cx,
    aoeCenterY: cy,
    aoeRadius: 48,
    runeIntensity,
    sconceIntensity,
    runeColor: pal.primary,
    primaryLightColor: pal.primary,
    secondaryLightColor: pal.secondary,
  });
}

export type RGB = readonly [number, number, number];
export interface SkillingPalette {
  readonly primary: RGB;
  readonly secondary: RGB;
  readonly bar: RGB;
  readonly barHighlight: RGB;
  readonly tint: RGB;
}

const mkPal = (p: RGB, s: RGB, b: RGB, bh: RGB, t: RGB): SkillingPalette =>
  Object.freeze({ primary: p, secondary: s, bar: b, barHighlight: bh, tint: t });

export const MATERIAL_TIER_PALETTES: Readonly<Record<MaterialTier, SkillingPalette>> = Object.freeze({
  standard: mkPal([1.0, 0.745, 0.42], [1.0, 0.965, 0.878], [0.92, 0.66, 0.32], [1.0, 0.965, 0.878], [1.0, 0.94, 0.84]),
  verdant: mkPal([0.133, 0.773, 0.545], [0.831, 1.0, 0.933], [0.133, 0.773, 0.545], [0.831, 1.0, 0.933], [0.46, 0.96, 0.74]),
  azure: mkPal([0.169, 0.584, 1.0], [0.847, 0.941, 1.0], [0.169, 0.584, 1.0], [0.847, 0.941, 1.0], [0.54, 0.86, 1.0]),
  burble: mkPal([0.494, 0.247, 0.839], [0.89, 0.831, 1.0], [0.494, 0.247, 0.839], [0.89, 0.831, 1.0], [0.72, 0.54, 0.98]),
  crimson: mkPal([0.851, 0.22, 0.282], [1.0, 0.831, 0.855], [0.851, 0.22, 0.282], [1.0, 0.831, 0.855], [0.98, 0.48, 0.54]),
  arcane: mkPal([0.608, 0.365, 0.898], [0.784, 0.714, 1.0], [0.608, 0.365, 0.898], [0.784, 0.714, 1.0], [0.76, 0.62, 1.0]),
  rainbow: mkPal([1.0, 0.42, 0.839], [0.392, 0.957, 1.0], [0.92, 0.44, 0.88], [0.392, 0.957, 1.0], [1.0, 0.84, 1.0]),
  holy: mkPal([1.0, 0.616, 0.11], [1.0, 0.957, 0.831], [1.0, 0.616, 0.11], [1.0, 0.957, 0.831], [1.0, 0.86, 0.52]),
  eternal: mkPal([0.306, 0.424, 0.949], [1.0, 0.847, 0.4], [0.306, 0.424, 0.949], [1.0, 0.847, 0.4], [0.58, 0.7, 1.0]),
});

const ALCHEMY_COINIFY = mkPal([1, 0.84, 0.26], [1, 0.96, 0.64], [0.94, 0.74, 0.22], [1, 0.96, 0.68], [1, 0.9, 0.48]);
const ALCHEMY_DECOMPOSE = mkPal([0.74, 0.36, 1], [0.94, 0.66, 1], [0.64, 0.3, 0.94], [0.92, 0.76, 1], [0.84, 0.58, 1]);

export function resolveSkillingPalette(
  tier: MaterialTier,
  elapsed: number,
  fallback: SkillingPalette,
  alchemyMode?: AlchemyMode,
): SkillingPalette {
  if (alchemyMode === 'coinify') return ALCHEMY_COINIFY;
  if (alchemyMode === 'decompose') return ALCHEMY_DECOMPOSE;
  if (alchemyMode === 'transmute') return MATERIAL_TIER_PALETTES.verdant;
  if (tier === 'standard') return fallback;
  if (tier === 'rainbow') {
    const r = 0.62 + 0.38 * Math.sin(elapsed * 3.4);
    const g = 0.62 + 0.38 * Math.sin(elapsed * 3.4 + 2.094);
    const b = 0.62 + 0.38 * Math.sin(elapsed * 3.4 + 4.188);
    return {
      primary: [r, g, b],
      secondary: [Math.min(1, r + 0.25), Math.min(1, g + 0.25), Math.min(1, b + 0.25)],
      bar: [r * 0.92, g * 0.92, b * 0.92],
      barHighlight: [1, 0.96, 0.84],
      tint: [Math.min(1, r + 0.2), Math.min(1, g + 0.2), Math.min(1, b + 0.2)],
    };
  }
  return MATERIAL_TIER_PALETTES[tier];
}

export type SkillChoreographyId =
  | 'pour_stir'
  | 'toss_cook'
  | 'weave_stitch'
  | 'carve_craft'
  | 'strike_forge'
  | 'press_cheese'
  | 'channel_cast'
  | 'idle';

export interface ChoreographyPose {
  readonly choreography: SkillChoreographyId;
  readonly frameIndex: 0 | 1 | 2 | 3;
  readonly capeLagFrame: 0 | 1 | 2 | 3;
  readonly bodyOffsetX: number;
  readonly bodyOffsetY: number;
  readonly toolOffsetX: number;
  readonly toolOffsetY: number;
  readonly offHandOffsetX: number;
  readonly offHandOffsetY: number;
  readonly allowPropShake: boolean;
  readonly allowImpactSparks: boolean;
}

/**
 * Resolves the distinct skill-specific action choreography for any MWI zone:
 * - `brewing` / `alchemy` -> `'pour_stir'` (smooth teapot/alembic pour & figure-8 stir, ZERO hammering!)
 * - `cooking` -> `'toss_cook'` (rhythmic upward pan-toss flicks)
 * - `tailoring` -> `'weave_stitch'` (horizontal shuttle-weaving & needle oscillation)
 * - `crafting` -> `'carve_craft'` (controlled diagonal chiseling/planing strokes)
 * - `cheesesmithing` -> `'press_cheese'` (cheese) or `'strike_forge'` (gear)
 * - `enhancing` -> `'channel_cast'` (raised-hand arcane channeling)
 * - `woodcutting` / `combat` / `milking` / `foraging` -> `'strike_forge'`
 */
const CHOREOGRAPHY_BY_ZONE: Readonly<Partial<Record<IslandZone, SkillChoreographyId>>> = {
  brewing: 'pour_stir', alchemy: 'pour_stir', cooking: 'toss_cook',
  tailoring: 'weave_stitch', crafting: 'carve_craft', enhancing: 'channel_cast',
  woodcutting: 'strike_forge', combat: 'strike_forge', milking: 'strike_forge', foraging: 'strike_forge',
};

export function resolveSkillChoreography(
  zone: IslandZone,
  opts?: { readonly isCheesePress?: boolean },
): SkillChoreographyId {
  if (zone === 'cheesesmithing') return opts?.isCheesePress ? 'press_cheese' : 'strike_forge';
  return CHOREOGRAPHY_BY_ZONE[zone] ?? 'idle';
}

const mkPose = (
  choreography: SkillChoreographyId,
  frameIndex: 0 | 1 | 2 | 3,
  bodyOffsetX: number,
  toolOffsetX: number,
  toolOffsetY: number,
  offHandOffsetX = 0,
  offHandOffsetY = 0,
  allowPropShake = false,
  allowImpactSparks = false,
): ChoreographyPose => ({
  choreography,
  frameIndex,
  capeLagFrame: ((frameIndex + 3) % 4) as 0 | 1 | 2 | 3,
  bodyOffsetX,
  bodyOffsetY: 0,
  toolOffsetX,
  toolOffsetY,
  offHandOffsetX,
  offHandOffsetY,
  allowPropShake,
  allowImpactSparks,
});

export function sampleChoreographyPose(
  choreography: SkillChoreographyId,
  elapsed: number,
  cycle: ActionCycleSample,
  isActing: boolean,
): ChoreographyPose {
  if (!isActing || choreography === 'idle') {
    const bf: 0 | 1 = Math.floor(elapsed * 2.2) % 2 === 0 ? 0 : 1;
    return mkPose('idle', bf, 0, 0, Math.round(Math.sin(elapsed * 2.4)));
  }
  const f = cycle.frameIndex;
  switch (choreography) {
    case 'pour_stir': {
      const pf: 2 | 3 = Math.sin(elapsed * 2.6) > 0.15 ? 2 : 3;
      return mkPose(choreography, pf, 1, Math.round(Math.sin(elapsed * 3.0) * 4) + 3, Math.round(Math.sin(elapsed * 6.0) * 2) - 2, 0, Math.round(Math.cos(elapsed * 3.0)));
    }
    case 'toss_cook': {
      const fl = Math.max(0, Math.sin(elapsed * 5.2));
      const cf: 1 | 2 | 3 = fl > 0.55 ? 1 : fl > 0.1 ? 2 : 3;
      return mkPose(choreography, cf, fl > 0.55 ? 1 : 0, Math.round(Math.cos(elapsed * 5.2) * 2) + 2, -Math.round(fl * 7), 0, -Math.round(fl * 2));
    }
    case 'weave_stitch': {
      const o = Math.sin(elapsed * 5.8);
      const wf: 0 | 2 | 3 = o > 0.35 ? 2 : o < -0.35 ? 0 : 3;
      return mkPose(choreography, wf, Math.round(o), Math.round(o * 6) + 2, Math.round(Math.cos(elapsed * 2.9) * 2) - 1, Math.round(-o * 2));
    }
    case 'carve_craft': {
      const s = Math.sin(elapsed * 5.4);
      const kf: 1 | 2 | 3 = s > 0.25 ? 2 : s < -0.4 ? 1 : 3;
      return mkPose(choreography, kf, s > 0.25 ? 2 : 0, Math.round(s * 5) + 2, Math.round(s * 3), 1, 0, true, true);
    }
    case 'press_cheese': {
      const p = Math.sin(elapsed * 3.0);
      const qf: 0 | 1 | 2 = p > 0.2 ? 2 : p < -0.3 ? 1 : 0;
      return mkPose(choreography, qf, p > 0.2 ? 1 : 0, 2, Math.round(p * 4), 0, Math.round(p * 2));
    }
    case 'channel_cast': {
      const p = Math.sin(elapsed * 4.2);
      return mkPose(choreography, p > 0 ? 1 : 3, 0, 3, -6 + Math.round(p * 2), -1, -4 + Math.round(Math.cos(elapsed * 4.2) * 2));
    }
    default:
      return mkPose('strike_forge', f, cycle.lungeX, f === 1 ? -3 : f === 2 ? 6 : f === 3 ? 4 : 1, f === 1 ? -7 : f === 2 ? 3 : f === 3 ? 2 : 0, f === 2 ? -1 : 0, f === 1 ? -1 : 0, true, true);
  }
}

export type ActionStage = 'idle' | 'windup' | 'work' | 'impact' | 'collect';
export interface ActionCycleSample {
  readonly stage: ActionStage;
  readonly frameIndex: 0 | 1 | 2 | 3;
  readonly lungeX: number;
  readonly isImpactFrame: boolean;
  readonly impactBucket: number;
}

export function computeActionCycle(
  progress: number,
  elapsed: number,
  completionTimer: number,
  isActive: boolean,
): ActionCycleSample {
  if (!isActive) return { stage: 'idle', frameIndex: 0, lungeX: 0, isImpactFrame: false, impactBucket: -1 };
  if (completionTimer > 0.24) return { stage: 'impact', frameIndex: 2, lungeX: 4, isImpactFrame: true, impactBucket: 99 };
  if (completionTimer > 0) return { stage: 'collect', frameIndex: 3, lungeX: 1, isImpactFrame: false, impactBucket: -1 };
  const p = Math.min(1, Math.max(0, progress));
  // Continuous 1.8 Hz rhythmic tool work-swing loop driven by `elapsed`
  const phase = elapsed * 1.8;
  const bucket = Math.floor(phase);
  const frac = phase - bucket;
  const rhythmicFrame: 0 | 1 | 2 | 3 = frac < 0.24 ? 0 : frac < 0.48 ? 1 : frac < 0.74 ? 2 : 3;
  const rhythmicLunge = rhythmicFrame === 2 ? 3 : rhythmicFrame === 1 ? -1 : 0;

  if (p < 0.2) {
    const f: 0 | 1 | 2 | 3 = elapsed > 0 ? rhythmicFrame : (p < 0.1 ? 0 : 1);
    return {
      stage: 'windup',
      frameIndex: f,
      lungeX: elapsed > 0 ? rhythmicLunge : (f === 1 ? -1 : 0),
      isImpactFrame: elapsed > 0 && f === 2,
      impactBucket: elapsed > 0 && f === 2 ? bucket : -1,
    };
  }
  if (p >= 0.92) {
    const f: 0 | 1 | 2 | 3 = elapsed > 0 ? rhythmicFrame : 2;
    return {
      stage: 'impact',
      frameIndex: f,
      lungeX: elapsed > 0 ? rhythmicLunge : 3,
      isImpactFrame: f === 2,
      impactBucket: f === 2 ? (elapsed > 0 ? bucket : 98) : -1,
    };
  }
  return {
    stage: 'work',
    frameIndex: rhythmicFrame,
    lungeX: rhythmicLunge,
    isImpactFrame: rhythmicFrame === 2,
    impactBucket: rhythmicFrame === 2 ? bucket : -1,
  };
}

interface FloatingYieldPopup {
  text: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: RGB;
  itemHrid?: string | null;
}

/**
 * Draws the real 24x24 pixelized target item directly on a workstation / altar / gathering spot
 * with subtle progress charge glow & rhythmic work bounce. Returns true if drawn from itemAtlas.
 */
export function drawWorkstationItem(
  batcher: WebGL2SpriteBatcher,
  itemAtlas: ItemPixelAtlas | null | undefined,
  itemHrid: string | null | undefined,
  opts: {
    readonly x: number;
    readonly y: number;
    readonly progress: number;
    readonly elapsed: number;
    readonly isImpact?: boolean;
    readonly flashBoost?: number;
    readonly glowColor?: RGB;
    readonly size?: number;
    /** When true (default for tables/trays), rests with subtle contact shadow and minimal bounce. */
    readonly grounded?: boolean;
  },
): boolean {
  if (!itemAtlas || !itemHrid) return false;
  const slot = itemAtlas.requestItem(itemHrid);
  if (!slot) return false;

  const sz = opts.size ?? 20;
  const grounded = opts.grounded ?? false;
  const bob = grounded
    ? (opts.isImpact ? -1 : 0)
    : Math.round(Math.sin(opts.elapsed * 3.6) * 1.5) + (opts.isImpact ? -2 : 0);
  const cx = Math.round(opts.x);
  const cy = Math.round(opts.y + bob);
  const boost = opts.flashBoost ?? 1;
  const charge = Math.min(1, Math.max(0, opts.progress));
  const glow = opts.glowColor ?? slot.palette.highlight;

  // Subtle contact shadow underneath grounded workstation items (serving tray / plate / mat)
  if (grounded) {
    batcher.drawRect(
      cx - Math.floor(sz * 0.42),
      Math.round(opts.y + Math.floor(sz * 0.36)),
      Math.max(8, Math.round(sz * 0.84)),
      3,
      0.06,
      0.05,
      0.10,
      0.42,
    );
  }

  // Subtle progress charge glow behind the pixelized item
  if (charge > 0.04 || boost > 1.05) {
    const baseGlow = grounded ? 0.08 : 0.14;
    const a = Math.min(grounded ? 0.34 : 0.55, baseGlow + charge * (grounded ? 0.18 : 0.28) + (boost - 1) * 0.38);
    batcher.drawRect(cx - Math.floor(sz / 2) - 2, cy - Math.floor(sz / 2) - 2, sz + 4, sz + 4, glow[0], glow[1], glow[2], a, true);
  }

  batcher.drawItemSprite({
    slot,
    x: cx,
    y: cy,
    w: sz,
    h: sz,
    r: boost,
    g: boost,
    b: boost,
  });
  return true;
}

export interface SkillingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  frame: string;
}

export class SkillingJuiceController {
  public completionTimer = 0;
  public propRecoilTimer = 0;
  public propFlashTimer = 0;
  public shakeTimer = 0;
  public shakeIntensity = 0;
  public doubleBurstTimer = 0;
  private burstKind: 'spark' | 'celestial' | 'crack' = 'spark';
  private burstTimer = 0;
  private burstDuration = 0.42;
  private lastImpactBucket = -1;
  private displayProgress = 0;
  private targetProgress = 0;
  private durationSec = 0;
  private progressActive = false;
  private hasSyncedProgress = false;
  private readonly popups: FloatingYieldPopup[] = [];
  private readonly particles: SkillingParticle[] = [];

  public reset(): void {
    this.completionTimer = this.propRecoilTimer = this.propFlashTimer = this.shakeTimer = this.shakeIntensity = this.burstTimer = this.doubleBurstTimer = 0;
    this.lastImpactBucket = -1;
    this.displayProgress = 0;
    this.targetProgress = 0;
    this.durationSec = 0;
    this.progressActive = false;
    this.hasSyncedProgress = false;
    this.popups.length = 0;
    this.particles.length = 0;
  }

  public syncProgress(targetProgress: number, durationSec: number, isActive: boolean): void {
    const clamped = Math.min(0.999, Math.max(0, Number.isFinite(targetProgress) ? targetProgress : 0));
    this.progressActive = isActive;
    this.durationSec = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
    if (!isActive) {
      this.displayProgress = 0;
      this.targetProgress = 0;
      this.hasSyncedProgress = false;
      return;
    }
    if (!this.hasSyncedProgress || clamped < this.targetProgress - 0.35 || Math.abs(clamped - this.displayProgress) > 0.45) {
      this.displayProgress = clamped;
      this.hasSyncedProgress = true;
    }
    this.targetProgress = clamped;
  }

  public getDisplayProgress(): number {
    return this.displayProgress;
  }

  public getPopupCount(): number {
    return this.popups.length;
  }

  public getParticleCount(): number {
    return this.particles.length;
  }

  public getPopups(): readonly FloatingYieldPopup[] {
    return this.popups;
  }

  public addParticle(p: SkillingParticle, cap = 44): void {
    this.particles.push(p);
    if (this.particles.length > cap) this.particles.splice(0, this.particles.length - cap);
  }

  public spawnRadialParticles(cx: number, cy: number, count: number, primaryFrame: string, altFrame: string, cap = 44): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const spd = 22 + ((i * 17) % 36);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0,
        maxLife: 0.45 + (i % 3) * 0.14,
        frame: i % 2 === 0 ? primaryFrame : altFrame,
      });
    }
    if (this.particles.length > cap) this.particles.splice(0, this.particles.length - cap);
  }

  public update(dt: number, vyDamp = 1): void {
    this.completionTimer = Math.max(0, this.completionTimer - dt);
    this.propRecoilTimer = Math.max(0, this.propRecoilTimer - dt);
    this.propFlashTimer = Math.max(0, this.propFlashTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.burstTimer = Math.max(0, this.burstTimer - dt);
    this.doubleBurstTimer = Math.max(0, this.doubleBurstTimer - dt);
    if (this.progressActive) {
      if (this.durationSec > 0) {
        this.displayProgress = (this.displayProgress + dt / this.durationSec) % 1.0;
        const delta = this.targetProgress - this.displayProgress;
        if (Math.abs(delta) < 0.35) {
          this.displayProgress = Math.min(0.999, Math.max(0, this.displayProgress + delta * Math.min(1, dt * 4)));
        }
      } else {
        this.displayProgress += (this.targetProgress - this.displayProgress) * Math.min(1, dt * 10);
      }
    } else {
      this.displayProgress = 0;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life += dt;
      p.y -= 16 * dt;
      if (p.life >= p.maxLife) this.popups.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (vyDamp !== 1) p.vy *= vyDamp;
      }
    }
  }

  public renderParticles(batcher: WebGL2SpriteBatcher, tint: RGB, sx = 0, sy = 0): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      const isSteam = p.frame === 'steam_puff';
      const scale = isSteam ? 1.1 : 1.45;
      batcher.drawSprite({
        frame: p.frame,
        x: Math.round(p.x + sx),
        y: Math.round(p.y + sy),
        scaleX: scale,
        scaleY: scale,
        r: isSteam ? 1 : Math.min(1, tint[0] * 1.15),
        g: isSteam ? 1 : Math.min(1, tint[1] * 1.15),
        b: isSteam ? 1 : Math.min(1, tint[2] * 1.15),
        a: isSteam ? alpha : Math.min(1, alpha * 1.15),
        additive: !isSteam,
      });
    }
  }

  public observeCycleImpact(cycle: ActionCycleSample): boolean {
    if (cycle.isImpactFrame && cycle.impactBucket >= 0 && cycle.impactBucket !== this.lastImpactBucket) {
      this.lastImpactBucket = cycle.impactBucket;
      this.propRecoilTimer = Math.max(this.propRecoilTimer, 0.14);
      this.propFlashTimer = Math.max(this.propFlashTimer, 0.1);
      return true;
    }
    if (!cycle.isImpactFrame && cycle.stage === 'windup') this.lastImpactBucket = -1;
    return false;
  }

  public triggerCompletion(opts: {
    anchorX: number;
    anchorY: number;
    yieldLabel: string | null;
    currentCount: number;
    maxCount: number;
    enhancingOutcome?: EnhancingOutcome;
    enhancingLevel?: number | null;
    color: RGB;
    itemHrid?: string | null;
  }): void {
    this.completionTimer = 0.56;
    this.propRecoilTimer = 0.22;
    this.propFlashTimer = 0.18;
    let label = opts.yieldLabel;
    let color = opts.color;
    if (opts.enhancingOutcome === 'success') {
      this.burstKind = 'celestial';
      this.burstDuration = this.burstTimer = 0.58;
      label = opts.enhancingLevel != null ? `+${opts.enhancingLevel}!` : '+1!';
      color = [1, 0.9, 0.34];
    } else if (opts.enhancingOutcome === 'fail') {
      this.burstKind = 'crack';
      this.burstDuration = this.burstTimer = 0.52;
      this.shakeTimer = 0.28;
      this.shakeIntensity = 2;
      label = 'FAIL';
      color = [0.94, 0.42, 0.98];
    } else {
      this.burstKind = 'spark';
      this.burstDuration = this.burstTimer = 0.44;
      label ||= opts.maxCount > 0 && opts.currentCount > 0 ? `${opts.currentCount}/${opts.maxCount}` : '+1';
    }
    let safeY = Math.max(66, Math.min(118, opts.anchorY));
    for (const e of this.popups) {
      if (Math.abs(e.y - safeY) < 12) safeY = Math.max(62, e.y - 12);
    }
    this.popups.push({
      text: label.toUpperCase(),
      x: Math.max(76, Math.min(404, opts.anchorX)),
      y: safeY,
      life: 0,
      maxLife: 1.05,
      color,
      itemHrid: opts.itemHrid ?? null,
    });
    if (this.popups.length > 5) this.popups.shift();
  }

  public triggerDoubleProgress(anchorX: number, anchorY: number): void {
    this.doubleBurstTimer = 0.65;
    this.completionTimer = Math.max(this.completionTimer, 0.5);
    this.propFlashTimer = Math.max(this.propFlashTimer, 0.22);
    this.burstKind = 'spark';
    this.burstDuration = this.burstTimer = 0.52;
    this.popups.push({
      text: '+2!',
      x: Math.max(76, Math.min(404, anchorX)),
      y: Math.max(54, Math.min(112, anchorY)),
      life: 0,
      maxLife: 1.15,
      color: [1.0, 0.90, 0.30],
    });
    if (this.popups.length > 5) this.popups.shift();
  }

  public getPropShakeX(elapsed: number): number {
    return this.propRecoilTimer > 0 ? Math.round(Math.sin(elapsed * 64) * 2) : 0;
  }

  public getPropFlashBoost(): number {
    return this.propFlashTimer > 0 ? 1 + (this.propFlashTimer / 0.18) * 0.38 : 1;
  }

  public getScreenShake(elapsed: number): readonly [number, number] {
    return this.shakeTimer > 0 && this.shakeIntensity > 0
      ? [Math.round(Math.sin(elapsed * 78) * this.shakeIntensity), Math.round(Math.cos(elapsed * 62) * this.shakeIntensity * 0.5)]
      : [0, 0];
  }

  public renderBurst(
    batcher: WebGL2SpriteBatcher,
    cx: number,
    cy: number,
    tint: RGB,
    extras?: ReadonlyMap<string, SecondaryAtlasBinding> | null,
  ): void {
    if (this.burstTimer <= 0) return;
    const idx = Math.floor(Math.min(0.999, Math.max(0, 1 - this.burstTimer / this.burstDuration)) * 4);
    const isSpark = this.burstKind === 'spark';
    const s = this.burstKind === 'celestial' ? 1.9 : 1.8;
    batcher.drawSprite({
      frame: `burst_${this.burstKind}_${idx}`,
      x: Math.round(cx),
      y: Math.round(cy),
      scaleX: s,
      scaleY: s,
      r: isSpark ? Math.min(1, tint[0] * 1.15) : 1,
      g: isSpark ? Math.min(1, tint[1] * 1.15) : 1,
      b: isSpark ? Math.min(1, tint[2] * 1.15) : 1,
      a: 1.0,
      additive: true,
    });
    void extras;
  }

  public renderPopups(batcher: WebGL2SpriteBatcher, itemAtlas?: ItemPixelAtlas | null): void {
    for (const p of this.popups) {
      const alpha = Math.min(1, Math.max(0, 1 - Math.max(0, p.life - 0.55) / (p.maxLife - 0.55)));
      const glyphs = [...p.text].filter((ch) => /[0-9+\-!/CRITKMFAL]/.test(ch));
      let gx = Math.round(p.x - (glyphs.length * 7) / 2);
      const gy = Math.round(p.y);
      if (p.itemHrid && itemAtlas) {
        const slot = itemAtlas.requestItem(p.itemHrid);
        if (slot) {
          batcher.drawItemSprite({
            slot,
            x: gx - 10,
            y: gy + 3,
            w: 16,
            h: 16,
            a: alpha,
          });
        }
      }
      for (const ch of glyphs) {
        batcher.drawSprite({ frame: `glyph_${ch}`, x: gx, y: gy, r: p.color[0], g: p.color[1], b: p.color[2], a: alpha });
        gx += 7;
      }
    }
  }
}
