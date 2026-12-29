import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  INITIAL_MIRROR_STATE,
  classifyActionCategory,
  classifyCombatStyle,
  classifyCombatZone,
  extractGameCoreState,
  normalizeMonsterId,
} from '../src/core/state-mirror.ts';
import {
  ALL_COMBAT_STYLES,
  BossArenaScene,
  buildActorUiExclusionBoxes,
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

test('All 17 MWI combat zones (12 normal + 5 dungeons) classify 1:1 to combat & combatZoneId (EN, CN, HRID)', () => {
  assert.equal(ALL_COMBAT_ZONES.length, 17);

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

test('105-monster pixel atlas: assets/atlases/monsters.json contains all 105 canonical monsters with grounded anchors', () => {
  const manifestPath = resolve(process.cwd(), 'assets/atlases/monsters.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.id, 'monsters');
  assert.equal(manifest.logicalWidth, 480);
  assert.equal(manifest.logicalHeight, 270);
  assert.equal(manifest.monsterCount, 105);

  const monsterKeys = Object.keys(manifest.frames).filter((k) => k !== 'white_px');
  assert.equal(monsterKeys.length, 105, `Expected 105 monster frames, got ${monsterKeys.length}`);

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
