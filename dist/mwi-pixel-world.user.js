// ==UserScript==
// @name         MWI · Pixel World
// @namespace    mwi-pixel-world
// @version      0.9.2
// @description  Milky Way Idle — State-Driven Multi-Scene Router & All 13 MWI Skill + Idle Hi-Bit WebGL2 Scenes
// @match        https://www.milkywayidle.com/*
// @match        https://test.milkywayidle.com/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @run-at       document-idle
// ==/UserScript==

"use strict";
(() => {
  // src/core/selectors.ts
  var MWI_SELECTORS = {
    reactRoot: ["#root", '[class*="GamePage_gamePage"]', '[class*="GamePage_"]'],
    gamePage: [
      '[class*="GamePage_gamePage"]',
      '[class*="GamePage_"]'
    ],
    header: [
      '[class*="Header_header"]',
      '[class*="Header_"]'
    ],
    headerAction: [
      '[class*="Header_action"]',
      '[class*="Header_currentAction"]'
    ],
    headerActionName: [
      '[class*="Header_actionName"]',
      '[class*="Header_action"] [class*="ActionName_"]',
      '[class*="SkillActionDetail_name"]',
      '[class*="CombatPanel_zoneName"]'
    ],
    combatMonsterName: [
      '[class*="CombatUnit_name"]',
      '[class*="CombatPanel_monsterName"]',
      '[class*="Monster_name"]',
      "[data-mwi-monster]"
    ],
    battlePanel: [
      '[class*="BattlePanel_battleArea"]',
      '[class*="BattlePanel_"]',
      '[class*="CombatPanel_combatPanel"]'
    ],
    battlePlayersArea: [
      '[class*="BattlePanel_playersArea"]',
      '[class*="BattlePanel_players"]',
      "[data-mwi-allies]"
    ],
    battleMonstersArea: [
      '[class*="BattlePanel_monstersArea"]',
      '[class*="BattlePanel_monsters"]',
      "[data-mwi-enemies]"
    ],
    combatUnit: [
      '[class*="CombatUnit_combatUnit"]',
      '[class*="CombatUnit_unit"]',
      "[data-mwi-combat-unit]"
    ],
    combatUnitName: [
      '[class*="CombatUnit_name"]',
      '[class*="CharacterName_name"]',
      "[data-mwi-unit-name]"
    ],
    combatUnitHp: [
      '[class*="CombatUnit_hp"]',
      '[class*="HitpointsBar_"]',
      "[data-mwi-unit-hp]"
    ],
    combatUnitMp: [
      '[class*="CombatUnit_mp"]',
      '[class*="ManapointsBar_"]',
      "[data-mwi-unit-mp]"
    ],
    combatUnitCastName: [
      '[class*="ProgressBar_text"]',
      '[class*="CombatUnit_cast"]',
      '[class*="CombatUnit_ability"]',
      '[class*="CombatUnit_action"]',
      "[data-mwi-unit-cast]"
    ],
    combatUnitSplatsContainer: [
      '[class*="CombatUnit_splatsContainer"]'
    ],
    combatUnitSplat: [
      '[class*="CombatUnit_splat"]'
    ],
    characterName: [
      '[class*="Header_characterName"]',
      '[class*="CharacterName_name"]',
      '[class*="CharacterName_"]'
    ],
    progressBar: [
      '[class*="Header_action"] [class*="ProgressBar_"]',
      '[class*="SkillActionDetail_"] [class*="ProgressBar_"]',
      '[class*="ProgressBar_progressBar"]',
      '[class*="ProgressBar_"]'
    ],
    progressFill: [
      '[class*="ProgressBar_innerBar"]',
      '[class*="ProgressBar_fill"]',
      '[class*="ProgressBar_bar"]',
      '[class*="ProgressBar_inner"]'
    ],
    lootEntry: [
      '[class*="LootLog_entry"]',
      '[class*="Loot_item"]',
      "[data-mwi-loot]"
    ],
    xpEntry: [
      '[class*="XpTracker_entry"]',
      "[data-mwi-xp]"
    ],
    combatPlayerHp: [
      '[class*="CombatUnit_player"] [class*="HitpointsBar_"]',
      "[data-mwi-player-hp]"
    ],
    combatMonsterHp: [
      '[class*="CombatUnit_monster"] [class*="HitpointsBar_"]',
      "[data-mwi-boss-hp]"
    ],
    combatDamagePopup: [
      '[class*="CombatUnit_damage"]',
      "[data-mwi-damage]"
    ],
    equippedWeapon: [
      '[class*="EquipmentPanel_mainHand"]',
      "[data-mwi-weapon]"
    ],
    equippedArmor: [
      '[class*="EquipmentPanel_body"]',
      "[data-mwi-armor]"
    ],
    labyrinthPanel: [
      '[class*="LabyrinthPanel_"]',
      "[data-mwi-labyrinth]"
    ]
  };
  function queryFirst(selectors, root = document) {
    for (let selector of selectors)
      try {
        let el = root.querySelector(selector);
        if (el) return el;
      } catch {
      }
    return null;
  }

  // src/scenes/combat-biomes.ts
  var ALL_COMBAT_ZONES = Object.freeze([
    "smelly_planet",
    "swamp_planet",
    "aqua_planet",
    "jungle_planet",
    "gobo_planet",
    "planet_of_the_eyes",
    "sorcerers_tower",
    "bear_with_it",
    "golem_cave",
    "twilight_zone",
    "infernal_abyss",
    "dragon_planet",
    "chimerical_den",
    "sinister_circus",
    "enchanted_fortress",
    "pirate_cove",
    "constellation_temple",
    "labyrinth_chamber"
  ]), COMBAT_BIOMES = Object.freeze({
    smelly_planet: {
      id: "smelly_planet",
      nameEn: "Smelly Planet",
      nameCn: "\u81ED\u5473\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "outdoor",
      clearColor: [0.06, 0.09, 0.05],
      skyTint: [0.68, 0.86, 0.54],
      floorTint: [0.76, 0.84, 0.62],
      pillarTint: [0.66, 0.78, 0.56],
      runeColor: [0.58, 0.92, 0.34],
      primaryLightColor: [0.62, 0.86, 0.28],
      secondaryLightColor: [0.85, 0.95, 0.45],
      ambientColor: [0.68, 0.96, 0.42],
      propStyle: "bog",
      defaultMonsters: ["fly", "skunk", "slimy"]
    },
    swamp_planet: {
      id: "swamp_planet",
      nameEn: "Swamp Planet",
      nameCn: "\u6CBC\u6CFD\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "outdoor",
      clearColor: [0.03, 0.08, 0.06],
      skyTint: [0.46, 0.82, 0.64],
      floorTint: [0.54, 0.78, 0.62],
      pillarTint: [0.48, 0.72, 0.58],
      runeColor: [0.28, 0.92, 0.58],
      primaryLightColor: [0.24, 0.78, 0.46],
      secondaryLightColor: [0.62, 0.98, 0.42],
      ambientColor: [0.42, 0.95, 0.58],
      propStyle: "bog",
      defaultMonsters: ["frog", "venomous_frog", "swamp_giant"]
    },
    aqua_planet: {
      id: "aqua_planet",
      nameEn: "Aqua Planet",
      nameCn: "\u6D77\u6D0B\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "outdoor",
      clearColor: [0.02, 0.07, 0.13],
      skyTint: [0.42, 0.82, 1],
      floorTint: [0.56, 0.86, 0.98],
      pillarTint: [0.48, 0.84, 0.96],
      runeColor: [0.22, 0.88, 1],
      primaryLightColor: [0.18, 0.72, 0.98],
      secondaryLightColor: [0.48, 0.98, 0.92],
      ambientColor: [0.52, 0.94, 1],
      propStyle: "coral",
      defaultMonsters: ["crab", "turuto", "leviathan"]
    },
    jungle_planet: {
      id: "jungle_planet",
      nameEn: "Jungle Planet",
      nameCn: "\u4E1B\u6797\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "outdoor",
      clearColor: [0.03, 0.09, 0.04],
      skyTint: [0.52, 0.92, 0.52],
      floorTint: [0.62, 0.88, 0.56],
      pillarTint: [0.54, 0.76, 0.48],
      runeColor: [0.36, 0.96, 0.46],
      primaryLightColor: [0.34, 0.86, 0.44],
      secondaryLightColor: [0.84, 0.98, 0.42],
      ambientColor: [0.58, 0.98, 0.52],
      propStyle: "vines",
      defaultMonsters: ["jungle_sprite", "treant", "panther"]
    },
    gobo_planet: {
      id: "gobo_planet",
      nameEn: "Gobo Planet",
      nameCn: "\u54E5\u5E03\u6797\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "outdoor",
      clearColor: [0.08, 0.07, 0.04],
      skyTint: [0.88, 0.82, 0.58],
      floorTint: [0.92, 0.84, 0.64],
      pillarTint: [0.84, 0.74, 0.54],
      runeColor: [0.96, 0.74, 0.28],
      primaryLightColor: [0.92, 0.62, 0.22],
      secondaryLightColor: [0.66, 0.92, 0.36],
      ambientColor: [0.98, 0.78, 0.38],
      propStyle: "tents",
      defaultMonsters: ["gobo_stabby", "gobo_slashy", "gobo_chieftain"]
    },
    planet_of_the_eyes: {
      id: "planet_of_the_eyes",
      nameEn: "Planet of the Eyes",
      nameCn: "\u773C\u7403\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "astral_arena",
      clearColor: [0.07, 0.03, 0.11],
      skyTint: [0.82, 0.56, 0.98],
      floorTint: [0.76, 0.62, 0.94],
      pillarTint: [0.72, 0.52, 0.92],
      runeColor: [0.86, 0.38, 0.98],
      primaryLightColor: [0.82, 0.28, 0.88],
      secondaryLightColor: [0.42, 0.92, 1],
      ambientColor: [0.92, 0.54, 1],
      propStyle: "eyes",
      defaultMonsters: ["eye", "veyes", "the_watcher"]
    },
    sorcerers_tower: {
      id: "sorcerers_tower",
      nameEn: "Sorcerer's Tower",
      nameCn: "\u6CD5\u5E08\u5854",
      isDungeon: !1,
      backdropArchetype: "astral_arena",
      clearColor: [0.04, 0.05, 0.13],
      skyTint: [0.64, 0.72, 1],
      floorTint: [0.72, 0.78, 0.98],
      pillarTint: [0.66, 0.74, 0.98],
      runeColor: [0.38, 0.82, 1],
      primaryLightColor: [0.48, 0.36, 0.98],
      secondaryLightColor: [0.34, 0.94, 1],
      ambientColor: [0.58, 0.88, 1],
      propStyle: "stars",
      defaultMonsters: ["ice_sorcerer", "flame_sorcerer", "archmage"]
    },
    bear_with_it: {
      id: "bear_with_it",
      nameEn: "Bear With It",
      nameCn: "\u718A\u51FA\u6CA1",
      isDungeon: !1,
      backdropArchetype: "outdoor",
      clearColor: [0.05, 0.08, 0.1],
      skyTint: [0.74, 0.88, 0.94],
      floorTint: [0.82, 0.88, 0.84],
      pillarTint: [0.76, 0.84, 0.86],
      runeColor: [0.56, 0.88, 0.98],
      primaryLightColor: [0.76, 0.64, 0.44],
      secondaryLightColor: [0.58, 0.92, 1],
      ambientColor: [0.84, 0.94, 1],
      propStyle: "vines",
      defaultMonsters: ["black_bear", "grizzly_bear", "polar_bear"]
    },
    golem_cave: {
      id: "golem_cave",
      nameEn: "Golem Cave",
      nameCn: "\u9B54\u50CF\u6D1E\u7A74",
      isDungeon: !1,
      backdropArchetype: "cavern",
      clearColor: [0.04, 0.05, 0.08],
      skyTint: [0.96, 0.98, 1],
      floorTint: [0.92, 0.96, 1],
      pillarTint: [0.64, 0.74, 0.88],
      runeColor: [0.26, 0.88, 0.98],
      primaryLightColor: [0.24, 0.82, 0.96],
      secondaryLightColor: [0.98, 0.72, 0.28],
      ambientColor: [0.46, 0.92, 1],
      propStyle: "crystals",
      defaultMonsters: ["magnetic_golem", "granite_golem", "stalactite_golem"]
    },
    twilight_zone: {
      id: "twilight_zone",
      nameEn: "Twilight Zone",
      nameCn: "\u66AE\u5149\u4E4B\u5730",
      isDungeon: !1,
      backdropArchetype: "cavern",
      clearColor: [0.05, 0.03, 0.09],
      skyTint: [0.66, 0.52, 0.86],
      floorTint: [0.68, 0.58, 0.82],
      pillarTint: [0.62, 0.52, 0.78],
      runeColor: [0.78, 0.34, 0.92],
      primaryLightColor: [0.88, 0.22, 0.46],
      secondaryLightColor: [0.62, 0.44, 0.96],
      ambientColor: [0.86, 0.48, 0.92],
      propStyle: "ruins",
      defaultMonsters: ["vampire", "werewolf", "vampire_lord"]
    },
    infernal_abyss: {
      id: "infernal_abyss",
      nameEn: "Infernal Abyss",
      nameCn: "\u70BC\u72F1\u6DF1\u6E0A",
      isDungeon: !1,
      backdropArchetype: "volcanic_abyss",
      clearColor: [0.1, 0.03, 0.03],
      skyTint: [1, 0.94, 0.9],
      floorTint: [1, 0.92, 0.86],
      pillarTint: [0.86, 0.48, 0.42],
      runeColor: [1, 0.44, 0.16],
      primaryLightColor: [1, 0.32, 0.14],
      secondaryLightColor: [1, 0.78, 0.22],
      ambientColor: [1, 0.58, 0.24],
      propStyle: "lava",
      defaultMonsters: ["imp", "flame_elemental", "balrog"]
    },
    dragon_planet: {
      id: "dragon_planet",
      nameEn: "Dragon Planet",
      nameCn: "\u5DE8\u9F99\u661F\u7403",
      isDungeon: !1,
      backdropArchetype: "astral_arena",
      clearColor: [0.03, 0.03, 0.08],
      skyTint: [1, 1, 1],
      floorTint: [1, 1, 1],
      pillarTint: [1, 1, 1],
      runeColor: [0.24, 0.74, 1],
      primaryLightColor: [0.56, 0.24, 0.95],
      secondaryLightColor: [0.18, 0.75, 1],
      ambientColor: [0.56, 0.84, 1],
      propStyle: "stars",
      defaultMonsters: ["frostfire_dragon", "elder_dragon", "ancient_dragon"]
    },
    chimerical_den: {
      id: "chimerical_den",
      nameEn: "Chimerical Den",
      nameCn: "\u5947\u7F8E\u62C9\u5DE2\u7A74",
      isDungeon: !0,
      backdropArchetype: "cavern",
      clearColor: [0.08, 0.06, 0.04],
      skyTint: [0.96, 0.82, 0.56],
      floorTint: [0.94, 0.84, 0.64],
      pillarTint: [0.88, 0.76, 0.54],
      runeColor: [0.98, 0.78, 0.32],
      primaryLightColor: [0.96, 0.62, 0.26],
      secondaryLightColor: [0.46, 0.92, 0.74],
      ambientColor: [1, 0.84, 0.44],
      propStyle: "ruins",
      defaultMonsters: ["jackalope", "manticore", "griffin"]
    },
    sinister_circus: {
      id: "sinister_circus",
      nameEn: "Sinister Circus",
      nameCn: "\u90AA\u6076\u9A6C\u620F\u56E2",
      isDungeon: !0,
      backdropArchetype: "outdoor",
      clearColor: [0.09, 0.03, 0.07],
      skyTint: [0.98, 0.56, 0.78],
      floorTint: [0.92, 0.68, 0.82],
      pillarTint: [0.94, 0.58, 0.72],
      runeColor: [0.98, 0.32, 0.58],
      primaryLightColor: [0.96, 0.26, 0.48],
      secondaryLightColor: [1, 0.84, 0.28],
      ambientColor: [1, 0.54, 0.76],
      propStyle: "tents",
      defaultMonsters: ["juggler", "ringmaster", "wicked_clown"]
    },
    enchanted_fortress: {
      id: "enchanted_fortress",
      nameEn: "Enchanted Fortress",
      nameCn: "\u9644\u9B54\u5821\u5792",
      isDungeon: !0,
      backdropArchetype: "astral_arena",
      clearColor: [0.04, 0.05, 0.11],
      skyTint: [0.76, 0.82, 1],
      floorTint: [0.84, 0.88, 0.98],
      pillarTint: [0.78, 0.84, 0.98],
      runeColor: [0.48, 0.74, 1],
      primaryLightColor: [0.62, 0.46, 0.98],
      secondaryLightColor: [0.44, 0.92, 1],
      ambientColor: [0.72, 0.86, 1],
      propStyle: "ruins",
      defaultMonsters: ["enchanted_rook", "enchanted_knight", "enchanted_queen"]
    },
    pirate_cove: {
      id: "pirate_cove",
      nameEn: "Pirate Cove",
      nameCn: "\u6D77\u76D7\u6E7E",
      isDungeon: !0,
      backdropArchetype: "outdoor",
      clearColor: [0.03, 0.07, 0.09],
      skyTint: [0.58, 0.84, 0.92],
      floorTint: [0.84, 0.76, 0.62],
      pillarTint: [0.76, 0.66, 0.52],
      runeColor: [0.96, 0.78, 0.34],
      primaryLightColor: [0.22, 0.74, 0.88],
      secondaryLightColor: [0.98, 0.78, 0.32],
      ambientColor: [0.96, 0.84, 0.48],
      propStyle: "coral",
      defaultMonsters: ["pirate_buccaneer", "pirate_cannoneer", "pirate_captain"]
    },
    constellation_temple: {
      id: "constellation_temple",
      nameEn: "Constellation Temple",
      nameCn: "\u661F\u8C61\u795E\u6BBF",
      isDungeon: !0,
      backdropArchetype: "astral_arena",
      clearColor: [0.03, 0.04, 0.11],
      skyTint: [0.82, 0.86, 1],
      floorTint: [0.88, 0.9, 1],
      pillarTint: [0.86, 0.88, 1],
      runeColor: [0.98, 0.86, 0.42],
      primaryLightColor: [0.44, 0.66, 1],
      secondaryLightColor: [1, 0.86, 0.44],
      ambientColor: [1, 0.92, 0.58],
      propStyle: "stars",
      defaultMonsters: ["star_guardian", "solar_archon", "celestial_sovereign"]
    },
    labyrinth_chamber: {
      id: "labyrinth_chamber",
      nameEn: "Labyrinth Chamber",
      nameCn: "\u8FF7\u5BAB\u77F3\u5BA4",
      isDungeon: !0,
      backdropArchetype: "cavern",
      clearColor: [0.03, 0.03, 0.06],
      skyTint: [0.56, 0.52, 0.68],
      floorTint: [0.58, 0.56, 0.68],
      pillarTint: [0.48, 0.46, 0.6],
      runeColor: [0.28, 0.86, 1],
      primaryLightColor: [1, 0.54, 0.18],
      secondaryLightColor: [0.24, 0.86, 1],
      ambientColor: [1, 0.72, 0.36],
      propStyle: "labyrinth_sconces",
      defaultMonsters: ["shadow_archer", "mimic", "cyclops"]
    }
  });
  function getCombatBiome(zoneId) {
    return zoneId && zoneId in COMBAT_BIOMES ? COMBAT_BIOMES[zoneId] : COMBAT_BIOMES.dragon_planet;
  }

  // src/core/state-mirror.ts
  var INITIAL_LABYRINTH_TELEMETRY = Object.freeze({
    active: !1,
    floor: 1,
    roomType: "portal",
    skillZone: null,
    monsterId: null,
    monsterName: null,
    monsterLevel: null,
    roomProgress: 0,
    remainingSec: null,
    doubleProgressSeq: 0
  }), INITIAL_SKILLING_TELEMETRY = Object.freeze({
    actionHrid: null,
    targetSlug: null,
    tierPalette: "standard",
    currentCount: 0,
    maxCount: 0,
    queueLength: 0,
    durationSec: 0,
    enhancingLevel: null,
    enhancingOutcome: "none",
    alchemyMode: null,
    recentYieldLabel: null
  }), DEFAULT_EQUIPMENT = Object.freeze({
    weaponTier: "holy",
    armorTier: "plate",
    weaponHrid: null,
    armorHrid: null
  }), INITIAL_COMBAT_TELEMETRY = Object.freeze({
    mode: "live",
    combatZoneId: "dragon_planet",
    allies: Object.freeze([]),
    enemies: Object.freeze([]),
    actionEvents: Object.freeze([]),
    events: Object.freeze([]),
    swingSeq: 0,
    bossSwingSeq: 0,
    playerHp: null,
    playerMaxHp: null,
    bossHp: null,
    bossMaxHp: null,
    equipment: DEFAULT_EQUIPMENT,
    aoeTelegraph: null
  }), INITIAL_MIRROR_STATE = Object.freeze({
    zone: "idle",
    actionName: "Idle",
    actionHrid: null,
    progress: 0,
    currentCount: null,
    maxCount: null,
    primaryItemHash: null,
    monsterName: null,
    characterName: "Adventurer",
    recentLoot: Object.freeze([]),
    recentXp: Object.freeze([]),
    completionCount: 0,
    combat: INITIAL_COMBAT_TELEMETRY,
    skilling: INITIAL_SKILLING_TELEMETRY,
    labyrinth: INITIAL_LABYRINTH_TELEMETRY,
    updatedAt: 0,
    source: "idle"
  }), HRID_RULES = [
    { zone: "milking", patterns: [/\/actions\/milking\b/i] },
    { zone: "foraging", patterns: [/\/actions\/foraging\b/i] },
    { zone: "woodcutting", patterns: [/\/actions\/woodcutting\b/i] },
    { zone: "cheesesmithing", patterns: [/\/actions\/cheesesmithing\b/i] },
    { zone: "crafting", patterns: [/\/actions\/crafting\b/i] },
    { zone: "tailoring", patterns: [/\/actions\/tailoring\b/i] },
    { zone: "cooking", patterns: [/\/actions\/cooking\b/i] },
    { zone: "brewing", patterns: [/\/actions\/brewing\b/i] },
    { zone: "alchemy", patterns: [/\/actions\/alchemy\b/i] },
    { zone: "enhancing", patterns: [/\/actions\/enhancing\b/i] },
    { zone: "labyrinth", patterns: [/\/actions\/labyrinth\b/i] },
    { zone: "market", patterns: [/\/actions\/market/i] },
    { zone: "combat", patterns: [/\/actions\/combat\b/i] }
  ], SKILL_VERB_RULES = [
    {
      zone: "enhancing",
      patterns: [/\benhanc(?:ing|e)\b/i, /强化/, /增幅/]
    },
    {
      zone: "alchemy",
      patterns: [
        /\balchemy\b/i,
        /\b(?:coinify|decompose|transmute)\b/i,
        /炼金/,
        /点金/,
        /分解/,
        /转化/
      ]
    },
    {
      zone: "labyrinth",
      patterns: [/\blabyrinth\b/i, /\bshroud\b/i, /\bmaze\b/i, /迷宫/]
    },
    {
      zone: "market",
      patterns: [
        /\bmarketplace\b/i,
        /\bmarket\b/i,
        /\border[_ ]?book\b/i,
        /\bauction\b/i,
        /市场/,
        /交易所/,
        /挂单/,
        /求购/,
        /拍卖/
      ]
    },
    {
      zone: "cheesesmithing",
      patterns: [
        /\bcheesesmithing\b/i,
        /\bsmelt(?:ing)?\b/i,
        /\bsmith(?:ing)?\b/i,
        /奶酪锻造/,
        /锻造/
      ]
    },
    {
      zone: "tailoring",
      patterns: [/\btailoring\b/i, /\bsew(?:ing)?\b/i, /裁缝/, /缝纫/]
    },
    {
      zone: "cooking",
      patterns: [/\bcooking\b/i, /\bcook\b/i, /烹饪/, /料理/]
    },
    {
      zone: "brewing",
      patterns: [/\bbrewing\b/i, /\bbrew\b/i, /冲泡/, /泡茶/, /酿造/]
    },
    {
      zone: "crafting",
      patterns: [/\bcrafting\b/i, /\bcraft\b/i, /制作/, /手工/]
    },
    {
      zone: "combat",
      patterns: [
        /\bcombat\b/i,
        /\bfighting\b/i,
        /\bbattle(?:\s*#\d+)?\b/i,
        /\bdungeon\b/i,
        /\(T[0-5]\)/i,
        /\((?:队伍|Party)\)/i,
        /交战\s*#\d+/,
        /战斗/,
        /副本/,
        /狩猎/
      ]
    },
    {
      zone: "milking",
      patterns: [/\bmilking\b/i, /\bmilk\b/i, /挤奶/, /牧场/]
    },
    {
      zone: "foraging",
      patterns: [/\bforaging\b/i, /\bforage\b/i, /采摘/, /采集/]
    },
    {
      zone: "woodcutting",
      patterns: [/\bwoodcutting\b/i, /\bwoodcut\b/i, /伐木/, /砍树/]
    }
  ], NOUN_FALLBACK_RULES = [
    {
      zone: "milking",
      patterns: [
        /\b(?:verdant|azure|burble|crimson|rainbow|holy|radiant|starlight|cosmic)?[_ ]?cow\b/i,
        /奶牛/
      ]
    },
    {
      zone: "foraging",
      patterns: [
        /\b(?:asteroid|meteorite|star_fruit|olympus|mooberry|marshmallows|gummy_bear|arabica|cotton|flax|bamboo|cocoon|radiant_fiber|burble_tea)\b/i,
        /光辉纤维/,
        /星果/,
        /陨石/,
        /星光花圃/
      ]
    },
    {
      zone: "woodcutting",
      patterns: [
        /\b(?:tree|log|lumber|birch|cedar|purpleheart|ginkgo|redwood|arcane_tree|arcane_log|starlight_tree|radiant_tree|celestial_tree)\b/i,
        /星辰树/,
        /光辉树/,
        /星光树/,
        /奥术树/,
        /远古林地/
      ]
    },
    {
      zone: "combat",
      patterns: [
        /\bboss\b/i,
        /\b(?:slime|monster|arena|hunting)\b/i,
        /魔像洞穴|傀儡洞穴/,
        /臭味星球|沼泽星球|海洋星球|水之星球|丛林星球|哥布林星球|眼球星球/,
        /法师塔|巫师塔|熊出没|熊之谷|暮光之地|暮光区|炼狱深渊/,
        /龙星|龙之星|巨龙星球|星象神殿|星座神殿|星辰神殿/,
        /奇美拉|马戏团|附魔堡垒|海盗湾/
      ]
    }
  ], COMBAT_ZONE_RULES = [
    { id: "golem_cave", pattern: /(?:golem[_ ]?cave|魔像洞穴|傀儡洞穴)/i },
    { id: "smelly_planet", pattern: /(?:smelly[_ ]?planet|臭味星球)/i },
    { id: "swamp_planet", pattern: /(?:swamp[_ ]?planet|沼泽星球)/i },
    { id: "aqua_planet", pattern: /(?:aqua[_ ]?planet|海洋星球|水之星球)/i },
    { id: "jungle_planet", pattern: /(?:jungle[_ ]?planet|丛林星球)/i },
    { id: "gobo_planet", pattern: /(?:gobo[_ ]?planet|哥布林星球)/i },
    { id: "planet_of_the_eyes", pattern: /(?:planet[_ ]?of[_ ]?the[_ ]?eyes|眼球星球)/i },
    { id: "sorcerers_tower", pattern: /(?:sorcerers?['’]?s?[_ ]?tower|法师塔|巫师塔)/i },
    { id: "bear_with_it", pattern: /(?:bear[_ ]?with[_ ]?it|熊出没|熊之谷|忍受熊)/i },
    { id: "twilight_zone", pattern: /(?:twilight[_ ]?zone|暮光之地|暮光区)/i },
    { id: "infernal_abyss", pattern: /(?:infernal[_ ]?abyss|炼狱深渊)/i },
    { id: "dragon_planet", pattern: /(?:dragon[_ ]?planet|巨龙星球|龙之星|龙星)/i },
    { id: "chimerical_den", pattern: /(?:chimerical[_ ]?den|奇美拉巢穴|奇美拉)/i },
    { id: "sinister_circus", pattern: /(?:sinister[_ ]?circus|邪恶马戏团|诡异马戏团|马戏团)/i },
    { id: "enchanted_fortress", pattern: /(?:enchanted[_ ]?fortress|附魔堡垒)/i },
    { id: "pirate_cove", pattern: /(?:pirate[_ ]?cove|海盗湾)/i },
    { id: "constellation_temple", pattern: /(?:constellation[_ ]?temple|星象神殿|星座神殿|星辰神殿)/i }
  ];
  function classifyCombatZone(actionTextOrHrid) {
    if (!actionTextOrHrid) return null;
    let s = actionTextOrHrid.trim();
    if (!s) return null;
    for (let rule of COMBAT_ZONE_RULES)
      if (rule.pattern.test(s))
        return rule.id;
    return null;
  }
  var CN_MONSTER_SLUGS = Object.freeze({
    \u78C1\u529B\u9B54\u50CF: "magnetic_golem",
    \u82B1\u5C97\u5CA9\u9B54\u50CF: "granite_golem",
    \u949F\u4E73\u77F3\u9B54\u50CF: "stalactite_golem",
    \u9ED1\u66DC\u77F3\u9B54\u50CF: "obsidian_golem",
    \u6C34\u6676\u5DE8\u50CF: "crystal_colossus",
    \u7194\u5CA9\u9B54\u50CF: "lava_golem",
    \u94A2\u94C1\u9B54\u50CF: "iron_golem",
    \u51B0\u706B\u5DE8\u9F99: "frostfire_dragon",
    \u8FDC\u53E4\u5DE8\u9F99: "ancient_dragon",
    \u8FDC\u53E4\u661F\u9F99: "ancient_dragon",
    \u957F\u8001\u9F99: "elder_dragon",
    \u7EA2\u9F99: "red_dragon",
    \u84DD\u9F99: "blue_dragon",
    \u7EFF\u9F99: "green_dragon",
    \u9ED1\u9F99: "black_dragon",
    \u5438\u8840\u9B3C: "vampire",
    \u5438\u8840\u9B3C\u9886\u4E3B: "vampire_lord",
    \u72FC\u4EBA: "werewolf",
    \u5976\u725B: "cow",
    \u53F2\u83B1\u59C6: "slimy",
    \u9752\u86D9: "frog",
    \u6BD2\u86D9: "venomous_frog",
    \u8783\u87F9: "crab",
    \u6D77\u5996: "leviathan",
    \u6811\u4EBA: "treant",
    \u8FDC\u53E4\u6811\u4EBA: "ancient_treant",
    \u54E5\u5E03\u6797\u914B\u957F: "gobo_chieftain",
    \u773C\u7403: "eye",
    \u51DD\u89C6\u8005: "the_watcher",
    \u5927\u6CD5\u5E08: "archmage",
    \u9ED1\u718A: "black_bear",
    \u7070\u718A: "grizzly_bear",
    \u5317\u6781\u718A: "polar_bear",
    \u718A\u732B: "panda",
    \u708E\u9B54: "balrog",
    \u72EE\u9E6B: "griffin",
    \u874E\u5C3E\u72EE: "manticore",
    \u90AA\u6076\u5C0F\u4E11: "wicked_clown",
    \u9644\u9B54\u7687\u540E: "enchanted_queen",
    \u6D77\u76D7\u8239\u957F: "pirate_captain",
    \u661F\u8FB0\u4E3B\u5BB0: "celestial_sovereign"
  });
  function normalizeMonsterId(nameOrHrid, fallbackZone = "dragon_planet") {
    if (!nameOrHrid)
      return getCombatBiome(fallbackZone).defaultMonsters[0] ?? "ancient_dragon";
    let trimmed = nameOrHrid.trim();
    if (!trimmed)
      return getCombatBiome(fallbackZone).defaultMonsters[0] ?? "ancient_dragon";
    for (let [cn, slug] of Object.entries(CN_MONSTER_SLUGS))
      if (trimmed.includes(cn)) return slug;
    let cleaned = (trimmed.includes("/") ? trimmed.split("/").filter(Boolean).pop() ?? trimmed : trimmed).replace(/\[.*?\]/g, "").replace(/\(.*?\)/g, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    return cleaned ? cleaned === "ancient_star_dragon" ? "ancient_dragon" : cleaned : getCombatBiome(fallbackZone).defaultMonsters[0] ?? "ancient_dragon";
  }
  function classifyCombatStyle(weaponOrAbility) {
    if (!weaponOrAbility) return "slash";
    let s = weaponOrAbility.toLowerCase();
    return /(?:nature[_ ]?staff|entangle|vine|thorn|heal|缠绕|自然|治疗|荆棘)/.test(s) ? "magic_nature" : /(?:water[_ ]?staff|frost|ice|aqua|水杖|冰杖|水击|冰箭)/.test(s) ? "magic_water" : /(?:fire[_ ]?staff|flame|pyro|fireball|meteor|火杖|火球|烈焰|流星)/.test(s) ? "magic_fire" : /(?:bow|crossbow|arrow|bolt|ranged|shot|弓|弩|箭|远程)/.test(s) ? "ranged" : /(?:mace|hammer|club|bulwark|shield|flail|smash|锤|盾|钝击)/.test(s) ? "smash" : /(?:spear|lance|dagger|rapier|trident|stab|poke|impale|长矛|匕首|刺击|突刺)/.test(s) ? "stab" : "slash";
  }
  function classifyCombatStyleFromStats(combatStats) {
    if (!combatStats || typeof combatStats != "object") return null;
    let stats = combatStats, hrids = Array.isArray(stats.combatStyleHrids) ? stats.combatStyleHrids.filter((v) => typeof v == "string").map((v) => v.toLowerCase()) : [];
    if (hrids.length === 0) return null;
    let dmgType = typeof stats.damageType == "string" ? stats.damageType.toLowerCase() : "", joined = hrids.join(" ");
    return joined.includes("magic") ? dmgType.includes("fire") ? "magic_fire" : dmgType.includes("water") ? "magic_water" : (dmgType.includes("nature"), "magic_nature") : joined.includes("ranged") ? "ranged" : joined.includes("smash") ? "smash" : joined.includes("stab") ? "stab" : joined.includes("slash") ? "slash" : null;
  }
  function extractAbilitySlug(hrid) {
    if (typeof hrid != "string") return null;
    let trimmed = hrid.trim();
    return trimmed && (trimmed.split("/").filter(Boolean).pop() ?? trimmed).trim() || null;
  }
  function isAutoAttackLabel(name) {
    return name ? /^(?:auto[_ ]?attack|自动攻击|普通攻击)$/i.test(name.trim()) : !0;
  }
  var IDLE_PATTERN = /^(?:\s*|idle|none|resting|doing nothing|no active action|空闲|待机|休息|无动作)$/i;
  function classifyActionCategory(actionTextOrHrid) {
    if (!actionTextOrHrid) return "idle";
    let normalized = actionTextOrHrid.trim();
    if (!normalized || IDLE_PATTERN.test(normalized))
      return "idle";
    for (let pass of [HRID_RULES, SKILL_VERB_RULES])
      for (let rule of pass)
        for (let pattern of rule.patterns)
          if (pattern.test(normalized))
            return rule.zone;
    if (classifyCombatZone(normalized) !== null)
      return "combat";
    for (let rule of NOUN_FALLBACK_RULES)
      for (let pattern of rule.patterns)
        if (pattern.test(normalized))
          return rule.zone;
    return "idle";
  }
  function humanizeHridSegment(hrid) {
    if (!hrid) return "";
    let cleaned = hrid.split("::")[0] ?? hrid, parts = cleaned.split("/").filter(Boolean);
    return (parts[parts.length - 1] ?? cleaned).split("_").filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  }
  function clampProgress(value) {
    return Number.isFinite(value) ? value > 1 && value <= 100 ? Math.min(1, Math.max(0, value / 100)) : Math.min(1, Math.max(0, value)) : 0;
  }
  function parseProgressFromElement(el) {
    if (!el) return 0;
    let ariaNow = el.getAttribute("aria-valuenow"), ariaMax = el.getAttribute("aria-valuemax");
    if (ariaNow !== null) {
      let now = Number.parseFloat(ariaNow), max = ariaMax !== null ? Number.parseFloat(ariaMax) : 100;
      if (Number.isFinite(now) && Number.isFinite(max) && max > 0)
        return clampProgress(now / max);
    }
    let dataProgress = el.getAttribute("data-progress");
    if (dataProgress !== null) {
      let parsed = Number.parseFloat(dataProgress);
      if (Number.isFinite(parsed)) return clampProgress(parsed);
    }
    let fill = queryFirst(MWI_SELECTORS.progressFill, el) ?? el;
    if (typeof getComputedStyle == "function")
      try {
        let tf = getComputedStyle(fill)?.transform;
        if (tf && tf !== "none") {
          let m = tf.match(/^matrix\(\s*([0-9.eE+-]+)\s*,\s*([0-9.eE+-]+)/);
          if (m) {
            let scaleX = Number.parseFloat(m[1]), skewY = Number.parseFloat(m[2]);
            if (Number.isFinite(scaleX) && Math.abs(skewY) < 1e-4 && scaleX >= 0 && scaleX < 0.999)
              return clampProgress(scaleX);
          }
        }
      } catch {
      }
    let widthStyle = fill.style?.width, inlineWidthPct = null;
    if (widthStyle && widthStyle.endsWith("%")) {
      let pct = Number.parseFloat(widthStyle);
      if (Number.isFinite(pct)) {
        if (pct > 0 && pct < 99.9) return clampProgress(pct / 100);
        inlineWidthPct = pct;
      }
    }
    if (fill !== el && typeof el.getBoundingClientRect == "function" && typeof fill.getBoundingClientRect == "function") {
      let outerRect = el.getBoundingClientRect(), innerRect = fill.getBoundingClientRect();
      if (outerRect.width > 0 && innerRect.width >= 0)
        return clampProgress(innerRect.width / outerRect.width);
    }
    if (inlineWidthPct !== null)
      return clampProgress(inlineWidthPct / 100);
    let textMatch = (el.textContent ?? "").match(/(\d+(?:\.\d+)?)\s*%/);
    return textMatch ? clampProgress(Number.parseFloat(textMatch[1]) / 100) : 0;
  }
  function classifyWeaponTier(hridOrName) {
    if (!hridOrName) return "holy";
    let s = hridOrName.toLowerCase();
    return /(radiant|solar|astral|sun|eternal|mythic|光辉|耀阳|永恒)/.test(s) ? "radiant" : /(celestial|starlight|cosmic|dragon|arcane|void|天界|星辰|巨龙|奥术)/.test(s) ? "celestial" : /(holy|rainbow|crimson|paladin|gold|神圣|彩虹|猩红)/.test(s) ? "holy" : "novice";
  }
  function classifyArmorTier(hridOrName) {
    if (!hridOrName) return "plate";
    let s = hridOrName.toLowerCase();
    return /(celestial|radiant|astral|cosmic|天界|光辉|星辰)/.test(s) ? "celestial" : /(plate|cheese|holy|crimson|iron|steel|铠甲|板甲|神圣)/.test(s) ? "plate" : /(leather|hide|scale|皮甲|龙鳞)/.test(s) ? "leather" : "cloth";
  }
  function extractTargetSlug(actionHrid) {
    if (!actionHrid) return null;
    let parts = actionHrid.split("::")[0].split("/").filter(Boolean), tail = parts[parts.length - 1]?.trim();
    return tail ? tail.toLowerCase() : null;
  }
  function classifyMaterialTier(actionHrid, targetSlug, actionName) {
    let s = `${actionHrid ?? ""} ${targetSlug ?? ""} ${actionName ?? ""}`.toLowerCase();
    return /(eternal|starlight|celestial|永恒|星光|天界)/.test(s) ? "eternal" : /(holy|radiant|star_|cosmic|astral|mythic|solar|sun|神圣|光辉|星辰)/.test(s) ? "holy" : /(rainbow|prismatic|彩虹|棱镜)/.test(s) ? "rainbow" : /(arcane|void|abyssal|purpleheart|ginkgo|mystic|sorcerer|obsidian|奥术|神秘|虚空|深渊|紫心)/.test(s) ? "arcane" : /(crimson|redwood|infernal|lava|ruby|volcanic|flame|fire|绛红|猩红|红木|熔岩|烈焰)/.test(s) ? "crimson" : /(burble|purple|深紫)/.test(s) ? "burble" : /(azure|frost|ice|aqua|sapphire|crystal|cobalt|birch|cedar|蔚蓝|冰霜|水晶|天蓝|白桦)/.test(s) ? "azure" : /(verdant|emerald|jade|nature|bamboo|moss|forest|翡翠|翠绿|自然|竹)/.test(s) ? "verdant" : "standard";
  }
  function parseEnhancingLevel(primaryItemHash, actionName) {
    if (primaryItemHash) {
      let m = primaryItemHash.match(/::\+?(\d+)\s*$/);
      if (m) return Number.parseInt(m[1], 10);
      if (primaryItemHash.includes("/items/")) return 0;
    }
    if (actionName) {
      let m = actionName.match(/\+(\d+)\b/);
      if (m) return Number.parseInt(m[1], 10);
    }
    return null;
  }
  function classifyAlchemyMode(actionHrid, actionName) {
    let s = `${actionHrid ?? ""} ${actionName ?? ""}`.toLowerCase();
    return /(coinify|点金)/.test(s) ? "coinify" : /(decompose|分解)/.test(s) ? "decompose" : /(transmute|转化)/.test(s) ? "transmute" : null;
  }
  function parseDurationFromProgressElement(el) {
    if (!el) return 0;
    let fill = queryFirst(MWI_SELECTORS.progressFill, el);
    for (let node of fill && fill !== el ? [el, fill] : [el]) {
      let cssVar = node.style?.getPropertyValue?.("--duration")?.trim() ?? "";
      if (cssVar) {
        let parsed = Number.parseFloat(cssVar);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
      let styleMatch = (node.getAttribute?.("style") ?? "").match(/--duration\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
      if (styleMatch) {
        let parsed = Number.parseFloat(styleMatch[1]);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
    }
    let textMatch = (el.textContent ?? "").match(/(\d+(?:\.\d+)?)\s*s\b/i);
    if (textMatch) {
      let parsed = Number.parseFloat(textMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return 0;
  }
  function readActorCastName(rec, extras) {
    return typeof rec.castingAbilityName == "string" && rec.castingAbilityName.trim() || extractAbilitySlug(extras.preparingAbilityHrid) || (typeof rec.abilityHrid == "string" ? humanizeHridSegment(rec.abilityHrid) : null) || (extras.isPreparingAutoAttack ? "Auto Attack" : null);
  }
  function numPos(v, fb) {
    return typeof v == "number" && v > 0 ? v : fb;
  }
  function numNonNeg(v, fb) {
    return typeof v == "number" && Number.isFinite(v) ? Math.max(0, v) : fb;
  }
  function parsePlayerCombatActor(pRec, idx) {
    let d = pRec.combatDetails, name = typeof d?.name == "string" && d.name.trim() || typeof pRec.name == "string" && pRec.name.trim() || `Hero ${idx + 1}`, maxHp = numPos(d?.maxHitpoints ?? pRec.maxHitpoints, 1e3), hp = numNonNeg(d?.currentHitpoints ?? pRec.currentHitpoints, maxHp), maxMp = numPos(d?.maxManapoints ?? pRec.maxManapoints, 300), mp = numNonNeg(d?.currentManapoints ?? pRec.currentManapoints, maxMp), extras = readActorFiberExtras(pRec), castName = readActorCastName(pRec, extras), weaponHint = typeof pRec.weaponHrid == "string" && pRec.weaponHrid || castName || "";
    return {
      id: `ally_${idx}_${name}`,
      name,
      isAlly: !0,
      monsterId: null,
      hp,
      maxHp,
      mp,
      maxMp,
      alive: hp > 0,
      combatStyle: classifyCombatStyleFromStats(d?.combatStats ?? pRec.combatStats) ?? classifyCombatStyle(weaponHint),
      weaponTier: classifyWeaponTier(weaponHint),
      castingAbilityName: castName,
      castProgress: typeof pRec.castProgress == "number" ? clampProgress(pRec.castProgress) : 0,
      castSeq: typeof pRec.castSeq == "number" ? pRec.castSeq : 0,
      ...extras
    };
  }
  function extractBattleAllies(obj) {
    let list = (Array.isArray(obj.labyrinthBattlePlayers) && obj.labyrinthBattlePlayers.length > 0 ? obj.labyrinthBattlePlayers : null) ?? (Array.isArray(obj.players) && obj.players.length > 0 ? obj.players : null);
    if (list) {
      let out = [];
      for (let i = 0; i < Math.min(5, list.length); i++)
        list[i] && typeof list[i] == "object" && out.push(parsePlayerCombatActor(list[i], i));
      return out;
    }
    let single = (obj.combatPlayer && typeof obj.combatPlayer == "object" ? obj.combatPlayer : null) ?? (obj.combatUnit && typeof obj.combatUnit == "object" && obj.combatUnit.isPlayer === !0 ? obj.combatUnit : null);
    return single ? [parsePlayerCombatActor(single, 0)] : [];
  }
  function readActorFiberExtras(rec) {
    let out = {};
    return typeof rec.preparingAbilityHrid == "string" && rec.preparingAbilityHrid.trim() && (out.preparingAbilityHrid = rec.preparingAbilityHrid.trim()), typeof rec.isPreparingAutoAttack == "boolean" && (out.isPreparingAutoAttack = rec.isPreparingAutoAttack), typeof rec.attackAttemptCounter == "number" && (out.attackAttemptCounter = rec.attackAttemptCounter), typeof rec.damageSplatCounter == "number" && (out.damageSplatCounter = rec.damageSplatCounter), typeof rec.criticalDamageSplatCounter == "number" && (out.criticalDamageSplatCounter = rec.criticalDamageSplatCounter), out;
  }
  function extractGameCoreState(candidate) {
    if (!candidate || typeof candidate != "object") return null;
    let root = candidate, stateObj = root.state && typeof root.state == "object" ? root.state : root, snapshot = {}, actions = stateObj.characterActions;
    if (Array.isArray(actions) && actions.length > 0) {
      snapshot.queueLength = actions.length;
      let first = actions[0];
      first && typeof first == "object" && (typeof first.actionHrid == "string" && first.actionHrid.trim() && (snapshot.actionHrid = first.actionHrid.trim()), typeof first.currentCount == "number" && Number.isFinite(first.currentCount) && (snapshot.currentCount = first.currentCount), typeof first.maxCount == "number" && Number.isFinite(first.maxCount) && (snapshot.maxCount = first.maxCount), typeof first.primaryItemHash == "string" && first.primaryItemHash.trim() && (snapshot.primaryItemHash = first.primaryItemHash.trim()), typeof first.updatedAt == "string" && first.updatedAt.trim() && (snapshot.actionUpdatedAt = first.updatedAt.trim()), typeof first.progress == "number" && Number.isFinite(first.progress) && (snapshot.progress = clampProgress(first.progress)));
    }
    typeof stateObj.recentLootCounter == "number" && Number.isFinite(stateObj.recentLootCounter) && (snapshot.recentLootCounter = stateObj.recentLootCounter), Array.isArray(stateObj.recentLootItems) && (snapshot.recentLootItems = stateObj.recentLootItems);
    let monsters = (Array.isArray(stateObj.monsters) ? stateObj.monsters : null) ?? (Array.isArray(stateObj.combatMonsters) ? stateObj.combatMonsters : null);
    if (monsters && monsters.length > 0) {
      let zoneHint = classifyCombatZone(snapshot.actionHrid ?? snapshot.actionName) ?? "dragon_planet", parsedEnemies = [];
      for (let i = 0; i < Math.min(5, monsters.length); i++) {
        let m = monsters[i];
        if (!m || typeof m != "object") continue;
        let mRec = m, details = mRec.combatDetails, rawName = typeof details?.name == "string" && details.name.trim() || typeof mRec.name == "string" && mRec.name.trim() || (typeof mRec.hrid == "string" ? humanizeHridSegment(mRec.hrid) : `Enemy ${i + 1}`), hpRaw = details?.currentHitpoints ?? mRec.currentHitpoints, maxHpRaw = details?.maxHitpoints ?? mRec.maxHitpoints, mpRaw = details?.currentManapoints ?? mRec.currentManapoints, maxMpRaw = details?.maxManapoints ?? mRec.maxManapoints, maxHp = typeof maxHpRaw == "number" && maxHpRaw > 0 ? maxHpRaw : 1e3, hp = typeof hpRaw == "number" && Number.isFinite(hpRaw) ? Math.max(0, hpRaw) : maxHp, maxMp = typeof maxMpRaw == "number" && maxMpRaw > 0 ? maxMpRaw : 200, mp = typeof mpRaw == "number" && Number.isFinite(mpRaw) ? Math.max(0, mpRaw) : maxMp, extras = readActorFiberExtras(mRec), castName = readActorCastName(mRec, extras), mSlug = normalizeMonsterId(
          typeof mRec.hrid == "string" ? mRec.hrid : rawName,
          zoneHint
        );
        parsedEnemies.push({
          id: `enemy_${i}_${mSlug}`,
          name: rawName,
          isAlly: !1,
          monsterId: mSlug,
          hp,
          maxHp,
          mp,
          maxMp,
          alive: hp > 0,
          combatStyle: classifyCombatStyleFromStats(details?.combatStats ?? mRec.combatStats) ?? classifyCombatStyle(castName ?? mSlug),
          weaponTier: "novice",
          castingAbilityName: castName,
          castProgress: typeof mRec.castProgress == "number" ? clampProgress(mRec.castProgress) : 0,
          castSeq: typeof mRec.castSeq == "number" ? mRec.castSeq : 0,
          ...extras
        });
      }
      if (parsedEnemies.length > 0) {
        snapshot.enemies = parsedEnemies;
        let primary = parsedEnemies.find((e) => e.alive) ?? parsedEnemies[0];
        snapshot.monsterName = primary.name, snapshot.bossHp = primary.hp, snapshot.bossMaxHp = primary.maxHp;
      }
    } else if (stateObj.combatUnit && typeof stateObj.combatUnit == "object") {
      let unit = stateObj.combatUnit, target = unit.target ?? unit.monster ?? unit, details = target.combatDetails, rawName = typeof target.monsterName == "string" && target.monsterName.trim() || typeof details?.name == "string" && details.name.trim() || (typeof target.hrid == "string" ? humanizeHridSegment(target.hrid) : "");
      rawName && target.isPlayer !== !0 && (snapshot.monsterName = rawName);
      let bHp = details?.currentHitpoints ?? target.currentHitpoints, bMaxHp = details?.maxHitpoints ?? target.maxHitpoints;
      typeof bHp == "number" && Number.isFinite(bHp) && (snapshot.bossHp = Math.max(0, bHp)), typeof bMaxHp == "number" && Number.isFinite(bMaxHp) && bMaxHp > 0 && (snapshot.bossMaxHp = bMaxHp);
    }
    let parsedAllies = extractBattleAllies(stateObj);
    parsedAllies.length > 0 && (snapshot.allies = parsedAllies, snapshot.playerHp = parsedAllies[0].hp, snapshot.playerMaxHp = parsedAllies[0].maxHp);
    let charItems = Array.isArray(stateObj.characterItems) ? stateObj.characterItems : null;
    if (charItems)
      for (let raw of charItems) {
        if (!raw || typeof raw != "object") continue;
        let item = raw, loc = typeof item.itemLocationHrid == "string" ? item.itemLocationHrid : "", hrid = typeof item.itemHrid == "string" ? item.itemHrid : "";
        hrid && (loc.includes("main_hand") || loc.includes("two_hand") ? snapshot.weaponHrid = hrid : loc.includes("/body") && (snapshot.armorHrid = hrid));
      }
    if (stateObj.character && typeof stateObj.character == "object") {
      let charRec = stateObj.character;
      typeof charRec.name == "string" && charRec.name.trim() && (snapshot.characterName = charRec.name.trim());
    }
    return Object.keys(snapshot).length > 0 ? snapshot : null;
  }
  function scoreBattleProps(p) {
    if (!p || typeof p != "object") return -1;
    let r = p, rawMonsters = Array.isArray(r.monsters) ? r.monsters : Array.isArray(r.labyrinthBattleMonsters) ? r.labyrinthBattleMonsters : null;
    if (!Array.isArray(r.players) || !rawMonsters) return -1;
    let players = r.players, monsters = rawMonsters;
    if (players.length === 0 && monsters.length === 0) return -1;
    let score = players.length + monsters.length;
    for (let list of [players, monsters])
      for (let item of list) {
        if (!item || typeof item != "object") continue;
        let o = item;
        score += (typeof o.attackAttemptCounter == "number" ? o.attackAttemptCounter : 0) + (typeof o.damageSplatCounter == "number" ? o.damageSplatCounter : 0) + (typeof o.criticalDamageSplatCounter == "number" ? o.criticalDamageSplatCounter : 0);
      }
    return score;
  }
  function pickFreshestBattleFiber(fiber) {
    let alt = fiber.alternate, curScore = scoreBattleProps(fiber.memoizedProps), altScore = alt ? scoreBattleProps(alt.memoizedProps) : -1;
    return curScore < 0 && altScore < 0 ? null : alt && altScore > curScore ? { props: alt.memoizedProps, fiber: alt } : curScore >= 0 ? { props: fiber.memoizedProps, fiber } : alt ? { props: alt.memoizedProps, fiber: alt } : null;
  }
  function bfsReactRootFiber(rootEl, cachedFiber, maxNodes, picker) {
    try {
      if (cachedFiber && typeof cachedFiber == "object") {
        let hit = picker(cachedFiber);
        if (hit) return hit;
      }
      if (!rootEl) return null;
      let rec = rootEl, c = rec._reactRootContainer, ir = c?._internalRoot, ck = !c && !ir ? Object.keys(rec).find((k) => k.startsWith("__reactContainer$")) : void 0, startNode = c?.current ?? ir?.current ?? (ck ? rec[ck] : void 0);
      if (!startNode || typeof startNode != "object") return null;
      let queue = [startNode], visited = /* @__PURE__ */ new Set();
      for (let head = 0; head < queue.length && visited.size < maxNodes; head++) {
        let node = queue[head];
        if (!node || visited.has(node)) continue;
        visited.add(node);
        let hit = picker(node);
        if (hit) return hit;
        for (let next of [node.child, node.sibling])
          next && typeof next == "object" && !visited.has(next) && queue.push(next);
      }
      return null;
    } catch {
      return null;
    }
  }
  function findLiveBattleFiberProps(rootEl, cachedFiber, maxNodes = 6e3) {
    return bfsReactRootFiber(rootEl, cachedFiber, maxNodes, pickFreshestBattleFiber);
  }
  function scoreSkillingState(obj) {
    if (!obj || typeof obj != "object") return -1;
    let r = obj;
    if (!Array.isArray(r.characterActions)) return -1;
    let first = r.characterActions[0], score = r.characterActions.length > 0 ? 10 : 1;
    if (first && typeof first == "object" && (typeof first.actionHrid == "string" && first.actionHrid.trim() && (score += 100), typeof first.currentCount == "number" && Number.isFinite(first.currentCount) && (score += first.currentCount), typeof first.updatedAt == "string")) {
      let ts = Date.parse(first.updatedAt);
      Number.isFinite(ts) && (score += ts % 1e9 * 1e-6);
    }
    return typeof r.recentLootCounter == "number" && Number.isFinite(r.recentLootCounter) && (score += r.recentLootCounter * 0.5), score;
  }
  function pickFreshestSkillingFiber(fiber) {
    let best = null, inspect = (f) => {
      if (!(!f || typeof f != "object"))
        for (let cand of [f.stateNode?.state, f.memoizedProps]) {
          let s = scoreSkillingState(cand);
          s >= 0 && (!best || s > best.score) && (best = { state: cand, fiber: f, score: s });
        }
    };
    return inspect(fiber), inspect(fiber.alternate), best ? { state: best.state, fiber: best.fiber } : null;
  }
  function findLiveSkillingFiberState(rootEl, cachedFiber, maxNodes = 300) {
    return bfsReactRootFiber(rootEl, cachedFiber, maxNodes, pickFreshestSkillingFiber);
  }
  var LABYRINTH_MONSTER_STYLES = Object.freeze({
    shadow_archer: "ranged",
    pyre_hunter: "ranged",
    frost_sniper: "ranged",
    siren: "magic_water",
    salamander: "magic_fire",
    dryad: "magic_nature",
    mimic: "stab",
    giant_mantis: "slash",
    cyclops: "smash",
    giant_scorpion: "smash"
  }), LABYRINTH_MONSTER_NAMES = Object.freeze({
    shadow_archer: "\u6697\u5F71\u5F13\u624B",
    pyre_hunter: "\u706B\u7130\u730E\u624B",
    frost_sniper: "\u971C\u51BB\u72D9\u51FB\u624B",
    siren: "\u6D77\u5996",
    salamander: "\u706B\u8725\u8734",
    dryad: "\u6811\u7CBE",
    giant_scorpion: "\u5DE8\u874E",
    giant_mantis: "\u5DE8\u87B3\u8782",
    cyclops: "\u72EC\u773C\u5DE8\u4EBA",
    mimic: "\u5B9D\u7BB1\u602A"
  }), LABYRINTH_SKILLING_ZONES = Object.freeze([
    "milking",
    "foraging",
    "woodcutting",
    "cheesesmithing",
    "crafting",
    "tailoring",
    "cooking",
    "brewing",
    "alchemy",
    "enhancing"
  ]);
  function classifyLabyrinthSkillZone(input) {
    if (!input) return null;
    let lower = input.toLowerCase().trim(), hridMatch = lower.match(/\/(?:skills|actions)\/([a-z_]+)/);
    if (hridMatch) {
      let slug = hridMatch[1];
      if (LABYRINTH_SKILLING_ZONES.includes(slug)) return slug;
    }
    let direct = lower;
    if (LABYRINTH_SKILLING_ZONES.includes(direct)) return direct;
    let classified = classifyActionCategory(input);
    return LABYRINTH_SKILLING_ZONES.includes(classified) ? classified : null;
  }
  function normalizeLabyrinthRoomType(raw) {
    let s = typeof raw == "string" ? raw.toLowerCase() : "";
    return s.includes("combat") || s.includes("battle") || s.includes("fight") || s.includes("\u6218\u6597") ? "combat" : s.includes("skill") || s.includes("gather") || s.includes("craft") || s.includes("\u751F\u6D3B") || s.includes("\u6280\u80FD") ? "skilling" : s.includes("treasure") || s.includes("chest") || s.includes("loot") || s.includes("\u5B9D\u85CF") || s.includes("\u5B9D\u7BB1") ? "treasure" : s.includes("descend") || s.includes("stair") || s.includes("exit") || s.includes("\u4F20\u9001") || s.includes("\u4E0B\u5C42") ? "descend" : "portal";
  }
  function normalizeLabyrinthMonsterSlug(hridOrName) {
    if (!hridOrName) return null;
    let trimmed = hridOrName.trim();
    if (!trimmed) return null;
    let slug = trimmed.replace(/^\/monsters\//i, "").replace(/^.*\//, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (slug && slug in LABYRINTH_MONSTER_STYLES) return slug;
    for (let [k, cn] of Object.entries(LABYRINTH_MONSTER_NAMES))
      if (trimmed.includes(cn) || trimmed.toLowerCase().includes(k.replace(/_/g, " ")))
        return k;
    return slug || null;
  }
  function getLabyrinthMonsterCombatStyle(monsterId) {
    return monsterId && monsterId in LABYRINTH_MONSTER_STYLES ? LABYRINTH_MONSTER_STYLES[monsterId] : "smash";
  }
  function findActiveLabyrinthRoom(cl) {
    let directCandidates = [cl.currentRoom, cl.activeRoom, cl.room];
    for (let cand of directCandidates)
      if (cand && typeof cand == "object" && !Array.isArray(cand)) {
        let rec = cand;
        if (rec.roomType || rec.monsterHrid || rec.skillHrid) return rec;
      }
    let rd = cl.roomData;
    if (rd && typeof rd == "object" && !Array.isArray(rd)) {
      let rec = rd;
      if (rec.roomType || rec.monsterHrid || rec.skillHrid) return rec;
      let vals = Object.values(rec).filter((v) => !!(v && typeof v == "object")), activeVal = vals.find((v) => v.isCurrent || v.active || v.inProgress || v.isActive);
      if (activeVal) return activeVal;
      let typedVal = vals.find((v) => typeof v.roomType == "string");
      if (typedVal) return typedVal;
    }
    if (Array.isArray(rd)) {
      let flat = [];
      for (let item of rd)
        if (Array.isArray(item))
          for (let sub of item)
            sub && typeof sub == "object" && flat.push(sub);
        else item && typeof item == "object" && flat.push(item);
      let pos = cl.currentPos ?? cl.currentPosition ?? cl.playerPos;
      if (pos && typeof pos.x == "number" && typeof pos.y == "number") {
        let row = rd[pos.y];
        if (Array.isArray(row) && row[pos.x] && typeof row[pos.x] == "object")
          return row[pos.x];
      }
      let activeRoom = flat.find((r) => r.isCurrent || r.active || r.inProgress || r.isActive);
      if (activeRoom) return activeRoom;
      let combatOrSkill = flat.find(
        (r) => typeof r.roomType == "string" && !String(r.roomType).includes("empty") && !r.cleared
      );
      if (combatOrSkill) return combatOrSkill;
      if (flat.length > 0) return flat[0];
    }
    return null;
  }
  function parseLabyrinthBattleMonsters(rawMonsters, fallbackMonsterId, fallbackLevel) {
    if (!Array.isArray(rawMonsters)) return [];
    let out = [];
    return rawMonsters.forEach((raw, idx) => {
      if (!raw || typeof raw != "object") return;
      let rec = raw, hrid = typeof rec.hrid == "string" && rec.hrid || typeof rec.monsterHrid == "string" && rec.monsterHrid || null, monsterId = normalizeLabyrinthMonsterSlug(hrid) ?? fallbackMonsterId, displayName = (typeof rec.name == "string" && rec.name.trim() ? rec.name.trim() : null) ?? (monsterId && LABYRINTH_MONSTER_NAMES[monsterId]) ?? (monsterId ? humanizeHridSegment(monsterId) : `Labyrinth Foe ${idx + 1}`), details = rec.combatDetails ?? {}, maxHp = numPos(
        details.maxHitpoints ?? rec.maxHitpoints ?? rec.maxHp,
        Math.max(1200, (fallbackLevel ?? 100) * 18)
      ), hp = numNonNeg(details.currentHitpoints ?? rec.currentHitpoints ?? rec.hp, maxHp), maxMp = numPos(details.maxManapoints ?? rec.maxManapoints, 300), mp = numNonNeg(details.currentManapoints ?? rec.currentManapoints, maxMp), extras = readActorFiberExtras(rec), castName = readActorCastName(rec, extras), combatStyle = monsterId && monsterId in LABYRINTH_MONSTER_STYLES ? LABYRINTH_MONSTER_STYLES[monsterId] : classifyCombatStyleFromStats(details.combatStats ?? rec.combatStats) ?? classifyCombatStyle(castName ?? monsterId ?? "");
      out.push({
        id: `labyrinth_enemy_${idx}_${monsterId ?? "foe"}`,
        name: displayName,
        isAlly: !1,
        monsterId,
        hp: Math.max(0, Math.round(hp)),
        maxHp: Math.max(1, Math.round(maxHp)),
        mp: Math.max(0, Math.round(mp)),
        maxMp: Math.max(1, Math.round(maxMp)),
        alive: hp > 0,
        combatStyle,
        weaponTier: "novice",
        castingAbilityName: castName,
        castProgress: typeof rec.castProgress == "number" ? clampProgress(rec.castProgress) : 0,
        castSeq: typeof rec.castSeq == "number" ? rec.castSeq : 0,
        ...extras
      });
    }), out;
  }
  function extractLabyrinthState(candidate) {
    if (!candidate || typeof candidate != "object") return null;
    let root = candidate, obj = root.state && typeof root.state == "object" ? root.state : root, cl = obj.characterLabyrinth, lrp = obj.labyrinthRoomProgress, lbm = obj.labyrinthBattleMonsters, hasCl = !!(cl && typeof cl == "object"), hasLbm = Array.isArray(lbm) && lbm.length > 0, hasLrp = typeof lrp == "number" && Number.isFinite(lrp) || !!(lrp && typeof lrp == "object");
    if (!hasCl && !hasLbm && !hasLrp) return null;
    let floorRaw = cl?.currentFloor ?? cl?.floor, floor = typeof floorRaw == "number" && Number.isFinite(floorRaw) && floorRaw >= 1 ? Math.round(floorRaw) : 1, activeRoom = hasCl ? findActiveLabyrinthRoom(cl) : null, rawRoomType = activeRoom?.roomType ?? cl?.roomType ?? (hasLbm ? "/labyrinth_room_types/combat" : void 0), roomType = normalizeLabyrinthRoomType(rawRoomType);
    roomType === "portal" && hasLbm && (roomType = "combat");
    let rawSkillHrid = typeof activeRoom?.skillHrid == "string" && activeRoom.skillHrid || typeof cl?.skillHrid == "string" && cl.skillHrid || null, skillZone = classifyLabyrinthSkillZone(rawSkillHrid);
    roomType === "portal" && skillZone && (roomType = "skilling");
    let firstMonsterRec = hasLbm && lbm[0] && typeof lbm[0] == "object" ? lbm[0] : null, rawMonsterHrid = typeof activeRoom?.monsterHrid == "string" && activeRoom.monsterHrid || typeof firstMonsterRec?.hrid == "string" && firstMonsterRec.hrid || typeof firstMonsterRec?.monsterHrid == "string" && firstMonsterRec.monsterHrid || null, monsterId = normalizeLabyrinthMonsterSlug(rawMonsterHrid), rawLevel = activeRoom?.targetLevel ?? activeRoom?.monsterLevel ?? firstMonsterRec?.level ?? firstMonsterRec?.targetLevel, monsterLevel = typeof rawLevel == "number" && Number.isFinite(rawLevel) && rawLevel > 0 ? Math.round(rawLevel) : null, battleMonsters = parseLabyrinthBattleMonsters(lbm, monsterId, monsterLevel), battleAllies = extractBattleAllies(obj), monsterName = battleMonsters[0]?.name ?? (typeof firstMonsterRec?.name == "string" && firstMonsterRec.name.trim() ? firstMonsterRec.name.trim() : null) ?? (monsterId && LABYRINTH_MONSTER_NAMES[monsterId]) ?? (monsterId ? humanizeHridSegment(monsterId) : null), roomProgress = 0, remainingSec = null, doubleProgressCount = null, isDoubleProgress = !1;
    if (typeof lrp == "number" && Number.isFinite(lrp))
      roomProgress = clampProgress(lrp > 1 ? lrp / 100 : lrp);
    else if (lrp && typeof lrp == "object") {
      let pr = lrp;
      typeof pr.progress == "number" && Number.isFinite(pr.progress) ? roomProgress = clampProgress(pr.progress > 1 ? pr.progress / 100 : pr.progress) : typeof pr.currentProgress == "number" && typeof pr.maxProgress == "number" && pr.maxProgress > 0 ? roomProgress = clampProgress(pr.currentProgress / pr.maxProgress) : typeof pr.current == "number" && typeof pr.target == "number" && pr.target > 0 && (roomProgress = clampProgress(pr.current / pr.target));
      let rem = pr.remainingSec ?? pr.remainingSeconds ?? pr.remainingTime ?? pr.timeRemaining;
      if (typeof rem == "number" && Number.isFinite(rem) && rem >= 0)
        remainingSec = rem > 1e3 ? Math.round(rem / 1e3) : Math.round(rem);
      else if (typeof pr.endTime == "string" || typeof pr.expiresAt == "string") {
        let endMs = Date.parse(String(pr.endTime ?? pr.expiresAt));
        Number.isFinite(endMs) && (remainingSec = Math.max(0, Math.round((endMs - Date.now()) / 1e3)));
      }
      typeof pr.doubleProgressCount == "number" && Number.isFinite(pr.doubleProgressCount) && (doubleProgressCount = pr.doubleProgressCount), (pr.isDoubleProgress === !0 || pr.doubleProgress === !0) && (isDoubleProgress = !0);
    }
    let active = !!(hasLbm || hasLrp || hasCl && (cl.isActive === !0 || cl.inLabyrinth === !0) || activeRoom && (activeRoom.inProgress === !0 || activeRoom.isActive === !0));
    return {
      telemetry: Object.freeze({
        active,
        floor,
        roomType,
        skillZone,
        monsterId,
        monsterName,
        monsterLevel,
        roomProgress,
        remainingSec,
        doubleProgressSeq: 0
      }),
      battleAllies,
      battleMonsters,
      doubleProgressCount,
      isDoubleProgress,
      hasLiveBattleMonsters: hasLbm,
      hasLiveRoomProgress: hasLrp
    };
  }
  function scoreLabyrinthCandidate(obj) {
    if (!obj || typeof obj != "object") return -1;
    let r = obj, score = -1;
    if (r.characterLabyrinth && typeof r.characterLabyrinth == "object") {
      score = Math.max(score, 20);
      let cl = r.characterLabyrinth;
      typeof cl.currentFloor == "number" && (score += 20), (cl.roomData || cl.currentRoom) && (score += 30);
    }
    return r.labyrinthRoomProgress !== void 0 && r.labyrinthRoomProgress !== null && (score = Math.max(score, 10) + 25), Array.isArray(r.labyrinthBattleMonsters) && r.labyrinthBattleMonsters.length > 0 && (score = Math.max(score, 10) + 40), score;
  }
  function pickFreshestLabyrinthFiber(fiber) {
    let best = null, inspect = (f) => {
      if (!(!f || typeof f != "object"))
        for (let cand of [f.memoizedProps, f.stateNode?.state]) {
          let s = scoreLabyrinthCandidate(cand);
          if (s >= 0 && (!best || s > best.score)) {
            let extracted = extractLabyrinthState(cand);
            extracted && (best = { data: extracted, fiber: f, score: s });
          }
        }
    };
    return inspect(fiber), inspect(fiber.alternate), best ? {
      data: best.data,
      fiber: best.fiber
    } : null;
  }
  function findLiveLabyrinthFiberState(rootEl, cachedFiber, maxNodes = 6e3) {
    return bfsReactRootFiber(rootEl, cachedFiber, maxNodes, pickFreshestLabyrinthFiber);
  }
  function readDomLabyrinthFallback(root) {
    let panel = queryFirst(MWI_SELECTORS.labyrinthPanel, root);
    if (!panel || typeof panel.offsetParent < "u" && panel.offsetParent === null) return null;
    let text = (panel.textContent ?? "").trim(), floorMatch = text.match(/(?:Floor|F|第)\s*(\d+)/i), floor = floorMatch ? Math.max(1, Number.parseInt(floorMatch[1], 10)) : 1, remMatch = text.match(/(\d+)\s*s\b/i), remainingSec = remMatch ? Number.parseInt(remMatch[1], 10) : null, pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/), roomProgress = pctMatch ? clampProgress(Number.parseFloat(pctMatch[1]) / 100) : 0, skillZone = classifyLabyrinthSkillZone(text), monsterId = normalizeLabyrinthMonsterSlug(text), roomType = monsterId ? "combat" : skillZone ? "skilling" : normalizeLabyrinthRoomType(text);
    return Object.freeze({
      active: !0,
      floor,
      roomType,
      skillZone,
      monsterId,
      monsterName: monsterId ? LABYRINTH_MONSTER_NAMES[monsterId] ?? humanizeHridSegment(monsterId) : null,
      monsterLevel: null,
      roomProgress,
      remainingSec,
      doubleProgressSeq: 0
    });
  }
  function readFiberSnapshot(el, maxSteps = 45) {
    if (!el) return null;
    try {
      let record = el, fiberKey = Object.keys(record).find(
        (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactContainer$") || k.startsWith("__reactProps$")
      );
      if (!fiberKey) return null;
      let startNode = record[fiberKey];
      if (!startNode || typeof startNode != "object") return null;
      let directProps = startNode.memoizedProps ?? startNode, merged = {};
      typeof directProps.actionHrid == "string" && (merged.actionHrid = directProps.actionHrid), typeof directProps.actionName == "string" && (merged.actionName = directProps.actionName), typeof directProps.progress == "number" && (merged.progress = clampProgress(directProps.progress)), typeof directProps.currentCount == "number" && (merged.currentCount = directProps.currentCount), typeof directProps.maxCount == "number" && (merged.maxCount = directProps.maxCount), typeof directProps.primaryItemHash == "string" && (merged.primaryItemHash = directProps.primaryItemHash), typeof directProps.monsterName == "string" && (merged.monsterName = directProps.monsterName);
      let inspectNode = (node) => {
        let stateNode = node.stateNode;
        if (stateNode && typeof stateNode == "object") {
          let fromGameCore = extractGameCoreState(stateNode.gameCore) ?? extractGameCoreState(stateNode.state);
          if (fromGameCore) return fromGameCore;
        }
        let mProps = node.memoizedProps;
        if (mProps && typeof mProps == "object") {
          let fromProps = extractGameCoreState(mProps.gameCore) ?? extractGameCoreState(mProps);
          if (fromProps) return fromProps;
        }
        return null;
      }, cursor = startNode;
      for (let i = 0; i < maxSteps && cursor; i++) {
        let found = inspectNode(cursor);
        if (found)
          return { ...merged, ...found };
        cursor = cursor.return;
      }
      cursor = startNode;
      for (let i = 0; i < Math.min(20, maxSteps) && cursor; i++) {
        let found = inspectNode(cursor);
        if (found)
          return { ...merged, ...found };
        cursor = cursor.child;
      }
      return Object.keys(merged).length > 0 ? merged : null;
    } catch {
      return null;
    }
  }
  function detectActionCompletion(prev, next) {
    return next.zone === "idle" || prev.zone !== next.zone || !(prev.actionHrid && next.actionHrid ? prev.actionHrid === next.actionHrid : prev.actionName === next.actionName) ? !1 : typeof next.currentCount == "number" && typeof prev.currentCount == "number" ? next.currentCount > prev.currentCount ? !0 : prev.progress > 0.85 && next.progress < 0.15 : prev.progress > 0.65 && next.progress < 0.35 || prev.progress < 0.99 && next.progress >= 0.99;
  }
  function readLootDeltas(root) {
    let results = [];
    for (let selector of MWI_SELECTORS.lootEntry)
      try {
        let nodes = root.querySelectorAll(selector);
        for (let node of nodes) {
          let item = node.getAttribute("data-mwi-loot") ?? (node.textContent ?? "").trim(), amountAttr = node.getAttribute("data-amount"), amount = amountAttr ? Number.parseInt(amountAttr, 10) : 1;
          if (item && results.push({
            item,
            amount: Number.isFinite(amount) ? amount : 1,
            timestamp: Date.now()
          }), results.length >= 6) return results;
        }
      } catch {
      }
    return results;
  }
  function readXpDeltas(root) {
    let results = [];
    for (let selector of MWI_SELECTORS.xpEntry)
      try {
        let nodes = root.querySelectorAll(selector);
        for (let node of nodes) {
          let skill = node.getAttribute("data-mwi-xp") ?? (node.textContent ?? "").trim(), amountAttr = node.getAttribute("data-amount"), amount = amountAttr ? Number.parseFloat(amountAttr) : 0;
          if (skill && results.push({
            skill,
            amount: Number.isFinite(amount) ? amount : 0,
            timestamp: Date.now()
          }), results.length >= 6) return results;
        }
      } catch {
      }
    return results;
  }
  function parseHpPair(el) {
    if (!el) return { current: null, max: null };
    let nowAttr = el.getAttribute("aria-valuenow") ?? el.getAttribute("data-hp"), maxAttr = el.getAttribute("aria-valuemax") ?? el.getAttribute("data-max-hp");
    if (nowAttr !== null) {
      let cur = Number.parseFloat(nowAttr), max = maxAttr !== null ? Number.parseFloat(maxAttr) : null;
      if (Number.isFinite(cur))
        return {
          current: Math.max(0, cur),
          max: max !== null && Number.isFinite(max) && max > 0 ? max : null
        };
    }
    let textMatch = (el.textContent ?? "").match(/(\d+(?:,\d+)*)\s*\/\s*(\d+(?:,\d+)*)/);
    if (textMatch) {
      let cur = Number.parseInt(textMatch[1].replace(/,/g, ""), 10), max = Number.parseInt(textMatch[2].replace(/,/g, ""), 10);
      if (Number.isFinite(cur) && Number.isFinite(max) && max > 0)
        return { current: Math.max(0, cur), max };
    }
    return { current: null, max: null };
  }
  function readUnitDomSplats(unitEl) {
    let container = queryFirst(MWI_SELECTORS.combatUnitSplatsContainer, unitEl) ?? unitEl, results = [];
    for (let sel of MWI_SELECTORS.combatUnitSplat)
      try {
        for (let node of container.querySelectorAll(sel)) {
          let cls = typeof node.className == "string" ? node.className : node.getAttribute("class") ?? "", kind = cls.includes("CombatUnit_damage") ? "damage" : cls.includes("CombatUnit_heal") ? "heal" : cls.includes("CombatUnit_miss") ? "miss" : null;
          if (!kind) continue;
          let digits = (node.textContent ?? "").replace(/[^0-9]/g, ""), amount = digits ? Number.parseInt(digits, 10) : 0;
          Number.isFinite(amount) && results.push({ kind, amount });
        }
        if (results.length > 0) break;
      } catch {
      }
    return results;
  }
  function readDomCombatActors(areaSelectors, isAlly, combatZoneId, defaultWeaponTier, root, stickyStyles, splatsOut) {
    let area = queryFirst(areaSelectors, root);
    if (!area) return [];
    let units = [];
    for (let sel of MWI_SELECTORS.combatUnit)
      try {
        let found = area.querySelectorAll(sel);
        if (found.length > 0) {
          for (let i = 0; i < Math.min(5, found.length); i++)
            units.push(found[i]);
          break;
        }
      } catch {
      }
    let actors = [];
    for (let i = 0; i < units.length; i++) {
      let el = units[i], nameEl = queryFirst(MWI_SELECTORS.combatUnitName, el), name = el.getAttribute("data-mwi-unit-name") ?? (nameEl?.textContent ?? "").trim() ?? (isAlly ? `Hero ${i + 1}` : `Monster ${i + 1}`), hpEl = queryFirst(MWI_SELECTORS.combatUnitHp, el), mpEl = queryFirst(MWI_SELECTORS.combatUnitMp, el), castEl = queryFirst(MWI_SELECTORS.combatUnitCastName, el), progEl = queryFirst(MWI_SELECTORS.progressBar, el), hpPair = parseHpPair(hpEl), mpPair = parseHpPair(mpEl), maxHp = hpPair.max ?? 1e3, hp = hpPair.current ?? maxHp, maxMp = mpPair.max ?? 300, mp = mpPair.current ?? maxMp, castName = el.getAttribute("data-mwi-unit-cast") ?? ((castEl?.textContent ?? "").trim() || null), monsterId = isAlly ? null : normalizeMonsterId(el.getAttribute("data-mwi-monster-id") ?? name, combatZoneId), actorId = `${isAlly ? "ally" : "enemy"}_${i}_${monsterId ?? name}`, explicitStyle = el.getAttribute("data-mwi-style"), combatStyle;
      if (explicitStyle)
        combatStyle = classifyCombatStyle(explicitStyle), stickyStyles?.set(actorId, combatStyle);
      else if (castName && !isAutoAttackLabel(castName)) {
        let inferred = classifyCombatStyle(castName);
        inferred !== "slash" && stickyStyles?.set(actorId, inferred), combatStyle = inferred !== "slash" ? inferred : stickyStyles?.get(actorId) ?? "slash";
      } else
        combatStyle = stickyStyles?.get(actorId) ?? classifyCombatStyle(name);
      let splats = readUnitDomSplats(el);
      splatsOut && splats.length > 0 && splatsOut.set(actorId, splats), actors.push({
        id: actorId,
        name: name || (isAlly ? `Hero ${i + 1}` : `Monster ${i + 1}`),
        isAlly,
        monsterId,
        hp,
        maxHp,
        mp,
        maxMp,
        alive: hp > 0,
        combatStyle,
        weaponTier: isAlly ? defaultWeaponTier : "novice",
        castingAbilityName: castName,
        castProgress: parseProgressFromElement(progEl),
        castSeq: Number.parseInt(el.getAttribute("data-mwi-cast-seq") ?? "0", 10) || 0
      });
    }
    return actors;
  }
  function buildFallbackActors(combatZoneId, characterName, monsterName, playerHp, playerMaxHp, bossHp, bossMaxHp, equipment) {
    let biome = getCombatBiome(combatZoneId), pMax = playerMaxHp && playerMaxHp > 0 ? playerMaxHp : 1200, pCur = playerHp !== null ? Math.max(0, playerHp) : pMax, bMax = bossMaxHp && bossMaxHp > 0 ? bossMaxHp : 5e3, bCur = bossHp !== null ? Math.max(0, bossHp) : bMax, mSlug = monsterName ? normalizeMonsterId(monsterName, combatZoneId) : biome.defaultMonsters[0] ?? "ancient_dragon", mLabel = monsterName || humanizeHridSegment(mSlug);
    return {
      allies: [
        {
          id: `ally_0_${characterName}`,
          name: characterName || "Adventurer",
          isAlly: !0,
          monsterId: null,
          hp: pCur,
          maxHp: pMax,
          mp: 360,
          maxMp: 400,
          alive: pCur > 0,
          combatStyle: classifyCombatStyle(equipment.weaponHrid),
          weaponTier: equipment.weaponTier,
          castingAbilityName: "Auto Attack",
          castProgress: 0,
          castSeq: 0
        }
      ],
      enemies: [
        {
          id: `enemy_0_${mSlug}`,
          name: mLabel,
          isAlly: !1,
          monsterId: mSlug,
          hp: bCur,
          maxHp: bMax,
          mp: 200,
          maxMp: 200,
          alive: bCur > 0,
          combatStyle: "slash",
          weaponTier: "novice",
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0
        }
      ]
    };
  }
  var MwiStateMirror = class {
    pollIntervalMs;
    root;
    listeners = /* @__PURE__ */ new Set();
    state = INITIAL_MIRROR_STATE;
    overrideState = null;
    timerId = null;
    running = !1;
    nextCombatEventId = 1;
    pendingCombatEvents = [];
    swingSeq = 0;
    bossSwingSeq = 0;
    combatMode = "live";
    cachedBattleFiber = null;
    cachedSkillingFiber = null;
    cachedLabyrinthFiber = null;
    prevLabyrinthRoomKey = null;
    prevLabyrinthProgress = 0;
    prevLabyrinthStepDelta = 0;
    prevDoubleProgressCount = null;
    labyrinthDoubleProgressSeq = 0;
    lastLabyrinthDoubleCount = null;
    lastLabyrinthIsDouble = !1;
    prevRecentLootCounter = null;
    lastRecentLootCounter = null;
    prevEnhancingLevel = null;
    prevEnhancingItemBase = null;
    localCycleActionKey = null;
    localCycleStartMs = 0;
    localCycleLastCount = null;
    stickyActorStyles = /* @__PURE__ */ new Map();
    prevDomSplatSigs = /* @__PURE__ */ new Map();
    pendingDomSplats = /* @__PURE__ */ new Map();
    handleVisibilityChange = () => {
      this.running && (typeof document < "u" && document.hidden ? this.clearTimer() : (this.pollOnce(), this.scheduleTimer()));
    };
    constructor(options) {
      this.pollIntervalMs = Math.max(250, options?.pollIntervalMs ?? 500), this.root = options?.root ?? document;
    }
    getState() {
      return this.state;
    }
    subscribe(listener) {
      return this.listeners.add(listener), listener(this.state), () => {
        this.listeners.delete(listener);
      };
    }
    start() {
      this.running || (this.running = !0, typeof document < "u" && document.addEventListener("visibilitychange", this.handleVisibilityChange), this.pollOnce(), (typeof document > "u" || !document.hidden) && this.scheduleTimer());
    }
    stop() {
      this.running = !1, this.clearTimer(), typeof document < "u" && document.removeEventListener(
        "visibilitychange",
        this.handleVisibilityChange
      );
    }
    setDemoMode(enabled) {
      this.combatMode = enabled ? "demo" : "live", this.pollOnce();
    }
    pushCombatEvent(event) {
      let id = this.nextCombatEventId++, full = Object.freeze({
        id,
        source: event.source,
        amount: Math.max(0, Math.round(event.amount)),
        isCrit: !!event.isCrit,
        isAoE: !!event.isAoE,
        timestamp: event.timestamp ?? Date.now()
      });
      this.pendingCombatEvents.push(full), this.pendingCombatEvents.length > 12 && this.pendingCombatEvents.splice(0, this.pendingCombatEvents.length - 12), full.source === "player" ? this.swingSeq += 1 : this.bossSwingSeq += 1, this.pollOnce();
    }
    setOverrideState(override) {
      this.overrideState = override, this.pollOnce();
    }
    setMockLabyrinthState(override) {
      if (!override) {
        this.setOverrideState(null);
        return;
      }
      let mergedLab = {
        ...INITIAL_LABYRINTH_TELEMETRY,
        active: !0,
        ...override
      }, isCombat = mergedLab.active && mergedLab.roomType === "combat", monsterId = mergedLab.monsterId ?? (isCombat ? "shadow_archer" : null), monsterName = mergedLab.monsterName ?? (monsterId ? LABYRINTH_MONSTER_NAMES[monsterId] ?? humanizeHridSegment(monsterId) : null);
      this.setOverrideState({
        zone: "labyrinth",
        actionName: isCombat ? `Labyrinth F${mergedLab.floor} \xB7 ${monsterName ?? "Combat"}` : mergedLab.roomType === "skilling" ? `Labyrinth F${mergedLab.floor} \xB7 ${mergedLab.skillZone ?? "Skilling"}` : `Labyrinth F${mergedLab.floor} \xB7 ${mergedLab.roomType}`,
        actionHrid: mergedLab.roomType === "skilling" && mergedLab.skillZone ? `/actions/${mergedLab.skillZone}/labyrinth_challenge` : "/actions/labyrinth/explore",
        progress: mergedLab.roomProgress,
        monsterName,
        labyrinth: {
          ...mergedLab,
          monsterId,
          monsterName
        }
      });
    }
    pollOnce() {
      let rawNext = this.readSnapshot(), lootCounterTicked = rawNext.zone !== "idle" && rawNext.zone === this.state.zone && (this.state.actionHrid && rawNext.actionHrid ? this.state.actionHrid === rawNext.actionHrid : this.state.actionName === rawNext.actionName) && this.lastRecentLootCounter !== null && this.prevRecentLootCounter !== null && this.lastRecentLootCounter > this.prevRecentLootCounter;
      this.prevRecentLootCounter = this.lastRecentLootCounter;
      let completed = detectActionCompletion(this.state, rawNext) || lootCounterTicked, completionCount = completed ? this.state.completionCount + 1 : rawNext.zone !== this.state.zone ? 0 : this.state.completionCount, enhancingOutcome = rawNext.skilling.enhancingOutcome, enhLevel = rawNext.skilling.enhancingLevel;
      if (rawNext.zone === "enhancing") {
        let itemBase = rawNext.primaryItemHash ? rawNext.primaryItemHash.split("::")[0] : rawNext.actionHrid;
        enhancingOutcome === "none" && enhLevel !== null && this.prevEnhancingLevel !== null && itemBase === this.prevEnhancingItemBase && (enhLevel > this.prevEnhancingLevel ? enhancingOutcome = "success" : enhLevel < this.prevEnhancingLevel && (enhancingOutcome = "fail")), this.prevEnhancingLevel = enhLevel, this.prevEnhancingItemBase = itemBase ?? null;
      } else
        this.prevEnhancingLevel = null, this.prevEnhancingItemBase = null;
      let recentYieldLabel = rawNext.skilling.recentYieldLabel;
      !recentYieldLabel && completed && (rawNext.skilling.maxCount > 0 && rawNext.skilling.currentCount > 0 ? recentYieldLabel = `${rawNext.skilling.currentCount}/${rawNext.skilling.maxCount}` : recentYieldLabel = "+1");
      let skilling = Object.freeze({
        ...rawNext.skilling,
        enhancingOutcome,
        recentYieldLabel
      }), rawLab = rawNext.labyrinth, doubleProgressSeq = rawLab.doubleProgressSeq;
      if (rawLab.active) {
        let roomKey = `${rawLab.floor}:${rawLab.roomType}:${rawLab.skillZone ?? ""}:${rawLab.monsterId ?? ""}`;
        if (this.prevLabyrinthRoomKey !== roomKey)
          this.prevLabyrinthRoomKey = roomKey, this.prevLabyrinthProgress = rawLab.roomProgress, this.prevLabyrinthStepDelta = 0, this.prevDoubleProgressCount = this.lastLabyrinthDoubleCount, doubleProgressSeq > this.labyrinthDoubleProgressSeq && (this.labyrinthDoubleProgressSeq = doubleProgressSeq);
        else {
          let delta = rawLab.roomProgress - this.prevLabyrinthProgress, explicitCountUp = this.lastLabyrinthDoubleCount !== null && this.prevDoubleProgressCount !== null && this.lastLabyrinthDoubleCount > this.prevDoubleProgressCount, heuristicDoubleJump = delta >= 0.15 || this.prevLabyrinthStepDelta > 5e-3 && delta >= this.prevLabyrinthStepDelta * 1.75 && delta >= 0.04;
          (explicitCountUp || this.lastLabyrinthIsDouble || heuristicDoubleJump) && (this.labyrinthDoubleProgressSeq += 1), delta > 5e-3 && !heuristicDoubleJump && (this.prevLabyrinthStepDelta = delta), this.prevLabyrinthProgress = rawLab.roomProgress, this.prevDoubleProgressCount = this.lastLabyrinthDoubleCount;
        }
        doubleProgressSeq = Math.max(doubleProgressSeq, this.labyrinthDoubleProgressSeq);
      } else
        this.prevLabyrinthRoomKey = null, this.prevLabyrinthProgress = 0, this.prevLabyrinthStepDelta = 0, this.prevDoubleProgressCount = null;
      let labyrinth = Object.freeze({
        ...rawLab,
        doubleProgressSeq
      }), prevCombat = this.state.combat, rawCombat = rawNext.combat, derivedActionEvents = [], coveredPrimaryEnemyHit = !1, coveredPrimaryAllyHit = !1, pushActEv = (ev) => {
        derivedActionEvents.push(
          Object.freeze({ id: this.nextCombatEventId++, ...ev, timestamp: rawNext.updatedAt })
        );
      }, isCombatActive = rawNext.zone === "combat" || labyrinth.active && labyrinth.roomType === "combat";
      if (isCombatActive) {
        let prevById = new Map(
          [...prevCombat.allies, ...prevCombat.enemies].map((a) => [a.id, a])
        ), firstAliveEnemy = rawCombat.enemies.find((e) => e.alive) ?? rawCombat.enemies[0] ?? null, firstAliveAlly = rawCombat.allies.find((a) => a.alive) ?? rawCombat.allies[0] ?? null;
        for (let actor of [...rawCombat.allies, ...rawCombat.enemies]) {
          let prev = prevById.get(actor.id), target = actor.isAlly ? firstAliveEnemy : firstAliveAlly, atkDelta = typeof actor.attackAttemptCounter == "number" && typeof prev?.attackAttemptCounter == "number" ? actor.attackAttemptCounter - prev.attackAttemptCounter : 0, castWrapped = prev !== void 0 && (actor.castSeq > prev.castSeq || prev.castProgress > 0.72 && actor.castProgress < 0.25);
          if (actor.alive && (atkDelta > 0 || castWrapped)) {
            let abilityName = extractAbilitySlug(actor.preparingAbilityHrid) ?? extractAbilitySlug(prev?.preparingAbilityHrid) ?? (isAutoAttackLabel(actor.castingAbilityName) ? null : actor.castingAbilityName) ?? (isAutoAttackLabel(prev?.castingAbilityName) ? null : prev?.castingAbilityName) ?? "Auto Attack";
            actor.isAlly ? this.swingSeq += 1 : this.bossSwingSeq += 1, pushActEv({
              actorId: actor.id,
              targetId: target?.id ?? null,
              isAlly: actor.isAlly,
              abilityName,
              combatStyle: actor.combatStyle,
              amount: 0,
              isCrit: !1,
              kind: isAutoAttackLabel(abilityName) ? "auto_attack" : "ability_cast"
            });
          }
          let critDelta = typeof actor.criticalDamageSplatCounter == "number" && typeof prev?.criticalDamageSplatCounter == "number" ? Math.max(0, actor.criticalDamageSplatCounter - prev.criticalDamageSplatCounter) : 0, dmgDelta = typeof actor.damageSplatCounter == "number" && typeof prev?.damageSplatCounter == "number" ? Math.max(0, actor.damageSplatCounter - prev.damageSplatCounter) : 0, hpDrop = prev ? Math.max(0, Math.round(prev.hp - actor.hp)) : 0, unitSplats = this.pendingDomSplats.get(actor.id) ?? [], domDmgAmt = unitSplats.find((s) => s.kind === "damage" && s.amount > 0)?.amount ?? 0;
          if (critDelta > 0 || dmgDelta > 0) {
            let isCrit = critDelta > 0, attacker = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
            pushActEv({
              actorId: attacker?.id ?? actor.id,
              targetId: actor.id,
              isAlly: !actor.isAlly,
              abilityName: attacker?.castingAbilityName ?? "Auto Attack",
              combatStyle: attacker?.combatStyle ?? "slash",
              amount: hpDrop > 0 ? hpDrop : domDmgAmt,
              isCrit,
              kind: isCrit ? "crit" : "damage"
            }), !actor.isAlly && actor.id === rawCombat.enemies[0]?.id && (coveredPrimaryEnemyHit = !0), actor.isAlly && actor.id === rawCombat.allies[0]?.id && (coveredPrimaryAllyHit = !0);
          }
          if (unitSplats.length > 0) {
            let sig = unitSplats.map((s) => `${s.kind}:${s.amount}`).join("|");
            if (this.prevDomSplatSigs.get(actor.id) !== sig) {
              this.prevDomSplatSigs.set(actor.id, sig);
              for (let s of unitSplats)
                if (s.kind === "heal" && s.amount > 0)
                  pushActEv({
                    actorId: actor.id,
                    targetId: actor.id,
                    isAlly: actor.isAlly,
                    abilityName: actor.castingAbilityName ?? "Heal",
                    combatStyle: actor.combatStyle,
                    amount: s.amount,
                    isCrit: !1,
                    kind: "heal"
                  });
                else if (s.kind === "damage" && s.amount > 0 && dmgDelta === 0 && critDelta === 0) {
                  let attacker = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
                  pushActEv({
                    actorId: attacker?.id ?? actor.id,
                    targetId: actor.id,
                    isAlly: !actor.isAlly,
                    abilityName: attacker?.castingAbilityName ?? "Auto Attack",
                    combatStyle: attacker?.combatStyle ?? "slash",
                    amount: s.amount,
                    isCrit: !1,
                    kind: "damage"
                  });
                }
            }
          } else
            this.prevDomSplatSigs.delete(actor.id);
        }
      }
      let derivedEvents = [];
      if (isCombatActive && !coveredPrimaryEnemyHit && prevCombat.bossHp !== null && rawCombat.bossHp !== null && rawCombat.bossHp < prevCombat.bossHp) {
        let dmg = Math.round(prevCombat.bossHp - rawCombat.bossHp);
        dmg > 0 && (this.swingSeq += 1, derivedEvents.push(
          Object.freeze({
            id: this.nextCombatEventId++,
            source: "player",
            amount: dmg,
            isCrit: rawCombat.bossMaxHp ? dmg >= rawCombat.bossMaxHp * 0.14 : dmg >= 450,
            isAoE: !1,
            timestamp: rawNext.updatedAt
          })
        ));
      }
      if (isCombatActive && !coveredPrimaryAllyHit && prevCombat.playerHp !== null && rawCombat.playerHp !== null && rawCombat.playerHp < prevCombat.playerHp) {
        let dmg = Math.round(prevCombat.playerHp - rawCombat.playerHp);
        dmg > 0 && (this.bossSwingSeq += 1, derivedEvents.push(
          Object.freeze({
            id: this.nextCombatEventId++,
            source: "boss",
            amount: dmg,
            isCrit: !1,
            isAoE: !!rawCombat.aoeTelegraph?.active,
            timestamp: rawNext.updatedAt
          })
        ));
      }
      let mergedEvents = Object.freeze([
        ...rawCombat.events.length > 0 ? rawCombat.events : [],
        ...this.pendingCombatEvents,
        ...derivedEvents
      ].slice(-12));
      this.pendingCombatEvents = [];
      let mergedActionEvents = Object.freeze(
        [...rawCombat.actionEvents, ...derivedActionEvents].slice(-16)
      ), combat = Object.freeze({
        mode: rawCombat.mode,
        combatZoneId: rawCombat.combatZoneId,
        allies: Object.freeze(rawCombat.allies.map((a) => Object.freeze({ ...a }))),
        enemies: Object.freeze(rawCombat.enemies.map((e) => Object.freeze({ ...e }))),
        actionEvents: mergedActionEvents,
        events: mergedEvents,
        swingSeq: Math.max(rawCombat.swingSeq, this.swingSeq),
        bossSwingSeq: Math.max(rawCombat.bossSwingSeq, this.bossSwingSeq),
        playerHp: rawCombat.playerHp,
        playerMaxHp: rawCombat.playerMaxHp,
        bossHp: rawCombat.bossHp,
        bossMaxHp: rawCombat.bossMaxHp,
        equipment: Object.freeze({ ...rawCombat.equipment }),
        aoeTelegraph: rawCombat.aoeTelegraph ? Object.freeze({ ...rawCombat.aoeTelegraph }) : null
      }), next = Object.freeze({
        ...rawNext,
        recentLoot: Object.freeze([...rawNext.recentLoot]),
        recentXp: Object.freeze([...rawNext.recentXp]),
        completionCount,
        combat,
        skilling,
        labyrinth
      }), actorDiff = (a, p) => !p || a.id !== p.id || a.hp !== p.hp || a.combatStyle !== p.combatStyle || a.castingAbilityName !== p.castingAbilityName || a.attackAttemptCounter !== p.attackAttemptCounter || a.damageSplatCounter !== p.damageSplatCounter || a.criticalDamageSplatCounter !== p.criticalDamageSplatCounter, actorsChanged = next.combat.allies.some((a, i) => actorDiff(a, this.state.combat.allies[i])) || next.combat.enemies.some((e, i) => actorDiff(e, this.state.combat.enemies[i])), changed = completed || actorsChanged || next.zone !== this.state.zone || next.actionName !== this.state.actionName || next.actionHrid !== this.state.actionHrid || Math.abs(next.progress - this.state.progress) > 5e-3 || next.currentCount !== this.state.currentCount || next.maxCount !== this.state.maxCount || next.primaryItemHash !== this.state.primaryItemHash || next.monsterName !== this.state.monsterName || next.characterName !== this.state.characterName || next.recentLoot.length !== this.state.recentLoot.length || next.recentXp.length !== this.state.recentXp.length || next.combat.mode !== this.state.combat.mode || next.combat.combatZoneId !== this.state.combat.combatZoneId || next.combat.allies.length !== this.state.combat.allies.length || next.combat.enemies.length !== this.state.combat.enemies.length || next.combat.actionEvents.length > 0 || next.combat.swingSeq !== this.state.combat.swingSeq || next.combat.bossSwingSeq !== this.state.combat.bossSwingSeq || next.combat.bossHp !== this.state.combat.bossHp || next.combat.playerHp !== this.state.combat.playerHp || next.combat.equipment.weaponTier !== this.state.combat.equipment.weaponTier || next.combat.equipment.armorTier !== this.state.combat.equipment.armorTier || next.combat.aoeTelegraph?.active !== this.state.combat.aoeTelegraph?.active || (next.combat.aoeTelegraph?.progress ?? -1) !== (this.state.combat.aoeTelegraph?.progress ?? -1) || next.combat.events.length > 0 || next.skilling.tierPalette !== this.state.skilling.tierPalette || next.skilling.enhancingOutcome !== this.state.skilling.enhancingOutcome || next.skilling.enhancingLevel !== this.state.skilling.enhancingLevel || next.skilling.queueLength !== this.state.skilling.queueLength || next.skilling.alchemyMode !== this.state.skilling.alchemyMode || next.labyrinth.active !== this.state.labyrinth.active || next.labyrinth.floor !== this.state.labyrinth.floor || next.labyrinth.roomType !== this.state.labyrinth.roomType || next.labyrinth.skillZone !== this.state.labyrinth.skillZone || next.labyrinth.monsterId !== this.state.labyrinth.monsterId || Math.abs(next.labyrinth.roomProgress - this.state.labyrinth.roomProgress) > 5e-3 || next.labyrinth.remainingSec !== this.state.labyrinth.remainingSec || next.labyrinth.doubleProgressSeq !== this.state.labyrinth.doubleProgressSeq;
      if (this.state = next, changed)
        for (let listener of this.listeners)
          try {
            listener(this.state);
          } catch {
          }
      return this.state;
    }
    scheduleTimer() {
      this.clearTimer(), this.timerId = setInterval(() => {
        if (typeof document < "u" && document.hidden) {
          this.clearTimer();
          return;
        }
        this.pollOnce();
      }, this.pollIntervalMs);
    }
    clearTimer() {
      this.timerId !== null && (clearInterval(this.timerId), this.timerId = null);
    }
    readSnapshot() {
      let now = Date.now();
      if (this.overrideState) {
        this.lastLabyrinthDoubleCount = null, this.lastLabyrinthIsDouble = !1;
        let actionName2 = this.overrideState.actionName ?? this.state.actionName ?? "Idle", actionHrid2 = this.overrideState.actionHrid !== void 0 ? this.overrideState.actionHrid : null, ovLab = this.overrideState.labyrinth, zone2 = this.overrideState.zone ?? (ovLab?.active ? "labyrinth" : classifyActionCategory(actionHrid2 ?? actionName2)), labyrinth2 = ovLab ? {
          ...INITIAL_LABYRINTH_TELEMETRY,
          ...ovLab,
          active: ovLab.active ?? !0,
          roomProgress: clampProgress(ovLab.roomProgress ?? this.overrideState.progress ?? 0)
        } : zone2 === "labyrinth" ? { ...INITIAL_LABYRINTH_TELEMETRY, active: !0, roomType: "portal" } : INITIAL_LABYRINTH_TELEMETRY, isLabCombat2 = labyrinth2.active && labyrinth2.roomType === "combat", ovCombat = this.overrideState.combat, weaponHrid2 = ovCombat?.equipment?.weaponHrid ?? this.state.combat.equipment.weaponHrid, armorHrid2 = ovCombat?.equipment?.armorHrid ?? this.state.combat.equipment.armorHrid, equipment2 = {
          weaponTier: ovCombat?.equipment?.weaponTier ?? classifyWeaponTier(weaponHrid2),
          armorTier: ovCombat?.equipment?.armorTier ?? classifyArmorTier(armorHrid2),
          weaponHrid: weaponHrid2,
          armorHrid: armorHrid2
        }, combatZoneId2 = ovCombat?.combatZoneId ?? (isLabCombat2 ? "labyrinth_chamber" : classifyCombatZone(actionHrid2) ?? classifyCombatZone(actionName2) ?? "dragon_planet"), labMonsterId = labyrinth2.monsterId ?? "shadow_archer", labMonsterName = labyrinth2.monsterName ?? LABYRINTH_MONSTER_NAMES[labMonsterId] ?? humanizeHridSegment(labMonsterId), fallbackActors = (zone2 === "combat" || isLabCombat2) && (!ovCombat?.allies?.length || !ovCombat?.enemies?.length) ? buildFallbackActors(
          combatZoneId2,
          this.overrideState.characterName ?? this.state.characterName,
          isLabCombat2 ? labMonsterName : this.overrideState.monsterName ?? null,
          ovCombat?.playerHp ?? null,
          ovCombat?.playerMaxHp ?? null,
          ovCombat?.bossHp ?? null,
          ovCombat?.bossMaxHp ?? null,
          equipment2
        ) : null, resolvedLabEnemies = ovCombat?.enemies?.length ? ovCombat.enemies : isLabCombat2 ? [
          {
            id: `labyrinth_enemy_0_${labMonsterId}`,
            name: labMonsterName,
            isAlly: !1,
            monsterId: labMonsterId,
            hp: ovCombat?.bossHp ?? Math.max(1800, (labyrinth2.monsterLevel ?? 200) * 16),
            maxHp: ovCombat?.bossMaxHp ?? Math.max(1800, (labyrinth2.monsterLevel ?? 200) * 16),
            mp: 300,
            maxMp: 300,
            alive: !0,
            combatStyle: getLabyrinthMonsterCombatStyle(labMonsterId),
            weaponTier: "novice",
            castingAbilityName: null,
            castProgress: 0,
            castSeq: 0
          }
        ] : fallbackActors?.enemies ?? [], ovSk = this.overrideState.skilling, ovSlug = ovSk?.targetSlug ?? extractTargetSlug(actionHrid2), ovCur = ovSk?.currentCount ?? this.overrideState.currentCount ?? 0, ovMax = ovSk?.maxCount ?? this.overrideState.maxCount ?? 0;
        return {
          zone: zone2,
          actionName: actionName2,
          actionHrid: actionHrid2,
          progress: clampProgress(this.overrideState.progress ?? (labyrinth2.active ? labyrinth2.roomProgress : 0)),
          currentCount: this.overrideState.currentCount ?? null,
          maxCount: this.overrideState.maxCount ?? null,
          primaryItemHash: this.overrideState.primaryItemHash ?? null,
          monsterName: this.overrideState.monsterName ?? (isLabCombat2 ? labMonsterName : null),
          characterName: this.overrideState.characterName ?? this.state.characterName,
          recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
          recentXp: this.overrideState.recentXp ?? this.state.recentXp,
          completionCount: this.state.completionCount,
          combat: {
            mode: ovCombat?.mode ?? this.combatMode,
            combatZoneId: combatZoneId2,
            allies: ovCombat?.allies?.length ? ovCombat.allies : fallbackActors?.allies ?? [],
            enemies: resolvedLabEnemies,
            actionEvents: ovCombat?.actionEvents ?? [],
            events: ovCombat?.events ?? [],
            swingSeq: ovCombat?.swingSeq ?? this.swingSeq,
            bossSwingSeq: ovCombat?.bossSwingSeq ?? this.bossSwingSeq,
            playerHp: ovCombat?.playerHp ?? null,
            playerMaxHp: ovCombat?.playerMaxHp ?? null,
            bossHp: ovCombat?.bossHp ?? null,
            bossMaxHp: ovCombat?.bossMaxHp ?? null,
            equipment: equipment2,
            aoeTelegraph: ovCombat?.aoeTelegraph ?? null
          },
          skilling: {
            actionHrid: ovSk?.actionHrid ?? actionHrid2,
            targetSlug: ovSlug,
            tierPalette: ovSk?.tierPalette ?? classifyMaterialTier(actionHrid2, ovSlug, actionName2),
            currentCount: ovCur,
            maxCount: ovMax,
            queueLength: ovSk?.queueLength ?? (zone2 === "idle" ? 0 : 1),
            durationSec: ovSk?.durationSec ?? 0,
            enhancingLevel: ovSk?.enhancingLevel !== void 0 ? ovSk.enhancingLevel : parseEnhancingLevel(this.overrideState.primaryItemHash ?? null, actionName2),
            enhancingOutcome: ovSk?.enhancingOutcome ?? "none",
            alchemyMode: ovSk?.alchemyMode ?? classifyAlchemyMode(actionHrid2, actionName2),
            recentYieldLabel: ovSk?.recentYieldLabel ?? null
          },
          labyrinth: labyrinth2,
          updatedAt: now,
          source: "override"
        };
      }
      let headerActionEl = queryFirst(
        MWI_SELECTORS.headerAction,
        this.root
      ), actionNameEl = queryFirst(
        MWI_SELECTORS.headerActionName,
        this.root
      ), monsterNameEl = queryFirst(
        MWI_SELECTORS.combatMonsterName,
        this.root
      ), characterNameEl = queryFirst(
        MWI_SELECTORS.characterName,
        this.root
      ), progressEl = queryFirst(
        MWI_SELECTORS.progressBar,
        this.root
      ), reactRootEl = queryFirst(
        MWI_SELECTORS.reactRoot,
        this.root
      ), playerHpEl = queryFirst(
        MWI_SELECTORS.combatPlayerHp,
        this.root
      ), bossHpEl = queryFirst(
        MWI_SELECTORS.combatMonsterHp,
        this.root
      ), weaponEl = queryFirst(
        MWI_SELECTORS.equippedWeapon,
        this.root
      ), armorEl = queryFirst(
        MWI_SELECTORS.equippedArmor,
        this.root
      ), legacyFiber = readFiberSnapshot(headerActionEl ?? actionNameEl) ?? readFiberSnapshot(reactRootEl), liveSkillingHit = findLiveSkillingFiberState(reactRootEl, this.cachedSkillingFiber);
      this.cachedSkillingFiber = liveSkillingHit ? liveSkillingHit.fiber : null;
      let liveSkillingSnap = liveSkillingHit ? extractGameCoreState(liveSkillingHit.state) : null, liveBattleHit = findLiveBattleFiberProps(reactRootEl, this.cachedBattleFiber);
      this.cachedBattleFiber = liveBattleHit ? liveBattleHit.fiber : null;
      let liveBattleSnap = liveBattleHit ? extractGameCoreState(liveBattleHit.props) : null, liveLabHit = findLiveLabyrinthFiberState(reactRootEl, this.cachedLabyrinthFiber);
      this.cachedLabyrinthFiber = liveLabHit ? liveLabHit.fiber : null, this.lastLabyrinthDoubleCount = liveLabHit ? liveLabHit.data.doubleProgressCount : null, this.lastLabyrinthIsDouble = liveLabHit ? liveLabHit.data.isDoubleProgress : !1;
      let domLab = liveLabHit ? null : readDomLabyrinthFallback(this.root), labyrinth = liveLabHit ? liveLabHit.data.telemetry : domLab ?? INITIAL_LABYRINTH_TELEMETRY, fiber = legacyFiber || liveSkillingSnap || liveBattleSnap ? { ...legacyFiber ?? {}, ...liveBattleSnap ?? {}, ...liveSkillingSnap ?? {} } : null;
      this.lastRecentLootCounter = typeof fiber?.recentLootCounter == "number" ? fiber.recentLootCounter : null;
      let domActionHrid = actionNameEl?.getAttribute("data-action-hrid") ?? headerActionEl?.getAttribute("data-action-hrid") ?? null, actionHrid = fiber?.actionHrid ?? domActionHrid, domActionText = (actionNameEl?.textContent ?? "").trim(), domMonsterText = monsterNameEl?.getAttribute("data-mwi-monster") ?? (monsterNameEl?.textContent ?? "").trim(), monsterName = fiber?.monsterName ?? (domMonsterText || null), primaryItemHash = fiber?.primaryItemHash ?? null, actionName = fiber?.actionName ?? domActionText;
      !actionName && actionHrid && (actionName = (primaryItemHash ? humanizeHridSegment(primaryItemHash) : "") || monsterName || humanizeHridSegment(actionHrid) || "Idle"), actionName || (actionName = "Idle");
      let battlePanelEl = queryFirst(MWI_SELECTORS.battlePanel, this.root), hasVisibleBattlePanel = !!(battlePanelEl && (typeof battlePanelEl.offsetParent > "u" || battlePanelEl.offsetParent !== null)), zone = classifyActionCategory(actionHrid ?? actionName);
      zone === "idle" && actionHrid && actionName && (zone = classifyActionCategory(actionName)), zone === "idle" && typeof document < "u" && document.title && (zone = classifyActionCategory(document.title)), zone === "idle" && labyrinth.active && (zone = "labyrinth"), zone === "idle" && (hasVisibleBattlePanel || (fiber?.allies?.length || fiber?.enemies?.length)) && (zone = "combat"), zone === "labyrinth" ? labyrinth.active || (labyrinth = Object.freeze({ ...labyrinth, active: !0 })) : zone !== "idle" && labyrinth.active && !liveLabHit?.data.hasLiveBattleMonsters && !liveLabHit?.data.hasLiveRoomProgress && (labyrinth = Object.freeze({ ...labyrinth, active: !1 }));
      let isLabCombat = labyrinth.active && labyrinth.roomType === "combat", combatZoneId = isLabCombat ? "labyrinth_chamber" : classifyCombatZone(actionHrid) ?? classifyCombatZone(actionName) ?? "dragon_planet", durationSec = parseDurationFromProgressElement(progressEl), domProgress = parseProgressFromElement(progressEl), actionKey = zone === "idle" ? null : actionHrid ?? actionName, curCount = fiber?.currentCount ?? null;
      if (actionKey === null)
        this.localCycleActionKey = null, this.localCycleStartMs = 0, this.localCycleLastCount = null;
      else if (actionKey !== this.localCycleActionKey) {
        this.localCycleActionKey = actionKey, this.localCycleLastCount = curCount;
        let parsedUpdatedMs = fiber?.actionUpdatedAt ? Date.parse(fiber.actionUpdatedAt) : NaN;
        this.localCycleStartMs = Number.isFinite(parsedUpdatedMs) && parsedUpdatedMs <= now ? parsedUpdatedMs : now;
      } else curCount !== null && this.localCycleLastCount !== null && curCount > this.localCycleLastCount ? (this.localCycleLastCount = curCount, this.localCycleStartMs = now) : curCount !== null && (this.localCycleLastCount = curCount);
      let progress = fiber?.progress ?? domProgress;
      if (fiber?.progress === void 0 && actionKey !== null && (domProgress <= 0 || domProgress >= 0.995)) {
        let effectiveDurationSec = durationSec > 0 ? durationSec : domProgress >= 0.995 && zone !== "combat" && !isLabCombat && zone !== "market" ? 4 : 0;
        if (effectiveDurationSec > 0) {
          let durationMs = effectiveDurationSec * 1e3;
          progress = Math.max(0, now - this.localCycleStartMs) % durationMs / durationMs;
        }
      }
      let characterName = fiber?.characterName ?? ((characterNameEl?.textContent ?? "").trim() || "Adventurer"), domPlayerHp = parseHpPair(playerHpEl), domBossHp = parseHpPair(bossHpEl), weaponHrid = fiber?.weaponHrid ?? weaponEl?.getAttribute("data-mwi-weapon") ?? ((weaponEl?.textContent ?? "").trim() || null), armorHrid = fiber?.armorHrid ?? armorEl?.getAttribute("data-mwi-armor") ?? ((armorEl?.textContent ?? "").trim() || null), equipment = {
        weaponTier: classifyWeaponTier(weaponHrid),
        armorTier: classifyArmorTier(armorHrid),
        weaponHrid,
        armorHrid
      }, domSplats = /* @__PURE__ */ new Map(), domAllies = zone === "combat" || isLabCombat ? readDomCombatActors(
        MWI_SELECTORS.battlePlayersArea,
        !0,
        combatZoneId,
        equipment.weaponTier,
        this.root,
        this.stickyActorStyles,
        domSplats
      ) : [], domEnemies = zone === "combat" || isLabCombat ? readDomCombatActors(
        MWI_SELECTORS.battleMonstersArea,
        !1,
        combatZoneId,
        "novice",
        this.root,
        this.stickyActorStyles,
        domSplats
      ) : [], mergeDomCastAndSplats = (fiberActors, domActors) => fiberActors?.length ? fiberActors.map((a, idx) => {
        let d = domActors[idx];
        if (d) {
          let ms = domSplats.get(d.id);
          if (ms && domSplats.set(a.id, ms), (!a.castingAbilityName || isAutoAttackLabel(a.castingAbilityName)) && d.castingAbilityName)
            return { ...a, castingAbilityName: d.castingAbilityName, castProgress: d.castProgress };
        }
        return a;
      }) : domActors, labBattleAllies = liveLabHit?.data.battleAllies ?? [], resolvedAllies = mergeDomCastAndSplats(
        fiber?.allies?.length ? fiber.allies : labBattleAllies,
        domAllies
      ), labBattleEnemies = liveLabHit?.data.battleMonsters ?? [], resolvedEnemies = labBattleEnemies.length ? mergeDomCastAndSplats(labBattleEnemies, domEnemies) : mergeDomCastAndSplats(fiber?.enemies, domEnemies);
      this.pendingDomSplats = domSplats;
      let fallback = (zone === "combat" || isLabCombat) && (!resolvedAllies.length || !resolvedEnemies.length) ? buildFallbackActors(
        combatZoneId,
        characterName,
        isLabCombat ? labyrinth.monsterName ?? monsterName : monsterName,
        fiber?.playerHp ?? domPlayerHp.current,
        fiber?.playerMaxHp ?? domPlayerHp.max,
        fiber?.bossHp ?? domBossHp.current,
        fiber?.bossMaxHp ?? domBossHp.max,
        equipment
      ) : null, finalEnemies = resolvedEnemies.length ? resolvedEnemies : isLabCombat && labyrinth.monsterId ? [
        {
          id: `labyrinth_enemy_0_${labyrinth.monsterId}`,
          name: labyrinth.monsterName ?? LABYRINTH_MONSTER_NAMES[labyrinth.monsterId] ?? humanizeHridSegment(labyrinth.monsterId),
          isAlly: !1,
          monsterId: labyrinth.monsterId,
          hp: Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
          maxHp: Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
          mp: 300,
          maxMp: 300,
          alive: !0,
          combatStyle: getLabyrinthMonsterCombatStyle(labyrinth.monsterId),
          weaponTier: "novice",
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0
        }
      ] : fallback?.enemies ?? [], recentLoot = readLootDeltas(this.root), recentXp = readXpDeltas(this.root), targetSlug = extractTargetSlug(actionHrid), firstLootItem = fiber?.recentLootItems?.[0], lootYield = firstLootItem && typeof firstLootItem == "object" && typeof firstLootItem.count == "number" ? `+${Math.max(1, Math.round(firstLootItem.count))}` : null;
      return {
        zone,
        actionName,
        actionHrid,
        progress,
        currentCount: fiber?.currentCount ?? null,
        maxCount: fiber?.maxCount ?? null,
        primaryItemHash,
        monsterName,
        characterName,
        recentLoot,
        recentXp,
        completionCount: this.state.completionCount,
        combat: {
          mode: this.combatMode,
          combatZoneId,
          allies: resolvedAllies.length ? resolvedAllies : fallback?.allies ?? [],
          enemies: finalEnemies,
          actionEvents: [],
          events: [],
          swingSeq: this.swingSeq,
          bossSwingSeq: this.bossSwingSeq,
          playerHp: fiber?.playerHp ?? domPlayerHp.current ?? resolvedAllies[0]?.hp ?? null,
          playerMaxHp: fiber?.playerMaxHp ?? domPlayerHp.max ?? resolvedAllies[0]?.maxHp ?? null,
          bossHp: fiber?.bossHp ?? domBossHp.current ?? (resolvedEnemies.find((e) => e.alive) ?? resolvedEnemies[0])?.hp ?? null,
          bossMaxHp: fiber?.bossMaxHp ?? domBossHp.max ?? (resolvedEnemies.find((e) => e.alive) ?? resolvedEnemies[0])?.maxHp ?? null,
          equipment,
          aoeTelegraph: null
        },
        skilling: {
          actionHrid,
          targetSlug,
          tierPalette: classifyMaterialTier(actionHrid, targetSlug, actionName),
          currentCount: fiber?.currentCount ?? 0,
          maxCount: fiber?.maxCount ?? 0,
          queueLength: fiber?.queueLength ?? (actionHrid ? 1 : 0),
          durationSec,
          enhancingLevel: parseEnhancingLevel(primaryItemHash, actionName),
          enhancingOutcome: "none",
          alchemyMode: classifyAlchemyMode(actionHrid, actionName),
          recentYieldLabel: lootYield
        },
        labyrinth,
        updatedAt: now,
        source: fiber || liveLabHit ? "fiber" : domActionText || hasVisibleBattlePanel || domLab ? "dom" : "idle"
      };
    }
  };

  // src/core/storage.ts
  var STORAGE_KEY = "mwi_pixel_world_prefs_v1";
  function getUtf8ByteLength(value) {
    return typeof TextEncoder < "u" ? new TextEncoder().encode(value).byteLength : value.length * 2;
  }
  var DEFAULT_PREFERENCES = Object.freeze({
    worldMode: "fullscreen",
    fps: 60
  }), MIN_FPS = 12, MAX_FPS = 60;
  function normalizePreferences(raw) {
    let worldMode = raw?.worldMode === "halfscreen" || raw?.worldMode === "fullscreen" ? raw.worldMode : DEFAULT_PREFERENCES.worldMode, fps = DEFAULT_PREFERENCES.fps;
    return typeof raw?.fps == "number" && Number.isFinite(raw.fps) && (fps = Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(raw.fps)))), { worldMode, fps };
  }
  function createMemoryBackend() {
    let map = /* @__PURE__ */ new Map();
    return {
      getItem(key) {
        return map.has(key) ? map.get(key) ?? null : null;
      },
      setItem(key, value) {
        map.set(key, value);
      }
    };
  }
  function createStorageAdapter(options) {
    let gmGet = options?.gm?.getValue ?? (typeof GM_getValue == "function" ? GM_getValue : void 0), gmSet = options?.gm?.setValue ?? (typeof GM_setValue == "function" ? GM_setValue : void 0);
    if (typeof gmGet == "function" && typeof gmSet == "function")
      return {
        getItem(key) {
          try {
            let val = gmGet(key);
            return typeof val == "string" ? val : null;
          } catch {
            return null;
          }
        },
        setItem(key, value) {
          if (!(getUtf8ByteLength(value) >= 28672))
            try {
              gmSet(key, value);
            } catch {
            }
        }
      };
    let ls = options && "localStorage" in options ? options.localStorage : typeof globalThis < "u" && "localStorage" in globalThis ? globalThis.localStorage : null;
    if (ls)
      try {
        let probeKey = "__mwi_pw_probe__";
        if (ls.setItem(probeKey, "1"), ls.getItem(probeKey) === "1")
          return {
            getItem(key) {
              try {
                return ls.getItem(key);
              } catch {
                return null;
              }
            },
            setItem(key, value) {
              try {
                ls.setItem(key, value);
              } catch {
              }
            }
          };
      } catch {
      }
    return createMemoryBackend();
  }
  function loadPreferences(backend = createStorageAdapter()) {
    try {
      let raw = backend.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PREFERENCES };
      let parsed = JSON.parse(raw);
      return normalizePreferences(parsed);
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }
  function savePreferences(prefs, backend = createStorageAdapter()) {
    let current = loadPreferences(backend), merged = normalizePreferences({ ...current, ...prefs });
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
    }
    return merged;
  }

  // src/assets/atlas-cache.ts
  var DEFAULT_ATLAS_BASE_URL = "https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/assets/atlases", ATLAS_SCHEMA_VERSIONS = Object.freeze({
    "boss-arena": 2,
    monsters: 2,
    "vfx-flipbooks": 1,
    "arcane-sanctuary": 3,
    "indoor-workshop": 3,
    "wilds-town": 3
  }), ATLAS_REQUIRED_FRAMES = Object.freeze({
    "boss-arena": Object.freeze(["backdrop_cavern", "hero_magic_idle_0"]),
    monsters: Object.freeze(["magnetic_golem", "shadow_archer", "mimic", "siren", "cyclops"]),
    "vfx-flipbooks": Object.freeze([
      "vfx_vine_eruption_0",
      "vfx_toxic_bloom_0",
      "vfx_crescent_slash_0",
      "vfx_heal_pillar_0",
      "vfx_hit_spark_0"
    ]),
    "arcane-sanctuary": Object.freeze([
      "hero_enhancing_0",
      "hero_enhancing_2",
      "hero_alchemy_0",
      "hero_alchemy_2",
      "burst_celestial_0",
      "burst_crack_0"
    ]),
    "indoor-workshop": Object.freeze([
      "hero_smithing_0",
      "hero_cheesemaking_0",
      "hero_crafting_0",
      "hero_tailoring_0",
      "hero_cooking_0",
      "hero_brewing_0",
      "station_cheese_press",
      "cheese_burble",
      "cheese_eternal",
      "burst_spark_0"
    ]),
    "wilds-town": Object.freeze([
      "hero_woodcutting_0",
      "hero_foraging_0",
      "hero_milking_0",
      "burst_spark_0"
    ])
  });
  function getExpectedAtlasVersion(sceneId, options) {
    return options?.expectedVersion ?? ATLAS_SCHEMA_VERSIONS[sceneId] ?? 1;
  }
  function isManifestCompatible(sceneId, manifest, options) {
    if (!manifest || typeof manifest != "object" || !manifest.frames) return !1;
    let expectedVersion = getExpectedAtlasVersion(sceneId, options);
    if (typeof manifest.version != "number" || manifest.version < expectedVersion)
      return !1;
    let required = options?.requiredFrames ?? ATLAS_REQUIRED_FRAMES[sceneId] ?? [];
    for (let frameName of required)
      if (!manifest.frames[frameName])
        return !1;
    return !0;
  }
  var IDB_NAME = "mwi_pixel_world_atlas_cache_v1", IDB_STORE = "atlases", IDB_VERSION = 1;
  function resolveAtlasBaseUrl(explicitBase) {
    return (explicitBase ?? (typeof window < "u" ? window.__MWI_PIXEL_WORLD_ATLAS_BASE__ : void 0) ?? DEFAULT_ATLAS_BASE_URL).replace(/\/+$/, "");
  }
  function gmRequest(url, responseType) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest != "function") {
        reject(new Error("GM_xmlhttpRequest unavailable"));
        return;
      }
      GM_xmlhttpRequest({
        method: "GET",
        url,
        responseType,
        onload(res) {
          res.status >= 200 && res.status < 300 ? resolve(responseType === "text" ? res.responseText ?? String(res.response ?? "") : res.response) : reject(new Error(`GM_xmlhttpRequest HTTP ${res.status} for ${url}`));
        },
        onerror(err) {
          reject(err instanceof Error ? err : new Error(`GM_xmlhttpRequest failed for ${url}`));
        }
      });
    });
  }
  async function fetchTextSafe(url) {
    if (typeof GM_xmlhttpRequest == "function")
      try {
        return await gmRequest(url, "text");
      } catch {
      }
    let resp = await fetch(url, { cache: "no-cache" });
    if (!resp.ok)
      throw new Error(`HTTP ${resp.status} loading ${url}`);
    return resp.text();
  }
  async function fetchBlobSafe(url) {
    if (typeof GM_xmlhttpRequest == "function")
      try {
        let blob = await gmRequest(url, "blob");
        if (blob && blob.size > 0) return blob;
      } catch {
      }
    let resp = await fetch(url, { cache: "no-cache" });
    if (!resp.ok)
      throw new Error(`HTTP ${resp.status} loading ${url}`);
    return resp.blob();
  }
  async function decodeImageBlob(blob) {
    if (typeof createImageBitmap == "function")
      try {
        return await createImageBitmap(blob);
      } catch {
      }
    if (typeof Image < "u" && typeof URL < "u" && typeof URL.createObjectURL == "function")
      return new Promise((resolve, reject) => {
        let url = URL.createObjectURL(blob), img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url), resolve(img);
        }, img.onerror = (err) => {
          URL.revokeObjectURL(url), reject(err);
        }, img.src = url;
      });
    throw new Error("No image decoder available (createImageBitmap / Image missing)");
  }
  function openAtlasDb() {
    return typeof indexedDB > "u" ? Promise.resolve(null) : new Promise((resolve) => {
      try {
        let req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          let db = req.result;
          db.objectStoreNames.contains(IDB_STORE) || db.createObjectStore(IDB_STORE, { keyPath: "key" });
        }, req.onsuccess = () => resolve(req.result), req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  async function readFromIdb(key) {
    let db = await openAtlasDb();
    return db ? new Promise((resolve) => {
      try {
        let req = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          db.close(), resolve(req.result ?? null);
        }, req.onerror = () => {
          db.close(), resolve(null);
        };
      } catch {
        db.close(), resolve(null);
      }
    }) : null;
  }
  async function writeToIdb(record) {
    let db = await openAtlasDb();
    if (db)
      return new Promise((resolve) => {
        try {
          let tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put(record), tx.oncomplete = () => {
            db.close(), resolve();
          }, tx.onerror = () => {
            db.close(), resolve();
          };
        } catch {
          db.close(), resolve();
        }
      });
  }
  var AtlasCache = class {
    baseUrlOverride;
    memoryCache = /* @__PURE__ */ new Map();
    gpuTextures = /* @__PURE__ */ new Map();
    inflight = /* @__PURE__ */ new Map();
    lastLoadSource = null;
    deletedTextureCount = 0;
    idbHits = 0;
    networkLoads = 0;
    constructor(options) {
      this.baseUrlOverride = options?.baseUrl;
    }
    getBaseUrl() {
      return resolveAtlasBaseUrl(this.baseUrlOverride);
    }
    getDiagnostics() {
      return Object.freeze({
        lastLoadSource: this.lastLoadSource,
        loadedScenes: Object.freeze([...this.memoryCache.keys()]),
        activeGpuScenes: Object.freeze([...this.gpuTextures.keys()]),
        deletedTextureCount: this.deletedTextureCount,
        idbHits: this.idbHits,
        networkLoads: this.networkLoads
      });
    }
    async loadAtlas(sceneId, options) {
      let cached = this.memoryCache.get(sceneId);
      if (cached && isManifestCompatible(sceneId, cached.manifest, options))
        return this.lastLoadSource = "memory", cached;
      let existing = this.inflight.get(sceneId);
      if (existing) return existing;
      let promise = this.loadAtlasInternal(sceneId, options).finally(() => {
        this.inflight.delete(sceneId);
      });
      return this.inflight.set(sceneId, promise), promise;
    }
    async loadAtlasInternal(sceneId, options) {
      let expectedVersion = getExpectedAtlasVersion(sceneId, options), cacheKey = `${sceneId}:v${expectedVersion}`, idbRecord = await readFromIdb(cacheKey);
      if (idbRecord && idbRecord.blob && isManifestCompatible(sceneId, idbRecord.manifest, options))
        try {
          let image2 = await decodeImageBlob(idbRecord.blob), loaded2 = {
            sceneId,
            manifest: idbRecord.manifest,
            image: image2,
            source: "idb"
          };
          return this.memoryCache.set(sceneId, loaded2), this.lastLoadSource = "idb", this.idbHits += 1, loaded2;
        } catch {
        }
      let base = this.getBaseUrl(), jsonUrl = `${base}/${sceneId}.json?v=${expectedVersion}`, jsonText = await fetchTextSafe(jsonUrl), manifest = JSON.parse(jsonText), imgFile = manifest.image || `${sceneId}.webp`, imgUrl = `${base}/${imgFile}?v=${expectedVersion}`, blob = await fetchBlobSafe(imgUrl);
      await writeToIdb({
        key: cacheKey,
        sceneId,
        manifest,
        blob,
        cachedAt: Date.now()
      });
      let image = await decodeImageBlob(blob), loaded = {
        sceneId,
        manifest,
        image,
        source: "network"
      };
      return this.memoryCache.set(sceneId, loaded), this.lastLoadSource = "network", this.networkLoads += 1, loaded;
    }
    /**
     * Uploads (or reuses) a pixel-crisp GL_NEAREST WebGL2 texture for the scene.
     */
    getOrCreateWebGLTexture(gl, atlas) {
      let existing = this.gpuTextures.get(atlas.sceneId);
      if (existing) return existing;
      let tex = gl.createTexture();
      return tex ? (gl.bindTexture(gl.TEXTURE_2D, tex), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE), gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE), gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        atlas.image
      ), gl.bindTexture(gl.TEXTURE_2D, null), this.gpuTextures.set(atlas.sceneId, tex), tex) : null;
    }
    /**
     * Register a GPU texture externally (useful for unit testing eviction).
     */
    registerGpuTexture(sceneId, texture) {
      this.gpuTextures.set(sceneId, texture);
    }
    /**
     * Explicitly evicts and calls `gl.deleteTexture` on a scene's GPU texture
     * and closes its decoded ImageBitmap to prevent VRAM/RAM leaks.
     */
    evictScene(gl, sceneId) {
      let evicted = !1, tex = this.gpuTextures.get(sceneId);
      tex && (gl && gl.deleteTexture(tex), this.gpuTextures.delete(sceneId), this.deletedTextureCount += 1, evicted = !0);
      let mem = this.memoryCache.get(sceneId);
      if (mem) {
        if (typeof ImageBitmap < "u" && mem.image instanceof ImageBitmap)
          try {
            mem.image.close();
          } catch {
          }
        this.memoryCache.delete(sceneId), evicted = !0;
      }
      return evicted;
    }
    /**
     * Evicts all cached GPU textures & decoded bitmaps EXCEPT `keepSceneIds`.
     * Called automatically on every scene switch.
     */
    evictExcept(gl, keepSceneIds) {
      let toEvict = /* @__PURE__ */ new Set([
        ...this.gpuTextures.keys(),
        ...this.memoryCache.keys()
      ]);
      if (typeof keepSceneIds == "string")
        toEvict.delete(keepSceneIds);
      else if (Array.isArray(keepSceneIds))
        for (let id of keepSceneIds)
          toEvict.delete(id);
      let count = 0;
      for (let id of toEvict)
        this.evictScene(gl, id) && (count += 1);
      return count;
    }
    disposeAll(gl) {
      this.evictExcept(gl, null);
    }
  };

  // src/render/webgl2-batcher.ts
  function computeIntegerScale(containerWidth, containerHeight, logicalWidth = 480, logicalHeight = 270) {
    let safeW = Math.max(logicalWidth, Math.floor(containerWidth)), safeH = Math.max(logicalHeight, Math.floor(containerHeight)), scale = Math.max(
      1,
      Math.min(Math.floor(safeW / logicalWidth), Math.floor(safeH / logicalHeight))
    );
    return {
      logicalWidth,
      logicalHeight,
      scale,
      cssWidth: logicalWidth * scale,
      cssHeight: logicalHeight * scale
    };
  }
  var SPRITE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_dstRect;
layout(location = 2) in vec4 a_uvRect;
layout(location = 3) in vec4 a_color;

uniform vec2 u_resolution;

out vec2 v_uv;
out vec4 v_color;

void main() {
  vec2 pos = a_dstRect.xy + a_corner * a_dstRect.zw;
  vec2 clip = (pos / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = mix(a_uvRect.xy, a_uvRect.zw, a_corner);
  v_color = a_color;
}
`, SPRITE_FS = `#version 300 es
precision mediump float;

uniform sampler2D u_tex;

in vec2 v_uv;
in vec4 v_color;

out vec4 outColor;

void main() {
  vec4 texel = texture(u_tex, v_uv);
  if (texel.a < 0.01) discard;
  // Flash boost when RGB > 1.0 (e.g. hit flash white)
  vec3 tinted = texel.rgb * min(v_color.rgb, vec3(1.0));
  float flash = max(0.0, max(v_color.r, max(v_color.g, v_color.b)) - 1.0);
  tinted = mix(tinted, vec3(1.0, 0.96, 0.9), clamp(flash, 0.0, 1.0));
  outColor = vec4(tinted, texel.a * v_color.a);
}
`, FX_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
out vec2 v_uv;

void main() {
  v_uv = a_corner;
  vec2 clip = a_corner * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`, FX_FS = `#version 300 es
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_arenaCenter;
uniform vec2 u_bossPos;
uniform vec2 u_playerPos;
uniform vec3 u_weaponGlow;
uniform float u_bossAura;
uniform float u_hitFlash;
uniform float u_aoeActive;
uniform float u_aoeProgress;
uniform float u_aoeKind;
uniform vec2 u_aoeCenter;
uniform float u_aoeRadius;
uniform float u_runeIntensity;
uniform float u_sconceIntensity;
uniform vec3 u_runeColor;
uniform vec3 u_primaryLightColor;
uniform vec3 u_secondaryLightColor;

in vec2 v_uv;
out vec4 outColor;

void main() {
  // Snap fragment to exact logical pixel center (480x270)
  vec2 px = floor(v_uv * u_resolution) + 0.5;
  vec3 col = vec3(0.0);

  // 1. Rotating arcane rune circle & emissive floor cracks (isometric plane)
  if (u_runeIntensity > 0.01) {
    vec2 dArena = px - u_arenaCenter;
    vec2 iso = vec2(dArena.x, dArena.y * 2.45);
    float r = length(iso);
    float ang = atan(iso.y, iso.x);

    float rot1 = ang + u_time * 0.55;
    float rot2 = ang - u_time * 0.38;

    // Outer rotating rune ring
    float ring1 = exp(-pow((r - 78.0) * 0.38, 2.0)) * (0.45 + 0.55 * step(0.15, sin(rot1 * 12.0)));
    // Inner counter-rotating celestial ring
    float ring2 = exp(-pow((r - 48.0) * 0.42, 2.0)) * (0.55 + 0.45 * sin(rot2 * 6.0));
    // Subtle emissive cracks radiating from seal across stone tiles
    float crackAngle = abs(sin(ang * 4.0 + 0.35 + sin(r * 0.08) * 0.35));
    float cracks = smoothstep(0.09, 0.0, crackAngle) * smoothstep(168.0, 72.0, r) * smoothstep(32.0, 56.0, r);
    float pulse = 0.65 + 0.35 * sin(u_time * 2.4 - r * 0.04);

    col += u_runeColor * (ring1 * 0.34 + ring2 * 0.30) * pulse * u_runeIntensity;
    col += u_runeColor * cracks * 0.28 * pulse * u_runeIntensity;
  }

  // 2. 2D Point Lights (Primary focal light, Player/Secondary light, Pillar crystal sconces)
  float dBoss = length(px - u_bossPos);
  float bossGlow = exp(-dBoss * 0.017) * (0.38 + 0.14 * sin(u_time * 3.1)) * u_bossAura;
  col += u_primaryLightColor * bossGlow;
  col += u_secondaryLightColor * exp(-dBoss * 0.045) * 0.32 * u_bossAura;

  float dPlayer = length(px - u_playerPos);
  col += u_weaponGlow * exp(-dPlayer * 0.036) * 0.34;

  // Left & Right crystal pillar sconces
  if (u_sconceIntensity > 0.01) {
    float dPillarL = length(px - vec2(84.0, 118.0));
    float dPillarR = length(px - vec2(396.0, 118.0));
    float sconcePulse = 0.78 + 0.22 * sin(u_time * 3.8);
    col += u_runeColor * (exp(-dPillarL * 0.045) + exp(-dPillarR * 0.045)) * 0.28 * sconcePulse * u_sconceIntensity;
  }

  // 3. Golden / Violet AoE Telegraph Zone (Ring or Directional Sector)
  if (u_aoeActive > 0.5) {
    vec2 dAoe = px - u_aoeCenter;
    vec2 isoAoe = vec2(dAoe.x, dAoe.y * 2.35);
    float ra = length(isoAoe);
    float rad = max(16.0, u_aoeRadius);
    float normR = ra / rad;

    float inShape = step(normR, 1.0);
    if (u_aoeKind > 0.5) {
      // Directional sector aimed left toward player
      float aAng = atan(isoAoe.y, isoAoe.x);
      float sectorMask = step(abs(abs(aAng) - 3.14159265), 0.78);
      inShape *= sectorMask;
    }

    if (inShape > 0.5) {
      float fillWave = smoothstep(u_aoeProgress + 0.05, u_aoeProgress - 0.04, normR);
      float outerBorder = smoothstep(0.88, 0.96, normR);
      float chargeRing = exp(-pow((normR - u_aoeProgress) * 14.0, 2.0));
      float warnFlash = 0.75 + 0.25 * sin(u_time * 18.0);

      vec3 violetFill = vec3(0.58, 0.18, 0.92);
      vec3 goldEdge = vec3(1.0, 0.78, 0.22);

      col += violetFill * (0.20 + 0.28 * fillWave) * warnFlash;
      col += goldEdge * (outerBorder * 0.65 + chargeRing * 0.85);
    }
  }

  // 4. Subtle screen-wide kinetic flash on critical hit
  if (u_hitFlash > 0.01) {
    col += vec3(0.95, 0.88, 0.62) * u_hitFlash * 0.16;
  }

  // Subtle quantization for Hi-Bit posterized glow
  col = floor(col * 16.0) / 16.0;
  float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 0.88);
  outColor = vec4(col, alpha);
}
`;
  function compileShader(gl, type, source) {
    let shader = gl.createShader(type);
    return shader ? (gl.shaderSource(shader, source), gl.compileShader(shader), gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : (gl.deleteShader(shader), null)) : null;
  }
  function linkProgram(gl, vsSource, fsSource) {
    let vs = compileShader(gl, gl.VERTEX_SHADER, vsSource), fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs)
      return vs && gl.deleteShader(vs), fs && gl.deleteShader(fs), null;
    let prog = gl.createProgram();
    return prog ? (gl.attachShader(prog, vs), gl.attachShader(prog, fs), gl.linkProgram(prog), gl.deleteShader(vs), gl.deleteShader(fs), gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : (gl.deleteProgram(prog), null)) : null;
  }
  var WebGL2SpriteBatcher = class {
    canvas = null;
    gl = null;
    ctx2d = null;
    backend = "canvas2d";
    layout = computeIntegerScale(480, 270);
    // WebGL2 resources
    spriteProg = null;
    fxProg = null;
    quadVbo = null;
    instanceVbo = null;
    spriteVao = null;
    fxVao = null;
    uSpriteRes = null;
    uSpriteTex = null;
    // FX uniform locations
    fxUniforms = {};
    // CPU-side batch buffers
    alphaData = new Float32Array(512 * 12);
    alphaCount = 0;
    addData = new Float32Array(512 * 12);
    addCount = 0;
    // Canvas2D fallback command queue
    c2dAlphaQueue = [];
    c2dAddQueue = [];
    activeAtlas = null;
    activeTexture = null;
    getBackend() {
      return this.backend;
    }
    getWebGLContext() {
      return this.gl;
    }
    getLayout() {
      return this.layout;
    }
    mount(canvas) {
      this.canvas = canvas, canvas.width = 480, canvas.height = 270;
      let gl = canvas.getContext("webgl2", {
        alpha: !1,
        antialias: !1,
        depth: !1,
        stencil: !1,
        preserveDrawingBuffer: !0,
        powerPreference: "default"
      });
      return gl && this.initWebGL2(gl) ? (this.gl = gl, this.ctx2d = null, this.backend = "webgl2") : (this.gl = null, this.ctx2d = canvas.getContext("2d", { alpha: !1 }), this.ctx2d && (this.ctx2d.imageSmoothingEnabled = !1), this.backend = "canvas2d"), this.backend;
    }
    resizeToContainer(containerWidth, containerHeight) {
      return this.layout = computeIntegerScale(containerWidth, containerHeight), this.canvas && ((this.canvas.width !== 480 || this.canvas.height !== 270) && (this.canvas.width = 480, this.canvas.height = 270), this.canvas.style.width = `${this.layout.cssWidth}px`, this.canvas.style.height = `${this.layout.cssHeight}px`), this.gl && this.gl.viewport(0, 0, 480, 270), this.layout;
    }
    initWebGL2(gl) {
      let spriteProg = linkProgram(gl, SPRITE_VS, SPRITE_FS), fxProg = linkProgram(gl, FX_VS, FX_FS);
      if (!spriteProg || !fxProg)
        return spriteProg && gl.deleteProgram(spriteProg), fxProg && gl.deleteProgram(fxProg), !1;
      this.spriteProg = spriteProg, this.fxProg = fxProg, this.uSpriteRes = gl.getUniformLocation(spriteProg, "u_resolution"), this.uSpriteTex = gl.getUniformLocation(spriteProg, "u_tex");
      for (let name of [
        "u_time",
        "u_resolution",
        "u_arenaCenter",
        "u_bossPos",
        "u_playerPos",
        "u_weaponGlow",
        "u_bossAura",
        "u_hitFlash",
        "u_aoeActive",
        "u_aoeProgress",
        "u_aoeKind",
        "u_aoeCenter",
        "u_aoeRadius",
        "u_runeIntensity",
        "u_sconceIntensity",
        "u_runeColor",
        "u_primaryLightColor",
        "u_secondaryLightColor"
      ])
        this.fxUniforms[name] = gl.getUniformLocation(fxProg, name);
      let quadVerts = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
      this.quadVbo = gl.createBuffer(), gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo), gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW), this.instanceVbo = gl.createBuffer(), gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo), gl.bufferData(
        gl.ARRAY_BUFFER,
        512 * 12 * 4,
        gl.DYNAMIC_DRAW
      ), this.spriteVao = gl.createVertexArray(), gl.bindVertexArray(this.spriteVao), gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo), gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 2, gl.FLOAT, !1, 0, 0);
      let stride = 48;
      return gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo), gl.enableVertexAttribArray(1), gl.vertexAttribPointer(1, 4, gl.FLOAT, !1, stride, 0), gl.vertexAttribDivisor(1, 1), gl.enableVertexAttribArray(2), gl.vertexAttribPointer(2, 4, gl.FLOAT, !1, stride, 16), gl.vertexAttribDivisor(2, 1), gl.enableVertexAttribArray(3), gl.vertexAttribPointer(3, 4, gl.FLOAT, !1, stride, 32), gl.vertexAttribDivisor(3, 1), this.fxVao = gl.createVertexArray(), gl.bindVertexArray(this.fxVao), gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo), gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 2, gl.FLOAT, !1, 0, 0), gl.bindVertexArray(null), gl.bindBuffer(gl.ARRAY_BUFFER, null), gl.viewport(0, 0, 480, 270), !0;
    }
    beginFrame(r = 0.03, g = 0.04, b = 0.09) {
      this.alphaCount = 0, this.addCount = 0, this.c2dAlphaQueue.length = 0, this.c2dAddQueue.length = 0, this.gl ? (this.gl.viewport(0, 0, 480, 270), this.gl.clearColor(r, g, b, 1), this.gl.clear(this.gl.COLOR_BUFFER_BIT)) : this.ctx2d && (this.ctx2d.imageSmoothingEnabled = !1, this.ctx2d.fillStyle = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`, this.ctx2d.fillRect(0, 0, 480, 270));
    }
    bindAtlas(atlas, texture) {
      this.activeAtlas = atlas, this.activeTexture = texture;
    }
    getActiveTexture() {
      return this.activeTexture;
    }
    drawSprite(opts) {
      if (!this.activeAtlas) return;
      let manifest = this.activeAtlas.manifest, frame = manifest.frames[opts.frame];
      if (!frame) return;
      if (this.backend === "canvas2d") {
        opts.additive ? this.c2dAddQueue.push(opts) : this.c2dAlphaQueue.push(opts);
        return;
      }
      let sx = opts.scaleX ?? 1, sy = opts.scaleY ?? 1, dw = Math.round(opts.w ?? frame.w * sx), dh = Math.round(opts.h ?? frame.h * sy), dx = Math.round(opts.x - frame.anchorX * dw), dy = Math.round(opts.y - frame.anchorY * dh), invW = 1 / manifest.width, invH = 1 / manifest.height, u0 = frame.x * invW, v0 = frame.y * invH, u1 = (frame.x + frame.w) * invW, v1 = (frame.y + frame.h) * invH;
      if (opts.flipX) {
        let tmp = u0;
        u0 = u1, u1 = tmp;
      }
      let buf = opts.additive ? this.addData : this.alphaData, count = opts.additive ? this.addCount : this.alphaCount;
      if (count >= 512) return;
      let base = count * 12;
      buf[base] = dx, buf[base + 1] = dy, buf[base + 2] = dw, buf[base + 3] = dh, buf[base + 4] = u0, buf[base + 5] = v0, buf[base + 6] = u1, buf[base + 7] = v1, buf[base + 8] = opts.r ?? 1, buf[base + 9] = opts.g ?? 1, buf[base + 10] = opts.b ?? 1, buf[base + 11] = opts.a ?? 1, opts.additive ? this.addCount += 1 : this.alphaCount += 1;
    }
    drawRect(x, y, w, h, r, g, b, a = 1, additive = !1) {
      this.drawSprite({
        frame: "white_px",
        x: Math.round(x),
        y: Math.round(y),
        w: Math.max(0, Math.round(w)),
        h: Math.max(0, Math.round(h)),
        r,
        g,
        b,
        a,
        additive
      });
    }
    flushAlpha() {
      this.gl ? (this.flushWebGLBuffer(this.alphaData, this.alphaCount, !1), this.alphaCount = 0) : this.ctx2d && (this.flushCanvas2DQueue(this.c2dAlphaQueue, !1), this.c2dAlphaQueue.length = 0);
    }
    flushAdditive() {
      this.gl ? (this.flushWebGLBuffer(this.addData, this.addCount, !0), this.addCount = 0) : this.ctx2d && (this.flushCanvas2DQueue(this.c2dAddQueue, !0), this.c2dAddQueue.length = 0);
    }
    /**
     * Renders the Boss Arena Fragment Shader effects pass (rotating rune circle,
     * floor cracks, 2D point lights, and AoE telegraph ring/sector).
     */
    drawArenaShaderFx(params) {
      if (this.gl && this.fxProg && this.fxVao) {
        let gl = this.gl;
        gl.useProgram(this.fxProg), gl.bindVertexArray(this.fxVao), gl.enable(gl.BLEND), gl.blendFunc(gl.SRC_ALPHA, gl.ONE), gl.uniform1f(this.fxUniforms.u_time, params.time), gl.uniform2f(this.fxUniforms.u_resolution, 480, 270), gl.uniform2f(this.fxUniforms.u_arenaCenter, params.arenaCenterX, params.arenaCenterY), gl.uniform2f(this.fxUniforms.u_bossPos, params.bossX, params.bossY), gl.uniform2f(this.fxUniforms.u_playerPos, params.playerX, params.playerY), gl.uniform3f(
          this.fxUniforms.u_weaponGlow,
          params.weaponGlowR,
          params.weaponGlowG,
          params.weaponGlowB
        ), gl.uniform1f(this.fxUniforms.u_bossAura, params.bossAuraIntensity), gl.uniform1f(this.fxUniforms.u_hitFlash, params.hitFlash), gl.uniform1f(this.fxUniforms.u_aoeActive, params.aoeActive ? 1 : 0), gl.uniform1f(this.fxUniforms.u_aoeProgress, params.aoeProgress), gl.uniform1f(this.fxUniforms.u_aoeKind, params.aoeKind === "sector" ? 1 : 0), gl.uniform2f(this.fxUniforms.u_aoeCenter, params.aoeCenterX, params.aoeCenterY), gl.uniform1f(this.fxUniforms.u_aoeRadius, params.aoeRadius), gl.uniform1f(this.fxUniforms.u_runeIntensity, params.runeIntensity ?? 1), gl.uniform1f(this.fxUniforms.u_sconceIntensity, params.sconceIntensity ?? 1);
        let rc = params.runeColor ?? [0.24, 0.74, 1], pc = params.primaryLightColor ?? [0.56, 0.24, 0.95], sc = params.secondaryLightColor ?? [0.18, 0.75, 1];
        gl.uniform3f(this.fxUniforms.u_runeColor, rc[0], rc[1], rc[2]), gl.uniform3f(this.fxUniforms.u_primaryLightColor, pc[0], pc[1], pc[2]), gl.uniform3f(this.fxUniforms.u_secondaryLightColor, sc[0], sc[1], sc[2]), gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4), gl.bindVertexArray(null);
        return;
      }
      if (this.ctx2d) {
        let ctx = this.ctx2d;
        ctx.save(), ctx.globalCompositeOperation = "lighter";
        let pulse = 0.25 + 0.12 * Math.sin(params.time * 2.4);
        if (ctx.strokeStyle = `rgba(92, 198, 255, ${pulse.toFixed(3)})`, ctx.lineWidth = 2, ctx.beginPath(), ctx.ellipse(params.arenaCenterX, params.arenaCenterY, 76, 31, 0, 0, Math.PI * 2), ctx.stroke(), params.aoeActive) {
          let rx = params.aoeRadius, ry = Math.round(params.aoeRadius / 2.35);
          ctx.fillStyle = "rgba(155, 58, 235, 0.28)", ctx.beginPath(), ctx.ellipse(params.aoeCenterX, params.aoeCenterY, rx, ry, 0, 0, Math.PI * 2), ctx.fill(), ctx.strokeStyle = "rgba(255, 206, 72, 0.85)", ctx.lineWidth = 2, ctx.beginPath(), ctx.ellipse(
            params.aoeCenterX,
            params.aoeCenterY,
            Math.max(4, rx * params.aoeProgress),
            Math.max(2, ry * params.aoeProgress),
            0,
            0,
            Math.PI * 2
          ), ctx.stroke();
        }
        ctx.restore();
      }
    }
    /**
     * Renders crisp placeholder starfield + card when viewing an upcoming non-combat scene.
     */
    drawPlaceholderBackdrop(time, accentHex) {
      if (this.gl && this.fxProg && this.fxVao) {
        this.drawArenaShaderFx({
          time,
          arenaCenterX: 480 / 2,
          arenaCenterY: 270 * 0.62,
          bossX: 480 / 2,
          bossY: 270 * 0.44,
          playerX: 480 * 0.35,
          playerY: 270 * 0.62,
          weaponGlowR: 0.4,
          weaponGlowG: 0.78,
          weaponGlowB: 1,
          bossAuraIntensity: 0.65,
          hitFlash: 0,
          aoeActive: !1,
          aoeProgress: 0,
          aoeKind: "ring",
          aoeCenterX: 480 / 2,
          aoeCenterY: 270 / 2,
          aoeRadius: 60
        });
        return;
      }
      if (this.ctx2d) {
        let ctx = this.ctx2d;
        ctx.save(), ctx.strokeStyle = accentHex, ctx.globalAlpha = 0.35, ctx.lineWidth = 2, ctx.beginPath(), ctx.ellipse(480 / 2, 270 * 0.62, 92, 36, 0, 0, Math.PI * 2), ctx.stroke(), ctx.restore();
      }
    }
    flushWebGLBuffer(data, count, additive) {
      let gl = this.gl;
      !gl || !this.spriteProg || !this.spriteVao || !this.instanceVbo || !this.activeTexture || count <= 0 || (gl.useProgram(this.spriteProg), gl.bindVertexArray(this.spriteVao), gl.enable(gl.BLEND), additive ? gl.blendFunc(gl.SRC_ALPHA, gl.ONE) : gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA), gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, this.activeTexture), gl.uniform1i(this.uSpriteTex, 0), gl.uniform2f(this.uSpriteRes, 480, 270), gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo), gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        data.subarray(0, count * 12)
      ), gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count), gl.bindVertexArray(null));
    }
    flushCanvas2DQueue(queue, additive) {
      let ctx = this.ctx2d, atlas = this.activeAtlas;
      if (!(!ctx || !atlas || queue.length === 0)) {
        ctx.save(), ctx.imageSmoothingEnabled = !1, additive && (ctx.globalCompositeOperation = "lighter");
        for (let opts of queue) {
          let frame = atlas.manifest.frames[opts.frame];
          if (!frame) continue;
          let sx = opts.scaleX ?? 1, sy = opts.scaleY ?? 1, dw = Math.round(opts.w ?? frame.w * sx), dh = Math.round(opts.h ?? frame.h * sy), dx = Math.round(opts.x - frame.anchorX * dw), dy = Math.round(opts.y - frame.anchorY * dh);
          if (ctx.globalAlpha = opts.a ?? 1, opts.frame === "white_px") {
            let r = Math.min(255, Math.round((opts.r ?? 1) * 255)), g = Math.min(255, Math.round((opts.g ?? 1) * 255)), b = Math.min(255, Math.round((opts.b ?? 1) * 255));
            ctx.fillStyle = `rgb(${r},${g},${b})`, ctx.fillRect(dx, dy, dw, dh);
            continue;
          }
          opts.flipX ? (ctx.save(), ctx.translate(dx + dw, dy), ctx.scale(-1, 1), ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, 0, 0, dw, dh), ctx.restore()) : ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, dx, dy, dw, dh);
        }
        ctx.restore();
      }
    }
    destroy() {
      let gl = this.gl;
      gl && (this.spriteProg && gl.deleteProgram(this.spriteProg), this.fxProg && gl.deleteProgram(this.fxProg), this.quadVbo && gl.deleteBuffer(this.quadVbo), this.instanceVbo && gl.deleteBuffer(this.instanceVbo), this.spriteVao && gl.deleteVertexArray(this.spriteVao), this.fxVao && gl.deleteVertexArray(this.fxVao)), this.spriteProg = null, this.fxProg = null, this.quadVbo = null, this.instanceVbo = null, this.spriteVao = null, this.fxVao = null, this.gl = null, this.ctx2d = null, this.canvas = null, this.activeAtlas = null, this.activeTexture = null;
    }
  };

  // src/world/types.ts
  var ISLAND_ZONES = [
    {
      id: "milking",
      labelEn: "Pasture",
      labelCn: "\u795E\u5723\u7267\u573A",
      accent: "#8ad4ff",
      nx: 0.153125,
      ny: 0.5833333333333334
    },
    {
      id: "foraging",
      labelEn: "Garden",
      labelCn: "\u661F\u5149\u82B1\u5703",
      accent: "#9ef58c",
      nx: 0.196875,
      ny: 0.4222222222222222
    },
    {
      id: "woodcutting",
      labelEn: "Grove",
      labelCn: "\u8FDC\u53E4\u6797\u5730",
      accent: "#5be095",
      nx: 0.30625,
      ny: 0.3388888888888889
    },
    {
      id: "cheesesmithing",
      labelEn: "Forge",
      labelCn: "\u5976\u916A\u94C1\u7827",
      accent: "#ffad5c",
      nx: 0.425,
      ny: 0.3111111111111111
    },
    {
      id: "crafting",
      labelEn: "Bench",
      labelCn: "\u5236\u4F5C\u5DE5\u53F0",
      accent: "#e6c27a",
      nx: 0.540625,
      ny: 0.3111111111111111
    },
    {
      id: "tailoring",
      labelEn: "Loom",
      labelCn: "\u7F1D\u7EAB\u7EBA\u8F66",
      accent: "#ff9ed2",
      nx: 0.65625,
      ny: 0.3277777777777778
    },
    {
      id: "cooking",
      labelEn: "Hearth",
      labelCn: "\u50CF\u7D20\u7076\u53F0",
      accent: "#ff8a5b",
      nx: 0.340625,
      ny: 0.49444444444444446
    },
    {
      id: "brewing",
      labelEn: "Tea Kiln",
      labelCn: "\u51B2\u6CE1\u8336\u7089",
      accent: "#7ce8d0",
      nx: 0.403125,
      ny: 0.6722222222222223
    },
    {
      id: "alchemy",
      labelEn: "Cauldron",
      labelCn: "\u70BC\u91D1\u5769\u57DA",
      accent: "#b48cff",
      nx: 0.61875,
      ny: 0.49444444444444446
    },
    {
      id: "enhancing",
      labelEn: "Altar",
      labelCn: "\u5F3A\u5316\u796D\u575B",
      accent: "#7efce0",
      nx: 0.725,
      ny: 0.48333333333333334
    },
    {
      id: "labyrinth",
      labelEn: "Labyrinth",
      labelCn: "\u8FF7\u5BAB\u77F3\u95E8",
      accent: "#c792ff",
      nx: 0.784375,
      ny: 0.37777777777777777
    },
    {
      id: "combat",
      labelEn: "Boss Arena",
      labelCn: "Boss \u6218\u9635",
      accent: "#ff6b9d",
      nx: 0.846875,
      ny: 0.5833333333333334
    },
    {
      id: "market",
      labelEn: "Market",
      labelCn: "\u94F6\u6CB3\u4EA4\u6613\u6240",
      accent: "#f5c96b",
      nx: 0.571875,
      ny: 0.6833333333333333
    }
  ], ZONE_MAP = {
    milking: ISLAND_ZONES[0],
    foraging: ISLAND_ZONES[1],
    woodcutting: ISLAND_ZONES[2],
    cheesesmithing: ISLAND_ZONES[3],
    crafting: ISLAND_ZONES[4],
    tailoring: ISLAND_ZONES[5],
    cooking: ISLAND_ZONES[6],
    brewing: ISLAND_ZONES[7],
    alchemy: ISLAND_ZONES[8],
    enhancing: ISLAND_ZONES[9],
    labyrinth: ISLAND_ZONES[10],
    combat: ISLAND_ZONES[11],
    market: ISLAND_ZONES[12],
    idle: {
      id: "idle",
      labelEn: "Idle Camp",
      labelCn: "\u661F\u5149\u8425\u5730",
      accent: "#7ec8ff",
      nx: 314 / 640,
      ny: 198 / 360
    }
  };
  function getZoneLabel(zone) {
    let meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    return `${meta.labelCn} \xB7 ${meta.labelEn}`;
  }

  // src/scenes/skilling-choreography.ts
  function drawLabyrinthRoomOverlay(batcher, elapsed, labyrinth, doubleBurstTimer = 0) {
    if (!labyrinth?.active || labyrinth.roomType !== "skilling") return;
    batcher.drawRect(0, 0, 480, 22, 0.04, 0.04, 0.08, 0.62), batcher.drawRect(0, 258, 480, 12, 0.04, 0.04, 0.08, 0.56), batcher.drawRect(0, 22, 18, 236, 0.05, 0.05, 0.09, 0.68), batcher.drawRect(462, 22, 18, 236, 0.05, 0.05, 0.09, 0.68);
    for (let sy = 36; sy < 246; sy += 24)
      batcher.drawRect(2, sy, 14, 2, 0.14, 0.14, 0.22, 0.52), batcher.drawRect(464, sy + 10, 14, 2, 0.14, 0.14, 0.22, 0.52);
    let flL = 0.72 + 0.28 * Math.sin(elapsed * 11.2), flR = 0.72 + 0.28 * Math.cos(elapsed * 10.4 + 1.1), drawTorch = (tx, ty, fl, warm) => {
      batcher.drawRect(tx - 2, ty, 4, 14, 0.2, 0.16, 0.24, 0.96), batcher.drawRect(tx - 4, ty - 2, 8, 3, 0.36, 0.3, 0.42, 0.96);
      let fh = Math.round(6 + fl * 4);
      warm ? (batcher.drawRect(tx - 8, ty - 14, 16, 15, 1, 0.48, 0.14, 0.28 * fl, !0), batcher.drawRect(tx - 3, ty - fh - 1, 6, fh, 1, 0.56, 0.18, 0.96), batcher.drawRect(tx - 1, ty - fh + 1, 2, Math.max(2, fh - 3), 1, 0.92, 0.52, 1)) : (batcher.drawRect(tx - 8, ty - 14, 16, 15, 0.22, 0.8, 1, 0.28 * fl, !0), batcher.drawRect(tx - 3, ty - fh - 1, 6, fh, 0.26, 0.86, 1, 0.96), batcher.drawRect(tx - 1, ty - fh + 1, 2, Math.max(2, fh - 3), 0.82, 0.98, 1, 1));
    };
    drawTorch(26, 112, flL, !0), drawTorch(454, 112, flR, !1);
    let barW = 160, barX = Math.floor((480 - barW) / 2), barY = 30, pct = Math.min(1, Math.max(0, labyrinth.roomProgress)), boost = doubleBurstTimer > 0 ? 1 : 0;
    batcher.drawRect(barX - 2, barY - 2, barW + 4, 9, 0.04, 0.04, 0.09, 0.92), batcher.drawRect(
      barX - 1,
      barY - 1,
      barW + 2,
      7,
      0.42 + boost * 0.58,
      0.58 + boost * 0.34,
      0.86 - boost * 0.48,
      1
    ), batcher.drawRect(barX, barY, barW, 5, 0.1, 0.09, 0.16, 1);
    let fillW = Math.round(barW * pct);
    if (fillW > 0 && (batcher.drawRect(
      barX,
      barY,
      fillW,
      5,
      boost > 0 ? 1 : 0.92,
      boost > 0 ? 0.86 : 0.68,
      boost > 0 ? 0.3 : 0.24,
      1
    ), batcher.drawRect(barX, barY, fillW, 2, 1, 0.95, 0.62, 1)), doubleBurstTimer > 0) {
      let a = Math.min(1, doubleBurstTimer / 0.55);
      batcher.drawRect(barX - 6, barY - 6, barW + 12, 17, 1, 0.86, 0.28, 0.28 * a, !0);
    }
  }
  function drawSkillingProgressBar(batcher, progress, pal) {
    let barX = Math.floor(296 / 2), barY = 248;
    batcher.drawRect(barX - 2, barY - 2, 188, 10, 0.05, 0.05, 0.1, 0.92), batcher.drawRect(barX - 1, barY - 1, 186, 8, pal.primary[0] * 0.7, pal.primary[1] * 0.7, pal.primary[2] * 0.7, 1), batcher.drawRect(barX, barY, 184, 6, 0.1, 0.09, 0.14, 1);
    let fillW = Math.round(184 * progress);
    fillW > 0 && (batcher.drawRect(barX, barY, fillW, 6, pal.bar[0], pal.bar[1], pal.bar[2], 1), batcher.drawRect(barX, barY, fillW, 2, pal.barHighlight[0], pal.barHighlight[1], pal.barHighlight[2], 1));
  }
  function drawSkillingShaderFx(batcher, time, cx, cy, bx, by, px, py, aura, hitFlash, pal, runeIntensity = 0, sconceIntensity = 0, weaponGlow = pal.secondary) {
    batcher.drawArenaShaderFx({
      time,
      arenaCenterX: cx,
      arenaCenterY: cy,
      bossX: bx,
      bossY: by,
      playerX: px,
      playerY: py,
      weaponGlowR: weaponGlow[0],
      weaponGlowG: weaponGlow[1],
      weaponGlowB: weaponGlow[2],
      bossAuraIntensity: aura,
      hitFlash,
      aoeActive: !1,
      aoeProgress: 0,
      aoeKind: "ring",
      aoeCenterX: cx,
      aoeCenterY: cy,
      aoeRadius: 48,
      runeIntensity,
      sconceIntensity,
      runeColor: pal.primary,
      primaryLightColor: pal.primary,
      secondaryLightColor: pal.secondary
    });
  }
  var mkPal = (p, s, b, bh, t) => Object.freeze({ primary: p, secondary: s, bar: b, barHighlight: bh, tint: t }), MATERIAL_TIER_PALETTES = Object.freeze({
    standard: mkPal([1, 0.745, 0.42], [1, 0.965, 0.878], [0.92, 0.66, 0.32], [1, 0.965, 0.878], [1, 0.94, 0.84]),
    verdant: mkPal([0.133, 0.773, 0.545], [0.831, 1, 0.933], [0.133, 0.773, 0.545], [0.831, 1, 0.933], [0.46, 0.96, 0.74]),
    azure: mkPal([0.169, 0.584, 1], [0.847, 0.941, 1], [0.169, 0.584, 1], [0.847, 0.941, 1], [0.54, 0.86, 1]),
    burble: mkPal([0.494, 0.247, 0.839], [0.89, 0.831, 1], [0.494, 0.247, 0.839], [0.89, 0.831, 1], [0.72, 0.54, 0.98]),
    crimson: mkPal([0.851, 0.22, 0.282], [1, 0.831, 0.855], [0.851, 0.22, 0.282], [1, 0.831, 0.855], [0.98, 0.48, 0.54]),
    arcane: mkPal([0.608, 0.365, 0.898], [0.784, 0.714, 1], [0.608, 0.365, 0.898], [0.784, 0.714, 1], [0.76, 0.62, 1]),
    rainbow: mkPal([1, 0.42, 0.839], [0.392, 0.957, 1], [0.92, 0.44, 0.88], [0.392, 0.957, 1], [1, 0.84, 1]),
    holy: mkPal([1, 0.616, 0.11], [1, 0.957, 0.831], [1, 0.616, 0.11], [1, 0.957, 0.831], [1, 0.86, 0.52]),
    eternal: mkPal([0.306, 0.424, 0.949], [1, 0.847, 0.4], [0.306, 0.424, 0.949], [1, 0.847, 0.4], [0.58, 0.7, 1])
  }), ALCHEMY_COINIFY = mkPal([1, 0.84, 0.26], [1, 0.96, 0.64], [0.94, 0.74, 0.22], [1, 0.96, 0.68], [1, 0.9, 0.48]), ALCHEMY_DECOMPOSE = mkPal([0.74, 0.36, 1], [0.94, 0.66, 1], [0.64, 0.3, 0.94], [0.92, 0.76, 1], [0.84, 0.58, 1]);
  function resolveSkillingPalette(tier, elapsed, fallback, alchemyMode) {
    if (alchemyMode === "coinify") return ALCHEMY_COINIFY;
    if (alchemyMode === "decompose") return ALCHEMY_DECOMPOSE;
    if (alchemyMode === "transmute") return MATERIAL_TIER_PALETTES.verdant;
    if (tier === "standard") return fallback;
    if (tier === "rainbow") {
      let r = 0.62 + 0.38 * Math.sin(elapsed * 3.4), g = 0.62 + 0.38 * Math.sin(elapsed * 3.4 + 2.094), b = 0.62 + 0.38 * Math.sin(elapsed * 3.4 + 4.188);
      return {
        primary: [r, g, b],
        secondary: [Math.min(1, r + 0.25), Math.min(1, g + 0.25), Math.min(1, b + 0.25)],
        bar: [r * 0.92, g * 0.92, b * 0.92],
        barHighlight: [1, 0.96, 0.84],
        tint: [Math.min(1, r + 0.2), Math.min(1, g + 0.2), Math.min(1, b + 0.2)]
      };
    }
    return MATERIAL_TIER_PALETTES[tier];
  }
  function computeActionCycle(progress, elapsed, completionTimer, isActive) {
    if (!isActive) return { stage: "idle", frameIndex: 0, lungeX: 0, isImpactFrame: !1, impactBucket: -1 };
    if (completionTimer > 0.24) return { stage: "impact", frameIndex: 2, lungeX: 4, isImpactFrame: !0, impactBucket: 99 };
    if (completionTimer > 0) return { stage: "collect", frameIndex: 3, lungeX: 1, isImpactFrame: !1, impactBucket: -1 };
    let p = Math.min(1, Math.max(0, progress)), phase = elapsed * 1.8, bucket = Math.floor(phase), frac = phase - bucket, rhythmicFrame = frac < 0.24 ? 0 : frac < 0.48 ? 1 : frac < 0.74 ? 2 : 3, rhythmicLunge = rhythmicFrame === 2 ? 3 : rhythmicFrame === 1 ? -1 : 0;
    if (p < 0.2) {
      let f = elapsed > 0 ? rhythmicFrame : p < 0.1 ? 0 : 1;
      return {
        stage: "windup",
        frameIndex: f,
        lungeX: elapsed > 0 ? rhythmicLunge : f === 1 ? -1 : 0,
        isImpactFrame: elapsed > 0 && f === 2,
        impactBucket: elapsed > 0 && f === 2 ? bucket : -1
      };
    }
    if (p >= 0.92) {
      let f = elapsed > 0 ? rhythmicFrame : 2;
      return {
        stage: "impact",
        frameIndex: f,
        lungeX: elapsed > 0 ? rhythmicLunge : 3,
        isImpactFrame: f === 2,
        impactBucket: f === 2 ? elapsed > 0 ? bucket : 98 : -1
      };
    }
    return {
      stage: "work",
      frameIndex: rhythmicFrame,
      lungeX: rhythmicLunge,
      isImpactFrame: rhythmicFrame === 2,
      impactBucket: rhythmicFrame === 2 ? bucket : -1
    };
  }
  var SkillingJuiceController = class {
    completionTimer = 0;
    propRecoilTimer = 0;
    propFlashTimer = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    doubleBurstTimer = 0;
    burstKind = "spark";
    burstTimer = 0;
    burstDuration = 0.42;
    lastImpactBucket = -1;
    displayProgress = 0;
    targetProgress = 0;
    durationSec = 0;
    progressActive = !1;
    hasSyncedProgress = !1;
    popups = [];
    particles = [];
    reset() {
      this.completionTimer = this.propRecoilTimer = this.propFlashTimer = this.shakeTimer = this.shakeIntensity = this.burstTimer = this.doubleBurstTimer = 0, this.lastImpactBucket = -1, this.displayProgress = 0, this.targetProgress = 0, this.durationSec = 0, this.progressActive = !1, this.hasSyncedProgress = !1, this.popups.length = 0, this.particles.length = 0;
    }
    syncProgress(targetProgress, durationSec, isActive) {
      let clamped = Math.min(0.999, Math.max(0, Number.isFinite(targetProgress) ? targetProgress : 0));
      if (this.progressActive = isActive, this.durationSec = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0, !isActive) {
        this.displayProgress = 0, this.targetProgress = 0, this.hasSyncedProgress = !1;
        return;
      }
      (!this.hasSyncedProgress || clamped < this.targetProgress - 0.35 || Math.abs(clamped - this.displayProgress) > 0.45) && (this.displayProgress = clamped, this.hasSyncedProgress = !0), this.targetProgress = clamped;
    }
    getDisplayProgress() {
      return this.displayProgress;
    }
    getPopupCount() {
      return this.popups.length;
    }
    getParticleCount() {
      return this.particles.length;
    }
    getPopups() {
      return this.popups;
    }
    addParticle(p, cap = 44) {
      this.particles.push(p), this.particles.length > cap && this.particles.splice(0, this.particles.length - cap);
    }
    spawnRadialParticles(cx, cy, count, primaryFrame, altFrame, cap = 44) {
      for (let i = 0; i < count; i++) {
        let ang = Math.PI * 2 * i / count, spd = 22 + i * 17 % 36;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0,
          maxLife: 0.45 + i % 3 * 0.14,
          frame: i % 2 === 0 ? primaryFrame : altFrame
        });
      }
      this.particles.length > cap && this.particles.splice(0, this.particles.length - cap);
    }
    update(dt, vyDamp = 1) {
      if (this.completionTimer = Math.max(0, this.completionTimer - dt), this.propRecoilTimer = Math.max(0, this.propRecoilTimer - dt), this.propFlashTimer = Math.max(0, this.propFlashTimer - dt), this.shakeTimer = Math.max(0, this.shakeTimer - dt), this.burstTimer = Math.max(0, this.burstTimer - dt), this.doubleBurstTimer = Math.max(0, this.doubleBurstTimer - dt), this.progressActive)
        if (this.durationSec > 0) {
          this.displayProgress = (this.displayProgress + dt / this.durationSec) % 1;
          let delta = this.targetProgress - this.displayProgress;
          Math.abs(delta) < 0.35 && (this.displayProgress = Math.min(0.999, Math.max(0, this.displayProgress + delta * Math.min(1, dt * 4))));
        } else
          this.displayProgress += (this.targetProgress - this.displayProgress) * Math.min(1, dt * 10);
      else
        this.displayProgress = 0;
      for (let i = this.popups.length - 1; i >= 0; i--) {
        let p = this.popups[i];
        p.life += dt, p.y -= 16 * dt, p.life >= p.maxLife && this.popups.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        let p = this.particles[i];
        p.life += dt, p.life >= p.maxLife ? this.particles.splice(i, 1) : (p.x += p.vx * dt, p.y += p.vy * dt, vyDamp !== 1 && (p.vy *= vyDamp));
      }
    }
    renderParticles(batcher, tint, sx = 0, sy = 0) {
      for (let p of this.particles) {
        let alpha = Math.max(0, 1 - p.life / p.maxLife), isSteam = p.frame === "steam_puff", scale = isSteam ? 1.1 : 1.45;
        batcher.drawSprite({
          frame: p.frame,
          x: Math.round(p.x + sx),
          y: Math.round(p.y + sy),
          scaleX: scale,
          scaleY: scale,
          r: isSteam ? 1 : Math.min(1, tint[0] * 1.15),
          g: isSteam ? 1 : Math.min(1, tint[1] * 1.15),
          b: isSteam ? 1 : Math.min(1, tint[2] * 1.15),
          a: isSteam ? alpha : Math.min(1, alpha * 1.15),
          additive: !isSteam
        });
      }
    }
    observeCycleImpact(cycle) {
      return cycle.isImpactFrame && cycle.impactBucket >= 0 && cycle.impactBucket !== this.lastImpactBucket ? (this.lastImpactBucket = cycle.impactBucket, this.propRecoilTimer = Math.max(this.propRecoilTimer, 0.14), this.propFlashTimer = Math.max(this.propFlashTimer, 0.1), !0) : (!cycle.isImpactFrame && cycle.stage === "windup" && (this.lastImpactBucket = -1), !1);
    }
    triggerCompletion(opts) {
      this.completionTimer = 0.56, this.propRecoilTimer = 0.22, this.propFlashTimer = 0.18;
      let label = opts.yieldLabel, color = opts.color;
      opts.enhancingOutcome === "success" ? (this.burstKind = "celestial", this.burstDuration = this.burstTimer = 0.58, label = opts.enhancingLevel != null ? `+${opts.enhancingLevel}!` : "+1!", color = [1, 0.9, 0.34]) : opts.enhancingOutcome === "fail" ? (this.burstKind = "crack", this.burstDuration = this.burstTimer = 0.52, this.shakeTimer = 0.28, this.shakeIntensity = 2, label = "FAIL", color = [0.94, 0.42, 0.98]) : (this.burstKind = "spark", this.burstDuration = this.burstTimer = 0.44, label ||= opts.maxCount > 0 && opts.currentCount > 0 ? `${opts.currentCount}/${opts.maxCount}` : "+1");
      let safeY = Math.max(66, Math.min(118, opts.anchorY));
      for (let e of this.popups)
        Math.abs(e.y - safeY) < 12 && (safeY = Math.max(62, e.y - 12));
      this.popups.push({
        text: label.toUpperCase(),
        x: Math.max(76, Math.min(404, opts.anchorX)),
        y: safeY,
        life: 0,
        maxLife: 1.05,
        color
      }), this.popups.length > 5 && this.popups.shift();
    }
    triggerDoubleProgress(anchorX, anchorY) {
      this.doubleBurstTimer = 0.65, this.completionTimer = Math.max(this.completionTimer, 0.5), this.propFlashTimer = Math.max(this.propFlashTimer, 0.22), this.burstKind = "spark", this.burstDuration = this.burstTimer = 0.52, this.popups.push({
        text: "+2!",
        x: Math.max(76, Math.min(404, anchorX)),
        y: Math.max(54, Math.min(112, anchorY)),
        life: 0,
        maxLife: 1.15,
        color: [1, 0.9, 0.3]
      }), this.popups.length > 5 && this.popups.shift();
    }
    getPropShakeX(elapsed) {
      return this.propRecoilTimer > 0 ? Math.round(Math.sin(elapsed * 64) * 2) : 0;
    }
    getPropFlashBoost() {
      return this.propFlashTimer > 0 ? 1 + this.propFlashTimer / 0.18 * 0.38 : 1;
    }
    getScreenShake(elapsed) {
      return this.shakeTimer > 0 && this.shakeIntensity > 0 ? [Math.round(Math.sin(elapsed * 78) * this.shakeIntensity), Math.round(Math.cos(elapsed * 62) * this.shakeIntensity * 0.5)] : [0, 0];
    }
    renderBurst(batcher, cx, cy, tint, extras) {
      if (this.burstTimer <= 0) return;
      let idx = Math.floor(Math.min(0.999, Math.max(0, 1 - this.burstTimer / this.burstDuration)) * 4), isSpark = this.burstKind === "spark", s = this.burstKind === "celestial" ? 1.9 : 1.8;
      batcher.drawSprite({
        frame: `burst_${this.burstKind}_${idx}`,
        x: Math.round(cx),
        y: Math.round(cy),
        scaleX: s,
        scaleY: s,
        r: isSpark ? Math.min(1, tint[0] * 1.15) : 1,
        g: isSpark ? Math.min(1, tint[1] * 1.15) : 1,
        b: isSpark ? Math.min(1, tint[2] * 1.15) : 1,
        a: 1,
        additive: !0
      });
    }
    renderPopups(batcher) {
      for (let p of this.popups) {
        let alpha = Math.min(1, Math.max(0, 1 - Math.max(0, p.life - 0.55) / (p.maxLife - 0.55))), glyphs = [...p.text].filter((ch) => /[0-9+\-!/CRITKMFAL]/.test(ch)), gx = Math.round(p.x - glyphs.length * 7 / 2), gy = Math.round(p.y);
        for (let ch of glyphs)
          batcher.drawSprite({ frame: `glyph_${ch}`, x: gx, y: gy, r: p.color[0], g: p.color[1], b: p.color[2], a: alpha }), gx += 7;
      }
    }
  };

  // src/scenes/arcane-sanctuary.ts
  var ARCANE_VARIANTS = Object.freeze({
    enhancing: {
      zone: "enhancing",
      centerProp: "altar_enhancing",
      centerPropY: 204,
      heroToolPrefix: "hero_enhancing",
      runeColor: [0.76, 0.44, 1],
      primaryLight: [0.98, 0.76, 0.28],
      secondaryLight: [0.68, 0.36, 1],
      sparkFrame: "spark_gold",
      secondarySparkFrame: "spark_violet",
      barColor: [0.66, 0.38, 0.96],
      barHighlight: [1, 0.84, 0.36],
      completionGlyph: "1"
    },
    alchemy: {
      zone: "alchemy",
      centerProp: "cauldron_alchemy",
      centerPropY: 204,
      heroToolPrefix: "hero_alchemy",
      runeColor: [0.24, 0.88, 0.58],
      primaryLight: [0.22, 0.92, 0.56],
      secondaryLight: [0.96, 0.62, 0.24],
      sparkFrame: "spark_emerald",
      secondarySparkFrame: "bubble_emerald",
      barColor: [0.18, 0.76, 0.48],
      barHighlight: [0.62, 1, 0.78],
      completionGlyph: "1"
    },
    labyrinth: {
      zone: "labyrinth",
      centerProp: "portal_labyrinth",
      centerPropY: 198,
      runeColor: [0.28, 0.74, 1],
      primaryLight: [0.46, 0.32, 0.98],
      secondaryLight: [0.24, 0.84, 1],
      sparkFrame: "spark_cyan",
      secondarySparkFrame: "spark_violet",
      barColor: [0.34, 0.62, 0.98],
      barHighlight: [0.74, 0.92, 1],
      completionGlyph: "1"
    }
  }), ArcaneSanctuaryScene = class {
    atlasId = "arcane-sanctuary";
    variant;
    elapsed = 0;
    lastCompletionCount = 0;
    lastDoubleProgressSeq = 0;
    ambientTimer = 0;
    juice = new SkillingJuiceController();
    constructor(zone) {
      this.variant = ARCANE_VARIANTS[zone];
    }
    getZone() {
      return this.variant.zone;
    }
    getParticleCount() {
      return this.juice.getParticleCount();
    }
    getPopupCount() {
      return this.juice.getPopupCount();
    }
    enter(state) {
      this.elapsed = 0, this.ambientTimer = 0, this.lastCompletionCount = state.completionCount, this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0, this.juice.reset();
      let active = state.zone !== "idle" && (state.progress > 1e-3 || !!state.actionHrid);
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active), this.variant.zone === "labyrinth" && state.labyrinth?.roomType === "treasure" && (this.juice.triggerCompletion({
        anchorX: 240,
        anchorY: 88,
        yieldLabel: "+1!",
        currentCount: 1,
        maxCount: 1,
        enhancingOutcome: "success",
        color: [1, 0.9, 0.34]
      }), this.juice.spawnRadialParticles(240, 148, 28, "spark_gold", "spark_cyan", 48));
    }
    exit() {
      this.juice.reset();
    }
    getFallbackPalette() {
      let v = this.variant;
      return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.runeColor };
    }
    onStateUpdate(state) {
      let sk = state.skilling, active = state.zone !== "idle" && (state.progress > 1e-3 || this.juice.completionTimer > 0 || !!state.actionHrid);
      this.juice.syncProgress(state.progress, sk?.durationSec ?? 0, active);
      let outcome = sk?.enhancingOutcome ?? "none", outcomeFired = this.variant.zone === "enhancing" && outcome !== "none";
      if (state.completionCount > this.lastCompletionCount || outcomeFired) {
        this.lastCompletionCount = state.completionCount;
        let pal = resolveSkillingPalette(
          sk?.tierPalette ?? "standard",
          this.elapsed,
          this.getFallbackPalette(),
          this.variant.zone === "alchemy" ? sk?.alchemyMode : null
        );
        this.juice.triggerCompletion({
          anchorX: 240,
          anchorY: 96,
          yieldLabel: sk?.recentYieldLabel ?? null,
          currentCount: sk?.currentCount ?? state.currentCount ?? 0,
          maxCount: sk?.maxCount ?? state.maxCount ?? 0,
          enhancingOutcome: this.variant.zone === "enhancing" ? outcome : "none",
          enhancingLevel: sk?.enhancingLevel ?? null,
          color: pal.barHighlight
        }), this.juice.spawnRadialParticles(240, 144, outcome === "success" ? 20 : 16, this.variant.sparkFrame, this.variant.secondarySparkFrame, 48);
      } else state.completionCount < this.lastCompletionCount && (this.lastCompletionCount = state.completionCount);
      let dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      dblSeq > this.lastDoubleProgressSeq && (this.lastDoubleProgressSeq = dblSeq, this.juice.triggerDoubleProgress(240, 82), this.juice.spawnRadialParticles(240, 148, 24, "spark_gold", this.variant.sparkFrame, 48));
    }
    update(dtSec) {
      let dt = Math.min(0.05, Math.max(0, dtSec));
      if (this.elapsed += dt, this.juice.update(dt, 0.98), this.ambientTimer += dt, this.ambientTimer >= 0.24) {
        this.ambientTimer = 0;
        let seed = Math.floor(this.elapsed * 13);
        this.juice.addParticle({
          x: 240 + seed * 37 % 44 - 22,
          y: this.variant.zone === "alchemy" ? 166 : 156,
          vx: (seed % 7 - 3) * 3,
          vy: -18 - seed % 14,
          life: 0,
          maxLife: 0.95,
          frame: this.variant.zone === "alchemy" ? "bubble_emerald" : this.variant.sparkFrame
        }, 48);
      }
    }
    render(batcher, _atlas, state, _secondary, extras) {
      let t = this.elapsed, v = this.variant, rawProgress = Math.min(1, Math.max(0, state.progress)), channeling = rawProgress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && !!state.actionHrid;
      this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, channeling);
      let progress = this.juice.getDisplayProgress(), pulse = 0.65 + 0.35 * Math.sin(t * 3.2), pal = resolveSkillingPalette(
        state.skilling?.tierPalette ?? "standard",
        t,
        this.getFallbackPalette(),
        v.zone === "alchemy" ? state.skilling?.alchemyMode : null
      ), cycle = computeActionCycle(progress, t, this.juice.completionTimer, channeling);
      this.juice.observeCycleImpact(cycle) && this.juice.spawnRadialParticles(240, 148, 10, v.sparkFrame, v.secondarySparkFrame, 48);
      let [sx, sy] = this.juice.getScreenShake(t);
      batcher.drawSprite({ frame: "backdrop_sanctum", x: sx, y: sy }), batcher.drawSprite({ frame: "sanctum_floor", x: 240 + sx, y: 202 + sy }), batcher.flushAlpha(), batcher.drawSprite({
        frame: "sanctum_rune_ring",
        x: 240 + sx,
        y: 200 + sy,
        r: pal.primary[0],
        g: pal.primary[1],
        b: pal.primary[2],
        a: 0.45 + 0.25 * Math.sin(t * 2.6) + this.juice.completionTimer * 0.4,
        additive: !0
      }), batcher.flushAdditive();
      let heroX = 178 + sx, heroY = 208 + sy;
      drawSkillingShaderFx(
        batcher,
        t,
        240 + sx,
        202 + sy,
        240 + sx,
        148 + sy,
        heroX + 12,
        heroY - 26,
        1.05 + progress * 0.45 + this.juice.completionTimer * 0.85,
        this.juice.propFlashTimer * 1.6,
        pal,
        1,
        v.zone === "labyrinth" ? 1.15 : 0.75
      );
      let torchFrame = Math.floor(t * 6) % 2 === 0 ? "torch_blue_0" : "torch_blue_1";
      v.zone === "alchemy" ? (batcher.drawSprite({ frame: "shelf_potions", x: 86 + sx, y: 184 + sy }), batcher.drawSprite({ frame: "shelf_potions", x: 394 + sx, y: 184 + sy, flipX: !0 })) : (batcher.drawSprite({ frame: torchFrame, x: 96 + sx, y: 192 + sy }), batcher.drawSprite({ frame: torchFrame, x: 384 + sx, y: 192 + sy, flipX: !0 })), batcher.drawSprite({ frame: "hero_shadow", x: heroX + 2, y: heroY + 2 }), batcher.drawSprite({ frame: "hero_shadow", x: 240 + sx, y: 206 + sy, scaleX: 2, scaleY: 1 });
      let isTreasureRoom = v.zone === "labyrinth" && state.labyrinth?.roomType === "treasure", isDescendRoom = v.zone === "labyrinth" && (state.labyrinth?.roomType === "descend" || state.labyrinth?.roomType === "portal"), propShakeX = this.juice.getPropShakeX(t), flashBoost = this.juice.getPropFlashBoost();
      if (isTreasureRoom) {
        let cx = 240 + sx + propShakeX, cy = 200 + sy;
        batcher.drawRect(cx - 44, cy - 8, 88, 12, 0.14, 0.14, 0.22, 0.96), batcher.drawRect(cx - 36, cy - 14, 72, 7, 0.22, 0.22, 0.34, 0.96), batcher.drawRect(cx - 36, cy - 14, 72, 2, 0.96, 0.8, 0.3, 0.85), batcher.drawRect(cx - 24, cy - 36, 48, 22, 0.42, 0.22, 0.1, 1), batcher.drawRect(cx - 24, cy - 36, 48, 3, 0.98, 0.82, 0.28, 1), batcher.drawRect(cx - 24, cy - 17, 48, 3, 0.98, 0.82, 0.28, 1), batcher.drawRect(cx - 24, cy - 36, 3, 22, 0.98, 0.82, 0.28, 1), batcher.drawRect(cx + 21, cy - 36, 3, 22, 0.98, 0.82, 0.28, 1), batcher.drawRect(cx - 24, cy - 52, 48, 12, 0.34, 0.17, 0.08, 1), batcher.drawRect(cx - 24, cy - 52, 48, 3, 0.98, 0.84, 0.34, 1), batcher.drawRect(cx - 20, cy - 41, 40, 7, 1, 0.9, 0.4, 0.95), batcher.drawRect(cx - 4, cy - 34, 8, 9, 1, 0.86, 0.32, 1), batcher.drawRect(cx - 2, cy - 32, 4, 4, 0.34, 0.98, 0.92, 1);
        let pillarPulse = 0.72 + 0.28 * Math.sin(t * 5.2);
        batcher.drawRect(cx - 22, cy - 140, 44, 108, 1, 0.84, 0.26, 0.18 * pillarPulse, !0), batcher.drawRect(cx - 10, cy - 148, 20, 114, 1, 0.94, 0.54, 0.28 * pillarPulse, !0);
        for (let i = 0; i < 8; i++) {
          let lx = cx - 34 + (i * 19 + Math.floor(t * 14)) % 68, ly = cy - 118 + (i * 23 + Math.floor(t * 36)) % 88;
          batcher.drawRect(lx, ly, 3, 3, 1, 0.92, 0.36, 0.92, !0);
        }
      } else if (batcher.drawSprite({
        frame: v.centerProp,
        x: 240 + sx + propShakeX,
        y: v.centerPropY + sy,
        r: flashBoost,
        g: flashBoost,
        b: flashBoost
      }), isDescendRoom) {
        let cx = 240 + sx, cy = 204 + sy;
        for (let step = 0; step < 4; step++) {
          let sw = 62 - step * 12, syStep = cy - 6 + step * 4;
          batcher.drawRect(cx - Math.floor(sw / 2), syStep, sw, 3, 0.12 + step * 0.04, 0.2 + step * 0.08, 0.34 + step * 0.1, 0.92);
        }
        let swirl = 0.65 + 0.35 * Math.sin(t * 4.4);
        batcher.drawRect(cx - 26, cy - 2, 52, 8, 0.2, 0.82, 1, 0.32 * swirl, !0), batcher.drawRect(cx - 14, cy, 28, 4, 0.68, 0.98, 1, 0.62 * swirl, !0);
      }
      let bobY = v.zone === "enhancing" ? Math.round(Math.sin(t * 3.4) * 4 - progress * 8) : 0;
      if (v.zone === "enhancing") {
        let boost = this.juice.completionTimer > 0 ? 1.38 : 1 + progress * 0.2, mix = (state.skilling?.tierPalette ?? "standard") === "standard" ? 0 : 0.34;
        batcher.drawSprite({
          frame: Math.floor(t * 4.5) % 2 === 0 ? "item_levitate_0" : "item_levitate_1",
          x: 240 + sx + propShakeX,
          y: 122 + sy + bobY,
          r: (1 - mix + pal.tint[0] * mix) * boost,
          g: (1 - mix + pal.tint[1] * mix) * boost,
          b: (1 - mix + pal.tint[2] * mix) * boost
        });
      }
      let capeFrame = Math.floor(t * 5) % 2 === 0 ? "hero_cape_0" : "hero_cape_1", bodyFrame = channeling ? v.heroToolPrefix ? `${v.heroToolPrefix}_${cycle.frameIndex}` : Math.floor(t * 4) % 2 === 0 ? "hero_work_0" : "hero_work_1" : Math.floor(t * 2.2) % 2 === 0 ? "hero_idle_0" : "hero_idle_1";
      if (batcher.drawSprite({ frame: capeFrame, x: heroX + cycle.lungeX, y: heroY }), batcher.drawSprite({ frame: bodyFrame, x: heroX + cycle.lungeX, y: heroY }), drawSkillingProgressBar(batcher, progress, pal), drawLabyrinthRoomOverlay(batcher, t, state.labyrinth, this.juice.doubleBurstTimer), this.juice.renderPopups(batcher), batcher.flushAlpha(), channeling) {
        let startX = heroX + 18 + cycle.lungeX, startY = heroY - 34, endX = 240 + sx + propShakeX, endY = v.zone === "enhancing" ? 124 + sy + bobY : v.zone === "alchemy" ? 162 + sy : 148 + sy, midX = (startX + endX) * 0.5, midY = Math.min(startY, endY) - 10 + Math.sin(t * 14) * 3, arcSteps = 9;
        for (let i = 0; i <= arcSteps; i++) {
          let u = i / arcSteps, inv = 1 - u, bx = inv * inv * startX + 2 * inv * u * midX + u * u * endX, by = inv * inv * startY + 2 * inv * u * midY + u * u * endY, jitter = i === 0 || i === arcSteps ? 0 : Math.sin(t * 28 + i * 1.9) * 3, s = 0.72 + Math.sin(u * Math.PI) * 0.45 + (cycle.isImpactFrame ? 0.22 : 0);
          batcher.drawSprite({
            frame: i % 2 === 0 ? v.sparkFrame : v.secondarySparkFrame,
            x: Math.round(bx),
            y: Math.round(by + jitter),
            scaleX: s,
            scaleY: s,
            r: Math.min(1, pal.barHighlight[0] * 1.15),
            g: Math.min(1, pal.barHighlight[1] * 1.15),
            b: Math.min(1, pal.barHighlight[2] * 1.15),
            a: 0.72 + 0.28 * pulse,
            additive: !0
          });
        }
      }
      v.zone === "enhancing" && (this.juice.completionTimer > 0 || progress > 0.72) && batcher.drawSprite({
        frame: Math.floor(t * 14) % 2 === 0 ? "lightning_arc_0" : "lightning_arc_1",
        x: 240 + sx,
        y: 122 + sy,
        a: this.juice.completionTimer > 0 ? 0.95 : 0.45 * pulse,
        additive: !0
      }), this.juice.renderBurst(batcher, 240 + sx, 146 + sy, pal.tint, extras), this.juice.renderParticles(batcher, pal.tint, sx, sy), batcher.flushAdditive();
    }
  };

  // src/scenes/ability-vfx.ts
  var ALL_VFX_ARCHETYPES = Object.freeze([
    "vine_snare",
    "slash_flurry",
    "projectile_volley",
    "sky_fall",
    "breath_beam",
    "shockwave_aoe",
    "heal_aura",
    "curse_mark"
  ]), ALL_VFX_FLIPBOOKS = Object.freeze([
    "vfx_vine_eruption",
    "vfx_toxic_bloom",
    "vfx_crescent_slash",
    "vfx_lightning_rift",
    "vfx_void_vortex",
    "vfx_fire_blast",
    "vfx_frost_nova",
    "vfx_heal_pillar",
    "vfx_meteor_impact",
    "vfx_dragon_beam",
    "vfx_arrow_barrage",
    "vfx_hit_spark"
  ]), DOMAIN_DIM_COOLDOWN_SEC = 3, DOMAIN_DIM_DURATION_SEC = 0.12, IMPACT_FLASH_DURATION_SEC = 0.03, HEAVY_CRIT_DAMAGE_THRESHOLD = 800, VFX_FLIPBOOK_META = Object.freeze({
    vfx_vine_eruption: { frameCount: 8, fps: 12 },
    vfx_toxic_bloom: { frameCount: 8, fps: 12 },
    vfx_crescent_slash: { frameCount: 8, fps: 16 },
    vfx_lightning_rift: { frameCount: 8, fps: 15 },
    vfx_void_vortex: { frameCount: 10, fps: 14 },
    vfx_fire_blast: { frameCount: 8, fps: 14 },
    vfx_frost_nova: { frameCount: 8, fps: 14 },
    vfx_heal_pillar: { frameCount: 8, fps: 12 },
    vfx_meteor_impact: { frameCount: 8, fps: 12 },
    vfx_dragon_beam: { frameCount: 8, fps: 14 },
    vfx_arrow_barrage: { frameCount: 8, fps: 14 },
    vfx_hit_spark: { frameCount: 6, fps: 16 }
  }), BOLD_AOE_FLIPBOOKS = /* @__PURE__ */ new Set([
    "vfx_crescent_slash",
    "vfx_void_vortex",
    "vfx_meteor_impact",
    "vfx_lightning_rift"
  ]);
  function getFlipbookRenderScale(flipbook, tier, isCrit = !1) {
    return flipbook === "vfx_hit_spark" ? isCrit ? 1.5 : 1.25 : tier >= 3 ? isCrit ? 2 : 1.85 : BOLD_AOE_FLIPBOOKS.has(flipbook) ? isCrit ? 1.95 : 1.8 : isCrit ? 1.65 : 1.5;
  }
  function getTravelBeamPalette(combatStyle, fallbackSpec) {
    switch (combatStyle) {
      case "magic_nature":
        return { outer: [0.18, 0.98, 0.44], core: [0.92, 1, 0.94] };
      case "magic_fire":
        return { outer: [1, 0.46, 0.14], core: [1, 0.96, 0.8] };
      case "magic_water":
        return { outer: [0.2, 0.84, 1], core: [0.92, 0.99, 1] };
      case "ranged":
        return { outer: [1, 0.86, 0.34], core: [1, 1, 0.96] };
      default:
        return {
          outer: fallbackSpec?.primary ?? [0.24, 0.92, 0.54],
          core: [1, 1, 0.96]
        };
    }
  }
  function makeSpec(archetype, flipbook, tier, primary, secondary, duration, selfTarget = !1) {
    let meta = VFX_FLIPBOOK_META[flipbook];
    return {
      archetype,
      flipbook,
      frameCount: meta.frameCount,
      fps: meta.fps,
      tier,
      selfTarget,
      primary,
      secondary,
      duration
    };
  }
  var ABILITY_VFX_RULES = [
    // 1. vfx_vine_eruption (Nature Entangle / Nature's Veil / Thorns)
    {
      pattern: /(?:entangle|vine|root|thorn|natures?[_ ]?veil|缠绕|荆棘|藤蔓|根须|自然之幕)/i,
      spec: makeSpec("vine_snare", "vfx_vine_eruption", 2, [0.18, 0.88, 0.42], [0.64, 1, 0.48], 1.05)
    },
    // 2. vfx_toxic_bloom (Toxic Pollen / Poison / Venom)
    {
      pattern: /(?:toxic[_ ]?pollen|toxic|poison|venom|spore|毒粉|中毒|剧毒|毒孢)/i,
      spec: makeSpec("curse_mark", "vfx_toxic_bloom", 2, [0.64, 0.24, 0.92], [0.56, 1, 0.24], 1.02)
    },
    // 3. vfx_heal_pillar (Quick Aid / Heal / Group Heal / Shield / Speed Aura / Buffs)
    {
      pattern: /(?:quick[_ ]?aid|快速治疗术|heal|mend|revive|shield(?![_ ]*bash)|speed[_ ]?aura|速度光环|aura|toughness|frenzy|precision|berserk|elusiveness|spike[_ ]?shell|elemental[_ ]?affinity|arcane[_ ]?reflection|治疗|群体治疗|复苏|复活|护盾|光环|增益|坚韧|狂暴|精准)/i,
      spec: makeSpec("heal_aura", "vfx_heal_pillar", 2, [0.24, 0.94, 0.62], [1, 0.92, 0.56], 0.98, !0)
    },
    // 4. vfx_meteor_impact (Meteor Shower / Earthquake / Stomp)
    {
      pattern: /(?:meteor[_ ]?shower|meteor|流星雨|流星)/i,
      spec: makeSpec("sky_fall", "vfx_meteor_impact", 3, [1, 0.52, 0.16], [1, 0.92, 0.44], 1.15)
    },
    {
      pattern: /(?:earthquake|地震)/i,
      spec: makeSpec("shockwave_aoe", "vfx_meteor_impact", 3, [0.96, 0.48, 0.18], [1, 0.86, 0.42], 1.12)
    },
    {
      pattern: /(?:stomp|tremor|slam|践踏|震荡|重踏)/i,
      spec: makeSpec("shockwave_aoe", "vfx_meteor_impact", 2, [0.96, 0.56, 0.22], [1, 0.88, 0.52], 0.92)
    },
    // 5. vfx_lightning_rift (Smite / Lightning / Thunder)
    {
      pattern: /(?:smite|lightning|thunder|雷击|闪电|天罚|落雷)/i,
      spec: makeSpec("sky_fall", "vfx_lightning_rift", 2, [0.28, 0.78, 1], [0.94, 0.98, 1], 0.92)
    },
    // 6. vfx_dragon_beam (Dragonbreath / Beam / Laser)
    {
      pattern: /(?:dragon[_ ]?breath|龙息)/i,
      spec: makeSpec("breath_beam", "vfx_dragon_beam", 3, [0.98, 0.36, 0.2], [1, 0.92, 0.52], 1.12)
    },
    {
      pattern: /(?:breath|beam|laser|ray|吐息|射线|激光)/i,
      spec: makeSpec("breath_beam", "vfx_dragon_beam", 2, [0.96, 0.44, 0.24], [1, 0.9, 0.54], 0.96)
    },
    // 7. vfx_frost_nova (Blizzard / Frost Nova / Water Strike / Ice Spear)
    {
      pattern: /(?:blizzard|暴风雪)/i,
      spec: makeSpec("sky_fall", "vfx_frost_nova", 3, [0.26, 0.76, 1], [0.84, 0.98, 1], 1.1)
    },
    {
      pattern: /(?:frost[_ ]?nova|nova|冰霜新星|新星)/i,
      spec: makeSpec("shockwave_aoe", "vfx_frost_nova", 2, [0.26, 0.78, 1], [0.86, 0.98, 1], 0.94)
    },
    {
      pattern: /(?:water[_ ]?strike|aqua|ice[_ ]?spear|frost|水击|水流|冰箭|冰枪)/i,
      spec: makeSpec("projectile_volley", "vfx_frost_nova", 2, [0.24, 0.78, 1], [0.8, 0.98, 1], 0.9)
    },
    // 8. vfx_fire_blast (Firestorm / Fireball / Flame)
    {
      pattern: /(?:firestorm|火焰风暴|火雨)/i,
      spec: makeSpec("projectile_volley", "vfx_fire_blast", 3, [1, 0.44, 0.14], [1, 0.92, 0.42], 1.08)
    },
    {
      pattern: /(?:fireball|flame|火球|烈焰)/i,
      spec: makeSpec("projectile_volley", "vfx_fire_blast", 2, [1, 0.48, 0.16], [1, 0.9, 0.44], 0.9)
    },
    // 9. vfx_arrow_barrage (Rain of Arrows / Quick Shot / Volley)
    {
      pattern: /(?:rain[_ ]?of[_ ]?arrows|arrow|volley|quick[_ ]?shot|steady[_ ]?shot|bolt|箭雨|齐射|速射|魔弹)/i,
      spec: makeSpec("projectile_volley", "vfx_arrow_barrage", 2, [0.36, 0.78, 1], [1, 0.9, 0.42], 0.94)
    },
    // 10. vfx_void_vortex (Starfall / Void / Shadow / Boss Ultimates & Curse/Stun)
    {
      pattern: /(?:starfall|void|shadow|abyss|singularity|星陨|虚空|暗影|深渊)/i,
      spec: makeSpec("curse_mark", "vfx_void_vortex", 3, [0.76, 0.22, 0.92], [0.22, 0.86, 0.96], 1.15)
    },
    {
      pattern: /(?:bleed|stun|silence|weaken|curse|crippling|puncture|smoke[_ ]?bomb|penetrating|流血|眩晕|沉默|虚弱|诅咒|致残|破甲)/i,
      spec: makeSpec("curse_mark", "vfx_void_vortex", 2, [0.76, 0.26, 0.92], [0.28, 0.84, 0.96], 0.98)
    },
    // 11. vfx_crescent_slash (Cleave / Whirlwind / Shield Bash / Melee)
    {
      pattern: /(?:cleave|whirlwind|shield[_ ]?bash|bash|scratch|poke|impale|maim|sweep|taunt|provoke|revenge|重击|顺劈|旋风斩|盾击|突刺|横扫|挑衅|复仇|劈砍)/i,
      spec: makeSpec("slash_flurry", "vfx_crescent_slash", 2, [0.22, 0.76, 1], [0.92, 0.98, 1], 0.88)
    },
    // 12. vfx_hit_spark (Auto-attack / Impact spark)
    {
      pattern: /(?:hit[_ ]?spark|auto[_ ]?attack|impact|自动攻击|普通攻击)/i,
      spec: makeSpec("slash_flurry", "vfx_hit_spark", 1, [1, 0.84, 0.28], [1, 0.98, 0.84], 0.4)
    }
  ];
  function classifyAbilityVfx(abilityNameOrHrid) {
    let raw = (abilityNameOrHrid ?? "").trim();
    if (!raw)
      return makeSpec("slash_flurry", "vfx_crescent_slash", 2, [0.22, 0.76, 1], [0.92, 0.98, 1], 0.88);
    for (let rule of ABILITY_VFX_RULES)
      if (rule.pattern.test(raw))
        return rule.spec;
    return makeSpec("slash_flurry", "vfx_crescent_slash", 2, [0.22, 0.76, 1], [0.92, 0.98, 1], 0.88);
  }
  var AbilityVfxEngine = class {
    nextId = 1;
    active = [];
    domainDimTimer = 0;
    domainDimCooldown = 0;
    impactFlashTimer = 0;
    clear() {
      this.active.length = 0, this.domainDimTimer = 0, this.domainDimCooldown = 0, this.impactFlashTimer = 0;
    }
    getActiveCount() {
      return this.active.length;
    }
    getActive() {
      return this.active;
    }
    getDomainDimCooldown() {
      return this.domainDimCooldown;
    }
    getDomainDimAlpha() {
      if (this.domainDimTimer <= 0) return 0;
      let u = Math.min(1, this.domainDimTimer / DOMAIN_DIM_DURATION_SEC);
      return Number((0.35 * u).toFixed(3));
    }
    getImpactFlashAlpha() {
      return this.impactFlashTimer <= 0 ? 0 : Math.min(1, this.impactFlashTimer / IMPACT_FLASH_DURATION_SEC);
    }
    /**
     * Cooldown-gated (>= 3.0s global cooldown) Tier 3 Domain Dimming trigger.
     * Returns true if Domain Dimming fired, false if blocked by tier or cooldown.
     */
    tryTriggerDomainDim(tier, isHeavyCrit = !1) {
      return tier < 3 && !isHeavyCrit || this.domainDimCooldown > 0 ? !1 : (this.domainDimTimer = DOMAIN_DIM_DURATION_SEC, this.domainDimCooldown = DOMAIN_DIM_COOLDOWN_SEC, this.impactFlashTimer = IMPACT_FLASH_DURATION_SEC, !0);
    }
    spawn(opts) {
      let spec = classifyAbilityVfx(opts.abilityName), targetX = spec.selfTarget ? opts.fromX : opts.toX, targetY = spec.selfTarget ? opts.fromY : opts.toY, isHeavyCrit = !!(opts.isCrit || opts.amount !== void 0 && opts.amount >= HEAVY_CRIT_DAMAGE_THRESHOLD), inst = {
        id: this.nextId++,
        spec,
        fromX: Math.round(opts.fromX),
        fromY: Math.round(opts.fromY),
        toX: Math.round(targetX),
        toY: Math.round(targetY),
        isAlly: opts.isAlly,
        targetId: opts.targetId,
        isCrit: isHeavyCrit,
        combatStyle: opts.combatStyle,
        isSecondary: !!opts.isSecondary,
        life: 0,
        impactFired: spec.flipbook === "vfx_hit_spark" || !!opts.isSecondary
      };
      if (this.active.push(inst), this.active.length > 28 && this.active.splice(0, this.active.length - 28), (spec.tier === 3 || isHeavyCrit) && this.tryTriggerDomainDim(spec.tier, isHeavyCrit), isHeavyCrit && !opts.isSecondary && !spec.selfTarget && spec.flipbook !== "vfx_hit_spark") {
        let preferSlash = spec.flipbook === "vfx_lightning_rift" || opts.combatStyle === "slash" || opts.combatStyle === "smash" || opts.combatStyle === "stab";
        this.spawnCritFollowUp({
          fromX: opts.fromX,
          fromY: opts.fromY,
          toX: targetX,
          toY: targetY,
          isAlly: opts.isAlly,
          targetId: opts.targetId,
          combatStyle: opts.combatStyle,
          preferSlash
        });
      }
      return inst;
    }
    /**
     * Layers a bold Tier 3 secondary burst (`vfx_lightning_rift` or `vfx_crescent_slash`)
     * + cooldown-gated Domain Dimming whenever a heavy crit (isCrit or damage >= 800) lands.
     */
    spawnCritFollowUp(opts) {
      let useSlash = opts.preferSlash ?? (opts.combatStyle === "slash" || opts.combatStyle === "smash" || opts.combatStyle === "stab"), spec = makeSpec(
        useSlash ? "slash_flurry" : "sky_fall",
        useSlash ? "vfx_crescent_slash" : "vfx_lightning_rift",
        3,
        useSlash ? [0.22, 0.76, 1] : [0.28, 0.8, 1],
        [0.96, 0.99, 1],
        0.92
      ), inst = {
        id: this.nextId++,
        spec,
        fromX: Math.round(opts.fromX),
        fromY: Math.round(opts.fromY),
        toX: Math.round(opts.toX),
        toY: Math.round(opts.toY),
        isAlly: opts.isAlly,
        targetId: opts.targetId,
        isCrit: !0,
        combatStyle: opts.combatStyle,
        isSecondary: !0,
        life: 0,
        impactFired: !0
      };
      return this.active.push(inst), this.active.length > 28 && this.active.splice(0, this.active.length - 28), this.tryTriggerDomainDim(3, !0), inst;
    }
    spawnHitSpark(x, y, isAlly = !0, isCrit = !1) {
      let spec = makeSpec(
        "slash_flurry",
        "vfx_hit_spark",
        1,
        [1, 0.84, 0.28],
        [1, 0.98, 0.84],
        0.4
      ), inst = {
        id: this.nextId++,
        spec,
        fromX: Math.round(x),
        fromY: Math.round(y),
        toX: Math.round(x),
        toY: Math.round(y),
        isAlly,
        isCrit,
        life: 0,
        impactFired: !0
      };
      return this.active.push(inst), this.active.length > 28 && this.active.splice(0, this.active.length - 28), inst;
    }
    update(dtSec, onImpact) {
      let dt = Math.max(0, dtSec);
      this.domainDimTimer = Math.max(0, this.domainDimTimer - dt), this.domainDimCooldown = Math.max(0, this.domainDimCooldown - dt), this.impactFlashTimer = Math.max(0, this.impactFlashTimer - dt);
      let spawnedSparks = [];
      for (let i = this.active.length - 1; i >= 0; i--) {
        let fx = this.active[i];
        fx.life += dt;
        let p = fx.life / fx.spec.duration;
        !fx.impactFired && p >= 0.34 && (fx.impactFired = !0, !fx.spec.selfTarget && fx.life < fx.spec.duration && spawnedSparks.push({ x: fx.toX, y: fx.toY - 22, isAlly: fx.isAlly }), onImpact?.({
          vfx: fx,
          x: fx.toX,
          y: fx.toY - 22,
          targetId: fx.targetId,
          tier: fx.spec.tier,
          isCrit: !!fx.isCrit
        })), fx.life >= fx.spec.duration && this.active.splice(i, 1);
      }
      for (let sp of spawnedSparks)
        this.spawnHitSpark(sp.x, sp.y, sp.isAlly);
    }
    /**
     * Renders cooldown-gated Tier 3 Domain Dimming vignette + 1-frame high-contrast Impact Flash.
     * Must be called while an atlas containing `white_px` (e.g. boss-arena) is bound.
     */
    renderDomainDim(batcher) {
      let dimAlpha = this.getDomainDimAlpha();
      dimAlpha > 0.01 && batcher.drawRect(0, 0, 480, 270, 0.02, 0.02, 0.06, dimAlpha, !1);
      let flashAlpha = this.getImpactFlashAlpha();
      flashAlpha > 0.01 && batcher.drawRect(
        0,
        0,
        480,
        270,
        0.96,
        0.96,
        1,
        flashAlpha * 0.22,
        !0
      );
    }
    /**
     * Renders Stage 1 (Staff-Tip Cast Burst + Vivid Caster-to-Target Energy Beam / Arc Trail, 0–35%)
     * and Stage 4 (Aftermath ground scorch/rune/vine residue, 75–100%).
     * Must be called while an atlas containing `white_px` is bound.
     */
    renderStageChargeAndAftermath(batcher, shakeX, shakeY) {
      for (let fx of this.active) {
        if (fx.spec.flipbook === "vfx_hit_spark" || fx.isSecondary) continue;
        let p = Math.min(1, Math.max(0, fx.life / fx.spec.duration)), [pr, pg, pb] = fx.spec.primary, [sr, sg, sb] = fx.spec.secondary, beamPal = getTravelBeamPalette(fx.combatStyle, fx.spec), [or, og, ob] = beamPal.outer, [cr, cg, cb] = beamPal.core, castX = Math.round(fx.fromX + (fx.isAlly ? 14 : -14) + shakeX), castY = Math.round(fx.fromY - 34 + shakeY);
        if (p <= 0.32) {
          let u = Math.sin(p / 0.32 * Math.PI), arm = Math.max(4, Math.round(11 * u));
          batcher.drawRect(castX - 4, castY - 4, 8, 8, or * 0.14, og * 0.14, ob * 0.14, 0.72 * u, !1), batcher.drawRect(castX - arm, castY - 2, arm * 2 + 1, 4, or, og, ob, 0.95 * u, !0), batcher.drawRect(castX - 2, castY - arm, 4, arm * 2 + 1, or, og, ob, 0.95 * u, !0), batcher.drawRect(castX - Math.round(arm * 0.65), castY - 1, Math.round(arm * 1.3) + 1, 2, cr, cg, cb, u, !0), batcher.drawRect(castX - 1, castY - Math.round(arm * 0.65), 2, Math.round(arm * 1.3) + 1, cr, cg, cb, u, !0), batcher.drawRect(castX - 3, castY - 3, 6, 6, 1, 1, 1, u, !0);
        }
        let dist = Math.hypot(fx.toX - fx.fromX, fx.toY - fx.fromY);
        if (p <= 0.35 && !fx.spec.selfTarget && fx.spec.flipbook !== "vfx_dragon_beam" && dist >= 20) {
          let targetX = Math.round(fx.toX + shakeX), targetY = Math.round(fx.toY - 22 + shakeY), headU = Math.min(1, p / 0.28), tailU = Math.max(0, headU - 0.68), fade = p <= 0.27 ? 1 : Math.max(0, (0.35 - p) / 0.08), isNature = fx.combatStyle === "magic_nature" || fx.spec.flipbook === "vfx_vine_eruption", segments = 16;
          for (let i = 0; i <= segments; i++) {
            let frac = i / segments, s = tailU + (headU - tailU) * frac, arcLift = Math.sin(s * Math.PI) * (isNature ? 13 : 9) + (isNature ? Math.sin(s * 14 + p * 26) * 2.5 : 0), bx = Math.round(castX + (targetX - castX) * s), by = Math.round(castY + (targetY - castY) * s - arcLift), thickness = frac > 0.72 ? 6 : frac > 0.35 ? 5 : 4, halfT = Math.floor(thickness / 2);
            batcher.drawRect(
              bx - halfT - 1,
              by - halfT - 1,
              thickness + 2,
              thickness + 2,
              or * 0.14,
              og * 0.14,
              ob * 0.14,
              0.7 * fade * (0.4 + 0.6 * frac),
              !1
            ), batcher.drawRect(
              bx - halfT,
              by - halfT,
              thickness,
              thickness,
              or,
              og,
              ob,
              0.94 * fade * (0.45 + 0.55 * frac),
              !0
            ), batcher.drawRect(
              bx - 1,
              by - 1,
              2,
              2,
              cr,
              cg,
              cb,
              0.98 * fade * (0.55 + 0.45 * frac),
              !0
            );
          }
          let hArc = Math.sin(headU * Math.PI) * (isNature ? 13 : 9) + (isNature ? Math.sin(headU * 14 + p * 26) * 2.5 : 0), hx = Math.round(castX + (targetX - castX) * headU), hy = Math.round(castY + (targetY - castY) * headU - hArc);
          batcher.drawRect(hx - 5, hy - 4, 10, 8, or, og, ob, 0.95 * fade, !0), batcher.drawRect(hx - 3, hy - 2, 6, 4, 1, 1, 1, fade, !0);
        }
        if (p >= 0.74) {
          let fade = Math.max(0, (1 - p) / 0.26), gx = Math.round(fx.toX + shakeX), gy = Math.round(fx.toY + 1 + shakeY), w = Math.round(36 * (0.6 + 0.4 * fade));
          batcher.drawRect(gx - Math.floor(w / 2), gy - 2, w, 4, pr * 0.45, pg * 0.45, pb * 0.45, 0.55 * fade, !1), batcher.drawRect(gx - Math.floor(w / 3), gy - 1, Math.floor(w * 2 / 3), 2, sr, sg, sb, 0.65 * fade, !0);
        }
      }
    }
    /**
     * Renders Stage 2 (Active Flipbook, 12–94%; 0–100% for vfx_hit_spark) from `vfx-flipbooks` atlas
     * at bold GL_NEAREST scale (1.5x Tier 2, 1.8x–2.0x Tier 3 / heavy rift) using Dual-Pass Rendering:
     *   - Pass 1 (Alpha blend): dark-outlined flipbook sprite (full readability on any background)
     *   - Pass 2 (Additive blend): luminous core echo for punch
     * Must be called while the `vfx-flipbooks` atlas is bound on `batcher`.
     */
    renderFlipbooks(batcher, vfxAtlas, shakeX, shakeY) {
      let frames = vfxAtlas.manifest.frames;
      for (let fx of this.active) {
        let p = Math.min(1, Math.max(0, fx.life / fx.spec.duration)), isSpark = fx.spec.flipbook === "vfx_hit_spark", startP = isSpark || fx.isSecondary ? 0 : 0.12, endP = isSpark ? 1 : 0.95;
        if (p < startP || p > endP) continue;
        let localP = (p - startP) / (endP - startP), curvedP = localP < 0.65 ? Math.pow(localP / 0.65, 0.85) * 0.62 : 0.62 + (localP - 0.65) / 0.35 * 0.38, frameIdx = Math.min(
          fx.spec.frameCount - 1,
          Math.max(0, Math.floor(curvedP * fx.spec.frameCount))
        ), frameName = `${fx.spec.flipbook}_${frameIdx}`;
        if (!frames[frameName]) continue;
        let isBeam = fx.spec.flipbook === "vfx_dragon_beam", drawX = Math.round((isBeam ? fx.fromX + (fx.toX >= fx.fromX ? 12 : -12) : fx.toX) + shakeX), drawY = Math.round((isBeam ? fx.fromY - 24 : fx.toY) + shakeY), flipX = fx.toX < fx.fromX && (isBeam || fx.spec.flipbook === "vfx_crescent_slash" || fx.spec.flipbook === "vfx_arrow_barrage"), scale = getFlipbookRenderScale(fx.spec.flipbook, fx.spec.tier, !!fx.isCrit);
        batcher.drawSprite({
          frame: frameName,
          x: drawX,
          y: drawY,
          scaleX: scale,
          scaleY: scale,
          flipX,
          r: 1,
          g: 1,
          b: 1,
          a: 1,
          additive: !1
        });
        let [pr, pg, pb] = fx.spec.primary;
        batcher.drawSprite({
          frame: frameName,
          x: drawX,
          y: drawY,
          scaleX: scale,
          scaleY: scale,
          flipX,
          r: 0.68 + pr * 0.32,
          g: 0.68 + pg * 0.32,
          b: 0.68 + pb * 0.32,
          a: isSpark ? 0.52 : fx.isCrit ? 0.45 : 0.38,
          additive: !0
        });
      }
    }
    /**
     * Backward-compatible fallback render if called without a bound `vfx-flipbooks` atlas.
     */
    render(batcher, shakeX, shakeY) {
      this.renderStageChargeAndAftermath(batcher, shakeX, shakeY);
    }
  };

  // src/scenes/boss-arena.ts
  function getHeroSpritePrefixForStyle(style) {
    switch (style) {
      case "magic_fire":
      case "magic_water":
      case "magic_nature":
        return "hero_magic";
      case "ranged":
        return "hero_ranged";
      case "smash":
        return "hero_smash";
      case "stab":
        return "hero_stab";
      case "slash":
      default:
        return "player_body";
    }
  }
  function getBackdropFrameForArchetype(archetype) {
    switch (archetype) {
      case "cavern":
        return "backdrop_cavern";
      case "outdoor":
        return "backdrop_outdoor";
      case "volcanic_abyss":
        return "backdrop_volcanic";
      case "astral_arena":
      default:
        return "backdrop_void";
    }
  }
  function buildActorUiExclusionBoxes(allySlots, enemySlots) {
    let boxes = [];
    for (let slot of [...allySlots, ...enemySlots])
      boxes.push({
        x0: slot.x - 46,
        y0: slot.y - 76,
        x1: slot.x + 46,
        y1: slot.y - 34
      });
    return boxes;
  }
  function resolveFloatingTextPosition(opts) {
    let halfW = Math.ceil(opts.text.length * 6 * opts.scale / 2) + 3, height = 9 * opts.scale + 4, overlapsAny = (cx, cy) => {
      let x0 = cx - halfW, x1 = cx + halfW, y0 = cy - 2, y1 = cy + height;
      for (let box of opts.exclusionBoxes)
        if (x0 < box.x1 && x1 > box.x0 && y0 < box.y1 && y1 > box.y0)
          return !0;
      for (let other of opts.existing) {
        let oHalfW = Math.ceil(other.text.length * 6 * other.scale / 2) + 3, oH = 9 * other.scale + 4;
        if (x0 < other.x + oHalfW && x1 > other.x - oHalfW && y0 < other.y + oH && y1 > other.y - 2)
          return !0;
      }
      return !1;
    }, corridorX = 238, candidateXs = [
      corridorX,
      corridorX - 10,
      corridorX + 10,
      Math.max(54, Math.min(426, Math.round(opts.preferX)))
    ], candidateYs = [
      Math.max(42, Math.min(138, Math.round(opts.preferY))),
      92,
      76,
      108,
      60,
      124,
      46,
      140,
      34,
      154
    ];
    for (let cy of candidateYs)
      for (let cx of candidateXs)
        if (!overlapsAny(cx, cy))
          return { x: cx, y: cy };
    return {
      x: corridorX,
      y: Math.max(36, 62 + opts.existing.length % 5 * 15)
    };
  }
  var ALL_COMBAT_STYLES = Object.freeze([
    "stab",
    "slash",
    "smash",
    "ranged",
    "magic_fire",
    "magic_water",
    "magic_nature"
  ]), ALLY_FORMATIONS = [
    [{ x: 152, y: 192 }],
    [
      { x: 158, y: 168 },
      { x: 132, y: 206 }
    ],
    [
      { x: 162, y: 158 },
      { x: 118, y: 186 },
      { x: 156, y: 216 }
    ],
    [
      { x: 166, y: 150 },
      { x: 116, y: 172 },
      { x: 162, y: 196 },
      { x: 114, y: 218 }
    ],
    [
      { x: 168, y: 146 },
      { x: 116, y: 164 },
      { x: 164, y: 184 },
      { x: 114, y: 204 },
      { x: 160, y: 222 }
    ]
  ], ENEMY_FORMATIONS = [
    [{ x: 326, y: 188 }],
    [
      { x: 322, y: 166 },
      { x: 350, y: 206 }
    ],
    [
      { x: 316, y: 152 },
      { x: 368, y: 186 },
      { x: 320, y: 222 }
    ],
    [
      { x: 314, y: 150 },
      { x: 364, y: 172 },
      { x: 318, y: 196 },
      { x: 366, y: 218 }
    ],
    [
      { x: 312, y: 146 },
      { x: 364, y: 164 },
      { x: 318, y: 184 },
      { x: 366, y: 204 },
      { x: 322, y: 222 }
    ]
  ], ALLY_CAPE_TINTS = [
    [1, 0.96, 0.92],
    [0.64, 0.96, 1],
    [0.66, 1, 0.72],
    [1, 0.76, 0.92],
    [1, 0.88, 0.56]
  ];
  function computeFormationSlots(count, side) {
    let clamped = Math.max(1, Math.min(5, Math.floor(count)));
    return side === "ally" ? ALLY_FORMATIONS[clamped - 1] : ENEMY_FORMATIONS[clamped - 1];
  }
  function sortEntitiesByY(entities) {
    return [...entities].sort((a, b) => a.footY - b.footY);
  }
  function getWeaponFrameForTier(tier) {
    switch (tier) {
      case "radiant":
        return "weapon_radiant";
      case "celestial":
        return "weapon_celestial";
      case "holy":
        return "weapon_holy";
      case "novice":
      default:
        return "weapon_novice";
    }
  }
  function getWeaponGlowColor(tier) {
    switch (tier) {
      case "radiant":
        return [1, 0.84, 0.34];
      case "celestial":
        return [0.32, 0.86, 1];
      case "holy":
        return [1, 0.78, 0.42];
      case "novice":
      default:
        return [0.68, 0.76, 0.92];
    }
  }
  function getStyleProjectileColor(style) {
    switch (style) {
      case "magic_fire":
        return [1, 0.48, 0.18];
      case "magic_water":
        return [0.28, 0.82, 1];
      case "magic_nature":
        return [0.28, 0.96, 0.48];
      case "ranged":
      default:
        return [0.96, 0.88, 0.62];
    }
  }
  function isAutoAttackName(name) {
    return name ? /^(?:auto[_ ]?attack|自动攻击|普通攻击)$/i.test(name.trim()) : !0;
  }
  function formatDamageGlyphString(event) {
    let amt = Math.max(0, Math.round(event.amount));
    return event.source === "player" && event.isCrit ? `CRIT ${amt}!` : `-${amt}`;
  }
  var BossArenaScene = class {
    atlasId = "boss-arena";
    elapsed = 0;
    hitstopFrames = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    hitFlash = 0;
    playerAttackTimer = 0;
    bossRoarTimer = 0;
    bossHurtTimer = 0;
    bossHitFlashTimer = 0;
    bossRecoilTimer = 0;
    playerHurtTimer = 0;
    playerHitFlashTimer = 0;
    playerRecoilTimer = 0;
    lastProcessedEventId = 0;
    lastProcessedActionEventId = 0;
    lastSwingSeq = 0;
    lastBossSwingSeq = 0;
    sparks = [];
    floatingNumbers = [];
    projectiles = [];
    actorAnims = /* @__PURE__ */ new Map();
    abilityVfx = new AbilityVfxEngine();
    lastExclusionBoxes = [];
    arenaCenterX = 240;
    arenaCenterY = 178;
    playerBaseX = 154;
    playerBaseY = 194;
    bossBaseX = 318;
    bossBaseY = 186;
    reset() {
      this.elapsed = 0, this.hitstopFrames = 0, this.shakeTimer = 0, this.shakeIntensity = 0, this.hitFlash = 0, this.playerAttackTimer = 0, this.bossRoarTimer = 0, this.bossHurtTimer = 0, this.bossHitFlashTimer = 0, this.bossRecoilTimer = 0, this.playerHurtTimer = 0, this.playerHitFlashTimer = 0, this.playerRecoilTimer = 0, this.sparks.length = 0, this.floatingNumbers.length = 0, this.projectiles.length = 0, this.actorAnims.clear(), this.abilityVfx.clear();
    }
    enter(state) {
      this.reset(), this.lastSwingSeq = state.combat.swingSeq, this.lastBossSwingSeq = state.combat.bossSwingSeq;
      let events = state.combat.events;
      this.lastProcessedEventId = events.length > 0 ? events[events.length - 1].id : 0;
      let aEvents = state.combat.actionEvents;
      this.lastProcessedActionEventId = aEvents.length > 0 ? aEvents[aEvents.length - 1].id : 0;
    }
    exit() {
      this.reset();
    }
    getHitstopFrames() {
      return this.hitstopFrames;
    }
    getFloatingNumbers() {
      return this.floatingNumbers;
    }
    getSparks() {
      return this.sparks;
    }
    getAbilityVfxCount() {
      return this.abilityVfx.getActiveCount();
    }
    getAbilityVfxEngine() {
      return this.abilityVfx;
    }
    getOrCreateAnim(actor) {
      let anim = this.actorAnims.get(actor.id);
      return anim || (anim = {
        attackTimer: 0,
        hurtTimer: 0,
        hitFlashTimer: 0,
        recoilTimer: 0,
        style: actor.combatStyle,
        lastCastSeq: actor.castSeq,
        vfxCooldown: 0
      }, this.actorAnims.set(actor.id, anim)), anim;
    }
    onStateUpdate(state) {
      let combat = state.combat;
      combat.swingSeq > this.lastSwingSeq && (this.lastSwingSeq = combat.swingSeq, this.playerAttackTimer = 0.34), combat.bossSwingSeq > this.lastBossSwingSeq && (this.lastBossSwingSeq = combat.bossSwingSeq, this.bossRoarTimer = 0.55);
      let allies = combat.allies, enemies = combat.enemies, allySlots = computeFormationSlots(Math.max(1, allies.length), "ally"), enemySlots = computeFormationSlots(Math.max(1, enemies.length), "enemy");
      this.lastExclusionBoxes = allies.length > 0 || enemies.length > 0 ? buildActorUiExclusionBoxes(
        allies.length > 0 ? allySlots : [],
        enemies.length > 0 ? enemySlots : []
      ) : [];
      for (let ev of combat.events)
        ev.id <= this.lastProcessedEventId || (this.lastProcessedEventId = ev.id, this.applyCombatEvent(ev));
      let slotById = /* @__PURE__ */ new Map();
      allies.forEach((a, i) => slotById.set(a.id, allySlots[Math.min(i, allySlots.length - 1)])), enemies.forEach((e, i) => slotById.set(e.id, enemySlots[Math.min(i, enemySlots.length - 1)]));
      let primaryEnemy = enemies.find((e) => e.alive) ?? enemies[0], primaryAlly = allies.find((a) => a.alive) ?? allies[0];
      for (let aev of combat.actionEvents)
        aev.id <= this.lastProcessedActionEventId || (this.lastProcessedActionEventId = aev.id, this.applyActionEvent(aev, slotById, primaryAlly, primaryEnemy));
      for (let actor of [...allies, ...enemies]) {
        let anim = this.getOrCreateAnim(actor);
        if (anim.style = actor.combatStyle, !actor.alive) continue;
        let fromSlot = slotById.get(actor.id), target = actor.isAlly ? primaryEnemy : primaryAlly, toSlot = target ? slotById.get(target.id) : void 0;
        actor.castSeq > anim.lastCastSeq ? (anim.lastCastSeq = actor.castSeq, anim.attackTimer = 0.36, fromSlot && toSlot && this.triggerActorAttackVisual(actor, fromSlot, toSlot, target?.id)) : actor.castingAbilityName && !isAutoAttackName(actor.castingAbilityName) && actor.castProgress >= 0.45 && anim.vfxCooldown <= 0 && fromSlot && toSlot && (anim.attackTimer = 0.32, anim.vfxCooldown = 0.75, this.abilityVfx.spawn({
          abilityName: actor.castingAbilityName,
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: toSlot.x,
          toY: toSlot.y,
          isAlly: actor.isAlly,
          targetId: target?.id,
          combatStyle: actor.combatStyle
        }));
      }
    }
    applyActionEvent(ev, slotById, primaryAlly, primaryEnemy) {
      let fromSlot = slotById.get(ev.actorId) ?? (ev.isAlly ? { x: this.playerBaseX, y: this.playerBaseY } : { x: this.bossBaseX, y: this.bossBaseY }), targetId = ev.targetId ?? (ev.isAlly ? primaryEnemy?.id : primaryAlly?.id) ?? "", toSlot = slotById.get(targetId) ?? (ev.isAlly ? { x: this.bossBaseX, y: this.bossBaseY } : { x: this.playerBaseX, y: this.playerBaseY }), anim = this.actorAnims.get(ev.actorId), kind = ev.kind;
      if (kind === "heal") {
        ev.abilityName && !isAutoAttackName(ev.abilityName) && this.abilityVfx.spawn({
          abilityName: ev.abilityName,
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: fromSlot.x,
          toY: fromSlot.y,
          isAlly: ev.isAlly
        }), ev.amount > 0 && this.pushFloatingDamage({
          text: `+${Math.round(ev.amount)}`,
          preferX: fromSlot.x,
          preferY: fromSlot.y - 62,
          r: 0.34,
          g: 0.98,
          b: 0.56,
          scale: 1,
          maxLife: 0.95
        });
        return;
      }
      if (kind !== "damage" && kind !== "crit" && (anim && (anim.attackTimer = 0.38, anim.style = ev.combatStyle), isAutoAttackName(ev.abilityName) ? this.spawnStyleAutoVisual(ev.combatStyle, fromSlot, toSlot) : this.abilityVfx.spawn({
        abilityName: ev.abilityName,
        fromX: fromSlot.x,
        fromY: fromSlot.y,
        toX: toSlot.x,
        toY: toSlot.y,
        isAlly: ev.isAlly,
        targetId,
        isCrit: ev.isCrit,
        amount: ev.amount,
        combatStyle: ev.combatStyle
      })), kind === "damage" || kind === "crit" || kind === void 0) {
        let targetAnim = targetId ? this.actorAnims.get(targetId) : void 0;
        targetAnim && (targetAnim.hurtTimer = 0.24, targetAnim.hitFlashTimer = 0.08, targetAnim.recoilTimer = 0.04);
        let isHeavyHit = !!(ev.isCrit || ev.amount >= HEAVY_CRIT_DAMAGE_THRESHOLD);
        this.abilityVfx.spawnHitSpark(toSlot.x, toSlot.y - 22, ev.isAlly, isHeavyHit), isHeavyHit ? (kind === "damage" || kind === "crit" ? this.abilityVfx.spawnCritFollowUp({
          fromX: fromSlot.x,
          fromY: fromSlot.y,
          toX: toSlot.x,
          toY: toSlot.y,
          isAlly: ev.isAlly,
          targetId,
          combatStyle: ev.combatStyle
        }) : this.abilityVfx.tryTriggerDomainDim(3, !0), this.hitstopFrames = Math.max(this.hitstopFrames, 2), this.shakeTimer = Math.max(this.shakeTimer, 0.18), this.shakeIntensity = Math.max(this.shakeIntensity, 2), this.hitFlash = Math.max(this.hitFlash, 0.85), this.spawnSparks(toSlot.x, toSlot.y - 24, 10, "spark_gold")) : kind === "damage" && (this.shakeTimer = Math.max(this.shakeTimer, 0.08), this.shakeIntensity = Math.max(this.shakeIntensity, 1), this.spawnSparks(toSlot.x, toSlot.y - 24, 6, ev.isAlly ? "spark_cyan" : "spark_crimson"));
      }
      ev.amount > 0 && this.pushFloatingDamage({
        text: ev.isCrit ? `CRIT ${Math.round(ev.amount)}!` : `-${Math.round(ev.amount)}`,
        preferX: 238,
        preferY: 88,
        r: ev.isCrit ? 1 : ev.isAlly ? 0.96 : 1,
        g: ev.isCrit ? 0.86 : ev.isAlly ? 0.98 : 0.42,
        b: ev.isCrit ? 0.32 : ev.isAlly ? 0.92 : 0.48,
        scale: 1,
        maxLife: 1
      });
    }
    pushFloatingDamage(opts) {
      let pos = resolveFloatingTextPosition({
        text: opts.text,
        scale: opts.scale,
        preferX: opts.preferX,
        preferY: opts.preferY,
        exclusionBoxes: this.lastExclusionBoxes,
        existing: this.floatingNumbers
      });
      this.floatingNumbers.push({
        text: opts.text,
        x: pos.x,
        y: pos.y,
        vy: -14,
        life: 0,
        maxLife: opts.maxLife,
        r: opts.r,
        g: opts.g,
        b: opts.b,
        scale: opts.scale
      }), this.floatingNumbers.length > 16 && this.floatingNumbers.splice(0, this.floatingNumbers.length - 16);
    }
    triggerActorAttackVisual(actor, from, to, targetId) {
      actor.castingAbilityName && !isAutoAttackName(actor.castingAbilityName) ? this.abilityVfx.spawn({
        abilityName: actor.castingAbilityName,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        isAlly: actor.isAlly,
        targetId,
        combatStyle: actor.combatStyle
      }) : this.spawnStyleAutoVisual(actor.combatStyle, from, to);
    }
    spawnStyleAutoVisual(style, from, to) {
      if (style === "ranged" || style === "magic_fire" || style === "magic_water" || style === "magic_nature") {
        let [r, g, b] = getStyleProjectileColor(style);
        this.projectiles.push({
          fromX: from.x + (to.x >= from.x ? 12 : -12),
          fromY: from.y - 22,
          toX: to.x,
          toY: to.y - 20,
          life: 0,
          maxLife: style === "ranged" ? 0.24 : 0.34,
          r,
          g,
          b,
          kind: style === "ranged" ? "arrow" : "bolt"
        }), this.projectiles.length > 16 && this.projectiles.splice(0, this.projectiles.length - 16);
      } else style === "smash" ? (this.shakeTimer = Math.max(this.shakeTimer, 0.14), this.shakeIntensity = Math.max(this.shakeIntensity, 2), this.spawnSparks(to.x - 8, to.y - 12, 8, "spark_gold"), this.abilityVfx.spawnHitSpark(to.x - 6, to.y - 18, !0)) : style === "stab" ? (this.spawnSparks(to.x - 10, to.y - 22, 6, "spark_cyan"), this.abilityVfx.spawnHitSpark(to.x - 8, to.y - 22, !0)) : (this.spawnSparks(to.x - 10, to.y - 22, 7, "spark_gold"), this.abilityVfx.spawnHitSpark(to.x - 8, to.y - 22, !0));
    }
    applyCombatEvent(ev) {
      let text = formatDamageGlyphString(ev);
      if (ev.source === "player") {
        this.playerAttackTimer = 0.36, this.bossHurtTimer = 0.24, this.bossHitFlashTimer = 0.08, this.bossRecoilTimer = 0.04;
        let isHeavy = ev.isCrit || ev.amount >= 400;
        isHeavy ? (this.hitstopFrames = 3, this.shakeTimer = 0.22, this.shakeIntensity = 3, this.hitFlash = 1, this.abilityVfx.spawn({
          abilityName: ev.isCrit ? "cleave" : "smite",
          fromX: this.playerBaseX,
          fromY: this.playerBaseY,
          toX: this.bossBaseX - 10,
          toY: this.bossBaseY - 12,
          isAlly: !0,
          isCrit: ev.isCrit,
          amount: ev.amount,
          combatStyle: "slash"
        })) : (this.shakeTimer = 0.1, this.shakeIntensity = 1, this.abilityVfx.spawnHitSpark(this.bossBaseX - 14, this.bossBaseY - 28, !0)), this.spawnSparks(
          this.bossBaseX - 18,
          this.bossBaseY - 32,
          isHeavy ? 14 : 7,
          isHeavy ? "spark_gold" : "spark_cyan"
        ), this.pushFloatingDamage({
          text,
          preferX: this.lastExclusionBoxes.length > 0 ? 238 : this.bossBaseX - 18,
          preferY: this.lastExclusionBoxes.length > 0 ? 74 : this.bossBaseY - 78,
          r: ev.isCrit ? 1 : 0.96,
          g: ev.isCrit ? 0.86 : 0.96,
          b: ev.isCrit ? 0.32 : 1,
          scale: 1,
          maxLife: 1.05
        });
      } else
        this.bossRoarTimer = 0.6, this.playerHurtTimer = 0.24, this.playerHitFlashTimer = 0.08, this.playerRecoilTimer = 0.04, ev.isAoE ? (this.hitstopFrames = 2, this.shakeTimer = 0.24, this.shakeIntensity = 3, this.abilityVfx.spawn({
          abilityName: "void",
          fromX: this.bossBaseX,
          fromY: this.bossBaseY,
          toX: this.playerBaseX,
          toY: this.playerBaseY,
          isAlly: !1
        })) : (this.shakeTimer = 0.12, this.shakeIntensity = 2, this.abilityVfx.spawnHitSpark(this.playerBaseX + 4, this.playerBaseY - 24, !1)), this.spawnSparks(
          this.playerBaseX + 6,
          this.playerBaseY - 26,
          ev.isAoE ? 12 : 6,
          "spark_crimson"
        ), this.pushFloatingDamage({
          text,
          preferX: this.lastExclusionBoxes.length > 0 ? 228 : this.playerBaseX - 6,
          preferY: this.lastExclusionBoxes.length > 0 ? 106 : this.playerBaseY - 52,
          r: 1,
          g: 0.38,
          b: 0.48,
          scale: 1,
          maxLife: 0.95
        });
    }
    spawnSparks(cx, cy, count, frame) {
      for (let i = 0; i < count; i++) {
        let ang = Math.PI * 2 * i / count + i * 7 % 5 * 0.14, spd = 28 + i * 23 % 52;
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16,
          life: 0,
          maxLife: 0.32 + i % 4 * 0.08,
          frame
        });
      }
      this.sparks.length > 48 && this.sparks.splice(0, this.sparks.length - 48);
    }
    update(dtSec) {
      let dt = Math.min(0.05, Math.max(0, dtSec));
      if (this.hitstopFrames > 0) {
        this.hitstopFrames -= 1;
        return;
      }
      this.elapsed += dt, this.playerAttackTimer = Math.max(0, this.playerAttackTimer - dt), this.bossRoarTimer = Math.max(0, this.bossRoarTimer - dt), this.bossHurtTimer = Math.max(0, this.bossHurtTimer - dt), this.bossHitFlashTimer = Math.max(0, this.bossHitFlashTimer - dt), this.bossRecoilTimer = Math.max(0, this.bossRecoilTimer - dt), this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt), this.playerHitFlashTimer = Math.max(0, this.playerHitFlashTimer - dt), this.playerRecoilTimer = Math.max(0, this.playerRecoilTimer - dt), this.shakeTimer = Math.max(0, this.shakeTimer - dt), this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
      for (let anim of this.actorAnims.values())
        anim.attackTimer = Math.max(0, anim.attackTimer - dt), anim.hurtTimer = Math.max(0, anim.hurtTimer - dt), anim.hitFlashTimer = Math.max(0, anim.hitFlashTimer - dt), anim.recoilTimer = Math.max(0, anim.recoilTimer - dt), anim.vfxCooldown = Math.max(0, anim.vfxCooldown - dt);
      this.abilityVfx.update(dt, (impact) => {
        if (impact.targetId) {
          let targetAnim = this.actorAnims.get(impact.targetId);
          targetAnim && (targetAnim.hitFlashTimer = 0.08, targetAnim.recoilTimer = 0.04, targetAnim.hurtTimer = Math.max(targetAnim.hurtTimer, 0.16));
        }
        impact.tier >= 3 || impact.isCrit ? (this.shakeTimer = Math.max(this.shakeTimer, 0.2), this.shakeIntensity = Math.max(this.shakeIntensity, 3), this.hitFlash = Math.max(this.hitFlash, 0.85)) : impact.tier === 2 && !impact.vfx.spec.selfTarget && (this.shakeTimer = Math.max(this.shakeTimer, 0.09), this.shakeIntensity = Math.max(this.shakeIntensity, 1));
      });
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        let p = this.projectiles[i];
        p.life += dt, p.life >= p.maxLife && (this.spawnSparks(p.toX, p.toY, 5, "spark_cyan"), this.abilityVfx.spawnHitSpark(p.toX, p.toY, !0), this.projectiles.splice(i, 1));
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        let p = this.sparks[i];
        if (p.life += dt, p.life >= p.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt, p.y += p.vy * dt, p.vy += 90 * dt;
      }
      for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
        let f = this.floatingNumbers[i];
        if (f.life += dt, f.life >= f.maxLife) {
          this.floatingNumbers.splice(i, 1);
          continue;
        }
        f.y += f.vy * dt, f.vy *= 0.94;
      }
    }
    render(batcher, atlasOrState, maybeState, secondary, extras) {
      let primaryAtlas = maybeState ? atlasOrState : null, state = maybeState ?? atlasOrState, biome = getCombatBiome(state.combat.combatZoneId), t = this.elapsed, shakeX = 0, shakeY = 0;
      if (this.shakeTimer > 0) {
        let mag = Math.max(1, Math.round(this.shakeIntensity * (this.shakeTimer / 0.22)));
        shakeX = Math.round(Math.sin(t * 74) * mag), shakeY = Math.round(Math.cos(t * 92) * mag);
      }
      let isAstral = biome.backdropArchetype === "astral_arena", backdropFrame = getBackdropFrameForArchetype(biome.backdropArchetype), hasBackdropFrame = !!primaryAtlas?.manifest.frames[backdropFrame], parallaxX = isAstral ? Math.round(Math.sin(t * 0.25) * 2) : 0;
      if (hasBackdropFrame ? batcher.drawSprite({
        frame: backdropFrame,
        x: parallaxX + shakeX,
        y: shakeY,
        r: biome.skyTint[0],
        g: biome.skyTint[1],
        b: biome.skyTint[2]
      }) : this.drawProceduralBackdropFallback(batcher, biome, shakeX, shakeY), isAstral && batcher.drawSprite({
        frame: "arena_floor",
        x: this.arenaCenterX + shakeX,
        y: this.arenaCenterY + shakeY,
        r: biome.floorTint[0],
        g: biome.floorTint[1],
        b: biome.floorTint[2]
      }), this.drawBiomeProps(batcher, biome, t, shakeX, shakeY), batcher.flushAlpha(), isAstral) {
        let runePulse = 0.45 + 0.2 * Math.sin(t * 2.2);
        batcher.drawSprite({
          frame: "rune_seal",
          x: this.arenaCenterX + shakeX,
          y: this.arenaCenterY - 2 + shakeY,
          r: biome.runeColor[0],
          g: biome.runeColor[1],
          b: biome.runeColor[2],
          a: runePulse,
          additive: !0
        }), batcher.flushAdditive();
      }
      let allies = state.combat.allies, enemies = state.combat.enemies, useMultiActor = allies.length > 0 && enemies.length > 0, allySlots = computeFormationSlots(Math.max(1, allies.length), "ally"), enemySlots = computeFormationSlots(Math.max(1, enemies.length), "enemy"), aoe = state.combat.aoeTelegraph, weaponTier = state.combat.equipment.weaponTier, [wR, wG, wB] = getWeaponGlowColor(weaponTier), primaryAllyPos = allySlots[0] ?? { x: this.playerBaseX, y: this.playerBaseY }, primaryEnemyPos = enemySlots[0] ?? { x: this.bossBaseX, y: this.bossBaseY };
      batcher.drawArenaShaderFx({
        time: t,
        arenaCenterX: this.arenaCenterX + shakeX,
        arenaCenterY: this.arenaCenterY + shakeY,
        bossX: primaryEnemyPos.x + shakeX,
        bossY: primaryEnemyPos.y - 36 + shakeY,
        playerX: primaryAllyPos.x + 10 + shakeX,
        playerY: primaryAllyPos.y - 24 + shakeY,
        weaponGlowR: wR,
        weaponGlowG: wG,
        weaponGlowB: wB,
        bossAuraIntensity: this.bossRoarTimer > 0 ? 1.35 : 0.95,
        hitFlash: this.hitFlash,
        aoeActive: !!aoe?.active,
        aoeProgress: aoe?.progress ?? 0,
        aoeKind: aoe?.kind ?? "ring",
        aoeCenterX: (aoe?.x ?? primaryAllyPos.x) + shakeX,
        aoeCenterY: (aoe?.y ?? primaryAllyPos.y) + shakeY,
        aoeRadius: aoe?.radius ?? 74,
        runeIntensity: isAstral ? 1 : biome.propStyle === "labyrinth_sconces" ? 0.55 : 0,
        sconceIntensity: isAstral ? 1 : biome.propStyle === "labyrinth_sconces" ? 1.25 : 0,
        runeColor: biome.runeColor,
        primaryLightColor: biome.primaryLightColor,
        secondaryLightColor: biome.secondaryLightColor
      }), useMultiActor ? (allies.forEach((ally, idx) => {
        let slot = allySlots[Math.min(idx, allySlots.length - 1)];
        batcher.drawSprite({
          frame: "player_shadow",
          x: slot.x + 2 + shakeX,
          y: slot.y + 2 + shakeY,
          a: ally.alive ? 0.9 : 0.45
        });
      }), enemies.forEach((enemy, idx) => {
        let slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
        batcher.drawSprite({
          frame: "player_shadow",
          x: slot.x + 2 + shakeX,
          y: slot.y + 2 + shakeY,
          scaleX: enemies.length === 1 ? 2 : 1,
          scaleY: 1,
          a: enemy.alive ? 0.92 : 0.45
        });
      })) : (batcher.drawSprite({
        frame: "player_shadow",
        x: this.playerBaseX + 3 + shakeX,
        y: this.playerBaseY + 2 + shakeY
      }), batcher.drawSprite({
        frame: "boss_shadow",
        x: this.bossBaseX + 6 + shakeX,
        y: this.bossBaseY + 4 + shakeY
      }));
      let bodyFrame = Math.floor(t * 2.2) % 2, capeFrame = Math.floor(t * 5) % 2, entities = isAstral ? [
        {
          id: "pillar_left",
          footY: 142,
          atlasKind: "arena",
          draw: (b, sx, sy) => {
            b.drawSprite({
              frame: "pillar_left",
              x: 64 + sx,
              y: 158 + sy,
              r: biome.pillarTint[0],
              g: biome.pillarTint[1],
              b: biome.pillarTint[2]
            });
          }
        },
        {
          id: "pillar_right",
          footY: 142,
          atlasKind: "arena",
          draw: (b, sx, sy) => {
            b.drawSprite({
              frame: "pillar_right",
              x: 416 + sx,
              y: 158 + sy,
              r: biome.pillarTint[0],
              g: biome.pillarTint[1],
              b: biome.pillarTint[2]
            });
          }
        }
      ] : [], monstersAtlas = secondary?.atlas ?? null, hasMonsterSprite = (slug) => {
        if (!monstersAtlas || !slug) return null;
        if (monstersAtlas.manifest.frames[slug]) return slug;
        let fallback = biome.defaultMonsters[0];
        return fallback && monstersAtlas.manifest.frames[fallback] ? fallback : null;
      };
      if (useMultiActor)
        allies.forEach((ally, idx) => {
          let slot = allySlots[Math.min(idx, allySlots.length - 1)], anim = this.actorAnims.get(ally.id), atkT = Math.max(anim?.attackTimer ?? 0, idx === 0 ? this.playerAttackTimer : 0), hurtT = Math.max(anim?.hurtTimer ?? 0, idx === 0 ? this.playerHurtTimer : 0), hitFlashT = Math.max(anim?.hitFlashTimer ?? 0, idx === 0 ? this.playerHitFlashTimer : 0), recoilT = Math.max(anim?.recoilTimer ?? 0, idx === 0 ? this.playerRecoilTimer : 0), [lungeX, lungeY] = this.computeStyleLunge(ally.combatStyle, atkT, !0), recoilX = ally.alive && recoilT > 0 ? -3 : 0, capeTint = ALLY_CAPE_TINTS[idx % ALLY_CAPE_TINTS.length], flash = ally.alive ? hitFlashT > 0 ? 2 : hurtT > 0 ? 1.38 : 1 : 0.45, alpha = ally.alive ? 1 : 0.6, bob = ally.alive ? Math.round(Math.sin(t * 2.8 + idx * 1.3) * 1) : 4;
          entities.push({
            id: ally.id,
            footY: slot.y,
            atlasKind: "arena",
            draw: (b, sx, sy) => {
              let px = slot.x + (ally.alive ? lungeX : 0) + recoilX + sx, py = slot.y + (ally.alive ? lungeY : 0) + bob + sy, scaleY = ally.alive ? 1 : 0.72, isAtk = ally.alive && atkT > 0, prefix = getHeroSpritePrefixForStyle(ally.combatStyle);
              if (prefix === "player_body") {
                b.drawSprite({
                  frame: capeFrame === 0 ? "player_cape_0" : "player_cape_1",
                  x: px,
                  y: py,
                  scaleY,
                  r: capeTint[0] * flash,
                  g: capeTint[1] * flash,
                  b: capeTint[2] * flash,
                  a: alpha
                });
                let bodySprite = isAtk ? atkT > 0.16 ? "player_body_attack_1" : "player_body_attack_0" : bodyFrame === 0 ? "player_body_idle_0" : "player_body_idle_1";
                b.drawSprite({
                  frame: bodySprite,
                  x: px,
                  y: py,
                  scaleY,
                  r: flash,
                  g: flash,
                  b: flash,
                  a: alpha
                }), b.drawSprite({
                  frame: getWeaponFrameForTier(ally.weaponTier),
                  x: px + (isAtk ? 4 : 0),
                  y: py + (isAtk ? -2 : 0),
                  scaleY,
                  r: flash,
                  g: flash,
                  b: flash,
                  a: alpha
                });
              } else {
                let classFrame = isAtk ? atkT > 0.16 ? `${prefix}_attack_1` : `${prefix}_attack_0` : bodyFrame === 0 ? `${prefix}_idle_0` : `${prefix}_idle_1`, cr = 1, cg = 1, cb = 1;
                ally.combatStyle === "magic_fire" ? (cr = 1, cg = 0.78, cb = 0.72) : ally.combatStyle === "magic_water" && (cr = 0.82, cg = 0.94, cb = 1), b.drawSprite({
                  frame: classFrame,
                  x: px,
                  y: py,
                  scaleY,
                  r: cr * flash,
                  g: cg * flash,
                  b: cb * flash,
                  a: alpha
                });
              }
              isAtk && ally.combatStyle === "stab" ? b.drawRect(px + 14, py - 24, 26, 2, 0.72, 0.96, 1, 0.92, !0) : isAtk && ally.combatStyle === "magic_nature" ? b.drawRect(px + 10, py - 42, 6, 6, 0.34, 1, 0.56, 0.9, !0) : isAtk && ally.combatStyle === "magic_fire" ? b.drawRect(px + 10, py - 42, 6, 6, 1, 0.56, 0.22, 0.9, !0) : isAtk && ally.combatStyle === "magic_water" && b.drawRect(px + 10, py - 42, 6, 6, 0.32, 0.86, 1, 0.9, !0);
            }
          });
        }), enemies.forEach((enemy, idx) => {
          let slot = enemySlots[Math.min(idx, enemySlots.length - 1)], anim = this.actorAnims.get(enemy.id), atkT = anim?.attackTimer ?? 0, hurtT = Math.max(anim?.hurtTimer ?? 0, idx === 0 ? this.bossHurtTimer : 0), hitFlashT = Math.max(anim?.hitFlashTimer ?? 0, idx === 0 ? this.bossHitFlashTimer : 0), recoilT = Math.max(anim?.recoilTimer ?? 0, idx === 0 ? this.bossRecoilTimer : 0), [lungeX, lungeY] = this.computeStyleLunge(enemy.combatStyle, atkT, !1), spriteSlug = hasMonsterSprite(enemy.monsterId), bob = enemy.alive ? Math.round(Math.sin(t * 2.5 + idx * 1.7) * 2) : 6, isDowned = !enemy.alive;
          spriteSlug && secondary ? entities.push({
            id: enemy.id,
            footY: slot.y,
            atlasKind: "monsters",
            draw: (b, sx, sy) => {
              let recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0, ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx, ey = slot.y + (enemy.alive ? lungeY : 0) + bob + sy, r = isDowned ? 0.62 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1, g = isDowned ? 0.64 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1, bl = isDowned ? 0.74 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1;
              b.drawSprite({
                frame: spriteSlug,
                x: ex,
                y: ey,
                scaleX: enemies.length === 1 ? 2 : 1,
                scaleY: isDowned ? 0.72 : enemies.length === 1 ? 2 : 1,
                r,
                g,
                b: bl,
                a: isDowned ? 0.78 : 1
              });
            }
          }) : entities.push({
            id: enemy.id,
            footY: slot.y,
            atlasKind: "arena",
            draw: (b, sx, sy) => {
              this.drawClassicDragon(b, slot.x + sx, slot.y + sy, t, aoe?.active ?? !1, isDowned);
            }
          });
        });
      else {
        let playerLunge = this.playerAttackTimer > 0 ? Math.round(Math.sin(this.playerAttackTimer / 0.36 * Math.PI) * 18) : 0, playerX = this.playerBaseX + playerLunge, playerY = this.playerBaseY, bossX = this.bossBaseX + (this.bossHurtTimer > 0 ? 3 : 0), bossY = this.bossBaseY, playerFlash = this.playerHurtTimer > 0 ? 1.38 : 1;
        entities.push(
          {
            id: "boss",
            footY: bossY,
            atlasKind: "arena",
            draw: (b, sx, sy) => {
              this.drawClassicDragon(b, bossX + sx, bossY + sy, t, !!aoe?.active, !1);
            }
          },
          {
            id: "player",
            footY: playerY,
            atlasKind: "arena",
            draw: (b, sx, sy) => {
              let px = playerX + sx, py = playerY + sy;
              b.drawSprite({
                frame: capeFrame === 0 ? "player_cape_0" : "player_cape_1",
                x: px,
                y: py,
                r: playerFlash,
                g: playerFlash,
                b: playerFlash
              });
              let isAtk = this.playerAttackTimer > 0;
              b.drawSprite({
                frame: isAtk ? this.playerAttackTimer > 0.16 ? "player_body_attack_1" : "player_body_attack_0" : bodyFrame === 0 ? "player_body_idle_0" : "player_body_idle_1",
                x: px,
                y: py,
                r: playerFlash,
                g: playerFlash,
                b: playerFlash
              }), b.drawSprite({
                frame: getWeaponFrameForTier(weaponTier),
                x: px + (isAtk ? 5 : 0),
                y: py + (isAtk ? -3 : 0),
                r: playerFlash,
                g: playerFlash,
                b: playerFlash
              });
            }
          }
        );
      }
      let currentAtlas = "arena", primaryTex = batcher.getActiveTexture();
      for (let ent of sortEntitiesByY(entities))
        ent.atlasKind !== currentAtlas && (batcher.flushAlpha(), batcher.flushAdditive(), ent.atlasKind === "monsters" && secondary ? (batcher.bindAtlas(secondary.atlas, secondary.texture), currentAtlas = "monsters") : primaryAtlas && (batcher.bindAtlas(primaryAtlas, primaryTex), currentAtlas = "arena")), ent.draw(batcher, shakeX, shakeY);
      currentAtlas !== "arena" && primaryAtlas && (batcher.flushAlpha(), batcher.bindAtlas(primaryAtlas, primaryTex)), useMultiActor ? this.drawMultiActorBars(batcher, allies, allySlots, enemies, enemySlots, shakeX, shakeY) : this.drawPixelHealthBars(batcher, state), this.abilityVfx.renderDomainDim(batcher), this.abilityVfx.renderStageChargeAndAftermath(batcher, shakeX, shakeY), this.drawProjectiles(batcher, shakeX, shakeY), this.drawAmbientParticles(batcher, biome, t, shakeX, shakeY), batcher.flushAlpha(), batcher.flushAdditive();
      let vfxBinding = extras?.get("vfx-flipbooks") ?? null;
      vfxBinding && this.abilityVfx.getActiveCount() > 0 && (batcher.bindAtlas(vfxBinding.atlas, vfxBinding.texture), this.abilityVfx.renderFlipbooks(batcher, vfxBinding.atlas, shakeX, shakeY), batcher.flushAlpha(), batcher.flushAdditive(), primaryAtlas && batcher.bindAtlas(primaryAtlas, primaryTex)), this.drawFloatingDamageNumbers(batcher, shakeX, shakeY), batcher.flushAlpha();
      let primaryStyle = allies[0]?.combatStyle ?? "slash", isPrimaryMelee = primaryStyle === "slash" || primaryStyle === "smash" || primaryStyle === "stab";
      this.playerAttackTimer > 0.08 && isPrimaryMelee && batcher.drawSprite({
        frame: this.playerAttackTimer > 0.22 ? "slash_arc_0" : "slash_arc_1",
        x: primaryAllyPos.x + 36 + shakeX,
        y: primaryAllyPos.y - 26 + shakeY,
        additive: !0
      });
      for (let p of this.sparks) {
        let alpha = Math.max(0, 1 - p.life / p.maxLife);
        batcher.drawSprite({
          frame: p.frame,
          x: Math.round(p.x) + shakeX,
          y: Math.round(p.y) + shakeY,
          a: alpha,
          additive: !0
        });
      }
      batcher.flushAdditive();
    }
    computeStyleLunge(style, attackTimer, isAlly) {
      if (attackTimer <= 0) return [0, 0];
      let dir = isAlly ? 1 : -1, wave = Math.sin(attackTimer / 0.36 * Math.PI);
      switch (style) {
        case "stab":
          return [Math.round(wave * 20 * dir), 0];
        case "smash":
          return [Math.round(wave * 14 * dir), -Math.round(wave * 8)];
        case "ranged":
          return [Math.round(wave * -5 * dir), 0];
        case "magic_fire":
        case "magic_water":
        case "magic_nature":
          return [Math.round(wave * 4 * dir), -Math.round(wave * 3)];
        case "slash":
        default:
          return [Math.round(wave * 16 * dir), 0];
      }
    }
    drawProceduralBackdropFallback(batcher, biome, sx, sy) {
      let [sr, sg, sb] = biome.skyTint, [fr, fg, fb] = biome.floorTint, [lr, lg, lb] = biome.primaryLightColor, bands = 6, bandH = Math.ceil(138 / bands);
      for (let i = 0; i < bands; i++) {
        let k = 0.14 + i / bands * 0.22;
        batcher.drawRect(
          sx,
          i * bandH + sy,
          480,
          bandH + 1,
          Math.min(1, sr * k),
          Math.min(1, sg * k),
          Math.min(1, sb * k + 0.04),
          1
        );
      }
      batcher.drawRect(sx, 126 + sy, 480, 14, lr * 0.28, lg * 0.28, lb * 0.34, 0.85), batcher.drawRect(sx, 138 + sy, 480, 132, fr * 0.28, fg * 0.28, fb * 0.32, 1), batcher.drawRect(sx, 146 + sy, 480, 88, fr * 0.38, fg * 0.38, fb * 0.42, 0.92), batcher.drawRect(44 + sx, 152 + sy, 392, 72, fr * 0.46, fg * 0.46, fb * 0.5, 0.82);
    }
    drawBiomeProps(batcher, biome, t, sx, sy) {
      let pulse = 0.65 + 0.35 * Math.sin(t * 2.6);
      if (biome.propStyle === "crystals") {
        let crystals = [
          [26, 168, 8, 22, !0],
          [36, 174, 6, 16, !1],
          [436, 166, 9, 24, !0],
          [426, 174, 6, 15, !1],
          [98, 128, 6, 14, !0],
          [382, 126, 6, 16, !1]
        ];
        for (let [cx, cy, cw, ch, isCyan] of crystals) {
          let col = isCyan ? biome.primaryLightColor : biome.secondaryLightColor;
          batcher.drawRect(cx + sx, cy - ch + sy, cw, ch, col[0] * 0.45, col[1] * 0.45, col[2] * 0.52, 0.92), batcher.drawRect(cx + 2 + sx, cy - ch + 2 + sy, Math.max(2, cw - 4), ch - 4, col[0], col[1], col[2], 0.85 * pulse);
        }
      } else if (biome.propStyle === "lava")
        batcher.drawRect(78 + sx, 224 + sy, 44, 3, 1, 0.42, 0.14, 0.8 * pulse), batcher.drawRect(348 + sx, 222 + sy, 52, 3, 1, 0.56, 0.18, 0.8 * pulse);
      else if (biome.propStyle === "bog")
        batcher.drawRect(82 + sx, 226 + sy, 48, 5, 0.24, 0.78, 0.44, 0.65 * pulse), batcher.drawRect(344 + sx, 224 + sy, 50, 5, 0.34, 0.88, 0.48, 0.65 * pulse);
      else if (biome.propStyle === "labyrinth_sconces") {
        batcher.drawRect(24 + sx, 166 + sy, 432, 68, 0.08, 0.08, 0.13, 0.52);
        for (let gx = 48; gx <= 408; gx += 48)
          batcher.drawRect(gx + sx, 174 + sy, 38, 2, 0.16, 0.17, 0.26, 0.55), batcher.drawRect(gx + 16 + sx, 204 + sy, 34, 2, 0.14, 0.15, 0.24, 0.5);
        let pillars = [18, 444];
        for (let px of pillars)
          batcher.drawRect(px + sx, 46 + sy, 18, 176, 0.07, 0.07, 0.12, 0.92), batcher.drawRect(px + 2 + sx, 48 + sy, 4, 172, 0.16, 0.17, 0.25, 0.85), batcher.drawRect(px + sx, 44 + sy, 18, 5, 0.22, 0.24, 0.34, 0.95);
        let flickerA = 0.72 + 0.28 * Math.sin(t * 11.4), flickerB = 0.72 + 0.28 * Math.cos(t * 9.8 + 1.3), sconces = [
          [38, 108, !0, flickerA],
          [132, 88, !1, flickerB],
          [348, 88, !1, flickerA],
          [442, 108, !0, flickerB]
        ];
        for (let [tx, ty, isWarm, fl] of sconces) {
          batcher.drawRect(tx - 2 + sx, ty + sy, 4, 12, 0.18, 0.16, 0.22, 0.95), batcher.drawRect(tx - 4 + sx, ty - 2 + sy, 8, 3, 0.34, 0.3, 0.4, 0.95);
          let flameH = Math.round(6 + fl * 4);
          isWarm ? (batcher.drawRect(tx - 7 + sx, ty - 14 + sy, 14, 14, 1, 0.46, 0.12, 0.26 * fl, !0), batcher.drawRect(tx - 3 + sx, ty - flameH - 1 + sy, 6, flameH, 1, 0.56, 0.18, 0.95), batcher.drawRect(tx - 1 + sx, ty - flameH + 1 + sy, 2, Math.max(2, flameH - 3), 1, 0.92, 0.48, 1)) : (batcher.drawRect(tx - 7 + sx, ty - 14 + sy, 14, 14, 0.18, 0.78, 1, 0.26 * fl, !0), batcher.drawRect(tx - 3 + sx, ty - flameH - 1 + sy, 6, flameH, 0.24, 0.84, 1, 0.95), batcher.drawRect(tx - 1 + sx, ty - flameH + 1 + sy, 2, Math.max(2, flameH - 3), 0.78, 0.98, 1, 1));
        }
      }
    }
    drawAmbientParticles(batcher, biome, t, sx, sy) {
      let [r, g, b] = biome.ambientColor;
      for (let i = 0; i < 10; i++) {
        let px = Math.round((i * 53 + t * (8 + i % 3 * 4)) % 440 + 20) + sx, py = Math.round(72 + (i * 29 + Math.sin(t * 1.4 + i) * 14) % 150) + sy, a = 0.3 + 0.45 * Math.abs(Math.sin(t * 2 + i * 1.1));
        batcher.drawRect(px, py, 2, 2, r, g, b, a, !0);
      }
    }
    drawProjectiles(batcher, sx, sy) {
      for (let p of this.projectiles) {
        let u = Math.min(1, p.life / p.maxLife), tailU = Math.max(0, u - 0.58), arcPeak = p.kind === "arrow" ? 7 : 10;
        if (u <= 0.35) {
          let bu = Math.sin(u / 0.35 * Math.PI), cx = Math.round(p.fromX) + sx, cy = Math.round(p.fromY) + sy, arm = Math.max(3, Math.round(8 * bu));
          batcher.drawRect(cx - arm, cy - 1, arm * 2 + 1, 2, p.r, p.g, p.b, 0.92 * bu, !0), batcher.drawRect(cx - 1, cy - arm, 2, arm * 2 + 1, p.r, p.g, p.b, 0.92 * bu, !0), batcher.drawRect(cx - 2, cy - 2, 4, 4, 1, 1, 1, bu, !0);
        }
        let steps = 10;
        for (let i = 0; i <= steps; i++) {
          let frac = i / steps, s = tailU + (u - tailU) * frac, bx = Math.round(p.fromX + (p.toX - p.fromX) * s) + sx, by = Math.round(p.fromY + (p.toY - p.fromY) * s - Math.sin(s * Math.PI) * arcPeak) + sy, thick = p.kind === "arrow" ? frac > 0.6 ? 3 : 2 : frac > 0.6 ? 5 : 4, half = Math.floor(thick / 2);
          batcher.drawRect(
            bx - half - 1,
            by - half - 1,
            thick + 2,
            thick + 2,
            p.r * 0.14,
            p.g * 0.14,
            p.b * 0.14,
            0.65 * (0.35 + 0.65 * frac),
            !1
          ), batcher.drawRect(
            bx - half,
            by - half,
            thick,
            thick,
            p.r,
            p.g,
            p.b,
            0.92 * (0.4 + 0.6 * frac),
            !0
          ), batcher.drawRect(bx - 1, by - 1, 2, 2, 1, 1, 1, 0.95 * (0.5 + 0.5 * frac), !0);
        }
        let x = Math.round(p.fromX + (p.toX - p.fromX) * u) + sx, y = Math.round(p.fromY + (p.toY - p.fromY) * u - Math.sin(u * Math.PI) * arcPeak) + sy;
        p.kind === "arrow" ? (batcher.drawRect(x - 6, y - 2, 12, 4, p.r, p.g, p.b, 0.96, !0), batcher.drawRect(x + 2, y - 2, 4, 4, 1, 1, 1, 1, !0)) : (batcher.drawRect(x - 5, y - 4, 10, 8, p.r, p.g, p.b, 0.95, !0), batcher.drawRect(x - 3, y - 2, 6, 4, 1, 1, 1, 1, !0));
      }
    }
    drawMultiActorBars(batcher, allies, allySlots, enemies, enemySlots, sx, sy) {
      let drawUnitBar = (actor, slot) => {
        let bx = Math.round(slot.x - 18) + sx, by = Math.round(slot.y - 53) + sy, hpRatio = actor.maxHp > 0 ? Math.min(1, Math.max(0, actor.hp / actor.maxHp)) : 0, mpRatio = actor.maxMp > 0 ? Math.min(1, Math.max(0, actor.mp / actor.maxMp)) : 0;
        batcher.drawRect(bx - 1, by - 1, 38, 9, 0.05, 0.07, 0.14, 0.92), batcher.drawRect(bx, by, 36, 4, 0.16, 0.1, 0.18, 1);
        let hpW = Math.round(36 * hpRatio);
        hpW > 0 && (actor.isAlly ? (batcher.drawRect(bx, by, hpW, 4, 0.24, 0.86, 0.54, 1), batcher.drawRect(bx, by, hpW, 1, 0.62, 1, 0.78, 1)) : (batcher.drawRect(bx, by, hpW, 4, 0.9, 0.26, 0.42, 1), batcher.drawRect(bx, by, hpW, 1, 1, 0.58, 0.66, 1))), batcher.drawRect(bx, by + 5, 36, 2, 0.08, 0.14, 0.28, 1);
        let mpW = Math.round(36 * mpRatio);
        if (mpW > 0 && actor.alive && batcher.drawRect(bx, by + 5, mpW, 2, 0.28, 0.66, 1, 1), actor.alive && actor.castingAbilityName && actor.castProgress > 0.02) {
          batcher.drawRect(bx, by + 8, 36, 2, 0.08, 0.16, 0.12, 0.9);
          let castW = Math.round(36 * Math.min(1, actor.castProgress));
          if (castW > 0) {
            let isSkill = !isAutoAttackName(actor.castingAbilityName);
            batcher.drawRect(
              bx,
              by + 8,
              castW,
              2,
              isSkill ? 0.34 : 0.96,
              isSkill ? 0.96 : 0.84,
              isSkill ? 0.54 : 0.36,
              1
            );
          }
        }
        actor.alive || batcher.drawRect(slot.x - 4 + sx, slot.y - 16 + sy, 8, 2, 0.92, 0.34, 0.42, 0.85);
      };
      allies.forEach((a, i) => drawUnitBar(a, allySlots[Math.min(i, allySlots.length - 1)])), enemies.forEach((e, i) => drawUnitBar(e, enemySlots[Math.min(i, enemySlots.length - 1)]));
    }
    drawClassicDragon(b, bx, by, t, aoeActive, isDowned) {
      let wingFrame = Math.floor(t * 3.4) % 2, bodyFrame = Math.floor(t * 2.2) % 2, bossBob = isDowned ? 6 : Math.round(Math.sin(t * 2.6) * 2), bossFlash = isDowned ? 0.45 : this.bossHitFlashTimer > 0 ? 2 : this.bossHurtTimer > 0 ? 1.38 : 1, alpha = isDowned ? 0.58 : 1;
      b.drawSprite({
        frame: wingFrame === 0 ? "boss_wings_0" : "boss_wings_1",
        x: bx + 2,
        y: by - 22 + bossBob,
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      }), b.drawSprite({
        frame: bodyFrame === 0 ? "boss_body_0" : "boss_body_1",
        x: bx,
        y: by + bossBob,
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
      let clawLift = this.bossRoarTimer > 0 && !isDowned ? -8 : 0;
      b.drawSprite({
        frame: "boss_claw_l",
        x: bx - 34,
        y: by - 4 + clawLift,
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      }), b.drawSprite({
        frame: "boss_claw_r",
        x: bx + 28,
        y: by - 2 + Math.round(clawLift * 0.5),
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
      let roaring = !isDowned && (this.bossRoarTimer > 0 || aoeActive);
      b.drawSprite({
        frame: roaring ? "boss_head_roar" : "boss_head_idle",
        x: bx - 16,
        y: by - 64 + bossBob + (roaring ? -2 : 0),
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
    }
    drawPixelHealthBars(batcher, state) {
      let combat = state.combat, bossBarW = 192, bossBarX = Math.floor((480 - bossBarW) / 2), bossBarY = 250, bossRatio = combat.bossHp !== null && combat.bossMaxHp && combat.bossMaxHp > 0 ? Math.min(1, Math.max(0, combat.bossHp / combat.bossMaxHp)) : 0.78;
      batcher.drawRect(bossBarX - 2, bossBarY - 2, bossBarW + 4, 10, 0.05, 0.06, 0.14, 0.92), batcher.drawRect(bossBarX - 1, bossBarY - 1, bossBarW + 2, 8, 0.42, 0.34, 0.66, 1), batcher.drawRect(bossBarX, bossBarY, bossBarW, 6, 0.12, 0.08, 0.22, 1);
      let bossFillW = Math.round(bossBarW * bossRatio);
      bossFillW > 0 && (batcher.drawRect(bossBarX, bossBarY, bossFillW, 6, 0.86, 0.24, 0.46, 1), batcher.drawRect(bossBarX, bossBarY, bossFillW, 2, 1, 0.56, 0.68, 1));
      let pBarW = 68, pBarX = 24, pBarY = 251, playerRatio = combat.playerHp !== null && combat.playerMaxHp && combat.playerMaxHp > 0 ? Math.min(1, Math.max(0, combat.playerHp / combat.playerMaxHp)) : 0.92;
      batcher.drawRect(pBarX - 1, pBarY - 1, pBarW + 2, 7, 0.18, 0.32, 0.52, 0.95), batcher.drawRect(pBarX, pBarY, pBarW, 5, 0.08, 0.12, 0.22, 1);
      let pFillW = Math.round(pBarW * playerRatio);
      pFillW > 0 && (batcher.drawRect(pBarX, pBarY, pFillW, 5, 0.28, 0.84, 0.56, 1), batcher.drawRect(pBarX, pBarY, pFillW, 2, 0.64, 0.98, 0.78, 1));
    }
    drawFloatingDamageNumbers(batcher, shakeX, shakeY) {
      for (let f of this.floatingNumbers) {
        let alpha = Math.min(1, Math.max(0, 1 - Math.pow(f.life / f.maxLife, 2))), step = 6 * f.scale, cursorX = Math.round(f.x - f.text.length * step / 2) + shakeX, py = Math.round(f.y) + shakeY;
        for (let i = 0; i < f.text.length; i++) {
          let ch = f.text[i];
          if (ch === " ") {
            cursorX += 4 * f.scale;
            continue;
          }
          batcher.drawSprite({
            frame: `glyph_${ch}`,
            x: cursorX,
            y: py,
            scaleX: f.scale,
            scaleY: f.scale,
            r: f.r,
            g: f.g,
            b: f.b,
            a: alpha
          }), cursorX += step;
        }
      }
    }
  };

  // src/scenes/indoor-workshop.ts
  var CHEESE_GEAR_WORD_RE = /(?:sword|mace|spear|bulwark|helmet|plate|boots|gauntlets|brush|shears|hatchet|hammer|chisel|needle|spatula|pot|alembic|enhancer|buckler|shield|axe|armor|weapon|tool|platebody|platelegs|剑|锤|矛|盾|头盔|板甲|胸甲|护腿|靴|手套|刷|剪|斧|凿|针|锅|器|甲|武器|工具|护手|护胫)/i;
  function isCheeseCraftAction(targetSlug, actionName) {
    let slug = targetSlug?.trim().toLowerCase() ?? "";
    if (slug)
      return slug === "cheese" || slug.endsWith("_cheese");
    let name = actionName?.trim() ?? "";
    return name ? !!(/(?:奶酪|\bcheese\b)/i.test(name) && !CHEESE_GEAR_WORD_RE.test(name)) : !1;
  }
  function resolveCheeseSpriteFrame(tier) {
    switch (tier) {
      case "verdant":
        return "cheese_verdant";
      case "azure":
        return "cheese_azure";
      case "burble":
      case "arcane":
        return "cheese_burble";
      case "crimson":
        return "cheese_crimson";
      case "rainbow":
        return "cheese_rainbow";
      case "holy":
        return "cheese_holy";
      case "eternal":
        return "cheese_eternal";
      default:
        return "cheese_standard";
    }
  }
  var WORKSHOP_VARIANTS = Object.freeze({
    cheesesmithing: {
      zone: "cheesesmithing",
      stationFrame: "station_cheesesmithing",
      heroToolPrefix: "hero_smithing",
      primaryLight: [1, 0.58, 0.22],
      secondaryLight: [1, 0.84, 0.36],
      sparkFrame: "spark_orange",
      usesSteam: !1,
      barColor: [0.92, 0.52, 0.18],
      barHighlight: [1, 0.82, 0.42]
    },
    crafting: {
      zone: "crafting",
      stationFrame: "station_crafting",
      heroToolPrefix: "hero_crafting",
      primaryLight: [0.96, 0.74, 0.32],
      secondaryLight: [0.86, 0.64, 0.28],
      sparkFrame: "spark_gold",
      usesSteam: !1,
      barColor: [0.84, 0.64, 0.28],
      barHighlight: [1, 0.88, 0.56]
    },
    tailoring: {
      zone: "tailoring",
      stationFrame: "station_tailoring",
      heroToolPrefix: "hero_tailoring",
      primaryLight: [0.58, 0.42, 0.98],
      secondaryLight: [0.92, 0.64, 1],
      sparkFrame: "spark_indigo",
      usesSteam: !1,
      barColor: [0.54, 0.42, 0.88],
      barHighlight: [0.84, 0.72, 1]
    },
    cooking: {
      zone: "cooking",
      stationFrame: "station_cooking",
      heroToolPrefix: "hero_cooking",
      primaryLight: [1, 0.46, 0.2],
      secondaryLight: [1, 0.76, 0.32],
      sparkFrame: "spark_orange",
      usesSteam: !0,
      barColor: [0.92, 0.42, 0.22],
      barHighlight: [1, 0.76, 0.46]
    },
    brewing: {
      zone: "brewing",
      stationFrame: "station_brewing",
      heroToolPrefix: "hero_brewing",
      primaryLight: [0.24, 0.86, 0.74],
      secondaryLight: [0.64, 0.96, 0.84],
      sparkFrame: "spark_jade",
      usesSteam: !0,
      barColor: [0.22, 0.76, 0.66],
      barHighlight: [0.64, 0.98, 0.88]
    }
  }), IndoorWorkshopScene = class {
    atlasId = "indoor-workshop";
    variant;
    elapsed = 0;
    lastCompletionCount = 0;
    lastDoubleProgressSeq = 0;
    ambientTimer = 0;
    isCheesePressActive = !1;
    juice = new SkillingJuiceController();
    constructor(zone) {
      this.variant = WORKSHOP_VARIANTS[zone];
    }
    getZone() {
      return this.variant.zone;
    }
    enter(state) {
      this.elapsed = 0, this.ambientTimer = 0, this.lastCompletionCount = state.completionCount, this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0, this.isCheesePressActive = this.variant.zone === "cheesesmithing" && isCheeseCraftAction(state.skilling?.targetSlug, state.actionName), this.juice.reset();
      let active = state.zone !== "idle" && (state.progress > 1e-3 || !!state.actionHrid);
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    }
    exit() {
      this.juice.reset();
    }
    getFallbackPalette() {
      let v = this.variant;
      return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.secondaryLight };
    }
    onStateUpdate(state) {
      this.isCheesePressActive = this.variant.zone === "cheesesmithing" && isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
      let active = state.zone !== "idle" && (state.progress > 1e-3 || this.juice.completionTimer > 0 || !!state.actionHrid);
      if (this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active), state.completionCount > this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
        let pal = resolveSkillingPalette(state.skilling?.tierPalette ?? "standard", this.elapsed, this.getFallbackPalette());
        this.juice.triggerCompletion({
          anchorX: 254,
          anchorY: 110,
          yieldLabel: state.skilling?.recentYieldLabel ?? null,
          currentCount: state.skilling?.currentCount ?? state.currentCount ?? 0,
          maxCount: state.skilling?.maxCount ?? state.maxCount ?? 0,
          color: pal.barHighlight
        }), this.juice.spawnRadialParticles(238, 174, 20, this.variant.sparkFrame, "spark_gold", 48);
      } else state.completionCount < this.lastCompletionCount && (this.lastCompletionCount = state.completionCount);
      let dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      dblSeq > this.lastDoubleProgressSeq && (this.lastDoubleProgressSeq = dblSeq, this.juice.triggerDoubleProgress(240, 82), this.juice.spawnRadialParticles(240, 152, 24, "spark_gold", this.variant.sparkFrame, 48));
    }
    update(dtSec) {
      let dt = Math.min(0.05, Math.max(0, dtSec));
      if (this.elapsed += dt, this.juice.update(dt), this.ambientTimer += dt, this.ambientTimer >= 0.28) {
        this.ambientTimer = 0;
        let seed = Math.floor(this.elapsed * 11), emitSteam = this.variant.usesSteam || this.isCheesePressActive;
        this.juice.addParticle({
          x: (this.isCheesePressActive ? 236 : 254) + seed * 19 % 24 - 12,
          y: 162,
          vx: (seed % 5 - 2) * 3,
          vy: -16 - seed % 10,
          life: 0,
          maxLife: 0.9,
          frame: emitSteam ? "steam_puff" : this.variant.sparkFrame
        }, 40);
      }
    }
    render(batcher, _atlas, state, _secondary, extras) {
      let t = this.elapsed, v = this.variant, tier = state.skilling?.tierPalette ?? "standard", cheeseCraft = v.zone === "cheesesmithing" && isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
      this.isCheesePressActive = cheeseCraft;
      let rawProgress = Math.min(1, Math.max(0, state.progress)), working = rawProgress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && !!state.actionHrid;
      this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, working);
      let progress = this.juice.getDisplayProgress(), pal = resolveSkillingPalette(tier, t, this.getFallbackPalette()), cycle = computeActionCycle(progress, t, this.juice.completionTimer, working);
      this.juice.observeCycleImpact(cycle) && this.juice.spawnRadialParticles(244, 172, 10, v.sparkFrame, "spark_gold", 48), batcher.drawSprite({ frame: "backdrop_workshop", x: 0, y: 0 }), batcher.drawSprite({ frame: Math.floor(t * 7) % 2 === 0 ? "hearth_fire_0" : "hearth_fire_1", x: 85, y: 158 }), batcher.drawSprite({ frame: "prop_rack", x: 406, y: 184 });
      let heroX = 204, heroY = 212, stationX = 268, stationY = 212;
      batcher.drawSprite({ frame: "hero_shadow", x: heroX + 2, y: heroY + 2 }), batcher.drawSprite({ frame: "hero_shadow", x: stationX, y: stationY + 2, scaleX: 2.2, scaleY: 1 });
      let propShakeX = this.juice.getPropShakeX(t), flashBoost = this.juice.getPropFlashBoost(), stationFrame = cheeseCraft ? "station_cheese_press" : v.stationFrame, tierMix = tier === "standard" || cheeseCraft ? 0 : 0.24;
      if (batcher.drawSprite({
        frame: stationFrame,
        x: stationX + propShakeX,
        y: stationY,
        r: (1 - tierMix + pal.tint[0] * tierMix) * flashBoost,
        g: (1 - tierMix + pal.tint[1] * tierMix) * flashBoost,
        b: (1 - tierMix + pal.tint[2] * tierMix) * flashBoost
      }), cheeseCraft) {
        let cheeseFrame = resolveCheeseSpriteFrame(tier), bob = working && cycle.isImpactFrame ? -1 : 0;
        batcher.drawSprite({
          frame: cheeseFrame,
          x: stationX + 16 + propShakeX,
          y: stationY - 33 + bob,
          r: flashBoost,
          g: flashBoost,
          b: flashBoost
        });
      }
      let capeFrame = Math.floor(t * 4.5) % 2 === 0 ? "hero_cape_0" : "hero_cape_1", toolPrefix = cheeseCraft ? "hero_cheesemaking" : v.heroToolPrefix, bodyFrame = working ? `${toolPrefix}_${cycle.frameIndex}` : Math.floor(t * 2.2) % 2 === 0 ? "hero_idle_0" : "hero_idle_1";
      batcher.drawSprite({ frame: capeFrame, x: heroX + cycle.lungeX, y: heroY }), batcher.drawSprite({ frame: bodyFrame, x: heroX + cycle.lungeX, y: heroY }), drawSkillingProgressBar(batcher, progress, pal), drawLabyrinthRoomOverlay(batcher, t, state.labyrinth, this.juice.doubleBurstTimer), this.juice.renderPopups(batcher), batcher.flushAlpha(), drawSkillingShaderFx(
        batcher,
        t,
        stationX,
        stationY,
        stationX,
        stationY - 34,
        85,
        140,
        0.95 + progress * 0.35 + this.juice.completionTimer * 0.65,
        this.juice.propFlashTimer * 1.4,
        pal,
        0,
        0,
        [1, 0.54, 0.2]
      ), this.juice.renderBurst(batcher, stationX - 18, stationY - 38, pal.tint, extras), this.juice.renderParticles(batcher, pal.tint), batcher.flushAlpha(), batcher.flushAdditive();
    }
  };

  // src/scenes/wilds-town.ts
  var WILDS_VARIANTS = Object.freeze({
    milking: {
      zone: "milking",
      backdropFrame: "backdrop_wilds_day",
      propFrames: ["prop_cow_0", "prop_cow_1"],
      propX: 288,
      propY: 214,
      heroX: 246,
      heroY: 214,
      primaryLight: [0.54, 0.84, 1],
      secondaryLight: [0.92, 0.96, 1],
      sparkFrame: "spark_cyan",
      showProgressBar: !0,
      heroToolPrefix: "hero_milking",
      barColor: [0.36, 0.76, 0.96],
      barHighlight: [0.78, 0.94, 1]
    },
    foraging: {
      zone: "foraging",
      backdropFrame: "backdrop_wilds_day",
      propFrames: ["prop_herbs_0", "prop_herbs_1"],
      propX: 286,
      propY: 212,
      heroX: 246,
      heroY: 214,
      primaryLight: [0.46, 0.94, 0.56],
      secondaryLight: [0.36, 0.86, 1],
      sparkFrame: "spark_leaf",
      showProgressBar: !0,
      heroToolPrefix: "hero_foraging",
      barColor: [0.32, 0.82, 0.48],
      barHighlight: [0.74, 1, 0.78]
    },
    woodcutting: {
      zone: "woodcutting",
      backdropFrame: "backdrop_wilds_day",
      propFrames: ["prop_tree_ancient", "prop_tree_ancient"],
      propX: 294,
      propY: 216,
      secondaryProp: { frame: "prop_stump", x: 382, y: 222 },
      heroX: 258,
      heroY: 216,
      primaryLight: [0.36, 0.88, 0.58],
      secondaryLight: [0.34, 0.84, 1],
      sparkFrame: "spark_leaf",
      showProgressBar: !0,
      heroToolPrefix: "hero_woodcutting",
      barColor: [0.26, 0.78, 0.48],
      barHighlight: [0.68, 0.98, 0.74]
    },
    market: {
      zone: "market",
      backdropFrame: "backdrop_market",
      propFrames: ["prop_market_stall", "prop_market_stall"],
      propX: 280,
      propY: 214,
      heroX: 162,
      heroY: 216,
      primaryLight: [1, 0.78, 0.32],
      secondaryLight: [1, 0.62, 0.24],
      sparkFrame: "spark_gold",
      showProgressBar: !1,
      barColor: [0.92, 0.72, 0.26],
      barHighlight: [1, 0.92, 0.56]
    },
    idle: {
      zone: "idle",
      backdropFrame: "backdrop_night_camp",
      propFrames: ["prop_campfire_0", "prop_campfire_1"],
      propX: 244,
      propY: 214,
      secondaryProp: { frame: "prop_tent", x: 356, y: 204 },
      heroX: 174,
      heroY: 214,
      primaryLight: [1, 0.56, 0.22],
      secondaryLight: [1, 0.82, 0.36],
      sparkFrame: "spark_ember",
      showProgressBar: !1,
      barColor: [0.46, 0.78, 1],
      barHighlight: [0.78, 0.92, 1]
    }
  }), WildsTownScene = class {
    atlasId = "wilds-town";
    variant;
    elapsed = 0;
    lastCompletionCount = 0;
    lastDoubleProgressSeq = 0;
    ambientTimer = 0;
    juice = new SkillingJuiceController();
    constructor(zone) {
      this.variant = WILDS_VARIANTS[zone];
    }
    getZone() {
      return this.variant.zone;
    }
    enter(state) {
      this.elapsed = 0, this.ambientTimer = 0, this.lastCompletionCount = state.completionCount, this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0, this.juice.reset();
      let active = this.variant.showProgressBar && (state.progress > 1e-3 || state.zone !== "idle" && !!state.actionHrid);
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    }
    exit() {
      this.juice.reset();
    }
    getFallbackPalette() {
      let v = this.variant;
      return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.secondaryLight };
    }
    onStateUpdate(state) {
      let active = this.variant.showProgressBar && (state.progress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && !!state.actionHrid);
      if (this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active), state.completionCount > this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
        let pal = resolveSkillingPalette(state.skilling?.tierPalette ?? "standard", this.elapsed, this.getFallbackPalette());
        this.juice.triggerCompletion({
          anchorX: this.variant.propX - 8,
          anchorY: this.variant.zone === "woodcutting" ? 92 : 112,
          yieldLabel: state.skilling?.recentYieldLabel ?? null,
          currentCount: state.skilling?.currentCount ?? state.currentCount ?? 0,
          maxCount: state.skilling?.maxCount ?? state.maxCount ?? 0,
          color: pal.barHighlight
        }), this.juice.spawnRadialParticles(this.variant.propX - 16, this.variant.propY - 28, 16, this.variant.sparkFrame, "spark_gold", 48), this.variant.zone === "woodcutting" && this.juice.spawnRadialParticles(this.variant.propX - 4, this.variant.propY - 72, 10, "spark_leaf", "spark_gold", 48);
      } else state.completionCount < this.lastCompletionCount && (this.lastCompletionCount = state.completionCount);
      let dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      dblSeq > this.lastDoubleProgressSeq && (this.lastDoubleProgressSeq = dblSeq, this.juice.triggerDoubleProgress(240, 82), this.juice.spawnRadialParticles(this.variant.propX - 16, this.variant.propY - 30, 24, "spark_gold", this.variant.sparkFrame, 48));
    }
    update(dtSec) {
      let dt = Math.min(0.05, Math.max(0, dtSec));
      if (this.elapsed += dt, this.juice.update(dt), this.ambientTimer += dt, this.ambientTimer >= 0.3) {
        this.ambientTimer = 0;
        let seed = Math.floor(this.elapsed * 13);
        this.juice.addParticle({
          x: this.variant.propX + seed * 23 % 36 - 18,
          y: this.variant.zone === "woodcutting" ? 148 : this.variant.propY - 30,
          vx: (seed % 5 - 2) * 4,
          vy: this.variant.zone === "woodcutting" ? 12 + seed % 8 : -14 - seed % 10,
          life: 0,
          maxLife: 1,
          frame: this.variant.sparkFrame
        }, 40);
      }
    }
    render(batcher, _atlas, state, _secondary, extras) {
      let t = this.elapsed, v = this.variant, rawProgress = Math.min(1, Math.max(0, state.progress)), isGathering = v.showProgressBar && (rawProgress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && !!state.actionHrid);
      this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, isGathering);
      let progress = this.juice.getDisplayProgress(), pal = resolveSkillingPalette(state.skilling?.tierPalette ?? "standard", t, this.getFallbackPalette()), cycle = computeActionCycle(progress, t, this.juice.completionTimer, isGathering);
      this.juice.observeCycleImpact(cycle) && (this.juice.spawnRadialParticles(v.propX - 16, v.propY - 26, 9, v.sparkFrame, "spark_gold", 48), v.zone === "woodcutting" && this.juice.spawnRadialParticles(v.propX - 4, v.propY - 68, 5, "spark_leaf", "spark_gold", 48));
      let parallaxX = v.zone === "market" ? 0 : Math.round(Math.sin(t * 0.22) * 1.5);
      batcher.drawSprite({ frame: v.backdropFrame, x: parallaxX, y: 0 }), v.secondaryProp && batcher.drawSprite({ frame: v.secondaryProp.frame, x: v.secondaryProp.x, y: v.secondaryProp.y }), batcher.drawSprite({ frame: "hero_shadow", x: v.heroX + 2, y: v.heroY + 2 }), batcher.drawSprite({ frame: "hero_shadow", x: v.propX, y: v.propY + 2, scaleX: 2, scaleY: 1 });
      let propShakeX = this.juice.getPropShakeX(t), flashBoost = this.juice.getPropFlashBoost(), tierTintMix = (state.skilling?.tierPalette ?? "standard") === "standard" ? 0 : v.zone === "milking" ? 0.36 : 0.3, propFrame = Math.floor(t * (v.zone === "idle" ? 6 : 2.4)) % 2 === 0 ? v.propFrames[0] : v.propFrames[1];
      batcher.drawSprite({
        frame: propFrame,
        x: v.propX + propShakeX,
        y: v.propY,
        r: (1 - tierTintMix + pal.tint[0] * tierTintMix) * flashBoost,
        g: (1 - tierTintMix + pal.tint[1] * tierTintMix) * flashBoost,
        b: (1 - tierTintMix + pal.tint[2] * tierTintMix) * flashBoost
      });
      let capeFrame = Math.floor(t * (v.zone === "idle" ? 2.5 : 4.8)) % 2 === 0 ? "hero_cape_0" : "hero_cape_1", bodyFrame = isGathering && v.heroToolPrefix ? `${v.heroToolPrefix}_${cycle.frameIndex}` : Math.floor(t * 2) % 2 === 0 ? "hero_idle_0" : "hero_idle_1";
      batcher.drawSprite({ frame: capeFrame, x: v.heroX + cycle.lungeX, y: v.heroY }), batcher.drawSprite({ frame: bodyFrame, x: v.heroX + cycle.lungeX, y: v.heroY }), v.showProgressBar && drawSkillingProgressBar(batcher, progress, pal), drawLabyrinthRoomOverlay(batcher, t, state.labyrinth, this.juice.doubleBurstTimer), this.juice.renderPopups(batcher), batcher.flushAlpha(), drawSkillingShaderFx(
        batcher,
        t,
        v.propX,
        v.propY,
        v.propX,
        v.zone === "woodcutting" ? v.propY - 64 : v.propY - 26,
        v.heroX + 8,
        v.heroY - 24,
        v.zone === "idle" ? 1.15 + 0.18 * Math.sin(t * 7.5) : 0.78 + progress * 0.3 + this.juice.completionTimer * 0.55,
        this.juice.propFlashTimer * 1.2,
        pal
      ), this.juice.renderBurst(batcher, v.propX - 16, v.propY - 32, pal.tint, extras), this.juice.renderParticles(batcher, pal.tint), batcher.flushAdditive();
    }
  };

  // src/scenes/scene-registry.ts
  var ALL_ISLAND_ZONES = Object.freeze([
    "combat",
    "enhancing",
    "alchemy",
    "labyrinth",
    "cheesesmithing",
    "crafting",
    "tailoring",
    "cooking",
    "brewing",
    "milking",
    "foraging",
    "woodcutting",
    "market",
    "idle"
  ]), LABYRINTH_SKILLING_ROUTE_ZONES = /* @__PURE__ */ new Set([
    "milking",
    "foraging",
    "woodcutting",
    "cheesesmithing",
    "crafting",
    "tailoring",
    "cooking",
    "brewing",
    "alchemy",
    "enhancing"
  ]);
  function resolveEffectiveSceneZone(state) {
    let lab = state.labyrinth;
    if (lab?.active || state.zone === "labyrinth") {
      let roomType = lab?.roomType ?? "portal";
      return roomType === "combat" ? "combat" : roomType === "skilling" && lab?.skillZone && LABYRINTH_SKILLING_ROUTE_ZONES.has(lab.skillZone) ? lab.skillZone : "labyrinth";
    }
    return state.zone;
  }
  function createDefaultSceneRegistry() {
    let registry = /* @__PURE__ */ new Map(), register = (desc) => {
      registry.set(desc.zone, desc);
    };
    register({
      zone: "combat",
      atlasId: "boss-arena",
      atlasVersion: 2,
      requiredFrames: ["backdrop_cavern", "hero_magic_idle_0"],
      secondaryAtlasId: "monsters",
      secondaryAtlasVersion: 2,
      extraAtlasIds: ["vfx-flipbooks"],
      archetype: "boss-arena",
      create: () => new BossArenaScene()
    });
    for (let zone of ["enhancing", "alchemy", "labyrinth"])
      register({
        zone,
        atlasId: "arcane-sanctuary",
        atlasVersion: 3,
        requiredFrames: ["hero_enhancing_0", "hero_alchemy_0", "burst_celestial_0", "burst_crack_0"],
        archetype: "arcane-sanctuary",
        create: () => new ArcaneSanctuaryScene(zone)
      });
    for (let zone of ["cheesesmithing", "crafting", "tailoring", "cooking", "brewing"])
      register({
        zone,
        atlasId: "indoor-workshop",
        atlasVersion: 3,
        requiredFrames: [
          "hero_smithing_0",
          "hero_cheesemaking_0",
          "hero_crafting_0",
          "hero_tailoring_0",
          "hero_cooking_0",
          "hero_brewing_0",
          "station_cheese_press",
          "cheese_burble",
          "cheese_eternal",
          "burst_spark_0"
        ],
        archetype: "indoor-workshop",
        create: () => new IndoorWorkshopScene(zone)
      });
    for (let zone of ["milking", "foraging", "woodcutting", "market", "idle"])
      register({
        zone,
        atlasId: "wilds-town",
        atlasVersion: 3,
        requiredFrames: ["hero_woodcutting_0", "hero_foraging_0", "hero_milking_0", "burst_spark_0"],
        archetype: "wilds-town",
        create: () => new WildsTownScene(zone)
      });
    return registry;
  }

  // src/scenes/scene-manager.ts
  var SceneManager = class {
    atlasCache;
    batcher = new WebGL2SpriteBatcher();
    registry;
    instances = /* @__PURE__ */ new Map();
    canvas = null;
    resizeObserver = null;
    state = INITIAL_MIRROR_STATE;
    activeScene = INITIAL_MIRROR_STATE.zone;
    pinnedScene = null;
    lastActionHrid = INITIAL_MIRROR_STATE.actionHrid;
    lastLabyrinthRoomKey = "";
    activeAtlas = null;
    activeTexture = null;
    loadingAtlasId = null;
    secondaryAtlas = null;
    secondaryTexture = null;
    loadingSecondaryId = null;
    extraAtlases = /* @__PURE__ */ new Map();
    extraTextures = /* @__PURE__ */ new Map();
    loadingExtraIds = /* @__PURE__ */ new Set();
    running = !1;
    rafId = null;
    lastRafTime = 0;
    loadingTime = 0;
    // Performance telemetry
    rafTickCount = 0;
    frameSamples = [];
    maxFrameMs = 0;
    sceneChangeHandler = null;
    handleVisibilityChange = () => {
      this.running && (typeof document < "u" && document.visibilityState === "hidden" ? this.cancelRaf() : (this.lastRafTime = 0, this.scheduleRaf()));
    };
    handleWindowResize = () => {
      this.syncLayout(), this.running || this.renderOnce(0);
    };
    constructor(options) {
      this.atlasCache = new AtlasCache({ baseUrl: options?.atlasBaseUrl }), this.registry = options?.registry ?? createDefaultSceneRegistry(), this.getOrCreateScene(this.activeScene).enter(this.state);
    }
    getRegistry() {
      return this.registry;
    }
    getAtlasCache() {
      return this.atlasCache;
    }
    getActiveScene() {
      return this.activeScene;
    }
    getActiveSceneInstance() {
      return this.getOrCreateScene(this.activeScene);
    }
    getPinnedScene() {
      return this.pinnedScene;
    }
    setSceneChangeHandler(handler) {
      this.sceneChangeHandler = handler;
    }
    getDiagnostics() {
      let layout = this.batcher.getLayout(), avg = this.frameSamples.length > 0 ? this.frameSamples.reduce((acc, v) => acc + v, 0) / this.frameSamples.length : 0, desc = this.getDescriptor(this.activeScene);
      return Object.freeze({
        backend: this.batcher.getBackend(),
        activeScene: this.activeScene,
        liveZone: this.state.zone,
        pinnedScene: this.pinnedScene,
        activeAtlasId: this.activeAtlas?.sceneId ?? null,
        logicalWidth: 480,
        logicalHeight: 270,
        integerScale: layout.scale,
        running: this.running && this.rafId !== null,
        rafTickCount: this.rafTickCount,
        avgFrameMs: Number(avg.toFixed(3)),
        maxFrameMs: Number(this.maxFrameMs.toFixed(3)),
        atlasReady: this.activeAtlas !== null && this.activeAtlas.sceneId === desc.atlasId && (!desc.secondaryAtlasId || this.secondaryAtlas?.sceneId === desc.secondaryAtlasId) && (desc.extraAtlasIds ?? []).every((id) => this.extraAtlases.get(id)?.sceneId === id),
        atlas: this.atlasCache.getDiagnostics()
      });
    }
    mount(canvas) {
      this.canvas = canvas, this.batcher.mount(canvas), this.syncLayout(), typeof ResizeObserver < "u" && canvas.parentElement && (this.resizeObserver = new ResizeObserver(() => this.syncLayout()), this.resizeObserver.observe(canvas.parentElement)), typeof window < "u" && window.addEventListener("resize", this.handleWindowResize), typeof document < "u" && document.addEventListener("visibilitychange", this.handleVisibilityChange), this.ensureSceneAtlas(this.activeScene);
    }
    /**
     * 1:1 Real-Time Auto-Routing:
     * Whenever `pinnedScene === null`, immediately routes `activeScene` to `state.zone`
     * across ALL 14 zones, resetting stale state on `zone` or `actionHrid` change.
     */
    setState(state) {
      let prevActionHrid = this.lastActionHrid, prevLabKey = this.lastLabyrinthRoomKey, lab = state.labyrinth, nextLabKey = lab?.active ? `${lab.floor}:${lab.roomType}:${lab.skillZone ?? ""}:${lab.monsterId ?? ""}` : "";
      this.state = state, this.lastActionHrid = state.actionHrid, this.lastLabyrinthRoomKey = nextLabKey;
      let effectiveZone = resolveEffectiveSceneZone(state);
      if (this.pinnedScene === null && effectiveZone !== this.activeScene) {
        this.switchScene(effectiveZone, !1);
        return;
      }
      let activeInst = this.getOrCreateScene(this.activeScene), labRoomChanged = nextLabKey !== prevLabKey && (nextLabKey !== "" || prevLabKey !== "");
      this.pinnedScene === null && (labRoomChanged || prevActionHrid !== null && state.actionHrid !== null && prevActionHrid !== state.actionHrid) && (activeInst.exit(), activeInst.enter(state)), activeInst.onStateUpdate(state);
    }
    /**
     * Unpins any manual preview and snaps immediately back to live `state.zone`.
     */
    followLive() {
      this.pinnedScene = null;
      let effectiveZone = resolveEffectiveSceneZone(this.state);
      this.activeScene !== effectiveZone ? this.switchScene(effectiveZone, !1) : this.sceneChangeHandler?.(this.activeScene, null);
    }
    /**
     * Switches active full-screen scene.
     * Calls `exit()` on previous scene, evicts unused GPU textures (`gl.deleteTexture`)
     * via `AtlasCache.evictExcept()`, and calls `enter(state)` on the new scene.
     */
    switchScene(zone, pin = !0) {
      let targetZone = this.registry.has(zone) ? zone : "idle";
      pin && (this.pinnedScene = targetZone);
      let nextDesc = this.getDescriptor(targetZone), sameZone = this.activeScene === targetZone, atlasMatches = this.activeAtlas?.sceneId === nextDesc.atlasId, secondaryMatches = !nextDesc.secondaryAtlasId || this.secondaryAtlas?.sceneId === nextDesc.secondaryAtlasId, nextExtraIds = nextDesc.extraAtlasIds ?? [], extrasMatch = nextExtraIds.every((id) => this.extraAtlases.get(id)?.sceneId === id);
      if (sameZone && atlasMatches && secondaryMatches && extrasMatch) {
        this.sceneChangeHandler?.(this.activeScene, this.pinnedScene);
        return;
      }
      sameZone || (this.instances.get(this.activeScene)?.exit(), this.activeScene = targetZone);
      let gl = this.batcher.getWebGLContext(), keepIds = [nextDesc.atlasId];
      nextDesc.secondaryAtlasId && keepIds.push(nextDesc.secondaryAtlasId);
      for (let id of nextExtraIds)
        keepIds.push(id);
      this.atlasCache.evictExcept(gl, keepIds), atlasMatches || (this.activeAtlas = null, this.activeTexture = null), (!nextDesc.secondaryAtlasId || !secondaryMatches) && (this.secondaryAtlas = null, this.secondaryTexture = null);
      let keepExtraSet = new Set(nextExtraIds);
      for (let key of [...this.extraAtlases.keys()])
        keepExtraSet.has(key) || (this.extraAtlases.delete(key), this.extraTextures.delete(key));
      let nextInst = this.getOrCreateScene(targetZone);
      nextInst.enter(this.state), nextInst.onStateUpdate(this.state), this.sceneChangeHandler?.(this.activeScene, this.pinnedScene), !atlasMatches || !secondaryMatches || !extrasMatch ? this.ensureSceneAtlas(targetZone) : this.running && this.renderOnce(0);
    }
    getDescriptor(zone) {
      return this.registry.get(zone) ?? this.registry.get("idle");
    }
    getOrCreateScene(zone) {
      let desc = this.getDescriptor(zone), inst = this.instances.get(desc.zone);
      return inst || (inst = desc.create(), this.instances.set(desc.zone, inst)), inst;
    }
    async ensureSceneAtlas(zone) {
      if (!this.canvas) return;
      let desc = this.getDescriptor(zone), sceneId = desc.atlasId, secondaryId = desc.secondaryAtlasId ?? null, loadPrimary = async () => {
        if (!(this.activeAtlas?.sceneId === sceneId && (this.batcher.getBackend() !== "webgl2" || this.activeTexture)) && this.loadingAtlasId !== sceneId) {
          this.loadingAtlasId = sceneId;
          try {
            let loaded = await this.atlasCache.loadAtlas(sceneId, {
              expectedVersion: desc.atlasVersion,
              requiredFrames: desc.requiredFrames
            });
            if (this.getDescriptor(this.activeScene).atlasId !== sceneId) {
              this.atlasCache.evictScene(this.batcher.getWebGLContext(), sceneId);
              return;
            }
            let gl = this.batcher.getWebGLContext();
            this.activeAtlas = loaded, this.activeTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null, this.batcher.bindAtlas(loaded, this.activeTexture), this.renderOnce(0);
          } catch {
          } finally {
            this.loadingAtlasId === sceneId && (this.loadingAtlasId = null);
          }
        }
      }, loadSecondary = async () => {
        if (secondaryId && !(this.secondaryAtlas?.sceneId === secondaryId && (this.batcher.getBackend() !== "webgl2" || this.secondaryTexture)) && this.loadingSecondaryId !== secondaryId) {
          this.loadingSecondaryId = secondaryId;
          try {
            let loaded = await this.atlasCache.loadAtlas(secondaryId, {
              expectedVersion: desc.secondaryAtlasVersion
            });
            if (this.getDescriptor(this.activeScene).secondaryAtlasId !== secondaryId) {
              this.atlasCache.evictScene(this.batcher.getWebGLContext(), secondaryId);
              return;
            }
            let gl = this.batcher.getWebGLContext();
            this.secondaryAtlas = loaded, this.secondaryTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null, this.renderOnce(0);
          } catch {
          } finally {
            this.loadingSecondaryId === secondaryId && (this.loadingSecondaryId = null);
          }
        }
      }, extraIds = desc.extraAtlasIds ?? [], loadExtra = async (extraId) => {
        if (!(this.extraAtlases.get(extraId)?.sceneId === extraId && (this.batcher.getBackend() !== "webgl2" || this.extraTextures.get(extraId))) && !this.loadingExtraIds.has(extraId)) {
          this.loadingExtraIds.add(extraId);
          try {
            let loaded = await this.atlasCache.loadAtlas(extraId);
            if (!(this.getDescriptor(this.activeScene).extraAtlasIds ?? []).includes(extraId)) {
              this.atlasCache.evictScene(this.batcher.getWebGLContext(), extraId);
              return;
            }
            let gl = this.batcher.getWebGLContext();
            this.extraAtlases.set(extraId, loaded), this.extraTextures.set(
              extraId,
              gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null
            ), this.renderOnce(0);
          } catch {
          } finally {
            this.loadingExtraIds.delete(extraId);
          }
        }
      };
      await Promise.all([loadPrimary(), loadSecondary(), ...extraIds.map((id) => loadExtra(id))]);
    }
    start() {
      this.running || (this.running = !0, this.lastRafTime = 0, this.syncLayout(), this.ensureSceneAtlas(this.activeScene), (typeof document > "u" || document.visibilityState !== "hidden") && this.scheduleRaf());
    }
    stop() {
      this.running = !1, this.cancelRaf();
    }
    destroy() {
      this.stop(), this.instances.get(this.activeScene)?.exit(), this.instances.clear(), this.resizeObserver && (this.resizeObserver.disconnect(), this.resizeObserver = null), typeof window < "u" && window.removeEventListener("resize", this.handleWindowResize), typeof document < "u" && document.removeEventListener("visibilitychange", this.handleVisibilityChange), this.atlasCache.disposeAll(this.batcher.getWebGLContext()), this.batcher.destroy(), this.canvas = null;
    }
    scheduleRaf() {
      this.rafId !== null || !this.running || typeof document < "u" && document.visibilityState === "hidden" || typeof requestAnimationFrame > "u" || (this.rafId = requestAnimationFrame(this.onFrame));
    }
    cancelRaf() {
      this.rafId !== null && typeof cancelAnimationFrame < "u" && (cancelAnimationFrame(this.rafId), this.rafId = null);
    }
    onFrame = (now) => {
      if (this.rafId = null, !this.running || typeof document < "u" && document.visibilityState === "hidden")
        return;
      this.rafTickCount += 1;
      let dtSec = this.lastRafTime > 0 ? Math.min(0.05, (now - this.lastRafTime) / 1e3) : 1 / 60;
      this.lastRafTime = now;
      let t0 = typeof performance < "u" ? performance.now() : now;
      this.renderOnce(dtSec);
      let frameMs = (typeof performance < "u" ? performance.now() : now) - t0;
      this.frameSamples.push(frameMs), this.frameSamples.length > 120 && this.frameSamples.shift(), frameMs > this.maxFrameMs && (this.maxFrameMs = frameMs), this.scheduleRaf();
    };
    renderOnce(dtSec) {
      if (!this.canvas) return;
      this.batcher.beginFrame(0.028, 0.032, 0.078);
      let desc = this.getDescriptor(this.activeScene), inst = this.getOrCreateScene(this.activeScene);
      if (inst.update(dtSec), this.activeAtlas && this.activeAtlas.sceneId === desc.atlasId) {
        this.batcher.bindAtlas(this.activeAtlas, this.activeTexture);
        let secBinding = desc.secondaryAtlasId && this.secondaryAtlas?.sceneId === desc.secondaryAtlasId ? { atlas: this.secondaryAtlas, texture: this.secondaryTexture } : null, extraBindings = null;
        if (desc.extraAtlasIds && desc.extraAtlasIds.length > 0) {
          extraBindings = /* @__PURE__ */ new Map();
          for (let id of desc.extraAtlasIds) {
            let atlas = this.extraAtlases.get(id);
            atlas && atlas.sceneId === id && extraBindings.set(id, { atlas, texture: this.extraTextures.get(id) ?? null });
          }
        }
        inst.render(this.batcher, this.activeAtlas, this.state, secBinding, extraBindings);
      } else {
        this.loadingTime += dtSec;
        let meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
        this.batcher.drawPlaceholderBackdrop(this.loadingTime, meta.accent);
      }
    }
    syncLayout() {
      if (!this.canvas) return;
      let parent = this.canvas.parentElement, w = parent ? parent.clientWidth : typeof window < "u" ? window.innerWidth : 480, h = parent ? parent.clientHeight : typeof window < "u" ? window.innerHeight : 270;
      w > 0 && h > 0 && this.batcher.resizeToContainer(w, h);
    }
  };

  // src/scenes/mini-overworld.ts
  var OVERWORLD_REGIONS = Object.freeze([
    { zone: "combat", category: "flagship", status: "active", icon: "\u2694", subtitle: "Boss Arena \xB7 Hi-Bit WebGL2 Combat" },
    { zone: "enhancing", category: "arcane", status: "active", icon: "\u2726", subtitle: "Arcane Sanctuary \xB7 Enhancement Altar" },
    { zone: "alchemy", category: "arcane", status: "active", icon: "\u2697", subtitle: "Arcane Sanctuary \xB7 Emerald Cauldron" },
    { zone: "labyrinth", category: "arcane", status: "active", icon: "\u{1F3DB}", subtitle: "Arcane Sanctuary \xB7 Shroud Labyrinth" },
    { zone: "cheesesmithing", category: "production", status: "active", icon: "\u{1F528}", subtitle: "Indoor Workshop \xB7 Cheese Forge Anvil" },
    { zone: "crafting", category: "production", status: "active", icon: "\u{1F3F9}", subtitle: "Indoor Workshop \xB7 Artisan Workbench" },
    { zone: "tailoring", category: "production", status: "active", icon: "\u{1F9F5}", subtitle: "Indoor Workshop \xB7 Astral Spinning Loom" },
    { zone: "cooking", category: "production", status: "active", icon: "\u{1F373}", subtitle: "Indoor Workshop \xB7 Pixel Hearth Stove" },
    { zone: "brewing", category: "production", status: "active", icon: "\u{1F375}", subtitle: "Indoor Workshop \xB7 Jade Tea Kiln" },
    { zone: "milking", category: "gathering", status: "active", icon: "\u{1F95B}", subtitle: "Wilds & Town \xB7 Sacred Pasture" },
    { zone: "foraging", category: "gathering", status: "active", icon: "\u{1F33F}", subtitle: "Wilds & Town \xB7 Starlit Garden" },
    { zone: "woodcutting", category: "gathering", status: "active", icon: "\u{1FA93}", subtitle: "Wilds & Town \xB7 Ancient Starlight Grove" },
    { zone: "market", category: "arcane", status: "active", icon: "\u2696", subtitle: "Wilds & Town \xB7 Galactic Market Plaza" }
  ]), MiniOverworldDrawer = class {
    callbacks;
    rootEl = null;
    open = !1;
    activeZone = "idle";
    liveZone = "idle";
    pinnedZone = null;
    cardButtons = /* @__PURE__ */ new Map();
    cardBadges = /* @__PURE__ */ new Map();
    constructor(callbacks) {
      this.callbacks = callbacks;
    }
    mount(container) {
      if (this.rootEl) return;
      let backdrop = document.createElement("div");
      backdrop.id = "mwi-pw-overworld-drawer", backdrop.className = "mwi-pw-overworld-backdrop", backdrop.setAttribute("role", "dialog"), backdrop.setAttribute("aria-label", "Mini-Overworld Map"), backdrop.setAttribute("aria-hidden", "true"), backdrop.addEventListener("click", (ev) => {
        ev.target === backdrop && this.close();
      });
      let panel = document.createElement("div");
      panel.className = "mwi-pw-overworld-panel";
      let header = document.createElement("div");
      header.className = "mwi-pw-overworld-header";
      let titleWrap = document.createElement("div"), title = document.createElement("div");
      title.className = "mwi-pw-overworld-title", title.textContent = "\u{1F5FA} \u94F6\u6CB3\u50CF\u7D20\u754C \xB7 MINI-OVERWORLD";
      let sub = document.createElement("div");
      sub.className = "mwi-pw-overworld-sub", sub.textContent = "All 13 MWI Skill Scenes Active \xB7 1:1 Auto-Synced with Live Activity", titleWrap.append(title, sub);
      let closeBtn = document.createElement("button");
      closeBtn.type = "button", closeBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close", closeBtn.textContent = "\u2715", closeBtn.title = "Close Mini-Overworld", closeBtn.addEventListener("click", () => this.close()), header.append(titleWrap, closeBtn);
      let grid = document.createElement("div");
      grid.className = "mwi-pw-overworld-grid";
      for (let region of OVERWORLD_REGIONS) {
        let meta = ZONE_MAP[region.zone], btn = document.createElement("button");
        btn.type = "button", btn.className = `mwi-pw-region-card mwi-pw-region-${region.status}`, btn.setAttribute("data-overworld-zone", region.zone);
        let topRow = document.createElement("div");
        topRow.className = "mwi-pw-region-top";
        let iconName = document.createElement("span");
        iconName.className = "mwi-pw-region-name", iconName.textContent = `${region.icon} ${meta.labelCn} \xB7 ${meta.labelEn}`;
        let badge = document.createElement("span");
        badge.className = "mwi-pw-region-badge mwi-pw-badge-active", badge.textContent = "ACTIVE", topRow.append(iconName, badge);
        let desc = document.createElement("div");
        desc.className = "mwi-pw-region-desc", desc.textContent = region.subtitle, btn.append(topRow, desc), btn.addEventListener("click", () => {
          this.callbacks.onSelectZone(region.zone), this.close();
        }), this.cardButtons.set(region.zone, btn), this.cardBadges.set(region.zone, badge), grid.appendChild(btn);
      }
      panel.append(header, grid), backdrop.appendChild(panel), container.appendChild(backdrop), this.rootEl = backdrop, this.syncCards();
    }
    isOpen() {
      return this.open;
    }
    openDrawer() {
      this.open = !0, this.rootEl?.classList.add("mwi-pw-overworld-open"), this.rootEl?.setAttribute("aria-hidden", "false"), this.syncCards();
    }
    close() {
      this.open && (this.open = !1, this.rootEl?.classList.remove("mwi-pw-overworld-open"), this.rootEl?.setAttribute("aria-hidden", "true"), this.callbacks.onClose());
    }
    toggle() {
      return this.open ? this.close() : this.openDrawer(), this.open;
    }
    setZones(activeSceneZone, liveMirrorZone, pinnedSceneZone = null) {
      this.activeZone = activeSceneZone, this.liveZone = liveMirrorZone, this.pinnedZone = pinnedSceneZone, this.syncCards();
    }
    syncCards() {
      for (let [zone, btn] of this.cardButtons) {
        let isLive = zone === this.liveZone, isPreview = this.pinnedZone !== null && zone === this.activeZone && !isLive;
        btn.classList.toggle("mwi-pw-region-selected", zone === this.activeZone), btn.classList.toggle("mwi-pw-region-live", isLive), btn.classList.toggle("mwi-pw-region-preview", isPreview);
        let badge = this.cardBadges.get(zone);
        badge && (isLive ? (badge.className = "mwi-pw-region-badge mwi-pw-badge-live", badge.textContent = "LIVE") : isPreview ? (badge.className = "mwi-pw-region-badge mwi-pw-badge-preview", badge.textContent = "PREVIEW") : (badge.className = "mwi-pw-region-badge mwi-pw-badge-active", badge.textContent = "ACTIVE"));
      }
    }
    destroy() {
      this.cardButtons.clear(), this.cardBadges.clear(), this.rootEl?.remove(), this.rootEl = null;
    }
  };

  // src/world/shell.ts
  var LABYRINTH_SKILL_ROOM_LABELS = Object.freeze({
    milking: "\u6324\u5976\u623F",
    foraging: "\u91C7\u6458\u623F",
    woodcutting: "\u4F10\u6728\u623F",
    cheesesmithing: "\u5976\u916A\u953B\u9020\u623F",
    crafting: "\u5236\u4F5C\u623F",
    tailoring: "\u7F1D\u7EAB\u623F",
    cooking: "\u70F9\u996A\u623F",
    brewing: "\u51B2\u6CE1\u623F",
    alchemy: "\u70BC\u91D1\u623F",
    enhancing: "\u5F3A\u5316\u623F"
  });
  function formatLabyrinthHudSummary(lab) {
    let floorTag = `\u8FF7\u5BAB F${lab.floor}`;
    if (lab.roomType === "combat") {
      let foe = lab.monsterName ?? lab.monsterId ?? "\u8FF7\u5BAB\u602A\u7269", lvl = lab.monsterLevel != null ? ` Lv.${lab.monsterLevel}` : "", rem = lab.remainingSec != null ? ` \xB7 ${Math.max(0, Math.round(lab.remainingSec))}s` : "";
      return `${floorTag} \xB7 ${foe}${lvl}${rem}`;
    }
    if (lab.roomType === "skilling") {
      let roomLabel = (lab.skillZone && LABYRINTH_SKILL_ROOM_LABELS[lab.skillZone]) ?? "\u6280\u80FD\u623F", pct = Math.round(lab.roomProgress * 100), rem = lab.remainingSec != null ? ` \xB7 ${Math.max(0, Math.round(lab.remainingSec))}s` : "";
      return `${floorTag} \xB7 ${roomLabel} (${pct}%${rem})`;
    }
    return lab.roomType === "treasure" ? `${floorTag} \xB7 \u5B9D\u85CF\u623F` : `${floorTag} \xB7 \u4F20\u9001\u5C42 (\u2192 F${lab.floor + 1})`;
  }
  var SHELL_STYLE_ID = "mwi-pw-shell-style", TOGGLE_BTN_ID = "mwi-pw-toggle-btn", OVERLAY_ID = "mwi-pw-overlay", SHELL_CSS = (
    /* css */
    `
/* === MWI \xB7 Pixel World \u2014 Clean Panoramic World Toggle Shell === */
#${TOGGLE_BTN_ID} {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  margin-left: auto;
  font-family: "Courier New", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: #e6ecff;
  background: linear-gradient(180deg, #212a52 0%, #13172b 100%);
  border: 2px solid #7ec8ff;
  border-radius: 0;
  box-shadow:
    inset 0 0 0 2px #232b4d,
    0 0 10px rgba(126, 200, 255, 0.42);
  cursor: pointer;
  user-select: none;
  z-index: 9998;
  transition: transform 100ms steps(2, end), box-shadow 120ms ease;
}

#${TOGGLE_BTN_ID}:hover {
  background: linear-gradient(180deg, #2d3a70 0%, #1a203c 100%);
  box-shadow:
    inset 0 0 0 2px #3d4b80,
    0 0 16px rgba(126, 200, 255, 0.72);
}

#${TOGGLE_BTN_ID}.mwi-pw-floating {
  position: fixed;
  top: 10px;
  right: 14px;
}

#${OVERLAY_ID} {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  background: #060813;
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.65);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-10px);
  transition: opacity 160ms ease, transform 160ms ease, height 180ms ease;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #e6ecff;
}

#${OVERLAY_ID}.mwi-pw-open {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}

#${OVERLAY_ID}.mwi-pw-mode-fullscreen {
  height: 100vh;
}

#${OVERLAY_ID}.mwi-pw-mode-halfscreen {
  height: 50vh;
  bottom: auto;
  border-bottom: 3px solid #3d4b80;
}

.mwi-pw-hud {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 14px;
  background: rgba(13, 17, 34, 0.86);
  border-bottom: 2px solid #3d4b80;
  box-shadow: inset 0 -2px 0 0 #232b4d;
  flex-wrap: wrap;
}

.mwi-pw-hud-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.mwi-pw-brand {
  font-size: 13px;
  font-weight: 700;
  color: #7ec8ff;
  text-shadow: 1px 1px 0 #080a12;
  white-space: nowrap;
}

.mwi-pw-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  background: rgba(9, 12, 24, 0.9);
  border: 2px solid #2b355e;
  font-size: 12px;
  color: #e6ecff;
  max-width: min(720px, 60vw);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mwi-pw-status-dot {
  width: 8px;
  height: 8px;
  background: #7ec8ff;
  flex-shrink: 0;
}

.mwi-pw-hud-btn {
  padding: 4px 10px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  color: #e6ecff;
  background: #1a203c;
  border: 2px solid #3d4b80;
  border-radius: 0;
  box-shadow: inset 0 -2px 0 0 #232b4d;
  cursor: pointer;
  white-space: nowrap;
}

.mwi-pw-hud-btn:hover {
  background: #253059;
  border-color: #7ec8ff;
}

.mwi-pw-hud-btn-live {
  border-color: #46d991;
  color: #d6ffea;
  background: #143628;
}

.mwi-pw-hud-btn-live:hover {
  border-color: #7effbe;
  background: #1e4d3a;
}

.mwi-pw-hud-btn-close {
  border-color: #8f3d58;
  color: #ffd6e0;
}

.mwi-pw-hud-btn-close:hover {
  border-color: #ff6b8b;
  background: #471d2c;
}

.mwi-pw-stage {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #060813;
  overflow: hidden;
}

.mwi-pw-canvas {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: block;
}

.mwi-pw-combat-labels {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  overflow: hidden;
}

.mwi-pw-actor-tag {
  position: absolute;
  transform: translate(-50%, -100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.15;
  text-shadow: 1px 1px 0 #050712, -1px -1px 0 #050712, 1px -1px 0 #050712, -1px 1px 0 #050712;
}

.mwi-pw-actor-name {
  padding: 1px 6px;
  background: rgba(8, 11, 24, 0.78);
  border: 1px solid rgba(110, 148, 220, 0.45);
  color: #e6f2ff;
}

.mwi-pw-actor-tag.is-enemy .mwi-pw-actor-name {
  border-color: rgba(240, 102, 134, 0.52);
  color: #ffe2ea;
}

.mwi-pw-actor-tag.is-downed {
  opacity: 0.58;
}

.mwi-pw-actor-tag.is-downed .mwi-pw-actor-name {
  border-color: rgba(150, 158, 178, 0.45);
  color: #a8b0c4;
  text-decoration: line-through;
}

.mwi-pw-actor-cast {
  padding: 1px 5px;
  font-size: 11px;
  background: rgba(12, 42, 26, 0.88);
  border: 1px solid #3de085;
  color: #9effbe;
}

.mwi-pw-biome-banner {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 700;
  color: #dbe8ff;
  background: rgba(9, 12, 26, 0.84);
  border: 1px solid #3d528a;
  white-space: nowrap;
}

.mwi-pw-upcoming-card {
  position: absolute;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 440px;
  padding: 22px 26px;
  text-align: center;
  background: rgba(11, 14, 29, 0.9);
  border: 2px solid #4e63a8;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7), inset 0 0 0 2px #1c2444;
}

.mwi-pw-upcoming-badge {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
  color: #ffd166;
  background: rgba(56, 42, 16, 0.8);
  border: 1px solid #b58932;
}

.mwi-pw-upcoming-title {
  font-size: 20px;
  font-weight: 700;
  color: #e6ecff;
}

.mwi-pw-upcoming-desc {
  font-size: 12px;
  line-height: 1.5;
  color: #a6b4de;
}

.mwi-pw-overworld-backdrop {
  position: absolute;
  inset: 0;
  z-index: 6;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 56px 20px 20px 20px;
  background: rgba(5, 7, 17, 0.72);
  backdrop-filter: blur(2px);
}

.mwi-pw-overworld-backdrop.mwi-pw-overworld-open {
  display: flex;
}

.mwi-pw-overworld-panel {
  width: min(760px, 94vw);
  max-height: min(620px, 84vh);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  background: #0d1124;
  border: 2px solid #6ba6e8;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.82), inset 0 0 0 2px #1f284c;
  overflow-y: auto;
}

.mwi-pw-overworld-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 2px solid #25305a;
}

.mwi-pw-overworld-title {
  font-size: 15px;
  font-weight: 700;
  color: #8ad4ff;
  letter-spacing: 0.5px;
}

.mwi-pw-overworld-sub {
  margin-top: 3px;
  font-size: 11px;
  color: #9aa8d4;
}

.mwi-pw-overworld-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 8px;
}

.mwi-pw-region-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 11px;
  text-align: left;
  font-family: inherit;
  color: #dbe4ff;
  background: #141a33;
  border: 2px solid #2b3763;
  cursor: pointer;
}

.mwi-pw-region-card:hover {
  background: #1c2447;
  border-color: #7ec8ff;
}

.mwi-pw-region-card.mwi-pw-region-active {
  background: linear-gradient(180deg, #1b2242 0%, #12172e 100%);
  border-color: #36477a;
}

.mwi-pw-region-card.mwi-pw-region-live {
  background: linear-gradient(180deg, #15382c 0%, #102026 100%);
  border-color: #46d991;
  box-shadow: 0 0 12px rgba(70, 217, 145, 0.28);
}

.mwi-pw-region-card.mwi-pw-region-preview {
  background: linear-gradient(180deg, #2b1d4e 0%, #171734 100%);
  border-color: #c792ff;
  box-shadow: 0 0 12px rgba(199, 146, 255, 0.28);
}

.mwi-pw-region-card.mwi-pw-region-selected {
  border-color: #7ec8ff;
  box-shadow: inset 0 0 0 1px #7ec8ff;
}

.mwi-pw-region-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.mwi-pw-region-name {
  font-size: 12px;
  font-weight: 700;
  color: #eef3ff;
}

.mwi-pw-region-badge {
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.mwi-pw-badge-active {
  color: #dbe6ff;
  background: #253363;
  border: 1px solid #4860a8;
}

.mwi-pw-badge-live {
  color: #0b2418;
  background: #52e89d;
}

.mwi-pw-badge-preview {
  color: #1a102e;
  background: #cfa2ff;
}

.mwi-pw-region-desc {
  font-size: 11px;
  color: #98a6d4;
}
`
  );
  function injectShellStyle() {
    if (typeof document > "u" || document.getElementById(SHELL_STYLE_ID)) return;
    if (typeof GM_addStyle == "function")
      try {
        GM_addStyle(SHELL_CSS);
        return;
      } catch {
      }
    let style = document.createElement("style");
    style.id = SHELL_STYLE_ID, style.textContent = SHELL_CSS, (document.head ?? document.documentElement).appendChild(style);
  }
  var PanoramicWorldShell = class {
    engine;
    callbacks;
    mode;
    open = !1;
    toggleBtn = null;
    overlayEl = null;
    statusDotEl = null;
    statusTextEl = null;
    followLiveBtnEl = null;
    modeBtnEl = null;
    combatLabelsEl = null;
    overworldDrawer = null;
    mountObserver = null;
    observerRafId = null;
    lastMirrorZone = "idle";
    lastState = null;
    handleKeyDown = (event) => {
      event.key === "Escape" && (this.overworldDrawer?.isOpen() ? this.overworldDrawer.close() : this.open && this.close());
    };
    constructor(engine, initialMode, callbacks) {
      this.engine = engine, this.mode = initialMode, this.callbacks = callbacks;
    }
    mount() {
      typeof document > "u" || (injectShellStyle(), this.ensureToggleButton(), this.ensureOverlay(), this.syncHudControls(), document.addEventListener("keydown", this.handleKeyDown), typeof MutationObserver < "u" && !this.mountObserver && (this.mountObserver = new MutationObserver(() => {
        if (this.observerRafId !== null) return;
        let schedule = typeof requestAnimationFrame == "function" ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16);
        this.observerRafId = schedule(() => {
          this.observerRafId = null, document.getElementById(TOGGLE_BTN_ID) || this.ensureToggleButton();
        });
      }), document.body && this.mountObserver.observe(document.body, {
        childList: !0,
        subtree: !0
      })));
    }
    isOpen() {
      return this.open;
    }
    getMode() {
      return this.mode;
    }
    openWorld() {
      this.overlayEl || this.ensureOverlay(), this.open = !0, this.overlayEl?.classList.add("mwi-pw-open"), this.overlayEl?.setAttribute("aria-hidden", "false"), this.engine.start();
    }
    close() {
      this.open = !1, this.overworldDrawer?.close(), this.overlayEl?.classList.remove("mwi-pw-open"), this.overlayEl?.setAttribute("aria-hidden", "true"), this.engine.stop();
    }
    openOverworld() {
      this.open || this.openWorld(), this.overworldDrawer?.openDrawer();
    }
    closeOverworld() {
      this.overworldDrawer?.close();
    }
    toggleOverworld() {
      return this.open || this.openWorld(), this.overworldDrawer?.toggle() ?? !1;
    }
    toggleWorld() {
      return this.open ? this.close() : this.openWorld(), this.open;
    }
    setMode(mode) {
      this.mode = mode, this.overlayEl && (this.overlayEl.classList.toggle(
        "mwi-pw-mode-fullscreen",
        mode === "fullscreen"
      ), this.overlayEl.classList.toggle(
        "mwi-pw-mode-halfscreen",
        mode === "halfscreen"
      )), this.syncHudControls(), this.callbacks.onModeChange(mode);
    }
    updateState(state) {
      this.lastMirrorZone = state.zone, this.lastState = state, this.engine.setState(state), this.renderHud(state);
    }
    refreshHud() {
      this.lastState && this.renderHud(this.lastState);
    }
    renderHud(state) {
      let activeScene = this.engine.getActiveScene?.() ?? state.zone, pinnedScene = this.engine.getPinnedScene?.() ?? null;
      if (this.overworldDrawer?.setZones(activeScene, state.zone, pinnedScene), this.syncFollowLiveButton(pinnedScene), !this.statusTextEl || !this.statusDotEl) return;
      let meta = ZONE_MAP[state.zone] ?? ZONE_MAP.idle, pct = Math.round(state.progress * 100), countInfo = state.currentCount !== null ? state.maxCount !== null && state.maxCount > 0 ? ` [${state.currentCount}/${state.maxCount}]` : ` [\xD7${state.currentCount}]` : "", monsterInfo = state.zone === "combat" && state.monsterName && !state.actionName.includes(state.monsterName) ? ` \xB7 \u2694 ${state.monsterName}` : "", liveEffectiveZone = resolveEffectiveSceneZone(state), previewPrefix = pinnedScene !== null && pinnedScene !== liveEffectiveZone ? `[PREVIEW: ${getZoneLabel(pinnedScene)}] \xB7 LIVE: ` : "";
      if (this.statusDotEl.style.backgroundColor = meta.accent, state.labyrinth?.active) {
        let labSummary = formatLabyrinthHudSummary(state.labyrinth);
        this.statusTextEl.textContent = `${previewPrefix}${state.characterName} \xB7 ${labSummary}`;
      } else
        this.statusTextEl.textContent = `${previewPrefix}${state.characterName} \xB7 ${getZoneLabel(state.zone)} \xB7 ${state.actionName}${monsterInfo}${countInfo} (${pct}%)`;
      this.syncCombatLabels(state, activeScene);
    }
    syncCombatLabels(state, activeScene) {
      let layer = this.combatLabelsEl;
      if (!layer) return;
      if (activeScene !== "combat" || state.combat.allies.length === 0 && state.combat.enemies.length === 0) {
        layer.childElementCount > 0 && (layer.textContent = ""), layer.style.display = "none";
        return;
      }
      layer.style.display = "block";
      let frag = document.createDocumentFragment(), allySlots = computeFormationSlots(Math.max(1, state.combat.allies.length), "ally"), enemySlots = computeFormationSlots(Math.max(1, state.combat.enemies.length), "enemy"), addTag = (name, hp, maxHp, alive, isAlly, castName, slotX, slotY) => {
        let tag = document.createElement("div");
        tag.className = `mwi-pw-actor-tag${isAlly ? "" : " is-enemy"}${alive ? "" : " is-downed"}`, tag.style.left = `${slotX / 480 * 100}%`, tag.style.top = `${(slotY - 56) / 270 * 100}%`;
        let nameEl = document.createElement("span");
        if (nameEl.className = "mwi-pw-actor-name", nameEl.textContent = alive ? `${name} [${Math.round(hp)}/${Math.round(maxHp)}]` : `${name} [0/${Math.round(maxHp)} \xB7 \u9635\u4EA1]`, tag.appendChild(nameEl), alive && castName) {
          let castEl = document.createElement("span");
          castEl.className = "mwi-pw-actor-cast", castEl.textContent = `\u2726 ${castName}`, tag.appendChild(castEl);
        }
        frag.appendChild(tag);
      };
      state.combat.allies.forEach((a, i) => {
        let slot = allySlots[Math.min(i, allySlots.length - 1)];
        addTag(a.name, a.hp, a.maxHp, a.alive, !0, a.castingAbilityName, slot.x, slot.y);
      }), state.combat.enemies.forEach((e, i) => {
        let slot = enemySlots[Math.min(i, enemySlots.length - 1)];
        addTag(e.name, e.hp, e.maxHp, e.alive, !1, e.castingAbilityName, slot.x, slot.y);
      });
      let biome = getCombatBiome(state.combat.combatZoneId), banner = document.createElement("div");
      if (banner.className = "mwi-pw-biome-banner", state.labyrinth?.active && state.labyrinth.roomType === "combat") {
        let rem = state.labyrinth.remainingSec != null ? ` \xB7 ${Math.max(0, Math.round(state.labyrinth.remainingSec))}s` : "";
        banner.textContent = `\u2694 \u8FF7\u5BAB F${state.labyrinth.floor} \xB7 ${biome.nameCn} \xB7 ${biome.nameEn} (${state.combat.allies.length}v${state.combat.enemies.length}${rem})`;
      } else
        banner.textContent = `\u2694 ${biome.nameCn} \xB7 ${biome.nameEn} (${state.combat.allies.length}v${state.combat.enemies.length})`;
      frag.appendChild(banner), layer.textContent = "", layer.appendChild(frag);
    }
    syncFollowLiveButton(pinnedScene) {
      this.followLiveBtnEl && (this.followLiveBtnEl.style.display = pinnedScene !== null ? "inline-flex" : "none");
    }
    syncHudControls() {
      this.modeBtnEl && (this.modeBtnEl.textContent = this.mode === "fullscreen" ? "\u6A21\u5F0F: \u5168\u5C4F / Full" : "\u6A21\u5F0F: \u534A\u5C4F / Half");
    }
    destroy() {
      this.close(), this.engine.destroy(), this.observerRafId !== null && typeof cancelAnimationFrame == "function" && (cancelAnimationFrame(this.observerRafId), this.observerRafId = null), this.overworldDrawer?.destroy(), this.overworldDrawer = null, this.mountObserver && (this.mountObserver.disconnect(), this.mountObserver = null), typeof document < "u" && document.removeEventListener("keydown", this.handleKeyDown), this.toggleBtn?.remove(), this.overlayEl?.remove(), this.toggleBtn = null, this.overlayEl = null;
    }
    ensureToggleButton() {
      let btn = document.getElementById(TOGGLE_BTN_ID);
      btn || (btn = document.createElement("button"), btn.id = TOGGLE_BTN_ID, btn.type = "button", btn.textContent = "\u2726 \u50CF\u7D20\u4E16\u754C", btn.title = "\u2726 \u8FDB\u5165\u50CF\u7D20\u4E16\u754C / Pixel World", btn.addEventListener("click", () => this.toggleWorld())), this.toggleBtn = btn;
      let header = queryFirst(MWI_SELECTORS.header);
      header ? (btn.classList.remove("mwi-pw-floating"), btn.parentElement !== header && header.appendChild(btn)) : document.body && btn.parentElement !== document.body && (btn.classList.add("mwi-pw-floating"), document.body.appendChild(btn));
    }
    ensureOverlay() {
      if (this.overlayEl && document.body?.contains(this.overlayEl)) return;
      let overlay = document.createElement("div");
      overlay.id = OVERLAY_ID, overlay.className = `mwi-pw-mode-${this.mode}`, overlay.setAttribute("role", "dialog"), overlay.setAttribute("aria-label", "MWI Pixel World"), overlay.setAttribute("aria-hidden", "true");
      let hud = document.createElement("div");
      hud.className = "mwi-pw-hud";
      let leftGroup = document.createElement("div");
      leftGroup.className = "mwi-pw-hud-group";
      let brand = document.createElement("span");
      brand.className = "mwi-pw-brand", brand.textContent = "\u2726 MWI \xB7 PIXEL WORLD";
      let statusChip = document.createElement("div");
      statusChip.className = "mwi-pw-status-chip";
      let statusDot = document.createElement("span");
      statusDot.className = "mwi-pw-status-dot";
      let statusText = document.createElement("span");
      statusText.textContent = "Adventurer \xB7 \u661F\u5149\u5E7F\u573A \xB7 Idle (0%)", statusChip.append(statusDot, statusText), leftGroup.append(brand, statusChip);
      let rightGroup = document.createElement("div");
      rightGroup.className = "mwi-pw-hud-group";
      let followLiveBtn = document.createElement("button");
      followLiveBtn.type = "button", followLiveBtn.id = "mwi-pw-follow-live-btn", followLiveBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-live", followLiveBtn.textContent = "\u21A9 \u56DE\u5230\u5F53\u524D\u6D3B\u52A8 / Follow Live", followLiveBtn.title = "Snap back to your live MWI activity scene", followLiveBtn.style.display = "none", followLiveBtn.addEventListener("click", () => {
        this.engine.followLive?.(), this.syncFollowLiveButton(this.engine.getPinnedScene?.() ?? null);
      });
      let overworldBtn = document.createElement("button");
      overworldBtn.type = "button", overworldBtn.id = "mwi-pw-overworld-btn", overworldBtn.className = "mwi-pw-hud-btn", overworldBtn.textContent = "\u{1F5FA} \u4E16\u754C\u5730\u56FE / Map", overworldBtn.title = "Open Mini-Overworld Region Map", overworldBtn.addEventListener("click", () => this.toggleOverworld());
      let modeBtn = document.createElement("button");
      modeBtn.type = "button", modeBtn.className = "mwi-pw-hud-btn", modeBtn.addEventListener("click", () => {
        this.setMode(this.mode === "fullscreen" ? "halfscreen" : "fullscreen");
      });
      let closeBtn = document.createElement("button");
      closeBtn.type = "button", closeBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close", closeBtn.textContent = "\u2715 \u5173\u95ED", closeBtn.title = "Close Pixel World (ESC)", closeBtn.addEventListener("click", () => this.close()), rightGroup.append(followLiveBtn, overworldBtn, modeBtn, closeBtn), hud.append(leftGroup, rightGroup);
      let stage = document.createElement("div");
      stage.className = "mwi-pw-stage";
      let canvas = document.createElement("canvas");
      canvas.className = "mwi-pw-canvas";
      let combatLabels = document.createElement("div");
      combatLabels.className = "mwi-pw-combat-labels", combatLabels.style.display = "none", stage.append(canvas, combatLabels), overlay.append(hud, stage), document.body?.appendChild(overlay);
      let drawer = new MiniOverworldDrawer({
        onSelectZone: (zone) => {
          this.engine.switchScene?.(zone, !0);
          let pinned = this.engine.getPinnedScene?.() ?? zone;
          drawer.setZones(zone, this.lastMirrorZone, pinned), this.syncFollowLiveButton(pinned);
        },
        onClose: () => {
        }
      });
      drawer.mount(overlay), this.overlayEl = overlay, this.statusDotEl = statusDot, this.statusTextEl = statusText, this.followLiveBtnEl = followLiveBtn, this.modeBtnEl = modeBtn, this.combatLabelsEl = combatLabels, this.overworldDrawer = drawer, this.engine.setSceneChangeHandler?.((zone, pinned) => {
        this.overworldDrawer?.setZones(zone, this.lastMirrorZone, pinned), this.syncFollowLiveButton(pinned), this.refreshHud();
      }), this.engine.mount(canvas);
    }
  };

  // src/index.ts
  function bootstrap() {
    if (typeof window > "u" || typeof document > "u" || window.__MWI_PIXEL_WORLD__) return;
    let storage = createStorageAdapter(), prefs = loadPreferences(storage), mirror = new MwiStateMirror({ pollIntervalMs: 500 }), engine = new SceneManager(), shell = new PanoramicWorldShell(engine, prefs.worldMode, {
      onModeChange(mode) {
        savePreferences({ worldMode: mode }, storage);
      }
    });
    shell.mount(), mirror.subscribe((state) => {
      shell.updateState(state);
    }), mirror.start(), window.__MWI_PIXEL_WORLD__ = {
      version: "0.9.2",
      openWorld: () => shell.openWorld(),
      closeWorld: () => shell.close(),
      toggleWorld: () => shell.toggleWorld(),
      openOverworld: () => shell.openOverworld(),
      closeOverworld: () => shell.closeOverworld(),
      toggleOverworld: () => shell.toggleOverworld(),
      switchScene: (zone) => {
        engine.switchScene(zone, !0), shell.refreshHud();
      },
      followLive: () => {
        engine.followLive(), shell.refreshHud();
      },
      getPinnedScene: () => engine.getPinnedScene(),
      setMode: (mode) => shell.setMode(mode),
      getState: () => mirror.getState(),
      setMockState: (override) => mirror.setOverrideState(override),
      setMockLabyrinthState: (override) => mirror.setMockLabyrinthState(override),
      setDemoMode: (enabled) => mirror.setDemoMode(enabled),
      pushCombatEvent: (event) => mirror.pushCombatEvent(event),
      getDiagnostics: () => engine.getDiagnostics()
    };
  }
  typeof document < "u" && (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", bootstrap, { once: !0 }) : bootstrap());
})();
