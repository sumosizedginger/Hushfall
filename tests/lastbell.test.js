// The last boss (src/render/cast_lastbell.js, design/THE_LAST_BELL.md): the bell of level 1 is a flower with an eye in it, and one set of petals does all of it. What
// can go wrong without anybody seeing it in a picture taken from the front: asleep, a petal comes out through the bronze and gives it away; shut, the armour has a hole;
// open, something hangs before the pupil; fallen, it floats over the yard or lies in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { HANG, SIZE, lastbell, radius } from '../src/render/cast_lastbell.js';
import { BELL, makeQuayTower } from '../src/render/quaybell.js';
import { APART, CHOIR_KINDS } from '../src/render/choir_cells.js';
import { recipesCast } from '../tools/baker/recipes_cast.js';

const bell = lastbell(null),
  V = new THREE.Vector3(),
  put = (p) => (bell.pose({ t: 0.7, ...p }), bell.root.updateMatrixWorld(true));
/** every corner of the parts whose joint is named like `which`, as `frame` sees them */
function corners(which, frame = null) {
  const out = [],
    inv = frame ? frame.matrixWorld.clone().invert() : new THREE.Matrix4();
  for (const [name, j] of Object.entries(bell.J)) {
    if (!which.test(name) || !j.isObject3D) continue;
    for (const m of j.children)
      if (m.isMesh)
        for (let i = 0, p = m.geometry.attributes.position; i < p.count; i++)
          out.push(V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).toArray());
  }
  return out;
}
const PETALS = /^(p\d\d|f\d+|g\d+|t\d)$/;
/** what a look along the mouth meets first, at places spread over it (0 the middle, 1 the lip) */
function covered(what, reach) {
  const J = bell.J,
    q = J.bell.getWorldQuaternion(new THREE.Quaternion()),
    into = new THREE.Vector3(0, 1, 0).applyQuaternion(q),
    parts = [];
  for (const [n, j] of Object.entries(J)) if (what.test(n)) parts.push(...j.children.filter((m) => m.isMesh));
  let hit = 0;
  const N = 60;
  for (let i = 0; i < N; i++) {
    const r = Math.sqrt((i + 0.5) / N) * reach,
      a = i * 2.39996,
      from = J.bell.localToWorld(new THREE.Vector3(Math.sin(a) * r, -4, Math.cos(a) * r));
    const ray = new THREE.Raycaster(from, into, 0, (4 - 1.7) * SIZE);
    if (ray.intersectObjects(parts, false).length) hit++;
  }
  return hit / N;
}

test('asleep it is the bell of level 1: the same outline, the same beam, and nothing of the flower comes out of it', () => {
  put({});
  const old = makeQuayTower(null, null).userData.bell.pivot.children[0].geometry.attributes.position;
  for (let i = 0; i < old.count; i++) {
    const [x, y, z] = [old.getX(i), old.getY(i), old.getZ(i)];
    assert.ok(Math.abs(Math.hypot(x, z) - radius(1.7 + y / SIZE) * SIZE) < 0.2, `the outline at ${y.toFixed(1)} m`);
  }
  assert.equal(HANG, BELL.hang);
  const out = corners(PETALS, bell.J.bell).filter(([x, y, z]) => y < -1.7 - 0.03 || (y > -1.69 && Math.hypot(x, z) > radius(1.7 + y) + 0.02));
  assert.equal(out.length, 0, `${out.length} corners of its petals and teeth stand out of the bronze, the first at ${out[0]?.map((v) => v.toFixed(2))}`);
});

test('shut, its petals cover the eye; open, nothing hangs before it', () => {
  put({ wake: 1 });
  // (a mouth, since the owner asked for the one in the drawing: what shows between its teeth is a band of light, and never the pupil)
  const shut = covered(/^(p\d\d|t\d|seam)$/, 0.75);
  const at = bell.J.bell.worldToLocal(bell.J.ball.getWorldPosition(new THREE.Vector3()));
  assert.ok(at.y - 0.27 > -1.7, 'its pupil waits inside the bell');
  assert.ok(shut > 0.85, `shut over ${Math.round(shut * 100)}% of the eye`);
  put({ wake: 1, open: 1 });
  const open = covered(PETALS, 0.7);
  assert.ok(open < 0.03, `open, ${Math.round(open * 100)}% of the eye is behind something`);
});

test('it looks at you: the pupil goes where you go, and stays in the eye', () => {
  const at = (look) => (put({ wake: 1, open: 1, look }), bell.J.bell.worldToLocal(bell.J.ball.getWorldPosition(new THREE.Vector3())));
  const [l, r, u, d] = [
    [-1, 0],
    [1, 0],
    [0, 1],
    [0, -1],
  ].map(at);
  assert.ok(r.x - l.x > 0.4, 'left and right');
  assert.ok(Math.abs(u.z - d.z) > 0.4, 'up and down');
  for (const p of [l, r, u, d]) assert.ok(Math.hypot(p.x, p.z) + 0.275 < 0.8, 'it does not leave the light');
});

test('shot down, it lies on the yard, not over it and not in it, and its light is out', () => {
  put({ wake: 1, open: 1 });
  const lit = bell.glow.color.g;
  put({ wake: 1, open: 1, dead: 1 });
  const y = corners(/^(bell|claws|p\d\d|f\d+|g\d+|t\d|ball)$/).map((p) => p[1]),
    low = Math.min(...y);
  assert.ok(low > -0.45 && low < 0.05, `its lowest corner is ${low.toFixed(2)} m from the ground`);
  assert.ok(bell.glow.color.g < 0.12 * lit, 'the light');
});

test('its sheet is painted by the same baker, and no level loads it before the last one', () => {
  assert.ok(recipesCast.choir_lastbell && fs.existsSync('assets/baked/choir_lastbell.png'));
  assert.ok(APART.lastbell.length <= 16 && !CHOIR_KINDS.includes('lastbell'));
});
