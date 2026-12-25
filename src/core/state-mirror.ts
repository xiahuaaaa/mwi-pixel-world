import { MWI_SELECTORS, queryFirst } from './selectors.ts';

export type IslandZone =
  | 'milking'
  | 'woodcutting'
  | 'crafting'
  | 'labyrinth'
  | 'combat'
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

export interface MirrorState {
  zone: IslandZone;
  actionName: string;
  actionHrid: string | null;
  progress: number;
  characterName: string;
  recentLoot: LootDelta[];
  recentXp: XpDelta[];
  updatedAt: number;
  source: 'dom' | 'fiber' | 'override' | 'idle';
}

export const INITIAL_MIRROR_STATE: Readonly<MirrorState> = Object.freeze({
  zone: 'idle',
  actionName: 'Idle',
  actionHrid: null,
  progress: 0,
  characterName: 'Adventurer',
  recentLoot: [],
  recentXp: [],
  updatedAt: 0,
  source: 'idle',
});

interface ZoneRule {
  zone: Exclude<IslandZone, 'idle'>;
  patterns: readonly RegExp[];
}

/**
 * Ordered classification rules for MWI action HRIDs and EN/CN display strings.
 * Specific zones (labyrinth, market) are evaluated before broader categories.
 */
const ZONE_RULES: readonly ZoneRule[] = [
  {
    zone: 'labyrinth',
    patterns: [
      /\/actions\/labyrinth\b/i,
      /\blabyrinth\b/i,
      /\bshroud\b/i,
      /\bmaze\b/i,
      /迷宫/,
    ],
  },
  {
    zone: 'market',
    patterns: [
      /\/actions\/market/i,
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
    zone: 'milking',
    patterns: [
      /\/actions\/milking\b/i,
      /\bmilking\b/i,
      /\bmilk(?:ing)?\b/i,
      /\b(?:verdant|azure|burble|crimson|rainbow|holy|radiant|starlight|cosmic)?[_ ]?cow\b/i,
      /挤奶/,
      /奶牛/,
      /牧场/,
    ],
  },
  {
    zone: 'woodcutting',
    patterns: [
      /\/actions\/(?:woodcutting|foraging)\b/i,
      /\bwoodcutting\b/i,
      /\bforaging\b/i,
      /\b(?:tree|log|lumber|birch|cedar|purpleheart|ginkgo|redwood|arcane_tree|arcane_log|starlight_tree|radiant_tree|celestial_tree)\b/i,
      /\b(?:asteroid|meteorite|star_fruit|olympus|mooberry|marshmallows|gummy_bear|arabica|cotton|flax|bamboo|cocoon|radiant_fiber|burble_tea)\b/i,
      /伐木/,
      /采摘/,
      /采集/,
      /砍树/,
      /星辰树/,
      /光辉树/,
      /星光树/,
      /奥术树/,
      /光辉纤维/,
      /星果/,
      /陨石/,
    ],
  },
  {
    zone: 'crafting',
    patterns: [
      /\/actions\/(?:cheesesmithing|crafting|tailoring|cooking|brewing|alchemy|enhancing)\b/i,
      /\b(?:cheesesmithing|crafting|tailoring|cooking|brewing|alchemy|enhancing)\b/i,
      /\b(?:coinify|decompose|transmute|smelt(?:ing)?|forg(?:e|ing)|smith(?:ing)?|sew(?:ing)?|brew(?:ing)?|cook(?:ing)?|enhanc(?:e|ing))\b/i,
      /奶酪锻造/,
      /锻造/,
      /制作/,
      /手工/,
      /裁缝/,
      /缝纫/,
      /烹饪/,
      /料理/,
      /冲泡/,
      /泡茶/,
      /酿造/,
      /炼金/,
      /强化/,
      /增幅/,
      /点金/,
      /分解/,
      /转化/,
    ],
  },
  {
    zone: 'combat',
    patterns: [
      /\/actions\/combat\b/i,
      /\bcombat\b/i,
      /\bdungeon\b/i,
      /\bboss\b/i,
      /\bdragon[_ ]?planet\b/i,
      /\bconstellation[_ ]?temple\b/i,
      /\b(?:chimerical_den|sinister_circus|enchanted_fortress|pirate_cove)\b/i,
      /\b(?:smelly_planet|swamp_planet|aqua_planet|jungle_planet|gobo_planet|planet_of_the_eyes|sorcerers_tower|bear_with_it|golem_cave|twilight_zone|infernal_abyss)\b/i,
      /\b(?:fighting|battle|slime|monster|arena|hunting)\b/i,
      /战斗/,
      /副本/,
      /狩猎/,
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
 * Pure classifier mapping any MWI action name or HRID (EN or CN)
 * into one of the 6 Pixel World island zones or 'idle'.
 */
export function classifyActionCategory(
  actionTextOrHrid: string | null | undefined,
): IslandZone {
  if (!actionTextOrHrid) return 'idle';
  const normalized = actionTextOrHrid.trim();
  if (!normalized || IDLE_PATTERN.test(normalized)) {
    return 'idle';
  }

  for (const rule of ZONE_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(normalized)) {
        return rule.zone;
      }
    }
  }

  return 'idle';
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

  const textMatch = (el.textContent ?? '').match(/(\d+(?:\.\d+)?)\s*%/);
  if (textMatch) {
    return clampProgress(Number.parseFloat(textMatch[1]) / 100);
  }

  return 0;
}

interface FiberSnapshot {
  actionHrid?: string;
  actionName?: string;
  progress?: number;
}

/**
 * Safely inspects React Fiber props on an element in strictly read-only mode.
 * Never mutates React internals or dispatches events.
 */
function readFiberSnapshot(el: Element | null): FiberSnapshot | null {
  if (!el) return null;
  try {
    const record = el as unknown as Record<string, unknown>;
    const fiberKey = Object.keys(record).find(
      (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactProps$'),
    );
    if (!fiberKey) return null;

    const node = record[fiberKey] as Record<string, unknown> | undefined;
    if (!node || typeof node !== 'object') return null;

    const props = (node.memoizedProps ?? node) as Record<string, unknown>;
    const snapshot: FiberSnapshot = {};

    if (typeof props.actionHrid === 'string') {
      snapshot.actionHrid = props.actionHrid;
    }
    if (typeof props.actionName === 'string') {
      snapshot.actionName = props.actionName;
    }
    if (typeof props.progress === 'number') {
      snapshot.progress = clampProgress(props.progress);
    }

    return Object.keys(snapshot).length > 0 ? snapshot : null;
  } catch {
    return null;
  }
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

export type MirrorListener = (state: MirrorState) => void;

export interface StateMirrorOptions {
  pollIntervalMs?: number;
  root?: ParentNode;
}

/**
 * Strictly read-only MWI state mirror.
 * Polls DOM / React Fiber on a throttled interval and automatically pauses
 * whenever the browser tab is hidden.
 */
export class MwiStateMirror {
  private readonly pollIntervalMs: number;
  private readonly root: ParentNode;
  private readonly listeners = new Set<MirrorListener>();
  private state: MirrorState = { ...INITIAL_MIRROR_STATE };
  private overrideState: Partial<MirrorState> | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private running = false;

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
    this.pollIntervalMs = Math.max(250, options?.pollIntervalMs ?? 1000);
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

  public setOverrideState(override: Partial<MirrorState> | null): void {
    this.overrideState = override;
    this.pollOnce();
  }

  public pollOnce(): MirrorState {
    const next = this.readSnapshot();
    const changed =
      next.zone !== this.state.zone ||
      next.actionName !== this.state.actionName ||
      next.actionHrid !== this.state.actionHrid ||
      Math.abs(next.progress - this.state.progress) > 0.005 ||
      next.characterName !== this.state.characterName ||
      next.recentLoot.length !== this.state.recentLoot.length ||
      next.recentXp.length !== this.state.recentXp.length;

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
      const actionHrid = this.overrideState.actionHrid ?? null;
      const zone =
        this.overrideState.zone ??
        classifyActionCategory(actionHrid ?? actionName);
      return {
        zone,
        actionName,
        actionHrid,
        progress: clampProgress(this.overrideState.progress ?? 0),
        characterName:
          this.overrideState.characterName ?? this.state.characterName,
        recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
        recentXp: this.overrideState.recentXp ?? this.state.recentXp,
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
    const characterNameEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.characterName,
      this.root,
    );
    const progressEl = queryFirst<HTMLElement>(
      MWI_SELECTORS.progressBar,
      this.root,
    );

    const fiber = readFiberSnapshot(headerActionEl ?? actionNameEl);
    const domActionHrid =
      actionNameEl?.getAttribute('data-action-hrid') ??
      headerActionEl?.getAttribute('data-action-hrid') ??
      null;
    const actionHrid = fiber?.actionHrid ?? domActionHrid;

    const rawActionText =
      fiber?.actionName ?? (actionNameEl?.textContent ?? '').trim();
    const actionName = rawActionText || 'Idle';
    const zone = classifyActionCategory(actionHrid ?? actionName);

    const progress =
      fiber?.progress ?? parseProgressFromElement(progressEl);
    const characterName =
      (characterNameEl?.textContent ?? '').trim() || 'Adventurer';

    const recentLoot = readLootDeltas(this.root);
    const recentXp = readXpDeltas(this.root);

    return {
      zone,
      actionName,
      actionHrid,
      progress,
      characterName,
      recentLoot,
      recentXp,
      updatedAt: now,
      source: fiber ? 'fiber' : rawActionText ? 'dom' : 'idle',
    };
  }
}
