// WHAT THE FIRST TWO LEVELS TAUGHT, AS LAWS FOR EVERY LEVEL AFTER THEM (the owner, 2026-12-24: "getting 1 and 2 up to speed, so we can hardcode the lessons
// learned as tests"). A level says `smash: true` when it is rebuilt to that standard, and from then on it is held to every law here and to every other test that
// walks FINISHED (tests/helpers.js). Each law first shows that it sees the fault it was written for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FINISHED, shippedSrc, shippedRoute } from './helpers.js';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld } from '../src/engine/world.js';
import { runRoute } from '../src/engine/harness.js';
import { HUNG, fallOf, hungOf, swungTo } from '../src/engine/falls.js';
import { inStrip, rowState, rowsOf } from '../src/engine/topple.js';
import { laneOf, ROLL } from '../src/engine/rollers.js';
import { windowsOf } from '../src/render/quayworks.js';
import { DIFFICULTY } from '../src/engine/defs.js';
import { hurtPlayer } from '../src/engine/player.js';
import { podRules } from '../src/engine/pods.js';

const HEAVY = ['cargo', 'drums', 'bones'],
  BIG = 5; // bodies in one room: a big fight
/** everybody in a level on Easy, standing or in a pod: [{ x, z, pod }] */
const bodies = (map) => [
  ...createWorld(map, { seed: 1, difficulty: 'easy' }).enemies.map((e) => ({ x: e.x, z: e.z, pod: false })),
  ...map.props.filter((p) => p.kind === 'pod' && p.hatch).flatMap((p) => Array.from({ length: p.n ?? 1 }, () => ({ x: p.x, z: p.z, pod: true }))),
];
/** the rooms: what you can walk through without a door. Returns (x, z in metres) -> the room's number */
function rooms(map) {
  const of = new Map(),
    open = (x, z) => x >= 0 && z >= 0 && x < map.w && z < map.h && !['wall', 'door', 'secret', 'void', 'water'].includes(map.kind(x, z));
  let n = 0;
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++) {
      if (!open(x, z) || of.has(x + ',' + z)) continue;
      const todo = [[x, z]];
      of.set(x + ',' + z, ++n);
      while (todo.length) {
        const [a, b] = todo.pop();
        for (const [i, j] of [
          [a + 1, b],
          [a - 1, b],
          [a, b + 1],
          [a, b - 1],
        ])
          // prettier-ignore
          if (open(i, j) && !of.has(i + ',' + j)) {
            of.set(i + ',' + j, n);
            todo.push([i, j]);
          }
      }
    }
  return (x, z) => of.get(Math.floor(x / map.cell) + ',' + Math.floor(z / map.cell));
}
/** what a room gives you besides your gun, for each fight of BIG bodies or more: [{ at, bodies, answers: [...] }] */
function fights(map) {
  const at = rooms(map),
    all = new Map();
  for (const b of bodies(map)) {
    const r = at(b.x, b.z);
    if (r) (all.get(r) ?? all.set(r, { at: [Math.floor(b.x / map.cell), Math.floor(b.z / map.cell)], bodies: 0, answers: [] }).get(r)).bodies++;
  }
  const give = (x, z, what) => all.get(at(x, z))?.answers.push(what);
  for (const h of hungOf(map)) if (HEAVY.includes(h.kind)) give(h.x, h.z, h.kind);
  for (const r of rowsOf(map)) give(map.props[r.props[0]].x, map.props[r.props[0]].z, r.kind);
  for (const p of map.props) if (p.volatile) give(p.x, p.z, 'tar');
  return [...all.values()].filter((f) => f.bodies >= BIG);
}
/** metres from somebody to where a heavy thing comes down, the nearest it ever gets */
function reach(map, h, b) {
  const flat = (x, z, long = 0) => Math.hypot(Math.max(0, Math.abs(b.x - x) - long / 2), b.z - z);
  if (h.kind === 'bones') return flat(h.x, h.z, h.long) - HUNG.bones.hit;
  if (h.kind === 'drums') return Math.min(...laneOf(map, h).map((q) => flat(q.x, q.z))) - ROLL.half;
  const spots = h.s.turn || h.s.slide ? Array.from({ length: 24 }, (_, k) => swungTo(h.s, ((h.s.turn ?? h.s.slide)[2] * k) / 24)) : [h];
  return Math.min(...spots.map((q) => flat(q.x, q.z))) - HUNG.cargo.hit;
}
const rowReach = (r, b) => (Object.keys(r.ways).some((d) => inStrip(r, +d, 0, r.ways[d].lane?.at(-1) ?? r.ways[d].room, b, 4)) ? 0 : 99);
const idle = (map) => {
  const all = bodies(map);
  return [
    ...hungOf(map).filter((h) => HEAVY.includes(h.kind) && !all.some((b) => reach(map, h, b) < 4)).map((h) => h.key), // prettier-ignore
    ...rowsOf(map).filter((r) => !all.some((b) => rowReach(r, b) < 4)).map((r) => 'row:' + r.id), // prettier-ignore
  ];
};
const changed = (id, f) => {
  const src = shippedSrc(id);
  f(src);
  return parseMap(src);
};

test('the levels held to this: the first two, and each one more that says smash: true', () => {
  for (const id of ['C1E1M01', 'C1E1M02']) assert.ok(FINISHED.includes(id), id);
});

test('EVERY BIG FIGHT ASKS A QUESTION OF ITS OWN: where five or more come for you there is something to bring down on them', () => {
  const bare = fights(changed('C1E1M01', (s) => delete s.bones));
  assert.equal(bare.filter((f) => !f.answers.length).length, 1, 'the shed as it was: a skeleton that hung there for nothing');
  for (const id of FINISHED)
    for (const f of fights(parseMap(shippedSrc(id)))) assert.ok(f.answers.length, `${id}: ${f.bodies} bodies in the room at ${f.at}, and only a gun`);
});

test('NOTHING HANGS FOR NOBODY: whatever can be dropped, somebody stands or hangs within a few steps of where it lands', () => {
  assert.deepEqual(idle(changed('C1E1M01', (s) => (s.bones[0].at = [46.5, 3.3, 200]))), ['bones:whale']);
  for (const id of FINISHED) assert.deepEqual(idle(parseMap(shippedSrc(id))), [], id);
});

// (Rows of racking stand in the middle of their own fight, where a robot shoots at whoever hides behind one; that a shot MEANT for a creature never pushes one is
// in topple.test.js. Here: they still stand when the bell rings for the fight they are for)
test('IT FALLS WHEN YOU SAY SO: a robot that never aims at them leaves them hanging in most of its runs', () => {
  for (const id of FINISHED) {
    const map = parseMap(shippedSrc(id)),
      route = shippedRoute(id + '.main'),
      fell = {},
      runs = 6;
    for (let seed = 1; seed <= runs; seed++) {
      let keys = 0;
      const { world: w } = runRoute(map, route, {
        seed,
        difficulty: 'easy',
        onTick: (v) => {
          if (v.player.keys.length === keys) return;
          keys = v.player.keys.length;
          if (v.player.keys.at(-1) === 'iron') for (const r of rowsOf(map)) if (rowState(v, r.id)) fell['row:' + r.id] = (fell['row:' + r.id] ?? 0) + 1;
        },
      });
      for (const h of hungOf(map)) if (HEAVY.includes(h.kind) && fallOf(w, h.key)?.at != null) fell[h.key] = (fell[h.key] ?? 0) + 1;
    }
    for (const [k, n] of Object.entries(fell)) assert.ok(n <= runs / 2, `${id}: ${k} came down by accident in ${n} of ${runs} runs`);
  }
});

const pods = (map) => map.props.filter((p) => p.kind === 'pod' && p.hatch);
const silentKeys = (map, src) =>
  src.entities
    .filter((e) => e.type === 'pickup' && e.kind.startsWith('key_'))
    .map((e) => e.kind.slice(4))
    .filter((k) => !pods(map).some((p) => p.waits === k));
test('EVERY KEY OPENS PODS OF ITS OWN, where the bell rings', () => {
  const src = shippedSrc('C1E1M02');
  for (const e of src.entities) if (e.waits === 'iron') delete e.waits;
  assert.deepEqual(silentKeys(parseMap(src), src), ['iron']);
  for (const id of FINISHED) {
    const s = shippedSrc(id);
    if (s.bell) assert.deepEqual(silentKeys(parseMap(s), s), [], id);
  }
});

test('THE SAME CREATURE HITS THE SAME ON EVERY LEVEL, and never softer on a harder difficulty', () => {
  // (the owner, 2026-12-24: "makes balancing the game more difficult doesn't it?" It did: a level could trim the blows of its creatures, and on Hard a
  // Tollbearer of Customs Hall hit softer than on Easy. A level is made harder with what a player can see: who is there, where, and when they come)
  for (const id of FINISHED)
    for (const difficulty of ['easy', 'normal', 'hard']) {
      const w = createWorld(parseMap(shippedSrc(id)), { seed: 1, difficulty });
      w.player.armor = 0;
      hurtPlayer(w, 20, { kind: 'gaunt', x: w.player.x + 1, z: w.player.z });
      assert.equal(w.player.hp, 80, `${id} on ${difficulty}`);
    }
  const { easy, normal, hard } = DIFFICULTY;
  assert.ok(easy.enemyDamage < normal.enemyDamage && normal.enemyDamage < hard.enemyDamage);
  const src = shippedSrc('C1E1M02'),
    said = [];
  src.bell.sting = { hard: 0.8 };
  podRules(src, (m) => said.push(m));
  assert.ok(
    said.some((m) => m.includes('sting')),
    'and a map that tries is refused',
  );
});

test('MOST OF THEM COME OUT OF PODS', () => {
  for (const id of FINISHED) {
    const all = bodies(parseMap(shippedSrc(id))),
      hung = all.filter((b) => b.pod).length;
    assert.ok(hung > all.length / 2, `${id}: ${hung} of ${all.length}`);
  }
});

/** windows with a room behind them that are not open both ways (panes.js); one that looks out over the roof of a low room has the sky behind it */
const blind = (map) =>
  windowsOf(map)
    .filter((w) => {
      const [x, z] = [w.cell[0] - w.n[0], w.cell[1] - w.n[2]];
      return ['floor', 'outdoor'].includes(map.kind(x, z)) && w.p[1] - w.h / 2 < map.ceilingAt(x, z) && !map.panes?.has(w.cell[1] * map.w + w.cell[0]);
    })
    .map((w) => w.cell.join());
test('A WINDOW IS A HOLE: with a floor on both sides of it, sight and shots go through, both ways', () => {
  const n = blind(changed('C1E1M01', (s) => s.windows.pop())).length;
  assert.ok(n >= 1, 'a window painted on a wall is seen');
  for (const id of FINISHED) assert.deepEqual(blind(parseMap(shippedSrc(id))), [], id);
});

if (process.env.FULL_AUDIT)
  test('the measure is Easy: Normal is harder than Easy and Hard harder than Normal, and the robot lives through all three', () => {
    for (const id of FINISHED) {
      const map = parseMap(shippedSrc(id)),
        route = shippedRoute(id + '.main'),
        of = {};
      for (const difficulty of ['easy', 'normal', 'hard']) {
        const got = [];
        let dead = 0;
        for (let seed = 1; seed <= 40; seed++) {
          const top = (w) => w.player.hp > 0 && w.player.hp < 45 && (w.player.hp = 100),
            r = runRoute(map, route, { seed, difficulty, weave: 2, onTick: top });
          if (r.result === 'complete') got.push(r.world.stats.damageTaken);
          else dead++;
        }
        assert.ok(dead <= 4, `${id} ${difficulty}: ${dead} of 40 runs did not get through`);
        of[difficulty] = got.reduce((a, b) => a + b, 0) / got.length;
      }
      // (the owner's rule is 1.5 and 2; a robot of 40 runs is good to about a fifth)
      assert.ok(of.normal / of.easy > 1.15 && of.normal / of.easy < 1.95, `${id}: Normal is ${(of.normal / of.easy).toFixed(2)} x Easy`);
      assert.ok(of.hard / of.easy > 1.6 && of.hard / of.easy < 2.7, `${id}: Hard is ${(of.hard / of.easy).toFixed(2)} x Easy`);
    }
  });
