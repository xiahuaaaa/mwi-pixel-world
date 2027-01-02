/**
 * Layer 2: Remote WebP Texture Atlas + IndexedDB Cache & GPU Texture Lifecycle.
 *
 * - Fetches scene WebP + JSON from configurable remote CDN/GitHub URL
 *   using CSP-safe `GM_xmlhttpRequest` (when available) with `fetch` fallback.
 * - Persists binary WebP blobs & manifests in IndexedDB for instant reloads.
 * - Decodes blobs via `createImageBitmap` (with HTMLImageElement fallback).
 * - Explicitly evicts & deletes previous scene GPU textures (`gl.deleteTexture`)
 *   when switching scenes so VRAM stays minimal.
 */

export interface AtlasFrame {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly anchorX: number;
  readonly anchorY: number;
}

export interface AtlasMonsterAnimation {
  readonly cellSize: number;
  readonly idle: readonly string[];
  readonly attack: readonly string[];
  readonly idleFps: number;
  readonly attackFps: number;
}

export interface AtlasManifest {
  readonly id: string;
  readonly version: number;
  readonly image: string;
  readonly width: number;
  readonly height: number;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly frames: Readonly<Record<string, AtlasFrame>>;
  readonly animations?: Readonly<Record<string, AtlasMonsterAnimation>>;
}

export type AtlasLoadSource = 'memory' | 'idb' | 'network';

export interface LoadedAtlas {
  readonly sceneId: string;
  readonly manifest: AtlasManifest;
  readonly image: ImageBitmap | HTMLImageElement;
  readonly source: AtlasLoadSource;
}

export interface AtlasCacheDiagnostics {
  readonly lastLoadSource: AtlasLoadSource | null;
  readonly loadedScenes: readonly string[];
  readonly activeGpuScenes: readonly string[];
  readonly deletedTextureCount: number;
  readonly idbHits: number;
  readonly networkLoads: number;
  readonly stickyBaseUrl: string | null;
}

interface StoredAtlasRecord {
  key: string;
  sceneId: string;
  manifest: AtlasManifest;
  blob: Blob;
  cachedAt: number;
}

interface GmXhrDetails {
  method: 'GET';
  url: string;
  responseType: 'blob' | 'text';
  timeout?: number;
  onload: (response: { status: number; response: unknown; responseText?: string }) => void;
  onerror: (err: unknown) => void;
  ontimeout?: () => void;
}

declare const GM_xmlhttpRequest: ((details: GmXhrDetails) => void) | undefined;

declare global {
  interface Window {
    __MWI_PIXEL_WORLD_ATLAS_BASE__?: string;
  }
}

export const ATLAS_FETCH_TIMEOUT_MS = 6000;

export const DEFAULT_ATLAS_BASE_URLS: readonly string[] = Object.freeze([
  'https://fastly.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/assets/atlases',
  'https://cdn.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/assets/atlases',
  'https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/assets/atlases',
]);

export const DEFAULT_ATLAS_BASE_URL = DEFAULT_ATLAS_BASE_URLS[0];

export const ANIMATED_MONSTER_ATLAS_IDS = Object.freeze([
  'monsters-animated',
  'monsters-animated-2',
  'monsters-animated-3',
  'monsters-animated-4',
  'monsters-animated-5',
] as const);

export type AnimatedMonsterAtlasId = (typeof ANIMATED_MONSTER_ATLAS_IDS)[number];

export const ATLAS_SCHEMA_VERSIONS: Readonly<Record<string, number>> = Object.freeze({
  'boss-arena': 2,
  monsters: 2,
  'monsters-animated': 3,
  'monsters-animated-2': 2,
  'monsters-animated-3': 2,
  'monsters-animated-4': 2,
  'monsters-animated-5': 1,
  'vfx-flipbooks': 6,
  'hero-paperdoll': 1,
  'arcane-sanctuary': 3,
  'indoor-workshop': 4,
  'wilds-town': 3,
});

export const ATLAS_REQUIRED_FRAMES: Readonly<Record<string, readonly string[]>> = Object.freeze({
  'boss-arena': Object.freeze(['backdrop_cavern', 'hero_magic_idle_0']),
  monsters: Object.freeze(['magnetic_golem', 'shadow_archer', 'mimic', 'siren', 'cyclops']),
  'monsters-animated': Object.freeze([
    'shadow_archer_idle_0',
    'evergreen_dragon_idle_0',
    'infernal_warlock_idle_0',
    'soul_hunter_idle_0',
    'mimic_idle_0',
    'elder_dragon_idle_0',
    'demonic_overlord_idle_0',
    'the_kraken_idle_0',
    'abyssal_imp_idle_0',
  ]),
  'monsters-animated-2': Object.freeze([
    'chronofrost_sorcerer_idle_0',
    'captain_fishhook_idle_0',
    'enchanted_king_idle_0',
    'enchanted_queen_idle_0',
    'the_watcher_idle_0',
    'gobo_chieftain_idle_0',
    'marine_huntress_idle_0',
    'deranged_jester_idle_0',
    'manticore_idle_0',
    'griffin_idle_0',
    'centaur_archer_idle_0',
    'red_panda_idle_0',
  ]),
  'monsters-animated-3': Object.freeze([
    'enchanted_knight_idle_0',
    'enchanted_pawn_idle_0',
    'juggler_idle_0',
    'orion_idle_0',
    'leo_idle_0',
    'taurus_idle_0',
    'gemini_idle_0',
    'pegasus_idle_0',
    'draco_idle_0',
    'enchanted_rook_idle_0',
    'magnetic_golem_idle_0',
    'flame_sorcerer_idle_0',
    'werewolf_idle_0',
  ]),
  'monsters-animated-4': Object.freeze([
    'anchor_shark_idle_0',
    'treant_idle_0',
    'dodocamel_idle_0',
    'gobo_boomy_idle_0',
    'gobo_smashy_idle_0',
    'veyes_idle_0',
    'alligator_idle_0',
    'polar_bear_idle_0',
  ]),
  'monsters-animated-5': Object.freeze([
    'gummy_bear_idle_0',
    'panda_idle_0',
    'squawker_idle_0',
    'trial_badger_idle_0',
  ]),
  'vfx-flipbooks': Object.freeze([
    'vfx_vine_eruption_0',
    'vfx_toxic_bloom_0',
    'vfx_crescent_slash_0',
    'vfx_heal_pillar_0',
    'vfx_hit_spark_0',
    'vfx_auto_stab_0',
    'vfx_auto_slash_0',
    'vfx_auto_smash_0',
    'vfx_auto_ranged_0',
    'vfx_auto_magic_fire_0',
    'vfx_auto_magic_water_0',
    'vfx_auto_magic_nature_0',
    'vfx_ab_poke_0',
    'vfx_ab_impale_0',
    'vfx_ab_puncture_0',
    'vfx_ab_penetrating_strike_0',
    'vfx_ab_scratch_0',
    'vfx_ab_cleave_0',
    'vfx_ab_maim_0',
    'vfx_ab_crippling_slash_0',
    'vfx_ab_smack_0',
    'vfx_ab_sweep_0',
    'vfx_ab_stunning_blow_0',
    'vfx_ab_fracturing_impact_0',
    'vfx_ab_shield_bash_0',
    'vfx_ab_quick_shot_0',
    'vfx_ab_aqua_arrow_0',
    'vfx_ab_flame_arrow_0',
    'vfx_ab_rain_of_arrows_0',
    'vfx_ab_silencing_shot_0',
    'vfx_ab_steady_shot_0',
    'vfx_ab_pestilent_shot_0',
    'vfx_ab_penetrating_shot_0',
    'vfx_ab_water_strike_0',
    'vfx_ab_ice_spear_0',
    'vfx_ab_frost_surge_0',
    'vfx_ab_mana_spring_0',
    'vfx_ab_entangle_0',
    'vfx_ab_toxic_pollen_0',
    'vfx_ab_natures_veil_0',
    'vfx_ab_life_drain_0',
    'vfx_ab_fireball_0',
    'vfx_ab_flame_blast_0',
    'vfx_ab_firestorm_0',
    'vfx_ab_smoke_burst_0',
    'vfx_ab_minor_heal_0',
    'vfx_ab_heal_0',
    'vfx_ab_quick_aid_0',
    'vfx_ab_rejuvenate_0',
    'vfx_ab_taunt_0',
    'vfx_ab_provoke_0',
    'vfx_ab_toughness_0',
    'vfx_ab_elusiveness_0',
    'vfx_ab_precision_0',
    'vfx_ab_berserk_0',
    'vfx_ab_frenzy_0',
    'vfx_ab_elemental_affinity_0',
    'vfx_ab_spike_shell_0',
    'vfx_ab_retribution_0',
    'vfx_ab_vampirism_0',
    'vfx_ab_revive_0',
    'vfx_ab_insanity_0',
    'vfx_ab_invincible_0',
    'vfx_ab_fierce_aura_0',
    'vfx_ab_aqua_aura_0',
    'vfx_ab_sylvan_aura_0',
    'vfx_ab_flame_aura_0',
    'vfx_ab_speed_aura_0',
    'vfx_ab_critical_aura_0',
    'vfx_ab_dragonbreath_0',
    'vfx_ab_meteor_shower_0',
  ]),
  'hero-paperdoll': Object.freeze([
    'hero_base_f0',
    'hero_base_f2',
    'layer_cape_f0',
    'layer_legs_f0',
    'layer_feet_f0',
    'layer_torso_plate_f0',
    'layer_torso_robe_f0',
    'layer_hands_f0',
    'layer_head_helm',
    'layer_head_hood',
    'layer_head_chef',
    'layer_head_crown',
    'layer_head_hat',
  ]),
  'arcane-sanctuary': Object.freeze([
    'hero_enhancing_0',
    'hero_enhancing_2',
    'hero_alchemy_0',
    'hero_alchemy_2',
    'burst_celestial_0',
    'burst_crack_0',
  ]),
  'indoor-workshop': Object.freeze([
    'hero_smithing_0',
    'hero_cheesemaking_0',
    'hero_crafting_0',
    'hero_tailoring_0',
    'hero_cooking_0',
    'hero_brewing_0',
    'station_cheese_press',
    'cheese_burble',
    'cheese_eternal',
    'burst_spark_0',
  ]),
  'wilds-town': Object.freeze([
    'hero_woodcutting_0',
    'hero_foraging_0',
    'hero_milking_0',
    'burst_spark_0',
  ]),
});

export interface AtlasLoadOptions {
  readonly expectedVersion?: number;
  readonly requiredFrames?: readonly string[];
}

export function getExpectedAtlasVersion(sceneId: string, options?: AtlasLoadOptions): number {
  return options?.expectedVersion ?? ATLAS_SCHEMA_VERSIONS[sceneId] ?? 1;
}

export function isManifestCompatible(
  sceneId: string,
  manifest: AtlasManifest | null | undefined,
  options?: AtlasLoadOptions,
): boolean {
  if (!manifest || typeof manifest !== 'object' || !manifest.frames) return false;
  const expectedVersion = getExpectedAtlasVersion(sceneId, options);
  if (typeof manifest.version !== 'number' || manifest.version < expectedVersion) {
    return false;
  }
  const required = options?.requiredFrames ?? ATLAS_REQUIRED_FRAMES[sceneId] ?? [];
  for (const frameName of required) {
    if (!manifest.frames[frameName]) {
      return false;
    }
  }
  return true;
}

export const IDB_NAME = 'mwi_pixel_world_atlas_cache_v1';
const IDB_STORE = 'atlases';
export const ITEM_PIXELS_STORE = 'item_pixels';
export const IDB_VERSION = 2;

function normalizeBaseUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim().replace(/\/+$/, '');
  return trimmed.length > 0 ? trimmed : null;
}

export function resolveAtlasBaseUrls(
  explicitBase?: string,
  stickyBase?: string | null,
): readonly string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();
  const push = (url: string | null | undefined): void => {
    const normalized = normalizeBaseUrl(url);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    candidates.push(normalized);
  };

  // Once a CDN succeeds in the current session, try it first with zero retry delay.
  push(stickyBase);
  push(explicitBase);
  if (typeof window !== 'undefined') {
    push(window.__MWI_PIXEL_WORLD_ATLAS_BASE__);
  }
  for (const base of DEFAULT_ATLAS_BASE_URLS) {
    push(base);
  }
  return Object.freeze(candidates);
}

export function resolveAtlasBaseUrl(explicitBase?: string): string {
  return resolveAtlasBaseUrls(explicitBase)[0] ?? DEFAULT_ATLAS_BASE_URL;
}

class AtlasRequestTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AtlasRequestTimeoutError';
  }
}

function gmRequest<T>(
  url: string,
  responseType: 'blob' | 'text',
  timeoutMs = ATLAS_FETCH_TIMEOUT_MS,
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof GM_xmlhttpRequest !== 'function') {
      reject(new Error('GM_xmlhttpRequest unavailable'));
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url,
      responseType,
      timeout: timeoutMs,
      onload(res) {
        if (res.status >= 200 && res.status < 300) {
          if (responseType === 'text') {
            resolve((res.responseText ?? String(res.response ?? '')) as T);
          } else {
            resolve(res.response as T);
          }
        } else {
          reject(new Error(`GM_xmlhttpRequest HTTP ${res.status} for ${url}`));
        }
      },
      onerror(err) {
        reject(err instanceof Error ? err : new Error(`GM_xmlhttpRequest failed for ${url}`));
      },
      ontimeout() {
        reject(new AtlasRequestTimeoutError(`GM_xmlhttpRequest timeout (${timeoutMs}ms) for ${url}`));
      },
    });
  });
}

async function fetchWithTimeout(url: string, timeoutMs = ATLAS_FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  if (controller) {
    timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
  }
  try {
    const resp = await fetch(url, {
      cache: 'no-cache',
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} loading ${url}`);
    }
    return resp;
  } catch (err) {
    if (controller?.signal.aborted) {
      throw new AtlasRequestTimeoutError(`fetch timeout (${timeoutMs}ms) for ${url}`);
    }
    throw err;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

async function fetchTextSafe(url: string, timeoutMs = ATLAS_FETCH_TIMEOUT_MS): Promise<string> {
  if (typeof GM_xmlhttpRequest === 'function') {
    try {
      return await gmRequest<string>(url, 'text', timeoutMs);
    } catch (err) {
      if (err instanceof AtlasRequestTimeoutError) {
        throw err;
      }
      // Fall through to fetch
    }
  }
  const resp = await fetchWithTimeout(url, timeoutMs);
  return resp.text();
}

async function fetchBlobSafe(url: string, timeoutMs = ATLAS_FETCH_TIMEOUT_MS): Promise<Blob> {
  if (typeof GM_xmlhttpRequest === 'function') {
    try {
      const blob = await gmRequest<Blob>(url, 'blob', timeoutMs);
      if (blob && blob.size > 0) return blob;
    } catch (err) {
      if (err instanceof AtlasRequestTimeoutError) {
        throw err;
      }
      // Fall through to fetch
    }
  }
  const resp = await fetchWithTimeout(url, timeoutMs);
  return resp.blob();
}

async function decodeImageBlob(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Fall back to HTMLImageElement
    }
  }
  if (typeof Image !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }
  throw new Error('No image decoder available (createImageBitmap / Image missing)');
}

export function openAtlasDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(ITEM_PIXELS_STORE)) {
          db.createObjectStore(ITEM_PIXELS_STORE, { keyPath: 'slug' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openAtlasDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(storeName)) { db.close(); resolve(null); return; }
      const req = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
      req.onsuccess = () => { db.close(); resolve((req.result as T | undefined) ?? null); };
      req.onerror = () => { db.close(); resolve(null); };
    } catch { db.close(); resolve(null); }
  });
}

export async function idbPut(storeName: string, record: unknown): Promise<void> {
  const db = await openAtlasDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(storeName)) { db.close(); resolve(); return; }
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    } catch { db.close(); resolve(); }
  });
}

export interface AtlasCacheOptions {
  baseUrl?: string;
  timeoutMs?: number;
}

export interface GpuTextureDeletable {
  deleteTexture(texture: WebGLTexture | null): void;
}

export class AtlasCache {
  private readonly baseUrlOverride?: string;
  private readonly timeoutMs: number;
  private readonly memoryCache = new Map<string, LoadedAtlas>();
  private readonly gpuTextures = new Map<string, WebGLTexture>();
  private readonly inflight = new Map<string, Promise<LoadedAtlas>>();

  private stickyBaseUrl: string | null = null;
  private lastLoadSource: AtlasLoadSource | null = null;
  private deletedTextureCount = 0;
  private idbHits = 0;
  private networkLoads = 0;

  constructor(options?: AtlasCacheOptions) {
    this.baseUrlOverride = options?.baseUrl;
    this.timeoutMs =
      typeof options?.timeoutMs === 'number' && options.timeoutMs > 0
        ? options.timeoutMs
        : ATLAS_FETCH_TIMEOUT_MS;
  }

  public getBaseUrl(): string {
    return this.getCandidateBaseUrls()[0] ?? DEFAULT_ATLAS_BASE_URL;
  }

  public getCandidateBaseUrls(): readonly string[] {
    return resolveAtlasBaseUrls(this.baseUrlOverride, this.stickyBaseUrl);
  }

  public getStickyBaseUrl(): string | null {
    return this.stickyBaseUrl;
  }

  public getDiagnostics(): AtlasCacheDiagnostics {
    return Object.freeze({
      lastLoadSource: this.lastLoadSource,
      loadedScenes: Object.freeze([...this.memoryCache.keys()]),
      activeGpuScenes: Object.freeze([...this.gpuTextures.keys()]),
      deletedTextureCount: this.deletedTextureCount,
      idbHits: this.idbHits,
      networkLoads: this.networkLoads,
      stickyBaseUrl: this.stickyBaseUrl,
    });
  }

  public async loadAtlas(sceneId: string, options?: AtlasLoadOptions): Promise<LoadedAtlas> {
    const cached = this.memoryCache.get(sceneId);
    if (cached && isManifestCompatible(sceneId, cached.manifest, options)) {
      this.lastLoadSource = 'memory';
      return cached;
    }

    const existing = this.inflight.get(sceneId);
    if (existing) return existing;

    const promise = this.loadAtlasInternal(sceneId, options).finally(() => {
      this.inflight.delete(sceneId);
    });
    this.inflight.set(sceneId, promise);
    return promise;
  }

  private async loadAtlasInternal(
    sceneId: string,
    options?: AtlasLoadOptions,
  ): Promise<LoadedAtlas> {
    const expectedVersion = getExpectedAtlasVersion(sceneId, options);
    const cacheKey = `${sceneId}:v${expectedVersion}`;

    // 1. Check IndexedDB binary cache first (validate schema version + required frames)
    const idbRecord = await idbGet<StoredAtlasRecord>(IDB_STORE, cacheKey);
    if (
      idbRecord &&
      idbRecord.blob &&
      isManifestCompatible(sceneId, idbRecord.manifest, options)
    ) {
      try {
        const image = await decodeImageBlob(idbRecord.blob);
        const loaded: LoadedAtlas = {
          sceneId,
          manifest: idbRecord.manifest,
          image,
          source: 'idb',
        };
        this.memoryCache.set(sceneId, loaded);
        this.lastLoadSource = 'idb';
        this.idbHits += 1;
        return loaded;
      } catch {
        // Corrupt cached blob -> fall back to network
      }
    }

    // 2. Multi-CDN network fetch via GM_xmlhttpRequest / fetch with per-request timeout & sticky winner
    const candidates = this.getCandidateBaseUrls();
    const errors: string[] = [];

    for (const base of candidates) {
      try {
        const jsonUrl = `${base}/${sceneId}.json?v=${expectedVersion}`;
        const jsonText = await fetchTextSafe(jsonUrl, this.timeoutMs);
        const manifest = JSON.parse(jsonText) as AtlasManifest;
        if (!manifest || typeof manifest !== 'object' || !manifest.frames) {
          throw new Error(`Invalid manifest JSON from ${jsonUrl}`);
        }
        const imgFile = manifest.image || `${sceneId}.webp`;
        const imgUrl = `${base}/${imgFile}?v=${expectedVersion}`;
        const blob = await fetchBlobSafe(imgUrl, this.timeoutMs);
        const image = await decodeImageBlob(blob);

        // Remember fastest working CDN for subsequent loads in this session
        this.stickyBaseUrl = base;

        // Store binary blob + manifest in IndexedDB under versioned key
        await idbPut(IDB_STORE, {
          key: cacheKey,
          sceneId,
          manifest,
          blob,
          cachedAt: Date.now(),
        });

        const loaded: LoadedAtlas = {
          sceneId,
          manifest,
          image,
          source: 'network',
        };
        this.memoryCache.set(sceneId, loaded);
        this.lastLoadSource = 'network';
        this.networkLoads += 1;
        return loaded;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${base} -> ${msg}`);
      }
    }

    throw new Error(
      `Failed to load atlas "${sceneId}" from all ${candidates.length} CDN(s): ${errors.join(' | ')}`,
    );
  }

  /**
   * Uploads (or reuses) a pixel-crisp GL_NEAREST WebGL2 texture for the scene.
   */
  public getOrCreateWebGLTexture(
    gl: WebGL2RenderingContext,
    atlas: LoadedAtlas,
  ): WebGLTexture | null {
    const existing = this.gpuTextures.get(atlas.sceneId);
    if (existing) return existing;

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
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      atlas.image,
    );
    gl.bindTexture(gl.TEXTURE_2D, null);

    this.gpuTextures.set(atlas.sceneId, tex);
    return tex;
  }

  /**
   * Register a GPU texture externally (useful for unit testing eviction).
   */
  public registerGpuTexture(sceneId: string, texture: WebGLTexture): void {
    this.gpuTextures.set(sceneId, texture);
  }

  /**
   * Explicitly evicts and calls `gl.deleteTexture` on a scene's GPU texture
   * and closes its decoded ImageBitmap to prevent VRAM/RAM leaks.
   */
  public evictScene(gl: GpuTextureDeletable | null, sceneId: string): boolean {
    let evicted = false;
    const tex = this.gpuTextures.get(sceneId);
    if (tex) {
      if (gl) {
        gl.deleteTexture(tex);
      }
      this.gpuTextures.delete(sceneId);
      this.deletedTextureCount += 1;
      evicted = true;
    }

    const mem = this.memoryCache.get(sceneId);
    if (mem) {
      if (typeof ImageBitmap !== 'undefined' && mem.image instanceof ImageBitmap) {
        try {
          mem.image.close();
        } catch {
          // Ignore close errors
        }
      }
      this.memoryCache.delete(sceneId);
      evicted = true;
    }
    return evicted;
  }

  /**
   * Evicts all cached GPU textures & decoded bitmaps EXCEPT `keepSceneIds`.
   * Called automatically on every scene switch.
   */
  public evictExcept(
    gl: GpuTextureDeletable | null,
    keepSceneIds: string | readonly string[] | null,
  ): number {
    const toEvict = new Set<string>([
      ...this.gpuTextures.keys(),
      ...this.memoryCache.keys(),
    ]);
    if (typeof keepSceneIds === 'string') {
      toEvict.delete(keepSceneIds);
    } else if (Array.isArray(keepSceneIds)) {
      for (const id of keepSceneIds) {
        toEvict.delete(id);
      }
    }
    let count = 0;
    for (const id of toEvict) {
      if (this.evictScene(gl, id)) {
        count += 1;
      }
    }
    return count;
  }

  public disposeAll(gl: GpuTextureDeletable | null): void {
    this.evictExcept(gl, null);
  }
}
