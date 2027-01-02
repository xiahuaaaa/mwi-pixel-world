import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MwiStateMirror,
  extractGameCoreState,
  scoreBattleProps,
} from '../src/core/state-mirror.ts';

test('v0.28.1 Gate 1: extractGameCoreState extracts all enemies from battleMonsters when monsters is absent or empty []', () => {
  const battlePlayers = [
    {
      character: { name: 'TankOne' },
      combatDetails: { currentHitpoints: 3100, maxHitpoints: 3500, currentManapoints: 420, maxManapoints: 500 },
      attackAttemptCounter: 14,
      damageSplatCounter: 6,
    },
    {
      character: { name: 'HealerTwo' },
      combatDetails: { currentHitpoints: 2400, maxHitpoints: 2600, currentManapoints: 880, maxManapoints: 1200 },
      attackAttemptCounter: 11,
      damageSplatCounter: 2,
    },
  ];
  const battleMonsters = [
    {
      hrid: '/monsters/enchanted_bishop',
      name: 'Enchanted Bishop',
      combatDetails: {
        name: 'Enchanted Bishop',
        currentHitpoints: 4320,
        maxHitpoints: 8000,
        currentManapoints: 150,
        maxManapoints: 300,
      },
      attackAttemptCounter: 9,
      damageSplatCounter: 12,
      criticalDamageSplatCounter: 3,
    },
    {
      hrid: '/monsters/enchanted_rook',
      name: 'Enchanted Rook',
      combatDetails: {
        name: 'Enchanted Rook',
        currentHitpoints: 6150,
        maxHitpoints: 9500,
        currentManapoints: 90,
        maxManapoints: 200,
      },
      attackAttemptCounter: 7,
      damageSplatCounter: 8,
      criticalDamageSplatCounter: 1,
    },
    {
      hrid: '/monsters/enchanted_knight',
      name: 'Enchanted Knight',
      combatDetails: {
        name: 'Enchanted Knight',
        currentHitpoints: 0,
        maxHitpoints: 7200,
        currentManapoints: 0,
        maxManapoints: 180,
      },
      attackAttemptCounter: 5,
      damageSplatCounter: 19,
      criticalDamageSplatCounter: 4,
    },
  ];

  // Case A: monsters is absent, battleMonsters is populated
  const snapAbsent = extractGameCoreState({
    characterActions: [{ actionHrid: '/actions/combat/enchanted_fortress' }],
    battlePlayers,
    battleMonsters,
  });
  assert.ok(snapAbsent, 'Must extract FiberSnapshot when battleMonsters is present');
  assert.equal(snapAbsent.allies?.length, 2);
  assert.equal(snapAbsent.enemies?.length, 3);
  assert.equal(snapAbsent.enemies[0].monsterId, 'enchanted_bishop');
  assert.equal(snapAbsent.enemies[0].hp, 4320);
  assert.equal(snapAbsent.enemies[0].maxHp, 8000);
  assert.equal(snapAbsent.enemies[0].mp, 150);
  assert.equal(snapAbsent.enemies[0].maxMp, 300);
  assert.equal(snapAbsent.enemies[0].attackAttemptCounter, 9);
  assert.equal(snapAbsent.enemies[0].damageSplatCounter, 12);
  assert.equal(snapAbsent.enemies[0].criticalDamageSplatCounter, 3);
  assert.equal(snapAbsent.enemies[1].monsterId, 'enchanted_rook');
  assert.equal(snapAbsent.enemies[1].hp, 6150);
  assert.equal(snapAbsent.enemies[1].maxHp, 9500);
  assert.equal(snapAbsent.enemies[2].monsterId, 'enchanted_knight');
  assert.equal(snapAbsent.enemies[2].hp, 0);
  assert.equal(snapAbsent.enemies[2].alive, false);

  // Case B: monsters is empty [], must NOT short-circuit battleMonsters fallback
  const snapEmptyMonsters = extractGameCoreState({
    characterActions: [{ actionHrid: '/actions/combat/enchanted_fortress' }],
    monsters: [],
    battlePlayers,
    battleMonsters,
  });
  assert.ok(snapEmptyMonsters, 'Must extract FiberSnapshot when monsters is [] and battleMonsters is non-empty');
  assert.equal(snapEmptyMonsters.enemies?.length, 3);
  assert.equal(snapEmptyMonsters.enemies[0].monsterId, 'enchanted_bishop');
  assert.equal(snapEmptyMonsters.enemies[1].monsterId, 'enchanted_rook');
  assert.equal(snapEmptyMonsters.enemies[2].monsterId, 'enchanted_knight');
});

test('v0.28.1 Gate 2: scoreBattleProps scores { battlePlayers, battleMonsters } positively', () => {
  const score = scoreBattleProps({
    battlePlayers: [
      { attackAttemptCounter: 5, damageSplatCounter: 2 },
      { attackAttemptCounter: 3, damageSplatCounter: 1 },
    ],
    battleMonsters: [
      { attackAttemptCounter: 4, damageSplatCounter: 6, criticalDamageSplatCounter: 1 },
      { attackAttemptCounter: 2, damageSplatCounter: 3 },
    ],
  });
  // 2 players + 2 monsters + (5+2) + (3+1) + (4+6+1) + (2+3) = 4 + 27 = 31
  assert.equal(score, 31);
  assert.ok(score > 0);

  // Empty monsters: [] should not shadow populated battleMonsters
  const scoreWithEmptyShadow = scoreBattleProps({
    players: [],
    monsters: [],
    battlePlayers: [{ attackAttemptCounter: 1 }],
    battleMonsters: [{ damageSplatCounter: 2 }],
  });
  assert.equal(scoreWithEmptyShadow, 5);

  // Both empty must still return -1
  assert.equal(scoreBattleProps({ battlePlayers: [], battleMonsters: [] }), -1);
});

test('v0.28.1 Gate 3: MwiStateMirror off-panel (no <BattlePanel> in DOM) keeps all 5 allies and 2 live battleMonsters with exact HP', () => {
  const prevDoc = globalThis.document;
  try {
    const fiberState = {
      characterActions: [{ actionHrid: '/actions/combat/enchanted_fortress' }],
      character: { name: 'HeroOne' },
      monsters: [],
      battlePlayers: [
        { character: { name: 'HeroOne' }, combatDetails: { currentHitpoints: 2800, maxHitpoints: 3000 } },
        { character: { name: 'HeroTwo' }, combatDetails: { currentHitpoints: 2500, maxHitpoints: 2900 } },
        { character: { name: 'HeroThree' }, combatDetails: { currentHitpoints: 2200, maxHitpoints: 2600 } },
        { character: { name: 'HeroFour' }, combatDetails: { currentHitpoints: 2400, maxHitpoints: 2700 } },
        { character: { name: 'HeroFive' }, combatDetails: { currentHitpoints: 2100, maxHitpoints: 2500 } },
      ],
      battleMonsters: [
        {
          hrid: '/monsters/enchanted_bishop',
          name: 'Enchanted Bishop',
          combatDetails: {
            name: 'Enchanted Bishop',
            currentHitpoints: 3450,
            maxHitpoints: 8000,
            currentManapoints: 120,
            maxManapoints: 300,
          },
          attackAttemptCounter: 10,
          damageSplatCounter: 15,
        },
        {
          hrid: '/monsters/enchanted_rook',
          name: 'Enchanted Rook',
          combatDetails: {
            name: 'Enchanted Rook',
            currentHitpoints: 5120,
            maxHitpoints: 9200,
            currentManapoints: 80,
            maxManapoints: 200,
          },
          attackAttemptCounter: 8,
          damageSplatCounter: 11,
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

    // Simulate Tailoring/Market tab: NO <BattlePanel>, NO .battleMonstersArea, NO .battlePlayersArea in DOM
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
    assert.equal(state.combat.combatZoneId, 'enchanted_fortress');
    assert.equal(state.combat.allies.length, 5, 'Must keep all 5 battlePlayers off-panel');
    assert.equal(state.combat.enemies.length, 2, 'Must keep both battleMonsters off-panel (no 1-monster fallback)');
    assert.equal(state.combat.enemies[0].monsterId, 'enchanted_bishop');
    assert.equal(state.combat.enemies[0].hp, 3450);
    assert.equal(state.combat.enemies[0].maxHp, 8000);
    assert.equal(state.combat.enemies[1].monsterId, 'enchanted_rook');
    assert.equal(state.combat.enemies[1].hp, 5120);
    assert.equal(state.combat.enemies[1].maxHp, 9200);
  } finally {
    globalThis.document = prevDoc;
  }
});
