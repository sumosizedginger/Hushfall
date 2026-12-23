// Marrow Quay rounds 2 and 3 as they are placed in the level: the climb, the passenger counter, the crane, the tar barrels, the old jobs
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { hungOf } from '../src/engine/falls.js';
import { STEP } from '../src/engine/defs.js';
import { COUNTERS } from '../src/render/paxcounter.js';

const map = loadMapFile('maps/C1E1M01.json'),
  S = map.cell,
  still = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };

test('the climb: a walk of single steps from the yard to the top, and every edge of it is a safe drop', () => {
  const way = [[23, 14], [24, 14], [25, 14], [26, 14], [29, 13], [30, 13], [30, 14], [31, 14], [32, 13]]; // prettier-ignore
  let y = 0;
  for (const c of way) {
    const f = map.floor(...c);
    assert.ok(f - y <= STEP + 1e-9, `a step of ${f - y} m at ${c}`);
    y = f;
  }
  assert.equal(y, 3);
  for (const [x, z] of [[31, 11], [32, 11], [31, 15], [32, 15]]) assert.ok(map.kind(x, z) === 'outdoor' && map.floor(x, z) === 0, `floor beside the terrace at ${x},${z}`); // prettier-ignore
});

test('a creature that is after you comes up the climb', () => {
  const w = createWorld(map, { seed: 5, difficulty: 'normal' });
  w.enemies.splice(0, w.enemies.length, ...w.enemies.filter((e) => e.kind === 'tollbearer').slice(0, 1));
  const e = w.enemies[0];
  Object.assign(e, { x: 22.5 * S, z: 14.5 * S, y: 0, state: 'chase' });
  Object.assign(w.player, { x: 32.5 * S, z: 13.5 * S, y: 3 });
  let high = 0;
  for (let i = 0; i < 60 * 14; i++) {
    w.player.hp = 100;
    step(w, still);
    drainEvents(w);
    high = Math.max(high, e.y ?? 0);
  }
  assert.ok(high >= 2.5, `it got up to ${high} m`);
});

test('the counter: it turns once, when Ines comes to the ferry gate with the key', () => {
  const w = createWorld(map, { seed: 5, difficulty: 'easy' });
  w.enemies.length = 0;
  Object.assign(w.player, { x: 39.5 * S, z: 27.5 * S, y: 0 });
  const heard = () => {
    let n = 0;
    for (let i = 0; i < 30; i++) {
      step(w, still);
      n += drainEvents(w).filter((e) => e.type === 'cue' && e.name === 'counter_click').length;
    }
    return n;
  };
  assert.equal(heard(), 0, 'not without the key');
  w.player.keys.brass = true;
  if (Array.isArray(w.player.keys)) w.player.keys.push('brass');
  assert.equal(heard(), 1);
  assert.equal(heard(), 0);
  assert.ok(w.triggerState.counted.at > 0, 'and the picture knows when');
});

test('both counters hang on a wall, facing a floor', () => {
  for (const [id, C] of Object.entries(COUNTERS)) {
    const m = loadMapFile(`maps/${id}.json`),
      at = (s) => m.kind(Math.floor(C.at[0] + C.n[0] * s), Math.floor(C.at[1] + C.n[1] * s));
    assert.equal(at(-0.5), 'wall', id);
    assert.ok(['floor', 'outdoor'].includes(at(0.5)), `${id}: ${at(0.5)}`);
  }
});

test('the crane hangs its load over open ground, and no tar barrel stands beside what must be taken', () => {
  const load = hungOf(map).filter((h) => h.kind === 'cargo');
  assert.equal(load.length, 1);
  assert.equal(map.kind(Math.floor(load[0].x / S), Math.floor(load[0].z / S)), 'outdoor');
  const tar = map.props.filter((p) => p.volatile);
  assert.ok(tar.length >= 4 && tar.length <= 6);
  for (const p of tar)
    for (const q of map.entities.filter((e) => e.type === 'pickup').map((e) => ({ kind: e.kind, x: (e.at[0] + 0.5) * S, z: (e.at[1] + 0.5) * S })))
      if (/key|weapon/.test(q.kind)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 5, `${q.kind} by a tar barrel`);
});
