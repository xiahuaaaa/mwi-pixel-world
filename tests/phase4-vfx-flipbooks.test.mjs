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
  VFX_FLIPBOOK_META,
  classifyAbilityVfx,
} from '../src/scenes/ability-vfx.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';

test('Phase 4 Gate 1: All 12 flipbook archetypes & frames exist in vfx-flipbooks.json and vfx-flipbooks.webp <= 150 KB', () => {
  const webpPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.webp');
  const jsonPath = resolve(process.cwd(), 'assets/atlases/vfx-flipbooks.json');

  const webpBytes = statSync(webpPath).size;
  assert.ok(
    webpBytes > 1024 && webpBytes <= 150 * 1024,
    `Expected vfx-flipbooks.webp <= 150 KB, got ${(webpBytes / 1024).toFixed(1)} KB`,
  );

  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  assert.equal(manifest.id, 'vfx-flipbooks');
  assert.equal(manifest.version, 1);
  assert.equal(manifest.logicalWidth, 480);
  assert.equal(manifest.logicalHeight, 270);
  assert.equal(ALL_VFX_FLIPBOOKS.length, 12);
  assert.equal(ATLAS_SCHEMA_VERSIONS['vfx-flipbooks'], 1);
  assert.ok(ATLAS_REQUIRED_FRAMES['vfx-flipbooks']?.length >= 5);
  assert.equal(isManifestCompatible('vfx-flipbooks', manifest), true);

  for (const archetype of ALL_VFX_FLIPBOOKS) {
    const meta = VFX_FLIPBOOK_META[archetype];
    assert.ok(meta, `Missing VFX_FLIPBOOK_META for ${archetype}`);
    for (let i = 0; i < meta.frameCount; i++) {
      const frameKey = `${archetype}_${i}`;
      const frame = manifest.frames[frameKey];
      assert.ok(frame, `Missing flipbook frame "${frameKey}" in vfx-flipbooks.json`);
      assert.ok(frame.w >= 40 && frame.h >= 40, `Frame "${frameKey}" too small: ${frame.w}x${frame.h}`);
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
    ['cleave', 'vfx_crescent_slash', 2],
    ['shield_bash', 'vfx_crescent_slash', 2],
    ['meteor_shower', 'vfx_meteor_impact', 3],
    ['earthquake', 'vfx_meteor_impact', 3],
    ['dragonbreath', 'vfx_dragon_beam', 3],
    ['fireball', 'vfx_fire_blast', 2],
    ['firestorm', 'vfx_fire_blast', 3],
    ['frost_nova', 'vfx_frost_nova', 2],
    ['water_strike', 'vfx_frost_nova', 2],
    ['blizzard', 'vfx_frost_nova', 3],
    ['rain_of_arrows', 'vfx_arrow_barrage', 2],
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
