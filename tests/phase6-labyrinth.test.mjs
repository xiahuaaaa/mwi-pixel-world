import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  ATLAS_REQUIRED_FRAMES,
  ATLAS_SCHEMA_VERSIONS,
  AtlasCache,
  isManifestCompatible,
} from '../src/assets/atlas-cache.ts';
import {
  INITIAL_LABYRINTH_TELEMETRY,
  INITIAL_MIRROR_STATE,
  LABYRINTH_MONSTER_STYLES,
  MwiStateMirror,
  classifyLabyrinthSkillZone,
  extractBattleAllies,
  extractLabyrinthState,
  findLiveLabyrinthFiberState,
  scoreBattleProps,
} from '../src/core/state-mirror.ts';
import { ALL_COMBAT_ZONES, COMBAT_BIOMES } from '../src/scenes/combat-biomes.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';
import { resolveEffectiveSceneZone } from '../src/scenes/scene-registry.ts';
import { formatLabyrinthHudSummary } from '../src/world/shell.ts';

const EXCLUSIVE_LABYRINTH_MONSTERS = [
  'shadow_archer',
  'pyre_hunter',
  'frost_sniper',
  'siren',
  'salamander',
  'dryad',
  'giant_scorpion',
  'giant_mantis',
  'cyclops',
  'mimic',
];

const ALL_10_SKILLS = [
  ['/skills/milking', 'milking'],
  ['/skills/foraging', 'foraging'],
  ['/skills/woodcutting', 'woodcutting'],
  ['/skills/cheesesmithing', 'cheesesmithing'],
  ['/skills/crafting', 'crafting'],
  ['/skills/tailoring', 'tailoring'],
  ['/skills/cooking', 'cooking'],
  ['/skills/brewing', 'brewing'],
  ['/skills/alchemy', 'alchemy'],
  ['/skills/enhancing', 'enhancing'],
];

test('Phase 6 Gate 1: All 10 exclusive Labyrinth monsters exist in monsters.json (v2, >=115 frames, monsters.webp <= 45KB) & AtlasCache rejects stale monsters:v1', async () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/monsters.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/monsters.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.version, 2, 'monsters.json must be version 2');
  assert.ok(
    Object.keys(manifest.frames).length >= 115,
    `Expected >= 115 frames in monsters.json, got ${Object.keys(manifest.frames).length}`,
  );
  assert.ok(
    webpBytes <= 45 * 1024,
    `Expected monsters.webp <= 45 KB, got ${(webpBytes / 1024).toFixed(1)} KB`,
  );

  for (const slug of EXCLUSIVE_LABYRINTH_MONSTERS) {
    const frame = manifest.frames[slug];
    assert.ok(frame, `Missing Labyrinth monster frame "${slug}" in monsters.json`);
    assert.equal(frame.w, 44);
    assert.equal(frame.h, 44);
    assert.equal(frame.anchorX, 0.5);
    assert.equal(frame.anchorY, 0.92);
  }

  // AtlasCache schema version & required frames
  assert.equal(ATLAS_SCHEMA_VERSIONS.monsters, 2);
  assert.deepEqual(
    ATLAS_REQUIRED_FRAMES.monsters,
    ['magnetic_golem', 'shadow_archer', 'mimic', 'siren', 'cyclops'],
  );

  // Reject stale monsters:v1 manifest (missing shadow_archer/mimic)
  assert.equal(
    isManifestCompatible('monsters', {
      id: 'monsters',
      version: 1,
      image: 'monsters.webp',
      width: 512,
      height: 512,
      logicalWidth: 480,
      logicalHeight: 270,
      frames: { magnetic_golem: manifest.frames.magnetic_golem },
    }),
    false,
    'Stale monsters:v1 manifest must be rejected',
  );
  assert.equal(isManifestCompatible('monsters', manifest), true);

  // Verify AtlasCache fetches with ?v=2 cache-busting when stale v1 is in IDB
  const fetchedUrls = [];
  const prevFetch = globalThis.fetch;
  const prevCreateBitmap = globalThis.createImageBitmap;
  try {
    globalThis.fetch = async (url) => {
      fetchedUrls.push(String(url));
      if (String(url).includes('.json')) {
        return { ok: true, status: 200, text: async () => JSON.stringify(manifest) };
      }
      return { ok: true, status: 200, blob: async () => new Blob([new Uint8Array([1, 2, 3, 4])]) };
    };
    globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });

    const cache = new AtlasCache({ baseUrl: 'https://cdn.example.test/atlases' });
    const loaded = await cache.loadAtlas('monsters');
    assert.equal(loaded.manifest.version, 2);
    assert.ok(
      fetchedUrls.some((u) => u.endsWith('/monsters.json?v=2')),
      `Expected ?v=2 cache-busted JSON request, got ${fetchedUrls.join(', ')}`,
    );
    assert.ok(
      fetchedUrls.some((u) => u.endsWith('/monsters.webp?v=2')),
      `Expected ?v=2 cache-busted WebP request, got ${fetchedUrls.join(', ')}`,
    );
  } finally {
    globalThis.fetch = prevFetch;
    globalThis.createImageBitmap = prevCreateBitmap;
  }
});

test('Phase 6 Gate 2: React 18 Fiber extraction of characterLabyrinth + labyrinthRoomProgress + labyrinthBattleMonsters for all 4 room types & 10 skills', () => {
  // 2a. Combat room via _reactRootContainer.current + alternate double buffer
  const combatRoot = {
    _reactRootContainer: {
      current: {
        stateNode: null,
        child: {
          memoizedProps: {},
          alternate: {
            memoizedProps: {
              characterLabyrinth: {
                currentFloor: 12,
                roomData: {
                  roomType: '/labyrinth_room_types/combat',
                  monsterHrid: '/monsters/shadow_archer',
                  targetLevel: 349,
                },
              },
              labyrinthRoomProgress: { progress: 0.42, remainingSec: 88 },
              labyrinthBattleMonsters: [
                {
                  hrid: '/monsters/shadow_archer',
                  name: '暗影弓手',
                  level: 349,
                  combatDetails: {
                    currentHitpoints: 4200,
                    maxHitpoints: 6000,
                    currentManapoints: 200,
                    maxManapoints: 300,
                  },
                },
              ],
            },
          },
          sibling: null,
          child: null,
        },
        sibling: null,
      },
    },
  };

  const hit = findLiveLabyrinthFiberState(combatRoot);
  assert.ok(hit, 'Should locate Labyrinth Fiber node via alternate double buffer');
  assert.equal(hit.data.telemetry.active, true);
  assert.equal(hit.data.telemetry.floor, 12);
  assert.equal(hit.data.telemetry.roomType, 'combat');
  assert.equal(hit.data.telemetry.monsterId, 'shadow_archer');
  assert.equal(hit.data.telemetry.monsterLevel, 349);
  assert.equal(hit.data.telemetry.remainingSec, 88);
  assert.equal(hit.data.battleMonsters.length, 1);
  assert.equal(hit.data.battleMonsters[0].monsterId, 'shadow_archer');
  assert.equal(hit.data.battleMonsters[0].combatStyle, 'ranged');

  // Verify all 10 exclusive monster combat styles
  assert.equal(LABYRINTH_MONSTER_STYLES.shadow_archer, 'ranged');
  assert.equal(LABYRINTH_MONSTER_STYLES.pyre_hunter, 'ranged');
  assert.equal(LABYRINTH_MONSTER_STYLES.frost_sniper, 'ranged');
  assert.equal(LABYRINTH_MONSTER_STYLES.siren, 'magic_water');
  assert.equal(LABYRINTH_MONSTER_STYLES.salamander, 'magic_fire');
  assert.equal(LABYRINTH_MONSTER_STYLES.dryad, 'magic_nature');
  assert.equal(LABYRINTH_MONSTER_STYLES.mimic, 'stab');
  assert.equal(LABYRINTH_MONSTER_STYLES.giant_mantis, 'slash');
  assert.equal(LABYRINTH_MONSTER_STYLES.cyclops, 'smash');
  assert.equal(LABYRINTH_MONSTER_STYLES.giant_scorpion, 'smash');

  // 2b. All 10 skilling rooms
  for (const [skillHrid, expectedZone] of ALL_10_SKILLS) {
    assert.equal(classifyLabyrinthSkillZone(skillHrid), expectedZone);
    const extracted = extractLabyrinthState({
      characterLabyrinth: {
        currentFloor: 7,
        roomData: { roomType: '/labyrinth_room_types/skilling', skillHrid },
      },
      labyrinthRoomProgress: { progress: 0.64, remainingSec: 82 },
    });
    assert.ok(extracted);
    assert.equal(extracted.telemetry.active, true);
    assert.equal(extracted.telemetry.floor, 7);
    assert.equal(extracted.telemetry.roomType, 'skilling');
    assert.equal(extracted.telemetry.skillZone, expectedZone);
    assert.ok(Math.abs(extracted.telemetry.roomProgress - 0.64) < 0.001);
    assert.equal(extracted.telemetry.remainingSec, 82);
  }

  // 2c. Treasure room
  const treasure = extractLabyrinthState({
    characterLabyrinth: {
      currentFloor: 14,
      isActive: true,
      roomData: [{ roomType: '/labyrinth_room_types/treasure', isCurrent: true }],
    },
  });
  assert.ok(treasure);
  assert.equal(treasure.telemetry.active, true);
  assert.equal(treasure.telemetry.floor, 14);
  assert.equal(treasure.telemetry.roomType, 'treasure');

  // 2d. Descend room
  const descend = extractLabyrinthState({
    characterLabyrinth: {
      currentFloor: 15,
      roomData: { roomType: '/labyrinth_room_types/descend', inProgress: true },
    },
  });
  assert.ok(descend);
  assert.equal(descend.telemetry.active, true);
  assert.equal(descend.telemetry.floor, 15);
  assert.equal(descend.telemetry.roomType, 'descend');

  // 2e. HUD summary strings (EN default + explicit ZH)
  assert.equal(
    formatLabyrinthHudSummary({
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'combat',
      monsterId: 'shadow_archer',
      monsterName: 'Shadow Archer',
      monsterLevel: 349,
    }),
    'Labyrinth F12 · Shadow Archer Lv.349',
  );
  assert.equal(
    formatLabyrinthHudSummary({
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'skilling',
      skillZone: 'crafting',
      roomProgress: 0.64,
      remainingSec: 82,
    }),
    'Labyrinth F12 · Crafting Room (64% · 82s)',
  );
  assert.equal(
    formatLabyrinthHudSummary({
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'treasure',
    }),
    'Labyrinth F12 · Treasure Room',
  );
  assert.equal(
    formatLabyrinthHudSummary(
      {
        ...INITIAL_LABYRINTH_TELEMETRY,
        active: true,
        floor: 12,
        roomType: 'treasure',
      },
      'zh',
    ),
    '迷宫 F12 · 宝藏房',
  );
});

test('Phase 6 Gate 3: Hierarchical scene routing dispatches labyrinth rooms to matching archetypes & evicts GPU textures via gl.deleteTexture', () => {
  assert.ok(ALL_COMBAT_ZONES.includes('labyrinth_chamber'));
  assert.equal(COMBAT_BIOMES.labyrinth_chamber.propStyle, 'labyrinth_sconces');

  const manager = new SceneManager();
  const cache = manager.getAtlasCache();
  const deletedTextures = [];
  const fakeGl = {
    deleteTexture(tex) {
      deletedTextures.push(tex);
    },
  };
  // Attach fake WebGL context on batcher for eviction verification
  manager['batcher'].getWebGLContext = () => fakeGl;

  // 1. labyrinth.combat -> boss-arena (labyrinth_chamber)
  const combatState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'labyrinth',
    combat: { ...INITIAL_MIRROR_STATE.combat, combatZoneId: 'labyrinth_chamber' },
    labyrinth: {
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'combat',
      monsterId: 'mimic',
      monsterName: '宝箱怪',
      monsterLevel: 320,
    },
  };
  assert.equal(resolveEffectiveSceneZone(combatState), 'combat');
  manager.setState(combatState);
  assert.equal(manager.getActiveScene(), 'combat');
  assert.equal(manager.getActiveSceneInstance().atlasId, 'boss-arena');

  // Register active GPU textures for boss-arena + monsters + vfx-flipbooks
  const texArena = { id: 'tex_boss_arena' };
  const texMonsters = { id: 'tex_monsters' };
  const texVfx = { id: 'tex_vfx' };
  cache.registerGpuTexture('boss-arena', texArena);
  cache.registerGpuTexture('monsters', texMonsters);
  cache.registerGpuTexture('vfx-flipbooks', texVfx);

  // 2. labyrinth.skilling.crafting -> indoor-workshop (evicts all 3 combat textures!)
  const craftingState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'labyrinth',
    labyrinth: {
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'skilling',
      skillZone: 'crafting',
      roomProgress: 0.45,
      remainingSec: 90,
    },
  };
  assert.equal(resolveEffectiveSceneZone(craftingState), 'crafting');
  manager.setState(craftingState);
  assert.equal(manager.getActiveScene(), 'crafting');
  assert.equal(manager.getActiveSceneInstance().atlasId, 'indoor-workshop');
  assert.ok(deletedTextures.includes(texArena), 'boss-arena texture must be evicted');
  assert.ok(deletedTextures.includes(texMonsters), 'monsters texture must be evicted');
  assert.ok(deletedTextures.includes(texVfx), 'vfx-flipbooks texture must be evicted');

  // Register indoor-workshop GPU texture
  const texWorkshop = { id: 'tex_indoor_workshop' };
  cache.registerGpuTexture('indoor-workshop', texWorkshop);

  // 3. labyrinth.skilling.woodcutting -> wilds-town (evicts indoor-workshop!)
  const woodcuttingState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'labyrinth',
    labyrinth: {
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'skilling',
      skillZone: 'woodcutting',
      roomProgress: 0.55,
      remainingSec: 75,
    },
  };
  assert.equal(resolveEffectiveSceneZone(woodcuttingState), 'woodcutting');
  manager.setState(woodcuttingState);
  assert.equal(manager.getActiveScene(), 'woodcutting');
  assert.equal(manager.getActiveSceneInstance().atlasId, 'wilds-town');
  assert.ok(deletedTextures.includes(texWorkshop), 'indoor-workshop texture must be evicted');

  // Register wilds-town GPU texture
  const texWilds = { id: 'tex_wilds_town' };
  cache.registerGpuTexture('wilds-town', texWilds);

  // 4. labyrinth.treasure -> arcane-sanctuary (evicts wilds-town!)
  const treasureState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'labyrinth',
    labyrinth: {
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'treasure',
    },
  };
  assert.equal(resolveEffectiveSceneZone(treasureState), 'labyrinth');
  manager.setState(treasureState);
  assert.equal(manager.getActiveScene(), 'labyrinth');
  assert.equal(manager.getActiveSceneInstance().atlasId, 'arcane-sanctuary');
  assert.ok(deletedTextures.includes(texWilds), 'wilds-town texture must be evicted');
});

test('Phase 6 Gate 4: Double progress jump emits doubleProgressSeq increment', () => {
  const prevDoc = globalThis.document;
  try {
    let roomProgressVal = 0.20;
    const fiberProps = {
      characterLabyrinth: {
        currentFloor: 9,
        roomData: {
          roomType: '/labyrinth_room_types/skilling',
          skillHrid: '/skills/crafting',
        },
      },
      get labyrinthRoomProgress() {
        return { progress: roomProgressVal, remainingSec: 95 };
      },
    };
    const rootNode = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            memoizedProps: fiberProps,
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };
    globalThis.document = {
      title: 'Shroud Labyrinth - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootNode : null;
      },
      querySelector(sel) {
        return sel === '#root' ? rootNode : null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const mirror = new MwiStateMirror({ root: globalThis.document });
    const s1 = mirror.pollOnce();
    assert.equal(s1.labyrinth.active, true);
    assert.equal(s1.labyrinth.doubleProgressSeq, 0);

    // Normal single step (+0.05) -> should NOT trigger double progress
    roomProgressVal = 0.25;
    const s2 = mirror.pollOnce();
    assert.equal(s2.labyrinth.doubleProgressSeq, 0);

    // Double progress jump (+0.10 = 2x normal step!) -> MUST increment doubleProgressSeq
    roomProgressVal = 0.35;
    const s3 = mirror.pollOnce();
    assert.equal(s3.labyrinth.doubleProgressSeq, 1);

    // Another big double progress jump (+0.20) -> increments again to 2
    roomProgressVal = 0.55;
    const s4 = mirror.pollOnce();
    assert.equal(s4.labyrinth.doubleProgressSeq, 2);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Hotfix v0.9.1 Gate 1: Labyrinth combat room emits ability_cast, auto_attack, damage, crit actionEvents & HP-drop events from Fiber counters and live combatUnit', () => {
  const prevDoc = globalThis.document;
  try {
    let playerHp = 2400;
    let playerAtkCounter = 10;
    let playerDmgCounter = 4;
    let playerPrepAbility = '/abilities/entangle';
    let playerPrepAuto = false;

    let enemyHp = 6000;
    let enemyAtkCounter = 8;
    let enemyDmgCounter = 5;
    let enemyCritCounter = 2;
    let enemyPrepAbility = '';
    let enemyPrepAuto = true;

    const fiberProps = {
      characterLabyrinth: {
        currentFloor: 12,
        roomData: {
          roomType: '/labyrinth_room_types/combat',
          monsterHrid: '/monsters/shadow_archer',
          targetLevel: 349,
        },
      },
      labyrinthRoomProgress: { progress: 0.35, remainingSec: 92 },
      get combatUnit() {
        return {
          isPlayer: true,
          name: 'adiudiu',
          weaponHrid: '/items/celestial_nature_staff',
          combatDetails: {
            name: 'adiudiu',
            currentHitpoints: playerHp,
            maxHitpoints: 2600,
            currentManapoints: 600,
            maxManapoints: 800,
          },
          preparingAbilityHrid: playerPrepAbility,
          isPreparingAutoAttack: playerPrepAuto,
          attackAttemptCounter: playerAtkCounter,
          damageSplatCounter: playerDmgCounter,
          criticalDamageSplatCounter: 0,
        };
      },
      get labyrinthBattleMonsters() {
        return [
          {
            hrid: '/monsters/shadow_archer',
            name: '暗影弓手',
            level: 349,
            combatDetails: {
              currentHitpoints: enemyHp,
              maxHitpoints: 6000,
              currentManapoints: 200,
              maxManapoints: 300,
            },
            preparingAbilityHrid: enemyPrepAbility,
            isPreparingAutoAttack: enemyPrepAuto,
            attackAttemptCounter: enemyAtkCounter,
            damageSplatCounter: enemyDmgCounter,
            criticalDamageSplatCounter: enemyCritCounter,
          },
        ];
      },
    };

    const rootNode = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            memoizedProps: fiberProps,
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };

    globalThis.document = {
      title: 'Shroud Labyrinth - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootNode : null;
      },
      querySelector(sel) {
        return sel === '#root' ? rootNode : null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const mirror = new MwiStateMirror({ root: globalThis.document });
    const snap1 = mirror.pollOnce();
    assert.equal(snap1.zone, 'labyrinth');
    assert.equal(snap1.labyrinth.active, true);
    assert.equal(snap1.labyrinth.roomType, 'combat');
    assert.equal(snap1.combat.allies.length, 1);
    assert.equal(snap1.combat.allies[0].name, 'adiudiu');
    assert.equal(snap1.combat.allies[0].attackAttemptCounter, 10);
    assert.equal(snap1.combat.enemies.length, 1);
    assert.equal(snap1.combat.enemies[0].monsterId, 'shadow_archer');
    assert.equal(snap1.combat.enemies[0].attackAttemptCounter, 8);
    assert.equal(snap1.combat.enemies[0].criticalDamageSplatCounter, 2);

    // Tick 2: Player casts Entangle & crits enemy (enemy HP drops 6000 -> 5120),
    // Enemy fires Auto Attack & damages player (player HP drops 2400 -> 2150).
    playerAtkCounter = 11;
    enemyCritCounter = 3;
    enemyHp = 5120;
    enemyAtkCounter = 9;
    playerDmgCounter = 5;
    playerHp = 2150;

    const snap2 = mirror.pollOnce();
    assert.equal(snap2.zone, 'labyrinth');
    assert.ok(
      snap2.combat.actionEvents.length >= 4,
      `Expected >= 4 derived combat actionEvents in Labyrinth combat, got ${snap2.combat.actionEvents.length}`,
    );
    const abilityCastEv = snap2.combat.actionEvents.find(
      (e) => e.kind === 'ability_cast' && e.isAlly === true,
    );
    assert.ok(abilityCastEv, 'Expected ally ability_cast event in Labyrinth combat');
    assert.equal(abilityCastEv.abilityName, 'entangle');

    const enemyAutoEv = snap2.combat.actionEvents.find(
      (e) => e.kind === 'auto_attack' && e.isAlly === false,
    );
    assert.ok(enemyAutoEv, 'Expected enemy auto_attack event in Labyrinth combat');

    const critEv = snap2.combat.actionEvents.find(
      (e) => e.kind === 'crit' && e.isCrit === true && e.isAlly === true,
    );
    assert.ok(critEv, 'Expected crit damage event against Labyrinth monster');
    assert.equal(critEv.amount, 880);

    const dmgEv = snap2.combat.actionEvents.find(
      (e) => e.kind === 'damage' && e.isAlly === false,
    );
    assert.ok(dmgEv, 'Expected damage event against player in Labyrinth combat');
    assert.equal(dmgEv.amount, 250);

    // Tick 3: Pure HP drop on enemy & player WITHOUT counter increments -> legacy HP-drop events still fire
    enemyHp = 4620;
    playerHp = 2000;
    const snap3 = mirror.pollOnce();
    assert.ok(
      snap3.combat.events.some((e) => e.source === 'player' && e.amount === 500),
      'Expected legacy player HP-drop event on Labyrinth monster',
    );
    assert.ok(
      snap3.combat.events.some((e) => e.source === 'boss' && e.amount === 150),
      'Expected legacy boss HP-drop event on player in Labyrinth combat',
    );
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Hotfix v0.9.1 Gate 2: Labyrinth combat room reads & merges DOM ProgressBar_text cast names and CombatUnit_splat damage/heal popups onto allies and labyrinthBattleMonsters', () => {
  const prevDoc = globalThis.document;
  try {
    const makeEl = ({ cls = '', text = '', attrs = {}, children = [] } = {}) => ({
      className: cls,
      textContent: text,
      style: {},
      offsetParent: {},
      getAttribute: (k) => (k === 'class' ? cls : (attrs[k] ?? null)),
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] ?? null;
      },
      querySelectorAll(sel) {
        const m = sel.match(/\[class\*="([^"]+)"\]/g);
        const tokens = m ? m.map((s) => s.slice(9, -2)) : [];
        const out = [];
        const walk = (node) => {
          for (const c of node.children ?? []) {
            if (tokens.length > 0 && tokens.every((t) => (c.className ?? '').includes(t))) {
              out.push(c);
            }
            walk(c);
          }
        };
        walk({ children });
        return out;
      },
      children,
    });

    const buildUnit = (name, hpText, castText, splats) =>
      makeEl({
        cls: 'CombatUnit_combatUnit__lab',
        children: [
          makeEl({ cls: 'CombatUnit_name__lab', text: name }),
          makeEl({ cls: 'HitpointsBar_hp__lab', text: hpText }),
          makeEl({
            cls: 'ProgressBar_progressBar__lab',
            children: [makeEl({ cls: 'ProgressBar_text__lab', text: castText })],
          }),
          makeEl({
            cls: 'CombatUnit_splatsContainer__lab',
            children: splats,
          }),
        ],
      });

    const fiberProps = {
      characterLabyrinth: {
        currentFloor: 14,
        roomData: {
          roomType: '/labyrinth_room_types/combat',
          monsterHrid: '/monsters/mimic',
          targetLevel: 320,
        },
      },
      labyrinthRoomProgress: { progress: 0.5, remainingSec: 70 },
      labyrinthBattleMonsters: [
        {
          hrid: '/monsters/mimic',
          name: '宝箱怪',
          level: 320,
          combatDetails: {
            currentHitpoints: 4200,
            maxHitpoints: 5000,
            currentManapoints: 200,
            maxManapoints: 300,
          },
        },
      ],
    };

    const reactRoot = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            memoizedProps: fiberProps,
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };

    const playersArea = makeEl({
      cls: 'BattlePanel_playersArea__lab',
      children: [
        buildUnit('adiudiu', '2100/2600', '缠绕', [
          makeEl({ cls: 'CombatUnit_splat__x CombatUnit_heal__x', text: '185' }),
        ]),
      ],
    });
    const monstersArea = makeEl({
      cls: 'BattlePanel_monstersArea__lab',
      children: [
        buildUnit('宝箱怪', '4200/5000', '毒刺', [
          makeEl({ cls: 'CombatUnit_splat__x CombatUnit_damage__x', text: '640' }),
        ]),
      ],
    });
    const battlePanel = makeEl({
      cls: 'BattlePanel_battleArea__lab',
      children: [playersArea, monstersArea],
    });
    const domRoot = makeEl({ cls: 'root', children: [battlePanel] });

    globalThis.document = {
      title: 'Shroud Labyrinth - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? reactRoot : null;
      },
      querySelector(sel) {
        if (sel === '#root') return reactRoot;
        return domRoot.querySelector(sel);
      },
      querySelectorAll(sel) {
        return domRoot.querySelectorAll(sel);
      },
    };

    const mirror = new MwiStateMirror({ root: globalThis.document });
    const snap = mirror.pollOnce();

    assert.equal(snap.zone, 'labyrinth');
    assert.equal(snap.labyrinth.roomType, 'combat');
    assert.equal(snap.combat.allies.length, 1);
    assert.equal(snap.combat.allies[0].castingAbilityName, '缠绕');
    assert.equal(snap.combat.enemies.length, 1);
    assert.equal(snap.combat.enemies[0].id, 'labyrinth_enemy_0_mimic');
    assert.equal(snap.combat.enemies[0].castingAbilityName, '毒刺');

    const healEv = snap.combat.actionEvents.find((e) => e.kind === 'heal' && e.amount === 185);
    assert.ok(healEv, 'Expected DOM CombatUnit_heal splat to emit heal actionEvent in Labyrinth combat');

    const dmgEv = snap.combat.actionEvents.find(
      (e) => e.kind === 'damage' && e.targetId === 'labyrinth_enemy_0_mimic' && e.amount === 640,
    );
    assert.ok(
      dmgEv,
      'Expected DOM CombatUnit_damage splat to merge onto labyrinthBattleMonsters and emit damage actionEvent',
    );
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Hotfix v0.9.2 Gate 1: Archived characterLabyrinth on React Fiber never hijacks enhancing, skilling, normal combat, or idle into Labyrinth Portal', () => {
  const prevDoc = globalThis.document;
  try {
    // 1a. Direct extractLabyrinthState with archived characterLabyrinth only (no live signals) -> active MUST be false
    const archived = extractLabyrinthState({
      characterLabyrinth: {
        currentFloor: 1,
        roomData: [{ roomType: '/labyrinth_room_types/empty' }],
        pathData: [{ x: 0, y: 0 }],
      },
      labyrinthRoomProgress: null,
      labyrinthBattleMonsters: null,
    });
    assert.ok(archived);
    assert.equal(archived.telemetry.active, false);
    assert.equal(archived.hasLiveBattleMonsters, false);
    assert.equal(archived.hasLiveRoomProgress, false);

    // 1b. Live React Fiber enhancing (/actions/enhancing/enhance) + persistent archived characterLabyrinth -> zone === 'enhancing', labyrinth.active === false
    const buildEnhancingRoot = (extraLabProps = {}) => ({
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            memoizedProps: {
              characterLabyrinth: {
                currentFloor: 1,
                roomData: [{ roomType: '/labyrinth_room_types/empty' }],
                pathData: [{ x: 0, y: 0 }],
                ...extraLabProps,
              },
              labyrinthRoomProgress: null,
              labyrinthBattleMonsters: null,
            },
            stateNode: {
              state: {
                characterActions: [
                  {
                    actionHrid: '/actions/enhancing/enhance',
                    primaryItemHash: '/items/lumberjack_bottoms::+10',
                    currentCount: 3,
                    maxCount: 20,
                  },
                ],
              },
            },
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    });

    const enhancingRoot = buildEnhancingRoot();
    globalThis.document = {
      title: '强化 - 伐木工下装 - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? enhancingRoot : null;
      },
      querySelector(sel) {
        return sel === '#root' ? enhancingRoot : null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const mirror = new MwiStateMirror({ root: globalThis.document });
    const snap = mirror.pollOnce();
    assert.equal(snap.zone, 'enhancing');
    assert.equal(snap.labyrinth.active, false);
    assert.equal(resolveEffectiveSceneZone(snap), 'enhancing');

    // Even if a stale isActive: true lingers on characterLabyrinth with no live monsters/progress, explicit non-labyrinth action forces active = false
    const staleActiveRoot = buildEnhancingRoot({ isActive: true });
    globalThis.document = {
      title: '强化 - 伐木工下装 - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? staleActiveRoot : null;
      },
      querySelector(sel) {
        return sel === '#root' ? staleActiveRoot : null;
      },
      querySelectorAll() {
        return [];
      },
    };
    const mirrorStale = new MwiStateMirror({ root: globalThis.document });
    const snapStale = mirrorStale.pollOnce();
    assert.equal(snapStale.zone, 'enhancing');
    assert.equal(snapStale.labyrinth.active, false);
    assert.equal(resolveEffectiveSceneZone(snapStale), 'enhancing');

    // 1c. DOM-only Chinese enhancing label ('强化 - 伐木工下装') + archived characterLabyrinth -> zone === 'enhancing', labyrinth.active === false
    const domEnhancingRoot = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            memoizedProps: {
              characterLabyrinth: {
                currentFloor: 12,
                roomData: [{ roomType: '/labyrinth_room_types/portal' }],
              },
              labyrinthRoomProgress: null,
              labyrinthBattleMonsters: null,
            },
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };
    globalThis.document = {
      title: '强化 - 伐木工下装 - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? domEnhancingRoot : null;
      },
      querySelector(sel) {
        return sel === '#root' ? domEnhancingRoot : null;
      },
      querySelectorAll() {
        return [];
      },
    };
    const mirrorDom = new MwiStateMirror({ root: globalThis.document });
    const snapDom = mirrorDom.pollOnce();
    assert.equal(snapDom.zone, 'enhancing');
    assert.equal(snapDom.labyrinth.active, false);
    assert.equal(resolveEffectiveSceneZone(snapDom), 'enhancing');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Hotfix v0.9.2 Gate 2: Active /actions/labyrinth/... or live labyrinthBattleMonsters / labyrinthRoomProgress activates Labyrinth & routes Combat, Skilling, Treasure, and Descend', () => {
  const prevDoc = globalThis.document;
  try {
    const pollFiber = (fiberProps, fiberState = {}, title = 'Milky Way Idle') => {
      const rootNode = {
        _reactRootContainer: {
          current: {
            stateNode: null,
            child: {
              memoizedProps: fiberProps,
              stateNode: { state: fiberState },
              sibling: null,
              child: null,
            },
            sibling: null,
          },
        },
      };
      globalThis.document = {
        title,
        hidden: false,
        getElementById(id) {
          return id === 'root' ? rootNode : null;
        },
        querySelector(sel) {
          return sel === '#root' ? rootNode : null;
        },
        querySelectorAll() {
          return [];
        },
      };
      return new MwiStateMirror({ root: globalThis.document }).pollOnce();
    };

    // 2a. /actions/labyrinth/explore in Treasure room (no progress/monsters needed) -> active === true, routes to 'labyrinth'
    const treasureSnap = pollFiber(
      {
        characterLabyrinth: {
          currentFloor: 14,
          roomData: [{ roomType: '/labyrinth_room_types/treasure', isCurrent: true }],
        },
        labyrinthRoomProgress: null,
        labyrinthBattleMonsters: null,
      },
      { characterActions: [{ actionHrid: '/actions/labyrinth/explore' }] },
    );
    assert.equal(treasureSnap.zone, 'labyrinth');
    assert.equal(treasureSnap.labyrinth.active, true);
    assert.equal(treasureSnap.labyrinth.roomType, 'treasure');
    assert.equal(resolveEffectiveSceneZone(treasureSnap), 'labyrinth');

    // 2b. /actions/labyrinth/descend in Descend room -> active === true, routes to 'labyrinth'
    const descendSnap = pollFiber(
      {
        characterLabyrinth: {
          currentFloor: 15,
          roomData: { roomType: '/labyrinth_room_types/descend' },
        },
        labyrinthRoomProgress: null,
        labyrinthBattleMonsters: null,
      },
      { characterActions: [{ actionHrid: '/actions/labyrinth/descend' }] },
    );
    assert.equal(descendSnap.zone, 'labyrinth');
    assert.equal(descendSnap.labyrinth.active, true);
    assert.equal(descendSnap.labyrinth.roomType, 'descend');
    assert.equal(resolveEffectiveSceneZone(descendSnap), 'labyrinth');

    // 2c. Live labyrinthBattleMonsters -> active === true, routes to 'combat' (labyrinth_chamber)
    const combatSnap = pollFiber({
      characterLabyrinth: {
        currentFloor: 12,
        roomData: {
          roomType: '/labyrinth_room_types/combat',
          monsterHrid: '/monsters/shadow_archer',
          targetLevel: 349,
        },
      },
      labyrinthRoomProgress: null,
      labyrinthBattleMonsters: [
        {
          hrid: '/monsters/shadow_archer',
          name: '暗影弓手',
          level: 349,
          combatDetails: { currentHitpoints: 5000, maxHitpoints: 6000 },
        },
      ],
    });
    assert.equal(combatSnap.labyrinth.active, true);
    assert.equal(combatSnap.labyrinth.roomType, 'combat');
    assert.equal(combatSnap.combat.combatZoneId, 'labyrinth_chamber');
    assert.equal(resolveEffectiveSceneZone(combatSnap), 'combat');

    // 2d. Live labyrinthRoomProgress in Skilling room -> active === true, routes to matching skillZone ('crafting')
    const skillingSnap = pollFiber({
      characterLabyrinth: {
        currentFloor: 7,
        roomData: {
          roomType: '/labyrinth_room_types/skilling',
          skillHrid: '/skills/crafting',
        },
      },
      labyrinthRoomProgress: { progress: 0.55, remainingSec: 60 },
      labyrinthBattleMonsters: null,
    });
    assert.equal(skillingSnap.labyrinth.active, true);
    assert.equal(skillingSnap.labyrinth.roomType, 'skilling');
    assert.equal(skillingSnap.labyrinth.skillZone, 'crafting');
    assert.equal(resolveEffectiveSceneZone(skillingSnap), 'crafting');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Hotfix v0.9.3 Gate 1: pathData[0] -> roomData[y][x] resolves Skilling, Combat (pre-labyrinthBattleMonsters), and Enhancing rooms instead of top-left descend/portal', () => {
  const prevDoc = globalThis.document;
  try {
    const pollFiber = (fiberProps, fiberState = {}) => {
      const rootNode = {
        _reactRootContainer: {
          current: {
            stateNode: null,
            child: {
              memoizedProps: fiberProps,
              stateNode: { state: fiberState },
              sibling: null,
              child: null,
            },
            sibling: null,
          },
        },
      };
      globalThis.document = {
        title: 'Milky Way Idle',
        hidden: false,
        getElementById(id) {
          return id === 'root' ? rootNode : null;
        },
        querySelector(sel) {
          return sel === '#root' ? rootNode : null;
        },
        querySelectorAll() {
          return [];
        },
      };
      return new MwiStateMirror({ root: globalThis.document }).pollOnce();
    };

    // 1. Skilling room via pathData JSON string: [0][0] is descend, [1][2] is crafting skilling room
    const gridSkilling = [
      [{ roomType: '/labyrinth_room_types/descend' }, { roomType: '/labyrinth_room_types/empty' }, { roomType: '/labyrinth_room_types/empty' }],
      [
        { roomType: '/labyrinth_room_types/empty' },
        { roomType: '/labyrinth_room_types/empty' },
        { roomType: '/labyrinth_room_types/skilling', skillHrid: '/skills/crafting', recommendedLevel: 115 },
      ],
    ];
    const skillingSnap = pollFiber({
      characterLabyrinth: {
        currentFloor: 11,
        pathData: '[{"x":2,"y":1},{"x":1,"y":1}]',
        roomData: gridSkilling,
      },
      labyrinthRoomProgress: {
        currentWorkValue: 45,
        targetWorkValue: 100,
        actionCounter: 4,
        actionTimeMs: 10000,
      },
      labyrinthBattleMonsters: null,
    });
    assert.equal(skillingSnap.labyrinth.active, true);
    assert.equal(skillingSnap.labyrinth.floor, 11);
    assert.equal(skillingSnap.labyrinth.roomType, 'skilling');
    assert.equal(skillingSnap.labyrinth.skillZone, 'crafting');
    assert.ok(Math.abs(skillingSnap.labyrinth.roomProgress - 0.45) < 0.001);
    assert.equal(skillingSnap.labyrinth.remainingSec, 80);
    assert.equal(resolveEffectiveSceneZone(skillingSnap), 'crafting');

    // 2. Combat room via pathData array (even BEFORE labyrinthBattleMonsters populates)
    const gridCombat = [
      [{ roomType: '/labyrinth_room_types/descend' }, { roomType: '/labyrinth_room_types/empty' }, { roomType: '/labyrinth_room_types/empty' }],
      [
        { roomType: '/labyrinth_room_types/empty' },
        { roomType: '/labyrinth_room_types/empty' },
        { roomType: '/labyrinth_room_types/combat', monsterHrid: '/monsters/shadow_archer', recommendedLevel: 349 },
      ],
    ];
    const combatSnap = pollFiber(
      {
        characterLabyrinth: {
          currentFloor: 11,
          pathData: [{ x: 2, y: 1 }, { x: 1, y: 1 }],
          roomData: gridCombat,
        },
        labyrinthRoomProgress: null,
        labyrinthBattleMonsters: null,
      },
      { characterActions: [{ actionHrid: '/actions/labyrinth/explore' }] },
    );
    assert.equal(combatSnap.labyrinth.active, true);
    assert.equal(combatSnap.labyrinth.roomType, 'combat');
    assert.equal(combatSnap.labyrinth.monsterId, 'shadow_archer');
    assert.equal(combatSnap.labyrinth.monsterLevel, 349);
    assert.equal(resolveEffectiveSceneZone(combatSnap), 'combat');

    // 3. Labyrinth Enhancing room via labyrinthRoomProgress.targetLevel (currentEnhLevel: 3, targetLevel: 6)
    const enhSnap = pollFiber({
      characterLabyrinth: {
        currentFloor: 11,
        pathData: '[{"x":0,"y":0}]',
        roomData: [[{ roomType: '/labyrinth_room_types/descend' }]],
      },
      labyrinthRoomProgress: {
        currentEnhLevel: 3,
        targetLevel: 6,
      },
      labyrinthBattleMonsters: null,
    });
    assert.equal(enhSnap.labyrinth.active, true);
    assert.equal(enhSnap.labyrinth.roomType, 'skilling');
    assert.equal(enhSnap.labyrinth.skillZone, 'enhancing');
    assert.ok(Math.abs(enhSnap.labyrinth.roomProgress - 0.5) < 0.001);
    assert.equal(resolveEffectiveSceneZone(enhSnap), 'enhancing');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Hotfix v0.13.3 Gate 1: extractBattleAllies prefers live in-battle player sources (labyrinthBattlePlayers > players > labyrinthBattlePlayer > combatUnitInBattle > combatPlayer) over static full-HP combatUnit', () => {
  const mkPlayer = (name, hp, maxHp, mp = 2029, maxMp = 2029) => ({
    isPlayer: true,
    name,
    combatDetails: {
      name,
      currentHitpoints: hp,
      maxHitpoints: maxHp,
      currentManapoints: mp,
      maxManapoints: maxMp,
    },
  });

  // 1. labyrinthBattlePlayers beats everything else when preferLabyrinth=true
  const fromLabList = extractBattleAllies(
    {
      labyrinthBattlePlayers: [mkPlayer('adiudiu', 1856, 2781)],
      players: [mkPlayer('adiudiu', 2500, 2781)],
      labyrinthBattlePlayer: mkPlayer('adiudiu', 2400, 2781),
      combatUnitInBattle: mkPlayer('adiudiu', 2300, 2781),
      combatPlayer: mkPlayer('adiudiu', 2200, 2781),
      combatUnit: mkPlayer('adiudiu', 2781, 2781),
    },
    true,
  );
  assert.equal(fromLabList.length, 1);
  assert.equal(fromLabList[0].hp, 1856);
  assert.equal(fromLabList[0].maxHp, 2781);
  assert.equal(fromLabList[0].fromStaticCombatUnit, undefined);

  // 2. players beats labyrinthBattlePlayer / combatUnitInBattle / static combatUnit
  const fromPlayers = extractBattleAllies({
    players: [mkPlayer('adiudiu', 2100, 2781)],
    labyrinthBattlePlayer: mkPlayer('adiudiu', 2400, 2781),
    combatUnitInBattle: mkPlayer('adiudiu', 2300, 2781),
    combatUnit: mkPlayer('adiudiu', 2781, 2781),
  });
  assert.equal(fromPlayers[0].hp, 2100);
  assert.equal(fromPlayers[0].fromStaticCombatUnit, undefined);

  // 3. labyrinthBattlePlayer beats combatUnitInBattle & static combatUnit when preferLabyrinth=true
  const fromLabSingle = extractBattleAllies(
    {
      labyrinthBattlePlayer: mkPlayer('adiudiu', 1920, 2781),
      combatUnitInBattle: mkPlayer('adiudiu', 2300, 2781),
      combatUnit: mkPlayer('adiudiu', 2781, 2781),
    },
    true,
  );
  assert.equal(fromLabSingle[0].hp, 1920);
  assert.equal(fromLabSingle[0].fromStaticCombatUnit, undefined);

  // 4. combatUnitInBattle beats combatPlayer & static full-HP combatUnit
  const fromInBattle = extractBattleAllies({
    combatUnitInBattle: mkPlayer('adiudiu', 1856, 2781, 1800, 2029),
    combatPlayer: mkPlayer('adiudiu', 2200, 2781),
    combatUnit: mkPlayer('adiudiu', 2781, 2781, 2029, 2029),
  });
  assert.equal(fromInBattle[0].hp, 1856);
  assert.equal(fromInBattle[0].mp, 1800);
  assert.equal(fromInBattle[0].fromStaticCombatUnit, undefined);

  // 5. combatPlayer beats static combatUnit
  const fromCombatPlayer = extractBattleAllies({
    combatPlayer: mkPlayer('adiudiu', 2050, 2781),
    combatUnit: mkPlayer('adiudiu', 2781, 2781),
  });
  assert.equal(fromCombatPlayer[0].hp, 2050);
  assert.equal(fromCombatPlayer[0].fromStaticCombatUnit, undefined);

  // 6. Static combatUnit fallback is flagged with fromStaticCombatUnit: true
  const fromStatic = extractBattleAllies({
    combatUnit: mkPlayer('adiudiu', 2781, 2781),
  });
  assert.equal(fromStatic[0].hp, 2781);
  assert.equal(fromStatic[0].fromStaticCombatUnit, true);
});

test('Hotfix v0.13.3 Gate 2: scoreBattleProps accepts labyrinthBattlePlayers + labyrinthBattleMonsters', () => {
  const score = scoreBattleProps({
    labyrinthBattlePlayers: [
      {
        name: 'adiudiu',
        attackAttemptCounter: 7,
        damageSplatCounter: 3,
      },
    ],
    labyrinthBattleMonsters: [
      {
        hrid: '/monsters/dryad',
        name: '树精',
        attackAttemptCounter: 5,
        damageSplatCounter: 6,
        criticalDamageSplatCounter: 1,
      },
    ],
  });
  assert.equal(score, 2 + 7 + 3 + 5 + 6 + 1);
  assert.equal(scoreBattleProps({ labyrinthBattlePlayers: [], labyrinthBattleMonsters: [] }), -1);
  assert.equal(scoreBattleProps({ labyrinthBattleMonsters: [{ name: '树精' }] }), -1);
});

test('Hotfix v0.13.3 Gate 3: poll() in Labyrinth combat prioritizes labBattleAllies over static fiber.allies and merges live DOM CombatUnit HP/MP', () => {
  const prevDoc = globalThis.document;
  try {
    const makeFakeEl = ({ attrs = {}, text = '', selectors = {} } = {}) => ({
      textContent: text,
      offsetParent: {},
      getAttribute(k) {
        return k in attrs ? attrs[k] : null;
      },
      querySelector(sel) {
        return selectors[sel] ?? null;
      },
      querySelectorAll(sel) {
        const hit = selectors[sel];
        return Array.isArray(hit) ? hit : hit ? [hit] : [];
      },
    });

    // Case A: gameCore.state has static full-HP combatUnit (2781/2781), while Labyrinth fiber has live combatUnitInBattle (1856/2781)
    const rootCaseA = {
      _reactRootContainer: {
        current: {
          stateNode: {
            state: {
              characterActions: [{ actionHrid: '/actions/labyrinth/explore' }],
              combatUnit: {
                isPlayer: true,
                name: 'adiudiu',
                combatDetails: {
                  name: 'adiudiu',
                  currentHitpoints: 2781,
                  maxHitpoints: 2781,
                  currentManapoints: 2029,
                  maxManapoints: 2029,
                },
              },
            },
          },
          child: {
            memoizedProps: {
              characterLabyrinth: {
                currentFloor: 10,
                roomData: {
                  roomType: '/labyrinth_room_types/combat',
                  monsterHrid: '/monsters/dryad',
                  targetLevel: 322,
                },
              },
              combatUnitInBattle: {
                isPlayer: true,
                name: 'adiudiu',
                combatDetails: {
                  name: 'adiudiu',
                  currentHitpoints: 1856,
                  maxHitpoints: 2781,
                  currentManapoints: 1900,
                  maxManapoints: 2029,
                },
                attackAttemptCounter: 4,
              },
              labyrinthBattleMonsters: [
                {
                  hrid: '/monsters/dryad',
                  name: '树精',
                  level: 322,
                  combatDetails: { currentHitpoints: 759, maxHitpoints: 13280 },
                },
              ],
            },
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };

    globalThis.document = {
      title: 'Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootCaseA : null;
      },
      querySelector(sel) {
        return sel === '#root' ? rootCaseA : null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const snapA = new MwiStateMirror({ root: globalThis.document }).pollOnce();
    assert.equal(snapA.labyrinth.active, true);
    assert.equal(snapA.labyrinth.roomType, 'combat');
    assert.equal(snapA.combat.allies.length, 1);
    assert.equal(snapA.combat.allies[0].hp, 1856);
    assert.equal(snapA.combat.allies[0].maxHp, 2781);
    assert.equal(snapA.combat.allies[0].mp, 1900);
    assert.equal(snapA.combat.allies[0].maxMp, 2029);
    assert.equal(snapA.combat.playerHp, 1856);
    assert.equal(snapA.combat.playerMaxHp, 2781);
    assert.equal(snapA.combat.enemies[0].hp, 759);
    assert.equal(snapA.combat.enemies[0].maxHp, 13280);

    // Case B: Fiber ONLY exposes static full-HP combatUnit (2781/2781), while visible DOM CombatUnit shows live 1856/2781 HP & 2029/2029 MP
    const rootCaseB = {
      _reactRootContainer: {
        current: {
          stateNode: {
            state: {
              characterActions: [{ actionHrid: '/actions/labyrinth/explore' }],
              combatUnit: {
                isPlayer: true,
                name: 'adiudiu',
                combatDetails: {
                  name: 'adiudiu',
                  currentHitpoints: 2781,
                  maxHitpoints: 2781,
                  currentManapoints: 2029,
                  maxManapoints: 2029,
                },
              },
            },
          },
          child: {
            memoizedProps: {
              characterLabyrinth: {
                currentFloor: 10,
                roomData: {
                  roomType: '/labyrinth_room_types/combat',
                  monsterHrid: '/monsters/dryad',
                  targetLevel: 322,
                },
              },
              labyrinthBattleMonsters: [
                {
                  hrid: '/monsters/dryad',
                  name: '树精',
                  level: 322,
                  combatDetails: { currentHitpoints: 759, maxHitpoints: 13280 },
                },
              ],
            },
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };

    const domPlayerUnit = makeFakeEl({
      selectors: {
        '[class*="CombatUnit_name"]': makeFakeEl({ text: 'adiudiu' }),
        '[class*="CombatUnit_hp"]': makeFakeEl({ text: '1856 / 2781' }),
        '[class*="CombatUnit_mp"]': makeFakeEl({ text: '2029 / 2029' }),
      },
    });
    const domPlayersArea = makeFakeEl({
      selectors: {
        '[class*="CombatUnit_combatUnit"]': [domPlayerUnit],
      },
    });

    globalThis.document = {
      title: 'Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootCaseB : null;
      },
      querySelector(sel) {
        if (sel === '#root') return rootCaseB;
        if (sel === '[class*="BattlePanel_playersArea"]') return domPlayersArea;
        return null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const snapB = new MwiStateMirror({ root: globalThis.document }).pollOnce();
    assert.equal(snapB.labyrinth.active, true);
    assert.equal(snapB.labyrinth.roomType, 'combat');
    assert.equal(snapB.combat.allies.length, 1);
    assert.equal(snapB.combat.allies[0].hp, 1856);
    assert.equal(snapB.combat.allies[0].maxHp, 2781);
    assert.equal(snapB.combat.allies[0].mp, 2029);
    assert.equal(snapB.combat.allies[0].maxMp, 2029);
    assert.equal(snapB.combat.allies[0].alive, true);
    assert.equal(snapB.combat.playerHp, 1856);
    assert.equal(snapB.combat.playerMaxHp, 2781);
  } finally {
    globalThis.document = prevDoc;
  }
});
