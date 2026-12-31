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
import type { CombatStyle } from '../core/state-mirror.ts';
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
  | 'vfx_hit_spark'
  | 'vfx_auto_stab'
  | 'vfx_auto_slash'
  | 'vfx_auto_smash'
  | 'vfx_auto_ranged'
  | 'vfx_auto_magic_fire'
  | 'vfx_auto_magic_water'
  | 'vfx_auto_magic_nature'
  | 'vfx_ab_poke'
  | 'vfx_ab_impale'
  | 'vfx_ab_puncture'
  | 'vfx_ab_penetrating_strike'
  | 'vfx_ab_scratch'
  | 'vfx_ab_cleave'
  | 'vfx_ab_maim'
  | 'vfx_ab_crippling_slash'
  | 'vfx_ab_smack'
  | 'vfx_ab_sweep'
  | 'vfx_ab_stunning_blow'
  | 'vfx_ab_fracturing_impact'
  | 'vfx_ab_shield_bash'
  | 'vfx_ab_quick_shot'
  | 'vfx_ab_aqua_arrow'
  | 'vfx_ab_flame_arrow'
  | 'vfx_ab_rain_of_arrows'
  | 'vfx_ab_silencing_shot'
  | 'vfx_ab_steady_shot'
  | 'vfx_ab_pestilent_shot'
  | 'vfx_ab_penetrating_shot'
  | 'vfx_ab_water_strike'
  | 'vfx_ab_ice_spear'
  | 'vfx_ab_frost_surge'
  | 'vfx_ab_mana_spring'
  | 'vfx_ab_entangle'
  | 'vfx_ab_toxic_pollen'
  | 'vfx_ab_natures_veil'
  | 'vfx_ab_life_drain'
  | 'vfx_ab_fireball'
  | 'vfx_ab_flame_blast'
  | 'vfx_ab_firestorm'
  | 'vfx_ab_smoke_burst'
  | 'vfx_ab_minor_heal'
  | 'vfx_ab_heal'
  | 'vfx_ab_quick_aid'
  | 'vfx_ab_rejuvenate'
  | 'vfx_ab_taunt'
  | 'vfx_ab_provoke'
  | 'vfx_ab_toughness'
  | 'vfx_ab_elusiveness'
  | 'vfx_ab_precision'
  | 'vfx_ab_berserk'
  | 'vfx_ab_frenzy'
  | 'vfx_ab_elemental_affinity'
  | 'vfx_ab_spike_shell'
  | 'vfx_ab_retribution'
  | 'vfx_ab_vampirism'
  | 'vfx_ab_revive'
  | 'vfx_ab_insanity'
  | 'vfx_ab_invincible'
  | 'vfx_ab_fierce_aura'
  | 'vfx_ab_aqua_aura'
  | 'vfx_ab_sylvan_aura'
  | 'vfx_ab_flame_aura'
  | 'vfx_ab_speed_aura'
  | 'vfx_ab_critical_aura'
  | 'vfx_ab_dragonbreath'
  | 'vfx_ab_meteor_shower';

export const ALL_AUTO_ATTACK_FLIPBOOKS: readonly VfxFlipbookArchetype[] = Object.freeze([
  'vfx_auto_stab',
  'vfx_auto_slash',
  'vfx_auto_smash',
  'vfx_auto_ranged',
  'vfx_auto_magic_fire',
  'vfx_auto_magic_water',
  'vfx_auto_magic_nature',
]);

export const ALL_MELEE_ABILITY_FLIPBOOKS: readonly VfxFlipbookArchetype[] = Object.freeze([
  'vfx_ab_poke',
  'vfx_ab_impale',
  'vfx_ab_puncture',
  'vfx_ab_penetrating_strike',
  'vfx_ab_scratch',
  'vfx_ab_cleave',
  'vfx_ab_maim',
  'vfx_ab_crippling_slash',
  'vfx_ab_smack',
  'vfx_ab_sweep',
  'vfx_ab_stunning_blow',
  'vfx_ab_fracturing_impact',
  'vfx_ab_shield_bash',
]);

export const ALL_RANGED_ABILITY_FLIPBOOKS: readonly VfxFlipbookArchetype[] = Object.freeze([
  'vfx_ab_quick_shot',
  'vfx_ab_aqua_arrow',
  'vfx_ab_flame_arrow',
  'vfx_ab_rain_of_arrows',
  'vfx_ab_silencing_shot',
  'vfx_ab_steady_shot',
  'vfx_ab_pestilent_shot',
  'vfx_ab_penetrating_shot',
]);

export const ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS: readonly VfxFlipbookArchetype[] = Object.freeze([
  'vfx_ab_water_strike',
  'vfx_ab_ice_spear',
  'vfx_ab_frost_surge',
  'vfx_ab_mana_spring',
  'vfx_ab_entangle',
  'vfx_ab_toxic_pollen',
  'vfx_ab_natures_veil',
  'vfx_ab_life_drain',
  'vfx_ab_fireball',
  'vfx_ab_flame_blast',
  'vfx_ab_firestorm',
  'vfx_ab_smoke_burst',
  'vfx_ab_minor_heal',
  'vfx_ab_heal',
  'vfx_ab_quick_aid',
  'vfx_ab_rejuvenate',
]);

export const ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS: readonly VfxFlipbookArchetype[] = Object.freeze([
  'vfx_ab_taunt',
  'vfx_ab_provoke',
  'vfx_ab_toughness',
  'vfx_ab_elusiveness',
  'vfx_ab_precision',
  'vfx_ab_berserk',
  'vfx_ab_frenzy',
  'vfx_ab_elemental_affinity',
  'vfx_ab_spike_shell',
  'vfx_ab_retribution',
  'vfx_ab_vampirism',
  'vfx_ab_revive',
  'vfx_ab_insanity',
  'vfx_ab_invincible',
  'vfx_ab_fierce_aura',
  'vfx_ab_aqua_aura',
  'vfx_ab_sylvan_aura',
  'vfx_ab_flame_aura',
  'vfx_ab_speed_aura',
  'vfx_ab_critical_aura',
  'vfx_ab_dragonbreath',
  'vfx_ab_meteor_shower',
]);

const AUTO_ATTACK_FLIPBOOKS = new Set<VfxFlipbookArchetype>(ALL_AUTO_ATTACK_FLIPBOOKS);
const MELEE_ABILITY_FLIPBOOKS = new Set<VfxFlipbookArchetype>(ALL_MELEE_ABILITY_FLIPBOOKS);
const RANGED_ABILITY_FLIPBOOKS = new Set<VfxFlipbookArchetype>(ALL_RANGED_ABILITY_FLIPBOOKS);
const DIRECTIONAL_MAGIC_ABILITY_FLIPBOOKS = new Set<VfxFlipbookArchetype>([
  'vfx_ab_water_strike',
  'vfx_ab_ice_spear',
  'vfx_ab_fireball',
  'vfx_ab_life_drain',
]);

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
  ...ALL_AUTO_ATTACK_FLIPBOOKS,
  ...ALL_MELEE_ABILITY_FLIPBOOKS,
  ...ALL_RANGED_ABILITY_FLIPBOOKS,
  ...ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS,
  ...ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS,
]);

export type VfxTier = 1 | 2 | 3;

export const DOMAIN_DIM_COOLDOWN_SEC = 3.0;
export const DOMAIN_DIM_DURATION_SEC = 0.12;
export const IMPACT_FLASH_DURATION_SEC = 0.03;
export const HEAVY_CRIT_DAMAGE_THRESHOLD = 800;
export const BANNER_VFX_SCALE_MULTIPLIER = 0.65;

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
  vfx_auto_stab: { frameCount: 6, fps: 16 },
  vfx_auto_slash: { frameCount: 6, fps: 16 },
  vfx_auto_smash: { frameCount: 6, fps: 16 },
  vfx_auto_ranged: { frameCount: 6, fps: 16 },
  vfx_auto_magic_fire: { frameCount: 6, fps: 16 },
  vfx_auto_magic_water: { frameCount: 6, fps: 16 },
  vfx_auto_magic_nature: { frameCount: 6, fps: 16 },
  vfx_ab_poke: { frameCount: 8, fps: 14 },
  vfx_ab_impale: { frameCount: 8, fps: 14 },
  vfx_ab_puncture: { frameCount: 8, fps: 14 },
  vfx_ab_penetrating_strike: { frameCount: 8, fps: 14 },
  vfx_ab_scratch: { frameCount: 8, fps: 14 },
  vfx_ab_cleave: { frameCount: 8, fps: 14 },
  vfx_ab_maim: { frameCount: 8, fps: 14 },
  vfx_ab_crippling_slash: { frameCount: 8, fps: 14 },
  vfx_ab_smack: { frameCount: 8, fps: 14 },
  vfx_ab_sweep: { frameCount: 8, fps: 14 },
  vfx_ab_stunning_blow: { frameCount: 8, fps: 14 },
  vfx_ab_fracturing_impact: { frameCount: 8, fps: 14 },
  vfx_ab_shield_bash: { frameCount: 8, fps: 14 },
  vfx_ab_quick_shot: { frameCount: 8, fps: 14 },
  vfx_ab_aqua_arrow: { frameCount: 8, fps: 14 },
  vfx_ab_flame_arrow: { frameCount: 8, fps: 14 },
  vfx_ab_rain_of_arrows: { frameCount: 8, fps: 14 },
  vfx_ab_silencing_shot: { frameCount: 8, fps: 14 },
  vfx_ab_steady_shot: { frameCount: 8, fps: 14 },
  vfx_ab_pestilent_shot: { frameCount: 8, fps: 14 },
  vfx_ab_penetrating_shot: { frameCount: 8, fps: 14 },
  vfx_ab_water_strike: { frameCount: 8, fps: 14 },
  vfx_ab_ice_spear: { frameCount: 8, fps: 14 },
  vfx_ab_frost_surge: { frameCount: 8, fps: 14 },
  vfx_ab_mana_spring: { frameCount: 8, fps: 14 },
  vfx_ab_entangle: { frameCount: 8, fps: 14 },
  vfx_ab_toxic_pollen: { frameCount: 8, fps: 14 },
  vfx_ab_natures_veil: { frameCount: 8, fps: 14 },
  vfx_ab_life_drain: { frameCount: 8, fps: 14 },
  vfx_ab_fireball: { frameCount: 8, fps: 14 },
  vfx_ab_flame_blast: { frameCount: 8, fps: 14 },
  vfx_ab_firestorm: { frameCount: 8, fps: 14 },
  vfx_ab_smoke_burst: { frameCount: 8, fps: 14 },
  vfx_ab_minor_heal: { frameCount: 8, fps: 14 },
  vfx_ab_heal: { frameCount: 8, fps: 14 },
  vfx_ab_quick_aid: { frameCount: 8, fps: 14 },
  vfx_ab_rejuvenate: { frameCount: 8, fps: 14 },
  vfx_ab_taunt: { frameCount: 8, fps: 14 },
  vfx_ab_provoke: { frameCount: 8, fps: 14 },
  vfx_ab_toughness: { frameCount: 8, fps: 14 },
  vfx_ab_elusiveness: { frameCount: 8, fps: 14 },
  vfx_ab_precision: { frameCount: 8, fps: 14 },
  vfx_ab_berserk: { frameCount: 8, fps: 14 },
  vfx_ab_frenzy: { frameCount: 8, fps: 14 },
  vfx_ab_elemental_affinity: { frameCount: 8, fps: 14 },
  vfx_ab_spike_shell: { frameCount: 8, fps: 14 },
  vfx_ab_retribution: { frameCount: 8, fps: 14 },
  vfx_ab_vampirism: { frameCount: 8, fps: 14 },
  vfx_ab_revive: { frameCount: 8, fps: 14 },
  vfx_ab_insanity: { frameCount: 8, fps: 14 },
  vfx_ab_invincible: { frameCount: 8, fps: 14 },
  vfx_ab_fierce_aura: { frameCount: 8, fps: 14 },
  vfx_ab_aqua_aura: { frameCount: 8, fps: 14 },
  vfx_ab_sylvan_aura: { frameCount: 8, fps: 14 },
  vfx_ab_flame_aura: { frameCount: 8, fps: 14 },
  vfx_ab_speed_aura: { frameCount: 8, fps: 14 },
  vfx_ab_critical_aura: { frameCount: 8, fps: 14 },
  vfx_ab_dragonbreath: { frameCount: 8, fps: 14 },
  vfx_ab_meteor_shower: { frameCount: 8, fps: 14 },
});

export function getAutoAttackFlipbookForStyle(
  style?: CombatStyle | null,
): VfxFlipbookArchetype {
  switch (style) {
    case 'stab':
      return 'vfx_auto_stab';
    case 'slash':
      return 'vfx_auto_slash';
    case 'smash':
      return 'vfx_auto_smash';
    case 'ranged':
      return 'vfx_auto_ranged';
    case 'magic_fire':
      return 'vfx_auto_magic_fire';
    case 'magic_water':
      return 'vfx_auto_magic_water';
    case 'magic_nature':
      return 'vfx_auto_magic_nature';
    default:
      return 'vfx_auto_slash';
  }
}

const BOLD_AOE_FLIPBOOKS = new Set<VfxFlipbookArchetype>([
  'vfx_crescent_slash',
  'vfx_void_vortex',
  'vfx_meteor_impact',
  'vfx_lightning_rift',
  'vfx_ab_cleave',
  'vfx_ab_crippling_slash',
  'vfx_ab_sweep',
  'vfx_ab_fracturing_impact',
  'vfx_ab_rain_of_arrows',
  'vfx_ab_frost_surge',
  'vfx_ab_mana_spring',
  'vfx_ab_toxic_pollen',
  'vfx_ab_natures_veil',
  'vfx_ab_flame_blast',
  'vfx_ab_firestorm',
  'vfx_ab_rejuvenate',
  'vfx_ab_provoke',
  'vfx_ab_fierce_aura',
  'vfx_ab_aqua_aura',
  'vfx_ab_sylvan_aura',
  'vfx_ab_flame_aura',
  'vfx_ab_speed_aura',
  'vfx_ab_critical_aura',
  'vfx_ab_meteor_shower',
]);

/**
 * Computes crisp GL_NEAREST visual scale for each flipbook archetype:
 * - Tier 1 (vfx_hit_spark / vfx_auto_*): 1.25x (1.35x-1.5x on crit)
 * - Tier 2 core skills (entangle, toxic_pollen, quick_aid, etc.): 1.5x (1.65x on crit)
 * - Tier 3 AOE/ultimates & heavy rift/slash archetypes: 1.8x-2.0x
 * - Banner mode (~130px header backdrop): scaled by ~0.65x and clamped <= 1.25x
 *   so effects stay punchy and readable without clipping or overflowing the header bar.
 */
export function getFlipbookRenderScale(
  flipbook: VfxFlipbookArchetype,
  tier: VfxTier,
  isCrit = false,
  bannerMode = false,
): number {
  let base: number;
  if (AUTO_ATTACK_FLIPBOOKS.has(flipbook)) {
    base = isCrit ? 1.35 : 1.25;
  } else if (flipbook === 'vfx_hit_spark') {
    base = isCrit ? 1.5 : 1.25;
  } else if (tier >= 3) {
    base = isCrit ? 2.0 : 1.85;
  } else if (BOLD_AOE_FLIPBOOKS.has(flipbook)) {
    base = isCrit ? 1.95 : 1.8;
  } else {
    base = isCrit ? 1.65 : 1.5;
  }
  if (!bannerMode) {
    return base;
  }
  return Math.min(1.25, Number((base * BANNER_VFX_SCALE_MULTIPLIER).toFixed(3)));
}

export function getTravelBeamPalette(
  combatStyle?: CombatStyle,
  fallbackSpec?: AbilityVfxSpec,
): {
  readonly outer: readonly [number, number, number];
  readonly core: readonly [number, number, number];
} {
  switch (combatStyle) {
    case 'magic_nature':
      return { outer: [0.18, 0.98, 0.44], core: [0.92, 1.0, 0.94] };
    case 'magic_fire':
      return { outer: [1.0, 0.46, 0.14], core: [1.0, 0.96, 0.80] };
    case 'magic_water':
      return { outer: [0.20, 0.84, 1.0], core: [0.92, 0.99, 1.0] };
    case 'ranged':
      return { outer: [1.0, 0.86, 0.34], core: [1.0, 1.0, 0.96] };
    default:
      return {
        outer: fallbackSpec?.primary ?? [0.24, 0.92, 0.54],
        core: [1.0, 1.0, 0.96],
      };
  }
}

export interface AbilityVfxSpec {
  readonly archetype: VfxArchetype;
  readonly flipbook: VfxFlipbookArchetype;
  readonly frameCount: number;
  readonly fps: number;
  readonly tier: VfxTier;
  readonly selfTarget?: boolean;
  readonly isAoE?: boolean;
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
  isAoE = false,
): AbilityVfxSpec {
  const meta = VFX_FLIPBOOK_META[flipbook];
  return {
    archetype,
    flipbook,
    frameCount: meta.frameCount,
    fps: meta.fps,
    tier,
    selfTarget,
    isAoE,
    primary,
    secondary,
    duration,
  };
}

/**
 * Normalizes an ability HRID or display name (e.g. `/abilities/shield_bash`,
 * `Shield Bash`, `shield-bash`, `poke`) into a canonical snake_case key.
 */
export function normalizeAbilityHridKey(abilityNameOrHrid: string): string {
  return abilityNameOrHrid
    .trim()
    .toLowerCase()
    .replace(/^\/?abilities\//, '')
    .replace(/['’]/g, '')
    .replace(/[\s-]+/g, '_');
}

/**
 * 1:1 Data-Driven Ability HRID -> Unique Flipbook Spec registry (59/59 Complete Catalog:
 * Batch 1: 13 Melee, Batch 2: 8 Ranged, Batch 3: 16 Magic & Healing, Batch 4: 22 Buffs, Auras & Specials).
 */
export const ABILITY_HRID_VFX_MAP: Readonly<Record<string, AbilityVfxSpec>> = Object.freeze({
  // Stab (4)
  poke: makeSpec('slash_flurry', 'vfx_ab_poke', 2, [0.22, 0.74, 0.97], [0.73, 0.90, 0.99], 0.86),
  impale: makeSpec('slash_flurry', 'vfx_ab_impale', 2, [0.96, 0.25, 0.37], [0.99, 0.64, 0.69], 0.90),
  puncture: makeSpec('slash_flurry', 'vfx_ab_puncture', 2, [0.66, 0.33, 0.97], [0.99, 0.88, 0.28], 0.90),
  penetrating_strike: makeSpec('breath_beam', 'vfx_ab_penetrating_strike', 2, [0.98, 0.80, 0.08], [1.0, 0.94, 0.54], 0.94),
  // Slash (4)
  scratch: makeSpec('slash_flurry', 'vfx_ab_scratch', 2, [0.94, 0.27, 0.27], [0.99, 0.65, 0.65], 0.86),
  cleave: makeSpec('shockwave_aoe', 'vfx_ab_cleave', 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.92, false, true),
  maim: makeSpec('slash_flurry', 'vfx_ab_maim', 2, [0.88, 0.11, 0.28], [0.98, 0.44, 0.52], 0.90),
  crippling_slash: makeSpec('shockwave_aoe', 'vfx_ab_crippling_slash', 2, [0.85, 0.27, 0.94], [0.96, 0.82, 1.0], 0.94, false, true),
  // Smash (5)
  smack: makeSpec('slash_flurry', 'vfx_ab_smack', 2, [0.96, 0.62, 0.04], [1.0, 0.94, 0.54], 0.86),
  sweep: makeSpec('shockwave_aoe', 'vfx_ab_sweep', 2, [0.98, 0.57, 0.24], [1.0, 0.84, 0.67], 0.92, false, true),
  stunning_blow: makeSpec('shockwave_aoe', 'vfx_ab_stunning_blow', 2, [0.98, 0.80, 0.08], [1.0, 0.98, 0.76], 0.94),
  fracturing_impact: makeSpec('shockwave_aoe', 'vfx_ab_fracturing_impact', 2, [0.92, 0.35, 0.05], [0.98, 0.75, 0.14], 0.96, false, true),
  shield_bash: makeSpec('slash_flurry', 'vfx_ab_shield_bash', 2, [0.38, 0.65, 0.98], [0.99, 0.88, 0.28], 0.90),
  // Ranged (8)
  quick_shot: makeSpec('projectile_volley', 'vfx_ab_quick_shot', 2, [0.29, 0.87, 0.50], [0.99, 0.88, 0.28], 0.86),
  aqua_arrow: makeSpec('projectile_volley', 'vfx_ab_aqua_arrow', 2, [0.22, 0.74, 0.97], [0.65, 0.95, 0.99], 0.90),
  flame_arrow: makeSpec('projectile_volley', 'vfx_ab_flame_arrow', 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.90),
  rain_of_arrows: makeSpec('sky_fall', 'vfx_ab_rain_of_arrows', 2, [0.38, 0.65, 0.98], [0.99, 0.88, 0.28], 0.96, false, true),
  silencing_shot: makeSpec('curse_mark', 'vfx_ab_silencing_shot', 2, [0.66, 0.33, 0.97], [0.94, 0.67, 0.99], 0.92),
  steady_shot: makeSpec('projectile_volley', 'vfx_ab_steady_shot', 2, [0.20, 0.83, 0.60], [0.98, 0.80, 0.08], 0.92),
  pestilent_shot: makeSpec('curse_mark', 'vfx_ab_pestilent_shot', 2, [0.52, 0.80, 0.09], [0.85, 0.98, 0.62], 0.94),
  penetrating_shot: makeSpec('breath_beam', 'vfx_ab_penetrating_shot', 2, [0.18, 0.83, 0.75], [1.0, 0.94, 0.54], 0.94),
  // Water Magic (4)
  water_strike: makeSpec('projectile_volley', 'vfx_ab_water_strike', 2, [0.22, 0.74, 0.97], [0.65, 0.95, 0.99], 0.90),
  ice_spear: makeSpec('projectile_volley', 'vfx_ab_ice_spear', 2, [0.49, 0.83, 0.99], [0.88, 0.95, 1.0], 0.90),
  frost_surge: makeSpec('shockwave_aoe', 'vfx_ab_frost_surge', 2, [0.40, 0.91, 0.98], [0.81, 0.98, 1.0], 0.96, false, true),
  mana_spring: makeSpec('shockwave_aoe', 'vfx_ab_mana_spring', 2, [0.22, 0.74, 0.97], [0.40, 0.91, 0.98], 0.96, false, true),
  // Nature Magic (4)
  entangle: makeSpec('vine_snare', 'vfx_ab_entangle', 2, [0.13, 0.77, 0.37], [0.64, 0.90, 0.21], 0.94),
  toxic_pollen: makeSpec('curse_mark', 'vfx_ab_toxic_pollen', 2, [0.66, 0.33, 0.97], [0.64, 0.90, 0.21], 0.96, false, true),
  natures_veil: makeSpec('vine_snare', 'vfx_ab_natures_veil', 2, [0.20, 0.83, 0.60], [0.99, 0.88, 0.28], 0.96, false, true),
  life_drain: makeSpec('curse_mark', 'vfx_ab_life_drain', 2, [0.96, 0.25, 0.37], [0.29, 0.87, 0.50], 0.94),
  // Fire Magic (4)
  fireball: makeSpec('projectile_volley', 'vfx_ab_fireball', 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.90),
  flame_blast: makeSpec('shockwave_aoe', 'vfx_ab_flame_blast', 2, [0.92, 0.35, 0.05], [0.98, 0.80, 0.08], 0.96, false, true),
  firestorm: makeSpec('sky_fall', 'vfx_ab_firestorm', 2, [0.98, 0.45, 0.09], [1.0, 0.94, 0.54], 0.98, false, true),
  smoke_burst: makeSpec('curse_mark', 'vfx_ab_smoke_burst', 2, [0.58, 0.64, 0.72], [0.98, 0.45, 0.09], 0.92),
  // Healing Magic (4)
  minor_heal: makeSpec('heal_aura', 'vfx_ab_minor_heal', 2, [0.20, 0.83, 0.60], [1.0, 0.94, 0.54], 0.90, true, false),
  heal: makeSpec('heal_aura', 'vfx_ab_heal', 2, [0.43, 0.91, 0.72], [0.98, 0.80, 0.08], 0.94, true, false),
  quick_aid: makeSpec('heal_aura', 'vfx_ab_quick_aid', 2, [0.13, 0.83, 0.93], [0.99, 0.88, 0.28], 0.88, true, false),
  rejuvenate: makeSpec('heal_aura', 'vfx_ab_rejuvenate', 2, [0.29, 0.87, 0.50], [0.99, 0.88, 0.28], 0.98, true, true),
  // Self Buffs (11)
  taunt: makeSpec('heal_aura', 'vfx_ab_taunt', 2, [0.94, 0.27, 0.27], [0.98, 0.80, 0.08], 0.90, true, false),
  provoke: makeSpec('shockwave_aoe', 'vfx_ab_provoke', 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.94, true, true),
  toughness: makeSpec('heal_aura', 'vfx_ab_toughness', 2, [0.38, 0.65, 0.98], [0.99, 0.88, 0.28], 0.92, true, false),
  elusiveness: makeSpec('heal_aura', 'vfx_ab_elusiveness', 2, [0.20, 0.83, 0.60], [0.65, 0.95, 0.82], 0.90, true, false),
  precision: makeSpec('heal_aura', 'vfx_ab_precision', 2, [0.98, 0.80, 0.08], [1.0, 0.94, 0.54], 0.90, true, false),
  berserk: makeSpec('heal_aura', 'vfx_ab_berserk', 2, [0.94, 0.27, 0.27], [0.98, 0.57, 0.24], 0.94, true, false),
  frenzy: makeSpec('heal_aura', 'vfx_ab_frenzy', 2, [0.96, 0.62, 0.04], [1.0, 0.94, 0.54], 0.92, true, false),
  elemental_affinity: makeSpec('heal_aura', 'vfx_ab_elemental_affinity', 2, [0.13, 0.77, 0.37], [0.98, 0.45, 0.09], 0.94, true, false),
  spike_shell: makeSpec('heal_aura', 'vfx_ab_spike_shell', 2, [0.96, 0.62, 0.04], [0.99, 0.88, 0.28], 0.92, true, false),
  retribution: makeSpec('heal_aura', 'vfx_ab_retribution', 2, [0.75, 0.52, 0.99], [0.98, 0.80, 0.08], 0.92, true, false),
  vampirism: makeSpec('curse_mark', 'vfx_ab_vampirism', 2, [0.88, 0.11, 0.28], [0.98, 0.44, 0.52], 0.94, true, false),
  // Special & Group Auras (9)
  revive: makeSpec('heal_aura', 'vfx_ab_revive', 2, [0.22, 0.74, 0.97], [0.99, 0.88, 0.28], 1.02, true, false),
  insanity: makeSpec('curse_mark', 'vfx_ab_insanity', 2, [0.22, 0.74, 0.97], [0.91, 0.47, 0.98], 0.96, true, false),
  invincible: makeSpec('heal_aura', 'vfx_ab_invincible', 2, [0.38, 0.65, 0.98], [0.98, 0.80, 0.08], 0.98, true, false),
  fierce_aura: makeSpec('heal_aura', 'vfx_ab_fierce_aura', 2, [0.98, 0.45, 0.09], [0.98, 0.80, 0.08], 0.96, true, true),
  aqua_aura: makeSpec('heal_aura', 'vfx_ab_aqua_aura', 2, [0.22, 0.74, 0.97], [0.65, 0.95, 0.99], 0.96, true, true),
  sylvan_aura: makeSpec('heal_aura', 'vfx_ab_sylvan_aura', 2, [0.13, 0.77, 0.37], [0.64, 0.90, 0.21], 0.96, true, true),
  flame_aura: makeSpec('heal_aura', 'vfx_ab_flame_aura', 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.96, true, true),
  speed_aura: makeSpec('heal_aura', 'vfx_ab_speed_aura', 2, [0.13, 0.83, 0.93], [0.99, 0.88, 0.28], 0.96, true, true),
  critical_aura: makeSpec('heal_aura', 'vfx_ab_critical_aura', 2, [0.98, 0.80, 0.08], [1.0, 0.94, 0.54], 0.96, true, true),
  // Special Ultimates (2)
  dragonbreath: makeSpec('breath_beam', 'vfx_ab_dragonbreath', 3, [0.98, 0.45, 0.09], [1.0, 0.94, 0.54], 1.04, false, false),
  meteor_shower: makeSpec('sky_fall', 'vfx_ab_meteor_shower', 3, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 1.08, false, true),
});

const ABILITY_VFX_RULES: readonly AbilityVfxRule[] = [
  // 1. vfx_vine_eruption (Nature Entangle / Nature's Veil / Thorns)
  {
    pattern: /(?:entangle|vine|root|thorn|natures?[_ ]?veil|缠绕|荆棘|藤蔓|根须|自然之幕)/i,
    spec: makeSpec('vine_snare', 'vfx_vine_eruption', 2, [0.18, 0.88, 0.42], [0.64, 1.0, 0.48], 1.05),
  },
  // 2. vfx_toxic_bloom (Toxic Pollen / Poison / Venom)
  {
    pattern: /(?:toxic[_ ]?pollen|toxic|poison|venom|spore|毒粉|中毒|剧毒|毒孢)/i,
    spec: makeSpec('curse_mark', 'vfx_toxic_bloom', 2, [0.64, 0.24, 0.92], [0.56, 1.0, 0.24], 1.02),
  },
  // 3. vfx_heal_pillar (Quick Aid / Heal / Group Heal / Shield / Speed Aura / Buffs)
  {
    pattern: /(?:quick[_ ]?aid|快速治疗术|heal|mend|revive|shield(?![_ ]*bash)|speed[_ ]?aura|速度光环|aura|toughness|frenzy|precision|berserk|elusiveness|spike[_ ]?shell|elemental[_ ]?affinity|arcane[_ ]?reflection|治疗|群体治疗|复苏|复活|护盾|光环|增益|坚韧|狂暴|精准)/i,
    spec: makeSpec('heal_aura', 'vfx_heal_pillar', 2, [0.24, 0.94, 0.62], [1.0, 0.92, 0.56], 0.98, true),
  },
  // 4. vfx_meteor_impact (Meteor Shower / Earthquake / Stomp)
  {
    pattern: /(?:meteor[_ ]?shower|meteor|流星雨|流星)/i,
    spec: makeSpec('sky_fall', 'vfx_meteor_impact', 3, [1.0, 0.52, 0.16], [1.0, 0.92, 0.44], 1.15),
  },
  {
    pattern: /(?:earthquake|地震)/i,
    spec: makeSpec('shockwave_aoe', 'vfx_meteor_impact', 3, [0.96, 0.48, 0.18], [1.0, 0.86, 0.42], 1.12),
  },
  {
    pattern: /(?:stomp|tremor|slam|践踏|震荡|重踏)/i,
    spec: makeSpec('shockwave_aoe', 'vfx_meteor_impact', 2, [0.96, 0.56, 0.22], [1.0, 0.88, 0.52], 0.92),
  },
  // 5. vfx_lightning_rift (Smite / Lightning / Thunder)
  {
    pattern: /(?:smite|lightning|thunder|雷击|闪电|天罚|落雷)/i,
    spec: makeSpec('sky_fall', 'vfx_lightning_rift', 2, [0.28, 0.78, 1.0], [0.94, 0.98, 1.0], 0.92),
  },
  // 6. vfx_dragon_beam (Dragonbreath / Beam / Laser)
  {
    pattern: /(?:dragon[_ ]?breath|龙息)/i,
    spec: makeSpec('breath_beam', 'vfx_dragon_beam', 3, [0.98, 0.36, 0.20], [1.0, 0.92, 0.52], 1.12),
  },
  {
    pattern: /(?:breath|beam|laser|ray|吐息|射线|激光)/i,
    spec: makeSpec('breath_beam', 'vfx_dragon_beam', 2, [0.96, 0.44, 0.24], [1.0, 0.90, 0.54], 0.96),
  },
  // 7. vfx_frost_nova (Blizzard / Frost Nova / Water Strike / Ice Spear)
  {
    pattern: /(?:blizzard|暴风雪)/i,
    spec: makeSpec('sky_fall', 'vfx_frost_nova', 3, [0.26, 0.76, 1.0], [0.84, 0.98, 1.0], 1.10),
  },
  {
    pattern: /(?:frost[_ ]?nova|nova|冰霜新星|新星)/i,
    spec: makeSpec('shockwave_aoe', 'vfx_frost_nova', 2, [0.26, 0.78, 1.0], [0.86, 0.98, 1.0], 0.94),
  },
  {
    pattern: /(?:water[_ ]?strike|aqua|ice[_ ]?spear|frost|水击|水流|冰箭|冰枪)/i,
    spec: makeSpec('projectile_volley', 'vfx_frost_nova', 2, [0.24, 0.78, 1.0], [0.80, 0.98, 1.0], 0.90),
  },
  // 8. vfx_fire_blast (Firestorm / Fireball / Flame)
  {
    pattern: /(?:firestorm|火焰风暴|火雨)/i,
    spec: makeSpec('projectile_volley', 'vfx_fire_blast', 3, [1.0, 0.44, 0.14], [1.0, 0.92, 0.42], 1.08),
  },
  {
    pattern: /(?:fireball|flame|火球|烈焰)/i,
    spec: makeSpec('projectile_volley', 'vfx_fire_blast', 2, [1.0, 0.48, 0.16], [1.0, 0.90, 0.44], 0.90),
  },
  // 9. vfx_arrow_barrage (Rain of Arrows / Quick Shot / Volley)
  {
    pattern: /(?:rain[_ ]?of[_ ]?arrows|arrow|volley|quick[_ ]?shot|steady[_ ]?shot|bolt|箭雨|齐射|速射|魔弹)/i,
    spec: makeSpec('projectile_volley', 'vfx_arrow_barrage', 2, [0.36, 0.78, 1.0], [1.0, 0.90, 0.42], 0.94),
  },
  // 10. vfx_void_vortex (Starfall / Void / Shadow / Boss Ultimates & Curse/Stun)
  {
    pattern: /(?:starfall|void|shadow|abyss|singularity|星陨|虚空|暗影|深渊)/i,
    spec: makeSpec('curse_mark', 'vfx_void_vortex', 3, [0.76, 0.22, 0.92], [0.22, 0.86, 0.96], 1.15),
  },
  {
    pattern: /(?:bleed|stun|silence|weaken|curse|crippling|puncture|smoke[_ ]?bomb|penetrating|流血|眩晕|沉默|虚弱|诅咒|致残|破甲)/i,
    spec: makeSpec('curse_mark', 'vfx_void_vortex', 2, [0.76, 0.26, 0.92], [0.28, 0.84, 0.96], 0.98),
  },
  // 11. vfx_crescent_slash (Cleave / Whirlwind / Shield Bash / Melee)
  {
    pattern: /(?:cleave|whirlwind|shield[_ ]?bash|bash|scratch|poke|impale|maim|sweep|taunt|provoke|revenge|重击|顺劈|旋风斩|盾击|突刺|横扫|挑衅|复仇|劈砍)/i,
    spec: makeSpec('slash_flurry', 'vfx_crescent_slash', 2, [0.22, 0.76, 1.0], [0.92, 0.98, 1.0], 0.88),
  },
  // 12. vfx_hit_spark (Auto-attack / Impact spark)
  {
    pattern: /(?:hit[_ ]?spark|auto[_ ]?attack|impact|自动攻击|普通攻击)/i,
    spec: makeSpec('slash_flurry', 'vfx_hit_spark', 1, [1.0, 0.84, 0.28], [1.0, 0.98, 0.84], 0.40),
  },
];

export function classifyAbilityVfx(abilityNameOrHrid: string | null | undefined): AbilityVfxSpec {
  const raw = (abilityNameOrHrid ?? '').trim();
  if (!raw) {
    return makeSpec('slash_flurry', 'vfx_crescent_slash', 2, [0.22, 0.76, 1.0], [0.92, 0.98, 1.0], 0.88);
  }

  const normalizedKey = normalizeAbilityHridKey(raw);
  const direct = ABILITY_HRID_VFX_MAP[normalizedKey];
  if (direct) {
    return direct;
  }

  for (const rule of ABILITY_VFX_RULES) {
    if (rule.pattern.test(raw)) {
      return rule.spec;
    }
  }

  return makeSpec('slash_flurry', 'vfx_crescent_slash', 2, [0.22, 0.76, 1.0], [0.92, 0.98, 1.0], 0.88);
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
  readonly combatStyle?: CombatStyle;
  readonly isSecondary?: boolean;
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
    amount?: number;
    combatStyle?: CombatStyle;
    isSecondary?: boolean;
  }): ActiveAbilityVfx {
    const spec = classifyAbilityVfx(opts.abilityName);
    const targetX = spec.selfTarget ? opts.fromX : opts.toX;
    const targetY = spec.selfTarget ? opts.fromY : opts.toY;
    const isHeavyCrit = Boolean(
      opts.isCrit || (opts.amount !== undefined && opts.amount >= HEAVY_CRIT_DAMAGE_THRESHOLD),
    );
    const inst: ActiveAbilityVfx = {
      id: this.nextId++,
      spec,
      fromX: Math.round(opts.fromX),
      fromY: Math.round(opts.fromY),
      toX: Math.round(targetX),
      toY: Math.round(targetY),
      isAlly: opts.isAlly,
      targetId: opts.targetId,
      isCrit: isHeavyCrit,
      combatStyle: opts.combatStyle,
      isSecondary: Boolean(opts.isSecondary),
      life: 0,
      impactFired: spec.flipbook === 'vfx_hit_spark' || Boolean(opts.isSecondary),
    };
    this.active.push(inst);
    if (this.active.length > 28) {
      this.active.splice(0, this.active.length - 28);
    }
    if (spec.tier === 3) {
      this.tryTriggerDomainDim(spec.tier, false);
    }
    return inst;
  }

  /**
   * Spawns a compact 36x36 per-class auto-attack flipbook routed strictly by CombatStyle
   * (stab, slash, smash, ranged, magic_fire, magic_water, magic_nature).
   */
  public spawnAutoAttack(opts: {
    combatStyle?: CombatStyle | null;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    isAlly: boolean;
    targetId?: string;
    isCrit?: boolean;
  }): ActiveAbilityVfx {
    const flipbook = getAutoAttackFlipbookForStyle(opts.combatStyle);
    const paletteByFlipbook: Record<string, readonly [readonly [number, number, number], readonly [number, number, number]]> = {
      vfx_auto_stab: [[0.22, 0.74, 0.97], [0.73, 0.90, 0.99]],
      vfx_auto_slash: [[0.98, 0.80, 0.08], [1.0, 0.94, 0.54]],
      vfx_auto_smash: [[0.98, 0.45, 0.09], [1.0, 0.84, 0.67]],
      vfx_auto_ranged: [[0.29, 0.87, 0.50], [0.99, 0.88, 0.28]],
      vfx_auto_magic_fire: [[0.98, 0.45, 0.09], [0.99, 0.88, 0.28]],
      vfx_auto_magic_water: [[0.22, 0.74, 0.97], [0.65, 0.95, 0.99]],
      vfx_auto_magic_nature: [[0.13, 0.77, 0.37], [0.64, 0.90, 0.21]],
    };
    const [primary, secondary] = paletteByFlipbook[flipbook] ?? paletteByFlipbook.vfx_auto_slash;
    const spec = makeSpec('slash_flurry', flipbook, 1, primary, secondary, 0.42);
    const inst: ActiveAbilityVfx = {
      id: this.nextId++,
      spec,
      fromX: Math.round(opts.fromX),
      fromY: Math.round(opts.fromY),
      toX: Math.round(opts.toX),
      toY: Math.round(opts.toY),
      isAlly: opts.isAlly,
      targetId: opts.targetId,
      isCrit: Boolean(opts.isCrit),
      combatStyle: opts.combatStyle ?? 'slash',
      life: 0,
      impactFired: true,
    };
    this.active.push(inst);
    if (this.active.length > 28) {
      this.active.splice(0, this.active.length - 28);
    }
    return inst;
  }

  public spawnHitSpark(x: number, y: number, isAlly = true, isCrit = false): ActiveAbilityVfx {
    const spec = makeSpec(
      'slash_flurry',
      'vfx_hit_spark',
      1,
      [1.0, 0.84, 0.28],
      [1.0, 0.98, 0.84],
      0.40,
    );
    const inst: ActiveAbilityVfx = {
      id: this.nextId++,
      spec,
      fromX: Math.round(x),
      fromY: Math.round(y),
      toX: Math.round(x),
      toY: Math.round(y),
      isAlly,
      isCrit,
      life: 0,
      impactFired: true,
    };
    this.active.push(inst);
    if (this.active.length > 28) {
      this.active.splice(0, this.active.length - 28);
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
   * Renders Stage 1 (Staff-Tip Cast Burst + Vivid Caster-to-Target Energy Beam / Arc Trail, 0–35%)
   * and Stage 4 (Aftermath ground scorch/rune/vine residue, 75–100%).
   * Must be called while an atlas containing `white_px` is bound.
   */
  public renderStageChargeAndAftermath(
    batcher: WebGL2SpriteBatcher,
    shakeX: number,
    shakeY: number,
  ): void {
    for (const fx of this.active) {
      if (
        fx.spec.flipbook === 'vfx_hit_spark' ||
        AUTO_ATTACK_FLIPBOOKS.has(fx.spec.flipbook) ||
        fx.isSecondary
      ) {
        continue;
      }
      const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
      const [pr, pg, pb] = fx.spec.primary;
      const [sr, sg, sb] = fx.spec.secondary;
      const beamPal = getTravelBeamPalette(fx.combatStyle, fx.spec);
      const [or, og, ob] = beamPal.outer;
      const [cr, cg, cb] = beamPal.core;

      const castX = Math.round(fx.fromX + (fx.isAlly ? 14 : -14) + shakeX);
      const castY = Math.round(fx.fromY - 34 + shakeY);

      // Stage 1: Staff-tip Cast Burst (0–32%) — bold luminous burst on caster weapon/staff
      if (p <= 0.32) {
        const u = Math.sin((p / 0.32) * Math.PI);
        const arm = Math.max(4, Math.round(11 * u));
        // Dark contrast halo behind burst so it pops on bright & dark floors
        batcher.drawRect(castX - 4, castY - 4, 8, 8, or * 0.14, og * 0.14, ob * 0.14, 0.72 * u, false);
        batcher.drawRect(castX - arm, castY - 2, arm * 2 + 1, 4, or, og, ob, 0.95 * u, true);
        batcher.drawRect(castX - 2, castY - arm, 4, arm * 2 + 1, or, og, ob, 0.95 * u, true);
        batcher.drawRect(castX - Math.round(arm * 0.65), castY - 1, Math.round(arm * 1.3) + 1, 2, cr, cg, cb, u, true);
        batcher.drawRect(castX - 1, castY - Math.round(arm * 0.65), 2, Math.round(arm * 1.3) + 1, cr, cg, cb, u, true);
        batcher.drawRect(castX - 3, castY - 3, 6, 6, 1.0, 1.0, 1.0, u, true);
      }

      // Stage 1 -> Active: Vivid Caster-to-Target Travel Beam / Energy Bolt (0–35%)
      const dist = Math.hypot(fx.toX - fx.fromX, fx.toY - fx.fromY);
      if (p <= 0.35 && !fx.spec.selfTarget && fx.spec.flipbook !== 'vfx_dragon_beam' && dist >= 20) {
        const targetX = Math.round(fx.toX + shakeX);
        const targetY = Math.round(fx.toY - 22 + shakeY);
        const headU = Math.min(1, p / 0.28);
        const tailU = Math.max(0, headU - 0.68);
        const fade = p <= 0.27 ? 1.0 : Math.max(0, (0.35 - p) / 0.08);
        const isNature = fx.combatStyle === 'magic_nature' || fx.spec.flipbook === 'vfx_vine_eruption';
        const segments = 16;

        for (let i = 0; i <= segments; i++) {
          const frac = i / segments;
          const s = tailU + (headU - tailU) * frac;
          const arcLift =
            Math.sin(s * Math.PI) * (isNature ? 13 : 9) +
            (isNature ? Math.sin(s * 14 + p * 26) * 2.5 : 0);
          const bx = Math.round(castX + (targetX - castX) * s);
          const by = Math.round(castY + (targetY - castY) * s - arcLift);
          const thickness = frac > 0.72 ? 6 : frac > 0.35 ? 5 : 4;
          const halfT = Math.floor(thickness / 2);

          // Dark rim backing for unmistakable contrast across corridor
          batcher.drawRect(
            bx - halfT - 1,
            by - halfT - 1,
            thickness + 2,
            thickness + 2,
            or * 0.14,
            og * 0.14,
            ob * 0.14,
            0.70 * fade * (0.4 + 0.6 * frac),
            false,
          );
          // Vivid colored outer energy trail
          batcher.drawRect(
            bx - halfT,
            by - halfT,
            thickness,
            thickness,
            or,
            og,
            ob,
            0.94 * fade * (0.45 + 0.55 * frac),
            true,
          );
          // Glowing white hot core
          batcher.drawRect(
            bx - 1,
            by - 1,
            2,
            2,
            cr,
            cg,
            cb,
            0.98 * fade * (0.55 + 0.45 * frac),
            true,
          );
        }

        // Bright leading bolt head at headU
        const hArc =
          Math.sin(headU * Math.PI) * (isNature ? 13 : 9) +
          (isNature ? Math.sin(headU * 14 + p * 26) * 2.5 : 0);
        const hx = Math.round(castX + (targetX - castX) * headU);
        const hy = Math.round(castY + (targetY - castY) * headU - hArc);
        batcher.drawRect(hx - 5, hy - 4, 10, 8, or, og, ob, 0.95 * fade, true);
        batcher.drawRect(hx - 3, hy - 2, 6, 4, 1.0, 1.0, 1.0, fade, true);
      }

      // Stage 4: Aftermath (75–100%) — crisp ground scorch / rune / vine residue
      if (p >= 0.74) {
        const fade = Math.max(0, (1 - p) / 0.26);
        const gx = Math.round(fx.toX + shakeX);
        const gy = Math.round(fx.toY + 1 + shakeY);
        const w = Math.round(36 * (0.6 + 0.4 * fade));
        batcher.drawRect(gx - Math.floor(w / 2), gy - 2, w, 4, pr * 0.45, pg * 0.45, pb * 0.45, 0.55 * fade, false);
        batcher.drawRect(gx - Math.floor(w / 3), gy - 1, Math.floor((w * 2) / 3), 2, sr, sg, sb, 0.65 * fade, true);
      }
    }
  }

  /**
   * Renders Stage 2 (Active Flipbook, 12–94%; 0–100% for vfx_hit_spark) from `vfx-flipbooks` atlas
   * at bold GL_NEAREST scale (1.5x Tier 2, 1.8x–2.0x Tier 3 / heavy rift) using Dual-Pass Rendering:
   *   - Pass 1 (Alpha blend): dark-outlined flipbook sprite (full readability on any background)
   *   - Pass 2 (Additive blend): luminous core echo for punch
   * Must be called while the `vfx-flipbooks` atlas is bound on `batcher`.
   */
  public renderFlipbooks(
    batcher: WebGL2SpriteBatcher,
    vfxAtlas: LoadedAtlas,
    shakeX: number,
    shakeY: number,
    bannerMode = false,
  ): void {
    const frames = vfxAtlas.manifest.frames;
    for (const fx of this.active) {
      const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
      const isSpark = fx.spec.flipbook === 'vfx_hit_spark';
      const isAuto = AUTO_ATTACK_FLIPBOOKS.has(fx.spec.flipbook);
      const isCompact = isSpark || isAuto;

      // Stage 2 window: 12%-95% for full abilities, 0%-100% for hit sparks & auto-attacks
      const startP = isCompact || fx.isSecondary ? 0.0 : 0.12;
      const endP = isCompact ? 1.0 : 0.95;
      if (p < startP || p > endP) continue;

      const localP = (p - startP) / (endP - startP);
      // Extended peak impact hold curve: linger slightly longer on bold mid/peak frames before tail erosion
      const curvedP =
        localP < 0.65
          ? Math.pow(localP / 0.65, 0.85) * 0.62
          : 0.62 + ((localP - 0.65) / 0.35) * 0.38;
      const frameIdx = Math.min(
        fx.spec.frameCount - 1,
        Math.max(0, Math.floor(curvedP * fx.spec.frameCount)),
      );
      const frameName = `${fx.spec.flipbook}_${frameIdx}`;
      if (!frames[frameName]) continue;

      const isBeam = fx.spec.flipbook === 'vfx_dragon_beam';
      const drawX = Math.round((isBeam ? fx.fromX + (fx.toX >= fx.fromX ? 12 : -12) : fx.toX) + shakeX);
      const drawY = Math.round((isBeam ? fx.fromY - 24 : fx.toY) + shakeY);
      const flipX =
        fx.toX < fx.fromX &&
        (isBeam ||
          isAuto ||
          MELEE_ABILITY_FLIPBOOKS.has(fx.spec.flipbook) ||
          RANGED_ABILITY_FLIPBOOKS.has(fx.spec.flipbook) ||
          DIRECTIONAL_MAGIC_ABILITY_FLIPBOOKS.has(fx.spec.flipbook) ||
          fx.spec.flipbook === 'vfx_ab_dragonbreath' ||
          fx.spec.flipbook === 'vfx_crescent_slash' ||
          fx.spec.flipbook === 'vfx_arrow_barrage');
      const scale = getFlipbookRenderScale(
        fx.spec.flipbook,
        fx.spec.tier,
        Boolean(fx.isCrit),
        bannerMode,
      );

      // Pass 1: Alpha-blended dark-outlined flipbook sprite (crisp GL_NEAREST silhouette on all backgrounds)
      batcher.drawSprite({
        frame: frameName,
        x: drawX,
        y: drawY,
        scaleX: scale,
        scaleY: scale,
        flipX,
        r: 1.0,
        g: 1.0,
        b: 1.0,
        a: 1.0,
        additive: false,
      });

      // Pass 2: Additive luminous core echo for ARPG punch
      const [pr, pg, pb] = fx.spec.primary;
      batcher.drawSprite({
        frame: frameName,
        x: drawX,
        y: drawY,
        scaleX: scale,
        scaleY: scale,
        flipX,
        r: 0.68 + pr * 0.32,
        g: 0.68 + pg * 0.32,
        b: 0.68 + pb * 0.32,
        a: isCompact ? 0.48 : fx.isCrit ? 0.45 : 0.38,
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
