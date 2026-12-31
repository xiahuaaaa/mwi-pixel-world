import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MwiStateMirror,
  extractBattleAllies,
  extractGameCoreState,
  readDomCombatActors,
} from '../src/core/state-mirror.ts';

function mkPlayer(name, hp, maxHp, mp = 1200, maxMp = 1500, extra = {}) {
  return {
    isPlayer: true,
    name,
    combatDetails: {
      name,
      currentHitpoints: hp,
      maxHitpoints: maxHp,
      currentManapoints: mp,
      maxManapoints: maxMp,
    },
    ...extra,
  };
}

function makeMockSvgUse(href) {
  return {
    getAttribute(attr) {
      return attr === 'href' || attr === 'xlink:href' ? href : null;
    },
  };
}

function makeMockUnitCard({ name, hp, maxHp, mp, maxMp, cast, svgHrefs = [] }) {
  const hpEl = { textContent: `${hp} / ${maxHp}`, getAttribute: () => null };
  const mpEl = { textContent: `${mp} / ${maxMp}`, getAttribute: () => null };
  const nameEl = { textContent: name, getAttribute: () => null };
  const castEl = cast ? { textContent: cast, getAttribute: () => null } : null;
  const svgUses = svgHrefs.map(makeMockSvgUse);

  return {
    getAttribute(attr) {
      if (attr === 'data-mwi-unit-name') return name;
      return null;
    },
    querySelector(sel) {
      if (sel.includes('CombatUnit_name')) return nameEl;
      if (sel.includes('CombatUnit_hp') || sel.includes('hitpoints')) return hpEl;
      if (sel.includes('CombatUnit_mp') || sel.includes('manapoints')) return mpEl;
      if (sel.includes('CombatUnit_cast') || sel.includes('ability')) return castEl;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'svg use') return svgUses;
      return [];
    },
  };
}

test('v0.16.2 Gate 1: extractBattleAllies(state, false) prioritizes party players[] over stale labyrinthBattlePlayers; preferLabyrinth=true still prioritizes labyrinthBattlePlayers', () => {
  const staleLabSingle = [mkPlayer('adiudiu', 1800, 2781)];
  const partyThree = [
    mkPlayer('adiudiu', 2500, 2781),
    mkPlayer('erdols', 2410, 2600),
    mkPlayer('ShrimpPaste', 2190, 2400),
  ];

  // Default / non-labyrinth combat: 3-player party wins over stale 1-player labyrinthBattlePlayers
  const nonLabState = {
    labyrinthBattlePlayers: staleLabSingle,
    players: partyThree,
    labyrinthBattlePlayer: mkPlayer('adiudiu', 1500, 2781),
    combatUnit: mkPlayer('adiudiu', 2781, 2781),
  };
  const nonLabAllies = extractBattleAllies(nonLabState, false);
  assert.equal(nonLabAllies.length, 3);
  assert.deepEqual(
    nonLabAllies.map((a) => a.name),
    ['adiudiu', 'erdols', 'ShrimpPaste'],
  );
  assert.equal(nonLabAllies[0].hp, 2500);

  // Default omitted parameter behaves identically to preferLabyrinth=false
  const defaultAllies = extractBattleAllies(nonLabState);
  assert.equal(defaultAllies.length, 3);

  // extractGameCoreState uses non-labyrinth priority so all 3 party members survive stale labyrinthBattlePlayers
  const snap = extractGameCoreState(nonLabState);
  assert.equal(snap?.allies?.length, 3);
  assert.deepEqual(
    snap?.allies?.map((a) => a.name),
    ['adiudiu', 'erdols', 'ShrimpPaste'],
  );

  // Labyrinth mode: preferLabyrinth=true still prioritizes labyrinthBattlePlayers
  const labAllies = extractBattleAllies(nonLabState, true);
  assert.equal(labAllies.length, 1);
  assert.equal(labAllies[0].name, 'adiudiu');
  assert.equal(labAllies[0].hp, 1800);

  // battlePlayers / partyPlayers fallbacks when players[] is absent
  const fromBattlePlayers = extractBattleAllies({
    labyrinthBattlePlayers: staleLabSingle,
    battlePlayers: partyThree,
  });
  assert.equal(fromBattlePlayers.length, 3);

  const fromPartyPlayers = extractBattleAllies({
    labyrinthBattlePlayers: staleLabSingle,
    partyPlayers: partyThree,
  });
  assert.equal(fromPartyPlayers.length, 3);

  // Single-player non-labyrinth priority: combatUnitInBattle / combatPlayer beat stale labyrinthBattlePlayer
  const singleNonLab = extractBattleAllies({
    labyrinthBattlePlayer: mkPlayer('adiudiu', 1500, 2781),
    combatUnitInBattle: mkPlayer('adiudiu', 2600, 2781),
    combatPlayer: mkPlayer('adiudiu', 2200, 2781),
  });
  assert.equal(singleNonLab.length, 1);
  assert.equal(singleNonLab[0].hp, 2600);

  const singleLab = extractBattleAllies(
    {
      labyrinthBattlePlayer: mkPlayer('adiudiu', 1500, 2781),
      combatUnitInBattle: mkPlayer('adiudiu', 2600, 2781),
    },
    true,
  );
  assert.equal(singleLab.length, 1);
  assert.equal(singleLab[0].hp, 1500);
});

test('v0.16.2 Gate 2: MwiStateMirror.pollOnce() preserves all 3 DOM party allies when Fiber yields 1 static combatUnit without duplicating adiudiu', () => {
  const prevDoc = globalThis.document;
  try {
    const allyCards = [
      makeMockUnitCard({
        name: 'adiudiu',
        hp: 2510,
        maxHp: 2781,
        mp: 1800,
        maxMp: 2029,
        cast: 'Fireball',
        svgHrefs: [
          '/static/media/avatars_sprite.abc123.svg#frog_1',
          '/static/media/avatar_outfits_sprite.def456.svg#siren_dress',
        ],
      }),
      makeMockUnitCard({
        name: 'erdols',
        hp: 2410,
        maxHp: 2600,
        mp: 1400,
        maxMp: 1600,
        cast: 'Frost Surge',
        svgHrefs: [
          '/static/media/avatars_sprite.abc123.svg#santa',
          '/static/media/avatar_outfits_sprite.def456.svg#cow_onesie',
        ],
      }),
      makeMockUnitCard({
        name: 'ShrimpPaste',
        hp: 2190,
        maxHp: 2400,
        mp: 1200,
        maxMp: 1500,
        cast: 'Heal',
        svgHrefs: [
          '/static/media/avatars_sprite.abc123.svg#reindeer',
          '/static/media/avatar_outfits_sprite.def456.svg#tshirt_default',
        ],
      }),
    ];

    const enemyCards = [
      makeMockUnitCard({ name: 'Evergreen Dragon', hp: 8200, maxHp: 10000, mp: 500, maxMp: 500 }),
      makeMockUnitCard({ name: 'Evergreen Dragon', hp: 9100, maxHp: 10000, mp: 500, maxMp: 500 }),
      makeMockUnitCard({ name: 'Evergreen Dragon', hp: 9800, maxHp: 10000, mp: 500, maxMp: 500 }),
    ];

    const playersArea = {
      querySelectorAll(sel) {
        return sel.includes('CombatUnit_combatUnit') ? allyCards : [];
      },
      querySelector: () => null,
    };
    const monstersArea = {
      querySelectorAll(sel) {
        return sel.includes('CombatUnit_combatUnit') ? enemyCards : [];
      },
      querySelector: () => null,
    };

    // React Fiber root with only 1 static combatUnit (adiudiu) and 3 Evergreen Dragons
    const fakeRootEl = {
      _reactRootContainer: {
        current: {
          stateNode: null,
          child: {
            stateNode: {
              state: {
                characterActions: [{ actionHrid: '/actions/combat/dragon_planet' }],
                character: { name: 'adiudiu' },
                combatUnit: mkPlayer('adiudiu', 2781, 2781),
                monsters: [
                  { hrid: '/monsters/evergreen_dragon', name: 'Evergreen Dragon', combatDetails: { currentHitpoints: 8200, maxHitpoints: 10000 } },
                  { hrid: '/monsters/evergreen_dragon', name: 'Evergreen Dragon', combatDetails: { currentHitpoints: 9100, maxHitpoints: 10000 } },
                  { hrid: '/monsters/evergreen_dragon', name: 'Evergreen Dragon', combatDetails: { currentHitpoints: 9800, maxHitpoints: 10000 } },
                ],
              },
            },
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
        if (sel === '#root') return fakeRootEl;
        if (sel.includes('playersArea')) return playersArea;
        if (sel.includes('monstersArea')) return monstersArea;
        return null;
      },
      querySelectorAll() {
        return [];
      },
    };

    globalThis.document = mockDoc;
    const mirror = new MwiStateMirror({ root: mockDoc });
    const state = mirror.pollOnce();

    assert.equal(state.zone, 'combat');
    assert.equal(state.combat.enemies.length, 3);
    assert.equal(state.combat.allies.length, 3);
    assert.deepEqual(
      state.combat.allies.map((a) => a.name),
      ['adiudiu', 'erdols', 'ShrimpPaste'],
    );
    // adiudiu was matched (not duplicated), updated with live DOM HP, and backfilled with cosmetic avatar/outfit
    assert.equal(state.combat.allies[0].hp, 2510);
    assert.equal(state.combat.allies[0].avatarHrid, '/avatars/frog_1');
    assert.equal(state.combat.allies[0].avatarOutfitHrid, '/avatar_outfits/siren_dress');
    // Unmatched DOM teammates erdols & ShrimpPaste preserved with their cosmetic outfits
    assert.equal(state.combat.allies[1].avatarHrid, '/avatars/santa');
    assert.equal(state.combat.allies[1].avatarOutfitHrid, '/avatar_outfits/cow_onesie');
    assert.equal(state.combat.allies[2].avatarHrid, '/avatars/reindeer');
    assert.equal(state.combat.allies[2].avatarOutfitHrid, '/avatar_outfits/tshirt_default');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.16.2 Gate 3: readDomCombatActors extracts teammate avatarHrid & avatarOutfitHrid from unit card <svg><use>', () => {
  const allyCards = [
    makeMockUnitCard({
      name: 'erdols',
      hp: 2400,
      maxHp: 2600,
      mp: 1400,
      maxMp: 1600,
      svgHrefs: [
        '/static/media/avatars_sprite.987654.svg#frog_1',
        '/static/media/avatar_outfits_sprite.112233.svg#mermaid_dress',
      ],
    }),
    makeMockUnitCard({
      name: 'ShrimpPaste',
      hp: 2200,
      maxHp: 2400,
      mp: 1200,
      maxMp: 1500,
      svgHrefs: ['/static/media/avatars_sprite.987654.svg#shrimp'],
    }),
  ];
  const enemyCards = [
    makeMockUnitCard({
      name: 'Evergreen Dragon',
      hp: 9000,
      maxHp: 10000,
      mp: 500,
      maxMp: 500,
      svgHrefs: ['/static/media/avatars_sprite.987654.svg#should_ignore_enemy'],
    }),
  ];

  const mockRoot = {
    querySelector(sel) {
      if (sel.includes('playersArea')) {
        return {
          querySelectorAll: (s) => (s.includes('CombatUnit_combatUnit') ? allyCards : []),
          querySelector: () => null,
        };
      }
      if (sel.includes('monstersArea')) {
        return {
          querySelectorAll: (s) => (s.includes('CombatUnit_combatUnit') ? enemyCards : []),
          querySelector: () => null,
        };
      }
      return null;
    },
    querySelectorAll: () => [],
  };

  const allies = readDomCombatActors(
    ['[class*="BattlePanel_playersArea"]'],
    true,
    'dragon_planet',
    'celestial',
    mockRoot,
  );
  assert.equal(allies.length, 2);
  assert.equal(allies[0].name, 'erdols');
  assert.equal(allies[0].avatarHrid, '/avatars/frog_1');
  assert.equal(allies[0].avatarOutfitHrid, '/avatar_outfits/mermaid_dress');
  assert.equal(allies[1].name, 'ShrimpPaste');
  assert.equal(allies[1].avatarHrid, '/avatars/shrimp');
  assert.equal(allies[1].avatarOutfitHrid, undefined);

  // Enemies do not get player avatar/outfit HRIDs attached
  const enemies = readDomCombatActors(
    ['[class*="BattlePanel_monstersArea"]'],
    false,
    'dragon_planet',
    'novice',
    mockRoot,
  );
  assert.equal(enemies.length, 1);
  assert.equal(enemies[0].avatarHrid, undefined);
  assert.equal(enemies[0].avatarOutfitHrid, undefined);
});
