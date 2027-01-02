/**
 * Layer 4: Single Source of Truth SceneRegistry (`Map<IslandZone, SceneDescriptor>`).
 *
 * Maps all 14 MWI zones (13 skills + idle) to their dedicated Hi-Bit WebP Atlas
 * and data-driven Scene Archetype instance with strict lifecycle:
 *   `enter(state)` / `onStateUpdate(state)` / `update(dt)` / `render(batcher, atlas, state)` / `exit()`
 */

import type { ActionNodePixelAtlas } from '../assets/action-node-pixel-atlas.ts';
import { ANIMATED_MONSTER_ATLAS_IDS, type LoadedAtlas } from '../assets/atlas-cache.ts';
import type { AvatarPixelAtlas } from '../assets/avatar-pixel-atlas.ts';
import type { ItemPixelAtlas } from '../assets/item-pixel-atlas.ts';
import type { MonsterPixelAtlas } from '../assets/monster-pixel-atlas.ts';
import type { IslandZone, MirrorState } from '../core/state-mirror.ts';
import type { AppearanceMode } from '../core/storage.ts';
import type { WebGL2SpriteBatcher } from '../render/webgl2-batcher.ts';
import { ArcaneSanctuaryScene } from './arcane-sanctuary.ts';
import { BossArenaScene } from './boss-arena.ts';
import { IndoorWorkshopScene } from './indoor-workshop.ts';
import { WildsTownScene } from './wilds-town.ts';

export interface SecondaryAtlasBinding {
  readonly atlas: LoadedAtlas;
  readonly texture: WebGLTexture | null;
}

export interface SceneRenderOptions {
  /** True when rendering inside the compact header banner underlay (skips redundant bottom skill progress bar). */
  readonly bannerMode?: boolean;
  /** Shared dynamic 512x512 SVG-to-Pixel item atlas (v0.12.0). */
  readonly itemAtlas?: ItemPixelAtlas | null;
  /** Shared pre-baked 48x64 Hi-Bit multi-layer Paper-Doll hero atlas (v0.13.0). */
  readonly paperDollAtlas?: SecondaryAtlasBinding | null;
  /** Shared dynamic 512x512 dual-layer SVG-to-Pixel avatar+outfit atlas (v0.16.0). */
  readonly avatarAtlas?: AvatarPixelAtlas | null;
  /** Shared dynamic 512x512 Vector-to-Pixel Hi-Bit monster atlas (v0.17.0). */
  readonly monsterAtlas?: MonsterPixelAtlas | null;
  /** Shared dynamic 512x512 Vector-to-Pixel gathering action node atlas (v0.23.0). */
  readonly actionNodeAtlas?: ActionNodePixelAtlas | null;
  /** Cosmetic override mode ('equipment' | 'cosmetic'). */
  readonly appearanceMode?: AppearanceMode;
}

export interface SceneInstance {
  readonly atlasId: string;
  enter(state: MirrorState): void;
  onStateUpdate(state: MirrorState): void;
  update(dtSec: number): void;
  render(
    batcher: WebGL2SpriteBatcher,
    atlas: LoadedAtlas | null,
    state: MirrorState,
    secondary?: SecondaryAtlasBinding | null,
    extras?: ReadonlyMap<string, SecondaryAtlasBinding> | null,
    options?: SceneRenderOptions,
  ): void;
  exit(): void;
}

export type SceneArchetype =
  | 'boss-arena'
  | 'arcane-sanctuary'
  | 'indoor-workshop'
  | 'wilds-town';

export interface SceneDescriptor {
  readonly zone: IslandZone;
  readonly atlasId: SceneArchetype;
  readonly atlasVersion?: number;
  readonly requiredFrames?: readonly string[];
  readonly secondaryAtlasId?: string;
  readonly secondaryAtlasVersion?: number;
  readonly extraAtlasIds?: readonly string[];
  readonly archetype: SceneArchetype;
  readonly create: () => SceneInstance;
}

export const ALL_ISLAND_ZONES: readonly IslandZone[] = Object.freeze([
  'combat',
  'enhancing',
  'alchemy',
  'labyrinth',
  'cheesesmithing',
  'crafting',
  'tailoring',
  'cooking',
  'brewing',
  'milking',
  'foraging',
  'woodcutting',
  'market',
  'idle',
]);

const LABYRINTH_SKILLING_ROUTE_ZONES: ReadonlySet<IslandZone> = new Set<IslandZone>([
  'milking',
  'foraging',
  'woodcutting',
  'cheesesmithing',
  'crafting',
  'tailoring',
  'cooking',
  'brewing',
  'alchemy',
  'enhancing',
]);

/**
 * Compound State Router (Flyweight Scene Reuse):
 * Dynamically dispatches active Labyrinth sub-rooms to their matching scene archetype:
 * - `labyrinth.combat` -> `'combat'` (`BossArenaScene` with `labyrinth_chamber` biome)
 * - `labyrinth.skilling` -> matching 10-skill `IslandZone` (`IndoorWorkshopScene` / `WildsTownScene` / `ArcaneSanctuaryScene`)
 * - `labyrinth.treasure` / `descend` / `portal` -> `'labyrinth'` (`ArcaneSanctuaryScene` variant)
 */
export function resolveEffectiveSceneZone(state: MirrorState): IslandZone {
  const lab = state.labyrinth;
  if (lab?.active || state.zone === 'labyrinth') {
    const roomType = lab?.roomType ?? 'portal';
    if (roomType === 'combat') {
      return 'combat';
    }
    if (roomType === 'skilling' && lab?.skillZone && LABYRINTH_SKILLING_ROUTE_ZONES.has(lab.skillZone)) {
      return lab.skillZone;
    }
    return 'labyrinth';
  }
  return state.zone;
}

export function createDefaultSceneRegistry(): Map<IslandZone, SceneDescriptor> {
  const registry = new Map<IslandZone, SceneDescriptor>();

  const register = (desc: SceneDescriptor): void => {
    registry.set(desc.zone, desc);
  };

  // 1. Combat Flagship: Boss Arena (v2) + 115-Monster Pixel Atlas (v2) + Hi-Bit VFX Flipbooks (v1)
  register({
    zone: 'combat',
    atlasId: 'boss-arena',
    atlasVersion: 2,
    requiredFrames: ['backdrop_cavern', 'hero_magic_idle_0'],
    secondaryAtlasId: 'monsters',
    secondaryAtlasVersion: 2,
    extraAtlasIds: ['vfx-flipbooks', ...ANIMATED_MONSTER_ATLAS_IDS],
    archetype: 'boss-arena',
    create: () => new BossArenaScene(),
  });

  // 2. Arcane Sanctuary Archetype (enhancing, alchemy, labyrinth) — v3 Hi-Bit Gothic Sanctum
  for (const zone of ['enhancing', 'alchemy', 'labyrinth'] as const) {
    register({
      zone,
      atlasId: 'arcane-sanctuary',
      atlasVersion: 3,
      requiredFrames: ['hero_enhancing_0', 'hero_alchemy_0', 'burst_celestial_0', 'burst_crack_0'],
      archetype: 'arcane-sanctuary',
      create: () => new ArcaneSanctuaryScene(zone),
    });
  }

  // 3. Indoor Workshop Archetype (cheesesmithing, crafting, tailoring, cooking, brewing) — v4
  for (const zone of ['cheesesmithing', 'crafting', 'tailoring', 'cooking', 'brewing'] as const) {
    register({
      zone,
      atlasId: 'indoor-workshop',
      atlasVersion: 4,
      requiredFrames: [
        'hero_smithing_0',
        'hero_cheesemaking_0',
        'hero_crafting_0',
        'hero_tailoring_0',
        'hero_cooking_0',
        'hero_brewing_0',
        'station_cheese_press',
        'cheese_burble',
        'cheese_eternal',
        'burst_spark_0',
      ],
      archetype: 'indoor-workshop',
      create: () => new IndoorWorkshopScene(zone),
    });
  }

  // 4. Wilds & Town Archetype (milking, foraging, woodcutting, market, idle) — v3
  for (const zone of ['milking', 'foraging', 'woodcutting', 'market', 'idle'] as const) {
    register({
      zone,
      atlasId: 'wilds-town',
      atlasVersion: 3,
      requiredFrames: ['hero_woodcutting_0', 'hero_foraging_0', 'hero_milking_0', 'burst_spark_0'],
      archetype: 'wilds-town',
      create: () => new WildsTownScene(zone),
    });
  }

  return registry;
}
