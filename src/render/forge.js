// THE FORGE: what a found weapon is made of and a gun is not (the gunsmith's bench is gunshop.js): a haft that swells where hands sit, a blade drawn down to an
// edge, an iron hook, cord wound round a grip. All of it runs along +y, the way a found weapon is authored, and wears guns_atlas like the guns do.
import * as THREE from 'three';
import { loft, turned, shade } from './gunshop.js';

/** paint over the paint: every corner's colour times `c` */
export function tint(mesh, c) {
  const a = mesh.geometry.attributes.color;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c[0], a.getY(i) * c[1], a.getZ(i) * c[2]);
  return mesh;
}
/** colours laid over the atlas: ash wood, fire red, bright steel (over the ivory's fine scratches), dark forged iron */
export const ASH = [1.0, 0.72, 0.42],
  RED = [0.95, 0.2, 0.16],
  BRIGHT = [0.6, 0.66, 0.7],
  FORGED = [2.1, 2.05, 2.1];

/** a part made to lie along the barrel, stood up: its back end (+z) is now the top */
export const stand = (o, y = 0) => {
  o.rotation.x = -Math.PI / 2;
  o.position.set(0, y, 0);
  return o;
};
/** a haft: `at` = [y, how far it bends forward, half its width, half its depth], butt to head */
export const haft = (K, cell, at, o) => stand(loft(K, cell, at, { sq: 2.3, steps: 6, ...o }));
/** a turned part standing up: `pts` = [radius, y] from below (corners stay hard) */
export const post = (K, cell, pts) => stand(turned(K, cell, pts, 0));

/**
 * a blade seen from the side: stations from the eye to the edge, [forward, low, high, half its thickness, how far the middle runs ahead of the corners]; two cheeks,
 * a back above and below. `glow(s, v)` -> brightness
 */
export function blade(K, cell, st, { rows = 14, glow = () => 1 } = {}) {
  const pos = [],
    uv = [],
    col = [],
    idx = [],
    n = rows + 1,
    [f0, f1] = [st[0][0], st.at(-1)[0]];
  const put = (i, v, side) => {
    const [f, lo, hi, h, bow = 0] = st[i],
      e = 2 * v - 1;
    pos.push(side * h, lo + (hi - lo) * v, -(f + bow * (1 - e * e)));
    uv.push((f - f0) / (f1 - f0), v);
    const g = glow(i / (st.length - 1), v);
    col.push(g, g, g);
  };
  for (const side of [-1, 1])
    for (let i = 0; i < st.length; i++)
      for (let r = 0; r < n; r++) {
        put(i, r / rows, side);
        if (i && r) {
          const a = pos.length / 3 - 1,
            [b, c, d] = [a - 1, a - n, a - n - 1];
          idx.push(...(side > 0 ? [a, c, b, c, d, b] : [a, b, c, c, b, d]));
        }
      }
  for (const v of [0, 1])
    for (let i = 0; i < st.length; i++) {
      put(i, v, -1);
      put(i, v, 1);
      if (i) {
        const a = pos.length / 3 - 1,
          [b, c, d] = [a - 1, a - 2, a - 3];
        idx.push(...(v ? [a, b, c, c, b, d] : [a, c, b, c, d, b]));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return K.G(g, cell);
}

/** a bent bar: through `pts` [x, y, z], its radius from `r[0]` to `r.at(-1)`; `flat` = how much thinner it is across x; round at the end */
export function bar(K, cell, pts, r, { flat = 1, n = 40, sides = 14, worn = 0 } = {}) {
  const line = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
    ),
    pos = [],
    uv = [],
    idx = [],
    col = [],
    P = new THREE.Vector3(),
    T = new THREE.Vector3(),
    X = new THREE.Vector3(1, 0, 0),
    U = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      q = t * (r.length - 1),
      j = Math.min(r.length - 2, Math.floor(q)),
      R = r[j] + (r[j + 1] - r[j]) * (q - j),
      end = Math.min(1, Math.sqrt(1 - Math.max(0, 1 - (1 - t) * n * 0.7) ** 2) + 0.02) * Math.min(1, Math.sqrt(1 - Math.max(0, 1 - t * n * 0.7) ** 2) + 0.02);
    line.getPointAt(t, P);
    line.getTangentAt(t, T);
    X.set(1, 0, 0).addScaledVector(T, -T.x);
    if (X.lengthSq() < 0.02) X.set(0, 1, 0).addScaledVector(T, -T.y);
    X.normalize();
    U.crossVectors(T, X);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2,
        [c, s] = [Math.cos(a) * R * end * flat, Math.sin(a) * R * end];
      pos.push(P.x + X.x * c + U.x * s, P.y + X.y * c + U.y * s, P.z + X.z * c + U.z * s);
      uv.push(t, 0.5 + 0.5 * Math.sin(a));
      const g = 1 + worn * t ** 3;
      col.push(g, g, g);
      if (i && k) {
        const m = pos.length / 3 - 1;
        idx.push(m, m - 1, m - sides - 1, m - 1, m - sides - 2, m - sides - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return K.G(g, cell);
}

/** cord wound round a grip between y0 and y1: real turns, and a knot at each end that stands proud. `d` = [half width, half depth] of what is under it */
export function lashing(K, y0, y1, [w, d], { cell = 14, cord = 0.0058, knot = 9, c = null, at = () => 0 } = {}) {
  const parts = [],
    n = Math.round((y1 - y0) / (cord * 1.75));
  const ring = (y, r, q, k) => {
    const g = new THREE.BufferGeometry().copy(new THREE.TorusGeometry(1, 1, 7, 22)); // (a plain one: gunkit.js smooth() would turn a torus again)
    g.type = 'BufferGeometry';
    const p = g.attributes.position,
      nor = g.attributes.normal,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i) * Math.PI * 2,
        v = uv.getY(i) * Math.PI * 2,
        o = r * Math.cos(v);
      p.setXYZ(i, Math.cos(u) * (w + r * 0.6 + o), y + r * Math.sin(v) + 0.0022 * Math.sin(u), Math.sin(u) * (d + r * 0.6 + o) - at(y));
      nor.setXYZ(i, Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v));
      uv.setXY(i, (uv.getX(i) * 3 + y * 7) % 1, 0.25 + 0.5 * uv.getY(i));
    }
    for (let i = 0; i < g.index.count; i += 3) {
      const a = g.index.getX(i);
      g.index.setX(i, g.index.getX(i + 1));
      g.index.setX(i + 1, a);
    }
    shade(g, (i) => (0.5 + 0.62 * Math.abs(Math.cos(Math.asin(Math.max(-1, Math.min(1, nor.getY(i))))))) * k); // (dark between the turns)
    const m = K.G(g, q);
    if (c) tint(m, c);
    parts.push(m);
  };
  for (let i = 0; i <= n; i++) ring(y0 + ((y1 - y0) * i) / n, cord, cell, 0.9 + 0.16 * Math.sin(i * 2.4));
  if (knot)
    for (const y of [y0, y1]) {
      ring(y - cord * 0.7, cord * 1.55, knot, 1.05);
      ring(y + cord * 0.9, cord * 1.4, knot, 0.95);
    }
  return parts;
}
