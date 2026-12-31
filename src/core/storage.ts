export type WorldMode = 'fullscreen' | 'halfscreen';
export type PresentationMode = 'banner' | 'fullscreen' | 'off';
export type AppearanceMode = 'equipment' | 'cosmetic';
export type BuffLayoutMode = 'collapsed' | 'docked' | 'native';

export const BUFF_LAYOUT_MODES: readonly BuffLayoutMode[] = ['collapsed', 'docked', 'native'] as const;
export const BANNER_OPACITY_STEPS = [0.7, 0.45, 1, 0] as const;

export interface UserPreferences {
  mode: PresentationMode;
  bannerOpacity: number;
  compactHud: boolean;
  buffMode: BuffLayoutMode;
  worldMode: WorldMode;
  appearanceMode: AppearanceMode;
  fps: number;
}

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface GmStorageApi {
  getValue?: (key: string, defaultValue?: string) => string | undefined;
  setValue?: (key: string, value: string) => void;
}

export const STORAGE_KEY = 'mwi_pixel_world_prefs_v1';

/** Strict compliance redline: GM_setValue payload must stay strictly under 30 KB. */
export const MAX_GM_STORAGE_BYTES = 28 * 1024;

export function getUtf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).byteLength;
  }
  return value.length * 2;
}

export const DEFAULT_PREFERENCES: Readonly<UserPreferences> = Object.freeze({
  mode: 'banner',
  bannerOpacity: 0.7,
  compactHud: true,
  buffMode: 'collapsed',
  worldMode: 'fullscreen',
  appearanceMode: 'equipment',
  fps: 60,
});

export function cycleBuffLayoutMode(current: BuffLayoutMode): BuffLayoutMode {
  const idx = BUFF_LAYOUT_MODES.indexOf(current);
  return BUFF_LAYOUT_MODES[(idx + 1) % BUFF_LAYOUT_MODES.length];
}

const MIN_FPS = 12;
const MAX_FPS = 60;

export function normalizeBannerOpacity(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(Math.min(1, Math.max(0, value)) * 100) / 100;
  }
  return DEFAULT_PREFERENCES.bannerOpacity;
}

export function cycleBannerOpacityValue(
  currentOpacity: number,
  currentMode: PresentationMode = 'banner',
): { mode: PresentationMode; bannerOpacity: number } {
  const effectiveOpacity = currentMode === 'off' ? 0 : normalizeBannerOpacity(currentOpacity);
  let idx = BANNER_OPACITY_STEPS.findIndex((step) => Math.abs(step - effectiveOpacity) < 0.03);
  if (idx < 0) idx = 0;
  const nextOpacity = BANNER_OPACITY_STEPS[(idx + 1) % BANNER_OPACITY_STEPS.length];
  if (nextOpacity <= 0) {
    return { mode: 'off', bannerOpacity: 0 };
  }
  return {
    mode: currentMode === 'fullscreen' ? 'fullscreen' : 'banner',
    bannerOpacity: nextOpacity,
  };
}

export function normalizePreferences(
  raw: Partial<UserPreferences> | null | undefined,
): UserPreferences {
  const mode: PresentationMode =
    raw?.mode === 'banner' || raw?.mode === 'fullscreen' || raw?.mode === 'off'
      ? raw.mode
      : DEFAULT_PREFERENCES.mode;

  const bannerOpacity = normalizeBannerOpacity(raw?.bannerOpacity);

  const buffMode: BuffLayoutMode =
    raw?.buffMode === 'docked' || raw?.buffMode === 'collapsed' || raw?.buffMode === 'native'
      ? raw.buffMode
      : typeof raw?.compactHud === 'boolean'
        ? raw.compactHud
          ? 'collapsed'
          : 'native'
        : DEFAULT_PREFERENCES.buffMode;

  const compactHud = buffMode !== 'native';

  const worldMode: WorldMode =
    raw?.worldMode === 'halfscreen' || raw?.worldMode === 'fullscreen'
      ? raw.worldMode
      : DEFAULT_PREFERENCES.worldMode;

  const appearanceMode: AppearanceMode =
    raw?.appearanceMode === 'cosmetic' || raw?.appearanceMode === 'equipment'
      ? raw.appearanceMode
      : DEFAULT_PREFERENCES.appearanceMode;

  let fps = DEFAULT_PREFERENCES.fps;
  if (typeof raw?.fps === 'number' && Number.isFinite(raw.fps)) {
    fps = Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(raw.fps)));
  }

  return { mode, bannerOpacity, compactHud, buffMode, worldMode, appearanceMode, fps };
}

function createMemoryBackend(): StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    },
  };
}

declare const GM_getValue:
  | ((key: string, defaultValue?: string) => string | undefined)
  | undefined;
declare const GM_setValue: ((key: string, value: string) => void) | undefined;

export function createStorageAdapter(options?: {
  gm?: GmStorageApi;
  localStorage?: StorageBackend | null;
}): StorageBackend {
  const gmGet =
    options?.gm?.getValue ??
    (typeof GM_getValue === 'function' ? GM_getValue : undefined);
  const gmSet =
    options?.gm?.setValue ??
    (typeof GM_setValue === 'function' ? GM_setValue : undefined);

  if (typeof gmGet === 'function' && typeof gmSet === 'function') {
    return {
      getItem(key: string): string | null {
        try {
          const val = gmGet(key);
          return typeof val === 'string' ? val : null;
        } catch {
          return null;
        }
      },
      setItem(key: string, value: string): void {
        if (getUtf8ByteLength(value) >= MAX_GM_STORAGE_BYTES) {
          return;
        }
        try {
          gmSet(key, value);
        } catch {
          // Ignore GM write failures
        }
      },
    };
  }

  const ls =
    options && 'localStorage' in options
      ? options.localStorage
      : typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? (globalThis.localStorage as StorageBackend)
        : null;

  if (ls) {
    try {
      const probeKey = '__mwi_pw_probe__';
      ls.setItem(probeKey, '1');
      if (ls.getItem(probeKey) === '1') {
        return {
          getItem(key: string): string | null {
            try {
              return ls.getItem(key);
            } catch {
              return null;
            }
          },
          setItem(key: string, value: string): void {
            try {
              ls.setItem(key, value);
            } catch {
              // Ignore quota/security errors
            }
          },
        };
      }
    } catch {
      // Fall through to in-memory storage
    }
  }

  return createMemoryBackend();
}

export function loadPreferences(
  backend: StorageBackend = createStorageAdapter(),
): UserPreferences {
  try {
    const raw = backend.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return normalizePreferences(parsed);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(
  prefs: Partial<UserPreferences>,
  backend: StorageBackend = createStorageAdapter(),
): UserPreferences {
  const current = loadPreferences(backend);
  const nextRaw: Partial<UserPreferences> = { ...current, ...prefs };
  if (prefs.buffMode === undefined && typeof prefs.compactHud === 'boolean') {
    nextRaw.buffMode = prefs.compactHud
      ? current.buffMode === 'native'
        ? 'collapsed'
        : current.buffMode
      : 'native';
  }
  const merged = normalizePreferences(nextRaw);
  try {
    backend.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore serialization/write errors
  }
  return merged;
}
