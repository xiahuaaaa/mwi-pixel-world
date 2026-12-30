import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  ATLAS_REQUIRED_FRAMES,
  ATLAS_SCHEMA_VERSIONS,
  AtlasCache,
  isManifestCompatible,
} from '../src/assets/atlas-cache.ts';
import {
  INITIAL_MIRROR_STATE,
  MwiStateMirror,
  classifyActionCategory,
  classifyAlchemyMode,
  classifyMaterialTier,
  extractTargetSlug,
  findLiveSkillingFiberState,
  parseDurationFromProgressElement,
  parseEnhancingLevel,
} from '../src/core/state-mirror.ts';
import { ArcaneSanctuaryScene } from '../src/scenes/arcane-sanctuary.ts';
import {
  IndoorWorkshopScene,
  isCheeseCraftAction,
  resolveCheeseSpriteFrame,
} from '../src/scenes/indoor-workshop.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';
import {
  SkillingJuiceController,
  computeActionCycle,
  resolveSkillingPalette,
} from '../src/scenes/skilling-choreography.ts';

test('Phase 5 Gate 1: React 18 Fiber extraction (_reactRootContainer.current & alternate) for Arcane Lumber with CN header + --duration', () => {
  const prevDoc = globalThis.document;
  try {
    const updatedAtIso = new Date(Date.now() - 4100).toISOString();
    const rootNode = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            stateNode: { state: {} },
            alternate: {
              stateNode: {
                state: {
                  characterActions: [
                    {
                      actionHrid: '/actions/crafting/arcane_lumber',
                      currentCount: 342,
                      maxCount: 1290,
                      updatedAt: updatedAtIso,
                    },
                    { actionHrid: '/actions/woodcutting/arcane_tree', currentCount: 0, maxCount: 500 },
                    { actionHrid: '/actions/crafting/holy_lumber', currentCount: 0, maxCount: 200 },
                    { actionHrid: '/actions/brewing/super_crafting_tea', currentCount: 0, maxCount: 100 },
                  ],
                  recentLootCounter: 17,
                  recentLootItems: [{ itemHrid: '/items/arcane_lumber', count: 2 }],
                },
              },
            },
            sibling: null,
            child: null,
          },
          sibling: null,
        },
      },
    };

    const progressEl = {
      getAttribute(name) {
        return name === 'style' ? '--duration: 10.29s; width: 40%;' : null;
      },
      style: {
        getPropertyValue(prop) {
          return prop === '--duration' ? '10.29s' : '';
        },
        width: '40%',
      },
    };

    globalThis.document = {
      title: '神秘木板 (948) - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootNode : null;
      },
      querySelector(sel) {
        if (sel === '#root') return rootNode;
        if (sel.includes('Header_actionName')) {
          return { textContent: '神秘木板 (948)', getAttribute: () => null };
        }
        if (sel.includes('ProgressBar_progress') || sel.includes('progressbar')) {
          return progressEl;
        }
        return null;
      },
      querySelectorAll() {
        return [];
      },
    };

    // Direct Fiber BFS check (including fiber.alternate)
    const fiberHit = findLiveSkillingFiberState(rootNode);
    assert.ok(fiberHit, 'Expected findLiveSkillingFiberState to traverse fiber.alternate');
    assert.equal(fiberHit.state.characterActions.length, 4);
    assert.equal(fiberHit.state.characterActions[0].actionHrid, '/actions/crafting/arcane_lumber');
    assert.equal(parseDurationFromProgressElement(progressEl), 10.29);

    const mirror = new MwiStateMirror({ root: globalThis.document });
    mirror.pollOnce();
    const state = mirror.getState();
    assert.equal(state.zone, 'crafting', 'Authoritative actionHrid must classify CN "神秘木板 (948)" as crafting');
    assert.equal(state.actionHrid, '/actions/crafting/arcane_lumber');
    assert.equal(state.skilling.targetSlug, 'arcane_lumber');
    assert.equal(state.skilling.tierPalette, 'arcane');
    assert.equal(state.skilling.currentCount, 342);
    assert.equal(state.skilling.maxCount, 1290);
    assert.equal(state.skilling.queueLength, 4);
    assert.equal(state.skilling.durationSec, 10.29);
    assert.equal(state.skilling.recentYieldLabel, '+2');
    assert.ok(state.progress > 0.25 && state.progress < 0.8, `Expected smooth progress ~0.40, got ${state.progress}`);

    // Increment currentCount -> completionCount must increment 1:1
    rootNode._reactRootContainer.current.child.alternate.stateNode.state.characterActions[0].currentCount = 343;
    mirror.pollOnce();
    const nextState = mirror.getState();
    assert.equal(nextState.completionCount, state.completionCount + 1);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Phase 5 Gate 2: All 10 skilling HRIDs classify 100% accurately & map to all 9 material tier palettes', () => {
  const skillCases = [
    ['/actions/milking/cow', 'milking', 'cow', 'standard'],
    ['/actions/milking/verdant_cow', 'milking', 'verdant_cow', 'verdant'],
    ['/actions/foraging/azure_berry', 'foraging', 'azure_berry', 'azure'],
    ['/actions/cheesesmithing/burble_cheese', 'cheesesmithing', 'burble_cheese', 'burble'],
    ['/actions/woodcutting/crimson_tree', 'woodcutting', 'crimson_tree', 'crimson'],
    ['/actions/cheesesmithing/rainbow_cheese', 'cheesesmithing', 'rainbow_cheese', 'rainbow'],
    ['/actions/crafting/arcane_lumber', 'crafting', 'arcane_lumber', 'arcane'],
    ['/actions/tailoring/holy_cloth', 'tailoring', 'holy_cloth', 'holy'],
    ['/actions/cheesesmithing/eternal_cheese', 'cheesesmithing', 'eternal_cheese', 'eternal'],
    ['/actions/cooking/star_fruit_donut', 'cooking', 'star_fruit_donut', 'holy'],
    ['/actions/brewing/super_foraging_tea', 'brewing', 'super_foraging_tea', 'standard'],
    ['/actions/alchemy/coinify', 'alchemy', 'coinify', 'standard'],
    ['/actions/enhancing/enhance', 'enhancing', 'enhance', 'standard'],
  ];

  const seenTiers = new Set();
  const seenZones = new Set();
  for (const [hrid, expectedZone, expectedSlug, expectedTier] of skillCases) {
    assert.equal(classifyActionCategory(hrid), expectedZone, `HRID ${hrid} should classify as ${expectedZone}`);
    const slug = extractTargetSlug(hrid);
    assert.equal(slug, expectedSlug, `HRID ${hrid} slug mismatch`);
    const tier = classifyMaterialTier(slug, hrid);
    assert.equal(tier, expectedTier, `HRID ${hrid} tier mismatch`);
    seenTiers.add(tier);
    seenZones.add(expectedZone);
  }

  assert.equal(seenZones.size, 10, 'All 10 skilling zones must be covered');
  assert.equal(seenTiers.size, 9, 'All 9 material tier palettes must be reachable');

  // Verify 4-stage Action Cycle state machine transitions
  assert.equal(computeActionCycle(0.1, 0, 0, true).stage, 'windup');
  assert.equal(computeActionCycle(0.5, 0, 0, true).stage, 'work');
  assert.equal(computeActionCycle(0.95, 0, 0, true).stage, 'impact');
  assert.equal(computeActionCycle(0.2, 0, 0.4, true).stage, 'impact');
  assert.equal(computeActionCycle(0.2, 0, 0.12, true).stage, 'collect');
  assert.equal(computeActionCycle(0.5, 0, 0, false).stage, 'idle');
});

test('Phase 5 Gate 3: Enhancing +7->+8 emits success (celestial burst) & +8->+0 emits fail (crack + shake), plus Alchemy mode palettes', () => {
  assert.equal(parseEnhancingLevel('char::/item_locations/inventory::/items/celestial_staff::7'), 7);
  assert.equal(parseEnhancingLevel('char::/item_locations/inventory::/items/celestial_staff::8'), 8);
  assert.equal(classifyAlchemyMode('/actions/alchemy/coinify'), 'coinify');
  assert.equal(classifyAlchemyMode('/actions/alchemy/decompose'), 'decompose');
  assert.equal(classifyAlchemyMode('/actions/alchemy/transmute'), 'transmute');

  const fallback = {
    primary: [0.5, 0.5, 0.5],
    secondary: [0.5, 0.5, 0.5],
    bar: [0.5, 0.5, 0.5],
    barHighlight: [0.5, 0.5, 0.5],
    tint: [0.5, 0.5, 0.5],
  };
  const coinPal = resolveSkillingPalette('standard', 0, fallback, 'coinify');
  const decPal = resolveSkillingPalette('standard', 0, fallback, 'decompose');
  const transPal = resolveSkillingPalette('standard', 0, fallback, 'transmute');
  assert.notDeepEqual(coinPal.primary, decPal.primary);
  assert.notDeepEqual(decPal.primary, transPal.primary);

  // Verify MwiStateMirror detects +7 -> +8 success and +8 -> +0 fail via Fiber state
  const prevDoc = globalThis.document;
  try {
    const actionObj = {
      actionHrid: '/actions/enhancing/enhance',
      primaryItemHash: 'hero::/item_locations/inventory::/items/holy_staff::7',
      currentCount: 10,
      maxCount: 100,
    };
    const rootNode = {
      _reactRootContainer: {
        current: {
          stateNode: { state: { characterActions: [actionObj] } },
          child: null,
          sibling: null,
        },
      },
    };
    globalThis.document = {
      title: 'Enhancing - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootNode : null;
      },
      querySelector(sel) {
        return sel === '#root' ? rootNode : null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const mirror = new MwiStateMirror({ root: globalThis.document });
    mirror.pollOnce();
    const s0 = mirror.getState();
    assert.equal(s0.zone, 'enhancing');
    assert.equal(s0.skilling.enhancingLevel, 7);
    assert.equal(s0.skilling.enhancingOutcome, 'none');

    // +7 -> +8 SUCCESS
    actionObj.primaryItemHash = 'hero::/item_locations/inventory::/items/holy_staff::8';
    actionObj.currentCount = 11;
    mirror.pollOnce();
    const s1 = mirror.getState();
    assert.equal(s1.skilling.enhancingLevel, 8);
    assert.equal(s1.skilling.enhancingOutcome, 'success');

    // +8 -> +0 FAIL
    actionObj.primaryItemHash = 'hero::/item_locations/inventory::/items/holy_staff::0';
    actionObj.currentCount = 12;
    mirror.pollOnce();
    const s2 = mirror.getState();
    assert.equal(s2.skilling.enhancingLevel, 0);
    assert.equal(s2.skilling.enhancingOutcome, 'fail');

    // Verify ArcaneSanctuaryScene renders celestial burst on success & crack + shake on fail
    const scene = new ArcaneSanctuaryScene('enhancing');
    const drawnFrames = [];
    const mockBatcher = {
      drawSprite(cmd) {
        drawnFrames.push(cmd.frame);
      },
      drawRect() {},
      drawArenaShaderFx() {},
      flushAlpha() {},
      flushAdditive() {},
    };

    scene.enter(s0);
    scene.onStateUpdate(s1);
    scene.update(0.05);
    scene.render(mockBatcher, null, { ...s1, progress: 0.5 });
    assert.ok(
      drawnFrames.some((f) => f.startsWith('burst_celestial_')),
      `Expected burst_celestial_* on enhancing success, got: ${drawnFrames.join(', ')}`,
    );
    assert.ok(
      drawnFrames.some((f) => f.startsWith('hero_enhancing_')),
      'Expected 4-frame tool-bound hero_enhancing_* sprite',
    );

    drawnFrames.length = 0;
    scene.onStateUpdate(s2);
    scene.update(0.05);
    scene.render(mockBatcher, null, { ...s2, progress: 0.5 });
    assert.ok(
      drawnFrames.some((f) => f.startsWith('burst_crack_')),
      `Expected burst_crack_* on enhancing fail, got: ${drawnFrames.join(', ')}`,
    );

    // Direct SkillingJuiceController shake assertion on fail
    const juice = new SkillingJuiceController();
    juice.triggerCompletion({
      anchorX: 240,
      anchorY: 96,
      yieldLabel: null,
      currentCount: 12,
      maxCount: 100,
      enhancingOutcome: 'fail',
      enhancingLevel: 0,
      color: [1, 0.8, 0.4],
    });
    assert.equal(juice.shakeIntensity, 2);
    assert.ok(juice.shakeTimer > 0);
    assert.equal(juice.getPopups()[0].text, 'FAIL');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Phase 5 Gate 4: Upgraded v3 skilling atlases (<= 120 KB each, 8 official cheeses, 4-frame hero sprites) & AtlasCache stale v2 rejection with ?v=3', async () => {
  const atlasSpecs = [
    {
      id: 'wilds-town',
      tools: ['hero_woodcutting', 'hero_foraging', 'hero_milking'],
      bursts: ['burst_spark'],
      extraFrames: [],
    },
    {
      id: 'indoor-workshop',
      tools: ['hero_smithing', 'hero_cheesemaking', 'hero_crafting', 'hero_tailoring', 'hero_cooking', 'hero_brewing'],
      bursts: ['burst_spark'],
      extraFrames: [
        'station_cheese_press',
        'cheese_standard',
        'cheese_verdant',
        'cheese_azure',
        'cheese_burble',
        'cheese_crimson',
        'cheese_rainbow',
        'cheese_holy',
        'cheese_eternal',
      ],
    },
    {
      id: 'arcane-sanctuary',
      tools: ['hero_enhancing', 'hero_alchemy'],
      bursts: ['burst_spark', 'burst_celestial', 'burst_crack'],
      extraFrames: [],
    },
  ];

  for (const spec of atlasSpecs) {
    const webpPath = resolve(process.cwd(), `assets/atlases/${spec.id}.webp`);
    const jsonPath = resolve(process.cwd(), `assets/atlases/${spec.id}.json`);
    const webpBytes = statSync(webpPath).size;
    assert.ok(
      webpBytes > 1024 && webpBytes <= 120 * 1024,
      `Expected ${spec.id}.webp <= 120 KB, got ${(webpBytes / 1024).toFixed(1)} KB`,
    );

    const expectedVer = spec.id === 'indoor-workshop' ? 4 : 3;
    const manifest = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.equal(manifest.version, expectedVer, `${spec.id} manifest version must be ${expectedVer}`);
    assert.equal(ATLAS_SCHEMA_VERSIONS[spec.id], expectedVer);
    assert.equal(isManifestCompatible(spec.id, manifest), true);
    assert.ok((ATLAS_REQUIRED_FRAMES[spec.id]?.length ?? 0) >= 4);

    // Reject stale v2 and v1 records (and v3 for v4 indoor-workshop)
    assert.equal(isManifestCompatible(spec.id, { ...manifest, version: expectedVer - 1 }), false);
    assert.equal(isManifestCompatible(spec.id, { ...manifest, version: 1 }), false);

    for (const prefix of [...spec.tools, ...spec.bursts]) {
      for (let i = 0; i < 4; i++) {
        assert.ok(manifest.frames[`${prefix}_${i}`], `Missing frame "${prefix}_${i}" in ${spec.id}.json`);
      }
    }
    for (const frameName of spec.extraFrames) {
      assert.ok(manifest.frames[frameName], `Missing v3 frame "${frameName}" in ${spec.id}.json`);
    }
  }

  // Verify AtlasCache fetches with ?v=4 cache-busting for indoor-workshop
  const prevFetch = globalThis.fetch;
  const prevCreateImageBitmap = globalThis.createImageBitmap;
  const fetchedUrls = [];
  const sampleManifest = JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/indoor-workshop.json'), 'utf8'),
  );
  try {
    globalThis.fetch = async (url) => {
      fetchedUrls.push(String(url));
      if (String(url).includes('.json')) {
        return { ok: true, status: 200, text: async () => JSON.stringify(sampleManifest), json: async () => sampleManifest };
      }
      return { ok: true, status: 200, blob: async () => new Blob([new Uint8Array([1, 2, 3, 4])]) };
    };
    globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });

    const cache = new AtlasCache({ baseUrl: 'https://cdn.example.test/atlases' });
    const loaded = await cache.loadAtlas('indoor-workshop', {
      expectedVersion: 4,
      requiredFrames: ['hero_cheesemaking_0', 'station_cheese_press', 'cheese_burble', 'cheese_eternal'],
    });
    assert.equal(loaded.manifest.version, 4);
    assert.ok(
      fetchedUrls.some((u) => u.includes('indoor-workshop.json?v=4')),
      `Expected cache-busted ?v=4 manifest fetch, got: ${fetchedUrls.join(', ')}`,
    );
    assert.ok(
      fetchedUrls.some((u) => u.includes('indoor-workshop.webp?v=4')),
      `Expected cache-busted ?v=4 webp fetch, got: ${fetchedUrls.join(', ')}`,
    );
  } finally {
    globalThis.fetch = prevFetch;
    globalThis.createImageBitmap = prevCreateImageBitmap;
  }
});

test('Phase 5 Gate 5: Scene switching across skilling + combat evicts all previous GPU textures via gl.deleteTexture', () => {
  const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });
  const cache = mgr.getAtlasCache();

  // 1. crafting -> indoor-workshop
  cache.registerGpuTexture('indoor-workshop', { id: 'workshop-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'crafting', actionHrid: '/actions/crafting/arcane_lumber' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['indoor-workshop']);

  // 2. woodcutting -> wilds-town (evicts indoor-workshop)
  cache.registerGpuTexture('wilds-town', { id: 'wilds-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'woodcutting', actionHrid: '/actions/woodcutting/arcane_tree' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['wilds-town']);
  assert.ok(cache.getDiagnostics().deletedTextureCount >= 1);

  // 3. combat -> boss-arena + monsters + vfx-flipbooks (evicts wilds-town)
  cache.registerGpuTexture('boss-arena', { id: 'boss-tex' });
  cache.registerGpuTexture('monsters', { id: 'monsters-tex' });
  cache.registerGpuTexture('vfx-flipbooks', { id: 'vfx-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'combat', actionHrid: '/actions/combat/golem_cave' });
  assert.deepEqual(
    [...cache.getDiagnostics().activeGpuScenes].sort(),
    ['boss-arena', 'monsters', 'vfx-flipbooks'],
  );

  // 4. enhancing -> arcane-sanctuary (evicts ALL 3 combat GPU textures)
  cache.registerGpuTexture('arcane-sanctuary', { id: 'arcane-tex' });
  mgr.setState({ ...INITIAL_MIRROR_STATE, zone: 'enhancing', actionHrid: '/actions/enhancing/enhance' });
  assert.deepEqual(cache.getDiagnostics().activeGpuScenes, ['arcane-sanctuary']);
  assert.ok(
    cache.getDiagnostics().deletedTextureCount >= 5,
    `Expected >= 5 total GPU texture deletions across switches, got ${cache.getDiagnostics().deletedTextureCount}`,
  );
});

test('Phase 5 Gate 6: Stale updatedAt > durationSec wraps smoothly in [0, 1) instead of freezing at 1.0 & rhythmic tool swing advances over elapsed time', () => {
  const prevDoc = globalThis.document;
  const prevGetComputedStyle = globalThis.getComputedStyle;
  try {
    // updatedAt is 25.4s ago, well past durationSec = 10.0s, AND DOM bar is frozen at 100%
    const staleUpdatedAtIso = new Date(Date.now() - 25400).toISOString();
    const actionObj = {
      actionHrid: '/actions/crafting/arcane_lumber',
      currentCount: 599,
      maxCount: 1290,
      updatedAt: staleUpdatedAtIso,
    };
    const rootNode = {
      _reactRootContainer: {
        current: {
          stateNode: { state: { characterActions: [actionObj] } },
          child: null,
          sibling: null,
        },
      },
    };
    const innerBar = {
      style: {
        width: '100%',
        getPropertyValue(prop) {
          return prop === '--duration' ? '10s' : '';
        },
      },
      getAttribute(name) {
        return name === 'style' ? '--duration: 10s; width: 100%;' : null;
      },
    };
    const progressEl = {
      style: {
        width: '100%',
        getPropertyValue() {
          return '';
        },
      },
      getAttribute() {
        return null;
      },
      querySelector(sel) {
        return sel.includes('ProgressBar_innerBar') ? innerBar : null;
      },
    };

    let mockTransform = 'none';
    globalThis.getComputedStyle = () => ({ transform: mockTransform });
    globalThis.document = {
      title: '神秘木板 (691) - Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? rootNode : null;
      },
      querySelector(sel) {
        if (sel === '#root') return rootNode;
        if (sel.includes('Header_actionName')) {
          return { textContent: '神秘木板 (691)', getAttribute: () => null };
        }
        if (sel.includes('ProgressBar_progress') || sel.includes('progressbar') || sel.includes('ProgressBar_')) {
          return progressEl;
        }
        return null;
      },
      querySelectorAll() {
        return [];
      },
    };

    const mirror = new MwiStateMirror({ root: globalThis.document });
    const s0 = mirror.pollOnce();
    assert.equal(s0.zone, 'crafting');
    assert.equal(s0.skilling.durationSec, 10);
    assert.ok(
      s0.progress >= 0 && s0.progress < 1.0,
      `Expected stale updatedAt > durationSec to wrap strictly in [0, 1), got ${s0.progress}`,
    );
    assert.ok(
      s0.progress > 0.35 && s0.progress < 0.75,
      `Expected 25.4s % 10s to yield ~0.54, got ${s0.progress}`,
    );

    // Incrementing currentCount resets localCycleStartMs to Date.now() -> progress wraps near 0
    actionObj.currentCount = 600;
    const s1 = mirror.pollOnce();
    assert.equal(s1.completionCount, s0.completionCount + 1);
    assert.ok(
      s1.progress >= 0 && s1.progress < 0.15,
      `Expected currentCount increment to reset localCycleStartMs near 0, got ${s1.progress}`,
    );

    // Active CSS transform scaleX on ProgressBar_innerBar is read directly
    mockTransform = 'matrix(0.42, 0, 0, 1, 0, 0)';
    const s2 = mirror.pollOnce();
    assert.ok(
      Math.abs(s2.progress - 0.42) < 0.01,
      `Expected ProgressBar_innerBar computed scaleX=0.42, got ${s2.progress}`,
    );

    // Rhythmic 1.8Hz tool work-swing loop cycles through all 4 frames (0,1,2,3) over elapsed time
    const seenFrames = new Set();
    for (let t = 0.05; t <= 0.75; t += 0.05) {
      seenFrames.add(computeActionCycle(0.55, t, 0, true).frameIndex);
    }
    assert.deepEqual([...seenFrames].sort(), [0, 1, 2, 3]);
  } finally {
    globalThis.document = prevDoc;
    globalThis.getComputedStyle = prevGetComputedStyle;
  }
});

test('Phase 5.5 Gate 7: 8-tier cheese classification (burble/crimson/eternal) & Dual-Mode Cheesesmithing (cheese press vs forge anvil)', () => {
  // 1. Exact tier classification for burble, crimson, eternal (both EN & CN)
  assert.equal(classifyMaterialTier('/actions/cheesesmithing/burble_cheese', 'burble_cheese', '深紫奶酪'), 'burble');
  assert.equal(classifyMaterialTier(null, null, '深紫奶酪'), 'burble');
  assert.equal(classifyMaterialTier('/actions/cheesesmithing/crimson_cheese', 'crimson_cheese', '绛红奶酪'), 'crimson');
  assert.equal(classifyMaterialTier(null, null, '绛红奶酪'), 'crimson');
  assert.equal(classifyMaterialTier('/actions/cheesesmithing/eternal_cheese', 'eternal_cheese', '永恒奶酪'), 'eternal');
  assert.equal(classifyMaterialTier(null, null, '永恒奶酪'), 'eternal');

  // 2. Dual-mode helper checks
  assert.equal(isCheeseCraftAction('burble_cheese', '深紫奶酪'), true);
  assert.equal(isCheeseCraftAction('cheese', '奶酪'), true);
  assert.equal(isCheeseCraftAction(null, '奶酪锻造 · 深紫奶酪'), true);
  assert.equal(isCheeseCraftAction('burble_sword', '深紫奶酪剑'), false);
  assert.equal(isCheeseCraftAction('holy_plate_body', '神圣奶酪胸甲'), false);
  assert.equal(isCheeseCraftAction(null, '奶酪锻造 · 奶酪护腿'), false);
  assert.equal(resolveCheeseSpriteFrame('burble'), 'cheese_burble');
  assert.equal(resolveCheeseSpriteFrame('eternal'), 'cheese_eternal');

  // 3. IndoorWorkshopScene renders station_cheese_press + cheese_burble + hero_cheesemaking_* for burble_cheese
  const scene = new IndoorWorkshopScene('cheesesmithing');
  const drawnFrames = [];
  const mockBatcher = {
    drawSprite(cmd) {
      drawnFrames.push(cmd.frame);
    },
    drawRect() {},
    drawArenaShaderFx() {},
    flushAlpha() {},
    flushAdditive() {},
  };

  const burbleCheeseState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'cheesesmithing',
    actionName: '深紫奶酪 (480)',
    actionHrid: '/actions/cheesesmithing/burble_cheese',
    progress: 0.55,
    skilling: {
      ...INITIAL_MIRROR_STATE.skilling,
      actionHrid: '/actions/cheesesmithing/burble_cheese',
      targetSlug: 'burble_cheese',
      tierPalette: 'burble',
      durationSec: 4.2,
    },
  };
  scene.enter(burbleCheeseState);
  scene.update(0.15);
  scene.render(mockBatcher, null, burbleCheeseState);
  assert.ok(drawnFrames.includes('station_cheese_press'), `Expected station_cheese_press, got: ${drawnFrames.join(', ')}`);
  assert.ok(drawnFrames.includes('cheese_burble'), `Expected 1:1 cheese_burble sprite, got: ${drawnFrames.join(', ')}`);
  assert.ok(
    drawnFrames.some((f) => f.startsWith('hero_cheesemaking_')),
    `Expected hero_cheesemaking_* pose, got: ${drawnFrames.join(', ')}`,
  );
  assert.ok(!drawnFrames.includes('station_cheesesmithing'), 'Cheese craft must NOT render forge anvil');

  // 4. Forging cheese weapon switches to station_cheesesmithing anvil + hero_smithing_*
  drawnFrames.length = 0;
  const gearState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'cheesesmithing',
    actionName: '深紫奶酪剑',
    actionHrid: '/actions/cheesesmithing/burble_sword',
    progress: 0.55,
    skilling: {
      ...INITIAL_MIRROR_STATE.skilling,
      actionHrid: '/actions/cheesesmithing/burble_sword',
      targetSlug: 'burble_sword',
      tierPalette: 'burble',
      durationSec: 6.0,
    },
  };
  scene.onStateUpdate(gearState);
  scene.update(0.15);
  scene.render(mockBatcher, null, gearState);
  assert.ok(drawnFrames.includes('station_cheesesmithing'), `Expected forge anvil for cheese gear, got: ${drawnFrames.join(', ')}`);
  assert.ok(
    drawnFrames.some((f) => f.startsWith('hero_smithing_')),
    `Expected hero_smithing_* hammer swing for cheese gear, got: ${drawnFrames.join(', ')}`,
  );
  assert.ok(!drawnFrames.includes('station_cheese_press'), 'Gear forging must NOT render cheese press');
});
