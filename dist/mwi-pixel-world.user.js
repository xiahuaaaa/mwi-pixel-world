// ==UserScript==
// @name         MWI · Pixel World
// @namespace    mwi-pixel-world
// @version      0.2.0
// @description  Milky Way Idle — Hugunn 9-slice pixel UI skin + read-only 16-bit panoramic floating island world overlay
// @match        https://www.milkywayidle.com/*
// @match        https://test.milkywayidle.com/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// ==/UserScript==

"use strict";
(() => {
  // src/core/selectors.ts
  var MWI_SELECTORS = {
    gamePage: [
      '[class*="GamePage_gamePage"]',
      '[class*="GamePage_"]'
    ],
    header: [
      '[class*="Header_header"]',
      '[class*="Header_"]'
    ],
    headerAction: [
      '[class*="Header_action"]',
      '[class*="Header_currentAction"]'
    ],
    headerActionName: [
      '[class*="Header_actionName"]',
      '[class*="Header_action"] [class*="ActionName_"]',
      '[class*="SkillActionDetail_name"]',
      '[class*="CombatPanel_zoneName"]'
    ],
    characterName: [
      '[class*="Header_characterName"]',
      '[class*="CharacterName_name"]',
      '[class*="CharacterName_"]'
    ],
    progressBar: [
      '[class*="Header_action"] [class*="ProgressBar_"]',
      '[class*="SkillActionDetail_"] [class*="ProgressBar_"]',
      '[class*="ProgressBar_progressBar"]',
      '[class*="ProgressBar_"]'
    ],
    progressFill: [
      '[class*="ProgressBar_fill"]',
      '[class*="ProgressBar_bar"]',
      '[class*="ProgressBar_inner"]'
    ],
    navigationBar: [
      '[class*="NavigationBar_navigationBar"]',
      '[class*="NavigationBar_"]'
    ],
    mainPanel: [
      '[class*="MainPanel_mainPanel"]',
      '[class*="MainPanel_"]'
    ],
    skillActionDetail: [
      '[class*="SkillActionDetail_skillActionDetail"]',
      '[class*="SkillActionDetail_"]'
    ],
    chatPanel: [
      '[class*="Chat_chat"]',
      '[class*="Chat_"]'
    ],
    itemSlot: [
      '[class*="Item_item"]'
    ],
    button: [
      '[class*="Button_button"]'
    ],
    modal: [
      '[class*="Modal_modal"]'
    ],
    tabs: [
      '[class*="TabsComponent_"]'
    ],
    lootEntry: [
      '[class*="LootLog_entry"]',
      '[class*="Loot_item"]',
      "[data-mwi-loot]"
    ],
    xpEntry: [
      '[class*="XpTracker_entry"]',
      "[data-mwi-xp]"
    ]
  };
  function queryFirst(selectors, root = document) {
    for (const selector of selectors) {
      try {
        const el = root.querySelector(selector);
        if (el) return el;
      } catch {
      }
    }
    return null;
  }

  // src/core/state-mirror.ts
  var INITIAL_MIRROR_STATE = Object.freeze({
    zone: "idle",
    actionName: "Idle",
    actionHrid: null,
    progress: 0,
    characterName: "Adventurer",
    recentLoot: [],
    recentXp: [],
    updatedAt: 0,
    source: "idle"
  });
  var ZONE_RULES = [
    {
      zone: "labyrinth",
      patterns: [
        /\/actions\/labyrinth\b/i,
        /\blabyrinth\b/i,
        /\bshroud\b/i,
        /\bmaze\b/i,
        /迷宫/
      ]
    },
    {
      zone: "market",
      patterns: [
        /\/actions\/market/i,
        /\bmarketplace\b/i,
        /\bmarket\b/i,
        /\border[_ ]?book\b/i,
        /\bauction\b/i,
        /市场/,
        /交易所/,
        /挂单/,
        /求购/,
        /拍卖/
      ]
    },
    {
      zone: "milking",
      patterns: [
        /\/actions\/milking\b/i,
        /\bmilking\b/i,
        /\bmilk(?:ing)?\b/i,
        /\b(?:verdant|azure|burble|crimson|rainbow|holy|radiant|starlight|cosmic)?[_ ]?cow\b/i,
        /挤奶/,
        /奶牛/,
        /牧场/
      ]
    },
    {
      zone: "woodcutting",
      patterns: [
        /\/actions\/(?:woodcutting|foraging)\b/i,
        /\bwoodcutting\b/i,
        /\bforaging\b/i,
        /\b(?:tree|log|lumber|birch|cedar|purpleheart|ginkgo|redwood|arcane_tree|arcane_log|starlight_tree|radiant_tree|celestial_tree)\b/i,
        /\b(?:asteroid|meteorite|star_fruit|olympus|mooberry|marshmallows|gummy_bear|arabica|cotton|flax|bamboo|cocoon|radiant_fiber|burble_tea)\b/i,
        /伐木/,
        /采摘/,
        /采集/,
        /砍树/,
        /星辰树/,
        /光辉树/,
        /星光树/,
        /奥术树/,
        /光辉纤维/,
        /星果/,
        /陨石/
      ]
    },
    {
      zone: "crafting",
      patterns: [
        /\/actions\/(?:cheesesmithing|crafting|tailoring|cooking|brewing|alchemy|enhancing)\b/i,
        /\b(?:cheesesmithing|crafting|tailoring|cooking|brewing|alchemy|enhancing)\b/i,
        /\b(?:coinify|decompose|transmute|smelt(?:ing)?|forg(?:e|ing)|smith(?:ing)?|sew(?:ing)?|brew(?:ing)?|cook(?:ing)?|enhanc(?:e|ing))\b/i,
        /奶酪锻造/,
        /锻造/,
        /制作/,
        /手工/,
        /裁缝/,
        /缝纫/,
        /烹饪/,
        /料理/,
        /冲泡/,
        /泡茶/,
        /酿造/,
        /炼金/,
        /强化/,
        /增幅/,
        /点金/,
        /分解/,
        /转化/
      ]
    },
    {
      zone: "combat",
      patterns: [
        /\/actions\/combat\b/i,
        /\bcombat\b/i,
        /\bdungeon\b/i,
        /\bboss\b/i,
        /\bdragon[_ ]?planet\b/i,
        /\bconstellation[_ ]?temple\b/i,
        /\b(?:chimerical_den|sinister_circus|enchanted_fortress|pirate_cove)\b/i,
        /\b(?:smelly_planet|swamp_planet|aqua_planet|jungle_planet|gobo_planet|planet_of_the_eyes|sorcerers_tower|bear_with_it|golem_cave|twilight_zone|infernal_abyss)\b/i,
        /\b(?:fighting|battle|slime|monster|arena|hunting)\b/i,
        /战斗/,
        /副本/,
        /狩猎/,
        /龙星/,
        /龙之星/,
        /巨龙星球/,
        /星象神殿/,
        /星座神殿/,
        /星辰神殿/,
        /奇美拉/,
        /马戏团/,
        /附魔堡垒/,
        /海盗湾/,
        /炼狱深渊/,
        /哥布林星球/,
        /眼球星球/,
        /法师塔/
      ]
    }
  ];
  var IDLE_PATTERN = /^(?:\s*|idle|none|resting|doing nothing|no active action|空闲|待机|休息|无动作)$/i;
  function classifyActionCategory(actionTextOrHrid) {
    if (!actionTextOrHrid) return "idle";
    const normalized = actionTextOrHrid.trim();
    if (!normalized || IDLE_PATTERN.test(normalized)) {
      return "idle";
    }
    for (const rule of ZONE_RULES) {
      for (const pattern of rule.patterns) {
        if (pattern.test(normalized)) {
          return rule.zone;
        }
      }
    }
    return "idle";
  }
  function clampProgress(value) {
    if (!Number.isFinite(value)) return 0;
    if (value > 1 && value <= 100) return Math.min(1, Math.max(0, value / 100));
    return Math.min(1, Math.max(0, value));
  }
  function parseProgressFromElement(el) {
    if (!el) return 0;
    const ariaNow = el.getAttribute("aria-valuenow");
    const ariaMax = el.getAttribute("aria-valuemax");
    if (ariaNow !== null) {
      const now = Number.parseFloat(ariaNow);
      const max = ariaMax !== null ? Number.parseFloat(ariaMax) : 100;
      if (Number.isFinite(now) && Number.isFinite(max) && max > 0) {
        return clampProgress(now / max);
      }
    }
    const dataProgress = el.getAttribute("data-progress");
    if (dataProgress !== null) {
      const parsed = Number.parseFloat(dataProgress);
      if (Number.isFinite(parsed)) return clampProgress(parsed);
    }
    const fill = queryFirst(MWI_SELECTORS.progressFill, el) ?? el;
    const widthStyle = fill.style.width;
    if (widthStyle && widthStyle.endsWith("%")) {
      const pct = Number.parseFloat(widthStyle);
      if (Number.isFinite(pct)) return clampProgress(pct / 100);
    }
    const textMatch = (el.textContent ?? "").match(/(\d+(?:\.\d+)?)\s*%/);
    if (textMatch) {
      return clampProgress(Number.parseFloat(textMatch[1]) / 100);
    }
    return 0;
  }
  function readFiberSnapshot(el) {
    if (!el) return null;
    try {
      const record = el;
      const fiberKey = Object.keys(record).find(
        (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactProps$")
      );
      if (!fiberKey) return null;
      const node = record[fiberKey];
      if (!node || typeof node !== "object") return null;
      const props = node.memoizedProps ?? node;
      const snapshot = {};
      if (typeof props.actionHrid === "string") {
        snapshot.actionHrid = props.actionHrid;
      }
      if (typeof props.actionName === "string") {
        snapshot.actionName = props.actionName;
      }
      if (typeof props.progress === "number") {
        snapshot.progress = clampProgress(props.progress);
      }
      return Object.keys(snapshot).length > 0 ? snapshot : null;
    } catch {
      return null;
    }
  }
  function readLootDeltas(root) {
    const results = [];
    for (const selector of MWI_SELECTORS.lootEntry) {
      try {
        const nodes = root.querySelectorAll(selector);
        for (const node of nodes) {
          const item = node.getAttribute("data-mwi-loot") ?? (node.textContent ?? "").trim();
          const amountAttr = node.getAttribute("data-amount");
          const amount = amountAttr ? Number.parseInt(amountAttr, 10) : 1;
          if (item) {
            results.push({
              item,
              amount: Number.isFinite(amount) ? amount : 1,
              timestamp: Date.now()
            });
          }
          if (results.length >= 6) return results;
        }
      } catch {
      }
    }
    return results;
  }
  function readXpDeltas(root) {
    const results = [];
    for (const selector of MWI_SELECTORS.xpEntry) {
      try {
        const nodes = root.querySelectorAll(selector);
        for (const node of nodes) {
          const skill = node.getAttribute("data-mwi-xp") ?? (node.textContent ?? "").trim();
          const amountAttr = node.getAttribute("data-amount");
          const amount = amountAttr ? Number.parseFloat(amountAttr) : 0;
          if (skill) {
            results.push({
              skill,
              amount: Number.isFinite(amount) ? amount : 0,
              timestamp: Date.now()
            });
          }
          if (results.length >= 6) return results;
        }
      } catch {
      }
    }
    return results;
  }
  var MwiStateMirror = class {
    pollIntervalMs;
    root;
    listeners = /* @__PURE__ */ new Set();
    state = { ...INITIAL_MIRROR_STATE };
    overrideState = null;
    timerId = null;
    running = false;
    handleVisibilityChange = () => {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.clearTimer();
      } else {
        this.pollOnce();
        this.scheduleTimer();
      }
    };
    constructor(options) {
      this.pollIntervalMs = Math.max(250, options?.pollIntervalMs ?? 1e3);
      this.root = options?.root ?? document;
    }
    getState() {
      return this.state;
    }
    subscribe(listener) {
      this.listeners.add(listener);
      listener(this.state);
      return () => {
        this.listeners.delete(listener);
      };
    }
    start() {
      if (this.running) return;
      this.running = true;
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", this.handleVisibilityChange);
      }
      this.pollOnce();
      if (typeof document === "undefined" || !document.hidden) {
        this.scheduleTimer();
      }
    }
    stop() {
      this.running = false;
      this.clearTimer();
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          this.handleVisibilityChange
        );
      }
    }
    setOverrideState(override) {
      this.overrideState = override;
      this.pollOnce();
    }
    pollOnce() {
      const next = this.readSnapshot();
      const changed = next.zone !== this.state.zone || next.actionName !== this.state.actionName || next.actionHrid !== this.state.actionHrid || Math.abs(next.progress - this.state.progress) > 5e-3 || next.characterName !== this.state.characterName || next.recentLoot.length !== this.state.recentLoot.length || next.recentXp.length !== this.state.recentXp.length;
      this.state = next;
      if (changed) {
        for (const listener of this.listeners) {
          try {
            listener(this.state);
          } catch {
          }
        }
      }
      return this.state;
    }
    scheduleTimer() {
      this.clearTimer();
      this.timerId = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) {
          this.clearTimer();
          return;
        }
        this.pollOnce();
      }, this.pollIntervalMs);
    }
    clearTimer() {
      if (this.timerId !== null) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }
    readSnapshot() {
      const now = Date.now();
      if (this.overrideState) {
        const actionName2 = this.overrideState.actionName ?? this.state.actionName ?? "Idle";
        const actionHrid2 = this.overrideState.actionHrid ?? null;
        const zone2 = this.overrideState.zone ?? classifyActionCategory(actionHrid2 ?? actionName2);
        return {
          zone: zone2,
          actionName: actionName2,
          actionHrid: actionHrid2,
          progress: clampProgress(this.overrideState.progress ?? 0),
          characterName: this.overrideState.characterName ?? this.state.characterName,
          recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
          recentXp: this.overrideState.recentXp ?? this.state.recentXp,
          updatedAt: now,
          source: "override"
        };
      }
      const headerActionEl = queryFirst(
        MWI_SELECTORS.headerAction,
        this.root
      );
      const actionNameEl = queryFirst(
        MWI_SELECTORS.headerActionName,
        this.root
      );
      const characterNameEl = queryFirst(
        MWI_SELECTORS.characterName,
        this.root
      );
      const progressEl = queryFirst(
        MWI_SELECTORS.progressBar,
        this.root
      );
      const fiber = readFiberSnapshot(headerActionEl ?? actionNameEl);
      const domActionHrid = actionNameEl?.getAttribute("data-action-hrid") ?? headerActionEl?.getAttribute("data-action-hrid") ?? null;
      const actionHrid = fiber?.actionHrid ?? domActionHrid;
      const rawActionText = fiber?.actionName ?? (actionNameEl?.textContent ?? "").trim();
      const actionName = rawActionText || "Idle";
      const zone = classifyActionCategory(actionHrid ?? actionName);
      const progress = fiber?.progress ?? parseProgressFromElement(progressEl);
      const characterName = (characterNameEl?.textContent ?? "").trim() || "Adventurer";
      const recentLoot = readLootDeltas(this.root);
      const recentXp = readXpDeltas(this.root);
      return {
        zone,
        actionName,
        actionHrid,
        progress,
        characterName,
        recentLoot,
        recentXp,
        updatedAt: now,
        source: fiber ? "fiber" : rawActionText ? "dom" : "idle"
      };
    }
  };

  // src/core/storage.ts
  var STORAGE_KEY = "mwi_pixel_world_prefs_v1";
  var DEFAULT_PREFERENCES = Object.freeze({
    skinEnabled: true,
    worldMode: "fullscreen",
    fps: 12
  });
  var MIN_FPS = 4;
  var MAX_FPS = 30;
  function normalizePreferences(raw) {
    const skinEnabled = typeof raw?.skinEnabled === "boolean" ? raw.skinEnabled : DEFAULT_PREFERENCES.skinEnabled;
    const worldMode = raw?.worldMode === "halfscreen" || raw?.worldMode === "fullscreen" ? raw.worldMode : DEFAULT_PREFERENCES.worldMode;
    let fps = DEFAULT_PREFERENCES.fps;
    if (typeof raw?.fps === "number" && Number.isFinite(raw.fps)) {
      fps = Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(raw.fps)));
    }
    return { skinEnabled, worldMode, fps };
  }
  function createMemoryBackend() {
    const map = /* @__PURE__ */ new Map();
    return {
      getItem(key) {
        return map.has(key) ? map.get(key) ?? null : null;
      },
      setItem(key, value) {
        map.set(key, value);
      }
    };
  }
  function createStorageAdapter(options) {
    const gmGet = options?.gm?.getValue ?? (typeof GM_getValue === "function" ? GM_getValue : void 0);
    const gmSet = options?.gm?.setValue ?? (typeof GM_setValue === "function" ? GM_setValue : void 0);
    if (typeof gmGet === "function" && typeof gmSet === "function") {
      return {
        getItem(key) {
          try {
            const val = gmGet(key);
            return typeof val === "string" ? val : null;
          } catch {
            return null;
          }
        },
        setItem(key, value) {
          try {
            gmSet(key, value);
          } catch {
          }
        }
      };
    }
    const ls = options && "localStorage" in options ? options.localStorage : typeof globalThis !== "undefined" && "localStorage" in globalThis ? globalThis.localStorage : null;
    if (ls) {
      try {
        const probeKey = "__mwi_pw_probe__";
        ls.setItem(probeKey, "1");
        if (ls.getItem(probeKey) === "1") {
          return {
            getItem(key) {
              try {
                return ls.getItem(key);
              } catch {
                return null;
              }
            },
            setItem(key, value) {
              try {
                ls.setItem(key, value);
              } catch {
              }
            }
          };
        }
      } catch {
      }
    }
    return createMemoryBackend();
  }
  function loadPreferences(backend = createStorageAdapter()) {
    try {
      const raw = backend.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PREFERENCES };
      const parsed = JSON.parse(raw);
      return normalizePreferences(parsed);
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }
  function savePreferences(prefs, backend = createStorageAdapter()) {
    const current = loadPreferences(backend);
    const merged = normalizePreferences({ ...current, ...prefs });
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
    }
    return merged;
  }

  // src/skin/hugunn-skin.ts
  var HUGUNN_SKIN_STYLE_ID = "mwi-pw-skin-style";
  var HUGUNN_SKIN_CSS = (
    /* css */
    `
/* === MWI \xB7 Pixel World \u2014 Hugunn 9-Slice Pixel Skin === */
:root {
  --mwi-pw-bg: #0c0e1a;
  --mwi-pw-panel: #13172b;
  --mwi-pw-panel-elevated: #1a203c;
  --mwi-pw-border-outer: #3d4b80;
  --mwi-pw-border-inner: #232b4d;
  --mwi-pw-border-highlight: #6174b8;
  --mwi-pw-accent: #7ec8ff;
  --mwi-pw-gold: #f5c96b;
  --mwi-pw-text: #e6ecff;
  --mwi-pw-text-muted: #9aa7d1;
  --mwi-pw-pixel-shadow:
    inset 0 0 0 2px var(--mwi-pw-border-inner),
    inset 0 2px 0 0 rgba(126, 200, 255, 0.14),
    0 0 0 2px var(--mwi-pw-bg);
}

/* Deep midnight-indigo base canvas */
body,
[class*="GamePage_"] {
  background-color: var(--mwi-pw-bg) !important;
  color: var(--mwi-pw-text);
}

/* Crisp pixel rendering for game icons, sprites, and canvases */
[class*="GamePage_"] img,
[class*="GamePage_"] svg,
[class*="GamePage_"] canvas,
[class*="Item_"] img,
[class*="Header_"] img {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* Hugunn double-border 9-slice pixel frames for major panels */
[class*="Header_header"],
[class*="NavigationBar_navigationBar"],
[class*="MainPanel_mainPanel"],
[class*="SkillActionDetail_skillActionDetail"],
[class*="Chat_chat"],
[class*="Modal_modal"] {
  background-color: var(--mwi-pw-panel) !important;
  border: 2px solid var(--mwi-pw-border-outer) !important;
  border-radius: 0 !important;
  box-shadow: var(--mwi-pw-pixel-shadow) !important;
}

/* Subtle pixel corner notches on cards & item slots */
[class*="Item_item"] {
  background-color: var(--mwi-pw-panel-elevated) !important;
  border: 2px solid var(--mwi-pw-border-inner) !important;
  border-radius: 0 !important;
  box-shadow: inset 0 0 0 1px rgba(126, 200, 255, 0.08);
  transition: border-color 120ms steps(2, end), transform 120ms steps(2, end);
}

[class*="Item_item"]:hover {
  border-color: var(--mwi-pw-accent) !important;
}

/* Crisp pixel buttons */
[class*="Button_button"] {
  background-color: var(--mwi-pw-panel-elevated) !important;
  color: var(--mwi-pw-text) !important;
  border: 2px solid var(--mwi-pw-border-outer) !important;
  border-radius: 0 !important;
  box-shadow:
    inset 0 -2px 0 0 var(--mwi-pw-border-inner),
    inset 0 2px 0 0 rgba(255, 255, 255, 0.08) !important;
  text-shadow: 1px 1px 0 #080a12;
  transition: background-color 100ms steps(2, end), border-color 100ms steps(2, end);
}

[class*="Button_button"]:hover:not(:disabled) {
  background-color: #242d54 !important;
  border-color: var(--mwi-pw-accent) !important;
}

[class*="Button_button"]:active:not(:disabled) {
  box-shadow: inset 0 2px 0 0 var(--mwi-pw-bg) !important;
}

/* Chunky stepped pixel progress bars */
[class*="ProgressBar_"] {
  background-color: #090b16 !important;
  border: 2px solid var(--mwi-pw-border-outer) !important;
  border-radius: 0 !important;
  box-shadow: inset 0 0 0 1px var(--mwi-pw-border-inner);
  overflow: hidden;
}

[class*="ProgressBar_fill"],
[class*="ProgressBar_bar"],
[class*="ProgressBar_inner"] {
  border-radius: 0 !important;
  background-image: linear-gradient(
    180deg,
    #7ec8ff 0%,
    #4c8fe0 50%,
    #3567b8 100%
  ) !important;
  box-shadow: inset 0 -2px 0 rgba(12, 14, 26, 0.45);
}

/* Tabs */
[class*="TabsComponent_"] [role="tab"],
[class*="TabsComponent_"] button {
  border-radius: 0 !important;
  border-bottom: 2px solid var(--mwi-pw-border-inner);
}

[class*="TabsComponent_"] [aria-selected="true"] {
  border-bottom-color: var(--mwi-pw-gold) !important;
  color: var(--mwi-pw-gold) !important;
}

/* Pixel scrollbars */
[class*="GamePage_"] ::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

[class*="GamePage_"] ::-webkit-scrollbar-track {
  background: var(--mwi-pw-bg);
  border-left: 2px solid var(--mwi-pw-border-inner);
}

[class*="GamePage_"] ::-webkit-scrollbar-thumb {
  background: var(--mwi-pw-border-outer);
  border: 2px solid var(--mwi-pw-bg);
}
`
  );
  var HugunnSkin = class {
    enabled = false;
    isEnabled() {
      return this.enabled;
    }
    enable() {
      this.enabled = true;
      if (typeof document === "undefined") return;
      let styleEl = document.getElementById(
        HUGUNN_SKIN_STYLE_ID
      );
      if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = HUGUNN_SKIN_STYLE_ID;
        styleEl.textContent = HUGUNN_SKIN_CSS;
        (document.head ?? document.documentElement).appendChild(styleEl);
      }
      styleEl.disabled = false;
      document.documentElement.dataset.mwiPwSkin = "on";
    }
    disable() {
      this.enabled = false;
      if (typeof document === "undefined") return;
      const styleEl = document.getElementById(
        HUGUNN_SKIN_STYLE_ID
      );
      if (styleEl) {
        styleEl.remove();
      }
      document.documentElement.dataset.mwiPwSkin = "off";
    }
    setEnabled(enabled) {
      if (enabled) {
        this.enable();
      } else {
        this.disable();
      }
    }
    toggle() {
      this.setEnabled(!this.enabled);
      return this.enabled;
    }
  };

  // src/world/pathfinding.ts
  var VIRTUAL_WIDTH = 384;
  var VIRTUAL_HEIGHT = 216;
  var PLAZA_HUB = Object.freeze({ x: 192, y: 118 });
  var ZONE_BUILDINGS = Object.freeze({
    milking: Object.freeze({ x: 74, y: 124 }),
    woodcutting: Object.freeze({ x: 114, y: 94 }),
    crafting: Object.freeze({ x: 192, y: 86 }),
    labyrinth: Object.freeze({ x: 270, y: 94 }),
    combat: Object.freeze({ x: 310, y: 124 }),
    market: Object.freeze({ x: 192, y: 148 }),
    idle: PLAZA_HUB
  });
  var ZONE_ANCHORS = Object.freeze({
    milking: Object.freeze({ x: 96, y: 126 }),
    woodcutting: Object.freeze({ x: 128, y: 104 }),
    crafting: Object.freeze({ x: 192, y: 100 }),
    labyrinth: Object.freeze({ x: 256, y: 104 }),
    combat: Object.freeze({ x: 288, y: 126 }),
    market: Object.freeze({ x: 192, y: 136 }),
    idle: PLAZA_HUB
  });
  var ZONE_APPROACH_WAYPOINTS = Object.freeze({
    milking: Object.freeze([Object.freeze({ x: 142, y: 122 })]),
    woodcutting: Object.freeze([Object.freeze({ x: 154, y: 110 })]),
    crafting: Object.freeze([]),
    labyrinth: Object.freeze([Object.freeze({ x: 230, y: 110 })]),
    combat: Object.freeze([Object.freeze({ x: 242, y: 122 })]),
    market: Object.freeze([]),
    idle: Object.freeze([])
  });
  var ZONE_HITBOXES = Object.freeze([
    Object.freeze({ zone: "milking", x: 46, y: 108, w: 54, h: 30 }),
    Object.freeze({ zone: "woodcutting", x: 90, y: 58, w: 48, h: 40 }),
    Object.freeze({ zone: "crafting", x: 168, y: 56, w: 48, h: 38 }),
    Object.freeze({ zone: "labyrinth", x: 250, y: 64, w: 40, h: 34 }),
    Object.freeze({ zone: "combat", x: 286, y: 100, w: 48, h: 36 }),
    Object.freeze({ zone: "market", x: 164, y: 126, w: 56, h: 32 })
  ]);
  var ACTION_ANIMATION_MAP = Object.freeze({
    milking: Object.freeze({
      zone: "milking",
      kind: "milking",
      tool: "pail",
      primaryColor: "#ffffff",
      secondaryColor: "#8ad4ff",
      defaultXpLabel: "+42 Milk XP",
      defaultLootLabel: "+1 Cosmic Milk",
      frameCount: 4
    }),
    woodcutting: Object.freeze({
      zone: "woodcutting",
      kind: "woodcutting",
      tool: "axe",
      primaryColor: "#7ee081",
      secondaryColor: "#d4a36a",
      defaultXpLabel: "+58 Grove XP",
      defaultLootLabel: "+1 Arcane Log",
      frameCount: 4
    }),
    crafting: Object.freeze({
      zone: "crafting",
      kind: "crafting",
      tool: "hammer",
      primaryColor: "#ffd166",
      secondaryColor: "#ff8c42",
      defaultXpLabel: "+75 Forge XP",
      defaultLootLabel: "+1 Starlight Bar",
      frameCount: 4
    }),
    labyrinth: Object.freeze({
      zone: "labyrinth",
      kind: "labyrinth",
      tool: "torch",
      primaryColor: "#c792ff",
      secondaryColor: "#ffd166",
      defaultXpLabel: "+90 Maze XP",
      defaultLootLabel: "+1 Shroud Relic",
      frameCount: 4
    }),
    combat: Object.freeze({
      zone: "combat",
      kind: "combat",
      tool: "blade",
      primaryColor: "#ff6b9d",
      secondaryColor: "#c792ff",
      defaultXpLabel: "+120 Combat XP",
      defaultLootLabel: "+1 Dragon Scale",
      frameCount: 4
    }),
    market: Object.freeze({
      zone: "market",
      kind: "market",
      tool: "coin",
      primaryColor: "#ffd166",
      secondaryColor: "#7ec8ff",
      defaultXpLabel: "+250 Gold",
      defaultLootLabel: "Trade Filled!",
      frameCount: 4
    }),
    idle: Object.freeze({
      zone: "idle",
      kind: "idle",
      tool: "none",
      primaryColor: "#7ec8ff",
      secondaryColor: "#b8d7ff",
      defaultXpLabel: "Resting...",
      defaultLootLabel: "",
      frameCount: 2
    })
  });
  function getActionAnimation(zone) {
    return ACTION_ANIMATION_MAP[zone] ?? ACTION_ANIMATION_MAP.idle;
  }
  function pointsEqual(a, b) {
    return Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y);
  }
  function dedupeConsecutive(points) {
    const result = [];
    for (const pt of points) {
      const prev = result[result.length - 1];
      if (!prev || !pointsEqual(prev, pt)) {
        result.push({ x: Math.round(pt.x), y: Math.round(pt.y) });
      }
    }
    return result;
  }
  function computePathFromPoint(current, fromZone, toZone) {
    const target = ZONE_ANCHORS[toZone] ?? PLAZA_HUB;
    if (fromZone === toZone) {
      return [{ x: target.x, y: target.y }];
    }
    const distToHub = Math.hypot(current.x - PLAZA_HUB.x, current.y - PLAZA_HUB.y);
    const waypoints = [];
    if (distToHub > 10 && fromZone !== "idle") {
      const departSpoke = ZONE_APPROACH_WAYPOINTS[fromZone] ?? [];
      for (let i = departSpoke.length - 1; i >= 0; i--) {
        const wp = departSpoke[i];
        if (Math.hypot(wp.x - PLAZA_HUB.x, wp.y - PLAZA_HUB.y) < distToHub) {
          waypoints.push(wp);
        }
      }
    }
    if (toZone !== "idle") {
      waypoints.push(PLAZA_HUB);
    }
    const arriveSpoke = ZONE_APPROACH_WAYPOINTS[toZone] ?? [];
    for (const wp of arriveSpoke) {
      waypoints.push(wp);
    }
    waypoints.push(target);
    return dedupeConsecutive(waypoints);
  }
  function stepAlongPath(current, path, speedPxPerTick = 4.5, previousFacing = "right") {
    if (path.length === 0) {
      return {
        pos: { x: current.x, y: current.y },
        remaining: [],
        arrived: true,
        moving: false,
        facing: previousFacing
      };
    }
    const queue = path.map((p) => ({ x: p.x, y: p.y }));
    let cx = current.x;
    let cy = current.y;
    let budget = Math.max(0.5, speedPxPerTick);
    let facing = previousFacing;
    while (queue.length > 0 && budget > 0) {
      const next = queue[0];
      const dx = next.x - cx;
      const dy = next.y - cy;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.25) {
        facing = dx < 0 ? "left" : "right";
      }
      if (dist <= budget) {
        cx = next.x;
        cy = next.y;
        budget -= dist;
        queue.shift();
      } else {
        const ratio = budget / dist;
        cx += dx * ratio;
        cy += dy * ratio;
        budget = 0;
      }
    }
    return {
      pos: { x: cx, y: cy },
      remaining: queue,
      arrived: queue.length === 0,
      moving: true,
      facing
    };
  }
  function hitTestZone(vx, vy, bobOffset = 0) {
    for (const box of ZONE_HITBOXES) {
      const by = box.y + bobOffset;
      if (vx >= box.x && vx <= box.x + box.w && vy >= by && vy <= by + box.h) {
        return box.zone;
      }
    }
    return null;
  }
  var FloatingTextManager = class {
    items = [];
    nextId = 1;
    maxItems;
    constructor(maxItems = 14) {
      this.maxItems = Math.max(1, maxItems);
    }
    spawn(text, x, y, color, maxAge = 20, vy = -0.65) {
      const trimmed = text.trim();
      if (!trimmed) return null;
      const item = {
        id: this.nextId++,
        text: trimmed,
        x: Math.round(x),
        y: Math.round(y),
        vy,
        color,
        age: 0,
        maxAge: Math.max(4, Math.round(maxAge))
      };
      this.items.push(item);
      if (this.items.length > this.maxItems) {
        this.items.splice(0, this.items.length - this.maxItems);
      }
      return item;
    }
    step() {
      const alive = [];
      for (const item of this.items) {
        item.age += 1;
        item.y += item.vy;
        if (item.age < item.maxAge) {
          alive.push(item);
        }
      }
      this.items = alive;
    }
    getActive() {
      return this.items;
    }
    clear() {
      this.items = [];
    }
  };

  // src/world/types.ts
  var ISLAND_ZONES = [
    {
      id: "milking",
      labelEn: "Pasture",
      labelCn: "\u795E\u5723\u7267\u573A",
      accent: "#8ad4ff",
      nx: 74 / 384,
      ny: 124 / 216
    },
    {
      id: "woodcutting",
      labelEn: "Grove",
      labelCn: "\u8FDC\u53E4\u6797\u5730",
      accent: "#7ee081",
      nx: 114 / 384,
      ny: 94 / 216
    },
    {
      id: "crafting",
      labelEn: "Workshop",
      labelCn: "\u661F\u5149\u5DE5\u574A",
      accent: "#ffb36b",
      nx: 192 / 384,
      ny: 86 / 216
    },
    {
      id: "labyrinth",
      labelEn: "Labyrinth",
      labelCn: "\u8FF7\u5BAB\u77F3\u95E8",
      accent: "#c792ff",
      nx: 270 / 384,
      ny: 94 / 216
    },
    {
      id: "combat",
      labelEn: "Dragon Rift",
      labelCn: "\u5DE8\u9F99\u4F20\u9001\u95E8",
      accent: "#ff6b9d",
      nx: 310 / 384,
      ny: 124 / 216
    },
    {
      id: "market",
      labelEn: "Market",
      labelCn: "\u94F6\u6CB3\u4EA4\u6613\u6240",
      accent: "#f5c96b",
      nx: 192 / 384,
      ny: 148 / 216
    }
  ];
  var ZONE_MAP = {
    milking: ISLAND_ZONES[0],
    woodcutting: ISLAND_ZONES[1],
    crafting: ISLAND_ZONES[2],
    labyrinth: ISLAND_ZONES[3],
    combat: ISLAND_ZONES[4],
    market: ISLAND_ZONES[5],
    idle: {
      id: "idle",
      labelEn: "Starlit Plaza",
      labelCn: "\u661F\u5149\u5E7F\u573A",
      accent: "#7ec8ff",
      nx: 192 / 384,
      ny: 118 / 216
    }
  };
  function getZoneLabel(zone) {
    const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    return `${meta.labelCn} \xB7 ${meta.labelEn}`;
  }

  // src/world/sprites.ts
  var STAR_COLORS = ["#ffffff", "#b8d7ff", "#ffe394", "#ffb3d9", "#c792ff"];
  function createStarfield(count = 88) {
    const stars = [];
    let seed = 4219;
    const nextRand = () => {
      seed = seed * 16807 % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const bright = nextRand() > 0.74;
      const color = STAR_COLORS[Math.floor(nextRand() * STAR_COLORS.length)] ?? "#ffffff";
      stars.push({
        x: Math.floor(nextRand() * VIRTUAL_WIDTH),
        y: Math.floor(nextRand() * (VIRTUAL_HEIGHT * 0.85)),
        phase: Math.floor(nextRand() * 32),
        color,
        bright
      });
    }
    return stars;
  }
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function drawOutlinedText(ctx, text, x, y, fillColor, outlineColor = "#080a12") {
    const ix = Math.round(x);
    const iy = Math.round(y);
    ctx.fillStyle = outlineColor;
    ctx.fillText(text, ix - 1, iy);
    ctx.fillText(text, ix + 1, iy);
    ctx.fillText(text, ix, iy - 1);
    ctx.fillText(text, ix, iy + 1);
    ctx.fillStyle = fillColor;
    ctx.fillText(text, ix, iy);
  }
  function drawCosmosBackdrop(ctx, stars, tick) {
    const bands = [
      { y: 0, h: 38, color: "#070914" },
      { y: 38, h: 42, color: "#0b0e1e" },
      { y: 80, h: 48, color: "#10152b" },
      { y: 128, h: 46, color: "#151c38" },
      { y: 174, h: 42, color: "#11162c" }
    ];
    for (const b of bands) {
      px(ctx, 0, b.y, VIRTUAL_WIDTH, b.h, b.color);
    }
    for (let i = 0; i < 20; i++) {
      const nx = 10 + i * 19;
      const ny = 52 - Math.floor(i * 1.7) + i % 3 * 4;
      px(ctx, nx, ny, 28, 12, "rgba(104, 152, 255, 0.055)");
      if (i % 2 === 0) {
        px(ctx, nx + 6, ny - 4, 20, 8, "rgba(199, 146, 255, 0.05)");
      }
      if (i % 3 === 1) {
        px(ctx, nx + 4, ny + 6, 18, 7, "rgba(126, 224, 180, 0.04)");
      }
    }
    px(ctx, 40, 156, 304, 24, "rgba(126, 160, 255, 0.04)");
    px(ctx, 90, 164, 204, 18, "rgba(199, 146, 255, 0.04)");
    for (const s of stars) {
      const phase = (tick + s.phase) % 24;
      if (phase < 3) {
        px(ctx, s.x, s.y, 1, 1, "#394575");
      } else if (s.bright && phase >= 18) {
        px(ctx, s.x, s.y, 1, 1, "#ffffff");
        px(ctx, s.x - 1, s.y, 3, 1, "rgba(200, 224, 255, 0.45)");
        px(ctx, s.x, s.y - 1, 1, 3, "rgba(200, 224, 255, 0.45)");
      } else {
        px(ctx, s.x, s.y, 1, 1, s.color);
      }
    }
    drawShootingStar(ctx, tick, 0, 56, 16, 1, 0.55);
    drawShootingStar(ctx, tick, 48, 250, 10, -1, 0.45);
    px(ctx, 336, 14, 14, 14, "rgba(245, 226, 168, 0.14)");
    px(ctx, 338, 16, 10, 10, "#f5e2a8");
    px(ctx, 336, 18, 14, 6, "#f5e2a8");
    px(ctx, 338, 15, 6, 2, "#fff5d6");
    px(ctx, 342, 16, 8, 9, "#070914");
    const driftA = Math.round(Math.sin(tick * 0.08) * 1);
    const driftB = Math.round(Math.cos(tick * 0.07) * 1);
    drawMiniIslet(ctx, 24, 52 + driftA, 18);
    drawMiniIslet(ctx, 344, 64 + driftB, 14);
    const cloudX1 = tick * 0.3 % (VIRTUAL_WIDTH + 80) - 40;
    const cloudX2 = (tick * 0.18 + 200) % (VIRTUAL_WIDTH + 80) - 40;
    drawCosmicCloud(ctx, cloudX1, 36, "#171f3e", "#232e59");
    drawCosmicCloud(ctx, cloudX2, 24, "#141b36", "#1e284d");
  }
  function drawShootingStar(ctx, tick, offset, startX, startY, dirX, slopeY) {
    const cycle = (tick + offset) % 96;
    if (cycle > 14) return;
    const headX = startX + dirX * cycle * 4;
    const headY = startY + cycle * 4 * slopeY;
    px(ctx, headX, headY, 2, 2, "#ffffff");
    px(ctx, headX - dirX * 3, headY - 2, 2, 1, "#b8d7ff");
    px(ctx, headX - dirX * 6, headY - 3, 2, 1, "rgba(184, 215, 255, 0.55)");
    px(ctx, headX - dirX * 9, headY - 5, 2, 1, "rgba(184, 215, 255, 0.25)");
  }
  function drawMiniIslet(ctx, x, y, w) {
    px(ctx, x, y, w, 3, "#2b5949");
    px(ctx, x + 2, y - 1, w - 4, 2, "#3b7a62");
    px(ctx, x + 2, y + 3, w - 4, 3, "#26243d");
    px(ctx, x + 5, y + 6, Math.max(4, w - 10), 3, "#1a182b");
    px(ctx, x + Math.floor(w / 2) - 1, y + 9, 2, 3, "#7ec8ff");
  }
  function drawCosmicCloud(ctx, x, y, shadow, light) {
    px(ctx, x, y + 3, 36, 5, shadow);
    px(ctx, x + 4, y, 22, 5, light);
    px(ctx, x + 10, y - 2, 12, 3, light);
  }
  function drawFloatingIslandTerrain(ctx, bob, tick) {
    const baseY = 112 + bob;
    const cliffTiers = [
      { x: 40, y: baseY + 34, w: 304, h: 10, c: "#3d3759" },
      { x: 52, y: baseY + 44, w: 280, h: 10, c: "#322d4a" },
      { x: 70, y: baseY + 54, w: 244, h: 9, c: "#28243d" },
      { x: 96, y: baseY + 63, w: 192, h: 8, c: "#201c33" },
      { x: 128, y: baseY + 71, w: 128, h: 7, c: "#181529" },
      { x: 158, y: baseY + 78, w: 68, h: 6, c: "#121020" },
      { x: 178, y: baseY + 84, w: 28, h: 5, c: "#0d0b18" }
    ];
    for (const t of cliffTiers) {
      px(ctx, t.x, t.y, t.w, t.h, t.c);
    }
    px(ctx, 48, baseY + 36, 54, 4, "#524b75");
    px(ctx, 134, baseY + 38, 76, 4, "#524b75");
    px(ctx, 258, baseY + 36, 68, 4, "#524b75");
    px(ctx, 84, baseY + 48, 42, 3, "#443e63");
    px(ctx, 206, baseY + 50, 56, 3, "#443e63");
    px(ctx, 114, baseY + 40, 3, 18, "#171426");
    px(ctx, 232, baseY + 42, 3, 20, "#171426");
    px(ctx, 166, baseY + 56, 3, 16, "#121020");
    const vines = [
      { x: 78, y: baseY + 50, h: 14 },
      { x: 118, y: baseY + 60, h: 16 },
      { x: 254, y: baseY + 56, h: 15 },
      { x: 298, y: baseY + 44, h: 12 }
    ];
    for (const v of vines) {
      px(ctx, v.x, v.y, 2, v.h, "#375e48");
      px(ctx, v.x + 1, v.y + 3, 1, v.h - 4, "#4d8263");
    }
    const crystalPulse = tick % 12 < 6;
    drawHangingCrystal(ctx, 190, baseY + 86, crystalPulse ? "#9ee8ff" : "#7ec8ff", "#4b86c9");
    drawHangingCrystal(ctx, 138, baseY + 74, crystalPulse ? "#d5a8ff" : "#b278f5", "#6e42a8");
    drawHangingCrystal(ctx, 240, baseY + 72, crystalPulse ? "#9ee8ff" : "#7ec8ff", "#4b86c9");
    px(ctx, 36, baseY + 26, 312, 9, "#5e4537");
    px(ctx, 40, baseY + 32, 304, 4, "#453126");
    for (let gx = 42; gx < 338; gx += 12) {
      const toothH = 3 + gx * 7 % 3;
      px(ctx, gx, baseY + 25, 6, toothH, "#2b6b4d");
    }
    px(ctx, 34, baseY - 10, 316, 38, "#286147");
    px(ctx, 44, baseY - 22, 296, 52, "#2f7354");
    px(ctx, 56, baseY - 30, 272, 56, "#3c8c63");
    px(ctx, 78, baseY - 36, 228, 38, "#4ba371");
    px(ctx, 108, baseY - 38, 168, 18, "#58b57d");
    for (let gx = 62; gx < 322; gx += 14) {
      px(ctx, gx, baseY - 24 + gx % 3 * 6, 4, 2, "#58b57d");
      px(ctx, gx + 5, baseY + 6 + gx % 2 * 5, 4, 2, "#2e7052");
    }
    drawWaterfall(ctx, 54, baseY + 24, 48, tick, 0);
    drawWaterfall(ctx, 318, baseY + 22, 52, tick, 3);
    drawCobblestoneNetwork(ctx, bob, tick);
    const sway = tick % 16 < 8 ? 0 : 1;
    const tufts = [
      { x: 52, y: baseY - 2 },
      { x: 94, y: baseY - 18 },
      { x: 146, y: baseY - 28 },
      { x: 236, y: baseY - 28 },
      { x: 292, y: baseY - 14 },
      { x: 332, y: baseY + 2 },
      { x: 118, y: baseY + 18 },
      { x: 268, y: baseY + 18 }
    ];
    for (const t of tufts) {
      px(ctx, t.x, t.y, 1, 3, "#22523c");
      px(ctx, t.x + 1 + sway, t.y - 1, 1, 3, "#72d18e");
      px(ctx, t.x + 3, t.y, 1, 3, "#58b57d");
    }
    const flowers = [
      { x: 64, y: baseY - 6, c: "#ffd166" },
      { x: 102, y: baseY + 14, c: "#ff9ec4" },
      { x: 152, y: baseY + 20, c: "#9ee8ff" },
      { x: 232, y: baseY + 20, c: "#ffd166" },
      { x: 284, y: baseY - 8, c: "#ff9ec4" },
      { x: 142, y: baseY - 12, c: "#ffffff" },
      { x: 242, y: baseY - 12, c: "#9ee8ff" }
    ];
    for (const f of flowers) {
      px(ctx, f.x, f.y + 1, 1, 2, "#2d7a4f");
      px(ctx, f.x, f.y, 2, 1, f.c);
    }
  }
  function drawHangingCrystal(ctx, x, y, bright, dark) {
    px(ctx, x - 2, y, 4, 6, dark);
    px(ctx, x - 1, y + 1, 2, 7, bright);
    px(ctx, x, y + 8, 1, 2, "#ffffff");
  }
  function drawWaterfall(ctx, x, y, height, tick, phase) {
    px(ctx, x - 2, y - 2, 12, 4, "#4c9be8");
    px(ctx, x - 1, y - 2, 10, 2, "#9ee8ff");
    px(ctx, x, y, 8, height, "#3d88d9");
    px(ctx, x + 2, y, 4, height, "#68b8f7");
    const f = (tick + phase) % 8;
    for (let dy = 0; dy < height - 4; dy += 8) {
      const sy = y + (dy + f * 2) % (height - 4);
      px(ctx, x + 1, sy, 2, 4, "#b8f0ff");
      px(ctx, x + 5, y + (dy + f * 2 + 4) % (height - 4), 2, 3, "#e0faff");
    }
    const mist = tick % 6 < 3 ? 0 : 1;
    px(ctx, x - 2 - mist, y + height - 2, 12 + mist * 2, 3, "rgba(158, 232, 255, 0.45)");
    px(ctx, x + 1, y + height + 1, 6, 2, "rgba(184, 240, 255, 0.25)");
  }
  function drawCobblestonePathSegment(ctx, from, to) {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / 4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(from.x + (to.x - from.x) * t);
      const y = Math.round(from.y + (to.y - from.y) * t);
      px(ctx, x - 3, y - 2, 7, 5, "#4c5475");
      px(ctx, x - 2, y - 1, 5, 3, i % 2 === 0 ? "#7884ad" : "#68739c");
    }
  }
  function drawCobblestoneNetwork(ctx, bob, tick) {
    const hub = { x: PLAZA_HUB.x, y: PLAZA_HUB.y + bob };
    const spokes = [
      [hub, { x: 142, y: 122 + bob }, { x: 96, y: 126 + bob }],
      [hub, { x: 154, y: 110 + bob }, { x: 128, y: 104 + bob }],
      [hub, { x: 192, y: 100 + bob }],
      [hub, { x: 230, y: 110 + bob }, { x: 256, y: 104 + bob }],
      [hub, { x: 242, y: 122 + bob }, { x: 288, y: 126 + bob }],
      [hub, { x: 192, y: 138 + bob }]
    ];
    for (const chain of spokes) {
      for (let i = 0; i < chain.length - 1; i++) {
        drawCobblestonePathSegment(ctx, chain[i], chain[i + 1]);
      }
    }
    px(ctx, hub.x - 22, hub.y - 10, 44, 20, "#3e4666");
    px(ctx, hub.x - 18, hub.y - 12, 36, 24, "#3e4666");
    px(ctx, hub.x - 20, hub.y - 8, 40, 16, "#657199");
    px(ctx, hub.x - 16, hub.y - 10, 32, 20, "#7885b3");
    const glow = tick % 10 < 5 ? "#ffd166" : "#9ee8ff";
    px(ctx, hub.x - 4, hub.y - 1, 9, 2, glow);
    px(ctx, hub.x - 1, hub.y - 4, 3, 8, glow);
    px(ctx, hub.x - 1, hub.y - 1, 3, 2, "#ffffff");
    const lanterns = [
      { x: hub.x - 19, y: hub.y - 9 },
      { x: hub.x + 17, y: hub.y - 9 },
      { x: hub.x - 19, y: hub.y + 6 },
      { x: hub.x + 17, y: hub.y + 6 }
    ];
    for (const l of lanterns) {
      px(ctx, l.x, l.y - 3, 2, 5, "#2b314d");
      px(ctx, l.x, l.y - 4, 2, 2, tick % 8 < 4 ? "#ffd166" : "#ffab40");
    }
  }
  function drawZoneBuilding(ctx, zone, bob, tick, isActive) {
    const b = ZONE_BUILDINGS[zone];
    const x = b.x;
    const y = b.y + bob;
    switch (zone) {
      case "milking":
        drawMilkingPasture(ctx, x, y, tick, isActive);
        break;
      case "woodcutting":
        drawAncientGrove(ctx, x, y, tick, isActive);
        break;
      case "crafting":
        drawStarlightWorkshop(ctx, x, y, tick, isActive);
        break;
      case "labyrinth":
        drawLabyrinthGate(ctx, x, y, tick, isActive);
        break;
      case "combat":
        drawDragonPortal(ctx, x, y, tick, isActive);
        break;
      case "market":
        drawGalacticMarket(ctx, x, y, tick, isActive);
        break;
    }
  }
  function drawMilkingPasture(ctx, x, y, tick, isActive) {
    px(ctx, x - 24, y - 6, 48, 16, "#397d56");
    px(ctx, x - 20, y - 4, 40, 12, "#4ea36d");
    px(ctx, x - 24, y - 10, 48, 2, "#9c6b46");
    px(ctx, x - 24, y - 7, 48, 2, "#7d5233");
    for (let fx = x - 24; fx <= x + 22; fx += 11) {
      px(ctx, fx, y - 13, 3, 9, "#633f26");
      px(ctx, fx + 1, y - 13, 1, 8, "#b58056");
    }
    px(ctx, x - 21, y - 4, 9, 6, "#c79636");
    px(ctx, x - 20, y - 5, 7, 4, "#f2c95c");
    px(ctx, x - 18, y - 3, 5, 1, "#9c6b26");
    const chew = tick % 12 < 6 ? 0 : 1;
    drawCosmicCow(ctx, x - 6, y - 1, tick, chew, 1);
    drawCosmicCow(ctx, x + 9, y - 6, tick + 5, (tick + 3) % 10 < 5 ? 0 : 1, -1);
    px(ctx, x + 12, y + 1, 5, 5, "#8fa1c7");
    px(ctx, x + 13, y + 1, 3, 4, "#c7d6f5");
    px(ctx, x + 13, y, 3, 2, "#ffffff");
    if (isActive && tick % 6 < 3) {
      px(ctx, x + 14, y - 3, 1, 2, "#ffffff");
    }
    px(ctx, x - 24, y + 7, 30, 2, "#9c6b46");
    px(ctx, x - 24, y + 5, 3, 6, "#633f26");
    px(ctx, x - 10, y + 5, 3, 6, "#633f26");
    px(ctx, x + 4, y + 5, 3, 6, "#633f26");
  }
  function drawCosmicCow(ctx, x, y, tick, headBob, dir) {
    px(ctx, x - 6, y + 3, 13, 2, "rgba(9, 11, 22, 0.45)");
    px(ctx, x - 5, y + 1, 2, 3, "#2b4d8c");
    px(ctx, x - 1, y + 1, 2, 3, "#2b4d8c");
    px(ctx, x + 3, y + 1, 2, 3, "#2b4d8c");
    px(ctx, x - 6, y - 5, 13, 7, "#192a52");
    px(ctx, x - 5, y - 4, 11, 5, "#4e94e8");
    px(ctx, x - 4, y - 4, 9, 2, "#8ad4ff");
    px(ctx, x - 3, y - 3, 2, 2, "#e8f7ff");
    px(ctx, x + 2, y - 2, 2, 1, "#ffd166");
    const wag = tick % 8 < 4 ? 0 : 1;
    const tailX = dir === 1 ? x - 7 : x + 7;
    px(ctx, tailX, y - 3 + wag, 2, 2, "#8ad4ff");
    const hx = dir === 1 ? x + 5 : x - 9;
    const hy = y - 6 + headBob;
    px(ctx, hx, hy, 5, 5, "#192a52");
    px(ctx, hx + 1, hy + 1, 3, 3, "#72b8ff");
    px(ctx, hx + 1, hy + 3, 3, 1, "#ffbfd6");
    px(ctx, hx, hy - 2, 1, 2, "#ffd166");
    px(ctx, hx + 4, hy - 2, 1, 2, "#ffd166");
  }
  function drawAncientGrove(ctx, x, y, tick, isActive) {
    px(ctx, x - 20, y - 2, 40, 8, "rgba(11, 26, 22, 0.45)");
    px(ctx, x - 6, y - 16, 12, 18, "#2b1b14");
    px(ctx, x - 5, y - 15, 10, 16, "#593928");
    px(ctx, x - 3, y - 14, 4, 14, "#784e38");
    px(ctx, x - 9, y - 2, 4, 4, "#593928");
    px(ctx, x + 5, y - 2, 4, 4, "#593928");
    const runeColor = tick % 10 < 5 ? "#7efce0" : "#4ec4b6";
    px(ctx, x - 1, y - 11, 2, 4, runeColor);
    px(ctx, x - 2, y - 9, 4, 1, runeColor);
    const leafShift = tick % 12 < 6 ? 0 : 1;
    px(ctx, x - 19, y - 24, 38, 12, "#13382c");
    px(ctx, x - 17, y - 25, 34, 11, "#1e5c45");
    px(ctx, x - 14, y - 31, 28, 12, "#2a7d5c");
    px(ctx, x - 9, y - 35, 18, 9, "#3fa374");
    px(ctx, x - 12 + leafShift, y - 26, 8, 3, "#6ee39d");
    px(ctx, x + 2 - leafShift, y - 29, 7, 3, "#7efce0");
    px(ctx, x - 4, y - 34, 8, 3, "#9ef5c0");
    if (isActive) {
      px(ctx, x - 14, y - 22, 2, 2, "#b8fff0");
      px(ctx, x + 12, y - 24, 2, 2, "#b8fff0");
    }
    px(ctx, x - 22, y - 5, 11, 7, "#164532");
    px(ctx, x - 21, y - 6, 9, 5, "#2b7a55");
    px(ctx, x - 19, y - 4, 2, 2, "#ff5c8a");
    px(ctx, x - 15, y - 5, 2, 2, "#ff5c8a");
    px(ctx, x - 17, y - 2, 2, 2, "#ffd166");
    px(ctx, x + 11, y - 3, 9, 6, "#3d2519");
    px(ctx, x + 12, y - 2, 7, 4, "#6b452f");
    px(ctx, x + 12, y - 4, 7, 2, "#d4a36a");
    px(ctx, x + 14, y - 4, 3, 1, "#a67646");
    const ff1x = x - 16 + Math.round(Math.sin(tick * 0.25) * 6);
    const ff1y = y - 16 + Math.round(Math.cos(tick * 0.2) * 4);
    const ff2x = x + 15 + Math.round(Math.cos(tick * 0.22) * 5);
    const ff2y = y - 22 + Math.round(Math.sin(tick * 0.28) * 5);
    px(ctx, ff1x, ff1y, 2, 2, tick % 6 < 3 ? "#fff3a1" : "#7ee081");
    px(ctx, ff2x, ff2y, 2, 2, tick % 8 < 4 ? "#7efce0" : "#fff3a1");
  }
  function drawStarlightWorkshop(ctx, x, y, tick, isActive) {
    px(ctx, x - 22, y - 1, 44, 6, "rgba(9, 11, 22, 0.45)");
    px(ctx, x + 8, y - 30, 7, 16, "#23283d");
    px(ctx, x + 9, y - 29, 5, 14, "#4e5878");
    px(ctx, x + 7, y - 31, 9, 2, "#6c79a3");
    const s1 = tick % 12;
    const s2 = (tick + 6) % 12;
    px(ctx, x + 10 + Math.floor(s1 / 4), y - 34 - s1, 4, 3, "rgba(210, 224, 255, 0.6)");
    px(ctx, x + 11 + Math.floor(s2 / 3), y - 35 - s2, 3, 3, "rgba(180, 196, 235, 0.4)");
    px(ctx, x - 17, y - 16, 34, 17, "#1b1f33");
    px(ctx, x - 16, y - 15, 32, 15, "#4c5473");
    px(ctx, x - 16, y - 15, 3, 15, "#734a30");
    px(ctx, x + 13, y - 15, 3, 15, "#734a30");
    px(ctx, x - 16, y - 15, 32, 2, "#734a30");
    px(ctx, x - 20, y - 19, 40, 4, "#472132");
    px(ctx, x - 18, y - 22, 36, 4, "#6e3147");
    px(ctx, x - 14, y - 25, 28, 4, "#8f4159");
    px(ctx, x - 9, y - 27, 18, 3, "#b55972");
    px(ctx, x - 18, y - 17, 36, 1, "#ffd166");
    px(ctx, x - 6, y - 9, 12, 9, "#171524");
    const fireFrame = tick % 6;
    px(ctx, x - 5, y - 7, 10, 7, fireFrame < 3 ? "#e85d2a" : "#ff7b33");
    px(ctx, x - 3, y - 6, 6, 5, fireFrame < 2 ? "#ffae42" : "#ffd166");
    px(ctx, x - 1, y - 4, 2, 3, "#fff6cc");
    px(ctx, x - 13, y - 11, 5, 5, "#2b2016");
    px(ctx, x - 12, y - 10, 3, 3, "#ffd166");
    px(ctx, x - 23, y - 3, 7, 2, "#8b97bd");
    px(ctx, x - 21, y - 1, 4, 2, "#4e5673");
    px(ctx, x - 22, y + 1, 6, 2, "#343b54");
    if (isActive && tick % 4 < 2) {
      px(ctx, x - 20, y - 6, 2, 2, "#ffd166");
    }
    px(ctx, x + 16, y - 4, 8, 6, "#1f2336");
    px(ctx, x + 17, y - 3, 6, 4, "#363d5c");
    px(ctx, x + 17, y - 5, 6, 2, tick % 6 < 3 ? "#7ee081" : "#c792ff");
    px(ctx, x + 19, y - 7 - tick % 4, 2, 2, "#b8ffb8");
  }
  function drawLabyrinthGate(ctx, x, y, tick, isActive) {
    px(ctx, x - 18, y - 1, 36, 6, "rgba(9, 11, 22, 0.5)");
    px(ctx, x - 15, y - 24, 30, 25, "#1b1730");
    px(ctx, x - 14, y - 22, 6, 23, "#524978");
    px(ctx, x + 8, y - 22, 6, 23, "#524978");
    px(ctx, x - 16, y - 26, 32, 6, "#655b91");
    px(ctx, x - 12, y - 28, 24, 3, "#7b70ad");
    px(ctx, x - 14, y - 14, 6, 1, "#312b4a");
    px(ctx, x + 8, y - 10, 6, 1, "#312b4a");
    px(ctx, x - 14, y - 24, 4, 2, "#3e855c");
    px(ctx, x + 10, y - 25, 3, 2, "#3e855c");
    px(ctx, x - 2, y - 25, 4, 4, tick % 8 < 4 ? "#c792ff" : "#9ee8ff");
    px(ctx, x - 8, y - 20, 16, 20, "#130d29");
    px(ctx, x - 6, y - 18, 12, 16, "#271952");
    const swirl = tick % 8;
    px(ctx, x - 4, y - 16, 8, 12, swirl < 4 ? "#4d2d94" : "#633bb8");
    px(ctx, x - 2, y - 13, 4, 6, swirl % 4 < 2 ? "#c792ff" : "#9c6bf5");
    const rx = x + Math.round(Math.cos(tick * 0.4) * 4);
    const ry = y - 10 + Math.round(Math.sin(tick * 0.4) * 4);
    px(ctx, rx, ry, 2, 2, "#e6d4ff");
    const flame = tick % 4;
    drawTorch(ctx, x - 12, y - 12, flame, isActive);
    drawTorch(ctx, x + 10, y - 12, (flame + 2) % 4, isActive);
  }
  function drawTorch(ctx, x, y, frame, bright) {
    px(ctx, x, y, 2, 5, "#4a3525");
    px(ctx, x - 1, y - 3, 4, 3, bright ? "rgba(255, 180, 66, 0.35)" : "rgba(255, 160, 66, 0.2)");
    px(ctx, x, y - 3, 2, 3, frame < 2 ? "#ff8c42" : "#ffd166");
    px(ctx, x + frame % 2, y - 4, 1, 2, "#fff5cc");
  }
  function drawDragonPortal(ctx, x, y, tick, isActive) {
    px(ctx, x - 22, y - 1, 44, 6, "#1f1629");
    px(ctx, x - 19, y - 3, 38, 4, "#362547");
    px(ctx, x - 15, y - 4, 30, 2, "#54396e");
    px(ctx, x - 15, y - 26, 30, 23, "#170f21");
    px(ctx, x - 14, y - 25, 5, 22, "#3a244f");
    px(ctx, x + 9, y - 25, 5, 22, "#3a244f");
    px(ctx, x - 12, y - 28, 24, 5, "#4e2f6b");
    px(ctx, x - 14, y - 31, 3, 5, "#6b3f91");
    px(ctx, x + 11, y - 31, 3, 5, "#6b3f91");
    px(ctx, x - 2, y - 32, 4, 5, "#a855f7");
    px(ctx, x - 13, y - 18, 2, 4, "#d946ef");
    px(ctx, x + 11, y - 14, 2, 4, "#d946ef");
    px(ctx, x - 9, y - 23, 18, 20, "#210b30");
    const riftPulse = tick % 6;
    px(ctx, x - 7, y - 21, 14, 16, riftPulse < 3 ? "#581c87" : "#701a75");
    px(ctx, x - 5, y - 19, 10, 12, riftPulse % 3 === 0 ? "#c026d3" : "#9333ea");
    px(ctx, x - 3, y - 16, 6, 6, "#f472b6");
    px(ctx, x - 4, y - 18, 8, 5, "#190826");
    px(ctx, x - 6, y - 20, 2, 3, "#190826");
    px(ctx, x + 4, y - 20, 2, 3, "#190826");
    const eyeColor = tick % 8 < 4 ? "#ff3b6b" : "#ffd166";
    px(ctx, x - 3, y - 16, 2, 1, eyeColor);
    px(ctx, x + 1, y - 16, 2, 1, eyeColor);
    const sx = x + Math.round(Math.sin(tick * 0.5) * 14);
    const sy = y - 14 + Math.round(Math.cos(tick * 0.6) * 8);
    px(ctx, sx, sy, 2, 2, "#ff6b9d");
    if (isActive) {
      const slashPhase = tick % 6;
      if (slashPhase < 3) {
        px(ctx, x - 10 + slashPhase * 4, y - 18 + slashPhase * 3, 8, 2, "#ffffff");
        px(ctx, x - 11 + slashPhase * 4, y - 17 + slashPhase * 3, 6, 2, "#ff6b9d");
      } else {
        px(ctx, x - 6, y - 14, 12, 2, "#c792ff");
        px(ctx, x - 2, y - 18, 4, 10, "#ffd166");
      }
    }
  }
  function drawGalacticMarket(ctx, x, y, tick, isActive) {
    px(ctx, x - 24, y, 48, 5, "rgba(9, 11, 22, 0.45)");
    px(ctx, x - 18, y - 16, 3, 17, "#5c3c24");
    px(ctx, x + 15, y - 16, 3, 17, "#5c3c24");
    px(ctx, x - 2, y - 13, 4, 4, "#ffe0bd");
    px(ctx, x - 3, y - 15, 6, 2, "#7ec8ff");
    px(ctx, x - 3, y - 9, 6, 5, "#4b3b8c");
    px(ctx, x - 19, y - 6, 38, 8, "#3d2616");
    px(ctx, x - 18, y - 5, 36, 6, "#875938");
    px(ctx, x - 18, y - 6, 36, 2, "#b88054");
    px(ctx, x - 14, y - 8, 5, 2, "#f5c96b");
    px(ctx, x - 13, y - 9, 3, 1, "#fff2b2");
    px(ctx, x + 5, y - 8, 3, 3, "#7efce0");
    px(ctx, x + 10, y - 8, 3, 3, "#ff6b9d");
    if (tick % 6 < 3 || isActive) {
      px(ctx, x - 12, y - 11, 1, 1, "#ffffff");
      px(ctx, x + 6, y - 10, 1, 1, "#ffffff");
    }
    for (let i = 0; i < 8; i++) {
      const color = i % 2 === 0 ? "#d94862" : "#f5d78e";
      px(ctx, x - 20 + i * 5, y - 21, 5, 6, color);
      px(ctx, x - 20 + i * 5, y - 15, 5, 2, i % 2 === 0 ? "#9c2d42" : "#c9a659");
    }
    px(ctx, x - 21, y - 22, 42, 1, "#2b1921");
    px(ctx, x - 15, y - 14, 2, 3, tick % 8 < 4 ? "#ffd166" : "#ffab40");
    px(ctx, x + 19, y - 4, 8, 6, "#5c3c24");
    px(ctx, x + 20, y - 3, 6, 4, "#9c6b46");
    px(ctx, x - 27, y - 3, 7, 5, "#5c3c24");
    px(ctx, x - 26, y - 2, 5, 3, "#875938");
  }
  function drawActiveZoneAura(ctx, zone, bob, tick) {
    const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    const b = ZONE_BUILDINGS[zone] ?? PLAZA_HUB;
    const x = b.x;
    const y = b.y + bob;
    const pulse = tick % 10 < 5 ? 1 : 0;
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(x - 24 - pulse) + 0.5,
      Math.round(y - 6) + 0.5,
      48 + pulse * 2,
      13
    );
  }
  function drawAdventurer(ctx, adv, bob) {
    const x = Math.round(adv.x);
    const meta = ZONE_MAP[adv.zone] ?? ZONE_MAP.idle;
    const dir = adv.facing === "left" ? -1 : 1;
    let bodyBob = 0;
    let leftLegY = 0;
    let rightLegY = 0;
    let armSwing = 0;
    if (adv.moving) {
      const wf = adv.walkFrame % 4;
      bodyBob = wf % 2 === 1 ? -1 : 0;
      leftLegY = wf === 1 ? -1 : wf === 3 ? 1 : 0;
      rightLegY = wf === 3 ? -1 : wf === 1 ? 1 : 0;
      armSwing = wf === 1 ? 1 : wf === 3 ? -1 : 0;
    } else if (adv.zone === "idle") {
      bodyBob = adv.tick % 12 < 6 ? 0 : -1;
    } else {
      bodyBob = adv.tick % 6 < 3 ? -1 : 0;
      armSwing = adv.tick % 6 < 3 ? -2 : 1;
    }
    const y = Math.round(adv.y) + bob + bodyBob;
    px(ctx, x - 5, Math.round(adv.y) + bob + 1, 10, 3, "rgba(9, 11, 22, 0.55)");
    px(ctx, x - 3, y - 2 + leftLegY, 2, 3, "#1e2c59");
    px(ctx, x + 1, y - 2 + rightLegY, 2, 3, "#1e2c59");
    px(ctx, x - 4 * dir, y - 8, 3, 6, "#233261");
    px(ctx, x - 4, y - 9, 8, 7, "#111629");
    px(ctx, x - 3, y - 8, 6, 5, meta.accent);
    px(ctx, x - 3, y - 5, 6, 1, "#f5c96b");
    px(ctx, x - 3, y - 14, 6, 5, "#111629");
    px(ctx, x - 2, y - 13, 4, 4, "#ffe0bd");
    const eyeX = dir === 1 ? x : x - 1;
    px(ctx, eyeX, y - 12, 1, 1, "#1b1f33");
    px(ctx, x - 4, y - 15, 8, 2, "#2d458a");
    px(ctx, x - 2, y - 17, 4, 2, "#3d5db3");
    px(ctx, x - 1, y - 18, 2, 1, "#ffd166");
    if (!adv.moving) {
      drawActionToolAndEffect(ctx, x, y, dir, adv.zone, adv.tick, armSwing);
    } else {
      px(ctx, x + 3 * dir, y - 6 + armSwing, 2, 2, "#ffe0bd");
    }
  }
  function drawActionToolAndEffect(ctx, x, y, dir, zone, tick, armSwing) {
    const phase = tick % 6;
    switch (zone) {
      case "milking": {
        px(ctx, x + 3 * dir, y - 6 + (phase < 3 ? 0 : 1), 3, 2, "#ffe0bd");
        if (phase < 3) {
          px(ctx, x + 6 * dir, y - 5, 1, 2, "#ffffff");
          px(ctx, x + 7 * dir, y - 3, 1, 2, "#8ad4ff");
        }
        break;
      }
      case "woodcutting": {
        const swingUp = phase < 3;
        const ax = x + (swingUp ? 4 : 6) * dir;
        const ay = y - (swingUp ? 13 : 8);
        px(ctx, ax, ay, 2, 6, "#9c6b46");
        px(ctx, ax + dir, ay, 3, 3, "#9ee8ff");
        if (!swingUp) {
          px(ctx, x + 9 * dir, y - 7, 2, 2, "#d4a36a");
          px(ctx, x + 8 * dir, y - 11, 2, 2, "#7ee081");
        }
        break;
      }
      case "crafting": {
        const strike = phase >= 3;
        const hx = x + 4 * dir;
        const hy = y - (strike ? 8 : 14);
        px(ctx, hx, hy, 2, 5, "#9c6b46");
        px(ctx, hx - 1, hy - 1, 4, 2, "#b0bede");
        if (strike) {
          px(ctx, x + 6 * dir, y - 6, 2, 2, "#ffd166");
          px(ctx, x + 8 * dir, y - 9, 1, 1, "#ff8c42");
          px(ctx, x + 4 * dir, y - 10, 1, 1, "#ffffff");
        }
        break;
      }
      case "labyrinth": {
        const tx = x + 4 * dir;
        px(ctx, tx, y - 12, 2, 6, "#6b452f");
        px(ctx, tx, y - 14, 2, 2, phase < 3 ? "#ffd166" : "#ff8c42");
        px(ctx, x - 6 * dir, y - 12 - phase % 3, 2, 2, "#c792ff");
        break;
      }
      case "combat": {
        const slash = phase < 3;
        px(ctx, x + 4 * dir, y - 11 + armSwing, 2, 7, "#e2e8f0");
        px(ctx, x + 3 * dir, y - 6 + armSwing, 4, 1, "#ffd166");
        if (slash) {
          px(ctx, x + 7 * dir, y - 13, 3, 2, "#ffffff");
          px(ctx, x + 9 * dir, y - 10, 2, 4, "#ff6b9d");
          px(ctx, x + 7 * dir, y - 6, 3, 2, "#c792ff");
        }
        break;
      }
      case "market": {
        const coinY = y - 13 - (phase < 3 ? phase : 5 - phase);
        px(ctx, x + 4 * dir, coinY, 2, 2, "#ffd166");
        if (phase === 2) {
          px(ctx, x + 4 * dir, coinY - 2, 1, 1, "#ffffff");
        }
        break;
      }
      case "idle":
      default:
        break;
    }
  }
  function drawParticles(ctx, particles) {
    for (const p of particles) {
      px(ctx, p.x, p.y, p.size, p.size, p.color);
    }
  }
  function drawFloatingTexts(ctx, items) {
    if (items.length === 0) return;
    ctx.font = "bold 7px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (const item of items) {
      const alpha = item.age > item.maxAge - 5 ? Math.max(0.2, (item.maxAge - item.age) / 5) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawOutlinedText(ctx, item.text, item.x, item.y, item.color, "#080a12");
      ctx.restore();
    }
  }
  function drawZoneLabels(ctx, activeZone, hoveredZone, bob) {
    ctx.font = "bold 6px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (const z of ISLAND_ZONES) {
      const b = ZONE_BUILDINGS[z.id];
      const x = b.x;
      const y = b.y + bob + 15;
      const isActive = activeZone === z.id;
      const isHovered = hoveredZone === z.id;
      const text = z.labelEn.toUpperCase();
      const padW = Math.max(30, text.length * 4 + 8);
      const boxX = Math.round(x - padW / 2);
      const boxY = Math.round(y - 6);
      px(
        ctx,
        boxX,
        boxY,
        padW,
        8,
        isActive || isHovered ? "rgba(19, 23, 43, 0.96)" : "rgba(10, 12, 24, 0.78)"
      );
      if (isActive || isHovered) {
        ctx.strokeStyle = isHovered ? "#ffffff" : z.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX + 0.5, boxY + 0.5, padW - 1, 7);
      }
      ctx.fillStyle = isHovered ? "#ffffff" : isActive ? z.accent : "#a9b7de";
      ctx.fillText(text, x, y);
    }
  }
  function drawZoneTooltip(ctx, hoveredZone, state, bob) {
    const meta = ZONE_MAP[hoveredZone];
    const b = ZONE_BUILDINGS[hoveredZone];
    const isCurrent = state.zone === hoveredZone;
    const pct = Math.round(state.progress * 100);
    const line1 = `${meta.labelCn} \xB7 ${meta.labelEn}`;
    const line2 = isCurrent ? `ACTIVE \xB7 ${pct}%` : "CLICK TO PREVIEW ZONE";
    const boxW = Math.max(96, Math.max(line1.length * 6, line2.length * 4) + 14);
    const boxH = 22;
    const rawX = Math.round(b.x - boxW / 2);
    const rawY = Math.round(b.y + bob - 50);
    const bx = Math.max(6, Math.min(VIRTUAL_WIDTH - boxW - 6, rawX));
    const by = Math.max(6, Math.min(VIRTUAL_HEIGHT - boxH - 22, rawY));
    px(ctx, bx, by, boxW, boxH, "rgba(12, 14, 26, 0.95)");
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold 7px monospace";
    ctx.fillStyle = meta.accent;
    ctx.fillText(line1, bx + Math.floor(boxW / 2), by + 9);
    ctx.font = "bold 6px monospace";
    ctx.fillStyle = isCurrent ? "#ffffff" : "#b8c7eb";
    ctx.fillText(line2, bx + Math.floor(boxW / 2), by + 18);
  }
  function drawProgressRibbon(ctx, state) {
    const active = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
    const barW = 168;
    const barH = 7;
    const x = Math.floor((VIRTUAL_WIDTH - barW) / 2);
    const y = VIRTUAL_HEIGHT - 13;
    px(ctx, x - 2, y - 2, barW + 4, barH + 4, "#0c0e1a");
    ctx.strokeStyle = "#3d4b80";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1.5, y - 1.5, barW + 3, barH + 3);
    const fillW = Math.round(barW * Math.max(0, Math.min(1, state.progress)));
    if (fillW > 0) {
      px(ctx, x, y, fillW, barH, active.accent);
      px(ctx, x, y, fillW, 2, "rgba(255, 255, 255, 0.3)");
    }
  }

  // src/world/island-engine.ts
  var WALK_SPEED_PX_PER_TICK = 4.6;
  var COMBAT_DAMAGE_SAMPLES = ["-184", "-246", "-312", "CRIT 520!"];
  var IslandDioramaEngine = class {
    canvas = null;
    ctx = null;
    state = { ...INITIAL_MIRROR_STATE };
    fps;
    running = false;
    rafId = null;
    lastFrameTime = 0;
    tick = 0;
    stars = createStarfield(90);
    floatingText = new FloatingTextManager(16);
    particles = [];
    // Adventurer navigation & animation state
    currentZone = "idle";
    advPos = { x: PLAZA_HUB.x, y: PLAZA_HUB.y };
    advPath = [];
    advFacing = "right";
    advMoving = false;
    walkFrame = 0;
    lastProgress = 0;
    damageIdx = 0;
    // Interactive hover/click state
    hoveredZone = null;
    zoneClickHandler = null;
    handleVisibilityChange = () => {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.cancelRaf();
      } else {
        this.lastFrameTime = 0;
        this.scheduleRaf();
      }
    };
    handlePointerMove = (event) => {
      const pt = this.clientToVirtual(event.clientX, event.clientY);
      if (!pt) {
        this.setHoveredZone(null);
        return;
      }
      const bob = this.getBobOffset();
      const hit = hitTestZone(pt.x, pt.y, bob);
      this.setHoveredZone(hit);
    };
    handlePointerLeave = () => {
      this.setHoveredZone(null);
    };
    handleClick = (event) => {
      const pt = this.clientToVirtual(event.clientX, event.clientY);
      if (!pt) return;
      const bob = this.getBobOffset();
      const hit = hitTestZone(pt.x, pt.y, bob);
      if (hit) {
        this.setHoveredZone(hit);
        if (this.zoneClickHandler) {
          try {
            this.zoneClickHandler(hit);
          } catch {
          }
        }
      }
    };
    constructor(fps = 12) {
      this.fps = Math.max(4, Math.min(30, Math.round(fps)));
    }
    mount(canvas) {
      this.detachCanvasListeners();
      this.canvas = canvas;
      this.canvas.width = VIRTUAL_WIDTH;
      this.canvas.height = VIRTUAL_HEIGHT;
      this.ctx = canvas.getContext("2d");
      if (this.ctx) {
        this.ctx.imageSmoothingEnabled = false;
      }
      this.canvas.addEventListener("pointermove", this.handlePointerMove);
      this.canvas.addEventListener("pointerleave", this.handlePointerLeave);
      this.canvas.addEventListener("click", this.handleClick);
      this.renderFrame();
    }
    setZoneClickHandler(handler) {
      this.zoneClickHandler = handler;
    }
    setState(state) {
      const prevZone = this.currentZone;
      const prevProgress = this.lastProgress;
      this.state = state;
      this.lastProgress = state.progress;
      if (state.zone !== prevZone) {
        this.currentZone = state.zone;
        this.advPath = computePathFromPoint(this.advPos, prevZone, state.zone);
        this.advMoving = this.advPath.length > 0;
      } else if (state.zone !== "idle" && !this.advMoving && (prevProgress > 0.65 && state.progress < 0.35 || prevProgress < 0.99 && state.progress >= 0.99)) {
        this.emitActionCompletionBurst(state);
      }
      if (!this.running) {
        this.renderFrame();
      }
    }
    setFps(fps) {
      this.fps = Math.max(4, Math.min(30, Math.round(fps)));
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.lastFrameTime = 0;
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", this.handleVisibilityChange);
      }
      this.renderFrame();
      if (typeof document === "undefined" || !document.hidden) {
        this.scheduleRaf();
      }
    }
    stop() {
      this.running = false;
      this.cancelRaf();
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          this.handleVisibilityChange
        );
      }
    }
    destroy() {
      this.stop();
      this.detachCanvasListeners();
      this.canvas = null;
      this.ctx = null;
      this.particles = [];
      this.floatingText.clear();
    }
    detachCanvasListeners() {
      if (!this.canvas) return;
      this.canvas.removeEventListener("pointermove", this.handlePointerMove);
      this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
      this.canvas.removeEventListener("click", this.handleClick);
      this.canvas.style.cursor = "";
    }
    setHoveredZone(zone) {
      if (this.hoveredZone === zone) return;
      this.hoveredZone = zone;
      if (this.canvas) {
        this.canvas.style.cursor = zone ? "pointer" : "";
      }
      if (!this.running) {
        this.renderFrame();
      }
    }
    /**
     * Maps viewport client coordinates to virtual 384x216 coordinates,
     * accounting for CSS `object-fit: contain` letterboxing.
     */
    clientToVirtual(clientX, clientY) {
      if (!this.canvas) return null;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const targetAspect = VIRTUAL_WIDTH / VIRTUAL_HEIGHT;
      const rectAspect = rect.width / rect.height;
      let renderW = rect.width;
      let renderH = rect.height;
      let offsetX = 0;
      let offsetY = 0;
      if (rectAspect > targetAspect) {
        renderW = rect.height * targetAspect;
        offsetX = (rect.width - renderW) / 2;
      } else {
        renderH = rect.width / targetAspect;
        offsetY = (rect.height - renderH) / 2;
      }
      const localX = clientX - rect.left - offsetX;
      const localY = clientY - rect.top - offsetY;
      if (localX < 0 || localY < 0 || localX > renderW || localY > renderH) {
        return null;
      }
      return {
        x: localX / renderW * VIRTUAL_WIDTH,
        y: localY / renderH * VIRTUAL_HEIGHT
      };
    }
    scheduleRaf() {
      if (typeof requestAnimationFrame === "undefined") return;
      this.cancelRaf();
      this.rafId = requestAnimationFrame((now) => this.loop(now));
    }
    cancelRaf() {
      if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
    loop(now) {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.cancelRaf();
        return;
      }
      const frameInterval = 1e3 / this.fps;
      if (this.lastFrameTime === 0 || now - this.lastFrameTime >= frameInterval) {
        this.lastFrameTime = now;
        this.tick = (this.tick + 1) % 24e3;
        this.stepSimulation();
        this.renderFrame();
      }
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    getBobOffset() {
      return Math.round(Math.sin(this.tick * 0.12) * 1.2);
    }
    stepSimulation() {
      if (this.advPath.length > 0) {
        const stepped = stepAlongPath(
          this.advPos,
          this.advPath,
          WALK_SPEED_PX_PER_TICK,
          this.advFacing
        );
        this.advPos = stepped.pos;
        this.advPath = stepped.remaining;
        this.advFacing = stepped.facing;
        this.advMoving = !stepped.arrived;
        this.walkFrame = (this.walkFrame + 1) % 4;
        if (stepped.arrived) {
          this.faceBuilding(this.state.zone);
        }
      } else {
        this.advMoving = false;
        this.faceBuilding(this.state.zone);
      }
      if (!this.advMoving && this.state.zone !== "idle") {
        this.emitAmbientActionParticles(this.state.zone);
        if (this.state.zone === "combat" && this.tick % 16 === 6) {
          const dmg = COMBAT_DAMAGE_SAMPLES[this.damageIdx % COMBAT_DAMAGE_SAMPLES.length];
          this.damageIdx += 1;
          const b = ZONE_BUILDINGS.combat;
          this.floatingText.spawn(
            dmg,
            b.x + (this.damageIdx % 3 - 1) * 7,
            b.y - 24,
            dmg.startsWith("CRIT") ? "#ffd166" : "#ff6b9d",
            16,
            -0.8
          );
        }
      }
      this.stepParticles();
      this.floatingText.step();
    }
    faceBuilding(zone) {
      if (zone === "idle") return;
      const anchor = ZONE_ANCHORS[zone];
      const b = ZONE_BUILDINGS[zone];
      if (b.x < anchor.x) {
        this.advFacing = "left";
      } else if (b.x > anchor.x) {
        this.advFacing = "right";
      }
    }
    emitAmbientActionParticles(zone) {
      if (this.tick % 4 !== 0) return;
      const spec = getActionAnimation(zone);
      const dir = this.advFacing === "left" ? -1 : 1;
      const originX = this.advPos.x + dir * 7;
      const originY = this.advPos.y - 9;
      this.spawnParticle({
        x: originX,
        y: originY,
        vx: dir * (0.4 + this.tick % 3 * 0.25),
        vy: -0.9 - this.tick % 2 * 0.35,
        color: this.tick % 8 === 0 ? spec.primaryColor : spec.secondaryColor,
        size: 2,
        age: 0,
        maxAge: 10
      });
    }
    emitActionCompletionBurst(state) {
      const spec = getActionAnimation(state.zone);
      const bx = this.advPos.x;
      const by = this.advPos.y - 18;
      const xpEntry = state.recentXp[0];
      const xpText = xpEntry && xpEntry.amount > 0 ? `+${Math.round(xpEntry.amount)} XP` : spec.defaultXpLabel;
      const lootEntry = state.recentLoot[0];
      const lootText = lootEntry ? `+${lootEntry.amount} ${lootEntry.item}` : spec.defaultLootLabel;
      this.floatingText.spawn(xpText, bx, by, spec.primaryColor, 22, -0.65);
      if (lootText) {
        this.floatingText.spawn(lootText, bx, by - 9, "#ffd166", 24, -0.55);
      }
      const offsets = [
        [-1.1, -1.2],
        [1.1, -1.2],
        [-0.6, -1.6],
        [0.6, -1.6],
        [0, -1.8]
      ];
      for (const [vx, vy] of offsets) {
        this.spawnParticle({
          x: bx,
          y: by + 6,
          vx,
          vy,
          color: vx === 0 ? "#ffffff" : spec.primaryColor,
          size: 2,
          age: 0,
          maxAge: 12
        });
      }
    }
    spawnParticle(p) {
      this.particles.push(p);
      if (this.particles.length > 48) {
        this.particles.splice(0, this.particles.length - 48);
      }
    }
    stepParticles() {
      const next = [];
      for (const p of this.particles) {
        p.age += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        if (p.age < p.maxAge) {
          next.push(p);
        }
      }
      this.particles = next;
    }
    renderFrame() {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      const bob = this.getBobOffset();
      drawCosmosBackdrop(ctx, this.stars, this.tick);
      drawFloatingIslandTerrain(ctx, bob, this.tick);
      drawActiveZoneAura(ctx, this.state.zone, bob, this.tick);
      drawZoneBuilding(ctx, "crafting", bob, this.tick, this.state.zone === "crafting");
      drawZoneBuilding(ctx, "woodcutting", bob, this.tick, this.state.zone === "woodcutting");
      drawZoneBuilding(ctx, "labyrinth", bob, this.tick, this.state.zone === "labyrinth");
      drawZoneBuilding(ctx, "milking", bob, this.tick, this.state.zone === "milking");
      drawZoneBuilding(ctx, "combat", bob, this.tick, this.state.zone === "combat");
      const advRender = {
        x: this.advPos.x,
        y: this.advPos.y,
        zone: this.state.zone,
        moving: this.advMoving,
        facing: this.advFacing,
        walkFrame: this.walkFrame,
        tick: this.tick
      };
      if (this.advPos.y < ZONE_BUILDINGS.market.y - 4) {
        drawAdventurer(ctx, advRender, bob);
        drawZoneBuilding(ctx, "market", bob, this.tick, this.state.zone === "market");
      } else {
        drawZoneBuilding(ctx, "market", bob, this.tick, this.state.zone === "market");
        drawAdventurer(ctx, advRender, bob);
      }
      drawParticles(ctx, this.particles);
      drawFloatingTexts(ctx, this.floatingText.getActive());
      drawZoneLabels(ctx, this.state.zone, this.hoveredZone, bob);
      if (this.hoveredZone) {
        drawZoneTooltip(ctx, this.hoveredZone, this.state, bob);
      }
      drawProgressRibbon(ctx, this.state);
    }
  };

  // src/world/shell.ts
  var SHELL_STYLE_ID = "mwi-pw-shell-style";
  var TOGGLE_BTN_ID = "mwi-pw-toggle-btn";
  var OVERLAY_ID = "mwi-pw-overlay";
  var SHELL_CSS = (
    /* css */
    `
/* === MWI \xB7 Pixel World \u2014 Panoramic World Toggle Shell === */
#${TOGGLE_BTN_ID} {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  margin-left: auto;
  font-family: "Courier New", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: #e6ecff;
  background: linear-gradient(180deg, #212a52 0%, #13172b 100%);
  border: 2px solid #7ec8ff;
  border-radius: 0;
  box-shadow:
    inset 0 0 0 2px #232b4d,
    0 0 10px rgba(126, 200, 255, 0.42);
  cursor: pointer;
  user-select: none;
  z-index: 9998;
  transition: transform 100ms steps(2, end), box-shadow 120ms ease;
}

#${TOGGLE_BTN_ID}:hover {
  background: linear-gradient(180deg, #2d3a70 0%, #1a203c 100%);
  box-shadow:
    inset 0 0 0 2px #3d4b80,
    0 0 16px rgba(126, 200, 255, 0.72);
}

#${TOGGLE_BTN_ID}.mwi-pw-floating {
  position: fixed;
  top: 10px;
  right: 14px;
}

#${OVERLAY_ID} {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  background: #0c0e1a;
  border-bottom: 3px solid #3d4b80;
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.65);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-10px);
  transition: opacity 160ms ease, transform 160ms ease, height 180ms ease;
  font-family: "Courier New", ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #e6ecff;
}

#${OVERLAY_ID}.mwi-pw-open {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}

#${OVERLAY_ID}.mwi-pw-mode-fullscreen {
  height: 100vh;
}

#${OVERLAY_ID}.mwi-pw-mode-halfscreen {
  height: 50vh;
  bottom: auto;
}

.mwi-pw-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 12px;
  background: #13172b;
  border-bottom: 2px solid #3d4b80;
  box-shadow: inset 0 -2px 0 0 #232b4d;
  flex-shrink: 0;
  flex-wrap: wrap;
}

.mwi-pw-hud-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.mwi-pw-brand {
  font-size: 13px;
  font-weight: 700;
  color: #7ec8ff;
  text-shadow: 1px 1px 0 #080a12;
  white-space: nowrap;
}

.mwi-pw-status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  background: #0c0e1a;
  border: 2px solid #232b4d;
  font-size: 12px;
  color: #e6ecff;
  max-width: min(640px, 55vw);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mwi-pw-status-dot {
  width: 8px;
  height: 8px;
  background: #7ec8ff;
  flex-shrink: 0;
}

.mwi-pw-hud-btn {
  padding: 4px 9px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  color: #e6ecff;
  background: #1a203c;
  border: 2px solid #3d4b80;
  border-radius: 0;
  box-shadow: inset 0 -2px 0 0 #232b4d;
  cursor: pointer;
  white-space: nowrap;
}

.mwi-pw-hud-btn:hover {
  background: #253059;
  border-color: #7ec8ff;
}

.mwi-pw-hud-btn-close {
  border-color: #8f3d58;
  color: #ffd6e0;
}

.mwi-pw-hud-btn-close:hover {
  border-color: #ff6b8b;
  background: #471d2c;
}

.mwi-pw-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #090b16;
  overflow: hidden;
}

.mwi-pw-canvas {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: block;
}
`
  );
  function injectShellStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById(SHELL_STYLE_ID)) return;
    if (typeof GM_addStyle === "function") {
      try {
        GM_addStyle(SHELL_CSS);
        return;
      } catch {
      }
    }
    const style = document.createElement("style");
    style.id = SHELL_STYLE_ID;
    style.textContent = SHELL_CSS;
    (document.head ?? document.documentElement).appendChild(style);
  }
  var PanoramicWorldShell = class {
    engine;
    callbacks;
    mode;
    open = false;
    toggleBtn = null;
    overlayEl = null;
    statusDotEl = null;
    statusTextEl = null;
    modeBtnEl = null;
    skinBtnEl = null;
    mountObserver = null;
    handleKeyDown = (event) => {
      if (event.key === "Escape" && this.open) {
        this.close();
      }
    };
    constructor(engine, initialMode, callbacks) {
      this.engine = engine;
      this.mode = initialMode;
      this.callbacks = callbacks;
    }
    mount() {
      if (typeof document === "undefined") return;
      injectShellStyle();
      this.ensureToggleButton();
      this.ensureOverlay();
      this.syncHudControls();
      document.addEventListener("keydown", this.handleKeyDown);
      if (typeof MutationObserver !== "undefined" && !this.mountObserver) {
        this.mountObserver = new MutationObserver(() => {
          if (!document.getElementById(TOGGLE_BTN_ID)) {
            this.ensureToggleButton();
          }
        });
        if (document.body) {
          this.mountObserver.observe(document.body, {
            childList: true,
            subtree: true
          });
        }
      }
    }
    isOpen() {
      return this.open;
    }
    getMode() {
      return this.mode;
    }
    openWorld() {
      if (!this.overlayEl) this.ensureOverlay();
      this.open = true;
      this.overlayEl?.classList.add("mwi-pw-open");
      this.overlayEl?.setAttribute("aria-hidden", "false");
      this.engine.start();
    }
    close() {
      this.open = false;
      this.overlayEl?.classList.remove("mwi-pw-open");
      this.overlayEl?.setAttribute("aria-hidden", "true");
      this.engine.stop();
    }
    toggleWorld() {
      if (this.open) {
        this.close();
      } else {
        this.openWorld();
      }
      return this.open;
    }
    setMode(mode) {
      this.mode = mode;
      if (this.overlayEl) {
        this.overlayEl.classList.toggle(
          "mwi-pw-mode-fullscreen",
          mode === "fullscreen"
        );
        this.overlayEl.classList.toggle(
          "mwi-pw-mode-halfscreen",
          mode === "halfscreen"
        );
      }
      this.syncHudControls();
      this.callbacks.onModeChange(mode);
    }
    updateState(state) {
      this.engine.setState(state);
      if (!this.statusTextEl || !this.statusDotEl) return;
      const meta = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
      const pct = Math.round(state.progress * 100);
      this.statusDotEl.style.backgroundColor = meta.accent;
      this.statusTextEl.textContent = `${state.characterName} \xB7 ${getZoneLabel(state.zone)} \xB7 ${state.actionName} (${pct}%)`;
    }
    syncHudControls() {
      if (this.modeBtnEl) {
        this.modeBtnEl.textContent = this.mode === "fullscreen" ? "\u6A21\u5F0F: \u5168\u5C4F / Full" : "\u6A21\u5F0F: \u534A\u5C4F / Half";
      }
      if (this.skinBtnEl) {
        const enabled = this.callbacks.isSkinEnabled();
        this.skinBtnEl.textContent = enabled ? "\u50CF\u7D20\u76AE\u80A4: \u5F00" : "\u50CF\u7D20\u76AE\u80A4: \u5173";
      }
    }
    destroy() {
      this.close();
      this.engine.destroy();
      if (this.mountObserver) {
        this.mountObserver.disconnect();
        this.mountObserver = null;
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("keydown", this.handleKeyDown);
      }
      this.toggleBtn?.remove();
      this.overlayEl?.remove();
      this.toggleBtn = null;
      this.overlayEl = null;
    }
    ensureToggleButton() {
      let btn = document.getElementById(TOGGLE_BTN_ID);
      if (!btn) {
        btn = document.createElement("button");
        btn.id = TOGGLE_BTN_ID;
        btn.type = "button";
        btn.textContent = "\u2726 \u50CF\u7D20\u4E16\u754C";
        btn.title = "\u2726 \u8FDB\u5165\u50CF\u7D20\u4E16\u754C / Pixel World";
        btn.addEventListener("click", () => this.toggleWorld());
      }
      this.toggleBtn = btn;
      const header = queryFirst(MWI_SELECTORS.header);
      if (header) {
        btn.classList.remove("mwi-pw-floating");
        if (btn.parentElement !== header) {
          header.appendChild(btn);
        }
      } else if (document.body && btn.parentElement !== document.body) {
        btn.classList.add("mwi-pw-floating");
        document.body.appendChild(btn);
      }
    }
    ensureOverlay() {
      if (this.overlayEl && document.body?.contains(this.overlayEl)) return;
      const overlay = document.createElement("div");
      overlay.id = OVERLAY_ID;
      overlay.className = `mwi-pw-mode-${this.mode}`;
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-label", "MWI Pixel World");
      overlay.setAttribute("aria-hidden", "true");
      const hud = document.createElement("div");
      hud.className = "mwi-pw-hud";
      const leftGroup = document.createElement("div");
      leftGroup.className = "mwi-pw-hud-group";
      const brand = document.createElement("span");
      brand.className = "mwi-pw-brand";
      brand.textContent = "\u2726 MWI \xB7 PIXEL WORLD";
      const statusChip = document.createElement("div");
      statusChip.className = "mwi-pw-status-chip";
      const statusDot = document.createElement("span");
      statusDot.className = "mwi-pw-status-dot";
      const statusText = document.createElement("span");
      statusText.textContent = "Adventurer \xB7 \u8425\u5730 \xB7 Idle (0%)";
      statusChip.append(statusDot, statusText);
      leftGroup.append(brand, statusChip);
      const rightGroup = document.createElement("div");
      rightGroup.className = "mwi-pw-hud-group";
      const modeBtn = document.createElement("button");
      modeBtn.type = "button";
      modeBtn.className = "mwi-pw-hud-btn";
      modeBtn.addEventListener("click", () => {
        this.setMode(this.mode === "fullscreen" ? "halfscreen" : "fullscreen");
      });
      const skinBtn = document.createElement("button");
      skinBtn.type = "button";
      skinBtn.className = "mwi-pw-hud-btn";
      skinBtn.addEventListener("click", () => {
        this.callbacks.onSkinToggle();
        this.syncHudControls();
      });
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close";
      closeBtn.textContent = "\u2715 \u5173\u95ED";
      closeBtn.title = "Close Pixel World (ESC)";
      closeBtn.addEventListener("click", () => this.close());
      rightGroup.append(modeBtn, skinBtn, closeBtn);
      hud.append(leftGroup, rightGroup);
      const stage = document.createElement("div");
      stage.className = "mwi-pw-stage";
      const canvas = document.createElement("canvas");
      canvas.className = "mwi-pw-canvas";
      stage.appendChild(canvas);
      overlay.append(hud, stage);
      document.body?.appendChild(overlay);
      this.overlayEl = overlay;
      this.statusDotEl = statusDot;
      this.statusTextEl = statusText;
      this.modeBtnEl = modeBtn;
      this.skinBtnEl = skinBtn;
      this.engine.mount(canvas);
    }
  };

  // src/index.ts
  function bootstrap() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (window.__MWI_PIXEL_WORLD__) return;
    const storage = createStorageAdapter();
    const prefs = loadPreferences(storage);
    const skin = new HugunnSkin();
    skin.setEnabled(prefs.skinEnabled);
    const mirror = new MwiStateMirror({ pollIntervalMs: 1e3 });
    const engine = new IslandDioramaEngine(prefs.fps);
    let customZoneClickHandler = null;
    engine.setZoneClickHandler((zone) => {
      if (customZoneClickHandler) {
        customZoneClickHandler(zone);
      }
      if (typeof window !== "undefined" && typeof CustomEvent !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("mwi-pw:zone-click", { detail: { zone } })
        );
      }
    });
    const shell = new PanoramicWorldShell(engine, prefs.worldMode, {
      onModeChange(mode) {
        savePreferences({ worldMode: mode }, storage);
      },
      onSkinToggle() {
        const next = skin.toggle();
        savePreferences({ skinEnabled: next }, storage);
        return next;
      },
      isSkinEnabled() {
        return skin.isEnabled();
      }
    });
    shell.mount();
    mirror.subscribe((state) => {
      shell.updateState(state);
    });
    mirror.start();
    window.__MWI_PIXEL_WORLD__ = {
      version: true ? "0.2.0" : "0.2.0",
      openWorld: () => shell.openWorld(),
      closeWorld: () => shell.close(),
      toggleWorld: () => shell.toggleWorld(),
      setMode: (mode) => shell.setMode(mode),
      toggleSkin: () => {
        const next = skin.toggle();
        savePreferences({ skinEnabled: next }, storage);
        shell.syncHudControls();
        return next;
      },
      setSkinEnabled: (enabled) => {
        skin.setEnabled(enabled);
        savePreferences({ skinEnabled: enabled }, storage);
        shell.syncHudControls();
      },
      getState: () => mirror.getState(),
      setMockState: (override) => mirror.setOverrideState(override),
      setZoneClickHandler: (handler) => {
        customZoneClickHandler = handler;
      }
    };
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
    } else {
      bootstrap();
    }
  }
})();
