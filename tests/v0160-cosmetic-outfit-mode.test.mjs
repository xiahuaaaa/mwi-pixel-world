import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVATAR_ATLAS_CAPACITY,
  AVATAR_ATLAS_COLS,
  AVATAR_ATLAS_ROWS,
  AVATAR_ATLAS_SIZE,
  AVATAR_CELL_H,
  AVATAR_CELL_W,
  AvatarPixelAtlas,
  buildAvatarCacheKey,
  discoverAvatarSpriteUrls,
  normalizeAvatarSlug,
  normalizeOutfitSlug,
} from '../src/assets/avatar-pixel-atlas.ts';
import {
  ItemPixelAtlas,
  OUTLINE_RGBA,
  pixelizeRgbaBuffer,
} from '../src/assets/item-pixel-atlas.ts';
import {
  extractBattleAllies,
  extractGameCoreState,
  readDomHeaderAvatar,
} from '../src/core/state-mirror.ts';
import {
  DEFAULT_PREFERENCES,
  createStorageAdapter,
  loadPreferences,
  savePreferences,
} from '../src/core/storage.ts';
import { renderPaperDollHero } from '../src/scenes/paper-doll.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';

function makeMockSvgRoot(hrefs) {
  const uses = hrefs.map((href) => ({
    getAttribute(attr) {
      if (attr === 'href') return href;
      return null;
    },
  }));
  return {
    querySelector() {
      return null;
    },
    querySelectorAll(sel) {
      return sel === 'svg use' ? uses : [];
    },
  };
}

function makeFakeGl() {
  let nextTexId = 1;
  const created = [];
  const deleted = [];
  const subUploads = [];
  const gl = {
    TEXTURE_2D: 0x0de1,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    NEAREST: 0x2600,
    CLAMP_TO_EDGE: 0x812f,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    createTexture() {
      const t = { id: nextTexId++ };
      created.push(t);
      return t;
    },
    bindTexture() {},
    texParameteri() {},
    texImage2D() {},
    texSubImage2D(_t, _l, x, y, w, h, _f, _ty, data) {
      subUploads.push({ x, y, w, h, byteLength: data?.byteLength ?? 0 });
    },
    deleteTexture(t) {
      deleted.push(t);
    },
  };
  return { gl, created, deleted, subUploads };
}

test('v0.16.0 Gate 1: discoverAvatarSpriteUrls() dynamically discovers both avatars_sprite and avatar_outfits_sprite without hardcoded hashes', () => {
  const root1 = makeMockSvgRoot([
    '/static/media/items_sprite.1111aaaa.svg#celestial_sword',
    '/static/media/avatars_sprite.9f8e7d6c.svg#frog_1',
    '/static/media/avatar_outfits_sprite.1a2b3c4d.svg#siren_dress',
  ]);
  const res1 = discoverAvatarSpriteUrls(root1);
  assert.equal(res1.avatarUrl, '/static/media/avatars_sprite.9f8e7d6c.svg');
  assert.equal(res1.outfitUrl, '/static/media/avatar_outfits_sprite.1a2b3c4d.svg');

  // Rotated build hashes must resolve cleanly too
  const root2 = makeMockSvgRoot([
    '/static/media/avatar_outfits_sprite.deadbeef.svg#cow_onesie',
    '/static/media/avatars_sprite.cafebabe.svg#santa',
  ]);
  const res2 = discoverAvatarSpriteUrls(root2);
  assert.equal(res2.avatarUrl, '/static/media/avatars_sprite.cafebabe.svg');
  assert.equal(res2.outfitUrl, '/static/media/avatar_outfits_sprite.deadbeef.svg');

  assert.equal(normalizeAvatarSlug('/avatars/Frog_1'), 'frog_1');
  assert.equal(normalizeAvatarSlug('santa'), 'santa');
  assert.equal(normalizeOutfitSlug('/avatar_outfits/Siren_Dress'), 'siren_dress');
  assert.equal(normalizeOutfitSlug(null), null);
  assert.equal(buildAvatarCacheKey('frog_1', 'siren_dress'), 'avatar_v1:frog_1__siren_dress');
  assert.equal(buildAvatarCacheKey('reindeer', null), 'avatar_v1:reindeer__');
});

test('v0.16.0 Gate 2: Dual-layer composite pixelization produces single unified outer outline, 80-slot LRU eviction, texSubImage2D & gl.deleteTexture cleanup', () => {
  assert.equal(AVATAR_CELL_W, 48);
  assert.equal(AVATAR_CELL_H, 64);
  assert.equal(AVATAR_ATLAS_SIZE, 512);
  assert.equal(AVATAR_ATLAS_COLS, 10);
  assert.equal(AVATAR_ATLAS_ROWS, 8);
  assert.equal(AVATAR_ATLAS_CAPACITY, 80);

  // Simulate dual-layer composite (avatar upper body + outfit lower body touching seamlessly)
  const raw = new Uint8ClampedArray(AVATAR_CELL_W * AVATAR_CELL_H * 4);
  for (let y = 20; y < 56; y++) {
    for (let x = 14; x < 34; x++) {
      const i = (y * AVATAR_CELL_W + x) * 4;
      if (y < 36) {
        // Base avatar green
        raw[i] = 96; raw[i + 1] = 200; raw[i + 2] = 96; raw[i + 3] = 255;
      } else {
        // Outfit dress blue touching directly at y=36
        raw[i] = 72; raw[i + 1] = 144; raw[i + 2] = 240; raw[i + 3] = 255;
      }
    }
  }
  const baked = pixelizeRgbaBuffer(raw, AVATAR_CELL_W, AVATAR_CELL_H);
  // Outer silhouette border at y=19, x=24 must be #101322 outline
  const outerIdx = (19 * AVATAR_CELL_W + 24) * 4;
  assert.deepEqual(
    [baked[outerIdx], baked[outerIdx + 1], baked[outerIdx + 2], baked[outerIdx + 3]],
    [...OUTLINE_RGBA],
  );
  // Internal seam at y=36, x=24 must NOT be turned into an outline pixel!
  const seamIdx = (36 * AVATAR_CELL_W + 24) * 4;
  assert.notDeepEqual(
    [baked[seamIdx], baked[seamIdx + 1], baked[seamIdx + 2]],
    [OUTLINE_RGBA[0], OUTLINE_RGBA[1], OUTLINE_RGBA[2]],
  );

  // 80-slot LRU eviction + single WebGL2 texture + texSubImage2D + deleteTexture
  const atlas = new AvatarPixelAtlas();
  const { gl, created, deleted, subUploads } = makeFakeGl();

  for (let i = 0; i < AVATAR_ATLAS_CAPACITY + 5; i++) {
    const slot = atlas.putCompositeAvatar(`/avatars/hero_${i}`, '/avatar_outfits/siren_dress', baked);
    assert.ok(slot);
    assert.equal(slot.w, 48);
    assert.equal(slot.h, 64);
  }
  const diagBefore = atlas.getDiagnostics();
  assert.equal(diagBefore.cachedSlots, 80);
  assert.equal(diagBefore.capacity, 80);
  assert.equal(diagBefore.evictions, 5);

  // Sync WebGL2 texture: strictly ONE gl.createTexture, incremental texSubImage2D uploads
  const tex = atlas.syncWebGLTexture(gl);
  assert.ok(tex);
  assert.equal(created.length, 1);
  assert.equal(subUploads.length, 80);
  assert.equal(subUploads[0].w, 48);
  assert.equal(subUploads[0].h, 64);

  // Second sync without dirty changes performs 0 uploads and 0 new textures
  atlas.syncWebGLTexture(gl);
  assert.equal(created.length, 1);
  assert.equal(subUploads.length, 80);

  // Cleanup frees GPU texture via gl.deleteTexture
  atlas.dispose(gl);
  assert.equal(deleted.length, 1);
  assert.equal(atlas.getDiagnostics().deletedTextureCount, 1);
  assert.equal(atlas.getDiagnostics().hasGpuTexture, false);
});

test('v0.16.0 Gate 3: appearanceMode="cosmetic" renders avatar+outfit with squash-and-stretch while preserving hand_items & aura, and falls back cleanly to equipment when unavailable', () => {
  const avatarAtlas = new AvatarPixelAtlas();
  const itemAtlas = new ItemPixelAtlas();
  const dummyAvatar = new Uint8ClampedArray(AVATAR_CELL_W * AVATAR_CELL_H * 4);
  const dummyItem = new Uint8ClampedArray(24 * 24 * 4);
  avatarAtlas.putCompositeAvatar('/avatars/frog_1', '/avatar_outfits/siren_dress', dummyAvatar);
  itemAtlas.putPixelizedItem('/items/celestial_sword', dummyItem);

  const equipment = {
    slots: {
      main_hand: { itemHrid: '/items/celestial_sword', enhancementLevel: 16 },
      body: { itemHrid: '/items/celestial_plate_body', enhancementLevel: 12 },
    },
    maxEnhancement: 16,
    avgEnhancement: 14,
    weaponEnhancement: 16,
  };

  const makeMockBatcher = () => {
    const avatarDraws = [];
    const paperDollDraws = [];
    const itemDraws = [];
    const rects = [];
    return {
      avatarDraws,
      paperDollDraws,
      itemDraws,
      rects,
      batcher: {
        drawAvatarSprite(o) { avatarDraws.push(o); },
        drawPaperDollLayer(o) { paperDollDraws.push(o); },
        drawItemSprite(o) { itemDraws.push(o); },
        drawRect(...args) { rects.push(args); },
      },
    };
  };

  // 1. Cosmetic mode with ready avatar: draws avatar sprite + preserves hand_items + preserves +16 aura
  const m1 = makeMockBatcher();
  const drewCosmetic = renderPaperDollHero(m1.batcher, {
    x: 160,
    y: 200,
    elapsed: 1.25,
    equipment,
    itemAtlas,
    avatarAtlas,
    appearanceMode: 'cosmetic',
    avatarHrid: '/avatars/frog_1',
    avatarOutfitHrid: '/avatar_outfits/siren_dress',
    isActing: true,
    frameIndex: 2,
  });
  assert.equal(drewCosmetic, true);
  assert.equal(m1.avatarDraws.length, 1);
  assert.equal(m1.paperDollDraws.length, 0);
  assert.equal(m1.itemDraws.length, 1, 'hand_items must remain rendered in cosmetic mode');
  assert.ok(m1.rects.length >= 7, '+16 prismatic enhancement aura motes must remain rendered');
  assert.notEqual(m1.avatarDraws[0].scaleX, 1, 'active strike frame applies procedural squash-and-stretch');

  // 2. Cosmetic mode when avatar slot is NOT ready -> graceful fallback to equipment paper-doll (never blank!)
  const m2 = makeMockBatcher();
  const fakePdAtlas = {
    atlas: { manifest: { frames: { hero_base_f0: { x: 0, y: 0, w: 48, h: 64, anchorX: 0.5, anchorY: 59 / 64 } } } },
    texture: null,
  };
  const drewFallback = renderPaperDollHero(m2.batcher, {
    x: 160,
    y: 200,
    elapsed: 0.5,
    equipment,
    itemAtlas,
    paperDollAtlas: fakePdAtlas,
    avatarAtlas,
    appearanceMode: 'cosmetic',
    avatarHrid: '/avatars/unloaded_slug',
    avatarOutfitHrid: '/avatar_outfits/cow_onesie',
  });
  assert.equal(drewFallback, true);
  assert.equal(m2.avatarDraws.length, 0);
  assert.ok(m2.paperDollDraws.length >= 4, 'must fall back to equipment paper-doll layers when avatar is loading');
  assert.equal(m2.itemDraws.length, 1);

  // 3. Equipment mode ignores avatarAtlas and renders paper-doll
  const m3 = makeMockBatcher();
  renderPaperDollHero(m3.batcher, {
    x: 160,
    y: 200,
    elapsed: 0.5,
    equipment,
    itemAtlas,
    paperDollAtlas: fakePdAtlas,
    avatarAtlas,
    appearanceMode: 'equipment',
    avatarHrid: '/avatars/frog_1',
    avatarOutfitHrid: '/avatar_outfits/siren_dress',
  });
  assert.equal(m3.avatarDraws.length, 0);
  assert.ok(m3.paperDollDraws.length >= 4);
});

test('v0.16.0 Gate 4: state-mirror extracts avatarHrid/avatarOutfitHrid from Fiber, party CombatActor & DOM fallback, and SceneManager/storage manage appearanceMode', () => {
  // Fiber gameCore.state extraction
  const snap = extractGameCoreState({
    character: {
      name: 'BifrostHero',
      avatarHrid: '/avatars/frog_1',
      avatarOutfitHrid: '/avatar_outfits/siren_dress',
    },
    players: [
      {
        name: 'BifrostHero',
        avatarHrid: '/avatars/frog_1',
        avatarOutfitHrid: '/avatar_outfits/siren_dress',
        combatDetails: { currentHitpoints: 900, maxHitpoints: 1000 },
      },
      {
        name: 'PartyMate',
        combatDetails: {
          currentHitpoints: 850,
          maxHitpoints: 1000,
          avatarHrid: '/avatars/santa',
          avatarOutfitHrid: '/avatar_outfits/cow_onesie',
        },
      },
    ],
  });
  assert.equal(snap?.avatarHrid, '/avatars/frog_1');
  assert.equal(snap?.avatarOutfitHrid, '/avatar_outfits/siren_dress');
  assert.equal(snap?.allies?.[0]?.avatarHrid, '/avatars/frog_1');
  assert.equal(snap?.allies?.[1]?.avatarHrid, '/avatars/santa');
  assert.equal(snap?.allies?.[1]?.avatarOutfitHrid, '/avatar_outfits/cow_onesie');

  // Party CombatActor extraction directly
  const allies = extractBattleAllies({
    players: [{ name: 'Mate', avatarHrid: '/avatars/reindeer', avatarOutfitHrid: '/avatar_outfits/tshirt_default' }],
  });
  assert.equal(allies[0].avatarHrid, '/avatars/reindeer');
  assert.equal(allies[0].avatarOutfitHrid, '/avatar_outfits/tshirt_default');

  // DOM fallback when Fiber fields are absent
  const domRoot = makeMockSvgRoot([
    '/static/media/avatars_sprite.a1b2c3d4.svg#reindeer',
    '/static/media/avatar_outfits_sprite.e5f6a7b8.svg#tshirt_default',
  ]);
  const domAvatar = readDomHeaderAvatar(domRoot);
  assert.equal(domAvatar.avatarHrid, '/avatars/reindeer');
  assert.equal(domAvatar.avatarOutfitHrid, '/avatar_outfits/tshirt_default');

  // Storage persistence & SceneManager appearanceMode API
  assert.equal(DEFAULT_PREFERENCES.appearanceMode, 'equipment');
  const gmMap = new Map();
  const gmStorage = createStorageAdapter({
    gm: {
      getValue: (k) => gmMap.get(k),
      setValue: (k, v) => gmMap.set(k, v),
    },
  });
  savePreferences({ appearanceMode: 'cosmetic' }, gmStorage);
  assert.equal(loadPreferences(gmStorage).appearanceMode, 'cosmetic');

  const manager = new SceneManager();
  assert.equal(manager.getAppearanceMode(), 'equipment');
  manager.setAppearanceMode('cosmetic');
  assert.equal(manager.getAppearanceMode(), 'cosmetic');
  assert.equal(manager.getDiagnostics().appearanceMode, 'cosmetic');
  manager.destroy();
});
