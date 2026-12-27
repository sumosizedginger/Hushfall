// The owner, 2026-12-26, of the carbine in its new reload: "There's a gap in a gun?" The stock hung 6 cm behind the receiver, and had since it was made: at the hip that part
// is below the picture. A reload turns every side of a gun to the eye, so every gun must be one thing: each part touches another, back to the largest.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeFlareCannon, makeScattergun } from '../src/render/models_guns.js';
import { makeRivetDriver } from '../src/render/models_rivet.js';
import { makeHarpoonRifle } from '../src/render/models_harpoon.js';
import { makeArcLamp } from '../src/render/models_arc.js';
import { makeCarbine } from '../src/render/models_carbine.js';
import { makeLineThrower } from '../src/render/models_rocket.js';
import { makeMortar } from '../src/render/models_mortar.js';

const TOUCH = 0.004; // metres of the gun's own space: less than a pixel at arm's length
/** the parts that touch nothing that leads to the biggest part: [[x, y, z] of the middle, ...] */
export function loose(group) {
  group.updateMatrixWorld(true);
  const parts = [];
  group.traverse((m) => {
    if (!m.isMesh || m.isSprite) return;
    for (let o = m; o; o = o.parent) if (!o.visible) return;
    const pos = m.geometry.attributes.position,
      pts = [],
      inv = m.matrixWorld.clone().invert();
    // points over the faces, not only the corners: a long box touches with its middle
    const ix = m.geometry.index,
      n = ix ? ix.count : pos.count,
      at = (i) => new THREE.Vector3().fromBufferAttribute(pos, ix ? ix.getX(i) : i);
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
      const N = Math.min(8, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.02));
      for (let u = 0; u <= N; u++)
        for (let v = 0; v <= N - u; v++)
          pts.push(
            a
              .clone()
              .multiplyScalar(1 - (u + v) / N)
              .addScaledVector(b, u / N)
              .addScaledVector(c, v / N)
              .applyMatrix4(m.matrixWorld),
          );
    }
    m.geometry.computeBoundingBox();
    parts.push({
      pts,
      inv,
      box: m.geometry.boundingBox.clone().expandByScalar(TOUCH),
      vol: new THREE.Box3().setFromPoints(pts).getSize(new THREE.Vector3()).lengthSq(),
    });
  });
  const q = new THREE.Vector3(),
    into = (a, b) => a.pts.some((p) => b.box.containsPoint(q.copy(p).applyMatrix4(b.inv))),
    seen = new Set([parts.indexOf(parts.reduce((a, b) => (b.vol > a.vol ? b : a)))]),
    todo = [...seen];
  while (todo.length) {
    const a = parts[todo.pop()];
    parts.forEach((b, j) => {
      if (!seen.has(j) && (into(a, b) || into(b, a))) (seen.add(j), todo.push(j));
    });
  }
  return parts
    .filter((_, i) => !seen.has(i))
    .map((p) =>
      new THREE.Box3()
        .setFromPoints(p.pts)
        .getCenter(new THREE.Vector3())
        .toArray()
        .map((v) => +v.toFixed(3)),
    );
}
const GUNS = { makeFlareCannon, makeScattergun, makeRivetDriver, makeHarpoonRifle, makeArcLamp, makeCarbine, makeLineThrower, makeMortar };

test('the check sees a gap: two boxes 6 cm apart are not one gun, two that touch are', () => {
  const g = new THREE.Group(),
    box = (z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.2), new THREE.MeshBasicMaterial());
      m.position.z = z;
      g.add(m);
      return m;
    };
  box(0);
  const b = box(0.26);
  assert.equal(loose(g).length, 1);
  b.position.z = 0.2;
  assert.equal(loose(g).length, 0);
});

for (const [name, make] of Object.entries(GUNS))
  test(name + ' is one thing: no part of it hangs in the air', () => {
    assert.deepEqual(loose(make(null, null, { hands: false }).group), [], 'parts that touch nothing (their middles)');
  });
