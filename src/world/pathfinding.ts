import type { IslandZone } from '../core/state-mirror.ts';

export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;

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

export type ActionAnimKind = IslandZone;

export type ActionToolKind =
  | 'pail'
  | 'basket'
  | 'axe'
  | 'hammer'
  | 'chisel'
  | 'needle'
  | 'ladle'
  | 'teapot'
  | 'flask'
  | 'wand'
  | 'torch'
  | 'blade'
  | 'coin'
  | 'none';

export interface ActionAnimationSpec {
  readonly zone: IslandZone;
  readonly kind: ActionAnimKind;
  readonly tool: ActionToolKind;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly defaultXpLabel: string;
  readonly defaultLootLabel: string;
  readonly frameCount: number;
}

/** Central starlit cobblestone plaza hub where all island paths meet (640x360). */
export const PLAZA_HUB: Point = Object.freeze({ x: 314, y: 198 });

/** Building focal points in virtual 640x360 coordinates (before levitation bob). */
export const ZONE_BUILDINGS: Readonly<Record<IslandZone, Point>> = Object.freeze({
  milking: Object.freeze({ x: 98, y: 210 }),
  foraging: Object.freeze({ x: 126, y: 152 }),
  woodcutting: Object.freeze({ x: 196, y: 122 }),
  cheesesmithing: Object.freeze({ x: 272, y: 112 }),
  crafting: Object.freeze({ x: 346, y: 112 }),
  tailoring: Object.freeze({ x: 420, y: 118 }),
  cooking: Object.freeze({ x: 218, y: 178 }),
  brewing: Object.freeze({ x: 258, y: 242 }),
  alchemy: Object.freeze({ x: 396, y: 178 }),
  enhancing: Object.freeze({ x: 464, y: 174 }),
  labyrinth: Object.freeze({ x: 502, y: 136 }),
  combat: Object.freeze({ x: 542, y: 210 }),
  market: Object.freeze({ x: 366, y: 246 }),
  idle: PLAZA_HUB,
});

/**
 * Standing / working anchor for the adventurer at each of the 13 stations + plaza.
 * Positioned neatly in front of each workstation so the character faces the prop cleanly.
 */
export const ZONE_ANCHORS: Readonly<Record<IslandZone, Point>> = Object.freeze({
  milking: Object.freeze({ x: 134, y: 212 }),
  foraging: Object.freeze({ x: 158, y: 158 }),
  woodcutting: Object.freeze({ x: 220, y: 134 }),
  cheesesmithing: Object.freeze({ x: 272, y: 134 }),
  crafting: Object.freeze({ x: 346, y: 134 }),
  tailoring: Object.freeze({ x: 412, y: 138 }),
  cooking: Object.freeze({ x: 246, y: 186 }),
  brewing: Object.freeze({ x: 282, y: 232 }),
  alchemy: Object.freeze({ x: 372, y: 186 }),
  enhancing: Object.freeze({ x: 440, y: 188 }),
  labyrinth: Object.freeze({ x: 478, y: 150 }),
  combat: Object.freeze({ x: 500, y: 214 }),
  market: Object.freeze({ x: 348, y: 230 }),
  idle: PLAZA_HUB,
});

/** Intermediate cobblestone path elbows radiating from PLAZA_HUB to each station. */
export const ZONE_APPROACH_WAYPOINTS: Readonly<Record<IslandZone, readonly Point[]>> =
  Object.freeze({
    milking: Object.freeze([Object.freeze({ x: 212, y: 204 })]),
    foraging: Object.freeze([Object.freeze({ x: 238, y: 182 })]),
    woodcutting: Object.freeze([Object.freeze({ x: 266, y: 162 })]),
    cheesesmithing: Object.freeze([Object.freeze({ x: 294, y: 160 })]),
    crafting: Object.freeze([Object.freeze({ x: 330, y: 160 })]),
    tailoring: Object.freeze([Object.freeze({ x: 366, y: 162 })]),
    cooking: Object.freeze([]),
    brewing: Object.freeze([]),
    alchemy: Object.freeze([]),
    enhancing: Object.freeze([Object.freeze({ x: 382, y: 194 })]),
    labyrinth: Object.freeze([Object.freeze({ x: 406, y: 170 })]),
    combat: Object.freeze([Object.freeze({ x: 420, y: 208 })]),
    market: Object.freeze([]),
    idle: Object.freeze([]),
  });

/**
 * Strictly non-overlapping hitboxes for interactive hover/click on all 13 workstations.
 * Coordinates are in virtual 640x360 space (matching un-bobbed island geometry).
 */
export const ZONE_HITBOXES: readonly ZoneHitbox[] = Object.freeze([
  Object.freeze({ zone: 'milking', x: 64, y: 186, w: 62, h: 42 }),
  Object.freeze({ zone: 'foraging', x: 96, y: 132, w: 56, h: 36 }),
  Object.freeze({ zone: 'woodcutting', x: 164, y: 80, w: 62, h: 52 }),
  Object.freeze({ zone: 'cheesesmithing', x: 242, y: 76, w: 58, h: 48 }),
  Object.freeze({ zone: 'crafting', x: 316, y: 82, w: 56, h: 42 }),
  Object.freeze({ zone: 'tailoring', x: 390, y: 86, w: 56, h: 44 }),
  Object.freeze({ zone: 'cooking', x: 190, y: 152, w: 54, h: 38 }),
  Object.freeze({ zone: 'brewing', x: 230, y: 214, w: 54, h: 42 }),
  Object.freeze({ zone: 'alchemy', x: 370, y: 150, w: 54, h: 40 }),
  Object.freeze({ zone: 'enhancing', x: 438, y: 146, w: 54, h: 42 }),
  Object.freeze({ zone: 'labyrinth', x: 472, y: 98, w: 58, h: 44 }),
  Object.freeze({ zone: 'combat', x: 506, y: 172, w: 72, h: 54 }),
  Object.freeze({ zone: 'market', x: 332, y: 214, w: 68, h: 46 }),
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
      defaultLootLabel: '+1 Holy Milk',
      frameCount: 4,
    }),
    foraging: Object.freeze({
      zone: 'foraging',
      kind: 'foraging',
      tool: 'basket',
      primaryColor: '#9ef58c',
      secondaryColor: '#ff9ec4',
      defaultXpLabel: '+48 Forage XP',
      defaultLootLabel: '+1 Star Fruit',
      frameCount: 4,
    }),
    woodcutting: Object.freeze({
      zone: 'woodcutting',
      kind: 'woodcutting',
      tool: 'axe',
      primaryColor: '#5be095',
      secondaryColor: '#d4a36a',
      defaultXpLabel: '+58 Wood XP',
      defaultLootLabel: '+1 Arcane Log',
      frameCount: 4,
    }),
    cheesesmithing: Object.freeze({
      zone: 'cheesesmithing',
      kind: 'cheesesmithing',
      tool: 'hammer',
      primaryColor: '#ffd166',
      secondaryColor: '#ff8c42',
      defaultXpLabel: '+75 Smith XP',
      defaultLootLabel: '+1 Holy Cheese',
      frameCount: 4,
    }),
    crafting: Object.freeze({
      zone: 'crafting',
      kind: 'crafting',
      tool: 'chisel',
      primaryColor: '#e6c27a',
      secondaryColor: '#9ee8ff',
      defaultXpLabel: '+72 Craft XP',
      defaultLootLabel: '+1 Starlight Gear',
      frameCount: 4,
    }),
    tailoring: Object.freeze({
      zone: 'tailoring',
      kind: 'tailoring',
      tool: 'needle',
      primaryColor: '#ff9ed2',
      secondaryColor: '#fff0f8',
      defaultXpLabel: '+68 Tailor XP',
      defaultLootLabel: '+1 Radiant Cloth',
      frameCount: 4,
    }),
    cooking: Object.freeze({
      zone: 'cooking',
      kind: 'cooking',
      tool: 'ladle',
      primaryColor: '#ff8a5b',
      secondaryColor: '#ffe394',
      defaultXpLabel: '+64 Cook XP',
      defaultLootLabel: '+1 Star Pie',
      frameCount: 4,
    }),
    brewing: Object.freeze({
      zone: 'brewing',
      kind: 'brewing',
      tool: 'teapot',
      primaryColor: '#7ce8d0',
      secondaryColor: '#d4fff5',
      defaultXpLabel: '+66 Brew XP',
      defaultLootLabel: '+1 Super Tea',
      frameCount: 4,
    }),
    alchemy: Object.freeze({
      zone: 'alchemy',
      kind: 'alchemy',
      tool: 'flask',
      primaryColor: '#b48cff',
      secondaryColor: '#7ee081',
      defaultXpLabel: '+85 Alchemy XP',
      defaultLootLabel: '+1 Essence',
      frameCount: 4,
    }),
    enhancing: Object.freeze({
      zone: 'enhancing',
      kind: 'enhancing',
      tool: 'wand',
      primaryColor: '#7efce0',
      secondaryColor: '#ffd166',
      defaultXpLabel: '+110 Enhance XP',
      defaultLootLabel: 'Enhance Spark!',
      frameCount: 4,
    }),
    labyrinth: Object.freeze({
      zone: 'labyrinth',
      kind: 'labyrinth',
      tool: 'torch',
      primaryColor: '#c792ff',
      secondaryColor: '#ffd166',
      defaultXpLabel: '+95 Maze XP',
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
      defaultLootLabel: 'Order Filled!',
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
 * Pure waypoint pathfinder between any two island stations along the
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

  const departSpoke = ZONE_APPROACH_WAYPOINTS[fromZone] ?? [];
  for (let i = departSpoke.length - 1; i >= 0; i--) {
    waypoints.push(departSpoke[i]);
  }

  if (fromZone !== 'idle' && toZone !== 'idle') {
    waypoints.push(PLAZA_HUB);
  }

  const arriveSpoke = ZONE_APPROACH_WAYPOINTS[toZone] ?? [];
  for (const wp of arriveSpoke) {
    waypoints.push(wp);
  }

  waypoints.push(target);
  return dedupeConsecutive(waypoints);
}

/**
 * Computes a smooth path from the adventurer's current arbitrary position
 * to a new destination station, routing via PLAZA_HUB when crossing zones.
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

  if (distToHub > 14 && fromZone !== 'idle') {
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
 */
export function stepAlongPath(
  current: Point,
  path: readonly Point[],
  speedPxPerTick = 7.5,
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
 * Hit-tests a virtual (640x360) point against all 13 interactive workstations.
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
 * Pure lifecycle manager for diegetic floating text (+XP, loot pops, combat damage).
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
    vy = -0.95,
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
