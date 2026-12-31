// Flat work: boards cut to an outline (a gable, a door, the belly of a fiddle). Everything that has an outline and a thickness, and no flesh on it.
import * as THREE from 'three';
import { METRES } from './tiles.js';

/** a flat board cut to `pts` ([x, y] going round, seen from the front), `d` thick, a little proud in the middle; it wears its paint by the metre */
export function board(pts, d, puff = 0, rings = 1) {
  const pos = [],
    uv = [],
    n = pts.length,
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]),
    c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
    /** the outline drawn in to `k`, and how proud it stands there */
    at = (p, k, side) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, side * (d / 2 + puff * Math.sqrt(Math.max(0, 1 - k * k)))],
    put = (p, u = p[0], v = p[1]) => (pos.push(...p), uv.push(u / METRES, v / METRES));
  let run = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      b = pts[(i + 1) % n],
      ccw = (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]) > 0,
      [p, q] = ccw ? [a, b] : [b, a],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const side of [1, -1])
      for (let r = 0; r < rings; r++) {
        const [k0, k1] = [1 - r / rings, 1 - (r + 1) / rings],
          [f, g] = side > 0 ? [p, q] : [q, p];
        (put(at(f, k0, side)), put(at(g, k0, side)), put(at(g, k1, side)));
        if (r < rings - 1) (put(at(f, k0, side)), put(at(g, k1, side)), put(at(f, k1, side)));
      }
    const [P, Q, P2, Q2] = [at(p, 1, 1), at(q, 1, 1), at(p, 1, -1), at(q, 1, -1)];
    (put(P, run, 0), put(P2, run, d), put(Q2, run + len, d)); // the edge
    (put(P, run, 0), put(Q2, run + len, d), put(Q, run + len, 0));
    run += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...Array(pos.length / 3).keys()]);
  g.computeVertexNormals();
  g.userData.repeats = true;
  return g;
}
