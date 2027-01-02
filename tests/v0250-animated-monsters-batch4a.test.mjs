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

const EXPECTED_DUNGEON_SLUGS = [
  'enchanted_knight',
  'enchanted_pawn',
  'juggler',
  'enchanted_rook',
  'enchanted_bishop',
  'acrobat',
];

const EXPECTED_HIGH_TIER_SLUGS = [
  'magnetic_golem',
  'granite_golem',
  'stalactite_golem',
  'flame_sorcerer',
  'ice_sorcerer',
  'elementalist',
  'werewolf',
  'vampire',
  'zombie',
];

const EXPECTED_56_SLUGS = [
  ...EXPECTED_DUNGEON_SLUGS,
  ...EXPECTED_HIGH_TIER_SLUGS,
];

const EXPECTED_CONSTELLATION_SLUGS = [
  'orion',
  'leo',
  'taurus',
  'gemini',
  'pegasus',
  'draco',
];

const EXPECTED_ANIMATED3_SLUGS = [
  ...EXPECTED_56_SLUGS,
  ...EXPECTED_CONSTELLATION_SLUGS,
];

const EXPECTED_REQUIRED_SENTINEL_FRAMES = [
  'enchanted_knight_idle_0',
  'enchanted_pawn_idle_0',
  'juggler_idle_0',
  'orion_idle_0',
  'leo_idle_0',
  'taurus_idle_0',
  'gemini_idle_0',
  'pegasus_idle_0',
  'draco_idle_0',
  'enchanted_rook_idle_0',
  'magnetic_golem_idle_0',
  'flame_sorcerer_idle_0',
  'werewolf_idle_0',
];

function loadManifest(id) {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), `assets/atlases/${id}.json`), 'utf8'),
  );
}

test('v0.26.0 Gate 1: monsters-animated-3.json & .webp integrity (v2, 21 monsters, 168 frames, 56x56/72x72, WebP <= 420 KB)', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-3.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-3.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.id, 'monsters-animated-3');
  assert.equal(manifest.version, 2);
  assert.equal(manifest.image, 'monsters-animated-3.webp');
  assert.equal(manifest.monsterCount, 21);
  assert.equal(manifest.frameCount, 168);
  assert.equal(Object.keys(manifest.animations).length, 21);
  assert.equal(Object.keys(manifest.frames).length, 168);
  assert.ok(
    webpBytes > 0 && webpBytes <= 420 * 1024,
    `monsters-animated-3.webp (${(webpBytes / 1024).toFixed(1)} KB) must be <= 420 KB`,
  );

  for (const slug of EXPECTED_ANIMATED3_SLUGS) {
    const expectedSize = EXPECTED_56_SLUGS.includes(slug) ? 56 : 72;
    const anim = manifest.animations[slug];
    assert.ok(anim, `Missing animations entry for ${slug}`);
    assert.equal(anim.cellSize, expectedSize);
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
        assert.equal(frame.w, expectedSize);
        assert.equal(frame.h, expectedSize);
        assert.equal(frame.anchorX, 0.5);
        assert.ok(frame.anchorY > 0.5 && frame.anchorY <= 1.0);
      }
    }
  }
});

test('v0.26.0 Gate 2: ATLAS_SCHEMA_VERSIONS["monsters-animated-3"] === 2, compact sentinel ATLAS_REQUIRED_FRAMES, stale v1 rejection, combat extraAtlasIds & GPU eviction', () => {
  const manifest3 = loadManifest('monsters-animated-3');

  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated'));
  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated-2'));
  assert.ok(ANIMATED_MONSTER_ATLAS_IDS.includes('monsters-animated-3'));
  assert.equal(ATLAS_SCHEMA_VERSIONS['monsters-animated-3'], 2);

  const reqFrames = ATLAS_REQUIRED_FRAMES['monsters-animated-3'];
  assert.ok(Array.isArray(reqFrames), 'ATLAS_REQUIRED_FRAMES["monsters-animated-3"] must be defined');
  assert.equal(reqFrames.length, EXPECTED_REQUIRED_SENTINEL_FRAMES.length);
  for (const frameKey of EXPECTED_REQUIRED_SENTINEL_FRAMES) {
    assert.ok(
      reqFrames.includes(frameKey),
      `ATLAS_REQUIRED_FRAMES["monsters-animated-3"] must include ${frameKey}`,
    );
  }

  assert.equal(isManifestCompatible('monsters-animated-3', manifest3), true);
  assert.equal(isManifestCompatible('monsters-animated-3', { ...manifest3, version: 1 }), false);
  const missingFrameManifest = {
    ...manifest3,
    frames: { ...manifest3.frames },
  };
  delete missingFrameManifest.frames.orion_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-3', missingFrameManifest), false);
  const missingV2SentinelManifest = {
    ...manifest3,
    frames: { ...manifest3.frames },
  };
  delete missingV2SentinelManifest.frames.magnetic_golem_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-3', missingV2SentinelManifest), false);

  const registry = createDefaultSceneRegistry();
  const combatDesc = registry.get('combat');
  assert.ok(combatDesc?.extraAtlasIds?.includes('vfx-flipbooks'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated-2'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated-3'));

  // Verify SceneManager evicts monsters-animated-3 GPU texture via gl.deleteTexture when leaving combat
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
  cache.registerGpuTexture('boss-arena', texArena);
  cache.registerGpuTexture('monsters', texMonsters);
  cache.registerGpuTexture('vfx-flipbooks', texVfx);
  cache.registerGpuTexture('monsters-animated', texAnim1);
  cache.registerGpuTexture('monsters-animated-2', texAnim2);
  cache.registerGpuTexture('monsters-animated-3', texAnim3);

  assert.ok(cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-3'));

  // Leave combat -> enhancing
  manager.switchScene('enhancing', true);

  assert.ok(
    deletedTextures.includes(texAnim3),
    'monsters-animated-3 GPU texture must be evicted via gl.deleteTexture when leaving combat',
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
    !cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-3'),
    'monsters-animated-3 must no longer be active after leaving combat',
  );
});

test('v0.26.0 Gate 3: BossArenaScene Tier 1 loop resolves enemies across all 3 animated atlases + Batch 4B+4C monsters simultaneously (idle & attack, zero Tier 2 bleed)', () => {
  const animManifest1 = loadManifest('monsters-animated');
  const animManifest2 = loadManifest('monsters-animated-2');
  const animManifest3 = loadManifest('monsters-animated-3');

  // Verify resolveAnimatedMonsterFrame across states for monsters-animated-3 (Batch 4A + 4B/4C)
  assert.equal(
    resolveAnimatedMonsterFrame('orion', animManifest3, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('magnetic_golem', animManifest3, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('enchanted_knight', animManifest3, { alive: true, elapsed: 0, attackTimer: 0.2 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('flame_sorcerer', animManifest3, { alive: true, elapsed: 0, attackTimer: 0.2 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('draco', animManifest3, { alive: true, elapsed: 0, castProgress: 0.8 })?.state,
    'windup',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('werewolf', animManifest3, { alive: true, elapsed: 0, hurtTimer: 0.1 })?.state,
    'hurt',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('acrobat', animManifest3, { alive: false, elapsed: 0 })?.state,
    'downed',
  );

  const monsterAtlas = new MonsterPixelAtlas();
  const dummy = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);
  // Pre-bake all test enemies in Tier 2 to ensure Tier 1 beats Tier 2 with zero bleed
  monsterAtlas.putMonsterPixels('evergreen_dragon', dummy);
  monsterAtlas.putMonsterPixels('manticore', dummy);
  monsterAtlas.putMonsterPixels('orion', dummy);
  monsterAtlas.putMonsterPixels('enchanted_knight', dummy);
  monsterAtlas.putMonsterPixels('magnetic_golem', dummy);
  monsterAtlas.putMonsterPixels('flame_sorcerer', dummy);
  monsterAtlas.putMonsterPixels('werewolf', dummy);
  monsterAtlas.putMonsterPixels('acrobat', dummy);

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
          enchanted_knight: { x: 96, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
        },
      },
    },
    texture: { id: 'monsters-legacy-tex' },
  };
  const texAnim1 = { id: 'monsters-animated-tex' };
  const texAnim2 = { id: 'monsters-animated-2-tex' };
  const texAnim3 = { id: 'monsters-animated-3-tex' };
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
  ]);

  const makeCombatState = (enemyConfigs) => ({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/constellation_temple',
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

  // Pass 1: IDLE state — 4 enemies simultaneously across all 3 animated atlases
  const idleState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 0 },
    { monsterId: '/monsters/manticore', castSeq: 0 },
    { monsterId: '/monsters/orion', castSeq: 0 },
    { monsterId: '/monsters/enchanted_knight', castSeq: 0 },
  ]);
  scene.enter(idleState);
  scene.onStateUpdate(idleState);

  const mockIdle = makeMockBatcher();
  scene.render(
    mockIdle.batcher,
    fakePrimaryAtlas,
    idleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const idleAnim1 = mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(idleAnim1.length, 1, 'evergreen_dragon must draw from monsters-animated');
  assert.match(idleAnim1[0].frame, /^evergreen_dragon_idle_[0-3]$/);
  assert.equal(idleAnim1[0].texture, texAnim1);

  const idleAnim2 = mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(idleAnim2.length, 1, 'manticore must draw from monsters-animated-2');
  assert.match(idleAnim2[0].frame, /^manticore_idle_[0-3]$/);
  assert.equal(idleAnim2[0].texture, texAnim2);

  const idleAnim3 = mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-3');
  assert.equal(idleAnim3.length, 2, 'orion & enchanted_knight must draw from monsters-animated-3');
  assert.ok(
    idleAnim3.some((d) => /^orion_idle_[0-3]$/.test(d.frame) && d.texture === texAnim3),
    'orion must draw idle frame with monsters-animated-3 texture',
  );
  assert.ok(
    idleAnim3.some((d) => /^enchanted_knight_idle_[0-3]$/.test(d.frame) && d.texture === texAnim3),
    'enchanted_knight must draw idle frame with monsters-animated-3 texture',
  );

  assert.equal(
    mockIdle.monsterDraws.length,
    0,
    'Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas',
  );
  assert.equal(
    mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters').length,
    0,
    'Tier 1 monsters must NOT fall back to legacy monsters.webp',
  );
  assert.equal(
    mockIdle.bindCalls[mockIdle.bindCalls.length - 1]?.atlasId,
    'boss-arena',
    'atlas binding must return to boss-arena after Y-sorted draw',
  );

  // Pass 2: ATTACK state — trigger castSeq increment on all 4 enemies
  const attackState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 1 },
    { monsterId: '/monsters/manticore', castSeq: 1 },
    { monsterId: '/monsters/orion', castSeq: 1 },
    { monsterId: '/monsters/enchanted_knight', castSeq: 1 },
  ]);
  scene.onStateUpdate(attackState);

  const mockAttack = makeMockBatcher();
  scene.render(
    mockAttack.batcher,
    fakePrimaryAtlas,
    attackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const atkAnim1 = mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(atkAnim1.length, 1);
  assert.match(atkAnim1[0].frame, /^evergreen_dragon_attack_[0-3]$/);
  assert.equal(atkAnim1[0].texture, texAnim1);

  const atkAnim2 = mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(atkAnim2.length, 1);
  assert.match(atkAnim2[0].frame, /^manticore_attack_[0-3]$/);
  assert.equal(atkAnim2[0].texture, texAnim2);

  const atkAnim3 = mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-3');
  assert.equal(atkAnim3.length, 2);
  assert.ok(
    atkAnim3.some((d) => /^orion_attack_[0-3]$/.test(d.frame) && d.texture === texAnim3),
    'orion must draw attack frame with monsters-animated-3 texture',
  );
  assert.ok(
    atkAnim3.some((d) => /^enchanted_knight_attack_[0-3]$/.test(d.frame) && d.texture === texAnim3),
    'enchanted_knight must draw attack frame with monsters-animated-3 texture',
  );

  assert.equal(mockAttack.monsterDraws.length, 0, 'Attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockAttack.bindCalls[mockAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 3: Batch 4B+4C monsters (magnetic_golem, flame_sorcerer, werewolf, acrobat) — IDLE & ATTACK Tier 1 rendering with zero bleed
  const batch4bcSlugs = ['magnetic_golem', 'flame_sorcerer', 'werewolf', 'acrobat'];
  const batch4bcIdleState = makeCombatState(
    batch4bcSlugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 0 })),
  );
  scene.enter(batch4bcIdleState);
  scene.onStateUpdate(batch4bcIdleState);

  const mockBatch4bcIdle = makeMockBatcher();
  scene.render(
    mockBatch4bcIdle.batcher,
    fakePrimaryAtlas,
    batch4bcIdleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b4bcIdleDraws = mockBatch4bcIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-3');
  assert.equal(b4bcIdleDraws.length, 4, 'all 4 Batch 4B+4C monsters must draw from monsters-animated-3');
  for (const slug of batch4bcSlugs) {
    assert.ok(
      b4bcIdleDraws.some((d) => new RegExp(`^${slug}_idle_[0-3]$`).test(d.frame) && d.texture === texAnim3),
      `${slug} must draw idle frame with monsters-animated-3 texture`,
    );
  }
  assert.equal(mockBatch4bcIdle.monsterDraws.length, 0, 'Batch 4B+4C Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch4bcIdle.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);

  const batch4bcAttackState = makeCombatState(
    batch4bcSlugs.map((slug) => ({ monsterId: `/monsters/${slug}`, castSeq: 1 })),
  );
  scene.onStateUpdate(batch4bcAttackState);

  const mockBatch4bcAttack = makeMockBatcher();
  scene.render(
    mockBatch4bcAttack.batcher,
    fakePrimaryAtlas,
    batch4bcAttackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b4bcAtkDraws = mockBatch4bcAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-3');
  assert.equal(b4bcAtkDraws.length, 4, 'all 4 Batch 4B+4C monsters must draw attack frames from monsters-animated-3');
  for (const slug of batch4bcSlugs) {
    assert.ok(
      b4bcAtkDraws.some((d) => new RegExp(`^${slug}_attack_[0-3]$`).test(d.frame) && d.texture === texAnim3),
      `${slug} must draw attack frame with monsters-animated-3 texture`,
    );
  }
  assert.equal(mockBatch4bcAttack.monsterDraws.length, 0, 'Batch 4B+4C attack state must NOT bleed into Tier 2 MonsterPixelAtlas');
  assert.equal(mockBatch4bcAttack.spriteDraws.filter((d) => d.atlasId === 'monsters').length, 0);
  assert.equal(mockBatch4bcAttack.bindCalls[mockBatch4bcAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');
});
