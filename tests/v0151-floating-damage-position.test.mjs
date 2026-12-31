import test from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_MIRROR_STATE } from '../src/core/state-mirror.ts';
import {
  BossArenaScene,
  buildActorUiExclusionBoxes,
  computeFormationSlots,
  resolveFloatingTextPosition,
} from '../src/scenes/boss-arena.ts';

function makeActor(overrides) {
  return {
    id: 'ally_0',
    name: 'Hero',
    isAlly: true,
    hp: 2000,
    maxHp: 2000,
    mp: 400,
    maxMp: 400,
    alive: true,
    combatStyle: 'slash',
    weaponTier: 'celestial',
    monsterId: null,
    castingAbilityName: null,
    castProgress: 0,
    castSeq: 0,
    ...overrides,
  };
}

function makeRecordingBatcher() {
  const sprites = [];
  return {
    sprites,
    bindAtlas() {},
    getActiveAtlas() {
      return null;
    },
    getActiveTexture() {
      return null;
    },
    drawRect() {},
    drawArenaShaderFx() {},
    drawSprite(opts) {
      sprites.push(opts);
    },
    flushAlpha() {},
    flushAdditive() {},
  };
}

test('v0.15.1 Gate 1: resolveFloatingTextPosition places damage, heal & CRIT numbers inside the Banner-visible safe band (118 <= y <= 194)', () => {
  const allySlots = computeFormationSlots(3, 'ally');
  const enemySlots = computeFormationSlots(3, 'enemy');
  const exclusionBoxes = buildActorUiExclusionBoxes(allySlots, enemySlots);

  const cases = [
    { label: 'damage default', text: '-410', scale: 1, preferX: 238, preferY: 152 },
    { label: 'crit default', text: 'CRIT 1420!', scale: 1.25, preferX: 238, preferY: 152 },
    { label: 'heal', text: '+320', scale: 1, preferX: allySlots[0].x, preferY: allySlots[0].y - 34 },
    { label: 'legacy high preferY=40', text: '-250', scale: 1, preferX: 238, preferY: 40 },
    { label: 'legacy high preferY=88', text: 'CRIT 999!', scale: 1.25, preferX: 238, preferY: 88 },
    { label: 'too low preferY=240', text: '-180', scale: 1, preferX: 238, preferY: 240 },
  ];

  for (const tc of cases) {
    const pos = resolveFloatingTextPosition({
      text: tc.text,
      scale: tc.scale,
      preferX: tc.preferX,
      preferY: tc.preferY,
      exclusionBoxes,
      existing: [],
    });
    assert.ok(
      pos.y >= 118 && pos.y <= 194,
      `[${tc.label}] expected y in [118, 194], got y=${pos.y}`,
    );
    assert.ok(
      pos.y >= 124 && pos.y <= 192,
      `[${tc.label}] expected first-choice preferY clamp in [124, 192], got y=${pos.y}`,
    );
  }
});

test('v0.15.1 Gate 2: Multiple simultaneous floating numbers stack within [118, 194] without drifting above y=118', () => {
  const allySlots = computeFormationSlots(3, 'ally');
  const enemySlots = computeFormationSlots(3, 'enemy');
  const exclusionBoxes = buildActorUiExclusionBoxes(allySlots, enemySlots);

  const placed = [];
  const texts = [
    'CRIT 1420!',
    '-640',
    '+280',
    'CRIT 985!',
    '-512',
    '-430',
    '+190',
    '-775',
    'CRIT 1120!',
    '-310',
    '-290',
    '+415',
  ];

  for (const text of texts) {
    const scale = text.startsWith('CRIT') ? 1.25 : 1;
    const pos = resolveFloatingTextPosition({
      text,
      scale,
      preferX: 238,
      preferY: 152,
      exclusionBoxes,
      existing: placed,
    });
    assert.ok(
      pos.y >= 118 && pos.y <= 194,
      `Simultaneous popup "${text}" (#${placed.length + 1}) placed out of safe band at y=${pos.y}`,
    );
    placed.push({ text, x: pos.x, y: pos.y, scale });
  }

  // Also verify live BossArenaScene burst + upward drift + bannerMode render clamp
  const scene = new BossArenaScene();
  const allies = [
    makeActor({ id: 'ally_0', name: 'Knight', combatStyle: 'slash' }),
    makeActor({ id: 'ally_1', name: 'Healer', combatStyle: 'water' }),
  ];
  const enemies = [
    makeActor({ id: 'enemy_0', name: 'Dragon', isAlly: false, monsterId: 'ancient_dragon', combatStyle: 'fire' }),
  ];

  const now = Date.now();
  scene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      allies,
      enemies,
      actionEvents: [
        {
          id: 1,
          actorId: 'ally_0',
          targetId: 'enemy_0',
          isAlly: true,
          abilityName: 'auto_attack',
          combatStyle: 'slash',
          kind: 'damage',
          amount: 520,
          isCrit: false,
          timestamp: now,
        },
        {
          id: 2,
          actorId: 'ally_0',
          targetId: 'enemy_0',
          isAlly: true,
          abilityName: 'cleave',
          combatStyle: 'slash',
          kind: 'crit',
          amount: 1480,
          isCrit: true,
          timestamp: now,
        },
        {
          id: 3,
          actorId: 'ally_1',
          targetId: 'ally_0',
          isAlly: true,
          abilityName: 'heal',
          combatStyle: 'water',
          kind: 'heal',
          amount: 360,
          isCrit: false,
          timestamp: now,
        },
      ],
    },
  });

  const spawned = scene.getFloatingNumbers();
  assert.equal(spawned.length, 3, 'Expected damage, CRIT, and heal floating numbers');
  for (const f of spawned) {
    assert.ok(f.y >= 118 && f.y <= 194, `Spawned "${f.text}" out of safe band: y=${f.y}`);
    assert.ok(
      f.vy >= -12 && f.vy <= -10,
      `Expected gentler upward drift vy in [-12, -10] for "${f.text}", got vy=${f.vy}`,
    );
  }

  // Advance simulation ~0.5s (30 frames @ 60fps) and verify no number drifts above y=118
  for (let i = 0; i < 30; i++) {
    scene.update(1 / 60, INITIAL_MIRROR_STATE);
  }
  for (const f of scene.getFloatingNumbers()) {
    assert.ok(f.y >= 118, `Floating number "${f.text}" drifted above y=118: y=${f.y}`);
  }

  // Verify bannerMode render clamps even an extreme drifted glyph to [118, 194]
  const activeFloats = scene.getFloatingNumbers();
  assert.ok(activeFloats.length > 0);
  const mutableFirst = activeFloats[0];
  mutableFirst.y = 90;

  const batcher = makeRecordingBatcher();
  scene.render(batcher, null, INITIAL_MIRROR_STATE, null, null, { bannerMode: true });
  const glyphSprites = batcher.sprites.filter(
    (s) => typeof s.frame === 'string' && s.frame.startsWith('glyph_'),
  );
  assert.ok(glyphSprites.length > 0, 'Expected floating damage glyphs to be rendered');
  for (const g of glyphSprites) {
    assert.ok(
      g.y >= 118 && g.y <= 194,
      `Banner-mode rendered glyph "${g.frame}" must be clamped to [118, 194], got y=${g.y}`,
    );
  }
});

test('v0.15.1 Gate 3: Fallback applyCombatEvent player & enemy damage spawn inside the Banner-visible safe band', () => {
  const scene = new BossArenaScene();
  const now = Date.now();
  scene.onStateUpdate({
    ...INITIAL_MIRROR_STATE,
    zone: 'combat',
    combat: {
      ...INITIAL_MIRROR_STATE.combat,
      swingSeq: 2,
      events: [
        {
          id: 101,
          source: 'player',
          amount: 840,
          isCrit: true,
          isAoE: false,
          timestamp: now,
        },
        {
          id: 102,
          source: 'enemy',
          amount: 215,
          isCrit: false,
          isAoE: false,
          timestamp: now,
        },
      ],
    },
  });

  const floats = scene.getFloatingNumbers();
  assert.equal(floats.length, 2);
  for (const f of floats) {
    assert.ok(
      f.y >= 118 && f.y <= 194,
      `Fallback combat event "${f.text}" out of safe band: y=${f.y}`,
    );
  }
});
