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

const EXPECTED_ANIMATED4_SLUGS = [
  'anchor_shark',
  'brine_marksman',
  'giant_shoebill',
  'tidal_conjuror',
  'magician',
  'novice_sorcerer',
  'treant',
  'jungle_sprite',
  'myconid',
  'dodocamel',
  'butterjerry',
  'gobo_boomy',
  'gobo_shooty',
  'gobo_stabby',
  'gobo_smashy',
  'gobo_slashy',
  'eye',
  'eyes',
  'veyes',
  'aquahorse',
  'alligator',
  'swampy',
  'crab',
  'sea_snail',
  'turtle',
  'frog',
  'black_bear',
  'grizzly_bear',
  'polar_bear',
];

const EXPECTED_REQUIRED_SENTINEL_FRAMES = [
  'anchor_shark_idle_0',
  'treant_idle_0',
  'dodocamel_idle_0',
  'gobo_boomy_idle_0',
  'gobo_smashy_idle_0',
  'veyes_idle_0',
  'alligator_idle_0',
  'polar_bear_idle_0',
];

function loadManifest(id) {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), `assets/atlases/${id}.json`), 'utf8'),
  );
}

test('v0.28.0 Gate 1: monsters-animated-4.json & .webp integrity (v2, 29 monsters, 232 frames, all 56x56, WebP <= 420 KB)', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-4.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-4.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.id, 'monsters-animated-4');
  assert.equal(manifest.version, 2);
  assert.equal(manifest.image, 'monsters-animated-4.webp');
  assert.equal(manifest.monsterCount, 29);
  assert.equal(manifest.frameCount, 232);
  assert.equal(Object.keys(manifest.animations).length, 29);
  assert.equal(Object.keys(manifest.frames).length, 232);
  assert.ok(
    webpBytes > 0 && webpBytes <= 420 * 1024,
    `monsters-animated-4.webp (${(webpBytes / 1024).toFixed(1)} KB) must be <= 420 KB`,
  );

  for (const slug of EXPECTED_ANIMATED4_SLUGS) {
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

test('v0.28.0 Gate 2: ANIMATED_MONSTER_ATLAS_IDS, ATLAS_SCHEMA_VERSIONS["monsters-animated-4"] === 2, sentinel ATLAS_REQUIRED_FRAMES, combat extraAtlasIds & GPU eviction', () => {
  const manifest4 = loadManifest('monsters-animated-4');

  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated'));
  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated-2'));
  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated-3'));
  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated-4'));
  assert.equal(ATLAS_SCHEMA_VERSIONS['monsters-animated-4'], 2);

  const reqFrames = ATLAS_REQUIRED_FRAMES['monsters-animated-4'];
  assert.ok(Array.isArray(reqFrames), 'ATLAS_REQUIRED_FRAMES["monsters-animated-4"] must be defined');
  assert.equal(reqFrames.length, EXPECTED_REQUIRED_SENTINEL_FRAMES.length);
  for (const frameKey of EXPECTED_REQUIRED_SENTINEL_FRAMES) {
    assert.ok(
      reqFrames.includes(frameKey),
      `ATLAS_REQUIRED_FRAMES["monsters-animated-4"] must include ${frameKey}`,
    );
  }

  assert.equal(isManifestCompatible('monsters-animated-4', manifest4), true);
  assert.equal(isManifestCompatible('monsters-animated-4', { ...manifest4, version: 1 }), false);
  assert.equal(isManifestCompatible('monsters-animated-4', { ...manifest4, version: 0 }), false);
  const missingFrameManifest = {
    ...manifest4,
    frames: { ...manifest4.frames },
  };
  delete missingFrameManifest.frames.anchor_shark_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-4', missingFrameManifest), false);
  const missingGoboManifest = {
    ...manifest4,
    frames: { ...manifest4.frames },
  };
  delete missingGoboManifest.frames.gobo_smashy_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-4', missingGoboManifest), false);
  const missingBearManifest = {
    ...manifest4,
    frames: { ...manifest4.frames },
  };
  delete missingBearManifest.frames.polar_bear_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-4', missingBearManifest), false);

  const registry = createDefaultSceneRegistry();
  const combatDesc = registry.get('combat');
  assert.ok(combatDesc?.extraAtlasIds?.includes('vfx-flipbooks'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated-2'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated-3'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated-4'));

  // Verify SceneManager evicts monsters-animated-4 GPU texture via gl.deleteTexture when leaving combat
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
  cache.registerGpuTexture('boss-arena', texArena);
  cache.registerGpuTexture('monsters', texMonsters);
  cache.registerGpuTexture('vfx-flipbooks', texVfx);
  cache.registerGpuTexture('monsters-animated', texAnim1);
  cache.registerGpuTexture('monsters-animated-2', texAnim2);
  cache.registerGpuTexture('monsters-animated-3', texAnim3);
  cache.registerGpuTexture('monsters-animated-4', texAnim4);

  assert.ok(cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-4'));

  // Leave combat -> enhancing
  manager.switchScene('enhancing', true);

  assert.ok(
    deletedTextures.includes(texAnim4),
    'monsters-animated-4 GPU texture must be evicted via gl.deleteTexture when leaving combat',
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
    !cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-4'),
    'monsters-animated-4 must no longer be active after leaving combat',
  );
});

test('v0.28.0 Gate 3: BossArenaScene Tier 1 loop resolves enemies from monsters-animated-4 v2 simultaneously alongside earlier atlases (idle & attack, zero Tier 2 bleed)', () => {
  const animManifest1 = loadManifest('monsters-animated');
  const animManifest2 = loadManifest('monsters-animated-2');
  const animManifest3 = loadManifest('monsters-animated-3');
  const animManifest4 = loadManifest('monsters-animated-4');

  // Verify resolveAnimatedMonsterFrame across states for monsters-animated-4 (v1 + v2)
  assert.equal(
    resolveAnimatedMonsterFrame('anchor_shark', animManifest4, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('gobo_smashy', animManifest4, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('veyes', animManifest4, { alive: true, elapsed: 0, attackTimer: 0.2 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('alligator', animManifest4, { alive: true, elapsed: 0, attackTimer: 0.2 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('polar_bear', animManifest4, { alive: true, elapsed: 0, castProgress: 0.8 })?.state,
    'windup',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('grizzly_bear', animManifest4, { alive: true, elapsed: 0, hurtTimer: 0.1 })?.state,
    'hurt',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('black_bear', animManifest4, { alive: false, elapsed: 0 })?.state,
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
    'treant',
    'dodocamel',
    'gobo_boomy',
    'gobo_smashy',
    'veyes',
    'alligator',
    'polar_bear',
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
          treant: { x: 128, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          dodocamel: { x: 160, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          gobo_boomy: { x: 192, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          gobo_smashy: { x: 224, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          veyes: { x: 256, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          alligator: { x: 288, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          polar_bear: { x: 320, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
        },
      },
    },
    texture: { id: 'monsters-legacy-tex' },
  };
  const texAnim1 = { id: 'monsters-animated-tex' };
  const texAnim2 = { id: 'monsters-animated-2-tex' };
  const texAnim3 = { id: 'monsters-animated-3-tex' };
  const texAnim4 = { id: 'monsters-animated-4-tex' };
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
  ]);

  const makeCombatState = (enemyConfigs) => ({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/gobo_planet',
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

  // Pass 1: IDLE state — 4 enemies simultaneously across all 4 animated atlases
  const crossAtlasIdleState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 0 },
    { monsterId: '/monsters/manticore', castSeq: 0 },
    { monsterId: '/monsters/orion', castSeq: 0 },
    { monsterId: '/monsters/anchor_shark', castSeq: 0 },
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

  assert.equal(mockCrossIdle.monsterDraws.length, 0, 'Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockCrossIdle.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockCrossIdle.bindCalls[mockCrossIdle.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 2: ATTACK state — trigger castSeq increment across all 4 atlases
  const crossAtlasAttackState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 1 },
    { monsterId: '/monsters/manticore', castSeq: 1 },
    { monsterId: '/monsters/orion', castSeq: 1 },
    { monsterId: '/monsters/anchor_shark', castSeq: 1 },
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

  assert.equal(mockCrossAttack.monsterDraws.length, 0, 'Attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockCrossAttack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockCrossAttack.bindCalls[mockCrossAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 3: All 4 sentinel Batch 5A+5B monsters (anchor_shark, treant, dodocamel, gobo_boomy) in IDLE & ATTACK states
  const batch5Slugs = ['anchor_shark', 'treant', 'dodocamel', 'gobo_boomy'];
  const batch5IdleState = makeCombatState(
    batch5Slugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 0 })),
  );
  scene.enter(batch5IdleState);
  scene.onStateUpdate(batch5IdleState);

  const mockBatch5Idle = makeMockBatcher();
  scene.render(
    mockBatch5Idle.batcher,
    fakePrimaryAtlas,
    batch5IdleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b5IdleDraws = mockBatch5Idle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-4');
  assert.equal(b5IdleDraws.length, 4, 'all 4 Batch 5A+5B sentinel monsters must draw from monsters-animated-4');
  for (const slug of batch5Slugs) {
    assert.ok(
      b5IdleDraws.some((d) => new RegExp(`^${slug}_idle_[0-3]$`).test(d.frame) && d.texture === texAnim4),
      `${slug} must draw idle frame with monsters-animated-4 texture`,
    );
  }
  assert.equal(mockBatch5Idle.monsterDraws.length, 0, 'Batch 5A+5B Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch5Idle.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);

  const batch5AttackState = makeCombatState(
    batch5Slugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 1 })),
  );
  scene.onStateUpdate(batch5AttackState);

  const mockBatch5Attack = makeMockBatcher();
  scene.render(
    mockBatch5Attack.batcher,
    fakePrimaryAtlas,
    batch5AttackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b5AtkDraws = mockBatch5Attack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-4');
  assert.equal(b5AtkDraws.length, 4, 'all 4 Batch 5A+5B sentinel monsters must draw attack frames from monsters-animated-4');
  for (const slug of batch5Slugs) {
    assert.ok(
      b5AtkDraws.some((d) => new RegExp(`^${slug}_attack_[0-3]$`).test(d.frame) && d.texture === texAnim4),
      `${slug} must draw attack frame with monsters-animated-4 texture`,
    );
  }
  assert.equal(mockBatch5Attack.monsterDraws.length, 0, 'Batch 5A+5B attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch5Attack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockBatch5Attack.bindCalls[mockBatch5Attack.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 4: New v2 Batch 5B+Bears sentinel monsters (gobo_smashy, veyes, alligator, polar_bear) in IDLE & ATTACK states
  const batch5v2Slugs = ['gobo_smashy', 'veyes', 'alligator', 'polar_bear'];
  const batch5v2IdleState = makeCombatState(
    batch5v2Slugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 0 })),
  );
  scene.enter(batch5v2IdleState);
  scene.onStateUpdate(batch5v2IdleState);

  const mockBatch5v2Idle = makeMockBatcher();
  scene.render(
    mockBatch5v2Idle.batcher,
    fakePrimaryAtlas,
    batch5v2IdleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b5v2IdleDraws = mockBatch5v2Idle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-4');
  assert.equal(b5v2IdleDraws.length, 4, 'all 4 Batch 5B+Bears v2 sentinel monsters must draw from monsters-animated-4');
  for (const slug of batch5v2Slugs) {
    assert.ok(
      b5v2IdleDraws.some((d) => new RegExp(`^${slug}_idle_[0-3]$`).test(d.frame) && d.texture === texAnim4),
      `${slug} must draw idle frame with monsters-animated-4 texture`,
    );
  }
  assert.equal(mockBatch5v2Idle.monsterDraws.length, 0, 'Batch 5B+Bears v2 Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch5v2Idle.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);

  const batch5v2AttackState = makeCombatState(
    batch5v2Slugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 1 })),
  );
  scene.onStateUpdate(batch5v2AttackState);

  const mockBatch5v2Attack = makeMockBatcher();
  scene.render(
    mockBatch5v2Attack.batcher,
    fakePrimaryAtlas,
    batch5v2AttackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b5v2AtkDraws = mockBatch5v2Attack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-4');
  assert.equal(b5v2AtkDraws.length, 4, 'all 4 Batch 5B+Bears v2 sentinel monsters must draw attack frames from monsters-animated-4');
  for (const slug of batch5v2Slugs) {
    assert.ok(
      b5v2AtkDraws.some((d) => new RegExp(`^${slug}_attack_[0-3]$`).test(d.frame) && d.texture === texAnim4),
      `${slug} must draw attack frame with monsters-animated-4 texture`,
    );
  }
  assert.equal(mockBatch5v2Attack.monsterDraws.length, 0, 'Batch 5B+Bears v2 attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch5v2Attack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockBatch5v2Attack.bindCalls[mockBatch5v2Attack.bindCalls.length - 1]?.atlasId, 'boss-arena');
});
