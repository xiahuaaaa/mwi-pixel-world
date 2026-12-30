/**
 * Phase A (v0.12.0): Runtime SVG-to-Pixel Item Rasterizer & Dynamic 512x512 LRU WebGL2 Atlas.
 *
 * - Dynamically discovers same-origin `items_sprite.<hash>.svg` from DOM `<svg><use>` (NEVER hardcodes hash).
 * - Indexes `<symbol id="<slug>">` viewBox + innerHTML on first demand (non-blocking).
 * - Rasterizes any requested item into a 24x24 RGBA buffer with deterministic 3-step Hi-Bit post-processing:
 *     1. Hard alpha threshold (alpha >= 110 ? 255 : 0)
 *     2. Hi-Bit color quantization + 2x2 Bayer ordered dithering
 *     3. 1px dark pixel outline (#101322) via 4-neighbor silhouette check
 * - Auto-extracts dominant primary / highlight / shadow RGB palette directly from quantized pixels.
 * - Manages ONE fixed 512x512 RGBA WebGL2 texture (24x24 cells -> 21x21 = 441 LRU slots) updated via
 *   `gl.texSubImage2D` (zero per-item `gl.createTexture`), plus matching 512x512 Canvas2D backing surface.
 * - Persists rasterized 24x24 RGBA buffers + palette metadata in IndexedDB (`item_pixels` store, NEVER GM_setValue).
 */

import {
  ITEM_PIXELS_STORE,
  openAtlasDb,
  type GpuTextureDeletable,
} from './atlas-cache.ts';

export const ITEM_CELL_SIZE = 24;
export const ITEM_ATLAS_SIZE = 512;
export const ITEM_ATLAS_COLS = Math.floor(ITEM_ATLAS_SIZE / ITEM_CELL_SIZE); // 21
export const ITEM_ATLAS_CAPACITY = ITEM_ATLAS_COLS * ITEM_ATLAS_COLS; // 441
export const ALPHA_THRESHOLD = 110;
export const OUTLINE_RGBA: readonly [number, number, number, number] = Object.freeze([16, 19, 34, 255]); // #101322

export type RgbTuple = readonly [number, number, number];

export interface ItemPalette {
  readonly primary: RgbTuple;
  readonly highlight: RgbTuple;
  readonly shadow: RgbTuple;
}

export interface SvgSymbolDef {
  readonly id: string;
  readonly viewBox: string;
  readonly innerHTML: string;
}

export interface ItemAtlasSlot {
  readonly slug: string;
  readonly slotIndex: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly palette: ItemPalette;
}

interface StoredItemPixelRecord {
  slug: string;
  rgba: Uint8Array;
  palette: ItemPalette;
  cachedAt: number;
}

export interface ItemPixelAtlasDiagnostics {
  readonly spriteUrl: string | null;
  readonly symbolCount: number;
  readonly cachedSlots: number;
  readonly capacity: number;
  readonly evictions: number;
  readonly deletedTextureCount: number;
  readonly hasGpuTexture: boolean;
}

const DEFAULT_ITEM_PALETTE: ItemPalette = Object.freeze({
  primary: Object.freeze([0.52, 0.58, 0.74] as const),
  highlight: Object.freeze([0.78, 0.84, 0.96] as const),
  shadow: Object.freeze([0.26, 0.30, 0.42] as const),
});

// 2x2 Bayer ordered dithering matrix normalized to [-0.5, +0.5]
const BAYER_2X2 = [
  -0.375, 0.125,
  0.375, -0.125,
];

/**
 * Strips `/items/` prefix and normalizes an item HRID or slug to the SVG `<symbol id>` form.
 */
export function normalizeItemSlug(itemHridOrSlug: string | null | undefined): string | null {
  if (!itemHridOrSlug || typeof itemHridOrSlug !== 'string') return null;
  const cleaned = itemHridOrSlug.trim().split('::')[0]?.replace(/^\/items\//, '').trim() ?? '';
  return cleaned ? cleaned.toLowerCase() : null;
}

/**
 * Dynamically discovers the same-origin `items_sprite.<hash>.svg` URL from DOM `<svg><use>` elements.
 * Never hardcodes any build hash.
 */
export function discoverItemsSpriteUrl(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
): string | null {
  if (!root || typeof root.querySelectorAll !== 'function') return null;
  const uses = root.querySelectorAll('svg use');
  for (let i = 0; i < uses.length; i++) {
    const el = uses[i];
    const href =
      el.getAttribute('href') ??
      el.getAttribute('xlink:href') ??
      (el as unknown as { href?: { baseVal?: string } }).href?.baseVal ??
      '';
    if (!href || !href.includes('items_sprite')) continue;
    const base = href.split('#')[0]?.trim();
    if (base) return base;
  }
  return null;
}

/**
 * Parses all `<symbol id="...">...</symbol>` entries from an SVG sprite sheet string.
 */
export function extractSvgSymbols(svgText: string): Map<string, SvgSymbolDef> {
  const map = new Map<string, SvgSymbolDef>();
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
    const viewBox = vbMatch?.[1]?.trim() || '0 0 40 40';
    map.set(id, { id, viewBox, innerHTML });
  }
  return map;
}

/**
 * Deterministic 3-step Hi-Bit pixelization post-processing on an RGBA buffer:
 *  1. Hard alpha threshold (`alpha >= 110 ? 255 : 0`)
 *  2. Hi-Bit color quantization (step 24) + 2x2 Bayer ordered dithering
 *  3. 1px dark pixel outline (`#101322`) around opaque silhouette (4-neighbor check)
 * Returns a new `Uint8ClampedArray` of the same length.
 */
export function pixelizeRgbaBuffer(
  src: Uint8ClampedArray | Uint8Array,
  width = ITEM_CELL_SIZE,
  height = ITEM_CELL_SIZE,
): Uint8ClampedArray {
  const totalPx = width * height;
  const out = new Uint8ClampedArray(totalPx * 4);
  const opaque = new Uint8Array(totalPx);
  const quantStep = 24;

  // Step 1 & 2: Hard alpha threshold + 2x2 Bayer ordered dithering + quantization
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      const i = pIdx * 4;
      const a = src[i + 3] ?? 0;
      if (a < ALPHA_THRESHOLD) continue;
      opaque[pIdx] = 1;
      const dither = BAYER_2X2[((y & 1) << 1) | (x & 1)] * quantStep;
      out[i] = Math.max(0, Math.min(255, Math.round((src[i] + dither) / quantStep) * quantStep));
      out[i + 1] = Math.max(0, Math.min(255, Math.round((src[i + 1] + dither) / quantStep) * quantStep));
      out[i + 2] = Math.max(0, Math.min(255, Math.round((src[i + 2] + dither) / quantStep) * quantStep));
      out[i + 3] = 255;
    }
  }

  // Step 3: 1px dark pixel outline (#101322) via 4-neighbor check
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      if (opaque[pIdx]) continue;
      const hasNeighbor =
        (x > 0 && opaque[pIdx - 1] === 1) ||
        (x + 1 < width && opaque[pIdx + 1] === 1) ||
        (y > 0 && opaque[pIdx - width] === 1) ||
        (y + 1 < height && opaque[pIdx + width] === 1);
      if (hasNeighbor) {
        const i = pIdx * 4;
        out[i] = OUTLINE_RGBA[0];
        out[i + 1] = OUTLINE_RGBA[1];
        out[i + 2] = OUTLINE_RGBA[2];
        out[i + 3] = OUTLINE_RGBA[3];
      }
    }
  }

  return out;
}

/**
 * Computes dominant primary, highlight, and shadow normalized RGB `[0..1]` colors
 * directly from a quantized RGBA buffer histogram (excluding transparent & `#101322` outline pixels).
 */
export function extractDominantPalette(
  rgba: Uint8ClampedArray | Uint8Array,
  width = ITEM_CELL_SIZE,
  height = ITEM_CELL_SIZE,
): ItemPalette {
  const buckets = new Map<number, { count: number; r: number; g: number; b: number; sat: number; lum: number }>();
  const totalPx = width * height;

  for (let p = 0; p < totalPx; p++) {
    const i = p * 4;
    if ((rgba[i + 3] ?? 0) < 200) continue;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    // Ignore outline color #101322
    if (r === OUTLINE_RGBA[0] && g === OUTLINE_RGBA[1] && b === OUTLINE_RGBA[2]) continue;

    // 4-bit per channel histogram key
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    const existing = buckets.get(key);
    if (existing) {
      existing.count += 1;
      existing.r += r;
      existing.g += g;
      existing.b += b;
    } else {
      buckets.set(key, { count: 1, r, g, b, sat, lum });
    }
  }

  if (buckets.size === 0) return DEFAULT_ITEM_PALETTE;

  // Prefer saturated mid-tone pixels for dominant primary color
  let best: { score: number; r: number; g: number; b: number } | null = null;
  for (const entry of buckets.values()) {
    const weight = entry.count * (0.45 + entry.sat * 1.15) * (entry.lum < 0.08 ? 0.3 : 1.0);
    if (!best || weight > best.score) {
      best = {
        score: weight,
        r: entry.r / entry.count / 255,
        g: entry.g / entry.count / 255,
        b: entry.b / entry.count / 255,
      };
    }
  }

  if (!best) return DEFAULT_ITEM_PALETTE;
  const pr = clamp01(best.r);
  const pg = clamp01(best.g);
  const pb = clamp01(best.b);
  return Object.freeze({
    primary: Object.freeze([pr, pg, pb] as const),
    highlight: Object.freeze([
      clamp01(pr * 0.72 + 0.28),
      clamp01(pg * 0.72 + 0.28),
      clamp01(pb * 0.72 + 0.28),
    ] as const),
    shadow: Object.freeze([
      clamp01(pr * 0.52),
      clamp01(pg * 0.52),
      clamp01(pb * 0.52),
    ] as const),
  });
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, Number(v.toFixed(4))));
}

/**
 * Fixed-capacity 512x512 (24x24 cells = 441 slots) LRU allocator & UV calculator.
 */
export class ItemAtlasLru {
  public readonly atlasSize: number;
  public readonly cellSize: number;
  public readonly cols: number;
  public readonly capacity: number;

  // JS Map preserves insertion order: oldest entry is first, most-recently-used is last.
  private readonly entries = new Map<string, ItemAtlasSlot>();
  private readonly freeSlots: number[] = [];
  private nextFreshSlot = 0;
  private evictions = 0;

  constructor(atlasSize = ITEM_ATLAS_SIZE, cellSize = ITEM_CELL_SIZE) {
    this.atlasSize = atlasSize;
    this.cellSize = cellSize;
    this.cols = Math.max(1, Math.floor(atlasSize / cellSize));
    this.capacity = this.cols * this.cols;
  }

  public get size(): number {
    return this.entries.size;
  }

  public getEvictionCount(): number {
    return this.evictions;
  }

  public get(slug: string): ItemAtlasSlot | null {
    const slot = this.entries.get(slug);
    if (!slot) return null;
    // Touch LRU: move to most-recently-used tail
    this.entries.delete(slug);
    this.entries.set(slug, slot);
    return slot;
  }

  public peek(slug: string): ItemAtlasSlot | null {
    return this.entries.get(slug) ?? null;
  }

  public allocate(slug: string, palette: ItemPalette): { slot: ItemAtlasSlot; evictedSlug: string | null } {
    const existing = this.entries.get(slug);
    if (existing) {
      const updated: ItemAtlasSlot = { ...existing, palette };
      this.entries.delete(slug);
      this.entries.set(slug, updated);
      return { slot: updated, evictedSlug: null };
    }

    let slotIndex: number;
    let evictedSlug: string | null = null;
    if (this.freeSlots.length > 0) {
      slotIndex = this.freeSlots.pop()!;
    } else if (this.nextFreshSlot < this.capacity) {
      slotIndex = this.nextFreshSlot++;
    } else {
      // Evict least-recently-used (first key in Map)
      const oldest = this.entries.entries().next().value as [string, ItemAtlasSlot] | undefined;
      if (!oldest) {
        slotIndex = 0;
      } else {
        evictedSlug = oldest[0];
        slotIndex = oldest[1].slotIndex;
        this.entries.delete(evictedSlug);
        this.evictions += 1;
      }
    }

    const col = slotIndex % this.cols;
    const row = Math.floor(slotIndex / this.cols);
    const x = col * this.cellSize;
    const y = row * this.cellSize;
    const inv = 1 / this.atlasSize;
    const slot: ItemAtlasSlot = Object.freeze({
      slug,
      slotIndex,
      x,
      y,
      w: this.cellSize,
      h: this.cellSize,
      u0: x * inv,
      v0: y * inv,
      u1: (x + this.cellSize) * inv,
      v1: (y + this.cellSize) * inv,
      palette,
    });
    this.entries.set(slug, slot);
    return { slot, evictedSlug };
  }

  public clear(): void {
    this.entries.clear();
    this.freeSlots.length = 0;
    this.nextFreshSlot = 0;
  }
}

async function readItemPixelIdb(slug: string): Promise<StoredItemPixelRecord | null> {
  const db = await openAtlasDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(ITEM_PIXELS_STORE)) {
        db.close();
        resolve(null);
        return;
      }
      const tx = db.transaction(ITEM_PIXELS_STORE, 'readonly');
      const req = tx.objectStore(ITEM_PIXELS_STORE).get(slug);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredItemPixelRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeItemPixelIdb(record: StoredItemPixelRecord): Promise<void> {
  const db = await openAtlasDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(ITEM_PIXELS_STORE)) {
        db.close();
        resolve();
        return;
      }
      const tx = db.transaction(ITEM_PIXELS_STORE, 'readwrite');
      tx.objectStore(ITEM_PIXELS_STORE).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function createWorkCanvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      return new OffscreenCanvas(w, h);
    } catch {
      // Fall through to HTMLCanvasElement
    }
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/**
 * Rasterizes an SVG `<symbol>` into a 24x24 pixelized RGBA buffer + extracted palette.
 */
export async function rasterizeSvgSymbolToPixels(
  symbol: SvgSymbolDef,
  size = ITEM_CELL_SIZE,
): Promise<{ rgba: Uint8ClampedArray; palette: ItemPalette } | null> {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null;
  }
  const innerSize = size - 2; // Leave 1px border margin for the dark pixel outline
  const svgDoc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${symbol.viewBox}" width="${innerSize}" height="${innerSize}">${symbol.innerHTML}</svg>`;
  const blob = new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  try {
    let sourceImg: CanvasImageSource | null = null;
    if (typeof Image !== 'undefined') {
      sourceImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = blobUrl;
      });
    } else if (typeof createImageBitmap === 'function') {
      sourceImg = await createImageBitmap(blob);
    }
    if (!sourceImg) return null;

    const canvas = createWorkCanvas(size, size);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!ctx) return null;
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sourceImg, 1, 1, innerSize, innerSize);
    const imgData = ctx.getImageData(0, 0, size, size);
    const pixelized = pixelizeRgbaBuffer(imgData.data, size, size);
    const palette = extractDominantPalette(pixelized, size, size);
    return { rgba: pixelized, palette };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

export class ItemPixelAtlas {
  private readonly lru = new ItemAtlasLru(ITEM_ATLAS_SIZE, ITEM_CELL_SIZE);
  private readonly pixelsBySlug = new Map<string, Uint8ClampedArray>();
  private readonly pendingSlugs = new Set<string>();
  private readonly failedSlugs = new Set<string>();
  private readonly dirtyUploadSlugs = new Set<string>();

  private spriteUrl: string | null = null;
  private symbols = new Map<string, SvgSymbolDef>();
  private spriteFetchPromise: Promise<void> | null = null;

  private gpuTexture: WebGLTexture | null = null;
  private gpuGl: WebGL2RenderingContext | null = null;
  private backingCanvas: OffscreenCanvas | HTMLCanvasElement | null = null;
  private deletedTextureCount = 0;

  public getKnownSymbolSlugs(): ReadonlySet<string> {
    return new Set(this.symbols.keys());
  }

  public hasSymbol(slug: string): boolean {
    return this.symbols.has(slug);
  }

  public getDiagnostics(): ItemPixelAtlasDiagnostics {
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

  /**
   * Lazily discovers and fetches the same-origin `items_sprite.<hash>.svg` sheet once.
   */
  public ensureSpriteSheetLoaded(explicitUrl?: string | null): Promise<void> {
    if (this.symbols.size > 0) return Promise.resolve();
    if (this.spriteFetchPromise) return this.spriteFetchPromise;

    const url = explicitUrl ?? this.spriteUrl ?? discoverItemsSpriteUrl();
    if (!url || typeof fetch !== 'function') {
      return Promise.resolve();
    }
    this.spriteUrl = url;
    this.spriteFetchPromise = (async () => {
      try {
        const resp = await fetch(url, { credentials: 'same-origin' });
        if (!resp.ok) return;
        const text = await resp.text();
        this.symbols = extractSvgSymbols(text);
        // Retry any slugs that were requested before sprite sheet finished loading
        this.failedSlugs.clear();
      } catch {
        // Graceful offline / preview fallback
      } finally {
        if (this.symbols.size === 0) {
          this.spriteFetchPromise = null;
        }
      }
    })();
    return this.spriteFetchPromise;
  }

  /**
   * Directly ingests a pre-rasterized 24x24 RGBA pixel buffer into the LRU atlas
   * (used by IndexedDB hydration, SVG rasterizer, and deterministic unit tests).
   */
  public putPixelizedItem(
    itemHridOrSlug: string,
    rgba: Uint8ClampedArray,
    palette?: ItemPalette,
  ): ItemAtlasSlot | null {
    const slug = normalizeItemSlug(itemHridOrSlug);
    if (!slug) return null;
    const resolvedPalette = palette ?? extractDominantPalette(rgba, ITEM_CELL_SIZE, ITEM_CELL_SIZE);
    const { slot, evictedSlug } = this.lru.allocate(slug, resolvedPalette);
    if (evictedSlug) {
      this.pixelsBySlug.delete(evictedSlug);
      this.dirtyUploadSlugs.delete(evictedSlug);
    }
    this.pixelsBySlug.set(slug, rgba);
    this.dirtyUploadSlugs.add(slug);
    this.blitToBackingCanvas(slot, rgba);
    return slot;
  }

  /**
   * Non-blocking synchronous lookup. Returns the atlas slot if already rasterized,
   * otherwise triggers async IDB/SVG rasterization in the background and returns null.
   */
  public requestItem(itemHridOrSlug: string | null | undefined): ItemAtlasSlot | null {
    const slug = normalizeItemSlug(itemHridOrSlug);
    if (!slug) return null;
    const existing = this.lru.get(slug);
    if (existing) return existing;

    if (!this.pendingSlugs.has(slug) && !this.failedSlugs.has(slug)) {
      this.pendingSlugs.add(slug);
      void this.hydrateOrRasterize(slug);
    }
    return null;
  }

  /**
   * Returns the auto-extracted palette for an item if already rasterized,
   * kicking off background rasterization if not yet loaded.
   */
  public getItemPalette(itemHridOrSlug: string | null | undefined): ItemPalette | null {
    const slot = this.requestItem(itemHridOrSlug);
    return slot?.palette ?? null;
  }

  private async hydrateOrRasterize(slug: string): Promise<void> {
    try {
      // 1. Check IndexedDB cache first
      const cached = await readItemPixelIdb(slug);
      if (cached && cached.rgba && cached.rgba.length === ITEM_CELL_SIZE * ITEM_CELL_SIZE * 4) {
        const clamped = new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength);
        this.putPixelizedItem(slug, clamped, cached.palette);
        return;
      }

      // 2. Ensure same-origin items_sprite.*.svg is loaded
      await this.ensureSpriteSheetLoaded();
      const sym = this.symbols.get(slug);
      if (!sym) {
        this.failedSlugs.add(slug);
        return;
      }

      // 3. Rasterize & Hi-Bit pixelize into 24x24 RGBA + dominant palette
      const result = await rasterizeSvgSymbolToPixels(sym, ITEM_CELL_SIZE);
      if (!result) {
        this.failedSlugs.add(slug);
        return;
      }
      this.putPixelizedItem(slug, result.rgba, result.palette);

      // 4. Persist to IndexedDB asynchronously
      void writeItemPixelIdb({
        slug,
        rgba: new Uint8Array(result.rgba.buffer, result.rgba.byteOffset, result.rgba.byteLength),
        palette: result.palette,
        cachedAt: Date.now(),
      });
    } finally {
      this.pendingSlugs.delete(slug);
    }
  }

  private blitToBackingCanvas(slot: ItemAtlasSlot, rgba: Uint8ClampedArray): void {
    if (!this.backingCanvas) {
      this.backingCanvas = createWorkCanvas(ITEM_ATLAS_SIZE, ITEM_ATLAS_SIZE);
    }
    if (!this.backingCanvas) return;
    const ctx = this.backingCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!ctx || typeof ImageData === 'undefined') return;
    const imgData = new ImageData(new Uint8ClampedArray(rgba), ITEM_CELL_SIZE, ITEM_CELL_SIZE);
    ctx.putImageData(imgData, slot.x, slot.y);
  }

  public getBackingCanvas(): OffscreenCanvas | HTMLCanvasElement | null {
    return this.backingCanvas;
  }

  /**
   * Allocates ONE fixed 512x512 RGBA WebGL2 texture on first use and uploads any newly
   * rasterized cells via `gl.texSubImage2D` (NEVER `gl.createTexture` per item).
   */
  public syncWebGLTexture(gl: WebGL2RenderingContext): WebGLTexture | null {
    if (this.gpuGl !== gl) {
      this.gpuTexture = null;
      this.gpuGl = gl;
      // Re-mark all cached items dirty for the new GL context
      for (const slug of this.pixelsBySlug.keys()) {
        this.dirtyUploadSlugs.add(slug);
      }
    }

    if (!this.gpuTexture) {
      const tex = gl.createTexture();
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        ITEM_ATLAS_SIZE,
        ITEM_ATLAS_SIZE,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      this.gpuTexture = tex;
    }

    if (this.dirtyUploadSlugs.size > 0) {
      gl.bindTexture(gl.TEXTURE_2D, this.gpuTexture);
      for (const slug of this.dirtyUploadSlugs) {
        const slot = this.lru.peek(slug);
        const rgba = this.pixelsBySlug.get(slug);
        if (!slot || !rgba) continue;
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          slot.x,
          slot.y,
          ITEM_CELL_SIZE,
          ITEM_CELL_SIZE,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          rgba,
        );
      }
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.dirtyUploadSlugs.clear();
    }

    return this.gpuTexture;
  }

  /**
   * Releases the dynamic 512x512 WebGL2 texture via `gl.deleteTexture` on destroy / context teardown.
   */
  public dispose(gl: GpuTextureDeletable | null): void {
    if (this.gpuTexture) {
      if (gl) {
        gl.deleteTexture(this.gpuTexture);
      }
      this.gpuTexture = null;
      this.deletedTextureCount += 1;
    }
    this.gpuGl = null;
    this.dirtyUploadSlugs.clear();
    this.pixelsBySlug.clear();
    this.lru.clear();
    this.backingCanvas = null;
  }
}
