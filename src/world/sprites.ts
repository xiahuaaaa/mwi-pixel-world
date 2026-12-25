import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type { FloatingTextItem, Point } from './pathfinding.ts';
import {
  PLAZA_HUB,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  ZONE_ANCHORS,
  ZONE_APPROACH_WAYPOINTS,
  ZONE_BUILDINGS,
} from './pathfinding.ts';
import { ISLAND_ZONES, ZONE_MAP } from './types.ts';

export interface StarSpec {
  readonly x: number;
  readonly y: number;
  readonly phase: number;
  readonly color: string;
  readonly bright: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  age: number;
  maxAge: number;
}

export interface AdventurerRenderState {
  readonly x: number;
  readonly y: number;
  readonly zone: IslandZone;
  readonly moving: boolean;
  readonly facing: 'left' | 'right';
  readonly walkFrame: number;
  readonly tick: number;
}

export interface ScreenTransform {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly destW: number;
  readonly destH: number;
  readonly scale: number;
  readonly dpr: number;
}

const OUTLINE = '#0d1020';
const STAR_COLORS = ['#ffffff', '#b8d7ff', '#ffe394', '#ffb3d9', '#c792ff'];

export function createStarfield(count = 140): StarSpec[] {
  const stars: StarSpec[] = [];
  let seed = 4219;
  const nextRand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const bright = nextRand() > 0.72;
    const color =
      STAR_COLORS[Math.floor(nextRand() * STAR_COLORS.length)] ?? '#ffffff';
    stars.push({
      x: Math.floor(nextRand() * VIRTUAL_WIDTH),
      y: Math.floor(nextRand() * (VIRTUAL_HEIGHT * 0.9)),
      phase: Math.floor(nextRand() * 32),
      color,
      bright,
    });
  }
  return stars;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Draws a 1px dark-outlined filled rectangle (classic 16-bit pixel craft). */
function box(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = OUTLINE,
): void {
  px(ctx, x, y, w, h, outline);
  if (w > 2 && h > 2) {
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }
}

/** Draws a soft dithered ground shadow oval. */
function shadowOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void {
  px(ctx, cx - rx, cy - ry + 1, rx * 2, Math.max(1, ry * 2 - 2), 'rgba(9, 11, 22, 0.38)');
  px(ctx, cx - rx + 2, cy - ry, Math.max(2, rx * 2 - 4), ry * 2, 'rgba(9, 11, 22, 0.44)');
}

/**
 * 1. Deep Cosmos Backdrop (640x360): stepped indigo/violet sky, Milky Way nebula,
 * twinkling multi-color stars, staggered shooting stars, crescent moon, distant islets & clouds.
 */
export function drawCosmosBackdrop(
  ctx: CanvasRenderingContext2D,
  stars: readonly StarSpec[],
  tick: number,
): void {
  const bands = [
    { y: 0, h: 56, color: '#060813' },
    { y: 56, h: 66, color: '#0a0e20' },
    { y: 122, h: 78, color: '#10162e' },
    { y: 200, h: 82, color: '#151d3b' },
    { y: 282, h: 78, color: '#0f1429' },
  ];
  for (const b of bands) {
    px(ctx, 0, b.y, VIRTUAL_WIDTH, b.h, b.color);
  }

  // Diagonal Milky Way nebula sweep
  for (let i = 0; i < 32; i++) {
    const nx = 8 + i * 20;
    const ny = 82 - Math.floor(i * 1.8) + (i % 3) * 6;
    px(ctx, nx, ny, 38, 16, 'rgba(104, 152, 255, 0.05)');
    if (i % 2 === 0) {
      px(ctx, nx + 8, ny - 6, 26, 11, 'rgba(199, 146, 255, 0.048)');
    }
    if (i % 3 === 1) {
      px(ctx, nx + 6, ny + 8, 22, 9, 'rgba(126, 224, 180, 0.036)');
    }
  }
  px(ctx, 64, 248, 512, 40, 'rgba(126, 160, 255, 0.045)');
  px(ctx, 140, 264, 360, 28, 'rgba(199, 146, 255, 0.04)');

  // Twinkling stars
  for (const s of stars) {
    const phase = (tick + s.phase) % 24;
    if (phase < 3) {
      px(ctx, s.x, s.y, 1, 1, '#394575');
    } else if (s.bright && phase >= 18) {
      px(ctx, s.x, s.y, 1, 1, '#ffffff');
      px(ctx, s.x - 1, s.y, 3, 1, 'rgba(200, 224, 255, 0.48)');
      px(ctx, s.x, s.y - 1, 1, 3, 'rgba(200, 224, 255, 0.48)');
    } else {
      px(ctx, s.x, s.y, 1, 1, s.color);
    }
  }

  // Shooting stars
  drawShootingStar(ctx, tick, 0, 92, 24, 1, 0.5);
  drawShootingStar(ctx, tick, 48, 440, 18, -1, 0.42);

  // Crescent pixel moon (top-right, below HUD strip)
  px(ctx, 566, 28, 22, 22, 'rgba(245, 226, 168, 0.12)');
  px(ctx, 570, 31, 14, 14, '#f5e2a8');
  px(ctx, 568, 34, 18, 8, '#f5e2a8');
  px(ctx, 571, 30, 8, 2, '#fff5d6');
  px(ctx, 575, 31, 11, 12, '#060813');

  // Distant floating mini-islets
  const driftA = Math.round(Math.sin(tick * 0.07) * 1.4);
  const driftB = Math.round(Math.cos(tick * 0.06) * 1.4);
  drawMiniIslet(ctx, 26, 76 + driftA, 28);
  drawMiniIslet(ctx, 582, 92 + driftB, 24);
  drawMiniIslet(ctx, 54, 286 + driftB, 18);
  drawMiniIslet(ctx, 566, 294 + driftA, 20);

  // Drifting cosmic clouds
  const c1 = ((tick * 0.35) % (VIRTUAL_WIDTH + 120)) - 60;
  const c2 = ((tick * 0.22 + 320) % (VIRTUAL_WIDTH + 120)) - 60;
  drawCosmicCloud(ctx, c1, 52, '#161f3d', '#222e59');
  drawCosmicCloud(ctx, c2, 36, '#131a34', '#1d274b');
}

function drawShootingStar(
  ctx: CanvasRenderingContext2D,
  tick: number,
  offset: number,
  startX: number,
  startY: number,
  dirX: number,
  slopeY: number,
): void {
  const cycle = (tick + offset) % 96;
  if (cycle > 16) return;
  const headX = startX + dirX * cycle * 6;
  const headY = startY + cycle * 6 * slopeY;
  px(ctx, headX, headY, 2, 2, '#ffffff');
  px(ctx, headX - dirX * 4, headY - 2, 3, 1, '#b8d7ff');
  px(ctx, headX - dirX * 9, headY - 4, 3, 1, 'rgba(184, 215, 255, 0.55)');
  px(ctx, headX - dirX * 14, headY - 7, 3, 1, 'rgba(184, 215, 255, 0.22)');
}

function drawMiniIslet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
): void {
  px(ctx, x, y, w, 4, '#245242');
  px(ctx, x + 2, y - 2, w - 4, 3, '#3b7d63');
  px(ctx, x + 3, y + 4, w - 6, 4, '#26243d');
  px(ctx, x + 6, y + 8, Math.max(4, w - 12), 4, '#1a182b');
  px(ctx, x + Math.floor(w / 2) - 1, y + 12, 2, 4, '#7ec8ff');
}

function drawCosmicCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shadow: string,
  light: string,
): void {
  px(ctx, x, y + 4, 54, 7, shadow);
  px(ctx, x + 6, y, 34, 7, light);
  px(ctx, x + 15, y - 3, 18, 4, light);
}

/**
 * 2. Multi-Tiered Floating Island Terrain (640x360):
 * stepped rocky cliff underside with facets, crevices, hanging vines, arcane crystals,
 * twin animated waterfalls, lush 4-shade emerald plateau, cobblestone network & starlit plaza.
 */
export function drawFloatingIslandTerrain(
  ctx: CanvasRenderingContext2D,
  bob: number,
  tick: number,
): void {
  const baseY = 186 + bob;

  // --- Rocky floating cliff underside ---
  const cliffTiers = [
    { x: 52, y: baseY + 62, w: 536, h: 14, c: '#3d3759' },
    { x: 74, y: baseY + 76, w: 492, h: 14, c: '#322d4a' },
    { x: 108, y: baseY + 90, w: 424, h: 13, c: '#28243d' },
    { x: 154, y: baseY + 103, w: 332, h: 12, c: '#201c33' },
    { x: 208, y: baseY + 115, w: 224, h: 11, c: '#181529' },
    { x: 258, y: baseY + 126, w: 124, h: 9, c: '#121020' },
    { x: 294, y: baseY + 135, w: 52, h: 8, c: '#0d0b18' },
  ];
  for (const t of cliffTiers) {
    px(ctx, t.x - 1, t.y, t.w + 2, t.h + 1, OUTLINE);
    px(ctx, t.x, t.y, t.w, t.h, t.c);
  }

  // Faceted rock highlights & dark vertical crevices
  px(ctx, 68, baseY + 65, 86, 5, '#544d78');
  px(ctx, 210, baseY + 66, 128, 5, '#544d78');
  px(ctx, 434, baseY + 65, 114, 5, '#544d78');
  px(ctx, 122, baseY + 82, 74, 4, '#443e63');
  px(ctx, 342, baseY + 84, 96, 4, '#443e63');
  px(ctx, 186, baseY + 70, 4, 28, '#151224');
  px(ctx, 386, baseY + 72, 4, 30, '#151224');
  px(ctx, 274, baseY + 94, 4, 24, '#110e1d');

  // Hanging moss vines
  const vines = [
    { x: 116, y: baseY + 84, h: 22 },
    { x: 194, y: baseY + 98, h: 24 },
    { x: 422, y: baseY + 94, h: 22 },
    { x: 504, y: baseY + 76, h: 18 },
  ];
  for (const v of vines) {
    px(ctx, v.x, v.y, 2, v.h, '#2c4f3b');
    px(ctx, v.x + 1, v.y + 4, 1, v.h - 6, '#4d8263');
  }

  // Glowing arcane crystals embedded beneath cliff
  const pulse = tick % 12 < 6;
  drawHangingCrystal(ctx, 318, baseY + 139, pulse ? '#9ee8ff' : '#7ec8ff', '#4b86c9');
  drawHangingCrystal(ctx, 226, baseY + 122, pulse ? '#d5a8ff' : '#b278f5', '#6e42a8');
  drawHangingCrystal(ctx, 404, baseY + 120, pulse ? '#9ee8ff' : '#7ec8ff', '#4b86c9');

  // --- Dirt & root overhang rim ---
  px(ctx, 46, baseY + 50, 548, 13, '#5e4537');
  px(ctx, 50, baseY + 58, 540, 5, '#422e23');
  for (let gx = 54; gx < 584; gx += 16) {
    const toothH = 4 + ((gx * 7) % 4);
    px(ctx, gx, baseY + 49, 8, toothH, '#266146');
    px(ctx, gx + 1, baseY + 49, 6, Math.max(2, toothH - 2), '#337a57');
  }

  // --- Multi-layered Lush Emerald Plateau ---
  px(ctx, 42, baseY - 26, 556, 78, OUTLINE);
  px(ctx, 44, baseY - 24, 552, 74, '#245941');
  px(ctx, 60, baseY - 46, 520, 96, '#2d6e50');
  px(ctx, 84, baseY - 68, 472, 114, '#39875f');
  px(ctx, 118, baseY - 82, 404, 114, '#479c6d');
  px(ctx, 168, baseY - 88, 304, 72, '#53ad78');

  // Dithered turf texture & subtle elevation bands
  for (let gx = 92; gx < 548; gx += 18) {
    px(ctx, gx, baseY - 58 + ((gx % 3) * 8), 5, 2, '#5ebc84');
    px(ctx, gx + 7, baseY + 16 + ((gx % 2) * 7), 5, 2, '#2a664a');
  }

  // Twin animated cosmic waterfalls spilling off the island flanks
  drawWaterfall(ctx, 74, baseY + 46, 72, tick, 0);
  drawWaterfall(ctx, 554, baseY + 44, 76, tick, 4);

  // Cobblestone pathways & central starlit plaza
  drawCobblestoneNetwork(ctx, bob, tick);

  // Animated grass tufts & wildflowers
  const sway = tick % 16 < 8 ? 0 : 1;
  const tufts: readonly Point[] = [
    { x: 66, y: baseY - 6 },
    { x: 152, y: baseY - 48 },
    { x: 242, y: baseY - 62 },
    { x: 382, y: baseY - 62 },
    { x: 468, y: baseY - 46 },
    { x: 562, y: baseY - 8 },
    { x: 168, y: baseY + 34 },
    { x: 472, y: baseY + 36 },
  ];
  for (const t of tufts) {
    px(ctx, t.x, t.y, 1, 4, '#1f4d38');
    px(ctx, t.x + 1 + sway, t.y - 1, 1, 4, '#72d18e');
    px(ctx, t.x + 3, t.y, 1, 3, '#58b57d');
  }

  const flowers = [
    { x: 84, y: baseY + 34, c: '#ffd166' },
    { x: 144, y: baseY + 26, c: '#ff9ec4' },
    { x: 204, y: baseY + 40, c: '#9ee8ff' },
    { x: 424, y: baseY + 38, c: '#ffd166' },
    { x: 518, y: baseY + 34, c: '#ff9ec4' },
    { x: 294, y: baseY - 12, c: '#ffffff' },
    { x: 344, y: baseY - 12, c: '#9ee8ff' },
  ];
  for (const f of flowers) {
    px(ctx, f.x, f.y + 1, 1, 2, '#2a7048');
    px(ctx, f.x, f.y, 2, 2, f.c);
  }
}

function drawHangingCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bright: string,
  dark: string,
): void {
  px(ctx, x - 3, y, 6, 8, OUTLINE);
  px(ctx, x - 2, y + 1, 4, 7, dark);
  px(ctx, x - 1, y + 2, 2, 8, bright);
  px(ctx, x, y + 10, 1, 2, '#ffffff');
}

function drawWaterfall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  tick: number,
  phase: number,
): void {
  px(ctx, x - 3, y - 3, 18, 5, '#4c9be8');
  px(ctx, x - 2, y - 3, 16, 2, '#9ee8ff');
  px(ctx, x - 1, y, 14, height, '#2560a8');
  px(ctx, x, y, 12, height, '#3d88d9');
  px(ctx, x + 3, y, 6, height, '#68b8f7');

  const f = (tick + phase) % 10;
  for (let dy = 0; dy < height - 6; dy += 10) {
    const sy = y + ((dy + f * 2) % (height - 6));
    px(ctx, x + 2, sy, 2, 5, '#b8f0ff');
    px(ctx, x + 8, y + ((dy + f * 2 + 5) % (height - 6)), 2, 4, '#e0faff');
  }

  const mist = tick % 6 < 3 ? 0 : 2;
  px(ctx, x - 3 - mist, y + height - 3, 18 + mist * 2, 4, 'rgba(158, 232, 255, 0.48)');
  px(ctx, x + 1, y + height + 1, 10, 2, 'rgba(184, 240, 255, 0.25)');
}

function drawCobblestonePathSegment(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
): void {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(dist / 5));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(from.x + (to.x - from.x) * t);
    const y = Math.round(from.y + (to.y - from.y) * t);
    px(ctx, x - 4, y - 3, 9, 6, '#39405c');
    px(ctx, x - 3, y - 2, 7, 4, i % 2 === 0 ? '#7884ad' : '#657199');
    px(ctx, x - 2, y - 2, 3, 1, '#98a5cf');
  }
}

function drawCobblestoneNetwork(
  ctx: CanvasRenderingContext2D,
  bob: number,
  tick: number,
): void {
  const hub: Point = { x: PLAZA_HUB.x, y: PLAZA_HUB.y + bob };

  for (const z of ISLAND_ZONES) {
    const anchor = ZONE_ANCHORS[z.id];
    const elbows = ZONE_APPROACH_WAYPOINTS[z.id] ?? [];
    const chain: Point[] = [
      hub,
      ...elbows.map((p) => ({ x: p.x, y: p.y + bob })),
      { x: anchor.x, y: anchor.y + bob },
    ];
    for (let i = 0; i < chain.length - 1; i++) {
      drawCobblestonePathSegment(ctx, chain[i], chain[i + 1]);
    }
  }

  // Central Starlit Plaza (octagonal stone tile mosaic)
  px(ctx, hub.x - 32, hub.y - 14, 64, 28, OUTLINE);
  px(ctx, hub.x - 30, hub.y - 13, 60, 26, '#485278');
  px(ctx, hub.x - 26, hub.y - 16, 52, 32, '#485278');
  px(ctx, hub.x - 28, hub.y - 11, 56, 22, '#6976a3');
  px(ctx, hub.x - 22, hub.y - 14, 44, 28, '#7b89ba');
  // Inlaid golden-cyan compass star
  const glow = tick % 10 < 5 ? '#ffd166' : '#9ee8ff';
  px(ctx, hub.x - 7, hub.y - 1, 15, 3, glow);
  px(ctx, hub.x - 1, hub.y - 7, 3, 15, glow);
  px(ctx, hub.x - 3, hub.y - 3, 7, 7, '#58648f');
  px(ctx, hub.x - 2, hub.y - 2, 5, 5, glow);
  px(ctx, hub.x - 1, hub.y - 1, 3, 3, '#ffffff');

  // 4 plaza corner lanterns
  const lanterns: readonly Point[] = [
    { x: hub.x - 28, y: hub.y - 12 },
    { x: hub.x + 26, y: hub.y - 12 },
    { x: hub.x - 28, y: hub.y + 10 },
    { x: hub.x + 26, y: hub.y + 10 },
  ];
  for (const l of lanterns) {
    px(ctx, l.x, l.y - 5, 3, 7, '#232942');
    px(ctx, l.x, l.y - 7, 3, 3, tick % 8 < 4 ? '#ffd166' : '#ffab40');
    px(ctx, l.x + 1, l.y - 6, 1, 1, '#ffffff');
  }
}

/**
 * 3. All 13 Distinct, High-Detail 16-Bit Skill Workstations & Props (640x360)
 */
export function drawZoneBuilding(
  ctx: CanvasRenderingContext2D,
  zone: Exclude<IslandZone, 'idle'>,
  bob: number,
  tick: number,
  isActive: boolean,
  monsterName?: string | null,
): void {
  const b = ZONE_BUILDINGS[zone];
  const x = b.x;
  const y = b.y + bob;

  switch (zone) {
    case 'milking':
      drawMilkingPasture(ctx, x, y, tick, isActive);
      break;
    case 'foraging':
      drawForagingGarden(ctx, x, y, tick, isActive);
      break;
    case 'woodcutting':
      drawAncientGrove(ctx, x, y, tick, isActive);
      break;
    case 'cheesesmithing':
      drawCheeseForge(ctx, x, y, tick, isActive);
      break;
    case 'crafting':
      drawCraftingBench(ctx, x, y, tick, isActive);
      break;
    case 'tailoring':
      drawTailoringLoom(ctx, x, y, tick, isActive);
      break;
    case 'cooking':
      drawCookingHearth(ctx, x, y, tick, isActive);
      break;
    case 'brewing':
      drawBrewingPavilion(ctx, x, y, tick, isActive);
      break;
    case 'alchemy':
      drawAlchemyCauldron(ctx, x, y, tick, isActive);
      break;
    case 'enhancing':
      drawEnhancingAltar(ctx, x, y, tick, isActive);
      break;
    case 'labyrinth':
      drawLabyrinthGate(ctx, x, y, tick, isActive);
      break;
    case 'combat':
      drawCombatArena(ctx, x, y, tick, isActive, monsterName ?? null);
      break;
    case 'market':
      drawGalacticMarket(ctx, x, y, tick, isActive);
      break;
  }
}

/** 1. 神圣牧场 (Milking Pasture) */
function drawMilkingPasture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  px(ctx, x - 30, y - 10, 60, 24, '#347550');
  px(ctx, x - 26, y - 7, 52, 18, '#4ba16b');

  // Back wooden fence with 1px outlines
  box(ctx, x - 30, y - 16, 60, 4, '#a6744c');
  box(ctx, x - 30, y - 11, 60, 4, '#875a38');
  for (let fx = x - 30; fx <= x + 26; fx += 14) {
    box(ctx, fx, y - 20, 5, 14, '#70472b');
    px(ctx, fx + 2, y - 19, 1, 12, '#bf8a5e');
  }

  // Golden hay bale
  box(ctx, x - 27, y - 7, 13, 9, '#d9a43b');
  px(ctx, x - 26, y - 6, 11, 4, '#f5d061');
  px(ctx, x - 25, y - 2, 9, 1, '#9c6e22');

  // Two Cosmic Cows
  drawCosmicCow(ctx, x - 6, y - 1, tick, tick % 12 < 6 ? 0 : 1, 1);
  drawCosmicCow(ctx, x + 13, y - 8, tick + 5, (tick + 3) % 10 < 5 ? 0 : 1, -1);

  // Gleaming milk pails
  box(ctx, x + 15, y + 2, 8, 8, '#a6b7db');
  px(ctx, x + 17, y + 3, 4, 6, '#d4e2ff');
  px(ctx, x + 16, y + 2, 6, 2, '#ffffff');
  if (isActive && tick % 6 < 3) {
    px(ctx, x + 18, y - 2, 2, 3, '#ffffff');
  }

  // Front fence rail
  box(ctx, x - 30, y + 10, 38, 4, '#a6744c');
  box(ctx, x - 30, y + 7, 5, 10, '#70472b');
  box(ctx, x - 12, y + 7, 5, 10, '#70472b');
  box(ctx, x + 4, y + 7, 5, 10, '#70472b');
}

function drawCosmicCow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  headBob: number,
  dir: 1 | -1,
): void {
  shadowOval(ctx, x, y + 5, 9, 2);
  px(ctx, x - 7, y + 2, 3, 4, '#24417a');
  px(ctx, x - 2, y + 2, 3, 4, '#24417a');
  px(ctx, x + 4, y + 2, 3, 4, '#24417a');
  box(ctx, x - 8, y - 7, 17, 10, '#4e94e8');
  px(ctx, x - 6, y - 6, 13, 3, '#8ad4ff');
  px(ctx, x - 4, y - 4, 3, 3, '#e8f7ff');
  px(ctx, x + 3, y - 3, 3, 2, '#ffd166');
  const wag = tick % 8 < 4 ? 0 : 1;
  px(ctx, dir === 1 ? x - 10 : x + 9, y - 4 + wag, 2, 3, '#8ad4ff');
  const hx = dir === 1 ? x + 6 : x - 12;
  const hy = y - 9 + headBob;
  box(ctx, hx, hy, 7, 7, '#72b8ff');
  px(ctx, hx + 1, hy + 4, 5, 2, '#ffbfd6');
  px(ctx, hx + (dir === 1 ? 4 : 2), hy + 2, 1, 1, OUTLINE);
  px(ctx, hx, hy - 3, 2, 3, '#ffd166');
  px(ctx, hx + 5, hy - 3, 2, 3, '#ffd166');
}

/** 2. 星光花圃 (Foraging Garden) */
function drawForagingGarden(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 9, 26, 5);
  // Timber-bordered raised garden bed
  box(ctx, x - 26, y - 6, 52, 18, '#5c3c24');
  px(ctx, x - 24, y - 4, 48, 14, '#473021');
  px(ctx, x - 22, y - 3, 44, 12, '#3b6e4a');

  // Lush star-fruit & berry bushes
  const sway = tick % 10 < 5 ? 0 : 1;
  box(ctx, x - 22, y - 14, 18, 13, '#1f6b47');
  px(ctx, x - 20, y - 13, 14, 7, '#349462');
  px(ctx, x - 18, y - 10, 3, 3, '#ff5c8a');
  px(ctx, x - 11, y - 11, 3, 3, '#ffd166');

  // Glowing starlight mushroom cluster (center)
  box(ctx, x - 2, y - 12, 10, 8, '#9ef58c');
  px(ctx, x, y - 11, 6, 4, '#d9ffcf');
  px(ctx, x + 2, y - 4, 3, 5, '#e8e0d0');

  // Radiant fiber & blossom bush (right)
  box(ctx, x + 8, y - 15 + sway, 16, 14, '#297a54');
  px(ctx, x + 10, y - 14 + sway, 12, 7, '#4bbf82');
  px(ctx, x + 13, y - 12 + sway, 3, 3, '#9ee8ff');
  px(ctx, x + 18, y - 9 + sway, 3, 3, '#ff9ec4');

  // Woven foraging basket in front
  box(ctx, x + 14, y + 3, 10, 8, '#b88346');
  px(ctx, x + 16, y + 4, 6, 2, '#ffd166');
  px(ctx, x + 18, y + 2, 2, 2, '#ff5c8a');

  // Orbiting fireflies
  const fx = x - 8 + Math.round(Math.sin(tick * 0.28) * 12);
  const fy = y - 16 + Math.round(Math.cos(tick * 0.25) * 4);
  px(ctx, fx, fy, 2, 2, isActive || tick % 6 < 3 ? '#fff3a1' : '#9ef58c');
}

/** 3. 远古林地 (Ancient Grove / Woodcutting) */
function drawAncientGrove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 4, 28, 7);

  // Gnarled ancient trunk with dark outline & bark grain
  box(ctx, x - 9, y - 22, 18, 26, '#593928');
  px(ctx, x - 6, y - 20, 6, 22, '#784e38');
  px(ctx, x + 2, y - 20, 4, 22, '#42291c');
  // Flared roots
  box(ctx, x - 14, y - 2, 7, 6, '#593928');
  box(ctx, x + 7, y - 2, 7, 6, '#593928');

  // Glowing cyan arcane rune carved in trunk
  const rune = tick % 10 < 5 ? '#7efce0' : '#4ec4b6';
  px(ctx, x - 1, y - 15, 2, 7, rune);
  px(ctx, x - 3, y - 12, 6, 2, rune);

  // Multi-tiered shimmering arcane canopy (1px outlined)
  const leafShift = tick % 12 < 6 ? 0 : 1;
  box(ctx, x - 28, y - 34, 56, 17, '#184a38');
  box(ctx, x - 24, y - 42, 48, 16, '#246e50');
  box(ctx, x - 18, y - 49, 36, 14, '#339166');
  box(ctx, x - 11, y - 54, 22, 9, '#49b57f');
  px(ctx, x - 18 + leafShift, y - 37, 12, 4, '#6ee39d');
  px(ctx, x + 4 - leafShift, y - 42, 11, 4, '#7efce0');
  px(ctx, x - 6, y - 50, 12, 4, '#9ef5c0');
  if (isActive) {
    px(ctx, x - 20, y - 31, 2, 2, '#d4fff5');
    px(ctx, x + 18, y - 35, 2, 2, '#d4fff5');
  }

  // Cut tree stump with rings (right)
  box(ctx, x + 15, y - 4, 13, 9, '#6b452f');
  px(ctx, x + 16, y - 6, 11, 3, '#d4a36a');
  px(ctx, x + 19, y - 5, 5, 1, '#9c6e3b');

  // Stacked arcane logs (left)
  box(ctx, x - 26, y - 2, 12, 6, '#784e38');
  px(ctx, x - 24, y - 1, 8, 2, '#a6744c');
  px(ctx, x - 15, y - 1, 2, 3, '#d4a36a');
}

/** 4. 奶酪铁砧 (Cheesesmithing Forge) */
function drawCheeseForge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 28, 6);

  // Stone chimney + rising smoke
  box(ctx, x + 11, y - 42, 10, 22, '#4e5878');
  px(ctx, x + 13, y - 40, 3, 18, '#6e7ba3');
  box(ctx, x + 9, y - 44, 14, 4, '#7b89b5');
  const s1 = tick % 14;
  const s2 = (tick + 7) % 14;
  px(ctx, x + 14 + Math.floor(s1 / 4), y - 48 - s1, 5, 4, 'rgba(215, 228, 255, 0.58)');
  px(ctx, x + 15 + Math.floor(s2 / 3), y - 49 - s2, 4, 4, 'rgba(180, 196, 235, 0.36)');

  // Brick & timber workshop walls
  box(ctx, x - 22, y - 22, 44, 26, '#4c5473');
  // Subtle brick lines
  px(ctx, x - 20, y - 14, 40, 1, '#363d57');
  px(ctx, x - 20, y - 6, 40, 1, '#363d57');
  // Timber posts
  px(ctx, x - 21, y - 21, 4, 24, '#734a30');
  px(ctx, x + 17, y - 21, 4, 24, '#734a30');

  // Shingled gable roof
  box(ctx, x - 26, y - 27, 52, 6, '#59273a');
  box(ctx, x - 22, y - 32, 44, 6, '#7a354e');
  box(ctx, x - 16, y - 37, 32, 6, '#9c4563');
  box(ctx, x - 10, y - 40, 20, 4, '#bd5c7b');
  px(ctx, x - 24, y - 23, 48, 2, '#ffd166');

  // Open glowing forge hearth
  box(ctx, x - 9, y - 13, 18, 15, '#191426');
  const ff = tick % 6;
  px(ctx, x - 7, y - 10, 14, 11, ff < 3 ? '#e85d2a' : '#ff7b33');
  px(ctx, x - 5, y - 8, 10, 8, ff < 2 ? '#ffae42' : '#ffd166');
  px(ctx, x - 2, y - 5, 4, 4, '#fff6cc');

  // Horned Iron Anvil (outside front-left)
  box(ctx, x - 29, y - 5, 12, 4, '#9aa8cf');
  px(ctx, x - 26, y - 1, 6, 4, '#5a6485');
  box(ctx, x - 28, y + 2, 10, 4, '#3d4561');
  if (isActive && tick % 4 < 2) {
    px(ctx, x - 24, y - 9, 2, 2, '#ffd166');
    px(ctx, x - 20, y - 7, 2, 2, '#ff8c42');
  }
}

/** 5. 制作工台 (Crafting Bench) */
function drawCraftingBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 26, 5);

  // Back wooden canopy frame & tool pegboard
  box(ctx, x - 22, y - 28, 44, 24, '#593b25');
  px(ctx, x - 20, y - 26, 40, 20, '#785134');
  // Slanted wooden roof awning
  box(ctx, x - 25, y - 34, 50, 7, '#3c5e8c');
  px(ctx, x - 23, y - 33, 46, 3, '#5884bf');
  px(ctx, x - 23, y - 28, 46, 1, '#e6c27a');

  // Pegboard tools (saw, wrench, blueprint)
  px(ctx, x - 16, y - 23, 3, 10, '#c7d6f5'); // saw
  px(ctx, x - 17, y - 24, 5, 3, '#a66b38');
  box(ctx, x - 5, y - 24, 12, 9, '#2b5ca3'); // blueprint
  px(ctx, x - 3, y - 21, 8, 1, '#9ee8ff');
  px(ctx, x - 3, y - 18, 6, 1, '#9ee8ff');
  px(ctx, x + 12, y - 23, 3, 9, '#d9a43b'); // mallet

  // Heavy wood-grain crafting workbench
  box(ctx, x - 24, y - 8, 48, 13, '#8c5d3a');
  px(ctx, x - 22, y - 7, 44, 4, '#bf8758');
  px(ctx, x - 22, y - 2, 44, 1, '#5e3c24');

  // Glowing gem / gear being crafted on bench
  const shine = tick % 6 < 3 || isActive;
  box(ctx, x - 4, y - 12, 8, 6, shine ? '#7efce0' : '#4ec4b6');
  if (shine) {
    px(ctx, x - 1, y - 15, 2, 2, '#ffffff');
  }
  // Wooden planks leaning on right
  box(ctx, x + 16, y - 4, 8, 9, '#a6744c');
}

/** 6. 缝纫纺车 (Tailoring Loom) */
function drawTailoringLoom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 26, 5);

  // Timber frame posts
  box(ctx, x - 22, y - 26, 4, 30, '#6e472b');
  box(ctx, x + 18, y - 26, 4, 30, '#6e472b');

  // Pastel rose & cream striped awning
  for (let i = 0; i < 8; i++) {
    const c = i % 2 === 0 ? '#d966a0' : '#ffe6f2';
    px(ctx, x - 24 + i * 6, y - 33, 6, 8, c);
    px(ctx, x - 24 + i * 6, y - 25, 6, 2, i % 2 === 0 ? '#9e3e6f' : '#d6b2c4');
  }
  px(ctx, x - 25, y - 34, 50, 1, OUTLINE);

  // Wooden weaving loom & spinning wheel
  box(ctx, x - 16, y - 20, 20, 22, '#875938');
  px(ctx, x - 14, y - 18, 16, 16, '#261e36');
  // Draped woven radiant silk fabric on loom
  const weaveShift = isActive && tick % 6 < 3 ? 1 : 0;
  px(ctx, x - 12, y - 16, 12, 13, '#ff9ed2');
  px(ctx, x - 12, y - 12 + weaveShift, 12, 2, '#fff0f8');
  px(ctx, x - 12, y - 7 + weaveShift, 12, 2, '#c792ff');

  // Spinning wheel (right)
  box(ctx, x + 6, y - 14, 10, 10, '#bf8a5e');
  px(ctx, x + 8, y - 12, 6, 6, '#3b271a');
  px(ctx, x + 10, y - 10, 2, 2, tick % 4 < 2 ? '#ffd166' : '#ffffff');

  // Bolts of colorful cloth stacked in front
  box(ctx, x + 6, y - 2, 11, 6, '#7ec8ff');
  box(ctx, x + 8, y - 6, 9, 5, '#ff9ed2');
}

/** 7. 像素灶台 (Cooking Hearth) */
function drawCookingHearth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 24, 5);

  // Brick stove base & tiled hood
  box(ctx, x - 20, y - 14, 24, 19, '#8c4a3e');
  px(ctx, x - 18, y - 12, 20, 3, '#b56353');
  px(ctx, x - 18, y - 5, 20, 1, '#5e2e26');
  // Warm firebox
  box(ctx, x - 14, y - 5, 12, 9, '#1c1218');
  px(ctx, x - 12, y - 2, 8, 5, tick % 6 < 3 ? '#ff7b33' : '#ffd166');

  // Simmering copper pot on stove
  box(ctx, x - 15, y - 22, 14, 9, '#c77238');
  px(ctx, x - 13, y - 21, 10, 3, '#f2a15e');
  px(ctx, x - 13, y - 23, 10, 2, '#ffe394'); // simmering stew

  // Rising steam puffs
  const st = tick % 10;
  px(ctx, x - 11, y - 26 - Math.floor(st / 2), 3, 3, 'rgba(255, 250, 235, 0.72)');
  if (isActive || tick % 4 < 2) {
    px(ctx, x - 6, y - 29 - Math.floor(((st + 5) % 10) / 2), 3, 3, 'rgba(255, 240, 210, 0.55)');
  }

  // Wooden prep table with star pie (right)
  box(ctx, x + 4, y - 10, 18, 14, '#875938');
  px(ctx, x + 6, y - 9, 14, 3, '#bf8758');
  box(ctx, x + 8, y - 14, 10, 5, '#f2c95c'); // pie
  px(ctx, x + 11, y - 13, 4, 2, '#ff6b9d');
}

/** 8. 冲泡茶炉 (Brewing Tea Kiln) */
function drawBrewingPavilion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 25, 5);

  // Curved-eave tea pavilion roof
  box(ctx, x - 24, y - 26, 48, 6, '#1f5e59');
  box(ctx, x - 19, y - 31, 38, 6, '#2d827a');
  box(ctx, x - 12, y - 34, 24, 4, '#45ad9f');
  px(ctx, x - 26, y - 23, 52, 2, '#7ce8d0');

  // Timber pillars
  box(ctx, x - 19, y - 21, 4, 24, '#5e3c24');
  box(ctx, x + 15, y - 21, 4, 24, '#5e3c24');

  // Tea counter & glowing brass kettle
  box(ctx, x - 16, y - 8, 32, 11, '#784e32');
  px(ctx, x - 14, y - 7, 28, 3, '#a8744f');

  // Brass tea kettle with glowing emerald tea steam
  box(ctx, x - 9, y - 16, 12, 9, '#d9a43b');
  px(ctx, x - 7, y - 15, 8, 3, '#ffe394');
  px(ctx, x + 3, y - 14, 3, 2, '#d9a43b'); // spout
  // Porcelain teacups
  box(ctx, x + 7, y - 12, 5, 5, '#e8f7ff');
  px(ctx, x + 8, y - 11, 3, 2, '#7ce8d0');

  // Rising fragrant tea steam
  const steamY = tick % 8;
  px(ctx, x - 4, y - 20 - Math.floor(steamY / 2), 2, 3, 'rgba(124, 232, 208, 0.78)');
  if (isActive) {
    px(ctx, x + 2, y - 19 - Math.floor(((steamY + 4) % 8) / 2), 2, 2, '#ffffff');
  }

  // Hanging paper lantern
  box(ctx, x - 15, y - 20, 5, 6, tick % 8 < 4 ? '#ff8a5b' : '#ffd166');
}

/** 9. 炼金坩埚 (Alchemy Cauldron) */
function drawAlchemyCauldron(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 24, 5);

  // Carved stone arcane dais
  box(ctx, x - 22, y - 3, 44, 8, '#4a436b');
  px(ctx, x - 20, y - 2, 40, 2, '#6c6399');

  // Potion bottle rack (back-left)
  box(ctx, x - 21, y - 26, 16, 23, '#5c3c24');
  px(ctx, x - 19, y - 24, 12, 19, '#2b1e38');
  px(ctx, x - 18, y - 22, 3, 5, '#ff5c8a'); // ruby flask
  px(ctx, x - 13, y - 22, 3, 5, '#7efce0'); // cyan flask
  px(ctx, x - 18, y - 14, 3, 5, '#ffd166'); // gold flask
  px(ctx, x - 13, y - 14, 3, 5, '#b48cff'); // violet flask

  // Large iron bubbling cauldron (center-right)
  box(ctx, x - 2, y - 16, 20, 14, '#2a2e45');
  px(ctx, x, y - 14, 16, 10, '#3e4466');
  box(ctx, x - 4, y - 18, 24, 4, '#545c85');
  // Glowing transmutation brew
  const brewColor = tick % 6 < 3 ? '#7ee081' : '#b48cff';
  px(ctx, x, y - 17, 16, 3, brewColor);

  // Rising alchemy bubbles
  const b1 = tick % 8;
  const b2 = (tick + 4) % 8;
  px(ctx, x + 4, y - 21 - b1, 3, 3, '#b8ffb8');
  px(ctx, x + 11, y - 20 - b2, 2, 2, isActive ? '#ffffff' : '#d5a8ff');
}

/** 10. 强化祭坛 (Enhancing Altar) */
function drawEnhancingAltar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 24, 5);

  // Stepped obsidian & gold runic pedestal
  box(ctx, x - 22, y - 4, 44, 9, '#2e2545');
  box(ctx, x - 16, y - 10, 32, 7, '#433566');
  box(ctx, x - 10, y - 16, 20, 7, '#5a478a');
  px(ctx, x - 14, y - 9, 28, 1, '#ffd166');
  px(ctx, x - 8, y - 15, 16, 1, '#7efce0');

  // Subtle vertical enhancement beam when active
  if (isActive) {
    px(ctx, x - 5, y - 42, 10, 26, 'rgba(126, 252, 224, 0.18)');
    px(ctx, x - 2, y - 44, 4, 28, 'rgba(255, 255, 255, 0.28)');
  }

  // Levitating faceted Starlight Enhancement Crystal
  const floatY = Math.round(Math.sin(tick * 0.25) * 2);
  box(ctx, x - 6, y - 32 + floatY, 12, 12, '#4ec4b6');
  px(ctx, x - 4, y - 34 + floatY, 8, 16, '#7efce0');
  px(ctx, x - 2, y - 32 + floatY, 4, 10, '#d9fff6');
  px(ctx, x - 1, y - 30 + floatY, 2, 4, '#ffffff');

  // Orbiting golden/cyan enhancement runes
  const ox1 = x + Math.round(Math.cos(tick * 0.3) * 15);
  const oy1 = y - 24 + Math.round(Math.sin(tick * 0.3) * 5);
  const ox2 = x - Math.round(Math.cos(tick * 0.3) * 15);
  const oy2 = y - 24 - Math.round(Math.sin(tick * 0.3) * 5);
  px(ctx, ox1, oy1, 3, 3, '#ffd166');
  px(ctx, ox2, oy2, 3, 3, '#7efce0');
}

/** 11. 迷宫石门 (Labyrinth Gate) */
function drawLabyrinthGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 4, 24, 5);

  // Carved stone archway
  box(ctx, x - 22, y - 34, 44, 38, '#4a426e');
  box(ctx, x - 24, y - 38, 48, 8, '#61578f');
  box(ctx, x - 18, y - 42, 36, 5, '#786cad');
  // Stone seams & moss
  px(ctx, x - 20, y - 22, 9, 1, '#2b2542');
  px(ctx, x + 11, y - 16, 9, 1, '#2b2542');
  px(ctx, x - 20, y - 36, 6, 3, '#3b8259');
  px(ctx, x + 14, y - 37, 5, 3, '#3b8259');
  // Runic keystone
  box(ctx, x - 4, y - 38, 8, 7, tick % 8 < 4 ? '#c792ff' : '#9ee8ff');

  // Swirling indigo runic portal interior
  box(ctx, x - 11, y - 28, 22, 30, '#160f30');
  px(ctx, x - 9, y - 26, 18, 26, '#2a1c5c');
  const swirl = tick % 8;
  px(ctx, x - 6, y - 22, 12, 19, swirl < 4 ? '#5230a1' : '#6b40c9');
  px(ctx, x - 3, y - 18, 6, 10, swirl % 4 < 2 ? '#c792ff' : '#9c6bf5');
  const rx = x + Math.round(Math.cos(tick * 0.38) * 5);
  const ry = y - 14 + Math.round(Math.sin(tick * 0.38) * 6);
  px(ctx, rx, ry, 2, 2, '#f0e2ff');

  // Twin flickering wall torches
  const fl = tick % 4;
  drawTorch(ctx, x - 18, y - 18, fl, isActive);
  drawTorch(ctx, x + 15, y - 18, (fl + 2) % 4, isActive);
}

function drawTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  bright: boolean,
): void {
  px(ctx, x, y, 3, 7, '#4a3525');
  px(ctx, x - 2, y - 4, 7, 5, bright ? 'rgba(255, 180, 66, 0.35)' : 'rgba(255, 160, 66, 0.2)');
  px(ctx, x, y - 4, 3, 4, frame < 2 ? '#ff8c42' : '#ffd166');
  px(ctx, x + (frame % 2), y - 6, 2, 2, '#fff5cc');
}

/** 12. 星座战阵 (Combat Arena + Live Monster Sprite) */
function drawCombatArena(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
  monsterName: string | null,
): void {
  // Stepped obsidian battle dais
  box(ctx, x - 34, y - 2, 68, 12, '#241830');
  box(ctx, x - 28, y - 6, 56, 7, '#3a264f');
  px(ctx, x - 24, y - 5, 48, 2, '#5c3c7a');

  // Jagged obsidian & amethyst portal backdrop (shifted slightly right)
  const px0 = x + 6;
  box(ctx, px0 - 18, y - 38, 36, 34, '#36214a');
  px(ctx, px0 - 16, y - 44, 5, 8, '#6b3f91');
  px(ctx, px0 + 11, y - 44, 5, 8, '#6b3f91');
  px(ctx, px0 - 3, y - 46, 6, 8, '#a855f7');

  // Swirling cosmic rift
  box(ctx, px0 - 11, y - 34, 22, 28, '#210b30');
  const rp = tick % 6;
  px(ctx, px0 - 9, y - 32, 18, 24, rp < 3 ? '#581c87' : '#701a75');
  px(ctx, px0 - 6, y - 28, 12, 16, rp % 3 === 0 ? '#c026d3' : '#9333ea');
  px(ctx, px0 - 3, y - 24, 6, 8, '#f472b6');

  // Rendered Monster Sprite in front of rift (adapts palette to monster type)
  const lower = (monsterName ?? '').toLowerCase();
  const isSlime = /slime|史莱姆|ooze/.test(lower);
  const isGolem = /golem|傀儡|石像|bear/.test(lower);
  const isConstellation = /constellation|星|神殿|eye|眼球/.test(lower);

  const mBob = tick % 8 < 4 ? 0 : -1;
  const mx = x - 12;
  const my = y - 6 + mBob;
  shadowOval(ctx, mx, y - 1, 12, 3);

  if (isSlime) {
    box(ctx, mx - 10, my - 12, 20, 12, '#34d399');
    px(ctx, mx - 7, my - 10, 6, 4, '#a7f3d0');
    px(ctx, mx - 4, my - 7, 2, 2, OUTLINE);
    px(ctx, mx + 2, my - 7, 2, 2, OUTLINE);
  } else if (isGolem) {
    box(ctx, mx - 10, my - 20, 20, 18, '#64748b');
    px(ctx, mx - 8, my - 18, 16, 6, '#94a3b8');
    px(ctx, mx - 5, my - 15, 3, 2, '#ffd166');
    px(ctx, mx + 2, my - 15, 3, 2, '#ffd166');
  } else if (isConstellation) {
    box(ctx, mx - 9, my - 24, 18, 18, '#3b2d7a');
    px(ctx, mx - 6, my - 21, 12, 12, '#6366f1');
    px(ctx, mx - 3, my - 18, 6, 6, '#ffd166');
    px(ctx, mx - 1, my - 16, 2, 2, '#ffffff');
  } else {
    // Default Dragon / Boss sprite (winged crimson-violet dragon)
    // Wings
    px(ctx, mx - 16, my - 22, 7, 10, '#6b1d45');
    px(ctx, mx + 9, my - 22, 7, 10, '#6b1d45');
    // Body & armored belly
    box(ctx, mx - 9, my - 18, 18, 16, '#8f244d');
    px(ctx, mx - 5, my - 13, 10, 9, '#d97757');
    // Horned Dragon Head
    box(ctx, mx - 8, my - 27, 16, 11, '#b32d5e');
    px(ctx, mx - 10, my - 31, 3, 5, '#ffd166');
    px(ctx, mx + 7, my - 31, 3, 5, '#ffd166');
    const eye = tick % 8 < 4 ? '#ffd166' : '#ff3b6b';
    px(ctx, mx - 5, my - 23, 3, 2, eye);
    px(ctx, mx + 2, my - 23, 3, 2, eye);
  }

  // Active combat slash & magic VFX
  if (isActive) {
    const sp = tick % 6;
    if (sp < 3) {
      px(ctx, mx - 12 + sp * 5, my - 24 + sp * 4, 10, 2, '#ffffff');
      px(ctx, mx - 13 + sp * 5, my - 23 + sp * 4, 8, 2, '#ff6b9d');
    } else {
      px(ctx, mx - 8, my - 16, 16, 2, '#c792ff');
      px(ctx, mx - 2, my - 22, 4, 14, '#ffd166');
    }
  }
}

/** 13. 银河交易所 (Galactic Market) */
function drawGalacticMarket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  shadowOval(ctx, x, y + 6, 32, 6);

  // Timber frame posts
  box(ctx, x - 26, y - 24, 4, 27, '#633f26');
  box(ctx, x + 22, y - 24, 4, 27, '#633f26');

  // Friendly pixel merchant NPC
  box(ctx, x - 4, y - 21, 8, 8, '#ffe0bd');
  box(ctx, x - 6, y - 24, 12, 4, '#5894e8');
  box(ctx, x - 6, y - 14, 12, 8, '#4b3b8c');

  // Wood-grain market counter
  box(ctx, x - 28, y - 9, 56, 13, '#875938');
  px(ctx, x - 26, y - 8, 52, 3, '#c28a5d');

  // Gold coin stacks & glowing gems
  box(ctx, x - 21, y - 13, 9, 5, '#f5c96b');
  px(ctx, x - 19, y - 15, 5, 2, '#fff2b2');
  box(ctx, x + 8, y - 13, 5, 5, '#7efce0');
  box(ctx, x + 15, y - 13, 5, 5, '#ff6b9d');
  if (tick % 6 < 3 || isActive) {
    px(ctx, x - 18, y - 17, 2, 2, '#ffffff');
    px(ctx, x + 10, y - 16, 2, 2, '#ffffff');
  }

  // Red-and-gold scalloped striped awning
  for (let i = 0; i < 10; i++) {
    const c = i % 2 === 0 ? '#d94862' : '#f5d78e';
    px(ctx, x - 30 + i * 6, y - 32, 6, 9, c);
    px(ctx, x - 30 + i * 6, y - 23, 6, 3, i % 2 === 0 ? '#9c2d42' : '#c9a659');
  }
  px(ctx, x - 31, y - 33, 62, 1, OUTLINE);

  // Hanging lantern & wooden crates
  box(ctx, x - 22, y - 21, 4, 5, tick % 8 < 4 ? '#ffd166' : '#ffab40');
  box(ctx, x + 27, y - 6, 10, 9, '#9c6b46');
  box(ctx, x - 37, y - 5, 9, 8, '#875938');
}

/**
 * 4. Active Zone Ground Aura (640x360)
 */
export function drawActiveZoneAura(
  ctx: CanvasRenderingContext2D,
  zone: IslandZone,
  bob: number,
  tick: number,
): void {
  const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
  const b = ZONE_BUILDINGS[zone] ?? PLAZA_HUB;
  const x = b.x;
  const y = b.y + bob;
  const pulse = tick % 10 < 5 ? 2 : 0;

  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(
    Math.round(x - 32 - pulse) + 0.5,
    Math.round(y - 8) + 0.5,
    64 + pulse * 2,
    18,
  );
}

/**
 * 5. Upgraded 16-Bit Adventurer Sprite (1px dark outline, 4-frame walk, 13 distinct tools)
 */
export function drawAdventurer(
  ctx: CanvasRenderingContext2D,
  adv: AdventurerRenderState,
  bob: number,
): void {
  const x = Math.round(adv.x);
  const meta = ZONE_MAP[adv.zone] ?? ZONE_MAP.idle;
  const dir = adv.facing === 'left' ? -1 : 1;

  let bodyBob = 0;
  let leftLegY = 0;
  let rightLegY = 0;
  let armSwing = 0;

  if (adv.moving) {
    const wf = adv.walkFrame % 4;
    bodyBob = wf % 2 === 1 ? -1 : 0;
    leftLegY = wf === 1 ? -1 : wf === 3 ? 1 : 0;
    rightLegY = wf === 3 ? -1 : wf === 1 ? 1 : 0;
    armSwing = wf === 1 ? 2 : wf === 3 ? -2 : 0;
  } else if (adv.zone === 'idle') {
    bodyBob = adv.tick % 12 < 6 ? 0 : -1;
  } else {
    bodyBob = adv.tick % 6 < 3 ? -1 : 0;
    armSwing = adv.tick % 6 < 3 ? -2 : 1;
  }

  const y = Math.round(adv.y) + bob + bodyBob;

  // Ground shadow
  shadowOval(ctx, x, Math.round(adv.y) + bob + 2, 7, 2);

  // Boots
  box(ctx, x - 5, y - 4 + leftLegY, 4, 5, '#1e2c59');
  box(ctx, x + 1, y - 4 + rightLegY, 4, 5, '#1e2c59');

  // Trailing cape
  box(ctx, x - 6 * dir - (dir === -1 ? 3 : 0), y - 13, 4, 9, '#27386b');

  // Torso / Tunic (1px dark outline + zone-accented tunic + belt)
  box(ctx, x - 5, y - 14, 10, 10, meta.accent);
  px(ctx, x - 4, y - 8, 8, 2, '#f5c96b');
  px(ctx, x - 1, y - 8, 2, 2, '#fff3b0');

  // Head & Face
  box(ctx, x - 4, y - 21, 8, 7, '#ffe0bd');
  const eyeX = dir === 1 ? x + 1 : x - 2;
  px(ctx, eyeX, y - 18, 1, 2, OUTLINE);

  // Starlight Adventurer Hat
  box(ctx, x - 6, y - 23, 12, 3, '#2d458a');
  box(ctx, x - 4, y - 26, 8, 4, '#3d5db3');
  px(ctx, x - 1, y - 27, 3, 2, '#ffd166');

  if (!adv.moving) {
    drawActionToolAndEffect(ctx, x, y, dir, adv.zone, adv.tick, armSwing);
  } else {
    px(ctx, x + 4 * dir, y - 10 + armSwing, 2, 3, '#ffe0bd');
  }
}

function drawActionToolAndEffect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  zone: IslandZone,
  tick: number,
  armSwing: number,
): void {
  const phase = tick % 6;
  switch (zone) {
    case 'milking': {
      px(ctx, x + 4 * dir, y - 9 + (phase < 3 ? 0 : 1), 4, 2, '#ffe0bd');
      if (phase < 3) {
        px(ctx, x + 8 * dir, y - 8, 2, 3, '#ffffff');
        px(ctx, x + 10 * dir, y - 5, 2, 2, '#8ad4ff');
      }
      break;
    }
    case 'foraging': {
      // Holding woven basket & plucking glowing herbs
      box(ctx, x + 4 * dir - (dir < 0 ? 4 : 0), y - 10 + (phase < 3 ? 0 : 1), 6, 5, '#b88346');
      px(ctx, x + 6 * dir, y - 12, 2, 2, phase < 3 ? '#9ef58c' : '#ff9ec4');
      break;
    }
    case 'woodcutting': {
      const up = phase < 3;
      const ax = x + (up ? 5 : 8) * dir;
      const ay = y - (up ? 20 : 12);
      px(ctx, ax, ay, 2, 8, '#9c6b46');
      px(ctx, ax + dir, ay, 4, 4, '#9ee8ff');
      if (!up) {
        px(ctx, x + 12 * dir, y - 10, 2, 2, '#d4a36a');
        px(ctx, x + 10 * dir, y - 15, 2, 2, '#5be095');
      }
      break;
    }
    case 'cheesesmithing': {
      const strike = phase >= 3;
      const hx = x + 5 * dir;
      const hy = y - (strike ? 12 : 21);
      px(ctx, hx, hy, 2, 7, '#9c6b46');
      box(ctx, hx - 2, hy - 2, 6, 4, '#b0bede');
      if (strike) {
        px(ctx, x + 9 * dir, y - 9, 2, 2, '#ffd166');
        px(ctx, x + 12 * dir, y - 13, 2, 2, '#ff8c42');
      }
      break;
    }
    case 'crafting': {
      // Chisel & blueprint spark
      px(ctx, x + 5 * dir, y - 13 + (phase < 3 ? -1 : 1), 2, 6, '#c7d6f5');
      px(ctx, x + 7 * dir, y - 12, 2, 2, phase < 3 ? '#ffd166' : '#7efce0');
      break;
    }
    case 'tailoring': {
      // Gleaming needle & flowing silk thread
      px(ctx, x + 5 * dir, y - 14 + (phase < 3 ? -2 : 1), 2, 5, '#ffffff');
      px(ctx, x + 7 * dir, y - 12, 4, 1, '#ff9ed2');
      px(ctx, x + 9 * dir, y - 11 + (phase % 3), 2, 1, '#fff0f8');
      break;
    }
    case 'cooking': {
      // Stirring ladle over copper pot
      px(ctx, x + 5 * dir, y - 15 + (phase < 3 ? 0 : 2), 2, 7, '#bf8758');
      px(ctx, x + 6 * dir, y - 8, 3, 2, '#ff8a5b');
      if (phase < 3) px(ctx, x + 8 * dir, y - 15, 2, 2, '#ffe394');
      break;
    }
    case 'brewing': {
      // Pouring gleaming teapot
      box(ctx, x + 4 * dir - (dir < 0 ? 4 : 0), y - 13, 6, 5, '#d9a43b');
      if (phase < 4) {
        px(ctx, x + 9 * dir, y - 10, 2, 5, '#7ce8d0');
      }
      break;
    }
    case 'alchemy': {
      // Swirling glowing potion flask
      box(ctx, x + 5 * dir - (dir < 0 ? 3 : 0), y - 15 + (phase < 3 ? -1 : 1), 5, 6, '#b48cff');
      px(ctx, x + 7 * dir, y - 18, 2, 2, '#7ee081');
      break;
    }
    case 'enhancing': {
      // Starlight channeling wand + crystalline arc
      px(ctx, x + 5 * dir, y - 18, 2, 9, '#ffd166');
      px(ctx, x + 5 * dir, y - 20, 3, 3, phase < 3 ? '#7efce0' : '#ffffff');
      px(ctx, x + 9 * dir, y - 19 + (phase % 3), 2, 2, '#ffd166');
      break;
    }
    case 'labyrinth': {
      const tx = x + 5 * dir;
      px(ctx, tx, y - 17, 2, 8, '#6b452f');
      px(ctx, tx, y - 20, 3, 3, phase < 3 ? '#ffd166' : '#ff8c42');
      px(ctx, x - 8 * dir, y - 16 - (phase % 3), 2, 2, '#c792ff');
      break;
    }
    case 'combat': {
      const slash = phase < 3;
      px(ctx, x + 5 * dir, y - 17 + armSwing, 2, 10, '#e2e8f0');
      px(ctx, x + 4 * dir, y - 10 + armSwing, 4, 2, '#ffd166');
      if (slash) {
        px(ctx, x + 9 * dir, y - 20, 4, 2, '#ffffff');
        px(ctx, x + 11 * dir, y - 16, 3, 6, '#ff6b9d');
        px(ctx, x + 9 * dir, y - 10, 4, 2, '#c792ff');
      }
      break;
    }
    case 'market': {
      const coinY = y - 19 - (phase < 3 ? phase * 2 : (5 - phase) * 2);
      px(ctx, x + 5 * dir, coinY, 3, 3, '#ffd166');
      if (phase === 2) px(ctx, x + 6 * dir, coinY - 2, 1, 1, '#ffffff');
      break;
    }
    case 'idle':
    default:
      break;
  }
}

/**
 * 6. Particle Renderer (640x360 pixel buffer)
 */
export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: readonly Particle[],
): void {
  for (const p of particles) {
    px(ctx, p.x, p.y, p.size, p.size, p.color);
  }
}

/* ============================================================================
 * PASS 2: Crisp Native / High-DPI UI Overlays (drawn directly on display canvas)
 * Never blurry stretched 7px canvas text!
 * ========================================================================== */

function toScreen(vx: number, vy: number, t: ScreenTransform): Point {
  return {
    x: Math.round(t.offsetX + (vx / VIRTUAL_WIDTH) * t.destW),
    y: Math.round(t.offsetY + (vy / VIRTUAL_HEIGHT) * t.destH),
  };
}

function drawCrispOutlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  outlineWidth: number,
): void {
  ctx.lineJoin = 'round';
  ctx.lineWidth = outlineWidth;
  ctx.strokeStyle = '#070914';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/**
 * Crisp native-resolution zone badges under all 13 workstations.
 */
export function drawCrispZoneLabels(
  ctx: CanvasRenderingContext2D,
  t: ScreenTransform,
  activeZone: IslandZone,
  hoveredZone: Exclude<IslandZone, 'idle'> | null,
  bob: number,
): void {
  const uiScale = Math.max(0.85, Math.min(2.2, t.destH / 720));
  const fontSize = Math.round(11.5 * uiScale);
  const padX = Math.round(6 * uiScale);
  const boxH = Math.round(18 * uiScale);
  const borderW = Math.max(1, Math.round(1.5 * uiScale));

  ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const z of ISLAND_ZONES) {
    const b = ZONE_BUILDINGS[z.id];
    const pt = toScreen(b.x, b.y + bob + 20, t);
    const isActive = activeZone === z.id;
    const isHovered = hoveredZone === z.id;
    const label = z.labelCn;
    const textW = Math.ceil(ctx.measureText(label).width);
    const boxW = textW + padX * 2;
    const bx = Math.round(pt.x - boxW / 2);
    const by = Math.round(pt.y - boxH / 2);

    ctx.fillStyle =
      isActive || isHovered
        ? 'rgba(13, 17, 34, 0.94)'
        : 'rgba(9, 12, 24, 0.78)';
    ctx.fillRect(bx, by, boxW, boxH);

    ctx.strokeStyle = isHovered
      ? '#ffffff'
      : isActive
        ? z.accent
        : 'rgba(94, 112, 168, 0.55)';
    ctx.lineWidth = isActive || isHovered ? borderW : 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

    ctx.fillStyle = isHovered ? '#ffffff' : isActive ? z.accent : '#cbd6f5';
    ctx.fillText(label, pt.x, pt.y + 0.5);
  }
}

/**
 * Crisp native-resolution monster nameplate above Combat Arena when fighting.
 */
export function drawCrispMonsterPlate(
  ctx: CanvasRenderingContext2D,
  t: ScreenTransform,
  state: MirrorState,
  bob: number,
): void {
  if (state.zone !== 'combat' || !state.monsterName) return;
  const uiScale = Math.max(0.85, Math.min(2.2, t.destH / 720));
  const fontSize = Math.round(12 * uiScale);
  const b = ZONE_BUILDINGS.combat;
  const pt = toScreen(b.x + 6, b.y + bob - 44, t);

  ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = `⚔ ${state.monsterName}`;
  const padX = Math.round(8 * uiScale);
  const boxH = Math.round(20 * uiScale);
  const boxW = Math.ceil(ctx.measureText(label).width) + padX * 2;
  const bx = Math.round(pt.x - boxW / 2);
  const by = Math.round(pt.y - boxH / 2);

  ctx.fillStyle = 'rgba(28, 10, 26, 0.92)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = '#ff6b9d';
  ctx.lineWidth = Math.max(1, Math.round(1.5 * uiScale));
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
  ctx.fillStyle = '#ffd6e5';
  ctx.fillText(label, pt.x, pt.y + 0.5);
}

/**
 * Crisp native-resolution floating text (+XP, loot pops, combat damage).
 */
export function drawCrispFloatingTexts(
  ctx: CanvasRenderingContext2D,
  t: ScreenTransform,
  items: readonly FloatingTextItem[],
): void {
  if (items.length === 0) return;
  const uiScale = Math.max(0.9, Math.min(2.2, t.destH / 720));
  const fontSize = Math.round(14 * uiScale);
  const outlineW = Math.max(2, Math.round(3.2 * uiScale));

  ctx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, "Microsoft YaHei", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const item of items) {
    const pt = toScreen(item.x, item.y, t);
    const alpha =
      item.age > item.maxAge - 5
        ? Math.max(0.18, (item.maxAge - item.age) / 5)
        : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawCrispOutlinedText(ctx, item.text, pt.x, pt.y, item.color, outlineW);
    ctx.restore();
  }
}

/**
 * Crisp native-resolution hover tooltip box clamped inside the stage viewport.
 */
export function drawCrispZoneTooltip(
  ctx: CanvasRenderingContext2D,
  t: ScreenTransform,
  hoveredZone: Exclude<IslandZone, 'idle'>,
  state: MirrorState,
  bob: number,
): void {
  const uiScale = Math.max(0.9, Math.min(2.2, t.destH / 720));
  const meta = ZONE_MAP[hoveredZone];
  const b = ZONE_BUILDINGS[hoveredZone];
  const isCurrent = state.zone === hoveredZone;
  const pct = Math.round(state.progress * 100);

  const line1 = `${meta.labelCn} · ${meta.labelEn}`;
  const line2 = isCurrent
    ? `${state.actionName} (${pct}%)`
    : '点击预览此区域 / Click to preview';

  const f1 = Math.round(13 * uiScale);
  const f2 = Math.round(11 * uiScale);
  ctx.font = `700 ${f1}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
  const w1 = ctx.measureText(line1).width;
  ctx.font = `600 ${f2}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
  const w2 = ctx.measureText(line2).width;

  const padX = Math.round(12 * uiScale);
  const boxW = Math.ceil(Math.max(w1, w2)) + padX * 2;
  const boxH = Math.round(42 * uiScale);
  const anchor = toScreen(b.x, b.y + bob - 48, t);

  const margin = Math.round(10 * uiScale);
  const bx = Math.max(
    t.offsetX + margin,
    Math.min(t.offsetX + t.destW - boxW - margin, Math.round(anchor.x - boxW / 2)),
  );
  const by = Math.max(
    t.offsetY + Math.round(52 * uiScale),
    Math.min(t.offsetY + t.destH - boxH - Math.round(60 * uiScale), Math.round(anchor.y - boxH)),
  );

  ctx.fillStyle = 'rgba(11, 14, 28, 0.96)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = Math.max(1.5, Math.round(2 * uiScale));
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${f1}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
  ctx.fillStyle = meta.accent;
  ctx.fillText(line1, bx + boxW / 2, by + Math.round(14 * uiScale));

  ctx.font = `600 ${f2}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
  ctx.fillStyle = isCurrent ? '#ffffff' : '#b8c7eb';
  ctx.fillText(line2, bx + boxW / 2, by + Math.round(30 * uiScale));
}

/**
 * Crisp native-resolution bottom live action HUD bar:
 * displays exact live MWI action name, optional count/monster, and smooth progress bar.
 */
export function drawCrispActionHud(
  ctx: CanvasRenderingContext2D,
  t: ScreenTransform,
  state: MirrorState,
): void {
  const uiScale = Math.max(0.85, Math.min(2.0, t.destH / 720));
  const active = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
  const pct = Math.round(state.progress * 100);

  const countSuffix =
    state.currentCount !== null
      ? state.maxCount !== null && state.maxCount > 0
        ? ` [${state.currentCount}/${state.maxCount}]`
        : ` [×${state.currentCount}]`
      : '';
  const monsterSuffix =
    state.zone === 'combat' && state.monsterName && !state.actionName.includes(state.monsterName)
      ? ` · ${state.monsterName}`
      : '';

  const title = `${active.labelCn} · ${state.actionName}${monsterSuffix}${countSuffix}`;
  const barW = Math.min(Math.round(t.destW * 0.62), Math.round(460 * uiScale));
  const barH = Math.round(10 * uiScale);
  const panelW = barW + Math.round(28 * uiScale);
  const panelH = Math.round(42 * uiScale);
  const px0 = Math.round(t.offsetX + (t.destW - panelW) / 2);
  const py0 = Math.round(t.offsetY + t.destH - panelH - Math.round(12 * uiScale));

  // Pixel-framed translucent dark card
  ctx.fillStyle = 'rgba(10, 13, 26, 0.90)';
  ctx.fillRect(px0, py0, panelW, panelH);
  ctx.strokeStyle = '#3d4b80';
  ctx.lineWidth = Math.max(1.5, Math.round(2 * uiScale));
  ctx.strokeRect(px0 + 0.5, py0 + 0.5, panelW - 1, panelH - 1);

  // Live action title + percentage
  const fontSize = Math.round(12 * uiScale);
  ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", ui-monospace, monospace`;
  ctx.textBaseline = 'middle';

  const barX = px0 + Math.round(14 * uiScale);
  const textY = py0 + Math.round(14 * uiScale);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e6ecff';
  ctx.fillText(title, barX, textY, barW - Math.round(44 * uiScale));

  ctx.textAlign = 'right';
  ctx.fillStyle = active.accent;
  ctx.fillText(`${pct}%`, barX + barW, textY);

  // Crisp progress bar track & fill
  const barY = py0 + Math.round(25 * uiScale);
  ctx.fillStyle = '#070914';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeStyle = '#263056';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);

  const fillW = Math.round((barW - 2) * Math.max(0, Math.min(1, state.progress)));
  if (fillW > 0) {
    ctx.fillStyle = active.accent;
    ctx.fillRect(barX + 1, barY + 1, fillW, barH - 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(barX + 1, barY + 1, fillW, Math.max(1, Math.round((barH - 2) * 0.35)));
  }
}
