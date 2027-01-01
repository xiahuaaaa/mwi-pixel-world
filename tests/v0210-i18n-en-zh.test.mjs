import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getGameLang,
  isZhLang,
  setLangOverrideForTest,
  t,
} from '../src/core/i18n.ts';
import {
  PERSONAL_BUFF_CATALOG,
  formatPersonalBuffName,
  formatPersonalBuffPillLabel,
  readPersonalBuffsSnapshot,
} from '../src/core/personal-buffs.ts';
import {
  INITIAL_LABYRINTH_TELEMETRY,
  INITIAL_MIRROR_STATE,
  classifyActionCategory,
  classifyCombatZone,
  getLabyrinthMonsterName,
} from '../src/core/state-mirror.ts';
import { ZONE_MAP, getZoneLabel } from '../src/world/types.ts';
import {
  PanoramicWorldShell,
  formatLabyrinthActionLabel,
  formatLabyrinthHudSummary,
} from '../src/world/shell.ts';

const CJK_RE = /[\u4e00-\u9fff]/;

function createMockElement(tagName, opts = {}) {
  const attrs = new Map();
  const styles = new Map();
  const listeners = new Map();
  const classes = new Set((opts.class ?? '').split(/\s+/).filter(Boolean));
  const el = {
    tagName: tagName.toUpperCase(),
    id: opts.id ?? '',
    type: '',
    textContent: opts.textContent ?? '',
    title: '',
    parentElement: null,
    children: [],
    isConnected: true,
    get childElementCount() {
      return el.children.length;
    },
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) {
            classes.delete(c);
            return false;
          }
          classes.add(c);
          return true;
        }
        if (force) classes.add(c);
        else classes.delete(c);
        return force;
      },
    },
    get className() {
      return Array.from(classes).join(' ');
    },
    set className(v) {
      classes.clear();
      String(v ?? '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
    },
    style: {
      display: '',
      opacity: '',
      width: '',
      height: '',
      left: '',
      top: '',
      backgroundColor: '',
      setProperty: (k, v) => styles.set(k, String(v)),
      getPropertyValue: (k) => styles.get(k) ?? '',
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    removeEventListener: (ev, fn) => {
      const list = listeners.get(ev);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatch: (ev, eventObj = {}) => {
      const evt = { stopPropagation() {}, preventDefault() {}, target: el, ...eventObj };
      for (const fn of listeners.get(ev) ?? []) fn(evt);
    },
    click: () => el.dispatch('click'),
    appendChild: (child) => {
      if (child.tagName === 'FRAGMENT') {
        for (const c of [...child.children]) el.appendChild(c);
        return child;
      }
      child.parentElement = el;
      el.children.push(child);
      return child;
    },
    append: (...nodes) => {
      for (const n of nodes) el.appendChild(n);
    },
    insertBefore: (child, ref) => {
      child.parentElement = el;
      const idx = el.children.indexOf(ref);
      if (idx >= 0) el.children.splice(idx, 0, child);
      else el.children.push(child);
      return child;
    },
    remove: () => {
      if (!el.parentElement) return;
      const idx = el.parentElement.children.indexOf(el);
      if (idx >= 0) el.parentElement.children.splice(idx, 1);
      el.parentElement = null;
    },
    contains: (node) => {
      if (node === el) return true;
      for (const c of el.children) {
        if (c.contains(node)) return true;
      }
      return false;
    },
    getBoundingClientRect: () => ({
      left: opts.rect?.left ?? 0,
      top: opts.rect?.top ?? 0,
      width: opts.rect?.width ?? 100,
      height: opts.rect?.height ?? 32,
      right: (opts.rect?.left ?? 0) + (opts.rect?.width ?? 100),
      bottom: (opts.rect?.top ?? 0) + (opts.rect?.height ?? 32),
    }),
    querySelector: (selector) => {
      const m = selector.match(/class\*="([^"]+)"/);
      const needle = m ? m[1] : null;
      const idMatch = selector.startsWith('#') ? selector.slice(1) : null;
      const walk = (node) => {
        for (const c of node.children) {
          if (idMatch && c.id === idMatch) return c;
          if (needle && c.className.includes(needle)) return c;
          const found = walk(c);
          if (found) return found;
        }
        return null;
      };
      return walk(el);
    },
  };
  return el;
}

function collectAllUiStrings(node, out = []) {
  if (!node) return out;
  if (node.textContent && node.children.length === 0) out.push(node.textContent);
  if (node.title) out.push(node.title);
  const aria = node.getAttribute?.('aria-label');
  if (aria) out.push(aria);
  for (const c of node.children ?? []) collectAllUiStrings(c, out);
  return out;
}

function setupMockShellDom(docLang = 'en') {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevIO = globalThis.IntersectionObserver;
  const prevMO = globalThis.MutationObserver;

  const head = createMockElement('head');
  const body = createMockElement('body');
  const header = createMockElement('header', {
    class: 'Header_header__i18n',
    rect: { left: 0, top: 0, width: 1600, height: 120 },
  });
  const leftHeader = createMockElement('div', {
    class: 'Header_leftHeader__i18n',
    rect: { left: 0, top: 0, width: 560, height: 120 },
  });
  const actionInfo = createMockElement('div', {
    class: 'Header_actionInfo__i18n',
    rect: { left: 120, top: 0, width: 440, height: 120 },
  });
  const myActions = createMockElement('div', {
    class: 'Header_myActions__i18n',
    rect: { left: 120, top: 8, width: 340, height: 52 },
  });
  const communityBuffs = createMockElement('div', {
    class: 'Header_communityBuffs__i18n',
    rect: { left: 500, top: 8, width: 240, height: 32 },
  });
  const rightHeader = createMockElement('div', {
    class: 'Header_rightHeader__i18n',
    rect: { left: 1340, top: 0, width: 260, height: 120 },
  });
  actionInfo.append(myActions, communityBuffs);
  leftHeader.appendChild(actionInfo);
  header.append(leftHeader, rightHeader);
  body.appendChild(header);

  const docEl = { lang: docLang };
  globalThis.document = {
    head,
    body,
    documentElement: docEl,
    createElement: (tag) => createMockElement(tag),
    createDocumentFragment: () => createMockElement('fragment'),
    getElementById: (id) => {
      const search = (node) => {
        if (node.id === id) return node;
        for (const c of node.children ?? []) {
          const found = search(c);
          if (found) return found;
        }
        return null;
      };
      return search(body) ?? search(head);
    },
    querySelector: (sel) => body.querySelector(sel),
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.window = {
    innerWidth: 1600,
    getComputedStyle: () => ({ position: 'relative' }),
  };
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.MutationObserver = undefined;

  const mockEngine = {
    mount() {},
    setState() {},
    setTargetFps() {},
    setLayoutMode() {},
    setViewportVisible() {},
    syncLayout() {},
    start() {},
    stop() {},
    destroy() {},
  };

  return {
    body,
    docEl,
    mockEngine,
    restore() {
      globalThis.document = prevDoc;
      globalThis.window = prevWin;
      globalThis.ResizeObserver = prevRO;
      globalThis.IntersectionObserver = prevIO;
      globalThis.MutationObserver = prevMO;
    },
  };
}

test('v0.21.0 Gate 1: getGameLang() precedence (i18nextLng -> document.documentElement.lang -> milkywayidlecn -> reactGameCore -> en fallback)', () => {
  const prevLS = globalThis.localStorage;
  const prevDoc = globalThis.document;
  const prevLoc = globalThis.location;

  const setEnv = ({ ls, docLang, hostname }) => {
    globalThis.localStorage =
      ls !== undefined ? { getItem: (k) => (k === 'i18nextLng' ? ls : null) } : undefined;
    globalThis.document =
      docLang !== undefined ? { documentElement: { lang: docLang } } : undefined;
    globalThis.location = hostname !== undefined ? { hostname } : undefined;
  };

  try {
    setLangOverrideForTest(null);

    // 1. i18nextLng takes highest priority over docLang and hostname
    setEnv({ ls: 'en-US', docLang: 'zh-CN', hostname: 'www.milkywayidlecn.com' });
    assert.equal(getGameLang({ language: 'zh-CN' }), 'en');
    assert.equal(isZhLang({ language: 'zh-CN' }), false);

    setEnv({ ls: 'zh-CN', docLang: 'en', hostname: 'www.milkywayidle.com' });
    assert.equal(getGameLang({ language: 'en' }), 'zh');
    assert.equal(isZhLang(), true);

    // 2. document.documentElement.lang when i18nextLng is absent
    setEnv({ ls: null, docLang: 'zh-Hans', hostname: 'www.milkywayidle.com' });
    assert.equal(getGameLang(), 'zh');

    setEnv({ ls: null, docLang: 'en-GB', hostname: 'www.milkywayidlecn.com' });
    assert.equal(getGameLang(), 'en');

    // 3. milkywayidlecn hostname when i18nextLng and docLang are absent
    setEnv({ ls: null, docLang: '', hostname: 'www.milkywayidlecn.com' });
    assert.equal(getGameLang(), 'zh');

    setEnv({ ls: null, docLang: '', hostname: 'test.milkywayidlecn.com' });
    assert.equal(getGameLang(), 'zh');

    // 4. reactGameCore.language / props.i18n.language when hostname is .com
    setEnv({ ls: null, docLang: '', hostname: 'www.milkywayidle.com' });
    assert.equal(getGameLang({ language: 'zh-TW' }), 'zh');
    assert.equal(getGameLang({ props: { i18n: { language: 'zh' } } }), 'zh');
    assert.equal(getGameLang({ props: { i18n: { language: 'en' } } }), 'en');

    // 5. Fallback to 'en'
    setEnv({ ls: null, docLang: '', hostname: 'www.milkywayidle.com' });
    assert.equal(getGameLang(), 'en');
    assert.equal(t('中文', 'English'), 'English');
    assert.equal(t('中文', 'English', 'zh'), '中文');
  } finally {
    setLangOverrideForTest(null);
    globalThis.localStorage = prevLS;
    globalThis.document = prevDoc;
    globalThis.location = prevLoc;
  }
});

test('v0.21.0 Gate 2: English mode (en) has ZERO Chinese characters across all 12 personal buffs, all 14 zones, labyrinth labels, and full WorldShell + MiniOverworld UI', () => {
  const env = setupMockShellDom('en');
  let shell = null;
  try {
    setLangOverrideForTest('en');
    const now = Date.UTC(2027, 0, 1, 12, 0, 0);
    const expiresAt = new Date(now + (2 * 3600 + 17 * 60 + 8) * 1000).toISOString();

    // All 12 personal buffs in EN mode: ZERO Chinese characters
    assert.equal(Object.keys(PERSONAL_BUFF_CATALOG).length, 12);
    for (const hrid of Object.keys(PERSONAL_BUFF_CATALOG)) {
      const fullName = formatPersonalBuffName(hrid, null, 'en');
      assert.doesNotMatch(fullName, CJK_RE, `Expected zero CJK in EN buff name for ${hrid}: ${fullName}`);

      const snap = readPersonalBuffsSnapshot(null, { characterBuffs: [{ hrid, expiresAt }] }, now);
      const pillLabel = formatPersonalBuffPillLabel(snap, now, 'en');
      assert.ok(pillLabel && pillLabel.startsWith('⏫ '));
      assert.doesNotMatch(pillLabel, CJK_RE, `Expected zero CJK in EN pill label for ${hrid}: ${pillLabel}`);
    }
    assert.equal(
      formatPersonalBuffPillLabel(
        readPersonalBuffsSnapshot(null, { characterBuffs: [{ hrid: '/personal_buff_types/action_speed', expiresAt }] }, now),
        now,
        'en',
      ),
      '⏫ Action Spd+15% 2h17m',
    );
    assert.equal(formatPersonalBuffPillLabel({ source: 'dom', domCount: 3, buffs: [] }, now, 'en'), '⏫ Personal ×3');

    // All 14 zones in EN mode: ZERO Chinese characters
    const allZones = Object.keys(ZONE_MAP);
    assert.equal(allZones.length, 14);
    for (const z of allZones) {
      const label = getZoneLabel(z, 'en');
      assert.ok(label.length > 0);
      assert.doesNotMatch(label, CJK_RE, `Expected zero CJK in EN zone label for ${z}: ${label}`);
    }

    // Labyrinth action labels in EN mode: ZERO Chinese characters
    const labCases = [
      { ...INITIAL_LABYRINTH_TELEMETRY, active: true, floor: 3, roomType: 'skilling', skillZone: 'cheesesmithing', roomProgress: 0.5, remainingSec: 45 },
      { ...INITIAL_LABYRINTH_TELEMETRY, active: true, floor: 5, roomType: 'combat', monsterId: 'shadow_archer', monsterName: getLabyrinthMonsterName('shadow_archer', 'en'), monsterLevel: 210 },
      { ...INITIAL_LABYRINTH_TELEMETRY, active: true, floor: 7, roomType: 'combat', monsterId: null, monsterName: null },
      { ...INITIAL_LABYRINTH_TELEMETRY, active: true, floor: 9, roomType: 'treasure' },
      { ...INITIAL_LABYRINTH_TELEMETRY, active: true, floor: 10, roomType: 'descend' },
    ];
    for (const lab of labCases) {
      const s = formatLabyrinthActionLabel(lab, 'en');
      assert.doesNotMatch(s, CJK_RE, `Expected zero CJK in EN labyrinth label: ${s}`);
    }
    assert.equal(formatLabyrinthHudSummary(labCases[0], 'en'), 'Labyrinth F3 · Cheesesmithing Room (50% · 45s)');
    assert.equal(formatLabyrinthHudSummary(labCases[2], 'en'), 'Labyrinth F7 · Labyrinth Foe');
    assert.equal(formatLabyrinthHudSummary(labCases[3], 'en'), 'Labyrinth F9 · Treasure Room');
    assert.equal(formatLabyrinthHudSummary(labCases[4], 'en'), 'Labyrinth F10 · Floor Exit (→ F11)');

    // Full WorldShell + MiniOverworld + Combat Banner + Downed Nameplate + Personal Buff Tooltip in EN mode
    shell = new PanoramicWorldShell(env.mockEngine, 'fullscreen', { onModeChange() {} });
    shell.mount();

    const snap = readPersonalBuffsSnapshot(
      null,
      { characterBuffs: [{ hrid: '/personal_buff_types/action_speed', expiresAt }] },
      now,
    );
    shell.updateState({
      ...INITIAL_MIRROR_STATE,
      updatedAt: now,
      zone: 'combat',
      actionName: 'Dragon Planet',
      characterName: 'Hero',
      personalBuffs: snap,
      combat: {
        ...INITIAL_MIRROR_STATE.combat,
        combatZoneId: 'dragon_planet',
        allies: [
          {
            id: 'ally_0',
            name: 'Hero',
            isAlly: true,
            monsterId: null,
            hp: 0,
            maxHp: 1000,
            mp: 100,
            maxMp: 300,
            alive: false,
            combatStyle: 'slash',
            weaponTier: 'astral',
            castingAbilityName: null,
            castProgress: 0,
            castSeq: 0,
          },
        ],
        enemies: [
          {
            id: 'enemy_0',
            name: 'Evergreen Dragon',
            isAlly: false,
            monsterId: 'evergreen_dragon',
            hp: 5000,
            maxHp: 10000,
            mp: 0,
            maxMp: 0,
            alive: true,
            combatStyle: 'magic_nature',
            weaponTier: 'novice',
            castingAbilityName: null,
            castProgress: 0,
            castSeq: 0,
          },
        ],
      },
    });

    // Hover personal buff pill in banner mode to render tooltip
    const pbPill = globalThis.document.getElementById('mwi-pw-personal-buff-pill');
    pbPill.dispatch('mouseenter');

    // Expand fullscreen to render combat labels & toolbar
    shell.openWorld();
    shell.refreshHud();

    const allStrings = collectAllUiStrings(env.body);
    assert.ok(allStrings.length > 20, 'Expected substantial UI surface strings');
    for (const str of allStrings) {
      assert.doesNotMatch(str, CJK_RE, `Stray Chinese character in EN mode UI: "${str}"`);
    }

    assert.equal(globalThis.document.getElementById('mwi-pw-appearance-btn').textContent, 'Look: Gear');
    shell.toggleAppearanceMode();
    assert.equal(globalThis.document.getElementById('mwi-pw-appearance-btn').textContent, 'Look: Outfit');
    assert.equal(globalThis.document.getElementById('mwi-pw-compact-hud-btn').textContent, 'Buffs: Pill');
    assert.equal(globalThis.document.getElementById('mwi-pw-overworld-btn').textContent, '🗺 World Map');
    assert.equal(globalThis.document.getElementById('mwi-pw-minimize-btn').textContent, '⤡ Minimize');
    assert.equal(globalThis.document.getElementById('mwi-pw-off-btn').textContent, '✕ Hide');
    assert.ok(allStrings.some((s) => s.includes('Hero [0/1000 · KO]')), 'Downed tag should show KO in EN');
    assert.ok(allStrings.some((s) => s.includes('⚔ Dragon Planet (1v1)')), 'Biome banner should show EN name only');
  } finally {
    shell?.destroy();
    setLangOverrideForTest(null);
    env.restore();
  }
});

test('v0.21.0 Gate 3: Chinese mode (zh) renders native Chinese labels & dynamic runtime language switching updates toolbar, overworld, and pills cleanly', () => {
  const env = setupMockShellDom('en');
  let shell = null;
  try {
    setLangOverrideForTest('zh');
    const now = Date.UTC(2027, 0, 1, 12, 0, 0);
    const expiresAt = new Date(now + (2 * 3600 + 17 * 60 + 8) * 1000).toISOString();

    assert.equal(getZoneLabel('milking', 'zh'), '神圣牧场');
    assert.equal(getZoneLabel('idle', 'zh'), '星光营地');
    assert.equal(
      formatLabyrinthHudSummary(
        { ...INITIAL_LABYRINTH_TELEMETRY, active: true, floor: 3, roomType: 'skilling', skillZone: 'cheesesmithing', roomProgress: 0.5 },
        'zh',
      ),
      '迷宫 F3 · 奶酪锻造房 (50%)',
    );
    assert.equal(formatPersonalBuffPillLabel({ source: 'dom', domCount: 2, buffs: [] }, now, 'zh'), '⏫ 个人×2');

    shell = new PanoramicWorldShell(env.mockEngine, 'fullscreen', { onModeChange() {} });
    shell.mount();
    const snap = readPersonalBuffsSnapshot(
      null,
      { characterBuffs: [{ hrid: '/personal_buff_types/action_speed', expiresAt }] },
      now,
    );
    shell.updateState({
      ...INITIAL_MIRROR_STATE,
      updatedAt: now,
      personalBuffs: snap,
    });

    assert.equal(globalThis.document.getElementById('mwi-pw-appearance-btn').textContent, '外观: 装备');
    shell.toggleAppearanceMode();
    assert.equal(globalThis.document.getElementById('mwi-pw-appearance-btn').textContent, '外观: 时装');
    assert.equal(globalThis.document.getElementById('mwi-pw-compact-hud-btn').textContent, 'Buff: 折叠');
    assert.equal(globalThis.document.getElementById('mwi-pw-overworld-btn').textContent, '🗺 世界地图');
    assert.equal(globalThis.document.getElementById('mwi-pw-minimize-btn').textContent, '⤡ 收起到顶部');
    assert.equal(globalThis.document.getElementById('mwi-pw-off-btn').textContent, '✕ 关闭背景');
    assert.equal(globalThis.document.getElementById('mwi-pw-personal-buff-pill').textContent, '⏫ 行动速度+15% 2h17m');

    // Dynamic runtime switch: zh -> en without remounting!
    setLangOverrideForTest('en');
    shell.updateState({
      ...INITIAL_MIRROR_STATE,
      updatedAt: now,
      personalBuffs: snap,
    });

    assert.equal(globalThis.document.getElementById('mwi-pw-appearance-btn').textContent, 'Look: Outfit');
    assert.equal(globalThis.document.getElementById('mwi-pw-compact-hud-btn').textContent, 'Buffs: Pill');
    assert.equal(globalThis.document.getElementById('mwi-pw-overworld-btn').textContent, '🗺 World Map');
    assert.equal(globalThis.document.getElementById('mwi-pw-minimize-btn').textContent, '⤡ Minimize');
    assert.equal(globalThis.document.getElementById('mwi-pw-off-btn').textContent, '✕ Hide');
    assert.equal(globalThis.document.getElementById('mwi-pw-personal-buff-pill').textContent, '⏫ Action Spd+15% 2h17m');
  } finally {
    shell?.destroy();
    setLangOverrideForTest(null);
    env.restore();
  }
});

test('v0.21.0 Gate 4: English MWI DOM parsing parity across all 13 skills, Idle, Enhancing, Labyrinth, Party, and Combat Zones', () => {
  const enCases = [
    ['Milking Cow', 'milking'],
    ['Foraging Star Fruit', 'foraging'],
    ['Woodcutting Arcane Tree', 'woodcutting'],
    ['Cheesesmithing Holy Cheese', 'cheesesmithing'],
    ['Crafting Astral Bow', 'crafting'],
    ['Tailoring Celestial Robe', 'tailoring'],
    ['Cooking Apple Pie', 'cooking'],
    ['Brewing Super Milking Tea', 'brewing'],
    ['Alchemy: Coinify', 'alchemy'],
    ['Transmute Crimson Cheese', 'alchemy'],
    ['Enhancing: Holy Cheese Brush +10', 'enhancing'],
    ['Labyrinth Floor 5', 'labyrinth'],
    ['Marketplace', 'market'],
    ['Dragon Planet (Party)', 'combat'],
    ['Battle #42', 'combat'],
    ['Doing Nothing', 'idle'],
    ['No Action', 'idle'],
    ['Idle', 'idle'],
  ];
  for (const [text, expected] of enCases) {
    assert.equal(classifyActionCategory(text), expected, `Failed EN action classification for "${text}"`);
  }

  assert.equal(classifyCombatZone('Dragon Planet (Party)'), 'dragon_planet');
  assert.equal(classifyCombatZone("Sorcerer's Tower"), 'sorcerers_tower');
  assert.equal(classifyCombatZone('Planet of the Eyes'), 'planet_of_the_eyes');
  assert.equal(classifyCombatZone('Constellation Temple'), 'constellation_temple');
  assert.equal(getLabyrinthMonsterName('shadow_archer', 'en'), 'Shadow Archer');
  assert.equal(getLabyrinthMonsterName('shadow_archer', 'zh'), '暗影弓手');
});
