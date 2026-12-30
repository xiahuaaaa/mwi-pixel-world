import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALPHA_THRESHOLD,
  ITEM_ATLAS_CAPACITY,
  ITEM_ATLAS_COLS,
  ITEM_ATLAS_SIZE,
  ITEM_CELL_SIZE,
  OUTLINE_RGBA,
  ItemAtlasLru,
  ItemPixelAtlas,
  discoverItemsSpriteUrl,
  extractDominantPalette,
  extractSvgSymbols,
  normalizeItemSlug,
  pixelizeRgbaBuffer,
} from '../src/assets/item-pixel-atlas.ts';
import {
  INITIAL_MIRROR_STATE,
  extractGameCoreState,
  parseCharacterEquipmentMap,
  resolveTargetItemHrid,
  selectActiveSkillingTool,
} from '../src/core/state-mirror.ts';
import {
  PAPER_DOLL_LAYER_ORDER,
  buildPaperDollLayers,
  hasPaperDollEquipment,
  inferHeadArchetype,
  renderPaperDollHero,
  resolveEnhancementAuraTier,
} from '../src/scenes/paper-doll.ts';
import { IndoorWorkshopScene } from '../src/scenes/indoor-workshop.ts';
import { ArcaneSanctuaryScene } from '../src/scenes/arcane-sanctuary.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';

test('v0.12.0 Gate 1: SVG sprite URL discovery (no hardcoded hash) & <symbol> extraction', () => {
  const mockRoot = {
    querySelectorAll(sel) {
      assert.equal(sel, 'svg use');
      return [
        { getAttribute: (k) => (k === 'href' ? '/static/media/misc_sprite.1111aaaa.svg#coin' : null) },
        { getAttribute: (k) => (k === 'href' ? '/static/media/items_sprite.9f8e7d6c.svg#cheese_sword' : null) },
      ];
    },
  };
  assert.equal(discoverItemsSpriteUrl(mockRoot), '/static/media/items_sprite.9f8e7d6c.svg');

  // Supports xlink:href fallback too
  const mockXlinkRoot = {
    querySelectorAll() {
      return [
        { getAttribute: (k) => (k === 'xlink:href' ? '/static/media/items_sprite.deadbeef.svg#holy_cheese' : null) },
      ];
    },
  };
  assert.equal(discoverItemsSpriteUrl(mockXlinkRoot), '/static/media/items_sprite.deadbeef.svg');

  const sampleSvg = `
    <svg xmlns="http://www.w3.org/2000/svg">
      <symbol id="celestial_brush" viewBox="0 0 40 40"><path d="M2 2h36v36H2z" fill="#38bdf8"/></symbol>
      <symbol id="holy_platebody_refined" viewBox="0 0 32 32"><rect width="32" height="32" fill="#facc15"/></symbol>
      <symbol id="birch_log"><circle cx="20" cy="20" r="10" fill="#a16207"/></symbol>
    </svg>
  `;
  const symbols = extractSvgSymbols(sampleSvg);
  assert.equal(symbols.size, 3);
  assert.equal(symbols.get('celestial_brush')?.viewBox, '0 0 40 40');
  assert.ok(symbols.get('celestial_brush')?.innerHTML.includes('#38bdf8'));
  assert.equal(symbols.get('holy_platebody_refined')?.viewBox, '0 0 32 32');
  assert.equal(symbols.get('birch_log')?.viewBox, '0 0 40 40');
  assert.equal(normalizeItemSlug('/items/holy_platebody_refined::+14'), 'holy_platebody_refined');
});

test('v0.12.0 Gate 2: Hi-Bit pixelization (alpha threshold, 2x2 Bayer dither, 1px #101322 outline) & auto palette extraction', () => {
  const w = 8;
  const h = 8;
  const raw = new Uint8ClampedArray(w * h * 4);

  // Semi-transparent fringe pixel below ALPHA_THRESHOLD (110) -> must be dropped (alpha = 0)
  const fringeIdx = (0 * w + 0) * 4;
  raw[fringeIdx] = 255;
  raw[fringeIdx + 1] = 0;
  raw[fringeIdx + 2] = 0;
  raw[fringeIdx + 3] = ALPHA_THRESHOLD - 1;

  // Solid 4x4 emerald block in center (x=2..5, y=2..5) with gradient to exercise 2x2 Bayer dithering
  for (let y = 2; y <= 5; y++) {
    for (let x = 2; x <= 5; x++) {
      const i = (y * w + x) * 4;
      raw[i] = 36;
      raw[i + 1] = 180 + (x - 2) * 3;
      raw[i + 2] = 96;
      raw[i + 3] = 200; // >= 110 -> snapped to 255
    }
  }

  const out = pixelizeRgbaBuffer(raw, w, h);

  // 1. Fringe pixel is completely transparent (no blurry anti-aliased fringe)
  assert.equal(out[fringeIdx + 3], 0);

  // 2. Interior opaque pixels have hard alpha = 255 and quantized channels (multiples of 24 or 255)
  const centerIdx = (3 * w + 3) * 4;
  assert.equal(out[centerIdx + 3], 255);
  assert.equal(out[centerIdx] % 24, 0);

  // 3. 1px dark outline (#101322) placed on 4-neighbors of opaque silhouette (e.g. x=1, y=3 and x=3, y=1)
  for (const [ox, oy] of [[1, 3], [6, 3], [3, 1], [3, 6]]) {
    const oi = (oy * w + ox) * 4;
    assert.deepEqual(
      [out[oi], out[oi + 1], out[oi + 2], out[oi + 3]],
      [...OUTLINE_RGBA],
      `Expected 1px dark outline at (${ox},${oy})`,
    );
  }
  // Diagonal corner (x=1, y=1) is NOT a 4-neighbor -> stays transparent
  assert.equal(out[(1 * w + 1) * 4 + 3], 0);

  // 4. Auto dominant-palette extraction ignores #101322 outline and extracts emerald green
  const pal = extractDominantPalette(out, w, h);
  assert.ok(pal.primary[1] > pal.primary[0] * 2, `Expected green-dominant primary, got ${pal.primary}`);
  assert.ok(pal.highlight[1] >= pal.primary[1]);
  assert.ok(pal.shadow[1] <= pal.primary[1]);
});

test('v0.12.0 Gate 3: Fixed 512x512 (24x24, 441-slot) LRU allocation, eviction, UVs & single-texture WebGL2 upload + gl.deleteTexture', () => {
  assert.equal(ITEM_ATLAS_SIZE, 512);
  assert.equal(ITEM_CELL_SIZE, 24);
  assert.equal(ITEM_ATLAS_COLS, 21);
  assert.equal(ITEM_ATLAS_CAPACITY, 441);

  const lru = new ItemAtlasLru(ITEM_ATLAS_SIZE, ITEM_CELL_SIZE);
  const dummyPal = { primary: [1, 0, 0], highlight: [1, 0.5, 0.5], shadow: [0.5, 0, 0] };

  // Fill all 441 slots
  for (let i = 0; i < ITEM_ATLAS_CAPACITY; i++) {
    const { slot, evictedSlug } = lru.allocate(`item_${i}`, dummyPal);
    assert.equal(evictedSlug, null);
    assert.equal(slot.slotIndex, i);
    const col = i % ITEM_ATLAS_COLS;
    const row = Math.floor(i / ITEM_ATLAS_COLS);
    assert.equal(slot.x, col * ITEM_CELL_SIZE);
    assert.equal(slot.y, row * ITEM_CELL_SIZE);
    assert.ok(Math.abs(slot.u0 - (col * ITEM_CELL_SIZE) / ITEM_ATLAS_SIZE) < 1e-6);
    assert.ok(Math.abs(slot.v1 - ((row + 1) * ITEM_CELL_SIZE) / ITEM_ATLAS_SIZE) < 1e-6);
  }
  assert.equal(lru.size, ITEM_ATLAS_CAPACITY);

  // Touch item_0 so item_1 becomes the least-recently-used entry
  assert.ok(lru.get('item_0'));
  const { slot: newSlot, evictedSlug } = lru.allocate('item_overflow', dummyPal);
  assert.equal(evictedSlug, 'item_1');
  assert.equal(newSlot.slotIndex, 1); // Reused item_1's cell!
  assert.equal(lru.getEvictionCount(), 1);
  assert.equal(lru.size, ITEM_ATLAS_CAPACITY);

  // Verify ONE fixed WebGL2 texture created + texSubImage2D used + gl.deleteTexture on dispose
  let createCalls = 0;
  let texImageCalls = 0;
  let texSubImageCalls = 0;
  let deleteCalls = 0;
  const mockGl = {
    TEXTURE_2D: 0x0de1,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    NEAREST: 0x2600,
    CLAMP_TO_EDGE: 0x812f,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    createTexture: () => {
      createCalls += 1;
      return { id: createCalls };
    },
    bindTexture: () => {},
    texParameteri: () => {},
    texImage2D: () => {
      texImageCalls += 1;
    },
    texSubImage2D: () => {
      texSubImageCalls += 1;
    },
    deleteTexture: () => {
      deleteCalls += 1;
    },
  };

  const atlas = new ItemPixelAtlas();
  const buf = new Uint8ClampedArray(ITEM_CELL_SIZE * ITEM_CELL_SIZE * 4);
  atlas.putPixelizedItem('/items/holy_sword', buf);
  atlas.putPixelizedItem('/items/chef_hat', buf);
  atlas.syncWebGLTexture(mockGl);
  atlas.putPixelizedItem('/items/celestial_hatchet', buf);
  atlas.syncWebGLTexture(mockGl);

  assert.equal(createCalls, 1, 'Must allocate ONE fixed 512x512 texture (never per item)');
  assert.equal(texImageCalls, 1);
  assert.equal(texSubImageCalls, 3, 'Each newly rasterized item uploads via gl.texSubImage2D');

  atlas.dispose(mockGl);
  assert.equal(deleteCalls, 1, 'Must release dynamic atlas texture via gl.deleteTexture on dispose');
  assert.equal(atlas.getDiagnostics().deletedTextureCount, 1);
});

test('v0.12.0 Gate 4: characterItemByLocationMap (Map & Object) 26-slot parsing & active skilling tool selection', () => {
  const locMap = new Map([
    ['/item_locations/back', { itemHrid: '/items/royal_cloak', enhancementLevel: 10 }],
    ['/item_locations/head', { itemHrid: '/items/chef_hat', enhancementLevel: 12 }],
    ['/item_locations/body', { itemHrid: '/items/holy_platebody', enhancementLevel: 14 }],
    ['/item_locations/legs', { itemHrid: '/items/holy_platelegs', enhancementLevel: 11 }],
    ['/item_locations/hands', { itemHrid: '/items/holy_gauntlets', enhancementLevel: 9 }],
    ['/item_locations/feet', { itemHrid: '/items/holy_boots', enhancementLevel: 8 }],
    ['/item_locations/main_hand', { itemHrid: '/items/celestial_sword', enhancementLevel: 16 }],
    ['/item_locations/off_hand', { itemHrid: '/items/celestial_shield', enhancementLevel: 13 }],
    ['/item_locations/milking_tool', { itemHrid: '/items/celestial_brush', enhancementLevel: 10 }],
    ['/item_locations/foraging_tool', { itemHrid: '/items/celestial_shears', enhancementLevel: 10 }],
    ['/item_locations/woodcutting_tool', { itemHrid: '/items/celestial_hatchet', enhancementLevel: 12 }],
    ['/item_locations/cheesesmithing_tool', { itemHrid: '/items/celestial_hammer', enhancementLevel: 11 }],
    ['/item_locations/crafting_tool', { itemHrid: '/items/celestial_chisel', enhancementLevel: 10 }],
    ['/item_locations/tailoring_tool', { itemHrid: '/items/celestial_needle', enhancementLevel: 10 }],
    ['/item_locations/cooking_tool', { itemHrid: '/items/celestial_spatula', enhancementLevel: 10 }],
    ['/item_locations/brewing_tool', { itemHrid: '/items/celestial_pot', enhancementLevel: 10 }],
    ['/item_locations/alchemy_tool', { itemHrid: '/items/celestial_alembic', enhancementLevel: 12 }],
    ['/item_locations/enhancing_tool', { itemHrid: '/items/celestial_enhancer', enhancementLevel: 14 }],
    ['/item_locations/belt', { itemHrid: '/items/champion_belt', enhancementLevel: 8 }],
    ['/item_locations/pouch', { itemHrid: '/items/guzzling_pouch', enhancementLevel: 6 }],
    ['/item_locations/neck', { itemHrid: '/items/necklace_of_efficiency', enhancementLevel: 10 }],
    ['/item_locations/earrings', { itemHrid: '/items/earrings_of_gathering', enhancementLevel: 9 }],
    ['/item_locations/ring', { itemHrid: '/items/ring_of_mastery', enhancementLevel: 11 }],
    ['/item_locations/charm', { itemHrid: '/items/charm_of_skilling', enhancementLevel: 7 }],
    ['/item_locations/trinket', { itemHrid: '/items/trinket_of_fortune', enhancementLevel: 5 }],
  ]);

  const parsedMap = parseCharacterEquipmentMap(locMap);
  assert.equal(Object.keys(parsedMap.slots).length, 25);
  assert.equal(parsedMap.maxEnhancement, 16);
  assert.equal(parsedMap.weaponEnhancement, 16);
  assert.ok(parsedMap.avgEnhancement > 9 && parsedMap.avgEnhancement < 12);

  // Plain object form with nested Map value
  const objForm = {
    '/item_locations/head': new Map([['k1', { itemHrid: '/items/sorcerer_hood', enhancementLevel: 12 }]]),
    '/item_locations/main_hand': { itemHrid: '/items/fire_staff', enhancementLevel: 15 },
    '/item_locations/foraging_tool': { itemHrid: '/items/holy_shears', enhancementLevel: 8 },
  };
  const parsedObj = parseCharacterEquipmentMap(objForm);
  assert.equal(parsedObj.slots.head?.itemHrid, '/items/sorcerer_hood');
  assert.equal(parsedObj.slots.main_hand?.enhancementLevel, 15);
  assert.equal(parsedObj.weaponEnhancement, 15);

  // Verify extractGameCoreState reads characterItemByLocationMap
  const snap = extractGameCoreState({ state: { characterItemByLocationMap: locMap } });
  assert.equal(snap?.equipment?.slots.main_hand?.itemHrid, '/items/celestial_sword');
  assert.equal(snap?.weaponHrid, '/items/celestial_sword');
  assert.equal(snap?.armorHrid, '/items/holy_platebody');

  // Verify active skilling tool selection for all 10 skilling zones + Labyrinth skilling room
  assert.equal(selectActiveSkillingTool('milking', parsedMap), '/items/celestial_brush');
  assert.equal(selectActiveSkillingTool('foraging', parsedMap), '/items/celestial_shears');
  assert.equal(selectActiveSkillingTool('woodcutting', parsedMap), '/items/celestial_hatchet');
  assert.equal(selectActiveSkillingTool('cheesesmithing', parsedMap), '/items/celestial_hammer');
  assert.equal(selectActiveSkillingTool('crafting', parsedMap), '/items/celestial_chisel');
  assert.equal(selectActiveSkillingTool('tailoring', parsedMap), '/items/celestial_needle');
  assert.equal(selectActiveSkillingTool('cooking', parsedMap), '/items/celestial_spatula');
  assert.equal(selectActiveSkillingTool('brewing', parsedMap), '/items/celestial_pot');
  assert.equal(selectActiveSkillingTool('alchemy', parsedMap), '/items/celestial_alembic');
  assert.equal(selectActiveSkillingTool('enhancing', parsedMap), '/items/celestial_enhancer');
  assert.equal(selectActiveSkillingTool('combat', parsedMap), null);
  assert.equal(
    selectActiveSkillingTool('labyrinth', parsedMap, {
      active: true,
      floor: 3,
      roomType: 'skilling',
      skillZone: 'woodcutting',
      monsterId: null,
      monsterName: null,
      monsterLevel: null,
      roomProgress: 0.5,
      remainingSec: 90,
      doubleProgressSeq: 0,
    }),
    '/items/celestial_hatchet',
  );
});

test('v0.12.0 Gate 5: Target item resolution priority (primaryItemHash > actionDetailMaps > fallback slug)', () => {
  const detailMap = {
    '/actions/woodcutting/birch_tree': {
      dropTable: [{ itemHrid: '/items/birch_log' }],
    },
    '/actions/cheesesmithing/holy_sword': {
      outputItems: [{ itemHrid: '/items/holy_sword' }],
    },
  };
  const knownSlugs = new Set(['birch_log', 'cheese', 'holy_sword', 'milk']);

  // Priority 1: primaryItemHash wins over actionDetailMap & actionHrid
  assert.equal(
    resolveTargetItemHrid({
      primaryItemHash: 'char1::/item_locations/inventory::/items/celestial_hatchet::12',
      actionHrid: '/actions/enhancing/enhance',
      actionDetailMap: detailMap,
      knownSlugs,
    }),
    '/items/celestial_hatchet',
  );

  // Priority 2a: actionDetailMap.outputItems[0].itemHrid
  assert.equal(
    resolveTargetItemHrid({
      actionHrid: '/actions/cheesesmithing/holy_sword',
      actionDetailMap: detailMap,
      knownSlugs,
    }),
    '/items/holy_sword',
  );

  // Priority 2b: actionDetailMap.dropTable[0].itemHrid
  assert.equal(
    resolveTargetItemHrid({
      actionHrid: '/actions/woodcutting/birch_tree',
      actionDetailMap: detailMap,
      knownSlugs,
    }),
    '/items/birch_log',
  );

  // Priority 3: Fallback slug derivation matched against known SVG symbol IDs
  assert.equal(
    resolveTargetItemHrid({
      actionHrid: '/actions/woodcutting/birch_tree',
      actionDetailMap: null,
      knownSlugs,
    }),
    '/items/birch_log',
  );
  assert.equal(
    resolveTargetItemHrid({
      actionHrid: '/actions/milking/cow',
      actionDetailMap: null,
      knownSlugs,
    }),
    '/items/milk',
  );
});

test('v0.12.0 Gate 6: Paper-Doll 8-layer Z-order, head archetypes, enhancement aura tiers (+7/+12/+16) & graceful fallback', () => {
  assert.deepEqual(PAPER_DOLL_LAYER_ORDER, [
    'back',
    'base_body',
    'legs',
    'feet',
    'body',
    'hands',
    'head',
    'hand_items',
  ]);

  // Head silhouette archetypes
  assert.equal(inferHeadArchetype('/items/chef_hat'), 'chef');
  assert.equal(inferHeadArchetype('/items/arcane_hood'), 'hood');
  assert.equal(inferHeadArchetype('/items/holy_helmet'), 'helm');
  assert.equal(inferHeadArchetype('/items/celestial_crown'), 'crown');
  assert.equal(inferHeadArchetype('/items/lumberjack_cap'), 'hat');

  // Enhancement aura tier thresholds (+7, +12, +16)
  assert.equal(resolveEnhancementAuraTier(0), 'none');
  assert.equal(resolveEnhancementAuraTier(6), 'none');
  assert.equal(resolveEnhancementAuraTier(7), 'azure');
  assert.equal(resolveEnhancementAuraTier(11), 'azure');
  assert.equal(resolveEnhancementAuraTier(12), 'golden');
  assert.equal(resolveEnhancementAuraTier(15), 'golden');
  assert.equal(resolveEnhancementAuraTier(16), 'prismatic');
  assert.equal(resolveEnhancementAuraTier(20), 'prismatic');

  // Graceful fallback when unequipped
  const mockBatcher = {
    rects: [],
    items: [],
    sprites: [],
    drawRect(...args) { this.rects.push(args); },
    drawItemSprite(o) { this.items.push(o); },
    drawSprite(o) { this.sprites.push(o); },
    flushAlpha() {},
    flushAdditive() {},
    flushItems() {},
    drawArenaShaderFx() {},
  };
  assert.equal(hasPaperDollEquipment(INITIAL_MIRROR_STATE.equipment), false);
  assert.equal(
    renderPaperDollHero(mockBatcher, {
      x: 200,
      y: 200,
      elapsed: 1,
      equipment: INITIAL_MIRROR_STATE.equipment,
      itemAtlas: null,
    }),
    false,
  );

  // Full 8-layer Paper-Doll with equipped wearables, +16 weapon & rasterized item atlas
  const eq = parseCharacterEquipmentMap({
    '/item_locations/back': { itemHrid: '/items/royal_cloak', enhancementLevel: 10 },
    '/item_locations/head': { itemHrid: '/items/chef_hat', enhancementLevel: 12 },
    '/item_locations/body': { itemHrid: '/items/holy_platebody', enhancementLevel: 14 },
    '/item_locations/legs': { itemHrid: '/items/holy_platelegs', enhancementLevel: 10 },
    '/item_locations/hands': { itemHrid: '/items/holy_gauntlets', enhancementLevel: 10 },
    '/item_locations/feet': { itemHrid: '/items/holy_boots', enhancementLevel: 10 },
    '/item_locations/main_hand': { itemHrid: '/items/celestial_sword', enhancementLevel: 16 },
    '/item_locations/off_hand': { itemHrid: '/items/celestial_shield', enhancementLevel: 12 },
    '/item_locations/cheesesmithing_tool': { itemHrid: '/items/celestial_hammer', enhancementLevel: 14 },
  });

  const layers = buildPaperDollLayers(eq, '/items/celestial_hammer');
  assert.equal(layers.length, 8);
  for (let i = 0; i < layers.length; i++) {
    assert.equal(layers[i].zIndex, i);
    assert.equal(layers[i].id, PAPER_DOLL_LAYER_ORDER[i]);
  }
  assert.equal(layers[7].itemHrid, '/items/celestial_hammer');

  const itemAtlas = new ItemPixelAtlas();
  const sampleBuf = new Uint8ClampedArray(ITEM_CELL_SIZE * ITEM_CELL_SIZE * 4);
  for (let i = 0; i < sampleBuf.length; i += 4) {
    sampleBuf[i] = 80;
    sampleBuf[i + 1] = 160;
    sampleBuf[i + 2] = 240;
    sampleBuf[i + 3] = 255;
  }
  itemAtlas.putPixelizedItem('/items/celestial_sword', sampleBuf);
  itemAtlas.putPixelizedItem('/items/celestial_shield', sampleBuf);
  itemAtlas.putPixelizedItem('/items/celestial_hammer', sampleBuf);
  itemAtlas.putPixelizedItem('/items/holy_sword', sampleBuf);

  assert.equal(
    renderPaperDollHero(mockBatcher, {
      x: 200,
      y: 200,
      elapsed: 1.5,
      equipment: eq,
      itemAtlas,
      isActing: true,
      swingPhase: 0.5,
    }),
    true,
  );
  // Both off_hand and main_hand items queued in batched item pass + prismatic aura motes drawn
  assert.equal(mockBatcher.items.length, 2);
  assert.ok(mockBatcher.rects.some((r) => r[8] === true), 'Expected additive enhancement aura motes');

  // Verify workstation item + Paper-Doll integration in IndoorWorkshopScene & ArcaneSanctuaryScene
  const workshop = new IndoorWorkshopScene('cheesesmithing');
  const skState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'cheesesmithing',
    actionHrid: '/actions/cheesesmithing/holy_sword',
    progress: 0.65,
    equipment: eq,
    skilling: {
      ...INITIAL_MIRROR_STATE.skilling,
      actionHrid: '/actions/cheesesmithing/holy_sword',
      targetSlug: 'holy_sword',
      targetItemHrid: '/items/holy_sword',
      activeToolHrid: '/items/celestial_hammer',
    },
  };
  mockBatcher.items.length = 0;
  workshop.enter(skState);
  workshop.render(mockBatcher, null, skState, null, null, { itemAtlas });
  assert.ok(
    mockBatcher.items.some((it) => it.slot.slug === 'holy_sword'),
    'Workshop must render real pixelized targetItemHrid on anvil',
  );
  assert.ok(
    mockBatcher.items.some((it) => it.slot.slug === 'celestial_hammer'),
    'Workshop Paper-Doll hero must hold active skilling tool',
  );

  // Enhancing scene renders targetItemHrid levitating over altar
  const enhancing = new ArcaneSanctuaryScene('enhancing');
  const enhState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'enhancing',
    actionHrid: '/actions/enhancing/enhance',
    progress: 0.5,
    equipment: eq,
    skilling: {
      ...INITIAL_MIRROR_STATE.skilling,
      actionHrid: '/actions/enhancing/enhance',
      targetItemHrid: '/items/holy_sword',
      activeToolHrid: '/items/celestial_hammer',
    },
  };
  mockBatcher.items.length = 0;
  enhancing.enter(enhState);
  enhancing.render(mockBatcher, null, enhState, null, null, { itemAtlas });
  assert.ok(
    mockBatcher.items.some((it) => it.slot.slug === 'holy_sword'),
    'Enhancing altar must render real pixelized targetItemHrid',
  );

  // SceneManager exposes ItemPixelAtlas diagnostics cleanly
  const mgr = new SceneManager();
  assert.equal(mgr.getDiagnostics().itemAtlas.capacity, 441);
  mgr.destroy();
});
