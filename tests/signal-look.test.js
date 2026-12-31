// HOW THE SIGNAL HOUSE LOOKS WHEN IT WAKES (src/render/signalview.js, signalkit.js): dead until its fuse is in, then brighter wing by wing; the glow round a valve is bigger
// than its glass; whoever sits in the window is there, and is gone when the set is alive. The rules themselves are tests/wings.test.js.
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { WORKS } from '../src/render/quayworks.js';
import { SignalView, STRIKE, strike } from '../src/render/signalview.js';
import { POST } from '../src/render/listening.js';
import { dialsOf, rack, valvesOf } from '../src/render/signalkit.js';

const map = loadMapFile('maps/C1E1M07.json'),
  tex = new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.Texture()) }),
  lvl = buildLevel(map, tex),
  scene = new THREE.Scene(),
  view = new SignalView(scene, map, WORKS.C1E1M07, lvl),
  at = (over = {}) => Object.assign(createWorld(map, { seed: 1, difficulty: 'easy' }), { tick: 6000 }, over),
  burning = (wing) => lvl.swing.lamps.filter((l) => l.light.userData.wing === wing && l.light.userData.base > 0).length;

test('a lamp stutters, catches, burns too bright and settles; with the flashes turned down it only rises', () => {
  assert.equal(strike(0), 0);
  assert.ok(strike(STRIKE.stutter) > 1.7);
  assert.ok(Math.abs(strike(5) - 1) < 0.01);
  let last = 0;
  for (let u = 0.01; u < STRIKE.stutter; u += 0.01) {
    assert.ok(strike(u, 3, true) >= last);
    last = strike(u, 3, true);
  }
});

test('every wing has lamps, all of them dead before its fuse; a fuse lights its own wing and no other', () => {
  const w = at();
  view.update(w, 0.016);
  for (const id of ['hall', 'dorm', 'loft']) assert.equal(burning(id), 0, id);
  assert.equal(view.bulbs.visible, false);
  w.wings = { on: { hall: 0 } };
  view.update(w, 0.016);
  assert.ok(burning('hall') >= 5, `${burning('hall')} lamps in the hall`);
  assert.equal(burning('dorm') + burning('loft'), 0);
  assert.equal(view.bulbs.visible, true);
});

test('no more lamps than the shader has room for in any wing', () => {
  for (const V of view.wings) assert.ok(V.lamps.length > 0 && V.lamps.length <= 16, V.id);
});

test('the glow is not inside the glass: round every valve it is wider than the glass, and before every dial it stands proud of the face', () => {
  const m = new THREE.Matrix4(),
    s = new THREE.Vector3(),
    size = view.valves.map((v) => s.setFromMatrixScale(m.copy(v.m)).toArray());
  const valves = size.filter((q) => q[1] > 0.13),
    dials = size.filter((q) => q[2] < 0.02);
  assert.equal(valves.length + dials.length, size.length);
  // (an octahedron split once is 0.86 of its radius at its flattest; the widest glass is 0.052)
  for (const q of valves) assert.ok(q[0] * 0.86 > 0.052, `a glow of ${q[0]}`);
  for (let seed = 1; seed < 12; seed++) {
    assert.ok(valvesOf(seed).length + dialsOf(seed).length > 0, `rack ${seed} has something that glows`);
    for (const p of dialsOf(seed)) assert.ok(Math.abs(p[2]) > 0.2505);
  }
  assert.ok(dials.length > 0);
});

test('a rack stays cheap: under 9,000 triangles', () => {
  for (const seed of [1, 2, 5]) {
    let n = 0;
    rack(tex, seed).traverse((o) => o.isMesh && (n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3));
    assert.ok(n < 9000, `rack ${seed}: ${n}`);
  }
});

test('she stands at the window over the porch until you are inside, then at the glass of the hall (when she leaves it: listening.test.js): the same woman, and the same set', () => {
  const v = new SignalView(new THREE.Scene(), map, WORKS.C1E1M07, lvl),
    w = at({ tick: 0 });
  v.update(w, 0.016);
  const P = WORKS.C1E1M07.porch,
    pos = v.her.root.position;
  assert.ok(v.her.root.visible && pos.x > P.x && pos.x < P.x + 1 && Math.abs(pos.z - P.z) < 1 && Math.abs(pos.y - P.y) < 0.2, 'over the porch, behind its glass');
  const out = new THREE.Vector3(0, 0, 1).transformDirection(v.her.root.matrixWorld);
  assert.ok(out.x < -0.99, 'she looks down the path');
  w.player.x = WORKS.C1E1M07.porch.x + 6;
  v.update(w, 0.016);
  assert.ok(v.her.root.visible && Math.abs(pos.x - POST.her[0]) < 0.01 && Math.abs(pos.z - POST.her[2]) < 0.01);
  // ("Updated one of the models for the radio, but not the other", the owner, 2026-12-30: whatever is drawn twice is one drawing)
  for (const f of ['porchwindow.js', 'listening.js']) assert.match(fs.readFileSync('src/render/' + f, 'utf8'), /^ {2}wireless\(k\);$/m, f);
});

test('the breaker: the water is full of blue fire while it is live, and dark after', () => {
  const w = at({ wings: { on: {}, live: 5990 } });
  view.update(w, 0.016);
  assert.ok(view.blue[0].userData.base > 0 && view.pool.visible);
  w.tick += 60 * 60;
  view.update(w, 0.016);
  assert.equal(view.blue[0].userData.base, 0);
  assert.ok(view.arcs.every((a) => !a.visible) && !view.pool.visible);
});
