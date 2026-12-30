import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_PREFERENCES,
  STORAGE_KEY,
  createStorageAdapter,
  cycleBannerOpacityValue,
  loadPreferences,
  normalizeBannerOpacity,
  savePreferences,
} from '../src/core/storage.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../src/render/webgl2-batcher.ts';
import { INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import { ArcaneSanctuaryScene } from '../src/scenes/arcane-sanctuary.ts';
import { IndoorWorkshopScene } from '../src/scenes/indoor-workshop.ts';
import { WildsTownScene } from '../src/scenes/wilds-town.ts';
import {
  BANNER_TARGET_FPS,
  FULLSCREEN_TARGET_FPS,
  SceneManager,
} from '../src/scenes/scene-manager.ts';
import {
  DESKTOP_BREAKPOINT_PX,
  FOCAL_CENTER_X,
  FOCAL_CENTER_Y,
  FOCAL_Y_MAX,
  FOCAL_Y_MIN,
  computeBannerFraming,
} from '../src/world/banner-framing.ts';
import {
  BANNER_DBLCLICK_EXCLUDE_SELECTOR,
  PanoramicWorldShell,
  isBannerStageDoubleClickTarget,
} from '../src/world/shell.ts';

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
    toArray() {
      return [...set];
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
    clientWidth: 1440,
    clientHeight: 110,
    get firstChild() {
      return this.children[0] ?? null;
    },
    get childElementCount() {
      return this.children.length;
    },
    getBoundingClientRect() {
      return { width: this.clientWidth, height: this.clientHeight, top: 0, left: 0 };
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
        fn({ stopPropagation() {} });
      }
    },
    querySelector(selector) {
      const stack = [...this.children];
      while (stack.length > 0) {
        const node = stack.shift();
        if (selector.startsWith('#') && node.id === selector.slice(1)) return node;
        if (selector.includes('Header_header') && node.className.includes('Header_header')) {
          return node;
        }
        if (node.children?.length) stack.push(...node.children);
      }
      return null;
    },
  };
  return el;
}

test('v0.10.0 preferences: default banner mode (0.7 opacity), GM persistence & opacity cycling', () => {
  assert.equal(DEFAULT_PREFERENCES.mode, 'banner');
  assert.equal(DEFAULT_PREFERENCES.bannerOpacity, 0.7);
  assert.equal(normalizeBannerOpacity(1.4), 1);
  assert.equal(normalizeBannerOpacity(-0.2), 0);
  assert.equal(normalizeBannerOpacity(Number.NaN), 0.7);

  // Opacity cycle: 70% -> 45% -> 100% -> 0% (off) -> 70% (banner)
  const s1 = cycleBannerOpacityValue(0.7, 'banner');
  assert.deepEqual(s1, { mode: 'banner', bannerOpacity: 0.45 });
  const s2 = cycleBannerOpacityValue(s1.bannerOpacity, s1.mode);
  assert.deepEqual(s2, { mode: 'banner', bannerOpacity: 1 });
  const s3 = cycleBannerOpacityValue(s2.bannerOpacity, s2.mode);
  assert.deepEqual(s3, { mode: 'off', bannerOpacity: 0 });
  const s4 = cycleBannerOpacityValue(s3.bannerOpacity, s3.mode);
  assert.deepEqual(s4, { mode: 'banner', bannerOpacity: 0.7 });

  const gmStore = new Map();
  const adapter = createStorageAdapter({
    gm: {
      getValue: (k) => gmStore.get(k),
      setValue: (k, v) => gmStore.set(k, v),
    },
    localStorage: null,
  });

  savePreferences({ mode: 'off', bannerOpacity: 0.45 }, adapter);
  const loaded = loadPreferences(adapter);
  assert.equal(loaded.mode, 'off');
  assert.equal(loaded.bannerOpacity, 0.45);
  assert.ok(gmStore.has(STORAGE_KEY));
});

test('v0.10.0 focal-band framing: exact 16:9 aspect ratio (zero stretch) & focal Y centering on Desktop & Mobile', () => {
  const expectedAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT; // 16 / 9
  assert.ok(
    FOCAL_CENTER_Y >= 160 && FOCAL_CENTER_Y <= 170,
    `Expected FOCAL_CENTER_Y within 160..170, got ${FOCAL_CENTER_Y}`,
  );

  // Desktop landscape cases: 1440x110 and 1920x110
  for (const [w, h] of [
    [1440, 110],
    [1920, 110],
  ]) {
    const f = computeBannerFraming(w, h);
    assert.equal(f.isDesktop, true);
    assert.ok(w >= DESKTOP_BREAKPOINT_PX);
    assert.ok(Math.abs(f.canvasWidth / f.canvasHeight - expectedAspect) < 1e-6);
    assert.ok(Math.abs(f.visibleYMin - FOCAL_Y_MIN) < 1e-6);
    assert.ok(Math.abs(f.visibleYMax - FOCAL_Y_MAX) < 1e-6);
    assert.ok(Math.abs((f.visibleYMin + f.visibleYMax) / 2 - FOCAL_CENTER_Y) < 1e-6);
    // Centered horizontally with edge feathering
    assert.ok(Math.abs(f.viewportLeft - (w - f.viewportWidth) / 2) < 1e-6);
    assert.equal(f.edgeFeather, true);
    assert.ok(f.viewportLeft >= 0 && f.viewportLeft + f.viewportWidth <= w + 1e-6);
  }

  // Mobile portrait cases: 430x120 and 390x115
  for (const [w, h] of [
    [430, 120],
    [390, 115],
  ]) {
    const f = computeBannerFraming(w, h);
    assert.equal(f.isDesktop, false);
    assert.ok(Math.abs(f.canvasWidth / f.canvasHeight - expectedAspect) < 1e-6);
    assert.ok(Math.abs(f.visibleYMin - FOCAL_Y_MIN) < 1e-6);
    assert.ok(Math.abs(f.visibleYMax - FOCAL_Y_MAX) < 1e-6);
    // No horizontal overflow & centered on hero + target focal X core (240)
    assert.equal(f.viewportLeft, 0);
    assert.equal(f.viewportWidth, w);
    assert.ok(Math.abs((f.visibleXMin + f.visibleXMax) / 2 - FOCAL_CENTER_X) < 1e-6);
    // Hero (x~150) & target/monster (x~330) remain inside visible X band
    assert.ok(f.visibleXMin <= 140 && f.visibleXMax >= 340);
    assert.equal(f.edgeFeather, false);
  }
});

test('v0.10.0 adaptive frame-pacing: 18 FPS in banner, 60 FPS in fullscreen, 0 ticks when hidden / off / not intersecting', () => {
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancel = globalThis.cancelAnimationFrame;
  const prevDoc = globalThis.document;

  let nextId = 1;
  const pending = new Map();
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextId++;
    pending.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    pending.delete(id);
  };

  let hidden = false;
  let visibilityListener = null;
  globalThis.document = {
    get hidden() {
      return hidden;
    },
    get visibilityState() {
      return hidden ? 'hidden' : 'visible';
    },
    addEventListener(type, fn) {
      if (type === 'visibilitychange') visibilityListener = fn;
    },
    removeEventListener() {},
  };

  try {
    const mgr = new SceneManager({ atlasBaseUrl: 'https://example.invalid/atlases' });
    // Mount a lightweight mock canvas so renderOnce executes
    mgr.mount({
      width: 480,
      height: 270,
      style: {},
      parentElement: null,
      getContext: () => null,
    });

    // 1. Banner mode: 18 FPS over 1000ms (simulated at 60Hz vsync steps of 16.667ms)
    mgr.setTargetFps(BANNER_TARGET_FPS);
    mgr.start();
    const startTicks = mgr.getDiagnostics().rafTickCount;
    for (let t = 0; t <= 1000; t += 1000 / 60) {
      const entries = [...pending.entries()];
      pending.clear();
      for (const [, cb] of entries) cb(t);
    }
    const bannerTicks = mgr.getDiagnostics().rafTickCount - startTicks;
    assert.ok(
      bannerTicks >= 16 && bannerTicks <= 20,
      `Expected ~18 FPS in banner mode, got ${bannerTicks} ticks/sec`,
    );

    // 2. Fullscreen mode: 60 FPS over 1000ms
    mgr.setTargetFps(FULLSCREEN_TARGET_FPS);
    const fsStart = mgr.getDiagnostics().rafTickCount;
    for (let t = 1016.667; t <= 2016.667; t += 1000 / 60) {
      const entries = [...pending.entries()];
      pending.clear();
      for (const [, cb] of entries) cb(t);
    }
    const fsTicks = mgr.getDiagnostics().rafTickCount - fsStart;
    assert.ok(
      fsTicks >= 55 && fsTicks <= 62,
      `Expected ~60 FPS in fullscreen mode, got ${fsTicks} ticks/sec`,
    );

    // 3. Not intersecting (viewportVisible = false) -> STRICT 0 rAF ticks
    mgr.setViewportVisible(false);
    assert.equal(pending.size, 0, 'Expected rAF cancelled immediately when out of viewport');
    assert.equal(mgr.getDiagnostics().running, false);

    // Restore visibility -> resumes
    mgr.setViewportVisible(true);
    assert.equal(pending.size, 1);

    // 4. document.hidden = true -> STRICT 0 rAF ticks
    hidden = true;
    visibilityListener?.();
    assert.equal(pending.size, 0, 'Expected rAF cancelled immediately when document.hidden');

    // Restore document.hidden -> resumes
    hidden = false;
    visibilityListener?.();
    assert.equal(pending.size, 1);

    // 5. mode === 'off' (stop()) -> STRICT 0 rAF ticks
    mgr.stop();
    assert.equal(pending.size, 0);
    assert.equal(mgr.getDiagnostics().running, false);

    mgr.destroy();
  } finally {
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancel;
    globalThis.document = prevDoc;
  }
});

test('v0.10.0 shell: zero-reload canvas reparenting, dual-mode transitions & observer cleanup', () => {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevIO = globalThis.IntersectionObserver;
  const prevMO = globalThis.MutationObserver;

  const head = createMockElement('head');
  const body = createMockElement('body');
  const header = createMockElement('header', { class: 'Header_header__abc' });
  header.clientWidth = 1440;
  header.clientHeight = 110;
  body.appendChild(header);

  const docListeners = new Map();
  let ioCallback = null;
  let roDisconnected = false;
  let ioDisconnected = false;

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
    getComputedStyle: () => ({ position: 'static' }),
  };
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {
      roDisconnected = true;
    }
  };
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      ioCallback = cb;
    }
    observe() {}
    disconnect() {
      ioDisconnected = true;
    }
  };
  globalThis.MutationObserver = undefined;

  let mountCalls = 0;
  let lastTargetFps = 60;
  let lastLayoutMode = 'integer';
  let lastViewportVisible = true;
  let engineRunning = false;
  const modeLog = [];

  const mockEngine = {
    mount() {
      mountCalls += 1;
    },
    setState() {},
    setTargetFps(fps) {
      lastTargetFps = fps;
    },
    setLayoutMode(m) {
      lastLayoutMode = m;
    },
    setViewportVisible(v) {
      lastViewportVisible = v;
    },
    syncLayout() {},
    start() {
      engineRunning = true;
    },
    stop() {
      engineRunning = false;
    },
    destroy() {
      engineRunning = false;
    },
  };

  try {
    const shell = new PanoramicWorldShell(mockEngine, 'fullscreen', {
      onModeChange() {},
      onPresentationModeChange(m) {
        modeLog.push(m);
      },
    });

    shell.mount();
    const initialCanvas = shell.getCanvas();
    assert.ok(initialCanvas, 'Canvas must be created once on mount');
    assert.equal(mountCalls, 1);
    assert.equal(shell.getPresentationMode(), 'banner');
    assert.equal(lastTargetFps, BANNER_TARGET_FPS);
    assert.equal(lastLayoutMode, 'external');
    assert.equal(engineRunning, true);
    assert.equal(initialCanvas.parentElement?.className, 'mwi-pw-banner-viewport');
    assert.equal(header.classList.contains('mwi-pw-header-host'), true);
    assert.equal(header.classList.contains('mwi-pw-header-pos-rel'), true);

    // Header scrolls out of viewport in banner mode -> engine stops (0 ticks)
    ioCallback?.([{ isIntersecting: false }]);
    assert.equal(lastViewportVisible, false);
    assert.equal(engineRunning, false);

    // Header returns to viewport -> resumes at 18 FPS
    ioCallback?.([{ isIntersecting: true }]);
    assert.equal(lastViewportVisible, true);
    assert.equal(engineRunning, true);

    // Expand to fullscreen -> EXACT SAME canvas reparented to .mwi-pw-stage, 60 FPS, zero reload
    shell.openWorld();
    assert.equal(shell.getPresentationMode(), 'fullscreen');
    assert.equal(shell.getCanvas(), initialCanvas, 'Must reuse exact same canvas instance');
    assert.equal(mountCalls, 1, 'Engine must NOT remount or recreate WebGL2 context');
    assert.equal(initialCanvas.parentElement?.className, 'mwi-pw-stage');
    assert.equal(lastTargetFps, FULLSCREEN_TARGET_FPS);
    assert.equal(lastLayoutMode, 'integer');

    // Press Escape -> returns to banner mode with exact same canvas
    for (const fn of docListeners.get('keydown') ?? []) {
      fn({ key: 'Escape' });
    }
    assert.equal(shell.getPresentationMode(), 'banner');
    assert.equal(shell.getCanvas(), initialCanvas);
    assert.equal(initialCanvas.parentElement?.className, 'mwi-pw-banner-viewport');
    assert.equal(lastTargetFps, BANNER_TARGET_FPS);

    // Turn off -> stops engine
    shell.turnOff();
    assert.equal(shell.getPresentationMode(), 'off');
    assert.equal(engineRunning, false);

    // Destroy disconnects observers cleanly
    shell.destroy();
    assert.equal(roDisconnected, true);
    assert.equal(ioDisconnected, true);
    assert.deepEqual(modeLog, ['fullscreen', 'banner', 'off']);
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});

test('v0.10.0 banner mode hides redundant in-canvas bottom skilling progress bar (rendered in fullscreen)', () => {
  const scenes = [
    new ArcaneSanctuaryScene('enhancing'),
    new IndoorWorkshopScene('cheesesmithing'),
    new WildsTownScene('woodcutting'),
  ];
  const activeState = {
    ...INITIAL_MIRROR_STATE,
    zone: 'woodcutting',
    actionHrid: '/actions/woodcutting/oak',
    progress: 0.65,
  };

  for (const scene of scenes) {
    const captureRects = (bannerMode) => {
      const rects = [];
      const mockBatcher = {
        drawSprite() {},
        drawRect(x, y, w, h) {
          rects.push({ x, y, w, h });
        },
        drawArenaShaderFx() {},
        flushAlpha() {},
        flushAdditive() {},
      };
      scene.enter(activeState);
      scene.render(mockBatcher, null, activeState, null, null, { bannerMode });
      return rects;
    };

    const bannerRects = captureRects(true);
    const fullRects = captureRects(false);
    // Bottom skilling progress bar draws at y = LOGICAL_HEIGHT - 22 = 248 (outer border at y=246, w=188)
    const hasBottomBar = (rects) => rects.some((r) => r.y === LOGICAL_HEIGHT - 22 && r.w === 184);
    assert.equal(hasBottomBar(bannerRects), false, `${scene.atlasId} must hide bottom progress bar in banner mode`);
    assert.equal(hasBottomBar(fullRects), true, `${scene.atlasId} must render bottom progress bar in fullscreen mode`);
  }
});

test('v0.13.1 isBannerStageDoubleClickTarget: pure guard allows empty viewport stage & blocks interactive/HUD regions', () => {
  const viewportRect = { left: 660, right: 1200, top: 0, bottom: 120, width: 540, height: 120 };

  const makeEl = (matchedSelector = null) => ({
    closest(sel) {
      assert.equal(sel, BANNER_DBLCLICK_EXCLUDE_SELECTOR);
      return matchedSelector ? { matchedSelector } : null;
    },
  });

  // 1. Inside viewport on non-excluded header stage -> TRUE
  assert.equal(isBannerStageDoubleClickTarget(makeEl(null), 900, 60, viewportRect), true);

  // 2. Text node inside non-excluded header stage -> TRUE
  assert.equal(
    isBannerStageDoubleClickTarget({ parentElement: makeEl(null) }, 900, 60, viewportRect),
    true,
  );

  // 3. Text node inside excluded HUD region -> FALSE
  assert.equal(
    isBannerStageDoubleClickTarget({ parentElement: makeEl('button') }, 900, 60, viewportRect),
    false,
  );

  // 4. Inside excluded interactive / native HUD targets -> FALSE
  for (const blocked of [
    'button',
    '[class*="Header_myActions"]',
    '[class*="Header_rightHeader"]',
    '[class*="Header_communityBuffs"]',
    '[class*="Header_navLogoAndPlayerCount"]',
    '#mwi-pw-top-controls',
  ]) {
    assert.equal(
      isBannerStageDoubleClickTarget(makeEl(blocked), 900, 60, viewportRect),
      false,
      `Expected blocked target ${blocked} to return false`,
    );
  }

  // 5. Outside viewport rect -> FALSE
  assert.equal(isBannerStageDoubleClickTarget(makeEl(null), 400, 60, viewportRect), false);
  assert.equal(isBannerStageDoubleClickTarget(makeEl(null), 1300, 60, viewportRect), false);
  assert.equal(isBannerStageDoubleClickTarget(makeEl(null), 900, 140, viewportRect), false);

  // 6. Missing or zero-size viewport rect -> FALSE
  assert.equal(isBannerStageDoubleClickTarget(makeEl(null), 900, 60, null), false);
  assert.equal(
    isBannerStageDoubleClickTarget(makeEl(null), 900, 60, {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      width: 0,
      height: 0,
    }),
    false,
  );
});

test('v0.13.1 shell: double-click empty banner stage expands to fullscreen, ignores interactive HUD, and cleans up on destroy', () => {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevIO = globalThis.IntersectionObserver;
  const prevMO = globalThis.MutationObserver;

  const head = createMockElement('head');
  const body = createMockElement('body');
  const header = createMockElement('header', { class: 'Header_header__abc' });
  header.clientWidth = 1440;
  header.clientHeight = 120;
  const myActions = createMockElement('div', { class: 'Header_myActions__abc' });
  const stopBtn = createMockElement('button', { class: 'Header_stopBtn__abc' });
  myActions.appendChild(stopBtn);
  const rightHeader = createMockElement('div', { class: 'Header_rightHeader__abc' });
  header.append(myActions, rightHeader);
  body.appendChild(header);

  const attachClosest = (node) => {
    node.closest = (selector) => {
      const parts = selector.split(',').map((s) => s.trim());
      let cur = node;
      while (cur) {
        for (const p of parts) {
          if (p === 'button' && cur.tagName === 'BUTTON') return cur;
          if (p.startsWith('#') && cur.id === p.slice(1)) return cur;
          const m = p.match(/^\[class\*="([^"]+)"\]$/);
          if (m && cur.className.includes(m[1])) return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };
    return node;
  };
  for (const n of [header, myActions, stopBtn, rightHeader]) attachClosest(n);

  const headerDblClickListeners = new Set();
  const origAdd = header.addEventListener.bind(header);
  const origRemove = header.removeEventListener.bind(header);
  header.addEventListener = (type, fn) => {
    if (type === 'dblclick') headerDblClickListeners.add(fn);
    origAdd(type, fn);
  };
  header.removeEventListener = (type, fn) => {
    if (type === 'dblclick') headerDblClickListeners.delete(fn);
    origRemove(type, fn);
  };
  const fireDblClick = (target, clientX, clientY) => {
    for (const fn of headerDblClickListeners) {
      fn({ target, clientX, clientY });
    }
  };

  globalThis.document = {
    head,
    body,
    documentElement: body,
    createElement: (tag) => attachClosest(createMockElement(tag)),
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
    innerWidth: 1440,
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
    assert.equal(shell.getPresentationMode(), 'banner');
    assert.equal(headerDblClickListeners.size, 1);

    // Give banner viewport an explicit bounding rect in the middle of the header
    const viewport = globalThis.document.getElementById('mwi-pw-banner-underlay').children[0];
    viewport.getBoundingClientRect = () => ({
      left: 500,
      right: 980,
      top: 0,
      bottom: 120,
      width: 480,
      height: 120,
    });

    // Double-click inside Header_myActions, Header_rightHeader, or a <button> -> MUST NOT expand
    fireDblClick(myActions, 700, 60);
    assert.equal(shell.getPresentationMode(), 'banner');
    fireDblClick(stopBtn, 700, 60);
    assert.equal(shell.getPresentationMode(), 'banner');
    fireDblClick(rightHeader, 700, 60);
    assert.equal(shell.getPresentationMode(), 'banner');
    const toggleBtn = globalThis.document.getElementById('mwi-pw-toggle-btn');
    fireDblClick(toggleBtn, 700, 60);
    assert.equal(shell.getPresentationMode(), 'banner');

    // Double-click outside banner viewport -> MUST NOT expand
    fireDblClick(header, 200, 60);
    assert.equal(shell.getPresentationMode(), 'banner');

    // Double-click empty banner stage area inside viewport -> EXPANDS to fullscreen!
    fireDblClick(header, 740, 60);
    assert.equal(shell.getPresentationMode(), 'fullscreen');

    // In 'off' mode, double-click MUST NOT expand
    shell.turnOff();
    fireDblClick(header, 740, 60);
    assert.equal(shell.getPresentationMode(), 'off');

    // Destroy removes dblclick listener cleanly
    shell.destroy();
    assert.equal(headerDblClickListeners.size, 0);
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});

test('v0.13.1 shell: .mwi-pw-floating fallback is used ONLY when no Header_header exists in DOM', () => {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRO = globalThis.ResizeObserver;
  const prevIO = globalThis.IntersectionObserver;
  const prevMO = globalThis.MutationObserver;

  const head = createMockElement('head');
  const body = createMockElement('body');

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
    querySelector: () => null,
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.window = { innerWidth: 1440, getComputedStyle: () => ({ position: 'static' }) };
  globalThis.ResizeObserver = undefined;
  globalThis.IntersectionObserver = undefined;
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
    const btn = globalThis.document.getElementById('mwi-pw-toggle-btn');
    assert.ok(btn);
    assert.equal(btn.parentElement, body);
    assert.equal(btn.classList.contains('mwi-pw-floating'), true);
    assert.equal(globalThis.document.getElementById('mwi-pw-top-controls'), null);
    shell.destroy();
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.ResizeObserver = prevRO;
    globalThis.IntersectionObserver = prevIO;
    globalThis.MutationObserver = prevMO;
  }
});
