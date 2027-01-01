// Runtime Vector-to-Pixel Hi-Bit Monster Atlas (v0.17.0).
// Bakes official MWI `combat_monsters_sprite.<hash>.svg` symbols into a single
// 512x512 WebGL2 dynamic LRU atlas (8x8 = 64 slots of 64x64 cells, zero Mixels).

import type { GpuTextureDeletable } from './atlas-cache.ts';
import {
  DEFAULT_ITEM_PALETTE,
  DynamicCellAtlasBase,
  createWorkCanvas,
  getSvgUseHref,
  readItemPixelIdb,
  writeItemPixelIdb,
  type ItemAtlasSlot,
  type SvgSymbolDef,
} from './item-pixel-atlas.ts';

export const MONSTER_CELL_SIZE = 64;
export const MONSTER_ATLAS_SIZE = 512;
export const MONSTER_ATLAS_COLS = Math.floor(MONSTER_ATLAS_SIZE / MONSTER_CELL_SIZE); // 8
export const MONSTER_ATLAS_ROWS = Math.floor(MONSTER_ATLAS_SIZE / MONSTER_CELL_SIZE); // 8
export const MONSTER_ATLAS_CAPACITY = MONSTER_ATLAS_COLS * MONSTER_ATLAS_ROWS; // 64
export const MONSTER_FOOT_ANCHOR_X = 32;
export const MONSTER_FOOT_ANCHOR_Y = 61;

export const MONSTER_NORMAL_DRAW_SIZE = 44;
export const MONSTER_BOSS_DRAW_SIZE = 60;
export const MONSTER_ALPHA_CUTOFF = 105;
export const MONSTER_QUANT_STEP = 16;

export type MonsterTier = 'boss' | 'normal';
export type MonsterAtlasSlot = ItemAtlasSlot;

export interface MonsterSvgSymbolDef extends SvgSymbolDef {
  readonly fill: string | null;
}

export interface MonsterPixelAtlasDiagnostics {
  readonly spriteUrl: string | null;
  readonly symbolCount: number;
  readonly cachedSlots: number;
  readonly capacity: number;
  readonly evictions: number;
  readonly deletedTextureCount: number;
  readonly hasGpuTexture: boolean;
}

/**
 * Dragon Planet dragons & Dungeon / Zone bosses baked at 60x60 inside the 64x64 cell
 * (imposing boss silhouette at exact 1:1 logical pixels — zero Mixels).
 */
export const BOSS_MONSTER_SLUGS: ReadonlySet<string> = new Set<string>([
  // Dragon Planet & Dragons
  'evergreen_dragon',
  'frostfire_dragon',
  'sky_dragon',
  'elder_dragon',
  'red_dragon',
  'blue_dragon',
  'green_dragon',
  'black_dragon',
  'ancient_dragon',
  // Dungeon & Zone Bosses
  'the_kraken',
  'demonic_overlord',
  'luna_empress',
  'crystal_colossus',
  'dusk_revenant',
  'chronofrost_sorcerer',
  'gobo_chieftain',
  'pirate_captain',
  'ocular_overlord',
  'ursa_major',
  'leviathan',
  'ancient_treant',
  'swamp_giant',
  'archmage',
  'marine_huntress',
  'sinister_ringmaster',
  'chimerical_beast',
  'vampire_lord',
  'balrog',
  'infernal_warlock',
  'ringmaster',
  'enchanted_queen',
  'celestial_sovereign',
  'solar_archon',
  'abyssal_knight',
  'the_watcher',
  'manticore',
  'griffin',
]);

/**
 * Normalizes a monster HRID (`/monsters/evergreen_dragon`) or display slug
 * into the canonical MWI SVG `<symbol id>` form without remapping legacy aliases.
 */
export function normalizeMonsterSlug(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const stripped = raw.trim().replace(/^\/monsters\//i, '').trim();
  const tail = stripped.includes('/') ? stripped.split('/').filter(Boolean).pop() ?? stripped : stripped;
  const normalized = tail
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return normalized || null;
}

export function isBossMonsterSlug(slug: string | null | undefined): boolean {
  const norm = normalizeMonsterSlug(slug);
  if (!norm) return false;
  return BOSS_MONSTER_SLUGS.has(norm) || norm.endsWith('_dragon');
}

export function getMonsterTier(slug: string | null | undefined): MonsterTier {
  return isBossMonsterSlug(slug) ? 'boss' : 'normal';
}

export function getMonsterDrawSize(slug: string | null | undefined): number {
  return isBossMonsterSlug(slug) ? MONSTER_BOSS_DRAW_SIZE : MONSTER_NORMAL_DRAW_SIZE;
}

export function buildMonsterCacheKey(slug: string, tier: MonsterTier = getMonsterTier(slug)): string {
  return `monster_v1:${slug}:${tier}`;
}

/**
 * Dynamically discovers the hash-agnostic same-origin `combat_monsters_sprite.<hash>.svg` URL.
 * Checks DOM `svg use` elements first, then falls back to `performance.getEntriesByType('resource')`.
 */
export function discoverMonstersSpriteUrl(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
  perf: Pick<Performance, 'getEntriesByType'> | null = typeof performance !== 'undefined' ? performance : null,
): string | null {
  if (root && typeof root.querySelectorAll === 'function') {
    for (const el of root.querySelectorAll('svg use')) {
      const href = getSvgUseHref(el);
      if (!href || !href.includes('combat_monsters_sprite')) continue;
      const base = href.split('#')[0]?.trim();
      if (base) return base;
    }
  }
  if (perf && typeof perf.getEntriesByType === 'function') {
    try {
      const entries = perf.getEntriesByType('resource');
      for (const entry of entries) {
        const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
        if (!name || !name.includes('combat_monsters_sprite') || !name.includes('.svg')) continue;
        const base = name.split('#')[0]?.trim();
        if (base) return base;
      }
    } catch {
      // Ignore restricted performance timeline environments
    }
  }
  return null;
}

/**
 * Extracts all `<symbol>` definitions from `combat_monsters_sprite.<hash>.svg`.
 * - Preserves each symbol's `fill` attribute (e.g. `fill="none"` on `frost_sniper`) so paths without
 *   explicit fill never turn solid black.
 * - Keeps each symbol's `innerHTML` strictly isolated so per-symbol `<defs>` IDs (`#bia`, `#bcb`) never collide.
 */
export function extractMonsterSvgSymbols(svgText: string): Map<string, MonsterSvgSymbolDef> {
  const map = new Map<string, MonsterSvgSymbolDef>();
  if (!svgText || typeof svgText !== 'string') return map;
  const re = /<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(svgText)) !== null) {
    const attrs = match[1] ?? '';
    const innerHTML = match[2] ?? '';
    const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
    if (!idMatch?.[1]) continue;
    const id = idMatch[1].trim();
    if (!id) continue;
    const vbMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
    const viewBox = vbMatch?.[1]?.trim() || '0 0 100 100';
    const fillMatch = attrs.match(/\bfill\s*=\s*["']([^"']+)["']/i);
    const fill = fillMatch?.[1]?.trim() || null;
    map.set(id, { id, viewBox, innerHTML, fill });
  }
  return map;
}

/**
 * Wraps an isolated monster `<symbol>` into a standalone `<svg>` document:
 * - Always includes `xmlns:xlink="http://www.w3.org/1999/xlink"` (required by dragons' `<use xlink:href="#bcb"/>`).
 * - Preserves `fill` attribute (e.g. `fill="none"`) when present on `<symbol>`.
 */
export function buildStandaloneMonsterSvg(
  symbol: MonsterSvgSymbolDef,
  width: number,
  height: number,
): string {
  const fillAttr = symbol.fill ? ` fill="${symbol.fill.replace(/"/g, '&quot;')}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${symbol.viewBox}" width="${width}" height="${height}"${fillAttr}>${symbol.innerHTML}</svg>`;
}

export async function fetchMonsterSvgSymbols(url: string): Promise<Map<string, MonsterSvgSymbolDef> | null> {
  if (!url || typeof fetch !== 'function') return null;
  try {
    const resp = await fetch(url, { credentials: 'same-origin' });
    return resp.ok ? extractMonsterSvgSymbols(await resp.text()) : null;
  } catch {
    return null;
  }
}

export async function loadMonsterSvgImage(
  symbol: MonsterSvgSymbolDef,
  width: number,
  height: number,
): Promise<CanvasImageSource | null> {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null;
  }
  const svgDoc = buildStandaloneMonsterSvg(symbol, width, height);
  const blob = new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  try {
    if (typeof Image !== 'undefined') {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = blobUrl;
      });
    }
    if (typeof createImageBitmap === 'function') {
      return await createImageBitmap(blob);
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/**
 * Hi-Bit Baking Pipeline for 64x64 monster RGBA buffers:
 * 1. Alpha cutoff (`a < 105 ? 0 : 255`) to eliminate muddy anti-aliased fringe.
 * 2. Gentle color quantization (`step = 16`) preserving authentic MWI hues & highlights.
 * 3. 1px Sel-Out dark tinted outline from 4-connected opaque neighbor average
 *    (`r * 0.28`, `g * 0.24`, `b * 0.36`, min `[12, 10, 22]`).
 * 4. Trimmed Grounded Pivot: shifts opaque pixels so `maxY === MONSTER_FOOT_ANCHOR_Y` (61)
 *    and horizontal center aligns with `MONSTER_FOOT_ANCHOR_X` (32).
 */
export function bakeMonsterRgbaToHiBit(
  src: Uint8ClampedArray | Uint8Array,
  width = MONSTER_CELL_SIZE,
  height = MONSTER_CELL_SIZE,
  footAnchorX = MONSTER_FOOT_ANCHOR_X,
  footAnchorY = MONSTER_FOOT_ANCHOR_Y,
): Uint8ClampedArray {
  const totalPx = width * height;
  const stage = new Uint8ClampedArray(totalPx * 4);
  const opaque = new Uint8Array(totalPx);

  // Step 1 & 2: Hard alpha cutoff + gentle color quantization (step = 16)
  for (let p = 0; p < totalPx; p++) {
    const i = p * 4;
    const a = src[i + 3] ?? 0;
    if (a < MONSTER_ALPHA_CUTOFF) continue;
    opaque[p] = 1;
    stage[i] = Math.max(0, Math.min(255, Math.round(src[i] / MONSTER_QUANT_STEP) * MONSTER_QUANT_STEP));
    stage[i + 1] = Math.max(0, Math.min(255, Math.round(src[i + 1] / MONSTER_QUANT_STEP) * MONSTER_QUANT_STEP));
    stage[i + 2] = Math.max(0, Math.min(255, Math.round(src[i + 2] / MONSTER_QUANT_STEP) * MONSTER_QUANT_STEP));
    stage[i + 3] = 255;
  }

  // Step 3: 1px Sel-Out dark tinted outline (4-connected neighbor average)
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (opaque[p] === 1) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        continue;
      }

      let nCount = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;

      if (x > 0 && opaque[p - 1] === 1) {
        const ni = (p - 1) * 4;
        sumR += stage[ni];
        sumG += stage[ni + 1];
        sumB += stage[ni + 2];
        nCount += 1;
      }
      if (x + 1 < width && opaque[p + 1] === 1) {
        const ni = (p + 1) * 4;
        sumR += stage[ni];
        sumG += stage[ni + 1];
        sumB += stage[ni + 2];
        nCount += 1;
      }
      if (y > 0 && opaque[p - width] === 1) {
        const ni = (p - width) * 4;
        sumR += stage[ni];
        sumG += stage[ni + 1];
        sumB += stage[ni + 2];
        nCount += 1;
      }
      if (y + 1 < height && opaque[p + width] === 1) {
        const ni = (p + width) * 4;
        sumR += stage[ni];
        sumG += stage[ni + 1];
        sumB += stage[ni + 2];
        nCount += 1;
      }

      if (nCount > 0) {
        const i = p * 4;
        stage[i] = Math.max(12, Math.min(255, Math.round((sumR / nCount) * 0.28)));
        stage[i + 1] = Math.max(10, Math.min(255, Math.round((sumG / nCount) * 0.24)));
        stage[i + 2] = Math.max(22, Math.min(255, Math.round((sumB / nCount) * 0.36)));
        stage[i + 3] = 255;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxY < 0 || maxX < 0) {
    return stage;
  }

  // Step 4: Trimmed Grounded Pivot (bottom -> footAnchorY=61, centerX -> footAnchorX=32)
  const targetY = Math.max(0, Math.min(height - 1, footAnchorY));
  let dy = targetY - maxY;
  if (minY + dy < 0) dy = -minY;
  if (maxY + dy >= height) dy = height - 1 - maxY;

  const centerX = (minX + maxX) / 2;
  let dx = Math.round(footAnchorX - centerX);
  if (minX + dx < 0) dx = -minX;
  if (maxX + dx >= width) dx = width - 1 - maxX;

  if (dx === 0 && dy === 0) {
    return stage;
  }

  const out = new Uint8ClampedArray(totalPx * 4);
  for (let y = minY; y <= maxY; y++) {
    const ny = y + dy;
    if (ny < 0 || ny >= height) continue;
    for (let x = minX; x <= maxX; x++) {
      const nx = x + dx;
      if (nx < 0 || nx >= width) continue;
      const srcIdx = (y * width + x) * 4;
      if (stage[srcIdx + 3] === 0) continue;
      const dstIdx = (ny * width + nx) * 4;
      out[dstIdx] = stage[srcIdx];
      out[dstIdx + 1] = stage[srcIdx + 1];
      out[dstIdx + 2] = stage[srcIdx + 2];
      out[dstIdx + 3] = stage[srcIdx + 3];
    }
  }
  return out;
}

export async function rasterizeMonsterSymbolToPixels(
  symbol: MonsterSvgSymbolDef,
  drawSize: number = MONSTER_NORMAL_DRAW_SIZE,
): Promise<Uint8ClampedArray | null> {
  const clampedSize = Math.max(16, Math.min(MONSTER_CELL_SIZE - 4, Math.round(drawSize)));
  const img = await loadMonsterSvgImage(symbol, clampedSize, clampedSize);
  if (!img) return null;
  try {
    const canvas = createWorkCanvas(MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d') as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (!ctx) return null;
    ctx.clearRect(0, 0, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) {
      ctx.imageSmoothingQuality = 'high';
    }
    const ox = Math.floor((MONSTER_CELL_SIZE - clampedSize) / 2);
    const oy = Math.floor((MONSTER_CELL_SIZE - clampedSize) / 2);
    ctx.drawImage(img, ox, oy, clampedSize, clampedSize);
    const imgData = ctx.getImageData(0, 0, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
    return bakeMonsterRgbaToHiBit(imgData.data, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
  } catch {
    return null;
  }
}

export class MonsterPixelAtlas extends DynamicCellAtlasBase {
  private spriteUrl: string | null = null;
  private symbols = new Map<string, MonsterSvgSymbolDef>();
  private spriteFetchPromise: Promise<void> | null = null;

  constructor() {
    super(MONSTER_ATLAS_SIZE, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
  }

  public getDiagnostics(): MonsterPixelAtlasDiagnostics {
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
    const norm = normalizeMonsterSlug(slug);
    return norm ? this.symbols.has(norm) : false;
  }

  public ensureSpriteSheetLoaded(explicitUrl?: string | null): Promise<void> {
    if (this.symbols.size > 0) return Promise.resolve();
    if (this.spriteFetchPromise) return this.spriteFetchPromise;
    const url = explicitUrl ?? this.spriteUrl ?? discoverMonstersSpriteUrl();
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

  public putMonsterPixels(
    slugOrHrid: string,
    rgba: Uint8ClampedArray,
    tier?: MonsterTier,
  ): MonsterAtlasSlot | null {
    const slug = normalizeMonsterSlug(slugOrHrid);
    if (!slug) return null;
    const resolvedTier = tier ?? getMonsterTier(slug);
    const key = buildMonsterCacheKey(slug, resolvedTier);
    return this.putCell(key, rgba, DEFAULT_ITEM_PALETTE);
  }

  public requestOrGet(
    gl: WebGL2RenderingContext | null,
    slugOrHrid: string | null | undefined,
  ): MonsterAtlasSlot | null {
    const slug = normalizeMonsterSlug(slugOrHrid);
    if (!slug) return null;
    const tier = getMonsterTier(slug);
    const key = buildMonsterCacheKey(slug, tier);
    const existing = this.lru.get(key);
    if (existing) {
      if (gl && (!this.gpuTexture || this.dirtyUploadKeys.size > 0)) {
        this.syncWebGLTexture(gl);
      }
      return existing;
    }
    if (!this.pendingKeys.has(key) && !this.failedKeys.has(key)) {
      this.pendingKeys.add(key);
      void this.hydrateOrBake(key, slug, tier);
    }
    return null;
  }

  /**
   * Explicitly releases the GPU texture (`gl.deleteTexture`) when leaving combat
   * while keeping CPU-side baked cells ready for fast re-upload on re-entry.
   */
  public evictGpu(gl: GpuTextureDeletable | null): boolean {
    if (!this.gpuTexture) return false;
    gl?.deleteTexture(this.gpuTexture);
    this.gpuTexture = null;
    this.gpuGl = null;
    this.deletedTextureCount += 1;
    for (const k of this.pixelsByKey.keys()) {
      this.dirtyUploadKeys.add(k);
    }
    return true;
  }

  private async hydrateOrBake(key: string, slug: string, tier: MonsterTier): Promise<void> {
    try {
      const cached = await readItemPixelIdb(key);
      if (cached?.rgba && cached.rgba.length === MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4) {
        this.putMonsterPixels(
          slug,
          new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength),
          tier,
        );
        return;
      }
      await this.ensureSpriteSheetLoaded();
      if (this.symbols.size === 0) {
        // Sprite sheet not yet discovered in DOM/resources — allow lazy retry on next request
        return;
      }
      const sym = this.symbols.get(slug);
      const drawSize = tier === 'boss' ? MONSTER_BOSS_DRAW_SIZE : MONSTER_NORMAL_DRAW_SIZE;
      const rgba = sym ? await rasterizeMonsterSymbolToPixels(sym, drawSize) : null;
      if (!rgba) {
        this.failedKeys.add(key);
        return;
      }
      this.putMonsterPixels(slug, rgba, tier);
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
