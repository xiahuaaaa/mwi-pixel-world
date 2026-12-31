import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BUFF_LAYOUT_MODES,
  DEFAULT_PREFERENCES,
  STORAGE_KEY,
  createStorageAdapter,
  cycleBuffLayoutMode,
  loadPreferences,
  normalizePreferences,
  savePreferences,
} from '../src/core/storage.ts';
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
    textContent: '',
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
    click() {
      for (const fn of listeners.get('click') ?? []) {
        fn({ stopPropagation() {}, target: this });
      }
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

test('v0.16.1 Gate 1: tri-state buffMode normalization, legacy compactHud migration, GM persistence & cycling', () => {
  assert.deepEqual(BUFF_LAYOUT_MODES, ['docked', 'collapsed', 'native']);
  assert.equal(DEFAULT_PREFERENCES.buffMode, 'docked');
  assert.equal(DEFAULT_PREFERENCES.compactHud, true);

  // Cycling: docked -> collapsed -> native -> docked
  assert.equal(cycleBuffLayoutMode('docked'), 'collapsed');
  assert.equal(cycleBuffLayoutMode('collapsed'), 'native');
  assert.equal(cycleBuffLayoutMode('native'), 'docked');

  // Legacy migration when buffMode is absent
  const legacyFalse = normalizePreferences({ compactHud: false });
  assert.equal(legacyFalse.buffMode, 'native');
  assert.equal(legacyFalse.compactHud, false);

  const legacyTrue = normalizePreferences({ compactHud: true });
  assert.equal(legacyTrue.buffMode, 'docked');
  assert.equal(legacyTrue.compactHud, true);

  // Explicit buffMode always keeps compactHud synchronized (buffMode !== 'native')
  assert.equal(normalizePreferences({ buffMode: 'docked', compactHud: false }).compactHud, true);
  assert.equal(normalizePreferences({ buffMode: 'collapsed', compactHud: false }).compactHud, true);
  assert.equal(normalizePreferences({ buffMode: 'native', compactHud: true }).compactHud, false);

  // GM storage persistence round-trip
  const gmStore = new Map();
  const adapter = createStorageAdapter({
    gm: {
      getValue: (k) => gmStore.get(k),
      setValue: (k, v) => gmStore.set(k, v),
    },
    localStorage: null,
  });

  assert.equal(loadPreferences(adapter).buffMode, 'docked');
  savePreferences({ buffMode: 'collapsed' }, adapter);
  assert.equal(loadPreferences(adapter).buffMode, 'collapsed');
  assert.equal(loadPreferences(adapter).compactHud, true);

  savePreferences({ buffMode: 'native' }, adapter);
  assert.equal(loadPreferences(adapter).buffMode, 'native');
  assert.equal(loadPreferences(adapter).compactHud, false);

  savePreferences({ buffMode: 'docked' }, adapter);
  assert.equal(loadPreferences(adapter).buffMode, 'docked');
  assert.equal(loadPreferences(adapter).compactHud, true);
  assert.ok(gmStore.has(STORAGE_KEY));
});

test('v0.16.1 Gate 2: CSS rules keep docked Header_communityBuffs always visible, constrained, hide pill, and never set overflow:hidden on host', () => {
  // Desktop docked rule keeps buffs always visible & interactive below Header_myActions
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\.mwi-pw-buff-docked\s+\[class\*="Header_communityBuffs"\][\s\S]*?top:\s*var\(--mwi-pw-buff-dock-top,\s*72px\)[\s\S]*?left:\s*var\(--mwi-pw-buff-dock-left,\s*112px\)[\s\S]*?max-width:\s*min\(410px,\s*34vw\)[\s\S]*?z-index:\s*6[\s\S]*?overflow-x:\s*auto[\s\S]*?scrollbar-width:\s*none[\s\S]*?opacity:\s*1[\s\S]*?visibility:\s*visible[\s\S]*?pointer-events:\s*auto[\s\S]*?transform:\s*none/,
    'Expected desktop docked Header_communityBuffs CSS rules',
  );

  // Redundant buff pill explicitly hidden in docked mode
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-buff-docked\s+#mwi-pw-buff-pill\s*\{[^}]*display:\s*none\s*!important/,
    'Expected #mwi-pw-buff-pill hidden when .mwi-pw-buff-docked is active',
  );

  // Narrow / mobile (< 820px) docked strip
  assert.match(
    SHELL_CSS,
    /@media\s*\(max-width:\s*819px\)[\s\S]*?\.mwi-pw-header-host\.mwi-pw-compact-hud\.mwi-pw-buff-docked\s+\[class\*="Header_communityBuffs"\][\s\S]*?bottom:\s*4px[\s\S]*?left:\s*6px[\s\S]*?max-width:\s*calc\(100vw\s*-\s*12px\)[\s\S]*?overflow-x:\s*auto[\s\S]*?opacity:\s*1[\s\S]*?pointer-events:\s*auto/,
    'Expected mobile docked Header_communityBuffs CSS rules',
  );

  // Strict tooltip & QuestModal safety: .mwi-pw-header-host never uses overflow:hidden
  const hostBlocks = [...SHELL_CSS.matchAll(/\.mwi-pw-header-host[^{]*\{([^}]*)\}/g)];
  for (const match of hostBlocks) {
    assert.equal(
      /overflow\s*:\s*hidden/i.test(match[1]),
      false,
      `.mwi-pw-header-host rule must not set overflow: hidden: ${match[0]}`,
    );
  }
});

test('v0.16.1 Gate 3: shell docked mode, zero DOM reparenting, pill visibility, toolbar tri-state cycle & clearZone coupling', () => {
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
  // Docked community buffs slightly wider than myActions (right = 520 vs myActions right = 460)
  const communityBuffs = createMockElement('div', {
    class: 'Header_communityBuffs__abc',
    rect: { left: 120, top: 64, width: 400, height: 28 },
  });
  for (let i = 0; i < 5; i++) {
    communityBuffs.appendChild(createMockElement('div', { class: 'CommunityBuff_buff__abc' }));
  }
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

  const buffModeLog = [];
  try {
    const shell = new PanoramicWorldShell(mockEngine, 'fullscreen', {
      onModeChange() {},
      onBuffModeChange(mode) {
        buffModeLog.push(mode);
      },
    });
    shell.mount();

    const pill = globalThis.document.getElementById('mwi-pw-buff-pill');
    const toolbarBtn = globalThis.document.getElementById('mwi-pw-compact-hud-btn');
    assert.ok(pill);
    assert.ok(toolbarBtn);

    // 1. Default mode is 'docked': class present, pill hidden, zero DOM reparenting
    assert.equal(shell.getBuffMode(), 'docked');
    assert.equal(shell.getCompactHud(), true);
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), true);
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), true);
    assert.equal(pill.classList.contains('mwi-pw-buff-pill-visible'), false);
    assert.equal(communityBuffs.parentElement, actionInfo);
    assert.equal(toolbarBtn.textContent, 'Buff: 挪位');
    assert.match(toolbarBtn.title, /Buffs Docked Below Action Bar/);

    // 2. Dynamic CSS dock variables & clearZone coupling account for docked buffs right edge (520 + 12 = 532)
    assert.equal(header.style.getPropertyValue('--mwi-pw-buff-dock-left'), '120px');
    assert.equal(header.style.getPropertyValue('--mwi-pw-buff-dock-top'), '64px');
    const dockedFraming = shell.getLastBannerFraming();
    assert.ok(dockedFraming);
    assert.equal(dockedFraming.clearZoneApplied, true);
    // clearZone = [532, 1332] -> center = 932 -> viewportLeft = 932 - 240 = 692 >= 532
    assert.ok(dockedFraming.viewportLeft >= 532, `Expected viewportLeft >= 532, got ${dockedFraming.viewportLeft}`);
    assert.ok(dockedFraming.viewportLeft + dockedFraming.viewportWidth <= 1332);

    // 3. Click toolbar button -> 'collapsed': docked class removed, pill shown, clearZone shrinks back to myActions (460 + 8 = 468)
    toolbarBtn.click();
    assert.equal(shell.getBuffMode(), 'collapsed');
    assert.equal(shell.getCompactHud(), true);
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), true);
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), false);
    assert.equal(pill.classList.contains('mwi-pw-buff-pill-visible'), true);
    assert.equal(communityBuffs.parentElement, actionInfo);
    assert.equal(toolbarBtn.textContent, 'Buff: 折叠');
    assert.match(toolbarBtn.title, /Buffs Collapsed to Pill/);
    const collapsedFraming = shell.getLastBannerFraming();
    assert.ok(collapsedFraming);
    assert.equal(collapsedFraming.clearZoneApplied, true);
    // clearZone = [468, 1332] -> center = 900 -> viewportLeft = 900 - 240 = 660 < docked viewportLeft (692)
    assert.ok(collapsedFraming.viewportLeft < dockedFraming.viewportLeft);

    // 4. Click toolbar button -> 'native': both compact & docked removed, pill hidden
    toolbarBtn.click();
    assert.equal(shell.getBuffMode(), 'native');
    assert.equal(shell.getCompactHud(), false);
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), false);
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), false);
    assert.equal(pill.classList.contains('mwi-pw-buff-pill-visible'), false);
    assert.equal(communityBuffs.parentElement, actionInfo);
    assert.equal(toolbarBtn.textContent, 'Buff: 原生');
    assert.match(toolbarBtn.title, /Native Header Layout/);
    assert.equal(shell.getLastBannerFraming()?.clearZoneApplied, false);

    // 5. Click toolbar button -> wraps back to 'docked'
    toolbarBtn.click();
    assert.equal(shell.getBuffMode(), 'docked');
    assert.equal(shell.getCompactHud(), true);
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), true);
    assert.equal(pill.classList.contains('mwi-pw-buff-pill-visible'), false);
    assert.deepEqual(buffModeLog, ['collapsed', 'native', 'docked']);

    // 6. Fullscreen & destroy cleanly remove mwi-pw-buff-docked and CSS vars
    shell.openWorld();
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), false);
    assert.equal(header.style.getPropertyValue('--mwi-pw-buff-dock-left'), '');
    assert.equal(header.style.getPropertyValue('--mwi-pw-buff-dock-top'), '');

    shell.minimizeToBanner();
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), true);

    shell.destroy();
    assert.equal(header.classList.contains('mwi-pw-buff-docked'), false);
    assert.equal(header.style.getPropertyValue('--mwi-pw-buff-dock-left'), '');
    assert.equal(header.style.getPropertyValue('--mwi-pw-buff-dock-top'), '');
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});
