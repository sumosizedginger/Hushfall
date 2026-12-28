// WHAT GREW THROUGH THE WALL (2026-12-28, the owner about the first one: "they seem tacked on instead of being a part of it"). It is not hung on the bricks: it came up
// out of the ground, broke in at one place, ran along inside, heaved the courses over it, and broke out at another, and what it pushed out still stands round the hole.
// Its buds and flowers are of the same skin as the pods and the flower that takes you (bloom.js, podmodels.js). Drawn only; the rules of beside.js hold.
import * as THREE from 'three';
import { chance } from './props_quay.js';
import { bud, lam, leafGeo, petalGeo, veined } from './bloom.js';
import { HUSK, SKIN } from './podmodels.js';

const BRICKS = [0x8a5648, 0x74484a, 0x9a6450, 0x5e4450],
  SHEET = [0x6e6a80, 0x565468, 0x7a5a50, 0x5e6074], // (a shed of iron sheds iron)
  HOLE = 0x0b080f,
  BARK = 0x8450a0,
  SEPAL = [[0.05, 1.02], [0.34, 0.86], [0.56, 0.46], [0.72, 0.2]], // prettier-ignore
  LEAFLET = [[0, 0], [0.3, 0.16], [0.62, 0.1], [0.9, -0.12]], // prettier-ignore
  LEAF = [0.24, 0.42, 0.4],
  OVERHEAD = 2.5; // m over a floor somebody walks on: below it nothing stands out further than PROUD
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
let rubble = BRICKS;
let lit = 1; // (a wall over the water has the evening behind it: there the stems are paler, or they are lost on the bricks)
const bark = (t, k = 1) => tint(BARK, lit * (0.5 + 0.7 * t + 0.14 * Math.sin(t * 60)) * k);

/** the skins it wears, one of each for a level */
export function growthSkins(k, tex) {
  const S = SKIN.husk,
    skin = (color, live) => {
      const m = veined(lam({ map: tex.pod_organic_a, color, emissive: S.emissive, vertexColors: true, side: THREE.DoubleSide }), S.glow, 0, live);
      return () => m;
    };
  k.mats.bud = skin(0xf0c4e6, { heart: { value: 0.35 }, thru: { value: 0.12 } });
  k.mats.bloom = skin(0xffd0ea, { heart: { value: 0.75 }, thru: { value: 0.25 } });
}

/** a place where the wall is open: black, ragged, cracks running off it, the bricks round it pushed out and hanging on by habit */
function breach(k, x, y, r, n, deep, big, in_) {
  const g = new THREE.CircleGeometry(1, 13),
    P = g.attributes.position;
  for (let i = 1; i < P.count; i++) {
    const s = 0.8 + 0.45 * chance(i % 13, n);
    P.setXY(i, Math.round((P.getX(i) * r * s) / 0.075) * 0.075, Math.round((P.getY(i) * r * s) / 0.09) * 0.09); // (it broke along the joints)
  }
  k.add('plain', g, tint(HOLE, 1), [x, y, 0.012]);
  const m = Math.round((7 + r * 10) / big);
  for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 2 + 0.5 * chance(i, n),
      d = r * (1.02 + 0.32 * chance(n, i)),
      out = 0.03 + deep * chance(i, n + 3),
      by = y + d * Math.sin(a);
    if (by < 0.02) continue;
    k.box(
      'plain',
      0.27 * big,
      0.11 * big,
      0.1,
      tint(rubble[i % 4], 0.7 + 0.45 * chance(i, 5)),
      [in_(x + d * Math.cos(a), 0.15), by, out],
      [-0.7 * Math.sin(a) * chance(i, 8), 0.7 * Math.cos(a) * chance(i, 9), 0.8 * (chance(i, n + 1) - 0.5)],
    );
  }
  for (let i = 0; i < 5; i++) {
    let [px, py, a] = [x, y, i * 1.257 + chance(n, i + 40)];
    px += r * 0.9 * Math.cos(a);
    py += r * 0.9 * Math.sin(a);
    for (let j = 0, q = 3 + Math.floor(3 * chance(i, n)); j < q; j++) {
      const L = 0.16 + 0.2 * chance(j, i + n),
        b = a + (j % 2 ? 0.75 : -0.6),
        to = [in_(px + L * Math.cos(b), 0.1), py + L * Math.sin(b)];
      if (to[1] > 0.02) k.bar('plain', [px, py, 0.006], [...to, 0.006], 0.012, tint(HOLE, 1.3), 0.045 * (1 - j / (q + 1)));
      [px, py] = to;
    }
  }
}

/** a shut one: the shape and the skin of the pods, the window lit, sepals over its shoulders. `r` = the way it hangs */
function budAt(k, p, r, s, i) {
  const at = k.at.clone();
  k.at = at
    .clone()
    .multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)));
  for (const g of bud(HUSK, { n: 3, turn: -0.32, twist: 0.7, pinch: 0.22, nu: 6, nv: 9, eye: { y: -0.15, q: 0.4, h: 0.42, deep: 0.1 } }))
    k.add('bud', ...own(g));
  k.ball('glow', 0.33, tint(SKIN.husk.glow, 0.95), [0, -0.13, 0.25], [0.5, 1.15, 0.86], 9);
  for (let j = 0; j < 5; j++)
    k.add('flesh', leafGeo(SEPAL, 0.19, { nu: 2, nv: 5 }), LEAF.map((c) => c * (1.5 + 0.4 * (j % 2))), [0, 0, 0], [0, j * 1.257 + i, 0]); // prettier-ignore
  k.at = at;
}
/** a geometry with the paint it has, as Kit.add wants them: the shape, and a paint that is asked corner by corner */
const own = (geo) => {
  const g = geo.toNonIndexed(),
    c = g.attributes.color.array.slice();
  let n = 0;
  return [g, () => [c[n++], c[n++], c[n++]]];
};

/** an open one, looking off the wall: two rings of petals round a lit throat, the little sister of the flower that takes you */
function bloomAt(k, p, r, s, i) {
  const at = k.at.clone(),
    put = (geo, turn, wide) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-wide, turn, 0, 'YXZ')),
        e = new THREE.Euler().setFromQuaternion(q);
      k.add('bloom', ...own(geo), [0, 0, 0], [e.x, e.y, e.z]);
    };
  // (a petal hangs down from its root: turned over by a quarter the whole flower looks along +z)
  k.at = at
    .clone()
    .multiply(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + r[0], 0, r[1], 'YXZ')),
        new THREE.Vector3(s, s, s),
      ),
    );
  const cut = (w, h) => HUSK.map((v) => new THREE.Vector2(v.x * w, v.y * h));
  for (let j = 0; j < 5; j++)
    put(petalGeo(cut(0.95, 0.52), j, 5, { rag: 0.14, curl: 0.7, lap: 1.1, nu: 6, nv: 8, paint: [1.2, 0.85] }), j * 1.257 + i, 0.95 + 0.2 * chance(i, j));
  for (let j = 0; j < 5; j++)
    put(petalGeo(cut(0.7, 0.36), j, 5, { rag: 0.1, curl: 0.8, lap: 1.05, nu: 5, nv: 6, paint: [1.5, 1.2] }), j * 1.257 + i + 0.63, 0.6);
  k.ball('glow', 0.13, tint(0x8affe0, 1.05), [0, -0.16, 0], [1, 1.2, 1], 9);
  for (let j = 0; j < 7; j++) {
    const a = j * 0.898,
      to = [0.3 * Math.cos(a), -0.52 - 0.1 * (j % 2), 0.3 * Math.sin(a)];
    k.bar('plain', [0.08 * Math.cos(a), -0.1, 0.08 * Math.sin(a)], to, 0.018, tint(0x8a3f86, 1));
    k.ball('glow', 0.036, tint(0xe8ffc4, 1), to, [1, 1.5, 1], 4);
  }
  k.at = at;
}

/** `w` metres of wall, bare up to `h`; `wet` = it stands in the water, and nobody can walk up to it */
export function wallGrowth(k, w, h, n, wet, iron) {
  const x0 = (chance(n, 1) - 0.5) * w * 0.4,
    in_ = (x, m = wet ? 0.8 : 0.35) => Math.max(-w / 2 + m, Math.min(w / 2 - m, x)),
    trunks = Math.max(2, Math.min(5, Math.round(w / 2.9))),
    fat = wet ? 0.46 : 0.142,
    big = wet ? 1.6 : 1, // (seen from over the water a real brick is a crumb: these are lumps of wall)
    foot = wet ? -1.3 : -0.15,
    low = wet ? 0.7 : OVERHEAD;
  lit = wet ? 2.1 : 1;
  rubble = iron ? SHEET : BRICKS;
  for (let i = 0; i < trunks; i++) {
    const q = trunks > 1 ? (i / (trunks - 1)) * 2 - 1 : 0.4,
      top = h * (wet ? 0.93 - 0.52 * Math.abs(q) ** 1.3 - 0.14 * chance(n, i + 3) : 0.86 + 0.06 * chance(n, i + 3)),
      // how big a flower the end of it carries: none of it hangs into the way of a head, or round the corner
      open = Math.min(wet ? 1.55 - 0.85 * Math.abs(q) + 0.2 * chance(i, 11) : 0.75 + 0.25 * chance(i, 11), wet ? 2 : (top - OVERHEAD + 0.05) / 1.15, w / 3.6),
      x1 = in_(q * (w / 2 - 0.5) + 0.5 * (chance(i, n) - 0.5), 0.45 + 1.45 * open),
      r0 = fat * (1 - 0.25 * Math.abs(q)) * (0.9 + 0.3 * chance(i, 6)),
      // where it goes in, and where it comes out again
      a = (wet ? 0.4 : 0.3) + 0.1 * chance(i, n + 2),
      b = a + 0.2 + 0.08 * chance(n, i),
      wind = (t) => 0.3 * Math.sin(t * 7 + i * 2.1) * Math.sin(t * Math.PI),
      at = (t) => [in_(x0 + (i - (trunks - 1) / 2) * 0.45 + (x1 - x0) * t ** 1.35 + wind(t)), foot + (top - foot) * t ** (0.85 + 0.35 * Math.abs(q))],
      fatAt = (t) => (r0 * (1 - t) ** 0.62 + 0.035) * (1 + 0.12 * Math.sin(t * 34 + i)),
      sink = (t) => {
        const s = (e0, e1) => THREE.MathUtils.smoothstep(t, Math.min(e0, e1), Math.max(e0, e1));
        const inside = s(a - 0.045, a + 0.045) * (1 - s(b - 0.045, b + 0.045));
        return (wet ? 0.6 : 0.16) * fatAt(t) - inside * 0.55;
      },
      pts = Array.from({ length: 23 }, (_, j) => [...at(j / 22), sink(j / 22)]);
    k.tube('flesh', pts, fatAt, (t) => bark(t), 30, 7);
    // a thinner one climbs it on the outside, as far as the hole
    const climb = Array.from({ length: 9 }, (_, j) => {
      const t = (j / 8) * (a - 0.02),
        [x, y] = at(t),
        r = fatAt(t);
      return [x + r * 1.05 * Math.sin(j * 1.5 + i), y, sink(t) + r * (wet ? 0.9 : 0.35) * Math.abs(Math.cos(j * 1.5 + i))];
    });
    k.tube(
      'flesh',
      climb,
      (t) => (wet ? 0.075 : 0.04) * (1 - 0.6 * t),
      (t) => bark(t, 1.35),
      20,
      5,
    );
    const [ha, hb] = [at(a), at(b)];
    breach(k, ...ha, fatAt(a) * 1.55 + 0.06, n + i * 5, wet || ha[1] > low + 0.4 ? 0.16 : 0.07, big, in_);
    breach(k, ...hb, fatAt(b) * 1.7 + 0.08, n + i * 5 + 2, wet || hb[1] > low + 0.4 ? 0.2 : 0.08, big, in_);
    // over the part that is inside, the courses are heaved out of line
    const rows = wet ? 5 : 11;
    for (let j = 1; j < rows; j++) {
      const t = a + ((b - a) * j) / rows,
        [x, y] = at(t);
      for (const s of [-1, 0, 1])
        if (chance(j * 3 + s, i + n) < 0.8)
          k.box(
            'plain',
            0.28 * big,
            0.115 * big,
            0.09,
            tint(rubble[(j + s + 4) % 4], 0.75 + 0.35 * chance(j, s + 7)),
            [x + s * 0.29 * big + 0.1 * (j % 2), Math.round(y / (0.14 * big)) * 0.14 * big, s ? 0.015 : 0.055],
            [0.12 * (chance(j, 3) - 0.5), 0.25 * s, 0.22 * (chance(j, i) - 0.5)],
          );
    }
    // roots as fine as string feel along the joints
    for (let j = 0; j < 5; j++) {
      const [x, y] = at(0.1 + 0.8 * chance(j, i + n)),
        s = j % 2 ? 1 : -1,
        L = 0.7 + 0.9 * chance(i, j);
      k.tube(
        'flesh',
        [[0, 0], [0.35, 0.05], [0.45, 0.3], [0.8, 0.36], [1, 0.62]].map(([u, v], c) => [in_(x + s * L * u), y + L * v, c % 4 ? 0.012 : 0]), // prettier-ignore
        (t) => 0.038 * (1 - t) + 0.006,
        (t) => bark(t, 1.25),
        9,
        4,
      );
    }
    // what it carries: heavy ones on a stalk of their own, and at the end of every trunk a flower
    const stem = (from, to, r) =>
      k.tube(
        'flesh',
        [from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.12, to[2] * 0.75], to],
        (t) => r * (1 - 0.45 * t),
        (t) => bark(t, 1.2),
        9,
        6,
      );
    const [ex, ey] = at(1);
    if (open > 0.25) {
      stem([...at(0.93), 0], [ex, ey, 0.42 * open], 0.07); // (it leans off the wall: petals that went into the bricks came out as slivers)
      bloomAt(k, [ex, ey, 0.5 * open], [0.12, 0.3 * q], open, i);
    }
    for (const [j, t] of [b + 0.05, 0.86].entries()) {
      const [x, y] = at(t),
        s = Math.min(wet ? 0.38 + 0.5 * chance(i, j + 12) : 0.4 + 0.16 * chance(i, j + 12), wet ? 1 : (y - 2.36) / 2), // (its foot hangs twice its size under the stalk)
        side = (i + j) % 2 ? 1 : -1,
        to = [in_(x + side * 0.42 * (1 + s), 0.55 + 1.1 * s), y + 0.1, 0.56 * s];
      if (s < 0.22 || y - 1.1 * s < low - (wet ? 0 : 0.6)) continue;
      stem([x, y, 0], to, 0.06);
      budAt(k, [to[0], to[1] - 0.95 * s, to[2]], [0, 0.3 * side, 0.1 * side], s, i + j);
    }
    // leaves only where it breaks out, where there is light and wet
    for (let j = 0; j < 4; j++) {
      const s = hb[1] > low || wet ? 0.6 : 0.16;
      k.add(
        'flesh',
        leafGeo(LEAFLET, 0.17, { nu: 2, nv: 4 }),
        LEAF.map((c) => c * (1.3 + 0.8 * chance(j, i))),
        [in_(hb[0], 0.75), hb[1], 0.04],
        [-0.35, (j - 1.5) * 0.85, 0],
        [s, s, s],
      );
    }
  }
  if (!wet)
    // what it pushed out lies where it fell
    for (let i = 0; i < 12; i++)
      k.box(
        'plain',
        0.27,
        0.11,
        0.13,
        tint(rubble[i % 4], 0.6 + 0.4 * chance(i, 2)),
        [in_(x0 + 2.4 * (chance(i, n) - 0.5)), 0.055, 0.12 + 0.42 * chance(n, i)],
        [0, i * 1.9, 0.1],
      );
  else
    // roots that stand out of the water before it and go down again
    for (let i = 0; i < 4; i++) {
      const x = in_(x0 + (i - 1.5) * 1.5),
        L = 0.9 + 0.5 * chance(i, n);
      const arch = [[x, -0.2, 0.05], [x + 0.2, -0.3, 0.5 * L], [x + 0.35, -0.45, L], [x + 0.4, -1.3, 1.5 * L]]; // prettier-ignore
      k.tube('flesh', arch, (t) => 0.17 * (1 - 0.6 * t), (t) => bark(0.2 + 0.5 * t), 10, 6); // prettier-ignore
    }
}
