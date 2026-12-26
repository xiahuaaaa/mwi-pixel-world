// ==UserScript==
// @name         MWI · Pixel World
// @namespace    mwi-pixel-world
// @version      0.4.0
// @description  Milky Way Idle — Native WebGL2 Hi-Bit Boss Arena, WebP Atlas/IndexedDB Cache & Mini-Overworld Entry
// @match        https://www.milkywayidle.com/*
// @match        https://test.milkywayidle.com/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      *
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
    ],
    combatPlayerHp: [
      '[class*="CombatUnit_player"] [class*="HitpointsBar_"]',
      "[data-mwi-player-hp]"
    ],
    combatMonsterHp: [
      '[class*="CombatUnit_monster"] [class*="HitpointsBar_"]',
      "[data-mwi-boss-hp]"
    ],
    combatDamagePopup: [
      '[class*="CombatUnit_damage"]',
      "[data-mwi-damage]"
    ],
    equippedWeapon: [
      '[class*="EquipmentPanel_mainHand"]',
      "[data-mwi-weapon]"
    ],
    equippedArmor: [
      '[class*="EquipmentPanel_body"]',
      "[data-mwi-armor]"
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
  var DEFAULT_EQUIPMENT = Object.freeze({
    weaponTier: "holy",
    armorTier: "plate",
    weaponHrid: null,
    armorHrid: null
  });
  var INITIAL_COMBAT_TELEMETRY = Object.freeze({
    mode: "live",
    events: Object.freeze([]),
    swingSeq: 0,
    bossSwingSeq: 0,
    playerHp: null,
    playerMaxHp: null,
    bossHp: null,
    bossMaxHp: null,
    equipment: DEFAULT_EQUIPMENT,
    aoeTelegraph: null
  });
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
    recentLoot: Object.freeze([]),
    recentXp: Object.freeze([]),
    completionCount: 0,
    combat: INITIAL_COMBAT_TELEMETRY,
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
  function classifyWeaponTier(hridOrName) {
    if (!hridOrName) return "holy";
    const s = hridOrName.toLowerCase();
    if (/(radiant|solar|astral|sun|eternal|mythic|光辉|耀阳|永恒)/.test(s)) {
      return "radiant";
    }
    if (/(celestial|starlight|cosmic|dragon|arcane|void|天界|星辰|巨龙|奥术)/.test(s)) {
      return "celestial";
    }
    if (/(holy|rainbow|crimson|paladin|gold|神圣|彩虹|猩红)/.test(s)) {
      return "holy";
    }
    return "novice";
  }
  function classifyArmorTier(hridOrName) {
    if (!hridOrName) return "plate";
    const s = hridOrName.toLowerCase();
    if (/(celestial|radiant|astral|cosmic|天界|光辉|星辰)/.test(s)) return "celestial";
    if (/(plate|cheese|holy|crimson|iron|steel|铠甲|板甲|神圣)/.test(s)) return "plate";
    if (/(leather|hide|scale|皮甲|龙鳞)/.test(s)) return "leather";
    return "cloth";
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
        const bHp = details?.currentHitpoints ?? mRec.currentHitpoints;
        const bMaxHp = details?.maxHitpoints ?? mRec.maxHitpoints;
        if (typeof bHp === "number" && Number.isFinite(bHp)) {
          snapshot.bossHp = Math.max(0, bHp);
        }
        if (typeof bMaxHp === "number" && Number.isFinite(bMaxHp) && bMaxHp > 0) {
          snapshot.bossMaxHp = bMaxHp;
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
      const bHp = details?.currentHitpoints ?? target.currentHitpoints;
      const bMaxHp = details?.maxHitpoints ?? target.maxHitpoints;
      if (typeof bHp === "number" && Number.isFinite(bHp)) {
        snapshot.bossHp = Math.max(0, bHp);
      }
      if (typeof bMaxHp === "number" && Number.isFinite(bMaxHp) && bMaxHp > 0) {
        snapshot.bossMaxHp = bMaxHp;
      }
    }
    const players = Array.isArray(stateObj.players) ? stateObj.players : null;
    const playerRec = (players && players.length > 0 ? players[0] : null) ?? (stateObj.combatPlayer && typeof stateObj.combatPlayer === "object" ? stateObj.combatPlayer : null);
    if (playerRec) {
      const pDetails = playerRec.combatDetails;
      const pHp = pDetails?.currentHitpoints ?? playerRec.currentHitpoints;
      const pMaxHp = pDetails?.maxHitpoints ?? playerRec.maxHitpoints;
      if (typeof pHp === "number" && Number.isFinite(pHp)) {
        snapshot.playerHp = Math.max(0, pHp);
      }
      if (typeof pMaxHp === "number" && Number.isFinite(pMaxHp) && pMaxHp > 0) {
        snapshot.playerMaxHp = pMaxHp;
      }
    }
    const charItems = Array.isArray(stateObj.characterItems) ? stateObj.characterItems : null;
    if (charItems) {
      for (const raw of charItems) {
        if (!raw || typeof raw !== "object") continue;
        const item = raw;
        const loc = typeof item.itemLocationHrid === "string" ? item.itemLocationHrid : "";
        const hrid = typeof item.itemHrid === "string" ? item.itemHrid : "";
        if (!hrid) continue;
        if (loc.includes("main_hand") || loc.includes("two_hand")) {
          snapshot.weaponHrid = hrid;
        } else if (loc.includes("/body")) {
          snapshot.armorHrid = hrid;
        }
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
  function parseHpPair(el) {
    if (!el) return { current: null, max: null };
    const nowAttr = el.getAttribute("aria-valuenow") ?? el.getAttribute("data-hp");
    const maxAttr = el.getAttribute("aria-valuemax") ?? el.getAttribute("data-max-hp");
    if (nowAttr !== null) {
      const cur = Number.parseFloat(nowAttr);
      const max = maxAttr !== null ? Number.parseFloat(maxAttr) : null;
      if (Number.isFinite(cur)) {
        return {
          current: Math.max(0, cur),
          max: max !== null && Number.isFinite(max) && max > 0 ? max : null
        };
      }
    }
    const textMatch = (el.textContent ?? "").match(/(\d+(?:,\d+)*)\s*\/\s*(\d+(?:,\d+)*)/);
    if (textMatch) {
      const cur = Number.parseInt(textMatch[1].replace(/,/g, ""), 10);
      const max = Number.parseInt(textMatch[2].replace(/,/g, ""), 10);
      if (Number.isFinite(cur) && Number.isFinite(max) && max > 0) {
        return { current: Math.max(0, cur), max };
      }
    }
    return { current: null, max: null };
  }
  var MwiStateMirror = class {
    pollIntervalMs;
    root;
    listeners = /* @__PURE__ */ new Set();
    state = INITIAL_MIRROR_STATE;
    overrideState = null;
    timerId = null;
    running = false;
    nextCombatEventId = 1;
    pendingCombatEvents = [];
    swingSeq = 0;
    bossSwingSeq = 0;
    combatMode = "live";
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
    setDemoMode(enabled) {
      this.combatMode = enabled ? "demo" : "live";
      this.pollOnce();
    }
    pushCombatEvent(event) {
      const id = this.nextCombatEventId++;
      const full = Object.freeze({
        id,
        source: event.source,
        amount: Math.max(0, Math.round(event.amount)),
        isCrit: Boolean(event.isCrit),
        isAoE: Boolean(event.isAoE),
        timestamp: event.timestamp ?? Date.now()
      });
      this.pendingCombatEvents.push(full);
      if (this.pendingCombatEvents.length > 12) {
        this.pendingCombatEvents.splice(0, this.pendingCombatEvents.length - 12);
      }
      if (full.source === "player") {
        this.swingSeq += 1;
      } else {
        this.bossSwingSeq += 1;
      }
      this.pollOnce();
    }
    setOverrideState(override) {
      this.overrideState = override;
      this.pollOnce();
    }
    pollOnce() {
      const rawNext = this.readSnapshot();
      const completed = detectActionCompletion(this.state, rawNext);
      const completionCount = completed ? this.state.completionCount + 1 : rawNext.zone !== this.state.zone ? 0 : this.state.completionCount;
      const prevCombat = this.state.combat;
      const rawCombat = rawNext.combat;
      const derivedEvents = [];
      if (rawNext.zone === "combat" && prevCombat.bossHp !== null && rawCombat.bossHp !== null && rawCombat.bossHp < prevCombat.bossHp) {
        const dmg = Math.round(prevCombat.bossHp - rawCombat.bossHp);
        if (dmg > 0) {
          this.swingSeq += 1;
          derivedEvents.push(
            Object.freeze({
              id: this.nextCombatEventId++,
              source: "player",
              amount: dmg,
              isCrit: rawCombat.bossMaxHp ? dmg >= rawCombat.bossMaxHp * 0.14 : dmg >= 450,
              isAoE: false,
              timestamp: rawNext.updatedAt
            })
          );
        }
      }
      if (rawNext.zone === "combat" && prevCombat.playerHp !== null && rawCombat.playerHp !== null && rawCombat.playerHp < prevCombat.playerHp) {
        const dmg = Math.round(prevCombat.playerHp - rawCombat.playerHp);
        if (dmg > 0) {
          this.bossSwingSeq += 1;
          derivedEvents.push(
            Object.freeze({
              id: this.nextCombatEventId++,
              source: "boss",
              amount: dmg,
              isCrit: false,
              isAoE: Boolean(rawCombat.aoeTelegraph?.active),
              timestamp: rawNext.updatedAt
            })
          );
        }
      }
      const mergedEvents = Object.freeze([
        ...rawCombat.events.length > 0 ? rawCombat.events : [],
        ...this.pendingCombatEvents,
        ...derivedEvents
      ].slice(-12));
      this.pendingCombatEvents = [];
      const combat = Object.freeze({
        mode: rawCombat.mode,
        events: mergedEvents,
        swingSeq: Math.max(rawCombat.swingSeq, this.swingSeq),
        bossSwingSeq: Math.max(rawCombat.bossSwingSeq, this.bossSwingSeq),
        playerHp: rawCombat.playerHp,
        playerMaxHp: rawCombat.playerMaxHp,
        bossHp: rawCombat.bossHp,
        bossMaxHp: rawCombat.bossMaxHp,
        equipment: Object.freeze({ ...rawCombat.equipment }),
        aoeTelegraph: rawCombat.aoeTelegraph ? Object.freeze({ ...rawCombat.aoeTelegraph }) : null
      });
      const next = Object.freeze({
        ...rawNext,
        recentLoot: Object.freeze([...rawNext.recentLoot]),
        recentXp: Object.freeze([...rawNext.recentXp]),
        completionCount,
        combat
      });
      const changed = completed || next.zone !== this.state.zone || next.actionName !== this.state.actionName || next.actionHrid !== this.state.actionHrid || Math.abs(next.progress - this.state.progress) > 5e-3 || next.currentCount !== this.state.currentCount || next.maxCount !== this.state.maxCount || next.primaryItemHash !== this.state.primaryItemHash || next.monsterName !== this.state.monsterName || next.characterName !== this.state.characterName || next.recentLoot.length !== this.state.recentLoot.length || next.recentXp.length !== this.state.recentXp.length || next.combat.mode !== this.state.combat.mode || next.combat.swingSeq !== this.state.combat.swingSeq || next.combat.bossSwingSeq !== this.state.combat.bossSwingSeq || next.combat.bossHp !== this.state.combat.bossHp || next.combat.playerHp !== this.state.combat.playerHp || next.combat.equipment.weaponTier !== this.state.combat.equipment.weaponTier || next.combat.equipment.armorTier !== this.state.combat.equipment.armorTier || next.combat.aoeTelegraph?.active !== this.state.combat.aoeTelegraph?.active || (next.combat.aoeTelegraph?.progress ?? -1) !== (this.state.combat.aoeTelegraph?.progress ?? -1) || next.combat.events.length > 0;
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
        const ovCombat = this.overrideState.combat;
        const weaponHrid2 = ovCombat?.equipment?.weaponHrid ?? this.state.combat.equipment.weaponHrid;
        const armorHrid2 = ovCombat?.equipment?.armorHrid ?? this.state.combat.equipment.armorHrid;
        const equipment = {
          weaponTier: ovCombat?.equipment?.weaponTier ?? classifyWeaponTier(weaponHrid2),
          armorTier: ovCombat?.equipment?.armorTier ?? classifyArmorTier(armorHrid2),
          weaponHrid: weaponHrid2,
          armorHrid: armorHrid2
        };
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
          combat: {
            mode: ovCombat?.mode ?? this.combatMode,
            events: ovCombat?.events ?? [],
            swingSeq: ovCombat?.swingSeq ?? this.swingSeq,
            bossSwingSeq: ovCombat?.bossSwingSeq ?? this.bossSwingSeq,
            playerHp: ovCombat?.playerHp ?? null,
            playerMaxHp: ovCombat?.playerMaxHp ?? null,
            bossHp: ovCombat?.bossHp ?? null,
            bossMaxHp: ovCombat?.bossMaxHp ?? null,
            equipment,
            aoeTelegraph: ovCombat?.aoeTelegraph ?? null
          },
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
      const playerHpEl = queryFirst(
        MWI_SELECTORS.combatPlayerHp,
        this.root
      );
      const bossHpEl = queryFirst(
        MWI_SELECTORS.combatMonsterHp,
        this.root
      );
      const weaponEl = queryFirst(
        MWI_SELECTORS.equippedWeapon,
        this.root
      );
      const armorEl = queryFirst(
        MWI_SELECTORS.equippedArmor,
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
      const domPlayerHp = parseHpPair(playerHpEl);
      const domBossHp = parseHpPair(bossHpEl);
      const weaponHrid = fiber?.weaponHrid ?? weaponEl?.getAttribute("data-mwi-weapon") ?? ((weaponEl?.textContent ?? "").trim() || null);
      const armorHrid = fiber?.armorHrid ?? armorEl?.getAttribute("data-mwi-armor") ?? ((armorEl?.textContent ?? "").trim() || null);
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
        combat: {
          mode: this.combatMode,
          events: [],
          swingSeq: this.swingSeq,
          bossSwingSeq: this.bossSwingSeq,
          playerHp: fiber?.playerHp ?? domPlayerHp.current,
          playerMaxHp: fiber?.playerMaxHp ?? domPlayerHp.max,
          bossHp: fiber?.bossHp ?? domBossHp.current,
          bossMaxHp: fiber?.bossMaxHp ?? domBossHp.max,
          equipment: {
            weaponTier: classifyWeaponTier(weaponHrid),
            armorTier: classifyArmorTier(armorHrid),
            weaponHrid,
            armorHrid
          },
          aoeTelegraph: null
        },
        updatedAt: now,
        source: fiber ? "fiber" : domActionText ? "dom" : "idle"
      };
    }
  };

  // src/core/storage.ts
  var STORAGE_KEY = "mwi_pixel_world_prefs_v1";
  var MAX_GM_STORAGE_BYTES = 28 * 1024;
  function getUtf8ByteLength(value) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(value).byteLength;
    }
    return value.length * 2;
  }
  var DEFAULT_PREFERENCES = Object.freeze({
    worldMode: "fullscreen",
    fps: 60
  });
  var MIN_FPS = 12;
  var MAX_FPS = 60;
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
          if (getUtf8ByteLength(value) >= MAX_GM_STORAGE_BYTES) {
            return;
          }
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

  // src/assets/atlas-cache.ts
  var DEFAULT_ATLAS_BASE_URL = "https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/assets/atlases";
  var IDB_NAME = "mwi_pixel_world_atlas_cache_v1";
  var IDB_STORE = "atlases";
  var IDB_VERSION = 1;
  function resolveAtlasBaseUrl(explicitBase) {
    const raw = explicitBase ?? (typeof window !== "undefined" ? window.__MWI_PIXEL_WORLD_ATLAS_BASE__ : void 0) ?? DEFAULT_ATLAS_BASE_URL;
    return raw.replace(/\/+$/, "");
  }
  function gmRequest(url, responseType) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== "function") {
        reject(new Error("GM_xmlhttpRequest unavailable"));
        return;
      }
      GM_xmlhttpRequest({
        method: "GET",
        url,
        responseType,
        onload(res) {
          if (res.status >= 200 && res.status < 300) {
            if (responseType === "text") {
              resolve(res.responseText ?? String(res.response ?? ""));
            } else {
              resolve(res.response);
            }
          } else {
            reject(new Error(`GM_xmlhttpRequest HTTP ${res.status} for ${url}`));
          }
        },
        onerror(err) {
          reject(err instanceof Error ? err : new Error(`GM_xmlhttpRequest failed for ${url}`));
        }
      });
    });
  }
  async function fetchTextSafe(url) {
    if (typeof GM_xmlhttpRequest === "function") {
      try {
        return await gmRequest(url, "text");
      } catch {
      }
    }
    const resp = await fetch(url, { cache: "no-cache" });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} loading ${url}`);
    }
    return resp.text();
  }
  async function fetchBlobSafe(url) {
    if (typeof GM_xmlhttpRequest === "function") {
      try {
        const blob = await gmRequest(url, "blob");
        if (blob && blob.size > 0) return blob;
      } catch {
      }
    }
    const resp = await fetch(url, { cache: "no-cache" });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} loading ${url}`);
    }
    return resp.blob();
  }
  async function decodeImageBlob(blob) {
    if (typeof createImageBitmap === "function") {
      try {
        return await createImageBitmap(blob);
      } catch {
      }
    }
    if (typeof Image !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = (err) => {
          URL.revokeObjectURL(url);
          reject(err);
        };
        img.src = url;
      });
    }
    throw new Error("No image decoder available (createImageBitmap / Image missing)");
  }
  function openAtlasDb() {
    if (typeof indexedDB === "undefined") {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: "key" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  async function readFromIdb(key) {
    const db = await openAtlasDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => {
          db.close();
          resolve(req.result ?? null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
  }
  async function writeToIdb(record) {
    const db = await openAtlasDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        const store = tx.objectStore(IDB_STORE);
        store.put(record);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  }
  var AtlasCache = class {
    baseUrlOverride;
    memoryCache = /* @__PURE__ */ new Map();
    gpuTextures = /* @__PURE__ */ new Map();
    inflight = /* @__PURE__ */ new Map();
    lastLoadSource = null;
    deletedTextureCount = 0;
    idbHits = 0;
    networkLoads = 0;
    constructor(options) {
      this.baseUrlOverride = options?.baseUrl;
    }
    getBaseUrl() {
      return resolveAtlasBaseUrl(this.baseUrlOverride);
    }
    getDiagnostics() {
      return Object.freeze({
        lastLoadSource: this.lastLoadSource,
        loadedScenes: Object.freeze([...this.memoryCache.keys()]),
        activeGpuScenes: Object.freeze([...this.gpuTextures.keys()]),
        deletedTextureCount: this.deletedTextureCount,
        idbHits: this.idbHits,
        networkLoads: this.networkLoads
      });
    }
    async loadAtlas(sceneId) {
      const cached = this.memoryCache.get(sceneId);
      if (cached) {
        this.lastLoadSource = "memory";
        return cached;
      }
      const existing = this.inflight.get(sceneId);
      if (existing) return existing;
      const promise = this.loadAtlasInternal(sceneId).finally(() => {
        this.inflight.delete(sceneId);
      });
      this.inflight.set(sceneId, promise);
      return promise;
    }
    async loadAtlasInternal(sceneId) {
      const cacheKey = `${sceneId}:v1`;
      const idbRecord = await readFromIdb(cacheKey);
      if (idbRecord && idbRecord.blob && idbRecord.manifest) {
        try {
          const image2 = await decodeImageBlob(idbRecord.blob);
          const loaded2 = {
            sceneId,
            manifest: idbRecord.manifest,
            image: image2,
            source: "idb"
          };
          this.memoryCache.set(sceneId, loaded2);
          this.lastLoadSource = "idb";
          this.idbHits += 1;
          return loaded2;
        } catch {
        }
      }
      const base = this.getBaseUrl();
      const jsonUrl = `${base}/${sceneId}.json`;
      const jsonText = await fetchTextSafe(jsonUrl);
      const manifest = JSON.parse(jsonText);
      const imgUrl = `${base}/${manifest.image || `${sceneId}.webp`}`;
      const blob = await fetchBlobSafe(imgUrl);
      await writeToIdb({
        key: cacheKey,
        sceneId,
        manifest,
        blob,
        cachedAt: Date.now()
      });
      const image = await decodeImageBlob(blob);
      const loaded = {
        sceneId,
        manifest,
        image,
        source: "network"
      };
      this.memoryCache.set(sceneId, loaded);
      this.lastLoadSource = "network";
      this.networkLoads += 1;
      return loaded;
    }
    /**
     * Uploads (or reuses) a pixel-crisp GL_NEAREST WebGL2 texture for the scene.
     */
    getOrCreateWebGLTexture(gl, atlas) {
      const existing = this.gpuTextures.get(atlas.sceneId);
      if (existing) return existing;
      const tex = gl.createTexture();
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        atlas.image
      );
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.gpuTextures.set(atlas.sceneId, tex);
      return tex;
    }
    /**
     * Register a GPU texture externally (useful for unit testing eviction).
     */
    registerGpuTexture(sceneId, texture) {
      this.gpuTextures.set(sceneId, texture);
    }
    /**
     * Explicitly evicts and calls `gl.deleteTexture` on a scene's GPU texture
     * and closes its decoded ImageBitmap to prevent VRAM/RAM leaks.
     */
    evictScene(gl, sceneId) {
      let evicted = false;
      const tex = this.gpuTextures.get(sceneId);
      if (tex) {
        if (gl) {
          gl.deleteTexture(tex);
        }
        this.gpuTextures.delete(sceneId);
        this.deletedTextureCount += 1;
        evicted = true;
      }
      const mem = this.memoryCache.get(sceneId);
      if (mem) {
        if (typeof ImageBitmap !== "undefined" && mem.image instanceof ImageBitmap) {
          try {
            mem.image.close();
          } catch {
          }
        }
        this.memoryCache.delete(sceneId);
        evicted = true;
      }
      return evicted;
    }
    /**
     * Evicts all cached GPU textures & decoded bitmaps EXCEPT `keepSceneId`.
     * Called automatically on every scene switch.
     */
    evictExcept(gl, keepSceneId) {
      const toEvict = /* @__PURE__ */ new Set([
        ...this.gpuTextures.keys(),
        ...this.memoryCache.keys()
      ]);
      if (keepSceneId) {
        toEvict.delete(keepSceneId);
      }
      let count = 0;
      for (const id of toEvict) {
        if (this.evictScene(gl, id)) {
          count += 1;
        }
      }
      return count;
    }
    disposeAll(gl) {
      this.evictExcept(gl, null);
    }
  };

  // src/render/webgl2-batcher.ts
  var LOGICAL_WIDTH = 480;
  var LOGICAL_HEIGHT = 270;
  var MAX_INSTANCES = 512;
  var FLOATS_PER_INSTANCE = 12;
  function computeIntegerScale(containerWidth, containerHeight, logicalWidth = LOGICAL_WIDTH, logicalHeight = LOGICAL_HEIGHT) {
    const safeW = Math.max(logicalWidth, Math.floor(containerWidth));
    const safeH = Math.max(logicalHeight, Math.floor(containerHeight));
    const scale = Math.max(
      1,
      Math.min(Math.floor(safeW / logicalWidth), Math.floor(safeH / logicalHeight))
    );
    return {
      logicalWidth,
      logicalHeight,
      scale,
      cssWidth: logicalWidth * scale,
      cssHeight: logicalHeight * scale
    };
  }
  var SPRITE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_dstRect;
layout(location = 2) in vec4 a_uvRect;
layout(location = 3) in vec4 a_color;

uniform vec2 u_resolution;

out vec2 v_uv;
out vec4 v_color;

void main() {
  vec2 pos = a_dstRect.xy + a_corner * a_dstRect.zw;
  vec2 clip = (pos / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = mix(a_uvRect.xy, a_uvRect.zw, a_corner);
  v_color = a_color;
}
`;
  var SPRITE_FS = `#version 300 es
precision mediump float;

uniform sampler2D u_tex;

in vec2 v_uv;
in vec4 v_color;

out vec4 outColor;

void main() {
  vec4 texel = texture(u_tex, v_uv);
  if (texel.a < 0.01) discard;
  // Flash boost when RGB > 1.0 (e.g. hit flash white)
  vec3 tinted = texel.rgb * min(v_color.rgb, vec3(1.0));
  float flash = max(0.0, max(v_color.r, max(v_color.g, v_color.b)) - 1.0);
  tinted = mix(tinted, vec3(1.0, 0.96, 0.9), clamp(flash, 0.0, 1.0));
  outColor = vec4(tinted, texel.a * v_color.a);
}
`;
  var FX_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
out vec2 v_uv;

void main() {
  v_uv = a_corner;
  vec2 clip = a_corner * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;
  var FX_FS = `#version 300 es
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_arenaCenter;
uniform vec2 u_bossPos;
uniform vec2 u_playerPos;
uniform vec3 u_weaponGlow;
uniform float u_bossAura;
uniform float u_hitFlash;
uniform float u_aoeActive;
uniform float u_aoeProgress;
uniform float u_aoeKind;
uniform vec2 u_aoeCenter;
uniform float u_aoeRadius;

in vec2 v_uv;
out vec4 outColor;

void main() {
  // Snap fragment to exact logical pixel center (480x270)
  vec2 px = floor(v_uv * u_resolution) + 0.5;
  vec3 col = vec3(0.0);

  // 1. Rotating arcane rune circle & emissive floor cracks (isometric plane)
  vec2 dArena = px - u_arenaCenter;
  vec2 iso = vec2(dArena.x, dArena.y * 2.45);
  float r = length(iso);
  float ang = atan(iso.y, iso.x);

  float rot1 = ang + u_time * 0.55;
  float rot2 = ang - u_time * 0.38;

  // Outer rotating rune ring
  float ring1 = exp(-pow((r - 78.0) * 0.38, 2.0)) * (0.45 + 0.55 * step(0.15, sin(rot1 * 12.0)));
  // Inner counter-rotating celestial ring
  float ring2 = exp(-pow((r - 48.0) * 0.42, 2.0)) * (0.55 + 0.45 * sin(rot2 * 6.0));
  // Subtle emissive cracks radiating from seal across stone tiles
  float crackAngle = abs(sin(ang * 4.0 + 0.35 + sin(r * 0.08) * 0.35));
  float cracks = smoothstep(0.09, 0.0, crackAngle) * smoothstep(168.0, 72.0, r) * smoothstep(32.0, 56.0, r);
  float pulse = 0.65 + 0.35 * sin(u_time * 2.4 - r * 0.04);

  col += vec3(0.22, 0.72, 1.0) * (ring1 * 0.34 + ring2 * 0.30) * pulse;
  col += vec3(0.32, 0.68, 0.98) * cracks * 0.28 * pulse;

  // 2. 2D Point Lights (Boss astral core, Player weapon, Pillar crystal sconces)
  float dBoss = length(px - u_bossPos);
  float bossGlow = exp(-dBoss * 0.017) * (0.38 + 0.14 * sin(u_time * 3.1)) * u_bossAura;
  col += vec3(0.56, 0.24, 0.95) * bossGlow;
  col += vec3(0.18, 0.75, 1.0) * exp(-dBoss * 0.045) * 0.32 * u_bossAura;

  float dPlayer = length(px - u_playerPos);
  col += u_weaponGlow * exp(-dPlayer * 0.036) * 0.34;

  // Left & Right crystal pillar sconces
  float dPillarL = length(px - vec2(84.0, 118.0));
  float dPillarR = length(px - vec2(396.0, 118.0));
  float sconcePulse = 0.78 + 0.22 * sin(u_time * 3.8);
  col += vec3(0.24, 0.78, 1.0) * (exp(-dPillarL * 0.045) + exp(-dPillarR * 0.045)) * 0.28 * sconcePulse;

  // 3. Golden / Violet AoE Telegraph Zone (Ring or Directional Sector)
  if (u_aoeActive > 0.5) {
    vec2 dAoe = px - u_aoeCenter;
    vec2 isoAoe = vec2(dAoe.x, dAoe.y * 2.35);
    float ra = length(isoAoe);
    float rad = max(16.0, u_aoeRadius);
    float normR = ra / rad;

    float inShape = step(normR, 1.0);
    if (u_aoeKind > 0.5) {
      // Directional sector aimed left toward player
      float aAng = atan(isoAoe.y, isoAoe.x);
      float sectorMask = step(abs(abs(aAng) - 3.14159265), 0.78);
      inShape *= sectorMask;
    }

    if (inShape > 0.5) {
      float fillWave = smoothstep(u_aoeProgress + 0.05, u_aoeProgress - 0.04, normR);
      float outerBorder = smoothstep(0.88, 0.96, normR);
      float chargeRing = exp(-pow((normR - u_aoeProgress) * 14.0, 2.0));
      float warnFlash = 0.75 + 0.25 * sin(u_time * 18.0);

      vec3 violetFill = vec3(0.58, 0.18, 0.92);
      vec3 goldEdge = vec3(1.0, 0.78, 0.22);

      col += violetFill * (0.20 + 0.28 * fillWave) * warnFlash;
      col += goldEdge * (outerBorder * 0.65 + chargeRing * 0.85);
    }
  }

  // 4. Subtle screen-wide kinetic flash on critical hit
  if (u_hitFlash > 0.01) {
    col += vec3(0.95, 0.88, 0.62) * u_hitFlash * 0.16;
  }

  // Subtle quantization for Hi-Bit posterized glow
  col = floor(col * 16.0) / 16.0;
  float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 0.88);
  outColor = vec4(col, alpha);
}
`;
  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }
  function linkProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }
  var WebGL2SpriteBatcher = class {
    canvas = null;
    gl = null;
    ctx2d = null;
    backend = "canvas2d";
    layout = computeIntegerScale(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    // WebGL2 resources
    spriteProg = null;
    fxProg = null;
    quadVbo = null;
    instanceVbo = null;
    spriteVao = null;
    fxVao = null;
    uSpriteRes = null;
    uSpriteTex = null;
    // FX uniform locations
    fxUniforms = {};
    // CPU-side batch buffers
    alphaData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
    alphaCount = 0;
    addData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
    addCount = 0;
    // Canvas2D fallback command queue
    c2dAlphaQueue = [];
    c2dAddQueue = [];
    activeAtlas = null;
    activeTexture = null;
    getBackend() {
      return this.backend;
    }
    getWebGLContext() {
      return this.gl;
    }
    getLayout() {
      return this.layout;
    }
    mount(canvas) {
      this.canvas = canvas;
      canvas.width = LOGICAL_WIDTH;
      canvas.height = LOGICAL_HEIGHT;
      const gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: "default"
      });
      if (gl && this.initWebGL2(gl)) {
        this.gl = gl;
        this.ctx2d = null;
        this.backend = "webgl2";
      } else {
        this.gl = null;
        this.ctx2d = canvas.getContext("2d", { alpha: false });
        if (this.ctx2d) {
          this.ctx2d.imageSmoothingEnabled = false;
        }
        this.backend = "canvas2d";
      }
      return this.backend;
    }
    resizeToContainer(containerWidth, containerHeight) {
      this.layout = computeIntegerScale(containerWidth, containerHeight);
      if (this.canvas) {
        if (this.canvas.width !== LOGICAL_WIDTH || this.canvas.height !== LOGICAL_HEIGHT) {
          this.canvas.width = LOGICAL_WIDTH;
          this.canvas.height = LOGICAL_HEIGHT;
        }
        this.canvas.style.width = `${this.layout.cssWidth}px`;
        this.canvas.style.height = `${this.layout.cssHeight}px`;
      }
      if (this.gl) {
        this.gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
      return this.layout;
    }
    initWebGL2(gl) {
      const spriteProg = linkProgram(gl, SPRITE_VS, SPRITE_FS);
      const fxProg = linkProgram(gl, FX_VS, FX_FS);
      if (!spriteProg || !fxProg) {
        if (spriteProg) gl.deleteProgram(spriteProg);
        if (fxProg) gl.deleteProgram(fxProg);
        return false;
      }
      this.spriteProg = spriteProg;
      this.fxProg = fxProg;
      this.uSpriteRes = gl.getUniformLocation(spriteProg, "u_resolution");
      this.uSpriteTex = gl.getUniformLocation(spriteProg, "u_tex");
      for (const name of [
        "u_time",
        "u_resolution",
        "u_arenaCenter",
        "u_bossPos",
        "u_playerPos",
        "u_weaponGlow",
        "u_bossAura",
        "u_hitFlash",
        "u_aoeActive",
        "u_aoeProgress",
        "u_aoeKind",
        "u_aoeCenter",
        "u_aoeRadius"
      ]) {
        this.fxUniforms[name] = gl.getUniformLocation(fxProg, name);
      }
      const quadVerts = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
      this.quadVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
      gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);
      this.instanceVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        MAX_INSTANCES * FLOATS_PER_INSTANCE * 4,
        gl.DYNAMIC_DRAW
      );
      this.spriteVao = gl.createVertexArray();
      gl.bindVertexArray(this.spriteVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const stride = FLOATS_PER_INSTANCE * 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0);
      gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16);
      gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 32);
      gl.vertexAttribDivisor(3, 1);
      this.fxVao = gl.createVertexArray();
      gl.bindVertexArray(this.fxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      return true;
    }
    beginFrame(r = 0.03, g = 0.04, b = 0.09) {
      this.alphaCount = 0;
      this.addCount = 0;
      this.c2dAlphaQueue.length = 0;
      this.c2dAddQueue.length = 0;
      if (this.gl) {
        this.gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        this.gl.clearColor(r, g, b, 1);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT);
      } else if (this.ctx2d) {
        this.ctx2d.imageSmoothingEnabled = false;
        this.ctx2d.fillStyle = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
        this.ctx2d.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
    }
    bindAtlas(atlas, texture) {
      this.activeAtlas = atlas;
      this.activeTexture = texture;
    }
    drawSprite(opts) {
      if (!this.activeAtlas) return;
      const manifest = this.activeAtlas.manifest;
      const frame = manifest.frames[opts.frame];
      if (!frame) return;
      if (this.backend === "canvas2d") {
        if (opts.additive) {
          this.c2dAddQueue.push(opts);
        } else {
          this.c2dAlphaQueue.push(opts);
        }
        return;
      }
      const sx = opts.scaleX ?? 1;
      const sy = opts.scaleY ?? 1;
      const dw = Math.round(opts.w ?? frame.w * sx);
      const dh = Math.round(opts.h ?? frame.h * sy);
      const dx = Math.round(opts.x - frame.anchorX * dw);
      const dy = Math.round(opts.y - frame.anchorY * dh);
      const invW = 1 / manifest.width;
      const invH = 1 / manifest.height;
      let u0 = frame.x * invW;
      const v0 = frame.y * invH;
      let u1 = (frame.x + frame.w) * invW;
      const v1 = (frame.y + frame.h) * invH;
      if (opts.flipX) {
        const tmp = u0;
        u0 = u1;
        u1 = tmp;
      }
      const buf = opts.additive ? this.addData : this.alphaData;
      const count = opts.additive ? this.addCount : this.alphaCount;
      if (count >= MAX_INSTANCES) return;
      const base = count * FLOATS_PER_INSTANCE;
      buf[base] = dx;
      buf[base + 1] = dy;
      buf[base + 2] = dw;
      buf[base + 3] = dh;
      buf[base + 4] = u0;
      buf[base + 5] = v0;
      buf[base + 6] = u1;
      buf[base + 7] = v1;
      buf[base + 8] = opts.r ?? 1;
      buf[base + 9] = opts.g ?? 1;
      buf[base + 10] = opts.b ?? 1;
      buf[base + 11] = opts.a ?? 1;
      if (opts.additive) {
        this.addCount += 1;
      } else {
        this.alphaCount += 1;
      }
    }
    drawRect(x, y, w, h, r, g, b, a = 1, additive = false) {
      this.drawSprite({
        frame: "white_px",
        x: Math.round(x),
        y: Math.round(y),
        w: Math.max(0, Math.round(w)),
        h: Math.max(0, Math.round(h)),
        r,
        g,
        b,
        a,
        additive
      });
    }
    flushAlpha() {
      if (this.gl) {
        this.flushWebGLBuffer(this.alphaData, this.alphaCount, false);
        this.alphaCount = 0;
      } else if (this.ctx2d) {
        this.flushCanvas2DQueue(this.c2dAlphaQueue, false);
        this.c2dAlphaQueue.length = 0;
      }
    }
    flushAdditive() {
      if (this.gl) {
        this.flushWebGLBuffer(this.addData, this.addCount, true);
        this.addCount = 0;
      } else if (this.ctx2d) {
        this.flushCanvas2DQueue(this.c2dAddQueue, true);
        this.c2dAddQueue.length = 0;
      }
    }
    /**
     * Renders the Boss Arena Fragment Shader effects pass (rotating rune circle,
     * floor cracks, 2D point lights, and AoE telegraph ring/sector).
     */
    drawArenaShaderFx(params) {
      if (this.gl && this.fxProg && this.fxVao) {
        const gl = this.gl;
        gl.useProgram(this.fxProg);
        gl.bindVertexArray(this.fxVao);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.uniform1f(this.fxUniforms.u_time, params.time);
        gl.uniform2f(this.fxUniforms.u_resolution, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        gl.uniform2f(this.fxUniforms.u_arenaCenter, params.arenaCenterX, params.arenaCenterY);
        gl.uniform2f(this.fxUniforms.u_bossPos, params.bossX, params.bossY);
        gl.uniform2f(this.fxUniforms.u_playerPos, params.playerX, params.playerY);
        gl.uniform3f(
          this.fxUniforms.u_weaponGlow,
          params.weaponGlowR,
          params.weaponGlowG,
          params.weaponGlowB
        );
        gl.uniform1f(this.fxUniforms.u_bossAura, params.bossAuraIntensity);
        gl.uniform1f(this.fxUniforms.u_hitFlash, params.hitFlash);
        gl.uniform1f(this.fxUniforms.u_aoeActive, params.aoeActive ? 1 : 0);
        gl.uniform1f(this.fxUniforms.u_aoeProgress, params.aoeProgress);
        gl.uniform1f(this.fxUniforms.u_aoeKind, params.aoeKind === "sector" ? 1 : 0);
        gl.uniform2f(this.fxUniforms.u_aoeCenter, params.aoeCenterX, params.aoeCenterY);
        gl.uniform1f(this.fxUniforms.u_aoeRadius, params.aoeRadius);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindVertexArray(null);
        return;
      }
      if (this.ctx2d) {
        const ctx = this.ctx2d;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const pulse = 0.25 + 0.12 * Math.sin(params.time * 2.4);
        ctx.strokeStyle = `rgba(92, 198, 255, ${pulse.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(params.arenaCenterX, params.arenaCenterY, 76, 31, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (params.aoeActive) {
          const rx = params.aoeRadius;
          const ry = Math.round(params.aoeRadius / 2.35);
          ctx.fillStyle = "rgba(155, 58, 235, 0.28)";
          ctx.beginPath();
          ctx.ellipse(params.aoeCenterX, params.aoeCenterY, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 206, 72, 0.85)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(
            params.aoeCenterX,
            params.aoeCenterY,
            Math.max(4, rx * params.aoeProgress),
            Math.max(2, ry * params.aoeProgress),
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    /**
     * Renders crisp placeholder starfield + card when viewing an upcoming non-combat scene.
     */
    drawPlaceholderBackdrop(time, accentHex) {
      if (this.gl && this.fxProg && this.fxVao) {
        this.drawArenaShaderFx({
          time,
          arenaCenterX: LOGICAL_WIDTH / 2,
          arenaCenterY: LOGICAL_HEIGHT * 0.62,
          bossX: LOGICAL_WIDTH / 2,
          bossY: LOGICAL_HEIGHT * 0.44,
          playerX: LOGICAL_WIDTH * 0.35,
          playerY: LOGICAL_HEIGHT * 0.62,
          weaponGlowR: 0.4,
          weaponGlowG: 0.78,
          weaponGlowB: 1,
          bossAuraIntensity: 0.65,
          hitFlash: 0,
          aoeActive: false,
          aoeProgress: 0,
          aoeKind: "ring",
          aoeCenterX: LOGICAL_WIDTH / 2,
          aoeCenterY: LOGICAL_HEIGHT / 2,
          aoeRadius: 60
        });
        return;
      }
      if (this.ctx2d) {
        const ctx = this.ctx2d;
        ctx.save();
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT * 0.62, 92, 36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    flushWebGLBuffer(data, count, additive) {
      const gl = this.gl;
      if (!gl || !this.spriteProg || !this.spriteVao || !this.instanceVbo || !this.activeTexture) {
        return;
      }
      if (count <= 0) return;
      gl.useProgram(this.spriteProg);
      gl.bindVertexArray(this.spriteVao);
      gl.enable(gl.BLEND);
      if (additive) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.activeTexture);
      gl.uniform1i(this.uSpriteTex, 0);
      gl.uniform2f(this.uSpriteRes, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        data.subarray(0, count * FLOATS_PER_INSTANCE)
      );
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.bindVertexArray(null);
    }
    flushCanvas2DQueue(queue, additive) {
      const ctx = this.ctx2d;
      const atlas = this.activeAtlas;
      if (!ctx || !atlas || queue.length === 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (additive) {
        ctx.globalCompositeOperation = "lighter";
      }
      for (const opts of queue) {
        const frame = atlas.manifest.frames[opts.frame];
        if (!frame) continue;
        const sx = opts.scaleX ?? 1;
        const sy = opts.scaleY ?? 1;
        const dw = Math.round(opts.w ?? frame.w * sx);
        const dh = Math.round(opts.h ?? frame.h * sy);
        const dx = Math.round(opts.x - frame.anchorX * dw);
        const dy = Math.round(opts.y - frame.anchorY * dh);
        ctx.globalAlpha = opts.a ?? 1;
        if (opts.frame === "white_px") {
          const r = Math.min(255, Math.round((opts.r ?? 1) * 255));
          const g = Math.min(255, Math.round((opts.g ?? 1) * 255));
          const b = Math.min(255, Math.round((opts.b ?? 1) * 255));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(dx, dy, dw, dh);
          continue;
        }
        if (opts.flipX) {
          ctx.save();
          ctx.translate(dx + dw, dy);
          ctx.scale(-1, 1);
          ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, 0, 0, dw, dh);
          ctx.restore();
        } else {
          ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, dx, dy, dw, dh);
        }
      }
      ctx.restore();
    }
    destroy() {
      const gl = this.gl;
      if (gl) {
        if (this.spriteProg) gl.deleteProgram(this.spriteProg);
        if (this.fxProg) gl.deleteProgram(this.fxProg);
        if (this.quadVbo) gl.deleteBuffer(this.quadVbo);
        if (this.instanceVbo) gl.deleteBuffer(this.instanceVbo);
        if (this.spriteVao) gl.deleteVertexArray(this.spriteVao);
        if (this.fxVao) gl.deleteVertexArray(this.fxVao);
      }
      this.spriteProg = null;
      this.fxProg = null;
      this.quadVbo = null;
      this.instanceVbo = null;
      this.spriteVao = null;
      this.fxVao = null;
      this.gl = null;
      this.ctx2d = null;
      this.canvas = null;
      this.activeAtlas = null;
      this.activeTexture = null;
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
      labelEn: "Boss Arena",
      labelCn: "Boss \u6218\u9635",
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

  // src/scenes/boss-arena.ts
  function sortEntitiesByY(entities) {
    return [...entities].sort((a, b) => a.footY - b.footY);
  }
  function getWeaponFrameForTier(tier) {
    switch (tier) {
      case "radiant":
        return "weapon_radiant";
      case "celestial":
        return "weapon_celestial";
      case "holy":
        return "weapon_holy";
      case "novice":
      default:
        return "weapon_novice";
    }
  }
  function getWeaponGlowColor(tier) {
    switch (tier) {
      case "radiant":
        return [1, 0.84, 0.34];
      case "celestial":
        return [0.32, 0.86, 1];
      case "holy":
        return [1, 0.78, 0.42];
      case "novice":
      default:
        return [0.68, 0.76, 0.92];
    }
  }
  function formatDamageGlyphString(event) {
    const amt = Math.max(0, Math.round(event.amount));
    if (event.source === "player" && event.isCrit) {
      return `CRIT ${amt}!`;
    }
    return `-${amt}`;
  }
  var BossArenaScene = class {
    atlasId = "boss-arena";
    elapsed = 0;
    hitstopFrames = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    hitFlash = 0;
    playerAttackTimer = 0;
    bossRoarTimer = 0;
    bossHurtTimer = 0;
    playerHurtTimer = 0;
    lastProcessedEventId = 0;
    lastSwingSeq = 0;
    lastBossSwingSeq = 0;
    sparks = [];
    floatingNumbers = [];
    // Anchor positions on 480x270 logical arena
    arenaCenterX = 240;
    arenaCenterY = 178;
    playerBaseX = 154;
    playerBaseY = 194;
    bossBaseX = 318;
    bossBaseY = 186;
    reset() {
      this.elapsed = 0;
      this.hitstopFrames = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.hitFlash = 0;
      this.playerAttackTimer = 0;
      this.bossRoarTimer = 0;
      this.bossHurtTimer = 0;
      this.playerHurtTimer = 0;
      this.sparks.length = 0;
      this.floatingNumbers.length = 0;
    }
    getHitstopFrames() {
      return this.hitstopFrames;
    }
    getFloatingNumbers() {
      return this.floatingNumbers;
    }
    getSparks() {
      return this.sparks;
    }
    /**
     * Ingests a new immutable state snapshot from MwiStateMirror.
     * Triggers combat feel (hitstop, screen shake, sparks, floating damage numbers)
     * ONLY from genuine combat events / swing sequences in state.combat.
     */
    onStateUpdate(state) {
      const combat = state.combat;
      if (combat.swingSeq > this.lastSwingSeq) {
        this.lastSwingSeq = combat.swingSeq;
        this.playerAttackTimer = 0.34;
      }
      if (combat.bossSwingSeq > this.lastBossSwingSeq) {
        this.lastBossSwingSeq = combat.bossSwingSeq;
        this.bossRoarTimer = 0.55;
      }
      for (const ev of combat.events) {
        if (ev.id <= this.lastProcessedEventId) continue;
        this.lastProcessedEventId = ev.id;
        this.applyCombatEvent(ev);
      }
    }
    applyCombatEvent(ev) {
      const text = formatDamageGlyphString(ev);
      if (ev.source === "player") {
        this.playerAttackTimer = 0.36;
        this.bossHurtTimer = 0.24;
        const isHeavy = ev.isCrit || ev.amount >= 400;
        if (isHeavy) {
          this.hitstopFrames = 3;
          this.shakeTimer = 0.22;
          this.shakeIntensity = 3;
          this.hitFlash = 1;
        } else {
          this.shakeTimer = 0.1;
          this.shakeIntensity = 1;
        }
        this.spawnSparks(
          this.bossBaseX - 36,
          this.bossBaseY - 46,
          isHeavy ? 14 : 7,
          isHeavy ? "spark_gold" : "spark_cyan"
        );
        this.floatingNumbers.push({
          text,
          x: this.bossBaseX - 30 + ev.id * 29 % 36 - 18,
          y: this.bossBaseY - (ev.isCrit ? 92 : 66),
          vy: -28,
          life: 0,
          maxLife: 1.05,
          r: ev.isCrit ? 1 : 0.96,
          g: ev.isCrit ? 0.86 : 0.96,
          b: ev.isCrit ? 0.32 : 1,
          scale: ev.isCrit ? 2 : 1
        });
      } else {
        this.bossRoarTimer = 0.6;
        this.playerHurtTimer = 0.24;
        if (ev.isAoE) {
          this.hitstopFrames = 2;
          this.shakeTimer = 0.24;
          this.shakeIntensity = 3;
        } else {
          this.shakeTimer = 0.12;
          this.shakeIntensity = 2;
        }
        this.spawnSparks(
          this.playerBaseX + 6,
          this.playerBaseY - 26,
          ev.isAoE ? 12 : 6,
          "spark_crimson"
        );
        this.floatingNumbers.push({
          text,
          x: this.playerBaseX - 6 + ev.id * 13 % 14 - 7,
          y: this.playerBaseY - 52,
          vy: -24,
          life: 0,
          maxLife: 0.95,
          r: 1,
          g: 0.38,
          b: 0.48,
          scale: 1
        });
      }
      if (this.floatingNumbers.length > 16) {
        this.floatingNumbers.splice(0, this.floatingNumbers.length - 16);
      }
    }
    spawnSparks(cx, cy, count, frame) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + i * 7 % 5 * 0.14;
        const spd = 28 + i * 23 % 52;
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16,
          life: 0,
          maxLife: 0.32 + i % 4 * 0.08,
          frame
        });
      }
      if (this.sparks.length > 48) {
        this.sparks.splice(0, this.sparks.length - 48);
      }
    }
    update(dtSec) {
      const dt = Math.min(0.05, Math.max(0, dtSec));
      if (this.hitstopFrames > 0) {
        this.hitstopFrames -= 1;
        return;
      }
      this.elapsed += dt;
      this.playerAttackTimer = Math.max(0, this.playerAttackTimer - dt);
      this.bossRoarTimer = Math.max(0, this.bossRoarTimer - dt);
      this.bossHurtTimer = Math.max(0, this.bossHurtTimer - dt);
      this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt);
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 90 * dt;
      }
      for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
        const f = this.floatingNumbers[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          this.floatingNumbers.splice(i, 1);
          continue;
        }
        f.y += f.vy * dt;
        f.vy *= 0.94;
      }
    }
    render(batcher, state) {
      const t = this.elapsed;
      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        const mag = Math.max(1, Math.round(this.shakeIntensity * (this.shakeTimer / 0.22)));
        shakeX = Math.round(Math.sin(t * 74) * mag);
        shakeY = Math.round(Math.cos(t * 92) * mag);
      }
      const parallaxX = Math.round(Math.sin(t * 0.25) * 2);
      batcher.drawSprite({
        frame: "backdrop_void",
        x: parallaxX + shakeX,
        y: shakeY
      });
      batcher.drawSprite({
        frame: "arena_floor",
        x: this.arenaCenterX + shakeX,
        y: this.arenaCenterY + shakeY
      });
      batcher.flushAlpha();
      const runePulse = 0.52 + 0.22 * Math.sin(t * 2.2);
      batcher.drawSprite({
        frame: "rune_seal",
        x: this.arenaCenterX + shakeX,
        y: this.arenaCenterY - 2 + shakeY,
        r: 0.7,
        g: 0.95,
        b: 1,
        a: runePulse,
        additive: true
      });
      batcher.flushAdditive();
      const aoe = state.combat.aoeTelegraph;
      const weaponTier = state.combat.equipment.weaponTier;
      const [wR, wG, wB] = getWeaponGlowColor(weaponTier);
      const playerLunge = this.playerAttackTimer > 0 ? Math.round(Math.sin(this.playerAttackTimer / 0.36 * Math.PI) * 18) : 0;
      const playerX = this.playerBaseX + playerLunge;
      const playerY = this.playerBaseY;
      const bossX = this.bossBaseX + (this.bossHurtTimer > 0 ? 3 : 0);
      const bossY = this.bossBaseY;
      batcher.drawArenaShaderFx({
        time: t,
        arenaCenterX: this.arenaCenterX + shakeX,
        arenaCenterY: this.arenaCenterY + shakeY,
        bossX: bossX + shakeX,
        bossY: bossY - 48 + shakeY,
        playerX: playerX + 12 + shakeX,
        playerY: playerY - 28 + shakeY,
        weaponGlowR: wR,
        weaponGlowG: wG,
        weaponGlowB: wB,
        bossAuraIntensity: this.bossRoarTimer > 0 ? 1.45 : 1,
        hitFlash: this.hitFlash,
        aoeActive: Boolean(aoe?.active),
        aoeProgress: aoe?.progress ?? 0,
        aoeKind: aoe?.kind ?? "ring",
        aoeCenterX: (aoe?.x ?? playerX) + shakeX,
        aoeCenterY: (aoe?.y ?? playerY) + shakeY,
        aoeRadius: aoe?.radius ?? 74
      });
      batcher.drawSprite({
        frame: "player_shadow",
        x: playerX + 3 + shakeX,
        y: playerY + 2 + shakeY
      });
      batcher.drawSprite({
        frame: "boss_shadow",
        x: bossX + 6 + shakeX,
        y: bossY + 4 + shakeY
      });
      const wingFrame = Math.floor(t * 3.4) % 2;
      const bodyFrame = Math.floor(t * 2.2) % 2;
      const capeFrame = Math.floor(t * 5) % 2;
      const bossBob = Math.round(Math.sin(t * 2.6) * 2);
      const bossFlash = this.bossHurtTimer > 0 ? 1.38 : 1;
      const playerFlash = this.playerHurtTimer > 0 ? 1.38 : 1;
      const entities = [
        {
          id: "pillar_left",
          footY: 162,
          draw: (b, sx, sy) => {
            b.drawSprite({ frame: "pillar_left", x: 84 + sx, y: 162 + sy });
          }
        },
        {
          id: "pillar_right",
          footY: 162,
          draw: (b, sx, sy) => {
            b.drawSprite({ frame: "pillar_right", x: 396 + sx, y: 162 + sy });
          }
        },
        {
          id: "boss",
          footY: bossY,
          draw: (b, sx, sy) => {
            const bx = bossX + sx;
            const by = bossY + sy;
            b.drawSprite({
              frame: wingFrame === 0 ? "boss_wings_0" : "boss_wings_1",
              x: bx + 2,
              y: by - 22 + bossBob,
              r: bossFlash,
              g: bossFlash,
              b: bossFlash
            });
            b.drawSprite({
              frame: bodyFrame === 0 ? "boss_body_0" : "boss_body_1",
              x: bx,
              y: by + bossBob,
              r: bossFlash,
              g: bossFlash,
              b: bossFlash
            });
            const clawLift = this.bossRoarTimer > 0 ? -8 : 0;
            b.drawSprite({
              frame: "boss_claw_l",
              x: bx - 34,
              y: by - 4 + clawLift,
              r: bossFlash,
              g: bossFlash,
              b: bossFlash
            });
            b.drawSprite({
              frame: "boss_claw_r",
              x: bx + 28,
              y: by - 2 + Math.round(clawLift * 0.5),
              r: bossFlash,
              g: bossFlash,
              b: bossFlash
            });
            const roaring = this.bossRoarTimer > 0 || Boolean(aoe?.active);
            b.drawSprite({
              frame: roaring ? "boss_head_roar" : "boss_head_idle",
              x: bx - 16,
              y: by - 64 + bossBob + (roaring ? -2 : 0),
              r: bossFlash,
              g: bossFlash,
              b: bossFlash
            });
          }
        },
        {
          id: "player",
          footY: playerY,
          draw: (b, sx, sy) => {
            const px = playerX + sx;
            const py = playerY + sy;
            b.drawSprite({
              frame: capeFrame === 0 ? "player_cape_0" : "player_cape_1",
              x: px,
              y: py,
              r: playerFlash,
              g: playerFlash,
              b: playerFlash
            });
            const isAttacking = this.playerAttackTimer > 0;
            const bodySprite = isAttacking ? this.playerAttackTimer > 0.16 ? "player_body_attack_1" : "player_body_attack_0" : bodyFrame === 0 ? "player_body_idle_0" : "player_body_idle_1";
            b.drawSprite({
              frame: bodySprite,
              x: px,
              y: py,
              r: playerFlash,
              g: playerFlash,
              b: playerFlash
            });
            b.drawSprite({
              frame: getWeaponFrameForTier(weaponTier),
              x: px + (isAttacking ? 5 : 0),
              y: py + (isAttacking ? -3 : 0),
              r: playerFlash,
              g: playerFlash,
              b: playerFlash
            });
          }
        }
      ];
      for (const ent of sortEntitiesByY(entities)) {
        ent.draw(batcher, shakeX, shakeY);
      }
      this.drawPixelHealthBars(batcher, state);
      this.drawFloatingDamageNumbers(batcher, shakeX, shakeY);
      batcher.flushAlpha();
      if (this.playerAttackTimer > 0.08) {
        batcher.drawSprite({
          frame: this.playerAttackTimer > 0.22 ? "slash_arc_0" : "slash_arc_1",
          x: playerX + 36 + shakeX,
          y: playerY - 28 + shakeY,
          additive: true
        });
      }
      for (const p of this.sparks) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        batcher.drawSprite({
          frame: p.frame,
          x: Math.round(p.x) + shakeX,
          y: Math.round(p.y) + shakeY,
          a: alpha,
          additive: true
        });
      }
      batcher.flushAdditive();
    }
    drawPixelHealthBars(batcher, state) {
      const combat = state.combat;
      const bossBarW = 192;
      const bossBarX = Math.floor((LOGICAL_WIDTH - bossBarW) / 2);
      const bossBarY = LOGICAL_HEIGHT - 20;
      const bossRatio = combat.bossHp !== null && combat.bossMaxHp && combat.bossMaxHp > 0 ? Math.min(1, Math.max(0, combat.bossHp / combat.bossMaxHp)) : 0.78;
      batcher.drawRect(bossBarX - 2, bossBarY - 2, bossBarW + 4, 10, 0.05, 0.06, 0.14, 0.92);
      batcher.drawRect(bossBarX - 1, bossBarY - 1, bossBarW + 2, 8, 0.42, 0.34, 0.66, 1);
      batcher.drawRect(bossBarX, bossBarY, bossBarW, 6, 0.12, 0.08, 0.22, 1);
      const bossFillW = Math.round(bossBarW * bossRatio);
      if (bossFillW > 0) {
        batcher.drawRect(bossBarX, bossBarY, bossFillW, 6, 0.86, 0.24, 0.46, 1);
        batcher.drawRect(bossBarX, bossBarY, bossFillW, 2, 1, 0.56, 0.68, 1);
      }
      const pBarW = 68;
      const pBarX = 24;
      const pBarY = LOGICAL_HEIGHT - 19;
      const playerRatio = combat.playerHp !== null && combat.playerMaxHp && combat.playerMaxHp > 0 ? Math.min(1, Math.max(0, combat.playerHp / combat.playerMaxHp)) : 0.92;
      batcher.drawRect(pBarX - 1, pBarY - 1, pBarW + 2, 7, 0.18, 0.32, 0.52, 0.95);
      batcher.drawRect(pBarX, pBarY, pBarW, 5, 0.08, 0.12, 0.22, 1);
      const pFillW = Math.round(pBarW * playerRatio);
      if (pFillW > 0) {
        batcher.drawRect(pBarX, pBarY, pFillW, 5, 0.28, 0.84, 0.56, 1);
        batcher.drawRect(pBarX, pBarY, pFillW, 2, 0.64, 0.98, 0.78, 1);
      }
    }
    drawFloatingDamageNumbers(batcher, shakeX, shakeY) {
      for (const f of this.floatingNumbers) {
        const alpha = Math.min(1, Math.max(0, 1 - Math.pow(f.life / f.maxLife, 2)));
        const step = 6 * f.scale;
        let cursorX = Math.round(f.x - f.text.length * step / 2) + shakeX;
        const py = Math.round(f.y) + shakeY;
        for (let i = 0; i < f.text.length; i++) {
          const ch = f.text[i];
          if (ch === " ") {
            cursorX += 4 * f.scale;
            continue;
          }
          batcher.drawSprite({
            frame: `glyph_${ch}`,
            x: cursorX,
            y: py,
            scaleX: f.scale,
            scaleY: f.scale,
            r: f.r,
            g: f.g,
            b: f.b,
            a: alpha
          });
          cursorX += step;
        }
      }
    }
  };

  // src/scenes/scene-manager.ts
  var SceneManager = class {
    atlasCache;
    batcher = new WebGL2SpriteBatcher();
    bossArena = new BossArenaScene();
    canvas = null;
    resizeObserver = null;
    placeholderBannerEl = null;
    state = INITIAL_MIRROR_STATE;
    activeScene = "combat";
    pinnedScene = null;
    activeAtlas = null;
    activeTexture = null;
    loadingAtlasId = null;
    running = false;
    rafId = null;
    lastRafTime = 0;
    placeholderTime = 0;
    // Performance telemetry
    rafTickCount = 0;
    frameSamples = [];
    maxFrameMs = 0;
    sceneChangeHandler = null;
    handleVisibilityChange = () => {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        this.cancelRaf();
      } else {
        this.lastRafTime = 0;
        this.scheduleRaf();
      }
    };
    handleWindowResize = () => {
      this.syncLayout();
      if (!this.running) {
        this.renderOnce(0);
      }
    };
    constructor(options) {
      this.atlasCache = new AtlasCache({ baseUrl: options?.atlasBaseUrl });
    }
    getAtlasCache() {
      return this.atlasCache;
    }
    getActiveScene() {
      return this.activeScene;
    }
    setSceneChangeHandler(handler) {
      this.sceneChangeHandler = handler;
    }
    getDiagnostics() {
      const layout = this.batcher.getLayout();
      const avg = this.frameSamples.length > 0 ? this.frameSamples.reduce((acc, v) => acc + v, 0) / this.frameSamples.length : 0;
      return Object.freeze({
        backend: this.batcher.getBackend(),
        activeScene: this.activeScene,
        logicalWidth: LOGICAL_WIDTH,
        logicalHeight: LOGICAL_HEIGHT,
        integerScale: layout.scale,
        running: this.running && this.rafId !== null,
        rafTickCount: this.rafTickCount,
        avgFrameMs: Number(avg.toFixed(3)),
        maxFrameMs: Number(this.maxFrameMs.toFixed(3)),
        atlasReady: this.activeAtlas !== null,
        atlas: this.atlasCache.getDiagnostics()
      });
    }
    mount(canvas) {
      this.canvas = canvas;
      this.batcher.mount(canvas);
      this.syncLayout();
      if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
        this.resizeObserver = new ResizeObserver(() => this.syncLayout());
        this.resizeObserver.observe(canvas.parentElement);
      }
      if (typeof window !== "undefined") {
        window.addEventListener("resize", this.handleWindowResize);
      }
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", this.handleVisibilityChange);
      }
      if (canvas.parentElement && !this.placeholderBannerEl) {
        const card = document.createElement("div");
        card.className = "mwi-pw-upcoming-card";
        card.style.display = "none";
        canvas.parentElement.appendChild(card);
        this.placeholderBannerEl = card;
      }
      void this.ensureSceneAtlas(this.activeScene);
    }
    setState(state) {
      this.state = state;
      this.bossArena.onStateUpdate(state);
      if (this.pinnedScene === null) {
        const target = state.zone === "combat" ? "combat" : this.activeScene;
        if (target !== this.activeScene) {
          this.switchScene(target, false);
        }
      }
    }
    /**
     * Switches active full-screen scene.
     * Explicitly evicts & deletes previous scene GPU textures (`gl.deleteTexture`).
     */
    switchScene(zone, pin = true) {
      if (pin) {
        this.pinnedScene = zone;
      }
      if (this.activeScene === zone && (zone !== "combat" || this.activeAtlas !== null)) {
        this.syncPlaceholderBanner();
        return;
      }
      this.activeScene = zone;
      const neededAtlasId = zone === "combat" ? this.bossArena.atlasId : null;
      const gl = this.batcher.getWebGLContext();
      this.atlasCache.evictExcept(gl, neededAtlasId);
      if (neededAtlasId === null) {
        this.activeAtlas = null;
        this.activeTexture = null;
      }
      this.syncPlaceholderBanner();
      this.sceneChangeHandler?.(zone);
      if (neededAtlasId) {
        void this.ensureSceneAtlas(zone);
      } else if (this.running) {
        this.renderOnce(0);
      }
    }
    async ensureSceneAtlas(zone) {
      if (zone !== "combat") return;
      const sceneId = this.bossArena.atlasId;
      if (this.activeAtlas?.sceneId === sceneId && (this.batcher.getBackend() !== "webgl2" || this.activeTexture)) {
        return;
      }
      if (this.loadingAtlasId === sceneId) return;
      this.loadingAtlasId = sceneId;
      try {
        const loaded = await this.atlasCache.loadAtlas(sceneId);
        if (this.activeScene !== "combat") {
          this.atlasCache.evictScene(this.batcher.getWebGLContext(), sceneId);
          return;
        }
        const gl = this.batcher.getWebGLContext();
        this.activeAtlas = loaded;
        this.activeTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
        this.batcher.bindAtlas(loaded, this.activeTexture);
        this.renderOnce(0);
      } catch {
      } finally {
        if (this.loadingAtlasId === sceneId) {
          this.loadingAtlasId = null;
        }
      }
    }
    start() {
      if (this.running) return;
      this.running = true;
      this.lastRafTime = 0;
      this.syncLayout();
      this.syncPlaceholderBanner();
      void this.ensureSceneAtlas(this.activeScene);
      if (typeof document === "undefined" || document.visibilityState !== "hidden") {
        this.scheduleRaf();
      }
    }
    stop() {
      this.running = false;
      this.cancelRaf();
    }
    destroy() {
      this.stop();
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", this.handleWindowResize);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", this.handleVisibilityChange);
      }
      this.atlasCache.disposeAll(this.batcher.getWebGLContext());
      this.batcher.destroy();
      this.placeholderBannerEl?.remove();
      this.placeholderBannerEl = null;
      this.canvas = null;
    }
    scheduleRaf() {
      if (this.rafId !== null || !this.running) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      if (typeof requestAnimationFrame === "undefined") return;
      this.rafId = requestAnimationFrame(this.onFrame);
    }
    cancelRaf() {
      if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
    onFrame = (now) => {
      this.rafId = null;
      if (!this.running) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      this.rafTickCount += 1;
      const dtSec = this.lastRafTime > 0 ? Math.min(0.05, (now - this.lastRafTime) / 1e3) : 1 / 60;
      this.lastRafTime = now;
      const t0 = typeof performance !== "undefined" ? performance.now() : now;
      this.renderOnce(dtSec);
      const frameMs = (typeof performance !== "undefined" ? performance.now() : now) - t0;
      this.frameSamples.push(frameMs);
      if (this.frameSamples.length > 120) {
        this.frameSamples.shift();
      }
      if (frameMs > this.maxFrameMs) {
        this.maxFrameMs = frameMs;
      }
      this.scheduleRaf();
    };
    renderOnce(dtSec) {
      if (!this.canvas) return;
      this.batcher.beginFrame(0.028, 0.032, 0.078);
      if (this.activeScene === "combat") {
        this.bossArena.update(dtSec);
        if (this.activeAtlas) {
          this.batcher.bindAtlas(this.activeAtlas, this.activeTexture);
          this.bossArena.render(this.batcher, this.state);
        } else {
          this.batcher.drawPlaceholderBackdrop(this.placeholderTime, "#7ec8ff");
        }
      } else {
        this.placeholderTime += dtSec;
        const meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
        this.batcher.drawPlaceholderBackdrop(this.placeholderTime, meta.accent);
      }
    }
    syncLayout() {
      if (!this.canvas) return;
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : typeof window !== "undefined" ? window.innerWidth : LOGICAL_WIDTH;
      const h = parent ? parent.clientHeight : typeof window !== "undefined" ? window.innerHeight : LOGICAL_HEIGHT;
      if (w > 0 && h > 0) {
        this.batcher.resizeToContainer(w, h);
      }
    }
    syncPlaceholderBanner() {
      const el = this.placeholderBannerEl;
      if (!el) return;
      if (this.activeScene === "combat") {
        el.style.display = "none";
        return;
      }
      const meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
      el.style.display = "flex";
      el.innerHTML = "";
      const badge = document.createElement("div");
      badge.className = "mwi-pw-upcoming-badge";
      badge.textContent = "PHASE 2+ UPCOMING SCENE";
      const title = document.createElement("div");
      title.className = "mwi-pw-upcoming-title";
      title.textContent = `${meta.labelCn} \xB7 ${meta.labelEn}`;
      const desc = document.createElement("div");
      desc.className = "mwi-pw-upcoming-desc";
      desc.textContent = "Previous Boss Arena GPU texture evicted (gl.deleteTexture). Dedicated Hi-Bit art atlas for this skill scene is scheduled for upcoming phases.";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mwi-pw-hud-btn";
      btn.textContent = "\u2694 \u8FD4\u56DE Boss \u6218\u9635 / Return to Boss Arena";
      btn.addEventListener("click", () => this.switchScene("combat", true));
      el.append(badge, title, desc, btn);
    }
  };

  // src/scenes/mini-overworld.ts
  var OVERWORLD_REGIONS = Object.freeze([
    {
      zone: "combat",
      category: "flagship",
      status: "active",
      icon: "\u2694",
      subtitle: "Phase 1 Flagship \xB7 Hi-Bit WebGL2 Arena"
    },
    { zone: "milking", category: "gathering", status: "upcoming", icon: "\u{1F95B}", subtitle: "Upcoming \xB7 Sacred Pasture" },
    { zone: "foraging", category: "gathering", status: "upcoming", icon: "\u{1F33F}", subtitle: "Upcoming \xB7 Starlit Garden" },
    { zone: "woodcutting", category: "gathering", status: "upcoming", icon: "\u{1FA93}", subtitle: "Upcoming \xB7 Ancient Grove" },
    { zone: "cheesesmithing", category: "production", status: "upcoming", icon: "\u{1F528}", subtitle: "Upcoming \xB7 Cheese Forge" },
    { zone: "crafting", category: "production", status: "upcoming", icon: "\u{1F3F9}", subtitle: "Upcoming \xB7 Artisan Bench" },
    { zone: "tailoring", category: "production", status: "upcoming", icon: "\u{1F9F5}", subtitle: "Upcoming \xB7 Astral Loom" },
    { zone: "cooking", category: "production", status: "upcoming", icon: "\u{1F373}", subtitle: "Upcoming \xB7 Hearth Kitchen" },
    { zone: "brewing", category: "production", status: "upcoming", icon: "\u{1F375}", subtitle: "Upcoming \xB7 Tea Kiln" },
    { zone: "alchemy", category: "arcane", status: "upcoming", icon: "\u2697", subtitle: "Upcoming \xB7 Alchemy Lab" },
    { zone: "enhancing", category: "arcane", status: "upcoming", icon: "\u2726", subtitle: "Upcoming \xB7 Enhancement Altar" },
    { zone: "labyrinth", category: "arcane", status: "upcoming", icon: "\u{1F3DB}", subtitle: "Upcoming \xB7 Shroud Labyrinth" },
    { zone: "market", category: "arcane", status: "upcoming", icon: "\u2696", subtitle: "Upcoming \xB7 Galactic Market" }
  ]);
  var MiniOverworldDrawer = class {
    callbacks;
    rootEl = null;
    open = false;
    activeZone = "combat";
    liveZone = "combat";
    cardButtons = /* @__PURE__ */ new Map();
    constructor(callbacks) {
      this.callbacks = callbacks;
    }
    mount(container) {
      if (this.rootEl) return;
      const backdrop = document.createElement("div");
      backdrop.id = "mwi-pw-overworld-drawer";
      backdrop.className = "mwi-pw-overworld-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-label", "Mini-Overworld Map");
      backdrop.setAttribute("aria-hidden", "true");
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) {
          this.close();
        }
      });
      const panel = document.createElement("div");
      panel.className = "mwi-pw-overworld-panel";
      const header = document.createElement("div");
      header.className = "mwi-pw-overworld-header";
      const titleWrap = document.createElement("div");
      const title = document.createElement("div");
      title.className = "mwi-pw-overworld-title";
      title.textContent = "\u{1F5FA} \u94F6\u6CB3\u50CF\u7D20\u754C \xB7 MINI-OVERWORLD";
      const sub = document.createElement("div");
      sub.className = "mwi-pw-overworld-sub";
      sub.textContent = "Phase 1 Flagship: Boss Arena Active \xB7 12 Skill Scenes Queued";
      titleWrap.append(title, sub);
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close";
      closeBtn.textContent = "\u2715";
      closeBtn.title = "Close Mini-Overworld";
      closeBtn.addEventListener("click", () => this.close());
      header.append(titleWrap, closeBtn);
      const grid = document.createElement("div");
      grid.className = "mwi-pw-overworld-grid";
      for (const region of OVERWORLD_REGIONS) {
        const meta = ZONE_MAP[region.zone];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mwi-pw-region-card mwi-pw-region-${region.status}`;
        btn.setAttribute("data-overworld-zone", region.zone);
        const topRow = document.createElement("div");
        topRow.className = "mwi-pw-region-top";
        const iconName = document.createElement("span");
        iconName.className = "mwi-pw-region-name";
        iconName.textContent = `${region.icon} ${meta.labelCn} \xB7 ${meta.labelEn}`;
        const badge = document.createElement("span");
        badge.className = `mwi-pw-region-badge mwi-pw-badge-${region.status}`;
        badge.textContent = region.status === "active" ? "ACTIVE" : "UPCOMING";
        topRow.append(iconName, badge);
        const desc = document.createElement("div");
        desc.className = "mwi-pw-region-desc";
        desc.textContent = region.subtitle;
        btn.append(topRow, desc);
        btn.addEventListener("click", () => {
          this.callbacks.onSelectZone(region.zone);
          this.close();
        });
        this.cardButtons.set(region.zone, btn);
        grid.appendChild(btn);
      }
      panel.append(header, grid);
      backdrop.appendChild(panel);
      container.appendChild(backdrop);
      this.rootEl = backdrop;
      this.syncCards();
    }
    isOpen() {
      return this.open;
    }
    openDrawer() {
      this.open = true;
      this.rootEl?.classList.add("mwi-pw-overworld-open");
      this.rootEl?.setAttribute("aria-hidden", "false");
      this.syncCards();
    }
    close() {
      if (!this.open) return;
      this.open = false;
      this.rootEl?.classList.remove("mwi-pw-overworld-open");
      this.rootEl?.setAttribute("aria-hidden", "true");
      this.callbacks.onClose();
    }
    toggle() {
      if (this.open) {
        this.close();
      } else {
        this.openDrawer();
      }
      return this.open;
    }
    setZones(activeSceneZone, liveMirrorZone) {
      this.activeZone = activeSceneZone;
      this.liveZone = liveMirrorZone;
      this.syncCards();
    }
    syncCards() {
      for (const [zone, btn] of this.cardButtons) {
        btn.classList.toggle("mwi-pw-region-selected", zone === this.activeZone);
        btn.classList.toggle("mwi-pw-region-live", zone === this.liveZone);
      }
    }
    destroy() {
      this.cardButtons.clear();
      this.rootEl?.remove();
      this.rootEl = null;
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
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: block;
}

.mwi-pw-upcoming-card {
  position: absolute;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 440px;
  padding: 22px 26px;
  text-align: center;
  background: rgba(11, 14, 29, 0.9);
  border: 2px solid #4e63a8;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7), inset 0 0 0 2px #1c2444;
}

.mwi-pw-upcoming-badge {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
  color: #ffd166;
  background: rgba(56, 42, 16, 0.8);
  border: 1px solid #b58932;
}

.mwi-pw-upcoming-title {
  font-size: 20px;
  font-weight: 700;
  color: #e6ecff;
}

.mwi-pw-upcoming-desc {
  font-size: 12px;
  line-height: 1.5;
  color: #a6b4de;
}

.mwi-pw-overworld-backdrop {
  position: absolute;
  inset: 0;
  z-index: 6;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 56px 20px 20px 20px;
  background: rgba(5, 7, 17, 0.72);
  backdrop-filter: blur(2px);
}

.mwi-pw-overworld-backdrop.mwi-pw-overworld-open {
  display: flex;
}

.mwi-pw-overworld-panel {
  width: min(760px, 94vw);
  max-height: min(620px, 84vh);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 18px;
  background: #0d1124;
  border: 2px solid #6ba6e8;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.82), inset 0 0 0 2px #1f284c;
  overflow-y: auto;
}

.mwi-pw-overworld-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 2px solid #25305a;
}

.mwi-pw-overworld-title {
  font-size: 15px;
  font-weight: 700;
  color: #8ad4ff;
  letter-spacing: 0.5px;
}

.mwi-pw-overworld-sub {
  margin-top: 3px;
  font-size: 11px;
  color: #9aa8d4;
}

.mwi-pw-overworld-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 8px;
}

.mwi-pw-region-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 11px;
  text-align: left;
  font-family: inherit;
  color: #dbe4ff;
  background: #141a33;
  border: 2px solid #2b3763;
  cursor: pointer;
}

.mwi-pw-region-card:hover {
  background: #1c2447;
  border-color: #7ec8ff;
}

.mwi-pw-region-card.mwi-pw-region-active {
  background: linear-gradient(180deg, #271b4a 0%, #171834 100%);
  border-color: #e8a848;
  box-shadow: 0 0 12px rgba(232, 168, 72, 0.28);
}

.mwi-pw-region-card.mwi-pw-region-selected {
  border-color: #7ec8ff;
  box-shadow: inset 0 0 0 1px #7ec8ff;
}

.mwi-pw-region-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.mwi-pw-region-name {
  font-size: 12px;
  font-weight: 700;
  color: #eef3ff;
}

.mwi-pw-region-badge {
  padding: 1px 6px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.mwi-pw-badge-active {
  color: #161124;
  background: #ffd166;
}

.mwi-pw-badge-upcoming {
  color: #9aa8d4;
  background: #1e274a;
  border: 1px solid #354375;
}

.mwi-pw-region-desc {
  font-size: 11px;
  color: #98a6d4;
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
    overworldDrawer = null;
    mountObserver = null;
    observerRafId = null;
    lastMirrorZone = "idle";
    handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (this.overworldDrawer?.isOpen()) {
          this.overworldDrawer.close();
        } else if (this.open) {
          this.close();
        }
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
          if (this.observerRafId !== null) return;
          const schedule = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16);
          this.observerRafId = schedule(() => {
            this.observerRafId = null;
            if (!document.getElementById(TOGGLE_BTN_ID)) {
              this.ensureToggleButton();
            }
          });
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
      this.overworldDrawer?.close();
      this.overlayEl?.classList.remove("mwi-pw-open");
      this.overlayEl?.setAttribute("aria-hidden", "true");
      this.engine.stop();
    }
    openOverworld() {
      if (!this.open) this.openWorld();
      this.overworldDrawer?.openDrawer();
    }
    closeOverworld() {
      this.overworldDrawer?.close();
    }
    toggleOverworld() {
      if (!this.open) this.openWorld();
      return this.overworldDrawer?.toggle() ?? false;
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
      this.lastMirrorZone = state.zone;
      this.engine.setState(state);
      this.overworldDrawer?.setZones(
        this.engine.getActiveScene?.() ?? "combat",
        state.zone
      );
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
      if (this.observerRafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(this.observerRafId);
        this.observerRafId = null;
      }
      this.overworldDrawer?.destroy();
      this.overworldDrawer = null;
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
      const overworldBtn = document.createElement("button");
      overworldBtn.type = "button";
      overworldBtn.id = "mwi-pw-overworld-btn";
      overworldBtn.className = "mwi-pw-hud-btn";
      overworldBtn.textContent = "\u{1F5FA} \u4E16\u754C\u5730\u56FE / Map";
      overworldBtn.title = "Open Mini-Overworld Region Map";
      overworldBtn.addEventListener("click", () => this.toggleOverworld());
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
      rightGroup.append(overworldBtn, modeBtn, closeBtn);
      hud.append(leftGroup, rightGroup);
      const stage = document.createElement("div");
      stage.className = "mwi-pw-stage";
      const canvas = document.createElement("canvas");
      canvas.className = "mwi-pw-canvas";
      stage.appendChild(canvas);
      overlay.append(hud, stage);
      document.body?.appendChild(overlay);
      const drawer = new MiniOverworldDrawer({
        onSelectZone: (zone) => {
          this.engine.switchScene?.(zone, true);
          drawer.setZones(zone, this.lastMirrorZone);
        },
        onClose: () => {
        }
      });
      drawer.mount(overlay);
      this.overlayEl = overlay;
      this.statusDotEl = statusDot;
      this.statusTextEl = statusText;
      this.modeBtnEl = modeBtn;
      this.overworldDrawer = drawer;
      this.engine.setSceneChangeHandler?.((zone) => {
        this.overworldDrawer?.setZones(zone, this.lastMirrorZone);
      });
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
    const engine = new SceneManager();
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
      version: true ? "0.4.0" : "0.4.0",
      openWorld: () => shell.openWorld(),
      closeWorld: () => shell.close(),
      toggleWorld: () => shell.toggleWorld(),
      openOverworld: () => shell.openOverworld(),
      closeOverworld: () => shell.closeOverworld(),
      toggleOverworld: () => shell.toggleOverworld(),
      switchScene: (zone) => engine.switchScene(zone, true),
      setMode: (mode) => shell.setMode(mode),
      getState: () => mirror.getState(),
      setMockState: (override) => mirror.setOverrideState(override),
      setDemoMode: (enabled) => mirror.setDemoMode(enabled),
      pushCombatEvent: (event) => mirror.pushCombatEvent(event),
      getDiagnostics: () => engine.getDiagnostics()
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
