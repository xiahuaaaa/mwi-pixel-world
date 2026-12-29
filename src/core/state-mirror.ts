import { MWI_SELECTORS, queryFirst } from './selectors.ts';
import { getCombatBiome, type CombatZoneId } from '../scenes/combat-biomes.ts';

export type { CombatZoneId };

export type IslandZone =
  | 'milking'
  | 'foraging'
  | 'woodcutting'
  | 'cheesesmithing'
  | 'crafting'
  | 'tailoring'
  | 'cooking'
  | 'brewing'
  | 'alchemy'
  | 'enhancing'
  | 'combat'
  | 'labyrinth'
  | 'market'
  | 'idle';

export interface LootDelta {
  item: string;
  amount: number;
  timestamp: number;
}

export interface XpDelta {
  skill: string;
  amount: number;
  timestamp: number;
}

export type WeaponTier = 'novice' | 'holy' | 'celestial' | 'radiant';
export type ArmorTier = 'cloth' | 'leather' | 'plate' | 'celestial';
export type MaterialTier =
  | 'standard'
  | 'verdant'
  | 'azure'
  | 'burble'
  | 'crimson'
  | 'arcane'
  | 'rainbow'
  | 'holy'
  | 'eternal';
export type EnhancingOutcome = 'none' | 'success' | 'fail';
export type AlchemyMode = 'coinify' | 'decompose' | 'transmute' | null;
export type CombatMode = 'live' | 'demo';

export interface SkillingTelemetry {
  readonly actionHrid: string | null;
  readonly targetSlug: string | null;
  readonly tierPalette: MaterialTier;
  readonly currentCount: number;
  readonly maxCount: number;
  readonly queueLength: number;
  readonly durationSec: number;
  readonly enhancingLevel: number | null;
  readonly enhancingOutcome: EnhancingOutcome;
  readonly alchemyMode: AlchemyMode;
  readonly recentYieldLabel: string | null;
}

export const INITIAL_SKILLING_TELEMETRY: Readonly<SkillingTelemetry> = Object.freeze({
  actionHrid: null,
  targetSlug: null,
  tierPalette: 'standard',
  currentCount: 0,
  maxCount: 0,
  queueLength: 0,
  durationSec: 0,
  enhancingLevel: null,
  enhancingOutcome: 'none',
  alchemyMode: null,
  recentYieldLabel: null,
});
export type CombatStyle =
  | 'stab'
  | 'slash'
  | 'smash'
  | 'ranged'
  | 'magic_fire'
  | 'magic_water'
  | 'magic_nature';

export interface CombatActor {
  readonly id: string;
  readonly name: string;
  readonly isAlly: boolean;
  readonly monsterId: string | null;
  readonly hp: number;
  readonly maxHp: number;
  readonly mp: number;
  readonly maxMp: number;
  readonly alive: boolean;
  readonly combatStyle: CombatStyle;
  readonly weaponTier: WeaponTier;
  readonly castingAbilityName: string | null;
  readonly castProgress: number;
  readonly castSeq: number;
  readonly preparingAbilityHrid?: string | null;
  readonly isPreparingAutoAttack?: boolean;
  readonly attackAttemptCounter?: number;
  readonly damageSplatCounter?: number;
  readonly criticalDamageSplatCounter?: number;
}

export type CombatActionEventKind =
  | 'ability_cast'
  | 'auto_attack'
  | 'damage'
  | 'crit'
  | 'heal';

export interface CombatActionEvent {
  readonly id: number;
  readonly actorId: string;
  readonly targetId: string | null;
  readonly isAlly: boolean;
  readonly abilityName: string;
  readonly combatStyle: CombatStyle;
  readonly amount: number;
  readonly isCrit: boolean;
  readonly timestamp: number;
  readonly kind?: CombatActionEventKind;
}

export interface DomCombatSplat {
  readonly kind: 'damage' | 'heal' | 'miss';
  readonly amount: number;
}

export interface CombatEvent {
  readonly id: number;
  readonly source: 'player' | 'boss';
  readonly amount: number;
  readonly isCrit: boolean;
  readonly isAoE: boolean;
  readonly timestamp: number;
}

export interface AoeTelegraphState {
  readonly active: boolean;
  readonly progress: number;
  readonly kind: 'ring' | 'sector';
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface PlayerEquipment {
  readonly weaponTier: WeaponTier;
  readonly armorTier: ArmorTier;
  readonly weaponHrid: string | null;
  readonly armorHrid: string | null;
}

export interface CombatTelemetry {
  readonly mode: CombatMode;
  readonly combatZoneId: CombatZoneId;
  readonly allies: readonly CombatActor[];
  readonly enemies: readonly CombatActor[];
  readonly actionEvents: readonly CombatActionEvent[];
  readonly events: readonly CombatEvent[];
  readonly swingSeq: number;
  readonly bossSwingSeq: number;
  readonly playerHp: number | null;
  readonly playerMaxHp: number | null;
  readonly bossHp: number | null;
  readonly bossMaxHp: number | null;
  readonly equipment: PlayerEquipment;
  readonly aoeTelegraph: AoeTelegraphState | null;
}

export const DEFAULT_EQUIPMENT: Readonly<PlayerEquipment> = Object.freeze({
  weaponTier: 'holy',
  armorTier: 'plate',
  weaponHrid: null,
  armorHrid: null,
});

export const INITIAL_COMBAT_TELEMETRY: Readonly<CombatTelemetry> = Object.freeze({
  mode: 'live',
  combatZoneId: 'dragon_planet',
  allies: Object.freeze([]),
  enemies: Object.freeze([]),
  actionEvents: Object.freeze([]),
  events: Object.freeze([]),
  swingSeq: 0,
  bossSwingSeq: 0,
  playerHp: null,
  playerMaxHp: null,
  bossHp: null,
  bossMaxHp: null,
  equipment: DEFAULT_EQUIPMENT,
  aoeTelegraph: null,
});

export interface MirrorState {
  readonly zone: IslandZone;
  readonly actionName: string;
  readonly actionHrid: string | null;
  readonly progress: number;
  readonly currentCount: number | null;
  readonly maxCount: number | null;
  readonly primaryItemHash: string | null;
  readonly monsterName: string | null;
  readonly characterName: string;
  readonly recentLoot: readonly LootDelta[];
  readonly recentXp: readonly XpDelta[];
  readonly completionCount: number;
  readonly combat: CombatTelemetry;
  readonly skilling: SkillingTelemetry;
  readonly updatedAt: number;
  readonly source: 'dom' | 'fiber' | 'override' | 'idle';
}

export const INITIAL_MIRROR_STATE: Readonly<MirrorState> = Object.freeze({
  zone: 'idle',
  actionName: 'Idle',
  actionHrid: null,
  progress: 0,
  currentCount: null,
  maxCount: null,
  primaryItemHash: null,
  monsterName: null,
  characterName: 'Adventurer',
  recentLoot: Object.freeze([]),
  recentXp: Object.freeze([]),
  completionCount: 0,
  combat: INITIAL_COMBAT_TELEMETRY,
  skilling: INITIAL_SKILLING_TELEMETRY,
  updatedAt: 0,
  source: 'idle',
});

interface ZoneRule {
  zone: Exclude<IslandZone, 'idle'>;
  patterns: readonly RegExp[];
}

/**
 * Pass 1: Exact MWI action HRID prefixes (/actions/<skill>/...).
 */
const HRID_RULES: readonly ZoneRule[] = [
  { zone: 'milking', patterns: [/\/actions\/milking\b/i] },
  { zone: 'foraging', patterns: [/\/actions\/foraging\b/i] },
  { zone: 'woodcutting', patterns: [/\/actions\/woodcutting\b/i] },
  { zone: 'cheesesmithing', patterns: [/\/actions\/cheesesmithing\b/i] },
  { zone: 'crafting', patterns: [/\/actions\/crafting\b/i] },
  { zone: 'tailoring', patterns: [/\/actions\/tailoring\b/i] },
  { zone: 'cooking', patterns: [/\/actions\/cooking\b/i] },
  { zone: 'brewing', patterns: [/\/actions\/brewing\b/i] },
  { zone: 'alchemy', patterns: [/\/actions\/alchemy\b/i] },
  { zone: 'enhancing', patterns: [/\/actions\/enhancing\b/i] },
  { zone: 'labyrinth', patterns: [/\/actions\/labyrinth\b/i] },
  { zone: 'market', patterns: [/\/actions\/market/i] },
  { zone: 'combat', patterns: [/\/actions\/combat\b/i] },
];

/**
 * Pass 2: Explicit skill verbs & display headers (EN/CN).
 * Production/enhancing/alchemy verbs are evaluated BEFORE gathering nouns
 * so actions like "强化 · 伐木工下装" classify as 'enhancing', not 'woodcutting'.
 */
const SKILL_VERB_RULES: readonly ZoneRule[] = [
  {
    zone: 'enhancing',
    patterns: [/\benhanc(?:ing|e)\b/i, /强化/, /增幅/],
  },
  {
    zone: 'alchemy',
    patterns: [
      /\balchemy\b/i,
      /\b(?:coinify|decompose|transmute)\b/i,
      /炼金/,
      /点金/,
      /分解/,
      /转化/,
    ],
  },
  {
    zone: 'labyrinth',
    patterns: [/\blabyrinth\b/i, /\bshroud\b/i, /\bmaze\b/i, /迷宫/],
  },
  {
    zone: 'market',
    patterns: [
      /\bmarketplace\b/i,
      /\bmarket\b/i,
      /\border[_ ]?book\b/i,
      /\bauction\b/i,
      /市场/,
      /交易所/,
      /挂单/,
      /求购/,
      /拍卖/,
    ],
  },
  {
    zone: 'cheesesmithing',
    patterns: [
      /\bcheesesmithing\b/i,
      /\bsmelt(?:ing)?\b/i,
      /\bsmith(?:ing)?\b/i,
      /奶酪锻造/,
      /锻造/,
    ],
  },
  {
    zone: 'tailoring',
    patterns: [/\btailoring\b/i, /\bsew(?:ing)?\b/i, /裁缝/, /缝纫/],
  },
  {
    zone: 'cooking',
    patterns: [/\bcooking\b/i, /\bcook\b/i, /烹饪/, /料理/],
  },
  {
    zone: 'brewing',
    patterns: [/\bbrewing\b/i, /\bbrew\b/i, /冲泡/, /泡茶/, /酿造/],
  },
  {
    zone: 'crafting',
    patterns: [/\bcrafting\b/i, /\bcraft\b/i, /制作/, /手工/],
  },
  {
    zone: 'combat',
    patterns: [
      /\bcombat\b/i,
      /\bfighting\b/i,
      /\bbattle(?:\s*#\d+)?\b/i,
      /\bdungeon\b/i,
      /\(T[0-5]\)/i,
      /\((?:队伍|Party)\)/i,
      /交战\s*#\d+/,
      /战斗/,
      /副本/,
      /狩猎/,
    ],
  },
  {
    zone: 'milking',
    patterns: [/\bmilking\b/i, /\bmilk\b/i, /挤奶/, /牧场/],
  },
  {
    zone: 'foraging',
    patterns: [/\bforaging\b/i, /\bforage\b/i, /采摘/, /采集/],
  },
  {
    zone: 'woodcutting',
    patterns: [/\bwoodcutting\b/i, /\bwoodcut\b/i, /伐木/, /砍树/],
  },
];

/**
 * Pass 3: Specific resource / zone / boss nouns (fallback when verb is omitted).
 */
const NOUN_FALLBACK_RULES: readonly ZoneRule[] = [
  {
    zone: 'milking',
    patterns: [
      /\b(?:verdant|azure|burble|crimson|rainbow|holy|radiant|starlight|cosmic)?[_ ]?cow\b/i,
      /奶牛/,
    ],
  },
  {
    zone: 'foraging',
    patterns: [
      /\b(?:asteroid|meteorite|star_fruit|olympus|mooberry|marshmallows|gummy_bear|arabica|cotton|flax|bamboo|cocoon|radiant_fiber|burble_tea)\b/i,
      /光辉纤维/,
      /星果/,
      /陨石/,
      /星光花圃/,
    ],
  },
  {
    zone: 'woodcutting',
    patterns: [
      /\b(?:tree|log|lumber|birch|cedar|purpleheart|ginkgo|redwood|arcane_tree|arcane_log|starlight_tree|radiant_tree|celestial_tree)\b/i,
      /星辰树/,
      /光辉树/,
      /星光树/,
      /奥术树/,
      /远古林地/,
    ],
  },
  {
    zone: 'combat',
    patterns: [
      /\bboss\b/i,
      /\b(?:slime|monster|arena|hunting)\b/i,
      /魔像洞穴|傀儡洞穴/,
      /臭味星球|沼泽星球|海洋星球|水之星球|丛林星球|哥布林星球|眼球星球/,
      /法师塔|巫师塔|熊出没|熊之谷|暮光之地|暮光区|炼狱深渊/,
      /龙星|龙之星|巨龙星球|星象神殿|星座神殿|星辰神殿/,
      /奇美拉|马戏团|附魔堡垒|海盗湾/,
    ],
  },
];

const COMBAT_ZONE_RULES: readonly { readonly id: CombatZoneId; readonly pattern: RegExp }[] = [
  { id: 'golem_cave', pattern: /(?:golem[_ ]?cave|魔像洞穴|傀儡洞穴)/i },
  { id: 'smelly_planet', pattern: /(?:smelly[_ ]?planet|臭味星球)/i },
  { id: 'swamp_planet', pattern: /(?:swamp[_ ]?planet|沼泽星球)/i },
  { id: 'aqua_planet', pattern: /(?:aqua[_ ]?planet|海洋星球|水之星球)/i },
  { id: 'jungle_planet', pattern: /(?:jungle[_ ]?planet|丛林星球)/i },
  { id: 'gobo_planet', pattern: /(?:gobo[_ ]?planet|哥布林星球)/i },
  { id: 'planet_of_the_eyes', pattern: /(?:planet[_ ]?of[_ ]?the[_ ]?eyes|眼球星球)/i },
  { id: 'sorcerers_tower', pattern: /(?:sorcerers?['’]?s?[_ ]?tower|法师塔|巫师塔)/i },
  { id: 'bear_with_it', pattern: /(?:bear[_ ]?with[_ ]?it|熊出没|熊之谷|忍受熊)/i },
  { id: 'twilight_zone', pattern: /(?:twilight[_ ]?zone|暮光之地|暮光区)/i },
  { id: 'infernal_abyss', pattern: /(?:infernal[_ ]?abyss|炼狱深渊)/i },
  { id: 'dragon_planet', pattern: /(?:dragon[_ ]?planet|巨龙星球|龙之星|龙星)/i },
  { id: 'chimerical_den', pattern: /(?:chimerical[_ ]?den|奇美拉巢穴|奇美拉)/i },
  { id: 'sinister_circus', pattern: /(?:sinister[_ ]?circus|邪恶马戏团|诡异马戏团|马戏团)/i },
  { id: 'enchanted_fortress', pattern: /(?:enchanted[_ ]?fortress|附魔堡垒)/i },
  { id: 'pirate_cove', pattern: /(?:pirate[_ ]?cove|海盗湾)/i },
  { id: 'constellation_temple', pattern: /(?:constellation[_ ]?temple|星象神殿|星座神殿|星辰神殿)/i },
];

export function classifyCombatZone(
  actionTextOrHrid: string | null | undefined,
): CombatZoneId | null {
  if (!actionTextOrHrid) return null;
  const s = actionTextOrHrid.trim();
  if (!s) return null;
  for (const rule of COMBAT_ZONE_RULES) {
    if (rule.pattern.test(s)) {
      return rule.id;
    }
  }
  return null;
}

const CN_MONSTER_SLUGS: Readonly<Record<string, string>> = Object.freeze({
  磁力魔像: 'magnetic_golem',
  花岗岩魔像: 'granite_golem',
  钟乳石魔像: 'stalactite_golem',
  黑曜石魔像: 'obsidian_golem',
  水晶巨像: 'crystal_colossus',
  熔岩魔像: 'lava_golem',
  钢铁魔像: 'iron_golem',
  冰火巨龙: 'frostfire_dragon',
  远古巨龙: 'ancient_dragon',
  远古星龙: 'ancient_dragon',
  长老龙: 'elder_dragon',
  红龙: 'red_dragon',
  蓝龙: 'blue_dragon',
  绿龙: 'green_dragon',
  黑龙: 'black_dragon',
  吸血鬼: 'vampire',
  吸血鬼领主: 'vampire_lord',
  狼人: 'werewolf',
  奶牛: 'cow',
  史莱姆: 'slimy',
  青蛙: 'frog',
  毒蛙: 'venomous_frog',
  螃蟹: 'crab',
  海妖: 'leviathan',
  树人: 'treant',
  远古树人: 'ancient_treant',
  哥布林酋长: 'gobo_chieftain',
  眼球: 'eye',
  凝视者: 'the_watcher',
  大法师: 'archmage',
  黑熊: 'black_bear',
  灰熊: 'grizzly_bear',
  北极熊: 'polar_bear',
  熊猫: 'panda',
  炎魔: 'balrog',
  狮鹫: 'griffin',
  蝎尾狮: 'manticore',
  邪恶小丑: 'wicked_clown',
  附魔皇后: 'enchanted_queen',
  海盗船长: 'pirate_captain',
  星辰主宰: 'celestial_sovereign',
});

export function normalizeMonsterId(
  nameOrHrid: string | null | undefined,
  fallbackZone: CombatZoneId = 'dragon_planet',
): string {
  if (!nameOrHrid) {
    return getCombatBiome(fallbackZone).defaultMonsters[0] ?? 'ancient_dragon';
  }
  const trimmed = nameOrHrid.trim();
  if (!trimmed) {
    return getCombatBiome(fallbackZone).defaultMonsters[0] ?? 'ancient_dragon';
  }
  for (const [cn, slug] of Object.entries(CN_MONSTER_SLUGS)) {
    if (trimmed.includes(cn)) return slug;
  }
  const tail = trimmed.includes('/') ? trimmed.split('/').filter(Boolean).pop() ?? trimmed : trimmed;
  const cleaned = tail
    .replace(/\[.*?\]/g, '')
    .replace(/\(.*?\)/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) {
    return getCombatBiome(fallbackZone).defaultMonsters[0] ?? 'ancient_dragon';
  }
  if (cleaned === 'ancient_star_dragon') return 'ancient_dragon';
  return cleaned;
}

export function classifyCombatStyle(
  weaponOrAbility: string | null | undefined,
): CombatStyle {
  if (!weaponOrAbility) return 'slash';
  const s = weaponOrAbility.toLowerCase();
  if (/(?:nature[_ ]?staff|entangle|vine|thorn|heal|缠绕|自然|治疗|荆棘)/.test(s)) {
    return 'magic_nature';
  }
  if (/(?:water[_ ]?staff|frost|ice|aqua|水杖|冰杖|水击|冰箭)/.test(s)) {
    return 'magic_water';
  }
  if (/(?:fire[_ ]?staff|flame|pyro|fireball|meteor|火杖|火球|烈焰|流星)/.test(s)) {
    return 'magic_fire';
  }
  if (/(?:bow|crossbow|arrow|bolt|ranged|shot|弓|弩|箭|远程)/.test(s)) {
    return 'ranged';
  }
  if (/(?:mace|hammer|club|bulwark|shield|flail|smash|锤|盾|钝击)/.test(s)) {
    return 'smash';
  }
  if (/(?:spear|lance|dagger|rapier|trident|stab|poke|impale|长矛|匕首|刺击|突刺)/.test(s)) {
    return 'stab';
  }
  return 'slash';
}

export function classifyCombatStyleFromStats(combatStats: unknown): CombatStyle | null {
  if (!combatStats || typeof combatStats !== 'object') return null;
  const stats = combatStats as Record<string, unknown>;
  const hrids = Array.isArray(stats.combatStyleHrids)
    ? stats.combatStyleHrids.filter((v): v is string => typeof v === 'string').map((v) => v.toLowerCase())
    : [];
  if (hrids.length === 0) return null;
  const dmgType = typeof stats.damageType === 'string' ? stats.damageType.toLowerCase() : '';
  const joined = hrids.join(' ');
  if (joined.includes('magic')) {
    if (dmgType.includes('fire')) return 'magic_fire';
    if (dmgType.includes('water')) return 'magic_water';
    if (dmgType.includes('nature')) return 'magic_nature';
    return 'magic_nature';
  }
  if (joined.includes('ranged')) return 'ranged';
  if (joined.includes('smash')) return 'smash';
  if (joined.includes('stab')) return 'stab';
  if (joined.includes('slash')) return 'slash';
  return null;
}

function extractAbilitySlug(hrid: unknown): string | null {
  if (typeof hrid !== 'string') return null;
  const trimmed = hrid.trim();
  if (!trimmed) return null;
  const tail = trimmed.split('/').filter(Boolean).pop() ?? trimmed;
  return tail.trim() || null;
}

function isAutoAttackLabel(name: string | null | undefined): boolean {
  if (!name) return true;
  return /^(?:auto[_ ]?attack|自动攻击|普通攻击)$/i.test(name.trim());
}

const IDLE_PATTERN =
  /^(?:\s*|idle|none|resting|doing nothing|no active action|空闲|待机|休息|无动作)$/i;

/**
 * Pure 1:1 classifier mapping any MWI action name or HRID (EN or CN)
 * into one of the 13 distinct Pixel World skill stations or 'idle'.
 */
export function classifyActionCategory(
  actionTextOrHrid: string | null | undefined,
): IslandZone {
  if (!actionTextOrHrid) return 'idle';
  const normalized = actionTextOrHrid.trim();
  if (!normalized || IDLE_PATTERN.test(normalized)) {
    return 'idle';
  }

  for (const pass of [HRID_RULES, SKILL_VERB_RULES]) {
    for (const rule of pass) {
      for (const pattern of rule.patterns) {
        if (pattern.test(normalized)) {
          return rule.zone;
        }
      }
    }
  }

  if (classifyCombatZone(normalized) !== null) {
    return 'combat';
  }

  for (const rule of NOUN_FALLBACK_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(normalized)) {
        return rule.zone;
      }
    }
  }

  return 'idle';
}

export function humanizeHridSegment(hrid: string | null | undefined): string {
  if (!hrid) return '';
  const cleaned = hrid.split('::')[0] ?? hrid;
  const parts = cleaned.split('/').filter(Boolean);
  const tail = parts[parts.length - 1] ?? cleaned;
  return tail
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value > 1 && value <= 100) return Math.min(1, Math.max(0, value / 100));
  return Math.min(1, Math.max(0, value));
}

function parseProgressFromElement(el: HTMLElement | null): number {
  if (!el) return 0;

  const ariaNow = el.getAttribute('aria-valuenow');
  const ariaMax = el.getAttribute('aria-valuemax');
  if (ariaNow !== null) {
    const now = Number.parseFloat(ariaNow);
    const max = ariaMax !== null ? Number.parseFloat(ariaMax) : 100;
    if (Number.isFinite(now) && Number.isFinite(max) && max > 0) {
      return clampProgress(now / max);
    }
  }

  const dataProgress = el.getAttribute('data-progress');
  if (dataProgress !== null) {
    const parsed = Number.parseFloat(dataProgress);
    if (Number.isFinite(parsed)) return clampProgress(parsed);
  }

  const fill = queryFirst<HTMLElement>(MWI_SELECTORS.progressFill, el) ?? el;

  // Check CSS transform scaleX on live MWI ProgressBar_innerBar (e.g. matrix(0.42, 0, 0, 1, 0, 0))
  if (typeof getComputedStyle === 'function') {
    try {
      const cs = getComputedStyle(fill);
      const tf = cs?.transform;
      if (tf && tf !== 'none') {
        const m = tf.match(/^matrix\(\s*([0-9.eE+-]+)\s*,\s*([0-9.eE+-]+)/);
        if (m) {
          const scaleX = Number.parseFloat(m[1]);
          const skewY = Number.parseFloat(m[2]);
          if (Number.isFinite(scaleX) && Math.abs(skewY) < 1e-4 && scaleX >= 0 && scaleX < 0.999) {
            return clampProgress(scaleX);
          }
        }
      }
    } catch {
      // Ignore computed style error in non-DOM test harnesses
    }
  }

  const widthStyle = fill.style?.width;
  let inlineWidthPct: number | null = null;
  if (widthStyle && widthStyle.endsWith('%')) {
    const pct = Number.parseFloat(widthStyle);
    if (Number.isFinite(pct)) {
      if (pct > 0 && pct < 99.9) return clampProgress(pct / 100);
      inlineWidthPct = pct;
    }
  }

  // Fallback: compute rendered pixel width ratio when CSS transform/width is computed
  if (
    fill !== el &&
    typeof el.getBoundingClientRect === 'function' &&
    typeof fill.getBoundingClientRect === 'function'
  ) {
    const outerRect = el.getBoundingClientRect();
    const innerRect = fill.getBoundingClientRect();
    if (outerRect.width > 0 && innerRect.width >= 0) {
      return clampProgress(innerRect.width / outerRect.width);
    }
  }

  if (inlineWidthPct !== null) {
    return clampProgress(inlineWidthPct / 100);
  }

  const textMatch = (el.textContent ?? '').match(/(\d+(?:\.\d+)?)\s*%/);
  if (textMatch) {
    return clampProgress(Number.parseFloat(textMatch[1]) / 100);
  }

  return 0;
}

export function classifyWeaponTier(hridOrName: string | null | undefined): WeaponTier {
  if (!hridOrName) return 'holy';
  const s = hridOrName.toLowerCase();
  if (/(radiant|solar|astral|sun|eternal|mythic|光辉|耀阳|永恒)/.test(s)) {
    return 'radiant';
  }
  if (/(celestial|starlight|cosmic|dragon|arcane|void|天界|星辰|巨龙|奥术)/.test(s)) {
    return 'celestial';
  }
  if (/(holy|rainbow|crimson|paladin|gold|神圣|彩虹|猩红)/.test(s)) {
    return 'holy';
  }
  return 'novice';
}

export function classifyArmorTier(hridOrName: string | null | undefined): ArmorTier {
  if (!hridOrName) return 'plate';
  const s = hridOrName.toLowerCase();
  if (/(celestial|radiant|astral|cosmic|天界|光辉|星辰)/.test(s)) return 'celestial';
  if (/(plate|cheese|holy|crimson|iron|steel|铠甲|板甲|神圣)/.test(s)) return 'plate';
  if (/(leather|hide|scale|皮甲|龙鳞)/.test(s)) return 'leather';
  return 'cloth';
}

export function extractTargetSlug(actionHrid: string | null | undefined): string | null {
  if (!actionHrid) return null;
  const parts = actionHrid.split('::')[0].split('/').filter(Boolean);
  const tail = parts[parts.length - 1]?.trim();
  return tail ? tail.toLowerCase() : null;
}

export function classifyMaterialTier(
  actionHrid?: string | null,
  targetSlug?: string | null,
  actionName?: string | null,
): MaterialTier {
  const s = `${actionHrid ?? ''} ${targetSlug ?? ''} ${actionName ?? ''}`.toLowerCase();
  if (/(eternal|starlight|celestial|永恒|星光|天界)/.test(s)) {
    return 'eternal';
  }
  if (/(holy|radiant|star_|cosmic|astral|mythic|solar|sun|神圣|光辉|星辰)/.test(s)) {
    return 'holy';
  }
  if (/(rainbow|prismatic|彩虹|棱镜)/.test(s)) return 'rainbow';
  if (/(arcane|void|abyssal|purpleheart|ginkgo|mystic|sorcerer|obsidian|奥术|神秘|虚空|深渊|紫心)/.test(s)) {
    return 'arcane';
  }
  if (/(crimson|redwood|infernal|lava|ruby|volcanic|flame|fire|绛红|猩红|红木|熔岩|烈焰)/.test(s)) {
    return 'crimson';
  }
  if (/(burble|purple|深紫)/.test(s)) {
    return 'burble';
  }
  if (/(azure|frost|ice|aqua|sapphire|crystal|cobalt|birch|cedar|蔚蓝|冰霜|水晶|天蓝|白桦)/.test(s)) {
    return 'azure';
  }
  if (/(verdant|emerald|jade|nature|bamboo|moss|forest|翡翠|翠绿|自然|竹)/.test(s)) {
    return 'verdant';
  }
  return 'standard';
}

export function parseEnhancingLevel(
  primaryItemHash?: string | null,
  actionName?: string | null,
): number | null {
  if (primaryItemHash) {
    const m = primaryItemHash.match(/::\+?(\d+)\s*$/);
    if (m) return Number.parseInt(m[1], 10);
    // Item hash present without ::+N suffix represents base +0 item
    if (primaryItemHash.includes('/items/')) return 0;
  }
  if (actionName) {
    const m = actionName.match(/\+(\d+)\b/);
    if (m) return Number.parseInt(m[1], 10);
  }
  return null;
}

export function classifyAlchemyMode(
  actionHrid?: string | null,
  actionName?: string | null,
): AlchemyMode {
  const s = `${actionHrid ?? ''} ${actionName ?? ''}`.toLowerCase();
  if (/(coinify|点金)/.test(s)) return 'coinify';
  if (/(decompose|分解)/.test(s)) return 'decompose';
  if (/(transmute|转化)/.test(s)) return 'transmute';
  return null;
}

export function parseDurationFromProgressElement(el: HTMLElement | null): number {
  if (!el) return 0;
  const fill = queryFirst<HTMLElement>(MWI_SELECTORS.progressFill, el);
  for (const node of fill && fill !== el ? [el, fill] : [el]) {
    const cssVar = node.style?.getPropertyValue?.('--duration')?.trim() ?? '';
    if (cssVar) {
      const parsed = Number.parseFloat(cssVar);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    const styleAttr = node.getAttribute?.('style') ?? '';
    const styleMatch = styleAttr.match(/--duration\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
    if (styleMatch) {
      const parsed = Number.parseFloat(styleMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const textMatch = (el.textContent ?? '').match(/(\d+(?:\.\d+)?)\s*s\b/i);
  if (textMatch) {
    const parsed = Number.parseFloat(textMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

export interface FiberSnapshot {
  actionHrid?: string;
  actionName?: string;
  progress?: number;
  currentCount?: number | null;
  maxCount?: number | null;
  queueLength?: number;
  actionUpdatedAt?: string | null;
  recentLootCounter?: number | null;
  recentLootItems?: readonly unknown[];
  primaryItemHash?: string | null;
  monsterName?: string | null;
  characterName?: string;
  playerHp?: number | null;
  playerMaxHp?: number | null;
  bossHp?: number | null;
  bossMaxHp?: number | null;
  weaponHrid?: string | null;
  armorHrid?: string | null;
  allies?: CombatActor[];
  enemies?: CombatActor[];
}

function readActorFiberExtras(rec: Record<string, unknown>): Partial<CombatActor> {
  const out: Record<string, unknown> = {};
  if (typeof rec.preparingAbilityHrid === 'string' && rec.preparingAbilityHrid.trim()) {
    out.preparingAbilityHrid = rec.preparingAbilityHrid.trim();
  }
  if (typeof rec.isPreparingAutoAttack === 'boolean') out.isPreparingAutoAttack = rec.isPreparingAutoAttack;
  if (typeof rec.attackAttemptCounter === 'number') out.attackAttemptCounter = rec.attackAttemptCounter;
  if (typeof rec.damageSplatCounter === 'number') out.damageSplatCounter = rec.damageSplatCounter;
  if (typeof rec.criticalDamageSplatCounter === 'number') {
    out.criticalDamageSplatCounter = rec.criticalDamageSplatCounter;
  }
  return out as Partial<CombatActor>;
}

/**
 * Pure read-only extractor for MWI `gameCore.state` objects (or React component state).
 * Inspects `characterActions[0]` (`actionHrid`, `currentCount`, `maxCount`,
 * `primaryItemHash`), active `monsters` / `combatUnit`, and `character.name`.
 */
export function extractGameCoreState(candidate: unknown): FiberSnapshot | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const root = candidate as Record<string, unknown>;
  const stateObj =
    root.state && typeof root.state === 'object'
      ? (root.state as Record<string, unknown>)
      : root;

  const snapshot: FiberSnapshot = {};

  // 1. characterActions[0] + queueLength + recentLootCounter
  const actions = stateObj.characterActions;
  if (Array.isArray(actions) && actions.length > 0) {
    snapshot.queueLength = actions.length;
    const first = actions[0] as Record<string, unknown> | null | undefined;
    if (first && typeof first === 'object') {
      if (typeof first.actionHrid === 'string' && first.actionHrid.trim()) {
        snapshot.actionHrid = first.actionHrid.trim();
      }
      if (typeof first.currentCount === 'number' && Number.isFinite(first.currentCount)) {
        snapshot.currentCount = first.currentCount;
      }
      if (typeof first.maxCount === 'number' && Number.isFinite(first.maxCount)) {
        snapshot.maxCount = first.maxCount;
      }
      if (typeof first.primaryItemHash === 'string' && first.primaryItemHash.trim()) {
        snapshot.primaryItemHash = first.primaryItemHash.trim();
      }
      if (typeof first.updatedAt === 'string' && first.updatedAt.trim()) {
        snapshot.actionUpdatedAt = first.updatedAt.trim();
      }
      if (typeof first.progress === 'number' && Number.isFinite(first.progress)) {
        snapshot.progress = clampProgress(first.progress);
      }
    }
  }
  if (typeof stateObj.recentLootCounter === 'number' && Number.isFinite(stateObj.recentLootCounter)) {
    snapshot.recentLootCounter = stateObj.recentLootCounter;
  }
  if (Array.isArray(stateObj.recentLootItems)) {
    snapshot.recentLootItems = stateObj.recentLootItems;
  }

  // 2. Active monsters[] (multi-actor roster + primary boss summary)
  const monsters =
    (Array.isArray(stateObj.monsters) ? stateObj.monsters : null) ??
    (Array.isArray(stateObj.combatMonsters) ? stateObj.combatMonsters : null);
  if (monsters && monsters.length > 0) {
    const zoneHint = classifyCombatZone(snapshot.actionHrid ?? snapshot.actionName) ?? 'dragon_planet';
    const parsedEnemies: CombatActor[] = [];
    for (let i = 0; i < Math.min(5, monsters.length); i++) {
      const m = monsters[i];
      if (!m || typeof m !== 'object') continue;
      const mRec = m as Record<string, unknown>;
      const details = mRec.combatDetails as Record<string, unknown> | undefined;
      const rawName =
        (typeof details?.name === 'string' && details.name.trim()) ||
        (typeof mRec.name === 'string' && mRec.name.trim()) ||
        (typeof mRec.hrid === 'string' ? humanizeHridSegment(mRec.hrid) : `Enemy ${i + 1}`);
      const hpRaw = details?.currentHitpoints ?? mRec.currentHitpoints;
      const maxHpRaw = details?.maxHitpoints ?? mRec.maxHitpoints;
      const mpRaw = details?.currentManapoints ?? mRec.currentManapoints;
      const maxMpRaw = details?.maxManapoints ?? mRec.maxManapoints;
      const maxHp = typeof maxHpRaw === 'number' && maxHpRaw > 0 ? maxHpRaw : 1000;
      const hp = typeof hpRaw === 'number' && Number.isFinite(hpRaw) ? Math.max(0, hpRaw) : maxHp;
      const maxMp = typeof maxMpRaw === 'number' && maxMpRaw > 0 ? maxMpRaw : 200;
      const mp = typeof mpRaw === 'number' && Number.isFinite(mpRaw) ? Math.max(0, mpRaw) : maxMp;
      const extras = readActorFiberExtras(mRec);
      const castName =
        (typeof mRec.castingAbilityName === 'string' && mRec.castingAbilityName.trim()) ||
        extractAbilitySlug(extras.preparingAbilityHrid) ||
        (typeof mRec.abilityHrid === 'string' ? humanizeHridSegment(mRec.abilityHrid) : null) ||
        (extras.isPreparingAutoAttack ? 'Auto Attack' : null);
      const mSlug = normalizeMonsterId(
        typeof mRec.hrid === 'string' ? mRec.hrid : rawName,
        zoneHint,
      );
      parsedEnemies.push({
        id: `enemy_${i}_${mSlug}`,
        name: rawName,
        isAlly: false,
        monsterId: mSlug,
        hp,
        maxHp,
        mp,
        maxMp,
        alive: hp > 0,
        combatStyle:
          classifyCombatStyleFromStats(details?.combatStats ?? mRec.combatStats) ??
          classifyCombatStyle(castName ?? mSlug),
        weaponTier: 'novice',
        castingAbilityName: castName,
        castProgress: typeof mRec.castProgress === 'number' ? clampProgress(mRec.castProgress) : 0,
        castSeq: typeof mRec.castSeq === 'number' ? mRec.castSeq : 0,
        ...extras,
      });
    }
    if (parsedEnemies.length > 0) {
      snapshot.enemies = parsedEnemies;
      const primary = parsedEnemies.find((e) => e.alive) ?? parsedEnemies[0];
      snapshot.monsterName = primary.name;
      snapshot.bossHp = primary.hp;
      snapshot.bossMaxHp = primary.maxHp;
    }
  } else if (stateObj.combatUnit && typeof stateObj.combatUnit === 'object') {
    const unit = stateObj.combatUnit as Record<string, unknown>;
    const target = (unit.target ?? unit.monster ?? unit) as Record<string, unknown>;
    const details = target.combatDetails as Record<string, unknown> | undefined;
    const rawName =
      (typeof target.monsterName === 'string' && target.monsterName.trim()) ||
      (typeof details?.name === 'string' && details.name.trim()) ||
      (typeof target.hrid === 'string' ? humanizeHridSegment(target.hrid) : '');
    if (rawName && target.isPlayer !== true) {
      snapshot.monsterName = rawName;
    }
    const bHp = details?.currentHitpoints ?? target.currentHitpoints;
    const bMaxHp = details?.maxHitpoints ?? target.maxHitpoints;
    if (typeof bHp === 'number' && Number.isFinite(bHp)) {
      snapshot.bossHp = Math.max(0, bHp);
    }
    if (typeof bMaxHp === 'number' && Number.isFinite(bMaxHp) && bMaxHp > 0) {
      snapshot.bossMaxHp = bMaxHp;
    }
  }

  // 2b. Party players[] (multi-actor allies + primary player HP)
  const players = Array.isArray(stateObj.players) ? stateObj.players : null;
  if (players && players.length > 0) {
    const parsedAllies: CombatActor[] = [];
    for (let i = 0; i < Math.min(5, players.length); i++) {
      const p = players[i];
      if (!p || typeof p !== 'object') continue;
      const pRec = p as Record<string, unknown>;
      const pDetails = pRec.combatDetails as Record<string, unknown> | undefined;
      const pName =
        (typeof pDetails?.name === 'string' && pDetails.name.trim()) ||
        (typeof pRec.name === 'string' && pRec.name.trim()) ||
        `Hero ${i + 1}`;
      const hpRaw = pDetails?.currentHitpoints ?? pRec.currentHitpoints;
      const maxHpRaw = pDetails?.maxHitpoints ?? pRec.maxHitpoints;
      const mpRaw = pDetails?.currentManapoints ?? pRec.currentManapoints;
      const maxMpRaw = pDetails?.maxManapoints ?? pRec.maxManapoints;
      const maxHp = typeof maxHpRaw === 'number' && maxHpRaw > 0 ? maxHpRaw : 1000;
      const hp = typeof hpRaw === 'number' && Number.isFinite(hpRaw) ? Math.max(0, hpRaw) : maxHp;
      const maxMp = typeof maxMpRaw === 'number' && maxMpRaw > 0 ? maxMpRaw : 300;
      const mp = typeof mpRaw === 'number' && Number.isFinite(mpRaw) ? Math.max(0, mpRaw) : maxMp;
      const extras = readActorFiberExtras(pRec);
      const castName =
        (typeof pRec.castingAbilityName === 'string' && pRec.castingAbilityName.trim()) ||
        extractAbilitySlug(extras.preparingAbilityHrid) ||
        (typeof pRec.abilityHrid === 'string' ? humanizeHridSegment(pRec.abilityHrid) : null) ||
        (extras.isPreparingAutoAttack ? 'Auto Attack' : null);
      const weaponHint =
        (typeof pRec.weaponHrid === 'string' && pRec.weaponHrid) || castName || '';
      const styleFromStats = classifyCombatStyleFromStats(pDetails?.combatStats ?? pRec.combatStats);
      parsedAllies.push({
        id: `ally_${i}_${pName}`,
        name: pName,
        isAlly: true,
        monsterId: null,
        hp,
        maxHp,
        mp,
        maxMp,
        alive: hp > 0,
        combatStyle: styleFromStats ?? classifyCombatStyle(weaponHint),
        weaponTier: classifyWeaponTier(weaponHint),
        castingAbilityName: castName,
        castProgress: typeof pRec.castProgress === 'number' ? clampProgress(pRec.castProgress) : 0,
        castSeq: typeof pRec.castSeq === 'number' ? pRec.castSeq : 0,
        ...extras,
      });
    }
    if (parsedAllies.length > 0) {
      snapshot.allies = parsedAllies;
      snapshot.playerHp = parsedAllies[0].hp;
      snapshot.playerMaxHp = parsedAllies[0].maxHp;
    }
  } else if (stateObj.combatPlayer && typeof stateObj.combatPlayer === 'object') {
    const playerRec = stateObj.combatPlayer as Record<string, unknown>;
    const pDetails = playerRec.combatDetails as Record<string, unknown> | undefined;
    const pHp = pDetails?.currentHitpoints ?? playerRec.currentHitpoints;
    const pMaxHp = pDetails?.maxHitpoints ?? playerRec.maxHitpoints;
    if (typeof pHp === 'number' && Number.isFinite(pHp)) {
      snapshot.playerHp = Math.max(0, pHp);
    }
    if (typeof pMaxHp === 'number' && Number.isFinite(pMaxHp) && pMaxHp > 0) {
      snapshot.playerMaxHp = pMaxHp;
    }
  }

  // 2c. Equipped weapon / body armor from characterItems
  const charItems = Array.isArray(stateObj.characterItems) ? stateObj.characterItems : null;
  if (charItems) {
    for (const raw of charItems) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const loc = typeof item.itemLocationHrid === 'string' ? item.itemLocationHrid : '';
      const hrid = typeof item.itemHrid === 'string' ? item.itemHrid : '';
      if (!hrid) continue;
      if (loc.includes('main_hand') || loc.includes('two_hand')) {
        snapshot.weaponHrid = hrid;
      } else if (loc.includes('/body')) {
        snapshot.armorHrid = hrid;
      }
    }
  }

  // 3. Character name
  if (stateObj.character && typeof stateObj.character === 'object') {
    const charRec = stateObj.character as Record<string, unknown>;
    if (typeof charRec.name === 'string' && charRec.name.trim()) {
      snapshot.characterName = charRec.name.trim();
    }
  }

  return Object.keys(snapshot).length > 0 ? snapshot : null;
}

function scoreBattleProps(p: unknown): number {
  if (!p || typeof p !== 'object') return -1;
  const r = p as Record<string, unknown>;
  if (!Array.isArray(r.players) || !Array.isArray(r.monsters)) return -1;
  const players = r.players as unknown[];
  const monsters = r.monsters as unknown[];
  if (players.length === 0 && monsters.length === 0) return -1;
  let score = players.length + monsters.length;
  for (const list of [players, monsters]) {
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      score +=
        (typeof o.attackAttemptCounter === 'number' ? o.attackAttemptCounter : 0) +
        (typeof o.damageSplatCounter === 'number' ? o.damageSplatCounter : 0) +
        (typeof o.criticalDamageSplatCounter === 'number' ? o.criticalDamageSplatCounter : 0);
    }
  }
  return score;
}

function pickFreshestBattleFiber(
  fiber: Record<string, unknown>,
): { props: Record<string, unknown>; fiber: Record<string, unknown> } | null {
  const alt = fiber.alternate as Record<string, unknown> | undefined;
  const curScore = scoreBattleProps(fiber.memoizedProps);
  const altScore = alt ? scoreBattleProps(alt.memoizedProps) : -1;
  if (curScore < 0 && altScore < 0) return null;
  if (alt && altScore > curScore) {
    return { props: alt.memoizedProps as Record<string, unknown>, fiber: alt };
  }
  return curScore >= 0
    ? { props: fiber.memoizedProps as Record<string, unknown>, fiber }
    : alt
      ? { props: alt.memoizedProps as Record<string, unknown>, fiber: alt }
      : null;
}

function bfsReactRootFiber<T>(
  rootEl: Element | null,
  cachedFiber: Record<string, unknown> | null | undefined,
  maxNodes: number,
  picker: (fiber: Record<string, unknown>) => T | null,
): T | null {
  try {
    if (cachedFiber && typeof cachedFiber === 'object') {
      const hit = picker(cachedFiber);
      if (hit) return hit;
    }
    if (!rootEl) return null;
    const rec = rootEl as unknown as Record<string, unknown>;
    const c = rec._reactRootContainer as Record<string, unknown> | undefined;
    const ir = c?._internalRoot as Record<string, unknown> | undefined;
    const ck = !c && !ir ? Object.keys(rec).find((k) => k.startsWith('__reactContainer$')) : undefined;
    const startNode = (c?.current ?? ir?.current ?? (ck ? rec[ck] : undefined)) as
      | Record<string, unknown>
      | undefined;
    if (!startNode || typeof startNode !== 'object') return null;

    const queue: Record<string, unknown>[] = [startNode];
    const visited = new Set<Record<string, unknown>>();
    for (let head = 0; head < queue.length && visited.size < maxNodes; head++) {
      const node = queue[head];
      if (!node || visited.has(node)) continue;
      visited.add(node);
      const hit = picker(node);
      if (hit) return hit;
      for (const next of [node.child, node.sibling]) {
        if (next && typeof next === 'object' && !visited.has(next as Record<string, unknown>)) {
          queue.push(next as Record<string, unknown>);
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function findLiveBattleFiberProps(
  rootEl: Element | null,
  cachedFiber?: Record<string, unknown> | null,
  maxNodes = 6000,
): { props: Record<string, unknown>; fiber: Record<string, unknown> } | null {
  return bfsReactRootFiber(rootEl, cachedFiber, maxNodes, pickFreshestBattleFiber);
}

function scoreSkillingState(obj: unknown): number {
  if (!obj || typeof obj !== 'object') return -1;
  const r = obj as Record<string, unknown>;
  if (!Array.isArray(r.characterActions)) return -1;
  const first = (r.characterActions as unknown[])[0] as Record<string, unknown> | undefined;
  let score = r.characterActions.length > 0 ? 10 : 1;
  if (first && typeof first === 'object') {
    if (typeof first.actionHrid === 'string' && first.actionHrid.trim()) score += 100;
    if (typeof first.currentCount === 'number' && Number.isFinite(first.currentCount)) score += first.currentCount;
    if (typeof first.updatedAt === 'string') {
      const ts = Date.parse(first.updatedAt);
      if (Number.isFinite(ts)) score += (ts % 1e9) * 1e-6;
    }
  }
  if (typeof r.recentLootCounter === 'number' && Number.isFinite(r.recentLootCounter)) score += r.recentLootCounter * 0.5;
  return score;
}

function pickFreshestSkillingFiber(
  fiber: Record<string, unknown>,
): { state: Record<string, unknown>; fiber: Record<string, unknown> } | null {
  let best: { state: Record<string, unknown>; fiber: Record<string, unknown>; score: number } | null = null;
  const inspect = (f: Record<string, unknown> | undefined): void => {
    if (!f || typeof f !== 'object') return;
    for (const cand of [(f.stateNode as Record<string, unknown> | undefined)?.state, f.memoizedProps]) {
      const s = scoreSkillingState(cand);
      if (s >= 0 && (!best || s > best.score)) best = { state: cand as Record<string, unknown>, fiber: f, score: s };
    }
  };
  inspect(fiber);
  inspect(fiber.alternate as Record<string, unknown> | undefined);
  return best ? { state: (best as { state: Record<string, unknown>; fiber: Record<string, unknown> }).state, fiber: (best as { state: Record<string, unknown>; fiber: Record<string, unknown> }).fiber } : null;
}

export function findLiveSkillingFiberState(
  rootEl: Element | null,
  cachedFiber?: Record<string, unknown> | null,
  maxNodes = 300,
): { state: Record<string, unknown>; fiber: Record<string, unknown> } | null {
  return bfsReactRootFiber(rootEl, cachedFiber, maxNodes, pickFreshestSkillingFiber);
}

/**
 * Safely walks React Fiber nodes on a DOM element in strictly read-only mode
 * to locate either `gameCore.state` or direct action props.
 * Never mutates React internals or dispatches events.
 */
function readFiberSnapshot(el: Element | null, maxSteps = 45): FiberSnapshot | null {
  if (!el) return null;
  try {
    const record = el as unknown as Record<string, unknown>;
    const fiberKey = Object.keys(record).find(
      (k) =>
        k.startsWith('__reactFiber$') ||
        k.startsWith('__reactContainer$') ||
        k.startsWith('__reactProps$'),
    );
    if (!fiberKey) return null;

    const startNode = record[fiberKey] as Record<string, unknown> | undefined;
    if (!startNode || typeof startNode !== 'object') return null;

    const directProps = (startNode.memoizedProps ?? startNode) as Record<string, unknown>;
    const merged: FiberSnapshot = {};

    if (typeof directProps.actionHrid === 'string') {
      merged.actionHrid = directProps.actionHrid;
    }
    if (typeof directProps.actionName === 'string') {
      merged.actionName = directProps.actionName;
    }
    if (typeof directProps.progress === 'number') {
      merged.progress = clampProgress(directProps.progress);
    }
    if (typeof directProps.currentCount === 'number') {
      merged.currentCount = directProps.currentCount;
    }
    if (typeof directProps.maxCount === 'number') {
      merged.maxCount = directProps.maxCount;
    }
    if (typeof directProps.primaryItemHash === 'string') {
      merged.primaryItemHash = directProps.primaryItemHash;
    }
    if (typeof directProps.monsterName === 'string') {
      merged.monsterName = directProps.monsterName;
    }

    // Walk up `.return` chain and shallow `.child` chain to find `gameCore` / `characterActions`
    const inspectNode = (node: Record<string, unknown>): FiberSnapshot | null => {
      const stateNode = node.stateNode as Record<string, unknown> | undefined;
      if (stateNode && typeof stateNode === 'object') {
        const fromGameCore =
          extractGameCoreState(stateNode.gameCore) ??
          extractGameCoreState(stateNode.state);
        if (fromGameCore) return fromGameCore;
      }
      const mProps = node.memoizedProps as Record<string, unknown> | undefined;
      if (mProps && typeof mProps === 'object') {
        const fromProps =
          extractGameCoreState(mProps.gameCore) ??
          extractGameCoreState(mProps);
        if (fromProps) return fromProps;
      }
      return null;
    };

    let cursor: Record<string, unknown> | undefined = startNode;
    for (let i = 0; i < maxSteps && cursor; i++) {
      const found = inspectNode(cursor);
      if (found) {
        return { ...merged, ...found };
      }
      cursor = cursor.return as Record<string, unknown> | undefined;
    }

    // Shallow downward scan from container root (e.g. #root)
    cursor = startNode;
    for (let i = 0; i < Math.min(20, maxSteps) && cursor; i++) {
      const found = inspectNode(cursor);
      if (found) {
        return { ...merged, ...found };
      }
      cursor = cursor.child as Record<string, unknown> | undefined;
    }

    return Object.keys(merged).length > 0 ? merged : null;
  } catch {
    return null;
  }
}

/**
 * Pure 1:1 action completion detector.
 * Returns true ONLY when an active (non-idle) action genuinely completes
 * via `currentCount` increment or progress bar wrap-around.
 * Never fires when paused, idle, or switching actions.
 */
export function detectActionCompletion(
  prev: Pick<MirrorState, 'zone' | 'actionHrid' | 'actionName' | 'progress' | 'currentCount'>,
  next: Pick<MirrorState, 'zone' | 'actionHrid' | 'actionName' | 'progress' | 'currentCount'>,
): boolean {
  if (next.zone === 'idle' || prev.zone !== next.zone) {
    return false;
  }

  const sameAction =
    prev.actionHrid && next.actionHrid
      ? prev.actionHrid === next.actionHrid
      : prev.actionName === next.actionName;
  if (!sameAction) {
    return false;
  }

  // Priority 1: Exact MWI characterActions[0].currentCount increment
  if (
    typeof next.currentCount === 'number' &&
    typeof prev.currentCount === 'number'
  ) {
    if (next.currentCount > prev.currentCount) {
      return true;
    }
    // When currentCount is present and unchanged, do NOT fire a fake completion
    // unless progress clearly wrapped from >0.85 to <0.15 (count lag edge case)
    return prev.progress > 0.85 && next.progress < 0.15;
  }

  // Priority 2: DOM progress bar wrap-around (or hitting 100% from <99%)
  if (prev.progress > 0.65 && next.progress < 0.35) {
    return true;
  }
  if (prev.progress < 0.99 && next.progress >= 0.99) {
    return true;
  }

  return false;
}

function readLootDeltas(root: ParentNode): LootDelta[] {
  const results: LootDelta[] = [];
  for (const selector of MWI_SELECTORS.lootEntry) {
    try {
      const nodes = root.querySelectorAll<HTMLElement>(selector);
      for (const node of nodes) {
        const item =
          node.getAttribute('data-mwi-loot') ??
          (node.textContent ?? '').trim();
        const amountAttr = node.getAttribute('data-amount');
        const amount = amountAttr ? Number.parseInt(amountAttr, 10) : 1;
        if (item) {
          results.push({
            item,
            amount: Number.isFinite(amount) ? amount : 1,
            timestamp: Date.now(),
          });
        }
        if (results.length >= 6) return results;
      }
    } catch {
      // Ignore selector error
    }
  }
  return results;
}

function readXpDeltas(root: ParentNode): XpDelta[] {
  const results: XpDelta[] = [];
  for (const selector of MWI_SELECTORS.xpEntry) {
    try {
      const nodes = root.querySelectorAll<HTMLElement>(selector);
      for (const node of nodes) {
        const skill =
          node.getAttribute('data-mwi-xp') ?? (node.textContent ?? '').trim();
        const amountAttr = node.getAttribute('data-amount');
        const amount = amountAttr ? Number.parseFloat(amountAttr) : 0;
        if (skill) {
          results.push({
            skill,
            amount: Number.isFinite(amount) ? amount : 0,
            timestamp: Date.now(),
          });
        }
        if (results.length >= 6) return results;
      }
    } catch {
      // Ignore selector error
    }
  }
  return results;
}

function parseHpPair(el: HTMLElement | null): { current: number | null; max: number | null } {
  if (!el) return { current: null, max: null };
  const nowAttr = el.getAttribute('aria-valuenow') ?? el.getAttribute('data-hp');
  const maxAttr = el.getAttribute('aria-valuemax') ?? el.getAttribute('data-max-hp');
  if (nowAttr !== null) {
    const cur = Number.parseFloat(nowAttr);
    const max = maxAttr !== null ? Number.parseFloat(maxAttr) : null;
    if (Number.isFinite(cur)) {
      return {
        current: Math.max(0, cur),
        max: max !== null && Number.isFinite(max) && max > 0 ? max : null,
      };
    }
  }
  const textMatch = (el.textContent ?? '').match(/(\d+(?:,\d+)*)\s*\/\s*(\d+(?:,\d+)*)/);
  if (textMatch) {
    const cur = Number.parseInt(textMatch[1].replace(/,/g, ''), 10);
    const max = Number.parseInt(textMatch[2].replace(/,/g, ''), 10);
    if (Number.isFinite(cur) && Number.isFinite(max) && max > 0) {
      return { current: Math.max(0, cur), max };
    }
  }
  return { current: null, max: null };
}

export function readUnitDomSplats(unitEl: Element): DomCombatSplat[] {
  const container = queryFirst<HTMLElement>(MWI_SELECTORS.combatUnitSplatsContainer, unitEl) ?? unitEl;
  const results: DomCombatSplat[] = [];
  for (const sel of MWI_SELECTORS.combatUnitSplat) {
    try {
      for (const node of container.querySelectorAll<HTMLElement>(sel)) {
        const cls = typeof node.className === 'string' ? node.className : (node.getAttribute('class') ?? '');
        const kind: DomCombatSplat['kind'] | null = cls.includes('CombatUnit_damage')
          ? 'damage'
          : cls.includes('CombatUnit_heal')
            ? 'heal'
            : cls.includes('CombatUnit_miss')
              ? 'miss'
              : null;
        if (!kind) continue;
        const digits = (node.textContent ?? '').replace(/[^0-9]/g, '');
        const amount = digits ? Number.parseInt(digits, 10) : 0;
        if (Number.isFinite(amount)) results.push({ kind, amount });
      }
      if (results.length > 0) break;
    } catch {
      // Ignore selector error
    }
  }
  return results;
}

function readDomCombatActors(
  areaSelectors: readonly string[],
  isAlly: boolean,
  combatZoneId: CombatZoneId,
  defaultWeaponTier: WeaponTier,
  root: ParentNode,
  stickyStyles?: Map<string, CombatStyle>,
  splatsOut?: Map<string, DomCombatSplat[]>,
): CombatActor[] {
  const area = queryFirst<HTMLElement>(areaSelectors, root);
  if (!area) return [];
  const units: HTMLElement[] = [];
  for (const sel of MWI_SELECTORS.combatUnit) {
    try {
      const found = area.querySelectorAll<HTMLElement>(sel);
      if (found.length > 0) {
        for (let i = 0; i < Math.min(5, found.length); i++) {
          units.push(found[i]);
        }
        break;
      }
    } catch {
      // Ignore selector error
    }
  }
  const actors: CombatActor[] = [];
  for (let i = 0; i < units.length; i++) {
    const el = units[i];
    const nameEl = queryFirst<HTMLElement>(MWI_SELECTORS.combatUnitName, el);
    const name =
      el.getAttribute('data-mwi-unit-name') ??
      (nameEl?.textContent ?? '').trim() ??
      (isAlly ? `Hero ${i + 1}` : `Monster ${i + 1}`);
    const hpEl = queryFirst<HTMLElement>(MWI_SELECTORS.combatUnitHp, el);
    const mpEl = queryFirst<HTMLElement>(MWI_SELECTORS.combatUnitMp, el);
    const castEl = queryFirst<HTMLElement>(MWI_SELECTORS.combatUnitCastName, el);
    const progEl = queryFirst<HTMLElement>(MWI_SELECTORS.progressBar, el);
    const hpPair = parseHpPair(hpEl);
    const mpPair = parseHpPair(mpEl);
    const maxHp = hpPair.max ?? 1000;
    const hp = hpPair.current ?? maxHp;
    const maxMp = mpPair.max ?? 300;
    const mp = mpPair.current ?? maxMp;
    const castName =
      el.getAttribute('data-mwi-unit-cast') ??
      ((castEl?.textContent ?? '').trim() || null);
    const monsterId = isAlly
      ? null
      : normalizeMonsterId(el.getAttribute('data-mwi-monster-id') ?? name, combatZoneId);
    const actorId = `${isAlly ? 'ally' : 'enemy'}_${i}_${monsterId ?? name}`;
    const explicitStyle = el.getAttribute('data-mwi-style');
    let combatStyle: CombatStyle;
    if (explicitStyle) {
      combatStyle = classifyCombatStyle(explicitStyle);
      stickyStyles?.set(actorId, combatStyle);
    } else if (castName && !isAutoAttackLabel(castName)) {
      const inferred = classifyCombatStyle(castName);
      if (inferred !== 'slash') {
        stickyStyles?.set(actorId, inferred);
      }
      combatStyle = inferred !== 'slash' ? inferred : (stickyStyles?.get(actorId) ?? 'slash');
    } else {
      combatStyle = stickyStyles?.get(actorId) ?? classifyCombatStyle(name);
    }
    const splats = readUnitDomSplats(el);
    if (splatsOut && splats.length > 0) {
      splatsOut.set(actorId, splats);
    }
    actors.push({
      id: actorId,
      name: name || (isAlly ? `Hero ${i + 1}` : `Monster ${i + 1}`),
      isAlly,
      monsterId,
      hp,
      maxHp,
      mp,
      maxMp,
      alive: hp > 0,
      combatStyle,
      weaponTier: isAlly ? defaultWeaponTier : 'novice',
      castingAbilityName: castName,
      castProgress: parseProgressFromElement(progEl),
      castSeq: Number.parseInt(el.getAttribute('data-mwi-cast-seq') ?? '0', 10) || 0,
    });
  }
  return actors;
}

function buildFallbackActors(
  combatZoneId: CombatZoneId,
  characterName: string,
  monsterName: string | null,
  playerHp: number | null,
  playerMaxHp: number | null,
  bossHp: number | null,
  bossMaxHp: number | null,
  equipment: PlayerEquipment,
): { allies: CombatActor[]; enemies: CombatActor[] } {
  const biome = getCombatBiome(combatZoneId);
  const pMax = playerMaxHp && playerMaxHp > 0 ? playerMaxHp : 1200;
  const pCur = playerHp !== null ? Math.max(0, playerHp) : pMax;
  const bMax = bossMaxHp && bossMaxHp > 0 ? bossMaxHp : 5000;
  const bCur = bossHp !== null ? Math.max(0, bossHp) : bMax;
  const mSlug = monsterName
    ? normalizeMonsterId(monsterName, combatZoneId)
    : biome.defaultMonsters[0] ?? 'ancient_dragon';
  const mLabel = monsterName || humanizeHridSegment(mSlug);

  return {
    allies: [
      {
        id: `ally_0_${characterName}`,
        name: characterName || 'Adventurer',
        isAlly: true,
        monsterId: null,
        hp: pCur,
        maxHp: pMax,
        mp: 360,
        maxMp: 400,
        alive: pCur > 0,
        combatStyle: classifyCombatStyle(equipment.weaponHrid),
        weaponTier: equipment.weaponTier,
        castingAbilityName: 'Auto Attack',
        castProgress: 0,
        castSeq: 0,
      },
    ],
    enemies: [
      {
        id: `enemy_0_${mSlug}`,
        name: mLabel,
        isAlly: false,
        monsterId: mSlug,
        hp: bCur,
        maxHp: bMax,
        mp: 200,
        maxMp: 200,
        alive: bCur > 0,
        combatStyle: 'slash',
        weaponTier: 'novice',
        castingAbilityName: null,
        castProgress: 0,
        castSeq: 0,
      },
    ],
  };
}

export type MirrorListener = (state: MirrorState) => void;

export interface StateMirrorOptions {
  pollIntervalMs?: number;
  root?: ParentNode;
}

/**
 * Strictly read-only MWI state mirror.
 * Polls React Fiber / DOM on a throttled interval and automatically pauses
 * whenever the browser tab is hidden.
 * Publishes immutable frozen snapshots with real combat telemetry (zero ws.send).
 */
export class MwiStateMirror {
  private readonly pollIntervalMs: number;
  private readonly root: ParentNode;
  private readonly listeners = new Set<MirrorListener>();
  private state: MirrorState = INITIAL_MIRROR_STATE;
  private overrideState: Partial<MirrorState> | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private nextCombatEventId = 1;
  private pendingCombatEvents: CombatEvent[] = [];
  private swingSeq = 0;
  private bossSwingSeq = 0;
  private combatMode: CombatMode = 'live';
  private cachedBattleFiber: Record<string, unknown> | null = null;
  private cachedSkillingFiber: Record<string, unknown> | null = null;
  private prevRecentLootCounter: number | null = null;
  private lastRecentLootCounter: number | null = null;
  private prevEnhancingLevel: number | null = null;
  private prevEnhancingItemBase: string | null = null;
  private localCycleActionKey: string | null = null;
  private localCycleStartMs = 0;
  private localCycleLastCount: number | null = null;
  private readonly stickyActorStyles = new Map<string, CombatStyle>();
  private readonly prevDomSplatSigs = new Map<string, string>();
  private pendingDomSplats = new Map<string, DomCombatSplat[]>();

  private readonly handleVisibilityChange = (): void => {
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.clearTimer();
    } else {
      this.pollOnce();
      this.scheduleTimer();
    }
  };

  constructor(options?: StateMirrorOptions) {
    this.pollIntervalMs = Math.max(250, options?.pollIntervalMs ?? 500);
    this.root = options?.root ?? document;
  }

  public getState(): MirrorState {
    return this.state;
  }

  public subscribe(listener: MirrorListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.pollOnce();
    if (typeof document === 'undefined' || !document.hidden) {
      this.scheduleTimer();
    }
  }

  public stop(): void {
    this.running = false;
    this.clearTimer();
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange,
      );
    }
  }

  public setDemoMode(enabled: boolean): void {
    this.combatMode = enabled ? 'demo' : 'live';
    this.pollOnce();
  }

  public pushCombatEvent(event: Omit<CombatEvent, 'id' | 'timestamp'> & { timestamp?: number }): void {
    const id = this.nextCombatEventId++;
    const full: CombatEvent = Object.freeze({
      id,
      source: event.source,
      amount: Math.max(0, Math.round(event.amount)),
      isCrit: Boolean(event.isCrit),
      isAoE: Boolean(event.isAoE),
      timestamp: event.timestamp ?? Date.now(),
    });
    this.pendingCombatEvents.push(full);
    if (this.pendingCombatEvents.length > 12) {
      this.pendingCombatEvents.splice(0, this.pendingCombatEvents.length - 12);
    }
    if (full.source === 'player') {
      this.swingSeq += 1;
    } else {
      this.bossSwingSeq += 1;
    }
    this.pollOnce();
  }

  public setOverrideState(override: Partial<MirrorState> | null): void {
    this.overrideState = override;
    this.pollOnce();
  }

  public pollOnce(): MirrorState {
    const rawNext = this.readSnapshot();
    const sameNonIdleAction =
      rawNext.zone !== 'idle' &&
      rawNext.zone === this.state.zone &&
      (this.state.actionHrid && rawNext.actionHrid
        ? this.state.actionHrid === rawNext.actionHrid
        : this.state.actionName === rawNext.actionName);
    const lootCounterTicked =
      sameNonIdleAction &&
      this.lastRecentLootCounter !== null &&
      this.prevRecentLootCounter !== null &&
      this.lastRecentLootCounter > this.prevRecentLootCounter;
    this.prevRecentLootCounter = this.lastRecentLootCounter;

    const completed = detectActionCompletion(this.state, rawNext) || lootCounterTicked;
    const completionCount = completed
      ? this.state.completionCount + 1
      : rawNext.zone !== this.state.zone
        ? 0
        : this.state.completionCount;

    // Derive enhancing success / fail outcome from primaryItemHash ::+N level delta
    let enhancingOutcome: EnhancingOutcome = rawNext.skilling.enhancingOutcome;
    const enhLevel = rawNext.skilling.enhancingLevel;
    if (rawNext.zone === 'enhancing') {
      const itemBase = rawNext.primaryItemHash ? rawNext.primaryItemHash.split('::')[0] : rawNext.actionHrid;
      if (
        enhancingOutcome === 'none' &&
        enhLevel !== null &&
        this.prevEnhancingLevel !== null &&
        itemBase === this.prevEnhancingItemBase
      ) {
        if (enhLevel > this.prevEnhancingLevel) enhancingOutcome = 'success';
        else if (enhLevel < this.prevEnhancingLevel) enhancingOutcome = 'fail';
      }
      this.prevEnhancingLevel = enhLevel;
      this.prevEnhancingItemBase = itemBase ?? null;
    } else {
      this.prevEnhancingLevel = null;
      this.prevEnhancingItemBase = null;
    }

    let recentYieldLabel = rawNext.skilling.recentYieldLabel;
    if (!recentYieldLabel && completed) {
      if (rawNext.skilling.maxCount > 0 && rawNext.skilling.currentCount > 0) {
        recentYieldLabel = `${rawNext.skilling.currentCount}/${rawNext.skilling.maxCount}`;
      } else {
        recentYieldLabel = '+1';
      }
    }
    const skilling: SkillingTelemetry = Object.freeze({
      ...rawNext.skilling,
      enhancingOutcome,
      recentYieldLabel,
    });

    const prevCombat = this.state.combat;
    const rawCombat = rawNext.combat;

    const derivedActionEvents: CombatActionEvent[] = [];
    let coveredPrimaryEnemyHit = false;
    let coveredPrimaryAllyHit = false;
    const pushActEv = (
      ev: Omit<CombatActionEvent, 'id' | 'timestamp'>,
    ): void => {
      derivedActionEvents.push(
        Object.freeze({ id: this.nextCombatEventId++, ...ev, timestamp: rawNext.updatedAt }),
      );
    };
    if (rawNext.zone === 'combat') {
      const prevById = new Map<string, CombatActor>(
        [...prevCombat.allies, ...prevCombat.enemies].map((a) => [a.id, a]),
      );
      const firstAliveEnemy = rawCombat.enemies.find((e) => e.alive) ?? rawCombat.enemies[0] ?? null;
      const firstAliveAlly = rawCombat.allies.find((a) => a.alive) ?? rawCombat.allies[0] ?? null;

      for (const actor of [...rawCombat.allies, ...rawCombat.enemies]) {
        const prev = prevById.get(actor.id);
        const target = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
        const atkDelta =
          typeof actor.attackAttemptCounter === 'number' && typeof prev?.attackAttemptCounter === 'number'
            ? actor.attackAttemptCounter - prev.attackAttemptCounter
            : 0;
        const castWrapped =
          prev !== undefined &&
          (actor.castSeq > prev.castSeq || (prev.castProgress > 0.72 && actor.castProgress < 0.25));

        if (actor.alive && (atkDelta > 0 || castWrapped)) {
          const abilityName =
            extractAbilitySlug(actor.preparingAbilityHrid) ??
            extractAbilitySlug(prev?.preparingAbilityHrid) ??
            (!isAutoAttackLabel(actor.castingAbilityName) ? actor.castingAbilityName : null) ??
            (!isAutoAttackLabel(prev?.castingAbilityName) ? prev?.castingAbilityName : null) ??
            'Auto Attack';
          if (actor.isAlly) this.swingSeq += 1;
          else this.bossSwingSeq += 1;
          pushActEv({
            actorId: actor.id,
            targetId: target?.id ?? null,
            isAlly: actor.isAlly,
            abilityName,
            combatStyle: actor.combatStyle,
            amount: 0,
            isCrit: false,
            kind: isAutoAttackLabel(abilityName) ? 'auto_attack' : 'ability_cast',
          });
        }

        const critDelta =
          typeof actor.criticalDamageSplatCounter === 'number' && typeof prev?.criticalDamageSplatCounter === 'number'
            ? Math.max(0, actor.criticalDamageSplatCounter - prev.criticalDamageSplatCounter)
            : 0;
        const dmgDelta =
          typeof actor.damageSplatCounter === 'number' && typeof prev?.damageSplatCounter === 'number'
            ? Math.max(0, actor.damageSplatCounter - prev.damageSplatCounter)
            : 0;
        const hpDrop = prev ? Math.max(0, Math.round(prev.hp - actor.hp)) : 0;
        const unitSplats = this.pendingDomSplats.get(actor.id) ?? [];
        const domDmgAmt = unitSplats.find((s) => s.kind === 'damage' && s.amount > 0)?.amount ?? 0;

        if (critDelta > 0 || dmgDelta > 0) {
          const isCrit = critDelta > 0;
          const attacker = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
          pushActEv({
            actorId: attacker?.id ?? actor.id,
            targetId: actor.id,
            isAlly: !actor.isAlly,
            abilityName: attacker?.castingAbilityName ?? 'Auto Attack',
            combatStyle: attacker?.combatStyle ?? 'slash',
            amount: hpDrop > 0 ? hpDrop : domDmgAmt,
            isCrit,
            kind: isCrit ? 'crit' : 'damage',
          });
          if (!actor.isAlly && actor.id === rawCombat.enemies[0]?.id) coveredPrimaryEnemyHit = true;
          if (actor.isAlly && actor.id === rawCombat.allies[0]?.id) coveredPrimaryAllyHit = true;
        }

        if (unitSplats.length > 0) {
          const sig = unitSplats.map((s) => `${s.kind}:${s.amount}`).join('|');
          if (this.prevDomSplatSigs.get(actor.id) !== sig) {
            this.prevDomSplatSigs.set(actor.id, sig);
            for (const s of unitSplats) {
              if (s.kind === 'heal' && s.amount > 0) {
                pushActEv({
                  actorId: actor.id,
                  targetId: actor.id,
                  isAlly: actor.isAlly,
                  abilityName: actor.castingAbilityName ?? 'Heal',
                  combatStyle: actor.combatStyle,
                  amount: s.amount,
                  isCrit: false,
                  kind: 'heal',
                });
              } else if (s.kind === 'damage' && s.amount > 0 && dmgDelta === 0 && critDelta === 0) {
                const attacker = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
                pushActEv({
                  actorId: attacker?.id ?? actor.id,
                  targetId: actor.id,
                  isAlly: !actor.isAlly,
                  abilityName: attacker?.castingAbilityName ?? 'Auto Attack',
                  combatStyle: attacker?.combatStyle ?? 'slash',
                  amount: s.amount,
                  isCrit: false,
                  kind: 'damage',
                });
              }
            }
          }
        } else {
          this.prevDomSplatSigs.delete(actor.id);
        }
      }
    }

    // Derive legacy 1v1 combat events from primary HP drops when not already covered by per-actor counters
    const derivedEvents: CombatEvent[] = [];
    if (
      rawNext.zone === 'combat' &&
      !coveredPrimaryEnemyHit &&
      prevCombat.bossHp !== null &&
      rawCombat.bossHp !== null &&
      rawCombat.bossHp < prevCombat.bossHp
    ) {
      const dmg = Math.round(prevCombat.bossHp - rawCombat.bossHp);
      if (dmg > 0) {
        this.swingSeq += 1;
        derivedEvents.push(
          Object.freeze({
            id: this.nextCombatEventId++,
            source: 'player',
            amount: dmg,
            isCrit: rawCombat.bossMaxHp ? dmg >= rawCombat.bossMaxHp * 0.14 : dmg >= 450,
            isAoE: false,
            timestamp: rawNext.updatedAt,
          }),
        );
      }
    }
    if (
      rawNext.zone === 'combat' &&
      !coveredPrimaryAllyHit &&
      prevCombat.playerHp !== null &&
      rawCombat.playerHp !== null &&
      rawCombat.playerHp < prevCombat.playerHp
    ) {
      const dmg = Math.round(prevCombat.playerHp - rawCombat.playerHp);
      if (dmg > 0) {
        this.bossSwingSeq += 1;
        derivedEvents.push(
          Object.freeze({
            id: this.nextCombatEventId++,
            source: 'boss',
            amount: dmg,
            isCrit: false,
            isAoE: Boolean(rawCombat.aoeTelegraph?.active),
            timestamp: rawNext.updatedAt,
          }),
        );
      }
    }

    // Merge pending explicit events + derived HP-drop events + override events
    const mergedEvents = Object.freeze([
      ...(rawCombat.events.length > 0 ? rawCombat.events : []),
      ...this.pendingCombatEvents,
      ...derivedEvents,
    ].slice(-12));
    this.pendingCombatEvents = [];

    const mergedActionEvents = Object.freeze(
      [...rawCombat.actionEvents, ...derivedActionEvents].slice(-16),
    );

    const combat: CombatTelemetry = Object.freeze({
      mode: rawCombat.mode,
      combatZoneId: rawCombat.combatZoneId,
      allies: Object.freeze(rawCombat.allies.map((a) => Object.freeze({ ...a }))),
      enemies: Object.freeze(rawCombat.enemies.map((e) => Object.freeze({ ...e }))),
      actionEvents: mergedActionEvents,
      events: mergedEvents,
      swingSeq: Math.max(rawCombat.swingSeq, this.swingSeq),
      bossSwingSeq: Math.max(rawCombat.bossSwingSeq, this.bossSwingSeq),
      playerHp: rawCombat.playerHp,
      playerMaxHp: rawCombat.playerMaxHp,
      bossHp: rawCombat.bossHp,
      bossMaxHp: rawCombat.bossMaxHp,
      equipment: Object.freeze({ ...rawCombat.equipment }),
      aoeTelegraph: rawCombat.aoeTelegraph
        ? Object.freeze({ ...rawCombat.aoeTelegraph })
        : null,
    });

    const next: MirrorState = Object.freeze({
      ...rawNext,
      recentLoot: Object.freeze([...rawNext.recentLoot]),
      recentXp: Object.freeze([...rawNext.recentXp]),
      completionCount,
      combat,
      skilling,
    });

    const actorDiff = (a: CombatActor, p?: CombatActor): boolean =>
      !p ||
      a.id !== p.id ||
      a.hp !== p.hp ||
      a.combatStyle !== p.combatStyle ||
      a.castingAbilityName !== p.castingAbilityName ||
      a.attackAttemptCounter !== p.attackAttemptCounter ||
      a.damageSplatCounter !== p.damageSplatCounter ||
      a.criticalDamageSplatCounter !== p.criticalDamageSplatCounter;
    const actorsChanged =
      next.combat.allies.some((a, i) => actorDiff(a, this.state.combat.allies[i])) ||
      next.combat.enemies.some((e, i) => actorDiff(e, this.state.combat.enemies[i]));

    const changed =
      completed ||
      actorsChanged ||
      next.zone !== this.state.zone ||
      next.actionName !== this.state.actionName ||
      next.actionHrid !== this.state.actionHrid ||
      Math.abs(next.progress - this.state.progress) > 0.005 ||
      next.currentCount !== this.state.currentCount ||
      next.maxCount !== this.state.maxCount ||
      next.primaryItemHash !== this.state.primaryItemHash ||
      next.monsterName !== this.state.monsterName ||
      next.characterName !== this.state.characterName ||
      next.recentLoot.length !== this.state.recentLoot.length ||
      next.recentXp.length !== this.state.recentXp.length ||
      next.combat.mode !== this.state.combat.mode ||
      next.combat.combatZoneId !== this.state.combat.combatZoneId ||
      next.combat.allies.length !== this.state.combat.allies.length ||
      next.combat.enemies.length !== this.state.combat.enemies.length ||
      next.combat.actionEvents.length > 0 ||
      next.combat.swingSeq !== this.state.combat.swingSeq ||
      next.combat.bossSwingSeq !== this.state.combat.bossSwingSeq ||
      next.combat.bossHp !== this.state.combat.bossHp ||
      next.combat.playerHp !== this.state.combat.playerHp ||
      next.combat.equipment.weaponTier !== this.state.combat.equipment.weaponTier ||
      next.combat.equipment.armorTier !== this.state.combat.equipment.armorTier ||
      next.combat.aoeTelegraph?.active !== this.state.combat.aoeTelegraph?.active ||
      (next.combat.aoeTelegraph?.progress ?? -1) !== (this.state.combat.aoeTelegraph?.progress ?? -1) ||
      next.combat.events.length > 0 ||
      next.skilling.tierPalette !== this.state.skilling.tierPalette ||
      next.skilling.enhancingOutcome !== this.state.skilling.enhancingOutcome ||
      next.skilling.enhancingLevel !== this.state.skilling.enhancingLevel ||
      next.skilling.queueLength !== this.state.skilling.queueLength ||
      next.skilling.alchemyMode !== this.state.skilling.alchemyMode;

    this.state = next;
    if (changed) {
      for (const listener of this.listeners) {
        try {
          listener(this.state);
        } catch {
          // Isolate subscriber errors
        }
      }
    }
    return this.state;
  }

  private scheduleTimer(): void {
    this.clearTimer();
    this.timerId = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.clearTimer();
        return;
      }
      this.pollOnce();
    }, this.pollIntervalMs);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private readSnapshot(): MirrorState {
    const now = Date.now();

    if (this.overrideState) {
      const actionName =
        this.overrideState.actionName ?? this.state.actionName ?? 'Idle';
      const actionHrid =
        this.overrideState.actionHrid !== undefined
          ? this.overrideState.actionHrid
          : null;
      const zone =
        this.overrideState.zone ??
        classifyActionCategory(actionHrid ?? actionName);
      const ovCombat = this.overrideState.combat;
      const weaponHrid = ovCombat?.equipment?.weaponHrid ?? this.state.combat.equipment.weaponHrid;
      const armorHrid = ovCombat?.equipment?.armorHrid ?? this.state.combat.equipment.armorHrid;
      const equipment: PlayerEquipment = {
        weaponTier: ovCombat?.equipment?.weaponTier ?? classifyWeaponTier(weaponHrid),
        armorTier: ovCombat?.equipment?.armorTier ?? classifyArmorTier(armorHrid),
        weaponHrid,
        armorHrid,
      };
      const combatZoneId: CombatZoneId =
        ovCombat?.combatZoneId ??
        classifyCombatZone(actionHrid) ??
        classifyCombatZone(actionName) ??
        'dragon_planet';
      const fallbackActors =
        zone === 'combat' && (!ovCombat?.allies?.length || !ovCombat?.enemies?.length)
          ? buildFallbackActors(
              combatZoneId,
              this.overrideState.characterName ?? this.state.characterName,
              this.overrideState.monsterName ?? null,
              ovCombat?.playerHp ?? null,
              ovCombat?.playerMaxHp ?? null,
              ovCombat?.bossHp ?? null,
              ovCombat?.bossMaxHp ?? null,
              equipment,
            )
          : null;
      const ovSk = this.overrideState.skilling;
      const ovSlug = ovSk?.targetSlug ?? extractTargetSlug(actionHrid);
      const ovCur = ovSk?.currentCount ?? this.overrideState.currentCount ?? 0;
      const ovMax = ovSk?.maxCount ?? this.overrideState.maxCount ?? 0;
      return {
        zone,
        actionName,
        actionHrid,
        progress: clampProgress(this.overrideState.progress ?? 0),
        currentCount: this.overrideState.currentCount ?? null,
        maxCount: this.overrideState.maxCount ?? null,
        primaryItemHash: this.overrideState.primaryItemHash ?? null,
        monsterName: this.overrideState.monsterName ?? null,
        characterName:
          this.overrideState.characterName ?? this.state.characterName,
        recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
        recentXp: this.overrideState.recentXp ?? this.state.recentXp,
        completionCount: this.state.completionCount,
        combat: {
          mode: ovCombat?.mode ?? this.combatMode,
          combatZoneId,
          allies: ovCombat?.allies?.length ? ovCombat.allies : (fallbackActors?.allies ?? []),
          enemies: ovCombat?.enemies?.length ? ovCombat.enemies : (fallbackActors?.enemies ?? []),
          actionEvents: ovCombat?.actionEvents ?? [],
          events: ovCombat?.events ?? [],
          swingSeq: ovCombat?.swingSeq ?? this.swingSeq,
          bossSwingSeq: ovCombat?.bossSwingSeq ?? this.bossSwingSeq,
          playerHp: ovCombat?.playerHp ?? null,
          playerMaxHp: ovCombat?.playerMaxHp ?? null,
          bossHp: ovCombat?.bossHp ?? null,
          bossMaxHp: ovCombat?.bossMaxHp ?? null,
          equipment,
          aoeTelegraph: ovCombat?.aoeTelegraph ?? null,
        },
        skilling: {
          actionHrid: ovSk?.actionHrid ?? actionHrid,
          targetSlug: ovSlug,
          tierPalette: ovSk?.tierPalette ?? classifyMaterialTier(actionHrid, ovSlug, actionName),
          currentCount: ovCur,
          maxCount: ovMax,
          queueLength: ovSk?.queueLength ?? (zone === 'idle' ? 0 : 1),
          durationSec: ovSk?.durationSec ?? 0,
          enhancingLevel:
            ovSk?.enhancingLevel !== undefined
              ? ovSk.enhancingLevel
              : parseEnhancingLevel(this.overrideState.primaryItemHash ?? null, actionName),
          enhancingOutcome: ovSk?.enhancingOutcome ?? 'none',
          alchemyMode: ovSk?.alchemyMode ?? classifyAlchemyMode(actionHrid, actionName),
          recentYieldLabel: ovSk?.recentYieldLabel ?? null,
        },
        updatedAt: now,
        source: 'override',
      };
    }

    const headerActionEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.headerAction,
      this.root,
    );
    const actionNameEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.headerActionName,
      this.root,
    );
    const monsterNameEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.combatMonsterName,
      this.root,
    );
    const characterNameEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.characterName,
      this.root,
    );
    const progressEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.progressBar,
      this.root,
    );
    const reactRootEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.reactRoot,
      this.root,
    );
    const playerHpEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.combatPlayerHp,
      this.root,
    );
    const bossHpEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.combatMonsterHp,
      this.root,
    );
    const weaponEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.equippedWeapon,
      this.root,
    );
    const armorEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.equippedArmor,
      this.root,
    );

    // Priority 1: React 18 Fiber live skilling + battle mirrors (#root._reactRootContainer.current)
    const legacyFiber =
      readFiberSnapshot(headerActionEl ?? actionNameEl) ??
      readFiberSnapshot(reactRootEl);
    const liveSkillingHit = findLiveSkillingFiberState(reactRootEl, this.cachedSkillingFiber);
    this.cachedSkillingFiber = liveSkillingHit ? liveSkillingHit.fiber : null;
    const liveSkillingSnap = liveSkillingHit ? extractGameCoreState(liveSkillingHit.state) : null;
    const liveBattleHit = findLiveBattleFiberProps(reactRootEl, this.cachedBattleFiber);
    this.cachedBattleFiber = liveBattleHit ? liveBattleHit.fiber : null;
    const liveBattleSnap = liveBattleHit ? extractGameCoreState(liveBattleHit.props) : null;
    const fiber: FiberSnapshot | null =
      legacyFiber || liveSkillingSnap || liveBattleSnap
        ? { ...(legacyFiber ?? {}), ...(liveBattleSnap ?? {}), ...(liveSkillingSnap ?? {}) }
        : null;
    this.lastRecentLootCounter =
      typeof fiber?.recentLootCounter === 'number' ? fiber.recentLootCounter : null;

    // Priority 2: DOM action bar text & attributes
    const domActionHrid =
      actionNameEl?.getAttribute('data-action-hrid') ??
      headerActionEl?.getAttribute('data-action-hrid') ??
      null;
    const actionHrid = fiber?.actionHrid ?? domActionHrid;

    const domActionText = (actionNameEl?.textContent ?? '').trim();
    const domMonsterText =
      monsterNameEl?.getAttribute('data-mwi-monster') ??
      (monsterNameEl?.textContent ?? '').trim();
    const monsterName = fiber?.monsterName ?? (domMonsterText || null);
    const primaryItemHash = fiber?.primaryItemHash ?? null;

    let actionName = fiber?.actionName ?? domActionText;
    if (!actionName && actionHrid) {
      const targetName =
        (primaryItemHash ? humanizeHridSegment(primaryItemHash) : '') ||
        monsterName ||
        humanizeHridSegment(actionHrid);
      actionName = targetName || 'Idle';
    }
    if (!actionName) {
      actionName = 'Idle';
    }

    const battlePanelEl = queryFirst<HTMLElement>(MWI_SELECTORS.battlePanel, this.root);
    const hasVisibleBattlePanel = Boolean(
      battlePanelEl &&
        (typeof battlePanelEl.offsetParent === 'undefined' || battlePanelEl.offsetParent !== null),
    );
    let zone = classifyActionCategory(actionHrid ?? actionName);
    if (zone === 'idle' && actionHrid && actionName) {
      zone = classifyActionCategory(actionName);
    }
    if (zone === 'idle' && typeof document !== 'undefined' && document.title) {
      zone = classifyActionCategory(document.title);
    }
    if (
      zone === 'idle' &&
      (hasVisibleBattlePanel || Boolean(fiber?.allies?.length || fiber?.enemies?.length))
    ) {
      zone = 'combat';
    }
    const combatZoneId: CombatZoneId =
      classifyCombatZone(actionHrid) ??
      classifyCombatZone(actionName) ??
      'dragon_planet';
    const durationSec = parseDurationFromProgressElement(progressEl);
    const domProgress = parseProgressFromElement(progressEl);
    const actionKey = zone === 'idle' ? null : (actionHrid ?? actionName);
    const curCount = fiber?.currentCount ?? null;
    if (actionKey === null) {
      this.localCycleActionKey = null;
      this.localCycleStartMs = 0;
      this.localCycleLastCount = null;
    } else if (actionKey !== this.localCycleActionKey) {
      this.localCycleActionKey = actionKey;
      this.localCycleLastCount = curCount;
      const parsedUpdatedMs = fiber?.actionUpdatedAt ? Date.parse(fiber.actionUpdatedAt) : NaN;
      this.localCycleStartMs =
        Number.isFinite(parsedUpdatedMs) && parsedUpdatedMs <= now ? parsedUpdatedMs : now;
    } else if (
      curCount !== null &&
      this.localCycleLastCount !== null &&
      curCount > this.localCycleLastCount
    ) {
      this.localCycleLastCount = curCount;
      this.localCycleStartMs = now;
    } else if (curCount !== null) {
      this.localCycleLastCount = curCount;
    }

    let progress = fiber?.progress ?? domProgress;
    // Never clamp permanently to 1.0 when updatedAt lags/exceeds durationSec or DOM bar stalls at 0%/100%
    if (fiber?.progress === undefined && actionKey !== null && (domProgress <= 0 || domProgress >= 0.995)) {
      const effectiveDurationSec =
        durationSec > 0
          ? durationSec
          : domProgress >= 0.995 && zone !== 'combat' && zone !== 'market'
            ? 4.0
            : 0;
      if (effectiveDurationSec > 0) {
        const durationMs = effectiveDurationSec * 1000;
        const elapsedMs = Math.max(0, now - this.localCycleStartMs);
        progress = (elapsedMs % durationMs) / durationMs;
      }
    }
    const characterName =
      fiber?.characterName ??
      ((characterNameEl?.textContent ?? '').trim() || 'Adventurer');

    const domPlayerHp = parseHpPair(playerHpEl);
    const domBossHp = parseHpPair(bossHpEl);
    const weaponHrid =
      fiber?.weaponHrid ??
      weaponEl?.getAttribute('data-mwi-weapon') ??
      ((weaponEl?.textContent ?? '').trim() || null);
    const armorHrid =
      fiber?.armorHrid ??
      armorEl?.getAttribute('data-mwi-armor') ??
      ((armorEl?.textContent ?? '').trim() || null);
    const equipment: PlayerEquipment = {
      weaponTier: classifyWeaponTier(weaponHrid),
      armorTier: classifyArmorTier(armorHrid),
      weaponHrid,
      armorHrid,
    };

    const domSplats = new Map<string, DomCombatSplat[]>();
    const domAllies =
      zone === 'combat'
        ? readDomCombatActors(
            MWI_SELECTORS.battlePlayersArea,
            true,
            combatZoneId,
            equipment.weaponTier,
            this.root,
            this.stickyActorStyles,
            domSplats,
          )
        : [];
    const domEnemies =
      zone === 'combat'
        ? readDomCombatActors(
            MWI_SELECTORS.battleMonstersArea,
            false,
            combatZoneId,
            'novice',
            this.root,
            this.stickyActorStyles,
            domSplats,
          )
        : [];
    const mergeDomCastAndSplats = (
      fiberActors: readonly CombatActor[] | undefined,
      domActors: CombatActor[],
    ): CombatActor[] =>
      fiberActors?.length
        ? fiberActors.map((a, idx) => {
            const d = domActors[idx];
            if (d) {
              const ms = domSplats.get(d.id);
              if (ms) domSplats.set(a.id, ms);
              if (!a.castingAbilityName && d.castingAbilityName) {
                return { ...a, castingAbilityName: d.castingAbilityName, castProgress: d.castProgress };
              }
            }
            return a;
          })
        : domActors;
    const resolvedAllies = mergeDomCastAndSplats(fiber?.allies, domAllies);
    const resolvedEnemies = mergeDomCastAndSplats(fiber?.enemies, domEnemies);
    this.pendingDomSplats = domSplats;
    const fallback =
      zone === 'combat' && (!resolvedAllies.length || !resolvedEnemies.length)
        ? buildFallbackActors(
            combatZoneId,
            characterName,
            monsterName,
            fiber?.playerHp ?? domPlayerHp.current,
            fiber?.playerMaxHp ?? domPlayerHp.max,
            fiber?.bossHp ?? domBossHp.current,
            fiber?.bossMaxHp ?? domBossHp.max,
            equipment,
          )
        : null;

    const recentLoot = readLootDeltas(this.root);
    const recentXp = readXpDeltas(this.root);

    const targetSlug = extractTargetSlug(actionHrid);
    const firstLootItem = fiber?.recentLootItems?.[0] as Record<string, unknown> | undefined;
    const lootYield =
      firstLootItem && typeof firstLootItem === 'object' && typeof firstLootItem.count === 'number'
        ? `+${Math.max(1, Math.round(firstLootItem.count))}`
        : null;

    return {
      zone,
      actionName,
      actionHrid,
      progress,
      currentCount: fiber?.currentCount ?? null,
      maxCount: fiber?.maxCount ?? null,
      primaryItemHash,
      monsterName,
      characterName,
      recentLoot,
      recentXp,
      completionCount: this.state.completionCount,
      combat: {
        mode: this.combatMode,
        combatZoneId,
        allies: resolvedAllies.length ? resolvedAllies : (fallback?.allies ?? []),
        enemies: resolvedEnemies.length ? resolvedEnemies : (fallback?.enemies ?? []),
        actionEvents: [],
        events: [],
        swingSeq: this.swingSeq,
        bossSwingSeq: this.bossSwingSeq,
        playerHp: fiber?.playerHp ?? domPlayerHp.current,
        playerMaxHp: fiber?.playerMaxHp ?? domPlayerHp.max,
        bossHp: fiber?.bossHp ?? domBossHp.current,
        bossMaxHp: fiber?.bossMaxHp ?? domBossHp.max,
        equipment,
        aoeTelegraph: null,
      },
      skilling: {
        actionHrid,
        targetSlug,
        tierPalette: classifyMaterialTier(actionHrid, targetSlug, actionName),
        currentCount: fiber?.currentCount ?? 0,
        maxCount: fiber?.maxCount ?? 0,
        queueLength: fiber?.queueLength ?? (actionHrid ? 1 : 0),
        durationSec,
        enhancingLevel: parseEnhancingLevel(primaryItemHash, actionName),
        enhancingOutcome: 'none',
        alchemyMode: classifyAlchemyMode(actionHrid, actionName),
        recentYieldLabel: lootYield,
      },
      updatedAt: now,
      source: fiber ? 'fiber' : domActionText || hasVisibleBattlePanel ? 'dom' : 'idle',
    };
  }
}
