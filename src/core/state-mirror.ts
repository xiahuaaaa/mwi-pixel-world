import { getSvgUseHref } from '../assets/item-pixel-atlas.ts';
import { getGameLang, type GameLang } from './i18n.ts';
import {
  EMPTY_PERSONAL_BUFF_SNAPSHOT,
  extractPersonalBuffsFromObject,
  readPersonalBuffsSnapshot,
  type PersonalBuffEntry,
  type PersonalBuffSnapshot,
} from './personal-buffs.ts';
import { MWI_SELECTORS, queryFirst } from './selectors.ts';
import { getCombatBiome, type CombatZoneId } from '../scenes/combat-biomes.ts';

export type { CombatZoneId, PersonalBuffEntry, PersonalBuffSnapshot };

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
export type LabyrinthRoomType = 'combat' | 'skilling' | 'treasure' | 'descend' | 'portal';

export interface LabyrinthTelemetry {
  readonly active: boolean;
  readonly floor: number;
  readonly roomType: LabyrinthRoomType;
  readonly skillZone: IslandZone | null;
  readonly monsterId: string | null;
  readonly monsterName: string | null;
  readonly monsterLevel: number | null;
  readonly roomProgress: number;
  readonly remainingSec: number | null;
  readonly doubleProgressSeq: number;
}

export const INITIAL_LABYRINTH_TELEMETRY: Readonly<LabyrinthTelemetry> = Object.freeze({
  active: false,
  floor: 1,
  roomType: 'portal',
  skillZone: null,
  monsterId: null,
  monsterName: null,
  monsterLevel: null,
  roomProgress: 0,
  remainingSec: null,
  doubleProgressSeq: 0,
});

export interface SkillingTelemetry {
  readonly actionHrid: string | null;
  readonly targetSlug: string | null;
  readonly targetItemHrid: string | null;
  readonly activeToolHrid: string | null;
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
  targetItemHrid: null,
  activeToolHrid: null,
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
  readonly fromStaticCombatUnit?: boolean;
  readonly avatarHrid?: string | null;
  readonly avatarOutfitHrid?: string | null;
  /** Optional real weapon enhancement level when provided by Fiber (never faked). */
  readonly weaponEnhancement?: number;
  /** Optional real equipped gear snapshot (self via Fiber, teammates via passive profile_shared cache). */
  readonly equipment?: EquipmentState | null;
  /** Optional active debuff HRIDs/names when provided by Fiber. */
  readonly debuffs?: readonly string[];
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

export type WearableSlotId =
  | 'back'
  | 'head'
  | 'body'
  | 'legs'
  | 'hands'
  | 'feet'
  | 'main_hand'
  | 'off_hand';

export type SkillingToolSlotId =
  | 'milking_tool'
  | 'foraging_tool'
  | 'woodcutting_tool'
  | 'cheesesmithing_tool'
  | 'crafting_tool'
  | 'tailoring_tool'
  | 'cooking_tool'
  | 'brewing_tool'
  | 'alchemy_tool'
  | 'enhancing_tool';

export type AccessorySlotId =
  | 'belt'
  | 'pouch'
  | 'neck'
  | 'earrings'
  | 'ring'
  | 'charm'
  | 'trinket';

export type EquipmentSlotId = WearableSlotId | SkillingToolSlotId | AccessorySlotId;

export interface EquippedItemEntry {
  readonly itemHrid: string;
  readonly enhancementLevel: number;
}

export interface EquipmentState {
  readonly slots: Readonly<Partial<Record<EquipmentSlotId, EquippedItemEntry>>>;
  readonly maxEnhancement: number;
  readonly avgEnhancement: number;
  readonly weaponEnhancement: number;
}

export type EquippedGearSnapshot = EquipmentState;

export const INITIAL_EQUIPMENT_STATE: Readonly<EquipmentState> = Object.freeze({
  slots: Object.freeze({}),
  maxEnhancement: 0,
  avgEnhancement: 0,
  weaponEnhancement: 0,
});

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
  readonly avatarHrid?: string | null;
  readonly avatarOutfitHrid?: string | null;
  readonly recentLoot: readonly LootDelta[];
  readonly recentXp: readonly XpDelta[];
  readonly completionCount: number;
  readonly equipment: EquipmentState;
  readonly combat: CombatTelemetry;
  readonly skilling: SkillingTelemetry;
  readonly labyrinth: LabyrinthTelemetry;
  readonly personalBuffs?: PersonalBuffSnapshot;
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
  avatarHrid: null,
  avatarOutfitHrid: null,
  recentLoot: Object.freeze([]),
  recentXp: Object.freeze([]),
  completionCount: 0,
  equipment: INITIAL_EQUIPMENT_STATE,
  combat: INITIAL_COMBAT_TELEMETRY,
  skilling: INITIAL_SKILLING_TELEMETRY,
  labyrinth: INITIAL_LABYRINTH_TELEMETRY,
  personalBuffs: EMPTY_PERSONAL_BUFF_SNAPSHOT,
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
  霜火巨龙: 'frostfire_dragon',
  霜火龙: 'frostfire_dragon',
  常青巨龙: 'green_dragon',
  常青龙: 'green_dragon',
  黑曜石巨龙: 'black_dragon',
  黑曜石龙: 'black_dragon',
  炼狱巨龙: 'red_dragon',
  炼狱龙: 'red_dragon',
  远古巨龙: 'ancient_dragon',
  远古星龙: 'ancient_dragon',
  长老巨龙: 'elder_dragon',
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
  if (cleaned === 'evergreen_dragon' || cleaned === 'emerald_dragon' || cleaned === 'verdant_dragon') {
    return 'green_dragon';
  }
  if (cleaned === 'obsidian_dragon' || cleaned === 'shadow_dragon') return 'black_dragon';
  if (cleaned === 'infernal_dragon' || cleaned === 'crimson_dragon' || cleaned === 'flame_dragon') {
    return 'red_dragon';
  }
  if (cleaned === 'sapphire_dragon' || cleaned === 'ice_dragon' || cleaned === 'crystal_dragon') {
    return 'blue_dragon';
  }
  if (cleaned === 'frost_dragon') return 'frostfire_dragon';
  if (cleaned === 'elder_star_dragon') return 'elder_dragon';
  return cleaned;
}

export function classifyCombatStyle(
  weaponOrAbility: string | null | undefined,
): CombatStyle {
  if (!weaponOrAbility) return 'slash';
  const s = weaponOrAbility.toLowerCase();
  if (/(?:nature[_ ]?(?:staff|wand)|verdant|druid|entangle|vine|thorn|heal|缠绕|自然|治疗|荆棘)/.test(s)) {
    return 'magic_nature';
  }
  if (/(?:water[_ ]?(?:staff|wand)|frost|glacial|ice|aqua|水杖|冰杖|水击|冰箭)/.test(s)) {
    return 'magic_water';
  }
  if (/(?:fire[_ ]?(?:staff|wand)|blazing|infernal|flame|pyro|fireball|meteor|火杖|火球|烈焰|流星)/.test(s)) {
    return 'magic_fire';
  }
  if (/(?:staff|wand|scepter|法杖|魔杖)/.test(s)) {
    return 'magic_nature';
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
  /^(?:\s*|idle|none|resting|doing nothing|no action|no active action|空闲|待机|休息|无动作)$/i;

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
  avatarHrid?: string | null;
  avatarOutfitHrid?: string | null;
  playerHp?: number | null;
  playerMaxHp?: number | null;
  bossHp?: number | null;
  bossMaxHp?: number | null;
  weaponHrid?: string | null;
  armorHrid?: string | null;
  equipment?: EquipmentState;
  sharedProfileEquipment?: { readonly name: string; readonly equipment: EquipmentState } | null;
  actionDetailMap?: Record<string, unknown> | null;
  allies?: CombatActor[];
  enemies?: CombatActor[];
  personalBuffs?: PersonalBuffEntry[];
}

const KNOWN_EQUIPMENT_SLOTS = new Set<string>([
  'back',
  'head',
  'body',
  'legs',
  'hands',
  'feet',
  'main_hand',
  'off_hand',
  'milking_tool',
  'foraging_tool',
  'woodcutting_tool',
  'cheesesmithing_tool',
  'crafting_tool',
  'tailoring_tool',
  'cooking_tool',
  'brewing_tool',
  'alchemy_tool',
  'enhancing_tool',
  'belt',
  'pouch',
  'neck',
  'earrings',
  'ring',
  'charm',
  'trinket',
]);

const ZONE_TO_TOOL_SLOT: Readonly<Partial<Record<IslandZone, SkillingToolSlotId>>> = Object.freeze({
  milking: 'milking_tool',
  foraging: 'foraging_tool',
  woodcutting: 'woodcutting_tool',
  cheesesmithing: 'cheesesmithing_tool',
  crafting: 'crafting_tool',
  tailoring: 'tailoring_tool',
  cooking: 'cooking_tool',
  brewing: 'brewing_tool',
  alchemy: 'alchemy_tool',
  enhancing: 'enhancing_tool',
});

function normalizeLocationSlotId(locKey: string): EquipmentSlotId | null {
  const raw = locKey.replace(/^\/item_locations\//, '').trim().toLowerCase();
  if (raw === 'two_hand') return 'main_hand';
  return KNOWN_EQUIPMENT_SLOTS.has(raw) ? (raw as EquipmentSlotId) : null;
}

function extractEquippedEntry(val: unknown): EquippedItemEntry | null {
  if (!val || typeof val !== 'object') return null;
  if (val instanceof Map) {
    for (const v of val.values()) {
      const hit = extractEquippedEntry(v);
      if (hit) return hit;
    }
    return null;
  }
  if (Array.isArray(val)) {
    for (const v of val) {
      const hit = extractEquippedEntry(v);
      if (hit) return hit;
    }
    return null;
  }
  const rec = val as Record<string, unknown>;
  if (typeof rec.itemHrid === 'string' && rec.itemHrid.trim()) {
    const enh =
      typeof rec.enhancementLevel === 'number' && Number.isFinite(rec.enhancementLevel)
        ? Math.max(0, Math.floor(rec.enhancementLevel))
        : 0;
    return Object.freeze({ itemHrid: rec.itemHrid.trim(), enhancementLevel: enh });
  }
  for (const v of Object.values(rec)) {
    if (v && typeof v === 'object' && typeof (v as Record<string, unknown>).itemHrid === 'string') {
      return extractEquippedEntry(v);
    }
  }
  return null;
}

/**
 * Parses `characterItemByLocationMap` (both `Map` and plain `Object` forms) plus optional
 * `characterItems` array fallback into the full 26-slot `EquipmentState` with enhancement summary.
 */
export function parseCharacterEquipmentMap(
  rawMap: unknown,
  fallbackItems?: readonly unknown[] | null,
): EquipmentState {
  const slots: Partial<Record<EquipmentSlotId, EquippedItemEntry>> = {};

  if (rawMap instanceof Map) {
    for (const [locKey, rawVal] of rawMap.entries()) {
      if (typeof locKey !== 'string') continue;
      const slotId = normalizeLocationSlotId(locKey);
      if (!slotId) continue;
      const entry = extractEquippedEntry(rawVal);
      if (entry) slots[slotId] = entry;
    }
  } else if (rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)) {
    for (const [locKey, rawVal] of Object.entries(rawMap as Record<string, unknown>)) {
      const slotId = normalizeLocationSlotId(locKey);
      if (!slotId) continue;
      const entry = extractEquippedEntry(rawVal);
      if (entry) slots[slotId] = entry;
    }
  }

  if (Array.isArray(fallbackItems)) {
    for (const raw of fallbackItems) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      if (typeof item.itemLocationHrid !== 'string') continue;
      const slotId = normalizeLocationSlotId(item.itemLocationHrid);
      if (!slotId || slots[slotId]) continue;
      const entry = extractEquippedEntry(item);
      if (entry) slots[slotId] = entry;
    }
  }

  let maxEnh = 0;
  let sumEnh = 0;
  let count = 0;
  for (const entry of Object.values(slots)) {
    if (!entry) continue;
    if (entry.enhancementLevel > maxEnh) maxEnh = entry.enhancementLevel;
    sumEnh += entry.enhancementLevel;
    count += 1;
  }

  return Object.freeze({
    slots: Object.freeze(slots),
    maxEnhancement: maxEnh,
    avgEnhancement: count > 0 ? Number((sumEnh / count).toFixed(2)) : 0,
    weaponEnhancement: slots.main_hand?.enhancementLevel ?? 0,
  });
}

export const ALLY_GEAR_CACHE_KEY = 'mwi_bifrost_ally_gear_v1';
export const ALLY_GEAR_CACHE_MAX_ENTRIES = 16;

const allyGearLru = new Map<string, EquipmentState>();
let hydratedAllyGearStorage: Storage | null | undefined;

function resolveAllyGearStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Extracts `{ name, equipment }` from an MWI `profile_shared` WebSocket payload or Fiber profile object.
 * Normalizes `wearableItemMap` entries (`{ itemHrid, enhancementLevel, itemLocationHrid }`, including `two_hand`).
 */
export function extractProfileSharedEquipment(
  payload: unknown,
): { name: string; equipment: EquippedGearSnapshot } | null {
  if (!isPlainRecord(payload)) return null;
  if (typeof payload.type === 'string' && payload.type !== 'profile_shared') return null;

  const profile = isPlainRecord(payload.profile) ? payload.profile : payload;
  const sharable = isPlainRecord(profile.sharableCharacter) ? profile.sharableCharacter : null;
  const charObj = isPlainRecord(profile.character) ? profile.character : null;
  const name =
    nonEmptyStr(sharable?.name) ??
    nonEmptyStr(charObj?.name) ??
    nonEmptyStr(profile.name) ??
    nonEmptyStr(payload.name);
  if (!name) return null;

  const rawWearables = profile.wearableItemMap ?? payload.wearableItemMap;
  if (!rawWearables || typeof rawWearables !== 'object') return null;

  const fallbackList = Array.isArray(rawWearables)
    ? rawWearables
    : rawWearables instanceof Map
      ? Array.from(rawWearables.values())
      : Object.values(rawWearables as Record<string, unknown>);
  const equipment = parseCharacterEquipmentMap(
    Array.isArray(rawWearables) ? null : rawWearables,
    fallbackList,
  );
  if (Object.keys(equipment.slots).length === 0) return null;
  return { name, equipment };
}

function hydrateAllyGearCache(storage: Storage | null): void {
  if (hydratedAllyGearStorage === storage) return;
  hydratedAllyGearStorage = storage;
  allyGearLru.clear();
  if (!storage) return;
  try {
    const raw = storage.getItem(ALLY_GEAR_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return;
    for (const row of parsed) {
      if (!Array.isArray(row) || typeof row[0] !== 'string' || !Array.isArray(row[1])) continue;
      const key = row[0].trim().toLowerCase();
      if (!key) continue;
      const mapObj: Record<string, { itemHrid: string; enhancementLevel: number }> = {};
      for (const item of row[1]) {
        if (!Array.isArray(item) || typeof item[0] !== 'string' || typeof item[1] !== 'string') continue;
        const hrid = item[1].startsWith('/') ? item[1] : `/items/${item[1]}`;
        const enh = typeof item[2] === 'number' && Number.isFinite(item[2]) ? Math.max(0, Math.floor(item[2])) : 0;
        mapObj[item[0]] = { itemHrid: hrid, enhancementLevel: enh };
      }
      const eq = parseCharacterEquipmentMap(mapObj);
      if (Object.keys(eq.slots).length > 0) {
        allyGearLru.delete(key);
        allyGearLru.set(key, eq);
      }
    }
    while (allyGearLru.size > ALLY_GEAR_CACHE_MAX_ENTRIES) {
      const oldest = allyGearLru.keys().next().value;
      if (oldest === undefined) break;
      allyGearLru.delete(oldest);
    }
  } catch {
    // Ignore corrupt or unavailable localStorage
  }
}

function persistAllyGearCache(storage: Storage | null): void {
  if (!storage) return;
  try {
    const rows: [string, [string, string, number][]][] = [];
    for (const [key, eq] of allyGearLru.entries()) {
      const entries: [string, string, number][] = [];
      for (const [slotId, item] of Object.entries(eq.slots)) {
        if (!item) continue;
        entries.push([slotId, item.itemHrid.replace(/^\/items\//, ''), item.enhancementLevel]);
      }
      if (entries.length > 0) rows.push([key, entries]);
    }
    storage.setItem(ALLY_GEAR_CACHE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export function cacheAllyEquipment(
  name: string,
  equipment: EquippedGearSnapshot,
  storage?: Storage | null,
): boolean {
  const key = name.trim().toLowerCase();
  if (!key || Object.keys(equipment.slots).length === 0) return false;
  const st = resolveAllyGearStorage(storage);
  hydrateAllyGearCache(st);
  allyGearLru.delete(key);
  allyGearLru.set(key, equipment);
  while (allyGearLru.size > ALLY_GEAR_CACHE_MAX_ENTRIES) {
    const oldest = allyGearLru.keys().next().value;
    if (oldest === undefined) break;
    allyGearLru.delete(oldest);
  }
  persistAllyGearCache(st);
  return true;
}

export function getCachedAllyEquipment(
  name: string | null | undefined,
  storage?: Storage | null,
): EquippedGearSnapshot | null {
  if (!name) return null;
  const key = name.trim().toLowerCase();
  if (!key) return null;
  const st = resolveAllyGearStorage(storage);
  hydrateAllyGearCache(st);
  const hit = allyGearLru.get(key);
  if (!hit) return null;
  allyGearLru.delete(key);
  allyGearLru.set(key, hit);
  return hit;
}

export function clearAllyGearCache(storage?: Storage | null): void {
  const st = resolveAllyGearStorage(storage);
  allyGearLru.clear();
  hydratedAllyGearStorage = undefined;
  if (st) {
    try {
      st.removeItem?.(ALLY_GEAR_CACHE_KEY);
    } catch {
      // Ignore storage error
    }
  }
}

export function ingestProfileSharedPayload(
  payload: unknown,
  storage?: Storage | null,
): { name: string; equipment: EquippedGearSnapshot } | null {
  const parsed = extractProfileSharedEquipment(payload);
  if (!parsed) return null;
  cacheAllyEquipment(parsed.name, parsed.equipment, storage);
  return parsed;
}

const hookedWsPrototypes = new WeakSet<object>();
const observedWsInstances = new WeakSet<object>();

function handlePassiveProfileMessage(ev: Event): void {
  try {
    const data = (ev as MessageEvent).data;
    if (typeof data !== 'string' || !data.includes('"profile_shared"')) return;
    ingestProfileSharedPayload(JSON.parse(data));
  } catch {
    // Strictly read-only passive observer: never throw into host WS loop
  }
}

/**
 * Installs a lightweight, strictly read-only passive WebSocket message observer
 * that captures incoming `profile_shared` frames into the ally equipment LRU cache.
 */
export function installPassiveProfileWsObserver(): void {
  try {
    if (typeof WebSocket === 'undefined' || !WebSocket.prototype) return;
    const proto = WebSocket.prototype as unknown as Record<string, unknown>;
    if (hookedWsPrototypes.has(proto)) return;
    const origAdd = proto.addEventListener;
    if (typeof origAdd !== 'function') return;
    hookedWsPrototypes.add(proto);

    const attachOnce = (ws: object): void => {
      if (!ws || typeof ws !== 'object' || observedWsInstances.has(ws)) return;
      observedWsInstances.add(ws);
      try {
        (origAdd as (...args: unknown[]) => unknown).call(ws, 'message', handlePassiveProfileMessage);
      } catch {
        // Ignore non-EventTarget mocks
      }
    };

    proto.addEventListener = function (this: object, ...args: unknown[]): unknown {
      attachOnce(this);
      return (origAdd as (...a: unknown[]) => unknown).apply(this, args);
    };

    const onmsgDesc = Object.getOwnPropertyDescriptor(proto, 'onmessage');
    if (onmsgDesc?.set && onmsgDesc.configurable !== false) {
      Object.defineProperty(proto, 'onmessage', {
        ...onmsgDesc,
        set(this: object, fn: unknown) {
          attachOnce(this);
          onmsgDesc.set!.call(this, fn);
        },
      });
    }
  } catch {
    // Ignore frozen or restricted WebSocket prototypes
  }
}

/**
 * Matches the local player's index in `combat.allies` by case-insensitive trimmed `characterName`,
 * falling back to `0` only when self name is unavailable (empty or generic `'Adventurer'`).
 */
export function resolveSelfAllyIndex(
  allies: readonly Pick<CombatActor, 'name'>[],
  characterName: string | null | undefined,
): number {
  if (allies.length === 0) return -1;
  const selfKey = (characterName ?? '').trim().toLowerCase();
  if (selfKey && selfKey !== 'adventurer') {
    const matched = allies.findIndex((a) => a.name.trim().toLowerCase() === selfKey);
    if (matched >= 0) return matched;
    if (allies.length === 1 && /^hero\s+\d+$/i.test(allies[0].name.trim())) return 0;
    return -1;
  }
  return 0;
}

/**
 * Selects the equipped `*_tool` HRID matching the active skilling zone (or Labyrinth skilling room).
 */
export function selectActiveSkillingTool(
  zone: IslandZone,
  equipment: EquipmentState | null | undefined,
  labyrinth?: LabyrinthTelemetry | null,
): string | null {
  const effectiveZone =
    labyrinth?.active && labyrinth.roomType === 'skilling' && labyrinth.skillZone
      ? labyrinth.skillZone
      : zone;
  const toolSlot = ZONE_TO_TOOL_SLOT[effectiveZone];
  if (!toolSlot) return null;
  return equipment?.slots[toolSlot]?.itemHrid ?? null;
}

let cachedInitClientActionDetailMap: Record<string, unknown> | null | undefined;

function getCachedInitClientActionDetailMap(): Record<string, unknown> | null {
  if (cachedInitClientActionDetailMap !== undefined) return cachedInitClientActionDetailMap;
  try {
    if (typeof localStorage === 'undefined') {
      cachedInitClientActionDetailMap = null;
      return null;
    }
    const raw = localStorage.getItem('initClientData');
    if (!raw) {
      cachedInitClientActionDetailMap = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    const map = parsed?.actionDetailMap;
    cachedInitClientActionDetailMap =
      map && typeof map === 'object' ? (map as Record<string, unknown>) : null;
  } catch {
    cachedInitClientActionDetailMap = null;
  }
  return cachedInitClientActionDetailMap;
}

/**
 * Resolves the active action's target item HRID using 3-tier priority:
 *  1. `primaryItemHash` (`...::/items/<slug>::<enhLevel>`) — exact item for Enhancing & Alchemy
 *  2. `actionDetailMap` (from Fiber `actionDetailMaps` or lazy-cached `localStorage.initClientData`)
 *     -> `outputItems[0].itemHrid` or `dropTable[0].itemHrid`
 *  3. Fallback slug derived from `actionHrid`, matched against `knownSlugs` when provided.
 */
export function resolveTargetItemHrid(opts: {
  readonly primaryItemHash?: string | null;
  readonly actionHrid?: string | null;
  readonly actionDetailMap?: Record<string, unknown> | null;
  readonly knownSlugs?: ReadonlySet<string> | null;
}): string | null {
  // Priority 1: primaryItemHash
  if (opts.primaryItemHash) {
    const m = opts.primaryItemHash.match(/(\/items\/[a-z0-9_]+)/i);
    if (m?.[1]) return m[1].toLowerCase();
  }

  // Priority 2: actionDetailMap (Fiber or lazy localStorage.initClientData)
  const hrid = opts.actionHrid?.trim() ?? '';
  if (hrid) {
    const detailMap = opts.actionDetailMap ?? getCachedInitClientActionDetailMap();
    const detail = detailMap?.[hrid] as Record<string, unknown> | undefined;
    if (detail && typeof detail === 'object') {
      const outputs = Array.isArray(detail.outputItems) ? detail.outputItems : null;
      const outHrid = (outputs?.[0] as Record<string, unknown> | undefined)?.itemHrid;
      if (typeof outHrid === 'string' && outHrid.trim()) return outHrid.trim().toLowerCase();
      const drops = Array.isArray(detail.dropTable) ? detail.dropTable : null;
      const dropHrid = (drops?.[0] as Record<string, unknown> | undefined)?.itemHrid;
      if (typeof dropHrid === 'string' && dropHrid.trim()) return dropHrid.trim().toLowerCase();
    }

    // Priority 3: Fallback slug derivation from actionHrid
    const slug = extractTargetSlug(hrid);
    if (slug) {
      if (!opts.knownSlugs || opts.knownSlugs.size === 0 || opts.knownSlugs.has(slug)) {
        return `/items/${slug}`;
      }
      // Try common gathering suffixes (e.g. birch_tree -> birch_log, cow -> milk)
      const candidates = [
        slug.replace(/_tree$/, '_log'),
        slug.replace(/_cow$/, '_milk'),
        slug === 'cow' ? 'milk' : '',
      ].filter(Boolean);
      for (const c of candidates) {
        if (opts.knownSlugs.has(c)) return `/items/${c}`;
      }
    }
  }
  return null;
}

function readActorCastName(
  rec: Record<string, unknown>,
  extras: Partial<CombatActor>,
): string | null {
  return (
    (typeof rec.castingAbilityName === 'string' && rec.castingAbilityName.trim()) ||
    extractAbilitySlug(extras.preparingAbilityHrid) ||
    (typeof rec.abilityHrid === 'string' ? humanizeHridSegment(rec.abilityHrid) : null) ||
    (extras.isPreparingAutoAttack ? 'Auto Attack' : null)
  );
}

function isFin(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
function nonEmptyStr(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}
function numPos(v: unknown, fb: number): number {
  return isFin(v) && v > 0 ? v : fb;
}
function numNonNeg(v: unknown, fb: number): number {
  return isFin(v) ? Math.max(0, v) : fb;
}

function parsePlayerCombatActor(
  pRec: Record<string, unknown>,
  idx: number,
  fromStaticCombatUnit = false,
): CombatActor {
  const d = pRec.combatDetails as Record<string, unknown> | undefined;
  const c = isPlainRecord(pRec.character) ? pRec.character : undefined;
  const ci = isPlainRecord(pRec.characterInfo) ? pRec.characterInfo : undefined;
  const name =
    nonEmptyStr(d?.name) ??
    nonEmptyStr(pRec.name) ??
    nonEmptyStr(c?.name) ??
    nonEmptyStr(ci?.name) ??
    `Hero ${idx + 1}`;
  const maxHp = numPos(d?.maxHitpoints ?? pRec.maxHitpoints, 1000);
  const hp = numNonNeg(d?.currentHitpoints ?? pRec.currentHitpoints, maxHp);
  const maxMp = numPos(d?.maxManapoints ?? pRec.maxManapoints, 300);
  const mp = numNonNeg(d?.currentManapoints ?? pRec.currentManapoints, maxMp);
  const extras = readActorFiberExtras(pRec);
  const castName = readActorCastName(pRec, extras);
  const weaponHint = (typeof pRec.weaponHrid === 'string' && pRec.weaponHrid) || castName || '';
  const avatarHrid =
    nonEmptyStr(pRec.avatarHrid) ??
    nonEmptyStr(c?.avatarHrid) ??
    nonEmptyStr(ci?.avatarHrid) ??
    nonEmptyStr(d?.avatarHrid);
  const avatarOutfitHrid =
    nonEmptyStr(pRec.avatarOutfitHrid) ??
    nonEmptyStr(c?.avatarOutfitHrid) ??
    nonEmptyStr(ci?.avatarOutfitHrid) ??
    nonEmptyStr(d?.avatarOutfitHrid);
  const weaponEnhRaw =
    pRec.weaponEnhancement ??
    d?.weaponEnhancement ??
    (isPlainRecord(pRec.mainHand) ? pRec.mainHand.enhancementLevel : undefined);
  const weaponEnhancement =
    typeof weaponEnhRaw === 'number' && Number.isFinite(weaponEnhRaw) && weaponEnhRaw > 0
      ? Math.floor(weaponEnhRaw)
      : undefined;
  return {
    id: `ally_${idx}_${name}`,
    name,
    isAlly: true,
    monsterId: null,
    hp,
    maxHp,
    mp,
    maxMp,
    alive: hp > 0,
    combatStyle: classifyCombatStyleFromStats(d?.combatStats ?? pRec.combatStats) ?? classifyCombatStyle(weaponHint),
    weaponTier: classifyWeaponTier(weaponHint),
    castingAbilityName: castName,
    castProgress: typeof pRec.castProgress === 'number' ? clampProgress(pRec.castProgress) : 0,
    castSeq: typeof pRec.castSeq === 'number' ? pRec.castSeq : 0,
    ...extras,
    ...(fromStaticCombatUnit ? { fromStaticCombatUnit: true } : {}),
    ...(avatarHrid ? { avatarHrid } : {}),
    ...(avatarOutfitHrid ? { avatarOutfitHrid } : {}),
    ...(weaponEnhancement !== undefined ? { weaponEnhancement } : {}),
  };
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

export function extractBattleAllies(
  obj: Record<string, unknown>,
  preferLabyrinth = false,
): CombatActor[] {
  const nonEmpty = (v: unknown): unknown[] | null => (Array.isArray(v) && v.length > 0 ? v : null);
  const partyList = nonEmpty(obj.players) ?? nonEmpty(obj.battlePlayers) ?? nonEmpty(obj.partyPlayers);
  const labList = nonEmpty(obj.labyrinthBattlePlayers);
  const list = preferLabyrinth ? (labList ?? partyList) : (partyList ?? labList);
  if (list) {
    const out: CombatActor[] = [];
    for (let i = 0; i < Math.min(5, list.length); i++) {
      if (isPlainRecord(list[i])) out.push(parsePlayerCombatActor(list[i] as Record<string, unknown>, i));
    }
    return out;
  }
  const rec = (v: unknown): Record<string, unknown> | null => (isPlainRecord(v) ? v : null);
  const liveSingle = preferLabyrinth
    ? (rec(obj.labyrinthBattlePlayer) ?? rec(obj.combatUnitInBattle) ?? rec(obj.combatPlayer))
    : (rec(obj.combatUnitInBattle) ?? rec(obj.combatPlayer) ?? rec(obj.labyrinthBattlePlayer));
  if (liveSingle) {
    return [parsePlayerCombatActor(liveSingle, 0)];
  }
  if (isPlainRecord(obj.combatUnit) && obj.combatUnit.isPlayer === true) {
    return [parsePlayerCombatActor(obj.combatUnit, 0, true)];
  }
  return [];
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
      const hrid = nonEmptyStr(first.actionHrid);
      if (hrid) snapshot.actionHrid = hrid;
      if (isFin(first.currentCount)) snapshot.currentCount = first.currentCount;
      if (isFin(first.maxCount)) snapshot.maxCount = first.maxCount;
      const itemHash = nonEmptyStr(first.primaryItemHash);
      if (itemHash) snapshot.primaryItemHash = itemHash;
      const updated = nonEmptyStr(first.updatedAt);
      if (updated) snapshot.actionUpdatedAt = updated;
      if (isFin(first.progress)) snapshot.progress = clampProgress(first.progress);
    }
  }
  if (isFin(stateObj.recentLootCounter)) snapshot.recentLootCounter = stateObj.recentLootCounter;
  if (Array.isArray(stateObj.recentLootItems)) snapshot.recentLootItems = stateObj.recentLootItems;

  // 2. Active monsters[] (multi-actor roster + primary boss summary)
  const nonEmpty = (v: unknown): unknown[] | null => (Array.isArray(v) && v.length > 0 ? v : null);
  const monsters =
    nonEmpty(stateObj.monsters) ??
    nonEmpty(stateObj.battleMonsters) ??
    nonEmpty(stateObj.combatMonsters) ??
    nonEmpty(stateObj.labyrinthBattleMonsters);
  if (monsters && monsters.length > 0) {
    const zoneHint = classifyCombatZone(snapshot.actionHrid ?? snapshot.actionName) ?? 'dragon_planet';
    const parsedEnemies: CombatActor[] = [];
    for (let i = 0; i < Math.min(5, monsters.length); i++) {
      const m = monsters[i];
      if (!m || typeof m !== 'object') continue;
      const mRec = m as Record<string, unknown>;
      const details = mRec.combatDetails as Record<string, unknown> | undefined;
      const rawName =
        nonEmptyStr(details?.name) ||
        nonEmptyStr(mRec.name) ||
        (typeof mRec.hrid === 'string' ? humanizeHridSegment(mRec.hrid) : `Enemy ${i + 1}`);
      const maxHp = numPos(details?.maxHitpoints ?? mRec.maxHitpoints, 1000);
      const hp = numNonNeg(details?.currentHitpoints ?? mRec.currentHitpoints, maxHp);
      const maxMp = numPos(details?.maxManapoints ?? mRec.maxManapoints, 200);
      const mp = numNonNeg(details?.currentManapoints ?? mRec.currentManapoints, maxMp);
      const extras = readActorFiberExtras(mRec);
      const castName = readActorCastName(mRec, extras);
      const mSlug = normalizeMonsterId(typeof mRec.hrid === 'string' ? mRec.hrid : rawName, zoneHint);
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
      nonEmptyStr(target.monsterName) ||
      nonEmptyStr(details?.name) ||
      (typeof target.hrid === 'string' ? humanizeHridSegment(target.hrid) : '');
    if (rawName && target.isPlayer !== true) snapshot.monsterName = rawName;
    const bHp = details?.currentHitpoints ?? target.currentHitpoints;
    const bMaxHp = details?.maxHitpoints ?? target.maxHitpoints;
    if (isFin(bHp)) snapshot.bossHp = Math.max(0, bHp);
    if (isFin(bMaxHp) && bMaxHp > 0) snapshot.bossMaxHp = bMaxHp;
  }

  // 2b. Party players[] / combatPlayer / player combatUnit
  const parsedAllies = extractBattleAllies(stateObj);
  if (parsedAllies.length > 0) {
    snapshot.allies = parsedAllies;
    snapshot.playerHp = parsedAllies[0].hp;
    snapshot.playerMaxHp = parsedAllies[0].maxHp;
  }

  // 2c. Full 26-slot equipment from characterItemByLocationMap (Map or Object) + characterItems fallback
  const charItems = Array.isArray(stateObj.characterItems) ? stateObj.characterItems : null;
  const locMap = stateObj.characterItemByLocationMap;
  if (locMap || charItems) {
    const parsedEq = parseCharacterEquipmentMap(locMap, charItems);
    if (Object.keys(parsedEq.slots).length > 0) {
      snapshot.equipment = parsedEq;
      if (parsedEq.slots.main_hand?.itemHrid) snapshot.weaponHrid = parsedEq.slots.main_hand.itemHrid;
      if (parsedEq.slots.body?.itemHrid) snapshot.armorHrid = parsedEq.slots.body.itemHrid;
    }
  }
  if (stateObj.actionDetailMaps && typeof stateObj.actionDetailMaps === 'object') {
    snapshot.actionDetailMap = stateObj.actionDetailMaps as Record<string, unknown>;
  } else if (stateObj.actionDetailMap && typeof stateObj.actionDetailMap === 'object') {
    snapshot.actionDetailMap = stateObj.actionDetailMap as Record<string, unknown>;
  }

  // 3. Character name & cosmetic avatar/outfit HRIDs
  if (stateObj.character && typeof stateObj.character === 'object') {
    const charRec = stateObj.character as Record<string, unknown>;
    if (typeof charRec.name === 'string' && charRec.name.trim()) {
      snapshot.characterName = charRec.name.trim();
    }
    const avatarHrid = nonEmptyStr(charRec.avatarHrid);
    if (avatarHrid) snapshot.avatarHrid = avatarHrid;
    const avatarOutfitHrid = nonEmptyStr(charRec.avatarOutfitHrid);
    if (avatarOutfitHrid) snapshot.avatarOutfitHrid = avatarOutfitHrid;
  }

  // 4. Active Personal Buffs (Labyrinth Scrolls)
  const personalBuffs = extractPersonalBuffsFromObject(stateObj);
  if (personalBuffs.length > 0) {
    snapshot.personalBuffs = personalBuffs;
  }

  // 5. Open sharedProfile / characterProfile in React Fiber state (passive capture)
  for (const cand of [stateObj.sharedProfile, stateObj.characterProfile, stateObj.viewedProfile, stateObj.profile]) {
    const shared = extractProfileSharedEquipment(cand);
    if (shared) {
      snapshot.sharedProfileEquipment = shared;
      break;
    }
  }

  return Object.keys(snapshot).length > 0 ? snapshot : null;
}

export function scoreBattleProps(p: unknown): number {
  if (!p || typeof p !== 'object') return -1;
  const r = p as Record<string, unknown>;
  const nonEmpty = (v: unknown): unknown[] | null => (Array.isArray(v) && v.length > 0 ? v : null);
  const rawPlayers =
    nonEmpty(r.players) ??
    nonEmpty(r.battlePlayers) ??
    nonEmpty(r.labyrinthBattlePlayers) ??
    (Array.isArray(r.players)
      ? r.players
      : Array.isArray(r.battlePlayers)
        ? r.battlePlayers
        : Array.isArray(r.labyrinthBattlePlayers)
          ? r.labyrinthBattlePlayers
          : null);
  const rawMonsters =
    nonEmpty(r.monsters) ??
    nonEmpty(r.battleMonsters) ??
    nonEmpty(r.labyrinthBattleMonsters) ??
    (Array.isArray(r.monsters)
      ? r.monsters
      : Array.isArray(r.battleMonsters)
        ? r.battleMonsters
        : Array.isArray(r.labyrinthBattleMonsters)
          ? r.labyrinthBattleMonsters
          : null);
  if (!rawPlayers || !rawMonsters) return -1;
  const players = rawPlayers as unknown[];
  const monsters = rawMonsters as unknown[];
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

function pickFreshestFiber<T>(
  fiber: Record<string, unknown>,
  scoreFn: (cand: unknown) => number,
  extractFn: (cand: unknown) => T | null,
  propsFirst = false,
): { val: T; fiber: Record<string, unknown> } | null {
  let best: { val: T; fiber: Record<string, unknown>; score: number } | null = null;
  for (const f of [fiber, fiber.alternate as Record<string, unknown> | undefined]) {
    if (!f || typeof f !== 'object') continue;
    const st = (f.stateNode as Record<string, unknown> | undefined)?.state;
    for (const cand of propsFirst ? [f.memoizedProps, st] : [st, f.memoizedProps]) {
      const s = scoreFn(cand);
      if (s >= 0 && (!best || s > best.score)) {
        const val = extractFn(cand);
        if (val !== null) best = { val, fiber: f, score: s };
      }
    }
  }
  return best ? { val: best.val, fiber: best.fiber } : null;
}

export function findLiveSkillingFiberState(
  rootEl: Element | null,
  cachedFiber?: Record<string, unknown> | null,
  maxNodes = 300,
): { state: Record<string, unknown>; fiber: Record<string, unknown> } | null {
  const hit = bfsReactRootFiber(rootEl, cachedFiber, maxNodes, (f) =>
    pickFreshestFiber(f, scoreSkillingState, (c) => c as Record<string, unknown>),
  );
  return hit ? { state: hit.val, fiber: hit.fiber } : null;
}

export const LABYRINTH_MONSTER_STYLES: Readonly<Record<string, CombatStyle>> = Object.freeze({
  shadow_archer: 'ranged',
  pyre_hunter: 'ranged',
  frost_sniper: 'ranged',
  siren: 'magic_water',
  salamander: 'magic_fire',
  dryad: 'magic_nature',
  mimic: 'stab',
  giant_mantis: 'slash',
  cyclops: 'smash',
  giant_scorpion: 'smash',
});

export const LABYRINTH_MONSTER_NAMES: Readonly<Record<string, string>> = Object.freeze({
  shadow_archer: '暗影弓手',
  pyre_hunter: '火焰猎手',
  frost_sniper: '霜冻狙击手',
  siren: '海妖',
  salamander: '火蜥蜴',
  dryad: '树精',
  giant_scorpion: '巨蝎',
  giant_mantis: '巨螳螂',
  cyclops: '独眼巨人',
  mimic: '宝箱怪',
});

export function getLabyrinthMonsterName(
  monsterId: string,
  lang: GameLang = getGameLang(),
): string {
  if (lang === 'zh' && LABYRINTH_MONSTER_NAMES[monsterId]) {
    return LABYRINTH_MONSTER_NAMES[monsterId];
  }
  return humanizeHridSegment(monsterId);
}

const LABYRINTH_SKILLING_ZONES: readonly IslandZone[] = Object.freeze([
  'milking',
  'foraging',
  'woodcutting',
  'cheesesmithing',
  'crafting',
  'tailoring',
  'cooking',
  'brewing',
  'alchemy',
  'enhancing',
]);

export function classifyLabyrinthSkillZone(input: string | null | undefined): IslandZone | null {
  if (!input) return null;
  const lower = input.toLowerCase().trim();
  const hridMatch = lower.match(/\/(?:skills|actions)\/([a-z_]+)/);
  if (hridMatch) {
    const slug = hridMatch[1] as IslandZone;
    if (LABYRINTH_SKILLING_ZONES.includes(slug)) return slug;
  }
  const direct = lower as IslandZone;
  if (LABYRINTH_SKILLING_ZONES.includes(direct)) return direct;
  const classified = classifyActionCategory(input);
  return LABYRINTH_SKILLING_ZONES.includes(classified) ? classified : null;
}

export function normalizeLabyrinthRoomType(raw: unknown): LabyrinthRoomType {
  const s = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (s.includes('combat') || s.includes('battle') || s.includes('fight') || s.includes('战斗')) {
    return 'combat';
  }
  if (s.includes('skill') || s.includes('gather') || s.includes('craft') || s.includes('生活') || s.includes('技能')) {
    return 'skilling';
  }
  if (s.includes('treasure') || s.includes('chest') || s.includes('loot') || s.includes('宝藏') || s.includes('宝箱')) {
    return 'treasure';
  }
  if (s.includes('descend') || s.includes('stair') || s.includes('exit') || s.includes('传送') || s.includes('下层')) {
    return 'descend';
  }
  return 'portal';
}

export function normalizeLabyrinthMonsterSlug(hridOrName: string | null | undefined): string | null {
  if (!hridOrName) return null;
  const trimmed = hridOrName.trim();
  if (!trimmed) return null;
  const slug = trimmed
    .replace(/^\/monsters\//i, '')
    .replace(/^.*\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (slug && slug in LABYRINTH_MONSTER_STYLES) return slug;
  for (const [k, cn] of Object.entries(LABYRINTH_MONSTER_NAMES)) {
    if (trimmed.includes(cn) || trimmed.toLowerCase().includes(k.replace(/_/g, ' '))) {
      return k;
    }
  }
  return slug || null;
}

export function getLabyrinthMonsterCombatStyle(monsterId: string | null | undefined): CombatStyle {
  if (monsterId && monsterId in LABYRINTH_MONSTER_STYLES) {
    return LABYRINTH_MONSTER_STYLES[monsterId];
  }
  return 'smash';
}

export interface ExtractedLabyrinthData {
  readonly telemetry: LabyrinthTelemetry;
  readonly battleAllies: readonly CombatActor[];
  readonly battleMonsters: readonly CombatActor[];
  readonly doubleProgressCount: number | null;
  readonly isDoubleProgress: boolean;
  readonly hasLiveBattleMonsters: boolean;
  readonly hasLiveRoomProgress: boolean;
}

export function parseLabyrinthPathData(raw: unknown): { x: number; y: number }[] {
  let parsed = raw;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  const out: { x: number; y: number }[] = [];
  for (const pt of parsed) {
    if (Array.isArray(pt) && typeof pt[0] === 'number' && typeof pt[1] === 'number') {
      out.push({ x: pt[0], y: pt[1] });
    } else if (pt && typeof pt === 'object') {
      const r = pt as Record<string, unknown>;
      if (typeof r.x === 'number' && typeof r.y === 'number') out.push({ x: r.x, y: r.y });
    }
  }
  return out;
}

function lookupLabyrinthCell(rd: unknown, x: number, y: number): Record<string, unknown> | null {
  if (Array.isArray(rd)) {
    const row = rd[y];
    if (Array.isArray(row) && row[x] && typeof row[x] === 'object') return row[x] as Record<string, unknown>;
  } else if (rd && typeof rd === 'object') {
    const cell = (rd as Record<string, unknown>)[`${x},${y}`];
    if (cell && typeof cell === 'object') return cell as Record<string, unknown>;
  }
  return null;
}

function findActiveLabyrinthRoom(
  cl: Record<string, unknown>,
  preferNonPortal = false,
): Record<string, unknown> | null {
  let rd: unknown = cl.roomData;
  if (typeof rd === 'string') {
    try {
      rd = JSON.parse(rd);
    } catch {
      rd = null;
    }
  }
  const path = parseLabyrinthPathData(cl.pathData);
  if (path.length > 0) {
    const atPath = lookupLabyrinthCell(rd, path[0].x, path[0].y);
    if (atPath) return atPath;
  }
  for (const cand of [cl.currentRoom, cl.activeRoom, cl.room]) {
    if (cand && typeof cand === 'object' && !Array.isArray(cand)) {
      const rec = cand as Record<string, unknown>;
      if (rec.roomType || rec.monsterHrid || rec.skillHrid) return rec;
    }
  }
  const pos = (cl.currentPos ?? cl.currentPosition ?? cl.playerPos) as Record<string, unknown> | undefined;
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
    const atPos = lookupLabyrinthCell(rd, pos.x, pos.y);
    if (atPos) return atPos;
  }
  const isMarked = (r: Record<string, unknown>) => Boolean(r.isCurrent || r.active || r.inProgress || r.isActive);
  const pickFromList = (list: Record<string, unknown>[]): Record<string, unknown> | null => {
    const marked = list.find(isMarked);
    if (marked) return marked;
    if (preferNonPortal) {
      const live = list.find((r) => {
        const rt = normalizeLabyrinthRoomType(r.roomType);
        return (rt === 'skilling' || rt === 'combat') && !r.cleared;
      });
      if (live) return live;
    }
    return (
      list.find((r) => typeof r.roomType === 'string' && !String(r.roomType).includes('empty') && !r.cleared) ??
      list.find((r) => typeof r.roomType === 'string') ??
      list[0] ??
      null
    );
  };
  if (rd && typeof rd === 'object' && !Array.isArray(rd)) {
    const rec = rd as Record<string, unknown>;
    if (rec.roomType || rec.monsterHrid || rec.skillHrid) return rec;
    return pickFromList(Object.values(rec).filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object')));
  }
  if (Array.isArray(rd)) {
    const flat: Record<string, unknown>[] = [];
    for (const item of rd) {
      if (Array.isArray(item)) {
        for (const sub of item) if (sub && typeof sub === 'object') flat.push(sub as Record<string, unknown>);
      } else if (item && typeof item === 'object') {
        flat.push(item as Record<string, unknown>);
      }
    }
    return pickFromList(flat);
  }
  return null;
}

function parseLabyrinthBattleMonsters(
  rawMonsters: unknown,
  fallbackMonsterId: string | null,
  fallbackLevel: number | null,
): CombatActor[] {
  if (!Array.isArray(rawMonsters)) return [];
  const out: CombatActor[] = [];
  rawMonsters.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object') return;
    const rec = raw as Record<string, unknown>;
    const hrid =
      (typeof rec.hrid === 'string' && rec.hrid) ||
      (typeof rec.monsterHrid === 'string' && rec.monsterHrid) ||
      null;
    const monsterId = normalizeLabyrinthMonsterSlug(hrid) ?? fallbackMonsterId;
    const rawName = typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : null;
    const displayName =
      rawName ??
      (monsterId ? getLabyrinthMonsterName(monsterId) : `Labyrinth Foe ${idx + 1}`);
    const details = (rec.combatDetails ?? {}) as Record<string, unknown>;
    const maxHp = numPos(
      details.maxHitpoints ?? rec.maxHitpoints ?? rec.maxHp,
      Math.max(1200, (fallbackLevel ?? 100) * 18),
    );
    const hp = numNonNeg(details.currentHitpoints ?? rec.currentHitpoints ?? rec.hp, maxHp);
    const maxMp = numPos(details.maxManapoints ?? rec.maxManapoints, 300);
    const mp = numNonNeg(details.currentManapoints ?? rec.currentManapoints, maxMp);
    const extras = readActorFiberExtras(rec);
    const castName = readActorCastName(rec, extras);
    const combatStyle: CombatStyle =
      monsterId && monsterId in LABYRINTH_MONSTER_STYLES
        ? LABYRINTH_MONSTER_STYLES[monsterId]
        : (classifyCombatStyleFromStats(details.combatStats ?? rec.combatStats) ??
            classifyCombatStyle(castName ?? monsterId ?? ''));
    out.push({
      id: `labyrinth_enemy_${idx}_${monsterId ?? 'foe'}`,
      name: displayName,
      isAlly: false,
      monsterId,
      hp: Math.max(0, Math.round(hp)),
      maxHp: Math.max(1, Math.round(maxHp)),
      mp: Math.max(0, Math.round(mp)),
      maxMp: Math.max(1, Math.round(maxMp)),
      alive: hp > 0,
      combatStyle,
      weaponTier: 'novice',
      castingAbilityName: castName,
      castProgress: typeof rec.castProgress === 'number' ? clampProgress(rec.castProgress) : 0,
      castSeq: typeof rec.castSeq === 'number' ? rec.castSeq : 0,
      ...extras,
    });
  });
  return out;
}

export function extractLabyrinthState(candidate: unknown): ExtractedLabyrinthData | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const root = candidate as Record<string, unknown>;
  const obj =
    root.state && typeof root.state === 'object' ? (root.state as Record<string, unknown>) : root;

  const cl = obj.characterLabyrinth as Record<string, unknown> | null | undefined;
  const lrp = obj.labyrinthRoomProgress;
  const lbm = obj.labyrinthBattleMonsters;

  const hasCl = Boolean(cl && typeof cl === 'object');
  const hasLbm = Array.isArray(lbm) && lbm.length > 0;
  const hasLrp = isFin(lrp) || Boolean(lrp && typeof lrp === 'object');
  if (!hasCl && !hasLbm && !hasLrp) return null;

  const floorRaw = cl?.currentFloor ?? cl?.floor;
  const floor = isFin(floorRaw) && floorRaw >= 1 ? Math.round(floorRaw) : 1;

  const activeRoom = hasCl ? findActiveLabyrinthRoom(cl!, hasLbm || hasLrp) : null;
  const rawRoomType =
    activeRoom?.roomType ?? cl?.roomType ?? (hasLbm ? '/labyrinth_room_types/combat' : undefined);
  let roomType = hasLbm ? 'combat' : normalizeLabyrinthRoomType(rawRoomType);

  let skillZone = classifyLabyrinthSkillZone(nonEmptyStr(activeRoom?.skillHrid) || nonEmptyStr(cl?.skillHrid));

  const firstMonsterRec =
    hasLbm && lbm[0] && typeof lbm[0] === 'object' ? (lbm[0] as Record<string, unknown>) : null;
  const monsterId = normalizeLabyrinthMonsterSlug(
    nonEmptyStr(activeRoom?.monsterHrid) || nonEmptyStr(firstMonsterRec?.hrid) || nonEmptyStr(firstMonsterRec?.monsterHrid),
  );
  const rawLevel =
    activeRoom?.recommendedLevel ??
    activeRoom?.targetLevel ??
    activeRoom?.monsterLevel ??
    firstMonsterRec?.level ??
    firstMonsterRec?.targetLevel;
  const monsterLevel = isFin(rawLevel) && rawLevel > 0 ? Math.round(rawLevel) : null;

  const battleMonsters = parseLabyrinthBattleMonsters(lbm, monsterId, monsterLevel);
  const battleAllies = extractBattleAllies(obj, true);
  const monsterName =
    battleMonsters[0]?.name ??
    nonEmptyStr(firstMonsterRec?.name) ??
    (monsterId ? getLabyrinthMonsterName(monsterId) : null);

  let roomProgress = 0;
  let remainingSec: number | null = null;
  let doubleProgressCount: number | null = null;
  let isDoubleProgress = false;

  if (isFin(lrp)) {
    roomProgress = clampProgress(lrp > 1 ? lrp / 100 : lrp);
  } else if (lrp && typeof lrp === 'object') {
    const pr = lrp as Record<string, unknown>;
    if (isFin(pr.currentWorkValue) && isFin(pr.targetWorkValue) && pr.targetWorkValue > 0) {
      roomProgress = clampProgress(pr.currentWorkValue / pr.targetWorkValue);
    } else if (isFin(pr.targetLevel) && pr.targetLevel > 0) {
      roomProgress = clampProgress((isFin(pr.currentEnhLevel) ? pr.currentEnhLevel : 0) / pr.targetLevel);
      if (!hasLbm) {
        roomType = 'skilling';
        if (!skillZone) skillZone = 'enhancing';
      }
    } else if (isFin(pr.progress)) {
      roomProgress = clampProgress(pr.progress > 1 ? pr.progress / 100 : pr.progress);
    } else if (isFin(pr.currentProgress)) {
      roomProgress =
        isFin(pr.maxProgress) && pr.maxProgress > 0
          ? clampProgress(pr.currentProgress / pr.maxProgress)
          : clampProgress(pr.currentProgress);
    } else if (isFin(pr.current) && isFin(pr.target) && pr.target > 0) {
      roomProgress = clampProgress(pr.current / pr.target);
    }
    const rem = pr.remainingSec ?? pr.remainingSeconds ?? pr.remainingTime ?? pr.timeRemaining;
    if (isFin(rem) && rem >= 0) {
      remainingSec = rem > 1000 ? Math.round(rem / 1000) : Math.round(rem);
    } else if (typeof pr.endTime === 'string' || typeof pr.expiresAt === 'string') {
      const endMs = Date.parse(String(pr.endTime ?? pr.expiresAt));
      if (Number.isFinite(endMs)) remainingSec = Math.max(0, Math.round((endMs - Date.now()) / 1000));
    } else if (isFin(pr.actionCounter) && isFin(pr.actionTimeMs) && pr.actionTimeMs > 0) {
      remainingSec = Math.max(0, Math.round(120 - (pr.actionCounter * pr.actionTimeMs) / 1000));
    }
    if (isFin(pr.doubleProgressCount)) doubleProgressCount = pr.doubleProgressCount;
    if (pr.isDoubleProgress === true || pr.doubleProgress === true) isDoubleProgress = true;
  }

  if (!hasLbm && (roomType === 'portal' || roomType === 'descend') && (hasLrp || (roomType === 'portal' && skillZone))) {
    roomType = 'skilling';
  }

  const active = Boolean(
    hasLbm ||
      hasLrp ||
      (hasCl && (cl!.isActive === true || cl!.inLabyrinth === true)) ||
      (activeRoom && (activeRoom.inProgress === true || activeRoom.isActive === true)),
  );

  return {
    telemetry: Object.freeze({
      active,
      floor,
      roomType,
      skillZone,
      monsterId,
      monsterName,
      monsterLevel,
      roomProgress,
      remainingSec,
      doubleProgressSeq: 0,
    }),
    battleAllies,
    battleMonsters,
    doubleProgressCount,
    isDoubleProgress,
    hasLiveBattleMonsters: hasLbm,
    hasLiveRoomProgress: hasLrp,
  };
}

function scoreLabyrinthCandidate(obj: unknown): number {
  if (!obj || typeof obj !== 'object') return -1;
  const r = obj as Record<string, unknown>;
  let score = -1;
  if (r.characterLabyrinth && typeof r.characterLabyrinth === 'object') {
    score = Math.max(score, 20);
    const cl = r.characterLabyrinth as Record<string, unknown>;
    if (typeof cl.currentFloor === 'number') score += 20;
    if (cl.roomData || cl.currentRoom) score += 30;
  }
  if (r.labyrinthRoomProgress !== undefined && r.labyrinthRoomProgress !== null) {
    score = Math.max(score, 10) + 25;
  }
  if (Array.isArray(r.labyrinthBattleMonsters) && r.labyrinthBattleMonsters.length > 0) {
    score = Math.max(score, 10) + 40;
  }
  return score;
}

export function findLiveLabyrinthFiberState(
  rootEl: Element | null,
  cachedFiber?: Record<string, unknown> | null,
  maxNodes = 6000,
): { data: ExtractedLabyrinthData; fiber: Record<string, unknown> } | null {
  const hit = bfsReactRootFiber(rootEl, cachedFiber, maxNodes, (f) =>
    pickFreshestFiber(f, scoreLabyrinthCandidate, extractLabyrinthState, true),
  );
  return hit ? { data: hit.val, fiber: hit.fiber } : null;
}

function readDomLabyrinthFallback(root: ParentNode): LabyrinthTelemetry | null {
  const panel = queryFirst<HTMLElement>(MWI_SELECTORS.labyrinthPanel, root);
  if (!panel) return null;
  if (typeof panel.offsetParent !== 'undefined' && panel.offsetParent === null) return null;
  const text = (panel.textContent ?? '').trim();
  const floorMatch = text.match(/(?:Floor|F|第)\s*(\d+)/i);
  const floor = floorMatch ? Math.max(1, Number.parseInt(floorMatch[1], 10)) : 1;
  const remMatch = text.match(/(\d+)\s*s\b/i);
  const remainingSec = remMatch ? Number.parseInt(remMatch[1], 10) : null;
  const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const roomProgress = pctMatch ? clampProgress(Number.parseFloat(pctMatch[1]) / 100) : 0;
  const skillZone = classifyLabyrinthSkillZone(text);
  const monsterId = normalizeLabyrinthMonsterSlug(text);
  const roomType: LabyrinthRoomType = monsterId
    ? 'combat'
    : skillZone
      ? 'skilling'
      : normalizeLabyrinthRoomType(text);
  return Object.freeze({
    active: true,
    floor,
    roomType,
    skillZone,
    monsterId,
    monsterName: monsterId ? getLabyrinthMonsterName(monsterId) : null,
    monsterLevel: null,
    roomProgress,
    remainingSec,
    doubleProgressSeq: 0,
  });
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
    const fiberKey = Object.keys(record).find((k) => /^__react(?:Fiber|Container|Props)\$/.test(k));
    const startNode = fiberKey ? (record[fiberKey] as Record<string, unknown> | undefined) : undefined;
    if (!startNode || typeof startNode !== 'object') return null;

    const dp = (startNode.memoizedProps ?? startNode) as Record<string, unknown>;
    const merged: FiberSnapshot = {};
    for (const k of ['actionHrid', 'actionName', 'primaryItemHash', 'monsterName'] as const) {
      if (typeof dp[k] === 'string') merged[k] = dp[k] as string;
    }
    if (typeof dp.progress === 'number') merged.progress = clampProgress(dp.progress);
    if (typeof dp.currentCount === 'number') merged.currentCount = dp.currentCount;
    if (typeof dp.maxCount === 'number') merged.maxCount = dp.maxCount;

    const inspectNode = (node: Record<string, unknown>): FiberSnapshot | null => {
      const sn = node.stateNode as Record<string, unknown> | undefined;
      const mp = node.memoizedProps as Record<string, unknown> | undefined;
      return (
        (sn && typeof sn === 'object' ? extractGameCoreState(sn.gameCore) ?? extractGameCoreState(sn.state) : null) ??
        (mp && typeof mp === 'object' ? extractGameCoreState(mp.gameCore) ?? extractGameCoreState(mp) : null)
      );
    };

    for (const [dir, limit] of [['return', maxSteps], ['child', Math.min(20, maxSteps)]] as const) {
      let cur: Record<string, unknown> | undefined = startNode;
      for (let i = 0; i < limit && cur; i++) {
        const found = inspectNode(cur);
        if (found) return { ...merged, ...found };
        cur = cur[dir] as Record<string, unknown> | undefined;
      }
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

function readSvgAvatarHrids(scope: ParentNode): { avatarHrid: string | null; avatarOutfitHrid: string | null } {
  let avatarHrid: string | null = null;
  let avatarOutfitHrid: string | null = null;
  if (typeof scope.querySelectorAll !== 'function') return { avatarHrid, avatarOutfitHrid };
  for (const el of scope.querySelectorAll('svg use')) {
    const href = getSvgUseHref(el);
    const hashIdx = href.indexOf('#');
    if (hashIdx < 0) continue;
    const slug = href.slice(hashIdx + 1).trim();
    if (!slug) continue;
    if (!avatarOutfitHrid && href.includes('avatar_outfits_sprite')) avatarOutfitHrid = `/avatar_outfits/${slug}`;
    else if (!avatarHrid && href.includes('avatars_sprite')) avatarHrid = `/avatars/${slug}`;
    if (avatarHrid && avatarOutfitHrid) break;
  }
  return { avatarHrid, avatarOutfitHrid };
}

export function readDomHeaderAvatar(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
): { avatarHrid: string | null; avatarOutfitHrid: string | null } {
  if (!root || typeof root.querySelectorAll !== 'function') return { avatarHrid: null, avatarOutfitHrid: null };
  return readSvgAvatarHrids(queryFirst<HTMLElement>(MWI_SELECTORS.header, root) ?? root);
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

export function readDomCombatActors(
  areaSelectors: readonly string[],
  isAlly: boolean,
  combatZoneId: CombatZoneId,
  defaultWeaponTier: WeaponTier,
  root: ParentNode,
  stickyStyles?: Map<string, CombatStyle>,
  splatsOut?: Map<string, DomCombatSplat[]>,
  vitalsParsedOut?: Map<string, { hasHp: boolean; hasMp: boolean }>,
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
    if (vitalsParsedOut) {
      vitalsParsedOut.set(actorId, {
        hasHp: hpPair.current !== null && hpPair.max !== null && hpPair.max > 0,
        hasMp: mpPair.current !== null && mpPair.max !== null && mpPair.max > 0,
      });
    }
    const domAv = isAlly ? readSvgAvatarHrids(el) : null;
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
      ...(domAv?.avatarHrid ? { avatarHrid: domAv.avatarHrid } : {}),
      ...(domAv?.avatarOutfitHrid ? { avatarOutfitHrid: domAv.avatarOutfitHrid } : {}),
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
  private cachedLabyrinthFiber: Record<string, unknown> | null = null;
  private prevLabyrinthRoomKey: string | null = null;
  private prevLabyrinthProgress = 0;
  private prevLabyrinthStepDelta = 0;
  private prevDoubleProgressCount: number | null = null;
  private labyrinthDoubleProgressSeq = 0;
  private lastLabyrinthDoubleCount: number | null = null;
  private lastLabyrinthIsDouble = false;
  private prevRecentLootCounter: number | null = null;
  private lastRecentLootCounter: number | null = null;
  private prevEnhancingLevel: number | null = null;
  private prevEnhancingItemBase: string | null = null;
  private localCycleActionKey: string | null = null;
  private localCycleStartMs = 0;
  private localCycleLastCount: number | null = null;
  private readonly stickyActorStyles = new Map<string, CombatStyle>();
  private readonly stickyActorAvatars = new Map<
    string,
    { avatarHrid?: string; avatarOutfitHrid?: string }
  >();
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
    installPassiveProfileWsObserver();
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

  public setMockLabyrinthState(override: Partial<LabyrinthTelemetry> | null): void {
    if (!override) {
      this.setOverrideState(null);
      return;
    }
    const mergedLab: LabyrinthTelemetry = {
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      ...override,
    };
    const isCombat = mergedLab.active && mergedLab.roomType === 'combat';
    const monsterId = mergedLab.monsterId ?? (isCombat ? 'shadow_archer' : null);
    const monsterName =
      mergedLab.monsterName ??
      (monsterId ? LABYRINTH_MONSTER_NAMES[monsterId] ?? humanizeHridSegment(monsterId) : null);
    this.setOverrideState({
      zone: 'labyrinth',
      actionName:
        isCombat
          ? `Labyrinth F${mergedLab.floor} · ${monsterName ?? 'Combat'}`
          : mergedLab.roomType === 'skilling'
            ? `Labyrinth F${mergedLab.floor} · ${mergedLab.skillZone ?? 'Skilling'}`
            : `Labyrinth F${mergedLab.floor} · ${mergedLab.roomType}`,
      actionHrid:
        mergedLab.roomType === 'skilling' && mergedLab.skillZone
          ? `/actions/${mergedLab.skillZone}/labyrinth_challenge`
          : '/actions/labyrinth/explore',
      progress: mergedLab.roomProgress,
      monsterName,
      labyrinth: {
        ...mergedLab,
        monsterId,
        monsterName,
      },
    });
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

    // Track Labyrinth ×2 double-progress jumps
    const rawLab = rawNext.labyrinth;
    let doubleProgressSeq = rawLab.doubleProgressSeq;
    if (rawLab.active) {
      const roomKey = `${rawLab.floor}:${rawLab.roomType}:${rawLab.skillZone ?? ''}:${rawLab.monsterId ?? ''}`;
      if (this.prevLabyrinthRoomKey !== roomKey) {
        this.prevLabyrinthRoomKey = roomKey;
        this.prevLabyrinthProgress = rawLab.roomProgress;
        this.prevLabyrinthStepDelta = 0;
        this.prevDoubleProgressCount = this.lastLabyrinthDoubleCount;
        if (doubleProgressSeq > this.labyrinthDoubleProgressSeq) {
          this.labyrinthDoubleProgressSeq = doubleProgressSeq;
        }
      } else {
        const delta = rawLab.roomProgress - this.prevLabyrinthProgress;
        const explicitCountUp =
          this.lastLabyrinthDoubleCount !== null &&
          this.prevDoubleProgressCount !== null &&
          this.lastLabyrinthDoubleCount > this.prevDoubleProgressCount;
        const heuristicDoubleJump =
          delta >= 0.15 ||
          (this.prevLabyrinthStepDelta > 0.005 &&
            delta >= this.prevLabyrinthStepDelta * 1.75 &&
            delta >= 0.04);
        if (explicitCountUp || this.lastLabyrinthIsDouble || heuristicDoubleJump) {
          this.labyrinthDoubleProgressSeq += 1;
        }
        if (delta > 0.005 && !heuristicDoubleJump) {
          this.prevLabyrinthStepDelta = delta;
        }
        this.prevLabyrinthProgress = rawLab.roomProgress;
        this.prevDoubleProgressCount = this.lastLabyrinthDoubleCount;
      }
      doubleProgressSeq = Math.max(doubleProgressSeq, this.labyrinthDoubleProgressSeq);
    } else {
      this.prevLabyrinthRoomKey = null;
      this.prevLabyrinthProgress = 0;
      this.prevLabyrinthStepDelta = 0;
      this.prevDoubleProgressCount = null;
    }
    const labyrinth: LabyrinthTelemetry = Object.freeze({
      ...rawLab,
      doubleProgressSeq,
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
    const isCombatActive =
      rawNext.zone === 'combat' || (labyrinth.active && labyrinth.roomType === 'combat');
    if (isCombatActive) {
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
      isCombatActive &&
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
      isCombatActive &&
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
      labyrinth,
    });

    const eqDiff = (a?: EquipmentState | null, p?: EquipmentState | null): boolean => {
      if (Boolean(a) !== Boolean(p)) return true;
      if (!a || !p) return false;
      return (
        a.maxEnhancement !== p.maxEnhancement ||
        a.weaponEnhancement !== p.weaponEnhancement ||
        Object.keys(a.slots).length !== Object.keys(p.slots).length ||
        a.slots.main_hand?.itemHrid !== p.slots.main_hand?.itemHrid ||
        a.slots.body?.itemHrid !== p.slots.body?.itemHrid
      );
    };
    const actorDiff = (a: CombatActor, p?: CombatActor): boolean =>
      !p ||
      a.id !== p.id ||
      a.hp !== p.hp ||
      a.combatStyle !== p.combatStyle ||
      a.castingAbilityName !== p.castingAbilityName ||
      a.attackAttemptCounter !== p.attackAttemptCounter ||
      a.damageSplatCounter !== p.damageSplatCounter ||
      a.criticalDamageSplatCounter !== p.criticalDamageSplatCounter ||
      a.avatarHrid !== p.avatarHrid ||
      a.avatarOutfitHrid !== p.avatarOutfitHrid ||
      eqDiff(a.equipment, p.equipment);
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
      next.avatarHrid !== this.state.avatarHrid ||
      next.avatarOutfitHrid !== this.state.avatarOutfitHrid ||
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
      next.skilling.targetItemHrid !== this.state.skilling.targetItemHrid ||
      next.skilling.activeToolHrid !== this.state.skilling.activeToolHrid ||
      next.skilling.enhancingOutcome !== this.state.skilling.enhancingOutcome ||
      next.skilling.enhancingLevel !== this.state.skilling.enhancingLevel ||
      next.skilling.queueLength !== this.state.skilling.queueLength ||
      next.skilling.alchemyMode !== this.state.skilling.alchemyMode ||
      next.equipment.maxEnhancement !== this.state.equipment.maxEnhancement ||
      next.equipment.weaponEnhancement !== this.state.equipment.weaponEnhancement ||
      Object.keys(next.equipment.slots).length !== Object.keys(this.state.equipment.slots).length ||
      next.labyrinth.active !== this.state.labyrinth.active ||
      next.labyrinth.floor !== this.state.labyrinth.floor ||
      next.labyrinth.roomType !== this.state.labyrinth.roomType ||
      next.labyrinth.skillZone !== this.state.labyrinth.skillZone ||
      next.labyrinth.monsterId !== this.state.labyrinth.monsterId ||
      Math.abs(next.labyrinth.roomProgress - this.state.labyrinth.roomProgress) > 0.005 ||
      next.labyrinth.remainingSec !== this.state.labyrinth.remainingSec ||
      next.labyrinth.doubleProgressSeq !== this.state.labyrinth.doubleProgressSeq;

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
      this.lastLabyrinthDoubleCount = null;
      this.lastLabyrinthIsDouble = false;
      const actionName =
        this.overrideState.actionName ?? this.state.actionName ?? 'Idle';
      const actionHrid =
        this.overrideState.actionHrid !== undefined
          ? this.overrideState.actionHrid
          : null;
      const ovLab = this.overrideState.labyrinth;
      const zone =
        this.overrideState.zone ??
        (ovLab?.active ? 'labyrinth' : classifyActionCategory(actionHrid ?? actionName));
      const labyrinth: LabyrinthTelemetry = ovLab
        ? {
            ...INITIAL_LABYRINTH_TELEMETRY,
            ...ovLab,
            active: ovLab.active ?? true,
            roomProgress: clampProgress(ovLab.roomProgress ?? this.overrideState.progress ?? 0),
          }
        : zone === 'labyrinth'
          ? { ...INITIAL_LABYRINTH_TELEMETRY, active: true, roomType: 'portal' }
          : INITIAL_LABYRINTH_TELEMETRY;
      const isLabCombat = labyrinth.active && labyrinth.roomType === 'combat';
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
        (isLabCombat
          ? 'labyrinth_chamber'
          : classifyCombatZone(actionHrid) ??
            classifyCombatZone(actionName) ??
            'dragon_planet');
      const labMonsterId = labyrinth.monsterId ?? 'shadow_archer';
      const labMonsterName =
        labyrinth.monsterName ??
        getLabyrinthMonsterName(labMonsterId);
      const fallbackActors =
        (zone === 'combat' || isLabCombat) && (!ovCombat?.allies?.length || !ovCombat?.enemies?.length)
          ? buildFallbackActors(
              combatZoneId,
              this.overrideState.characterName ?? this.state.characterName,
              isLabCombat ? labMonsterName : (this.overrideState.monsterName ?? null),
              ovCombat?.playerHp ?? null,
              ovCombat?.playerMaxHp ?? null,
              ovCombat?.bossHp ?? null,
              ovCombat?.bossMaxHp ?? null,
              equipment,
            )
          : null;
      const resolvedLabEnemies: readonly CombatActor[] = ovCombat?.enemies?.length
        ? ovCombat.enemies
        : isLabCombat
          ? [
              {
                id: `labyrinth_enemy_0_${labMonsterId}`,
                name: labMonsterName,
                isAlly: false,
                monsterId: labMonsterId,
                hp: ovCombat?.bossHp ?? Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
                maxHp: ovCombat?.bossMaxHp ?? Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
                mp: 300,
                maxMp: 300,
                alive: true,
                combatStyle: getLabyrinthMonsterCombatStyle(labMonsterId),
                weaponTier: 'novice',
                castingAbilityName: null,
                castProgress: 0,
                castSeq: 0,
              },
            ]
          : (fallbackActors?.enemies ?? []);
      const ovSk = this.overrideState.skilling;
      const ovSlug = ovSk?.targetSlug ?? extractTargetSlug(actionHrid);
      const ovEq: EquipmentState = this.overrideState.equipment ?? this.state.equipment;
      const ovTargetItemHrid =
        ovSk?.targetItemHrid !== undefined
          ? ovSk.targetItemHrid
          : resolveTargetItemHrid({
              primaryItemHash: this.overrideState.primaryItemHash ?? null,
              actionHrid,
            });
      const ovActiveToolHrid =
        ovSk?.activeToolHrid !== undefined
          ? ovSk.activeToolHrid
          : selectActiveSkillingTool(zone, ovEq, labyrinth);
      const ovCur = ovSk?.currentCount ?? this.overrideState.currentCount ?? 0;
      const ovMax = ovSk?.maxCount ?? this.overrideState.maxCount ?? 0;
      return {
        zone,
        actionName,
        actionHrid,
        progress: clampProgress(this.overrideState.progress ?? (labyrinth.active ? labyrinth.roomProgress : 0)),
        currentCount: this.overrideState.currentCount ?? null,
        maxCount: this.overrideState.maxCount ?? null,
        primaryItemHash: this.overrideState.primaryItemHash ?? null,
        monsterName: this.overrideState.monsterName ?? (isLabCombat ? labMonsterName : null),
        characterName:
          this.overrideState.characterName ?? this.state.characterName,
        avatarHrid:
          this.overrideState.avatarHrid !== undefined
            ? this.overrideState.avatarHrid
            : (this.state.avatarHrid ?? null),
        avatarOutfitHrid:
          this.overrideState.avatarOutfitHrid !== undefined
            ? this.overrideState.avatarOutfitHrid
            : (this.state.avatarOutfitHrid ?? null),
        recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
        recentXp: this.overrideState.recentXp ?? this.state.recentXp,
        completionCount: this.state.completionCount,
        equipment: ovEq,
        combat: {
          mode: ovCombat?.mode ?? this.combatMode,
          combatZoneId,
          allies: ovCombat?.allies?.length ? ovCombat.allies : (fallbackActors?.allies ?? []),
          enemies: resolvedLabEnemies,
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
          targetItemHrid: ovTargetItemHrid,
          activeToolHrid: ovActiveToolHrid,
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
        labyrinth,
        personalBuffs:
          this.overrideState.personalBuffs ??
          readPersonalBuffsSnapshot(this.root, undefined, now),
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
    const liveLabHit = findLiveLabyrinthFiberState(reactRootEl, this.cachedLabyrinthFiber);
    this.cachedLabyrinthFiber = liveLabHit ? liveLabHit.fiber : null;
    this.lastLabyrinthDoubleCount = liveLabHit ? liveLabHit.data.doubleProgressCount : null;
    this.lastLabyrinthIsDouble = liveLabHit ? liveLabHit.data.isDoubleProgress : false;
    const domLab = !liveLabHit ? readDomLabyrinthFallback(this.root) : null;
    let labyrinth: LabyrinthTelemetry = liveLabHit
      ? liveLabHit.data.telemetry
      : (domLab ?? INITIAL_LABYRINTH_TELEMETRY);
    const rawFiber: FiberSnapshot | null =
      legacyFiber || liveSkillingSnap || liveBattleSnap
        ? { ...(legacyFiber ?? {}), ...(liveBattleSnap ?? {}), ...(liveSkillingSnap ?? {}) }
        : null;
    const fiber: FiberSnapshot | null =
      rawFiber &&
      liveBattleSnap?.allies?.length &&
      !liveBattleSnap.allies[0].fromStaticCombatUnit &&
      (!rawFiber.allies?.length || rawFiber.allies[0].fromStaticCombatUnit)
        ? {
            ...rawFiber,
            allies: liveBattleSnap.allies,
            playerHp: liveBattleSnap.playerHp,
            playerMaxHp: liveBattleSnap.playerMaxHp,
          }
        : rawFiber;
    this.lastRecentLootCounter =
      typeof fiber?.recentLootCounter === 'number' ? fiber.recentLootCounter : null;
    if (fiber?.sharedProfileEquipment) {
      cacheAllyEquipment(fiber.sharedProfileEquipment.name, fiber.sharedProfileEquipment.equipment);
    }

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
      labyrinth.active
    ) {
      zone = 'labyrinth';
    }
    if (
      zone === 'idle' &&
      (hasVisibleBattlePanel || Boolean(fiber?.allies?.length || fiber?.enemies?.length))
    ) {
      zone = 'combat';
    }
    if (zone === 'labyrinth') {
      if (!labyrinth.active) labyrinth = Object.freeze({ ...labyrinth, active: true });
    } else if (
      zone !== 'idle' &&
      labyrinth.active &&
      !liveLabHit?.data.hasLiveBattleMonsters &&
      !liveLabHit?.data.hasLiveRoomProgress
    ) {
      labyrinth = Object.freeze({ ...labyrinth, active: false });
    }
    const isLabCombat = labyrinth.active && labyrinth.roomType === 'combat';
    const combatZoneId: CombatZoneId = isLabCombat
      ? 'labyrinth_chamber'
      : (classifyCombatZone(actionHrid) ??
          classifyCombatZone(actionName) ??
          'dragon_planet');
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
          : domProgress >= 0.995 && zone !== 'combat' && !isLabCombat && zone !== 'market'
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
    const domAvatar =
      !fiber?.avatarHrid || !fiber?.avatarOutfitHrid ? readDomHeaderAvatar(this.root) : null;
    const avatarHrid = fiber?.avatarHrid ?? domAvatar?.avatarHrid ?? null;
    const avatarOutfitHrid = fiber?.avatarOutfitHrid ?? domAvatar?.avatarOutfitHrid ?? null;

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
    const domVitals = new Map<string, { hasHp: boolean; hasMp: boolean }>();
    const domAllies =
      zone === 'combat' || isLabCombat
        ? readDomCombatActors(
            MWI_SELECTORS.battlePlayersArea,
            true,
            combatZoneId,
            equipment.weaponTier,
            this.root,
            this.stickyActorStyles,
            domSplats,
            domVitals,
          )
        : [];
    const domEnemies =
      zone === 'combat' || isLabCombat
        ? readDomCombatActors(
            MWI_SELECTORS.battleMonstersArea,
            false,
            combatZoneId,
            'novice',
            this.root,
            this.stickyActorStyles,
            domSplats,
            domVitals,
          )
        : [];
    const findMatchingDomIndex = (
      a: CombatActor,
      idx: number,
      domActors: CombatActor[],
      used: Set<number>,
    ): number => {
      const aName = a.name.trim().toLowerCase();
      if (aName && !/^hero\s+\d+$|^monster\s+\d+$/.test(aName)) {
        const byName = domActors.findIndex(
          (d, i) => !used.has(i) && d.name.trim().toLowerCase() === aName,
        );
        if (byName >= 0) return byName;
      }
      return idx < domActors.length && !used.has(idx) ? idx : -1;
    };
    const mergeDomCastAndSplats = (
      fiberActors: readonly CombatActor[] | undefined,
      domActors: CombatActor[],
    ): CombatActor[] => {
      if (!fiberActors?.length) return domActors;
      const matchedDomIndices = new Set<number>();
      const merged = fiberActors.map((a, idx) => {
        const dIdx = findMatchingDomIndex(a, idx, domActors, matchedDomIndices);
        if (dIdx < 0) return a;
        matchedDomIndices.add(dIdx);
        const d = domActors[dIdx];
        const ms = domSplats.get(d.id);
        if (ms) domSplats.set(a.id, ms);
        let next: CombatActor = a;
        const vitals = domVitals.get(d.id);
        if (vitals?.hasHp && d.maxHp > 0) {
          const hasLiveBattleCounters =
            typeof a.attackAttemptCounter === 'number' ||
            typeof a.damageSplatCounter === 'number' ||
            typeof a.criticalDamageSplatCounter === 'number';
          const labStale =
            isLabCombat && (!hasLiveBattleCounters || (a.hp === a.maxHp && d.hp < d.maxHp));
          const maxHpChanged = a.maxHp !== d.maxHp;
          const staticFallbackDiff =
            Boolean(a.fromStaticCombatUnit) &&
            (d.hp !== a.hp ||
              d.maxHp !== a.maxHp ||
              (vitals.hasMp && (d.mp !== a.mp || d.maxMp !== a.maxMp)));
          if (labStale || maxHpChanged || staticFallbackDiff) {
            next = {
              ...next,
              hp: d.hp,
              maxHp: d.maxHp,
              mp: vitals.hasMp ? d.mp : next.mp,
              maxMp: vitals.hasMp ? d.maxMp : next.maxMp,
              alive: d.hp > 0,
            };
          }
        }
        if ((!next.castingAbilityName || isAutoAttackLabel(next.castingAbilityName)) && d.castingAbilityName) {
          next = { ...next, castingAbilityName: d.castingAbilityName, castProgress: d.castProgress };
        }
        if (!next.avatarHrid && d.avatarHrid) next = { ...next, avatarHrid: d.avatarHrid };
        if (!next.avatarOutfitHrid && d.avatarOutfitHrid) {
          next = { ...next, avatarOutfitHrid: d.avatarOutfitHrid };
        }
        return next;
      });
      if (!isLabCombat && domActors.length > fiberActors.length) {
        for (let i = 0; i < domActors.length && merged.length < 5; i++) {
          if (!matchedDomIndices.has(i)) merged.push(domActors[i]);
        }
      }
      return merged;
    };
    const labBattleAllies = liveLabHit?.data.battleAllies ?? [];
    const primaryAllies =
      isLabCombat && labBattleAllies.length > 0
        ? labBattleAllies[0].fromStaticCombatUnit &&
          fiber?.allies?.length &&
          !fiber.allies[0].fromStaticCombatUnit
          ? fiber.allies
          : labBattleAllies
        : fiber?.allies?.length
          ? fiber.allies
          : labBattleAllies;
    const resolvedAllies = mergeDomCastAndSplats(primaryAllies, domAllies).map((ally) => {
      const nameKey = ally.name.trim().toLowerCase();
      if (!nameKey || /^hero\s+\d+$/.test(nameKey)) return ally;
      const prev = this.stickyActorAvatars.get(nameKey);
      const mergedAvatarHrid = ally.avatarHrid ?? prev?.avatarHrid;
      const mergedOutfitHrid = ally.avatarOutfitHrid ?? prev?.avatarOutfitHrid;
      if (mergedAvatarHrid || mergedOutfitHrid) {
        if (!prev && this.stickyActorAvatars.size >= 32) {
          const oldest = this.stickyActorAvatars.keys().next().value;
          if (oldest !== undefined) this.stickyActorAvatars.delete(oldest);
        }
        this.stickyActorAvatars.set(nameKey, {
          ...(mergedAvatarHrid ? { avatarHrid: mergedAvatarHrid } : {}),
          ...(mergedOutfitHrid ? { avatarOutfitHrid: mergedOutfitHrid } : {}),
        });
      }
      if (mergedAvatarHrid === ally.avatarHrid && mergedOutfitHrid === ally.avatarOutfitHrid) {
        return ally;
      }
      return {
        ...ally,
        ...(mergedAvatarHrid ? { avatarHrid: mergedAvatarHrid } : {}),
        ...(mergedOutfitHrid ? { avatarOutfitHrid: mergedOutfitHrid } : {}),
      };
    });
    const labBattleEnemies = liveLabHit?.data.battleMonsters ?? [];
    const resolvedEnemies = labBattleEnemies.length
      ? mergeDomCastAndSplats(labBattleEnemies, domEnemies)
      : mergeDomCastAndSplats(fiber?.enemies, domEnemies);
    this.pendingDomSplats = domSplats;
    const fallback =
      (zone === 'combat' || isLabCombat) && (!resolvedAllies.length || !resolvedEnemies.length)
        ? buildFallbackActors(
            combatZoneId,
            characterName,
            isLabCombat ? (labyrinth.monsterName ?? monsterName) : monsterName,
            fiber?.playerHp ?? domPlayerHp.current,
            fiber?.playerMaxHp ?? domPlayerHp.max,
            fiber?.bossHp ?? domBossHp.current,
            fiber?.bossMaxHp ?? domBossHp.max,
            equipment,
          )
        : null;
    const fullEquipment: EquipmentState = fiber?.equipment ?? INITIAL_EQUIPMENT_STATE;
    const rawFinalAllies: CombatActor[] = resolvedAllies.length
      ? resolvedAllies
      : (fallback?.allies ?? []);
    const selfAllyIdx = resolveSelfAllyIndex(rawFinalAllies, characterName);
    const finalAllies: CombatActor[] = rawFinalAllies.map((ally, idx) => {
      if (idx === selfAllyIdx) {
        return ally.equipment ? ally : { ...ally, equipment: fullEquipment };
      }
      const cachedEq = ally.equipment ?? getCachedAllyEquipment(ally.name);
      if (!cachedEq) return ally;
      const mainHrid = cachedEq.slots.main_hand?.itemHrid;
      const inferredStyle = mainHrid ? classifyCombatStyle(mainHrid) : null;
      return {
        ...ally,
        equipment: cachedEq,
        ...(ally.weaponEnhancement === undefined && cachedEq.weaponEnhancement > 0
          ? { weaponEnhancement: cachedEq.weaponEnhancement }
          : {}),
        ...(mainHrid ? { weaponTier: classifyWeaponTier(mainHrid) } : {}),
        ...(ally.combatStyle === 'slash' && inferredStyle && inferredStyle !== 'slash'
          ? { combatStyle: inferredStyle }
          : {}),
      };
    });
    const finalEnemies: CombatActor[] = resolvedEnemies.length
      ? resolvedEnemies
      : isLabCombat && labyrinth.monsterId
        ? [
            {
              id: `labyrinth_enemy_0_${labyrinth.monsterId}`,
              name:
                labyrinth.monsterName ??
                LABYRINTH_MONSTER_NAMES[labyrinth.monsterId] ??
                humanizeHridSegment(labyrinth.monsterId),
              isAlly: false,
              monsterId: labyrinth.monsterId,
              hp: Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
              maxHp: Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
              mp: 300,
              maxMp: 300,
              alive: true,
              combatStyle: getLabyrinthMonsterCombatStyle(labyrinth.monsterId),
              weaponTier: 'novice',
              castingAbilityName: null,
              castProgress: 0,
              castSeq: 0,
            },
          ]
        : (fallback?.enemies ?? []);

    const recentLoot = readLootDeltas(this.root);
    const recentXp = readXpDeltas(this.root);

    const targetSlug = extractTargetSlug(actionHrid);
    const targetItemHrid = resolveTargetItemHrid({
      primaryItemHash,
      actionHrid,
      actionDetailMap: fiber?.actionDetailMap ?? null,
    });
    const activeToolHrid = selectActiveSkillingTool(zone, fullEquipment, labyrinth);
    const firstLootItem = fiber?.recentLootItems?.[0] as Record<string, unknown> | undefined;
    const lootYield =
      firstLootItem && typeof firstLootItem === 'object' && typeof firstLootItem.count === 'number'
        ? `+${Math.max(1, Math.round(firstLootItem.count))}`
        : null;

    const primaryPersonalBuffs = readPersonalBuffsSnapshot(
      this.root,
      liveSkillingHit?.state ?? fiber?.personalBuffs,
      now,
    );
    const personalBuffs =
      primaryPersonalBuffs.source === 'fiber' || !fiber?.personalBuffs?.length
        ? primaryPersonalBuffs
        : readPersonalBuffsSnapshot(this.root, fiber.personalBuffs, now);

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
      avatarHrid,
      avatarOutfitHrid,
      recentLoot,
      recentXp,
      completionCount: this.state.completionCount,
      equipment: fullEquipment,
      combat: {
        mode: this.combatMode,
        combatZoneId,
        allies: finalAllies,
        enemies: finalEnemies,
        actionEvents: [],
        events: [],
        swingSeq: this.swingSeq,
        bossSwingSeq: this.bossSwingSeq,
        playerHp: finalAllies[0]?.hp ?? fiber?.playerHp ?? domPlayerHp.current ?? null,
        playerMaxHp: finalAllies[0]?.maxHp ?? fiber?.playerMaxHp ?? domPlayerHp.max ?? null,
        bossHp: fiber?.bossHp ?? domBossHp.current ?? (resolvedEnemies.find((e) => e.alive) ?? resolvedEnemies[0])?.hp ?? null,
        bossMaxHp: fiber?.bossMaxHp ?? domBossHp.max ?? (resolvedEnemies.find((e) => e.alive) ?? resolvedEnemies[0])?.maxHp ?? null,
        equipment,
        aoeTelegraph: null,
      },
      skilling: {
        actionHrid,
        targetSlug,
        targetItemHrid,
        activeToolHrid,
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
      labyrinth,
      personalBuffs,
      updatedAt: now,
      source: fiber || liveLabHit ? 'fiber' : domActionText || hasVisibleBattlePanel || domLab ? 'dom' : 'idle',
    };
  }
}
