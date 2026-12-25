import { MWI_SELECTORS, queryFirst } from '../core/selectors.ts';
import type { MirrorState } from '../core/state-mirror.ts';
import type { WorldMode } from '../core/storage.ts';
import { ZONE_MAP, getZoneLabel } from './types.ts';
import type { PixelWorldEngine, WorldShellCallbacks } from './types.ts';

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
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: block;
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
  private modeBtnEl: HTMLButtonElement | null = null;
  private mountObserver: MutationObserver | null = null;

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.open) {
      this.close();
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

    // Single resilient MutationObserver to re-attach header button if React redraws Header_
    if (typeof MutationObserver !== 'undefined' && !this.mountObserver) {
      this.mountObserver = new MutationObserver(() => {
        if (!document.getElementById(TOGGLE_BTN_ID)) {
          this.ensureToggleButton();
        }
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
    this.overlayEl?.classList.remove('mwi-pw-open');
    this.overlayEl?.setAttribute('aria-hidden', 'true');
    this.engine.stop();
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
    this.engine.setState(state);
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

    this.statusDotEl.style.backgroundColor = meta.accent;
    this.statusTextEl.textContent = `${state.characterName} · ${getZoneLabel(state.zone)} · ${state.actionName}${monsterInfo}${countInfo} (${pct}%)`;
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

    rightGroup.append(modeBtn, closeBtn);
    hud.append(leftGroup, rightGroup);

    // Panoramic canvas stage (fills 100% of overlay for exact 3x integer scale at 1080p)
    const stage = document.createElement('div');
    stage.className = 'mwi-pw-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'mwi-pw-canvas';
    stage.appendChild(canvas);

    overlay.append(hud, stage);
    document.body?.appendChild(overlay);

    this.overlayEl = overlay;
    this.statusDotEl = statusDot;
    this.statusTextEl = statusText;
    this.modeBtnEl = modeBtn;

    this.engine.mount(canvas);
  }
}
