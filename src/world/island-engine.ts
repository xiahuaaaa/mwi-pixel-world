import {
  INITIAL_MIRROR_STATE,
  detectActionCompletion,
} from '../core/state-mirror.ts';
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import {
  FloatingTextManager,
  PLAZA_HUB,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  ZONE_ANCHORS,
  ZONE_BUILDINGS,
  computePathFromPoint,
  getActionAnimation,
  hitTestZone,
  stepAlongPath,
} from './pathfinding.ts';
import type { Point } from './pathfinding.ts';
import {
  createStarfield,
  drawActiveZoneAura,
  drawAdventurer,
  drawCosmosBackdrop,
  drawCrispActionHud,
  drawCrispFloatingTexts,
  drawCrispMonsterPlate,
  drawCrispZoneLabels,
  drawCrispZoneTooltip,
  drawFloatingIslandTerrain,
  drawParticles,
  drawZoneBuilding,
} from './sprites.ts';
import type { Particle, ScreenTransform } from './sprites.ts';
import { ISLAND_ZONES } from './types.ts';
import type { PixelWorldEngine } from './types.ts';

const WALK_SPEED_PX_PER_TICK = 7.5;
const COMBAT_DAMAGE_SAMPLES = ['-184', '-246', '-312', 'CRIT 520!'] as const;

const ACTIVE_ZONES_BY_Y: readonly Exclude<IslandZone, 'idle'>[] = [
  ...ISLAND_ZONES.map((z) => z.id as Exclude<IslandZone, 'idle'>),
].sort((a, b) => ZONE_BUILDINGS[a].y - ZONE_BUILDINGS[b].y);

/**
 * v0.3.0 High-Craft 640x360 Panoramic Floating Island Diorama Engine.
 *
 * Two-pass rendering pipeline:
 *   Pass 1: Draws crisp 640x360 integer pixel art onto an offscreen pixel buffer.
 *   Pass 2: Blits the buffer onto a devicePixelRatio-aware display canvas with
 *           imageSmoothingEnabled = false (exact 3x at 1080p, 4x at 1440p) and
 *           renders razor-sharp native-resolution zone labels, tooltips,
 *           floating +XP/loot/damage text, and live action HUD on top.
 */
export class IslandDioramaEngine implements PixelWorldEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private pixelCanvas: HTMLCanvasElement | null = null;
  private pixelCtx: CanvasRenderingContext2D | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private transform: ScreenTransform = {
    offsetX: 0,
    offsetY: 0,
    destW: VIRTUAL_WIDTH,
    destH: VIRTUAL_HEIGHT,
    scale: 1,
    dpr: 1,
  };

  private state: MirrorState = { ...INITIAL_MIRROR_STATE };
  private fps: number;
  private running = false;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private tick = 0;

  private readonly stars = createStarfield(140);
  private readonly floatingText = new FloatingTextManager(16);
  private particles: Particle[] = [];

  // Adventurer navigation & animation state
  private currentZone: IslandZone = 'idle';
  private advPos: Point = { x: PLAZA_HUB.x, y: PLAZA_HUB.y };
  private advPath: Point[] = [];
  private advFacing: 'left' | 'right' = 'right';
  private advMoving = false;
  private walkFrame = 0;
  private lastProgressChangeAt = 0;
  private damageIdx = 0;

  // Interactive hover/click state
  private hoveredZone: Exclude<IslandZone, 'idle'> | null = null;
  private zoneClickHandler: ((zone: IslandZone) => void) | null = null;

  private readonly handleVisibilityChange = (): void => {
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.cancelRaf();
    } else {
      this.lastFrameTime = 0;
      this.scheduleRaf();
    }
  };

  private readonly handleWindowResize = (): void => {
    this.syncDisplayCanvasSize();
    if (!this.running) {
      this.renderFrame();
    }
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const pt = this.clientToVirtual(event.clientX, event.clientY);
    if (!pt) {
      this.setHoveredZone(null);
      return;
    }
    const bob = this.getBobOffset();
    const hit = hitTestZone(pt.x, pt.y, bob);
    this.setHoveredZone(hit);
  };

  private readonly handlePointerLeave = (): void => {
    this.setHoveredZone(null);
  };

  private readonly handleClick = (event: MouseEvent): void => {
    const pt = this.clientToVirtual(event.clientX, event.clientY);
    if (!pt) return;
    const bob = this.getBobOffset();
    const hit = hitTestZone(pt.x, pt.y, bob);
    if (hit) {
      this.setHoveredZone(hit);
      if (this.zoneClickHandler) {
        try {
          this.zoneClickHandler(hit);
        } catch {
          // Isolate external click handler errors
        }
      }
    }
  };

  constructor(fps = 12) {
    this.fps = Math.max(4, Math.min(30, Math.round(fps)));
  }

  public mount(canvas: HTMLCanvasElement): void {
    this.detachCanvasListeners();
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    if (typeof document !== 'undefined') {
      this.pixelCanvas = document.createElement('canvas');
      this.pixelCanvas.width = VIRTUAL_WIDTH;
      this.pixelCanvas.height = VIRTUAL_HEIGHT;
      this.pixelCtx = this.pixelCanvas.getContext('2d');
      if (this.pixelCtx) {
        this.pixelCtx.imageSmoothingEnabled = false;
      }
    }

    this.syncDisplayCanvasSize();

    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('click', this.handleClick);

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.handleWindowResize);
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.syncDisplayCanvasSize();
        if (!this.running) {
          this.renderFrame();
        }
      });
      this.resizeObserver.observe(canvas);
    }

    this.renderFrame();
  }

  public setZoneClickHandler(
    handler: ((zone: IslandZone) => void) | null,
  ): void {
    this.zoneClickHandler = handler;
  }

  public setState(state: MirrorState): void {
    const prevState = this.state;
    const prevZone = this.currentZone;
    this.state = state;

    const progressChanged =
      Math.abs(state.progress - prevState.progress) > 0.004 ||
      (state.currentCount !== null && state.currentCount !== prevState.currentCount);
    if (progressChanged && state.zone !== 'idle') {
      this.lastProgressChangeAt = Date.now();
    }

    if (state.zone !== prevZone) {
      this.currentZone = state.zone;
      this.advPath = computePathFromPoint(this.advPos, prevZone, state.zone);
      this.advMoving = this.advPath.length > 0;
    } else if (
      state.zone !== 'idle' &&
      !this.advMoving &&
      (state.completionCount > prevState.completionCount ||
        detectActionCompletion(prevState, state))
    ) {
      this.emitActionCompletionBurst(state);
    }

    if (!this.running) {
      this.renderFrame();
    }
  }

  public setFps(fps: number): void {
    this.fps = Math.max(4, Math.min(30, Math.round(fps)));
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = 0;
    this.syncDisplayCanvasSize();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.renderFrame();
    if (typeof document === 'undefined' || !document.hidden) {
      this.scheduleRaf();
    }
  }

  public stop(): void {
    this.running = false;
    this.cancelRaf();
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange,
      );
    }
  }

  public destroy(): void {
    this.stop();
    this.detachCanvasListeners();
    this.canvas = null;
    this.ctx = null;
    this.pixelCanvas = null;
    this.pixelCtx = null;
    this.particles = [];
    this.floatingText.clear();
  }

  private detachCanvasListeners(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleWindowResize);
    }
    if (!this.canvas) return;
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('click', this.handleClick);
    this.canvas.style.cursor = '';
  }

  private syncDisplayCanvasSize(): void {
    if (!this.canvas) return;
    const dpr =
      typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
        ? Math.min(3, Math.max(1, window.devicePixelRatio))
        : 1;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = rect.width > 0 ? rect.width : VIRTUAL_WIDTH;
    const cssH = rect.height > 0 ? rect.height : VIRTUAL_HEIGHT;
    const backingW = Math.max(VIRTUAL_WIDTH, Math.round(cssW * dpr));
    const backingH = Math.max(VIRTUAL_HEIGHT, Math.round(cssH * dpr));

    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
    }

    const rawScale = Math.min(backingW / VIRTUAL_WIDTH, backingH / VIRTUAL_HEIGHT);
    const nearestInt = Math.round(rawScale);
    const scale =
      rawScale >= 1 && Math.abs(rawScale - nearestInt) < 0.03
        ? nearestInt
        : rawScale;
    const destW = Math.round(VIRTUAL_WIDTH * scale);
    const destH = Math.round(VIRTUAL_HEIGHT * scale);
    const offsetX = Math.floor((backingW - destW) / 2);
    const offsetY = Math.floor((backingH - destH) / 2);

    this.transform = { offsetX, offsetY, destW, destH, scale, dpr };
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  private setHoveredZone(zone: Exclude<IslandZone, 'idle'> | null): void {
    if (this.hoveredZone === zone) return;
    this.hoveredZone = zone;
    if (this.canvas) {
      this.canvas.style.cursor = zone ? 'pointer' : '';
    }
    if (!this.running) {
      this.renderFrame();
    }
  }

  /**
   * Maps viewport client coordinates into virtual 640x360 pixel coordinates.
   */
  private clientToVirtual(clientX: number, clientY: number): Point | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const backingX = ((clientX - rect.left) / rect.width) * this.canvas.width;
    const backingY = ((clientY - rect.top) / rect.height) * this.canvas.height;

    const { offsetX, offsetY, destW, destH } = this.transform;
    const localX = backingX - offsetX;
    const localY = backingY - offsetY;
    if (localX < 0 || localY < 0 || localX > destW || localY > destH) {
      return null;
    }

    return {
      x: (localX / destW) * VIRTUAL_WIDTH,
      y: (localY / destH) * VIRTUAL_HEIGHT,
    };
  }

  private scheduleRaf(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    this.cancelRaf();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  private cancelRaf(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private loop(now: number): void {
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.cancelRaf();
      return;
    }

    const frameInterval = 1000 / this.fps;
    if (this.lastFrameTime === 0 || now - this.lastFrameTime >= frameInterval) {
      this.lastFrameTime = now;
      this.tick = (this.tick + 1) % 24000;
      this.stepSimulation();
      this.renderFrame();
    }
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private getBobOffset(): number {
    return Math.round(Math.sin(this.tick * 0.11) * 1.5);
  }

  private stepSimulation(): void {
    if (this.advPath.length > 0) {
      const stepped = stepAlongPath(
        this.advPos,
        this.advPath,
        WALK_SPEED_PX_PER_TICK,
        this.advFacing,
      );
      this.advPos = stepped.pos;
      this.advPath = stepped.remaining;
      this.advFacing = stepped.facing;
      this.advMoving = !stepped.arrived;
      this.walkFrame = (this.walkFrame + 1) % 4;
      if (stepped.arrived) {
        this.faceBuilding(this.state.zone);
      }
    } else {
      this.advMoving = false;
      this.faceBuilding(this.state.zone);
    }

    // Emit ambient particles when stationed at an active skill
    const activelyProgressing =
      this.state.zone !== 'idle' &&
      Date.now() - this.lastProgressChangeAt < 4000;

    if (!this.advMoving && this.state.zone !== 'idle') {
      this.emitAmbientActionParticles(this.state.zone);
      // Only emit combat hit numbers while MWI is actively progressing (never when paused)
      if (
        this.state.zone === 'combat' &&
        activelyProgressing &&
        this.tick % 16 === 6
      ) {
        const dmg =
          COMBAT_DAMAGE_SAMPLES[this.damageIdx % COMBAT_DAMAGE_SAMPLES.length];
        this.damageIdx += 1;
        const b = ZONE_BUILDINGS.combat;
        this.floatingText.spawn(
          dmg,
          b.x - 10 + ((this.damageIdx % 3) - 1) * 10,
          b.y - 32,
          dmg.startsWith('CRIT') ? '#ffd166' : '#ff6b9d',
          16,
          -1.1,
        );
      }
    }

    this.stepParticles();
    this.floatingText.step();
  }

  private faceBuilding(zone: IslandZone): void {
    if (zone === 'idle') return;
    const anchor = ZONE_ANCHORS[zone];
    const b = ZONE_BUILDINGS[zone];
    if (b.x < anchor.x) {
      this.advFacing = 'left';
    } else if (b.x > anchor.x) {
      this.advFacing = 'right';
    }
  }

  private emitAmbientActionParticles(zone: IslandZone): void {
    if (this.tick % 4 !== 0) return;
    const spec = getActionAnimation(zone);
    const dir = this.advFacing === 'left' ? -1 : 1;
    const originX = this.advPos.x + dir * 10;
    const originY = this.advPos.y - 13;

    this.spawnParticle({
      x: originX,
      y: originY,
      vx: dir * (0.5 + (this.tick % 3) * 0.3),
      vy: -1.1 - (this.tick % 2) * 0.4,
      color: this.tick % 8 === 0 ? spec.primaryColor : spec.secondaryColor,
      size: 2,
      age: 0,
      maxAge: 11,
    });
  }

  private emitActionCompletionBurst(state: MirrorState): void {
    const spec = getActionAnimation(state.zone);
    const bx = this.advPos.x;
    const by = this.advPos.y - 26;

    const xpEntry = state.recentXp[0];
    const xpText =
      xpEntry && xpEntry.amount > 0
        ? `+${Math.round(xpEntry.amount)} XP`
        : spec.defaultXpLabel;

    const lootEntry = state.recentLoot[0];
    const lootText = lootEntry
      ? `+${lootEntry.amount} ${lootEntry.item}`
      : spec.defaultLootLabel;

    this.floatingText.spawn(xpText, bx, by, spec.primaryColor, 22, -0.95);
    if (lootText) {
      this.floatingText.spawn(lootText, bx, by - 12, '#ffd166', 24, -0.85);
    }

    const offsets: readonly [number, number][] = [
      [-1.4, -1.5],
      [1.4, -1.5],
      [-0.8, -2.0],
      [0.8, -2.0],
      [0, -2.3],
    ];
    for (const [vx, vy] of offsets) {
      this.spawnParticle({
        x: bx,
        y: by + 8,
        vx,
        vy,
        color: vx === 0 ? '#ffffff' : spec.primaryColor,
        size: 2,
        age: 0,
        maxAge: 13,
      });
    }
  }

  private spawnParticle(p: Particle): void {
    this.particles.push(p);
    if (this.particles.length > 64) {
      this.particles.splice(0, this.particles.length - 64);
    }
  }

  private stepParticles(): void {
    const next: Particle[] = [];
    for (const p of this.particles) {
      p.age += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      if (p.age < p.maxAge) {
        next.push(p);
      }
    }
    this.particles = next;
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    const pCtx = this.pixelCtx;
    const pCanvas = this.pixelCanvas;
    if (!ctx || !pCtx || !pCanvas || !this.canvas) return;

    pCtx.imageSmoothingEnabled = false;
    const bob = this.getBobOffset();

    // --- PASS 1: Crisp 640x360 pixel art on offscreen buffer ---
    drawCosmosBackdrop(pCtx, this.stars, this.tick);
    drawFloatingIslandTerrain(pCtx, bob, this.tick);
    drawActiveZoneAura(pCtx, this.state.zone, bob, this.tick);

    // Y-sorted rendering of all 13 workstations + adventurer
    const advRender = {
      x: this.advPos.x,
      y: this.advPos.y,
      zone: this.state.zone,
      moving: this.advMoving,
      facing: this.advFacing,
      walkFrame: this.walkFrame,
      tick: this.tick,
    };

    let drewAdventurer = false;
    for (const zone of ACTIVE_ZONES_BY_Y) {
      if (!drewAdventurer && this.advPos.y < ZONE_BUILDINGS[zone].y) {
        drawAdventurer(pCtx, advRender, bob);
        drewAdventurer = true;
      }
      drawZoneBuilding(
        pCtx,
        zone,
        bob,
        this.tick,
        this.state.zone === zone,
        zone === 'combat' ? this.state.monsterName : null,
      );
    }
    if (!drewAdventurer) {
      drawAdventurer(pCtx, advRender, bob);
    }

    drawParticles(pCtx, this.particles);

    // --- BLIT: Nearest-neighbor integer/crisp upscale onto display canvas ---
    ctx.fillStyle = '#060813';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      pCanvas,
      0,
      0,
      VIRTUAL_WIDTH,
      VIRTUAL_HEIGHT,
      this.transform.offsetX,
      this.transform.offsetY,
      this.transform.destW,
      this.transform.destH,
    );

    // --- PASS 2: Razor-sharp native-resolution UI overlays ---
    drawCrispZoneLabels(ctx, this.transform, this.state.zone, this.hoveredZone, bob);
    drawCrispMonsterPlate(ctx, this.transform, this.state, bob);
    drawCrispFloatingTexts(ctx, this.transform, this.floatingText.getActive());
    if (this.hoveredZone) {
      drawCrispZoneTooltip(ctx, this.transform, this.hoveredZone, this.state, bob);
    }
    drawCrispActionHud(ctx, this.transform, this.state);
  }
}
