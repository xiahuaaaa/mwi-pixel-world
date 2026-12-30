import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  ATLAS_REQUIRED_FRAMES,
  ATLAS_SCHEMA_VERSIONS,
  isManifestCompatible,
} from '../src/assets/atlas-cache.ts';
import { ITEM_CELL_SIZE, ItemPixelAtlas } from '../src/assets/item-pixel-atlas.ts';
import { INITIAL_MIRROR_STATE, parseCharacterEquipmentMap } from '../src/core/state-mirror.ts';
import {
  computeThreeStopColorRamp,
  inferTorsoArchetype,
  renderPaperDollHero,
} from '../src/scenes/paper-doll.ts';
import {
  computeActionCycle,
  resolveSkillChoreography,
  sampleChoreographyPose,
} from '../src/scenes/skilling-choreography.ts';
import { IndoorWorkshopScene, WORKSHOP_VARIANTS } from '../src/scenes/indoor-workshop.ts';

test('v0.13.0 Gate 1: Pre-baked 48x64 hero-paperdoll.webp & .json exist, contain all 33 keyframes & stay < 80 KB', () => {
  const webpPath = resolve(process.cwd(), 'assets/atlases/hero-paperdoll.webp');
  const jsonPath = resolve(process.cwd(), 'assets/atlases/hero-paperdoll.json');
  assert.equal(existsSync(webpPath), true, 'assets/atlases/hero-paperdoll.webp must exist');
  assert.equal(existsSync(jsonPath), true, 'assets/atlases/hero-paperdoll.json must exist');

  const webpBytes = statSync(webpPath).size;
  assert.ok(
    webpBytes > 512 && webpBytes < 80 * 1024,
    `Expected hero-paperdoll.webp < 80 KB, got ${(webpBytes / 1024).toFixed(1)} KB`,
  );

  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  assert.equal(manifest.id, 'hero-paperdoll');
  assert.equal(manifest.version, 1);
  assert.equal(ATLAS_SCHEMA_VERSIONS['hero-paperdoll'], 1);
  assert.equal(isManifestCompatible('hero-paperdoll', manifest), true);
  assert.ok((ATLAS_REQUIRED_FRAMES['hero-paperdoll']?.length ?? 0) >= 10);

  const animatedPrefixes = [
    'hero_base',
    'layer_cape',
    'layer_legs',
    'layer_feet',
    'layer_torso_plate',
    'layer_torso_robe',
    'layer_hands',
  ];
  for (const prefix of animatedPrefixes) {
    for (let f = 0; f < 4; f++) {
      const name = `${prefix}_f${f}`;
      const frame = manifest.frames[name];
      assert.ok(frame, `Missing frame "${name}" in hero-paperdoll.json`);
      assert.equal(frame.w, 48, `Expected ${name}.w === 48`);
      assert.equal(frame.h, 64, `Expected ${name}.h === 64`);
    }
  }

  for (const arch of ['helm', 'hood', 'chef', 'crown', 'hat']) {
    const name = `layer_head_${arch}`;
    const frame = manifest.frames[name];
    assert.ok(frame, `Missing head archetype frame "${name}"`);
    assert.equal(frame.w, 48);
    assert.equal(frame.h, 64);
  }
});

test('v0.13.0 Gate 2: indoor-workshop atlas cache version bumped to 4 with all 5+ upgraded station frames', () => {
  const jsonPath = resolve(process.cwd(), 'assets/atlases/indoor-workshop.json');
  const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
  assert.equal(manifest.version, 4, 'indoor-workshop.json version must be 4');
  assert.equal(ATLAS_SCHEMA_VERSIONS['indoor-workshop'], 4);
  assert.equal(isManifestCompatible('indoor-workshop', manifest), true);
  // Stale v3 IDB cache records MUST be rejected
  assert.equal(isManifestCompatible('indoor-workshop', { ...manifest, version: 3 }), false);

  for (const station of [
    'station_brewing',
    'station_cooking',
    'station_tailoring',
    'station_crafting',
    'station_cheesesmithing',
    'station_cheese_press',
  ]) {
    const frame = manifest.frames[station];
    assert.ok(frame, `Missing upgraded station frame "${station}"`);
    assert.ok(frame.w >= 108 && frame.h >= 82, `Expected rich v4 station dimensions for ${station}`);
  }

  // Every workshop variant has a dedicated grounded stationItemAnchor
  for (const zone of ['brewing', 'cooking', 'tailoring', 'crafting', 'cheesesmithing']) {
    assert.equal(WORKSHOP_VARIANTS[zone].stationItemAnchor.length, 2);
  }
});

test('v0.13.0 Gate 3: Skill choreography resolver maps brewing->pour_stir (NOT strike_forge) & all 5+ distinct choreographies', () => {
  assert.equal(resolveSkillChoreography('brewing'), 'pour_stir');
  assert.notEqual(resolveSkillChoreography('brewing'), 'strike_forge');
  assert.equal(resolveSkillChoreography('alchemy'), 'pour_stir');
  assert.equal(resolveSkillChoreography('cooking'), 'toss_cook');
  assert.equal(resolveSkillChoreography('tailoring'), 'weave_stitch');
  assert.equal(resolveSkillChoreography('crafting'), 'carve_craft');
  assert.equal(resolveSkillChoreography('enhancing'), 'channel_cast');
  assert.equal(resolveSkillChoreography('cheesesmithing', { isCheesePress: false }), 'strike_forge');
  assert.equal(resolveSkillChoreography('cheesesmithing', { isCheesePress: true }), 'press_cheese');
  assert.equal(resolveSkillChoreography('woodcutting'), 'strike_forge');
  assert.equal(resolveSkillChoreography('combat'), 'strike_forge');
  assert.equal(resolveSkillChoreography('idle'), 'idle');

  // Verify brewing pour_stir disables prop shake & impact sparks, while strike_forge enables both
  const cycle = computeActionCycle(0.5, 1.2, 0, true);
  const brewPose = sampleChoreographyPose('pour_stir', 1.2, cycle, true);
  assert.equal(brewPose.allowPropShake, false);
  assert.equal(brewPose.allowImpactSparks, false);

  const forgePose = sampleChoreographyPose('strike_forge', 1.2, cycle, true);
  assert.equal(forgePose.allowPropShake, true);
  assert.equal(forgePose.allowImpactSparks, true);
});

test('v0.13.0 Gate 4: 3-Stop Color-Ramp helper produces cool-shifted shadow, primary mid, and warm-shifted highlight tuples', () => {
  const pal = {
    primary: [0.5, 0.5, 0.5],
    highlight: [0.75, 0.75, 0.75],
    shadow: [0.25, 0.25, 0.25],
  };
  const ramp = computeThreeStopColorRamp(pal);

  // Mid preserves primary
  assert.deepEqual(ramp.mid, [0.5, 0.5, 0.5]);

  // Shadow is darker than mid AND cool-shifted (blue ratio > red ratio)
  assert.ok(ramp.shadow[0] < ramp.mid[0] && ramp.shadow[1] < ramp.mid[1]);
  assert.ok(
    ramp.shadow[2] > ramp.shadow[0],
    `Expected cool-shifted shadow (B > R), got ${JSON.stringify(ramp.shadow)}`,
  );

  // Highlight is brighter than mid AND warm-shifted (red >= blue)
  assert.ok(ramp.highlight[0] > ramp.mid[0] && ramp.highlight[1] > ramp.mid[1]);
  assert.ok(
    ramp.highlight[0] >= ramp.highlight[2],
    `Expected warm-shifted highlight (R >= B), got ${JSON.stringify(ramp.highlight)}`,
  );

  // Torso archetype inference
  assert.equal(inferTorsoArchetype('/items/holy_platebody'), 'plate');
  assert.equal(inferTorsoArchetype('/items/celestial_robe_top'), 'robe');
  assert.equal(inferTorsoArchetype('/items/chef_apron'), 'robe');
});

test('v0.13.0 Gate 5: Paper-Doll renders ONLY pre-baked 48x64 sprite layers (ZERO body drawRects) when hero-paperdoll atlas is ready', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/hero-paperdoll.json'), 'utf8'),
  );
  const pdBinding = {
    atlas: { sceneId: 'hero-paperdoll', manifest, image: {}, source: 'memory' },
    texture: { id: 'pd-tex' },
  };
  const eq = parseCharacterEquipmentMap({
    '/item_locations/back': { itemHrid: '/items/royal_cloak', enhancementLevel: 10 },
    '/item_locations/head': { itemHrid: '/items/celestial_crown', enhancementLevel: 12 },
    '/item_locations/body': { itemHrid: '/items/celestial_robe_top', enhancementLevel: 14 },
    '/item_locations/legs': { itemHrid: '/items/holy_platelegs', enhancementLevel: 10 },
    '/item_locations/hands': { itemHrid: '/items/holy_gauntlets', enhancementLevel: 10 },
    '/item_locations/feet': { itemHrid: '/items/holy_boots', enhancementLevel: 10 },
    '/item_locations/brewing_tool': { itemHrid: '/items/celestial_pot', enhancementLevel: 12 },
  });

  const itemAtlas = new ItemPixelAtlas();
  const sampleBuf = new Uint8ClampedArray(ITEM_CELL_SIZE * ITEM_CELL_SIZE * 4);
  for (let i = 0; i < sampleBuf.length; i += 4) {
    sampleBuf[i] = 64;
    sampleBuf[i + 1] = 200;
    sampleBuf[i + 2] = 160;
    sampleBuf[i + 3] = 255;
  }
  itemAtlas.putPixelizedItem('/items/celestial_pot', sampleBuf);
  itemAtlas.putPixelizedItem('/items/super_brewing_tea', sampleBuf);

  const pdCalls = [];
  const nonAdditiveRects = [];
  const itemCalls = [];
  const mockBatcher = {
    drawPaperDollLayer(o) { pdCalls.push(o); },
    drawRect(...args) {
      if (args[8] !== true) nonAdditiveRects.push(args);
    },
    drawItemSprite(o) { itemCalls.push(o); },
    drawSprite() {},
    flushAlpha() {},
    flushAdditive() {},
    flushItems() {},
    drawArenaShaderFx() {},
  };

  const ok = renderPaperDollHero(mockBatcher, {
    x: 200,
    y: 212,
    elapsed: 1.4,
    equipment: eq,
    itemAtlas,
    paperDollAtlas: pdBinding,
    choreography: 'pour_stir',
    activeToolHrid: '/items/celestial_pot',
    isActing: true,
  });
  assert.equal(ok, true);
  assert.equal(nonAdditiveRects.length, 0, 'Must emit ZERO non-additive drawRect boxes when hero-paperdoll atlas is loaded');
  assert.equal(pdCalls.length, 7, 'Expected 7 pre-baked Paper-Doll sprite layers (cape, base, legs, feet, robe, hands, crown)');
  assert.ok(pdCalls[0].frame.startsWith('layer_cape_f'));
  assert.ok(pdCalls[1].frame.startsWith('hero_base_f'));
  assert.equal(pdCalls[1].colorRamp, null, 'hero_base must render full-color without grayscale color-ramp override');
  assert.ok(pdCalls[4].frame.startsWith('layer_torso_robe_f'));
  assert.ok(pdCalls[4].colorRamp !== null, 'Equipment layers must use 3-Stop Color-Ramp shading');
  assert.equal(pdCalls[6].frame, 'layer_head_crown');
  assert.equal(itemCalls.length, 1);
  assert.equal(itemCalls[0].slot.slug, 'celestial_pot');

  // Verify brewing scene emits rising steam/jade wisps and renders target tea on wooden serving tray
  const brewing = new IndoorWorkshopScene('brewing');
  const brewState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'brewing',
    actionHrid: '/actions/brewing/super_brewing_tea',
    progress: 0.55,
    equipment: eq,
    skilling: {
      ...INITIAL_MIRROR_STATE.skilling,
      actionHrid: '/actions/brewing/super_brewing_tea',
      targetSlug: 'super_brewing_tea',
      targetItemHrid: '/items/super_brewing_tea',
      activeToolHrid: '/items/celestial_pot',
    },
  };
  pdCalls.length = 0;
  itemCalls.length = 0;
  brewing.enter(brewState);
  brewing.render(mockBatcher, null, brewState, null, null, { itemAtlas, paperDollAtlas: pdBinding });
  assert.equal(pdCalls.length, 7);
  assert.ok(itemCalls.some((it) => it.slot.slug === 'super_brewing_tea'));
  assert.ok(itemCalls.some((it) => it.slot.slug === 'celestial_pot'));
});
