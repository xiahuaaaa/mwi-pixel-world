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
  ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS,
  ALL_VFX_FLIPBOOKS,
  AbilityVfxEngine,
  BANNER_VFX_SCALE_MULTIPLIER,
  VFX_FLIPBOOK_META,
  classifyAbilityVfx,
  getFlipbookRenderScale,
  normalizeAbilityHridKey,
} from '../src/scenes/ability-vfx.ts';

// [hrid, bare, title, expectedFlipbook, expectedAoE, expectedSelfTarget]
const MAGIC_HEAL_CASES = [
  // Water Magic (4)
  ['/abilities/water_strike', 'water_strike', 'Water Strike', 'vfx_ab_water_strike', false, false],
  ['/abilities/ice_spear', 'ice_spear', 'Ice Spear', 'vfx_ab_ice_spear', false, false],
  ['/abilities/frost_surge', 'frost_surge', 'Frost Surge', 'vfx_ab_frost_surge', true, false],
  ['/abilities/mana_spring', 'mana_spring', 'Mana Spring', 'vfx_ab_mana_spring', true, false],
  // Nature Magic (4)
  ['/abilities/entangle', 'entangle', 'Entangle', 'vfx_ab_entangle', false, false],
  ['/abilities/toxic_pollen', 'toxic_pollen', 'Toxic Pollen', 'vfx_ab_toxic_pollen', true, false],
  ['/abilities/natures_veil', 'natures_veil', "Nature's Veil", 'vfx_ab_natures_veil', true, false],
  ['/abilities/life_drain', 'life_drain', 'Life Drain', 'vfx_ab_life_drain', false, false],
  // Fire Magic (4)
  ['/abilities/fireball', 'fireball', 'Fireball', 'vfx_ab_fireball', false, false],
  ['/abilities/flame_blast', 'flame_blast', 'Flame Blast', 'vfx_ab_flame_blast', true, false],
  ['/abilities/firestorm', 'firestorm', 'Firestorm', 'vfx_ab_firestorm', true, false],
  ['/abilities/smoke_burst', 'smoke_burst', 'Smoke Burst', 'vfx_ab_smoke_burst', false, false],
  // Healing Magic (4)
  ['/abilities/minor_heal', 'minor_heal', 'Minor Heal', 'vfx_ab_minor_heal', false, true],
  ['/abilities/heal', 'heal', 'Heal', 'vfx_ab_heal', false, true],
  ['/abilities/quick_aid', 'quick_aid', 'Quick Aid', 'vfx_ab_quick_aid', false, true],
  ['/abilities/rejuvenate', 'rejuvenate', 'Rejuvenate', 'vfx_ab_rejuvenate', true, true],
];

const AOE_MAGIC_HEAL_FLIPBOOKS = [
  'vfx_ab_frost_surge',
  'vfx_ab_mana_spring',
  'vfx_ab_toxic_pollen',
  'vfx_ab_natures_veil',
  'vfx_ab_flame_blast',
  'vfx_ab_firestorm',
  'vfx_ab_rejuvenate',
];

const DIRECTIONAL_MAGIC_ABILITIES = [
  ['/abilities/water_strike', 'magic_water'],
  ['/abilities/ice_spear', 'magic_water'],
  ['/abilities/fireball', 'magic_fire'],
  ['/abilities/life_drain', 'magic_nature'],
];

test('v0.14.3 Batch 3 Gate 1: All 16 magic & healing vfx_ab_* flipbooks exist in vfx-flipbooks.json v5 (48x48, 8 frames each) & ATLAS_SCHEMA_VERSIONS === 5', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.ok(manifest.version >= 5, 'vfx-flipbooks.json manifest version must be >= 5');
  assert.ok(manifest.archetypeCount >= 56, 'vfx-flipbooks.json archetypeCount must be >= 56');
  assert.ok(ALL_VFX_FLIPBOOKS.length >= 56, 'ALL_VFX_FLIPBOOKS must contain >= 56 archetypes');
  assert.ok(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'] >= 5, 'ATLAS_SCHEMA_VERSIONS["vfx-flipbooks"] must be >= 5');
  assert.ok(
    webpBytes <= 220 * 1024,
    `vfx-flipbooks.webp (${(webpBytes / 1024).toFixed(1)} KB) exceeds 220 KB lossless budget`,
  );

  // Stale v4 manifest must be rejected by isManifestCompatible so returning users auto-fetch v5
  assert.equal(isManifestCompatible('vfx-flipbooks', { ...manifest, version: 4 }), false);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  assert.equal(ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS.length, 16);
  assert.deepEqual(
    [...ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS],
    MAGIC_HEAL_CASES.map(([, , , flipbook]) => flipbook),
  );

  for (const flipbook of ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS) {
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

test('v0.14.3 Batch 3 Gate 2: All 16 magic & healing HRIDs, bare names, and Title Case names route 1:1 with exact AoE & selfTarget flags', () => {
  const seenFlipbooks = new Set();

  for (const [hrid, bare, title, expectedFlipbook, expectedAoE, expectedSelf] of MAGIC_HEAL_CASES) {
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
    assert.equal(Boolean(specFromHrid.selfTarget), expectedSelf, `${hrid} selfTarget mismatch`);

    seenFlipbooks.add(specFromHrid.flipbook);
  }

  assert.equal(
    seenFlipbooks.size,
    16,
    'All 16 magic & healing abilities must route to 16 unique flipbooks (zero duplicates)',
  );
});

test('v0.14.3 Batch 3 Gate 3: AoE bold scale, directional flipX, and banner-mode 0.65x (<= 1.25x) scale discipline', () => {
  assert.equal(BANNER_VFX_SCALE_MULTIPLIER, 0.65);

  // All 7 AoE magic/heal flipbooks receive bold AoE scale in fullscreen and obey 0.65x (<= 1.25x) in banner mode
  for (const fb of AOE_MAGIC_HEAL_FLIPBOOKS) {
    const fullAoE = getFlipbookRenderScale(fb, 2, false, false);
    const bannerAoE = getFlipbookRenderScale(fb, 2, false, true);
    assert.ok(fullAoE >= 1.8, `Expected ${fb} fullscreen AoE scale >= 1.8, got ${fullAoE}`);
    assert.ok(
      Math.abs(bannerAoE / fullAoE - 0.65) < 0.02,
      `Expected ${fb} banner scale ~0.65x of fullscreen (${fullAoE}), got ${bannerAoE}`,
    );
    assert.ok(bannerAoE <= 1.25, `Expected ${fb} banner scale <= 1.25, got ${bannerAoE}`);
  }

  // All 16 magic & healing flipbooks stay <= 1.25x in banner mode even on crit
  for (const fb of ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS) {
    const bannerCrit = getFlipbookRenderScale(fb, 2, true, true);
    assert.ok(bannerCrit <= 1.25, `Expected ${fb} banner crit scale <= 1.25, got ${bannerCrit}`);
  }

  // Verify directional flipX on water_strike, ice_spear, fireball, life_drain
  const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json'), 'utf8'));
  const fakeAtlas = { sceneId: 'vfx-flipbooks', source: 'memory', image: null, manifest };

  for (const [hrid, combatStyle] of DIRECTIONAL_MAGIC_ABILITIES) {
    const engineLR = new AbilityVfxEngine();
    engineLR.spawn({
      abilityName: hrid,
      fromX: 120,
      fromY: 185,
      toX: 340,
      toY: 185,
      isAlly: true,
      combatStyle,
    });
    engineLR.update(0.2);

    const lrFull = [];
    const lrBanner = [];
    engineLR.renderFlipbooks({ drawSprite: (s) => lrFull.push(s) }, fakeAtlas, 0, 0, false);
    engineLR.renderFlipbooks({ drawSprite: (s) => lrBanner.push(s) }, fakeAtlas, 0, 0, true);
    assert.ok(lrFull.length >= 2 && lrBanner.length >= 2, `${hrid} should render dual-pass flipbook`);
    assert.equal(lrFull[0].flipX, false, `${hrid} left-to-right cast must not flipX`);
    assert.ok(lrBanner[0].scaleX < lrFull[0].scaleX, `${hrid} banner scale must be smaller than fullscreen`);
    assert.ok(lrBanner[0].scaleX <= 1.25, `${hrid} banner scale must be <= 1.25`);

    const engineRL = new AbilityVfxEngine();
    engineRL.spawn({
      abilityName: hrid,
      fromX: 340,
      fromY: 185,
      toX: 120,
      toY: 185,
      isAlly: false,
      combatStyle,
    });
    engineRL.update(0.2);

    const rlCalls = [];
    engineRL.renderFlipbooks({ drawSprite: (s) => rlCalls.push(s) }, fakeAtlas, 0, 0, false);
    assert.ok(rlCalls.length >= 2);
    assert.equal(rlCalls[0].flipX, true, `${hrid} right-to-left cast must set flipX: true`);
  }
});
