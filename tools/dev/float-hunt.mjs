// THINGS THAT HANG IN THE AIR, AND SURFACES THAT FLICKER. Two hunts over a built level, node only (the sister of hole-hunt.mjs):
//   floating: every loose piece (triangles that share corners) is joined to each piece it touches; whatever is in the end not joined to the ground or a
//             wall, and can be seen by a player, is listed
//   flicker:  from every place a player can stand, two drawn surfaces of different paint within a millimetre or two of each other: the card cannot say
//             which is in front, and they fight
//   node tools/dev/float-hunt.mjs <ID...> [--rays=300]
import * as THREE from 'three';
import { loadMapFile } from '../../src/engine/harness.js';
import { buildLevel } from '../../src/render/levelmesh.js';
import { buildTree, nodeTextures, tracer } from './raytrace.mjs';

const EYE = 1.6,
  REACH = 0.035, // metres: this close is touching
  FIGHT = 0.0016; // metres between two surfaces that fight at any distance a player sees them from

/** every triangle of a level, its corners, material and what kind of thing it is */
export function gatherAll(root) {
  const P = [],
    mat = [],
    kind = [];
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(),
    M = new THREE.Matrix4();
  const put = (o, matrix, k) => {
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      p = g.attributes.position,
      m = o.material,
      flip = matrix.determinant() < 0 !== (m.side === THREE.BackSide);
    const id = m.uuid;
    names.set(id, { name: m.name || m.map?.name || '#' + (m.color?.getHexString() ?? '?'), both: m.side === THREE.DoubleSide, offset: !!m.polygonOffset });
    for (let i = 0; i + 2 < p.count; i += 3) {
      const c = [0, 1, 2].map((n) =>
        v
          .fromBufferAttribute(p, i + n)
          .applyMatrix4(matrix)
          .toArray(),
      );
      if (flip) c.reverse();
      P.push(...c[0], ...c[1], ...c[2]);
      mat.push(id);
      kind.push(k);
    }
  };
  const names = new Map();
  const walk = (o, live) => {
    if (o.visible === false) return;
    live ||= !!o.userData.swing;
    const m = o.material;
    if (o.isMesh && !Array.isArray(m) && o.geometry.attributes.position) {
      const thin = m.transparent || m.isShaderMaterial || m.depthWrite === false;
      const k = thin ? 'thin' : live ? 'live' : 'solid';
      if (o.isInstancedMesh)
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, M);
          put(o, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, M), k);
        }
      else put(o, o.matrixWorld, k);
    }
    for (const c of o.children) walk(c, live);
  };
  walk(root, false);
  return { P: Float64Array.from(P), mat, kind, names };
}

const withYours = (lvl, map, add) => {
  add?.(lvl.group, map);
  return lvl;
};
class Union {
  constructor(n) {
    this.up = Int32Array.from({ length: n }, (_, i) => i);
  }
  of(i) {
    while (this.up[i] !== i) i = this.up[i] = this.up[this.up[i]];
    return i;
  }
  join(a, b) {
    a = this.of(a);
    b = this.of(b);
    if (a !== b) this.up[Math.max(a, b)] = Math.min(a, b);
  }
}

/**
 * what is wrong, in words: a thing bigger than a hand (a flame in its lamp is not) with more than a hand's breadth of nothing round it, or two paints that fight, seen from more than one place. What moves by itself (a flame, a
 * chain) may hang as it likes
 */
export const flaws = (r) => [
  ...r.floating.filter((q) => q.gap > 0.08 && q.seen >= 3 && !q.kinds.has('live') && Math.max(...q.lo.map((v, k) => q.hi[k] - v)) > 0.3).map((q) => `${[...q.mats].join('+')} hangs ${(q.gap * 100).toFixed(0)} cm from anything at ${q.lo.map((v, k) => ((v + q.hi[k]) / 2).toFixed(1))}`), // prettier-ignore
  ...r.fights.filter((q) => q.n >= 3).map((q) => `${q.who} flicker at ${q.at}`),
];
/** `add(group, map)` hangs something of yours in the level first: a hunt that does not find that is worth nothing (tests/floating.test.js) */
export function hunt(id, rays = 300, add = null) {
  const map = loadMapFile(`maps/${id}.json`),
    lvl = withYours(buildLevel(map, nodeTextures(), { field: false, lampBake: false }), map, add),
    { P, mat, kind, names } = gatherAll(lvl.group),
    n = mat.length,
    hit = tracer(buildTree(Float32Array.from(P))),
    S = map.cell,
    U = new Union(n);
  // pieces: triangles that share a corner
  const corner = new Map();
  for (let i = 0; i < n * 3; i++) {
    const k = `${Math.round(P[i * 3] * 500)},${Math.round(P[i * 3 + 1] * 500)},${Math.round(P[i * 3 + 2] * 500)}`,
      t = (i / 3) | 0;
    if (corner.has(k)) U.join(corner.get(k), t);
    else corner.set(k, t);
  }
  // what touches: along each edge (a little beyond its ends), and a finger's width round each corner
  const touch = (t, x, y, z, dx, dy, dz, far) => {
    let d = 0;
    for (let guard = 0; guard < 12; guard++) {
      const r = hit(x + dx * d, y + dy * d, z + dz * d, dx, dy, dz, far - d, false);
      if (r < 0) return;
      if (U.of(hit.tri) !== U.of(t)) U.join(hit.tri, t);
      d += r + 0.002;
      if (d >= far) return;
    }
  };
  const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; // prettier-ignore
  for (let t = 0; t < n; t++) {
    for (let e = 0; e < 3; e++) {
      const a = t * 9 + e * 3,
        b = t * 9 + ((e + 1) % 3) * 3,
        d = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]],
        l = Math.hypot(...d);
      if (l < 1e-6) continue;
      const [x, y, z] = d.map((q) => q / l);
      touch(t, P[a] - x * REACH, P[a + 1] - y * REACH, P[a + 2] - z * REACH, x, y, z, l + 2 * REACH);
    }
  }
  for (const [k, t] of corner) {
    const [x, y, z] = k.split(',').map((q) => q / 500);
    for (const [dx, dy, dz] of AX) touch(t, x - dx * 0.006, y - dy * 0.006, z - dz * 0.006, dx, dy, dz, REACH + 0.006);
  }
  // the ground: the piece that is looked at most (until level 7: the one with most triangles; there the relays in the racks are more of them than the house has)
  const size = new Map();
  for (let t = 0; t < n; t++) size.set(U.of(t), (size.get(U.of(t)) ?? 0) + 1);
  const loose = new Map();
  for (let t = 0; t < n; t++) {
    const r = U.of(t),
      q = loose.get(r) ?? { tris: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], mats: new Set(), kinds: new Set(), seen: 0, from: null };
    q.tris++;
    q.mats.add(names.get(mat[t]).name);
    q.kinds.add(kind[t]);
    for (let i = 0; i < 9; i++) {
      q.lo[i % 3] = Math.min(q.lo[i % 3], P[t * 9 + i]);
      q.hi[i % 3] = Math.max(q.hi[i % 3], P[t * 9 + i]);
    }
    loose.set(r, q);
  }
  const fights = new Map();
  for (let cz = 0; cz < map.h; cz++)
    for (let cx = 0; cx < map.w; cx++) {
      if (['wall', 'water', 'void', 'door', 'secret'].includes(map.kind(cx, cz))) continue;
      const e = [(cx + 0.5) * S, map.floor(cx, cz) + EYE, (cz + 0.5) * S];
      for (let i = 0; i < rays; i++) {
        const y = 0.95 * (1 - (2 * (i + 0.5)) / rays),
          a = i * 2.399963 + cx * 0.7 + cz * 1.3,
          r = Math.sqrt(1 - y * y),
          d = [Math.cos(a) * r, y, Math.sin(a) * r];
        let far = 0;
        for (let guard = 0; guard < 6; guard++) {
          const o = e.map((q, k) => q + d[k] * far),
            t = hit(...o, ...d, 90, false);
          if (t < 0) break;
          const tri = hit.tri;
          far += t;
          if (kind[tri] === 'thin') {
            far += 0.002;
            continue;
          }
          const q = loose.get(U.of(tri));
          q.seen++;
          q.from ??= e.map((k) => +k.toFixed(1));
          // the next surface behind it, drawn from here too
          const facing = (u) => {
              const k = u * 9,
                p = (j) => new THREE.Vector3(P[k + j * 3], P[k + j * 3 + 1], P[k + j * 3 + 2]),
                nn = p(1)
                  .sub(p(0))
                  .cross(p(2).sub(p(0)))
                  .normalize();
              return nn.dot(new THREE.Vector3(...d));
            },
            f1 = facing(tri);
          if (f1 < -0.1 || (names.get(mat[tri]).both && Math.abs(f1) > 0.1)) {
            // everything within a finger behind that point, the ones on the very same spot too: from a little before it, looking past each one that was found
            const from = e.map((v, k) => v + d[k] * (far - 0.02));
            hit.skip = new Set([tri]);
            for (let g2 = 0; g2 < 4; g2++) {
              const u = hit(...from, ...d, 0.05, false);
              if (u < 0) break;
              const other = hit.tri,
                gap = Math.abs(u - 0.02) * Math.abs(f1),
                f2 = facing(other),
                A = names.get(mat[tri]),
                B = names.get(mat[other]);
              if (
                other !== tri &&
                kind[other] !== 'thin' &&
                mat[other] !== mat[tri] &&
                !A.offset &&
                !B.offset &&
                gap < FIGHT &&
                (f2 < -0.1 || B.both) &&
                Math.abs(Math.abs(f2) - Math.abs(f1)) < 0.02
              ) {
                const p = e.map((v, k) => v + d[k] * far),
                  key = [A.name, B.name].sort().join(' / ') + p.map((v) => Math.round(v / 2)).join(),
                  w = fights.get(key) ?? { n: 0, who: [A.name, B.name].sort().join(' / '), at: p.map((v) => +v.toFixed(2)), from: e.map((v) => +v.toFixed(1)) };
                w.n++;
                fights.set(key, w);
              }
              hit.skip.add(other);
            }
            hit.skip = null;
          }
          break;
        }
      }
    }
  const main = [...size].sort((a, b) => loose.get(b[0]).seen - loose.get(a[0]).seen)[0][0];
  loose.delete(main);
  // how far each loose thing is from the nearest other thing, looking along the axes from its corners (up to 3 m)
  for (const q of loose.values()) q.gap = 3;
  for (const [k, t] of corner) {
    const r = U.of(t),
      q = loose.get(r);
    if (!q?.seen) continue;
    const [x, y, z] = k.split(',').map((v) => v / 500);
    for (const [dx, dy, dz] of AX) {
      let d = 0;
      for (let guard = 0; guard < 6 && d < q.gap; guard++) {
        const h = hit(x + dx * d, y + dy * d, z + dz * d, dx, dy, dz, q.gap - d, false);
        if (h < 0) break;
        d += h;
        if (U.of(hit.tri) !== r) {
          q.gap = Math.min(q.gap, d);
          break;
        }
        d += 0.002;
      }
    }
  }
  return {
    triangles: n,
    pieces: size.size,
    floating: [...loose.values()]
      .filter((q) => q.seen && q.hi[0] - q.lo[0] < 1000 && !(q.kinds.size === 1 && q.kinds.has('thin')))
      .sort((a, b) => b.gap - a.gap || b.seen - a.seen),
    fights: [...fights.values()].sort((a, b) => b.n - a.n),
  };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/dev/float-hunt.mjs')) {
  const rays = +(process.argv.find((a) => a.startsWith('--rays='))?.slice(7) ?? 300);
  for (const id of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
    const r = hunt(id, rays);
    console.log(`${id}: ${r.triangles} triangles, ${r.pieces} loose pieces; ${r.floating.length} seen floating, ${r.fights.length} places that flicker`);
    for (const q of r.floating.slice(0, 60)) {
      const mid = q.lo.map((v, k) => ((v + q.hi[k]) / 2).toFixed(1)),
        dim = q.lo.map((v, k) => (q.hi[k] - v).toFixed(2));
      console.log(
        `  float ${String(q.seen).padStart(5)} looks  ${[...q.mats].slice(0, 3)} [${[...q.kinds]}] at ${mid} size ${dim} foot ${q.lo[1].toFixed(2)} GAP ${q.gap.toFixed(2)} from ${q.from}`,
      );
    }
    for (const q of r.fights.slice(0, 30)) console.log(`  fight ${String(q.n).padStart(5)} looks  ${q.who} at ${q.at} from ${q.from}`);
  }
}
