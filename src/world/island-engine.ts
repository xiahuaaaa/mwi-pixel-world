import { INITIAL_MIRROR_STATE } from '../core/state-mirror.ts';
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
  drawFloatingIslandTerrain,
  drawFloatingTexts,
  drawParticles,
  drawProgressRibbon,
  drawZoneBuilding,
  drawZoneLabels,
  drawZoneTooltip,
} from './sprites.ts';
import type { Particle } from './sprites.ts';
import type { PixelWorldEngine } from './types.ts';

const WALK_SPEED_PX_PER_TICK = 4.6;
const COMBAT_DAMAGE_SAMPLES = ['-184', '-246', '-312', 'CRIT 520!'] as const;

/**
 * Wave 2 High-Craft 16-Bit Panoramic Floating Island Diorama Engine.
 * Renders at 384x216 integer virtual pixels (imageSmoothingEnabled = false)
 * at a throttled 12fps with automatic document.hidden pause, waypoint
 * pathfinding, context-aware action animations, diegetic floating text,
 * and interactive zone hover/click tooltips.
 */
export class IslandDioramaEngine implements PixelWorldEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private state: MirrorState = { ...INITIAL_MIRROR_STATE };
  private fps: number;
  private running = false;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private tick = 0;

  private readonly stars = createStarfield(90);
  private readonly floatingText = new FloatingTextManager(16);
  private particles: Particle[] = [];

  // Adventurer navigation & animation state
  private currentZone: IslandZone = 'idle';
  private advPos: Point = { x: PLAZA_HUB.x, y: PLAZA_HUB.y };
  private advPath: Point[] = [];
  private advFacing: 'left' | 'right' = 'right';
  private advMoving = false;
  private walkFrame = 0;
  private lastProgress = 0;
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
    this.canvas.width = VIRTUAL_WIDTH;
    this.canvas.height = VIRTUAL_HEIGHT;
    this.ctx = canvas.getContext('2d');
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('click', this.handleClick);
    this.renderFrame();
  }

  public setZoneClickHandler(
    handler: ((zone: IslandZone) => void) | null,
  ): void {
    this.zoneClickHandler = handler;
  }

  public setState(state: MirrorState): void {
    const prevZone = this.currentZone;
    const prevProgress = this.lastProgress;
    this.state = state;
    this.lastProgress = state.progress;

    if (state.zone !== prevZone) {
      this.currentZone = state.zone;
      this.advPath = computePathFromPoint(this.advPos, prevZone, state.zone);
      this.advMoving = this.advPath.length > 0;
    } else if (
      state.zone !== 'idle' &&
      !this.advMoving &&
      ((prevProgress > 0.65 && state.progress < 0.35) ||
        (prevProgress < 0.99 && state.progress >= 0.99))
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
    this.particles = [];
    this.floatingText.clear();
  }

  private detachCanvasListeners(): void {
    if (!this.canvas) return;
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('click', this.handleClick);
    this.canvas.style.cursor = '';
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
   * Maps viewport client coordinates to virtual 384x216 coordinates,
   * accounting for CSS `object-fit: contain` letterboxing.
   */
  private clientToVirtual(clientX: number, clientY: number): Point | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const targetAspect = VIRTUAL_WIDTH / VIRTUAL_HEIGHT;
    const rectAspect = rect.width / rect.height;

    let renderW = rect.width;
    let renderH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (rectAspect > targetAspect) {
      renderW = rect.height * targetAspect;
      offsetX = (rect.width - renderW) / 2;
    } else {
      renderH = rect.width / targetAspect;
      offsetY = (rect.height - renderH) / 2;
    }

    const localX = clientX - rect.left - offsetX;
    const localY = clientY - rect.top - offsetY;
    if (localX < 0 || localY < 0 || localX > renderW || localY > renderH) {
      return null;
    }

    return {
      x: (localX / renderW) * VIRTUAL_WIDTH,
      y: (localY / renderH) * VIRTUAL_HEIGHT,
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
    return Math.round(Math.sin(this.tick * 0.12) * 1.2);
  }

  private stepSimulation(): void {
    // 1. Advance adventurer along waypoint path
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

    // 2. Emit ambient context-aware action particles when stationed
    if (!this.advMoving && this.state.zone !== 'idle') {
      this.emitAmbientActionParticles(this.state.zone);
      if (this.state.zone === 'combat' && this.tick % 16 === 6) {
        const dmg =
          COMBAT_DAMAGE_SAMPLES[this.damageIdx % COMBAT_DAMAGE_SAMPLES.length];
        this.damageIdx += 1;
        const b = ZONE_BUILDINGS.combat;
        this.floatingText.spawn(
          dmg,
          b.x + ((this.damageIdx % 3) - 1) * 7,
          b.y - 24,
          dmg.startsWith('CRIT') ? '#ffd166' : '#ff6b9d',
          16,
          -0.8,
        );
      }
    }

    // 3. Step particles and floating text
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
    const originX = this.advPos.x + dir * 7;
    const originY = this.advPos.y - 9;

    this.spawnParticle({
      x: originX,
      y: originY,
      vx: dir * (0.4 + (this.tick % 3) * 0.25),
      vy: -0.9 - (this.tick % 2) * 0.35,
      color: this.tick % 8 === 0 ? spec.primaryColor : spec.secondaryColor,
      size: 2,
      age: 0,
      maxAge: 10,
    });
  }

  private emitActionCompletionBurst(state: MirrorState): void {
    const spec = getActionAnimation(state.zone);
    const bx = this.advPos.x;
    const by = this.advPos.y - 18;

    const xpEntry = state.recentXp[0];
    const xpText =
      xpEntry && xpEntry.amount > 0
        ? `+${Math.round(xpEntry.amount)} XP`
        : spec.defaultXpLabel;

    const lootEntry = state.recentLoot[0];
    const lootText = lootEntry
      ? `+${lootEntry.amount} ${lootEntry.item}`
      : spec.defaultLootLabel;

    this.floatingText.spawn(xpText, bx, by, spec.primaryColor, 22, -0.65);
    if (lootText) {
      this.floatingText.spawn(lootText, bx, by - 9, '#ffd166', 24, -0.55);
    }

    // Sparkle celebration burst
    const offsets: readonly [number, number][] = [
      [-1.1, -1.2],
      [1.1, -1.2],
      [-0.6, -1.6],
      [0.6, -1.6],
      [0, -1.8],
    ];
    for (const [vx, vy] of offsets) {
      this.spawnParticle({
        x: bx,
        y: by + 6,
        vx,
        vy,
        color: vx === 0 ? '#ffffff' : spec.primaryColor,
        size: 2,
        age: 0,
        maxAge: 12,
      });
    }
  }

  private spawnParticle(p: Particle): void {
    this.particles.push(p);
    if (this.particles.length > 48) {
      this.particles.splice(0, this.particles.length - 48);
    }
  }

  private stepParticles(): void {
    const next: Particle[] = [];
    for (const p of this.particles) {
      p.age += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // gentle gravity
      if (p.age < p.maxAge) {
        next.push(p);
      }
    }
    this.particles = next;
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const bob = this.getBobOffset();

    // 1. Deep cosmos sky, nebula, stars, shooting stars, moon, distant islets
    drawCosmosBackdrop(ctx, this.stars, this.tick);

    // 2. Multi-tiered floating island cliff, crystals, waterfalls, turf & cobblestone plaza
    drawFloatingIslandTerrain(ctx, bob, this.tick);

    // 3. Active zone ground aura
    drawActiveZoneAura(ctx, this.state.zone, bob, this.tick);

    // 4. Back-row buildings (Workshop y=86, Grove y=94, Labyrinth y=94)
    drawZoneBuilding(ctx, 'crafting', bob, this.tick, this.state.zone === 'crafting');
    drawZoneBuilding(ctx, 'woodcutting', bob, this.tick, this.state.zone === 'woodcutting');
    drawZoneBuilding(ctx, 'labyrinth', bob, this.tick, this.state.zone === 'labyrinth');

    // 5. Middle-row buildings (Milking Pasture y=124, Dragon Portal y=124)
    drawZoneBuilding(ctx, 'milking', bob, this.tick, this.state.zone === 'milking');
    drawZoneBuilding(ctx, 'combat', bob, this.tick, this.state.zone === 'combat');

    // 6. Y-sorted adventurer & front-row Galactic Market (y=148)
    const advRender = {
      x: this.advPos.x,
      y: this.advPos.y,
      zone: this.state.zone,
      moving: this.advMoving,
      facing: this.advFacing,
      walkFrame: this.walkFrame,
      tick: this.tick,
    };

    if (this.advPos.y < ZONE_BUILDINGS.market.y - 4) {
      drawAdventurer(ctx, advRender, bob);
      drawZoneBuilding(ctx, 'market', bob, this.tick, this.state.zone === 'market');
    } else {
      drawZoneBuilding(ctx, 'market', bob, this.tick, this.state.zone === 'market');
      drawAdventurer(ctx, advRender, bob);
    }

    // 7. Particles & diegetic floating text (+XP, loot pops, damage numbers)
    drawParticles(ctx, this.particles);
    drawFloatingTexts(ctx, this.floatingText.getActive());

    // 8. Zone labels, interactive hover tooltip & bottom progress ribbon
    drawZoneLabels(ctx, this.state.zone, this.hoveredZone, bob);
    if (this.hoveredZone) {
      drawZoneTooltip(ctx, this.hoveredZone, this.state, bob);
    }
    drawProgressRibbon(ctx, this.state);
  }
}
