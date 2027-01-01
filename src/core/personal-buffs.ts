import { getGameLang, type GameLang } from './i18n.ts';
import { MWI_SELECTORS, queryFirst } from './selectors.ts';

export interface PersonalBuffEntry {
  readonly typeHrid: string;
  readonly name: string;
  readonly shortName?: string;
  readonly flatBoost: number;
  readonly ratioBoost: number;
  readonly expireTime: number | null;
  readonly startTime: number | null;
  readonly duration: number | null;
}

export interface PersonalBuffCatalogItem {
  readonly shortNameZh: string;
  readonly shortNameEn: string;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly boostPct: number;
}

export const PERSONAL_BUFF_CATALOG: Readonly<Record<string, PersonalBuffCatalogItem>> = Object.freeze({
  '/personal_buff_types/action_speed': { shortNameZh: '行动速度', shortNameEn: 'Action Spd', nameZh: '行动速度', nameEn: 'Action Speed', boostPct: 15 },
  '/personal_buff_types/attack_speed': { shortNameZh: '攻击速度', shortNameEn: 'Atk Spd', nameZh: '攻击速度', nameEn: 'Attack Speed', boostPct: 15 },
  '/personal_buff_types/cast_speed': { shortNameZh: '施法速度', shortNameEn: 'Cast Spd', nameZh: '施法速度', nameEn: 'Cast Speed', boostPct: 15 },
  '/personal_buff_types/combat_drop': { shortNameZh: '战斗掉落', shortNameEn: 'Combat Drop', nameZh: '战斗掉落', nameEn: 'Combat Drop', boostPct: 15 },
  '/personal_buff_types/critical_rate': { shortNameZh: '暴击率', shortNameEn: 'Crit Rate', nameZh: '暴击率', nameEn: 'Critical Rate', boostPct: 10 },
  '/personal_buff_types/damage': { shortNameZh: '伤害', shortNameEn: 'Damage', nameZh: '伤害', nameEn: 'Damage', boostPct: 8 },
  '/personal_buff_types/efficiency': { shortNameZh: '效率', shortNameEn: 'Efficiency', nameZh: '效率', nameEn: 'Efficiency', boostPct: 14 },
  '/personal_buff_types/gathering': { shortNameZh: '采集数量', shortNameEn: 'Gathering', nameZh: '采集数量', nameEn: 'Gathering', boostPct: 18 },
  '/personal_buff_types/gourmet': { shortNameZh: '美食', shortNameEn: 'Gourmet', nameZh: '美食', nameEn: 'Gourmet', boostPct: 10 },
  '/personal_buff_types/processing': { shortNameZh: '加工', shortNameEn: 'Processing', nameZh: '加工', nameEn: 'Processing', boostPct: 16 },
  '/personal_buff_types/rare_find': { shortNameZh: '稀有发现', shortNameEn: 'Rare Find', nameZh: '稀有发现', nameEn: 'Rare Find', boostPct: 60 },
  '/personal_buff_types/wisdom': { shortNameZh: '经验', shortNameEn: 'Wisdom', nameZh: '经验', nameEn: 'Wisdom', boostPct: 20 },
});

export interface PersonalBuffSnapshot {
  readonly buffs: readonly PersonalBuffEntry[];
  readonly domCount: number;
  readonly source: 'fiber' | 'dom' | 'none';
}

export const EMPTY_PERSONAL_BUFF_SNAPSHOT: Readonly<PersonalBuffSnapshot> = Object.freeze({
  buffs: Object.freeze([]),
  domCount: 0,
  source: 'none',
});

const BUFF_LABELS: Readonly<Record<string, readonly [string, string]>> = Object.freeze({
  experience: ['经验', 'Experience'],
  wisdom: ['智慧经验', 'Wisdom'],
  labyrinth_experience: ['迷宫经验', 'Labyrinth XP'],
  efficiency: ['效率', 'Efficiency'],
  labyrinth_efficiency: ['迷宫效率', 'Labyrinth Efficiency'],
  production_efficiency: ['生产效率', 'Production Efficiency'],
  gathering: ['采集数量', 'Gathering'],
  gathering_quantity: ['采集数量', 'Gathering'],
  action_speed: ['行动速度', 'Action Speed'],
  skilling_speed: ['生活速度', 'Skilling Speed'],
  enhancing_success: ['强化成功', 'Enhancing Success'],
  enhancing_speed: ['强化速度', 'Enhancing Speed'],
  alchemy_success: ['炼金成功', 'Alchemy Success'],
  rare_find: ['稀有掉落', 'Rare Find'],
  essence_find: ['精华掉落', 'Essence Find'],
  combat_drop: ['战斗掉落', 'Combat Drop'],
  combat_drop_quantity: ['战斗掉落', 'Combat Drops'],
  drop_quantity: ['掉落数量', 'Drop Quantity'],
  combat_drop_rate: ['掉落率', 'Drop Rate'],
  drop_rate: ['掉落率', 'Drop Rate'],
  critical_rate: ['暴击率', 'Critical Rate'],
  cast_speed: ['施法速度', 'Cast Speed'],
  gourmet: ['双倍产出', 'Gourmet'],
  processing: ['加工转化', 'Processing'],
  artisan: ['节省材料', 'Artisan'],
  attack_speed: ['攻击速度', 'Attack Speed'],
  damage: ['伤害', 'Damage'],
  combat_damage: ['战斗伤害', 'Combat Damage'],
  armor: ['护甲', 'Armor'],
  defense: ['防御', 'Defense'],
  labyrinth_torch: ['迷宫火把', 'Labyrinth Torch'],
  labyrinth_shroud: ['迷宫帷幕', 'Labyrinth Shroud'],
  labyrinth_scroll: ['迷宫卷轴', 'Labyrinth Scroll'],
});

const PERSONAL_BUFF_KEYS = [
  'characterBuffs',
  'personalBuffs',
  'characterPersonalBuffs',
  'activePersonalBuffByHrid',
  'personalBuffByHrid',
  'activePersonalBuffs',
  'personalBuffList',
  'personalBuffsMap',
] as const;

const CJK_RE = /[\u4e00-\u9fff]/;

function humanizeTail(tail: string): string {
  return tail
    .split('_')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

function deriveShortName(name: string, catalogShortName?: string): string {
  if (catalogShortName && catalogShortName.trim()) return catalogShortName.trim();
  const slashIdx = name.indexOf('/');
  const head = (slashIdx > 0 ? name.slice(0, slashIdx) : name).trim();
  return head || name.trim();
}

export function formatPersonalBuffName(
  typeHrid: string,
  rawName?: string | null,
  lang: GameLang = getGameLang(),
): string {
  const cleanRaw = typeof rawName === 'string' ? rawName.trim() : '';
  const catalog = PERSONAL_BUFF_CATALOG[typeHrid];
  const tail = (typeHrid.split('/').filter(Boolean).pop() ?? typeHrid).trim().toLowerCase();
  const labelPair = BUFF_LABELS[tail];
  if (lang === 'zh') {
    if (cleanRaw && CJK_RE.test(cleanRaw)) return cleanRaw;
    if (catalog) return catalog.nameZh;
    if (labelPair) return labelPair[0];
    if (cleanRaw) return cleanRaw;
    return tail ? humanizeTail(tail) : '个人增益';
  }
  if (catalog) return catalog.nameEn;
  if (labelPair) return labelPair[1];
  if (cleanRaw && !CJK_RE.test(cleanRaw)) return cleanRaw;
  return tail ? humanizeTail(tail) : 'Personal Buff';
}

export function formatPersonalBuffShortName(
  entry: Pick<PersonalBuffEntry, 'typeHrid' | 'name' | 'shortName'>,
  lang: GameLang = getGameLang(),
): string {
  const catalog = PERSONAL_BUFF_CATALOG[entry.typeHrid];
  if (catalog) return lang === 'zh' ? catalog.shortNameZh : catalog.shortNameEn;
  const tail = (entry.typeHrid.split('/').filter(Boolean).pop() ?? entry.typeHrid).trim().toLowerCase();
  const labelPair = BUFF_LABELS[tail];
  if (labelPair) return lang === 'zh' ? labelPair[0] : labelPair[1];
  const fallback = deriveShortName(entry.name, entry.shortName);
  if (lang === 'en' && CJK_RE.test(fallback)) {
    return tail ? humanizeTail(tail) : 'Personal';
  }
  return fallback;
}

function formatPct(val: number): string {
  const pct = Math.round(val * 1000) / 10;
  return `${pct > 0 ? '+' : ''}${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`;
}

export function formatPersonalBuffBoost(e: Pick<PersonalBuffEntry, 'flatBoost' | 'ratioBoost'>): string {
  const parts: string[] = [];
  if (typeof e.ratioBoost === 'number' && Number.isFinite(e.ratioBoost) && e.ratioBoost !== 0) {
    parts.push(formatPct(e.ratioBoost));
  }
  if (typeof e.flatBoost === 'number' && Number.isFinite(e.flatBoost) && e.flatBoost !== 0) {
    if (Math.abs(e.flatBoost) < 1) {
      parts.push(formatPct(e.flatBoost));
    } else {
      const flat = Math.round(e.flatBoost * 100) / 100;
      parts.push(`${flat > 0 ? '+' : ''}${flat}`);
    }
  }
  return parts.join(' / ');
}

function parseEpochMs(v: unknown): number | null {
  if (v instanceof Date) return Number.isFinite(v.getTime()) ? v.getTime() : null;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return null;
    if (/^\d+(?:\.\d+)?$/.test(s)) return parseEpochMs(Number(s));
    const t = Date.parse(s);
    return Number.isFinite(t) ? t : null;
  }
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
    if (v > 1e14) return Math.round(v / 1e6);
    if (v > 1e11) return Math.round(v);
    if (v > 1e8) return Math.round(v * 1000);
  }
  return null;
}

function parseDurationMs(v: unknown): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return null;
  return v >= 1e10 ? Math.round(v / 1e6) : Math.round(v);
}

function strOf(...vals: unknown[]): string {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function lookupDictBoost(
  hrid: string,
  dict?: Record<string, unknown> | null,
): { flatBoost: number; ratioBoost: number } | null {
  if (!dict || typeof dict !== 'object') return null;
  const tail = (hrid.split('/').filter(Boolean).pop() ?? '').trim().toLowerCase();
  const check = (item: unknown): { flatBoost: number; ratioBoost: number } | null => {
    if (!item || typeof item !== 'object') return null;
    const rec = item as Record<string, unknown>;
    const inner = rec.buff && typeof rec.buff === 'object' ? (rec.buff as Record<string, unknown>) : rec;
    const itemHrid = strOf(inner.typeHrid, inner.buffTypeHrid, inner.hrid, rec.typeHrid, rec.hrid);
    if (!itemHrid) return null;
    const itemTail = (itemHrid.split('/').filter(Boolean).pop() ?? '').trim().toLowerCase();
    if (itemHrid !== hrid && (!tail || itemTail !== tail)) return null;
    const fb = typeof inner.flatBoost === 'number' && Number.isFinite(inner.flatBoost) ? inner.flatBoost : 0;
    const rb = typeof inner.ratioBoost === 'number' && Number.isFinite(inner.ratioBoost) ? inner.ratioBoost : 0;
    return fb !== 0 || rb !== 0 ? { flatBoost: fb, ratioBoost: rb } : null;
  };
  const values = dict instanceof Map ? Array.from(dict.values()) : Object.values(dict);
  for (const entry of values) {
    if (Array.isArray(entry)) {
      for (const item of entry) {
        const hit = check(item);
        if (hit) return hit;
      }
    } else if (entry && typeof entry === 'object') {
      const hit = check(entry);
      if (hit) return hit;
      for (const sub of Object.values(entry as Record<string, unknown>)) {
        const subHit = check(sub);
        if (subHit) return subHit;
      }
    }
  }
  return null;
}

function parseSingleBuff(
  raw: unknown,
  fallbackHrid: string | null,
  now: number,
  personalActionTypeBuffsDict?: Record<string, unknown> | null,
): PersonalBuffEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const n = r.buff && typeof r.buff === 'object' ? (r.buff as Record<string, unknown>) : null;
  const typeHrid = strOf(r.typeHrid, n?.typeHrid, r.buffTypeHrid, n?.buffTypeHrid, r.hrid, n?.hrid, fallbackHrid);
  const rawName = strOf(r.name, n?.name) || null;
  const rawShortName = strOf(r.shortName, n?.shortName) || undefined;
  const fRaw = r.flatBoost ?? n?.flatBoost ?? 0;
  const rRaw = r.ratioBoost ?? n?.ratioBoost ?? 0;
  let flatBoost = typeof fRaw === 'number' && Number.isFinite(fRaw) ? fRaw : 0;
  let ratioBoost = typeof rRaw === 'number' && Number.isFinite(rRaw) ? rRaw : 0;
  const startTime = parseEpochMs(r.startTime ?? n?.startTime ?? r.startedAt ?? n?.startedAt);
  let duration = parseDurationMs(r.duration ?? n?.duration);
  if (duration === null) {
    const sec = r.durationSec ?? n?.durationSec ?? r.durationSeconds ?? n?.durationSeconds;
    if (typeof sec === 'number' && Number.isFinite(sec) && sec > 0) duration = Math.round(sec * 1000);
  }
  let expireTime = parseEpochMs(
    r.expireTime ?? n?.expireTime ?? r.expirationTime ?? n?.expirationTime ?? r.endTime ?? n?.endTime ?? r.expiresAt ?? n?.expiresAt,
  );
  if (expireTime === null && startTime !== null && duration !== null) expireTime = startTime + duration;
  if (!typeHrid && !rawName && flatBoost === 0 && ratioBoost === 0 && expireTime === null) return null;
  if (expireTime !== null && expireTime <= now) return null;
  const hrid = typeHrid || (rawName ? `/buff_types/${rawName.toLowerCase().replace(/\s+/g, '_')}` : '/buff_types/personal_buff');
  const catalog = PERSONAL_BUFF_CATALOG[hrid];
  if (flatBoost === 0 && ratioBoost === 0) {
    if (catalog) {
      ratioBoost = catalog.boostPct / 100;
    } else {
      const dyn = lookupDictBoost(hrid, personalActionTypeBuffsDict);
      if (dyn) {
        flatBoost = dyn.flatBoost;
        ratioBoost = dyn.ratioBoost;
      }
    }
  }
  const lang = getGameLang();
  const name = formatPersonalBuffName(hrid, rawName, lang);
  const catalogShort = catalog ? (lang === 'zh' ? catalog.shortNameZh : catalog.shortNameEn) : undefined;
  const shortName = rawShortName || deriveShortName(name, catalogShort);
  return { typeHrid: hrid, name, shortName, flatBoost, ratioBoost, expireTime, startTime, duration };
}

function collectBuffs(
  container: unknown,
  now: number,
  out: PersonalBuffEntry[],
  seen: Set<string>,
  personalActionTypeBuffsDict?: Record<string, unknown> | null,
): void {
  if (!container) return;
  const push = (item: unknown, fb: string | null): void => {
    const p = parseSingleBuff(item, fb, now, personalActionTypeBuffsDict);
    if (!p) return;
    const key = `${p.typeHrid}|${p.expireTime ?? ''}|${p.ratioBoost}|${p.flatBoost}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(p);
  };
  if (Array.isArray(container)) {
    for (const item of container) push(item, null);
    return;
  }
  if (container instanceof Map) {
    for (const [k, v] of container.entries()) {
      const fb = typeof k === 'string' ? k : null;
      if (Array.isArray(v)) for (const s of v) push(s, fb);
      else push(v, fb);
    }
    return;
  }
  if (typeof container === 'object') {
    const rec = container as Record<string, unknown>;
    if (
      typeof rec.typeHrid === 'string' ||
      typeof rec.buffTypeHrid === 'string' ||
      typeof rec.hrid === 'string' ||
      (rec.buff && typeof rec.buff === 'object')
    ) {
      push(rec, null);
      return;
    }
    for (const [k, v] of Object.entries(rec)) {
      if (Array.isArray(v)) for (const s of v) push(s, k);
      else if (v && typeof v === 'object') push(v, k);
    }
  }
}

function sortByExpire(a: PersonalBuffEntry, b: PersonalBuffEntry): number {
  if (a.expireTime === null && b.expireTime === null) return a.name.localeCompare(b.name);
  if (a.expireTime === null) return 1;
  if (b.expireTime === null) return -1;
  return a.expireTime - b.expireTime;
}

function extractBuffsDict(candidate: unknown): Record<string, unknown> | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const root = candidate as Record<string, unknown>;
  if (root.personalActionTypeBuffsDict && typeof root.personalActionTypeBuffsDict === 'object') {
    return root.personalActionTypeBuffsDict as Record<string, unknown>;
  }
  if (root.state && typeof root.state === 'object') {
    const st = root.state as Record<string, unknown>;
    if (st.personalActionTypeBuffsDict && typeof st.personalActionTypeBuffsDict === 'object') {
      return st.personalActionTypeBuffsDict as Record<string, unknown>;
    }
  }
  return null;
}

export function extractPersonalBuffsFromObject(
  candidate: unknown,
  now = Date.now(),
  options?: { allowGenericBuffsKey?: boolean; personalActionTypeBuffsDict?: Record<string, unknown> | null },
): PersonalBuffEntry[] {
  if (!candidate || typeof candidate !== 'object') return [];
  const root = candidate as Record<string, unknown>;
  const scopes = root.state && typeof root.state === 'object' ? [root, root.state as Record<string, unknown>] : [root];
  const dict = options?.personalActionTypeBuffsDict ?? extractBuffsDict(root);
  const out: PersonalBuffEntry[] = [];
  const seen = new Set<string>();
  for (const sc of scopes) {
    for (const k of PERSONAL_BUFF_KEYS) if (sc[k] != null) collectBuffs(sc[k], now, out, seen, dict);
    if (options?.allowGenericBuffsKey) {
      for (const k of ['buffs', 'activeBuffs'] as const) if (sc[k] != null) collectBuffs(sc[k], now, out, seen, dict);
    }
  }
  return out.sort(sortByExpire);
}

export function readPersonalBuffsFromElement(
  el: Element | null,
  now = Date.now(),
  personalActionTypeBuffsDict?: Record<string, unknown> | null,
): PersonalBuffEntry[] {
  if (!el) return [];
  try {
    const rec = el as unknown as Record<string, unknown>;
    const fk = Object.keys(rec).find((k) => /^__react(?:Fiber|Container|Props)\$/.test(k));
    const start = fk ? (rec[fk] as Record<string, unknown> | undefined) : undefined;
    if (!start || typeof start !== 'object') return [];
    const direct = extractPersonalBuffsFromObject(start.memoizedProps ?? start, now, {
      allowGenericBuffsKey: true,
      personalActionTypeBuffsDict,
    });
    if (direct.length > 0) return direct;
    const inspect = (node: Record<string, unknown>, generic: boolean): PersonalBuffEntry[] => {
      const sn = node.stateNode as Record<string, unknown> | undefined;
      const nodeDict =
        personalActionTypeBuffsDict ??
        extractBuffsDict(sn?.gameCore) ??
        extractBuffsDict(sn?.state) ??
        extractBuffsDict(node.memoizedProps);
      if (node.memoizedProps && typeof node.memoizedProps === 'object') {
        const mp = extractPersonalBuffsFromObject(node.memoizedProps, now, {
          allowGenericBuffsKey: generic,
          personalActionTypeBuffsDict: nodeDict,
        });
        if (mp.length > 0) return mp;
      }
      if (sn && typeof sn === 'object') {
        const gc = extractPersonalBuffsFromObject(sn.gameCore, now, { personalActionTypeBuffsDict: nodeDict });
        if (gc.length > 0) return gc;
        const st = extractPersonalBuffsFromObject(sn.state, now, {
          allowGenericBuffsKey: generic,
          personalActionTypeBuffsDict: nodeDict,
        });
        if (st.length > 0) return st;
      }
      return [];
    };
    let cur: Record<string, unknown> | undefined = start;
    for (let i = 0; i < 20 && cur; i++) {
      const found = inspect(cur, i <= 3);
      if (found.length > 0) return found;
      cur = cur.return as Record<string, unknown> | undefined;
    }
    cur = start.child as Record<string, unknown> | undefined;
    for (let i = 0; i < 8 && cur; i++) {
      const found = inspect(cur, true);
      if (found.length > 0) return found;
      cur = cur.child as Record<string, unknown> | undefined;
    }
  } catch {
    // Ignore Fiber inspection errors
  }
  return [];
}

export function readPersonalBuffsDomCount(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
): number {
  if (!root || typeof root.querySelector !== 'function') return 0;
  const personalEl = queryFirst<HTMLElement>(MWI_SELECTORS.personalBuffs, root);
  if (!personalEl) return 0;
  const countEl = queryFirst<HTMLElement>(MWI_SELECTORS.personalBuffsCount, personalEl);
  const text = (countEl?.textContent ?? personalEl.textContent ?? '').trim();
  const m = text.match(/(\d+)/);
  if (m) {
    const n = Number.parseInt(m[1], 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }
  return 1;
}

export function readPersonalBuffsSnapshot(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
  gameCoreOrList?: unknown,
  now = Date.now(),
): PersonalBuffSnapshot {
  const personalEl =
    root && typeof root.querySelector === 'function'
      ? queryFirst<HTMLElement>(MWI_SELECTORS.personalBuffs, root)
      : null;
  const domCount = readPersonalBuffsDomCount(root);
  const dict = extractBuffsDict(gameCoreOrList);
  const fromEl = readPersonalBuffsFromElement(personalEl, now, dict);
  if (fromEl.length > 0) return { buffs: fromEl, domCount: Math.max(domCount, fromEl.length), source: 'fiber' };
  if (gameCoreOrList) {
    const fromState = Array.isArray(gameCoreOrList)
      ? extractPersonalBuffsFromObject({ characterBuffs: gameCoreOrList }, now, { personalActionTypeBuffsDict: dict })
      : extractPersonalBuffsFromObject(gameCoreOrList, now, { personalActionTypeBuffsDict: dict });
    if (fromState.length > 0) return { buffs: fromState, domCount: Math.max(domCount, fromState.length), source: 'fiber' };
  }
  return domCount > 0 ? { buffs: [], domCount, source: 'dom' } : EMPTY_PERSONAL_BUFF_SNAPSHOT;
}

export function formatPersonalBuffCountdown(remainingMs: number): string {
  const sec = Math.max(0, Math.floor(remainingMs / 1000));
  if (sec >= 3600) return `${Math.floor(sec / 3600)}h${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}m`;
  if (sec >= 60) return `${Math.floor(sec / 60)}m${String(sec % 60).padStart(2, '0')}s`;
  return `${sec}s`;
}

export function formatPersonalBuffDetailedCountdown(remainingMs: number): string {
  const sec = Math.max(0, Math.floor(remainingMs / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export function getActivePersonalBuffs(
  snapshot: PersonalBuffSnapshot | null | undefined,
  now = Date.now(),
): PersonalBuffEntry[] {
  if (!snapshot?.buffs.length) return [];
  return snapshot.buffs.filter((b) => b.expireTime === null || b.expireTime > now).sort(sortByExpire);
}

export function formatPersonalBuffPillLabel(
  snapshot: PersonalBuffSnapshot | null | undefined,
  now = Date.now(),
  lang: GameLang = getGameLang(),
): string | null {
  if (!snapshot) return null;
  const active = getActivePersonalBuffs(snapshot, now);
  if (active.length > 0) {
    const primary = active.find((b) => b.expireTime !== null) ?? active[0];
    const shortLabel = formatPersonalBuffShortName(primary, lang);
    const boost = formatPersonalBuffBoost(primary);
    const head = boost ? `${shortLabel}${boost}` : shortLabel;
    const extra = active.length > 1 ? ` (+${active.length - 1})` : '';
    if (primary.expireTime !== null) {
      return `⏫ ${head} ${formatPersonalBuffCountdown(primary.expireTime - now)}${extra}`;
    }
    return `⏫ ${head}${extra}`;
  }
  if (snapshot.source === 'dom' && snapshot.domCount > 0) {
    return lang === 'zh' ? `⏫ 个人×${snapshot.domCount}` : `⏫ Personal ×${snapshot.domCount}`;
  }
  return null;
}
