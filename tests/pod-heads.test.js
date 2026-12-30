// The heads in the pods are drawn in one batch for the whole level: each must be where its pod is, come round to the player, and be gone once the pod is open.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { whoIs, makeHatchPod, PodHeads } from '../src/render/podmodels.js';
import { loadMapFile } from '../src/engine/harness.js';
import { watch } from '../src/render/podview.js';

const pod = (x) => {
  const v = makeHatchPod({ look: 'husk', top: 5, y: 2, floor: 0, open: false, n: 1 }, new THREE.Texture(), { shared: true });
  v.group.position.set(x, 5, 3);
  return v;
};
const at = (m, i) => {
  const M = new THREE.Matrix4(),
    p = new THREE.Vector3();
  m.getMatrixAt(i, M);
  p.setFromMatrixPosition(M);
  return { p, shown: new THREE.Vector3().setFromMatrixScale(M).x > 0.5 }; // (decompose calls a size of nought 1)
};

test('two draws for every head; each in its own pod; the eyes light only when it has seen you; an open pod has none', () => {
  const a = pod(0),
    b = pod(20),
    H = new PodHeads([a, b]);
  assert.equal(H.meshes.length, 2);
  const [skull, eyes] = H.meshes;
  assert.equal(skull.count, 6);
  for (let i = 0; i < 6; i++) {
    const q = at(skull, i);
    assert.ok(q.shown && Math.hypot(q.p.x - (i < 3 ? 0 : 20), q.p.z - 3) < 0.8 && Math.abs(q.p.y - 2) < 0.8, `head ${i} at ${q.p.toArray()}`);
    assert.equal(at(eyes, i).shown, false);
  }
  const you = { x: 0, z: 7 },
    was = at(skull, 0).p.clone();
  for (let i = 0; i < 200; i++) watch(a, you);
  H.update((v) => v === a);
  assert.ok(at(eyes, 0).shown && at(skull, 0).p.distanceTo(was) > 0.005);
  assert.ok(![3, 4, 5].some((i) => at(eyes, i).shown));
  a.body.visible = false;
  H.update(() => false);
  for (let i = 0; i < 6; i++) assert.equal(at(skull, i).shown, i > 2);
});

test('the pods of a level do not all hold the same person: on every rebuilt level at least six different ways to hang, and none of them is half of all', () => {
  for (const id of ['C1E1M01', 'C1E1M04', 'C1E1M07']) {
    const n = {},
      pods = loadMapFile('maps/' + id + '.json').props.filter((p) => p.kind === 'pod' && p.hatch);
    for (const p of pods) {
      const { legs, arms, side } = whoIs(p.x, p.z),
        k = [legs, arms, side].join();
      n[k] = (n[k] ?? 0) + 1;
    }
    assert.ok(Object.keys(n).length >= 6, `${id}: ${Object.keys(n).length} for ${pods.length} pods`);
    assert.ok(Math.max(...Object.values(n)) < pods.length / 2, id);
  }
  assert.deepEqual(whoIs(12, 40), whoIs(12, 40));
});
