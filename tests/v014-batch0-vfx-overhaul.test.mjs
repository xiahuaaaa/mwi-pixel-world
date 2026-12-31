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
  INITIAL_MIRROR_STATE,
  classifyCombatStyle,
  classifyCombatStyleFromStats,
} from '../src/core/state-mirror.ts';
import {
  ALL_AUTO_ATTACK_FLIPBOOKS,
  AbilityVfxEngine,
  BANNER_VFX_SCALE_MULTIPLIER,
  VFX_FLIPBOOK_META,
  getAutoAttackFlipbookForStyle,
  getFlipbookRenderScale,
} from '../src/scenes/ability-vfx.ts';
import {
  BossArenaScene,
  CRIT_BADGE_COLOR,
  CRIT_DIGITS_COLOR,
} from '../src/scenes/boss-arena.ts';

test('v0.14.0 Batch 0 Gate 1: vfx-flipbooks.json v2 contains all 7 vfx_auto_* flipbooks (36x36, 6 frames each) & cache version bumped', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.version, 2, 'vfx-flipbooks manifest version must be bumped to 2');
  assert.equal(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'], 2, 'IndexedDB cache schema version must be bumped to 2');
  assert.ok(webpBytes <= 150 * 1024, `vfx-flipbooks.webp (${(webpBytes / 1024).toFixed(1)} KB) exceeds 150 KB budget`);

  // Stale v1 manifest must be rejected by isManifestCompatible so returning users auto-fetch v2
  assert.equal(isManifestCompatible('vfx-flipbooks', { ...manifest, version: 1 }), false);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  const expectedAutoFlipbooks = [
    'vfx_auto_stab',
    'vfx_auto_slash',
    'vfx_auto_smash',
    'vfx_auto_ranged',
    'vfx_auto_magic_fire',
    'vfx_auto_magic_water',
    'vfx_auto_magic_nature',
  ];
  assert.deepEqual([...ALL_AUTO_ATTACK_FLIPBOOKS], expectedAutoFlipbooks);

  for (const name of expectedAutoFlipbooks) {
    assert.equal(VFX_FLIPBOOK_META[name]?.frameCount, 6, `${name} must have 6 frames in VFX_FLIPBOOK_META`);
    assert.equal(manifest.archetypes?.[name]?.frames, 6, `${name} must have 6 frames in manifest.archetypes`);
    assert.ok(
      ATLAS_REQUIRED_FRAMES['vfx-flipbooks']?.includes(`${name}_0`),
      `${name}_0 must be listed in ATLAS_REQUIRED_FRAMES['vfx-flipbooks']`,
    );
    for (let i = 0; i < 6; i++) {
      const frame = manifest.frames[`${name}_${i}`];
      assert.ok(frame, `Missing frame ${name}_${i} in vfx-flipbooks.json`);
      assert.equal(frame.w, 36, `Expected ${name}_${i} width 36, got ${frame.w}`);
      assert.equal(frame.h, 36, `Expected ${name}_${i} height 36, got ${frame.h}`);
    }
  }
});

test('v0.14.0 Batch 0 Gate 2: Per-class auto-attack VFX routing covers all 7 combat styles cleanly', () => {
  const styleCases = [
    ['stab', 'vfx_auto_stab', '/items/celestial_spear'],
    ['slash', 'vfx_auto_slash', '/items/radiant_claymore'],
    ['smash', 'vfx_auto_smash', '/items/holy_bulwark'],
    ['ranged', 'vfx_auto_ranged', '/items/starlight_crossbow'],
    ['magic_fire', 'vfx_auto_magic_fire', '/items/fire_staff'],
    ['magic_water', 'vfx_auto_magic_water', '/items/water_staff'],
    ['magic_nature', 'vfx_auto_magic_nature', '/items/nature_staff'],
  ];

  // Verify direct style -> flipbook mapping and weapon classifier
  for (const [style, expectedFlipbook, weaponHrid] of styleCases) {
    assert.equal(classifyCombatStyle(weaponHrid), style);
    assert.equal(getAutoAttackFlipbookForStyle(style), expectedFlipbook);
  }

  // Verify elemental combatStats classification
  assert.equal(
    classifyCombatStyleFromStats({ combatStyleHrids: ['/combat_styles/magic'], damageType: '/damage_types/fire' }),
    'magic_fire',
  );
  assert.equal(
    classifyCombatStyleFromStats({ combatStyleHrids: ['/combat_styles/magic'], damageType: '/damage_types/water' }),
    'magic_water',
  );
  assert.equal(
    classifyCombatStyleFromStats({ combatStyleHrids: ['/combat_styles/magic'], damageType: '/damage_types/nature' }),
    'magic_nature',
  );

  // Verify end-to-end routing through BossArenaScene for all 7 styles
  for (const [idx, [style, expectedFlipbook]] of styleCases.entries()) {
    const scene = new BossArenaScene();
    scene.onStateUpdate({
      ...INITIAL_MIRROR_STATE,
      zone: 'combat',
      combat: {
        ...INITIAL_MIRROR_STATE.combat,
        allies: [
          {
            id: 'ally_0',
            name: 'Hero',
            isAlly: true,
            hp: 2000,
            maxHp: 2000,
            mp: 500,
            maxMp: 500,
            alive: true,
            combatStyle: style,
            weaponTier: 'radiant',
            monsterId: null,
            castingAbilityName: null,
            castProgress: 0,
            castSeq: 1,
          },
        ],
        enemies: [
          {
            id: 'enemy_0',
            name: 'Golem',
            isAlly: false,
            hp: 4000,
            maxHp: 4000,
            mp: 0,
            maxMp: 0,
            alive: true,
            combatStyle: 'smash',
            weaponTier: 'novice',
            monsterId: 'magnetic_golem',
            castingAbilityName: null,
            castProgress: 0,
            castSeq: 0,
          },
        ],
        actionEvents: [
          {
            id: idx + 1,
            actorId: 'ally_0',
            targetId: 'enemy_0',
            isAlly: true,
            abilityName: 'auto_attack',
            combatStyle: style,
            kind: 'damage',
            amount: 240,
            isCrit: false,
            timestamp: Date.now(),
          },
        ],
      },
    });

    const active = scene.getAbilityVfxEngine().getActive();
    assert.ok(
      active.some((fx) => fx.spec.flipbook === expectedFlipbook),
      `Expected BossArenaScene auto-attack for "${style}" to spawn "${expectedFlipbook}", got [${active.map((fx) => fx.spec.flipbook).join(', ')}]`,
    );
    assert.equal(
      active.some((fx) => fx.spec.flipbook === 'vfx_hit_spark'),
      false,
      `Auto-attack for "${style}" should use ${expectedFlipbook} instead of generic vfx_hit_spark`,
    );
  }
});

test('v0.14.0 Batch 0 Gate 3: Critical hits render yellow CRIT floating text without spawning vfx_crescent_slash or vfx_lightning_rift', () => {
  const scene = new BossArenaScene();
  scene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      allies: [
        {
          id: 'ally_0',
          name: 'Archer',
          isAlly: true,
          hp: 2000,
          maxHp: 2000,
          mp: 400,
          maxMp: 400,
          alive: true,
          combatStyle: 'ranged',
          weaponTier: 'celestial',
          monsterId: null,
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
      enemies: [
        {
          id: 'enemy_0',
          name: 'Golem',
          isAlly: false,
          hp: 3500,
          maxHp: 4000,
          mp: 0,
          maxMp: 0,
          alive: true,
          combatStyle: 'smash',
          weaponTier: 'novice',
          monsterId: 'magnetic_golem',
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
      actionEvents: [
        {
          id: 1,
          actorId: 'ally_0',
          targetId: 'enemy_0',
          isAlly: true,
          abilityName: 'auto_attack',
          combatStyle: 'ranged',
          kind: 'crit',
          amount: 1420,
          isCrit: true,
          timestamp: Date.now(),
        },
      ],
    },
  });

  // 1. Zero oversized secondary crit bursts (no vfx_crescent_slash / vfx_lightning_rift)
  const activeVfx = scene.getAbilityVfxEngine().getActive();
  assert.equal(
    activeVfx.some(
      (fx) => fx.spec.flipbook === 'vfx_crescent_slash' || fx.spec.flipbook === 'vfx_lightning_rift',
    ),
    false,
    'Crit hit must NOT spawn oversized vfx_crescent_slash or vfx_lightning_rift',
  );
  assert.ok(
    activeVfx.some((fx) => fx.spec.flipbook === 'vfx_auto_ranged'),
    'Crit ranged auto-attack must still play its compact vfx_auto_ranged flipbook',
  );

  // 2. Clean floating damage text with warm-white digits + bright yellow CRIT badge + larger pop scale
  const floats = scene.getFloatingNumbers();
  assert.equal(floats.length, 1);
  assert.equal(floats[0].isCrit, true);
  assert.match(floats[0].text, /CRIT/);
  assert.match(floats[0].text, /1420/);
  assert.ok(floats[0].scale > 1.0, `Crit floating text should be larger than normal hits, got scale=${floats[0].scale}`);
  assert.deepEqual(floats[0].badgeColor, CRIT_BADGE_COLOR);
  assert.deepEqual([floats[0].r, floats[0].g, floats[0].b], [...CRIT_DIGITS_COLOR]);

  // 3. Legacy CombatEvent crit path also never spawns vfx_crescent_slash / vfx_lightning_rift
  const legacyScene = new BossArenaScene();
  legacyScene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      swingSeq: 1,
      events: [
        {
          id: 99,
          source: 'player',
          amount: 1280,
          isCrit: true,
          isAoE: false,
          timestamp: Date.now(),
        },
      ],
    },
  });
  const legacyActive = legacyScene.getAbilityVfxEngine().getActive();
  assert.equal(
    legacyActive.some(
      (fx) => fx.spec.flipbook === 'vfx_crescent_slash' || fx.spec.flipbook === 'vfx_lightning_rift',
    ),
    false,
    'Legacy crit CombatEvent must NOT spawn vfx_crescent_slash or vfx_lightning_rift',
  );
});

test('v0.14.0 Batch 0 Gate 4: Banner mode scales combat flipbooks by ~0.65x and clamps to prevent header clipping', () => {
  assert.equal(BANNER_VFX_SCALE_MULTIPLIER, 0.65);

  const autoFull = getFlipbookRenderScale('vfx_auto_slash', 1, false, false);
  const autoBanner = getFlipbookRenderScale('vfx_auto_slash', 1, false, true);
  assert.ok(
    Math.abs(autoBanner / autoFull - 0.65) < 0.02,
    `Expected banner auto-attack scale ~0.65x of fullscreen (${autoFull}), got ${autoBanner}`,
  );

  const tier2Full = getFlipbookRenderScale('vfx_vine_eruption', 2, false, false);
  const tier2Banner = getFlipbookRenderScale('vfx_vine_eruption', 2, false, true);
  assert.ok(
    Math.abs(tier2Banner / tier2Full - 0.65) < 0.02,
    `Expected banner Tier 2 scale ~0.65x of fullscreen (${tier2Full}), got ${tier2Banner}`,
  );

  const tier3Banner = getFlipbookRenderScale('vfx_void_vortex', 3, true, true);
  assert.ok(
    tier3Banner <= 1.25,
    `Expected banner Tier 3 scale clamped <= 1.25x to fit header focal band, got ${tier3Banner}`,
  );

  // Verify renderFlipbooks passes bannerMode scale through to batcher.drawSprite
  const engine = new AbilityVfxEngine();
  engine.spawnAutoAttack({
    combatStyle: 'stab',
    fromX: 150,
    fromY: 180,
    toX: 320,
    toY: 180,
    isAlly: true,
  });
  engine.update(0.05);

  const fullCalls = [];
  const bannerCalls = [];
  const fakeAtlas = {
    sceneId: 'vfx-flipbooks',
    source: 'memory',
    image: null,
    manifest: {
      id: 'vfx-flipbooks',
      version: 2,
      image: 'vfx-flipbooks.webp',
      width: 1024,
      height: 832,
      logicalWidth: 480,
      logicalHeight: 270,
      frames: {
        vfx_auto_stab_0: { x: 0, y: 0, w: 36, h: 36, anchorX: 0.5, anchorY: 0.5 },
        vfx_auto_stab_1: { x: 38, y: 0, w: 36, h: 36, anchorX: 0.5, anchorY: 0.5 },
      },
    },
  };

  engine.renderFlipbooks({ drawSprite: (s) => fullCalls.push(s) }, fakeAtlas, 0, 0, false);
  engine.renderFlipbooks({ drawSprite: (s) => bannerCalls.push(s) }, fakeAtlas, 0, 0, true);
  assert.ok(fullCalls.length >= 2 && bannerCalls.length >= 2);
  assert.ok(
    bannerCalls[0].scaleX < fullCalls[0].scaleX,
    `Expected banner render scale (${bannerCalls[0].scaleX}) < fullscreen scale (${fullCalls[0].scaleX})`,
  );
  assert.equal(bannerCalls[0].scaleX, autoBanner);
});
