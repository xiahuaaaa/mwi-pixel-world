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
  ALL_RANGED_ABILITY_FLIPBOOKS,
  AbilityVfxEngine,
  BANNER_VFX_SCALE_MULTIPLIER,
  VFX_FLIPBOOK_META,
  classifyAbilityVfx,
  getFlipbookRenderScale,
  normalizeAbilityHridKey,
} from '../src/scenes/ability-vfx.ts';

const RANGED_CASES = [
  ['/abilities/quick_shot', 'quick_shot', 'Quick Shot', 'vfx_ab_quick_shot', false],
  ['/abilities/aqua_arrow', 'aqua_arrow', 'Aqua Arrow', 'vfx_ab_aqua_arrow', false],
  ['/abilities/flame_arrow', 'flame_arrow', 'Flame Arrow', 'vfx_ab_flame_arrow', false],
  ['/abilities/rain_of_arrows', 'rain_of_arrows', 'Rain of Arrows', 'vfx_ab_rain_of_arrows', true],
  ['/abilities/silencing_shot', 'silencing_shot', 'Silencing Shot', 'vfx_ab_silencing_shot', false],
  ['/abilities/steady_shot', 'steady_shot', 'Steady Shot', 'vfx_ab_steady_shot', false],
  ['/abilities/pestilent_shot', 'pestilent_shot', 'Pestilent Shot', 'vfx_ab_pestilent_shot', false],
  ['/abilities/penetrating_shot', 'penetrating_shot', 'Penetrating Shot', 'vfx_ab_penetrating_shot', false],
];

test('v0.14.2 Batch 2 Gate 1: All 8 ranged vfx_ab_* flipbooks exist in vfx-flipbooks.json v4 (48x48, 8 frames each) & ATLAS_SCHEMA_VERSIONS === 4', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.ok(manifest.version >= 4, 'vfx-flipbooks.json manifest version must be >= 4');
  assert.ok(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'] >= 4, 'ATLAS_SCHEMA_VERSIONS["vfx-flipbooks"] must be >= 4');
  assert.ok(
    webpBytes <= 220 * 1024,
    `vfx-flipbooks.webp (${(webpBytes / 1024).toFixed(1)} KB) exceeds 220 KB lossless budget`,
  );

  // Stale v3 manifest must be rejected by isManifestCompatible so returning users auto-fetch v4
  assert.equal(isManifestCompatible('vfx-flipbooks', { ...manifest, version: 3 }), false);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  assert.equal(ALL_RANGED_ABILITY_FLIPBOOKS.length, 8);
  assert.deepEqual(
    [...ALL_RANGED_ABILITY_FLIPBOOKS],
    RANGED_CASES.map(([, , , flipbook]) => flipbook),
  );

  for (const flipbook of ALL_RANGED_ABILITY_FLIPBOOKS) {
    assert.deepEqual(
      VFX_FLIPBOOK_META[flipbook],
      { frameCount: 8, fps: 14 },
      `${flipbook} must be registered with frameCount: 8, fps: 14`,
    );
    assert.equal(manifest.archetypes?.[flipbook]?.frames, 8, `${flipbook} must have 8 frames in manifest.archetypes`);
    assert.ok(
      ATLAS_REQUIRED_FRAMES['vfx-flipbooks']?.includes(`${flipbook}_0`),
      `${flipbook}_0 must be listed in ATLAS_REQUIRED_FRAMES['vfx-flipbooks']`,
    );
    for (let i = 0; i < 8; i++) {
      const frame = manifest.frames[`${flipbook}_${i}`];
      assert.ok(frame, `Missing frame ${flipbook}_${i} in vfx-flipbooks.json`);
      assert.equal(frame.w, 48, `Expected ${flipbook}_${i} width 48, got ${frame.w}`);
      assert.equal(frame.h, 48, `Expected ${flipbook}_${i} height 48, got ${frame.h}`);
    }
  }
});

test('v0.14.2 Batch 2 Gate 2: All 8 ranged ability HRIDs, bare names, and Title Case names route 1:1 with zero duplicates', () => {
  const seenFlipbooks = new Set();

  for (const [hrid, bare, title, expectedFlipbook, expectedAoE] of RANGED_CASES) {
    assert.equal(normalizeAbilityHridKey(hrid), bare);
    assert.equal(normalizeAbilityHridKey(title), bare);

    const specFromHrid = classifyAbilityVfx(hrid);
    const specFromBare = classifyAbilityVfx(bare);
    const specFromTitle = classifyAbilityVfx(title);

    assert.equal(
      specFromHrid.flipbook,
      expectedFlipbook,
      `Expected "${hrid}" -> "${expectedFlipbook}", got "${specFromHrid.flipbook}"`,
    );
    assert.equal(
      specFromBare.flipbook,
      expectedFlipbook,
      `Expected "${bare}" -> "${expectedFlipbook}", got "${specFromBare.flipbook}"`,
    );
    assert.equal(
      specFromTitle.flipbook,
      expectedFlipbook,
      `Expected "${title}" -> "${expectedFlipbook}", got "${specFromTitle.flipbook}"`,
    );
    assert.equal(specFromHrid.frameCount, 8);
    assert.equal(specFromHrid.fps, 14);
    assert.equal(Boolean(specFromHrid.isAoE), expectedAoE, `${hrid} isAoE mismatch`);
    assert.equal(Boolean(specFromHrid.selfTarget), false, `${hrid} must target enemy, not self`);

    seenFlipbooks.add(specFromHrid.flipbook);
  }

  assert.equal(seenFlipbooks.size, 8, 'All 8 ranged abilities must route to 8 unique flipbooks (zero duplicates)');
});

test('v0.14.2 Batch 2 Gate 3: rain_of_arrows AoE bold scale, directional flipX, and banner-mode 0.65x scale discipline', () => {
  assert.equal(BANNER_VFX_SCALE_MULTIPLIER, 0.65);

  // rain_of_arrows gets bold AoE scale in fullscreen and respects 0.65x (<= 1.25x) in banner mode
  const fullAoE = getFlipbookRenderScale('vfx_ab_rain_of_arrows', 2, false, false);
  const bannerAoE = getFlipbookRenderScale('vfx_ab_rain_of_arrows', 2, false, true);
  assert.ok(fullAoE >= 1.8, `Expected vfx_ab_rain_of_arrows fullscreen scale >= 1.8, got ${fullAoE}`);
  assert.ok(
    Math.abs(bannerAoE / fullAoE - 0.65) < 0.02,
    `Expected vfx_ab_rain_of_arrows banner scale ~0.65x of fullscreen (${fullAoE}), got ${bannerAoE}`,
  );
  assert.ok(bannerAoE <= 1.25, `Expected vfx_ab_rain_of_arrows banner scale <= 1.25, got ${bannerAoE}`);

  // All 8 ranged flipbooks stay <= 1.25x in banner mode even on crit
  for (const fb of ALL_RANGED_ABILITY_FLIPBOOKS) {
    const bannerCrit = getFlipbookRenderScale(fb, 2, true, true);
    assert.ok(bannerCrit <= 1.25, `Expected ${fb} banner crit scale <= 1.25, got ${bannerCrit}`);
  }

  // Verify directional flipX when casting right-to-left (toX < fromX) vs left-to-right (toX > fromX)
  const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json'), 'utf8'));
  const fakeAtlas = { sceneId: 'vfx-flipbooks', source: 'memory', image: null, manifest };

  const engineLR = new AbilityVfxEngine();
  engineLR.spawn({
    abilityName: '/abilities/penetrating_shot',
    fromX: 120,
    fromY: 185,
    toX: 340,
    toY: 185,
    isAlly: true,
    combatStyle: 'ranged',
  });
  engineLR.update(0.2);

  const lrFull = [];
  const lrBanner = [];
  engineLR.renderFlipbooks({ drawSprite: (s) => lrFull.push(s) }, fakeAtlas, 0, 0, false);
  engineLR.renderFlipbooks({ drawSprite: (s) => lrBanner.push(s) }, fakeAtlas, 0, 0, true);
  assert.ok(lrFull.length >= 2 && lrBanner.length >= 2);
  assert.equal(lrFull[0].flipX, false, 'Left-to-right ranged cast must not flipX');
  assert.ok(lrBanner[0].scaleX < lrFull[0].scaleX, 'Banner scale must be smaller than fullscreen scale');
  assert.ok(lrBanner[0].scaleX <= 1.25, 'Banner scale must be <= 1.25');

  const engineRL = new AbilityVfxEngine();
  engineRL.spawn({
    abilityName: '/abilities/penetrating_shot',
    fromX: 340,
    fromY: 185,
    toX: 120,
    toY: 185,
    isAlly: false,
    combatStyle: 'ranged',
  });
  engineRL.update(0.2);

  const rlCalls = [];
  engineRL.renderFlipbooks({ drawSprite: (s) => rlCalls.push(s) }, fakeAtlas, 0, 0, false);
  assert.ok(rlCalls.length >= 2);
  assert.equal(rlCalls[0].flipX, true, 'Right-to-left ranged cast must set flipX: true');
});
