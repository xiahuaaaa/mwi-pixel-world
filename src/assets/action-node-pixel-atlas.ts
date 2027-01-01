// Runtime Vector-to-Pixel Gathering Action Node Atlas (v0.23.0).
// Bakes official MWI `actions_sprite.<hash>.svg` symbols (trees, cows, foraging spots)
// into a 512x512 WebGL2 dynamic LRU atlas (64x64 cells, 64 slots, zero Mixels).

import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import {
  DEFAULT_ITEM_PALETTE,
  DynamicCellAtlasBase,
  readItemPixelIdb,
  writeItemPixelIdb,
  type ItemAtlasSlot,
} from './item-pixel-atlas.ts';
import {
  MONSTER_ATLAS_CAPACITY,
  MONSTER_ATLAS_COLS,
  MONSTER_ATLAS_ROWS,
  MONSTER_ATLAS_SIZE,
  MONSTER_CELL_SIZE,
  MONSTER_FOOT_ANCHOR_X,
  MONSTER_FOOT_ANCHOR_Y,
  bakeMonsterRgbaToHiBit,
  buildStandaloneMonsterSvg,
  discoverSpriteUrlByToken,
  extractMonsterSvgSymbols,
  fetchMonsterSvgSymbols,
  rasterizeMonsterSymbolToPixels,
  type MonsterPixelAtlasDiagnostics,
  type MonsterSvgSymbolDef,
} from './monster-pixel-atlas.ts';

export type GatheringZone = 'woodcutting' | 'milking' | 'foraging';
export type ActionNodeAtlasSlot = ItemAtlasSlot;
export type ActionNodePixelAtlasDiagnostics = MonsterPixelAtlasDiagnostics;

export const ACTION_NODE_CELL_SIZE = MONSTER_CELL_SIZE; // 64
export const ACTION_NODE_ATLAS_SIZE = MONSTER_ATLAS_SIZE; // 512
export const ACTION_NODE_ATLAS_COLS = MONSTER_ATLAS_COLS; // 8
export const ACTION_NODE_ATLAS_ROWS = MONSTER_ATLAS_ROWS; // 8
export const ACTION_NODE_ATLAS_CAPACITY = MONSTER_ATLAS_CAPACITY; // 64
export const ACTION_NODE_FOOT_ANCHOR_X = MONSTER_FOOT_ANCHOR_X; // 32
export const ACTION_NODE_FOOT_ANCHOR_Y = MONSTER_FOOT_ANCHOR_Y; // 61
export const WOODCUTTING_NODE_DRAW_SIZE = 60;
export const GATHERING_NODE_DRAW_SIZE = 52;
export const ACTION_NODE_IDB_PREFIX = 'action::';

export const LABYRINTH_MAX_TIER_GATHERING_NODES: Readonly<Record<GatheringZone, string>> = Object.freeze({
  woodcutting: 'ancient_arcane_tree',
  milking: 'eternal_holy_cow',
  foraging: 'asteroid_belt',
});

// Ordered most-specific first so compound names match before generic `tree`/`cow`
const GATHERING_NODE_CATALOG: Readonly<Record<GatheringZone, readonly (readonly [string, readonly string[]])[]>> = Object.freeze({
  woodcutting: [
    ['ancient_arcane_tree', ['ancient arcane tree', 'ancient tree', '远古奥秘树', '古代奥秘树', '远古神秘树']],
    ['arcane_tree', ['arcane tree', '奥秘树', '神秘树']],
    ['purpleheart_tree', ['purpleheart tree', 'purpleheart', '紫心树']],
    ['redwood_tree', ['redwood tree', 'redwood', '红杉树', '红杉']],
    ['ginkgo_tree', ['ginkgo tree', 'ginkgo', '银杏树', '银杏']],
    ['cedar_tree', ['cedar tree', 'cedar', '雪松树', '雪松']],
    ['birch_tree', ['birch tree', 'birch', '桦树', '白桦树']],
    ['tree', ['normal tree', 'tree', '普通树', '树']],
  ],
  milking: [
    ['eternal_holy_cow', ['eternal holy cow', 'eternal cow', '永恒圣牛', '永恒神圣牛']],
    ['holy_cow', ['holy cow', '圣牛', '神圣牛', '神圣奶牛']],
    ['unicow', ['unicow', 'rainbow cow', '独角牛', '彩虹牛']],
    ['crimson_cow', ['crimson cow', '绯红牛', '猩红牛', '红牛', '绯红奶牛']],
    ['burble_cow', ['burble cow', '深紫牛', '紫泡牛', '紫牛', '深紫奶牛']],
    ['azure_cow', ['azure cow', '蔚蓝牛', '天蓝牛', '蔚蓝奶牛']],
    ['verdant_cow', ['verdant cow', '翠绿牛', '青翠牛', '翠绿奶牛']],
    ['cow', ['normal cow', 'cow', '奶牛', '普通牛', '牛']],
  ],
  foraging: [
    ['asteroid_belt', ['asteroid belt', '小行星带']],
    ['olympus_mons', ['olympus mons', '奥林匹斯山']],
    ['silly_cow_valley', ['silly cow valley', '傻牛谷', '呆牛谷', '蠢牛谷']],
    ['burble_beach', ['burble beach', '深紫海滩', '紫泡海滩', '泡泡海滩']],
    ['misty_forest', ['misty forest', '迷雾森林']],
    ['shimmering_lake', ['shimmering lake', '微光湖', '闪光湖']],
    ['farmland', ['farmland', '农田']],
  ],
});

const KNOWN_SLUGS_BY_ZONE: Readonly<Record<GatheringZone, ReadonlySet<string>>> = Object.freeze({
  woodcutting: new Set(GATHERING_NODE_CATALOG.woodcutting.map(([s]) => s)),
  milking: new Set(GATHERING_NODE_CATALOG.milking.map(([s]) => s)),
  foraging: new Set(GATHERING_NODE_CATALOG.foraging.map(([s]) => s)),
});

export function isGatheringZone(zone: IslandZone | string | null | undefined): zone is GatheringZone {
  return zone === 'woodcutting' || zone === 'milking' || zone === 'foraging';
}

export function normalizeActionNodeSlug(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const tail = raw.trim().split('/').filter(Boolean).pop() ?? '';
  const norm = tail.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return norm || null;
}

export function getActionNodeDrawSize(zone: GatheringZone | string, slug?: string | null): number {
  if (zone === 'woodcutting' || (slug && KNOWN_SLUGS_BY_ZONE.woodcutting.has(slug))) {
    return WOODCUTTING_NODE_DRAW_SIZE;
  }
  return GATHERING_NODE_DRAW_SIZE;
}

export function buildActionNodeCacheKey(slug: string): string {
  return `${ACTION_NODE_IDB_PREFIX}${slug}`;
}

export function discoverActionsSpriteUrl(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
  perf: Pick<Performance, 'getEntriesByType'> | null = typeof performance !== 'undefined' ? performance : null,
): string | null {
  return discoverSpriteUrlByToken('actions_sprite', root, perf);
}

export const extractActionSvgSymbols = extractMonsterSvgSymbols;
export const buildStandaloneActionSvg = buildStandaloneMonsterSvg;
export const bakeActionNodeRgbaToHiBit = bakeMonsterRgbaToHiBit;

export function resolveGatheringNodeSlug(
  zone: IslandZone | string,
  state: Pick<MirrorState, 'actionHrid' | 'actionName' | 'labyrinth'> & {
    skilling?: Pick<MirrorState['skilling'], 'actionHrid'> | null;
  } | null | undefined,
): string | null {
  if (!isGatheringZone(zone)) return null;
  if (state?.labyrinth?.active === true) {
    return LABYRINTH_MAX_TIER_GATHERING_NODES[zone];
  }
  const hrid = state?.actionHrid ?? state?.skilling?.actionHrid ?? null;
  if (hrid && typeof hrid === 'string') {
    const trimmed = hrid.trim();
    const prefix = `/actions/${zone}/`;
    if (trimmed.toLowerCase().startsWith(prefix)) {
      const slug = normalizeActionNodeSlug(trimmed.slice(prefix.length));
      if (slug) return slug;
    } else if (!trimmed.includes('/')) {
      const slug = normalizeActionNodeSlug(trimmed);
      if (slug && KNOWN_SLUGS_BY_ZONE[zone].has(slug)) return slug;
    }
  }
  const name = typeof state?.actionName === 'string' ? state.actionName.trim().toLowerCase() : '';
  if (name) {
    for (const [slug, aliases] of GATHERING_NODE_CATALOG[zone]) {
      for (const alias of aliases) {
        if (name.includes(alias)) return slug;
      }
    }
  }
  return null;
}

export class ActionNodePixelAtlas extends DynamicCellAtlasBase {
  private spriteUrl: string | null = null;
  private symbols = new Map<string, MonsterSvgSymbolDef>();
  private spriteFetchPromise: Promise<void> | null = null;

  constructor() {
    super(ACTION_NODE_ATLAS_SIZE, ACTION_NODE_CELL_SIZE, ACTION_NODE_CELL_SIZE);
  }

  public getDiagnostics(): ActionNodePixelAtlasDiagnostics {
    return Object.freeze({
      spriteUrl: this.spriteUrl,
      symbolCount: this.symbols.size,
      cachedSlots: this.lru.size,
      capacity: this.lru.capacity,
      evictions: this.lru.getEvictionCount(),
      deletedTextureCount: this.deletedTextureCount,
      hasGpuTexture: this.gpuTexture !== null,
    });
  }

  public hasSymbol(slug: string): boolean {
    const norm = normalizeActionNodeSlug(slug);
    return norm ? this.symbols.has(norm) : false;
  }

  public ensureSpriteSheetLoaded(explicitUrl?: string | null): Promise<void> {
    if (this.symbols.size > 0) return Promise.resolve();
    if (this.spriteFetchPromise) return this.spriteFetchPromise;
    const url = explicitUrl ?? this.spriteUrl ?? discoverActionsSpriteUrl();
    if (!url) return Promise.resolve();
    this.spriteUrl = url;
    this.spriteFetchPromise = fetchMonsterSvgSymbols(url).then((parsed) => {
      if (parsed && parsed.size > 0) {
        this.symbols = parsed;
        this.failedKeys.clear();
      } else {
        this.spriteFetchPromise = null;
      }
    });
    return this.spriteFetchPromise;
  }

  public putActionNodePixels(slugOrHrid: string, rgba: Uint8ClampedArray): ActionNodeAtlasSlot | null {
    const slug = normalizeActionNodeSlug(slugOrHrid);
    if (!slug) return null;
    return this.putCell(buildActionNodeCacheKey(slug), rgba, DEFAULT_ITEM_PALETTE);
  }

  public requestOrGet(
    gl: WebGL2RenderingContext | null,
    slugOrHrid: string | null | undefined,
    zone?: GatheringZone,
  ): ActionNodeAtlasSlot | null {
    const slug = normalizeActionNodeSlug(slugOrHrid);
    if (!slug) return null;
    const key = buildActionNodeCacheKey(slug);
    const existing = this.lru.get(key);
    if (existing) {
      if (gl && (!this.gpuTexture || this.dirtyUploadKeys.size > 0)) {
        this.syncWebGLTexture(gl);
      }
      return existing;
    }
    if (!this.pendingKeys.has(key) && !this.failedKeys.has(key)) {
      this.pendingKeys.add(key);
      void this.hydrateOrBake(key, slug, getActionNodeDrawSize(zone ?? '', slug));
    }
    return null;
  }

  private async hydrateOrBake(key: string, slug: string, drawSize: number): Promise<void> {
    try {
      const cached = await readItemPixelIdb(key);
      if (cached?.rgba && cached.rgba.length === ACTION_NODE_CELL_SIZE * ACTION_NODE_CELL_SIZE * 4) {
        this.putCell(
          key,
          new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength),
          DEFAULT_ITEM_PALETTE,
        );
        return;
      }
      await this.ensureSpriteSheetLoaded();
      if (this.symbols.size === 0) return;
      const sym = this.symbols.get(slug);
      const rgba = sym ? await rasterizeMonsterSymbolToPixels(sym, drawSize) : null;
      if (!rgba) {
        this.failedKeys.add(key);
        return;
      }
      this.putCell(key, rgba, DEFAULT_ITEM_PALETTE);
      void writeItemPixelIdb({
        slug: key,
        rgba: new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength),
        cachedAt: Date.now(),
      });
    } finally {
      this.pendingKeys.delete(key);
    }
  }
}
