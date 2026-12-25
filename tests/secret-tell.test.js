// Every secret of the Drowned Chandlery can be found by somebody who looks (PT-015: the old one went unseen, "no sign of a secret"). The cupboard behind the counter has
// soot over its boards and candles burning on both sides of them; the lighthouse stair opens by itself, with a lamp burning in it, on the way to the gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, step } from '../src/engine/world.js';
import { pullPlug } from '../src/engine/plug.js';
import { buildWorks } from '../src/render/quayworks.js';
import { shippedMap } from './helpers.js';

const idle = () => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false });
const run = (w, s) => {
  for (let i = 0; i < s * 60; i++) step(w, idle());
};
const quiet = (m) => {
  const w = createWorld(m, { seed: 1, difficulty: 'easy' });
  w.enemies.length = 0;
  return w;
};

test('the cupboard behind the counter: soot on its boards, and something burns on the floor on both sides of them', () => {
  const m = shippedMap('C1E1M04'),
    { panel } = m.secrets.find((s) => s.id === 'cupboard');
  assert.ok(
    m.decals.some((d) => d.kind === 'soot' && Math.abs(d.at[0] - panel[0]) < 0.6 && Math.abs(d.at[1] - panel[1] - 1) < 0.6),
    'soot at the panel',
  );
  const { still } = buildWorks(m, () => new THREE.Texture(), { fade: false }),
    v = new THREE.Vector3(),
    sides = new Set(),
    floor = m.floor(panel[0], panel[1] + 1);
  still.updateMatrixWorld(true);
  still.traverse((o) => {
    const p = o.isMesh && o.material.isMeshBasicMaterial ? o.geometry.attributes.position : null; // (what glows: flames)
    for (let i = 0; p && i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const dx = v.x / m.cell - panel[0] - 0.5;
      if (v.y - floor < 1.2 && Math.abs(v.z / m.cell - panel[1] - 1) < 0.3 && Math.abs(dx) < 1.2) sides.add(Math.sign(dx));
    }
  });
  assert.deepEqual([...sides].sort(), [-1, 1]);
});

test('the lighthouse stair stands open once the water is gone AND the iron key is taken, in either order; not for one of them: that would be a way past the key', () => {
  const m = shippedMap('C1E1M04'),
    { panel } = m.secrets.find((s) => s.id === 'lighthouse'),
    door = (w) => Object.values(w.doors).find((d) => d.secretId === 'lighthouse'),
    take = (w) => w.player.keys.push('iron');
  assert.ok(
    m.props.some((p) => p.kind === 'lamp' && Math.floor(p.x / m.cell) === panel[0] && p.z / m.cell < panel[1]),
    'a lamp burns in it',
  );
  for (const order of [
    [pullPlug, take],
    [take, pullPlug],
  ]) {
    const w = quiet(m);
    w.pickups.length = 0;
    order[0](w);
    run(w, 20);
    assert.ok(door(w).open < 0.01, 'half of it opens nothing');
    order[1](w);
    run(w, 20);
    assert.ok(door(w).open > 0.99, 'open');
  }
});
