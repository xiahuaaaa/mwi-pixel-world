/**
 * Layer 4d: 17 MWI Combat Biomes (12 Normal Combat Zones + 5 Dungeons).
 *
 * Maps every CombatZoneId to themed terrain/backdrop palettes, fragment shader
 * lighting colors, ambient particle hues, procedural pixel prop motifs, and
 * canonical default monster slugs from assets/atlases/monsters.json.
 */

export type CombatZoneId =
  | 'smelly_planet'
  | 'swamp_planet'
  | 'aqua_planet'
  | 'jungle_planet'
  | 'gobo_planet'
  | 'planet_of_the_eyes'
  | 'sorcerers_tower'
  | 'bear_with_it'
  | 'golem_cave'
  | 'twilight_zone'
  | 'infernal_abyss'
  | 'dragon_planet'
  | 'chimerical_den'
  | 'sinister_circus'
  | 'enchanted_fortress'
  | 'pirate_cove'
  | 'constellation_temple'
  | 'labyrinth_chamber';

export type BiomePropStyle =
  | 'crystals'
  | 'lava'
  | 'bog'
  | 'coral'
  | 'vines'
  | 'ruins'
  | 'eyes'
  | 'tents'
  | 'stars'
  | 'labyrinth_sconces';

export type BackdropArchetype = 'cavern' | 'outdoor' | 'volcanic_abyss' | 'astral_arena';

export interface CombatBiomeConfig {
  readonly id: CombatZoneId;
  readonly nameEn: string;
  readonly nameCn: string;
  readonly isDungeon: boolean;
  readonly backdropArchetype: BackdropArchetype;
  readonly clearColor: readonly [number, number, number];
  readonly skyTint: readonly [number, number, number];
  readonly floorTint: readonly [number, number, number];
  readonly pillarTint: readonly [number, number, number];
  readonly runeColor: readonly [number, number, number];
  readonly primaryLightColor: readonly [number, number, number];
  readonly secondaryLightColor: readonly [number, number, number];
  readonly ambientColor: readonly [number, number, number];
  readonly propStyle: BiomePropStyle;
  readonly defaultMonsters: readonly string[];
}

export const ALL_COMBAT_ZONES: readonly CombatZoneId[] = Object.freeze([
  'smelly_planet',
  'swamp_planet',
  'aqua_planet',
  'jungle_planet',
  'gobo_planet',
  'planet_of_the_eyes',
  'sorcerers_tower',
  'bear_with_it',
  'golem_cave',
  'twilight_zone',
  'infernal_abyss',
  'dragon_planet',
  'chimerical_den',
  'sinister_circus',
  'enchanted_fortress',
  'pirate_cove',
  'constellation_temple',
  'labyrinth_chamber',
]);

export const COMBAT_BIOMES: Readonly<Record<CombatZoneId, CombatBiomeConfig>> = Object.freeze({
  smelly_planet: {
    id: 'smelly_planet',
    nameEn: 'Smelly Planet',
    nameCn: '臭味星球',
    isDungeon: false,
    backdropArchetype: 'outdoor',
    clearColor: [0.06, 0.09, 0.05],
    skyTint: [0.68, 0.86, 0.54],
    floorTint: [0.76, 0.84, 0.62],
    pillarTint: [0.66, 0.78, 0.56],
    runeColor: [0.58, 0.92, 0.34],
    primaryLightColor: [0.62, 0.86, 0.28],
    secondaryLightColor: [0.85, 0.95, 0.45],
    ambientColor: [0.68, 0.96, 0.42],
    propStyle: 'bog',
    defaultMonsters: ['fly', 'skunk', 'slimy'],
  },
  swamp_planet: {
    id: 'swamp_planet',
    nameEn: 'Swamp Planet',
    nameCn: '沼泽星球',
    isDungeon: false,
    backdropArchetype: 'outdoor',
    clearColor: [0.03, 0.08, 0.06],
    skyTint: [0.46, 0.82, 0.64],
    floorTint: [0.54, 0.78, 0.62],
    pillarTint: [0.48, 0.72, 0.58],
    runeColor: [0.28, 0.92, 0.58],
    primaryLightColor: [0.24, 0.78, 0.46],
    secondaryLightColor: [0.62, 0.98, 0.42],
    ambientColor: [0.42, 0.95, 0.58],
    propStyle: 'bog',
    defaultMonsters: ['frog', 'venomous_frog', 'swamp_giant'],
  },
  aqua_planet: {
    id: 'aqua_planet',
    nameEn: 'Aqua Planet',
    nameCn: '海洋星球',
    isDungeon: false,
    backdropArchetype: 'outdoor',
    clearColor: [0.02, 0.07, 0.13],
    skyTint: [0.42, 0.82, 1.0],
    floorTint: [0.56, 0.86, 0.98],
    pillarTint: [0.48, 0.84, 0.96],
    runeColor: [0.22, 0.88, 1.0],
    primaryLightColor: [0.18, 0.72, 0.98],
    secondaryLightColor: [0.48, 0.98, 0.92],
    ambientColor: [0.52, 0.94, 1.0],
    propStyle: 'coral',
    defaultMonsters: ['crab', 'turuto', 'leviathan'],
  },
  jungle_planet: {
    id: 'jungle_planet',
    nameEn: 'Jungle Planet',
    nameCn: '丛林星球',
    isDungeon: false,
    backdropArchetype: 'outdoor',
    clearColor: [0.03, 0.09, 0.04],
    skyTint: [0.52, 0.92, 0.52],
    floorTint: [0.62, 0.88, 0.56],
    pillarTint: [0.54, 0.76, 0.48],
    runeColor: [0.36, 0.96, 0.46],
    primaryLightColor: [0.34, 0.86, 0.44],
    secondaryLightColor: [0.84, 0.98, 0.42],
    ambientColor: [0.58, 0.98, 0.52],
    propStyle: 'vines',
    defaultMonsters: ['jungle_sprite', 'treant', 'panther'],
  },
  gobo_planet: {
    id: 'gobo_planet',
    nameEn: 'Gobo Planet',
    nameCn: '哥布林星球',
    isDungeon: false,
    backdropArchetype: 'outdoor',
    clearColor: [0.08, 0.07, 0.04],
    skyTint: [0.88, 0.82, 0.58],
    floorTint: [0.92, 0.84, 0.64],
    pillarTint: [0.84, 0.74, 0.54],
    runeColor: [0.96, 0.74, 0.28],
    primaryLightColor: [0.92, 0.62, 0.22],
    secondaryLightColor: [0.66, 0.92, 0.36],
    ambientColor: [0.98, 0.78, 0.38],
    propStyle: 'tents',
    defaultMonsters: ['gobo_stabby', 'gobo_slashy', 'gobo_chieftain'],
  },
  planet_of_the_eyes: {
    id: 'planet_of_the_eyes',
    nameEn: 'Planet of the Eyes',
    nameCn: '眼球星球',
    isDungeon: false,
    backdropArchetype: 'astral_arena',
    clearColor: [0.07, 0.03, 0.11],
    skyTint: [0.82, 0.56, 0.98],
    floorTint: [0.76, 0.62, 0.94],
    pillarTint: [0.72, 0.52, 0.92],
    runeColor: [0.86, 0.38, 0.98],
    primaryLightColor: [0.82, 0.28, 0.88],
    secondaryLightColor: [0.42, 0.92, 1.0],
    ambientColor: [0.92, 0.54, 1.0],
    propStyle: 'eyes',
    defaultMonsters: ['eye', 'veyes', 'the_watcher'],
  },
  sorcerers_tower: {
    id: 'sorcerers_tower',
    nameEn: "Sorcerer's Tower",
    nameCn: '法师塔',
    isDungeon: false,
    backdropArchetype: 'astral_arena',
    clearColor: [0.04, 0.05, 0.13],
    skyTint: [0.64, 0.72, 1.0],
    floorTint: [0.72, 0.78, 0.98],
    pillarTint: [0.66, 0.74, 0.98],
    runeColor: [0.38, 0.82, 1.0],
    primaryLightColor: [0.48, 0.36, 0.98],
    secondaryLightColor: [0.34, 0.94, 1.0],
    ambientColor: [0.58, 0.88, 1.0],
    propStyle: 'stars',
    defaultMonsters: ['ice_sorcerer', 'flame_sorcerer', 'archmage'],
  },
  bear_with_it: {
    id: 'bear_with_it',
    nameEn: 'Bear With It',
    nameCn: '熊出没',
    isDungeon: false,
    backdropArchetype: 'outdoor',
    clearColor: [0.05, 0.08, 0.10],
    skyTint: [0.74, 0.88, 0.94],
    floorTint: [0.82, 0.88, 0.84],
    pillarTint: [0.76, 0.84, 0.86],
    runeColor: [0.56, 0.88, 0.98],
    primaryLightColor: [0.76, 0.64, 0.44],
    secondaryLightColor: [0.58, 0.92, 1.0],
    ambientColor: [0.84, 0.94, 1.0],
    propStyle: 'vines',
    defaultMonsters: ['black_bear', 'grizzly_bear', 'polar_bear'],
  },
  golem_cave: {
    id: 'golem_cave',
    nameEn: 'Golem Cave',
    nameCn: '魔像洞穴',
    isDungeon: false,
    backdropArchetype: 'cavern',
    clearColor: [0.04, 0.05, 0.08],
    skyTint: [0.96, 0.98, 1.0],
    floorTint: [0.92, 0.96, 1.0],
    pillarTint: [0.64, 0.74, 0.88],
    runeColor: [0.26, 0.88, 0.98],
    primaryLightColor: [0.24, 0.82, 0.96],
    secondaryLightColor: [0.98, 0.72, 0.28],
    ambientColor: [0.46, 0.92, 1.0],
    propStyle: 'crystals',
    defaultMonsters: ['magnetic_golem', 'granite_golem', 'stalactite_golem'],
  },
  twilight_zone: {
    id: 'twilight_zone',
    nameEn: 'Twilight Zone',
    nameCn: '暮光之地',
    isDungeon: false,
    backdropArchetype: 'cavern',
    clearColor: [0.05, 0.03, 0.09],
    skyTint: [0.66, 0.52, 0.86],
    floorTint: [0.68, 0.58, 0.82],
    pillarTint: [0.62, 0.52, 0.78],
    runeColor: [0.78, 0.34, 0.92],
    primaryLightColor: [0.88, 0.22, 0.46],
    secondaryLightColor: [0.62, 0.44, 0.96],
    ambientColor: [0.86, 0.48, 0.92],
    propStyle: 'ruins',
    defaultMonsters: ['vampire', 'werewolf', 'vampire_lord'],
  },
  infernal_abyss: {
    id: 'infernal_abyss',
    nameEn: 'Infernal Abyss',
    nameCn: '炼狱深渊',
    isDungeon: false,
    backdropArchetype: 'volcanic_abyss',
    clearColor: [0.10, 0.03, 0.03],
    skyTint: [1.0, 0.94, 0.90],
    floorTint: [1.0, 0.92, 0.86],
    pillarTint: [0.86, 0.48, 0.42],
    runeColor: [1.0, 0.44, 0.16],
    primaryLightColor: [1.0, 0.32, 0.14],
    secondaryLightColor: [1.0, 0.78, 0.22],
    ambientColor: [1.0, 0.58, 0.24],
    propStyle: 'lava',
    defaultMonsters: ['imp', 'flame_elemental', 'balrog'],
  },
  dragon_planet: {
    id: 'dragon_planet',
    nameEn: 'Dragon Planet',
    nameCn: '巨龙星球',
    isDungeon: false,
    backdropArchetype: 'astral_arena',
    clearColor: [0.03, 0.03, 0.08],
    skyTint: [1.0, 1.0, 1.0],
    floorTint: [1.0, 1.0, 1.0],
    pillarTint: [1.0, 1.0, 1.0],
    runeColor: [0.24, 0.74, 1.0],
    primaryLightColor: [0.56, 0.24, 0.95],
    secondaryLightColor: [0.18, 0.75, 1.0],
    ambientColor: [0.56, 0.84, 1.0],
    propStyle: 'stars',
    defaultMonsters: ['frostfire_dragon', 'elder_dragon', 'ancient_dragon'],
  },
  chimerical_den: {
    id: 'chimerical_den',
    nameEn: 'Chimerical Den',
    nameCn: '奇美拉巢穴',
    isDungeon: true,
    backdropArchetype: 'cavern',
    clearColor: [0.08, 0.06, 0.04],
    skyTint: [0.96, 0.82, 0.56],
    floorTint: [0.94, 0.84, 0.64],
    pillarTint: [0.88, 0.76, 0.54],
    runeColor: [0.98, 0.78, 0.32],
    primaryLightColor: [0.96, 0.62, 0.26],
    secondaryLightColor: [0.46, 0.92, 0.74],
    ambientColor: [1.0, 0.84, 0.44],
    propStyle: 'ruins',
    defaultMonsters: ['jackalope', 'manticore', 'griffin'],
  },
  sinister_circus: {
    id: 'sinister_circus',
    nameEn: 'Sinister Circus',
    nameCn: '邪恶马戏团',
    isDungeon: true,
    backdropArchetype: 'outdoor',
    clearColor: [0.09, 0.03, 0.07],
    skyTint: [0.98, 0.56, 0.78],
    floorTint: [0.92, 0.68, 0.82],
    pillarTint: [0.94, 0.58, 0.72],
    runeColor: [0.98, 0.32, 0.58],
    primaryLightColor: [0.96, 0.26, 0.48],
    secondaryLightColor: [1.0, 0.84, 0.28],
    ambientColor: [1.0, 0.54, 0.76],
    propStyle: 'tents',
    defaultMonsters: ['juggler', 'ringmaster', 'wicked_clown'],
  },
  enchanted_fortress: {
    id: 'enchanted_fortress',
    nameEn: 'Enchanted Fortress',
    nameCn: '附魔堡垒',
    isDungeon: true,
    backdropArchetype: 'astral_arena',
    clearColor: [0.04, 0.05, 0.11],
    skyTint: [0.76, 0.82, 1.0],
    floorTint: [0.84, 0.88, 0.98],
    pillarTint: [0.78, 0.84, 0.98],
    runeColor: [0.48, 0.74, 1.0],
    primaryLightColor: [0.62, 0.46, 0.98],
    secondaryLightColor: [0.44, 0.92, 1.0],
    ambientColor: [0.72, 0.86, 1.0],
    propStyle: 'ruins',
    defaultMonsters: ['enchanted_rook', 'enchanted_knight', 'enchanted_queen'],
  },
  pirate_cove: {
    id: 'pirate_cove',
    nameEn: 'Pirate Cove',
    nameCn: '海盗湾',
    isDungeon: true,
    backdropArchetype: 'outdoor',
    clearColor: [0.03, 0.07, 0.09],
    skyTint: [0.58, 0.84, 0.92],
    floorTint: [0.84, 0.76, 0.62],
    pillarTint: [0.76, 0.66, 0.52],
    runeColor: [0.96, 0.78, 0.34],
    primaryLightColor: [0.22, 0.74, 0.88],
    secondaryLightColor: [0.98, 0.78, 0.32],
    ambientColor: [0.96, 0.84, 0.48],
    propStyle: 'coral',
    defaultMonsters: ['pirate_buccaneer', 'pirate_cannoneer', 'pirate_captain'],
  },
  constellation_temple: {
    id: 'constellation_temple',
    nameEn: 'Constellation Temple',
    nameCn: '星象神殿',
    isDungeon: true,
    backdropArchetype: 'astral_arena',
    clearColor: [0.03, 0.04, 0.11],
    skyTint: [0.82, 0.86, 1.0],
    floorTint: [0.88, 0.90, 1.0],
    pillarTint: [0.86, 0.88, 1.0],
    runeColor: [0.98, 0.86, 0.42],
    primaryLightColor: [0.44, 0.66, 1.0],
    secondaryLightColor: [1.0, 0.86, 0.44],
    ambientColor: [1.0, 0.92, 0.58],
    propStyle: 'stars',
    defaultMonsters: ['star_guardian', 'solar_archon', 'celestial_sovereign'],
  },
  labyrinth_chamber: {
    id: 'labyrinth_chamber',
    nameEn: 'Labyrinth Chamber',
    nameCn: '迷宫石室',
    isDungeon: true,
    backdropArchetype: 'cavern',
    clearColor: [0.03, 0.03, 0.06],
    skyTint: [0.56, 0.52, 0.68],
    floorTint: [0.58, 0.56, 0.68],
    pillarTint: [0.48, 0.46, 0.60],
    runeColor: [0.28, 0.86, 1.0],
    primaryLightColor: [1.0, 0.54, 0.18],
    secondaryLightColor: [0.24, 0.86, 1.0],
    ambientColor: [1.0, 0.72, 0.36],
    propStyle: 'labyrinth_sconces',
    defaultMonsters: ['shadow_archer', 'mimic', 'cyclops'],
  },
});

export function getCombatBiome(zoneId: CombatZoneId | null | undefined): CombatBiomeConfig {
  if (zoneId && zoneId in COMBAT_BIOMES) {
    return COMBAT_BIOMES[zoneId];
  }
  return COMBAT_BIOMES.dragon_planet;
}
