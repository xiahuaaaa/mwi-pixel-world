import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type { WorldMode } from '../core/storage.ts';

/**
 * Core rendering engine interface for the panoramic Pixel World canvas.
 * Wave 1 shipped StarterPixelWorldEngine; Wave 2 upgrades to IslandDioramaEngine.
 */
export interface PixelWorldEngine {
  mount(canvas: HTMLCanvasElement): void;
  setState(state: MirrorState): void;
  setFps?(fps: number): void;
  setZoneClickHandler?(handler: ((zone: IslandZone) => void) | null): void;
  start(): void;
  stop(): void;
  destroy(): void;
}

/** Alias exported for Wave 2 renderer interoperability. */
export type PixelWorldRenderer = PixelWorldEngine;

export interface ZoneMeta {
  id: IslandZone;
  labelEn: string;
  labelCn: string;
  accent: string;
  /** Normalized logical anchor coordinates (0..1) on the 384x216 island canvas */
  nx: number;
  ny: number;
}

export const ISLAND_ZONES: readonly ZoneMeta[] = [
  {
    id: 'milking',
    labelEn: 'Pasture',
    labelCn: '神圣牧场',
    accent: '#8ad4ff',
    nx: 74 / 384,
    ny: 124 / 216,
  },
  {
    id: 'woodcutting',
    labelEn: 'Grove',
    labelCn: '远古林地',
    accent: '#7ee081',
    nx: 114 / 384,
    ny: 94 / 216,
  },
  {
    id: 'crafting',
    labelEn: 'Workshop',
    labelCn: '星光工坊',
    accent: '#ffb36b',
    nx: 192 / 384,
    ny: 86 / 216,
  },
  {
    id: 'labyrinth',
    labelEn: 'Labyrinth',
    labelCn: '迷宫石门',
    accent: '#c792ff',
    nx: 270 / 384,
    ny: 94 / 216,
  },
  {
    id: 'combat',
    labelEn: 'Dragon Rift',
    labelCn: '巨龙传送门',
    accent: '#ff6b9d',
    nx: 310 / 384,
    ny: 124 / 216,
  },
  {
    id: 'market',
    labelEn: 'Market',
    labelCn: '银河交易所',
    accent: '#f5c96b',
    nx: 192 / 384,
    ny: 148 / 216,
  },
] as const;

export const ZONE_MAP: Readonly<Record<IslandZone, ZoneMeta>> = {
  milking: ISLAND_ZONES[0],
  woodcutting: ISLAND_ZONES[1],
  crafting: ISLAND_ZONES[2],
  labyrinth: ISLAND_ZONES[3],
  combat: ISLAND_ZONES[4],
  market: ISLAND_ZONES[5],
  idle: {
    id: 'idle',
    labelEn: 'Starlit Plaza',
    labelCn: '星光广场',
    accent: '#7ec8ff',
    nx: 192 / 384,
    ny: 118 / 216,
  },
};

export function getZoneLabel(zone: IslandZone): string {
  const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
  return `${meta.labelCn} · ${meta.labelEn}`;
}

export interface WorldShellCallbacks {
  onModeChange: (mode: WorldMode) => void;
  onSkinToggle: () => boolean;
  isSkinEnabled: () => boolean;
}
