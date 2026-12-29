// THE TIDE THAT TURNS (src/engine/springtide.js, the Ferry Terminal): a gun starts it, a horn says so, and whoever stands on the low floor when it is deep is taken: a
// creature for good, the player to the steps. The winch hurries it and lets go of a stage that rides up on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMap, validateMap } from '../src/engine/mapformat.js';
import { createWorld, spawnEnemy, step, drainEvents } from '../src/engine/world.js';
import { deepAt, floorAt } from '../src/engine/terrain.js';
import { waterNow } from '../src/engine/tide.js';
import { SPRING, dryFor, wayOut } from '../src/engine/springtide.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { TICK } from '../src/engine/defs.js';

const idle = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o }); // prettier-ignore
/** x 1..4 a hall (2.5 m), x 5..9 steps down, x 10..20 the low quay (0 m), x 21..22 a stage that floats, x 23..26 a ship's deck (2.5 m) */
const quay = (over = {}) => {
  const W = 28,
    H = 9,
    grid = [],
    heights = [];
  for (let z = 0; z < H; z++) {
    let g = '',
      h = '';
    for (let x = 0; x < W; x++) {
      const edge = x === 0 || z === 0 || x === W - 1 || z === H - 1,
        u = x < 5 ? 5 : x < 10 ? 9 - x : x > 22 ? 5 : 0;
      g += edge ? '#' : ':';
      h += edge || !u ? '.' : String(u);
    }
    grid.push(g);
    heights.push(h);
  }
  return {
    format: 1, id: 'T1', version: 1, name: 'Quay', cellSize: 2, grid, heights, doors: [], secrets: [], smash: true,
    sectors: [{ id: 'stage', cells: [21, 22].flatMap((x) => [1, 2, 3, 4, 5, 6, 7].map((z) => [x, z])), low: 0, high: 2.5, speed: 1, start: 'low' }],
    tide: {
      levels: [[0, -0.6], [50, -0.6], [62, 1.7], [77, 1.7], [90, -0.6]], loop: 92, rect: [5, 0, 22, 8],
      turn: { by: 'weapon_carbine', from: 25, steps: [[6, 4]], winch: 'winch', stage: 'stage', aboard: [23, 0, 27, 8] },
    },
    entities: [
      { type: 'player', at: [2, 4] },
      { type: 'exit', at: [26, 4], dest: 'next' },
      { type: 'pickup', kind: 'weapon_carbine', at: [18, 4] },
      { type: 'switch', id: 'winch', at: [3, 1], wall: 'north', once: true, do: [{ shake: 1 }] },
    ],
    ...over,
  }; // prettier-ignore
};
const world = (src = quay(), o = {}) => createWorld(parseMap(src), { seed: 3, ...o });
const run = (w, s, cmd = idle()) => {
  const ev = [];
  for (let i = 0; i < Math.round(s / TICK); i++) {
    step(w, cmd);
    ev.push(...drainEvents(w));
  }
  return ev;
};
const put = (w, x, z) => Object.assign(w.player, { x: x * 2 + 1, z: z * 2 + 1, vx: 0, vz: 0, y: floorAt(w, x * 2 + 1, z * 2 + 1) });
const take = (w) => (put(w, 18, 4), run(w, 0.1));
const pull = (w) => (w.switchState.winch = { ...(w.switchState.winch ?? {}), used: true });
const of = (ev, t) => ev.filter((e) => e.type === t);

test('the map is sound; a turn without its gun, its winch, its stage, its steps or enough dry time is refused', () => {
  assert.deepEqual(validateMap(quay()).errors ?? [], []);
  const bad = (f) => {
    const s = quay();
    f(s);
    return (validateMap(s).errors ?? []).some((e) => e.includes('tide.turn'));
  };
  assert.ok(
    bad((s) => s.entities.splice(2, 1)),
    'no gun',
  );
  assert.ok(
    bad((s) => s.entities.splice(3, 1)),
    'no winch',
  );
  assert.ok(
    bad((s) => (s.tide.turn.stage = 'raft')),
    'no stage',
  );
  assert.ok(
    bad((s) => (s.tide.turn.steps = [])),
    'no steps',
  );
  assert.ok(
    bad((s) => (s.tide.levels[1][0] = 20)),
    'too short',
  );
});

test('it lies dry for as long as nobody takes the gun, and the gun sets the clock at its place', () => {
  const w = world();
  run(w, 130);
  assert.equal(w.turn, undefined);
  assert.equal(waterNow(w), -0.6);
  assert.equal(dryFor(w), Infinity);
  const ev = take(w);
  assert.equal(of(ev, 'tide_turn').length, 1);
  assert.ok(Math.abs(dryFor(w) - 25) < 0.2, 'dry for ' + dryFor(w));
});

test('one horn a round, ten seconds before the water, and it is not deep for another eight', () => {
  const w = world();
  take(w);
  put(w, 2, 4);
  let horn = null,
    deep = null,
    horns = 0;
  for (let i = 0; i < 100 / TICK; i++) {
    step(w, idle());
    for (const e of drainEvents(w)) if (e.type === 'tide_horn') (horns++, (horn ??= w.time)); // prettier-ignore
    if (deep === null && deepAt(w, 15, 4)) deep = w.time;
  }
  assert.equal(horns, 1);
  assert.ok(deep - horn >= 18 && deep - horn < 21, 'from the horn to deep water: ' + (deep - horn).toFixed(1));
});

test('what stands on the low floor drowns; what stands on the hall, and what flies, does not', () => {
  const w = world();
  const a = spawnEnemy(w, 'tollbearer', 31, 11),
    b = spawnEnemy(w, 'tollbearer', 5, 13);
  take(w);
  put(w, 25, 1);
  w.player.hp = 9999;
  const lowBefore = a.state;
  assert.notEqual(lowBefore, 'dead');
  const ev = run(w, 45);
  assert.equal(a.state, 'dead');
  assert.notEqual(b.state, 'dead');
  assert.ok(of(ev, 'swept').some((e) => e.id === a.id));
  assert.equal(w.turn.n, 1);
});

test('the sea puts her on the steps with a bruise, once, and lets go of her there', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const w = world(quay(), { difficulty });
    take(w);
    put(w, 19, 6);
    const ev = run(w, 48);
    const mine = of(ev, 'swept').filter((e) => e.you);
    assert.equal(mine.length, 1, difficulty);
    assert.equal(of(ev, 'washed_up').length, 1);
    assert.equal(w.turn.you, undefined);
    assert.ok(w.player.hp > 60 && w.player.hp < 100, difficulty + ' hp ' + w.player.hp);
    assert.ok(!deepAt(w, Math.floor(w.player.x / 2), Math.floor(w.player.z / 2)));
    const x = w.player.x;
    run(w, 0.6, idle({ move: [0, 1], yaw: Math.PI / 2 }));
    assert.notEqual(w.player.x, x, 'she can walk again');
  }
});

test('from every cell of the low floor there is a way out through the water', () => {
  const w = world();
  take(w);
  put(w, 2, 4);
  run(w, 42);
  for (let x = 10; x <= 20; x++) for (let z = 1; z <= 7; z++) if (deepAt(w, x, z)) assert.ok(wayOut(w, x * 2 + 1, z * 2 + 1).length, x + ',' + z); // prettier-ignore
});

test('the stage lies on the bottom until the winch is pulled, and then rides up with whoever stands on it', () => {
  const w = world();
  take(w);
  put(w, 2, 4);
  run(w, 42);
  assert.equal(w.sectors[0].h, 0, 'chained');
  assert.ok(deepAt(w, 21, 4));
  pull(w);
  run(w, 5);
  assert.ok(w.sectors[0].h > 1, 'let go it comes up: ' + w.sectors[0].h);
  // and at low water, with somebody on it
  const v = world();
  take(v);
  put(v, 21, 4);
  pull(v);
  const wave = run(v, SPRING.hurry + 14);
  assert.equal(of(wave, 'tide_horn').length, 1, 'the horn blows in a hurried round too');
  assert.ok(v.player.y > 2.2, 'she stands at ' + v.player.y.toFixed(2));
  assert.equal(v.player.hp, 100, 'and is dry');
});

test('the winch never makes anybody wait: at whatever second it is pulled, the stage is up within 24 and stays up until she is aboard', () => {
  for (let t = 1; t < 90; t += 7) {
    const w = world();
    take(w);
    put(w, 2, 4);
    run(w, t);
    const before = waterNow(w);
    pull(w);
    step(w, idle());
    assert.ok(Math.abs(waterNow(w) - before) < 0.05, 'no jump of the water at ' + t);
    run(w, 24);
    assert.ok(w.sectors[0].h > 2.2, `pulled at ${t}: after 24 s the stage lies at ${w.sectors[0].h}`);
    for (let i = 0; i < 12; i++) (run(w, 10), assert.ok(w.sectors[0].h > 2.2, 'it waits for her')); // prettier-ignore
    put(w, 25, 4);
    run(w, 40);
    assert.ok(waterNow(w) < 0, 'and once she is aboard the sea goes out again: what lies on the low floor is not lost');
  }
});

test('with the key in her hand the sea waits for her, and comes when she sets foot on the low floor', () => {
  const src = quay();
  src.tide.turn.key = 'iron';
  src.entities.push({ type: 'pickup', kind: 'key_iron', at: [3, 6] });
  for (const t of [2, 20, 30, 45, 60, 75, 88]) {
    const w = world(src);
    take(w);
    put(w, 2, 4);
    run(w, t);
    const before = waterNow(w);
    w.player.keys.push('iron');
    step(w, idle());
    assert.ok(Math.abs(waterNow(w) - before) < 0.05, 'no jump at ' + t);
    run(w, 60);
    assert.ok(dryFor(w) > SPRING.horn, `taken at ${t}: it lies dry and quiet, ${dryFor(w)}`);
    run(w, 100);
    assert.ok(dryFor(w) > SPRING.horn, 'for as long as she likes');
    put(w, 12, 4);
    const ev = run(w, SPRING.step + 0.5);
    assert.equal(of(ev, 'tide_horn').length, 1, 'then the horn');
    put(w, 2, 4);
    run(w, SPRING.horn + 13);
    assert.ok(waterNow(w) > 1.6, 'and the sea');
    run(w, 40);
    assert.ok(waterNow(w) < 0, 'and after that its own clock');
  }
});

test('a save in the middle of the wave is the same wave, and a damaged clock is refused', () => {
  const w = world();
  take(w);
  put(w, 19, 2);
  for (let i = 0; i < 60 / TICK && !w.turn.you; i++) (step(w, idle()), drainEvents(w)); // prettier-ignore
  assert.ok(w.turn.you?.length);
  const again = (hurt = () => {}) => {
    const s = makeSave(w, 'mid-level'),
      copy = JSON.parse(JSON.stringify(s));
    hurt(copy);
    const p = parseSave(JSON.stringify(copy));
    return p.ok === false ? p : loadWorld(p.save, () => w.map);
  };
  const damaged = again((s) => ((s.world ?? s.sim ?? s.snapshot ?? s.snap).turn.at = 'noon'));
  assert.equal(damaged.ok, false, 'a damaged clock');
  const r = again();
  assert.ok(r.world, JSON.stringify(r).slice(0, 200));
  const v = r.world;
  for (let i = 0; i < 3 / TICK; i++) (step(w, idle()), step(v, idle())); // prettier-ignore
  assert.equal(v.player.x, w.player.x);
  assert.deepEqual(v.turn, w.turn);
});
