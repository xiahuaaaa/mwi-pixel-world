import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_PREFERENCES,
  STORAGE_KEY,
  createStorageAdapter,
  loadPreferences,
  normalizePreferences,
  savePreferences,
} from '../src/core/storage.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../src/render/webgl2-batcher.ts';
import {
  FOCAL_CENTER_X,
  MIN_CLEAR_ZONE_WIDTH_PX,
  computeBannerFraming,
} from '../src/world/banner-framing.ts';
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
    dispatchEvent(type) {
      for (const fn of listeners.get(type) ?? []) {
        fn({ type, stopPropagation() {}, target: this });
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

test('v0.11.0 clear-zone framing: centers viewport inside [clearZone.left, clearZone.right] with 1:1 square pixels & graceful fallbacks', () => {
  const expectedAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT; // 16 / 9

  // 1. Desktop wide clear zone (canvasWidth <= clearWidth)
  // Header 1600x120 -> scale = 1.0, canvasWidth = 480; clearZone = [660, 1340] (width = 680)
  const wide = computeBannerFraming(1600, 120, { clearZone: { left: 660, right: 1340 } });
  assert.equal(wide.isDesktop, true);
  assert.equal(wide.clearZoneApplied, true);
  assert.ok(Math.abs(wide.canvasWidth / wide.canvasHeight - expectedAspect) < 1e-6);
  assert.equal(wide.viewportWidth, 480);
  // Centered at (660 + 1340) / 2 = 1000 -> viewportLeft = 1000 - 240 = 760
  assert.ok(Math.abs(wide.viewportLeft - 760) < 1e-6);
  assert.ok(wide.viewportLeft >= 660 && wide.viewportLeft + wide.viewportWidth <= 1340);
  assert.equal(wide.edgeFeather, true);

  // 2. Desktop tighter clear zone (canvasWidth > clearWidth >= 220)
  // Header 1440x130 -> scale = 130/120, canvasWidth = 520; clearZone = [660, 1080] (width = 420)
  const tight = computeBannerFraming(1440, 130, { clearZone: { left: 660, right: 1080 } });
  assert.equal(tight.clearZoneApplied, true);
  assert.ok(Math.abs(tight.canvasWidth / tight.canvasHeight - expectedAspect) < 1e-6);
  assert.equal(tight.viewportWidth, 420);
  assert.ok(Math.abs(tight.viewportLeft - 660) < 1e-6);
  assert.ok(tight.viewportLeft >= 660 && tight.viewportLeft + tight.viewportWidth <= 1080);
  // Focal X (240) stays dead-center inside the cropped viewport
  assert.ok(Math.abs((tight.visibleXMin + tight.visibleXMax) / 2 - FOCAL_CENTER_X) < 1e-6);

  // 3. Narrow clear zone (< MIN_CLEAR_ZONE_WIDTH_PX = 220) -> graceful fallback to centered desktop
  const narrow = computeBannerFraming(1440, 120, {
    clearZone: { left: 700, right: 700 + MIN_CLEAR_ZONE_WIDTH_PX - 10 },
  });
  assert.equal(narrow.clearZoneApplied, false);
  assert.ok(Math.abs(narrow.viewportLeft - (1440 - narrow.viewportWidth) / 2) < 1e-6);

  // 4. Mobile (< 820px) ignores clearZone -> zero horizontal overflow (centered when canvasWidth <= w, full-width otherwise)
  const mobileShort = computeBannerFraming(430, 92, { clearZone: { left: 100, right: 400 } });
  assert.equal(mobileShort.isDesktop, false);
  assert.equal(mobileShort.clearZoneApplied, false);
  assert.equal(mobileShort.viewportWidth, 368);
  assert.equal(mobileShort.viewportLeft, 31);
  assert.ok(mobileShort.viewportLeft >= 0 && mobileShort.viewportLeft + mobileShort.viewportWidth <= 430);
  assert.ok(Math.abs(mobileShort.canvasWidth / mobileShort.canvasHeight - expectedAspect) < 1e-6);

  const mobileTall = computeBannerFraming(430, 120, { clearZone: { left: 100, right: 400 } });
  assert.equal(mobileTall.isDesktop, false);
  assert.equal(mobileTall.clearZoneApplied, false);
  assert.equal(mobileTall.viewportLeft, 0);
  assert.equal(mobileTall.viewportWidth, 430);
  assert.ok(Math.abs(mobileTall.canvasWidth / mobileTall.canvasHeight - expectedAspect) < 1e-6);
});

test('v0.11.0 preferences: compactHud defaults to true and persists toggles cleanly', () => {
  assert.equal(DEFAULT_PREFERENCES.compactHud, true);
  assert.equal(normalizePreferences({}).compactHud, true);
  assert.equal(normalizePreferences({ compactHud: false }).compactHud, false);

  const gmStore = new Map();
  const adapter = createStorageAdapter({
    gm: {
      getValue: (k) => gmStore.get(k),
      setValue: (k, v) => gmStore.set(k, v),
    },
    localStorage: null,
  });

  assert.equal(loadPreferences(adapter).compactHud, true);
  savePreferences({ compactHud: false }, adapter);
  assert.equal(loadPreferences(adapter).compactHud, false);
  savePreferences({ compactHud: true }, adapter);
  assert.equal(loadPreferences(adapter).compactHud, true);
  assert.ok(gmStore.has(STORAGE_KEY));
});

test('v0.11.0 CSS invariant: .mwi-pw-header-host MUST NOT set overflow:hidden (QuestModal safety), while #mwi-pw-banner-underlay keeps it', () => {
  const hostBlocks = [...SHELL_CSS.matchAll(/\.mwi-pw-header-host[^{]*\{([^}]*)\}/g)];
  for (const match of hostBlocks) {
    assert.equal(
      /overflow\s*:\s*hidden/i.test(match[1]),
      false,
      `.mwi-pw-header-host rule must not set overflow: hidden: ${match[0]}`,
    );
  }

  const underlayMatch = SHELL_CSS.match(/#mwi-pw-banner-underlay\s*\{([^}]*)\}/);
  assert.ok(underlayMatch, 'Expected #mwi-pw-banner-underlay CSS rule');
  assert.ok(
    /overflow\s*:\s*hidden/i.test(underlayMatch[1]),
    '#mwi-pw-banner-underlay must retain overflow: hidden',
  );
});

test('v0.11.0 shell: zero DOM reparenting, buff progressive disclosure toggle, clear-zone framing & cleanup on mode change', () => {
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
    rect: { left: 0, top: 0, width: 700, height: 120 },
  });
  const actionInfo = createMockElement('div', {
    class: 'Header_actionInfo__abc',
    rect: { left: 234, top: 0, width: 466, height: 120 },
  });
  const myActions = createMockElement('div', {
    class: 'Header_myActions__abc',
    rect: { left: 234, top: 18, width: 420, height: 84 },
  });
  const communityBuffs = createMockElement('div', {
    class: 'Header_communityBuffs__abc',
    rect: { left: 660, top: 18, width: 240, height: 40 },
  });
  for (let i = 0; i < 6; i++) {
    communityBuffs.appendChild(createMockElement('div', { class: 'CommunityBuff_buff__abc' }));
  }
  const rightHeader = createMockElement('div', {
    class: 'Header_rightHeader__abc',
    rect: { left: 1340, top: 0, width: 260, height: 120 },
  });
  const questModal = createMockElement('div', {
    class: 'QuestModal_questModalContainer__abc',
    rect: { left: 0, top: 0, width: 1600, height: 900 },
  });

  actionInfo.append(myActions, communityBuffs);
  leftHeader.appendChild(actionInfo);
  header.append(leftHeader, rightHeader, questModal);
  body.appendChild(header);

  const docListeners = new Map();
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
    addEventListener: (type, fn) => {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener: (type, fn) => {
      docListeners.get(type)?.delete(fn);
    },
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

  const compactHudLog = [];
  try {
    const shell = new PanoramicWorldShell(mockEngine, 'fullscreen', {
      onModeChange() {},
      onCompactHudChange(enabled) {
        compactHudLog.push(enabled);
      },
    });
    shell.mount();

    // 1. Zero DOM reparenting: React tree parents are strictly preserved!
    assert.equal(leftHeader.parentElement, header);
    assert.equal(rightHeader.parentElement, header);
    assert.equal(questModal.parentElement, header);
    assert.equal(actionInfo.parentElement, leftHeader);
    assert.equal(myActions.parentElement, actionInfo);
    assert.equal(communityBuffs.parentElement, actionInfo);

    // 2. Compact HUD active by default in banner mode, buff pill & toggle button share #mwi-pw-top-controls
    assert.equal(shell.getCompactHud(), true);
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), true);
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), false);
    const topControls = globalThis.document.getElementById('mwi-pw-top-controls');
    const pill = globalThis.document.getElementById('mwi-pw-buff-pill');
    const toggleBtn = globalThis.document.getElementById('mwi-pw-toggle-btn');
    assert.ok(topControls, 'Expected #mwi-pw-top-controls unified capsule wrapper');
    assert.equal(topControls.parentElement, header);
    assert.ok(pill, 'Expected #mwi-pw-buff-pill inside #mwi-pw-top-controls');
    assert.ok(toggleBtn, 'Expected #mwi-pw-toggle-btn inside #mwi-pw-top-controls');
    assert.equal(pill.parentElement, topControls);
    assert.equal(toggleBtn.parentElement, topControls);
    assert.equal(topControls.children[0], pill, 'Buff pill must precede toggle button');
    assert.equal(topControls.children[1], toggleBtn, 'Toggle button must sit beside buff pill');
    assert.equal(toggleBtn.classList.contains('mwi-pw-floating'), false);
    assert.equal(pill.textContent, '✦ Buff ×6');

    // 3. Clear-zone framing placed viewport strictly between myActions (654+8=662) and rightHeader (1340-8=1332)
    const framing = shell.getLastBannerFraming();
    assert.ok(framing);
    assert.equal(framing.clearZoneApplied, true);
    assert.ok(framing.viewportLeft >= 662);
    assert.ok(framing.viewportLeft + framing.viewportWidth <= 1332);

    // 4. Clicking buff pill toggles .mwi-pw-buffs-expanded
    pill.click();
    assert.equal(shell.isBuffsExpanded(), true);
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), true);

    // 5. Switching to fullscreen cleans up compact-hud and buffs-expanded
    shell.openWorld();
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), false);
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), false);
    assert.equal(shell.isBuffsExpanded(), false);

    // 6. Returning to banner restores compact-hud (with buffs collapsed)
    shell.minimizeToBanner();
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), true);
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), false);

    // 7. Turning off cleans up compact-hud & buffs-expanded
    pill.click();
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), true);
    shell.turnOff();
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), false);
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), false);

    // 8. Toggling compactHud off removes .mwi-pw-compact-hud and falls back to centered framing,
    //    while #mwi-pw-toggle-btn remains in #mwi-pw-top-controls (never jumping to bottom-right Quest card)
    shell.setPresentationMode('banner');
    shell.setCompactHud(false);
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), false);
    assert.equal(shell.getLastBannerFraming()?.clearZoneApplied, false);
    assert.equal(toggleBtn.parentElement, topControls);
    assert.equal(toggleBtn.classList.contains('mwi-pw-floating'), false);
    assert.deepEqual(compactHudLog, [false]);

    shell.destroy();
    assert.equal(header.classList.contains('mwi-pw-compact-hud'), false);
    assert.equal(header.classList.contains('mwi-pw-buffs-expanded'), false);
    assert.equal(header.classList.contains('mwi-pw-hud-overlap'), false);
    assert.equal(header.classList.contains('mwi-pw-actions-awake'), false);
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});

test('v0.11.1 CSS rules: desktop left-docking (justify-content: flex-start !important), tightened logo, and overlap auto-fade + wake', () => {
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\s+\[class\*="Header_leftHeader"\][\s\S]*?justify-content:\s*flex-start\s*!important/,
    'Expected Header_leftHeader justify-content: flex-start !important in compact mode',
  );
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\s+\[class\*="Header_actionInfo"\][\s\S]*?justify-content:\s*flex-start\s*!important/,
    'Expected Header_actionInfo justify-content: flex-start !important in compact mode',
  );
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\s+\[class\*="Header_navLogoAndPlayerCount"\][\s\S]*?margin-right:\s*6px/,
    'Expected tightened Header_navLogoAndPlayerCount spacing in compact mode',
  );
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\s+\[class\*="Header_myActions"\][\s\S]*?max-width:\s*min\(410px,\s*34vw\)/,
    'Expected Header_myActions max-width: min(410px, 34vw)',
  );
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\.mwi-pw-hud-overlap\s+\[class\*="Header_myActions"\][\s\S]*?opacity:\s*0\.42/,
    'Expected idle overlap fade to opacity: 0.42',
  );
  assert.match(
    SHELL_CSS,
    /\.mwi-pw-header-host\.mwi-pw-compact-hud\.mwi-pw-hud-overlap\.mwi-pw-actions-awake\s+\[class\*="Header_myActions"\][\s\S]*?opacity:\s*1/,
    'Expected .mwi-pw-actions-awake wake rule restoring opacity: 1',
  );
  assert.match(
    SHELL_CSS,
    /:where\(\.mwi-pw-header-host > :not\(#mwi-pw-banner-underlay\):not\(#mwi-pw-top-controls\)/,
    'Expected #mwi-pw-top-controls excluded from :where(.mwi-pw-header-host > ...) z-index rule',
  );
  assert.match(
    SHELL_CSS,
    /#mwi-pw-top-controls\s*\{[^}]*position:\s*absolute;[^}]*top:\s*6px;[^}]*right:\s*var\(--mwi-pw-buff-right,\s*260px\);[^}]*z-index:\s*4;[^}]*display:\s*inline-flex;[^}]*pointer-events:\s*none;/,
    'Expected desktop #mwi-pw-top-controls docked at top-right of Clear Zone',
  );
  assert.match(
    SHELL_CSS,
    /@media\s*\(max-width:\s*819px\)[\s\S]*?#mwi-pw-top-controls\s*\{[^}]*top:\s*4px;[^}]*left:\s*6px;[^}]*right:\s*auto;/,
    'Expected mobile #mwi-pw-top-controls docked at top-left',
  );
  const toggleRule = SHELL_CSS.match(/#mwi-pw-toggle-btn\s*\{([^}]*)\}/);
  assert.ok(toggleRule, 'Expected #mwi-pw-toggle-btn CSS rule');
  assert.equal(
    /bottom\s*:/i.test(toggleRule[1]),
    false,
    '#mwi-pw-toggle-btn base rule must NOT dock at bottom-right over Quest card',
  );
});

test('v0.11.1 overlap detection, tap/touch wake + auto-clear timer, rAF re-measure & cleanup', async () => {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevIO = globalThis.IntersectionObserver;
  const prevMO = globalThis.MutationObserver;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;

  const head = createMockElement('head');
  const body = createMockElement('body');
  const header = createMockElement('header', {
    class: 'Header_header__abc',
    rect: { left: 0, top: 0, width: 1280, height: 120 },
  });
  const myActions = createMockElement('div', {
    class: 'Header_myActions__abc',
    rect: { left: 130, top: 18, width: 410, height: 84 },
  });
  const rightHeader = createMockElement('div', {
    class: 'Header_rightHeader__abc',
    rect: { left: 1050, top: 0, width: 190, height: 120 },
  });
  header.append(myActions, rightHeader);
  body.appendChild(header);

  const rafQueue = [];
  globalThis.requestAnimationFrame = (cb) => {
    rafQueue.push(cb);
    return rafQueue.length;
  };
  globalThis.cancelAnimationFrame = () => {};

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
    innerWidth: 1280,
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

    // rAF re-measure was scheduled when compact-hud toggled on
    assert.ok(rafQueue.length >= 1, 'Expected rAF re-measure after toggling .mwi-pw-compact-hud');
    while (rafQueue.length > 0) rafQueue.shift()();

    // 1. Desktop 1280x800 with left-docked myActions: clearZoneApplied === true, NO overlap
    const desktopFraming = shell.getLastBannerFraming();
    assert.equal(desktopFraming.clearZoneApplied, true);
    assert.equal(shell.isHudOverlapping(), false);
    assert.equal(header.classList.contains('mwi-pw-hud-overlap'), false);

    // 2. Narrow desktop 900x800 -> clear zone < 220px -> fallback center -> overlap detected!
    header._rect = { left: 0, top: 0, width: 880, height: 120 };
    header.clientWidth = 880;
    myActions._rect = { left: 130, top: 18, width: 306, height: 84 };
    rightHeader._rect = { left: 668, top: 0, width: 170, height: 120 };
    globalThis.window.innerWidth = 900;

    const narrowFraming = shell.applyBannerFraming();
    assert.equal(narrowFraming.clearZoneApplied, false);
    assert.equal(shell.isHudOverlapping(), true);
    assert.equal(header.classList.contains('mwi-pw-hud-overlap'), true);
    assert.equal(header.classList.contains('mwi-pw-actions-awake'), false);

    // 3. Touch / tap on Header_myActions wakes it (.mwi-pw-actions-awake) and auto-clears
    myActions.dispatchEvent('touchstart');
    assert.equal(shell.isActionsAwake(), true);
    assert.equal(header.classList.contains('mwi-pw-actions-awake'), true);

    // Re-trigger with short duration to verify auto-clear timer
    shell.wakeMyActions(30);
    await new Promise((r) => setTimeout(r, 60));
    assert.equal(shell.isActionsAwake(), false);
    assert.equal(header.classList.contains('mwi-pw-actions-awake'), false);

    // 4. Mobile portrait 430x932 -> overlap detected & pointerdown wakes it
    header._rect = { left: 0, top: 0, width: 414, height: 108 };
    header.clientWidth = 414;
    myActions._rect = { left: 8, top: 18, width: 300, height: 70 };
    rightHeader._rect = { left: 320, top: 0, width: 80, height: 108 };
    globalThis.window.innerWidth = 430;

    const mobileFraming = shell.applyBannerFraming();
    assert.equal(mobileFraming.isDesktop, false);
    assert.equal(mobileFraming.clearZoneApplied, false);
    assert.equal(header.classList.contains('mwi-pw-hud-overlap'), true);
    myActions.dispatchEvent('pointerdown');
    assert.equal(header.classList.contains('mwi-pw-actions-awake'), true);

    // 5. Mode switch to fullscreen cleans up overlap & awake classes immediately
    shell.openWorld();
    assert.equal(header.classList.contains('mwi-pw-hud-overlap'), false);
    assert.equal(header.classList.contains('mwi-pw-actions-awake'), false);
    assert.equal(shell.isHudOverlapping(), false);
    assert.equal(shell.isActionsAwake(), false);

    shell.destroy();
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancelRaf;
  }
});
