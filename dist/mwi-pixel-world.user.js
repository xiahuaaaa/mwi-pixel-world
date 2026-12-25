// ==UserScript==
// @name         MWI · Pixel World
// @namespace    mwi-pixel-world
// @version      0.3.0
// @description  Milky Way Idle — Read-only crisp 640x360 16-bit panoramic floating island world overlay with 1:1 live action sync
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
    reactRoot: ["#root", '[class*="GamePage_gamePage"]', '[class*="GamePage_"]'],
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
    combatMonsterName: [
      '[class*="CombatUnit_name"]',
      '[class*="CombatPanel_monsterName"]',
      '[class*="Monster_name"]',
      "[data-mwi-monster]"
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
    currentCount: null,
    maxCount: null,
    primaryItemHash: null,
    monsterName: null,
    characterName: "Adventurer",
    recentLoot: [],
    recentXp: [],
    completionCount: 0,
    updatedAt: 0,
    source: "idle"
  });
  var HRID_RULES = [
    { zone: "milking", patterns: [/\/actions\/milking\b/i] },
    { zone: "foraging", patterns: [/\/actions\/foraging\b/i] },
    { zone: "woodcutting", patterns: [/\/actions\/woodcutting\b/i] },
    { zone: "cheesesmithing", patterns: [/\/actions\/cheesesmithing\b/i] },
    { zone: "crafting", patterns: [/\/actions\/crafting\b/i] },
    { zone: "tailoring", patterns: [/\/actions\/tailoring\b/i] },
    { zone: "cooking", patterns: [/\/actions\/cooking\b/i] },
    { zone: "brewing", patterns: [/\/actions\/brewing\b/i] },
    { zone: "alchemy", patterns: [/\/actions\/alchemy\b/i] },
    { zone: "enhancing", patterns: [/\/actions\/enhancing\b/i] },
    { zone: "labyrinth", patterns: [/\/actions\/labyrinth\b/i] },
    { zone: "market", patterns: [/\/actions\/market/i] },
    { zone: "combat", patterns: [/\/actions\/combat\b/i] }
  ];
  var SKILL_VERB_RULES = [
    {
      zone: "enhancing",
      patterns: [/\benhanc(?:ing|e)\b/i, /强化/, /增幅/]
    },
    {
      zone: "alchemy",
      patterns: [
        /\balchemy\b/i,
        /\b(?:coinify|decompose|transmute)\b/i,
        /炼金/,
        /点金/,
        /分解/,
        /转化/
      ]
    },
    {
      zone: "labyrinth",
      patterns: [/\blabyrinth\b/i, /\bshroud\b/i, /\bmaze\b/i, /迷宫/]
    },
    {
      zone: "market",
      patterns: [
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
      zone: "cheesesmithing",
      patterns: [
        /\bcheesesmithing\b/i,
        /\bsmelt(?:ing)?\b/i,
        /\bsmith(?:ing)?\b/i,
        /奶酪锻造/,
        /锻造/
      ]
    },
    {
      zone: "tailoring",
      patterns: [/\btailoring\b/i, /\bsew(?:ing)?\b/i, /裁缝/, /缝纫/]
    },
    {
      zone: "cooking",
      patterns: [/\bcooking\b/i, /\bcook\b/i, /烹饪/, /料理/]
    },
    {
      zone: "brewing",
      patterns: [/\bbrewing\b/i, /\bbrew\b/i, /冲泡/, /泡茶/, /酿造/]
    },
    {
      zone: "crafting",
      patterns: [/\bcrafting\b/i, /\bcraft\b/i, /制作/, /手工/]
    },
    {
      zone: "combat",
      patterns: [/\bcombat\b/i, /\bfighting\b/i, /\bbattle\b/i, /\bdungeon\b/i, /战斗/, /副本/, /狩猎/]
    },
    {
      zone: "milking",
      patterns: [/\bmilking\b/i, /\bmilk\b/i, /挤奶/, /牧场/]
    },
    {
      zone: "foraging",
      patterns: [/\bforaging\b/i, /\bforage\b/i, /采摘/, /采集/]
    },
    {
      zone: "woodcutting",
      patterns: [/\bwoodcutting\b/i, /\bwoodcut\b/i, /伐木/, /砍树/]
    }
  ];
  var NOUN_FALLBACK_RULES = [
    {
      zone: "milking",
      patterns: [
        /\b(?:verdant|azure|burble|crimson|rainbow|holy|radiant|starlight|cosmic)?[_ ]?cow\b/i,
        /奶牛/
      ]
    },
    {
      zone: "foraging",
      patterns: [
        /\b(?:asteroid|meteorite|star_fruit|olympus|mooberry|marshmallows|gummy_bear|arabica|cotton|flax|bamboo|cocoon|radiant_fiber|burble_tea)\b/i,
        /光辉纤维/,
        /星果/,
        /陨石/,
        /星光花圃/
      ]
    },
    {
      zone: "woodcutting",
      patterns: [
        /\b(?:tree|log|lumber|birch|cedar|purpleheart|ginkgo|redwood|arcane_tree|arcane_log|starlight_tree|radiant_tree|celestial_tree)\b/i,
        /星辰树/,
        /光辉树/,
        /星光树/,
        /奥术树/,
        /远古林地/
      ]
    },
    {
      zone: "combat",
      patterns: [
        /\bboss\b/i,
        /\bdragon[_ ]?planet\b/i,
        /\bconstellation[_ ]?temple\b/i,
        /\b(?:chimerical_den|sinister_circus|enchanted_fortress|pirate_cove)\b/i,
        /\b(?:smelly_planet|swamp_planet|aqua_planet|jungle_planet|gobo_planet|planet_of_the_eyes|sorcerers_tower|bear_with_it|golem_cave|twilight_zone|infernal_abyss)\b/i,
        /\b(?:slime|monster|arena|hunting)\b/i,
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
    for (const pass of [HRID_RULES, SKILL_VERB_RULES, NOUN_FALLBACK_RULES]) {
      for (const rule of pass) {
        for (const pattern of rule.patterns) {
          if (pattern.test(normalized)) {
            return rule.zone;
          }
        }
      }
    }
    return "idle";
  }
  function humanizeHridSegment(hrid) {
    if (!hrid) return "";
    const cleaned = hrid.split("::")[0] ?? hrid;
    const parts = cleaned.split("/").filter(Boolean);
    const tail = parts[parts.length - 1] ?? cleaned;
    return tail.split("_").filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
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
    if (fill !== el && typeof el.getBoundingClientRect === "function" && typeof fill.getBoundingClientRect === "function") {
      const outerRect = el.getBoundingClientRect();
      const innerRect = fill.getBoundingClientRect();
      if (outerRect.width > 0 && innerRect.width >= 0) {
        return clampProgress(innerRect.width / outerRect.width);
      }
    }
    const textMatch = (el.textContent ?? "").match(/(\d+(?:\.\d+)?)\s*%/);
    if (textMatch) {
      return clampProgress(Number.parseFloat(textMatch[1]) / 100);
    }
    return 0;
  }
  function extractGameCoreState(candidate) {
    if (!candidate || typeof candidate !== "object") return null;
    const root = candidate;
    const stateObj = root.state && typeof root.state === "object" ? root.state : root;
    const snapshot = {};
    const actions = stateObj.characterActions;
    if (Array.isArray(actions) && actions.length > 0) {
      const first = actions[0];
      if (first && typeof first === "object") {
        if (typeof first.actionHrid === "string" && first.actionHrid.trim()) {
          snapshot.actionHrid = first.actionHrid.trim();
        }
        if (typeof first.currentCount === "number" && Number.isFinite(first.currentCount)) {
          snapshot.currentCount = first.currentCount;
        }
        if (typeof first.maxCount === "number" && Number.isFinite(first.maxCount)) {
          snapshot.maxCount = first.maxCount;
        }
        if (typeof first.primaryItemHash === "string" && first.primaryItemHash.trim()) {
          snapshot.primaryItemHash = first.primaryItemHash.trim();
        }
        if (typeof first.progress === "number" && Number.isFinite(first.progress)) {
          snapshot.progress = clampProgress(first.progress);
        }
      }
    }
    const monsters = (Array.isArray(stateObj.monsters) ? stateObj.monsters : null) ?? (Array.isArray(stateObj.combatMonsters) ? stateObj.combatMonsters : null);
    if (monsters && monsters.length > 0) {
      const alive = monsters.find((m) => {
        if (!m || typeof m !== "object") return false;
        const rec = m;
        const details = rec.combatDetails;
        const hp = details?.currentHitpoints ?? rec.currentHitpoints;
        return typeof hp !== "number" || hp > 0;
      }) ?? monsters[0];
      if (alive && typeof alive === "object") {
        const mRec = alive;
        const details = mRec.combatDetails;
        const rawName = typeof details?.name === "string" && details.name.trim() || typeof mRec.name === "string" && mRec.name.trim() || (typeof mRec.hrid === "string" ? humanizeHridSegment(mRec.hrid) : "");
        if (rawName) {
          snapshot.monsterName = rawName;
        }
      }
    } else if (stateObj.combatUnit && typeof stateObj.combatUnit === "object") {
      const unit = stateObj.combatUnit;
      const target = unit.target ?? unit.monster ?? unit;
      const details = target.combatDetails;
      const rawName = typeof target.monsterName === "string" && target.monsterName.trim() || typeof details?.name === "string" && details.name.trim() || (typeof target.hrid === "string" ? humanizeHridSegment(target.hrid) : "");
      if (rawName && target.isPlayer !== true) {
        snapshot.monsterName = rawName;
      }
    }
    if (stateObj.character && typeof stateObj.character === "object") {
      const charRec = stateObj.character;
      if (typeof charRec.name === "string" && charRec.name.trim()) {
        snapshot.characterName = charRec.name.trim();
      }
    }
    return Object.keys(snapshot).length > 0 ? snapshot : null;
  }
  function readFiberSnapshot(el, maxSteps = 45) {
    if (!el) return null;
    try {
      const record = el;
      const fiberKey = Object.keys(record).find(
        (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactContainer$") || k.startsWith("__reactProps$")
      );
      if (!fiberKey) return null;
      const startNode = record[fiberKey];
      if (!startNode || typeof startNode !== "object") return null;
      const directProps = startNode.memoizedProps ?? startNode;
      const merged = {};
      if (typeof directProps.actionHrid === "string") {
        merged.actionHrid = directProps.actionHrid;
      }
      if (typeof directProps.actionName === "string") {
        merged.actionName = directProps.actionName;
      }
      if (typeof directProps.progress === "number") {
        merged.progress = clampProgress(directProps.progress);
      }
      if (typeof directProps.currentCount === "number") {
        merged.currentCount = directProps.currentCount;
      }
      if (typeof directProps.maxCount === "number") {
        merged.maxCount = directProps.maxCount;
      }
      if (typeof directProps.primaryItemHash === "string") {
        merged.primaryItemHash = directProps.primaryItemHash;
      }
      if (typeof directProps.monsterName === "string") {
        merged.monsterName = directProps.monsterName;
      }
      const inspectNode = (node) => {
        const stateNode = node.stateNode;
        if (stateNode && typeof stateNode === "object") {
          const fromGameCore = extractGameCoreState(stateNode.gameCore) ?? extractGameCoreState(stateNode.state);
          if (fromGameCore) return fromGameCore;
        }
        const mProps = node.memoizedProps;
        if (mProps && typeof mProps === "object") {
          const fromProps = extractGameCoreState(mProps.gameCore) ?? extractGameCoreState(mProps);
          if (fromProps) return fromProps;
        }
        return null;
      };
      let cursor = startNode;
      for (let i = 0; i < maxSteps && cursor; i++) {
        const found = inspectNode(cursor);
        if (found) {
          return { ...merged, ...found };
        }
        cursor = cursor.return;
      }
      cursor = startNode;
      for (let i = 0; i < Math.min(20, maxSteps) && cursor; i++) {
        const found = inspectNode(cursor);
        if (found) {
          return { ...merged, ...found };
        }
        cursor = cursor.child;
      }
      return Object.keys(merged).length > 0 ? merged : null;
    } catch {
      return null;
    }
  }
  function detectActionCompletion(prev, next) {
    if (next.zone === "idle" || prev.zone !== next.zone) {
      return false;
    }
    const sameAction = prev.actionHrid && next.actionHrid ? prev.actionHrid === next.actionHrid : prev.actionName === next.actionName;
    if (!sameAction) {
      return false;
    }
    if (typeof next.currentCount === "number" && typeof prev.currentCount === "number") {
      if (next.currentCount > prev.currentCount) {
        return true;
      }
      return prev.progress > 0.85 && next.progress < 0.15;
    }
    if (prev.progress > 0.65 && next.progress < 0.35) {
      return true;
    }
    if (prev.progress < 0.99 && next.progress >= 0.99) {
      return true;
    }
    return false;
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
      this.pollIntervalMs = Math.max(250, options?.pollIntervalMs ?? 500);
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
      const rawNext = this.readSnapshot();
      const completed = detectActionCompletion(this.state, rawNext);
      const completionCount = completed ? this.state.completionCount + 1 : rawNext.zone !== this.state.zone ? 0 : this.state.completionCount;
      const next = {
        ...rawNext,
        completionCount
      };
      const changed = completed || next.zone !== this.state.zone || next.actionName !== this.state.actionName || next.actionHrid !== this.state.actionHrid || Math.abs(next.progress - this.state.progress) > 5e-3 || next.currentCount !== this.state.currentCount || next.maxCount !== this.state.maxCount || next.primaryItemHash !== this.state.primaryItemHash || next.monsterName !== this.state.monsterName || next.characterName !== this.state.characterName || next.recentLoot.length !== this.state.recentLoot.length || next.recentXp.length !== this.state.recentXp.length;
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
        const actionHrid2 = this.overrideState.actionHrid !== void 0 ? this.overrideState.actionHrid : null;
        const zone2 = this.overrideState.zone ?? classifyActionCategory(actionHrid2 ?? actionName2);
        return {
          zone: zone2,
          actionName: actionName2,
          actionHrid: actionHrid2,
          progress: clampProgress(this.overrideState.progress ?? 0),
          currentCount: this.overrideState.currentCount ?? null,
          maxCount: this.overrideState.maxCount ?? null,
          primaryItemHash: this.overrideState.primaryItemHash ?? null,
          monsterName: this.overrideState.monsterName ?? null,
          characterName: this.overrideState.characterName ?? this.state.characterName,
          recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
          recentXp: this.overrideState.recentXp ?? this.state.recentXp,
          completionCount: this.state.completionCount,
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
      const monsterNameEl = queryFirst(
        MWI_SELECTORS.combatMonsterName,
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
      const reactRootEl = queryFirst(
        MWI_SELECTORS.reactRoot,
        this.root
      );
      const fiber = readFiberSnapshot(headerActionEl ?? actionNameEl) ?? readFiberSnapshot(reactRootEl);
      const domActionHrid = actionNameEl?.getAttribute("data-action-hrid") ?? headerActionEl?.getAttribute("data-action-hrid") ?? null;
      const actionHrid = fiber?.actionHrid ?? domActionHrid;
      const domActionText = (actionNameEl?.textContent ?? "").trim();
      const domMonsterText = monsterNameEl?.getAttribute("data-mwi-monster") ?? (monsterNameEl?.textContent ?? "").trim();
      const monsterName = fiber?.monsterName ?? (domMonsterText || null);
      const primaryItemHash = fiber?.primaryItemHash ?? null;
      let actionName = fiber?.actionName ?? domActionText;
      if (!actionName && actionHrid) {
        const targetName = (primaryItemHash ? humanizeHridSegment(primaryItemHash) : "") || monsterName || humanizeHridSegment(actionHrid);
        actionName = targetName || "Idle";
      }
      if (!actionName) {
        actionName = "Idle";
      }
      const zone = classifyActionCategory(actionHrid ?? actionName);
      const progress = fiber?.progress ?? parseProgressFromElement(progressEl);
      const characterName = fiber?.characterName ?? ((characterNameEl?.textContent ?? "").trim() || "Adventurer");
      const recentLoot = readLootDeltas(this.root);
      const recentXp = readXpDeltas(this.root);
      return {
        zone,
        actionName,
        actionHrid,
        progress,
        currentCount: fiber?.currentCount ?? null,
        maxCount: fiber?.maxCount ?? null,
        primaryItemHash,
        monsterName,
        characterName,
        recentLoot,
        recentXp,
        completionCount: this.state.completionCount,
        updatedAt: now,
        source: fiber ? "fiber" : domActionText ? "dom" : "idle"
      };
    }
  };

  // src/core/storage.ts
  var STORAGE_KEY = "mwi_pixel_world_prefs_v1";
  var DEFAULT_PREFERENCES = Object.freeze({
    worldMode: "fullscreen",
    fps: 12
  });
  var MIN_FPS = 4;
  var MAX_FPS = 30;
  function normalizePreferences(raw) {
    const worldMode = raw?.worldMode === "halfscreen" || raw?.worldMode === "fullscreen" ? raw.worldMode : DEFAULT_PREFERENCES.worldMode;
    let fps = DEFAULT_PREFERENCES.fps;
    if (typeof raw?.fps === "number" && Number.isFinite(raw.fps)) {
      fps = Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(raw.fps)));
    }
    return { worldMode, fps };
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

  // src/world/pathfinding.ts
  var VIRTUAL_WIDTH = 640;
  var VIRTUAL_HEIGHT = 360;
  var PLAZA_HUB = Object.freeze({ x: 314, y: 198 });
  var ZONE_BUILDINGS = Object.freeze({
    milking: Object.freeze({ x: 98, y: 210 }),
    foraging: Object.freeze({ x: 126, y: 152 }),
    woodcutting: Object.freeze({ x: 196, y: 122 }),
    cheesesmithing: Object.freeze({ x: 272, y: 112 }),
    crafting: Object.freeze({ x: 346, y: 112 }),
    tailoring: Object.freeze({ x: 420, y: 118 }),
    cooking: Object.freeze({ x: 218, y: 178 }),
    brewing: Object.freeze({ x: 258, y: 242 }),
    alchemy: Object.freeze({ x: 396, y: 178 }),
    enhancing: Object.freeze({ x: 464, y: 174 }),
    labyrinth: Object.freeze({ x: 502, y: 136 }),
    combat: Object.freeze({ x: 542, y: 210 }),
    market: Object.freeze({ x: 366, y: 246 }),
    idle: PLAZA_HUB
  });
  var ZONE_ANCHORS = Object.freeze({
    milking: Object.freeze({ x: 134, y: 212 }),
    foraging: Object.freeze({ x: 158, y: 158 }),
    woodcutting: Object.freeze({ x: 220, y: 134 }),
    cheesesmithing: Object.freeze({ x: 272, y: 134 }),
    crafting: Object.freeze({ x: 346, y: 134 }),
    tailoring: Object.freeze({ x: 412, y: 138 }),
    cooking: Object.freeze({ x: 246, y: 186 }),
    brewing: Object.freeze({ x: 282, y: 232 }),
    alchemy: Object.freeze({ x: 372, y: 186 }),
    enhancing: Object.freeze({ x: 440, y: 188 }),
    labyrinth: Object.freeze({ x: 478, y: 150 }),
    combat: Object.freeze({ x: 500, y: 214 }),
    market: Object.freeze({ x: 348, y: 230 }),
    idle: PLAZA_HUB
  });
  var ZONE_APPROACH_WAYPOINTS = Object.freeze({
    milking: Object.freeze([Object.freeze({ x: 212, y: 204 })]),
    foraging: Object.freeze([Object.freeze({ x: 238, y: 182 })]),
    woodcutting: Object.freeze([Object.freeze({ x: 266, y: 162 })]),
    cheesesmithing: Object.freeze([Object.freeze({ x: 294, y: 160 })]),
    crafting: Object.freeze([Object.freeze({ x: 330, y: 160 })]),
    tailoring: Object.freeze([Object.freeze({ x: 366, y: 162 })]),
    cooking: Object.freeze([]),
    brewing: Object.freeze([]),
    alchemy: Object.freeze([]),
    enhancing: Object.freeze([Object.freeze({ x: 382, y: 194 })]),
    labyrinth: Object.freeze([Object.freeze({ x: 406, y: 170 })]),
    combat: Object.freeze([Object.freeze({ x: 420, y: 208 })]),
    market: Object.freeze([]),
    idle: Object.freeze([])
  });
  var ZONE_HITBOXES = Object.freeze([
    Object.freeze({ zone: "milking", x: 64, y: 186, w: 62, h: 42 }),
    Object.freeze({ zone: "foraging", x: 96, y: 132, w: 56, h: 36 }),
    Object.freeze({ zone: "woodcutting", x: 164, y: 80, w: 62, h: 52 }),
    Object.freeze({ zone: "cheesesmithing", x: 242, y: 76, w: 58, h: 48 }),
    Object.freeze({ zone: "crafting", x: 316, y: 82, w: 56, h: 42 }),
    Object.freeze({ zone: "tailoring", x: 390, y: 86, w: 56, h: 44 }),
    Object.freeze({ zone: "cooking", x: 190, y: 152, w: 54, h: 38 }),
    Object.freeze({ zone: "brewing", x: 230, y: 214, w: 54, h: 42 }),
    Object.freeze({ zone: "alchemy", x: 370, y: 150, w: 54, h: 40 }),
    Object.freeze({ zone: "enhancing", x: 438, y: 146, w: 54, h: 42 }),
    Object.freeze({ zone: "labyrinth", x: 472, y: 98, w: 58, h: 44 }),
    Object.freeze({ zone: "combat", x: 506, y: 172, w: 72, h: 54 }),
    Object.freeze({ zone: "market", x: 332, y: 214, w: 68, h: 46 })
  ]);
  var ACTION_ANIMATION_MAP = Object.freeze({
    milking: Object.freeze({
      zone: "milking",
      kind: "milking",
      tool: "pail",
      primaryColor: "#ffffff",
      secondaryColor: "#8ad4ff",
      defaultXpLabel: "+42 Milk XP",
      defaultLootLabel: "+1 Holy Milk",
      frameCount: 4
    }),
    foraging: Object.freeze({
      zone: "foraging",
      kind: "foraging",
      tool: "basket",
      primaryColor: "#9ef58c",
      secondaryColor: "#ff9ec4",
      defaultXpLabel: "+48 Forage XP",
      defaultLootLabel: "+1 Star Fruit",
      frameCount: 4
    }),
    woodcutting: Object.freeze({
      zone: "woodcutting",
      kind: "woodcutting",
      tool: "axe",
      primaryColor: "#5be095",
      secondaryColor: "#d4a36a",
      defaultXpLabel: "+58 Wood XP",
      defaultLootLabel: "+1 Arcane Log",
      frameCount: 4
    }),
    cheesesmithing: Object.freeze({
      zone: "cheesesmithing",
      kind: "cheesesmithing",
      tool: "hammer",
      primaryColor: "#ffd166",
      secondaryColor: "#ff8c42",
      defaultXpLabel: "+75 Smith XP",
      defaultLootLabel: "+1 Holy Cheese",
      frameCount: 4
    }),
    crafting: Object.freeze({
      zone: "crafting",
      kind: "crafting",
      tool: "chisel",
      primaryColor: "#e6c27a",
      secondaryColor: "#9ee8ff",
      defaultXpLabel: "+72 Craft XP",
      defaultLootLabel: "+1 Starlight Gear",
      frameCount: 4
    }),
    tailoring: Object.freeze({
      zone: "tailoring",
      kind: "tailoring",
      tool: "needle",
      primaryColor: "#ff9ed2",
      secondaryColor: "#fff0f8",
      defaultXpLabel: "+68 Tailor XP",
      defaultLootLabel: "+1 Radiant Cloth",
      frameCount: 4
    }),
    cooking: Object.freeze({
      zone: "cooking",
      kind: "cooking",
      tool: "ladle",
      primaryColor: "#ff8a5b",
      secondaryColor: "#ffe394",
      defaultXpLabel: "+64 Cook XP",
      defaultLootLabel: "+1 Star Pie",
      frameCount: 4
    }),
    brewing: Object.freeze({
      zone: "brewing",
      kind: "brewing",
      tool: "teapot",
      primaryColor: "#7ce8d0",
      secondaryColor: "#d4fff5",
      defaultXpLabel: "+66 Brew XP",
      defaultLootLabel: "+1 Super Tea",
      frameCount: 4
    }),
    alchemy: Object.freeze({
      zone: "alchemy",
      kind: "alchemy",
      tool: "flask",
      primaryColor: "#b48cff",
      secondaryColor: "#7ee081",
      defaultXpLabel: "+85 Alchemy XP",
      defaultLootLabel: "+1 Essence",
      frameCount: 4
    }),
    enhancing: Object.freeze({
      zone: "enhancing",
      kind: "enhancing",
      tool: "wand",
      primaryColor: "#7efce0",
      secondaryColor: "#ffd166",
      defaultXpLabel: "+110 Enhance XP",
      defaultLootLabel: "Enhance Spark!",
      frameCount: 4
    }),
    labyrinth: Object.freeze({
      zone: "labyrinth",
      kind: "labyrinth",
      tool: "torch",
      primaryColor: "#c792ff",
      secondaryColor: "#ffd166",
      defaultXpLabel: "+95 Maze XP",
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
      defaultLootLabel: "Order Filled!",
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
    if (distToHub > 14 && fromZone !== "idle") {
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
  function stepAlongPath(current, path, speedPxPerTick = 7.5, previousFacing = "right") {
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
    for (const box2 of ZONE_HITBOXES) {
      const by = box2.y + bobOffset;
      if (vx >= box2.x && vx <= box2.x + box2.w && vy >= by && vy <= by + box2.h) {
        return box2.zone;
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
    spawn(text, x, y, color, maxAge = 20, vy = -0.95) {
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
      nx: 98 / 640,
      ny: 210 / 360
    },
    {
      id: "foraging",
      labelEn: "Garden",
      labelCn: "\u661F\u5149\u82B1\u5703",
      accent: "#9ef58c",
      nx: 126 / 640,
      ny: 152 / 360
    },
    {
      id: "woodcutting",
      labelEn: "Grove",
      labelCn: "\u8FDC\u53E4\u6797\u5730",
      accent: "#5be095",
      nx: 196 / 640,
      ny: 122 / 360
    },
    {
      id: "cheesesmithing",
      labelEn: "Forge",
      labelCn: "\u5976\u916A\u94C1\u7827",
      accent: "#ffad5c",
      nx: 272 / 640,
      ny: 112 / 360
    },
    {
      id: "crafting",
      labelEn: "Bench",
      labelCn: "\u5236\u4F5C\u5DE5\u53F0",
      accent: "#e6c27a",
      nx: 346 / 640,
      ny: 112 / 360
    },
    {
      id: "tailoring",
      labelEn: "Loom",
      labelCn: "\u7F1D\u7EAB\u7EBA\u8F66",
      accent: "#ff9ed2",
      nx: 420 / 640,
      ny: 118 / 360
    },
    {
      id: "cooking",
      labelEn: "Hearth",
      labelCn: "\u50CF\u7D20\u7076\u53F0",
      accent: "#ff8a5b",
      nx: 218 / 640,
      ny: 178 / 360
    },
    {
      id: "brewing",
      labelEn: "Tea Kiln",
      labelCn: "\u51B2\u6CE1\u8336\u7089",
      accent: "#7ce8d0",
      nx: 258 / 640,
      ny: 242 / 360
    },
    {
      id: "alchemy",
      labelEn: "Cauldron",
      labelCn: "\u70BC\u91D1\u5769\u57DA",
      accent: "#b48cff",
      nx: 396 / 640,
      ny: 178 / 360
    },
    {
      id: "enhancing",
      labelEn: "Altar",
      labelCn: "\u5F3A\u5316\u796D\u575B",
      accent: "#7efce0",
      nx: 464 / 640,
      ny: 174 / 360
    },
    {
      id: "labyrinth",
      labelEn: "Labyrinth",
      labelCn: "\u8FF7\u5BAB\u77F3\u95E8",
      accent: "#c792ff",
      nx: 502 / 640,
      ny: 136 / 360
    },
    {
      id: "combat",
      labelEn: "Arena",
      labelCn: "\u661F\u5EA7\u6218\u9635",
      accent: "#ff6b9d",
      nx: 542 / 640,
      ny: 210 / 360
    },
    {
      id: "market",
      labelEn: "Market",
      labelCn: "\u94F6\u6CB3\u4EA4\u6613\u6240",
      accent: "#f5c96b",
      nx: 366 / 640,
      ny: 246 / 360
    }
  ];
  var ZONE_MAP = {
    milking: ISLAND_ZONES[0],
    foraging: ISLAND_ZONES[1],
    woodcutting: ISLAND_ZONES[2],
    cheesesmithing: ISLAND_ZONES[3],
    crafting: ISLAND_ZONES[4],
    tailoring: ISLAND_ZONES[5],
    cooking: ISLAND_ZONES[6],
    brewing: ISLAND_ZONES[7],
    alchemy: ISLAND_ZONES[8],
    enhancing: ISLAND_ZONES[9],
    labyrinth: ISLAND_ZONES[10],
    combat: ISLAND_ZONES[11],
    market: ISLAND_ZONES[12],
    idle: {
      id: "idle",
      labelEn: "Starlit Plaza",
      labelCn: "\u661F\u5149\u5E7F\u573A",
      accent: "#7ec8ff",
      nx: 314 / 640,
      ny: 198 / 360
    }
  };
  function getZoneLabel(zone) {
    const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    return `${meta.labelCn} \xB7 ${meta.labelEn}`;
  }

  // src/world/sprites.ts
  var OUTLINE = "#0d1020";
  var STAR_COLORS = ["#ffffff", "#b8d7ff", "#ffe394", "#ffb3d9", "#c792ff"];
  function createStarfield(count = 140) {
    const stars = [];
    let seed = 4219;
    const nextRand = () => {
      seed = seed * 16807 % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const bright = nextRand() > 0.72;
      const color = STAR_COLORS[Math.floor(nextRand() * STAR_COLORS.length)] ?? "#ffffff";
      stars.push({
        x: Math.floor(nextRand() * VIRTUAL_WIDTH),
        y: Math.floor(nextRand() * (VIRTUAL_HEIGHT * 0.9)),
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
  function box(ctx, x, y, w, h, fill, outline = OUTLINE) {
    px(ctx, x, y, w, h, outline);
    if (w > 2 && h > 2) {
      px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
    }
  }
  function shadowOval(ctx, cx, cy, rx, ry) {
    px(ctx, cx - rx, cy - ry + 1, rx * 2, Math.max(1, ry * 2 - 2), "rgba(9, 11, 22, 0.38)");
    px(ctx, cx - rx + 2, cy - ry, Math.max(2, rx * 2 - 4), ry * 2, "rgba(9, 11, 22, 0.44)");
  }
  function drawCosmosBackdrop(ctx, stars, tick) {
    const bands = [
      { y: 0, h: 56, color: "#060813" },
      { y: 56, h: 66, color: "#0a0e20" },
      { y: 122, h: 78, color: "#10162e" },
      { y: 200, h: 82, color: "#151d3b" },
      { y: 282, h: 78, color: "#0f1429" }
    ];
    for (const b of bands) {
      px(ctx, 0, b.y, VIRTUAL_WIDTH, b.h, b.color);
    }
    for (let i = 0; i < 32; i++) {
      const nx = 8 + i * 20;
      const ny = 82 - Math.floor(i * 1.8) + i % 3 * 6;
      px(ctx, nx, ny, 38, 16, "rgba(104, 152, 255, 0.05)");
      if (i % 2 === 0) {
        px(ctx, nx + 8, ny - 6, 26, 11, "rgba(199, 146, 255, 0.048)");
      }
      if (i % 3 === 1) {
        px(ctx, nx + 6, ny + 8, 22, 9, "rgba(126, 224, 180, 0.036)");
      }
    }
    px(ctx, 64, 248, 512, 40, "rgba(126, 160, 255, 0.045)");
    px(ctx, 140, 264, 360, 28, "rgba(199, 146, 255, 0.04)");
    for (const s of stars) {
      const phase = (tick + s.phase) % 24;
      if (phase < 3) {
        px(ctx, s.x, s.y, 1, 1, "#394575");
      } else if (s.bright && phase >= 18) {
        px(ctx, s.x, s.y, 1, 1, "#ffffff");
        px(ctx, s.x - 1, s.y, 3, 1, "rgba(200, 224, 255, 0.48)");
        px(ctx, s.x, s.y - 1, 1, 3, "rgba(200, 224, 255, 0.48)");
      } else {
        px(ctx, s.x, s.y, 1, 1, s.color);
      }
    }
    drawShootingStar(ctx, tick, 0, 92, 24, 1, 0.5);
    drawShootingStar(ctx, tick, 48, 440, 18, -1, 0.42);
    px(ctx, 566, 28, 22, 22, "rgba(245, 226, 168, 0.12)");
    px(ctx, 570, 31, 14, 14, "#f5e2a8");
    px(ctx, 568, 34, 18, 8, "#f5e2a8");
    px(ctx, 571, 30, 8, 2, "#fff5d6");
    px(ctx, 575, 31, 11, 12, "#060813");
    const driftA = Math.round(Math.sin(tick * 0.07) * 1.4);
    const driftB = Math.round(Math.cos(tick * 0.06) * 1.4);
    drawMiniIslet(ctx, 26, 76 + driftA, 28);
    drawMiniIslet(ctx, 582, 92 + driftB, 24);
    drawMiniIslet(ctx, 54, 286 + driftB, 18);
    drawMiniIslet(ctx, 566, 294 + driftA, 20);
    const c1 = tick * 0.35 % (VIRTUAL_WIDTH + 120) - 60;
    const c2 = (tick * 0.22 + 320) % (VIRTUAL_WIDTH + 120) - 60;
    drawCosmicCloud(ctx, c1, 52, "#161f3d", "#222e59");
    drawCosmicCloud(ctx, c2, 36, "#131a34", "#1d274b");
  }
  function drawShootingStar(ctx, tick, offset, startX, startY, dirX, slopeY) {
    const cycle = (tick + offset) % 96;
    if (cycle > 16) return;
    const headX = startX + dirX * cycle * 6;
    const headY = startY + cycle * 6 * slopeY;
    px(ctx, headX, headY, 2, 2, "#ffffff");
    px(ctx, headX - dirX * 4, headY - 2, 3, 1, "#b8d7ff");
    px(ctx, headX - dirX * 9, headY - 4, 3, 1, "rgba(184, 215, 255, 0.55)");
    px(ctx, headX - dirX * 14, headY - 7, 3, 1, "rgba(184, 215, 255, 0.22)");
  }
  function drawMiniIslet(ctx, x, y, w) {
    px(ctx, x, y, w, 4, "#245242");
    px(ctx, x + 2, y - 2, w - 4, 3, "#3b7d63");
    px(ctx, x + 3, y + 4, w - 6, 4, "#26243d");
    px(ctx, x + 6, y + 8, Math.max(4, w - 12), 4, "#1a182b");
    px(ctx, x + Math.floor(w / 2) - 1, y + 12, 2, 4, "#7ec8ff");
  }
  function drawCosmicCloud(ctx, x, y, shadow, light) {
    px(ctx, x, y + 4, 54, 7, shadow);
    px(ctx, x + 6, y, 34, 7, light);
    px(ctx, x + 15, y - 3, 18, 4, light);
  }
  function drawFloatingIslandTerrain(ctx, bob, tick) {
    const baseY = 186 + bob;
    const cliffTiers = [
      { x: 52, y: baseY + 62, w: 536, h: 14, c: "#3d3759" },
      { x: 74, y: baseY + 76, w: 492, h: 14, c: "#322d4a" },
      { x: 108, y: baseY + 90, w: 424, h: 13, c: "#28243d" },
      { x: 154, y: baseY + 103, w: 332, h: 12, c: "#201c33" },
      { x: 208, y: baseY + 115, w: 224, h: 11, c: "#181529" },
      { x: 258, y: baseY + 126, w: 124, h: 9, c: "#121020" },
      { x: 294, y: baseY + 135, w: 52, h: 8, c: "#0d0b18" }
    ];
    for (const t of cliffTiers) {
      px(ctx, t.x - 1, t.y, t.w + 2, t.h + 1, OUTLINE);
      px(ctx, t.x, t.y, t.w, t.h, t.c);
    }
    px(ctx, 68, baseY + 65, 86, 5, "#544d78");
    px(ctx, 210, baseY + 66, 128, 5, "#544d78");
    px(ctx, 434, baseY + 65, 114, 5, "#544d78");
    px(ctx, 122, baseY + 82, 74, 4, "#443e63");
    px(ctx, 342, baseY + 84, 96, 4, "#443e63");
    px(ctx, 186, baseY + 70, 4, 28, "#151224");
    px(ctx, 386, baseY + 72, 4, 30, "#151224");
    px(ctx, 274, baseY + 94, 4, 24, "#110e1d");
    const vines = [
      { x: 116, y: baseY + 84, h: 22 },
      { x: 194, y: baseY + 98, h: 24 },
      { x: 422, y: baseY + 94, h: 22 },
      { x: 504, y: baseY + 76, h: 18 }
    ];
    for (const v of vines) {
      px(ctx, v.x, v.y, 2, v.h, "#2c4f3b");
      px(ctx, v.x + 1, v.y + 4, 1, v.h - 6, "#4d8263");
    }
    const pulse = tick % 12 < 6;
    drawHangingCrystal(ctx, 318, baseY + 139, pulse ? "#9ee8ff" : "#7ec8ff", "#4b86c9");
    drawHangingCrystal(ctx, 226, baseY + 122, pulse ? "#d5a8ff" : "#b278f5", "#6e42a8");
    drawHangingCrystal(ctx, 404, baseY + 120, pulse ? "#9ee8ff" : "#7ec8ff", "#4b86c9");
    px(ctx, 46, baseY + 50, 548, 13, "#5e4537");
    px(ctx, 50, baseY + 58, 540, 5, "#422e23");
    for (let gx = 54; gx < 584; gx += 16) {
      const toothH = 4 + gx * 7 % 4;
      px(ctx, gx, baseY + 49, 8, toothH, "#266146");
      px(ctx, gx + 1, baseY + 49, 6, Math.max(2, toothH - 2), "#337a57");
    }
    px(ctx, 42, baseY - 26, 556, 78, OUTLINE);
    px(ctx, 44, baseY - 24, 552, 74, "#245941");
    px(ctx, 60, baseY - 46, 520, 96, "#2d6e50");
    px(ctx, 84, baseY - 68, 472, 114, "#39875f");
    px(ctx, 118, baseY - 82, 404, 114, "#479c6d");
    px(ctx, 168, baseY - 88, 304, 72, "#53ad78");
    for (let gx = 92; gx < 548; gx += 18) {
      px(ctx, gx, baseY - 58 + gx % 3 * 8, 5, 2, "#5ebc84");
      px(ctx, gx + 7, baseY + 16 + gx % 2 * 7, 5, 2, "#2a664a");
    }
    drawWaterfall(ctx, 74, baseY + 46, 72, tick, 0);
    drawWaterfall(ctx, 554, baseY + 44, 76, tick, 4);
    drawCobblestoneNetwork(ctx, bob, tick);
    const sway = tick % 16 < 8 ? 0 : 1;
    const tufts = [
      { x: 66, y: baseY - 6 },
      { x: 152, y: baseY - 48 },
      { x: 242, y: baseY - 62 },
      { x: 382, y: baseY - 62 },
      { x: 468, y: baseY - 46 },
      { x: 562, y: baseY - 8 },
      { x: 168, y: baseY + 34 },
      { x: 472, y: baseY + 36 }
    ];
    for (const t of tufts) {
      px(ctx, t.x, t.y, 1, 4, "#1f4d38");
      px(ctx, t.x + 1 + sway, t.y - 1, 1, 4, "#72d18e");
      px(ctx, t.x + 3, t.y, 1, 3, "#58b57d");
    }
    const flowers = [
      { x: 84, y: baseY + 34, c: "#ffd166" },
      { x: 144, y: baseY + 26, c: "#ff9ec4" },
      { x: 204, y: baseY + 40, c: "#9ee8ff" },
      { x: 424, y: baseY + 38, c: "#ffd166" },
      { x: 518, y: baseY + 34, c: "#ff9ec4" },
      { x: 294, y: baseY - 12, c: "#ffffff" },
      { x: 344, y: baseY - 12, c: "#9ee8ff" }
    ];
    for (const f of flowers) {
      px(ctx, f.x, f.y + 1, 1, 2, "#2a7048");
      px(ctx, f.x, f.y, 2, 2, f.c);
    }
  }
  function drawHangingCrystal(ctx, x, y, bright, dark) {
    px(ctx, x - 3, y, 6, 8, OUTLINE);
    px(ctx, x - 2, y + 1, 4, 7, dark);
    px(ctx, x - 1, y + 2, 2, 8, bright);
    px(ctx, x, y + 10, 1, 2, "#ffffff");
  }
  function drawWaterfall(ctx, x, y, height, tick, phase) {
    px(ctx, x - 3, y - 3, 18, 5, "#4c9be8");
    px(ctx, x - 2, y - 3, 16, 2, "#9ee8ff");
    px(ctx, x - 1, y, 14, height, "#2560a8");
    px(ctx, x, y, 12, height, "#3d88d9");
    px(ctx, x + 3, y, 6, height, "#68b8f7");
    const f = (tick + phase) % 10;
    for (let dy = 0; dy < height - 6; dy += 10) {
      const sy = y + (dy + f * 2) % (height - 6);
      px(ctx, x + 2, sy, 2, 5, "#b8f0ff");
      px(ctx, x + 8, y + (dy + f * 2 + 5) % (height - 6), 2, 4, "#e0faff");
    }
    const mist = tick % 6 < 3 ? 0 : 2;
    px(ctx, x - 3 - mist, y + height - 3, 18 + mist * 2, 4, "rgba(158, 232, 255, 0.48)");
    px(ctx, x + 1, y + height + 1, 10, 2, "rgba(184, 240, 255, 0.25)");
  }
  function drawCobblestonePathSegment(ctx, from, to) {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / 5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(from.x + (to.x - from.x) * t);
      const y = Math.round(from.y + (to.y - from.y) * t);
      px(ctx, x - 4, y - 3, 9, 6, "#39405c");
      px(ctx, x - 3, y - 2, 7, 4, i % 2 === 0 ? "#7884ad" : "#657199");
      px(ctx, x - 2, y - 2, 3, 1, "#98a5cf");
    }
  }
  function drawCobblestoneNetwork(ctx, bob, tick) {
    const hub = { x: PLAZA_HUB.x, y: PLAZA_HUB.y + bob };
    for (const z of ISLAND_ZONES) {
      const anchor = ZONE_ANCHORS[z.id];
      const elbows = ZONE_APPROACH_WAYPOINTS[z.id] ?? [];
      const chain = [
        hub,
        ...elbows.map((p) => ({ x: p.x, y: p.y + bob })),
        { x: anchor.x, y: anchor.y + bob }
      ];
      for (let i = 0; i < chain.length - 1; i++) {
        drawCobblestonePathSegment(ctx, chain[i], chain[i + 1]);
      }
    }
    px(ctx, hub.x - 32, hub.y - 14, 64, 28, OUTLINE);
    px(ctx, hub.x - 30, hub.y - 13, 60, 26, "#485278");
    px(ctx, hub.x - 26, hub.y - 16, 52, 32, "#485278");
    px(ctx, hub.x - 28, hub.y - 11, 56, 22, "#6976a3");
    px(ctx, hub.x - 22, hub.y - 14, 44, 28, "#7b89ba");
    const glow = tick % 10 < 5 ? "#ffd166" : "#9ee8ff";
    px(ctx, hub.x - 7, hub.y - 1, 15, 3, glow);
    px(ctx, hub.x - 1, hub.y - 7, 3, 15, glow);
    px(ctx, hub.x - 3, hub.y - 3, 7, 7, "#58648f");
    px(ctx, hub.x - 2, hub.y - 2, 5, 5, glow);
    px(ctx, hub.x - 1, hub.y - 1, 3, 3, "#ffffff");
    const lanterns = [
      { x: hub.x - 28, y: hub.y - 12 },
      { x: hub.x + 26, y: hub.y - 12 },
      { x: hub.x - 28, y: hub.y + 10 },
      { x: hub.x + 26, y: hub.y + 10 }
    ];
    for (const l of lanterns) {
      px(ctx, l.x, l.y - 5, 3, 7, "#232942");
      px(ctx, l.x, l.y - 7, 3, 3, tick % 8 < 4 ? "#ffd166" : "#ffab40");
      px(ctx, l.x + 1, l.y - 6, 1, 1, "#ffffff");
    }
  }
  function drawZoneBuilding(ctx, zone, bob, tick, isActive, monsterName) {
    const b = ZONE_BUILDINGS[zone];
    const x = b.x;
    const y = b.y + bob;
    switch (zone) {
      case "milking":
        drawMilkingPasture(ctx, x, y, tick, isActive);
        break;
      case "foraging":
        drawForagingGarden(ctx, x, y, tick, isActive);
        break;
      case "woodcutting":
        drawAncientGrove(ctx, x, y, tick, isActive);
        break;
      case "cheesesmithing":
        drawCheeseForge(ctx, x, y, tick, isActive);
        break;
      case "crafting":
        drawCraftingBench(ctx, x, y, tick, isActive);
        break;
      case "tailoring":
        drawTailoringLoom(ctx, x, y, tick, isActive);
        break;
      case "cooking":
        drawCookingHearth(ctx, x, y, tick, isActive);
        break;
      case "brewing":
        drawBrewingPavilion(ctx, x, y, tick, isActive);
        break;
      case "alchemy":
        drawAlchemyCauldron(ctx, x, y, tick, isActive);
        break;
      case "enhancing":
        drawEnhancingAltar(ctx, x, y, tick, isActive);
        break;
      case "labyrinth":
        drawLabyrinthGate(ctx, x, y, tick, isActive);
        break;
      case "combat":
        drawCombatArena(ctx, x, y, tick, isActive, monsterName ?? null);
        break;
      case "market":
        drawGalacticMarket(ctx, x, y, tick, isActive);
        break;
    }
  }
  function drawMilkingPasture(ctx, x, y, tick, isActive) {
    px(ctx, x - 30, y - 10, 60, 24, "#347550");
    px(ctx, x - 26, y - 7, 52, 18, "#4ba16b");
    box(ctx, x - 30, y - 16, 60, 4, "#a6744c");
    box(ctx, x - 30, y - 11, 60, 4, "#875a38");
    for (let fx = x - 30; fx <= x + 26; fx += 14) {
      box(ctx, fx, y - 20, 5, 14, "#70472b");
      px(ctx, fx + 2, y - 19, 1, 12, "#bf8a5e");
    }
    box(ctx, x - 27, y - 7, 13, 9, "#d9a43b");
    px(ctx, x - 26, y - 6, 11, 4, "#f5d061");
    px(ctx, x - 25, y - 2, 9, 1, "#9c6e22");
    drawCosmicCow(ctx, x - 6, y - 1, tick, tick % 12 < 6 ? 0 : 1, 1);
    drawCosmicCow(ctx, x + 13, y - 8, tick + 5, (tick + 3) % 10 < 5 ? 0 : 1, -1);
    box(ctx, x + 15, y + 2, 8, 8, "#a6b7db");
    px(ctx, x + 17, y + 3, 4, 6, "#d4e2ff");
    px(ctx, x + 16, y + 2, 6, 2, "#ffffff");
    if (isActive && tick % 6 < 3) {
      px(ctx, x + 18, y - 2, 2, 3, "#ffffff");
    }
    box(ctx, x - 30, y + 10, 38, 4, "#a6744c");
    box(ctx, x - 30, y + 7, 5, 10, "#70472b");
    box(ctx, x - 12, y + 7, 5, 10, "#70472b");
    box(ctx, x + 4, y + 7, 5, 10, "#70472b");
  }
  function drawCosmicCow(ctx, x, y, tick, headBob, dir) {
    shadowOval(ctx, x, y + 5, 9, 2);
    px(ctx, x - 7, y + 2, 3, 4, "#24417a");
    px(ctx, x - 2, y + 2, 3, 4, "#24417a");
    px(ctx, x + 4, y + 2, 3, 4, "#24417a");
    box(ctx, x - 8, y - 7, 17, 10, "#4e94e8");
    px(ctx, x - 6, y - 6, 13, 3, "#8ad4ff");
    px(ctx, x - 4, y - 4, 3, 3, "#e8f7ff");
    px(ctx, x + 3, y - 3, 3, 2, "#ffd166");
    const wag = tick % 8 < 4 ? 0 : 1;
    px(ctx, dir === 1 ? x - 10 : x + 9, y - 4 + wag, 2, 3, "#8ad4ff");
    const hx = dir === 1 ? x + 6 : x - 12;
    const hy = y - 9 + headBob;
    box(ctx, hx, hy, 7, 7, "#72b8ff");
    px(ctx, hx + 1, hy + 4, 5, 2, "#ffbfd6");
    px(ctx, hx + (dir === 1 ? 4 : 2), hy + 2, 1, 1, OUTLINE);
    px(ctx, hx, hy - 3, 2, 3, "#ffd166");
    px(ctx, hx + 5, hy - 3, 2, 3, "#ffd166");
  }
  function drawForagingGarden(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 9, 26, 5);
    box(ctx, x - 26, y - 6, 52, 18, "#5c3c24");
    px(ctx, x - 24, y - 4, 48, 14, "#473021");
    px(ctx, x - 22, y - 3, 44, 12, "#3b6e4a");
    const sway = tick % 10 < 5 ? 0 : 1;
    box(ctx, x - 22, y - 14, 18, 13, "#1f6b47");
    px(ctx, x - 20, y - 13, 14, 7, "#349462");
    px(ctx, x - 18, y - 10, 3, 3, "#ff5c8a");
    px(ctx, x - 11, y - 11, 3, 3, "#ffd166");
    box(ctx, x - 2, y - 12, 10, 8, "#9ef58c");
    px(ctx, x, y - 11, 6, 4, "#d9ffcf");
    px(ctx, x + 2, y - 4, 3, 5, "#e8e0d0");
    box(ctx, x + 8, y - 15 + sway, 16, 14, "#297a54");
    px(ctx, x + 10, y - 14 + sway, 12, 7, "#4bbf82");
    px(ctx, x + 13, y - 12 + sway, 3, 3, "#9ee8ff");
    px(ctx, x + 18, y - 9 + sway, 3, 3, "#ff9ec4");
    box(ctx, x + 14, y + 3, 10, 8, "#b88346");
    px(ctx, x + 16, y + 4, 6, 2, "#ffd166");
    px(ctx, x + 18, y + 2, 2, 2, "#ff5c8a");
    const fx = x - 8 + Math.round(Math.sin(tick * 0.28) * 12);
    const fy = y - 16 + Math.round(Math.cos(tick * 0.25) * 4);
    px(ctx, fx, fy, 2, 2, isActive || tick % 6 < 3 ? "#fff3a1" : "#9ef58c");
  }
  function drawAncientGrove(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 4, 28, 7);
    box(ctx, x - 9, y - 22, 18, 26, "#593928");
    px(ctx, x - 6, y - 20, 6, 22, "#784e38");
    px(ctx, x + 2, y - 20, 4, 22, "#42291c");
    box(ctx, x - 14, y - 2, 7, 6, "#593928");
    box(ctx, x + 7, y - 2, 7, 6, "#593928");
    const rune = tick % 10 < 5 ? "#7efce0" : "#4ec4b6";
    px(ctx, x - 1, y - 15, 2, 7, rune);
    px(ctx, x - 3, y - 12, 6, 2, rune);
    const leafShift = tick % 12 < 6 ? 0 : 1;
    box(ctx, x - 28, y - 34, 56, 17, "#184a38");
    box(ctx, x - 24, y - 42, 48, 16, "#246e50");
    box(ctx, x - 18, y - 49, 36, 14, "#339166");
    box(ctx, x - 11, y - 54, 22, 9, "#49b57f");
    px(ctx, x - 18 + leafShift, y - 37, 12, 4, "#6ee39d");
    px(ctx, x + 4 - leafShift, y - 42, 11, 4, "#7efce0");
    px(ctx, x - 6, y - 50, 12, 4, "#9ef5c0");
    if (isActive) {
      px(ctx, x - 20, y - 31, 2, 2, "#d4fff5");
      px(ctx, x + 18, y - 35, 2, 2, "#d4fff5");
    }
    box(ctx, x + 15, y - 4, 13, 9, "#6b452f");
    px(ctx, x + 16, y - 6, 11, 3, "#d4a36a");
    px(ctx, x + 19, y - 5, 5, 1, "#9c6e3b");
    box(ctx, x - 26, y - 2, 12, 6, "#784e38");
    px(ctx, x - 24, y - 1, 8, 2, "#a6744c");
    px(ctx, x - 15, y - 1, 2, 3, "#d4a36a");
  }
  function drawCheeseForge(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 28, 6);
    box(ctx, x + 11, y - 42, 10, 22, "#4e5878");
    px(ctx, x + 13, y - 40, 3, 18, "#6e7ba3");
    box(ctx, x + 9, y - 44, 14, 4, "#7b89b5");
    const s1 = tick % 14;
    const s2 = (tick + 7) % 14;
    px(ctx, x + 14 + Math.floor(s1 / 4), y - 48 - s1, 5, 4, "rgba(215, 228, 255, 0.58)");
    px(ctx, x + 15 + Math.floor(s2 / 3), y - 49 - s2, 4, 4, "rgba(180, 196, 235, 0.36)");
    box(ctx, x - 22, y - 22, 44, 26, "#4c5473");
    px(ctx, x - 20, y - 14, 40, 1, "#363d57");
    px(ctx, x - 20, y - 6, 40, 1, "#363d57");
    px(ctx, x - 21, y - 21, 4, 24, "#734a30");
    px(ctx, x + 17, y - 21, 4, 24, "#734a30");
    box(ctx, x - 26, y - 27, 52, 6, "#59273a");
    box(ctx, x - 22, y - 32, 44, 6, "#7a354e");
    box(ctx, x - 16, y - 37, 32, 6, "#9c4563");
    box(ctx, x - 10, y - 40, 20, 4, "#bd5c7b");
    px(ctx, x - 24, y - 23, 48, 2, "#ffd166");
    box(ctx, x - 9, y - 13, 18, 15, "#191426");
    const ff = tick % 6;
    px(ctx, x - 7, y - 10, 14, 11, ff < 3 ? "#e85d2a" : "#ff7b33");
    px(ctx, x - 5, y - 8, 10, 8, ff < 2 ? "#ffae42" : "#ffd166");
    px(ctx, x - 2, y - 5, 4, 4, "#fff6cc");
    box(ctx, x - 29, y - 5, 12, 4, "#9aa8cf");
    px(ctx, x - 26, y - 1, 6, 4, "#5a6485");
    box(ctx, x - 28, y + 2, 10, 4, "#3d4561");
    if (isActive && tick % 4 < 2) {
      px(ctx, x - 24, y - 9, 2, 2, "#ffd166");
      px(ctx, x - 20, y - 7, 2, 2, "#ff8c42");
    }
  }
  function drawCraftingBench(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 26, 5);
    box(ctx, x - 22, y - 28, 44, 24, "#593b25");
    px(ctx, x - 20, y - 26, 40, 20, "#785134");
    box(ctx, x - 25, y - 34, 50, 7, "#3c5e8c");
    px(ctx, x - 23, y - 33, 46, 3, "#5884bf");
    px(ctx, x - 23, y - 28, 46, 1, "#e6c27a");
    px(ctx, x - 16, y - 23, 3, 10, "#c7d6f5");
    px(ctx, x - 17, y - 24, 5, 3, "#a66b38");
    box(ctx, x - 5, y - 24, 12, 9, "#2b5ca3");
    px(ctx, x - 3, y - 21, 8, 1, "#9ee8ff");
    px(ctx, x - 3, y - 18, 6, 1, "#9ee8ff");
    px(ctx, x + 12, y - 23, 3, 9, "#d9a43b");
    box(ctx, x - 24, y - 8, 48, 13, "#8c5d3a");
    px(ctx, x - 22, y - 7, 44, 4, "#bf8758");
    px(ctx, x - 22, y - 2, 44, 1, "#5e3c24");
    const shine = tick % 6 < 3 || isActive;
    box(ctx, x - 4, y - 12, 8, 6, shine ? "#7efce0" : "#4ec4b6");
    if (shine) {
      px(ctx, x - 1, y - 15, 2, 2, "#ffffff");
    }
    box(ctx, x + 16, y - 4, 8, 9, "#a6744c");
  }
  function drawTailoringLoom(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 26, 5);
    box(ctx, x - 22, y - 26, 4, 30, "#6e472b");
    box(ctx, x + 18, y - 26, 4, 30, "#6e472b");
    for (let i = 0; i < 8; i++) {
      const c = i % 2 === 0 ? "#d966a0" : "#ffe6f2";
      px(ctx, x - 24 + i * 6, y - 33, 6, 8, c);
      px(ctx, x - 24 + i * 6, y - 25, 6, 2, i % 2 === 0 ? "#9e3e6f" : "#d6b2c4");
    }
    px(ctx, x - 25, y - 34, 50, 1, OUTLINE);
    box(ctx, x - 16, y - 20, 20, 22, "#875938");
    px(ctx, x - 14, y - 18, 16, 16, "#261e36");
    const weaveShift = isActive && tick % 6 < 3 ? 1 : 0;
    px(ctx, x - 12, y - 16, 12, 13, "#ff9ed2");
    px(ctx, x - 12, y - 12 + weaveShift, 12, 2, "#fff0f8");
    px(ctx, x - 12, y - 7 + weaveShift, 12, 2, "#c792ff");
    box(ctx, x + 6, y - 14, 10, 10, "#bf8a5e");
    px(ctx, x + 8, y - 12, 6, 6, "#3b271a");
    px(ctx, x + 10, y - 10, 2, 2, tick % 4 < 2 ? "#ffd166" : "#ffffff");
    box(ctx, x + 6, y - 2, 11, 6, "#7ec8ff");
    box(ctx, x + 8, y - 6, 9, 5, "#ff9ed2");
  }
  function drawCookingHearth(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 24, 5);
    box(ctx, x - 20, y - 14, 24, 19, "#8c4a3e");
    px(ctx, x - 18, y - 12, 20, 3, "#b56353");
    px(ctx, x - 18, y - 5, 20, 1, "#5e2e26");
    box(ctx, x - 14, y - 5, 12, 9, "#1c1218");
    px(ctx, x - 12, y - 2, 8, 5, tick % 6 < 3 ? "#ff7b33" : "#ffd166");
    box(ctx, x - 15, y - 22, 14, 9, "#c77238");
    px(ctx, x - 13, y - 21, 10, 3, "#f2a15e");
    px(ctx, x - 13, y - 23, 10, 2, "#ffe394");
    const st = tick % 10;
    px(ctx, x - 11, y - 26 - Math.floor(st / 2), 3, 3, "rgba(255, 250, 235, 0.72)");
    if (isActive || tick % 4 < 2) {
      px(ctx, x - 6, y - 29 - Math.floor((st + 5) % 10 / 2), 3, 3, "rgba(255, 240, 210, 0.55)");
    }
    box(ctx, x + 4, y - 10, 18, 14, "#875938");
    px(ctx, x + 6, y - 9, 14, 3, "#bf8758");
    box(ctx, x + 8, y - 14, 10, 5, "#f2c95c");
    px(ctx, x + 11, y - 13, 4, 2, "#ff6b9d");
  }
  function drawBrewingPavilion(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 25, 5);
    box(ctx, x - 24, y - 26, 48, 6, "#1f5e59");
    box(ctx, x - 19, y - 31, 38, 6, "#2d827a");
    box(ctx, x - 12, y - 34, 24, 4, "#45ad9f");
    px(ctx, x - 26, y - 23, 52, 2, "#7ce8d0");
    box(ctx, x - 19, y - 21, 4, 24, "#5e3c24");
    box(ctx, x + 15, y - 21, 4, 24, "#5e3c24");
    box(ctx, x - 16, y - 8, 32, 11, "#784e32");
    px(ctx, x - 14, y - 7, 28, 3, "#a8744f");
    box(ctx, x - 9, y - 16, 12, 9, "#d9a43b");
    px(ctx, x - 7, y - 15, 8, 3, "#ffe394");
    px(ctx, x + 3, y - 14, 3, 2, "#d9a43b");
    box(ctx, x + 7, y - 12, 5, 5, "#e8f7ff");
    px(ctx, x + 8, y - 11, 3, 2, "#7ce8d0");
    const steamY = tick % 8;
    px(ctx, x - 4, y - 20 - Math.floor(steamY / 2), 2, 3, "rgba(124, 232, 208, 0.78)");
    if (isActive) {
      px(ctx, x + 2, y - 19 - Math.floor((steamY + 4) % 8 / 2), 2, 2, "#ffffff");
    }
    box(ctx, x - 15, y - 20, 5, 6, tick % 8 < 4 ? "#ff8a5b" : "#ffd166");
  }
  function drawAlchemyCauldron(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 24, 5);
    box(ctx, x - 22, y - 3, 44, 8, "#4a436b");
    px(ctx, x - 20, y - 2, 40, 2, "#6c6399");
    box(ctx, x - 21, y - 26, 16, 23, "#5c3c24");
    px(ctx, x - 19, y - 24, 12, 19, "#2b1e38");
    px(ctx, x - 18, y - 22, 3, 5, "#ff5c8a");
    px(ctx, x - 13, y - 22, 3, 5, "#7efce0");
    px(ctx, x - 18, y - 14, 3, 5, "#ffd166");
    px(ctx, x - 13, y - 14, 3, 5, "#b48cff");
    box(ctx, x - 2, y - 16, 20, 14, "#2a2e45");
    px(ctx, x, y - 14, 16, 10, "#3e4466");
    box(ctx, x - 4, y - 18, 24, 4, "#545c85");
    const brewColor = tick % 6 < 3 ? "#7ee081" : "#b48cff";
    px(ctx, x, y - 17, 16, 3, brewColor);
    const b1 = tick % 8;
    const b2 = (tick + 4) % 8;
    px(ctx, x + 4, y - 21 - b1, 3, 3, "#b8ffb8");
    px(ctx, x + 11, y - 20 - b2, 2, 2, isActive ? "#ffffff" : "#d5a8ff");
  }
  function drawEnhancingAltar(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 24, 5);
    box(ctx, x - 22, y - 4, 44, 9, "#2e2545");
    box(ctx, x - 16, y - 10, 32, 7, "#433566");
    box(ctx, x - 10, y - 16, 20, 7, "#5a478a");
    px(ctx, x - 14, y - 9, 28, 1, "#ffd166");
    px(ctx, x - 8, y - 15, 16, 1, "#7efce0");
    if (isActive) {
      px(ctx, x - 5, y - 42, 10, 26, "rgba(126, 252, 224, 0.18)");
      px(ctx, x - 2, y - 44, 4, 28, "rgba(255, 255, 255, 0.28)");
    }
    const floatY = Math.round(Math.sin(tick * 0.25) * 2);
    box(ctx, x - 6, y - 32 + floatY, 12, 12, "#4ec4b6");
    px(ctx, x - 4, y - 34 + floatY, 8, 16, "#7efce0");
    px(ctx, x - 2, y - 32 + floatY, 4, 10, "#d9fff6");
    px(ctx, x - 1, y - 30 + floatY, 2, 4, "#ffffff");
    const ox1 = x + Math.round(Math.cos(tick * 0.3) * 15);
    const oy1 = y - 24 + Math.round(Math.sin(tick * 0.3) * 5);
    const ox2 = x - Math.round(Math.cos(tick * 0.3) * 15);
    const oy2 = y - 24 - Math.round(Math.sin(tick * 0.3) * 5);
    px(ctx, ox1, oy1, 3, 3, "#ffd166");
    px(ctx, ox2, oy2, 3, 3, "#7efce0");
  }
  function drawLabyrinthGate(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 4, 24, 5);
    box(ctx, x - 22, y - 34, 44, 38, "#4a426e");
    box(ctx, x - 24, y - 38, 48, 8, "#61578f");
    box(ctx, x - 18, y - 42, 36, 5, "#786cad");
    px(ctx, x - 20, y - 22, 9, 1, "#2b2542");
    px(ctx, x + 11, y - 16, 9, 1, "#2b2542");
    px(ctx, x - 20, y - 36, 6, 3, "#3b8259");
    px(ctx, x + 14, y - 37, 5, 3, "#3b8259");
    box(ctx, x - 4, y - 38, 8, 7, tick % 8 < 4 ? "#c792ff" : "#9ee8ff");
    box(ctx, x - 11, y - 28, 22, 30, "#160f30");
    px(ctx, x - 9, y - 26, 18, 26, "#2a1c5c");
    const swirl = tick % 8;
    px(ctx, x - 6, y - 22, 12, 19, swirl < 4 ? "#5230a1" : "#6b40c9");
    px(ctx, x - 3, y - 18, 6, 10, swirl % 4 < 2 ? "#c792ff" : "#9c6bf5");
    const rx = x + Math.round(Math.cos(tick * 0.38) * 5);
    const ry = y - 14 + Math.round(Math.sin(tick * 0.38) * 6);
    px(ctx, rx, ry, 2, 2, "#f0e2ff");
    const fl = tick % 4;
    drawTorch(ctx, x - 18, y - 18, fl, isActive);
    drawTorch(ctx, x + 15, y - 18, (fl + 2) % 4, isActive);
  }
  function drawTorch(ctx, x, y, frame, bright) {
    px(ctx, x, y, 3, 7, "#4a3525");
    px(ctx, x - 2, y - 4, 7, 5, bright ? "rgba(255, 180, 66, 0.35)" : "rgba(255, 160, 66, 0.2)");
    px(ctx, x, y - 4, 3, 4, frame < 2 ? "#ff8c42" : "#ffd166");
    px(ctx, x + frame % 2, y - 6, 2, 2, "#fff5cc");
  }
  function drawCombatArena(ctx, x, y, tick, isActive, monsterName) {
    box(ctx, x - 34, y - 2, 68, 12, "#241830");
    box(ctx, x - 28, y - 6, 56, 7, "#3a264f");
    px(ctx, x - 24, y - 5, 48, 2, "#5c3c7a");
    const px0 = x + 6;
    box(ctx, px0 - 18, y - 38, 36, 34, "#36214a");
    px(ctx, px0 - 16, y - 44, 5, 8, "#6b3f91");
    px(ctx, px0 + 11, y - 44, 5, 8, "#6b3f91");
    px(ctx, px0 - 3, y - 46, 6, 8, "#a855f7");
    box(ctx, px0 - 11, y - 34, 22, 28, "#210b30");
    const rp = tick % 6;
    px(ctx, px0 - 9, y - 32, 18, 24, rp < 3 ? "#581c87" : "#701a75");
    px(ctx, px0 - 6, y - 28, 12, 16, rp % 3 === 0 ? "#c026d3" : "#9333ea");
    px(ctx, px0 - 3, y - 24, 6, 8, "#f472b6");
    const lower = (monsterName ?? "").toLowerCase();
    const isSlime = /slime|史莱姆|ooze/.test(lower);
    const isGolem = /golem|傀儡|石像|bear/.test(lower);
    const isConstellation = /constellation|星|神殿|eye|眼球/.test(lower);
    const mBob = tick % 8 < 4 ? 0 : -1;
    const mx = x - 12;
    const my = y - 6 + mBob;
    shadowOval(ctx, mx, y - 1, 12, 3);
    if (isSlime) {
      box(ctx, mx - 10, my - 12, 20, 12, "#34d399");
      px(ctx, mx - 7, my - 10, 6, 4, "#a7f3d0");
      px(ctx, mx - 4, my - 7, 2, 2, OUTLINE);
      px(ctx, mx + 2, my - 7, 2, 2, OUTLINE);
    } else if (isGolem) {
      box(ctx, mx - 10, my - 20, 20, 18, "#64748b");
      px(ctx, mx - 8, my - 18, 16, 6, "#94a3b8");
      px(ctx, mx - 5, my - 15, 3, 2, "#ffd166");
      px(ctx, mx + 2, my - 15, 3, 2, "#ffd166");
    } else if (isConstellation) {
      box(ctx, mx - 9, my - 24, 18, 18, "#3b2d7a");
      px(ctx, mx - 6, my - 21, 12, 12, "#6366f1");
      px(ctx, mx - 3, my - 18, 6, 6, "#ffd166");
      px(ctx, mx - 1, my - 16, 2, 2, "#ffffff");
    } else {
      px(ctx, mx - 16, my - 22, 7, 10, "#6b1d45");
      px(ctx, mx + 9, my - 22, 7, 10, "#6b1d45");
      box(ctx, mx - 9, my - 18, 18, 16, "#8f244d");
      px(ctx, mx - 5, my - 13, 10, 9, "#d97757");
      box(ctx, mx - 8, my - 27, 16, 11, "#b32d5e");
      px(ctx, mx - 10, my - 31, 3, 5, "#ffd166");
      px(ctx, mx + 7, my - 31, 3, 5, "#ffd166");
      const eye = tick % 8 < 4 ? "#ffd166" : "#ff3b6b";
      px(ctx, mx - 5, my - 23, 3, 2, eye);
      px(ctx, mx + 2, my - 23, 3, 2, eye);
    }
    if (isActive) {
      const sp = tick % 6;
      if (sp < 3) {
        px(ctx, mx - 12 + sp * 5, my - 24 + sp * 4, 10, 2, "#ffffff");
        px(ctx, mx - 13 + sp * 5, my - 23 + sp * 4, 8, 2, "#ff6b9d");
      } else {
        px(ctx, mx - 8, my - 16, 16, 2, "#c792ff");
        px(ctx, mx - 2, my - 22, 4, 14, "#ffd166");
      }
    }
  }
  function drawGalacticMarket(ctx, x, y, tick, isActive) {
    shadowOval(ctx, x, y + 6, 32, 6);
    box(ctx, x - 26, y - 24, 4, 27, "#633f26");
    box(ctx, x + 22, y - 24, 4, 27, "#633f26");
    box(ctx, x - 4, y - 21, 8, 8, "#ffe0bd");
    box(ctx, x - 6, y - 24, 12, 4, "#5894e8");
    box(ctx, x - 6, y - 14, 12, 8, "#4b3b8c");
    box(ctx, x - 28, y - 9, 56, 13, "#875938");
    px(ctx, x - 26, y - 8, 52, 3, "#c28a5d");
    box(ctx, x - 21, y - 13, 9, 5, "#f5c96b");
    px(ctx, x - 19, y - 15, 5, 2, "#fff2b2");
    box(ctx, x + 8, y - 13, 5, 5, "#7efce0");
    box(ctx, x + 15, y - 13, 5, 5, "#ff6b9d");
    if (tick % 6 < 3 || isActive) {
      px(ctx, x - 18, y - 17, 2, 2, "#ffffff");
      px(ctx, x + 10, y - 16, 2, 2, "#ffffff");
    }
    for (let i = 0; i < 10; i++) {
      const c = i % 2 === 0 ? "#d94862" : "#f5d78e";
      px(ctx, x - 30 + i * 6, y - 32, 6, 9, c);
      px(ctx, x - 30 + i * 6, y - 23, 6, 3, i % 2 === 0 ? "#9c2d42" : "#c9a659");
    }
    px(ctx, x - 31, y - 33, 62, 1, OUTLINE);
    box(ctx, x - 22, y - 21, 4, 5, tick % 8 < 4 ? "#ffd166" : "#ffab40");
    box(ctx, x + 27, y - 6, 10, 9, "#9c6b46");
    box(ctx, x - 37, y - 5, 9, 8, "#875938");
  }
  function drawActiveZoneAura(ctx, zone, bob, tick) {
    const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    const b = ZONE_BUILDINGS[zone] ?? PLAZA_HUB;
    const x = b.x;
    const y = b.y + bob;
    const pulse = tick % 10 < 5 ? 2 : 0;
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(x - 32 - pulse) + 0.5,
      Math.round(y - 8) + 0.5,
      64 + pulse * 2,
      18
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
      armSwing = wf === 1 ? 2 : wf === 3 ? -2 : 0;
    } else if (adv.zone === "idle") {
      bodyBob = adv.tick % 12 < 6 ? 0 : -1;
    } else {
      bodyBob = adv.tick % 6 < 3 ? -1 : 0;
      armSwing = adv.tick % 6 < 3 ? -2 : 1;
    }
    const y = Math.round(adv.y) + bob + bodyBob;
    shadowOval(ctx, x, Math.round(adv.y) + bob + 2, 7, 2);
    box(ctx, x - 5, y - 4 + leftLegY, 4, 5, "#1e2c59");
    box(ctx, x + 1, y - 4 + rightLegY, 4, 5, "#1e2c59");
    box(ctx, x - 6 * dir - (dir === -1 ? 3 : 0), y - 13, 4, 9, "#27386b");
    box(ctx, x - 5, y - 14, 10, 10, meta.accent);
    px(ctx, x - 4, y - 8, 8, 2, "#f5c96b");
    px(ctx, x - 1, y - 8, 2, 2, "#fff3b0");
    box(ctx, x - 4, y - 21, 8, 7, "#ffe0bd");
    const eyeX = dir === 1 ? x + 1 : x - 2;
    px(ctx, eyeX, y - 18, 1, 2, OUTLINE);
    box(ctx, x - 6, y - 23, 12, 3, "#2d458a");
    box(ctx, x - 4, y - 26, 8, 4, "#3d5db3");
    px(ctx, x - 1, y - 27, 3, 2, "#ffd166");
    if (!adv.moving) {
      drawActionToolAndEffect(ctx, x, y, dir, adv.zone, adv.tick, armSwing);
    } else {
      px(ctx, x + 4 * dir, y - 10 + armSwing, 2, 3, "#ffe0bd");
    }
  }
  function drawActionToolAndEffect(ctx, x, y, dir, zone, tick, armSwing) {
    const phase = tick % 6;
    switch (zone) {
      case "milking": {
        px(ctx, x + 4 * dir, y - 9 + (phase < 3 ? 0 : 1), 4, 2, "#ffe0bd");
        if (phase < 3) {
          px(ctx, x + 8 * dir, y - 8, 2, 3, "#ffffff");
          px(ctx, x + 10 * dir, y - 5, 2, 2, "#8ad4ff");
        }
        break;
      }
      case "foraging": {
        box(ctx, x + 4 * dir - (dir < 0 ? 4 : 0), y - 10 + (phase < 3 ? 0 : 1), 6, 5, "#b88346");
        px(ctx, x + 6 * dir, y - 12, 2, 2, phase < 3 ? "#9ef58c" : "#ff9ec4");
        break;
      }
      case "woodcutting": {
        const up = phase < 3;
        const ax = x + (up ? 5 : 8) * dir;
        const ay = y - (up ? 20 : 12);
        px(ctx, ax, ay, 2, 8, "#9c6b46");
        px(ctx, ax + dir, ay, 4, 4, "#9ee8ff");
        if (!up) {
          px(ctx, x + 12 * dir, y - 10, 2, 2, "#d4a36a");
          px(ctx, x + 10 * dir, y - 15, 2, 2, "#5be095");
        }
        break;
      }
      case "cheesesmithing": {
        const strike = phase >= 3;
        const hx = x + 5 * dir;
        const hy = y - (strike ? 12 : 21);
        px(ctx, hx, hy, 2, 7, "#9c6b46");
        box(ctx, hx - 2, hy - 2, 6, 4, "#b0bede");
        if (strike) {
          px(ctx, x + 9 * dir, y - 9, 2, 2, "#ffd166");
          px(ctx, x + 12 * dir, y - 13, 2, 2, "#ff8c42");
        }
        break;
      }
      case "crafting": {
        px(ctx, x + 5 * dir, y - 13 + (phase < 3 ? -1 : 1), 2, 6, "#c7d6f5");
        px(ctx, x + 7 * dir, y - 12, 2, 2, phase < 3 ? "#ffd166" : "#7efce0");
        break;
      }
      case "tailoring": {
        px(ctx, x + 5 * dir, y - 14 + (phase < 3 ? -2 : 1), 2, 5, "#ffffff");
        px(ctx, x + 7 * dir, y - 12, 4, 1, "#ff9ed2");
        px(ctx, x + 9 * dir, y - 11 + phase % 3, 2, 1, "#fff0f8");
        break;
      }
      case "cooking": {
        px(ctx, x + 5 * dir, y - 15 + (phase < 3 ? 0 : 2), 2, 7, "#bf8758");
        px(ctx, x + 6 * dir, y - 8, 3, 2, "#ff8a5b");
        if (phase < 3) px(ctx, x + 8 * dir, y - 15, 2, 2, "#ffe394");
        break;
      }
      case "brewing": {
        box(ctx, x + 4 * dir - (dir < 0 ? 4 : 0), y - 13, 6, 5, "#d9a43b");
        if (phase < 4) {
          px(ctx, x + 9 * dir, y - 10, 2, 5, "#7ce8d0");
        }
        break;
      }
      case "alchemy": {
        box(ctx, x + 5 * dir - (dir < 0 ? 3 : 0), y - 15 + (phase < 3 ? -1 : 1), 5, 6, "#b48cff");
        px(ctx, x + 7 * dir, y - 18, 2, 2, "#7ee081");
        break;
      }
      case "enhancing": {
        px(ctx, x + 5 * dir, y - 18, 2, 9, "#ffd166");
        px(ctx, x + 5 * dir, y - 20, 3, 3, phase < 3 ? "#7efce0" : "#ffffff");
        px(ctx, x + 9 * dir, y - 19 + phase % 3, 2, 2, "#ffd166");
        break;
      }
      case "labyrinth": {
        const tx = x + 5 * dir;
        px(ctx, tx, y - 17, 2, 8, "#6b452f");
        px(ctx, tx, y - 20, 3, 3, phase < 3 ? "#ffd166" : "#ff8c42");
        px(ctx, x - 8 * dir, y - 16 - phase % 3, 2, 2, "#c792ff");
        break;
      }
      case "combat": {
        const slash = phase < 3;
        px(ctx, x + 5 * dir, y - 17 + armSwing, 2, 10, "#e2e8f0");
        px(ctx, x + 4 * dir, y - 10 + armSwing, 4, 2, "#ffd166");
        if (slash) {
          px(ctx, x + 9 * dir, y - 20, 4, 2, "#ffffff");
          px(ctx, x + 11 * dir, y - 16, 3, 6, "#ff6b9d");
          px(ctx, x + 9 * dir, y - 10, 4, 2, "#c792ff");
        }
        break;
      }
      case "market": {
        const coinY = y - 19 - (phase < 3 ? phase * 2 : (5 - phase) * 2);
        px(ctx, x + 5 * dir, coinY, 3, 3, "#ffd166");
        if (phase === 2) px(ctx, x + 6 * dir, coinY - 2, 1, 1, "#ffffff");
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
  function toScreen(vx, vy, t) {
    return {
      x: Math.round(t.offsetX + vx / VIRTUAL_WIDTH * t.destW),
      y: Math.round(t.offsetY + vy / VIRTUAL_HEIGHT * t.destH)
    };
  }
  function drawCrispOutlinedText(ctx, text, x, y, fill, outlineWidth) {
    ctx.lineJoin = "round";
    ctx.lineWidth = outlineWidth;
    ctx.strokeStyle = "#070914";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }
  function drawCrispZoneLabels(ctx, t, activeZone, hoveredZone, bob) {
    const uiScale = Math.max(0.85, Math.min(2.2, t.destH / 720));
    const fontSize = Math.round(11.5 * uiScale);
    const padX = Math.round(6 * uiScale);
    const boxH = Math.round(18 * uiScale);
    const borderW = Math.max(1, Math.round(1.5 * uiScale));
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const z of ISLAND_ZONES) {
      const b = ZONE_BUILDINGS[z.id];
      const pt = toScreen(b.x, b.y + bob + 20, t);
      const isActive = activeZone === z.id;
      const isHovered = hoveredZone === z.id;
      const label = z.labelCn;
      const textW = Math.ceil(ctx.measureText(label).width);
      const boxW = textW + padX * 2;
      const bx = Math.round(pt.x - boxW / 2);
      const by = Math.round(pt.y - boxH / 2);
      ctx.fillStyle = isActive || isHovered ? "rgba(13, 17, 34, 0.94)" : "rgba(9, 12, 24, 0.78)";
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = isHovered ? "#ffffff" : isActive ? z.accent : "rgba(94, 112, 168, 0.55)";
      ctx.lineWidth = isActive || isHovered ? borderW : 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
      ctx.fillStyle = isHovered ? "#ffffff" : isActive ? z.accent : "#cbd6f5";
      ctx.fillText(label, pt.x, pt.y + 0.5);
    }
  }
  function drawCrispMonsterPlate(ctx, t, state, bob) {
    if (state.zone !== "combat" || !state.monsterName) return;
    const uiScale = Math.max(0.85, Math.min(2.2, t.destH / 720));
    const fontSize = Math.round(12 * uiScale);
    const b = ZONE_BUILDINGS.combat;
    const pt = toScreen(b.x + 6, b.y + bob - 44, t);
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = `\u2694 ${state.monsterName}`;
    const padX = Math.round(8 * uiScale);
    const boxH = Math.round(20 * uiScale);
    const boxW = Math.ceil(ctx.measureText(label).width) + padX * 2;
    const bx = Math.round(pt.x - boxW / 2);
    const by = Math.round(pt.y - boxH / 2);
    ctx.fillStyle = "rgba(28, 10, 26, 0.92)";
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = "#ff6b9d";
    ctx.lineWidth = Math.max(1, Math.round(1.5 * uiScale));
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
    ctx.fillStyle = "#ffd6e5";
    ctx.fillText(label, pt.x, pt.y + 0.5);
  }
  function drawCrispFloatingTexts(ctx, t, items) {
    if (items.length === 0) return;
    const uiScale = Math.max(0.9, Math.min(2.2, t.destH / 720));
    const fontSize = Math.round(14 * uiScale);
    const outlineW = Math.max(2, Math.round(3.2 * uiScale));
    ctx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, "Microsoft YaHei", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const item of items) {
      const pt = toScreen(item.x, item.y, t);
      const alpha = item.age > item.maxAge - 5 ? Math.max(0.18, (item.maxAge - item.age) / 5) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawCrispOutlinedText(ctx, item.text, pt.x, pt.y, item.color, outlineW);
      ctx.restore();
    }
  }
  function drawCrispZoneTooltip(ctx, t, hoveredZone, state, bob) {
    const uiScale = Math.max(0.9, Math.min(2.2, t.destH / 720));
    const meta = ZONE_MAP[hoveredZone];
    const b = ZONE_BUILDINGS[hoveredZone];
    const isCurrent = state.zone === hoveredZone;
    const pct = Math.round(state.progress * 100);
    const line1 = `${meta.labelCn} \xB7 ${meta.labelEn}`;
    const line2 = isCurrent ? `${state.actionName} (${pct}%)` : "\u70B9\u51FB\u9884\u89C8\u6B64\u533A\u57DF / Click to preview";
    const f1 = Math.round(13 * uiScale);
    const f2 = Math.round(11 * uiScale);
    ctx.font = `700 ${f1}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
    const w1 = ctx.measureText(line1).width;
    ctx.font = `600 ${f2}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
    const w2 = ctx.measureText(line2).width;
    const padX = Math.round(12 * uiScale);
    const boxW = Math.ceil(Math.max(w1, w2)) + padX * 2;
    const boxH = Math.round(42 * uiScale);
    const anchor = toScreen(b.x, b.y + bob - 48, t);
    const margin = Math.round(10 * uiScale);
    const bx = Math.max(
      t.offsetX + margin,
      Math.min(t.offsetX + t.destW - boxW - margin, Math.round(anchor.x - boxW / 2))
    );
    const by = Math.max(
      t.offsetY + Math.round(52 * uiScale),
      Math.min(t.offsetY + t.destH - boxH - Math.round(60 * uiScale), Math.round(anchor.y - boxH))
    );
    ctx.fillStyle = "rgba(11, 14, 28, 0.96)";
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = meta.accent;
    ctx.lineWidth = Math.max(1.5, Math.round(2 * uiScale));
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${f1}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
    ctx.fillStyle = meta.accent;
    ctx.fillText(line1, bx + boxW / 2, by + Math.round(14 * uiScale));
    ctx.font = `600 ${f2}px "Microsoft YaHei", "PingFang SC", system-ui, monospace`;
    ctx.fillStyle = isCurrent ? "#ffffff" : "#b8c7eb";
    ctx.fillText(line2, bx + boxW / 2, by + Math.round(30 * uiScale));
  }
  function drawCrispActionHud(ctx, t, state) {
    const uiScale = Math.max(0.85, Math.min(2, t.destH / 720));
    const active = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
    const pct = Math.round(state.progress * 100);
    const countSuffix = state.currentCount !== null ? state.maxCount !== null && state.maxCount > 0 ? ` [${state.currentCount}/${state.maxCount}]` : ` [\xD7${state.currentCount}]` : "";
    const monsterSuffix = state.zone === "combat" && state.monsterName && !state.actionName.includes(state.monsterName) ? ` \xB7 ${state.monsterName}` : "";
    const title = `${active.labelCn} \xB7 ${state.actionName}${monsterSuffix}${countSuffix}`;
    const barW = Math.min(Math.round(t.destW * 0.62), Math.round(460 * uiScale));
    const barH = Math.round(10 * uiScale);
    const panelW = barW + Math.round(28 * uiScale);
    const panelH = Math.round(42 * uiScale);
    const px0 = Math.round(t.offsetX + (t.destW - panelW) / 2);
    const py0 = Math.round(t.offsetY + t.destH - panelH - Math.round(12 * uiScale));
    ctx.fillStyle = "rgba(10, 13, 26, 0.90)";
    ctx.fillRect(px0, py0, panelW, panelH);
    ctx.strokeStyle = "#3d4b80";
    ctx.lineWidth = Math.max(1.5, Math.round(2 * uiScale));
    ctx.strokeRect(px0 + 0.5, py0 + 0.5, panelW - 1, panelH - 1);
    const fontSize = Math.round(12 * uiScale);
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", "PingFang SC", ui-monospace, monospace`;
    ctx.textBaseline = "middle";
    const barX = px0 + Math.round(14 * uiScale);
    const textY = py0 + Math.round(14 * uiScale);
    ctx.textAlign = "left";
    ctx.fillStyle = "#e6ecff";
    ctx.fillText(title, barX, textY, barW - Math.round(44 * uiScale));
    ctx.textAlign = "right";
    ctx.fillStyle = active.accent;
    ctx.fillText(`${pct}%`, barX + barW, textY);
    const barY = py0 + Math.round(25 * uiScale);
    ctx.fillStyle = "#070914";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = "#263056";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);
    const fillW = Math.round((barW - 2) * Math.max(0, Math.min(1, state.progress)));
    if (fillW > 0) {
      ctx.fillStyle = active.accent;
      ctx.fillRect(barX + 1, barY + 1, fillW, barH - 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      ctx.fillRect(barX + 1, barY + 1, fillW, Math.max(1, Math.round((barH - 2) * 0.35)));
    }
  }

  // src/world/island-engine.ts
  var WALK_SPEED_PX_PER_TICK = 7.5;
  var COMBAT_DAMAGE_SAMPLES = ["-184", "-246", "-312", "CRIT 520!"];
  var ACTIVE_ZONES_BY_Y = [
    ...ISLAND_ZONES.map((z) => z.id)
  ].sort((a, b) => ZONE_BUILDINGS[a].y - ZONE_BUILDINGS[b].y);
  var IslandDioramaEngine = class {
    canvas = null;
    ctx = null;
    pixelCanvas = null;
    pixelCtx = null;
    resizeObserver = null;
    transform = {
      offsetX: 0,
      offsetY: 0,
      destW: VIRTUAL_WIDTH,
      destH: VIRTUAL_HEIGHT,
      scale: 1,
      dpr: 1
    };
    state = { ...INITIAL_MIRROR_STATE };
    fps;
    running = false;
    rafId = null;
    lastFrameTime = 0;
    tick = 0;
    stars = createStarfield(140);
    floatingText = new FloatingTextManager(16);
    particles = [];
    // Adventurer navigation & animation state
    currentZone = "idle";
    advPos = { x: PLAZA_HUB.x, y: PLAZA_HUB.y };
    advPath = [];
    advFacing = "right";
    advMoving = false;
    walkFrame = 0;
    lastProgressChangeAt = 0;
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
    handleWindowResize = () => {
      this.syncDisplayCanvasSize();
      if (!this.running) {
        this.renderFrame();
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
      this.ctx = canvas.getContext("2d");
      if (typeof document !== "undefined") {
        this.pixelCanvas = document.createElement("canvas");
        this.pixelCanvas.width = VIRTUAL_WIDTH;
        this.pixelCanvas.height = VIRTUAL_HEIGHT;
        this.pixelCtx = this.pixelCanvas.getContext("2d");
        if (this.pixelCtx) {
          this.pixelCtx.imageSmoothingEnabled = false;
        }
      }
      this.syncDisplayCanvasSize();
      this.canvas.addEventListener("pointermove", this.handlePointerMove);
      this.canvas.addEventListener("pointerleave", this.handlePointerLeave);
      this.canvas.addEventListener("click", this.handleClick);
      if (typeof window !== "undefined") {
        window.addEventListener("resize", this.handleWindowResize);
      }
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => {
          this.syncDisplayCanvasSize();
          if (!this.running) {
            this.renderFrame();
          }
        });
        this.resizeObserver.observe(canvas);
      }
      this.renderFrame();
    }
    setZoneClickHandler(handler) {
      this.zoneClickHandler = handler;
    }
    setState(state) {
      const prevState = this.state;
      const prevZone = this.currentZone;
      this.state = state;
      const progressChanged = Math.abs(state.progress - prevState.progress) > 4e-3 || state.currentCount !== null && state.currentCount !== prevState.currentCount;
      if (progressChanged && state.zone !== "idle") {
        this.lastProgressChangeAt = Date.now();
      }
      if (state.zone !== prevZone) {
        this.currentZone = state.zone;
        this.advPath = computePathFromPoint(this.advPos, prevZone, state.zone);
        this.advMoving = this.advPath.length > 0;
      } else if (state.zone !== "idle" && !this.advMoving && (state.completionCount > prevState.completionCount || detectActionCompletion(prevState, state))) {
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
      this.syncDisplayCanvasSize();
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
      this.pixelCanvas = null;
      this.pixelCtx = null;
      this.particles = [];
      this.floatingText.clear();
    }
    detachCanvasListeners() {
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", this.handleWindowResize);
      }
      if (!this.canvas) return;
      this.canvas.removeEventListener("pointermove", this.handlePointerMove);
      this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
      this.canvas.removeEventListener("click", this.handleClick);
      this.canvas.style.cursor = "";
    }
    syncDisplayCanvasSize() {
      if (!this.canvas) return;
      const dpr = typeof window !== "undefined" && Number.isFinite(window.devicePixelRatio) ? Math.min(3, Math.max(1, window.devicePixelRatio)) : 1;
      const rect = this.canvas.getBoundingClientRect();
      const cssW = rect.width > 0 ? rect.width : VIRTUAL_WIDTH;
      const cssH = rect.height > 0 ? rect.height : VIRTUAL_HEIGHT;
      const backingW = Math.max(VIRTUAL_WIDTH, Math.round(cssW * dpr));
      const backingH = Math.max(VIRTUAL_HEIGHT, Math.round(cssH * dpr));
      if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
        this.canvas.width = backingW;
        this.canvas.height = backingH;
      }
      const rawScale = Math.min(backingW / VIRTUAL_WIDTH, backingH / VIRTUAL_HEIGHT);
      const nearestInt = Math.round(rawScale);
      const scale = rawScale >= 1 && Math.abs(rawScale - nearestInt) < 0.03 ? nearestInt : rawScale;
      const destW = Math.round(VIRTUAL_WIDTH * scale);
      const destH = Math.round(VIRTUAL_HEIGHT * scale);
      const offsetX = Math.floor((backingW - destW) / 2);
      const offsetY = Math.floor((backingH - destH) / 2);
      this.transform = { offsetX, offsetY, destW, destH, scale, dpr };
      if (this.ctx) {
        this.ctx.imageSmoothingEnabled = false;
      }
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
     * Maps viewport client coordinates into virtual 640x360 pixel coordinates.
     */
    clientToVirtual(clientX, clientY) {
      if (!this.canvas) return null;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const backingX = (clientX - rect.left) / rect.width * this.canvas.width;
      const backingY = (clientY - rect.top) / rect.height * this.canvas.height;
      const { offsetX, offsetY, destW, destH } = this.transform;
      const localX = backingX - offsetX;
      const localY = backingY - offsetY;
      if (localX < 0 || localY < 0 || localX > destW || localY > destH) {
        return null;
      }
      return {
        x: localX / destW * VIRTUAL_WIDTH,
        y: localY / destH * VIRTUAL_HEIGHT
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
      return Math.round(Math.sin(this.tick * 0.11) * 1.5);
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
      const activelyProgressing = this.state.zone !== "idle" && Date.now() - this.lastProgressChangeAt < 4e3;
      if (!this.advMoving && this.state.zone !== "idle") {
        this.emitAmbientActionParticles(this.state.zone);
        if (this.state.zone === "combat" && activelyProgressing && this.tick % 16 === 6) {
          const dmg = COMBAT_DAMAGE_SAMPLES[this.damageIdx % COMBAT_DAMAGE_SAMPLES.length];
          this.damageIdx += 1;
          const b = ZONE_BUILDINGS.combat;
          this.floatingText.spawn(
            dmg,
            b.x - 10 + (this.damageIdx % 3 - 1) * 10,
            b.y - 32,
            dmg.startsWith("CRIT") ? "#ffd166" : "#ff6b9d",
            16,
            -1.1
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
      const originX = this.advPos.x + dir * 10;
      const originY = this.advPos.y - 13;
      this.spawnParticle({
        x: originX,
        y: originY,
        vx: dir * (0.5 + this.tick % 3 * 0.3),
        vy: -1.1 - this.tick % 2 * 0.4,
        color: this.tick % 8 === 0 ? spec.primaryColor : spec.secondaryColor,
        size: 2,
        age: 0,
        maxAge: 11
      });
    }
    emitActionCompletionBurst(state) {
      const spec = getActionAnimation(state.zone);
      const bx = this.advPos.x;
      const by = this.advPos.y - 26;
      const xpEntry = state.recentXp[0];
      const xpText = xpEntry && xpEntry.amount > 0 ? `+${Math.round(xpEntry.amount)} XP` : spec.defaultXpLabel;
      const lootEntry = state.recentLoot[0];
      const lootText = lootEntry ? `+${lootEntry.amount} ${lootEntry.item}` : spec.defaultLootLabel;
      this.floatingText.spawn(xpText, bx, by, spec.primaryColor, 22, -0.95);
      if (lootText) {
        this.floatingText.spawn(lootText, bx, by - 12, "#ffd166", 24, -0.85);
      }
      const offsets = [
        [-1.4, -1.5],
        [1.4, -1.5],
        [-0.8, -2],
        [0.8, -2],
        [0, -2.3]
      ];
      for (const [vx, vy] of offsets) {
        this.spawnParticle({
          x: bx,
          y: by + 8,
          vx,
          vy,
          color: vx === 0 ? "#ffffff" : spec.primaryColor,
          size: 2,
          age: 0,
          maxAge: 13
        });
      }
    }
    spawnParticle(p) {
      this.particles.push(p);
      if (this.particles.length > 64) {
        this.particles.splice(0, this.particles.length - 64);
      }
    }
    stepParticles() {
      const next = [];
      for (const p of this.particles) {
        p.age += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        if (p.age < p.maxAge) {
          next.push(p);
        }
      }
      this.particles = next;
    }
    renderFrame() {
      const ctx = this.ctx;
      const pCtx = this.pixelCtx;
      const pCanvas = this.pixelCanvas;
      if (!ctx || !pCtx || !pCanvas || !this.canvas) return;
      pCtx.imageSmoothingEnabled = false;
      const bob = this.getBobOffset();
      drawCosmosBackdrop(pCtx, this.stars, this.tick);
      drawFloatingIslandTerrain(pCtx, bob, this.tick);
      drawActiveZoneAura(pCtx, this.state.zone, bob, this.tick);
      const advRender = {
        x: this.advPos.x,
        y: this.advPos.y,
        zone: this.state.zone,
        moving: this.advMoving,
        facing: this.advFacing,
        walkFrame: this.walkFrame,
        tick: this.tick
      };
      let drewAdventurer = false;
      for (const zone of ACTIVE_ZONES_BY_Y) {
        if (!drewAdventurer && this.advPos.y < ZONE_BUILDINGS[zone].y) {
          drawAdventurer(pCtx, advRender, bob);
          drewAdventurer = true;
        }
        drawZoneBuilding(
          pCtx,
          zone,
          bob,
          this.tick,
          this.state.zone === zone,
          zone === "combat" ? this.state.monsterName : null
        );
      }
      if (!drewAdventurer) {
        drawAdventurer(pCtx, advRender, bob);
      }
      drawParticles(pCtx, this.particles);
      ctx.fillStyle = "#060813";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        pCanvas,
        0,
        0,
        VIRTUAL_WIDTH,
        VIRTUAL_HEIGHT,
        this.transform.offsetX,
        this.transform.offsetY,
        this.transform.destW,
        this.transform.destH
      );
      drawCrispZoneLabels(ctx, this.transform, this.state.zone, this.hoveredZone, bob);
      drawCrispMonsterPlate(ctx, this.transform, this.state, bob);
      drawCrispFloatingTexts(ctx, this.transform, this.floatingText.getActive());
      if (this.hoveredZone) {
        drawCrispZoneTooltip(ctx, this.transform, this.hoveredZone, this.state, bob);
      }
      drawCrispActionHud(ctx, this.transform, this.state);
    }
  };

  // src/world/shell.ts
  var SHELL_STYLE_ID = "mwi-pw-shell-style";
  var TOGGLE_BTN_ID = "mwi-pw-toggle-btn";
  var OVERLAY_ID = "mwi-pw-overlay";
  var SHELL_CSS = (
    /* css */
    `
/* === MWI \xB7 Pixel World \u2014 Clean Panoramic World Toggle Shell === */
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
  background: #060813;
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.65);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-10px);
  transition: opacity 160ms ease, transform 160ms ease, height 180ms ease;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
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
  border-bottom: 3px solid #3d4b80;
}

.mwi-pw-hud {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 14px;
  background: rgba(13, 17, 34, 0.86);
  border-bottom: 2px solid #3d4b80;
  box-shadow: inset 0 -2px 0 0 #232b4d;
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
  padding: 3px 9px;
  background: rgba(9, 12, 24, 0.9);
  border: 2px solid #2b355e;
  font-size: 12px;
  color: #e6ecff;
  max-width: min(720px, 60vw);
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
  padding: 4px 10px;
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
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #060813;
  overflow: hidden;
}

.mwi-pw-canvas {
  width: 100%;
  height: 100%;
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
      const countInfo = state.currentCount !== null ? state.maxCount !== null && state.maxCount > 0 ? ` [${state.currentCount}/${state.maxCount}]` : ` [\xD7${state.currentCount}]` : "";
      const monsterInfo = state.zone === "combat" && state.monsterName && !state.actionName.includes(state.monsterName) ? ` \xB7 \u2694 ${state.monsterName}` : "";
      this.statusDotEl.style.backgroundColor = meta.accent;
      this.statusTextEl.textContent = `${state.characterName} \xB7 ${getZoneLabel(state.zone)} \xB7 ${state.actionName}${monsterInfo}${countInfo} (${pct}%)`;
    }
    syncHudControls() {
      if (this.modeBtnEl) {
        this.modeBtnEl.textContent = this.mode === "fullscreen" ? "\u6A21\u5F0F: \u5168\u5C4F / Full" : "\u6A21\u5F0F: \u534A\u5C4F / Half";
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
      statusText.textContent = "Adventurer \xB7 \u661F\u5149\u5E7F\u573A \xB7 Idle (0%)";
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
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close";
      closeBtn.textContent = "\u2715 \u5173\u95ED";
      closeBtn.title = "Close Pixel World (ESC)";
      closeBtn.addEventListener("click", () => this.close());
      rightGroup.append(modeBtn, closeBtn);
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
      this.engine.mount(canvas);
    }
  };

  // src/index.ts
  function bootstrap() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (window.__MWI_PIXEL_WORLD__) return;
    const storage = createStorageAdapter();
    const prefs = loadPreferences(storage);
    const mirror = new MwiStateMirror({ pollIntervalMs: 500 });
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
      }
    });
    shell.mount();
    mirror.subscribe((state) => {
      shell.updateState(state);
    });
    mirror.start();
    window.__MWI_PIXEL_WORLD__ = {
      version: true ? "0.3.0" : "0.3.0",
      openWorld: () => shell.openWorld(),
      closeWorld: () => shell.close(),
      toggleWorld: () => shell.toggleWorld(),
      setMode: (mode) => shell.setMode(mode),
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
