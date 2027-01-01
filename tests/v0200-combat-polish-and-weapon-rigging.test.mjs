import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVATAR_CELL_H,
  AVATAR_CELL_W,
  AvatarPixelAtlas,
} from '../src/assets/avatar-pixel-atlas.ts';
import { ITEM_CELL_SIZE, ItemPixelAtlas } from '../src/assets/item-pixel-atlas.ts';
import { INITIAL_MIRROR_STATE, parseCharacterEquipmentMap } from '../src/core/state-mirror.ts';
import { computeTransformedQuadCorners } from '../src/render/webgl2-batcher.ts';
import {
  BossArenaScene,
  applyEnemyStatusEffects,
  assignAllyFormationSlots,
  computeFormationSlots,
  inferStatusEffectsFromAbility,
  isMeleeCombatStyle,
  orderAlliesByRole,
  tickEnemyStatusEffects,
} from '../src/scenes/boss-arena.ts';
import {
  COSMETIC_HAND_SOCKETS,
  PAPER_DOLL_FRAME_KINEMATICS,
  WEAPON_MOUNT_TABLE,
  classifyOffHandMode,
  classifyWeaponCategory,
  computeAvatarBattleLean,
  drawWeaponEnhancementVfx,
  renderPaperDollHero,
  resolveWeaponEnhancementTier,
} from '../src/scenes/paper-doll.ts';

function makeSolidItemBuf() {
  const buf = new Uint8ClampedArray(ITEM_CELL_SIZE * ITEM_CELL_SIZE * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = 220;
    buf[i + 1] = 180;
    buf[i + 2] = 96;
    buf[i + 3] = 255;
  }
  return buf;
}

test('v0.20.0 Gate 1: Role-based spatial formation places melee in front row (higher x), ranged/mages in back row (lower x), stably sorted within each group', () => {
  assert.equal(isMeleeCombatStyle('slash'), true);
  assert.equal(isMeleeCombatStyle('smash'), true);
  assert.equal(isMeleeCombatStyle('stab'), true);
  assert.equal(isMeleeCombatStyle('ranged'), false);
  assert.equal(isMeleeCombatStyle('magic_fire'), false);
  assert.equal(isMeleeCombatStyle('magic_water'), false);
  assert.equal(isMeleeCombatStyle('magic_nature'), false);

  const allies = [
    { id: 'mage_1', combatStyle: 'magic_fire' },
    { id: 'ranger_2', combatStyle: 'ranged' },
    { id: 'knight_3', combatStyle: 'slash' },
    { id: 'tank_4', combatStyle: 'smash' },
    { id: 'lancer_5', combatStyle: 'stab' },
  ];

  // Stable order within role groups
  const ordered = orderAlliesByRole(allies);
  assert.deepEqual(
    ordered.map((a) => a.id),
    ['knight_3', 'tank_4', 'lancer_5', 'mage_1', 'ranger_2'],
  );

  // Assign 5-ally formation slots
  const slots5 = computeFormationSlots(5, 'ally');
  const assigned = assignAllyFormationSlots(allies, slots5);
  assert.equal(assigned.length, 5);

  const meleeXs = [assigned[2].x, assigned[3].x, assigned[4].x];
  const rangedXs = [assigned[0].x, assigned[1].x];
  const minMeleeX = Math.min(...meleeXs);
  const maxRangedX = Math.max(...rangedXs);
  assert.ok(
    minMeleeX > maxRangedX,
    `Every melee ally (min x=${minMeleeX}) must stand in front of every ranged/caster ally (max x=${maxRangedX})`,
  );

  // Stable top-to-bottom Y ordering within each role group
  assert.ok(assigned[2].y < assigned[3].y && assigned[3].y < assigned[4].y, 'Melee allies preserve stable top-to-bottom Y order');
  assert.ok(assigned[0].y < assigned[1].y, 'Ranged/caster allies preserve stable top-to-bottom Y order');

  // Calling repeatedly produces identical deterministic assignments (no mid-fight shuffling)
  const assignedAgain = assignAllyFormationSlots(allies, slots5);
  assert.deepEqual(assigned, assignedAgain);
});

test('v0.20.0 Gate 2: Tiered weapon enhancement VFX thresholds (+10 glow / +12 sparks / +15 wisps / +18 flames), flushAdditive behind weapon, and bannerMode ~60% attenuation', () => {
  // Exact user-specified thresholds
  for (const lvl of [-1, 0, 5, 8, 9, null, undefined, Number.NaN]) {
    assert.equal(resolveWeaponEnhancementTier(lvl), 'none', `level ${lvl} -> none`);
  }
  assert.equal(resolveWeaponEnhancementTier(10), 'glow');
  assert.equal(resolveWeaponEnhancementTier(11), 'glow');
  assert.equal(resolveWeaponEnhancementTier(12), 'sparks');
  assert.equal(resolveWeaponEnhancementTier(14), 'sparks');
  assert.equal(resolveWeaponEnhancementTier(15), 'wisps');
  assert.equal(resolveWeaponEnhancementTier(17), 'wisps');
  assert.equal(resolveWeaponEnhancementTier(18), 'flames');
  assert.equal(resolveWeaponEnhancementTier(20), 'flames');

  // Verify increasing particle density across tiers and bannerMode attenuation
  const countRects = (tier, bannerMode) => {
    const rects = [];
    drawWeaponEnhancementVfx(
      { drawRect(...args) { rects.push(args); } },
      180,
      160,
      1.25,
      tier,
      1.0,
      bannerMode,
    );
    return rects;
  };

  const glowRects = countRects('glow', false);
  const sparkRects = countRects('sparks', false);
  const wispRects = countRects('wisps', false);
  const flameRects = countRects('flames', false);
  const flameBannerRects = countRects('flames', true);

  assert.ok(glowRects.length >= 2);
  assert.ok(sparkRects.length > glowRects.length);
  assert.ok(wispRects.length > sparkRects.length);
  assert.ok(flameRects.length > wispRects.length);
  assert.ok(
    flameBannerRects.length < flameRects.length,
    `bannerMode must attenuate density (${flameBannerRects.length} < ${flameRects.length})`,
  );
  // All weapon VFX rects must be additive (args[8] === true)
  for (const r of flameRects) {
    assert.equal(r[8], true, 'weapon enhancement VFX rects must be additive');
  }

  // Verify weapon VFX is drawn & flushAdditive() called BEFORE drawItemSprite() so weapon pixels stay crisp
  const itemAtlas = new ItemPixelAtlas();
  itemAtlas.putPixelizedItem('/items/celestial_sword', makeSolidItemBuf());
  const eq18 = parseCharacterEquipmentMap({
    '/item_locations/main_hand': { itemHrid: '/items/celestial_sword', enhancementLevel: 18 },
  });

  const timeline = [];
  const batcher = {
    drawRect(...args) {
      if (args[8] === true) timeline.push('vfx_rect');
    },
    flushAdditive() { timeline.push('flushAdditive'); },
    drawItemSprite(o) { timeline.push({ kind: 'item', x: o.x, y: o.y, rot: o.rotation }); },
    flushItems() { timeline.push('flushItems'); },
  };
  renderPaperDollHero(batcher, {
    x: 160,
    y: 190,
    elapsed: 0.75,
    equipment: eq18,
    itemAtlas,
    isActing: true,
    frameIndex: 2,
  });

  const firstFlushAdd = timeline.indexOf('flushAdditive');
  const firstItem = timeline.findIndex((e) => typeof e === 'object' && e.kind === 'item');
  assert.ok(firstFlushAdd > 0, 'flushAdditive must be called after weapon VFX rects');
  assert.ok(firstItem > firstFlushAdd, 'weapon item sprite must be drawn AFTER flushAdditive so VFX sits BEHIND weapon');
});

test('v0.20.0 Gate 3: Event-driven enemy status effects inference, TTL expiration, death/reset clearing & colorblind-safe signifier rendering', () => {
  assert.deepEqual(inferStatusEffectsFromAbility('Fireball'), ['burn']);
  assert.deepEqual(inferStatusEffectsFromAbility('/abilities/firestorm'), ['burn']);
  assert.deepEqual(inferStatusEffectsFromAbility('Blizzard'), ['freeze']);
  assert.deepEqual(inferStatusEffectsFromAbility('/abilities/frost_surge'), ['freeze']);
  assert.deepEqual(inferStatusEffectsFromAbility('Toxic Shot'), ['poison']);
  assert.deepEqual(inferStatusEffectsFromAbility('Stunning Blow'), ['stun']);
  assert.deepEqual(inferStatusEffectsFromAbility('Entangle'), ['stun']);
  assert.deepEqual(inferStatusEffectsFromAbility('Maim'), ['bleed']);
  assert.deepEqual(inferStatusEffectsFromAbility('Puncture'), ['bleed']);
  assert.deepEqual(inferStatusEffectsFromAbility('Auto Attack'), []);

  // Pure map TTL lifecycle
  const map = new Map();
  applyEnemyStatusEffects(map, 'enemy_0_dragon', ['burn', 'freeze'], { burn: 2.0, freeze: 1.0 });
  assert.equal(map.get('enemy_0_dragon')?.length, 2);
  tickEnemyStatusEffects(map, 1.2);
  assert.deepEqual(map.get('enemy_0_dragon')?.map((e) => e.kind), ['burn']);
  tickEnemyStatusEffects(map, 1.0);
  assert.equal(map.has('enemy_0_dragon'), false);

  // Full BossArenaScene integration: apply via actionEvent, render signifiers, clear on death & exit
  const scene = new BossArenaScene();
  const baseEnemy = {
    id: 'enemy_0_evergreen_dragon',
    name: 'Evergreen Dragon',
    isAlly: false,
    monsterId: 'evergreen_dragon',
    hp: 5000,
    maxHp: 5000,
    mp: 300,
    maxMp: 300,
    alive: true,
    combatStyle: 'magic_nature',
    weaponTier: 'novice',
    castingAbilityName: null,
    castProgress: 0,
    castSeq: 0,
  };
  const baseAlly = {
    id: 'ally_0_hero',
    name: 'Hero',
    isAlly: true,
    monsterId: null,
    hp: 2000,
    maxHp: 2000,
    mp: 1000,
    maxMp: 1000,
    alive: true,
    combatStyle: 'magic_fire',
    weaponTier: 'celestial',
    castingAbilityName: null,
    castProgress: 0,
    castSeq: 0,
  };

  const state0 = {
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    combat: { ...INITIAL_MIRROR_STATE.combat, allies: [baseAlly], enemies: [baseEnemy], actionEvents: [] },
  };
  scene.enter(state0);

  const state1 = {
    ...state0,
    combat: {
      ...state0.combat,
      actionEvents: [
        {
          id: 1,
          actorId: baseAlly.id,
          targetId: baseEnemy.id,
          isAlly: true,
          abilityName: 'Firestorm',
          combatStyle: 'magic_fire',
          amount: 420,
          isCrit: false,
          timestamp: 100,
          kind: 'ability_cast',
        },
        {
          id: 2,
          actorId: baseAlly.id,
          targetId: baseEnemy.id,
          isAlly: true,
          abilityName: 'Blizzard',
          combatStyle: 'magic_water',
          amount: 310,
          isCrit: false,
          timestamp: 101,
          kind: 'ability_cast',
        },
      ],
    },
  };
  scene.onStateUpdate(state1);
  const activeKinds = scene.getEnemyStatusEffects(baseEnemy.id).map((e) => e.kind);
  assert.ok(activeKinds.includes('burn') && activeKinds.includes('freeze'));

  // Render in normal vs bannerMode and verify enemy freeze tint & signifier rects
  const drawSprites = [];
  const drawRectsNormal = [];
  const makeBatcher = (rectsOut) => ({
    getWebGLContext() { return null; },
    getActiveTexture() { return null; },
    bindAtlas() {},
    drawSprite(o) { drawSprites.push(o); },
    drawRect(...args) { rectsOut.push(args); },
    drawArenaShaderFx() {},
    flushAlpha() {},
    flushAdditive() {},
    flushItems() {},
  });
  const primaryAtlas = {
    sceneId: 'boss-arena',
    manifest: { frames: { backdrop_void: { w: 480, h: 270 }, white_px: { w: 1, h: 1 } } },
  };
  scene.update(0.05);
  scene.render(makeBatcher(drawRectsNormal), primaryAtlas, state1, null, null, { bannerMode: false });

  const drawRectsBanner = [];
  scene.render(makeBatcher(drawRectsBanner), primaryAtlas, state1, null, null, { bannerMode: true });
  assert.ok(
    drawRectsBanner.length < drawRectsNormal.length,
    `bannerMode should attenuate status signifier rect count (${drawRectsBanner.length} < ${drawRectsNormal.length})`,
  );

  // Death clears enemy status effects immediately
  const stateDead = {
    ...state1,
    combat: { ...state1.combat, enemies: [{ ...baseEnemy, hp: 0, alive: false }] },
  };
  scene.onStateUpdate(stateDead);
  assert.equal(scene.getEnemyStatusEffects(baseEnemy.id).length, 0, 'Enemy death must clear status effects');

  // Re-apply and verify scene.exit() clears status effects
  scene.onStateUpdate({
    ...state1,
    combat: { ...state1.combat, enemies: [{ ...baseEnemy, debuffs: ['toxic_venom'] }] },
  });
  assert.deepEqual(scene.getEnemyStatusEffects(baseEnemy.id).map((e) => e.kind), ['poison']);
  scene.exit();
  assert.equal(scene.getEnemyStatusEffects(baseEnemy.id).length, 0, 'scene.exit() must clear status effects');
});

test('v0.20.0 Gate 4: WEAPON_MOUNT_TABLE categories + classifyOffHandMode (back_quiver before body, shield, floating_tome, offhand_blade)', () => {
  // All 10 weapon/tool categories exist in WEAPON_MOUNT_TABLE
  for (const cat of ['sword', 'dagger', 'axe', 'mace', 'spear', 'bow', 'crossbow', 'staff', 'wand', 'tool']) {
    const spec = WEAPON_MOUNT_TABLE[cat];
    assert.ok(spec, `Missing WEAPON_MOUNT_TABLE entry for ${cat}`);
    assert.ok(spec.pivotX >= 0 && spec.pivotX <= 1);
    assert.ok(spec.pivotY >= 0 && spec.pivotY <= 1);
    assert.ok(spec.size >= 14);
  }

  assert.equal(classifyWeaponCategory('/items/celestial_sword'), 'sword');
  assert.equal(classifyWeaponCategory('/items/holy_dagger'), 'dagger');
  assert.equal(classifyWeaponCategory('/items/crimson_battleaxe'), 'axe');
  assert.equal(classifyWeaponCategory('/items/holy_mace'), 'mace');
  assert.equal(classifyWeaponCategory('/items/celestial_spear'), 'spear');
  assert.equal(classifyWeaponCategory('/items/celestial_bow'), 'bow');
  assert.equal(classifyWeaponCategory('/items/holy_crossbow'), 'crossbow');
  assert.equal(classifyWeaponCategory('/items/celestial_fire_staff'), 'staff');
  assert.equal(classifyWeaponCategory('/items/arcane_wand'), 'wand');
  assert.equal(classifyWeaponCategory('/items/celestial_pot'), 'tool');

  // 4 semantic off-hand modes
  assert.equal(classifyOffHandMode('/items/celestial_quiver'), 'back_quiver');
  assert.equal(classifyOffHandMode('/items/holy_shield'), 'shield');
  assert.equal(classifyOffHandMode('/items/crimson_buckler'), 'shield');
  assert.equal(classifyOffHandMode('/items/celestial_bulwark'), 'shield');
  assert.equal(classifyOffHandMode('/items/arcane_tome'), 'floating_tome');
  assert.equal(classifyOffHandMode('/items/celestial_codex'), 'floating_tome');
  assert.equal(classifyOffHandMode('/items/starlight_orb'), 'floating_tome');
  assert.equal(classifyOffHandMode('/items/holy_defender'), 'offhand_blade');

  // Verify back_quiver is drawn & flushed BEFORE avatar body, while main_hand bow is drawn AFTER avatar body
  const avatarAtlas = new AvatarPixelAtlas();
  avatarAtlas.putCompositeAvatar(
    '/avatars/frog_1',
    '/avatar_outfits/mermaid_dress',
    new Uint8ClampedArray(AVATAR_CELL_W * AVATAR_CELL_H * 4),
  );
  const itemAtlas = new ItemPixelAtlas();
  itemAtlas.putPixelizedItem('/items/celestial_bow', makeSolidItemBuf());
  itemAtlas.putPixelizedItem('/items/celestial_quiver', makeSolidItemBuf());
  itemAtlas.putPixelizedItem('/items/celestial_codex', makeSolidItemBuf());

  const eqQuiver = parseCharacterEquipmentMap({
    '/item_locations/main_hand': { itemHrid: '/items/celestial_bow', enhancementLevel: 12 },
    '/item_locations/off_hand': { itemHrid: '/items/celestial_quiver', enhancementLevel: 10 },
  });

  const drawLog = [];
  const batcher = {
    drawAvatarSprite(o) { drawLog.push({ kind: 'avatar', skewX: o.skewX }); },
    drawItemSprite(o) { drawLog.push({ kind: 'item', x: o.x, y: o.y, rotation: o.rotation, pivotX: o.pivotX, pivotY: o.pivotY }); },
    drawRect(...args) { drawLog.push({ kind: 'rect', additive: args[8] }); },
    flushAdditive() { drawLog.push({ kind: 'flushAdditive' }); },
    flushItems() { drawLog.push({ kind: 'flushItems' }); },
  };

  renderPaperDollHero(batcher, {
    x: 160,
    y: 190,
    elapsed: 1.0,
    equipment: eqQuiver,
    itemAtlas,
    avatarAtlas,
    appearanceMode: 'cosmetic',
    avatarHrid: '/avatars/frog_1',
    avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
    combatLean: true,
    isActing: false,
  });

  const firstItemIdx = drawLog.findIndex((e) => e.kind === 'item');
  const firstFlushItemsIdx = drawLog.findIndex((e) => e.kind === 'flushItems');
  const avatarIdx = drawLog.findIndex((e) => e.kind === 'avatar');
  const lastItemIdx = drawLog.map((e) => e.kind).lastIndexOf('item');

  assert.ok(firstItemIdx >= 0 && firstItemIdx < avatarIdx, 'back_quiver must be drawn BEFORE character body');
  assert.ok(firstFlushItemsIdx > firstItemIdx && firstFlushItemsIdx < avatarIdx, 'back_quiver must be flushed BEFORE character body');
  assert.ok(lastItemIdx > avatarIdx, 'main-hand bow must be drawn AFTER character body');

  // Verify floating_tome is drawn AFTER avatar body with soft arcane additive glow
  const tomeLog = [];
  const eqTome = parseCharacterEquipmentMap({
    '/item_locations/main_hand': { itemHrid: '/items/celestial_bow', enhancementLevel: 0 },
    '/item_locations/off_hand': { itemHrid: '/items/celestial_codex', enhancementLevel: 0 },
  });
  renderPaperDollHero(
    {
      drawAvatarSprite() { tomeLog.push('avatar'); },
      drawItemSprite() { tomeLog.push('item'); },
      drawRect(...args) { if (args[8] === true) tomeLog.push('glow'); },
      flushAdditive() { tomeLog.push('flushAdditive'); },
      flushItems() { tomeLog.push('flushItems'); },
    },
    {
      x: 160,
      y: 190,
      elapsed: 1.0,
      equipment: eqTome,
      itemAtlas,
      avatarAtlas,
      appearanceMode: 'cosmetic',
      avatarHrid: '/avatars/frog_1',
      avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
    },
  );
  assert.equal(tomeLog[0], 'avatar', 'floating_tome must NOT draw before avatar body');
  assert.ok(tomeLog.includes('glow'), 'floating_tome must emit soft arcane additive glow');
});

test('v0.20.0 Gate 5: WebGL2 rotated drawItemSprite corners, skewX avatar battle lean & COSMETIC_HAND_SOCKETS tuning', () => {
  // 1. Rotated quad around custom grip pivot (0.25, 0.75) by +90 deg (PI/2)
  const [tl, tr, bl, br] = computeTransformedQuadCorners(100, 100, 20, 20, Math.PI / 2, 0.25, 0.75, 0);
  // Pivot is at (105, 115). TL was (-5, -15) relative to pivot -> rotated +90 deg CW -> (+15, -5) => (120, 110)
  assert.ok(Math.abs(tl.x - 120) < 1e-4 && Math.abs(tl.y - 110) < 1e-4, `TL rotated mismatch: ${JSON.stringify(tl)}`);
  // BR was (+15, +5) relative to pivot -> rotated +90 deg CW -> (-5, +15) => (100, 130)
  assert.ok(Math.abs(br.x - 100) < 1e-4 && Math.abs(br.y - 130) < 1e-4, `BR rotated mismatch: ${JSON.stringify(br)}`);
  assert.ok(Math.abs(tr.x - 120) < 1e-4 && Math.abs(bl.y - 110) < 1e-4);

  // 2. Horizontal shear skewX (+4px) shifts top 2 vertices by +4 while keeping bottom 2 grounded
  const [sTL, sTR, sBL, sBR] = computeTransformedQuadCorners(50, 80, 48, 64, 0, 0.5, 0.5, 4);
  assert.equal(sTL.x, 54);
  assert.equal(sTR.x, 102);
  assert.equal(sBL.x, 50, 'Bottom-left vertex must remain grounded');
  assert.equal(sBR.x, 98, 'Bottom-right vertex must remain grounded');

  // 3. Battle lean states (+2 idle, -2 windup, +4 strike, -3 hurt)
  assert.equal(computeAvatarBattleLean({ isCombat: true, isActing: false, frameIndex: 0 }), 2);
  assert.equal(computeAvatarBattleLean({ isCombat: true, isActing: true, frameIndex: 1 }), -2);
  assert.equal(computeAvatarBattleLean({ isCombat: true, isActing: true, frameIndex: 2 }), 4);
  assert.equal(computeAvatarBattleLean({ isCombat: true, isActing: false, frameIndex: 0, isHurt: true }), -3);
  assert.equal(computeAvatarBattleLean({ isCombat: false, isActing: false, frameIndex: 0 }), 0);

  // 4. COSMETIC_HAND_SOCKETS sit wider & lower than PAPER_DOLL_FRAME_KINEMATICS (away from face)
  assert.equal(COSMETIC_HAND_SOCKETS.length, 4);
  assert.ok(
    COSMETIC_HAND_SOCKETS[0].frontHandX > PAPER_DOLL_FRAME_KINEMATICS[0].frontHandX,
    'Cosmetic frontHandX must sit wider than hero-paperdoll',
  );
  assert.ok(
    COSMETIC_HAND_SOCKETS[0].frontHandY > PAPER_DOLL_FRAME_KINEMATICS[0].frontHandY,
    'Cosmetic frontHandY must sit lower than hero-paperdoll (closer to actual hands, away from face)',
  );
});
