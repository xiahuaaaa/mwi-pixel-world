/**
 * Layer 4a: Full-Screen Boss Arena Flagship Scene (Boss 战阵).
 *
 * Benchmarks Rune Hunters Hi-Bit visual density on a 480x270 integer-scaled grid:
 * - Atmospheric parallax astral ruins backdrop + octagonal ancient carved stone floor.
 * - Fragment-shader rotating celestial rune seal, emissive cracks, 2D point lights,
 *   and golden/violet AoE telegraph zones.
 * - Accurate Y-Sorting across broken rune pillars, layered 48x56 Paper-Doll Player
 *   (body + animated cape + weapon tier reflecting state-mirror gear), and 160x152
 *   multi-part Ancient Star Dragon Boss (flapping wings, breathing torso, roaring head,
 *   articulated claws) with consistent diagonal grounded shadows.
 * - Crisp combat feel: 2-4 frame Hitstop + subtle integer-snapped screen shake on heavy
 *   hits, slash arc VFX, emissive particle sparks, and zero-Mixel pixel bitmap floating
 *   damage numbers strictly driven by real state-mirror combat events (zero hardcoded
 *   fake COMBAT_DAMAGE_SAMPLES).
 */

import type { LoadedAtlas } from '../assets/atlas-cache.ts';
import type {
  CombatEvent,
  MirrorState,
  WeaponTier,
} from '../core/state-mirror.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type WebGL2SpriteBatcher,
} from '../render/webgl2-batcher.ts';
import type { SceneInstance } from './scene-registry.ts';

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  frame: 'spark_gold' | 'spark_cyan' | 'spark_crimson';
}

export interface FloatingDamageNumber {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
  scale: number;
}

export interface YSortableEntity {
  readonly id: string;
  readonly footY: number;
  readonly draw: (batcher: WebGL2SpriteBatcher, shakeX: number, shakeY: number) => void;
}

export function sortEntitiesByY<T extends { readonly footY: number }>(
  entities: readonly T[],
): T[] {
  return [...entities].sort((a, b) => a.footY - b.footY);
}

export function getWeaponFrameForTier(tier: WeaponTier): string {
  switch (tier) {
    case 'radiant':
      return 'weapon_radiant';
    case 'celestial':
      return 'weapon_celestial';
    case 'holy':
      return 'weapon_holy';
    case 'novice':
    default:
      return 'weapon_novice';
  }
}

function getWeaponGlowColor(tier: WeaponTier): [number, number, number] {
  switch (tier) {
    case 'radiant':
      return [1.0, 0.84, 0.34];
    case 'celestial':
      return [0.32, 0.86, 1.0];
    case 'holy':
      return [1.0, 0.78, 0.42];
    case 'novice':
    default:
      return [0.68, 0.76, 0.92];
  }
}

export function formatDamageGlyphString(event: CombatEvent): string {
  const amt = Math.max(0, Math.round(event.amount));
  if (event.source === 'player' && event.isCrit) {
    return `CRIT ${amt}!`;
  }
  return `-${amt}`;
}

export class BossArenaScene implements SceneInstance {
  public readonly atlasId = 'boss-arena';

  private elapsed = 0;
  private hitstopFrames = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitFlash = 0;

  private playerAttackTimer = 0;
  private bossRoarTimer = 0;
  private bossHurtTimer = 0;
  private playerHurtTimer = 0;

  private lastProcessedEventId = 0;
  private lastSwingSeq = 0;
  private lastBossSwingSeq = 0;

  private readonly sparks: SparkParticle[] = [];
  private readonly floatingNumbers: FloatingDamageNumber[] = [];

  // Anchor positions on 480x270 logical arena
  private readonly arenaCenterX = 240;
  private readonly arenaCenterY = 178;
  private readonly playerBaseX = 154;
  private readonly playerBaseY = 194;
  private readonly bossBaseX = 318;
  private readonly bossBaseY = 186;

  public reset(): void {
    this.elapsed = 0;
    this.hitstopFrames = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitFlash = 0;
    this.playerAttackTimer = 0;
    this.bossRoarTimer = 0;
    this.bossHurtTimer = 0;
    this.playerHurtTimer = 0;
    this.sparks.length = 0;
    this.floatingNumbers.length = 0;
  }

  public enter(state: MirrorState): void {
    this.reset();
    this.lastSwingSeq = state.combat.swingSeq;
    this.lastBossSwingSeq = state.combat.bossSwingSeq;
    const events = state.combat.events;
    this.lastProcessedEventId = events.length > 0 ? events[events.length - 1].id : 0;
  }

  public exit(): void {
    this.reset();
  }

  public getHitstopFrames(): number {
    return this.hitstopFrames;
  }

  public getFloatingNumbers(): readonly FloatingDamageNumber[] {
    return this.floatingNumbers;
  }

  public getSparks(): readonly SparkParticle[] {
    return this.sparks;
  }

  /**
   * Ingests a new immutable state snapshot from MwiStateMirror.
   * Triggers combat feel (hitstop, screen shake, sparks, floating damage numbers)
   * ONLY from genuine combat events / swing sequences in state.combat.
   */
  public onStateUpdate(state: MirrorState): void {
    const combat = state.combat;

    if (combat.swingSeq > this.lastSwingSeq) {
      this.lastSwingSeq = combat.swingSeq;
      this.playerAttackTimer = 0.34;
    }

    if (combat.bossSwingSeq > this.lastBossSwingSeq) {
      this.lastBossSwingSeq = combat.bossSwingSeq;
      this.bossRoarTimer = 0.55;
    }

    for (const ev of combat.events) {
      if (ev.id <= this.lastProcessedEventId) continue;
      this.lastProcessedEventId = ev.id;
      this.applyCombatEvent(ev);
    }
  }

  private applyCombatEvent(ev: CombatEvent): void {
    const text = formatDamageGlyphString(ev);
    if (ev.source === 'player') {
      this.playerAttackTimer = 0.36;
      this.bossHurtTimer = 0.24;
      const isHeavy = ev.isCrit || ev.amount >= 400;
      if (isHeavy) {
        // 3-frame hitstop + crisp screen shake on heavy/critical strikes
        this.hitstopFrames = 3;
        this.shakeTimer = 0.22;
        this.shakeIntensity = 3;
        this.hitFlash = 1.0;
      } else {
        this.shakeTimer = 0.10;
        this.shakeIntensity = 1;
      }

      this.spawnSparks(
        this.bossBaseX - 36,
        this.bossBaseY - 46,
        isHeavy ? 14 : 7,
        isHeavy ? 'spark_gold' : 'spark_cyan',
      );
      this.floatingNumbers.push({
        text,
        x: this.bossBaseX - 30 + ((ev.id * 29) % 36) - 18,
        y: this.bossBaseY - (ev.isCrit ? 92 : 66),
        vy: -28,
        life: 0,
        maxLife: 1.05,
        r: ev.isCrit ? 1.0 : 0.96,
        g: ev.isCrit ? 0.86 : 0.96,
        b: ev.isCrit ? 0.32 : 1.0,
        scale: ev.isCrit ? 2 : 1,
      });
    } else {
      this.bossRoarTimer = 0.6;
      this.playerHurtTimer = 0.24;
      if (ev.isAoE) {
        this.hitstopFrames = 2;
        this.shakeTimer = 0.24;
        this.shakeIntensity = 3;
      } else {
        this.shakeTimer = 0.12;
        this.shakeIntensity = 2;
      }
      this.spawnSparks(
        this.playerBaseX + 6,
        this.playerBaseY - 26,
        ev.isAoE ? 12 : 6,
        'spark_crimson',
      );
      this.floatingNumbers.push({
        text,
        x: this.playerBaseX - 6 + ((ev.id * 13) % 14) - 7,
        y: this.playerBaseY - 52,
        vy: -24,
        life: 0,
        maxLife: 0.95,
        r: 1.0,
        g: 0.38,
        b: 0.48,
        scale: 1,
      });
    }

    if (this.floatingNumbers.length > 16) {
      this.floatingNumbers.splice(0, this.floatingNumbers.length - 16);
    }
  }

  private spawnSparks(
    cx: number,
    cy: number,
    count: number,
    frame: SparkParticle['frame'],
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + ((i * 7) % 5) * 0.14;
      const spd = 28 + ((i * 23) % 52);
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        life: 0,
        maxLife: 0.32 + (i % 4) * 0.08,
        frame,
      });
    }
    if (this.sparks.length > 48) {
      this.sparks.splice(0, this.sparks.length - 48);
    }
  }

  public update(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));

    // Hitstop freezes entity/particle motion for 2-4 frames for crisp kinetic impact
    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      return;
    }

    this.elapsed += dt;
    this.playerAttackTimer = Math.max(0, this.playerAttackTimer - dt);
    this.bossRoarTimer = Math.max(0, this.bossRoarTimer - dt);
    this.bossHurtTimer = Math.max(0, this.bossHurtTimer - dt);
    this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
    }

    // Update floating damage numbers
    for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
      const f = this.floatingNumbers[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.floatingNumbers.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }
  }

  public render(
    batcher: WebGL2SpriteBatcher,
    atlasOrState: LoadedAtlas | null | MirrorState,
    maybeState?: MirrorState,
  ): void {
    const state = (maybeState ?? atlasOrState) as MirrorState;
    const t = this.elapsed;

    // Integer-snapped screen shake (zero subpixel blur!)
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const mag = Math.max(1, Math.round(this.shakeIntensity * (this.shakeTimer / 0.22)));
      shakeX = Math.round(Math.sin(t * 74) * mag);
      shakeY = Math.round(Math.cos(t * 92) * mag);
    }

    // 1. Parallax Cosmic Ruins Backdrop
    const parallaxX = Math.round(Math.sin(t * 0.25) * 2);
    batcher.drawSprite({
      frame: 'backdrop_void',
      x: parallaxX + shakeX,
      y: shakeY,
    });

    // 2. Octagonal Ancient Carved Stone Boss Arena Floor
    batcher.drawSprite({
      frame: 'arena_floor',
      x: this.arenaCenterX + shakeX,
      y: this.arenaCenterY + shakeY,
    });

    // Flush background + floor before additive rune & AoE fragment shader pass
    batcher.flushAlpha();

    // 3. Additive Rune Seal Sprite + Lightweight Fragment Shader Pass
    const runePulse = 0.52 + 0.22 * Math.sin(t * 2.2);
    batcher.drawSprite({
      frame: 'rune_seal',
      x: this.arenaCenterX + shakeX,
      y: this.arenaCenterY - 2 + shakeY,
      r: 0.7,
      g: 0.95,
      b: 1.0,
      a: runePulse,
      additive: true,
    });
    batcher.flushAdditive();

    const aoe = state.combat.aoeTelegraph;
    const weaponTier = state.combat.equipment.weaponTier;
    const [wR, wG, wB] = getWeaponGlowColor(weaponTier);

    const playerLunge =
      this.playerAttackTimer > 0
        ? Math.round(Math.sin((this.playerAttackTimer / 0.36) * Math.PI) * 18)
        : 0;
    const playerX = this.playerBaseX + playerLunge;
    const playerY = this.playerBaseY;
    const bossX = this.bossBaseX + (this.bossHurtTimer > 0 ? 3 : 0);
    const bossY = this.bossBaseY;

    batcher.drawArenaShaderFx({
      time: t,
      arenaCenterX: this.arenaCenterX + shakeX,
      arenaCenterY: this.arenaCenterY + shakeY,
      bossX: bossX + shakeX,
      bossY: bossY - 48 + shakeY,
      playerX: playerX + 12 + shakeX,
      playerY: playerY - 28 + shakeY,
      weaponGlowR: wR,
      weaponGlowG: wG,
      weaponGlowB: wB,
      bossAuraIntensity: this.bossRoarTimer > 0 ? 1.45 : 1.0,
      hitFlash: this.hitFlash,
      aoeActive: Boolean(aoe?.active),
      aoeProgress: aoe?.progress ?? 0,
      aoeKind: aoe?.kind ?? 'ring',
      aoeCenterX: (aoe?.x ?? playerX) + shakeX,
      aoeCenterY: (aoe?.y ?? playerY) + shakeY,
      aoeRadius: aoe?.radius ?? 74,
    });

    // 4. Consistent Diagonal Grounded Shadows (below all standing entities)
    batcher.drawSprite({
      frame: 'player_shadow',
      x: playerX + 3 + shakeX,
      y: playerY + 2 + shakeY,
    });
    batcher.drawSprite({
      frame: 'boss_shadow',
      x: bossX + 6 + shakeX,
      y: bossY + 4 + shakeY,
    });

    // 5. Accurate Y-Sorted Foreground Entities (Pillars, Multi-Part Boss, Paper-Doll Hero)
    const wingFrame = Math.floor(t * 3.4) % 2;
    const bodyFrame = Math.floor(t * 2.2) % 2;
    const capeFrame = Math.floor(t * 5.0) % 2;
    const bossBob = Math.round(Math.sin(t * 2.6) * 2);
    const bossFlash = this.bossHurtTimer > 0 ? 1.38 : 1.0;
    const playerFlash = this.playerHurtTimer > 0 ? 1.38 : 1.0;

    const entities: YSortableEntity[] = [
      {
        id: 'pillar_left',
        footY: 162,
        draw: (b, sx, sy) => {
          b.drawSprite({ frame: 'pillar_left', x: 84 + sx, y: 162 + sy });
        },
      },
      {
        id: 'pillar_right',
        footY: 162,
        draw: (b, sx, sy) => {
          b.drawSprite({ frame: 'pillar_right', x: 396 + sx, y: 162 + sy });
        },
      },
      {
        id: 'boss',
        footY: bossY,
        draw: (b, sx, sy) => {
          const bx = bossX + sx;
          const by = bossY + sy;
          // Back sweeping crystalline wings
          b.drawSprite({
            frame: wingFrame === 0 ? 'boss_wings_0' : 'boss_wings_1',
            x: bx + 2,
            y: by - 22 + bossBob,
            r: bossFlash,
            g: bossFlash,
            b: bossFlash,
          });
          // Armored obsidian-violet torso + star-core ribcage
          b.drawSprite({
            frame: bodyFrame === 0 ? 'boss_body_0' : 'boss_body_1',
            x: bx,
            y: by + bossBob,
            r: bossFlash,
            g: bossFlash,
            b: bossFlash,
          });
          // Articulated front claws
          const clawLift = this.bossRoarTimer > 0 ? -8 : 0;
          b.drawSprite({
            frame: 'boss_claw_l',
            x: bx - 34,
            y: by - 4 + clawLift,
            r: bossFlash,
            g: bossFlash,
            b: bossFlash,
          });
          b.drawSprite({
            frame: 'boss_claw_r',
            x: bx + 28,
            y: by - 2 + Math.round(clawLift * 0.5),
            r: bossFlash,
            g: bossFlash,
            b: bossFlash,
          });
          // Articulated horned dragon head (roars during boss attack/AoE)
          const roaring = this.bossRoarTimer > 0 || Boolean(aoe?.active);
          b.drawSprite({
            frame: roaring ? 'boss_head_roar' : 'boss_head_idle',
            x: bx - 16,
            y: by - 64 + bossBob + (roaring ? -2 : 0),
            r: bossFlash,
            g: bossFlash,
            b: bossFlash,
          });
        },
      },
      {
        id: 'player',
        footY: playerY,
        draw: (b, sx, sy) => {
          const px = playerX + sx;
          const py = playerY + sy;
          // Layer 1: Flowing Cape (behind body)
          b.drawSprite({
            frame: capeFrame === 0 ? 'player_cape_0' : 'player_cape_1',
            x: px,
            y: py,
            r: playerFlash,
            g: playerFlash,
            b: playerFlash,
          });
          // Layer 2: Armored Knight Body
          const isAttacking = this.playerAttackTimer > 0;
          const bodySprite = isAttacking
            ? this.playerAttackTimer > 0.16
              ? 'player_body_attack_1'
              : 'player_body_attack_0'
            : bodyFrame === 0
              ? 'player_body_idle_0'
              : 'player_body_idle_1';
          b.drawSprite({
            frame: bodySprite,
            x: px,
            y: py,
            r: playerFlash,
            g: playerFlash,
            b: playerFlash,
          });
          // Layer 3: Equipped Weapon Tier (reflects state-mirror gear!)
          b.drawSprite({
            frame: getWeaponFrameForTier(weaponTier),
            x: px + (isAttacking ? 5 : 0),
            y: py + (isAttacking ? -3 : 0),
            r: playerFlash,
            g: playerFlash,
            b: playerFlash,
          });
        },
      },
    ];

    for (const ent of sortEntitiesByY(entities)) {
      ent.draw(batcher, shakeX, shakeY);
    }

    // 6. Crisp Pixel Boss & Player HP Bars (anchored inside 480x270 logical space)
    this.drawPixelHealthBars(batcher, state);

    // 7. Zero-Mixel Floating Pixel Damage Numbers
    this.drawFloatingDamageNumbers(batcher, shakeX, shakeY);

    batcher.flushAlpha();

    // 8. Additive Combat VFX (Sword Slash Arc + Emissive Sparks)
    if (this.playerAttackTimer > 0.08) {
      batcher.drawSprite({
        frame: this.playerAttackTimer > 0.22 ? 'slash_arc_0' : 'slash_arc_1',
        x: playerX + 36 + shakeX,
        y: playerY - 28 + shakeY,
        additive: true,
      });
    }

    for (const p of this.sparks) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      batcher.drawSprite({
        frame: p.frame,
        x: Math.round(p.x) + shakeX,
        y: Math.round(p.y) + shakeY,
        a: alpha,
        additive: true,
      });
    }

    batcher.flushAdditive();
  }

  private drawPixelHealthBars(
    batcher: WebGL2SpriteBatcher,
    state: MirrorState,
  ): void {
    const combat = state.combat;

    // Boss HP Bar (centered near bottom of arena below cliff rim)
    const bossBarW = 192;
    const bossBarX = Math.floor((LOGICAL_WIDTH - bossBarW) / 2);
    const bossBarY = LOGICAL_HEIGHT - 20;
    const bossRatio =
      combat.bossHp !== null && combat.bossMaxHp && combat.bossMaxHp > 0
        ? Math.min(1, Math.max(0, combat.bossHp / combat.bossMaxHp))
        : 0.78;

    // Frame border
    batcher.drawRect(bossBarX - 2, bossBarY - 2, bossBarW + 4, 10, 0.05, 0.06, 0.14, 0.92);
    batcher.drawRect(bossBarX - 1, bossBarY - 1, bossBarW + 2, 8, 0.42, 0.34, 0.66, 1.0);
    batcher.drawRect(bossBarX, bossBarY, bossBarW, 6, 0.12, 0.08, 0.22, 1.0);
    const bossFillW = Math.round(bossBarW * bossRatio);
    if (bossFillW > 0) {
      batcher.drawRect(bossBarX, bossBarY, bossFillW, 6, 0.86, 0.24, 0.46, 1.0);
      batcher.drawRect(bossBarX, bossBarY, bossFillW, 2, 1.0, 0.56, 0.68, 1.0);
    }

    // Player mini HP Bar above hero feet / bottom-left
    const pBarW = 68;
    const pBarX = 24;
    const pBarY = LOGICAL_HEIGHT - 19;
    const playerRatio =
      combat.playerHp !== null && combat.playerMaxHp && combat.playerMaxHp > 0
        ? Math.min(1, Math.max(0, combat.playerHp / combat.playerMaxHp))
        : 0.92;
    batcher.drawRect(pBarX - 1, pBarY - 1, pBarW + 2, 7, 0.18, 0.32, 0.52, 0.95);
    batcher.drawRect(pBarX, pBarY, pBarW, 5, 0.08, 0.12, 0.22, 1.0);
    const pFillW = Math.round(pBarW * playerRatio);
    if (pFillW > 0) {
      batcher.drawRect(pBarX, pBarY, pFillW, 5, 0.28, 0.84, 0.56, 1.0);
      batcher.drawRect(pBarX, pBarY, pFillW, 2, 0.64, 0.98, 0.78, 1.0);
    }
  }

  private drawFloatingDamageNumbers(
    batcher: WebGL2SpriteBatcher,
    shakeX: number,
    shakeY: number,
  ): void {
    for (const f of this.floatingNumbers) {
      const alpha = Math.min(1, Math.max(0, 1 - Math.pow(f.life / f.maxLife, 2)));
      const step = 6 * f.scale;
      let cursorX = Math.round(f.x - (f.text.length * step) / 2) + shakeX;
      const py = Math.round(f.y) + shakeY;

      for (let i = 0; i < f.text.length; i++) {
        const ch = f.text[i];
        if (ch === ' ') {
          cursorX += 4 * f.scale;
          continue;
        }
        batcher.drawSprite({
          frame: `glyph_${ch}`,
          x: cursorX,
          y: py,
          scaleX: f.scale,
          scaleY: f.scale,
          r: f.r,
          g: f.g,
          b: f.b,
          a: alpha,
        });
        cursorX += step;
      }
    }
  }
}
