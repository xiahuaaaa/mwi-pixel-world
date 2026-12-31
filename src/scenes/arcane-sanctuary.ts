/**
 * Phase 2 Archetype 1: Arcane Sanctuary (`arcane-sanctuary.webp`).
 *
 * Data-driven Type Object + Prefab Variant scene covering:
 * - `enhancing` (强化祭坛 · Enhancement Altar): Starlit stone sanctum, glowing purple-gold
 *   celestial anvil/altar, levitating item pulsing with real `state.progress`, astral lightning
 *   sparks on `completionCount` tick, hero channeling/forging animation.
 * - `alchemy` (炼金坩埚 · Alchemy Lab): Bubbling emerald cauldron, glowing potion shelves,
 *   rising alchemy bubbles & emerald sparks.
 * - `labyrinth` (迷宫石门 · Shroud Labyrinth): Ancient glowing labyrinth portal arch,
 *   flickering blue torches, swirling astral aura.
 */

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

export type ArcaneVariantZone = 'enhancing' | 'alchemy' | 'labyrinth';

interface ArcaneVariantConfig {
  readonly zone: ArcaneVariantZone;
  readonly centerProp: string;
  readonly centerPropY: number;
  readonly heroToolPrefix?: string;
  readonly runeColor: readonly [number, number, number];
  readonly primaryLight: readonly [number, number, number];
  readonly secondaryLight: readonly [number, number, number];
  readonly sparkFrame: string;
  readonly secondarySparkFrame: string;
  readonly barColor: readonly [number, number, number];
  readonly barHighlight: readonly [number, number, number];
  readonly completionGlyph: string;
}

export const ARCANE_VARIANTS: Readonly<Record<ArcaneVariantZone, ArcaneVariantConfig>> = Object.freeze({
  enhancing: {
    zone: 'enhancing',
    centerProp: 'altar_enhancing',
    centerPropY: 204,
    heroToolPrefix: 'hero_enhancing',
    runeColor: [0.76, 0.44, 1.0],
    primaryLight: [0.98, 0.76, 0.28],
    secondaryLight: [0.68, 0.36, 1.0],
    sparkFrame: 'spark_gold',
    secondarySparkFrame: 'spark_violet',
    barColor: [0.66, 0.38, 0.96],
    barHighlight: [1.0, 0.84, 0.36],
    completionGlyph: '1',
  },
  alchemy: {
    zone: 'alchemy',
    centerProp: 'cauldron_alchemy',
    centerPropY: 204,
    heroToolPrefix: 'hero_alchemy',
    runeColor: [0.24, 0.88, 0.58],
    primaryLight: [0.22, 0.92, 0.56],
    secondaryLight: [0.96, 0.62, 0.24],
    sparkFrame: 'spark_emerald',
    secondarySparkFrame: 'bubble_emerald',
    barColor: [0.18, 0.76, 0.48],
    barHighlight: [0.62, 1.0, 0.78],
    completionGlyph: '1',
  },
  labyrinth: {
    zone: 'labyrinth',
    centerProp: 'portal_labyrinth',
    centerPropY: 198,
    runeColor: [0.28, 0.74, 1.0],
    primaryLight: [0.46, 0.32, 0.98],
    secondaryLight: [0.24, 0.84, 1.0],
    sparkFrame: 'spark_cyan',
    secondarySparkFrame: 'spark_violet',
    barColor: [0.34, 0.62, 0.98],
    barHighlight: [0.74, 0.92, 1.0],
    completionGlyph: '1',
  },
});

export class ArcaneSanctuaryScene implements SceneInstance {
  public readonly atlasId = 'arcane-sanctuary';
  private readonly variant: ArcaneVariantConfig;

  private elapsed = 0;
  private lastCompletionCount = 0;
  private lastDoubleProgressSeq = 0;
  private ambientTimer = 0;
  private readonly juice = new SkillingJuiceController();

  constructor(zone: ArcaneVariantZone) {
    this.variant = ARCANE_VARIANTS[zone];
  }

  public getZone(): IslandZone {
    return this.variant.zone;
  }

  public getParticleCount(): number {
    return this.juice.getParticleCount();
  }

  public getPopupCount(): number {
    return this.juice.getPopupCount();
  }

  public enter(state: MirrorState): void {
    this.elapsed = 0;
    this.ambientTimer = 0;
    this.lastCompletionCount = state.completionCount;
    this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0;
    this.juice.reset();
    const active = state.zone !== 'idle' && (state.progress > 0.001 || Boolean(state.actionHrid));
    this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    if (this.variant.zone === 'labyrinth' && state.labyrinth?.roomType === 'treasure') {
      // Trigger golden celebration shower & burst on entering a Labyrinth Treasure room
      this.juice.triggerCompletion({
        anchorX: 240,
        anchorY: 88,
        yieldLabel: '+1!',
        currentCount: 1,
        maxCount: 1,
        enhancingOutcome: 'success',
        color: [1.0, 0.90, 0.34],
      });
      this.juice.spawnRadialParticles(240, 148, 28, 'spark_gold', 'spark_cyan', 48);
    }
  }

  public exit(): void {
    this.juice.reset();
  }

  private getFallbackPalette(): SkillingPalette {
    const v = this.variant;
    return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.runeColor };
  }

  public onStateUpdate(state: MirrorState): void {
    const sk = state.skilling;
    const active = state.zone !== 'idle' && (state.progress > 0.001 || this.juice.completionTimer > 0 || Boolean(state.actionHrid));
    this.juice.syncProgress(state.progress, sk?.durationSec ?? 0, active);
    const outcome = sk?.enhancingOutcome ?? 'none';
    const outcomeFired = this.variant.zone === 'enhancing' && outcome !== 'none';
    if (state.completionCount > this.lastCompletionCount || outcomeFired) {
      this.lastCompletionCount = state.completionCount;
      const pal = resolveSkillingPalette(
        sk?.tierPalette ?? 'standard',
        this.elapsed,
        this.getFallbackPalette(),
        this.variant.zone === 'alchemy' ? sk?.alchemyMode : null,
      );
      this.juice.triggerCompletion({
        anchorX: 240,
        anchorY: 96,
        yieldLabel: sk?.recentYieldLabel ?? null,
        currentCount: sk?.currentCount ?? state.currentCount ?? 0,
        maxCount: sk?.maxCount ?? state.maxCount ?? 0,
        enhancingOutcome: this.variant.zone === 'enhancing' ? outcome : 'none',
        enhancingLevel: sk?.enhancingLevel ?? null,
        color: pal.barHighlight,
        itemHrid: sk?.targetItemHrid ?? null,
      });
      this.juice.spawnRadialParticles(240, 144, outcome === 'success' ? 20 : 16, this.variant.sparkFrame, this.variant.secondarySparkFrame, 48);
    } else if (state.completionCount < this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
    }
    const dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
    if (dblSeq > this.lastDoubleProgressSeq) {
      this.lastDoubleProgressSeq = dblSeq;
      this.juice.triggerDoubleProgress(240, 82);
      this.juice.spawnRadialParticles(240, 148, 24, 'spark_gold', this.variant.sparkFrame, 48);
    }
  }

  public update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.elapsed += dt;
    this.juice.update(dt, 0.98);
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.24) {
      this.ambientTimer = 0;
      const seed = Math.floor(this.elapsed * 13);
      this.juice.addParticle({
        x: 240 + ((seed * 37) % 44) - 22,
        y: this.variant.zone === 'alchemy' ? 166 : 156,
        vx: ((seed % 7) - 3) * 3,
        vy: -18 - (seed % 14),
        life: 0,
        maxLife: 0.95,
        frame: this.variant.zone === 'alchemy' ? 'bubble_emerald' : this.variant.sparkFrame,
      }, 48);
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
    const channeling =
      rawProgress > 0.001 ||
      this.juice.completionTimer > 0 ||
      (state.zone !== 'idle' && Boolean(state.actionHrid));
    this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, channeling);
    const progress = this.juice.getDisplayProgress();
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);
    const pal = resolveSkillingPalette(
      state.skilling?.tierPalette ?? 'standard',
      t,
      this.getFallbackPalette(),
      v.zone === 'alchemy' ? state.skilling?.alchemyMode : null,
    );
    const cycle = computeActionCycle(progress, t, this.juice.completionTimer, channeling);
    if (this.juice.observeCycleImpact(cycle)) {
      this.juice.spawnRadialParticles(240, 148, 10, v.sparkFrame, v.secondarySparkFrame, 48);
    }
    const [sx, sy] = this.juice.getScreenShake(t);

    batcher.drawSprite({ frame: 'backdrop_sanctum', x: sx, y: sy });
    batcher.drawSprite({ frame: 'sanctum_floor', x: 240 + sx, y: 202 + sy });
    batcher.flushAlpha();

    batcher.drawSprite({
      frame: 'sanctum_rune_ring',
      x: 240 + sx,
      y: 200 + sy,
      r: pal.primary[0],
      g: pal.primary[1],
      b: pal.primary[2],
      a: 0.45 + 0.25 * Math.sin(t * 2.6) + this.juice.completionTimer * 0.4,
      additive: true,
    });
    batcher.flushAdditive();

    const heroX = 178 + sx;
    const heroY = 208 + sy;
    drawSkillingShaderFx(
      batcher, t, 240 + sx, 202 + sy, 240 + sx, 148 + sy, heroX + 12, heroY - 26,
      1.05 + progress * 0.45 + this.juice.completionTimer * 0.85,
      this.juice.propFlashTimer * 1.6, pal, 1.0, v.zone === 'labyrinth' ? 1.15 : 0.75,
    );

    const torchFrame = Math.floor(t * 6.0) % 2 === 0 ? 'torch_blue_0' : 'torch_blue_1';
    if (v.zone === 'alchemy') {
      batcher.drawSprite({ frame: 'shelf_potions', x: 86 + sx, y: 184 + sy });
      batcher.drawSprite({ frame: 'shelf_potions', x: 394 + sx, y: 184 + sy, flipX: true });
    } else {
      batcher.drawSprite({ frame: torchFrame, x: 96 + sx, y: 192 + sy });
      batcher.drawSprite({ frame: torchFrame, x: 384 + sx, y: 192 + sy, flipX: true });
    }

    batcher.drawSprite({ frame: 'hero_shadow', x: heroX + 2, y: heroY + 2 });
    batcher.drawSprite({ frame: 'hero_shadow', x: 240 + sx, y: 206 + sy, scaleX: 2, scaleY: 1 });

    const isTreasureRoom = v.zone === 'labyrinth' && state.labyrinth?.roomType === 'treasure';
    const isDescendRoom =
      v.zone === 'labyrinth' &&
      (state.labyrinth?.roomType === 'descend' || state.labyrinth?.roomType === 'portal');

    const propShakeX = this.juice.getPropShakeX(t);
    const flashBoost = this.juice.getPropFlashBoost();
    if (isTreasureRoom) {
      // Ornate Labyrinth Treasure Chest on stepped obsidian stone dais
      const cx = 240 + sx + propShakeX;
      const cy = 200 + sy;
      // Stepped stone dais
      batcher.drawRect(cx - 44, cy - 8, 88, 12, 0.14, 0.14, 0.22, 0.96);
      batcher.drawRect(cx - 36, cy - 14, 72, 7, 0.22, 0.22, 0.34, 0.96);
      batcher.drawRect(cx - 36, cy - 14, 72, 2, 0.96, 0.80, 0.30, 0.85);
      // Chest base (rich mahogany + bright gold trim)
      batcher.drawRect(cx - 24, cy - 36, 48, 22, 0.42, 0.22, 0.10, 1.0);
      batcher.drawRect(cx - 24, cy - 36, 48, 3, 0.98, 0.82, 0.28, 1.0);
      batcher.drawRect(cx - 24, cy - 17, 48, 3, 0.98, 0.82, 0.28, 1.0);
      batcher.drawRect(cx - 24, cy - 36, 3, 22, 0.98, 0.82, 0.28, 1.0);
      batcher.drawRect(cx + 21, cy - 36, 3, 22, 0.98, 0.82, 0.28, 1.0);
      // Open arched lid tilted back + golden treasure glow inside
      batcher.drawRect(cx - 24, cy - 52, 48, 12, 0.34, 0.17, 0.08, 1.0);
      batcher.drawRect(cx - 24, cy - 52, 48, 3, 0.98, 0.84, 0.34, 1.0);
      batcher.drawRect(cx - 20, cy - 41, 40, 7, 1.0, 0.90, 0.40, 0.95);
      // Center gold clasp & glowing emerald-cyan gem
      batcher.drawRect(cx - 4, cy - 34, 8, 9, 1.0, 0.86, 0.32, 1.0);
      batcher.drawRect(cx - 2, cy - 32, 4, 4, 0.34, 0.98, 0.92, 1.0);
      // Golden celebration light pillar (vfx_heal_pillar-style vertical radiant beam)
      const pillarPulse = 0.72 + 0.28 * Math.sin(t * 5.2);
      batcher.drawRect(cx - 22, cy - 140, 44, 108, 1.0, 0.84, 0.26, 0.18 * pillarPulse, true);
      batcher.drawRect(cx - 10, cy - 148, 20, 114, 1.0, 0.94, 0.54, 0.28 * pillarPulse, true);
      // Falling golden loot coins/sparks shower
      for (let i = 0; i < 8; i++) {
        const lx = cx - 34 + ((i * 19 + Math.floor(t * 14)) % 68);
        const ly = cy - 118 + ((i * 23 + Math.floor(t * 36)) % 88);
        batcher.drawRect(lx, ly, 3, 3, 1.0, 0.92, 0.36, 0.92, true);
      }
    } else {
      batcher.drawSprite({
        frame: v.centerProp,
        x: 240 + sx + propShakeX,
        y: v.centerPropY + sy,
        r: flashBoost,
        g: flashBoost,
        b: flashBoost,
      });
      if (isDescendRoom) {
        // Swirling obsidian-cyan floor staircase & vortex leading to Floor N+1
        const cx = 240 + sx;
        const cy = 204 + sy;
        for (let step = 0; step < 4; step++) {
          const sw = 62 - step * 12;
          const syStep = cy - 6 + step * 4;
          batcher.drawRect(cx - Math.floor(sw / 2), syStep, sw, 3, 0.12 + step * 0.04, 0.20 + step * 0.08, 0.34 + step * 0.10, 0.92);
        }
        const swirl = 0.65 + 0.35 * Math.sin(t * 4.4);
        batcher.drawRect(cx - 26, cy - 2, 52, 8, 0.20, 0.82, 1.0, 0.32 * swirl, true);
        batcher.drawRect(cx - 14, cy, 28, 4, 0.68, 0.98, 1.0, 0.62 * swirl, true);
      }
    }

    const itemAtlas = options?.itemAtlas ?? null;
    const bobY = v.zone === 'enhancing' ? Math.round(Math.sin(t * 3.4) * 4 - progress * 8) : 0;
    const boost = this.juice.completionTimer > 0 ? 1.38 : 1.0 + progress * 0.2;
    const drewArcaneItem =
      (v.zone === 'enhancing' || v.zone === 'alchemy') &&
      drawWorkstationItem(batcher, itemAtlas, state.skilling?.targetItemHrid, {
        x: 240 + sx + propShakeX,
        y: v.zone === 'enhancing' ? 122 + sy + bobY : 154 + sy,
        progress,
        elapsed: t,
        isImpact: cycle.isImpactFrame,
        flashBoost: boost,
        glowColor: pal.barHighlight,
        size: 24,
      });

    if (v.zone === 'enhancing' && !drewArcaneItem) {
      const tier = state.skilling?.tierPalette ?? 'standard';
      const mix = tier === 'standard' ? 0 : 0.34;
      batcher.drawSprite({
        frame: Math.floor(t * 4.5) % 2 === 0 ? 'item_levitate_0' : 'item_levitate_1',
        x: 240 + sx + propShakeX,
        y: 122 + sy + bobY,
        r: (1 - mix + pal.tint[0] * mix) * boost,
        g: (1 - mix + pal.tint[1] * mix) * boost,
        b: (1 - mix + pal.tint[2] * mix) * boost,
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
      choreography: resolveSkillChoreography(v.zone),
      activeToolHrid: channeling ? (state.skilling?.activeToolHrid ?? null) : null,
      swingPhase: channeling ? (cycle.frameIndex / 3) : 0,
      isActing: channeling,
    });
    if (!drewPaperDoll) {
      const capeFrame = Math.floor(t * 5.0) % 2 === 0 ? 'hero_cape_0' : 'hero_cape_1';
      const bodyFrame = channeling
        ? v.heroToolPrefix
          ? `${v.heroToolPrefix}_${cycle.frameIndex}`
          : Math.floor(t * 4.0) % 2 === 0 ? 'hero_work_0' : 'hero_work_1'
        : Math.floor(t * 2.2) % 2 === 0 ? 'hero_idle_0' : 'hero_idle_1';
      batcher.drawSprite({ frame: capeFrame, x: heroX + cycle.lungeX, y: heroY });
      batcher.drawSprite({ frame: bodyFrame, x: heroX + cycle.lungeX, y: heroY });
    }

    if (!options?.bannerMode) drawSkillingProgressBar(batcher, progress, pal);
    drawLabyrinthRoomOverlay(batcher, t, state.labyrinth, this.juice.doubleBurstTimer);
    this.juice.renderPopups(batcher, itemAtlas);
    batcher.flushAlpha();
    batcher.flushItems?.(itemAtlas);

    // Bright energy arc connecting hero's staff/hammer tip to the levitating item / cauldron
    if (channeling) {
      const startX = heroX + 18 + cycle.lungeX;
      const startY = heroY - 34;
      const endX = 240 + sx + propShakeX;
      const endY = v.zone === 'enhancing' ? 124 + sy + bobY : v.zone === 'alchemy' ? 162 + sy : 148 + sy;
      const midX = (startX + endX) * 0.5;
      const midY = Math.min(startY, endY) - 10 + Math.sin(t * 14) * 3;
      const arcSteps = 9;
      for (let i = 0; i <= arcSteps; i++) {
        const u = i / arcSteps;
        const inv = 1 - u;
        const bx = inv * inv * startX + 2 * inv * u * midX + u * u * endX;
        const by = inv * inv * startY + 2 * inv * u * midY + u * u * endY;
        const jitter = i === 0 || i === arcSteps ? 0 : Math.sin(t * 28 + i * 1.9) * 3.0;
        const s = 0.72 + Math.sin(u * Math.PI) * 0.45 + (cycle.isImpactFrame ? 0.22 : 0);
        batcher.drawSprite({
          frame: i % 2 === 0 ? v.sparkFrame : v.secondarySparkFrame,
          x: Math.round(bx),
          y: Math.round(by + jitter),
          scaleX: s,
          scaleY: s,
          r: Math.min(1, pal.barHighlight[0] * 1.15),
          g: Math.min(1, pal.barHighlight[1] * 1.15),
          b: Math.min(1, pal.barHighlight[2] * 1.15),
          a: 0.72 + 0.28 * pulse,
          additive: true,
        });
      }
    }

    if (v.zone === 'enhancing' && (this.juice.completionTimer > 0 || progress > 0.72)) {
      batcher.drawSprite({
        frame: Math.floor(t * 14.0) % 2 === 0 ? 'lightning_arc_0' : 'lightning_arc_1',
        x: 240 + sx,
        y: 122 + sy,
        a: this.juice.completionTimer > 0 ? 0.95 : 0.45 * pulse,
        additive: true,
      });
    }

    this.juice.renderBurst(batcher, 240 + sx, 146 + sy, pal.tint, extras);
    this.juice.renderParticles(batcher, pal.tint, sx, sy);
    batcher.flushAdditive();
  }
}
