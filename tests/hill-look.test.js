// LAMPLIGHTER HILL, WHAT IS SEEN (src/render/hillview.js, works_hill.js): a lamp you light is answered by a window in the town, and every window is on a house.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { ANSWER, HillView, answering, greyAt } from '../src/render/hillview.js';
import { WORKS } from '../src/render/quayworks.js';
import { cliffs, edgesOf } from '../src/render/props_hill.js';
import { TICK } from '../src/engine/defs.js';

const map = loadMapFile('maps/C1E1M05.json'),
  W = WORKS.C1E1M05,
  view = () => new HillView(new THREE.Scene(), map, W, { lights: [], group: new THREE.Group() }, { tex: {}, impacts: null, rnd: () => 0.5 });

test('nine lamps, nine windows, no two of them the same, all of them on the dark town over the water', () => {
  const list = answering(
    map.scenery.filter((s) => s.kind === 'town'),
    map.hill.lamps.length,
  );
  assert.equal(map.hill.lamps.length, 9);
  assert.equal(new Set(list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)).size, 9);
  assert.ok(list.every((p) => Number.isFinite(p.x + p.y + p.z)));
});
test('a lamp burns at once; its window answers after a breath, and not before', () => {
  const v = view(),
    w = createWorld(map, { seed: 1 });
  w.tick = 1000;
  w.hill = { lit: { 2: 1000 } };
  const after = (s) => ((w.tick = 1000 + Math.round(s / TICK)), v.update(w));
  after(0.5);
  assert.ok(v.lamps[2].fire.visible && !v.lamps[1].fire.visible, 'that one, and only that one');
  assert.ok(!v.windows[2].m.visible, 'nobody is that quick to a window');
  after(ANSWER.window + 1);
  assert.deepEqual(
    v.windows.map((q, i) => (q.m.visible ? i : -1)).filter((i) => i >= 0),
    [2],
  );
});
test('the beacon lit, everything that still hangs goes grey', () => {
  const w = createWorld(map, { seed: 1 }),
    p = map.props.find((q) => q.kind === 'pod');
  w.tick = 5000;
  assert.equal(greyAt(w, p.x, p.z), 0);
  w.hill = { lit: {}, beacon: 1000 };
  assert.ok(greyAt(w, p.x, p.z) > 0.9);
});
test('the face of a cliff puts nothing where a head goes, also where a stair climbs beside it', () => {
  const low = [];
  // (a stand-in for the kit: it keeps the place of every rock)
  const k = new Proxy({}, { get: (_, name) => (...a) => name === 'add' && a[1]?.type === 'DodecahedronGeometry' && low.push(a[3][1] - a[1].parameters.radius * 0.8 - cur.near) }); // prettier-ignore
  let cur = null;
  for (const e of edgesOf(map, 1.2)) {
    cur = e;
    assert.ok(e.near >= e.low);
    cliffs(k, [e]);
  }
  assert.ok(low.length > 40, 'rocks: ' + low.length);
  assert.ok(Math.min(...low) > 2.2, 'the lowest hangs ' + Math.min(...low).toFixed(2) + ' m over the ground');
});

test('the crosshair on a dead lamp or on the basket, one flare from the hip: it burns, from close by and from thirty metres off', () => {
  // [the cell you stand on, which lamp (9 = the beacon)]: near and far, up and down. Without wickAhead (engine/hill.js) the far ones fly a metre under the pane
  const from = [[23, 63, 0], [28, 7, 4], [41, 12, 5], [16, 46, 1], [19, 44, 1], [43, 63, 9], [44, 64, 9], [50, 42, 9]]; // prettier-ignore
  const H = map.hill,
    out = [];
  for (const [cx, cz, i] of from) {
    const w = createWorld(map, { seed: 7, difficulty: 'normal' }),
      q = [...H.lamps, H.beacon][i],
      [x, y, z] = [cx * 2 + 1, map.floor(cx, cz), cz * 2 + 1];
    w.enemies.length = 0;
    Object.assign(w.player, { x, y, z, weapon: 'flare', yaw: Math.atan2(x - q[0], z - q[2]) });
    w.player.pitch = Math.atan2(q[1] - y - 1.6, Math.hypot(q[0] - x, q[2] - z));
    w.player.ammo.flare = 5;
    let lit = false;
    for (let t = 0; t < 200 && !lit; t++) {
      step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: t > 30 && t < 34 });
      lit = drainEvents(w).some((e) => (i === 9 ? e.type === 'beacon_lit' : e.type === 'lamp_lit' && e.i === i));
    }
    if (!lit) out.push([cx, cz, i].join(','));
  }
  assert.deepEqual(out, []);
});
