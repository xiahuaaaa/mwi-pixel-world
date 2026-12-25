import { MWI_SELECTORS, queryFirst } from './selectors.ts';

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
export type CombatMode = 'live' | 'demo';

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
    patterns: [/\bcombat\b/i, /\bfighting\b/i, /\bbattle\b/i, /\bdungeon\b/i, /战斗/, /副本/, /狩猎/],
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
      /\bdragon[_ ]?planet\b/i,
      /\bconstellation[_ ]?temple\b/i,
      /\b(?:chimerical_den|sinister_circus|enchanted_fortress|pirate_cove)\b/i,
      /\b(?:smelly_planet|swamp_planet|aqua_planet|jungle_planet|gobo_planet|planet_of_the_eyes|sorcerers_tower|bear_with_it|golem_cave|twilight_zone|infernal_abyss)\b/i,
      /\b(?:slime|monster|arena|hunting)\b/i,
      /龙星/,
      /龙之星/,
      /巨龙星球/,
      /星象神殿/,
      /星座神殿/,
      /星辰神殿/,
      /奇美拉/,
      /马戏团/,
      /附魔堡垒/,
      /海盗湾/,
      /炼狱深渊/,
      /哥布林星球/,
      /眼球星球/,
      /法师塔/,
    ],
  },
];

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

  for (const pass of [HRID_RULES, SKILL_VERB_RULES, NOUN_FALLBACK_RULES]) {
    for (const rule of pass) {
      for (const pattern of rule.patterns) {
        if (pattern.test(normalized)) {
          return rule.zone;
        }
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
  const widthStyle = fill.style.width;
  if (widthStyle && widthStyle.endsWith('%')) {
    const pct = Number.parseFloat(widthStyle);
    if (Number.isFinite(pct)) return clampProgress(pct / 100);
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

export interface FiberSnapshot {
  actionHrid?: string;
  actionName?: string;
  progress?: number;
  currentCount?: number | null;
  maxCount?: number | null;
  primaryItemHash?: string | null;
  monsterName?: string | null;
  characterName?: string;
  playerHp?: number | null;
  playerMaxHp?: number | null;
  bossHp?: number | null;
  bossMaxHp?: number | null;
  weaponHrid?: string | null;
  armorHrid?: string | null;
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

  // 1. characterActions[0]
  const actions = stateObj.characterActions;
  if (Array.isArray(actions) && actions.length > 0) {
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
      if (typeof first.progress === 'number' && Number.isFinite(first.progress)) {
        snapshot.progress = clampProgress(first.progress);
      }
    }
  }

  // 2. Active monster from monsters[] or combatUnit
  const monsters =
    (Array.isArray(stateObj.monsters) ? stateObj.monsters : null) ??
    (Array.isArray(stateObj.combatMonsters) ? stateObj.combatMonsters : null);
  if (monsters && monsters.length > 0) {
    const alive =
      monsters.find((m) => {
        if (!m || typeof m !== 'object') return false;
        const rec = m as Record<string, unknown>;
        const details = rec.combatDetails as Record<string, unknown> | undefined;
        const hp = details?.currentHitpoints ?? rec.currentHitpoints;
        return typeof hp !== 'number' || hp > 0;
      }) ?? monsters[0];

    if (alive && typeof alive === 'object') {
      const mRec = alive as Record<string, unknown>;
      const details = mRec.combatDetails as Record<string, unknown> | undefined;
      const rawName =
        (typeof details?.name === 'string' && details.name.trim()) ||
        (typeof mRec.name === 'string' && mRec.name.trim()) ||
        (typeof mRec.hrid === 'string' ? humanizeHridSegment(mRec.hrid) : '');
      if (rawName) {
        snapshot.monsterName = rawName;
      }
      const bHp = details?.currentHitpoints ?? mRec.currentHitpoints;
      const bMaxHp = details?.maxHitpoints ?? mRec.maxHitpoints;
      if (typeof bHp === 'number' && Number.isFinite(bHp)) {
        snapshot.bossHp = Math.max(0, bHp);
      }
      if (typeof bMaxHp === 'number' && Number.isFinite(bMaxHp) && bMaxHp > 0) {
        snapshot.bossMaxHp = bMaxHp;
      }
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

  // 2b. Player HP (from players[0] / combatPlayer / combatUnit)
  const players = Array.isArray(stateObj.players) ? stateObj.players : null;
  const playerRec =
    (players && players.length > 0 ? (players[0] as Record<string, unknown>) : null) ??
    (stateObj.combatPlayer && typeof stateObj.combatPlayer === 'object'
      ? (stateObj.combatPlayer as Record<string, unknown>)
      : null);
  if (playerRec) {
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
    const completed = detectActionCompletion(this.state, rawNext);
    const completionCount = completed
      ? this.state.completionCount + 1
      : rawNext.zone !== this.state.zone
        ? 0
        : this.state.completionCount;

    const prevCombat = this.state.combat;
    const rawCombat = rawNext.combat;

    // Derive real combat damage events from observed HP drops when in live combat
    const derivedEvents: CombatEvent[] = [];
    if (
      rawNext.zone === 'combat' &&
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

    const combat: CombatTelemetry = Object.freeze({
      mode: rawCombat.mode,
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
    });

    const changed =
      completed ||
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
      next.combat.swingSeq !== this.state.combat.swingSeq ||
      next.combat.bossSwingSeq !== this.state.combat.bossSwingSeq ||
      next.combat.bossHp !== this.state.combat.bossHp ||
      next.combat.playerHp !== this.state.combat.playerHp ||
      next.combat.equipment.weaponTier !== this.state.combat.equipment.weaponTier ||
      next.combat.equipment.armorTier !== this.state.combat.equipment.armorTier ||
      next.combat.aoeTelegraph?.active !== this.state.combat.aoeTelegraph?.active ||
      (next.combat.aoeTelegraph?.progress ?? -1) !== (this.state.combat.aoeTelegraph?.progress ?? -1) ||
      next.combat.events.length > 0;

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

    // Priority 1: React Fiber / gameCore.state
    const fiber =
      readFiberSnapshot(headerActionEl ?? actionNameEl) ??
      readFiberSnapshot(reactRootEl);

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

    const zone = classifyActionCategory(actionHrid ?? actionName);
    const progress =
      fiber?.progress ?? parseProgressFromElement(progressEl);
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

    const recentLoot = readLootDeltas(this.root);
    const recentXp = readXpDeltas(this.root);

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
        events: [],
        swingSeq: this.swingSeq,
        bossSwingSeq: this.bossSwingSeq,
        playerHp: fiber?.playerHp ?? domPlayerHp.current,
        playerMaxHp: fiber?.playerMaxHp ?? domPlayerHp.max,
        bossHp: fiber?.bossHp ?? domBossHp.current,
        bossMaxHp: fiber?.bossMaxHp ?? domBossHp.max,
        equipment: {
          weaponTier: classifyWeaponTier(weaponHrid),
          armorTier: classifyArmorTier(armorHrid),
          weaponHrid,
          armorHrid,
        },
        aoeTelegraph: null,
      },
      updatedAt: now,
      source: fiber ? 'fiber' : domActionText ? 'dom' : 'idle',
    };
  }
}
