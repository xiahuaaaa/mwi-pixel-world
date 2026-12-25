import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyActionCategory } from '../src/core/state-mirror.ts';
import {
  DEFAULT_PREFERENCES,
  STORAGE_KEY,
  createStorageAdapter,
  loadPreferences,
  normalizePreferences,
  savePreferences,
} from '../src/core/storage.ts';
import { checkArchitecture } from '../scripts/check-architecture.mjs';

test('classifyActionCategory: milking (EN, CN, HRID, Lv100 gathering)', () => {
  assert.equal(classifyActionCategory('/actions/milking/cow'), 'milking');
  assert.equal(classifyActionCategory('/actions/milking/radiant_cow'), 'milking');
  assert.equal(classifyActionCategory('Milking Holy Cow'), 'milking');
  assert.equal(classifyActionCategory('Milking Radiant Cow'), 'milking');
  assert.equal(classifyActionCategory('挤奶'), 'milking');
  assert.equal(classifyActionCategory('神圣奶牛'), 'milking');
  assert.equal(classifyActionCategory('光辉奶牛'), 'milking');
});

test('classifyActionCategory: woodcutting & foraging (EN, CN, HRID, Lv100 gathering)', () => {
  assert.equal(classifyActionCategory('/actions/woodcutting/birch_tree'), 'woodcutting');
  assert.equal(classifyActionCategory('/actions/woodcutting/starlight_tree'), 'woodcutting');
  assert.equal(classifyActionCategory('/actions/foraging/asteroid_belt'), 'woodcutting');
  assert.equal(classifyActionCategory('/actions/foraging/radiant_fiber'), 'woodcutting');
  assert.equal(classifyActionCategory('Woodcutting Arcane Tree'), 'woodcutting');
  assert.equal(classifyActionCategory('Foraging Olympus'), 'woodcutting');
  assert.equal(classifyActionCategory('伐木'), 'woodcutting');
  assert.equal(classifyActionCategory('采摘星果'), 'woodcutting');
  assert.equal(classifyActionCategory('星辰树'), 'woodcutting');
  assert.equal(classifyActionCategory('光辉纤维'), 'woodcutting');
});

test('classifyActionCategory: crafting skills (all 7 production/enhancing skills EN & CN)', () => {
  const cases = [
    '/actions/cheesesmithing/holy_cheese',
    '/actions/crafting/celestial_bow',
    '/actions/tailoring/radiant_robe',
    '/actions/cooking/star_pie',
    '/actions/brewing/super_tea',
    '/actions/alchemy/coinify',
    '/actions/enhancing/enhance_sword',
    'Cheesesmithing',
    'Crafting',
    'Tailoring',
    'Cooking',
    'Brewing',
    'Alchemy - Transmute',
    'Enhancing +12',
    '奶酪锻造',
    '制作装备',
    '裁缝',
    '烹饪料理',
    '冲泡魔茶',
    '炼金术',
    '装备强化',
    '点金',
    '分解',
  ];
  for (const input of cases) {
    assert.equal(classifyActionCategory(input), 'crafting', `Expected crafting for "${input}"`);
  }
});

test('classifyActionCategory: labyrinth (EN, CN, HRID)', () => {
  assert.equal(classifyActionCategory('/actions/labyrinth/floor_3'), 'labyrinth');
  assert.equal(classifyActionCategory('Labyrinth Shroud'), 'labyrinth');
  assert.equal(classifyActionCategory('迷宫探索'), 'labyrinth');
  assert.equal(classifyActionCategory('Labyrinth'), 'labyrinth');
});

test('classifyActionCategory: combat, Dragon Planet, Constellation Temple (EN, CN, HRID)', () => {
  const cases = [
    '/actions/combat/dragon_planet',
    '/actions/combat/constellation_temple',
    '/actions/combat/infernal_abyss',
    'Dragon Planet',
    'Constellation Temple',
    'Chimerical Den Dungeon',
    '龙星',
    '巨龙星球',
    '星象神殿',
    '星座神殿',
    '战斗',
    '副本狩猎',
    '炼狱深渊',
  ];
  for (const input of cases) {
    assert.equal(classifyActionCategory(input), 'combat', `Expected combat for "${input}"`);
  }
});

test('classifyActionCategory: market (EN, CN, HRID)', () => {
  assert.equal(classifyActionCategory('/actions/market/order_book'), 'market');
  assert.equal(classifyActionCategory('Marketplace'), 'market');
  assert.equal(classifyActionCategory('市场交易'), 'market');
  assert.equal(classifyActionCategory('交易所挂单'), 'market');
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

test('storage: GM_* adapter, localStorage fallback, memory fallback, and preference normalization', () => {
  // 1. GM_* adapter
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
    { skinEnabled: false, worldMode: 'halfscreen', fps: 99 },
    gmAdapter,
  );
  assert.deepEqual(saved, {
    skinEnabled: false,
    worldMode: 'halfscreen',
    fps: 30, // clamped to MAX_FPS
  });
  assert.deepEqual(loadPreferences(gmAdapter), saved);
  assert.ok(gmMap.has(STORAGE_KEY));

  // 2. localStorage fallback when GM_* is absent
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
    skinEnabled: true,
    worldMode: 'halfscreen',
    fps: 4, // clamped to MIN_FPS
  });

  // 3. In-memory fallback when both GM_* and localStorage throw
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
  savePreferences({ skinEnabled: false }, memAdapter);
  assert.equal(loadPreferences(memAdapter).skinEnabled, false);

  // 4. Corrupted JSON resilience
  assert.deepEqual(normalizePreferences(null), DEFAULT_PREFERENCES);
});

test('architecture invariants: 0 ws.send, @require=0, MutationObserver<=1, @version sync', () => {
  const result = checkArchitecture();
  assert.equal(result.ok, true, `Architecture errors:\n${result.errors.join('\n')}`);
  assert.ok(result.stats.distObserverCount <= 1);
});
