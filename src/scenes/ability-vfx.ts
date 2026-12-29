/**
 * Layer 4e: Parameterized Ability VFX Engine (8 Archetypes covering all MWI Active Abilities).
 *
 * Maps CN/EN ability names and HRIDs to crisp integer-snapped pixel VFX:
 *   1. vine_snare        (缠绕 / Entangle, 荆棘 / Thorns — emerald pixel vines!)
 *   2. slash_flurry      (重击 / Cleave, 旋风斩 / Whirlwind, 盾击 / Shield Bash)
 *   3. projectile_volley (火球 / Fireball, 水击 / Water Strike, 箭雨 / Rain of Arrows, 冰箭)
 *   4. sky_fall          (流星雨 / Meteor Shower, 雷击 / Smite, 天罚)
 *   5. breath_beam       (龙息 / Dragonbreath, 射线 / Beam)
 *   6. shockwave_aoe     (地震 / Earthquake, 践踏 / Stomp, 冰霜新星 / Frost Nova)
 *   7. heal_aura         (治疗 / Heal, 群体治疗, 护盾 / Shield, 增益光环 / Aura)
 *   8. curse_mark        (中毒 / Poison, 流血 / Bleed, 眩晕 / Stun, 沉默, 虚弱)
 */

import type { WebGL2SpriteBatcher } from '../render/webgl2-batcher.ts';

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

export interface AbilityVfxSpec {
  readonly archetype: VfxArchetype;
  readonly primary: readonly [number, number, number];
  readonly secondary: readonly [number, number, number];
  readonly duration: number;
}

interface AbilityVfxRule {
  readonly pattern: RegExp;
  readonly spec: AbilityVfxSpec;
}

const ABILITY_VFX_RULES: readonly AbilityVfxRule[] = [
  // 1. vine_snare (Nature root / snare / thorns)
  {
    pattern: /(?:entangle|vine|root|thorn|nature[_ ]?veil|缠绕|荆棘|藤蔓|根须|自然之幕)/i,
    spec: {
      archetype: 'vine_snare',
      primary: [0.18, 0.88, 0.42],
      secondary: [0.64, 1.0, 0.48],
      duration: 0.95,
    },
  },
  // 4. sky_fall (Meteor / Smite / Blizzard / Starfall)
  {
    pattern: /(?:meteor|smite|starfall|blizzard|lightning|thunder|流星雨|流星|雷击|天罚|暴风雪|落雷)/i,
    spec: {
      archetype: 'sky_fall',
      primary: [1.0, 0.62, 0.22],
      secondary: [1.0, 0.94, 0.56],
      duration: 0.85,
    },
  },
  // 5. breath_beam (Dragonbreath / Beam / Laser)
  {
    pattern: /(?:breath|beam|laser|ray|龙息|吐息|射线|激光)/i,
    spec: {
      archetype: 'breath_beam',
      primary: [0.98, 0.38, 0.24],
      secondary: [1.0, 0.86, 0.42],
      duration: 0.9,
    },
  },
  // 6. shockwave_aoe (Earthquake / Stomp / Frost Nova / Tremor)
  {
    pattern: /(?:earthquake|stomp|nova|shockwave|tremor|slam|地震|践踏|冰霜新星|新星|震荡|重踏)/i,
    spec: {
      archetype: 'shockwave_aoe',
      primary: [0.42, 0.86, 1.0],
      secondary: [0.88, 0.96, 1.0],
      duration: 0.78,
    },
  },
  // 7. heal_aura (Heal / Group Heal / Shield / Buffs / Auras)
  {
    pattern: /(?:heal|mend|revive|shield(?!\s*bash)|aura|toughness|frenzy|precision|berserk|elusiveness|spike[_ ]?shell|elemental[_ ]?affinity|arcane[_ ]?reflection|治疗|群体治疗|复苏|复活|护盾|光环|增益|坚韧|狂暴|精准)/i,
    spec: {
      archetype: 'heal_aura',
      primary: [0.34, 0.96, 0.64],
      secondary: [1.0, 0.92, 0.52],
      duration: 0.85,
    },
  },
  // 8. curse_mark (Poison / Bleed / Stun / Silence / Weaken / Hex)
  {
    pattern: /(?:poison|toxic|bleed|stun|silence|weaken|curse|crippling|puncture|smoke[_ ]?bomb|penetrating|中毒|剧毒|流血|眩晕|沉默|虚弱|诅咒|致残|破甲)/i,
    spec: {
      archetype: 'curse_mark',
      primary: [0.78, 0.28, 0.96],
      secondary: [0.98, 0.34, 0.52],
      duration: 0.82,
    },
  },
  // 3. projectile_volley (Fireball / Water Strike / Ice Spear / Rain of Arrows / Magic Bolts)
  {
    pattern: /(?:fireball|flame|firestorm|water[_ ]?strike|aqua|ice[_ ]?spear|frost|arrow|volley|quick[_ ]?shot|steady[_ ]?shot|bolt|火球|烈焰|火雨|水击|水流|冰箭|冰枪|箭雨|齐射|速射|魔弹)/i,
    spec: {
      archetype: 'projectile_volley',
      primary: [1.0, 0.52, 0.22],
      secondary: [1.0, 0.92, 0.46],
      duration: 0.72,
    },
  },
  // 2. slash_flurry (Cleave / Whirlwind / Shield Bash / Scratch / Poke / Impale / Maim / Sweep)
  {
    pattern: /(?:cleave|whirlwind|shield[_ ]?bash|bash|scratch|poke|impale|maim|sweep|taunt|provoke|revenge|重击|顺劈|旋风斩|盾击|突刺|横扫|挑衅|复仇|劈砍)/i,
    spec: {
      archetype: 'slash_flurry',
      primary: [0.98, 0.84, 0.38],
      secondary: [0.56, 0.92, 1.0],
      duration: 0.64,
    },
  },
];

export function classifyAbilityVfx(abilityNameOrHrid: string | null | undefined): AbilityVfxSpec {
  const raw = (abilityNameOrHrid ?? '').trim();
  if (!raw) {
    return {
      archetype: 'slash_flurry',
      primary: [0.92, 0.92, 1.0],
      secondary: [0.62, 0.88, 1.0],
      duration: 0.56,
    };
  }

  for (const rule of ABILITY_VFX_RULES) {
    if (rule.pattern.test(raw)) {
      // Refine element color for water/ice projectiles or lightning sky_fall
      if (rule.spec.archetype === 'projectile_volley' && /(?:water|aqua|ice|frost|水|冰)/i.test(raw)) {
        return {
          archetype: 'projectile_volley',
          primary: [0.24, 0.78, 1.0],
          secondary: [0.76, 0.98, 1.0],
          duration: 0.72,
        };
      }
      if (rule.spec.archetype === 'sky_fall' && /(?:smite|lightning|thunder|blizzard|雷|雪)/i.test(raw)) {
        return {
          archetype: 'sky_fall',
          primary: [0.46, 0.88, 1.0],
          secondary: [0.96, 0.98, 1.0],
          duration: 0.82,
        };
      }
      return rule.spec;
    }
  }

  return {
    archetype: 'slash_flurry',
    primary: [0.96, 0.82, 0.38],
    secondary: [0.62, 0.92, 1.0],
    duration: 0.6,
  };
}

export interface ActiveAbilityVfx {
  readonly id: number;
  readonly spec: AbilityVfxSpec;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly isAlly: boolean;
  life: number;
}

export class AbilityVfxEngine {
  private nextId = 1;
  private readonly active: ActiveAbilityVfx[] = [];

  public clear(): void {
    this.active.length = 0;
  }

  public getActiveCount(): number {
    return this.active.length;
  }

  public getActive(): readonly ActiveAbilityVfx[] {
    return this.active;
  }

  public spawn(opts: {
    abilityName: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    isAlly: boolean;
  }): ActiveAbilityVfx {
    const spec = classifyAbilityVfx(opts.abilityName);
    const inst: ActiveAbilityVfx = {
      id: this.nextId++,
      spec,
      fromX: Math.round(opts.fromX),
      fromY: Math.round(opts.fromY),
      toX: Math.round(opts.toX),
      toY: Math.round(opts.toY),
      isAlly: opts.isAlly,
      life: 0,
    };
    this.active.push(inst);
    if (this.active.length > 20) {
      this.active.splice(0, this.active.length - 20);
    }
    return inst;
  }

  public update(dtSec: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const fx = this.active[i];
      fx.life += dtSec;
      if (fx.life >= fx.spec.duration) {
        this.active.splice(i, 1);
      }
    }
  }

  /**
   * Renders all active parameterized VFX using crisp integer-snapped pixel primitives.
   * Must be called while an atlas with `white_px` (e.g. boss-arena) is bound.
   */
  public render(batcher: WebGL2SpriteBatcher, shakeX: number, shakeY: number): void {
    for (const fx of this.active) {
      const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
      const fade = p < 0.75 ? 1 : (1 - p) / 0.25;
      const [pr, pg, pb] = fx.spec.primary;
      const [sr, sg, sb] = fx.spec.secondary;
      const tx = fx.toX + shakeX;
      const ty = fx.toY + shakeY;
      const sx = fx.fromX + shakeX;
      const sy = fx.fromY + shakeY;

      switch (fx.spec.archetype) {
        case 'vine_snare': {
          // Ground emerald rune ring + coiling thorny pixel vines erupting around target!
          const grow = Math.min(1, p * 2.1);
          const ringR = Math.round(18 * grow);
          for (let a = 0; a < 12; a++) {
            const ang = (a / 12) * Math.PI * 2 + p * 1.4;
            const rx = Math.round(tx + Math.cos(ang) * ringR);
            const ry = Math.round(ty + Math.sin(ang) * (ringR * 0.42));
            batcher.drawRect(rx - 2, ry - 1, 4, 2, pr, pg, pb, 0.85 * fade, true);
          }
          // 4 spiraling vertical emerald vine tendrils wrapping target
          for (let v = 0; v < 4; v++) {
            const basePhase = v * (Math.PI / 2) + p * 2.2;
            const maxSeg = Math.floor(14 * grow);
            for (let s = 0; s < maxSeg; s++) {
              const frac = s / 14;
              const radius = 15 * (1 - frac * 0.35);
              const vx = Math.round(tx + Math.cos(basePhase + frac * 4.2) * radius);
              const vy = Math.round(ty + 2 - frac * 34);
              // Dark vine core + bright emerald highlight
              batcher.drawRect(vx - 1, vy - 1, 3, 3, 0.08, 0.48, 0.20, 0.95 * fade, false);
              batcher.drawRect(vx, vy - 1, 2, 2, pr, pg, pb, 0.95 * fade, false);
              if (s % 3 === 1) {
                // Thorny pixel leaf / glow sprout
                batcher.drawRect(vx + (v % 2 === 0 ? 2 : -3), vy - 2, 2, 2, sr, sg, sb, 0.9 * fade, true);
              }
            }
          }
          // Caster-to-target nature energy wisp trail during initial cast
          if (p < 0.55) {
            for (let k = 0; k < 5; k++) {
              const u = Math.min(1, p * 1.8 - k * 0.09);
              if (u < 0) continue;
              const wx = Math.round(sx + (tx - sx) * u);
              const wy = Math.round(sy - 16 + (ty - sy) * u - Math.sin(u * Math.PI) * 14);
              batcher.drawRect(wx - 1, wy - 1, 3, 3, sr, sg, sb, (1 - k * 0.16) * fade, true);
            }
          }
          break;
        }

        case 'projectile_volley': {
          // 3 staggered elemental pixel bolts flying from caster to target + impact burst
          for (let k = 0; k < 3; k++) {
            const u = Math.min(1, Math.max(0, (p - k * 0.12) * 1.75));
            if (u <= 0) continue;
            if (u < 1) {
              const px = Math.round(sx + (tx - sx) * u);
              const py = Math.round(sy - 18 + (ty - 16 - (sy - 18)) * u + (k - 1) * 5 - Math.sin(u * Math.PI) * 8);
              batcher.drawRect(px - 4, py - 2, 8, 4, pr, pg, pb, 0.95, true);
              batcher.drawRect(px - 2, py - 1, 4, 2, sr, sg, sb, 1.0, true);
            } else {
              const burstR = Math.round((p - 0.5) * 26);
              batcher.drawRect(tx - burstR / 2, ty - 18 - burstR / 2, Math.max(4, burstR), Math.max(4, burstR), pr, pg, pb, 0.65 * fade, true);
            }
          }
          break;
        }

        case 'sky_fall': {
          // 3 descending sky beams / meteors + ground explosion
          for (let m = 0; m < 3; m++) {
            const u = Math.min(1, Math.max(0, (p - m * 0.12) * 1.6));
            if (u <= 0) continue;
            const mx = tx + (m - 1) * 18;
            const my = Math.round(ty - 120 * (1 - u));
            batcher.drawRect(mx - 2, my - 18, 4, 20, pr, pg, pb, 0.85 * fade, true);
            batcher.drawRect(mx - 3, my - 4, 6, 6, sr, sg, sb, 0.95 * fade, true);
            if (u >= 0.95) {
              batcher.drawRect(mx - 10, ty - 4, 20, 6, sr, sg, sb, 0.7 * fade, true);
            }
          }
          break;
        }

        case 'breath_beam': {
          // Expanding directional beam from caster to target
          const dir = tx >= sx ? 1 : -1;
          const beamLen = Math.round(Math.abs(tx - sx) * Math.min(1, p * 2.4));
          const x0 = dir > 0 ? sx + 10 : sx - 10 - beamLen;
          const y0 = Math.round((sy + ty) * 0.5) - 20;
          batcher.drawRect(x0, y0 - 5, beamLen, 10, pr, pg, pb, 0.78 * fade, true);
          batcher.drawRect(x0, y0 - 2, beamLen, 4, sr, sg, sb, 0.95 * fade, true);
          break;
        }

        case 'shockwave_aoe': {
          // Expanding isometric ground ring
          const r = Math.round(8 + p * 38);
          for (let a = 0; a < 16; a++) {
            const ang = (a / 16) * Math.PI * 2;
            const rx = Math.round(tx + Math.cos(ang) * r);
            const ry = Math.round(ty + Math.sin(ang) * (r * 0.42));
            batcher.drawRect(rx - 2, ry - 1, 4, 3, pr, pg, pb, 0.85 * fade, true);
          }
          batcher.drawRect(tx - 6, ty - 2, 12, 4, sr, sg, sb, 0.65 * fade, true);
          break;
        }

        case 'heal_aura': {
          // Rising restoration motes + soft base halo around target
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + p * 3.0;
            const rx = Math.round(tx + Math.cos(ang) * 14);
            const ry = Math.round(ty - p * 34 - (i % 3) * 6);
            batcher.drawRect(rx - 1, ry - 2, 2, 4, pr, pg, pb, 0.9 * fade, true);
            batcher.drawRect(rx - 2, ry - 1, 4, 2, sr, sg, sb, 0.8 * fade, true);
          }
          break;
        }

        case 'curse_mark': {
          // Pulsing hex diamond & dripping curse motes above target
          const cy = ty - 28;
          const pulse = Math.round(8 + Math.sin(p * Math.PI * 4) * 2);
          batcher.drawRect(tx - pulse, cy - 1, pulse * 2, 2, pr, pg, pb, 0.9 * fade, true);
          batcher.drawRect(tx - 1, cy - pulse, 2, pulse * 2, sr, sg, sb, 0.9 * fade, true);
          batcher.drawRect(tx - 5, cy - 5, 10, 10, pr, pg, pb, 0.42 * fade, true);
          break;
        }

        case 'slash_flurry':
        default: {
          // Crisp cross-slash pixel arcs at target
          const span = Math.round(18 * Math.min(1, p * 2.5));
          for (let s = -span; s <= span; s += 2) {
            batcher.drawRect(tx + s, ty - 22 + Math.round(s * 0.6), 3, 3, pr, pg, pb, 0.9 * fade, true);
            if (p > 0.25) {
              batcher.drawRect(tx + s, ty - 22 - Math.round(s * 0.6), 3, 3, sr, sg, sb, 0.85 * fade, true);
            }
          }
          break;
        }
      }
    }
  }
}
