import { MwiStateMirror } from './core/state-mirror.ts';
import type { IslandZone, MirrorState } from './core/state-mirror.ts';
import {
  createStorageAdapter,
  loadPreferences,
  savePreferences,
} from './core/storage.ts';
import type { WorldMode } from './core/storage.ts';
import { IslandDioramaEngine } from './world/island-engine.ts';
import { PanoramicWorldShell } from './world/shell.ts';

declare const __MWI_PW_VERSION__: string;

export interface PixelWorldRuntimeApi {
  version: string;
  openWorld: () => void;
  closeWorld: () => void;
  toggleWorld: () => boolean;
  setMode: (mode: WorldMode) => void;
  getState: () => MirrorState;
  setMockState: (override: Partial<MirrorState> | null) => void;
  setZoneClickHandler: (handler: ((zone: IslandZone) => void) | null) => void;
}

declare global {
  interface Window {
    __MWI_PIXEL_WORLD__?: PixelWorldRuntimeApi;
  }
}

function bootstrap(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__MWI_PIXEL_WORLD__) return;

  const storage = createStorageAdapter();
  const prefs = loadPreferences(storage);

  const mirror = new MwiStateMirror({ pollIntervalMs: 500 });
  const engine = new IslandDioramaEngine(prefs.fps);

  let customZoneClickHandler: ((zone: IslandZone) => void) | null = null;
  engine.setZoneClickHandler((zone) => {
    if (customZoneClickHandler) {
      customZoneClickHandler(zone);
    }
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('mwi-pw:zone-click', { detail: { zone } }),
      );
    }
  });

  const shell = new PanoramicWorldShell(engine, prefs.worldMode, {
    onModeChange(mode) {
      savePreferences({ worldMode: mode }, storage);
    },
  });

  shell.mount();
  mirror.subscribe((state) => {
    shell.updateState(state);
  });
  mirror.start();

  window.__MWI_PIXEL_WORLD__ = {
    version: typeof __MWI_PW_VERSION__ === 'string' ? __MWI_PW_VERSION__ : '0.3.0',
    openWorld: () => shell.openWorld(),
    closeWorld: () => shell.close(),
    toggleWorld: () => shell.toggleWorld(),
    setMode: (mode) => shell.setMode(mode),
    getState: () => mirror.getState(),
    setMockState: (override) => mirror.setOverrideState(override),
    setZoneClickHandler: (handler) => {
      customZoneClickHandler = handler;
    },
  };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
}
