/**
 * Layer 4c: Extensible Scene Registry & Zero-Idle Render Loop Coordinator.
 *
 * - Routes active MWI skill/scene to its full-screen scene (Phase 1 Flagship: Boss Arena).
 * - Explicitly evicts/deletes previous scene GPU textures (`gl.deleteTexture`) on scene switch.
 * - Strict Zero-Idle CPU/GPU: immediately cancels `requestAnimationFrame` when collapsed
 *   or when `document.visibilityState === 'hidden'`.
 * - Tracks rolling JS frame time (targeting < 2ms) & rAF tick counters for diagnostics.
 */

import { AtlasCache, type AtlasCacheDiagnostics, type LoadedAtlas } from '../assets/atlas-cache.ts';
import { INITIAL_MIRROR_STATE, type IslandZone, type MirrorState } from '../core/state-mirror.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  WebGL2SpriteBatcher,
  type IntegerScaleLayout,
  type RenderBackend,
} from '../render/webgl2-batcher.ts';
import { ZONE_MAP, type PixelWorldEngine } from '../world/types.ts';
import { BossArenaScene } from './boss-arena.ts';

export interface EngineDiagnostics {
  readonly backend: RenderBackend;
  readonly activeScene: IslandZone;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly integerScale: number;
  readonly running: boolean;
  readonly rafTickCount: number;
  readonly avgFrameMs: number;
  readonly maxFrameMs: number;
  readonly atlasReady: boolean;
  readonly atlas: AtlasCacheDiagnostics;
}

export class SceneManager implements PixelWorldEngine {
  private readonly atlasCache: AtlasCache;
  private readonly batcher = new WebGL2SpriteBatcher();
  private readonly bossArena = new BossArenaScene();

  private canvas: HTMLCanvasElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private placeholderBannerEl: HTMLDivElement | null = null;

  private state: MirrorState = INITIAL_MIRROR_STATE;
  private activeScene: IslandZone = 'combat';
  private pinnedScene: IslandZone | null = null;
  private activeAtlas: LoadedAtlas | null = null;
  private activeTexture: WebGLTexture | null = null;
  private loadingAtlasId: string | null = null;

  private running = false;
  private rafId: number | null = null;
  private lastRafTime = 0;
  private placeholderTime = 0;

  // Performance telemetry
  private rafTickCount = 0;
  private readonly frameSamples: number[] = [];
  private maxFrameMs = 0;

  private sceneChangeHandler: ((zone: IslandZone) => void) | null = null;

  private readonly handleVisibilityChange = (): void => {
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this.cancelRaf();
    } else {
      this.lastRafTime = 0;
      this.scheduleRaf();
    }
  };

  private readonly handleWindowResize = (): void => {
    this.syncLayout();
    if (!this.running) {
      this.renderOnce(0);
    }
  };

  constructor(options?: { atlasBaseUrl?: string }) {
    this.atlasCache = new AtlasCache({ baseUrl: options?.atlasBaseUrl });
  }

  public getAtlasCache(): AtlasCache {
    return this.atlasCache;
  }

  public getActiveScene(): IslandZone {
    return this.activeScene;
  }

  public setSceneChangeHandler(handler: ((zone: IslandZone) => void) | null): void {
    this.sceneChangeHandler = handler;
  }

  public getDiagnostics(): EngineDiagnostics {
    const layout: IntegerScaleLayout = this.batcher.getLayout();
    const avg =
      this.frameSamples.length > 0
        ? this.frameSamples.reduce((acc, v) => acc + v, 0) / this.frameSamples.length
        : 0;
    return Object.freeze({
      backend: this.batcher.getBackend(),
      activeScene: this.activeScene,
      logicalWidth: LOGICAL_WIDTH,
      logicalHeight: LOGICAL_HEIGHT,
      integerScale: layout.scale,
      running: this.running && this.rafId !== null,
      rafTickCount: this.rafTickCount,
      avgFrameMs: Number(avg.toFixed(3)),
      maxFrameMs: Number(this.maxFrameMs.toFixed(3)),
      atlasReady: this.activeAtlas !== null,
      atlas: this.atlasCache.getDiagnostics(),
    });
  }

  public mount(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.batcher.mount(canvas);
    this.syncLayout();

    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.syncLayout());
      this.resizeObserver.observe(canvas.parentElement);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.handleWindowResize);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }

    // Mount lightweight placeholder card element inside stage (hidden when in Boss Arena)
    if (canvas.parentElement && !this.placeholderBannerEl) {
      const card = document.createElement('div');
      card.className = 'mwi-pw-upcoming-card';
      card.style.display = 'none';
      canvas.parentElement.appendChild(card);
      this.placeholderBannerEl = card;
    }

    void this.ensureSceneAtlas(this.activeScene);
  }

  public setState(state: MirrorState): void {
    this.state = state;
    this.bossArena.onStateUpdate(state);

    // Auto-route to combat Boss Arena when live state enters combat and user hasn't pinned another preview
    if (this.pinnedScene === null) {
      const target: IslandZone = state.zone === 'combat' ? 'combat' : this.activeScene;
      if (target !== this.activeScene) {
        this.switchScene(target, false);
      }
    }
  }

  /**
   * Switches active full-screen scene.
   * Explicitly evicts & deletes previous scene GPU textures (`gl.deleteTexture`).
   */
  public switchScene(zone: IslandZone, pin = true): void {
    if (pin) {
      this.pinnedScene = zone;
    }
    if (this.activeScene === zone && (zone !== 'combat' || this.activeAtlas !== null)) {
      this.syncPlaceholderBanner();
      return;
    }

    this.activeScene = zone;
    const neededAtlasId = zone === 'combat' ? this.bossArena.atlasId : null;

    // Evict previous scene GPU texture immediately (calls gl.deleteTexture!)
    const gl = this.batcher.getWebGLContext();
    this.atlasCache.evictExcept(gl, neededAtlasId);
    if (neededAtlasId === null) {
      this.activeAtlas = null;
      this.activeTexture = null;
    }

    this.syncPlaceholderBanner();
    this.sceneChangeHandler?.(zone);

    if (neededAtlasId) {
      void this.ensureSceneAtlas(zone);
    } else if (this.running) {
      this.renderOnce(0);
    }
  }

  private async ensureSceneAtlas(zone: IslandZone): Promise<void> {
    if (zone !== 'combat') return;
    const sceneId = this.bossArena.atlasId;
    if (this.activeAtlas?.sceneId === sceneId && (this.batcher.getBackend() !== 'webgl2' || this.activeTexture)) {
      return;
    }
    if (this.loadingAtlasId === sceneId) return;
    this.loadingAtlasId = sceneId;

    try {
      const loaded = await this.atlasCache.loadAtlas(sceneId);
      // Verify we didn't switch away while loading
      if (this.activeScene !== 'combat') {
        this.atlasCache.evictScene(this.batcher.getWebGLContext(), sceneId);
        return;
      }
      const gl = this.batcher.getWebGLContext();
      this.activeAtlas = loaded;
      this.activeTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
      this.batcher.bindAtlas(loaded, this.activeTexture);
      this.renderOnce(0);
    } catch {
      // Keep graceful fallback without throwing
    } finally {
      if (this.loadingAtlasId === sceneId) {
        this.loadingAtlasId = null;
      }
    }
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastRafTime = 0;
    this.syncLayout();
    this.syncPlaceholderBanner();
    void this.ensureSceneAtlas(this.activeScene);

    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
      this.scheduleRaf();
    }
  }

  public stop(): void {
    this.running = false;
    this.cancelRaf();
  }

  public destroy(): void {
    this.stop();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleWindowResize);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.atlasCache.disposeAll(this.batcher.getWebGLContext());
    this.batcher.destroy();
    this.placeholderBannerEl?.remove();
    this.placeholderBannerEl = null;
    this.canvas = null;
  }

  private scheduleRaf(): void {
    if (this.rafId !== null || !this.running) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    if (typeof requestAnimationFrame === 'undefined') return;
    this.rafId = requestAnimationFrame(this.onFrame);
  }

  private cancelRaf(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly onFrame = (now: number): void => {
    this.rafId = null;
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }

    this.rafTickCount += 1;
    const dtSec = this.lastRafTime > 0 ? Math.min(0.05, (now - this.lastRafTime) / 1000) : 1 / 60;
    this.lastRafTime = now;

    const t0 = typeof performance !== 'undefined' ? performance.now() : now;
    this.renderOnce(dtSec);
    const frameMs = (typeof performance !== 'undefined' ? performance.now() : now) - t0;

    this.frameSamples.push(frameMs);
    if (this.frameSamples.length > 120) {
      this.frameSamples.shift();
    }
    if (frameMs > this.maxFrameMs) {
      this.maxFrameMs = frameMs;
    }

    this.scheduleRaf();
  };

  private renderOnce(dtSec: number): void {
    if (!this.canvas) return;
    this.batcher.beginFrame(0.028, 0.032, 0.078);

    if (this.activeScene === 'combat') {
      this.bossArena.update(dtSec);
      if (this.activeAtlas) {
        this.batcher.bindAtlas(this.activeAtlas, this.activeTexture);
        this.bossArena.render(this.batcher, this.state);
      } else {
        // Lightweight shader glow while WebP atlas downloads
        this.batcher.drawPlaceholderBackdrop(this.placeholderTime, '#7ec8ff');
      }
    } else {
      this.placeholderTime += dtSec;
      const meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
      this.batcher.drawPlaceholderBackdrop(this.placeholderTime, meta.accent);
    }
  }

  private syncLayout(): void {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : typeof window !== 'undefined' ? window.innerWidth : LOGICAL_WIDTH;
    const h = parent ? parent.clientHeight : typeof window !== 'undefined' ? window.innerHeight : LOGICAL_HEIGHT;
    if (w > 0 && h > 0) {
      this.batcher.resizeToContainer(w, h);
    }
  }

  private syncPlaceholderBanner(): void {
    const el = this.placeholderBannerEl;
    if (!el) return;
    if (this.activeScene === 'combat') {
      el.style.display = 'none';
      return;
    }
    const meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
    el.style.display = 'flex';
    el.innerHTML = '';

    const badge = document.createElement('div');
    badge.className = 'mwi-pw-upcoming-badge';
    badge.textContent = 'PHASE 2+ UPCOMING SCENE';

    const title = document.createElement('div');
    title.className = 'mwi-pw-upcoming-title';
    title.textContent = `${meta.labelCn} · ${meta.labelEn}`;

    const desc = document.createElement('div');
    desc.className = 'mwi-pw-upcoming-desc';
    desc.textContent =
      'Previous Boss Arena GPU texture evicted (gl.deleteTexture). Dedicated Hi-Bit art atlas for this skill scene is scheduled for upcoming phases.';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mwi-pw-hud-btn';
    btn.textContent = '⚔ 返回 Boss 战阵 / Return to Boss Arena';
    btn.addEventListener('click', () => this.switchScene('combat', true));

    el.append(badge, title, desc, btn);
  }
}
