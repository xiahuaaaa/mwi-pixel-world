/**
 * Layer 4a: Event-Driven Multi-Actor Party Combat Scene (Phase 3, v0.6.0).
 *
 * Features on 480x270 integer-scaled grid (4x -> 1920x1080, zero Mixels):
 * - 17 themed MWI combat biomes (12 normal zones + 5 dungeons) via combat-biomes.ts
 * - 1v1 to 5v5 staggered 3/4 RPG party vs enemy formation with Y-sorting
 * - 105-monster pixel art sprites rendered from secondary `monsters` WebP atlas
 * - Downed/desaturated dead-state rendering for 0 HP actors
 * - Per-actor crisp pixel HP / MP / Cast mini-bars
 * - All 5 combat styles / 9 weapon classes auto-attack animations
 * - 8 parameterized ability VFX archetypes (including 缠绕/Entangle emerald vines!)
 * - Crisp hitstop, integer-snapped screen shake, sparks, and zero-Mixel damage glyphs
 */

import type { AtlasManifest, LoadedAtlas } from '../assets/atlas-cache.ts';
import { normalizeMonsterSlug } from '../assets/monster-pixel-atlas.ts';
import {
  classifyCombatStyle,
  type CombatActionEvent,
  type CombatActor,
  type CombatEvent,
  type CombatStyle,
  type MirrorState,
  type WeaponTier,
} from '../core/state-mirror.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type WebGL2SpriteBatcher,
} from '../render/webgl2-batcher.ts';
import { AbilityVfxEngine, HEAVY_CRIT_DAMAGE_THRESHOLD } from './ability-vfx.ts';
import {
  getCombatBiome,
  type BackdropArchetype,
  type CombatBiomeConfig,
} from './combat-biomes.ts';
import type { SceneInstance, SceneRenderOptions, SecondaryAtlasBinding } from './scene-registry.ts';
import { renderPaperDollHero } from './paper-doll.ts';

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  frame: 'spark_gold' | 'spark_cyan' | 'spark_crimson';
}

/** Bright yellow `#facc15` for crisp pixel `CRIT` badge glyphs (with 1px dark outline baked in glyph atlas). */
export const CRIT_BADGE_COLOR: readonly [number, number, number] = Object.freeze([0.98, 0.80, 0.08]);
/** Warm-white damage digits paired with yellow `CRIT` badge. */
export const CRIT_DIGITS_COLOR: readonly [number, number, number] = Object.freeze([1.0, 0.98, 0.92]);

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
  isCrit?: boolean;
  badgeColor?: readonly [number, number, number];
}

export interface AutoProjectile {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
  kind: 'arrow' | 'bolt';
}

export interface FormationSlot {
  readonly x: number;
  readonly y: number;
}

export interface UiExclusionBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export function getHeroSpritePrefixForStyle(
  style: CombatStyle,
): 'hero_magic' | 'hero_ranged' | 'hero_smash' | 'hero_stab' | 'player_body' {
  switch (style) {
    case 'magic_fire':
    case 'magic_water':
    case 'magic_nature':
      return 'hero_magic';
    case 'ranged':
      return 'hero_ranged';
    case 'smash':
      return 'hero_smash';
    case 'stab':
      return 'hero_stab';
    case 'slash':
    default:
      return 'player_body';
  }
}

export const MONSTER_FRAME_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  evergreen_dragon: 'green_dragon',
  emerald_dragon: 'green_dragon',
  verdant_dragon: 'green_dragon',
  obsidian_dragon: 'black_dragon',
  shadow_dragon: 'black_dragon',
  infernal_dragon: 'red_dragon',
  crimson_dragon: 'red_dragon',
  flame_dragon: 'red_dragon',
  sapphire_dragon: 'blue_dragon',
  ice_dragon: 'blue_dragon',
  crystal_dragon: 'blue_dragon',
  frost_dragon: 'frostfire_dragon',
  ancient_star_dragon: 'ancient_dragon',
  elder_star_dragon: 'elder_dragon',
});

export function resolveMonsterFrame(
  slug: string | null | undefined,
  frames?: Readonly<Record<string, unknown>> | null,
  fallbackSlug?: string | null,
): string | null {
  if (!slug) {
    if (fallbackSlug && (!frames || frames[fallbackSlug])) return fallbackSlug;
    return null;
  }
  const tail = slug.includes('/') ? slug.split('/').filter(Boolean).pop() ?? slug : slug;
  const normalized = tail
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!normalized) {
    if (fallbackSlug && (!frames || frames[fallbackSlug])) return fallbackSlug;
    return null;
  }

  const aliased = MONSTER_FRAME_ALIASES[normalized];
  if (!frames) {
    return aliased ?? normalized;
  }
  if (frames[normalized]) return normalized;
  if (aliased && frames[aliased]) return aliased;
  if (normalized.endsWith('_dragon') && frames.ancient_dragon) return 'ancient_dragon';
  if (fallbackSlug && frames[fallbackSlug]) return fallbackSlug;
  return null;
}

export function getBackdropFrameForArchetype(archetype: BackdropArchetype): string {
  switch (archetype) {
    case 'cavern':
      return 'backdrop_cavern';
    case 'outdoor':
      return 'backdrop_outdoor';
    case 'volcanic_abyss':
      return 'backdrop_volcanic';
    case 'astral_arena':
    default:
      return 'backdrop_void';
  }
}

export function buildActorUiExclusionBoxes(
  allySlots: readonly FormationSlot[],
  enemySlots: readonly FormationSlot[],
): UiExclusionBox[] {
  const boxes: UiExclusionBox[] = [];
  for (const slot of [...allySlots, ...enemySlots]) {
    // Covers actor nameplate, cast badge, and HP/MP/cast pixel bars above the sprite
    boxes.push({
      x0: slot.x - 46,
      y0: slot.y - 76,
      x1: slot.x + 46,
      y1: slot.y - 34,
    });
  }
  return boxes;
}

export function resolveFloatingTextPosition(opts: {
  readonly text: string;
  readonly scale: number;
  readonly preferX: number;
  readonly preferY: number;
  readonly exclusionBoxes: readonly UiExclusionBox[];
  readonly existing: readonly Pick<FloatingDamageNumber, 'text' | 'x' | 'y' | 'scale'>[];
}): { readonly x: number; readonly y: number } {
  const halfW = Math.ceil((opts.text.length * 6 * opts.scale) / 2) + 3;
  const height = 9 * opts.scale + 4;

  const overlapsAny = (cx: number, cy: number): boolean => {
    const x0 = cx - halfW;
    const x1 = cx + halfW;
    const y0 = cy - 2;
    const y1 = cy + height;

    for (const box of opts.exclusionBoxes) {
      if (x0 < box.x1 && x1 > box.x0 && y0 < box.y1 && y1 > box.y0) {
        return true;
      }
    }
    for (const other of opts.existing) {
      const oHalfW = Math.ceil((other.text.length * 6 * other.scale) / 2) + 3;
      const oH = 9 * other.scale + 4;
      if (
        x0 < other.x + oHalfW &&
        x1 > other.x - oHalfW &&
        y0 < other.y + oH &&
        y1 > other.y - 2
      ) {
        return true;
      }
    }
    return false;
  };

  // Candidate positions: dedicated center impact corridor & mid-lower Banner-safe lane first
  const corridorX = 238;
  const candidateXs = [
    corridorX,
    corridorX - 10,
    corridorX + 10,
    Math.max(54, Math.min(426, Math.round(opts.preferX))),
  ];
  const clampedPreferY = Math.max(124, Math.min(192, Math.round(opts.preferY)));
  const candidateYs = [
    clampedPreferY,
    154,
    168,
    140,
    180,
    128,
    190,
    118,
  ];

  for (const cy of candidateYs) {
    for (const cx of candidateXs) {
      if (!overlapsAny(cx, cy)) {
        return { x: cx, y: cy };
      }
    }
  }

  // Fallback: stack cleanly in the center corridor within the Banner-visible safe band
  return {
    x: corridorX,
    y: Math.min(190, 126 + (opts.existing.length % 5) * 15),
  };
}

export type AnimatedMonsterState = 'downed' | 'hurt' | 'attack' | 'windup' | 'idle';

export interface AnimatedMonsterFrameParams {
  readonly alive: boolean;
  readonly elapsed: number;
  readonly actorIdx?: number;
  readonly attackTimer?: number;
  readonly attackDuration?: number;
  readonly hurtTimer?: number;
  readonly recoilTimer?: number;
  readonly castProgress?: number;
}

export interface ResolvedAnimatedMonsterFrame {
  readonly state: AnimatedMonsterState;
  readonly frame: string;
  readonly chargeGlow: number;
}

const ANIMATED_MONSTER_ATTACK_DURATION = 0.44;
const FLOATING_ANIMATED_MONSTERS: ReadonlySet<string> = new Set(['soul_hunter', 'siren']);

export function resolveAnimatedMonsterFrame(
  slug: string | null | undefined,
  animManifest: Pick<AtlasManifest, 'animations' | 'frames'> | null | undefined,
  params: AnimatedMonsterFrameParams,
): ResolvedAnimatedMonsterFrame | null {
  const canonical = normalizeMonsterSlug(slug);
  if (!canonical || !animManifest?.animations) return null;
  const spec = animManifest.animations[canonical];
  if (!spec || !Array.isArray(spec.idle) || spec.idle.length === 0) return null;

  const pickFrame = (candidate: string | undefined): string =>
    candidate && (!animManifest.frames || animManifest.frames[candidate]) ? candidate : spec.idle[0];

  if (!params.alive) {
    return { state: 'downed', frame: pickFrame(spec.idle[0]), chargeGlow: 0 };
  }

  const atkTimer = params.attackTimer ?? 0;
  if (atkTimer > 0) {
    const dur =
      params.attackDuration && params.attackDuration > 0
        ? params.attackDuration
        : ANIMATED_MONSTER_ATTACK_DURATION;
    const progress = Math.min(0.9999, Math.max(0, 1 - atkTimer / dur));
    const atkFrames = spec.attack?.length ? spec.attack : spec.idle;
    const idx = Math.min(atkFrames.length - 1, Math.floor(progress * atkFrames.length));
    return { state: 'attack', frame: pickFrame(atkFrames[idx]), chargeGlow: 0 };
  }

  const castProgress = params.castProgress ?? 0;
  if (castProgress >= 0.65 && castProgress < 1.0) {
    const atkFrames = spec.attack?.length ? spec.attack : spec.idle;
    const idx = castProgress < 0.85 ? 0 : Math.min(1, atkFrames.length - 1);
    const chargeGlow = Math.min(1, Math.max(0.15, (castProgress - 0.65) / 0.35));
    return { state: 'windup', frame: pickFrame(atkFrames[idx]), chargeGlow };
  }

  if ((params.hurtTimer ?? 0) > 0 || (params.recoilTimer ?? 0) > 0) {
    return { state: 'hurt', frame: pickFrame(spec.idle[0]), chargeGlow: 0 };
  }

  const fps = spec.idleFps > 0 ? spec.idleFps : 5.5;
  const phase = (params.actorIdx ?? 0) * 0.37;
  const frameIdx = Math.floor(Math.max(0, params.elapsed + phase) * fps) % spec.idle.length;
  return { state: 'idle', frame: pickFrame(spec.idle[frameIdx]), chargeGlow: 0 };
}

export interface YSortableEntity {
  readonly id: string;
  readonly footY: number;
  readonly atlasKind: 'arena' | 'monsters' | 'monsters-animated' | 'monsters-animated-2';
  readonly draw: (batcher: WebGL2SpriteBatcher, shakeX: number, shakeY: number) => void;
}

interface ActorAnimState {
  attackTimer: number;
  hurtTimer: number;
  hitFlashTimer: number;
  recoilTimer: number;
  style: CombatStyle;
  lastCastSeq: number;
  vfxCooldown: number;
}

export const ALL_COMBAT_STYLES: readonly CombatStyle[] = Object.freeze([
  'stab',
  'slash',
  'smash',
  'ranged',
  'magic_fire',
  'magic_water',
  'magic_nature',
]);

const ALLY_FORMATIONS: readonly (readonly FormationSlot[])[] = [
  [{ x: 152, y: 192 }],
  [
    { x: 158, y: 168 },
    { x: 132, y: 206 },
  ],
  [
    { x: 162, y: 158 },
    { x: 118, y: 186 },
    { x: 156, y: 216 },
  ],
  [
    { x: 166, y: 150 },
    { x: 116, y: 172 },
    { x: 162, y: 196 },
    { x: 114, y: 218 },
  ],
  [
    { x: 168, y: 146 },
    { x: 116, y: 164 },
    { x: 164, y: 184 },
    { x: 114, y: 204 },
    { x: 160, y: 222 },
  ],
];

const ENEMY_FORMATIONS: readonly (readonly FormationSlot[])[] = [
  [{ x: 326, y: 188 }],
  [
    { x: 322, y: 166 },
    { x: 350, y: 206 },
  ],
  [
    { x: 316, y: 152 },
    { x: 368, y: 186 },
    { x: 320, y: 222 },
  ],
  [
    { x: 314, y: 150 },
    { x: 364, y: 172 },
    { x: 318, y: 196 },
    { x: 366, y: 218 },
  ],
  [
    { x: 312, y: 146 },
    { x: 364, y: 164 },
    { x: 318, y: 184 },
    { x: 366, y: 204 },
    { x: 322, y: 222 },
  ],
];

const ALLY_CAPE_TINTS: readonly (readonly [number, number, number])[] = [
  [1.0, 0.96, 0.92],
  [0.64, 0.96, 1.0],
  [0.66, 1.0, 0.72],
  [1.0, 0.76, 0.92],
  [1.0, 0.88, 0.56],
];

export const COMBAT_UNIT_BAR_WIDTH = 36;

export interface CombatUnitBarLayout {
  readonly x: number;
  readonly barY: number;
  readonly hpY: number;
  readonly mpY: number;
  readonly castY: number;
  readonly width: number;
}

export function computeCombatUnitBarLayout(
  slot: FormationSlot,
  shakeX = 0,
  shakeY = 0,
): CombatUnitBarLayout {
  const width = COMBAT_UNIT_BAR_WIDTH;
  const x = Math.round(slot.x - width / 2) + shakeX;
  const barY = Math.min(LOGICAL_HEIGHT - 10, Math.round(slot.y + 4) + shakeY);
  return {
    x,
    barY,
    hpY: barY,
    mpY: barY + 5,
    castY: barY + 8,
    width,
  };
}

export function computeFormationSlots(
  count: number,
  side: 'ally' | 'enemy',
): readonly FormationSlot[] {
  const clamped = Math.max(1, Math.min(5, Math.floor(count)));
  return side === 'ally' ? ALLY_FORMATIONS[clamped - 1] : ENEMY_FORMATIONS[clamped - 1];
}

/**
 * Returns true for melee / front-line combat styles (`slash`, `smash`, `stab`),
 * false for ranged / caster styles (`ranged`, `magic_fire`, `magic_water`, `magic_nature`).
 */
export function isMeleeCombatStyle(style: CombatStyle): boolean {
  return style === 'slash' || style === 'smash' || style === 'stab';
}

/**
 * Stably orders allies with melee/front-line styles first and ranged/caster styles second.
 */
export function orderAlliesByRole<T extends { readonly combatStyle: CombatStyle }>(
  allies: readonly T[],
): T[] {
  const melee: T[] = [];
  const ranged: T[] = [];
  for (const ally of allies) {
    if (isMeleeCombatStyle(ally.combatStyle)) {
      melee.push(ally);
    } else {
      ranged.push(ally);
    }
  }
  return [...melee, ...ranged];
}

/**
 * Assigns formation slots to allies by combat role:
 * - Melee (`slash`, `smash`, `stab`) receive front-row slots (higher `x`, closer to enemies).
 * - Ranged / casters (`ranged`, `magic_*`) receive back-row slots (lower `x`, further from enemies).
 * - Preserves stable top-to-bottom (`y` ascending) order within each role group so allies never shuffle mid-fight.
 * Returns an array parallel to `allies` (`result[i]` is the slot for `allies[i]`).
 */
export function assignAllyFormationSlots<T extends { readonly combatStyle: CombatStyle }>(
  allies: readonly T[],
  formationSlots: readonly FormationSlot[],
): FormationSlot[] {
  if (allies.length === 0 || formationSlots.length === 0) return [];
  const usableSlots: FormationSlot[] = allies.map(
    (_, i) => formationSlots[Math.min(i, formationSlots.length - 1)],
  );
  const meleeIndices: number[] = [];
  const rangedIndices: number[] = [];
  for (let i = 0; i < allies.length; i++) {
    if (isMeleeCombatStyle(allies[i].combatStyle)) {
      meleeIndices.push(i);
    } else {
      rangedIndices.push(i);
    }
  }
  const byFrontness = usableSlots
    .map((slot, idx) => ({ slot, idx }))
    .sort((a, b) => b.slot.x - a.slot.x || a.slot.y - b.slot.y || a.idx - b.idx);

  const frontSlots = byFrontness
    .slice(0, meleeIndices.length)
    .map((e) => e.slot)
    .sort((a, b) => a.y - b.y || b.x - a.x);
  const backSlots = byFrontness
    .slice(meleeIndices.length)
    .map((e) => e.slot)
    .sort((a, b) => a.y - b.y || b.x - a.x);

  const assigned = new Array<FormationSlot>(allies.length);
  for (let i = 0; i < meleeIndices.length; i++) {
    assigned[meleeIndices[i]] = frontSlots[i];
  }
  for (let i = 0; i < rangedIndices.length; i++) {
    assigned[rangedIndices[i]] = backSlots[i];
  }
  return assigned;
}

export type EnemyStatusEffectId = 'burn' | 'freeze' | 'poison' | 'stun' | 'bleed';

export interface EnemyStatusEffectEntry {
  readonly kind: EnemyStatusEffectId;
  remainingSec: number;
  durationSec: number;
}

export const STATUS_EFFECT_DEFAULT_TTL: Readonly<Record<EnemyStatusEffectId, number>> = Object.freeze({
  burn: 4.5,
  freeze: 4.0,
  poison: 5.5,
  stun: 2.5,
  bleed: 4.5,
});

const STATUS_EFFECT_PATTERNS: readonly (readonly [EnemyStatusEffectId, RegExp])[] = Object.freeze([
  ['burn', /fire|blaze|firestorm|fireball|flame|ignit|scorch|inferno|burn|pyro|combustion|灼烧|火焰|烈焰/],
  ['freeze', /frost|ice|blizzard|freeze|chilling|glacial|cryo|shatter|冰冻|寒冰|暴风雪|冰霜/],
  ['poison', /toxic|poison|venom|plague|blight|acid|rot|中毒|剧毒|毒液/],
  ['stun', /stun|stunning_blow|shield_bash|entangle|bash|shock|paralyz|daze|眩晕|缠绕|震慑/],
  ['bleed', /maim|bleed|puncture|rend|lacerat|hemorrhag|rupture|流血|撕裂|穿刺/],
]);

/**
 * Infers one or more enemy status effects (`burn`, `freeze`, `poison`, `stun`, `bleed`)
 * from an ability name, HRID, or debuff identifier.
 */
export function inferStatusEffectsFromAbility(
  abilityNameOrHrid: string | null | undefined,
): EnemyStatusEffectId[] {
  if (!abilityNameOrHrid) return [];
  const norm = abilityNameOrHrid.trim().toLowerCase();
  if (!norm) return [];
  const out: EnemyStatusEffectId[] = [];
  for (const [kind, re] of STATUS_EFFECT_PATTERNS) {
    if (re.test(norm)) out.push(kind);
  }
  return out;
}

/**
 * Applies or refreshes status effects on an enemy in the status tracker map.
 */
export function applyEnemyStatusEffects(
  statusMap: Map<string, EnemyStatusEffectEntry[]>,
  enemyId: string,
  effects: readonly EnemyStatusEffectId[],
  ttlOverrides?: Partial<Record<EnemyStatusEffectId, number>>,
): void {
  if (!enemyId || effects.length === 0) return;
  let list = statusMap.get(enemyId);
  if (!list) {
    list = [];
    statusMap.set(enemyId, list);
  }
  for (const kind of effects) {
    const ttl = ttlOverrides?.[kind] ?? STATUS_EFFECT_DEFAULT_TTL[kind];
    if (!(ttl > 0)) continue;
    const existing = list.find((e) => e.kind === kind);
    if (existing) {
      existing.remainingSec = Math.max(existing.remainingSec, ttl);
      existing.durationSec = Math.max(existing.durationSec, ttl);
    } else {
      list.push({ kind, remainingSec: ttl, durationSec: ttl });
    }
  }
}

/**
 * Advances TTL timers for all tracked enemy status effects and prunes expired entries.
 */
export function tickEnemyStatusEffects(
  statusMap: Map<string, EnemyStatusEffectEntry[]>,
  dtSec: number,
): void {
  if (dtSec <= 0 || statusMap.size === 0) return;
  for (const [enemyId, list] of statusMap.entries()) {
    for (let i = list.length - 1; i >= 0; i--) {
      list[i].remainingSec -= dtSec;
      if (list[i].remainingSec <= 0) {
        list.splice(i, 1);
      }
    }
    if (list.length === 0) {
      statusMap.delete(enemyId);
    }
  }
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

function getStyleProjectileColor(style: CombatStyle): [number, number, number] {
  switch (style) {
    case 'magic_fire':
      return [1.0, 0.48, 0.18];
    case 'magic_water':
      return [0.28, 0.82, 1.0];
    case 'magic_nature':
      return [0.28, 0.96, 0.48];
    case 'ranged':
    default:
      return [0.96, 0.88, 0.62];
  }
}

function isAutoAttackName(name: string | null): boolean {
  if (!name) return true;
  return /^(?:auto[_ ]?attack|自动攻击|普通攻击)$/i.test(name.trim());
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
  private bossHitFlashTimer = 0;
  private bossRecoilTimer = 0;
  private playerHurtTimer = 0;
  private playerHitFlashTimer = 0;
  private playerRecoilTimer = 0;

  private lastProcessedEventId = 0;
  private lastProcessedActionEventId = 0;
  private lastSwingSeq = 0;
  private lastBossSwingSeq = 0;

  private readonly sparks: SparkParticle[] = [];
  private readonly floatingNumbers: FloatingDamageNumber[] = [];
  private readonly projectiles: AutoProjectile[] = [];
  private readonly actorAnims = new Map<string, ActorAnimState>();
  private readonly enemyStatuses = new Map<string, EnemyStatusEffectEntry[]>();
  private readonly lastEnemyHp = new Map<string, number>();
  private readonly abilityVfx = new AbilityVfxEngine();
  private lastExclusionBoxes: UiExclusionBox[] = [];
  private lastPlayerStyle: CombatStyle = 'slash';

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
    this.bossHitFlashTimer = 0;
    this.bossRecoilTimer = 0;
    this.playerHurtTimer = 0;
    this.playerHitFlashTimer = 0;
    this.playerRecoilTimer = 0;
    this.sparks.length = 0;
    this.floatingNumbers.length = 0;
    this.projectiles.length = 0;
    this.actorAnims.clear();
    this.enemyStatuses.clear();
    this.lastEnemyHp.clear();
    this.abilityVfx.clear();
  }

  public enter(state: MirrorState): void {
    this.reset();
    this.lastSwingSeq = state.combat.swingSeq;
    this.lastBossSwingSeq = state.combat.bossSwingSeq;
    const events = state.combat.events;
    this.lastProcessedEventId = events.length > 0 ? events[events.length - 1].id : 0;
    const aEvents = state.combat.actionEvents;
    this.lastProcessedActionEventId = aEvents.length > 0 ? aEvents[aEvents.length - 1].id : 0;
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

  public getAbilityVfxCount(): number {
    return this.abilityVfx.getActiveCount();
  }

  public getAbilityVfxEngine(): AbilityVfxEngine {
    return this.abilityVfx;
  }

  public getEnemyStatusEffects(enemyId: string): readonly EnemyStatusEffectEntry[] {
    return this.enemyStatuses.get(enemyId) ?? [];
  }

  private hasEnemyStatus(enemyId: string, kind: EnemyStatusEffectId): boolean {
    const list = this.enemyStatuses.get(enemyId);
    if (!list) return false;
    for (let i = 0; i < list.length; i++) {
      if (list[i].kind === kind) return true;
    }
    return false;
  }

  private getOrCreateAnim(actor: CombatActor): ActorAnimState {
    let anim = this.actorAnims.get(actor.id);
    if (!anim) {
      anim = {
        attackTimer: 0,
        hurtTimer: 0,
        hitFlashTimer: 0,
        recoilTimer: 0,
        style: actor.combatStyle,
        lastCastSeq: actor.castSeq,
        vfxCooldown: 0,
      };
      this.actorAnims.set(actor.id, anim);
    }
    return anim;
  }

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

    const allies = combat.allies;
    const enemies = combat.enemies;
    this.lastPlayerStyle =
      allies[0]?.combatStyle ?? classifyCombatStyle(combat.equipment.weaponHrid);
    const rawAllySlots = computeFormationSlots(Math.max(1, allies.length), 'ally');
    const allySlots =
      allies.length > 0 ? assignAllyFormationSlots(allies, rawAllySlots) : rawAllySlots;
    const enemySlots = computeFormationSlots(Math.max(1, enemies.length), 'enemy');
    this.lastExclusionBoxes =
      allies.length > 0 || enemies.length > 0
        ? buildActorUiExclusionBoxes(
            allies.length > 0 ? allySlots : [],
            enemies.length > 0 ? enemySlots : [],
          )
        : [];

    // Sync enemy status lifecycles: clear dead enemies, wave resets, or respawned enemies; ingest Fiber debuff hints
    const currentEnemyIds = new Set<string>();
    for (const enemy of enemies) {
      currentEnemyIds.add(enemy.id);
      const prevHp = this.lastEnemyHp.get(enemy.id);
      if (!enemy.alive) {
        this.enemyStatuses.delete(enemy.id);
      } else {
        if (prevHp !== undefined && prevHp <= 0 && enemy.hp > 0) {
          this.enemyStatuses.delete(enemy.id);
        }
        if (enemy.debuffs && enemy.debuffs.length > 0) {
          for (const debuff of enemy.debuffs) {
            const inferred = inferStatusEffectsFromAbility(debuff);
            if (inferred.length > 0) {
              applyEnemyStatusEffects(this.enemyStatuses, enemy.id, inferred);
            }
          }
        }
      }
      this.lastEnemyHp.set(enemy.id, enemy.hp);
    }
    for (const trackedId of this.enemyStatuses.keys()) {
      if (!currentEnemyIds.has(trackedId)) {
        this.enemyStatuses.delete(trackedId);
      }
    }
    for (const trackedId of this.lastEnemyHp.keys()) {
      if (!currentEnemyIds.has(trackedId)) {
        this.lastEnemyHp.delete(trackedId);
      }
    }

    for (const ev of combat.events) {
      if (ev.id <= this.lastProcessedEventId) continue;
      this.lastProcessedEventId = ev.id;
      this.applyCombatEvent(ev);
    }

    const slotById = new Map<string, FormationSlot>();
    allies.forEach((a, i) => slotById.set(a.id, allySlots[Math.min(i, allySlots.length - 1)]));
    enemies.forEach((e, i) => slotById.set(e.id, enemySlots[Math.min(i, enemySlots.length - 1)]));

    const primaryEnemy = enemies.find((e) => e.alive) ?? enemies[0];
    const primaryAlly = allies.find((a) => a.alive) ?? allies[0];

    // Process explicit multi-actor actionEvents
    for (const aev of combat.actionEvents) {
      if (aev.id <= this.lastProcessedActionEventId) continue;
      this.lastProcessedActionEventId = aev.id;
      this.applyActionEvent(aev, slotById, primaryAlly, primaryEnemy);
    }

    // Sync per-actor castSeq increments & active ability casting preview VFX
    for (const actor of [...allies, ...enemies]) {
      const anim = this.getOrCreateAnim(actor);
      anim.style = actor.combatStyle;
      if (!actor.alive) continue;

      const fromSlot = slotById.get(actor.id);
      const target = actor.isAlly ? primaryEnemy : primaryAlly;
      const toSlot = target ? slotById.get(target.id) : undefined;

      if (actor.castSeq > anim.lastCastSeq) {
        anim.lastCastSeq = actor.castSeq;
        anim.attackTimer = actor.isAlly ? 0.36 : ANIMATED_MONSTER_ATTACK_DURATION;
        if (fromSlot && toSlot) {
          this.triggerActorAttackVisual(actor, fromSlot, toSlot, target?.id);
        }
      } else if (
        actor.castingAbilityName &&
        !isAutoAttackName(actor.castingAbilityName) &&
        actor.castProgress >= 0.45 &&
        anim.vfxCooldown <= 0 &&
        fromSlot &&
        toSlot
      ) {
        // Trigger active cast ability VFX cleanly when a player is mid-cast (e.g. 缠绕)
        anim.attackTimer = 0.32;
        anim.vfxCooldown = 0.75;
        this.abilityVfx.spawn({
          abilityName: actor.castingAbilityName,
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: toSlot.x,
          toY: toSlot.y,
          isAlly: actor.isAlly,
          targetId: target?.id,
          combatStyle: actor.combatStyle,
        });
        if (actor.isAlly && target?.alive) {
          const inferred = inferStatusEffectsFromAbility(actor.castingAbilityName);
          if (inferred.length > 0) {
            applyEnemyStatusEffects(this.enemyStatuses, target.id, inferred);
          }
        }
      }
    }
  }

  private applyActionEvent(
    ev: CombatActionEvent,
    slotById: Map<string, FormationSlot>,
    primaryAlly?: CombatActor,
    primaryEnemy?: CombatActor,
  ): void {
    const fromSlot =
      slotById.get(ev.actorId) ??
      (ev.isAlly ? { x: this.playerBaseX, y: this.playerBaseY } : { x: this.bossBaseX, y: this.bossBaseY });
    const targetId = ev.targetId ?? (ev.isAlly ? primaryEnemy?.id : primaryAlly?.id) ?? '';
    const toSlot =
      slotById.get(targetId) ??
      (ev.isAlly ? { x: this.bossBaseX, y: this.bossBaseY } : { x: this.playerBaseX, y: this.playerBaseY });

    const anim = this.actorAnims.get(ev.actorId);
    const kind = ev.kind;
    if (kind === 'heal') {
      if (ev.abilityName && !isAutoAttackName(ev.abilityName)) {
        this.abilityVfx.spawn({
          abilityName: ev.abilityName,
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: fromSlot.x,
          toY: fromSlot.y,
          isAlly: ev.isAlly,
        });
      }
      if (ev.amount > 0) {
        this.pushFloatingDamage({
          text: `+${Math.round(ev.amount)}`,
          preferX: fromSlot.x,
          preferY: Math.max(134, Math.min(184, fromSlot.y - 34)),
          r: 0.34,
          g: 0.98,
          b: 0.56,
          scale: 1,
          maxLife: 0.95,
        });
      }
      return;
    }

    if (kind !== 'damage' && kind !== 'crit') {
      if (anim) {
        anim.attackTimer = ev.isAlly ? 0.38 : ANIMATED_MONSTER_ATTACK_DURATION;
        anim.style = ev.combatStyle;
      }
      if (!isAutoAttackName(ev.abilityName)) {
        this.abilityVfx.spawn({
          abilityName: ev.abilityName,
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: toSlot.x,
          toY: toSlot.y,
          isAlly: ev.isAlly,
          targetId,
          isCrit: ev.isCrit,
          amount: ev.amount,
          combatStyle: ev.combatStyle,
        });
        if (ev.isAlly && targetId && (!primaryEnemy || targetId !== primaryEnemy.id || primaryEnemy.alive)) {
          const inferred = inferStatusEffectsFromAbility(ev.abilityName);
          if (inferred.length > 0) {
            applyEnemyStatusEffects(this.enemyStatuses, targetId, inferred);
          }
        }
      } else {
        this.spawnStyleAutoVisual(
          ev.combatStyle,
          fromSlot,
          toSlot,
          ev.isAlly,
          targetId,
          Boolean(ev.isCrit),
        );
      }
    }

    if (kind === 'damage' || kind === 'crit' || kind === undefined) {
      const targetAnim = targetId ? this.actorAnims.get(targetId) : undefined;
      if (targetAnim) {
        targetAnim.hurtTimer = 0.24;
        targetAnim.hitFlashTimer = 0.08;
        targetAnim.recoilTimer = 0.04;
      }
      const isHeavyHit = Boolean(ev.isCrit || ev.amount >= HEAVY_CRIT_DAMAGE_THRESHOLD);
      if (isAutoAttackName(ev.abilityName)) {
        this.abilityVfx.spawnAutoAttack({
          combatStyle: ev.combatStyle,
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: toSlot.x,
          toY: toSlot.y - 22,
          isAlly: ev.isAlly,
          targetId,
          isCrit: Boolean(ev.isCrit),
        });
      } else {
        this.abilityVfx.spawnHitSpark(toSlot.x, toSlot.y - 22, ev.isAlly, isHeavyHit);
        if (ev.isAlly && targetId && (!primaryEnemy || targetId !== primaryEnemy.id || primaryEnemy.alive)) {
          const inferred = inferStatusEffectsFromAbility(ev.abilityName);
          if (inferred.length > 0) {
            applyEnemyStatusEffects(this.enemyStatuses, targetId, inferred);
          }
        }
      }
      if (isHeavyHit) {
        this.hitstopFrames = Math.max(this.hitstopFrames, 2);
        this.shakeTimer = Math.max(this.shakeTimer, 0.16);
        this.shakeIntensity = Math.max(this.shakeIntensity, 2);
        this.hitFlash = Math.max(this.hitFlash, 0.72);
        this.spawnSparks(toSlot.x, toSlot.y - 24, 10, 'spark_gold');
      } else if (kind === 'damage') {
        this.shakeTimer = Math.max(this.shakeTimer, 0.08);
        this.shakeIntensity = Math.max(this.shakeIntensity, 1);
        this.spawnSparks(toSlot.x, toSlot.y - 24, 6, ev.isAlly ? 'spark_cyan' : 'spark_crimson');
      }
    }

    if (ev.amount > 0) {
      const isCrit = Boolean(ev.isCrit);
      this.pushFloatingDamage({
        text: isCrit ? `CRIT ${Math.round(ev.amount)}!` : `-${Math.round(ev.amount)}`,
        preferX: 238,
        preferY: 152,
        r: isCrit ? CRIT_DIGITS_COLOR[0] : ev.isAlly ? 0.96 : 1.0,
        g: isCrit ? CRIT_DIGITS_COLOR[1] : ev.isAlly ? 0.98 : 0.42,
        b: isCrit ? CRIT_DIGITS_COLOR[2] : ev.isAlly ? 0.92 : 0.48,
        scale: isCrit ? 1.25 : 1,
        maxLife: isCrit ? 1.08 : 1.0,
        isCrit,
        badgeColor: isCrit ? CRIT_BADGE_COLOR : undefined,
      });
    }
  }

  private pushFloatingDamage(opts: {
    readonly text: string;
    readonly preferX: number;
    readonly preferY: number;
    readonly r: number;
    readonly g: number;
    readonly b: number;
    readonly scale: number;
    readonly maxLife: number;
    readonly isCrit?: boolean;
    readonly badgeColor?: readonly [number, number, number];
  }): void {
    const pos = resolveFloatingTextPosition({
      text: opts.text,
      scale: opts.scale,
      preferX: opts.preferX,
      preferY: opts.preferY,
      exclusionBoxes: this.lastExclusionBoxes,
      existing: this.floatingNumbers,
    });
    this.floatingNumbers.push({
      text: opts.text,
      x: pos.x,
      y: pos.y,
      vy: opts.isCrit ? -12 : -10,
      life: 0,
      maxLife: opts.maxLife,
      r: opts.r,
      g: opts.g,
      b: opts.b,
      scale: opts.scale,
      isCrit: opts.isCrit,
      badgeColor: opts.badgeColor,
    });
    if (this.floatingNumbers.length > 16) {
      this.floatingNumbers.splice(0, this.floatingNumbers.length - 16);
    }
  }

  private triggerActorAttackVisual(
    actor: CombatActor,
    from: FormationSlot,
    to: FormationSlot,
    targetId?: string,
  ): void {
    if (actor.castingAbilityName && !isAutoAttackName(actor.castingAbilityName)) {
      this.abilityVfx.spawn({
        abilityName: actor.castingAbilityName,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        isAlly: actor.isAlly,
        targetId,
        combatStyle: actor.combatStyle,
      });
    } else {
      this.spawnStyleAutoVisual(actor.combatStyle, from, to, actor.isAlly, targetId);
    }
  }

  private spawnStyleAutoVisual(
    style: CombatStyle,
    from: FormationSlot,
    to: FormationSlot,
    isAlly = true,
    targetId?: string,
    isCrit = false,
  ): void {
    this.abilityVfx.spawnAutoAttack({
      combatStyle: style,
      fromX: from.x,
      fromY: from.y,
      toX: to.x,
      toY: to.y - 22,
      isAlly,
      targetId,
      isCrit,
    });

    if (
      style === 'ranged' ||
      style === 'magic_fire' ||
      style === 'magic_water' ||
      style === 'magic_nature'
    ) {
      const [r, g, b] = getStyleProjectileColor(style);
      this.projectiles.push({
        fromX: from.x + (to.x >= from.x ? 12 : -12),
        fromY: from.y - 22,
        toX: to.x,
        toY: to.y - 20,
        life: 0,
        maxLife: style === 'ranged' ? 0.24 : 0.34,
        r,
        g,
        b,
        kind: style === 'ranged' ? 'arrow' : 'bolt',
      });
      if (this.projectiles.length > 16) {
        this.projectiles.splice(0, this.projectiles.length - 16);
      }
    } else if (style === 'smash') {
      this.shakeTimer = Math.max(this.shakeTimer, 0.14);
      this.shakeIntensity = Math.max(this.shakeIntensity, 2);
      this.spawnSparks(to.x - 8, to.y - 12, 8, 'spark_gold');
    } else if (style === 'stab') {
      this.spawnSparks(to.x - 10, to.y - 22, 6, 'spark_cyan');
    } else {
      this.spawnSparks(to.x - 10, to.y - 22, 7, 'spark_gold');
    }
  }

  private applyCombatEvent(ev: CombatEvent): void {
    const text = formatDamageGlyphString(ev);
    if (ev.source === 'player') {
      this.playerAttackTimer = 0.36;
      this.bossHurtTimer = 0.24;
      this.bossHitFlashTimer = 0.08;
      this.bossRecoilTimer = 0.04;
      const isHeavy = ev.isCrit || ev.amount >= 400;
      if (isHeavy) {
        this.hitstopFrames = 3;
        this.shakeTimer = 0.22;
        this.shakeIntensity = 3;
        this.hitFlash = 0.85;
      } else {
        this.shakeTimer = 0.1;
        this.shakeIntensity = 1;
      }
      this.abilityVfx.spawnAutoAttack({
        combatStyle: this.lastPlayerStyle,
        fromX: this.playerBaseX,
        fromY: this.playerBaseY,
        toX: this.bossBaseX - 14,
        toY: this.bossBaseY - 26,
        isAlly: true,
        isCrit: ev.isCrit,
      });

      this.spawnSparks(
        this.bossBaseX - 18,
        this.bossBaseY - 32,
        isHeavy ? 14 : 7,
        isHeavy ? 'spark_gold' : 'spark_cyan',
      );
      this.pushFloatingDamage({
        text,
        preferX: this.lastExclusionBoxes.length > 0 ? 238 : this.bossBaseX - 18,
        preferY: this.lastExclusionBoxes.length > 0 ? 148 : Math.max(136, this.bossBaseY - 42),
        r: ev.isCrit ? CRIT_DIGITS_COLOR[0] : 0.96,
        g: ev.isCrit ? CRIT_DIGITS_COLOR[1] : 0.96,
        b: ev.isCrit ? CRIT_DIGITS_COLOR[2] : 1.0,
        scale: ev.isCrit ? 1.25 : 1,
        maxLife: ev.isCrit ? 1.1 : 1.05,
        isCrit: ev.isCrit,
        badgeColor: ev.isCrit ? CRIT_BADGE_COLOR : undefined,
      });
    } else {
      this.bossRoarTimer = 0.6;
      this.playerHurtTimer = 0.24;
      this.playerHitFlashTimer = 0.08;
      this.playerRecoilTimer = 0.04;
      if (ev.isAoE) {
        this.hitstopFrames = 2;
        this.shakeTimer = 0.24;
        this.shakeIntensity = 3;
        this.abilityVfx.spawn({
          abilityName: 'void',
          fromX: this.bossBaseX,
          fromY: this.bossBaseY,
          toX: this.playerBaseX,
          toY: this.playerBaseY,
          isAlly: false,
        });
      } else {
        this.shakeTimer = 0.12;
        this.shakeIntensity = 2;
        this.abilityVfx.spawnHitSpark(this.playerBaseX + 4, this.playerBaseY - 24, false);
      }
      this.spawnSparks(
        this.playerBaseX + 6,
        this.playerBaseY - 26,
        ev.isAoE ? 12 : 6,
        'spark_crimson',
      );
      this.pushFloatingDamage({
        text,
        preferX: this.lastExclusionBoxes.length > 0 ? 228 : this.playerBaseX - 6,
        preferY: this.lastExclusionBoxes.length > 0 ? 166 : Math.max(146, this.playerBaseY - 28),
        r: 1.0,
        g: 0.38,
        b: 0.48,
        scale: 1,
        maxLife: 0.95,
      });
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

    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      return;
    }

    this.elapsed += dt;
    this.playerAttackTimer = Math.max(0, this.playerAttackTimer - dt);
    this.bossRoarTimer = Math.max(0, this.bossRoarTimer - dt);
    this.bossHurtTimer = Math.max(0, this.bossHurtTimer - dt);
    this.bossHitFlashTimer = Math.max(0, this.bossHitFlashTimer - dt);
    this.bossRecoilTimer = Math.max(0, this.bossRecoilTimer - dt);
    this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt);
    this.playerHitFlashTimer = Math.max(0, this.playerHitFlashTimer - dt);
    this.playerRecoilTimer = Math.max(0, this.playerRecoilTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);

    for (const anim of this.actorAnims.values()) {
      anim.attackTimer = Math.max(0, anim.attackTimer - dt);
      anim.hurtTimer = Math.max(0, anim.hurtTimer - dt);
      anim.hitFlashTimer = Math.max(0, anim.hitFlashTimer - dt);
      anim.recoilTimer = Math.max(0, anim.recoilTimer - dt);
      anim.vfxCooldown = Math.max(0, anim.vfxCooldown - dt);
    }

    tickEnemyStatusEffects(this.enemyStatuses, dt);

    this.abilityVfx.update(dt, (impact) => {
      if (impact.targetId) {
        const targetAnim = this.actorAnims.get(impact.targetId);
        if (targetAnim) {
          targetAnim.hitFlashTimer = 0.08;
          targetAnim.recoilTimer = 0.04;
          targetAnim.hurtTimer = Math.max(targetAnim.hurtTimer, 0.16);
        }
      }
      if (impact.tier >= 3 || impact.isCrit) {
        this.shakeTimer = Math.max(this.shakeTimer, 0.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 3);
        this.hitFlash = Math.max(this.hitFlash, 0.85);
      } else if (impact.tier === 2 && !impact.vfx.spec.selfTarget) {
        this.shakeTimer = Math.max(this.shakeTimer, 0.09);
        this.shakeIntensity = Math.max(this.shakeIntensity, 1);
      }
    });

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.spawnSparks(p.toX, p.toY, 5, 'spark_cyan');
        this.projectiles.splice(i, 1);
      }
    }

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
    secondary?: SecondaryAtlasBinding | null,
    extras?: ReadonlyMap<string, SecondaryAtlasBinding> | null,
    options?: SceneRenderOptions,
  ): void {
    const primaryAtlas = maybeState ? (atlasOrState as LoadedAtlas | null) : null;
    const state = (maybeState ?? atlasOrState) as MirrorState;
    const itemAtlas = options?.itemAtlas ?? null;
    const biome = getCombatBiome(state.combat.combatZoneId);
    const t = this.elapsed;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const mag = Math.max(1, Math.round(this.shakeIntensity * (this.shakeTimer / 0.22)));
      shakeX = Math.round(Math.sin(t * 74) * mag);
      shakeY = Math.round(Math.cos(t * 92) * mag);
    }

    // 1. Biome-Authentic Backdrop + Procedural Biome-Tinted Fallback (never pure black!)
    const isAstral = biome.backdropArchetype === 'astral_arena';
    const backdropFrame = getBackdropFrameForArchetype(biome.backdropArchetype);
    const hasBackdropFrame = Boolean(primaryAtlas?.manifest.frames[backdropFrame]);
    const parallaxX = isAstral ? Math.round(Math.sin(t * 0.25) * 2) : 0;
    if (hasBackdropFrame) {
      batcher.drawSprite({
        frame: backdropFrame,
        x: parallaxX + shakeX,
        y: shakeY,
        r: biome.skyTint[0],
        g: biome.skyTint[1],
        b: biome.skyTint[2],
      });
    } else {
      this.drawProceduralBackdropFallback(batcher, biome, shakeX, shakeY);
    }
    if (isAstral) {
      batcher.drawSprite({
        frame: 'arena_floor',
        x: this.arenaCenterX + shakeX,
        y: this.arenaCenterY + shakeY,
        r: biome.floorTint[0],
        g: biome.floorTint[1],
        b: biome.floorTint[2],
      });
    }

    // 1b. Biome-specific pixel props (crystal stalagmites, lava cracks, bog pools, etc.)
    this.drawBiomeProps(batcher, biome, t, shakeX, shakeY);
    batcher.flushAlpha();

    // 2. Additive Biome Rune Seal (Astral Archetype Only) + Fragment Shader Lighting Pass
    if (isAstral) {
      const runePulse = 0.45 + 0.2 * Math.sin(t * 2.2);
      batcher.drawSprite({
        frame: 'rune_seal',
        x: this.arenaCenterX + shakeX,
        y: this.arenaCenterY - 2 + shakeY,
        r: biome.runeColor[0],
        g: biome.runeColor[1],
        b: biome.runeColor[2],
        a: runePulse,
        additive: true,
      });
      batcher.flushAdditive();
    }

    const allies = state.combat.allies;
    const enemies = state.combat.enemies;
    const useMultiActor = allies.length > 0 && enemies.length > 0;
    const rawAllySlots = computeFormationSlots(Math.max(1, allies.length), 'ally');
    const allySlots =
      allies.length > 0 ? assignAllyFormationSlots(allies, rawAllySlots) : rawAllySlots;
    const enemySlots = computeFormationSlots(Math.max(1, enemies.length), 'enemy');
    const bannerMode = Boolean(options?.bannerMode);

    const aoe = state.combat.aoeTelegraph;
    const weaponTier = state.combat.equipment.weaponTier;
    const [wR, wG, wB] = getWeaponGlowColor(weaponTier);

    const primaryAllyPos = allySlots[0] ?? { x: this.playerBaseX, y: this.playerBaseY };
    const primaryEnemyPos = enemySlots[0] ?? { x: this.bossBaseX, y: this.bossBaseY };

    batcher.drawArenaShaderFx({
      time: t,
      arenaCenterX: this.arenaCenterX + shakeX,
      arenaCenterY: this.arenaCenterY + shakeY,
      bossX: primaryEnemyPos.x + shakeX,
      bossY: primaryEnemyPos.y - 36 + shakeY,
      playerX: primaryAllyPos.x + 10 + shakeX,
      playerY: primaryAllyPos.y - 24 + shakeY,
      weaponGlowR: wR,
      weaponGlowG: wG,
      weaponGlowB: wB,
      bossAuraIntensity: this.bossRoarTimer > 0 ? 1.35 : 0.95,
      hitFlash: this.hitFlash,
      aoeActive: Boolean(aoe?.active),
      aoeProgress: aoe?.progress ?? 0,
      aoeKind: aoe?.kind ?? 'ring',
      aoeCenterX: (aoe?.x ?? primaryAllyPos.x) + shakeX,
      aoeCenterY: (aoe?.y ?? primaryAllyPos.y) + shakeY,
      aoeRadius: aoe?.radius ?? 74,
      runeIntensity: isAstral ? 1.0 : biome.propStyle === 'labyrinth_sconces' ? 0.55 : 0.0,
      sconceIntensity: isAstral ? 1.0 : biome.propStyle === 'labyrinth_sconces' ? 1.25 : 0.0,
      runeColor: biome.runeColor,
      primaryLightColor: biome.primaryLightColor,
      secondaryLightColor: biome.secondaryLightColor,
    });

    // 3. Grounded Shadows for all standing actors
    if (useMultiActor) {
      allies.forEach((ally, idx) => {
        const slot = allySlots[Math.min(idx, allySlots.length - 1)];
        batcher.drawSprite({
          frame: 'player_shadow',
          x: slot.x + 2 + shakeX,
          y: slot.y + 2 + shakeY,
          a: ally.alive ? 0.9 : 0.45,
        });
      });
      enemies.forEach((enemy, idx) => {
        const slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
        batcher.drawSprite({
          frame: 'player_shadow',
          x: slot.x + 2 + shakeX,
          y: slot.y + 2 + shakeY,
          scaleX: enemies.length === 1 ? 2 : 1,
          scaleY: 1,
          a: enemy.alive ? 0.92 : 0.45,
        });
      });
    } else {
      batcher.drawSprite({
        frame: 'player_shadow',
        x: this.playerBaseX + 3 + shakeX,
        y: this.playerBaseY + 2 + shakeY,
      });
      batcher.drawSprite({
        frame: 'boss_shadow',
        x: this.bossBaseX + 6 + shakeX,
        y: this.bossBaseY + 4 + shakeY,
      });
    }

    // 4. Y-Sorted Entities (Astral Pillars when astral_arena + Allies + Enemies)
    const bodyFrame = Math.floor(t * 2.2) % 2;
    const capeFrame = Math.floor(t * 5.0) % 2;
    const entities: YSortableEntity[] = isAstral
      ? [
          {
            id: 'pillar_left',
            footY: 142,
            atlasKind: 'arena',
            draw: (b, sx, sy) => {
              b.drawSprite({
                frame: 'pillar_left',
                x: 64 + sx,
                y: 158 + sy,
                r: biome.pillarTint[0],
                g: biome.pillarTint[1],
                b: biome.pillarTint[2],
              });
            },
          },
          {
            id: 'pillar_right',
            footY: 142,
            atlasKind: 'arena',
            draw: (b, sx, sy) => {
              b.drawSprite({
                frame: 'pillar_right',
                x: 416 + sx,
                y: 158 + sy,
                r: biome.pillarTint[0],
                g: biome.pillarTint[1],
                b: biome.pillarTint[2],
              });
            },
          },
        ]
      : [];

    const monstersAtlas = secondary?.atlas ?? null;
    const hasMonsterSprite = (slug: string | null): string | null => {
      if (!monstersAtlas || !slug) return null;
      return resolveMonsterFrame(slug, monstersAtlas.manifest.frames, biome.defaultMonsters[0]);
    };

    if (useMultiActor) {
      // Allies on left
      allies.forEach((ally, idx) => {
        const slot = allySlots[Math.min(idx, allySlots.length - 1)];
        const anim = this.actorAnims.get(ally.id);
        const atkT = Math.max(anim?.attackTimer ?? 0, idx === 0 ? this.playerAttackTimer : 0);
        const hurtT = Math.max(anim?.hurtTimer ?? 0, idx === 0 ? this.playerHurtTimer : 0);
        const hitFlashT = Math.max(anim?.hitFlashTimer ?? 0, idx === 0 ? this.playerHitFlashTimer : 0);
        const recoilT = Math.max(anim?.recoilTimer ?? 0, idx === 0 ? this.playerRecoilTimer : 0);
        const [lungeX, lungeY] = this.computeStyleLunge(ally.combatStyle, atkT, true);
        const recoilX = ally.alive && recoilT > 0 ? -3 : 0;
        const capeTint = ALLY_CAPE_TINTS[idx % ALLY_CAPE_TINTS.length];
        const flash = !ally.alive ? 0.45 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.38 : 1.0;
        const alpha = ally.alive ? 1.0 : 0.6;
        const bob = ally.alive ? Math.round(Math.sin(t * 2.8 + idx * 1.3) * 1) : 4;

        entities.push({
          id: ally.id,
          footY: slot.y,
          atlasKind: 'arena',
          draw: (b, sx, sy) => {
            const px = slot.x + (ally.alive ? lungeX : 0) + recoilX + sx;
            const py = slot.y + (ally.alive ? lungeY : 0) + bob + sy;
            const scaleY = ally.alive ? 1 : 0.72;
            const isAtk = ally.alive && atkT > 0;
            const prefix = getHeroSpritePrefixForStyle(ally.combatStyle);
            const allyAvatarHrid = idx === 0 ? (ally.avatarHrid ?? state.avatarHrid) : ally.avatarHrid;
            const allyOutfitHrid = idx === 0 ? (ally.avatarOutfitHrid ?? state.avatarOutfitHrid) : ally.avatarOutfitHrid;
            const drewPaperDoll =
              (idx === 0 || (options?.appearanceMode === 'cosmetic' && Boolean(allyAvatarHrid || allyOutfitHrid))) &&
              renderPaperDollHero(b, {
                x: px,
                y: py,
                elapsed: t,
                equipment: idx === 0 ? state.equipment : null,
                itemAtlas,
                paperDollAtlas: options?.paperDollAtlas ?? null,
                appearanceMode: options?.appearanceMode,
                avatarAtlas: options?.avatarAtlas ?? null,
                avatarHrid: allyAvatarHrid,
                avatarOutfitHrid: allyOutfitHrid,
                choreography: 'strike_forge',
                swingPhase: isAtk ? Math.min(1, atkT / 0.36) : 0,
                isActing: isAtk,
                scaleY,
                flash,
                alpha,
                bannerMode,
                combatLean: true,
                isHurt: ally.alive && (hurtT > 0 || recoilT > 0),
                weaponEnhancementOverride: idx === 0 ? undefined : (ally.weaponEnhancement ?? 0),
              });

            if (drewPaperDoll) {
              // Paper-Doll rendered with equipped wearables, hand sockets & enhancement aura
            } else if (prefix === 'player_body') {
              // Slash Knight: classic cape + knight plate + tiered greatsword
              b.drawSprite({
                frame: capeFrame === 0 ? 'player_cape_0' : 'player_cape_1',
                x: px,
                y: py,
                scaleY,
                r: capeTint[0] * flash,
                g: capeTint[1] * flash,
                b: capeTint[2] * flash,
                a: alpha,
              });
              const bodySprite = isAtk
                ? atkT > 0.16
                  ? 'player_body_attack_1'
                  : 'player_body_attack_0'
                : bodyFrame === 0
                  ? 'player_body_idle_0'
                  : 'player_body_idle_1';
              b.drawSprite({
                frame: bodySprite,
                x: px,
                y: py,
                scaleY,
                r: flash,
                g: flash,
                b: flash,
                a: alpha,
              });
              b.drawSprite({
                frame: getWeaponFrameForTier(ally.weaponTier),
                x: px + (isAtk ? 4 : 0),
                y: py + (isAtk ? -2 : 0),
                scaleY,
                r: flash,
                g: flash,
                b: flash,
                a: alpha,
              });
            } else {
              // Dedicated Hi-Bit Class Hero Sprite (Mage, Ranger, Tank, Lancer)
              const classFrame = isAtk
                ? atkT > 0.16
                  ? `${prefix}_attack_1`
                  : `${prefix}_attack_0`
                : bodyFrame === 0
                  ? `${prefix}_idle_0`
                  : `${prefix}_idle_1`;
              // Subtle elemental robe tint for fire/water mages (nature mage keeps natural emerald)
              let cr = 1.0;
              let cg = 1.0;
              let cb = 1.0;
              if (ally.combatStyle === 'magic_fire') {
                cr = 1.0;
                cg = 0.78;
                cb = 0.72;
              } else if (ally.combatStyle === 'magic_water') {
                cr = 0.82;
                cg = 0.94;
                cb = 1.0;
              }
              b.drawSprite({
                frame: classFrame,
                x: px,
                y: py,
                scaleY,
                r: cr * flash,
                g: cg * flash,
                b: cb * flash,
                a: alpha,
              });
            }
            // Style-specific melee/cast accent when attacking
            if (isAtk && ally.combatStyle === 'stab') {
              b.drawRect(px + 14, py - 24, 26, 2, 0.72, 0.96, 1.0, 0.92, true);
            } else if (isAtk && ally.combatStyle === 'magic_nature') {
              b.drawRect(px + 10, py - 42, 6, 6, 0.34, 1.0, 0.56, 0.9, true);
            } else if (isAtk && ally.combatStyle === 'magic_fire') {
              b.drawRect(px + 10, py - 42, 6, 6, 1.0, 0.56, 0.22, 0.9, true);
            } else if (isAtk && ally.combatStyle === 'magic_water') {
              b.drawRect(px + 10, py - 42, 6, 6, 0.32, 0.86, 1.0, 0.9, true);
            }
          },
        });
      });

      // Enemies on right (3-tier priority: monsters-animated -> monsters-animated-2 -> MonsterPixelAtlas -> monsters.webp)
      const animBinding = extras?.get('monsters-animated') ?? null;
      const animBinding2 = extras?.get('monsters-animated-2') ?? null;
      const monsterPixelAtlas = options?.monsterAtlas ?? null;
      const glCtx = typeof batcher.getWebGLContext === 'function' ? batcher.getWebGLContext() : null;
      enemies.forEach((enemy, idx) => {
        const slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
        const anim = this.actorAnims.get(enemy.id);
        const atkT = anim?.attackTimer ?? 0;
        const hurtT = Math.max(anim?.hurtTimer ?? 0, idx === 0 ? this.bossHurtTimer : 0);
        const hitFlashT = Math.max(anim?.hitFlashTimer ?? 0, idx === 0 ? this.bossHitFlashTimer : 0);
        const recoilT = Math.max(anim?.recoilTimer ?? 0, idx === 0 ? this.bossRecoilTimer : 0);
        const [lungeX, lungeY] = this.computeStyleLunge(enemy.combatStyle, atkT, false);
        const canonicalSlug =
          normalizeMonsterSlug(enemy.monsterId) ?? normalizeMonsterSlug(biome.defaultMonsters[0]);
        const animFrameParams: AnimatedMonsterFrameParams = {
          alive: enemy.alive,
          elapsed: t,
          actorIdx: idx,
          attackTimer: atkT,
          attackDuration: ANIMATED_MONSTER_ATTACK_DURATION,
          hurtTimer: hurtT,
          recoilTimer: recoilT,
          castProgress: enemy.castProgress,
        };
        let animResolved: ResolvedAnimatedMonsterFrame | null =
          animBinding && canonicalSlug
            ? resolveAnimatedMonsterFrame(canonicalSlug, animBinding.atlas.manifest, animFrameParams)
            : null;
        let animAtlasKind: 'monsters-animated' | 'monsters-animated-2' = 'monsters-animated';
        if (!animResolved && animBinding2 && canonicalSlug) {
          animResolved = resolveAnimatedMonsterFrame(
            canonicalSlug,
            animBinding2.atlas.manifest,
            animFrameParams,
          );
          if (animResolved) {
            animAtlasKind = 'monsters-animated-2';
          }
        }
        const isDowned = !enemy.alive;
        const isFrozen = enemy.alive && this.hasEnemyStatus(enemy.id, 'freeze');
        const freezeR = isFrozen ? 0.78 : 1;
        const freezeG = isFrozen ? 0.94 : 1;
        const freezeB = isFrozen ? 1.16 : 1;

        if (animResolved) {
          const isFloating = canonicalSlug !== null && FLOATING_ANIMATED_MONSTERS.has(canonicalSlug);
          const animBob = isDowned ? 4 : isFloating ? Math.round(Math.sin(t * 2.4 + idx * 1.1)) : 0;
          entities.push({
            id: enemy.id,
            footY: slot.y,
            atlasKind: animAtlasKind,
            draw: (b, sx, sy) => {
              const recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0;
              const ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx;
              const ey = slot.y + (enemy.alive ? lungeY : 0) + animBob + sy;
              const glow = animResolved.chargeGlow > 0 ? 1 + animResolved.chargeGlow * 0.22 : 1;
              const r = (isDowned ? 0.62 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : glow) * freezeR;
              const g = (isDowned ? 0.64 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : glow) * freezeG;
              const bl = (isDowned ? 0.74 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : glow) * freezeB;
              b.drawSprite({
                frame: animResolved.frame,
                x: ex,
                y: ey,
                scaleX: 1,
                scaleY: isDowned ? 0.72 : 1,
                r,
                g,
                b: bl,
                a: isDowned ? 0.78 : 1.0,
              });
            },
          });
          return;
        }

        const hiBitSlot =
          monsterPixelAtlas && canonicalSlug
            ? monsterPixelAtlas.requestOrGet(glCtx, canonicalSlug)
            : null;
        const spriteSlug = hasMonsterSprite(enemy.monsterId);
        const bob = enemy.alive ? Math.round(Math.sin(t * 2.5 + idx * 1.7) * 2) : 6;

        if (hiBitSlot && monsterPixelAtlas && typeof batcher.drawMonsterSprite === 'function') {
          entities.push({
            id: enemy.id,
            footY: slot.y,
            atlasKind: 'arena',
            draw: (b, sx, sy) => {
              const recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0;
              const ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx;
              const ey = slot.y + (enemy.alive ? lungeY : 0) + bob + sy;
              const r = (isDowned ? 0.62 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : 1.0) * freezeR;
              const g = (isDowned ? 0.64 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : 1.0) * freezeG;
              const bl = (isDowned ? 0.74 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : 1.0) * freezeB;
              const breathe = enemy.alive ? Math.sin(t * 2.8 + idx * 1.7) : 0;
              const msx = enemy.alive ? (atkT > 0 ? 1.06 : 1 - 0.015 * breathe) : 1;
              const msy = isDowned ? 0.72 : atkT > 0 ? 0.94 : 1 + 0.02 * breathe;
              b.drawMonsterSprite({
                atlas: monsterPixelAtlas,
                slot: hiBitSlot,
                x: ex,
                y: ey,
                scaleX: msx,
                scaleY: msy,
                flipX: false,
                r,
                g,
                b: bl,
                a: isDowned ? 0.78 : 1.0,
              });
            },
          });
        } else if (spriteSlug && secondary) {
          entities.push({
            id: enemy.id,
            footY: slot.y,
            atlasKind: 'monsters',
            draw: (b, sx, sy) => {
              const recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0;
              const ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx;
              const ey = slot.y + (enemy.alive ? lungeY : 0) + bob + sy;
              const r = (isDowned ? 0.62 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : 1.0) * freezeR;
              const g = (isDowned ? 0.64 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : 1.0) * freezeG;
              const bl = (isDowned ? 0.74 : hitFlashT > 0 ? 2.0 : hurtT > 0 ? 1.4 : 1.0) * freezeB;
              b.drawSprite({
                frame: spriteSlug,
                x: ex,
                y: ey,
                scaleX: enemies.length === 1 ? 2 : 1,
                scaleY: isDowned ? 0.72 : enemies.length === 1 ? 2 : 1,
                r,
                g,
                b: bl,
                a: isDowned ? 0.78 : 1.0,
              });
            },
          });
        } else {
          // Graceful fallback to classic dragon boss sprite if monsters atlas not yet loaded
          entities.push({
            id: enemy.id,
            footY: slot.y,
            atlasKind: 'arena',
            draw: (b, sx, sy) => {
              this.drawClassicDragon(b, slot.x + sx, slot.y + sy, t, aoe?.active ?? false, isDowned);
            },
          });
        }
      });
    } else {
      // Classic 1v1 fallback (for unit tests with empty allies/enemies arrays)
      const playerLunge =
        this.playerAttackTimer > 0
          ? Math.round(Math.sin((this.playerAttackTimer / 0.36) * Math.PI) * 18)
          : 0;
      const playerX = this.playerBaseX + playerLunge;
      const playerY = this.playerBaseY;
      const bossX = this.bossBaseX + (this.bossHurtTimer > 0 ? 3 : 0);
      const bossY = this.bossBaseY;
      const playerFlash = this.playerHurtTimer > 0 ? 1.38 : 1.0;

      entities.push(
        {
          id: 'boss',
          footY: bossY,
          atlasKind: 'arena',
          draw: (b, sx, sy) => {
            this.drawClassicDragon(b, bossX + sx, bossY + sy, t, Boolean(aoe?.active), false);
          },
        },
        {
          id: 'player',
          footY: playerY,
          atlasKind: 'arena',
          draw: (b, sx, sy) => {
            const px = playerX + sx;
            const py = playerY + sy;
            const isAtk = this.playerAttackTimer > 0;
            const drewPaperDoll = renderPaperDollHero(b, {
              x: px,
              y: py,
              elapsed: t,
              equipment: state.equipment,
              itemAtlas,
              paperDollAtlas: options?.paperDollAtlas ?? null,
              appearanceMode: options?.appearanceMode,
              avatarAtlas: options?.avatarAtlas ?? null,
              avatarHrid: state.avatarHrid,
              avatarOutfitHrid: state.avatarOutfitHrid,
              choreography: 'strike_forge',
              swingPhase: isAtk ? Math.min(1, this.playerAttackTimer / 0.36) : 0,
              isActing: isAtk,
              flash: playerFlash,
              bannerMode,
              combatLean: true,
              isHurt: this.playerHurtTimer > 0 || this.playerRecoilTimer > 0,
            });
            if (!drewPaperDoll) {
              b.drawSprite({
                frame: capeFrame === 0 ? 'player_cape_0' : 'player_cape_1',
                x: px,
                y: py,
                r: playerFlash,
                g: playerFlash,
                b: playerFlash,
              });
              b.drawSprite({
                frame: isAtk
                  ? this.playerAttackTimer > 0.16
                    ? 'player_body_attack_1'
                    : 'player_body_attack_0'
                  : bodyFrame === 0
                    ? 'player_body_idle_0'
                    : 'player_body_idle_1',
                x: px,
                y: py,
                r: playerFlash,
                g: playerFlash,
                b: playerFlash,
              });
              b.drawSprite({
                frame: getWeaponFrameForTier(weaponTier),
                x: px + (isAtk ? 5 : 0),
                y: py + (isAtk ? -3 : 0),
                r: playerFlash,
                g: playerFlash,
                b: playerFlash,
              });
            }
          },
        },
      );
    }

    // Interleaved Y-sorted draw across arena, monsters, monsters-animated, & monsters-animated-2 atlases
    const animBindingForSort = extras?.get('monsters-animated') ?? null;
    const animBinding2ForSort = extras?.get('monsters-animated-2') ?? null;
    let currentAtlas: 'arena' | 'monsters' | 'monsters-animated' | 'monsters-animated-2' = 'arena';
    const primaryTex = batcher.getActiveTexture();

    for (const ent of sortEntitiesByY(entities)) {
      if (ent.atlasKind !== currentAtlas) {
        batcher.flushAlpha();
        batcher.flushAdditive();
        if (ent.atlasKind === 'monsters-animated' && animBindingForSort) {
          batcher.bindAtlas(animBindingForSort.atlas, animBindingForSort.texture);
          currentAtlas = 'monsters-animated';
        } else if (ent.atlasKind === 'monsters-animated-2' && animBinding2ForSort) {
          batcher.bindAtlas(animBinding2ForSort.atlas, animBinding2ForSort.texture);
          currentAtlas = 'monsters-animated-2';
        } else if (ent.atlasKind === 'monsters' && secondary) {
          batcher.bindAtlas(secondary.atlas, secondary.texture);
          currentAtlas = 'monsters';
        } else if (primaryAtlas) {
          batcher.bindAtlas(primaryAtlas, primaryTex);
          currentAtlas = 'arena';
        }
      }
      ent.draw(batcher, shakeX, shakeY);
    }

    if (currentAtlas !== 'arena' && primaryAtlas) {
      batcher.flushAlpha();
      batcher.bindAtlas(primaryAtlas, primaryTex);
    }
    batcher.flushAlpha();
    batcher.flushItems?.(itemAtlas);

    // 4b. Redundant Colorblind-Safe Enemy Status Signifiers (drawn AFTER enemy sprites)
    if (useMultiActor && this.enemyStatuses.size > 0) {
      this.drawEnemyStatusEffects(batcher, enemies, enemySlots, t, shakeX, shakeY, bannerMode);
      batcher.flushAlpha();
      batcher.flushAdditive();
    }

    // 5. Per-actor Crisp Pixel HP / MP / Cast Bars
    if (useMultiActor) {
      this.drawMultiActorBars(batcher, allies, allySlots, enemies, enemySlots, shakeX, shakeY);
    } else {
      this.drawPixelHealthBars(batcher, state);
    }

    // 6. Tier 3 Domain Dimming + Stage 1 Charge & Stage 4 Aftermath + Projectiles + Ambient
    this.abilityVfx.renderDomainDim(batcher);
    this.abilityVfx.renderStageChargeAndAftermath(batcher, shakeX, shakeY);
    this.drawProjectiles(batcher, shakeX, shakeY);
    this.drawAmbientParticles(batcher, biome, t, shakeX, shakeY);

    batcher.flushAlpha();
    batcher.flushAdditive();

    // 6b. Stage 2 Dual-Pass Hi-Bit Pixel Flipbook VFX (`vfx-flipbooks` tertiary atlas)
    const vfxBinding = extras?.get('vfx-flipbooks') ?? null;
    if (vfxBinding && this.abilityVfx.getActiveCount() > 0) {
      batcher.bindAtlas(vfxBinding.atlas, vfxBinding.texture);
      this.abilityVfx.renderFlipbooks(batcher, vfxBinding.atlas, shakeX, shakeY, bannerMode);
      // Pass 1: Alpha-blended dark-outlined flipbooks
      batcher.flushAlpha();
      // Pass 2: Additive luminous core echo
      batcher.flushAdditive();
      if (primaryAtlas) {
        batcher.bindAtlas(primaryAtlas, primaryTex);
      }
    }

    // 7. Floating Damage Glyphs + Fallback Melee Slash Arc & Sparks (on primary atlas)
    this.drawFloatingDamageNumbers(batcher, shakeX, shakeY, bannerMode);
    batcher.flushAlpha();

    const primaryStyle = allies[0]?.combatStyle ?? 'slash';
    if (!vfxBinding && this.playerAttackTimer > 0.08 && primaryStyle === 'slash') {
      batcher.drawSprite({
        frame: this.playerAttackTimer > 0.22 ? 'slash_arc_0' : 'slash_arc_1',
        x: primaryAllyPos.x + 36 + shakeX,
        y: primaryAllyPos.y - 26 + shakeY,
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

  private computeStyleLunge(
    style: CombatStyle,
    attackTimer: number,
    isAlly: boolean,
  ): [number, number] {
    if (attackTimer <= 0) return [0, 0];
    const dir = isAlly ? 1 : -1;
    const wave = Math.sin((attackTimer / 0.36) * Math.PI);
    switch (style) {
      case 'stab':
        return [Math.round(wave * 20 * dir), 0];
      case 'smash':
        return [Math.round(wave * 14 * dir), -Math.round(wave * 8)];
      case 'ranged':
        return [Math.round(wave * -5 * dir), 0];
      case 'magic_fire':
      case 'magic_water':
      case 'magic_nature':
        return [Math.round(wave * 4 * dir), -Math.round(wave * 3)];
      case 'slash':
      default:
        return [Math.round(wave * 16 * dir), 0];
    }
  }

  private drawProceduralBackdropFallback(
    batcher: WebGL2SpriteBatcher,
    biome: CombatBiomeConfig,
    sx: number,
    sy: number,
  ): void {
    const [sr, sg, sb] = biome.skyTint;
    const [fr, fg, fb] = biome.floorTint;
    const [lr, lg, lb] = biome.primaryLightColor;
    // Layered cavern/sky gradient bands (0..136)
    const bands = 6;
    const skyH = 138;
    const bandH = Math.ceil(skyH / bands);
    for (let i = 0; i < bands; i++) {
      const k = 0.14 + (i / bands) * 0.22;
      batcher.drawRect(
        sx,
        i * bandH + sy,
        LOGICAL_WIDTH,
        bandH + 1,
        Math.min(1, sr * k),
        Math.min(1, sg * k),
        Math.min(1, sb * k + 0.04),
        1.0,
      );
    }
    // Horizon ambient glow ridge
    batcher.drawRect(sx, 126 + sy, LOGICAL_WIDTH, 14, lr * 0.28, lg * 0.28, lb * 0.34, 0.85);
    // Biome-tinted cavern/arena floor (138..270)
    batcher.drawRect(sx, 138 + sy, LOGICAL_WIDTH, LOGICAL_HEIGHT - 138, fr * 0.28, fg * 0.28, fb * 0.32, 1.0);
    batcher.drawRect(sx, 146 + sy, LOGICAL_WIDTH, 88, fr * 0.38, fg * 0.38, fb * 0.42, 0.92);
    batcher.drawRect(44 + sx, 152 + sy, LOGICAL_WIDTH - 88, 72, fr * 0.46, fg * 0.46, fb * 0.5, 0.82);
  }

  private drawBiomeProps(
    batcher: WebGL2SpriteBatcher,
    biome: CombatBiomeConfig,
    t: number,
    sx: number,
    sy: number,
  ): void {
    const pulse = 0.65 + 0.35 * Math.sin(t * 2.6);
    if (biome.propStyle === 'crystals') {
      // Golem Cave glowing cyan & amber crystal stalagmites flanking the cavern
      const crystals: readonly [number, number, number, number, boolean][] = [
        [26, 168, 8, 22, true],
        [36, 174, 6, 16, false],
        [436, 166, 9, 24, true],
        [426, 174, 6, 15, false],
        [98, 128, 6, 14, true],
        [382, 126, 6, 16, false],
      ];
      for (const [cx, cy, cw, ch, isCyan] of crystals) {
        const col = isCyan ? biome.primaryLightColor : biome.secondaryLightColor;
        batcher.drawRect(cx + sx, cy - ch + sy, cw, ch, col[0] * 0.45, col[1] * 0.45, col[2] * 0.52, 0.92);
        batcher.drawRect(cx + 2 + sx, cy - ch + 2 + sy, Math.max(2, cw - 4), ch - 4, col[0], col[1], col[2], 0.85 * pulse);
      }
    } else if (biome.propStyle === 'lava') {
      // Molten fissures across obsidian cavern
      batcher.drawRect(78 + sx, 224 + sy, 44, 3, 1.0, 0.42, 0.14, 0.8 * pulse);
      batcher.drawRect(348 + sx, 222 + sy, 52, 3, 1.0, 0.56, 0.18, 0.8 * pulse);
    } else if (biome.propStyle === 'bog') {
      // Glowing emerald swamp pools
      batcher.drawRect(82 + sx, 226 + sy, 48, 5, 0.24, 0.78, 0.44, 0.65 * pulse);
      batcher.drawRect(344 + sx, 224 + sy, 50, 5, 0.34, 0.88, 0.48, 0.65 * pulse);
    } else if (biome.propStyle === 'labyrinth_sconces') {
      // Dark torchlit obsidian Labyrinth stone chamber: flagstones + obsidian pillars + flickering warm-orange/cyan wall sconces
      batcher.drawRect(24 + sx, 166 + sy, 432, 68, 0.08, 0.08, 0.13, 0.52);
      for (let gx = 48; gx <= 408; gx += 48) {
        batcher.drawRect(gx + sx, 174 + sy, 38, 2, 0.16, 0.17, 0.26, 0.55);
        batcher.drawRect(gx + 16 + sx, 204 + sy, 34, 2, 0.14, 0.15, 0.24, 0.5);
      }
      // Flanking obsidian stone arch columns
      const pillars = [18, 444];
      for (const px of pillars) {
        batcher.drawRect(px + sx, 46 + sy, 18, 176, 0.07, 0.07, 0.12, 0.92);
        batcher.drawRect(px + 2 + sx, 48 + sy, 4, 172, 0.16, 0.17, 0.25, 0.85);
        batcher.drawRect(px + sx, 44 + sy, 18, 5, 0.22, 0.24, 0.34, 0.95);
      }
      // Flickering warm-orange & arcane-cyan wall sconces
      const flickerA = 0.72 + 0.28 * Math.sin(t * 11.4);
      const flickerB = 0.72 + 0.28 * Math.cos(t * 9.8 + 1.3);
      const sconces: readonly [number, number, boolean, number][] = [
        [38, 108, true, flickerA],
        [132, 88, false, flickerB],
        [348, 88, false, flickerA],
        [442, 108, true, flickerB],
      ];
      for (const [tx, ty, isWarm, fl] of sconces) {
        // Iron sconce bracket & torch shaft
        batcher.drawRect(tx - 2 + sx, ty + sy, 4, 12, 0.18, 0.16, 0.22, 0.95);
        batcher.drawRect(tx - 4 + sx, ty - 2 + sy, 8, 3, 0.34, 0.30, 0.40, 0.95);
        // Flame core + outer glow halo
        const flameH = Math.round(6 + fl * 4);
        if (isWarm) {
          batcher.drawRect(tx - 7 + sx, ty - 14 + sy, 14, 14, 1.0, 0.46, 0.12, 0.26 * fl, true);
          batcher.drawRect(tx - 3 + sx, ty - flameH - 1 + sy, 6, flameH, 1.0, 0.56, 0.18, 0.95);
          batcher.drawRect(tx - 1 + sx, ty - flameH + 1 + sy, 2, Math.max(2, flameH - 3), 1.0, 0.92, 0.48, 1.0);
        } else {
          batcher.drawRect(tx - 7 + sx, ty - 14 + sy, 14, 14, 0.18, 0.78, 1.0, 0.26 * fl, true);
          batcher.drawRect(tx - 3 + sx, ty - flameH - 1 + sy, 6, flameH, 0.24, 0.84, 1.0, 0.95);
          batcher.drawRect(tx - 1 + sx, ty - flameH + 1 + sy, 2, Math.max(2, flameH - 3), 0.78, 0.98, 1.0, 1.0);
        }
      }
    }
  }

  private drawEnemyStatusEffects(
    batcher: WebGL2SpriteBatcher,
    enemies: readonly CombatActor[],
    enemySlots: readonly FormationSlot[],
    t: number,
    sx: number,
    sy: number,
    bannerMode: boolean,
  ): void {
    const atten = bannerMode ? 0.6 : 1.0;
    for (let idx = 0; idx < enemies.length; idx++) {
      const enemy = enemies[idx];
      if (!enemy.alive) continue;
      const list = this.enemyStatuses.get(enemy.id);
      if (!list || list.length === 0) continue;
      const slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
      const cx = Math.round(slot.x) + sx;
      const cy = Math.round(slot.y) + sy;

      for (let s = 0; s < list.length; s++) {
        const entry = list[s];
        const fade = Math.min(1, entry.remainingSec / 0.6) * atten;
        if (entry.kind === 'burn') {
          // Rising orange-gold pixel flames
          const count = bannerMode ? 3 : 5;
          for (let i = 0; i < count; i++) {
            const ph = (t * 1.9 + i * 0.21 + idx * 0.13) % 1;
            const fx = cx + Math.round((i - (count - 1) * 0.5) * 6 + Math.sin(t * 7 + i) * 2);
            const fy = cy - 12 - Math.round(ph * 26);
            const fh = Math.max(2, Math.round((1 - ph) * 5));
            const a = Math.sin(ph * Math.PI) * 0.92 * fade;
            batcher.drawRect(fx - 1, fy - fh, 3, fh, 1.0, 0.44, 0.12, a, true);
            batcher.drawRect(fx, fy - Math.max(1, fh - 1), 1, Math.max(1, fh - 1), 1.0, 0.88, 0.30, a, true);
          }
        } else if (entry.kind === 'freeze') {
          // Icy cyan diamond frost shards (distinct 4-point diamond silhouette)
          const count = bannerMode ? 2 : 4;
          for (let i = 0; i < count; i++) {
            const ang = t * 1.6 + (i * Math.PI * 2) / count;
            const fx = cx + Math.round(Math.cos(ang) * 14);
            const fy = cy - 24 + Math.round(Math.sin(ang) * 10);
            const a = (0.68 + 0.32 * Math.sin(t * 5 + i)) * fade;
            batcher.drawRect(fx - 2, fy, 5, 1, 0.42, 0.92, 1.0, a, true);
            batcher.drawRect(fx, fy - 2, 1, 5, 0.42, 0.92, 1.0, a, true);
            batcher.drawRect(fx - 1, fy - 1, 3, 3, 0.84, 0.98, 1.0, a * 0.85, true);
          }
        } else if (entry.kind === 'poison') {
          // Rising emerald toxic bubbles
          const count = bannerMode ? 3 : 5;
          for (let i = 0; i < count; i++) {
            const ph = (t * 1.15 + i * 0.24 + idx * 0.17) % 1;
            const bx = cx + Math.round((i - (count - 1) * 0.5) * 6 + Math.sin(t * 3.8 + i * 1.6) * 2);
            const by = cy - 10 - Math.round(ph * 28);
            const a = Math.sin(ph * Math.PI) * 0.9 * fade;
            batcher.drawRect(bx - 1, by - 1, 3, 3, 0.16, 0.84, 0.36, a, false);
            batcher.drawRect(bx, by, 1, 1, 0.68, 1.0, 0.72, a, true);
          }
        } else if (entry.kind === 'stun') {
          // Orbiting golden pixel stars above the enemy's head
          const count = bannerMode ? 2 : 3;
          const headY = cy - 48;
          for (let i = 0; i < count; i++) {
            const ang = t * 4.4 + (i * Math.PI * 2) / count;
            const sxPos = cx + Math.round(Math.cos(ang) * 12);
            const syPos = headY + Math.round(Math.sin(ang) * 4);
            const a = (0.78 + 0.22 * Math.sin(t * 8 + i)) * fade;
            batcher.drawRect(sxPos - 1, syPos, 3, 1, 1.0, 0.86, 0.24, a, true);
            batcher.drawRect(sxPos, syPos - 1, 1, 3, 1.0, 0.96, 0.56, a, true);
          }
        } else if (entry.kind === 'bleed') {
          // Falling crimson pixel droplets
          const count = bannerMode ? 3 : 4;
          for (let i = 0; i < count; i++) {
            const ph = (t * 1.65 + i * 0.27 + idx * 0.11) % 1;
            const dxPos = cx + Math.round((i - (count - 1) * 0.5) * 7);
            const dyPos = cy - 32 + Math.round(ph * 26);
            const a = (1 - ph * 0.7) * 0.92 * fade;
            batcher.drawRect(dxPos, dyPos, 2, 3, 0.86, 0.12, 0.20, a, false);
            batcher.drawRect(dxPos, dyPos, 1, 1, 1.0, 0.44, 0.48, a, true);
          }
        }
      }
    }
  }

  private drawAmbientParticles(
    batcher: WebGL2SpriteBatcher,
    biome: CombatBiomeConfig,
    t: number,
    sx: number,
    sy: number,
  ): void {
    const [r, g, b] = biome.ambientColor;
    for (let i = 0; i < 10; i++) {
      const px = Math.round(((i * 53 + t * (8 + (i % 3) * 4)) % 440) + 20) + sx;
      const py = Math.round(72 + ((i * 29 + Math.sin(t * 1.4 + i) * 14) % 150)) + sy;
      const a = 0.3 + 0.45 * Math.abs(Math.sin(t * 2.0 + i * 1.1));
      batcher.drawRect(px, py, 2, 2, r, g, b, a, true);
    }
  }

  private drawProjectiles(
    batcher: WebGL2SpriteBatcher,
    sx: number,
    sy: number,
  ): void {
    for (const p of this.projectiles) {
      const u = Math.min(1, p.life / p.maxLife);
      const tailU = Math.max(0, u - 0.58);
      const arcPeak = p.kind === 'arrow' ? 7 : 10;

      // Staff/bow-tip cast burst during first 35% of auto-attack flight
      if (u <= 0.35) {
        const bu = Math.sin((u / 0.35) * Math.PI);
        const cx = Math.round(p.fromX) + sx;
        const cy = Math.round(p.fromY) + sy;
        const arm = Math.max(3, Math.round(8 * bu));
        batcher.drawRect(cx - arm, cy - 1, arm * 2 + 1, 2, p.r, p.g, p.b, 0.92 * bu, true);
        batcher.drawRect(cx - 1, cy - arm, 2, arm * 2 + 1, p.r, p.g, p.b, 0.92 * bu, true);
        batcher.drawRect(cx - 2, cy - 2, 4, 4, 1.0, 1.0, 1.0, bu, true);
      }

      // Vivid high-contrast pixel trail + white core streaking across the arena
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const s = tailU + (u - tailU) * frac;
        const bx = Math.round(p.fromX + (p.toX - p.fromX) * s) + sx;
        const by = Math.round(p.fromY + (p.toY - p.fromY) * s - Math.sin(s * Math.PI) * arcPeak) + sy;
        const thick = p.kind === 'arrow' ? (frac > 0.6 ? 3 : 2) : frac > 0.6 ? 5 : 4;
        const half = Math.floor(thick / 2);
        batcher.drawRect(
          bx - half - 1,
          by - half - 1,
          thick + 2,
          thick + 2,
          p.r * 0.14,
          p.g * 0.14,
          p.b * 0.14,
          0.65 * (0.35 + 0.65 * frac),
          false,
        );
        batcher.drawRect(
          bx - half,
          by - half,
          thick,
          thick,
          p.r,
          p.g,
          p.b,
          0.92 * (0.4 + 0.6 * frac),
          true,
        );
        batcher.drawRect(bx - 1, by - 1, 2, 2, 1.0, 1.0, 1.0, 0.95 * (0.5 + 0.5 * frac), true);
      }

      // Leading bolt / arrow head
      const x = Math.round(p.fromX + (p.toX - p.fromX) * u) + sx;
      const y = Math.round(p.fromY + (p.toY - p.fromY) * u - Math.sin(u * Math.PI) * arcPeak) + sy;
      if (p.kind === 'arrow') {
        batcher.drawRect(x - 6, y - 2, 12, 4, p.r, p.g, p.b, 0.96, true);
        batcher.drawRect(x + 2, y - 2, 4, 4, 1.0, 1.0, 1.0, 1.0, true);
      } else {
        batcher.drawRect(x - 5, y - 4, 10, 8, p.r, p.g, p.b, 0.95, true);
        batcher.drawRect(x - 3, y - 2, 6, 4, 1.0, 1.0, 1.0, 1.0, true);
      }
    }
  }

  private drawMultiActorBars(
    batcher: WebGL2SpriteBatcher,
    allies: readonly CombatActor[],
    allySlots: readonly FormationSlot[],
    enemies: readonly CombatActor[],
    enemySlots: readonly FormationSlot[],
    sx: number,
    sy: number,
  ): void {
    const drawUnitBar = (actor: CombatActor, slot: FormationSlot): void => {
      const { x: bx, barY: by, hpY, mpY, castY, width: barW } = computeCombatUnitBarLayout(
        slot,
        sx,
        sy,
      );
      const hpRatio = actor.maxHp > 0 ? Math.min(1, Math.max(0, actor.hp / actor.maxHp)) : 0;
      const mpRatio = actor.maxMp > 0 ? Math.min(1, Math.max(0, actor.mp / actor.maxMp)) : 0;

      // Dark pixel frame underneath the actor's feet (below ground contact shadow)
      batcher.drawRect(bx - 1, by - 1, barW + 2, 9, 0.05, 0.07, 0.14, 0.92);
      // HP track
      batcher.drawRect(bx, hpY, barW, 4, 0.16, 0.10, 0.18, 1.0);
      const hpW = Math.round(barW * hpRatio);
      if (hpW > 0) {
        if (actor.isAlly) {
          batcher.drawRect(bx, hpY, hpW, 4, 0.24, 0.86, 0.54, 1.0);
          batcher.drawRect(bx, hpY, hpW, 1, 0.62, 1.0, 0.78, 1.0);
        } else {
          batcher.drawRect(bx, hpY, hpW, 4, 0.90, 0.26, 0.42, 1.0);
          batcher.drawRect(bx, hpY, hpW, 1, 1.0, 0.58, 0.66, 1.0);
        }
      }
      // MP track
      batcher.drawRect(bx, mpY, barW, 2, 0.08, 0.14, 0.28, 1.0);
      const mpW = Math.round(barW * mpRatio);
      if (mpW > 0 && actor.alive) {
        batcher.drawRect(bx, mpY, mpW, 2, 0.28, 0.66, 1.0, 1.0);
      }
      // Active cast progress bar stacked cleanly below HP/MP when casting
      if (actor.alive && actor.castingAbilityName && actor.castProgress > 0.02) {
        batcher.drawRect(bx, castY, barW, 2, 0.08, 0.16, 0.12, 0.9);
        const castW = Math.round(barW * Math.min(1, actor.castProgress));
        if (castW > 0) {
          const isSkill = !isAutoAttackName(actor.castingAbilityName);
          batcher.drawRect(
            bx,
            castY,
            castW,
            2,
            isSkill ? 0.34 : 0.96,
            isSkill ? 0.96 : 0.84,
            isSkill ? 0.54 : 0.36,
            1.0,
          );
        }
      }
      // Downed X marker for 0 HP units
      if (!actor.alive) {
        batcher.drawRect(slot.x - 4 + sx, slot.y - 16 + sy, 8, 2, 0.92, 0.34, 0.42, 0.85);
      }
    };

    allies.forEach((a, i) => drawUnitBar(a, allySlots[Math.min(i, allySlots.length - 1)]));
    enemies.forEach((e, i) => drawUnitBar(e, enemySlots[Math.min(i, enemySlots.length - 1)]));
  }

  private drawClassicDragon(
    b: WebGL2SpriteBatcher,
    bx: number,
    by: number,
    t: number,
    aoeActive: boolean,
    isDowned: boolean,
  ): void {
    const wingFrame = Math.floor(t * 3.4) % 2;
    const bodyFrame = Math.floor(t * 2.2) % 2;
    const bossBob = isDowned ? 6 : Math.round(Math.sin(t * 2.6) * 2);
    const bossFlash = isDowned
      ? 0.45
      : this.bossHitFlashTimer > 0
        ? 2.0
        : this.bossHurtTimer > 0
          ? 1.38
          : 1.0;
    const alpha = isDowned ? 0.58 : 1.0;

    b.drawSprite({
      frame: wingFrame === 0 ? 'boss_wings_0' : 'boss_wings_1',
      x: bx + 2,
      y: by - 22 + bossBob,
      r: bossFlash,
      g: bossFlash,
      b: bossFlash,
      a: alpha,
    });
    b.drawSprite({
      frame: bodyFrame === 0 ? 'boss_body_0' : 'boss_body_1',
      x: bx,
      y: by + bossBob,
      r: bossFlash,
      g: bossFlash,
      b: bossFlash,
      a: alpha,
    });
    const clawLift = this.bossRoarTimer > 0 && !isDowned ? -8 : 0;
    b.drawSprite({
      frame: 'boss_claw_l',
      x: bx - 34,
      y: by - 4 + clawLift,
      r: bossFlash,
      g: bossFlash,
      b: bossFlash,
      a: alpha,
    });
    b.drawSprite({
      frame: 'boss_claw_r',
      x: bx + 28,
      y: by - 2 + Math.round(clawLift * 0.5),
      r: bossFlash,
      g: bossFlash,
      b: bossFlash,
      a: alpha,
    });
    const roaring = !isDowned && (this.bossRoarTimer > 0 || aoeActive);
    b.drawSprite({
      frame: roaring ? 'boss_head_roar' : 'boss_head_idle',
      x: bx - 16,
      y: by - 64 + bossBob + (roaring ? -2 : 0),
      r: bossFlash,
      g: bossFlash,
      b: bossFlash,
      a: alpha,
    });
  }

  private drawPixelHealthBars(
    batcher: WebGL2SpriteBatcher,
    state: MirrorState,
  ): void {
    const combat = state.combat;
    const bossBarW = 192;
    const bossBarX = Math.floor((LOGICAL_WIDTH - bossBarW) / 2);
    const bossBarY = LOGICAL_HEIGHT - 20;
    const bossRatio =
      combat.bossHp !== null && combat.bossMaxHp && combat.bossMaxHp > 0
        ? Math.min(1, Math.max(0, combat.bossHp / combat.bossMaxHp))
        : 0.78;

    batcher.drawRect(bossBarX - 2, bossBarY - 2, bossBarW + 4, 10, 0.05, 0.06, 0.14, 0.92);
    batcher.drawRect(bossBarX - 1, bossBarY - 1, bossBarW + 2, 8, 0.42, 0.34, 0.66, 1.0);
    batcher.drawRect(bossBarX, bossBarY, bossBarW, 6, 0.12, 0.08, 0.22, 1.0);
    const bossFillW = Math.round(bossBarW * bossRatio);
    if (bossFillW > 0) {
      batcher.drawRect(bossBarX, bossBarY, bossFillW, 6, 0.86, 0.24, 0.46, 1.0);
      batcher.drawRect(bossBarX, bossBarY, bossFillW, 2, 1.0, 0.56, 0.68, 1.0);
    }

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
    bannerMode = false,
  ): void {
    for (const f of this.floatingNumbers) {
      const alpha = Math.min(1, Math.max(0, 1 - Math.pow(f.life / f.maxLife, 2)));
      const drawScale =
        f.isCrit && f.life < 0.14
          ? Number((f.scale * (1.18 - (f.life / 0.14) * 0.18)).toFixed(3))
          : f.scale;
      const step = 6 * drawScale;
      let cursorX = Math.round(f.x - (f.text.length * step) / 2) + shakeX;
      const rawPy = Math.round(f.y) + shakeY;
      const py = bannerMode ? Math.max(118, Math.min(194, rawPy)) : rawPy;
      const badgeCol = f.badgeColor ?? CRIT_BADGE_COLOR;

      for (let i = 0; i < f.text.length; i++) {
        const ch = f.text[i];
        if (ch === ' ') {
          cursorX += 4 * drawScale;
          continue;
        }
        const isCritBadgeGlyph =
          Boolean(f.isCrit) && (ch === 'C' || ch === 'R' || ch === 'I' || ch === 'T' || ch === '!');
        batcher.drawSprite({
          frame: `glyph_${ch}`,
          x: Math.round(cursorX),
          y: py,
          scaleX: drawScale,
          scaleY: drawScale,
          r: isCritBadgeGlyph ? badgeCol[0] : f.r,
          g: isCritBadgeGlyph ? badgeCol[1] : f.g,
          b: isCritBadgeGlyph ? badgeCol[2] : f.b,
          a: alpha,
        });
        cursorX += step;
      }
    }
  }
}
