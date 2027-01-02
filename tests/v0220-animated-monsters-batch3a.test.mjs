import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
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

const EXPECTED_BATCH3A_SLUGS = [
  'chronofrost_sorcerer',
  'captain_fishhook',
  'enchanted_king',
  'enchanted_queen',
  'the_watcher',
  'gobo_chieftain',
];

const EXPECTED_BATCH3B_SLUGS = [
  'marine_huntress',
  'deranged_jester',
  'manticore',
  'griffin',
  'centaur_archer',
  'red_panda',
];

const EXPECTED_ANIMATED2_SLUGS = [
  ...EXPECTED_BATCH3A_SLUGS,
  ...EXPECTED_BATCH3B_SLUGS,
];

function loadAnimatedManifest1() {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/monsters-animated.json'), 'utf8'),
  );
}

function loadAnimatedManifest2() {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/monsters-animated-2.json'), 'utf8'),
  );
}

test('v0.24.0 Gate 1: monsters-animated-2.json & .webp integrity (v2, 12 bosses, 96 frames, all 72x72, WebP <= 420 KB)', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-2.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/monsters-animated-2.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.id, 'monsters-animated-2');
  assert.equal(manifest.version, 2);
  assert.equal(manifest.image, 'monsters-animated-2.webp');
  assert.equal(manifest.monsterCount, 12);
  assert.equal(manifest.frameCount, 96);
  assert.equal(Object.keys(manifest.animations).length, 12);
  assert.equal(Object.keys(manifest.frames).length, 96);
  assert.ok(
    webpBytes > 0 && webpBytes <= 420 * 1024,
    `monsters-animated-2.webp (${(webpBytes / 1024).toFixed(1)} KB) must be <= 420 KB`,
  );

  for (const slug of EXPECTED_ANIMATED2_SLUGS) {
    const anim = manifest.animations[slug];
    assert.ok(anim, `Missing animations entry for ${slug}`);
    assert.equal(anim.cellSize, 72);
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
        assert.equal(frame.w, 72);
        assert.equal(frame.h, 72);
        assert.equal(frame.anchorX, 0.5);
        assert.ok(frame.anchorY > 0.5 && frame.anchorY <= 1.0);
      }
    }
  }
});

test('v0.24.0 Gate 2: ATLAS_SCHEMA_VERSIONS["monsters-animated-2"] === 2, ATLAS_REQUIRED_FRAMES (12 bosses), stale v1 rejection, combat extraAtlasIds & GPU eviction', () => {
  const manifest2 = loadAnimatedManifest2();

  assert.equal(ATLAS_SCHEMA_VERSIONS['monsters-animated-2'], 2);
  const reqFrames = ATLAS_REQUIRED_FRAMES['monsters-animated-2'];
  assert.ok(Array.isArray(reqFrames), 'ATLAS_REQUIRED_FRAMES["monsters-animated-2"] must be defined');
  assert.equal(reqFrames.length, 12);
  for (const slug of EXPECTED_ANIMATED2_SLUGS) {
    assert.ok(
      reqFrames.includes(`${slug}_idle_0`),
      `ATLAS_REQUIRED_FRAMES["monsters-animated-2"] must include ${slug}_idle_0`,
    );
  }

  assert.equal(isManifestCompatible('monsters-animated-2', manifest2), true);
  assert.equal(isManifestCompatible('monsters-animated-2', { ...manifest2, version: 1 }), false);
  const missingFrameManifest = {
    ...manifest2,
    frames: { ...manifest2.frames },
  };
  delete missingFrameManifest.frames.the_watcher_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-2', missingFrameManifest), false);
  const missingBatch3bManifest = {
    ...manifest2,
    frames: { ...manifest2.frames },
  };
  delete missingBatch3bManifest.frames.marine_huntress_idle_0;
  assert.equal(isManifestCompatible('monsters-animated-2', missingBatch3bManifest), false);

  const registry = createDefaultSceneRegistry();
  const combatDesc = registry.get('combat');
  assert.ok(combatDesc?.extraAtlasIds?.includes('vfx-flipbooks'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated-2'));

  // Verify SceneManager evicts monsters-animated-2 GPU texture via gl.deleteTexture when leaving combat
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
  cache.registerGpuTexture('boss-arena', texArena);
  cache.registerGpuTexture('monsters', texMonsters);
  cache.registerGpuTexture('vfx-flipbooks', texVfx);
  cache.registerGpuTexture('monsters-animated', texAnim1);
  cache.registerGpuTexture('monsters-animated-2', texAnim2);

  assert.ok(cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-2'));

  // Leave combat -> enhancing
  manager.switchScene('enhancing', true);

  assert.ok(
    deletedTextures.includes(texAnim2),
    'monsters-animated-2 GPU texture must be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    deletedTextures.includes(texAnim1),
    'monsters-animated GPU texture must also remain evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    !cache.getDiagnostics().activeGpuScenes.includes('monsters-animated-2'),
    'monsters-animated-2 must no longer be active after leaving combat',
  );
});

test('v0.24.0 Gate 3: BossArenaScene Tier 1 multi-atlas priority (monsters-animated + monsters-animated-2 v2 Batch 3A & 3B idle & attack + fallback, zero bleed)', () => {
  const animManifest1 = loadAnimatedManifest1();
  const animManifest2 = loadAnimatedManifest2();

  // Quick 5-state check on Batch 3A & 3B monsters via resolveAnimatedMonsterFrame
  assert.equal(
    resolveAnimatedMonsterFrame('chronofrost_sorcerer', animManifest2, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('marine_huntress', animManifest2, { alive: true, elapsed: 0 })?.state,
    'idle',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('the_watcher', animManifest2, { alive: true, elapsed: 0, castProgress: 0.8 })?.state,
    'windup',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('deranged_jester', animManifest2, { alive: true, elapsed: 0, attackTimer: 0.25 })?.state,
    'attack',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('manticore', animManifest2, { alive: true, elapsed: 0, hurtTimer: 0.1 })?.state,
    'hurt',
  );
  assert.equal(
    resolveAnimatedMonsterFrame('red_panda', animManifest2, { alive: false, elapsed: 0 })?.state,
    'downed',
  );

  const monsterAtlas = new MonsterPixelAtlas();
  const dummy = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);
  // Pre-bake evergreen_dragon, Batch 3A & Batch 3B bosses in Tier 2 to ensure Tier 1 beats Tier 2 with zero bleed
  monsterAtlas.putMonsterPixels('evergreen_dragon', dummy);
  monsterAtlas.putMonsterPixels('chronofrost_sorcerer', dummy);
  monsterAtlas.putMonsterPixels('the_watcher', dummy);
  monsterAtlas.putMonsterPixels('marine_huntress', dummy);
  monsterAtlas.putMonsterPixels('deranged_jester', dummy);
  monsterAtlas.putMonsterPixels('manticore', dummy);
  monsterAtlas.putMonsterPixels('red_panda', dummy);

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
          chronofrost_sorcerer: { x: 32, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          the_watcher: { x: 64, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          fly: { x: 96, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
        },
      },
    },
    texture: { id: 'monsters-legacy-tex' },
  };
  const texAnim1 = { id: 'monsters-animated-tex' };
  const texAnim2 = { id: 'monsters-animated-2-tex' };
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
  ]);

  const makeCombatState = (enemyConfigs) => ({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/dragon_planet',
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

  // Pass 1: IDLE state — 4 enemies simultaneously spanning:
  // - enemy_0: evergreen_dragon -> Tier 1 (monsters-animated)
  // - enemy_1: chronofrost_sorcerer -> Tier 1 (monsters-animated-2)
  // - enemy_2: the_watcher -> Tier 1 (monsters-animated-2)
  // - enemy_3: fly -> unbaked Tier 3 fallback (monsters.webp)
  const idleState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 0 },
    { monsterId: '/monsters/chronofrost_sorcerer', castSeq: 0 },
    { monsterId: '/monsters/the_watcher', castSeq: 0 },
    { monsterId: '/monsters/fly', castSeq: 0 },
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

  // Verify monsters-animated (evergreen_dragon)
  const idleAnim1Draws = mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(idleAnim1Draws.length, 1, 'evergreen_dragon must draw from monsters-animated');
  assert.match(idleAnim1Draws[0].frame, /^evergreen_dragon_idle_[0-3]$/);
  assert.equal(idleAnim1Draws[0].texture, texAnim1);

  // Verify monsters-animated-2 (chronofrost_sorcerer + the_watcher in idle)
  const idleAnim2Draws = mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(idleAnim2Draws.length, 2, 'chronofrost_sorcerer & the_watcher must draw from monsters-animated-2');
  assert.ok(
    idleAnim2Draws.some((d) => /^chronofrost_sorcerer_idle_[0-3]$/.test(d.frame) && d.texture === texAnim2),
    'chronofrost_sorcerer must draw idle frame with animBinding2.texture',
  );
  assert.ok(
    idleAnim2Draws.some((d) => /^the_watcher_idle_[0-3]$/.test(d.frame) && d.texture === texAnim2),
    'the_watcher must draw idle frame with animBinding2.texture',
  );

  // Verify unbaked fallback (fly -> Tier 3 monsters.webp) and zero fallback bleed
  const idleLegacyDraws = mockIdle.spriteDraws.filter((d) => d.atlasId === 'monsters');
  assert.equal(idleLegacyDraws.length, 1, 'only unbaked fly should fall back to monsters.webp');
  assert.equal(idleLegacyDraws[0].frame, 'fly');
  assert.equal(
    mockIdle.monsterDraws.length,
    0,
    'Tier 1 monsters must NOT bleed into Tier 2 MonsterPixelAtlas',
  );
  assert.equal(
    mockIdle.bindCalls[mockIdle.bindCalls.length - 1]?.atlasId,
    'boss-arena',
    'atlas binding must return to boss-arena after Y-sorted draw',
  );

  // Pass 2: ATTACK state — trigger castSeq increment on chronofrost_sorcerer & the_watcher
  const attackState = makeCombatState([
    { monsterId: '/monsters/evergreen_dragon', castSeq: 0 },
    { monsterId: '/monsters/chronofrost_sorcerer', castSeq: 1 },
    { monsterId: '/monsters/the_watcher', castSeq: 1 },
    { monsterId: '/monsters/fly', castSeq: 0 },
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

  const atkAnim1Draws = mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(atkAnim1Draws.length, 1);
  assert.match(atkAnim1Draws[0].frame, /^evergreen_dragon_idle_[0-3]$/);

  const atkAnim2Draws = mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(atkAnim2Draws.length, 2);
  assert.ok(
    atkAnim2Draws.some((d) => /^chronofrost_sorcerer_attack_[0-3]$/.test(d.frame) && d.texture === texAnim2),
    'chronofrost_sorcerer must draw attack frame from monsters-animated-2 with animBinding2.texture',
  );
  assert.ok(
    atkAnim2Draws.some((d) => /^the_watcher_attack_[0-3]$/.test(d.frame) && d.texture === texAnim2),
    'the_watcher must draw attack frame from monsters-animated-2 with animBinding2.texture',
  );

  const atkLegacyDraws = mockAttack.spriteDraws.filter((d) => d.atlasId === 'monsters');
  assert.equal(atkLegacyDraws.length, 1);
  assert.equal(atkLegacyDraws[0].frame, 'fly');
  assert.equal(mockAttack.monsterDraws.length, 0);
  assert.equal(mockAttack.bindCalls[mockAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');

  // Pass 3: Batch 3B bosses (marine_huntress, deranged_jester, manticore, red_panda) — IDLE & ATTACK Tier 1 rendering with zero bleed
  const batch3bIdleState = makeCombatState([
    { monsterId: '/monsters/marine_huntress', castSeq: 0 },
    { monsterId: '/monsters/deranged_jester', castSeq: 0 },
    { monsterId: '/monsters/manticore', castSeq: 0 },
    { monsterId: '/monsters/red_panda', castSeq: 0 },
  ]);
  scene.enter(batch3bIdleState);
  scene.onStateUpdate(batch3bIdleState);

  const mockBatch3bIdle = makeMockBatcher();
  scene.render(
    mockBatch3bIdle.batcher,
    fakePrimaryAtlas,
    batch3bIdleState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b3bIdleDraws = mockBatch3bIdle.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(b3bIdleDraws.length, 4, 'all 4 Batch 3B bosses must draw from monsters-animated-2');
  for (const slug of ['marine_huntress', 'deranged_jester', 'manticore', 'red_panda']) {
    assert.ok(
      b3bIdleDraws.some((d) => new RegExp(`^${slug}_idle_[0-3]$`).test(d.frame) && d.texture === texAnim2),
      `${slug} must draw idle frame from monsters-animated-2 with animBinding2.texture`,
    );
  }
  assert.equal(mockBatch3bIdle.monsterDraws.length, 0, 'Batch 3B Tier 1 bosses must NOT bleed into Tier 2 MonsterPixelAtlas');

  const batch3bAttackState = makeCombatState([
    { monsterId: '/monsters/marine_huntress', castSeq: 1 },
    { monsterId: '/monsters/deranged_jester', castSeq: 1 },
    { monsterId: '/monsters/manticore', castSeq: 1 },
    { monsterId: '/monsters/red_panda', castSeq: 1 },
  ]);
  scene.onStateUpdate(batch3bAttackState);

  const mockBatch3bAttack = makeMockBatcher();
  scene.render(
    mockBatch3bAttack.batcher,
    fakePrimaryAtlas,
    batch3bAttackState,
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  const b3bAtkDraws = mockBatch3bAttack.spriteDraws.filter((d) => d.atlasId === 'monsters-animated-2');
  assert.equal(b3bAtkDraws.length, 4, 'all 4 Batch 3B bosses must draw attack frames from monsters-animated-2');
  for (const slug of ['marine_huntress', 'deranged_jester', 'manticore', 'red_panda']) {
    assert.ok(
      b3bAtkDraws.some((d) => new RegExp(`^${slug}_attack_[0-3]$`).test(d.frame) && d.texture === texAnim2),
      `${slug} must draw attack frame from monsters-animated-2 with animBinding2.texture`,
    );
  }
  assert.equal(mockBatch3bAttack.monsterDraws.length, 0);
  assert.equal(mockBatch3bAttack.bindCalls[mockBatch3bAttack.bindCalls.length - 1]?.atlasId, 'boss-arena');
});
