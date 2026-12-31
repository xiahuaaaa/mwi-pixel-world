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
  ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS,
  ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS,
  ALL_MELEE_ABILITY_FLIPBOOKS,
  ALL_RANGED_ABILITY_FLIPBOOKS,
  ALL_VFX_FLIPBOOKS,
  AbilityVfxEngine,
  BANNER_VFX_SCALE_MULTIPLIER,
  VFX_FLIPBOOK_META,
  classifyAbilityVfx,
  getFlipbookRenderScale,
  normalizeAbilityHridKey,
} from '../src/scenes/ability-vfx.ts';

// [hrid, bare, title, expectedFlipbook, expectedAoE, expectedSelfTarget, expectedTier]
const BATCH4_CASES = [
  // A. Self Buffs (11)
  ['/abilities/taunt', 'taunt', 'Taunt', 'vfx_ab_taunt', false, true, 2],
  ['/abilities/provoke', 'provoke', 'Provoke', 'vfx_ab_provoke', true, true, 2],
  ['/abilities/toughness', 'toughness', 'Toughness', 'vfx_ab_toughness', false, true, 2],
  ['/abilities/elusiveness', 'elusiveness', 'Elusiveness', 'vfx_ab_elusiveness', false, true, 2],
  ['/abilities/precision', 'precision', 'Precision', 'vfx_ab_precision', false, true, 2],
  ['/abilities/berserk', 'berserk', 'Berserk', 'vfx_ab_berserk', false, true, 2],
  ['/abilities/frenzy', 'frenzy', 'Frenzy', 'vfx_ab_frenzy', false, true, 2],
  ['/abilities/elemental_affinity', 'elemental_affinity', 'Elemental Affinity', 'vfx_ab_elemental_affinity', false, true, 2],
  ['/abilities/spike_shell', 'spike_shell', 'Spike Shell', 'vfx_ab_spike_shell', false, true, 2],
  ['/abilities/retribution', 'retribution', 'Retribution', 'vfx_ab_retribution', false, true, 2],
  ['/abilities/vampirism', 'vampirism', 'Vampirism', 'vfx_ab_vampirism', false, true, 2],
  // B. Special & Group Auras (9)
  ['/abilities/revive', 'revive', 'Revive', 'vfx_ab_revive', false, true, 2],
  ['/abilities/insanity', 'insanity', 'Insanity', 'vfx_ab_insanity', false, true, 2],
  ['/abilities/invincible', 'invincible', 'Invincible', 'vfx_ab_invincible', false, true, 2],
  ['/abilities/fierce_aura', 'fierce_aura', 'Fierce Aura', 'vfx_ab_fierce_aura', true, true, 2],
  ['/abilities/aqua_aura', 'aqua_aura', 'Aqua Aura', 'vfx_ab_aqua_aura', true, true, 2],
  ['/abilities/sylvan_aura', 'sylvan_aura', 'Sylvan Aura', 'vfx_ab_sylvan_aura', true, true, 2],
  ['/abilities/flame_aura', 'flame_aura', 'Flame Aura', 'vfx_ab_flame_aura', true, true, 2],
  ['/abilities/speed_aura', 'speed_aura', 'Speed Aura', 'vfx_ab_speed_aura', true, true, 2],
  ['/abilities/critical_aura', 'critical_aura', 'Critical Aura', 'vfx_ab_critical_aura', true, true, 2],
  // C. Special Ultimates (2)
  ['/abilities/dragonbreath', 'dragonbreath', 'Dragonbreath', 'vfx_ab_dragonbreath', false, false, 3],
  ['/abilities/meteor_shower', 'meteor_shower', 'Meteor Shower', 'vfx_ab_meteor_shower', true, false, 3],
];

// Complete 59/59 MWI Ability Catalog (13 melee + 8 ranged + 16 magic/heal + 22 buff/aura/special)
const ALL_59_MWI_ABILITY_HRIDS = [
  // Batch 1: Melee (13)
  '/abilities/poke',
  '/abilities/impale',
  '/abilities/puncture',
  '/abilities/penetrating_strike',
  '/abilities/scratch',
  '/abilities/cleave',
  '/abilities/maim',
  '/abilities/crippling_slash',
  '/abilities/smack',
  '/abilities/sweep',
  '/abilities/stunning_blow',
  '/abilities/fracturing_impact',
  '/abilities/shield_bash',
  // Batch 2: Ranged (8)
  '/abilities/quick_shot',
  '/abilities/aqua_arrow',
  '/abilities/flame_arrow',
  '/abilities/rain_of_arrows',
  '/abilities/silencing_shot',
  '/abilities/steady_shot',
  '/abilities/pestilent_shot',
  '/abilities/penetrating_shot',
  // Batch 3: Magic & Healing (16)
  '/abilities/water_strike',
  '/abilities/ice_spear',
  '/abilities/frost_surge',
  '/abilities/mana_spring',
  '/abilities/entangle',
  '/abilities/toxic_pollen',
  '/abilities/natures_veil',
  '/abilities/life_drain',
  '/abilities/fireball',
  '/abilities/flame_blast',
  '/abilities/firestorm',
  '/abilities/smoke_burst',
  '/abilities/minor_heal',
  '/abilities/heal',
  '/abilities/quick_aid',
  '/abilities/rejuvenate',
  // Batch 4: Buffs, Group Auras & Special Ultimates (22)
  ...BATCH4_CASES.map(([hrid]) => hrid),
];

const AOE_BATCH4_FLIPBOOKS = [
  'vfx_ab_provoke',
  'vfx_ab_fierce_aura',
  'vfx_ab_aqua_aura',
  'vfx_ab_sylvan_aura',
  'vfx_ab_flame_aura',
  'vfx_ab_speed_aura',
  'vfx_ab_critical_aura',
  'vfx_ab_meteor_shower',
];

test('v0.15.0 Batch 4 Gate 1: All 59/59 MWI abilities have unique 48x48 8-frame vfx_ab_* flipbooks in vfx-flipbooks.json v6 & ATLAS_SCHEMA_VERSIONS === 6', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.equal(manifest.version, 6, 'vfx-flipbooks.json manifest version must be 6');
  assert.equal(manifest.archetypeCount, 78, 'vfx-flipbooks.json archetypeCount must be 78');
  assert.equal(ALL_VFX_FLIPBOOKS.length, 78, 'ALL_VFX_FLIPBOOKS must contain 78 archetypes');
  assert.equal(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'], 6, 'ATLAS_SCHEMA_VERSIONS["vfx-flipbooks"] must be 6');
  assert.ok(
    webpBytes <= 220 * 1024,
    `vfx-flipbooks.webp (${(webpBytes / 1024).toFixed(1)} KB) exceeds 220 KB lossless budget`,
  );

  // Stale v5 manifest must be rejected by isManifestCompatible so returning users auto-fetch v6
  assert.equal(isManifestCompatible('vfx-flipbooks', { ...manifest, version: 5 }), false);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  assert.equal(ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS.length, 22);
  assert.deepEqual(
    [...ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS],
    BATCH4_CASES.map(([, , , flipbook]) => flipbook),
  );

  // Verify total unique ability flipbook count = 13 + 8 + 16 + 22 = 59
  const all59Flipbooks = [
    ...ALL_MELEE_ABILITY_FLIPBOOKS,
    ...ALL_RANGED_ABILITY_FLIPBOOKS,
    ...ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS,
    ...ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS,
  ];
  assert.equal(all59Flipbooks.length, 59);
  assert.equal(new Set(all59Flipbooks).size, 59, 'All 59 ability flipbooks must be unique');

  for (const flipbook of all59Flipbooks) {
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

test('v0.15.0 Batch 4 Gate 2: Full 59/59 MWI catalog routes 1:1 with zero duplicates and exact Batch 4 isAoE / selfTarget / tier flags', () => {
  assert.equal(ALL_59_MWI_ABILITY_HRIDS.length, 59);
  const all59Seen = new Set();

  for (const hrid of ALL_59_MWI_ABILITY_HRIDS) {
    const spec = classifyAbilityVfx(hrid);
    assert.ok(
      spec.flipbook.startsWith('vfx_ab_'),
      `Expected ${hrid} to route to a dedicated vfx_ab_* flipbook, got ${spec.flipbook}`,
    );
    all59Seen.add(spec.flipbook);
  }
  assert.equal(all59Seen.size, 59, 'All 59 MWI abilities must route to 59 unique vfx_ab_* flipbooks (zero duplicates)');

  for (const [hrid, bare, title, expectedFlipbook, expectedAoE, expectedSelf, expectedTier] of BATCH4_CASES) {
    assert.equal(normalizeAbilityHridKey(hrid), bare);
    assert.equal(normalizeAbilityHridKey(title), bare);

    const specFromHrid = classifyAbilityVfx(hrid);
    const specFromBare = classifyAbilityVfx(bare);
    const specFromTitle = classifyAbilityVfx(title);

    assert.equal(specFromHrid.flipbook, expectedFlipbook);
    assert.equal(specFromBare.flipbook, expectedFlipbook);
    assert.equal(specFromTitle.flipbook, expectedFlipbook);
    assert.equal(specFromHrid.frameCount, 8);
    assert.equal(specFromHrid.fps, 14);
    assert.equal(Boolean(specFromHrid.isAoE), expectedAoE, `${hrid} isAoE mismatch`);
    assert.equal(Boolean(specFromHrid.selfTarget), expectedSelf, `${hrid} selfTarget mismatch`);
    assert.equal(specFromHrid.tier, expectedTier, `${hrid} tier mismatch`);
  }
});

test('v0.15.0 Batch 4 Gate 3: AoE bold scale, dragonbreath directional flipX, selfTarget anchoring, and banner-mode 0.65x (<= 1.25x) scale discipline', () => {
  assert.equal(BANNER_VFX_SCALE_MULTIPLIER, 0.65);

  // All 8 AoE Batch 4 flipbooks receive bold AoE scale in fullscreen and obey 0.65x (<= 1.25x) in banner mode
  for (const fb of AOE_BATCH4_FLIPBOOKS) {
    const tier = fb === 'vfx_ab_meteor_shower' ? 3 : 2;
    const fullAoE = getFlipbookRenderScale(fb, tier, false, false);
    const bannerAoE = getFlipbookRenderScale(fb, tier, false, true);
    assert.ok(fullAoE >= 1.8, `Expected ${fb} fullscreen AoE scale >= 1.8, got ${fullAoE}`);
    assert.ok(
      Math.abs(bannerAoE / fullAoE - 0.65) < 0.02,
      `Expected ${fb} banner scale ~0.65x of fullscreen (${fullAoE}), got ${bannerAoE}`,
    );
    assert.ok(bannerAoE <= 1.25, `Expected ${fb} banner scale <= 1.25, got ${bannerAoE}`);
  }

  // All 22 Batch 4 flipbooks stay <= 1.25x in banner mode even on crit
  for (const fb of ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS) {
    const tier = fb === 'vfx_ab_dragonbreath' || fb === 'vfx_ab_meteor_shower' ? 3 : 2;
    const bannerCrit = getFlipbookRenderScale(fb, tier, true, true);
    assert.ok(bannerCrit <= 1.25, `Expected ${fb} banner crit scale <= 1.25, got ${bannerCrit}`);
  }

  // Verify selfTarget anchors on caster (fromX, fromY) for buffs/auras
  const buffEngine = new AbilityVfxEngine();
  const buffInst = buffEngine.spawn({
    abilityName: '/abilities/fierce_aura',
    fromX: 120,
    fromY: 185,
    toX: 340,
    toY: 185,
    isAlly: true,
  });
  assert.equal(buffInst.toX, 120, 'selfTarget buff must anchor toX on caster fromX');
  assert.equal(buffInst.toY, 185, 'selfTarget buff must anchor toY on caster fromY');

  // Verify directional flipX on dragonbreath
  const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json'), 'utf8'));
  const fakeAtlas = { sceneId: 'vfx-flipbooks', source: 'memory', image: null, manifest };

  const engineLR = new AbilityVfxEngine();
  engineLR.spawn({
    abilityName: '/abilities/dragonbreath',
    fromX: 120,
    fromY: 185,
    toX: 340,
    toY: 185,
    isAlly: true,
    combatStyle: 'magic_fire',
  });
  engineLR.update(0.2);

  const lrFull = [];
  const lrBanner = [];
  engineLR.renderFlipbooks({ drawSprite: (s) => lrFull.push(s) }, fakeAtlas, 0, 0, false);
  engineLR.renderFlipbooks({ drawSprite: (s) => lrBanner.push(s) }, fakeAtlas, 0, 0, true);
  assert.ok(lrFull.length >= 2 && lrBanner.length >= 2, 'dragonbreath should render dual-pass flipbook');
  assert.equal(lrFull[0].flipX, false, 'dragonbreath left-to-right cast must not flipX');
  assert.ok(lrBanner[0].scaleX < lrFull[0].scaleX, 'dragonbreath banner scale must be smaller than fullscreen');
  assert.ok(lrBanner[0].scaleX <= 1.25, 'dragonbreath banner scale must be <= 1.25');

  const engineRL = new AbilityVfxEngine();
  engineRL.spawn({
    abilityName: '/abilities/dragonbreath',
    fromX: 340,
    fromY: 185,
    toX: 120,
    toY: 185,
    isAlly: false,
    combatStyle: 'magic_fire',
  });
  engineRL.update(0.2);

  const rlCalls = [];
  engineRL.renderFlipbooks({ drawSprite: (s) => rlCalls.push(s) }, fakeAtlas, 0, 0, false);
  assert.ok(rlCalls.length >= 2);
  assert.equal(rlCalls[0].flipX, true, 'dragonbreath right-to-left cast must set flipX: true');
});
