import test from 'node:test';
import assert from 'node:assert/strict';

import {
  classifyActionCategory,
  detectActionCompletion,
  extractGameCoreState,
} from '../src/core/state-mirror.ts';
import {
  DEFAULT_PREFERENCES,
  STORAGE_KEY,
  createStorageAdapter,
  loadPreferences,
  normalizePreferences,
  savePreferences,
} from '../src/core/storage.ts';
import { checkArchitecture } from '../scripts/check-architecture.mjs';

test('classifyActionCategory: all 13 MWI skills map 1:1 (HRID, EN, CN)', () => {
  const cases = [
    // 1. Milking
    ['/actions/milking/cow', 'milking'],
    ['/actions/milking/radiant_cow', 'milking'],
    ['Milking Holy Cow', 'milking'],
    ['挤奶 · 永恒神圣奶牛', 'milking'],
    ['光辉奶牛', 'milking'],

    // 2. Foraging
    ['/actions/foraging/asteroid_belt', 'foraging'],
    ['/actions/foraging/radiant_fiber', 'foraging'],
    ['Foraging Olympus', 'foraging'],
    ['采摘星果', 'foraging'],
    ['光辉纤维', 'foraging'],

    // 3. Woodcutting
    ['/actions/woodcutting/birch_tree', 'woodcutting'],
    ['/actions/woodcutting/starlight_tree', 'woodcutting'],
    ['Woodcutting Arcane Tree', 'woodcutting'],
    ['伐木 · 远古星辰树', 'woodcutting'],
    ['星辰树', 'woodcutting'],

    // 4. Cheesesmithing
    ['/actions/cheesesmithing/holy_cheese', 'cheesesmithing'],
    ['Cheesesmithing', 'cheesesmithing'],
    ['奶酪锻造 · 神圣奶酪', 'cheesesmithing'],

    // 5. Crafting
    ['/actions/crafting/celestial_bow', 'crafting'],
    ['Crafting Celestial Bow', 'crafting'],
    ['制作装备', 'crafting'],

    // 6. Tailoring
    ['/actions/tailoring/radiant_robe', 'tailoring'],
    ['Tailoring Radiant Robe', 'tailoring'],
    ['裁缝 · 光辉法袍', 'tailoring'],
    ['缝纫', 'tailoring'],

    // 7. Cooking
    ['/actions/cooking/star_pie', 'cooking'],
    ['Cooking Star Pie', 'cooking'],
    ['烹饪料理', 'cooking'],

    // 8. Brewing
    ['/actions/brewing/super_tea', 'brewing'],
    ['Brewing Super Tea', 'brewing'],
    ['冲泡魔茶', 'brewing'],

    // 9. Alchemy
    ['/actions/alchemy/coinify', 'alchemy'],
    ['Alchemy - Transmute', 'alchemy'],
    ['炼金术', 'alchemy'],
    ['点金', 'alchemy'],
    ['分解', 'alchemy'],

    // 10. Enhancing (including cross-skill item names like 伐木工下装!)
    ['/actions/enhancing/enhance', 'enhancing'],
    ['Enhancing +12', 'enhancing'],
    ['强化 · 伐木工下装', 'enhancing'],
    ['装备强化', 'enhancing'],

    // 11. Labyrinth
    ['/actions/labyrinth/floor_3', 'labyrinth'],
    ['Labyrinth Shroud', 'labyrinth'],
    ['迷宫探索', 'labyrinth'],

    // 12. Combat
    ['/actions/combat/dragon_planet', 'combat'],
    ['/actions/combat/constellation_temple', 'combat'],
    ['/actions/combat/infernal_abyss', 'combat'],
    ['Dragon Planet', 'combat'],
    ['Constellation Temple', 'combat'],
    ['战斗 · 巨龙星球', 'combat'],
    ['星象神殿', 'combat'],
    ['炼狱深渊', 'combat'],

    // 13. Market
    ['/actions/market/order_book', 'market'],
    ['Marketplace', 'market'],
    ['银河交易所', 'market'],
    ['市场交易', 'market'],
  ];

  for (const [input, expected] of cases) {
    assert.equal(
      classifyActionCategory(input),
      expected,
      `Expected "${expected}" for "${input}"`,
    );
  }
});

test('classifyActionCategory: idle & unknown inputs', () => {
  assert.equal(classifyActionCategory(''), 'idle');
  assert.equal(classifyActionCategory('   '), 'idle');
  assert.equal(classifyActionCategory(null), 'idle');
  assert.equal(classifyActionCategory(undefined), 'idle');
  assert.equal(classifyActionCategory('Idle'), 'idle');
  assert.equal(classifyActionCategory('空闲'), 'idle');
  assert.equal(classifyActionCategory('unknown_future_thing'), 'idle');
});

test('extractGameCoreState: reads characterActions[0], primaryItemHash, counts, monster, and character', () => {
  const mockGameCore = {
    state: {
      character: { name: 'CosmicKnight' },
      characterActions: [
        {
          actionHrid: '/actions/enhancing/enhance',
          currentCount: 12,
          maxCount: 50,
          primaryItemHash: '/items/lumberjack_bottoms::10',
          progress: 0.62,
        },
      ],
      monsters: [
        {
          hrid: '/monsters/ancient_dragon',
          combatDetails: {
            name: 'Ancient Star Dragon',
            currentHitpoints: 1450,
          },
        },
      ],
    },
  };

  const snap = extractGameCoreState(mockGameCore);
  assert.ok(snap);
  assert.equal(snap.actionHrid, '/actions/enhancing/enhance');
  assert.equal(snap.currentCount, 12);
  assert.equal(snap.maxCount, 50);
  assert.equal(snap.primaryItemHash, '/items/lumberjack_bottoms::10');
  assert.equal(snap.progress, 0.62);
  assert.equal(snap.monsterName, 'Ancient Star Dragon');
  assert.equal(snap.characterName, 'CosmicKnight');
});

test('detectActionCompletion: triggers 1:1 on currentCount increment or progress wrap, never when paused/idle', () => {
  const base = {
    zone: 'enhancing',
    actionHrid: '/actions/enhancing/enhance',
    actionName: '强化 · 伐木工下装',
    progress: 0.72,
    currentCount: 5,
  };

  // 1. Paused (identical progress & count) -> NO completion
  assert.equal(detectActionCompletion(base, { ...base }), false);

  // 2. Normal mid-action progress tick -> NO completion
  assert.equal(
    detectActionCompletion(base, { ...base, progress: 0.85, currentCount: 5 }),
    false,
  );

  // 3. Real currentCount increment -> YES completion!
  assert.equal(
    detectActionCompletion(base, { ...base, progress: 0.08, currentCount: 6 }),
    true,
  );

  // 4. DOM-only progress wrap-around (currentCount null) -> YES completion!
  assert.equal(
    detectActionCompletion(
      { ...base, currentCount: null, progress: 0.82 },
      { ...base, currentCount: null, progress: 0.12 },
    ),
    true,
  );

  // 5. Idle -> NEVER completes
  assert.equal(
    detectActionCompletion(
      { ...base, zone: 'idle', progress: 0.9, currentCount: 0 },
      { ...base, zone: 'idle', progress: 0.1, currentCount: 1 },
    ),
    false,
  );

  // 6. Switching zones -> NEVER fires false completion
  assert.equal(
    detectActionCompletion(
      base,
      { ...base, zone: 'cooking', actionHrid: '/actions/cooking/star_pie', progress: 0.1, currentCount: 6 },
    ),
    false,
  );
});

test('storage: GM_* adapter, localStorage fallback, memory fallback, and preference normalization (no skinEnabled)', () => {
  assert.equal('skinEnabled' in DEFAULT_PREFERENCES, false);

  const gmMap = new Map();
  const gmAdapter = createStorageAdapter({
    gm: {
      getValue: (k) => gmMap.get(k),
      setValue: (k, v) => gmMap.set(k, v),
    },
    localStorage: null,
  });

  assert.deepEqual(loadPreferences(gmAdapter), DEFAULT_PREFERENCES);
  const saved = savePreferences(
    { worldMode: 'halfscreen', fps: 99 },
    gmAdapter,
  );
  assert.deepEqual(saved, {
    mode: 'banner',
    bannerOpacity: 0.7,
    compactHud: true,
    buffMode: 'collapsed',
    worldMode: 'halfscreen',
    appearanceMode: 'equipment',
    fps: 60,
  });
  assert.deepEqual(loadPreferences(gmAdapter), saved);
  assert.ok(gmMap.has(STORAGE_KEY));

  // Strict < 30 KB guard on GM_setValue
  const hugePayload = 'x'.repeat(30 * 1024);
  gmAdapter.setItem('oversized_key', hugePayload);
  assert.equal(gmMap.has('oversized_key'), false);

  const lsMap = new Map();
  const lsAdapter = createStorageAdapter({
    gm: {},
    localStorage: {
      getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, v),
    },
  });
  savePreferences({ worldMode: 'halfscreen', fps: 2 }, lsAdapter);
  assert.deepEqual(loadPreferences(lsAdapter), {
    mode: 'banner',
    bannerOpacity: 0.7,
    compactHud: true,
    buffMode: 'collapsed',
    worldMode: 'halfscreen',
    appearanceMode: 'equipment',
    fps: 12,
  });

  const memAdapter = createStorageAdapter({
    gm: {},
    localStorage: {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    },
  });
  savePreferences({ worldMode: 'halfscreen' }, memAdapter);
  assert.equal(loadPreferences(memAdapter).worldMode, 'halfscreen');

  assert.deepEqual(normalizePreferences(null), DEFAULT_PREFERENCES);
});

test('architecture invariants: v0.28.1, 0 ws.send, @require=0, no @connect *, @license present, MutationObserver<=1, GM_setValue<30KB, @version sync', () => {
  const result = checkArchitecture();
  assert.equal(result.ok, true, `Architecture errors:\n${result.errors.join('\n')}`);
  assert.equal(result.stats.version, '0.28.1');
  assert.ok(result.stats.distObserverCount <= 1);
  assert.ok(
    result.stats.distBytes <= 624 * 1024,
    `Expected <=624 KiB GreasyFork unminified bundle budget, got ${(result.stats.distBytes / 1024).toFixed(2)} KiB`,
  );
});
