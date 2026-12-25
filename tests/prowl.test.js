// THE GAUNT PROWLS (src/engine/prowl.js): it minds your eyes. Watched, it slinks for the edge of the picture and is slow to come; unwatched, it runs; it bites
// once and hops back; and a crate between you never holds it for ever. Only on the finished levels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, spawnEnemy, wakeEnemy, drainEvents } from '../src/engine/world.js';
import { GAZE, inPicture, watched } from '../src/engine/gaze.js';
import { PROWL } from '../src/engine/prowl.js';
import { ENEMIES } from '../src/engine/defs.js';
import { MapData } from '../src/engine/mapformat.js';
import { shippedMap } from './helpers.js';

const S = 2,
  yard = (extra = {}, props = []) =>
    new MapData({
      format: 1,
      id: 'C1E1M01',
      name: 'yard',
      ceilingHeight: 3,
      smash: true,
      ...extra,
      grid: Array.from({ length: 24 }, (_, z) => Array.from({ length: 24 }, (_, x) => (x % 23 && z % 23 ? '.' : '#')).join('')),
      doors: [],
      entities: [{ type: 'player', at: [12, 18] }, { type: 'exit', at: [1, 1] }, ...props],
    });
/** seconds to the first bite of one Gaunt that starts `d` m ahead; `eyes`: 'stare' | 'away' */
function bite(map, eyes, difficulty = 'easy', seed = 1, d = 13) {
  const w = createWorld(map, { seed, difficulty }),
    p = w.player;
  w.enemies = [];
  const e = spawnEnemy(w, 'gaunt', p.x + 0.5, p.z - d, 0);
  wakeEnemy(w, e, false, true);
  let side = 0;
  for (let i = 0; i < 60 * 20; i++) {
    p.hp = 100;
    p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)) + (eyes === 'away' ? Math.PI : 0);
    side = Math.max(side, Math.abs(e.x - p.x));
    step(w, { move: [0, 0], yaw: 0, pitch: 0 });
    if (drainEvents(w).some((v) => v.type === 'hurt')) return { t: i / 60, side, w, e };
  }
  return { t: Infinity, side, w, e };
}

test('what is in your picture, and what is watched', () => {
  const p = { x: 0, z: 0, yaw: 0 };
  assert.ok(inPicture(p, 0, -5) && inPicture(p, 3, -5));
  assert.ok(!inPicture(p, 0, 5) && !inPicture(p, 6, -1));
  assert.ok(GAZE.cos > 0.5 && GAZE.cos < 0.8);
  const w = createWorld(shippedMap('C1E1M01'), { seed: 1 });
  w.player.yaw = 0;
  assert.equal(watched(w, w.player.x, w.player.z + 3), false, 'behind you');
});

test('look away and it is on you seconds sooner than if you hold its eye, on every difficulty', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const a = bite(yard(), 'away', difficulty),
      b = bite(yard(), 'stare', difficulty);
    assert.ok(a.t < 7 && b.t < 14, `${difficulty}: it always comes (${a.t.toFixed(1)}, ${b.t.toFixed(1)})`);
    assert.ok(b.t - a.t > 1.4, `${difficulty}: ${a.t.toFixed(1)} s against ${b.t.toFixed(1)} s`);
    assert.ok(b.side > a.side + 1.5, 'and it slinks aside while you look');
  }
});

test('it bites once and hops back out of reach, so that turning round is worth it', () => {
  const { w, e } = bite(yard(), 'away');
  for (let i = 0; i < 40 && !(e.backT > 0); i++) step(w, { move: [0, 0], yaw: 0, pitch: 0 }); // (the leap runs out first)
  assert.ok(e.backT > 0);
  drainEvents(w);
  const at = Math.hypot(e.x - w.player.x, e.z - w.player.z);
  let far = 0;
  for (let i = 0; i < PROWL.back * 60; i++) {
    step(w, { move: [0, 0], yaw: 0, pitch: 0 });
    assert.ok(!drainEvents(w).some((v) => v.type === 'hurt'), 'no second bite while it hops');
    far = Math.max(far, Math.hypot(e.x - w.player.x, e.z - w.player.z));
  }
  assert.ok(far > at + 1.2 && far > ENEMIES.gaunt.attack.reach, far + ' m');
});

test('a crate between you does not hold it for ever', () => {
  const crates = [
    [12, 14],
    [11, 14],
    [13, 14],
  ].map((at) => ({ type: 'prop', kind: 'crate', at }));
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { t } = bite(yard({}, crates), 'stare', 'easy', seed);
    assert.ok(t < 16, `seed ${seed}: ${t} s`);
  }
});

test('on a level that is not finished yet it is the creature it always was', () => {
  const { e } = bite(yard({ smash: undefined }), 'stare');
  for (const k of ['prowlT', 'prowlS', 'backT']) assert.equal(k in e, false, k);
});
