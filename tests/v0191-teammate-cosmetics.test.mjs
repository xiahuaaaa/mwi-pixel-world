import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVATAR_CELL_H,
  AVATAR_CELL_W,
  AvatarPixelAtlas,
} from '../src/assets/avatar-pixel-atlas.ts';
import {
  INITIAL_MIRROR_STATE,
  MwiStateMirror,
  extractBattleAllies,
} from '../src/core/state-mirror.ts';
import { BossArenaScene } from '../src/scenes/boss-arena.ts';
import { renderPaperDollHero } from '../src/scenes/paper-doll.ts';

test('v0.19.1 Gate 1: extractBattleAllies & MwiStateMirror extract teammate avatarHrid & avatarOutfitHrid from nested players[i].character even with 0 DOM CombatUnit elements', () => {
  const players = [
    {
      character: {
        name: 'adiudiu',
        avatarHrid: '/avatars/frog_1',
        avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
      },
      combatDetails: {
        name: 'adiudiu',
        currentHitpoints: 2650,
        maxHitpoints: 2800,
        currentManapoints: 1200,
        maxManapoints: 1500,
      },
    },
    {
      character: {
        name: 'erdols',
        avatarHrid: '/avatars/santa',
        avatarOutfitHrid: '/avatar_outfits/cow_onesie',
      },
      combatDetails: {
        currentHitpoints: 2400,
        maxHitpoints: 2600,
        currentManapoints: 1100,
        maxManapoints: 1400,
      },
    },
    {
      characterInfo: {
        name: 'ShrimpPaste',
        avatarHrid: '/avatars/reindeer',
        avatarOutfitHrid: '/avatar_outfits/siren_dress',
      },
      combatDetails: {
        currentHitpoints: 2200,
        maxHitpoints: 2500,
        currentManapoints: 950,
        maxManapoints: 1300,
      },
    },
  ];

  // 1. Direct extractBattleAllies check
  const extracted = extractBattleAllies({ players });
  assert.equal(extracted.length, 3);
  assert.deepEqual(
    extracted.map((a) => ({
      name: a.name,
      avatarHrid: a.avatarHrid,
      avatarOutfitHrid: a.avatarOutfitHrid,
    })),
    [
      {
        name: 'adiudiu',
        avatarHrid: '/avatars/frog_1',
        avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
      },
      {
        name: 'erdols',
        avatarHrid: '/avatars/santa',
        avatarOutfitHrid: '/avatar_outfits/cow_onesie',
      },
      {
        name: 'ShrimpPaste',
        avatarHrid: '/avatars/reindeer',
        avatarOutfitHrid: '/avatar_outfits/siren_dress',
      },
    ],
  );

  // 2. Full MwiStateMirror.pollOnce() with 0 DOM CombatUnit cards (e.g. user navigated away from Combat panel)
  const prevDoc = globalThis.document;
  try {
    const fiberState = {
      characterActions: [{ actionHrid: '/actions/combat/dragon_planet' }],
      character: {
        name: 'adiudiu',
        avatarHrid: '/avatars/frog_1',
        avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
      },
      players,
      monsters: [
        {
          hrid: '/monsters/evergreen_dragon',
          name: 'Evergreen Dragon',
          combatDetails: { currentHitpoints: 8500, maxHitpoints: 10000 },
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
    const state1 = mirror.pollOnce();

    assert.equal(state1.zone, 'combat');
    assert.equal(state1.combat.allies.length, 3);
    assert.equal(state1.combat.allies[0].name, 'adiudiu');
    assert.equal(state1.combat.allies[0].avatarHrid, '/avatars/frog_1');
    assert.equal(state1.combat.allies[0].avatarOutfitHrid, '/avatar_outfits/mermaid_dress');
    assert.equal(state1.combat.allies[1].name, 'erdols');
    assert.equal(state1.combat.allies[1].avatarHrid, '/avatars/santa');
    assert.equal(state1.combat.allies[1].avatarOutfitHrid, '/avatar_outfits/cow_onesie');
    assert.equal(state1.combat.allies[2].name, 'ShrimpPaste');
    assert.equal(state1.combat.allies[2].avatarHrid, '/avatars/reindeer');
    assert.equal(state1.combat.allies[2].avatarOutfitHrid, '/avatar_outfits/siren_dress');

    // 3. Subsequent poll where teammates' character object is omitted & DOM has 0 cards still preserves cached cosmetics
    fiberState.players = [
      { combatDetails: { name: 'adiudiu', currentHitpoints: 2500, maxHitpoints: 2800 } },
      { combatDetails: { name: 'erdols', currentHitpoints: 2300, maxHitpoints: 2600 } },
      { combatDetails: { name: 'ShrimpPaste', currentHitpoints: 2100, maxHitpoints: 2500 } },
    ];
    const state2 = mirror.pollOnce();
    assert.equal(state2.combat.allies.length, 3);
    assert.equal(state2.combat.allies[0].avatarHrid, '/avatars/frog_1');
    assert.equal(state2.combat.allies[0].avatarOutfitHrid, '/avatar_outfits/mermaid_dress');
    assert.equal(state2.combat.allies[1].avatarHrid, '/avatars/santa');
    assert.equal(state2.combat.allies[1].avatarOutfitHrid, '/avatar_outfits/cow_onesie');
    assert.equal(state2.combat.allies[2].avatarHrid, '/avatars/reindeer');
    assert.equal(state2.combat.allies[2].avatarOutfitHrid, '/avatar_outfits/siren_dress');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.19.1 Gate 2: BossArenaScene in appearanceMode="cosmetic" requests and renders cosmetic paper-doll for ALL 3 allies (including outfit-only & avatar-only)', () => {
  const avatarAtlas = new AvatarPixelAtlas();
  const dummyRgba = new Uint8ClampedArray(AVATAR_CELL_W * AVATAR_CELL_H * 4);
  const slot0 = avatarAtlas.putCompositeAvatar('/avatars/frog_1', '/avatar_outfits/mermaid_dress', dummyRgba);
  const slot1 = avatarAtlas.putCompositeAvatar('/avatars/santa', '/avatar_outfits/cow_onesie', dummyRgba);
  const slot2 = avatarAtlas.putCompositeAvatar(null, '/avatar_outfits/siren_dress', dummyRgba);
  assert.ok(slot0 && slot1 && slot2, 'All 3 composite slots (including outfit-only) must be cached');

  const requestedCalls = [];
  const origRequestAvatar = avatarAtlas.requestAvatar.bind(avatarAtlas);
  avatarAtlas.requestAvatar = (avatarHrid, outfitHrid) => {
    requestedCalls.push({ avatarHrid: avatarHrid ?? null, outfitHrid: outfitHrid ?? null });
    return origRequestAvatar(avatarHrid, outfitHrid);
  };

  const avatarDraws = [];
  const spriteDraws = [];
  const batcher = {
    getWebGLContext() { return null; },
    getActiveTexture() { return null; },
    bindAtlas() {},
    drawSprite(opts) { spriteDraws.push(opts); },
    drawRect() {},
    drawAvatarSprite(opts) { avatarDraws.push(opts); },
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
    avatarHrid: '/avatars/frog_1',
    avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      allies: [
        {
          id: 'ally_0_adiudiu',
          name: 'adiudiu',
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
          avatarHrid: '/avatars/frog_1',
          avatarOutfitHrid: '/avatar_outfits/mermaid_dress',
        },
        {
          id: 'ally_1_erdols',
          name: 'erdols',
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
          avatarHrid: '/avatars/santa',
          avatarOutfitHrid: '/avatar_outfits/cow_onesie',
        },
        {
          id: 'ally_2_ShrimpPaste',
          name: 'ShrimpPaste',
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
          // Outfit-only teammate: avatarHrid missing, avatarOutfitHrid present
          avatarOutfitHrid: '/avatar_outfits/siren_dress',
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
    appearanceMode: 'cosmetic',
    avatarAtlas,
  });

  assert.equal(requestedCalls.length, 3, 'avatarAtlas.requestAvatar must be called for all 3 allies');
  assert.equal(avatarDraws.length, 3, 'drawAvatarSprite must render cosmetic paper-doll for all 3 allies');
  assert.deepEqual(
    requestedCalls,
    [
      { avatarHrid: '/avatars/frog_1', outfitHrid: '/avatar_outfits/mermaid_dress' },
      { avatarHrid: '/avatars/santa', outfitHrid: '/avatar_outfits/cow_onesie' },
      { avatarHrid: null, outfitHrid: '/avatar_outfits/siren_dress' },
    ],
  );

  // None of the 3 allies should fall back to default class hero sprites
  const fallbackHeroFrames = spriteDraws.filter((s) =>
    /^(?:player_body|hero_magic|hero_ranged|hero_smash|hero_stab)_/.test(s.frame ?? ''),
  );
  assert.equal(fallbackHeroFrames.length, 0, 'No ally should fall back to default class sprite when cosmetic slot is ready');

  // Direct renderPaperDollHero check for outfit-only with null equipment
  const outfitOnlyDraws = [];
  const drewOutfitOnly = renderPaperDollHero(
    {
      drawAvatarSprite(o) { outfitOnlyDraws.push(o); },
      drawRect() {},
    },
    {
      x: 120,
      y: 190,
      elapsed: 0.5,
      equipment: null,
      itemAtlas: null,
      appearanceMode: 'cosmetic',
      avatarAtlas,
      avatarHrid: null,
      avatarOutfitHrid: '/avatar_outfits/siren_dress',
    },
  );
  assert.equal(drewOutfitOnly, true);
  assert.equal(outfitOnlyDraws.length, 1);
});
