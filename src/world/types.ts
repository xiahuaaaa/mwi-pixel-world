import { getGameLang, type GameLang } from '../core/i18n.ts';
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type {
  AppearanceMode,
  BuffLayoutMode,
  PresentationMode,
  WorldMode,
} from '../core/storage.ts';

export type EngineLayoutMode = 'integer' | 'external';

/**
 * Core rendering engine interface for the panoramic Pixel World canvas.
 */
export interface PixelWorldEngine {
  mount(canvas: HTMLCanvasElement): void;
  setState(state: MirrorState): void;
  switchScene?(zone: IslandZone, pin?: boolean): void;
  followLive?(): void;
  getActiveScene?(): IslandZone;
  getPinnedScene?(): IslandZone | null;
  setSceneChangeHandler?(
    handler: ((zone: IslandZone, pinned: IslandZone | null) => void) | null,
  ): void;
  setTargetFps?(fps: number): void;
  getTargetFps?(): number;
  setViewportVisible?(visible: boolean): void;
  setLayoutMode?(mode: EngineLayoutMode): void;
  setAppearanceMode?(mode: AppearanceMode): void;
  getAppearanceMode?(): AppearanceMode;
  syncLayout?(): void;
  start(): void;
  stop(): void;
  destroy(): void;
}

export type PixelWorldRenderer = PixelWorldEngine;

export interface ZoneMeta {
  id: IslandZone;
  labelEn: string;
  labelCn: string;
  accent: string;
  /** Normalized logical anchor coordinates (0..1) on the 640x360 island canvas */
  nx: number;
  ny: number;
}

export const ISLAND_ZONES: readonly ZoneMeta[] = [
  {
    id: 'milking',
    labelEn: 'Pasture',
    labelCn: '神圣牧场',
    accent: '#8ad4ff',
    nx: 98 / 640,
    ny: 210 / 360,
  },
  {
    id: 'foraging',
    labelEn: 'Garden',
    labelCn: '星光花圃',
    accent: '#9ef58c',
    nx: 126 / 640,
    ny: 152 / 360,
  },
  {
    id: 'woodcutting',
    labelEn: 'Grove',
    labelCn: '远古林地',
    accent: '#5be095',
    nx: 196 / 640,
    ny: 122 / 360,
  },
  {
    id: 'cheesesmithing',
    labelEn: 'Forge',
    labelCn: '奶酪铁砧',
    accent: '#ffad5c',
    nx: 272 / 640,
    ny: 112 / 360,
  },
  {
    id: 'crafting',
    labelEn: 'Bench',
    labelCn: '制作工台',
    accent: '#e6c27a',
    nx: 346 / 640,
    ny: 112 / 360,
  },
  {
    id: 'tailoring',
    labelEn: 'Loom',
    labelCn: '缝纫纺车',
    accent: '#ff9ed2',
    nx: 420 / 640,
    ny: 118 / 360,
  },
  {
    id: 'cooking',
    labelEn: 'Hearth',
    labelCn: '像素灶台',
    accent: '#ff8a5b',
    nx: 218 / 640,
    ny: 178 / 360,
  },
  {
    id: 'brewing',
    labelEn: 'Tea Kiln',
    labelCn: '冲泡茶炉',
    accent: '#7ce8d0',
    nx: 258 / 640,
    ny: 242 / 360,
  },
  {
    id: 'alchemy',
    labelEn: 'Cauldron',
    labelCn: '炼金坩埚',
    accent: '#b48cff',
    nx: 396 / 640,
    ny: 178 / 360,
  },
  {
    id: 'enhancing',
    labelEn: 'Altar',
    labelCn: '强化祭坛',
    accent: '#7efce0',
    nx: 464 / 640,
    ny: 174 / 360,
  },
  {
    id: 'labyrinth',
    labelEn: 'Labyrinth',
    labelCn: '迷宫石门',
    accent: '#c792ff',
    nx: 502 / 640,
    ny: 136 / 360,
  },
  {
    id: 'combat',
    labelEn: 'Boss Arena',
    labelCn: 'Boss 战阵',
    accent: '#ff6b9d',
    nx: 542 / 640,
    ny: 210 / 360,
  },
  {
    id: 'market',
    labelEn: 'Market',
    labelCn: '银河交易所',
    accent: '#f5c96b',
    nx: 366 / 640,
    ny: 246 / 360,
  },
] as const;

export const ZONE_MAP: Readonly<Record<IslandZone, ZoneMeta>> = {
  milking: ISLAND_ZONES[0],
  foraging: ISLAND_ZONES[1],
  woodcutting: ISLAND_ZONES[2],
  cheesesmithing: ISLAND_ZONES[3],
  crafting: ISLAND_ZONES[4],
  tailoring: ISLAND_ZONES[5],
  cooking: ISLAND_ZONES[6],
  brewing: ISLAND_ZONES[7],
  alchemy: ISLAND_ZONES[8],
  enhancing: ISLAND_ZONES[9],
  labyrinth: ISLAND_ZONES[10],
  combat: ISLAND_ZONES[11],
  market: ISLAND_ZONES[12],
  idle: {
    id: 'idle',
    labelEn: 'Idle Camp',
    labelCn: '星光营地',
    accent: '#7ec8ff',
    nx: 314 / 640,
    ny: 198 / 360,
  },
};

export function getZoneLabel(zone: IslandZone, lang: GameLang = getGameLang()): string {
  const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
  return lang === 'zh' ? meta.labelCn : meta.labelEn;
}

export interface WorldShellCallbacks {
  onModeChange: (mode: WorldMode) => void;
  onPresentationModeChange?: (mode: PresentationMode) => void;
  onBannerOpacityChange?: (opacity: number) => void;
  onCompactHudChange?: (compactHud: boolean) => void;
  onBuffModeChange?: (mode: BuffLayoutMode) => void;
  onAppearanceModeChange?: (mode: AppearanceMode) => void;
}
