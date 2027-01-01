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

const EXPECTED_LABYRINTH_SLUGS = [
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

const EXPECTED_DRAGON_SLUGS = [
  'evergreen_dragon',
  'frostfire_dragon',
  'sky_dragon',
  'elder_dragon',
];

const EXPECTED_INFERNAL_SLUGS = [
  'infernal_warlock',
  'soul_hunter',
  'abyssal_imp',
  'dusk_revenant',
];

const EXPECTED_DUNGEON_BOSS_SLUGS = [
  'demonic_overlord',
  'the_kraken',
  'luna_empress',
  'crystal_colossus',
];

const EXPECTED_BATCH2_SLUGS = [
  ...EXPECTED_LABYRINTH_SLUGS,
  ...EXPECTED_DRAGON_SLUGS,
  ...EXPECTED_INFERNAL_SLUGS,
  ...EXPECTED_DUNGEON_BOSS_SLUGS,
];

const LARGE_BOSS_SLUG_SET = new Set([
  ...EXPECTED_DRAGON_SLUGS,
  ...EXPECTED_DUNGEON_BOSS_SLUGS,
]);

function loadAnimatedManifest() {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/monsters-animated.json'), 'utf8'),
  );
}

test('v0.19.0 Gate 1: monsters-animated.json & .webp integrity (v3, 22 monsters, 176 frames, Batch 2 Dungeon Bosses + Infernal, WebP <= 420 KB)', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/monsters-animated.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/monsters-animated.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.id, 'monsters-animated');
  assert.equal(manifest.version, 3);
  assert.equal(manifest.image, 'monsters-animated.webp');
  assert.equal(manifest.monsterCount, 22);
  assert.equal(manifest.frameCount, 176);
  assert.equal(Object.keys(manifest.animations).length, 22);
  assert.equal(Object.keys(manifest.frames).length, 176);
  assert.ok(
    webpBytes > 0 && webpBytes <= 420 * 1024,
    `monsters-animated.webp (${(webpBytes / 1024).toFixed(1)} KB) must be <= 420 KB`,
  );

  for (const slug of EXPECTED_BATCH2_SLUGS) {
    const anim = manifest.animations[slug];
    assert.ok(anim, `Missing animations entry for ${slug}`);
    assert.equal(anim.cellSize, LARGE_BOSS_SLUG_SET.has(slug) ? 72 : 56);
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
        assert.equal(frame.w, anim.cellSize);
        assert.equal(frame.h, anim.cellSize);
        assert.equal(frame.anchorX, 0.5);
        assert.ok(frame.anchorY > 0.5 && frame.anchorY <= 1.0);
      }
    }
  }
});

test('v0.19.0 Gate 2: ATLAS_SCHEMA_VERSIONS["monsters-animated"] === 3, combat extraAtlasIds registration & SceneManager GPU eviction via gl.deleteTexture', () => {
  const manifest = loadAnimatedManifest();
  assert.equal(ATLAS_SCHEMA_VERSIONS['monsters-animated'], 3);
  assert.ok(ATLAS_REQUIRED_FRAMES['monsters-animated']?.length >= 9);
  assert.ok(ATLAS_REQUIRED_FRAMES['monsters-animated']?.includes('mimic_idle_0'));
  assert.ok(ATLAS_REQUIRED_FRAMES['monsters-animated']?.includes('elder_dragon_idle_0'));
  assert.ok(ATLAS_REQUIRED_FRAMES['monsters-animated']?.includes('demonic_overlord_idle_0'));
  assert.ok(ATLAS_REQUIRED_FRAMES['monsters-animated']?.includes('the_kraken_idle_0'));
  assert.ok(ATLAS_REQUIRED_FRAMES['monsters-animated']?.includes('abyssal_imp_idle_0'));
  assert.equal(isManifestCompatible('monsters-animated', manifest), true);
  assert.equal(isManifestCompatible('monsters-animated', { ...manifest, version: 2 }), false);
  assert.equal(isManifestCompatible('monsters-animated', { ...manifest, version: 1 }), false);

  const registry = createDefaultSceneRegistry();
  const combatDesc = registry.get('combat');
  assert.ok(combatDesc?.extraAtlasIds?.includes('vfx-flipbooks'));
  assert.ok(combatDesc?.extraAtlasIds?.includes('monsters-animated'));

  // Verify SceneManager evicts monsters-animated GPU texture when leaving combat
  const deletedTextures = [];
  const fakeGl = {
    deleteTexture(tex) {
      deletedTextures.push(tex);
    },
  };
  const manager = new SceneManager();
  const cache = manager.getAtlasCache();
  // Inject fake WebGL context into batcher for eviction check
  manager.batcher.gl = fakeGl;

  manager.switchScene('combat', true);
  const texArena = { id: 'boss-arena-tex' };
  const texMonsters = { id: 'monsters-tex' };
  const texVfx = { id: 'vfx-tex' };
  const texAnim = { id: 'monsters-animated-tex' };
  cache.registerGpuTexture('boss-arena', texArena);
  cache.registerGpuTexture('monsters', texMonsters);
  cache.registerGpuTexture('vfx-flipbooks', texVfx);
  cache.registerGpuTexture('monsters-animated', texAnim);

  assert.ok(cache.getDiagnostics().activeGpuScenes.includes('monsters-animated'));

  // Leave combat -> enhancing
  manager.switchScene('enhancing', true);

  assert.ok(
    deletedTextures.includes(texAnim),
    'monsters-animated GPU texture must be evicted via gl.deleteTexture when leaving combat',
  );
  assert.ok(
    !cache.getDiagnostics().activeGpuScenes.includes('monsters-animated'),
    'monsters-animated must no longer be active after leaving combat',
  );
});

test('v0.18.0 Gate 3: resolveAnimatedMonsterFrame 5-state transitions (idle phase offset, windup, attack, hurt, downed)', () => {
  const manifest = loadAnimatedManifest();

  // 1. Idle loops idle_0..3 at 5.5 FPS & 3 identical Evergreen Dragons breathe out of phase (actorIdx * 0.37)
  const idle0 = resolveAnimatedMonsterFrame('evergreen_dragon', manifest, {
    alive: true,
    elapsed: 0.0,
    actorIdx: 0,
  });
  const idle1 = resolveAnimatedMonsterFrame('evergreen_dragon', manifest, {
    alive: true,
    elapsed: 0.0,
    actorIdx: 1,
  });
  const idle2 = resolveAnimatedMonsterFrame('/monsters/evergreen_dragon', manifest, {
    alive: true,
    elapsed: 0.17,
    actorIdx: 2,
  });
  const idle0At017 = resolveAnimatedMonsterFrame('evergreen_dragon', manifest, {
    alive: true,
    elapsed: 0.17,
    actorIdx: 0,
  });
  assert.equal(idle0?.state, 'idle');
  assert.equal(idle0?.frame, 'evergreen_dragon_idle_0');
  assert.equal(idle1?.state, 'idle');
  assert.equal(idle1?.frame, 'evergreen_dragon_idle_2'); // floor(0.37 * 5.5) % 4 === 2
  assert.notEqual(idle0?.frame, idle1?.frame, 'identical monsters should idle out of phase');
  assert.equal(idle0At017?.frame, 'evergreen_dragon_idle_0'); // floor(0.17 * 5.5) = 0
  assert.equal(idle2?.frame, 'evergreen_dragon_idle_1'); // floor((0.17 + 0.74) * 5.5) % 4 = 5 % 4 = 1

  // Full 4-frame idle cycle at 5.5 FPS (1 frame every ~0.1818s)
  const idleSeq = [0.0, 0.2, 0.38, 0.56].map(
    (elapsed) => resolveAnimatedMonsterFrame('shadow_archer', manifest, { alive: true, elapsed, actorIdx: 0 })?.frame,
  );
  assert.deepEqual(idleSeq, [
    'shadow_archer_idle_0',
    'shadow_archer_idle_1',
    'shadow_archer_idle_2',
    'shadow_archer_idle_3',
  ]);

  // 2. Windup (castProgress >= 0.65 && < 1.0): attack_0 (0.65-0.85) -> attack_1 (0.85-1.0) with chargeGlow
  const windupEarly = resolveAnimatedMonsterFrame('siren', manifest, {
    alive: true,
    elapsed: 1.0,
    castProgress: 0.7,
  });
  const windupLate = resolveAnimatedMonsterFrame('siren', manifest, {
    alive: true,
    elapsed: 1.0,
    castProgress: 0.92,
  });
  assert.equal(windupEarly?.state, 'windup');
  assert.equal(windupEarly?.frame, 'siren_attack_0');
  assert.ok((windupEarly?.chargeGlow ?? 0) > 0);
  assert.equal(windupLate?.state, 'windup');
  assert.equal(windupLate?.frame, 'siren_attack_1');
  assert.ok((windupLate?.chargeGlow ?? 0) > (windupEarly?.chargeGlow ?? 0));

  // 3. Attack (attackTimer > 0, duration 0.44s): progresses attack_0 -> attack_1 -> attack_2 -> attack_3
  const atkTimers = [0.43, 0.30, 0.18, 0.04];
  const atkResults = atkTimers.map((attackTimer) =>
    resolveAnimatedMonsterFrame('infernal_warlock', manifest, {
      alive: true,
      elapsed: 2.0,
      attackTimer,
    }),
  );
  assert.deepEqual(
    atkResults.map((r) => r?.state),
    ['attack', 'attack', 'attack', 'attack'],
  );
  assert.deepEqual(
    atkResults.map((r) => r?.frame),
    [
      'infernal_warlock_attack_0',
      'infernal_warlock_attack_1',
      'infernal_warlock_attack_2',
      'infernal_warlock_attack_3',
    ],
  );

  // 4. Hurt (hurtTimer > 0 or recoilTimer > 0): holds idle_0
  const hurtByTimer = resolveAnimatedMonsterFrame('dryad', manifest, {
    alive: true,
    elapsed: 0.5,
    hurtTimer: 0.15,
  });
  const hurtByRecoil = resolveAnimatedMonsterFrame('dryad', manifest, {
    alive: true,
    elapsed: 0.5,
    recoilTimer: 0.03,
  });
  assert.equal(hurtByTimer?.state, 'hurt');
  assert.equal(hurtByTimer?.frame, 'dryad_idle_0');
  assert.equal(hurtByRecoil?.state, 'hurt');
  assert.equal(hurtByRecoil?.frame, 'dryad_idle_0');

  // 5. Downed (!alive): holds idle_0 even if attackTimer/hurtTimer are non-zero
  const downed = resolveAnimatedMonsterFrame('soul_hunter', manifest, {
    alive: false,
    elapsed: 3.0,
    attackTimer: 0.2,
    hurtTimer: 0.1,
  });
  assert.equal(downed?.state, 'downed');
  assert.equal(downed?.frame, 'soul_hunter_idle_0');

  // 6. Unknown slug returns null
  assert.equal(
    resolveAnimatedMonsterFrame('crystal_golem', manifest, { alive: true, elapsed: 0 }),
    null,
  );
});

test('v0.18.0 Gate 4: BossArenaScene 3-tier enemy rendering priority (monsters-animated -> MonsterPixelAtlas -> monsters.webp)', () => {
  const animManifest = loadAnimatedManifest();
  const monsterAtlas = new MonsterPixelAtlas();
  const dummy = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);
  // Pre-bake BOTH evergreen_dragon (in Tier 1) and crystal_golem (Tier 2 only)
  monsterAtlas.putMonsterPixels('evergreen_dragon', dummy);
  monsterAtlas.putMonsterPixels('crystal_golem', dummy);

  const makeMockBatcher = () => {
    let currentAtlasId = 'boss-arena';
    const boundAtlases = [];
    const spriteDraws = [];
    const monsterDraws = [];
    return {
      boundAtlases,
      spriteDraws,
      monsterDraws,
      batcher: {
        getWebGLContext() { return null; },
        getActiveTexture() { return null; },
        bindAtlas(atlas) {
          currentAtlasId = atlas?.sceneId ?? 'unknown';
          boundAtlases.push(currentAtlasId);
        },
        drawSprite(opts) {
          spriteDraws.push({ ...opts, atlasId: currentAtlasId });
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
          fly: { x: 32, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
        },
      },
    },
    texture: null,
  };
  const fakeAnimatedExtras = new Map([
    [
      'monsters-animated',
      {
        atlas: { sceneId: 'monsters-animated', manifest: animManifest },
        texture: null,
      },
    ],
  ]);

  const makeCombatState = (enemyIds) => ({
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
      enemies: enemyIds.map((monsterId, idx) => ({
        id: `enemy_${idx}`,
        name: monsterId,
        isAlly: false,
        hp: 5000,
        maxHp: 5000,
        mp: 0,
        maxMp: 0,
        alive: true,
        combatStyle: 'slash',
        weaponTier: 'novice',
        monsterId,
        castingAbilityName: null,
        castProgress: 0,
        castSeq: 0,
      })),
    },
  });

  const scene = new BossArenaScene();

  // Render a mixed 3-enemy encounter hitting ALL 3 tiers in one frame:
  // - enemy_0: evergreen_dragon -> Tier 1 (monsters-animated)
  // - enemy_1: crystal_golem -> Tier 2 (MonsterPixelAtlas)
  // - enemy_2: fly -> Tier 3 (monsters.webp legacy fallback)
  const mock = makeMockBatcher();
  scene.render(
    mock.batcher,
    fakePrimaryAtlas,
    makeCombatState(['/monsters/evergreen_dragon', '/monsters/crystal_golem', '/monsters/fly']),
    fakeMonstersSecondary,
    fakeAnimatedExtras,
    { monsterAtlas },
  );

  // Tier 1 check: evergreen_dragon rendered from monsters-animated, NOT MonsterPixelAtlas or legacy green_dragon
  const animDraws = mock.spriteDraws.filter((d) => d.atlasId === 'monsters-animated');
  assert.equal(animDraws.length, 1, 'evergreen_dragon must render via Tier 1 monsters-animated');
  assert.match(animDraws[0].frame, /^evergreen_dragon_idle_[0-3]$/);
  assert.equal(
    mock.monsterDraws.some((d) => d.slot.slug.includes('evergreen_dragon')),
    false,
    'evergreen_dragon must NOT fall back to Tier 2 MonsterPixelAtlas when Tier 1 is available',
  );
  assert.equal(
    mock.spriteDraws.some((d) => d.frame === 'green_dragon'),
    false,
    'evergreen_dragon must NOT fall back to Tier 3 legacy green_dragon',
  );

  // Tier 2 check: crystal_golem rendered via MonsterPixelAtlas
  assert.equal(mock.monsterDraws.length, 1, 'crystal_golem must render via Tier 2 MonsterPixelAtlas');
  assert.match(mock.monsterDraws[0].slot.slug, /crystal_golem/);

  // Tier 3 check: fly rendered via legacy monsters.webp
  const legacyMonsterDraws = mock.spriteDraws.filter((d) => d.atlasId === 'monsters');
  assert.equal(legacyMonsterDraws.length, 1, 'fly must fall back to Tier 3 monsters.webp');
  assert.equal(legacyMonsterDraws[0].frame, 'fly');

  // Atlas binding hygiene: returns to boss-arena after Y-sorted loop
  assert.equal(mock.boundAtlases[mock.boundAtlases.length - 1], 'boss-arena');
});
