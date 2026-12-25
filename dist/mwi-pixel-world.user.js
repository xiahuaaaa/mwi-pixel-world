// ==UserScript==
// @name         MWI · Pixel World
// @namespace    mwi-pixel-world
// @version      0.1.0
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

  // src/world/types.ts
  var ISLAND_ZONES = [
    {
      id: "milking",
      labelEn: "Milking",
      labelCn: "\u7267\u573A",
      accent: "#9ee8ff",
      nx: 0.21,
      ny: 0.56
    },
    {
      id: "woodcutting",
      labelEn: "Grove",
      labelCn: "\u6797\u5730",
      accent: "#7ee081",
      nx: 0.34,
      ny: 0.48
    },
    {
      id: "crafting",
      labelEn: "Forge",
      labelCn: "\u5DE5\u574A",
      accent: "#ffb36b",
      nx: 0.49,
      ny: 0.45
    },
    {
      id: "labyrinth",
      labelEn: "Labyrinth",
      labelCn: "\u8FF7\u5BAB",
      accent: "#c792ff",
      nx: 0.64,
      ny: 0.48
    },
    {
      id: "combat",
      labelEn: "Arena",
      labelCn: "\u661F\u57DF",
      accent: "#ff6b8b",
      nx: 0.78,
      ny: 0.55
    },
    {
      id: "market",
      labelEn: "Market",
      labelCn: "\u96C6\u5E02",
      accent: "#f5c96b",
      nx: 0.5,
      ny: 0.63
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
      labelEn: "Campfire",
      labelCn: "\u8425\u5730",
      accent: "#7ec8ff",
      nx: 0.5,
      ny: 0.55
    }
  };

  // src/world/starter-canvas.ts
  var LOGICAL_W = 320;
  var LOGICAL_H = 180;
  function createStarfield(count) {
    const stars = [];
    let seed = 1337;
    const nextRand = () => {
      seed = seed * 16807 % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.floor(nextRand() * LOGICAL_W),
        y: Math.floor(nextRand() * (LOGICAL_H * 0.62)),
        phase: Math.floor(nextRand() * 24),
        bright: nextRand() > 0.72
      });
    }
    return stars;
  }
  var StarterPixelWorldEngine = class {
    canvas = null;
    ctx = null;
    state = { ...INITIAL_MIRROR_STATE };
    fps;
    running = false;
    rafId = null;
    lastFrameTime = 0;
    tick = 0;
    stars = createStarfield(56);
    handleVisibilityChange = () => {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.cancelRaf();
      } else {
        this.lastFrameTime = 0;
        this.scheduleRaf();
      }
    };
    constructor(fps = 12) {
      this.fps = Math.max(4, Math.min(30, Math.round(fps)));
    }
    mount(canvas) {
      this.canvas = canvas;
      this.canvas.width = LOGICAL_W;
      this.canvas.height = LOGICAL_H;
      this.ctx = canvas.getContext("2d");
      if (this.ctx) {
        this.ctx.imageSmoothingEnabled = false;
      }
      this.renderFrame();
    }
    setState(state) {
      this.state = state;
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
      this.canvas = null;
      this.ctx = null;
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
        this.tick = (this.tick + 1) % 12e3;
        this.renderFrame();
      }
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    renderFrame() {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      const bob = Math.round(Math.sin(this.tick * 0.14) * 1.5);
      this.drawSkyAndNebula(ctx);
      this.drawClouds(ctx);
      this.drawFloatingIsland(ctx, bob);
      this.drawZoneLandmarks(ctx, bob);
      this.drawActiveZoneBeacon(ctx, bob);
      this.drawCharacter(ctx, bob);
      this.drawZoneLabels(ctx, bob);
      this.drawProgressRibbon(ctx);
    }
    drawSkyAndNebula(ctx) {
      const bands = [
        { y: 0, h: 36, color: "#090b16" },
        { y: 36, h: 36, color: "#0c0e1a" },
        { y: 72, h: 42, color: "#11162b" },
        { y: 114, h: 36, color: "#171e3a" },
        { y: 150, h: 30, color: "#13172b" }
      ];
      for (const b of bands) {
        ctx.fillStyle = b.color;
        ctx.fillRect(0, b.y, LOGICAL_W, b.h);
      }
      ctx.fillStyle = "rgba(126, 200, 255, 0.06)";
      for (let i = 0; i < 18; i++) {
        const x = 18 + i * 16;
        const y = 42 - Math.floor(i * 1.5) + i % 2 * 3;
        ctx.fillRect(x, y, 22, 10);
      }
      for (const s of this.stars) {
        const twinkle = (this.tick + s.phase) % 18;
        if (twinkle < 3) {
          ctx.fillStyle = "#47568f";
        } else if (s.bright && twinkle > 13) {
          ctx.fillStyle = "#ffffff";
        } else {
          ctx.fillStyle = s.bright ? "#b8d7ff" : "#7486c4";
        }
        ctx.fillRect(s.x, s.y, 1, 1);
        if (s.bright && twinkle > 14) {
          ctx.fillStyle = "rgba(184, 215, 255, 0.45)";
          ctx.fillRect(s.x - 1, s.y, 3, 1);
          ctx.fillRect(s.x, s.y - 1, 1, 3);
        }
      }
      ctx.fillStyle = "#f5e2a8";
      ctx.fillRect(274, 18, 10, 10);
      ctx.fillRect(272, 20, 14, 6);
      ctx.fillStyle = "#090b16";
      ctx.fillRect(277, 18, 8, 8);
    }
    drawClouds(ctx) {
      const offset1 = Math.floor(this.tick * 0.25 % (LOGICAL_W + 60)) - 30;
      const offset2 = Math.floor((this.tick * 0.15 + 160) % (LOGICAL_W + 60)) - 30;
      this.drawCloud(ctx, offset1, 44, "#1d2547", "#293460");
      this.drawCloud(ctx, offset2, 30, "#18203f", "#243059");
    }
    drawCloud(ctx, x, y, shadow, light) {
      ctx.fillStyle = shadow;
      ctx.fillRect(x, y + 3, 30, 5);
      ctx.fillStyle = light;
      ctx.fillRect(x + 4, y, 18, 5);
      ctx.fillRect(x + 9, y - 2, 10, 3);
    }
    drawFloatingIsland(ctx, bob) {
      const baseY = 92 + bob;
      const rockLayers = [
        { x: 46, y: baseY + 14, w: 228, h: 10, c: "#3a3554" },
        { x: 58, y: baseY + 24, w: 204, h: 9, c: "#2f2b47" },
        { x: 76, y: baseY + 33, w: 168, h: 8, c: "#26233b" },
        { x: 102, y: baseY + 41, w: 116, h: 7, c: "#1e1b30" },
        { x: 132, y: baseY + 48, w: 56, h: 6, c: "#171526" },
        { x: 148, y: baseY + 54, w: 24, h: 5, c: "#121020" }
      ];
      for (const layer of rockLayers) {
        ctx.fillStyle = layer.c;
        ctx.fillRect(layer.x, layer.y, layer.w, layer.h);
      }
      ctx.fillStyle = "#4e4870";
      ctx.fillRect(54, baseY + 16, 40, 4);
      ctx.fillRect(128, baseY + 18, 60, 4);
      ctx.fillRect(216, baseY + 16, 42, 4);
      ctx.fillStyle = "#4b6852";
      ctx.fillRect(92, baseY + 38, 2, 12);
      ctx.fillRect(224, baseY + 34, 2, 10);
      ctx.fillStyle = "#7ec8ff";
      ctx.fillRect(158, baseY + 58, 4, 6);
      ctx.fillStyle = "#5c4638";
      ctx.fillRect(42, baseY + 8, 236, 8);
      ctx.fillStyle = "#47342a";
      ctx.fillRect(46, baseY + 13, 228, 3);
      ctx.fillStyle = "#326e53";
      ctx.fillRect(40, baseY - 12, 240, 22);
      ctx.fillStyle = "#3f8a64";
      ctx.fillRect(48, baseY - 18, 224, 18);
      ctx.fillStyle = "#53ab76";
      ctx.fillRect(64, baseY - 22, 192, 10);
      ctx.fillStyle = "#596385";
      ctx.fillRect(142, baseY - 6, 36, 14);
      ctx.fillStyle = "#7582ad";
      ctx.fillRect(146, baseY - 4, 28, 10);
      ctx.fillStyle = "#6c5a49";
      ctx.fillRect(72, baseY + 2, 176, 3);
      ctx.fillRect(158, baseY - 12, 4, 24);
      const wfFrame = this.tick % 6;
      ctx.fillStyle = "#4c9be8";
      ctx.fillRect(246, baseY + 4, 8, 44);
      ctx.fillStyle = "#9ee8ff";
      for (let y = 0; y < 40; y += 8) {
        ctx.fillRect(248, baseY + 6 + (y + wfFrame * 2) % 40, 3, 4);
      }
    }
    drawZoneLandmarks(ctx, bob) {
      const milk = ZONE_MAP.milking;
      const mx = Math.round(milk.nx * LOGICAL_W);
      const my = Math.round(milk.ny * LOGICAL_H) + bob;
      ctx.fillStyle = "#8c6244";
      ctx.fillRect(mx - 14, my - 2, 28, 2);
      ctx.fillRect(mx - 12, my - 5, 2, 7);
      ctx.fillRect(mx + 10, my - 5, 2, 7);
      ctx.fillStyle = "#f2f5ff";
      ctx.fillRect(mx - 6, my - 9, 10, 6);
      ctx.fillStyle = "#252a40";
      ctx.fillRect(mx - 4, my - 8, 3, 3);
      ctx.fillRect(mx + 1, my - 7, 2, 2);
      ctx.fillStyle = "#f2f5ff";
      ctx.fillRect(mx + 4, my - 10, 4, 4);
      const wood = ZONE_MAP.woodcutting;
      const wx = Math.round(wood.nx * LOGICAL_W);
      const wy = Math.round(wood.ny * LOGICAL_H) + bob;
      this.drawPixelTree(ctx, wx - 8, wy - 2, "#245943", "#3fa36d");
      this.drawPixelTree(ctx, wx + 4, wy + 1, "#1d4a38", "#338c5c");
      const craft = ZONE_MAP.crafting;
      const cx = Math.round(craft.nx * LOGICAL_W);
      const cy = Math.round(craft.ny * LOGICAL_H) + bob;
      ctx.fillStyle = "#4e5673";
      ctx.fillRect(cx - 10, cy - 12, 20, 12);
      ctx.fillStyle = "#733c48";
      ctx.fillRect(cx - 12, cy - 16, 24, 5);
      ctx.fillStyle = "#3d4561";
      ctx.fillRect(cx + 4, cy - 22, 5, 7);
      ctx.fillStyle = this.tick % 4 < 2 ? "#ff9d42" : "#ffd166";
      ctx.fillRect(cx - 4, cy - 5, 8, 5);
      const smokeY = cy - 25 - this.tick % 8;
      ctx.fillStyle = "rgba(200, 214, 255, 0.55)";
      ctx.fillRect(cx + 5, smokeY, 3, 3);
      ctx.fillRect(cx + 7, smokeY - 3, 2, 2);
      const lab = ZONE_MAP.labyrinth;
      const lx = Math.round(lab.nx * LOGICAL_W);
      const ly = Math.round(lab.ny * LOGICAL_H) + bob;
      ctx.fillStyle = "#534978";
      ctx.fillRect(lx - 9, ly - 14, 4, 14);
      ctx.fillRect(lx + 5, ly - 14, 4, 14);
      ctx.fillRect(lx - 10, ly - 17, 20, 4);
      ctx.fillStyle = "#1c1533";
      ctx.fillRect(lx - 5, ly - 13, 10, 13);
      ctx.fillStyle = this.tick % 6 < 3 ? "#c792ff" : "#8f5fe8";
      ctx.fillRect(lx - 2, ly - 10, 4, 6);
      const combat = ZONE_MAP.combat;
      const bx = Math.round(combat.nx * LOGICAL_W);
      const by = Math.round(combat.ny * LOGICAL_H) + bob;
      ctx.fillStyle = "#47304d";
      ctx.fillRect(bx - 12, by - 2, 24, 4);
      ctx.fillStyle = this.tick % 8 < 4 ? "#ff5c8a" : "#ff8fab";
      ctx.fillRect(bx - 3, by - 16, 6, 12);
      ctx.fillRect(bx - 1, by - 19, 2, 3);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(bx + 8, by - 13, 2, 11);
      ctx.fillStyle = "#e63956";
      ctx.fillRect(bx + 10, by - 13, 5, 4);
      const market = ZONE_MAP.market;
      const kx = Math.round(market.nx * LOGICAL_W);
      const ky = Math.round(market.ny * LOGICAL_H) + bob;
      ctx.fillStyle = "#7a5438";
      ctx.fillRect(kx - 10, ky - 4, 20, 5);
      ctx.fillRect(kx - 9, ky - 11, 2, 7);
      ctx.fillRect(kx + 7, ky - 11, 2, 7);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#e85d75" : "#f5e2a8";
        ctx.fillRect(kx - 11 + i * 4, ky - 14, 4, 4);
      }
    }
    drawPixelTree(ctx, x, y, dark, light) {
      ctx.fillStyle = "#6b4730";
      ctx.fillRect(x - 1, y - 5, 3, 6);
      ctx.fillStyle = dark;
      ctx.fillRect(x - 6, y - 10, 13, 6);
      ctx.fillRect(x - 4, y - 15, 9, 5);
      ctx.fillStyle = light;
      ctx.fillRect(x - 4, y - 11, 9, 4);
      ctx.fillRect(x - 2, y - 16, 5, 4);
    }
    drawActiveZoneBeacon(ctx, bob) {
      const active = ZONE_MAP[this.state.zone] ?? ZONE_MAP.idle;
      const x = Math.round(active.nx * LOGICAL_W);
      const y = Math.round(active.ny * LOGICAL_H) + bob;
      const pulse = this.tick % 8 < 4 ? 1 : 0;
      ctx.strokeStyle = active.accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 14 - pulse, y - 4, 28 + pulse * 2, 9);
      ctx.fillStyle = "rgba(126, 200, 255, 0.14)";
      ctx.fillRect(x - 4, y - 34, 8, 30);
    }
    drawCharacter(ctx, bob) {
      const target = ZONE_MAP[this.state.zone] ?? ZONE_MAP.idle;
      const x = Math.round(target.nx * LOGICAL_W);
      const step = this.state.zone === "idle" ? 0 : this.tick % 6 < 3 ? -1 : 0;
      const y = Math.round(target.ny * LOGICAL_H) + bob + step;
      ctx.fillStyle = "rgba(9, 11, 22, 0.55)";
      ctx.fillRect(x - 4, y + 1, 8, 2);
      ctx.fillStyle = "#2d4785";
      ctx.fillRect(x - 3, y - 2, 2, 3);
      ctx.fillRect(x + 1, y - 2, 2, 3);
      ctx.fillStyle = target.accent;
      ctx.fillRect(x - 3, y - 7, 6, 5);
      ctx.fillStyle = "#ffe0bd";
      ctx.fillRect(x - 2, y - 11, 4, 4);
      ctx.fillStyle = "#f5c96b";
      ctx.fillRect(x - 3, y - 13, 6, 2);
      ctx.fillRect(x - 1, y - 15, 2, 2);
      if (this.state.zone !== "idle" && this.tick % 4 < 2) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 6, y - 14, 2, 2);
        ctx.fillStyle = target.accent;
        ctx.fillRect(x - 8, y - 12, 2, 2);
      }
    }
    drawZoneLabels(ctx, bob) {
      ctx.font = "bold 6px monospace";
      ctx.textAlign = "center";
      for (const z of ISLAND_ZONES) {
        const x = Math.round(z.nx * LOGICAL_W);
        const y = Math.round(z.ny * LOGICAL_H) + bob + 13;
        const isActive = this.state.zone === z.id;
        const text = z.labelEn.toUpperCase();
        const padW = text.length * 4 + 6;
        ctx.fillStyle = isActive ? "rgba(19, 23, 43, 0.94)" : "rgba(12, 14, 26, 0.72)";
        ctx.fillRect(x - Math.floor(padW / 2), y - 6, padW, 8);
        if (isActive) {
          ctx.strokeStyle = z.accent;
          ctx.lineWidth = 1;
          ctx.strokeRect(x - Math.floor(padW / 2), y - 6, padW, 8);
        }
        ctx.fillStyle = isActive ? z.accent : "#9aa7d1";
        ctx.fillText(text, x, y);
      }
    }
    drawProgressRibbon(ctx) {
      const active = ZONE_MAP[this.state.zone] ?? ZONE_MAP.idle;
      const barW = 144;
      const barH = 7;
      const x = Math.floor((LOGICAL_W - barW) / 2);
      const y = LOGICAL_H - 14;
      ctx.fillStyle = "#0c0e1a";
      ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
      ctx.strokeStyle = "#3d4b80";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 1.5, y - 1.5, barW + 3, barH + 3);
      const fillW = Math.round(barW * Math.max(0, Math.min(1, this.state.progress)));
      if (fillW > 0) {
        ctx.fillStyle = active.accent;
        ctx.fillRect(x, y, fillW, barH);
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.fillRect(x, y, fillW, 2);
      }
    }
  };
  function getZoneLabel(zone) {
    const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    return `${meta.labelCn} \xB7 ${meta.labelEn}`;
  }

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
    const engine = new StarterPixelWorldEngine(prefs.fps);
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
      version: true ? "0.1.0" : "0.1.0",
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
      setMockState: (override) => mirror.setOverrideState(override)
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
