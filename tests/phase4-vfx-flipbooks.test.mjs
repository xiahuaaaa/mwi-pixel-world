import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  ATLAS_REQUIRED_FRAMES,
  ATLAS_SCHEMA_VERSIONS,
  isManifestCompatible,
} from '../src/assets/atlas-cache.ts';
import { INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import {
  ALL_VFX_FLIPBOOKS,
  AbilityVfxEngine,
  DOMAIN_DIM_COOLDOWN_SEC,
  HEAVY_CRIT_DAMAGE_THRESHOLD,
  VFX_FLIPBOOK_META,
  classifyAbilityVfx,
  getFlipbookRenderScale,
  getTravelBeamPalette,
} from '../src/scenes/ability-vfx.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';

test('Phase 4 Gate 1: All 40 flipbook archetypes (12 core + 7 auto-attacks + 13 melee + 8 ranged abilities) exist in vfx-flipbooks.json v4 and vfx-flipbooks.webp <= 150 KB', () => {
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');

  const webpBytes = statSync(webpPath).size;
  assert.ok(
    webpBytes > 1024 && webpBytes <= 150 * 1024,
    `Expected vfx-flipbooks.webp <= 150 KB, got ${(webpBytes / 1024).toFixed(1)} KB`,
  );

  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  assert.equal(manifest.id, 'vfx-flipbooks');
  assert.equal(manifest.version, 4);
  assert.equal(manifest.logicalWidth, 480);
  assert.equal(manifest.logicalHeight, 270);
  assert.equal(ALL_VFX_FLIPBOOKS.length, 40);
  assert.equal(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'], 4);
  assert.ok(ATLAS_REQUIRED_FRAMES['vfx-flipbooks']?.length >= 12);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  for (const archetype of ALL_VFX_FLIPBOOKS) {
    const meta = VFX_FLIPBOOK_META[archetype];
    assert.ok(meta, `Missing VFX_FLIPBOOK_META for ${archetype}`);
    for (let i = 0; i < meta.frameCount; i++) {
      const frameKey = `${archetype}_${i}`;
      const frame = manifest.frames[frameKey];
      assert.ok(frame, `Missing flipbook frame "${frameKey}" in vfx-flipbooks.json`);
      assert.ok(frame.w >= 36 && frame.h >= 36, `Frame "${frameKey}" too small: ${frame.w}x${frame.h}`);
    }
  }
});

test('Phase 4 Gate 2: Canonical MWI abilities (EN & CN) map to exact flipbook archetypes and tiers', () => {
  const cases = [
    ['entangle', 'vfx_vine_eruption', 2],
    ['缠绕', 'vfx_vine_eruption', 2],
    ['natures_veil', 'vfx_vine_eruption', 2],
    ['自然之幕', 'vfx_vine_eruption', 2],
    ['toxic_pollen', 'vfx_toxic_bloom', 2],
    ['毒粉', 'vfx_toxic_bloom', 2],
    ['quick_aid', 'vfx_heal_pillar', 2],
    ['快速治疗术', 'vfx_heal_pillar', 2],
    ['speed_aura', 'vfx_heal_pillar', 2],
    ['速度光环', 'vfx_heal_pillar', 2],
    ['whirlwind', 'vfx_crescent_slash', 2],
    ['taunt', 'vfx_crescent_slash', 2],
    ['meteor_shower', 'vfx_meteor_impact', 3],
    ['earthquake', 'vfx_meteor_impact', 3],
    ['dragonbreath', 'vfx_dragon_beam', 3],
    ['fireball', 'vfx_fire_blast', 2],
    ['firestorm', 'vfx_fire_blast', 3],
    ['frost_nova', 'vfx_frost_nova', 2],
    ['water_strike', 'vfx_frost_nova', 2],
    ['blizzard', 'vfx_frost_nova', 3],
    ['volley', 'vfx_arrow_barrage', 2],
    ['smite', 'vfx_lightning_rift', 2],
    ['starfall', 'vfx_void_vortex', 3],
    ['hit_spark', 'vfx_hit_spark', 1],
  ];

  const seenFlipbooks = new Set();
  for (const [ability, expectedFlipbook, expectedTier] of cases) {
    const spec = classifyAbilityVfx(ability);
    assert.equal(
      spec.flipbook,
      expectedFlipbook,
      `Expected "${ability}" -> flipbook "${expectedFlipbook}", got "${spec.flipbook}"`,
    );
    assert.equal(
      spec.tier,
      expectedTier,
      `Expected "${ability}" -> tier ${expectedTier}, got ${spec.tier}`,
    );
    seenFlipbooks.add(spec.flipbook);
  }
  assert.equal(seenFlipbooks.size, 12, 'All 12 flipbook archetypes must be reachable');
});

test('Phase 4 Gate 3: Tier 3 Domain Dimming obeys >= 3.0s global cooldown gate and never fires on Tier 1/2', () => {
  assert.ok(DOMAIN_DIM_COOLDOWN_SEC >= 3.0);
  const engine = new AbilityVfxEngine();

  // Tier 1 & Tier 2 must NOT trigger Domain Dimming
  assert.equal(engine.tryTriggerDomainDim(1, false), false);
  assert.equal(engine.tryTriggerDomainDim(2, false), false);
  assert.equal(engine.getDomainDimAlpha(), 0);

  // Tier 3 triggers Domain Dimming cleanly
  assert.equal(engine.tryTriggerDomainDim(3, false), true);
  assert.ok(engine.getDomainDimAlpha() > 0.30, 'Expected Domain Dimming alpha ~0.35');
  assert.ok(engine.getDomainDimCooldown() >= 3.0);

  // Immediately re-triggering Tier 3 or heavy crit must be BLOCKED by global cooldown
  assert.equal(engine.tryTriggerDomainDim(3, true), false);

  // After 2.5s (< 3.0s), still blocked
  engine.update(2.5);
  assert.equal(engine.getDomainDimAlpha(), 0, 'Domain Dimming vignette should expire after 120ms');
  assert.equal(engine.tryTriggerDomainDim(3, false), false, 'Cooldown must still block at 2.5s');

  // After another 0.6s (total 3.1s >= 3.0s), allowed again
  engine.update(0.6);
  assert.equal(engine.tryTriggerDomainDim(3, false), true, 'Domain Dimming must re-arm after >= 3.0s');
});

test('Phase 4 Gate 4: Switching combat -> enhancing evicts ALL 3 GPU textures (boss-arena, monsters, vfx-flipbooks)', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });
  const cache = mgr.getAtlasCache();

  cache.registerGpuTexture('boss-arena', { id: 'boss-tex' });
  cache.registerGpuTexture('monsters', { id: 'monsters-tex' });
  cache.registerGpuTexture('vfx-flipbooks', { id: 'vfx-tex' });

  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'combat', actionHrid: '/actions/combat/golem_cave' });
  assert.deepEqual(
    [...cache.getDiagnostics().activeGpuScenes].sort(),
    ['boss-arena', 'monsters', 'vfx-flipbooks'],
  );

  // Switch combat -> enhancing: all 3 combat GPU textures MUST be evicted!
  cache.registerGpuTexture('arcane-sanctuary', { id: 'arcane-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'enhancing', actionHrid: '/actions/enhancing/enhance' });

  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['arcane-sanctuary']);
  assert.ok(
    cache.getDiagnostics().deletedTextureCount >= 3,
    `Expected deletedTextureCount >= 3, got ${cache.getDiagnostics().deletedTextureCount}`,
  );
});

test('Phase 4 Gate 5: Bold flipbook render scales (1.5x Tier 2, 1.8x-2.0x Tier 3/AOE) and extended durations (0.85s-1.15s)', () => {
  // Tier 2 core skills render at 1.5x
  assert.equal(getFlipbookRenderScale('vfx_vine_eruption', 2, false), 1.5);
  assert.equal(getFlipbookRenderScale('vfx_toxic_bloom', 2, false), 1.5);
  assert.equal(getFlipbookRenderScale('vfx_heal_pillar', 2, false), 1.5);

  // Tier 3 AOE / ultimates and heavy rift/slash flipbooks render at 1.8x-2.0x
  assert.ok(getFlipbookRenderScale('vfx_crescent_slash', 2, false) >= 1.8);
  assert.ok(getFlipbookRenderScale('vfx_lightning_rift', 2, false) >= 1.8);
  assert.ok(getFlipbookRenderScale('vfx_void_vortex', 3, false) >= 1.85);
  assert.ok(getFlipbookRenderScale('vfx_meteor_impact', 3, true) >= 1.95);

  // Durations extended to 0.85s-1.15s for readable peak impact hold
  for (const name of ['entangle', 'toxic_pollen', 'quick_aid', 'cleave', 'smite', 'meteor_shower', 'starfall']) {
    const spec = classifyAbilityVfx(name);
    assert.ok(
      spec.duration >= 0.85 && spec.duration <= 1.15,
      `Expected ${name} duration in [0.85, 1.15], got ${spec.duration}`,
    );
  }
});

test('Phase 4 Gate 6: Caster-to-target travel beam palettes & heavy crit (isCrit or >= 800 dmg) secondary rift layering', () => {
  assert.equal(HEAVY_CRIT_DAMAGE_THRESHOLD, 800);

  // Verify style-keyed beam palettes (emerald nature, orange fire, cyan water, gold ranged)
  const naturePal = getTravelBeamPalette('magic_nature');
  assert.ok(naturePal.outer[1] > naturePal.outer[0] && naturePal.outer[1] > naturePal.outer[2]);
  const firePal = getTravelBeamPalette('magic_fire');
  assert.ok(firePal.outer[0] > firePal.outer[2]);
  const waterPal = getTravelBeamPalette('magic_water');
  assert.ok(waterPal.outer[2] > waterPal.outer[0]);
  const rangedPal = getTravelBeamPalette('ranged');
  assert.ok(rangedPal.outer[0] >= 0.9 && rangedPal.outer[1] >= 0.8);

  const engine = new AbilityVfxEngine();

  // Normal non-crit (< 800) spawns only 1 primary flipbook
  engine.spawn({
    abilityName: '毒粉',
    fromX: 150,
    fromY: 180,
    toX: 320,
    toY: 180,
    isAlly: true,
    amount: 420,
    isCrit: false,
    combatStyle: 'magic_nature',
  });
  assert.equal(engine.getActiveCount(), 1);
  assert.equal(engine.getDomainDimAlpha(), 0);

  // Heavy crit (>= 800 dmg) MUST NOT spawn oversized secondary vfx_lightning_rift / vfx_crescent_slash (Batch 0 v0.14.0)
  engine.spawn({
    abilityName: '缠绕',
    fromX: 150,
    fromY: 180,
    toX: 320,
    toY: 180,
    isAlly: true,
    amount: 985,
    isCrit: true,
    combatStyle: 'magic_nature',
  });
  assert.equal(engine.getActiveCount(), 2, 'Expected only primary vine flipbook (zero oversized secondary crit burst)');
  assert.equal(
    engine.getActive().some((fx) => fx.isSecondary),
    false,
    'Critical hits must NOT spawn secondary rift/slash overlays',
  );
  assert.equal(
    engine.getActive().some(
      (fx) => fx.spec.flipbook === 'vfx_lightning_rift' || fx.spec.flipbook === 'vfx_crescent_slash',
    ),
    false,
    'Critical hits must NOT spawn vfx_lightning_rift or vfx_crescent_slash',
  );

  // Verify travel beam & staff burst draw rects during first 35% of spell
  const rects = [];
  const fakeBatcher = {
    drawRect: (...args) => rects.push(args),
    drawSprite: () => {},
  };
  engine.update(0.12);
  engine.renderStageChargeAndAftermath(fakeBatcher, 0, 0);
  assert.ok(rects.length >= 20, `Expected vivid travel beam + staff burst drawRects, got ${rects.length}`);
});
