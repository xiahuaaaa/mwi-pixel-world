/**
 * Layer 4c: Single Source of Truth Multi-Scene Router & Zero-Idle Render Loop Coordinator.
 *
 * - Routes active MWI skill/scene 1:1 across ALL 14 zones via `SceneRegistry`
 *   (`combat`, `enhancing`, `alchemy`, `cheesesmithing`, `crafting`, `tailoring`,
 *   `cooking`, `brewing`, `milking`, `foraging`, `woodcutting`, `labyrinth`, `market`, `idle`).
 * - Resets stale animations, combat hitstop, screen shake, sparks, and floating text
 *   on `zone` or `actionHrid` change (`State Reset on Key Change`).
 * - Explicitly evicts/deletes unused GPU textures (`gl.deleteTexture`) via `AtlasCache.evictExcept()`.
 * - Strict Zero-Idle CPU/GPU: immediately cancels `requestAnimationFrame` when collapsed
 *   or when `document.visibilityState === 'hidden'`.
 * - Tracks rolling JS frame time (targeting < 2ms) & rAF tick counters for diagnostics.
 */

import {
  ActionNodePixelAtlas,
  isGatheringZone,
  type ActionNodePixelAtlasDiagnostics,
} from '../assets/action-node-pixel-atlas.ts';
import { AtlasCache, type AtlasCacheDiagnostics, type LoadedAtlas } from '../assets/atlas-cache.ts';
import { AvatarPixelAtlas, type AvatarPixelAtlasDiagnostics } from '../assets/avatar-pixel-atlas.ts';
import { ItemPixelAtlas, type ItemPixelAtlasDiagnostics } from '../assets/item-pixel-atlas.ts';
import { MonsterPixelAtlas, type MonsterPixelAtlasDiagnostics } from '../assets/monster-pixel-atlas.ts';
import { INITIAL_MIRROR_STATE, type IslandZone, type MirrorState } from '../core/state-mirror.ts';
import type { AppearanceMode } from '../core/storage.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  WebGL2SpriteBatcher,
  type IntegerScaleLayout,
  type RenderBackend,
} from '../render/webgl2-batcher.ts';
import { ZONE_MAP, type EngineLayoutMode, type PixelWorldEngine } from '../world/types.ts';
import {
  createDefaultSceneRegistry,
  resolveEffectiveSceneZone,
  type SceneDescriptor,
  type SceneInstance,
  type SecondaryAtlasBinding,
} from './scene-registry.ts';

export const BANNER_TARGET_FPS = 18;
export const FULLSCREEN_TARGET_FPS = 60;

export interface EngineDiagnostics {
  readonly backend: RenderBackend;
  readonly activeScene: IslandZone;
  readonly liveZone: IslandZone;
  readonly pinnedScene: IslandZone | null;
  readonly activeAtlasId: string | null;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly integerScale: number;
  readonly targetFps: number;
  readonly viewportVisible: boolean;
  readonly running: boolean;
  readonly rafTickCount: number;
  readonly avgFrameMs: number;
  readonly maxFrameMs: number;
  readonly atlasReady: boolean;
  readonly atlas: AtlasCacheDiagnostics;
  readonly itemAtlas: ItemPixelAtlasDiagnostics;
  readonly avatarAtlas: AvatarPixelAtlasDiagnostics;
  readonly monsterAtlas: MonsterPixelAtlasDiagnostics;
  readonly actionNodeAtlas: ActionNodePixelAtlasDiagnostics;
  readonly appearanceMode: AppearanceMode;
}

export class SceneManager implements PixelWorldEngine {
  private readonly atlasCache: AtlasCache;
  private readonly itemAtlas = new ItemPixelAtlas();
  private readonly avatarAtlas = new AvatarPixelAtlas();
  private readonly monsterAtlas = new MonsterPixelAtlas();
  private readonly actionNodeAtlas = new ActionNodePixelAtlas();
  private readonly batcher = new WebGL2SpriteBatcher();
  private readonly registry: Map<IslandZone, SceneDescriptor>;
  private readonly instances = new Map<IslandZone, SceneInstance>();

  private canvas: HTMLCanvasElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private state: MirrorState = INITIAL_MIRROR_STATE;
  private activeScene: IslandZone = INITIAL_MIRROR_STATE.zone;
  private pinnedScene: IslandZone | null = null;
  private lastActionHrid: string | null = INITIAL_MIRROR_STATE.actionHrid;
  private lastLabyrinthRoomKey = '';

  private activeAtlas: LoadedAtlas | null = null;
  private activeTexture: WebGLTexture | null = null;
  private loadingAtlasId: string | null = null;
  private secondaryAtlas: LoadedAtlas | null = null;
  private secondaryTexture: WebGLTexture | null = null;
  private loadingSecondaryId: string | null = null;
  private readonly extraAtlases = new Map<string, LoadedAtlas>();
  private readonly extraTextures = new Map<string, WebGLTexture | null>();
  private readonly loadingExtraIds = new Set<string>();
  private paperDollAtlas: LoadedAtlas | null = null;
  private paperDollTexture: WebGLTexture | null = null;
  private loadingPaperDoll = false;

  private running = false;
  private rafId: number | null = null;
  private lastRafTime = 0;
  private loadingTime = 0;
  private targetFps = FULLSCREEN_TARGET_FPS;
  private viewportVisible = true;
  private layoutMode: EngineLayoutMode = 'integer';
  private appearanceMode: AppearanceMode = 'equipment';

  // Performance telemetry
  private rafTickCount = 0;
  private readonly frameSamples: number[] = [];
  private maxFrameMs = 0;

  private sceneChangeHandler: ((zone: IslandZone, pinned: IslandZone | null) => void) | null = null;

  private isDocumentHidden(): boolean {
    if (typeof document === 'undefined') return false;
    return document.hidden === true || document.visibilityState === 'hidden';
  }

  private readonly handleVisibilityChange = (): void => {
    if (!this.running) return;
    if (this.isDocumentHidden()) {
      this.cancelRaf();
    } else if (this.viewportVisible) {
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

  constructor(options?: {
    atlasBaseUrl?: string;
    registry?: Map<IslandZone, SceneDescriptor>;
  }) {
    this.atlasCache = new AtlasCache({ baseUrl: options?.atlasBaseUrl });
    this.registry = options?.registry ?? createDefaultSceneRegistry();
    this.getOrCreateScene(this.activeScene).enter(this.state);
  }

  public getRegistry(): ReadonlyMap<IslandZone, SceneDescriptor> {
    return this.registry;
  }

  public getAtlasCache(): AtlasCache {
    return this.atlasCache;
  }

  public getItemPixelAtlas(): ItemPixelAtlas {
    return this.itemAtlas;
  }

  public getAvatarPixelAtlas(): AvatarPixelAtlas {
    return this.avatarAtlas;
  }

  public getMonsterPixelAtlas(): MonsterPixelAtlas {
    return this.monsterAtlas;
  }

  public getActionNodePixelAtlas(): ActionNodePixelAtlas {
    return this.actionNodeAtlas;
  }

  public getAppearanceMode(): AppearanceMode {
    return this.appearanceMode;
  }

  public setAppearanceMode(mode: AppearanceMode): void {
    const next: AppearanceMode = mode === 'cosmetic' ? 'cosmetic' : 'equipment';
    if (this.appearanceMode === next) return;
    this.appearanceMode = next;
    if (!this.running) this.renderOnce(0);
  }

  public getActiveScene(): IslandZone {
    return this.activeScene;
  }

  public getActiveSceneInstance(): SceneInstance {
    return this.getOrCreateScene(this.activeScene);
  }

  public getPinnedScene(): IslandZone | null {
    return this.pinnedScene;
  }

  public setSceneChangeHandler(
    handler: ((zone: IslandZone, pinned: IslandZone | null) => void) | null,
  ): void {
    this.sceneChangeHandler = handler;
  }

  public setTargetFps(fps: number): void {
    if (!Number.isFinite(fps) || fps <= 0) return;
    this.targetFps = Math.min(FULLSCREEN_TARGET_FPS, Math.max(1, Math.round(fps)));
  }

  public getTargetFps(): number {
    return this.targetFps;
  }

  public setViewportVisible(visible: boolean): void {
    if (this.viewportVisible === visible) return;
    this.viewportVisible = visible;
    if (!visible) {
      this.cancelRaf();
    } else if (this.running && !this.isDocumentHidden()) {
      this.lastRafTime = 0;
      this.scheduleRaf();
    }
  }

  public setLayoutMode(mode: EngineLayoutMode): void {
    this.layoutMode = mode;
    this.syncLayout();
  }

  public getDiagnostics(): EngineDiagnostics {
    const layout: IntegerScaleLayout = this.batcher.getLayout();
    const avg =
      this.frameSamples.length > 0
        ? this.frameSamples.reduce((acc, v) => acc + v, 0) / this.frameSamples.length
        : 0;
    const desc = this.getDescriptor(this.activeScene);
    return Object.freeze({
      backend: this.batcher.getBackend(),
      activeScene: this.activeScene,
      liveZone: this.state.zone,
      pinnedScene: this.pinnedScene,
      activeAtlasId: this.activeAtlas?.sceneId ?? null,
      logicalWidth: LOGICAL_WIDTH,
      logicalHeight: LOGICAL_HEIGHT,
      integerScale: layout.scale,
      targetFps: this.targetFps,
      viewportVisible: this.viewportVisible,
      running: this.running && this.rafId !== null,
      rafTickCount: this.rafTickCount,
      avgFrameMs: Number(avg.toFixed(3)),
      maxFrameMs: Number(this.maxFrameMs.toFixed(3)),
      atlasReady:
        this.activeAtlas !== null &&
        this.activeAtlas.sceneId === desc.atlasId &&
        (!desc.secondaryAtlasId || this.secondaryAtlas?.sceneId === desc.secondaryAtlasId) &&
        (desc.extraAtlasIds ?? []).every((id) => this.extraAtlases.get(id)?.sceneId === id),
      atlas: this.atlasCache.getDiagnostics(),
      itemAtlas: this.itemAtlas.getDiagnostics(),
      avatarAtlas: this.avatarAtlas.getDiagnostics(),
      monsterAtlas: this.monsterAtlas.getDiagnostics(),
      actionNodeAtlas: this.actionNodeAtlas.getDiagnostics(),
      appearanceMode: this.appearanceMode,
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

    void this.ensureSceneAtlas(this.activeScene);
  }

  /**
   * 1:1 Real-Time Auto-Routing:
   * Whenever `pinnedScene === null`, immediately routes `activeScene` to `state.zone`
   * across ALL 14 zones, resetting stale state on `zone` or `actionHrid` change.
   */
  public setState(state: MirrorState): void {
    const prevActionHrid = this.lastActionHrid;
    const prevLabKey = this.lastLabyrinthRoomKey;
    const lab = state.labyrinth;
    const nextLabKey = lab?.active
      ? `${lab.floor}:${lab.roomType}:${lab.skillZone ?? ''}:${lab.monsterId ?? ''}`
      : '';
    this.state = state;
    this.lastActionHrid = state.actionHrid;
    this.lastLabyrinthRoomKey = nextLabKey;

    const effectiveZone = resolveEffectiveSceneZone(state);
    if (this.pinnedScene === null && effectiveZone !== this.activeScene) {
      this.switchScene(effectiveZone, false);
      return;
    }

    const activeInst = this.getOrCreateScene(this.activeScene);
    const labRoomChanged = nextLabKey !== prevLabKey && (nextLabKey !== '' || prevLabKey !== '');
    if (
      this.pinnedScene === null &&
      (labRoomChanged ||
        (prevActionHrid !== null &&
          state.actionHrid !== null &&
          prevActionHrid !== state.actionHrid))
    ) {
      // State Reset on actionHrid or Labyrinth sub-room key change within the same zone
      activeInst.exit();
      activeInst.enter(state);
    }
    activeInst.onStateUpdate(state);
  }

  /**
   * Unpins any manual preview and snaps immediately back to live `state.zone`.
   */
  public followLive(): void {
    this.pinnedScene = null;
    const effectiveZone = resolveEffectiveSceneZone(this.state);
    if (this.activeScene !== effectiveZone) {
      this.switchScene(effectiveZone, false);
    } else {
      this.sceneChangeHandler?.(this.activeScene, null);
    }
  }

  /**
   * Switches active full-screen scene.
   * Calls `exit()` on previous scene, evicts unused GPU textures (`gl.deleteTexture`)
   * via `AtlasCache.evictExcept()`, and calls `enter(state)` on the new scene.
   */
  public switchScene(zone: IslandZone, pin = true): void {
    const targetZone: IslandZone = this.registry.has(zone) ? zone : 'idle';
    if (pin) {
      this.pinnedScene = targetZone;
    }

    const nextDesc = this.getDescriptor(targetZone);
    const sameZone = this.activeScene === targetZone;
    const atlasMatches = this.activeAtlas?.sceneId === nextDesc.atlasId;
    const secondaryMatches =
      !nextDesc.secondaryAtlasId ||
      this.secondaryAtlas?.sceneId === nextDesc.secondaryAtlasId;
    const nextExtraIds = nextDesc.extraAtlasIds ?? [];
    const extrasMatch = nextExtraIds.every((id) => this.extraAtlases.get(id)?.sceneId === id);

    if (sameZone && atlasMatches && secondaryMatches && extrasMatch) {
      this.sceneChangeHandler?.(this.activeScene, this.pinnedScene);
      return;
    }

    if (!sameZone) {
      const prevInst = this.instances.get(this.activeScene);
      prevInst?.exit();
      this.activeScene = targetZone;
    }

    // Evict unused scene GPU textures immediately (calls gl.deleteTexture!)
    const gl = this.batcher.getWebGLContext();
    const keepIds: string[] = [nextDesc.atlasId];
    if (nextDesc.secondaryAtlasId) {
      keepIds.push(nextDesc.secondaryAtlasId);
    }
    for (const id of nextExtraIds) {
      keepIds.push(id);
    }
    if (this.paperDollAtlas || this.paperDollTexture) {
      keepIds.push('hero-paperdoll');
    }
    this.atlasCache.evictExcept(gl, keepIds);
    if (nextDesc.secondaryAtlasId !== 'monsters') {
      this.monsterAtlas.evictGpu(gl);
    } else {
      void this.monsterAtlas.ensureSpriteSheetLoaded();
    }
    if (!isGatheringZone(targetZone)) {
      this.actionNodeAtlas.evictGpu(gl);
    } else {
      void this.actionNodeAtlas.ensureSpriteSheetLoaded();
    }
    if (!atlasMatches) {
      this.activeAtlas = null;
      this.activeTexture = null;
    }
    if (!nextDesc.secondaryAtlasId || !secondaryMatches) {
      this.secondaryAtlas = null;
      this.secondaryTexture = null;
    }
    const keepExtraSet = new Set(nextExtraIds);
    for (const key of [...this.extraAtlases.keys()]) {
      if (!keepExtraSet.has(key)) {
        this.extraAtlases.delete(key);
        this.extraTextures.delete(key);
      }
    }

    const nextInst = this.getOrCreateScene(targetZone);
    nextInst.enter(this.state);
    nextInst.onStateUpdate(this.state);

    this.sceneChangeHandler?.(this.activeScene, this.pinnedScene);

    if (!atlasMatches || !secondaryMatches || !extrasMatch) {
      void this.ensureSceneAtlas(targetZone);
    } else if (this.running) {
      this.renderOnce(0);
    }
  }

  private getDescriptor(zone: IslandZone): SceneDescriptor {
    return this.registry.get(zone) ?? this.registry.get('idle')!;
  }

  private getOrCreateScene(zone: IslandZone): SceneInstance {
    const desc = this.getDescriptor(zone);
    let inst = this.instances.get(desc.zone);
    if (!inst) {
      inst = desc.create();
      this.instances.set(desc.zone, inst);
    }
    return inst;
  }

  private async ensureSceneAtlas(zone: IslandZone): Promise<void> {
    if (!this.canvas) return;
    const desc = this.getDescriptor(zone);
    const sceneId = desc.atlasId;
    const secondaryId = desc.secondaryAtlasId ?? null;

    const loadPrimary = async (): Promise<void> => {
      if (
        this.activeAtlas?.sceneId === sceneId &&
        (this.batcher.getBackend() !== 'webgl2' || this.activeTexture)
      ) {
        return;
      }
      if (this.loadingAtlasId === sceneId) return;
      this.loadingAtlasId = sceneId;
      try {
        const loaded = await this.atlasCache.loadAtlas(sceneId, {
          expectedVersion: desc.atlasVersion,
          requiredFrames: desc.requiredFrames,
        });
        const currentNeededAtlas = this.getDescriptor(this.activeScene).atlasId;
        if (currentNeededAtlas !== sceneId) {
          this.atlasCache.evictScene(this.batcher.getWebGLContext(), sceneId);
          return;
        }
        const gl = this.batcher.getWebGLContext();
        this.activeAtlas = loaded;
        this.activeTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
        this.batcher.bindAtlas(loaded, this.activeTexture);
        this.renderOnce(0);
      } catch {
        // Graceful fallback while offline / asset unavailable
      } finally {
        if (this.loadingAtlasId === sceneId) {
          this.loadingAtlasId = null;
        }
      }
    };

    const loadSecondary = async (): Promise<void> => {
      if (!secondaryId) return;
      if (
        this.secondaryAtlas?.sceneId === secondaryId &&
        (this.batcher.getBackend() !== 'webgl2' || this.secondaryTexture)
      ) {
        return;
      }
      if (this.loadingSecondaryId === secondaryId) return;
      this.loadingSecondaryId = secondaryId;
      try {
        const loaded = await this.atlasCache.loadAtlas(secondaryId, {
          expectedVersion: desc.secondaryAtlasVersion,
        });
        const currentNeededSecondary = this.getDescriptor(this.activeScene).secondaryAtlasId;
        if (currentNeededSecondary !== secondaryId) {
          this.atlasCache.evictScene(this.batcher.getWebGLContext(), secondaryId);
          return;
        }
        const gl = this.batcher.getWebGLContext();
        this.secondaryAtlas = loaded;
        this.secondaryTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
        this.renderOnce(0);
      } catch {
        // Graceful fallback if secondary atlas unavailable
      } finally {
        if (this.loadingSecondaryId === secondaryId) {
          this.loadingSecondaryId = null;
        }
      }
    };

    const extraIds = desc.extraAtlasIds ?? [];
    const loadExtra = async (extraId: string): Promise<void> => {
      if (
        this.extraAtlases.get(extraId)?.sceneId === extraId &&
        (this.batcher.getBackend() !== 'webgl2' || this.extraTextures.get(extraId))
      ) {
        return;
      }
      if (this.loadingExtraIds.has(extraId)) return;
      this.loadingExtraIds.add(extraId);
      try {
        const loaded = await this.atlasCache.loadAtlas(extraId);
        const currentExtras = this.getDescriptor(this.activeScene).extraAtlasIds ?? [];
        if (!currentExtras.includes(extraId)) {
          this.atlasCache.evictScene(this.batcher.getWebGLContext(), extraId);
          return;
        }
        const gl = this.batcher.getWebGLContext();
        this.extraAtlases.set(extraId, loaded);
        this.extraTextures.set(
          extraId,
          gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null,
        );
        this.renderOnce(0);
      } catch {
        // Graceful fallback if extra atlas unavailable
      } finally {
        this.loadingExtraIds.delete(extraId);
      }
    };

    const loadPaperDoll = async (): Promise<void> => {
      if (
        this.paperDollAtlas?.sceneId === 'hero-paperdoll' &&
        (this.batcher.getBackend() !== 'webgl2' || this.paperDollTexture)
      ) {
        return;
      }
      if (this.loadingPaperDoll) return;
      this.loadingPaperDoll = true;
      try {
        const loaded = await this.atlasCache.loadAtlas('hero-paperdoll');
        const gl = this.batcher.getWebGLContext();
        this.paperDollAtlas = loaded;
        this.paperDollTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
        this.renderOnce(0);
      } catch {
        // Graceful fallback if hero-paperdoll atlas unavailable
      } finally {
        this.loadingPaperDoll = false;
      }
    };

    await Promise.all([
      loadPrimary(),
      loadSecondary(),
      loadPaperDoll(),
      ...extraIds.map((id) => loadExtra(id)),
    ]);
  }

  public start(): void {
    if (this.running) {
      if (this.viewportVisible && !this.isDocumentHidden()) {
        this.scheduleRaf();
      }
      return;
    }
    this.running = true;
    this.lastRafTime = 0;
    this.syncLayout();
    void this.ensureSceneAtlas(this.activeScene);

    if (this.viewportVisible && !this.isDocumentHidden()) {
      this.scheduleRaf();
    }
  }

  public stop(): void {
    this.running = false;
    this.cancelRaf();
  }

  public destroy(): void {
    this.stop();
    const activeInst = this.instances.get(this.activeScene);
    activeInst?.exit();
    this.instances.clear();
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
    const gl = this.batcher.getWebGLContext();
    this.paperDollAtlas = null;
    this.paperDollTexture = null;
    this.itemAtlas.dispose(gl);
    this.avatarAtlas.dispose(gl);
    this.monsterAtlas.dispose(gl);
    this.actionNodeAtlas.dispose(gl);
    this.atlasCache.disposeAll(gl);
    this.batcher.destroy();
    this.canvas = null;
  }

  private scheduleRaf(): void {
    if (this.rafId !== null || !this.running || !this.viewportVisible) return;
    if (this.isDocumentHidden()) {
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
    if (!this.running || !this.viewportVisible) return;
    if (this.isDocumentHidden()) {
      return;
    }

    // Adaptive frame-pacing: throttle in banner mode (18 FPS -> ~55.56ms min interval), full 60 FPS in fullscreen.
    const minIntervalMs = this.targetFps < FULLSCREEN_TARGET_FPS ? 1000 / this.targetFps : 0;
    if (minIntervalMs > 0 && this.lastRafTime > 0 && now - this.lastRafTime < minIntervalMs - 0.5) {
      this.scheduleRaf();
      return;
    }

    this.rafTickCount += 1;
    const dtSec =
      this.lastRafTime > 0
        ? Math.min(0.1, Math.max(0.001, (now - this.lastRafTime) / 1000))
        : 1 / this.targetFps;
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

    const desc = this.getDescriptor(this.activeScene);
    const inst = this.getOrCreateScene(this.activeScene);
    inst.update(dtSec);

    if (this.activeAtlas && this.activeAtlas.sceneId === desc.atlasId) {
      this.batcher.bindAtlas(this.activeAtlas, this.activeTexture);
      const secBinding =
        desc.secondaryAtlasId && this.secondaryAtlas?.sceneId === desc.secondaryAtlasId
          ? { atlas: this.secondaryAtlas, texture: this.secondaryTexture }
          : null;
      let extraBindings: Map<string, SecondaryAtlasBinding> | null = null;
      if (desc.extraAtlasIds && desc.extraAtlasIds.length > 0) {
        extraBindings = new Map();
        for (const id of desc.extraAtlasIds) {
          const atlas = this.extraAtlases.get(id);
          if (atlas && atlas.sceneId === id) {
            extraBindings.set(id, { atlas, texture: this.extraTextures.get(id) ?? null });
          }
        }
      }
      inst.render(this.batcher, this.activeAtlas, this.state, secBinding, extraBindings, {
        bannerMode: this.layoutMode === 'external',
        itemAtlas: this.itemAtlas,
        avatarAtlas: this.avatarAtlas,
        monsterAtlas: this.monsterAtlas,
        actionNodeAtlas: this.actionNodeAtlas,
        appearanceMode: this.appearanceMode,
        paperDollAtlas: this.paperDollAtlas
          ? { atlas: this.paperDollAtlas, texture: this.paperDollTexture }
          : null,
      });
    } else {
      this.loadingTime += dtSec;
      const meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
      this.batcher.drawPlaceholderBackdrop(this.loadingTime, meta.accent);
    }
  }

  public syncLayout(): void {
    if (!this.canvas) return;
    if (this.layoutMode === 'external') {
      if (this.canvas.width !== LOGICAL_WIDTH || this.canvas.height !== LOGICAL_HEIGHT) {
        this.canvas.width = LOGICAL_WIDTH;
        this.canvas.height = LOGICAL_HEIGHT;
      }
      const gl = this.batcher.getWebGLContext();
      if (gl) {
        gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
      return;
    }
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : typeof window !== 'undefined' ? window.innerWidth : LOGICAL_WIDTH;
    const h = parent ? parent.clientHeight : typeof window !== 'undefined' ? window.innerHeight : LOGICAL_HEIGHT;
    if (w > 0 && h > 0) {
      this.batcher.resizeToContainer(w, h);
    }
  }
}
