import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';
import { ALL_ISLAND_ZONES, createDefaultSceneRegistry } from '../src/scenes/scene-registry.ts';
import { BossArenaScene } from '../src/scenes/boss-arena.ts';
import { ArcaneSanctuaryScene } from '../src/scenes/arcane-sanctuary.ts';

test('SceneRegistry: registers all 14 MWI zones (13 skills + idle) with valid archetypes', () => {
  const registry = createDefaultSceneRegistry();
  assert.equal(registry.size, 14);
  for (const zone of ALL_ISLAND_ZONES) {
    const desc = registry.get(zone);
    assert.ok(desc, `Missing SceneDescriptor for zone: ${zone}`);
    const inst = desc.create();
    assert.equal(inst.atlasId, desc.atlasId);
  }
});

test('Phase 2 committed atlases: arcane-sanctuary, indoor-workshop, wilds-town match 480x270 grid', () => {
  const expected = {
    'arcane-sanctuary': [
      'backdrop_sanctum',
      'sanctum_floor',
      'altar_enhancing',
      'item_levitate_0',
      'cauldron_alchemy',
      'shelf_potions',
      'portal_labyrinth',
      'torch_blue_0',
      'lightning_arc_0',
      'white_px',
    ],
    'indoor-workshop': [
      'backdrop_workshop',
      'hearth_fire_0',
      'station_cheesesmithing',
      'station_crafting',
      'station_tailoring',
      'station_cooking',
      'station_brewing',
      'prop_rack',
      'white_px',
    ],
    'wilds-town': [
      'backdrop_wilds_day',
      'backdrop_night_camp',
      'backdrop_market',
      'prop_tree_ancient',
      'prop_cow_0',
      'prop_herbs_0',
      'prop_market_stall',
      'prop_campfire_0',
      'prop_tent',
      'white_px',
    ],
  };

  for (const [id, requiredFrames] of Object.entries(expected)) {
    const manifestPath = resolve(process.cwd(), `assets/atlases/${id}.json`);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.id, id);
    assert.equal(manifest.logicalWidth, 480);
    assert.equal(manifest.logicalHeight, 270);
    for (const frame of requiredFrames) {
      assert.ok(manifest.frames[frame], `Missing frame "${frame}" in ${id}.json`);
    }
  }
});

test('SceneManager: 1:1 real-time auto-routing across all 14 zones when pinnedScene === null', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });
  assert.equal(mgr.getPinnedScene(), null);

  const sequence = [
    'enhancing',
    'combat',
    'woodcutting',
    'market',
    'idle',
    'alchemy',
    'labyrinth',
    'cheesesmithing',
    'crafting',
    'tailoring',
    'cooking',
    'brewing',
    'milking',
    'foraging',
    'enhancing',
  ];

  for (const zone of sequence) {
    mgr.setState({
      ...INITIAL_MIRROR_STATE,
      zone,
      actionName: `Test ${zone}`,
      actionHrid: `/actions/${zone}/test`,
      progress: 0.45,
    });
    assert.equal(
      mgr.getActiveScene(),
      zone,
      `Expected activeScene to auto-route 1:1 to "${zone}"`,
    );
    assert.equal(mgr.getDiagnostics().liveZone, zone);
  }
});

test('SceneManager: manual pin holds preview scene and followLive() snaps back to live state.zone', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });

  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'enhancing',
    actionName: '强化 · 伐木工上衣 +7',
    actionHrid: '/actions/enhancing/enhance',
    progress: 0.6,
  });
  assert.equal(mgr.getActiveScene(), 'enhancing');

  // Manually pin preview to cooking
  mgr.switchScene('cooking', true);
  assert.equal(mgr.getActiveScene(), 'cooking');
  assert.equal(mgr.getPinnedScene(), 'cooking');

  // Live activity changes to woodcutting -> pinned scene stays on cooking
  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'woodcutting',
    actionName: '伐木 · 远古星辰树',
    actionHrid: '/actions/woodcutting/starlight_tree',
    progress: 0.3,
  });
  assert.equal(mgr.getActiveScene(), 'cooking');
  assert.equal(mgr.getDiagnostics().liveZone, 'woodcutting');

  // Follow Live -> immediately unpins and snaps to woodcutting
  mgr.followLive();
  assert.equal(mgr.getPinnedScene(), null);
  assert.equal(mgr.getActiveScene(), 'woodcutting');
});

test('SceneManager: resets stale combat/enhancing state on zone and actionHrid change', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });

  // Enter combat and trigger a critical hit (hitstop=3, floatingNumbers=1, sparks>0)
  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/dragon_planet',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      swingSeq: 1,
      events: [],
    },
  });
  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/dragon_planet',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      swingSeq: 2,
      events: [
        {
          id: 99,
          source: 'player',
          amount: 1500,
          isCrit: true,
          isAoE: false,
          timestamp: Date.now(),
        },
      ],
    },
  });

  const bossScene = mgr.getActiveSceneInstance();
  assert.ok(bossScene instanceof BossArenaScene);
  assert.equal(bossScene.getHitstopFrames(), 3);
  assert.equal(bossScene.getFloatingNumbers().length, 1);

  // Switch actionHrid within combat -> must reset stale hitstop & floating numbers
  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/infernal_abyss',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      swingSeq: 2,
      events: [],
    },
  });
  assert.equal(bossScene.getHitstopFrames(), 0);
  assert.equal(bossScene.getFloatingNumbers().length, 0);

  // Switch zone to enhancing -> triggers burst on completionCount, then resets on switch to idle
  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'enhancing',
    actionHrid: '/actions/enhancing/enhance',
    completionCount: 1,
  });
  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'enhancing',
    actionHrid: '/actions/enhancing/enhance',
    completionCount: 2,
  });
  const enhancingScene = mgr.getActiveSceneInstance();
  assert.ok(enhancingScene instanceof ArcaneSanctuaryScene);
  assert.ok(enhancingScene.getParticleCount() > 0);

  mgr.setState({
    ...INITIAL_MIRROR_STATE,
    zone: 'idle',
    actionHrid: null,
  });
  assert.equal(enhancingScene.getParticleCount(), 0);
});

test('SceneManager: evicts unused GPU textures via AtlasCache.evictExcept() across atlas switches', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });
  const cache = mgr.getAtlasCache();

  // Register fake GPU textures representing loaded atlases
  const texArcane = { id: 'arcane-sanctuary-tex' };
  const texBoss = { id: 'boss-arena-tex' };
  const texWilds = { id: 'wilds-town-tex' };

  cache.registerGpuTexture('arcane-sanctuary', texArcane);
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'enhancing' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['arcane-sanctuary']);

  // Switch enhancing -> combat: arcane-sanctuary must be evicted
  cache.registerGpuTexture('boss-arena', texBoss);
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'combat' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['boss-arena']);
  assert.equal(cache.getDiagnostics().deletedTextureCount, 1);

  // Switch combat -> woodcutting: boss-arena must be evicted
  cache.registerGpuTexture('wilds-town', texWilds);
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'woodcutting' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['wilds-town']);
  assert.equal(cache.getDiagnostics().deletedTextureCount, 2);
});
