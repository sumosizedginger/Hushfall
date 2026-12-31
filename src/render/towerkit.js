// THE STONEWORK OF THE BELL TOWER (level 8; works_tower.js says where each piece stands): slits, arches, the lancets high in the well, the bell frame and the great bell, votive
// candles, bell ropes with their woollen grips, wheels, the Vael's growth, the old bells, the tower from outside and the harbour it stands in. Painted geometry, no pictures.
import * as THREE from 'three';
import { lettering } from './models_quay.js';
import { bas } from './models.js';
import { chance, Kit } from './props_quay.js';

const { sin: S, cos: C, PI, hypot } = Math,
  V2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
export const tint = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k).toArray();
const STONE = 0x8c8a9c,
  OAK = 0xa07c56,
  IRON = 0x363842,
  BRONZE = 0xb07c3a,
  VERDI = 0x4f8a76,
  WAX = 0xf0e2bc;
/** a block of the tower's stone at the walls' own scale (one repeat every two metres), each a little lighter or darker */
export function block(k, w, h, d, p, r, shade = 1) {
  const g = new THREE.BoxGeometry(w, h, d),
    uv = g.attributes.uv,
    n = g.attributes.normal,
    u0 = chance(p[0] + p[2], p[1]);
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)) > 0.5,
      ay = Math.abs(n.getY(i)) > 0.5;
    uv.setXY(i, u0 + (uv.getX(i) * (ax ? d : w)) / 2, u0 + (uv.getY(i) * (ay ? d : h)) / 2);
  }
  return k.add('stone', g, tint(0xffffff, shade * (0.88 + 0.24 * chance(p[0], p[2] + p[1]))), p, r);
}
/** a flat shape (its outline in x, y) with a depth: mouldings and tracery */
const plate = (pts, deep, hole) => {
  const s = new THREE.Shape(V2(pts));
  if (hole) s.holes.push(new THREE.Path(V2(hole)));
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 });
};
/** the outline of a pointed opening `w` wide and `h` high, its foot at y 0 */
const lancet = (w, h, n = 7) => {
  const rise = w * 0.95,
    out = [[-w / 2, 0], [w / 2, 0]]; // prettier-ignore
  for (let i = 0; i <= n; i++) out.push([(w / 2) * C(((i / n) * PI) / 2) ** 0.8, h - rise + rise * S(((i / n) * PI) / 2) ** 0.9]);
  for (let i = n - 1; i >= 0; i--) out.push([(-w / 2) * C(((i / n) * PI) / 2) ** 0.8, h - rise + rise * S(((i / n) * PI) / 2) ** 0.9]);
  return out;
};

/** one slit: the stone round it, its iron, and the pointed head that turns a square hole into a window */
export function slit(k, [cx, cz], n, sill, glazed) {
  const w = 0.9,
    h = 2.3,
    p = [(cx + 0.5 + n[0] * 0.5) * 2, sill, (cz + 0.5 + n[1] * 0.5) * 2];
  k.place(p, [0, Math.atan2(n[0], n[1]), 0]);
  const o = w / 2 + 0.22;
  const old = (x, y) => tint(STONE, 0.5 + 0.12 * chance(Math.round(x * 3), Math.round(y * 2.5)) + 0.1 * Math.min(1, y)),
    round = [[-o, -0.02], [o, -0.02], [o, h + 0.3], [-o, h + 0.3]]; // prettier-ignore
  k.add('plain', plate(round, 0.34, lancet(w - 0.06, h - 0.03).reverse()), old, [0, 0, -0.24]);
  k.box('plain', w + 0.8, 0.16, 0.42, tint(STONE, 0.78), [0, -0.08, 0.04]);
  for (const s of [-0.5, 0.1, 0.62]) k.box('plain', 0.05, 0.3 + 0.25 * s, 0.02, tint(STONE, 0.4), [s, -0.3, 0.012]); // what ran down from it
  // (behind the south ones lies the tower's own front, twelve metres off: they have old glass, and the moon in it)
  if (glazed)
    for (let i = 0; i < 24; i++) {
      const [r, c] = [Math.floor(i / 3), (i % 3) - 1],
        moon = 0.55 + 0.75 * chance(cx + c, r);
      k.box('glow', 0.27, 0.265, 0.02, [0.2 * moon, 0.27 * moon, 0.46 * moon], [c * 0.285, 0.15 + r * 0.285, -0.2]);
    }
  k.box('plain', 0.05, h - 0.1, 0.05, IRON, [0, h / 2, -0.1]);
  for (const y of [0.55, 1.15, 1.7]) k.box('plain', w, 0.045, 0.045, IRON, [0, y, -0.1]);
  k.place();
}

/** the arches between the stair and the well: on every open run a pointed head hung from the lintel, and a shaft on every pier; all of it within the wall's own thickness */
export function arches(k, map) {
  /** @type {[string, number, number, number, number][]} */
  const sides = [['x', 28, 20, 34, 1], ['x', 12, 20, 34, -1], ['z', 19, 13, 27, -1], ['z', 35, 13, 27, 1]]; // prettier-ignore
  for (const [ax, line, from, to] of sides) {
    const cell = (i) => (ax === 'x' ? [i, line] : [line, i]);
    let a = null;
    for (let i = from; i <= to + 1; i++) {
      const open = i <= to && map.kind(...cell(i)) === 'floor';
      if (open && a === null) a = i;
      if (open || a === null) continue;
      const L = (i - a) * 2,
        tops = Array.from({ length: i - a }, (_, q) => map.ceilingAt(...cell(a + q))),
        mid = a + i,
        at = (t) => (ax === 'x' ? [t, 0, line * 2 + 1] : [line * 2 + 1, 0, t]),
        half = L / 2,
        drop = Math.min(1.25, L * 0.3),
        // (the stair climbs under it, so the arch climbs too: a level one as low as its low end stood across the way at the other. Turned to lie along z, its x runs down z)
        way = ax === 'x' ? 1 : -1,
        rise = tops.length > 1 ? (way * (tops.at(-1) - tops[0])) / (L - 2) : 0,
        over = (u) => (tops[0] + tops.at(-1)) / 2 + rise * u * half,
        pts = [[-half, over(-1) + 0.5], [half, over(1) + 0.5], [half, over(1) - drop]]; // prettier-ignore
      for (let q = 1; q < 14; q++) {
        const u = 1 - (q / 14) * 2; // 1 .. -1
        pts.push([half * u, over(u) - 0.12 - (drop - 0.12) * Math.abs(u) ** 2.6]);
      }
      pts.push([-half, over(-1) - drop]);
      const p = at(mid);
      k.place(p, [0, ax === 'x' ? 0 : PI / 2, 0]);
      k.add('plain', plate(pts, 0.5), tint(STONE, 0.72), [0, 0, -0.25]);
      const rib = pts.slice(2).map(([x, y]) => [x, y, 0]);
      k.tube('plain', rib, 0.13, tint(STONE, 1.12), 26, 6);
      // (each end of the rib stands on a carved foot: cut off bare it was a grey lump in the air)
      for (const [x, y] of [rib[0], rib.at(-1)]) {
        const u = x - Math.sign(x) * 0.12;
        k.box('plain', 0.3, 0.12, 0.44, tint(STONE, 0.95), [u, y, 0]);
        k.add('plain', new THREE.CylinderGeometry(0.2, 0.04, 0.42, 6), tint(STONE, 0.72), [u, y - 0.26, 0], [0, 0, 0], [0.7, 1, 1]);
      }
      k.place();
      a = null;
    }
  }
  // clustered shafts on the well's side of every pier that stands from its floor to the vault: they carry the eye up
  for (const [x, z, nx, nz] of piers(map)) {
    for (const s of [-0.34, 0, 0.34]) {
      const p = [x + nz * s + nx * (s ? 0.06 : 0.14), 0, z + nx * s + nz * (s ? 0.06 : 0.14)];
      k.add('plain', new THREE.CylinderGeometry(s ? 0.13 : 0.18, s ? 0.13 : 0.18, 20, 8, 1, true), tint(STONE, s ? 0.8 : 1), [p[0], 10, p[2]]);
    }
    k.box('plain', nz ? 1.15 : 0.44, 0.5, nz ? 0.44 : 1.15, tint(STONE, 0.9), [x + nx * 0.16, 0.25, z + nz * 0.16]);
    for (const y of [5, 12.2, 19.9]) k.box('plain', nz ? 1.15 : 0.42, 0.2, nz ? 0.42 : 1.15, tint(STONE, 1.1), [x + nx * 0.16, y, z + nz * 0.16]);
  }
}
/** the stone piers of the well as [x, z, nx, nz]: the middle of the face that looks into it */
function piers(map) {
  const out = [];
  for (let i = 20; i <= 34; i++)
    for (const [z, n] of [[28, -1], [12, 1]]) if (map.kind(i, z) === 'wall') out.push([i * 2 + 1, n < 0 ? 56 : 26, 0, n]); // prettier-ignore
  for (let i = 13; i <= 27; i++)
    for (const [x, n] of [[19, 1], [35, -1]]) if (map.kind(x, i) === 'wall') out.push([n > 0 ? 40 : 70, i * 2 + 1, n, 0]); // prettier-ignore
  return out;
}

/** high in the well, over the arches, where no stair goes: tall pointed windows of old glass, the moon behind them; one of them broken */
export function lancets(k) {
  const put = (x, z, n, i) => {
    k.place([x, 17.4, z], [0, Math.atan2(n[0], n[1]), 0]);
    const w = 1.5,
      h = 4.4;
    k.add('plain', plate(lancet(w + 0.5, h + 0.42), 0.26, lancet(w, h).reverse()), tint(STONE, 1.05), [0, -0.02, 0]);
    k.box('plain', w + 0.8, 0.2, 0.42, tint(STONE, 1.15), [0, -0.1, 0.1]);
    // the glass, in lozenges: a third of them painted
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 3; c++) {
        const y = r * 0.47 + 0.24,
          x0 = (c - 1) * 0.5,
          lim = y > h - w * 0.95 ? (w / 2) * Math.max(0, 1 - ((y - (h - w * 0.95)) / (w * 0.95)) ** 1.6) : w / 2,
          q = chance(i * 31 + r, c);
        if (Math.abs(x0) - 0.1 > lim || (i === 3 && q > 0.42)) continue;
        const paint = q < 0.14 ? [0.62, 0.3, 0.2] : q < 0.3 ? [0.2, 0.55, 0.62] : [0.26 + 0.1 * q, 0.38 + 0.12 * q, 0.75 + 0.2 * q];
        k.box('glow', 0.46, 0.43, 0.02, paint.map((v) => v * 1.25), [x0, y, 0.03]); // prettier-ignore
      }
    k.place();
  };
  [44, 54, 64].forEach((x, i) => (put(x, 26.02, [0, 1], i), put(x, 55.98, [0, -1], i + 3)));
  [31, 41, 51].forEach((z, i) => (put(40.02, z, [1, 0], i + 6), put(69.98, z, [-1, 0], i + 9)));
}

/** the oak the great bell hangs in: two baulks each way, struts, and ribs from the corners */
export function frame(k, hx, hz) {
  const o = (s) => tint(OAK, s);
  for (const s of [-1, 1]) {
    k.box('wood', 30.2, 0.75, 0.7, o(0.62), [55, 22.9, hz + s * 1.9]);
    k.box('wood', 0.6, 0.6, 30.2, o(0.55), [hx + s * 4.4, 23.55, 41]);
    for (const [x, z, a, b] of [
      [40, hz + s * 1.9, 4, 0],
      [70, hz + s * 1.9, -4, 0],
      [hx + s * 4.4, 26, 0, 4],
      [hx + s * 4.4, 56, 0, -4],
    ]) {
      k.bar('wood', [x, 19.4, z], [x + a, 22.7, z + b], 0.42, o(0.6)); // prettier-ignore
      k.box('plain', 0.9, 0.5, 0.9, tint(STONE), [x + Math.sign(a) * 0.4, 19.2, z + Math.sign(b) * 0.4]);
    }
  }
  for (const [x, z, sx, sz] of [
    [40, 26, 1, 1],
    [70, 26, -1, 1],
    [40, 56, 1, -1],
    [70, 56, -1, -1],
  ]) {
    // prettier-ignore
    const way = [[x + sx * 0.1, 15.5, z + sz * 0.1], [x + sx * 0.7, 19.5, z + sz * 0.7], [x + sx * 3.4, 22.6, z + sz * 3.4]];
    way.push([x + sx * 8, 24, z + sz * 8], [x + sx * 10.5, 24.6, z + sz * 10.5]); // (on into the roof)
    k.tube('plain', way, 0.34, tint(STONE, 0.95), 18, 7);
    // the stone each rib of the vault springs from: three rings, each narrower than the one over it, and a drop
    for (const [r, h, y] of [
      [0.62, 0.16, 15.6],
      [0.5, 0.2, 15.42],
      [0.36, 0.22, 15.21],
    ])
      k.add('plain', new THREE.CylinderGeometry(r, r * 0.86, h, 8), tint(STONE, 0.6 + r * 0.5), [x + sx * 0.3, y, z + sz * 0.3], [0, PI / 8, 0]);
    k.add('plain', new THREE.ConeGeometry(0.28, 0.6, 8), tint(STONE, 0.62), [x + sx * 0.25, 14.8, z + sz * 0.25], [PI, 0, 0]);
  }
}
/** the great bell of St. Orrin: bronze gone green, cracked from the lip, and what hangs in it is no clapper */
export function greatBell(k, p) {
  k.place(p);
  const out = V2([[2.75, 0], [2.78, 0.16], [2.6, 0.42], [2.2, 1.1], [1.82, 2.1], [1.6, 3], [1.45, 3.5], [1.05, 3.85], [0.42, 4]]), // prettier-ignore
    inn = V2([[2.76, 0.01], [2.42, 0.3], [2.02, 1.1], [1.64, 2.1], [1.42, 3], [0.9, 3.6]]), // prettier-ignore
    skin = (dark) => (x, y, z) => {
      const a = Math.atan2(x, z),
        run = Math.max(0, S(a * 9 + S(a * 4) * 2)) * (0.3 + 0.7 * chance(Math.round(a * 14), 3)),
        band = Math.abs(y - 0.55) < 0.07 || Math.abs(y - 3.05) < 0.08 ? 1.35 : 1,
        crack = Math.abs(a - 0.55 - 0.08 * S(y * 7)) < 0.03 && y < 1.7 ? 0.12 : 1,
        c = new THREE.Color(BRONZE).lerp(new THREE.Color(VERDI), Math.min(0.85, 0.15 + run * 0.8 * (1 - y / 7)));
      return c.multiplyScalar(dark * band * crack).toArray();
    };
  k.add('plain', new THREE.LatheGeometry(out, 60), skin(0.95));
  k.add('plain', new THREE.LatheGeometry(inn, 40), skin(0.42));
  for (const y of [0.55, 1.62, 3.05])
    k.add('plain', new THREE.TorusGeometry([2.55, 2.02, 1.61][[0.55, 1.62, 3.05].indexOf(y)], 0.055, 5, 60), tint(BRONZE, 1.1), [0, y, 0], [PI / 2, 0, 0]);
  k.box('wood', 4.6, 0.6, 0.8, tint(OAK, 0.72), [0, 4.45, 0]);
  for (const s of [-1, 1]) k.box('wood', 0.42, 0.34, 4.7, tint(OAK, 0.6), [s * 1.95, 4.18, 0]); // (what it lies on: from beam to beam)
  for (const s of [-1, 1]) {
    k.box('plain', 0.16, 0.9, 0.95, IRON, [s * 0.75, 4.35, 0]);
    k.tube('plain', [[s * 0.3, 3.85, 0], [s * 0.62, 4.15, 0], [s * 0.3, 4.4, 0]], 0.12, tint(BRONZE, 0.8), 8, 6); // prettier-ignore
  }
  k.place();
}
/** the floor under him: a ring of brass let into the flags with a spoke to each of the six, worn by a hundred years of feet; and the drip of him in the middle */
export function seal(k, x, z) {
  const ring = (r, w, c) =>
    k.add(
      'plain',
      new THREE.RingGeometry(r - w, r + w, 72).rotateX(-PI / 2),
      (px, _y, pz) => tint(c, 0.6 + 0.6 * chance(Math.round(Math.atan2(px, pz) * 9), 5)),
      [x, 0.013, z],
    );
  ring(5.2, 0.09, BRONZE);
  ring(4.7, 0.035, BRONZE);
  ring(1.9, 0.07, BRONZE);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    k.box('plain', 0.07, 0.012, 2.7, tint(BRONZE, 0.6 + 0.5 * chance(i, 8)), [x + S(a) * 3.3, 0.008, z + C(a) * 3.3], [0, a, 0]);
  }
  k.add(
    'plain',
    new THREE.CircleGeometry(1.6, 26).rotateX(-PI / 2),
    (px, _y, pz) => tint(0x2c4a52, 0.35 + 0.4 * chance(Math.round(px * 3), Math.round(pz * 3))),
    [x, 0.01, z],
  );
}

/** a stone ledge full of candles, the wax run down over its edge */
export function candles(k, p, n, seed, w) {
  k.place(p, [0, Math.atan2(n[0], n[1]), 0]);
  k.box('plain', w + 0.2, 0.12, 0.26, tint(STONE, 1.1), [0, 0, 0.1]);
  k.box('plain', w - 0.2, 0.16, 0.16, tint(STONE, 0.8), [0, -0.13, 0.06]);
  k.add('plain', plate(lancet(w, 1.5), 0.03), (_x, y) => tint(0x8a5a34, Math.max(0.3, 1 - y * 0.55)), [0, 0.06, 0]); // the wall behind, lit from below, sooty above
  for (let i = 0; i < 13; i++) {
    const c = chance(seed * 17 + i, 1),
      h = 0.08 + 0.3 * chance(seed * 17 + i, 2),
      x = (i / 12 - 0.5) * (w - 0.1),
      z = 0.07 + 0.11 * chance(seed + i, 3),
      r = 0.028 + 0.022 * c;
    k.add('plain', new THREE.CylinderGeometry(r * 0.9, r * 1.15, h, 7), (_x, y) => tint(WAX, 0.62 + 0.7 * Math.max(0, y / h + 0.4)), [x, 0.06 + h / 2, z]);
    if (c > 0.25)
      k.add('glow', new THREE.SphereGeometry(0.03, 6, 6), (_x, y) => [1.9, 1.15 + y * 9, 0.4 + y * 4], [x, 0.12 + h, z], [0, 0, 0], [0.75, 1.9, 0.75]);
    if (c > 0.55) k.add('plain', new THREE.CylinderGeometry(0.018, 0.006, 0.1 + 0.3 * c, 5), tint(WAX, 0.8), [x, 0.02 - 0.1 * c, 0.235]);
  }
  k.place();
}
/** what the ringers were proud of: a black board in a gilt frame, gold words. Its middle at `p`, on the wall x = p[0] and facing +x; `tip` = how crooked it hangs */
export function pealBoard(to, tex, p, lines, tip = 0) {
  const g = new THREE.Group(),
    k = new Kit(tex),
    wide = Math.max(...lines.map((l) => l.length)) * 0.13 + 0.34,
    tall = lines.length * 0.3 + 0.42;
  k.box('plain', wide, tall, 0.05, tint(0x1c1a20, 1), [0, 0, 0.03]);
  for (const s of [-1, 1]) {
    k.box('plain', wide + 0.16, 0.09, 0.1, tint(0x9a7434, 0.9), [0, (s * tall) / 2, 0.02]);
    k.box('plain', 0.09, tall, 0.1, tint(0x9a7434, 0.8), [(s * wide) / 2, 0, 0.02]);
  }
  const ped = [[-wide / 2, 0], [wide / 2, 0], [0, 0.34]]; // prettier-ignore
  k.add('plain', plate(ped, 0.08), tint(0x8a6630, 0.8), [0, tall / 2 + 0.04, -0.04]);
  k.ball('plain', 0.07, tint(0xb88440, 1), [0, tall / 2 + 0.17, -0.06], [1, 1.2, 0.5], 8);
  g.add(k.group());
  lines.forEach((l, i) => lettering(g, l, bas({ color: i ? 0xa8946a : 0xd8b058 }), tall / 2 - 0.33 - i * 0.3, -0.004, 0.022));
  g.position.set(p[0] + 0.07, p[1], p[2]);
  g.rotation.set(tip, -PI / 2, 0);
  g.userData.breaks = { kind: 'mural', n: [1, 0] };
  to.add(g);
}
/** a bell rope: hemp from the vault down through a brass-lipped hole, the striped woollen grip (the sally), its tail coiled. `slack` = one pulled down */
export function rope(k, [x, y, z], top, i, slack) {
  const hemp = tint(0xc8a468, 0.95),
    grip = [0xb8322c, 0x2f5a9a, 0xe8dcc0],
    lo = y + (slack ? 0.55 : 1.35),
    len = 1.05;
  k.add('plain', new THREE.TorusGeometry(0.13, 0.035, 6, 14), tint(BRONZE), [x, top - 0.02, z], [PI / 2, 0, 0]);
  k.bar('plain', [x, lo + len, z], [x, top, z], 0.04, hemp);
  const g = new THREE.CylinderGeometry(0.075, 0.075, len, 9, 22);
  const P = g.attributes.position;
  for (let q = 0; q < P.count; q++) {
    const v = P.getY(q) / len + 0.5,
      f = 0.55 + 0.5 * S(PI * Math.min(1, Math.max(0, v))) ** 0.4 + 0.12 * S(v * 60 + q);
    P.setX(q, P.getX(q) * f);
    P.setZ(q, P.getZ(q) * f);
  }
  g.computeVertexNormals();
  k.add('plain', g, (px, py, pz) => tint(grip[(((Math.floor(py * 7.5 + Math.atan2(px, pz) / (2 * PI)) % 3) + 3) % 3)], 0.95), [x, lo + len / 2, z]); // prettier-ignore
  k.tube(
    'plain',
    [
      [x, lo, z],
      [x + 0.05, lo - 0.5, z + 0.02],
      [x + 0.16, lo - (slack ? 0.4 : 0.8), z],
      [x + 0.2, lo - 0.3, z - 0.02],
      [x + 0.03, lo - 0.02, z],
    ],
    0.02,
    hemp,
    14,
    5,
  );
}
/** a bell wheel, as high as a man, its rope still in the groove */
export function wheel(k, p, n, r) {
  k.place(p, [0, Math.atan2(n[0], n[1]), 0]);
  k.add('plain', new THREE.TorusGeometry(r, 0.075, 7, 40), tint(OAK, 0.72), [0, 0, 0.07]);
  k.add('plain', new THREE.TorusGeometry(r + 0.05, 0.03, 5, 40), tint(0xc8a468, 0.9), [0, 0, 0.13]);
  for (let i = 0; i < 4; i++) k.box('wood', r * 2, 0.11, 0.07, tint(OAK, 0.8), [0, 0, 0.06], [0, 0, (i * PI) / 4]);
  k.add('plain', new THREE.CylinderGeometry(0.2, 0.2, 0.18, 12), IRON, [0, 0, 0.09], [PI / 2, 0, 0]);
  k.bar('plain', [r, 0, 0.12], [r, -1.7, 0.12], 0.04, tint(0xc8a468, 0.8));
  k.place();
}
/** what the Vael have made of a wall: stems as thick as a thigh climbing and joining, sacs with a light in them, threads down from the vault. `runs` = [x0, z, x1, [nx, nz]] */
export function growth(k, runs, map) {
  for (const [x0, z, x1, [, nz]] of runs) {
    const n = Math.round((x1 - x0) / 2.1);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.3 + 0.4 * chance(i, x0)) * (x1 - x0)) / n,
        cx = Math.floor(x / 2),
        y = map.floor(cx, 8),
        top = map.ceilingAt(cx, 8),
        lean = (chance(i, 4) - 0.5) * 3,
        r = 0.1 + 0.1 * chance(i, 6),
        free = [45, 59].every((wx) => Math.abs(x + lean * 0.4 - wx) > 1.5), // (not across a slit)
        at = (t, out) => [x + lean * t + 0.24 * S(t * 9 + i), y + (top - y) * t, z + nz * out];
      if (!free) continue;
      k.tube(
        'flesh',
        [
          at(-0.02, 0.1),
          at(0.2, 0.09),
          at(0.45, 0.05),
          at(0.7, 0.1),
          at(0.97, 0.12),
          [x + lean * 1.2, top - 0.05, z + nz * 1.2],
          [x + lean * 1.5, top + 0.03, z + nz * 3.2],
        ],
        (t) => r * (1.25 - 0.8 * t) * (1 + 0.14 * S(t * 40)),
        (v) => tint(0x8a5aa0, 0.55 + 0.5 * v),
        22,
        7,
      );
      for (let q = 0; q < 3; q++) {
        const t = 0.25 + 0.62 * chance(i * 3 + q, 9),
          p = at(t, 0.13),
          s = 0.07 + 0.12 * chance(i * 3 + q, 10);
        k.ball('flesh', s * 1.25, tint(0x6a4a86), [p[0] + 0.12, p[1], p[2] - nz * 0.02], [1, 1.35, 0.7], 8);
        k.add(
          'glow',
          new THREE.SphereGeometry(s, 10, 8),
          (_x, py) => [0.16, 0.62 + (py / s) * 0.3, 0.5 + (py / s) * 0.22].map((v) => v * 1.15),
          [p[0] + 0.12, p[1] - s * 0.15, p[2] + nz * 0.05],
          [0, 0, 0],
          [0.8, 1.1, 0.75],
        );
      }
      if (i % 2) continue;
      for (let q = 0; q < 3; q++) {
        const px = x + (chance(i, q + 20) - 0.5) * 2.4,
          pz = z + nz * (1.6 + 4.4 * chance(i, q + 30)),
          l = 0.35 + 0.9 * chance(i, q + 40);
        k.tube('plain', [[px, top, pz], [px + 0.03, top - l * 0.6, pz], [px, top - l, pz]], 0.014, tint(0x5a3a6e), 5, 4); // prettier-ignore
        k.ball('glow', 0.045, [0.3, 1.1, 0.85], [px, top - l, pz], [1, 1.4, 1], 6);
      }
    }
  }
}
/** one of the six that were taken down: it stands on its lip, a number chalked on it */
export function oldBell(k, p, h, i) {
  k.place(p, [0, chance(i, 2) * 6, 0.02 * (chance(i, 4) - 0.5)]);
  const r = h * 0.56;
  k.add(
    'plain',
    new THREE.LatheGeometry(
      V2([
        [r, 0],
        [r * 1.01, 0.05 * h],
        [r * 0.86, 0.2 * h],
        [r * 0.68, 0.5 * h],
        [r * 0.58, 0.74 * h],
        [r * 0.46, 0.84 * h],
        [0, 0.9 * h],
      ]),
      34,
    ),
    (x, y, z) => {
      // prettier-ignore
      const a = Math.atan2(x, z),
      c = new THREE.Color(BRONZE).lerp(new THREE.Color(VERDI), 0.12 + 0.55 * Math.max(0, S(a * 6 + i)) * chance(Math.round(a * 11), i));
      return c.multiplyScalar(Math.abs(y - 0.24 * h) < 0.03 ? 1.4 : 0.92).toArray();
    },
  );
  for (const s of [-1, 1]) k.tube('plain', [[s * 0.05, 0.86 * h, 0], [s * 0.15, 0.96 * h, 0], [0, 1.02 * h, 0]], 0.035, tint(BRONZE, 0.7), 7, 6); // prettier-ignore
  k.place([p[0], p[1], p[2]]);
  // the number, in chalk, to the yard: strokes, as many as it is
  for (let q = 0; q <= i; q++)
    k.box('plain', 0.028, 0.17, 0.02, tint(0xf0ece0, 1.1), [(q - i / 2) * 0.075, 0.42 * h, r * 0.78], [-0.26, 0, 0.08 * (chance(q, i) - 0.5)]);
  k.place();
}

/** the tongue of the great bell: an iron rod as thick as an arm, a ball worn bright on two sides; its foot at `p`, its rope up to `top` */
export function clapper(k, p, top) {
  k.place(p, [0, 0.5, 0.05]);
  k.ball('plain', 0.33, tint(0x5a5664, 1.1), [0, 0.42, 0], [1, 1.12, 1], 14);
  for (const s of [-1, 1]) k.ball('plain', 0.17, tint(0xb8a888, 1.15), [s * 0.2, 0.42, 0], [0.9, 1, 1], 10);
  k.add('plain', new THREE.CylinderGeometry(0.075, 0.13, 1.5, 9), IRON, [0, 1.35, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.14, 0.1, 0.24, 9), IRON, [0, -0.02, 0]);
  k.add('plain', new THREE.TorusGeometry(0.15, 0.045, 7, 16), IRON, [0, 2.2, 0]);
  k.place([p[0], 0, p[2]]);
  k.tube('plain', [[0, p[1] + 2.15, 0], [0.04, (p[1] + 2.2 + top) / 2, 0.02], [0, top, 0]], 0.045, tint(0xc8a468, 0.9), 6, 6); // prettier-ignore
  k.place();
}

/** the tower as it is seen from its yard: four walls with nothing drawn on their backs, buttresses, two rows of openings with his light in them, a broken spire */
export function shell(k) {
  const x0 = 29,
    x1 = 81,
    z = 80.06,
    face = (w, h, p, ry, shade) => {
      const g = new THREE.PlaneGeometry(w, h),
        uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2, (uv.getY(i) * h) / 2);
      k.add('stone', g, tint(0xffffff, shade), p, [0, ry, 0]);
    };
  // the low body round the stair, then the well standing out of it (its other three faces begin over the stair's roof: lower, they stood across the flights)
  face(x1 - x0, 10.4, [55, 10.4, z], 0, 0.85);
  face(34, 24, [55, 25, 58.6], 0, 0.95);
  face(34, 19, [38, 27.5, 41], -PI / 2, 0.8);
  face(34, 19, [72, 27.5, 41], PI / 2, 0.8);
  face(34, 19, [55, 27.5, 23.4], PI, 0.7);
  for (let i = 0; i < 26; i++) {
    // the lead roof between the two, in courses
    const t = i / 26;
    if (i % 2 === 0) k.box('plain', x1 - x0 - 0.4, 0.1, 0.9, tint(0x4a5068, 0.7 + 0.25 * chance(i, 3)), [55, 15.6 + t * 3.4, z - 0.4 - t * 20.6], [0.17, 0, 0]);
  }
  k.box('plain', x1 - x0, 0.1, 22, tint(0x3a4056, 0.8), [55, 17.2, 69.2], [0.17, 0, 0]);
  // its end, to whoever stands at the yard's far side: the wall goes round the corner, and the roof has a gable
  face(22, 10.4, [x1, 10.4, 69.1], PI / 2, 0.75);
  face(22, 10.4, [x1 - 0.14, 10.4, 69.1], -PI / 2, 0.5); // (its back: through the head of the door one looks up at it)
  k.place([x1 - 0.12, 15.5, 80.1], [0, PI / 2, 0]);
  k.add('plain', plate([[0, 0], [21.6, 0], [21.6, 3.9], [0, 0.1]], 0.14), tint(STONE, 0.62)); // prettier-ignore
  k.place();
  // and over the other three flights, the ringers' room, the cupboard
  for (const [a, b, c, d, y] of [[28, 13.6, 82, 23.6, 18], [28, 23.6, 38.2, 58.7, 18], [71.8, 23.6, 82, 58.7, 18], [21.6, 15.6, 28.4, 20.4, 9.7], [81.6, 59.6, 86.4, 64.4, 3.7]])
    k.box('plain', c - a, 0.12, d - b, tint(0x3a4056, 0.8), [(a + c) / 2, y, (b + d) / 2]); // prettier-ignore
  for (const x of [29.6, 42, 68, 80.4]) {
    block(k, 1.5, 15.2, 1.1, [x, 7.6, z - 0.37], undefined, 0.95);
    block(k, 1.6, 9, 1.4, [x, 10.6, z], undefined, 0.95);
    k.add('stone', new THREE.ConeGeometry(1.1, 2.4, 4, 1), tint(0xffffff, 0.8), [x, 16.3, z + 0.3], [0, PI / 4, 0]);
  }
  for (const x of [38.6, 71.4]) {
    block(k, 1.7, 25, 1.7, [x, 25.5, 58.2], undefined, 1);
    k.add('stone', new THREE.ConeGeometry(1.35, 5.2, 4, 1), tint(0xffffff, 0.8), [x, 40.6, 58.2], [0, PI / 4, 0]);
  }
  for (const y of [15.4, 5.2]) k.box('plain', x1 - x0 + 0.6, 0.35, 0.5, tint(STONE, 0.9), [55, y, z + 0.1]);
  for (const y of [21.6, 36.6]) k.box('plain', 35, 0.5, 0.8, tint(STONE, 0.9), [55, y, 58.7]);
  k.box('plain', 34, 0.3, 34.8, tint(0x3a4056, 0.7), [55, 36.7, 41]); // (its floor, under the broken spire)
  // the louvres of the belfry: his light comes out between them
  for (const x of [46, 55, 64]) {
    k.place([x, 24, 58.72]);
    k.add('plain', plate(lancet(4.6, 11), 0.3, lancet(3.8, 10.3).reverse()), tint(STONE, 1.1));
    k.add('plain', plate(lancet(3.9, 10.4), 0.02), tint(0x0c1018), [0, 0, 0.02]);
    for (let i = 0; i < 15; i++) {
      const y = 0.4 + i * 0.6,
        w = y < 6.6 ? 3.7 : 3.7 * Math.max(0.1, 1 - ((y - 6.6) / 3.9) ** 1.7);
      k.box('glow', w, 0.13, 0.03, [0.2, 0.62, 0.62].map((v) => v * (0.55 + 0.6 * S((i / 14) * PI))), [0, y + 0.24, 0.06]); // prettier-ignore
      k.box('wood', w, 0.08, 0.42, tint(0x7a6a6a, 0.6), [0, y, 0.14], [0.6, 0, 0]);
    }
    k.place();
  }
  // small lights where the stair goes up behind the wall: the way you will go
  for (const [x, y] of [
    [61, 6.2],
    [52, 7.4],
    [37, 8.6],
    [33, 11.6],
    [47, 12],
    [75, 12.4],
  ]) {
    // prettier-ignore
    k.place([x, y, z + 0.04]);
    k.add('plain', plate(lancet(1.2, 2.6), 0.16, lancet(0.8, 2.2).reverse()), tint(STONE, 1.1));
    k.add('plain', plate(lancet(0.84, 2.25), 0.02), tint(0x1a1c2c));
    k.add('glow', plate(lancet(0.5, 1.7), 0.02), [0.9, 0.5, 0.2], [0, 0.1, 0.03]);
    k.place();
  }
  // the spire, its slates half gone, and the cross-trees in it
  const tip = [55, 60, 41];
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4,
      p = (b) => [55 + S(b) * 23.6, 37, 41 + C(b) * 23.6];
    k.bar('wood', p(a), tip, 0.7, tint(0x5a4a50, 0.6));
    const up = Array(6).fill(true); // (a slate lies on the one under it, or it is gone too)
    for (let q = 0; q < 17; q++) {
      const t = q / 18,
        A = p(a).map((v, c) => v + (tip[c] - v) * t),
        B = p(a + PI / 2).map((v, c) => v + (tip[c] - v) * t);
      for (let s = 0; s < 6; s++) {
        if (q > 2 && chance(i * 40 + q, s) < 0.05 + 0.2 * t * (i === 0 ? 1 : 0.4)) up[s] = false;
        if (!up[s]) continue;
        const m = A.map((v, c) => v + (B[c] - v) * ((s + 0.5) / 6)),
          w = hypot(A[0] - B[0], A[2] - B[2]) / 6;
        k.add(
          'plain',
          new THREE.BoxGeometry(w * 1.02, 1.72, 0.12).rotateX(-0.63),
          tint(0x40465e, 0.7 + 0.45 * chance(q, s + i)),
          [m[0], m[1] + 0.6, m[2]],
          [0, a + PI / 4, 0],
        );
      }
    }
  }
}

/** where one has been: west the quay and its bell, north the hill with its lamps, east the ferry terminal and a ship, south Signal House, one window lit */
export function harbour(k) {
  const dark = (s = 1) => tint(0x272a44, s),
    house = (x, z, w, h, d, lit) => {
      k.box('plain', w, h, d, dark(0.8 + 0.5 * chance(x, z)), [x, h / 2 - 1, z]);
      const r = new THREE.CylinderGeometry(0.01, Math.min(w, d) * 0.72, h * 0.4, 4, 1);
      k.add('plain', r, dark(0.6), [x, h * 1.2 - 1, z], [0, PI / 4, 0], [w > d ? w / d : 1, 1, d > w ? d / w : 1]);
      if (lit)
        for (const [ax, az] of [
          [w / 2 + 0.05, 0],
          [-w / 2 - 0.05, 0],
          [0, d / 2 + 0.05],
          [0, -d / 2 - 0.05],
        ])
          k.box('glow', ax ? 0.05 : 0.7, 1.1, ax ? 0.7 : 0.05, [1.5, 0.85, 0.32], [x + ax, h * 0.55, z + az]);
    };
  // west: Marrow Quay
  for (let i = 0; i < 13; i++) house(-34 - 9 * chance(i, 1), -6 + i * 9, 7 + 3 * chance(i, 2), 6 + 6 * chance(i, 3), 8, chance(i, 4) > 0.55);
  k.box('plain', 5, 22, 5, dark(1.1), [-27, 10, 40]);
  k.add('plain', new THREE.ConeGeometry(4.6, 6, 4), dark(0.8), [-27, 26, 40], [0, PI / 4, 0]);
  k.box('glow', 5.1, 2.8, 3, [0.16, 0.5, 0.46], [-27, 18.2, 40]);
  k.add(
    'plain',
    new THREE.LatheGeometry(
      V2([
        [1.2, 0],
        [0.95, 0.5],
        [0.66, 1.4],
        [0.1, 1.9],
      ]),
      12,
    ),
    dark(0.5),
    [-24.4, 17.2, 40],
  ); // its bell: it is not done // prettier-ignore
  // north: the hill, one lamp after another up it, the lighthouse on top
  for (let i = 0; i < 9; i++) {
    const h = 7 + 17 * S(((i + 0.6) / 9.2) * PI);
    k.add(
      'plain',
      new THREE.SphereGeometry(1, 14, 8, 0, 2 * PI, 0, PI / 2),
      dark(0.62 + 0.1 * (i % 3)),
      [2 + i * 13, -3, -52 - 8 * (i % 2)],
      [0, i, 0],
      [15, h * 1.25, 12],
    );
    if (i % 2) house(4 + i * 13, -43, 6, h * 0.5, 6, i % 4 === 1);
  }
  for (let i = 0; i < 11; i++) k.ball('glow', 0.42, [1.7, 1.0, 0.4], [20 + i * 6 + 5 * S(i * 1.9), 1 + i * 1.75, -34 - i * 1.4], [1, 1.2, 1], 6);
  k.add('plain', new THREE.CylinderGeometry(1.3, 2, 16, 10), dark(1.5), [92, 27, -52]);
  k.ball('glow', 1.3, [1.9, 1.4, 0.7], [92, 36, -52], [1, 1, 1], 8);
  // east: the terminal's long roof, its ship at the pier
  k.box('plain', 18, 11, 62, dark(0.95), [146, 4.4, 38]);
  for (let i = 0; i < 9; i++) {
    k.box('plain', 18.4, 2.6, 6.2, dark(i % 2 ? 0.75 : 0.85), [146, 10.6, 11 + i * 6.8], [0.5, 0, 0]);
    k.box('glow', 0.05, 3, 1.1, i === 3 || i === 6 ? [0.3, 0.34, 0.5] : [1.2, 0.72, 0.3], [136.95, 4.2, 11 + i * 6.8]);
  }
  k.box('plain', 9, 6, 40, dark(0.7), [128, 1.6, 92], [0, 0.3, 0]);
  k.box('plain', 6, 4, 18, dark(1.2), [128, 6.4, 94], [0, 0.3, 0]);
  k.add('plain', new THREE.CylinderGeometry(1.2, 1.4, 7, 10), dark(1), [128, 11, 92]);
  // south: Signal House, its mast, and she is still up
  house(60, 158, 22, 12, 12, false);
  k.box('glow', 1.5, 1.7, 0.1, [2, 1.2, 0.45], [57, 8.4, 151.9]);
  for (const s of [-1, 1]) k.bar('plain', [68 + s * 1.2, 10, 156], [68, 36, 156], 0.22, dark(1.3));
  for (let i = 0; i < 8; i++) k.bar('plain', [66.9 + i * 0.14, 12 + i * 3, 156], [69 - i * 0.12, 13.6 + i * 3, 156], 0.12, dark(1.3));
  k.ball('glow', 0.42, [2, 0.3, 0.2], [68, 36.4, 156], [1, 1, 1], 6);
}
