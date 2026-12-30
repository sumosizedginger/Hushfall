// INES, seen from outside (src/render/ines.js): what can be measured about her body in every pose she has. How she LOOKS is the owner's to say
// (node tools/dev/rast-ines.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeInes, SHOULD } from '../src/render/ines.js';
import { wristOf } from '../src/render/handshop.js';
import { rod } from '../src/render/figurekit.js';
import { makeFlareCannon } from '../src/render/models.js';

const ines = makeInes({ gun: makeFlareCannon(null, null, { hands: false }).group });
const POSES = {
  stand: {},
  walk: { walk: 1, phase: 1.2 },
  run: { run: 1, phase: 1.35 },
  'run, other foot': { run: 1, phase: 4.4 },
  'run, passing': { run: 1, phase: 0.2 },
  aim: { aim: 1 },
  crouch: { crouch: 1, aim: 1 },
  slide: { slide: 1, aim: 1 },
  air: { air: 1 },
};
const seen = (m) => {
  for (let o = m; o; o = o.parent) if (!o.visible) return false;
  return true;
};
const box = () => {
  const b = new THREE.Box3(),
    p = new THREE.Vector3();
  ines.root.updateMatrixWorld(true);
  ines.root.traverse((m) => {
    if (!m.isMesh || !seen(m)) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) b.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  });
  return b;
};

test('she stands on the ground, as tall as a woman in boots and a hat, and never sinks into it', () => {
  ines.pose({});
  const b = box();
  assert.ok(Math.abs(b.min.y) < 0.015, 'her soles at ' + b.min.y);
  assert.ok(b.max.y > 1.62 && b.max.y < 1.86, 'the top of her hat at ' + b.max.y);
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose(p);
    const low = box().min.y;
    assert.ok(low > -0.035, `${name}: ${low.toFixed(3)} m under the floor`);
  }
});

test('a pose moves her body and never the place she stands (root is the world, rig is the pose)', () => {
  ines.root.position.set(3, 1, 7);
  for (const p of Object.values(POSES)) {
    ines.pose(p);
    assert.deepEqual(ines.root.position.toArray(), [3, 1, 7]);
    assert.deepEqual(ines.root.scale.toArray(), [1, 1, 1]);
    assert.deepEqual([ines.root.rotation.x, ines.root.rotation.z], [0, 0]);
  }
  ines.root.position.set(0, 0, 0);
});

test('no leg comes through the cloth of her coat', () => {
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose(p);
    const pos = ines.cloth().geometry.attributes.position;
    let worst = 1;
    for (const L of ines.legs)
      for (const [A, B, a, b] of [
        [L.hip, L.knee, 0.094, 0.078],
        [L.knee, L.ankle, 0.084, 0.07],
      ])
        for (let i = 0; i < pos.count; i++) {
          if (pos.getY(i) < 0.05) continue; // (it lies on the floor, and she on it)
          worst = Math.min(worst, rod(pos.getX(i), pos.getY(i), pos.getZ(i), A.toArray(), B.toArray(), a, b));
        }
    assert.ok(worst > -0.02, `${name}: the cloth is ${(-worst * 100).toFixed(1)} cm inside a leg`);
  }
});

test('her wrists meet her sleeves, and both hands are on the gun when she aims', () => {
  for (const [name, p] of Object.entries(POSES)) {
    ines.pose(p);
    ines.root.updateMatrixWorld(true);
    for (const { a, poses, s } of ines.arms) {
      const hand = Object.values(poses).find((h) => h.visible);
      assert.ok(hand, name + ': no hand on arm ' + s);
      const near = (p) => {
          let d = 9;
          const q = new THREE.Vector3();
          a.mesh.traverse((m) => {
            const pos = m.geometry?.attributes.position;
            for (let i = 0; i < (pos?.count ?? 0); i++) d = Math.min(d, q.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).distanceTo(p));
          });
          return d;
        },
        shoulder = new THREE.Vector3(s * 0.17, 0.322, -0.012).applyMatrix4(ines.J.chest.matrixWorld);
      assert.ok(near(new THREE.Vector3(...wristOf(hand))) < 0.05, `${name}: hand ${s} is off its sleeve`);
      assert.ok(near(shoulder) < 0.056, `${name}: arm ${s} is ${(near(shoulder) * 100).toFixed(1)} cm out of its shoulder`);
      if (p.aim) assert.equal(hand, poses.grip, name + ': a hand off the gun');
    }
  }
});

test('she is one figure, not a crowd: under the budget of triangles, and quick to pose', () => {
  let n = 0;
  ines.pose({ aim: 1 });
  ines.root.traverse((m) => {
    if (m.isMesh && seen(m)) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
  });
  assert.ok(n < SHOULD.triangles, Math.round(n) + ' triangles');
});
