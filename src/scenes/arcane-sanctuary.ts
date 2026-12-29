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
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type WebGL2SpriteBatcher,
} from '../render/webgl2-batcher.ts';
import type { SceneInstance } from './scene-registry.ts';

export type ArcaneVariantZone = 'enhancing' | 'alchemy' | 'labyrinth';

interface ArcaneVariantConfig {
  readonly zone: ArcaneVariantZone;
  readonly centerProp: string;
  readonly centerPropY: number;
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

interface ArcaneParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  frame: string;
}

export class ArcaneSanctuaryScene implements SceneInstance {
  public readonly atlasId = 'arcane-sanctuary';
  private readonly variant: ArcaneVariantConfig;

  private elapsed = 0;
  private completionBurstTimer = 0;
  private lastCompletionCount = 0;
  private ambientTimer = 0;
  private readonly particles: ArcaneParticle[] = [];

  constructor(zone: ArcaneVariantZone) {
    this.variant = ARCANE_VARIANTS[zone];
  }

  public getZone(): IslandZone {
    return this.variant.zone;
  }

  public getParticleCount(): number {
    return this.particles.length;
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
      this.completionBurstTimer = 0.55;
      this.spawnBurst(240, 144, 16);
    } else if (state.completionCount < this.lastCompletionCount) {
      this.lastCompletionCount = state.completionCount;
    }
  }

  private spawnBurst(cx: number, cy: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + ((i * 5) % 4) * 0.12;
      const spd = 24 + ((i * 19) % 44);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 22,
        life: 0,
        maxLife: 0.45 + (i % 4) * 0.12,
        frame: i % 2 === 0 ? this.variant.sparkFrame : this.variant.secondarySparkFrame,
      });
    }
    if (this.particles.length > 48) {
      this.particles.splice(0, this.particles.length - 48);
    }
  }

  public update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.elapsed += dt;
    this.completionBurstTimer = Math.max(0, this.completionBurstTimer - dt);

    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.24) {
      this.ambientTimer = 0;
      const seed = Math.floor(this.elapsed * 13);
      const offset = ((seed * 37) % 44) - 22;
      this.particles.push({
        x: 240 + offset,
        y: this.variant.zone === 'alchemy' ? 166 : 156,
        vx: ((seed % 7) - 3) * 3,
        vy: -18 - (seed % 14),
        life: 0,
        maxLife: 0.95,
        frame: this.variant.zone === 'alchemy' ? 'bubble_emerald' : this.variant.sparkFrame,
      });
      if (this.particles.length > 48) {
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
      p.vy *= 0.98;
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
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);

    // 1. Starlit Stone Sanctum Backdrop + Inlaid Dais
    batcher.drawSprite({ frame: 'backdrop_sanctum', x: 0, y: 0 });
    batcher.drawSprite({ frame: 'sanctum_floor', x: 240, y: 202 });
    batcher.flushAlpha();

    // 2. Additive Rotating Rune Seal + 2D Point Lights
    batcher.drawSprite({
      frame: 'sanctum_rune_ring',
      x: 240,
      y: 200,
      r: v.runeColor[0],
      g: v.runeColor[1],
      b: v.runeColor[2],
      a: 0.45 + 0.25 * Math.sin(t * 2.6) + this.completionBurstTimer * 0.4,
      additive: true,
    });
    batcher.flushAdditive();

    const heroX = 148;
    const heroY = 208;
    batcher.drawArenaShaderFx({
      time: t,
      arenaCenterX: 240,
      arenaCenterY: 202,
      bossX: 240,
      bossY: 148,
      playerX: heroX + 12,
      playerY: heroY - 26,
      weaponGlowR: v.secondaryLight[0],
      weaponGlowG: v.secondaryLight[1],
      weaponGlowB: v.secondaryLight[2],
      bossAuraIntensity: 1.05 + progress * 0.45 + this.completionBurstTimer * 0.8,
      hitFlash: this.completionBurstTimer > 0.25 ? (this.completionBurstTimer - 0.25) * 1.4 : 0,
      aoeActive: false,
      aoeProgress: 0,
      aoeKind: 'ring',
      aoeCenterX: 240,
      aoeCenterY: 202,
      aoeRadius: 60,
      runeIntensity: 1.0,
      sconceIntensity: v.zone === 'labyrinth' ? 1.15 : 0.75,
      runeColor: v.runeColor,
      primaryLightColor: v.primaryLight,
      secondaryLightColor: v.secondaryLight,
    });

    // 3. Variant-Specific Flanking Props
    const torchFrame = Math.floor(t * 6.0) % 2 === 0 ? 'torch_blue_0' : 'torch_blue_1';
    if (v.zone === 'alchemy') {
      batcher.drawSprite({ frame: 'shelf_potions', x: 86, y: 184 });
      batcher.drawSprite({ frame: 'shelf_potions', x: 394, y: 184, flipX: true });
    } else {
      batcher.drawSprite({ frame: torchFrame, x: 96, y: 192 });
      batcher.drawSprite({ frame: torchFrame, x: 384, y: 192, flipX: true });
    }

    // 4. Grounded Shadows
    batcher.drawSprite({ frame: 'hero_shadow', x: heroX + 2, y: heroY + 2 });
    batcher.drawSprite({ frame: 'hero_shadow', x: 240, y: 206, scaleX: 2, scaleY: 1 });

    // 5. Center Workstation Prop (Enhancement Altar / Alchemy Cauldron / Labyrinth Portal)
    batcher.drawSprite({ frame: v.centerProp, x: 240, y: v.centerPropY });

    // 6. Enhancing Levitating Item pulsing with real state.progress
    if (v.zone === 'enhancing') {
      const bobY = Math.round(Math.sin(t * 3.4) * 4 - progress * 8);
      const itemFrame = Math.floor(t * 4.5) % 2 === 0 ? 'item_levitate_0' : 'item_levitate_1';
      const boost = this.completionBurstTimer > 0 ? 1.35 : 1.0 + progress * 0.18;
      batcher.drawSprite({
        frame: itemFrame,
        x: 240,
        y: 122 + bobY,
        r: boost,
        g: boost,
        b: boost,
      });
    }

    // 7. Layered Paper-Doll Hero channeling/forging synced to activity
    const capeFrame = Math.floor(t * 5.0) % 2 === 0 ? 'hero_cape_0' : 'hero_cape_1';
    const channeling = progress > 0.02 || this.completionBurstTimer > 0;
    const bodyFrame = channeling
      ? Math.floor(t * 4.0) % 2 === 0
        ? 'hero_work_0'
        : 'hero_work_1'
      : Math.floor(t * 2.2) % 2 === 0
        ? 'hero_idle_0'
        : 'hero_idle_1';
    batcher.drawSprite({ frame: capeFrame, x: heroX, y: heroY });
    batcher.drawSprite({ frame: bodyFrame, x: heroX, y: heroY });

    // 8. Crisp Pixel Progress Read-Bar (synced 1:1 to state.progress)
    const barW = 184;
    const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
    const barY = LOGICAL_HEIGHT - 22;
    batcher.drawRect(barX - 2, barY - 2, barW + 4, 10, 0.05, 0.05, 0.12, 0.92);
    batcher.drawRect(barX - 1, barY - 1, barW + 2, 8, v.runeColor[0] * 0.65, v.runeColor[1] * 0.65, v.runeColor[2] * 0.65, 1.0);
    batcher.drawRect(barX, barY, barW, 6, 0.1, 0.08, 0.18, 1.0);
    const fillW = Math.round(barW * progress);
    if (fillW > 0) {
      batcher.drawRect(barX, barY, fillW, 6, v.barColor[0], v.barColor[1], v.barColor[2], 1.0);
      batcher.drawRect(barX, barY, fillW, 2, v.barHighlight[0], v.barHighlight[1], v.barHighlight[2], 1.0);
    }

    batcher.flushAlpha();

    // 9. Additive Astral Lightning & Sparks
    if (v.zone === 'enhancing' && (this.completionBurstTimer > 0 || progress > 0.72)) {
      const arcFrame = Math.floor(t * 14.0) % 2 === 0 ? 'lightning_arc_0' : 'lightning_arc_1';
      batcher.drawSprite({
        frame: arcFrame,
        x: 240,
        y: 122,
        a: this.completionBurstTimer > 0 ? 0.95 : 0.45 * pulse,
        additive: true,
      });
    }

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
