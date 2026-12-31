/**
 * Phase 2 Archetype 2: Indoor Workshop (`indoor-workshop.webp`).
 *
 * Warm Rune Hunters-style wooden/stone interior with dynamic 2D point lights
 * (hearth & workstation glow) covering all 5 MWI production skills via Prefab Variants:
 * - `cheesesmithing` (奶酪铁砧): Forge anvil, warm orange glow
 * - `crafting` (制作工台): Artisan workbench, amber glow
 * - `tailoring` (缝纫纺车): Astral spinning loom, indigo glow
 * - `cooking` (像素灶台): Pixel hearth stove, fire glow
 * - `brewing` (冲泡茶炉): Jade tea kiln, jade glow
 */

import type { LoadedAtlas } from '../assets/atlas-cache.ts';
import type { IslandZone, MaterialTier, MirrorState } from '../core/state-mirror.ts';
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
  sampleChoreographyPose,
  type SkillingPalette,
} from './skilling-choreography.ts';
import { renderPaperDollHero } from './paper-doll.ts';

const CHEESE_GEAR_WORD_RE =
  /(?:sword|mace|spear|bulwark|helmet|plate|boots|gauntlets|brush|shears|hatchet|hammer|chisel|needle|spatula|pot|alembic|enhancer|buckler|shield|axe|armor|weapon|tool|platebody|platelegs|剑|锤|矛|盾|头盔|板甲|胸甲|护腿|靴|手套|刷|剪|斧|凿|针|锅|器|甲|武器|工具|护手|护胫)/i;

export function isCheeseCraftAction(
  targetSlug?: string | null,
  actionName?: string | null,
): boolean {
  const slug = targetSlug?.trim().toLowerCase() ?? '';
  if (slug) {
    return slug === 'cheese' || slug.endsWith('_cheese');
  }
  const name = actionName?.trim() ?? '';
  if (!name) return false;
  if (/(?:奶酪|\bcheese\b)/i.test(name) && !CHEESE_GEAR_WORD_RE.test(name)) {
    return true;
  }
  return false;
}

export function resolveCheeseSpriteFrame(tier: MaterialTier): string {
  switch (tier) {
    case 'verdant':
      return 'cheese_verdant';
    case 'azure':
      return 'cheese_azure';
    case 'burble':
    case 'arcane':
      return 'cheese_burble';
    case 'crimson':
      return 'cheese_crimson';
    case 'rainbow':
      return 'cheese_rainbow';
    case 'holy':
      return 'cheese_holy';
    case 'eternal':
      return 'cheese_eternal';
    default:
      return 'cheese_standard';
  }
}

export type WorkshopVariantZone =
  | 'cheesesmithing'
  | 'crafting'
  | 'tailoring'
  | 'cooking'
  | 'brewing';

interface WorkshopVariantConfig {
  readonly zone: WorkshopVariantZone;
  readonly stationFrame: string;
  readonly stationItemAnchor: readonly [number, number];
  readonly heroToolPrefix: string;
  readonly primaryLight: readonly [number, number, number];
  readonly secondaryLight: readonly [number, number, number];
  readonly sparkFrame: string;
  readonly usesSteam: boolean;
  readonly barColor: readonly [number, number, number];
  readonly barHighlight: readonly [number, number, number];
}

export const WORKSHOP_VARIANTS: Readonly<Record<WorkshopVariantZone, WorkshopVariantConfig>> = Object.freeze({
  cheesesmithing: {
    zone: 'cheesesmithing',
    stationFrame: 'station_cheesesmithing',
    stationItemAnchor: [18, -44],
    heroToolPrefix: 'hero_smithing',
    primaryLight: [1.0, 0.58, 0.22],
    secondaryLight: [1.0, 0.84, 0.36],
    sparkFrame: 'spark_orange',
    usesSteam: false,
    barColor: [0.92, 0.52, 0.18],
    barHighlight: [1.0, 0.82, 0.42],
  },
  crafting: {
    zone: 'crafting',
    stationFrame: 'station_crafting',
    stationItemAnchor: [22, -45],
    heroToolPrefix: 'hero_crafting',
    primaryLight: [0.96, 0.74, 0.32],
    secondaryLight: [0.86, 0.64, 0.28],
    sparkFrame: 'spark_gold',
    usesSteam: false,
    barColor: [0.84, 0.64, 0.28],
    barHighlight: [1.0, 0.88, 0.56],
  },
  tailoring: {
    zone: 'tailoring',
    stationFrame: 'station_tailoring',
    stationItemAnchor: [26, -42],
    heroToolPrefix: 'hero_tailoring',
    primaryLight: [0.58, 0.42, 0.98],
    secondaryLight: [0.92, 0.64, 1.0],
    sparkFrame: 'spark_indigo',
    usesSteam: false,
    barColor: [0.54, 0.42, 0.88],
    barHighlight: [0.84, 0.72, 1.0],
  },
  cooking: {
    zone: 'cooking',
    stationFrame: 'station_cooking',
    stationItemAnchor: [28, -45],
    heroToolPrefix: 'hero_cooking',
    primaryLight: [1.0, 0.46, 0.20],
    secondaryLight: [1.0, 0.76, 0.32],
    sparkFrame: 'spark_orange',
    usesSteam: true,
    barColor: [0.92, 0.42, 0.22],
    barHighlight: [1.0, 0.76, 0.46],
  },
  brewing: {
    zone: 'brewing',
    stationFrame: 'station_brewing',
    stationItemAnchor: [28, -44],
    heroToolPrefix: 'hero_brewing',
    primaryLight: [0.24, 0.86, 0.74],
    secondaryLight: [0.64, 0.96, 0.84],
    sparkFrame: 'spark_jade',
    usesSteam: true,
    barColor: [0.22, 0.76, 0.66],
    barHighlight: [0.64, 0.98, 0.88],
  },
});

export class IndoorWorkshopScene implements SceneInstance {
  public readonly atlasId = 'indoor-workshop';
  private readonly variant: WorkshopVariantConfig;

  private elapsed = 0;
  private lastCompletionCount = 0;
  private lastDoubleProgressSeq = 0;
  private ambientTimer = 0;
  private isCheesePressActive = false;
  private readonly juice = new SkillingJuiceController();

  constructor(zone: WorkshopVariantZone) {
    this.variant = WORKSHOP_VARIANTS[zone];
  }

  public getZone(): IslandZone {
    return this.variant.zone;
  }

  public enter(state: MirrorState): void {
    this.elapsed = 0;
    this.ambientTimer = 0;
    this.lastCompletionCount = state.completionCount;
    this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0;
    this.isCheesePressActive =
      this.variant.zone === 'cheesesmithing' &&
      isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
    this.juice.reset();
    const active = state.zone !== 'idle' && (state.progress > 0.001 || Boolean(state.actionHrid));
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
    this.isCheesePressActive =
      this.variant.zone === 'cheesesmithing' &&
      isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
    const active = state.zone !== 'idle' && (state.progress > 0.001 || this.juice.completionTimer > 0 || Boolean(state.actionHrid));
    this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    if (state.completionCount > this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
      const pal = resolveSkillingPalette(state.skilling?.tierPalette ?? 'standard', this.elapsed, this.getFallbackPalette());
      this.juice.triggerCompletion({
        anchorX: 254,
        anchorY: 110,
        yieldLabel: state.skilling?.recentYieldLabel ?? null,
        currentCount: state.skilling?.currentCount ?? state.currentCount ?? 0,
        maxCount: state.skilling?.maxCount ?? state.maxCount ?? 0,
        color: pal.barHighlight,
        itemHrid: state.skilling?.targetItemHrid ?? null,
      });
      this.juice.spawnRadialParticles(238, 174, 20, this.variant.sparkFrame, 'spark_gold', 48);
    } else if (state.completionCount < this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
    }
    const dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
    if (dblSeq > this.lastDoubleProgressSeq) {
      this.lastDoubleProgressSeq = dblSeq;
      this.juice.triggerDoubleProgress(240, 82);
      this.juice.spawnRadialParticles(240, 152, 24, 'spark_gold', this.variant.sparkFrame, 48);
    }
  }

  public update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.elapsed += dt;
    this.juice.update(dt);
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.28) {
      this.ambientTimer = 0;
      const seed = Math.floor(this.elapsed * 11);
      const emitSteam = this.variant.usesSteam || this.isCheesePressActive;
      this.juice.addParticle({
        x: (this.isCheesePressActive ? 236 : 254) + ((seed * 19) % 24) - 12,
        y: 162,
        vx: ((seed % 5) - 2) * 3,
        vy: -16 - (seed % 10),
        life: 0,
        maxLife: 0.9,
        frame: emitSteam ? 'steam_puff' : this.variant.sparkFrame,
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
    const tier = state.skilling?.tierPalette ?? 'standard';
    const cheeseCraft =
      v.zone === 'cheesesmithing' &&
      isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
    this.isCheesePressActive = cheeseCraft;
    const rawProgress = Math.min(1, Math.max(0, state.progress));
    const working =
      rawProgress > 0.001 ||
      this.juice.completionTimer > 0 ||
      (state.zone !== 'idle' && Boolean(state.actionHrid));
    this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, working);
    const progress = this.juice.getDisplayProgress();
    const pal = resolveSkillingPalette(tier, t, this.getFallbackPalette());
    const cycle = computeActionCycle(progress, t, this.juice.completionTimer, working);
    const choreography = resolveSkillChoreography(v.zone, { isCheesePress: cheeseCraft });
    const pose = sampleChoreographyPose(choreography, t, cycle, working);

    const heroX = 200;
    const heroY = 212;
    const stationX = 272;
    const stationY = 212;

    if (this.juice.observeCycleImpact(cycle)) {
      if (pose.allowImpactSparks) {
        this.juice.spawnRadialParticles(stationX - 18, stationY - 40, 10, v.sparkFrame, 'spark_gold', 48);
      } else {
        const cfg =
          choreography === 'pour_stir' ? [4, -10, -54, 6, 3, -18, 0.95, 'steam_puff', 'spark_jade'] as const
          : choreography === 'toss_cook' ? [5, -22, -46, 5, 6, -24, 0.72, 'steam_puff', 'spark_gold'] as const
          : choreography === 'weave_stitch' ? [4, -16, -48, 7, -4, -10, 0.68, 'spark_indigo', 'spark_indigo'] as const
          : [3, -24, -46, 6, 4, -14, 0.85, 'steam_puff', 'steam_puff'] as const;
        for (let i = 0; i < cfg[0]; i++) {
          this.juice.addParticle({
            x: stationX + cfg[1] + (i - 1.5) * cfg[3],
            y: stationY + cfg[2],
            vx: (i - 1.5) * cfg[4],
            vy: cfg[5] - (i % 2) * 5,
            life: 0,
            maxLife: cfg[6],
            frame: i % 2 === 0 ? cfg[7] : cfg[8],
          }, 48);
        }
      }
    }

    batcher.drawSprite({ frame: 'backdrop_workshop', x: 0, y: 0 });
    batcher.drawSprite({ frame: Math.floor(t * 7.0) % 2 === 0 ? 'hearth_fire_0' : 'hearth_fire_1', x: 85, y: 158 });
    batcher.drawSprite({ frame: 'prop_rack', x: 406, y: 184 });

    batcher.drawSprite({ frame: 'hero_shadow', x: heroX + 2, y: heroY + 2 });
    batcher.drawSprite({ frame: 'hero_shadow', x: stationX, y: stationY + 2, scaleX: 2.3, scaleY: 1 });

    const propShakeX = pose.allowPropShake ? this.juice.getPropShakeX(t) : 0;
    const flashBoost = pose.allowPropShake ? this.juice.getPropFlashBoost() : 1;
    const stationFrame = cheeseCraft ? 'station_cheese_press' : v.stationFrame;
    const tierMix = tier === 'standard' || cheeseCraft || v.zone === 'brewing' ? 0 : 0.20;
    batcher.drawSprite({
      frame: stationFrame,
      x: stationX + propShakeX,
      y: stationY,
      r: (1 - tierMix + pal.tint[0] * tierMix) * flashBoost,
      g: (1 - tierMix + pal.tint[1] * tierMix) * flashBoost,
      b: (1 - tierMix + pal.tint[2] * tierMix) * flashBoost,
    });

    const itemAtlas = options?.itemAtlas ?? null;
    const [itemAnchorDx, itemAnchorDy] = cheeseCraft ? [21, -43] : v.stationItemAnchor;
    const drewWorkItem =
      working &&
      drawWorkstationItem(batcher, itemAtlas, state.skilling?.targetItemHrid, {
        x: stationX + itemAnchorDx + propShakeX,
        y: stationY + itemAnchorDy,
        progress,
        elapsed: t,
        isImpact: pose.allowPropShake && cycle.isImpactFrame,
        flashBoost,
        glowColor: pal.barHighlight,
        grounded: true,
        size: 20,
      });

    if (cheeseCraft && !drewWorkItem) {
      const cheeseFrame = resolveCheeseSpriteFrame(tier);
      batcher.drawSprite({
        frame: cheeseFrame,
        x: stationX + 21 + propShakeX,
        y: stationY - 37,
        r: flashBoost,
        g: flashBoost,
        b: flashBoost,
      });
    }

    const drewPaperDoll = renderPaperDollHero(batcher, {
      x: heroX,
      y: heroY,
      elapsed: t,
      equipment: state.equipment,
      itemAtlas,
      paperDollAtlas: options?.paperDollAtlas ?? null,
      appearanceMode: options?.appearanceMode,
      avatarAtlas: options?.avatarAtlas ?? null,
      avatarHrid: state.avatarHrid,
      avatarOutfitHrid: state.avatarOutfitHrid,
      choreography,
      frameIndex: pose.frameIndex,
      activeToolHrid: working ? (state.skilling?.activeToolHrid ?? null) : null,
      swingPhase: working ? (cycle.frameIndex / 3) : 0,
      isActing: working,
    });
    if (!drewPaperDoll) {
      const capeFrame = Math.floor(t * 4.5) % 2 === 0 ? 'hero_cape_0' : 'hero_cape_1';
      const toolPrefix = cheeseCraft ? 'hero_cheesemaking' : v.heroToolPrefix;
      const bodyFrame = working
        ? `${toolPrefix}_${pose.frameIndex}`
        : Math.floor(t * 2.2) % 2 === 0 ? 'hero_idle_0' : 'hero_idle_1';
      batcher.drawSprite({ frame: capeFrame, x: heroX + pose.bodyOffsetX, y: heroY });
      batcher.drawSprite({ frame: bodyFrame, x: heroX + pose.bodyOffsetX, y: heroY });
    }

    if (!options?.bannerMode) drawSkillingProgressBar(batcher, progress, pal);
    drawLabyrinthRoomOverlay(batcher, t, state.labyrinth, this.juice.doubleBurstTimer);
    this.juice.renderPopups(batcher, itemAtlas);
    batcher.flushAlpha();
    batcher.flushItems?.(itemAtlas);

    drawSkillingShaderFx(
      batcher, t, stationX, stationY, stationX, stationY - 34, 85, 140,
      0.95 + progress * 0.35 + this.juice.completionTimer * 0.65,
      this.juice.propFlashTimer * 1.4, pal, 0, 0, [1.0, 0.54, 0.2],
    );

    this.juice.renderBurst(batcher, stationX - 18, stationY - 38, pal.tint, extras);
    this.juice.renderParticles(batcher, pal.tint);
    batcher.flushAlpha();
    batcher.flushAdditive();
  }
}
