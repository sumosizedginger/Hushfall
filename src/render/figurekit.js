// WHAT A PERSON IS SCULPTED WITH (ines.js). Three ways to make a surface, all painted in their corners, no picture needed:
//   sculpt  flesh, hair, leather: a shape is a distance (how far is this point from it?), its skin is found on a fine grid (as handshop.js does the hands)
//   sheet   cloth: a surface written as a function of two numbers, given a thickness, a hem and an inside
//   Hose    a trouser leg: a tube over two bones, worked out anew whenever the knee moves
import * as THREE from 'three';

export const lin = (r, g, b) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace).toArray();
export const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const speck = (x, y, z) => {
  const s = Math.sin(x * 311.7 + y * 157.3 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

// ------------------------------------------------------------------------------------------------------------------------------------- distances
export const melt = (a, b, k) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** b taken out of a, with a soft edge */
export const carve = (a, b, k) => -melt(-a, b, k);
export const ball = (x, y, z, c, r) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
/** a stretched ball (near its surface the distance is good enough to walk a grid by) */
export const egg = (x, y, z, c, r) => {
  const a = (x - c[0]) / r[0],
    b = (y - c[1]) / r[1],
    d = (z - c[2]) / r[2],
    k0 = Math.hypot(a, b, d),
    k1 = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const rod = (x, y, z, a, b, ra, rb = ra) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    px = x - a[0],
    py = y - a[1],
    pz = z - a[2],
    h = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1e-9)));
  return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - ra - (rb - ra) * h;
};

const finish = (pos, nor, col, idx) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
};

/**
 * a shape becomes a surface. `field(x, y, z)` = metres to it (inside is less than nothing), `paint(x, y, z, n, shut)` = its colour there (`shut` 0..1: how closed
 * in the place is), `lo` `hi` the box it lies in, `cell` the grid, `hidden(x, y, z)` = nobody ever sees this place: no surface is made there
 */
/** `eye`: how near the creases are looked for (a coarse cut asks for those of the fine one).
 * `soft` = [x, y, z, k]: the light sees it k of the way toward a round thing about that middle (paint and creases stay as they were cut) */
export function sculpt({ field, paint, lo, hi, cell, hidden = null, soft = null, eye = cell }) {
  const B = 5,
    nb = lo.map((v, c) => Math.ceil((hi[c] - v) / (cell * B))),
    n = nb.map((v) => v * B + 1),
    D = new Float32Array(n[0] * n[1] * n[2]).fill(9),
    at = (i, j, k) => i + n[0] * (j + n[1] * k),
    half = (cell * B * Math.sqrt(3)) / 2,
    p = (i, j, k) => [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell],
    cells = [];
  for (let bk = 0; bk < nb[2]; bk++)
    for (let bj = 0; bj < nb[1]; bj++)
      for (let bi = 0; bi < nb[0]; bi++) {
        if (Math.abs(field(...p((bi + 0.5) * B, (bj + 0.5) * B, (bk + 0.5) * B))) > half * 1.6) continue; // (a stretched ball's distance is a guess: look wider)
        for (let k = 0; k <= B; k++)
          for (let j = 0; j <= B; j++)
            for (let i = 0; i <= B; i++) {
              const q = [bi * B + i, bj * B + j, bk * B + k],
                a = at(...q);
              if (D[a] === 9) D[a] = field(...p(...q));
              if (i < B && j < B && k < B) cells.push(q);
            }
      }
  const own = new Map(),
    pos = [],
    off = [],
    idx = [];
  for (const [i, j, k] of cells) {
    const v = [];
    let inside = 0;
    for (let c = 0; c < 8; c++) inside += (v[c] = D[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) < 0 ? 1 : 0;
    if (inside === 0 || inside === 8) continue;
    const s = [0, 0, 0];
    let m = 0;
    for (let a = 0; a < 8; a++)
      for (const bit of [1, 2, 4]) {
        const b = a | bit;
        if (b === a || v[a] < 0 === v[b] < 0) continue;
        const t = v[a] / (v[a] - v[b]);
        s[0] += (a & 1) + (bit === 1 ? t : 0);
        s[1] += ((a >> 1) & 1) + (bit === 2 ? t : 0);
        s[2] += (a >> 2) + (bit === 4 ? t : 0);
        m++;
      }
    own.set(at(i, j, k), pos.length / 3);
    const at3 = p(i + s[0] / m, j + s[1] / m, k + s[2] / m);
    pos.push(...at3);
    off.push(!!hidden?.(...at3));
  }
  for (const [i, j, k] of cells) {
    if (!own.has(at(i, j, k))) continue;
    const a = D[at(i, j, k)] < 0;
    for (const [e, u, w] of [
      [
        [i + 1, j, k],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [i, j + 1, k],
        [0, 0, 1],
        [1, 0, 0],
      ],
      [
        [i, j, k + 1],
        [1, 0, 0],
        [0, 1, 0],
      ],
    ]) {
      if (D[at(...e)] < 0 === a) continue;
      const g = (x, y) => own.get(at(i - x * u[0] - y * w[0], j - x * u[1] - y * w[1], k - x * u[2] - y * w[2])),
        [A, Q, R, S] = [g(0, 0), g(1, 0), g(1, 1), g(0, 1)];
      if (A === undefined || Q === undefined || R === undefined || S === undefined) continue;
      if (off[A] && off[Q] && off[R] && off[S]) continue;
      if (a) idx.push(A, Q, R, A, R, S);
      else idx.push(A, R, Q, A, S, R);
    }
  }
  if (hidden) {
    // only the corners somebody uses
    const now = new Map(),
      was = pos.splice(0);
    idx.forEach((v, q) => {
      if (!now.has(v)) {
        now.set(v, now.size);
        pos.push(was[v * 3], was[v * 3 + 1], was[v * 3 + 2]);
      }
      idx[q] = now.get(v);
    });
  }
  const nor = [],
    col = [],
    E = eye * 0.4;
  for (let v = 0; v < pos.length; v += 3) {
    const [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]],
      d = field(x, y, z),
      N = [field(x + E, y, z) - d, field(x, y + E, z) - d, field(x, y, z + E) - d],
      l = Math.hypot(...N) || 1,
      m = N.map((q) => q / l);
    let shut = 0;
    for (const h of [eye * 1.6, eye * 4]) shut += Math.min(1, Math.max(0, (h - field(x + m[0] * h, y + m[1] * h, z + m[2] * h)) / h)) * 0.5;
    if (soft) {
      const o = [x - soft[0], y - soft[1], z - soft[2]],
        r = Math.hypot(...o) || 1,
        w = m.map((q, e) => q * (1 - soft[3]) + (o[e] / r) * soft[3]),
        lw = Math.hypot(...w) || 1;
      nor.push(...w.map((q) => q / lw));
    } else nor.push(...m);
    col.push(...paint(x, y, z, m, shut));
  }
  return finish(pos, nor, col, idx);
}

/**
 * cloth. `at(u, v)` = the point (u goes round to the left as seen from above, v goes up: then the outside is outside), `thick` metres, `paint(u, v, inside, p)`;
 * `round`: u closes on itself. The hem and the edges are closed.
 */
export function sheet({ at, nu, nv, thick = 0.006, paint, round = false, lined = true }) {
  const P = [],
    N = [],
    pos = [],
    nor = [],
    col = [],
    idx = [],
    id = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(round && i === nu ? 0 : i / nu, j / nv));
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const i0 = round ? (i + nu - 1) % nu : Math.max(0, i - 1),
        i1 = round ? (i + 1) % nu : Math.min(nu, i + 1),
        a = P[id(i0, j)],
        b = P[id(i1, j)],
        c = P[id(i, Math.max(0, j - 1))],
        d = P[id(i, Math.min(nv, j + 1))],
        U = b.map((q, k) => q - a[k]),
        V = d.map((q, k) => q - c[k]),
        n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]],
        l = Math.hypot(...n) || 1;
      N.push(n.map((q) => q / l));
    }
  for (const inside of lined ? [0, 1] : [0])
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = id(i, j),
          n = N[q],
          p = P[q].map((x, k) => x - n[k] * thick * inside);
        pos.push(...p);
        nor.push(...n.map((x) => (inside ? -x : x)));
        col.push(...paint(i / nu, j / nv, !!inside, p));
      }
  const M = (nu + 1) * (nv + 1);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [a, b, c, d] = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
      idx.push(a, b, c, a, c, d);
      if (lined) idx.push(M + a, M + c, M + b, M + a, M + d, M + c);
    }
  if (lined) {
    const edge = (a, b) => idx.push(b, M + b, a, a, M + b, M + a);
    for (let i = 0; i < nu; i++) {
      edge(id(i + 1, 0), id(i, 0)); // the hem
      edge(id(i, nv), id(i + 1, nv));
    }
    if (!round)
      for (let j = 0; j < nv; j++) {
        edge(id(0, j), id(0, j + 1));
        edge(id(nu, j + 1), id(nu, j));
      }
  }
  return finish(pos, nor, col, idx);
}

/** a tube over two bones (hip, knee, ankle): `r(t)` its radius, `fold(t, a)` -1 in a crease .. 1 on a ridge, `paint(t, a, f)` */
export class Hose {
  constructor({ r, fold, paint, rings = 26, sides = 16 }) {
    Object.assign(this, { rings, sides });
    const n = (rings + 1) * (sides + 1),
      col = [],
      idx = [];
    this.rad = new Float32Array(n);
    for (let i = 0; i <= rings; i++)
      for (let k = 0; k <= sides; k++) {
        const t = i / rings,
          a = ((k % sides) / sides) * Math.PI * 2,
          f = fold(t, a),
          q = i * (sides + 1) + k;
        this.rad[q] = r(t) * (1 + 0.07 * f);
        col.push(...paint(t, a, f));
        if (i < rings && k < sides) idx.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1);
      }
    this.geo = finish(new Array(n * 3).fill(0), new Array(n * 3).fill(0), col, idx);
    this.v = Array.from({ length: 6 }, () => new THREE.Vector3());
  }
  /** `front` = the way the knee points */
  bend(hip, knee, ankle, front) {
    const [P, T, N, B, A, C] = this.v,
      { rings, sides, rad } = this,
      pos = this.geo.attributes.position,
      nor = this.geo.attributes.normal;
    for (let i = 0; i <= rings; i++) {
      const u = i / rings,
        k = smooth(0.36, 0.64, u); // (a knee is a short bend)
      A.lerpVectors(hip, knee, u * 2);
      C.lerpVectors(knee, ankle, u * 2 - 1);
      P.lerpVectors(A, C, k);
      T.subVectors(knee, hip).normalize().lerp(A.subVectors(ankle, knee).normalize(), k).normalize();
      N.copy(front).addScaledVector(T, -front.dot(T)).normalize();
      B.crossVectors(T, N);
      for (let s = 0; s <= sides; s++) {
        const a = ((s % sides) / sides) * Math.PI * 2,
          q = i * (sides + 1) + s;
        A.set(0, 0, 0).addScaledVector(N, Math.cos(a)).addScaledVector(B, Math.sin(a));
        nor.setXYZ(q, A.x, A.y, A.z);
        pos.setXYZ(q, P.x + A.x * rad[q], P.y + A.y * rad[q], P.z + A.z * rad[q]);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}

/** the same shape with fewer corners: all that lie in one little box of `cell` become one, in the middle of them (paint and facing too) */
export function coarse(geo, cell) {
  const P = geo.attributes.position,
    N = geo.attributes.normal,
    C = geo.attributes.color,
    box = new Map(),
    to = [],
    pos = [],
    nor = [],
    col = [],
    many = [],
    idx = [];
  for (let i = 0; i < P.count; i++) {
    // (which way it faces counts: the two sides of a thin thing are not one place)
    const key =
      [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.floor(v / cell)).join() + [N.getX(i), N.getY(i), N.getZ(i)].map((v) => (v > 0 ? 1 : 0)).join('');
    let at = box.get(key);
    if (at === undefined) {
      box.set(key, (at = many.length));
      many.push(0);
      for (const a of [pos, nor, col]) a.push(0, 0, 0);
    }
    to.push(at);
    many[at]++;
    [
      [pos, P],
      [nor, N],
      [col, C],
    ].forEach(([a, A]) => {
      a[at * 3] += A.getX(i);
      a[at * 3 + 1] += A.getY(i);
      a[at * 3 + 2] += A.getZ(i);
    });
  }
  many.forEach((n, at) => {
    const l = Math.hypot(nor[at * 3], nor[at * 3 + 1], nor[at * 3 + 2]) || 1;
    for (let e = at * 3; e < at * 3 + 3; e++) {
      pos[e] /= n;
      col[e] /= n;
      nor[e] /= l;
    }
  });
  const count = geo.index ? geo.index.count : P.count,
    old = geo.index ? geo.index.array : [...new Array(count).keys()];
  for (let q = 0; q < count; q += 3) {
    const [a, b, c] = [to[old[q]], to[old[q + 1]], to[old[q + 2]]];
    if (a !== b && b !== c && c !== a) idx.push(a, b, c);
  }
  const g = finish(pos, nor, col, idx);
  g.userData = geo.userData;
  return g;
}
