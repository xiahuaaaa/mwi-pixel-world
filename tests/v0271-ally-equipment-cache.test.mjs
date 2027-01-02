import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALLY_GEAR_CACHE_KEY,
  ALLY_GEAR_CACHE_MAX_ENTRIES,
  INITIAL_MIRROR_STATE,
  MwiStateMirror,
  cacheAllyEquipment,
  clearAllyGearCache,
  extractProfileSharedEquipment,
  getCachedAllyEquipment,
  installPassiveProfileWsObserver,
  parseCharacterEquipmentMap,
} from '../src/core/state-mirror.ts';
import { BossArenaScene } from '../src/scenes/boss-arena.ts';

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    key(i) {
      return Array.from(map.keys())[i] ?? null;
    },
    removeItem(k) {
      map.delete(k);
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
}

test('v0.27.1 Gate 1: extractProfileSharedEquipment parses real MWI profile_shared wearableItemMap (including two_hand & enhancementLevel), persists/loads 16-entry LRU cache, and passive WS observer ingests profile_shared frames', () => {
  // 1. Real MWI profile_shared payload with main_hand + off_hand + all wearable slots
  const payload1 = {
    type: 'profile_shared',
    profile: {
      sharableCharacter: { name: 'Erdols' },
      wearableItemMap: {
        '/item_locations/head': {
          itemHrid: '/items/celestial_hood',
          enhancementLevel: 12,
          itemLocationHrid: '/item_locations/head',
        },
        '/item_locations/body': {
          itemHrid: '/items/celestial_robe_top',
          enhancementLevel: 14,
          itemLocationHrid: '/item_locations/body',
        },
        '/item_locations/legs': {
          itemHrid: '/items/celestial_robe_bottoms',
          enhancementLevel: 11,
          itemLocationHrid: '/item_locations/legs',
        },
        '/item_locations/feet': {
          itemHrid: '/items/celestial_boots',
          enhancementLevel: 10,
          itemLocationHrid: '/item_locations/feet',
        },
        '/item_locations/hands': {
          itemHrid: '/items/celestial_gloves',
          enhancementLevel: 10,
          itemLocationHrid: '/item_locations/hands',
        },
        '/item_locations/back': {
          itemHrid: '/items/holy_cape',
          enhancementLevel: 8,
          itemLocationHrid: '/item_locations/back',
        },
        '/item_locations/main_hand': {
          itemHrid: '/items/fire_staff',
          enhancementLevel: 16,
          itemLocationHrid: '/item_locations/main_hand',
        },
        '/item_locations/off_hand': {
          itemHrid: '/items/tome_of_the_elements',
          enhancementLevel: 12,
          itemLocationHrid: '/item_locations/off_hand',
        },
      },
    },
  };

  const parsed1 = extractProfileSharedEquipment(payload1);
  assert.ok(parsed1, 'Must parse valid profile_shared payload');
  assert.equal(parsed1.name, 'Erdols');
  assert.equal(parsed1.equipment.slots.head?.itemHrid, '/items/celestial_hood');
  assert.equal(parsed1.equipment.slots.head?.enhancementLevel, 12);
  assert.equal(parsed1.equipment.slots.body?.itemHrid, '/items/celestial_robe_top');
  assert.equal(parsed1.equipment.slots.legs?.itemHrid, '/items/celestial_robe_bottoms');
  assert.equal(parsed1.equipment.slots.feet?.itemHrid, '/items/celestial_boots');
  assert.equal(parsed1.equipment.slots.hands?.itemHrid, '/items/celestial_gloves');
  assert.equal(parsed1.equipment.slots.back?.itemHrid, '/items/holy_cape');
  assert.equal(parsed1.equipment.slots.main_hand?.itemHrid, '/items/fire_staff');
  assert.equal(parsed1.equipment.slots.main_hand?.enhancementLevel, 16);
  assert.equal(parsed1.equipment.slots.off_hand?.itemHrid, '/items/tome_of_the_elements');
  assert.equal(parsed1.equipment.weaponEnhancement, 16);
  assert.equal(parsed1.equipment.maxEnhancement, 16);

  // 2. two_hand normalization -> main_hand + fallback character.name resolution
  const payloadTwoHand = {
    type: 'profile_shared',
    profile: {
      character: { name: 'ShrimpPaste' },
      wearableItemMap: {
        '/item_locations/two_hand': {
          itemHrid: '/items/radiant_bow',
          enhancementLevel: 18,
          itemLocationHrid: '/item_locations/two_hand',
        },
        '/item_locations/body': {
          itemHrid: '/items/crimson_tunic',
          enhancementLevel: 12,
          itemLocationHrid: '/item_locations/body',
        },
      },
    },
  };
  const parsed2 = extractProfileSharedEquipment(payloadTwoHand);
  assert.ok(parsed2, 'Must parse two_hand profile_shared payload');
  assert.equal(parsed2.name, 'ShrimpPaste');
  assert.equal(parsed2.equipment.slots.main_hand?.itemHrid, '/items/radiant_bow');
  assert.equal(parsed2.equipment.slots.main_hand?.enhancementLevel, 18);
  assert.equal(parsed2.equipment.weaponEnhancement, 18);

  // Reject unrelated WS message types
  assert.equal(
    extractProfileSharedEquipment({
      type: 'new_battle',
      profile: payload1.profile,
    }),
    null,
  );

  // 3. LRU persistence & 16-entry eviction in localStorage
  const storage = createMemoryStorage();
  clearAllyGearCache(storage);

  assert.equal(ALLY_GEAR_CACHE_MAX_ENTRIES, 16);
  for (let i = 1; i <= 18; i++) {
    const eq = parseCharacterEquipmentMap({
      '/item_locations/main_hand': { itemHrid: `/items/weapon_${i}`, enhancementLevel: i % 15 },
      '/item_locations/body': { itemHrid: `/items/armor_${i}`, enhancementLevel: 10 },
    });
    assert.equal(cacheAllyEquipment(`Ally_${i}`, eq, storage), true);
  }

  const rawJson = storage.getItem(ALLY_GEAR_CACHE_KEY);
  assert.ok(rawJson, 'LRU cache must be persisted under mwi_bifrost_ally_gear_v1');
  const persistedRows = JSON.parse(rawJson);
  assert.equal(persistedRows.length, 16, 'LRU cache must cap at 16 entries');

  // Oldest 2 (Ally_1, Ally_2) evicted; Ally_3..Ally_18 retained
  assert.equal(getCachedAllyEquipment('Ally_1', storage), null);
  assert.equal(getCachedAllyEquipment('Ally_2', storage), null);
  assert.equal(getCachedAllyEquipment('ally_3', storage)?.slots.main_hand?.itemHrid, '/items/weapon_3');
  assert.equal(getCachedAllyEquipment('ALLY_18', storage)?.slots.main_hand?.itemHrid, '/items/weapon_18');

  // Re-hydrate into a fresh cache view using a cloned storage reference (simulating page reload)
  const reloadedStorage = createMemoryStorage();
  reloadedStorage.setItem(ALLY_GEAR_CACHE_KEY, rawJson);
  const reloaded = getCachedAllyEquipment('ally_18', reloadedStorage);
  assert.ok(reloaded, 'Must hydrate cached teammate gear from localStorage after reload');
  assert.equal(reloaded.slots.main_hand?.itemHrid, '/items/weapon_18');
  assert.equal(reloaded.slots.body?.itemHrid, '/items/armor_18');
  assert.equal(reloaded.weaponEnhancement, 3);

  // 4. Passive WebSocket observer captures incoming profile_shared frames via onmessage/addEventListener
  const prevWs = globalThis.WebSocket;
  const prevLs = globalThis.localStorage;
  try {
    const wsStorage = createMemoryStorage();
    globalThis.localStorage = wsStorage;
    clearAllyGearCache(wsStorage);

    class MockWebSocket extends EventTarget {
      constructor() {
        super();
        this._onmessage = null;
      }
      get onmessage() {
        return this._onmessage;
      }
      set onmessage(fn) {
        this._onmessage = fn;
      }
    }

    globalThis.WebSocket = MockWebSocket;
    installPassiveProfileWsObserver();

    const sock = new MockWebSocket();
    let appReceived = false;
    sock.onmessage = () => {
      appReceived = true;
    };
    const msgEvent = new MessageEvent('message', { data: JSON.stringify(payload1) });
    sock.dispatchEvent(msgEvent);
    sock.onmessage?.(msgEvent);

    assert.equal(appReceived, true, 'Host WS handler must remain untouched');
    const cachedFromWs = getCachedAllyEquipment('erdols', wsStorage);
    assert.ok(cachedFromWs, 'Passive WS observer must cache profile_shared gear');
    assert.equal(cachedFromWs.slots.main_hand?.itemHrid, '/items/fire_staff');
    assert.equal(cachedFromWs.weaponEnhancement, 16);
  } finally {
    globalThis.WebSocket = prevWs;
    globalThis.localStorage = prevLs;
    clearAllyGearCache(null);
  }
});

test('v0.27.1 Gate 2: MwiStateMirror matches self by name (even when self is NOT at idx === 0), attaches state.equipment to self, and attaches cached profile_shared equipment + Fiber sharedProfile to teammates', () => {
  const prevDoc = globalThis.document;
  const prevLs = globalThis.localStorage;
  try {
    const storage = createMemoryStorage();
    globalThis.localStorage = storage;
    clearAllyGearCache(storage);

    // Pre-cache teammate "TankOne" (idx 0) via profile_shared
    const tankEq = extractProfileSharedEquipment({
      type: 'profile_shared',
      profile: {
        sharableCharacter: { name: 'TankOne' },
        wearableItemMap: {
          '/item_locations/head': { itemHrid: '/items/holy_helmet', enhancementLevel: 12 },
          '/item_locations/body': { itemHrid: '/items/holy_plate_body', enhancementLevel: 12 },
          '/item_locations/main_hand': { itemHrid: '/items/holy_bulwark', enhancementLevel: 15 },
        },
      },
    });
    assert.ok(tankEq);
    cacheAllyEquipment(tankEq.name, tankEq.equipment, storage);

    // Self is "Adiudiu" at idx === 1 (NOT idx === 0!).
    // Teammate "MageThree" at idx === 2 is currently open in Fiber sharedProfile!
    // Teammate "UninspectedFour" at idx === 3 has no cached gear.
    const fiberState = {
      characterActions: [{ actionHrid: '/actions/combat/dragon_planet' }],
      character: {
        name: 'Adiudiu',
        avatarHrid: '/avatars/frog_1',
        avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
      },
      characterItemByLocationMap: {
        '/item_locations/head': { itemHrid: '/items/celestial_crown', enhancementLevel: 14 },
        '/item_locations/body': { itemHrid: '/items/celestial_plate_body', enhancementLevel: 14 },
        '/item_locations/main_hand': { itemHrid: '/items/celestial_sword', enhancementLevel: 18 },
      },
      sharedProfile: {
        sharableCharacter: { name: 'MageThree' },
        wearableItemMap: {
          '/item_locations/head': { itemHrid: '/items/arcane_hat', enhancementLevel: 10 },
          '/item_locations/main_hand': { itemHrid: '/items/nature_staff', enhancementLevel: 14 },
          '/item_locations/off_hand': { itemHrid: '/items/tome_of_healing', enhancementLevel: 10 },
        },
      },
      players: [
        {
          character: { name: 'TankOne' },
          combatDetails: { currentHitpoints: 3000, maxHitpoints: 3200 },
        },
        {
          character: { name: 'Adiudiu' },
          combatDetails: { currentHitpoints: 2600, maxHitpoints: 2800 },
        },
        {
          character: { name: 'MageThree' },
          combatDetails: { currentHitpoints: 2100, maxHitpoints: 2400 },
        },
        {
          character: { name: 'UninspectedFour' },
          combatDetails: { currentHitpoints: 2000, maxHitpoints: 2200 },
        },
      ],
      monsters: [
        {
          hrid: '/monsters/evergreen_dragon',
          name: 'Evergreen Dragon',
          combatDetails: { currentHitpoints: 9000, maxHitpoints: 10000 },
        },
      ],
    };

    const fakeRootEl = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            stateNode: { state: fiberState },
            child: null,
            sibling: null,
          },
          sibling: null,
        },
      },
    };
    const mockDoc = {
      title: 'Milky Way Idle',
      hidden: false,
      getElementById(id) {
        return id === 'root' ? fakeRootEl : null;
      },
      querySelector(sel) {
        return sel === '#root' ? fakeRootEl : null;
      },
      querySelectorAll() {
        return [];
      },
    };

    globalThis.document = mockDoc;
    const mirror = new MwiStateMirror({ root: mockDoc });
    const state = mirror.pollOnce();

    assert.equal(state.zone, 'combat');
    assert.equal(state.characterName, 'Adiudiu');
    assert.equal(state.combat.allies.length, 4);

    // idx 0: TankOne -> cached profile_shared equipment (NOT self's!)
    const a0 = state.combat.allies[0];
    assert.equal(a0.name, 'TankOne');
    assert.equal(a0.equipment?.slots.main_hand?.itemHrid, '/items/holy_bulwark');
    assert.equal(a0.equipment?.weaponEnhancement, 15);
    assert.equal(a0.combatStyle, 'smash', 'Refines default slash style from cached bulwark');

    // idx 1: Adiudiu (self, non-0!) -> state.equipment
    const a1 = state.combat.allies[1];
    assert.equal(a1.name, 'Adiudiu');
    assert.equal(a1.equipment?.slots.main_hand?.itemHrid, '/items/celestial_sword');
    assert.equal(a1.equipment?.weaponEnhancement, 18);

    // idx 2: MageThree -> captured from open Fiber sharedProfile
    const a2 = state.combat.allies[2];
    assert.equal(a2.name, 'MageThree');
    assert.equal(a2.equipment?.slots.main_hand?.itemHrid, '/items/nature_staff');
    assert.equal(a2.equipment?.slots.off_hand?.itemHrid, '/items/tome_of_healing');
    assert.equal(a2.combatStyle, 'magic_nature');

    // idx 3: UninspectedFour -> no cached gear (undefined/null)
    const a3 = state.combat.allies[3];
    assert.equal(a3.name, 'UninspectedFour');
    assert.equal(a3.equipment ?? null, null);
  } finally {
    globalThis.document = prevDoc;
    globalThis.localStorage = prevLs;
    clearAllyGearCache(null);
  }
});

test('v0.27.1 Gate 3: BossArenaScene in appearanceMode="equipment" renders paper-doll with real equipment & enhancement VFX for BOTH self (non-0) AND cached teammates, while uncached teammates fall back to class sprites', () => {
  const selfEquipment = parseCharacterEquipmentMap({
    '/item_locations/head': { itemHrid: '/items/celestial_crown', enhancementLevel: 12 },
    '/item_locations/body': { itemHrid: '/items/celestial_plate_body', enhancementLevel: 12 },
    '/item_locations/back': { itemHrid: '/items/celestial_cape', enhancementLevel: 10 },
    '/item_locations/main_hand': { itemHrid: '/items/celestial_sword', enhancementLevel: 18 },
    '/item_locations/off_hand': { itemHrid: '/items/celestial_shield', enhancementLevel: 12 },
  });

  const teammateEquipment = parseCharacterEquipmentMap({
    '/item_locations/head': { itemHrid: '/items/arcane_hat', enhancementLevel: 10 },
    '/item_locations/body': { itemHrid: '/items/arcane_robe_top', enhancementLevel: 12 },
    '/item_locations/back': { itemHrid: '/items/holy_cape', enhancementLevel: 8 },
    '/item_locations/main_hand': { itemHrid: '/items/fire_staff', enhancementLevel: 15 },
    '/item_locations/off_hand': { itemHrid: '/items/tome_of_fire', enhancementLevel: 10 },
  });

  const itemRequests = [];
  const mockItemAtlas = {
    requestItem(hrid) {
      itemRequests.push(hrid);
      return { u0: 0, v0: 0, u1: 1, v1: 1, w: 24, h: 24 };
    },
    getItemPalette() {
      return null;
    },
  };

  const mockPaperDollAtlas = {
    atlas: {
      sceneId: 'hero-paperdoll',
      manifest: {
        frames: {
          hero_base_f0: { w: 48, h: 64 },
        },
      },
    },
    texture: {},
  };

  const paperDollDraws = [];
  const itemDraws = [];
  const spriteDraws = [];
  const additiveRects = [];
  const batcher = {
    getWebGLContext() {
      return null;
    },
    getActiveTexture() {
      return null;
    },
    bindAtlas() {},
    drawSprite(opts) {
      spriteDraws.push(opts);
    },
    drawPaperDollLayer(opts) {
      paperDollDraws.push(opts);
    },
    drawItemSprite(opts) {
      itemDraws.push(opts);
    },
    drawRect(x, y, w, h, r, g, b, a, additive) {
      if (additive) additiveRects.push({ x, y, w, h, a });
    },
    drawArenaShaderFx() {},
    flushAlpha() {},
    flushAdditive() {},
    flushItems() {},
  };

  const primaryAtlas = {
    sceneId: 'boss-arena',
    manifest: { frames: { backdrop_void: { w: 480, h: 270 }, white_px: { w: 1, h: 1 } } },
  };

  const state = {
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/dragon_planet',
    characterName: 'Adiudiu',
    equipment: selfEquipment,
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      allies: [
        // idx 0: Cached teammate (Mage with +15 fire_staff + tome)
        {
          id: 'ally_0_Erdols',
          name: 'Erdols',
          isAlly: true,
          monsterId: null,
          hp: 2400,
          maxHp: 2600,
          mp: 1100,
          maxMp: 1400,
          alive: true,
          combatStyle: 'magic_fire',
          weaponTier: 'radiant',
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
          equipment: teammateEquipment,
        },
        // idx 1: Self (NOT idx === 0, no ally.equipment set — must resolve via isSelf -> state.equipment!)
        {
          id: 'ally_1_Adiudiu',
          name: 'Adiudiu',
          isAlly: true,
          monsterId: null,
          hp: 2650,
          maxHp: 2800,
          mp: 1200,
          maxMp: 1500,
          alive: true,
          combatStyle: 'slash',
          weaponTier: 'celestial',
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
        // idx 2: Uncached teammate (Ranger with no cached gear -> graceful fallback to hero_ranged class sprite)
        {
          id: 'ally_2_NoGearRanger',
          name: 'NoGearRanger',
          isAlly: true,
          monsterId: null,
          hp: 2200,
          maxHp: 2500,
          mp: 950,
          maxMp: 1300,
          alive: true,
          combatStyle: 'ranged',
          weaponTier: 'holy',
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
      enemies: [
        {
          id: 'enemy_0_evergreen_dragon',
          name: 'Evergreen Dragon',
          isAlly: false,
          monsterId: 'evergreen_dragon',
          hp: 8500,
          maxHp: 10000,
          mp: 400,
          maxMp: 500,
          alive: true,
          combatStyle: 'magic_nature',
          weaponTier: 'novice',
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
    },
  };

  const scene = new BossArenaScene();
  scene.enter(state);
  scene.onStateUpdate(state);
  scene.render(batcher, primaryAtlas, state, null, null, {
    appearanceMode: 'equipment',
    itemAtlas: mockItemAtlas,
    paperDollAtlas: mockPaperDollAtlas,
  });

  // Both self (idx 1) AND cached teammate (idx 0) must render paper-doll base bodies
  const baseBodyDraws = paperDollDraws.filter((d) => /^hero_base_f\d$/.test(d.frame));
  assert.equal(baseBodyDraws.length, 2, 'Both self and cached teammate must render paper-doll hero');

  // Both characters' helmets, capes, and main/off-hand items must be rendered
  const headDraws = paperDollDraws.filter((d) => d.frame.startsWith('layer_head_'));
  const capeDraws = paperDollDraws.filter((d) => d.frame.startsWith('layer_cape_'));
  assert.equal(headDraws.length, 2, 'Both self and cached teammate must render headgear');
  assert.equal(capeDraws.length, 2, 'Both self and cached teammate must render capes');

  assert.ok(itemRequests.includes('/items/fire_staff'), 'Teammate main-hand weapon must be rendered');
  assert.ok(itemRequests.includes('/items/tome_of_fire'), 'Teammate off-hand tome must be rendered');
  assert.ok(itemRequests.includes('/items/celestial_sword'), 'Self main-hand weapon must be rendered');
  assert.ok(itemRequests.includes('/items/celestial_shield'), 'Self off-hand shield must be rendered');
  assert.equal(itemDraws.length, 4, 'All 4 hand items (2 main + 2 off-hand) must draw');

  // Enhancement VFX additive rects must be emitted for +15/+18 weapons & auras
  assert.ok(additiveRects.length > 0, 'Tiered enhancement VFX must render for equipped allies');

  // Uncached teammate (NoGearRanger) must gracefully fall back to hero_ranged class sprite
  const fallbackRangerFrames = spriteDraws.filter((s) => /^hero_ranged_/.test(s.frame ?? ''));
  assert.equal(fallbackRangerFrames.length, 1, 'Uncached ranger teammate must fall back to hero_ranged class sprite');

  // Neither self nor cached mage teammate should fall back to class sprites
  const fallbackOtherHeroFrames = spriteDraws.filter((s) =>
    /^(?:player_body|hero_magic|hero_smash|hero_stab)_/.test(s.frame ?? ''),
  );
  assert.equal(fallbackOtherHeroFrames.length, 0, 'Self and cached teammate must NOT fall back to default class sprites');
});
