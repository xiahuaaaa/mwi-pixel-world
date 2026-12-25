import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type { WorldMode } from '../core/storage.ts';

/**
 * Core rendering engine interface for the panoramic Pixel World canvas.
 * Wave 1 ships StarterPixelWorldEngine; Wave 2 upgrades to full 16-bit diorama.
 */
export interface PixelWorldEngine {
  mount(canvas: HTMLCanvasElement): void;
  setState(state: MirrorState): void;
  setFps?(fps: number): void;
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
  /** Normalized logical anchor coordinates (0..1) on the 320x180 island canvas */
  nx: number;
  ny: number;
}

export const ISLAND_ZONES: readonly ZoneMeta[] = [
  {
    id: 'milking',
    labelEn: 'Milking',
    labelCn: '牧场',
    accent: '#9ee8ff',
    nx: 0.21,
    ny: 0.56,
  },
  {
    id: 'woodcutting',
    labelEn: 'Grove',
    labelCn: '林地',
    accent: '#7ee081',
    nx: 0.34,
    ny: 0.48,
  },
  {
    id: 'crafting',
    labelEn: 'Forge',
    labelCn: '工坊',
    accent: '#ffb36b',
    nx: 0.49,
    ny: 0.45,
  },
  {
    id: 'labyrinth',
    labelEn: 'Labyrinth',
    labelCn: '迷宫',
    accent: '#c792ff',
    nx: 0.64,
    ny: 0.48,
  },
  {
    id: 'combat',
    labelEn: 'Arena',
    labelCn: '星域',
    accent: '#ff6b8b',
    nx: 0.78,
    ny: 0.55,
  },
  {
    id: 'market',
    labelEn: 'Market',
    labelCn: '集市',
    accent: '#f5c96b',
    nx: 0.50,
    ny: 0.63,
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
    labelEn: 'Campfire',
    labelCn: '营地',
    accent: '#7ec8ff',
    nx: 0.50,
    ny: 0.55,
  },
};

export interface WorldShellCallbacks {
  onModeChange: (mode: WorldMode) => void;
  onSkinToggle: () => boolean;
  isSkinEnabled: () => boolean;
}
