// Render-side contracts that need no GPU: the level mesh builder runs headless (Three.js scene graph only), so structure can be asserted.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildLevel } from '../src/render/levelmesh.js';
import { SECRET_TELL } from '../src/engine/defs.js';
import { doorSize } from '../src/render/secretdoor.js';
import { shippedMap } from './helpers.js';

const tex = new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.Texture()) });
const level = buildLevel(shippedMap(), tex);
const countMeshes = (root) => {
  let n = 0;
  root.traverse((o) => {
    if (o.isMesh) n++;
  });
  return n;
};

// PT-015: the owner finished the Chandlery with "no sign of a secret"; the earlier test here held the tell to "thin and faint: a hint, not a sign"
// and let a 5 cm hairline at 32% stand. It is now held to a floor instead.
const bbox = (mesh) => {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox;
};
test('a secret panel is a hidden DOOR on each open side: a slab whose courses do not line up, light leaking out of the gap round it, and a pool of light on the floor; a cracked one has its crack instead; ordinary doors have neither', () => {
  const glow = (g) => g.children.filter((c) => c.isMesh && c.material.blending === THREE.AdditiveBlending),
    brightest = (m) => Math.max(...m.geometry.getAttribute('color').array);
  const hut = level.doorViews.get('4,22'),
    rope = level.doorViews.get('40,5'),
    { w, h } = doorSize(hut.userData.span + 0.05);
  for (const [name, p] of [
    ['hut', hut],
    ['rope store', rope],
  ]) {
    assert.equal(glow(p).length, 1, name + ': one merged mesh of light rides with the panel');
    assert.ok(brightest(glow(p)[0]) >= 0.8, name + ': bright enough to find (the owner missed a quiet one)');
    const bb = bbox(glow(p)[0]);
    assert.ok(bb.max.y - bb.min.y > 1.8, name + ': as tall as a door: ' + (bb.max.y - bb.min.y));
  }
  // the slab: two quads (the dark gap and the door) on each open side, on top of the panel's own wall
  const quads = (p) => p.children.find((c) => c.material.blending !== THREE.AdditiveBlending).geometry.index.count / 6;
  assert.equal(quads(hut) - quads(rope), 4, 'a gap and a slab on the hut side and on the loft side');
  assert.ok(w >= 1.1 && h >= 1.9, 'a person fits through it');
  assert.ok(SECRET_TELL.slip.every((v) => v > 0.05), 'its courses are out of line with the wall');
  // the light leaks unevenly (a strip light has one brightness), and every glow ends at nothing
  const col = [...glow(hut)[0].geometry.getAttribute('color').array].filter((_, i) => i % 3 === 0);
  assert.ok(new Set(col.map((v) => v.toFixed(2))).size > 10 && Math.min(...col) === 0);
  const spill = level.group.children.filter((c) => c.isMesh && c.material.blending === THREE.AdditiveBlending && bbox(c).max.y - bbox(c).min.y < 1e-6);
  assert.equal(spill.length, 3, 'one flat mesh of light on the floor for each secret panel (the net loft, the rope store and the clerk of tickets)');
  const floorY = bbox(spill[0]).min.y;
  assert.ok(floorY > 0 && floorY < 0.2, 'just above the floor: ' + floorY);
  const door = level.doorViews.get('7,19');
  assert.ok(door && !door.children.some((c) => c.material?.blending === THREE.AdditiveBlending));
});

test('rooms are lit differently: warm oil lamps, cold customs tubes and teal pods (audit F10)', () => {
  const hues = new Set(level.lights.map((l) => l.color.getHex()));
  for (const c of [0xffb060, 0xa8dcff, 0x50ffd8]) assert.ok(hues.has(c), 'a light of colour ' + c.toString(16));
});

test('static scene budget: the merged level stays small (regression guard; real draw calls are measured in the browser check)', () => {
  const n = countMeshes(level.group);
  // (2026-12-26: 259 and then two secret rooms, 18 between them; sight.js leaves a room out of the picture while its walls hide it)
  assert.ok(n < 280, `level scene has ${n} meshes`);
});

// ---- Gate 2 terrain: the level mesh builder understands heights, sectors, hazards, switches and closets
import { parseMap } from '../src/engine/mapformat.js';
const kitMap = () =>
  parseMap({
    format: 1,
    id: 'R1',
    version: 1,
    name: 'Render kit',
    ceilingHeight: 6,
    grid: ['############', '#..........#', '#...#X#....#', '#..........#', '############'],
    heights: ['............', '.......12344', '............', '............', '............'],
    fx: ['............', '............', '.ww.........', '.xx.........', '............'],
    sectors: [{ id: 'lift', cells: [[8, 3]], low: 0, high: 1, speed: 1 }],
    closets: [{ at: [5, 2] }],
    doors: [],
    entities: [
      { type: 'player', at: [1, 1] },
      { type: 'exit', at: [10, 3] },
      { type: 'switch', id: 's', at: [3, 3], wall: 'south', do: [{ open: [5, 2] }, { sector: { id: 'lift', to: 'high' } }] },
      { type: 'prop', kind: 'cart', at: [2, 1] },
      { type: 'prop', kind: 'cradle', at: [9, 1] },
      { type: 'prop', kind: 'lantern', at: [1, 3] },
    ],
  });
test('terrain level mesh: risers for the stairs, a moving-floor group per sector, hazard overlays, a switch panel, a closet that looks like wall, a lantern light', () => {
  const m = kitMap(),
    lv = buildLevel(m, tex);
  assert.equal(lv.sectorViews.length, 1);
  assert.ok(lv.sectorViews[0].children.length >= 2, 'top + skirts');
  assert.ok(lv.fxMats.w && lv.fxMats.x, 'wading and toxic overlays');
  assert.equal(lv.switchViews.size, 1);
  assert.ok(lv.switchViews.get('s').lamp.material.color, 'lamp colour is per panel');
  assert.ok(lv.doorViews.get('5,2'), 'the closet has a panel that opens like a door');
  assert.ok(lv.exitViews.get('exit0'));
  assert.ok(lv.lights.length >= 2, 'lantern and cradle lights: ' + lv.lights.length);
  let tris = 0;
  lv.group.traverse((o) => {
    if (o.isMesh) tris += (o.geometry.index?.count ?? 0) / 3;
  });
  assert.ok(tris > 60, 'geometry exists: ' + tris);
  let bad = 0;
  lv.group.traverse((o) => {
    if (o.isMesh) for (const v of o.geometry.attributes.position.array) if (!Number.isFinite(v)) bad++;
  });
  assert.equal(bad, 0, 'no NaN in any vertex');
});
test('flat maps build exactly as before (no sector groups, no overlays, no switch views)', () => {
  assert.equal(level.sectorViews.length, 0);
  assert.deepEqual(Object.keys(level.fxMats), []);
  assert.equal(level.switchViews.size, 0);
});
