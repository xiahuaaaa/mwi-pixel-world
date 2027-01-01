import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EMPTY_PERSONAL_BUFF_SNAPSHOT,
  extractPersonalBuffsFromObject,
  formatPersonalBuffBoost,
  formatPersonalBuffCountdown,
  formatPersonalBuffDetailedCountdown,
  formatPersonalBuffPillLabel,
  readPersonalBuffsDomCount,
  readPersonalBuffsFromElement,
  readPersonalBuffsSnapshot,
} from '../src/core/personal-buffs.ts';
import { INITIAL_MIRROR_STATE, extractGameCoreState } from '../src/core/state-mirror.ts';
import { DEFAULT_PREFERENCES } from '../src/core/storage.ts';
import { PanoramicWorldShell, SHELL_CSS } from '../src/world/shell.ts';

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

  const el = {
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
  };
  return el;
}

function collectText(el) {
  if (!el) return '';
  if (!el.children || el.children.length === 0) return el.textContent ?? '';
  return [el.textContent ?? '', ...el.children.map((c) => collectText(c))].filter(Boolean).join(' ');
}

test('v0.16.1 Personal Buff Pill Gate 1: Fiber/gameCore extraction (single, multiple, expireTime, startTime+duration, expired filter) & DOM count fallback', () => {
  const now = Date.UTC(2026, 11, 31, 10, 0, 0);

  // 1. gameCore.state extraction with expireTime, startTime+duration (ms & Go ns), and expired buff filtered out
  const gameCoreState = {
    state: {
      personalBuffs: [
        {
          typeHrid: '/buff_types/labyrinth_experience',
          ratioBoost: 0.15,
          flatBoost: 0,
          expireTime: new Date(now + (3 * 3600 + 35 * 60 + 58) * 1000).toISOString(),
        },
        {
          typeHrid: '/buff_types/efficiency',
          ratioBoost: 0.1,
          startTime: now - 10 * 60 * 1000,
          duration: 52 * 60 * 1000, // 42m remaining
        },
        {
          typeHrid: '/buff_types/gathering',
          ratioBoost: 0.2,
          startTime: now - 2 * 3600 * 1000,
          duration: 3600 * 1e9, // 1h in Go nanoseconds -> already expired!
        },
      ],
    },
  };

  const extracted = extractPersonalBuffsFromObject(gameCoreState, now);
  assert.equal(extracted.length, 2, 'Expired buff should be filtered out');
  // Sorted soonest-expiring first: efficiency (42m) before labyrinth_experience (3h35m58s)
  assert.equal(extracted[0].typeHrid, '/buff_types/efficiency');
  assert.equal(extracted[0].expireTime, now + 42 * 60 * 1000);
  assert.equal(formatPersonalBuffBoost(extracted[0]), '+10%');
  assert.equal(extracted[1].typeHrid, '/buff_types/labyrinth_experience');
  assert.equal(formatPersonalBuffBoost(extracted[1]), '+15%');

  // 2. extractGameCoreState also surfaces active personalBuffs
  const fiberSnap = extractGameCoreState({
    state: {
      character: { name: 'ScrollTester' },
      activePersonalBuffByHrid: {
        '/buff_types/wisdom': {
          buff: {
            typeHrid: '/buff_types/wisdom',
            ratioBoost: 0.15,
            startTime: Date.now() - 1000,
            duration: 3600 * 1e9, // 1h Go ns
          },
        },
      },
    },
  });
  assert.ok(fiberSnap?.personalBuffs?.length === 1);
  assert.equal(fiberSnap.personalBuffs[0].typeHrid, '/buff_types/wisdom');

  // 3. Direct React Fiber inspection on [class*="PersonalBuffs_personalBuffs"]
  const personalEl = createMockElement('div', { class: 'PersonalBuffs_personalBuffs__xyz' });
  const countEl = createMockElement('div', { class: 'PersonalBuffs_count__xyz', textContent: '2' });
  personalEl.appendChild(countEl);
  personalEl.__reactFiber$test = {
    memoizedProps: {},
    return: {
      memoizedProps: {
        buffs: [
          {
            typeHrid: '/buff_types/labyrinth_efficiency',
            ratioBoost: 0.12,
            expireTime: now + 42 * 60 * 1000 + 15 * 1000,
          },
        ],
      },
    },
  };
  const fromEl = readPersonalBuffsFromElement(personalEl, now);
  assert.equal(fromEl.length, 1);
  assert.equal(fromEl[0].typeHrid, '/buff_types/labyrinth_efficiency');

  // 4. DOM count fallback when Fiber has no timestamps
  const domOnlyRoot = createMockElement('div');
  const domOnlyPersonal = createMockElement('div', { class: 'PersonalBuffs_personalBuffs__abc' });
  domOnlyPersonal.appendChild(
    createMockElement('span', { class: 'PersonalBuffs_count__abc', textContent: '3' }),
  );
  domOnlyRoot.appendChild(domOnlyPersonal);
  assert.equal(readPersonalBuffsDomCount(domOnlyRoot), 3);

  const fallbackSnap = readPersonalBuffsSnapshot(domOnlyRoot, undefined, now);
  assert.equal(fallbackSnap.source, 'dom');
  assert.equal(fallbackSnap.domCount, 3);
  assert.equal(fallbackSnap.buffs.length, 0);
  assert.equal(formatPersonalBuffPillLabel(fallbackSnap, now), '⏫ Personal ×3');
});

test('v0.16.1 Personal Buff Pill Gate 2: countdown formatting (3h35m, 42m15s, <1m seconds, detailed tooltip, soonest-expiring selection)', () => {
  const now = Date.UTC(2026, 11, 31, 10, 0, 0);

  assert.equal(formatPersonalBuffCountdown((3 * 3600 + 35 * 60 + 58) * 1000), '3h35m');
  assert.equal(formatPersonalBuffCountdown((42 * 60 + 15) * 1000), '42m15s');
  assert.equal(formatPersonalBuffCountdown(45 * 1000), '45s');
  assert.equal(formatPersonalBuffCountdown(0), '0s');

  assert.equal(formatPersonalBuffDetailedCountdown((3 * 3600 + 35 * 60 + 58) * 1000), '3h 35m 58s');
  assert.equal(formatPersonalBuffDetailedCountdown((42 * 60 + 15) * 1000), '42m 15s');
  assert.equal(formatPersonalBuffDetailedCountdown(9 * 1000), '9s');

  // Single buff label
  const singleSnap = {
    source: 'fiber',
    domCount: 1,
    buffs: [
      {
        typeHrid: '/buff_types/labyrinth_experience',
        name: '迷宫经验 / Labyrinth XP',
        flatBoost: 0,
        ratioBoost: 0.15,
        expireTime: now + (3 * 3600 + 35 * 60 + 58) * 1000,
        startTime: null,
        duration: null,
      },
    ],
  };
  assert.equal(formatPersonalBuffPillLabel(singleSnap, now), '⏫ Labyrinth XP+15% 3h35m');

  // Multiple buffs -> shows count ×2 and soonest-expiring buff time (42m15s < 3h35m)
  const multiSnap = {
    source: 'fiber',
    domCount: 2,
    buffs: [
      singleSnap.buffs[0],
      {
        typeHrid: '/buff_types/efficiency',
        name: '效率 / Efficiency',
        flatBoost: 0,
        ratioBoost: 0.1,
        expireTime: now + (42 * 60 + 15) * 1000,
        startTime: null,
        duration: null,
      },
    ],
  };
  assert.equal(formatPersonalBuffPillLabel(multiSnap, now), '⏫ Efficiency+10% 42m15s (+1)');

  // 0 active buffs -> null (hidden)
  assert.equal(formatPersonalBuffPillLabel(EMPTY_PERSONAL_BUFF_SNAPSHOT, now), null);
});

test('v0.16.1 Personal Buff Pill Gate 3: pill auto-hide when 0, visible when >=1 with community buffs collapsed, hover tooltip, DOM fallback & zero reparenting', () => {
  assert.equal(DEFAULT_PREFERENCES.buffMode, 'collapsed');
  assert.match(SHELL_CSS, /#mwi-pw-personal-buff-pill\s*\{[^}]*display:\s*none/);
  assert.match(SHELL_CSS, /#mwi-pw-personal-buff-pill\.mwi-pw-personal-buff-visible\s*\{[^}]*display:\s*inline-flex/);
  assert.match(SHELL_CSS, /#mwi-pw-personal-buff-tooltip\s*\{/);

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
  for (let i = 0; i < 6; i++) {
    communityBuffs.appendChild(createMockElement('div', { class: 'CommunityBuff_buff__abc' }));
  }
  const personalBuffsDom = createMockElement('div', { class: 'PersonalBuffs_personalBuffs__abc' });
  const personalCountDom = createMockElement('div', { class: 'PersonalBuffs_count__abc', textContent: '0' });
  personalBuffsDom.appendChild(personalCountDom);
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
      const search = (root) => {
        if (root.id === id) return root;
        for (const c of root.children ?? []) {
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

    const controls = globalThis.document.getElementById('mwi-pw-top-controls');
    const personalPill = globalThis.document.getElementById('mwi-pw-personal-buff-pill');
    const personalTooltip = globalThis.document.getElementById('mwi-pw-personal-buff-tooltip');
    const communityPill = globalThis.document.getElementById('mwi-pw-buff-pill');
    const toggleBtn = globalThis.document.getElementById('mwi-pw-toggle-btn');

    assert.ok(controls && personalPill && personalTooltip && communityPill && toggleBtn);

    // #mwi-pw-personal-buff-pill lives inside #mwi-pw-top-controls with flex `order: -1`
    // so visual capsule order is [ ⏫ 3h35m ] [ ✦ Buff ×6 ] [ ⤢ ] while preserving baseline DOM order
    assert.equal(personalPill.parentElement, controls);
    assert.equal(communityPill.parentElement, controls);
    assert.equal(toggleBtn.parentElement, controls);
    assert.match(SHELL_CSS, /#mwi-pw-personal-buff-pill\s*\{[^}]*order:\s*-1/);

    // 1. 0 active personal buffs -> hidden, community buffs stay collapsed
    assert.equal(shell.getBuffMode(), 'collapsed');
    assert.equal(communityPill.classList.contains('mwi-pw-buff-pill-visible'), true);
    assert.equal(personalPill.classList.contains('mwi-pw-personal-buff-visible'), false);
    assert.equal(personalPill.style.display, 'none');

    // 2. Push 2 active personal buffs via updateState -> visible with soonest countdown, community buffs still collapsed
    const now = Date.now();
    shell.updateState({
      ...INITIAL_MIRROR_STATE,
      updatedAt: now,
      personalBuffs: {
        source: 'fiber',
        domCount: 2,
        buffs: [
          {
            typeHrid: '/buff_types/labyrinth_experience',
            name: '迷宫经验 / Labyrinth XP',
            flatBoost: 0,
            ratioBoost: 0.15,
            expireTime: now + (3 * 3600 + 35 * 60 + 58) * 1000,
            startTime: null,
            duration: null,
          },
          {
            typeHrid: '/buff_types/efficiency',
            name: '效率 / Efficiency',
            flatBoost: 0,
            ratioBoost: 0.1,
            expireTime: now + (42 * 60 + 15) * 1000,
            startTime: null,
            duration: null,
          },
        ],
      },
    });

    assert.equal(personalPill.classList.contains('mwi-pw-personal-buff-visible'), true);
    assert.equal(personalPill.style.display, '');
    assert.equal(personalPill.textContent, '⏫ Efficiency+10% 42m15s (+1)');
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), false);
    assert.equal(personalBuffsDom.parentElement, communityBuffs, 'Must NEVER reparent PersonalBuffs_personalBuffs');

    // 3. Hovering personal pill shows frosted dark-blue tooltip with every active buff, boost & detailed time
    personalPill.dispatch('mouseenter');
    assert.equal(personalTooltip.classList.contains('mwi-pw-personal-buff-tooltip-open'), true);
    const tipText = collectText(personalTooltip);
    assert.match(tipText, /Labyrinth XP/);
    assert.match(tipText, /\+15%/);
    assert.match(tipText, /3h 35m 5[78]s/);
    assert.match(tipText, /Efficiency/);
    assert.match(tipText, /\+10%/);
    assert.match(tipText, /42m 1[45]s/);

    personalPill.dispatch('mouseleave');
    assert.equal(personalTooltip.classList.contains('mwi-pw-personal-buff-tooltip-open'), false);

    // 4. DOM fallback mode (count = 2, no Fiber timestamps) -> shows '⏫ Personal ×2' & clicking expands buffs popup
    shell.updatePersonalBuffs({ source: 'dom', domCount: 2, buffs: [] }, now);
    assert.equal(personalPill.classList.contains('mwi-pw-personal-buff-visible'), true);
    assert.equal(personalPill.textContent, '⏫ Personal ×2');
    personalPill.click();
    assert.equal(shell.isBuffsExpanded(), true);
    personalPill.click();
    assert.equal(shell.isBuffsExpanded(), false);

    // 5. Dropping back to 0 buffs hides pill again cleanly
    shell.updatePersonalBuffs(EMPTY_PERSONAL_BUFF_SNAPSHOT, now);
    assert.equal(personalPill.classList.contains('mwi-pw-personal-buff-visible'), false);
    assert.equal(personalPill.style.display, 'none');

    shell.destroy();
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});
