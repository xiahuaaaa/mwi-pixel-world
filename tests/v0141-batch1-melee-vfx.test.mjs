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
  ALL_MELEE_ABILITY_FLIPBOOKS,
  AbilityVfxEngine,
  BANNER_VFX_SCALE_MULTIPLIER,
  VFX_FLIPBOOK_META,
  classifyAbilityVfx,
  getFlipbookRenderScale,
  normalizeAbilityHridKey,
} from '../src/scenes/ability-vfx.ts';

const MELEE_CASES = [
  // Stab (4)
  ['/abilities/poke', 'poke', 'Poke', 'vfx_ab_poke', false],
  ['/abilities/impale', 'impale', 'Impale', 'vfx_ab_impale', false],
  ['/abilities/puncture', 'puncture', 'Puncture', 'vfx_ab_puncture', false],
  ['/abilities/penetrating_strike', 'penetrating_strike', 'Penetrating Strike', 'vfx_ab_penetrating_strike', false],
  // Slash (4)
  ['/abilities/scratch', 'scratch', 'Scratch', 'vfx_ab_scratch', false],
  ['/abilities/cleave', 'cleave', 'Cleave', 'vfx_ab_cleave', true],
  ['/abilities/maim', 'maim', 'Maim', 'vfx_ab_maim', false],
  ['/abilities/crippling_slash', 'crippling_slash', 'Crippling Slash', 'vfx_ab_crippling_slash', true],
  // Smash (5)
  ['/abilities/smack', 'smack', 'Smack', 'vfx_ab_smack', false],
  ['/abilities/sweep', 'sweep', 'Sweep', 'vfx_ab_sweep', true],
  ['/abilities/stunning_blow', 'stunning_blow', 'Stunning Blow', 'vfx_ab_stunning_blow', false],
  ['/abilities/fracturing_impact', 'fracturing_impact', 'Fracturing Impact', 'vfx_ab_fracturing_impact', true],
  ['/abilities/shield_bash', 'shield_bash', 'Shield Bash', 'vfx_ab_shield_bash', false],
];

test('v0.14.1 Batch 1 Gate 1: All 13 melee vfx_ab_* flipbooks exist in vfx-flipbooks.json v3 (48x48, 8 frames each) & ATLAS_SCHEMA_VERSIONS === 3', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const webpBytes = statSync(webpPath).size;

  assert.ok(manifest.version >= 3, 'vfx-flipbooks.json manifest version must be >= 3');
  assert.ok(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'] >= 3, 'ATLAS_SCHEMA_VERSIONS["vfx-flipbooks"] must be >= 3');
  assert.ok(
    webpBytes <= 220 * 1024,
    `vfx-flipbooks.webp (${(webpBytes / 1024).toFixed(1)} KB) exceeds 220 KB lossless budget`,
  );

  // Stale v2 manifest must be rejected by isManifestCompatible so returning users auto-fetch v3
  assert.equal(isManifestCompatible('vfx-flipbooks', { ...manifest, version: 2 }), false);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  assert.equal(ALL_MELEE_ABILITY_FLIPBOOKS.length, 13);
  assert.deepEqual(
    [...ALL_MELEE_ABILITY_FLIPBOOKS],
    MELEE_CASES.map(([, , , flipbook]) => flipbook),
  );

  for (const flipbook of ALL_MELEE_ABILITY_FLIPBOOKS) {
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

test('v0.14.1 Batch 1 Gate 2: All 13 melee ability HRIDs, bare names, and Title Case names route 1:1 with zero duplicates', () => {
  const seenFlipbooks = new Set();

  for (const [hrid, bare, title, expectedFlipbook, expectedAoE] of MELEE_CASES) {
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

  assert.equal(seenFlipbooks.size, 13, 'All 13 melee abilities must route to 13 unique flipbooks (zero duplicates)');
});

test('v0.14.1 Batch 1 Gate 3: AoE melee abilities receive bold AoE scale and respect banner-mode 0.65x scale discipline', () => {
  assert.equal(BANNER_VFX_SCALE_MULTIPLIER, 0.65);

  const aoeFlipbooks = [
    'vfx_ab_cleave',
    'vfx_ab_crippling_slash',
    'vfx_ab_sweep',
    'vfx_ab_fracturing_impact',
  ];
  for (const fb of aoeFlipbooks) {
    const full = getFlipbookRenderScale(fb, 2, false, false);
    const banner = getFlipbookRenderScale(fb, 2, false, true);
    assert.ok(full >= 1.8, `Expected AoE flipbook ${fb} fullscreen scale >= 1.8, got ${full}`);
    assert.ok(
      Math.abs(banner / full - 0.65) < 0.02,
      `Expected AoE flipbook ${fb} banner scale ~0.65x of fullscreen (${full}), got ${banner}`,
    );
    assert.ok(banner <= 1.25, `Expected AoE flipbook ${fb} banner scale <= 1.25, got ${banner}`);
  }

  // Verify AbilityVfxEngine spawns & renders melee flipbooks cleanly in banner & fullscreen modes
  const engine = new AbilityVfxEngine();
  const inst = engine.spawn({
    abilityName: '/abilities/shield_bash',
    fromX: 150,
    fromY: 185,
    toX: 320,
    toY: 185,
    isAlly: true,
    combatStyle: 'smash',
  });
  assert.equal(inst.spec.flipbook, 'vfx_ab_shield_bash');
  engine.update(0.2);

  const manifest = JSON.parse(readFileSync(resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json'), 'utf8'));
  const fakeAtlas = { sceneId: 'vfx-flipbooks', source: 'memory', image: null, manifest };
  const fullCalls = [];
  const bannerCalls = [];
  engine.renderFlipbooks({ drawSprite: (s) => fullCalls.push(s) }, fakeAtlas, 0, 0, false);
  engine.renderFlipbooks({ drawSprite: (s) => bannerCalls.push(s) }, fakeAtlas, 0, 0, true);
  assert.ok(fullCalls.length >= 2 && bannerCalls.length >= 2);
  assert.ok(bannerCalls[0].scaleX < fullCalls[0].scaleX);
});
