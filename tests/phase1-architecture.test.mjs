import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  INITIAL_MIRROR_STATE,
  classifyArmorTier,
  classifyWeaponTier,
  extractGameCoreState,
} from '../src/core/state-mirror.ts';
import { AtlasCache, resolveAtlasBaseUrl } from '../src/assets/atlas-cache.ts';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  computeIntegerScale,
} from '../src/render/webgl2-batcher.ts';
import {
  BossArenaScene,
  formatDamageGlyphString,
  getWeaponFrameForTier,
  sortEntitiesByY,
} from '../src/scenes/boss-arena.ts';
import { OVERWORLD_REGIONS } from '../src/scenes/mini-overworld.ts';

test('integer scaling: 480x270 scales cleanly by exact 4x to 1920x1080 (zero Mixels)', () => {
  assert.equal(LOGICAL_WIDTH, 480);
  assert.equal(LOGICAL_HEIGHT, 270);

  const hd1080 = computeIntegerScale(1920, 1080);
  assert.equal(hd1080.scale, 4);
  assert.equal(hd1080.cssWidth, 1920);
  assert.equal(hd1080.cssHeight, 1080);

  const hd720 = computeIntegerScale(1280, 720);
  assert.equal(hd720.scale, 2);
  assert.equal(hd720.cssWidth, 960);
  assert.equal(hd720.cssHeight, 540);
  assert.equal(Number.isInteger(hd720.scale), true);
});

test('committed boss-arena.json manifest matches 480x270 logical grid and contains required Hi-Bit sprites', () => {
  const manifestPath = resolve(process.cwd(), 'assets/atlases/boss-arena.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.id, 'boss-arena');
  assert.equal(manifest.logicalWidth, 480);
  assert.equal(manifest.logicalHeight, 270);

  const requiredFrames = [
    'backdrop_void',
    'arena_floor',
    'rune_seal',
    'pillar_left',
    'pillar_right',
    'player_shadow',
    'player_cape_0',
    'player_body_idle_0',
    'player_body_attack_1',
    'weapon_novice',
    'weapon_holy',
    'weapon_celestial',
    'weapon_radiant',
    'boss_shadow',
    'boss_wings_0',
    'boss_body_0',
    'boss_head_idle',
    'boss_head_roar',
    'slash_arc_0',
    'spark_gold',
    'glyph_0',
    'glyph_C',
    'white_px',
  ];

  for (const name of requiredFrames) {
    assert.ok(manifest.frames[name], `Missing required atlas frame: ${name}`);
    assert.ok(manifest.frames[name].w > 0 && manifest.frames[name].h > 0);
  }
});

test('AtlasCache: explicitly calls gl.deleteTexture when evicting scenes on switch', () => {
  const cache = new AtlasCache({ baseUrl: 'https://example.invalid/atlases/' });
  assert.equal(cache.getBaseUrl(), 'https://example.invalid/atlases');
  assert.equal(resolveAtlasBaseUrl('https://cdn.example/a///'), 'https://cdn.example/a');

  const deleted = [];
  const mockGl = {
    deleteTexture(tex) {
      deleted.push(tex);
    },
  };

  const fakeTexA = { id: 'boss-arena-tex' };
  const fakeTexB = { id: 'forge-tex' };
  cache.registerGpuTexture('boss-arena', fakeTexA);
  cache.registerGpuTexture('forge', fakeTexB);

  const evictedCount = cache.evictExcept(mockGl, 'forge');
  assert.equal(evictedCount, 1);
  assert.deepEqual(deleted, [fakeTexA]);
  assert.equal(cache.getDiagnostics().deletedTextureCount, 1);
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['forge']);

  cache.disposeAll(mockGl);
  assert.deepEqual(deleted, [fakeTexA, fakeTexB]);
  assert.equal(cache.getDiagnostics().deletedTextureCount, 2);
});

test('combat telemetry: weapon/armor tier classification & gameCore HP/gear extraction', () => {
  assert.equal(classifyWeaponTier('/items/radiant_greatsword'), 'radiant');
  assert.equal(classifyWeaponTier('/items/celestial_blade'), 'celestial');
  assert.equal(classifyWeaponTier('/items/holy_sword'), 'holy');
  assert.equal(classifyWeaponTier('/items/iron_sword'), 'novice');

  assert.equal(classifyArmorTier('/items/celestial_plate_body'), 'celestial');
  assert.equal(classifyArmorTier('/items/holy_plate_body'), 'plate');
  assert.equal(classifyArmorTier('/items/dragon_scale_tunic'), 'leather');

  const snap = extractGameCoreState({
    state: {
      character: { name: 'AstralKnight' },
      characterActions: [{ actionHrid: '/actions/combat/dragon_planet', progress: 0.5 }],
      players: [{ combatDetails: { currentHitpoints: 920, maxHitpoints: 1000 } }],
      monsters: [{ hrid: '/monsters/ancient_dragon', combatDetails: { name: 'Ancient Star Dragon', currentHitpoints: 3400, maxHitpoints: 5000 } }],
      characterItems: [
        { itemLocationHrid: '/item_locations/main_hand', itemHrid: '/items/radiant_claymore' },
        { itemLocationHrid: '/item_locations/body', itemHrid: '/items/celestial_plate_body' },
      ],
    },
  });

  assert.ok(snap);
  assert.equal(snap.playerHp, 920);
  assert.equal(snap.playerMaxHp, 1000);
  assert.equal(snap.bossHp, 3400);
  assert.equal(snap.bossMaxHp, 5000);
  assert.equal(snap.weaponHrid, '/items/radiant_claymore');
  assert.equal(snap.armorHrid, '/items/celestial_plate_body');
});

test('BossArenaScene: Y-sorting, weapon tier mapping, hitstop, and zero fake damage without real events', () => {
  const sorted = sortEntitiesByY([
    { id: 'player', footY: 194 },
    { id: 'pillar', footY: 162 },
    { id: 'boss', footY: 186 },
  ]);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['pillar', 'boss', 'player'],
  );

  assert.equal(getWeaponFrameForTier('radiant'), 'weapon_radiant');
  assert.equal(getWeaponFrameForTier('celestial'), 'weapon_celestial');

  const scene = new BossArenaScene();
  // Live state with zero combat events -> MUST NOT fabricate fake floating damage numbers
  scene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
  });
  assert.equal(scene.getFloatingNumbers().length, 0);
  assert.equal(scene.getHitstopFrames(), 0);

  // Real critical hit event -> triggers 3-frame hitstop + sparks + formatted CRIT damage
  const critEv = {
    id: 1,
    source: 'player',
    amount: 1280,
    isCrit: true,
    isAoE: false,
    timestamp: Date.now(),
  };
  assert.equal(formatDamageGlyphString(critEv), 'CRIT 1280!');
  scene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      swingSeq: 1,
      events: [critEv],
    },
  });
  assert.equal(scene.getHitstopFrames(), 3);
  assert.equal(scene.getFloatingNumbers().length, 1);
  assert.equal(scene.getFloatingNumbers()[0].text, 'CRIT 1280!');
  assert.ok(scene.getSparks().length > 0);
});

test('Mini-Overworld regions: Boss Arena active + 12 upcoming skill scenes', () => {
  assert.equal(OVERWORLD_REGIONS.length, 13);
  const active = OVERWORLD_REGIONS.filter((r) => r.status === 'active');
  const upcoming = OVERWORLD_REGIONS.filter((r) => r.status === 'upcoming');
  assert.equal(active.length, 1);
  assert.equal(active[0].zone, 'combat');
  assert.equal(upcoming.length, 12);
});
