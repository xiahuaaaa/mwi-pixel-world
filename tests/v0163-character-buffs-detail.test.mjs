import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PERSONAL_BUFF_CATALOG,
  extractPersonalBuffsFromObject,
  formatPersonalBuffBoost,
  formatPersonalBuffPillLabel,
  readPersonalBuffsFromElement,
  readPersonalBuffsSnapshot,
} from '../src/core/personal-buffs.ts';
import {
  INITIAL_MIRROR_STATE,
  MwiStateMirror,
  extractGameCoreState,
} from '../src/core/state-mirror.ts';
import { PanoramicWorldShell } from '../src/world/shell.ts';

function createMockClassList() {
  const set = new Set();
  return {
    add(...tokens) {
      for (const t of tokens) set.add(t);
    },
    remove(...tokens) {
      for (const t of tokens) set.delete(t);
    },
    toggle(token, force) {
      if (force === undefined) {
        if (set.has(token)) {
          set.delete(token);
          return false;
        }
        set.add(token);
        return true;
      }
      if (force) set.add(token);
      else set.delete(token);
      return force;
    },
    contains(token) {
      return set.has(token);
    },
  };
}

function createMockElement(tagName, attrs = {}) {
  const listeners = new Map();
  const attributes = new Map(Object.entries(attrs));
  const styleProps = new Map();
  const style = new Proxy(
    {
      setProperty(k, v) {
        styleProps.set(k, String(v));
      },
      getPropertyValue(k) {
        return styleProps.get(k) ?? '';
      },
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return styleProps.get(String(prop)) ?? '';
      },
      set(_target, prop, value) {
        styleProps.set(String(prop), String(value));
        return true;
      },
    },
  );

  return {
    tagName: tagName.toUpperCase(),
    id: attrs.id ?? '',
    className: attrs.class ?? '',
    classList: createMockClassList(),
    style,
    children: [],
    parentElement: null,
    isConnected: true,
    textContent: attrs.textContent ?? '',
    title: '',
    clientWidth: attrs.rect?.width ?? 0,
    clientHeight: attrs.rect?.height ?? 0,
    _rect: attrs.rect ?? { left: 0, top: 0, width: 0, height: 0 },
    get firstChild() {
      return this.children[0] ?? null;
    },
    get childElementCount() {
      return this.children.length;
    },
    getBoundingClientRect() {
      const r = this._rect;
      return {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        right: r.left + r.width,
        bottom: r.top + r.height,
      };
    },
    appendChild(child) {
      if (child.parentElement) {
        const idx = child.parentElement.children.indexOf(child);
        if (idx >= 0) child.parentElement.children.splice(idx, 1);
      }
      child.parentElement = this;
      this.children.push(child);
      return child;
    },
    append(...nodes) {
      for (const node of nodes) this.appendChild(node);
    },
    insertBefore(child, ref) {
      if (child.parentElement) {
        const oldIdx = child.parentElement.children.indexOf(child);
        if (oldIdx >= 0) child.parentElement.children.splice(oldIdx, 1);
      }
      child.parentElement = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    },
    remove() {
      if (this.parentElement) {
        const idx = this.parentElement.children.indexOf(this);
        if (idx >= 0) this.parentElement.children.splice(idx, 1);
        this.parentElement = null;
      }
      this.isConnected = false;
    },
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentElement;
      }
      return false;
    },
    setAttribute(k, v) {
      attributes.set(k, String(v));
    },
    getAttribute(k) {
      return attributes.get(k) ?? null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type) {
      for (const fn of listeners.get(type) ?? []) {
        fn({ stopPropagation() {}, target: this });
      }
    },
    click() {
      this.dispatch('click');
    },
    querySelector(selector) {
      const classMatch = selector.match(/\[class\*="([^"]+)"\]/);
      const stack = [...this.children];
      while (stack.length > 0) {
        const node = stack.shift();
        if (selector.startsWith('#') && node.id === selector.slice(1)) return node;
        if (classMatch && node.className.includes(classMatch[1])) return node;
        if (node.children?.length) stack.push(...node.children);
      }
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };
}

function collectText(el) {
  if (!el) return '';
  if (!el.children || el.children.length === 0) return el.textContent ?? '';
  return [el.textContent ?? '', ...el.children.map((c) => collectText(c))].filter(Boolean).join(' ');
}

test('v0.16.3 Gate 1: all 12 official /personal_buff_types/* HRIDs resolve exact name, shortName & boostPct from { hrid, expiresAt }', () => {
  const now = Date.UTC(2026, 11, 31, 13, 0, 0);
  const expiresAt = new Date(now + (3 * 3600 + 35 * 60 + 58) * 1000).toISOString();

  const expected12 = [
    ['/personal_buff_types/action_speed', '行动速度', '行动速度 / Action Speed', '+15%'],
    ['/personal_buff_types/attack_speed', '攻击速度', '攻击速度 / Attack Speed', '+15%'],
    ['/personal_buff_types/cast_speed', '施法速度', '施法速度 / Cast Speed', '+15%'],
    ['/personal_buff_types/combat_drop', '战斗掉落', '战斗掉落 / Combat Drop', '+15%'],
    ['/personal_buff_types/critical_rate', '暴击率', '暴击率 / Critical Rate', '+10%'],
    ['/personal_buff_types/damage', '伤害', '伤害 / Damage', '+8%'],
    ['/personal_buff_types/efficiency', '效率', '效率 / Efficiency', '+14%'],
    ['/personal_buff_types/gathering', '采集数量', '采集数量 / Gathering', '+18%'],
    ['/personal_buff_types/gourmet', '美食', '美食 / Gourmet', '+10%'],
    ['/personal_buff_types/processing', '加工', '加工 / Processing', '+16%'],
    ['/personal_buff_types/rare_find', '稀有发现', '稀有发现 / Rare Find', '+60%'],
    ['/personal_buff_types/wisdom', '经验', '经验 / Wisdom', '+20%'],
  ];

  assert.equal(Object.keys(PERSONAL_BUFF_CATALOG).length, 12);

  for (const [hrid, shortName, fullName, expectedBoost] of expected12) {
    const entries = extractPersonalBuffsFromObject(
      { characterBuffs: [{ hrid, expiresAt }] },
      now,
    );
    assert.equal(entries.length, 1, `Expected 1 entry for ${hrid}`);
    assert.equal(entries[0].typeHrid, hrid);
    assert.equal(entries[0].shortName, shortName);
    assert.equal(entries[0].name, fullName);
    assert.equal(formatPersonalBuffBoost(entries[0]), expectedBoost);
    assert.equal(entries[0].expireTime, Date.parse(expiresAt));
  }
});

test('v0.16.3 Gate 2: real MWI characterBuffs extraction from DOM Fiber memoizedProps (up to 20 hops) and gameCore.state + personalActionTypeBuffsDict dynamic fallback', () => {
  const now = Date.UTC(2026, 11, 31, 13, 0, 0);
  const exp1 = new Date(now + (3 * 3600 + 35 * 60 + 58) * 1000).toISOString();
  const exp2 = new Date(now + (42 * 60 + 15) * 1000).toISOString();

  // 1. DOM Fiber return-chain traversal up to 19 hops (Header / PersonalBuffs component memoizedProps.characterBuffs)
  const root = createMockElement('div');
  const personalEl = createMockElement('div', { class: 'PersonalBuffs_personalBuffs__live' });
  personalEl.appendChild(createMockElement('div', { class: 'PersonalBuffs_count__live', textContent: '1' }));
  root.appendChild(personalEl);

  let fiberNode = {
    memoizedProps: {
      characterBuffs: [{ hrid: '/personal_buff_types/action_speed', expiresAt: exp1 }],
    },
  };
  for (let i = 0; i < 18; i++) {
    fiberNode = { memoizedProps: {}, return: fiberNode };
  }
  personalEl.__reactFiber$live = fiberNode;

  const fromFiber = readPersonalBuffsFromElement(personalEl, now);
  assert.equal(fromFiber.length, 1);
  assert.equal(fromFiber[0].typeHrid, '/personal_buff_types/action_speed');
  assert.equal(fromFiber[0].shortName, '行动速度');
  assert.equal(formatPersonalBuffBoost(fromFiber[0]), '+15%');

  const fiberSnap = readPersonalBuffsSnapshot(root, undefined, now);
  assert.equal(fiberSnap.source, 'fiber');
  assert.equal(formatPersonalBuffPillLabel(fiberSnap, now), '⏫ 行动速度+15% 3h35m');

  // 2. gameCore.state extraction with characterBuffs + personalActionTypeBuffsDict dynamic fallback for future unknown HRID
  const gameCoreState = {
    character: { name: 'LabyrinthRunner' },
    characterActions: [{ actionHrid: '/actions/milking/cow', progress: 0.25 }],
    characterBuffs: [
      { hrid: '/personal_buff_types/rare_find', expiresAt: exp1 },
      { hrid: '/personal_buff_types/astral_luck', expiresAt: exp2 },
    ],
    personalActionTypeBuffsDict: {
      '/action_types/milking': [
        { typeHrid: '/buff_types/astral_luck', flatBoost: 0.25, ratioBoost: 0 },
      ],
    },
  };

  const extracted = extractPersonalBuffsFromObject(gameCoreState, now);
  assert.equal(extracted.length, 2);
  // Soonest first: astral_luck (42m15s) before rare_find (3h35m58s)
  assert.equal(extracted[0].typeHrid, '/personal_buff_types/astral_luck');
  assert.equal(formatPersonalBuffBoost(extracted[0]), '+25%');
  assert.equal(extracted[1].typeHrid, '/personal_buff_types/rare_find');
  assert.equal(formatPersonalBuffBoost(extracted[1]), '+60%');

  // extractGameCoreState also surfaces characterBuffs
  const gcSnap = extractGameCoreState({ state: gameCoreState });
  assert.ok(gcSnap?.personalBuffs?.length === 2);

  // MwiStateMirror.pollOnce() passes liveSkillingHit.state into readPersonalBuffsSnapshot
  const domRoot = createMockElement('div');
  const reactRoot = createMockElement('div', { id: 'root' });
  const domPersonal = createMockElement('div', { class: 'PersonalBuffs_personalBuffs__mwi' });
  domPersonal.appendChild(createMockElement('span', { class: 'PersonalBuffs_count__mwi', textContent: '2' }));
  domRoot.append(reactRoot, domPersonal);
  reactRoot._reactRootContainer = {
    current: {
      stateNode: {
        state: gameCoreState,
      },
    },
  };

  const mirror = new MwiStateMirror({ root: domRoot });
  const polled = mirror.pollOnce();
  assert.equal(polled.personalBuffs?.source, 'fiber');
  assert.equal(polled.personalBuffs?.buffs.length, 2);
});

test('v0.16.3 Gate 3: pill label formatting (single, boost-less, <1h, <1m, multi +N, DOM fallback)', () => {
  const now = Date.UTC(2026, 11, 31, 13, 0, 0);

  // Single buff >= 1h
  const single = readPersonalBuffsSnapshot(
    null,
    {
      characterBuffs: [
        { hrid: '/personal_buff_types/action_speed', expiresAt: new Date(now + (3 * 3600 + 35 * 60 + 58) * 1000).toISOString() },
      ],
    },
    now,
  );
  assert.equal(formatPersonalBuffPillLabel(single, now), '⏫ 行动速度+15% 3h35m');

  // Single buff < 1h
  const underHour = readPersonalBuffsSnapshot(
    null,
    {
      characterBuffs: [
        { hrid: '/personal_buff_types/wisdom', expiresAt: new Date(now + (42 * 60 + 15) * 1000).toISOString() },
      ],
    },
    now,
  );
  assert.equal(formatPersonalBuffPillLabel(underHour, now), '⏫ 经验+20% 42m15s');

  // Single buff < 1m
  const underMin = readPersonalBuffsSnapshot(
    null,
    {
      characterBuffs: [
        { hrid: '/personal_buff_types/damage', expiresAt: new Date(now + 45 * 1000).toISOString() },
      ],
    },
    now,
  );
  assert.equal(formatPersonalBuffPillLabel(underMin, now), '⏫ 伤害+8% 45s');

  // Boost-less unknown buff omits boost cleanly
  const noBoost = readPersonalBuffsSnapshot(
    null,
    {
      characterBuffs: [
        { hrid: '/personal_buff_types/mystery_scroll', expiresAt: new Date(now + (3 * 3600 + 35 * 60) * 1000).toISOString() },
      ],
    },
    now,
  );
  assert.equal(formatPersonalBuffPillLabel(noBoost, now), '⏫ Mystery Scroll 3h35m');

  // Multi-buff shows soonest-expiring buff + (+N)
  const multi = readPersonalBuffsSnapshot(
    null,
    {
      characterBuffs: [
        { hrid: '/personal_buff_types/wisdom', expiresAt: new Date(now + (5 * 3600) * 1000).toISOString() },
        { hrid: '/personal_buff_types/action_speed', expiresAt: new Date(now + (3 * 3600 + 35 * 60) * 1000).toISOString() },
      ],
    },
    now,
  );
  assert.equal(formatPersonalBuffPillLabel(multi, now), '⏫ 行动速度+15% 3h35m (+1)');

  // DOM fallback when no structured characterBuffs
  assert.equal(
    formatPersonalBuffPillLabel({ source: 'dom', domCount: 2, buffs: [] }, now),
    '⏫ 个人×2',
  );
});

test('v0.16.3 Gate 4: shell renders detailed pill & hover tooltip for characterBuffs without reparenting React DOM', () => {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevIO = globalThis.IntersectionObserver;
  const prevMO = globalThis.MutationObserver;

  const head = createMockElement('head');
  const body = createMockElement('body');
  const header = createMockElement('header', {
    class: 'Header_header__abc',
    rect: { left: 0, top: 0, width: 1600, height: 120 },
  });
  const leftHeader = createMockElement('div', {
    class: 'Header_leftHeader__abc',
    rect: { left: 0, top: 0, width: 560, height: 120 },
  });
  const actionInfo = createMockElement('div', {
    class: 'Header_actionInfo__abc',
    rect: { left: 120, top: 0, width: 440, height: 120 },
  });
  const myActions = createMockElement('div', {
    class: 'Header_myActions__abc',
    rect: { left: 120, top: 8, width: 340, height: 52 },
  });
  const communityBuffs = createMockElement('div', {
    class: 'Header_communityBuffs__abc',
    rect: { left: 500, top: 8, width: 240, height: 32 },
  });
  const personalBuffsDom = createMockElement('div', { class: 'PersonalBuffs_personalBuffs__abc' });
  personalBuffsDom.appendChild(createMockElement('div', { class: 'PersonalBuffs_count__abc', textContent: '2' }));
  communityBuffs.appendChild(personalBuffsDom);

  const rightHeader = createMockElement('div', {
    class: 'Header_rightHeader__abc',
    rect: { left: 1340, top: 0, width: 260, height: 120 },
  });

  actionInfo.append(myActions, communityBuffs);
  leftHeader.appendChild(actionInfo);
  header.append(leftHeader, rightHeader);
  body.appendChild(header);

  globalThis.document = {
    head,
    body,
    documentElement: body,
    createElement: (tag) => createMockElement(tag),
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

  try {
    const shell = new PanoramicWorldShell(mockEngine, 'fullscreen', { onModeChange() {} });
    shell.mount();

    const now = Date.now();
    const snap = readPersonalBuffsSnapshot(
      null,
      {
        characterBuffs: [
          { hrid: '/personal_buff_types/action_speed', expiresAt: new Date(now + (3 * 3600 + 35 * 60 + 58) * 1000).toISOString() },
          { hrid: '/personal_buff_types/rare_find', expiresAt: new Date(now + (5 * 3600 + 12 * 60 + 5) * 1000).toISOString() },
        ],
      },
      now,
    );

    shell.updateState({
      ...INITIAL_MIRROR_STATE,
      updatedAt: now,
      personalBuffs: snap,
    });

    const pill = globalThis.document.getElementById('mwi-pw-personal-buff-pill');
    const tooltip = globalThis.document.getElementById('mwi-pw-personal-buff-tooltip');
    assert.ok(pill && tooltip);
    assert.equal(pill.textContent, '⏫ 行动速度+15% 3h35m (+1)');
    assert.equal(personalBuffsDom.parentElement, communityBuffs, 'Must NEVER reparent PersonalBuffs_personalBuffs');

    pill.dispatch('mouseenter');
    const tipText = collectText(tooltip);
    assert.match(tipText, /行动速度 \/ Action Speed/);
    assert.match(tipText, /\+15%/);
    assert.match(tipText, /3h 35m 5[78]s/);
    assert.match(tipText, /稀有发现 \/ Rare Find/);
    assert.match(tipText, /\+60%/);
    assert.match(tipText, /5h 12m 0[45]s/);

    shell.destroy();
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});
