// REGRESSION PROTECTION for the grounding fix (PT-001 / PT-002; design/history/REPAIR_PLAN.md WP2). The census proves every enemy is drawn on the
// sim's ground; these two things were never asserted:
// 1. the drawn FLOOR surface is where the sim says the floor is (every shipped map, every walkable cell, plus each moving floor at both ends of its
// travel);
// 2. pickups stand on the sim's ground and none stands on a moving floor (the sim sets a pickup's y once; a deck that carries it would leave it
// floating or buried).
// The level mesh is built in Node with stub textures (geometry only) and ray-cast straight down from just above the sim's floor: the first opaque
// upward-facing surface hit must BE the floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { buildLevel } from '../src/render/levelmesh.js';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, step } from '../src/engine/world.js';
import { floorAt, groundAt } from '../src/engine/terrain.js';
import { PROPS } from '../src/engine/defs.js';
import { ROOT } from './helpers.js';

// FREEZE F15 (round 1, Gemini 8): `npm test` used to cast about 1.2 million rays over all 68 maps (6 to 9 minutes) and so was skipped. The default is
// now a sample that covers a moving floor (C1E1M06, C1E2M06), tall heights and open sky (C1E4M07, C2M21), cars (C2M20) and the tide (C2M28).
const FULL = !!process.env.FULL_AUDIT,
  SMOKE = ['C1E1M06', 'C1E2M06', 'C1E4M07', 'C2M20', 'C2M21', 'C2M28'];
const TOL = 0.02; // metres: flat quads at a cell's floor height; nothing else is expected between the sim and the mesh
const ids = fs
  .readdirSync(path.join(ROOT, 'maps'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.replace('.json', ''))
  .sort()
  // FLOOR_MAPS=C2M05,C2M01 checks just those; FULL_AUDIT=1 checks all 68 (about 8 minutes: `npm run verify` and the regeneration set it); the default
  // is the six-map smoke sample
  .filter((id) => (process.env.FLOOR_MAPS ? process.env.FLOOR_MAPS.split(',').includes(id) : FULL || SMOKE.includes(id)));
const load = (id) => parseMap(JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', id + '.json'), 'utf8')));
const stubTex = () => new Proxy({}, { get: () => new THREE.Texture() });
const OFFSETS = [
  [0, 0],
  [0.6, 0.6],
  [-0.6, 0.6],
  [0.6, -0.6],
  [-0.6, -0.6],
]; // metres from a cell centre (a cell is 2 m)

/** the first opaque, upward-facing surface below (x, fromY, z) in the level's static meshes, or null */
function surfaceBelow(root, x, fromY, z) {
  const rc = new THREE.Raycaster(new THREE.Vector3(x, fromY, z), new THREE.Vector3(0, -1, 0), 0, 60);
  for (const h of rc.intersectObject(root, true)) {
    const m = h.object.material;
    // (PT-021: the Vael's growth is dressing that stands on the floor on purpose)
    if (m?.transparent || m?.visible === false || h.object.userData?.dressing) continue;
    if (h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.5) return h.point.y;
  }
  return null;
}
/**
 * the same answer as surfaceBelow, fast (2026-11-28: the full audit cast 1.2 million rays, each against every triangle of the merged level: 18 of
 * the suite's 19 minutes). Built once per configuration: every triangle of an opaque, visible-material, non-dressing mesh whose face looks up
 * (world normal y > 0.5, the same test) is binned by the 2 m cells its xz box touches; a query takes the highest such surface at or below fromY.
 * Front-side materials are hit from above only when the face looks up, which is exactly the set kept here.
 */
function floorIndex(root, cell = 2) {
  root.updateMatrixWorld(true);
  const bins = new Map(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    n = new THREE.Vector3(),
    e1 = new THREE.Vector3(),
    e2 = new THREE.Vector3();
  // (visible: what a crane's load leaves on the ground is built with the level and hidden until it has come down, so nobody sees it there)
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (Array.isArray(m) || m?.transparent || m?.visible === false || o.userData?.dressing) return;
    const pos = o.geometry.attributes.position,
      idx = o.geometry.index,
      tris = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < tris; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3,
        i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1,
        i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      const len = n.length();
      if (len < 1e-12 || n.y / len <= 0.5) continue;
      const tri = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
      const x0 = Math.floor(Math.min(a.x, b.x, c.x) / cell),
        x1 = Math.floor(Math.max(a.x, b.x, c.x) / cell),
        z0 = Math.floor(Math.min(a.z, b.z, c.z) / cell),
        z1 = Math.floor(Math.max(a.z, b.z, c.z) / cell);
      for (let i = x0; i <= x1; i++)
        for (let j = z0; j <= z1; j++) {
          const k = i * 100003 + j;
          let l = bins.get(k);
          if (!l) bins.set(k, (l = []));
          l.push(tri);
        }
    }
  });
  return (x, fromY, z) => {
    const l = bins.get(Math.floor(x / cell) * 100003 + Math.floor(z / cell));
    let best = null;
    for (const t of l ?? []) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = t;
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-14) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d,
        v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d,
        w = 1 - u - v;
      if (u < -1e-9 || v < -1e-9 || w < -1e-9) continue;
      const y = u * ay + v * by + w * cy;
      if (y <= fromY + 1e-9 && (best === null || y > best)) best = y;
    }
    return best;
  };
}
const nearProp = (map, x, z) =>
  map.props.some((p) => Math.hypot(p.x - x, p.z - z) < (PROPS[p.kind]?.radius ?? 0) + 1.0) ||
  [...map.doors.values()].some((d) => Math.abs((d.cx + 0.5) * map.cell - x) < 2.2 && Math.abs((d.cz + 0.5) * map.cell - z) < 2.2);

/** every walkable, non-sector cell: the drawn floor under each sample vs the sim's floor; returns { n, bad[] } */
function judgeStatic(map, lv, w, shift = 0, below = floorIndex(lv.group)) {
  lv.group.updateMatrixWorld(true);
  const bad = [];
  let n = 0;
  for (let cz = 0; cz < map.h; cz++)
    for (let cx = 0; cx < map.w; cx++) {
      const k = map.kind(cx, cz);
      if (k === 'wall' || k === 'water' || k === 'void' || map.sectorAt(cx, cz) >= 0) continue; // (open sky has no floor to draw: PT-032)
      for (const [ox, oz] of OFFSETS) {
        const x = (cx + 0.5) * map.cell + ox,
          z = (cz + 0.5) * map.cell + oz;
        if (nearProp(map, x, z)) continue;
        const sim = floorAt(w, x, z),
          drawn = below(x, sim + 0.6, z);
        n++;
        if (drawn === null || Math.abs(drawn - shift - sim) > TOL)
          bad.push(`${map.id} cell ${cx},${cz}: sim floor ${sim.toFixed(2)}, drawn ${drawn === null ? 'none' : (drawn - shift).toFixed(2)}`);
      }
    }
  return { n, bad };
}

test('the drawn floor is where the sim says it is: every walkable cell of every shipped map (5 samples per cell), within 2 cm', () => {
  let total = 0;
  const bad = [];
  for (const id of ids) {
    const map = load(id),
      w = createWorld(map, { seed: 1 }),
      lv = buildLevel(map, stubTex()),
      r = judgeStatic(map, lv, w);
    total += r.n;
    bad.push(...r.bad);
  }
  assert.ok(total > (process.env.FLOOR_MAPS ? 500 : 5000), `the check must actually sample the maps (${total} samples)`);
  assert.equal(bad.length, 0, `${bad.length} of ${total} samples disagree, e.g. ${bad.slice(0, 4).join(' | ')}`);
});

test("moving floors: the drawn deck sits at the sim's height at both ends of its travel (M05 car 2 m / 4 m, M06 ramp 0.5 m / 4 m)", () => {
  let decks = 0;
  const bad = [];
  for (const id of ids) {
    const map = load(id);
    if (!map.sectors.length) continue;
    const w = createWorld(map, { seed: 1 }),
      lv = buildLevel(map, stubTex());
    map.sectors.forEach((sd, i) => {
      for (const h of [sd.low, sd.high]) {
        w.sectors[i].h = h;
        lv.sectorViews[i].position.y = h; // exactly what GameView does each frame (view.js: v.position.y = s.h)
        lv.group.updateMatrixWorld(true);
        for (const [cx, cz] of sd.cells) {
          const x = (cx + 0.5) * map.cell,
            z = (cz + 0.5) * map.cell,
            sim = floorAt(w, x, z),
            drawn = surfaceBelow(lv.group, x, sim + 0.6, z);
          decks++;
          if (drawn === null || Math.abs(drawn - sim) > TOL)
            bad.push(`${id} ${sd.id} at ${h} m, cell ${cx},${cz}: sim ${sim.toFixed(2)}, drawn ${drawn === null ? 'none' : drawn.toFixed(2)}`);
        }
      }
    });
  }
  assert.ok(decks >= 30, `moving floors were sampled (${decks})`);
  assert.equal(bad.length, 0, bad.slice(0, 4).join(' | '));
});

test('the floor check can fail: a level mesh lifted 0.2 m is caught (mutation; a flat map, the raised gallery and the funicular hill)', () => {
  for (const id of ['C1E1M01', 'C1E1M02', 'C1E1M05']) {
    const map = load(id),
      w = createWorld(map, { seed: 1 }),
      lv = buildLevel(map, stubTex());
    lv.group.position.y = 0.2;
    const r = judgeStatic(map, lv, w, 0);
    assert.ok(r.bad.length > r.n * 0.9, `${id}: a floor drawn 0.2 m too high must be reported (${r.bad.length} of ${r.n})`);
  }
});

test('pickups stand on the sim ground, and a pickup on a moving floor rides it (the sim re-seats pickups every tick, audit A22)', () => {
  let n = 0;
  const bad = [];
  for (const id of ids) {
    const map = load(id),
      w = createWorld(map, { seed: 1 });
    for (const it of w.pickups) {
      n++;
      const g = groundAt(w, it.x, it.z, 0.3);
      if (Math.abs((it.y ?? 0) - g) > TOL) bad.push(`${id} pickup ${it.id} (${it.kind}): y ${(it.y ?? 0).toFixed(2)}, ground ${g.toFixed(2)}`);
    }
  }
  assert.ok(n > (process.env.FLOOR_MAPS ? 0 : FULL ? 300 : 100), `pickups were checked (${n})`);
  assert.equal(bad.length, 0, bad.slice(0, 4).join(' | '));
  // M05's winch cage with a pickup added on it: it must follow the car up
  const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', 'C1E1M05.json'), 'utf8')),
    car = src.sectors[0],
    [cx, cz] = car.cells[0];
  src.entities.push({ type: 'pickup', kind: 'health_small', at: [cx, cz] });
  const map = parseMap(src),
    w = createWorld(map, { seed: 1 }),
    it = w.pickups.find((p) => Math.floor(p.x / map.cell) === cx && Math.floor(p.z / map.cell) === cz);
  assert.ok(it, 'the test pickup exists');
  const [from, to] = Math.abs(w.sectors[0].h - car.low) < TOL ? [car.low, car.high] : [car.high, car.low];
  assert.ok(Math.abs(it.y - from) < TOL, 'it starts on the car');
  w.sectors[0].h = to;
  w.sectors[0].target = to;
  step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0 });
  assert.ok(Math.abs(it.y - to) < TOL, `the pickup rides the car: y ${it.y}, deck ${to}`);
});

test("the fast floor index gives the ray cast's answer, sample for sample (it replaced it in the full audit; a flat map, heights, sky, a tide)", () => {
  for (const id of ['C1E1M01', 'C1E4M07', 'C2M21', 'C2M28']) {
    const map = load(id),
      lv = buildLevel(map, stubTex()),
      below = floorIndex(lv.group);
    let n = 0;
    for (let cz = 0; cz < map.h; cz += 3)
      for (let cx = 0; cx < map.w; cx += 3)
        for (const [ox, oz] of OFFSETS) {
          const x = (cx + 0.5) * map.cell + ox,
            z = (cz + 0.5) * map.cell + oz,
            y0 = 30,
            ray = surfaceBelow(lv.group, x, y0, z),
            fast = below(x, y0, z);
          n++;
          assert.ok(ray === null ? fast === null : fast !== null && Math.abs(ray - fast) < 1e-4, `${id} ${x},${z}: ray ${ray}, index ${fast}`);
        }
    assert.ok(n > 300, `${id}: ${n} samples`);
  }
});
