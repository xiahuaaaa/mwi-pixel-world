import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type { FloatingTextItem, Point } from './pathfinding.ts';
import {
  PLAZA_HUB,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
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

const STAR_COLORS = ['#ffffff', '#b8d7ff', '#ffe394', '#ffb3d9', '#c792ff'];

export function createStarfield(count = 88): StarSpec[] {
  const stars: StarSpec[] = [];
  let seed = 4219;
  const nextRand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const bright = nextRand() > 0.74;
    const color =
      STAR_COLORS[Math.floor(nextRand() * STAR_COLORS.length)] ?? '#ffffff';
    stars.push({
      x: Math.floor(nextRand() * VIRTUAL_WIDTH),
      y: Math.floor(nextRand() * (VIRTUAL_HEIGHT * 0.85)),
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

export function drawOutlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillColor: string,
  outlineColor = '#080a12',
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  ctx.fillStyle = outlineColor;
  ctx.fillText(text, ix - 1, iy);
  ctx.fillText(text, ix + 1, iy);
  ctx.fillText(text, ix, iy - 1);
  ctx.fillText(text, ix, iy + 1);
  ctx.fillStyle = fillColor;
  ctx.fillText(text, ix, iy);
}

/**
 * 1. Deep Cosmos Backdrop: stepped indigo/violet bands, nebula clouds,
 * twinkling multi-color stars, shooting stars, crescent moon, distant islets.
 */
export function drawCosmosBackdrop(
  ctx: CanvasRenderingContext2D,
  stars: readonly StarSpec[],
  tick: number,
): void {
  // Stepped midnight-indigo sky bands
  const bands = [
    { y: 0, h: 38, color: '#070914' },
    { y: 38, h: 42, color: '#0b0e1e' },
    { y: 80, h: 48, color: '#10152b' },
    { y: 128, h: 46, color: '#151c38' },
    { y: 174, h: 42, color: '#11162c' },
  ];
  for (const b of bands) {
    px(ctx, 0, b.y, VIRTUAL_WIDTH, b.h, b.color);
  }

  // Subtle multi-color diagonal Milky Way nebula clouds
  for (let i = 0; i < 20; i++) {
    const nx = 10 + i * 19;
    const ny = 52 - Math.floor(i * 1.7) + (i % 3) * 4;
    px(ctx, nx, ny, 28, 12, 'rgba(104, 152, 255, 0.055)');
    if (i % 2 === 0) {
      px(ctx, nx + 6, ny - 4, 20, 8, 'rgba(199, 146, 255, 0.05)');
    }
    if (i % 3 === 1) {
      px(ctx, nx + 4, ny + 6, 18, 7, 'rgba(126, 224, 180, 0.04)');
    }
  }
  // Soft lower horizon nebula glow
  px(ctx, 40, 156, 304, 24, 'rgba(126, 160, 255, 0.04)');
  px(ctx, 90, 164, 204, 18, 'rgba(199, 146, 255, 0.04)');

  // Twinkling multi-color stars
  for (const s of stars) {
    const phase = (tick + s.phase) % 24;
    if (phase < 3) {
      px(ctx, s.x, s.y, 1, 1, '#394575');
    } else if (s.bright && phase >= 18) {
      px(ctx, s.x, s.y, 1, 1, '#ffffff');
      px(ctx, s.x - 1, s.y, 3, 1, 'rgba(200, 224, 255, 0.45)');
      px(ctx, s.x, s.y - 1, 1, 3, 'rgba(200, 224, 255, 0.45)');
    } else {
      px(ctx, s.x, s.y, 1, 1, s.color);
    }
  }

  // Periodic drifting shooting stars (two staggered cycles)
  drawShootingStar(ctx, tick, 0, 56, 16, 1, 0.55);
  drawShootingStar(ctx, tick, 48, 250, 10, -1, 0.45);

  // Crescent pixel moon (top right)
  px(ctx, 336, 14, 14, 14, 'rgba(245, 226, 168, 0.14)');
  px(ctx, 338, 16, 10, 10, '#f5e2a8');
  px(ctx, 336, 18, 14, 6, '#f5e2a8');
  px(ctx, 338, 15, 6, 2, '#fff5d6');
  px(ctx, 342, 16, 8, 9, '#070914');

  // Distant floating mini-islets for panoramic depth
  const driftA = Math.round(Math.sin(tick * 0.08) * 1);
  const driftB = Math.round(Math.cos(tick * 0.07) * 1);
  drawMiniIslet(ctx, 24, 52 + driftA, 18);
  drawMiniIslet(ctx, 344, 64 + driftB, 14);

  // Drifting cosmic clouds
  const cloudX1 = ((tick * 0.3) % (VIRTUAL_WIDTH + 80)) - 40;
  const cloudX2 = ((tick * 0.18 + 200) % (VIRTUAL_WIDTH + 80)) - 40;
  drawCosmicCloud(ctx, cloudX1, 36, '#171f3e', '#232e59');
  drawCosmicCloud(ctx, cloudX2, 24, '#141b36', '#1e284d');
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
  if (cycle > 14) return;
  const headX = startX + dirX * cycle * 4;
  const headY = startY + cycle * 4 * slopeY;
  px(ctx, headX, headY, 2, 2, '#ffffff');
  px(ctx, headX - dirX * 3, headY - 2, 2, 1, '#b8d7ff');
  px(ctx, headX - dirX * 6, headY - 3, 2, 1, 'rgba(184, 215, 255, 0.55)');
  px(ctx, headX - dirX * 9, headY - 5, 2, 1, 'rgba(184, 215, 255, 0.25)');
}

function drawMiniIslet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
): void {
  px(ctx, x, y, w, 3, '#2b5949');
  px(ctx, x + 2, y - 1, w - 4, 2, '#3b7a62');
  px(ctx, x + 2, y + 3, w - 4, 3, '#26243d');
  px(ctx, x + 5, y + 6, Math.max(4, w - 10), 3, '#1a182b');
  px(ctx, x + Math.floor(w / 2) - 1, y + 9, 2, 3, '#7ec8ff');
}

function drawCosmicCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shadow: string,
  light: string,
): void {
  px(ctx, x, y + 3, 36, 5, shadow);
  px(ctx, x + 4, y, 22, 5, light);
  px(ctx, x + 10, y - 2, 12, 3, light);
}

/**
 * 2. Multi-Tiered Floating Island Terrain:
 * rocky cliff underside with hanging roots/crystals, twin glowing waterfalls,
 * lush layered turf with grass tufts & wildflowers, central starlit plaza & paths.
 */
export function drawFloatingIslandTerrain(
  ctx: CanvasRenderingContext2D,
  bob: number,
  tick: number,
): void {
  const baseY = 112 + bob;

  // --- Rocky floating cliff underside (multi-tiered stepped silhouette) ---
  const cliffTiers = [
    { x: 40, y: baseY + 34, w: 304, h: 10, c: '#3d3759' },
    { x: 52, y: baseY + 44, w: 280, h: 10, c: '#322d4a' },
    { x: 70, y: baseY + 54, w: 244, h: 9, c: '#28243d' },
    { x: 96, y: baseY + 63, w: 192, h: 8, c: '#201c33' },
    { x: 128, y: baseY + 71, w: 128, h: 7, c: '#181529' },
    { x: 158, y: baseY + 78, w: 68, h: 6, c: '#121020' },
    { x: 178, y: baseY + 84, w: 28, h: 5, c: '#0d0b18' },
  ];
  for (const t of cliffTiers) {
    px(ctx, t.x, t.y, t.w, t.h, t.c);
  }

  // Cliff rock facets, highlights & dark crevices
  px(ctx, 48, baseY + 36, 54, 4, '#524b75');
  px(ctx, 134, baseY + 38, 76, 4, '#524b75');
  px(ctx, 258, baseY + 36, 68, 4, '#524b75');
  px(ctx, 84, baseY + 48, 42, 3, '#443e63');
  px(ctx, 206, baseY + 50, 56, 3, '#443e63');
  // Crevices
  px(ctx, 114, baseY + 40, 3, 18, '#171426');
  px(ctx, 232, baseY + 42, 3, 20, '#171426');
  px(ctx, 166, baseY + 56, 3, 16, '#121020');

  // Hanging moss roots & vines under the cliff
  const vines = [
    { x: 78, y: baseY + 50, h: 14 },
    { x: 118, y: baseY + 60, h: 16 },
    { x: 254, y: baseY + 56, h: 15 },
    { x: 298, y: baseY + 44, h: 12 },
  ];
  for (const v of vines) {
    px(ctx, v.x, v.y, 2, v.h, '#375e48');
    px(ctx, v.x + 1, v.y + 3, 1, v.h - 4, '#4d8263');
  }

  // Glowing arcane crystals embedded under island
  const crystalPulse = tick % 12 < 6;
  drawHangingCrystal(ctx, 190, baseY + 86, crystalPulse ? '#9ee8ff' : '#7ec8ff', '#4b86c9');
  drawHangingCrystal(ctx, 138, baseY + 74, crystalPulse ? '#d5a8ff' : '#b278f5', '#6e42a8');
  drawHangingCrystal(ctx, 240, baseY + 72, crystalPulse ? '#9ee8ff' : '#7ec8ff', '#4b86c9');

  // --- Dirt & root overhang rim ---
  px(ctx, 36, baseY + 26, 312, 9, '#5e4537');
  px(ctx, 40, baseY + 32, 304, 4, '#453126');
  // Grass overhang teeth along the cliff edge
  for (let gx = 42; gx < 338; gx += 12) {
    const toothH = 3 + ((gx * 7) % 3);
    px(ctx, gx, baseY + 25, 6, toothH, '#2b6b4d');
  }

  // --- Multi-layered Lush Emerald Plateau ---
  // Outer dark emerald terrace
  px(ctx, 34, baseY - 10, 316, 38, '#286147');
  px(ctx, 44, baseY - 22, 296, 52, '#2f7354');
  // Mid sunlit emerald turf
  px(ctx, 56, baseY - 30, 272, 56, '#3c8c63');
  // Upper bright pasture highlight terrace
  px(ctx, 78, baseY - 36, 228, 38, '#4ba371');
  px(ctx, 108, baseY - 38, 168, 18, '#58b57d');

  // Subtle pixel grass dithering bands
  for (let gx = 62; gx < 322; gx += 14) {
    px(ctx, gx, baseY - 24 + ((gx % 3) * 6), 4, 2, '#58b57d');
    px(ctx, gx + 5, baseY + 6 + ((gx % 2) * 5), 4, 2, '#2e7052');
  }

  // --- Twin Glowing Cosmic Waterfalls spilling into space ---
  drawWaterfall(ctx, 54, baseY + 24, 48, tick, 0);
  drawWaterfall(ctx, 318, baseY + 22, 52, tick, 3);

  // --- Cobblestone Pathways radiating from Central Starlit Plaza to all 6 zones ---
  drawCobblestoneNetwork(ctx, bob, tick);

  // --- Scattered animated grass tufts & pixel wildflowers ---
  const sway = tick % 16 < 8 ? 0 : 1;
  const tufts: readonly Point[] = [
    { x: 52, y: baseY - 2 },
    { x: 94, y: baseY - 18 },
    { x: 146, y: baseY - 28 },
    { x: 236, y: baseY - 28 },
    { x: 292, y: baseY - 14 },
    { x: 332, y: baseY + 2 },
    { x: 118, y: baseY + 18 },
    { x: 268, y: baseY + 18 },
  ];
  for (const t of tufts) {
    px(ctx, t.x, t.y, 1, 3, '#22523c');
    px(ctx, t.x + 1 + sway, t.y - 1, 1, 3, '#72d18e');
    px(ctx, t.x + 3, t.y, 1, 3, '#58b57d');
  }

  const flowers = [
    { x: 64, y: baseY - 6, c: '#ffd166' },
    { x: 102, y: baseY + 14, c: '#ff9ec4' },
    { x: 152, y: baseY + 20, c: '#9ee8ff' },
    { x: 232, y: baseY + 20, c: '#ffd166' },
    { x: 284, y: baseY - 8, c: '#ff9ec4' },
    { x: 142, y: baseY - 12, c: '#ffffff' },
    { x: 242, y: baseY - 12, c: '#9ee8ff' },
  ];
  for (const f of flowers) {
    px(ctx, f.x, f.y + 1, 1, 2, '#2d7a4f');
    px(ctx, f.x, f.y, 2, 1, f.c);
  }
}

function drawHangingCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bright: string,
  dark: string,
): void {
  px(ctx, x - 2, y, 4, 6, dark);
  px(ctx, x - 1, y + 1, 2, 7, bright);
  px(ctx, x, y + 8, 1, 2, '#ffffff');
}

function drawWaterfall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  tick: number,
  phase: number,
): void {
  // Pond lip
  px(ctx, x - 2, y - 2, 12, 4, '#4c9be8');
  px(ctx, x - 1, y - 2, 10, 2, '#9ee8ff');
  // Main falling water column
  px(ctx, x, y, 8, height, '#3d88d9');
  px(ctx, x + 2, y, 4, height, '#68b8f7');
  // Animated falling foam streaks
  const f = (tick + phase) % 8;
  for (let dy = 0; dy < height - 4; dy += 8) {
    const sy = y + ((dy + f * 2) % (height - 4));
    px(ctx, x + 1, sy, 2, 4, '#b8f0ff');
    px(ctx, x + 5, y + ((dy + f * 2 + 4) % (height - 4)), 2, 3, '#e0faff');
  }
  // Cosmic mist spray at bottom
  const mist = tick % 6 < 3 ? 0 : 1;
  px(ctx, x - 2 - mist, y + height - 2, 12 + mist * 2, 3, 'rgba(158, 232, 255, 0.45)');
  px(ctx, x + 1, y + height + 1, 6, 2, 'rgba(184, 240, 255, 0.25)');
}

function drawCobblestonePathSegment(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
): void {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(dist / 4));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(from.x + (to.x - from.x) * t);
    const y = Math.round(from.y + (to.y - from.y) * t);
    px(ctx, x - 3, y - 2, 7, 5, '#4c5475');
    px(ctx, x - 2, y - 1, 5, 3, i % 2 === 0 ? '#7884ad' : '#68739c');
  }
}

function drawCobblestoneNetwork(
  ctx: CanvasRenderingContext2D,
  bob: number,
  tick: number,
): void {
  const hub: Point = { x: PLAZA_HUB.x, y: PLAZA_HUB.y + bob };
  const spokes: readonly (readonly Point[])[] = [
    [hub, { x: 142, y: 122 + bob }, { x: 96, y: 126 + bob }],
    [hub, { x: 154, y: 110 + bob }, { x: 128, y: 104 + bob }],
    [hub, { x: 192, y: 100 + bob }],
    [hub, { x: 230, y: 110 + bob }, { x: 256, y: 104 + bob }],
    [hub, { x: 242, y: 122 + bob }, { x: 288, y: 126 + bob }],
    [hub, { x: 192, y: 138 + bob }],
  ];

  for (const chain of spokes) {
    for (let i = 0; i < chain.length - 1; i++) {
      drawCobblestonePathSegment(ctx, chain[i], chain[i + 1]);
    }
  }

  // Central Starlit Plaza (octagonal stone tile deck)
  px(ctx, hub.x - 22, hub.y - 10, 44, 20, '#3e4666');
  px(ctx, hub.x - 18, hub.y - 12, 36, 24, '#3e4666');
  px(ctx, hub.x - 20, hub.y - 8, 40, 16, '#657199');
  px(ctx, hub.x - 16, hub.y - 10, 32, 20, '#7885b3');
  // Inlaid star emblem at center of plaza
  const glow = tick % 10 < 5 ? '#ffd166' : '#9ee8ff';
  px(ctx, hub.x - 4, hub.y - 1, 9, 2, glow);
  px(ctx, hub.x - 1, hub.y - 4, 3, 8, glow);
  px(ctx, hub.x - 1, hub.y - 1, 3, 2, '#ffffff');

  // 4 mini plaza lanterns at corners
  const lanterns: readonly Point[] = [
    { x: hub.x - 19, y: hub.y - 9 },
    { x: hub.x + 17, y: hub.y - 9 },
    { x: hub.x - 19, y: hub.y + 6 },
    { x: hub.x + 17, y: hub.y + 6 },
  ];
  for (const l of lanterns) {
    px(ctx, l.x, l.y - 3, 2, 5, '#2b314d');
    px(ctx, l.x, l.y - 4, 2, 2, tick % 8 < 4 ? '#ffd166' : '#ffab40');
  }
}

/**
 * 3. The 6 Distinct, Detailed 16-Bit Zone Buildings & Props
 */
export function drawZoneBuilding(
  ctx: CanvasRenderingContext2D,
  zone: Exclude<IslandZone, 'idle'>,
  bob: number,
  tick: number,
  isActive: boolean,
): void {
  const b = ZONE_BUILDINGS[zone];
  const x = b.x;
  const y = b.y + bob;

  switch (zone) {
    case 'milking':
      drawMilkingPasture(ctx, x, y, tick, isActive);
      break;
    case 'woodcutting':
      drawAncientGrove(ctx, x, y, tick, isActive);
      break;
    case 'crafting':
      drawStarlightWorkshop(ctx, x, y, tick, isActive);
      break;
    case 'labyrinth':
      drawLabyrinthGate(ctx, x, y, tick, isActive);
      break;
    case 'combat':
      drawDragonPortal(ctx, x, y, tick, isActive);
      break;
    case 'market':
      drawGalacticMarket(ctx, x, y, tick, isActive);
      break;
  }
}

/** Zone 1: 神圣牧场 (Milking Pasture) */
function drawMilkingPasture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  // Soft pasture dirt & clover patch
  px(ctx, x - 24, y - 6, 48, 16, '#397d56');
  px(ctx, x - 20, y - 4, 40, 12, '#4ea36d');

  // Back wooden fence
  px(ctx, x - 24, y - 10, 48, 2, '#9c6b46');
  px(ctx, x - 24, y - 7, 48, 2, '#7d5233');
  for (let fx = x - 24; fx <= x + 22; fx += 11) {
    px(ctx, fx, y - 13, 3, 9, '#633f26');
    px(ctx, fx + 1, y - 13, 1, 8, '#b58056');
  }

  // Hay bale (left corner)
  px(ctx, x - 21, y - 4, 9, 6, '#c79636');
  px(ctx, x - 20, y - 5, 7, 4, '#f2c95c');
  px(ctx, x - 18, y - 3, 5, 1, '#9c6b26');

  // Cosmic Blue Cow #1 (main hero cow with golden horns & starlit spots)
  const chew = tick % 12 < 6 ? 0 : 1;
  drawCosmicCow(ctx, x - 6, y - 1, tick, chew, 1);

  // Cosmic Blue Cow #2 (smaller grazing cow in back-left)
  drawCosmicCow(ctx, x + 9, y - 6, tick + 5, (tick + 3) % 10 < 5 ? 0 : 1, -1);

  // Gleaming milk pails (right front)
  px(ctx, x + 12, y + 1, 5, 5, '#8fa1c7');
  px(ctx, x + 13, y + 1, 3, 4, '#c7d6f5');
  px(ctx, x + 13, y, 3, 2, '#ffffff'); // frothy milk top
  if (isActive && tick % 6 < 3) {
    px(ctx, x + 14, y - 3, 1, 2, '#ffffff');
  }

  // Front wooden fence rail (with opening toward path)
  px(ctx, x - 24, y + 7, 30, 2, '#9c6b46');
  px(ctx, x - 24, y + 5, 3, 6, '#633f26');
  px(ctx, x - 10, y + 5, 3, 6, '#633f26');
  px(ctx, x + 4, y + 5, 3, 6, '#633f26');
}

function drawCosmicCow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  headBob: number,
  dir: 1 | -1,
): void {
  // Ground shadow
  px(ctx, x - 6, y + 3, 13, 2, 'rgba(9, 11, 22, 0.45)');
  // Legs
  px(ctx, x - 5, y + 1, 2, 3, '#2b4d8c');
  px(ctx, x - 1, y + 1, 2, 3, '#2b4d8c');
  px(ctx, x + 3, y + 1, 2, 3, '#2b4d8c');
  // Body (dark outline + cosmic azure coat)
  px(ctx, x - 6, y - 5, 13, 7, '#192a52');
  px(ctx, x - 5, y - 4, 11, 5, '#4e94e8');
  px(ctx, x - 4, y - 4, 9, 2, '#8ad4ff');
  // Starlit spots
  px(ctx, x - 3, y - 3, 2, 2, '#e8f7ff');
  px(ctx, x + 2, y - 2, 2, 1, '#ffd166');
  // Wagging tail
  const wag = tick % 8 < 4 ? 0 : 1;
  const tailX = dir === 1 ? x - 7 : x + 7;
  px(ctx, tailX, y - 3 + wag, 2, 2, '#8ad4ff');
  // Head & golden horns
  const hx = dir === 1 ? x + 5 : x - 9;
  const hy = y - 6 + headBob;
  px(ctx, hx, hy, 5, 5, '#192a52');
  px(ctx, hx + 1, hy + 1, 3, 3, '#72b8ff');
  px(ctx, hx + 1, hy + 3, 3, 1, '#ffbfd6'); // snout
  // Golden horns
  px(ctx, hx, hy - 2, 1, 2, '#ffd166');
  px(ctx, hx + 4, hy - 2, 1, 2, '#ffd166');
}

/** Zone 2: 远古林地 (Ancient Grove / Woodcutting & Foraging) */
function drawAncientGrove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  // Ground shadow under arcane canopy
  px(ctx, x - 20, y - 2, 40, 8, 'rgba(11, 26, 22, 0.45)');

  // Gnarled trunk with dark outline & glowing arcane runes
  px(ctx, x - 6, y - 16, 12, 18, '#2b1b14');
  px(ctx, x - 5, y - 15, 10, 16, '#593928');
  px(ctx, x - 3, y - 14, 4, 14, '#784e38');
  // Flared roots
  px(ctx, x - 9, y - 2, 4, 4, '#593928');
  px(ctx, x + 5, y - 2, 4, 4, '#593928');
  // Pulsing cyan arcane rune on trunk
  const runeColor = tick % 10 < 5 ? '#7efce0' : '#4ec4b6';
  px(ctx, x - 1, y - 11, 2, 4, runeColor);
  px(ctx, x - 2, y - 9, 4, 1, runeColor);

  // Multi-tiered shimmering arcane canopy
  const leafShift = tick % 12 < 6 ? 0 : 1;
  px(ctx, x - 19, y - 24, 38, 12, '#13382c');
  px(ctx, x - 17, y - 25, 34, 11, '#1e5c45');
  px(ctx, x - 14, y - 31, 28, 12, '#2a7d5c');
  px(ctx, x - 9, y - 35, 18, 9, '#3fa374');
  // Shimmering arcane leaf highlights
  px(ctx, x - 12 + leafShift, y - 26, 8, 3, '#6ee39d');
  px(ctx, x + 2 - leafShift, y - 29, 7, 3, '#7efce0');
  px(ctx, x - 4, y - 34, 8, 3, '#9ef5c0');
  if (isActive) {
    px(ctx, x - 14, y - 22, 2, 2, '#b8fff0');
    px(ctx, x + 12, y - 24, 2, 2, '#b8fff0');
  }

  // Berry bushes (left)
  px(ctx, x - 22, y - 5, 11, 7, '#164532');
  px(ctx, x - 21, y - 6, 9, 5, '#2b7a55');
  px(ctx, x - 19, y - 4, 2, 2, '#ff5c8a');
  px(ctx, x - 15, y - 5, 2, 2, '#ff5c8a');
  px(ctx, x - 17, y - 2, 2, 2, '#ffd166');

  // Cut tree stump with rings (right)
  px(ctx, x + 11, y - 3, 9, 6, '#3d2519');
  px(ctx, x + 12, y - 2, 7, 4, '#6b452f');
  px(ctx, x + 12, y - 4, 7, 2, '#d4a36a');
  px(ctx, x + 14, y - 4, 3, 1, '#a67646');

  // Floating fireflies orbiting the grove
  const ff1x = x - 16 + Math.round(Math.sin(tick * 0.25) * 6);
  const ff1y = y - 16 + Math.round(Math.cos(tick * 0.2) * 4);
  const ff2x = x + 15 + Math.round(Math.cos(tick * 0.22) * 5);
  const ff2y = y - 22 + Math.round(Math.sin(tick * 0.28) * 5);
  px(ctx, ff1x, ff1y, 2, 2, tick % 6 < 3 ? '#fff3a1' : '#7ee081');
  px(ctx, ff2x, ff2y, 2, 2, tick % 8 < 4 ? '#7efce0' : '#fff3a1');
}

/** Zone 3: 星光工坊 (Starlight Workshop) */
function drawStarlightWorkshop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  // Ground shadow
  px(ctx, x - 22, y - 1, 44, 6, 'rgba(9, 11, 22, 0.45)');

  // Stone chimney (right side)
  px(ctx, x + 8, y - 30, 7, 16, '#23283d');
  px(ctx, x + 9, y - 29, 5, 14, '#4e5878');
  px(ctx, x + 7, y - 31, 9, 2, '#6c79a3');

  // Animated rising chimney smoke puffs
  const s1 = tick % 12;
  const s2 = (tick + 6) % 12;
  px(ctx, x + 10 + Math.floor(s1 / 4), y - 34 - s1, 4, 3, 'rgba(210, 224, 255, 0.6)');
  px(ctx, x + 11 + Math.floor(s2 / 3), y - 35 - s2, 3, 3, 'rgba(180, 196, 235, 0.4)');

  // Timber-and-stone workshop walls
  px(ctx, x - 17, y - 16, 34, 17, '#1b1f33');
  px(ctx, x - 16, y - 15, 32, 15, '#4c5473');
  // Timber beams
  px(ctx, x - 16, y - 15, 3, 15, '#734a30');
  px(ctx, x + 13, y - 15, 3, 15, '#734a30');
  px(ctx, x - 16, y - 15, 32, 2, '#734a30');

  // Pitched tiled roof (stepped gable)
  px(ctx, x - 20, y - 19, 40, 4, '#472132');
  px(ctx, x - 18, y - 22, 36, 4, '#6e3147');
  px(ctx, x - 14, y - 25, 28, 4, '#8f4159');
  px(ctx, x - 9, y - 27, 18, 3, '#b55972');
  px(ctx, x - 18, y - 17, 36, 1, '#ffd166'); // golden roof trim

  // Glowing open forge hearth (center)
  px(ctx, x - 6, y - 9, 12, 9, '#171524');
  const fireFrame = tick % 6;
  px(ctx, x - 5, y - 7, 10, 7, fireFrame < 3 ? '#e85d2a' : '#ff7b33');
  px(ctx, x - 3, y - 6, 6, 5, fireFrame < 2 ? '#ffae42' : '#ffd166');
  px(ctx, x - 1, y - 4, 2, 3, '#fff6cc');

  // Warm glowing lattice window (left)
  px(ctx, x - 13, y - 11, 5, 5, '#2b2016');
  px(ctx, x - 12, y - 10, 3, 3, '#ffd166');

  // Iron Anvil (outside left)
  px(ctx, x - 23, y - 3, 7, 2, '#8b97bd');
  px(ctx, x - 21, y - 1, 4, 2, '#4e5673');
  px(ctx, x - 22, y + 1, 6, 2, '#343b54');
  if (isActive && tick % 4 < 2) {
    px(ctx, x - 20, y - 6, 2, 2, '#ffd166');
  }

  // Bubbling Alchemy Cauldron (outside right)
  px(ctx, x + 16, y - 4, 8, 6, '#1f2336');
  px(ctx, x + 17, y - 3, 6, 4, '#363d5c');
  px(ctx, x + 17, y - 5, 6, 2, tick % 6 < 3 ? '#7ee081' : '#c792ff');
  px(ctx, x + 19, y - 7 - (tick % 4), 2, 2, '#b8ffb8');
}

/** Zone 4: 迷宫石门 (Labyrinth Gate) */
function drawLabyrinthGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  // Ground shadow
  px(ctx, x - 18, y - 1, 36, 6, 'rgba(9, 11, 22, 0.5)');

  // Ancient carved stone archway pillars & lintel
  px(ctx, x - 15, y - 24, 30, 25, '#1b1730');
  px(ctx, x - 14, y - 22, 6, 23, '#524978');
  px(ctx, x + 8, y - 22, 6, 23, '#524978');
  px(ctx, x - 16, y - 26, 32, 6, '#655b91');
  px(ctx, x - 12, y - 28, 24, 3, '#7b70ad');
  // Carved stone block seams & moss accents
  px(ctx, x - 14, y - 14, 6, 1, '#312b4a');
  px(ctx, x + 8, y - 10, 6, 1, '#312b4a');
  px(ctx, x - 14, y - 24, 4, 2, '#3e855c'); // moss
  px(ctx, x + 10, y - 25, 3, 2, '#3e855c');
  // Glowing runic keystone
  px(ctx, x - 2, y - 25, 4, 4, tick % 8 < 4 ? '#c792ff' : '#9ee8ff');

  // Swirling indigo runic portal interior
  px(ctx, x - 8, y - 20, 16, 20, '#130d29');
  px(ctx, x - 6, y - 18, 12, 16, '#271952');
  const swirl = tick % 8;
  px(ctx, x - 4, y - 16, 8, 12, swirl < 4 ? '#4d2d94' : '#633bb8');
  px(ctx, x - 2, y - 13, 4, 6, swirl % 4 < 2 ? '#c792ff' : '#9c6bf5');
  // Orbiting rune pixel inside gate
  const rx = x + Math.round(Math.cos(tick * 0.4) * 4);
  const ry = y - 10 + Math.round(Math.sin(tick * 0.4) * 4);
  px(ctx, rx, ry, 2, 2, '#e6d4ff');

  // Twin flickering wall torches
  const flame = tick % 4;
  drawTorch(ctx, x - 12, y - 12, flame, isActive);
  drawTorch(ctx, x + 10, y - 12, (flame + 2) % 4, isActive);
}

function drawTorch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  bright: boolean,
): void {
  px(ctx, x, y, 2, 5, '#4a3525');
  px(ctx, x - 1, y - 3, 4, 3, bright ? 'rgba(255, 180, 66, 0.35)' : 'rgba(255, 160, 66, 0.2)');
  px(ctx, x, y - 3, 2, 3, frame < 2 ? '#ff8c42' : '#ffd166');
  px(ctx, x + (frame % 2), y - 4, 1, 2, '#fff5cc');
}

/** Zone 5: 巨龙传送门 (Dragon & Constellation Combat Arena) */
function drawDragonPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  // Stepped obsidian arena dais
  px(ctx, x - 22, y - 1, 44, 6, '#1f1629');
  px(ctx, x - 19, y - 3, 38, 4, '#362547');
  px(ctx, x - 15, y - 4, 30, 2, '#54396e');

  // Obsidian-and-amethyst jagged portal frame
  px(ctx, x - 15, y - 26, 30, 23, '#170f21');
  px(ctx, x - 14, y - 25, 5, 22, '#3a244f');
  px(ctx, x + 9, y - 25, 5, 22, '#3a244f');
  px(ctx, x - 12, y - 28, 24, 5, '#4e2f6b');
  // Jagged obsidian horns / spikes on top
  px(ctx, x - 14, y - 31, 3, 5, '#6b3f91');
  px(ctx, x + 11, y - 31, 3, 5, '#6b3f91');
  px(ctx, x - 2, y - 32, 4, 5, '#a855f7');

  // Amethyst crystal veins on frame
  px(ctx, x - 13, y - 18, 2, 4, '#d946ef');
  px(ctx, x + 11, y - 14, 2, 4, '#d946ef');

  // Swirling magenta/violet cosmic rift interior
  px(ctx, x - 9, y - 23, 18, 20, '#210b30');
  const riftPulse = tick % 6;
  px(ctx, x - 7, y - 21, 14, 16, riftPulse < 3 ? '#581c87' : '#701a75');
  px(ctx, x - 5, y - 19, 10, 12, riftPulse % 3 === 0 ? '#c026d3' : '#9333ea');
  px(ctx, x - 3, y - 16, 6, 6, '#f472b6');

  // Subtle Dragon Boss silhouette & glowing eyes inside rift
  px(ctx, x - 4, y - 18, 8, 5, '#190826');
  px(ctx, x - 6, y - 20, 2, 3, '#190826'); // left horn
  px(ctx, x + 4, y - 20, 2, 3, '#190826'); // right horn
  const eyeColor = tick % 8 < 4 ? '#ff3b6b' : '#ffd166';
  px(ctx, x - 3, y - 16, 2, 1, eyeColor);
  px(ctx, x + 1, y - 16, 2, 1, eyeColor);

  // Crackling dragon energy sparks
  const sx = x + Math.round(Math.sin(tick * 0.5) * 14);
  const sy = y - 14 + Math.round(Math.cos(tick * 0.6) * 8);
  px(ctx, sx, sy, 2, 2, '#ff6b9d');

  // Active combat slash & spell VFX across the rift
  if (isActive) {
    const slashPhase = tick % 6;
    if (slashPhase < 3) {
      px(ctx, x - 10 + slashPhase * 4, y - 18 + slashPhase * 3, 8, 2, '#ffffff');
      px(ctx, x - 11 + slashPhase * 4, y - 17 + slashPhase * 3, 6, 2, '#ff6b9d');
    } else {
      px(ctx, x - 6, y - 14, 12, 2, '#c792ff');
      px(ctx, x - 2, y - 18, 4, 10, '#ffd166');
    }
  }
}

/** Zone 6: 银河交易所 (Galactic Market) */
function drawGalacticMarket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  isActive: boolean,
): void {
  // Ground shadow
  px(ctx, x - 24, y, 48, 5, 'rgba(9, 11, 22, 0.45)');

  // Timber frame posts
  px(ctx, x - 18, y - 16, 3, 17, '#5c3c24');
  px(ctx, x + 15, y - 16, 3, 17, '#5c3c24');

  // Friendly pixel merchant NPC behind counter
  px(ctx, x - 2, y - 13, 4, 4, '#ffe0bd'); // head
  px(ctx, x - 3, y - 15, 6, 2, '#7ec8ff'); // merchant cap
  px(ctx, x - 3, y - 9, 6, 5, '#4b3b8c'); // vest

  // Wooden counter
  px(ctx, x - 19, y - 6, 38, 8, '#3d2616');
  px(ctx, x - 18, y - 5, 36, 6, '#875938');
  px(ctx, x - 18, y - 6, 36, 2, '#b88054');

  // Gleaming gold coins & gem displays on counter
  px(ctx, x - 14, y - 8, 5, 2, '#f5c96b');
  px(ctx, x - 13, y - 9, 3, 1, '#fff2b2');
  px(ctx, x + 5, y - 8, 3, 3, '#7efce0'); // cyan gem
  px(ctx, x + 10, y - 8, 3, 3, '#ff6b9d'); // ruby gem
  if (tick % 6 < 3 || isActive) {
    px(ctx, x - 12, y - 11, 1, 1, '#ffffff');
    px(ctx, x + 6, y - 10, 1, 1, '#ffffff');
  }

  // Red-and-gold striped awning
  for (let i = 0; i < 8; i++) {
    const color = i % 2 === 0 ? '#d94862' : '#f5d78e';
    px(ctx, x - 20 + i * 5, y - 21, 5, 6, color);
    px(ctx, x - 20 + i * 5, y - 15, 5, 2, i % 2 === 0 ? '#9c2d42' : '#c9a659');
  }
  px(ctx, x - 21, y - 22, 42, 1, '#2b1921');

  // Hanging market lantern
  px(ctx, x - 15, y - 14, 2, 3, tick % 8 < 4 ? '#ffd166' : '#ffab40');

  // Wooden crates beside stall
  px(ctx, x + 19, y - 4, 8, 6, '#5c3c24');
  px(ctx, x + 20, y - 3, 6, 4, '#9c6b46');
  px(ctx, x - 27, y - 3, 7, 5, '#5c3c24');
  px(ctx, x - 26, y - 2, 5, 3, '#875938');
}

/**
 * 4. Active Zone Ground Aura & Subtle Light Pillar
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
  const pulse = tick % 10 < 5 ? 1 : 0;

  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(
    Math.round(x - 24 - pulse) + 0.5,
    Math.round(y - 6) + 0.5,
    48 + pulse * 2,
    13,
  );
}

/**
 * 5. Animated 16-Bit Adventurer Sprite (4-frame walk cycle + 7 action animations)
 */
export function drawAdventurer(
  ctx: CanvasRenderingContext2D,
  adv: AdventurerRenderState,
  bob: number,
): void {
  const x = Math.round(adv.x);
  const meta = ZONE_MAP[adv.zone] ?? ZONE_MAP.idle;
  const dir = adv.facing === 'left' ? -1 : 1;

  // Compute vertical bob & limb offsets
  let bodyBob = 0;
  let leftLegY = 0;
  let rightLegY = 0;
  let armSwing = 0;

  if (adv.moving) {
    const wf = adv.walkFrame % 4;
    bodyBob = wf % 2 === 1 ? -1 : 0;
    leftLegY = wf === 1 ? -1 : wf === 3 ? 1 : 0;
    rightLegY = wf === 3 ? -1 : wf === 1 ? 1 : 0;
    armSwing = wf === 1 ? 1 : wf === 3 ? -1 : 0;
  } else if (adv.zone === 'idle') {
    bodyBob = adv.tick % 12 < 6 ? 0 : -1;
  } else {
    // Action rhythmic bounce
    bodyBob = adv.tick % 6 < 3 ? -1 : 0;
    armSwing = adv.tick % 6 < 3 ? -2 : 1;
  }

  const y = Math.round(adv.y) + bob + bodyBob;

  // Ground shadow (stays grounded even when bobbing)
  px(ctx, x - 5, Math.round(adv.y) + bob + 1, 10, 3, 'rgba(9, 11, 22, 0.55)');

  // Boots / Legs
  px(ctx, x - 3, y - 2 + leftLegY, 2, 3, '#1e2c59');
  px(ctx, x + 1, y - 2 + rightLegY, 2, 3, '#1e2c59');

  // Cloak / Cape trailing behind
  px(ctx, x - 4 * dir, y - 8, 3, 6, '#233261');

  // Torso / Tunic (1px dark outline + zone-accented tunic)
  px(ctx, x - 4, y - 9, 8, 7, '#111629');
  px(ctx, x - 3, y - 8, 6, 5, meta.accent);
  px(ctx, x - 3, y - 5, 6, 1, '#f5c96b'); // belt

  // Head & Face
  px(ctx, x - 3, y - 14, 6, 5, '#111629');
  px(ctx, x - 2, y - 13, 4, 4, '#ffe0bd');
  // Eyes facing direction
  const eyeX = dir === 1 ? x : x - 1;
  px(ctx, eyeX, y - 12, 1, 1, '#1b1f33');

  // Starlight Adventurer Hat / Hood
  px(ctx, x - 4, y - 15, 8, 2, '#2d458a');
  px(ctx, x - 2, y - 17, 4, 2, '#3d5db3');
  px(ctx, x - 1, y - 18, 2, 1, '#ffd166'); // golden star tip

  // Animated action tool & context-aware pose when stationed at a zone
  if (!adv.moving) {
    drawActionToolAndEffect(ctx, x, y, dir, adv.zone, adv.tick, armSwing);
  } else {
    // Swinging hand during walk
    px(ctx, x + 3 * dir, y - 6 + armSwing, 2, 2, '#ffe0bd');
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
      // Rhythmic milking motion + milk splash
      px(ctx, x + 3 * dir, y - 6 + (phase < 3 ? 0 : 1), 3, 2, '#ffe0bd');
      if (phase < 3) {
        px(ctx, x + 6 * dir, y - 5, 1, 2, '#ffffff');
        px(ctx, x + 7 * dir, y - 3, 1, 2, '#8ad4ff');
      }
      break;
    }
    case 'woodcutting': {
      // Swinging glowing axe
      const swingUp = phase < 3;
      const ax = x + (swingUp ? 4 : 6) * dir;
      const ay = y - (swingUp ? 13 : 8);
      px(ctx, ax, ay, 2, 6, '#9c6b46');
      px(ctx, ax + dir, ay, 3, 3, '#9ee8ff');
      if (!swingUp) {
        px(ctx, x + 9 * dir, y - 7, 2, 2, '#d4a36a');
        px(ctx, x + 8 * dir, y - 11, 2, 2, '#7ee081');
      }
      break;
    }
    case 'crafting': {
      // Overhead hammering motion + golden spark burst
      const strike = phase >= 3;
      const hx = x + 4 * dir;
      const hy = y - (strike ? 8 : 14);
      px(ctx, hx, hy, 2, 5, '#9c6b46');
      px(ctx, hx - 1, hy - 1, 4, 2, '#b0bede');
      if (strike) {
        px(ctx, x + 6 * dir, y - 6, 2, 2, '#ffd166');
        px(ctx, x + 8 * dir, y - 9, 1, 1, '#ff8c42');
        px(ctx, x + 4 * dir, y - 10, 1, 1, '#ffffff');
      }
      break;
    }
    case 'labyrinth': {
      // Holding flickering torch aloft + runic sparkles
      const tx = x + 4 * dir;
      px(ctx, tx, y - 12, 2, 6, '#6b452f');
      px(ctx, tx, y - 14, 2, 2, phase < 3 ? '#ffd166' : '#ff8c42');
      px(ctx, x - 6 * dir, y - 12 - (phase % 3), 2, 2, '#c792ff');
      break;
    }
    case 'combat': {
      // Weapon slash / magic burst + hit flash
      const slash = phase < 3;
      px(ctx, x + 4 * dir, y - 11 + armSwing, 2, 7, '#e2e8f0');
      px(ctx, x + 3 * dir, y - 6 + armSwing, 4, 1, '#ffd166');
      if (slash) {
        px(ctx, x + 7 * dir, y - 13, 3, 2, '#ffffff');
        px(ctx, x + 9 * dir, y - 10, 2, 4, '#ff6b9d');
        px(ctx, x + 7 * dir, y - 6, 3, 2, '#c792ff');
      }
      break;
    }
    case 'market': {
      // Tossing gleaming gold coin + trade sparkle
      const coinY = y - 13 - (phase < 3 ? phase : 5 - phase);
      px(ctx, x + 4 * dir, coinY, 2, 2, '#ffd166');
      if (phase === 2) {
        px(ctx, x + 4 * dir, coinY - 2, 1, 1, '#ffffff');
      }
      break;
    }
    case 'idle':
    default:
      break;
  }
}

/**
 * 6. Particle Renderer
 */
export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: readonly Particle[],
): void {
  for (const p of particles) {
    px(ctx, p.x, p.y, p.size, p.size, p.color);
  }
}

/**
 * 7. Diegetic Floating Text (+XP, loot pops, combat damage numbers)
 */
export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  items: readonly FloatingTextItem[],
): void {
  if (items.length === 0) return;
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  for (const item of items) {
    const alpha =
      item.age > item.maxAge - 5
        ? Math.max(0.2, (item.maxAge - item.age) / 5)
        : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawOutlinedText(ctx, item.text, item.x, item.y, item.color, '#080a12');
    ctx.restore();
  }
}

/**
 * 8. Compact Zone Label Badges (highlighted when active or hovered)
 */
export function drawZoneLabels(
  ctx: CanvasRenderingContext2D,
  activeZone: IslandZone,
  hoveredZone: Exclude<IslandZone, 'idle'> | null,
  bob: number,
): void {
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  for (const z of ISLAND_ZONES) {
    const b = ZONE_BUILDINGS[z.id];
    const x = b.x;
    const y = b.y + bob + 15;
    const isActive = activeZone === z.id;
    const isHovered = hoveredZone === z.id;
    const text = z.labelEn.toUpperCase();
    const padW = Math.max(30, text.length * 4 + 8);
    const boxX = Math.round(x - padW / 2);
    const boxY = Math.round(y - 6);

    px(
      ctx,
      boxX,
      boxY,
      padW,
      8,
      isActive || isHovered
        ? 'rgba(19, 23, 43, 0.96)'
        : 'rgba(10, 12, 24, 0.78)',
    );

    if (isActive || isHovered) {
      ctx.strokeStyle = isHovered ? '#ffffff' : z.accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(boxX + 0.5, boxY + 0.5, padW - 1, 7);
    }

    ctx.fillStyle = isHovered ? '#ffffff' : isActive ? z.accent : '#a9b7de';
    ctx.fillText(text, x, y);
  }
}

/**
 * 9. Interactive 16-Bit Hover Tooltip Box (clamped inside 384x216)
 */
export function drawZoneTooltip(
  ctx: CanvasRenderingContext2D,
  hoveredZone: Exclude<IslandZone, 'idle'>,
  state: MirrorState,
  bob: number,
): void {
  const meta = ZONE_MAP[hoveredZone];
  const b = ZONE_BUILDINGS[hoveredZone];
  const isCurrent = state.zone === hoveredZone;
  const pct = Math.round(state.progress * 100);

  const line1 = `${meta.labelCn} · ${meta.labelEn}`;
  const line2 = isCurrent
    ? `ACTIVE · ${pct}%`
    : 'CLICK TO PREVIEW ZONE';

  const boxW = Math.max(96, Math.max(line1.length * 6, line2.length * 4) + 14);
  const boxH = 22;
  const rawX = Math.round(b.x - boxW / 2);
  const rawY = Math.round(b.y + bob - 50);
  const bx = Math.max(6, Math.min(VIRTUAL_WIDTH - boxW - 6, rawX));
  const by = Math.max(6, Math.min(VIRTUAL_HEIGHT - boxH - 22, rawY));

  px(ctx, bx, by, boxW, boxH, 'rgba(12, 14, 26, 0.95)');
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 7px monospace';
  ctx.fillStyle = meta.accent;
  ctx.fillText(line1, bx + Math.floor(boxW / 2), by + 9);

  ctx.font = 'bold 6px monospace';
  ctx.fillStyle = isCurrent ? '#ffffff' : '#b8c7eb';
  ctx.fillText(line2, bx + Math.floor(boxW / 2), by + 18);
}

/**
 * 10. Bottom Pixel Progress Ribbon
 */
export function drawProgressRibbon(
  ctx: CanvasRenderingContext2D,
  state: MirrorState,
): void {
  const active = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
  const barW = 168;
  const barH = 7;
  const x = Math.floor((VIRTUAL_WIDTH - barW) / 2);
  const y = VIRTUAL_HEIGHT - 13;

  px(ctx, x - 2, y - 2, barW + 4, barH + 4, '#0c0e1a');
  ctx.strokeStyle = '#3d4b80';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 1.5, y - 1.5, barW + 3, barH + 3);

  const fillW = Math.round(barW * Math.max(0, Math.min(1, state.progress)));
  if (fillW > 0) {
    px(ctx, x, y, fillW, barH, active.accent);
    px(ctx, x, y, fillW, 2, 'rgba(255, 255, 255, 0.3)');
  }
}
