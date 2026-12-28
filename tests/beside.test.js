// WHAT STANDS BESIDE THE WAY (src/render/beside.js): it is drawn and nothing more, so it may never be in anybody's way, never hang over a door, a window or the wall of a
// secret, never lie where somebody walks, and never cost the level its frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BESIDE, PROUD, faceOf, makeBeside } from '../src/render/beside.js';
import { loadMapFile } from '../src/engine/harness.js';
import { bareUpTo, levelRays } from '../tools/dev/blank-walls.mjs';

const STEP = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] },
  cellsOf = ([, , [a, b], [c, d]]) => {
    const l = [];
    for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) l.push([x, z]);
    return l;
  };
for (const id of Object.keys(BESIDE)) {
  const map = loadMapFile(`maps/${id}.json`),
    walk = (x, z) => ['floor', 'outdoor', 'door'].includes(map.kind(x, z));
  test(`${id}: every piece hangs on a real wall, and on no door, window or secret`, () => {
    const keep = new Set([
      ...(map.secrets ?? []).flatMap((s) => [s.panel, ...(s.cells ?? [])]).filter(Boolean).map(String),
      ...[...map.doors.values()].map((d) => String([d.cx, d.cz])),
      ...(map.windows ?? []).map((w) => String(w.at)),
    ]); // prettier-ignore
    for (const r of BESIDE[id].walls)
      for (const [x, z] of cellsOf(r)) {
        const [dx, dz] = STEP[r[1]];
        assert.ok(!walk(x + dx, z + dz) && map.kind(x, z) !== map.kind(-1, -1), `${r[0]} at ${x},${z}: there is no wall on side ${r[1]}`);
        assert.ok(!keep.has([x + dx, z + dz].join()) && !keep.has([x, z].join()), `${r[0]} at ${x},${z} hangs over a door, a window or a secret`);
        assert.equal(map.floor(x, z), map.floor(...r[2]), `${r[0]} at ${x},${z}: the ground under it is not level`);
      }
  });
  test(`${id}: what was on the walls already is still to be seen (a window, a sign, a picture)`, () => {
    const hit = levelRays(map);
    for (const r of BESIDE[id].walls)
      for (const [x, z] of cellsOf(r)) {
        const bare = bareUpTo(map, hit, x, z, ...STEP[r[1]]);
        assert.ok(bare + 0.25 >= r[4], `${r[0]} at ${x},${z} side ${r[1]} is ${r[4]} m high, and the wall is bare only up to ${bare.toFixed(1)} m`);
      }
    // up the gable: its bricks and its band of boards stand two fingers before or behind the wall, and nothing else may be there
    for (const r of BESIDE[id].walls.filter((q) => q[5])) {
      const all = cellsOf(r),
        [x, z] = all[all.length >> 1],
        [dx, dz] = STEP[r[1]];
      for (let y = r[4]; y < r[5]; y += 0.1)
        for (let k = -1.9; k <= 1.9; k += 0.19) {
          const d = hit((x + 0.5) * map.cell + (dz ? k : 0), map.floor(x, z) + y, (z + 0.5) * map.cell + (dx ? k : 0), dx, 0, dz, 3, false);
          assert.ok(Math.abs(d - map.cell / 2) < 0.05, `${r[0]} at ${x},${z}: something is ${d.toFixed(2)} m away, ${y.toFixed(1)} m up`);
        }
    }
  });
  test(`${id}: nothing of it is in anybody's way, and it is cheap`, () => {
    const g = makeBeside(map, {}),
      S = map.cell,
      faces = BESIDE[id].walls.map((r) => ({ r, ...faceOf(map, r) })),
      p = new THREE.Vector3();
    let tris = 0;
    g.updateMatrixWorld(true);
    g.traverse((m) => {
      if (!m.isMesh) return;
      const a = m.geometry.attributes.position;
      tris += a.count / 3;
      for (let i = 0; i < a.count; i++) {
        p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld);
        assert.ok(Number.isFinite(p.x + p.y + p.z), 'a corner of it is nowhere');
        const cx = Math.floor(p.x / S),
          cz = Math.floor(p.z / S);
        if (!walk(cx, cz)) continue;
        const h = p.y - map.floor(cx, cz);
        if (h < 0.45 || h > 2.35) continue; // (stepped through; over a man's head)
        const out = Math.min(
          ...faces.map((f) => {
            const dx = p.x - f.at[0],
              dz = p.z - f.at[2],
              n = [Math.sin(f.turn), Math.cos(f.turn)],
              side = Math.abs(dx * n[1] - dz * n[0]);
            return side > f.w / 2 + 0.3 ? 99 : Math.abs(dx * n[0] + dz * n[1]);
          }),
        );
        assert.ok(out <= PROUD + 1e-3, `a corner stands ${out.toFixed(2)} m out of the wall at ${cx},${cz}, ${h.toFixed(1)} m up`);
      }
    });
    assert.ok(tris < 60000, `${Math.round(tris)} triangles beside the way`);
    console.log(`# ${id} ${Math.round(tris)} triangles`);
  });
}
