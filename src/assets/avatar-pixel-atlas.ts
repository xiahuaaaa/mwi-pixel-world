import {
  DEFAULT_ITEM_PALETTE,
  DynamicCellAtlasBase,
  createWorkCanvas,
  fetchSvgSymbols,
  getSvgUseHref,
  loadSvgSymbolImage,
  pixelizeRgbaBuffer,
  readItemPixelIdb,
  writeItemPixelIdb,
  type ItemAtlasSlot,
  type SvgSymbolDef,
} from './item-pixel-atlas.ts';

export const AVATAR_CELL_W = 48;
export const AVATAR_CELL_H = 64;
export const AVATAR_ATLAS_SIZE = 512;
export const AVATAR_ATLAS_COLS = 10;
export const AVATAR_ATLAS_ROWS = 8;
export const AVATAR_ATLAS_CAPACITY = 80;
export const AVATAR_FOOT_ANCHOR_X = 24;
export const AVATAR_FOOT_ANCHOR_Y = 59;

export interface AvatarSpriteUrls {
  readonly avatarUrl: string | null;
  readonly outfitUrl: string | null;
}

export type AvatarAtlasSlot = ItemAtlasSlot;

export interface AvatarPixelAtlasDiagnostics {
  readonly avatarSpriteUrl: string | null;
  readonly outfitSpriteUrl: string | null;
  readonly avatarSymbolCount: number;
  readonly outfitSymbolCount: number;
  readonly cachedSlots: number;
  readonly capacity: number;
  readonly evictions: number;
  readonly deletedTextureCount: number;
  readonly hasGpuTexture: boolean;
}

interface SheetState {
  url: string | null;
  syms: Map<string, SvgSymbolDef>;
  pending: Promise<void> | null;
}

const stripPrefix = (raw: string | null | undefined, re: RegExp): string | null => {
  const s = typeof raw === 'string' ? raw.trim().replace(re, '').trim() : '';
  return s ? s.toLowerCase() : null;
};

export const normalizeAvatarSlug = (raw: string | null | undefined): string | null => stripPrefix(raw, /^\/avatars\//i);
export const normalizeOutfitSlug = (raw: string | null | undefined): string | null => stripPrefix(raw, /^\/avatar_outfits\//i);
export const buildAvatarCacheKey = (
  avatarSlug: string | null | undefined,
  outfitSlug: string | null | undefined,
): string => `avatar_v1:${avatarSlug ?? ''}__${outfitSlug ?? ''}`;

export function discoverAvatarSpriteUrls(
  root: ParentNode | null = typeof document !== 'undefined' ? document : null,
): AvatarSpriteUrls {
  let avatarUrl: string | null = null;
  let outfitUrl: string | null = null;
  if (!root || typeof root.querySelectorAll !== 'function') return { avatarUrl, outfitUrl };
  for (const el of root.querySelectorAll('svg use')) {
    const href = getSvgUseHref(el);
    const base = href.split('#')[0]?.trim();
    if (!base) continue;
    if (!outfitUrl && href.includes('avatar_outfits_sprite')) outfitUrl = base;
    else if (!avatarUrl && href.includes('avatars_sprite')) avatarUrl = base;
    if (avatarUrl && outfitUrl) break;
  }
  return { avatarUrl, outfitUrl };
}

export async function rasterizeCompositeAvatarToPixels(
  avatarSym: SvgSymbolDef | null | undefined,
  outfitSym?: SvgSymbolDef | null,
): Promise<Uint8ClampedArray | null> {
  const sz = 44;
  const baseImg = avatarSym ? await loadSvgSymbolImage(avatarSym, sz, sz) : null;
  const outfitImg = outfitSym ? await loadSvgSymbolImage(outfitSym, sz, sz) : null;
  if (!baseImg && !outfitImg) return null;
  const ctx = createWorkCanvas(AVATAR_CELL_W, AVATAR_CELL_H)?.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) return null;
  ctx.clearRect(0, 0, AVATAR_CELL_W, AVATAR_CELL_H);
  ctx.imageSmoothingEnabled = false;
  if (baseImg) ctx.drawImage(baseImg, 2, AVATAR_FOOT_ANCHOR_Y - sz, sz, sz);
  if (outfitImg) ctx.drawImage(outfitImg, 2, AVATAR_FOOT_ANCHOR_Y - sz, sz, sz);
  return pixelizeRgbaBuffer(ctx.getImageData(0, 0, AVATAR_CELL_W, AVATAR_CELL_H).data, AVATAR_CELL_W, AVATAR_CELL_H);
}

export class AvatarPixelAtlas extends DynamicCellAtlasBase {
  private readonly sheets: readonly [SheetState, SheetState] = [
    { url: null, syms: new Map(), pending: null },
    { url: null, syms: new Map(), pending: null },
  ];

  constructor() {
    super(AVATAR_ATLAS_SIZE, AVATAR_CELL_W, AVATAR_CELL_H);
  }

  public getDiagnostics(): AvatarPixelAtlasDiagnostics {
    const [a, o] = this.sheets;
    return Object.freeze({
      avatarSpriteUrl: a.url,
      outfitSpriteUrl: o.url,
      avatarSymbolCount: a.syms.size,
      outfitSymbolCount: o.syms.size,
      cachedSlots: this.lru.size,
      capacity: this.lru.capacity,
      evictions: this.lru.getEvictionCount(),
      deletedTextureCount: this.deletedTextureCount,
      hasGpuTexture: this.gpuTexture !== null,
    });
  }

  public ensureSpriteSheetsLoaded(urls?: Partial<AvatarSpriteUrls>): Promise<void> {
    const disc = !urls?.avatarUrl || !urls?.outfitUrl ? discoverAvatarSpriteUrls() : null;
    const targets = [
      urls?.avatarUrl ?? this.sheets[0].url ?? disc?.avatarUrl ?? null,
      urls?.outfitUrl ?? this.sheets[1].url ?? disc?.outfitUrl ?? null,
    ];
    return Promise.all(
      this.sheets.map((st, i) => {
        const url = targets[i];
        if (st.syms.size > 0 || !url) return Promise.resolve();
        if (st.pending) return st.pending;
        st.url = url;
        st.pending = fetchSvgSymbols(url).then((parsed) => {
          if (parsed && parsed.size > 0) {
            st.syms = parsed;
            this.failedKeys.clear();
          } else {
            st.pending = null;
          }
        });
        return st.pending;
      }),
    ).then(() => {});
  }

  public putCompositeAvatar(
    avatarHridOrSlug: string | null | undefined,
    outfitHridOrSlug: string | null | undefined,
    rgba: Uint8ClampedArray,
  ): AvatarAtlasSlot | null {
    const aSlug = normalizeAvatarSlug(avatarHridOrSlug);
    const oSlug = normalizeOutfitSlug(outfitHridOrSlug);
    if (!aSlug && !oSlug) return null;
    return this.putCell(buildAvatarCacheKey(aSlug, oSlug), rgba, DEFAULT_ITEM_PALETTE);
  }

  public requestAvatar(avatarHridOrSlug: string | null | undefined, outfitHridOrSlug?: string | null): AvatarAtlasSlot | null {
    const aSlug = normalizeAvatarSlug(avatarHridOrSlug);
    const oSlug = normalizeOutfitSlug(outfitHridOrSlug);
    if (!aSlug && !oSlug) return null;
    const key = buildAvatarCacheKey(aSlug, oSlug);
    const existing = this.lru.get(key);
    if (existing) return existing;
    if (!this.pendingKeys.has(key) && !this.failedKeys.has(key)) {
      this.pendingKeys.add(key);
      void this.hydrateOrBake(key, aSlug, oSlug);
    }
    return null;
  }

  private async hydrateOrBake(key: string, aSlug: string | null, oSlug: string | null): Promise<void> {
    try {
      const cached = await readItemPixelIdb(key);
      if (cached?.rgba && cached.rgba.length === AVATAR_CELL_W * AVATAR_CELL_H * 4) {
        this.putCompositeAvatar(aSlug, oSlug, new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength));
        return;
      }
      await this.ensureSpriteSheetsLoaded();
      const avatarSym = aSlug ? this.sheets[0].syms.get(aSlug) : null;
      const outfitSym = oSlug ? this.sheets[1].syms.get(oSlug) : null;
      const rgba = avatarSym || outfitSym ? await rasterizeCompositeAvatarToPixels(avatarSym, outfitSym) : null;
      if (!rgba) {
        this.failedKeys.add(key);
        return;
      }
      this.putCompositeAvatar(aSlug, oSlug, rgba);
      void writeItemPixelIdb({ slug: key, rgba: new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength), cachedAt: Date.now() });
    } finally {
      this.pendingKeys.delete(key);
    }
  }
}
