// The owner's first F9 reports (2026-12-22): the flare missed what the crosshair was on, a creature was stuck in a lamppost, and the results screen
// looked as if unused supplies cost points.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, spawnEnemy, damageEnemy, wakeEnemy } from '../src/engine/world.js';
import { blockedCircle } from '../src/engine/simcore.js';
import { eyeY, STEP } from '../src/engine/defs.js';
import { parseMap } from '../src/engine/mapformat.js';
import { distanceField, navWaypoint, walkableCell } from '../src/engine/nav.js';
import { cellFloor } from '../src/engine/terrain.js';
import { runAction } from '../src/engine/script.js';
import { ENEMIES } from '../src/engine/defs.js';
import { leanRun, rankAdvice, rankFor } from '../src/engine/progress.js';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, shippedMap } from './helpers.js';

const MAP_IDS = fs
  .readdirSync(path.join(ROOT, 'maps'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5));

const cmd = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });

test('a flare from the hip strikes the creature the crosshair is on, standing or strafing, near and far', () => {
  const map = shippedMap('C1E1M01');
  for (const move of [0, 1])
    for (const metres of [4, 8.6, 14, 20]) {
      let hit = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const w = createWorld(map, { seed }),
          p = w.player;
        for (const e of w.enemies) damageEnemy(w, e, 1e5, {});
        Object.assign(p, { x: 34, z: 37, weapon: 'flare' });
        for (let i = 0; i < 25; i++) step(w, cmd({ move: [move * (i % 2 ? 1 : -1), 0] }));
        const e = spawnEnemy(w, 'gaunt', p.x + metres, p.z);
        e.stunT = 9;
        p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z));
        p.pitch = Math.atan2(e.y + ENEMIES.gaunt.height * 0.5 - eyeY(p), metres);
        drainEvents(w);
        step(w, cmd({ fire: true }));
        const before = e.hp;
        for (let i = 0; i < 90 && w.projectiles.length; i++) step(w, cmd());
        if (before - e.hp > 60 || e.state === 'dead') hit++;
      }
      assert.ok(hit >= 19, `${metres} m, ${move ? 'moving' : 'still'}: ${hit} of 20`);
    }
});

test('no creature a trigger calls up, on any map, starts inside a post, a pillar or a pew', () => {
  let seen = 0;
  for (const id of MAP_IDS) {
    const map = shippedMap(id),
      spawns = map.triggers.flatMap((t) => t.do ?? []).filter((a) => a.spawn);
    if (!spawns.length) continue;
    const w = createWorld(map, { seed: 1 }),
      solid = map.props.filter((q) => q.kind !== undefined);
    for (const a of spawns) {
      const n = w.enemies.length;
      runAction(w, a);
      const e = w.enemies[n];
      if (ENEMIES[e.kind].flying || !solid.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 2)) continue;
      w.enemies = w.enemies.slice(0, n).filter(() => false);
      w.enemies.push(e);
      seen++;
      const r = ENEMIES[e.kind].radius;
      assert.ok(
        [
          [0.1, 0],
          [-0.1, 0],
          [0, 0.1],
          [0, -0.1],
        ].some(([x, z]) => !blockedCircle(w, e.x + x, e.z + z, r, e)),
        `${id}: ${e.kind} at ${a.spawn.at} can move`,
      );
    }
  }
  assert.ok(seen > 5, `${seen} spawns beside a prop`);
});

test('supplies never touch the score, and the results screen says what did', () => {
  const end = { time: 229, kills: 29, secrets: 2, items: 4, total: { enemies: 29, secrets: 2, items: 13 } },
    r = rankFor(end, 300);
  assert.deepEqual(rankFor({ ...end, items: 13 }, 300), r);
  assert.equal(r.rank, 'A');
  assert.match(
    rankAdvice(r, 300, (s) => `${s}s`),
    /time.*150s/,
  );
  assert.match(rankAdvice(rankFor({ ...end, secrets: 0 }, 300), 300), /secret/);
  assert.equal(rankAdvice(rankFor({ ...end, time: 100 }, 300), 300), '');
});

test('LEAN: a third of the supplies or less earns the badge, one more does not, and the score never hears of it', () => {
  assert.deepEqual(leanRun({ items: 4, total: { items: 13 } }), { items: 4, total: 13 });
  assert.equal(leanRun({ items: 5, total: { items: 13 } }), null);
  assert.equal(leanRun({ items: 0, total: { items: 2 } }), null, 'a level with nothing to skip proves nothing');
  assert.equal(leanRun({ items: 0, total: {} }), null);
});

// ---- the second round, the same day: "monsters swing WAY slow", "this mob has been stuck on all three playthroughs" ----
test('a creature below a ledge walks round it: the Bellhand of Marrow Quay leaves the side of the cargo dock (it pushed at it for 8 s and slept)', () => {
  const w = createWorld(shippedMap('C1E1M01'), { seed: 1, difficulty: 'hard' }),
    e = w.enemies.find((q) => q.kind === 'bellhand' && q.group === 'yard');
  w.enemies = [e];
  Object.assign(w.player, { x: 9, z: 33, hp: 1e6 });
  Object.assign(e, { x: 60.38, z: 32.72, yaw: -1.47 });
  wakeEnemy(w, e, false, true);
  for (let i = 0; i < 60 * 6; i++) step(w, cmd());
  assert.ok(e.x < 54, 'it got past the dock: ' + e.x.toFixed(1));
});

test('a waypoint is never the top of a ledge a creature cannot climb, on every shipped map with heights', () => {
  let seen = 0;
  for (const f of fs.readdirSync(path.join(ROOT, 'maps'))) {
    const map = shippedMap(f.replace('.json', '')),
      S = map.cell;
    if (map.flat) continue;
    const w = createWorld(map, { seed: 1 }),
      p = w.player;
    for (let cz = 0; cz < map.h; cz += 1)
      for (let cx = 0; cx < map.w; cx += 1) {
        if (!walkableCell(w, cx, cz)) continue;
        const wp = navWaypoint(w, (cx + 0.5) * S, (cz + 0.5) * S, p.x, p.z);
        // (a creature in a pit nobody can climb out of has no way at all: it is not what this is about)
        if (!wp || wp.dist === 0 || distanceField(w, Math.floor(p.x / S), Math.floor(p.z / S))[cz * map.w + cx] < 0) continue;
        seen++;
        const up = cellFloor(w, Math.floor(wp.x / S), Math.floor(wp.z / S)) - cellFloor(w, cx, cz);
        if (up > STEP + 0.26 && !map.sectors.length) assert.fail(`${f} ${cx},${cz}: a step of ${up} m`);
      }
  }
  assert.ok(seen > 10000);
});

/** hits in `secs` on a player who never fires: `move(d, side)` is what they do, changing side every half second to a second and a half */
function hitsOn(kinds, move, { secs = 20, difficulty = 'easy' } = {}) {
  let hits = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const N = 24,
      src = {
        ...{ format: 1, id: 'T2', version: 1, name: 'Yard', doors: [], secrets: [] },
        grid: ['#'.repeat(N), ...Array.from({ length: N - 2 }, () => '#' + '.'.repeat(N - 2) + '#'), '#'.repeat(N)],
        entities: [
          { type: 'player', at: [2, 2], facing: 'east' },
          { type: 'exit', at: [N - 3, 1] },
        ],
      },
      w = createWorld(parseMap(src), { seed, difficulty }),
      p = w.player;
    Object.assign(p, { x: 24, z: 24, hp: 1e6 });
    kinds.forEach((k, i) => {
      const e = spawnEnemy(w, k, 24 + Math.sin(i * 0.9 - 0.9) * 9, 24 - Math.cos(i * 0.9 - 0.9) * 9, 0);
      wakeEnemy(w, e, false, true);
    });
    let side = 1,
      next = 0;
    for (let i = 0; i < secs * 60; i++) {
      const near = w.enemies.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b)),
        turn = Math.atan2(-(near.x - p.x), -(near.z - p.z)) - p.yaw;
      if (i >= next) {
        side = -side;
        next = i + 30 + ((i * 7 + seed * 13) % 55);
      }
      step(w, { ...cmd(), yaw: Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.3, move: move(Math.hypot(near.x - p.x, near.z - p.z), side) });
      hits += drainEvents(w).filter((e) => e.type === 'hurt').length;
    }
  }
  return hits / 8;
}

test('three Tollbearers can hit a player who keeps moving, on Easy, and moving is still worth far more than standing', () => {
  const three = ['tollbearer', 'tollbearer', 'tollbearer'],
    strafe = hitsOn(three, (d, side) => [side, d < 4 ? -0.5 : d > 7 ? 0.6 : 0]),
    stand = hitsOn(three, () => [0, 0]),
    run = hitsOn(three, () => [0, -1], { secs: 3 });
  assert.ok(strafe >= 0.8, 'moving: ' + strafe + ' hits in 20 s (it was 0.2)');
  assert.ok(stand >= strafe * 5, 'standing: ' + stand);
  assert.equal(run, 0, 'running straight away from the start is safe');
});
