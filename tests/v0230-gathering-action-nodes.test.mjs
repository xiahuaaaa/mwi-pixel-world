import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTION_NODE_ATLAS_CAPACITY,
  ACTION_NODE_ATLAS_COLS,
  ACTION_NODE_ATLAS_ROWS,
  ACTION_NODE_ATLAS_SIZE,
  ACTION_NODE_CELL_SIZE,
  ACTION_NODE_FOOT_ANCHOR_X,
  ACTION_NODE_FOOT_ANCHOR_Y,
  ACTION_NODE_IDB_PREFIX,
  ActionNodePixelAtlas,
  GATHERING_NODE_DRAW_SIZE,
  LABYRINTH_MAX_TIER_GATHERING_NODES,
  WOODCUTTING_NODE_DRAW_SIZE,
  bakeActionNodeRgbaToHiBit,
  buildActionNodeCacheKey,
  buildStandaloneActionSvg,
  discoverActionsSpriteUrl,
  extractActionSvgSymbols,
  getActionNodeDrawSize,
  resolveGatheringNodeSlug,
} from '../src/assets/action-node-pixel-atlas.ts';
import { INITIAL_LABYRINTH_TELEMETRY, INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';
import { WildsTownScene } from '../src/scenes/wilds-town.ts';

function makeMockSvgRoot(hrefs) {
  const uses = hrefs.map((href) => ({
    getAttribute(attr) {
      if (attr === 'href') return href;
      return null;
    },
  }));
  return {
    querySelectorAll(sel) {
      return sel === 'svg use' ? uses : [];
    },
  };
}

function makeFakeGl() {
  let nextTexId = 1;
  const created = [];
  const deleted = [];
  const subUploads = [];
  const gl = {
    TEXTURE_2D: 0x0de1,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    NEAREST: 0x2600,
    CLAMP_TO_EDGE: 0x812f,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    createTexture() {
      const t = { id: nextTexId++ };
      created.push(t);
      return t;
    },
    bindTexture() {},
    texParameteri() {},
    texImage2D() {},
    texSubImage2D(_t, _l, x, y, w, h, _f, _ty, data) {
      subUploads.push({ x, y, w, h, byteLength: data?.byteLength ?? 0 });
    },
    deleteTexture(t) {
      deleted.push(t);
    },
  };
  return { gl, created, deleted, subUploads };
}

test('v0.23.0 Gate 1: discoverActionsSpriteUrl() (DOM + PerformanceResourceTiming fallback), SVG <symbol> isolation (fill="none", xmlns:xlink), Hi-Bit baking (maxY === 61), draw sizes & LRU/IDB prefix', () => {
  // 1a. DOM discovery with arbitrary/rotated build hashes
  const domRoot1 = makeMockSvgRoot([
    '/static/media/items_sprite.1111aaaa.svg#log',
    '/static/media/actions_sprite.7c91e3a2.svg#purpleheart_tree',
  ]);
  assert.equal(
    discoverActionsSpriteUrl(domRoot1, null),
    '/static/media/actions_sprite.7c91e3a2.svg',
  );

  const domRoot2 = makeMockSvgRoot([
    '/static/media/actions_sprite.deadbeef.svg#eternal_holy_cow',
  ]);
  assert.equal(
    discoverActionsSpriteUrl(domRoot2, null),
    '/static/media/actions_sprite.deadbeef.svg',
  );

  // 1b. PerformanceResourceTiming fallback when DOM has no actions_sprite <use> yet
  const emptyDom = makeMockSvgRoot(['/static/media/items_sprite.aaaa1111.svg#milk']);
  const mockPerf = {
    getEntriesByType(type) {
      if (type !== 'resource') return [];
      return [
        { name: 'https://www.milkywayidle.com/static/media/items_sprite.aaaa1111.svg' },
        { name: 'https://www.milkywayidle.com/static/media/actions_sprite.55667788.svg' },
      ];
    },
  };
  assert.equal(
    discoverActionsSpriteUrl(emptyDom, mockPerf),
    'https://www.milkywayidle.com/static/media/actions_sprite.55667788.svg',
  );

  // 2. SVG <symbol> isolation: preserves fill="none", injects xmlns:xlink, isolates per-symbol <defs>
  const spriteSheet = [
    '<svg xmlns="http://www.w3.org/2000/svg">',
    '  <symbol fill="none" viewBox="0 0 100 100" id="purpleheart_tree">',
    '    <defs><linearGradient id="g1"><stop offset="0" stop-color="#a855f7"/></linearGradient></defs>',
    '    <path d="M20 80 L50 10 L80 80 Z" fill="url(#g1)"/>',
    '  </symbol>',
    '  <symbol viewBox="0 0 100 100" id="eternal_holy_cow">',
    '    <defs><path id="horn" d="M30 20 L40 10"/><linearGradient id="g1"><stop offset="0" stop-color="#fde047"/></linearGradient></defs>',
    '    <use xlink:href="#horn" fill="url(#g1)"/>',
    '  </symbol>',
    '</svg>',
  ].join('\n');

  const symbols = extractActionSvgSymbols(spriteSheet);
  assert.equal(symbols.size, 2);

  const treeSym = symbols.get('purpleheart_tree');
  assert.ok(treeSym);
  assert.equal(treeSym.fill, 'none');
  const treeSvg = buildStandaloneActionSvg(treeSym, WOODCUTTING_NODE_DRAW_SIZE, WOODCUTTING_NODE_DRAW_SIZE);
  assert.ok(treeSvg.includes('fill="none"'));
  assert.ok(treeSvg.includes('xmlns:xlink="http://www.w3.org/1999/xlink"'));
  assert.ok(treeSvg.includes('#a855f7'));
  assert.equal(treeSvg.includes('#fde047'), false, 'must isolate <defs> across symbols');

  const cowSym = symbols.get('eternal_holy_cow');
  assert.ok(cowSym);
  assert.equal(cowSym.fill, null);
  const cowSvg = buildStandaloneActionSvg(cowSym, GATHERING_NODE_DRAW_SIZE, GATHERING_NODE_DRAW_SIZE);
  assert.ok(cowSvg.includes('xmlns:xlink="http://www.w3.org/1999/xlink"'));
  assert.ok(cowSvg.includes('xlink:href="#horn"'));
  assert.equal(cowSvg.includes('fill="none"'), false);

  // 3. Hi-Bit baking with Trimmed Grounded Pivot (maxY === 61)
  assert.equal(ACTION_NODE_CELL_SIZE, 64);
  assert.equal(ACTION_NODE_ATLAS_SIZE, 512);
  assert.equal(ACTION_NODE_ATLAS_COLS, 8);
  assert.equal(ACTION_NODE_ATLAS_ROWS, 8);
  assert.equal(ACTION_NODE_ATLAS_CAPACITY, 64);
  assert.equal(ACTION_NODE_FOOT_ANCHOR_X, 32);
  assert.equal(ACTION_NODE_FOOT_ANCHOR_Y, 61);
  assert.equal(WOODCUTTING_NODE_DRAW_SIZE, 60);
  assert.equal(GATHERING_NODE_DRAW_SIZE, 52);
  assert.equal(getActionNodeDrawSize('woodcutting'), 60);
  assert.equal(getActionNodeDrawSize('milking'), 52);
  assert.equal(getActionNodeDrawSize('foraging'), 52);
  assert.equal(ACTION_NODE_IDB_PREFIX, 'action::');
  assert.equal(buildActionNodeCacheKey('purpleheart_tree'), 'action::purpleheart_tree');

  const raw = new Uint8ClampedArray(ACTION_NODE_CELL_SIZE * ACTION_NODE_CELL_SIZE * 4);
  for (let y = 8; y <= 23; y++) {
    for (let x = 14; x <= 25; x++) {
      const i = (y * ACTION_NODE_CELL_SIZE + x) * 4;
      raw[i] = 165;
      raw[i + 1] = 82;
      raw[i + 2] = 240;
      raw[i + 3] = 255;
    }
  }
  const baked = bakeActionNodeRgbaToHiBit(raw, ACTION_NODE_CELL_SIZE, ACTION_NODE_CELL_SIZE);
  let maxY = -1;
  let minX = ACTION_NODE_CELL_SIZE;
  let maxX = -1;
  for (let y = 0; y < ACTION_NODE_CELL_SIZE; y++) {
    for (let x = 0; x < ACTION_NODE_CELL_SIZE; x++) {
      const a = baked[(y * ACTION_NODE_CELL_SIZE + x) * 4 + 3];
      if (a === 0) continue;
      assert.equal(a, 255);
      if (y > maxY) maxY = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  assert.equal(maxY, 61, 'trimmed bottom (maxY) must land at ACTION_NODE_FOOT_ANCHOR_Y (61)');
  assert.ok(Math.abs((minX + maxX) / 2 - 32) <= 0.5);

  // 4. ActionNodePixelAtlas 64-slot LRU + texSubImage2D + evictGpu
  const atlas = new ActionNodePixelAtlas();
  const { gl, created, deleted, subUploads } = makeFakeGl();
  const dummy = new Uint8ClampedArray(ACTION_NODE_CELL_SIZE * ACTION_NODE_CELL_SIZE * 4);
  for (let i = 0; i < ACTION_NODE_ATLAS_CAPACITY + 4; i++) {
    const slot = atlas.putActionNodePixels(`node_${i}`, dummy);
    assert.ok(slot);
    assert.equal(slot.slug, `action::node_${i}`);
    assert.equal(slot.w, 64);
    assert.equal(slot.h, 64);
  }
  assert.equal(atlas.getDiagnostics().cachedSlots, 64);
  assert.equal(atlas.getDiagnostics().evictions, 4);
  const tex = atlas.syncWebGLTexture(gl);
  assert.ok(tex);
  assert.equal(created.length, 1);
  assert.equal(subUploads.length, 64);
  assert.equal(atlas.evictGpu(gl), true);
  assert.equal(deleted.length, 1);
  assert.equal(atlas.getDiagnostics().hasGpuTexture, false);
  atlas.dispose(gl);
});

test('v0.23.0 Gate 2: resolveGatheringNodeSlug() covers all 8 trees, 8 cows, 7 foraging spots (HRID + EN/ZH) and Labyrinth active max-tier overrides', () => {
  assert.deepEqual(LABYRINTH_MAX_TIER_GATHERING_NODES, {
    woodcutting: 'ancient_arcane_tree',
    milking: 'eternal_holy_cow',
    foraging: 'asteroid_belt',
  });

  const makeState = (actionHrid, actionName = '', labActive = false) => ({
    ...INITIAL_MIRROR_STATE,
    actionHrid,
    actionName,
    labyrinth: { ...INITIAL_LABYRINTH_TELEMETRY, active: labActive },
  });

  // All 8 woodcutting trees (HRID + EN + ZH)
  const trees = [
    ['tree', 'Tree', '树'],
    ['birch_tree', 'Birch Tree', '桦树'],
    ['cedar_tree', 'Cedar Tree', '雪松树'],
    ['purpleheart_tree', 'Purpleheart Tree', '紫心树'],
    ['ginkgo_tree', 'Ginkgo Tree', '银杏树'],
    ['redwood_tree', 'Redwood Tree', '红杉树'],
    ['arcane_tree', 'Arcane Tree', '奥秘树'],
    ['ancient_arcane_tree', 'Ancient Arcane Tree', '远古奥秘树'],
  ];
  for (const [slug, en, zh] of trees) {
    assert.equal(resolveGatheringNodeSlug('woodcutting', makeState(`/actions/woodcutting/${slug}`)), slug);
    assert.equal(resolveGatheringNodeSlug('woodcutting', makeState(null, en)), slug);
    assert.equal(resolveGatheringNodeSlug('woodcutting', makeState(null, zh)), slug);
  }

  // All 8 milking cows (HRID + EN + ZH)
  const cows = [
    ['cow', 'Cow', '奶牛'],
    ['verdant_cow', 'Verdant Cow', '翠绿牛'],
    ['azure_cow', 'Azure Cow', '蔚蓝牛'],
    ['burble_cow', 'Burble Cow', '深紫牛'],
    ['crimson_cow', 'Crimson Cow', '绯红牛'],
    ['unicow', 'Unicow', '独角牛'],
    ['holy_cow', 'Holy Cow', '圣牛'],
    ['eternal_holy_cow', 'Eternal Holy Cow', '永恒圣牛'],
  ];
  for (const [slug, en, zh] of cows) {
    assert.equal(resolveGatheringNodeSlug('milking', makeState(`/actions/milking/${slug}`)), slug);
    assert.equal(resolveGatheringNodeSlug('milking', makeState(null, en)), slug);
    assert.equal(resolveGatheringNodeSlug('milking', makeState(null, zh)), slug);
  }

  // All 7 foraging spots (HRID + EN + ZH)
  const spots = [
    ['farmland', 'Farmland', '农田'],
    ['shimmering_lake', 'Shimmering Lake', '微光湖'],
    ['misty_forest', 'Misty Forest', '迷雾森林'],
    ['burble_beach', 'Burble Beach', '深紫海滩'],
    ['silly_cow_valley', 'Silly Cow Valley', '傻牛谷'],
    ['olympus_mons', 'Olympus Mons', '奥林匹斯山'],
    ['asteroid_belt', 'Asteroid Belt', '小行星带'],
  ];
  for (const [slug, en, zh] of spots) {
    assert.equal(resolveGatheringNodeSlug('foraging', makeState(`/actions/foraging/${slug}`)), slug);
    assert.equal(resolveGatheringNodeSlug('foraging', makeState(null, en)), slug);
    assert.equal(resolveGatheringNodeSlug('foraging', makeState(null, zh)), slug);
  }

  // Labyrinth active overrides -> always highest-tier node regardless of actionHrid/actionName
  assert.equal(
    resolveGatheringNodeSlug('woodcutting', makeState('/actions/woodcutting/tree', 'Tree', true)),
    'ancient_arcane_tree',
  );
  assert.equal(
    resolveGatheringNodeSlug('milking', makeState('/actions/milking/cow', 'Cow', true)),
    'eternal_holy_cow',
  );
  assert.equal(
    resolveGatheringNodeSlug('foraging', makeState('/actions/foraging/farmland', 'Farmland', true)),
    'asteroid_belt',
  );

  // Normal world fallback is NOT polluted by Labyrinth overrides
  assert.equal(resolveGatheringNodeSlug('woodcutting', makeState(null, 'Woodcutting', false)), null);
  assert.equal(resolveGatheringNodeSlug('market', makeState('/actions/woodcutting/tree', 'Tree', true)), null);
  assert.equal(resolveGatheringNodeSlug('idle', makeState(null, 'Idle', false)), null);
});

test('v0.23.0 Gate 3: WildsTownScene draws ActionNodePixelAtlas with tierTintMix=0 (r===g===b) when ready, falls back when unready, and SceneManager evicts GPU on leaving wilds-town gathering zones', () => {
  const actionNodeAtlas = new ActionNodePixelAtlas();
  const dummy = new Uint8ClampedArray(ACTION_NODE_CELL_SIZE * ACTION_NODE_CELL_SIZE * 4);
  actionNodeAtlas.putActionNodePixels('purpleheart_tree', dummy);
  actionNodeAtlas.putActionNodePixels('ancient_arcane_tree', dummy);

  const makeMockBatcher = () => {
    const actionNodeDraws = [];
    const spriteDraws = [];
    return {
      actionNodeDraws,
      spriteDraws,
      batcher: {
        getWebGLContext() { return null; },
        getActiveTexture() { return null; },
        drawSprite(opts) { spriteDraws.push(opts); },
        drawRect() {},
        drawActionNodeSprite(opts) { actionNodeDraws.push(opts); },
        drawArenaShaderFx() {},
        flushAlpha() {},
        flushAdditive() {},
        flushItems() {},
      },
    };
  };

  const wcScene = new WildsTownScene('woodcutting');

  // Case 1: Ready purpleheart_tree -> draws from ActionNodePixelAtlas with native colors (r === g === b, tierTintMix = 0)
  const m1 = makeMockBatcher();
  wcScene.render(
    m1.batcher,
    null,
    {
      ...INITIAL_MIRROR_STATE,
      zone: 'woodcutting',
      actionHrid: '/actions/woodcutting/purpleheart_tree',
      actionName: 'Purpleheart Tree',
      progress: 0.4,
      skilling: { ...INITIAL_MIRROR_STATE.skilling, tierPalette: 'burble' },
    },
    null,
    null,
    { actionNodeAtlas },
  );
  assert.equal(m1.actionNodeDraws.length, 1, 'should render ready purpleheart_tree from ActionNodePixelAtlas');
  assert.equal(m1.actionNodeDraws[0].slot.slug, 'action::purpleheart_tree');
  assert.equal(m1.actionNodeDraws[0].r, m1.actionNodeDraws[0].g, 'native color preserved (r === g)');
  assert.equal(m1.actionNodeDraws[0].g, m1.actionNodeDraws[0].b, 'native color preserved (g === b)');
  assert.equal(
    m1.spriteDraws.some((d) => d.frame === 'prop_tree_ancient'),
    false,
    'must not draw fallback prop_tree_ancient when dynamic action node is ready',
  );

  // Case 2: Labyrinth active woodcutting -> resolves and draws ancient_arcane_tree
  const mLab = makeMockBatcher();
  wcScene.render(
    mLab.batcher,
    null,
    {
      ...INITIAL_MIRROR_STATE,
      zone: 'woodcutting',
      actionHrid: '/actions/woodcutting/tree',
      progress: 0.5,
      labyrinth: { ...INITIAL_LABYRINTH_TELEMETRY, active: true, roomType: 'skilling', skillZone: 'woodcutting' },
    },
    null,
    null,
    { actionNodeAtlas },
  );
  assert.equal(mLab.actionNodeDraws.length, 1);
  assert.equal(mLab.actionNodeDraws[0].slot.slug, 'action::ancient_arcane_tree');

  // Case 3: Unready node (ginkgo_tree not baked) -> seamless fallback to prop_tree_ancient
  const m2 = makeMockBatcher();
  wcScene.render(
    m2.batcher,
    null,
    {
      ...INITIAL_MIRROR_STATE,
      zone: 'woodcutting',
      actionHrid: '/actions/woodcutting/ginkgo_tree',
      progress: 0.4,
      skilling: { ...INITIAL_MIRROR_STATE.skilling, tierPalette: 'holy' },
    },
    null,
    null,
    { actionNodeAtlas },
  );
  assert.equal(m2.actionNodeDraws.length, 0);
  assert.equal(
    m2.spriteDraws.some((d) => d.frame === 'prop_tree_ancient'),
    true,
    'unbaked node must fall back to wilds-town.webp default prop',
  );

  // Case 4: SceneManager evicts ActionNodePixelAtlas via gl.deleteTexture when leaving wilds-town gathering zones
  const manager = new SceneManager();
  const { gl, deleted } = makeFakeGl();
  // Inject mock GL context on batcher for switchScene GPU eviction verification
  manager.batcher.gl = gl;
  manager.switchScene('woodcutting', true);
  const mgrAtlas = manager.getActionNodePixelAtlas();
  mgrAtlas.putActionNodePixels('purpleheart_tree', dummy);
  mgrAtlas.syncWebGLTexture(gl);
  assert.equal(manager.getDiagnostics().actionNodeAtlas.hasGpuTexture, true);

  // Switching away from woodcutting -> combat must call actionNodeAtlas.evictGpu(gl) -> gl.deleteTexture
  manager.switchScene('combat', true);
  assert.equal(deleted.length, 1, 'gl.deleteTexture must be called when leaving wilds-town gathering zone');
  assert.equal(manager.getDiagnostics().actionNodeAtlas.hasGpuTexture, false);
  assert.equal(manager.getDiagnostics().actionNodeAtlas.deletedTextureCount, 1);

  manager.destroy();
});
