/**
 * Phase 2 Archetype 3: Wilds & Town (`wilds-town.webp`).
 *
 * 3/4 outdoor pixel biome + market plaza + peaceful idle campfire covering:
 * - `milking` (神圣牧场): Sacred Pasture with starlight cow & milk pail
 * - `foraging` (星光花园): Starlit Garden with luminous crystal herbs
 * - `woodcutting` (远古林地): Ancient Grove with towering starlight oak & timber stump
 * - `market` (银河交易所): Galactic Market plaza stall with lantern & coin shimmer
 * - `idle` (星光营地 · Idle Camp): Peaceful starry campfire night camp
 */

import { isGatheringZone, resolveGatheringNodeSlug } from '../assets/action-node-pixel-atlas.ts';
import type { LoadedAtlas } from '../assets/atlas-cache.ts';
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type { WebGL2SpriteBatcher } from '../render/webgl2-batcher.ts';
import type { SceneInstance, SceneRenderOptions, SecondaryAtlasBinding } from './scene-registry.ts';
import {
  SkillingJuiceController,
  computeActionCycle,
  drawLabyrinthRoomOverlay,
  drawSkillingProgressBar,
  drawSkillingShaderFx,
  drawWorkstationItem,
  resolveSkillChoreography,
  resolveSkillingPalette,
  type SkillingPalette,
} from './skilling-choreography.ts';
import { renderPaperDollHero } from './paper-doll.ts';

export type WildsVariantZone =
  | 'milking'
  | 'foraging'
  | 'woodcutting'
  | 'market'
  | 'idle';

interface WildsVariantConfig {
  readonly zone: WildsVariantZone;
  readonly backdropFrame: string;
  readonly propFrames: readonly [string, string];
  readonly propX: number;
  readonly propY: number;
  readonly secondaryProp?: { readonly frame: string; readonly x: number; readonly y: number };
  readonly heroX: number;
  readonly heroY: number;
  readonly primaryLight: readonly [number, number, number];
  readonly secondaryLight: readonly [number, number, number];
  readonly sparkFrame: string;
  readonly showProgressBar: boolean;
  readonly heroToolPrefix?: string;
  readonly barColor: readonly [number, number, number];
  readonly barHighlight: readonly [number, number, number];
}

export const WILDS_VARIANTS: Readonly<Record<WildsVariantZone, WildsVariantConfig>> = Object.freeze({
  milking: {
    zone: 'milking',
    backdropFrame: 'backdrop_wilds_day',
    propFrames: ['prop_cow_0', 'prop_cow_1'],
    propX: 288,
    propY: 214,
    heroX: 246,
    heroY: 214,
    primaryLight: [0.54, 0.84, 1.0],
    secondaryLight: [0.92, 0.96, 1.0],
    sparkFrame: 'spark_cyan',
    showProgressBar: true,
    heroToolPrefix: 'hero_milking',
    barColor: [0.36, 0.76, 0.96],
    barHighlight: [0.78, 0.94, 1.0],
  },
  foraging: {
    zone: 'foraging',
    backdropFrame: 'backdrop_wilds_day',
    propFrames: ['prop_herbs_0', 'prop_herbs_1'],
    propX: 286,
    propY: 212,
    heroX: 246,
    heroY: 214,
    primaryLight: [0.46, 0.94, 0.56],
    secondaryLight: [0.36, 0.86, 1.0],
    sparkFrame: 'spark_leaf',
    showProgressBar: true,
    heroToolPrefix: 'hero_foraging',
    barColor: [0.32, 0.82, 0.48],
    barHighlight: [0.74, 1.0, 0.78],
  },
  woodcutting: {
    zone: 'woodcutting',
    backdropFrame: 'backdrop_wilds_day',
    propFrames: ['prop_tree_ancient', 'prop_tree_ancient'],
    propX: 294,
    propY: 216,
    secondaryProp: { frame: 'prop_stump', x: 382, y: 222 },
    heroX: 258,
    heroY: 216,
    primaryLight: [0.36, 0.88, 0.58],
    secondaryLight: [0.34, 0.84, 1.0],
    sparkFrame: 'spark_leaf',
    showProgressBar: true,
    heroToolPrefix: 'hero_woodcutting',
    barColor: [0.26, 0.78, 0.48],
    barHighlight: [0.68, 0.98, 0.74],
  },
  market: {
    zone: 'market',
    backdropFrame: 'backdrop_market',
    propFrames: ['prop_market_stall', 'prop_market_stall'],
    propX: 280,
    propY: 214,
    heroX: 162,
    heroY: 216,
    primaryLight: [1.0, 0.78, 0.32],
    secondaryLight: [1.0, 0.62, 0.24],
    sparkFrame: 'spark_gold',
    showProgressBar: false,
    barColor: [0.92, 0.72, 0.26],
    barHighlight: [1.0, 0.92, 0.56],
  },
  idle: {
    zone: 'idle',
    backdropFrame: 'backdrop_night_camp',
    propFrames: ['prop_campfire_0', 'prop_campfire_1'],
    propX: 244,
    propY: 214,
    secondaryProp: { frame: 'prop_tent', x: 356, y: 204 },
    heroX: 174,
    heroY: 214,
    primaryLight: [1.0, 0.56, 0.22],
    secondaryLight: [1.0, 0.82, 0.36],
    sparkFrame: 'spark_ember',
    showProgressBar: false,
    barColor: [0.46, 0.78, 1.0],
    barHighlight: [0.78, 0.92, 1.0],
  },
});

export class WildsTownScene implements SceneInstance {
  public readonly atlasId = 'wilds-town';
  private readonly variant: WildsVariantConfig;

  private elapsed = 0;
  private lastCompletionCount = 0;
  private lastDoubleProgressSeq = 0;
  private ambientTimer = 0;
  private readonly juice = new SkillingJuiceController();

  constructor(zone: WildsVariantZone) {
    this.variant = WILDS_VARIANTS[zone];
  }

  public getZone(): IslandZone {
    return this.variant.zone;
  }

  public enter(state: MirrorState): void {
    this.elapsed = 0;
    this.ambientTimer = 0;
    this.lastCompletionCount = state.completionCount;
    this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0;
    this.juice.reset();
    const active = this.variant.showProgressBar && (state.progress > 0.001 || (state.zone !== 'idle' && Boolean(state.actionHrid)));
    this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
  }

  public exit(): void {
    this.juice.reset();
  }

  private getFallbackPalette(): SkillingPalette {
    const v = this.variant;
    return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.secondaryLight };
  }

  public onStateUpdate(state: MirrorState): void {
    const active = this.variant.showProgressBar && (state.progress > 0.001 || this.juice.completionTimer > 0 || (state.zone !== 'idle' && Boolean(state.actionHrid)));
    this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    if (state.completionCount > this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
      const pal = resolveSkillingPalette(state.skilling?.tierPalette ?? 'standard', this.elapsed, this.getFallbackPalette());
      this.juice.triggerCompletion({
        anchorX: this.variant.propX - 8,
        anchorY: this.variant.zone === 'woodcutting' ? 92 : 112,
        yieldLabel: state.skilling?.recentYieldLabel ?? null,
        currentCount: state.skilling?.currentCount ?? state.currentCount ?? 0,
        maxCount: state.skilling?.maxCount ?? state.maxCount ?? 0,
        color: pal.barHighlight,
        itemHrid: state.skilling?.targetItemHrid ?? null,
      });
      this.juice.spawnRadialParticles(this.variant.propX - 16, this.variant.propY - 28, 16, this.variant.sparkFrame, 'spark_gold', 48);
      if (this.variant.zone === 'woodcutting') {
        this.juice.spawnRadialParticles(this.variant.propX - 4, this.variant.propY - 72, 10, 'spark_leaf', 'spark_gold', 48);
      }
    } else if (state.completionCount < this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
    }
    const dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
    if (dblSeq > this.lastDoubleProgressSeq) {
      this.lastDoubleProgressSeq = dblSeq;
      this.juice.triggerDoubleProgress(240, 82);
      this.juice.spawnRadialParticles(this.variant.propX - 16, this.variant.propY - 30, 24, 'spark_gold', this.variant.sparkFrame, 48);
    }
  }

  public update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.elapsed += dt;
    this.juice.update(dt);
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.3) {
      this.ambientTimer = 0;
      const seed = Math.floor(this.elapsed * 13);
      this.juice.addParticle({
        x: this.variant.propX + ((seed * 23) % 36) - 18,
        y: this.variant.zone === 'woodcutting' ? 148 : this.variant.propY - 30,
        vx: ((seed % 5) - 2) * 4,
        vy: this.variant.zone === 'woodcutting' ? 12 + (seed % 8) : -14 - (seed % 10),
        life: 0,
        maxLife: 1.0,
        frame: this.variant.sparkFrame,
      }, 40);
    }
  }

  public render(
    batcher: WebGL2SpriteBatcher,
    _atlas: LoadedAtlas | null,
    state: MirrorState,
    _secondary?: SecondaryAtlasBinding | null,
    extras?: ReadonlyMap<string, SecondaryAtlasBinding> | null,
    options?: SceneRenderOptions,
  ): void {
    const t = this.elapsed;
    const v = this.variant;
    const rawProgress = Math.min(1, Math.max(0, state.progress));
    const isGathering =
      v.showProgressBar &&
      (rawProgress > 0.001 ||
        this.juice.completionTimer > 0 ||
        (state.zone !== 'idle' && Boolean(state.actionHrid)));
    this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, isGathering);
    const progress = this.juice.getDisplayProgress();
    const pal = resolveSkillingPalette(state.skilling?.tierPalette ?? 'standard', t, this.getFallbackPalette());
    const cycle = computeActionCycle(progress, t, this.juice.completionTimer, isGathering);
    if (this.juice.observeCycleImpact(cycle)) {
      this.juice.spawnRadialParticles(v.propX - 16, v.propY - 26, 9, v.sparkFrame, 'spark_gold', 48);
      if (v.zone === 'woodcutting') {
        this.juice.spawnRadialParticles(v.propX - 4, v.propY - 68, 5, 'spark_leaf', 'spark_gold', 48);
      }
    }

    const parallaxX = v.zone === 'market' ? 0 : Math.round(Math.sin(t * 0.22) * 1.5);
    batcher.drawSprite({ frame: v.backdropFrame, x: parallaxX, y: 0 });
    if (v.secondaryProp) batcher.drawSprite({ frame: v.secondaryProp.frame, x: v.secondaryProp.x, y: v.secondaryProp.y });

    batcher.drawSprite({ frame: 'hero_shadow', x: v.heroX + 2, y: v.heroY + 2 });
    batcher.drawSprite({ frame: 'hero_shadow', x: v.propX, y: v.propY + 2, scaleX: 2, scaleY: 1 });

    const propShakeX = this.juice.getPropShakeX(t);
    const flashBoost = this.juice.getPropFlashBoost();
    const actionNodeAtlas = options?.actionNodeAtlas ?? null;
    const nodeSlug = isGatheringZone(v.zone) ? resolveGatheringNodeSlug(v.zone, state) : null;
    const nodeSlot =
      nodeSlug && actionNodeAtlas && isGatheringZone(v.zone)
        ? actionNodeAtlas.requestOrGet(batcher.getWebGLContext(), nodeSlug, v.zone)
        : null;
    if (nodeSlot && actionNodeAtlas && typeof batcher.drawActionNodeSprite === 'function') {
      batcher.drawActionNodeSprite({
        atlas: actionNodeAtlas,
        slot: nodeSlot,
        x: v.propX + propShakeX,
        y: v.propY,
        r: flashBoost,
        g: flashBoost,
        b: flashBoost,
      });
    } else {
      const tier = state.skilling?.tierPalette ?? 'standard';
      const tierTintMix = tier === 'standard' ? 0 : v.zone === 'milking' ? 0.36 : 0.30;
      const propFrame = Math.floor(t * (v.zone === 'idle' ? 6.0 : 2.4)) % 2 === 0 ? v.propFrames[0] : v.propFrames[1];
      batcher.drawSprite({
        frame: propFrame,
        x: v.propX + propShakeX,
        y: v.propY,
        r: (1 - tierTintMix + pal.tint[0] * tierTintMix) * flashBoost,
        g: (1 - tierTintMix + pal.tint[1] * tierTintMix) * flashBoost,
        b: (1 - tierTintMix + pal.tint[2] * tierTintMix) * flashBoost,
      });
    }

    const itemAtlas = options?.itemAtlas ?? null;
    if (isGathering && state.skilling?.targetItemHrid) {
      drawWorkstationItem(batcher, itemAtlas, state.skilling.targetItemHrid, {
        x: v.propX + propShakeX,
        y: v.zone === 'woodcutting' ? v.propY - 58 : v.propY - 40,
        progress,
        elapsed: t,
        isImpact: cycle.isImpactFrame,
        flashBoost,
        glowColor: pal.barHighlight,
      });
    }

    const drewPaperDoll = renderPaperDollHero(batcher, {
      x: v.heroX,
      y: v.heroY,
      elapsed: t,
      equipment: state.equipment,
      itemAtlas,
      paperDollAtlas: options?.paperDollAtlas ?? null,
      appearanceMode: options?.appearanceMode,
      avatarAtlas: options?.avatarAtlas ?? null,
      avatarHrid: state.avatarHrid,
      avatarOutfitHrid: state.avatarOutfitHrid,
      choreography: resolveSkillChoreography(v.zone),
      activeToolHrid: isGathering ? (state.skilling?.activeToolHrid ?? null) : null,
      swingPhase: isGathering ? (cycle.frameIndex / 3) : 0,
      isActing: isGathering,
    });
    if (!drewPaperDoll) {
      const capeFrame = Math.floor(t * (v.zone === 'idle' ? 2.5 : 4.8)) % 2 === 0 ? 'hero_cape_0' : 'hero_cape_1';
      const bodyFrame = isGathering && v.heroToolPrefix
        ? `${v.heroToolPrefix}_${cycle.frameIndex}`
        : Math.floor(t * 2.0) % 2 === 0 ? 'hero_idle_0' : 'hero_idle_1';
      batcher.drawSprite({ frame: capeFrame, x: v.heroX + cycle.lungeX, y: v.heroY });
      batcher.drawSprite({ frame: bodyFrame, x: v.heroX + cycle.lungeX, y: v.heroY });
    }

    if (v.showProgressBar && !options?.bannerMode) drawSkillingProgressBar(batcher, progress, pal);
    drawLabyrinthRoomOverlay(batcher, t, state.labyrinth, this.juice.doubleBurstTimer);
    this.juice.renderPopups(batcher, itemAtlas);
    batcher.flushAlpha();
    batcher.flushItems?.(itemAtlas);

    drawSkillingShaderFx(
      batcher, t, v.propX, v.propY, v.propX, v.zone === 'woodcutting' ? v.propY - 64 : v.propY - 26,
      v.heroX + 8, v.heroY - 24,
      v.zone === 'idle' ? 1.15 + 0.18 * Math.sin(t * 7.5) : 0.78 + progress * 0.3 + this.juice.completionTimer * 0.55,
      this.juice.propFlashTimer * 1.2, pal,
    );

    this.juice.renderBurst(batcher, v.propX - 16, v.propY - 32, pal.tint, extras);
    this.juice.renderParticles(batcher, pal.tint);
    batcher.flushAdditive();
  }
}
