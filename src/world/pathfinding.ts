import type { IslandZone } from '../core/state-mirror.ts';

export const VIRTUAL_WIDTH = 384;
export const VIRTUAL_HEIGHT = 216;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface ZoneHitbox {
  readonly zone: Exclude<IslandZone, 'idle'>;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type ActionAnimKind =
  | 'milking'
  | 'woodcutting'
  | 'crafting'
  | 'labyrinth'
  | 'combat'
  | 'market'
  | 'idle';

export interface ActionAnimationSpec {
  readonly zone: IslandZone;
  readonly kind: ActionAnimKind;
  readonly tool: 'pail' | 'axe' | 'hammer' | 'torch' | 'blade' | 'coin' | 'none';
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly defaultXpLabel: string;
  readonly defaultLootLabel: string;
  readonly frameCount: number;
}

/** Central starlit cobblestone plaza hub where all island paths meet. */
export const PLAZA_HUB: Point = Object.freeze({ x: 192, y: 118 });

/** Building focal points in virtual 384x216 coordinates (before levitation bob). */
export const ZONE_BUILDINGS: Readonly<Record<IslandZone, Point>> = Object.freeze({
  milking: Object.freeze({ x: 74, y: 124 }),
  woodcutting: Object.freeze({ x: 114, y: 94 }),
  crafting: Object.freeze({ x: 192, y: 86 }),
  labyrinth: Object.freeze({ x: 270, y: 94 }),
  combat: Object.freeze({ x: 310, y: 124 }),
  market: Object.freeze({ x: 192, y: 148 }),
  idle: PLAZA_HUB,
});

/**
 * Standing / working anchor for the adventurer at each zone.
 * Offset slightly from each building center so the adventurer stands in front
 * of the prop rather than clipping through the roof or portal.
 */
export const ZONE_ANCHORS: Readonly<Record<IslandZone, Point>> = Object.freeze({
  milking: Object.freeze({ x: 96, y: 126 }),
  woodcutting: Object.freeze({ x: 128, y: 104 }),
  crafting: Object.freeze({ x: 192, y: 100 }),
  labyrinth: Object.freeze({ x: 256, y: 104 }),
  combat: Object.freeze({ x: 288, y: 126 }),
  market: Object.freeze({ x: 192, y: 136 }),
  idle: PLAZA_HUB,
});

/** Intermediate cobblestone path elbows radiating from PLAZA_HUB to each zone. */
const ZONE_APPROACH_WAYPOINTS: Readonly<Record<IslandZone, readonly Point[]>> =
  Object.freeze({
    milking: Object.freeze([Object.freeze({ x: 142, y: 122 })]),
    woodcutting: Object.freeze([Object.freeze({ x: 154, y: 110 })]),
    crafting: Object.freeze([]),
    labyrinth: Object.freeze([Object.freeze({ x: 230, y: 110 })]),
    combat: Object.freeze([Object.freeze({ x: 242, y: 122 })]),
    market: Object.freeze([]),
    idle: Object.freeze([]),
  });

/**
 * Non-overlapping hitboxes for interactive hover/click on the 6 zone buildings.
 * Coordinates are in virtual 384x216 space (matching un-bobbed island geometry).
 */
export const ZONE_HITBOXES: readonly ZoneHitbox[] = Object.freeze([
  Object.freeze({ zone: 'milking', x: 46, y: 108, w: 54, h: 30 }),
  Object.freeze({ zone: 'woodcutting', x: 90, y: 58, w: 48, h: 40 }),
  Object.freeze({ zone: 'crafting', x: 168, y: 56, w: 48, h: 38 }),
  Object.freeze({ zone: 'labyrinth', x: 250, y: 64, w: 40, h: 34 }),
  Object.freeze({ zone: 'combat', x: 286, y: 100, w: 48, h: 36 }),
  Object.freeze({ zone: 'market', x: 164, y: 126, w: 56, h: 32 }),
]);

export const ACTION_ANIMATION_MAP: Readonly<Record<IslandZone, ActionAnimationSpec>> =
  Object.freeze({
    milking: Object.freeze({
      zone: 'milking',
      kind: 'milking',
      tool: 'pail',
      primaryColor: '#ffffff',
      secondaryColor: '#8ad4ff',
      defaultXpLabel: '+42 Milk XP',
      defaultLootLabel: '+1 Cosmic Milk',
      frameCount: 4,
    }),
    woodcutting: Object.freeze({
      zone: 'woodcutting',
      kind: 'woodcutting',
      tool: 'axe',
      primaryColor: '#7ee081',
      secondaryColor: '#d4a36a',
      defaultXpLabel: '+58 Grove XP',
      defaultLootLabel: '+1 Arcane Log',
      frameCount: 4,
    }),
    crafting: Object.freeze({
      zone: 'crafting',
      kind: 'crafting',
      tool: 'hammer',
      primaryColor: '#ffd166',
      secondaryColor: '#ff8c42',
      defaultXpLabel: '+75 Forge XP',
      defaultLootLabel: '+1 Starlight Bar',
      frameCount: 4,
    }),
    labyrinth: Object.freeze({
      zone: 'labyrinth',
      kind: 'labyrinth',
      tool: 'torch',
      primaryColor: '#c792ff',
      secondaryColor: '#ffd166',
      defaultXpLabel: '+90 Maze XP',
      defaultLootLabel: '+1 Shroud Relic',
      frameCount: 4,
    }),
    combat: Object.freeze({
      zone: 'combat',
      kind: 'combat',
      tool: 'blade',
      primaryColor: '#ff6b9d',
      secondaryColor: '#c792ff',
      defaultXpLabel: '+120 Combat XP',
      defaultLootLabel: '+1 Dragon Scale',
      frameCount: 4,
    }),
    market: Object.freeze({
      zone: 'market',
      kind: 'market',
      tool: 'coin',
      primaryColor: '#ffd166',
      secondaryColor: '#7ec8ff',
      defaultXpLabel: '+250 Gold',
      defaultLootLabel: 'Trade Filled!',
      frameCount: 4,
    }),
    idle: Object.freeze({
      zone: 'idle',
      kind: 'idle',
      tool: 'none',
      primaryColor: '#7ec8ff',
      secondaryColor: '#b8d7ff',
      defaultXpLabel: 'Resting...',
      defaultLootLabel: '',
      frameCount: 2,
    }),
  });

export function getActionAnimation(zone: IslandZone): ActionAnimationSpec {
  return ACTION_ANIMATION_MAP[zone] ?? ACTION_ANIMATION_MAP.idle;
}

function pointsEqual(a: Point, b: Point): boolean {
  return Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y);
}

function dedupeConsecutive(points: Point[]): Point[] {
  const result: Point[] = [];
  for (const pt of points) {
    const prev = result[result.length - 1];
    if (!prev || !pointsEqual(prev, pt)) {
      result.push({ x: Math.round(pt.x), y: Math.round(pt.y) });
    }
  }
  return result;
}

/**
 * Pure waypoint pathfinder between any two island zones along the
 * cobblestone starlit plaza network.
 */
export function computeZonePath(
  fromZone: IslandZone,
  toZone: IslandZone,
): Point[] {
  const target = ZONE_ANCHORS[toZone] ?? PLAZA_HUB;
  if (fromZone === toZone) {
    return [{ x: target.x, y: target.y }];
  }

  const waypoints: Point[] = [];
  const start = ZONE_ANCHORS[fromZone] ?? PLAZA_HUB;
  waypoints.push(start);

  // Walk back along the departure spoke to the central plaza hub
  const departSpoke = ZONE_APPROACH_WAYPOINTS[fromZone] ?? [];
  for (let i = departSpoke.length - 1; i >= 0; i--) {
    waypoints.push(departSpoke[i]);
  }

  if (fromZone !== 'idle' && toZone !== 'idle') {
    waypoints.push(PLAZA_HUB);
  }

  // Walk out along the destination spoke to the destination zone anchor
  const arriveSpoke = ZONE_APPROACH_WAYPOINTS[toZone] ?? [];
  for (const wp of arriveSpoke) {
    waypoints.push(wp);
  }

  waypoints.push(target);
  return dedupeConsecutive(waypoints);
}

/**
 * Computes a smooth path from the adventurer's current arbitrary position
 * to a new destination zone, routing via the central plaza hub when crossing
 * between different zones.
 */
export function computePathFromPoint(
  current: Point,
  fromZone: IslandZone,
  toZone: IslandZone,
): Point[] {
  const target = ZONE_ANCHORS[toZone] ?? PLAZA_HUB;
  if (fromZone === toZone) {
    return [{ x: target.x, y: target.y }];
  }

  const distToHub = Math.hypot(current.x - PLAZA_HUB.x, current.y - PLAZA_HUB.y);
  const waypoints: Point[] = [];

  if (distToHub > 10 && fromZone !== 'idle') {
    const departSpoke = ZONE_APPROACH_WAYPOINTS[fromZone] ?? [];
    for (let i = departSpoke.length - 1; i >= 0; i--) {
      const wp = departSpoke[i];
      if (Math.hypot(wp.x - PLAZA_HUB.x, wp.y - PLAZA_HUB.y) < distToHub) {
        waypoints.push(wp);
      }
    }
  }

  if (toZone !== 'idle') {
    waypoints.push(PLAZA_HUB);
  }

  const arriveSpoke = ZONE_APPROACH_WAYPOINTS[toZone] ?? [];
  for (const wp of arriveSpoke) {
    waypoints.push(wp);
  }

  waypoints.push(target);
  return dedupeConsecutive(waypoints);
}

export interface StepPathResult {
  readonly pos: Point;
  readonly remaining: Point[];
  readonly arrived: boolean;
  readonly moving: boolean;
  readonly facing: 'left' | 'right';
}

/**
 * Advances an entity along a waypoint path by `speedPxPerTick` pixels.
 * Returns integer-snapped coordinates for crisp 16-bit pixel rendering.
 */
export function stepAlongPath(
  current: Point,
  path: readonly Point[],
  speedPxPerTick = 4.5,
  previousFacing: 'left' | 'right' = 'right',
): StepPathResult {
  if (path.length === 0) {
    return {
      pos: { x: current.x, y: current.y },
      remaining: [],
      arrived: true,
      moving: false,
      facing: previousFacing,
    };
  }

  const queue = path.map((p) => ({ x: p.x, y: p.y }));
  let cx = current.x;
  let cy = current.y;
  let budget = Math.max(0.5, speedPxPerTick);
  let facing: 'left' | 'right' = previousFacing;

  while (queue.length > 0 && budget > 0) {
    const next = queue[0];
    const dx = next.x - cx;
    const dy = next.y - cy;
    const dist = Math.hypot(dx, dy);

    if (Math.abs(dx) > 0.25) {
      facing = dx < 0 ? 'left' : 'right';
    }

    if (dist <= budget) {
      cx = next.x;
      cy = next.y;
      budget -= dist;
      queue.shift();
    } else {
      const ratio = budget / dist;
      cx += dx * ratio;
      cy += dy * ratio;
      budget = 0;
    }
  }

  return {
    pos: { x: cx, y: cy },
    remaining: queue,
    arrived: queue.length === 0,
    moving: true,
    facing,
  };
}

/**
 * Hit-tests a virtual (384x216) point against the 6 interactive island buildings.
 */
export function hitTestZone(
  vx: number,
  vy: number,
  bobOffset = 0,
): Exclude<IslandZone, 'idle'> | null {
  for (const box of ZONE_HITBOXES) {
    const by = box.y + bobOffset;
    if (vx >= box.x && vx <= box.x + box.w && vy >= by && vy <= by + box.h) {
      return box.zone;
    }
  }
  return null;
}

export interface FloatingTextItem {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  age: number;
  maxAge: number;
}

/**
 * Pure lifecycle manager for diegetic pixel floating text (+XP, loot pops, damage numbers).
 */
export class FloatingTextManager {
  private items: FloatingTextItem[] = [];
  private nextId = 1;
  private readonly maxItems: number;

  constructor(maxItems = 14) {
    this.maxItems = Math.max(1, maxItems);
  }

  public spawn(
    text: string,
    x: number,
    y: number,
    color: string,
    maxAge = 20,
    vy = -0.65,
  ): FloatingTextItem | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    const item: FloatingTextItem = {
      id: this.nextId++,
      text: trimmed,
      x: Math.round(x),
      y: Math.round(y),
      vy,
      color,
      age: 0,
      maxAge: Math.max(4, Math.round(maxAge)),
    };
    this.items.push(item);
    if (this.items.length > this.maxItems) {
      this.items.splice(0, this.items.length - this.maxItems);
    }
    return item;
  }

  public step(): void {
    const alive: FloatingTextItem[] = [];
    for (const item of this.items) {
      item.age += 1;
      item.y += item.vy;
      if (item.age < item.maxAge) {
        alive.push(item);
      }
    }
    this.items = alive;
  }

  public getActive(): readonly FloatingTextItem[] {
    return this.items;
  }

  public clear(): void {
    this.items = [];
  }
}
