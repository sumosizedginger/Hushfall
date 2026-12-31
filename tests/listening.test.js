// HER LISTENING POST (src/render/listening.js, operator.js, holes.js; Signal House, level 7). The owner, 2026-12-30: "This looks like a painted mural, not like someone at
// the glass. And your radio is laughable." So: the wall is open, what is behind it has depth, and she is a body that looks at whoever stands there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { doorAtCell } from '../src/engine/simcore.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { throughOf } from '../src/render/holes.js';
import { POST, wireless } from '../src/render/listening.js';
import { GLASS, Operator } from '../src/render/operator.js';
import { Kit } from '../src/render/props_quay.js';
import { WORKS } from '../src/render/quayworks.js';
import { Sight } from '../src/render/sight.js';
import { SignalView } from '../src/render/signalview.js';
import { nodeTextures } from '../tools/dev/raytrace.mjs';

const map = loadMapFile('maps/C1E1M07.json'),
  lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false }),
  scene = new THREE.Scene();
scene.add(lvl.group);
scene.updateMatrixWorld(true);
const look = (from, to) => {
  const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  return new THREE.Raycaster(new THREE.Vector3(...from), d.clone().normalize(), 0.01, 60)
    .intersectObject(lvl.group, true)
    .filter((h) => !h.object.material.transparent)[0]; // (the glass is clear)
};
/** every corner of the meshes under `o`, in the world */
const corners = (o) => {
  const out = [];
  o.updateWorldMatrix(true, true);
  o.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
  return out;
};

test('one looks through the wall into her real room, and out of it into the hall; to a body it is still a wall', () => {
  const into = look([35.6, 1.62, 37], [35.2, 1.9, 34]);
  assert.ok(into.distance > 12, `from the hall the eye is stopped after ${into.distance.toFixed(1)} m`);
  assert.ok(look([36, 1.6, 28], [35.7, 1.75, 33]).distance > 9, 'and from her room');
  for (const { at } of throughOf(map)) assert.equal(map.kind(...at), 'wall');
  const s = new Sight(map);
  for (const { at } of throughOf(map)) assert.ok(s.glass.has(at[1] * map.w + at[0]), 'what is behind it is not left out of the picture');
});
test('the set is a thing with parts, not a box: its front stands in many depths, and valves, coils and a horn rise over it', () => {
  const k = new Kit();
  wireless(k);
  const at = corners(k.group()),
    front = new Set(at.filter((p) => p.z > 0.15 && p.y < 0.72).map((p) => p.z.toFixed(3)));
  assert.ok(front.size > 20, `${front.size} depths`);
  assert.ok(Math.max(...at.map((p) => p.y)) > 1.3);
  assert.ok(at.filter((p) => p.y > 0.78).length > 1500);
});
test('she stands between her desk and her chair, as deep as a person, one palm on the glass, and no hand floats', () => {
  const o = new Operator();
  o.root.position.set(...POST.her);
  const all = corners(o.root),
    z = all.map((p) => p.z),
    y = all.map((p) => p.y);
  assert.ok(Math.max(...z) - Math.min(...z) > 0.5 && Math.max(...y) > 1.6 && Math.max(...y) < 1.85);
  assert.ok(Math.max(...z) < POST.glass.z && POST.glass.z - Math.max(...z) < 0.04, 'the palm is at the pane and not through it');
  assert.ok(Math.abs(POST.glass.z - POST.her[2] - GLASS) < 0.03);
  const body = corners(o.sway.children[0]).filter((_, i) => i % 3 === 0),
    hands = o.root.children.filter((m) => m.isMesh).slice(0, 2);
  assert.equal(hands.length, 2);
  for (const h of hands) {
    // (its wrist end: what of it lies nearest to the sleeve goes in under the cuff)
    const near = Math.min(...corners(h).map((p) => Math.min(...body.map((q) => q.distanceTo(p)))));
    assert.ok(near < 0.012, `a hand floats ${(near * 100).toFixed(1)} cm from its sleeve`);
  }
});
test('her head and her eyes go where the player goes; asked for less movement, she still looks', () => {
  for (const still of [false, true]) {
    const o = new Operator();
    o.root.position.set(...POST.her);
    const see = (x) => {
      for (let i = 0; i < 200; i++) o.update(i / 60, 1 / 60, [x, 1.62, 36], still);
      return o.head.rotation.y + o.eyes[0].ball.rotation.y;
    };
    const [l, r] = [see(33), see(36.6)];
    assert.ok(l < -0.3 && r > 0.3, `${l.toFixed(2)} ${r.toFixed(2)}`);
  }
});
test('she comes when somebody is in the hall, is there while the big one lives, and is gone when her door opens (and in a save made after that)', () => {
  const at = (view, w) => {
      view.update(w, 1 / 60);
      return view.her.root.visible;
    },
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    view = () => new SignalView(new THREE.Scene(), map, WORKS.C1E1M07, lvl),
    v = view();
  w.player.x = 6;
  at(v, w);
  assert.ok(v.her.root.position.y > 3, 'she is upstairs');
  w.player.x = 24;
  assert.equal(at(v, w), true);
  assert.equal(v.her.root.position.y, 0);
  w.switchState['fuse-bell'].used = true;
  for (let i = 0; i < 600; i++) w.tick++;
  assert.equal(at(v, w), true, 'the set is alive and she is still behind her glass: "I am not opening this door with him out there"');
  doorAtCell(w, ...WORKS.C1E1M07.herDoor).open = 0.2;
  at(v, w);
  w.tick += 120;
  assert.equal(at(v, w), false);
  assert.equal(at(view(), w), false, 'loaded');
});
test('from the hall she has a face and not a skull: the lamp over her leaves no black pits, and no wall ink is drawn across her', () => {
  // the owner, 2026-12-30: "Look at the eyes and nose". The lamp hangs over her head, and the level's corner lines filled what was left between her eyes
  const o = new Operator();
  o.root.position.set(...POST.her);
  o.root.updateMatrixWorld(true);
  const lamp = new THREE.Vector3(...POST.lamp),
    n = new THREE.Vector3(),
    p = new THREE.Vector3(),
    /** how much of the lamp the paint in this patch of her face takes, on average */
    light = (mesh, [x, y, r], front = 0.05) => {
      const { position: P, normal: N } = mesh.geometry.attributes,
        got = [];
      for (let i = 0; i < P.count; i++) {
        if (P.getZ(i) < front || Math.hypot(Math.abs(P.getX(i)) - x, P.getY(i) - y) > r) continue;
        p.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld);
        n.fromBufferAttribute(N, i).transformDirection(mesh.matrixWorld);
        got.push(Math.max(0, n.dot(p.subVectors(lamp, p).normalize())));
      }
      assert.ok(got.length > 8, `${got.length} corners`);
      return got.reduce((a, b) => a + b) / got.length;
    },
    head = o.head.children[0],
    brow = light(head, [0, 0.145, 0.015]);
  for (const [what, at] of Object.entries({ 'the pit of an eye': [0.0325, 0.087, 0.008], 'under her nose': [0, 0.064, 0.007] })) {
    const k = light(head, at) / brow;
    assert.ok(k > 0.5, `${what} takes ${k.toFixed(2)} of the light on her brow`);
  }
  for (const e of o.eyes) {
    const k = light(e.ball, [0, 0, 0.009], 0.008) / brow;
    assert.ok(k > 0.5, `an eye takes ${k.toFixed(2)} of the light on her brow`);
  }
  // and "now you can't see her nose at all": what the light no longer digs out is painted, dark enough to hold when it is five pixels wide
  const { position: P, color: C } = head.geometry.attributes,
    paint = (x0, x1, y0, y1) => {
      const got = [];
      for (let i = 0; i < P.count; i++) {
        const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
        if (z > 0.06 && x > x0 && x < x1 && y > y0 && y < y1) got.push(0.3 * C.getX(i) + 0.6 * C.getY(i) + 0.1 * C.getZ(i));
      }
      assert.ok(got.length > 3, `${got.length} corners`);
      return got.reduce((a, b) => a + b) / got.length;
    },
    bridge = paint(-0.004, 0.004, 0.076, 0.104);
  for (const [what, patch] of Object.entries({ 'under its tip': [-0.012, 0.012, 0.059, 0.067], 'its side away from the lamp': [0.0115, 0.018, 0.074, 0.09] })) {
    const k = paint(...patch) / bridge;
    assert.ok(k < 0.5, `her nose does not show: ${what} is ${k.toFixed(2)} as light as its bridge`);
  }
  o.root.traverse((m) => {
    if (!m.isMesh) return;
    const shader = { uniforms: {}, fragmentShader: '#include <common>\n#include <opaque_fragment>' };
    m.material.onBeforeCompile(shader);
    assert.match(shader.fragmentShader, /gl_FragColor\.a = 0\.30/, 'a person is inked as a person (entityflag.js)');
  });
});
