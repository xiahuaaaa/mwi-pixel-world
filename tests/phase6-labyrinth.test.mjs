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
  extractLabyrinthState,
  findLiveLabyrinthFiberState,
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
      roomData: { roomType: '/labyrinth_room_types/descend' },
    },
  });
  assert.ok(descend);
  assert.equal(descend.telemetry.active, true);
  assert.equal(descend.telemetry.floor, 15);
  assert.equal(descend.telemetry.roomType, 'descend');

  // 2e. HUD summary strings
  assert.equal(
    formatLabyrinthHudSummary({
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'combat',
      monsterId: 'shadow_archer',
      monsterName: '暗影弓手',
      monsterLevel: 349,
    }),
    '迷宫 F12 · 暗影弓手 Lv.349',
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
    '迷宫 F12 · 制作房 (64% · 82s)',
  );
  assert.equal(
    formatLabyrinthHudSummary({
      ...INITIAL_LABYRINTH_TELEMETRY,
      active: true,
      floor: 12,
      roomType: 'treasure',
    }),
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
