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

import type { LoadedAtlas } from '../assets/atlas-cache.ts';
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type WebGL2SpriteBatcher,
} from '../render/webgl2-batcher.ts';
import type { SceneInstance } from './scene-registry.ts';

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
    heroX: 184,
    heroY: 214,
    primaryLight: [0.54, 0.84, 1.0],
    secondaryLight: [0.92, 0.96, 1.0],
    sparkFrame: 'spark_cyan',
    showProgressBar: true,
    barColor: [0.36, 0.76, 0.96],
    barHighlight: [0.78, 0.94, 1.0],
  },
  foraging: {
    zone: 'foraging',
    backdropFrame: 'backdrop_wilds_day',
    propFrames: ['prop_herbs_0', 'prop_herbs_1'],
    propX: 286,
    propY: 212,
    heroX: 188,
    heroY: 214,
    primaryLight: [0.46, 0.94, 0.56],
    secondaryLight: [0.36, 0.86, 1.0],
    sparkFrame: 'spark_leaf',
    showProgressBar: true,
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
    heroX: 196,
    heroY: 216,
    primaryLight: [0.36, 0.88, 0.58],
    secondaryLight: [0.34, 0.84, 1.0],
    sparkFrame: 'spark_leaf',
    showProgressBar: true,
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

interface WildsParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  frame: string;
}

export class WildsTownScene implements SceneInstance {
  public readonly atlasId = 'wilds-town';
  private readonly variant: WildsVariantConfig;

  private elapsed = 0;
  private completionBurstTimer = 0;
  private lastCompletionCount = 0;
  private ambientTimer = 0;
  private readonly particles: WildsParticle[] = [];

  constructor(zone: WildsVariantZone) {
    this.variant = WILDS_VARIANTS[zone];
  }

  public getZone(): IslandZone {
    return this.variant.zone;
  }

  public enter(state: MirrorState): void {
    this.elapsed = 0;
    this.completionBurstTimer = 0;
    this.ambientTimer = 0;
    this.lastCompletionCount = state.completionCount;
    this.particles.length = 0;
  }

  public exit(): void {
    this.completionBurstTimer = 0;
    this.particles.length = 0;
  }

  public onStateUpdate(state: MirrorState): void {
    if (state.completionCount > this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
      this.completionBurstTimer = 0.5;
      this.spawnBurst(this.variant.propX - 18, this.variant.propY - 42, 12);
    } else if (state.completionCount < this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
    }
  }

  private spawnBurst(cx: number, cy: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const spd = 22 + ((i * 17) % 34);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        life: 0,
        maxLife: 0.5 + (i % 3) * 0.14,
        frame: i % 2 === 0 ? this.variant.sparkFrame : 'spark_gold',
      });
    }
    if (this.particles.length > 40) {
      this.particles.splice(0, this.particles.length - 40);
    }
  }

  public update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.elapsed += dt;
    this.completionBurstTimer = Math.max(0, this.completionBurstTimer - dt);

    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.30) {
      this.ambientTimer = 0;
      const seed = Math.floor(this.elapsed * 13);
      const cx = this.variant.propX + ((seed * 23) % 36) - 18;
      const cy = this.variant.zone === 'woodcutting' ? 148 : this.variant.propY - 30;
      this.particles.push({
        x: cx,
        y: cy,
        vx: ((seed % 5) - 2) * 4,
        vy: this.variant.zone === 'woodcutting' ? 12 + (seed % 8) : -14 - (seed % 10),
        life: 0,
        maxLife: 1.0,
        frame: this.variant.sparkFrame,
      });
      if (this.particles.length > 40) {
        this.particles.shift();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  public render(
    batcher: WebGL2SpriteBatcher,
    _atlas: LoadedAtlas | null,
    state: MirrorState,
  ): void {
    const t = this.elapsed;
    const v = this.variant;
    const progress = Math.min(1, Math.max(0, state.progress));

    // 1. Parallax Outdoor / Market / Night Camp Backdrop
    const parallaxX = v.zone === 'market' ? 0 : Math.round(Math.sin(t * 0.22) * 1.5);
    batcher.drawSprite({ frame: v.backdropFrame, x: parallaxX, y: 0 });

    // 2. Optional secondary prop (stump / tent)
    if (v.secondaryProp) {
      batcher.drawSprite({
        frame: v.secondaryProp.frame,
        x: v.secondaryProp.x,
        y: v.secondaryProp.y,
      });
    }

    // 3. Grounded Shadows
    batcher.drawSprite({ frame: 'hero_shadow', x: v.heroX + 2, y: v.heroY + 2 });
    batcher.drawSprite({ frame: 'hero_shadow', x: v.propX, y: v.propY + 2, scaleX: 2, scaleY: 1 });

    // 4. Primary Biome / Town Prop (tree, cow, herbs, market stall, campfire)
    const propShakeX =
      v.zone === 'woodcutting' && this.completionBurstTimer > 0.2
        ? Math.round(Math.sin(t * 60) * 2)
        : 0;
    const propFrame = Math.floor(t * (v.zone === 'idle' ? 6.0 : 2.4)) % 2 === 0 ? v.propFrames[0] : v.propFrames[1];
    batcher.drawSprite({ frame: propFrame, x: v.propX + propShakeX, y: v.propY });

    // 5. Layered Paper-Doll Hero (gathering swing synced to progress, or resting by campfire)
    const capeFrame = Math.floor(t * (v.zone === 'idle' ? 2.5 : 4.8)) % 2 === 0 ? 'hero_cape_0' : 'hero_cape_1';
    const isGathering = v.showProgressBar && (progress > 0.02 || this.completionBurstTimer > 0);
    const swingStep = Math.floor(t * 4.5) % 2;
    const bodyFrame = isGathering
      ? swingStep === 0
        ? 'hero_work_0'
        : 'hero_work_1'
      : Math.floor(t * 2.0) % 2 === 0
        ? 'hero_idle_0'
        : 'hero_idle_1';
    const swingLunge = isGathering && swingStep === 1 ? 4 : 0;
    batcher.drawSprite({ frame: capeFrame, x: v.heroX + swingLunge, y: v.heroY });
    batcher.drawSprite({ frame: bodyFrame, x: v.heroX + swingLunge, y: v.heroY });

    // 6. Crisp Pixel Progress Read-Bar for gathering skills
    if (v.showProgressBar) {
      const barW = 184;
      const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
      const barY = LOGICAL_HEIGHT - 22;
      batcher.drawRect(barX - 2, barY - 2, barW + 4, 10, 0.04, 0.06, 0.09, 0.90);
      batcher.drawRect(barX - 1, barY - 1, barW + 2, 8, v.primaryLight[0] * 0.65, v.primaryLight[1] * 0.65, v.primaryLight[2] * 0.65, 1.0);
      batcher.drawRect(barX, barY, barW, 6, 0.08, 0.12, 0.14, 1.0);
      const fillW = Math.round(barW * progress);
      if (fillW > 0) {
        batcher.drawRect(barX, barY, fillW, 6, v.barColor[0], v.barColor[1], v.barColor[2], 1.0);
        batcher.drawRect(barX, barY, fillW, 2, v.barHighlight[0], v.barHighlight[1], v.barHighlight[2], 1.0);
      }
    }

    batcher.flushAlpha();

    // 7. Ambient 2D Point Lights (Campfire flicker / Market lantern / Starlight tree glow)
    batcher.drawArenaShaderFx({
      time: t,
      arenaCenterX: v.propX,
      arenaCenterY: v.propY,
      bossX: v.propX,
      bossY: v.zone === 'woodcutting' ? v.propY - 64 : v.propY - 26,
      playerX: v.heroX + 8,
      playerY: v.heroY - 24,
      weaponGlowR: v.secondaryLight[0],
      weaponGlowG: v.secondaryLight[1],
      weaponGlowB: v.secondaryLight[2],
      bossAuraIntensity: v.zone === 'idle' ? 1.15 + 0.18 * Math.sin(t * 7.5) : 0.72 + progress * 0.25,
      hitFlash: 0,
      aoeActive: false,
      aoeProgress: 0,
      aoeKind: 'ring',
      aoeCenterX: v.propX,
      aoeCenterY: v.propY,
      aoeRadius: 48,
      runeIntensity: 0.0,
      sconceIntensity: 0.0,
      runeColor: v.primaryLight,
      primaryLightColor: v.primaryLight,
      secondaryLightColor: v.secondaryLight,
    });

    // 8. Additive Embers / Leaves / Coin Shimmer Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      batcher.drawSprite({
        frame: p.frame,
        x: Math.round(p.x),
        y: Math.round(p.y),
        a: alpha,
        additive: true,
      });
    }
    batcher.flushAdditive();
  }
}
