// A BOAT GOES DOWN THROUGH WATER AND NOTHING ELSE (the owner, F9, 2026-12-24: "Ship goes through the crane when sunk"). On every finished map, every boat that can be sunk
// is taken down the way the game takes her, and no triangle of hers may cross one of anything that stands above the water.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildLevel } from '../src/render/levelmesh.js';
import { SINK, Sinking, rollSide, sinkPose } from '../src/render/sinking.js';
import { loadMapFile } from '../src/engine/harness.js';
import { FINISHED } from './helpers.js';

const texProxy = () => new Proxy({}, { get: () => new THREE.Texture() });
const triangles = (root, keep) => {
  const out = [];
  root.traverse((o) => {
    if (!o.isMesh || !keep(o)) return;
    const p = o.geometry.attributes.position,
      ix = o.geometry.index,
      n = ix ? ix.count : p.count;
    for (let t = 0; t < n; t += 3)
      out.push([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix ? ix.getX(t + k) : t + k).applyMatrix4(o.matrixWorld)));
  });
  return out;
};
const ray = new THREE.Ray(),
  at = new THREE.Vector3();
const pierces = (A, B) =>
  [0, 1, 2].some((i) => {
    const d = A[(i + 1) % 3].clone().sub(A[i]),
      len = d.length();
    if (len < 1e-6) return false;
    ray.set(A[i], d.divideScalar(len));
    return !!ray.intersectTriangle(B[0], B[1], B[2], false, at) && at.distanceTo(A[i]) <= len;
  });

/** how many of her triangles cross something standing, at the worst moment, when she rolls to `side` */
function crossings(lvl, boat, side) {
  const { group } = boat,
    home = group.position.clone(),
    yaw = group.rotation.y,
    own = new Set(lvl.sinkers.map((b) => b.group)),
    ours = (o) => {
      for (let p = o; p; p = p.parent) if (own.has(p)) return true;
      return false;
    },
    near = (v) => Math.abs(v.x - home.x) < 7 && Math.abs(v.z - home.z) < 7 && v.y > 0.3,
    stands = triangles(lvl.group, (o) => !ours(o)).filter((q) => q.every(near)),
    boxes = stands.map((q) => new THREE.Box3().setFromPoints(q));
  let worst = 0;
  for (const t of [0, 1, 2, 5, 8, SINK.time]) {
    const p = sinkPose(t, side);
    group.position.set(home.x, home.y - p.down, home.z);
    group.rotation.set(p.heel, yaw, p.trim, 'YXZ');
    lvl.group.updateMatrixWorld(true);
    let n = 0;
    for (const q of triangles(group, () => true)) {
      const box = new THREE.Box3().setFromPoints(q);
      if (stands.some((s, i) => boxes[i].intersectsBox(box) && (pierces(q, s) || pierces(s, q)))) n++;
    }
    worst = Math.max(worst, n);
  }
  group.position.copy(home);
  group.rotation.set(0, yaw, 0);
  lvl.group.updateMatrixWorld(true);
  return { worst, stands: stands.length };
}

for (const id of FINISHED)
  test(`${id}: a boat that is sunk goes through nothing that stands`, () => {
    const map = loadMapFile(`maps/${id}.json`),
      lvl = buildLevel(map, texProxy());
    lvl.group.updateMatrixWorld(true);
    if (!lvl.sinkers?.length) return;
    const fleet = new Sinking(lvl.sinkers, map.scenery, { holes: { drop() {} } }, () => {}, Math.random, 0);
    let caught = 0;
    for (const b of fleet.boats) {
      assert.equal(crossings(lvl, b, b.side).worst, 0, `boat ${b.i} rolls ${b.side} into something`);
      if (crossings(lvl, b, -b.side).worst) caught++;
    }
    if (id === 'C1E1M01') assert.ok(caught > 0, 'the check sees the crane when she rolls the wrong way');
  });

test('she rolls away from the tall thing beside her, whichever way she lies', () => {
  const crane = [{ kind: 'crane', x: 0, z: -4 }];
  assert.equal(rollSide({ i: 2, x: 0, z: 0 }, 0, crane), 1);
  assert.equal(rollSide({ i: 2, x: 0, z: 0 }, Math.PI, crane), -1);
  assert.equal(rollSide({ i: 2, x: 0, z: 40 }, 0, crane), -1, 'too far off to matter');
});
