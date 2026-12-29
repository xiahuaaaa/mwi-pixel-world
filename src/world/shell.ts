import { MWI_SELECTORS, queryFirst } from '../core/selectors.ts';
import type { IslandZone, LabyrinthTelemetry, MirrorState } from '../core/state-mirror.ts';
import type { WorldMode } from '../core/storage.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../render/webgl2-batcher.ts';
import { computeFormationSlots } from '../scenes/boss-arena.ts';
import { getCombatBiome } from '../scenes/combat-biomes.ts';
import { MiniOverworldDrawer } from '../scenes/mini-overworld.ts';
import { resolveEffectiveSceneZone } from '../scenes/scene-registry.ts';
import { ZONE_MAP, getZoneLabel } from './types.ts';
import type { PixelWorldEngine, WorldShellCallbacks } from './types.ts';

const LABYRINTH_SKILL_ROOM_LABELS: Readonly<Partial<Record<IslandZone, string>>> = Object.freeze({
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

export function formatLabyrinthHudSummary(lab: LabyrinthTelemetry): string {
  const floorTag = `迷宫 F${lab.floor}`;
  if (lab.roomType === 'combat') {
    const foe = lab.monsterName ?? lab.monsterId ?? '迷宫怪物';
    const lvl = lab.monsterLevel != null ? ` Lv.${lab.monsterLevel}` : '';
    const rem = lab.remainingSec != null ? ` · ${Math.max(0, Math.round(lab.remainingSec))}s` : '';
    return `${floorTag} · ${foe}${lvl}${rem}`;
  }
  if (lab.roomType === 'skilling') {
    const roomLabel = (lab.skillZone && LABYRINTH_SKILL_ROOM_LABELS[lab.skillZone]) ?? '技能房';
    const pct = Math.round(lab.roomProgress * 100);
    const rem = lab.remainingSec != null ? ` · ${Math.max(0, Math.round(lab.remainingSec))}s` : '';
    return `${floorTag} · ${roomLabel} (${pct}%${rem})`;
  }
  if (lab.roomType === 'treasure') {
    return `${floorTag} · 宝藏房`;
  }
  return `${floorTag} · 传送层 (→ F${lab.floor + 1})`;
}

declare const GM_addStyle: ((css: string) => void) | undefined;

const SHELL_STYLE_ID = 'mwi-pw-shell-style';
const TOGGLE_BTN_ID = 'mwi-pw-toggle-btn';
const OVERLAY_ID = 'mwi-pw-overlay';

/**
 * Strictly scoped styles for ONLY the Pixel World toggle button and overlay.
 * Zero CSS rules target or modify any native Milky Way Idle UI element.
 */
const SHELL_CSS = /* css */ `
/* === MWI · Pixel World — Clean Panoramic World Toggle Shell === */
#${TOGGLE_BTN_ID} {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  margin-left: auto;
  font-family: "Courier New", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: #e6ecff;
  background: linear-gradient(180deg, #212a52 0%, #13172b 100%);
  border: 2px solid #7ec8ff;
  border-radius: 0;
  box-shadow:
    inset 0 0 0 2px #232b4d,
    0 0 10px rgba(126, 200, 255, 0.42);
  cursor: pointer;
  user-select: none;
  z-index: 9998;
  transition: transform 100ms steps(2, end), box-shadow 120ms ease;
}

#${TOGGLE_BTN_ID}:hover {
  background: linear-gradient(180deg, #2d3a70 0%, #1a203c 100%);
  box-shadow:
    inset 0 0 0 2px #3d4b80,
    0 0 16px rgba(126, 200, 255, 0.72);
}

#${TOGGLE_BTN_ID}.mwi-pw-floating {
  position: fixed;
  top: 10px;
  right: 14px;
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
  gap: 8px;
  min-width: 0;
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

/**
 * Direction C Panoramic World Toggle Shell.
 * Mounts a single glowing header toggle button and manages the fullscreen/halfscreen
 * 640x360 pixel island overlay + sleek HUD bar. Never modifies native MWI UI styles.
 * Uses at most ONE MutationObserver across the entire userscript.
 */
export class PanoramicWorldShell {
  private readonly engine: PixelWorldEngine;
  private readonly callbacks: WorldShellCallbacks;
  private mode: WorldMode;
  private open = false;
  private toggleBtn: HTMLButtonElement | null = null;
  private overlayEl: HTMLDivElement | null = null;
  private statusDotEl: HTMLSpanElement | null = null;
  private statusTextEl: HTMLSpanElement | null = null;
  private followLiveBtnEl: HTMLButtonElement | null = null;
  private modeBtnEl: HTMLButtonElement | null = null;
  private combatLabelsEl: HTMLDivElement | null = null;
  private overworldDrawer: MiniOverworldDrawer | null = null;
  private mountObserver: MutationObserver | null = null;
  private observerRafId: number | null = null;
  private lastMirrorZone: IslandZone = 'idle';
  private lastState: MirrorState | null = null;

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      if (this.overworldDrawer?.isOpen()) {
        this.overworldDrawer.close();
      } else if (this.open) {
        this.close();
      }
    }
  };

  constructor(
    engine: PixelWorldEngine,
    initialMode: WorldMode,
    callbacks: WorldShellCallbacks,
  ) {
    this.engine = engine;
    this.mode = initialMode;
    this.callbacks = callbacks;
  }

  public mount(): void {
    if (typeof document === 'undefined') return;
    injectShellStyle();
    this.ensureToggleButton();
    this.ensureOverlay();
    this.syncHudControls();

    document.addEventListener('keydown', this.handleKeyDown);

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
          if (!document.getElementById(TOGGLE_BTN_ID)) {
            this.ensureToggleButton();
          }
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

  public openWorld(): void {
    if (!this.overlayEl) this.ensureOverlay();
    this.open = true;
    this.overlayEl?.classList.add('mwi-pw-open');
    this.overlayEl?.setAttribute('aria-hidden', 'false');
    this.engine.start();
  }

  public close(): void {
    this.open = false;
    this.overworldDrawer?.close();
    this.overlayEl?.classList.remove('mwi-pw-open');
    this.overlayEl?.setAttribute('aria-hidden', 'true');
    this.engine.stop();
  }

  public openOverworld(): void {
    if (!this.open) this.openWorld();
    this.overworldDrawer?.openDrawer();
  }

  public closeOverworld(): void {
    this.overworldDrawer?.close();
  }

  public toggleOverworld(): boolean {
    if (!this.open) this.openWorld();
    return this.overworldDrawer?.toggle() ?? false;
  }

  public toggleWorld(): boolean {
    if (this.open) {
      this.close();
    } else {
      this.openWorld();
    }
    return this.open;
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
    this.engine.setState(state);
    this.renderHud(state);
  }

  public refreshHud(): void {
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
    if (activeScene !== 'combat' || (state.combat.allies.length === 0 && state.combat.enemies.length === 0)) {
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
        : `${name} [0/${Math.round(maxHp)} · 阵亡]`;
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
    const banner = document.createElement('div');
    banner.className = 'mwi-pw-biome-banner';
    if (state.labyrinth?.active && state.labyrinth.roomType === 'combat') {
      const rem =
        state.labyrinth.remainingSec != null
          ? ` · ${Math.max(0, Math.round(state.labyrinth.remainingSec))}s`
          : '';
      banner.textContent = `⚔ 迷宫 F${state.labyrinth.floor} · ${biome.nameCn} · ${biome.nameEn} (${state.combat.allies.length}v${state.combat.enemies.length}${rem})`;
    } else {
      banner.textContent = `⚔ ${biome.nameCn} · ${biome.nameEn} (${state.combat.allies.length}v${state.combat.enemies.length})`;
    }
    frag.appendChild(banner);

    layer.textContent = '';
    layer.appendChild(frag);
  }

  private syncFollowLiveButton(pinnedScene: IslandZone | null): void {
    if (!this.followLiveBtnEl) return;
    this.followLiveBtnEl.style.display = pinnedScene !== null ? 'inline-flex' : 'none';
  }

  public syncHudControls(): void {
    if (this.modeBtnEl) {
      this.modeBtnEl.textContent =
        this.mode === 'fullscreen' ? '模式: 全屏 / Full' : '模式: 半屏 / Half';
    }
  }

  public destroy(): void {
    this.close();
    this.engine.destroy();
    if (this.observerRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.observerRafId);
      this.observerRafId = null;
    }
    this.overworldDrawer?.destroy();
    this.overworldDrawer = null;
    if (this.mountObserver) {
      this.mountObserver.disconnect();
      this.mountObserver = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.handleKeyDown);
    }
    this.toggleBtn?.remove();
    this.overlayEl?.remove();
    this.toggleBtn = null;
    this.overlayEl = null;
  }

  private ensureToggleButton(): void {
    let btn = document.getElementById(TOGGLE_BTN_ID) as HTMLButtonElement | null;
    if (!btn) {
      btn = document.createElement('button');
      btn.id = TOGGLE_BTN_ID;
      btn.type = 'button';
      btn.textContent = '✦ 像素世界';
      btn.title = '✦ 进入像素世界 / Pixel World';
      btn.addEventListener('click', () => this.toggleWorld());
    }
    this.toggleBtn = btn;

    const header = queryFirst<HTMLElement>(MWI_SELECTORS.header);
    if (header) {
      btn.classList.remove('mwi-pw-floating');
      if (btn.parentElement !== header) {
        header.appendChild(btn);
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

    // Floating compact top HUD bar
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
    statusText.textContent = 'Adventurer · 星光广场 · Idle (0%)';
    statusChip.append(statusDot, statusText);

    leftGroup.append(brand, statusChip);

    const rightGroup = document.createElement('div');
    rightGroup.className = 'mwi-pw-hud-group';

    const followLiveBtn = document.createElement('button');
    followLiveBtn.type = 'button';
    followLiveBtn.id = 'mwi-pw-follow-live-btn';
    followLiveBtn.className = 'mwi-pw-hud-btn mwi-pw-hud-btn-live';
    followLiveBtn.textContent = '↩ 回到当前活动 / Follow Live';
    followLiveBtn.title = 'Snap back to your live MWI activity scene';
    followLiveBtn.style.display = 'none';
    followLiveBtn.addEventListener('click', () => {
      this.engine.followLive?.();
      this.syncFollowLiveButton(this.engine.getPinnedScene?.() ?? null);
    });

    const overworldBtn = document.createElement('button');
    overworldBtn.type = 'button';
    overworldBtn.id = 'mwi-pw-overworld-btn';
    overworldBtn.className = 'mwi-pw-hud-btn';
    overworldBtn.textContent = '🗺 世界地图 / Map';
    overworldBtn.title = 'Open Mini-Overworld Region Map';
    overworldBtn.addEventListener('click', () => this.toggleOverworld());

    const modeBtn = document.createElement('button');
    modeBtn.type = 'button';
    modeBtn.className = 'mwi-pw-hud-btn';
    modeBtn.addEventListener('click', () => {
      this.setMode(this.mode === 'fullscreen' ? 'halfscreen' : 'fullscreen');
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mwi-pw-hud-btn mwi-pw-hud-btn-close';
    closeBtn.textContent = '✕ 关闭';
    closeBtn.title = 'Close Pixel World (ESC)';
    closeBtn.addEventListener('click', () => this.close());

    rightGroup.append(followLiveBtn, overworldBtn, modeBtn, closeBtn);
    hud.append(leftGroup, rightGroup);

    // Panoramic canvas stage (integer-scaled 480x270 -> 1920x1080 exact 4x)
    const stage = document.createElement('div');
    stage.className = 'mwi-pw-stage';

    const canvas = document.createElement('canvas');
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

    this.overlayEl = overlay;
    this.statusDotEl = statusDot;
    this.statusTextEl = statusText;
    this.followLiveBtnEl = followLiveBtn;
    this.modeBtnEl = modeBtn;
    this.combatLabelsEl = combatLabels;
    this.overworldDrawer = drawer;

    this.engine.setSceneChangeHandler?.((zone, pinned) => {
      this.overworldDrawer?.setZones(zone, this.lastMirrorZone, pinned);
      this.syncFollowLiveButton(pinned);
      this.refreshHud();
    });
    this.engine.mount(canvas);
  }
}
