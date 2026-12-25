import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTION_ANIMATION_MAP,
  FloatingTextManager,
  PLAZA_HUB,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  ZONE_ANCHORS,
  ZONE_BUILDINGS,
  ZONE_HITBOXES,
  computePathFromPoint,
  computeZonePath,
  getActionAnimation,
  hitTestZone,
  stepAlongPath,
} from '../src/world/pathfinding.ts';
import { ISLAND_ZONES, ZONE_MAP, getZoneLabel } from '../src/world/types.ts';

const ALL_ZONES = [
  'milking',
  'foraging',
  'woodcutting',
  'cheesesmithing',
  'crafting',
  'tailoring',
  'cooking',
  'brewing',
  'alchemy',
  'enhancing',
  'labyrinth',
  'combat',
  'market',
  'idle',
];

test('virtual resolution: crisp 640x360 (exact 3x at 1080p, 4x at 1440p)', () => {
  assert.equal(VIRTUAL_WIDTH, 640);
  assert.equal(VIRTUAL_HEIGHT, 360);
});

test('computeZonePath: routes cleanly across all 14x14 zone pairs via plaza hub', () => {
  for (const from of ALL_ZONES) {
    for (const to of ALL_ZONES) {
      const path = computeZonePath(from, to);
      assert.ok(path.length >= 1, `Expected non-empty path from ${from} to ${to}`);

      const last = path[path.length - 1];
      assert.deepEqual(last, ZONE_ANCHORS[to], `Path must end at ${to} anchor`);

      if (from === to) {
        assert.equal(path.length, 1);
      } else {
        assert.deepEqual(path[0], ZONE_ANCHORS[from], `Path must start at ${from} anchor`);
        if (from !== 'idle' && to !== 'idle') {
          const passesHub = path.some(
            (pt) => pt.x === PLAZA_HUB.x && pt.y === PLAZA_HUB.y,
          );
          assert.equal(
            passesHub,
            true,
            `Cross-zone path ${from} -> ${to} should route through PLAZA_HUB`,
          );
        }
      }

      for (const pt of path) {
        assert.ok(
          Number.isInteger(pt.x) && Number.isInteger(pt.y),
          `Waypoint (${pt.x}, ${pt.y}) must use integer pixel coordinates`,
        );
        assert.ok(
          pt.x >= 0 && pt.x <= VIRTUAL_WIDTH && pt.y >= 0 && pt.y <= VIRTUAL_HEIGHT,
          `Waypoint (${pt.x}, ${pt.y}) must stay within ${VIRTUAL_WIDTH}x${VIRTUAL_HEIGHT}`,
        );
      }
    }
  }
});

test('stepAlongPath & computePathFromPoint: walks smoothly across 640x360 island and sets facing', () => {
  const path = computePathFromPoint(ZONE_ANCHORS.milking, 'milking', 'combat');
  assert.ok(path.length >= 2);

  let pos = { ...ZONE_ANCHORS.milking };
  let remaining = path;
  let facing = 'left';
  let steps = 0;

  while (remaining.length > 0 && steps < 120) {
    const res = stepAlongPath(pos, remaining, 7.5, facing);
    pos = res.pos;
    remaining = res.remaining;
    facing = res.facing;
    steps += 1;
    if (res.arrived) {
      assert.equal(remaining.length, 0);
      break;
    }
  }

  assert.ok(steps > 5 && steps < 120, `Expected smooth multi-tick walk, got ${steps} steps`);
  assert.deepEqual(
    { x: Math.round(pos.x), y: Math.round(pos.y) },
    ZONE_ANCHORS.combat,
  );
  assert.equal(facing, 'right');
});

test('640x360 coordinate & hitbox integrity: all 13 stations in bounds, non-overlapping, accurate hitTestZone', () => {
  assert.equal(ISLAND_ZONES.length, 13);
  assert.equal(ZONE_HITBOXES.length, 13);

  for (const zone of ALL_ZONES) {
    const meta = ZONE_MAP[zone];
    assert.ok(meta, `Missing ZONE_MAP entry for ${zone}`);
    assert.ok(meta.nx > 0 && meta.nx < 1, `Normalized nx out of bounds for ${zone}`);
    assert.ok(meta.ny > 0 && meta.ny < 1, `Normalized ny out of bounds for ${zone}`);
    assert.ok(getZoneLabel(zone).includes(meta.labelCn));

    const b = ZONE_BUILDINGS[zone];
    const a = ZONE_ANCHORS[zone];
    assert.ok(b.x >= 0 && b.x <= VIRTUAL_WIDTH && b.y >= 0 && b.y <= VIRTUAL_HEIGHT);
    assert.ok(a.x >= 0 && a.x <= VIRTUAL_WIDTH && a.y >= 0 && a.y <= VIRTUAL_HEIGHT);
  }

  for (let i = 0; i < ZONE_HITBOXES.length; i++) {
    const boxA = ZONE_HITBOXES[i];
    assert.ok(boxA.x >= 0 && boxA.x + boxA.w <= VIRTUAL_WIDTH);
    assert.ok(boxA.y >= 0 && boxA.y + boxA.h <= VIRTUAL_HEIGHT);

    const cx = boxA.x + Math.floor(boxA.w / 2);
    const cy = boxA.y + Math.floor(boxA.h / 2);
    assert.equal(hitTestZone(cx, cy), boxA.zone);

    for (let j = i + 1; j < ZONE_HITBOXES.length; j++) {
      const boxB = ZONE_HITBOXES[j];
      const overlaps =
        boxA.x < boxB.x + boxB.w &&
        boxA.x + boxA.w > boxB.x &&
        boxA.y < boxB.y + boxB.h &&
        boxA.y + boxA.h > boxB.y;
      assert.equal(
        overlaps,
        false,
        `Zone hitboxes ${boxA.zone} and ${boxB.zone} must not overlap`,
      );
    }
  }

  // Sky corner should not hit any building
  assert.equal(hitTestZone(8, 8), null);
});

test('action-to-animation mapping: all 14 zones have distinct tool/pose animation specs', () => {
  const seenTools = new Set();
  for (const zone of ALL_ZONES) {
    const spec = getActionAnimation(zone);
    assert.equal(spec.zone, zone);
    assert.equal(spec.kind, zone);
    assert.equal(spec, ACTION_ANIMATION_MAP[zone]);
    assert.match(spec.primaryColor, /^#[0-9a-f]{6}$/i);
    assert.match(spec.secondaryColor, /^#[0-9a-f]{6}$/i);
    assert.ok(spec.frameCount >= 2);
    seenTools.add(spec.tool);
  }
  assert.equal(seenTools.size, 14, 'Each of the 14 zones should have its own tool/pose');
});

test('FloatingTextManager: spawn, upward float, expiry pruning, and max cap', () => {
  const mgr = new FloatingTextManager(3);

  assert.equal(mgr.spawn('   ', 100, 100, '#ffffff'), null);
  assert.equal(mgr.getActive().length, 0);

  const item1 = mgr.spawn('+58 Wood XP', 220.4, 130.6, '#5be095', 6, -1);
  assert.ok(item1);
  assert.equal(item1.x, 220);
  assert.equal(item1.y, 131);

  mgr.spawn('+1 Arcane Log', 220, 120, '#ffd166', 8, -0.5);
  mgr.spawn('-246', 530, 180, '#ff6b9d', 4, -1);
  mgr.spawn('CRIT 520!', 534, 174, '#ffd166', 4, -1);

  assert.equal(mgr.getActive().length, 3);
  assert.equal(mgr.getActive()[0].text, '+1 Arcane Log');

  const initialY = mgr.getActive()[0].y;
  for (let i = 0; i < 4; i++) {
    mgr.step();
  }

  assert.equal(mgr.getActive().length, 1);
  assert.equal(mgr.getActive()[0].text, '+1 Arcane Log');
  assert.ok(mgr.getActive()[0].y < initialY);

  for (let i = 0; i < 4; i++) {
    mgr.step();
  }
  assert.equal(mgr.getActive().length, 0);
});
