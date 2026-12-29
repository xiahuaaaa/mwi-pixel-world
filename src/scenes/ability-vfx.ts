/**
 * Layer 4e: Hi-Bit Pixel Flipbook VFX Engine & Multi-Stage Combat Juice (Phase 4, v0.7.0).
 *
 * Features:
 * - 12 Canonical Offline-Baked Pixel Flipbook Archetypes (`vfx-flipbooks` atlas):
 *   1. vfx_vine_eruption   (缠绕 / Entangle, 自然之幕 / Nature's Veil)
 *   2. vfx_toxic_bloom     (毒粉 / Toxic Pollen, 中毒 / Poison)
 *   3. vfx_crescent_slash  (重击 / Cleave, 旋风斩 / Whirlwind, 盾击 / Shield Bash)
 *   4. vfx_lightning_rift  (雷击 / Smite, 闪电 / Lightning)
 *   5. vfx_void_vortex     (Arcane / Shadow / Boss Ultimates, Starfall)
 *   6. vfx_fire_blast      (火球 / Fireball, 火焰风暴 / Firestorm)
 *   7. vfx_frost_nova      (水击 / Water Strike, 冰枪 / Ice Spear, 冰霜新星 / Frost Nova)
 *   8. vfx_heal_pillar     (快速治疗术 / Quick Aid, 治疗 / Heal, 护盾, 光环)
 *   9. vfx_meteor_impact   (流星雨 / Meteor Shower, 地震 / Earthquake, 践踏)
 *  10. vfx_dragon_beam     (龙息 / Dragonbreath, 射线 / Beam)
 *  11. vfx_arrow_barrage   (箭雨 / Rain of Arrows, 速射 / Quick Shot)
 *  12. vfx_hit_spark       (Universal Auto-Attack & Ability Impact Spark)
 * - 4-Stage Choreography: Charge (0–18%) -> Active Flipbook (15–82%, Dual-Pass Alpha + Additive)
 *   -> Impact Peak (Target Hit Flash + Recoil + vfx_hit_spark) -> Aftermath (75–100%).
 * - Tiered Juice (Tier 1/2/3) with cooldown-gated (>= 3.0s) Tier 3 Domain Dimming.
 */

import type { LoadedAtlas } from '../assets/atlas-cache.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type WebGL2SpriteBatcher,
} from '../render/webgl2-batcher.ts';

export type VfxArchetype =
  | 'vine_snare'
  | 'slash_flurry'
  | 'projectile_volley'
  | 'sky_fall'
  | 'breath_beam'
  | 'shockwave_aoe'
  | 'heal_aura'
  | 'curse_mark';

export const ALL_VFX_ARCHETYPES: readonly VfxArchetype[] = Object.freeze([
  'vine_snare',
  'slash_flurry',
  'projectile_volley',
  'sky_fall',
  'breath_beam',
  'shockwave_aoe',
  'heal_aura',
  'curse_mark',
]);

export type VfxFlipbookArchetype =
  | 'vfx_vine_eruption'
  | 'vfx_toxic_bloom'
  | 'vfx_crescent_slash'
  | 'vfx_lightning_rift'
  | 'vfx_void_vortex'
  | 'vfx_fire_blast'
  | 'vfx_frost_nova'
  | 'vfx_heal_pillar'
  | 'vfx_meteor_impact'
  | 'vfx_dragon_beam'
  | 'vfx_arrow_barrage'
  | 'vfx_hit_spark';

export const ALL_VFX_FLIPBOOKS: readonly VfxFlipbookArchetype[] = Object.freeze([
  'vfx_vine_eruption',
  'vfx_toxic_bloom',
  'vfx_crescent_slash',
  'vfx_lightning_rift',
  'vfx_void_vortex',
  'vfx_fire_blast',
  'vfx_frost_nova',
  'vfx_heal_pillar',
  'vfx_meteor_impact',
  'vfx_dragon_beam',
  'vfx_arrow_barrage',
  'vfx_hit_spark',
]);

export type VfxTier = 1 | 2 | 3;

export const DOMAIN_DIM_COOLDOWN_SEC = 3.0;
export const DOMAIN_DIM_DURATION_SEC = 0.12;
export const IMPACT_FLASH_DURATION_SEC = 0.03;

export const VFX_FLIPBOOK_META: Readonly<
  Record<VfxFlipbookArchetype, { readonly frameCount: number; readonly fps: number }>
> = Object.freeze({
  vfx_vine_eruption: { frameCount: 8, fps: 12 },
  vfx_toxic_bloom: { frameCount: 8, fps: 12 },
  vfx_crescent_slash: { frameCount: 8, fps: 16 },
  vfx_lightning_rift: { frameCount: 8, fps: 15 },
  vfx_void_vortex: { frameCount: 10, fps: 14 },
  vfx_fire_blast: { frameCount: 8, fps: 14 },
  vfx_frost_nova: { frameCount: 8, fps: 14 },
  vfx_heal_pillar: { frameCount: 8, fps: 12 },
  vfx_meteor_impact: { frameCount: 8, fps: 12 },
  vfx_dragon_beam: { frameCount: 8, fps: 14 },
  vfx_arrow_barrage: { frameCount: 8, fps: 14 },
  vfx_hit_spark: { frameCount: 6, fps: 16 },
});

export interface AbilityVfxSpec {
  readonly archetype: VfxArchetype;
  readonly flipbook: VfxFlipbookArchetype;
  readonly frameCount: number;
  readonly fps: number;
  readonly tier: VfxTier;
  readonly selfTarget?: boolean;
  readonly primary: readonly [number, number, number];
  readonly secondary: readonly [number, number, number];
  readonly duration: number;
}

interface AbilityVfxRule {
  readonly pattern: RegExp;
  readonly spec: AbilityVfxSpec;
}

function makeSpec(
  archetype: VfxArchetype,
  flipbook: VfxFlipbookArchetype,
  tier: VfxTier,
  primary: readonly [number, number, number],
  secondary: readonly [number, number, number],
  duration: number,
  selfTarget = false,
): AbilityVfxSpec {
  const meta = VFX_FLIPBOOK_META[flipbook];
  return {
    archetype,
    flipbook,
    frameCount: meta.frameCount,
    fps: meta.fps,
    tier,
    selfTarget,
    primary,
    secondary,
    duration,
  };
}

const ABILITY_VFX_RULES: readonly AbilityVfxRule[] = [
  // 1. vfx_vine_eruption (Nature Entangle / Nature's Veil / Thorns)
  {
    pattern: /(?:entangle|vine|root|thorn|natures?[_ ]?veil|缠绕|荆棘|藤蔓|根须|自然之幕)/i,
    spec: makeSpec('vine_snare', 'vfx_vine_eruption', 2, [0.18, 0.88, 0.42], [0.64, 1.0, 0.48], 0.92),
  },
  // 2. vfx_toxic_bloom (Toxic Pollen / Poison / Venom)
  {
    pattern: /(?:toxic[_ ]?pollen|toxic|poison|venom|spore|毒粉|中毒|剧毒|毒孢)/i,
    spec: makeSpec('curse_mark', 'vfx_toxic_bloom', 2, [0.64, 0.24, 0.92], [0.56, 1.0, 0.24], 0.88),
  },
  // 3. vfx_heal_pillar (Quick Aid / Heal / Group Heal / Shield / Speed Aura / Buffs)
  {
    pattern: /(?:quick[_ ]?aid|快速治疗术|heal|mend|revive|shield(?![_ ]*bash)|speed[_ ]?aura|速度光环|aura|toughness|frenzy|precision|berserk|elusiveness|spike[_ ]?shell|elemental[_ ]?affinity|arcane[_ ]?reflection|治疗|群体治疗|复苏|复活|护盾|光环|增益|坚韧|狂暴|精准)/i,
    spec: makeSpec('heal_aura', 'vfx_heal_pillar', 2, [0.24, 0.94, 0.62], [1.0, 0.92, 0.56], 0.88, true),
  },
  // 4. vfx_meteor_impact (Meteor Shower / Earthquake / Stomp)
  {
    pattern: /(?:meteor[_ ]?shower|meteor|流星雨|流星)/i,
    spec: makeSpec('sky_fall', 'vfx_meteor_impact', 3, [1.0, 0.52, 0.16], [1.0, 0.92, 0.44], 0.94),
  },
  {
    pattern: /(?:earthquake|地震)/i,
    spec: makeSpec('shockwave_aoe', 'vfx_meteor_impact', 3, [0.96, 0.48, 0.18], [1.0, 0.86, 0.42], 0.92),
  },
  {
    pattern: /(?:stomp|tremor|slam|践踏|震荡|重踏)/i,
    spec: makeSpec('shockwave_aoe', 'vfx_meteor_impact', 2, [0.96, 0.56, 0.22], [1.0, 0.88, 0.52], 0.80),
  },
  // 5. vfx_lightning_rift (Smite / Lightning / Thunder)
  {
    pattern: /(?:smite|lightning|thunder|雷击|闪电|天罚|落雷)/i,
    spec: makeSpec('sky_fall', 'vfx_lightning_rift', 2, [0.28, 0.78, 1.0], [0.94, 0.98, 1.0], 0.78),
  },
  // 6. vfx_dragon_beam (Dragonbreath / Beam / Laser)
  {
    pattern: /(?:dragon[_ ]?breath|龙息)/i,
    spec: makeSpec('breath_beam', 'vfx_dragon_beam', 3, [0.98, 0.36, 0.20], [1.0, 0.92, 0.52], 0.92),
  },
  {
    pattern: /(?:breath|beam|laser|ray|吐息|射线|激光)/i,
    spec: makeSpec('breath_beam', 'vfx_dragon_beam', 2, [0.96, 0.44, 0.24], [1.0, 0.90, 0.54], 0.84),
  },
  // 7. vfx_frost_nova (Blizzard / Frost Nova / Water Strike / Ice Spear)
  {
    pattern: /(?:blizzard|暴风雪)/i,
    spec: makeSpec('sky_fall', 'vfx_frost_nova', 3, [0.26, 0.76, 1.0], [0.84, 0.98, 1.0], 0.90),
  },
  {
    pattern: /(?:frost[_ ]?nova|nova|冰霜新星|新星)/i,
    spec: makeSpec('shockwave_aoe', 'vfx_frost_nova', 2, [0.26, 0.78, 1.0], [0.86, 0.98, 1.0], 0.82),
  },
  {
    pattern: /(?:water[_ ]?strike|aqua|ice[_ ]?spear|frost|水击|水流|冰箭|冰枪)/i,
    spec: makeSpec('projectile_volley', 'vfx_frost_nova', 2, [0.24, 0.78, 1.0], [0.80, 0.98, 1.0], 0.78),
  },
  // 8. vfx_fire_blast (Firestorm / Fireball / Flame)
  {
    pattern: /(?:firestorm|火焰风暴|火雨)/i,
    spec: makeSpec('projectile_volley', 'vfx_fire_blast', 3, [1.0, 0.44, 0.14], [1.0, 0.92, 0.42], 0.88),
  },
  {
    pattern: /(?:fireball|flame|火球|烈焰)/i,
    spec: makeSpec('projectile_volley', 'vfx_fire_blast', 2, [1.0, 0.48, 0.16], [1.0, 0.90, 0.44], 0.78),
  },
  // 9. vfx_arrow_barrage (Rain of Arrows / Quick Shot / Volley)
  {
    pattern: /(?:rain[_ ]?of[_ ]?arrows|arrow|volley|quick[_ ]?shot|steady[_ ]?shot|bolt|箭雨|齐射|速射|魔弹)/i,
    spec: makeSpec('projectile_volley', 'vfx_arrow_barrage', 2, [0.36, 0.78, 1.0], [1.0, 0.90, 0.42], 0.78),
  },
  // 10. vfx_void_vortex (Starfall / Void / Shadow / Boss Ultimates & Curse/Stun)
  {
    pattern: /(?:starfall|void|shadow|abyss|singularity|星陨|虚空|暗影|深渊)/i,
    spec: makeSpec('curse_mark', 'vfx_void_vortex', 3, [0.76, 0.22, 0.92], [0.22, 0.86, 0.96], 0.96),
  },
  {
    pattern: /(?:bleed|stun|silence|weaken|curse|crippling|puncture|smoke[_ ]?bomb|penetrating|流血|眩晕|沉默|虚弱|诅咒|致残|破甲)/i,
    spec: makeSpec('curse_mark', 'vfx_void_vortex', 2, [0.76, 0.26, 0.92], [0.28, 0.84, 0.96], 0.86),
  },
  // 11. vfx_crescent_slash (Cleave / Whirlwind / Shield Bash / Melee)
  {
    pattern: /(?:cleave|whirlwind|shield[_ ]?bash|bash|scratch|poke|impale|maim|sweep|taunt|provoke|revenge|重击|顺劈|旋风斩|盾击|突刺|横扫|挑衅|复仇|劈砍)/i,
    spec: makeSpec('slash_flurry', 'vfx_crescent_slash', 2, [0.22, 0.76, 1.0], [0.92, 0.98, 1.0], 0.68),
  },
  // 12. vfx_hit_spark (Auto-attack / Impact spark)
  {
    pattern: /(?:hit[_ ]?spark|auto[_ ]?attack|impact|自动攻击|普通攻击)/i,
    spec: makeSpec('slash_flurry', 'vfx_hit_spark', 1, [1.0, 0.84, 0.28], [1.0, 0.98, 0.84], 0.36),
  },
];

export function classifyAbilityVfx(abilityNameOrHrid: string | null | undefined): AbilityVfxSpec {
  const raw = (abilityNameOrHrid ?? '').trim();
  if (!raw) {
    return makeSpec('slash_flurry', 'vfx_crescent_slash', 2, [0.22, 0.76, 1.0], [0.92, 0.98, 1.0], 0.64);
  }

  for (const rule of ABILITY_VFX_RULES) {
    if (rule.pattern.test(raw)) {
      return rule.spec;
    }
  }

  return makeSpec('slash_flurry', 'vfx_crescent_slash', 2, [0.22, 0.76, 1.0], [0.92, 0.98, 1.0], 0.64);
}

export interface ActiveAbilityVfx {
  readonly id: number;
  readonly spec: AbilityVfxSpec;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly isAlly: boolean;
  readonly targetId?: string;
  readonly isCrit?: boolean;
  life: number;
  impactFired: boolean;
}

export interface VfxImpactEvent {
  readonly vfx: ActiveAbilityVfx;
  readonly x: number;
  readonly y: number;
  readonly targetId?: string;
  readonly tier: VfxTier;
  readonly isCrit: boolean;
}

export class AbilityVfxEngine {
  private nextId = 1;
  private readonly active: ActiveAbilityVfx[] = [];
  private domainDimTimer = 0;
  private domainDimCooldown = 0;
  private impactFlashTimer = 0;

  public clear(): void {
    this.active.length = 0;
    this.domainDimTimer = 0;
    this.domainDimCooldown = 0;
    this.impactFlashTimer = 0;
  }

  public getActiveCount(): number {
    return this.active.length;
  }

  public getActive(): readonly ActiveAbilityVfx[] {
    return this.active;
  }

  public getDomainDimCooldown(): number {
    return this.domainDimCooldown;
  }

  public getDomainDimAlpha(): number {
    if (this.domainDimTimer <= 0) return 0;
    const u = Math.min(1, this.domainDimTimer / DOMAIN_DIM_DURATION_SEC);
    return Number((0.35 * u).toFixed(3));
  }

  public getImpactFlashAlpha(): number {
    if (this.impactFlashTimer <= 0) return 0;
    return Math.min(1, this.impactFlashTimer / IMPACT_FLASH_DURATION_SEC);
  }

  /**
   * Cooldown-gated (>= 3.0s global cooldown) Tier 3 Domain Dimming trigger.
   * Returns true if Domain Dimming fired, false if blocked by tier or cooldown.
   */
  public tryTriggerDomainDim(tier: VfxTier, isHeavyCrit = false): boolean {
    if (tier < 3 && !isHeavyCrit) return false;
    if (this.domainDimCooldown > 0) return false;
    this.domainDimTimer = DOMAIN_DIM_DURATION_SEC;
    this.domainDimCooldown = DOMAIN_DIM_COOLDOWN_SEC;
    this.impactFlashTimer = IMPACT_FLASH_DURATION_SEC;
    return true;
  }

  public spawn(opts: {
    abilityName: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    isAlly: boolean;
    targetId?: string;
    isCrit?: boolean;
  }): ActiveAbilityVfx {
    const spec = classifyAbilityVfx(opts.abilityName);
    const targetX = spec.selfTarget ? opts.fromX : opts.toX;
    const targetY = spec.selfTarget ? opts.fromY : opts.toY;
    const inst: ActiveAbilityVfx = {
      id: this.nextId++,
      spec,
      fromX: Math.round(opts.fromX),
      fromY: Math.round(opts.fromY),
      toX: Math.round(targetX),
      toY: Math.round(targetY),
      isAlly: opts.isAlly,
      targetId: opts.targetId,
      isCrit: Boolean(opts.isCrit),
      life: 0,
      impactFired: spec.flipbook === 'vfx_hit_spark',
    };
    this.active.push(inst);
    if (this.active.length > 24) {
      this.active.splice(0, this.active.length - 24);
    }
    if (spec.tier === 3 || opts.isCrit) {
      this.tryTriggerDomainDim(spec.tier, Boolean(opts.isCrit));
    }
    return inst;
  }

  public spawnHitSpark(x: number, y: number, isAlly = true): ActiveAbilityVfx {
    const spec = makeSpec(
      'slash_flurry',
      'vfx_hit_spark',
      1,
      [1.0, 0.84, 0.28],
      [1.0, 0.98, 0.84],
      0.36,
    );
    const inst: ActiveAbilityVfx = {
      id: this.nextId++,
      spec,
      fromX: Math.round(x),
      fromY: Math.round(y),
      toX: Math.round(x),
      toY: Math.round(y),
      isAlly,
      life: 0,
      impactFired: true,
    };
    this.active.push(inst);
    if (this.active.length > 24) {
      this.active.splice(0, this.active.length - 24);
    }
    return inst;
  }

  public update(dtSec: number, onImpact?: (ev: VfxImpactEvent) => void): void {
    const dt = Math.max(0, dtSec);
    this.domainDimTimer = Math.max(0, this.domainDimTimer - dt);
    this.domainDimCooldown = Math.max(0, this.domainDimCooldown - dt);
    this.impactFlashTimer = Math.max(0, this.impactFlashTimer - dt);

    const spawnedSparks: { x: number; y: number; isAlly: boolean }[] = [];

    for (let i = this.active.length - 1; i >= 0; i--) {
      const fx = this.active[i];
      fx.life += dt;
      const p = fx.life / fx.spec.duration;

      // Stage 3 (Impact Peak): trigger hit flash, recoil & vfx_hit_spark once at peak frame
      if (!fx.impactFired && p >= 0.34) {
        fx.impactFired = true;
        if (!fx.spec.selfTarget && fx.life < fx.spec.duration) {
          spawnedSparks.push({ x: fx.toX, y: fx.toY - 22, isAlly: fx.isAlly });
        }
        onImpact?.({
          vfx: fx,
          x: fx.toX,
          y: fx.toY - 22,
          targetId: fx.targetId,
          tier: fx.spec.tier,
          isCrit: Boolean(fx.isCrit),
        });
      }

      if (fx.life >= fx.spec.duration) {
        this.active.splice(i, 1);
      }
    }

    for (const sp of spawnedSparks) {
      this.spawnHitSpark(sp.x, sp.y, sp.isAlly);
    }
  }

  /**
   * Renders cooldown-gated Tier 3 Domain Dimming vignette + 1-frame high-contrast Impact Flash.
   * Must be called while an atlas containing `white_px` (e.g. boss-arena) is bound.
   */
  public renderDomainDim(batcher: WebGL2SpriteBatcher): void {
    const dimAlpha = this.getDomainDimAlpha();
    if (dimAlpha > 0.01) {
      batcher.drawRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, 0.02, 0.02, 0.06, dimAlpha, false);
    }
    const flashAlpha = this.getImpactFlashAlpha();
    if (flashAlpha > 0.01) {
      batcher.drawRect(
        0,
        0,
        LOGICAL_WIDTH,
        LOGICAL_HEIGHT,
        0.96,
        0.96,
        1.0,
        flashAlpha * 0.22,
        true,
      );
    }
  }

  /**
   * Renders Stage 1 (Charge cast sigil at caster weapon/staff tip, 0–18%)
   * and Stage 4 (Aftermath ground scorch/rune/vine residue, 75–100%).
   * Must be called while an atlas containing `white_px` is bound.
   */
  public renderStageChargeAndAftermath(
    batcher: WebGL2SpriteBatcher,
    shakeX: number,
    shakeY: number,
  ): void {
    for (const fx of this.active) {
      if (fx.spec.flipbook === 'vfx_hit_spark') continue;
      const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
      const [pr, pg, pb] = fx.spec.primary;
      const [sr, sg, sb] = fx.spec.secondary;

      // Stage 1: Charge (0–18%) — glowing cast sigil at caster weapon/staff tip
      if (p <= 0.22) {
        const u = Math.sin((p / 0.22) * Math.PI);
        const cx = Math.round(fx.fromX + (fx.isAlly ? 12 : -12) + shakeX);
        const cy = Math.round(fx.fromY - 34 + shakeY);
        const arm = Math.max(2, Math.round(7 * u));
        batcher.drawRect(cx - arm, cy - 1, arm * 2 + 1, 2, pr, pg, pb, 0.9 * u, true);
        batcher.drawRect(cx - 1, cy - arm, 2, arm * 2 + 1, sr, sg, sb, 0.95 * u, true);
        batcher.drawRect(cx - 2, cy - 2, 4, 4, 1.0, 1.0, 1.0, u, true);
      }

      // Stage 4: Aftermath (75–100%) — crisp ground scorch / rune / vine residue
      if (p >= 0.72) {
        const fade = Math.max(0, (1 - p) / 0.28);
        const gx = Math.round(fx.toX + shakeX);
        const gy = Math.round(fx.toY + 1 + shakeY);
        const w = Math.round(28 * (0.6 + 0.4 * fade));
        batcher.drawRect(gx - Math.floor(w / 2), gy - 2, w, 4, pr * 0.45, pg * 0.45, pb * 0.45, 0.55 * fade, false);
        batcher.drawRect(gx - Math.floor(w / 3), gy - 1, Math.floor((w * 2) / 3), 2, sr, sg, sb, 0.6 * fade, true);
      }
    }
  }

  /**
   * Renders Stage 2 (Active Flipbook, 15–82%; 0–100% for vfx_hit_spark) from `vfx-flipbooks` atlas
   * at exact integer coordinates using Dual-Pass Rendering:
   *   - Pass 1 (Alpha blend): dark-outlined flipbook sprite (full readability on any background)
   *   - Pass 2 (Additive blend): subtle luminous core echo for punch
   * Must be called while the `vfx-flipbooks` atlas is bound on `batcher`.
   */
  public renderFlipbooks(
    batcher: WebGL2SpriteBatcher,
    vfxAtlas: LoadedAtlas,
    shakeX: number,
    shakeY: number,
  ): void {
    const frames = vfxAtlas.manifest.frames;
    for (const fx of this.active) {
      const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
      const isSpark = fx.spec.flipbook === 'vfx_hit_spark';

      // Stage 2 window: 10%–92% for full abilities, 0%–100% for hit sparks
      const startP = isSpark ? 0.0 : 0.10;
      const endP = isSpark ? 1.0 : 0.94;
      if (p < startP || p > endP) continue;

      const localP = (p - startP) / (endP - startP);
      const frameIdx = Math.min(
        fx.spec.frameCount - 1,
        Math.max(0, Math.floor(localP * fx.spec.frameCount)),
      );
      const frameName = `${fx.spec.flipbook}_${frameIdx}`;
      if (!frames[frameName]) continue;

      const isBeam = fx.spec.flipbook === 'vfx_dragon_beam';
      const drawX = Math.round((isBeam ? fx.fromX + (fx.toX >= fx.fromX ? 12 : -12) : fx.toX) + shakeX);
      const drawY = Math.round((isBeam ? fx.fromY - 24 : fx.toY) + shakeY);
      const flipX = fx.toX < fx.fromX && (isBeam || fx.spec.flipbook === 'vfx_crescent_slash' || fx.spec.flipbook === 'vfx_arrow_barrage');

      // Pass 1: Alpha-blended dark-outlined flipbook sprite (crisp silhouette on all backgrounds)
      batcher.drawSprite({
        frame: frameName,
        x: drawX,
        y: drawY,
        flipX,
        r: 1.0,
        g: 1.0,
        b: 1.0,
        a: 1.0,
        additive: false,
      });

      // Pass 2: Subtle additive luminous core echo for punch
      const [pr, pg, pb] = fx.spec.primary;
      batcher.drawSprite({
        frame: frameName,
        x: drawX,
        y: drawY,
        flipX,
        r: 0.65 + pr * 0.35,
        g: 0.65 + pg * 0.35,
        b: 0.65 + pb * 0.35,
        a: isSpark ? 0.48 : 0.34,
        additive: true,
      });
    }
  }

  /**
   * Backward-compatible fallback render if called without a bound `vfx-flipbooks` atlas.
   */
  public render(batcher: WebGL2SpriteBatcher, shakeX: number, shakeY: number): void {
    this.renderStageChargeAndAftermath(batcher, shakeX, shakeY);
  }
}
