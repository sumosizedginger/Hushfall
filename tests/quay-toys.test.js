// Marrow Quay rounds 2 and 3 as they are placed in the level: the climb, the passenger counter, the crane, the tar barrels, the old jobs
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { hungOf, swungTo } from '../src/engine/falls.js';
import { STEP } from '../src/engine/defs.js';
import * as THREE from 'three';
import { COUNTERS } from '../src/render/paxcounter.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { windowsOf } from '../src/render/quayworks.js';
import { ShotMarks } from '../src/render/shotmarks.js';
import { texProxy } from './stubs.js';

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
  assert.equal(load.length, 3, 'both cranes and the davit: what looks the same works the same');
  for (const l of load) assert.equal(map.kind(Math.floor(l.x / S), Math.floor(l.z / S)), l.s.kind === 'davit' ? 'secret' : 'outdoor');
  // the big crane swings its load past the hut, and never over it: that is Dunn's (its whole way, a tenth of a second at a time)
  const [x0, z0, x1, z1] = map.huts[0].rect.map((v, i) => (v + (i > 1)) * S);
  for (const l of load.filter((q) => q.s.turn))
    for (let t = 0; t < l.s.turn[2]; t += 0.1) {
      const q = swungTo(l.s, t),
        d = Math.hypot(Math.max(x0 - q.x, 0, q.x - x1), Math.max(z0 - q.z, 0, q.z - z1));
      assert.ok(d > 1.15, `${l.key} ${d.toFixed(2)} m from the hut after ${t.toFixed(1)} s`);
    }
  const tar = map.props.filter((p) => p.volatile);
  assert.ok(tar.length >= 4 && tar.length <= 6);
  for (const p of tar)
    for (const q of map.entities.filter((e) => e.type === 'pickup').map((e) => ({ kind: e.kind, x: (e.at[0] + 0.5) * S, z: (e.at[1] + 0.5) * S })))
      if (/key|weapon/.test(q.kind)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 5, `${q.kind} by a tar barrel`);
});

test('a window is an opening: its two faces break together, and no wall is drawn across it (the owner, F9, 2026-12-23)', () => {
  const lvl = buildLevel(map, texProxy()),
    items = [...lvl.decor.items.values()],
    pairs = items.filter((i) => i.twin && (i.kind === 'pane' || i.kind === 'sash'));
  assert.ok(pairs.length > 20, 'paired panes: ' + pairs.length);
  for (const i of pairs) {
    const o = lvl.decor.items.get(i.twin);
    assert.equal(o.twin, i.id);
    assert.equal(o.kind, i.kind);
    assert.ok(o.n[0] === -i.n[0] && o.n[1] === -i.n[1], 'the other face');
  }
  lvl.group.updateMatrixWorld(true);
  const paired = windowsOf(map).filter((w) => map.kind(w.cell[0] - w.n[0], w.cell[1] - w.n[2]) === 'outdoor');
  assert.ok(paired.length >= 4);
  for (const w of paired) {
    const from = new THREE.Vector3(...w.p.map((v, k) => v + w.n[k] * 0.6 + w.t[k] * 0.12)),
      ray = new THREE.Raycaster(from, new THREE.Vector3(...w.n.map((v) => -v)), 0, 3.2),
      wall = ray.intersectObject(lvl.group, true).filter((h) => h.object.geometry.attributes.sTop && Math.abs(h.face.normal.y) < 0.5);
    assert.equal(wall.length, 0, 'wall across the window at ' + w.cell);
  }
});

test('what has broken takes no more holes: a blast where a barrel stood cuts none in the air (the owner, F9, 2026-12-23)', () => {
  const lvl = buildLevel(map, texProxy()),
    marks = new ShotMarks(new THREE.Scene(), lvl, map, () => 0.5),
    i = map.props.findIndex((p) => p.volatile),
    b = map.props[i],
    y = map.floor(Math.floor(b.x / S), Math.floor(b.z / S)),
    hit = () => marks.grid.hit([b.x + 0.07, y + 2, b.z + 0.05], [0, -1, 0], 0, 5, marks.skip);
  const before = hit();
  assert.equal(marks.owner(before), i, 'the barrel is in the way');
  marks.gone.add(i);
  const after = hit();
  assert.ok(after, 'the ground under it');
  assert.notEqual(marks.owner(after), i, 'and the trace goes through to it');
});
