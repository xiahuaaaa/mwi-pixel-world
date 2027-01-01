import { MwiStateMirror } from './core/state-mirror.ts';
import type { CombatEvent, IslandZone, LabyrinthTelemetry, MirrorState } from './core/state-mirror.ts';
import {
  createStorageAdapter,
  loadPreferences,
  savePreferences,
} from './core/storage.ts';
import type {
  AppearanceMode,
  BuffLayoutMode,
  PresentationMode,
  WorldMode,
} from './core/storage.ts';
import { SceneManager, type EngineDiagnostics } from './scenes/scene-manager.ts';
import { PanoramicWorldShell } from './world/shell.ts';

declare const __MWI_PW_VERSION__: string;

export interface PixelWorldRuntimeApi {
  version: string;
  openWorld: () => void;
  closeWorld: () => void;
  toggleWorld: () => boolean;
  setPresentationMode: (mode: PresentationMode) => void;
  getPresentationMode: () => PresentationMode;
  setBannerOpacity: (opacity: number) => void;
  getBannerOpacity: () => number;
  cycleBannerOpacity: () => number;
  setCompactHud: (enabled: boolean) => void;
  getCompactHud: () => boolean;
  toggleCompactHud: () => boolean;
  setBuffMode: (mode: BuffLayoutMode) => void;
  getBuffMode: () => BuffLayoutMode;
  cycleBuffMode: () => BuffLayoutMode;
  setAppearanceMode: (mode: AppearanceMode) => void;
  getAppearanceMode: () => AppearanceMode;
  toggleAppearanceMode: () => AppearanceMode;
  openOverworld: () => void;
  closeOverworld: () => void;
  toggleOverworld: () => boolean;
  switchScene: (zone: IslandZone) => void;
  followLive: () => void;
  getPinnedScene: () => IslandZone | null;
  setMode: (mode: WorldMode) => void;
  getState: () => MirrorState;
  setMockState: (override: Partial<MirrorState> | null) => void;
  setMockLabyrinthState: (override: Partial<LabyrinthTelemetry> | null) => void;
  setDemoMode: (enabled: boolean) => void;
  pushCombatEvent: (
    event: Omit<CombatEvent, 'id' | 'timestamp'> & { timestamp?: number },
  ) => void;
  getDiagnostics: () => EngineDiagnostics;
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
  const engine = new SceneManager();

  const shell = new PanoramicWorldShell(
    engine,
    prefs.worldMode,
    {
      onModeChange(mode) {
        savePreferences({ worldMode: mode }, storage);
      },
      onPresentationModeChange(mode) {
        savePreferences({ mode }, storage);
      },
      onBannerOpacityChange(bannerOpacity) {
        savePreferences({ bannerOpacity }, storage);
      },
      onCompactHudChange(compactHud) {
        savePreferences({ compactHud }, storage);
      },
      onBuffModeChange(buffMode) {
        savePreferences({ buffMode }, storage);
      },
      onAppearanceModeChange(appearanceMode) {
        savePreferences({ appearanceMode }, storage);
      },
    },
    {
      presentationMode: prefs.mode,
      bannerOpacity: prefs.bannerOpacity,
      compactHud: prefs.compactHud,
      buffMode: prefs.buffMode,
      appearanceMode: prefs.appearanceMode,
    },
  );

  shell.mount();
  mirror.subscribe((state) => {
    shell.updateState(state);
  });
  mirror.start();

  window.__MWI_PIXEL_WORLD__ = {
    version: typeof __MWI_PW_VERSION__ === 'string' ? __MWI_PW_VERSION__ : '0.18.1',
    openWorld: () => shell.openWorld(),
    closeWorld: () => shell.close(),
    toggleWorld: () => shell.toggleWorld(),
    setPresentationMode: (mode) => shell.setPresentationMode(mode),
    getPresentationMode: () => shell.getPresentationMode(),
    setBannerOpacity: (opacity) => shell.setBannerOpacity(opacity),
    getBannerOpacity: () => shell.getBannerOpacity(),
    cycleBannerOpacity: () => shell.cycleBannerOpacity(),
    setCompactHud: (enabled) => shell.setCompactHud(enabled),
    getCompactHud: () => shell.getCompactHud(),
    toggleCompactHud: () => shell.toggleCompactHud(),
    setBuffMode: (mode) => shell.setBuffMode(mode),
    getBuffMode: () => shell.getBuffMode(),
    cycleBuffMode: () => shell.cycleBuffMode(),
    setAppearanceMode: (mode) => shell.setAppearanceMode(mode),
    getAppearanceMode: () => shell.getAppearanceMode(),
    toggleAppearanceMode: () => shell.toggleAppearanceMode(),
    openOverworld: () => shell.openOverworld(),
    closeOverworld: () => shell.closeOverworld(),
    toggleOverworld: () => shell.toggleOverworld(),
    switchScene: (zone) => {
      engine.switchScene(zone, true);
      shell.refreshHud();
    },
    followLive: () => {
      engine.followLive();
      shell.refreshHud();
    },
    getPinnedScene: () => engine.getPinnedScene(),
    setMode: (mode) => shell.setMode(mode),
    getState: () => mirror.getState(),
    setMockState: (override) => mirror.setOverrideState(override),
    setMockLabyrinthState: (override) => mirror.setMockLabyrinthState(override),
    setDemoMode: (enabled) => mirror.setDemoMode(enabled),
    pushCombatEvent: (event) => mirror.pushCombatEvent(event),
    getDiagnostics: () => engine.getDiagnostics(),
  };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
}
