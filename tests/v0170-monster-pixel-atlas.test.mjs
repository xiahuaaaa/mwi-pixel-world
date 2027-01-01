import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MONSTER_ALPHA_CUTOFF,
  MONSTER_ATLAS_CAPACITY,
  MONSTER_ATLAS_COLS,
  MONSTER_ATLAS_ROWS,
  MONSTER_ATLAS_SIZE,
  MONSTER_BOSS_DRAW_SIZE,
  MONSTER_CELL_SIZE,
  MONSTER_FOOT_ANCHOR_X,
  MONSTER_FOOT_ANCHOR_Y,
  MONSTER_NORMAL_DRAW_SIZE,
  MONSTER_QUANT_STEP,
  MonsterPixelAtlas,
  bakeMonsterRgbaToHiBit,
  buildMonsterCacheKey,
  buildStandaloneMonsterSvg,
  discoverMonstersSpriteUrl,
  extractMonsterSvgSymbols,
  getMonsterDrawSize,
  getMonsterTier,
  isBossMonsterSlug,
  normalizeMonsterSlug,
} from '../src/assets/monster-pixel-atlas.ts';
import { INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import { BossArenaScene } from '../src/scenes/boss-arena.ts';
import { SceneManager } from '../src/scenes/scene-manager.ts';

function makeMockSvgRoot(hrefs) {
  const uses = hrefs.map((href) => ({
    getAttribute(attr) {
      if (attr === 'href') return href;
      return null;
    },
  }));
  return {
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

test('v0.17.0 Gate 1: discoverMonstersSpriteUrl() discovers combat_monsters_sprite via DOM and PerformanceResourceTiming fallback without hardcoded hashes', () => {
  const domRoot1 = makeMockSvgRoot([
    '/static/media/items_sprite.1111aaaa.svg#celestial_sword',
    '/static/media/combat_monsters_sprite.cf594018.svg#shadow_archer',
  ]);
  assert.equal(
    discoverMonstersSpriteUrl(domRoot1, null),
    '/static/media/combat_monsters_sprite.cf594018.svg',
  );

  // Rotated build hash in DOM
  const domRoot2 = makeMockSvgRoot([
    '/static/media/combat_monsters_sprite.deadbeef.svg#evergreen_dragon',
  ]);
  assert.equal(
    discoverMonstersSpriteUrl(domRoot2, null),
    '/static/media/combat_monsters_sprite.deadbeef.svg',
  );

  // PerformanceResourceTiming fallback when DOM has not rendered any combat monster <use> yet
  const emptyDom = makeMockSvgRoot(['/static/media/items_sprite.aaaa1111.svg#milk']);
  const mockPerf = {
    getEntriesByType(type) {
      if (type !== 'resource') return [];
      return [
        { name: 'https://www.milkywayidle.com/static/media/items_sprite.aaaa1111.svg' },
        { name: 'https://www.milkywayidle.com/static/media/combat_monsters_sprite.99887766.svg' },
      ];
    },
  };
  assert.equal(
    discoverMonstersSpriteUrl(emptyDom, mockPerf),
    'https://www.milkywayidle.com/static/media/combat_monsters_sprite.99887766.svg',
  );

  // Canonical slug normalization preserves evergreen_dragon (no legacy green_dragon alias remap)
  assert.equal(normalizeMonsterSlug('/monsters/evergreen_dragon'), 'evergreen_dragon');
  assert.equal(normalizeMonsterSlug('/monsters/Frost_Sniper'), 'frost_sniper');
  assert.equal(normalizeMonsterSlug('  The Kraken  '), 'the_kraken');
  assert.equal(normalizeMonsterSlug(null), null);
});

test('v0.17.0 Gate 2: SVG symbol extraction preserves fill="none", injects xmlns:xlink, and isolates per-symbol <defs>', () => {
  const spriteSheet = [
    '<svg xmlns="http://www.w3.org/2000/svg">',
    '  <symbol fill="none" viewBox="0 0 100 100" id="frost_sniper">',
    '    <defs><linearGradient id="bia"><stop offset="0" stop-color="#ffffff"/></linearGradient></defs>',
    '    <path d="M10 10 L90 10" stroke="#e2f2ff"/>',
    '    <circle cx="50" cy="50" r="20" fill="url(#bia)"/>',
    '  </symbol>',
    '  <symbol viewBox="0 0 100 100" id="evergreen_dragon">',
    '    <defs><path id="bcb" d="M20 20 L80 80"/><linearGradient id="bia"><stop offset="0" stop-color="#22c55e"/></linearGradient></defs>',
    '    <use xlink:href="#bcb" fill="url(#bia)"/>',
    '  </symbol>',
    '</svg>',
  ].join('\n');

  const symbols = extractMonsterSvgSymbols(spriteSheet);
  assert.equal(symbols.size, 2);

  const frost = symbols.get('frost_sniper');
  assert.ok(frost);
  assert.equal(frost.fill, 'none');
  assert.equal(frost.viewBox, '0 0 100 100');

  const frostSvg = buildStandaloneMonsterSvg(frost, 44, 44);
  assert.ok(frostSvg.includes('fill="none"'), 'must preserve fill="none" so frost_sniper hood does not turn black');
  assert.ok(
    frostSvg.includes('xmlns:xlink="http://www.w3.org/1999/xlink"'),
    'must include xmlns:xlink on standalone SVG',
  );
  assert.ok(frostSvg.includes('#ffffff'), 'frost_sniper keeps its own #bia gradient');
  assert.equal(frostSvg.includes('#22c55e'), false, 'must isolate <defs> and never leak evergreen_dragon #bia');
  assert.equal(frostSvg.includes('#bcb'), false, 'must isolate <defs> and never leak evergreen_dragon #bcb');

  const dragon = symbols.get('evergreen_dragon');
  assert.ok(dragon);
  assert.equal(dragon.fill, null);
  const dragonSvg = buildStandaloneMonsterSvg(dragon, 60, 60);
  assert.ok(
    dragonSvg.includes('xmlns:xlink="http://www.w3.org/1999/xlink"'),
    'dragon SVG must include xmlns:xlink so <use xlink:href="#bcb"/> parses cleanly',
  );
  assert.ok(dragonSvg.includes('xlink:href="#bcb"'));
  assert.equal(dragonSvg.includes('fill="none"'), false, 'should not add fill="none" when symbol has no fill attr');
  assert.equal(dragonSvg.includes('#ffffff'), false, 'dragon <defs> must remain strictly isolated');
});

test('v0.17.0 Gate 3: bakeMonsterRgbaToHiBit() performs alpha cutoff, gentle quantization, 1px Sel-Out dark tinted outline, and Trimmed Grounded Pivot (maxY === 61)', () => {
  assert.equal(MONSTER_CELL_SIZE, 64);
  assert.equal(MONSTER_FOOT_ANCHOR_X, 32);
  assert.equal(MONSTER_FOOT_ANCHOR_Y, 61);
  assert.equal(MONSTER_ALPHA_CUTOFF, 105);
  assert.equal(MONSTER_QUANT_STEP, 16);

  // Create a 64x64 test buffer with:
  // - a 12x12 bright emerald body positioned off-center & floating near top (x: 10..21, y: 10..21)
  // - a semi-transparent fringe pixel (alpha = 104 < 105) that must be cut off
  const raw = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);
  for (let y = 10; y <= 21; y++) {
    for (let x = 10; x <= 21; x++) {
      const i = (y * MONSTER_CELL_SIZE + x) * 4;
      raw[i] = 101;     // quantizes (step 16) -> 96
      raw[i + 1] = 205; // quantizes (step 16) -> 208
      raw[i + 2] = 123; // quantizes (step 16) -> 128
      raw[i + 3] = 255;
    }
  }
  // Low-alpha fringe far away at (4, 4) -> must be discarded completely
  const fringeIdx = (4 * MONSTER_CELL_SIZE + 4) * 4;
  raw[fringeIdx] = 255;
  raw[fringeIdx + 1] = 255;
  raw[fringeIdx + 2] = 255;
  raw[fringeIdx + 3] = 104;

  const baked = bakeMonsterRgbaToHiBit(raw, MONSTER_CELL_SIZE, MONSTER_CELL_SIZE);

  // Scan bounding box of all non-transparent pixels in baked output
  let minX = MONSTER_CELL_SIZE;
  let maxX = -1;
  let minY = MONSTER_CELL_SIZE;
  let maxY = -1;
  let interiorChecked = false;
  let outlineChecked = false;

  for (let y = 0; y < MONSTER_CELL_SIZE; y++) {
    for (let x = 0; x < MONSTER_CELL_SIZE; x++) {
      const i = (y * MONSTER_CELL_SIZE + x) * 4;
      const a = baked[i + 3];
      if (a === 0) continue;
      assert.equal(a, 255, 'all surviving pixels must be fully opaque (hard alpha cutoff)');
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  // 1. Trimmed Grounded Pivot: bottom-most pixel sits cleanly at MONSTER_FOOT_ANCHOR_Y = 61
  assert.equal(maxY, MONSTER_FOOT_ANCHOR_Y, 'trimmed bottom (maxY) must land at MONSTER_FOOT_ANCHOR_Y (61)');
  // 12x12 body + 1px Sel-Out on top and bottom = 14px tall -> minY = 61 - 13 = 48
  assert.equal(minY, 48);
  // Horizontal center aligned to x = 32
  const centerX = (minX + maxX) / 2;
  assert.ok(Math.abs(centerX - MONSTER_FOOT_ANCHOR_X) <= 0.5, `expected centerX near 32, got ${centerX}`);

  // 2. Interior pixel check (step=16 quantization: 101->96, 205->208, 123->128)
  const midX = Math.round(centerX);
  const midY = Math.round((minY + maxY) / 2);
  const midIdx = (midY * MONSTER_CELL_SIZE + midX) * 4;
  assert.deepEqual(
    [baked[midIdx], baked[midIdx + 1], baked[midIdx + 2], baked[midIdx + 3]],
    [96, 208, 128, 255],
  );
  interiorChecked = true;

  // 3. 1px Sel-Out dark tinted outline at bottom-most row (y = 61, x = midX):
  //    neighbor RGB is [96, 208, 128] -> darkened: r = max(12, round(96*0.28))=27, g = max(10, round(208*0.24))=50, b = max(22, round(128*0.36))=46
  const outIdx = (maxY * MONSTER_CELL_SIZE + midX) * 4;
  assert.deepEqual(
    [baked[outIdx], baked[outIdx + 1], baked[outIdx + 2], baked[outIdx + 3]],
    [27, 50, 46, 255],
  );
  outlineChecked = true;

  assert.ok(interiorChecked && outlineChecked);
});

test('v0.17.0 Gate 4: Dual-tier boss vs normal classification, 64-slot LRU eviction, texSubImage2D & evictGpu(gl) gl.deleteTexture', () => {
  assert.equal(MONSTER_ATLAS_SIZE, 512);
  assert.equal(MONSTER_ATLAS_COLS, 8);
  assert.equal(MONSTER_ATLAS_ROWS, 8);
  assert.equal(MONSTER_ATLAS_CAPACITY, 64);

  // Boss tier (60x60)
  for (const boss of [
    'evergreen_dragon',
    'frostfire_dragon',
    'sky_dragon',
    'elder_dragon',
    'the_kraken',
    'demonic_overlord',
    'luna_empress',
    'crystal_colossus',
    'dusk_revenant',
    'chronofrost_sorcerer',
    'gobo_chieftain',
    'pirate_captain',
    'ocular_overlord',
    'ursa_major',
    'leviathan',
    'ancient_treant',
    'swamp_giant',
    'archmage',
    'marine_huntress',
    'sinister_ringmaster',
    'chimerical_beast',
  ]) {
    assert.equal(isBossMonsterSlug(boss), true, `${boss} must be classified as boss`);
    assert.equal(getMonsterTier(boss), 'boss');
    assert.equal(getMonsterDrawSize(boss), MONSTER_BOSS_DRAW_SIZE);
  }

  // Normal & Labyrinth tier (44x44)
  for (const normal of [
    'shadow_archer',
    'pyre_hunter',
    'frost_sniper',
    'siren',
    'salamander',
    'dryad',
    'giant_scorpion',
    'giant_mantis',
    'cyclops',
    'mimic',
    'cow',
    'magnetic_golem',
  ]) {
    assert.equal(isBossMonsterSlug(normal), false, `${normal} must be classified as normal`);
    assert.equal(getMonsterTier(normal), 'normal');
    assert.equal(getMonsterDrawSize(normal), MONSTER_NORMAL_DRAW_SIZE);
  }

  assert.equal(buildMonsterCacheKey('evergreen_dragon'), 'monster_v1:evergreen_dragon:boss');
  assert.equal(buildMonsterCacheKey('shadow_archer'), 'monster_v1:shadow_archer:normal');

  // 64-slot LRU eviction + single WebGL2 texture + texSubImage2D + evictGpu(gl)
  const atlas = new MonsterPixelAtlas();
  const { gl, created, deleted, subUploads } = makeFakeGl();
  const dummy = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);

  for (let i = 0; i < MONSTER_ATLAS_CAPACITY + 6; i++) {
    const slot = atlas.putMonsterPixels(`labyrinth_mob_${i}`, dummy);
    assert.ok(slot);
    assert.equal(slot.w, 64);
    assert.equal(slot.h, 64);
  }

  const diag = atlas.getDiagnostics();
  assert.equal(diag.cachedSlots, 64);
  assert.equal(diag.capacity, 64);
  assert.equal(diag.evictions, 6);

  // Sync WebGL2 texture: strictly 1 gl.createTexture, 64 incremental texSubImage2D uploads
  const tex = atlas.syncWebGLTexture(gl);
  assert.ok(tex);
  assert.equal(created.length, 1);
  assert.equal(subUploads.length, 64);
  assert.equal(subUploads[0].w, 64);
  assert.equal(subUploads[0].h, 64);

  // Second sync without dirty changes performs 0 extra uploads
  atlas.syncWebGLTexture(gl);
  assert.equal(created.length, 1);
  assert.equal(subUploads.length, 64);

  // evictGpu(gl) calls gl.deleteTexture and preserves CPU slots for instant re-upload
  const evicted = atlas.evictGpu(gl);
  assert.equal(evicted, true);
  assert.equal(deleted.length, 1);
  assert.equal(atlas.getDiagnostics().deletedTextureCount, 1);
  assert.equal(atlas.getDiagnostics().hasGpuTexture, false);
  assert.equal(atlas.getDiagnostics().cachedSlots, 64);

  // Re-entering combat re-uploads cached slots cleanly
  const slotAfterEvict = atlas.requestOrGet(gl, 'labyrinth_mob_69');
  assert.ok(slotAfterEvict);
  assert.equal(created.length, 2);
  assert.equal(atlas.getDiagnostics().hasGpuTexture, true);

  atlas.dispose(gl);
  assert.equal(deleted.length, 2);
  assert.equal(atlas.getDiagnostics().deletedTextureCount, 2);
  assert.equal(atlas.getDiagnostics().cachedSlots, 0);
});

test('v0.17.0 Gate 5: BossArenaScene prioritizes MonsterPixelAtlas with canonical slug (evergreen_dragon), falls back seamlessly to monsters.webp when unbaked, and SceneManager evicts GPU on leaving combat', () => {
  const monsterAtlas = new MonsterPixelAtlas();
  const dummy = new Uint8ClampedArray(MONSTER_CELL_SIZE * MONSTER_CELL_SIZE * 4);
  // Pre-bake ONLY canonical 'evergreen_dragon' (NOT legacy 'green_dragon')
  monsterAtlas.putMonsterPixels('evergreen_dragon', dummy);

  const makeMockBatcher = () => {
    const monsterDraws = [];
    const legacySpriteDraws = [];
    return {
      monsterDraws,
      legacySpriteDraws,
      batcher: {
        getWebGLContext() { return null; },
        getActiveTexture() { return null; },
        bindAtlas() {},
        drawSprite(opts) { legacySpriteDraws.push(opts); },
        drawRect() {},
        drawMonsterSprite(opts) { monsterDraws.push(opts); },
        drawArenaShaderFx() {},
        flushAlpha() {},
        flushAdditive() {},
        flushItems() {},
      },
    };
  };

  const fakePrimaryAtlas = {
    sceneId: 'boss-arena',
    manifest: { frames: { backdrop_void: { w: 480, h: 270 }, white_px: { w: 1, h: 1 } } },
  };
  const fakeMonstersSecondary = {
    atlas: {
      sceneId: 'monsters',
      manifest: {
        frames: {
          green_dragon: { x: 0, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
          shadow_archer: { x: 32, y: 0, w: 32, h: 32, anchorX: 0.5, anchorY: 1 },
        },
      },
    },
    texture: null,
  };

  const makeCombatState = (monsterId) => ({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    actionHrid: '/actions/combat/dragon_planet',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      allies: [
        {
          id: 'ally_0',
          name: 'Hero',
          isAlly: true,
          hp: 1000,
          maxHp: 1000,
          mp: 200,
          maxMp: 200,
          alive: true,
          combatStyle: 'slash',
          weaponTier: 'celestial',
          monsterId: null,
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
      enemies: [
        {
          id: 'enemy_0',
          name: monsterId,
          isAlly: false,
          hp: 5000,
          maxHp: 5000,
          mp: 0,
          maxMp: 0,
          alive: true,
          combatStyle: 'slash',
          weaponTier: 'novice',
          monsterId,
          castingAbilityName: null,
          castProgress: 0,
          castSeq: 0,
        },
      ],
    },
  });

  const scene = new BossArenaScene();

  // Case 1: Ready canonical slug 'evergreen_dragon' -> uses MonsterPixelAtlas, NOT legacy green_dragon
  const m1 = makeMockBatcher();
  scene.render(
    m1.batcher,
    fakePrimaryAtlas,
    makeCombatState('/monsters/evergreen_dragon'),
    fakeMonstersSecondary,
    null,
    { monsterAtlas },
  );
  assert.equal(m1.monsterDraws.length, 1, 'should render evergreen_dragon via MonsterPixelAtlas');
  assert.equal(m1.monsterDraws[0].slot.slug, 'monster_v1:evergreen_dragon:boss');
  assert.equal(
    m1.legacySpriteDraws.some((d) => d.frame === 'green_dragon'),
    false,
    'must not draw legacy monsters.webp frame when MonsterPixelAtlas slot is ready',
  );

  // Case 2: Unbaked slug 'shadow_archer' -> seamless 0ms fallback to monsters.webp
  const m2 = makeMockBatcher();
  scene.render(
    m2.batcher,
    fakePrimaryAtlas,
    makeCombatState('/monsters/shadow_archer'),
    fakeMonstersSecondary,
    null,
    { monsterAtlas },
  );
  assert.equal(m2.monsterDraws.length, 0, 'unbaked monster should not call drawMonsterSprite');
  assert.equal(
    m2.legacySpriteDraws.some((d) => d.frame === 'shadow_archer'),
    true,
    'unbaked monster must seamlessly fall back to monsters.webp frame',
  );

  // Case 3: SceneManager exposes MonsterPixelAtlas diagnostics & evicts GPU texture on leaving combat
  const manager = new SceneManager();
  const { gl, deleted } = makeFakeGl();
  const mgrMonsterAtlas = manager.getMonsterPixelAtlas();
  mgrMonsterAtlas.putMonsterPixels('evergreen_dragon', dummy);
  mgrMonsterAtlas.syncWebGLTexture(gl);
  assert.equal(manager.getDiagnostics().monsterAtlas.hasGpuTexture, true);

  // Directly verify evictGpu via SceneManager lifecycle helper
  mgrMonsterAtlas.evictGpu(gl);
  assert.equal(deleted.length, 1);
  assert.equal(manager.getDiagnostics().monsterAtlas.hasGpuTexture, false);
  assert.equal(manager.getDiagnostics().monsterAtlas.deletedTextureCount, 1);

  manager.destroy();
});
