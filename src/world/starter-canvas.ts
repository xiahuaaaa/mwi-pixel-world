import { INITIAL_MIRROR_STATE } from '../core/state-mirror.ts';
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import { ISLAND_ZONES, ZONE_MAP } from './types.ts';
import type { PixelWorldEngine } from './types.ts';

const LOGICAL_W = 320;
const LOGICAL_H = 180;

interface Star {
  x: number;
  y: number;
  phase: number;
  bright: boolean;
}

function createStarfield(count: number): Star[] {
  const stars: Star[] = [];
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.floor(nextRand() * LOGICAL_W),
      y: Math.floor(nextRand() * (LOGICAL_H * 0.62)),
      phase: Math.floor(nextRand() * 24),
      bright: nextRand() > 0.72,
    });
  }
  return stars;
}

/**
 * Wave 1 Starter 16-bit Floating Island Canvas.
 * Renders at 320x180 integer pixel coordinates (imageSmoothingEnabled = false)
 * at a throttled 12fps and pauses automatically when document.hidden is true.
 */
export class StarterPixelWorldEngine implements PixelWorldEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private state: MirrorState = { ...INITIAL_MIRROR_STATE };
  private fps: number;
  private running = false;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private tick = 0;
  private readonly stars = createStarfield(56);

  private readonly handleVisibilityChange = (): void => {
    if (!this.running) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.cancelRaf();
    } else {
      this.lastFrameTime = 0;
      this.scheduleRaf();
    }
  };

  constructor(fps = 12) {
    this.fps = Math.max(4, Math.min(30, Math.round(fps)));
  }

  public mount(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.canvas.width = LOGICAL_W;
    this.canvas.height = LOGICAL_H;
    this.ctx = canvas.getContext('2d');
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }
    this.renderFrame();
  }

  public setState(state: MirrorState): void {
    this.state = state;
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
    this.canvas = null;
    this.ctx = null;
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
      this.tick = (this.tick + 1) % 12000;
      this.renderFrame();
    }
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const bob = Math.round(Math.sin(this.tick * 0.14) * 1.5);

    this.drawSkyAndNebula(ctx);
    this.drawClouds(ctx);
    this.drawFloatingIsland(ctx, bob);
    this.drawZoneLandmarks(ctx, bob);
    this.drawActiveZoneBeacon(ctx, bob);
    this.drawCharacter(ctx, bob);
    this.drawZoneLabels(ctx, bob);
    this.drawProgressRibbon(ctx);
  }

  private drawSkyAndNebula(ctx: CanvasRenderingContext2D): void {
    // Stepped midnight-indigo pixel sky bands
    const bands = [
      { y: 0, h: 36, color: '#090b16' },
      { y: 36, h: 36, color: '#0c0e1a' },
      { y: 72, h: 42, color: '#11162b' },
      { y: 114, h: 36, color: '#171e3a' },
      { y: 150, h: 30, color: '#13172b' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, LOGICAL_W, b.h);
    }

    // Subtle Milky Way diagonal pixel band
    ctx.fillStyle = 'rgba(126, 200, 255, 0.06)';
    for (let i = 0; i < 18; i++) {
      const x = 18 + i * 16;
      const y = 42 - Math.floor(i * 1.5) + ((i % 2) * 3);
      ctx.fillRect(x, y, 22, 10);
    }

    // Twinkling pixel stars
    for (const s of this.stars) {
      const twinkle = (this.tick + s.phase) % 18;
      if (twinkle < 3) {
        ctx.fillStyle = '#47568f';
      } else if (s.bright && twinkle > 13) {
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = s.bright ? '#b8d7ff' : '#7486c4';
      }
      ctx.fillRect(s.x, s.y, 1, 1);
      if (s.bright && twinkle > 14) {
        ctx.fillStyle = 'rgba(184, 215, 255, 0.45)';
        ctx.fillRect(s.x - 1, s.y, 3, 1);
        ctx.fillRect(s.x, s.y - 1, 1, 3);
      }
    }

    // Crescent pixel moon
    ctx.fillStyle = '#f5e2a8';
    ctx.fillRect(274, 18, 10, 10);
    ctx.fillRect(272, 20, 14, 6);
    ctx.fillStyle = '#090b16';
    ctx.fillRect(277, 18, 8, 8);
  }

  private drawClouds(ctx: CanvasRenderingContext2D): void {
    const offset1 = Math.floor((this.tick * 0.25) % (LOGICAL_W + 60)) - 30;
    const offset2 = Math.floor((this.tick * 0.15 + 160) % (LOGICAL_W + 60)) - 30;

    this.drawCloud(ctx, offset1, 44, '#1d2547', '#293460');
    this.drawCloud(ctx, offset2, 30, '#18203f', '#243059');
  }

  private drawCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    shadow: string,
    light: string,
  ): void {
    ctx.fillStyle = shadow;
    ctx.fillRect(x, y + 3, 30, 5);
    ctx.fillStyle = light;
    ctx.fillRect(x + 4, y, 18, 5);
    ctx.fillRect(x + 9, y - 2, 10, 3);
  }

  private drawFloatingIsland(ctx: CanvasRenderingContext2D, bob: number): void {
    const baseY = 92 + bob;

    // Lower floating rock underside (stepped inverted pyramid)
    const rockLayers = [
      { x: 46, y: baseY + 14, w: 228, h: 10, c: '#3a3554' },
      { x: 58, y: baseY + 24, w: 204, h: 9, c: '#2f2b47' },
      { x: 76, y: baseY + 33, w: 168, h: 8, c: '#26233b' },
      { x: 102, y: baseY + 41, w: 116, h: 7, c: '#1e1b30' },
      { x: 132, y: baseY + 48, w: 56, h: 6, c: '#171526' },
      { x: 148, y: baseY + 54, w: 24, h: 5, c: '#121020' },
    ];
    for (const layer of rockLayers) {
      ctx.fillStyle = layer.c;
      ctx.fillRect(layer.x, layer.y, layer.w, layer.h);
    }

    // Rock highlight facets
    ctx.fillStyle = '#4e4870';
    ctx.fillRect(54, baseY + 16, 40, 4);
    ctx.fillRect(128, baseY + 18, 60, 4);
    ctx.fillRect(216, baseY + 16, 42, 4);

    // Dangling glowing crystal & roots under island
    ctx.fillStyle = '#4b6852';
    ctx.fillRect(92, baseY + 38, 2, 12);
    ctx.fillRect(224, baseY + 34, 2, 10);
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(158, baseY + 58, 4, 6);

    // Dirt rim
    ctx.fillStyle = '#5c4638';
    ctx.fillRect(42, baseY + 8, 236, 8);
    ctx.fillStyle = '#47342a';
    ctx.fillRect(46, baseY + 13, 228, 3);

    // Lush 16-bit grassy plateau top
    ctx.fillStyle = '#326e53';
    ctx.fillRect(40, baseY - 12, 240, 22);
    ctx.fillStyle = '#3f8a64';
    ctx.fillRect(48, baseY - 18, 224, 18);
    ctx.fillStyle = '#53ab76';
    ctx.fillRect(64, baseY - 22, 192, 10);

    // Central cobblestone plaza & paths
    ctx.fillStyle = '#596385';
    ctx.fillRect(142, baseY - 6, 36, 14);
    ctx.fillStyle = '#7582ad';
    ctx.fillRect(146, baseY - 4, 28, 10);
    // Paths connecting zones
    ctx.fillStyle = '#6c5a49';
    ctx.fillRect(72, baseY + 2, 176, 3);
    ctx.fillRect(158, baseY - 12, 4, 24);

    // Animated pixel waterfall on right cliff edge
    const wfFrame = this.tick % 6;
    ctx.fillStyle = '#4c9be8';
    ctx.fillRect(246, baseY + 4, 8, 44);
    ctx.fillStyle = '#9ee8ff';
    for (let y = 0; y < 40; y += 8) {
      ctx.fillRect(248, baseY + 6 + ((y + wfFrame * 2) % 40), 3, 4);
    }
  }

  private drawZoneLandmarks(ctx: CanvasRenderingContext2D, bob: number): void {
    // 1. Milking Pasture (fence + pixel cow)
    const milk = ZONE_MAP.milking;
    const mx = Math.round(milk.nx * LOGICAL_W);
    const my = Math.round(milk.ny * LOGICAL_H) + bob;
    ctx.fillStyle = '#8c6244';
    ctx.fillRect(mx - 14, my - 2, 28, 2);
    ctx.fillRect(mx - 12, my - 5, 2, 7);
    ctx.fillRect(mx + 10, my - 5, 2, 7);
    // Mini pixel cow
    ctx.fillStyle = '#f2f5ff';
    ctx.fillRect(mx - 6, my - 9, 10, 6);
    ctx.fillStyle = '#252a40';
    ctx.fillRect(mx - 4, my - 8, 3, 3);
    ctx.fillRect(mx + 1, my - 7, 2, 2);
    ctx.fillStyle = '#f2f5ff';
    ctx.fillRect(mx + 4, my - 10, 4, 4);

    // 2. Whispering Grove (layered pixel pines)
    const wood = ZONE_MAP.woodcutting;
    const wx = Math.round(wood.nx * LOGICAL_W);
    const wy = Math.round(wood.ny * LOGICAL_H) + bob;
    this.drawPixelTree(ctx, wx - 8, wy - 2, '#245943', '#3fa36d');
    this.drawPixelTree(ctx, wx + 4, wy + 1, '#1d4a38', '#338c5c');

    // 3. Artisan Forge (stone hearth + animated ember + chimney smoke)
    const craft = ZONE_MAP.crafting;
    const cx = Math.round(craft.nx * LOGICAL_W);
    const cy = Math.round(craft.ny * LOGICAL_H) + bob;
    ctx.fillStyle = '#4e5673';
    ctx.fillRect(cx - 10, cy - 12, 20, 12);
    ctx.fillStyle = '#733c48';
    ctx.fillRect(cx - 12, cy - 16, 24, 5);
    ctx.fillStyle = '#3d4561';
    ctx.fillRect(cx + 4, cy - 22, 5, 7);
    // Glowing forge hearth
    ctx.fillStyle = this.tick % 4 < 2 ? '#ff9d42' : '#ffd166';
    ctx.fillRect(cx - 4, cy - 5, 8, 5);
    // Smoke puff
    const smokeY = cy - 25 - (this.tick % 8);
    ctx.fillStyle = 'rgba(200, 214, 255, 0.55)';
    ctx.fillRect(cx + 5, smokeY, 3, 3);
    ctx.fillRect(cx + 7, smokeY - 3, 2, 2);

    // 4. Mystic Labyrinth (stone portal archway + flickering torch)
    const lab = ZONE_MAP.labyrinth;
    const lx = Math.round(lab.nx * LOGICAL_W);
    const ly = Math.round(lab.ny * LOGICAL_H) + bob;
    ctx.fillStyle = '#534978';
    ctx.fillRect(lx - 9, ly - 14, 4, 14);
    ctx.fillRect(lx + 5, ly - 14, 4, 14);
    ctx.fillRect(lx - 10, ly - 17, 20, 4);
    ctx.fillStyle = '#1c1533';
    ctx.fillRect(lx - 5, ly - 13, 10, 13);
    ctx.fillStyle = this.tick % 6 < 3 ? '#c792ff' : '#8f5fe8';
    ctx.fillRect(lx - 2, ly - 10, 4, 6);

    // 5. Starlight Arena (combat crystal & banner)
    const combat = ZONE_MAP.combat;
    const bx = Math.round(combat.nx * LOGICAL_W);
    const by = Math.round(combat.ny * LOGICAL_H) + bob;
    ctx.fillStyle = '#47304d';
    ctx.fillRect(bx - 12, by - 2, 24, 4);
    ctx.fillStyle = this.tick % 8 < 4 ? '#ff5c8a' : '#ff8fab';
    ctx.fillRect(bx - 3, by - 16, 6, 12);
    ctx.fillRect(bx - 1, by - 19, 2, 3);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(bx + 8, by - 13, 2, 11);
    ctx.fillStyle = '#e63956';
    ctx.fillRect(bx + 10, by - 13, 5, 4);

    // 6. Sky Market (striped pixel awning stall)
    const market = ZONE_MAP.market;
    const kx = Math.round(market.nx * LOGICAL_W);
    const ky = Math.round(market.ny * LOGICAL_H) + bob;
    ctx.fillStyle = '#7a5438';
    ctx.fillRect(kx - 10, ky - 4, 20, 5);
    ctx.fillRect(kx - 9, ky - 11, 2, 7);
    ctx.fillRect(kx + 7, ky - 11, 2, 7);
    // Striped awning
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e85d75' : '#f5e2a8';
      ctx.fillRect(kx - 11 + i * 4, ky - 14, 4, 4);
    }
  }

  private drawPixelTree(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dark: string,
    light: string,
  ): void {
    ctx.fillStyle = '#6b4730';
    ctx.fillRect(x - 1, y - 5, 3, 6);
    ctx.fillStyle = dark;
    ctx.fillRect(x - 6, y - 10, 13, 6);
    ctx.fillRect(x - 4, y - 15, 9, 5);
    ctx.fillStyle = light;
    ctx.fillRect(x - 4, y - 11, 9, 4);
    ctx.fillRect(x - 2, y - 16, 5, 4);
  }

  private drawActiveZoneBeacon(ctx: CanvasRenderingContext2D, bob: number): void {
    const active = ZONE_MAP[this.state.zone] ?? ZONE_MAP.idle;
    const x = Math.round(active.nx * LOGICAL_W);
    const y = Math.round(active.ny * LOGICAL_H) + bob;
    const pulse = this.tick % 8 < 4 ? 1 : 0;

    // Glowing pixel ring on ground
    ctx.strokeStyle = active.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 14 - pulse, y - 4, 28 + pulse * 2, 9);

    // Subtle vertical light beam
    ctx.fillStyle = 'rgba(126, 200, 255, 0.14)';
    ctx.fillRect(x - 4, y - 34, 8, 30);
  }

  private drawCharacter(ctx: CanvasRenderingContext2D, bob: number): void {
    const target = ZONE_MAP[this.state.zone] ?? ZONE_MAP.idle;
    const x = Math.round(target.nx * LOGICAL_W);
    const step = this.state.zone === 'idle' ? 0 : this.tick % 6 < 3 ? -1 : 0;
    const y = Math.round(target.ny * LOGICAL_H) + bob + step;

    // Shadow
    ctx.fillStyle = 'rgba(9, 11, 22, 0.55)';
    ctx.fillRect(x - 4, y + 1, 8, 2);

    // Little 16-bit adventurer sprite
    ctx.fillStyle = '#2d4785'; // legs/boots
    ctx.fillRect(x - 3, y - 2, 2, 3);
    ctx.fillRect(x + 1, y - 2, 2, 3);
    ctx.fillStyle = target.accent; // tunic
    ctx.fillRect(x - 3, y - 7, 6, 5);
    ctx.fillStyle = '#ffe0bd'; // head
    ctx.fillRect(x - 2, y - 11, 4, 4);
    ctx.fillStyle = '#f5c96b'; // starlight hat / crown
    ctx.fillRect(x - 3, y - 13, 6, 2);
    ctx.fillRect(x - 1, y - 15, 2, 2);

    // Animated action sparkle above character
    if (this.state.zone !== 'idle' && this.tick % 4 < 2) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 6, y - 14, 2, 2);
      ctx.fillStyle = target.accent;
      ctx.fillRect(x - 8, y - 12, 2, 2);
    }
  }

  private drawZoneLabels(ctx: CanvasRenderingContext2D, bob: number): void {
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';

    for (const z of ISLAND_ZONES) {
      const x = Math.round(z.nx * LOGICAL_W);
      const y = Math.round(z.ny * LOGICAL_H) + bob + 13;
      const isActive = this.state.zone === z.id;
      const text = z.labelEn.toUpperCase();
      const padW = text.length * 4 + 6;

      ctx.fillStyle = isActive
        ? 'rgba(19, 23, 43, 0.94)'
        : 'rgba(12, 14, 26, 0.72)';
      ctx.fillRect(x - Math.floor(padW / 2), y - 6, padW, 8);

      if (isActive) {
        ctx.strokeStyle = z.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(x - Math.floor(padW / 2), y - 6, padW, 8);
      }

      ctx.fillStyle = isActive ? z.accent : '#9aa7d1';
      ctx.fillText(text, x, y);
    }
  }

  private drawProgressRibbon(ctx: CanvasRenderingContext2D): void {
    const active = ZONE_MAP[this.state.zone] ?? ZONE_MAP.idle;
    const barW = 144;
    const barH = 7;
    const x = Math.floor((LOGICAL_W - barW) / 2);
    const y = LOGICAL_H - 14;

    ctx.fillStyle = '#0c0e1a';
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
    ctx.strokeStyle = '#3d4b80';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1.5, y - 1.5, barW + 3, barH + 3);

    const fillW = Math.round(barW * Math.max(0, Math.min(1, this.state.progress)));
    if (fillW > 0) {
      ctx.fillStyle = active.accent;
      ctx.fillRect(x, y, fillW, barH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(x, y, fillW, 2);
    }
  }
}

export function getZoneLabel(zone: IslandZone): string {
  const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
  return `${meta.labelCn} · ${meta.labelEn}`;
}
