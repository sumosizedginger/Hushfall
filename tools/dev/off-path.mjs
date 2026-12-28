// WHAT LIES BESIDE THE WAY: for each level, the places on the main route from which you can look furthest at ground the route never crosses. Writes a steps file for
// shoot-spots.mjs: the frames show what is dressed and what is a bare box off the path (the owner, 2026-12-27: "everything around the game now not just the path you take").
//   node tools/dev/off-path.mjs <steps.json> [--n=8] C1E1M01 C1E1M02 ...
/* global process, console */
import fs from 'node:fs';
import { loadMapFile } from '../../src/engine/harness.js';

const [out, ...rest] = process.argv.slice(2),
  N = Number(rest.find((a) => a.startsWith('--n='))?.slice(4) ?? 8),
  steps = [];
for (const id of rest.filter((a) => !a.startsWith('--'))) {
  const m = loadMapFile(`maps/${id}.json`),
    route = JSON.parse(fs.readFileSync(`routes/${id}.main.route.json`, 'utf8')).filter((s) => s.op === 'goto').map((s) => s.at), // prettier-ignore
    open = (x, z) => ['floor', 'outdoor', 'door', 'water'].includes(m.kind(Math.floor(x), Math.floor(z))),
    near = new Set(),
    spots = [];
  route.forEach(([x, z], i) => {
    const [a, b] = route[Math.max(0, i - 1)],
      n = Math.max(1, Math.ceil(Math.hypot(x - a, z - b)));
    for (let k = 0; k <= n; k++) {
      const px = a + ((x - a) * k) / n,
        pz = b + ((z - b) * k) / n;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) near.add(Math.round(px + dx) + ',' + Math.round(pz + dz));
    }
    spots.push([x, z]);
  });
  const views = [];
  for (const [x, z] of spots)
    for (let k = 0; k < 16; k++) {
      const seen = new Set();
      for (let j = -4; j <= 4; j++) {
        const a = (k * Math.PI) / 8 + j * 0.13;
        for (let r = 1; r < 22; r += 0.5) {
          const cx = x + 0.5 + Math.sin(a) * r,
            cz = z + 0.5 + Math.cos(a) * r;
          if (!open(cx, cz)) break;
          if (!near.has(Math.floor(cx) + ',' + Math.floor(cz))) seen.add(Math.floor(cx) + ',' + Math.floor(cz));
        }
      }
      views.push({ x, z, a: (k * Math.PI) / 8, seen });
    }
  const shown = new Set();
  for (let n = 1; n <= N; n++) {
    const best = views.map((v) => ({ v, s: [...v.seen].filter((c) => !shown.has(c)).length })).sort((p, q) => q.s - p.s)[0];
    if (!best || best.s < 6) break;
    best.v.seen.forEach((c) => shown.add(c));
    const { x, z, a } = best.v;
    steps.push({ ...(n === 1 ? { map: id, quiet: true } : {}), go: [x, z], look: [+(x + Math.sin(a) * 8).toFixed(1), +(z + Math.cos(a) * 8).toFixed(1)], ty: 1.2, tick: 6, shot: `${id.slice(-1)}-${n}` }); // prettier-ignore
    console.log(id, n, `from ${x},${z}: ${best.s} cells the route never comes near`);
  }
}
fs.writeFileSync(out, JSON.stringify(steps, null, 1));
