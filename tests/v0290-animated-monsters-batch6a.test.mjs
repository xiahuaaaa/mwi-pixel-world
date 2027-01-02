import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  ANIMATED_MONSTER_ATLAS_IDS,
  ATLAS_REQUIRED_FRAMES,
  ATLAS_SCHEMA_VERSIONS,
  isManifestCompatible,
} from '../src/assets/atlas-cache.ts';
import {
  MONSTER_CELL_SIZE,
  MonsterPixelAtlas,
} from '../src/assets/monster-pixel-atlas.ts';
import { INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import {
  BossArenaScene,
  resolveAnimatedMonsterFrame,
} from '../src/scenes/boss-arena.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';
import { createDefaultSceneRegistry } from '../src/scenes/scene-registry.ts';

const EXPECTED_ANIMATED5_SLUGS = [
  'gummy_bear',
  'zombie_bear',
  'panda',
  'fly',
  'slimy',
  'rat',
  'rabid_rabbit',
  'jackalope',
  'skunk',
  'snake',
  'squawker',
  'trial_badger',
];

const EXPECTED_REQUIRED_SENTINEL_FRAMES = [
  'gummy_bear_idle_0',
  'panda_idle_0',
  'squawker_idle_0',
  'trial_badger_idle_0',
];

function loadManifest(id) {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), `assets/atlases/${id}.json`), 'utf8'),
  );
}

test('v0.29.0 Gate 1: monsters-animated-5.json & .webp integrity (v1, 12 monsters, 96 frames, all 56x56, WebP <= 420 KB)', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-5.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-5.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.id, 'monsters-animated-5');
  assert.equal(manifest.version, 1);
  assert.equal(manifest.image, 'monsters-animated-5.webp');
  assert.equal(manifest.monsterCount, 12);
  assert.equal(manifest.frameCount, 96);
  assert.equal(Object.keys(manifest.animations).length, 12);
  assert.equal(Object.keys(manifest.frames).length, 96);
  assert.ok(
    webpBytes > 0 && webpBytes <= 420 * 1024,
    `monsters-animated-5.webp (${(webpBytes / 1024).toFixed(1)} KB) must be <= 420 KB`,
  );

  for (const slug of EXPECTED_ANIMATED5_SLUGS) {
    const anim = manifest.animations[slug];
    assert.ok(anim, `Missing animations entry for ${slug}`);
    assert.equal(anim.cellSize, 56);
    assert.equal(anim.idle.length, 4);
    assert.equal(anim.attack.length, 4);
    assert.equal(anim.idleFps, 5.5);
    assert.equal(anim.attackFps, 9.0);

    for (let i = 0; i < 4; i++) {
      const idleKey = `${slug}_idle_${i}`;
      const atkKey = `${slug}_attack_${i}`;
      assert.equal(anim.idle[i], idleKey);
      assert.equal(anim.attack[i], atkKey);

      for (const key of [idleKey, atkKey]) {
        const frame = manifest.frames[key];
        assert.ok(frame, `Missing frame ${key}`);
        assert.equal(frame.w, 56);
        assert.equal(frame.h, 56);
        assert.equal(frame.anchorX, 0.5);
        assert.ok(frame.anchorY > 0.5 && frame.anchorY <= 1.0);
      }
    }
  }
});

test('v0.29.0 Gate 2: ANIMATED_MONSTER_ATLAS_IDS, ATLAS_SCHEMA_VERSIONS["monsters-animated-5"] === 1, sentinel ATLAS_REQUIRED_FRAMES, combat extraAtlasIds & GPU eviction', () => {
  const manifest5 = loadManifest('monsters-animated-5');

  assert.deepEqual(ANIMATED_MONSTER_ATLAS_IDS, [
    'monsters-animated',
    'monsters-animated-2',
    'monsters-animated-3',
    'monsters-animated-4',
    'monsters-animated-5',
  ]);
  assert.equal(ATLAS_SCHEMA_VERSIONS['monsters-animated-5'], 1);

  const reqFrames = ATLAS_REQUIRED_FRAMES['monsters-animated-5'];
  assert.ok(Array.isArray(reqFrames), 'ATLAS_REQUIRED_FRAMES["monsters-animated-5"] must be defined');
  assert.equal(reqFrames.length, EXPECTED_REQUIRED_SENTINEL_FRAMES.length);
  for (const frameKey of EXPECTED_REQUIRED_SENTINEL_FRAMES) {
    assert.ok(
      reqFrames.includes(frameKey),
      `ATLAS_REQUIRED_FRAMES["monsters-animated-5"] must include ${frameKey}`,
    );
  }

  assert.equal(isManifestCompatible('monsters-animated-5', manifest5), true);
  assert.equal(isManifestCompatible('monsters-animated-5', { ...manifest5, version: 0 }), false);
  const missingGummyManifest = {
    ...manifest5,
    frames: { ...manifest5.frames },
  };
  delete missingGummyManifest.frames.gummy_bear_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-5', missingGummyManifest), false);
  const missingBadgerManifest = {
    ...manifest5,
    frames: { ...manifest5.frames },
  };
  delete missingBadgerManifest.frames.trial_badger_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-5', missingBadgerManifest), false);

  const registry = createDefaultSceneRegistry();
  const combatDesc = registry.get('combat');
  assert.deepEqual(combatDesc?.extraAtlasIds, [
    'vfx-flipbooks',
    'monsters-animated',
    'monsters-animated-2',
    'monsters-animated-3',
    'monsters-animated-4',
    'monsters-animated-5',
  ]);

  // Verify SceneManager evicts monsters-animated-5 GPU texture via gl.deleteTexture when leaving combat
  const deletedTextures = [];
  const fakeGl = {
    deleteTexture(tex) {
      deletedTextures.push(tex);
    },
  };
  const manager = new SceneManager();
  const cache = manager.getAtlasCache();
  manager.batcher.gl = fakeGl;

  manager.switchScene('combat', true);
  const texArena = { id: 'boss-arena-tex' };
  const texMonsters = { id: 'monsters-tex' };
  const texVfx = { id: 'vfx-tex' };
  const texAnim1 = { id: 'monsters-animated-tex' };
  const texAnim2 = { id: 'monsters-animated-2-tex' };
  const texAnim3 = { id: 'monsters-animated-3-tex' };
  const texAnim4 = { id: 'monsters-animated-4-tex' };
  const texAnim5 = { id: 'monsters-animated-5-tex' };
  cache.registerGpuTexture('boss-arena', texArena);
  cache.registerGpuTexture('monsters', texMonsters);
  cache.registerGpuTexture('vfx-flipbooks', texVfx);
  cache.registerGpuTexture('monsters-animated', texAnim1);
  cache.registerGpuTexture('monsters-animated-2', texAnim2);
  cache.registerGpuTexture('monsters-animated-3', texAnim3);
  cache.registerGpuTexture('monsters-animated-4', texAnim4);
  cache.registerGpuTexture('monsters-animated-5', texAnim5);

  assert.ok(cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-5'));

  // Leave combat -> enhancing
  manager.switchScene('enhancing', true);

  assert.ok(
    deletedTextures.includes(texAnim5),
    'monsters-animated-5 GPU texture must be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    deletedTextures.includes(texAnim4),
    'monsters-animated-4 GPU texture must also be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    deletedTextures.includes(texAnim3),
    'monsters-animated-3 GPU texture must also be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    deletedTextures.includes(texAnim2),
    'monsters-animated-2 GPU texture must also be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    deletedTextures.includes(texAnim1),
    'monsters-animated GPU texture must also be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    !cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-5'),
    'monsters-animated-5 must no longer be active after leaving combat',
  );
});

test('v0.29.0 Gate 3: BossArenaScene Tier 1 loop resolves enemies from monsters-animated-5 simultaneously alongside earlier atlases (idle & attack, zero Tier 2 bleed)', () => {
  const animManifest1 = loadManifest('monsters-animated');
  const animManifest2 = loadManifest('monsters-animated-2');
  const animManifest3 = loadManifest('monsters-animated-3');
  const animManifest4 = loadManifest('monsters-animated-4');
  const animManifest5 = loadManifest('monsters-animated-5');

  // Verify resolveAnimatedMonsterFrame across states for monsters-animated-5
  assert.equal(
    resolveAnimatedMonsterFrame('gummy_bear', animManifest5, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('panda', animManifest5, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('squawker', animManifest5, { alive: true, elapsed: 0, attackTimer: 0.2 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('trial_badger', animManifest5, { alive: true, elapsed: 0, attackTimer: 0.2 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('jackalope', animManifest5, { alive: true, elapsed: 0, castProgress: 0.8 })?.state,
    'windup',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('snake', animManifest5, { alive: true, elapsed: 0, hurtTimer: 0.1 })?.state,
    'hurt',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('zombie_bear', animManifest5, { alive: false, elapsed: 0 })?.state,
    'downed',
  );

  const monsterAtlas = new MonsterPixelAtlas();
  const dummy = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);
  // Pre-bake all test enemies in Tier 2 to ensure Tier 1 beats Tier 2 with zero bleed
  for (const slug of [
    'evergreen_dragon',
    'manticore',
    'orion',
    'anchor_shark',
    'gummy_bear',
    'panda',
    'squawker',
    'trial_badger',
  ]) {
    monsterAtlas.putMonsterPixels(slug, dummy);
  }

  const makeMockBatcher = () => {
    let currentAtlasId = 'boss-arena';
    let currentTexture = null;
    const bindCalls = [];
    const spriteDraws = [];
    const monsterDraws = [];
    return {
      bindCalls,
      spriteDraws,
      monsterDraws,
      batcher: {
        getWebGLContext() { return null; },
        getActiveTexture() { return null; },
        bindAtlas(atlas, texture) {
          currentAtlasId = atlas?.sceneId ?? 'unknown';
          currentTexture = texture ?? null;
          bindCalls.push({ atlasId: currentAtlasId, texture: currentTexture });
        },
        drawSprite(opts) {
          spriteDraws.push({ ...opts, atlasId: currentAtlasId, texture: currentTexture });
        },
        drawRect() {},
        drawMonsterSprite(opts) {
          monsterDraws.push({ ...opts, atlasId: currentAtlasId });
        },
        drawArenaShaderFx() {},
        flushAlpha() {},
        flushAdditive() {},
        flushItems() {},
      },
    };
  };

  const fakePrimaryAtlas = {
    sceneId: 'boss-arena',
    manifest: { frames: { backdrop_void: { w: 480, h: 270 }, white_px: { w: 1, h: 1 } } },
  };
  const fakeMonstersSecondary = {
    atlas: {
      sceneId: 'monsters',
      manifest: {
        frames: {
          green_dragon: { x: 0, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          manticore: { x: 32, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          orion: { x: 64, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          anchor_shark: { x: 96, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          gummy_bear: { x: 128, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          panda: { x: 160, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          squawker: { x: 192, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          trial_badger: { x: 224, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
        },
      },
    },
    texture: { id: 'monsters-legacy-tex' },
  };
  const texAnim1 = { id: 'monsters-animated-tex' };
  const texAnim2 = { id: 'monsters-animated-2-tex' };
  const texAnim3 = { id: 'monsters-animated-3-tex' };
  const texAnim4 = { id: 'monsters-animated-4-tex' };
  const texAnim5 = { id: 'monsters-animated-5-tex' };
  const fakeAnimatedExtras = new Map([
    [
      'monsters-animated',
      {
        atlas: { sceneId: 'monsters-animated', manifest: animManifest1 },
        texture: texAnim1,
      },
    ],
    [
      'monsters-animated-2',
      {
        atlas: { sceneId: 'monsters-animated-2', manifest: animManifest2 },
        texture: texAnim2,
      },
    ],
    [
      'monsters-animated-3',
      {
        atlas: { sceneId: 'monsters-animated-3', manifest: animManifest3 },
        texture: texAnim3,
      },
    ],
    [
      'monsters-animated-4',
      {
        atlas: { sceneId: 'monsters-animated-4', manifest: animManifest4 },
        texture: texAnim4,
      },
    ],
    [
      'monsters-animated-5',
      {
        atlas: { sceneId: 'monsters-animated-5', manifest: animManifest5 },
        texture: texAnim5,
      },
    ],
  ]);

  const makeCombatState = (enemyConfigs) => ({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/bear_with_it',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      allies: [
        {
          id: 'ally_0',
          name: 'Hero',
          isAlly: true,
          hp: 1000,
          maxHp: 1000,
          mp: 200,
          maxMp: 200,
          alive: true,
          combatStyle: 'slash',
          weaponTier: 'celestial',
          monsterId: null,
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
      enemies: enemyConfigs.map((cfg, idx) => ({
        id: `enemy_${idx}`,
        name: cfg.monsterId,
        isAlly: false,
        hp: 5000,
        maxHp: 5000,
        mp: 0,
        maxMp: 0,
        alive: true,
        combatStyle: 'slash',
        weaponTier: 'novice',
        monsterId: cfg.monsterId,
        castingAbilityName: null,
        castProgress: cfg.castProgress ?? 0,
        castSeq: cfg.castSeq ?? 0,
      })),
    },
  });

  const scene = new BossArenaScene();

  // Pass 1: IDLE state — 5 enemies simultaneously across all 5 animated atlases
  const crossAtlasIdleState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 0 },
    { monsterId: '/monsters/manticore', castSeq: 0 },
    { monsterId: '/monsters/orion', castSeq: 0 },
    { monsterId: '/monsters/anchor_shark', castSeq: 0 },
    { monsterId: '/monsters/gummy_bear', castSeq: 0 },
  ]);
  scene.enter(crossAtlasIdleState);
  scene.onStateUpdate(crossAtlasIdleState);

  const mockCrossIdle = makeMockBatcher();
  scene.render(
    mockCrossIdle.batcher,
    fakePrimaryAtlas,
    crossAtlasIdleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const idleAnim1 = mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(idleAnim1.length, 1, 'evergreen_dragon must draw from monsters-animated');
  assert.match(idleAnim1[0].frame, /^evergreen_dragon_idle_[0-3]$/);
  assert.equal(idleAnim1[0].texture, texAnim1);

  const idleAnim2 = mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(idleAnim2.length, 1, 'manticore must draw from monsters-animated-2');
  assert.match(idleAnim2[0].frame, /^manticore_idle_[0-3]$/);
  assert.equal(idleAnim2[0].texture, texAnim2);

  const idleAnim3 = mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-3');
  assert.equal(idleAnim3.length, 1, 'orion must draw from monsters-animated-3');
  assert.match(idleAnim3[0].frame, /^orion_idle_[0-3]$/);
  assert.equal(idleAnim3[0].texture, texAnim3);

  const idleAnim4 = mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-4');
  assert.equal(idleAnim4.length, 1, 'anchor_shark must draw from monsters-animated-4');
  assert.match(idleAnim4[0].frame, /^anchor_shark_idle_[0-3]$/);
  assert.equal(idleAnim4[0].texture, texAnim4);

  const idleAnim5 = mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-5');
  assert.equal(idleAnim5.length, 1, 'gummy_bear must draw from monsters-animated-5');
  assert.match(idleAnim5[0].frame, /^gummy_bear_idle_[0-3]$/);
  assert.equal(idleAnim5[0].texture, texAnim5);

  assert.equal(mockCrossIdle.monsterDraws.length, 0, 'Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockCrossIdle.bindCalls[mockCrossIdle.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 2: ATTACK state — trigger castSeq increment across all 5 atlases
  const crossAtlasAttackState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 1 },
    { monsterId: '/monsters/manticore', castSeq: 1 },
    { monsterId: '/monsters/orion', castSeq: 1 },
    { monsterId: '/monsters/anchor_shark', castSeq: 1 },
    { monsterId: '/monsters/gummy_bear', castSeq: 1 },
  ]);
  scene.onStateUpdate(crossAtlasAttackState);

  const mockCrossAttack = makeMockBatcher();
  scene.render(
    mockCrossAttack.batcher,
    fakePrimaryAtlas,
    crossAtlasAttackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const atkAnim1 = mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(atkAnim1.length, 1);
  assert.match(atkAnim1[0].frame, /^evergreen_dragon_attack_[0-3]$/);
  assert.equal(atkAnim1[0].texture, texAnim1);

  const atkAnim2 = mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(atkAnim2.length, 1);
  assert.match(atkAnim2[0].frame, /^manticore_attack_[0-3]$/);
  assert.equal(atkAnim2[0].texture, texAnim2);

  const atkAnim3 = mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-3');
  assert.equal(atkAnim3.length, 1);
  assert.match(atkAnim3[0].frame, /^orion_attack_[0-3]$/);
  assert.equal(atkAnim3[0].texture, texAnim3);

  const atkAnim4 = mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-4');
  assert.equal(atkAnim4.length, 1);
  assert.match(atkAnim4[0].frame, /^anchor_shark_attack_[0-3]$/);
  assert.equal(atkAnim4[0].texture, texAnim4);

  const atkAnim5 = mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-5');
  assert.equal(atkAnim5.length, 1);
  assert.match(atkAnim5[0].frame, /^gummy_bear_attack_[0-3]$/);
  assert.equal(atkAnim5[0].texture, texAnim5);

  assert.equal(mockCrossAttack.monsterDraws.length, 0, 'Attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockCrossAttack.bindCalls[mockCrossAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 3: Batch 6A sentinel monsters (gummy_bear, panda, squawker, trial_badger) in IDLE & ATTACK states
  const batch6aSlugs = ['gummy_bear', 'panda', 'squawker', 'trial_badger'];
  const batch6aIdleState = makeCombatState(
    batch6aSlugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 0 })),
  );
  scene.enter(batch6aIdleState);
  scene.onStateUpdate(batch6aIdleState);

  const mockBatch6aIdle = makeMockBatcher();
  scene.render(
    mockBatch6aIdle.batcher,
    fakePrimaryAtlas,
    batch6aIdleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b6IdleDraws = mockBatch6aIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-5');
  assert.equal(b6IdleDraws.length, 4, 'all 4 Batch 6A sentinel monsters must draw from monsters-animated-5');
  for (const slug of batch6aSlugs) {
    assert.ok(
      b6IdleDraws.some((d) => new RegExp(`^${slug}_idle_[0-3]$`).test(d.frame) && d.texture === texAnim5),
      `${slug} must draw idle frame with monsters-animated-5 texture`,
    );
  }
  assert.equal(mockBatch6aIdle.monsterDraws.length, 0, 'Batch 6A Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch6aIdle.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);

  const batch6aAttackState = makeCombatState(
    batch6aSlugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 1 })),
  );
  scene.onStateUpdate(batch6aAttackState);

  const mockBatch6aAttack = makeMockBatcher();
  scene.render(
    mockBatch6aAttack.batcher,
    fakePrimaryAtlas,
    batch6aAttackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b6AtkDraws = mockBatch6aAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-5');
  assert.equal(b6AtkDraws.length, 4, 'all 4 Batch 6A sentinel monsters must draw attack frames from monsters-animated-5');
  for (const slug of batch6aSlugs) {
    assert.ok(
      b6AtkDraws.some((d) => new RegExp(`^${slug}_attack_[0-3]$`).test(d.frame) && d.texture === texAnim5),
      `${slug} must draw attack frame with monsters-animated-5 texture`,
    );
  }
  assert.equal(mockBatch6aAttack.monsterDraws.length, 0, 'Batch 6A attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch6aAttack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockBatch6aAttack.bindCalls[mockBatch6aAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');
});
