// HOLES A PLAYER CAN SEE: most surfaces are drawn from one side only, so one built the wrong way round (a gable end, the underside of an eave) is not
// there at all for whoever stands behind it. The owner found four by eye on 2026-12-23. This stands in every cell a player can stand in (and along the
// ferry's or the line's way out), looks round in every direction, and lists what is met from its undrawn side. Node only, some seconds a level.
//   node tools/dev/hole-hunt.mjs <ID...> [--rays=400]
import * as THREE from 'three';
import { loadMapFile } from '../../src/engine/harness.js';
import { lineAt, LINE } from '../../src/engine/freight.js';
import { buildLevel } from '../../src/render/levelmesh.js';
import { buildTree, nodeTextures, tracer } from './raytrace.mjs';

const EYE = 1.6,
  NEAR = 1.2;

/** every solid one-sided or two-sided triangle of a level: its corners, whether it is drawn from both sides, and a name for the list */
function surfaces(root) {
  const P = [],
    both = [],
    who = [];
  root.updateMatrixWorld(true);
  const walk = (o, live) => {
    if (o.visible === false) return;
    live ||= !!o.userData.swing;
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(m) && !live && !m.transparent && !m.isShaderMaterial && o.geometry.attributes.position) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
        p = g.attributes.position,
        v = new THREE.Vector3(),
        flip = o.matrixWorld.determinant() < 0 !== (m.side === THREE.BackSide);
      for (let i = 0; i + 2 < p.count; i += 3) {
        const c = [0, 1, 2].map((k) =>
          v
            .fromBufferAttribute(p, i + k)
            .applyMatrix4(o.matrixWorld)
            .toArray(),
        );
        if (flip) c.reverse();
        // 2 mm toward its drawn side: of a ceiling and a loft floor at one height, the eye below meets the ceiling
        const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...c[1]).sub(v.set(...c[0])), new THREE.Vector3(...c[2]).sub(v)).normalize();
        for (const k of c) P.push(k[0] + n.x * 0.002, k[1] + n.y * 0.002, k[2] + n.z * 0.002);
        both.push(m.side === THREE.DoubleSide);
        who.push(m.name || m.map?.name || '#' + (m.color?.getHexString() ?? '?'));
      }
    }
    for (const c of o.children) walk(c, live);
  };
  walk(root, false);
  return { P: Float32Array.from(P), both, who };
}

/** where a level that is all under the ground lets the sky in: ['x,z'] of the cells from which a look upward meets nothing. `eye` = [x, z, half its width] of a hole
 * that is meant to be there. `spoil(group)` = take something away first: a test of this test */
export function skyFrom(id, eye, spoil = () => {}, rays = 160) {
  const map = loadMapFile(`maps/${id}.json`),
    lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false }),
    S = map.cell,
    out = [];
  spoil(lvl.group);
  const hit = tracer(buildTree(surfaces(lvl.group).P));
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++) {
      if (['wall', 'water', 'void', 'door', 'secret'].includes(map.kind(x, z))) continue;
      const at = [(x + 0.5) * S, map.floor(x, z) + EYE, (z + 0.5) * S];
      let n = 0; // (one look in a hundred and sixty is the two millimetres by which `surfaces` parts a ceiling from the wall it meets)
      for (let i = 0; i < rays && n < 2; i++) {
        const y = 0.45 + (0.55 * (i + 0.5)) / rays,
          a = i * 2.399963,
          r = Math.sqrt(1 - y * y),
          d = [Math.cos(a) * r, y, Math.sin(a) * r];
        if (hit(...at, ...d, 90, false) >= 0) continue;
        // through the hole? somewhere on its way up it is inside the shaft
        const [ex, ez, w] = eye,
          near = Math.max(0, (ex - at[0]) * d[0] + (ez - at[2]) * d[2]) / (r * r);
        if (Math.hypot(at[0] + d[0] * near - ex, at[2] + d[2] * near - ez) < w) continue;
        n++;
      }
      if (n > 1) out.push(`${x},${z}`);
    }
  return out;
}

/** [{ n: rays that met it, sky: how many of them then see nothing at all, at, from, who, normal }], worst first */
/** of these indoor cells ([x, z]), the ones a gull looks into: straight down on them, the first drawn surface lies under their ceiling. `spoil` = a test takes a roof away */
export function fromAbove(id, cells, spoil = () => {}) {
  const map = loadMapFile(`maps/${id}.json`),
    lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false });
  spoil(lvl.group);
  const { P, both } = surfaces(lvl.group),
    hit = tracer(buildTree(P)),
    S = map.cell;
  return cells.filter(([x, z]) => {
    let y = 90;
    for (let guard = 0; guard < 60; guard++) {
      const t = hit((x + 0.53) * S, y, (z + 0.47) * S, 0, -1, 0, 200, false);
      if (t < 0) return true;
      const k = hit.tri * 9,
        up = (P[k + 5] - P[k + 2]) * (P[k + 6] - P[k]) - (P[k + 3] - P[k]) * (P[k + 8] - P[k + 2]);
      y -= t;
      if (both[hit.tri] || up > 0) return y < map.ceilingAt(x, z) - 0.05;
      y -= 0.001;
    }
    return true;
  });
}
/** the blocks that stand free (a pillar: open ground on all four sides) and have no head: from over them one looks into a chimney. ['x,z', ...] of `seen` blocks */
export function headless(id, spoil = () => {}) {
  const map = loadMapFile(`maps/${id}.json`),
    lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false });
  spoil(lvl.group);
  const { P, both } = surfaces(lvl.group),
    hit = tracer(buildTree(P)),
    S = map.cell,
    out = { seen: 0, open: [] };
  // (only what somebody can look down on: her eyes on the highest floor there is)
  let eyes = 0;
  for (let z = 0; z < map.h; z++) for (let x = 0; x < map.w; x++) if (map.kind(x, z) === 'outdoor') eyes = Math.max(eyes, map.floor(x, z) + EYE);
  for (let z = 1; z < map.h - 1; z++)
    for (let x = 1; x < map.w - 1; x++) {
      const round = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, z + b]); // prettier-ignore
      if (map.kind(x, z) !== 'wall' || !round.every(([a, b]) => map.kind(a, b) === 'outdoor')) continue;
      const foot = Math.max(...round.map(([a, b]) => map.floor(a, b)));
      if (foot + map.ceiling >= eyes) continue;
      out.seen++;
      let y = 90,
        head = false;
      for (let guard = 0; guard < 60; guard++) {
        const t = hit((x + 0.53) * S, y, (z + 0.27) * S, 0, -1, 0, 200, false);
        if (t < 0) break;
        const k = hit.tri * 9,
          up = (P[k + 5] - P[k + 2]) * (P[k + 6] - P[k]) - (P[k + 3] - P[k]) * (P[k + 8] - P[k + 2]);
        y -= t;
        if (both[hit.tri] || up > 0) {
          head = y > foot + 1;
          break;
        }
        y -= 0.001;
      }
      if (!head) out.open.push(x + ',' + z);
    }
  return out;
}
export function holes(id, rays = 400) {
  const map = loadMapFile(`maps/${id}.json`),
    lvl = buildLevel(map, nodeTextures(), { field: false, lampBake: false }),
    { P, both, who } = surfaces(lvl.group),
    hit = tracer(buildTree(P)),
    S = map.cell,
    // (a floor that moves is drawn where it starts: nobody stands inside a ramp that is up)
    starts = new Map(map.sectors.filter((s) => s.start === 'high').flatMap((s) => s.cells.map((c) => [c.join(), s.high]))),
    eyes = [];
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++)
      if (!['wall', 'water', 'void', 'door', 'secret'].includes(map.kind(x, z)))
        eyes.push([(x + 0.5) * S, (starts.get(x + ',' + z) ?? map.floor(x, z)) + EYE, (z + 0.5) * S]);
  if (map.freight)
    for (let t = LINE.out; t < LINE.tight; t += 0.5) {
      const p = lineAt(map.freight.path, t);
      eyes.push([p.x, p.y - LINE.hook + EYE, p.z]);
    }
  const facing = (tri, d) => {
    const k = tri * 9,
      [ax, ay, az] = [P[k + 3] - P[k], P[k + 4] - P[k + 1], P[k + 5] - P[k + 2]],
      [bx, by, bz] = [P[k + 6] - P[k], P[k + 7] - P[k + 1], P[k + 8] - P[k + 2]];
    return both[tri] || (ay * bz - az * by) * d[0] + (az * bx - ax * bz) * d[1] + (ax * by - ay * bx) * d[2] < 0;
  };
  /** from a surface nobody sees to the first one they do: metres, or -1 for the sky */
  const through = (at, d) => {
    for (let t = 0.001; t < 90;) {
      const n = hit(at[0] + d[0] * t, at[1] + d[1] * t, at[2] + d[2] * t, ...d, 90, false);
      if (n < 0) return -1;
      t += n;
      if (facing(hit.tri, d)) return t;
      t += 0.001;
    }
    return -1;
  };
  const found = new Map();
  for (const [ex, ey, ez] of eyes)
    for (let i = 0; i < rays; i++) {
      // an even spread over the sphere, without the steepest looks up and down
      const y = 0.92 * (1 - (2 * (i + 0.5)) / rays),
        a = i * 2.399963 + ex * 0.7 + ez * 1.3,
        r = Math.sqrt(1 - y * y),
        d = [Math.cos(a) * r, y, Math.sin(a) * r],
        t = hit(ex, ey, ez, ...d, 90, false);
      if (t < 0 || both[hit.tri]) continue;
      const k = hit.tri * 9,
        e1 = [P[k + 3] - P[k], P[k + 4] - P[k + 1], P[k + 5] - P[k + 2]],
        e2 = [P[k + 6] - P[k], P[k + 7] - P[k + 1], P[k + 8] - P[k + 2]],
        n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
        l = Math.hypot(...n) || 1;
      if ((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l < 0.05) continue;
      const at = [ex + d[0] * t, ey + d[1] * t, ez + d[2] * t],
        name = who[hit.tri],
        next = through(at, d);
      if (next >= 0 && next < NEAR) continue; // (something drawn lies close behind it: nobody can tell)
      const key = [name, ...at.map((v) => Math.round(v / 4)), ...n.map((v) => Math.round(v / l))].join(),
        q = found.get(key) ?? {
          n: 0,
          sky: 0,
          at: at.map((v) => +v.toFixed(1)),
          from: [ex, ey, ez].map((v) => +v.toFixed(1)),
          who: name,
          normal: n.map((v) => +(v / l).toFixed(1)),
        };
      q.n++;
      if (next < 0) q.sky++;
      found.set(key, q);
    }
  return [...found.values()].sort((a, b) => b.n - a.n);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/dev/hole-hunt.mjs')) {
  const rays = +(process.argv.find((a) => a.startsWith('--rays='))?.slice(7) ?? 400);
  for (const id of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
    const list = holes(id, rays);
    console.log(`${id}: ${list.length} surfaces seen from behind, ${list.reduce((s, q) => s + q.n, 0)} looks`);
    const by = {};
    for (const q of list) (((by[q.who] ??= [0, 0])[0] += q.n), (by[q.who][1] += q.sky));
    console.log('  by surface (looks, into nothing):', JSON.stringify(by));
    for (const q of list.slice(0, 40))
      console.log(`  ${String(q.n).padStart(5)} looks, ${String(q.sky).padStart(4)} into nothing  ${q.who} at ${q.at} facing ${q.normal}, seen from ${q.from}`);
  }
}
