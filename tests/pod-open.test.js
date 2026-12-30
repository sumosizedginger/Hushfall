// WHAT AN OPENED POD LEAVES (src/render/podopen.js): nothing under the floor, nothing hanging where the player shoots, one mesh for each material once it lies still, and a
// whole pod again when the level is begun again. (The first Sexton's sheet sank into the ground: this is the test that would have seen it.)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeHatchPod } from '../src/render/podmodels.js';
import { updatePods } from '../src/render/podview.js';
import { podFrom } from '../src/engine/pods.js';

const WHO = {
    husk: 'tollbearer',
    sacs: 'gaunt',
    amber: 'bellhand',
    heavy: 'bulwark',
    grave: 'sexton',
    spear: 'marksman',
    float: 'gill',
    ribcage: 'wardengraft',
    snowdrops: 'mender',
  },
  HANGS = new Set(['husk', 'amber', 'heavy']);
function level(kind) {
  const map = { cell: 2, floor: () => 0, kind: () => 'outdoor', ceilingAt: () => 4.2 },
    q = podFrom(map, { x: 3, z: 3, hatch: kind, n: kind === 'gaunt' ? 3 : 1 }),
    v = makeHatchPod(q, new THREE.Texture()),
    body = () => ({ root: new THREE.Group(), pose() {} }),
    view = { map, lvl: { podViews: new Map([['a', v]]) }, scene: new THREE.Scene(), impacts: { burst() {}, spray() {} }, bodyFor: body, dropEnemy() {} },
    w = { player: { x: 3, z: 9 }, pods: {}, map: {}, time: 0 };
  v.group.position.set(3, q.stands ? 0 : q.top, 3);
  view.world = w;
  const at = (t, s) => {
    w.pods.a = s;
    w.time = t;
    updatePods(view, w, t);
    v.group.updateMatrixWorld(true);
  };
  return { v, at };
}
/** every corner that is drawn of what the pod has lost, or hangs in */
function corners(v) {
  const out = [],
    p = new THREE.Vector3();
  for (const o of [...v.petals, ...v.sacs.map((c) => c.cup), v.scraps, v.baked].filter(Boolean))
    o.traverseVisible((m) => {
      if (m.isMesh)
        for (let i = 0, a = m.geometry.attributes.position; i < a.count; i++) out.push(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).clone());
    });
  return out;
}

for (const [look, kind] of Object.entries(WHO))
  test(`${look}: it breaks, lies still, and is whole again when the level is`, () => {
    const { v, at } = level(kind),
      s = { stir: 1, due: 2.4, open: null, out: 0 };
    at(0, undefined);
    for (let t = 1; t < 2.4; t += 0.1) at(t, s);
    s.open = 2.4;
    for (const u of [0.02, 0.1, 0.3, 0.6, 1, 2, 4, 5]) {
      at(2.4 + u, s);
      const c = corners(v),
        low = Math.min(...c.map((p) => p.y));
      assert.ok(c.length > 100 && c.every((p) => Number.isFinite(p.x + p.y + p.z)), `${u} s: ${c.length} corners`);
      assert.ok(low > -0.12, `${u} s after it broke something of it is ${(-low).toFixed(2)} m under the floor`);
    }
    assert.ok(v.baked && !v.petals.length && !v.scraps, 'it lies still and is still moved');
    assert.ok(v.baked.children.length <= 3, `${v.baked.children.length} draws for what is left of one pod`);
    // between the knee and the top of a man's head there is nothing left in front of whoever came out
    const inTheWay = corners(v).filter((p) => p.y > 1.15 && p.y < 1.75 && Math.hypot(p.x - 3, p.z - 3) < 0.9);
    assert.equal(inTheWay.length, 0, `${inTheWay.length} corners of it hang where the player looks`);
    if (HANGS.has(look))
      assert.ok(
        corners(v).some((p) => p.y > 2),
        'nothing is left hanging',
      );
    // the level is begun again
    at(0.5, undefined);
    assert.ok(!v.baked && v.body.visible && v.body.children.every((m) => m.visible), 'it is not whole again');
    at(9, { stir: 8, due: 8, open: 8.8, out: 1 });
    assert.ok(corners(v).length > 100, 'and it does not break a second time');
  });
