// THE QUAY'S OWN PROPS (2026-12-23, after an outside review: "day-one placeholder props in hero shots"): crates with battens and iron, barrels of staves,
// fish stalls under sagging cloth, a working fishing boat, a dock crane, storm lanterns, and the captives in their cradles. Every part of every one of them
// is painted by its vertices (planks, grime, rust, the waterline) and lands in one of four shared materials, so a richer level is FEWER draw calls, not
// more. Drawn only: the sizes the simulation knows (defs.js PROPS) are kept.
import * as THREE from 'three';
import { bas, lam } from './models.js';

const TAU = Math.PI * 2,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  V = (p) => new THREE.Vector3(...p);
/** a number from 0 to 1 that is always the same for the same place */
export const chance = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const rgb = {};
const paint = (hex) => (Array.isArray(hex) ? hex : (rgb[hex] ??= new THREE.Color(hex).toArray()));

/** collects painted parts and gives them back as one mesh for each material */
export class Kit {
  constructor(tex = {}) {
    const map = (n) => (tex[n] ? { map: tex[n] } : {});
    this.mats = {
      wood: () => lam({ ...map('crate_wood_a'), vertexColors: true, side: THREE.DoubleSide }), // (a stave is seen from inside when the cask bursts)
      plain: () => lam({ vertexColors: true, side: THREE.DoubleSide }),
      cloth: () => lam({ ...map('awning_stripe_a'), vertexColors: true, side: THREE.DoubleSide }),
      flesh: () => lam({ ...map('pod_organic_a'), vertexColors: true, side: THREE.DoubleSide }),
      glow: () => bas({ vertexColors: true }),
    };
    this.parts = new Map();
    this.at = new THREE.Matrix4();
    this.breaks = null; // what is added next belongs to this breakable thing (decor.js): { kind, n, ... }
    this.shade = null; // (x, y, z) in the prop's own space -> a factor on the paint: grime
  }
  /** what is added next stands at `p`, turned by `r` (x, y, z), scaled by `s` */
  place(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    this.at.compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s));
    return this;
  }
  /** a geometry in one paint: a colour, or (x, y, z in its own space) => [r, g, b] */
  add(mat, geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo,
      at = g.attributes.position,
      col = new Float32Array(at.count * 3),
      m = this.at.clone().multiply(new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(s))),
      own = typeof color === 'function' ? null : paint(color);
    for (let i = 0; i < at.count; i++) col.set(own ?? color(at.getX(i), at.getY(i), at.getZ(i)), i * 3);
    g.applyMatrix4(m);
    if (this.shade)
      for (let i = 0; i < at.count; i++) {
        const k = this.shade(at.getX(i), at.getY(i), at.getZ(i));
        for (let c = 0; c < 3; c++) col[i * 3 + c] *= k;
      }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (this.breaks) g.userData.breaks = this.breaks;
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  box(mat, w, h, d, color, p, r) {
    return this.add(mat, mat === 'wood' ? plank(w, h, d, p) : new THREE.BoxGeometry(w, h, d), color, p, r);
  }
  /** a surface of nu x nv patches: f(u, v) -> [x, y, z]; `uv(u, v)` for painted cloth and skin */
  sheet(mat, nu, nv, f, color, uv = (u, v) => [u, v]) {
    const pos = [],
      tx = [],
      idx = [],
      col = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv;
        pos.push(...f(u, v));
        tx.push(...uv(u, v));
        col.push(typeof color === 'function' ? color(u, v) : paint(color));
        const a = j * (nu + 1) + i;
        if (i < nu && j < nv) idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tx, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    let k = 0;
    return this.add(mat, g, () => col[idx[k++]]);
  }
  /** a rope, a rib, a limb: a tube through points, its radius a number or r(t) */
  tube(mat, pts, r, color, seg = 6, round = 6) {
    const c = new THREE.CatmullRomCurve3(pts.map(V)),
      frames = c.computeFrenetFrames(seg, false);
    return this.sheet(
      mat,
      round,
      seg,
      (u, v) => {
        const i = Math.round(v * seg),
          p = c.getPointAt(v),
          k = typeof r === 'function' ? r(v) : r,
          a = -u * TAU,
          n = frames.normals[i],
          b = frames.binormals[i];
        return [0, 1, 2].map((q) => p.getComponent(q) + (n.getComponent(q) * Math.cos(a) + b.getComponent(q) * Math.sin(a)) * k);
      },
      typeof color === 'function' ? (u, v) => color(v, u) : color,
      (u, v) => [u, v * 2],
    );
  }
  /** a straight bar between two points */
  bar(mat, a, b, w, color, h = w) {
    const d = V(b).sub(V(a)),
      L = d.length(),
      q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()),
      e = new THREE.Euler().setFromQuaternion(q);
    return this.box(
      mat,
      L,
      h,
      w,
      color,
      [0, 1, 2].map((i) => (a[i] + b[i]) / 2),
      [e.x, e.y, e.z],
    );
  }
  ball(mat, r, color, p, s = [1, 1, 1], n = 8, rot = [0, 0, 0]) {
    return this.add(mat, new THREE.SphereGeometry(r, n, Math.max(4, n - 2)), color, p, rot, s);
  }
  group() {
    const g = new THREE.Group();
    for (const [mat, list] of this.parts)
      for (const geo of list) {
        const m = new THREE.Mesh(geo, this.mats[mat]());
        if (geo.userData.breaks) m.userData.breaks = geo.userData.breaks;
        g.add(m);
      }
    return g;
  }
}
/** a piece of timber: the grain of one painted plank runs along its length, a different stretch of it on every piece */
function plank(w, h, d, p = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(w, h, d),
    uv = g.attributes.uv,
    n = g.attributes.normal,
    at = g.attributes.position,
    size = [w, h, d],
    long = size.indexOf(Math.max(...size)),
    off = chance(p[0] * 3.1 + p[2], p[1] * 5.3),
    row = off < 0.5 ? 0.03 : 0.77;
  for (let i = 0; i < uv.count; i++) {
    const v = [at.getX(i), at.getY(i), at.getZ(i)],
      f = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs),
      cross = [0, 1, 2].filter((k) => k !== long).sort((a, b) => f[a] - f[b])[0];
    uv.setXY(i, off + (v[long] + size[long] / 2) / 1.3, row + clamp((v[cross] + size[cross] / 2) / 1.1, 0, 0.19));
  }
  return g;
}

const IRON = 0x34363c,
  RUST = 0x6a3a22,
  WOOD = 0xffffff,
  DARK = 0x15131a;
/** paint made lighter or darker, piece by piece */
const tone = (hex, k) => {
  const c = paint(hex);
  return () => [c[0] * k, c[1] * k, c[2] * k];
};
/** dirt that climbs from the ground */
const grime = (x, y) => 0.55 + 0.45 * smooth(0, 0.55, y);

/** one packing case, `s` metres: the painted boards set back in a frame of battens. `kind` 0 stencilled, 1 braced, 2 bound in iron with rope handles */
function packing(k, s, kind, seed) {
  const b = 0.13 * s,
    t = 0.05,
    e = s / 2 - t / 2,
    lift = 1.05 + 0.5 * chance(seed, 1);
  k.add('wood', new THREE.BoxGeometry(s - 0.07, s - 0.07, s - 0.07), tone(WOOD, lift), [0, s / 2, 0]);
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2,
      put = (w, h, x, y, rz = 0, z = e, c = 1.7) => {
        const w0 = chance(seed + f, x * 7 + y * 3);
        k.box('wood', w, h, t, tone(WOOD, c + 0.7 * w0), [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)], [0, a, rz]);
      };
    put(s, b, 0, b / 2);
    put(s, b, 0, s - b / 2);
    for (const q of [-1, 1]) put(b, s - b * 2, q * (s / 2 - b / 2), s / 2);
    if (kind === 1) {
      const L = Math.hypot(s - 2 * b, s - 2 * b) - b * 0.6;
      put(L, b * 0.9, 0, s / 2, Math.PI / 4, e - 0.012, 1.45);
      if (f % 2) put(L, b * 0.9, 0, s / 2, -Math.PI / 4, e - 0.02, 1.35);
    }
    if (kind === 2) {
      for (const y of [0.3, 0.7])
        k.box('plain', s + 0.02, 0.055, 0.02, tone(y < 0.5 ? RUST : IRON, 1), [Math.sin(a) * (s / 2 + 0.004), s * y, Math.cos(a) * (s / 2 + 0.004)], [0, a, 0]);
      if (f % 2) {
        const h = [-0.17, -0.09, 0.09, 0.17].map((x, i) => [x, s * 0.56 - (i % 3 ? 0.13 : 0), s / 2 + (i % 3 ? 0.07 : 0.02)]);
        k.tube(
          'plain',
          h.map(([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]),
          0.022,
          0x9a8458,
          6,
          5,
        );
      }
    }
    // the iron at the corners, and its nails
    const c = s / 2 + 0.006;
    for (const y of [0.09, s - 0.09]) {
      k.box('plain', 0.17, 0.17, 0.17, tone(chance(seed, f + y) < 0.4 ? RUST : IRON, 1.1), [
        (c - 0.08) * Math.SQRT2 * Math.sin(a + 0.785),
        y,
        (c - 0.08) * Math.SQRT2 * Math.cos(a + 0.785),
      ]);
    }
  }
  // the lid: boards across, two battens along
  for (let i = 0; i < 5; i++)
    k.box('wood', s - 0.05, 0.03, (s - 0.06) / 5 - 0.018, tone(WOOD, 1.5 + 0.8 * chance(seed + i, 9)), [0, s - 0.022, ((i - 2) * (s - 0.06)) / 5]);
}
/**
 * THE PAINT THAT MEANS SUPPLIES (drops.js openSupply): two broad cream straps over the case with an orange lozenge where they cross, on every side and on the
 * lid; a cask wears the same in a band. Nothing else in the level is painted so, and every one of them pays.
 */
const CREAM = 0xf8ecd0,
  SIGNAL = 0xff6a14;
function supplyMark(k, s) {
  const e = s / 2 + 0.026,
    lozenge = (p, r) => {
      k.box('plain', 0.4 * s, 0.4 * s, 0.022, tone(0x1c1a22, 1), p, r);
      k.box('plain', 0.32 * s, 0.32 * s, 0.034, tone(SIGNAL, 1.75), p, r);
    };
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2,
      at = (y, z = e) => [z * Math.sin(a), y, z * Math.cos(a)];
    k.box('plain', 0.2 * s, s * 0.985, 0.02, tone(CREAM, 1.35), at(s / 2), [0, a, 0]);
    k.box('plain', s * 1.05, 0.2 * s, 0.02, tone(CREAM, 1.35), at(s / 2, e + 0.004), [0, a, 0]);
    lozenge(at(s / 2, e + 0.016), [0, a, Math.PI / 4]);
  }
  k.box('plain', 0.2 * s, 0.02, s * 1.04, tone(CREAM, 1.5), [0, s + 0.004, 0]);
  k.box('plain', s * 1.04, 0.02, 0.2 * s, tone(CREAM, 1.5), [0, s + 0.008, 0]);
  lozenge([0, s + 0.02, 0], [Math.PI / 2, 0, Math.PI / 4]);
}
export function quayCrate(tex, seed = 0, supply = false) {
  const k = new Kit(tex);
  k.shade = grime;
  packing(k, 1.1, supply ? 0 : Math.floor(chance(seed, 4) * 3), seed);
  if (supply) supplyMark(k, 1.1);
  return k.group();
}
/** two cases, the upper one smaller and turned; now and then a coil of rope or a thrown sheet on top */
export function quayCrates(tex, seed = 0, supply = false) {
  const k = new Kit(tex),
    kind = Math.floor(chance(seed, 4) * 3);
  k.shade = grime;
  packing(k, 1.1, kind, seed);
  k.place([0.08, 1.1, -0.05], [0, 0.35, 0]);
  packing(k, 0.98, supply ? 0 : (kind + 1) % 3, seed + 5);
  if (supply) supplyMark(k, 0.98);
  else if (chance(seed, 8) < 0.5) {
    // an old sheet thrown over a corner of it
    const c = [0x6a6a52, 0x4c5a5e][seed % 2];
    k.sheet(
      'plain',
      10,
      10,
      (u, v) => {
        const x = (u - 0.42) * 1.35,
          z = (v - 0.4) * 1.35,
          over = Math.max(0, Math.abs(x) - 0.51, Math.abs(z) - 0.51),
          fold = 0.035 * Math.sin(u * 19 + v * 7) * smooth(0, 0.2, over);
        return [clamp(x, -0.52, 0.52) + fold + Math.sign(x) * over * 0.12, 1.0 - over * 1.5, clamp(z, -0.52, 0.52) - fold + Math.sign(z) * over * 0.12];
      },
      (u, v) => paint(c).map((q) => q * (0.75 + 0.45 * chance(Math.round(u * 10), Math.round(v * 10)))),
    );
  } else
    for (let i = 0; i < 3; i++)
      k.add('plain', new THREE.TorusGeometry(0.24 - i * 0.03, 0.045, 5, 14), tone(0x9a8458, 0.8 + 0.15 * i), [0.1, 1.02 + i * 0.07, 0.08], [Math.PI / 2, 0, 0]);
  return k.group();
}

/** a cask of twelve staves, four hoops and a sunken head; r 0.4 at the belly, 1 m high */
export function cask(k, seed, wet = 0) {
  const N = 12,
    r = (v) => 0.315 + 0.085 * Math.sin(Math.PI * clamp(v)) ** 0.8;
  k.sheet(
    'wood',
    N * 3,
    6,
    (u, v) => {
      const i = Math.round(u * N * 3),
        a = ((Math.floor(i / 3) + [0, 0.1, 0.9][i % 3]) / N) * TAU,
        q = r(v) - (i % 3 ? 0 : 0.014);
      return [Math.sin(a) * q, v, Math.cos(a) * q];
    },
    (u, v) => {
      const i = Math.round(u * N * 3) % (N * 3),
        c = i % 3 ? 1.25 + 0.75 * chance(seed, Math.floor(i / 3)) : 0.25;
      return [c, c * (0.94 - wet * 0.1), c * (0.86 + wet * 0.3)];
    },
    (u, v) => [v * 0.8 + chance(seed), 0.03 + 0.19 * ((u * N) % 1)],
  );
  for (const [y, h] of [
    [0.06, 0.07],
    [0.27, 0.055],
    [0.73, 0.055],
    [0.94, 0.07],
  ])
    k.add(
      'plain',
      new THREE.CylinderGeometry(r(y + 0.03) + 0.012, r(y - 0.03) + 0.012, h, 24, 1, true),
      (x, yy, z) => paint(chance(Math.round(x * 9), Math.round(z * 9 + y * 40)) < 0.35 ? RUST : IRON),
      [0, y, 0],
    );
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.118;
    k.box('wood', 2 * Math.sqrt(0.302 ** 2 - (Math.abs(z) + 0.04) ** 2 * 0.86), 0.03, 0.108, tone(WOOD, 1.2 + 0.6 * chance(seed + i, 2)), [0, 0.945, z]);
  }
  k.add('plain', new THREE.CylinderGeometry(0.3, 0.3, 0.01, 20), DARK, [0, 0.925, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.035, 0.03, 0.05, 7), 0x9a7a4a, [0.12, 0.97, 0.05]);
}
/**
 * THE PAINT THAT MEANS FIRE (engine/falls.js): a cask black with pitch, a broad red band round it with a pale flame on every side, and tar that has run over
 * the lip. Nothing else in the level is black and red: supplies are cream and orange.
 */
function tarMark(k, seed) {
  k.shade = null;
  const RED = 0xc8140c,
    R = 0.41;
  k.add('plain', new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.4, 24, 1, true), tone(RED, 1.25), [0, 0.5, 0]);
  for (const y of [0.28, 0.72]) k.add('plain', new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.035, 24, 1, true), tone(0xf0d8a8, 1.15), [0, y, 0]);
  // a flame: a fat drop with a bitten side, and a small one in it
  const flame = [
    [0, 0.17],
    [0.045, 0.1],
    [0.03, 0.055],
    [0.085, 0.075],
    [0.11, 0],
    [0.08, -0.09],
    [0, -0.13],
    [-0.085, -0.085],
    [-0.11, 0],
    [-0.07, 0.05],
    [-0.045, 0.02],
    [-0.04, 0.09],
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.3;
    for (const [s, c, out, dy] of [
      [1.12, 0xfff0c8, 0.016, 0],
      [0.5, RED, 0.022, -0.045],
    ]) {
      // prettier-ignore
      const shape = new THREE.Shape(flame.map(([x, y]) => new THREE.Vector2(x * s, y * s + dy))),
        g = new THREE.ShapeGeometry(shape),
        at = g.attributes.position;
      for (let q = 0; q < at.count; q++) at.setZ(q, Math.sqrt(Math.max(0, R * R - at.getX(q) ** 2)) + out);
      k.add('plain', g, tone(c, c === RED ? 1.2 : 1.5), [0, 0.5, 0], [0, a, 0]);
    }
  }
  const pitch = 0x0c0a10;
  k.add('plain', new THREE.CylinderGeometry(0.3, 0.32, 0.05, 18), pitch, [0, 0.965, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + chance(seed, i),
      l = 0.1 + 0.3 * chance(i, seed);
    k.tube(
      'plain',
      [
        [Math.sin(a) * 0.3, 0.985, Math.cos(a) * 0.3],
        [Math.sin(a) * 0.36, 0.95, Math.cos(a) * 0.36],
        [Math.sin(a) * (0.372 + 0.05 * l), 0.95 - l, Math.cos(a) * (0.372 + 0.05 * l)],
      ],
      (t) => 0.032 + 0.012 * t,
      pitch,
      5,
      5,
    );
  }
}
export function quayBarrel(tex, seed = 0, supply = false, tar = false) {
  const k = new Kit(tex);
  k.shade = tar ? (x, y) => 0.16 + 0.1 * smooth(0, 0.6, y) : grime;
  k.place([0, 0, 0], [0, seed * 1.3, 0]);
  cask(k, seed, chance(seed, 6) < 0.4 ? 1 : 0);
  if (tar) tarMark(k, seed);
  if (supply) {
    const ring = (y, h, c, out) =>
      k.add('plain', new THREE.CylinderGeometry(0.41 + out, 0.41 + out, h, 24, 1, true), tone(c, c === SIGNAL ? 1.75 : 1.35), [0, y, 0]);
    ring(0.5, 0.34, CREAM, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      k.box('plain', 0.25, 0.25, 0.03, tone(0x1c1a22, 1), [Math.sin(a) * 0.412, 0.5, Math.cos(a) * 0.412], [0, a, Math.PI / 4]);
      k.box('plain', 0.2, 0.2, 0.045, tone(SIGNAL, 1.75), [Math.sin(a) * 0.415, 0.5, Math.cos(a) * 0.415], [0, a, Math.PI / 4]);
    }
    k.add('plain', new THREE.CylinderGeometry(0.21, 0.21, 0.02, 4), tone(SIGNAL, 1.75), [0, 0.975, 0]);
  }
  return k.group();
}

/** a herring: silver under, slate over, a forked tail; 0.42 m */
function fish(k, p, r, s = 1, hue = 0) {
  const back = [0x33505e, 0x4a4a5c, 0x6a4a3a][hue % 3],
    belly = [0xb8c4c4, 0xc8bca8, 0xc89a78][hue % 3],
    old = k.at.clone(),
    m = new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s));
  k.at = old.clone().multiply(m);
  k.add('plain', new THREE.SphereGeometry(1, 9, 6), (x, y) => paint(y > 0.15 ? back : belly), [0, 0, 0], [0, 0, 0], [0.19, 0.065, 0.042]);
  k.sheet('plain', 1, 2, (u, v) => [-0.17 - u * 0.11 + (u ? 0.05 * (1 - Math.abs(v * 2 - 1)) : 0), (v - 0.5) * (0.03 + u * 0.15), 0], back);
  k.box('plain', 0.07, 0.05, 0.006, back, [0.02, 0.07, 0], [0, 0, -0.4]);
  k.ball('plain', 0.011, DARK, [0.14, 0.012, 0.028], [1, 1, 1], 5);
  k.at = old;
}
export function quayStall(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = grime;
  // the counter: upright boards, no two alike, under a top of three planks
  for (let i = 0; i < 10; i++) {
    const h = 0.8 - 0.06 * chance(seed, i);
    k.box('wood', 0.175, h, 0.035, tone(WOOD, 1.1 + 1.1 * chance(seed + i, 3)), [-0.855 + i * 0.19, 0.84 - h / 2, 0.4], [0, 0, 0.02 * (chance(i, seed) - 0.5)]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) k.box('wood', 0.035, 0.78, 0.19, tone(WOOD, 1 + 0.8 * chance(i, s + seed)), [s * 0.93, 0.44, -0.31 + i * 0.2]);
  for (let i = 0; i < 3; i++) k.box('wood', 2.06, 0.05, 0.3, tone(WOOD, 1.9 + 0.5 * chance(i, seed)), [0.02 * (i - 1), 0.87, (i - 1) * 0.315]);
  // four posts and the rails the cloth is tied to
  for (const [x, z, h] of [
    [-0.95, -0.44, 2.45],
    [0.95, -0.44, 2.45],
    [-0.95, 0.47, 2.0],
    [0.95, 0.47, 2.0],
  ])
    k.box('wood', 0.075, h, 0.075, tone(WOOD, 1.1), [x, h / 2, z]);
  k.bar('wood', [-1.1, 2.42, -0.44], [1.1, 2.42, -0.44], 0.05, tone(WOOD, 1.3));
  k.bar('wood', [-1.1, 1.98, 0.47], [1.1, 1.98, 0.47], 0.05, tone(WOOD, 1.3));
  // the cloth: it sags between the rails, and hangs over the front in scallops
  k.sheet(
    'cloth',
    16,
    9,
    (u, v) => {
      const x = (u - 0.5) * 2.36,
        sag = 0.09 * Math.sin(Math.PI * clamp(v / 0.78)) * (1 + 0.35 * Math.sin(u * 9 + seed)),
        d = Math.max(0, v - 0.78) / 0.22,
        z = -0.5 + clamp(v / 0.78) * 1.06;
      return [x, 2.47 - clamp(v / 0.78) * 0.45 - sag - d * (0.2 + 0.09 * Math.abs(Math.sin(u * Math.PI * 6))), z + d * 0.05 + 0.02 * d * Math.sin(u * 23)];
    },
    (u, v) => {
      const c = 0.62 + 0.4 * chance(Math.round(u * 16), Math.round(v * 9) + seed) - 0.25 * smooth(0.7, 1, v);
      return [c, c, c * 0.94];
    },
    (u, v) => [u * 2.4, v * 0.9],
  );
  // the catch: two trays of ice tipped toward you, and three on hooks
  for (const [x, n] of [
    [-0.46, 0],
    [0.46, 1],
  ]) {
    for (const [w, d, px, pz] of [
      [0.84, 0.03, 0, 0.31],
      [0.84, 0.03, 0, -0.31],
      [0.03, 0.62, 0.41, 0],
      [0.03, 0.62, -0.41, 0],
    ])
      k.box('wood', w, 0.12, d, tone(WOOD, 1.7), [x + px, 0.97 - pz * 0.14, pz * 0.98], [0.14, 0, 0]);
    k.sheet(
      'plain',
      9,
      6,
      (u, v) => [x + (u - 0.5) * 0.8, 0.96 - (v - 0.5) * 0.09 + 0.035 * chance(u * 9 + n, v * 6), (v - 0.5) * 0.6],
      (u, v) => paint(0x9ab4c0).map((c) => c * (0.7 + 0.5 * chance(u * 9, v * 6 + n))),
    );
    for (let i = 0; i < 6; i++)
      fish(
        k,
        [x - 0.27 + (i % 3) * 0.27, 1.02 - (i < 3 ? -0.02 : 0.03), i < 3 ? -0.14 : 0.14],
        [Math.PI / 2 - 0.15, 0, 1.35 + 0.35 * chance(i, seed)],
        0.92,
        seed + n + (i === 4 ? 1 : 0),
      );
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.55 + i * 0.3;
    k.bar('plain', [x, 1.97, 0.47], [x, 1.8, 0.47], 0.012, IRON);
    fish(k, [x, 1.56, 0.47], [0, 0.4 * i, Math.PI / 2 + Math.PI], 1.25, seed + 1);
  }
  // the scales
  k.bar('plain', [0.62, 1.97, 0.47], [0.62, 1.62, 0.47], 0.012, IRON);
  k.add('plain', new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), 0xb08a3a, [0.62, 1.66, 0.47], [Math.PI / 2, 0, 0]);
  k.add('plain', new THREE.SphereGeometry(0.15, 12, 4, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), 0xb08a3a, [0.62, 1.52, 0.47]);
  for (const s of [-1, 1]) k.bar('plain', [0.62, 1.6, 0.47], [0.62 + s * 0.13, 1.45, 0.47], 0.008, IRON);
  return k.group();
}

/**
 * a storm lantern: { group, light }; the group's origin is the floor under it, the flame at 2.25 m. It hangs on a rod from the ceiling `ceil` metres up, or, where there is
 * only sky (`crook`), from an iron crook that stands 85 cm off, on the side the group is turned to
 */
export function quayLantern(ceil = 3.6, crook = false) {
  const k = new Kit(),
    hook = new Kit(),
    y = 2.1;
  if (crook) {
    // prettier-ignore
    hook.tube('plain', [[0, 0, 0.85], [0, 1.5, 0.85], [0, 2.5, 0.84], [0, 2.86, 0.6], [0, 2.86, 0.24], [0, 2.7, 0.03], [0, 2.52, 0]], 0.028, IRON, 26, 6);
    hook.add('plain', new THREE.CylinderGeometry(0.1, 0.16, 0.1, 8), IRON, [0, 0.05, 0.85]);
    for (const t of [0.9, 1.7]) hook.add('plain', new THREE.TorusGeometry(0.04, 0.016, 5, 10), 0x8a6a34, [0, t, 0.85], [Math.PI / 2, 0, 0]);
  } else {
    hook.bar('plain', [0, ceil, 0], [0, y + 0.42, 0], ceil > 16 ? 0.054 : 0.018, IRON); // (a long thin one, seen from afar, was a dotted line)
    hook.add('plain', new THREE.CylinderGeometry(0.06, 0.1, 0.04, 8), IRON, [0, ceil - 0.02, 0]);
  }
  k.add('plain', new THREE.TorusGeometry(0.1, 0.011, 4, 12, Math.PI), IRON, [0, y + 0.32, 0]);
  k.add('plain', new THREE.ConeGeometry(0.13, 0.1, 8), 0x7a2a1e, [0, y + 0.33, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.1, 0.12, 0.09, 8), 0x7a2a1e, [0, y + 0.03, 0]);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.4;
    k.bar('plain', [Math.sin(a) * 0.1, y + 0.05, Math.cos(a) * 0.1], [Math.sin(a) * 0.1, y + 0.31, Math.cos(a) * 0.1], 0.014, IRON);
  }
  k.ball('glow', 0.06, 0xffd48a, [0, y + 0.17, 0], [0.9, 1.5, 0.9], 7);
  const light = new THREE.PointLight(0xffb060, 70, 14, 2);
  light.userData.base = 70;
  light.userData.flicker = 'lamp';
  return { group: headed(hook, k), light };
}
/** a lamp in two parts: what stays, and the head that comes down when it is shot (falls.js), which says so (`userData.head`) */
function headed(still, head) {
  const g = still.group(),
    h = head.group();
  h.userData.head = true;
  g.add(h);
  return g;
}
/** a coil of rope lying loose, and its end */
export function quayCoil(seed = 0) {
  const k = new Kit();
  for (let i = 0; i < 4; i++)
    k.add(
      'plain',
      new THREE.TorusGeometry(0.27 - i * 0.022, 0.034, 5, 18),
      tone(0x9a8458, 0.72 + 0.12 * i),
      [0.012 * chance(seed, i), 0.034 + i * 0.056, 0.012 * i],
      [Math.PI / 2 + 0.05 * (chance(seed, i + 9) - 0.5), 0, 0],
    );
  // prettier-ignore
  k.tube('plain', [[0.27, 0.03, 0], [0.38, 0.03, 0.12], [0.33, 0.03, 0.32], [0.46, 0.03, 0.42]], 0.03, 0x9a8458, 10, 5);
  return k.group();
}

const HULLS = [
  { hull: 0x2c5662, band: 0xd8a848, sail: 0xa8502c, set: true },
  { hull: 0x7a2f28, band: 0xd8cdb0, sail: 0xb8a888, set: false },
];
/** a fishing lugger, 8 m: the bow at +x, her deck at y = 0.6. One has her tan sail set, one has it furled */
export function quayBoat(tex, seed = 0) {
  const k = new Kit(tex),
    C = HULLS[seed % 2],
    X = (t) => -3.9 + t * 8,
    half = (t) => 1.25 * (1 - clamp((t - 0.36) / 0.64) ** 2.3) ** 0.72 * (0.74 + 0.26 * smooth(0, 0.36, t)),
    sheer = (t) => 0.78 + 1.5 * (t - 0.36) ** 2 + 0.3 * clamp(t - 0.6),
    side = (t, a) => {
      // a: 0 the port rail, 0.5 the keel, 1 the starboard rail
      const q = Math.abs(a * 2 - 1),
        s = Math.sign(a * 2 - 1);
      return [X(t) + 0.25 * t * q, sheer(t) - (sheer(t) + 0.55) * (1 - q ** 2.2) * (1 - 0.25 * clamp(t - 0.8) * 5), s * half(t) * q ** 0.55];
    };
  k.sheet('plain', 26, 24, side, (t, a) => {
    const [, y] = side(t, a),
      below = sheer(t) - y,
      strake = Math.floor(below / 0.15),
      dirt = 0.72 + 0.4 * chance(Math.round(t * 26), strake),
      c = paint(y < 0.02 ? 0x3a2226 : below < 0.13 ? C.band : C.hull);
    return c.map((q) => q * dirt * (strake % 2 ? 0.86 : 1.06));
  });
  k.sheet(
    'plain',
    8,
    1,
    (u, v) => (v ? side(0, u) : [X(0), sheer(0) - 0.1, 0]),
    (u) => tone(C.hull, u > 0.3 && u < 0.7 ? 0.6 : 0.9)(),
  ); // the transom
  // the deck, plank by plank, and the rail
  for (let i = 0; i < 9; i++) {
    const z = (i - 4) * 0.255;
    let a = 0,
      b = 1;
    while (half(a) < Math.abs(z) + 0.13 && a < 0.5) a += 0.02;
    while (half(b) < Math.abs(z) + 0.13 && b > 0.4) b -= 0.02;
    k.box('wood', (b - a) * 8, 0.04, 0.24, tone(WOOD, 1.2 + 0.7 * chance(i, seed)), [X((a + b) / 2), 0.56, z]);
  }
  for (const s of [0, 1])
    k.tube(
      'wood',
      Array.from({ length: 9 }, (_, i) => side(0.005 + i * 0.123, s)),
      0.055,
      tone(WOOD, 1.9),
      22,
      5,
    );
  k.bar('wood', [X(1) + 0.1, 0.1, 0], [X(1) + 0.34, 1.75, 0], 0.13, tone(WOOD, 1.2)); // the stem
  // the wheelhouse
  const hx = -1.75;
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1]) k.box('plain', 0.262, 1.62, 0.05, tone(0xcabd9a, 0.72 + 0.4 * chance(i, s + seed)), [hx - 0.81 + i * 0.27, 1.36, s * 0.68]);
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) k.box('plain', 0.05, 1.62, 0.262, tone(0xcabd9a, 0.72 + 0.4 * chance(i, s + 7)), [hx + s * 0.95, 1.36, -0.54 + i * 0.27]);
  k.sheet(
    'plain',
    4,
    6,
    (u, v) => [hx + (u - 0.5) * 2.3, 2.17 + 0.17 * Math.cos((v - 0.5) * 2.4), (v - 0.5) * 1.76],
    (u, v) => tone(0x5a2622, 0.8 + 0.4 * chance(u * 4, v * 6))(),
  );
  for (const s of [-1, 1])
    for (const x of [-0.45, 0.4]) {
      k.box('plain', 0.56, 0.5, 0.03, 0x6a4a2a, [hx + x, 1.72, s * 0.705]);
      k.box('plain', 0.44, 0.38, 0.035, x < 0 && s > 0 ? 0xc08a48 : 0x1a2430, [hx + x, 1.72, s * 0.71]);
      k.box('plain', 0.03, 0.4, 0.045, 0x6a4a2a, [hx + x, 1.72, s * 0.712]);
    }
  for (const z of [-0.34, 0.34]) k.box('plain', 0.03, 0.42, 0.46, 0x1a2430, [hx + 0.975, 1.74, z]);
  k.box('plain', 0.035, 1.35, 0.6, 0x3a2a1e, [hx - 0.975, 1.26, 0.1]);
  k.tube(
    'plain',
    [
      [hx - 0.6, 2.2, -0.3],
      [hx - 0.6, 2.75, -0.3],
      [hx - 0.72, 2.95, -0.3],
    ],
    0.07,
    IRON,
    5,
    7,
  );
  for (let i = 0; i < 8; i++)
    k.add('plain', new THREE.TorusGeometry(0.22, 0.06, 6, 3, TAU / 8), i % 2 ? 0xd8cdb0 : 0xa83226, [hx + 0.02, 1.15, 0.76], [0, 0, (i * TAU) / 8]);
  // the mast, its yard and stays
  const mx = 0.95,
    top = 6.6;
  k.tube(
    'wood',
    [
      [mx, 0.5, 0],
      [mx, 3.6, 0],
      [mx - 0.08, top, 0],
    ],
    (t) => 0.095 - 0.045 * t,
    tone(WOOD, 1.7),
    6,
    7,
  );
  for (const p of [side(0.42, 0), side(0.42, 1), side(0.72, 0), side(0.72, 1), [X(1) + 0.3, 1.7, 0], [X(0.02), sheer(0), 0]])
    k.bar('plain', [mx - 0.06, top - 0.25, 0], p, 0.018, DARK);
  k.add('plain', new THREE.ConeGeometry(0.05, 0.4, 4), 0xa83226, [mx - 0.24, top - 0.02, 0], [0, 0, Math.PI / 2]);
  if (C.set) {
    // a lugsail: a yard across, the cloth full of the evening's last wind, patched
    const A = [mx + 1.25, 4.5, 0.12],
      B = [mx - 1.9, 6.1, 0.12];
    k.bar('wood', A, B, 0.09, tone(WOOD, 1.9));
    k.sheet(
      'plain',
      12,
      12,
      (u, v) => {
        const x = A[0] + (B[0] - A[0]) * u - v * (0.1 - 0.35 * u),
          y0 = A[1] + (B[1] - A[1]) * u,
          belly = 0.62 * Math.sin(Math.PI * (0.12 + 0.88 * u)) * Math.sin(Math.PI * 0.86 * v); // (laced to the yard)
        return [x, y0 + (1.5 + 0.18 * Math.sin(Math.PI * u) - y0) * v, 0.14 + belly];
      },
      (u, v) => {
        const seam = Math.round(u * 12) % 3 === 0 ? 0.72 : 1,
          patch = u > 0.55 && u < 0.76 && v > 0.55 && v < 0.76 ? 1.35 : 1;
        return paint(C.sail).map((q) => q * seam * patch * (0.8 + 0.3 * chance(Math.round(u * 12), Math.round(v * 12))) * (1 - 0.2 * v));
      },
    );
  } else {
    // furled along a lowered yard
    k.bar('wood', [mx + 1.7, 2.35, 0.14], [mx - 2.0, 2.95, 0.14], 0.08, tone(WOOD, 1.9));
    k.tube(
      'plain',
      Array.from({ length: 9 }, (_, i) => [mx + 1.55 - i * 0.42, 2.27 + i * 0.066 - (i % 2) * 0.05, 0.16]),
      (t) => 0.17 + 0.045 * Math.sin(t * 25),
      (t) => tone(C.sail, 0.8 + 0.3 * chance(Math.round(t * 24)))(),
      24,
      7,
    );
    for (let i = 0; i < 6; i++)
      k.add('plain', new THREE.TorusGeometry(0.19, 0.018, 4, 10), 0x5a4a30, [mx + 1.3 - i * 0.58, 2.28 + i * 0.092, 0.16], [0, Math.PI / 2, 0]);
  }
  // her gear: a heap of net with its corks, two pots, a coil, tyres over the side, the bow lamp
  k.add(
    'plain',
    new THREE.SphereGeometry(0.55, 12, 7),
    (x, y, z) => tone(0x3f5048, 0.6 + 0.7 * chance(Math.round(x * 14), Math.round(z * 14 + y * 9)))(),
    [2.0, 0.62, 0.1],
    [0, 0.4, 0],
    [1.25, 0.6, 1],
  );
  for (let i = 0; i < 9; i++)
    k.ball('plain', 0.06, 0xb87a3a, [2.0 + 0.6 * Math.cos(i * 2.4), 0.78 + 0.18 * chance(i), 0.1 + 0.45 * Math.sin(i * 2.4)], [1, 0.8, 1], 6);
  for (const [x, z] of [
    [0.05, 0.62],
    [-0.35, -0.75],
  ])
    for (let i = 0; i < 4; i++) {
      k.add('plain', new THREE.TorusGeometry(0.24, 0.02, 4, 8, Math.PI), 0x8a6a3a, [x - 0.24 + i * 0.16, 0.6, z], [0, Math.PI / 2, 0]);
      k.bar(
        'plain',
        [x - 0.26, 0.6 + 0.24 * Math.sin(i), z + 0.24 * Math.cos(i)],
        [x + 0.26, 0.6 + 0.24 * Math.sin(i), z + 0.24 * Math.cos(i)],
        0.018,
        0x8a6a3a,
      );
    }
  for (const [t, s] of [
    [0.22, 1],
    [0.5, 1],
    [0.3, 0],
    [0.55, 0],
  ]) {
    const p = side(t, s);
    k.add('plain', new THREE.TorusGeometry(0.22, 0.08, 6, 12), DARK, [p[0], 0.42, p[2] * 1.05], [0, 0, 0]);
    k.bar('plain', [p[0], 0.62, p[2] * 1.05], [p[0], sheer(t), p[2]], 0.02, 0x9a8458);
  }
  k.ball('plain', 0.1, 0xb08a3a, [X(1) + 0.12, 1.62, 0], [1, 1.3, 1], 7);
  return k.group();
}

/**
 * GREAT CASES STACKED TO CLIMB (the terrace of Marrow Quay): the ground of the map is there, in blocks two metres wide; this dresses each block as cargo.
 * `cells` = [[cx, cz]], `floor(cx, cz)` its height, `S` the size of a cell. Boards on every side that shows, a frame round each case, a lid on top.
 */
export function quayStack(tex, cells, floor, S = 2) {
  const k = new Kit(tex),
    TINT = [WOOD, 0x8a6238, 0x6e5a44, 0x94703c];
  for (const [cx, cz] of cells) {
    const top = floor(cx, cz),
      seed = cx * 5 + cz * 3,
      wood = TINT[Math.floor(chance(seed, 1) * 4) % 4],
      x0 = (cx + 0.5) * S,
      z0 = (cz + 0.5) * S;
    // the lid: boards all one way, a rim at the edges you could fall from
    for (let i = 0; i < 6; i++)
      k.box('wood', S - 0.02, 0.03, S / 6 - 0.02, tone(wood, 1.25 + 0.5 * chance(seed, i)), [x0, top + 0.004, z0 - S / 2 + (i + 0.5) * (S / 6)]);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // prettier-ignore
      const low = floor(cx + dx, cz + dz);
      if (low == null || low >= top - 0.01) continue;
      const a = Math.atan2(dx, dz),
        at = (u, y, out) => [x0 + dx * (S / 2 + out) + dz * u, y, z0 + dz * (S / 2 + out) - dx * u],
        n = Math.max(1, Math.round((top - low) / 1.05)),
        h = (top - low) / n;
      for (let q = 0; q < n; q++) {
        const y = low + q * h,
          c = seed + q * 7 + dx * 2 + dz,
          rows = Math.max(2, Math.round(h / 0.24)),
          big = h > 0.7;
        for (let i = 0; i < rows; i++)
          k.box('wood', S - 0.03, h / rows - 0.015, 0.04, tone(wood, 0.95 + 0.45 * chance(c, i)), at(0, y + ((i + 0.5) * h) / rows, 0.02), [0, a, 0]);
        for (const s of [-1, 1]) {
          k.box('wood', 0.15, h - 0.01, 0.05, tone(wood, 1.7 + 0.4 * chance(c, s)), at(s * (S / 2 - 0.085), y + h / 2, 0.06), [0, a, 0]);
          if (big) k.box('wood', S - 0.32, 0.14, 0.05, tone(wood, 1.65 + 0.4 * chance(s, c)), at(0, y + h / 2 + s * (h / 2 - 0.08), 0.06), [0, a, 0]);
        }
        if (big && chance(c, 9) < 0.6)
          k.box('wood', Math.hypot(S - 0.34, h - 0.3), 0.12, 0.045, tone(wood, 1.5), at(0, y + h / 2, 0.055), [
            0,
            a,
            (chance(c, 4) < 0.5 ? 1 : -1) * Math.atan2(h - 0.3, S - 0.34),
          ]);
        else if (big) for (const s of [-0.45, 0.45]) k.box('plain', 0.07, h, 0.02, tone(RUST, 1), at(s, y + h / 2, 0.052), [0, a, 0]);
      }
      k.box('wood', S, 0.09, 0.1, tone(wood, 2), at(0, top - 0.025, 0.045), [0, a, 0]); // the rim
    }
  }
  return k.group();
}

/**
 * the stone dock in the middle of the yard (the heights are the map's own): dressed blocks laid in courses, a worn coping along every edge you can stand on,
 * iron rings with a line made fast, tyres hung where the boats used to rub, the height painted on in white, and flags on top. `dock` = its cells
 */
export function quayDock(tex, cells, floor, S = 2) {
  const k = new Kit(tex),
    own = new Set(cells.map((c) => c.join())),
    STONE = [0x5c5458, 0x4c4a54, 0x6a5c52, 0x47474f];
  for (const [cx, cz] of cells) {
    const top = floor(cx, cz),
      seed = cx * 7 + cz * 13,
      x0 = (cx + 0.5) * S,
      z0 = (cz + 0.5) * S;
    // the top: big flags, no two level
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        k.box('plain', S / 2 - 0.05, 0.03, S / 2 - 0.05, tone(STONE[Math.floor(chance(seed + i, j) * 4) % 4], 0.8 + 0.4 * chance(seed, i * 2 + j)), [
          x0 + (i - 0.5) * (S / 2),
          top + 0.002 + 0.006 * chance(seed, 9 + i + j),
          z0 + (j - 0.5) * (S / 2),
        ]);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const low = floor(cx + dx, cz + dz);
      if (low == null || low >= top - 0.01) continue;
      const a = Math.atan2(dx, dz),
        at = (u, y, out) => [x0 + dx * (S / 2 + out) + dz * u, y, z0 + dz * (S / 2 + out) - dx * u],
        rows = Math.max(1, Math.round((top - 0.1 - low) / 0.42)),
        h = (top - 0.1 - low) / rows;
      for (let q = 0; q < rows; q++) {
        // broken joints: the odd courses start with half a block; the lowest is dark with damp
        const cuts = q % 2 ? [-1, -0.45, 0.4, 1] : [-1, -0.1, 1];
        for (let i = 0; i + 1 < cuts.length; i++) {
          const w = ((cuts[i + 1] - cuts[i]) * S) / 2,
            c = chance(seed + q * 3 + dx, i * 5 + dz),
            damp = q === 0 ? 0.55 : 0.95;
          k.box(
            'plain',
            w - 0.035,
            h - 0.03,
            0.07,
            tone(STONE[Math.floor(c * 4) % 4], damp * (0.85 + 0.5 * chance(i + q, seed + dx))),
            at(((cuts[i] + cuts[i + 1]) * S) / 4, low + (q + 0.5) * h, 0.012 + 0.035 * c),
            [0, a, 0.012 * (c - 0.5)],
          );
          if (q === 0 && c > 0.55)
            // green where the wet comes up
            k.box('plain', w * 0.7, h * 0.4, 0.02, tone(0x4a6a3c, 0.8 + 0.4 * c), at(((cuts[i] + cuts[i + 1]) * S) / 4, low + h * 0.2, 0.06), [0, a, 0]);
        }
      }
      // the coping, two stones to a side, one of them chipped
      for (const s of [-1, 1])
        k.box('plain', S / 2 - 0.03, 0.13, 0.34, tone(0x7c6c60, 0.8 + 0.45 * chance(seed + s, dx + 2 * dz)), at((s * S) / 4, top - 0.055, -0.08), [
          0,
          a,
          0.01 * s * chance(seed, s),
        ]);
      const pick = chance(seed * 3 + dx * 5, dz * 7 + 1);
      if (top - low > 0.9 && pick < 0.42) {
        // a tyre on a chain
        k.add('plain', new THREE.TorusGeometry(0.29, 0.115, 8, 16), tone(0x26242a, 1), at(0.3, low + 0.52, 0.11), [0, a, 0]);
        for (const s of [-1, 1]) k.bar('plain', at(0.3 + s * 0.12, low + 0.78, 0.12), at(0.3 + s * 0.34, top - 0.05, 0.09), 0.035, tone(RUST, 0.9));
      } else if (top - low > 0.4 && pick < 0.8) {
        // a mooring ring and what is left of a line
        const y = Math.min(top - 0.24, low + 0.72);
        k.box('plain', 0.2, 0.2, 0.03, tone(IRON, 0.9), at(-0.25, y, 0.055), [0, a, 0]);
        k.add('plain', new THREE.TorusGeometry(0.13, 0.024, 6, 14), tone(RUST, 1.2), at(-0.25, y - 0.12, 0.09), [0.25, a, 0]);
        if (pick < 0.62)
          k.tube(
            'plain',
            [at(-0.25, y - 0.24, 0.1), at(-0.2, y - 0.4, 0.13), at(0.02, Math.max(low + 0.03, y - 0.62), 0.16), at(0.35, low + 0.03, 0.2)],
            0.026,
            0xa89060,
            8,
            6,
          );
      }
    }
  }
  // the height in white on one face for each step up: metres, as a pilot would want them
  const said = new Set();
  for (const [cx, cz] of cells) {
    const top = floor(cx, cz),
      low = floor(cx, cz + 1);
    if (low == null || own.has([cx, cz + 1].join()) || said.has(top) || top < 0.9) continue;
    said.add(top);
    const x = (cx + 0.5) * S,
      z = (cz + 1) * S + 0.058;
    for (let i = 0; i < Math.round((top - low) / 0.25); i++)
      k.box('plain', i % 2 ? 0.16 : 0.3, 0.035, 0.012, 0xe4dcc8, [x + 0.62 - (i % 2 ? 0.07 : 0), low + 0.16 + i * 0.25, z]);
  }
  return k.group();
}

/** a dock crane on timber piles: it stands in the water, its jib toward +x, a netted load hanging from it */
/** `parts`: { tower, jib } apart, for one that turns (engine/falls.js); else one group, its load drawn with it if it is `loaded` */
export function quayCrane(tex, loaded = true, parts = false) {
  const still = new Kit(tex),
    steel = 0x4a5258,
    st = (i) => tone(chance(i, 3) < 0.25 ? RUST : steel, 0.75 + 0.4 * chance(i, 5));
  let n = 0,
    k = still;
  for (const x of [-1.3, 1.3])
    for (const z of [-1.3, 1.3]) {
      k.tube(
        'wood',
        [
          [x * 1.1, -2.6, z * 1.1],
          [x, 0.46, z],
        ],
        0.19,
        tone(WOOD, 1),
        2,
        7,
      );
      k.bar('plain', [x, 0.54, z], [x * 0.62, 5, z * 0.62], 0.2, st(n++));
    }
  // the deck: planks across two beams that lie on the heads of the piles
  for (const z of [-1.3, 1.3]) k.box('wood', 2.7, 0.14, 0.24, tone(WOOD, 0.8), [0, 0.38, z]);
  for (let i = 0; i < 7; i++) k.box('wood', 0.42, 0.12, 3.1, tone(WOOD, 1.1 + 0.6 * chance(i, 2)), [-1.35 + i * 0.45, 0.5, 0]);
  for (const s of [-1, 1]) {
    // the braces of the tower
    k.bar('plain', [s * 1.3, 0.6, -1.3], [s * 0.95, 2.9, 1], 0.08, st(n++));
    k.bar('plain', [s * 1.3, 0.6, 1.3], [s * 0.95, 2.9, -1], 0.08, st(n++));
    k.bar('plain', [-1.3, 0.6, s * 1.3], [1, 2.9, s * 0.95], 0.08, st(n++));
    k.bar('plain', [-1, 2.9, s * 0.95], [0.8, 5, s * 0.8], 0.08, st(n++));
    k.bar('plain', [-1, 2.9, s * 0.98], [1, 2.9, s * 0.98], 0.1, st(n++));
    k.bar('plain', [s * 0.98, 2.9, -1], [s * 0.98, 2.9, 1], 0.1, st(n++));
  }
  k.add('plain', new THREE.CylinderGeometry(1.05, 1.05, 0.25, 14), st(1), [0, 5.1, 0]);
  if (parts) k = new Kit(tex);
  // the cab: iron plates, a cracked window, the counterweight behind
  k.box('plain', 1.9, 1.75, 1.6, (x, y, z) => tone(0x5c6a4c, 0.7 + 0.4 * chance(Math.round(x * 2), y + z))(), [-0.35, 6.1, 0]);
  k.box('plain', 2.1, 0.1, 1.85, 0x3a3038, [-0.35, 7.02, 0], [0, 0, 0.05]);
  k.box('plain', 0.04, 0.75, 1.15, 0x18222c, [0.62, 6.35, 0]);
  for (const s of [-1, 1]) k.box('plain', 0.8, 0.65, 0.04, 0x18222c, [0, 6.4, s * 0.81]);
  k.box('plain', 0.9, 1.1, 1.5, (x, y) => tone(y < 0 ? RUST : steel, 0.8)(), [-1.75, 5.85, 0]);
  // the jib: two chords and the lattice between them, held up by stays over a gantry
  const foot = [0.5, 5.5],
    tip = [8.6, 11.2],
    along = (t, up = 0) => [foot[0] + (tip[0] - foot[0]) * t - 0.55 * up, foot[1] + (tip[1] - foot[1]) * t + 0.8 * up],
    deep = (t) => 0.95 * Math.sin(Math.PI * (0.1 + 0.8 * t)),
    N = 9;
  for (const s of [-1, 1]) {
    const z = (t) => s * (0.42 - 0.27 * t);
    k.bar('plain', [...along(0), z(0)], [...along(1), z(1)], 0.13, st(n++));
    for (let i = 0; i < N; i++) {
      const a = i / N,
        b = (i + 1) / N;
      k.bar('plain', [...along(a, deep(a)), z(a)], [...along(b, deep(b)), z(b)], 0.1, st(n++));
      k.bar('plain', [...along(a), z(a)], [...along(b, deep(b)), z(b)], 0.055, st(n++));
      if (i) k.bar('plain', [...along(a), z(a)], [...along(a, deep(a)), z(a)], 0.055, st(n++));
      if (s > 0) k.bar('plain', [...along(a), z(a)], [...along(b), -z(b)], 0.05, st(n++));
    }
    k.bar('plain', [-0.9, 7, s * 0.6], [-0.5, 9.3, 0], 0.11, st(n++));
    k.bar('plain', [-0.5, 9.3, 0], [...along(0.96, 0.4), s * 0.15], 0.045, DARK);
    k.bar('plain', [-0.5, 9.3, 0], [-2.1, 6.4, s * 0.6], 0.045, DARK);
  }
  k.add('plain', new THREE.TorusGeometry(0.3, 0.08, 6, 12), DARK, [tip[0], tip[1], 0]);
  if (loaded) craneLoad(k, tip[0] + 0.3, 5.6, tip[1]);
  return parts ? { tower: still.group(), jib: k.group() } : k.group();
}
/**
 * the load alone, hung from (0, 0, 0) on `drop` metres of cable: what comes down when it is shot (engine/falls.js). `loose` = only the cases, standing on the
 * ground, for the wreck
 */
export function quayLoad(tex, loose = false, drop = 5.6) {
  const k = new Kit(tex);
  if (loose) craneCases(k, 0, 0.95);
  else craneLoad(k, 0, -drop, 0);
  return k.group();
}
function craneCases(k, lx, ly) {
  const keep = k.at.clone();
  for (const [x, y, z, r, s, i] of [
    [-0.45, 0, 0, 0.2, 0.9, 1],
    [0.5, 0.02, 0.1, -0.35, 0.8, 2],
    [0, 0.86, 0, 0.7, 0.75, 3],
  ]) {
    k.place([lx + x, ly - 0.95 + y, z], [0, r, 0]);
    packing(k, s, i % 3, i);
  }
  k.at = keep;
}
/** three cases in a net, left hanging when the bell rang; the cable goes up to `top` */
function craneLoad(k, lx, ly, top) {
  k.bar('plain', [lx, top, 0], [lx, ly + 1.95, 0], 0.07, DARK);
  k.box('plain', 0.3, 0.42, 0.22, 0xb08a3a, [lx, ly + 1.85, 0]);
  craneCases(k, lx, ly);
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10,
      b = ((i + 1) * TAU) / 10,
      at = (q, y, r) => [lx + Math.cos(q) * r * 1.2, y, Math.sin(q) * r];
    k.tube('plain', [[lx, ly + 1.65, 0], at(a, ly + 0.6, 0.72), at(a, ly - 0.4, 0.92), [lx, ly - 1.15, 0]], 0.028, 0x8a7448, 6, 4);
    for (const [y, r] of [
      [0.6, 0.72],
      [0.1, 0.88],
      [-0.4, 0.92],
      [-0.85, 0.6],
    ])
      k.bar('plain', at(a, ly + y, r), at(b, ly + y, r), 0.024, 0x8a7448);
  }
  return k.group();
}

/**
 * A captive of the Vael (Ines: "they hang them up like catch, and something grows in the chest of each one"): hung by the bound wrists, the head fallen
 * forward, an oilskin hanging in folds, the toes just clear of the torn husk that is closing over the legs; roots in the back, a light in the chest.
 * Hangs from y = 0 down to about -3.2. { group, light }. `up`: how far the drawn roof is above.
 */
export function quayCaptive(tex, up = 0, seed = 0) {
  const k = new Kit(tex),
    coat = [0xb88a2c, 0x7a9484, 0xa8603c][seed % 3],
    skin = 0xc8b4a0,
    trews = 0x3c4250,
    root = 0x5a3a5e,
    lean = 0.1 * (chance(seed, 2) - 0.5),
    turn = 1.4 * (chance(seed, 5) - 0.5);
  // the husk behind: a cowl of torn skin from the ceiling, open in front, and the cup that is climbing the legs
  k.place([0, 0, 0], [0, turn, 0]);
  k.sheet(
    'flesh',
    14,
    14,
    (u, v) => {
      const a = Math.PI + (u - 0.5) * 3.5 * (0.45 + 0.55 * Math.sin(Math.PI * clamp(v * 0.95 + 0.04))),
        r = 0.1 + 0.42 * Math.sin(Math.PI * clamp(v * 0.93 + 0.03)) ** 0.7,
        rag = Math.abs(u - 0.5) > 0.49 ? 0.07 * Math.sin(v * 31 + seed) : 0;
      return [Math.sin(a) * (r + rag), 0.05 - v * 3.1, Math.cos(a) * (r + rag) - 0.03];
    },
    (u, v) => tone(0xffffff, (0.35 + 0.5 * v) * (0.8 + 0.4 * chance(Math.round(u * 14), Math.round(v * 14))))(),
    (u, v) => [u * 0.9, v * 1.6],
  );
  k.sheet(
    'flesh',
    16,
    7,
    (u, v) => {
      const a = u * TAU,
        front = (1 + Math.cos(a)) / 2,
        h = 0.55 + 0.35 * (1 - front) + 0.16 * Math.abs(Math.sin(u * 17 + seed)) * v,
        r = 0.05 + 0.31 * Math.sin(Math.PI * clamp(0.08 + v * 0.62)) + (v > 0.9 ? 0.05 : 0);
      return [Math.sin(a) * r, -3.16 + v * h, Math.cos(a) * r];
    },
    (u, v) => tone(0xffffff, (0.45 + 0.75 * v) * (0.8 + 0.4 * chance(Math.round(u * 16), v * 7)))(),
    (u, v) => [u * 1.4, v * 0.5],
  );
  k.tube(
    'plain',
    [
      [0, -3.1, 0],
      [0.03, -3.3, 0.02],
      [0, -3.42, 0],
    ],
    (t) => 0.06 * (1 - t) + 0.008,
    tone(root, 0.7),
    4,
    6,
  );
  // the roots it all hangs from: up through the roof where the roof is higher, and down into the back
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + seed;
    k.tube(
      'plain',
      [
        [0.12 * Math.sin(a), up, 0.12 * Math.cos(a)],
        [0.07 * Math.sin(a + 0.8), -0.2, 0.07 * Math.cos(a + 0.8)],
        [0.05 * Math.sin(a + 1.6), -0.6, 0.05 * Math.cos(a + 1.6)],
      ],
      (t) => 0.045 - 0.018 * t,
      tone(root, 0.6 + 0.12 * i),
      8,
      6,
    );
    k.tube(
      'plain',
      [
        [0.2 * Math.sin(a * 2), -0.5, -0.36],
        [0.24 * Math.sin(a), -1.2, -0.42],
        [0.12 * Math.sin(a), -1.55 - i * 0.09, -0.13],
      ],
      0.022,
      tone(root, 0.8),
      7,
      5,
    );
  }
  // the body
  k.place([0, 0, 0], [0.03, turn, lean]);
  k.ball('plain', 0.12, root, [0, -0.66, 0.02], [1, 1.25, 0.9], 9); // the wrists, bound
  for (const s of [-1, 1]) {
    k.ball('plain', 0.055, skin, [s * 0.05, -0.53, 0.05], [0.8, 1.35, 0.55], 7, [0.5, 0, s * 0.3]); // the hands, fallen open
    k.tube(
      'plain',
      [
        [s * 0.06, -0.68, 0.03],
        [s * 0.19, -0.98, 0.05],
        [s * 0.215, -1.33, 0],
      ],
      (t) => 0.052 + 0.045 * t,
      (t) => tone(t < 0.22 ? skin : coat, t < 0.22 ? 1 : 0.75 + 0.35 * Math.abs(Math.sin(t * 19)))(),
      10,
      8,
    );
    k.tube(
      'plain',
      [
        [s * 0.1, -2.12, 0.02],
        [s * (0.1 + 0.02 * (seed % 3)), -2.42, 0.07 + 0.03 * s],
        [s * 0.07, -2.72, -0.02 + 0.03 * s],
      ],
      (t) => 0.09 - 0.022 * t,
      tone(trews, 1),
      6,
      8,
    );
    k.tube(
      'plain',
      [
        [s * 0.07, -2.62, -0.01 + 0.03 * s],
        [s * 0.07, -2.82, 0.0 + 0.03 * s],
        [s * 0.06, -2.98, 0.08 + 0.03 * s],
      ],
      (t) => 0.082 - 0.03 * t * t,
      tone(DARK, 1.3),
      6,
      8,
    );
  }
  k.sheet(
    'plain',
    20,
    10,
    (u, v) => {
      // the coat: shoulders pulled up by the arms, the waist, then folds to a wet hem
      const a = u * TAU,
        w = 0.245 - 0.055 * Math.sin(Math.PI * clamp(v * 1.5)) + 0.07 * smooth(0.55, 1, v),
        fold = 0.028 * Math.sin(a * 6 + seed) * smooth(0.35, 1, v),
        open = Math.max(0, Math.cos(a)) ** 12 * 0.06 * smooth(0.05, 0.3, v) * (1 - smooth(0.5, 0.8, v));
      const shut = 1 - 0.55 * (1 - smooth(0, 0.12, v));
      return [Math.sin(a) * (w + fold) * shut, -1.3 - v * 1.02 - 0.05 * Math.abs(Math.sin(a * 3)) * v, Math.cos(a) * ((w + fold) * 0.68 - open) * shut];
    },
    (u, v) => tone(coat, (1.05 - 0.6 * v) * (0.78 + 0.35 * Math.abs(Math.sin(u * TAU * 3 + seed))))(),
  );
  // the head, chin on the chest: brow, jaw, ear, wet hair
  k.tube(
    'plain',
    [
      [0, -1.36, -0.02],
      [0, -1.27, 0.07],
    ],
    0.065,
    tone(skin, 0.75),
    3,
    7,
  );
  k.ball('plain', 0.115, (x, y, z) => tone(skin, z > 0.06 && y < 0.03 && y > -0.02 ? 0.55 : 0.95)(), [0, -1.27, 0.15], [0.86, 1.12, 0.98], 11, [
    0.85,
    0.12 * ((seed % 3) - 1),
    0,
  ]);
  k.ball('plain', 0.075, tone(skin, 0.8), [0, -1.36, 0.17], [0.85, 0.8, 0.8], 8);
  k.ball('plain', 0.123, tone([0x2a2018, 0x3a3432, 0x4a2a1a][seed % 3], 1), [0, -1.225, 0.125], [0.92, 0.95, 0.98], 10, [0.6, 0, 0]);
  for (let i = 0; i < 6; i++)
    k.tube(
      'plain',
      [
        [-0.08 + i * 0.032, -1.2, 0.2],
        [-0.085 + i * 0.034, -1.32, 0.275],
        [-0.08 + i * 0.03, -1.43 - 0.05 * chance(i, seed), 0.265],
      ],
      (t) => 0.016 * (1.1 - t),
      tone([0x2a2018, 0x3a3432, 0x4a2a1a][seed % 3], 0.9),
      4,
      4,
    );
  // what grows in the chest: a little bell of bronze, half in, and the light under the skin round it
  k.add('plain', new THREE.CylinderGeometry(0.03, 0.085, 0.13, 9, 1, true), 0xb8722e, [0.03, -1.6, 0.17], [1.15, 0, 0.15]);
  k.ball('glow', 0.045, 0x9affea, [0.035, -1.625, 0.205], [1, 1, 1], 7);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3,
      L = 0.12 + 0.1 * chance(i, seed);
    k.tube(
      'glow',
      [
        [0.03 + 0.07 * Math.cos(a), -1.6 + 0.07 * Math.sin(a), 0.165],
        [0.03 + (0.07 + L * 0.6) * Math.cos(a + 0.15), -1.6 + (0.07 + L * 0.6) * Math.sin(a + 0.15), 0.158],
        [0.03 + (0.07 + L) * Math.cos(a), -1.6 + (0.07 + L) * Math.sin(a), 0.12],
      ],
      (t) => 0.011 * (1.15 - t),
      tone(0x3fffe0, 0.8),
      4,
      4,
    );
  }
  const light = new THREE.PointLight(0x3fffe0, 26, 8, 2);
  light.userData.base = 26;
  light.userData.flicker = 'pod';
  // (it stands in front of the chest, so that it falls on the body; the caller adds the prop's own place)
  light.userData.front = [Math.sin(turn) * 0.55, Math.cos(turn) * 0.55];
  return { group: k.group(), light };
}

/** a waiting-room bench: slatted back and seat, cast-iron ends in a scroll; the size of the pew the simulation knows (1.2 m of cover) */
export function quayBench(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = grime;
  for (let i = 0; i < 4; i++) k.box('wood', 1.66, 0.045, 0.115, tone(WOOD, 1.6 + 0.6 * chance(i, seed)), [0, 0.46 + 0.008 * i, 0.24 - i * 0.13]);
  for (let i = 0; i < 6; i++)
    k.box('wood', 1.66, 0.115, 0.035, tone(WOOD, 1.5 + 0.7 * chance(i + 4, seed)), [0, 0.56 + i * 0.128, -0.23 - i * 0.012], [-0.09, 0, 0]);
  k.box('wood', 1.74, 0.07, 0.09, tone(WOOD, 2.1), [0, 1.27, -0.3]);
  k.box('wood', 1.6, 0.16, 0.05, tone(WOOD, 0.9), [0, 0.1, -0.2]);
  for (const s of [-0.84, 0, 0.84]) {
    k.tube(
      'plain',
      [
        [s, 0, 0.34],
        [s, 0.2, 0.24],
        [s, 0.42, 0.28],
        [s, 0.4, -0.2],
        [s, 0.2, -0.22],
        [s, 0, -0.34],
      ],
      0.035,
      IRON,
      14,
      6,
    );
    k.tube(
      'plain',
      [
        [s, 0.4, -0.22],
        [s, 0.85, -0.29],
        [s, 1.26, -0.34],
      ],
      0.032,
      IRON,
      5,
      6,
    );
    if (s)
      k.tube(
        'plain',
        [
          [s, 0.44, 0.27],
          [s, 0.68, 0.3],
          [s, 0.74, 0.16],
          [s, 0.7, -0.08],
          [s, 0.74, -0.25],
        ],
        0.032,
        IRON,
        12,
        6,
      );
  }
  // what somebody left: a case, a hat, a paper
  if (seed % 2) {
    k.box('plain', 0.52, 0.34, 0.17, 0x7a4426, [-0.42, 0.66, 0.05], [-0.08, 0.12, 0]);
    for (const x of [-0.16, 0.16]) k.box('plain', 0.04, 0.35, 0.18, 0x3a2418, [-0.42 + x, 0.66, 0.05 - x * 0.12], [-0.08, 0.12, 0]);
    k.tube(
      'plain',
      [
        [-0.5, 0.83, 0.05],
        [-0.46, 0.89, 0.04],
        [-0.38, 0.89, 0.04],
        [-0.34, 0.83, 0.03],
      ],
      0.014,
      0x3a2418,
      6,
      5,
    );
  } else {
    k.add('plain', new THREE.CylinderGeometry(0.16, 0.17, 0.02, 14), 0x4a4238, [0.4, 0.52, 0.08]);
    k.add('plain', new THREE.CylinderGeometry(0.085, 0.1, 0.12, 12), 0x5a5044, [0.4, 0.58, 0.08]);
    k.box('plain', 0.3, 0.008, 0.38, 0xd8ccac, [-0.25, 0.505, 0.06], [0, 0.4, 0]);
  }
  return k.group();
}
/** a porter's barrow: spoked wheels, a slatted bed, what it was carrying still roped on */
export function quayCart(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = grime;
  for (const z of [-0.5, 0.5]) {
    k.add('plain', new THREE.TorusGeometry(0.33, 0.035, 6, 22), IRON, [0.12, 0.36, z]);
    k.add('wood', new THREE.TorusGeometry(0.3, 0.035, 5, 22), tone(WOOD, 1.5), [0.12, 0.36, z]);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + 0.2;
      k.bar('wood', [0.12, 0.36, z], [0.12 + 0.3 * Math.cos(a), 0.36 + 0.3 * Math.sin(a), z], 0.032, tone(WOOD, 1.7));
    }
    k.add('plain', new THREE.CylinderGeometry(0.06, 0.06, 0.13, 9), RUST, [0.12, 0.36, z], [Math.PI / 2, 0, 0]);
    k.bar('wood', [-1.25, 0.86, z * 0.62], [0.95, 0.56, z * 0.8], 0.07, tone(WOOD, 1.6));
    k.bar('wood', [0.75, 0.6, z * 0.78], [0.78, 0, z * 0.78], 0.06, tone(WOOD, 1.2));
  }
  k.bar('plain', [0.12, 0.36, -0.55], [0.12, 0.36, 0.55], 0.05, IRON);
  for (let i = 0; i < 8; i++)
    k.box('wood', 0.16, 0.03, 0.96, tone(WOOD, 1.3 + 0.8 * chance(i, seed)), [-0.55 + i * 0.19, 0.795 - i * 0.026, 0], [0, 0, -0.136]);
  k.box('wood', 0.05, 0.42, 0.96, tone(WOOD, 1.4), [0.93, 0.76, 0], [0, 0, -0.14]);
  const load = k.at.clone();
  k.place([-0.1, 0.76, 0.02], [0, 0.25, -0.13], 1);
  if (seed % 2) packing(k, 0.56, 1, seed);
  else {
    k.box('plain', 0.78, 0.4, 0.5, 0x35506a, [0.05, 0.21, 0]);
    for (const x of [-0.25, 0.32]) k.box('plain', 0.05, 0.415, 0.515, 0xb08a3a, [x, 0.21, 0]);
    k.box('plain', 0.62, 0.22, 0.42, 0x7a4426, [0, 0.52, 0.02], [0, 0.2, 0]);
  }
  k.at = load;
  k.ball('plain', 0.24, 0xa89468, [0.6, 0.86, -0.14], [1, 0.85, 1.1], 9);
  return k.group();
}
/** three slumped sacks, tied at the neck, one of them split */
export function quaySacks(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = (x, y) => 0.7 + 0.3 * smooth(0, 0.3, y);
  const sack = (p, r, s, c) => {
    k.place(p, r, s);
    k.sheet(
      'plain',
      14,
      9,
      (u, v) => {
        const a = u * TAU,
          q = 0.27 * Math.sin(Math.PI * clamp(0.12 + v * 0.8)) ** 0.55 * (1 + 0.05 * Math.sin(a * 5 + v * 6)) * (v > 0.86 ? 0.75 : 1);
        return [Math.sin(a) * q * 1.12, v * 0.62, Math.cos(a) * q];
      },
      (u, v) => tone(c, (0.82 + 0.3 * chance(Math.round(u * 14), Math.round(v * 9))) * (v > 0.8 ? 0.75 : 1))(),
    );
    k.add('plain', new THREE.TorusGeometry(0.115, 0.022, 5, 12), 0x5a4426, [0, 0.53, 0], [Math.PI / 2, 0, 0]);
    k.box('plain', 0.2, 0.15, 0.01, 0x6a3a2a, [0, 0.28, 0.272], [-0.1, 0, 0]);
  };
  sack([-0.24, 0, 0], [0, 0.3, 0.06], 1, 0xb09a6a);
  sack([0.27, 0, 0.1], [0, -0.6, -0.08], 0.92, 0x9a8458);
  sack([0.05, 0.3, -0.12], [1.15, 1.2, 0.4], 0.9, 0xc0a878);
  k.place();
  k.add('plain', new THREE.ConeGeometry(0.17, 0.08, 9), 0xd8b870, [0.42, 0.04, 0.38 - 0.05 * (seed % 2)]);
  return k.group();
}
/** a gas lamp of the quay: a fluted iron post on a plinth, a ladder bar, a glazed head; the lamp at 3.3 m as before */
export function quayLampPost(tint) {
  const post = new Kit(),
    k = new Kit(),
    iron = 0x2c3a3a;
  post.add(
    'plain',
    new THREE.LatheGeometry(
      [
        [0.2, 0],
        [0.2, 0.12],
        [0.13, 0.2],
        [0.12, 0.5],
        [0.15, 0.56],
        [0.075, 0.68],
        [0.055, 2.7],
        [0.1, 2.76],
        [0.05, 2.86],
        [0.05, 3.04],
      ].map((p) => new THREE.Vector2(...p)),
      10,
    ),
    (x, y) => tone(y < 0.3 ? 0x3a2e28 : iron, 1)(),
  );
  post.bar('plain', [-0.3, 2.62, 0], [0.3, 2.62, 0], 0.035, iron);
  for (const s of [-1, 1]) post.ball('plain', 0.035, iron, [s * 0.3, 2.62, 0], [1, 1, 1], 6);
  k.add('plain', new THREE.CylinderGeometry(0.12, 0.1, 0.05, 6), iron, [0, 3.06, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    k.bar('plain', [0.11 * Math.sin(a), 3.07, 0.11 * Math.cos(a)], [0.2 * Math.sin(a), 3.5, 0.2 * Math.cos(a)], 0.022, iron);
  }
  k.add('plain', new THREE.ConeGeometry(0.26, 0.2, 6), iron, [0, 3.6, 0]);
  k.ball('plain', 0.045, iron, [0, 3.73, 0], [1, 1.4, 1], 6);
  k.add('glow', new THREE.CylinderGeometry(0.17, 0.095, 0.36, 6), tint, [0, 3.28, 0]);
  return headed(post, k);
}

/**
 * what lies on the ground of the yard (drawn only, never higher than a boot): cargo rails, an iron drain, the kerb of the quay, and what the harbour crew let
 * fall as they walked to the bell: hats, boots, a lamp, a basket of fish, the customs papers. `at(x, z)` = the floor's height there, or null.
 */
export function quayGround(tex, G, at) {
  const k = new Kit(tex),
    on = (x, z) => at(x, z) ?? -9;
  for (const R of G.rails)
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3(R.path.map(([x, z]) => new THREE.Vector3(x, 0, z))),
        n = Math.ceil(c.getLength() / 1.2);
      let old = null;
      for (let i = 0; i <= n; i++) {
        const p = c.getPointAt(i / n),
          t = c.getTangentAt(i / n),
          q = [p.x + t.z * s * R.gauge * 0.5, 0.012, p.z - t.x * s * R.gauge * 0.5];
        if (old) {
          k.bar('plain', old, q, 0.16, tone(0x2a2422, 0.8), 0.02);
          k.bar('plain', [old[0], 0.026, old[2]], [q[0], 0.026, q[2]], 0.055, tone(0x8a8a90, 0.8 + 0.4 * chance(i, s)), 0.02);
        }
        old = q;
      }
    }
  for (const [x0, z, x1] of G.drains)
    for (let x = x0; x < x1; x += 0.62) {
      k.box('plain', 0.58, 0.014, 0.34, tone(chance(x, z) < 0.3 ? 0x4a3630 : IRON, 0.8), [x + 0.3, 0.012, z]);
      for (let i = 0; i < 4; i++) k.box('plain', 0.06, 0.006, 0.24, DARK, [x + 0.1 + i * 0.135, 0.021, z]);
    }
  for (const [x0, z0, x1, z1] of G.kerbs) {
    const L = Math.hypot(x1 - x0, z1 - z0),
      n = Math.round(L / 1.05),
      a = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      k.box(
        'plain',
        0.5,
        0.05,
        L / n - 0.05,
        tone(0x9a8a88, 0.7 + 0.5 * chance(i, x0 + z0)),
        [x0 + (x1 - x0) * u, 0.005, z0 + (z1 - z0) * u],
        [0, a, 0.02 * (chance(i, z1) - 0.5)],
      );
    }
  }
  // a loading bay marked out in lime wash, worn where the carts went over it
  for (const [x0, z0, x1, z1, bars] of G.bays ?? []) {
    const line = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az),
        n = Math.round(L / 0.42);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          c = chance(ax + i * 1.7, az + bz);
        if (c < 0.3) continue; // (gone)
        k.box(
          'plain',
          (L / n) * (0.75 + 0.25 * c),
          0.006,
          0.1 + 0.05 * c,
          tone(0x8a8274, 0.6 + 0.5 * c),
          [ax + (bx - ax) * u, 0.013, az + (bz - az) * u],
          [0, -Math.atan2(bz - az, bx - ax), 0],
        );
      }
    };
    line(x0, z0, x1, z0);
    line(x1, z0, x1, z1);
    line(x1, z1, x0, z1);
    line(x0, z1, x0, z0);
    for (let i = 1; i <= bars; i++) line(x0 + ((x1 - x0) * i) / (bars + 1), z1, x0 + ((x1 - x0) * (i + 0.8)) / (bars + 1), z0);
  }
  // weeds in the joints, thickest along the kerbs and the foot of the walls
  for (const [x0, z0, x1, z1, n] of G.weeds ?? [])
    for (let i = 0; i < n; i++) {
      const u = chance(i, x0 + z0),
        x = x0 + (x1 - x0) * u + 0.3 * (chance(i, 3) - 0.5),
        z = z0 + (z1 - z0) * u + 0.3 * (chance(i, 4) - 0.5),
        y = on(x, z);
      if (y < -1) continue;
      for (let j = 0; j < 5; j++) {
        const a = j * 1.3 + i,
          h = 0.09 + 0.17 * chance(i, j);
        k.add(
          'plain',
          new THREE.ConeGeometry(0.022, h, 3),
          tone([0x5a7a34, 0x7a8a3a, 0x8a7a3a][(i + j) % 3], 0.8 + 0.5 * chance(j, i)),
          [x + 0.05 * Math.cos(a), y + h * 0.45, z + 0.05 * Math.sin(a)],
          [0.5 * Math.sin(a), 0, -0.5 * Math.cos(a)],
        );
      }
    }
  // papers from the customs shed, blown over the stones
  const [px, pz, pw, pd, pn] = G.papers;
  for (let i = 0; i < pn; i++) {
    const x = px + pw * chance(i, 1),
      z = pz + pd * chance(i, 2) ** 1.6,
      y = on(x, z);
    if (y > -1 && [-0.2, 0.2].every((d) => on(x + d, z) === y && on(x, z + d) === y))
      // (not over the edge of a step)
      k.box(
        'plain',
        0.2,
        0.004,
        0.28,
        tone(0xe0d4b4, 0.75 + 0.35 * chance(i, 3)),
        [x, y + 0.02 + 0.01 * chance(i, 4), z],
        [0.06 * chance(i, 5), i * 2.1, 0.06 * chance(i, 6)],
      );
  }
  for (const [kind, x, z, a] of G.dropped) {
    k.breaks = { kind: 'litter', loose: true, solid: true }; // (a boot pushes it along: decor.js)
    k.place([x, Math.max(0, on(x, z)) + 0.005, z], [0, a, 0]);
    if (kind === 'hat') {
      k.add('plain', new THREE.CylinderGeometry(0.2, 0.22, 0.02, 14), tone(0xc0962c, 0.85), [0, 0.03, 0], [0.09, 0, 0.05]);
      k.ball('plain', 0.125, tone(0xc0962c, 1), [0, 0.04, 0], [1, 0.95, 1.1], 10);
    } else if (kind === 'boot') {
      k.tube(
        'plain',
        [
          [-0.2, 0.075, 0],
          [0.02, 0.075, 0],
          [0.13, 0.06, 0.02],
          [0.15, 0.06, 0.14],
        ],
        (t) => 0.075 - 0.02 * t,
        tone(0x3a3634, 1),
        7,
        7,
      );
    } else if (kind === 'lamp') {
      k.add('plain', new THREE.CylinderGeometry(0.09, 0.09, 0.07, 9), 0x7a2a1e, [0.13, 0.09, 0], [0, 0, Math.PI / 2]);
      k.add('plain', new THREE.CylinderGeometry(0.065, 0.08, 0.2, 9), tone(0x8a9a98, 0.6), [0, 0.085, 0], [0, 0, Math.PI / 2]);
      k.add('plain', new THREE.ConeGeometry(0.09, 0.08, 9), 0x7a2a1e, [-0.13, 0.09, 0], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 5; i++) k.box('plain', 0.06, 0.004, 0.04, 0xb0c8c4, [0.1 * Math.sin(i * 2), 0.012, 0.2 + 0.06 * i], [0, i, 0]);
    } else if (kind === 'coil') {
      for (let i = 0; i < 4; i++)
        k.add('plain', new THREE.TorusGeometry(0.34 - i * 0.075, 0.032, 5, 18), tone(0x9a8458, 0.75 + 0.12 * i), [0.01 * i, 0.03, 0], [Math.PI / 2, 0, 0]);
      k.tube(
        'plain',
        [
          [0.34, 0.03, 0],
          [0.5, 0.03, 0.2],
          [0.45, 0.03, 0.5],
          [0.75, 0.03, 0.7],
        ],
        0.03,
        0x9a8458,
        10,
        5,
      );
    } else {
      // a basket on its side, and the fish that ran out of it
      k.sheet(
        'plain',
        16,
        6,
        (u, v) => [-0.42 + v * 0.42, 0.2 + Math.cos(u * TAU) * (0.13 + 0.07 * v), Math.sin(u * TAU) * (0.13 + 0.07 * v)],
        (u, v) => tone(0xa07a42, (Math.round(u * 16) + Math.round(v * 6)) % 2 ? 0.6 : 1.1)(),
      );
      k.add('plain', new THREE.CircleGeometry(0.13, 12), 0x6a4e2a, [-0.42, 0.2, 0], [0, -Math.PI / 2, 0]);
      k.add('plain', new THREE.TorusGeometry(0.2, 0.02, 5, 16), 0xb88a4a, [0, 0.2, 0], [0, Math.PI / 2, 0]);
      for (let i = 0; i < 9; i++)
        fish(k, [0.1 + 0.75 * chance(i, 7), 0.045 + (i < 3 ? 0.05 : 0), 0.7 * (chance(i, 8) - 0.5)], [Math.PI / 2, 0, i * 2.3], 0.95, i % 5 ? 0 : 1);
    }
  }
  const g = k.group();
  g.traverse((o) => (o.userData.dressing = true)); // stepped over: not ground (floor truth)
  return g;
}
