// WHAT STOPS YOU IS WHERE YOU SEE IT (the owner, 2026-12-30, at the workbench of Signal House: "Why can I not walk all the way to the wall?"). A set piece is drawn by
// src/render and its body stands in the map (`solid`, `post`): a bench 60 cm deep held everybody 1.9 m from its wall. Here the two are laid over one another.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { blockedCircle } from '../src/engine/simcore.js';
import { inProp } from '../src/engine/smash.js';
import { PROPS } from '../src/engine/defs.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { gateAt, GATE_WALL } from '../src/render/passage.js';

const R = 0.35,
  /** metres of nothing in front of a thing that still feel like the thing */
  AIR = 0.45,
  bodies = (map) => map.props.filter((p) => ['solid', 'post'].includes(p.kind));

/** the edge of what stops you: points on it and which way is out */
function rim(p) {
  if (!p.body)
    return Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]).map(([c, s]) => [
      p.x + c * PROPS[p.kind].radius,
      p.z + s * PROPS[p.kind].radius,
      c,
      s,
    ]);
  return p.body.flatMap(([x0, z0, x1, z1]) =>
    [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((t) => {
      const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
      return [[x, z0, 0, -1], [x, z1, 0, 1], [x0, z, -1, 0], [x1, z, 1, 0]]; // prettier-ignore
    }),
  );
}

/** places on the edge of what stops you, where somebody can stand, with how far the nearest drawn thing is from each */
function air(map) {
  const tex = new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.Texture()) }),
    lvl = buildLevel(map, tex),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    all = bodies(map),
    seen = all.map(() => []),
    v = [0, 1, 2].map(() => new THREE.Vector3()),
    M = new THREE.Matrix4();
  lvl.group.updateMatrixWorld(true);
  lvl.group.traverse((o) => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.position,
      ix = o.geometry.index;
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
      if (o.isInstancedMesh) o.getMatrixAt(q, M);
      else M.identity();
      M.premultiply(o.matrixWorld);
      for (let i = 0, n = ix ? ix.count : a.count; i < n; i += 3) {
        v.forEach((p, j) => p.fromBufferAttribute(a, ix ? ix.getX(i + j) : i + j).applyMatrix4(M));
        const L = Math.max(v[0].distanceTo(v[1]), v[0].distanceTo(v[2]), v[1].distanceTo(v[2]));
        if (L > 12) continue;
        all.forEach((p, k) => {
          if (Math.hypot(v[0].x - p.x, v[0].z - p.z) > L + 2) return;
          const f = map.floor(Math.floor(p.at[0]), Math.floor(p.at[1])),
            m = Math.min(40, Math.ceil(L / 0.12));
          for (let r = 0; r <= m; r++)
            for (let s = 0; s <= m - r; s++) {
              const [x, y, z] = ['x', 'y', 'z'].map((c) => v[0][c] + ((v[1][c] - v[0][c]) * r + (v[2][c] - v[0][c]) * s) / m);
              if (y > f + 0.15 && y < f + 1.7 && Math.hypot(x - p.x, z - p.z) < 2) seen[k].push([x, z]);
            }
        });
      }
    }
  });
  const out = [];
  all.forEach((p, k) => {
    let worst = 0;
    for (const [x, z, c, s] of rim(p)) {
      if (blockedCircle(w, x + c * (R + 0.06), z + s * (R + 0.06), R, w.player)) continue;
      worst = Math.max(worst, Math.min(9, ...seen[k].map((q) => Math.hypot(q[0] - x, q[1] - z))));
    }
    if (worst > AIR) out.push(`${map.id} ${p.kind} ${p.at}: ${worst.toFixed(2)} m of nothing`);
  });
  return out;
}

// (only what the level mesh draws: a crane, a yew, a car are put up by views of their own and are judged in play)
for (const id of ['C1E1M05', 'C1E1M07', 'C1E1S01'])
  test(`${id}: nothing you cannot see stops you before a bench, a bed, a hut`, () => {
    const map = loadMapFile(`maps/${id}.json`);
    assert.ok(bodies(map).length > 0);
    assert.deepEqual(air(map), []);
  });

test('the measure sees the fault it is for: her workbench as it was, the round body of a whole cell', () => {
  const src = JSON.parse(fs.readFileSync('maps/C1E1M07.json', 'utf8'));
  for (const e of src.entities) delete e.body;
  fs.mkdirSync('node_modules/.cache', { recursive: true });
  const f = `node_modules/.cache/bodies-${process.pid}.json`;
  fs.writeFileSync(f, JSON.stringify(src));
  const found = air(loadMapFile(f));
  fs.rmSync(f);
  assert.ok(
    found.some((s) => s.includes('31,18')),
    found.join(' '),
  );
});

test('a body of its own: you walk up to it from every side, a shot goes past it, and it stays inside its cell', () => {
  let n = 0;
  for (const f of fs.readdirSync('maps')) {
    const map = loadMapFile('maps/' + f),
      S = map.cell;
    for (const p of map.props) {
      if (!p.body) continue;
      n++;
      const [cx, cz] = p.at.map(Math.floor);
      assert.ok(PROPS[p.kind].radius > 0, 'only a thing that stops you has a body');
      for (const [x0, z0, x1, z1] of p.body)
        assert.ok(x0 < x1 && z0 < z1 && x0 >= cx * S && x1 <= (cx + 1) * S && z0 >= cz * S && z1 <= (cz + 1) * S, `${f} ${p.at}: ${p.body}`);
    }
  }
  assert.ok(n >= 10);
  const map = loadMapFile('maps/C1E1M07.json'),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    bench = map.props.find((p) => p.kind === 'solid' && p.at[0] === 31 && p.at[1] === 18);
  assert.ok(!blockedCircle(w, 63, 37.02, R, w.player), 'you stand at the bench');
  assert.ok(blockedCircle(w, 63, 36.9, R, w.player), 'and not in it');
  assert.ok(inProp(w, bench, 63, 0.5, 36.4) && !inProp(w, bench, 63, 0.5, 37));
});

test('the way out of every level stands against something ("You need to fix this door, lol")', () => {
  for (const f of fs.readdirSync('maps')) {
    const map = loadMapFile('maps/' + f);
    if (f === 'C1E4M04.json') continue; // (the middle of a round hall, no wall for ten metres: to be mended when that level is rebuilt)
    for (const e of map.exits) {
      if (map.scenery.some((s) => s.kind === 'ferry' && Math.abs(s.x - e.x) < 0.1)) continue; // (it is her side it stands against)
      const g = gateAt(map, e),
        [bx, bz] = [g.x + Math.cos(g.rot) * 0.6, g.z - Math.sin(g.rot) * 0.6].map((q) => Math.floor(q / map.cell)),
        foot = map.floor(...e.at.map(Math.floor));
      assert.ok(map.kind(bx, bz) === 'wall' || map.floor(bx, bz) - foot >= GATE_WALL, `${f} ${e.id}: the gate stands in the open`);
    }
  }
});
