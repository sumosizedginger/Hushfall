// WHICH WALLS HAVE NOTHING ON THEM: rays from every open cell at the walls round it, against the level as it is drawn. A stretch counts as blank when every ray over it
// lands on the bare face. The list is what src/render/beside.js is written from. Node only, about 20 s a level.
//   node tools/dev/blank-walls.mjs C1E1M05 [--min=3] [--json]     cells x0..x1, the side it faces, the metres it is blank from and to, how many cells can see it
/* global process, console */
import { buildLevel } from '../../src/render/levelmesh.js';
import { loadMapFile } from '../../src/engine/harness.js';
import path from 'node:path';
import { buildTree, gather, nodeTextures, tracer } from './raytrace.mjs';

/** how high the wall on side (dx, dz) of a cell is bare, from its floor: every ray over it has to land on the one flat face (a poster is six millimetres thick) */
export function bareUpTo(m, hit, x, z, dx, dz, most = 14) {
  const S = m.cell,
    f = m.floor(x, z),
    ox = (x + 0.5) * S,
    oz = (z + 0.5) * S,
    ray = (k, y) => hit(ox + (dz ? k : 0), y, oz + (dx ? k : 0), dx, 0, dz, 3, false),
    near = [-0.9, -0.45, 0, 0.45, 0.9].flatMap((k) => [1.3, 1.9, 2.6].map((h) => ray(k, f + h))).filter((d) => d > 0.85 && d < 1.12), // prettier-ignore
    face = near.sort((a, b) => a - b)[Math.floor(near.length / 2)];
  if (face == null || Math.abs(face - S / 2) > 0.02) return 0; // (cladding: what is hung on the line of the cells would be inside it)
  let top = 0;
  for (let h = 0.75; h < most; h += 0.18) {
    for (let k = -0.95; k <= 0.96; k += 0.19) if (Math.abs(ray(k, f + h) - face) > 0.004) return top;
    top = h;
  }
  return top;
}
/** the level as it is drawn, without what beside.js adds, ready for rays */
export const levelRays = (m) => tracer(buildTree(gather(buildLevel(m, nodeTextures(), { beside: false }).group).P));
if (path.resolve(process.argv[1] ?? '') === import.meta.filename) main();

function main() {
  const args = process.argv.slice(2),
    min = Number(args.find((a) => a.startsWith('--min='))?.slice(6) ?? 3);
  for (const id of args.filter((a) => !a.startsWith('--'))) {
    const m = loadMapFile(`maps/${id}.json`),
      S = m.cell,
      hit = levelRays(m),
      open = (x, z) => x >= 0 && z >= 0 && x < m.w && z < m.h && ['floor', 'outdoor', 'water'].includes(m.kind(x, z)),
      runs = [];
    for (const [side, dx, dz] of [
      ['n', 0, -1],
      ['s', 0, 1],
      ['e', 1, 0],
      ['w', -1, 0],
    ]) {
      // prettier-ignore
      // the wall cell lies at (x + dx, z + dz): the face looks back at the open cell
      const seen = new Map();
      for (let z = 0; z < m.h; z++)
        for (let x = 0; x < m.w; x++) {
          if (!open(x, z) || open(x + dx, z + dz)) continue;
          const f = m.floor(x, z),
            top = +(f + bareUpTo(m, hit, x, z, dx, dz)).toFixed(1);
          if (top - f >= min) seen.set(x + ',' + z, { x, z, f, top });
        }
      for (const c of [...seen.values()]) {
        const [ax, az] = dz ? [1, 0] : [0, 1],
          p = seen.get(c.x - ax + ',' + (c.z - az));
        if (p && p.f === c.f) continue;
        const run = [c];
        for (let q; (q = seen.get(run.at(-1).x + ax + ',' + (run.at(-1).z + az))) && q.f === c.f;) run.push(q);
        if (run.length < 2) continue;
        const e = run.at(-1);
        let eyes = 0;
        const wx = ((c.x + e.x) / 2 + 0.5) * S + dx * 0.9,
          wz = ((c.z + e.z) / 2 + 0.5) * S + dz * 0.9;
        for (let z = 0; z < m.h; z += 2)
          for (let x = 0; x < m.w; x += 2) {
            if (!open(x, z)) continue;
            const v = [wx - (x + 0.5) * S, c.f + 2.4 - m.floor(x, z) - 1.6, wz - (z + 0.5) * S],
              d = Math.hypot(...v);
            if (d > 1 && d < 60 && hit((x + 0.5) * S, m.floor(x, z) + 1.6, (z + 0.5) * S, v[0] / d, v[1] / d, v[2] / d, d - 0.2, true) < 0) eyes += 4;
          }
        runs.push({ side, at: [c.x, c.z], to: [e.x, e.z], n: run.length, y: c.f, top: Math.min(...run.map((r) => r.top)), kind: m.kind(c.x, c.z), eyes });
      }
    }
    runs.sort((a, b) => b.eyes * b.n * (b.top - b.y) - a.eyes * a.n * (a.top - a.y));
    if (args.includes('--json')) console.log(JSON.stringify({ id, runs }));
    else {
      console.log(id, runs.length, 'blank stretches');
      for (const r of runs.slice(0, 40))
        console.log(`  ${r.side} ${r.at} .. ${r.to}  ${r.n * S} m wide, ${r.y} to ${r.top} m, ${r.kind}, seen from ${r.eyes} cells`);
    }
  }
}
