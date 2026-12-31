// THE THREE HIDING PLACES OF THE BELL TOWER (level 8, 2026-12-31): each is opened by what one sees there and by nothing one does on the way, and the prize is behind it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step } from '../src/engine/world.js';
import { parseMap } from '../src/engine/mapformat.js';
import { shippedMap, shippedSrc } from './helpers.js';

const map = shippedMap('C1E1M08'),
  idle = (o) => ({ move: [0, 0], look: [0, 0], ...o }),
  put = (w, x, z, yaw) => Object.assign(w.player, { x, z, y: map.floor(Math.floor(x / 2), Math.floor(z / 2)), yaw, pitch: 0, hp: 100 }),
  world = () => createWorld(map, { seed: 1, difficulty: 'easy' }),
  secret = (id) => map.secrets.find((s) => s.id === id);
/** off the west flight toward the stump, forward till she is over it */
function leap(z, { sprint, jump, on = map }) {
  const w = createWorld(on, { seed: 1, difficulty: 'easy' }),
    p = put(w, 34.6, z, Math.PI / 2);
  step(w, idle({ move: [0, 1] }));
  if (p.x < 34.6) p.yaw = -p.yaw;
  let up = false;
  for (let i = 0; i < 240 && !w.secretsFound.includes('stump'); i++) {
    const go = p.x > 39.3 && jump && !up,
      far = p.x < 44.6;
    up ||= go;
    p.hp = 100;
    step(w, idle({ move: [0, far ? 1 : 0], sprint: sprint && far, jump: go }));
  }
  return { on: w.secretsFound.includes('stump'), x: p.x, y: p.y };
}

test('the stump: a running leap from the west flight lands on it, a walk off the edge does not, and nobody gets it from the floor', () => {
  for (const z of [30.6, 31.4]) assert.ok(leap(z, { sprint: true, jump: true }).on, `from z ${z}: ${JSON.stringify(leap(z, { sprint: true, jump: true }))}`);
  assert.ok(!leap(31, { sprint: false, jump: false }).on, 'a step into the air is not a leap');
  assert.ok(map.floor(22, 15) - map.floor(21, 15) > 3, 'too high to climb');
  const old = parseMap({ ...shippedSrc('C1E1M08'), leaps: false });
  assert.ok(!leap(30.6, { sprint: true, jump: true, on: old }).on, 'and on every other map a drop is still a wall to whoever leaps over it');
});
test('the cupboard opens to a shot and to a hand, and what is in it is the rime', () => {
  const w = world(),
    d = w.doors.find((q) => q.secretId === 'cupboard');
  assert.equal(secret('cupboard').hand, 'break the ice');
  put(w, 78.6, 63, 0);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    w.player.yaw = yaw;
    step(w, idle({ use: true }));
    step(w, idle({}));
  }
  assert.ok(d.target > 0, 'it gave');
  const got = map.entities.filter((e) => e.type === 'pickup' && e.kind === 'ld_rime_flare');
  assert.ok(got.length === 2 && got.every((e) => secret('cupboard').cells.some((c) => c.join() === e.at.map(Math.floor).join())));
});
test('the ringers: the door is shut to a hand, and the rope opens it', () => {
  const w = world(),
    d = w.doors.find((q) => q.secretId === 'ringers'),
    tug = () => {
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        w.player.yaw = yaw;
        step(w, idle({ use: true }));
        step(w, idle({}));
      }
    };
  put(w, 30.7, 19, 0);
  tug();
  assert.ok(!(d.target > 0), 'no handle');
  put(w, 35, 16.8, 0);
  tug();
  assert.ok(w.switchState['old-rope']?.used && d.target > 0);
});
