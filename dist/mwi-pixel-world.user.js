// ==UserScript==
// @name         MWI · Bifrost
// @name:zh-CN   MWI · Bifrost（彩虹桥 · 像素世界）
// @namespace    https://milkywayidle.com/mwi-bifrost
// @version      0.29.0
// @description  Hi-Bit WebGL2 live pixel world for Milky Way Idle — 1:1 real-time mirror of all 13 skills, combat, labyrinth & 8-layer paper-doll gear. Zero UI skinning, strictly read-only (0 ws.send).
// @description:zh-CN 银河奶牛放置（Milky Way Idle）高精像素世界插件（MWI · Hugunn 姐妹套件）——WebGL2 原生渲染，1:1 实时同步全部 13 项技能、战斗、迷宫与 8 层纸娃娃装备，零侵入原生 UI，严格只读安全（0 ws.send）。
// @author       adudu
// @license      MIT
// @homepageURL  https://github.com/xiahuaaaa/mwi-pixel-world
// @icon         data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%20shape-rendering%3D%22crispEdges%22%3E%3Crect%20width%3D%2216%22%20height%3D%2216%22%20rx%3D%223%22%20fill%3D%22%23121426%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%222%22%20width%3D%221%22%20height%3D%223%22%20fill%3D%22%23fff4c2%22%2F%3E%3Crect%20x%3D%2210%22%20y%3D%223%22%20width%3D%223%22%20height%3D%221%22%20fill%3D%22%23fff4c2%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%223%22%20width%3D%221%22%20height%3D%221%22%20fill%3D%22%2393c5fd%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%227%22%20width%3D%226%22%20height%3D%221%22%20fill%3D%22%23ff5c77%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%228%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ff5c77%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%228%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ff5c77%22%2F%3E%3Crect%20x%3D%222%22%20y%3D%229%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%23ff5c77%22%2F%3E%3Crect%20x%3D%2213%22%20y%3D%229%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%23ff5c77%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%228%22%20width%3D%226%22%20height%3D%221%22%20fill%3D%22%23ffd166%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%229%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ffd166%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%229%22%20width%3D%222%22%20height%3D%221%22%20fill%3D%22%23ffd166%22%2F%3E%3Crect%20x%3D%223%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%23ffd166%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%23ffd166%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%229%22%20width%3D%226%22%20height%3D%221%22%20fill%3D%22%234ade80%22%2F%3E%3Crect%20x%3D%224%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%234ade80%22%2F%3E%3Crect%20x%3D%2211%22%20y%3D%2210%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%234ade80%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%2210%22%20width%3D%226%22%20height%3D%221%22%20fill%3D%22%2338bdf8%22%2F%3E%3Crect%20x%3D%225%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%2338bdf8%22%2F%3E%3Crect%20x%3D%2210%22%20y%3D%2211%22%20width%3D%221%22%20height%3D%222%22%20fill%3D%22%2338bdf8%22%2F%3E%3Crect%20x%3D%226%22%20y%3D%2211%22%20width%3D%224%22%20height%3D%221%22%20fill%3D%22%23a78bfa%22%2F%3E%3Crect%20x%3D%221%22%20y%3D%2212%22%20width%3D%223%22%20height%3D%222%22%20fill%3D%22%232a2f52%22%2F%3E%3Crect%20x%3D%2212%22%20y%3D%2212%22%20width%3D%223%22%20height%3D%222%22%20fill%3D%22%232a2f52%22%2F%3E%3C%2Fsvg%3E
// @match        https://www.milkywayidle.com/*
// @match        https://test.milkywayidle.com/*
// @match        https://www.milkywayidlecn.com/*
// @match        https://test.milkywayidlecn.com/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      fastly.jsdelivr.net
// @connect      cdn.jsdelivr.net
// @connect      raw.githubusercontent.com
// @run-at       document-idle
// ==/UserScript==

"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

  // src/assets/atlas-cache.ts
  var ATLAS_FETCH_TIMEOUT_MS = 6e3;
  var DEFAULT_ATLAS_BASE_URLS = Object.freeze([
    "https://fastly.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/assets/atlases",
    "https://cdn.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/assets/atlases",
    "https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/assets/atlases"
  ]);
  var DEFAULT_ATLAS_BASE_URL = DEFAULT_ATLAS_BASE_URLS[0];
  var ANIMATED_MONSTER_ATLAS_IDS = Object.freeze([
    "monsters-animated",
    "monsters-animated-2",
    "monsters-animated-3",
    "monsters-animated-4",
    "monsters-animated-5"
  ]);
  var ATLAS_SCHEMA_VERSIONS = Object.freeze({
    "boss-arena": 2,
    monsters: 2,
    "monsters-animated": 3,
    "monsters-animated-2": 2,
    "monsters-animated-3": 2,
    "monsters-animated-4": 2,
    "monsters-animated-5": 1,
    "vfx-flipbooks": 6,
    "hero-paperdoll": 1,
    "arcane-sanctuary": 3,
    "indoor-workshop": 4,
    "wilds-town": 3
  });
  var ATLAS_REQUIRED_FRAMES = Object.freeze({
    "boss-arena": Object.freeze(["backdrop_cavern", "hero_magic_idle_0"]),
    monsters: Object.freeze(["magnetic_golem", "shadow_archer", "mimic", "siren", "cyclops"]),
    "monsters-animated": Object.freeze([
      "shadow_archer_idle_0",
      "evergreen_dragon_idle_0",
      "infernal_warlock_idle_0",
      "soul_hunter_idle_0",
      "mimic_idle_0",
      "elder_dragon_idle_0",
      "demonic_overlord_idle_0",
      "the_kraken_idle_0",
      "abyssal_imp_idle_0"
    ]),
    "monsters-animated-2": Object.freeze([
      "chronofrost_sorcerer_idle_0",
      "captain_fishhook_idle_0",
      "enchanted_king_idle_0",
      "enchanted_queen_idle_0",
      "the_watcher_idle_0",
      "gobo_chieftain_idle_0",
      "marine_huntress_idle_0",
      "deranged_jester_idle_0",
      "manticore_idle_0",
      "griffin_idle_0",
      "centaur_archer_idle_0",
      "red_panda_idle_0"
    ]),
    "monsters-animated-3": Object.freeze([
      "enchanted_knight_idle_0",
      "enchanted_pawn_idle_0",
      "juggler_idle_0",
      "orion_idle_0",
      "leo_idle_0",
      "taurus_idle_0",
      "gemini_idle_0",
      "pegasus_idle_0",
      "draco_idle_0",
      "enchanted_rook_idle_0",
      "magnetic_golem_idle_0",
      "flame_sorcerer_idle_0",
      "werewolf_idle_0"
    ]),
    "monsters-animated-4": Object.freeze([
      "anchor_shark_idle_0",
      "treant_idle_0",
      "dodocamel_idle_0",
      "gobo_boomy_idle_0",
      "gobo_smashy_idle_0",
      "veyes_idle_0",
      "alligator_idle_0",
      "polar_bear_idle_0"
    ]),
    "monsters-animated-5": Object.freeze([
      "gummy_bear_idle_0",
      "panda_idle_0",
      "squawker_idle_0",
      "trial_badger_idle_0"
    ]),
    "vfx-flipbooks": Object.freeze([
      "vfx_vine_eruption_0",
      "vfx_toxic_bloom_0",
      "vfx_crescent_slash_0",
      "vfx_heal_pillar_0",
      "vfx_hit_spark_0",
      "vfx_auto_stab_0",
      "vfx_auto_slash_0",
      "vfx_auto_smash_0",
      "vfx_auto_ranged_0",
      "vfx_auto_magic_fire_0",
      "vfx_auto_magic_water_0",
      "vfx_auto_magic_nature_0",
      "vfx_ab_poke_0",
      "vfx_ab_impale_0",
      "vfx_ab_puncture_0",
      "vfx_ab_penetrating_strike_0",
      "vfx_ab_scratch_0",
      "vfx_ab_cleave_0",
      "vfx_ab_maim_0",
      "vfx_ab_crippling_slash_0",
      "vfx_ab_smack_0",
      "vfx_ab_sweep_0",
      "vfx_ab_stunning_blow_0",
      "vfx_ab_fracturing_impact_0",
      "vfx_ab_shield_bash_0",
      "vfx_ab_quick_shot_0",
      "vfx_ab_aqua_arrow_0",
      "vfx_ab_flame_arrow_0",
      "vfx_ab_rain_of_arrows_0",
      "vfx_ab_silencing_shot_0",
      "vfx_ab_steady_shot_0",
      "vfx_ab_pestilent_shot_0",
      "vfx_ab_penetrating_shot_0",
      "vfx_ab_water_strike_0",
      "vfx_ab_ice_spear_0",
      "vfx_ab_frost_surge_0",
      "vfx_ab_mana_spring_0",
      "vfx_ab_entangle_0",
      "vfx_ab_toxic_pollen_0",
      "vfx_ab_natures_veil_0",
      "vfx_ab_life_drain_0",
      "vfx_ab_fireball_0",
      "vfx_ab_flame_blast_0",
      "vfx_ab_firestorm_0",
      "vfx_ab_smoke_burst_0",
      "vfx_ab_minor_heal_0",
      "vfx_ab_heal_0",
      "vfx_ab_quick_aid_0",
      "vfx_ab_rejuvenate_0",
      "vfx_ab_taunt_0",
      "vfx_ab_provoke_0",
      "vfx_ab_toughness_0",
      "vfx_ab_elusiveness_0",
      "vfx_ab_precision_0",
      "vfx_ab_berserk_0",
      "vfx_ab_frenzy_0",
      "vfx_ab_elemental_affinity_0",
      "vfx_ab_spike_shell_0",
      "vfx_ab_retribution_0",
      "vfx_ab_vampirism_0",
      "vfx_ab_revive_0",
      "vfx_ab_insanity_0",
      "vfx_ab_invincible_0",
      "vfx_ab_fierce_aura_0",
      "vfx_ab_aqua_aura_0",
      "vfx_ab_sylvan_aura_0",
      "vfx_ab_flame_aura_0",
      "vfx_ab_speed_aura_0",
      "vfx_ab_critical_aura_0",
      "vfx_ab_dragonbreath_0",
      "vfx_ab_meteor_shower_0"
    ]),
    "hero-paperdoll": Object.freeze([
      "hero_base_f0",
      "hero_base_f2",
      "layer_cape_f0",
      "layer_legs_f0",
      "layer_feet_f0",
      "layer_torso_plate_f0",
      "layer_torso_robe_f0",
      "layer_hands_f0",
      "layer_head_helm",
      "layer_head_hood",
      "layer_head_chef",
      "layer_head_crown",
      "layer_head_hat"
    ]),
    "arcane-sanctuary": Object.freeze([
      "hero_enhancing_0",
      "hero_enhancing_2",
      "hero_alchemy_0",
      "hero_alchemy_2",
      "burst_celestial_0",
      "burst_crack_0"
    ]),
    "indoor-workshop": Object.freeze([
      "hero_smithing_0",
      "hero_cheesemaking_0",
      "hero_crafting_0",
      "hero_tailoring_0",
      "hero_cooking_0",
      "hero_brewing_0",
      "station_cheese_press",
      "cheese_burble",
      "cheese_eternal",
      "burst_spark_0"
    ]),
    "wilds-town": Object.freeze([
      "hero_woodcutting_0",
      "hero_foraging_0",
      "hero_milking_0",
      "burst_spark_0"
    ])
  });
  function getExpectedAtlasVersion(sceneId, options) {
    return options?.expectedVersion ?? ATLAS_SCHEMA_VERSIONS[sceneId] ?? 1;
  }
  __name(getExpectedAtlasVersion, "getExpectedAtlasVersion");
  function isManifestCompatible(sceneId, manifest, options) {
    if (!manifest || typeof manifest !== "object" || !manifest.frames) return false;
    const expectedVersion = getExpectedAtlasVersion(sceneId, options);
    if (typeof manifest.version !== "number" || manifest.version < expectedVersion) {
      return false;
    }
    const required = options?.requiredFrames ?? ATLAS_REQUIRED_FRAMES[sceneId] ?? [];
    for (const frameName of required) {
      if (!manifest.frames[frameName]) {
        return false;
      }
    }
    return true;
  }
  __name(isManifestCompatible, "isManifestCompatible");
  var IDB_NAME = "mwi_pixel_world_atlas_cache_v1";
  var IDB_STORE = "atlases";
  var ITEM_PIXELS_STORE = "item_pixels";
  var IDB_VERSION = 2;
  function normalizeBaseUrl(url) {
    if (!url || typeof url !== "string") return null;
    const trimmed = url.trim().replace(/\/+$/, "");
    return trimmed.length > 0 ? trimmed : null;
  }
  __name(normalizeBaseUrl, "normalizeBaseUrl");
  function resolveAtlasBaseUrls(explicitBase, stickyBase) {
    const candidates = [];
    const seen = /* @__PURE__ */ new Set();
    const push = /* @__PURE__ */ __name((url) => {
      const normalized = normalizeBaseUrl(url);
      if (!normalized || seen.has(normalized)) return;
      seen.add(normalized);
      candidates.push(normalized);
    }, "push");
    push(stickyBase);
    push(explicitBase);
    if (typeof window !== "undefined") {
      push(window.__MWI_PIXEL_WORLD_ATLAS_BASE__);
    }
    for (const base of DEFAULT_ATLAS_BASE_URLS) {
      push(base);
    }
    return Object.freeze(candidates);
  }
  __name(resolveAtlasBaseUrls, "resolveAtlasBaseUrls");
  var AtlasRequestTimeoutError = class extends Error {
    static {
      __name(this, "AtlasRequestTimeoutError");
    }
    constructor(message) {
      super(message);
      this.name = "AtlasRequestTimeoutError";
    }
  };
  function gmRequest(url, responseType, timeoutMs = ATLAS_FETCH_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== "function") {
        reject(new Error("GM_xmlhttpRequest unavailable"));
        return;
      }
      GM_xmlhttpRequest({
        method: "GET",
        url,
        responseType,
        timeout: timeoutMs,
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
        },
        ontimeout() {
          reject(new AtlasRequestTimeoutError(`GM_xmlhttpRequest timeout (${timeoutMs}ms) for ${url}`));
        }
      });
    });
  }
  __name(gmRequest, "gmRequest");
  async function fetchWithTimeout(url, timeoutMs = ATLAS_FETCH_TIMEOUT_MS) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    let timer = null;
    if (controller) {
      timer = setTimeout(() => {
        controller.abort();
      }, timeoutMs);
    }
    try {
      const resp = await fetch(url, {
        cache: "no-cache",
        ...controller ? { signal: controller.signal } : {}
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} loading ${url}`);
      }
      return resp;
    } catch (err) {
      if (controller?.signal.aborted) {
        throw new AtlasRequestTimeoutError(`fetch timeout (${timeoutMs}ms) for ${url}`);
      }
      throw err;
    } finally {
      if (timer !== null) {
        clearTimeout(timer);
      }
    }
  }
  __name(fetchWithTimeout, "fetchWithTimeout");
  async function fetchTextSafe(url, timeoutMs = ATLAS_FETCH_TIMEOUT_MS) {
    if (typeof GM_xmlhttpRequest === "function") {
      try {
        return await gmRequest(url, "text", timeoutMs);
      } catch (err) {
        if (err instanceof AtlasRequestTimeoutError) {
          throw err;
        }
      }
    }
    const resp = await fetchWithTimeout(url, timeoutMs);
    return resp.text();
  }
  __name(fetchTextSafe, "fetchTextSafe");
  async function fetchBlobSafe(url, timeoutMs = ATLAS_FETCH_TIMEOUT_MS) {
    if (typeof GM_xmlhttpRequest === "function") {
      try {
        const blob = await gmRequest(url, "blob", timeoutMs);
        if (blob && blob.size > 0) return blob;
      } catch (err) {
        if (err instanceof AtlasRequestTimeoutError) {
          throw err;
        }
      }
    }
    const resp = await fetchWithTimeout(url, timeoutMs);
    return resp.blob();
  }
  __name(fetchBlobSafe, "fetchBlobSafe");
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
  __name(decodeImageBlob, "decodeImageBlob");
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
          if (!db.objectStoreNames.contains(ITEM_PIXELS_STORE)) {
            db.createObjectStore(ITEM_PIXELS_STORE, { keyPath: "slug" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  __name(openAtlasDb, "openAtlasDb");
  async function idbGet(storeName, key) {
    const db = await openAtlasDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        if (!db.objectStoreNames.contains(storeName)) {
          db.close();
          resolve(null);
          return;
        }
        const req = db.transaction(storeName, "readonly").objectStore(storeName).get(key);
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
  __name(idbGet, "idbGet");
  async function idbPut(storeName, record) {
    const db = await openAtlasDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        if (!db.objectStoreNames.contains(storeName)) {
          db.close();
          resolve();
          return;
        }
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).put(record);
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
  __name(idbPut, "idbPut");
  var AtlasCache = class {
    static {
      __name(this, "AtlasCache");
    }
    baseUrlOverride;
    timeoutMs;
    memoryCache = /* @__PURE__ */ new Map();
    gpuTextures = /* @__PURE__ */ new Map();
    inflight = /* @__PURE__ */ new Map();
    stickyBaseUrl = null;
    lastLoadSource = null;
    deletedTextureCount = 0;
    idbHits = 0;
    networkLoads = 0;
    constructor(options) {
      this.baseUrlOverride = options?.baseUrl;
      this.timeoutMs = typeof options?.timeoutMs === "number" && options.timeoutMs > 0 ? options.timeoutMs : ATLAS_FETCH_TIMEOUT_MS;
    }
    getBaseUrl() {
      return this.getCandidateBaseUrls()[0] ?? DEFAULT_ATLAS_BASE_URL;
    }
    getCandidateBaseUrls() {
      return resolveAtlasBaseUrls(this.baseUrlOverride, this.stickyBaseUrl);
    }
    getStickyBaseUrl() {
      return this.stickyBaseUrl;
    }
    getDiagnostics() {
      return Object.freeze({
        lastLoadSource: this.lastLoadSource,
        loadedScenes: Object.freeze([...this.memoryCache.keys()]),
        activeGpuScenes: Object.freeze([...this.gpuTextures.keys()]),
        deletedTextureCount: this.deletedTextureCount,
        idbHits: this.idbHits,
        networkLoads: this.networkLoads,
        stickyBaseUrl: this.stickyBaseUrl
      });
    }
    async loadAtlas(sceneId, options) {
      const cached = this.memoryCache.get(sceneId);
      if (cached && isManifestCompatible(sceneId, cached.manifest, options)) {
        this.lastLoadSource = "memory";
        return cached;
      }
      const existing = this.inflight.get(sceneId);
      if (existing) return existing;
      const promise = this.loadAtlasInternal(sceneId, options).finally(() => {
        this.inflight.delete(sceneId);
      });
      this.inflight.set(sceneId, promise);
      return promise;
    }
    async loadAtlasInternal(sceneId, options) {
      const expectedVersion = getExpectedAtlasVersion(sceneId, options);
      const cacheKey = `${sceneId}:v${expectedVersion}`;
      const idbRecord = await idbGet(IDB_STORE, cacheKey);
      if (idbRecord && idbRecord.blob && isManifestCompatible(sceneId, idbRecord.manifest, options)) {
        try {
          const image = await decodeImageBlob(idbRecord.blob);
          const loaded = {
            sceneId,
            manifest: idbRecord.manifest,
            image,
            source: "idb"
          };
          this.memoryCache.set(sceneId, loaded);
          this.lastLoadSource = "idb";
          this.idbHits += 1;
          return loaded;
        } catch {
        }
      }
      const candidates = this.getCandidateBaseUrls();
      const errors = [];
      for (const base of candidates) {
        try {
          const jsonUrl = `${base}/${sceneId}.json?v=${expectedVersion}`;
          const jsonText = await fetchTextSafe(jsonUrl, this.timeoutMs);
          const manifest = JSON.parse(jsonText);
          if (!manifest || typeof manifest !== "object" || !manifest.frames) {
            throw new Error(`Invalid manifest JSON from ${jsonUrl}`);
          }
          const imgFile = manifest.image || `${sceneId}.webp`;
          const imgUrl = `${base}/${imgFile}?v=${expectedVersion}`;
          const blob = await fetchBlobSafe(imgUrl, this.timeoutMs);
          const image = await decodeImageBlob(blob);
          this.stickyBaseUrl = base;
          await idbPut(IDB_STORE, {
            key: cacheKey,
            sceneId,
            manifest,
            blob,
            cachedAt: Date.now()
          });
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
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          errors.push(`${base} -> ${msg}`);
        }
      }
      throw new Error(
        `Failed to load atlas "${sceneId}" from all ${candidates.length} CDN(s): ${errors.join(" | ")}`
      );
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
     * Evicts all cached GPU textures & decoded bitmaps EXCEPT `keepSceneIds`.
     * Called automatically on every scene switch.
     */
    evictExcept(gl, keepSceneIds) {
      const toEvict = /* @__PURE__ */ new Set([
        ...this.gpuTextures.keys(),
        ...this.memoryCache.keys()
      ]);
      if (typeof keepSceneIds === "string") {
        toEvict.delete(keepSceneIds);
      } else if (Array.isArray(keepSceneIds)) {
        for (const id of keepSceneIds) {
          toEvict.delete(id);
        }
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

  // src/assets/item-pixel-atlas.ts
  var ITEM_CELL_SIZE = 24;
  var ITEM_ATLAS_SIZE = 512;
  var ITEM_ATLAS_COLS = Math.floor(ITEM_ATLAS_SIZE / ITEM_CELL_SIZE);
  var ITEM_ATLAS_CAPACITY = ITEM_ATLAS_COLS * ITEM_ATLAS_COLS;
  var ALPHA_THRESHOLD = 110;
  var OUTLINE_RGBA = Object.freeze([16, 19, 34, 255]);
  var DEFAULT_ITEM_PALETTE = Object.freeze({
    primary: Object.freeze([0.52, 0.58, 0.74]),
    highlight: Object.freeze([0.78, 0.84, 0.96]),
    shadow: Object.freeze([0.26, 0.3, 0.42])
  });
  var BAYER_2X2 = [
    -0.375,
    0.125,
    0.375,
    -0.125
  ];
  function normalizeItemSlug(itemHridOrSlug) {
    if (!itemHridOrSlug || typeof itemHridOrSlug !== "string") return null;
    const cleaned = itemHridOrSlug.trim().split("::")[0]?.replace(/^\/items\//, "").trim() ?? "";
    return cleaned ? cleaned.toLowerCase() : null;
  }
  __name(normalizeItemSlug, "normalizeItemSlug");
  function getSvgUseHref(el) {
    return el.getAttribute("href") ?? el.getAttribute("xlink:href") ?? el.href?.baseVal ?? "";
  }
  __name(getSvgUseHref, "getSvgUseHref");
  function discoverItemsSpriteUrl(root = typeof document !== "undefined" ? document : null) {
    if (!root || typeof root.querySelectorAll !== "function") return null;
    for (const el of root.querySelectorAll("svg use")) {
      const href = getSvgUseHref(el);
      if (!href || !href.includes("items_sprite")) continue;
      const base = href.split("#")[0]?.trim();
      if (base) return base;
    }
    return null;
  }
  __name(discoverItemsSpriteUrl, "discoverItemsSpriteUrl");
  async function fetchSvgSymbols(url) {
    if (!url || typeof fetch !== "function") return null;
    try {
      const resp = await fetch(url, { credentials: "same-origin" });
      return resp.ok ? extractSvgSymbols(await resp.text()) : null;
    } catch {
      return null;
    }
  }
  __name(fetchSvgSymbols, "fetchSvgSymbols");
  function extractSvgSymbols(svgText) {
    const map = /* @__PURE__ */ new Map();
    if (!svgText || typeof svgText !== "string") return map;
    const re = /<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/gi;
    let match;
    while ((match = re.exec(svgText)) !== null) {
      const attrs = match[1] ?? "";
      const innerHTML = match[2] ?? "";
      const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      if (!idMatch?.[1]) continue;
      const id = idMatch[1].trim();
      if (!id) continue;
      const vbMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
      const viewBox = vbMatch?.[1]?.trim() || "0 0 40 40";
      map.set(id, { id, viewBox, innerHTML });
    }
    return map;
  }
  __name(extractSvgSymbols, "extractSvgSymbols");
  function pixelizeRgbaBuffer(src, width = ITEM_CELL_SIZE, height = ITEM_CELL_SIZE) {
    const totalPx = width * height;
    const out = new Uint8ClampedArray(totalPx * 4);
    const opaque = new Uint8Array(totalPx);
    const quantStep = 24;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pIdx = y * width + x;
        const i = pIdx * 4;
        const a = src[i + 3] ?? 0;
        if (a < ALPHA_THRESHOLD) continue;
        opaque[pIdx] = 1;
        const dither = BAYER_2X2[(y & 1) << 1 | x & 1] * quantStep;
        out[i] = Math.max(0, Math.min(255, Math.round((src[i] + dither) / quantStep) * quantStep));
        out[i + 1] = Math.max(0, Math.min(255, Math.round((src[i + 1] + dither) / quantStep) * quantStep));
        out[i + 2] = Math.max(0, Math.min(255, Math.round((src[i + 2] + dither) / quantStep) * quantStep));
        out[i + 3] = 255;
      }
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pIdx = y * width + x;
        if (opaque[pIdx]) continue;
        const hasNeighbor = x > 0 && opaque[pIdx - 1] === 1 || x + 1 < width && opaque[pIdx + 1] === 1 || y > 0 && opaque[pIdx - width] === 1 || y + 1 < height && opaque[pIdx + width] === 1;
        if (hasNeighbor) {
          const i = pIdx * 4;
          out[i] = OUTLINE_RGBA[0];
          out[i + 1] = OUTLINE_RGBA[1];
          out[i + 2] = OUTLINE_RGBA[2];
          out[i + 3] = OUTLINE_RGBA[3];
        }
      }
    }
    return out;
  }
  __name(pixelizeRgbaBuffer, "pixelizeRgbaBuffer");
  function extractDominantPalette(rgba, width = ITEM_CELL_SIZE, height = ITEM_CELL_SIZE) {
    const buckets = /* @__PURE__ */ new Map();
    const totalPx = width * height;
    for (let p = 0; p < totalPx; p++) {
      const i = p * 4;
      if ((rgba[i + 3] ?? 0) < 200) continue;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      if (r === OUTLINE_RGBA[0] && g === OUTLINE_RGBA[1] && b === OUTLINE_RGBA[2]) continue;
      const key = r >> 4 << 8 | g >> 4 << 4 | b >> 4;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const existing = buckets.get(key);
      if (existing) {
        existing.count += 1;
        existing.r += r;
        existing.g += g;
        existing.b += b;
      } else {
        buckets.set(key, { count: 1, r, g, b, sat, lum });
      }
    }
    if (buckets.size === 0) return DEFAULT_ITEM_PALETTE;
    let best = null;
    for (const entry of buckets.values()) {
      const weight = entry.count * (0.45 + entry.sat * 1.15) * (entry.lum < 0.08 ? 0.3 : 1);
      if (!best || weight > best.score) {
        best = {
          score: weight,
          r: entry.r / entry.count / 255,
          g: entry.g / entry.count / 255,
          b: entry.b / entry.count / 255
        };
      }
    }
    if (!best) return DEFAULT_ITEM_PALETTE;
    const pr = clamp01(best.r);
    const pg = clamp01(best.g);
    const pb = clamp01(best.b);
    return Object.freeze({
      primary: Object.freeze([pr, pg, pb]),
      highlight: Object.freeze([
        clamp01(pr * 0.72 + 0.28),
        clamp01(pg * 0.72 + 0.28),
        clamp01(pb * 0.72 + 0.28)
      ]),
      shadow: Object.freeze([
        clamp01(pr * 0.52),
        clamp01(pg * 0.52),
        clamp01(pb * 0.52)
      ])
    });
  }
  __name(extractDominantPalette, "extractDominantPalette");
  function clamp01(v) {
    return Math.max(0, Math.min(1, Number(v.toFixed(4))));
  }
  __name(clamp01, "clamp01");
  var ItemAtlasLru = class {
    static {
      __name(this, "ItemAtlasLru");
    }
    atlasSize;
    cellSize;
    cellHeight;
    cols;
    rows;
    capacity;
    entries = /* @__PURE__ */ new Map();
    freeSlots = [];
    nextFreshSlot = 0;
    evictions = 0;
    constructor(atlasSize = ITEM_ATLAS_SIZE, cellW = ITEM_CELL_SIZE, cellH = cellW) {
      this.atlasSize = atlasSize;
      this.cellSize = cellW;
      this.cellHeight = cellH;
      this.cols = Math.max(1, Math.floor(atlasSize / cellW));
      this.rows = Math.max(1, Math.floor(atlasSize / cellH));
      this.capacity = this.cols * this.rows;
    }
    get size() {
      return this.entries.size;
    }
    getEvictionCount() {
      return this.evictions;
    }
    get(slug) {
      const slot = this.entries.get(slug);
      if (!slot) return null;
      this.entries.delete(slug);
      this.entries.set(slug, slot);
      return slot;
    }
    peek(slug) {
      return this.entries.get(slug) ?? null;
    }
    allocate(slug, palette) {
      const existing = this.entries.get(slug);
      if (existing) {
        const updated = { ...existing, palette };
        this.entries.delete(slug);
        this.entries.set(slug, updated);
        return { slot: updated, evictedSlug: null };
      }
      let slotIndex;
      let evictedSlug = null;
      if (this.freeSlots.length > 0) {
        slotIndex = this.freeSlots.pop();
      } else if (this.nextFreshSlot < this.capacity) {
        slotIndex = this.nextFreshSlot++;
      } else {
        const oldest = this.entries.entries().next().value;
        if (!oldest) {
          slotIndex = 0;
        } else {
          evictedSlug = oldest[0];
          slotIndex = oldest[1].slotIndex;
          this.entries.delete(evictedSlug);
          this.evictions += 1;
        }
      }
      const col = slotIndex % this.cols;
      const row = Math.floor(slotIndex / this.cols);
      const x = col * this.cellSize;
      const y = row * this.cellHeight;
      const inv = 1 / this.atlasSize;
      const slot = Object.freeze({
        slug,
        slotIndex,
        x,
        y,
        w: this.cellSize,
        h: this.cellHeight,
        u0: x * inv,
        v0: y * inv,
        u1: (x + this.cellSize) * inv,
        v1: (y + this.cellHeight) * inv,
        palette
      });
      this.entries.set(slug, slot);
      return { slot, evictedSlug };
    }
    clear() {
      this.entries.clear();
      this.freeSlots.length = 0;
      this.nextFreshSlot = 0;
    }
  };
  var readItemPixelIdb = /* @__PURE__ */ __name((slug) => idbGet(ITEM_PIXELS_STORE, slug), "readItemPixelIdb");
  var writeItemPixelIdb = /* @__PURE__ */ __name((record) => idbPut(ITEM_PIXELS_STORE, record), "writeItemPixelIdb");
  function createWorkCanvas(w, h) {
    if (typeof OffscreenCanvas !== "undefined") {
      try {
        return new OffscreenCanvas(w, h);
      } catch {
      }
    }
    if (typeof document !== "undefined" && typeof document.createElement === "function") {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c;
    }
    return null;
  }
  __name(createWorkCanvas, "createWorkCanvas");
  async function loadSvgSymbolImage(symbol, width, height) {
    if (typeof Blob === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      return null;
    }
    const svgDoc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${symbol.viewBox}" width="${width}" height="${height}">${symbol.innerHTML}</svg>`;
    const blob = new Blob([svgDoc], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    try {
      if (typeof Image !== "undefined") {
        return await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = (err) => reject(err);
          img.src = blobUrl;
        });
      }
      if (typeof createImageBitmap === "function") {
        return await createImageBitmap(blob);
      }
      return null;
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }
  __name(loadSvgSymbolImage, "loadSvgSymbolImage");
  async function rasterizeSvgSymbolToPixels(symbol, size = ITEM_CELL_SIZE) {
    const innerSize = size - 2;
    const sourceImg = await loadSvgSymbolImage(symbol, innerSize, innerSize);
    if (!sourceImg) return null;
    try {
      const canvas = createWorkCanvas(size, size);
      if (!canvas) return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sourceImg, 1, 1, innerSize, innerSize);
      const imgData = ctx.getImageData(0, 0, size, size);
      const pixelized = pixelizeRgbaBuffer(imgData.data, size, size);
      const palette = extractDominantPalette(pixelized, size, size);
      return { rgba: pixelized, palette };
    } catch {
      return null;
    }
  }
  __name(rasterizeSvgSymbolToPixels, "rasterizeSvgSymbolToPixels");
  var DynamicCellAtlasBase = class {
    static {
      __name(this, "DynamicCellAtlasBase");
    }
    lru;
    pixelsByKey = /* @__PURE__ */ new Map();
    pendingKeys = /* @__PURE__ */ new Set();
    failedKeys = /* @__PURE__ */ new Set();
    dirtyUploadKeys = /* @__PURE__ */ new Set();
    gpuTexture = null;
    gpuGl = null;
    backingCanvas = null;
    deletedTextureCount = 0;
    constructor(atlasSize, cellW, cellH = cellW) {
      this.lru = new ItemAtlasLru(atlasSize, cellW, cellH);
    }
    putCell(key, rgba, palette) {
      const { slot, evictedSlug } = this.lru.allocate(key, palette);
      if (evictedSlug) {
        this.pixelsByKey.delete(evictedSlug);
        this.dirtyUploadKeys.delete(evictedSlug);
      }
      this.pixelsByKey.set(key, rgba);
      this.dirtyUploadKeys.add(key);
      this.backingCanvas = this.backingCanvas ?? createWorkCanvas(this.lru.atlasSize, this.lru.atlasSize);
      const ctx = this.backingCanvas?.getContext("2d");
      if (ctx && typeof ImageData !== "undefined") {
        ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), slot.w, slot.h), slot.x, slot.y);
      }
      return slot;
    }
    getBackingCanvas() {
      return this.backingCanvas;
    }
    syncWebGLTexture(gl) {
      if (this.gpuGl !== gl) {
        this.gpuTexture = null;
        this.gpuGl = gl;
        for (const k of this.pixelsByKey.keys()) this.dirtyUploadKeys.add(k);
      }
      if (!this.gpuTexture) {
        const tex = gl.createTexture();
        if (!tex) return null;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.lru.atlasSize, this.lru.atlasSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        this.gpuTexture = tex;
      }
      if (this.dirtyUploadKeys.size > 0) {
        gl.bindTexture(gl.TEXTURE_2D, this.gpuTexture);
        for (const k of this.dirtyUploadKeys) {
          const slot = this.lru.peek(k);
          const rgba = this.pixelsByKey.get(k);
          if (slot && rgba) gl.texSubImage2D(gl.TEXTURE_2D, 0, slot.x, slot.y, slot.w, slot.h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        }
        gl.bindTexture(gl.TEXTURE_2D, null);
        this.dirtyUploadKeys.clear();
      }
      return this.gpuTexture;
    }
    evictGpu(gl) {
      if (!this.gpuTexture) return false;
      gl?.deleteTexture(this.gpuTexture);
      this.gpuTexture = null;
      this.gpuGl = null;
      this.deletedTextureCount += 1;
      for (const k of this.pixelsByKey.keys()) this.dirtyUploadKeys.add(k);
      return true;
    }
    dispose(gl) {
      if (this.gpuTexture) {
        gl?.deleteTexture(this.gpuTexture);
        this.gpuTexture = null;
        this.deletedTextureCount += 1;
      }
      this.gpuGl = null;
      this.dirtyUploadKeys.clear();
      this.pixelsByKey.clear();
      this.lru.clear();
      this.backingCanvas = null;
    }
  };
  var ItemPixelAtlas = class extends DynamicCellAtlasBase {
    static {
      __name(this, "ItemPixelAtlas");
    }
    spriteUrl = null;
    symbols = /* @__PURE__ */ new Map();
    spriteFetchPromise = null;
    constructor() {
      super(ITEM_ATLAS_SIZE, ITEM_CELL_SIZE, ITEM_CELL_SIZE);
    }
    getKnownSymbolSlugs() {
      return new Set(this.symbols.keys());
    }
    hasSymbol(slug) {
      return this.symbols.has(slug);
    }
    getDiagnostics() {
      return Object.freeze({
        spriteUrl: this.spriteUrl,
        symbolCount: this.symbols.size,
        cachedSlots: this.lru.size,
        capacity: this.lru.capacity,
        evictions: this.lru.getEvictionCount(),
        deletedTextureCount: this.deletedTextureCount,
        hasGpuTexture: this.gpuTexture !== null
      });
    }
    ensureSpriteSheetLoaded(explicitUrl) {
      if (this.symbols.size > 0) return Promise.resolve();
      if (this.spriteFetchPromise) return this.spriteFetchPromise;
      const url = explicitUrl ?? this.spriteUrl ?? discoverItemsSpriteUrl();
      if (!url) return Promise.resolve();
      this.spriteUrl = url;
      this.spriteFetchPromise = fetchSvgSymbols(url).then((parsed) => {
        if (parsed && parsed.size > 0) {
          this.symbols = parsed;
          this.failedKeys.clear();
        } else {
          this.spriteFetchPromise = null;
        }
      });
      return this.spriteFetchPromise;
    }
    putPixelizedItem(itemHridOrSlug, rgba, palette) {
      const slug = normalizeItemSlug(itemHridOrSlug);
      if (!slug) return null;
      return this.putCell(slug, rgba, palette ?? extractDominantPalette(rgba, ITEM_CELL_SIZE, ITEM_CELL_SIZE));
    }
    requestItem(itemHridOrSlug) {
      const slug = normalizeItemSlug(itemHridOrSlug);
      if (!slug) return null;
      const existing = this.lru.get(slug);
      if (existing) return existing;
      if (!this.pendingKeys.has(slug) && !this.failedKeys.has(slug)) {
        this.pendingKeys.add(slug);
        void this.hydrateOrRasterize(slug);
      }
      return null;
    }
    getItemPalette(itemHridOrSlug) {
      return this.requestItem(itemHridOrSlug)?.palette ?? null;
    }
    async hydrateOrRasterize(slug) {
      try {
        const cached = await readItemPixelIdb(slug);
        if (cached && cached.rgba && cached.rgba.length === ITEM_CELL_SIZE * ITEM_CELL_SIZE * 4) {
          this.putPixelizedItem(slug, new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength), cached.palette);
          return;
        }
        await this.ensureSpriteSheetLoaded();
        const sym = this.symbols.get(slug);
        const result = sym ? await rasterizeSvgSymbolToPixels(sym, ITEM_CELL_SIZE) : null;
        if (!result) {
          this.failedKeys.add(slug);
          return;
        }
        this.putPixelizedItem(slug, result.rgba, result.palette);
        void writeItemPixelIdb({
          slug,
          rgba: new Uint8Array(result.rgba.buffer, result.rgba.byteOffset, result.rgba.byteLength),
          palette: result.palette,
          cachedAt: Date.now()
        });
      } finally {
        this.pendingKeys.delete(slug);
      }
    }
  };

  // src/core/i18n.ts
  var langOverrideForTest = null;
  function parseLangPrefix(raw) {
    if (typeof raw !== "string") return null;
    const s = raw.trim().toLowerCase();
    if (s.startsWith("zh")) return "zh";
    if (s.startsWith("en")) return "en";
    return null;
  }
  __name(parseLangPrefix, "parseLangPrefix");
  function getGameLang(reactGameCore) {
    if (langOverrideForTest !== null) return langOverrideForTest;
    try {
      if (typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
        const stored = parseLangPrefix(localStorage.getItem("i18nextLng"));
        if (stored) return stored;
      }
    } catch {
    }
    try {
      if (typeof document !== "undefined") {
        const docLang = parseLangPrefix(document.documentElement?.lang);
        if (docLang) return docLang;
      }
    } catch {
    }
    try {
      if (typeof location !== "undefined" && typeof location.hostname === "string") {
        if (location.hostname.toLowerCase().includes("milkywayidlecn")) return "zh";
      }
    } catch {
    }
    if (reactGameCore && typeof reactGameCore === "object") {
      const direct = parseLangPrefix(reactGameCore.language);
      if (direct) return direct;
      const props = reactGameCore.props;
      const i18n = props?.i18n;
      const propLang = parseLangPrefix(i18n?.language);
      if (propLang) return propLang;
    }
    return "en";
  }
  __name(getGameLang, "getGameLang");
  function isZhLang(reactGameCore) {
    return getGameLang(reactGameCore) === "zh";
  }
  __name(isZhLang, "isZhLang");
  function t(zh, en, lang) {
    return (lang ?? getGameLang()) === "zh" ? zh : en;
  }
  __name(t, "t");

  // src/core/selectors.ts
  var MWI_SELECTORS = {
    reactRoot: ["#root", '[class*="GamePage_gamePage"]', '[class*="GamePage_"]'],
    gamePage: [
      '[class*="GamePage_gamePage"]',
      '[class*="GamePage_"]'
    ],
    header: [
      '[class*="Header_header__"]',
      '[class*="Header_header"]',
      '[class*="Header_"]'
    ],
    headerLeftHeader: ['[class*="Header_leftHeader"]'],
    headerNavLogo: ['[class*="Header_navLogoAndPlayerCount"]'],
    headerActionInfo: ['[class*="Header_actionInfo"]'],
    headerMyActions: ['[class*="Header_myActions"]'],
    headerCommunityBuffs: ['[class*="Header_communityBuffs"]'],
    personalBuffs: ['[class*="PersonalBuffs_personalBuffs"]'],
    personalBuffsCount: ['[class*="PersonalBuffs_count"]'],
    headerRightHeader: ['[class*="Header_rightHeader"]'],
    questModalContainer: ['[class*="QuestModal_questModalContainer"]'],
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
    battlePanel: [
      '[class*="BattlePanel_battleArea"]',
      '[class*="BattlePanel_"]',
      '[class*="CombatPanel_combatPanel"]'
    ],
    battlePlayersArea: [
      '[class*="BattlePanel_playersArea"]',
      '[class*="BattlePanel_players"]',
      "[data-mwi-allies]"
    ],
    battleMonstersArea: [
      '[class*="BattlePanel_monstersArea"]',
      '[class*="BattlePanel_monsters"]',
      "[data-mwi-enemies]"
    ],
    combatUnit: [
      '[class*="CombatUnit_combatUnit"]',
      '[class*="CombatUnit_unit"]',
      "[data-mwi-combat-unit]"
    ],
    combatUnitName: [
      '[class*="CombatUnit_name"]',
      '[class*="CharacterName_name"]',
      "[data-mwi-unit-name]"
    ],
    combatUnitHp: [
      '[class*="CombatUnit_hp"]',
      '[class*="HitpointsBar_"]',
      "[data-mwi-unit-hp]"
    ],
    combatUnitMp: [
      '[class*="CombatUnit_mp"]',
      '[class*="ManapointsBar_"]',
      "[data-mwi-unit-mp]"
    ],
    combatUnitCastName: [
      '[class*="ProgressBar_text"]',
      '[class*="CombatUnit_cast"]',
      '[class*="CombatUnit_ability"]',
      '[class*="CombatUnit_action"]',
      "[data-mwi-unit-cast]"
    ],
    combatUnitSplatsContainer: [
      '[class*="CombatUnit_splatsContainer"]'
    ],
    combatUnitSplat: [
      '[class*="CombatUnit_splat"]'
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
      '[class*="ProgressBar_innerBar"]',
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
    ],
    labyrinthPanel: [
      '[class*="LabyrinthPanel_"]',
      "[data-mwi-labyrinth]"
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
  __name(queryFirst, "queryFirst");

  // src/core/personal-buffs.ts
  var PERSONAL_BUFF_CATALOG = Object.freeze({
    "/personal_buff_types/action_speed": { shortNameZh: "行动速度", shortNameEn: "Action Spd", nameZh: "行动速度", nameEn: "Action Speed", boostPct: 15 },
    "/personal_buff_types/attack_speed": { shortNameZh: "攻击速度", shortNameEn: "Atk Spd", nameZh: "攻击速度", nameEn: "Attack Speed", boostPct: 15 },
    "/personal_buff_types/cast_speed": { shortNameZh: "施法速度", shortNameEn: "Cast Spd", nameZh: "施法速度", nameEn: "Cast Speed", boostPct: 15 },
    "/personal_buff_types/combat_drop": { shortNameZh: "战斗掉落", shortNameEn: "Combat Drop", nameZh: "战斗掉落", nameEn: "Combat Drop", boostPct: 15 },
    "/personal_buff_types/critical_rate": { shortNameZh: "暴击率", shortNameEn: "Crit Rate", nameZh: "暴击率", nameEn: "Critical Rate", boostPct: 10 },
    "/personal_buff_types/damage": { shortNameZh: "伤害", shortNameEn: "Damage", nameZh: "伤害", nameEn: "Damage", boostPct: 8 },
    "/personal_buff_types/efficiency": { shortNameZh: "效率", shortNameEn: "Efficiency", nameZh: "效率", nameEn: "Efficiency", boostPct: 14 },
    "/personal_buff_types/gathering": { shortNameZh: "采集数量", shortNameEn: "Gathering", nameZh: "采集数量", nameEn: "Gathering", boostPct: 18 },
    "/personal_buff_types/gourmet": { shortNameZh: "美食", shortNameEn: "Gourmet", nameZh: "美食", nameEn: "Gourmet", boostPct: 10 },
    "/personal_buff_types/processing": { shortNameZh: "加工", shortNameEn: "Processing", nameZh: "加工", nameEn: "Processing", boostPct: 16 },
    "/personal_buff_types/rare_find": { shortNameZh: "稀有发现", shortNameEn: "Rare Find", nameZh: "稀有发现", nameEn: "Rare Find", boostPct: 60 },
    "/personal_buff_types/wisdom": { shortNameZh: "经验", shortNameEn: "Wisdom", nameZh: "经验", nameEn: "Wisdom", boostPct: 20 }
  });
  var EMPTY_PERSONAL_BUFF_SNAPSHOT = Object.freeze({
    buffs: Object.freeze([]),
    domCount: 0,
    source: "none"
  });
  var BUFF_LABELS = Object.freeze({
    experience: ["经验", "Experience"],
    wisdom: ["智慧经验", "Wisdom"],
    labyrinth_experience: ["迷宫经验", "Labyrinth XP"],
    efficiency: ["效率", "Efficiency"],
    labyrinth_efficiency: ["迷宫效率", "Labyrinth Efficiency"],
    production_efficiency: ["生产效率", "Production Efficiency"],
    gathering: ["采集数量", "Gathering"],
    gathering_quantity: ["采集数量", "Gathering"],
    action_speed: ["行动速度", "Action Speed"],
    skilling_speed: ["生活速度", "Skilling Speed"],
    enhancing_success: ["强化成功", "Enhancing Success"],
    enhancing_speed: ["强化速度", "Enhancing Speed"],
    alchemy_success: ["炼金成功", "Alchemy Success"],
    rare_find: ["稀有掉落", "Rare Find"],
    essence_find: ["精华掉落", "Essence Find"],
    combat_drop: ["战斗掉落", "Combat Drop"],
    combat_drop_quantity: ["战斗掉落", "Combat Drops"],
    drop_quantity: ["掉落数量", "Drop Quantity"],
    combat_drop_rate: ["掉落率", "Drop Rate"],
    drop_rate: ["掉落率", "Drop Rate"],
    critical_rate: ["暴击率", "Critical Rate"],
    cast_speed: ["施法速度", "Cast Speed"],
    gourmet: ["双倍产出", "Gourmet"],
    processing: ["加工转化", "Processing"],
    artisan: ["节省材料", "Artisan"],
    attack_speed: ["攻击速度", "Attack Speed"],
    damage: ["伤害", "Damage"],
    combat_damage: ["战斗伤害", "Combat Damage"],
    armor: ["护甲", "Armor"],
    defense: ["防御", "Defense"],
    labyrinth_torch: ["迷宫火把", "Labyrinth Torch"],
    labyrinth_shroud: ["迷宫帷幕", "Labyrinth Shroud"],
    labyrinth_scroll: ["迷宫卷轴", "Labyrinth Scroll"]
  });
  var PERSONAL_BUFF_KEYS = [
    "characterBuffs",
    "personalBuffs",
    "characterPersonalBuffs",
    "activePersonalBuffByHrid",
    "personalBuffByHrid",
    "activePersonalBuffs",
    "personalBuffList",
    "personalBuffsMap"
  ];
  var CJK_RE = /[\u4e00-\u9fff]/;
  function humanizeTail(tail) {
    return tail.split("_").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  }
  __name(humanizeTail, "humanizeTail");
  function deriveShortName(name, catalogShortName) {
    if (catalogShortName && catalogShortName.trim()) return catalogShortName.trim();
    const slashIdx = name.indexOf("/");
    const head = (slashIdx > 0 ? name.slice(0, slashIdx) : name).trim();
    return head || name.trim();
  }
  __name(deriveShortName, "deriveShortName");
  function formatPersonalBuffName(typeHrid, rawName, lang = getGameLang()) {
    const cleanRaw = typeof rawName === "string" ? rawName.trim() : "";
    const catalog = PERSONAL_BUFF_CATALOG[typeHrid];
    const tail = (typeHrid.split("/").filter(Boolean).pop() ?? typeHrid).trim().toLowerCase();
    const labelPair = BUFF_LABELS[tail];
    if (lang === "zh") {
      if (cleanRaw && CJK_RE.test(cleanRaw)) return cleanRaw;
      if (catalog) return catalog.nameZh;
      if (labelPair) return labelPair[0];
      if (cleanRaw) return cleanRaw;
      return tail ? humanizeTail(tail) : "个人增益";
    }
    if (catalog) return catalog.nameEn;
    if (labelPair) return labelPair[1];
    if (cleanRaw && !CJK_RE.test(cleanRaw)) return cleanRaw;
    return tail ? humanizeTail(tail) : "Personal Buff";
  }
  __name(formatPersonalBuffName, "formatPersonalBuffName");
  function formatPersonalBuffShortName(entry, lang = getGameLang()) {
    const catalog = PERSONAL_BUFF_CATALOG[entry.typeHrid];
    if (catalog) return lang === "zh" ? catalog.shortNameZh : catalog.shortNameEn;
    const tail = (entry.typeHrid.split("/").filter(Boolean).pop() ?? entry.typeHrid).trim().toLowerCase();
    const labelPair = BUFF_LABELS[tail];
    if (labelPair) return lang === "zh" ? labelPair[0] : labelPair[1];
    const fallback = deriveShortName(entry.name, entry.shortName);
    if (lang === "en" && CJK_RE.test(fallback)) {
      return tail ? humanizeTail(tail) : "Personal";
    }
    return fallback;
  }
  __name(formatPersonalBuffShortName, "formatPersonalBuffShortName");
  function formatPct(val) {
    const pct = Math.round(val * 1e3) / 10;
    return `${pct > 0 ? "+" : ""}${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`;
  }
  __name(formatPct, "formatPct");
  function formatPersonalBuffBoost(e) {
    const parts = [];
    if (typeof e.ratioBoost === "number" && Number.isFinite(e.ratioBoost) && e.ratioBoost !== 0) {
      parts.push(formatPct(e.ratioBoost));
    }
    if (typeof e.flatBoost === "number" && Number.isFinite(e.flatBoost) && e.flatBoost !== 0) {
      if (Math.abs(e.flatBoost) < 1) {
        parts.push(formatPct(e.flatBoost));
      } else {
        const flat = Math.round(e.flatBoost * 100) / 100;
        parts.push(`${flat > 0 ? "+" : ""}${flat}`);
      }
    }
    return parts.join(" / ");
  }
  __name(formatPersonalBuffBoost, "formatPersonalBuffBoost");
  function parseEpochMs(v) {
    if (v instanceof Date) return Number.isFinite(v.getTime()) ? v.getTime() : null;
    if (typeof v === "string") {
      const s = v.trim();
      if (!s) return null;
      if (/^\d+(?:\.\d+)?$/.test(s)) return parseEpochMs(Number(s));
      const t2 = Date.parse(s);
      return Number.isFinite(t2) ? t2 : null;
    }
    if (typeof v === "number" && Number.isFinite(v) && v > 0) {
      if (v > 1e14) return Math.round(v / 1e6);
      if (v > 1e11) return Math.round(v);
      if (v > 1e8) return Math.round(v * 1e3);
    }
    return null;
  }
  __name(parseEpochMs, "parseEpochMs");
  function parseDurationMs(v) {
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) return null;
    return v >= 1e10 ? Math.round(v / 1e6) : Math.round(v);
  }
  __name(parseDurationMs, "parseDurationMs");
  function strOf(...vals) {
    for (const v of vals) {
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return "";
  }
  __name(strOf, "strOf");
  function lookupDictBoost(hrid, dict) {
    if (!dict || typeof dict !== "object") return null;
    const tail = (hrid.split("/").filter(Boolean).pop() ?? "").trim().toLowerCase();
    const check = /* @__PURE__ */ __name((item) => {
      if (!item || typeof item !== "object") return null;
      const rec = item;
      const inner = rec.buff && typeof rec.buff === "object" ? rec.buff : rec;
      const itemHrid = strOf(inner.typeHrid, inner.buffTypeHrid, inner.hrid, rec.typeHrid, rec.hrid);
      if (!itemHrid) return null;
      const itemTail = (itemHrid.split("/").filter(Boolean).pop() ?? "").trim().toLowerCase();
      if (itemHrid !== hrid && (!tail || itemTail !== tail)) return null;
      const fb = typeof inner.flatBoost === "number" && Number.isFinite(inner.flatBoost) ? inner.flatBoost : 0;
      const rb = typeof inner.ratioBoost === "number" && Number.isFinite(inner.ratioBoost) ? inner.ratioBoost : 0;
      return fb !== 0 || rb !== 0 ? { flatBoost: fb, ratioBoost: rb } : null;
    }, "check");
    const values = dict instanceof Map ? Array.from(dict.values()) : Object.values(dict);
    for (const entry of values) {
      if (Array.isArray(entry)) {
        for (const item of entry) {
          const hit = check(item);
          if (hit) return hit;
        }
      } else if (entry && typeof entry === "object") {
        const hit = check(entry);
        if (hit) return hit;
        for (const sub of Object.values(entry)) {
          const subHit = check(sub);
          if (subHit) return subHit;
        }
      }
    }
    return null;
  }
  __name(lookupDictBoost, "lookupDictBoost");
  function parseSingleBuff(raw, fallbackHrid, now, personalActionTypeBuffsDict) {
    if (!raw || typeof raw !== "object") return null;
    const r = raw;
    const n = r.buff && typeof r.buff === "object" ? r.buff : null;
    const typeHrid = strOf(r.typeHrid, n?.typeHrid, r.buffTypeHrid, n?.buffTypeHrid, r.hrid, n?.hrid, fallbackHrid);
    const rawName = strOf(r.name, n?.name) || null;
    const rawShortName = strOf(r.shortName, n?.shortName) || void 0;
    const fRaw = r.flatBoost ?? n?.flatBoost ?? 0;
    const rRaw = r.ratioBoost ?? n?.ratioBoost ?? 0;
    let flatBoost = typeof fRaw === "number" && Number.isFinite(fRaw) ? fRaw : 0;
    let ratioBoost = typeof rRaw === "number" && Number.isFinite(rRaw) ? rRaw : 0;
    const startTime = parseEpochMs(r.startTime ?? n?.startTime ?? r.startedAt ?? n?.startedAt);
    let duration = parseDurationMs(r.duration ?? n?.duration);
    if (duration === null) {
      const sec = r.durationSec ?? n?.durationSec ?? r.durationSeconds ?? n?.durationSeconds;
      if (typeof sec === "number" && Number.isFinite(sec) && sec > 0) duration = Math.round(sec * 1e3);
    }
    let expireTime = parseEpochMs(
      r.expireTime ?? n?.expireTime ?? r.expirationTime ?? n?.expirationTime ?? r.endTime ?? n?.endTime ?? r.expiresAt ?? n?.expiresAt
    );
    if (expireTime === null && startTime !== null && duration !== null) expireTime = startTime + duration;
    if (!typeHrid && !rawName && flatBoost === 0 && ratioBoost === 0 && expireTime === null) return null;
    if (expireTime !== null && expireTime <= now) return null;
    const hrid = typeHrid || (rawName ? `/buff_types/${rawName.toLowerCase().replace(/\s+/g, "_")}` : "/buff_types/personal_buff");
    const catalog = PERSONAL_BUFF_CATALOG[hrid];
    if (flatBoost === 0 && ratioBoost === 0) {
      if (catalog) {
        ratioBoost = catalog.boostPct / 100;
      } else {
        const dyn = lookupDictBoost(hrid, personalActionTypeBuffsDict);
        if (dyn) {
          flatBoost = dyn.flatBoost;
          ratioBoost = dyn.ratioBoost;
        }
      }
    }
    const lang = getGameLang();
    const name = formatPersonalBuffName(hrid, rawName, lang);
    const catalogShort = catalog ? lang === "zh" ? catalog.shortNameZh : catalog.shortNameEn : void 0;
    const shortName = rawShortName || deriveShortName(name, catalogShort);
    return { typeHrid: hrid, name, shortName, flatBoost, ratioBoost, expireTime, startTime, duration };
  }
  __name(parseSingleBuff, "parseSingleBuff");
  function collectBuffs(container, now, out, seen, personalActionTypeBuffsDict) {
    if (!container) return;
    const push = /* @__PURE__ */ __name((item, fb) => {
      const p = parseSingleBuff(item, fb, now, personalActionTypeBuffsDict);
      if (!p) return;
      const key = `${p.typeHrid}|${p.expireTime ?? ""}|${p.ratioBoost}|${p.flatBoost}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(p);
    }, "push");
    if (Array.isArray(container)) {
      for (const item of container) push(item, null);
      return;
    }
    if (container instanceof Map) {
      for (const [k, v] of container.entries()) {
        const fb = typeof k === "string" ? k : null;
        if (Array.isArray(v)) for (const s of v) push(s, fb);
        else push(v, fb);
      }
      return;
    }
    if (typeof container === "object") {
      const rec = container;
      if (typeof rec.typeHrid === "string" || typeof rec.buffTypeHrid === "string" || typeof rec.hrid === "string" || rec.buff && typeof rec.buff === "object") {
        push(rec, null);
        return;
      }
      for (const [k, v] of Object.entries(rec)) {
        if (Array.isArray(v)) for (const s of v) push(s, k);
        else if (v && typeof v === "object") push(v, k);
      }
    }
  }
  __name(collectBuffs, "collectBuffs");
  function sortByExpire(a, b) {
    if (a.expireTime === null && b.expireTime === null) return a.name.localeCompare(b.name);
    if (a.expireTime === null) return 1;
    if (b.expireTime === null) return -1;
    return a.expireTime - b.expireTime;
  }
  __name(sortByExpire, "sortByExpire");
  function extractBuffsDict(candidate) {
    if (!candidate || typeof candidate !== "object") return null;
    const root = candidate;
    if (root.personalActionTypeBuffsDict && typeof root.personalActionTypeBuffsDict === "object") {
      return root.personalActionTypeBuffsDict;
    }
    if (root.state && typeof root.state === "object") {
      const st = root.state;
      if (st.personalActionTypeBuffsDict && typeof st.personalActionTypeBuffsDict === "object") {
        return st.personalActionTypeBuffsDict;
      }
    }
    return null;
  }
  __name(extractBuffsDict, "extractBuffsDict");
  function extractPersonalBuffsFromObject(candidate, now = Date.now(), options) {
    if (!candidate || typeof candidate !== "object") return [];
    const root = candidate;
    const scopes = root.state && typeof root.state === "object" ? [root, root.state] : [root];
    const dict = options?.personalActionTypeBuffsDict ?? extractBuffsDict(root);
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const sc of scopes) {
      for (const k of PERSONAL_BUFF_KEYS) if (sc[k] != null) collectBuffs(sc[k], now, out, seen, dict);
      if (options?.allowGenericBuffsKey) {
        for (const k of ["buffs", "activeBuffs"]) if (sc[k] != null) collectBuffs(sc[k], now, out, seen, dict);
      }
    }
    return out.sort(sortByExpire);
  }
  __name(extractPersonalBuffsFromObject, "extractPersonalBuffsFromObject");
  function readPersonalBuffsFromElement(el, now = Date.now(), personalActionTypeBuffsDict) {
    if (!el) return [];
    try {
      const rec = el;
      const fk = Object.keys(rec).find((k) => /^__react(?:Fiber|Container|Props)\$/.test(k));
      const start = fk ? rec[fk] : void 0;
      if (!start || typeof start !== "object") return [];
      const direct = extractPersonalBuffsFromObject(start.memoizedProps ?? start, now, {
        allowGenericBuffsKey: true,
        personalActionTypeBuffsDict
      });
      if (direct.length > 0) return direct;
      const inspect = /* @__PURE__ */ __name((node, generic) => {
        const sn = node.stateNode;
        const nodeDict = personalActionTypeBuffsDict ?? extractBuffsDict(sn?.gameCore) ?? extractBuffsDict(sn?.state) ?? extractBuffsDict(node.memoizedProps);
        if (node.memoizedProps && typeof node.memoizedProps === "object") {
          const mp = extractPersonalBuffsFromObject(node.memoizedProps, now, {
            allowGenericBuffsKey: generic,
            personalActionTypeBuffsDict: nodeDict
          });
          if (mp.length > 0) return mp;
        }
        if (sn && typeof sn === "object") {
          const gc = extractPersonalBuffsFromObject(sn.gameCore, now, { personalActionTypeBuffsDict: nodeDict });
          if (gc.length > 0) return gc;
          const st = extractPersonalBuffsFromObject(sn.state, now, {
            allowGenericBuffsKey: generic,
            personalActionTypeBuffsDict: nodeDict
          });
          if (st.length > 0) return st;
        }
        return [];
      }, "inspect");
      let cur = start;
      for (let i = 0; i < 20 && cur; i++) {
        const found = inspect(cur, i <= 3);
        if (found.length > 0) return found;
        cur = cur.return;
      }
      cur = start.child;
      for (let i = 0; i < 8 && cur; i++) {
        const found = inspect(cur, true);
        if (found.length > 0) return found;
        cur = cur.child;
      }
    } catch {
    }
    return [];
  }
  __name(readPersonalBuffsFromElement, "readPersonalBuffsFromElement");
  function readPersonalBuffsDomCount(root = typeof document !== "undefined" ? document : null) {
    if (!root || typeof root.querySelector !== "function") return 0;
    const personalEl = queryFirst(MWI_SELECTORS.personalBuffs, root);
    if (!personalEl) return 0;
    const countEl = queryFirst(MWI_SELECTORS.personalBuffsCount, personalEl);
    const text = (countEl?.textContent ?? personalEl.textContent ?? "").trim();
    const m = text.match(/(\d+)/);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    }
    return 1;
  }
  __name(readPersonalBuffsDomCount, "readPersonalBuffsDomCount");
  function readPersonalBuffsSnapshot(root = typeof document !== "undefined" ? document : null, gameCoreOrList, now = Date.now()) {
    const personalEl = root && typeof root.querySelector === "function" ? queryFirst(MWI_SELECTORS.personalBuffs, root) : null;
    const domCount = readPersonalBuffsDomCount(root);
    const dict = extractBuffsDict(gameCoreOrList);
    const fromEl = readPersonalBuffsFromElement(personalEl, now, dict);
    if (fromEl.length > 0) return { buffs: fromEl, domCount: Math.max(domCount, fromEl.length), source: "fiber" };
    if (gameCoreOrList) {
      const fromState = Array.isArray(gameCoreOrList) ? extractPersonalBuffsFromObject({ characterBuffs: gameCoreOrList }, now, { personalActionTypeBuffsDict: dict }) : extractPersonalBuffsFromObject(gameCoreOrList, now, { personalActionTypeBuffsDict: dict });
      if (fromState.length > 0) return { buffs: fromState, domCount: Math.max(domCount, fromState.length), source: "fiber" };
    }
    return domCount > 0 ? { buffs: [], domCount, source: "dom" } : EMPTY_PERSONAL_BUFF_SNAPSHOT;
  }
  __name(readPersonalBuffsSnapshot, "readPersonalBuffsSnapshot");
  function formatPersonalBuffCountdown(remainingMs) {
    const sec = Math.max(0, Math.floor(remainingMs / 1e3));
    if (sec >= 3600) return `${Math.floor(sec / 3600)}h${String(Math.floor(sec % 3600 / 60)).padStart(2, "0")}m`;
    if (sec >= 60) return `${Math.floor(sec / 60)}m${String(sec % 60).padStart(2, "0")}s`;
    return `${sec}s`;
  }
  __name(formatPersonalBuffCountdown, "formatPersonalBuffCountdown");
  function formatPersonalBuffDetailedCountdown(remainingMs) {
    const sec = Math.max(0, Math.floor(remainingMs / 1e3));
    const h = Math.floor(sec / 3600);
    const m = Math.floor(sec % 3600 / 60);
    const s = sec % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
    if (m > 0) return `${m}m ${String(s).padStart(2, "0")}s`;
    return `${s}s`;
  }
  __name(formatPersonalBuffDetailedCountdown, "formatPersonalBuffDetailedCountdown");
  function getActivePersonalBuffs(snapshot, now = Date.now()) {
    if (!snapshot?.buffs.length) return [];
    return snapshot.buffs.filter((b) => b.expireTime === null || b.expireTime > now).sort(sortByExpire);
  }
  __name(getActivePersonalBuffs, "getActivePersonalBuffs");
  function formatPersonalBuffPillLabel(snapshot, now = Date.now(), lang = getGameLang()) {
    if (!snapshot) return null;
    const active = getActivePersonalBuffs(snapshot, now);
    if (active.length > 0) {
      const primary = active.find((b) => b.expireTime !== null) ?? active[0];
      const shortLabel = formatPersonalBuffShortName(primary, lang);
      const boost = formatPersonalBuffBoost(primary);
      const head = boost ? `${shortLabel}${boost}` : shortLabel;
      const extra = active.length > 1 ? ` (+${active.length - 1})` : "";
      if (primary.expireTime !== null) {
        return `⏫ ${head} ${formatPersonalBuffCountdown(primary.expireTime - now)}${extra}`;
      }
      return `⏫ ${head}${extra}`;
    }
    if (snapshot.source === "dom" && snapshot.domCount > 0) {
      return lang === "zh" ? `⏫ 个人×${snapshot.domCount}` : `⏫ Personal ×${snapshot.domCount}`;
    }
    return null;
  }
  __name(formatPersonalBuffPillLabel, "formatPersonalBuffPillLabel");

  // src/scenes/combat-biomes.ts
  var ALL_COMBAT_ZONES = Object.freeze([
    "smelly_planet",
    "swamp_planet",
    "aqua_planet",
    "jungle_planet",
    "gobo_planet",
    "planet_of_the_eyes",
    "sorcerers_tower",
    "bear_with_it",
    "golem_cave",
    "twilight_zone",
    "infernal_abyss",
    "dragon_planet",
    "chimerical_den",
    "sinister_circus",
    "enchanted_fortress",
    "pirate_cove",
    "constellation_temple",
    "labyrinth_chamber"
  ]);
  var COMBAT_BIOMES = Object.freeze({
    smelly_planet: {
      id: "smelly_planet",
      nameEn: "Smelly Planet",
      nameCn: "臭味星球",
      isDungeon: false,
      backdropArchetype: "outdoor",
      clearColor: [0.06, 0.09, 0.05],
      skyTint: [0.68, 0.86, 0.54],
      floorTint: [0.76, 0.84, 0.62],
      pillarTint: [0.66, 0.78, 0.56],
      runeColor: [0.58, 0.92, 0.34],
      primaryLightColor: [0.62, 0.86, 0.28],
      secondaryLightColor: [0.85, 0.95, 0.45],
      ambientColor: [0.68, 0.96, 0.42],
      propStyle: "bog",
      defaultMonsters: ["fly", "skunk", "slimy"]
    },
    swamp_planet: {
      id: "swamp_planet",
      nameEn: "Swamp Planet",
      nameCn: "沼泽星球",
      isDungeon: false,
      backdropArchetype: "outdoor",
      clearColor: [0.03, 0.08, 0.06],
      skyTint: [0.46, 0.82, 0.64],
      floorTint: [0.54, 0.78, 0.62],
      pillarTint: [0.48, 0.72, 0.58],
      runeColor: [0.28, 0.92, 0.58],
      primaryLightColor: [0.24, 0.78, 0.46],
      secondaryLightColor: [0.62, 0.98, 0.42],
      ambientColor: [0.42, 0.95, 0.58],
      propStyle: "bog",
      defaultMonsters: ["frog", "venomous_frog", "swamp_giant"]
    },
    aqua_planet: {
      id: "aqua_planet",
      nameEn: "Aqua Planet",
      nameCn: "海洋星球",
      isDungeon: false,
      backdropArchetype: "outdoor",
      clearColor: [0.02, 0.07, 0.13],
      skyTint: [0.42, 0.82, 1],
      floorTint: [0.56, 0.86, 0.98],
      pillarTint: [0.48, 0.84, 0.96],
      runeColor: [0.22, 0.88, 1],
      primaryLightColor: [0.18, 0.72, 0.98],
      secondaryLightColor: [0.48, 0.98, 0.92],
      ambientColor: [0.52, 0.94, 1],
      propStyle: "coral",
      defaultMonsters: ["crab", "turuto", "leviathan"]
    },
    jungle_planet: {
      id: "jungle_planet",
      nameEn: "Jungle Planet",
      nameCn: "丛林星球",
      isDungeon: false,
      backdropArchetype: "outdoor",
      clearColor: [0.03, 0.09, 0.04],
      skyTint: [0.52, 0.92, 0.52],
      floorTint: [0.62, 0.88, 0.56],
      pillarTint: [0.54, 0.76, 0.48],
      runeColor: [0.36, 0.96, 0.46],
      primaryLightColor: [0.34, 0.86, 0.44],
      secondaryLightColor: [0.84, 0.98, 0.42],
      ambientColor: [0.58, 0.98, 0.52],
      propStyle: "vines",
      defaultMonsters: ["jungle_sprite", "treant", "panther"]
    },
    gobo_planet: {
      id: "gobo_planet",
      nameEn: "Gobo Planet",
      nameCn: "哥布林星球",
      isDungeon: false,
      backdropArchetype: "outdoor",
      clearColor: [0.08, 0.07, 0.04],
      skyTint: [0.88, 0.82, 0.58],
      floorTint: [0.92, 0.84, 0.64],
      pillarTint: [0.84, 0.74, 0.54],
      runeColor: [0.96, 0.74, 0.28],
      primaryLightColor: [0.92, 0.62, 0.22],
      secondaryLightColor: [0.66, 0.92, 0.36],
      ambientColor: [0.98, 0.78, 0.38],
      propStyle: "tents",
      defaultMonsters: ["gobo_stabby", "gobo_slashy", "gobo_chieftain"]
    },
    planet_of_the_eyes: {
      id: "planet_of_the_eyes",
      nameEn: "Planet of the Eyes",
      nameCn: "眼球星球",
      isDungeon: false,
      backdropArchetype: "astral_arena",
      clearColor: [0.07, 0.03, 0.11],
      skyTint: [0.82, 0.56, 0.98],
      floorTint: [0.76, 0.62, 0.94],
      pillarTint: [0.72, 0.52, 0.92],
      runeColor: [0.86, 0.38, 0.98],
      primaryLightColor: [0.82, 0.28, 0.88],
      secondaryLightColor: [0.42, 0.92, 1],
      ambientColor: [0.92, 0.54, 1],
      propStyle: "eyes",
      defaultMonsters: ["eye", "veyes", "the_watcher"]
    },
    sorcerers_tower: {
      id: "sorcerers_tower",
      nameEn: "Sorcerer's Tower",
      nameCn: "法师塔",
      isDungeon: false,
      backdropArchetype: "astral_arena",
      clearColor: [0.04, 0.05, 0.13],
      skyTint: [0.64, 0.72, 1],
      floorTint: [0.72, 0.78, 0.98],
      pillarTint: [0.66, 0.74, 0.98],
      runeColor: [0.38, 0.82, 1],
      primaryLightColor: [0.48, 0.36, 0.98],
      secondaryLightColor: [0.34, 0.94, 1],
      ambientColor: [0.58, 0.88, 1],
      propStyle: "stars",
      defaultMonsters: ["ice_sorcerer", "flame_sorcerer", "archmage"]
    },
    bear_with_it: {
      id: "bear_with_it",
      nameEn: "Bear With It",
      nameCn: "熊出没",
      isDungeon: false,
      backdropArchetype: "outdoor",
      clearColor: [0.05, 0.08, 0.1],
      skyTint: [0.74, 0.88, 0.94],
      floorTint: [0.82, 0.88, 0.84],
      pillarTint: [0.76, 0.84, 0.86],
      runeColor: [0.56, 0.88, 0.98],
      primaryLightColor: [0.76, 0.64, 0.44],
      secondaryLightColor: [0.58, 0.92, 1],
      ambientColor: [0.84, 0.94, 1],
      propStyle: "vines",
      defaultMonsters: ["black_bear", "grizzly_bear", "polar_bear"]
    },
    golem_cave: {
      id: "golem_cave",
      nameEn: "Golem Cave",
      nameCn: "魔像洞穴",
      isDungeon: false,
      backdropArchetype: "cavern",
      clearColor: [0.04, 0.05, 0.08],
      skyTint: [0.96, 0.98, 1],
      floorTint: [0.92, 0.96, 1],
      pillarTint: [0.64, 0.74, 0.88],
      runeColor: [0.26, 0.88, 0.98],
      primaryLightColor: [0.24, 0.82, 0.96],
      secondaryLightColor: [0.98, 0.72, 0.28],
      ambientColor: [0.46, 0.92, 1],
      propStyle: "crystals",
      defaultMonsters: ["magnetic_golem", "granite_golem", "stalactite_golem"]
    },
    twilight_zone: {
      id: "twilight_zone",
      nameEn: "Twilight Zone",
      nameCn: "暮光之地",
      isDungeon: false,
      backdropArchetype: "cavern",
      clearColor: [0.05, 0.03, 0.09],
      skyTint: [0.66, 0.52, 0.86],
      floorTint: [0.68, 0.58, 0.82],
      pillarTint: [0.62, 0.52, 0.78],
      runeColor: [0.78, 0.34, 0.92],
      primaryLightColor: [0.88, 0.22, 0.46],
      secondaryLightColor: [0.62, 0.44, 0.96],
      ambientColor: [0.86, 0.48, 0.92],
      propStyle: "ruins",
      defaultMonsters: ["vampire", "werewolf", "vampire_lord"]
    },
    infernal_abyss: {
      id: "infernal_abyss",
      nameEn: "Infernal Abyss",
      nameCn: "炼狱深渊",
      isDungeon: false,
      backdropArchetype: "volcanic_abyss",
      clearColor: [0.1, 0.03, 0.03],
      skyTint: [1, 0.94, 0.9],
      floorTint: [1, 0.92, 0.86],
      pillarTint: [0.86, 0.48, 0.42],
      runeColor: [1, 0.44, 0.16],
      primaryLightColor: [1, 0.32, 0.14],
      secondaryLightColor: [1, 0.78, 0.22],
      ambientColor: [1, 0.58, 0.24],
      propStyle: "lava",
      defaultMonsters: ["imp", "flame_elemental", "balrog"]
    },
    dragon_planet: {
      id: "dragon_planet",
      nameEn: "Dragon Planet",
      nameCn: "巨龙星球",
      isDungeon: false,
      backdropArchetype: "astral_arena",
      clearColor: [0.03, 0.03, 0.08],
      skyTint: [1, 1, 1],
      floorTint: [1, 1, 1],
      pillarTint: [1, 1, 1],
      runeColor: [0.24, 0.74, 1],
      primaryLightColor: [0.56, 0.24, 0.95],
      secondaryLightColor: [0.18, 0.75, 1],
      ambientColor: [0.56, 0.84, 1],
      propStyle: "stars",
      defaultMonsters: ["frostfire_dragon", "elder_dragon", "ancient_dragon"]
    },
    chimerical_den: {
      id: "chimerical_den",
      nameEn: "Chimerical Den",
      nameCn: "奇美拉巢穴",
      isDungeon: true,
      backdropArchetype: "cavern",
      clearColor: [0.08, 0.06, 0.04],
      skyTint: [0.96, 0.82, 0.56],
      floorTint: [0.94, 0.84, 0.64],
      pillarTint: [0.88, 0.76, 0.54],
      runeColor: [0.98, 0.78, 0.32],
      primaryLightColor: [0.96, 0.62, 0.26],
      secondaryLightColor: [0.46, 0.92, 0.74],
      ambientColor: [1, 0.84, 0.44],
      propStyle: "ruins",
      defaultMonsters: ["jackalope", "manticore", "griffin"]
    },
    sinister_circus: {
      id: "sinister_circus",
      nameEn: "Sinister Circus",
      nameCn: "邪恶马戏团",
      isDungeon: true,
      backdropArchetype: "outdoor",
      clearColor: [0.09, 0.03, 0.07],
      skyTint: [0.98, 0.56, 0.78],
      floorTint: [0.92, 0.68, 0.82],
      pillarTint: [0.94, 0.58, 0.72],
      runeColor: [0.98, 0.32, 0.58],
      primaryLightColor: [0.96, 0.26, 0.48],
      secondaryLightColor: [1, 0.84, 0.28],
      ambientColor: [1, 0.54, 0.76],
      propStyle: "tents",
      defaultMonsters: ["juggler", "ringmaster", "wicked_clown"]
    },
    enchanted_fortress: {
      id: "enchanted_fortress",
      nameEn: "Enchanted Fortress",
      nameCn: "附魔堡垒",
      isDungeon: true,
      backdropArchetype: "astral_arena",
      clearColor: [0.04, 0.05, 0.11],
      skyTint: [0.76, 0.82, 1],
      floorTint: [0.84, 0.88, 0.98],
      pillarTint: [0.78, 0.84, 0.98],
      runeColor: [0.48, 0.74, 1],
      primaryLightColor: [0.62, 0.46, 0.98],
      secondaryLightColor: [0.44, 0.92, 1],
      ambientColor: [0.72, 0.86, 1],
      propStyle: "ruins",
      defaultMonsters: ["enchanted_rook", "enchanted_knight", "enchanted_queen"]
    },
    pirate_cove: {
      id: "pirate_cove",
      nameEn: "Pirate Cove",
      nameCn: "海盗湾",
      isDungeon: true,
      backdropArchetype: "outdoor",
      clearColor: [0.03, 0.07, 0.09],
      skyTint: [0.58, 0.84, 0.92],
      floorTint: [0.84, 0.76, 0.62],
      pillarTint: [0.76, 0.66, 0.52],
      runeColor: [0.96, 0.78, 0.34],
      primaryLightColor: [0.22, 0.74, 0.88],
      secondaryLightColor: [0.98, 0.78, 0.32],
      ambientColor: [0.96, 0.84, 0.48],
      propStyle: "coral",
      defaultMonsters: ["pirate_buccaneer", "pirate_cannoneer", "pirate_captain"]
    },
    constellation_temple: {
      id: "constellation_temple",
      nameEn: "Constellation Temple",
      nameCn: "星象神殿",
      isDungeon: true,
      backdropArchetype: "astral_arena",
      clearColor: [0.03, 0.04, 0.11],
      skyTint: [0.82, 0.86, 1],
      floorTint: [0.88, 0.9, 1],
      pillarTint: [0.86, 0.88, 1],
      runeColor: [0.98, 0.86, 0.42],
      primaryLightColor: [0.44, 0.66, 1],
      secondaryLightColor: [1, 0.86, 0.44],
      ambientColor: [1, 0.92, 0.58],
      propStyle: "stars",
      defaultMonsters: ["star_guardian", "solar_archon", "celestial_sovereign"]
    },
    labyrinth_chamber: {
      id: "labyrinth_chamber",
      nameEn: "Labyrinth Chamber",
      nameCn: "迷宫石室",
      isDungeon: true,
      backdropArchetype: "cavern",
      clearColor: [0.03, 0.03, 0.06],
      skyTint: [0.56, 0.52, 0.68],
      floorTint: [0.58, 0.56, 0.68],
      pillarTint: [0.48, 0.46, 0.6],
      runeColor: [0.28, 0.86, 1],
      primaryLightColor: [1, 0.54, 0.18],
      secondaryLightColor: [0.24, 0.86, 1],
      ambientColor: [1, 0.72, 0.36],
      propStyle: "labyrinth_sconces",
      defaultMonsters: ["shadow_archer", "mimic", "cyclops"]
    }
  });
  function getCombatBiome(zoneId) {
    if (zoneId && zoneId in COMBAT_BIOMES) {
      return COMBAT_BIOMES[zoneId];
    }
    return COMBAT_BIOMES.dragon_planet;
  }
  __name(getCombatBiome, "getCombatBiome");

  // src/core/state-mirror.ts
  var INITIAL_LABYRINTH_TELEMETRY = Object.freeze({
    active: false,
    floor: 1,
    roomType: "portal",
    skillZone: null,
    monsterId: null,
    monsterName: null,
    monsterLevel: null,
    roomProgress: 0,
    remainingSec: null,
    doubleProgressSeq: 0
  });
  var INITIAL_SKILLING_TELEMETRY = Object.freeze({
    actionHrid: null,
    targetSlug: null,
    targetItemHrid: null,
    activeToolHrid: null,
    tierPalette: "standard",
    currentCount: 0,
    maxCount: 0,
    queueLength: 0,
    durationSec: 0,
    enhancingLevel: null,
    enhancingOutcome: "none",
    alchemyMode: null,
    recentYieldLabel: null
  });
  var INITIAL_EQUIPMENT_STATE = Object.freeze({
    slots: Object.freeze({}),
    maxEnhancement: 0,
    avgEnhancement: 0,
    weaponEnhancement: 0
  });
  var DEFAULT_EQUIPMENT = Object.freeze({
    weaponTier: "holy",
    armorTier: "plate",
    weaponHrid: null,
    armorHrid: null
  });
  var INITIAL_COMBAT_TELEMETRY = Object.freeze({
    mode: "live",
    combatZoneId: "dragon_planet",
    allies: Object.freeze([]),
    enemies: Object.freeze([]),
    actionEvents: Object.freeze([]),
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
    avatarHrid: null,
    avatarOutfitHrid: null,
    recentLoot: Object.freeze([]),
    recentXp: Object.freeze([]),
    completionCount: 0,
    equipment: INITIAL_EQUIPMENT_STATE,
    combat: INITIAL_COMBAT_TELEMETRY,
    skilling: INITIAL_SKILLING_TELEMETRY,
    labyrinth: INITIAL_LABYRINTH_TELEMETRY,
    personalBuffs: EMPTY_PERSONAL_BUFF_SNAPSHOT,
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
      patterns: [
        /\bcombat\b/i,
        /\bfighting\b/i,
        /\bbattle(?:\s*#\d+)?\b/i,
        /\bdungeon\b/i,
        /\(T[0-5]\)/i,
        /\((?:队伍|Party)\)/i,
        /交战\s*#\d+/,
        /战斗/,
        /副本/,
        /狩猎/
      ]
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
        /\b(?:slime|monster|arena|hunting)\b/i,
        /魔像洞穴|傀儡洞穴/,
        /臭味星球|沼泽星球|海洋星球|水之星球|丛林星球|哥布林星球|眼球星球/,
        /法师塔|巫师塔|熊出没|熊之谷|暮光之地|暮光区|炼狱深渊/,
        /龙星|龙之星|巨龙星球|星象神殿|星座神殿|星辰神殿/,
        /奇美拉|马戏团|附魔堡垒|海盗湾/
      ]
    }
  ];
  var COMBAT_ZONE_RULES = [
    { id: "golem_cave", pattern: /(?:golem[_ ]?cave|魔像洞穴|傀儡洞穴)/i },
    { id: "smelly_planet", pattern: /(?:smelly[_ ]?planet|臭味星球)/i },
    { id: "swamp_planet", pattern: /(?:swamp[_ ]?planet|沼泽星球)/i },
    { id: "aqua_planet", pattern: /(?:aqua[_ ]?planet|海洋星球|水之星球)/i },
    { id: "jungle_planet", pattern: /(?:jungle[_ ]?planet|丛林星球)/i },
    { id: "gobo_planet", pattern: /(?:gobo[_ ]?planet|哥布林星球)/i },
    { id: "planet_of_the_eyes", pattern: /(?:planet[_ ]?of[_ ]?the[_ ]?eyes|眼球星球)/i },
    { id: "sorcerers_tower", pattern: /(?:sorcerers?['’]?s?[_ ]?tower|法师塔|巫师塔)/i },
    { id: "bear_with_it", pattern: /(?:bear[_ ]?with[_ ]?it|熊出没|熊之谷|忍受熊)/i },
    { id: "twilight_zone", pattern: /(?:twilight[_ ]?zone|暮光之地|暮光区)/i },
    { id: "infernal_abyss", pattern: /(?:infernal[_ ]?abyss|炼狱深渊)/i },
    { id: "dragon_planet", pattern: /(?:dragon[_ ]?planet|巨龙星球|龙之星|龙星)/i },
    { id: "chimerical_den", pattern: /(?:chimerical[_ ]?den|奇美拉巢穴|奇美拉)/i },
    { id: "sinister_circus", pattern: /(?:sinister[_ ]?circus|邪恶马戏团|诡异马戏团|马戏团)/i },
    { id: "enchanted_fortress", pattern: /(?:enchanted[_ ]?fortress|附魔堡垒)/i },
    { id: "pirate_cove", pattern: /(?:pirate[_ ]?cove|海盗湾)/i },
    { id: "constellation_temple", pattern: /(?:constellation[_ ]?temple|星象神殿|星座神殿|星辰神殿)/i }
  ];
  function classifyCombatZone(actionTextOrHrid) {
    if (!actionTextOrHrid) return null;
    const s = actionTextOrHrid.trim();
    if (!s) return null;
    for (const rule of COMBAT_ZONE_RULES) {
      if (rule.pattern.test(s)) {
        return rule.id;
      }
    }
    return null;
  }
  __name(classifyCombatZone, "classifyCombatZone");
  var CN_MONSTER_SLUGS = Object.freeze({
    磁力魔像: "magnetic_golem",
    花岗岩魔像: "granite_golem",
    钟乳石魔像: "stalactite_golem",
    黑曜石魔像: "obsidian_golem",
    水晶巨像: "crystal_colossus",
    熔岩魔像: "lava_golem",
    钢铁魔像: "iron_golem",
    冰火巨龙: "frostfire_dragon",
    霜火巨龙: "frostfire_dragon",
    霜火龙: "frostfire_dragon",
    常青巨龙: "green_dragon",
    常青龙: "green_dragon",
    黑曜石巨龙: "black_dragon",
    黑曜石龙: "black_dragon",
    炼狱巨龙: "red_dragon",
    炼狱龙: "red_dragon",
    远古巨龙: "ancient_dragon",
    远古星龙: "ancient_dragon",
    长老巨龙: "elder_dragon",
    长老龙: "elder_dragon",
    红龙: "red_dragon",
    蓝龙: "blue_dragon",
    绿龙: "green_dragon",
    黑龙: "black_dragon",
    吸血鬼: "vampire",
    吸血鬼领主: "vampire_lord",
    狼人: "werewolf",
    奶牛: "cow",
    史莱姆: "slimy",
    青蛙: "frog",
    毒蛙: "venomous_frog",
    螃蟹: "crab",
    海妖: "leviathan",
    树人: "treant",
    远古树人: "ancient_treant",
    哥布林酋长: "gobo_chieftain",
    眼球: "eye",
    凝视者: "the_watcher",
    大法师: "archmage",
    黑熊: "black_bear",
    灰熊: "grizzly_bear",
    北极熊: "polar_bear",
    熊猫: "panda",
    炎魔: "balrog",
    狮鹫: "griffin",
    蝎尾狮: "manticore",
    邪恶小丑: "wicked_clown",
    附魔皇后: "enchanted_queen",
    海盗船长: "pirate_captain",
    星辰主宰: "celestial_sovereign"
  });
  function normalizeMonsterId(nameOrHrid, fallbackZone = "dragon_planet") {
    if (!nameOrHrid) {
      return getCombatBiome(fallbackZone).defaultMonsters[0] ?? "ancient_dragon";
    }
    const trimmed = nameOrHrid.trim();
    if (!trimmed) {
      return getCombatBiome(fallbackZone).defaultMonsters[0] ?? "ancient_dragon";
    }
    for (const [cn, slug] of Object.entries(CN_MONSTER_SLUGS)) {
      if (trimmed.includes(cn)) return slug;
    }
    const tail = trimmed.includes("/") ? trimmed.split("/").filter(Boolean).pop() ?? trimmed : trimmed;
    const cleaned = tail.replace(/\[.*?\]/g, "").replace(/\(.*?\)/g, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (!cleaned) {
      return getCombatBiome(fallbackZone).defaultMonsters[0] ?? "ancient_dragon";
    }
    if (cleaned === "ancient_star_dragon") return "ancient_dragon";
    if (cleaned === "evergreen_dragon" || cleaned === "emerald_dragon" || cleaned === "verdant_dragon") {
      return "green_dragon";
    }
    if (cleaned === "obsidian_dragon" || cleaned === "shadow_dragon") return "black_dragon";
    if (cleaned === "infernal_dragon" || cleaned === "crimson_dragon" || cleaned === "flame_dragon") {
      return "red_dragon";
    }
    if (cleaned === "sapphire_dragon" || cleaned === "ice_dragon" || cleaned === "crystal_dragon") {
      return "blue_dragon";
    }
    if (cleaned === "frost_dragon") return "frostfire_dragon";
    if (cleaned === "elder_star_dragon") return "elder_dragon";
    return cleaned;
  }
  __name(normalizeMonsterId, "normalizeMonsterId");
  function classifyCombatStyle(weaponOrAbility) {
    if (!weaponOrAbility) return "slash";
    const s = weaponOrAbility.toLowerCase();
    if (/(?:nature[_ ]?(?:staff|wand)|verdant|druid|entangle|vine|thorn|heal|缠绕|自然|治疗|荆棘)/.test(s)) {
      return "magic_nature";
    }
    if (/(?:water[_ ]?(?:staff|wand)|frost|glacial|ice|aqua|水杖|冰杖|水击|冰箭)/.test(s)) {
      return "magic_water";
    }
    if (/(?:fire[_ ]?(?:staff|wand)|blazing|infernal|flame|pyro|fireball|meteor|火杖|火球|烈焰|流星)/.test(s)) {
      return "magic_fire";
    }
    if (/(?:staff|wand|scepter|法杖|魔杖)/.test(s)) {
      return "magic_nature";
    }
    if (/(?:bow|crossbow|arrow|bolt|ranged|shot|弓|弩|箭|远程)/.test(s)) {
      return "ranged";
    }
    if (/(?:mace|hammer|club|bulwark|shield|flail|smash|锤|盾|钝击)/.test(s)) {
      return "smash";
    }
    if (/(?:spear|lance|dagger|rapier|trident|stab|poke|impale|长矛|匕首|刺击|突刺)/.test(s)) {
      return "stab";
    }
    return "slash";
  }
  __name(classifyCombatStyle, "classifyCombatStyle");
  function classifyCombatStyleFromStats(combatStats) {
    if (!combatStats || typeof combatStats !== "object") return null;
    const stats = combatStats;
    const hrids = Array.isArray(stats.combatStyleHrids) ? stats.combatStyleHrids.filter((v) => typeof v === "string").map((v) => v.toLowerCase()) : [];
    if (hrids.length === 0) return null;
    const dmgType = typeof stats.damageType === "string" ? stats.damageType.toLowerCase() : "";
    const joined = hrids.join(" ");
    if (joined.includes("magic")) {
      if (dmgType.includes("fire")) return "magic_fire";
      if (dmgType.includes("water")) return "magic_water";
      if (dmgType.includes("nature")) return "magic_nature";
      return "magic_nature";
    }
    if (joined.includes("ranged")) return "ranged";
    if (joined.includes("smash")) return "smash";
    if (joined.includes("stab")) return "stab";
    if (joined.includes("slash")) return "slash";
    return null;
  }
  __name(classifyCombatStyleFromStats, "classifyCombatStyleFromStats");
  function extractAbilitySlug(hrid) {
    if (typeof hrid !== "string") return null;
    const trimmed = hrid.trim();
    if (!trimmed) return null;
    const tail = trimmed.split("/").filter(Boolean).pop() ?? trimmed;
    return tail.trim() || null;
  }
  __name(extractAbilitySlug, "extractAbilitySlug");
  function isAutoAttackLabel(name) {
    if (!name) return true;
    return /^(?:auto[_ ]?attack|自动攻击|普通攻击)$/i.test(name.trim());
  }
  __name(isAutoAttackLabel, "isAutoAttackLabel");
  var IDLE_PATTERN = /^(?:\s*|idle|none|resting|doing nothing|no action|no active action|空闲|待机|休息|无动作)$/i;
  function classifyActionCategory(actionTextOrHrid) {
    if (!actionTextOrHrid) return "idle";
    const normalized = actionTextOrHrid.trim();
    if (!normalized || IDLE_PATTERN.test(normalized)) {
      return "idle";
    }
    for (const pass of [HRID_RULES, SKILL_VERB_RULES]) {
      for (const rule of pass) {
        for (const pattern of rule.patterns) {
          if (pattern.test(normalized)) {
            return rule.zone;
          }
        }
      }
    }
    if (classifyCombatZone(normalized) !== null) {
      return "combat";
    }
    for (const rule of NOUN_FALLBACK_RULES) {
      for (const pattern of rule.patterns) {
        if (pattern.test(normalized)) {
          return rule.zone;
        }
      }
    }
    return "idle";
  }
  __name(classifyActionCategory, "classifyActionCategory");
  function humanizeHridSegment(hrid) {
    if (!hrid) return "";
    const cleaned = hrid.split("::")[0] ?? hrid;
    const parts = cleaned.split("/").filter(Boolean);
    const tail = parts[parts.length - 1] ?? cleaned;
    return tail.split("_").filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  }
  __name(humanizeHridSegment, "humanizeHridSegment");
  function clampProgress(value) {
    if (!Number.isFinite(value)) return 0;
    if (value > 1 && value <= 100) return Math.min(1, Math.max(0, value / 100));
    return Math.min(1, Math.max(0, value));
  }
  __name(clampProgress, "clampProgress");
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
    if (typeof getComputedStyle === "function") {
      try {
        const cs = getComputedStyle(fill);
        const tf = cs?.transform;
        if (tf && tf !== "none") {
          const m = tf.match(/^matrix\(\s*([0-9.eE+-]+)\s*,\s*([0-9.eE+-]+)/);
          if (m) {
            const scaleX = Number.parseFloat(m[1]);
            const skewY = Number.parseFloat(m[2]);
            if (Number.isFinite(scaleX) && Math.abs(skewY) < 1e-4 && scaleX >= 0 && scaleX < 0.999) {
              return clampProgress(scaleX);
            }
          }
        }
      } catch {
      }
    }
    const widthStyle = fill.style?.width;
    let inlineWidthPct = null;
    if (widthStyle && widthStyle.endsWith("%")) {
      const pct = Number.parseFloat(widthStyle);
      if (Number.isFinite(pct)) {
        if (pct > 0 && pct < 99.9) return clampProgress(pct / 100);
        inlineWidthPct = pct;
      }
    }
    if (fill !== el && typeof el.getBoundingClientRect === "function" && typeof fill.getBoundingClientRect === "function") {
      const outerRect = el.getBoundingClientRect();
      const innerRect = fill.getBoundingClientRect();
      if (outerRect.width > 0 && innerRect.width >= 0) {
        return clampProgress(innerRect.width / outerRect.width);
      }
    }
    if (inlineWidthPct !== null) {
      return clampProgress(inlineWidthPct / 100);
    }
    const textMatch = (el.textContent ?? "").match(/(\d+(?:\.\d+)?)\s*%/);
    if (textMatch) {
      return clampProgress(Number.parseFloat(textMatch[1]) / 100);
    }
    return 0;
  }
  __name(parseProgressFromElement, "parseProgressFromElement");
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
  __name(classifyWeaponTier, "classifyWeaponTier");
  function classifyArmorTier(hridOrName) {
    if (!hridOrName) return "plate";
    const s = hridOrName.toLowerCase();
    if (/(celestial|radiant|astral|cosmic|天界|光辉|星辰)/.test(s)) return "celestial";
    if (/(plate|cheese|holy|crimson|iron|steel|铠甲|板甲|神圣)/.test(s)) return "plate";
    if (/(leather|hide|scale|皮甲|龙鳞)/.test(s)) return "leather";
    return "cloth";
  }
  __name(classifyArmorTier, "classifyArmorTier");
  function extractTargetSlug(actionHrid) {
    if (!actionHrid) return null;
    const parts = actionHrid.split("::")[0].split("/").filter(Boolean);
    const tail = parts[parts.length - 1]?.trim();
    return tail ? tail.toLowerCase() : null;
  }
  __name(extractTargetSlug, "extractTargetSlug");
  function classifyMaterialTier(actionHrid, targetSlug, actionName) {
    const s = `${actionHrid ?? ""} ${targetSlug ?? ""} ${actionName ?? ""}`.toLowerCase();
    if (/(eternal|starlight|celestial|永恒|星光|天界)/.test(s)) {
      return "eternal";
    }
    if (/(holy|radiant|star_|cosmic|astral|mythic|solar|sun|神圣|光辉|星辰)/.test(s)) {
      return "holy";
    }
    if (/(rainbow|prismatic|彩虹|棱镜)/.test(s)) return "rainbow";
    if (/(arcane|void|abyssal|purpleheart|ginkgo|mystic|sorcerer|obsidian|奥术|神秘|虚空|深渊|紫心)/.test(s)) {
      return "arcane";
    }
    if (/(crimson|redwood|infernal|lava|ruby|volcanic|flame|fire|绛红|猩红|红木|熔岩|烈焰)/.test(s)) {
      return "crimson";
    }
    if (/(burble|purple|深紫)/.test(s)) {
      return "burble";
    }
    if (/(azure|frost|ice|aqua|sapphire|crystal|cobalt|birch|cedar|蔚蓝|冰霜|水晶|天蓝|白桦)/.test(s)) {
      return "azure";
    }
    if (/(verdant|emerald|jade|nature|bamboo|moss|forest|翡翠|翠绿|自然|竹)/.test(s)) {
      return "verdant";
    }
    return "standard";
  }
  __name(classifyMaterialTier, "classifyMaterialTier");
  function parseEnhancingLevel(primaryItemHash, actionName) {
    if (primaryItemHash) {
      const m = primaryItemHash.match(/::\+?(\d+)\s*$/);
      if (m) return Number.parseInt(m[1], 10);
      if (primaryItemHash.includes("/items/")) return 0;
    }
    if (actionName) {
      const m = actionName.match(/\+(\d+)\b/);
      if (m) return Number.parseInt(m[1], 10);
    }
    return null;
  }
  __name(parseEnhancingLevel, "parseEnhancingLevel");
  function classifyAlchemyMode(actionHrid, actionName) {
    const s = `${actionHrid ?? ""} ${actionName ?? ""}`.toLowerCase();
    if (/(coinify|点金)/.test(s)) return "coinify";
    if (/(decompose|分解)/.test(s)) return "decompose";
    if (/(transmute|转化)/.test(s)) return "transmute";
    return null;
  }
  __name(classifyAlchemyMode, "classifyAlchemyMode");
  function parseDurationFromProgressElement(el) {
    if (!el) return 0;
    const fill = queryFirst(MWI_SELECTORS.progressFill, el);
    for (const node of fill && fill !== el ? [el, fill] : [el]) {
      const cssVar = node.style?.getPropertyValue?.("--duration")?.trim() ?? "";
      if (cssVar) {
        const parsed = Number.parseFloat(cssVar);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
      const styleAttr = node.getAttribute?.("style") ?? "";
      const styleMatch = styleAttr.match(/--duration\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
      if (styleMatch) {
        const parsed = Number.parseFloat(styleMatch[1]);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
    }
    const textMatch = (el.textContent ?? "").match(/(\d+(?:\.\d+)?)\s*s\b/i);
    if (textMatch) {
      const parsed = Number.parseFloat(textMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return 0;
  }
  __name(parseDurationFromProgressElement, "parseDurationFromProgressElement");
  var KNOWN_EQUIPMENT_SLOTS = /* @__PURE__ */ new Set([
    "back",
    "head",
    "body",
    "legs",
    "hands",
    "feet",
    "main_hand",
    "off_hand",
    "milking_tool",
    "foraging_tool",
    "woodcutting_tool",
    "cheesesmithing_tool",
    "crafting_tool",
    "tailoring_tool",
    "cooking_tool",
    "brewing_tool",
    "alchemy_tool",
    "enhancing_tool",
    "belt",
    "pouch",
    "neck",
    "earrings",
    "ring",
    "charm",
    "trinket"
  ]);
  var ZONE_TO_TOOL_SLOT = Object.freeze({
    milking: "milking_tool",
    foraging: "foraging_tool",
    woodcutting: "woodcutting_tool",
    cheesesmithing: "cheesesmithing_tool",
    crafting: "crafting_tool",
    tailoring: "tailoring_tool",
    cooking: "cooking_tool",
    brewing: "brewing_tool",
    alchemy: "alchemy_tool",
    enhancing: "enhancing_tool"
  });
  function normalizeLocationSlotId(locKey) {
    const raw = locKey.replace(/^\/item_locations\//, "").trim().toLowerCase();
    if (raw === "two_hand") return "main_hand";
    return KNOWN_EQUIPMENT_SLOTS.has(raw) ? raw : null;
  }
  __name(normalizeLocationSlotId, "normalizeLocationSlotId");
  function extractEquippedEntry(val) {
    if (!val || typeof val !== "object") return null;
    if (val instanceof Map) {
      for (const v of val.values()) {
        const hit = extractEquippedEntry(v);
        if (hit) return hit;
      }
      return null;
    }
    if (Array.isArray(val)) {
      for (const v of val) {
        const hit = extractEquippedEntry(v);
        if (hit) return hit;
      }
      return null;
    }
    const rec = val;
    if (typeof rec.itemHrid === "string" && rec.itemHrid.trim()) {
      const enh = typeof rec.enhancementLevel === "number" && Number.isFinite(rec.enhancementLevel) ? Math.max(0, Math.floor(rec.enhancementLevel)) : 0;
      return Object.freeze({ itemHrid: rec.itemHrid.trim(), enhancementLevel: enh });
    }
    for (const v of Object.values(rec)) {
      if (v && typeof v === "object" && typeof v.itemHrid === "string") {
        return extractEquippedEntry(v);
      }
    }
    return null;
  }
  __name(extractEquippedEntry, "extractEquippedEntry");
  function parseCharacterEquipmentMap(rawMap, fallbackItems) {
    const slots = {};
    if (rawMap instanceof Map) {
      for (const [locKey, rawVal] of rawMap.entries()) {
        if (typeof locKey !== "string") continue;
        const slotId = normalizeLocationSlotId(locKey);
        if (!slotId) continue;
        const entry = extractEquippedEntry(rawVal);
        if (entry) slots[slotId] = entry;
      }
    } else if (rawMap && typeof rawMap === "object" && !Array.isArray(rawMap)) {
      for (const [locKey, rawVal] of Object.entries(rawMap)) {
        const slotId = normalizeLocationSlotId(locKey);
        if (!slotId) continue;
        const entry = extractEquippedEntry(rawVal);
        if (entry) slots[slotId] = entry;
      }
    }
    if (Array.isArray(fallbackItems)) {
      for (const raw of fallbackItems) {
        if (!raw || typeof raw !== "object") continue;
        const item = raw;
        if (typeof item.itemLocationHrid !== "string") continue;
        const slotId = normalizeLocationSlotId(item.itemLocationHrid);
        if (!slotId || slots[slotId]) continue;
        const entry = extractEquippedEntry(item);
        if (entry) slots[slotId] = entry;
      }
    }
    let maxEnh = 0;
    let sumEnh = 0;
    let count = 0;
    for (const entry of Object.values(slots)) {
      if (!entry) continue;
      if (entry.enhancementLevel > maxEnh) maxEnh = entry.enhancementLevel;
      sumEnh += entry.enhancementLevel;
      count += 1;
    }
    return Object.freeze({
      slots: Object.freeze(slots),
      maxEnhancement: maxEnh,
      avgEnhancement: count > 0 ? Number((sumEnh / count).toFixed(2)) : 0,
      weaponEnhancement: slots.main_hand?.enhancementLevel ?? 0
    });
  }
  __name(parseCharacterEquipmentMap, "parseCharacterEquipmentMap");
  var ALLY_GEAR_CACHE_KEY = "mwi_bifrost_ally_gear_v1";
  var ALLY_GEAR_CACHE_MAX_ENTRIES = 16;
  var allyGearLru = /* @__PURE__ */ new Map();
  var hydratedAllyGearStorage;
  function resolveAllyGearStorage(storage) {
    if (storage !== void 0) return storage;
    try {
      return typeof localStorage !== "undefined" ? localStorage : null;
    } catch {
      return null;
    }
  }
  __name(resolveAllyGearStorage, "resolveAllyGearStorage");
  function extractProfileSharedEquipment(payload) {
    if (!isPlainRecord(payload)) return null;
    if (typeof payload.type === "string" && payload.type !== "profile_shared") return null;
    const profile = isPlainRecord(payload.profile) ? payload.profile : payload;
    const sharable = isPlainRecord(profile.sharableCharacter) ? profile.sharableCharacter : null;
    const charObj = isPlainRecord(profile.character) ? profile.character : null;
    const name = nonEmptyStr(sharable?.name) ?? nonEmptyStr(charObj?.name) ?? nonEmptyStr(profile.name) ?? nonEmptyStr(payload.name);
    if (!name) return null;
    const rawWearables = profile.wearableItemMap ?? payload.wearableItemMap;
    if (!rawWearables || typeof rawWearables !== "object") return null;
    const fallbackList = Array.isArray(rawWearables) ? rawWearables : rawWearables instanceof Map ? Array.from(rawWearables.values()) : Object.values(rawWearables);
    const equipment = parseCharacterEquipmentMap(
      Array.isArray(rawWearables) ? null : rawWearables,
      fallbackList
    );
    if (Object.keys(equipment.slots).length === 0) return null;
    return { name, equipment };
  }
  __name(extractProfileSharedEquipment, "extractProfileSharedEquipment");
  function hydrateAllyGearCache(storage) {
    if (hydratedAllyGearStorage === storage) return;
    hydratedAllyGearStorage = storage;
    allyGearLru.clear();
    if (!storage) return;
    try {
      const raw = storage.getItem(ALLY_GEAR_CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      for (const row of parsed) {
        if (!Array.isArray(row) || typeof row[0] !== "string" || !Array.isArray(row[1])) continue;
        const key = row[0].trim().toLowerCase();
        if (!key) continue;
        const mapObj = {};
        for (const item of row[1]) {
          if (!Array.isArray(item) || typeof item[0] !== "string" || typeof item[1] !== "string") continue;
          const hrid = item[1].startsWith("/") ? item[1] : `/items/${item[1]}`;
          const enh = typeof item[2] === "number" && Number.isFinite(item[2]) ? Math.max(0, Math.floor(item[2])) : 0;
          mapObj[item[0]] = { itemHrid: hrid, enhancementLevel: enh };
        }
        const eq = parseCharacterEquipmentMap(mapObj);
        if (Object.keys(eq.slots).length > 0) {
          allyGearLru.delete(key);
          allyGearLru.set(key, eq);
        }
      }
      while (allyGearLru.size > ALLY_GEAR_CACHE_MAX_ENTRIES) {
        const oldest = allyGearLru.keys().next().value;
        if (oldest === void 0) break;
        allyGearLru.delete(oldest);
      }
    } catch {
    }
  }
  __name(hydrateAllyGearCache, "hydrateAllyGearCache");
  function persistAllyGearCache(storage) {
    if (!storage) return;
    try {
      const rows = [];
      for (const [key, eq] of allyGearLru.entries()) {
        const entries = [];
        for (const [slotId, item] of Object.entries(eq.slots)) {
          if (!item) continue;
          entries.push([slotId, item.itemHrid.replace(/^\/items\//, ""), item.enhancementLevel]);
        }
        if (entries.length > 0) rows.push([key, entries]);
      }
      storage.setItem(ALLY_GEAR_CACHE_KEY, JSON.stringify(rows));
    } catch {
    }
  }
  __name(persistAllyGearCache, "persistAllyGearCache");
  function cacheAllyEquipment(name, equipment, storage) {
    const key = name.trim().toLowerCase();
    if (!key || Object.keys(equipment.slots).length === 0) return false;
    const st = resolveAllyGearStorage(storage);
    hydrateAllyGearCache(st);
    allyGearLru.delete(key);
    allyGearLru.set(key, equipment);
    while (allyGearLru.size > ALLY_GEAR_CACHE_MAX_ENTRIES) {
      const oldest = allyGearLru.keys().next().value;
      if (oldest === void 0) break;
      allyGearLru.delete(oldest);
    }
    persistAllyGearCache(st);
    return true;
  }
  __name(cacheAllyEquipment, "cacheAllyEquipment");
  function getCachedAllyEquipment(name, storage) {
    if (!name) return null;
    const key = name.trim().toLowerCase();
    if (!key) return null;
    const st = resolveAllyGearStorage(storage);
    hydrateAllyGearCache(st);
    const hit = allyGearLru.get(key);
    if (!hit) return null;
    allyGearLru.delete(key);
    allyGearLru.set(key, hit);
    return hit;
  }
  __name(getCachedAllyEquipment, "getCachedAllyEquipment");
  function ingestProfileSharedPayload(payload, storage) {
    const parsed = extractProfileSharedEquipment(payload);
    if (!parsed) return null;
    cacheAllyEquipment(parsed.name, parsed.equipment, storage);
    return parsed;
  }
  __name(ingestProfileSharedPayload, "ingestProfileSharedPayload");
  var hookedWsPrototypes = /* @__PURE__ */ new WeakSet();
  var observedWsInstances = /* @__PURE__ */ new WeakSet();
  function handlePassiveProfileMessage(ev) {
    try {
      const data = ev.data;
      if (typeof data !== "string" || !data.includes('"profile_shared"')) return;
      ingestProfileSharedPayload(JSON.parse(data));
    } catch {
    }
  }
  __name(handlePassiveProfileMessage, "handlePassiveProfileMessage");
  function installPassiveProfileWsObserver() {
    try {
      if (typeof WebSocket === "undefined" || !WebSocket.prototype) return;
      const proto = WebSocket.prototype;
      if (hookedWsPrototypes.has(proto)) return;
      const origAdd = proto.addEventListener;
      if (typeof origAdd !== "function") return;
      hookedWsPrototypes.add(proto);
      const attachOnce = /* @__PURE__ */ __name((ws) => {
        if (!ws || typeof ws !== "object" || observedWsInstances.has(ws)) return;
        observedWsInstances.add(ws);
        try {
          origAdd.call(ws, "message", handlePassiveProfileMessage);
        } catch {
        }
      }, "attachOnce");
      proto.addEventListener = function(...args) {
        attachOnce(this);
        return origAdd.apply(this, args);
      };
      const onmsgDesc = Object.getOwnPropertyDescriptor(proto, "onmessage");
      if (onmsgDesc?.set && onmsgDesc.configurable !== false) {
        Object.defineProperty(proto, "onmessage", {
          ...onmsgDesc,
          set(fn) {
            attachOnce(this);
            onmsgDesc.set.call(this, fn);
          }
        });
      }
    } catch {
    }
  }
  __name(installPassiveProfileWsObserver, "installPassiveProfileWsObserver");
  function resolveSelfAllyIndex(allies, characterName) {
    if (allies.length === 0) return -1;
    const selfKey = (characterName ?? "").trim().toLowerCase();
    if (selfKey && selfKey !== "adventurer") {
      const matched = allies.findIndex((a) => a.name.trim().toLowerCase() === selfKey);
      if (matched >= 0) return matched;
      if (allies.length === 1 && /^hero\s+\d+$/i.test(allies[0].name.trim())) return 0;
      return -1;
    }
    return 0;
  }
  __name(resolveSelfAllyIndex, "resolveSelfAllyIndex");
  function selectActiveSkillingTool(zone, equipment, labyrinth) {
    const effectiveZone = labyrinth?.active && labyrinth.roomType === "skilling" && labyrinth.skillZone ? labyrinth.skillZone : zone;
    const toolSlot = ZONE_TO_TOOL_SLOT[effectiveZone];
    if (!toolSlot) return null;
    return equipment?.slots[toolSlot]?.itemHrid ?? null;
  }
  __name(selectActiveSkillingTool, "selectActiveSkillingTool");
  var cachedInitClientActionDetailMap;
  function getCachedInitClientActionDetailMap() {
    if (cachedInitClientActionDetailMap !== void 0) return cachedInitClientActionDetailMap;
    try {
      if (typeof localStorage === "undefined") {
        cachedInitClientActionDetailMap = null;
        return null;
      }
      const raw = localStorage.getItem("initClientData");
      if (!raw) {
        cachedInitClientActionDetailMap = null;
        return null;
      }
      const parsed = JSON.parse(raw);
      const map = parsed?.actionDetailMap;
      cachedInitClientActionDetailMap = map && typeof map === "object" ? map : null;
    } catch {
      cachedInitClientActionDetailMap = null;
    }
    return cachedInitClientActionDetailMap;
  }
  __name(getCachedInitClientActionDetailMap, "getCachedInitClientActionDetailMap");
  function resolveTargetItemHrid(opts) {
    if (opts.primaryItemHash) {
      const m = opts.primaryItemHash.match(/(\/items\/[a-z0-9_]+)/i);
      if (m?.[1]) return m[1].toLowerCase();
    }
    const hrid = opts.actionHrid?.trim() ?? "";
    if (hrid) {
      const detailMap = opts.actionDetailMap ?? getCachedInitClientActionDetailMap();
      const detail = detailMap?.[hrid];
      if (detail && typeof detail === "object") {
        const outputs = Array.isArray(detail.outputItems) ? detail.outputItems : null;
        const outHrid = outputs?.[0]?.itemHrid;
        if (typeof outHrid === "string" && outHrid.trim()) return outHrid.trim().toLowerCase();
        const drops = Array.isArray(detail.dropTable) ? detail.dropTable : null;
        const dropHrid = drops?.[0]?.itemHrid;
        if (typeof dropHrid === "string" && dropHrid.trim()) return dropHrid.trim().toLowerCase();
      }
      const slug = extractTargetSlug(hrid);
      if (slug) {
        if (!opts.knownSlugs || opts.knownSlugs.size === 0 || opts.knownSlugs.has(slug)) {
          return `/items/${slug}`;
        }
        const candidates = [
          slug.replace(/_tree$/, "_log"),
          slug.replace(/_cow$/, "_milk"),
          slug === "cow" ? "milk" : ""
        ].filter(Boolean);
        for (const c of candidates) {
          if (opts.knownSlugs.has(c)) return `/items/${c}`;
        }
      }
    }
    return null;
  }
  __name(resolveTargetItemHrid, "resolveTargetItemHrid");
  function readActorCastName(rec, extras) {
    return typeof rec.castingAbilityName === "string" && rec.castingAbilityName.trim() || extractAbilitySlug(extras.preparingAbilityHrid) || (typeof rec.abilityHrid === "string" ? humanizeHridSegment(rec.abilityHrid) : null) || (extras.isPreparingAutoAttack ? "Auto Attack" : null);
  }
  __name(readActorCastName, "readActorCastName");
  function isFin(v) {
    return typeof v === "number" && Number.isFinite(v);
  }
  __name(isFin, "isFin");
  function nonEmptyStr(v) {
    return typeof v === "string" && v.trim() ? v.trim() : null;
  }
  __name(nonEmptyStr, "nonEmptyStr");
  function numPos(v, fb) {
    return isFin(v) && v > 0 ? v : fb;
  }
  __name(numPos, "numPos");
  function numNonNeg(v, fb) {
    return isFin(v) ? Math.max(0, v) : fb;
  }
  __name(numNonNeg, "numNonNeg");
  function parsePlayerCombatActor(pRec, idx, fromStaticCombatUnit = false) {
    const d = pRec.combatDetails;
    const c = isPlainRecord(pRec.character) ? pRec.character : void 0;
    const ci = isPlainRecord(pRec.characterInfo) ? pRec.characterInfo : void 0;
    const name = nonEmptyStr(d?.name) ?? nonEmptyStr(pRec.name) ?? nonEmptyStr(c?.name) ?? nonEmptyStr(ci?.name) ?? `Hero ${idx + 1}`;
    const maxHp = numPos(d?.maxHitpoints ?? pRec.maxHitpoints, 1e3);
    const hp = numNonNeg(d?.currentHitpoints ?? pRec.currentHitpoints, maxHp);
    const maxMp = numPos(d?.maxManapoints ?? pRec.maxManapoints, 300);
    const mp = numNonNeg(d?.currentManapoints ?? pRec.currentManapoints, maxMp);
    const extras = readActorFiberExtras(pRec);
    const castName = readActorCastName(pRec, extras);
    const weaponHint = typeof pRec.weaponHrid === "string" && pRec.weaponHrid || castName || "";
    const avatarHrid = nonEmptyStr(pRec.avatarHrid) ?? nonEmptyStr(c?.avatarHrid) ?? nonEmptyStr(ci?.avatarHrid) ?? nonEmptyStr(d?.avatarHrid);
    const avatarOutfitHrid = nonEmptyStr(pRec.avatarOutfitHrid) ?? nonEmptyStr(c?.avatarOutfitHrid) ?? nonEmptyStr(ci?.avatarOutfitHrid) ?? nonEmptyStr(d?.avatarOutfitHrid);
    const weaponEnhRaw = pRec.weaponEnhancement ?? d?.weaponEnhancement ?? (isPlainRecord(pRec.mainHand) ? pRec.mainHand.enhancementLevel : void 0);
    const weaponEnhancement = typeof weaponEnhRaw === "number" && Number.isFinite(weaponEnhRaw) && weaponEnhRaw > 0 ? Math.floor(weaponEnhRaw) : void 0;
    return {
      id: `ally_${idx}_${name}`,
      name,
      isAlly: true,
      monsterId: null,
      hp,
      maxHp,
      mp,
      maxMp,
      alive: hp > 0,
      combatStyle: classifyCombatStyleFromStats(d?.combatStats ?? pRec.combatStats) ?? classifyCombatStyle(weaponHint),
      weaponTier: classifyWeaponTier(weaponHint),
      castingAbilityName: castName,
      castProgress: typeof pRec.castProgress === "number" ? clampProgress(pRec.castProgress) : 0,
      castSeq: typeof pRec.castSeq === "number" ? pRec.castSeq : 0,
      ...extras,
      ...fromStaticCombatUnit ? { fromStaticCombatUnit: true } : {},
      ...avatarHrid ? { avatarHrid } : {},
      ...avatarOutfitHrid ? { avatarOutfitHrid } : {},
      ...weaponEnhancement !== void 0 ? { weaponEnhancement } : {}
    };
  }
  __name(parsePlayerCombatActor, "parsePlayerCombatActor");
  function isPlainRecord(v) {
    return Boolean(v && typeof v === "object" && !Array.isArray(v));
  }
  __name(isPlainRecord, "isPlainRecord");
  function extractBattleAllies(obj, preferLabyrinth = false) {
    const nonEmpty = /* @__PURE__ */ __name((v) => Array.isArray(v) && v.length > 0 ? v : null, "nonEmpty");
    const partyList = nonEmpty(obj.players) ?? nonEmpty(obj.battlePlayers) ?? nonEmpty(obj.partyPlayers);
    const labList = nonEmpty(obj.labyrinthBattlePlayers);
    const list = preferLabyrinth ? labList ?? partyList : partyList ?? labList;
    if (list) {
      const out = [];
      for (let i = 0; i < Math.min(5, list.length); i++) {
        if (isPlainRecord(list[i])) out.push(parsePlayerCombatActor(list[i], i));
      }
      return out;
    }
    const rec = /* @__PURE__ */ __name((v) => isPlainRecord(v) ? v : null, "rec");
    const liveSingle = preferLabyrinth ? rec(obj.labyrinthBattlePlayer) ?? rec(obj.combatUnitInBattle) ?? rec(obj.combatPlayer) : rec(obj.combatUnitInBattle) ?? rec(obj.combatPlayer) ?? rec(obj.labyrinthBattlePlayer);
    if (liveSingle) {
      return [parsePlayerCombatActor(liveSingle, 0)];
    }
    if (isPlainRecord(obj.combatUnit) && obj.combatUnit.isPlayer === true) {
      return [parsePlayerCombatActor(obj.combatUnit, 0, true)];
    }
    return [];
  }
  __name(extractBattleAllies, "extractBattleAllies");
  function readActorFiberExtras(rec) {
    const out = {};
    if (typeof rec.preparingAbilityHrid === "string" && rec.preparingAbilityHrid.trim()) {
      out.preparingAbilityHrid = rec.preparingAbilityHrid.trim();
    }
    if (typeof rec.isPreparingAutoAttack === "boolean") out.isPreparingAutoAttack = rec.isPreparingAutoAttack;
    if (typeof rec.attackAttemptCounter === "number") out.attackAttemptCounter = rec.attackAttemptCounter;
    if (typeof rec.damageSplatCounter === "number") out.damageSplatCounter = rec.damageSplatCounter;
    if (typeof rec.criticalDamageSplatCounter === "number") {
      out.criticalDamageSplatCounter = rec.criticalDamageSplatCounter;
    }
    return out;
  }
  __name(readActorFiberExtras, "readActorFiberExtras");
  function extractGameCoreState(candidate) {
    if (!candidate || typeof candidate !== "object") return null;
    const root = candidate;
    const stateObj = root.state && typeof root.state === "object" ? root.state : root;
    const snapshot = {};
    const actions = stateObj.characterActions;
    if (Array.isArray(actions) && actions.length > 0) {
      snapshot.queueLength = actions.length;
      const first = actions[0];
      if (first && typeof first === "object") {
        const hrid = nonEmptyStr(first.actionHrid);
        if (hrid) snapshot.actionHrid = hrid;
        if (isFin(first.currentCount)) snapshot.currentCount = first.currentCount;
        if (isFin(first.maxCount)) snapshot.maxCount = first.maxCount;
        const itemHash = nonEmptyStr(first.primaryItemHash);
        if (itemHash) snapshot.primaryItemHash = itemHash;
        const updated = nonEmptyStr(first.updatedAt);
        if (updated) snapshot.actionUpdatedAt = updated;
        if (isFin(first.progress)) snapshot.progress = clampProgress(first.progress);
      }
    }
    if (isFin(stateObj.recentLootCounter)) snapshot.recentLootCounter = stateObj.recentLootCounter;
    if (Array.isArray(stateObj.recentLootItems)) snapshot.recentLootItems = stateObj.recentLootItems;
    const nonEmpty = /* @__PURE__ */ __name((v) => Array.isArray(v) && v.length > 0 ? v : null, "nonEmpty");
    const monsters = nonEmpty(stateObj.monsters) ?? nonEmpty(stateObj.battleMonsters) ?? nonEmpty(stateObj.combatMonsters) ?? nonEmpty(stateObj.labyrinthBattleMonsters);
    if (monsters && monsters.length > 0) {
      const zoneHint = classifyCombatZone(snapshot.actionHrid ?? snapshot.actionName) ?? "dragon_planet";
      const parsedEnemies = [];
      for (let i = 0; i < Math.min(5, monsters.length); i++) {
        const m = monsters[i];
        if (!m || typeof m !== "object") continue;
        const mRec = m;
        const details = mRec.combatDetails;
        const rawName = nonEmptyStr(details?.name) || nonEmptyStr(mRec.name) || (typeof mRec.hrid === "string" ? humanizeHridSegment(mRec.hrid) : `Enemy ${i + 1}`);
        const maxHp = numPos(details?.maxHitpoints ?? mRec.maxHitpoints, 1e3);
        const hp = numNonNeg(details?.currentHitpoints ?? mRec.currentHitpoints, maxHp);
        const maxMp = numPos(details?.maxManapoints ?? mRec.maxManapoints, 200);
        const mp = numNonNeg(details?.currentManapoints ?? mRec.currentManapoints, maxMp);
        const extras = readActorFiberExtras(mRec);
        const castName = readActorCastName(mRec, extras);
        const mSlug = normalizeMonsterId(typeof mRec.hrid === "string" ? mRec.hrid : rawName, zoneHint);
        parsedEnemies.push({
          id: `enemy_${i}_${mSlug}`,
          name: rawName,
          isAlly: false,
          monsterId: mSlug,
          hp,
          maxHp,
          mp,
          maxMp,
          alive: hp > 0,
          combatStyle: classifyCombatStyleFromStats(details?.combatStats ?? mRec.combatStats) ?? classifyCombatStyle(castName ?? mSlug),
          weaponTier: "novice",
          castingAbilityName: castName,
          castProgress: typeof mRec.castProgress === "number" ? clampProgress(mRec.castProgress) : 0,
          castSeq: typeof mRec.castSeq === "number" ? mRec.castSeq : 0,
          ...extras
        });
      }
      if (parsedEnemies.length > 0) {
        snapshot.enemies = parsedEnemies;
        const primary = parsedEnemies.find((e) => e.alive) ?? parsedEnemies[0];
        snapshot.monsterName = primary.name;
        snapshot.bossHp = primary.hp;
        snapshot.bossMaxHp = primary.maxHp;
      }
    } else if (stateObj.combatUnit && typeof stateObj.combatUnit === "object") {
      const unit = stateObj.combatUnit;
      const target = unit.target ?? unit.monster ?? unit;
      const details = target.combatDetails;
      const rawName = nonEmptyStr(target.monsterName) || nonEmptyStr(details?.name) || (typeof target.hrid === "string" ? humanizeHridSegment(target.hrid) : "");
      if (rawName && target.isPlayer !== true) snapshot.monsterName = rawName;
      const bHp = details?.currentHitpoints ?? target.currentHitpoints;
      const bMaxHp = details?.maxHitpoints ?? target.maxHitpoints;
      if (isFin(bHp)) snapshot.bossHp = Math.max(0, bHp);
      if (isFin(bMaxHp) && bMaxHp > 0) snapshot.bossMaxHp = bMaxHp;
    }
    const parsedAllies = extractBattleAllies(stateObj);
    if (parsedAllies.length > 0) {
      snapshot.allies = parsedAllies;
      snapshot.playerHp = parsedAllies[0].hp;
      snapshot.playerMaxHp = parsedAllies[0].maxHp;
    }
    const charItems = Array.isArray(stateObj.characterItems) ? stateObj.characterItems : null;
    const locMap = stateObj.characterItemByLocationMap;
    if (locMap || charItems) {
      const parsedEq = parseCharacterEquipmentMap(locMap, charItems);
      if (Object.keys(parsedEq.slots).length > 0) {
        snapshot.equipment = parsedEq;
        if (parsedEq.slots.main_hand?.itemHrid) snapshot.weaponHrid = parsedEq.slots.main_hand.itemHrid;
        if (parsedEq.slots.body?.itemHrid) snapshot.armorHrid = parsedEq.slots.body.itemHrid;
      }
    }
    if (stateObj.actionDetailMaps && typeof stateObj.actionDetailMaps === "object") {
      snapshot.actionDetailMap = stateObj.actionDetailMaps;
    } else if (stateObj.actionDetailMap && typeof stateObj.actionDetailMap === "object") {
      snapshot.actionDetailMap = stateObj.actionDetailMap;
    }
    if (stateObj.character && typeof stateObj.character === "object") {
      const charRec = stateObj.character;
      if (typeof charRec.name === "string" && charRec.name.trim()) {
        snapshot.characterName = charRec.name.trim();
      }
      const avatarHrid = nonEmptyStr(charRec.avatarHrid);
      if (avatarHrid) snapshot.avatarHrid = avatarHrid;
      const avatarOutfitHrid = nonEmptyStr(charRec.avatarOutfitHrid);
      if (avatarOutfitHrid) snapshot.avatarOutfitHrid = avatarOutfitHrid;
    }
    const personalBuffs = extractPersonalBuffsFromObject(stateObj);
    if (personalBuffs.length > 0) {
      snapshot.personalBuffs = personalBuffs;
    }
    for (const cand of [stateObj.sharedProfile, stateObj.characterProfile, stateObj.viewedProfile, stateObj.profile]) {
      const shared = extractProfileSharedEquipment(cand);
      if (shared) {
        snapshot.sharedProfileEquipment = shared;
        break;
      }
    }
    return Object.keys(snapshot).length > 0 ? snapshot : null;
  }
  __name(extractGameCoreState, "extractGameCoreState");
  function scoreBattleProps(p) {
    if (!p || typeof p !== "object") return -1;
    const r = p;
    const nonEmpty = /* @__PURE__ */ __name((v) => Array.isArray(v) && v.length > 0 ? v : null, "nonEmpty");
    const rawPlayers = nonEmpty(r.players) ?? nonEmpty(r.battlePlayers) ?? nonEmpty(r.labyrinthBattlePlayers) ?? (Array.isArray(r.players) ? r.players : Array.isArray(r.battlePlayers) ? r.battlePlayers : Array.isArray(r.labyrinthBattlePlayers) ? r.labyrinthBattlePlayers : null);
    const rawMonsters = nonEmpty(r.monsters) ?? nonEmpty(r.battleMonsters) ?? nonEmpty(r.labyrinthBattleMonsters) ?? (Array.isArray(r.monsters) ? r.monsters : Array.isArray(r.battleMonsters) ? r.battleMonsters : Array.isArray(r.labyrinthBattleMonsters) ? r.labyrinthBattleMonsters : null);
    if (!rawPlayers || !rawMonsters) return -1;
    const players = rawPlayers;
    const monsters = rawMonsters;
    if (players.length === 0 && monsters.length === 0) return -1;
    let score = players.length + monsters.length;
    for (const list of [players, monsters]) {
      for (const item of list) {
        if (!item || typeof item !== "object") continue;
        const o = item;
        score += (typeof o.attackAttemptCounter === "number" ? o.attackAttemptCounter : 0) + (typeof o.damageSplatCounter === "number" ? o.damageSplatCounter : 0) + (typeof o.criticalDamageSplatCounter === "number" ? o.criticalDamageSplatCounter : 0);
      }
    }
    return score;
  }
  __name(scoreBattleProps, "scoreBattleProps");
  function pickFreshestBattleFiber(fiber) {
    const alt = fiber.alternate;
    const curScore = scoreBattleProps(fiber.memoizedProps);
    const altScore = alt ? scoreBattleProps(alt.memoizedProps) : -1;
    if (curScore < 0 && altScore < 0) return null;
    if (alt && altScore > curScore) {
      return { props: alt.memoizedProps, fiber: alt };
    }
    return curScore >= 0 ? { props: fiber.memoizedProps, fiber } : alt ? { props: alt.memoizedProps, fiber: alt } : null;
  }
  __name(pickFreshestBattleFiber, "pickFreshestBattleFiber");
  function bfsReactRootFiber(rootEl, cachedFiber, maxNodes, picker) {
    try {
      if (cachedFiber && typeof cachedFiber === "object") {
        const hit = picker(cachedFiber);
        if (hit) return hit;
      }
      if (!rootEl) return null;
      const rec = rootEl;
      const c = rec._reactRootContainer;
      const ir = c?._internalRoot;
      const ck = !c && !ir ? Object.keys(rec).find((k) => k.startsWith("__reactContainer$")) : void 0;
      const startNode = c?.current ?? ir?.current ?? (ck ? rec[ck] : void 0);
      if (!startNode || typeof startNode !== "object") return null;
      const queue = [startNode];
      const visited = /* @__PURE__ */ new Set();
      for (let head = 0; head < queue.length && visited.size < maxNodes; head++) {
        const node = queue[head];
        if (!node || visited.has(node)) continue;
        visited.add(node);
        const hit = picker(node);
        if (hit) return hit;
        for (const next of [node.child, node.sibling]) {
          if (next && typeof next === "object" && !visited.has(next)) {
            queue.push(next);
          }
        }
      }
      return null;
    } catch {
      return null;
    }
  }
  __name(bfsReactRootFiber, "bfsReactRootFiber");
  function findLiveBattleFiberProps(rootEl, cachedFiber, maxNodes = 6e3) {
    return bfsReactRootFiber(rootEl, cachedFiber, maxNodes, pickFreshestBattleFiber);
  }
  __name(findLiveBattleFiberProps, "findLiveBattleFiberProps");
  function scoreSkillingState(obj) {
    if (!obj || typeof obj !== "object") return -1;
    const r = obj;
    if (!Array.isArray(r.characterActions)) return -1;
    const first = r.characterActions[0];
    let score = r.characterActions.length > 0 ? 10 : 1;
    if (first && typeof first === "object") {
      if (typeof first.actionHrid === "string" && first.actionHrid.trim()) score += 100;
      if (typeof first.currentCount === "number" && Number.isFinite(first.currentCount)) score += first.currentCount;
      if (typeof first.updatedAt === "string") {
        const ts = Date.parse(first.updatedAt);
        if (Number.isFinite(ts)) score += ts % 1e9 * 1e-6;
      }
    }
    if (typeof r.recentLootCounter === "number" && Number.isFinite(r.recentLootCounter)) score += r.recentLootCounter * 0.5;
    return score;
  }
  __name(scoreSkillingState, "scoreSkillingState");
  function pickFreshestFiber(fiber, scoreFn, extractFn, propsFirst = false) {
    let best = null;
    for (const f of [fiber, fiber.alternate]) {
      if (!f || typeof f !== "object") continue;
      const st = f.stateNode?.state;
      for (const cand of propsFirst ? [f.memoizedProps, st] : [st, f.memoizedProps]) {
        const s = scoreFn(cand);
        if (s >= 0 && (!best || s > best.score)) {
          const val = extractFn(cand);
          if (val !== null) best = { val, fiber: f, score: s };
        }
      }
    }
    return best ? { val: best.val, fiber: best.fiber } : null;
  }
  __name(pickFreshestFiber, "pickFreshestFiber");
  function findLiveSkillingFiberState(rootEl, cachedFiber, maxNodes = 300) {
    const hit = bfsReactRootFiber(
      rootEl,
      cachedFiber,
      maxNodes,
      (f) => pickFreshestFiber(f, scoreSkillingState, (c) => c)
    );
    return hit ? { state: hit.val, fiber: hit.fiber } : null;
  }
  __name(findLiveSkillingFiberState, "findLiveSkillingFiberState");
  var LABYRINTH_MONSTER_STYLES = Object.freeze({
    shadow_archer: "ranged",
    pyre_hunter: "ranged",
    frost_sniper: "ranged",
    siren: "magic_water",
    salamander: "magic_fire",
    dryad: "magic_nature",
    mimic: "stab",
    giant_mantis: "slash",
    cyclops: "smash",
    giant_scorpion: "smash"
  });
  var LABYRINTH_MONSTER_NAMES = Object.freeze({
    shadow_archer: "暗影弓手",
    pyre_hunter: "火焰猎手",
    frost_sniper: "霜冻狙击手",
    siren: "海妖",
    salamander: "火蜥蜴",
    dryad: "树精",
    giant_scorpion: "巨蝎",
    giant_mantis: "巨螳螂",
    cyclops: "独眼巨人",
    mimic: "宝箱怪"
  });
  function getLabyrinthMonsterName(monsterId, lang = getGameLang()) {
    if (lang === "zh" && LABYRINTH_MONSTER_NAMES[monsterId]) {
      return LABYRINTH_MONSTER_NAMES[monsterId];
    }
    return humanizeHridSegment(monsterId);
  }
  __name(getLabyrinthMonsterName, "getLabyrinthMonsterName");
  var LABYRINTH_SKILLING_ZONES = Object.freeze([
    "milking",
    "foraging",
    "woodcutting",
    "cheesesmithing",
    "crafting",
    "tailoring",
    "cooking",
    "brewing",
    "alchemy",
    "enhancing"
  ]);
  function classifyLabyrinthSkillZone(input) {
    if (!input) return null;
    const lower = input.toLowerCase().trim();
    const hridMatch = lower.match(/\/(?:skills|actions)\/([a-z_]+)/);
    if (hridMatch) {
      const slug = hridMatch[1];
      if (LABYRINTH_SKILLING_ZONES.includes(slug)) return slug;
    }
    const direct = lower;
    if (LABYRINTH_SKILLING_ZONES.includes(direct)) return direct;
    const classified = classifyActionCategory(input);
    return LABYRINTH_SKILLING_ZONES.includes(classified) ? classified : null;
  }
  __name(classifyLabyrinthSkillZone, "classifyLabyrinthSkillZone");
  function normalizeLabyrinthRoomType(raw) {
    const s = typeof raw === "string" ? raw.toLowerCase() : "";
    if (s.includes("combat") || s.includes("battle") || s.includes("fight") || s.includes("战斗")) {
      return "combat";
    }
    if (s.includes("skill") || s.includes("gather") || s.includes("craft") || s.includes("生活") || s.includes("技能")) {
      return "skilling";
    }
    if (s.includes("treasure") || s.includes("chest") || s.includes("loot") || s.includes("宝藏") || s.includes("宝箱")) {
      return "treasure";
    }
    if (s.includes("descend") || s.includes("stair") || s.includes("exit") || s.includes("传送") || s.includes("下层")) {
      return "descend";
    }
    return "portal";
  }
  __name(normalizeLabyrinthRoomType, "normalizeLabyrinthRoomType");
  function normalizeLabyrinthMonsterSlug(hridOrName) {
    if (!hridOrName) return null;
    const trimmed = hridOrName.trim();
    if (!trimmed) return null;
    const slug = trimmed.replace(/^\/monsters\//i, "").replace(/^.*\//, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (slug && slug in LABYRINTH_MONSTER_STYLES) return slug;
    for (const [k, cn] of Object.entries(LABYRINTH_MONSTER_NAMES)) {
      if (trimmed.includes(cn) || trimmed.toLowerCase().includes(k.replace(/_/g, " "))) {
        return k;
      }
    }
    return slug || null;
  }
  __name(normalizeLabyrinthMonsterSlug, "normalizeLabyrinthMonsterSlug");
  function getLabyrinthMonsterCombatStyle(monsterId) {
    if (monsterId && monsterId in LABYRINTH_MONSTER_STYLES) {
      return LABYRINTH_MONSTER_STYLES[monsterId];
    }
    return "smash";
  }
  __name(getLabyrinthMonsterCombatStyle, "getLabyrinthMonsterCombatStyle");
  function parseLabyrinthPathData(raw) {
    let parsed = raw;
    if (typeof parsed === "string") {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(parsed)) return [];
    const out = [];
    for (const pt of parsed) {
      if (Array.isArray(pt) && typeof pt[0] === "number" && typeof pt[1] === "number") {
        out.push({ x: pt[0], y: pt[1] });
      } else if (pt && typeof pt === "object") {
        const r = pt;
        if (typeof r.x === "number" && typeof r.y === "number") out.push({ x: r.x, y: r.y });
      }
    }
    return out;
  }
  __name(parseLabyrinthPathData, "parseLabyrinthPathData");
  function lookupLabyrinthCell(rd, x, y) {
    if (Array.isArray(rd)) {
      const row = rd[y];
      if (Array.isArray(row) && row[x] && typeof row[x] === "object") return row[x];
    } else if (rd && typeof rd === "object") {
      const cell = rd[`${x},${y}`];
      if (cell && typeof cell === "object") return cell;
    }
    return null;
  }
  __name(lookupLabyrinthCell, "lookupLabyrinthCell");
  function findActiveLabyrinthRoom(cl, preferNonPortal = false) {
    let rd = cl.roomData;
    if (typeof rd === "string") {
      try {
        rd = JSON.parse(rd);
      } catch {
        rd = null;
      }
    }
    const path = parseLabyrinthPathData(cl.pathData);
    if (path.length > 0) {
      const atPath = lookupLabyrinthCell(rd, path[0].x, path[0].y);
      if (atPath) return atPath;
    }
    for (const cand of [cl.currentRoom, cl.activeRoom, cl.room]) {
      if (cand && typeof cand === "object" && !Array.isArray(cand)) {
        const rec = cand;
        if (rec.roomType || rec.monsterHrid || rec.skillHrid) return rec;
      }
    }
    const pos = cl.currentPos ?? cl.currentPosition ?? cl.playerPos;
    if (pos && typeof pos.x === "number" && typeof pos.y === "number") {
      const atPos = lookupLabyrinthCell(rd, pos.x, pos.y);
      if (atPos) return atPos;
    }
    const isMarked = /* @__PURE__ */ __name((r) => Boolean(r.isCurrent || r.active || r.inProgress || r.isActive), "isMarked");
    const pickFromList = /* @__PURE__ */ __name((list) => {
      const marked = list.find(isMarked);
      if (marked) return marked;
      if (preferNonPortal) {
        const live = list.find((r) => {
          const rt = normalizeLabyrinthRoomType(r.roomType);
          return (rt === "skilling" || rt === "combat") && !r.cleared;
        });
        if (live) return live;
      }
      return list.find((r) => typeof r.roomType === "string" && !String(r.roomType).includes("empty") && !r.cleared) ?? list.find((r) => typeof r.roomType === "string") ?? list[0] ?? null;
    }, "pickFromList");
    if (rd && typeof rd === "object" && !Array.isArray(rd)) {
      const rec = rd;
      if (rec.roomType || rec.monsterHrid || rec.skillHrid) return rec;
      return pickFromList(Object.values(rec).filter((v) => Boolean(v && typeof v === "object")));
    }
    if (Array.isArray(rd)) {
      const flat = [];
      for (const item of rd) {
        if (Array.isArray(item)) {
          for (const sub of item) if (sub && typeof sub === "object") flat.push(sub);
        } else if (item && typeof item === "object") {
          flat.push(item);
        }
      }
      return pickFromList(flat);
    }
    return null;
  }
  __name(findActiveLabyrinthRoom, "findActiveLabyrinthRoom");
  function parseLabyrinthBattleMonsters(rawMonsters, fallbackMonsterId, fallbackLevel) {
    if (!Array.isArray(rawMonsters)) return [];
    const out = [];
    rawMonsters.forEach((raw, idx) => {
      if (!raw || typeof raw !== "object") return;
      const rec = raw;
      const hrid = typeof rec.hrid === "string" && rec.hrid || typeof rec.monsterHrid === "string" && rec.monsterHrid || null;
      const monsterId = normalizeLabyrinthMonsterSlug(hrid) ?? fallbackMonsterId;
      const rawName = typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : null;
      const displayName = rawName ?? (monsterId ? getLabyrinthMonsterName(monsterId) : `Labyrinth Foe ${idx + 1}`);
      const details = rec.combatDetails ?? {};
      const maxHp = numPos(
        details.maxHitpoints ?? rec.maxHitpoints ?? rec.maxHp,
        Math.max(1200, (fallbackLevel ?? 100) * 18)
      );
      const hp = numNonNeg(details.currentHitpoints ?? rec.currentHitpoints ?? rec.hp, maxHp);
      const maxMp = numPos(details.maxManapoints ?? rec.maxManapoints, 300);
      const mp = numNonNeg(details.currentManapoints ?? rec.currentManapoints, maxMp);
      const extras = readActorFiberExtras(rec);
      const castName = readActorCastName(rec, extras);
      const combatStyle = monsterId && monsterId in LABYRINTH_MONSTER_STYLES ? LABYRINTH_MONSTER_STYLES[monsterId] : classifyCombatStyleFromStats(details.combatStats ?? rec.combatStats) ?? classifyCombatStyle(castName ?? monsterId ?? "");
      out.push({
        id: `labyrinth_enemy_${idx}_${monsterId ?? "foe"}`,
        name: displayName,
        isAlly: false,
        monsterId,
        hp: Math.max(0, Math.round(hp)),
        maxHp: Math.max(1, Math.round(maxHp)),
        mp: Math.max(0, Math.round(mp)),
        maxMp: Math.max(1, Math.round(maxMp)),
        alive: hp > 0,
        combatStyle,
        weaponTier: "novice",
        castingAbilityName: castName,
        castProgress: typeof rec.castProgress === "number" ? clampProgress(rec.castProgress) : 0,
        castSeq: typeof rec.castSeq === "number" ? rec.castSeq : 0,
        ...extras
      });
    });
    return out;
  }
  __name(parseLabyrinthBattleMonsters, "parseLabyrinthBattleMonsters");
  function extractLabyrinthState(candidate) {
    if (!candidate || typeof candidate !== "object") return null;
    const root = candidate;
    const obj = root.state && typeof root.state === "object" ? root.state : root;
    const cl = obj.characterLabyrinth;
    const lrp = obj.labyrinthRoomProgress;
    const lbm = obj.labyrinthBattleMonsters;
    const hasCl = Boolean(cl && typeof cl === "object");
    const hasLbm = Array.isArray(lbm) && lbm.length > 0;
    const hasLrp = isFin(lrp) || Boolean(lrp && typeof lrp === "object");
    if (!hasCl && !hasLbm && !hasLrp) return null;
    const floorRaw = cl?.currentFloor ?? cl?.floor;
    const floor = isFin(floorRaw) && floorRaw >= 1 ? Math.round(floorRaw) : 1;
    const activeRoom = hasCl ? findActiveLabyrinthRoom(cl, hasLbm || hasLrp) : null;
    const rawRoomType = activeRoom?.roomType ?? cl?.roomType ?? (hasLbm ? "/labyrinth_room_types/combat" : void 0);
    let roomType = hasLbm ? "combat" : normalizeLabyrinthRoomType(rawRoomType);
    let skillZone = classifyLabyrinthSkillZone(nonEmptyStr(activeRoom?.skillHrid) || nonEmptyStr(cl?.skillHrid));
    const firstMonsterRec = hasLbm && lbm[0] && typeof lbm[0] === "object" ? lbm[0] : null;
    const monsterId = normalizeLabyrinthMonsterSlug(
      nonEmptyStr(activeRoom?.monsterHrid) || nonEmptyStr(firstMonsterRec?.hrid) || nonEmptyStr(firstMonsterRec?.monsterHrid)
    );
    const rawLevel = activeRoom?.recommendedLevel ?? activeRoom?.targetLevel ?? activeRoom?.monsterLevel ?? firstMonsterRec?.level ?? firstMonsterRec?.targetLevel;
    const monsterLevel = isFin(rawLevel) && rawLevel > 0 ? Math.round(rawLevel) : null;
    const battleMonsters = parseLabyrinthBattleMonsters(lbm, monsterId, monsterLevel);
    const battleAllies = extractBattleAllies(obj, true);
    const monsterName = battleMonsters[0]?.name ?? nonEmptyStr(firstMonsterRec?.name) ?? (monsterId ? getLabyrinthMonsterName(monsterId) : null);
    let roomProgress = 0;
    let remainingSec = null;
    let doubleProgressCount = null;
    let isDoubleProgress = false;
    if (isFin(lrp)) {
      roomProgress = clampProgress(lrp > 1 ? lrp / 100 : lrp);
    } else if (lrp && typeof lrp === "object") {
      const pr = lrp;
      if (isFin(pr.currentWorkValue) && isFin(pr.targetWorkValue) && pr.targetWorkValue > 0) {
        roomProgress = clampProgress(pr.currentWorkValue / pr.targetWorkValue);
      } else if (isFin(pr.targetLevel) && pr.targetLevel > 0) {
        roomProgress = clampProgress((isFin(pr.currentEnhLevel) ? pr.currentEnhLevel : 0) / pr.targetLevel);
        if (!hasLbm) {
          roomType = "skilling";
          if (!skillZone) skillZone = "enhancing";
        }
      } else if (isFin(pr.progress)) {
        roomProgress = clampProgress(pr.progress > 1 ? pr.progress / 100 : pr.progress);
      } else if (isFin(pr.currentProgress)) {
        roomProgress = isFin(pr.maxProgress) && pr.maxProgress > 0 ? clampProgress(pr.currentProgress / pr.maxProgress) : clampProgress(pr.currentProgress);
      } else if (isFin(pr.current) && isFin(pr.target) && pr.target > 0) {
        roomProgress = clampProgress(pr.current / pr.target);
      }
      const rem = pr.remainingSec ?? pr.remainingSeconds ?? pr.remainingTime ?? pr.timeRemaining;
      if (isFin(rem) && rem >= 0) {
        remainingSec = rem > 1e3 ? Math.round(rem / 1e3) : Math.round(rem);
      } else if (typeof pr.endTime === "string" || typeof pr.expiresAt === "string") {
        const endMs = Date.parse(String(pr.endTime ?? pr.expiresAt));
        if (Number.isFinite(endMs)) remainingSec = Math.max(0, Math.round((endMs - Date.now()) / 1e3));
      } else if (isFin(pr.actionCounter) && isFin(pr.actionTimeMs) && pr.actionTimeMs > 0) {
        remainingSec = Math.max(0, Math.round(120 - pr.actionCounter * pr.actionTimeMs / 1e3));
      }
      if (isFin(pr.doubleProgressCount)) doubleProgressCount = pr.doubleProgressCount;
      if (pr.isDoubleProgress === true || pr.doubleProgress === true) isDoubleProgress = true;
    }
    if (!hasLbm && (roomType === "portal" || roomType === "descend") && (hasLrp || roomType === "portal" && skillZone)) {
      roomType = "skilling";
    }
    const active = Boolean(
      hasLbm || hasLrp || hasCl && (cl.isActive === true || cl.inLabyrinth === true) || activeRoom && (activeRoom.inProgress === true || activeRoom.isActive === true)
    );
    return {
      telemetry: Object.freeze({
        active,
        floor,
        roomType,
        skillZone,
        monsterId,
        monsterName,
        monsterLevel,
        roomProgress,
        remainingSec,
        doubleProgressSeq: 0
      }),
      battleAllies,
      battleMonsters,
      doubleProgressCount,
      isDoubleProgress,
      hasLiveBattleMonsters: hasLbm,
      hasLiveRoomProgress: hasLrp
    };
  }
  __name(extractLabyrinthState, "extractLabyrinthState");
  function scoreLabyrinthCandidate(obj) {
    if (!obj || typeof obj !== "object") return -1;
    const r = obj;
    let score = -1;
    if (r.characterLabyrinth && typeof r.characterLabyrinth === "object") {
      score = Math.max(score, 20);
      const cl = r.characterLabyrinth;
      if (typeof cl.currentFloor === "number") score += 20;
      if (cl.roomData || cl.currentRoom) score += 30;
    }
    if (r.labyrinthRoomProgress !== void 0 && r.labyrinthRoomProgress !== null) {
      score = Math.max(score, 10) + 25;
    }
    if (Array.isArray(r.labyrinthBattleMonsters) && r.labyrinthBattleMonsters.length > 0) {
      score = Math.max(score, 10) + 40;
    }
    return score;
  }
  __name(scoreLabyrinthCandidate, "scoreLabyrinthCandidate");
  function findLiveLabyrinthFiberState(rootEl, cachedFiber, maxNodes = 6e3) {
    const hit = bfsReactRootFiber(
      rootEl,
      cachedFiber,
      maxNodes,
      (f) => pickFreshestFiber(f, scoreLabyrinthCandidate, extractLabyrinthState, true)
    );
    return hit ? { data: hit.val, fiber: hit.fiber } : null;
  }
  __name(findLiveLabyrinthFiberState, "findLiveLabyrinthFiberState");
  function readDomLabyrinthFallback(root) {
    const panel = queryFirst(MWI_SELECTORS.labyrinthPanel, root);
    if (!panel) return null;
    if (typeof panel.offsetParent !== "undefined" && panel.offsetParent === null) return null;
    const text = (panel.textContent ?? "").trim();
    const floorMatch = text.match(/(?:Floor|F|第)\s*(\d+)/i);
    const floor = floorMatch ? Math.max(1, Number.parseInt(floorMatch[1], 10)) : 1;
    const remMatch = text.match(/(\d+)\s*s\b/i);
    const remainingSec = remMatch ? Number.parseInt(remMatch[1], 10) : null;
    const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
    const roomProgress = pctMatch ? clampProgress(Number.parseFloat(pctMatch[1]) / 100) : 0;
    const skillZone = classifyLabyrinthSkillZone(text);
    const monsterId = normalizeLabyrinthMonsterSlug(text);
    const roomType = monsterId ? "combat" : skillZone ? "skilling" : normalizeLabyrinthRoomType(text);
    return Object.freeze({
      active: true,
      floor,
      roomType,
      skillZone,
      monsterId,
      monsterName: monsterId ? getLabyrinthMonsterName(monsterId) : null,
      monsterLevel: null,
      roomProgress,
      remainingSec,
      doubleProgressSeq: 0
    });
  }
  __name(readDomLabyrinthFallback, "readDomLabyrinthFallback");
  function readFiberSnapshot(el, maxSteps = 45) {
    if (!el) return null;
    try {
      const record = el;
      const fiberKey = Object.keys(record).find((k) => /^__react(?:Fiber|Container|Props)\$/.test(k));
      const startNode = fiberKey ? record[fiberKey] : void 0;
      if (!startNode || typeof startNode !== "object") return null;
      const dp = startNode.memoizedProps ?? startNode;
      const merged = {};
      for (const k of ["actionHrid", "actionName", "primaryItemHash", "monsterName"]) {
        if (typeof dp[k] === "string") merged[k] = dp[k];
      }
      if (typeof dp.progress === "number") merged.progress = clampProgress(dp.progress);
      if (typeof dp.currentCount === "number") merged.currentCount = dp.currentCount;
      if (typeof dp.maxCount === "number") merged.maxCount = dp.maxCount;
      const inspectNode = /* @__PURE__ */ __name((node) => {
        const sn = node.stateNode;
        const mp = node.memoizedProps;
        return (sn && typeof sn === "object" ? extractGameCoreState(sn.gameCore) ?? extractGameCoreState(sn.state) : null) ?? (mp && typeof mp === "object" ? extractGameCoreState(mp.gameCore) ?? extractGameCoreState(mp) : null);
      }, "inspectNode");
      for (const [dir, limit] of [["return", maxSteps], ["child", Math.min(20, maxSteps)]]) {
        let cur = startNode;
        for (let i = 0; i < limit && cur; i++) {
          const found = inspectNode(cur);
          if (found) return { ...merged, ...found };
          cur = cur[dir];
        }
      }
      return Object.keys(merged).length > 0 ? merged : null;
    } catch {
      return null;
    }
  }
  __name(readFiberSnapshot, "readFiberSnapshot");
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
  __name(detectActionCompletion, "detectActionCompletion");
  function readSvgAvatarHrids(scope) {
    let avatarHrid = null;
    let avatarOutfitHrid = null;
    if (typeof scope.querySelectorAll !== "function") return { avatarHrid, avatarOutfitHrid };
    for (const el of scope.querySelectorAll("svg use")) {
      const href = getSvgUseHref(el);
      const hashIdx = href.indexOf("#");
      if (hashIdx < 0) continue;
      const slug = href.slice(hashIdx + 1).trim();
      if (!slug) continue;
      if (!avatarOutfitHrid && href.includes("avatar_outfits_sprite")) avatarOutfitHrid = `/avatar_outfits/${slug}`;
      else if (!avatarHrid && href.includes("avatars_sprite")) avatarHrid = `/avatars/${slug}`;
      if (avatarHrid && avatarOutfitHrid) break;
    }
    return { avatarHrid, avatarOutfitHrid };
  }
  __name(readSvgAvatarHrids, "readSvgAvatarHrids");
  function readDomHeaderAvatar(root = typeof document !== "undefined" ? document : null) {
    if (!root || typeof root.querySelectorAll !== "function") return { avatarHrid: null, avatarOutfitHrid: null };
    return readSvgAvatarHrids(queryFirst(MWI_SELECTORS.header, root) ?? root);
  }
  __name(readDomHeaderAvatar, "readDomHeaderAvatar");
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
  __name(readLootDeltas, "readLootDeltas");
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
  __name(readXpDeltas, "readXpDeltas");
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
  __name(parseHpPair, "parseHpPair");
  function readUnitDomSplats(unitEl) {
    const container = queryFirst(MWI_SELECTORS.combatUnitSplatsContainer, unitEl) ?? unitEl;
    const results = [];
    for (const sel of MWI_SELECTORS.combatUnitSplat) {
      try {
        for (const node of container.querySelectorAll(sel)) {
          const cls = typeof node.className === "string" ? node.className : node.getAttribute("class") ?? "";
          const kind = cls.includes("CombatUnit_damage") ? "damage" : cls.includes("CombatUnit_heal") ? "heal" : cls.includes("CombatUnit_miss") ? "miss" : null;
          if (!kind) continue;
          const digits = (node.textContent ?? "").replace(/[^0-9]/g, "");
          const amount = digits ? Number.parseInt(digits, 10) : 0;
          if (Number.isFinite(amount)) results.push({ kind, amount });
        }
        if (results.length > 0) break;
      } catch {
      }
    }
    return results;
  }
  __name(readUnitDomSplats, "readUnitDomSplats");
  function readDomCombatActors(areaSelectors, isAlly, combatZoneId, defaultWeaponTier, root, stickyStyles, splatsOut, vitalsParsedOut) {
    const area = queryFirst(areaSelectors, root);
    if (!area) return [];
    const units = [];
    for (const sel of MWI_SELECTORS.combatUnit) {
      try {
        const found = area.querySelectorAll(sel);
        if (found.length > 0) {
          for (let i = 0; i < Math.min(5, found.length); i++) {
            units.push(found[i]);
          }
          break;
        }
      } catch {
      }
    }
    const actors = [];
    for (let i = 0; i < units.length; i++) {
      const el = units[i];
      const nameEl = queryFirst(MWI_SELECTORS.combatUnitName, el);
      const name = el.getAttribute("data-mwi-unit-name") ?? (nameEl?.textContent ?? "").trim() ?? (isAlly ? `Hero ${i + 1}` : `Monster ${i + 1}`);
      const hpEl = queryFirst(MWI_SELECTORS.combatUnitHp, el);
      const mpEl = queryFirst(MWI_SELECTORS.combatUnitMp, el);
      const castEl = queryFirst(MWI_SELECTORS.combatUnitCastName, el);
      const progEl = queryFirst(MWI_SELECTORS.progressBar, el);
      const hpPair = parseHpPair(hpEl);
      const mpPair = parseHpPair(mpEl);
      const maxHp = hpPair.max ?? 1e3;
      const hp = hpPair.current ?? maxHp;
      const maxMp = mpPair.max ?? 300;
      const mp = mpPair.current ?? maxMp;
      const castName = el.getAttribute("data-mwi-unit-cast") ?? ((castEl?.textContent ?? "").trim() || null);
      const monsterId = isAlly ? null : normalizeMonsterId(el.getAttribute("data-mwi-monster-id") ?? name, combatZoneId);
      const actorId = `${isAlly ? "ally" : "enemy"}_${i}_${monsterId ?? name}`;
      const explicitStyle = el.getAttribute("data-mwi-style");
      let combatStyle;
      if (explicitStyle) {
        combatStyle = classifyCombatStyle(explicitStyle);
        stickyStyles?.set(actorId, combatStyle);
      } else if (castName && !isAutoAttackLabel(castName)) {
        const inferred = classifyCombatStyle(castName);
        if (inferred !== "slash") {
          stickyStyles?.set(actorId, inferred);
        }
        combatStyle = inferred !== "slash" ? inferred : stickyStyles?.get(actorId) ?? "slash";
      } else {
        combatStyle = stickyStyles?.get(actorId) ?? classifyCombatStyle(name);
      }
      const splats = readUnitDomSplats(el);
      if (splatsOut && splats.length > 0) {
        splatsOut.set(actorId, splats);
      }
      if (vitalsParsedOut) {
        vitalsParsedOut.set(actorId, {
          hasHp: hpPair.current !== null && hpPair.max !== null && hpPair.max > 0,
          hasMp: mpPair.current !== null && mpPair.max !== null && mpPair.max > 0
        });
      }
      const domAv = isAlly ? readSvgAvatarHrids(el) : null;
      actors.push({
        id: actorId,
        name: name || (isAlly ? `Hero ${i + 1}` : `Monster ${i + 1}`),
        isAlly,
        monsterId,
        hp,
        maxHp,
        mp,
        maxMp,
        alive: hp > 0,
        combatStyle,
        weaponTier: isAlly ? defaultWeaponTier : "novice",
        castingAbilityName: castName,
        castProgress: parseProgressFromElement(progEl),
        castSeq: Number.parseInt(el.getAttribute("data-mwi-cast-seq") ?? "0", 10) || 0,
        ...domAv?.avatarHrid ? { avatarHrid: domAv.avatarHrid } : {},
        ...domAv?.avatarOutfitHrid ? { avatarOutfitHrid: domAv.avatarOutfitHrid } : {}
      });
    }
    return actors;
  }
  __name(readDomCombatActors, "readDomCombatActors");
  function buildFallbackActors(combatZoneId, characterName, monsterName, playerHp, playerMaxHp, bossHp, bossMaxHp, equipment) {
    const biome = getCombatBiome(combatZoneId);
    const pMax = playerMaxHp && playerMaxHp > 0 ? playerMaxHp : 1200;
    const pCur = playerHp !== null ? Math.max(0, playerHp) : pMax;
    const bMax = bossMaxHp && bossMaxHp > 0 ? bossMaxHp : 5e3;
    const bCur = bossHp !== null ? Math.max(0, bossHp) : bMax;
    const mSlug = monsterName ? normalizeMonsterId(monsterName, combatZoneId) : biome.defaultMonsters[0] ?? "ancient_dragon";
    const mLabel = monsterName || humanizeHridSegment(mSlug);
    return {
      allies: [
        {
          id: `ally_0_${characterName}`,
          name: characterName || "Adventurer",
          isAlly: true,
          monsterId: null,
          hp: pCur,
          maxHp: pMax,
          mp: 360,
          maxMp: 400,
          alive: pCur > 0,
          combatStyle: classifyCombatStyle(equipment.weaponHrid),
          weaponTier: equipment.weaponTier,
          castingAbilityName: "Auto Attack",
          castProgress: 0,
          castSeq: 0
        }
      ],
      enemies: [
        {
          id: `enemy_0_${mSlug}`,
          name: mLabel,
          isAlly: false,
          monsterId: mSlug,
          hp: bCur,
          maxHp: bMax,
          mp: 200,
          maxMp: 200,
          alive: bCur > 0,
          combatStyle: "slash",
          weaponTier: "novice",
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0
        }
      ]
    };
  }
  __name(buildFallbackActors, "buildFallbackActors");
  var MwiStateMirror = class {
    static {
      __name(this, "MwiStateMirror");
    }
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
    cachedBattleFiber = null;
    cachedSkillingFiber = null;
    cachedLabyrinthFiber = null;
    prevLabyrinthRoomKey = null;
    prevLabyrinthProgress = 0;
    prevLabyrinthStepDelta = 0;
    prevDoubleProgressCount = null;
    labyrinthDoubleProgressSeq = 0;
    lastLabyrinthDoubleCount = null;
    lastLabyrinthIsDouble = false;
    prevRecentLootCounter = null;
    lastRecentLootCounter = null;
    prevEnhancingLevel = null;
    prevEnhancingItemBase = null;
    localCycleActionKey = null;
    localCycleStartMs = 0;
    localCycleLastCount = null;
    stickyActorStyles = /* @__PURE__ */ new Map();
    stickyActorAvatars = /* @__PURE__ */ new Map();
    prevDomSplatSigs = /* @__PURE__ */ new Map();
    pendingDomSplats = /* @__PURE__ */ new Map();
    handleVisibilityChange = /* @__PURE__ */ __name(() => {
      if (!this.running) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.clearTimer();
      } else {
        this.pollOnce();
        this.scheduleTimer();
      }
    }, "handleVisibilityChange");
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
      installPassiveProfileWsObserver();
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
    setMockLabyrinthState(override) {
      if (!override) {
        this.setOverrideState(null);
        return;
      }
      const mergedLab = {
        ...INITIAL_LABYRINTH_TELEMETRY,
        active: true,
        ...override
      };
      const isCombat = mergedLab.active && mergedLab.roomType === "combat";
      const monsterId = mergedLab.monsterId ?? (isCombat ? "shadow_archer" : null);
      const monsterName = mergedLab.monsterName ?? (monsterId ? LABYRINTH_MONSTER_NAMES[monsterId] ?? humanizeHridSegment(monsterId) : null);
      this.setOverrideState({
        zone: "labyrinth",
        actionName: isCombat ? `Labyrinth F${mergedLab.floor} · ${monsterName ?? "Combat"}` : mergedLab.roomType === "skilling" ? `Labyrinth F${mergedLab.floor} · ${mergedLab.skillZone ?? "Skilling"}` : `Labyrinth F${mergedLab.floor} · ${mergedLab.roomType}`,
        actionHrid: mergedLab.roomType === "skilling" && mergedLab.skillZone ? `/actions/${mergedLab.skillZone}/labyrinth_challenge` : "/actions/labyrinth/explore",
        progress: mergedLab.roomProgress,
        monsterName,
        labyrinth: {
          ...mergedLab,
          monsterId,
          monsterName
        }
      });
    }
    pollOnce() {
      const rawNext = this.readSnapshot();
      const sameNonIdleAction = rawNext.zone !== "idle" && rawNext.zone === this.state.zone && (this.state.actionHrid && rawNext.actionHrid ? this.state.actionHrid === rawNext.actionHrid : this.state.actionName === rawNext.actionName);
      const lootCounterTicked = sameNonIdleAction && this.lastRecentLootCounter !== null && this.prevRecentLootCounter !== null && this.lastRecentLootCounter > this.prevRecentLootCounter;
      this.prevRecentLootCounter = this.lastRecentLootCounter;
      const completed = detectActionCompletion(this.state, rawNext) || lootCounterTicked;
      const completionCount = completed ? this.state.completionCount + 1 : rawNext.zone !== this.state.zone ? 0 : this.state.completionCount;
      let enhancingOutcome = rawNext.skilling.enhancingOutcome;
      const enhLevel = rawNext.skilling.enhancingLevel;
      if (rawNext.zone === "enhancing") {
        const itemBase = rawNext.primaryItemHash ? rawNext.primaryItemHash.split("::")[0] : rawNext.actionHrid;
        if (enhancingOutcome === "none" && enhLevel !== null && this.prevEnhancingLevel !== null && itemBase === this.prevEnhancingItemBase) {
          if (enhLevel > this.prevEnhancingLevel) enhancingOutcome = "success";
          else if (enhLevel < this.prevEnhancingLevel) enhancingOutcome = "fail";
        }
        this.prevEnhancingLevel = enhLevel;
        this.prevEnhancingItemBase = itemBase ?? null;
      } else {
        this.prevEnhancingLevel = null;
        this.prevEnhancingItemBase = null;
      }
      let recentYieldLabel = rawNext.skilling.recentYieldLabel;
      if (!recentYieldLabel && completed) {
        if (rawNext.skilling.maxCount > 0 && rawNext.skilling.currentCount > 0) {
          recentYieldLabel = `${rawNext.skilling.currentCount}/${rawNext.skilling.maxCount}`;
        } else {
          recentYieldLabel = "+1";
        }
      }
      const skilling = Object.freeze({
        ...rawNext.skilling,
        enhancingOutcome,
        recentYieldLabel
      });
      const rawLab = rawNext.labyrinth;
      let doubleProgressSeq = rawLab.doubleProgressSeq;
      if (rawLab.active) {
        const roomKey = `${rawLab.floor}:${rawLab.roomType}:${rawLab.skillZone ?? ""}:${rawLab.monsterId ?? ""}`;
        if (this.prevLabyrinthRoomKey !== roomKey) {
          this.prevLabyrinthRoomKey = roomKey;
          this.prevLabyrinthProgress = rawLab.roomProgress;
          this.prevLabyrinthStepDelta = 0;
          this.prevDoubleProgressCount = this.lastLabyrinthDoubleCount;
          if (doubleProgressSeq > this.labyrinthDoubleProgressSeq) {
            this.labyrinthDoubleProgressSeq = doubleProgressSeq;
          }
        } else {
          const delta = rawLab.roomProgress - this.prevLabyrinthProgress;
          const explicitCountUp = this.lastLabyrinthDoubleCount !== null && this.prevDoubleProgressCount !== null && this.lastLabyrinthDoubleCount > this.prevDoubleProgressCount;
          const heuristicDoubleJump = delta >= 0.15 || this.prevLabyrinthStepDelta > 5e-3 && delta >= this.prevLabyrinthStepDelta * 1.75 && delta >= 0.04;
          if (explicitCountUp || this.lastLabyrinthIsDouble || heuristicDoubleJump) {
            this.labyrinthDoubleProgressSeq += 1;
          }
          if (delta > 5e-3 && !heuristicDoubleJump) {
            this.prevLabyrinthStepDelta = delta;
          }
          this.prevLabyrinthProgress = rawLab.roomProgress;
          this.prevDoubleProgressCount = this.lastLabyrinthDoubleCount;
        }
        doubleProgressSeq = Math.max(doubleProgressSeq, this.labyrinthDoubleProgressSeq);
      } else {
        this.prevLabyrinthRoomKey = null;
        this.prevLabyrinthProgress = 0;
        this.prevLabyrinthStepDelta = 0;
        this.prevDoubleProgressCount = null;
      }
      const labyrinth = Object.freeze({
        ...rawLab,
        doubleProgressSeq
      });
      const prevCombat = this.state.combat;
      const rawCombat = rawNext.combat;
      const derivedActionEvents = [];
      let coveredPrimaryEnemyHit = false;
      let coveredPrimaryAllyHit = false;
      const pushActEv = /* @__PURE__ */ __name((ev) => {
        derivedActionEvents.push(
          Object.freeze({ id: this.nextCombatEventId++, ...ev, timestamp: rawNext.updatedAt })
        );
      }, "pushActEv");
      const isCombatActive = rawNext.zone === "combat" || labyrinth.active && labyrinth.roomType === "combat";
      if (isCombatActive) {
        const prevById = new Map(
          [...prevCombat.allies, ...prevCombat.enemies].map((a) => [a.id, a])
        );
        const firstAliveEnemy = rawCombat.enemies.find((e) => e.alive) ?? rawCombat.enemies[0] ?? null;
        const firstAliveAlly = rawCombat.allies.find((a) => a.alive) ?? rawCombat.allies[0] ?? null;
        for (const actor of [...rawCombat.allies, ...rawCombat.enemies]) {
          const prev = prevById.get(actor.id);
          const target = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
          const atkDelta = typeof actor.attackAttemptCounter === "number" && typeof prev?.attackAttemptCounter === "number" ? actor.attackAttemptCounter - prev.attackAttemptCounter : 0;
          const castWrapped = prev !== void 0 && (actor.castSeq > prev.castSeq || prev.castProgress > 0.72 && actor.castProgress < 0.25);
          if (actor.alive && (atkDelta > 0 || castWrapped)) {
            const abilityName = extractAbilitySlug(actor.preparingAbilityHrid) ?? extractAbilitySlug(prev?.preparingAbilityHrid) ?? (!isAutoAttackLabel(actor.castingAbilityName) ? actor.castingAbilityName : null) ?? (!isAutoAttackLabel(prev?.castingAbilityName) ? prev?.castingAbilityName : null) ?? "Auto Attack";
            if (actor.isAlly) this.swingSeq += 1;
            else this.bossSwingSeq += 1;
            pushActEv({
              actorId: actor.id,
              targetId: target?.id ?? null,
              isAlly: actor.isAlly,
              abilityName,
              combatStyle: actor.combatStyle,
              amount: 0,
              isCrit: false,
              kind: isAutoAttackLabel(abilityName) ? "auto_attack" : "ability_cast"
            });
          }
          const critDelta = typeof actor.criticalDamageSplatCounter === "number" && typeof prev?.criticalDamageSplatCounter === "number" ? Math.max(0, actor.criticalDamageSplatCounter - prev.criticalDamageSplatCounter) : 0;
          const dmgDelta = typeof actor.damageSplatCounter === "number" && typeof prev?.damageSplatCounter === "number" ? Math.max(0, actor.damageSplatCounter - prev.damageSplatCounter) : 0;
          const hpDrop = prev ? Math.max(0, Math.round(prev.hp - actor.hp)) : 0;
          const unitSplats = this.pendingDomSplats.get(actor.id) ?? [];
          const domDmgAmt = unitSplats.find((s) => s.kind === "damage" && s.amount > 0)?.amount ?? 0;
          if (critDelta > 0 || dmgDelta > 0) {
            const isCrit = critDelta > 0;
            const attacker = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
            pushActEv({
              actorId: attacker?.id ?? actor.id,
              targetId: actor.id,
              isAlly: !actor.isAlly,
              abilityName: attacker?.castingAbilityName ?? "Auto Attack",
              combatStyle: attacker?.combatStyle ?? "slash",
              amount: hpDrop > 0 ? hpDrop : domDmgAmt,
              isCrit,
              kind: isCrit ? "crit" : "damage"
            });
            if (!actor.isAlly && actor.id === rawCombat.enemies[0]?.id) coveredPrimaryEnemyHit = true;
            if (actor.isAlly && actor.id === rawCombat.allies[0]?.id) coveredPrimaryAllyHit = true;
          }
          if (unitSplats.length > 0) {
            const sig = unitSplats.map((s) => `${s.kind}:${s.amount}`).join("|");
            if (this.prevDomSplatSigs.get(actor.id) !== sig) {
              this.prevDomSplatSigs.set(actor.id, sig);
              for (const s of unitSplats) {
                if (s.kind === "heal" && s.amount > 0) {
                  pushActEv({
                    actorId: actor.id,
                    targetId: actor.id,
                    isAlly: actor.isAlly,
                    abilityName: actor.castingAbilityName ?? "Heal",
                    combatStyle: actor.combatStyle,
                    amount: s.amount,
                    isCrit: false,
                    kind: "heal"
                  });
                } else if (s.kind === "damage" && s.amount > 0 && dmgDelta === 0 && critDelta === 0) {
                  const attacker = actor.isAlly ? firstAliveEnemy : firstAliveAlly;
                  pushActEv({
                    actorId: attacker?.id ?? actor.id,
                    targetId: actor.id,
                    isAlly: !actor.isAlly,
                    abilityName: attacker?.castingAbilityName ?? "Auto Attack",
                    combatStyle: attacker?.combatStyle ?? "slash",
                    amount: s.amount,
                    isCrit: false,
                    kind: "damage"
                  });
                }
              }
            }
          } else {
            this.prevDomSplatSigs.delete(actor.id);
          }
        }
      }
      const derivedEvents = [];
      if (isCombatActive && !coveredPrimaryEnemyHit && prevCombat.bossHp !== null && rawCombat.bossHp !== null && rawCombat.bossHp < prevCombat.bossHp) {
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
      if (isCombatActive && !coveredPrimaryAllyHit && prevCombat.playerHp !== null && rawCombat.playerHp !== null && rawCombat.playerHp < prevCombat.playerHp) {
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
      const mergedActionEvents = Object.freeze(
        [...rawCombat.actionEvents, ...derivedActionEvents].slice(-16)
      );
      const combat = Object.freeze({
        mode: rawCombat.mode,
        combatZoneId: rawCombat.combatZoneId,
        allies: Object.freeze(rawCombat.allies.map((a) => Object.freeze({ ...a }))),
        enemies: Object.freeze(rawCombat.enemies.map((e) => Object.freeze({ ...e }))),
        actionEvents: mergedActionEvents,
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
        combat,
        skilling,
        labyrinth
      });
      const eqDiff = /* @__PURE__ */ __name((a, p) => {
        if (Boolean(a) !== Boolean(p)) return true;
        if (!a || !p) return false;
        return a.maxEnhancement !== p.maxEnhancement || a.weaponEnhancement !== p.weaponEnhancement || Object.keys(a.slots).length !== Object.keys(p.slots).length || a.slots.main_hand?.itemHrid !== p.slots.main_hand?.itemHrid || a.slots.body?.itemHrid !== p.slots.body?.itemHrid;
      }, "eqDiff");
      const actorDiff = /* @__PURE__ */ __name((a, p) => !p || a.id !== p.id || a.hp !== p.hp || a.combatStyle !== p.combatStyle || a.castingAbilityName !== p.castingAbilityName || a.attackAttemptCounter !== p.attackAttemptCounter || a.damageSplatCounter !== p.damageSplatCounter || a.criticalDamageSplatCounter !== p.criticalDamageSplatCounter || a.avatarHrid !== p.avatarHrid || a.avatarOutfitHrid !== p.avatarOutfitHrid || eqDiff(a.equipment, p.equipment), "actorDiff");
      const actorsChanged = next.combat.allies.some((a, i) => actorDiff(a, this.state.combat.allies[i])) || next.combat.enemies.some((e, i) => actorDiff(e, this.state.combat.enemies[i]));
      const changed = completed || actorsChanged || next.zone !== this.state.zone || next.actionName !== this.state.actionName || next.actionHrid !== this.state.actionHrid || Math.abs(next.progress - this.state.progress) > 5e-3 || next.currentCount !== this.state.currentCount || next.maxCount !== this.state.maxCount || next.primaryItemHash !== this.state.primaryItemHash || next.monsterName !== this.state.monsterName || next.characterName !== this.state.characterName || next.avatarHrid !== this.state.avatarHrid || next.avatarOutfitHrid !== this.state.avatarOutfitHrid || next.recentLoot.length !== this.state.recentLoot.length || next.recentXp.length !== this.state.recentXp.length || next.combat.mode !== this.state.combat.mode || next.combat.combatZoneId !== this.state.combat.combatZoneId || next.combat.allies.length !== this.state.combat.allies.length || next.combat.enemies.length !== this.state.combat.enemies.length || next.combat.actionEvents.length > 0 || next.combat.swingSeq !== this.state.combat.swingSeq || next.combat.bossSwingSeq !== this.state.combat.bossSwingSeq || next.combat.bossHp !== this.state.combat.bossHp || next.combat.playerHp !== this.state.combat.playerHp || next.combat.equipment.weaponTier !== this.state.combat.equipment.weaponTier || next.combat.equipment.armorTier !== this.state.combat.equipment.armorTier || next.combat.aoeTelegraph?.active !== this.state.combat.aoeTelegraph?.active || (next.combat.aoeTelegraph?.progress ?? -1) !== (this.state.combat.aoeTelegraph?.progress ?? -1) || next.combat.events.length > 0 || next.skilling.tierPalette !== this.state.skilling.tierPalette || next.skilling.targetItemHrid !== this.state.skilling.targetItemHrid || next.skilling.activeToolHrid !== this.state.skilling.activeToolHrid || next.skilling.enhancingOutcome !== this.state.skilling.enhancingOutcome || next.skilling.enhancingLevel !== this.state.skilling.enhancingLevel || next.skilling.queueLength !== this.state.skilling.queueLength || next.skilling.alchemyMode !== this.state.skilling.alchemyMode || next.equipment.maxEnhancement !== this.state.equipment.maxEnhancement || next.equipment.weaponEnhancement !== this.state.equipment.weaponEnhancement || Object.keys(next.equipment.slots).length !== Object.keys(this.state.equipment.slots).length || next.labyrinth.active !== this.state.labyrinth.active || next.labyrinth.floor !== this.state.labyrinth.floor || next.labyrinth.roomType !== this.state.labyrinth.roomType || next.labyrinth.skillZone !== this.state.labyrinth.skillZone || next.labyrinth.monsterId !== this.state.labyrinth.monsterId || Math.abs(next.labyrinth.roomProgress - this.state.labyrinth.roomProgress) > 5e-3 || next.labyrinth.remainingSec !== this.state.labyrinth.remainingSec || next.labyrinth.doubleProgressSeq !== this.state.labyrinth.doubleProgressSeq;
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
        this.lastLabyrinthDoubleCount = null;
        this.lastLabyrinthIsDouble = false;
        const actionName2 = this.overrideState.actionName ?? this.state.actionName ?? "Idle";
        const actionHrid2 = this.overrideState.actionHrid !== void 0 ? this.overrideState.actionHrid : null;
        const ovLab = this.overrideState.labyrinth;
        const zone2 = this.overrideState.zone ?? (ovLab?.active ? "labyrinth" : classifyActionCategory(actionHrid2 ?? actionName2));
        const labyrinth2 = ovLab ? {
          ...INITIAL_LABYRINTH_TELEMETRY,
          ...ovLab,
          active: ovLab.active ?? true,
          roomProgress: clampProgress(ovLab.roomProgress ?? this.overrideState.progress ?? 0)
        } : zone2 === "labyrinth" ? { ...INITIAL_LABYRINTH_TELEMETRY, active: true, roomType: "portal" } : INITIAL_LABYRINTH_TELEMETRY;
        const isLabCombat2 = labyrinth2.active && labyrinth2.roomType === "combat";
        const ovCombat = this.overrideState.combat;
        const weaponHrid2 = ovCombat?.equipment?.weaponHrid ?? this.state.combat.equipment.weaponHrid;
        const armorHrid2 = ovCombat?.equipment?.armorHrid ?? this.state.combat.equipment.armorHrid;
        const equipment2 = {
          weaponTier: ovCombat?.equipment?.weaponTier ?? classifyWeaponTier(weaponHrid2),
          armorTier: ovCombat?.equipment?.armorTier ?? classifyArmorTier(armorHrid2),
          weaponHrid: weaponHrid2,
          armorHrid: armorHrid2
        };
        const combatZoneId2 = ovCombat?.combatZoneId ?? (isLabCombat2 ? "labyrinth_chamber" : classifyCombatZone(actionHrid2) ?? classifyCombatZone(actionName2) ?? "dragon_planet");
        const labMonsterId = labyrinth2.monsterId ?? "shadow_archer";
        const labMonsterName = labyrinth2.monsterName ?? getLabyrinthMonsterName(labMonsterId);
        const fallbackActors = (zone2 === "combat" || isLabCombat2) && (!ovCombat?.allies?.length || !ovCombat?.enemies?.length) ? buildFallbackActors(
          combatZoneId2,
          this.overrideState.characterName ?? this.state.characterName,
          isLabCombat2 ? labMonsterName : this.overrideState.monsterName ?? null,
          ovCombat?.playerHp ?? null,
          ovCombat?.playerMaxHp ?? null,
          ovCombat?.bossHp ?? null,
          ovCombat?.bossMaxHp ?? null,
          equipment2
        ) : null;
        const resolvedLabEnemies = ovCombat?.enemies?.length ? ovCombat.enemies : isLabCombat2 ? [
          {
            id: `labyrinth_enemy_0_${labMonsterId}`,
            name: labMonsterName,
            isAlly: false,
            monsterId: labMonsterId,
            hp: ovCombat?.bossHp ?? Math.max(1800, (labyrinth2.monsterLevel ?? 200) * 16),
            maxHp: ovCombat?.bossMaxHp ?? Math.max(1800, (labyrinth2.monsterLevel ?? 200) * 16),
            mp: 300,
            maxMp: 300,
            alive: true,
            combatStyle: getLabyrinthMonsterCombatStyle(labMonsterId),
            weaponTier: "novice",
            castingAbilityName: null,
            castProgress: 0,
            castSeq: 0
          }
        ] : fallbackActors?.enemies ?? [];
        const ovSk = this.overrideState.skilling;
        const ovSlug = ovSk?.targetSlug ?? extractTargetSlug(actionHrid2);
        const ovEq = this.overrideState.equipment ?? this.state.equipment;
        const ovTargetItemHrid = ovSk?.targetItemHrid !== void 0 ? ovSk.targetItemHrid : resolveTargetItemHrid({
          primaryItemHash: this.overrideState.primaryItemHash ?? null,
          actionHrid: actionHrid2
        });
        const ovActiveToolHrid = ovSk?.activeToolHrid !== void 0 ? ovSk.activeToolHrid : selectActiveSkillingTool(zone2, ovEq, labyrinth2);
        const ovCur = ovSk?.currentCount ?? this.overrideState.currentCount ?? 0;
        const ovMax = ovSk?.maxCount ?? this.overrideState.maxCount ?? 0;
        return {
          zone: zone2,
          actionName: actionName2,
          actionHrid: actionHrid2,
          progress: clampProgress(this.overrideState.progress ?? (labyrinth2.active ? labyrinth2.roomProgress : 0)),
          currentCount: this.overrideState.currentCount ?? null,
          maxCount: this.overrideState.maxCount ?? null,
          primaryItemHash: this.overrideState.primaryItemHash ?? null,
          monsterName: this.overrideState.monsterName ?? (isLabCombat2 ? labMonsterName : null),
          characterName: this.overrideState.characterName ?? this.state.characterName,
          avatarHrid: this.overrideState.avatarHrid !== void 0 ? this.overrideState.avatarHrid : this.state.avatarHrid ?? null,
          avatarOutfitHrid: this.overrideState.avatarOutfitHrid !== void 0 ? this.overrideState.avatarOutfitHrid : this.state.avatarOutfitHrid ?? null,
          recentLoot: this.overrideState.recentLoot ?? this.state.recentLoot,
          recentXp: this.overrideState.recentXp ?? this.state.recentXp,
          completionCount: this.state.completionCount,
          equipment: ovEq,
          combat: {
            mode: ovCombat?.mode ?? this.combatMode,
            combatZoneId: combatZoneId2,
            allies: ovCombat?.allies?.length ? ovCombat.allies : fallbackActors?.allies ?? [],
            enemies: resolvedLabEnemies,
            actionEvents: ovCombat?.actionEvents ?? [],
            events: ovCombat?.events ?? [],
            swingSeq: ovCombat?.swingSeq ?? this.swingSeq,
            bossSwingSeq: ovCombat?.bossSwingSeq ?? this.bossSwingSeq,
            playerHp: ovCombat?.playerHp ?? null,
            playerMaxHp: ovCombat?.playerMaxHp ?? null,
            bossHp: ovCombat?.bossHp ?? null,
            bossMaxHp: ovCombat?.bossMaxHp ?? null,
            equipment: equipment2,
            aoeTelegraph: ovCombat?.aoeTelegraph ?? null
          },
          skilling: {
            actionHrid: ovSk?.actionHrid ?? actionHrid2,
            targetSlug: ovSlug,
            targetItemHrid: ovTargetItemHrid,
            activeToolHrid: ovActiveToolHrid,
            tierPalette: ovSk?.tierPalette ?? classifyMaterialTier(actionHrid2, ovSlug, actionName2),
            currentCount: ovCur,
            maxCount: ovMax,
            queueLength: ovSk?.queueLength ?? (zone2 === "idle" ? 0 : 1),
            durationSec: ovSk?.durationSec ?? 0,
            enhancingLevel: ovSk?.enhancingLevel !== void 0 ? ovSk.enhancingLevel : parseEnhancingLevel(this.overrideState.primaryItemHash ?? null, actionName2),
            enhancingOutcome: ovSk?.enhancingOutcome ?? "none",
            alchemyMode: ovSk?.alchemyMode ?? classifyAlchemyMode(actionHrid2, actionName2),
            recentYieldLabel: ovSk?.recentYieldLabel ?? null
          },
          labyrinth: labyrinth2,
          personalBuffs: this.overrideState.personalBuffs ?? readPersonalBuffsSnapshot(this.root, void 0, now),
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
      const legacyFiber = readFiberSnapshot(headerActionEl ?? actionNameEl) ?? readFiberSnapshot(reactRootEl);
      const liveSkillingHit = findLiveSkillingFiberState(reactRootEl, this.cachedSkillingFiber);
      this.cachedSkillingFiber = liveSkillingHit ? liveSkillingHit.fiber : null;
      const liveSkillingSnap = liveSkillingHit ? extractGameCoreState(liveSkillingHit.state) : null;
      const liveBattleHit = findLiveBattleFiberProps(reactRootEl, this.cachedBattleFiber);
      this.cachedBattleFiber = liveBattleHit ? liveBattleHit.fiber : null;
      const liveBattleSnap = liveBattleHit ? extractGameCoreState(liveBattleHit.props) : null;
      const liveLabHit = findLiveLabyrinthFiberState(reactRootEl, this.cachedLabyrinthFiber);
      this.cachedLabyrinthFiber = liveLabHit ? liveLabHit.fiber : null;
      this.lastLabyrinthDoubleCount = liveLabHit ? liveLabHit.data.doubleProgressCount : null;
      this.lastLabyrinthIsDouble = liveLabHit ? liveLabHit.data.isDoubleProgress : false;
      const domLab = !liveLabHit ? readDomLabyrinthFallback(this.root) : null;
      let labyrinth = liveLabHit ? liveLabHit.data.telemetry : domLab ?? INITIAL_LABYRINTH_TELEMETRY;
      const rawFiber = legacyFiber || liveSkillingSnap || liveBattleSnap ? { ...legacyFiber ?? {}, ...liveBattleSnap ?? {}, ...liveSkillingSnap ?? {} } : null;
      const fiber = rawFiber && liveBattleSnap?.allies?.length && !liveBattleSnap.allies[0].fromStaticCombatUnit && (!rawFiber.allies?.length || rawFiber.allies[0].fromStaticCombatUnit) ? {
        ...rawFiber,
        allies: liveBattleSnap.allies,
        playerHp: liveBattleSnap.playerHp,
        playerMaxHp: liveBattleSnap.playerMaxHp
      } : rawFiber;
      this.lastRecentLootCounter = typeof fiber?.recentLootCounter === "number" ? fiber.recentLootCounter : null;
      if (fiber?.sharedProfileEquipment) {
        cacheAllyEquipment(fiber.sharedProfileEquipment.name, fiber.sharedProfileEquipment.equipment);
      }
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
      const battlePanelEl = queryFirst(MWI_SELECTORS.battlePanel, this.root);
      const hasVisibleBattlePanel = Boolean(
        battlePanelEl && (typeof battlePanelEl.offsetParent === "undefined" || battlePanelEl.offsetParent !== null)
      );
      let zone = classifyActionCategory(actionHrid ?? actionName);
      if (zone === "idle" && actionHrid && actionName) {
        zone = classifyActionCategory(actionName);
      }
      if (zone === "idle" && typeof document !== "undefined" && document.title) {
        zone = classifyActionCategory(document.title);
      }
      if (zone === "idle" && labyrinth.active) {
        zone = "labyrinth";
      }
      if (zone === "idle" && (hasVisibleBattlePanel || Boolean(fiber?.allies?.length || fiber?.enemies?.length))) {
        zone = "combat";
      }
      if (zone === "labyrinth") {
        if (!labyrinth.active) labyrinth = Object.freeze({ ...labyrinth, active: true });
      } else if (zone !== "idle" && labyrinth.active && !liveLabHit?.data.hasLiveBattleMonsters && !liveLabHit?.data.hasLiveRoomProgress) {
        labyrinth = Object.freeze({ ...labyrinth, active: false });
      }
      const isLabCombat = labyrinth.active && labyrinth.roomType === "combat";
      const combatZoneId = isLabCombat ? "labyrinth_chamber" : classifyCombatZone(actionHrid) ?? classifyCombatZone(actionName) ?? "dragon_planet";
      const durationSec = parseDurationFromProgressElement(progressEl);
      const domProgress = parseProgressFromElement(progressEl);
      const actionKey = zone === "idle" ? null : actionHrid ?? actionName;
      const curCount = fiber?.currentCount ?? null;
      if (actionKey === null) {
        this.localCycleActionKey = null;
        this.localCycleStartMs = 0;
        this.localCycleLastCount = null;
      } else if (actionKey !== this.localCycleActionKey) {
        this.localCycleActionKey = actionKey;
        this.localCycleLastCount = curCount;
        const parsedUpdatedMs = fiber?.actionUpdatedAt ? Date.parse(fiber.actionUpdatedAt) : NaN;
        this.localCycleStartMs = Number.isFinite(parsedUpdatedMs) && parsedUpdatedMs <= now ? parsedUpdatedMs : now;
      } else if (curCount !== null && this.localCycleLastCount !== null && curCount > this.localCycleLastCount) {
        this.localCycleLastCount = curCount;
        this.localCycleStartMs = now;
      } else if (curCount !== null) {
        this.localCycleLastCount = curCount;
      }
      let progress = fiber?.progress ?? domProgress;
      if (fiber?.progress === void 0 && actionKey !== null && (domProgress <= 0 || domProgress >= 0.995)) {
        const effectiveDurationSec = durationSec > 0 ? durationSec : domProgress >= 0.995 && zone !== "combat" && !isLabCombat && zone !== "market" ? 4 : 0;
        if (effectiveDurationSec > 0) {
          const durationMs = effectiveDurationSec * 1e3;
          const elapsedMs = Math.max(0, now - this.localCycleStartMs);
          progress = elapsedMs % durationMs / durationMs;
        }
      }
      const characterName = fiber?.characterName ?? ((characterNameEl?.textContent ?? "").trim() || "Adventurer");
      const domAvatar = !fiber?.avatarHrid || !fiber?.avatarOutfitHrid ? readDomHeaderAvatar(this.root) : null;
      const avatarHrid = fiber?.avatarHrid ?? domAvatar?.avatarHrid ?? null;
      const avatarOutfitHrid = fiber?.avatarOutfitHrid ?? domAvatar?.avatarOutfitHrid ?? null;
      const domPlayerHp = parseHpPair(playerHpEl);
      const domBossHp = parseHpPair(bossHpEl);
      const weaponHrid = fiber?.weaponHrid ?? weaponEl?.getAttribute("data-mwi-weapon") ?? ((weaponEl?.textContent ?? "").trim() || null);
      const armorHrid = fiber?.armorHrid ?? armorEl?.getAttribute("data-mwi-armor") ?? ((armorEl?.textContent ?? "").trim() || null);
      const equipment = {
        weaponTier: classifyWeaponTier(weaponHrid),
        armorTier: classifyArmorTier(armorHrid),
        weaponHrid,
        armorHrid
      };
      const domSplats = /* @__PURE__ */ new Map();
      const domVitals = /* @__PURE__ */ new Map();
      const domAllies = zone === "combat" || isLabCombat ? readDomCombatActors(
        MWI_SELECTORS.battlePlayersArea,
        true,
        combatZoneId,
        equipment.weaponTier,
        this.root,
        this.stickyActorStyles,
        domSplats,
        domVitals
      ) : [];
      const domEnemies = zone === "combat" || isLabCombat ? readDomCombatActors(
        MWI_SELECTORS.battleMonstersArea,
        false,
        combatZoneId,
        "novice",
        this.root,
        this.stickyActorStyles,
        domSplats,
        domVitals
      ) : [];
      const findMatchingDomIndex = /* @__PURE__ */ __name((a, idx, domActors, used) => {
        const aName = a.name.trim().toLowerCase();
        if (aName && !/^hero\s+\d+$|^monster\s+\d+$/.test(aName)) {
          const byName = domActors.findIndex(
            (d, i) => !used.has(i) && d.name.trim().toLowerCase() === aName
          );
          if (byName >= 0) return byName;
        }
        return idx < domActors.length && !used.has(idx) ? idx : -1;
      }, "findMatchingDomIndex");
      const mergeDomCastAndSplats = /* @__PURE__ */ __name((fiberActors, domActors) => {
        if (!fiberActors?.length) return domActors;
        const matchedDomIndices = /* @__PURE__ */ new Set();
        const merged = fiberActors.map((a, idx) => {
          const dIdx = findMatchingDomIndex(a, idx, domActors, matchedDomIndices);
          if (dIdx < 0) return a;
          matchedDomIndices.add(dIdx);
          const d = domActors[dIdx];
          const ms = domSplats.get(d.id);
          if (ms) domSplats.set(a.id, ms);
          let next = a;
          const vitals = domVitals.get(d.id);
          if (vitals?.hasHp && d.maxHp > 0) {
            const hasLiveBattleCounters = typeof a.attackAttemptCounter === "number" || typeof a.damageSplatCounter === "number" || typeof a.criticalDamageSplatCounter === "number";
            const labStale = isLabCombat && (!hasLiveBattleCounters || a.hp === a.maxHp && d.hp < d.maxHp);
            const maxHpChanged = a.maxHp !== d.maxHp;
            const staticFallbackDiff = Boolean(a.fromStaticCombatUnit) && (d.hp !== a.hp || d.maxHp !== a.maxHp || vitals.hasMp && (d.mp !== a.mp || d.maxMp !== a.maxMp));
            if (labStale || maxHpChanged || staticFallbackDiff) {
              next = {
                ...next,
                hp: d.hp,
                maxHp: d.maxHp,
                mp: vitals.hasMp ? d.mp : next.mp,
                maxMp: vitals.hasMp ? d.maxMp : next.maxMp,
                alive: d.hp > 0
              };
            }
          }
          if ((!next.castingAbilityName || isAutoAttackLabel(next.castingAbilityName)) && d.castingAbilityName) {
            next = { ...next, castingAbilityName: d.castingAbilityName, castProgress: d.castProgress };
          }
          if (!next.avatarHrid && d.avatarHrid) next = { ...next, avatarHrid: d.avatarHrid };
          if (!next.avatarOutfitHrid && d.avatarOutfitHrid) {
            next = { ...next, avatarOutfitHrid: d.avatarOutfitHrid };
          }
          return next;
        });
        if (!isLabCombat && domActors.length > fiberActors.length) {
          for (let i = 0; i < domActors.length && merged.length < 5; i++) {
            if (!matchedDomIndices.has(i)) merged.push(domActors[i]);
          }
        }
        return merged;
      }, "mergeDomCastAndSplats");
      const labBattleAllies = liveLabHit?.data.battleAllies ?? [];
      const primaryAllies = isLabCombat && labBattleAllies.length > 0 ? labBattleAllies[0].fromStaticCombatUnit && fiber?.allies?.length && !fiber.allies[0].fromStaticCombatUnit ? fiber.allies : labBattleAllies : fiber?.allies?.length ? fiber.allies : labBattleAllies;
      const resolvedAllies = mergeDomCastAndSplats(primaryAllies, domAllies).map((ally) => {
        const nameKey = ally.name.trim().toLowerCase();
        if (!nameKey || /^hero\s+\d+$/.test(nameKey)) return ally;
        const prev = this.stickyActorAvatars.get(nameKey);
        const mergedAvatarHrid = ally.avatarHrid ?? prev?.avatarHrid;
        const mergedOutfitHrid = ally.avatarOutfitHrid ?? prev?.avatarOutfitHrid;
        if (mergedAvatarHrid || mergedOutfitHrid) {
          if (!prev && this.stickyActorAvatars.size >= 32) {
            const oldest = this.stickyActorAvatars.keys().next().value;
            if (oldest !== void 0) this.stickyActorAvatars.delete(oldest);
          }
          this.stickyActorAvatars.set(nameKey, {
            ...mergedAvatarHrid ? { avatarHrid: mergedAvatarHrid } : {},
            ...mergedOutfitHrid ? { avatarOutfitHrid: mergedOutfitHrid } : {}
          });
        }
        if (mergedAvatarHrid === ally.avatarHrid && mergedOutfitHrid === ally.avatarOutfitHrid) {
          return ally;
        }
        return {
          ...ally,
          ...mergedAvatarHrid ? { avatarHrid: mergedAvatarHrid } : {},
          ...mergedOutfitHrid ? { avatarOutfitHrid: mergedOutfitHrid } : {}
        };
      });
      const labBattleEnemies = liveLabHit?.data.battleMonsters ?? [];
      const resolvedEnemies = labBattleEnemies.length ? mergeDomCastAndSplats(labBattleEnemies, domEnemies) : mergeDomCastAndSplats(fiber?.enemies, domEnemies);
      this.pendingDomSplats = domSplats;
      const fallback = (zone === "combat" || isLabCombat) && (!resolvedAllies.length || !resolvedEnemies.length) ? buildFallbackActors(
        combatZoneId,
        characterName,
        isLabCombat ? labyrinth.monsterName ?? monsterName : monsterName,
        fiber?.playerHp ?? domPlayerHp.current,
        fiber?.playerMaxHp ?? domPlayerHp.max,
        fiber?.bossHp ?? domBossHp.current,
        fiber?.bossMaxHp ?? domBossHp.max,
        equipment
      ) : null;
      const fullEquipment = fiber?.equipment ?? INITIAL_EQUIPMENT_STATE;
      const rawFinalAllies = resolvedAllies.length ? resolvedAllies : fallback?.allies ?? [];
      const selfAllyIdx = resolveSelfAllyIndex(rawFinalAllies, characterName);
      const finalAllies = rawFinalAllies.map((ally, idx) => {
        if (idx === selfAllyIdx) {
          return ally.equipment ? ally : { ...ally, equipment: fullEquipment };
        }
        const cachedEq = ally.equipment ?? getCachedAllyEquipment(ally.name);
        if (!cachedEq) return ally;
        const mainHrid = cachedEq.slots.main_hand?.itemHrid;
        const inferredStyle = mainHrid ? classifyCombatStyle(mainHrid) : null;
        return {
          ...ally,
          equipment: cachedEq,
          ...ally.weaponEnhancement === void 0 && cachedEq.weaponEnhancement > 0 ? { weaponEnhancement: cachedEq.weaponEnhancement } : {},
          ...mainHrid ? { weaponTier: classifyWeaponTier(mainHrid) } : {},
          ...ally.combatStyle === "slash" && inferredStyle && inferredStyle !== "slash" ? { combatStyle: inferredStyle } : {}
        };
      });
      const finalEnemies = resolvedEnemies.length ? resolvedEnemies : isLabCombat && labyrinth.monsterId ? [
        {
          id: `labyrinth_enemy_0_${labyrinth.monsterId}`,
          name: labyrinth.monsterName ?? LABYRINTH_MONSTER_NAMES[labyrinth.monsterId] ?? humanizeHridSegment(labyrinth.monsterId),
          isAlly: false,
          monsterId: labyrinth.monsterId,
          hp: Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
          maxHp: Math.max(1800, (labyrinth.monsterLevel ?? 200) * 16),
          mp: 300,
          maxMp: 300,
          alive: true,
          combatStyle: getLabyrinthMonsterCombatStyle(labyrinth.monsterId),
          weaponTier: "novice",
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0
        }
      ] : fallback?.enemies ?? [];
      const recentLoot = readLootDeltas(this.root);
      const recentXp = readXpDeltas(this.root);
      const targetSlug = extractTargetSlug(actionHrid);
      const targetItemHrid = resolveTargetItemHrid({
        primaryItemHash,
        actionHrid,
        actionDetailMap: fiber?.actionDetailMap ?? null
      });
      const activeToolHrid = selectActiveSkillingTool(zone, fullEquipment, labyrinth);
      const firstLootItem = fiber?.recentLootItems?.[0];
      const lootYield = firstLootItem && typeof firstLootItem === "object" && typeof firstLootItem.count === "number" ? `+${Math.max(1, Math.round(firstLootItem.count))}` : null;
      const primaryPersonalBuffs = readPersonalBuffsSnapshot(
        this.root,
        liveSkillingHit?.state ?? fiber?.personalBuffs,
        now
      );
      const personalBuffs = primaryPersonalBuffs.source === "fiber" || !fiber?.personalBuffs?.length ? primaryPersonalBuffs : readPersonalBuffsSnapshot(this.root, fiber.personalBuffs, now);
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
        avatarHrid,
        avatarOutfitHrid,
        recentLoot,
        recentXp,
        completionCount: this.state.completionCount,
        equipment: fullEquipment,
        combat: {
          mode: this.combatMode,
          combatZoneId,
          allies: finalAllies,
          enemies: finalEnemies,
          actionEvents: [],
          events: [],
          swingSeq: this.swingSeq,
          bossSwingSeq: this.bossSwingSeq,
          playerHp: finalAllies[0]?.hp ?? fiber?.playerHp ?? domPlayerHp.current ?? null,
          playerMaxHp: finalAllies[0]?.maxHp ?? fiber?.playerMaxHp ?? domPlayerHp.max ?? null,
          bossHp: fiber?.bossHp ?? domBossHp.current ?? (resolvedEnemies.find((e) => e.alive) ?? resolvedEnemies[0])?.hp ?? null,
          bossMaxHp: fiber?.bossMaxHp ?? domBossHp.max ?? (resolvedEnemies.find((e) => e.alive) ?? resolvedEnemies[0])?.maxHp ?? null,
          equipment,
          aoeTelegraph: null
        },
        skilling: {
          actionHrid,
          targetSlug,
          targetItemHrid,
          activeToolHrid,
          tierPalette: classifyMaterialTier(actionHrid, targetSlug, actionName),
          currentCount: fiber?.currentCount ?? 0,
          maxCount: fiber?.maxCount ?? 0,
          queueLength: fiber?.queueLength ?? (actionHrid ? 1 : 0),
          durationSec,
          enhancingLevel: parseEnhancingLevel(primaryItemHash, actionName),
          enhancingOutcome: "none",
          alchemyMode: classifyAlchemyMode(actionHrid, actionName),
          recentYieldLabel: lootYield
        },
        labyrinth,
        personalBuffs,
        updatedAt: now,
        source: fiber || liveLabHit ? "fiber" : domActionText || hasVisibleBattlePanel || domLab ? "dom" : "idle"
      };
    }
  };

  // src/core/storage.ts
  var BUFF_LAYOUT_MODES = ["collapsed", "docked", "native"];
  var BANNER_OPACITY_STEPS = [0.7, 0.45, 1, 0];
  var STORAGE_KEY = "mwi_pixel_world_prefs_v1";
  var MAX_GM_STORAGE_BYTES = 28 * 1024;
  function getUtf8ByteLength(value) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(value).byteLength;
    }
    return value.length * 2;
  }
  __name(getUtf8ByteLength, "getUtf8ByteLength");
  var DEFAULT_PREFERENCES = Object.freeze({
    mode: "banner",
    bannerOpacity: 0.7,
    compactHud: true,
    buffMode: "collapsed",
    worldMode: "fullscreen",
    appearanceMode: "equipment",
    fps: 60
  });
  function cycleBuffLayoutMode(current) {
    const idx = BUFF_LAYOUT_MODES.indexOf(current);
    return BUFF_LAYOUT_MODES[(idx + 1) % BUFF_LAYOUT_MODES.length];
  }
  __name(cycleBuffLayoutMode, "cycleBuffLayoutMode");
  var MIN_FPS = 12;
  var MAX_FPS = 60;
  function normalizeBannerOpacity(value) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.round(Math.min(1, Math.max(0, value)) * 100) / 100;
    }
    return DEFAULT_PREFERENCES.bannerOpacity;
  }
  __name(normalizeBannerOpacity, "normalizeBannerOpacity");
  function cycleBannerOpacityValue(currentOpacity, currentMode = "banner") {
    const effectiveOpacity = currentMode === "off" ? 0 : normalizeBannerOpacity(currentOpacity);
    let idx = BANNER_OPACITY_STEPS.findIndex((step) => Math.abs(step - effectiveOpacity) < 0.03);
    if (idx < 0) idx = 0;
    const nextOpacity = BANNER_OPACITY_STEPS[(idx + 1) % BANNER_OPACITY_STEPS.length];
    if (nextOpacity <= 0) {
      return { mode: "off", bannerOpacity: 0 };
    }
    return {
      mode: currentMode === "fullscreen" ? "fullscreen" : "banner",
      bannerOpacity: nextOpacity
    };
  }
  __name(cycleBannerOpacityValue, "cycleBannerOpacityValue");
  function normalizePreferences(raw) {
    const mode = raw?.mode === "banner" || raw?.mode === "fullscreen" || raw?.mode === "off" ? raw.mode : DEFAULT_PREFERENCES.mode;
    const bannerOpacity = normalizeBannerOpacity(raw?.bannerOpacity);
    const buffMode = raw?.buffMode === "docked" || raw?.buffMode === "collapsed" || raw?.buffMode === "native" ? raw.buffMode : typeof raw?.compactHud === "boolean" ? raw.compactHud ? "collapsed" : "native" : DEFAULT_PREFERENCES.buffMode;
    const compactHud = buffMode !== "native";
    const worldMode = raw?.worldMode === "halfscreen" || raw?.worldMode === "fullscreen" ? raw.worldMode : DEFAULT_PREFERENCES.worldMode;
    const appearanceMode = raw?.appearanceMode === "cosmetic" || raw?.appearanceMode === "equipment" ? raw.appearanceMode : DEFAULT_PREFERENCES.appearanceMode;
    let fps = DEFAULT_PREFERENCES.fps;
    if (typeof raw?.fps === "number" && Number.isFinite(raw.fps)) {
      fps = Math.min(MAX_FPS, Math.max(MIN_FPS, Math.round(raw.fps)));
    }
    return { mode, bannerOpacity, compactHud, buffMode, worldMode, appearanceMode, fps };
  }
  __name(normalizePreferences, "normalizePreferences");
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
  __name(createMemoryBackend, "createMemoryBackend");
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
  __name(createStorageAdapter, "createStorageAdapter");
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
  __name(loadPreferences, "loadPreferences");
  function savePreferences(prefs, backend = createStorageAdapter()) {
    const current = loadPreferences(backend);
    const nextRaw = { ...current, ...prefs };
    if (prefs.buffMode === void 0 && typeof prefs.compactHud === "boolean") {
      nextRaw.buffMode = prefs.compactHud ? current.buffMode === "native" ? "collapsed" : current.buffMode : "native";
    }
    const merged = normalizePreferences(nextRaw);
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
    }
    return merged;
  }
  __name(savePreferences, "savePreferences");

  // src/assets/monster-pixel-atlas.ts
  var MONSTER_CELL_SIZE = 64;
  var MONSTER_ATLAS_SIZE = 512;
  var MONSTER_ATLAS_COLS = Math.floor(MONSTER_ATLAS_SIZE / MONSTER_CELL_SIZE);
  var MONSTER_ATLAS_ROWS = Math.floor(MONSTER_ATLAS_SIZE / MONSTER_CELL_SIZE);
  var MONSTER_ATLAS_CAPACITY = MONSTER_ATLAS_COLS * MONSTER_ATLAS_ROWS;
  var MONSTER_FOOT_ANCHOR_X = 32;
  var MONSTER_FOOT_ANCHOR_Y = 61;
  var MONSTER_NORMAL_DRAW_SIZE = 44;
  var MONSTER_BOSS_DRAW_SIZE = 60;
  var MONSTER_ALPHA_CUTOFF = 105;
  var MONSTER_QUANT_STEP = 16;
  var BOSS_MONSTER_SLUGS = /* @__PURE__ */ new Set([
    // Dragon Planet & Dragons
    "evergreen_dragon",
    "frostfire_dragon",
    "sky_dragon",
    "elder_dragon",
    "red_dragon",
    "blue_dragon",
    "green_dragon",
    "black_dragon",
    "ancient_dragon",
    // Dungeon & Zone Bosses
    "the_kraken",
    "demonic_overlord",
    "luna_empress",
    "crystal_colossus",
    "dusk_revenant",
    "chronofrost_sorcerer",
    "gobo_chieftain",
    "pirate_captain",
    "ocular_overlord",
    "ursa_major",
    "leviathan",
    "ancient_treant",
    "swamp_giant",
    "archmage",
    "marine_huntress",
    "sinister_ringmaster",
    "chimerical_beast",
    "vampire_lord",
    "balrog",
    "infernal_warlock",
    "ringmaster",
    "enchanted_queen",
    "celestial_sovereign",
    "solar_archon",
    "abyssal_knight",
    "the_watcher",
    "manticore",
    "griffin"
  ]);
  function normalizeMonsterSlug(raw) {
    if (!raw || typeof raw !== "string") return null;
    const stripped = raw.trim().replace(/^\/monsters\//i, "").trim();
    const tail = stripped.includes("/") ? stripped.split("/").filter(Boolean).pop() ?? stripped : stripped;
    const normalized = tail.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    return normalized || null;
  }
  __name(normalizeMonsterSlug, "normalizeMonsterSlug");
  function isBossMonsterSlug(slug) {
    const norm = normalizeMonsterSlug(slug);
    if (!norm) return false;
    return BOSS_MONSTER_SLUGS.has(norm) || norm.endsWith("_dragon");
  }
  __name(isBossMonsterSlug, "isBossMonsterSlug");
  function getMonsterTier(slug) {
    return isBossMonsterSlug(slug) ? "boss" : "normal";
  }
  __name(getMonsterTier, "getMonsterTier");
  function buildMonsterCacheKey(slug, tier = getMonsterTier(slug)) {
    return `monster_v1:${slug}:${tier}`;
  }
  __name(buildMonsterCacheKey, "buildMonsterCacheKey");
  function discoverSpriteUrlByToken(token, root = typeof document !== "undefined" ? document : null, perf = typeof performance !== "undefined" ? performance : null) {
    if (root && typeof root.querySelectorAll === "function") {
      for (const el of root.querySelectorAll("svg use")) {
        const href = getSvgUseHref(el);
        if (!href || !href.includes(token)) continue;
        const base = href.split("#")[0]?.trim();
        if (base) return base;
      }
    }
    if (perf && typeof perf.getEntriesByType === "function") {
      try {
        for (const entry of perf.getEntriesByType("resource")) {
          const name = typeof entry?.name === "string" ? entry.name.trim() : "";
          if (!name || !name.includes(token) || !name.includes(".svg")) continue;
          const base = name.split("#")[0]?.trim();
          if (base) return base;
        }
      } catch {
      }
    }
    return null;
  }
  __name(discoverSpriteUrlByToken, "discoverSpriteUrlByToken");
  function discoverMonstersSpriteUrl(root = typeof document !== "undefined" ? document : null, perf = typeof performance !== "undefined" ? performance : null) {
    return discoverSpriteUrlByToken("combat_monsters_sprite", root, perf);
  }
  __name(discoverMonstersSpriteUrl, "discoverMonstersSpriteUrl");
  function extractMonsterSvgSymbols(svgText) {
    const map = /* @__PURE__ */ new Map();
    if (!svgText || typeof svgText !== "string") return map;
    const re = /<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/gi;
    let match;
    while ((match = re.exec(svgText)) !== null) {
      const attrs = match[1] ?? "";
      const innerHTML = match[2] ?? "";
      const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      if (!idMatch?.[1]) continue;
      const id = idMatch[1].trim();
      if (!id) continue;
      const vbMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
      const viewBox = vbMatch?.[1]?.trim() || "0 0 100 100";
      const fillMatch = attrs.match(/\bfill\s*=\s*["']([^"']+)["']/i);
      const fill = fillMatch?.[1]?.trim() || null;
      map.set(id, { id, viewBox, innerHTML, fill });
    }
    return map;
  }
  __name(extractMonsterSvgSymbols, "extractMonsterSvgSymbols");
  function buildStandaloneMonsterSvg(symbol, width, height) {
    const fillAttr = symbol.fill ? ` fill="${symbol.fill.replace(/"/g, "&quot;")}"` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${symbol.viewBox}" width="${width}" height="${height}"${fillAttr}>${symbol.innerHTML}</svg>`;
  }
  __name(buildStandaloneMonsterSvg, "buildStandaloneMonsterSvg");
  async function fetchMonsterSvgSymbols(url) {
    if (!url || typeof fetch !== "function") return null;
    try {
      const resp = await fetch(url, { credentials: "same-origin" });
      return resp.ok ? extractMonsterSvgSymbols(await resp.text()) : null;
    } catch {
      return null;
    }
  }
  __name(fetchMonsterSvgSymbols, "fetchMonsterSvgSymbols");
  async function loadMonsterSvgImage(symbol, width, height) {
    if (typeof Blob === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      return null;
    }
    const svgDoc = buildStandaloneMonsterSvg(symbol, width, height);
    const blob = new Blob([svgDoc], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    try {
      if (typeof Image !== "undefined") {
        return await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = (err) => reject(err);
          img.src = blobUrl;
        });
      }
      if (typeof createImageBitmap === "function") {
        return await createImageBitmap(blob);
      }
      return null;
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }
  __name(loadMonsterSvgImage, "loadMonsterSvgImage");
  function bakeMonsterRgbaToHiBit(src, width = MONSTER_CELL_SIZE, height = MONSTER_CELL_SIZE, footAnchorX = MONSTER_FOOT_ANCHOR_X, footAnchorY = MONSTER_FOOT_ANCHOR_Y) {
    const totalPx = width * height;
    const stage = new Uint8ClampedArray(totalPx * 4);
    const opaque = new Uint8Array(totalPx);
    for (let p = 0; p < totalPx; p++) {
      const i = p * 4;
      const a = src[i + 3] ?? 0;
      if (a < MONSTER_ALPHA_CUTOFF) continue;
      opaque[p] = 1;
      stage[i] = Math.max(0, Math.min(255, Math.round(src[i] / MONSTER_QUANT_STEP) * MONSTER_QUANT_STEP));
      stage[i + 1] = Math.max(0, Math.min(255, Math.round(src[i + 1] / MONSTER_QUANT_STEP) * MONSTER_QUANT_STEP));
      stage[i + 2] = Math.max(0, Math.min(255, Math.round(src[i + 2] / MONSTER_QUANT_STEP) * MONSTER_QUANT_STEP));
      stage[i + 3] = 255;
    }
    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        if (opaque[p] === 1) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          continue;
        }
        let nCount = 0;
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        if (x > 0 && opaque[p - 1] === 1) {
          const ni = (p - 1) * 4;
          sumR += stage[ni];
          sumG += stage[ni + 1];
          sumB += stage[ni + 2];
          nCount += 1;
        }
        if (x + 1 < width && opaque[p + 1] === 1) {
          const ni = (p + 1) * 4;
          sumR += stage[ni];
          sumG += stage[ni + 1];
          sumB += stage[ni + 2];
          nCount += 1;
        }
        if (y > 0 && opaque[p - width] === 1) {
          const ni = (p - width) * 4;
          sumR += stage[ni];
          sumG += stage[ni + 1];
          sumB += stage[ni + 2];
          nCount += 1;
        }
        if (y + 1 < height && opaque[p + width] === 1) {
          const ni = (p + width) * 4;
          sumR += stage[ni];
          sumG += stage[ni + 1];
          sumB += stage[ni + 2];
          nCount += 1;
        }
        if (nCount > 0) {
          const i = p * 4;
          stage[i] = Math.max(12, Math.min(255, Math.round(sumR / nCount * 0.28)));
          stage[i + 1] = Math.max(10, Math.min(255, Math.round(sumG / nCount * 0.24)));
          stage[i + 2] = Math.max(22, Math.min(255, Math.round(sumB / nCount * 0.36)));
          stage[i + 3] = 255;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxY < 0 || maxX < 0) {
      return stage;
    }
    const targetY = Math.max(0, Math.min(height - 1, footAnchorY));
    let dy = targetY - maxY;
    if (minY + dy < 0) dy = -minY;
    if (maxY + dy >= height) dy = height - 1 - maxY;
    const centerX = (minX + maxX) / 2;
    let dx = Math.round(footAnchorX - centerX);
    if (minX + dx < 0) dx = -minX;
    if (maxX + dx >= width) dx = width - 1 - maxX;
    if (dx === 0 && dy === 0) {
      return stage;
    }
    const out = new Uint8ClampedArray(totalPx * 4);
    for (let y = minY; y <= maxY; y++) {
      const ny = y + dy;
      if (ny < 0 || ny >= height) continue;
      for (let x = minX; x <= maxX; x++) {
        const nx = x + dx;
        if (nx < 0 || nx >= width) continue;
        const srcIdx = (y * width + x) * 4;
        if (stage[srcIdx + 3] === 0) continue;
        const dstIdx = (ny * width + nx) * 4;
        out[dstIdx] = stage[srcIdx];
        out[dstIdx + 1] = stage[srcIdx + 1];
        out[dstIdx + 2] = stage[srcIdx + 2];
        out[dstIdx + 3] = stage[srcIdx + 3];
      }
    }
    return out;
  }
  __name(bakeMonsterRgbaToHiBit, "bakeMonsterRgbaToHiBit");
  async function rasterizeMonsterSymbolToPixels(symbol, drawSize = MONSTER_NORMAL_DRAW_SIZE) {
    const clampedSize = Math.max(16, Math.min(MONSTER_CELL_SIZE - 4, Math.round(drawSize)));
    const img = await loadMonsterSvgImage(symbol, clampedSize, clampedSize);
    if (!img) return null;
    try {
      const canvas = createWorkCanvas(MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
      if (!canvas) return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.clearRect(0, 0, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
      ctx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in ctx) {
        ctx.imageSmoothingQuality = "high";
      }
      const ox = Math.floor((MONSTER_CELL_SIZE - clampedSize) / 2);
      const oy = Math.floor((MONSTER_CELL_SIZE - clampedSize) / 2);
      ctx.drawImage(img, ox, oy, clampedSize, clampedSize);
      const imgData = ctx.getImageData(0, 0, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
      return bakeMonsterRgbaToHiBit(imgData.data, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
    } catch {
      return null;
    }
  }
  __name(rasterizeMonsterSymbolToPixels, "rasterizeMonsterSymbolToPixels");
  var MonsterPixelAtlas = class extends DynamicCellAtlasBase {
    static {
      __name(this, "MonsterPixelAtlas");
    }
    spriteUrl = null;
    symbols = /* @__PURE__ */ new Map();
    spriteFetchPromise = null;
    constructor() {
      super(MONSTER_ATLAS_SIZE, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);
    }
    getDiagnostics() {
      return Object.freeze({
        spriteUrl: this.spriteUrl,
        symbolCount: this.symbols.size,
        cachedSlots: this.lru.size,
        capacity: this.lru.capacity,
        evictions: this.lru.getEvictionCount(),
        deletedTextureCount: this.deletedTextureCount,
        hasGpuTexture: this.gpuTexture !== null
      });
    }
    hasSymbol(slug) {
      const norm = normalizeMonsterSlug(slug);
      return norm ? this.symbols.has(norm) : false;
    }
    ensureSpriteSheetLoaded(explicitUrl) {
      if (this.symbols.size > 0) return Promise.resolve();
      if (this.spriteFetchPromise) return this.spriteFetchPromise;
      const url = explicitUrl ?? this.spriteUrl ?? discoverMonstersSpriteUrl();
      if (!url) return Promise.resolve();
      this.spriteUrl = url;
      this.spriteFetchPromise = fetchMonsterSvgSymbols(url).then((parsed) => {
        if (parsed && parsed.size > 0) {
          this.symbols = parsed;
          this.failedKeys.clear();
        } else {
          this.spriteFetchPromise = null;
        }
      });
      return this.spriteFetchPromise;
    }
    putMonsterPixels(slugOrHrid, rgba, tier) {
      const slug = normalizeMonsterSlug(slugOrHrid);
      if (!slug) return null;
      const resolvedTier = tier ?? getMonsterTier(slug);
      const key = buildMonsterCacheKey(slug, resolvedTier);
      return this.putCell(key, rgba, DEFAULT_ITEM_PALETTE);
    }
    requestOrGet(gl, slugOrHrid) {
      const slug = normalizeMonsterSlug(slugOrHrid);
      if (!slug) return null;
      const tier = getMonsterTier(slug);
      const key = buildMonsterCacheKey(slug, tier);
      const existing = this.lru.get(key);
      if (existing) {
        if (gl && (!this.gpuTexture || this.dirtyUploadKeys.size > 0)) {
          this.syncWebGLTexture(gl);
        }
        return existing;
      }
      if (!this.pendingKeys.has(key) && !this.failedKeys.has(key)) {
        this.pendingKeys.add(key);
        void this.hydrateOrBake(key, slug, tier);
      }
      return null;
    }
    async hydrateOrBake(key, slug, tier) {
      try {
        const cached = await readItemPixelIdb(key);
        if (cached?.rgba && cached.rgba.length === MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4) {
          this.putMonsterPixels(
            slug,
            new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength),
            tier
          );
          return;
        }
        await this.ensureSpriteSheetLoaded();
        if (this.symbols.size === 0) {
          return;
        }
        const sym = this.symbols.get(slug);
        const drawSize = tier === "boss" ? MONSTER_BOSS_DRAW_SIZE : MONSTER_NORMAL_DRAW_SIZE;
        const rgba = sym ? await rasterizeMonsterSymbolToPixels(sym, drawSize) : null;
        if (!rgba) {
          this.failedKeys.add(key);
          return;
        }
        this.putMonsterPixels(slug, rgba, tier);
        void writeItemPixelIdb({
          slug: key,
          rgba: new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength),
          cachedAt: Date.now()
        });
      } finally {
        this.pendingKeys.delete(key);
      }
    }
  };

  // src/assets/action-node-pixel-atlas.ts
  var ACTION_NODE_CELL_SIZE = MONSTER_CELL_SIZE;
  var ACTION_NODE_ATLAS_SIZE = MONSTER_ATLAS_SIZE;
  var WOODCUTTING_NODE_DRAW_SIZE = 60;
  var GATHERING_NODE_DRAW_SIZE = 52;
  var ACTION_NODE_IDB_PREFIX = "action::";
  var LABYRINTH_MAX_TIER_GATHERING_NODES = Object.freeze({
    woodcutting: "ancient_arcane_tree",
    milking: "eternal_holy_cow",
    foraging: "asteroid_belt"
  });
  var GATHERING_NODE_CATALOG = Object.freeze({
    woodcutting: [
      ["ancient_arcane_tree", ["ancient arcane tree", "ancient tree", "远古奥秘树", "古代奥秘树", "远古神秘树"]],
      ["arcane_tree", ["arcane tree", "奥秘树", "神秘树"]],
      ["purpleheart_tree", ["purpleheart tree", "purpleheart", "紫心树"]],
      ["redwood_tree", ["redwood tree", "redwood", "红杉树", "红杉"]],
      ["ginkgo_tree", ["ginkgo tree", "ginkgo", "银杏树", "银杏"]],
      ["cedar_tree", ["cedar tree", "cedar", "雪松树", "雪松"]],
      ["birch_tree", ["birch tree", "birch", "桦树", "白桦树"]],
      ["tree", ["normal tree", "tree", "普通树", "树"]]
    ],
    milking: [
      ["eternal_holy_cow", ["eternal holy cow", "eternal cow", "永恒圣牛", "永恒神圣牛"]],
      ["holy_cow", ["holy cow", "圣牛", "神圣牛", "神圣奶牛"]],
      ["unicow", ["unicow", "rainbow cow", "独角牛", "彩虹牛"]],
      ["crimson_cow", ["crimson cow", "绯红牛", "猩红牛", "红牛", "绯红奶牛"]],
      ["burble_cow", ["burble cow", "深紫牛", "紫泡牛", "紫牛", "深紫奶牛"]],
      ["azure_cow", ["azure cow", "蔚蓝牛", "天蓝牛", "蔚蓝奶牛"]],
      ["verdant_cow", ["verdant cow", "翠绿牛", "青翠牛", "翠绿奶牛"]],
      ["cow", ["normal cow", "cow", "奶牛", "普通牛", "牛"]]
    ],
    foraging: [
      ["asteroid_belt", ["asteroid belt", "小行星带"]],
      ["olympus_mons", ["olympus mons", "奥林匹斯山"]],
      ["silly_cow_valley", ["silly cow valley", "傻牛谷", "呆牛谷", "蠢牛谷"]],
      ["burble_beach", ["burble beach", "深紫海滩", "紫泡海滩", "泡泡海滩"]],
      ["misty_forest", ["misty forest", "迷雾森林"]],
      ["shimmering_lake", ["shimmering lake", "微光湖", "闪光湖"]],
      ["farmland", ["farmland", "农田"]]
    ]
  });
  var KNOWN_SLUGS_BY_ZONE = Object.freeze({
    woodcutting: new Set(GATHERING_NODE_CATALOG.woodcutting.map(([s]) => s)),
    milking: new Set(GATHERING_NODE_CATALOG.milking.map(([s]) => s)),
    foraging: new Set(GATHERING_NODE_CATALOG.foraging.map(([s]) => s))
  });
  function isGatheringZone(zone) {
    return zone === "woodcutting" || zone === "milking" || zone === "foraging";
  }
  __name(isGatheringZone, "isGatheringZone");
  function normalizeActionNodeSlug(raw) {
    if (!raw || typeof raw !== "string") return null;
    const tail = raw.trim().split("/").filter(Boolean).pop() ?? "";
    const norm = tail.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    return norm || null;
  }
  __name(normalizeActionNodeSlug, "normalizeActionNodeSlug");
  function getActionNodeDrawSize(zone, slug) {
    if (zone === "woodcutting" || slug && KNOWN_SLUGS_BY_ZONE.woodcutting.has(slug)) {
      return WOODCUTTING_NODE_DRAW_SIZE;
    }
    return GATHERING_NODE_DRAW_SIZE;
  }
  __name(getActionNodeDrawSize, "getActionNodeDrawSize");
  function buildActionNodeCacheKey(slug) {
    return `${ACTION_NODE_IDB_PREFIX}${slug}`;
  }
  __name(buildActionNodeCacheKey, "buildActionNodeCacheKey");
  function discoverActionsSpriteUrl(root = typeof document !== "undefined" ? document : null, perf = typeof performance !== "undefined" ? performance : null) {
    return discoverSpriteUrlByToken("actions_sprite", root, perf);
  }
  __name(discoverActionsSpriteUrl, "discoverActionsSpriteUrl");
  function resolveGatheringNodeSlug(zone, state) {
    if (!isGatheringZone(zone)) return null;
    if (state?.labyrinth?.active === true) {
      return LABYRINTH_MAX_TIER_GATHERING_NODES[zone];
    }
    const hrid = state?.actionHrid ?? state?.skilling?.actionHrid ?? null;
    if (hrid && typeof hrid === "string") {
      const trimmed = hrid.trim();
      const prefix = `/actions/${zone}/`;
      if (trimmed.toLowerCase().startsWith(prefix)) {
        const slug = normalizeActionNodeSlug(trimmed.slice(prefix.length));
        if (slug) return slug;
      } else if (!trimmed.includes("/")) {
        const slug = normalizeActionNodeSlug(trimmed);
        if (slug && KNOWN_SLUGS_BY_ZONE[zone].has(slug)) return slug;
      }
    }
    const name = typeof state?.actionName === "string" ? state.actionName.trim().toLowerCase() : "";
    if (name) {
      for (const [slug, aliases] of GATHERING_NODE_CATALOG[zone]) {
        for (const alias of aliases) {
          if (name.includes(alias)) return slug;
        }
      }
    }
    return null;
  }
  __name(resolveGatheringNodeSlug, "resolveGatheringNodeSlug");
  var ActionNodePixelAtlas = class extends DynamicCellAtlasBase {
    static {
      __name(this, "ActionNodePixelAtlas");
    }
    spriteUrl = null;
    symbols = /* @__PURE__ */ new Map();
    spriteFetchPromise = null;
    constructor() {
      super(ACTION_NODE_ATLAS_SIZE, ACTION_NODE_CELL_SIZE, ACTION_NODE_CELL_SIZE);
    }
    getDiagnostics() {
      return Object.freeze({
        spriteUrl: this.spriteUrl,
        symbolCount: this.symbols.size,
        cachedSlots: this.lru.size,
        capacity: this.lru.capacity,
        evictions: this.lru.getEvictionCount(),
        deletedTextureCount: this.deletedTextureCount,
        hasGpuTexture: this.gpuTexture !== null
      });
    }
    hasSymbol(slug) {
      const norm = normalizeActionNodeSlug(slug);
      return norm ? this.symbols.has(norm) : false;
    }
    ensureSpriteSheetLoaded(explicitUrl) {
      if (this.symbols.size > 0) return Promise.resolve();
      if (this.spriteFetchPromise) return this.spriteFetchPromise;
      const url = explicitUrl ?? this.spriteUrl ?? discoverActionsSpriteUrl();
      if (!url) return Promise.resolve();
      this.spriteUrl = url;
      this.spriteFetchPromise = fetchMonsterSvgSymbols(url).then((parsed) => {
        if (parsed && parsed.size > 0) {
          this.symbols = parsed;
          this.failedKeys.clear();
        } else {
          this.spriteFetchPromise = null;
        }
      });
      return this.spriteFetchPromise;
    }
    putActionNodePixels(slugOrHrid, rgba) {
      const slug = normalizeActionNodeSlug(slugOrHrid);
      if (!slug) return null;
      return this.putCell(buildActionNodeCacheKey(slug), rgba, DEFAULT_ITEM_PALETTE);
    }
    requestOrGet(gl, slugOrHrid, zone) {
      const slug = normalizeActionNodeSlug(slugOrHrid);
      if (!slug) return null;
      const key = buildActionNodeCacheKey(slug);
      const existing = this.lru.get(key);
      if (existing) {
        if (gl && (!this.gpuTexture || this.dirtyUploadKeys.size > 0)) {
          this.syncWebGLTexture(gl);
        }
        return existing;
      }
      if (!this.pendingKeys.has(key) && !this.failedKeys.has(key)) {
        this.pendingKeys.add(key);
        void this.hydrateOrBake(key, slug, getActionNodeDrawSize(zone ?? "", slug));
      }
      return null;
    }
    async hydrateOrBake(key, slug, drawSize) {
      try {
        const cached = await readItemPixelIdb(key);
        if (cached?.rgba && cached.rgba.length === ACTION_NODE_CELL_SIZE * ACTION_NODE_CELL_SIZE * 4) {
          this.putCell(
            key,
            new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength),
            DEFAULT_ITEM_PALETTE
          );
          return;
        }
        await this.ensureSpriteSheetLoaded();
        if (this.symbols.size === 0) return;
        const sym = this.symbols.get(slug);
        const rgba = sym ? await rasterizeMonsterSymbolToPixels(sym, drawSize) : null;
        if (!rgba) {
          this.failedKeys.add(key);
          return;
        }
        this.putCell(key, rgba, DEFAULT_ITEM_PALETTE);
        void writeItemPixelIdb({
          slug: key,
          rgba: new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength),
          cachedAt: Date.now()
        });
      } finally {
        this.pendingKeys.delete(key);
      }
    }
  };

  // src/assets/avatar-pixel-atlas.ts
  var AVATAR_CELL_W = 48;
  var AVATAR_CELL_H = 64;
  var AVATAR_ATLAS_SIZE = 512;
  var AVATAR_FOOT_ANCHOR_X = 24;
  var AVATAR_FOOT_ANCHOR_Y = 59;
  var stripPrefix = /* @__PURE__ */ __name((raw, re) => {
    const s = typeof raw === "string" ? raw.trim().replace(re, "").trim() : "";
    return s ? s.toLowerCase() : null;
  }, "stripPrefix");
  var normalizeAvatarSlug = /* @__PURE__ */ __name((raw) => stripPrefix(raw, /^\/avatars\//i), "normalizeAvatarSlug");
  var normalizeOutfitSlug = /* @__PURE__ */ __name((raw) => stripPrefix(raw, /^\/avatar_outfits\//i), "normalizeOutfitSlug");
  var buildAvatarCacheKey = /* @__PURE__ */ __name((avatarSlug, outfitSlug) => `avatar_v1:${avatarSlug ?? ""}__${outfitSlug ?? ""}`, "buildAvatarCacheKey");
  function discoverAvatarSpriteUrls(root = typeof document !== "undefined" ? document : null) {
    let avatarUrl = null;
    let outfitUrl = null;
    if (!root || typeof root.querySelectorAll !== "function") return { avatarUrl, outfitUrl };
    for (const el of root.querySelectorAll("svg use")) {
      const href = getSvgUseHref(el);
      const base = href.split("#")[0]?.trim();
      if (!base) continue;
      if (!outfitUrl && href.includes("avatar_outfits_sprite")) outfitUrl = base;
      else if (!avatarUrl && href.includes("avatars_sprite")) avatarUrl = base;
      if (avatarUrl && outfitUrl) break;
    }
    return { avatarUrl, outfitUrl };
  }
  __name(discoverAvatarSpriteUrls, "discoverAvatarSpriteUrls");
  async function rasterizeCompositeAvatarToPixels(avatarSym, outfitSym) {
    const sz = 44;
    const baseImg = avatarSym ? await loadSvgSymbolImage(avatarSym, sz, sz) : null;
    const outfitImg = outfitSym ? await loadSvgSymbolImage(outfitSym, sz, sz) : null;
    if (!baseImg && !outfitImg) return null;
    const ctx = createWorkCanvas(AVATAR_CELL_W, AVATAR_CELL_H)?.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, AVATAR_CELL_W, AVATAR_CELL_H);
    ctx.imageSmoothingEnabled = false;
    if (baseImg) ctx.drawImage(baseImg, 2, AVATAR_FOOT_ANCHOR_Y - sz, sz, sz);
    if (outfitImg) ctx.drawImage(outfitImg, 2, AVATAR_FOOT_ANCHOR_Y - sz, sz, sz);
    return pixelizeRgbaBuffer(ctx.getImageData(0, 0, AVATAR_CELL_W, AVATAR_CELL_H).data, AVATAR_CELL_W, AVATAR_CELL_H);
  }
  __name(rasterizeCompositeAvatarToPixels, "rasterizeCompositeAvatarToPixels");
  var AvatarPixelAtlas = class extends DynamicCellAtlasBase {
    static {
      __name(this, "AvatarPixelAtlas");
    }
    sheets = [
      { url: null, syms: /* @__PURE__ */ new Map(), pending: null },
      { url: null, syms: /* @__PURE__ */ new Map(), pending: null }
    ];
    constructor() {
      super(AVATAR_ATLAS_SIZE, AVATAR_CELL_W, AVATAR_CELL_H);
    }
    getDiagnostics() {
      const [a, o] = this.sheets;
      return Object.freeze({
        avatarSpriteUrl: a.url,
        outfitSpriteUrl: o.url,
        avatarSymbolCount: a.syms.size,
        outfitSymbolCount: o.syms.size,
        cachedSlots: this.lru.size,
        capacity: this.lru.capacity,
        evictions: this.lru.getEvictionCount(),
        deletedTextureCount: this.deletedTextureCount,
        hasGpuTexture: this.gpuTexture !== null
      });
    }
    ensureSpriteSheetsLoaded(urls) {
      const disc = !urls?.avatarUrl || !urls?.outfitUrl ? discoverAvatarSpriteUrls() : null;
      const targets = [
        urls?.avatarUrl ?? this.sheets[0].url ?? disc?.avatarUrl ?? null,
        urls?.outfitUrl ?? this.sheets[1].url ?? disc?.outfitUrl ?? null
      ];
      return Promise.all(
        this.sheets.map((st, i) => {
          const url = targets[i];
          if (st.syms.size > 0 || !url) return Promise.resolve();
          if (st.pending) return st.pending;
          st.url = url;
          st.pending = fetchSvgSymbols(url).then((parsed) => {
            if (parsed && parsed.size > 0) {
              st.syms = parsed;
              this.failedKeys.clear();
            } else {
              st.pending = null;
            }
          });
          return st.pending;
        })
      ).then(() => {
      });
    }
    putCompositeAvatar(avatarHridOrSlug, outfitHridOrSlug, rgba) {
      const aSlug = normalizeAvatarSlug(avatarHridOrSlug);
      const oSlug = normalizeOutfitSlug(outfitHridOrSlug);
      if (!aSlug && !oSlug) return null;
      return this.putCell(buildAvatarCacheKey(aSlug, oSlug), rgba, DEFAULT_ITEM_PALETTE);
    }
    requestAvatar(avatarHridOrSlug, outfitHridOrSlug) {
      const aSlug = normalizeAvatarSlug(avatarHridOrSlug);
      const oSlug = normalizeOutfitSlug(outfitHridOrSlug);
      if (!aSlug && !oSlug) return null;
      const key = buildAvatarCacheKey(aSlug, oSlug);
      const existing = this.lru.get(key);
      if (existing) return existing;
      if (!this.pendingKeys.has(key) && !this.failedKeys.has(key)) {
        this.pendingKeys.add(key);
        void this.hydrateOrBake(key, aSlug, oSlug);
      }
      return null;
    }
    async hydrateOrBake(key, aSlug, oSlug) {
      try {
        const cached = await readItemPixelIdb(key);
        if (cached?.rgba && cached.rgba.length === AVATAR_CELL_W * AVATAR_CELL_H * 4) {
          this.putCompositeAvatar(aSlug, oSlug, new Uint8ClampedArray(cached.rgba.buffer, cached.rgba.byteOffset, cached.rgba.byteLength));
          return;
        }
        await this.ensureSpriteSheetsLoaded();
        const avatarSym = aSlug ? this.sheets[0].syms.get(aSlug) : null;
        const outfitSym = oSlug ? this.sheets[1].syms.get(oSlug) : null;
        const rgba = avatarSym || outfitSym ? await rasterizeCompositeAvatarToPixels(avatarSym, outfitSym) : null;
        if (!rgba) {
          this.failedKeys.add(key);
          return;
        }
        this.putCompositeAvatar(aSlug, oSlug, rgba);
        void writeItemPixelIdb({ slug: key, rgba: new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength), cachedAt: Date.now() });
      } finally {
        this.pendingKeys.delete(key);
      }
    }
  };

  // src/render/webgl2-batcher.ts
  var LOGICAL_WIDTH = 480;
  var LOGICAL_HEIGHT = 270;
  var MAX_INSTANCES = 512;
  var FLOATS_PER_INSTANCE = 16;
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
  __name(computeIntegerScale, "computeIntegerScale");
  var SPRITE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_dstRect;
layout(location = 2) in vec4 a_uvRect;
layout(location = 3) in vec4 a_color;
layout(location = 4) in vec4 a_xform; // (rotation, pivotX, pivotY, skewX)

uniform vec2 u_resolution;

out vec2 v_uv;
out vec4 v_color;

void main() {
  vec2 local = a_corner * a_dstRect.zw;
  local.x += (1.0 - a_corner.y) * a_xform.w;
  float rot = a_xform.x;
  if (abs(rot) > 0.0001) {
    vec2 piv = a_xform.yz * a_dstRect.zw;
    vec2 rel = local - piv;
    float c = cos(rot);
    float s = sin(rot);
    local = piv + vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
  }
  vec2 pos = a_dstRect.xy + local;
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
  var RAMP_SPRITE_FS = `#version 300 es
precision mediump float;
uniform sampler2D u_tex;
uniform vec3 u_shadow, u_mid, u_highlight;
in vec2 v_uv;
in vec4 v_color;
out vec4 outColor;
void main(){
  vec4 t=texture(u_tex,v_uv);
  if(t.a<0.01)discard;
  float l=dot(t.rgb,vec3(0.299,0.587,0.114));
  vec3 c=l<0.16?t.rgb:(clamp((l-0.25)/0.72,0.0,1.0)<0.5
    ?mix(u_shadow,u_mid,clamp((l-0.25)/0.72,0.0,1.0)*2.0)
    :mix(u_mid,u_highlight,(clamp((l-0.25)/0.72,0.0,1.0)-0.5)*2.0));
  float f=max(0.0,max(v_color.r,max(v_color.g,v_color.b))-1.0);
  outColor=vec4(mix(c,vec3(1.0,0.96,0.9),clamp(f,0.0,1.0)),t.a*v_color.a);
}`;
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
uniform float u_runeIntensity;
uniform float u_sconceIntensity;
uniform vec3 u_runeColor;
uniform vec3 u_primaryLightColor;
uniform vec3 u_secondaryLightColor;

in vec2 v_uv;
out vec4 outColor;

void main() {
  // Snap fragment to exact logical pixel center (480x270)
  vec2 px = floor(v_uv * u_resolution) + 0.5;
  vec3 col = vec3(0.0);

  // 1. Rotating arcane rune circle & emissive floor cracks (isometric plane)
  if (u_runeIntensity > 0.01) {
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

    col += u_runeColor * (ring1 * 0.34 + ring2 * 0.30) * pulse * u_runeIntensity;
    col += u_runeColor * cracks * 0.28 * pulse * u_runeIntensity;
  }

  // 2. 2D Point Lights (Primary focal light, Player/Secondary light, Pillar crystal sconces)
  float dBoss = length(px - u_bossPos);
  float bossGlow = exp(-dBoss * 0.017) * (0.38 + 0.14 * sin(u_time * 3.1)) * u_bossAura;
  col += u_primaryLightColor * bossGlow;
  col += u_secondaryLightColor * exp(-dBoss * 0.045) * 0.32 * u_bossAura;

  float dPlayer = length(px - u_playerPos);
  col += u_weaponGlow * exp(-dPlayer * 0.036) * 0.34;

  // Left & Right crystal pillar sconces
  if (u_sconceIntensity > 0.01) {
    float dPillarL = length(px - vec2(84.0, 118.0));
    float dPillarR = length(px - vec2(396.0, 118.0));
    float sconcePulse = 0.78 + 0.22 * sin(u_time * 3.8);
    col += u_runeColor * (exp(-dPillarL * 0.045) + exp(-dPillarR * 0.045)) * 0.28 * sconcePulse * u_sconceIntensity;
  }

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
  __name(compileShader, "compileShader");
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
  __name(linkProgram, "linkProgram");
  var WebGL2SpriteBatcher = class {
    static {
      __name(this, "WebGL2SpriteBatcher");
    }
    canvas = null;
    gl = null;
    ctx2d = null;
    backend = "canvas2d";
    layout = computeIntegerScale(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    // WebGL2 resources
    spriteProg = null;
    rampProg = null;
    fxProg = null;
    quadVbo = null;
    instanceVbo = null;
    spriteVao = null;
    fxVao = null;
    uSpriteRes = null;
    uSpriteTex = null;
    uRampRes = null;
    uRampTex = null;
    uRampShadow = null;
    uRampMid = null;
    uRampHighlight = null;
    singleInstanceData = new Float32Array(FLOATS_PER_INSTANCE);
    rampScratchCanvas = null;
    rampScratchCtx = null;
    // FX uniform locations
    fxUniforms = {};
    // CPU-side batch buffers
    alphaData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
    alphaCount = 0;
    addData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
    addCount = 0;
    itemData = new Float32Array(128 * FLOATS_PER_INSTANCE);
    itemCount = 0;
    // Canvas2D fallback command queue
    c2dAlphaQueue = [];
    c2dAddQueue = [];
    c2dItemQueue = [];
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
      const rampProg = linkProgram(gl, SPRITE_VS, RAMP_SPRITE_FS);
      const fxProg = linkProgram(gl, FX_VS, FX_FS);
      if (!spriteProg || !rampProg || !fxProg) {
        if (spriteProg) gl.deleteProgram(spriteProg);
        if (rampProg) gl.deleteProgram(rampProg);
        if (fxProg) gl.deleteProgram(fxProg);
        return false;
      }
      this.spriteProg = spriteProg;
      this.rampProg = rampProg;
      this.fxProg = fxProg;
      this.uSpriteRes = gl.getUniformLocation(spriteProg, "u_resolution");
      this.uSpriteTex = gl.getUniformLocation(spriteProg, "u_tex");
      this.uRampRes = gl.getUniformLocation(rampProg, "u_resolution");
      this.uRampTex = gl.getUniformLocation(rampProg, "u_tex");
      this.uRampShadow = gl.getUniformLocation(rampProg, "u_shadow");
      this.uRampMid = gl.getUniformLocation(rampProg, "u_mid");
      this.uRampHighlight = gl.getUniformLocation(rampProg, "u_highlight");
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
        "u_aoeRadius",
        "u_runeIntensity",
        "u_sconceIntensity",
        "u_runeColor",
        "u_primaryLightColor",
        "u_secondaryLightColor"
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
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 4, gl.FLOAT, false, stride, 48);
      gl.vertexAttribDivisor(4, 1);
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
      this.itemCount = 0;
      this.c2dAlphaQueue.length = 0;
      this.c2dAddQueue.length = 0;
      this.c2dItemQueue.length = 0;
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
    getActiveTexture() {
      return this.activeTexture;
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
      buf[base + 12] = 0;
      buf[base + 13] = 0.5;
      buf[base + 14] = 0.5;
      buf[base + 15] = 0;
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
    drawSingleQuadGl(tex, dx, dy, dw, dh, u0, v0, u1, v1, r, al, ramp, g = r, b = r, rot = 0, pivX = 0.5, pivY = 0.5, skewX = 0) {
      const gl = this.gl;
      const prog = ramp ? this.rampProg : this.spriteProg;
      if (!gl || !this.spriteVao || !this.instanceVbo || !prog) return;
      const d = this.singleInstanceData;
      d[0] = dx;
      d[1] = dy;
      d[2] = dw;
      d[3] = dh;
      d[4] = u0;
      d[5] = v0;
      d[6] = u1;
      d[7] = v1;
      d[8] = r;
      d[9] = g;
      d[10] = b;
      d[11] = al;
      d[12] = rot;
      d[13] = pivX;
      d[14] = pivY;
      d[15] = skewX;
      gl.useProgram(prog);
      gl.bindVertexArray(this.spriteVao);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(ramp ? this.uRampTex : this.uSpriteTex, 0);
      gl.uniform2f(ramp ? this.uRampRes : this.uSpriteRes, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      if (ramp) {
        gl.uniform3fv(this.uRampShadow, ramp.shadow);
        gl.uniform3fv(this.uRampMid, ramp.mid);
        gl.uniform3fv(this.uRampHighlight, ramp.highlight);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
      gl.bindVertexArray(null);
    }
    drawSingleQuad2d(src, sx, sy, sw, sh, dx, dy, dw, dh, al, flipX, skewX = 0) {
      const ctx = this.ctx2d;
      if (!ctx) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = al;
      if (Math.abs(skewX) > 1e-3 && dh > 0) {
        ctx.translate(dx, dy);
        ctx.transform(1, 0, -skewX / dh, 1, skewX, 0);
        if (flipX) {
          ctx.translate(dw, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
      } else if (flipX) {
        ctx.translate(dx + dw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
      } else {
        ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
      }
      ctx.restore();
    }
    drawPaperDollLayer(opts) {
      const m = opts.atlas.manifest;
      const f = m.frames[opts.frame];
      if (!f) return;
      this.flushAlpha();
      const dw = Math.round(f.w * (opts.scaleX ?? 1));
      const dh = Math.round(f.h * (opts.scaleY ?? 1));
      const dx = Math.round(opts.x - f.anchorX * dw);
      const dy = Math.round(opts.y - f.anchorY * dh);
      const fl = opts.flash ?? 1;
      const al = opts.alpha ?? 1;
      if (this.gl && opts.texture) {
        const iw = 1 / m.width, ih = 1 / m.height;
        this.drawSingleQuadGl(
          opts.texture,
          dx,
          dy,
          dw,
          dh,
          (opts.flipX ? f.x + f.w : f.x) * iw,
          f.y * ih,
          (opts.flipX ? f.x : f.x + f.w) * iw,
          (f.y + f.h) * ih,
          fl,
          al,
          opts.colorRamp
        );
        return;
      }
      if (this.ctx2d) {
        let src = opts.atlas.image, sx = f.x, sy = f.y;
        if (opts.colorRamp && typeof document !== "undefined") {
          const sc = this.rampScratchCanvas ?? (this.rampScratchCanvas = document.createElement("canvas"));
          if (sc.width !== f.w || sc.height !== f.h) {
            sc.width = f.w;
            sc.height = f.h;
          }
          const sctx = this.rampScratchCtx ?? (this.rampScratchCtx = sc.getContext("2d", { willReadFrequently: true }));
          if (sctx) {
            sctx.clearRect(0, 0, f.w, f.h);
            sctx.drawImage(opts.atlas.image, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
            const id = sctx.getImageData(0, 0, f.w, f.h), px = id.data;
            const { shadow: s, mid: md, highlight: h } = opts.colorRamp;
            for (let i = 0; i < px.length; i += 4) {
              if (px[i + 3] < 10) continue;
              const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
              if (l < 0.16) continue;
              const t2 = Math.max(0, Math.min(1, (l - 0.25) / 0.72));
              const a0 = t2 < 0.5 ? s : md, a1 = t2 < 0.5 ? md : h, u = t2 < 0.5 ? t2 * 2 : (t2 - 0.5) * 2;
              for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, Math.round((a0[c] + (a1[c] - a0[c]) * u) * 255));
            }
            sctx.putImageData(id, 0, 0);
            src = sc;
            sx = sy = 0;
          }
        }
        this.drawSingleQuad2d(src, sx, sy, f.w, f.h, dx, dy, dw, dh, al, opts.flipX);
      }
    }
    drawAvatarSprite(opts) {
      const { slot } = opts;
      this.flushAlpha();
      const dw = Math.max(1, Math.round(slot.w * (opts.scaleX ?? 1)));
      const dh = Math.max(1, Math.round(slot.h * (opts.scaleY ?? 1)));
      const dx = Math.round(opts.x - AVATAR_FOOT_ANCHOR_X / slot.w * dw);
      const dy = Math.round(opts.y - AVATAR_FOOT_ANCHOR_Y / slot.h * dh);
      const skewX = opts.skewX ?? 0;
      if (this.gl) {
        const tex = opts.atlas.syncWebGLTexture(this.gl);
        if (tex) {
          const fl = opts.flash ?? 1;
          this.drawSingleQuadGl(
            tex,
            dx,
            dy,
            dw,
            dh,
            opts.flipX ? slot.u1 : slot.u0,
            slot.v0,
            opts.flipX ? slot.u0 : slot.u1,
            slot.v1,
            fl,
            opts.alpha ?? 1,
            null,
            fl,
            fl,
            0,
            0.5,
            0.5,
            skewX
          );
        }
        return;
      }
      const surface = opts.atlas.getBackingCanvas();
      if (surface) this.drawSingleQuad2d(surface, slot.x, slot.y, slot.w, slot.h, dx, dy, dw, dh, opts.alpha ?? 1, opts.flipX, skewX);
    }
    drawMonsterSprite(opts) {
      const { slot } = opts;
      this.flushAlpha();
      const dw = Math.max(1, Math.round(slot.w * (opts.scaleX ?? 1)));
      const dh = Math.max(1, Math.round(slot.h * (opts.scaleY ?? 1)));
      const dx = Math.round(opts.x - MONSTER_FOOT_ANCHOR_X / slot.w * dw);
      const dy = Math.round(opts.y - MONSTER_FOOT_ANCHOR_Y / slot.h * dh);
      const cr = opts.r ?? 1;
      const cg = opts.g ?? 1;
      const cb = opts.b ?? 1;
      const ca = opts.a ?? 1;
      if (this.gl) {
        const tex = opts.atlas.syncWebGLTexture(this.gl);
        if (tex) {
          this.drawSingleQuadGl(
            tex,
            dx,
            dy,
            dw,
            dh,
            opts.flipX ? slot.u1 : slot.u0,
            slot.v0,
            opts.flipX ? slot.u0 : slot.u1,
            slot.v1,
            cr,
            ca,
            null,
            cg,
            cb
          );
        }
        return;
      }
      const surface = opts.atlas.getBackingCanvas();
      if (surface) this.drawSingleQuad2d(surface, slot.x, slot.y, slot.w, slot.h, dx, dy, dw, dh, ca, opts.flipX);
    }
    drawActionNodeSprite(opts) {
      this.drawMonsterSprite(opts);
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
     * Queues a dynamic 24x24 pixelized item sprite from `ItemPixelAtlas` for single-pass batched rendering.
     */
    drawItemSprite(opts) {
      if (this.backend === "canvas2d") {
        this.c2dItemQueue.push(opts);
        return;
      }
      if (this.itemCount >= 128) return;
      const { slot } = opts;
      const dw = Math.round(opts.w ?? slot.w);
      const dh = Math.round(opts.h ?? slot.h);
      const pivX = opts.pivotX ?? 0.5;
      const pivY = opts.pivotY ?? 0.5;
      const ax = opts.anchorX ?? pivX;
      const ay = opts.anchorY ?? pivY;
      const dx = Math.round(opts.x - ax * dw);
      const dy = Math.round(opts.y - ay * dh);
      let u0 = slot.u0;
      let u1 = slot.u1;
      if (opts.flipX) {
        u0 = slot.u1;
        u1 = slot.u0;
      }
      const base = this.itemCount * FLOATS_PER_INSTANCE;
      this.itemData[base] = dx;
      this.itemData[base + 1] = dy;
      this.itemData[base + 2] = dw;
      this.itemData[base + 3] = dh;
      this.itemData[base + 4] = u0;
      this.itemData[base + 5] = slot.v0;
      this.itemData[base + 6] = u1;
      this.itemData[base + 7] = slot.v1;
      this.itemData[base + 8] = opts.r ?? 1;
      this.itemData[base + 9] = opts.g ?? 1;
      this.itemData[base + 10] = opts.b ?? 1;
      this.itemData[base + 11] = opts.a ?? 1;
      this.itemData[base + 12] = opts.rotation ?? 0;
      this.itemData[base + 13] = pivX;
      this.itemData[base + 14] = pivY;
      this.itemData[base + 15] = 0;
      this.itemCount += 1;
    }
    /**
     * Flushes all queued dynamic item sprites in a single instanced WebGL2 draw call (or Canvas2D pass).
     */
    flushItems(itemAtlas) {
      if (!itemAtlas) {
        this.itemCount = 0;
        this.c2dItemQueue.length = 0;
        return;
      }
      if (this.gl) {
        if (this.itemCount <= 0) return;
        const itemTex = itemAtlas.syncWebGLTexture(this.gl);
        if (itemTex) {
          const prevTex = this.activeTexture;
          this.activeTexture = itemTex;
          this.flushWebGLBuffer(this.itemData, this.itemCount, false);
          this.activeTexture = prevTex;
        }
        this.itemCount = 0;
        return;
      }
      if (this.ctx2d && this.c2dItemQueue.length > 0) {
        const surface = itemAtlas.getBackingCanvas();
        if (surface) {
          const ctx = this.ctx2d;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          for (const opts of this.c2dItemQueue) {
            const { slot } = opts;
            const dw = Math.round(opts.w ?? slot.w);
            const dh = Math.round(opts.h ?? slot.h);
            const pivX = opts.pivotX ?? 0.5;
            const pivY = opts.pivotY ?? 0.5;
            const dx = Math.round(opts.x - (opts.anchorX ?? pivX) * dw);
            const dy = Math.round(opts.y - (opts.anchorY ?? pivY) * dh);
            const rot = opts.rotation ?? 0;
            ctx.globalAlpha = opts.a ?? 1;
            if (Math.abs(rot) > 1e-4 || opts.flipX) {
              ctx.save();
              ctx.translate(dx + pivX * dw, dy + pivY * dh);
              if (Math.abs(rot) > 1e-4) ctx.rotate(rot);
              ctx.translate(-pivX * dw, -pivY * dh);
              if (opts.flipX) {
                ctx.translate(dw, 0);
                ctx.scale(-1, 1);
              }
              ctx.drawImage(surface, slot.x, slot.y, slot.w, slot.h, 0, 0, dw, dh);
              ctx.restore();
            } else {
              ctx.drawImage(surface, slot.x, slot.y, slot.w, slot.h, dx, dy, dw, dh);
            }
          }
          ctx.restore();
        }
        this.c2dItemQueue.length = 0;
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
        gl.uniform1f(this.fxUniforms.u_runeIntensity, params.runeIntensity ?? 1);
        gl.uniform1f(this.fxUniforms.u_sconceIntensity, params.sconceIntensity ?? 1);
        const rc = params.runeColor ?? [0.24, 0.74, 1];
        const pc = params.primaryLightColor ?? [0.56, 0.24, 0.95];
        const sc = params.secondaryLightColor ?? [0.18, 0.75, 1];
        gl.uniform3f(this.fxUniforms.u_runeColor, rc[0], rc[1], rc[2]);
        gl.uniform3f(this.fxUniforms.u_primaryLightColor, pc[0], pc[1], pc[2]);
        gl.uniform3f(this.fxUniforms.u_secondaryLightColor, sc[0], sc[1], sc[2]);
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
        if (this.rampProg) gl.deleteProgram(this.rampProg);
        if (this.fxProg) gl.deleteProgram(this.fxProg);
        if (this.quadVbo) gl.deleteBuffer(this.quadVbo);
        if (this.instanceVbo) gl.deleteBuffer(this.instanceVbo);
        if (this.spriteVao) gl.deleteVertexArray(this.spriteVao);
        if (this.fxVao) gl.deleteVertexArray(this.fxVao);
      }
      this.spriteProg = null;
      this.rampProg = null;
      this.fxProg = null;
      this.rampScratchCanvas = null;
      this.rampScratchCtx = null;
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
      labelCn: "神圣牧场",
      accent: "#8ad4ff",
      nx: 98 / 640,
      ny: 210 / 360
    },
    {
      id: "foraging",
      labelEn: "Garden",
      labelCn: "星光花圃",
      accent: "#9ef58c",
      nx: 126 / 640,
      ny: 152 / 360
    },
    {
      id: "woodcutting",
      labelEn: "Grove",
      labelCn: "远古林地",
      accent: "#5be095",
      nx: 196 / 640,
      ny: 122 / 360
    },
    {
      id: "cheesesmithing",
      labelEn: "Forge",
      labelCn: "奶酪铁砧",
      accent: "#ffad5c",
      nx: 272 / 640,
      ny: 112 / 360
    },
    {
      id: "crafting",
      labelEn: "Bench",
      labelCn: "制作工台",
      accent: "#e6c27a",
      nx: 346 / 640,
      ny: 112 / 360
    },
    {
      id: "tailoring",
      labelEn: "Loom",
      labelCn: "缝纫纺车",
      accent: "#ff9ed2",
      nx: 420 / 640,
      ny: 118 / 360
    },
    {
      id: "cooking",
      labelEn: "Hearth",
      labelCn: "像素灶台",
      accent: "#ff8a5b",
      nx: 218 / 640,
      ny: 178 / 360
    },
    {
      id: "brewing",
      labelEn: "Tea Kiln",
      labelCn: "冲泡茶炉",
      accent: "#7ce8d0",
      nx: 258 / 640,
      ny: 242 / 360
    },
    {
      id: "alchemy",
      labelEn: "Cauldron",
      labelCn: "炼金坩埚",
      accent: "#b48cff",
      nx: 396 / 640,
      ny: 178 / 360
    },
    {
      id: "enhancing",
      labelEn: "Altar",
      labelCn: "强化祭坛",
      accent: "#7efce0",
      nx: 464 / 640,
      ny: 174 / 360
    },
    {
      id: "labyrinth",
      labelEn: "Labyrinth",
      labelCn: "迷宫石门",
      accent: "#c792ff",
      nx: 502 / 640,
      ny: 136 / 360
    },
    {
      id: "combat",
      labelEn: "Boss Arena",
      labelCn: "Boss 战阵",
      accent: "#ff6b9d",
      nx: 542 / 640,
      ny: 210 / 360
    },
    {
      id: "market",
      labelEn: "Market",
      labelCn: "银河交易所",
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
      labelEn: "Idle Camp",
      labelCn: "星光营地",
      accent: "#7ec8ff",
      nx: 314 / 640,
      ny: 198 / 360
    }
  };
  function getZoneLabel(zone, lang = getGameLang()) {
    const meta = ZONE_MAP[zone] ?? ZONE_MAP.idle;
    return lang === "zh" ? meta.labelCn : meta.labelEn;
  }
  __name(getZoneLabel, "getZoneLabel");

  // src/scenes/skilling-choreography.ts
  function drawLabyrinthRoomOverlay(batcher, elapsed, labyrinth, doubleBurstTimer = 0) {
    if (!labyrinth?.active || labyrinth.roomType !== "skilling") return;
    batcher.drawRect(0, 0, LOGICAL_WIDTH, 22, 0.04, 0.04, 0.08, 0.62);
    batcher.drawRect(0, LOGICAL_HEIGHT - 12, LOGICAL_WIDTH, 12, 0.04, 0.04, 0.08, 0.56);
    batcher.drawRect(0, 22, 18, LOGICAL_HEIGHT - 34, 0.05, 0.05, 0.09, 0.68);
    batcher.drawRect(LOGICAL_WIDTH - 18, 22, 18, LOGICAL_HEIGHT - 34, 0.05, 0.05, 0.09, 0.68);
    for (let sy = 36; sy < LOGICAL_HEIGHT - 24; sy += 24) {
      batcher.drawRect(2, sy, 14, 2, 0.14, 0.14, 0.22, 0.52);
      batcher.drawRect(LOGICAL_WIDTH - 16, sy + 10, 14, 2, 0.14, 0.14, 0.22, 0.52);
    }
    const flL = 0.72 + 0.28 * Math.sin(elapsed * 11.2);
    const flR = 0.72 + 0.28 * Math.cos(elapsed * 10.4 + 1.1);
    const drawTorch = /* @__PURE__ */ __name((tx, ty, fl, warm) => {
      batcher.drawRect(tx - 2, ty, 4, 14, 0.2, 0.16, 0.24, 0.96);
      batcher.drawRect(tx - 4, ty - 2, 8, 3, 0.36, 0.3, 0.42, 0.96);
      const fh = Math.round(6 + fl * 4);
      if (warm) {
        batcher.drawRect(tx - 8, ty - 14, 16, 15, 1, 0.48, 0.14, 0.28 * fl, true);
        batcher.drawRect(tx - 3, ty - fh - 1, 6, fh, 1, 0.56, 0.18, 0.96);
        batcher.drawRect(tx - 1, ty - fh + 1, 2, Math.max(2, fh - 3), 1, 0.92, 0.52, 1);
      } else {
        batcher.drawRect(tx - 8, ty - 14, 16, 15, 0.22, 0.8, 1, 0.28 * fl, true);
        batcher.drawRect(tx - 3, ty - fh - 1, 6, fh, 0.26, 0.86, 1, 0.96);
        batcher.drawRect(tx - 1, ty - fh + 1, 2, Math.max(2, fh - 3), 0.82, 0.98, 1, 1);
      }
    }, "drawTorch");
    drawTorch(26, 112, flL, true);
    drawTorch(LOGICAL_WIDTH - 26, 112, flR, false);
    const barW = 160;
    const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
    const barY = 30;
    const pct = Math.min(1, Math.max(0, labyrinth.roomProgress));
    const boost = doubleBurstTimer > 0 ? 1 : 0;
    batcher.drawRect(barX - 2, barY - 2, barW + 4, 9, 0.04, 0.04, 0.09, 0.92);
    batcher.drawRect(
      barX - 1,
      barY - 1,
      barW + 2,
      7,
      0.42 + boost * 0.58,
      0.58 + boost * 0.34,
      0.86 - boost * 0.48,
      1
    );
    batcher.drawRect(barX, barY, barW, 5, 0.1, 0.09, 0.16, 1);
    const fillW = Math.round(barW * pct);
    if (fillW > 0) {
      batcher.drawRect(
        barX,
        barY,
        fillW,
        5,
        boost > 0 ? 1 : 0.92,
        boost > 0 ? 0.86 : 0.68,
        boost > 0 ? 0.3 : 0.24,
        1
      );
      batcher.drawRect(barX, barY, fillW, 2, 1, 0.95, 0.62, 1);
    }
    if (doubleBurstTimer > 0) {
      const a = Math.min(1, doubleBurstTimer / 0.55);
      batcher.drawRect(barX - 6, barY - 6, barW + 12, 17, 1, 0.86, 0.28, 0.28 * a, true);
    }
  }
  __name(drawLabyrinthRoomOverlay, "drawLabyrinthRoomOverlay");
  function drawSkillingProgressBar(batcher, progress, pal) {
    const barW = 184;
    const barX = Math.floor((LOGICAL_WIDTH - barW) / 2);
    const barY = LOGICAL_HEIGHT - 22;
    batcher.drawRect(barX - 2, barY - 2, barW + 4, 10, 0.05, 0.05, 0.1, 0.92);
    batcher.drawRect(barX - 1, barY - 1, barW + 2, 8, pal.primary[0] * 0.7, pal.primary[1] * 0.7, pal.primary[2] * 0.7, 1);
    batcher.drawRect(barX, barY, barW, 6, 0.1, 0.09, 0.14, 1);
    const fillW = Math.round(barW * progress);
    if (fillW > 0) {
      batcher.drawRect(barX, barY, fillW, 6, pal.bar[0], pal.bar[1], pal.bar[2], 1);
      batcher.drawRect(barX, barY, fillW, 2, pal.barHighlight[0], pal.barHighlight[1], pal.barHighlight[2], 1);
    }
  }
  __name(drawSkillingProgressBar, "drawSkillingProgressBar");
  function drawSkillingShaderFx(batcher, time, cx, cy, bx, by, px, py, aura, hitFlash, pal, runeIntensity = 0, sconceIntensity = 0, weaponGlow = pal.secondary) {
    batcher.drawArenaShaderFx({
      time,
      arenaCenterX: cx,
      arenaCenterY: cy,
      bossX: bx,
      bossY: by,
      playerX: px,
      playerY: py,
      weaponGlowR: weaponGlow[0],
      weaponGlowG: weaponGlow[1],
      weaponGlowB: weaponGlow[2],
      bossAuraIntensity: aura,
      hitFlash,
      aoeActive: false,
      aoeProgress: 0,
      aoeKind: "ring",
      aoeCenterX: cx,
      aoeCenterY: cy,
      aoeRadius: 48,
      runeIntensity,
      sconceIntensity,
      runeColor: pal.primary,
      primaryLightColor: pal.primary,
      secondaryLightColor: pal.secondary
    });
  }
  __name(drawSkillingShaderFx, "drawSkillingShaderFx");
  var mkPal = /* @__PURE__ */ __name((p, s, b, bh, t2) => Object.freeze({ primary: p, secondary: s, bar: b, barHighlight: bh, tint: t2 }), "mkPal");
  var MATERIAL_TIER_PALETTES = Object.freeze({
    standard: mkPal([1, 0.745, 0.42], [1, 0.965, 0.878], [0.92, 0.66, 0.32], [1, 0.965, 0.878], [1, 0.94, 0.84]),
    verdant: mkPal([0.133, 0.773, 0.545], [0.831, 1, 0.933], [0.133, 0.773, 0.545], [0.831, 1, 0.933], [0.46, 0.96, 0.74]),
    azure: mkPal([0.169, 0.584, 1], [0.847, 0.941, 1], [0.169, 0.584, 1], [0.847, 0.941, 1], [0.54, 0.86, 1]),
    burble: mkPal([0.494, 0.247, 0.839], [0.89, 0.831, 1], [0.494, 0.247, 0.839], [0.89, 0.831, 1], [0.72, 0.54, 0.98]),
    crimson: mkPal([0.851, 0.22, 0.282], [1, 0.831, 0.855], [0.851, 0.22, 0.282], [1, 0.831, 0.855], [0.98, 0.48, 0.54]),
    arcane: mkPal([0.608, 0.365, 0.898], [0.784, 0.714, 1], [0.608, 0.365, 0.898], [0.784, 0.714, 1], [0.76, 0.62, 1]),
    rainbow: mkPal([1, 0.42, 0.839], [0.392, 0.957, 1], [0.92, 0.44, 0.88], [0.392, 0.957, 1], [1, 0.84, 1]),
    holy: mkPal([1, 0.616, 0.11], [1, 0.957, 0.831], [1, 0.616, 0.11], [1, 0.957, 0.831], [1, 0.86, 0.52]),
    eternal: mkPal([0.306, 0.424, 0.949], [1, 0.847, 0.4], [0.306, 0.424, 0.949], [1, 0.847, 0.4], [0.58, 0.7, 1])
  });
  var ALCHEMY_COINIFY = mkPal([1, 0.84, 0.26], [1, 0.96, 0.64], [0.94, 0.74, 0.22], [1, 0.96, 0.68], [1, 0.9, 0.48]);
  var ALCHEMY_DECOMPOSE = mkPal([0.74, 0.36, 1], [0.94, 0.66, 1], [0.64, 0.3, 0.94], [0.92, 0.76, 1], [0.84, 0.58, 1]);
  function resolveSkillingPalette(tier, elapsed, fallback, alchemyMode) {
    if (alchemyMode === "coinify") return ALCHEMY_COINIFY;
    if (alchemyMode === "decompose") return ALCHEMY_DECOMPOSE;
    if (alchemyMode === "transmute") return MATERIAL_TIER_PALETTES.verdant;
    if (tier === "standard") return fallback;
    if (tier === "rainbow") {
      const r = 0.62 + 0.38 * Math.sin(elapsed * 3.4);
      const g = 0.62 + 0.38 * Math.sin(elapsed * 3.4 + 2.094);
      const b = 0.62 + 0.38 * Math.sin(elapsed * 3.4 + 4.188);
      return {
        primary: [r, g, b],
        secondary: [Math.min(1, r + 0.25), Math.min(1, g + 0.25), Math.min(1, b + 0.25)],
        bar: [r * 0.92, g * 0.92, b * 0.92],
        barHighlight: [1, 0.96, 0.84],
        tint: [Math.min(1, r + 0.2), Math.min(1, g + 0.2), Math.min(1, b + 0.2)]
      };
    }
    return MATERIAL_TIER_PALETTES[tier];
  }
  __name(resolveSkillingPalette, "resolveSkillingPalette");
  var CHOREOGRAPHY_BY_ZONE = {
    brewing: "pour_stir",
    alchemy: "pour_stir",
    cooking: "toss_cook",
    tailoring: "weave_stitch",
    crafting: "carve_craft",
    enhancing: "channel_cast",
    woodcutting: "strike_forge",
    combat: "strike_forge",
    milking: "strike_forge",
    foraging: "strike_forge"
  };
  function resolveSkillChoreography(zone, opts) {
    if (zone === "cheesesmithing") return opts?.isCheesePress ? "press_cheese" : "strike_forge";
    return CHOREOGRAPHY_BY_ZONE[zone] ?? "idle";
  }
  __name(resolveSkillChoreography, "resolveSkillChoreography");
  var mkPose = /* @__PURE__ */ __name((choreography, frameIndex, bodyOffsetX, toolOffsetX, toolOffsetY, offHandOffsetX = 0, offHandOffsetY = 0, allowPropShake = false, allowImpactSparks = false) => ({
    choreography,
    frameIndex,
    capeLagFrame: (frameIndex + 3) % 4,
    bodyOffsetX,
    bodyOffsetY: 0,
    toolOffsetX,
    toolOffsetY,
    offHandOffsetX,
    offHandOffsetY,
    allowPropShake,
    allowImpactSparks
  }), "mkPose");
  function sampleChoreographyPose(choreography, elapsed, cycle, isActing) {
    if (!isActing || choreography === "idle") {
      const bf = Math.floor(elapsed * 2.2) % 2 === 0 ? 0 : 1;
      return mkPose("idle", bf, 0, 0, Math.round(Math.sin(elapsed * 2.4)));
    }
    const f = cycle.frameIndex;
    switch (choreography) {
      case "pour_stir": {
        const pf = Math.sin(elapsed * 2.6) > 0.15 ? 2 : 3;
        return mkPose(choreography, pf, 1, Math.round(Math.sin(elapsed * 3) * 4) + 3, Math.round(Math.sin(elapsed * 6) * 2) - 2, 0, Math.round(Math.cos(elapsed * 3)));
      }
      case "toss_cook": {
        const fl = Math.max(0, Math.sin(elapsed * 5.2));
        const cf = fl > 0.55 ? 1 : fl > 0.1 ? 2 : 3;
        return mkPose(choreography, cf, fl > 0.55 ? 1 : 0, Math.round(Math.cos(elapsed * 5.2) * 2) + 2, -Math.round(fl * 7), 0, -Math.round(fl * 2));
      }
      case "weave_stitch": {
        const o = Math.sin(elapsed * 5.8);
        const wf = o > 0.35 ? 2 : o < -0.35 ? 0 : 3;
        return mkPose(choreography, wf, Math.round(o), Math.round(o * 6) + 2, Math.round(Math.cos(elapsed * 2.9) * 2) - 1, Math.round(-o * 2));
      }
      case "carve_craft": {
        const s = Math.sin(elapsed * 5.4);
        const kf = s > 0.25 ? 2 : s < -0.4 ? 1 : 3;
        return mkPose(choreography, kf, s > 0.25 ? 2 : 0, Math.round(s * 5) + 2, Math.round(s * 3), 1, 0, true, true);
      }
      case "press_cheese": {
        const p = Math.sin(elapsed * 3);
        const qf = p > 0.2 ? 2 : p < -0.3 ? 1 : 0;
        return mkPose(choreography, qf, p > 0.2 ? 1 : 0, 2, Math.round(p * 4), 0, Math.round(p * 2));
      }
      case "channel_cast": {
        const p = Math.sin(elapsed * 4.2);
        return mkPose(choreography, p > 0 ? 1 : 3, 0, 3, -6 + Math.round(p * 2), -1, -4 + Math.round(Math.cos(elapsed * 4.2) * 2));
      }
      default:
        return mkPose("strike_forge", f, cycle.lungeX, f === 1 ? -3 : f === 2 ? 6 : f === 3 ? 4 : 1, f === 1 ? -7 : f === 2 ? 3 : f === 3 ? 2 : 0, f === 2 ? -1 : 0, f === 1 ? -1 : 0, true, true);
    }
  }
  __name(sampleChoreographyPose, "sampleChoreographyPose");
  function computeActionCycle(progress, elapsed, completionTimer, isActive) {
    if (!isActive) return { stage: "idle", frameIndex: 0, lungeX: 0, isImpactFrame: false, impactBucket: -1 };
    if (completionTimer > 0.24) return { stage: "impact", frameIndex: 2, lungeX: 4, isImpactFrame: true, impactBucket: 99 };
    if (completionTimer > 0) return { stage: "collect", frameIndex: 3, lungeX: 1, isImpactFrame: false, impactBucket: -1 };
    const p = Math.min(1, Math.max(0, progress));
    const phase = elapsed * 1.8;
    const bucket = Math.floor(phase);
    const frac = phase - bucket;
    const rhythmicFrame = frac < 0.24 ? 0 : frac < 0.48 ? 1 : frac < 0.74 ? 2 : 3;
    const rhythmicLunge = rhythmicFrame === 2 ? 3 : rhythmicFrame === 1 ? -1 : 0;
    if (p < 0.2) {
      const f = elapsed > 0 ? rhythmicFrame : p < 0.1 ? 0 : 1;
      return {
        stage: "windup",
        frameIndex: f,
        lungeX: elapsed > 0 ? rhythmicLunge : f === 1 ? -1 : 0,
        isImpactFrame: elapsed > 0 && f === 2,
        impactBucket: elapsed > 0 && f === 2 ? bucket : -1
      };
    }
    if (p >= 0.92) {
      const f = elapsed > 0 ? rhythmicFrame : 2;
      return {
        stage: "impact",
        frameIndex: f,
        lungeX: elapsed > 0 ? rhythmicLunge : 3,
        isImpactFrame: f === 2,
        impactBucket: f === 2 ? elapsed > 0 ? bucket : 98 : -1
      };
    }
    return {
      stage: "work",
      frameIndex: rhythmicFrame,
      lungeX: rhythmicLunge,
      isImpactFrame: rhythmicFrame === 2,
      impactBucket: rhythmicFrame === 2 ? bucket : -1
    };
  }
  __name(computeActionCycle, "computeActionCycle");
  function drawWorkstationItem(batcher, itemAtlas, itemHrid, opts) {
    if (!itemAtlas || !itemHrid) return false;
    const slot = itemAtlas.requestItem(itemHrid);
    if (!slot) return false;
    const sz = opts.size ?? 20;
    const grounded = opts.grounded ?? false;
    const bob = grounded ? opts.isImpact ? -1 : 0 : Math.round(Math.sin(opts.elapsed * 3.6) * 1.5) + (opts.isImpact ? -2 : 0);
    const cx = Math.round(opts.x);
    const cy = Math.round(opts.y + bob);
    const boost = opts.flashBoost ?? 1;
    const charge = Math.min(1, Math.max(0, opts.progress));
    const glow = opts.glowColor ?? slot.palette.highlight;
    if (grounded) {
      batcher.drawRect(
        cx - Math.floor(sz * 0.42),
        Math.round(opts.y + Math.floor(sz * 0.36)),
        Math.max(8, Math.round(sz * 0.84)),
        3,
        0.06,
        0.05,
        0.1,
        0.42
      );
    }
    if (charge > 0.04 || boost > 1.05) {
      const baseGlow = grounded ? 0.08 : 0.14;
      const a = Math.min(grounded ? 0.34 : 0.55, baseGlow + charge * (grounded ? 0.18 : 0.28) + (boost - 1) * 0.38);
      batcher.drawRect(cx - Math.floor(sz / 2) - 2, cy - Math.floor(sz / 2) - 2, sz + 4, sz + 4, glow[0], glow[1], glow[2], a, true);
    }
    batcher.drawItemSprite({
      slot,
      x: cx,
      y: cy,
      w: sz,
      h: sz,
      r: boost,
      g: boost,
      b: boost
    });
    return true;
  }
  __name(drawWorkstationItem, "drawWorkstationItem");
  var SkillingJuiceController = class {
    static {
      __name(this, "SkillingJuiceController");
    }
    completionTimer = 0;
    propRecoilTimer = 0;
    propFlashTimer = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    doubleBurstTimer = 0;
    burstKind = "spark";
    burstTimer = 0;
    burstDuration = 0.42;
    lastImpactBucket = -1;
    displayProgress = 0;
    targetProgress = 0;
    durationSec = 0;
    progressActive = false;
    hasSyncedProgress = false;
    popups = [];
    particles = [];
    reset() {
      this.completionTimer = this.propRecoilTimer = this.propFlashTimer = this.shakeTimer = this.shakeIntensity = this.burstTimer = this.doubleBurstTimer = 0;
      this.lastImpactBucket = -1;
      this.displayProgress = 0;
      this.targetProgress = 0;
      this.durationSec = 0;
      this.progressActive = false;
      this.hasSyncedProgress = false;
      this.popups.length = 0;
      this.particles.length = 0;
    }
    syncProgress(targetProgress, durationSec, isActive) {
      const clamped = Math.min(0.999, Math.max(0, Number.isFinite(targetProgress) ? targetProgress : 0));
      this.progressActive = isActive;
      this.durationSec = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
      if (!isActive) {
        this.displayProgress = 0;
        this.targetProgress = 0;
        this.hasSyncedProgress = false;
        return;
      }
      if (!this.hasSyncedProgress || clamped < this.targetProgress - 0.35 || Math.abs(clamped - this.displayProgress) > 0.45) {
        this.displayProgress = clamped;
        this.hasSyncedProgress = true;
      }
      this.targetProgress = clamped;
    }
    getDisplayProgress() {
      return this.displayProgress;
    }
    getPopupCount() {
      return this.popups.length;
    }
    getParticleCount() {
      return this.particles.length;
    }
    getPopups() {
      return this.popups;
    }
    addParticle(p, cap = 44) {
      this.particles.push(p);
      if (this.particles.length > cap) this.particles.splice(0, this.particles.length - cap);
    }
    spawnRadialParticles(cx, cy, count, primaryFrame, altFrame, cap = 44) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count;
        const spd = 22 + i * 17 % 36;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0,
          maxLife: 0.45 + i % 3 * 0.14,
          frame: i % 2 === 0 ? primaryFrame : altFrame
        });
      }
      if (this.particles.length > cap) this.particles.splice(0, this.particles.length - cap);
    }
    update(dt, vyDamp = 1) {
      this.completionTimer = Math.max(0, this.completionTimer - dt);
      this.propRecoilTimer = Math.max(0, this.propRecoilTimer - dt);
      this.propFlashTimer = Math.max(0, this.propFlashTimer - dt);
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      this.burstTimer = Math.max(0, this.burstTimer - dt);
      this.doubleBurstTimer = Math.max(0, this.doubleBurstTimer - dt);
      if (this.progressActive) {
        if (this.durationSec > 0) {
          this.displayProgress = (this.displayProgress + dt / this.durationSec) % 1;
          const delta = this.targetProgress - this.displayProgress;
          if (Math.abs(delta) < 0.35) {
            this.displayProgress = Math.min(0.999, Math.max(0, this.displayProgress + delta * Math.min(1, dt * 4)));
          }
        } else {
          this.displayProgress += (this.targetProgress - this.displayProgress) * Math.min(1, dt * 10);
        }
      } else {
        this.displayProgress = 0;
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.life += dt;
        p.y -= 16 * dt;
        if (p.life >= p.maxLife) this.popups.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (vyDamp !== 1) p.vy *= vyDamp;
        }
      }
    }
    renderParticles(batcher, tint, sx = 0, sy = 0) {
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        const isSteam = p.frame === "steam_puff";
        const scale = isSteam ? 1.1 : 1.45;
        batcher.drawSprite({
          frame: p.frame,
          x: Math.round(p.x + sx),
          y: Math.round(p.y + sy),
          scaleX: scale,
          scaleY: scale,
          r: isSteam ? 1 : Math.min(1, tint[0] * 1.15),
          g: isSteam ? 1 : Math.min(1, tint[1] * 1.15),
          b: isSteam ? 1 : Math.min(1, tint[2] * 1.15),
          a: isSteam ? alpha : Math.min(1, alpha * 1.15),
          additive: !isSteam
        });
      }
    }
    observeCycleImpact(cycle) {
      if (cycle.isImpactFrame && cycle.impactBucket >= 0 && cycle.impactBucket !== this.lastImpactBucket) {
        this.lastImpactBucket = cycle.impactBucket;
        this.propRecoilTimer = Math.max(this.propRecoilTimer, 0.14);
        this.propFlashTimer = Math.max(this.propFlashTimer, 0.1);
        return true;
      }
      if (!cycle.isImpactFrame && cycle.stage === "windup") this.lastImpactBucket = -1;
      return false;
    }
    triggerCompletion(opts) {
      this.completionTimer = 0.56;
      this.propRecoilTimer = 0.22;
      this.propFlashTimer = 0.18;
      let label = opts.yieldLabel;
      let color = opts.color;
      if (opts.enhancingOutcome === "success") {
        this.burstKind = "celestial";
        this.burstDuration = this.burstTimer = 0.58;
        label = opts.enhancingLevel != null ? `+${opts.enhancingLevel}!` : "+1!";
        color = [1, 0.9, 0.34];
      } else if (opts.enhancingOutcome === "fail") {
        this.burstKind = "crack";
        this.burstDuration = this.burstTimer = 0.52;
        this.shakeTimer = 0.28;
        this.shakeIntensity = 2;
        label = "FAIL";
        color = [0.94, 0.42, 0.98];
      } else {
        this.burstKind = "spark";
        this.burstDuration = this.burstTimer = 0.44;
        label ||= opts.maxCount > 0 && opts.currentCount > 0 ? `${opts.currentCount}/${opts.maxCount}` : "+1";
      }
      let safeY = Math.max(66, Math.min(118, opts.anchorY));
      for (const e of this.popups) {
        if (Math.abs(e.y - safeY) < 12) safeY = Math.max(62, e.y - 12);
      }
      this.popups.push({
        text: label.toUpperCase(),
        x: Math.max(76, Math.min(404, opts.anchorX)),
        y: safeY,
        life: 0,
        maxLife: 1.05,
        color,
        itemHrid: opts.itemHrid ?? null
      });
      if (this.popups.length > 5) this.popups.shift();
    }
    triggerDoubleProgress(anchorX, anchorY) {
      this.doubleBurstTimer = 0.65;
      this.completionTimer = Math.max(this.completionTimer, 0.5);
      this.propFlashTimer = Math.max(this.propFlashTimer, 0.22);
      this.burstKind = "spark";
      this.burstDuration = this.burstTimer = 0.52;
      this.popups.push({
        text: "+2!",
        x: Math.max(76, Math.min(404, anchorX)),
        y: Math.max(54, Math.min(112, anchorY)),
        life: 0,
        maxLife: 1.15,
        color: [1, 0.9, 0.3]
      });
      if (this.popups.length > 5) this.popups.shift();
    }
    getPropShakeX(elapsed) {
      return this.propRecoilTimer > 0 ? Math.round(Math.sin(elapsed * 64) * 2) : 0;
    }
    getPropFlashBoost() {
      return this.propFlashTimer > 0 ? 1 + this.propFlashTimer / 0.18 * 0.38 : 1;
    }
    getScreenShake(elapsed) {
      return this.shakeTimer > 0 && this.shakeIntensity > 0 ? [Math.round(Math.sin(elapsed * 78) * this.shakeIntensity), Math.round(Math.cos(elapsed * 62) * this.shakeIntensity * 0.5)] : [0, 0];
    }
    renderBurst(batcher, cx, cy, tint, extras) {
      if (this.burstTimer <= 0) return;
      const idx = Math.floor(Math.min(0.999, Math.max(0, 1 - this.burstTimer / this.burstDuration)) * 4);
      const isSpark = this.burstKind === "spark";
      const s = this.burstKind === "celestial" ? 1.9 : 1.8;
      batcher.drawSprite({
        frame: `burst_${this.burstKind}_${idx}`,
        x: Math.round(cx),
        y: Math.round(cy),
        scaleX: s,
        scaleY: s,
        r: isSpark ? Math.min(1, tint[0] * 1.15) : 1,
        g: isSpark ? Math.min(1, tint[1] * 1.15) : 1,
        b: isSpark ? Math.min(1, tint[2] * 1.15) : 1,
        a: 1,
        additive: true
      });
      void extras;
    }
    renderPopups(batcher, itemAtlas) {
      for (const p of this.popups) {
        const alpha = Math.min(1, Math.max(0, 1 - Math.max(0, p.life - 0.55) / (p.maxLife - 0.55)));
        const glyphs = [...p.text].filter((ch) => /[0-9+\-!/CRITKMFAL]/.test(ch));
        let gx = Math.round(p.x - glyphs.length * 7 / 2);
        const gy = Math.round(p.y);
        if (p.itemHrid && itemAtlas) {
          const slot = itemAtlas.requestItem(p.itemHrid);
          if (slot) {
            batcher.drawItemSprite({
              slot,
              x: gx - 10,
              y: gy + 3,
              w: 16,
              h: 16,
              a: alpha
            });
          }
        }
        for (const ch of glyphs) {
          batcher.drawSprite({ frame: `glyph_${ch}`, x: gx, y: gy, r: p.color[0], g: p.color[1], b: p.color[2], a: alpha });
          gx += 7;
        }
      }
    }
  };

  // src/scenes/paper-doll.ts
  var PAPER_DOLL_LAYER_ORDER = Object.freeze([
    "back",
    "base_body",
    "legs",
    "feet",
    "body",
    "hands",
    "head",
    "hand_items"
  ]);
  var WEAPON_MOUNT_TABLE = Object.freeze({
    sword: Object.freeze({
      category: "sword",
      flipX: false,
      pivotX: 0.24,
      pivotY: 0.78,
      baseAngle: -0.22,
      windupAngle: -0.78,
      strikeAngle: 0.92,
      followAngle: 0.36,
      size: 20,
      vfxOffsetX: 6,
      vfxOffsetY: -6
    }),
    dagger: Object.freeze({
      category: "dagger",
      flipX: false,
      pivotX: 0.26,
      pivotY: 0.76,
      baseAngle: 0.14,
      windupAngle: -0.52,
      strikeAngle: 0.74,
      followAngle: 0.28,
      size: 16,
      vfxOffsetX: 5,
      vfxOffsetY: -3
    }),
    axe: Object.freeze({
      category: "axe",
      flipX: false,
      pivotX: 0.26,
      pivotY: 0.8,
      baseAngle: -0.18,
      windupAngle: -0.96,
      strikeAngle: 1.08,
      followAngle: 0.44,
      size: 20,
      vfxOffsetX: 6,
      vfxOffsetY: -7
    }),
    mace: Object.freeze({
      category: "mace",
      flipX: false,
      pivotX: 0.26,
      pivotY: 0.8,
      baseAngle: -0.16,
      windupAngle: -0.92,
      strikeAngle: 1.04,
      followAngle: 0.42,
      size: 20,
      vfxOffsetX: 6,
      vfxOffsetY: -7
    }),
    spear: Object.freeze({
      category: "spear",
      flipX: false,
      pivotX: 0.3,
      pivotY: 0.74,
      baseAngle: 0.32,
      windupAngle: -0.26,
      strikeAngle: 0.62,
      followAngle: 0.22,
      size: 22,
      vfxOffsetX: 9,
      vfxOffsetY: -4
    }),
    bow: Object.freeze({
      category: "bow",
      flipX: false,
      pivotX: 0.46,
      pivotY: 0.52,
      baseAngle: 0.06,
      windupAngle: -0.2,
      strikeAngle: 0.14,
      followAngle: 0.06,
      size: 20,
      vfxOffsetX: 4,
      vfxOffsetY: -2
    }),
    crossbow: Object.freeze({
      category: "crossbow",
      flipX: false,
      pivotX: 0.34,
      pivotY: 0.62,
      baseAngle: 0.02,
      windupAngle: -0.12,
      strikeAngle: 0.1,
      followAngle: 0.04,
      size: 18,
      vfxOffsetX: 5,
      vfxOffsetY: -2
    }),
    staff: Object.freeze({
      category: "staff",
      flipX: false,
      pivotX: 0.32,
      pivotY: 0.76,
      baseAngle: -0.14,
      windupAngle: -0.44,
      strikeAngle: 0.46,
      followAngle: 0.16,
      size: 22,
      vfxOffsetX: 6,
      vfxOffsetY: -9
    }),
    wand: Object.freeze({
      category: "wand",
      flipX: false,
      pivotX: 0.24,
      pivotY: 0.78,
      baseAngle: -0.1,
      windupAngle: -0.4,
      strikeAngle: 0.52,
      followAngle: 0.18,
      size: 17,
      vfxOffsetX: 6,
      vfxOffsetY: -6
    }),
    tool: Object.freeze({
      category: "tool",
      flipX: false,
      pivotX: 0.3,
      pivotY: 0.76,
      baseAngle: -0.12,
      windupAngle: -0.64,
      strikeAngle: 0.72,
      followAngle: 0.24,
      size: 18,
      vfxOffsetX: 5,
      vfxOffsetY: -5
    })
  });
  var COSMETIC_HAND_SOCKETS = Object.freeze([
    Object.freeze({ frontHandX: 14, frontHandY: -14, backHandX: -13, backHandY: -14, backQuiverX: -10, backQuiverY: -24, shieldX: 12, shieldY: -13, tomeX: -15, tomeY: -22 }),
    Object.freeze({ frontHandX: 11, frontHandY: -19, backHandX: -14, backHandY: -16, backQuiverX: -11, backQuiverY: -25, shieldX: 10, shieldY: -15, tomeX: -16, tomeY: -24 }),
    Object.freeze({ frontHandX: 17, frontHandY: -13, backHandX: -11, backHandY: -15, backQuiverX: -9, backQuiverY: -23, shieldX: 14, shieldY: -12, tomeX: -13, tomeY: -21 }),
    Object.freeze({ frontHandX: 15, frontHandY: -12, backHandX: -12, backHandY: -14, backQuiverX: -10, backQuiverY: -24, shieldX: 13, shieldY: -13, tomeX: -14, tomeY: -22 })
  ]);
  var PAPER_DOLL_FRAME_KINEMATICS = Object.freeze([
    Object.freeze({ headDx: 0, headDy: 0, frontHandX: 8, frontHandY: -18, backHandX: -9, backHandY: -18 }),
    Object.freeze({ headDx: -1, headDy: -1, frontHandX: 5, frontHandY: -25, backHandX: -10, backHandY: -20 }),
    Object.freeze({ headDx: 2, headDy: 1, frontHandX: 12, frontHandY: -17, backHandX: -7, backHandY: -19 }),
    Object.freeze({ headDx: 1, headDy: 0, frontHandX: 10, frontHandY: -16, backHandX: -8, backHandY: -18 })
  ]);
  var VISIBLE_WEARABLE_SLOTS = Object.freeze([
    "back",
    "head",
    "body",
    "legs",
    "hands",
    "feet",
    "main_hand",
    "off_hand"
  ]);
  function clamp012(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  __name(clamp012, "clamp01");
  function computeThreeStopColorRamp(palette) {
    const [pr, pg, pb] = palette.primary;
    const shadow = Object.freeze([
      clamp012(pr * 0.44),
      clamp012(pg * 0.48 + 0.01),
      clamp012(pb * 0.62 + 0.06)
    ]);
    const mid = Object.freeze([clamp012(pr), clamp012(pg), clamp012(pb)]);
    const highlight = Object.freeze([
      clamp012(Math.max(palette.highlight[0], pr * 0.74 + 0.28)),
      clamp012(Math.max(palette.highlight[1], pg * 0.74 + 0.24)),
      clamp012(Math.min(1, pb * 0.68 + 0.16))
    ]);
    return Object.freeze({ shadow, mid, highlight });
  }
  __name(computeThreeStopColorRamp, "computeThreeStopColorRamp");
  function resolveEnhancementAuraTier(level) {
    const n = typeof level === "number" && Number.isFinite(level) ? Math.floor(level) : 0;
    if (n >= 16) return "prismatic";
    if (n >= 12) return "golden";
    if (n >= 7) return "azure";
    return "none";
  }
  __name(resolveEnhancementAuraTier, "resolveEnhancementAuraTier");
  function resolveWeaponEnhancementTier(level) {
    const n = typeof level === "number" && Number.isFinite(level) ? Math.floor(level) : 0;
    if (n >= 18) return "flames";
    if (n >= 15) return "wisps";
    if (n >= 12) return "sparks";
    if (n >= 10) return "glow";
    return "none";
  }
  __name(resolveWeaponEnhancementTier, "resolveWeaponEnhancementTier");
  function classifyWeaponCategory(itemHrid) {
    const slug = (normalizeItemSlug(itemHrid) ?? "").toLowerCase();
    if (!slug) return "tool";
    if (/crossbow/.test(slug)) return "crossbow";
    if (/(?:longbow|shortbow|recurve|bow)(?:$|_)/.test(slug)) return "bow";
    if (/(?:staff|stave|quarterstaff|trident|scepter)/.test(slug)) return "staff";
    if (/(?:wand|rod)(?:$|_)/.test(slug)) return "wand";
    if (/(?:spear|lance|halberd|pike|glaive|polearm|harpoon)/.test(slug)) return "spear";
    if (/(?:dagger|dirk|knife|stiletto|kris|shiv)/.test(slug)) return "dagger";
    if (/(?:greataxe|battleaxe|hatchet|cleaver|axe)(?:$|_)/.test(slug)) return "axe";
    if (/(?:warhammer|morningstar|hammer|mace|maul|flail|club)(?:$|_)/.test(slug)) return "mace";
    if (/(?:greatsword|claymore|scimitar|katana|rapier|sabre|saber|cutlass|sword|blade)/.test(slug)) return "sword";
    return "tool";
  }
  __name(classifyWeaponCategory, "classifyWeaponCategory");
  function classifyOffHandMode(itemHrid) {
    const slug = (normalizeItemSlug(itemHrid) ?? "").toLowerCase();
    if (/quiver/.test(slug)) return "back_quiver";
    if (/(?:shield|buckler|aegis|bulwark|ward|targe|kite)/.test(slug)) return "shield";
    if (/(?:tome|codex|orb|relic|book|grimoire|spellbook|chronicle|lantern|focus)/.test(slug)) return "floating_tome";
    return "offhand_blade";
  }
  __name(classifyOffHandMode, "classifyOffHandMode");
  function computeAvatarBattleLean(opts) {
    const dir = opts.dir ?? 1;
    if (!opts.isCombat) {
      if (!opts.isActing) return 0;
      if (opts.frameIndex === 1) return -1 * dir;
      if (opts.frameIndex === 2) return 2 * dir;
      return 0;
    }
    if (opts.isHurt) return -3 * dir;
    if (opts.isActing) {
      if (opts.frameIndex === 1) return -2 * dir;
      if (opts.frameIndex === 2) return 4 * dir;
      if (opts.frameIndex === 3) return 2 * dir;
    }
    return 2 * dir;
  }
  __name(computeAvatarBattleLean, "computeAvatarBattleLean");
  function inferHeadArchetype(itemHrid) {
    const slug = normalizeItemSlug(itemHrid) ?? "";
    if (!slug) return "hat";
    if (/(?:chef|cook|baker|toque)/.test(slug)) return "chef";
    if (/(?:crown|tiara|circlet|diadem|halo)/.test(slug)) return "crown";
    if (/(?:hood|cowl|cloak|shroud|veil|bandana)/.test(slug)) return "hood";
    if (/(?:helm|helmet|plate|visage|greathelm|coif|mask|knight)/.test(slug)) return "helm";
    return "hat";
  }
  __name(inferHeadArchetype, "inferHeadArchetype");
  function inferTorsoArchetype(itemHrid) {
    const slug = normalizeItemSlug(itemHrid) ?? "";
    if (!slug) return "plate";
    if (/(?:robe|vestment|silk|linen|cotton|mage|wizard|sorcerer|arcane|priest|apron|tunic|cloak|shirt)/.test(slug)) {
      return "robe";
    }
    return "plate";
  }
  __name(inferTorsoArchetype, "inferTorsoArchetype");
  function buildPaperDollLayers(equipment, activeToolHrid) {
    const s = equipment?.slots ?? {};
    const hand = activeToolHrid ? { itemHrid: activeToolHrid, enhancementLevel: findSlotEnhancement(s, activeToolHrid) } : s.main_hand;
    const byId = {
      back: s.back,
      legs: s.legs,
      feet: s.feet,
      body: s.body,
      hands: s.hands,
      head: s.head,
      hand_items: hand ?? s.off_hand
    };
    return PAPER_DOLL_LAYER_ORDER.map((id, zIndex) => {
      const e = byId[id];
      return Object.freeze({ id, zIndex, itemHrid: e?.itemHrid ?? null, enhancementLevel: e?.enhancementLevel ?? 0 });
    });
  }
  __name(buildPaperDollLayers, "buildPaperDollLayers");
  function findSlotEnhancement(slots, itemHrid) {
    for (const entry of Object.values(slots)) {
      if (entry && entry.itemHrid === itemHrid) return entry.enhancementLevel;
    }
    return 0;
  }
  __name(findSlotEnhancement, "findSlotEnhancement");
  function hasPaperDollEquipment(equipment, activeToolHrid) {
    if (activeToolHrid) return true;
    if (!equipment?.slots) return false;
    for (const slotId of VISIBLE_WEARABLE_SLOTS) {
      if (equipment.slots[slotId]?.itemHrid) return true;
    }
    return false;
  }
  __name(hasPaperDollEquipment, "hasPaperDollEquipment");
  var FALLBACK_PALETTES = [
    [/celestial|starlight|eternal|astral|cosmic/, [0.36, 0.56, 0.98]],
    [/holy|radiant|sun|gold|solar|paladin/, [0.96, 0.78, 0.3]],
    [/crimson|infernal|ruby|red|flame|fire|dragon/, [0.84, 0.26, 0.3]],
    [/burble|purple|arcane|void|shadow|amethyst/, [0.56, 0.34, 0.88]],
    [/azure|frost|ice|sapphire|aqua|cobalt/, [0.24, 0.62, 0.96]],
    [/verdant|emerald|nature|jade|forest|bamboo/, [0.22, 0.76, 0.48]],
    [/chef|linen|cotton|silk|white|milk/, [0.9, 0.92, 0.96]],
    [/leather|beast|hide|brown|wood|oak|birch/, [0.58, 0.38, 0.24]]
  ];
  function fallbackPaletteForSlug(itemHrid, defaultPrimary) {
    const s = (normalizeItemSlug(itemHrid) ?? "").toLowerCase();
    let p = defaultPrimary;
    for (const [re, rgb] of FALLBACK_PALETTES) {
      if (re.test(s)) {
        p = rgb;
        break;
      }
    }
    return {
      primary: p,
      highlight: [Math.min(1, p[0] * 0.7 + 0.3), Math.min(1, p[1] * 0.7 + 0.3), Math.min(1, p[2] * 0.7 + 0.3)],
      shadow: [p[0] * 0.52, p[1] * 0.52, p[2] * 0.52]
    };
  }
  __name(fallbackPaletteForSlug, "fallbackPaletteForSlug");
  function resolvePalette(itemHrid, itemAtlas, defaultPrimary) {
    if (itemHrid && itemAtlas) {
      const extracted = itemAtlas.getItemPalette(itemHrid);
      if (extracted) return extracted;
    }
    return fallbackPaletteForSlug(itemHrid, defaultPrimary);
  }
  __name(resolvePalette, "resolvePalette");
  function renderPaperDollHero(batcher, opts) {
    const { equipment, itemAtlas, activeToolHrid } = opts;
    const cosmeticSlot = opts.appearanceMode === "cosmetic" && opts.avatarAtlas && Boolean(opts.avatarHrid || opts.avatarOutfitHrid) ? opts.avatarAtlas.requestAvatar(opts.avatarHrid, opts.avatarOutfitHrid) : null;
    const useCosmetic = Boolean(cosmeticSlot && typeof batcher.drawAvatarSprite === "function");
    if (!useCosmetic && !hasPaperDollEquipment(equipment, activeToolHrid)) {
      return false;
    }
    const slots = equipment?.slots ?? {};
    const t2 = opts.elapsed;
    const flash = opts.flash ?? 1;
    const alpha = opts.alpha ?? 1;
    const sy = opts.scaleY ?? 1;
    const dir = opts.flipX ? -1 : 1;
    const acting = Boolean(opts.isActing);
    const swing = opts.swingPhase ?? 0;
    const choreography = opts.choreography ?? (acting ? "strike_forge" : "idle");
    const synthCycle = computeActionCycle(swing, t2, 0, acting);
    const pose = sampleChoreographyPose(choreography, t2, synthCycle, acting);
    const frameIdx = opts.frameIndex ?? pose.frameIndex;
    const capeIdx = pose.capeLagFrame;
    const kin = PAPER_DOLL_FRAME_KINEMATICS[frameIdx];
    const px = Math.round(opts.x + dir * (opts.choreography ? pose.bodyOffsetX : 0));
    const py = Math.round(opts.y + pose.bodyOffsetY);
    if (useCosmetic && cosmeticSlot && opts.avatarAtlas) {
      let csx = 1;
      let csy = sy;
      let lunge = 0;
      if (acting) {
        if (frameIdx === 1) {
          csx = 1.07;
          csy = sy * 0.93;
          lunge = -dir;
        } else if (frameIdx === 2) {
          csx = 0.94;
          csy = sy * 1.07;
          lunge = dir * 2;
        } else if (frameIdx === 3) {
          csx = 1.02;
          csy = sy * 0.98;
          lunge = dir;
        }
      } else {
        const b = Math.sin(t2 * 3.4);
        csx = 1 - 0.02 * b;
        csy = sy * (1 + 0.025 * b);
      }
      const skewX = computeAvatarBattleLean({
        isCombat: Boolean(opts.combatLean),
        isActing: acting,
        frameIndex: frameIdx,
        isHurt: Boolean(opts.isHurt || flash > 1.25),
        dir: dir === -1 ? -1 : 1
      });
      renderBackHandLayer(batcher, opts, px + lunge, py, sy, dir, flash, alpha, frameIdx, pose, true);
      batcher.drawAvatarSprite({
        atlas: opts.avatarAtlas,
        slot: cosmeticSlot,
        x: px + lunge,
        y: py,
        scaleX: csx,
        scaleY: csy,
        flipX: opts.flipX,
        skewX,
        flash,
        alpha
      });
      renderFrontHandLayer(batcher, opts, px + lunge, py, sy, dir, flash, alpha, frameIdx, pose, true);
    } else {
      const pdBinding = opts.paperDollAtlas ?? null;
      const hasHiBitAtlas = Boolean(pdBinding?.atlas?.manifest?.frames?.hero_base_f0) && typeof batcher.drawPaperDollLayer === "function";
      const layers = buildPaperDollLayers(equipment, activeToolHrid);
      if (hasHiBitAtlas && pdBinding) {
        const draw = /* @__PURE__ */ __name((frame, colorRamp, ox = 0, oy = 0) => {
          batcher.drawPaperDollLayer({
            atlas: pdBinding.atlas,
            texture: pdBinding.texture,
            frame,
            x: px + dir * ox,
            y: py + Math.round(oy * sy),
            scaleY: sy,
            flipX: opts.flipX,
            flash,
            alpha,
            colorRamp
          });
        }, "draw");
        const rampOf = /* @__PURE__ */ __name((hrid, def) => computeThreeStopColorRamp(resolvePalette(hrid, itemAtlas, def)), "rampOf");
        for (const layer of layers) {
          if (layer.id === "back") {
            if (slots.back?.itemHrid) draw(`layer_cape_f${capeIdx}`, rampOf(slots.back.itemHrid, [0.58, 0.24, 0.34]));
            renderBackHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
          } else if (layer.id === "base_body") draw(`hero_base_f${frameIdx}`, null);
          else if (layer.id === "legs") draw(`layer_legs_f${frameIdx}`, rampOf(slots.legs?.itemHrid, [0.28, 0.34, 0.5]));
          else if (layer.id === "feet") draw(`layer_feet_f${frameIdx}`, rampOf(slots.feet?.itemHrid, [0.42, 0.28, 0.2]));
          else if (layer.id === "body") draw(`layer_torso_${inferTorsoArchetype(slots.body?.itemHrid)}_f${frameIdx}`, rampOf(slots.body?.itemHrid, [0.34, 0.48, 0.76]));
          else if (layer.id === "hands") draw(`layer_hands_f${frameIdx}`, rampOf(slots.hands?.itemHrid, [0.48, 0.44, 0.58]));
          else if (layer.id === "head" && slots.head?.itemHrid) draw(`layer_head_${inferHeadArchetype(slots.head.itemHrid)}`, rampOf(slots.head.itemHrid, [0.42, 0.52, 0.78]), kin.headDx, kin.headDy);
          else if (layer.id === "hand_items") renderFrontHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
        }
      } else {
        renderLoadingFallback(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose);
      }
    }
    const toolEnh = activeToolHrid ? findSlotEnhancement(slots, activeToolHrid) : 0;
    const bestEnh = Math.max(
      toolEnh,
      equipment?.weaponEnhancement ?? 0,
      equipment?.maxEnhancement ?? 0
    );
    const auraTier = resolveEnhancementAuraTier(bestEnh);
    if (auraTier !== "none") {
      drawEnhancementAura(batcher, px, py - Math.round(24 * sy), t2, auraTier, alpha);
    }
    return true;
  }
  __name(renderPaperDollHero, "renderPaperDollHero");
  function resolveSocketFrame(useCosmetic, frameIdx) {
    if (useCosmetic) return COSMETIC_HAND_SOCKETS[frameIdx];
    const k = PAPER_DOLL_FRAME_KINEMATICS[frameIdx];
    return {
      frontHandX: k.frontHandX + 4,
      frontHandY: k.frontHandY - 2,
      backHandX: k.backHandX - 3,
      backHandY: k.backHandY,
      backQuiverX: k.backHandX - 1,
      backQuiverY: k.backHandY - 8,
      shieldX: k.frontHandX - 1,
      shieldY: k.frontHandY + 2,
      tomeX: k.backHandX - 5,
      tomeY: k.backHandY - 7
    };
  }
  __name(resolveSocketFrame, "resolveSocketFrame");
  function renderBackHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, useCosmetic) {
    const { equipment, itemAtlas, activeToolHrid } = opts;
    if (!itemAtlas || activeToolHrid) return false;
    const offHrid = equipment?.slots?.off_hand?.itemHrid;
    if (!offHrid) return false;
    const mode = classifyOffHandMode(offHrid);
    if (mode !== "back_quiver" && mode !== "offhand_blade") return false;
    const slot = itemAtlas.requestItem(offHrid);
    if (!slot) return false;
    const sock = resolveSocketFrame(useCosmetic, frameIdx);
    if (mode === "back_quiver") {
      batcher.drawItemSprite({
        slot,
        x: px + dir * sock.backQuiverX,
        y: py + Math.round(sock.backQuiverY * sy),
        w: 16,
        h: 16,
        flipX: opts.flipX,
        rotation: dir * -0.34,
        pivotX: 0.5,
        pivotY: 0.5,
        r: flash,
        g: flash,
        b: flash,
        a: alpha
      });
    } else {
      const swingOff = opts.isActing ? frameIdx === 1 ? -0.38 : frameIdx === 2 ? 0.52 : 0.16 : 0;
      const baseFlip = Boolean(opts.flipX);
      batcher.drawItemSprite({
        slot,
        x: px + dir * (sock.backHandX + pose.offHandOffsetX),
        y: py + Math.round((sock.backHandY + pose.offHandOffsetY) * sy),
        w: 15,
        h: 15,
        flipX: baseFlip,
        rotation: dir * (0.28 + swingOff),
        pivotX: baseFlip ? 0.74 : 0.26,
        pivotY: 0.76,
        r: flash,
        g: flash,
        b: flash,
        a: alpha
      });
    }
    batcher.flushItems?.(itemAtlas);
    return true;
  }
  __name(renderBackHandLayer, "renderBackHandLayer");
  function renderFrontHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, useCosmetic) {
    const { equipment, itemAtlas, activeToolHrid } = opts;
    if (!itemAtlas) return false;
    const slots = equipment?.slots ?? {};
    const sock = resolveSocketFrame(useCosmetic, frameIdx);
    const t2 = opts.elapsed;
    const bannerMode = Boolean(opts.bannerMode);
    let drewAny = false;
    const mainHrid = activeToolHrid ?? slots.main_hand?.itemHrid;
    if (mainHrid) {
      const mainSlot = itemAtlas.requestItem(mainHrid);
      if (mainSlot) {
        const cat = classifyWeaponCategory(mainHrid);
        const spec = WEAPON_MOUNT_TABLE[cat];
        const wx = px + dir * (sock.frontHandX + pose.toolOffsetX);
        const wy = py + Math.round((sock.frontHandY + pose.toolOffsetY) * sy);
        const swingAngle = opts.isActing ? frameIdx === 1 ? spec.windupAngle : frameIdx === 2 ? spec.strikeAngle : frameIdx === 3 ? spec.followAngle : 0 : Math.sin(t2 * 2.6) * 0.05;
        const rotation = dir * (spec.baseAngle + swingAngle);
        const effFlipX = opts.flipX ? !spec.flipX : spec.flipX;
        const effPivotX = effFlipX ? 1 - spec.pivotX : spec.pivotX;
        const realWeaponEnh = opts.weaponEnhancementOverride !== void 0 ? opts.weaponEnhancementOverride : activeToolHrid ? findSlotEnhancement(slots, activeToolHrid) : slots.main_hand?.enhancementLevel ?? equipment?.weaponEnhancement ?? 0;
        const weaponTier = resolveWeaponEnhancementTier(realWeaponEnh);
        if (weaponTier !== "none") {
          drawWeaponEnhancementVfx(
            batcher,
            wx + dir * spec.vfxOffsetX,
            wy + Math.round(spec.vfxOffsetY * sy),
            t2,
            weaponTier,
            alpha,
            bannerMode
          );
          batcher.flushAdditive?.();
        }
        batcher.drawItemSprite({
          slot: mainSlot,
          x: wx,
          y: wy,
          w: spec.size,
          h: spec.size,
          flipX: effFlipX,
          rotation,
          pivotX: effPivotX,
          pivotY: spec.pivotY,
          r: flash,
          g: flash,
          b: flash,
          a: alpha
        });
        drewAny = true;
      }
    }
    if (!activeToolHrid && slots.off_hand?.itemHrid) {
      const offHrid = slots.off_hand.itemHrid;
      const mode = classifyOffHandMode(offHrid);
      if (mode === "shield" || mode === "floating_tome") {
        const offSlot = itemAtlas.requestItem(offHrid);
        if (offSlot) {
          if (mode === "shield") {
            const guardTilt = opts.isActing && frameIdx === 1 ? -0.14 : 0.06;
            batcher.drawItemSprite({
              slot: offSlot,
              x: px + dir * sock.shieldX,
              y: py + Math.round(sock.shieldY * sy),
              w: 16,
              h: 16,
              flipX: opts.flipX,
              rotation: dir * guardTilt,
              pivotX: 0.5,
              pivotY: 0.5,
              r: flash,
              g: flash,
              b: flash,
              a: alpha
            });
          } else {
            const hoverY = Math.round(Math.sin(t2 * 3.2) * 2);
            const tx = px + dir * sock.tomeX;
            const ty = py + Math.round((sock.tomeY + hoverY) * sy);
            const glowA = (0.34 + 0.16 * Math.sin(t2 * 4.4)) * alpha * (bannerMode ? 0.6 : 1);
            batcher.drawRect(tx - 6, ty - 6, 12, 12, 0.42, 0.72, 1, glowA, true);
            batcher.drawRect(tx - 3, ty - 3, 6, 6, 0.78, 0.92, 1, glowA * 1.1, true);
            batcher.flushAdditive?.();
            batcher.drawItemSprite({
              slot: offSlot,
              x: tx,
              y: ty,
              w: 15,
              h: 15,
              flipX: opts.flipX,
              rotation: Math.sin(t2 * 2.1) * 0.08,
              pivotX: 0.5,
              pivotY: 0.5,
              r: flash,
              g: flash,
              b: flash,
              a: alpha
            });
          }
          drewAny = true;
        }
      }
    }
    if (drewAny) {
      batcher.flushItems?.(itemAtlas);
    }
    return drewAny;
  }
  __name(renderFrontHandLayer, "renderFrontHandLayer");
  function drawWeaponEnhancementVfx(batcher, wx, wy, t2, tier, alpha, bannerMode = false) {
    const atten = bannerMode ? 0.6 : 1;
    const pulse = 0.68 + 0.32 * Math.sin(t2 * 5.2);
    const cx = Math.round(wx);
    const cy = Math.round(wy);
    const glowR = tier === "flames" ? 1 : tier === "wisps" ? 0.56 : tier === "sparks" ? 1 : 0.48;
    const glowG = tier === "flames" ? 0.64 : tier === "wisps" ? 0.84 : tier === "sparks" ? 0.78 : 0.82;
    const glowB = tier === "flames" ? 0.24 : tier === "wisps" ? 1 : tier === "sparks" ? 0.32 : 1;
    const haloSz = tier === "flames" ? 14 : tier === "wisps" ? 12 : 10;
    const haloHalf = haloSz >> 1;
    batcher.drawRect(
      cx - haloHalf,
      cy - haloHalf,
      haloSz,
      haloSz,
      glowR,
      glowG,
      glowB,
      0.26 * pulse * alpha * atten,
      true
    );
    batcher.drawRect(cx - 3, cy - 3, 6, 6, 1, 0.96, 0.88, 0.34 * pulse * alpha * atten, true);
    if (tier === "glow") return;
    const sparkCount = bannerMode ? 3 : 5;
    for (let i = 0; i < sparkCount; i++) {
      const phase = (t2 * 1.45 + i * 0.23) % 1;
      const ox = Math.round(Math.sin(t2 * 4.1 + i * 2.1) * 5 + (i - 2) * 2);
      const oy = Math.round(3 - phase * 14);
      const sa = Math.sin(phase * Math.PI) * 0.85 * alpha * atten;
      const isWarm = tier === "flames" || i % 2 === 0;
      batcher.drawRect(
        cx + ox,
        cy + oy,
        2,
        2,
        isWarm ? 1 : 0.56,
        isWarm ? 0.76 : 0.9,
        isWarm ? 0.24 : 1,
        sa,
        true
      );
    }
    if (tier === "sparks") return;
    const wispCount = bannerMode ? 2 : 4;
    for (let i = 0; i < wispCount; i++) {
      const ang = t2 * 4.2 + i * Math.PI * 2 / wispCount;
      const ox = Math.round(Math.cos(ang) * 8);
      const oy = Math.round(Math.sin(ang) * 6 - 1);
      const wa = (0.62 + 0.38 * Math.sin(t2 * 7 + i * 1.7)) * alpha * atten;
      const wr = tier === "flames" ? 1 : 0.54 + 0.42 * Math.sin(t2 * 3.5 + i);
      const wg = tier === "flames" ? 0.82 : 0.78 + 0.2 * Math.cos(t2 * 3.5 + i);
      const wb = tier === "flames" ? 0.34 : 1;
      batcher.drawRect(cx + ox - 1, cy + oy - 1, 3, 3, wr, wg, wb, wa, true);
    }
    if (tier === "wisps") return;
    const flameCount = bannerMode ? 3 : 5;
    for (let i = 0; i < flameCount; i++) {
      const phase = (t2 * 2.2 + i * 0.19) % 1;
      const fx = cx + Math.round((i - (flameCount - 1) * 0.5) * 3 + Math.sin(t2 * 8.5 + i) * 1.5);
      const fy = cy + Math.round(2 - phase * 13);
      const fh = Math.max(2, Math.round((1 - phase) * 6));
      const fa = (1 - phase * 0.8) * 0.92 * alpha * atten;
      const isPrismatic = i % 2 === 1;
      batcher.drawRect(
        fx - 1,
        fy - fh,
        3,
        fh,
        isPrismatic ? 0.92 : 1,
        isPrismatic ? 0.52 : 0.54,
        isPrismatic ? 0.96 : 0.14,
        fa,
        true
      );
      batcher.drawRect(fx, fy - Math.max(1, fh - 2), 1, Math.max(1, fh - 2), 1, 0.96, 0.62, fa, true);
    }
  }
  __name(drawWeaponEnhancementVfx, "drawWeaponEnhancementVfx");
  function renderLoadingFallback(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose) {
    renderBackHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
    const body = resolvePalette(opts.equipment?.slots?.body?.itemHrid, opts.itemAtlas, [0.34, 0.48, 0.72]).primary;
    const o = [0.06, 0.075, 0.13];
    const boxes = [
      [-6, -40, 12, 12, o],
      [-5, -39, 10, 10, [0.95, 0.8, 0.66]],
      [-7, -28, 14, 15, o],
      [-6, -27, 12, 13, body],
      [-6, -13, 5, 11, o],
      [1, -13, 5, 11, o]
    ];
    for (const [ox, oy, w, h, c] of boxes) {
      batcher.drawRect(dir === 1 ? px + ox : px - ox - w, py + Math.round(oy * sy), w, Math.max(1, Math.round(h * sy)), c[0] * flash, c[1] * flash, c[2] * flash, alpha, false);
    }
    renderFrontHandLayer(batcher, opts, px, py, sy, dir, flash, alpha, frameIdx, pose, false);
  }
  __name(renderLoadingFallback, "renderLoadingFallback");
  function drawEnhancementAura(batcher, cx, cy, t2, tier, alpha) {
    const n = tier === "prismatic" ? 7 : tier === "golden" ? 5 : 4;
    const spd = tier === "prismatic" ? 3.2 : 2.2;
    const rx = tier === "prismatic" ? 18 : 15;
    const ry = tier === "prismatic" ? 22 : 18;
    for (let i = 0; i < n; i++) {
      const a = t2 * spd + i * Math.PI * 2 / n;
      const tw = (0.55 + 0.45 * Math.sin(t2 * 7 + i * 2.1)) * alpha * 0.9;
      const [r, g, b] = tier === "azure" ? i % 2 ? [0.68, 0.44, 1] : [0.38, 0.76, 1] : tier === "golden" ? i % 2 ? [1, 0.38, 0.28] : [1, 0.84, 0.26] : [0.62 + 0.38 * Math.sin(t2 * 4.2 + i * 1.1), 0.62 + 0.38 * Math.sin(t2 * 4.2 + i * 1.1 + 2.094), 0.62 + 0.38 * Math.sin(t2 * 4.2 + i * 1.1 + 4.188)];
      const sz = tier === "prismatic" && i % 2 === 0 ? 3 : 2;
      batcher.drawRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), sz, sz, r, g, b, tw, true);
    }
  }
  __name(drawEnhancementAura, "drawEnhancementAura");

  // src/scenes/arcane-sanctuary.ts
  var ARCANE_VARIANTS = Object.freeze({
    enhancing: {
      zone: "enhancing",
      centerProp: "altar_enhancing",
      centerPropY: 204,
      heroToolPrefix: "hero_enhancing",
      runeColor: [0.76, 0.44, 1],
      primaryLight: [0.98, 0.76, 0.28],
      secondaryLight: [0.68, 0.36, 1],
      sparkFrame: "spark_gold",
      secondarySparkFrame: "spark_violet",
      barColor: [0.66, 0.38, 0.96],
      barHighlight: [1, 0.84, 0.36],
      completionGlyph: "1"
    },
    alchemy: {
      zone: "alchemy",
      centerProp: "cauldron_alchemy",
      centerPropY: 204,
      heroToolPrefix: "hero_alchemy",
      runeColor: [0.24, 0.88, 0.58],
      primaryLight: [0.22, 0.92, 0.56],
      secondaryLight: [0.96, 0.62, 0.24],
      sparkFrame: "spark_emerald",
      secondarySparkFrame: "bubble_emerald",
      barColor: [0.18, 0.76, 0.48],
      barHighlight: [0.62, 1, 0.78],
      completionGlyph: "1"
    },
    labyrinth: {
      zone: "labyrinth",
      centerProp: "portal_labyrinth",
      centerPropY: 198,
      runeColor: [0.28, 0.74, 1],
      primaryLight: [0.46, 0.32, 0.98],
      secondaryLight: [0.24, 0.84, 1],
      sparkFrame: "spark_cyan",
      secondarySparkFrame: "spark_violet",
      barColor: [0.34, 0.62, 0.98],
      barHighlight: [0.74, 0.92, 1],
      completionGlyph: "1"
    }
  });
  var ArcaneSanctuaryScene = class {
    static {
      __name(this, "ArcaneSanctuaryScene");
    }
    atlasId = "arcane-sanctuary";
    variant;
    elapsed = 0;
    lastCompletionCount = 0;
    lastDoubleProgressSeq = 0;
    ambientTimer = 0;
    juice = new SkillingJuiceController();
    constructor(zone) {
      this.variant = ARCANE_VARIANTS[zone];
    }
    getZone() {
      return this.variant.zone;
    }
    getParticleCount() {
      return this.juice.getParticleCount();
    }
    getPopupCount() {
      return this.juice.getPopupCount();
    }
    enter(state) {
      this.elapsed = 0;
      this.ambientTimer = 0;
      this.lastCompletionCount = state.completionCount;
      this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      this.juice.reset();
      const active = state.zone !== "idle" && (state.progress > 1e-3 || Boolean(state.actionHrid));
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
      if (this.variant.zone === "labyrinth" && state.labyrinth?.roomType === "treasure") {
        this.juice.triggerCompletion({
          anchorX: 240,
          anchorY: 88,
          yieldLabel: "+1!",
          currentCount: 1,
          maxCount: 1,
          enhancingOutcome: "success",
          color: [1, 0.9, 0.34]
        });
        this.juice.spawnRadialParticles(240, 148, 28, "spark_gold", "spark_cyan", 48);
      }
    }
    exit() {
      this.juice.reset();
    }
    getFallbackPalette() {
      const v = this.variant;
      return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.runeColor };
    }
    onStateUpdate(state) {
      const sk = state.skilling;
      const active = state.zone !== "idle" && (state.progress > 1e-3 || this.juice.completionTimer > 0 || Boolean(state.actionHrid));
      this.juice.syncProgress(state.progress, sk?.durationSec ?? 0, active);
      const outcome = sk?.enhancingOutcome ?? "none";
      const outcomeFired = this.variant.zone === "enhancing" && outcome !== "none";
      if (state.completionCount > this.lastCompletionCount || outcomeFired) {
        this.lastCompletionCount = state.completionCount;
        const pal = resolveSkillingPalette(
          sk?.tierPalette ?? "standard",
          this.elapsed,
          this.getFallbackPalette(),
          this.variant.zone === "alchemy" ? sk?.alchemyMode : null
        );
        this.juice.triggerCompletion({
          anchorX: 240,
          anchorY: 96,
          yieldLabel: sk?.recentYieldLabel ?? null,
          currentCount: sk?.currentCount ?? state.currentCount ?? 0,
          maxCount: sk?.maxCount ?? state.maxCount ?? 0,
          enhancingOutcome: this.variant.zone === "enhancing" ? outcome : "none",
          enhancingLevel: sk?.enhancingLevel ?? null,
          color: pal.barHighlight,
          itemHrid: sk?.targetItemHrid ?? null
        });
        this.juice.spawnRadialParticles(240, 144, outcome === "success" ? 20 : 16, this.variant.sparkFrame, this.variant.secondarySparkFrame, 48);
      } else if (state.completionCount < this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
      }
      const dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      if (dblSeq > this.lastDoubleProgressSeq) {
        this.lastDoubleProgressSeq = dblSeq;
        this.juice.triggerDoubleProgress(240, 82);
        this.juice.spawnRadialParticles(240, 148, 24, "spark_gold", this.variant.sparkFrame, 48);
      }
    }
    update(dtSec) {
      const dt = Math.min(0.05, Math.max(0, dtSec));
      this.elapsed += dt;
      this.juice.update(dt, 0.98);
      this.ambientTimer += dt;
      if (this.ambientTimer >= 0.24) {
        this.ambientTimer = 0;
        const seed = Math.floor(this.elapsed * 13);
        this.juice.addParticle({
          x: 240 + seed * 37 % 44 - 22,
          y: this.variant.zone === "alchemy" ? 166 : 156,
          vx: (seed % 7 - 3) * 3,
          vy: -18 - seed % 14,
          life: 0,
          maxLife: 0.95,
          frame: this.variant.zone === "alchemy" ? "bubble_emerald" : this.variant.sparkFrame
        }, 48);
      }
    }
    render(batcher, _atlas, state, _secondary, extras, options) {
      const t2 = this.elapsed;
      const v = this.variant;
      const rawProgress = Math.min(1, Math.max(0, state.progress));
      const channeling = rawProgress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && Boolean(state.actionHrid);
      this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, channeling);
      const progress = this.juice.getDisplayProgress();
      const pulse = 0.65 + 0.35 * Math.sin(t2 * 3.2);
      const pal = resolveSkillingPalette(
        state.skilling?.tierPalette ?? "standard",
        t2,
        this.getFallbackPalette(),
        v.zone === "alchemy" ? state.skilling?.alchemyMode : null
      );
      const cycle = computeActionCycle(progress, t2, this.juice.completionTimer, channeling);
      if (this.juice.observeCycleImpact(cycle)) {
        this.juice.spawnRadialParticles(240, 148, 10, v.sparkFrame, v.secondarySparkFrame, 48);
      }
      const [sx, sy] = this.juice.getScreenShake(t2);
      batcher.drawSprite({ frame: "backdrop_sanctum", x: sx, y: sy });
      batcher.drawSprite({ frame: "sanctum_floor", x: 240 + sx, y: 202 + sy });
      batcher.flushAlpha();
      batcher.drawSprite({
        frame: "sanctum_rune_ring",
        x: 240 + sx,
        y: 200 + sy,
        r: pal.primary[0],
        g: pal.primary[1],
        b: pal.primary[2],
        a: 0.45 + 0.25 * Math.sin(t2 * 2.6) + this.juice.completionTimer * 0.4,
        additive: true
      });
      batcher.flushAdditive();
      const heroX = 178 + sx;
      const heroY = 208 + sy;
      drawSkillingShaderFx(
        batcher,
        t2,
        240 + sx,
        202 + sy,
        240 + sx,
        148 + sy,
        heroX + 12,
        heroY - 26,
        1.05 + progress * 0.45 + this.juice.completionTimer * 0.85,
        this.juice.propFlashTimer * 1.6,
        pal,
        1,
        v.zone === "labyrinth" ? 1.15 : 0.75
      );
      const torchFrame = Math.floor(t2 * 6) % 2 === 0 ? "torch_blue_0" : "torch_blue_1";
      if (v.zone === "alchemy") {
        batcher.drawSprite({ frame: "shelf_potions", x: 86 + sx, y: 184 + sy });
        batcher.drawSprite({ frame: "shelf_potions", x: 394 + sx, y: 184 + sy, flipX: true });
      } else {
        batcher.drawSprite({ frame: torchFrame, x: 96 + sx, y: 192 + sy });
        batcher.drawSprite({ frame: torchFrame, x: 384 + sx, y: 192 + sy, flipX: true });
      }
      batcher.drawSprite({ frame: "hero_shadow", x: heroX + 2, y: heroY + 2 });
      batcher.drawSprite({ frame: "hero_shadow", x: 240 + sx, y: 206 + sy, scaleX: 2, scaleY: 1 });
      const isTreasureRoom = v.zone === "labyrinth" && state.labyrinth?.roomType === "treasure";
      const isDescendRoom = v.zone === "labyrinth" && (state.labyrinth?.roomType === "descend" || state.labyrinth?.roomType === "portal");
      const propShakeX = this.juice.getPropShakeX(t2);
      const flashBoost = this.juice.getPropFlashBoost();
      if (isTreasureRoom) {
        const cx = 240 + sx + propShakeX;
        const cy = 200 + sy;
        batcher.drawRect(cx - 44, cy - 8, 88, 12, 0.14, 0.14, 0.22, 0.96);
        batcher.drawRect(cx - 36, cy - 14, 72, 7, 0.22, 0.22, 0.34, 0.96);
        batcher.drawRect(cx - 36, cy - 14, 72, 2, 0.96, 0.8, 0.3, 0.85);
        batcher.drawRect(cx - 24, cy - 36, 48, 22, 0.42, 0.22, 0.1, 1);
        batcher.drawRect(cx - 24, cy - 36, 48, 3, 0.98, 0.82, 0.28, 1);
        batcher.drawRect(cx - 24, cy - 17, 48, 3, 0.98, 0.82, 0.28, 1);
        batcher.drawRect(cx - 24, cy - 36, 3, 22, 0.98, 0.82, 0.28, 1);
        batcher.drawRect(cx + 21, cy - 36, 3, 22, 0.98, 0.82, 0.28, 1);
        batcher.drawRect(cx - 24, cy - 52, 48, 12, 0.34, 0.17, 0.08, 1);
        batcher.drawRect(cx - 24, cy - 52, 48, 3, 0.98, 0.84, 0.34, 1);
        batcher.drawRect(cx - 20, cy - 41, 40, 7, 1, 0.9, 0.4, 0.95);
        batcher.drawRect(cx - 4, cy - 34, 8, 9, 1, 0.86, 0.32, 1);
        batcher.drawRect(cx - 2, cy - 32, 4, 4, 0.34, 0.98, 0.92, 1);
        const pillarPulse = 0.72 + 0.28 * Math.sin(t2 * 5.2);
        batcher.drawRect(cx - 22, cy - 140, 44, 108, 1, 0.84, 0.26, 0.18 * pillarPulse, true);
        batcher.drawRect(cx - 10, cy - 148, 20, 114, 1, 0.94, 0.54, 0.28 * pillarPulse, true);
        for (let i = 0; i < 8; i++) {
          const lx = cx - 34 + (i * 19 + Math.floor(t2 * 14)) % 68;
          const ly = cy - 118 + (i * 23 + Math.floor(t2 * 36)) % 88;
          batcher.drawRect(lx, ly, 3, 3, 1, 0.92, 0.36, 0.92, true);
        }
      } else {
        batcher.drawSprite({
          frame: v.centerProp,
          x: 240 + sx + propShakeX,
          y: v.centerPropY + sy,
          r: flashBoost,
          g: flashBoost,
          b: flashBoost
        });
        if (isDescendRoom) {
          const cx = 240 + sx;
          const cy = 204 + sy;
          for (let step = 0; step < 4; step++) {
            const sw = 62 - step * 12;
            const syStep = cy - 6 + step * 4;
            batcher.drawRect(cx - Math.floor(sw / 2), syStep, sw, 3, 0.12 + step * 0.04, 0.2 + step * 0.08, 0.34 + step * 0.1, 0.92);
          }
          const swirl = 0.65 + 0.35 * Math.sin(t2 * 4.4);
          batcher.drawRect(cx - 26, cy - 2, 52, 8, 0.2, 0.82, 1, 0.32 * swirl, true);
          batcher.drawRect(cx - 14, cy, 28, 4, 0.68, 0.98, 1, 0.62 * swirl, true);
        }
      }
      const itemAtlas = options?.itemAtlas ?? null;
      const bobY = v.zone === "enhancing" ? Math.round(Math.sin(t2 * 3.4) * 4 - progress * 8) : 0;
      const boost = this.juice.completionTimer > 0 ? 1.38 : 1 + progress * 0.2;
      const drewArcaneItem = (v.zone === "enhancing" || v.zone === "alchemy") && drawWorkstationItem(batcher, itemAtlas, state.skilling?.targetItemHrid, {
        x: 240 + sx + propShakeX,
        y: v.zone === "enhancing" ? 122 + sy + bobY : 154 + sy,
        progress,
        elapsed: t2,
        isImpact: cycle.isImpactFrame,
        flashBoost: boost,
        glowColor: pal.barHighlight,
        size: 24
      });
      if (v.zone === "enhancing" && !drewArcaneItem) {
        const tier = state.skilling?.tierPalette ?? "standard";
        const mix = tier === "standard" ? 0 : 0.34;
        batcher.drawSprite({
          frame: Math.floor(t2 * 4.5) % 2 === 0 ? "item_levitate_0" : "item_levitate_1",
          x: 240 + sx + propShakeX,
          y: 122 + sy + bobY,
          r: (1 - mix + pal.tint[0] * mix) * boost,
          g: (1 - mix + pal.tint[1] * mix) * boost,
          b: (1 - mix + pal.tint[2] * mix) * boost
        });
      }
      const drewPaperDoll = renderPaperDollHero(batcher, {
        x: heroX,
        y: heroY,
        elapsed: t2,
        equipment: state.equipment,
        itemAtlas,
        paperDollAtlas: options?.paperDollAtlas ?? null,
        appearanceMode: options?.appearanceMode,
        avatarAtlas: options?.avatarAtlas ?? null,
        avatarHrid: state.avatarHrid,
        avatarOutfitHrid: state.avatarOutfitHrid,
        choreography: resolveSkillChoreography(v.zone),
        activeToolHrid: channeling ? state.skilling?.activeToolHrid ?? null : null,
        swingPhase: channeling ? cycle.frameIndex / 3 : 0,
        isActing: channeling
      });
      if (!drewPaperDoll) {
        const capeFrame = Math.floor(t2 * 5) % 2 === 0 ? "hero_cape_0" : "hero_cape_1";
        const bodyFrame = channeling ? v.heroToolPrefix ? `${v.heroToolPrefix}_${cycle.frameIndex}` : Math.floor(t2 * 4) % 2 === 0 ? "hero_work_0" : "hero_work_1" : Math.floor(t2 * 2.2) % 2 === 0 ? "hero_idle_0" : "hero_idle_1";
        batcher.drawSprite({ frame: capeFrame, x: heroX + cycle.lungeX, y: heroY });
        batcher.drawSprite({ frame: bodyFrame, x: heroX + cycle.lungeX, y: heroY });
      }
      if (!options?.bannerMode) drawSkillingProgressBar(batcher, progress, pal);
      drawLabyrinthRoomOverlay(batcher, t2, state.labyrinth, this.juice.doubleBurstTimer);
      this.juice.renderPopups(batcher, itemAtlas);
      batcher.flushAlpha();
      batcher.flushItems?.(itemAtlas);
      if (channeling) {
        const startX = heroX + 18 + cycle.lungeX;
        const startY = heroY - 34;
        const endX = 240 + sx + propShakeX;
        const endY = v.zone === "enhancing" ? 124 + sy + bobY : v.zone === "alchemy" ? 162 + sy : 148 + sy;
        const midX = (startX + endX) * 0.5;
        const midY = Math.min(startY, endY) - 10 + Math.sin(t2 * 14) * 3;
        const arcSteps = 9;
        for (let i = 0; i <= arcSteps; i++) {
          const u = i / arcSteps;
          const inv = 1 - u;
          const bx = inv * inv * startX + 2 * inv * u * midX + u * u * endX;
          const by = inv * inv * startY + 2 * inv * u * midY + u * u * endY;
          const jitter = i === 0 || i === arcSteps ? 0 : Math.sin(t2 * 28 + i * 1.9) * 3;
          const s = 0.72 + Math.sin(u * Math.PI) * 0.45 + (cycle.isImpactFrame ? 0.22 : 0);
          batcher.drawSprite({
            frame: i % 2 === 0 ? v.sparkFrame : v.secondarySparkFrame,
            x: Math.round(bx),
            y: Math.round(by + jitter),
            scaleX: s,
            scaleY: s,
            r: Math.min(1, pal.barHighlight[0] * 1.15),
            g: Math.min(1, pal.barHighlight[1] * 1.15),
            b: Math.min(1, pal.barHighlight[2] * 1.15),
            a: 0.72 + 0.28 * pulse,
            additive: true
          });
        }
      }
      if (v.zone === "enhancing" && (this.juice.completionTimer > 0 || progress > 0.72)) {
        batcher.drawSprite({
          frame: Math.floor(t2 * 14) % 2 === 0 ? "lightning_arc_0" : "lightning_arc_1",
          x: 240 + sx,
          y: 122 + sy,
          a: this.juice.completionTimer > 0 ? 0.95 : 0.45 * pulse,
          additive: true
        });
      }
      this.juice.renderBurst(batcher, 240 + sx, 146 + sy, pal.tint, extras);
      this.juice.renderParticles(batcher, pal.tint, sx, sy);
      batcher.flushAdditive();
    }
  };

  // src/scenes/ability-vfx.ts
  var ALL_VFX_ARCHETYPES = Object.freeze([
    "vine_snare",
    "slash_flurry",
    "projectile_volley",
    "sky_fall",
    "breath_beam",
    "shockwave_aoe",
    "heal_aura",
    "curse_mark"
  ]);
  var ALL_AUTO_ATTACK_FLIPBOOKS = Object.freeze([
    "vfx_auto_stab",
    "vfx_auto_slash",
    "vfx_auto_smash",
    "vfx_auto_ranged",
    "vfx_auto_magic_fire",
    "vfx_auto_magic_water",
    "vfx_auto_magic_nature"
  ]);
  var ALL_MELEE_ABILITY_FLIPBOOKS = Object.freeze([
    "vfx_ab_poke",
    "vfx_ab_impale",
    "vfx_ab_puncture",
    "vfx_ab_penetrating_strike",
    "vfx_ab_scratch",
    "vfx_ab_cleave",
    "vfx_ab_maim",
    "vfx_ab_crippling_slash",
    "vfx_ab_smack",
    "vfx_ab_sweep",
    "vfx_ab_stunning_blow",
    "vfx_ab_fracturing_impact",
    "vfx_ab_shield_bash"
  ]);
  var ALL_RANGED_ABILITY_FLIPBOOKS = Object.freeze([
    "vfx_ab_quick_shot",
    "vfx_ab_aqua_arrow",
    "vfx_ab_flame_arrow",
    "vfx_ab_rain_of_arrows",
    "vfx_ab_silencing_shot",
    "vfx_ab_steady_shot",
    "vfx_ab_pestilent_shot",
    "vfx_ab_penetrating_shot"
  ]);
  var ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS = Object.freeze([
    "vfx_ab_water_strike",
    "vfx_ab_ice_spear",
    "vfx_ab_frost_surge",
    "vfx_ab_mana_spring",
    "vfx_ab_entangle",
    "vfx_ab_toxic_pollen",
    "vfx_ab_natures_veil",
    "vfx_ab_life_drain",
    "vfx_ab_fireball",
    "vfx_ab_flame_blast",
    "vfx_ab_firestorm",
    "vfx_ab_smoke_burst",
    "vfx_ab_minor_heal",
    "vfx_ab_heal",
    "vfx_ab_quick_aid",
    "vfx_ab_rejuvenate"
  ]);
  var ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS = Object.freeze([
    "vfx_ab_taunt",
    "vfx_ab_provoke",
    "vfx_ab_toughness",
    "vfx_ab_elusiveness",
    "vfx_ab_precision",
    "vfx_ab_berserk",
    "vfx_ab_frenzy",
    "vfx_ab_elemental_affinity",
    "vfx_ab_spike_shell",
    "vfx_ab_retribution",
    "vfx_ab_vampirism",
    "vfx_ab_revive",
    "vfx_ab_insanity",
    "vfx_ab_invincible",
    "vfx_ab_fierce_aura",
    "vfx_ab_aqua_aura",
    "vfx_ab_sylvan_aura",
    "vfx_ab_flame_aura",
    "vfx_ab_speed_aura",
    "vfx_ab_critical_aura",
    "vfx_ab_dragonbreath",
    "vfx_ab_meteor_shower"
  ]);
  var AUTO_ATTACK_FLIPBOOKS = new Set(ALL_AUTO_ATTACK_FLIPBOOKS);
  var MELEE_ABILITY_FLIPBOOKS = new Set(ALL_MELEE_ABILITY_FLIPBOOKS);
  var RANGED_ABILITY_FLIPBOOKS = new Set(ALL_RANGED_ABILITY_FLIPBOOKS);
  var DIRECTIONAL_MAGIC_ABILITY_FLIPBOOKS = /* @__PURE__ */ new Set([
    "vfx_ab_water_strike",
    "vfx_ab_ice_spear",
    "vfx_ab_fireball",
    "vfx_ab_life_drain"
  ]);
  var ALL_VFX_FLIPBOOKS = Object.freeze([
    "vfx_vine_eruption",
    "vfx_toxic_bloom",
    "vfx_crescent_slash",
    "vfx_lightning_rift",
    "vfx_void_vortex",
    "vfx_fire_blast",
    "vfx_frost_nova",
    "vfx_heal_pillar",
    "vfx_meteor_impact",
    "vfx_dragon_beam",
    "vfx_arrow_barrage",
    "vfx_hit_spark",
    ...ALL_AUTO_ATTACK_FLIPBOOKS,
    ...ALL_MELEE_ABILITY_FLIPBOOKS,
    ...ALL_RANGED_ABILITY_FLIPBOOKS,
    ...ALL_MAGIC_HEAL_ABILITY_FLIPBOOKS,
    ...ALL_BUFF_AURA_SPECIAL_ABILITY_FLIPBOOKS
  ]);
  var DOMAIN_DIM_COOLDOWN_SEC = 3;
  var DOMAIN_DIM_DURATION_SEC = 0.12;
  var IMPACT_FLASH_DURATION_SEC = 0.03;
  var HEAVY_CRIT_DAMAGE_THRESHOLD = 800;
  var BANNER_VFX_SCALE_MULTIPLIER = 0.65;
  var VFX_FLIPBOOK_META = Object.freeze({
    vfx_vine_eruption: { frameCount: 8, fps: 12 },
    vfx_toxic_bloom: { frameCount: 8, fps: 12 },
    vfx_crescent_slash: { frameCount: 8, fps: 16 },
    vfx_lightning_rift: { frameCount: 8, fps: 15 },
    vfx_void_vortex: { frameCount: 10, fps: 14 },
    vfx_fire_blast: { frameCount: 8, fps: 14 },
    vfx_frost_nova: { frameCount: 8, fps: 14 },
    vfx_heal_pillar: { frameCount: 8, fps: 12 },
    vfx_meteor_impact: { frameCount: 8, fps: 12 },
    vfx_dragon_beam: { frameCount: 8, fps: 14 },
    vfx_arrow_barrage: { frameCount: 8, fps: 14 },
    vfx_hit_spark: { frameCount: 6, fps: 16 },
    vfx_auto_stab: { frameCount: 6, fps: 16 },
    vfx_auto_slash: { frameCount: 6, fps: 16 },
    vfx_auto_smash: { frameCount: 6, fps: 16 },
    vfx_auto_ranged: { frameCount: 6, fps: 16 },
    vfx_auto_magic_fire: { frameCount: 6, fps: 16 },
    vfx_auto_magic_water: { frameCount: 6, fps: 16 },
    vfx_auto_magic_nature: { frameCount: 6, fps: 16 },
    vfx_ab_poke: { frameCount: 8, fps: 14 },
    vfx_ab_impale: { frameCount: 8, fps: 14 },
    vfx_ab_puncture: { frameCount: 8, fps: 14 },
    vfx_ab_penetrating_strike: { frameCount: 8, fps: 14 },
    vfx_ab_scratch: { frameCount: 8, fps: 14 },
    vfx_ab_cleave: { frameCount: 8, fps: 14 },
    vfx_ab_maim: { frameCount: 8, fps: 14 },
    vfx_ab_crippling_slash: { frameCount: 8, fps: 14 },
    vfx_ab_smack: { frameCount: 8, fps: 14 },
    vfx_ab_sweep: { frameCount: 8, fps: 14 },
    vfx_ab_stunning_blow: { frameCount: 8, fps: 14 },
    vfx_ab_fracturing_impact: { frameCount: 8, fps: 14 },
    vfx_ab_shield_bash: { frameCount: 8, fps: 14 },
    vfx_ab_quick_shot: { frameCount: 8, fps: 14 },
    vfx_ab_aqua_arrow: { frameCount: 8, fps: 14 },
    vfx_ab_flame_arrow: { frameCount: 8, fps: 14 },
    vfx_ab_rain_of_arrows: { frameCount: 8, fps: 14 },
    vfx_ab_silencing_shot: { frameCount: 8, fps: 14 },
    vfx_ab_steady_shot: { frameCount: 8, fps: 14 },
    vfx_ab_pestilent_shot: { frameCount: 8, fps: 14 },
    vfx_ab_penetrating_shot: { frameCount: 8, fps: 14 },
    vfx_ab_water_strike: { frameCount: 8, fps: 14 },
    vfx_ab_ice_spear: { frameCount: 8, fps: 14 },
    vfx_ab_frost_surge: { frameCount: 8, fps: 14 },
    vfx_ab_mana_spring: { frameCount: 8, fps: 14 },
    vfx_ab_entangle: { frameCount: 8, fps: 14 },
    vfx_ab_toxic_pollen: { frameCount: 8, fps: 14 },
    vfx_ab_natures_veil: { frameCount: 8, fps: 14 },
    vfx_ab_life_drain: { frameCount: 8, fps: 14 },
    vfx_ab_fireball: { frameCount: 8, fps: 14 },
    vfx_ab_flame_blast: { frameCount: 8, fps: 14 },
    vfx_ab_firestorm: { frameCount: 8, fps: 14 },
    vfx_ab_smoke_burst: { frameCount: 8, fps: 14 },
    vfx_ab_minor_heal: { frameCount: 8, fps: 14 },
    vfx_ab_heal: { frameCount: 8, fps: 14 },
    vfx_ab_quick_aid: { frameCount: 8, fps: 14 },
    vfx_ab_rejuvenate: { frameCount: 8, fps: 14 },
    vfx_ab_taunt: { frameCount: 8, fps: 14 },
    vfx_ab_provoke: { frameCount: 8, fps: 14 },
    vfx_ab_toughness: { frameCount: 8, fps: 14 },
    vfx_ab_elusiveness: { frameCount: 8, fps: 14 },
    vfx_ab_precision: { frameCount: 8, fps: 14 },
    vfx_ab_berserk: { frameCount: 8, fps: 14 },
    vfx_ab_frenzy: { frameCount: 8, fps: 14 },
    vfx_ab_elemental_affinity: { frameCount: 8, fps: 14 },
    vfx_ab_spike_shell: { frameCount: 8, fps: 14 },
    vfx_ab_retribution: { frameCount: 8, fps: 14 },
    vfx_ab_vampirism: { frameCount: 8, fps: 14 },
    vfx_ab_revive: { frameCount: 8, fps: 14 },
    vfx_ab_insanity: { frameCount: 8, fps: 14 },
    vfx_ab_invincible: { frameCount: 8, fps: 14 },
    vfx_ab_fierce_aura: { frameCount: 8, fps: 14 },
    vfx_ab_aqua_aura: { frameCount: 8, fps: 14 },
    vfx_ab_sylvan_aura: { frameCount: 8, fps: 14 },
    vfx_ab_flame_aura: { frameCount: 8, fps: 14 },
    vfx_ab_speed_aura: { frameCount: 8, fps: 14 },
    vfx_ab_critical_aura: { frameCount: 8, fps: 14 },
    vfx_ab_dragonbreath: { frameCount: 8, fps: 14 },
    vfx_ab_meteor_shower: { frameCount: 8, fps: 14 }
  });
  function getAutoAttackFlipbookForStyle(style) {
    switch (style) {
      case "stab":
        return "vfx_auto_stab";
      case "slash":
        return "vfx_auto_slash";
      case "smash":
        return "vfx_auto_smash";
      case "ranged":
        return "vfx_auto_ranged";
      case "magic_fire":
        return "vfx_auto_magic_fire";
      case "magic_water":
        return "vfx_auto_magic_water";
      case "magic_nature":
        return "vfx_auto_magic_nature";
      default:
        return "vfx_auto_slash";
    }
  }
  __name(getAutoAttackFlipbookForStyle, "getAutoAttackFlipbookForStyle");
  var BOLD_AOE_FLIPBOOKS = /* @__PURE__ */ new Set([
    "vfx_crescent_slash",
    "vfx_void_vortex",
    "vfx_meteor_impact",
    "vfx_lightning_rift",
    "vfx_ab_cleave",
    "vfx_ab_crippling_slash",
    "vfx_ab_sweep",
    "vfx_ab_fracturing_impact",
    "vfx_ab_rain_of_arrows",
    "vfx_ab_frost_surge",
    "vfx_ab_mana_spring",
    "vfx_ab_toxic_pollen",
    "vfx_ab_natures_veil",
    "vfx_ab_flame_blast",
    "vfx_ab_firestorm",
    "vfx_ab_rejuvenate",
    "vfx_ab_provoke",
    "vfx_ab_fierce_aura",
    "vfx_ab_aqua_aura",
    "vfx_ab_sylvan_aura",
    "vfx_ab_flame_aura",
    "vfx_ab_speed_aura",
    "vfx_ab_critical_aura",
    "vfx_ab_meteor_shower"
  ]);
  function getFlipbookRenderScale(flipbook, tier, isCrit = false, bannerMode = false) {
    let base;
    if (AUTO_ATTACK_FLIPBOOKS.has(flipbook)) {
      base = isCrit ? 1.35 : 1.25;
    } else if (flipbook === "vfx_hit_spark") {
      base = isCrit ? 1.5 : 1.25;
    } else if (tier >= 3) {
      base = isCrit ? 2 : 1.85;
    } else if (BOLD_AOE_FLIPBOOKS.has(flipbook)) {
      base = isCrit ? 1.95 : 1.8;
    } else {
      base = isCrit ? 1.65 : 1.5;
    }
    if (!bannerMode) {
      return base;
    }
    return Math.min(1.25, Number((base * BANNER_VFX_SCALE_MULTIPLIER).toFixed(3)));
  }
  __name(getFlipbookRenderScale, "getFlipbookRenderScale");
  function getTravelBeamPalette(combatStyle, fallbackSpec) {
    switch (combatStyle) {
      case "magic_nature":
        return { outer: [0.18, 0.98, 0.44], core: [0.92, 1, 0.94] };
      case "magic_fire":
        return { outer: [1, 0.46, 0.14], core: [1, 0.96, 0.8] };
      case "magic_water":
        return { outer: [0.2, 0.84, 1], core: [0.92, 0.99, 1] };
      case "ranged":
        return { outer: [1, 0.86, 0.34], core: [1, 1, 0.96] };
      default:
        return {
          outer: fallbackSpec?.primary ?? [0.24, 0.92, 0.54],
          core: [1, 1, 0.96]
        };
    }
  }
  __name(getTravelBeamPalette, "getTravelBeamPalette");
  function makeSpec(archetype, flipbook, tier, primary, secondary, duration, selfTarget = false, isAoE = false) {
    const meta = VFX_FLIPBOOK_META[flipbook];
    return {
      archetype,
      flipbook,
      frameCount: meta.frameCount,
      fps: meta.fps,
      tier,
      selfTarget,
      isAoE,
      primary,
      secondary,
      duration
    };
  }
  __name(makeSpec, "makeSpec");
  function normalizeAbilityHridKey(abilityNameOrHrid) {
    return abilityNameOrHrid.trim().toLowerCase().replace(/^\/?abilities\//, "").replace(/['’]/g, "").replace(/[\s-]+/g, "_");
  }
  __name(normalizeAbilityHridKey, "normalizeAbilityHridKey");
  var ABILITY_HRID_VFX_MAP = Object.freeze({
    // Stab (4)
    poke: makeSpec("slash_flurry", "vfx_ab_poke", 2, [0.22, 0.74, 0.97], [0.73, 0.9, 0.99], 0.86),
    impale: makeSpec("slash_flurry", "vfx_ab_impale", 2, [0.96, 0.25, 0.37], [0.99, 0.64, 0.69], 0.9),
    puncture: makeSpec("slash_flurry", "vfx_ab_puncture", 2, [0.66, 0.33, 0.97], [0.99, 0.88, 0.28], 0.9),
    penetrating_strike: makeSpec("breath_beam", "vfx_ab_penetrating_strike", 2, [0.98, 0.8, 0.08], [1, 0.94, 0.54], 0.94),
    // Slash (4)
    scratch: makeSpec("slash_flurry", "vfx_ab_scratch", 2, [0.94, 0.27, 0.27], [0.99, 0.65, 0.65], 0.86),
    cleave: makeSpec("shockwave_aoe", "vfx_ab_cleave", 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.92, false, true),
    maim: makeSpec("slash_flurry", "vfx_ab_maim", 2, [0.88, 0.11, 0.28], [0.98, 0.44, 0.52], 0.9),
    crippling_slash: makeSpec("shockwave_aoe", "vfx_ab_crippling_slash", 2, [0.85, 0.27, 0.94], [0.96, 0.82, 1], 0.94, false, true),
    // Smash (5)
    smack: makeSpec("slash_flurry", "vfx_ab_smack", 2, [0.96, 0.62, 0.04], [1, 0.94, 0.54], 0.86),
    sweep: makeSpec("shockwave_aoe", "vfx_ab_sweep", 2, [0.98, 0.57, 0.24], [1, 0.84, 0.67], 0.92, false, true),
    stunning_blow: makeSpec("shockwave_aoe", "vfx_ab_stunning_blow", 2, [0.98, 0.8, 0.08], [1, 0.98, 0.76], 0.94),
    fracturing_impact: makeSpec("shockwave_aoe", "vfx_ab_fracturing_impact", 2, [0.92, 0.35, 0.05], [0.98, 0.75, 0.14], 0.96, false, true),
    shield_bash: makeSpec("slash_flurry", "vfx_ab_shield_bash", 2, [0.38, 0.65, 0.98], [0.99, 0.88, 0.28], 0.9),
    // Ranged (8)
    quick_shot: makeSpec("projectile_volley", "vfx_ab_quick_shot", 2, [0.29, 0.87, 0.5], [0.99, 0.88, 0.28], 0.86),
    aqua_arrow: makeSpec("projectile_volley", "vfx_ab_aqua_arrow", 2, [0.22, 0.74, 0.97], [0.65, 0.95, 0.99], 0.9),
    flame_arrow: makeSpec("projectile_volley", "vfx_ab_flame_arrow", 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.9),
    rain_of_arrows: makeSpec("sky_fall", "vfx_ab_rain_of_arrows", 2, [0.38, 0.65, 0.98], [0.99, 0.88, 0.28], 0.96, false, true),
    silencing_shot: makeSpec("curse_mark", "vfx_ab_silencing_shot", 2, [0.66, 0.33, 0.97], [0.94, 0.67, 0.99], 0.92),
    steady_shot: makeSpec("projectile_volley", "vfx_ab_steady_shot", 2, [0.2, 0.83, 0.6], [0.98, 0.8, 0.08], 0.92),
    pestilent_shot: makeSpec("curse_mark", "vfx_ab_pestilent_shot", 2, [0.52, 0.8, 0.09], [0.85, 0.98, 0.62], 0.94),
    penetrating_shot: makeSpec("breath_beam", "vfx_ab_penetrating_shot", 2, [0.18, 0.83, 0.75], [1, 0.94, 0.54], 0.94),
    // Water Magic (4)
    water_strike: makeSpec("projectile_volley", "vfx_ab_water_strike", 2, [0.22, 0.74, 0.97], [0.65, 0.95, 0.99], 0.9),
    ice_spear: makeSpec("projectile_volley", "vfx_ab_ice_spear", 2, [0.49, 0.83, 0.99], [0.88, 0.95, 1], 0.9),
    frost_surge: makeSpec("shockwave_aoe", "vfx_ab_frost_surge", 2, [0.4, 0.91, 0.98], [0.81, 0.98, 1], 0.96, false, true),
    mana_spring: makeSpec("shockwave_aoe", "vfx_ab_mana_spring", 2, [0.22, 0.74, 0.97], [0.4, 0.91, 0.98], 0.96, false, true),
    // Nature Magic (4)
    entangle: makeSpec("vine_snare", "vfx_ab_entangle", 2, [0.13, 0.77, 0.37], [0.64, 0.9, 0.21], 0.94),
    toxic_pollen: makeSpec("curse_mark", "vfx_ab_toxic_pollen", 2, [0.66, 0.33, 0.97], [0.64, 0.9, 0.21], 0.96, false, true),
    natures_veil: makeSpec("vine_snare", "vfx_ab_natures_veil", 2, [0.2, 0.83, 0.6], [0.99, 0.88, 0.28], 0.96, false, true),
    life_drain: makeSpec("curse_mark", "vfx_ab_life_drain", 2, [0.96, 0.25, 0.37], [0.29, 0.87, 0.5], 0.94),
    // Fire Magic (4)
    fireball: makeSpec("projectile_volley", "vfx_ab_fireball", 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.9),
    flame_blast: makeSpec("shockwave_aoe", "vfx_ab_flame_blast", 2, [0.92, 0.35, 0.05], [0.98, 0.8, 0.08], 0.96, false, true),
    firestorm: makeSpec("sky_fall", "vfx_ab_firestorm", 2, [0.98, 0.45, 0.09], [1, 0.94, 0.54], 0.98, false, true),
    smoke_burst: makeSpec("curse_mark", "vfx_ab_smoke_burst", 2, [0.58, 0.64, 0.72], [0.98, 0.45, 0.09], 0.92),
    // Healing Magic (4)
    minor_heal: makeSpec("heal_aura", "vfx_ab_minor_heal", 2, [0.2, 0.83, 0.6], [1, 0.94, 0.54], 0.9, true, false),
    heal: makeSpec("heal_aura", "vfx_ab_heal", 2, [0.43, 0.91, 0.72], [0.98, 0.8, 0.08], 0.94, true, false),
    quick_aid: makeSpec("heal_aura", "vfx_ab_quick_aid", 2, [0.13, 0.83, 0.93], [0.99, 0.88, 0.28], 0.88, true, false),
    rejuvenate: makeSpec("heal_aura", "vfx_ab_rejuvenate", 2, [0.29, 0.87, 0.5], [0.99, 0.88, 0.28], 0.98, true, true),
    // Self Buffs (11)
    taunt: makeSpec("heal_aura", "vfx_ab_taunt", 2, [0.94, 0.27, 0.27], [0.98, 0.8, 0.08], 0.9, true, false),
    provoke: makeSpec("shockwave_aoe", "vfx_ab_provoke", 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.94, true, true),
    toughness: makeSpec("heal_aura", "vfx_ab_toughness", 2, [0.38, 0.65, 0.98], [0.99, 0.88, 0.28], 0.92, true, false),
    elusiveness: makeSpec("heal_aura", "vfx_ab_elusiveness", 2, [0.2, 0.83, 0.6], [0.65, 0.95, 0.82], 0.9, true, false),
    precision: makeSpec("heal_aura", "vfx_ab_precision", 2, [0.98, 0.8, 0.08], [1, 0.94, 0.54], 0.9, true, false),
    berserk: makeSpec("heal_aura", "vfx_ab_berserk", 2, [0.94, 0.27, 0.27], [0.98, 0.57, 0.24], 0.94, true, false),
    frenzy: makeSpec("heal_aura", "vfx_ab_frenzy", 2, [0.96, 0.62, 0.04], [1, 0.94, 0.54], 0.92, true, false),
    elemental_affinity: makeSpec("heal_aura", "vfx_ab_elemental_affinity", 2, [0.13, 0.77, 0.37], [0.98, 0.45, 0.09], 0.94, true, false),
    spike_shell: makeSpec("heal_aura", "vfx_ab_spike_shell", 2, [0.96, 0.62, 0.04], [0.99, 0.88, 0.28], 0.92, true, false),
    retribution: makeSpec("heal_aura", "vfx_ab_retribution", 2, [0.75, 0.52, 0.99], [0.98, 0.8, 0.08], 0.92, true, false),
    vampirism: makeSpec("curse_mark", "vfx_ab_vampirism", 2, [0.88, 0.11, 0.28], [0.98, 0.44, 0.52], 0.94, true, false),
    // Special & Group Auras (9)
    revive: makeSpec("heal_aura", "vfx_ab_revive", 2, [0.22, 0.74, 0.97], [0.99, 0.88, 0.28], 1.02, true, false),
    insanity: makeSpec("curse_mark", "vfx_ab_insanity", 2, [0.22, 0.74, 0.97], [0.91, 0.47, 0.98], 0.96, true, false),
    invincible: makeSpec("heal_aura", "vfx_ab_invincible", 2, [0.38, 0.65, 0.98], [0.98, 0.8, 0.08], 0.98, true, false),
    fierce_aura: makeSpec("heal_aura", "vfx_ab_fierce_aura", 2, [0.98, 0.45, 0.09], [0.98, 0.8, 0.08], 0.96, true, true),
    aqua_aura: makeSpec("heal_aura", "vfx_ab_aqua_aura", 2, [0.22, 0.74, 0.97], [0.65, 0.95, 0.99], 0.96, true, true),
    sylvan_aura: makeSpec("heal_aura", "vfx_ab_sylvan_aura", 2, [0.13, 0.77, 0.37], [0.64, 0.9, 0.21], 0.96, true, true),
    flame_aura: makeSpec("heal_aura", "vfx_ab_flame_aura", 2, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 0.96, true, true),
    speed_aura: makeSpec("heal_aura", "vfx_ab_speed_aura", 2, [0.13, 0.83, 0.93], [0.99, 0.88, 0.28], 0.96, true, true),
    critical_aura: makeSpec("heal_aura", "vfx_ab_critical_aura", 2, [0.98, 0.8, 0.08], [1, 0.94, 0.54], 0.96, true, true),
    // Special Ultimates (2)
    dragonbreath: makeSpec("breath_beam", "vfx_ab_dragonbreath", 3, [0.98, 0.45, 0.09], [1, 0.94, 0.54], 1.04, false, false),
    meteor_shower: makeSpec("sky_fall", "vfx_ab_meteor_shower", 3, [0.98, 0.45, 0.09], [0.99, 0.88, 0.28], 1.08, false, true)
  });
  var ABILITY_VFX_RULES = [
    // 1. vfx_vine_eruption (Nature Entangle / Nature's Veil / Thorns)
    {
      pattern: /(?:entangle|vine|root|thorn|natures?[_ ]?veil|缠绕|荆棘|藤蔓|根须|自然之幕)/i,
      spec: makeSpec("vine_snare", "vfx_vine_eruption", 2, [0.18, 0.88, 0.42], [0.64, 1, 0.48], 1.05)
    },
    // 2. vfx_toxic_bloom (Toxic Pollen / Poison / Venom)
    {
      pattern: /(?:toxic[_ ]?pollen|toxic|poison|venom|spore|毒粉|中毒|剧毒|毒孢)/i,
      spec: makeSpec("curse_mark", "vfx_toxic_bloom", 2, [0.64, 0.24, 0.92], [0.56, 1, 0.24], 1.02)
    },
    // 3. vfx_heal_pillar (Quick Aid / Heal / Group Heal / Shield / Speed Aura / Buffs)
    {
      pattern: /(?:quick[_ ]?aid|快速治疗术|heal|mend|revive|shield(?![_ ]*bash)|speed[_ ]?aura|速度光环|aura|toughness|frenzy|precision|berserk|elusiveness|spike[_ ]?shell|elemental[_ ]?affinity|arcane[_ ]?reflection|治疗|群体治疗|复苏|复活|护盾|光环|增益|坚韧|狂暴|精准)/i,
      spec: makeSpec("heal_aura", "vfx_heal_pillar", 2, [0.24, 0.94, 0.62], [1, 0.92, 0.56], 0.98, true)
    },
    // 4. vfx_meteor_impact (Meteor Shower / Earthquake / Stomp)
    {
      pattern: /(?:meteor[_ ]?shower|meteor|流星雨|流星)/i,
      spec: makeSpec("sky_fall", "vfx_meteor_impact", 3, [1, 0.52, 0.16], [1, 0.92, 0.44], 1.15)
    },
    {
      pattern: /(?:earthquake|地震)/i,
      spec: makeSpec("shockwave_aoe", "vfx_meteor_impact", 3, [0.96, 0.48, 0.18], [1, 0.86, 0.42], 1.12)
    },
    {
      pattern: /(?:stomp|tremor|slam|践踏|震荡|重踏)/i,
      spec: makeSpec("shockwave_aoe", "vfx_meteor_impact", 2, [0.96, 0.56, 0.22], [1, 0.88, 0.52], 0.92)
    },
    // 5. vfx_lightning_rift (Smite / Lightning / Thunder)
    {
      pattern: /(?:smite|lightning|thunder|雷击|闪电|天罚|落雷)/i,
      spec: makeSpec("sky_fall", "vfx_lightning_rift", 2, [0.28, 0.78, 1], [0.94, 0.98, 1], 0.92)
    },
    // 6. vfx_dragon_beam (Dragonbreath / Beam / Laser)
    {
      pattern: /(?:dragon[_ ]?breath|龙息)/i,
      spec: makeSpec("breath_beam", "vfx_dragon_beam", 3, [0.98, 0.36, 0.2], [1, 0.92, 0.52], 1.12)
    },
    {
      pattern: /(?:breath|beam|laser|ray|吐息|射线|激光)/i,
      spec: makeSpec("breath_beam", "vfx_dragon_beam", 2, [0.96, 0.44, 0.24], [1, 0.9, 0.54], 0.96)
    },
    // 7. vfx_frost_nova (Blizzard / Frost Nova / Water Strike / Ice Spear)
    {
      pattern: /(?:blizzard|暴风雪)/i,
      spec: makeSpec("sky_fall", "vfx_frost_nova", 3, [0.26, 0.76, 1], [0.84, 0.98, 1], 1.1)
    },
    {
      pattern: /(?:frost[_ ]?nova|nova|冰霜新星|新星)/i,
      spec: makeSpec("shockwave_aoe", "vfx_frost_nova", 2, [0.26, 0.78, 1], [0.86, 0.98, 1], 0.94)
    },
    {
      pattern: /(?:water[_ ]?strike|aqua|ice[_ ]?spear|frost|水击|水流|冰箭|冰枪)/i,
      spec: makeSpec("projectile_volley", "vfx_frost_nova", 2, [0.24, 0.78, 1], [0.8, 0.98, 1], 0.9)
    },
    // 8. vfx_fire_blast (Firestorm / Fireball / Flame)
    {
      pattern: /(?:firestorm|火焰风暴|火雨)/i,
      spec: makeSpec("projectile_volley", "vfx_fire_blast", 3, [1, 0.44, 0.14], [1, 0.92, 0.42], 1.08)
    },
    {
      pattern: /(?:fireball|flame|火球|烈焰)/i,
      spec: makeSpec("projectile_volley", "vfx_fire_blast", 2, [1, 0.48, 0.16], [1, 0.9, 0.44], 0.9)
    },
    // 9. vfx_arrow_barrage (Rain of Arrows / Quick Shot / Volley)
    {
      pattern: /(?:rain[_ ]?of[_ ]?arrows|arrow|volley|quick[_ ]?shot|steady[_ ]?shot|bolt|箭雨|齐射|速射|魔弹)/i,
      spec: makeSpec("projectile_volley", "vfx_arrow_barrage", 2, [0.36, 0.78, 1], [1, 0.9, 0.42], 0.94)
    },
    // 10. vfx_void_vortex (Starfall / Void / Shadow / Boss Ultimates & Curse/Stun)
    {
      pattern: /(?:starfall|void|shadow|abyss|singularity|星陨|虚空|暗影|深渊)/i,
      spec: makeSpec("curse_mark", "vfx_void_vortex", 3, [0.76, 0.22, 0.92], [0.22, 0.86, 0.96], 1.15)
    },
    {
      pattern: /(?:bleed|stun|silence|weaken|curse|crippling|puncture|smoke[_ ]?bomb|penetrating|流血|眩晕|沉默|虚弱|诅咒|致残|破甲)/i,
      spec: makeSpec("curse_mark", "vfx_void_vortex", 2, [0.76, 0.26, 0.92], [0.28, 0.84, 0.96], 0.98)
    },
    // 11. vfx_crescent_slash (Cleave / Whirlwind / Shield Bash / Melee)
    {
      pattern: /(?:cleave|whirlwind|shield[_ ]?bash|bash|scratch|poke|impale|maim|sweep|taunt|provoke|revenge|重击|顺劈|旋风斩|盾击|突刺|横扫|挑衅|复仇|劈砍)/i,
      spec: makeSpec("slash_flurry", "vfx_crescent_slash", 2, [0.22, 0.76, 1], [0.92, 0.98, 1], 0.88)
    },
    // 12. vfx_hit_spark (Auto-attack / Impact spark)
    {
      pattern: /(?:hit[_ ]?spark|auto[_ ]?attack|impact|自动攻击|普通攻击)/i,
      spec: makeSpec("slash_flurry", "vfx_hit_spark", 1, [1, 0.84, 0.28], [1, 0.98, 0.84], 0.4)
    }
  ];
  function classifyAbilityVfx(abilityNameOrHrid) {
    const raw = (abilityNameOrHrid ?? "").trim();
    if (!raw) {
      return makeSpec("slash_flurry", "vfx_crescent_slash", 2, [0.22, 0.76, 1], [0.92, 0.98, 1], 0.88);
    }
    const normalizedKey = normalizeAbilityHridKey(raw);
    const direct = ABILITY_HRID_VFX_MAP[normalizedKey];
    if (direct) {
      return direct;
    }
    for (const rule of ABILITY_VFX_RULES) {
      if (rule.pattern.test(raw)) {
        return rule.spec;
      }
    }
    return makeSpec("slash_flurry", "vfx_crescent_slash", 2, [0.22, 0.76, 1], [0.92, 0.98, 1], 0.88);
  }
  __name(classifyAbilityVfx, "classifyAbilityVfx");
  var AbilityVfxEngine = class {
    static {
      __name(this, "AbilityVfxEngine");
    }
    nextId = 1;
    active = [];
    domainDimTimer = 0;
    domainDimCooldown = 0;
    impactFlashTimer = 0;
    clear() {
      this.active.length = 0;
      this.domainDimTimer = 0;
      this.domainDimCooldown = 0;
      this.impactFlashTimer = 0;
    }
    getActiveCount() {
      return this.active.length;
    }
    getActive() {
      return this.active;
    }
    getDomainDimCooldown() {
      return this.domainDimCooldown;
    }
    getDomainDimAlpha() {
      if (this.domainDimTimer <= 0) return 0;
      const u = Math.min(1, this.domainDimTimer / DOMAIN_DIM_DURATION_SEC);
      return Number((0.35 * u).toFixed(3));
    }
    getImpactFlashAlpha() {
      if (this.impactFlashTimer <= 0) return 0;
      return Math.min(1, this.impactFlashTimer / IMPACT_FLASH_DURATION_SEC);
    }
    /**
     * Cooldown-gated (>= 3.0s global cooldown) Tier 3 Domain Dimming trigger.
     * Returns true if Domain Dimming fired, false if blocked by tier or cooldown.
     */
    tryTriggerDomainDim(tier, isHeavyCrit = false) {
      if (tier < 3 && !isHeavyCrit) return false;
      if (this.domainDimCooldown > 0) return false;
      this.domainDimTimer = DOMAIN_DIM_DURATION_SEC;
      this.domainDimCooldown = DOMAIN_DIM_COOLDOWN_SEC;
      this.impactFlashTimer = IMPACT_FLASH_DURATION_SEC;
      return true;
    }
    spawn(opts) {
      const spec = classifyAbilityVfx(opts.abilityName);
      const targetX = spec.selfTarget ? opts.fromX : opts.toX;
      const targetY = spec.selfTarget ? opts.fromY : opts.toY;
      const isHeavyCrit = Boolean(
        opts.isCrit || opts.amount !== void 0 && opts.amount >= HEAVY_CRIT_DAMAGE_THRESHOLD
      );
      const inst = {
        id: this.nextId++,
        spec,
        fromX: Math.round(opts.fromX),
        fromY: Math.round(opts.fromY),
        toX: Math.round(targetX),
        toY: Math.round(targetY),
        isAlly: opts.isAlly,
        targetId: opts.targetId,
        isCrit: isHeavyCrit,
        combatStyle: opts.combatStyle,
        isSecondary: Boolean(opts.isSecondary),
        life: 0,
        impactFired: spec.flipbook === "vfx_hit_spark" || Boolean(opts.isSecondary)
      };
      this.active.push(inst);
      if (this.active.length > 28) {
        this.active.splice(0, this.active.length - 28);
      }
      if (spec.tier === 3) {
        this.tryTriggerDomainDim(spec.tier, false);
      }
      return inst;
    }
    /**
     * Spawns a compact 36x36 per-class auto-attack flipbook routed strictly by CombatStyle
     * (stab, slash, smash, ranged, magic_fire, magic_water, magic_nature).
     */
    spawnAutoAttack(opts) {
      const flipbook = getAutoAttackFlipbookForStyle(opts.combatStyle);
      const paletteByFlipbook = {
        vfx_auto_stab: [[0.22, 0.74, 0.97], [0.73, 0.9, 0.99]],
        vfx_auto_slash: [[0.98, 0.8, 0.08], [1, 0.94, 0.54]],
        vfx_auto_smash: [[0.98, 0.45, 0.09], [1, 0.84, 0.67]],
        vfx_auto_ranged: [[0.29, 0.87, 0.5], [0.99, 0.88, 0.28]],
        vfx_auto_magic_fire: [[0.98, 0.45, 0.09], [0.99, 0.88, 0.28]],
        vfx_auto_magic_water: [[0.22, 0.74, 0.97], [0.65, 0.95, 0.99]],
        vfx_auto_magic_nature: [[0.13, 0.77, 0.37], [0.64, 0.9, 0.21]]
      };
      const [primary, secondary] = paletteByFlipbook[flipbook] ?? paletteByFlipbook.vfx_auto_slash;
      const spec = makeSpec("slash_flurry", flipbook, 1, primary, secondary, 0.42);
      const inst = {
        id: this.nextId++,
        spec,
        fromX: Math.round(opts.fromX),
        fromY: Math.round(opts.fromY),
        toX: Math.round(opts.toX),
        toY: Math.round(opts.toY),
        isAlly: opts.isAlly,
        targetId: opts.targetId,
        isCrit: Boolean(opts.isCrit),
        combatStyle: opts.combatStyle ?? "slash",
        life: 0,
        impactFired: true
      };
      this.active.push(inst);
      if (this.active.length > 28) {
        this.active.splice(0, this.active.length - 28);
      }
      return inst;
    }
    spawnHitSpark(x, y, isAlly = true, isCrit = false) {
      const spec = makeSpec(
        "slash_flurry",
        "vfx_hit_spark",
        1,
        [1, 0.84, 0.28],
        [1, 0.98, 0.84],
        0.4
      );
      const inst = {
        id: this.nextId++,
        spec,
        fromX: Math.round(x),
        fromY: Math.round(y),
        toX: Math.round(x),
        toY: Math.round(y),
        isAlly,
        isCrit,
        life: 0,
        impactFired: true
      };
      this.active.push(inst);
      if (this.active.length > 28) {
        this.active.splice(0, this.active.length - 28);
      }
      return inst;
    }
    update(dtSec, onImpact) {
      const dt = Math.max(0, dtSec);
      this.domainDimTimer = Math.max(0, this.domainDimTimer - dt);
      this.domainDimCooldown = Math.max(0, this.domainDimCooldown - dt);
      this.impactFlashTimer = Math.max(0, this.impactFlashTimer - dt);
      const spawnedSparks = [];
      for (let i = this.active.length - 1; i >= 0; i--) {
        const fx = this.active[i];
        fx.life += dt;
        const p = fx.life / fx.spec.duration;
        if (!fx.impactFired && p >= 0.34) {
          fx.impactFired = true;
          if (!fx.spec.selfTarget && fx.life < fx.spec.duration) {
            spawnedSparks.push({ x: fx.toX, y: fx.toY - 22, isAlly: fx.isAlly });
          }
          onImpact?.({
            vfx: fx,
            x: fx.toX,
            y: fx.toY - 22,
            targetId: fx.targetId,
            tier: fx.spec.tier,
            isCrit: Boolean(fx.isCrit)
          });
        }
        if (fx.life >= fx.spec.duration) {
          this.active.splice(i, 1);
        }
      }
      for (const sp of spawnedSparks) {
        this.spawnHitSpark(sp.x, sp.y, sp.isAlly);
      }
    }
    /**
     * Renders cooldown-gated Tier 3 Domain Dimming vignette + 1-frame high-contrast Impact Flash.
     * Must be called while an atlas containing `white_px` (e.g. boss-arena) is bound.
     */
    renderDomainDim(batcher) {
      const dimAlpha = this.getDomainDimAlpha();
      if (dimAlpha > 0.01) {
        batcher.drawRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, 0.02, 0.02, 0.06, dimAlpha, false);
      }
      const flashAlpha = this.getImpactFlashAlpha();
      if (flashAlpha > 0.01) {
        batcher.drawRect(
          0,
          0,
          LOGICAL_WIDTH,
          LOGICAL_HEIGHT,
          0.96,
          0.96,
          1,
          flashAlpha * 0.22,
          true
        );
      }
    }
    /**
     * Renders Stage 1 (Staff-Tip Cast Burst + Vivid Caster-to-Target Energy Beam / Arc Trail, 0–35%)
     * and Stage 4 (Aftermath ground scorch/rune/vine residue, 75–100%).
     * Must be called while an atlas containing `white_px` is bound.
     */
    renderStageChargeAndAftermath(batcher, shakeX, shakeY) {
      for (const fx of this.active) {
        if (fx.spec.flipbook === "vfx_hit_spark" || AUTO_ATTACK_FLIPBOOKS.has(fx.spec.flipbook) || fx.isSecondary) {
          continue;
        }
        const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
        const [pr, pg, pb] = fx.spec.primary;
        const [sr, sg, sb] = fx.spec.secondary;
        const beamPal = getTravelBeamPalette(fx.combatStyle, fx.spec);
        const [or, og, ob] = beamPal.outer;
        const [cr, cg, cb] = beamPal.core;
        const castX = Math.round(fx.fromX + (fx.isAlly ? 14 : -14) + shakeX);
        const castY = Math.round(fx.fromY - 34 + shakeY);
        if (p <= 0.32) {
          const u = Math.sin(p / 0.32 * Math.PI);
          const arm = Math.max(4, Math.round(11 * u));
          batcher.drawRect(castX - 4, castY - 4, 8, 8, or * 0.14, og * 0.14, ob * 0.14, 0.72 * u, false);
          batcher.drawRect(castX - arm, castY - 2, arm * 2 + 1, 4, or, og, ob, 0.95 * u, true);
          batcher.drawRect(castX - 2, castY - arm, 4, arm * 2 + 1, or, og, ob, 0.95 * u, true);
          batcher.drawRect(castX - Math.round(arm * 0.65), castY - 1, Math.round(arm * 1.3) + 1, 2, cr, cg, cb, u, true);
          batcher.drawRect(castX - 1, castY - Math.round(arm * 0.65), 2, Math.round(arm * 1.3) + 1, cr, cg, cb, u, true);
          batcher.drawRect(castX - 3, castY - 3, 6, 6, 1, 1, 1, u, true);
        }
        const dist = Math.hypot(fx.toX - fx.fromX, fx.toY - fx.fromY);
        if (p <= 0.35 && !fx.spec.selfTarget && fx.spec.flipbook !== "vfx_dragon_beam" && dist >= 20) {
          const targetX = Math.round(fx.toX + shakeX);
          const targetY = Math.round(fx.toY - 22 + shakeY);
          const headU = Math.min(1, p / 0.28);
          const tailU = Math.max(0, headU - 0.68);
          const fade = p <= 0.27 ? 1 : Math.max(0, (0.35 - p) / 0.08);
          const isNature = fx.combatStyle === "magic_nature" || fx.spec.flipbook === "vfx_vine_eruption";
          const segments = 16;
          for (let i = 0; i <= segments; i++) {
            const frac = i / segments;
            const s = tailU + (headU - tailU) * frac;
            const arcLift = Math.sin(s * Math.PI) * (isNature ? 13 : 9) + (isNature ? Math.sin(s * 14 + p * 26) * 2.5 : 0);
            const bx = Math.round(castX + (targetX - castX) * s);
            const by = Math.round(castY + (targetY - castY) * s - arcLift);
            const thickness = frac > 0.72 ? 6 : frac > 0.35 ? 5 : 4;
            const halfT = Math.floor(thickness / 2);
            batcher.drawRect(
              bx - halfT - 1,
              by - halfT - 1,
              thickness + 2,
              thickness + 2,
              or * 0.14,
              og * 0.14,
              ob * 0.14,
              0.7 * fade * (0.4 + 0.6 * frac),
              false
            );
            batcher.drawRect(
              bx - halfT,
              by - halfT,
              thickness,
              thickness,
              or,
              og,
              ob,
              0.94 * fade * (0.45 + 0.55 * frac),
              true
            );
            batcher.drawRect(
              bx - 1,
              by - 1,
              2,
              2,
              cr,
              cg,
              cb,
              0.98 * fade * (0.55 + 0.45 * frac),
              true
            );
          }
          const hArc = Math.sin(headU * Math.PI) * (isNature ? 13 : 9) + (isNature ? Math.sin(headU * 14 + p * 26) * 2.5 : 0);
          const hx = Math.round(castX + (targetX - castX) * headU);
          const hy = Math.round(castY + (targetY - castY) * headU - hArc);
          batcher.drawRect(hx - 5, hy - 4, 10, 8, or, og, ob, 0.95 * fade, true);
          batcher.drawRect(hx - 3, hy - 2, 6, 4, 1, 1, 1, fade, true);
        }
        if (p >= 0.74) {
          const fade = Math.max(0, (1 - p) / 0.26);
          const gx = Math.round(fx.toX + shakeX);
          const gy = Math.round(fx.toY + 1 + shakeY);
          const w = Math.round(36 * (0.6 + 0.4 * fade));
          batcher.drawRect(gx - Math.floor(w / 2), gy - 2, w, 4, pr * 0.45, pg * 0.45, pb * 0.45, 0.55 * fade, false);
          batcher.drawRect(gx - Math.floor(w / 3), gy - 1, Math.floor(w * 2 / 3), 2, sr, sg, sb, 0.65 * fade, true);
        }
      }
    }
    /**
     * Renders Stage 2 (Active Flipbook, 12–94%; 0–100% for vfx_hit_spark) from `vfx-flipbooks` atlas
     * at bold GL_NEAREST scale (1.5x Tier 2, 1.8x–2.0x Tier 3 / heavy rift) using Dual-Pass Rendering:
     *   - Pass 1 (Alpha blend): dark-outlined flipbook sprite (full readability on any background)
     *   - Pass 2 (Additive blend): luminous core echo for punch
     * Must be called while the `vfx-flipbooks` atlas is bound on `batcher`.
     */
    renderFlipbooks(batcher, vfxAtlas, shakeX, shakeY, bannerMode = false) {
      const frames = vfxAtlas.manifest.frames;
      for (const fx of this.active) {
        const p = Math.min(1, Math.max(0, fx.life / fx.spec.duration));
        const isSpark = fx.spec.flipbook === "vfx_hit_spark";
        const isAuto = AUTO_ATTACK_FLIPBOOKS.has(fx.spec.flipbook);
        const isCompact = isSpark || isAuto;
        const startP = isCompact || fx.isSecondary ? 0 : 0.12;
        const endP = isCompact ? 1 : 0.95;
        if (p < startP || p > endP) continue;
        const localP = (p - startP) / (endP - startP);
        const curvedP = localP < 0.65 ? Math.pow(localP / 0.65, 0.85) * 0.62 : 0.62 + (localP - 0.65) / 0.35 * 0.38;
        const frameIdx = Math.min(
          fx.spec.frameCount - 1,
          Math.max(0, Math.floor(curvedP * fx.spec.frameCount))
        );
        const frameName = `${fx.spec.flipbook}_${frameIdx}`;
        if (!frames[frameName]) continue;
        const isBeam = fx.spec.flipbook === "vfx_dragon_beam";
        const drawX = Math.round((isBeam ? fx.fromX + (fx.toX >= fx.fromX ? 12 : -12) : fx.toX) + shakeX);
        const drawY = Math.round((isBeam ? fx.fromY - 24 : fx.toY) + shakeY);
        const flipX = fx.toX < fx.fromX && (isBeam || isAuto || MELEE_ABILITY_FLIPBOOKS.has(fx.spec.flipbook) || RANGED_ABILITY_FLIPBOOKS.has(fx.spec.flipbook) || DIRECTIONAL_MAGIC_ABILITY_FLIPBOOKS.has(fx.spec.flipbook) || fx.spec.flipbook === "vfx_ab_dragonbreath" || fx.spec.flipbook === "vfx_crescent_slash" || fx.spec.flipbook === "vfx_arrow_barrage");
        const scale = getFlipbookRenderScale(
          fx.spec.flipbook,
          fx.spec.tier,
          Boolean(fx.isCrit),
          bannerMode
        );
        batcher.drawSprite({
          frame: frameName,
          x: drawX,
          y: drawY,
          scaleX: scale,
          scaleY: scale,
          flipX,
          r: 1,
          g: 1,
          b: 1,
          a: 1,
          additive: false
        });
        const [pr, pg, pb] = fx.spec.primary;
        batcher.drawSprite({
          frame: frameName,
          x: drawX,
          y: drawY,
          scaleX: scale,
          scaleY: scale,
          flipX,
          r: 0.68 + pr * 0.32,
          g: 0.68 + pg * 0.32,
          b: 0.68 + pb * 0.32,
          a: isCompact ? 0.48 : fx.isCrit ? 0.45 : 0.38,
          additive: true
        });
      }
    }
    /**
     * Backward-compatible fallback render if called without a bound `vfx-flipbooks` atlas.
     */
    render(batcher, shakeX, shakeY) {
      this.renderStageChargeAndAftermath(batcher, shakeX, shakeY);
    }
  };

  // src/scenes/boss-arena.ts
  var CRIT_BADGE_COLOR = Object.freeze([0.98, 0.8, 0.08]);
  var CRIT_DIGITS_COLOR = Object.freeze([1, 0.98, 0.92]);
  function getHeroSpritePrefixForStyle(style) {
    switch (style) {
      case "magic_fire":
      case "magic_water":
      case "magic_nature":
        return "hero_magic";
      case "ranged":
        return "hero_ranged";
      case "smash":
        return "hero_smash";
      case "stab":
        return "hero_stab";
      case "slash":
      default:
        return "player_body";
    }
  }
  __name(getHeroSpritePrefixForStyle, "getHeroSpritePrefixForStyle");
  var MONSTER_FRAME_ALIASES = Object.freeze({
    evergreen_dragon: "green_dragon",
    emerald_dragon: "green_dragon",
    verdant_dragon: "green_dragon",
    obsidian_dragon: "black_dragon",
    shadow_dragon: "black_dragon",
    infernal_dragon: "red_dragon",
    crimson_dragon: "red_dragon",
    flame_dragon: "red_dragon",
    sapphire_dragon: "blue_dragon",
    ice_dragon: "blue_dragon",
    crystal_dragon: "blue_dragon",
    frost_dragon: "frostfire_dragon",
    ancient_star_dragon: "ancient_dragon",
    elder_star_dragon: "elder_dragon"
  });
  function resolveMonsterFrame(slug, frames, fallbackSlug) {
    if (!slug) {
      if (fallbackSlug && (!frames || frames[fallbackSlug])) return fallbackSlug;
      return null;
    }
    const tail = slug.includes("/") ? slug.split("/").filter(Boolean).pop() ?? slug : slug;
    const normalized = tail.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (!normalized) {
      if (fallbackSlug && (!frames || frames[fallbackSlug])) return fallbackSlug;
      return null;
    }
    const aliased = MONSTER_FRAME_ALIASES[normalized];
    if (!frames) {
      return aliased ?? normalized;
    }
    if (frames[normalized]) return normalized;
    if (aliased && frames[aliased]) return aliased;
    if (normalized.endsWith("_dragon") && frames.ancient_dragon) return "ancient_dragon";
    if (fallbackSlug && frames[fallbackSlug]) return fallbackSlug;
    return null;
  }
  __name(resolveMonsterFrame, "resolveMonsterFrame");
  function getBackdropFrameForArchetype(archetype) {
    switch (archetype) {
      case "cavern":
        return "backdrop_cavern";
      case "outdoor":
        return "backdrop_outdoor";
      case "volcanic_abyss":
        return "backdrop_volcanic";
      case "astral_arena":
      default:
        return "backdrop_void";
    }
  }
  __name(getBackdropFrameForArchetype, "getBackdropFrameForArchetype");
  function buildActorUiExclusionBoxes(allySlots, enemySlots) {
    const boxes = [];
    for (const slot of [...allySlots, ...enemySlots]) {
      boxes.push({
        x0: slot.x - 46,
        y0: slot.y - 76,
        x1: slot.x + 46,
        y1: slot.y - 34
      });
    }
    return boxes;
  }
  __name(buildActorUiExclusionBoxes, "buildActorUiExclusionBoxes");
  function resolveFloatingTextPosition(opts) {
    const halfW = Math.ceil(opts.text.length * 6 * opts.scale / 2) + 3;
    const height = 9 * opts.scale + 4;
    const overlapsAny = /* @__PURE__ */ __name((cx, cy) => {
      const x0 = cx - halfW;
      const x1 = cx + halfW;
      const y0 = cy - 2;
      const y1 = cy + height;
      for (const box of opts.exclusionBoxes) {
        if (x0 < box.x1 && x1 > box.x0 && y0 < box.y1 && y1 > box.y0) {
          return true;
        }
      }
      for (const other of opts.existing) {
        const oHalfW = Math.ceil(other.text.length * 6 * other.scale / 2) + 3;
        const oH = 9 * other.scale + 4;
        if (x0 < other.x + oHalfW && x1 > other.x - oHalfW && y0 < other.y + oH && y1 > other.y - 2) {
          return true;
        }
      }
      return false;
    }, "overlapsAny");
    const corridorX = 238;
    const candidateXs = [
      corridorX,
      corridorX - 10,
      corridorX + 10,
      Math.max(54, Math.min(426, Math.round(opts.preferX)))
    ];
    const clampedPreferY = Math.max(124, Math.min(192, Math.round(opts.preferY)));
    const candidateYs = [
      clampedPreferY,
      154,
      168,
      140,
      180,
      128,
      190,
      118
    ];
    for (const cy of candidateYs) {
      for (const cx of candidateXs) {
        if (!overlapsAny(cx, cy)) {
          return { x: cx, y: cy };
        }
      }
    }
    return {
      x: corridorX,
      y: Math.min(190, 126 + opts.existing.length % 5 * 15)
    };
  }
  __name(resolveFloatingTextPosition, "resolveFloatingTextPosition");
  var ANIMATED_MONSTER_ATTACK_DURATION = 0.44;
  var FLOATING_ANIMATED_MONSTERS = /* @__PURE__ */ new Set(["soul_hunter", "siren"]);
  function resolveAnimatedMonsterFrame(slug, animManifest, params) {
    const canonical = normalizeMonsterSlug(slug);
    if (!canonical || !animManifest?.animations) return null;
    const spec = animManifest.animations[canonical];
    if (!spec || !Array.isArray(spec.idle) || spec.idle.length === 0) return null;
    const pickFrame = /* @__PURE__ */ __name((candidate) => candidate && (!animManifest.frames || animManifest.frames[candidate]) ? candidate : spec.idle[0], "pickFrame");
    if (!params.alive) {
      return { state: "downed", frame: pickFrame(spec.idle[0]), chargeGlow: 0 };
    }
    const atkTimer = params.attackTimer ?? 0;
    if (atkTimer > 0) {
      const dur = params.attackDuration && params.attackDuration > 0 ? params.attackDuration : ANIMATED_MONSTER_ATTACK_DURATION;
      const progress = Math.min(0.9999, Math.max(0, 1 - atkTimer / dur));
      const atkFrames = spec.attack?.length ? spec.attack : spec.idle;
      const idx = Math.min(atkFrames.length - 1, Math.floor(progress * atkFrames.length));
      return { state: "attack", frame: pickFrame(atkFrames[idx]), chargeGlow: 0 };
    }
    const castProgress = params.castProgress ?? 0;
    if (castProgress >= 0.65 && castProgress < 1) {
      const atkFrames = spec.attack?.length ? spec.attack : spec.idle;
      const idx = castProgress < 0.85 ? 0 : Math.min(1, atkFrames.length - 1);
      const chargeGlow = Math.min(1, Math.max(0.15, (castProgress - 0.65) / 0.35));
      return { state: "windup", frame: pickFrame(atkFrames[idx]), chargeGlow };
    }
    if ((params.hurtTimer ?? 0) > 0 || (params.recoilTimer ?? 0) > 0) {
      return { state: "hurt", frame: pickFrame(spec.idle[0]), chargeGlow: 0 };
    }
    const fps = spec.idleFps > 0 ? spec.idleFps : 5.5;
    const phase = (params.actorIdx ?? 0) * 0.37;
    const frameIdx = Math.floor(Math.max(0, params.elapsed + phase) * fps) % spec.idle.length;
    return { state: "idle", frame: pickFrame(spec.idle[frameIdx]), chargeGlow: 0 };
  }
  __name(resolveAnimatedMonsterFrame, "resolveAnimatedMonsterFrame");
  var ALL_COMBAT_STYLES = Object.freeze([
    "stab",
    "slash",
    "smash",
    "ranged",
    "magic_fire",
    "magic_water",
    "magic_nature"
  ]);
  var ALLY_FORMATIONS = [
    [{ x: 152, y: 192 }],
    [
      { x: 158, y: 168 },
      { x: 132, y: 206 }
    ],
    [
      { x: 162, y: 158 },
      { x: 118, y: 186 },
      { x: 156, y: 216 }
    ],
    [
      { x: 166, y: 150 },
      { x: 116, y: 172 },
      { x: 162, y: 196 },
      { x: 114, y: 218 }
    ],
    [
      { x: 168, y: 146 },
      { x: 116, y: 164 },
      { x: 164, y: 184 },
      { x: 114, y: 204 },
      { x: 160, y: 222 }
    ]
  ];
  var ENEMY_FORMATIONS = [
    [{ x: 326, y: 188 }],
    [
      { x: 322, y: 166 },
      { x: 350, y: 206 }
    ],
    [
      { x: 316, y: 152 },
      { x: 368, y: 186 },
      { x: 320, y: 222 }
    ],
    [
      { x: 314, y: 150 },
      { x: 364, y: 172 },
      { x: 318, y: 196 },
      { x: 366, y: 218 }
    ],
    [
      { x: 312, y: 146 },
      { x: 364, y: 164 },
      { x: 318, y: 184 },
      { x: 366, y: 204 },
      { x: 322, y: 222 }
    ]
  ];
  var ALLY_CAPE_TINTS = [
    [1, 0.96, 0.92],
    [0.64, 0.96, 1],
    [0.66, 1, 0.72],
    [1, 0.76, 0.92],
    [1, 0.88, 0.56]
  ];
  var COMBAT_UNIT_BAR_WIDTH = 36;
  function computeCombatUnitBarLayout(slot, shakeX = 0, shakeY = 0) {
    const width = COMBAT_UNIT_BAR_WIDTH;
    const x = Math.round(slot.x - width / 2) + shakeX;
    const barY = Math.min(LOGICAL_HEIGHT - 10, Math.round(slot.y + 4) + shakeY);
    return {
      x,
      barY,
      hpY: barY,
      mpY: barY + 5,
      castY: barY + 8,
      width
    };
  }
  __name(computeCombatUnitBarLayout, "computeCombatUnitBarLayout");
  function computeFormationSlots(count, side) {
    const clamped = Math.max(1, Math.min(5, Math.floor(count)));
    return side === "ally" ? ALLY_FORMATIONS[clamped - 1] : ENEMY_FORMATIONS[clamped - 1];
  }
  __name(computeFormationSlots, "computeFormationSlots");
  function isMeleeCombatStyle(style) {
    return style === "slash" || style === "smash" || style === "stab";
  }
  __name(isMeleeCombatStyle, "isMeleeCombatStyle");
  function assignAllyFormationSlots(allies, formationSlots) {
    if (allies.length === 0 || formationSlots.length === 0) return [];
    const usableSlots = allies.map(
      (_, i) => formationSlots[Math.min(i, formationSlots.length - 1)]
    );
    const meleeIndices = [];
    const rangedIndices = [];
    for (let i = 0; i < allies.length; i++) {
      if (isMeleeCombatStyle(allies[i].combatStyle)) {
        meleeIndices.push(i);
      } else {
        rangedIndices.push(i);
      }
    }
    const byFrontness = usableSlots.map((slot, idx) => ({ slot, idx })).sort((a, b) => b.slot.x - a.slot.x || a.slot.y - b.slot.y || a.idx - b.idx);
    const frontSlots = byFrontness.slice(0, meleeIndices.length).map((e) => e.slot).sort((a, b) => a.y - b.y || b.x - a.x);
    const backSlots = byFrontness.slice(meleeIndices.length).map((e) => e.slot).sort((a, b) => a.y - b.y || b.x - a.x);
    const assigned = new Array(allies.length);
    for (let i = 0; i < meleeIndices.length; i++) {
      assigned[meleeIndices[i]] = frontSlots[i];
    }
    for (let i = 0; i < rangedIndices.length; i++) {
      assigned[rangedIndices[i]] = backSlots[i];
    }
    return assigned;
  }
  __name(assignAllyFormationSlots, "assignAllyFormationSlots");
  var STATUS_EFFECT_DEFAULT_TTL = Object.freeze({
    burn: 4.5,
    freeze: 4,
    poison: 5.5,
    stun: 2.5,
    bleed: 4.5
  });
  var STATUS_EFFECT_PATTERNS = Object.freeze([
    ["burn", /fire|blaze|firestorm|fireball|flame|ignit|scorch|inferno|burn|pyro|combustion|灼烧|火焰|烈焰/],
    ["freeze", /frost|ice|blizzard|freeze|chilling|glacial|cryo|shatter|冰冻|寒冰|暴风雪|冰霜/],
    ["poison", /toxic|poison|venom|plague|blight|acid|rot|中毒|剧毒|毒液/],
    ["stun", /stun|stunning_blow|shield_bash|entangle|bash|shock|paralyz|daze|眩晕|缠绕|震慑/],
    ["bleed", /maim|bleed|puncture|rend|lacerat|hemorrhag|rupture|流血|撕裂|穿刺/]
  ]);
  function inferStatusEffectsFromAbility(abilityNameOrHrid) {
    if (!abilityNameOrHrid) return [];
    const norm = abilityNameOrHrid.trim().toLowerCase();
    if (!norm) return [];
    const out = [];
    for (const [kind, re] of STATUS_EFFECT_PATTERNS) {
      if (re.test(norm)) out.push(kind);
    }
    return out;
  }
  __name(inferStatusEffectsFromAbility, "inferStatusEffectsFromAbility");
  function applyEnemyStatusEffects(statusMap, enemyId, effects, ttlOverrides) {
    if (!enemyId || effects.length === 0) return;
    let list = statusMap.get(enemyId);
    if (!list) {
      list = [];
      statusMap.set(enemyId, list);
    }
    for (const kind of effects) {
      const ttl = ttlOverrides?.[kind] ?? STATUS_EFFECT_DEFAULT_TTL[kind];
      if (!(ttl > 0)) continue;
      const existing = list.find((e) => e.kind === kind);
      if (existing) {
        existing.remainingSec = Math.max(existing.remainingSec, ttl);
        existing.durationSec = Math.max(existing.durationSec, ttl);
      } else {
        list.push({ kind, remainingSec: ttl, durationSec: ttl });
      }
    }
  }
  __name(applyEnemyStatusEffects, "applyEnemyStatusEffects");
  function tickEnemyStatusEffects(statusMap, dtSec) {
    if (dtSec <= 0 || statusMap.size === 0) return;
    for (const [enemyId, list] of statusMap.entries()) {
      for (let i = list.length - 1; i >= 0; i--) {
        list[i].remainingSec -= dtSec;
        if (list[i].remainingSec <= 0) {
          list.splice(i, 1);
        }
      }
      if (list.length === 0) {
        statusMap.delete(enemyId);
      }
    }
  }
  __name(tickEnemyStatusEffects, "tickEnemyStatusEffects");
  function sortEntitiesByY(entities) {
    return [...entities].sort((a, b) => a.footY - b.footY);
  }
  __name(sortEntitiesByY, "sortEntitiesByY");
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
  __name(getWeaponFrameForTier, "getWeaponFrameForTier");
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
  __name(getWeaponGlowColor, "getWeaponGlowColor");
  function getStyleProjectileColor(style) {
    switch (style) {
      case "magic_fire":
        return [1, 0.48, 0.18];
      case "magic_water":
        return [0.28, 0.82, 1];
      case "magic_nature":
        return [0.28, 0.96, 0.48];
      case "ranged":
      default:
        return [0.96, 0.88, 0.62];
    }
  }
  __name(getStyleProjectileColor, "getStyleProjectileColor");
  function isAutoAttackName(name) {
    if (!name) return true;
    return /^(?:auto[_ ]?attack|自动攻击|普通攻击)$/i.test(name.trim());
  }
  __name(isAutoAttackName, "isAutoAttackName");
  function formatDamageGlyphString(event) {
    const amt = Math.max(0, Math.round(event.amount));
    if (event.source === "player" && event.isCrit) {
      return `CRIT ${amt}!`;
    }
    return `-${amt}`;
  }
  __name(formatDamageGlyphString, "formatDamageGlyphString");
  var BossArenaScene = class {
    static {
      __name(this, "BossArenaScene");
    }
    atlasId = "boss-arena";
    elapsed = 0;
    hitstopFrames = 0;
    shakeTimer = 0;
    shakeIntensity = 0;
    hitFlash = 0;
    playerAttackTimer = 0;
    bossRoarTimer = 0;
    bossHurtTimer = 0;
    bossHitFlashTimer = 0;
    bossRecoilTimer = 0;
    playerHurtTimer = 0;
    playerHitFlashTimer = 0;
    playerRecoilTimer = 0;
    lastProcessedEventId = 0;
    lastProcessedActionEventId = 0;
    lastSwingSeq = 0;
    lastBossSwingSeq = 0;
    sparks = [];
    floatingNumbers = [];
    projectiles = [];
    actorAnims = /* @__PURE__ */ new Map();
    enemyStatuses = /* @__PURE__ */ new Map();
    lastEnemyHp = /* @__PURE__ */ new Map();
    abilityVfx = new AbilityVfxEngine();
    lastExclusionBoxes = [];
    lastPlayerStyle = "slash";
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
      this.bossHitFlashTimer = 0;
      this.bossRecoilTimer = 0;
      this.playerHurtTimer = 0;
      this.playerHitFlashTimer = 0;
      this.playerRecoilTimer = 0;
      this.sparks.length = 0;
      this.floatingNumbers.length = 0;
      this.projectiles.length = 0;
      this.actorAnims.clear();
      this.enemyStatuses.clear();
      this.lastEnemyHp.clear();
      this.abilityVfx.clear();
    }
    enter(state) {
      this.reset();
      this.lastSwingSeq = state.combat.swingSeq;
      this.lastBossSwingSeq = state.combat.bossSwingSeq;
      const events = state.combat.events;
      this.lastProcessedEventId = events.length > 0 ? events[events.length - 1].id : 0;
      const aEvents = state.combat.actionEvents;
      this.lastProcessedActionEventId = aEvents.length > 0 ? aEvents[aEvents.length - 1].id : 0;
    }
    exit() {
      this.reset();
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
    getAbilityVfxCount() {
      return this.abilityVfx.getActiveCount();
    }
    getAbilityVfxEngine() {
      return this.abilityVfx;
    }
    getEnemyStatusEffects(enemyId) {
      return this.enemyStatuses.get(enemyId) ?? [];
    }
    hasEnemyStatus(enemyId, kind) {
      const list = this.enemyStatuses.get(enemyId);
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        if (list[i].kind === kind) return true;
      }
      return false;
    }
    getOrCreateAnim(actor) {
      let anim = this.actorAnims.get(actor.id);
      if (!anim) {
        anim = {
          attackTimer: 0,
          hurtTimer: 0,
          hitFlashTimer: 0,
          recoilTimer: 0,
          style: actor.combatStyle,
          lastCastSeq: actor.castSeq,
          vfxCooldown: 0
        };
        this.actorAnims.set(actor.id, anim);
      }
      return anim;
    }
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
      const allies = combat.allies;
      const enemies = combat.enemies;
      this.lastPlayerStyle = allies[0]?.combatStyle ?? classifyCombatStyle(combat.equipment.weaponHrid);
      const rawAllySlots = computeFormationSlots(Math.max(1, allies.length), "ally");
      const allySlots = allies.length > 0 ? assignAllyFormationSlots(allies, rawAllySlots) : rawAllySlots;
      const enemySlots = computeFormationSlots(Math.max(1, enemies.length), "enemy");
      this.lastExclusionBoxes = allies.length > 0 || enemies.length > 0 ? buildActorUiExclusionBoxes(
        allies.length > 0 ? allySlots : [],
        enemies.length > 0 ? enemySlots : []
      ) : [];
      const currentEnemyIds = /* @__PURE__ */ new Set();
      for (const enemy of enemies) {
        currentEnemyIds.add(enemy.id);
        const prevHp = this.lastEnemyHp.get(enemy.id);
        if (!enemy.alive) {
          this.enemyStatuses.delete(enemy.id);
        } else {
          if (prevHp !== void 0 && prevHp <= 0 && enemy.hp > 0) {
            this.enemyStatuses.delete(enemy.id);
          }
          if (enemy.debuffs && enemy.debuffs.length > 0) {
            for (const debuff of enemy.debuffs) {
              const inferred = inferStatusEffectsFromAbility(debuff);
              if (inferred.length > 0) {
                applyEnemyStatusEffects(this.enemyStatuses, enemy.id, inferred);
              }
            }
          }
        }
        this.lastEnemyHp.set(enemy.id, enemy.hp);
      }
      for (const trackedId of this.enemyStatuses.keys()) {
        if (!currentEnemyIds.has(trackedId)) {
          this.enemyStatuses.delete(trackedId);
        }
      }
      for (const trackedId of this.lastEnemyHp.keys()) {
        if (!currentEnemyIds.has(trackedId)) {
          this.lastEnemyHp.delete(trackedId);
        }
      }
      for (const ev of combat.events) {
        if (ev.id <= this.lastProcessedEventId) continue;
        this.lastProcessedEventId = ev.id;
        this.applyCombatEvent(ev);
      }
      const slotById = /* @__PURE__ */ new Map();
      allies.forEach((a, i) => slotById.set(a.id, allySlots[Math.min(i, allySlots.length - 1)]));
      enemies.forEach((e, i) => slotById.set(e.id, enemySlots[Math.min(i, enemySlots.length - 1)]));
      const primaryEnemy = enemies.find((e) => e.alive) ?? enemies[0];
      const primaryAlly = allies.find((a) => a.alive) ?? allies[0];
      for (const aev of combat.actionEvents) {
        if (aev.id <= this.lastProcessedActionEventId) continue;
        this.lastProcessedActionEventId = aev.id;
        this.applyActionEvent(aev, slotById, primaryAlly, primaryEnemy);
      }
      for (const actor of [...allies, ...enemies]) {
        const anim = this.getOrCreateAnim(actor);
        anim.style = actor.combatStyle;
        if (!actor.alive) continue;
        const fromSlot = slotById.get(actor.id);
        const target = actor.isAlly ? primaryEnemy : primaryAlly;
        const toSlot = target ? slotById.get(target.id) : void 0;
        if (actor.castSeq > anim.lastCastSeq) {
          anim.lastCastSeq = actor.castSeq;
          anim.attackTimer = actor.isAlly ? 0.36 : ANIMATED_MONSTER_ATTACK_DURATION;
          if (fromSlot && toSlot) {
            this.triggerActorAttackVisual(actor, fromSlot, toSlot, target?.id);
          }
        } else if (actor.castingAbilityName && !isAutoAttackName(actor.castingAbilityName) && actor.castProgress >= 0.45 && anim.vfxCooldown <= 0 && fromSlot && toSlot) {
          anim.attackTimer = 0.32;
          anim.vfxCooldown = 0.75;
          this.abilityVfx.spawn({
            abilityName: actor.castingAbilityName,
            fromX: fromSlot.x,
            fromY: fromSlot.y,
            toX: toSlot.x,
            toY: toSlot.y,
            isAlly: actor.isAlly,
            targetId: target?.id,
            combatStyle: actor.combatStyle
          });
          if (actor.isAlly && target?.alive) {
            const inferred = inferStatusEffectsFromAbility(actor.castingAbilityName);
            if (inferred.length > 0) {
              applyEnemyStatusEffects(this.enemyStatuses, target.id, inferred);
            }
          }
        }
      }
    }
    applyActionEvent(ev, slotById, primaryAlly, primaryEnemy) {
      const fromSlot = slotById.get(ev.actorId) ?? (ev.isAlly ? { x: this.playerBaseX, y: this.playerBaseY } : { x: this.bossBaseX, y: this.bossBaseY });
      const targetId = ev.targetId ?? (ev.isAlly ? primaryEnemy?.id : primaryAlly?.id) ?? "";
      const toSlot = slotById.get(targetId) ?? (ev.isAlly ? { x: this.bossBaseX, y: this.bossBaseY } : { x: this.playerBaseX, y: this.playerBaseY });
      const anim = this.actorAnims.get(ev.actorId);
      const kind = ev.kind;
      if (kind === "heal") {
        if (ev.abilityName && !isAutoAttackName(ev.abilityName)) {
          this.abilityVfx.spawn({
            abilityName: ev.abilityName,
            fromX: fromSlot.x,
            fromY: fromSlot.y,
            toX: fromSlot.x,
            toY: fromSlot.y,
            isAlly: ev.isAlly
          });
        }
        if (ev.amount > 0) {
          this.pushFloatingDamage({
            text: `+${Math.round(ev.amount)}`,
            preferX: fromSlot.x,
            preferY: Math.max(134, Math.min(184, fromSlot.y - 34)),
            r: 0.34,
            g: 0.98,
            b: 0.56,
            scale: 1,
            maxLife: 0.95
          });
        }
        return;
      }
      if (kind !== "damage" && kind !== "crit") {
        if (anim) {
          anim.attackTimer = ev.isAlly ? 0.38 : ANIMATED_MONSTER_ATTACK_DURATION;
          anim.style = ev.combatStyle;
        }
        if (!isAutoAttackName(ev.abilityName)) {
          this.abilityVfx.spawn({
            abilityName: ev.abilityName,
            fromX: fromSlot.x,
            fromY: fromSlot.y,
            toX: toSlot.x,
            toY: toSlot.y,
            isAlly: ev.isAlly,
            targetId,
            isCrit: ev.isCrit,
            amount: ev.amount,
            combatStyle: ev.combatStyle
          });
          if (ev.isAlly && targetId && (!primaryEnemy || targetId !== primaryEnemy.id || primaryEnemy.alive)) {
            const inferred = inferStatusEffectsFromAbility(ev.abilityName);
            if (inferred.length > 0) {
              applyEnemyStatusEffects(this.enemyStatuses, targetId, inferred);
            }
          }
        } else {
          this.spawnStyleAutoVisual(
            ev.combatStyle,
            fromSlot,
            toSlot,
            ev.isAlly,
            targetId,
            Boolean(ev.isCrit)
          );
        }
      }
      if (kind === "damage" || kind === "crit" || kind === void 0) {
        const targetAnim = targetId ? this.actorAnims.get(targetId) : void 0;
        if (targetAnim) {
          targetAnim.hurtTimer = 0.24;
          targetAnim.hitFlashTimer = 0.08;
          targetAnim.recoilTimer = 0.04;
        }
        const isHeavyHit = Boolean(ev.isCrit || ev.amount >= HEAVY_CRIT_DAMAGE_THRESHOLD);
        if (isAutoAttackName(ev.abilityName)) {
          this.abilityVfx.spawnAutoAttack({
            combatStyle: ev.combatStyle,
            fromX: fromSlot.x,
            fromY: fromSlot.y,
            toX: toSlot.x,
            toY: toSlot.y - 22,
            isAlly: ev.isAlly,
            targetId,
            isCrit: Boolean(ev.isCrit)
          });
        } else {
          this.abilityVfx.spawnHitSpark(toSlot.x, toSlot.y - 22, ev.isAlly, isHeavyHit);
          if (ev.isAlly && targetId && (!primaryEnemy || targetId !== primaryEnemy.id || primaryEnemy.alive)) {
            const inferred = inferStatusEffectsFromAbility(ev.abilityName);
            if (inferred.length > 0) {
              applyEnemyStatusEffects(this.enemyStatuses, targetId, inferred);
            }
          }
        }
        if (isHeavyHit) {
          this.hitstopFrames = Math.max(this.hitstopFrames, 2);
          this.shakeTimer = Math.max(this.shakeTimer, 0.16);
          this.shakeIntensity = Math.max(this.shakeIntensity, 2);
          this.hitFlash = Math.max(this.hitFlash, 0.72);
          this.spawnSparks(toSlot.x, toSlot.y - 24, 10, "spark_gold");
        } else if (kind === "damage") {
          this.shakeTimer = Math.max(this.shakeTimer, 0.08);
          this.shakeIntensity = Math.max(this.shakeIntensity, 1);
          this.spawnSparks(toSlot.x, toSlot.y - 24, 6, ev.isAlly ? "spark_cyan" : "spark_crimson");
        }
      }
      if (ev.amount > 0) {
        const isCrit = Boolean(ev.isCrit);
        this.pushFloatingDamage({
          text: isCrit ? `CRIT ${Math.round(ev.amount)}!` : `-${Math.round(ev.amount)}`,
          preferX: 238,
          preferY: 152,
          r: isCrit ? CRIT_DIGITS_COLOR[0] : ev.isAlly ? 0.96 : 1,
          g: isCrit ? CRIT_DIGITS_COLOR[1] : ev.isAlly ? 0.98 : 0.42,
          b: isCrit ? CRIT_DIGITS_COLOR[2] : ev.isAlly ? 0.92 : 0.48,
          scale: isCrit ? 1.25 : 1,
          maxLife: isCrit ? 1.08 : 1,
          isCrit,
          badgeColor: isCrit ? CRIT_BADGE_COLOR : void 0
        });
      }
    }
    pushFloatingDamage(opts) {
      const pos = resolveFloatingTextPosition({
        text: opts.text,
        scale: opts.scale,
        preferX: opts.preferX,
        preferY: opts.preferY,
        exclusionBoxes: this.lastExclusionBoxes,
        existing: this.floatingNumbers
      });
      this.floatingNumbers.push({
        text: opts.text,
        x: pos.x,
        y: pos.y,
        vy: opts.isCrit ? -12 : -10,
        life: 0,
        maxLife: opts.maxLife,
        r: opts.r,
        g: opts.g,
        b: opts.b,
        scale: opts.scale,
        isCrit: opts.isCrit,
        badgeColor: opts.badgeColor
      });
      if (this.floatingNumbers.length > 16) {
        this.floatingNumbers.splice(0, this.floatingNumbers.length - 16);
      }
    }
    triggerActorAttackVisual(actor, from, to, targetId) {
      if (actor.castingAbilityName && !isAutoAttackName(actor.castingAbilityName)) {
        this.abilityVfx.spawn({
          abilityName: actor.castingAbilityName,
          fromX: from.x,
          fromY: from.y,
          toX: to.x,
          toY: to.y,
          isAlly: actor.isAlly,
          targetId,
          combatStyle: actor.combatStyle
        });
      } else {
        this.spawnStyleAutoVisual(actor.combatStyle, from, to, actor.isAlly, targetId);
      }
    }
    spawnStyleAutoVisual(style, from, to, isAlly = true, targetId, isCrit = false) {
      this.abilityVfx.spawnAutoAttack({
        combatStyle: style,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y - 22,
        isAlly,
        targetId,
        isCrit
      });
      if (style === "ranged" || style === "magic_fire" || style === "magic_water" || style === "magic_nature") {
        const [r, g, b] = getStyleProjectileColor(style);
        this.projectiles.push({
          fromX: from.x + (to.x >= from.x ? 12 : -12),
          fromY: from.y - 22,
          toX: to.x,
          toY: to.y - 20,
          life: 0,
          maxLife: style === "ranged" ? 0.24 : 0.34,
          r,
          g,
          b,
          kind: style === "ranged" ? "arrow" : "bolt"
        });
        if (this.projectiles.length > 16) {
          this.projectiles.splice(0, this.projectiles.length - 16);
        }
      } else if (style === "smash") {
        this.shakeTimer = Math.max(this.shakeTimer, 0.14);
        this.shakeIntensity = Math.max(this.shakeIntensity, 2);
        this.spawnSparks(to.x - 8, to.y - 12, 8, "spark_gold");
      } else if (style === "stab") {
        this.spawnSparks(to.x - 10, to.y - 22, 6, "spark_cyan");
      } else {
        this.spawnSparks(to.x - 10, to.y - 22, 7, "spark_gold");
      }
    }
    applyCombatEvent(ev) {
      const text = formatDamageGlyphString(ev);
      if (ev.source === "player") {
        this.playerAttackTimer = 0.36;
        this.bossHurtTimer = 0.24;
        this.bossHitFlashTimer = 0.08;
        this.bossRecoilTimer = 0.04;
        const isHeavy = ev.isCrit || ev.amount >= 400;
        if (isHeavy) {
          this.hitstopFrames = 3;
          this.shakeTimer = 0.22;
          this.shakeIntensity = 3;
          this.hitFlash = 0.85;
        } else {
          this.shakeTimer = 0.1;
          this.shakeIntensity = 1;
        }
        this.abilityVfx.spawnAutoAttack({
          combatStyle: this.lastPlayerStyle,
          fromX: this.playerBaseX,
          fromY: this.playerBaseY,
          toX: this.bossBaseX - 14,
          toY: this.bossBaseY - 26,
          isAlly: true,
          isCrit: ev.isCrit
        });
        this.spawnSparks(
          this.bossBaseX - 18,
          this.bossBaseY - 32,
          isHeavy ? 14 : 7,
          isHeavy ? "spark_gold" : "spark_cyan"
        );
        this.pushFloatingDamage({
          text,
          preferX: this.lastExclusionBoxes.length > 0 ? 238 : this.bossBaseX - 18,
          preferY: this.lastExclusionBoxes.length > 0 ? 148 : Math.max(136, this.bossBaseY - 42),
          r: ev.isCrit ? CRIT_DIGITS_COLOR[0] : 0.96,
          g: ev.isCrit ? CRIT_DIGITS_COLOR[1] : 0.96,
          b: ev.isCrit ? CRIT_DIGITS_COLOR[2] : 1,
          scale: ev.isCrit ? 1.25 : 1,
          maxLife: ev.isCrit ? 1.1 : 1.05,
          isCrit: ev.isCrit,
          badgeColor: ev.isCrit ? CRIT_BADGE_COLOR : void 0
        });
      } else {
        this.bossRoarTimer = 0.6;
        this.playerHurtTimer = 0.24;
        this.playerHitFlashTimer = 0.08;
        this.playerRecoilTimer = 0.04;
        if (ev.isAoE) {
          this.hitstopFrames = 2;
          this.shakeTimer = 0.24;
          this.shakeIntensity = 3;
          this.abilityVfx.spawn({
            abilityName: "void",
            fromX: this.bossBaseX,
            fromY: this.bossBaseY,
            toX: this.playerBaseX,
            toY: this.playerBaseY,
            isAlly: false
          });
        } else {
          this.shakeTimer = 0.12;
          this.shakeIntensity = 2;
          this.abilityVfx.spawnHitSpark(this.playerBaseX + 4, this.playerBaseY - 24, false);
        }
        this.spawnSparks(
          this.playerBaseX + 6,
          this.playerBaseY - 26,
          ev.isAoE ? 12 : 6,
          "spark_crimson"
        );
        this.pushFloatingDamage({
          text,
          preferX: this.lastExclusionBoxes.length > 0 ? 228 : this.playerBaseX - 6,
          preferY: this.lastExclusionBoxes.length > 0 ? 166 : Math.max(146, this.playerBaseY - 28),
          r: 1,
          g: 0.38,
          b: 0.48,
          scale: 1,
          maxLife: 0.95
        });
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
      this.bossHitFlashTimer = Math.max(0, this.bossHitFlashTimer - dt);
      this.bossRecoilTimer = Math.max(0, this.bossRecoilTimer - dt);
      this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt);
      this.playerHitFlashTimer = Math.max(0, this.playerHitFlashTimer - dt);
      this.playerRecoilTimer = Math.max(0, this.playerRecoilTimer - dt);
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
      for (const anim of this.actorAnims.values()) {
        anim.attackTimer = Math.max(0, anim.attackTimer - dt);
        anim.hurtTimer = Math.max(0, anim.hurtTimer - dt);
        anim.hitFlashTimer = Math.max(0, anim.hitFlashTimer - dt);
        anim.recoilTimer = Math.max(0, anim.recoilTimer - dt);
        anim.vfxCooldown = Math.max(0, anim.vfxCooldown - dt);
      }
      tickEnemyStatusEffects(this.enemyStatuses, dt);
      this.abilityVfx.update(dt, (impact) => {
        if (impact.targetId) {
          const targetAnim = this.actorAnims.get(impact.targetId);
          if (targetAnim) {
            targetAnim.hitFlashTimer = 0.08;
            targetAnim.recoilTimer = 0.04;
            targetAnim.hurtTimer = Math.max(targetAnim.hurtTimer, 0.16);
          }
        }
        if (impact.tier >= 3 || impact.isCrit) {
          this.shakeTimer = Math.max(this.shakeTimer, 0.2);
          this.shakeIntensity = Math.max(this.shakeIntensity, 3);
          this.hitFlash = Math.max(this.hitFlash, 0.85);
        } else if (impact.tier === 2 && !impact.vfx.spec.selfTarget) {
          this.shakeTimer = Math.max(this.shakeTimer, 0.09);
          this.shakeIntensity = Math.max(this.shakeIntensity, 1);
        }
      });
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.spawnSparks(p.toX, p.toY, 5, "spark_cyan");
          this.projectiles.splice(i, 1);
        }
      }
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
    render(batcher, atlasOrState, maybeState, secondary, extras, options) {
      const primaryAtlas = maybeState ? atlasOrState : null;
      const state = maybeState ?? atlasOrState;
      const itemAtlas = options?.itemAtlas ?? null;
      const biome = getCombatBiome(state.combat.combatZoneId);
      const t2 = this.elapsed;
      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        const mag = Math.max(1, Math.round(this.shakeIntensity * (this.shakeTimer / 0.22)));
        shakeX = Math.round(Math.sin(t2 * 74) * mag);
        shakeY = Math.round(Math.cos(t2 * 92) * mag);
      }
      const isAstral = biome.backdropArchetype === "astral_arena";
      const backdropFrame = getBackdropFrameForArchetype(biome.backdropArchetype);
      const hasBackdropFrame = Boolean(primaryAtlas?.manifest.frames[backdropFrame]);
      const parallaxX = isAstral ? Math.round(Math.sin(t2 * 0.25) * 2) : 0;
      if (hasBackdropFrame) {
        batcher.drawSprite({
          frame: backdropFrame,
          x: parallaxX + shakeX,
          y: shakeY,
          r: biome.skyTint[0],
          g: biome.skyTint[1],
          b: biome.skyTint[2]
        });
      } else {
        this.drawProceduralBackdropFallback(batcher, biome, shakeX, shakeY);
      }
      if (isAstral) {
        batcher.drawSprite({
          frame: "arena_floor",
          x: this.arenaCenterX + shakeX,
          y: this.arenaCenterY + shakeY,
          r: biome.floorTint[0],
          g: biome.floorTint[1],
          b: biome.floorTint[2]
        });
      }
      this.drawBiomeProps(batcher, biome, t2, shakeX, shakeY);
      batcher.flushAlpha();
      if (isAstral) {
        const runePulse = 0.45 + 0.2 * Math.sin(t2 * 2.2);
        batcher.drawSprite({
          frame: "rune_seal",
          x: this.arenaCenterX + shakeX,
          y: this.arenaCenterY - 2 + shakeY,
          r: biome.runeColor[0],
          g: biome.runeColor[1],
          b: biome.runeColor[2],
          a: runePulse,
          additive: true
        });
        batcher.flushAdditive();
      }
      const allies = state.combat.allies;
      const enemies = state.combat.enemies;
      const useMultiActor = allies.length > 0 && enemies.length > 0;
      const rawAllySlots = computeFormationSlots(Math.max(1, allies.length), "ally");
      const allySlots = allies.length > 0 ? assignAllyFormationSlots(allies, rawAllySlots) : rawAllySlots;
      const enemySlots = computeFormationSlots(Math.max(1, enemies.length), "enemy");
      const bannerMode = Boolean(options?.bannerMode);
      const aoe = state.combat.aoeTelegraph;
      const weaponTier = state.combat.equipment.weaponTier;
      const [wR, wG, wB] = getWeaponGlowColor(weaponTier);
      const primaryAllyPos = allySlots[0] ?? { x: this.playerBaseX, y: this.playerBaseY };
      const primaryEnemyPos = enemySlots[0] ?? { x: this.bossBaseX, y: this.bossBaseY };
      batcher.drawArenaShaderFx({
        time: t2,
        arenaCenterX: this.arenaCenterX + shakeX,
        arenaCenterY: this.arenaCenterY + shakeY,
        bossX: primaryEnemyPos.x + shakeX,
        bossY: primaryEnemyPos.y - 36 + shakeY,
        playerX: primaryAllyPos.x + 10 + shakeX,
        playerY: primaryAllyPos.y - 24 + shakeY,
        weaponGlowR: wR,
        weaponGlowG: wG,
        weaponGlowB: wB,
        bossAuraIntensity: this.bossRoarTimer > 0 ? 1.35 : 0.95,
        hitFlash: this.hitFlash,
        aoeActive: Boolean(aoe?.active),
        aoeProgress: aoe?.progress ?? 0,
        aoeKind: aoe?.kind ?? "ring",
        aoeCenterX: (aoe?.x ?? primaryAllyPos.x) + shakeX,
        aoeCenterY: (aoe?.y ?? primaryAllyPos.y) + shakeY,
        aoeRadius: aoe?.radius ?? 74,
        runeIntensity: isAstral ? 1 : biome.propStyle === "labyrinth_sconces" ? 0.55 : 0,
        sconceIntensity: isAstral ? 1 : biome.propStyle === "labyrinth_sconces" ? 1.25 : 0,
        runeColor: biome.runeColor,
        primaryLightColor: biome.primaryLightColor,
        secondaryLightColor: biome.secondaryLightColor
      });
      if (useMultiActor) {
        allies.forEach((ally, idx) => {
          const slot = allySlots[Math.min(idx, allySlots.length - 1)];
          batcher.drawSprite({
            frame: "player_shadow",
            x: slot.x + 2 + shakeX,
            y: slot.y + 2 + shakeY,
            a: ally.alive ? 0.9 : 0.45
          });
        });
        enemies.forEach((enemy, idx) => {
          const slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
          batcher.drawSprite({
            frame: "player_shadow",
            x: slot.x + 2 + shakeX,
            y: slot.y + 2 + shakeY,
            scaleX: enemies.length === 1 ? 2 : 1,
            scaleY: 1,
            a: enemy.alive ? 0.92 : 0.45
          });
        });
      } else {
        batcher.drawSprite({
          frame: "player_shadow",
          x: this.playerBaseX + 3 + shakeX,
          y: this.playerBaseY + 2 + shakeY
        });
        batcher.drawSprite({
          frame: "boss_shadow",
          x: this.bossBaseX + 6 + shakeX,
          y: this.bossBaseY + 4 + shakeY
        });
      }
      const bodyFrame = Math.floor(t2 * 2.2) % 2;
      const capeFrame = Math.floor(t2 * 5) % 2;
      const entities = isAstral ? [
        {
          id: "pillar_left",
          footY: 142,
          atlasKind: "arena",
          draw: /* @__PURE__ */ __name((b, sx, sy) => {
            b.drawSprite({
              frame: "pillar_left",
              x: 64 + sx,
              y: 158 + sy,
              r: biome.pillarTint[0],
              g: biome.pillarTint[1],
              b: biome.pillarTint[2]
            });
          }, "draw")
        },
        {
          id: "pillar_right",
          footY: 142,
          atlasKind: "arena",
          draw: /* @__PURE__ */ __name((b, sx, sy) => {
            b.drawSprite({
              frame: "pillar_right",
              x: 416 + sx,
              y: 158 + sy,
              r: biome.pillarTint[0],
              g: biome.pillarTint[1],
              b: biome.pillarTint[2]
            });
          }, "draw")
        }
      ] : [];
      const monstersAtlas = secondary?.atlas ?? null;
      const hasMonsterSprite = /* @__PURE__ */ __name((slug) => {
        if (!monstersAtlas || !slug) return null;
        return resolveMonsterFrame(slug, monstersAtlas.manifest.frames, biome.defaultMonsters[0]);
      }, "hasMonsterSprite");
      if (useMultiActor) {
        const selfAllyIdx = resolveSelfAllyIndex(allies, state.characterName);
        allies.forEach((ally, idx) => {
          const isSelf = idx === selfAllyIdx;
          const slot = allySlots[Math.min(idx, allySlots.length - 1)];
          const anim = this.actorAnims.get(ally.id);
          const atkT = Math.max(anim?.attackTimer ?? 0, isSelf ? this.playerAttackTimer : 0);
          const hurtT = Math.max(anim?.hurtTimer ?? 0, isSelf ? this.playerHurtTimer : 0);
          const hitFlashT = Math.max(anim?.hitFlashTimer ?? 0, isSelf ? this.playerHitFlashTimer : 0);
          const recoilT = Math.max(anim?.recoilTimer ?? 0, isSelf ? this.playerRecoilTimer : 0);
          const [lungeX, lungeY] = this.computeStyleLunge(ally.combatStyle, atkT, true);
          const recoilX = ally.alive && recoilT > 0 ? -3 : 0;
          const capeTint = ALLY_CAPE_TINTS[idx % ALLY_CAPE_TINTS.length];
          const flash = !ally.alive ? 0.45 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.38 : 1;
          const alpha = ally.alive ? 1 : 0.6;
          const bob = ally.alive ? Math.round(Math.sin(t2 * 2.8 + idx * 1.3) * 1) : 4;
          entities.push({
            id: ally.id,
            footY: slot.y,
            atlasKind: "arena",
            draw: /* @__PURE__ */ __name((b, sx, sy) => {
              const px = slot.x + (ally.alive ? lungeX : 0) + recoilX + sx;
              const py = slot.y + (ally.alive ? lungeY : 0) + bob + sy;
              const scaleY = ally.alive ? 1 : 0.72;
              const isAtk = ally.alive && atkT > 0;
              const prefix = getHeroSpritePrefixForStyle(ally.combatStyle);
              const allyAvatarHrid = isSelf ? ally.avatarHrid ?? state.avatarHrid : ally.avatarHrid;
              const allyOutfitHrid = isSelf ? ally.avatarOutfitHrid ?? state.avatarOutfitHrid : ally.avatarOutfitHrid;
              const allyEquipment = ally.equipment ?? (isSelf ? state.equipment : null);
              const canRenderPaperDoll = isSelf || options?.appearanceMode === "cosmetic" && Boolean(allyAvatarHrid || allyOutfitHrid) || Boolean(allyEquipment);
              const drewPaperDoll = canRenderPaperDoll && renderPaperDollHero(b, {
                x: px,
                y: py,
                elapsed: t2,
                equipment: allyEquipment,
                itemAtlas,
                paperDollAtlas: options?.paperDollAtlas ?? null,
                appearanceMode: options?.appearanceMode,
                avatarAtlas: options?.avatarAtlas ?? null,
                avatarHrid: allyAvatarHrid,
                avatarOutfitHrid: allyOutfitHrid,
                choreography: "strike_forge",
                swingPhase: isAtk ? Math.min(1, atkT / 0.36) : 0,
                isActing: isAtk,
                scaleY,
                flash,
                alpha,
                bannerMode,
                combatLean: true,
                isHurt: ally.alive && (hurtT > 0 || recoilT > 0),
                weaponEnhancementOverride: isSelf || allyEquipment ? void 0 : ally.weaponEnhancement ?? 0
              });
              if (drewPaperDoll) {
              } else if (prefix === "player_body") {
                b.drawSprite({
                  frame: capeFrame === 0 ? "player_cape_0" : "player_cape_1",
                  x: px,
                  y: py,
                  scaleY,
                  r: capeTint[0] * flash,
                  g: capeTint[1] * flash,
                  b: capeTint[2] * flash,
                  a: alpha
                });
                const bodySprite = isAtk ? atkT > 0.16 ? "player_body_attack_1" : "player_body_attack_0" : bodyFrame === 0 ? "player_body_idle_0" : "player_body_idle_1";
                b.drawSprite({
                  frame: bodySprite,
                  x: px,
                  y: py,
                  scaleY,
                  r: flash,
                  g: flash,
                  b: flash,
                  a: alpha
                });
                b.drawSprite({
                  frame: getWeaponFrameForTier(ally.weaponTier),
                  x: px + (isAtk ? 4 : 0),
                  y: py + (isAtk ? -2 : 0),
                  scaleY,
                  r: flash,
                  g: flash,
                  b: flash,
                  a: alpha
                });
              } else {
                const classFrame = isAtk ? atkT > 0.16 ? `${prefix}_attack_1` : `${prefix}_attack_0` : bodyFrame === 0 ? `${prefix}_idle_0` : `${prefix}_idle_1`;
                let cr = 1;
                let cg = 1;
                let cb = 1;
                if (ally.combatStyle === "magic_fire") {
                  cr = 1;
                  cg = 0.78;
                  cb = 0.72;
                } else if (ally.combatStyle === "magic_water") {
                  cr = 0.82;
                  cg = 0.94;
                  cb = 1;
                }
                b.drawSprite({
                  frame: classFrame,
                  x: px,
                  y: py,
                  scaleY,
                  r: cr * flash,
                  g: cg * flash,
                  b: cb * flash,
                  a: alpha
                });
              }
              if (isAtk && ally.combatStyle === "stab") {
                b.drawRect(px + 14, py - 24, 26, 2, 0.72, 0.96, 1, 0.92, true);
              } else if (isAtk && ally.combatStyle === "magic_nature") {
                b.drawRect(px + 10, py - 42, 6, 6, 0.34, 1, 0.56, 0.9, true);
              } else if (isAtk && ally.combatStyle === "magic_fire") {
                b.drawRect(px + 10, py - 42, 6, 6, 1, 0.56, 0.22, 0.9, true);
              } else if (isAtk && ally.combatStyle === "magic_water") {
                b.drawRect(px + 10, py - 42, 6, 6, 0.32, 0.86, 1, 0.9, true);
              }
            }, "draw")
          });
        });
        const monsterPixelAtlas = options?.monsterAtlas ?? null;
        const glCtx = typeof batcher.getWebGLContext === "function" ? batcher.getWebGLContext() : null;
        enemies.forEach((enemy, idx) => {
          const slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
          const anim = this.actorAnims.get(enemy.id);
          const atkT = anim?.attackTimer ?? 0;
          const hurtT = Math.max(anim?.hurtTimer ?? 0, idx === 0 ? this.bossHurtTimer : 0);
          const hitFlashT = Math.max(anim?.hitFlashTimer ?? 0, idx === 0 ? this.bossHitFlashTimer : 0);
          const recoilT = Math.max(anim?.recoilTimer ?? 0, idx === 0 ? this.bossRecoilTimer : 0);
          const [lungeX, lungeY] = this.computeStyleLunge(enemy.combatStyle, atkT, false);
          const canonicalSlug = normalizeMonsterSlug(enemy.monsterId) ?? normalizeMonsterSlug(biome.defaultMonsters[0]);
          const animFrameParams = {
            alive: enemy.alive,
            elapsed: t2,
            actorIdx: idx,
            attackTimer: atkT,
            attackDuration: ANIMATED_MONSTER_ATTACK_DURATION,
            hurtTimer: hurtT,
            recoilTimer: recoilT,
            castProgress: enemy.castProgress
          };
          let animResolved = null;
          let animAtlasKind = ANIMATED_MONSTER_ATLAS_IDS[0];
          if (canonicalSlug && extras) {
            for (const id of ANIMATED_MONSTER_ATLAS_IDS) {
              const binding = extras.get(id);
              if (!binding) continue;
              const resolved = resolveAnimatedMonsterFrame(
                canonicalSlug,
                binding.atlas.manifest,
                animFrameParams
              );
              if (resolved) {
                animResolved = resolved;
                animAtlasKind = id;
                break;
              }
            }
          }
          const isDowned = !enemy.alive;
          const isFrozen = enemy.alive && this.hasEnemyStatus(enemy.id, "freeze");
          const freezeR = isFrozen ? 0.78 : 1;
          const freezeG = isFrozen ? 0.94 : 1;
          const freezeB = isFrozen ? 1.16 : 1;
          if (animResolved) {
            const resolvedAnim = animResolved;
            const isFloating = canonicalSlug !== null && FLOATING_ANIMATED_MONSTERS.has(canonicalSlug);
            const animBob = isDowned ? 4 : isFloating ? Math.round(Math.sin(t2 * 2.4 + idx * 1.1)) : 0;
            entities.push({
              id: enemy.id,
              footY: slot.y,
              atlasKind: animAtlasKind,
              draw: /* @__PURE__ */ __name((b, sx, sy) => {
                const recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0;
                const ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx;
                const ey = slot.y + (enemy.alive ? lungeY : 0) + animBob + sy;
                const glow = resolvedAnim.chargeGlow > 0 ? 1 + resolvedAnim.chargeGlow * 0.22 : 1;
                const r = (isDowned ? 0.62 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : glow) * freezeR;
                const g = (isDowned ? 0.64 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : glow) * freezeG;
                const bl = (isDowned ? 0.74 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : glow) * freezeB;
                b.drawSprite({
                  frame: resolvedAnim.frame,
                  x: ex,
                  y: ey,
                  scaleX: 1,
                  scaleY: isDowned ? 0.72 : 1,
                  r,
                  g,
                  b: bl,
                  a: isDowned ? 0.78 : 1
                });
              }, "draw")
            });
            return;
          }
          const hiBitSlot = monsterPixelAtlas && canonicalSlug ? monsterPixelAtlas.requestOrGet(glCtx, canonicalSlug) : null;
          const spriteSlug = hasMonsterSprite(enemy.monsterId);
          const bob = enemy.alive ? Math.round(Math.sin(t2 * 2.5 + idx * 1.7) * 2) : 6;
          if (hiBitSlot && monsterPixelAtlas && typeof batcher.drawMonsterSprite === "function") {
            entities.push({
              id: enemy.id,
              footY: slot.y,
              atlasKind: "arena",
              draw: /* @__PURE__ */ __name((b, sx, sy) => {
                const recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0;
                const ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx;
                const ey = slot.y + (enemy.alive ? lungeY : 0) + bob + sy;
                const r = (isDowned ? 0.62 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1) * freezeR;
                const g = (isDowned ? 0.64 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1) * freezeG;
                const bl = (isDowned ? 0.74 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1) * freezeB;
                const breathe = enemy.alive ? Math.sin(t2 * 2.8 + idx * 1.7) : 0;
                const msx = enemy.alive ? atkT > 0 ? 1.06 : 1 - 0.015 * breathe : 1;
                const msy = isDowned ? 0.72 : atkT > 0 ? 0.94 : 1 + 0.02 * breathe;
                b.drawMonsterSprite({
                  atlas: monsterPixelAtlas,
                  slot: hiBitSlot,
                  x: ex,
                  y: ey,
                  scaleX: msx,
                  scaleY: msy,
                  flipX: false,
                  r,
                  g,
                  b: bl,
                  a: isDowned ? 0.78 : 1
                });
              }, "draw")
            });
          } else if (spriteSlug && secondary) {
            entities.push({
              id: enemy.id,
              footY: slot.y,
              atlasKind: "monsters",
              draw: /* @__PURE__ */ __name((b, sx, sy) => {
                const recoilX = enemy.alive && recoilT > 0 ? 4 : hurtT > 0 ? 2 : 0;
                const ex = slot.x + (enemy.alive ? lungeX : 0) + recoilX + sx;
                const ey = slot.y + (enemy.alive ? lungeY : 0) + bob + sy;
                const r = (isDowned ? 0.62 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1) * freezeR;
                const g = (isDowned ? 0.64 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1) * freezeG;
                const bl = (isDowned ? 0.74 : hitFlashT > 0 ? 2 : hurtT > 0 ? 1.4 : 1) * freezeB;
                b.drawSprite({
                  frame: spriteSlug,
                  x: ex,
                  y: ey,
                  scaleX: enemies.length === 1 ? 2 : 1,
                  scaleY: isDowned ? 0.72 : enemies.length === 1 ? 2 : 1,
                  r,
                  g,
                  b: bl,
                  a: isDowned ? 0.78 : 1
                });
              }, "draw")
            });
          } else {
            entities.push({
              id: enemy.id,
              footY: slot.y,
              atlasKind: "arena",
              draw: /* @__PURE__ */ __name((b, sx, sy) => {
                this.drawClassicDragon(b, slot.x + sx, slot.y + sy, t2, aoe?.active ?? false, isDowned);
              }, "draw")
            });
          }
        });
      } else {
        const playerLunge = this.playerAttackTimer > 0 ? Math.round(Math.sin(this.playerAttackTimer / 0.36 * Math.PI) * 18) : 0;
        const playerX = this.playerBaseX + playerLunge;
        const playerY = this.playerBaseY;
        const bossX = this.bossBaseX + (this.bossHurtTimer > 0 ? 3 : 0);
        const bossY = this.bossBaseY;
        const playerFlash = this.playerHurtTimer > 0 ? 1.38 : 1;
        entities.push(
          {
            id: "boss",
            footY: bossY,
            atlasKind: "arena",
            draw: /* @__PURE__ */ __name((b, sx, sy) => {
              this.drawClassicDragon(b, bossX + sx, bossY + sy, t2, Boolean(aoe?.active), false);
            }, "draw")
          },
          {
            id: "player",
            footY: playerY,
            atlasKind: "arena",
            draw: /* @__PURE__ */ __name((b, sx, sy) => {
              const px = playerX + sx;
              const py = playerY + sy;
              const isAtk = this.playerAttackTimer > 0;
              const drewPaperDoll = renderPaperDollHero(b, {
                x: px,
                y: py,
                elapsed: t2,
                equipment: state.equipment,
                itemAtlas,
                paperDollAtlas: options?.paperDollAtlas ?? null,
                appearanceMode: options?.appearanceMode,
                avatarAtlas: options?.avatarAtlas ?? null,
                avatarHrid: state.avatarHrid,
                avatarOutfitHrid: state.avatarOutfitHrid,
                choreography: "strike_forge",
                swingPhase: isAtk ? Math.min(1, this.playerAttackTimer / 0.36) : 0,
                isActing: isAtk,
                flash: playerFlash,
                bannerMode,
                combatLean: true,
                isHurt: this.playerHurtTimer > 0 || this.playerRecoilTimer > 0
              });
              if (!drewPaperDoll) {
                b.drawSprite({
                  frame: capeFrame === 0 ? "player_cape_0" : "player_cape_1",
                  x: px,
                  y: py,
                  r: playerFlash,
                  g: playerFlash,
                  b: playerFlash
                });
                b.drawSprite({
                  frame: isAtk ? this.playerAttackTimer > 0.16 ? "player_body_attack_1" : "player_body_attack_0" : bodyFrame === 0 ? "player_body_idle_0" : "player_body_idle_1",
                  x: px,
                  y: py,
                  r: playerFlash,
                  g: playerFlash,
                  b: playerFlash
                });
                b.drawSprite({
                  frame: getWeaponFrameForTier(weaponTier),
                  x: px + (isAtk ? 5 : 0),
                  y: py + (isAtk ? -3 : 0),
                  r: playerFlash,
                  g: playerFlash,
                  b: playerFlash
                });
              }
            }, "draw")
          }
        );
      }
      let currentAtlas = "arena";
      const primaryTex = batcher.getActiveTexture();
      for (const ent of sortEntitiesByY(entities)) {
        if (ent.atlasKind !== currentAtlas) {
          batcher.flushAlpha();
          batcher.flushAdditive();
          const extraBinding = ent.atlasKind !== "arena" && ent.atlasKind !== "monsters" ? extras?.get(ent.atlasKind) : null;
          if (extraBinding) {
            batcher.bindAtlas(extraBinding.atlas, extraBinding.texture);
            currentAtlas = ent.atlasKind;
          } else if (ent.atlasKind === "monsters" && secondary) {
            batcher.bindAtlas(secondary.atlas, secondary.texture);
            currentAtlas = "monsters";
          } else if (primaryAtlas) {
            batcher.bindAtlas(primaryAtlas, primaryTex);
            currentAtlas = "arena";
          }
        }
        ent.draw(batcher, shakeX, shakeY);
      }
      if (currentAtlas !== "arena" && primaryAtlas) {
        batcher.flushAlpha();
        batcher.bindAtlas(primaryAtlas, primaryTex);
      }
      batcher.flushAlpha();
      batcher.flushItems?.(itemAtlas);
      if (useMultiActor && this.enemyStatuses.size > 0) {
        this.drawEnemyStatusEffects(batcher, enemies, enemySlots, t2, shakeX, shakeY, bannerMode);
        batcher.flushAlpha();
        batcher.flushAdditive();
      }
      if (useMultiActor) {
        this.drawMultiActorBars(batcher, allies, allySlots, enemies, enemySlots, shakeX, shakeY);
      } else {
        this.drawPixelHealthBars(batcher, state);
      }
      this.abilityVfx.renderDomainDim(batcher);
      this.abilityVfx.renderStageChargeAndAftermath(batcher, shakeX, shakeY);
      this.drawProjectiles(batcher, shakeX, shakeY);
      this.drawAmbientParticles(batcher, biome, t2, shakeX, shakeY);
      batcher.flushAlpha();
      batcher.flushAdditive();
      const vfxBinding = extras?.get("vfx-flipbooks") ?? null;
      if (vfxBinding && this.abilityVfx.getActiveCount() > 0) {
        batcher.bindAtlas(vfxBinding.atlas, vfxBinding.texture);
        this.abilityVfx.renderFlipbooks(batcher, vfxBinding.atlas, shakeX, shakeY, bannerMode);
        batcher.flushAlpha();
        batcher.flushAdditive();
        if (primaryAtlas) {
          batcher.bindAtlas(primaryAtlas, primaryTex);
        }
      }
      this.drawFloatingDamageNumbers(batcher, shakeX, shakeY, bannerMode);
      batcher.flushAlpha();
      const primaryStyle = allies[0]?.combatStyle ?? "slash";
      if (!vfxBinding && this.playerAttackTimer > 0.08 && primaryStyle === "slash") {
        batcher.drawSprite({
          frame: this.playerAttackTimer > 0.22 ? "slash_arc_0" : "slash_arc_1",
          x: primaryAllyPos.x + 36 + shakeX,
          y: primaryAllyPos.y - 26 + shakeY,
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
    computeStyleLunge(style, attackTimer, isAlly) {
      if (attackTimer <= 0) return [0, 0];
      const dir = isAlly ? 1 : -1;
      const wave = Math.sin(attackTimer / 0.36 * Math.PI);
      switch (style) {
        case "stab":
          return [Math.round(wave * 20 * dir), 0];
        case "smash":
          return [Math.round(wave * 14 * dir), -Math.round(wave * 8)];
        case "ranged":
          return [Math.round(wave * -5 * dir), 0];
        case "magic_fire":
        case "magic_water":
        case "magic_nature":
          return [Math.round(wave * 4 * dir), -Math.round(wave * 3)];
        case "slash":
        default:
          return [Math.round(wave * 16 * dir), 0];
      }
    }
    drawProceduralBackdropFallback(batcher, biome, sx, sy) {
      const [sr, sg, sb] = biome.skyTint;
      const [fr, fg, fb] = biome.floorTint;
      const [lr, lg, lb] = biome.primaryLightColor;
      const bands = 6;
      const skyH = 138;
      const bandH = Math.ceil(skyH / bands);
      for (let i = 0; i < bands; i++) {
        const k = 0.14 + i / bands * 0.22;
        batcher.drawRect(
          sx,
          i * bandH + sy,
          LOGICAL_WIDTH,
          bandH + 1,
          Math.min(1, sr * k),
          Math.min(1, sg * k),
          Math.min(1, sb * k + 0.04),
          1
        );
      }
      batcher.drawRect(sx, 126 + sy, LOGICAL_WIDTH, 14, lr * 0.28, lg * 0.28, lb * 0.34, 0.85);
      batcher.drawRect(sx, 138 + sy, LOGICAL_WIDTH, LOGICAL_HEIGHT - 138, fr * 0.28, fg * 0.28, fb * 0.32, 1);
      batcher.drawRect(sx, 146 + sy, LOGICAL_WIDTH, 88, fr * 0.38, fg * 0.38, fb * 0.42, 0.92);
      batcher.drawRect(44 + sx, 152 + sy, LOGICAL_WIDTH - 88, 72, fr * 0.46, fg * 0.46, fb * 0.5, 0.82);
    }
    drawBiomeProps(batcher, biome, t2, sx, sy) {
      const pulse = 0.65 + 0.35 * Math.sin(t2 * 2.6);
      if (biome.propStyle === "crystals") {
        const crystals = [
          [26, 168, 8, 22, true],
          [36, 174, 6, 16, false],
          [436, 166, 9, 24, true],
          [426, 174, 6, 15, false],
          [98, 128, 6, 14, true],
          [382, 126, 6, 16, false]
        ];
        for (const [cx, cy, cw, ch, isCyan] of crystals) {
          const col = isCyan ? biome.primaryLightColor : biome.secondaryLightColor;
          batcher.drawRect(cx + sx, cy - ch + sy, cw, ch, col[0] * 0.45, col[1] * 0.45, col[2] * 0.52, 0.92);
          batcher.drawRect(cx + 2 + sx, cy - ch + 2 + sy, Math.max(2, cw - 4), ch - 4, col[0], col[1], col[2], 0.85 * pulse);
        }
      } else if (biome.propStyle === "lava") {
        batcher.drawRect(78 + sx, 224 + sy, 44, 3, 1, 0.42, 0.14, 0.8 * pulse);
        batcher.drawRect(348 + sx, 222 + sy, 52, 3, 1, 0.56, 0.18, 0.8 * pulse);
      } else if (biome.propStyle === "bog") {
        batcher.drawRect(82 + sx, 226 + sy, 48, 5, 0.24, 0.78, 0.44, 0.65 * pulse);
        batcher.drawRect(344 + sx, 224 + sy, 50, 5, 0.34, 0.88, 0.48, 0.65 * pulse);
      } else if (biome.propStyle === "labyrinth_sconces") {
        batcher.drawRect(24 + sx, 166 + sy, 432, 68, 0.08, 0.08, 0.13, 0.52);
        for (let gx = 48; gx <= 408; gx += 48) {
          batcher.drawRect(gx + sx, 174 + sy, 38, 2, 0.16, 0.17, 0.26, 0.55);
          batcher.drawRect(gx + 16 + sx, 204 + sy, 34, 2, 0.14, 0.15, 0.24, 0.5);
        }
        const pillars = [18, 444];
        for (const px of pillars) {
          batcher.drawRect(px + sx, 46 + sy, 18, 176, 0.07, 0.07, 0.12, 0.92);
          batcher.drawRect(px + 2 + sx, 48 + sy, 4, 172, 0.16, 0.17, 0.25, 0.85);
          batcher.drawRect(px + sx, 44 + sy, 18, 5, 0.22, 0.24, 0.34, 0.95);
        }
        const flickerA = 0.72 + 0.28 * Math.sin(t2 * 11.4);
        const flickerB = 0.72 + 0.28 * Math.cos(t2 * 9.8 + 1.3);
        const sconces = [
          [38, 108, true, flickerA],
          [132, 88, false, flickerB],
          [348, 88, false, flickerA],
          [442, 108, true, flickerB]
        ];
        for (const [tx, ty, isWarm, fl] of sconces) {
          batcher.drawRect(tx - 2 + sx, ty + sy, 4, 12, 0.18, 0.16, 0.22, 0.95);
          batcher.drawRect(tx - 4 + sx, ty - 2 + sy, 8, 3, 0.34, 0.3, 0.4, 0.95);
          const flameH = Math.round(6 + fl * 4);
          if (isWarm) {
            batcher.drawRect(tx - 7 + sx, ty - 14 + sy, 14, 14, 1, 0.46, 0.12, 0.26 * fl, true);
            batcher.drawRect(tx - 3 + sx, ty - flameH - 1 + sy, 6, flameH, 1, 0.56, 0.18, 0.95);
            batcher.drawRect(tx - 1 + sx, ty - flameH + 1 + sy, 2, Math.max(2, flameH - 3), 1, 0.92, 0.48, 1);
          } else {
            batcher.drawRect(tx - 7 + sx, ty - 14 + sy, 14, 14, 0.18, 0.78, 1, 0.26 * fl, true);
            batcher.drawRect(tx - 3 + sx, ty - flameH - 1 + sy, 6, flameH, 0.24, 0.84, 1, 0.95);
            batcher.drawRect(tx - 1 + sx, ty - flameH + 1 + sy, 2, Math.max(2, flameH - 3), 0.78, 0.98, 1, 1);
          }
        }
      }
    }
    drawEnemyStatusEffects(batcher, enemies, enemySlots, t2, sx, sy, bannerMode) {
      const atten = bannerMode ? 0.6 : 1;
      for (let idx = 0; idx < enemies.length; idx++) {
        const enemy = enemies[idx];
        if (!enemy.alive) continue;
        const list = this.enemyStatuses.get(enemy.id);
        if (!list || list.length === 0) continue;
        const slot = enemySlots[Math.min(idx, enemySlots.length - 1)];
        const cx = Math.round(slot.x) + sx;
        const cy = Math.round(slot.y) + sy;
        for (let s = 0; s < list.length; s++) {
          const entry = list[s];
          const fade = Math.min(1, entry.remainingSec / 0.6) * atten;
          if (entry.kind === "burn") {
            const count = bannerMode ? 3 : 5;
            for (let i = 0; i < count; i++) {
              const ph = (t2 * 1.9 + i * 0.21 + idx * 0.13) % 1;
              const fx = cx + Math.round((i - (count - 1) * 0.5) * 6 + Math.sin(t2 * 7 + i) * 2);
              const fy = cy - 12 - Math.round(ph * 26);
              const fh = Math.max(2, Math.round((1 - ph) * 5));
              const a = Math.sin(ph * Math.PI) * 0.92 * fade;
              batcher.drawRect(fx - 1, fy - fh, 3, fh, 1, 0.44, 0.12, a, true);
              batcher.drawRect(fx, fy - Math.max(1, fh - 1), 1, Math.max(1, fh - 1), 1, 0.88, 0.3, a, true);
            }
          } else if (entry.kind === "freeze") {
            const count = bannerMode ? 2 : 4;
            for (let i = 0; i < count; i++) {
              const ang = t2 * 1.6 + i * Math.PI * 2 / count;
              const fx = cx + Math.round(Math.cos(ang) * 14);
              const fy = cy - 24 + Math.round(Math.sin(ang) * 10);
              const a = (0.68 + 0.32 * Math.sin(t2 * 5 + i)) * fade;
              batcher.drawRect(fx - 2, fy, 5, 1, 0.42, 0.92, 1, a, true);
              batcher.drawRect(fx, fy - 2, 1, 5, 0.42, 0.92, 1, a, true);
              batcher.drawRect(fx - 1, fy - 1, 3, 3, 0.84, 0.98, 1, a * 0.85, true);
            }
          } else if (entry.kind === "poison") {
            const count = bannerMode ? 3 : 5;
            for (let i = 0; i < count; i++) {
              const ph = (t2 * 1.15 + i * 0.24 + idx * 0.17) % 1;
              const bx = cx + Math.round((i - (count - 1) * 0.5) * 6 + Math.sin(t2 * 3.8 + i * 1.6) * 2);
              const by = cy - 10 - Math.round(ph * 28);
              const a = Math.sin(ph * Math.PI) * 0.9 * fade;
              batcher.drawRect(bx - 1, by - 1, 3, 3, 0.16, 0.84, 0.36, a, false);
              batcher.drawRect(bx, by, 1, 1, 0.68, 1, 0.72, a, true);
            }
          } else if (entry.kind === "stun") {
            const count = bannerMode ? 2 : 3;
            const headY = cy - 48;
            for (let i = 0; i < count; i++) {
              const ang = t2 * 4.4 + i * Math.PI * 2 / count;
              const sxPos = cx + Math.round(Math.cos(ang) * 12);
              const syPos = headY + Math.round(Math.sin(ang) * 4);
              const a = (0.78 + 0.22 * Math.sin(t2 * 8 + i)) * fade;
              batcher.drawRect(sxPos - 1, syPos, 3, 1, 1, 0.86, 0.24, a, true);
              batcher.drawRect(sxPos, syPos - 1, 1, 3, 1, 0.96, 0.56, a, true);
            }
          } else if (entry.kind === "bleed") {
            const count = bannerMode ? 3 : 4;
            for (let i = 0; i < count; i++) {
              const ph = (t2 * 1.65 + i * 0.27 + idx * 0.11) % 1;
              const dxPos = cx + Math.round((i - (count - 1) * 0.5) * 7);
              const dyPos = cy - 32 + Math.round(ph * 26);
              const a = (1 - ph * 0.7) * 0.92 * fade;
              batcher.drawRect(dxPos, dyPos, 2, 3, 0.86, 0.12, 0.2, a, false);
              batcher.drawRect(dxPos, dyPos, 1, 1, 1, 0.44, 0.48, a, true);
            }
          }
        }
      }
    }
    drawAmbientParticles(batcher, biome, t2, sx, sy) {
      const [r, g, b] = biome.ambientColor;
      for (let i = 0; i < 10; i++) {
        const px = Math.round((i * 53 + t2 * (8 + i % 3 * 4)) % 440 + 20) + sx;
        const py = Math.round(72 + (i * 29 + Math.sin(t2 * 1.4 + i) * 14) % 150) + sy;
        const a = 0.3 + 0.45 * Math.abs(Math.sin(t2 * 2 + i * 1.1));
        batcher.drawRect(px, py, 2, 2, r, g, b, a, true);
      }
    }
    drawProjectiles(batcher, sx, sy) {
      for (const p of this.projectiles) {
        const u = Math.min(1, p.life / p.maxLife);
        const tailU = Math.max(0, u - 0.58);
        const arcPeak = p.kind === "arrow" ? 7 : 10;
        if (u <= 0.35) {
          const bu = Math.sin(u / 0.35 * Math.PI);
          const cx = Math.round(p.fromX) + sx;
          const cy = Math.round(p.fromY) + sy;
          const arm = Math.max(3, Math.round(8 * bu));
          batcher.drawRect(cx - arm, cy - 1, arm * 2 + 1, 2, p.r, p.g, p.b, 0.92 * bu, true);
          batcher.drawRect(cx - 1, cy - arm, 2, arm * 2 + 1, p.r, p.g, p.b, 0.92 * bu, true);
          batcher.drawRect(cx - 2, cy - 2, 4, 4, 1, 1, 1, bu, true);
        }
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
          const frac = i / steps;
          const s = tailU + (u - tailU) * frac;
          const bx = Math.round(p.fromX + (p.toX - p.fromX) * s) + sx;
          const by = Math.round(p.fromY + (p.toY - p.fromY) * s - Math.sin(s * Math.PI) * arcPeak) + sy;
          const thick = p.kind === "arrow" ? frac > 0.6 ? 3 : 2 : frac > 0.6 ? 5 : 4;
          const half = Math.floor(thick / 2);
          batcher.drawRect(
            bx - half - 1,
            by - half - 1,
            thick + 2,
            thick + 2,
            p.r * 0.14,
            p.g * 0.14,
            p.b * 0.14,
            0.65 * (0.35 + 0.65 * frac),
            false
          );
          batcher.drawRect(
            bx - half,
            by - half,
            thick,
            thick,
            p.r,
            p.g,
            p.b,
            0.92 * (0.4 + 0.6 * frac),
            true
          );
          batcher.drawRect(bx - 1, by - 1, 2, 2, 1, 1, 1, 0.95 * (0.5 + 0.5 * frac), true);
        }
        const x = Math.round(p.fromX + (p.toX - p.fromX) * u) + sx;
        const y = Math.round(p.fromY + (p.toY - p.fromY) * u - Math.sin(u * Math.PI) * arcPeak) + sy;
        if (p.kind === "arrow") {
          batcher.drawRect(x - 6, y - 2, 12, 4, p.r, p.g, p.b, 0.96, true);
          batcher.drawRect(x + 2, y - 2, 4, 4, 1, 1, 1, 1, true);
        } else {
          batcher.drawRect(x - 5, y - 4, 10, 8, p.r, p.g, p.b, 0.95, true);
          batcher.drawRect(x - 3, y - 2, 6, 4, 1, 1, 1, 1, true);
        }
      }
    }
    drawMultiActorBars(batcher, allies, allySlots, enemies, enemySlots, sx, sy) {
      const drawUnitBar = /* @__PURE__ */ __name((actor, slot) => {
        const { x: bx, barY: by, hpY, mpY, castY, width: barW } = computeCombatUnitBarLayout(
          slot,
          sx,
          sy
        );
        const hpRatio = actor.maxHp > 0 ? Math.min(1, Math.max(0, actor.hp / actor.maxHp)) : 0;
        const mpRatio = actor.maxMp > 0 ? Math.min(1, Math.max(0, actor.mp / actor.maxMp)) : 0;
        batcher.drawRect(bx - 1, by - 1, barW + 2, 9, 0.05, 0.07, 0.14, 0.92);
        batcher.drawRect(bx, hpY, barW, 4, 0.16, 0.1, 0.18, 1);
        const hpW = Math.round(barW * hpRatio);
        if (hpW > 0) {
          if (actor.isAlly) {
            batcher.drawRect(bx, hpY, hpW, 4, 0.24, 0.86, 0.54, 1);
            batcher.drawRect(bx, hpY, hpW, 1, 0.62, 1, 0.78, 1);
          } else {
            batcher.drawRect(bx, hpY, hpW, 4, 0.9, 0.26, 0.42, 1);
            batcher.drawRect(bx, hpY, hpW, 1, 1, 0.58, 0.66, 1);
          }
        }
        batcher.drawRect(bx, mpY, barW, 2, 0.08, 0.14, 0.28, 1);
        const mpW = Math.round(barW * mpRatio);
        if (mpW > 0 && actor.alive) {
          batcher.drawRect(bx, mpY, mpW, 2, 0.28, 0.66, 1, 1);
        }
        if (actor.alive && actor.castingAbilityName && actor.castProgress > 0.02) {
          batcher.drawRect(bx, castY, barW, 2, 0.08, 0.16, 0.12, 0.9);
          const castW = Math.round(barW * Math.min(1, actor.castProgress));
          if (castW > 0) {
            const isSkill = !isAutoAttackName(actor.castingAbilityName);
            batcher.drawRect(
              bx,
              castY,
              castW,
              2,
              isSkill ? 0.34 : 0.96,
              isSkill ? 0.96 : 0.84,
              isSkill ? 0.54 : 0.36,
              1
            );
          }
        }
        if (!actor.alive) {
          batcher.drawRect(slot.x - 4 + sx, slot.y - 16 + sy, 8, 2, 0.92, 0.34, 0.42, 0.85);
        }
      }, "drawUnitBar");
      allies.forEach((a, i) => drawUnitBar(a, allySlots[Math.min(i, allySlots.length - 1)]));
      enemies.forEach((e, i) => drawUnitBar(e, enemySlots[Math.min(i, enemySlots.length - 1)]));
    }
    drawClassicDragon(b, bx, by, t2, aoeActive, isDowned) {
      const wingFrame = Math.floor(t2 * 3.4) % 2;
      const bodyFrame = Math.floor(t2 * 2.2) % 2;
      const bossBob = isDowned ? 6 : Math.round(Math.sin(t2 * 2.6) * 2);
      const bossFlash = isDowned ? 0.45 : this.bossHitFlashTimer > 0 ? 2 : this.bossHurtTimer > 0 ? 1.38 : 1;
      const alpha = isDowned ? 0.58 : 1;
      b.drawSprite({
        frame: wingFrame === 0 ? "boss_wings_0" : "boss_wings_1",
        x: bx + 2,
        y: by - 22 + bossBob,
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
      b.drawSprite({
        frame: bodyFrame === 0 ? "boss_body_0" : "boss_body_1",
        x: bx,
        y: by + bossBob,
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
      const clawLift = this.bossRoarTimer > 0 && !isDowned ? -8 : 0;
      b.drawSprite({
        frame: "boss_claw_l",
        x: bx - 34,
        y: by - 4 + clawLift,
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
      b.drawSprite({
        frame: "boss_claw_r",
        x: bx + 28,
        y: by - 2 + Math.round(clawLift * 0.5),
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
      const roaring = !isDowned && (this.bossRoarTimer > 0 || aoeActive);
      b.drawSprite({
        frame: roaring ? "boss_head_roar" : "boss_head_idle",
        x: bx - 16,
        y: by - 64 + bossBob + (roaring ? -2 : 0),
        r: bossFlash,
        g: bossFlash,
        b: bossFlash,
        a: alpha
      });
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
    drawFloatingDamageNumbers(batcher, shakeX, shakeY, bannerMode = false) {
      for (const f of this.floatingNumbers) {
        const alpha = Math.min(1, Math.max(0, 1 - Math.pow(f.life / f.maxLife, 2)));
        const drawScale = f.isCrit && f.life < 0.14 ? Number((f.scale * (1.18 - f.life / 0.14 * 0.18)).toFixed(3)) : f.scale;
        const step = 6 * drawScale;
        let cursorX = Math.round(f.x - f.text.length * step / 2) + shakeX;
        const rawPy = Math.round(f.y) + shakeY;
        const py = bannerMode ? Math.max(118, Math.min(194, rawPy)) : rawPy;
        const badgeCol = f.badgeColor ?? CRIT_BADGE_COLOR;
        for (let i = 0; i < f.text.length; i++) {
          const ch = f.text[i];
          if (ch === " ") {
            cursorX += 4 * drawScale;
            continue;
          }
          const isCritBadgeGlyph = Boolean(f.isCrit) && (ch === "C" || ch === "R" || ch === "I" || ch === "T" || ch === "!");
          batcher.drawSprite({
            frame: `glyph_${ch}`,
            x: Math.round(cursorX),
            y: py,
            scaleX: drawScale,
            scaleY: drawScale,
            r: isCritBadgeGlyph ? badgeCol[0] : f.r,
            g: isCritBadgeGlyph ? badgeCol[1] : f.g,
            b: isCritBadgeGlyph ? badgeCol[2] : f.b,
            a: alpha
          });
          cursorX += step;
        }
      }
    }
  };

  // src/scenes/indoor-workshop.ts
  var CHEESE_GEAR_WORD_RE = /(?:sword|mace|spear|bulwark|helmet|plate|boots|gauntlets|brush|shears|hatchet|hammer|chisel|needle|spatula|pot|alembic|enhancer|buckler|shield|axe|armor|weapon|tool|platebody|platelegs|剑|锤|矛|盾|头盔|板甲|胸甲|护腿|靴|手套|刷|剪|斧|凿|针|锅|器|甲|武器|工具|护手|护胫)/i;
  function isCheeseCraftAction(targetSlug, actionName) {
    const slug = targetSlug?.trim().toLowerCase() ?? "";
    if (slug) {
      return slug === "cheese" || slug.endsWith("_cheese");
    }
    const name = actionName?.trim() ?? "";
    if (!name) return false;
    if (/(?:奶酪|\bcheese\b)/i.test(name) && !CHEESE_GEAR_WORD_RE.test(name)) {
      return true;
    }
    return false;
  }
  __name(isCheeseCraftAction, "isCheeseCraftAction");
  function resolveCheeseSpriteFrame(tier) {
    switch (tier) {
      case "verdant":
        return "cheese_verdant";
      case "azure":
        return "cheese_azure";
      case "burble":
      case "arcane":
        return "cheese_burble";
      case "crimson":
        return "cheese_crimson";
      case "rainbow":
        return "cheese_rainbow";
      case "holy":
        return "cheese_holy";
      case "eternal":
        return "cheese_eternal";
      default:
        return "cheese_standard";
    }
  }
  __name(resolveCheeseSpriteFrame, "resolveCheeseSpriteFrame");
  var WORKSHOP_VARIANTS = Object.freeze({
    cheesesmithing: {
      zone: "cheesesmithing",
      stationFrame: "station_cheesesmithing",
      stationItemAnchor: [18, -44],
      heroToolPrefix: "hero_smithing",
      primaryLight: [1, 0.58, 0.22],
      secondaryLight: [1, 0.84, 0.36],
      sparkFrame: "spark_orange",
      usesSteam: false,
      barColor: [0.92, 0.52, 0.18],
      barHighlight: [1, 0.82, 0.42]
    },
    crafting: {
      zone: "crafting",
      stationFrame: "station_crafting",
      stationItemAnchor: [22, -45],
      heroToolPrefix: "hero_crafting",
      primaryLight: [0.96, 0.74, 0.32],
      secondaryLight: [0.86, 0.64, 0.28],
      sparkFrame: "spark_gold",
      usesSteam: false,
      barColor: [0.84, 0.64, 0.28],
      barHighlight: [1, 0.88, 0.56]
    },
    tailoring: {
      zone: "tailoring",
      stationFrame: "station_tailoring",
      stationItemAnchor: [26, -42],
      heroToolPrefix: "hero_tailoring",
      primaryLight: [0.58, 0.42, 0.98],
      secondaryLight: [0.92, 0.64, 1],
      sparkFrame: "spark_indigo",
      usesSteam: false,
      barColor: [0.54, 0.42, 0.88],
      barHighlight: [0.84, 0.72, 1]
    },
    cooking: {
      zone: "cooking",
      stationFrame: "station_cooking",
      stationItemAnchor: [28, -45],
      heroToolPrefix: "hero_cooking",
      primaryLight: [1, 0.46, 0.2],
      secondaryLight: [1, 0.76, 0.32],
      sparkFrame: "spark_orange",
      usesSteam: true,
      barColor: [0.92, 0.42, 0.22],
      barHighlight: [1, 0.76, 0.46]
    },
    brewing: {
      zone: "brewing",
      stationFrame: "station_brewing",
      stationItemAnchor: [28, -44],
      heroToolPrefix: "hero_brewing",
      primaryLight: [0.24, 0.86, 0.74],
      secondaryLight: [0.64, 0.96, 0.84],
      sparkFrame: "spark_jade",
      usesSteam: true,
      barColor: [0.22, 0.76, 0.66],
      barHighlight: [0.64, 0.98, 0.88]
    }
  });
  var IndoorWorkshopScene = class {
    static {
      __name(this, "IndoorWorkshopScene");
    }
    atlasId = "indoor-workshop";
    variant;
    elapsed = 0;
    lastCompletionCount = 0;
    lastDoubleProgressSeq = 0;
    ambientTimer = 0;
    isCheesePressActive = false;
    juice = new SkillingJuiceController();
    constructor(zone) {
      this.variant = WORKSHOP_VARIANTS[zone];
    }
    getZone() {
      return this.variant.zone;
    }
    enter(state) {
      this.elapsed = 0;
      this.ambientTimer = 0;
      this.lastCompletionCount = state.completionCount;
      this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      this.isCheesePressActive = this.variant.zone === "cheesesmithing" && isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
      this.juice.reset();
      const active = state.zone !== "idle" && (state.progress > 1e-3 || Boolean(state.actionHrid));
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    }
    exit() {
      this.juice.reset();
    }
    getFallbackPalette() {
      const v = this.variant;
      return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.secondaryLight };
    }
    onStateUpdate(state) {
      this.isCheesePressActive = this.variant.zone === "cheesesmithing" && isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
      const active = state.zone !== "idle" && (state.progress > 1e-3 || this.juice.completionTimer > 0 || Boolean(state.actionHrid));
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
      if (state.completionCount > this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
        const pal = resolveSkillingPalette(state.skilling?.tierPalette ?? "standard", this.elapsed, this.getFallbackPalette());
        this.juice.triggerCompletion({
          anchorX: 254,
          anchorY: 110,
          yieldLabel: state.skilling?.recentYieldLabel ?? null,
          currentCount: state.skilling?.currentCount ?? state.currentCount ?? 0,
          maxCount: state.skilling?.maxCount ?? state.maxCount ?? 0,
          color: pal.barHighlight,
          itemHrid: state.skilling?.targetItemHrid ?? null
        });
        this.juice.spawnRadialParticles(238, 174, 20, this.variant.sparkFrame, "spark_gold", 48);
      } else if (state.completionCount < this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
      }
      const dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      if (dblSeq > this.lastDoubleProgressSeq) {
        this.lastDoubleProgressSeq = dblSeq;
        this.juice.triggerDoubleProgress(240, 82);
        this.juice.spawnRadialParticles(240, 152, 24, "spark_gold", this.variant.sparkFrame, 48);
      }
    }
    update(dtSec) {
      const dt = Math.min(0.05, Math.max(0, dtSec));
      this.elapsed += dt;
      this.juice.update(dt);
      this.ambientTimer += dt;
      if (this.ambientTimer >= 0.28) {
        this.ambientTimer = 0;
        const seed = Math.floor(this.elapsed * 11);
        const emitSteam = this.variant.usesSteam || this.isCheesePressActive;
        this.juice.addParticle({
          x: (this.isCheesePressActive ? 236 : 254) + seed * 19 % 24 - 12,
          y: 162,
          vx: (seed % 5 - 2) * 3,
          vy: -16 - seed % 10,
          life: 0,
          maxLife: 0.9,
          frame: emitSteam ? "steam_puff" : this.variant.sparkFrame
        }, 40);
      }
    }
    render(batcher, _atlas, state, _secondary, extras, options) {
      const t2 = this.elapsed;
      const v = this.variant;
      const tier = state.skilling?.tierPalette ?? "standard";
      const cheeseCraft = v.zone === "cheesesmithing" && isCheeseCraftAction(state.skilling?.targetSlug, state.actionName);
      this.isCheesePressActive = cheeseCraft;
      const rawProgress = Math.min(1, Math.max(0, state.progress));
      const working = rawProgress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && Boolean(state.actionHrid);
      this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, working);
      const progress = this.juice.getDisplayProgress();
      const pal = resolveSkillingPalette(tier, t2, this.getFallbackPalette());
      const cycle = computeActionCycle(progress, t2, this.juice.completionTimer, working);
      const choreography = resolveSkillChoreography(v.zone, { isCheesePress: cheeseCraft });
      const pose = sampleChoreographyPose(choreography, t2, cycle, working);
      const heroX = 200;
      const heroY = 212;
      const stationX = 272;
      const stationY = 212;
      if (this.juice.observeCycleImpact(cycle)) {
        if (pose.allowImpactSparks) {
          this.juice.spawnRadialParticles(stationX - 18, stationY - 40, 10, v.sparkFrame, "spark_gold", 48);
        } else {
          const cfg = choreography === "pour_stir" ? [4, -10, -54, 6, 3, -18, 0.95, "steam_puff", "spark_jade"] : choreography === "toss_cook" ? [5, -22, -46, 5, 6, -24, 0.72, "steam_puff", "spark_gold"] : choreography === "weave_stitch" ? [4, -16, -48, 7, -4, -10, 0.68, "spark_indigo", "spark_indigo"] : [3, -24, -46, 6, 4, -14, 0.85, "steam_puff", "steam_puff"];
          for (let i = 0; i < cfg[0]; i++) {
            this.juice.addParticle({
              x: stationX + cfg[1] + (i - 1.5) * cfg[3],
              y: stationY + cfg[2],
              vx: (i - 1.5) * cfg[4],
              vy: cfg[5] - i % 2 * 5,
              life: 0,
              maxLife: cfg[6],
              frame: i % 2 === 0 ? cfg[7] : cfg[8]
            }, 48);
          }
        }
      }
      batcher.drawSprite({ frame: "backdrop_workshop", x: 0, y: 0 });
      batcher.drawSprite({ frame: Math.floor(t2 * 7) % 2 === 0 ? "hearth_fire_0" : "hearth_fire_1", x: 85, y: 158 });
      batcher.drawSprite({ frame: "prop_rack", x: 406, y: 184 });
      batcher.drawSprite({ frame: "hero_shadow", x: heroX + 2, y: heroY + 2 });
      batcher.drawSprite({ frame: "hero_shadow", x: stationX, y: stationY + 2, scaleX: 2.3, scaleY: 1 });
      const propShakeX = pose.allowPropShake ? this.juice.getPropShakeX(t2) : 0;
      const flashBoost = pose.allowPropShake ? this.juice.getPropFlashBoost() : 1;
      const stationFrame = cheeseCraft ? "station_cheese_press" : v.stationFrame;
      const tierMix = tier === "standard" || cheeseCraft || v.zone === "brewing" ? 0 : 0.2;
      batcher.drawSprite({
        frame: stationFrame,
        x: stationX + propShakeX,
        y: stationY,
        r: (1 - tierMix + pal.tint[0] * tierMix) * flashBoost,
        g: (1 - tierMix + pal.tint[1] * tierMix) * flashBoost,
        b: (1 - tierMix + pal.tint[2] * tierMix) * flashBoost
      });
      const itemAtlas = options?.itemAtlas ?? null;
      const [itemAnchorDx, itemAnchorDy] = cheeseCraft ? [21, -43] : v.stationItemAnchor;
      const drewWorkItem = working && drawWorkstationItem(batcher, itemAtlas, state.skilling?.targetItemHrid, {
        x: stationX + itemAnchorDx + propShakeX,
        y: stationY + itemAnchorDy,
        progress,
        elapsed: t2,
        isImpact: pose.allowPropShake && cycle.isImpactFrame,
        flashBoost,
        glowColor: pal.barHighlight,
        grounded: true,
        size: 20
      });
      if (cheeseCraft && !drewWorkItem) {
        const cheeseFrame = resolveCheeseSpriteFrame(tier);
        batcher.drawSprite({
          frame: cheeseFrame,
          x: stationX + 21 + propShakeX,
          y: stationY - 37,
          r: flashBoost,
          g: flashBoost,
          b: flashBoost
        });
      }
      const drewPaperDoll = renderPaperDollHero(batcher, {
        x: heroX,
        y: heroY,
        elapsed: t2,
        equipment: state.equipment,
        itemAtlas,
        paperDollAtlas: options?.paperDollAtlas ?? null,
        appearanceMode: options?.appearanceMode,
        avatarAtlas: options?.avatarAtlas ?? null,
        avatarHrid: state.avatarHrid,
        avatarOutfitHrid: state.avatarOutfitHrid,
        choreography,
        frameIndex: pose.frameIndex,
        activeToolHrid: working ? state.skilling?.activeToolHrid ?? null : null,
        swingPhase: working ? cycle.frameIndex / 3 : 0,
        isActing: working
      });
      if (!drewPaperDoll) {
        const capeFrame = Math.floor(t2 * 4.5) % 2 === 0 ? "hero_cape_0" : "hero_cape_1";
        const toolPrefix = cheeseCraft ? "hero_cheesemaking" : v.heroToolPrefix;
        const bodyFrame = working ? `${toolPrefix}_${pose.frameIndex}` : Math.floor(t2 * 2.2) % 2 === 0 ? "hero_idle_0" : "hero_idle_1";
        batcher.drawSprite({ frame: capeFrame, x: heroX + pose.bodyOffsetX, y: heroY });
        batcher.drawSprite({ frame: bodyFrame, x: heroX + pose.bodyOffsetX, y: heroY });
      }
      if (!options?.bannerMode) drawSkillingProgressBar(batcher, progress, pal);
      drawLabyrinthRoomOverlay(batcher, t2, state.labyrinth, this.juice.doubleBurstTimer);
      this.juice.renderPopups(batcher, itemAtlas);
      batcher.flushAlpha();
      batcher.flushItems?.(itemAtlas);
      drawSkillingShaderFx(
        batcher,
        t2,
        stationX,
        stationY,
        stationX,
        stationY - 34,
        85,
        140,
        0.95 + progress * 0.35 + this.juice.completionTimer * 0.65,
        this.juice.propFlashTimer * 1.4,
        pal,
        0,
        0,
        [1, 0.54, 0.2]
      );
      this.juice.renderBurst(batcher, stationX - 18, stationY - 38, pal.tint, extras);
      this.juice.renderParticles(batcher, pal.tint);
      batcher.flushAlpha();
      batcher.flushAdditive();
    }
  };

  // src/scenes/wilds-town.ts
  var WILDS_VARIANTS = Object.freeze({
    milking: {
      zone: "milking",
      backdropFrame: "backdrop_wilds_day",
      propFrames: ["prop_cow_0", "prop_cow_1"],
      propX: 288,
      propY: 214,
      heroX: 246,
      heroY: 214,
      primaryLight: [0.54, 0.84, 1],
      secondaryLight: [0.92, 0.96, 1],
      sparkFrame: "spark_cyan",
      showProgressBar: true,
      heroToolPrefix: "hero_milking",
      barColor: [0.36, 0.76, 0.96],
      barHighlight: [0.78, 0.94, 1]
    },
    foraging: {
      zone: "foraging",
      backdropFrame: "backdrop_wilds_day",
      propFrames: ["prop_herbs_0", "prop_herbs_1"],
      propX: 286,
      propY: 212,
      heroX: 246,
      heroY: 214,
      primaryLight: [0.46, 0.94, 0.56],
      secondaryLight: [0.36, 0.86, 1],
      sparkFrame: "spark_leaf",
      showProgressBar: true,
      heroToolPrefix: "hero_foraging",
      barColor: [0.32, 0.82, 0.48],
      barHighlight: [0.74, 1, 0.78]
    },
    woodcutting: {
      zone: "woodcutting",
      backdropFrame: "backdrop_wilds_day",
      propFrames: ["prop_tree_ancient", "prop_tree_ancient"],
      propX: 294,
      propY: 216,
      secondaryProp: { frame: "prop_stump", x: 382, y: 222 },
      heroX: 258,
      heroY: 216,
      primaryLight: [0.36, 0.88, 0.58],
      secondaryLight: [0.34, 0.84, 1],
      sparkFrame: "spark_leaf",
      showProgressBar: true,
      heroToolPrefix: "hero_woodcutting",
      barColor: [0.26, 0.78, 0.48],
      barHighlight: [0.68, 0.98, 0.74]
    },
    market: {
      zone: "market",
      backdropFrame: "backdrop_market",
      propFrames: ["prop_market_stall", "prop_market_stall"],
      propX: 280,
      propY: 214,
      heroX: 162,
      heroY: 216,
      primaryLight: [1, 0.78, 0.32],
      secondaryLight: [1, 0.62, 0.24],
      sparkFrame: "spark_gold",
      showProgressBar: false,
      barColor: [0.92, 0.72, 0.26],
      barHighlight: [1, 0.92, 0.56]
    },
    idle: {
      zone: "idle",
      backdropFrame: "backdrop_night_camp",
      propFrames: ["prop_campfire_0", "prop_campfire_1"],
      propX: 244,
      propY: 214,
      secondaryProp: { frame: "prop_tent", x: 356, y: 204 },
      heroX: 174,
      heroY: 214,
      primaryLight: [1, 0.56, 0.22],
      secondaryLight: [1, 0.82, 0.36],
      sparkFrame: "spark_ember",
      showProgressBar: false,
      barColor: [0.46, 0.78, 1],
      barHighlight: [0.78, 0.92, 1]
    }
  });
  var WildsTownScene = class {
    static {
      __name(this, "WildsTownScene");
    }
    atlasId = "wilds-town";
    variant;
    elapsed = 0;
    lastCompletionCount = 0;
    lastDoubleProgressSeq = 0;
    ambientTimer = 0;
    juice = new SkillingJuiceController();
    constructor(zone) {
      this.variant = WILDS_VARIANTS[zone];
    }
    getZone() {
      return this.variant.zone;
    }
    enter(state) {
      this.elapsed = 0;
      this.ambientTimer = 0;
      this.lastCompletionCount = state.completionCount;
      this.lastDoubleProgressSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      this.juice.reset();
      const active = this.variant.showProgressBar && (state.progress > 1e-3 || state.zone !== "idle" && Boolean(state.actionHrid));
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
    }
    exit() {
      this.juice.reset();
    }
    getFallbackPalette() {
      const v = this.variant;
      return { primary: v.primaryLight, secondary: v.secondaryLight, bar: v.barColor, barHighlight: v.barHighlight, tint: v.secondaryLight };
    }
    onStateUpdate(state) {
      const active = this.variant.showProgressBar && (state.progress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && Boolean(state.actionHrid));
      this.juice.syncProgress(state.progress, state.skilling?.durationSec ?? 0, active);
      if (state.completionCount > this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
        const pal = resolveSkillingPalette(state.skilling?.tierPalette ?? "standard", this.elapsed, this.getFallbackPalette());
        this.juice.triggerCompletion({
          anchorX: this.variant.propX - 8,
          anchorY: this.variant.zone === "woodcutting" ? 92 : 112,
          yieldLabel: state.skilling?.recentYieldLabel ?? null,
          currentCount: state.skilling?.currentCount ?? state.currentCount ?? 0,
          maxCount: state.skilling?.maxCount ?? state.maxCount ?? 0,
          color: pal.barHighlight,
          itemHrid: state.skilling?.targetItemHrid ?? null
        });
        this.juice.spawnRadialParticles(this.variant.propX - 16, this.variant.propY - 28, 16, this.variant.sparkFrame, "spark_gold", 48);
        if (this.variant.zone === "woodcutting") {
          this.juice.spawnRadialParticles(this.variant.propX - 4, this.variant.propY - 72, 10, "spark_leaf", "spark_gold", 48);
        }
      } else if (state.completionCount < this.lastCompletionCount) {
        this.lastCompletionCount = state.completionCount;
      }
      const dblSeq = state.labyrinth?.doubleProgressSeq ?? 0;
      if (dblSeq > this.lastDoubleProgressSeq) {
        this.lastDoubleProgressSeq = dblSeq;
        this.juice.triggerDoubleProgress(240, 82);
        this.juice.spawnRadialParticles(this.variant.propX - 16, this.variant.propY - 30, 24, "spark_gold", this.variant.sparkFrame, 48);
      }
    }
    update(dtSec) {
      const dt = Math.min(0.05, Math.max(0, dtSec));
      this.elapsed += dt;
      this.juice.update(dt);
      this.ambientTimer += dt;
      if (this.ambientTimer >= 0.3) {
        this.ambientTimer = 0;
        const seed = Math.floor(this.elapsed * 13);
        this.juice.addParticle({
          x: this.variant.propX + seed * 23 % 36 - 18,
          y: this.variant.zone === "woodcutting" ? 148 : this.variant.propY - 30,
          vx: (seed % 5 - 2) * 4,
          vy: this.variant.zone === "woodcutting" ? 12 + seed % 8 : -14 - seed % 10,
          life: 0,
          maxLife: 1,
          frame: this.variant.sparkFrame
        }, 40);
      }
    }
    render(batcher, _atlas, state, _secondary, extras, options) {
      const t2 = this.elapsed;
      const v = this.variant;
      const rawProgress = Math.min(1, Math.max(0, state.progress));
      const isGathering = v.showProgressBar && (rawProgress > 1e-3 || this.juice.completionTimer > 0 || state.zone !== "idle" && Boolean(state.actionHrid));
      this.juice.syncProgress(rawProgress, state.skilling?.durationSec ?? 0, isGathering);
      const progress = this.juice.getDisplayProgress();
      const pal = resolveSkillingPalette(state.skilling?.tierPalette ?? "standard", t2, this.getFallbackPalette());
      const cycle = computeActionCycle(progress, t2, this.juice.completionTimer, isGathering);
      if (this.juice.observeCycleImpact(cycle)) {
        this.juice.spawnRadialParticles(v.propX - 16, v.propY - 26, 9, v.sparkFrame, "spark_gold", 48);
        if (v.zone === "woodcutting") {
          this.juice.spawnRadialParticles(v.propX - 4, v.propY - 68, 5, "spark_leaf", "spark_gold", 48);
        }
      }
      const parallaxX = v.zone === "market" ? 0 : Math.round(Math.sin(t2 * 0.22) * 1.5);
      batcher.drawSprite({ frame: v.backdropFrame, x: parallaxX, y: 0 });
      if (v.secondaryProp) batcher.drawSprite({ frame: v.secondaryProp.frame, x: v.secondaryProp.x, y: v.secondaryProp.y });
      batcher.drawSprite({ frame: "hero_shadow", x: v.heroX + 2, y: v.heroY + 2 });
      batcher.drawSprite({ frame: "hero_shadow", x: v.propX, y: v.propY + 2, scaleX: 2, scaleY: 1 });
      const propShakeX = this.juice.getPropShakeX(t2);
      const flashBoost = this.juice.getPropFlashBoost();
      const actionNodeAtlas = options?.actionNodeAtlas ?? null;
      const nodeSlug = isGatheringZone(v.zone) ? resolveGatheringNodeSlug(v.zone, state) : null;
      const nodeSlot = nodeSlug && actionNodeAtlas && isGatheringZone(v.zone) ? actionNodeAtlas.requestOrGet(batcher.getWebGLContext(), nodeSlug, v.zone) : null;
      if (nodeSlot && actionNodeAtlas && typeof batcher.drawActionNodeSprite === "function") {
        batcher.drawActionNodeSprite({
          atlas: actionNodeAtlas,
          slot: nodeSlot,
          x: v.propX + propShakeX,
          y: v.propY,
          r: flashBoost,
          g: flashBoost,
          b: flashBoost
        });
      } else {
        const tier = state.skilling?.tierPalette ?? "standard";
        const tierTintMix = tier === "standard" ? 0 : v.zone === "milking" ? 0.36 : 0.3;
        const propFrame = Math.floor(t2 * (v.zone === "idle" ? 6 : 2.4)) % 2 === 0 ? v.propFrames[0] : v.propFrames[1];
        batcher.drawSprite({
          frame: propFrame,
          x: v.propX + propShakeX,
          y: v.propY,
          r: (1 - tierTintMix + pal.tint[0] * tierTintMix) * flashBoost,
          g: (1 - tierTintMix + pal.tint[1] * tierTintMix) * flashBoost,
          b: (1 - tierTintMix + pal.tint[2] * tierTintMix) * flashBoost
        });
      }
      const itemAtlas = options?.itemAtlas ?? null;
      if (isGathering && state.skilling?.targetItemHrid) {
        drawWorkstationItem(batcher, itemAtlas, state.skilling.targetItemHrid, {
          x: v.propX + propShakeX,
          y: v.zone === "woodcutting" ? v.propY - 58 : v.propY - 40,
          progress,
          elapsed: t2,
          isImpact: cycle.isImpactFrame,
          flashBoost,
          glowColor: pal.barHighlight
        });
      }
      const drewPaperDoll = renderPaperDollHero(batcher, {
        x: v.heroX,
        y: v.heroY,
        elapsed: t2,
        equipment: state.equipment,
        itemAtlas,
        paperDollAtlas: options?.paperDollAtlas ?? null,
        appearanceMode: options?.appearanceMode,
        avatarAtlas: options?.avatarAtlas ?? null,
        avatarHrid: state.avatarHrid,
        avatarOutfitHrid: state.avatarOutfitHrid,
        choreography: resolveSkillChoreography(v.zone),
        activeToolHrid: isGathering ? state.skilling?.activeToolHrid ?? null : null,
        swingPhase: isGathering ? cycle.frameIndex / 3 : 0,
        isActing: isGathering
      });
      if (!drewPaperDoll) {
        const capeFrame = Math.floor(t2 * (v.zone === "idle" ? 2.5 : 4.8)) % 2 === 0 ? "hero_cape_0" : "hero_cape_1";
        const bodyFrame = isGathering && v.heroToolPrefix ? `${v.heroToolPrefix}_${cycle.frameIndex}` : Math.floor(t2 * 2) % 2 === 0 ? "hero_idle_0" : "hero_idle_1";
        batcher.drawSprite({ frame: capeFrame, x: v.heroX + cycle.lungeX, y: v.heroY });
        batcher.drawSprite({ frame: bodyFrame, x: v.heroX + cycle.lungeX, y: v.heroY });
      }
      if (v.showProgressBar && !options?.bannerMode) drawSkillingProgressBar(batcher, progress, pal);
      drawLabyrinthRoomOverlay(batcher, t2, state.labyrinth, this.juice.doubleBurstTimer);
      this.juice.renderPopups(batcher, itemAtlas);
      batcher.flushAlpha();
      batcher.flushItems?.(itemAtlas);
      drawSkillingShaderFx(
        batcher,
        t2,
        v.propX,
        v.propY,
        v.propX,
        v.zone === "woodcutting" ? v.propY - 64 : v.propY - 26,
        v.heroX + 8,
        v.heroY - 24,
        v.zone === "idle" ? 1.15 + 0.18 * Math.sin(t2 * 7.5) : 0.78 + progress * 0.3 + this.juice.completionTimer * 0.55,
        this.juice.propFlashTimer * 1.2,
        pal
      );
      this.juice.renderBurst(batcher, v.propX - 16, v.propY - 32, pal.tint, extras);
      this.juice.renderParticles(batcher, pal.tint);
      batcher.flushAdditive();
    }
  };

  // src/scenes/scene-registry.ts
  var ALL_ISLAND_ZONES = Object.freeze([
    "combat",
    "enhancing",
    "alchemy",
    "labyrinth",
    "cheesesmithing",
    "crafting",
    "tailoring",
    "cooking",
    "brewing",
    "milking",
    "foraging",
    "woodcutting",
    "market",
    "idle"
  ]);
  var LABYRINTH_SKILLING_ROUTE_ZONES = /* @__PURE__ */ new Set([
    "milking",
    "foraging",
    "woodcutting",
    "cheesesmithing",
    "crafting",
    "tailoring",
    "cooking",
    "brewing",
    "alchemy",
    "enhancing"
  ]);
  function resolveEffectiveSceneZone(state) {
    const lab = state.labyrinth;
    if (lab?.active || state.zone === "labyrinth") {
      const roomType = lab?.roomType ?? "portal";
      if (roomType === "combat") {
        return "combat";
      }
      if (roomType === "skilling" && lab?.skillZone && LABYRINTH_SKILLING_ROUTE_ZONES.has(lab.skillZone)) {
        return lab.skillZone;
      }
      return "labyrinth";
    }
    return state.zone;
  }
  __name(resolveEffectiveSceneZone, "resolveEffectiveSceneZone");
  function createDefaultSceneRegistry() {
    const registry = /* @__PURE__ */ new Map();
    const register = /* @__PURE__ */ __name((desc) => {
      registry.set(desc.zone, desc);
    }, "register");
    register({
      zone: "combat",
      atlasId: "boss-arena",
      atlasVersion: 2,
      requiredFrames: ["backdrop_cavern", "hero_magic_idle_0"],
      secondaryAtlasId: "monsters",
      secondaryAtlasVersion: 2,
      extraAtlasIds: ["vfx-flipbooks", ...ANIMATED_MONSTER_ATLAS_IDS],
      archetype: "boss-arena",
      create: /* @__PURE__ */ __name(() => new BossArenaScene(), "create")
    });
    for (const zone of ["enhancing", "alchemy", "labyrinth"]) {
      register({
        zone,
        atlasId: "arcane-sanctuary",
        atlasVersion: 3,
        requiredFrames: ["hero_enhancing_0", "hero_alchemy_0", "burst_celestial_0", "burst_crack_0"],
        archetype: "arcane-sanctuary",
        create: /* @__PURE__ */ __name(() => new ArcaneSanctuaryScene(zone), "create")
      });
    }
    for (const zone of ["cheesesmithing", "crafting", "tailoring", "cooking", "brewing"]) {
      register({
        zone,
        atlasId: "indoor-workshop",
        atlasVersion: 4,
        requiredFrames: [
          "hero_smithing_0",
          "hero_cheesemaking_0",
          "hero_crafting_0",
          "hero_tailoring_0",
          "hero_cooking_0",
          "hero_brewing_0",
          "station_cheese_press",
          "cheese_burble",
          "cheese_eternal",
          "burst_spark_0"
        ],
        archetype: "indoor-workshop",
        create: /* @__PURE__ */ __name(() => new IndoorWorkshopScene(zone), "create")
      });
    }
    for (const zone of ["milking", "foraging", "woodcutting", "market", "idle"]) {
      register({
        zone,
        atlasId: "wilds-town",
        atlasVersion: 3,
        requiredFrames: ["hero_woodcutting_0", "hero_foraging_0", "hero_milking_0", "burst_spark_0"],
        archetype: "wilds-town",
        create: /* @__PURE__ */ __name(() => new WildsTownScene(zone), "create")
      });
    }
    return registry;
  }
  __name(createDefaultSceneRegistry, "createDefaultSceneRegistry");

  // src/scenes/scene-manager.ts
  var BANNER_TARGET_FPS = 18;
  var FULLSCREEN_TARGET_FPS = 60;
  var SceneManager = class {
    static {
      __name(this, "SceneManager");
    }
    atlasCache;
    itemAtlas = new ItemPixelAtlas();
    avatarAtlas = new AvatarPixelAtlas();
    monsterAtlas = new MonsterPixelAtlas();
    actionNodeAtlas = new ActionNodePixelAtlas();
    batcher = new WebGL2SpriteBatcher();
    registry;
    instances = /* @__PURE__ */ new Map();
    canvas = null;
    resizeObserver = null;
    state = INITIAL_MIRROR_STATE;
    activeScene = INITIAL_MIRROR_STATE.zone;
    pinnedScene = null;
    lastActionHrid = INITIAL_MIRROR_STATE.actionHrid;
    lastLabyrinthRoomKey = "";
    activeAtlas = null;
    activeTexture = null;
    loadingAtlasId = null;
    secondaryAtlas = null;
    secondaryTexture = null;
    loadingSecondaryId = null;
    extraAtlases = /* @__PURE__ */ new Map();
    extraTextures = /* @__PURE__ */ new Map();
    loadingExtraIds = /* @__PURE__ */ new Set();
    paperDollAtlas = null;
    paperDollTexture = null;
    loadingPaperDoll = false;
    running = false;
    rafId = null;
    lastRafTime = 0;
    loadingTime = 0;
    targetFps = FULLSCREEN_TARGET_FPS;
    viewportVisible = true;
    layoutMode = "integer";
    appearanceMode = "equipment";
    // Performance telemetry
    rafTickCount = 0;
    frameSamples = [];
    maxFrameMs = 0;
    sceneChangeHandler = null;
    isDocumentHidden() {
      if (typeof document === "undefined") return false;
      return document.hidden === true || document.visibilityState === "hidden";
    }
    handleVisibilityChange = /* @__PURE__ */ __name(() => {
      if (!this.running) return;
      if (this.isDocumentHidden()) {
        this.cancelRaf();
      } else if (this.viewportVisible) {
        this.lastRafTime = 0;
        this.scheduleRaf();
      }
    }, "handleVisibilityChange");
    handleWindowResize = /* @__PURE__ */ __name(() => {
      this.syncLayout();
      if (!this.running) {
        this.renderOnce(0);
      }
    }, "handleWindowResize");
    constructor(options) {
      this.atlasCache = new AtlasCache({ baseUrl: options?.atlasBaseUrl });
      this.registry = options?.registry ?? createDefaultSceneRegistry();
      this.getOrCreateScene(this.activeScene).enter(this.state);
    }
    getRegistry() {
      return this.registry;
    }
    getAtlasCache() {
      return this.atlasCache;
    }
    getItemPixelAtlas() {
      return this.itemAtlas;
    }
    getAvatarPixelAtlas() {
      return this.avatarAtlas;
    }
    getMonsterPixelAtlas() {
      return this.monsterAtlas;
    }
    getActionNodePixelAtlas() {
      return this.actionNodeAtlas;
    }
    getAppearanceMode() {
      return this.appearanceMode;
    }
    setAppearanceMode(mode) {
      const next = mode === "cosmetic" ? "cosmetic" : "equipment";
      if (this.appearanceMode === next) return;
      this.appearanceMode = next;
      if (!this.running) this.renderOnce(0);
    }
    getActiveScene() {
      return this.activeScene;
    }
    getActiveSceneInstance() {
      return this.getOrCreateScene(this.activeScene);
    }
    getPinnedScene() {
      return this.pinnedScene;
    }
    setSceneChangeHandler(handler) {
      this.sceneChangeHandler = handler;
    }
    setTargetFps(fps) {
      if (!Number.isFinite(fps) || fps <= 0) return;
      this.targetFps = Math.min(FULLSCREEN_TARGET_FPS, Math.max(1, Math.round(fps)));
    }
    getTargetFps() {
      return this.targetFps;
    }
    setViewportVisible(visible) {
      if (this.viewportVisible === visible) return;
      this.viewportVisible = visible;
      if (!visible) {
        this.cancelRaf();
      } else if (this.running && !this.isDocumentHidden()) {
        this.lastRafTime = 0;
        this.scheduleRaf();
      }
    }
    setLayoutMode(mode) {
      this.layoutMode = mode;
      this.syncLayout();
    }
    getDiagnostics() {
      const layout = this.batcher.getLayout();
      const avg = this.frameSamples.length > 0 ? this.frameSamples.reduce((acc, v) => acc + v, 0) / this.frameSamples.length : 0;
      const desc = this.getDescriptor(this.activeScene);
      return Object.freeze({
        backend: this.batcher.getBackend(),
        activeScene: this.activeScene,
        liveZone: this.state.zone,
        pinnedScene: this.pinnedScene,
        activeAtlasId: this.activeAtlas?.sceneId ?? null,
        logicalWidth: LOGICAL_WIDTH,
        logicalHeight: LOGICAL_HEIGHT,
        integerScale: layout.scale,
        targetFps: this.targetFps,
        viewportVisible: this.viewportVisible,
        running: this.running && this.rafId !== null,
        rafTickCount: this.rafTickCount,
        avgFrameMs: Number(avg.toFixed(3)),
        maxFrameMs: Number(this.maxFrameMs.toFixed(3)),
        atlasReady: this.activeAtlas !== null && this.activeAtlas.sceneId === desc.atlasId && (!desc.secondaryAtlasId || this.secondaryAtlas?.sceneId === desc.secondaryAtlasId) && (desc.extraAtlasIds ?? []).every((id) => this.extraAtlases.get(id)?.sceneId === id),
        atlas: this.atlasCache.getDiagnostics(),
        itemAtlas: this.itemAtlas.getDiagnostics(),
        avatarAtlas: this.avatarAtlas.getDiagnostics(),
        monsterAtlas: this.monsterAtlas.getDiagnostics(),
        actionNodeAtlas: this.actionNodeAtlas.getDiagnostics(),
        appearanceMode: this.appearanceMode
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
      void this.ensureSceneAtlas(this.activeScene);
    }
    /**
     * 1:1 Real-Time Auto-Routing:
     * Whenever `pinnedScene === null`, immediately routes `activeScene` to `state.zone`
     * across ALL 14 zones, resetting stale state on `zone` or `actionHrid` change.
     */
    setState(state) {
      const prevActionHrid = this.lastActionHrid;
      const prevLabKey = this.lastLabyrinthRoomKey;
      const lab = state.labyrinth;
      const nextLabKey = lab?.active ? `${lab.floor}:${lab.roomType}:${lab.skillZone ?? ""}:${lab.monsterId ?? ""}` : "";
      this.state = state;
      this.lastActionHrid = state.actionHrid;
      this.lastLabyrinthRoomKey = nextLabKey;
      const effectiveZone = resolveEffectiveSceneZone(state);
      if (this.pinnedScene === null && effectiveZone !== this.activeScene) {
        this.switchScene(effectiveZone, false);
        return;
      }
      const activeInst = this.getOrCreateScene(this.activeScene);
      const labRoomChanged = nextLabKey !== prevLabKey && (nextLabKey !== "" || prevLabKey !== "");
      if (this.pinnedScene === null && (labRoomChanged || prevActionHrid !== null && state.actionHrid !== null && prevActionHrid !== state.actionHrid)) {
        activeInst.exit();
        activeInst.enter(state);
      }
      activeInst.onStateUpdate(state);
    }
    /**
     * Unpins any manual preview and snaps immediately back to live `state.zone`.
     */
    followLive() {
      this.pinnedScene = null;
      const effectiveZone = resolveEffectiveSceneZone(this.state);
      if (this.activeScene !== effectiveZone) {
        this.switchScene(effectiveZone, false);
      } else {
        this.sceneChangeHandler?.(this.activeScene, null);
      }
    }
    /**
     * Switches active full-screen scene.
     * Calls `exit()` on previous scene, evicts unused GPU textures (`gl.deleteTexture`)
     * via `AtlasCache.evictExcept()`, and calls `enter(state)` on the new scene.
     */
    switchScene(zone, pin = true) {
      const targetZone = this.registry.has(zone) ? zone : "idle";
      if (pin) {
        this.pinnedScene = targetZone;
      }
      const nextDesc = this.getDescriptor(targetZone);
      const sameZone = this.activeScene === targetZone;
      const atlasMatches = this.activeAtlas?.sceneId === nextDesc.atlasId;
      const secondaryMatches = !nextDesc.secondaryAtlasId || this.secondaryAtlas?.sceneId === nextDesc.secondaryAtlasId;
      const nextExtraIds = nextDesc.extraAtlasIds ?? [];
      const extrasMatch = nextExtraIds.every((id) => this.extraAtlases.get(id)?.sceneId === id);
      if (sameZone && atlasMatches && secondaryMatches && extrasMatch) {
        this.sceneChangeHandler?.(this.activeScene, this.pinnedScene);
        return;
      }
      if (!sameZone) {
        const prevInst = this.instances.get(this.activeScene);
        prevInst?.exit();
        this.activeScene = targetZone;
      }
      const gl = this.batcher.getWebGLContext();
      const keepIds = [nextDesc.atlasId];
      if (nextDesc.secondaryAtlasId) {
        keepIds.push(nextDesc.secondaryAtlasId);
      }
      for (const id of nextExtraIds) {
        keepIds.push(id);
      }
      if (this.paperDollAtlas || this.paperDollTexture) {
        keepIds.push("hero-paperdoll");
      }
      this.atlasCache.evictExcept(gl, keepIds);
      if (nextDesc.secondaryAtlasId !== "monsters") {
        this.monsterAtlas.evictGpu(gl);
      } else {
        void this.monsterAtlas.ensureSpriteSheetLoaded();
      }
      if (!isGatheringZone(targetZone)) {
        this.actionNodeAtlas.evictGpu(gl);
      } else {
        void this.actionNodeAtlas.ensureSpriteSheetLoaded();
      }
      if (!atlasMatches) {
        this.activeAtlas = null;
        this.activeTexture = null;
      }
      if (!nextDesc.secondaryAtlasId || !secondaryMatches) {
        this.secondaryAtlas = null;
        this.secondaryTexture = null;
      }
      const keepExtraSet = new Set(nextExtraIds);
      for (const key of [...this.extraAtlases.keys()]) {
        if (!keepExtraSet.has(key)) {
          this.extraAtlases.delete(key);
          this.extraTextures.delete(key);
        }
      }
      const nextInst = this.getOrCreateScene(targetZone);
      nextInst.enter(this.state);
      nextInst.onStateUpdate(this.state);
      this.sceneChangeHandler?.(this.activeScene, this.pinnedScene);
      if (!atlasMatches || !secondaryMatches || !extrasMatch) {
        void this.ensureSceneAtlas(targetZone);
      } else if (this.running) {
        this.renderOnce(0);
      }
    }
    getDescriptor(zone) {
      return this.registry.get(zone) ?? this.registry.get("idle");
    }
    getOrCreateScene(zone) {
      const desc = this.getDescriptor(zone);
      let inst = this.instances.get(desc.zone);
      if (!inst) {
        inst = desc.create();
        this.instances.set(desc.zone, inst);
      }
      return inst;
    }
    async ensureSceneAtlas(zone) {
      if (!this.canvas) return;
      const desc = this.getDescriptor(zone);
      const sceneId = desc.atlasId;
      const secondaryId = desc.secondaryAtlasId ?? null;
      const loadPrimary = /* @__PURE__ */ __name(async () => {
        if (this.activeAtlas?.sceneId === sceneId && (this.batcher.getBackend() !== "webgl2" || this.activeTexture)) {
          return;
        }
        if (this.loadingAtlasId === sceneId) return;
        this.loadingAtlasId = sceneId;
        try {
          const loaded = await this.atlasCache.loadAtlas(sceneId, {
            expectedVersion: desc.atlasVersion,
            requiredFrames: desc.requiredFrames
          });
          const currentNeededAtlas = this.getDescriptor(this.activeScene).atlasId;
          if (currentNeededAtlas !== sceneId) {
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
      }, "loadPrimary");
      const loadSecondary = /* @__PURE__ */ __name(async () => {
        if (!secondaryId) return;
        if (this.secondaryAtlas?.sceneId === secondaryId && (this.batcher.getBackend() !== "webgl2" || this.secondaryTexture)) {
          return;
        }
        if (this.loadingSecondaryId === secondaryId) return;
        this.loadingSecondaryId = secondaryId;
        try {
          const loaded = await this.atlasCache.loadAtlas(secondaryId, {
            expectedVersion: desc.secondaryAtlasVersion
          });
          const currentNeededSecondary = this.getDescriptor(this.activeScene).secondaryAtlasId;
          if (currentNeededSecondary !== secondaryId) {
            this.atlasCache.evictScene(this.batcher.getWebGLContext(), secondaryId);
            return;
          }
          const gl = this.batcher.getWebGLContext();
          this.secondaryAtlas = loaded;
          this.secondaryTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
          this.renderOnce(0);
        } catch {
        } finally {
          if (this.loadingSecondaryId === secondaryId) {
            this.loadingSecondaryId = null;
          }
        }
      }, "loadSecondary");
      const extraIds = desc.extraAtlasIds ?? [];
      const loadExtra = /* @__PURE__ */ __name(async (extraId) => {
        if (this.extraAtlases.get(extraId)?.sceneId === extraId && (this.batcher.getBackend() !== "webgl2" || this.extraTextures.get(extraId))) {
          return;
        }
        if (this.loadingExtraIds.has(extraId)) return;
        this.loadingExtraIds.add(extraId);
        try {
          const loaded = await this.atlasCache.loadAtlas(extraId);
          const currentExtras = this.getDescriptor(this.activeScene).extraAtlasIds ?? [];
          if (!currentExtras.includes(extraId)) {
            this.atlasCache.evictScene(this.batcher.getWebGLContext(), extraId);
            return;
          }
          const gl = this.batcher.getWebGLContext();
          this.extraAtlases.set(extraId, loaded);
          this.extraTextures.set(
            extraId,
            gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null
          );
          this.renderOnce(0);
        } catch {
        } finally {
          this.loadingExtraIds.delete(extraId);
        }
      }, "loadExtra");
      const loadPaperDoll = /* @__PURE__ */ __name(async () => {
        if (this.paperDollAtlas?.sceneId === "hero-paperdoll" && (this.batcher.getBackend() !== "webgl2" || this.paperDollTexture)) {
          return;
        }
        if (this.loadingPaperDoll) return;
        this.loadingPaperDoll = true;
        try {
          const loaded = await this.atlasCache.loadAtlas("hero-paperdoll");
          const gl = this.batcher.getWebGLContext();
          this.paperDollAtlas = loaded;
          this.paperDollTexture = gl ? this.atlasCache.getOrCreateWebGLTexture(gl, loaded) : null;
          this.renderOnce(0);
        } catch {
        } finally {
          this.loadingPaperDoll = false;
        }
      }, "loadPaperDoll");
      await Promise.all([
        loadPrimary(),
        loadSecondary(),
        loadPaperDoll(),
        ...extraIds.map((id) => loadExtra(id))
      ]);
    }
    start() {
      if (this.running) {
        if (this.viewportVisible && !this.isDocumentHidden()) {
          this.scheduleRaf();
        }
        return;
      }
      this.running = true;
      this.lastRafTime = 0;
      this.syncLayout();
      void this.ensureSceneAtlas(this.activeScene);
      if (this.viewportVisible && !this.isDocumentHidden()) {
        this.scheduleRaf();
      }
    }
    stop() {
      this.running = false;
      this.cancelRaf();
    }
    destroy() {
      this.stop();
      const activeInst = this.instances.get(this.activeScene);
      activeInst?.exit();
      this.instances.clear();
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
      const gl = this.batcher.getWebGLContext();
      this.paperDollAtlas = null;
      this.paperDollTexture = null;
      this.itemAtlas.dispose(gl);
      this.avatarAtlas.dispose(gl);
      this.monsterAtlas.dispose(gl);
      this.actionNodeAtlas.dispose(gl);
      this.atlasCache.disposeAll(gl);
      this.batcher.destroy();
      this.canvas = null;
    }
    scheduleRaf() {
      if (this.rafId !== null || !this.running || !this.viewportVisible) return;
      if (this.isDocumentHidden()) {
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
    onFrame = /* @__PURE__ */ __name((now) => {
      this.rafId = null;
      if (!this.running || !this.viewportVisible) return;
      if (this.isDocumentHidden()) {
        return;
      }
      const minIntervalMs = this.targetFps < FULLSCREEN_TARGET_FPS ? 1e3 / this.targetFps : 0;
      if (minIntervalMs > 0 && this.lastRafTime > 0 && now - this.lastRafTime < minIntervalMs - 0.5) {
        this.scheduleRaf();
        return;
      }
      this.rafTickCount += 1;
      const dtSec = this.lastRafTime > 0 ? Math.min(0.1, Math.max(1e-3, (now - this.lastRafTime) / 1e3)) : 1 / this.targetFps;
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
    }, "onFrame");
    renderOnce(dtSec) {
      if (!this.canvas) return;
      this.batcher.beginFrame(0.028, 0.032, 0.078);
      const desc = this.getDescriptor(this.activeScene);
      const inst = this.getOrCreateScene(this.activeScene);
      inst.update(dtSec);
      if (this.activeAtlas && this.activeAtlas.sceneId === desc.atlasId) {
        this.batcher.bindAtlas(this.activeAtlas, this.activeTexture);
        const secBinding = desc.secondaryAtlasId && this.secondaryAtlas?.sceneId === desc.secondaryAtlasId ? { atlas: this.secondaryAtlas, texture: this.secondaryTexture } : null;
        let extraBindings = null;
        if (desc.extraAtlasIds && desc.extraAtlasIds.length > 0) {
          extraBindings = /* @__PURE__ */ new Map();
          for (const id of desc.extraAtlasIds) {
            const atlas = this.extraAtlases.get(id);
            if (atlas && atlas.sceneId === id) {
              extraBindings.set(id, { atlas, texture: this.extraTextures.get(id) ?? null });
            }
          }
        }
        inst.render(this.batcher, this.activeAtlas, this.state, secBinding, extraBindings, {
          bannerMode: this.layoutMode === "external",
          itemAtlas: this.itemAtlas,
          avatarAtlas: this.avatarAtlas,
          monsterAtlas: this.monsterAtlas,
          actionNodeAtlas: this.actionNodeAtlas,
          appearanceMode: this.appearanceMode,
          paperDollAtlas: this.paperDollAtlas ? { atlas: this.paperDollAtlas, texture: this.paperDollTexture } : null
        });
      } else {
        this.loadingTime += dtSec;
        const meta = ZONE_MAP[this.activeScene] ?? ZONE_MAP.idle;
        this.batcher.drawPlaceholderBackdrop(this.loadingTime, meta.accent);
      }
    }
    syncLayout() {
      if (!this.canvas) return;
      if (this.layoutMode === "external") {
        if (this.canvas.width !== LOGICAL_WIDTH || this.canvas.height !== LOGICAL_HEIGHT) {
          this.canvas.width = LOGICAL_WIDTH;
          this.canvas.height = LOGICAL_HEIGHT;
        }
        const gl = this.batcher.getWebGLContext();
        if (gl) {
          gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        }
        return;
      }
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : typeof window !== "undefined" ? window.innerWidth : LOGICAL_WIDTH;
      const h = parent ? parent.clientHeight : typeof window !== "undefined" ? window.innerHeight : LOGICAL_HEIGHT;
      if (w > 0 && h > 0) {
        this.batcher.resizeToContainer(w, h);
      }
    }
  };

  // src/scenes/mini-overworld.ts
  var OVERWORLD_REGIONS = Object.freeze([
    { zone: "combat", category: "flagship", status: "active", icon: "⚔", subtitle: "Boss Arena · Hi-Bit WebGL2 Combat" },
    { zone: "enhancing", category: "arcane", status: "active", icon: "✦", subtitle: "Arcane Sanctuary · Enhancement Altar" },
    { zone: "alchemy", category: "arcane", status: "active", icon: "⚗", subtitle: "Arcane Sanctuary · Emerald Cauldron" },
    { zone: "labyrinth", category: "arcane", status: "active", icon: "🏛", subtitle: "Arcane Sanctuary · Shroud Labyrinth" },
    { zone: "cheesesmithing", category: "production", status: "active", icon: "🔨", subtitle: "Indoor Workshop · Cheese Forge Anvil" },
    { zone: "crafting", category: "production", status: "active", icon: "🏹", subtitle: "Indoor Workshop · Artisan Workbench" },
    { zone: "tailoring", category: "production", status: "active", icon: "🧵", subtitle: "Indoor Workshop · Astral Spinning Loom" },
    { zone: "cooking", category: "production", status: "active", icon: "🍳", subtitle: "Indoor Workshop · Pixel Hearth Stove" },
    { zone: "brewing", category: "production", status: "active", icon: "🍵", subtitle: "Indoor Workshop · Jade Tea Kiln" },
    { zone: "milking", category: "gathering", status: "active", icon: "🥛", subtitle: "Wilds & Town · Sacred Pasture" },
    { zone: "foraging", category: "gathering", status: "active", icon: "🌿", subtitle: "Wilds & Town · Starlit Garden" },
    { zone: "woodcutting", category: "gathering", status: "active", icon: "🪓", subtitle: "Wilds & Town · Ancient Starlight Grove" },
    { zone: "market", category: "arcane", status: "active", icon: "⚖", subtitle: "Wilds & Town · Galactic Market Plaza" }
  ]);
  var MiniOverworldDrawer = class {
    static {
      __name(this, "MiniOverworldDrawer");
    }
    callbacks;
    rootEl = null;
    titleEl = null;
    subEl = null;
    closeBtnEl = null;
    open = false;
    activeZone = "idle";
    liveZone = "idle";
    pinnedZone = null;
    cardButtons = /* @__PURE__ */ new Map();
    cardNames = /* @__PURE__ */ new Map();
    cardBadges = /* @__PURE__ */ new Map();
    constructor(callbacks) {
      this.callbacks = callbacks;
    }
    mount(container) {
      if (this.rootEl) return;
      const backdrop = document.createElement("div");
      backdrop.id = "mwi-pw-overworld-drawer";
      backdrop.className = "mwi-pw-overworld-backdrop";
      backdrop.setAttribute("role", "dialog");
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
      const sub = document.createElement("div");
      sub.className = "mwi-pw-overworld-sub";
      titleWrap.append(title, sub);
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close";
      closeBtn.textContent = "✕";
      closeBtn.addEventListener("click", () => this.close());
      header.append(titleWrap, closeBtn);
      const grid = document.createElement("div");
      grid.className = "mwi-pw-overworld-grid";
      for (const region of OVERWORLD_REGIONS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mwi-pw-region-card mwi-pw-region-${region.status}`;
        btn.setAttribute("data-overworld-zone", region.zone);
        const topRow = document.createElement("div");
        topRow.className = "mwi-pw-region-top";
        const iconName = document.createElement("span");
        iconName.className = "mwi-pw-region-name";
        iconName.textContent = `${region.icon} ${getZoneLabel(region.zone)}`;
        const badge = document.createElement("span");
        badge.className = "mwi-pw-region-badge mwi-pw-badge-active";
        badge.textContent = "ACTIVE";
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
        this.cardNames.set(region.zone, iconName);
        this.cardBadges.set(region.zone, badge);
        grid.appendChild(btn);
      }
      panel.append(header, grid);
      backdrop.appendChild(panel);
      container.appendChild(backdrop);
      this.rootEl = backdrop;
      this.titleEl = title;
      this.subEl = sub;
      this.closeBtnEl = closeBtn;
      this.syncLocale();
      this.syncCards();
    }
    syncLocale() {
      this.rootEl?.setAttribute("aria-label", t("世界地图", "World Map"));
      if (this.titleEl) {
        this.titleEl.textContent = t("🗺 银河像素界 · 世界地图", "🗺 MWI · BIFROST WORLD MAP");
      }
      if (this.subEl) {
        this.subEl.textContent = t(
          "全部 13 个生活与战斗场景已就绪 · 1:1 实时同步当前活动",
          "All 13 MWI Skill Scenes Active · 1:1 Auto-Synced with Live Activity"
        );
      }
      if (this.closeBtnEl) {
        this.closeBtnEl.title = t("关闭世界地图", "Close World Map");
      }
      for (const region of OVERWORLD_REGIONS) {
        const nameEl = this.cardNames.get(region.zone);
        if (nameEl) {
          nameEl.textContent = `${region.icon} ${getZoneLabel(region.zone)}`;
        }
      }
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
    setZones(activeSceneZone, liveMirrorZone, pinnedSceneZone = null) {
      this.activeZone = activeSceneZone;
      this.liveZone = liveMirrorZone;
      this.pinnedZone = pinnedSceneZone;
      this.syncCards();
    }
    syncCards() {
      for (const [zone, btn] of this.cardButtons) {
        const isLive = zone === this.liveZone;
        const isPreview = this.pinnedZone !== null && zone === this.activeZone && !isLive;
        btn.classList.toggle("mwi-pw-region-selected", zone === this.activeZone);
        btn.classList.toggle("mwi-pw-region-live", isLive);
        btn.classList.toggle("mwi-pw-region-preview", isPreview);
        const badge = this.cardBadges.get(zone);
        if (badge) {
          if (isLive) {
            badge.className = "mwi-pw-region-badge mwi-pw-badge-live";
            badge.textContent = "LIVE";
          } else if (isPreview) {
            badge.className = "mwi-pw-region-badge mwi-pw-badge-preview";
            badge.textContent = "PREVIEW";
          } else {
            badge.className = "mwi-pw-region-badge mwi-pw-badge-active";
            badge.textContent = "ACTIVE";
          }
        }
      }
    }
    destroy() {
      this.cardButtons.clear();
      this.cardBadges.clear();
      this.rootEl?.remove();
      this.rootEl = null;
    }
  };

  // src/world/banner-framing.ts
  var FOCAL_Y_MIN = 105;
  var FOCAL_Y_MAX = 225;
  var FOCAL_BAND_HEIGHT = FOCAL_Y_MAX - FOCAL_Y_MIN;
  var FOCAL_CENTER_Y = (FOCAL_Y_MIN + FOCAL_Y_MAX) / 2;
  var FOCAL_CENTER_X = LOGICAL_WIDTH / 2;
  var DESKTOP_BREAKPOINT_PX = 820;
  var MIN_CLEAR_ZONE_WIDTH_PX = 220;
  function computeBannerFraming(headerWidth, headerHeight, options) {
    const logicalWidth = options?.logicalWidth ?? LOGICAL_WIDTH;
    const logicalHeight = options?.logicalHeight ?? LOGICAL_HEIGHT;
    const focalYMin = options?.focalYMin ?? FOCAL_Y_MIN;
    const focalYMax = options?.focalYMax ?? FOCAL_Y_MAX;
    const focalBandHeight = Math.max(1, focalYMax - focalYMin);
    const focalCenterY = (focalYMin + focalYMax) / 2;
    const focalCenterX = options?.focalCenterX ?? logicalWidth / 2;
    const desktopBreakpointPx = options?.desktopBreakpointPx ?? DESKTOP_BREAKPOINT_PX;
    const safeW = Math.max(1, Number.isFinite(headerWidth) ? headerWidth : logicalWidth);
    const safeH = Math.max(1, Number.isFinite(headerHeight) ? headerHeight : focalBandHeight);
    const isDesktop = safeW >= desktopBreakpointPx;
    const scale = safeH / focalBandHeight;
    const canvasWidth = logicalWidth * scale;
    const canvasHeight = logicalHeight * scale;
    const rawOffsetY = safeH / 2 - focalCenterY * scale;
    const minOffsetY = safeH - canvasHeight;
    const canvasOffsetY = Math.min(0, Math.max(minOffsetY, rawOffsetY));
    let viewportWidth = 0;
    let viewportLeft = 0;
    let canvasOffsetX = 0;
    let edgeFeather = false;
    let clearZoneApplied = false;
    const rawClear = isDesktop ? options?.clearZone : null;
    if (rawClear && Number.isFinite(rawClear.left) && Number.isFinite(rawClear.right)) {
      const clampedLeft = Math.max(0, Math.min(safeW, rawClear.left));
      const clampedRight = Math.max(clampedLeft, Math.min(safeW, rawClear.right));
      const clearWidth = clampedRight - clampedLeft;
      if (clearWidth >= MIN_CLEAR_ZONE_WIDTH_PX) {
        clearZoneApplied = true;
        viewportWidth = Math.min(canvasWidth, clearWidth);
        const clearCenter = (clampedLeft + clampedRight) / 2;
        viewportLeft = Math.max(0, Math.min(safeW - viewportWidth, clearCenter - viewportWidth / 2));
        if (canvasWidth <= viewportWidth) {
          canvasOffsetX = 0;
        } else {
          const rawOffsetX = viewportWidth / 2 - focalCenterX * scale;
          const minOffsetX = viewportWidth - canvasWidth;
          canvasOffsetX = Math.min(0, Math.max(minOffsetX, rawOffsetX));
        }
        edgeFeather = viewportWidth < safeW - 8;
      }
    }
    if (!clearZoneApplied) {
      if (canvasWidth <= safeW) {
        viewportWidth = canvasWidth;
        viewportLeft = (safeW - viewportWidth) / 2;
        canvasOffsetX = 0;
        edgeFeather = isDesktop && canvasWidth < safeW - 8;
      } else {
        viewportWidth = safeW;
        viewportLeft = 0;
        const rawOffsetX = viewportWidth / 2 - focalCenterX * scale;
        const minOffsetX = viewportWidth - canvasWidth;
        canvasOffsetX = Math.min(0, Math.max(minOffsetX, rawOffsetX));
        edgeFeather = false;
      }
    }
    const visibleYMin = -canvasOffsetY / scale;
    const visibleYMax = (safeH - canvasOffsetY) / scale;
    const visibleXMin = -canvasOffsetX / scale;
    const visibleXMax = (viewportWidth - canvasOffsetX) / scale;
    return {
      isDesktop,
      headerWidth: safeW,
      headerHeight: safeH,
      scale,
      canvasWidth,
      canvasHeight,
      viewportWidth,
      viewportLeft,
      canvasOffsetX,
      canvasOffsetY,
      visibleYMin,
      visibleYMax,
      visibleXMin,
      visibleXMax,
      edgeFeather,
      clearZoneApplied
    };
  }
  __name(computeBannerFraming, "computeBannerFraming");

  // src/world/shell.ts
  var LABYRINTH_SKILL_ROOM_LABELS_ZH = Object.freeze({
    milking: "挤奶房",
    foraging: "采摘房",
    woodcutting: "伐木房",
    cheesesmithing: "奶酪锻造房",
    crafting: "制作房",
    tailoring: "缝纫房",
    cooking: "烹饪房",
    brewing: "冲泡房",
    alchemy: "炼金房",
    enhancing: "强化房"
  });
  var LABYRINTH_SKILL_ROOM_LABELS_EN = Object.freeze({
    milking: "Milking Room",
    foraging: "Foraging Room",
    woodcutting: "Woodcutting Room",
    cheesesmithing: "Cheesesmithing Room",
    crafting: "Crafting Room",
    tailoring: "Tailoring Room",
    cooking: "Cooking Room",
    brewing: "Brewing Room",
    alchemy: "Alchemy Room",
    enhancing: "Enhancing Room"
  });
  function formatLabyrinthHudSummary(lab, lang = getGameLang()) {
    const floorTag = t(`迷宫 F${lab.floor}`, `Labyrinth F${lab.floor}`, lang);
    if (lab.roomType === "combat") {
      const foe = lab.monsterName ?? lab.monsterId ?? t("迷宫怪物", "Labyrinth Foe", lang);
      const lvl = lab.monsterLevel != null ? ` Lv.${lab.monsterLevel}` : "";
      const rem = lab.remainingSec != null ? ` · ${Math.max(0, Math.round(lab.remainingSec))}s` : "";
      return `${floorTag} · ${foe}${lvl}${rem}`;
    }
    if (lab.roomType === "skilling") {
      const table = lang === "zh" ? LABYRINTH_SKILL_ROOM_LABELS_ZH : LABYRINTH_SKILL_ROOM_LABELS_EN;
      const roomLabel = (lab.skillZone && table[lab.skillZone]) ?? t("技能房", "Skill Room", lang);
      const pct = Math.round(lab.roomProgress * 100);
      const rem = lab.remainingSec != null ? ` · ${Math.max(0, Math.round(lab.remainingSec))}s` : "";
      return `${floorTag} · ${roomLabel} (${pct}%${rem})`;
    }
    if (lab.roomType === "treasure") {
      return `${floorTag} · ${t("宝藏房", "Treasure Room", lang)}`;
    }
    return `${floorTag} · ${t("传送层", "Floor Exit", lang)} (→ F${lab.floor + 1})`;
  }
  __name(formatLabyrinthHudSummary, "formatLabyrinthHudSummary");
  var SHELL_STYLE_ID = "mwi-pw-shell-style";
  var TOP_CONTROLS_ID = "mwi-pw-top-controls";
  var TOGGLE_BTN_ID = "mwi-pw-toggle-btn";
  var BUFF_PILL_ID = "mwi-pw-buff-pill";
  var PERSONAL_BUFF_PILL_ID = "mwi-pw-personal-buff-pill";
  var PERSONAL_BUFF_TOOLTIP_ID = "mwi-pw-personal-buff-tooltip";
  var PERSONAL_BUFF_VISIBLE_CLASS = "mwi-pw-personal-buff-visible";
  var PERSONAL_BUFF_TOOLTIP_OPEN_CLASS = "mwi-pw-personal-buff-tooltip-open";
  var OVERLAY_ID = "mwi-pw-overlay";
  var BANNER_UNDERLAY_ID = "mwi-pw-banner-underlay";
  var COMPACT_HUD_CLASS = "mwi-pw-compact-hud";
  var BUFF_DOCKED_CLASS = "mwi-pw-buff-docked";
  var BUFFS_EXPANDED_CLASS = "mwi-pw-buffs-expanded";
  var HUD_OVERLAP_CLASS = "mwi-pw-hud-overlap";
  var ACTIONS_AWAKE_CLASS = "mwi-pw-actions-awake";
  var OVERLAP_THRESHOLD_PX = 24;
  var ACTIONS_AWAKE_TIMEOUT_MS = 4e3;
  var BANNER_DBLCLICK_EXCLUDE_SELECTOR = 'button, a, input, select, textarea, [role="button"], [class*="Header_myActions"], [class*="Header_communityBuffs"], [class*="Header_rightHeader"], [class*="Header_navLogoAndPlayerCount"], #mwi-pw-top-controls';
  function isBannerStageDoubleClickTarget(target, clientX, clientY, viewportRect) {
    if (!viewportRect) return false;
    const width = viewportRect.width ?? viewportRect.right - viewportRect.left;
    const height = viewportRect.height ?? viewportRect.bottom - viewportRect.top;
    if (width <= 0 || height <= 0) return false;
    if (clientX < viewportRect.left || clientX > viewportRect.right || clientY < viewportRect.top || clientY > viewportRect.bottom) {
      return false;
    }
    const el = target && typeof target.closest === "function" ? target : target?.parentElement ?? null;
    if (el && typeof el.closest === "function" && el.closest(BANNER_DBLCLICK_EXCLUDE_SELECTOR)) {
      return false;
    }
    return true;
  }
  __name(isBannerStageDoubleClickTarget, "isBannerStageDoubleClickTarget");
  var SHELL_CSS = (
    /* css */
    `
/* === MWI · Pixel World — Ambient Header Underlay & HUD De-Occlusion (v0.11.1) === */
.mwi-pw-header-host.mwi-pw-header-pos-rel {
  position: relative;
}

:where(.mwi-pw-header-host > :not(#${BANNER_UNDERLAY_ID}):not(#${TOP_CONTROLS_ID}):not(#${TOGGLE_BTN_ID}):not(#${BUFF_PILL_ID}):not([class*="QuestModal_"])) {
  position: relative;
  z-index: 1;
}

#${BANNER_UNDERLAY_ID} {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

#${BANNER_UNDERLAY_ID}.mwi-pw-banner-hidden {
  display: none;
}

.mwi-pw-banner-viewport {
  position: absolute;
  top: 0;
  bottom: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: var(--mwi-pw-banner-opacity, 0.7);
  transition: opacity 160ms ease, left 160ms ease, width 160ms ease;
}

.mwi-pw-banner-viewport.mwi-pw-banner-feather {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%);
}

.mwi-pw-banner-viewport > .mwi-pw-canvas {
  position: absolute;
  max-width: none;
  max-height: none;
  pointer-events: none;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* Localized edge-only scrim keeps center pixel sprites bright & crisp */
.mwi-pw-banner-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(7, 10, 22, 0.20) 0%,
    rgba(7, 10, 22, 0) 26%,
    rgba(7, 10, 22, 0) 74%,
    rgba(7, 10, 22, 0.24) 100%
  );
}

.mwi-pw-header-host:not(.${COMPACT_HUD_CLASS}) .mwi-pw-banner-scrim {
  background:
    linear-gradient(180deg, rgba(7, 10, 22, 0.34) 0%, rgba(7, 10, 22, 0.14) 50%, rgba(7, 10, 22, 0.38) 100%),
    radial-gradient(ellipse at center, rgba(7, 10, 22, 0.04) 0%, rgba(7, 10, 22, 0.32) 100%);
}

/* === Non-Destructive Compact HUD (Zero DOM Reparenting) === */
.mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_leftHeader"],
.mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_actionInfo"] {
  position: static;
}

#${TOP_CONTROLS_ID} {
  position: absolute;
  top: 6px;
  right: var(--mwi-pw-buff-right, 260px);
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  pointer-events: none;
}

#${BUFF_PILL_ID} {
  height: 24px;
  padding: 0 9px;
  display: none;
  align-items: center;
  gap: 4px;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  color: #e6ecff;
  background: rgba(9, 13, 28, 0.68);
  border: 1px solid rgba(126, 200, 255, 0.38);
  border-radius: 999px;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  pointer-events: auto;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.mwi-pw-header-host.${COMPACT_HUD_CLASS} #${BUFF_PILL_ID}.mwi-pw-buff-pill-visible {
  display: inline-flex;
}

.mwi-pw-header-host.${BUFF_DOCKED_CLASS} #${BUFF_PILL_ID} {
  display: none !important;
}

#${BUFF_PILL_ID}:hover,
#${BUFF_PILL_ID}:focus-visible,
.mwi-pw-header-host.${BUFFS_EXPANDED_CLASS} #${BUFF_PILL_ID} {
  background: rgba(24, 36, 72, 0.88);
  border-color: rgba(158, 216, 255, 0.82);
  box-shadow: 0 0 10px rgba(126, 200, 255, 0.42);
  outline: none;
}

#${PERSONAL_BUFF_PILL_ID} {
  order: -1;
  height: 24px;
  padding: 0 9px;
  display: none;
  align-items: center;
  gap: 4px;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #dff1ff;
  background: rgba(14, 34, 72, 0.78);
  border: 1px solid rgba(96, 185, 255, 0.62);
  border-radius: 999px;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35), 0 0 8px rgba(72, 168, 255, 0.22);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  pointer-events: auto;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.mwi-pw-header-host #${PERSONAL_BUFF_PILL_ID}.${PERSONAL_BUFF_VISIBLE_CLASS} {
  display: inline-flex;
}

#${PERSONAL_BUFF_PILL_ID}:hover,
#${PERSONAL_BUFF_PILL_ID}:focus-visible {
  background: rgba(22, 52, 108, 0.92);
  border-color: rgba(148, 218, 255, 0.92);
  box-shadow: 0 0 12px rgba(96, 185, 255, 0.52);
  outline: none;
}

#${PERSONAL_BUFF_TOOLTIP_ID} {
  position: absolute;
  top: 30px;
  left: 0;
  min-width: 224px;
  max-width: min(340px, 86vw);
  z-index: 7;
  display: none;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(8, 18, 42, 0.94);
  border: 1px solid rgba(96, 185, 255, 0.52);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.6);
  color: #e6f2ff;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  line-height: 1.35;
  pointer-events: none;
  text-align: left;
}

#${PERSONAL_BUFF_TOOLTIP_ID}.${PERSONAL_BUFF_TOOLTIP_OPEN_CLASS} {
  display: flex;
}

.mwi-pw-pb-title {
  font-size: 11px;
  font-weight: 700;
  color: #8fd4ff;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(96, 185, 255, 0.24);
  white-space: nowrap;
}

.mwi-pw-pb-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  white-space: nowrap;
}

.mwi-pw-pb-name {
  color: #e6f2ff;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mwi-pw-pb-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.mwi-pw-pb-boost {
  color: #7ee8ff;
  font-weight: 700;
}

.mwi-pw-pb-time {
  color: #ffd98a;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mwi-pw-pb-hint {
  color: #a9c6ec;
  font-size: 10px;
}

@media (min-width: 820px) {
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_leftHeader"] {
    justify-content: flex-start !important;
    gap: 6px;
    min-width: 0;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_navLogoAndPlayerCount"] {
    flex: 0 0 auto;
    width: auto;
    min-width: 0;
    margin-right: 6px;
    padding-right: 0;
    gap: 2px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_actionInfo"] {
    justify-content: flex-start !important;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_myActions"] {
    margin-left: 0 !important;
    margin-right: 0 !important;
    max-width: min(410px, 34vw);
    flex: 0 1 auto;
    align-self: center;
    padding: 4px 8px;
    border-radius: 8px;
    background: rgba(9, 13, 28, 0.56);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.22);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.32);
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: 34px;
    right: var(--mwi-pw-buff-right, 260px);
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px 8px;
    border-radius: 8px;
    background: rgba(9, 13, 28, 0.86);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1px solid rgba(126, 200, 255, 0.36);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-4px);
    transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFFS_EXPANDED_CLASS} [class*="Header_communityBuffs"],
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}:has(#${BUFF_PILL_ID}:hover) [class*="Header_communityBuffs"],
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}:has(#${BUFF_PILL_ID}:focus-visible) [class*="Header_communityBuffs"],
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"]:hover,
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"]:focus-within {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }

  /* v0.16.1: Docked below Header_myActions — always visible, non-occluding, zero DOM reparenting */
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_myActions"] {
    align-self: flex-start;
    margin-top: 6px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: var(--mwi-pw-buff-dock-top, 72px);
    left: var(--mwi-pw-buff-dock-left, 112px);
    right: auto;
    max-width: min(410px, 34vw);
    z-index: 6;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 3px;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(9, 13, 28, 0.62);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.28);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.34);
    overflow-x: auto;
    scrollbar-width: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    transform-origin: left top;
    transition: opacity 140ms ease, background 140ms ease;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"]::-webkit-scrollbar {
    display: none;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] > * {
    flex: 0 0 auto;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] svg,
  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] img {
    width: 20px;
    height: 20px;
  }
}

@media (max-width: 819px) {
  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_leftHeader"] {
    min-width: 0;
    max-width: 100%;
    align-items: flex-end;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_actionInfo"] {
    min-width: 0;
    max-width: 100%;
    justify-content: flex-end;
    gap: 2px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_myActions"] {
    max-width: 100%;
    padding: 2px 4px;
    border-radius: 6px;
    background: rgba(9, 13, 28, 0.56);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.2);
  }

  #${TOP_CONTROLS_ID} {
    top: 4px;
    left: 6px;
    right: auto;
  }

  #${BUFF_PILL_ID},
  #${PERSONAL_BUFF_PILL_ID} {
    height: 22px;
    padding: 0 7px;
    font-size: 10px;
  }

  #${TOGGLE_BTN_ID}:not(.mwi-pw-floating) {
    height: 22px;
    min-width: 24px;
    padding: 0 6px;
    font-size: 12px;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: 30px;
    left: 6px;
    right: auto;
    max-width: calc(100vw - 12px);
    z-index: 6;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding: 4px 6px;
    border-radius: 8px;
    background: rgba(9, 13, 28, 0.90);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1px solid rgba(126, 200, 255, 0.38);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(-4px);
    transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFFS_EXPANDED_CLASS} [class*="Header_communityBuffs"] {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0);
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"] {
    position: absolute;
    top: auto;
    bottom: 4px;
    left: 6px;
    right: auto;
    max-width: calc(100vw - 12px);
    z-index: 6;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 3px;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(9, 13, 28, 0.72);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(126, 200, 255, 0.30);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.38);
    overflow-x: auto;
    scrollbar-width: none;
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
  }

  .mwi-pw-header-host.${COMPACT_HUD_CLASS}.${BUFF_DOCKED_CLASS} [class*="Header_communityBuffs"]::-webkit-scrollbar {
    display: none;
  }
}

/* === Idle Auto-Fade with Hover / Focus / Tap Wake on Overlap (v0.11.1) === */
.mwi-pw-header-host.${COMPACT_HUD_CLASS} [class*="Header_myActions"] {
  transition: opacity 160ms ease, background 160ms ease;
}

.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"] {
  opacity: 0.42;
  background: rgba(9, 13, 28, 0.34);
}

.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"]:hover,
.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"]:focus,
.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS} [class*="Header_myActions"]:focus-within,
.mwi-pw-header-host.${COMPACT_HUD_CLASS}.${HUD_OVERLAP_CLASS}.${ACTIONS_AWAKE_CLASS} [class*="Header_myActions"] {
  opacity: 1;
  background: rgba(9, 13, 28, 0.56);
}

#${TOGGLE_BTN_ID} {
  height: 24px;
  min-width: 26px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: "Microsoft YaHei", "PingFang SC", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  line-height: 1;
  font-weight: 700;
  color: #e6ecff;
  background: rgba(9, 13, 28, 0.68);
  border: 1px solid rgba(126, 200, 255, 0.38);
  border-radius: 999px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

#${TOGGLE_BTN_ID}:hover,
#${TOGGLE_BTN_ID}:focus-visible {
  background: rgba(24, 36, 72, 0.88);
  border-color: rgba(158, 216, 255, 0.82);
  box-shadow: 0 0 10px rgba(126, 200, 255, 0.42);
  outline: none;
}

#${TOGGLE_BTN_ID}.mwi-pw-btn-off {
  opacity: 0.72;
  border-color: rgba(126, 150, 200, 0.45);
}

#${TOGGLE_BTN_ID}.mwi-pw-floating {
  position: fixed;
  bottom: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  padding: 0;
  z-index: 9998;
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
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}

@media (max-width: 819px) {
  .mwi-pw-hud {
    padding: 6px 8px;
    gap: 6px;
  }
  .mwi-pw-status-chip {
    max-width: 100%;
    font-size: 11px;
  }
  .mwi-pw-hud-btn {
    padding: 3px 7px;
    font-size: 11px;
  }
  .mwi-pw-stage > .mwi-pw-canvas {
    max-width: 100vw;
    height: auto !important;
  }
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

.mwi-pw-hud-btn-live {
  border-color: #46d991;
  color: #d6ffea;
  background: #143628;
}

.mwi-pw-hud-btn-live:hover {
  border-color: #7effbe;
  background: #1e4d3a;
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

.mwi-pw-combat-labels {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  overflow: hidden;
}

.mwi-pw-actor-tag {
  position: absolute;
  transform: translate(-50%, -100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.15;
  text-shadow: 1px 1px 0 #050712, -1px -1px 0 #050712, 1px -1px 0 #050712, -1px 1px 0 #050712;
}

.mwi-pw-actor-name {
  padding: 1px 6px;
  background: rgba(8, 11, 24, 0.78);
  border: 1px solid rgba(110, 148, 220, 0.45);
  color: #e6f2ff;
}

.mwi-pw-actor-tag.is-enemy .mwi-pw-actor-name {
  border-color: rgba(240, 102, 134, 0.52);
  color: #ffe2ea;
}

.mwi-pw-actor-tag.is-downed {
  opacity: 0.58;
}

.mwi-pw-actor-tag.is-downed .mwi-pw-actor-name {
  border-color: rgba(150, 158, 178, 0.45);
  color: #a8b0c4;
  text-decoration: line-through;
}

.mwi-pw-actor-cast {
  padding: 1px 5px;
  font-size: 11px;
  background: rgba(12, 42, 26, 0.88);
  border: 1px solid #3de085;
  color: #9effbe;
}

.mwi-pw-biome-banner {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 700;
  color: #dbe8ff;
  background: rgba(9, 12, 26, 0.84);
  border: 1px solid #3d528a;
  white-space: nowrap;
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
  background: linear-gradient(180deg, #1b2242 0%, #12172e 100%);
  border-color: #36477a;
}

.mwi-pw-region-card.mwi-pw-region-live {
  background: linear-gradient(180deg, #15382c 0%, #102026 100%);
  border-color: #46d991;
  box-shadow: 0 0 12px rgba(70, 217, 145, 0.28);
}

.mwi-pw-region-card.mwi-pw-region-preview {
  background: linear-gradient(180deg, #2b1d4e 0%, #171734 100%);
  border-color: #c792ff;
  box-shadow: 0 0 12px rgba(199, 146, 255, 0.28);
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
  color: #dbe6ff;
  background: #253363;
  border: 1px solid #4860a8;
}

.mwi-pw-badge-live {
  color: #0b2418;
  background: #52e89d;
}

.mwi-pw-badge-preview {
  color: #1a102e;
  background: #cfa2ff;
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
  __name(injectShellStyle, "injectShellStyle");
  var PanoramicWorldShell = class {
    static {
      __name(this, "PanoramicWorldShell");
    }
    engine;
    callbacks;
    mode;
    presentationMode;
    bannerOpacity;
    compactHud;
    buffMode;
    appearanceMode;
    buffsPinned = false;
    buffsHovered = false;
    buffHoverTimer = null;
    hudOverlapping = false;
    actionsAwake = false;
    actionsAwakeTimer = null;
    open = false;
    bannerIntersecting = true;
    lastBannerFraming = null;
    headerHostEl = null;
    bannerUnderlayEl = null;
    bannerViewportEl = null;
    topControlsEl = null;
    toggleBtn = null;
    buffPillEl = null;
    personalBuffPillEl = null;
    personalBuffTooltipEl = null;
    personalBuffSnapshot = EMPTY_PERSONAL_BUFF_SNAPSHOT;
    personalBuffHovered = false;
    personalBuffTimer = null;
    boundBuffsEl = null;
    boundMyActionsEl = null;
    overlayEl = null;
    stageEl = null;
    canvasEl = null;
    statusDotEl = null;
    statusTextEl = null;
    followLiveBtnEl = null;
    overworldBtnEl = null;
    appearanceBtnEl = null;
    compactHudBtnEl = null;
    opacityBtnEl = null;
    modeBtnEl = null;
    minimizeBtnEl = null;
    offBtnEl = null;
    combatLabelsEl = null;
    overworldDrawer = null;
    mountObserver = null;
    headerResizeObserver = null;
    headerIntersectionObserver = null;
    observerRafId = null;
    framingRafId = null;
    lastMirrorZone = "idle";
    lastState = null;
    lastLang = getGameLang();
    handleKeyDown = /* @__PURE__ */ __name((event) => {
      if (event.key === "Escape") {
        if (this.overworldDrawer?.isOpen()) {
          this.overworldDrawer.close();
        } else if (this.presentationMode === "fullscreen") {
          this.minimizeToBanner();
        } else if (this.isBuffsExpanded()) {
          this.setBuffsExpanded(false);
        }
      }
    }, "handleKeyDown");
    handleDocumentClick = /* @__PURE__ */ __name((event) => {
      if (!this.buffsPinned) return;
      const target = event.target;
      if (target && (this.buffPillEl?.contains(target) || this.personalBuffPillEl?.contains(target) || this.boundBuffsEl?.contains(target))) {
        return;
      }
      this.setBuffsExpanded(false);
    }, "handleDocumentClick");
    handleBuffMouseEnter = /* @__PURE__ */ __name(() => {
      if (!this.isDesktopViewport() || !this.isCompactHudActive() || this.buffMode !== "collapsed") {
        return;
      }
      if (this.buffHoverTimer !== null) {
        clearTimeout(this.buffHoverTimer);
        this.buffHoverTimer = null;
      }
      this.buffsHovered = true;
      this.syncBuffDisclosureClass();
    }, "handleBuffMouseEnter");
    handleBuffMouseLeave = /* @__PURE__ */ __name(() => {
      if (!this.isDesktopViewport()) return;
      if (this.buffHoverTimer !== null) {
        clearTimeout(this.buffHoverTimer);
      }
      this.buffHoverTimer = setTimeout(() => {
        this.buffHoverTimer = null;
        this.buffsHovered = false;
        this.syncBuffDisclosureClass();
      }, 180);
    }, "handleBuffMouseLeave");
    handleMyActionsWake = /* @__PURE__ */ __name(() => {
      if (!this.isCompactHudActive() || !this.hudOverlapping) return;
      this.wakeMyActions();
    }, "handleMyActionsWake");
    handleHeaderDblClick = /* @__PURE__ */ __name((event) => {
      if (this.presentationMode !== "banner") return;
      const viewportRect = this.bannerViewportEl?.getBoundingClientRect();
      if (isBannerStageDoubleClickTarget(event.target, event.clientX, event.clientY, viewportRect)) {
        this.setPresentationMode("fullscreen");
      }
    }, "handleHeaderDblClick");
    constructor(engine, initialMode, callbacks, options) {
      this.engine = engine;
      this.mode = initialMode;
      this.callbacks = callbacks;
      this.presentationMode = options?.presentationMode ?? DEFAULT_PREFERENCES.mode;
      this.bannerOpacity = normalizeBannerOpacity(
        options?.bannerOpacity ?? DEFAULT_PREFERENCES.bannerOpacity
      );
      this.buffMode = options?.buffMode === "docked" || options?.buffMode === "collapsed" || options?.buffMode === "native" ? options.buffMode : typeof options?.compactHud === "boolean" ? options.compactHud ? "collapsed" : "native" : DEFAULT_PREFERENCES.buffMode;
      this.compactHud = this.buffMode !== "native";
      this.appearanceMode = options?.appearanceMode === "cosmetic" ? "cosmetic" : DEFAULT_PREFERENCES.appearanceMode;
      this.engine.setAppearanceMode?.(this.appearanceMode);
    }
    mount() {
      if (typeof document === "undefined") return;
      injectShellStyle();
      this.ensureOverlay();
      this.ensureHeaderBanner();
      this.ensureBuffPill();
      this.ensureToggleButton();
      this.ensurePersonalBuffPill();
      this.applyPresentationMode(this.presentationMode, false);
      this.syncHudControls();
      document.addEventListener("keydown", this.handleKeyDown);
      document.addEventListener("click", this.handleDocumentClick);
      if (typeof MutationObserver !== "undefined" && !this.mountObserver) {
        this.mountObserver = new MutationObserver(() => {
          if (this.observerRafId !== null) return;
          const schedule = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (cb) => setTimeout(() => cb(Date.now()), 16);
          this.observerRafId = schedule(() => {
            this.observerRafId = null;
            if (!this.headerHostEl?.isConnected || !document.getElementById(BANNER_UNDERLAY_ID)) {
              this.ensureHeaderBanner();
              if (this.presentationMode === "banner") {
                this.attachCanvasToActiveHost();
                this.syncEnginePlayback();
              }
            }
            if (!document.getElementById(TOP_CONTROLS_ID) || !document.getElementById(TOGGLE_BTN_ID) || !document.getElementById(PERSONAL_BUFF_PILL_ID)) {
              this.ensureBuffPill();
              this.ensureToggleButton();
              this.ensurePersonalBuffPill();
            } else {
              this.ensureBuffPill();
              this.ensurePersonalBuffPill();
            }
            this.syncCompactHudState();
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
    getPresentationMode() {
      return this.presentationMode;
    }
    getBannerOpacity() {
      return this.bannerOpacity;
    }
    getCompactHud() {
      return this.compactHud;
    }
    getBuffMode() {
      return this.buffMode;
    }
    setBuffMode(mode) {
      const next = mode === "docked" || mode === "collapsed" || mode === "native" ? mode : DEFAULT_PREFERENCES.buffMode;
      const prevCompact = this.compactHud;
      this.buffMode = next;
      this.compactHud = next !== "native";
      if (next !== "collapsed") {
        this.buffsPinned = false;
        this.buffsHovered = false;
      }
      this.syncCompactHudState();
      if (this.presentationMode === "banner") {
        this.applyBannerFraming();
      }
      this.syncHudControls();
      if (prevCompact !== this.compactHud) {
        this.callbacks.onCompactHudChange?.(this.compactHud);
      }
      this.callbacks.onBuffModeChange?.(this.buffMode);
    }
    cycleBuffMode() {
      this.setBuffMode(cycleBuffLayoutMode(this.buffMode));
      return this.buffMode;
    }
    setCompactHud(enabled) {
      const nextCompact = Boolean(enabled);
      const nextBuffMode = nextCompact ? this.buffMode === "native" ? "collapsed" : this.buffMode : "native";
      this.setBuffMode(nextBuffMode);
    }
    toggleCompactHud() {
      this.setCompactHud(!this.compactHud);
      return this.compactHud;
    }
    getAppearanceMode() {
      return this.appearanceMode;
    }
    setAppearanceMode(mode) {
      const next = mode === "cosmetic" ? "cosmetic" : "equipment";
      this.appearanceMode = next;
      this.engine.setAppearanceMode?.(next);
      this.syncHudControls();
      this.callbacks.onAppearanceModeChange?.(next);
    }
    toggleAppearanceMode() {
      this.setAppearanceMode(this.appearanceMode === "cosmetic" ? "equipment" : "cosmetic");
      return this.appearanceMode;
    }
    isBuffsExpanded() {
      return this.isCompactHudActive() && (this.buffsPinned || this.buffsHovered);
    }
    setBuffsExpanded(expanded) {
      if (this.buffHoverTimer !== null) {
        clearTimeout(this.buffHoverTimer);
        this.buffHoverTimer = null;
      }
      this.buffsPinned = expanded && this.isCompactHudActive();
      if (!expanded) {
        this.buffsHovered = false;
      }
      this.syncBuffDisclosureClass();
    }
    toggleBuffsExpanded() {
      const next = !this.buffsPinned;
      this.setBuffsExpanded(next);
      return this.isBuffsExpanded();
    }
    getCanvas() {
      return this.canvasEl;
    }
    getLastBannerFraming() {
      return this.lastBannerFraming;
    }
    isHudOverlapping() {
      return this.hudOverlapping;
    }
    isActionsAwake() {
      return this.actionsAwake;
    }
    wakeMyActions(durationMs = ACTIONS_AWAKE_TIMEOUT_MS) {
      if (!this.isCompactHudActive() || !this.hudOverlapping) return;
      this.actionsAwake = true;
      this.headerHostEl?.classList.add(ACTIONS_AWAKE_CLASS);
      if (this.actionsAwakeTimer !== null) {
        clearTimeout(this.actionsAwakeTimer);
      }
      this.actionsAwakeTimer = setTimeout(() => {
        this.actionsAwakeTimer = null;
        this.actionsAwake = false;
        this.headerHostEl?.classList.remove(ACTIONS_AWAKE_CLASS);
      }, durationMs);
    }
    setPresentationMode(nextMode) {
      this.applyPresentationMode(nextMode, true);
    }
    setBannerOpacity(opacity) {
      const normalized = normalizeBannerOpacity(opacity);
      this.bannerOpacity = normalized;
      this.applyBannerOpacityStyle();
      this.syncHudControls();
      this.callbacks.onBannerOpacityChange?.(normalized);
    }
    cycleBannerOpacity() {
      const next = cycleBannerOpacityValue(this.bannerOpacity, this.presentationMode);
      this.bannerOpacity = next.bannerOpacity;
      this.applyBannerOpacityStyle();
      this.callbacks.onBannerOpacityChange?.(next.bannerOpacity);
      if (this.presentationMode !== "fullscreen" && next.mode !== this.presentationMode) {
        this.applyPresentationMode(next.mode, true);
      } else {
        this.syncHudControls();
      }
      return this.bannerOpacity;
    }
    openWorld() {
      this.applyPresentationMode("fullscreen", true);
    }
    minimizeToBanner() {
      const targetMode = this.bannerOpacity <= 0 ? "off" : "banner";
      this.applyPresentationMode(targetMode, true);
    }
    turnOff() {
      this.applyPresentationMode("off", true);
    }
    close() {
      this.minimizeToBanner();
    }
    openOverworld() {
      if (this.presentationMode !== "fullscreen") this.openWorld();
      this.overworldDrawer?.openDrawer();
    }
    closeOverworld() {
      this.overworldDrawer?.close();
    }
    toggleOverworld() {
      if (this.presentationMode !== "fullscreen") this.openWorld();
      return this.overworldDrawer?.toggle() ?? false;
    }
    toggleWorld() {
      if (this.presentationMode === "fullscreen") {
        this.minimizeToBanner();
      } else {
        this.openWorld();
      }
      return this.open;
    }
    handleCompactTriggerClick() {
      if (this.presentationMode === "off") {
        if (this.bannerOpacity <= 0) {
          this.bannerOpacity = DEFAULT_PREFERENCES.bannerOpacity;
          this.applyBannerOpacityStyle();
          this.callbacks.onBannerOpacityChange?.(this.bannerOpacity);
        }
        this.applyPresentationMode("banner", true);
        return;
      }
      if (this.presentationMode === "banner") {
        this.openWorld();
        return;
      }
      this.minimizeToBanner();
    }
    applyPresentationMode(nextMode, emitCallback) {
      if (!this.overlayEl) this.ensureOverlay();
      this.ensureHeaderBanner();
      this.presentationMode = nextMode;
      this.open = nextMode === "fullscreen";
      if (this.overlayEl) {
        this.overlayEl.classList.toggle("mwi-pw-open", this.open);
        this.overlayEl.setAttribute("aria-hidden", this.open ? "false" : "true");
      }
      if (!this.open) {
        this.overworldDrawer?.close();
      }
      if (this.bannerUnderlayEl) {
        this.bannerUnderlayEl.classList.toggle("mwi-pw-banner-hidden", nextMode !== "banner");
      }
      this.applyBannerOpacityStyle();
      this.syncCompactHudState();
      this.syncPersonalBuffPill();
      this.attachCanvasToActiveHost();
      this.syncToggleButtonAppearance();
      this.syncHudControls();
      if (this.lastState) {
        this.syncCombatLabels(this.lastState, this.engine.getActiveScene?.() ?? this.lastState.zone);
      }
      this.syncEnginePlayback();
      if (emitCallback) {
        this.callbacks.onPresentationModeChange?.(nextMode);
      }
    }
    attachCanvasToActiveHost() {
      const canvas = this.canvasEl;
      if (!canvas) return;
      if (this.presentationMode === "fullscreen") {
        canvas.style.position = "";
        canvas.style.left = "";
        canvas.style.top = "";
        if (this.stageEl && canvas.parentElement !== this.stageEl) {
          if (this.combatLabelsEl && this.combatLabelsEl.parentElement === this.stageEl) {
            this.stageEl.insertBefore(canvas, this.combatLabelsEl);
          } else {
            this.stageEl.appendChild(canvas);
          }
        }
        this.engine.setLayoutMode?.("integer");
        this.engine.syncLayout?.();
        return;
      }
      if (this.presentationMode === "banner" && this.bannerViewportEl) {
        if (canvas.parentElement !== this.bannerViewportEl) {
          this.bannerViewportEl.appendChild(canvas);
        }
        this.engine.setLayoutMode?.("external");
        this.applyBannerFraming();
      }
    }
    applyBannerOpacityStyle() {
      if (this.bannerViewportEl) {
        this.bannerViewportEl.style.setProperty("--mwi-pw-banner-opacity", String(this.bannerOpacity));
        this.bannerViewportEl.style.opacity = String(this.bannerOpacity);
      }
    }
    applyBannerFraming() {
      if (!this.headerHostEl || !this.bannerViewportEl || !this.canvasEl) return null;
      const rect = this.headerHostEl.getBoundingClientRect();
      const headerW = rect.width > 0 ? rect.width : this.headerHostEl.clientWidth;
      const headerH = rect.height > 0 ? rect.height : this.headerHostEl.clientHeight;
      if (headerW <= 0 || headerH <= 0) return null;
      let clearZone;
      let myActionsEl = null;
      let actionRect = null;
      const rightHeader = queryFirst(
        MWI_SELECTORS.headerRightHeader,
        this.headerHostEl
      );
      this.syncTopControlsOffset(rect, headerW, rightHeader);
      if (this.isCompactHudActive()) {
        myActionsEl = queryFirst(MWI_SELECTORS.headerMyActions, this.headerHostEl);
        this.ensureMyActionsBinding(myActionsEl);
        const margin = 8;
        if (myActionsEl) {
          actionRect = myActionsEl.getBoundingClientRect();
          let rightEdge = 0;
          if (this.buffMode === "docked") {
            if (actionRect.width > 0) {
              const dockLeft = Math.max(8, Math.round(actionRect.left - rect.left));
              const dockTop = Math.max(
                0,
                Math.min(Math.round(headerH - 30), Math.round(actionRect.bottom - rect.top + 4))
              );
              this.headerHostEl.style.setProperty("--mwi-pw-buff-dock-left", `${dockLeft}px`);
              this.headerHostEl.style.setProperty("--mwi-pw-buff-dock-top", `${dockTop}px`);
            }
            const buffsEl = queryFirst(
              MWI_SELECTORS.headerCommunityBuffs,
              this.headerHostEl
            );
            const buffsRect = buffsEl?.getBoundingClientRect() ?? null;
            const actionRight = actionRect.width > 0 ? actionRect.right - rect.left : 0;
            const dockedBuffsRight = buffsRect && buffsRect.width > 0 ? buffsRect.right - rect.left : 0;
            const leftBound = Math.max(actionRight, dockedBuffsRight);
            rightEdge = leftBound > 0 ? leftBound + 12 : 0;
          } else {
            rightEdge = actionRect.width > 0 ? actionRect.right - rect.left + margin : 0;
          }
          const rightLimit = rightHeader && rightHeader.getBoundingClientRect().width > 0 ? rightHeader.getBoundingClientRect().left - rect.left - margin : headerW;
          clearZone = {
            left: Math.max(0, rightEdge),
            right: Math.min(headerW, rightLimit)
          };
        }
      }
      const framing = computeBannerFraming(headerW, headerH, { clearZone });
      this.lastBannerFraming = framing;
      if (this.isCompactHudActive()) {
        let overlapPx = 0;
        if (actionRect && actionRect.width > 0) {
          const actionLeft = actionRect.left - rect.left;
          const actionRight = actionRect.right - rect.left;
          overlapPx = Math.max(
            0,
            Math.min(framing.viewportLeft + framing.viewportWidth, actionRight) - Math.max(framing.viewportLeft, actionLeft)
          );
        }
        const isOverlapping = Boolean(myActionsEl) && (!framing.clearZoneApplied || overlapPx > OVERLAP_THRESHOLD_PX);
        this.setHudOverlap(isOverlapping);
      } else {
        this.setHudOverlap(false);
      }
      this.bannerViewportEl.style.left = `${framing.viewportLeft}px`;
      this.bannerViewportEl.style.width = `${framing.viewportWidth}px`;
      this.bannerViewportEl.classList.toggle("mwi-pw-banner-feather", framing.edgeFeather);
      if (this.presentationMode === "banner") {
        this.canvasEl.style.position = "absolute";
        this.canvasEl.style.width = `${framing.canvasWidth}px`;
        this.canvasEl.style.height = `${framing.canvasHeight}px`;
        this.canvasEl.style.left = `${framing.canvasOffsetX}px`;
        this.canvasEl.style.top = `${framing.canvasOffsetY}px`;
      }
      return framing;
    }
    syncEnginePlayback() {
      if (this.presentationMode === "off") {
        this.engine.stop();
        return;
      }
      if (this.presentationMode === "fullscreen") {
        this.engine.setTargetFps?.(FULLSCREEN_TARGET_FPS);
        this.engine.setViewportVisible?.(true);
        this.engine.start();
        return;
      }
      this.engine.setTargetFps?.(BANNER_TARGET_FPS);
      const hasBannerHost = Boolean(this.headerHostEl?.isConnected && this.bannerViewportEl);
      this.engine.setViewportVisible?.(hasBannerHost && this.bannerIntersecting);
      if (hasBannerHost && this.bannerIntersecting) {
        this.engine.start();
      } else {
        this.engine.stop();
      }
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
      this.lastState = state;
      const lang = getGameLang();
      if (lang !== this.lastLang) {
        this.lastLang = lang;
        this.syncHudControls();
      }
      if (state.personalBuffs) {
        this.updatePersonalBuffs(state.personalBuffs, state.updatedAt > 0 ? state.updatedAt : Date.now());
      } else if (this.personalBuffSnapshot.source !== "none") {
        this.syncPersonalBuffPill(Date.now());
      }
      this.engine.setState(state);
      this.renderHud(state);
    }
    updatePersonalBuffs(snapshot, now = Date.now()) {
      this.personalBuffSnapshot = snapshot;
      this.syncPersonalBuffPill(now);
    }
    refreshHud() {
      const lang = getGameLang();
      if (lang !== this.lastLang) {
        this.lastLang = lang;
        this.syncHudControls();
        this.syncPersonalBuffPill(Date.now());
      }
      if (this.lastState) {
        this.renderHud(this.lastState);
      }
    }
    renderHud(state) {
      const activeScene = this.engine.getActiveScene?.() ?? state.zone;
      const pinnedScene = this.engine.getPinnedScene?.() ?? null;
      this.overworldDrawer?.setZones(activeScene, state.zone, pinnedScene);
      this.syncFollowLiveButton(pinnedScene);
      if (!this.statusTextEl || !this.statusDotEl) return;
      const meta = ZONE_MAP[state.zone] ?? ZONE_MAP.idle;
      const pct = Math.round(state.progress * 100);
      const countInfo = state.currentCount !== null ? state.maxCount !== null && state.maxCount > 0 ? ` [${state.currentCount}/${state.maxCount}]` : ` [×${state.currentCount}]` : "";
      const monsterInfo = state.zone === "combat" && state.monsterName && !state.actionName.includes(state.monsterName) ? ` · ⚔ ${state.monsterName}` : "";
      const liveEffectiveZone = resolveEffectiveSceneZone(state);
      const previewPrefix = pinnedScene !== null && pinnedScene !== liveEffectiveZone ? `[PREVIEW: ${getZoneLabel(pinnedScene)}] · LIVE: ` : "";
      this.statusDotEl.style.backgroundColor = meta.accent;
      if (state.labyrinth?.active) {
        const labSummary = formatLabyrinthHudSummary(state.labyrinth);
        this.statusTextEl.textContent = `${previewPrefix}${state.characterName} · ${labSummary}`;
      } else {
        this.statusTextEl.textContent = `${previewPrefix}${state.characterName} · ${getZoneLabel(state.zone)} · ${state.actionName}${monsterInfo}${countInfo} (${pct}%)`;
      }
      this.syncCombatLabels(state, activeScene);
    }
    syncCombatLabels(state, activeScene) {
      const layer = this.combatLabelsEl;
      if (!layer) return;
      if (this.presentationMode !== "fullscreen" || activeScene !== "combat" || state.combat.allies.length === 0 && state.combat.enemies.length === 0) {
        if (layer.childElementCount > 0) layer.textContent = "";
        layer.style.display = "none";
        return;
      }
      layer.style.display = "block";
      const frag = document.createDocumentFragment();
      const allySlots = computeFormationSlots(Math.max(1, state.combat.allies.length), "ally");
      const enemySlots = computeFormationSlots(Math.max(1, state.combat.enemies.length), "enemy");
      const addTag = /* @__PURE__ */ __name((name, hp, maxHp, alive, isAlly, castName, slotX, slotY) => {
        const tag = document.createElement("div");
        tag.className = `mwi-pw-actor-tag${isAlly ? "" : " is-enemy"}${alive ? "" : " is-downed"}`;
        tag.style.left = `${slotX / LOGICAL_WIDTH * 100}%`;
        tag.style.top = `${(slotY - 56) / LOGICAL_HEIGHT * 100}%`;
        const nameEl = document.createElement("span");
        nameEl.className = "mwi-pw-actor-name";
        nameEl.textContent = alive ? `${name} [${Math.round(hp)}/${Math.round(maxHp)}]` : `${name} [0/${Math.round(maxHp)} · ${t("阵亡", "KO")}]`;
        tag.appendChild(nameEl);
        if (alive && castName) {
          const castEl = document.createElement("span");
          castEl.className = "mwi-pw-actor-cast";
          castEl.textContent = `✦ ${castName}`;
          tag.appendChild(castEl);
        }
        frag.appendChild(tag);
      }, "addTag");
      state.combat.allies.forEach((a, i) => {
        const slot = allySlots[Math.min(i, allySlots.length - 1)];
        addTag(a.name, a.hp, a.maxHp, a.alive, true, a.castingAbilityName, slot.x, slot.y);
      });
      state.combat.enemies.forEach((e, i) => {
        const slot = enemySlots[Math.min(i, enemySlots.length - 1)];
        addTag(e.name, e.hp, e.maxHp, e.alive, false, e.castingAbilityName, slot.x, slot.y);
      });
      const biome = getCombatBiome(state.combat.combatZoneId);
      const biomeName = isZhLang() ? biome.nameCn : biome.nameEn;
      const banner = document.createElement("div");
      banner.className = "mwi-pw-biome-banner";
      if (state.labyrinth?.active && state.labyrinth.roomType === "combat") {
        const rem = state.labyrinth.remainingSec != null ? ` · ${Math.max(0, Math.round(state.labyrinth.remainingSec))}s` : "";
        const floorLabel = t(`迷宫 F${state.labyrinth.floor}`, `Labyrinth F${state.labyrinth.floor}`);
        banner.textContent = `⚔ ${floorLabel} · ${biomeName} (${state.combat.allies.length}v${state.combat.enemies.length}${rem})`;
      } else {
        banner.textContent = `⚔ ${biomeName} (${state.combat.allies.length}v${state.combat.enemies.length})`;
      }
      frag.appendChild(banner);
      layer.textContent = "";
      layer.appendChild(frag);
    }
    syncFollowLiveButton(pinnedScene) {
      if (!this.followLiveBtnEl) return;
      this.followLiveBtnEl.style.display = pinnedScene !== null ? "inline-flex" : "none";
    }
    syncToggleButtonAppearance() {
      if (!this.toggleBtn) return;
      if (this.presentationMode === "off") {
        const label = t("恢复像素世界背景", "Restore Pixel World");
        this.toggleBtn.textContent = "✦";
        this.toggleBtn.title = label;
        this.toggleBtn.setAttribute("aria-label", label);
        this.toggleBtn.classList.add("mwi-pw-btn-off");
      } else {
        const label = t("放大像素世界", "Expand Pixel World");
        this.toggleBtn.textContent = "⤢";
        this.toggleBtn.title = label;
        this.toggleBtn.setAttribute("aria-label", label);
        this.toggleBtn.classList.remove("mwi-pw-btn-off");
      }
    }
    syncHudControls() {
      this.lastLang = getGameLang();
      if (this.followLiveBtnEl) {
        this.followLiveBtnEl.textContent = t("↩ 回到当前活动", "↩ Follow Live");
        this.followLiveBtnEl.title = t(
          "回到当前正在进行的活动场景",
          "Snap back to your live MWI activity scene"
        );
      }
      if (this.overworldBtnEl) {
        this.overworldBtnEl.textContent = t("🗺 世界地图", "🗺 World Map");
        this.overworldBtnEl.title = t("打开世界地图", "Open World Map");
      }
      if (this.appearanceBtnEl) {
        this.appearanceBtnEl.textContent = this.appearanceMode === "cosmetic" ? t("外观: 时装", "Look: Outfit") : t("外观: 装备", "Look: Gear");
        this.appearanceBtnEl.title = t(
          "切换人物外观：装备纸娃娃 / 角色时装",
          "Toggle Appearance: Gear / Outfit"
        );
        this.appearanceBtnEl.setAttribute("aria-pressed", this.appearanceMode === "cosmetic" ? "true" : "false");
      }
      if (this.compactHudBtnEl) {
        if (this.buffMode === "docked") {
          this.compactHudBtnEl.textContent = t("Buff: 挪位", "Buffs: Docked");
          this.compactHudBtnEl.title = t(
            "社区增益停靠在行动条下方，不折叠也不挡动画",
            "Buffs Docked Below Action Bar"
          );
          this.compactHudBtnEl.setAttribute("aria-pressed", "true");
        } else if (this.buffMode === "collapsed") {
          this.compactHudBtnEl.textContent = t("Buff: 折叠", "Buffs: Pill");
          this.compactHudBtnEl.title = t("社区增益折叠为胶囊", "Buffs Collapsed to Pill");
          this.compactHudBtnEl.setAttribute("aria-pressed", "true");
        } else {
          this.compactHudBtnEl.textContent = t("Buff: 原生", "Buffs: Native");
          this.compactHudBtnEl.title = t("恢复原生顶栏布局", "Native Header Layout");
          this.compactHudBtnEl.setAttribute("aria-pressed", "false");
        }
      }
      if (this.modeBtnEl) {
        this.modeBtnEl.textContent = this.mode === "fullscreen" ? t("窗口: 全屏", "View: Full") : t("窗口: 半屏", "View: Half");
      }
      if (this.opacityBtnEl) {
        const pct = Math.round(this.bannerOpacity * 100);
        this.opacityBtnEl.textContent = pct <= 0 ? t("顶部背景: 0% (关)", "Backdrop: Off") : t(`顶部透明: ${pct}%`, `Backdrop: ${pct}%`);
        this.opacityBtnEl.title = t(
          "切换顶部背景透明度 (70% → 45% → 100% → 0%)",
          "Cycle Backdrop Opacity (70% → 45% → 100% → 0%)"
        );
      }
      if (this.minimizeBtnEl) {
        this.minimizeBtnEl.textContent = t("⤡ 收起到顶部", "⤡ Minimize");
        this.minimizeBtnEl.title = t("收起到顶部背景 (ESC)", "Minimize to Header (ESC)");
      }
      if (this.offBtnEl) {
        this.offBtnEl.textContent = t("✕ 关闭背景", "✕ Hide");
        this.offBtnEl.title = t("关闭像素世界背景", "Hide Pixel World");
      }
      if (this.personalBuffPillEl) {
        this.personalBuffPillEl.setAttribute("aria-label", t("个人增益倒计时", "Personal Buff Countdown"));
        this.personalBuffPillEl.title = t("个人增益详情", "Personal Buffs");
      }
      if (this.buffPillEl) {
        this.buffPillEl.setAttribute("aria-label", t("社区增益", "Community Buffs"));
        this.buffPillEl.title = t("查看社区增益", "Toggle Community Buffs");
      }
      if (this.statusTextEl && !this.lastState) {
        this.statusTextEl.textContent = t(
          "Adventurer · 星光营地 · 空闲 (0%)",
          "Adventurer · Idle Camp · Idle (0%)"
        );
      }
      this.syncToggleButtonAppearance();
      this.overworldDrawer?.syncLocale();
    }
    destroy() {
      this.presentationMode = "off";
      this.open = false;
      this.buffsPinned = false;
      this.buffsHovered = false;
      if (this.buffHoverTimer !== null) {
        clearTimeout(this.buffHoverTimer);
        this.buffHoverTimer = null;
      }
      this.stopPersonalBuffTimer();
      this.personalBuffHovered = false;
      this.setHudOverlap(false);
      this.unbindBuffContainer();
      this.unbindMyActions();
      this.overworldDrawer?.close();
      this.engine.stop();
      this.engine.destroy();
      if (this.observerRafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(this.observerRafId);
        this.observerRafId = null;
      }
      if (this.framingRafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(this.framingRafId);
        this.framingRafId = null;
      }
      this.overworldDrawer?.destroy();
      this.overworldDrawer = null;
      if (this.mountObserver) {
        this.mountObserver.disconnect();
        this.mountObserver = null;
      }
      if (this.headerResizeObserver) {
        this.headerResizeObserver.disconnect();
        this.headerResizeObserver = null;
      }
      if (this.headerIntersectionObserver) {
        this.headerIntersectionObserver.disconnect();
        this.headerIntersectionObserver = null;
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("keydown", this.handleKeyDown);
        document.removeEventListener("click", this.handleDocumentClick);
      }
      this.headerHostEl?.removeEventListener("dblclick", this.handleHeaderDblClick);
      this.headerHostEl?.classList.remove(
        "mwi-pw-header-host",
        "mwi-pw-header-pos-rel",
        COMPACT_HUD_CLASS,
        BUFF_DOCKED_CLASS,
        BUFFS_EXPANDED_CLASS,
        HUD_OVERLAP_CLASS,
        ACTIONS_AWAKE_CLASS
      );
      this.headerHostEl?.style.setProperty("--mwi-pw-buff-right", "");
      this.headerHostEl?.style.setProperty("--mwi-pw-buff-dock-left", "");
      this.headerHostEl?.style.setProperty("--mwi-pw-buff-dock-top", "");
      this.bannerUnderlayEl?.remove();
      this.topControlsEl?.remove();
      this.toggleBtn?.remove();
      this.buffPillEl?.remove();
      this.personalBuffPillEl?.remove();
      this.personalBuffTooltipEl?.remove();
      this.overlayEl?.remove();
      this.headerHostEl = null;
      this.bannerUnderlayEl = null;
      this.bannerViewportEl = null;
      this.topControlsEl = null;
      this.toggleBtn = null;
      this.buffPillEl = null;
      this.personalBuffPillEl = null;
      this.personalBuffTooltipEl = null;
      this.overlayEl = null;
      this.stageEl = null;
      this.canvasEl = null;
    }
    isDesktopViewport() {
      if (typeof window === "undefined") return true;
      const width = typeof window.innerWidth === "number" && window.innerWidth > 0 ? window.innerWidth : this.headerHostEl?.clientWidth ?? 1024;
      return width >= DESKTOP_BREAKPOINT_PX;
    }
    isCompactHudActive() {
      return this.presentationMode === "banner" && this.compactHud;
    }
    unbindBuffContainer() {
      if (this.boundBuffsEl) {
        this.boundBuffsEl.removeEventListener("mouseenter", this.handleBuffMouseEnter);
        this.boundBuffsEl.removeEventListener("mouseleave", this.handleBuffMouseLeave);
        this.boundBuffsEl = null;
      }
    }
    unbindMyActions() {
      if (this.boundMyActionsEl) {
        this.boundMyActionsEl.removeEventListener("touchstart", this.handleMyActionsWake);
        this.boundMyActionsEl.removeEventListener("pointerdown", this.handleMyActionsWake);
        this.boundMyActionsEl = null;
      }
    }
    ensureMyActionsBinding(myActionsEl) {
      const target = myActionsEl !== void 0 ? myActionsEl : this.headerHostEl?.isConnected ? queryFirst(MWI_SELECTORS.headerMyActions, this.headerHostEl) : null;
      if (target === this.boundMyActionsEl) return;
      this.unbindMyActions();
      if (target) {
        target.addEventListener("touchstart", this.handleMyActionsWake, { passive: true });
        target.addEventListener("pointerdown", this.handleMyActionsWake);
        this.boundMyActionsEl = target;
      }
    }
    clearActionsAwake() {
      if (this.actionsAwakeTimer !== null) {
        clearTimeout(this.actionsAwakeTimer);
        this.actionsAwakeTimer = null;
      }
      this.actionsAwake = false;
      this.headerHostEl?.classList.remove(ACTIONS_AWAKE_CLASS);
    }
    setHudOverlap(overlapping) {
      this.hudOverlapping = overlapping;
      this.headerHostEl?.classList.toggle(HUD_OVERLAP_CLASS, overlapping);
      if (!overlapping) {
        this.clearActionsAwake();
      }
    }
    scheduleBannerFraming() {
      if (typeof requestAnimationFrame !== "function") return;
      if (this.framingRafId !== null) return;
      this.framingRafId = requestAnimationFrame(() => {
        this.framingRafId = null;
        if (this.presentationMode === "banner") {
          this.applyBannerFraming();
        }
      });
    }
    syncBuffDisclosureClass() {
      const expanded = this.isBuffsExpanded();
      this.headerHostEl?.classList.toggle(BUFFS_EXPANDED_CLASS, expanded);
      this.buffPillEl?.setAttribute("aria-expanded", expanded ? "true" : "false");
    }
    syncCompactHudState() {
      const active = this.isCompactHudActive();
      const docked = active && this.buffMode === "docked";
      const prevCompact = this.headerHostEl?.classList.contains(COMPACT_HUD_CLASS) ?? false;
      const prevDocked = this.headerHostEl?.classList.contains(BUFF_DOCKED_CLASS) ?? false;
      if (!active) {
        this.buffsPinned = false;
        this.buffsHovered = false;
        if (this.buffHoverTimer !== null) {
          clearTimeout(this.buffHoverTimer);
          this.buffHoverTimer = null;
        }
        this.setHudOverlap(false);
      }
      this.headerHostEl?.classList.toggle(COMPACT_HUD_CLASS, active);
      this.headerHostEl?.classList.toggle(BUFF_DOCKED_CLASS, docked);
      if (!docked) {
        this.headerHostEl?.style.setProperty("--mwi-pw-buff-dock-left", "");
        this.headerHostEl?.style.setProperty("--mwi-pw-buff-dock-top", "");
      }
      this.syncBuffDisclosureClass();
      this.ensureBuffPill();
      this.ensurePersonalBuffPill();
      this.ensureMyActionsBinding();
      if ((prevCompact !== active || prevDocked !== docked) && this.presentationMode === "banner") {
        this.scheduleBannerFraming();
      }
    }
    syncTopControlsOffset(headerRect, headerW, rightHeader) {
      if (!this.headerHostEl) return;
      const rect = headerRect ?? this.headerHostEl.getBoundingClientRect();
      const width = headerW ?? (rect.width > 0 ? rect.width : this.headerHostEl.clientWidth);
      if (width <= 0) return;
      const rightEl = rightHeader !== void 0 ? rightHeader : queryFirst(MWI_SELECTORS.headerRightHeader, this.headerHostEl);
      if (rightEl) {
        const rightRect = rightEl.getBoundingClientRect();
        if (rightRect.width > 0) {
          const buffRight = Math.max(
            8,
            Math.min(width - 100, width - (rightRect.left - rect.left) + 8)
          );
          this.headerHostEl.style.setProperty("--mwi-pw-buff-right", `${Math.round(buffRight)}px`);
        }
      } else {
        this.headerHostEl.style.setProperty("--mwi-pw-buff-right", "40px");
      }
    }
    ensureTopControls(header) {
      let controls = document.getElementById(TOP_CONTROLS_ID);
      if (!controls) {
        controls = document.createElement("div");
        controls.id = TOP_CONTROLS_ID;
      }
      this.topControlsEl = controls;
      if (controls.parentElement !== header) {
        header.appendChild(controls);
      }
      return controls;
    }
    stopPersonalBuffTimer() {
      if (this.personalBuffTimer !== null) {
        clearInterval(this.personalBuffTimer);
        this.personalBuffTimer = null;
      }
    }
    ensurePersonalBuffTimer() {
      if (this.personalBuffTimer !== null) return;
      this.personalBuffTimer = setInterval(() => {
        this.syncPersonalBuffPill(Date.now());
      }, 1e3);
    }
    renderPersonalBuffTooltip(now = Date.now()) {
      const tip = this.personalBuffTooltipEl;
      if (!tip) return;
      const active = getActivePersonalBuffs(this.personalBuffSnapshot, now);
      const show = this.personalBuffHovered && this.presentationMode === "banner" && (active.length > 0 || this.personalBuffSnapshot.source === "dom" && this.personalBuffSnapshot.domCount > 0);
      tip.classList.toggle(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS, show);
      if (!show) {
        return;
      }
      tip.textContent = "";
      const lang = getGameLang();
      const title = document.createElement("div");
      title.className = "mwi-pw-pb-title";
      const count = active.length > 0 ? active.length : this.personalBuffSnapshot.domCount;
      title.textContent = t(`⏫ 个人增益 (×${count})`, `⏫ Personal Buffs (×${count})`, lang);
      tip.appendChild(title);
      if (active.length > 0) {
        for (const buff of active) {
          const row = document.createElement("div");
          row.className = "mwi-pw-pb-row";
          const nameEl = document.createElement("span");
          nameEl.className = "mwi-pw-pb-name";
          nameEl.textContent = formatPersonalBuffName(buff.typeHrid, buff.name, lang);
          const metaEl = document.createElement("span");
          metaEl.className = "mwi-pw-pb-meta";
          const boostStr = formatPersonalBuffBoost(buff);
          if (boostStr) {
            const boostEl = document.createElement("span");
            boostEl.className = "mwi-pw-pb-boost";
            boostEl.textContent = boostStr;
            metaEl.appendChild(boostEl);
          }
          if (buff.expireTime !== null) {
            const timeEl = document.createElement("span");
            timeEl.className = "mwi-pw-pb-time";
            timeEl.textContent = formatPersonalBuffDetailedCountdown(buff.expireTime - now);
            metaEl.appendChild(timeEl);
          }
          row.append(nameEl, metaEl);
          tip.appendChild(row);
        }
      } else {
        const hint = document.createElement("div");
        hint.className = "mwi-pw-pb-hint";
        hint.textContent = t(
          `已激活 ${this.personalBuffSnapshot.domCount} 个个人增益 · 点击展开详情`,
          `${this.personalBuffSnapshot.domCount} personal buff(s) active · Click to expand`,
          lang
        );
        tip.appendChild(hint);
      }
    }
    syncPersonalBuffPill(now = Date.now()) {
      const pill = this.personalBuffPillEl;
      if (!pill) return;
      if (this.presentationMode !== "banner") {
        pill.classList.remove(PERSONAL_BUFF_VISIBLE_CLASS);
        pill.style.display = "none";
        this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
        this.stopPersonalBuffTimer();
        return;
      }
      const label = formatPersonalBuffPillLabel(this.personalBuffSnapshot, now);
      if (!label) {
        pill.classList.remove(PERSONAL_BUFF_VISIBLE_CLASS);
        pill.style.display = "none";
        this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
        this.stopPersonalBuffTimer();
        return;
      }
      pill.textContent = label;
      pill.style.display = "";
      pill.classList.add(PERSONAL_BUFF_VISIBLE_CLASS);
      const active = getActivePersonalBuffs(this.personalBuffSnapshot, now);
      const hasTimedBuff = active.some((b) => b.expireTime !== null);
      if (hasTimedBuff) {
        this.ensurePersonalBuffTimer();
      } else {
        this.stopPersonalBuffTimer();
      }
      if (this.personalBuffHovered) {
        this.renderPersonalBuffTooltip(now);
      }
    }
    ensurePersonalBuffPill() {
      const header = this.headerHostEl?.isConnected ? this.headerHostEl : queryFirst(MWI_SELECTORS.header);
      if (!header) return;
      const controls = this.ensureTopControls(header);
      let pill = document.getElementById(PERSONAL_BUFF_PILL_ID);
      if (!pill) {
        pill = document.createElement("button");
        pill.id = PERSONAL_BUFF_PILL_ID;
        pill.type = "button";
        pill.style.display = "none";
        pill.setAttribute("aria-label", t("个人增益倒计时", "Personal Buff Countdown"));
        pill.title = t("个人增益详情", "Personal Buffs");
        pill.addEventListener("click", (event) => {
          event.stopPropagation();
          if (this.isCompactHudActive() && this.buffMode === "collapsed") {
            this.toggleBuffsExpanded();
          }
        });
        pill.addEventListener("mouseenter", () => {
          this.personalBuffHovered = true;
          if (this.personalBuffSnapshot.source === "dom" && this.isCompactHudActive() && this.buffMode === "collapsed") {
            this.handleBuffMouseEnter();
          }
          this.renderPersonalBuffTooltip(Date.now());
        });
        pill.addEventListener("mouseleave", () => {
          this.personalBuffHovered = false;
          this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
          if (this.personalBuffSnapshot.source === "dom") {
            this.handleBuffMouseLeave();
          }
        });
        pill.addEventListener("focus", () => {
          this.personalBuffHovered = true;
          this.renderPersonalBuffTooltip(Date.now());
        });
        pill.addEventListener("blur", () => {
          this.personalBuffHovered = false;
          this.personalBuffTooltipEl?.classList.remove(PERSONAL_BUFF_TOOLTIP_OPEN_CLASS);
        });
      }
      this.personalBuffPillEl = pill;
      let tooltip = document.getElementById(PERSONAL_BUFF_TOOLTIP_ID);
      if (!tooltip) {
        tooltip = document.createElement("div");
        tooltip.id = PERSONAL_BUFF_TOOLTIP_ID;
        tooltip.setAttribute("role", "tooltip");
      }
      this.personalBuffTooltipEl = tooltip;
      if (pill.parentElement !== controls) {
        controls.appendChild(pill);
      }
      if (tooltip.parentElement !== controls) {
        controls.appendChild(tooltip);
      }
      if (this.personalBuffSnapshot.source === "none") {
        const detected = readPersonalBuffsSnapshot(header, void 0, Date.now());
        if (detected.source !== "none") {
          this.personalBuffSnapshot = detected;
        }
      }
      this.syncPersonalBuffPill(Date.now());
    }
    ensureBuffPill() {
      const header = this.headerHostEl?.isConnected ? this.headerHostEl : queryFirst(MWI_SELECTORS.header);
      if (!header) return;
      const controls = this.ensureTopControls(header);
      const buffsEl = queryFirst(MWI_SELECTORS.headerCommunityBuffs, header);
      if (buffsEl !== this.boundBuffsEl) {
        this.unbindBuffContainer();
        if (buffsEl) {
          buffsEl.addEventListener("mouseenter", this.handleBuffMouseEnter);
          buffsEl.addEventListener("mouseleave", this.handleBuffMouseLeave);
          this.boundBuffsEl = buffsEl;
        }
      }
      let pill = document.getElementById(BUFF_PILL_ID);
      if (!pill) {
        pill = document.createElement("button");
        pill.id = BUFF_PILL_ID;
        pill.type = "button";
        pill.setAttribute("aria-expanded", "false");
        pill.setAttribute("aria-label", t("社区增益", "Community Buffs"));
        pill.title = t("查看社区增益", "Toggle Community Buffs");
        pill.addEventListener("click", (event) => {
          event.stopPropagation();
          this.toggleBuffsExpanded();
        });
        pill.addEventListener("mouseenter", this.handleBuffMouseEnter);
        pill.addEventListener("mouseleave", this.handleBuffMouseLeave);
      }
      this.buffPillEl = pill;
      if (pill.parentElement !== controls) {
        if (this.toggleBtn && this.toggleBtn.parentElement === controls) {
          controls.insertBefore(pill, this.toggleBtn);
        } else {
          controls.appendChild(pill);
        }
      }
      const buffCount = buffsEl ? buffsEl.childElementCount : 0;
      pill.textContent = buffCount > 0 ? `✦ Buff ×${buffCount}` : "✦ Buff";
      pill.classList.toggle(
        "mwi-pw-buff-pill-visible",
        this.isCompactHudActive() && this.buffMode === "collapsed" && Boolean(buffsEl)
      );
    }
    ensureHeaderBanner() {
      const header = queryFirst(MWI_SELECTORS.header);
      if (!header) {
        return;
      }
      const headerChanged = this.headerHostEl !== header;
      if (headerChanged && this.headerHostEl) {
        this.headerHostEl.removeEventListener("dblclick", this.handleHeaderDblClick);
        this.headerHostEl.classList.remove(
          "mwi-pw-header-host",
          "mwi-pw-header-pos-rel",
          COMPACT_HUD_CLASS,
          BUFF_DOCKED_CLASS,
          BUFFS_EXPANDED_CLASS,
          HUD_OVERLAP_CLASS,
          ACTIONS_AWAKE_CLASS
        );
        this.headerHostEl.style.setProperty("--mwi-pw-buff-dock-left", "");
        this.headerHostEl.style.setProperty("--mwi-pw-buff-dock-top", "");
        this.headerResizeObserver?.disconnect();
        this.headerResizeObserver = null;
        this.headerIntersectionObserver?.disconnect();
        this.headerIntersectionObserver = null;
      }
      this.headerHostEl = header;
      if (headerChanged) {
        header.addEventListener("dblclick", this.handleHeaderDblClick);
      }
      header.classList.add("mwi-pw-header-host");
      if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
        const computedPos = window.getComputedStyle(header).position;
        if (computedPos === "static") {
          header.classList.add("mwi-pw-header-pos-rel");
        }
      } else {
        header.classList.add("mwi-pw-header-pos-rel");
      }
      if (!this.bannerUnderlayEl) {
        const underlay = document.createElement("div");
        underlay.id = BANNER_UNDERLAY_ID;
        underlay.setAttribute("aria-hidden", "true");
        const viewport = document.createElement("div");
        viewport.className = "mwi-pw-banner-viewport";
        const scrim = document.createElement("div");
        scrim.className = "mwi-pw-banner-scrim";
        underlay.append(viewport, scrim);
        this.bannerUnderlayEl = underlay;
        this.bannerViewportEl = viewport;
      }
      if (this.bannerUnderlayEl.parentElement !== header) {
        header.insertBefore(this.bannerUnderlayEl, header.firstChild);
      }
      this.syncTopControlsOffset();
      if (headerChanged || !this.headerResizeObserver) {
        if (typeof ResizeObserver !== "undefined") {
          this.headerResizeObserver = new ResizeObserver(() => {
            if (this.presentationMode === "banner") {
              this.applyBannerFraming();
            } else {
              this.syncTopControlsOffset();
            }
          });
          this.headerResizeObserver.observe(header);
        }
      }
      if (headerChanged || !this.headerIntersectionObserver) {
        if (typeof IntersectionObserver !== "undefined") {
          this.headerIntersectionObserver = new IntersectionObserver(
            (entries) => {
              const entry = entries[entries.length - 1];
              if (!entry) return;
              const visible = entry.isIntersecting;
              if (visible !== this.bannerIntersecting) {
                this.bannerIntersecting = visible;
                if (this.presentationMode === "banner") {
                  this.syncEnginePlayback();
                }
              }
            },
            { threshold: 0 }
          );
          this.headerIntersectionObserver.observe(header);
        }
      }
    }
    ensureToggleButton() {
      let btn = document.getElementById(TOGGLE_BTN_ID);
      if (!btn) {
        btn = document.createElement("button");
        btn.id = TOGGLE_BTN_ID;
        btn.type = "button";
        btn.addEventListener("click", (event) => {
          event.stopPropagation();
          this.handleCompactTriggerClick();
        });
      }
      this.toggleBtn = btn;
      this.syncToggleButtonAppearance();
      const header = this.headerHostEl?.isConnected ? this.headerHostEl : queryFirst(MWI_SELECTORS.header);
      if (header) {
        const controls = this.ensureTopControls(header);
        btn.classList.remove("mwi-pw-floating");
        if (btn.parentElement !== controls) {
          controls.appendChild(btn);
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
      brand.textContent = "✦ MWI · PIXEL WORLD";
      const statusChip = document.createElement("div");
      statusChip.className = "mwi-pw-status-chip";
      const statusDot = document.createElement("span");
      statusDot.className = "mwi-pw-status-dot";
      const statusText = document.createElement("span");
      statusText.textContent = t(
        "Adventurer · 星光营地 · 空闲 (0%)",
        "Adventurer · Idle Camp · Idle (0%)"
      );
      statusChip.append(statusDot, statusText);
      leftGroup.append(brand, statusChip);
      const rightGroup = document.createElement("div");
      rightGroup.className = "mwi-pw-hud-group";
      const followLiveBtn = document.createElement("button");
      followLiveBtn.type = "button";
      followLiveBtn.id = "mwi-pw-follow-live-btn";
      followLiveBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-live";
      followLiveBtn.style.display = "none";
      followLiveBtn.addEventListener("click", () => {
        this.engine.followLive?.();
        this.syncFollowLiveButton(this.engine.getPinnedScene?.() ?? null);
      });
      const overworldBtn = document.createElement("button");
      overworldBtn.type = "button";
      overworldBtn.id = "mwi-pw-overworld-btn";
      overworldBtn.className = "mwi-pw-hud-btn";
      overworldBtn.addEventListener("click", () => this.toggleOverworld());
      const appearanceBtn = document.createElement("button");
      appearanceBtn.type = "button";
      appearanceBtn.id = "mwi-pw-appearance-btn";
      appearanceBtn.className = "mwi-pw-hud-btn";
      appearanceBtn.addEventListener("click", () => this.toggleAppearanceMode());
      const compactHudBtn = document.createElement("button");
      compactHudBtn.type = "button";
      compactHudBtn.id = "mwi-pw-compact-hud-btn";
      compactHudBtn.className = "mwi-pw-hud-btn";
      compactHudBtn.addEventListener("click", () => this.cycleBuffMode());
      const opacityBtn = document.createElement("button");
      opacityBtn.type = "button";
      opacityBtn.id = "mwi-pw-opacity-btn";
      opacityBtn.className = "mwi-pw-hud-btn";
      opacityBtn.addEventListener("click", () => this.cycleBannerOpacity());
      const modeBtn = document.createElement("button");
      modeBtn.type = "button";
      modeBtn.className = "mwi-pw-hud-btn";
      modeBtn.addEventListener("click", () => {
        this.setMode(this.mode === "fullscreen" ? "halfscreen" : "fullscreen");
      });
      const minimizeBtn = document.createElement("button");
      minimizeBtn.type = "button";
      minimizeBtn.id = "mwi-pw-minimize-btn";
      minimizeBtn.className = "mwi-pw-hud-btn";
      minimizeBtn.addEventListener("click", () => this.minimizeToBanner());
      const offBtn = document.createElement("button");
      offBtn.type = "button";
      offBtn.id = "mwi-pw-off-btn";
      offBtn.className = "mwi-pw-hud-btn mwi-pw-hud-btn-close";
      offBtn.addEventListener("click", () => this.turnOff());
      rightGroup.append(
        followLiveBtn,
        overworldBtn,
        appearanceBtn,
        compactHudBtn,
        opacityBtn,
        modeBtn,
        minimizeBtn,
        offBtn
      );
      hud.append(leftGroup, rightGroup);
      const stage = document.createElement("div");
      stage.className = "mwi-pw-stage";
      const canvas = this.canvasEl ?? document.createElement("canvas");
      canvas.className = "mwi-pw-canvas";
      const combatLabels = document.createElement("div");
      combatLabels.className = "mwi-pw-combat-labels";
      combatLabels.style.display = "none";
      stage.append(canvas, combatLabels);
      overlay.append(hud, stage);
      document.body?.appendChild(overlay);
      const drawer = new MiniOverworldDrawer({
        onSelectZone: /* @__PURE__ */ __name((zone) => {
          this.engine.switchScene?.(zone, true);
          const pinned = this.engine.getPinnedScene?.() ?? zone;
          drawer.setZones(zone, this.lastMirrorZone, pinned);
          this.syncFollowLiveButton(pinned);
        }, "onSelectZone"),
        onClose: /* @__PURE__ */ __name(() => {
        }, "onClose")
      });
      drawer.mount(overlay);
      const shouldMountEngine = this.canvasEl === null;
      this.overlayEl = overlay;
      this.stageEl = stage;
      this.canvasEl = canvas;
      this.statusDotEl = statusDot;
      this.statusTextEl = statusText;
      this.followLiveBtnEl = followLiveBtn;
      this.overworldBtnEl = overworldBtn;
      this.appearanceBtnEl = appearanceBtn;
      this.compactHudBtnEl = compactHudBtn;
      this.opacityBtnEl = opacityBtn;
      this.modeBtnEl = modeBtn;
      this.minimizeBtnEl = minimizeBtn;
      this.offBtnEl = offBtn;
      this.combatLabelsEl = combatLabels;
      this.overworldDrawer = drawer;
      this.engine.setSceneChangeHandler?.((zone, pinned) => {
        this.overworldDrawer?.setZones(zone, this.lastMirrorZone, pinned);
        this.syncFollowLiveButton(pinned);
        this.refreshHud();
      });
      if (shouldMountEngine) {
        this.engine.mount(canvas);
      }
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
    const shell = new PanoramicWorldShell(
      engine,
      prefs.worldMode,
      {
        onModeChange(mode) {
          savePreferences({ worldMode: mode }, storage);
        },
        onPresentationModeChange(mode) {
          savePreferences({ mode }, storage);
        },
        onBannerOpacityChange(bannerOpacity) {
          savePreferences({ bannerOpacity }, storage);
        },
        onCompactHudChange(compactHud) {
          savePreferences({ compactHud }, storage);
        },
        onBuffModeChange(buffMode) {
          savePreferences({ buffMode }, storage);
        },
        onAppearanceModeChange(appearanceMode) {
          savePreferences({ appearanceMode }, storage);
        }
      },
      {
        presentationMode: prefs.mode,
        bannerOpacity: prefs.bannerOpacity,
        compactHud: prefs.compactHud,
        buffMode: prefs.buffMode,
        appearanceMode: prefs.appearanceMode
      }
    );
    shell.mount();
    mirror.subscribe((state) => {
      shell.updateState(state);
    });
    mirror.start();
    window.__MWI_PIXEL_WORLD__ = {
      version: true ? "0.29.0" : "0.29.0",
      openWorld: /* @__PURE__ */ __name(() => shell.openWorld(), "openWorld"),
      closeWorld: /* @__PURE__ */ __name(() => shell.close(), "closeWorld"),
      toggleWorld: /* @__PURE__ */ __name(() => shell.toggleWorld(), "toggleWorld"),
      setPresentationMode: /* @__PURE__ */ __name((mode) => shell.setPresentationMode(mode), "setPresentationMode"),
      getPresentationMode: /* @__PURE__ */ __name(() => shell.getPresentationMode(), "getPresentationMode"),
      setBannerOpacity: /* @__PURE__ */ __name((opacity) => shell.setBannerOpacity(opacity), "setBannerOpacity"),
      getBannerOpacity: /* @__PURE__ */ __name(() => shell.getBannerOpacity(), "getBannerOpacity"),
      cycleBannerOpacity: /* @__PURE__ */ __name(() => shell.cycleBannerOpacity(), "cycleBannerOpacity"),
      setCompactHud: /* @__PURE__ */ __name((enabled) => shell.setCompactHud(enabled), "setCompactHud"),
      getCompactHud: /* @__PURE__ */ __name(() => shell.getCompactHud(), "getCompactHud"),
      toggleCompactHud: /* @__PURE__ */ __name(() => shell.toggleCompactHud(), "toggleCompactHud"),
      setBuffMode: /* @__PURE__ */ __name((mode) => shell.setBuffMode(mode), "setBuffMode"),
      getBuffMode: /* @__PURE__ */ __name(() => shell.getBuffMode(), "getBuffMode"),
      cycleBuffMode: /* @__PURE__ */ __name(() => shell.cycleBuffMode(), "cycleBuffMode"),
      setAppearanceMode: /* @__PURE__ */ __name((mode) => shell.setAppearanceMode(mode), "setAppearanceMode"),
      getAppearanceMode: /* @__PURE__ */ __name(() => shell.getAppearanceMode(), "getAppearanceMode"),
      toggleAppearanceMode: /* @__PURE__ */ __name(() => shell.toggleAppearanceMode(), "toggleAppearanceMode"),
      openOverworld: /* @__PURE__ */ __name(() => shell.openOverworld(), "openOverworld"),
      closeOverworld: /* @__PURE__ */ __name(() => shell.closeOverworld(), "closeOverworld"),
      toggleOverworld: /* @__PURE__ */ __name(() => shell.toggleOverworld(), "toggleOverworld"),
      switchScene: /* @__PURE__ */ __name((zone) => {
        engine.switchScene(zone, true);
        shell.refreshHud();
      }, "switchScene"),
      followLive: /* @__PURE__ */ __name(() => {
        engine.followLive();
        shell.refreshHud();
      }, "followLive"),
      getPinnedScene: /* @__PURE__ */ __name(() => engine.getPinnedScene(), "getPinnedScene"),
      setMode: /* @__PURE__ */ __name((mode) => shell.setMode(mode), "setMode"),
      getState: /* @__PURE__ */ __name(() => mirror.getState(), "getState"),
      setMockState: /* @__PURE__ */ __name((override) => mirror.setOverrideState(override), "setMockState"),
      setMockLabyrinthState: /* @__PURE__ */ __name((override) => mirror.setMockLabyrinthState(override), "setMockLabyrinthState"),
      setDemoMode: /* @__PURE__ */ __name((enabled) => mirror.setDemoMode(enabled), "setDemoMode"),
      pushCombatEvent: /* @__PURE__ */ __name((event) => mirror.pushCombatEvent(event), "pushCombatEvent"),
      getDiagnostics: /* @__PURE__ */ __name(() => engine.getDiagnostics(), "getDiagnostics")
    };
  }
  __name(bootstrap, "bootstrap");
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
    } else {
      bootstrap();
    }
  }
})();
