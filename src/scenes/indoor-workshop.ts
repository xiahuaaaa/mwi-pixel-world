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
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type WebGL2SpriteBatcher,
} from '../render/webgl2-batcher.ts';
import type { SceneInstance } from './scene-registry.ts';

export type WorkshopVariantZone =
  | 'cheesesmithing'
  | 'crafting'
  | 'tailoring'
  | 'cooking'
  | 'brewing';

interface WorkshopVariantConfig {
  readonly zone: WorkshopVariantZone;
  readonly stationFrame: string;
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
    primaryLight: [0.24, 0.86, 0.74],
    secondaryLight: [0.64, 0.96, 0.84],
    sparkFrame: 'spark_jade',
    usesSteam: true,
    barColor: [0.22, 0.76, 0.66],
    barHighlight: [0.64, 0.98, 0.88],
  },
});

interface WorkshopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  frame: string;
}

export class IndoorWorkshopScene implements SceneInstance {
  public readonly atlasId = 'indoor-workshop';
  private readonly variant: WorkshopVariantConfig;

  private elapsed = 0;
  private completionBurstTimer = 0;
  private lastCompletionCount = 0;
  private ambientTimer = 0;
  private readonly particles: WorkshopParticle[] = [];

  constructor(zone: WorkshopVariantZone) {
    this.variant = WORKSHOP_VARIANTS[zone];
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
      this.completionBurstTimer = 0.48;
      this.spawnBurst(256, 174, 12);
    } else if (state.completionCount < this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
    }
  }

  private spawnBurst(cx: number, cy: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const spd = 20 + ((i * 17) % 36);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0,
        maxLife: 0.45 + (i % 3) * 0.14,
        frame: i % 3 === 0 ? 'spark_gold' : this.variant.sparkFrame,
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
    if (this.ambientTimer >= 0.28) {
      this.ambientTimer = 0;
      const seed = Math.floor(this.elapsed * 11);
      this.particles.push({
        x: 254 + ((seed * 19) % 28) - 14,
        y: 162,
        vx: ((seed % 5) - 2) * 3,
        vy: -16 - (seed % 10),
        life: 0,
        maxLife: 0.9,
        frame: this.variant.usesSteam ? 'steam_puff' : this.variant.sparkFrame,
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

    // 1. Warm Timber & Stone Workshop Interior Backdrop
    batcher.drawSprite({ frame: 'backdrop_workshop', x: 0, y: 0 });

    // 2. Crackling Stone Hearth Fire (left chimney)
    const fireFrame = Math.floor(t * 7.0) % 2 === 0 ? 'hearth_fire_0' : 'hearth_fire_1';
    batcher.drawSprite({ frame: fireFrame, x: 85, y: 158 });

    // 3. Framing Workshop Shelves / Racks
    batcher.drawSprite({ frame: 'prop_rack', x: 406, y: 184 });

    // 4. Grounded Shadows
    const heroX = 176;
    const heroY = 212;
    const stationX = 264;
    const stationY = 212;
    batcher.drawSprite({ frame: 'hero_shadow', x: heroX + 2, y: heroY + 2 });
    batcher.drawSprite({ frame: 'hero_shadow', x: stationX, y: stationY + 2, scaleX: 2, scaleY: 1 });

    // 5. Prefab Variant Workstation Prop
    batcher.drawSprite({ frame: v.stationFrame, x: stationX, y: stationY });

    // 6. Layered Hero working at station synced to state.progress
    const capeFrame = Math.floor(t * 4.5) % 2 === 0 ? 'hero_cape_0' : 'hero_cape_1';
    const working = progress > 0.02 || this.completionBurstTimer > 0;
    const workStep = Math.floor(t * 5.0) % 2;
    const bodyFrame = working
      ? workStep === 0
        ? 'hero_work_0'
        : 'hero_work_1'
      : workStep === 0
        ? 'hero_idle_0'
        : 'hero_idle_1';
    const workLunge = working && workStep === 1 ? 3 : 0;
    batcher.drawSprite({ frame: capeFrame, x: heroX + workLunge, y: heroY });
    batcher.drawSprite({ frame: bodyFrame, x: heroX + workLunge, y: heroY });

    // 7. Crisp Pixel Progress Read-Bar
    const barW = 184;
    const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
    const barY = LOGICAL_HEIGHT - 22;
    batcher.drawRect(barX - 2, barY - 2, barW + 4, 10, 0.06, 0.05, 0.08, 0.92);
    batcher.drawRect(barX - 1, barY - 1, barW + 2, 8, v.primaryLight[0] * 0.7, v.primaryLight[1] * 0.7, v.primaryLight[2] * 0.7, 1.0);
    batcher.drawRect(barX, barY, barW, 6, 0.12, 0.09, 0.10, 1.0);
    const fillW = Math.round(barW * progress);
    if (fillW > 0) {
      batcher.drawRect(barX, barY, fillW, 6, v.barColor[0], v.barColor[1], v.barColor[2], 1.0);
      batcher.drawRect(barX, barY, fillW, 2, v.barHighlight[0], v.barHighlight[1], v.barHighlight[2], 1.0);
    }

    batcher.flushAlpha();

    // 8. Dynamic 2D Point Lights (Hearth Glow + Workstation Hue, no floor rune ring)
    batcher.drawArenaShaderFx({
      time: t,
      arenaCenterX: stationX,
      arenaCenterY: stationY,
      bossX: stationX,
      bossY: stationY - 34,
      playerX: 85,
      playerY: 140,
      weaponGlowR: 1.0,
      weaponGlowG: 0.54,
      weaponGlowB: 0.20,
      bossAuraIntensity: 0.95 + progress * 0.35 + this.completionBurstTimer * 0.6,
      hitFlash: this.completionBurstTimer > 0.25 ? (this.completionBurstTimer - 0.25) * 0.9 : 0,
      aoeActive: false,
      aoeProgress: 0,
      aoeKind: 'ring',
      aoeCenterX: stationX,
      aoeCenterY: stationY,
      aoeRadius: 48,
      runeIntensity: 0.0,
      sconceIntensity: 0.0,
      runeColor: v.primaryLight,
      primaryLightColor: v.primaryLight,
      secondaryLightColor: v.secondaryLight,
    });

    // 9. Work-cycle Sparks / Steam Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      batcher.drawSprite({
        frame: p.frame,
        x: Math.round(p.x),
        y: Math.round(p.y),
        a: alpha,
        additive: p.frame !== 'steam_puff',
      });
    }
    batcher.flushAlpha();
    batcher.flushAdditive();
  }
}
