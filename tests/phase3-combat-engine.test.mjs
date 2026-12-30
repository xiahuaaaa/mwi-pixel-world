import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  INITIAL_MIRROR_STATE,
  MwiStateMirror,
  classifyActionCategory,
  classifyCombatStyle,
  classifyCombatStyleFromStats,
  classifyCombatZone,
  extractGameCoreState,
  findLiveBattleFiberProps,
  normalizeMonsterId,
  readUnitDomSplats,
} from '../src/core/state-mirror.ts';
import {
  ATLAS_SCHEMA_VERSIONS,
  AtlasCache,
  isManifestCompatible,
} from '../src/assets/atlas-cache.ts';
import {
  ALL_COMBAT_STYLES,
  BossArenaScene,
  COMBAT_UNIT_BAR_WIDTH,
  buildActorUiExclusionBoxes,
  computeCombatUnitBarLayout,
  computeFormationSlots,
  getBackdropFrameForArchetype,
  getHeroSpritePrefixForStyle,
  resolveFloatingTextPosition,
} from '../src/scenes/boss-arena.ts';
import {
  ALL_COMBAT_ZONES,
  COMBAT_BIOMES,
  getCombatBiome,
} from '../src/scenes/combat-biomes.ts';
import {
  ALL_VFX_ARCHETYPES,
  AbilityVfxEngine,
  classifyAbilityVfx,
} from '../src/scenes/ability-vfx.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';

test('Phase 3 Bugfix: 魔像洞穴 (T3) (队伍) · #19 and tier/party/battle markers classify as combat', () => {
  const realWorldCases = [
    ['魔像洞穴 (T3) (队伍) · #19', 'golem_cave'],
    ['魔像洞穴 (T3) (队伍)', 'golem_cave'],
    ['Golem Cave (T3) (Party) · Battle #19', 'golem_cave'],
    ['Unknown Zone (T0)', null],
    ['Unknown Zone (T5) (Party)', null],
    ['交战 #19', null],
    ['Battle #42', null],
  ];

  for (const [input, expectedCombatZone] of realWorldCases) {
    assert.equal(
      classifyActionCategory(input),
      'combat',
      `Expected "${input}" to classify as combat`,
    );
    if (expectedCombatZone) {
      assert.equal(
        classifyCombatZone(input),
        expectedCombatZone,
        `Expected "${input}" to map to combatZoneId="${expectedCombatZone}"`,
      );
    }
  }
});

test('All 18 MWI combat zones (12 normal + 5 dungeons + labyrinth_chamber) classify 1:1 to combat & combatZoneId (EN, CN, HRID)', () => {
  assert.equal(ALL_COMBAT_ZONES.length, 18);

  const zoneInputs = [
    ['smelly_planet', '/actions/combat/smelly_planet', 'Smelly Planet', '臭味星球'],
    ['swamp_planet', '/actions/combat/swamp_planet', 'Swamp Planet', '沼泽星球'],
    ['aqua_planet', '/actions/combat/aqua_planet', 'Aqua Planet', '海洋星球'],
    ['jungle_planet', '/actions/combat/jungle_planet', 'Jungle Planet', '丛林星球'],
    ['gobo_planet', '/actions/combat/gobo_planet', 'Gobo Planet', '哥布林星球'],
    ['planet_of_the_eyes', '/actions/combat/planet_of_the_eyes', 'Planet of the Eyes', '眼球星球'],
    ['sorcerers_tower', '/actions/combat/sorcerers_tower', "Sorcerer's Tower", '法师塔'],
    ['bear_with_it', '/actions/combat/bear_with_it', 'Bear With It', '熊出没'],
    ['golem_cave', '/actions/combat/golem_cave', 'Golem Cave', '魔像洞穴'],
    ['twilight_zone', '/actions/combat/twilight_zone', 'Twilight Zone', '暮光之地'],
    ['infernal_abyss', '/actions/combat/infernal_abyss', 'Infernal Abyss', '炼狱深渊'],
    ['dragon_planet', '/actions/combat/dragon_planet', 'Dragon Planet', '巨龙星球'],
    ['chimerical_den', '/actions/combat/chimerical_den', 'Chimerical Den', '奇美拉巢穴'],
    ['sinister_circus', '/actions/combat/sinister_circus', 'Sinister Circus', '邪恶马戏团'],
    ['enchanted_fortress', '/actions/combat/enchanted_fortress', 'Enchanted Fortress', '附魔堡垒'],
    ['pirate_cove', '/actions/combat/pirate_cove', 'Pirate Cove', '海盗湾'],
    ['constellation_temple', '/actions/combat/constellation_temple', 'Constellation Temple', '星象神殿'],
  ];

  for (const [zoneId, hrid, en, cn] of zoneInputs) {
    assert.ok(COMBAT_BIOMES[zoneId], `Missing biome config for ${zoneId}`);
    assert.equal(getCombatBiome(zoneId).id, zoneId);
    for (const sample of [hrid, en, cn]) {
      assert.equal(classifyActionCategory(sample), 'combat', `Failed combat zone for "${sample}"`);
      assert.equal(classifyCombatZone(sample), zoneId, `Failed combatZoneId for "${sample}"`);
    }
  }
});

test('115-monster pixel atlas: assets/atlases/monsters.json contains all 115 canonical monsters with grounded anchors', () => {
  const manifestPath = resolve(process.cwd(), 'assets/atlases/monsters.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.id, 'monsters');
  assert.equal(manifest.logicalWidth, 480);
  assert.equal(manifest.logicalHeight, 270);
  assert.equal(manifest.monsterCount, 115);

  const monsterKeys = Object.keys(manifest.frames).filter((k) => k !== 'white_px');
  assert.equal(monsterKeys.length, 115, `Expected 115 monster frames, got ${monsterKeys.length}`);

  const spotChecks = [
    'magnetic_golem',
    'granite_golem',
    'stalactite_golem',
    'crystal_colossus',
    'frostfire_dragon',
    'elder_dragon',
    'ancient_dragon',
    'vampire',
    'cow',
    'gobo_chieftain',
    'the_watcher',
    'archmage',
    'polar_bear',
    'balrog',
    'griffin',
    'wicked_clown',
    'enchanted_queen',
    'pirate_captain',
    'celestial_sovereign',
  ];
  for (const slug of spotChecks) {
    const f = manifest.frames[slug];
    assert.ok(f, `Missing monster sprite frame: ${slug}`);
    assert.ok(f.w > 0 && f.h > 0, `Invalid dimensions for ${slug}`);
    assert.equal(f.anchorX, 0.5);
    assert.equal(f.anchorY, 0.92);
  }

  // Verify CN monster name normalization
  assert.equal(normalizeMonsterId('磁力魔像'), 'magnetic_golem');
  assert.equal(normalizeMonsterId('花岗岩魔像'), 'granite_golem');
  assert.equal(normalizeMonsterId('钟乳石魔像'), 'stalactite_golem');
});

test('Multi-unit formation coordinates: 1v1 to 5v5 allies left & enemies right within 480x270', () => {
  for (let count = 1; count <= 5; count++) {
    const allies = computeFormationSlots(count, 'ally');
    const enemies = computeFormationSlots(count, 'enemy');
    assert.equal(allies.length, count);
    assert.equal(enemies.length, count);

    for (const s of allies) {
      assert.ok(s.x >= 80 && s.x < 220, `Ally x out of left half: ${s.x}`);
      assert.ok(s.y >= 120 && s.y <= 240, `Ally y out of arena floor: ${s.y}`);
    }
    for (const s of enemies) {
      assert.ok(s.x > 260 && s.x <= 400, `Enemy x out of right half: ${s.x}`);
      assert.ok(s.y >= 120 && s.y <= 240, `Enemy y out of arena floor: ${s.y}`);
    }
  }
});

test('All 5 combat styles / 9 weapon classes & all 8 ability VFX archetypes (including 缠绕 / Entangle)', () => {
  assert.equal(ALL_COMBAT_STYLES.length, 7);
  assert.equal(classifyCombatStyle('/items/celestial_spear'), 'stab');
  assert.equal(classifyCombatStyle('/items/radiant_claymore'), 'slash');
  assert.equal(classifyCombatStyle('/items/holy_bulwark'), 'smash');
  assert.equal(classifyCombatStyle('/items/starlight_crossbow'), 'ranged');
  assert.equal(classifyCombatStyle('/items/fire_staff'), 'magic_fire');
  assert.equal(classifyCombatStyle('/items/water_staff'), 'magic_water');
  assert.equal(classifyCombatStyle('/items/nature_staff'), 'magic_nature');

  assert.equal(ALL_VFX_ARCHETYPES.length, 8);
  const vfxCases = [
    ['缠绕', 'vine_snare'],
    ['Entangle', 'vine_snare'],
    ['荆棘', 'vine_snare'],
    ['重击', 'slash_flurry'],
    ['Shield Bash', 'slash_flurry'],
    ['火球', 'projectile_volley'],
    ['Water Strike', 'projectile_volley'],
    ['流星雨', 'sky_fall'],
    ['Smite', 'sky_fall'],
    ['龙息', 'breath_beam'],
    ['Dragonbreath', 'breath_beam'],
    ['地震', 'shockwave_aoe'],
    ['Frost Nova', 'shockwave_aoe'],
    ['治疗', 'heal_aura'],
    ['Group Heal', 'heal_aura'],
    ['中毒', 'curse_mark'],
    ['Stun', 'curse_mark'],
  ];

  const seen = new Set();
  for (const [ability, expected] of vfxCases) {
    const spec = classifyAbilityVfx(ability);
    assert.equal(spec.archetype, expected, `Expected "${ability}" -> "${expected}"`);
    seen.add(spec.archetype);
  }
  assert.equal(seen.size, 8, 'All 8 VFX archetypes must be reachable');

  const vfxEngine = new AbilityVfxEngine();
  vfxEngine.spawn({ abilityName: '缠绕', fromX: 156, fromY: 216, toX: 362, toY: 186, isAlly: true });
  assert.equal(vfxEngine.getActiveCount(), 1);
  assert.equal(vfxEngine.getActive()[0].spec.archetype, 'vine_snare');
  vfxEngine.update(0.2);
  assert.equal(vfxEngine.getActiveCount(), 1);
  vfxEngine.update(1.2);
  assert.equal(vfxEngine.getActiveCount(), 0);
});

test('Multi-actor Fiber extraction & BossArenaScene 3v3 Golem Cave VFX trigger', () => {
  const snap = extractGameCoreState({
    state: {
      character: { name: 'adiudiu' },
      characterActions: [{ actionHrid: '/actions/combat/golem_cave', progress: 0.6 }],
      players: [
        { name: 'adiudiu', currentHitpoints: 2400, maxHitpoints: 2600, castingAbilityName: '缠绕', castProgress: 0.72, castSeq: 2 },
        { name: 'erdols', currentHitpoints: 2150, maxHitpoints: 2400, castingAbilityName: '水击', castProgress: 0.45, castSeq: 1 },
        { name: 'ShrimpPaste', currentHitpoints: 2800, maxHitpoints: 2900, castingAbilityName: '重击', castProgress: 0.55, castSeq: 1 },
      ],
      monsters: [
        { hrid: '/monsters/magnetic_golem', combatDetails: { name: '磁力魔像', currentHitpoints: 0, maxHitpoints: 4850 } },
        { hrid: '/monsters/granite_golem', combatDetails: { name: '花岗岩魔像', currentHitpoints: 3420, maxHitpoints: 4900 } },
        { hrid: '/monsters/stalactite_golem', combatDetails: { name: '钟乳石魔像', currentHitpoints: 4100, maxHitpoints: 4800 } },
      ],
    },
  });

  assert.ok(snap);
  assert.equal(snap.allies?.length, 3);
  assert.equal(snap.enemies?.length, 3);
  assert.equal(snap.enemies?.[0].monsterId, 'magnetic_golem');
  assert.equal(snap.enemies?.[0].alive, false);
  assert.equal(snap.enemies?.[1].monsterId, 'granite_golem');
  assert.equal(snap.enemies?.[1].alive, true);
  assert.equal(snap.enemies?.[2].monsterId, 'stalactite_golem');

  const scene = new BossArenaScene();
  scene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionName: '魔像洞穴 (T3) (队伍) · #19',
    actionHrid: '/actions/combat/golem_cave',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      combatZoneId: 'golem_cave',
      allies: snap.allies ?? [],
      enemies: snap.enemies ?? [],
    },
  });
  assert.ok(scene.getAbilityVfxCount() >= 1, 'Expected active 缠绕 vine_snare VFX to spawn');
});

test('SceneManager: evicts BOTH boss-arena and monsters GPU textures when leaving combat -> enhancing', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });
  const cache = mgr.getAtlasCache();

  cache.registerGpuTexture('boss-arena', { id: 'boss-tex' });
  cache.registerGpuTexture('monsters', { id: 'monsters-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'combat', actionHrid: '/actions/combat/golem_cave' });
  assert.deepEqual([...cache.getDiagnostics().activeGpuScenes].sort(), ['boss-arena', 'monsters']);

  // Leaving combat -> enhancing must evict BOTH boss-arena AND monsters!
  cache.registerGpuTexture('arcane-sanctuary', { id: 'arcane-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'enhancing', actionHrid: '/actions/enhancing/enhance' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['arcane-sanctuary']);
  assert.equal(cache.getDiagnostics().deletedTextureCount, 2);
});

test('Visual Polish 1: Distinct class hero sprites exist in boss-arena.json and map per combat style', () => {
  const manifestPath = resolve(process.cwd(), 'assets/atlases/boss-arena.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

  assert.equal(getHeroSpritePrefixForStyle('magic_nature'), 'hero_magic');
  assert.equal(getHeroSpritePrefixForStyle('magic_fire'), 'hero_magic');
  assert.equal(getHeroSpritePrefixForStyle('magic_water'), 'hero_magic');
  assert.equal(getHeroSpritePrefixForStyle('ranged'), 'hero_ranged');
  assert.equal(getHeroSpritePrefixForStyle('smash'), 'hero_smash');
  assert.equal(getHeroSpritePrefixForStyle('stab'), 'hero_stab');
  assert.equal(getHeroSpritePrefixForStyle('slash'), 'player_body');

  for (const prefix of ['hero_magic', 'hero_ranged', 'hero_smash', 'hero_stab', 'player_body']) {
    for (const suffix of ['idle_0', 'idle_1', 'attack_0', 'attack_1']) {
      const frame = manifest.frames[`${prefix}_${suffix}`];
      assert.ok(frame, `Missing class hero frame ${prefix}_${suffix}`);
      assert.equal(frame.w, 48);
      assert.equal(frame.h, 56);
      assert.equal(frame.anchorX, 0.5);
      assert.equal(frame.anchorY, 0.92);
    }
  }
});

test('Visual Polish 2: Biome-authentic backdrop archetypes cover all 17 biomes & 480x270 atlas frames', () => {
  const manifestPath = resolve(process.cwd(), 'assets/atlases/boss-arena.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

  assert.equal(getCombatBiome('golem_cave').backdropArchetype, 'cavern');
  assert.equal(getCombatBiome('infernal_abyss').backdropArchetype, 'volcanic_abyss');
  assert.equal(getCombatBiome('dragon_planet').backdropArchetype, 'astral_arena');
  assert.equal(getCombatBiome('jungle_planet').backdropArchetype, 'outdoor');

  const seenArchetypes = new Set();
  for (const zoneId of ALL_COMBAT_ZONES) {
    const biome = getCombatBiome(zoneId);
    seenArchetypes.add(biome.backdropArchetype);
    const frameName = getBackdropFrameForArchetype(biome.backdropArchetype);
    const frame = manifest.frames[frameName];
    assert.ok(frame, `Missing backdrop frame "${frameName}" for zone "${zoneId}"`);
    assert.equal(frame.w, 480);
    assert.equal(frame.h, 270);
  }
  assert.equal(seenArchetypes.size, 4, 'All 4 backdrop archetypes must be used across the 17 biomes');
});

test('Visual Polish 3: Floating combat text avoids all 3v3 actor nameplates, cast badges & sibling popups', () => {
  const allySlots = computeFormationSlots(3, 'ally');
  const enemySlots = computeFormationSlots(3, 'enemy');
  const exclusionBoxes = buildActorUiExclusionBoxes(allySlots, enemySlots);

  const placed = [];
  for (const text of ['CRIT 730!', 'CRIT 985!', '-410']) {
    const pos = resolveFloatingTextPosition({
      text,
      scale: 1,
      preferX: 238,
      preferY: 88,
      exclusionBoxes,
      existing: placed,
    });
    const halfW = Math.ceil((text.length * 6) / 2);
    const x0 = pos.x - halfW;
    const x1 = pos.x + halfW;
    const y0 = pos.y;
    const y1 = pos.y + 9;

    for (const box of exclusionBoxes) {
      const overlaps = x0 < box.x1 && x1 > box.x0 && y0 < box.y1 && y1 > box.y0;
      assert.equal(overlaps, false, `Popup "${text}" at (${pos.x},${pos.y}) overlapped actor UI box`);
    }
    for (const other of placed) {
      const oHalfW = Math.ceil((other.text.length * 6) / 2);
      const overlaps =
        x0 < other.x + oHalfW && x1 > other.x - oHalfW && y0 < other.y + 9 && y1 > other.y;
      assert.equal(overlaps, false, `Popup "${text}" overlapped sibling "${other.text}"`);
    }
    placed.push({ text, x: pos.x, y: pos.y, scale: 1 });
  }
});

test('Hotfix v0.6.1 Fix 1: Stale boss-arena:v1 IDB record is rejected and refetched as boss-arena:v2 with ?v=2', async () => {
  assert.equal(ATLAS_SCHEMA_VERSIONS['boss-arena'], 2);

  const staleManifest = {
    id: 'boss-arena',
    version: 1,
    image: 'boss-arena.webp',
    width: 512,
    height: 512,
    logicalWidth: 480,
    logicalHeight: 270,
    frames: { player_body_idle_0: { x: 0, y: 0, w: 48, h: 56, anchorX: 0.5, anchorY: 0.92 } },
  };
  const freshManifest = {
    id: 'boss-arena',
    version: 2,
    image: 'boss-arena.webp',
    width: 1024,
    height: 1024,
    logicalWidth: 480,
    logicalHeight: 270,
    frames: {
      backdrop_cavern: { x: 2, y: 2, w: 480, h: 270, anchorX: 0, anchorY: 0 },
      hero_magic_idle_0: { x: 10, y: 550, w: 48, h: 56, anchorX: 0.5, anchorY: 0.92 },
    },
  };

  assert.equal(isManifestCompatible('boss-arena', staleManifest), false);
  assert.equal(
    isManifestCompatible('boss-arena', { ...staleManifest, version: 2 }),
    false,
    'v2 manifest missing backdrop_cavern / hero_magic_idle_0 must be rejected',
  );
  assert.equal(isManifestCompatible('boss-arena', freshManifest), true);

  // Mock IndexedDB seeded with stale boss-arena:v1 AND corrupt/stale boss-arena:v2
  const idbRecords = new Map([
    ['boss-arena:v1', { key: 'boss-arena:v1', sceneId: 'boss-arena', manifest: staleManifest, blob: new Blob(['v1']), cachedAt: 1 }],
    ['boss-arena:v2', { key: 'boss-arena:v2', sceneId: 'boss-arena', manifest: staleManifest, blob: new Blob(['old']), cachedAt: 2 }],
  ]);
  const prevIdb = globalThis.indexedDB;
  const prevFetch = globalThis.fetch;
  const prevCreateImageBitmap = globalThis.createImageBitmap;
  const fetchedUrls = [];

  try {
    globalThis.indexedDB = {
      open() {
        const req = {};
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: { contains: () => true },
            transaction() {
              const tx = {};
              return Object.assign(tx, {
                objectStore() {
                  return {
                    get(k) {
                      const r = {};
                      queueMicrotask(() => {
                        r.result = idbRecords.get(k);
                        r.onsuccess?.();
                      });
                      return r;
                    },
                    put(rec) {
                      idbRecords.set(rec.key, rec);
                      queueMicrotask(() => tx.oncomplete?.());
                    },
                  };
                },
              });
            },
            close() {},
          };
          req.onsuccess?.();
        });
        return req;
      },
    };
    globalThis.fetch = async (url) => {
      fetchedUrls.push(String(url));
      if (String(url).includes('.json')) {
        return { ok: true, status: 200, text: async () => JSON.stringify(freshManifest) };
      }
      return { ok: true, status: 200, blob: async () => new Blob(['webp-v2']) };
    };
    globalThis.createImageBitmap = async () => ({ width: 1024, height: 1024, close() {} });

    const cache = new AtlasCache({ baseUrl: 'https://cdn.example.test/atlases' });
    const loaded = await cache.loadAtlas('boss-arena');
    assert.equal(loaded.source, 'network');
    assert.equal(loaded.manifest.version, 2);
    assert.ok(loaded.manifest.frames.backdrop_cavern);
    assert.ok(loaded.manifest.frames.hero_magic_idle_0);
    assert.deepEqual(fetchedUrls, [
      'https://cdn.example.test/atlases/boss-arena.json?v=2',
      'https://cdn.example.test/atlases/boss-arena.webp?v=2',
    ]);
    assert.equal(idbRecords.get('boss-arena:v2')?.manifest.version, 2);

    // Second AtlasCache instance should now hit IDB cleanly on boss-arena:v2
    const cache2 = new AtlasCache({ baseUrl: 'https://cdn.example.test/atlases' });
    const loaded2 = await cache2.loadAtlas('boss-arena');
    assert.equal(loaded2.source, 'idb');
    assert.equal(cache2.getDiagnostics().idbHits, 1);
  } finally {
    globalThis.indexedDB = prevIdb;
    globalThis.fetch = prevFetch;
    globalThis.createImageBitmap = prevCreateImageBitmap;
  }
});

test('Hotfix v0.6.1 Fix 2: React 18 Fiber (_reactRootContainer.current) 3 Nature Mages & real-time counter deltas', () => {
  assert.equal(
    classifyCombatStyleFromStats({
      combatStyleHrids: ['/combat_styles/magic'],
      damageType: '/damage_types/nature',
    }),
    'magic_nature',
  );
  assert.equal(
    classifyCombatStyleFromStats({
      combatStyleHrids: ['/combat_styles/magic'],
      damageType: '/damage_types/fire',
    }),
    'magic_fire',
  );
  assert.equal(
    classifyCombatStyleFromStats({
      combatStyleHrids: ['/combat_styles/magic'],
      damageType: '/damage_types/water',
    }),
    'magic_water',
  );
  assert.equal(
    classifyCombatStyleFromStats({ combatStyleHrids: ['/combat_styles/ranged'] }),
    'ranged',
  );

  const makeLiveBattleProps = (tick) => ({
    players: [
      {
        name: 'adiudiu',
        currentHitpoints: tick === 0 ? 1080 : 1056,
        maxHitpoints: 1543,
        currentManapoints: 683,
        maxManapoints: 1595,
        combatDetails: {
          combatStats: {
            combatStyleHrids: ['/combat_styles/magic'],
            damageType: '/damage_types/nature',
            attackInterval: 3365708241,
          },
        },
        preparingAbilityHrid: '/abilities/entangle',
        isPreparingAutoAttack: false,
        attackAttemptCounter: 4628 + tick,
        damageSplatCounter: 2032 + tick,
        criticalDamageSplatCounter: 0,
      },
      {
        name: 'erdols',
        currentHitpoints: 1400,
        maxHitpoints: 1500,
        currentManapoints: 900,
        maxManapoints: 1400,
        combatDetails: {
          combatStats: {
            combatStyleHrids: ['/combat_styles/magic'],
            damageType: '/damage_types/nature',
          },
        },
        preparingAbilityHrid: '',
        isPreparingAutoAttack: true,
        attackAttemptCounter: 3100 + tick,
        damageSplatCounter: 1200,
        criticalDamageSplatCounter: 0,
      },
      {
        name: 'ShrimpPaste',
        currentHitpoints: 1480,
        maxHitpoints: 1600,
        currentManapoints: 1020,
        maxManapoints: 1500,
        combatDetails: {
          combatStats: {
            combatStyleHrids: ['/combat_styles/magic'],
            damageType: '/damage_types/nature',
          },
        },
        preparingAbilityHrid: '/abilities/heal',
        isPreparingAutoAttack: false,
        attackAttemptCounter: 2900,
        damageSplatCounter: 980,
        criticalDamageSplatCounter: 0,
      },
    ],
    monsters: [
      {
        name: 'Granite Golem',
        hrid: '/monsters/granite_golem',
        currentHitpoints: tick === 0 ? 675 : 210,
        maxHitpoints: 5850,
        preparingAbilityHrid: '',
        isPreparingAutoAttack: true,
        attackAttemptCounter: 9,
        damageSplatCounter: 25 + tick,
        criticalDamageSplatCounter: 23 + tick,
      },
    ],
  });

  const battleFiber = { memoizedProps: makeLiveBattleProps(0), child: null, sibling: null };
  const reactRootEl = {
    _reactRootContainer: {
      current: {
        child: {
          sibling: battleFiber,
          child: null,
        },
        sibling: null,
      },
    },
    getAttribute: () => null,
    textContent: '',
  };

  // Verify direct findLiveBattleFiberProps BFS
  const hit = findLiveBattleFiberProps(reactRootEl);
  assert.ok(hit);
  assert.equal(hit.props.players.length, 3);
  assert.equal(hit.props.monsters.length, 1);

  // Verify through MwiStateMirror with double-buffered fiber.alternate update
  const mockRoot = {
    querySelector(sel) {
      if (sel === '#root') return reactRootEl;
      return null;
    },
    querySelectorAll: () => [],
  };

  const mirror = new MwiStateMirror({ root: mockRoot });
  const s0 = mirror.pollOnce();
  assert.equal(s0.zone, 'combat');
  assert.equal(s0.combat.allies.length, 3);
  for (const ally of s0.combat.allies) {
    assert.equal(ally.combatStyle, 'magic_nature', `Expected ${ally.name} to be magic_nature`);
    assert.equal(getHeroSpritePrefixForStyle(ally.combatStyle), 'hero_magic');
  }
  assert.equal(s0.combat.allies[0].castingAbilityName, 'entangle');

  // React 18 commits next frame into fiber.alternate
  battleFiber.alternate = { memoizedProps: makeLiveBattleProps(1), child: null, sibling: null };
  const s1 = mirror.pollOnce();
  const kinds = s1.combat.actionEvents.map((e) => e.kind);
  assert.ok(kinds.includes('ability_cast'), `Expected ability_cast in ${JSON.stringify(kinds)}`);
  assert.ok(kinds.includes('auto_attack'), `Expected auto_attack in ${JSON.stringify(kinds)}`);
  assert.ok(kinds.includes('damage'), `Expected damage in ${JSON.stringify(kinds)}`);
  assert.ok(kinds.includes('crit'), `Expected crit in ${JSON.stringify(kinds)}`);

  const entangleEv = s1.combat.actionEvents.find((e) => e.kind === 'ability_cast');
  assert.equal(entangleEv?.abilityName, 'entangle');
  const critEv = s1.combat.actionEvents.find((e) => e.kind === 'crit');
  assert.equal(critEv?.amount, 465);
  assert.equal(critEv?.isCrit, true);
});

test('Hotfix v0.6.1 Fix 3: Real MWI DOM ProgressBar_text (缠绕, 快速治疗术) & CombatUnit_splat extraction + sticky style', () => {
  const makeEl = ({ cls = '', text = '', attrs = {}, children = [] } = {}) => ({
    className: cls,
    textContent: text,
    style: {},
    offsetParent: {},
    getAttribute: (k) => (k === 'class' ? cls : (attrs[k] ?? null)),
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] ?? null;
    },
    querySelectorAll(sel) {
      const m = sel.match(/\[class\*="([^"]+)"\]/g);
      const tokens = m ? m.map((s) => s.slice(9, -2)) : [];
      const out = [];
      const walk = (node) => {
        for (const c of node.children ?? []) {
          if (tokens.length > 0 && tokens.every((t) => (c.className ?? '').includes(t))) {
            out.push(c);
          }
          walk(c);
        }
      };
      walk({ children });
      return out;
    },
    children,
  });

  let ally0Cast = '缠绕';
  let ally1Cast = '快速治疗术';
  let showSplats = true;

  const buildUnit = (name, hpText, getCast, splats) =>
    makeEl({
      cls: 'CombatUnit_combatUnit__abc',
      children: [
        makeEl({ cls: 'CombatUnit_name__abc', text: name }),
        makeEl({ cls: 'HitpointsBar_hp__abc', text: hpText }),
        makeEl({
          cls: 'ProgressBar_progressBar__abc',
          children: [makeEl({ cls: 'ProgressBar_text__abc', text: getCast() })],
        }),
        makeEl({
          cls: 'CombatUnit_splatsContainer__abc',
          children: showSplats ? splats : [],
        }),
      ],
    });

  const buildRoot = () => {
    const playersArea = makeEl({
      cls: 'BattlePanel_playersArea__abc',
      children: [
        buildUnit('adiudiu', '1080/1543', () => ally0Cast, [
          makeEl({ cls: 'CombatUnit_splat__x CombatUnit_damage__x', text: '24' }),
        ]),
        buildUnit('erdols', '1400/1500', () => ally1Cast, [
          makeEl({ cls: 'CombatUnit_splat__x CombatUnit_heal__x', text: '111' }),
        ]),
      ],
    });
    const monstersArea = makeEl({
      cls: 'BattlePanel_monstersArea__abc',
      children: [
        buildUnit('花岗岩魔像', '3200/5850', () => '自动攻击', [
          makeEl({ cls: 'CombatUnit_splat__x CombatUnit_damage__x', text: '318' }),
        ]),
      ],
    });
    const battlePanel = makeEl({
      cls: 'BattlePanel_battleArea__abc',
      children: [playersArea, monstersArea],
    });
    return makeEl({ cls: 'root', children: [battlePanel] });
  };

  // Direct readUnitDomSplats check
  const sampleUnit = buildUnit('adiudiu', '1080/1543', () => '缠绕', [
    makeEl({ cls: 'CombatUnit_splat__x CombatUnit_damage__x', text: '24' }),
    makeEl({ cls: 'CombatUnit_splat__x CombatUnit_heal__x', text: '22' }),
    makeEl({ cls: 'CombatUnit_splat__x CombatUnit_miss__x', text: '0' }),
  ]);
  assert.deepEqual(readUnitDomSplats(sampleUnit), [
    { kind: 'damage', amount: 24 },
    { kind: 'heal', amount: 22 },
    { kind: 'miss', amount: 0 },
  ]);

  let currentRoot = buildRoot();
  const proxyRoot = {
    querySelector: (s) => currentRoot.querySelector(s),
    querySelectorAll: (s) => currentRoot.querySelectorAll(s),
  };

  const mirror = new MwiStateMirror({ root: proxyRoot });
  const snap1 = mirror.pollOnce();
  assert.equal(snap1.zone, 'combat');
  assert.equal(snap1.combat.allies[0].castingAbilityName, '缠绕');
  assert.equal(snap1.combat.allies[0].combatStyle, 'magic_nature');
  assert.equal(snap1.combat.allies[1].castingAbilityName, '快速治疗术');
  assert.equal(snap1.combat.allies[1].combatStyle, 'magic_nature');
  assert.ok(snap1.combat.actionEvents.some((e) => e.kind === 'damage' && e.amount === 24));
  assert.ok(snap1.combat.actionEvents.some((e) => e.kind === 'heal' && e.amount === 111));
  assert.ok(snap1.combat.actionEvents.some((e) => e.kind === 'damage' && e.amount === 318));

  // Switch both allies to 自动攻击 -> sticky magic_nature style must be preserved!
  ally0Cast = '自动攻击';
  ally1Cast = '自动攻击';
  showSplats = false;
  currentRoot = buildRoot();
  const snap2 = mirror.pollOnce();
  assert.equal(snap2.combat.allies[0].castingAbilityName, '自动攻击');
  assert.equal(snap2.combat.allies[0].combatStyle, 'magic_nature');
  assert.equal(snap2.combat.allies[1].combatStyle, 'magic_nature');
});

test('v0.13.1 Combat HUD: ALL unit HP, MP & cast bars render cleanly below each actor foot Y (barY > actorFootY)', () => {
  // 1. Verify layout helper across all 1v1..5v5 formations and bottom clamping
  for (let count = 1; count <= 5; count++) {
    for (const side of ['ally', 'enemy']) {
      for (const slot of computeFormationSlots(count, side)) {
        const layout = computeCombatUnitBarLayout(slot);
        assert.equal(layout.width, COMBAT_UNIT_BAR_WIDTH);
        assert.equal(layout.x, Math.round(slot.x - COMBAT_UNIT_BAR_WIDTH / 2));
        assert.equal(layout.barY, Math.round(slot.y + 4));
        assert.ok(
          layout.barY > slot.y,
          `Expected ${side} barY (${layout.barY}) > actorFootY (${slot.y})`,
        );
        assert.ok(layout.barY <= 260, `Expected barY (${layout.barY}) clamped <= LOGICAL_HEIGHT - 10`);
        assert.equal(layout.hpY, layout.barY);
        assert.ok(layout.mpY > layout.hpY, 'MP bar must sit below HP bar');
        assert.ok(layout.castY > layout.mpY, 'Cast bar must stack cleanly below MP bar');
      }
    }
  }
  // Verify clamping near bottom edge
  const clamped = computeCombatUnitBarLayout({ x: 240, y: 266 });
  assert.equal(clamped.barY, 260);
  assert.equal(clamped.castY + 2, 270);

  // 2. Render BossArenaScene with a recording mock batcher and verify actual drawRect calls
  const rects = [];
  const mockBatcher = {
    drawSprite() {},
    drawRect(x, y, w, h, r, g, b, a) {
      rects.push({ x, y, w, h, r, g, b, a });
    },
    drawArenaShaderFx() {},
    flushAlpha() {},
    flushAdditive() {},
    flushItems() {},
    getActiveTexture() {
      return null;
    },
    bindAtlas() {},
  };

  const allies = [
    {
      id: 'ally_0',
      name: 'HeroOne',
      isAlly: true,
      hp: 1800,
      maxHp: 2000,
      mp: 900,
      maxMp: 1200,
      alive: true,
      monsterId: null,
      combatStyle: 'slash',
      weaponTier: 'radiant',
      castingAbilityName: '缠绕',
      castProgress: 0.65,
      castSeq: 1,
    },
    {
      id: 'ally_1',
      name: 'HeroTwo',
      isAlly: true,
      hp: 1400,
      maxHp: 2000,
      mp: 600,
      maxMp: 1000,
      alive: true,
      monsterId: null,
      combatStyle: 'magic_nature',
      weaponTier: 'celestial',
      castingAbilityName: null,
      castProgress: 0,
      castSeq: 0,
    },
  ];
  const enemies = [
    {
      id: 'enemy_0',
      name: 'Granite Golem',
      isAlly: false,
      hp: 3200,
      maxHp: 5000,
      mp: 500,
      maxMp: 1000,
      alive: true,
      monsterId: 'granite_golem',
      combatStyle: 'smash',
      weaponTier: 'novice',
      castingAbilityName: '地震',
      castProgress: 0.5,
      castSeq: 1,
    },
  ];

  const scene = new BossArenaScene();
  const combatState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/golem_cave',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      combatZoneId: 'golem_cave',
      allies,
      enemies,
    },
  };
  scene.render(mockBatcher, null, combatState);

  const allySlots = computeFormationSlots(allies.length, 'ally');
  const enemySlots = computeFormationSlots(enemies.length, 'enemy');
  const unitPairs = [
    ...allies.map((actor, i) => ({ actor, slot: allySlots[i] })),
    ...enemies.map((actor, i) => ({ actor, slot: enemySlots[i] })),
  ];

  for (const { actor, slot } of unitPairs) {
    const expectedX = Math.round(slot.x - COMBAT_UNIT_BAR_WIDTH / 2);
    const expectedBarY = Math.round(slot.y + 4);

    // HP track (w=36, h=4) rendered below actor's feet
    const hpTrack = rects.find(
      (rc) => rc.x === expectedX && rc.w === COMBAT_UNIT_BAR_WIDTH && rc.h === 4 && rc.y === expectedBarY,
    );
    assert.ok(hpTrack, `Expected HP bar track for ${actor.id} at (${expectedX}, ${expectedBarY})`);
    assert.ok(hpTrack.y > slot.y, `Expected HP bar y (${hpTrack.y}) > actorFootY (${slot.y})`);

    // MP track (w=36, h=2) rendered below HP bar
    const mpTrack = rects.find(
      (rc) => rc.x === expectedX && rc.w === COMBAT_UNIT_BAR_WIDTH && rc.h === 2 && rc.y === expectedBarY + 5,
    );
    assert.ok(mpTrack, `Expected MP bar track for ${actor.id} at (${expectedX}, ${expectedBarY + 5})`);
    assert.ok(mpTrack.y > hpTrack.y, `Expected MP bar y (${mpTrack.y}) > HP bar y (${hpTrack.y})`);

    // No overhead HP bar at old slot.y - 53
    const oldOverhead = rects.find(
      (rc) => rc.x === expectedX && rc.w === COMBAT_UNIT_BAR_WIDTH && rc.y === Math.round(slot.y - 53),
    );
    assert.equal(oldOverhead, undefined, `Actor ${actor.id} must NOT render overhead bar at y=${slot.y - 53}`);

    // If casting, cast bar must stack below MP bar
    if (actor.castingAbilityName && actor.castProgress > 0.02) {
      const castTrack = rects.find(
        (rc) => rc.x === expectedX && rc.w === COMBAT_UNIT_BAR_WIDTH && rc.h === 2 && rc.y === expectedBarY + 8,
      );
      assert.ok(castTrack, `Expected cast bar for ${actor.id} at (${expectedX}, ${expectedBarY + 8})`);
      assert.ok(castTrack.y > mpTrack.y, `Expected cast bar y (${castTrack.y}) > MP bar y (${mpTrack.y})`);
    }
  }
});
