import { getGameLang, isZhLang, t, type GameLang } from '../core/i18n.ts';
import {
  EMPTY_PERSONAL_BUFF_SNAPSHOT,
  formatPersonalBuffBoost,
  formatPersonalBuffDetailedCountdown,
  formatPersonalBuffName,
  formatPersonalBuffPillLabel,
  getActivePersonalBuffs,
  readPersonalBuffsSnapshot,
  type PersonalBuffSnapshot,
} from '../core/personal-buffs.ts';
import { MWI_SELECTORS, queryFirst } from '../core/selectors.ts';
import type { IslandZone, LabyrinthTelemetry, MirrorState } from '../core/state-mirror.ts';
import {
  DEFAULT_PREFERENCES,
  cycleBannerOpacityValue,
  cycleBuffLayoutMode,
  normalizeBannerOpacity,
  type AppearanceMode,
  type BuffLayoutMode,
  type PresentationMode,
  type WorldMode,
} from '../core/storage.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../render/webgl2-batcher.ts';
import { computeFormationSlots } from '../scenes/boss-arena.ts';
import { getCombatBiome } from '../scenes/combat-biomes.ts';
import { MiniOverworldDrawer } from '../scenes/mini-overworld.ts';
import { BANNER_TARGET_FPS, FULLSCREEN_TARGET_FPS } from '../scenes/scene-manager.ts';
import { resolveEffectiveSceneZone } from '../scenes/scene-registry.ts';
import {
  DESKTOP_BREAKPOINT_PX,
  computeBannerFraming,
  type BannerClearZone,
  type BannerFramingLayout,
} from './banner-framing.ts';
import { ZONE_MAP, getZoneLabel } from './types.ts';
import type { PixelWorldEngine, WorldShellCallbacks } from './types.ts';

const LABYRINTH_SKILL_ROOM_LABELS_ZH: Readonly<Partial<Record<IslandZone, string>>> = Object.freeze({
  milking: '挤奶房',
  foraging: '采摘房',
  woodcutting: '伐木房',
  cheesesmithing: '奶酪锻造房',
  crafting: '制作房',
  tailoring: '缝纫房',
  cooking: '烹饪房',
  brewing: '冲泡房',
  alchemy: '炼金房',
  enhancing: '强化房',
});

const LABYRINTH_SKILL_ROOM_LABELS_EN: Readonly<Partial<Record<IslandZone, string>>> = Object.freeze({
  milking: 'Milking Room',
  foraging: 'Foraging Room',
  woodcutting: 'Woodcutting Room',
  cheesesmithing: 'Cheesesmithing Room',
  crafting: 'Crafting Room',
  tailoring: 'Tailoring Room',
  cooking: 'Cooking Room',
  brewing: 'Brewing Room',
  alchemy: 'Alchemy Room',
  enhancing: 'Enhancing Room',
});

export function formatLabyrinthHudSummary(
  lab: LabyrinthTelemetry,
  lang: GameLang = getGameLang(),
): string {
  const floorTag = t(`迷宫 F${lab.floor}`, `Labyrinth F${lab.floor}`, lang);
  if (lab.roomType === 'combat') {
    const foe = lab.monsterName ?? lab.monsterId ?? t('迷宫怪物', 'Labyrinth Foe', lang);
    const lvl = lab.monsterLevel != null ? ` Lv.${lab.monsterLevel}` : '';
    const rem = lab.remainingSec != null ? ` · ${Math.max(0, Math.round(lab.remainingSec))}s` : '';
    return `${floorTag} · ${foe}${lvl}${rem}`;
  }
  if (lab.roomType === 'skilling') {
    const table = lang === 'zh' ? LABYRINTH_SKILL_ROOM_LABELS_ZH : LABYRINTH_SKILL_ROOM_LABELS_EN;
    const roomLabel = (lab.skillZone && table[lab.skillZone]) ?? t('技能房', 'Skill Room', lang);
    const pct = Math.round(lab.roomProgress * 100);
    const rem = lab.remainingSec != null ? ` · ${Math.max(0, Math.round(lab.remainingSec))}s` : '';
    return `${floorTag} · ${roomLabel} (${pct}%${rem})`;
  }
  if (lab.roomType === 'treasure') {
    return `${floorTag} · ${t('宝藏房', 'Treasure Room', lang)}`;
  }
  return `${floorTag} · ${t('传送层', 'Floor Exit', lang)} (→ F${lab.floor + 1})`;
}

export const formatLabyrinthActionLabel = formatLabyrinthHudSummary;

declare const GM_addStyle: ((css: string) => void) | undefined;

const SHELL_STYLE_ID = 'mwi-pw-shell-style';
const TOP_CONTROLS_ID = 'mwi-pw-top-controls';
const TOGGLE_BTN_ID = 'mwi-pw-toggle-btn';
const BUFF_PILL_ID = 'mwi-pw-buff-pill';
const PERSONAL_BUFF_PILL_ID = 'mwi-pw-personal-buff-pill';
const PERSONAL_BUFF_TOOLTIP_ID = 'mwi-pw-personal-buff-tooltip';
const PERSONAL_BUFF_VISIBLE_CLASS = 'mwi-pw-personal-buff-visible';
const PERSONAL_BUFF_TOOLTIP_OPEN_CLASS = 'mwi-pw-personal-buff-tooltip-open';
const OVERLAY_ID = 'mwi-pw-overlay';
const BANNER_UNDERLAY_ID = 'mwi-pw-banner-underlay';
const COMPACT_HUD_CLASS = 'mwi-pw-compact-hud';
const BUFF_DOCKED_CLASS = 'mwi-pw-buff-docked';
const BUFFS_EXPANDED_CLASS = 'mwi-pw-buffs-expanded';
const HUD_OVERLAP_CLASS = 'mwi-pw-hud-overlap';
const ACTIONS_AWAKE_CLASS = 'mwi-pw-actions-awake';
const OVERLAP_THRESHOLD_PX = 24;
const ACTIONS_AWAKE_TIMEOUT_MS = 4000;

export const BANNER_DBLCLICK_EXCLUDE_SELECTOR =
  'button, a, input, select, textarea, [role="button"], [class*="Header_myActions"], [class*="Header_communityBuffs"], [class*="Header_rightHeader"], [class*="Header_navLogoAndPlayerCount"], #mwi-pw-top-controls';

export interface BannerRectLike {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width?: number;
  height?: number;
}

/**
 * Pure guard for zero-interference double-click expansion on the ambient banner stage.
 * Returns true ONLY when (clientX, clientY) falls inside the banner viewport rect AND
 * the event target is NOT inside any interactive control or native MWI HUD region.
 */
export function isBannerStageDoubleClickTarget(
  target: EventTarget | null,
  clientX: number,
  clientY: number,
  viewportRect: BannerRectLike | null | undefined,
): boolean {
  if (!viewportRect) return false;
  const width = viewportRect.width ?? viewportRect.right - viewportRect.left;
  const height = viewportRect.height ?? viewportRect.bottom - viewportRect.top;
  if (width <= 0 || height <= 0) return false;
  if (
    clientX < viewportRect.left ||
    clientX > viewportRect.right ||
    clientY < viewportRect.top ||
    clientY > viewportRect.bottom
  ) {
    return false;
  }
  const el =
    target && typeof (target as Element).closest === 'function'
      ? (target as Element)
      : ((target as Node | null)?.parentElement ?? null);
  if (el && typeof el.closest === 'function' && el.closest(BANNER_DBLCLICK_EXCLUDE_SELECTOR)) {
    return false;
  }
  return true;
}

/**
 * Strictly scoped styles for the Pixel World ambient header underlay, non-destructive
 * HUD de-occlusion (v0.11.1), compact 28x28 expand trigger, and fullscreen overlay.
 * NOTE: `.mwi-pw-header-host` MUST NOT set `overflow: hidden` so native MWI
 * `[class*="QuestModal_questModalContainer"]` modals inside `Header_header` are never clipped.
 */
export const SHELL_CSS = /* css */ `
/* === MWI · Pixel World — Ambient Header Underlay & HUD De-Occlusion (v0.11.1) === */
.mwi-pw-header-host.mwi-pw-header-pos-rel {
  position: relative;
}

:where(.mwi-pw-header-host > :not(#${BANNER_UNDERLAY_ID}):not(#${TOP_CONTROLS_ID}):not(#${TOGGLE_BTN_ID}):not(#${BUFF_PILL_ID}):not([class*="QuestModal_"])) {
  position: relative;
  z-index: 1;
}

#${BANNER_UNDERLAY_ID} {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

#${BANNER_UNDERLAY_ID}.mwi-pw-banner-hidden {
  display: none;
}

.mwi-pw-banner-viewport {
  position: absolute;
  top: 0;
  bottom: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: var(--mwi-pw-banner-opacity, 0.7);
  transition: opacity 160ms ease, left 160ms ease, width 160ms ease;
}

.mwi-pw-banner-viewport.mwi-pw-banner-feather {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%);
}

.mwi-pw-banner-viewport > .mwi-pw-canvas {
  position: absolute;
  max-width: none;
  max-height: none;
  pointer-events: none;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* Localized edge-only scrim keeps center pixel sprites bright & crisp */
.mwi-pw-banner-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(7, 10, 22, 0.20) 0%,
    rgba(7, 10, 22, 0) 26%,
    rgba(7, 10, 22, 0) 74%,
    rgba(7, 10, 22, 0.24) 100%
  );
}

.mwi-pw-header-host:not(.${COMPACT_HUD_CLASS}) .mwi-pw-banner-scrim {
  background:
    linear-gradient(180deg, rgba(7, 10, 22, 0.34) 0%, rgba(7, 10, 22, 0.14) 50%, rgba(7, 10, 22, 0.38) 100%),
    radial-gradient(ellipse at center, rgba(7, 10, 22, 0.04) 0%, rgba(7, 10, 22, 0.32) 100%);
}

/* === Non-Destructive Compact HUD (Zero DOM Reparenting) === */
.mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_leftHeader"],
.mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_actionInfo"] {
  position: static;
}

#${TOP_CONTROLS_ID} {
  position: absolute;
  top: 6px;
  right: var(--mwi-pw-buff-right, 260px);
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  pointer-events: none;
}

#${BUFF_PILL_ID} {
  height: 24px;
  padding: 0 9px;
  display: none;
  align-items: center;
  gap: 4px;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  color: #e6ecff;
  background: rgba(9, 13, 28, 0.68);
  border: 1px solid rgba(126, 200, 255, 0.38);
  border-radius: 999px;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  pointer-events: auto;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.mwi-pw-header-host.${COMPACT_HUD_CLASS} #${BUFF_PILL_ID}.mwi-pw-buff-pill-visible {
  display: inline-flex;
}

.mwi-pw-header-host.${BUFF_DOCKED_CLASS} #${BUFF_PILL_ID} {
  display: none !important;
}

#${BUFF_PILL_ID}:hover,
#${BUFF_PILL_ID}:focus-visible,
.mwi-pw-header-host.${BUFFS_EXPANDED_CLASS} #${BUFF_PILL_ID} {
  background: rgba(24, 36, 72, 0.88);
  border-color: rgba(158, 216, 255, 0.82);
  box-shadow: 0 0 10px rgba(126, 200, 255, 0.42);
  outline: none;
}

#${PERSONAL_BUFF_PILL_ID} {
  order: -1;
  height: 24px;
  padding: 0 9px;
  display: none;
  align-items: center;
  gap: 4px;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #dff1ff;
  background: rgba(14, 34, 72, 0.78);
  border: 1px solid rgba(96, 185, 255, 0.62);
  border-radius: 999px;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35), 0 0 8px rgba(72, 168, 255, 0.22);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  pointer-events: auto;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.mwi-pw-header-host #${PERSONAL_BUFF_PILL_ID}.${PERSONAL_BUFF_VISIBLE_CLASS} {
  display: inline-flex;
}

#${PERSONAL_BUFF_PILL_ID}:hover,
#${PERSONAL_BUFF_PILL_ID}:focus-visible {
  background: rgba(22, 52, 108, 0.92);
  border-color: rgba(148, 218, 255, 0.92);
  box-shadow: 0 0 12px rgba(96, 185, 255, 0.52);
  outline: none;
}

#${PERSONAL_BUFF_TOOLTIP_ID} {
  position: absolute;
  top: 30px;
  left: 0;
  min-width: 224px;
  max-width: min(340px, 86vw);
  z-index: 7;
  display: none;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(8, 18, 42, 0.94);
  border: 1px solid rgba(96, 185, 255, 0.52);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.6);
  color: #e6f2ff;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  line-height: 1.35;
  pointer-events: none;
  text-align: left;
}

#${PERSONAL_BUFF_TOOLTIP_ID}.${PERSONAL_BUFF_TOOLTIP_OPEN_CLASS} {
  display: flex;
}

.mwi-pw-pb-title {
  font-size: 11px;
  font-weight: 700;
  color: #8fd4ff;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(96, 185, 255, 0.24);
  white-space: nowrap;
}

.mwi-pw-pb-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  white-space: nowrap;
}

.mwi-pw-pb-name {
  color: #e6f2ff;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mwi-pw-pb-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.mwi-pw-pb-boost {
  color: #7ee8ff;
  font-weight: 700;
}

.mwi-pw-pb-time {
  color: #ffd98a;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mwi-pw-pb-hint {
  color: #a9c6ec;
  font-size: 10px;
}

@media (min-width: 820px) {
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_leftHeader"] {
    justify-content: flex-start !important;
    gap: 6px;
    min-width: 0;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_navLogoAndPlayerCount"] {
    flex: 0 0 auto;
    width: auto;
    min-width: 0;
    margin-right: 6px;
    padding-right: 0;
    gap: 2px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_actionInfo"] {
    justify-content: flex-start !important;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_myActions"] {
    margin-left: 0 !important;
    margin-right: 0 !important;
    max-width: min(410px, 34vw);
    flex: 0 1 auto;
    align-self: center;
    padding: 4px 8px;
    border-radius: 8px;
    background: rgba(9, 13, 28, 0.56);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.22);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.32);
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: 34px;
    right: var(--mwi-pw-buff-right, 260px);
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px 8px;
    border-radius: 8px;
    background: rgba(9, 13, 28, 0.86);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1px solid rgba(126, 200, 255, 0.36);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-4px);
    transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFFS_EXPANDED_CLASS} [class*="Header_communityBuffs"],
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}:has(#${BUFF_PILL_ID}:hover) [class*="Header_communityBuffs"],
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}:has(#${BUFF_PILL_ID}:focus-visible) [class*="Header_communityBuffs"],
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"]:hover,
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"]:focus-within {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }

  /* v0.16.1: Docked below Header_myActions — always visible, non-occluding, zero DOM reparenting */
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_myActions"] {
    align-self: flex-start;
    margin-top: 6px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: var(--mwi-pw-buff-dock-top, 72px);
    left: var(--mwi-pw-buff-dock-left, 112px);
    right: auto;
    max-width: min(410px, 34vw);
    z-index: 6;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 3px;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(9, 13, 28, 0.62);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.28);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.34);
    overflow-x: auto;
    scrollbar-width: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    transform-origin: left top;
    transition: opacity 140ms ease, background 140ms ease;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"]::-webkit-scrollbar {
    display: none;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] > * {
    flex: 0 0 auto;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] svg,
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] img {
    width: 20px;
    height: 20px;
  }
}

@media (max-width: 819px) {
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_leftHeader"] {
    min-width: 0;
    max-width: 100%;
    align-items: flex-end;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_actionInfo"] {
    min-width: 0;
    max-width: 100%;
    justify-content: flex-end;
    gap: 2px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_myActions"] {
    max-width: 100%;
    padding: 2px 4px;
    border-radius: 6px;
    background: rgba(9, 13, 28, 0.56);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.2);
  }

  #${TOP_CONTROLS_ID} {
    top: 4px;
    left: 6px;
    right: auto;
  }

  #${BUFF_PILL_ID},
  #${PERSONAL_BUFF_PILL_ID} {
    height: 22px;
    padding: 0 7px;
    font-size: 10px;
  }

  #${TOGGLE_BTN_ID}:not(.mwi-pw-floating) {
    height: 22px;
    min-width: 24px;
    padding: 0 6px;
    font-size: 12px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: 30px;
    left: 6px;
    right: auto;
    max-width: calc(100vw - 12px);
    z-index: 6;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding: 4px 6px;
    border-radius: 8px;
    background: rgba(9, 13, 28, 0.90);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1px solid rgba(126, 200, 255, 0.38);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-4px);
    transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFFS_EXPANDED_CLASS} [class*="Header_communityBuffs"] {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: auto;
    bottom: 4px;
    left: 6px;
    right: auto;
    max-width: calc(100vw - 12px);
    z-index: 6;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 3px;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(9, 13, 28, 0.72);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.30);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.38);
    overflow-x: auto;
    scrollbar-width: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"]::-webkit-scrollbar {
    display: none;
  }
}

/* === Idle Auto-Fade with Hover / Focus / Tap Wake on Overlap (v0.11.1) === */
.mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_myActions"] {
  transition: opacity 160ms ease, background 160ms ease;
}

.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"] {
  opacity: 0.42;
  background: rgba(9, 13, 28, 0.34);
}

.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"]:hover,
.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"]:focus,
.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"]:focus-within,
.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS}.${ACTIONS_AWAKE_CLASS} [class*="Header_myActions"] {
  opacity: 1;
  background: rgba(9, 13, 28, 0.56);
}

#${TOGGLE_BTN_ID} {
  height: 24px;
  min-width: 26px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  line-height: 1;
  font-weight: 700;
  color: #e6ecff;
  background: rgba(9, 13, 28, 0.68);
  border: 1px solid rgba(126, 200, 255, 0.38);
  border-radius: 999px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

#${TOGGLE_BTN_ID}:hover,
#${TOGGLE_BTN_ID}:focus-visible {
  background: rgba(24, 36, 72, 0.88);
  border-color: rgba(158, 216, 255, 0.82);
  box-shadow: 0 0 10px rgba(126, 200, 255, 0.42);
  outline: none;
}

#${TOGGLE_BTN_ID}.mwi-pw-btn-off {
  opacity: 0.72;
  border-color: rgba(126, 150, 200, 0.45);
}

#${TOGGLE_BTN_ID}.mwi-pw-floating {
  position: fixed;
  bottom: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  padding: 0;
  z-index: 9998;
}

#${OVERLAY_ID} {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  background: #060813;
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.65);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-10px);
  transition: opacity 160ms ease, transform 160ms ease, height 180ms ease;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #e6ecff;
}

#${OVERLAY_ID}.mwi-pw-open {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}

#${OVERLAY_ID}.mwi-pw-mode-fullscreen {
  height: 100vh;
}

#${OVERLAY_ID}.mwi-pw-mode-halfscreen {
  height: 50vh;
  bottom: auto;
  border-bottom: 3px solid #3d4b80;
}

.mwi-pw-hud {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 14px;
  background: rgba(13, 17, 34, 0.86);
  border-bottom: 2px solid #3d4b80;
  box-shadow: inset 0 -2px 0 0 #232b4d;
  flex-wrap: wrap;
}

.mwi-pw-hud-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}

@media (max-width: 819px) {
  .mwi-pw-hud {
    padding: 6px 8px;
    gap: 6px;
  }
  .mwi-pw-status-chip {
    max-width: 100%;
    font-size: 11px;
  }
  .mwi-pw-hud-btn {
    padding: 3px 7px;
    font-size: 11px;
  }
  .mwi-pw-stage > .mwi-pw-canvas {
    max-width: 100vw;
    height: auto !important;
  }
}

.mwi-pw-brand {
  font-size: 13px;
  font-weight: 700;
  color: #7ec8ff;
  text-shadow: 1px 1px 0 #080a12;
  white-space: nowrap;
}

.mwi-pw-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  background: rgba(9, 12, 24, 0.9);
  border: 2px solid #2b355e;
  font-size: 12px;
  color: #e6ecff;
  max-width: min(720px, 60vw);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mwi-pw-status-dot {
  width: 8px;
  height: 8px;
  background: #7ec8ff;
  flex-shrink: 0;
}

.mwi-pw-hud-btn {
  padding: 4px 10px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  color: #e6ecff;
  background: #1a203c;
  border: 2px solid #3d4b80;
  border-radius: 0;
  box-shadow: inset 0 -2px 0 0 #232b4d;
  cursor: pointer;
  white-space: nowrap;
}

.mwi-pw-hud-btn:hover {
  background: #253059;
  border-color: #7ec8ff;
}

.mwi-pw-hud-btn-live {
  border-color: #46d991;
  color: #d6ffea;
  background: #143628;
}

.mwi-pw-hud-btn-live:hover {
  border-color: #7effbe;
  background: #1e4d3a;
}

.mwi-pw-hud-btn-close {
  border-color: #8f3d58;
  color: #ffd6e0;
}

.mwi-pw-hud-btn-close:hover {
  border-color: #ff6b8b;
  background: #471d2c;
}

.mwi-pw-stage {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #060813;
  overflow: hidden;
}

.mwi-pw-canvas {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: block;
}

.mwi-pw-combat-labels {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  overflow: hidden;
}

.mwi-pw-actor-tag {
  position: absolute;
  transform: translate(-50%, -100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.15;
  text-shadow: 1px 1px 0 #050712, -1px -1px 0 #050712, 1px -1px 0 #050712, -1px 1px 0 #050712;
}

.mwi-pw-actor-name {
  padding: 1px 6px;
  background: rgba(8, 11, 24, 0.78);
  border: 1px solid rgba(110, 148, 220, 0.45);
  color: #e6f2ff;
}

.mwi-pw-actor-tag.is-enemy .mwi-pw-actor-name {
  border-color: rgba(240, 102, 134, 0.52);
  color: #ffe2ea;
}

.mwi-pw-actor-tag.is-downed {
  opacity: 0.58;
}

.mwi-pw-actor-tag.is-downed .mwi-pw-actor-name {
  border-color: rgba(150, 158, 178, 0.45);
  color: #a8b0c4;
  text-decoration: line-through;
}

.mwi-pw-actor-cast {
  padding: 1px 5px;
  font-size: 11px;
  background: rgba(12, 42, 26, 0.88);
  border: 1px solid #3de085;
  color: #9effbe;
}

.mwi-pw-biome-banner {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 700;
  color: #dbe8ff;
  background: rgba(9, 12, 26, 0.84);
  border: 1px solid #3d528a;
  white-space: nowrap;
}

.mwi-pw-upcoming-card {
  position: absolute;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 440px;
  padding: 22px 26px;
  text-align: center;
  background: rgba(11, 14, 29, 0.9);
  border: 2px solid #4e63a8;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7), inset 0 0 0 2px #1c2444;
}

.mwi-pw-upcoming-badge {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
  color: #ffd166;
  background: rgba(56, 42, 16, 0.8);
  border: 1px solid #b58932;
}

.mwi-pw-upcoming-title {
  font-size: 20px;
  font-weight: 700;
  color: #e6ecff;
}

.mwi-pw-upcoming-desc {
  font-size: 12px;
  line-height: 1.5;
  color: #a6b4de;
}

.mwi-pw-overworld-backdrop {
  position: absolute;
  inset: 0;
  z-index: 6;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 56px 20px 20px 20px;
  background: rgba(5, 7, 17, 0.72);
  backdrop-filter: blur(2px);
}

.mwi-pw-overworld-backdrop.mwi-pw-overworld-open {
  display: flex;
}

.mwi-pw-overworld-panel {
  width: min(760px, 94vw);
  max-height: min(620px, 84vh);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  background: #0d1124;
  border: 2px solid #6ba6e8;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.82), inset 0 0 0 2px #1f284c;
  overflow-y: auto;
}

.mwi-pw-overworld-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 2px solid #25305a;
}

.mwi-pw-overworld-title {
  font-size: 15px;
  font-weight: 700;
  color: #8ad4ff;
  letter-spacing: 0.5px;
}

.mwi-pw-overworld-sub {
  margin-top: 3px;
  font-size: 11px;
  color: #9aa8d4;
}

.mwi-pw-overworld-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 8px;
}

.mwi-pw-region-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 11px;
  text-align: left;
  font-family: inherit;
  color: #dbe4ff;
  background: #141a33;
  border: 2px solid #2b3763;
  cursor: pointer;
}

.mwi-pw-region-card:hover {
  background: #1c2447;
  border-color: #7ec8ff;
}

.mwi-pw-region-card.mwi-pw-region-active {
  background: linear-gradient(180deg, #1b2242 0%, #12172e 100%);
  border-color: #36477a;
}

.mwi-pw-region-card.mwi-pw-region-live {
  background: linear-gradient(180deg, #15382c 0%, #102026 100%);
  border-color: #46d991;
  box-shadow: 0 0 12px rgba(70, 217, 145, 0.28);
}

.mwi-pw-region-card.mwi-pw-region-preview {
  background: linear-gradient(180deg, #2b1d4e 0%, #171734 100%);
  border-color: #c792ff;
  box-shadow: 0 0 12px rgba(199, 146, 255, 0.28);
}

.mwi-pw-region-card.mwi-pw-region-selected {
  border-color: #7ec8ff;
  box-shadow: inset 0 0 0 1px #7ec8ff;
}

.mwi-pw-region-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.mwi-pw-region-name {
  font-size: 12px;
  font-weight: 700;
  color: #eef3ff;
}

.mwi-pw-region-badge {
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.mwi-pw-badge-active {
  color: #dbe6ff;
  background: #253363;
  border: 1px solid #4860a8;
}

.mwi-pw-badge-live {
  color: #0b2418;
  background: #52e89d;
}

.mwi-pw-badge-preview {
  color: #1a102e;
  background: #cfa2ff;
}

.mwi-pw-region-desc {
  font-size: 11px;
  color: #98a6d4;
}
`;

function injectShellStyle(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(SHELL_STYLE_ID)) return;

  if (typeof GM_addStyle === 'function') {
    try {
      GM_addStyle(SHELL_CSS);
      return;
    } catch {
      // Fall back to <style> element
    }
  }

  const style = document.createElement('style');
  style.id = SHELL_STYLE_ID;
  style.textContent = SHELL_CSS;
  (document.head ?? document.documentElement).appendChild(style);
}

export interface WorldShellInitialOptions {
  presentationMode?: PresentationMode;
  bannerOpacity?: number;
  compactHud?: boolean;
  buffMode?: BuffLayoutMode;
  appearanceMode?: AppearanceMode;
}

/**
 * Dual-Mode Presentation Shell (v0.11.0):
 * - Default `'banner'` mode: non-invasive ambient underlay inside MWI's Header_header
 *   with non-destructive HUD de-occlusion (progressive disclosure buffs, frosted docked action bar,
 *   dynamic Action Clear-Zone framing & localized edge scrim), 18 FPS pacing, and compact 28x28 expand trigger.
 * - `'fullscreen'` mode: full-featured 16:9 overlay reusing the EXACT SAME <canvas> + WebGL2 context at 60 FPS.
 * - `'off'` mode: hides banner & overlay with strict 0 rAF ticks, keeping only the unobtrusive 28x28 restore trigger.
 * Uses at most ONE MutationObserver across the entire userscript.
 */
export class PanoramicWorldShell {
  private readonly engine: PixelWorldEngine;
  private readonly callbacks: WorldShellCallbacks;
  private mode: WorldMode;
  private presentationMode: PresentationMode;
  private bannerOpacity: number;
  private compactHud: boolean;
  private buffMode: BuffLayoutMode;
  private appearanceMode: AppearanceMode;
  private buffsPinned = false;
  private buffsHovered = false;
  private buffHoverTimer: ReturnType<typeof setTimeout> | null = null;
  private hudOverlapping = false;
  private actionsAwake = false;
  private actionsAwakeTimer: ReturnType<typeof setTimeout> | null = null;
  private open = false;
  private bannerIntersecting = true;
  private lastBannerFraming: BannerFramingLayout | null = null;

  private headerHostEl: HTMLElement | null = null;
  private bannerUnderlayEl: HTMLDivElement | null = null;
  private bannerViewportEl: HTMLDivElement | null = null;
  private topControlsEl: HTMLDivElement | null = null;
  private toggleBtn: HTMLButtonElement | null = null;
  private buffPillEl: HTMLButtonElement | null = null;
  private personalBuffPillEl: HTMLButtonElement | null = null;
  private personalBuffTooltipEl: HTMLDivElement | null = null;
  private personalBuffSnapshot: PersonalBuffSnapshot = EMPTY_PERSONAL_BUFF_SNAPSHOT;
  private personalBuffHovered = false;
  private personalBuffTimer: ReturnType<typeof setInterval> | null = null;
  private boundBuffsEl: HTMLElement | null = null;
  private boundMyActionsEl: HTMLElement | null = null;
  private overlayEl: HTMLDivElement | null = null;
  private stageEl: HTMLDivElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private statusDotEl: HTMLSpanElement | null = null;
  private statusTextEl: HTMLSpanElement | null = null;
  private followLiveBtnEl: HTMLButtonElement | null = null;
  private overworldBtnEl: HTMLButtonElement | null = null;
  private appearanceBtnEl: HTMLButtonElement | null = null;
  private compactHudBtnEl: HTMLButtonElement | null = null;
  private opacityBtnEl: HTMLButtonElement | null = null;
  private modeBtnEl: HTMLButtonElement | null = null;
  private minimizeBtnEl: HTMLButtonElement | null = null;
  private offBtnEl: HTMLButtonElement | null = null;
  private combatLabelsEl: HTMLDivElement | null = null;
  private overworldDrawer: MiniOverworldDrawer | null = null;
  private mountObserver: MutationObserver | null = null;
  private headerResizeObserver: ResizeObserver | null = null;
  private headerIntersectionObserver: IntersectionObserver | null = null;
  private observerRafId: number | null = null;
  private framingRafId: number | null = null;
  private lastMirrorZone: IslandZone = 'idle';
  private lastState: MirrorState | null = null;
  private lastLang: GameLang = getGameLang();

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      if (this.overworldDrawer?.isOpen()) {
        this.overworldDrawer.close();
      } else if (this.presentationMode === 'fullscreen') {
        this.minimizeToBanner();
      } else if (this.isBuffsExpanded()) {
        this.setBuffsExpanded(false);
      }
    }
  };

  private readonly handleDocumentClick = (event: MouseEvent): void => {
    if (!this.buffsPinned) return;
    const target = event.target as Node | null;
    if (
      target &&
      (this.buffPillEl?.contains(target) ||
        this.personalBuffPillEl?.contains(target) ||
        this.boundBuffsEl?.contains(target))
    ) {
      return;
    }
    this.setBuffsExpanded(false);
  };

  private readonly handleBuffMouseEnter = (): void => {
    if (!this.isDesktopViewport() || !this.isCompactHudActive() || this.buffMode !== 'collapsed') {
      return;
    }
    if (this.buffHoverTimer !== null) {
      clearTimeout(this.buffHoverTimer);
      this.buffHoverTimer = null;
    }
    this.buffsHovered = true;
    this.syncBuffDisclosureClass();
  };

  private readonly handleBuffMouseLeave = (): void => {
    if (!this.isDesktopViewport()) return;
    if (this.buffHoverTimer !== null) {
      clearTimeout(this.buffHoverTimer);
    }
    this.buffHoverTimer = setTimeout(() => {
      this.buffHoverTimer = null;
      this.buffsHovered = false;
      this.syncBuffDisclosureClass();
    }, 180);
  };

  private readonly handleMyActionsWake = (): void => {
    if (!this.isCompactHudActive() || !this.hudOverlapping) return;
    this.wakeMyActions();
  };

  private readonly handleHeaderDblClick = (event: MouseEvent): void => {
    if (this.presentationMode !== 'banner') return;
    const viewportRect = this.bannerViewportEl?.getBoundingClientRect();
    if (isBannerStageDoubleClickTarget(event.target, event.clientX, event.clientY, viewportRect)) {
      this.setPresentationMode('fullscreen');
    }
  };

  constructor(
    engine: PixelWorldEngine,
    initialMode: WorldMode,
    callbacks: WorldShellCallbacks,
    options?: WorldShellInitialOptions,
  ) {
    this.engine = engine;
    this.mode = initialMode;
    this.callbacks = callbacks;
    this.presentationMode = options?.presentationMode ?? DEFAULT_PREFERENCES.mode;
    this.bannerOpacity = normalizeBannerOpacity(
      options?.bannerOpacity ?? DEFAULT_PREFERENCES.bannerOpacity,
    );
    this.buffMode =
      options?.buffMode === 'docked' ||
      options?.buffMode === 'collapsed' ||
      options?.buffMode === 'native'
        ? options.buffMode
        : typeof options?.compactHud === 'boolean'
          ? options.compactHud
            ? 'collapsed'
            : 'native'
          : DEFAULT_PREFERENCES.buffMode;
    this.compactHud = this.buffMode !== 'native';
    this.appearanceMode =
      options?.appearanceMode === 'cosmetic' ? 'cosmetic' : DEFAULT_PREFERENCES.appearanceMode;
    this.engine.setAppearanceMode?.(this.appearanceMode);
  }

  public mount(): void {
    if (typeof document === 'undefined') return;
    injectShellStyle();
    this.ensureOverlay();
    this.ensureHeaderBanner();
    this.ensureBuffPill();
    this.ensureToggleButton();
    this.ensurePersonalBuffPill();
    this.applyPresentationMode(this.presentationMode, false);
    this.syncHudControls();

    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('click', this.handleDocumentClick);

    // Single resilient MutationObserver with rAF coalescing (strictly <= 1 observer)
    if (typeof MutationObserver !== 'undefined' && !this.mountObserver) {
      this.mountObserver = new MutationObserver(() => {
        if (this.observerRafId !== null) return;
        const schedule =
          typeof requestAnimationFrame === 'function'
            ? requestAnimationFrame
            : (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 16) as unknown as number;
        this.observerRafId = schedule(() => {
          this.observerRafId = null;
          if (!this.headerHostEl?.isConnected || !document.getElementById(BANNER_UNDERLAY_ID)) {
            this.ensureHeaderBanner();
            if (this.presentationMode === 'banner') {
              this.attachCanvasToActiveHost();
              this.syncEnginePlayback();
            }
          }
          if (
            !document.getElementById(TOP_CONTROLS_ID) ||
            !document.getElementById(TOGGLE_BTN_ID) ||
            !document.getElementById(PERSONAL_BUFF_PILL_ID)
          ) {
            this.ensureBuffPill();
            this.ensureToggleButton();
            this.ensurePersonalBuffPill();
          } else {
            this.ensureBuffPill();
            this.ensurePersonalBuffPill();
          }
          this.syncCompactHudState();
        });
      });
      if (document.body) {
        this.mountObserver.observe(document.body, {
          childList: true,
          subtree: true,
        });
      }
    }
  }

  public isOpen(): boolean {
    return this.open;
  }

  public getMode(): WorldMode {
    return this.mode;
  }

  public getPresentationMode(): PresentationMode {
    return this.presentationMode;
  }

  public getBannerOpacity(): number {
    return this.bannerOpacity;
  }

  public getCompactHud(): boolean {
    return this.compactHud;
  }

  public getBuffMode(): BuffLayoutMode {
    return this.buffMode;
  }

  public setBuffMode(mode: BuffLayoutMode): void {
    const next: BuffLayoutMode =
      mode === 'docked' || mode === 'collapsed' || mode === 'native'
        ? mode
        : DEFAULT_PREFERENCES.buffMode;
    const prevCompact = this.compactHud;
    this.buffMode = next;
    this.compactHud = next !== 'native';
    if (next !== 'collapsed') {
      this.buffsPinned = false;
      this.buffsHovered = false;
    }
    this.syncCompactHudState();
    if (this.presentationMode === 'banner') {
      this.applyBannerFraming();
    }
    this.syncHudControls();
    if (prevCompact !== this.compactHud) {
      this.callbacks.onCompactHudChange?.(this.compactHud);
    }
    this.callbacks.onBuffModeChange?.(this.buffMode);
  }

  public cycleBuffMode(): BuffLayoutMode {
    this.setBuffMode(cycleBuffLayoutMode(this.buffMode));
    return this.buffMode;
  }

  public setCompactHud(enabled: boolean): void {
    const nextCompact = Boolean(enabled);
    const nextBuffMode: BuffLayoutMode = nextCompact
      ? this.buffMode === 'native'
        ? 'collapsed'
        : this.buffMode
      : 'native';
    this.setBuffMode(nextBuffMode);
  }

  public toggleCompactHud(): boolean {
    this.setCompactHud(!this.compactHud);
    return this.compactHud;
  }

  public getAppearanceMode(): AppearanceMode {
    return this.appearanceMode;
  }

  public setAppearanceMode(mode: AppearanceMode): void {
    const next: AppearanceMode = mode === 'cosmetic' ? 'cosmetic' : 'equipment';
    this.appearanceMode = next;
    this.engine.setAppearanceMode?.(next);
    this.syncHudControls();
    this.callbacks.onAppearanceModeChange?.(next);
  }

  public toggleAppearanceMode(): AppearanceMode {
    this.setAppearanceMode(this.appearanceMode === 'cosmetic' ? 'equipment' : 'cosmetic');
    return this.appearanceMode;
  }

  public isBuffsExpanded(): boolean {
    return this.isCompactHudActive() && (this.buffsPinned || this.buffsHovered);
  }

  public setBuffsExpanded(expanded: boolean): void {
    if (this.buffHoverTimer !== null) {
      clearTimeout(this.buffHoverTimer);
      this.buffHoverTimer = null;
    }
    this.buffsPinned = expanded && this.isCompactHudActive();
    if (!expanded) {
      this.buffsHovered = false;
    }
    this.syncBuffDisclosureClass();
  }

  public toggleBuffsExpanded(): boolean {
    const next = !this.buffsPinned;
    this.setBuffsExpanded(next);
    return this.isBuffsExpanded();
  }

  public getCanvas(): HTMLCanvasElement | null {
    return this.canvasEl;
  }

  public getLastBannerFraming(): BannerFramingLayout | null {
    return this.lastBannerFraming;
  }

  public isHudOverlapping(): boolean {
    return this.hudOverlapping;
  }

  public isActionsAwake(): boolean {
    return this.actionsAwake;
  }

  public wakeMyActions(durationMs = ACTIONS_AWAKE_TIMEOUT_MS): void {
    if (!this.isCompactHudActive() || !this.hudOverlapping) return;
    this.actionsAwake = true;
    this.headerHostEl?.classList.add(ACTIONS_AWAKE_CLASS);
    if (this.actionsAwakeTimer !== null) {
      clearTimeout(this.actionsAwakeTimer);
    }
    this.actionsAwakeTimer = setTimeout(() => {
      this.actionsAwakeTimer = null;
      this.actionsAwake = false;
      this.headerHostEl?.classList.remove(ACTIONS_AWAKE_CLASS);
    }, durationMs);
  }

  public setPresentationMode(nextMode: PresentationMode): void {
    this.applyPresentationMode(nextMode, true);
  }

  public setBannerOpacity(opacity: number): void {
    const normalized = normalizeBannerOpacity(opacity);
    this.bannerOpacity = normalized;
    this.applyBannerOpacityStyle();
    this.syncHudControls();
    this.callbacks.onBannerOpacityChange?.(normalized);
  }

  public cycleBannerOpacity(): number {
    const next = cycleBannerOpacityValue(this.bannerOpacity, this.presentationMode);
    this.bannerOpacity = next.bannerOpacity;
    this.applyBannerOpacityStyle();
    this.callbacks.onBannerOpacityChange?.(next.bannerOpacity);
    if (this.presentationMode !== 'fullscreen' && next.mode !== this.presentationMode) {
      this.applyPresentationMode(next.mode, true);
    } else {
      this.syncHudControls();
    }
    return this.bannerOpacity;
  }

  public openWorld(): void {
    this.applyPresentationMode('fullscreen', true);
  }

  public minimizeToBanner(): void {
    const targetMode: PresentationMode = this.bannerOpacity <= 0 ? 'off' : 'banner';
    this.applyPresentationMode(targetMode, true);
  }

  public turnOff(): void {
    this.applyPresentationMode('off', true);
  }

  public close(): void {
    this.minimizeToBanner();
  }

  public openOverworld(): void {
    if (this.presentationMode !== 'fullscreen') this.openWorld();
    this.overworldDrawer?.openDrawer();
  }

  public closeOverworld(): void {
    this.overworldDrawer?.close();
  }

  public toggleOverworld(): boolean {
    if (this.presentationMode !== 'fullscreen') this.openWorld();
    return this.overworldDrawer?.toggle() ?? false;
  }

  public toggleWorld(): boolean {
    if (this.presentationMode === 'fullscreen') {
      this.minimizeToBanner();
    } else {
      this.openWorld();
    }
    return this.open;
  }

  private handleCompactTriggerClick(): void {
    if (this.presentationMode === 'off') {
      if (this.bannerOpacity <= 0) {
        this.bannerOpacity = DEFAULT_PREFERENCES.bannerOpacity;
        this.applyBannerOpacityStyle();
        this.callbacks.onBannerOpacityChange?.(this.bannerOpacity);
      }
      this.applyPresentationMode('banner', true);
      return;
    }
    if (this.presentationMode === 'banner') {
      this.openWorld();
      return;
    }
    this.minimizeToBanner();
  }

  private applyPresentationMode(nextMode: PresentationMode, emitCallback: boolean): void {
    if (!this.overlayEl) this.ensureOverlay();
    this.ensureHeaderBanner();

    this.presentationMode = nextMode;
    this.open = nextMode === 'fullscreen';

    if (this.overlayEl) {
      this.overlayEl.classList.toggle('mwi-pw-open', this.open);
      this.overlayEl.setAttribute('aria-hidden', this.open ? 'false' : 'true');
    }
    if (!this.open) {
      this.overworldDrawer?.close();
    }
    if (this.bannerUnderlayEl) {
      this.bannerUnderlayEl.classList.toggle('mwi-pw-banner-hidden', nextMode !== 'banner');
    }

    this.applyBannerOpacityStyle();
    this.syncCompactHudState();
    this.syncPersonalBuffPill();
    this.attachCanvasToActiveHost();
    this.syncToggleButtonAppearance();
    this.syncHudControls();
    if (this.lastState) {
      this.syncCombatLabels(this.lastState, this.engine.getActiveScene?.() ?? this.lastState.zone);
    }
    this.syncEnginePlayback();

    if (emitCallback) {
      this.callbacks.onPresentationModeChange?.(nextMode);
    }
  }

  private attachCanvasToActiveHost(): void {
    const canvas = this.canvasEl;
    if (!canvas) return;

    if (this.presentationMode === 'fullscreen') {
      canvas.style.position = '';
      canvas.style.left = '';
      canvas.style.top = '';
      if (this.stageEl && canvas.parentElement !== this.stageEl) {
        if (this.combatLabelsEl && this.combatLabelsEl.parentElement === this.stageEl) {
          this.stageEl.insertBefore(canvas, this.combatLabelsEl);
        } else {
          this.stageEl.appendChild(canvas);
        }
      }
      this.engine.setLayoutMode?.('integer');
      this.engine.syncLayout?.();
      return;
    }

    if (this.presentationMode === 'banner' && this.bannerViewportEl) {
      if (canvas.parentElement !== this.bannerViewportEl) {
        this.bannerViewportEl.appendChild(canvas);
      }
      this.engine.setLayoutMode?.('external');
      this.applyBannerFraming();
    }
  }

  private applyBannerOpacityStyle(): void {
    if (this.bannerViewportEl) {
      this.bannerViewportEl.style.setProperty('--mwi-pw-banner-opacity', String(this.bannerOpacity));
      this.bannerViewportEl.style.opacity = String(this.bannerOpacity);
    }
  }

  public applyBannerFraming(): BannerFramingLayout | null {
    if (!this.headerHostEl || !this.bannerViewportEl || !this.canvasEl) return null;
    const rect = this.headerHostEl.getBoundingClientRect();
    const headerW = rect.width > 0 ? rect.width : this.headerHostEl.clientWidth;
    const headerH = rect.height > 0 ? rect.height : this.headerHostEl.clientHeight;
    if (headerW <= 0 || headerH <= 0) return null;

    let clearZone: BannerClearZone | undefined;
    let myActionsEl: HTMLElement | null = null;
    let actionRect: DOMRect | null = null;
    const rightHeader = queryFirst<HTMLElement>(
      MWI_SELECTORS.headerRightHeader,
      this.headerHostEl,
    );
    this.syncTopControlsOffset(rect, headerW, rightHeader);

    if (this.isCompactHudActive()) {
      myActionsEl = queryFirst<HTMLElement>(MWI_SELECTORS.headerMyActions, this.headerHostEl);
      this.ensureMyActionsBinding(myActionsEl);
      const margin = 8;
      if (myActionsEl) {
        actionRect = myActionsEl.getBoundingClientRect();
        let rightEdge = 0;
        if (this.buffMode === 'docked') {
          if (actionRect.width > 0) {
            const dockLeft = Math.max(8, Math.round(actionRect.left - rect.left));
            const dockTop = Math.max(
              0,
              Math.min(Math.round(headerH - 30), Math.round(actionRect.bottom - rect.top + 4)),
            );
            this.headerHostEl.style.setProperty('--mwi-pw-buff-dock-left', `${dockLeft}px`);
            this.headerHostEl.style.setProperty('--mwi-pw-buff-dock-top', `${dockTop}px`);
          }
          const buffsEl = queryFirst<HTMLElement>(
            MWI_SELECTORS.headerCommunityBuffs,
            this.headerHostEl,
          );
          const buffsRect = buffsEl?.getBoundingClientRect() ?? null;
          const actionRight = actionRect.width > 0 ? actionRect.right - rect.left : 0;
          const dockedBuffsRight = buffsRect && buffsRect.width > 0 ? buffsRect.right - rect.left : 0;
          const leftBound = Math.max(actionRight, dockedBuffsRight);
          rightEdge = leftBound > 0 ? leftBound + 12 : 0;
        } else {
          rightEdge = actionRect.width > 0 ? actionRect.right - rect.left + margin : 0;
        }
        const rightLimit =
          rightHeader && rightHeader.getBoundingClientRect().width > 0
            ? rightHeader.getBoundingClientRect().left - rect.left - margin
            : headerW;
        clearZone = {
          left: Math.max(0, rightEdge),
          right: Math.min(headerW, rightLimit),
        };
      }
    }

    const framing = computeBannerFraming(headerW, headerH, { clearZone });
    this.lastBannerFraming = framing;

    if (this.isCompactHudActive()) {
      let overlapPx = 0;
      if (actionRect && actionRect.width > 0) {
        const actionLeft = actionRect.left - rect.left;
        const actionRight = actionRect.right - rect.left;
        overlapPx = Math.max(
          0,
          Math.min(framing.viewportLeft + framing.viewportWidth, actionRight) -
            Math.max(framing.viewportLeft, actionLeft),
        );
      }
      const isOverlapping =
        Boolean(myActionsEl) && (!framing.clearZoneApplied || overlapPx > OVERLAP_THRESHOLD_PX);
      this.setHudOverlap(isOverlapping);
    } else {
      this.setHudOverlap(false);
    }

    this.bannerViewportEl.style.left = `${framing.viewportLeft}px`;
    this.bannerViewportEl.style.width = `${framing.viewportWidth}px`;
    this.bannerViewportEl.classList.toggle('mwi-pw-banner-feather', framing.edgeFeather);

    if (this.presentationMode === 'banner') {
      this.canvasEl.style.position = 'absolute';
      this.canvasEl.style.width = `${framing.canvasWidth}px`;
      this.canvasEl.style.height = `${framing.canvasHeight}px`;
      this.canvasEl.style.left = `${framing.canvasOffsetX}px`;
      this.canvasEl.style.top = `${framing.canvasOffsetY}px`;
    }
    return framing;
  }

  private syncEnginePlayback(): void {
    if (this.presentationMode === 'off') {
      this.engine.stop();
      return;
    }
    if (this.presentationMode === 'fullscreen') {
      this.engine.setTargetFps?.(FULLSCREEN_TARGET_FPS);
      this.engine.setViewportVisible?.(true);
      this.engine.start();
      return;
    }
    // Banner mode: 18 FPS + strict 0 rAF ticks when header is missing or out of viewport
    this.engine.setTargetFps?.(BANNER_TARGET_FPS);
    const hasBannerHost = Boolean(this.headerHostEl?.isConnected && this.bannerViewportEl);
    this.engine.setViewportVisible?.(hasBannerHost && this.bannerIntersecting);
    if (hasBannerHost && this.bannerIntersecting) {
      this.engine.start();
    } else {
      this.engine.stop();
    }
  }

  public setMode(mode: WorldMode): void {
    this.mode = mode;
    if (this.overlayEl) {
      this.overlayEl.classList.toggle(
        'mwi-pw-mode-fullscreen',
        mode === 'fullscreen',
      );
      this.overlayEl.classList.toggle(
        'mwi-pw-mode-halfscreen',
        mode === 'halfscreen',
      );
    }
    this.syncHudControls();
    this.callbacks.onModeChange(mode);
  }

  public updateState(state: MirrorState): void {
    this.lastMirrorZone = state.zone;
    this.lastState = state;
    const lang = getGameLang();
    if (lang !== this.lastLang) {
      this.lastLang = lang;
      this.syncHudControls();
    }
    if (state.personalBuffs) {
      this.updatePersonalBuffs(state.personalBuffs, state.updatedAt > 0 ? state.updatedAt : Date.now());
    } else if (this.personalBuffSnapshot.source !== 'none') {
      this.syncPersonalBuffPill(Date.now());
    }
    this.engine.setState(state);
    this.renderHud(state);
  }

  public updatePersonalBuffs(snapshot: PersonalBuffSnapshot, now = Date.now()): void {
    this.personalBuffSnapshot = snapshot;
    this.syncPersonalBuffPill(now);
  }

  public refreshHud(): void {
    const lang = getGameLang();
    if (lang !== this.lastLang) {
      this.lastLang = lang;
      this.syncHudControls();
      this.syncPersonalBuffPill(Date.now());
    }
    if (this.lastState) {
      this.renderHud(this.lastState);
    }
  }

  private renderHud(state: MirrorState): void {
    const activeScene = this.engine.getActiveScene?.() ?? state.zone;
    const pinnedScene = this.engine.getPinnedScene?.() ?? null;
    this.overworldDrawer?.setZones(activeScene, state.zone, pinnedScene);
    this.syncFollowLiveButton(pinnedScene);
    if (!this.statusTextEl || !this.statusDotEl) return;

    const meta = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
    const pct = Math.round(state.progress * 100);
    const countInfo =
      state.currentCount !== null
        ? state.maxCount !== null && state.maxCount > 0
          ? ` [${state.currentCount}/${state.maxCount}]`
          : ` [×${state.currentCount}]`
        : '';
    const monsterInfo =
      state.zone === 'combat' && state.monsterName && !state.actionName.includes(state.monsterName)
        ? ` · ⚔ ${state.monsterName}`
        : '';
    const liveEffectiveZone = resolveEffectiveSceneZone(state);
    const previewPrefix =
      pinnedScene !== null && pinnedScene !== liveEffectiveZone
        ? `[PREVIEW: ${getZoneLabel(pinnedScene)}] · LIVE: `
        : '';

    this.statusDotEl.style.backgroundColor = meta.accent;
    if (state.labyrinth?.active) {
      const labSummary = formatLabyrinthHudSummary(state.labyrinth);
      this.statusTextEl.textContent = `${previewPrefix}${state.characterName} · ${labSummary}`;
    } else {
      this.statusTextEl.textContent = `${previewPrefix}${state.characterName} · ${getZoneLabel(state.zone)} · ${state.actionName}${monsterInfo}${countInfo} (${pct}%)`;
    }
    this.syncCombatLabels(state, activeScene);
  }

  private syncCombatLabels(state: MirrorState, activeScene: IslandZone): void {
    const layer = this.combatLabelsEl;
    if (!layer) return;
    if (
      this.presentationMode !== 'fullscreen' ||
      activeScene !== 'combat' ||
      (state.combat.allies.length === 0 && state.combat.enemies.length === 0)
    ) {
      if (layer.childElementCount > 0) layer.textContent = '';
      layer.style.display = 'none';
      return;
    }

    layer.style.display = 'block';
    const frag = document.createDocumentFragment();
    const allySlots = computeFormationSlots(Math.max(1, state.combat.allies.length), 'ally');
    const enemySlots = computeFormationSlots(Math.max(1, state.combat.enemies.length), 'enemy');

    const addTag = (
      name: string,
      hp: number,
      maxHp: number,
      alive: boolean,
      isAlly: boolean,
      castName: string | null,
      slotX: number,
      slotY: number,
    ): void => {
      const tag = document.createElement('div');
      tag.className = `mwi-pw-actor-tag${isAlly ? '' : ' is-enemy'}${alive ? '' : ' is-downed'}`;
      tag.style.left = `${(slotX / LOGICAL_WIDTH) * 100}%`;
      tag.style.top = `${((slotY - 56) / LOGICAL_HEIGHT) * 100}%`;

      const nameEl = document.createElement('span');
      nameEl.className = 'mwi-pw-actor-name';
      nameEl.textContent = alive
        ? `${name} [${Math.round(hp)}/${Math.round(maxHp)}]`
        : `${name} [0/${Math.round(maxHp)} · ${t('阵亡', 'KO')}]`;
      tag.appendChild(nameEl);

      if (alive && castName) {
        const castEl = document.createElement('span');
        castEl.className = 'mwi-pw-actor-cast';
        castEl.textContent = `✦ ${castName}`;
        tag.appendChild(castEl);
      }
      frag.appendChild(tag);
    };

    state.combat.allies.forEach((a, i) => {
      const slot = allySlots[Math.min(i, allySlots.length - 1)];
      addTag(a.name, a.hp, a.maxHp, a.alive, true, a.castingAbilityName, slot.x, slot.y);
    });
    state.combat.enemies.forEach((e, i) => {
      const slot = enemySlots[Math.min(i, enemySlots.length - 1)];
      addTag(e.name, e.hp, e.maxHp, e.alive, false, e.castingAbilityName, slot.x, slot.y);
    });

    const biome = getCombatBiome(state.combat.combatZoneId);
    const biomeName = isZhLang() ? biome.nameCn : biome.nameEn;
    const banner = document.createElement('div');
    banner.className = 'mwi-pw-biome-banner';
    if (state.labyrinth?.active && state.labyrinth.roomType === 'combat') {
      const rem =
        state.labyrinth.remainingSec != null
          ? ` · ${Math.max(0, Math.round(state.labyrinth.remainingSec))}s`
          : '';
      const floorLabel = t(`迷宫 F${state.labyrinth.floor}`, `Labyrinth F${state.labyrinth.floor}`);
      banner.textContent = `⚔ ${floorLabel} · ${biomeName} (${state.combat.allies.length}v${state.combat.enemies.length}${rem})`;
    } else {
      banner.textContent = `⚔ ${biomeName} (${state.combat.allies.length}v${state.combat.enemies.length})`;
    }
    frag.appendChild(banner);

    layer.textContent = '';
    layer.appendChild(frag);
  }

  private syncFollowLiveButton(pinnedScene: IslandZone | null): void {
    if (!this.followLiveBtnEl) return;
    this.followLiveBtnEl.style.display = pinnedScene !== null ? 'inline-flex' : 'none';
  }

  private syncToggleButtonAppearance(): void {
    if (!this.toggleBtn) return;
    if (this.presentationMode === 'off') {
      const label = t('恢复像素世界背景', 'Restore Pixel World');
      this.toggleBtn.textContent = '✦';
      this.toggleBtn.title = label;
      this.toggleBtn.setAttribute('aria-label', label);
      this.toggleBtn.classList.add('mwi-pw-btn-off');
    } else {
      const label = t('放大像素世界', 'Expand Pixel World');
      this.toggleBtn.textContent = '⤢';
      this.toggleBtn.title = label;
      this.toggleBtn.setAttribute('aria-label', label);
      this.toggleBtn.classList.remove('mwi-pw-btn-off');
    }
  }

  public syncHudControls(): void {
    this.lastLang = getGameLang();
    if (this.followLiveBtnEl) {
      this.followLiveBtnEl.textContent = t('↩ 回到当前活动', '↩ Follow Live');
      this.followLiveBtnEl.title = t(
        '回到当前正在进行的活动场景',
        'Snap back to your live MWI activity scene',
      );
    }
    if (this.overworldBtnEl) {
      this.overworldBtnEl.textContent = t('🗺 世界地图', '🗺 World Map');
      this.overworldBtnEl.title = t('打开世界地图', 'Open World Map');
    }
    if (this.appearanceBtnEl) {
      this.appearanceBtnEl.textContent =
        this.appearanceMode === 'cosmetic'
          ? t('外观: 时装', 'Look: Outfit')
          : t('外观: 装备', 'Look: Gear');
      this.appearanceBtnEl.title = t(
        '切换人物外观：装备纸娃娃 / 角色时装',
        'Toggle Appearance: Gear / Outfit',
      );
      this.appearanceBtnEl.setAttribute('aria-pressed', this.appearanceMode === 'cosmetic' ? 'true' : 'false');
    }
    if (this.compactHudBtnEl) {
      if (this.buffMode === 'docked') {
        this.compactHudBtnEl.textContent = t('Buff: 挪位', 'Buffs: Docked');
        this.compactHudBtnEl.title = t(
          '社区增益停靠在行动条下方，不折叠也不挡动画',
          'Buffs Docked Below Action Bar',
        );
        this.compactHudBtnEl.setAttribute('aria-pressed', 'true');
      } else if (this.buffMode === 'collapsed') {
        this.compactHudBtnEl.textContent = t('Buff: 折叠', 'Buffs: Pill');
        this.compactHudBtnEl.title = t('社区增益折叠为胶囊', 'Buffs Collapsed to Pill');
        this.compactHudBtnEl.setAttribute('aria-pressed', 'true');
      } else {
        this.compactHudBtnEl.textContent = t('Buff: 原生', 'Buffs: Native');
        this.compactHudBtnEl.title = t('恢复原生顶栏布局', 'Native Header Layout');
        this.compactHudBtnEl.setAttribute('aria-pressed', 'false');
      }
    }
    if (this.modeBtnEl) {
      this.modeBtnEl.textContent =
        this.mode === 'fullscreen' ? t('窗口: 全屏', 'View: Full') : t('窗口: 半屏', 'View: Half');
    }
    if (this.opacityBtnEl) {
      const pct = Math.round(this.bannerOpacity * 100);
      this.opacityBtnEl.textContent =
        pct <= 0 ? t('顶部背景: 0% (关)', 'Backdrop: Off') : t(`顶部透明: ${pct}%`, `Backdrop: ${pct}%`);
      this.opacityBtnEl.title = t(
        '切换顶部背景透明度 (70% → 45% → 100% → 0%)',
        'Cycle Backdrop Opacity (70% → 45% → 100% → 0%)',
      );
    }
    if (this.minimizeBtnEl) {
      this.minimizeBtnEl.textContent = t('⤡ 收起到顶部', '⤡ Minimize');
      this.minimizeBtnEl.title = t('收起到顶部背景 (ESC)', 'Minimize to Header (ESC)');
    }
    if (this.offBtnEl) {
      this.offBtnEl.textContent = t('✕ 关闭背景', '✕ Hide');
      this.offBtnEl.title = t('关闭像素世界背景', 'Hide Pixel World');
    }
    if (this.personalBuffPillEl) {
      this.personalBuffPillEl.setAttribute('aria-label', t('个人增益倒计时', 'Personal Buff Countdown'));
      this.personalBuffPillEl.title = t('个人增益详情', 'Personal Buffs');
    }
    if (this.buffPillEl) {
      this.buffPillEl.setAttribute('aria-label', t('社区增益', 'Community Buffs'));
      this.buffPillEl.title = t('查看社区增益', 'Toggle Community Buffs');
    }
    if (this.statusTextEl && !this.lastState) {
      this.statusTextEl.textContent = t(
        'Adventurer · 星光营地 · 空闲 (0%)',
        'Adventurer · Idle Camp · Idle (0%)',
      );
    }
    this.syncToggleButtonAppearance();
    this.overworldDrawer?.syncLocale();
  }

  public destroy(): void {
    this.presentationMode = 'off';
    this.open = false;
    this.buffsPinned = false;
    this.buffsHovered = false;
    if (this.buffHoverTimer !== null) {
      clearTimeout(this.buffHoverTimer);
      this.buffHoverTimer = null;
    }
    this.stopPersonalBuffTimer();
    this.personalBuffHovered = false;
    this.setHudOverlap(false);
    this.unbindBuffContainer();
    this.unbindMyActions();
    this.overworldDrawer?.close();
    this.engine.stop();
    this.engine.destroy();
    if (this.observerRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.observerRafId);
      this.observerRafId = null;
    }
    if (this.framingRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.framingRafId);
      this.framingRafId = null;
    }
    this.overworldDrawer?.destroy();
    this.overworldDrawer = null;
    if (this.mountObserver) {
      this.mountObserver.disconnect();
      this.mountObserver = null;
    }
    if (this.headerResizeObserver) {
      this.headerResizeObserver.disconnect();
      this.headerResizeObserver = null;
    }
    if (this.headerIntersectionObserver) {
      this.headerIntersectionObserver.disconnect();
      this.headerIntersectionObserver = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.handleKeyDown);
      document.removeEventListener('click', this.handleDocumentClick);
    }
    this.headerHostEl?.removeEventListener('dblclick', this.handleHeaderDblClick);
    this.headerHostEl?.classList.remove(
      'mwi-pw-header-host',
      'mwi-pw-header-pos-rel',
      COMPACT_HUD_CLASS,
      BUFF_DOCKED_CLASS,
      BUFFS_EXPANDED_CLASS,
      HUD_OVERLAP_CLASS,
      ACTIONS_AWAKE_CLASS,
    );
    this.headerHostEl?.style.setProperty('--mwi-pw-buff-right', '');
    this.headerHostEl?.style.setProperty('--mwi-pw-buff-dock-left', '');
    this.headerHostEl?.style.setProperty('--mwi-pw-buff-dock-top', '');
    this.bannerUnderlayEl?.remove();
    this.topControlsEl?.remove();
    this.toggleBtn?.remove();
    this.buffPillEl?.remove();
    this.personalBuffPillEl?.remove();
    this.personalBuffTooltipEl?.remove();
    this.overlayEl?.remove();
    this.headerHostEl = null;
    this.bannerUnderlayEl = null;
    this.bannerViewportEl = null;
    this.topControlsEl = null;
    this.toggleBtn = null;
    this.buffPillEl = null;
    this.personalBuffPillEl = null;
    this.personalBuffTooltipEl = null;
    this.overlayEl = null;
    this.stageEl = null;
    this.canvasEl = null;
  }

  private isDesktopViewport(): boolean {
    if (typeof window === 'undefined') return true;
    const width =
      typeof window.innerWidth === 'number' && window.innerWidth > 0
        ? window.innerWidth
        : this.headerHostEl?.clientWidth ?? 1024;
    return width >= DESKTOP_BREAKPOINT_PX;
  }

  private isCompactHudActive(): boolean {
    return this.presentationMode === 'banner' && this.compactHud;
  }

  private unbindBuffContainer(): void {
    if (this.boundBuffsEl) {
      this.boundBuffsEl.removeEventListener('mouseenter', this.handleBuffMouseEnter);
      this.boundBuffsEl.removeEventListener('mouseleave', this.handleBuffMouseLeave);
      this.boundBuffsEl = null;
    }
  }

  private unbindMyActions(): void {
    if (this.boundMyActionsEl) {
      this.boundMyActionsEl.removeEventListener('touchstart', this.handleMyActionsWake);
      this.boundMyActionsEl.removeEventListener('pointerdown', this.handleMyActionsWake);
      this.boundMyActionsEl = null;
    }
  }

  private ensureMyActionsBinding(myActionsEl?: HTMLElement | null): void {
    const target =
      myActionsEl !== undefined
        ? myActionsEl
        : this.headerHostEl?.isConnected
          ? queryFirst<HTMLElement>(MWI_SELECTORS.headerMyActions, this.headerHostEl)
          : null;
    if (target === this.boundMyActionsEl) return;
    this.unbindMyActions();
    if (target) {
      target.addEventListener('touchstart', this.handleMyActionsWake, { passive: true });
      target.addEventListener('pointerdown', this.handleMyActionsWake);
      this.boundMyActionsEl = target;
    }
  }

  private clearActionsAwake(): void {
    if (this.actionsAwakeTimer !== null) {
      clearTimeout(this.actionsAwakeTimer);
      this.actionsAwakeTimer = null;
    }
    this.actionsAwake = false;
    this.headerHostEl?.classList.remove(ACTIONS_AWAKE_CLASS);
  }

  private setHudOverlap(overlapping: boolean): void {
    this.hudOverlapping = overlapping;
    this.headerHostEl?.classList.toggle(HUD_OVERLAP_CLASS, overlapping);
    if (!overlapping) {
      this.clearActionsAwake();
    }
  }

  private scheduleBannerFraming(): void {
    if (typeof requestAnimationFrame !== 'function') return;
    if (this.framingRafId !== null) return;
    this.framingRafId = requestAnimationFrame(() => {
      this.framingRafId = null;
      if (this.presentationMode === 'banner') {
        this.applyBannerFraming();
      }
    });
  }

  private syncBuffDisclosureClass(): void {
    const expanded = this.isBuffsExpanded();
    this.headerHostEl?.classList.toggle(BUFFS_EXPANDED_CLASS, expanded);
    this.buffPillEl?.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }

  private syncCompactHudState(): void {
    const active = this.isCompactHudActive();
    const docked = active && this.buffMode === 'docked';
    const prevCompact = this.headerHostEl?.classList.contains(COMPACT_HUD_CLASS) ?? false;
    const prevDocked = this.headerHostEl?.classList.contains(BUFF_DOCKED_CLASS) ?? false;
    if (!active) {
      this.buffsPinned = false;
      this.buffsHovered = false;
      if (this.buffHoverTimer !== null) {
        clearTimeout(this.buffHoverTimer);
        this.buffHoverTimer = null;
      }
      this.setHudOverlap(false);
    }
    this.headerHostEl?.classList.toggle(COMPACT_HUD_CLASS, active);
    this.headerHostEl?.classList.toggle(BUFF_DOCKED_CLASS, docked);
    if (!docked) {
      this.headerHostEl?.style.setProperty('--mwi-pw-buff-dock-left', '');
      this.headerHostEl?.style.setProperty('--mwi-pw-buff-dock-top', '');
    }
    this.syncBuffDisclosureClass();
    this.ensureBuffPill();
    this.ensurePersonalBuffPill();
    this.ensureMyActionsBinding();
    if ((prevCompact !== active || prevDocked !== docked) && this.presentationMode === 'banner') {
      this.scheduleBannerFraming();
    }
  }

  private syncTopControlsOffset(
    headerRect?: DOMRect,
    headerW?: number,
    rightHeader?: HTMLElement | null,
  ): void {
    if (!this.headerHostEl) return;
    const rect = headerRect ?? this.headerHostEl.getBoundingClientRect();
    const width = headerW ?? (rect.width > 0 ? rect.width : this.headerHostEl.clientWidth);
    if (width <= 0) return;
    const rightEl =
      rightHeader !== undefined
        ? rightHeader
        : queryFirst<HTMLElement>(MWI_SELECTORS.headerRightHeader, this.headerHostEl);
    if (rightEl) {
      const rightRect = rightEl.getBoundingClientRect();
      if (rightRect.width > 0) {
        const buffRight = Math.max(
          8,
          Math.min(width - 100, width - (rightRect.left - rect.left) + 8),
        );
        this.headerHostEl.style.setProperty('--mwi-pw-buff-right', `${Math.round(buffRight)}px`);
      }
    } else {
      this.headerHostEl.style.setProperty('--mwi-pw-buff-right', '40px');
    }
  }

  private ensureTopControls(header: HTMLElement): HTMLDivElement {
    let controls = document.getElementById(TOP_CONTROLS_ID) as HTMLDivElement | null;
    if (!controls) {
      controls = document.createElement('div');
      controls.id = TOP_CONTROLS_ID;
    }
    this.topControlsEl = controls;
    if (controls.parentElement !== header) {
      header.appendChild(controls);
    }
    return controls;
  }

  private stopPersonalBuffTimer(): void {
    if (this.personalBuffTimer !== null) {
      clearInterval(this.personalBuffTimer);
      this.personalBuffTimer = null;
    }
  }

  private ensurePersonalBuffTimer(): void {
    if (this.personalBuffTimer !== null) return;
    this.personalBuffTimer = setInterval(() => {
      this.syncPersonalBuffPill(Date.now());
    }, 1000);
  }

  private renderPersonalBuffTooltip(now = Date.now()): void {
    const tip = this.personalBuffTooltipEl;
    if (!tip) return;
    const active = getActivePersonalBuffs(this.personalBuffSnapshot, now);
    const show =
      this.personalBuffHovered &&
      this.presentationMode === 'banner' &&
      (active.length > 0 || (this.personalBuffSnapshot.source === 'dom' && this.personalBuffSnapshot.domCount > 0));
    tip.classList.toggle(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS, show);
    if (!show) {
      return;
    }

    tip.textContent = '';
    const lang = getGameLang();
    const title = document.createElement('div');
    title.className = 'mwi-pw-pb-title';
    const count = active.length > 0 ? active.length : this.personalBuffSnapshot.domCount;
    title.textContent = t(`⏫ 个人增益 (×${count})`, `⏫ Personal Buffs (×${count})`, lang);
    tip.appendChild(title);

    if (active.length > 0) {
      for (const buff of active) {
        const row = document.createElement('div');
        row.className = 'mwi-pw-pb-row';

        const nameEl = document.createElement('span');
        nameEl.className = 'mwi-pw-pb-name';
        nameEl.textContent = formatPersonalBuffName(buff.typeHrid, buff.name, lang);

        const metaEl = document.createElement('span');
        metaEl.className = 'mwi-pw-pb-meta';

        const boostStr = formatPersonalBuffBoost(buff);
        if (boostStr) {
          const boostEl = document.createElement('span');
          boostEl.className = 'mwi-pw-pb-boost';
          boostEl.textContent = boostStr;
          metaEl.appendChild(boostEl);
        }

        if (buff.expireTime !== null) {
          const timeEl = document.createElement('span');
          timeEl.className = 'mwi-pw-pb-time';
          timeEl.textContent = formatPersonalBuffDetailedCountdown(buff.expireTime - now);
          metaEl.appendChild(timeEl);
        }

        row.append(nameEl, metaEl);
        tip.appendChild(row);
      }
    } else {
      const hint = document.createElement('div');
      hint.className = 'mwi-pw-pb-hint';
      hint.textContent = t(
        `已激活 ${this.personalBuffSnapshot.domCount} 个个人增益 · 点击展开详情`,
        `${this.personalBuffSnapshot.domCount} personal buff(s) active · Click to expand`,
        lang,
      );
      tip.appendChild(hint);
    }
  }

  private syncPersonalBuffPill(now = Date.now()): void {
    const pill = this.personalBuffPillEl;
    if (!pill) return;
    if (this.presentationMode !== 'banner') {
      pill.classList.remove(PERSONAL_BUFF_VISIBLE_CLASS);
      pill.style.display = 'none';
      this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
      this.stopPersonalBuffTimer();
      return;
    }

    const label = formatPersonalBuffPillLabel(this.personalBuffSnapshot, now);
    if (!label) {
      pill.classList.remove(PERSONAL_BUFF_VISIBLE_CLASS);
      pill.style.display = 'none';
      this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
      this.stopPersonalBuffTimer();
      return;
    }

    pill.textContent = label;
    pill.style.display = '';
    pill.classList.add(PERSONAL_BUFF_VISIBLE_CLASS);

    const active = getActivePersonalBuffs(this.personalBuffSnapshot, now);
    const hasTimedBuff = active.some((b) => b.expireTime !== null);
    if (hasTimedBuff) {
      this.ensurePersonalBuffTimer();
    } else {
      this.stopPersonalBuffTimer();
    }

    if (this.personalBuffHovered) {
      this.renderPersonalBuffTooltip(now);
    }
  }

  private ensurePersonalBuffPill(): void {
    const header = this.headerHostEl?.isConnected
      ? this.headerHostEl
      : queryFirst<HTMLElement>(MWI_SELECTORS.header);
    if (!header) return;

    const controls = this.ensureTopControls(header);

    let pill = document.getElementById(PERSONAL_BUFF_PILL_ID) as HTMLButtonElement | null;
    if (!pill) {
      pill = document.createElement('button');
      pill.id = PERSONAL_BUFF_PILL_ID;
      pill.type = 'button';
      pill.style.display = 'none';
      pill.setAttribute('aria-label', t('个人增益倒计时', 'Personal Buff Countdown'));
      pill.title = t('个人增益详情', 'Personal Buffs');
      pill.addEventListener('click', (event) => {
        event.stopPropagation();
        if (this.isCompactHudActive() && this.buffMode === 'collapsed') {
          this.toggleBuffsExpanded();
        }
      });
      pill.addEventListener('mouseenter', () => {
        this.personalBuffHovered = true;
        if (
          this.personalBuffSnapshot.source === 'dom' &&
          this.isCompactHudActive() &&
          this.buffMode === 'collapsed'
        ) {
          this.handleBuffMouseEnter();
        }
        this.renderPersonalBuffTooltip(Date.now());
      });
      pill.addEventListener('mouseleave', () => {
        this.personalBuffHovered = false;
        this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
        if (this.personalBuffSnapshot.source === 'dom') {
          this.handleBuffMouseLeave();
        }
      });
      pill.addEventListener('focus', () => {
        this.personalBuffHovered = true;
        this.renderPersonalBuffTooltip(Date.now());
      });
      pill.addEventListener('blur', () => {
        this.personalBuffHovered = false;
        this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
      });
    }
    this.personalBuffPillEl = pill;

    let tooltip = document.getElementById(PERSONAL_BUFF_TOOLTIP_ID) as HTMLDivElement | null;
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = PERSONAL_BUFF_TOOLTIP_ID;
      tooltip.setAttribute('role', 'tooltip');
    }
    this.personalBuffTooltipEl = tooltip;

    if (pill.parentElement !== controls) {
      controls.appendChild(pill);
    }
    if (tooltip.parentElement !== controls) {
      controls.appendChild(tooltip);
    }

    // If no live Fiber snapshot was pushed yet, perform a lightweight read-only check on the header DOM
    if (this.personalBuffSnapshot.source === 'none') {
      const detected = readPersonalBuffsSnapshot(header, undefined, Date.now());
      if (detected.source !== 'none') {
        this.personalBuffSnapshot = detected;
      }
    }
    this.syncPersonalBuffPill(Date.now());
  }

  private ensureBuffPill(): void {
    const header = this.headerHostEl?.isConnected
      ? this.headerHostEl
      : queryFirst<HTMLElement>(MWI_SELECTORS.header);
    if (!header) return;

    const controls = this.ensureTopControls(header);
    const buffsEl = queryFirst<HTMLElement>(MWI_SELECTORS.headerCommunityBuffs, header);
    if (buffsEl !== this.boundBuffsEl) {
      this.unbindBuffContainer();
      if (buffsEl) {
        buffsEl.addEventListener('mouseenter', this.handleBuffMouseEnter);
        buffsEl.addEventListener('mouseleave', this.handleBuffMouseLeave);
        this.boundBuffsEl = buffsEl;
      }
    }

    let pill = document.getElementById(BUFF_PILL_ID) as HTMLButtonElement | null;
    if (!pill) {
      pill = document.createElement('button');
      pill.id = BUFF_PILL_ID;
      pill.type = 'button';
      pill.setAttribute('aria-expanded', 'false');
      pill.setAttribute('aria-label', t('社区增益', 'Community Buffs'));
      pill.title = t('查看社区增益', 'Toggle Community Buffs');
      pill.addEventListener('click', (event) => {
        event.stopPropagation();
        this.toggleBuffsExpanded();
      });
      pill.addEventListener('mouseenter', this.handleBuffMouseEnter);
      pill.addEventListener('mouseleave', this.handleBuffMouseLeave);
    }
    this.buffPillEl = pill;

    if (pill.parentElement !== controls) {
      if (this.toggleBtn && this.toggleBtn.parentElement === controls) {
        controls.insertBefore(pill, this.toggleBtn);
      } else {
        controls.appendChild(pill);
      }
    }

    const buffCount = buffsEl ? buffsEl.childElementCount : 0;
    pill.textContent = buffCount > 0 ? `✦ Buff ×${buffCount}` : '✦ Buff';
    pill.classList.toggle(
      'mwi-pw-buff-pill-visible',
      this.isCompactHudActive() && this.buffMode === 'collapsed' && Boolean(buffsEl),
    );
  }

  private ensureHeaderBanner(): void {
    const header = queryFirst<HTMLElement>(MWI_SELECTORS.header);
    if (!header) {
      return;
    }

    const headerChanged = this.headerHostEl !== header;
    if (headerChanged && this.headerHostEl) {
      this.headerHostEl.removeEventListener('dblclick', this.handleHeaderDblClick);
      this.headerHostEl.classList.remove(
        'mwi-pw-header-host',
        'mwi-pw-header-pos-rel',
        COMPACT_HUD_CLASS,
        BUFF_DOCKED_CLASS,
        BUFFS_EXPANDED_CLASS,
        HUD_OVERLAP_CLASS,
        ACTIONS_AWAKE_CLASS,
      );
      this.headerHostEl.style.setProperty('--mwi-pw-buff-dock-left', '');
      this.headerHostEl.style.setProperty('--mwi-pw-buff-dock-top', '');
      this.headerResizeObserver?.disconnect();
      this.headerResizeObserver = null;
      this.headerIntersectionObserver?.disconnect();
      this.headerIntersectionObserver = null;
    }

    this.headerHostEl = header;
    if (headerChanged) {
      header.addEventListener('dblclick', this.handleHeaderDblClick);
    }
    header.classList.add('mwi-pw-header-host');
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const computedPos = window.getComputedStyle(header).position;
      if (computedPos === 'static') {
        header.classList.add('mwi-pw-header-pos-rel');
      }
    } else {
      header.classList.add('mwi-pw-header-pos-rel');
    }

    if (!this.bannerUnderlayEl) {
      const underlay = document.createElement('div');
      underlay.id = BANNER_UNDERLAY_ID;
      underlay.setAttribute('aria-hidden', 'true');

      const viewport = document.createElement('div');
      viewport.className = 'mwi-pw-banner-viewport';

      const scrim = document.createElement('div');
      scrim.className = 'mwi-pw-banner-scrim';

      underlay.append(viewport, scrim);
      this.bannerUnderlayEl = underlay;
      this.bannerViewportEl = viewport;
    }

    if (this.bannerUnderlayEl.parentElement !== header) {
      header.insertBefore(this.bannerUnderlayEl, header.firstChild);
    }

    this.syncTopControlsOffset();

    if (headerChanged || !this.headerResizeObserver) {
      if (typeof ResizeObserver !== 'undefined') {
        this.headerResizeObserver = new ResizeObserver(() => {
          if (this.presentationMode === 'banner') {
            this.applyBannerFraming();
          } else {
            this.syncTopControlsOffset();
          }
        });
        this.headerResizeObserver.observe(header);
      }
    }

    if (headerChanged || !this.headerIntersectionObserver) {
      if (typeof IntersectionObserver !== 'undefined') {
        this.headerIntersectionObserver = new IntersectionObserver(
          (entries) => {
            const entry = entries[entries.length - 1];
            if (!entry) return;
            const visible = entry.isIntersecting;
            if (visible !== this.bannerIntersecting) {
              this.bannerIntersecting = visible;
              if (this.presentationMode === 'banner') {
                this.syncEnginePlayback();
              }
            }
          },
          { threshold: 0 },
        );
        this.headerIntersectionObserver.observe(header);
      }
    }
  }

  private ensureToggleButton(): void {
    let btn = document.getElementById(TOGGLE_BTN_ID) as HTMLButtonElement | null;
    if (!btn) {
      btn = document.createElement('button');
      btn.id = TOGGLE_BTN_ID;
      btn.type = 'button';
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.handleCompactTriggerClick();
      });
    }
    this.toggleBtn = btn;
    this.syncToggleButtonAppearance();

    const header = this.headerHostEl?.isConnected
      ? this.headerHostEl
      : queryFirst<HTMLElement>(MWI_SELECTORS.header);
    if (header) {
      const controls = this.ensureTopControls(header);
      btn.classList.remove('mwi-pw-floating');
      if (btn.parentElement !== controls) {
        controls.appendChild(btn);
      }
    } else if (document.body && btn.parentElement !== document.body) {
      btn.classList.add('mwi-pw-floating');
      document.body.appendChild(btn);
    }
  }

  private ensureOverlay(): void {
    if (this.overlayEl && document.body?.contains(this.overlayEl)) return;

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = `mwi-pw-mode-${this.mode}`;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'MWI Pixel World');
    overlay.setAttribute('aria-hidden', 'true');

    // Floating compact top HUD bar (shown ONLY in fullscreen mode)
    const hud = document.createElement('div');
    hud.className = 'mwi-pw-hud';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'mwi-pw-hud-group';

    const brand = document.createElement('span');
    brand.className = 'mwi-pw-brand';
    brand.textContent = '✦ MWI · PIXEL WORLD';

    const statusChip = document.createElement('div');
    statusChip.className = 'mwi-pw-status-chip';

    const statusDot = document.createElement('span');
    statusDot.className = 'mwi-pw-status-dot';
    const statusText = document.createElement('span');
    statusText.textContent = t(
      'Adventurer · 星光营地 · 空闲 (0%)',
      'Adventurer · Idle Camp · Idle (0%)',
    );
    statusChip.append(statusDot, statusText);

    leftGroup.append(brand, statusChip);

    const rightGroup = document.createElement('div');
    rightGroup.className = 'mwi-pw-hud-group';

    const followLiveBtn = document.createElement('button');
    followLiveBtn.type = 'button';
    followLiveBtn.id = 'mwi-pw-follow-live-btn';
    followLiveBtn.className = 'mwi-pw-hud-btn mwi-pw-hud-btn-live';
    followLiveBtn.style.display = 'none';
    followLiveBtn.addEventListener('click', () => {
      this.engine.followLive?.();
      this.syncFollowLiveButton(this.engine.getPinnedScene?.() ?? null);
    });

    const overworldBtn = document.createElement('button');
    overworldBtn.type = 'button';
    overworldBtn.id = 'mwi-pw-overworld-btn';
    overworldBtn.className = 'mwi-pw-hud-btn';
    overworldBtn.addEventListener('click', () => this.toggleOverworld());

    const appearanceBtn = document.createElement('button');
    appearanceBtn.type = 'button';
    appearanceBtn.id = 'mwi-pw-appearance-btn';
    appearanceBtn.className = 'mwi-pw-hud-btn';
    appearanceBtn.addEventListener('click', () => this.toggleAppearanceMode());

    const compactHudBtn = document.createElement('button');
    compactHudBtn.type = 'button';
    compactHudBtn.id = 'mwi-pw-compact-hud-btn';
    compactHudBtn.className = 'mwi-pw-hud-btn';
    compactHudBtn.addEventListener('click', () => this.cycleBuffMode());

    const opacityBtn = document.createElement('button');
    opacityBtn.type = 'button';
    opacityBtn.id = 'mwi-pw-opacity-btn';
    opacityBtn.className = 'mwi-pw-hud-btn';
    opacityBtn.addEventListener('click', () => this.cycleBannerOpacity());

    const modeBtn = document.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'mwi-pw-hud-btn';
    modeBtn.addEventListener('click', () => {
      this.setMode(this.mode === 'fullscreen' ? 'halfscreen' : 'fullscreen');
    });

    const minimizeBtn = document.createElement('button');
    minimizeBtn.type = 'button';
    minimizeBtn.id = 'mwi-pw-minimize-btn';
    minimizeBtn.className = 'mwi-pw-hud-btn';
    minimizeBtn.addEventListener('click', () => this.minimizeToBanner());

    const offBtn = document.createElement('button');
    offBtn.type = 'button';
    offBtn.id = 'mwi-pw-off-btn';
    offBtn.className = 'mwi-pw-hud-btn mwi-pw-hud-btn-close';
    offBtn.addEventListener('click', () => this.turnOff());

    rightGroup.append(
      followLiveBtn,
      overworldBtn,
      appearanceBtn,
      compactHudBtn,
      opacityBtn,
      modeBtn,
      minimizeBtn,
      offBtn,
    );
    hud.append(leftGroup, rightGroup);

    // Panoramic canvas stage (integer-scaled 480x270 -> 1920x1080 exact 4x)
    const stage = document.createElement('div');
    stage.className = 'mwi-pw-stage';

    const canvas = this.canvasEl ?? document.createElement('canvas');
    canvas.className = 'mwi-pw-canvas';
    const combatLabels = document.createElement('div');
    combatLabels.className = 'mwi-pw-combat-labels';
    combatLabels.style.display = 'none';
    stage.append(canvas, combatLabels);

    overlay.append(hud, stage);
    document.body?.appendChild(overlay);

    const drawer = new MiniOverworldDrawer({
      onSelectZone: (zone) => {
        this.engine.switchScene?.(zone, true);
        const pinned = this.engine.getPinnedScene?.() ?? zone;
        drawer.setZones(zone, this.lastMirrorZone, pinned);
        this.syncFollowLiveButton(pinned);
      },
      onClose: () => {
        // Keep active scene running
      },
    });
    drawer.mount(overlay);

    const shouldMountEngine = this.canvasEl === null;
    this.overlayEl = overlay;
    this.stageEl = stage;
    this.canvasEl = canvas;
    this.statusDotEl = statusDot;
    this.statusTextEl = statusText;
    this.followLiveBtnEl = followLiveBtn;
    this.overworldBtnEl = overworldBtn;
    this.appearanceBtnEl = appearanceBtn;
    this.compactHudBtnEl = compactHudBtn;
    this.opacityBtnEl = opacityBtn;
    this.modeBtnEl = modeBtn;
    this.minimizeBtnEl = minimizeBtn;
    this.offBtnEl = offBtn;
    this.combatLabelsEl = combatLabels;
    this.overworldDrawer = drawer;

    this.engine.setSceneChangeHandler?.((zone, pinned) => {
      this.overworldDrawer?.setZones(zone, this.lastMirrorZone, pinned);
      this.syncFollowLiveButton(pinned);
      this.refreshHud();
    });
    if (shouldMountEngine) {
      this.engine.mount(canvas);
    }
  }
}
