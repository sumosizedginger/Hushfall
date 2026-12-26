// THE HILL'S OWN THINGS (2026-12-25, level 5): the headstones of the churchyard, the stone lip along every edge a body can go over, the faces of the cliffs, the drum and
// the basket of the beacon, the wheel of the winch, the lamplighter's hut, the thing that climbed up and choked the light. Shapes only; works_hill.js says where.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';

const TAU = Math.PI * 2;
export const IRON = 0x34323c;
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
export const STONE = 0x8a8496,
  PALE = 0xc9bfc4;
const WOOD = [1.0, 0.82, 0.66],
  wood = (k) => () => WOOD.map((v) => v * k);
/** a stone colour with its own wear, darker toward its foot */
const worn =
  (hex, k = 1, seed = 0) =>
  (x, y, z) =>
    tint(hex, k * (0.82 + 0.3 * chance(Math.round(x * 4 + seed), Math.round(y * 3 + z * 5))));

/** a headstone: a slab, a cross, a broken column or a lamplighter's (a lantern cut in the stone); it leans */
export function hillGrave(seed = 0) {
  const k = new Kit(),
    kind = Math.floor(chance(seed, 1) * 4),
    lean = [(chance(seed, 2) - 0.5) * 0.16, (chance(seed, 3) - 0.5) * 0.3, (chance(seed, 4) - 0.5) * 0.16],
    c = [0x8d8894, 0x7c8078, 0x9a928c][seed % 3],
    stone = worn(c, 1, seed);
  k.box('plain', 0.96, 0.12, 0.42, worn(c, 0.7, seed), [0, 0.05, 0], [0, lean[1], 0]);
  k.place([0, 0.08, 0], lean);
  if (kind === 1) {
    k.box('plain', 0.24, 1.36, 0.2, stone, [0, 0.68, 0]);
    k.box('plain', 0.84, 0.24, 0.2, stone, [0, 0.98, 0]);
    k.add('plain', new THREE.TorusGeometry(0.27, 0.05, 5, 14), stone, [0, 0.98, 0]);
  } else if (kind === 2) {
    k.add('plain', new THREE.CylinderGeometry(0.19, 0.24, 1.1, 9), stone, [0, 0.72, 0]);
    k.box('plain', 0.6, 0.18, 0.5, stone, [0, 0.1, 0]);
    k.add('plain', new THREE.ConeGeometry(0.19, 0.2, 5), stone, [0.03, 1.32, 0.02], [0.3, 0, 0.4]);
  } else {
    k.box('plain', 0.8, 0.92, 0.17, stone, [0, 0.46, 0]);
    k.add('plain', new THREE.CylinderGeometry(0.4, 0.4, 0.17, 14, 1, false, 0, Math.PI), stone, [0, 0.92, 0], [Math.PI / 2, Math.PI / 2, 0]);
    if (kind === 3) {
      // whoever kept a lamp has one on their stone
      k.box('plain', 0.24, 0.34, 0.03, tint(c, 0.42), [0, 0.86, 0.09]);
      k.box('plain', 0.1, 0.2, 0.03, 0xb99a58, [0, 0.84, 0.105]);
      k.add('plain', new THREE.ConeGeometry(0.16, 0.12, 4), tint(c, 0.42), [0, 1.08, 0.09], [0, Math.PI / 4, 0], [1, 1, 0.2]);
    }
    for (let i = 0; i < 3; i++) k.box('plain', 0.5 - 0.12 * chance(seed + i, 5), 0.03, 0.02, tint(c, 0.5), [0, 0.5 - i * 0.12, 0.09]);
  }
  for (let i = 0; i < 4; i++) k.ball('plain', 0.1, 0x3f5a34, [(chance(seed + i, 6) - 0.5) * 0.7, 0.02, 0.14 + 0.1 * chance(seed, i)], [1.6, 0.6, 0.8], 5);
  return k.group();
}

/** where a floor ends over a drop: [{ x, z (the middle of the edge), n: [nx, nz] (outward), y, low, cell: [cx, cz] }] in metres. Pure (tests/hill-look.test.js) */
export function edgesOf(map, least, sea = -0.55) {
  const S = map.cell,
    out = [];
  for (let cz = 0; cz < map.h; cz++)
    for (let cx = 0; cx < map.w; cx++) {
      if (!['floor', 'outdoor'].includes(map.kind(cx, cz)) || map.sectorAt(cx, cz) >= 0) continue;
      const y = map.floor(cx, cz);
      for (const [nx, nz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        const k = map.kind(cx + nx, cz + nz),
          s = map.sectorAt(cx + nx, cz + nz);
        if (k === 'wall' || k === 'door' || k === 'secret' || s >= 0) continue;
        const low = k === 'water' ? sea : map.floor(cx + nx, cz + nz);
        if (y - low < least) continue;
        // (`near`: the highest ground a body may stand on at the foot of it, to both sides: a stair goes up beside many of them)
        const near = [-1, 1].reduce((h, i) => {
          const [a, b] = [cx + nx + i * nz, cz + nz + i * nx];
          return ['floor', 'outdoor'].includes(map.kind(a, b)) ? Math.max(h, map.floor(a, b)) : h;
        }, low);
        out.push({ x: (cx + 0.5 + nx * 0.5) * S, z: (cz + 0.5 + nz * 0.5) * S, n: [nx, nz], y, low, near, cell: [cx, cz], water: k === 'water' });
      }
    }
  return out;
}

/** `built` = the cells [x0, z0, x1, z1] that are houses: no hill shows through a house */
/** the faces: a pale lip that says "over this you fall", courses, piers, rocks where the hill shows through, what grows and what drips */
export function cliffs(k, edges, built = [], S = 2) {
  for (const e of edges) {
    const { x, z, y, low, near, n } = e,
      [cx, cz] = e.cell,
      drop = y - low,
      yaw = Math.atan2(n[0], n[1]),
      id = cx * 131 + cz * 17 + (n[0] + 2 * n[1] + 3) * 7,
      r = (i) => chance(id, i);
    k.place([x, 0, z], [0, yaw, 0]); // (now +z is off the edge)
    // two stones to a cell, no two alike
    for (const s of [-1, 1]) {
      const h = 0.13 + 0.05 * r(s + 3),
        out = 0.12 + 0.06 * r(s + 5);
      k.box('plain', S / 2 - 0.035, h, 0.36, worn(PALE, 0.86 + 0.24 * r(s + 7), id + s), [(s * S) / 4, y - h / 2 + 0.035, out - 0.18]);
    }
    if (drop < 2.6) continue;
    const across = Math.abs(n[0]) ? cz : cx;
    // a course every four metres down, in step round the whole hill
    for (let h = Math.floor((y - 1.2) / 4) * 4; h > low + 2.6; h -= 4) k.box('plain', S, 0.2, 0.2, worn(STONE, 0.95, id), [0, h, 0.07]);
    if (across % 4 === 0 && drop > 4) {
      // a pier: flat against the wall as far up as a head goes
      const top = y - 0.5,
        foot = low + 2.5;
      k.box('plain', 0.62, foot - low, 0.16, worn(STONE, 0.66, id), [0, (foot + low) / 2, 0.08]);
      k.box('plain', 0.7, top - foot, 0.46, worn(STONE, 0.78, id), [0, (top + foot) / 2, 0.23]);
      k.box('plain', 0.86, 0.22, 0.62, worn(PALE, 0.8, id), [0, top, 0.27]);
      if (drop > 9) k.add('plain', new THREE.ConeGeometry(0.42, 1.1, 4), worn(STONE, 0.6, id), [0, foot - 0.4, 0.2], [Math.PI, Math.PI / 4, 0], [1, 1, 0.6]);
    } else if (r(1) < 0.42 && drop > 4 && !built.some((q) => cx >= q[0] && cx <= q[2] && cz >= q[1] && cz <= q[3])) {
      // the hill itself, where the masonry has come away
      const m = 2 + Math.floor(r(2) * 3);
      for (let i = 0; i < m; i++) {
        const s = 0.5 + 0.7 * r(i + 20),
          h = Math.max(near + 2.3 + s, low + (0.25 + 0.65 * r(i + 10)) * drop);
        if (h > y - 0.7) continue; // (over a head, whoever walks below)
        k.add(
          'plain',
          new THREE.DodecahedronGeometry(s, 0),
          worn([0x5a5468, 0x6a6070, 0x4c4a5e][i % 3], 0.95, id + i),
          [(r(i + 30) - 0.5) * 1.5, h, 0.04],
          [r(i) * 3, r(i + 4) * 3, 0],
          [1.1, 0.8, 0.5],
        );
      }
    }
    // green over the lip
    if (r(8) < 0.5)
      for (let i = 0; i < 5; i++) {
        const a = (r(i + 40) - 0.5) * 1.7,
          d = 0.15 + 0.28 * i * r(i + 50);
        if (y - d < near + 2.6) continue;
        k.ball('plain', 0.16 + 0.12 * r(i + 60), tint(0x46603a, 0.7 + 0.5 * r(i + 70)), [a, y - d, 0.09 + 0.05 * r(i)], [1.2, 1, 0.6], 5);
      }
    // a drain, and what has run down from it
    if (r(9) < 0.12 && drop > 5) {
      const h = y - 1.7;
      k.add('plain', new THREE.CylinderGeometry(0.19, 0.19, 0.5, 9), IRON, [0.3, h, 0.24], [Math.PI / 2, 0, 0]);
      k.box('plain', 0.34, Math.min(5, h - low - 0.3), 0.012, 0x24302c, [0.3, h - Math.min(5, h - low - 0.3) / 2, 0.012]);
    }
  }
  k.place();
}

/**
 * the great wall under a summit: blind arches (built into a face and never open), three storeys of stone holding a hilltop up. `x` = the plane of the face, `n` = which
 * way it looks along x, from `z0` to `z1`, from `low` to `high`. Everything over a man's head stands out; nothing under it does
 */
export function buttress(k, { x, n, z0, z1, low, high, of = 3 }) {
  const w = (z1 - z0) / of,
    half = w / 2 - 0.75;
  k.place([x, 0, (z0 + z1) / 2], [0, (n * Math.PI) / 2, 0]);
  for (let i = 0; i < of; i++) {
    const u = (i - (of - 1) / 2) * w,
      foot = low + 3.4,
      spring = high - 5.2 - half;
    k.box('plain', half * 2, spring - foot, 0.05, (a, y) => tint(0x3a3446, 0.8 + 0.02 * y), [u, (spring + foot) / 2, 0.03]);
    k.add('plain', new THREE.CircleGeometry(half, 18, 0, Math.PI), tint(0x3a3446, 1.1), [u, spring, 0.055]);
    k.add('plain', new THREE.TorusGeometry(half + 0.16, 0.26, 5, 16, Math.PI), worn(PALE, 0.86, i), [u, spring, 0.12], [0, 0, 0], [1, 1, 1.3]);
    k.box('plain', 0.6, 0.95, 0.72, worn(PALE, 0.95, i), [u, spring + half + 0.22, 0.24]);
    for (const s of [-1, 1]) k.box('plain', 0.7, 0.3, 0.6, worn(PALE, 0.88, i), [u + s * (half + 0.2), spring - 0.05, 0.2]);
    k.box('plain', half * 2 + 0.3, 0.26, 0.5, worn(STONE, 0.9, i), [u, foot, 0.2]);
    // a slit in the back of it, and what has run out of that for a hundred years
    k.box('plain', 0.26, 1.7, 0.03, 0x0c0a14, [u, foot + (spring - foot) * 0.62, 0.075]);
    k.box('plain', 0.2, 3.4, 0.012, 0x1e2628, [u + 0.02, foot + (spring - foot) * 0.62 - 2.5, 0.07]);
  }
  for (let i = 0; i <= of; i++) {
    const u = (i - of / 2) * w,
      top = high - 2.6;
    k.box('plain', 1.1, top - low - 2.6, 0.5, (a, y) => tint(STONE, 0.72 + 0.012 * y), [u, (top + low + 2.6) / 2, 0.24]);
    k.box('plain', 0.8, 5, 0.8, (a, y) => tint(STONE, 0.66 + 0.03 * y), [u, low + 5.2, 0.4]);
    k.add('plain', new THREE.ConeGeometry(0.62, 1.1, 4), worn(STONE, 0.8, i), [u, low + 8.2, 0.4], [0, Math.PI / 4, 0]);
    k.add('plain', new THREE.ConeGeometry(0.6, 0.9, 4), worn(STONE, 0.6, i), [u, low + 2.85, 0.34], [Math.PI, Math.PI / 4, 0], [1, 1, 0.8]);
    k.box('plain', 1.3, 0.3, 0.74, worn(PALE, 0.8, i), [u, top, 0.3]);
  }
  k.box('plain', z1 - z0 + 1, 0.4, 0.46, worn(PALE, 0.84), [0, high - 2.3, 0.2]);
  k.place();
}

/** a coat's cloth: lighter to its shoulders, in folds; its collar paler */
const cloth = (c, h) => (a, b) => tint(c, (h < 0.2 ? 1.5 : 1) * (0.8 + 0.5 * (b + 0.4) + 0.25 * Math.sin(a * 40)));
/**
 * the drum of the beacon: a blind arch in each of its sides, and on the ledge under it what eleven people put down there: a lantern each, burnt dry, and a coat for
 * whoever had the next hour. `sides`: [[x, z, nx, nz, lanterns], …] = the middle of each face
 */
export function vigil(k, y, sides) {
  sides.forEach(([x, z, nx, nz, n], s) => {
    k.place([x, y, z], [0, Math.atan2(nx, nz), 0]);
    k.box('plain', 2.3, 1.5, 0.04, 0x241f2e, [0, 1.85, 0.03]);
    k.add('plain', new THREE.CircleGeometry(1.15, 14, 0, Math.PI), 0x241f2e, [0, 2.6, 0.05]);
    k.add('plain', new THREE.TorusGeometry(1.24, 0.14, 5, 14, Math.PI), worn(PALE, 0.8, s), [0, 2.6, 0.09]);
    for (const q of [-1, 1]) {
      k.box('plain', 0.28, 1.6, 0.2, worn(PALE, 0.76, s), [q * 1.24, 1.82, 0.1]);
      k.box('plain', 0.42, 3.9, 0.22, worn(STONE, 0.78, s), [q * 1.78, 1.95, 0.1]);
    }
    k.box('plain', 3.1, 0.18, 0.24, worn(PALE, 0.9, s), [0, 1.02, 0.12]);
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 0.46 + 0.1 * (chance(s, i) - 0.5),
        lean = (chance(i, s + 3) - 0.5) * 0.24;
      k.add('plain', new THREE.CylinderGeometry(0.1, 0.11, 0.05, 7), IRON, [u, 1.14, 0.13]);
      k.add('plain', new THREE.CylinderGeometry(0.075, 0.075, 0.24, 7), 0x6a7488, [u, 1.28, 0.13], [0, 0, lean]);
      k.add('plain', new THREE.ConeGeometry(0.11, 0.1, 7), IRON, [u - lean * 0.12, 1.45, 0.13], [0, 0, lean]);
      k.add('plain', new THREE.TorusGeometry(0.06, 0.012, 4, 10), 0xb99a58, [u - lean * 0.2, 1.53, 0.13], [0, chance(i, 4), 0]);
    }
    const c = [0x2c3850, 0x50302c, 0x3a3a2c, 0x40364e][s % 4];
    for (const [u, w, h, d] of [
      [0, 0.44, 0.96, 0.1],
      [-0.27, 0.13, 0.74, 0.08],
      [0.27, 0.13, 0.74, 0.08],
      [0, 0.26, 0.12, 0.13],
    ])
      k.box('wood', w, h, d, cloth(c, h), [u + 0.3, 2.62 - h / 2 + (h < 0.2 ? 0.02 : 0), 0.12], [0, 0, u * 0.3]);
  });
  k.place();
}

/** the head of the beacon, on its stone drum: six iron legs, a floor of bars, the basket; `at` = the middle of the basket */
export function beaconHead(k, at, foot) {
  const [x, y, z] = at,
    deck = y - 1.5,
    legs = deck - foot - 1.2;
  k.place([x, 0, z]);
  // the drum's collar
  k.add('plain', new THREE.CylinderGeometry(2.35, 2.55, 0.5, 14), worn(PALE, 0.82), [0, foot + 0.2, 0]);
  k.add('plain', new THREE.CylinderGeometry(1.75, 2.05, 0.9, 14), worn(STONE, 0.95), [0, foot + 0.85, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      p = (r, h) => [Math.sin(a) * r, h, Math.cos(a) * r];
    k.bar('plain', p(1.75, foot + 1.2), p(1.25, deck), 0.17, IRON);
    k.bar('plain', p(1.25, deck), p(1.75, y + 1.35), 0.13, IRON);
    const b = ((i + 1) / 6) * TAU,
      q = (r, h) => [Math.sin(b) * r, h, Math.cos(b) * r];
    for (const f of [0, 0.5]) {
      const [r0, r1] = [1.72 - 0.5 * f, 1.72 - 0.5 * (f + 0.5)],
        [h0, h1] = [foot + 1.3 + legs * f, foot + 1.2 + legs * (f + 0.48)];
      k.bar('plain', p(r0, h0), q(r1, h1), 0.07, IRON);
      k.bar('plain', q(r0, h0), p(r1, h1), 0.07, IRON);
      k.bar('plain', p(r1, h1), q(r1, h1), 0.09, IRON);
    }
    k.bar('plain', p(1.27, deck), q(1.27, deck), 0.12, IRON);
  }
  for (const [r, h, w] of [
    [1.3, deck + 0.05, 0.09],
    [1.5, y, 0.07],
    [1.76, y + 1.35, 0.1],
  ])
    k.add('plain', new THREE.TorusGeometry(r, w, 6, 24), IRON, [0, h, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    k.bar('plain', [Math.sin(a) * 1.28, deck, Math.cos(a) * 1.28], [Math.sin(a) * 1.74, y + 1.3, Math.cos(a) * 1.74], 0.045, IRON);
  }
  // pitch logs, laid and never lit
  for (let l = 0; l < 4; l++)
    for (let i = 0; i < 4; i++)
      k.add('wood', new THREE.CylinderGeometry(0.17, 0.19, 2.1, 7), wood(0.34 + 0.12 * chance(l, i)), [
        l % 2 ? 0 : (i - 1.5) * 0.46,
        deck + 0.32 + l * 0.33,
        l % 2 ? (i - 1.5) * 0.46 : 0,
      ], [l % 2 ? 0 : Math.PI / 2, 0, l % 2 ? Math.PI / 2 : 0]); // prettier-ignore
  k.place();
}

/** the wheel over the cage and the frame it turns in: `at` the axle, `r` its radius; the wheel itself is `wheel` (hillview.js turns it) */
export function winchFrame(k, at, r, foot) {
  const [x, y, z] = at;
  k.place([x, 0, z]);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) k.bar('wood', [s * 0.7, foot, d * 2.1], [s * 0.42, y + 0.25, d * 0.16], 0.3, wood(0.5));
    k.bar('wood', [s * 0.62, foot + (y - foot) * 0.42, -1.3], [s * 0.62, foot + (y - foot) * 0.42, 1.3], 0.2, wood(0.42));
    k.box('plain', 0.3, 0.5, 0.5, IRON, [s * 0.44, y, 0]);
  }
  k.bar('plain', [-0.75, y, 0], [0.75, y, 0], 0.16, IRON);
  k.place();
  return r;
}
/** the drum in the winch house: a bed of timber, the rope on it turn by turn, a cog, a brake with a long handle */
export function winch(k, [x, y, z]) {
  k.place([x, y, z]);
  for (const s of [-1, 1]) {
    k.box('wood', 0.3, 0.34, 3, wood(0.45), [s * 0.62, 0.17, 0]);
    k.box('wood', 0.26, 0.95, 0.4, wood(0.55), [s * 0.62, 0.75, 0]);
    k.box('plain', 0.3, 0.2, 0.5, IRON, [s * 0.62, 1.22, 0]);
  }
  k.add('plain', new THREE.CylinderGeometry(0.5, 0.5, 0.9, 14), 0x3a2e2a, [0, 1.1, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) k.add('plain', new THREE.TorusGeometry(0.53, 0.07, 5, 16), 0x8a7452, [-0.36 + i * 0.145, 1.1, 0], [0, Math.PI / 2, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.72, 0.72, 0.1, 18), IRON, [0.5, 1.1, 0], [0, 0, Math.PI / 2]);
  k.bar('plain', [-0.72, 0.25, -0.86], [-0.86, 1.9, -1.3], 0.08, IRON);
  k.ball('plain', 0.09, 0xb24a34, [-0.86, 1.95, -1.31], [1, 1, 1], 7);
  k.place();
}
export function wheel(r) {
  const k = new Kit();
  for (const s of [-1, 1]) k.add('plain', new THREE.TorusGeometry(r, 0.09, 6, 28), 0x5a3a34, [0.14 * s, 0, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    k.bar('plain', [0, 0, 0], [0, Math.sin(a) * r, Math.cos(a) * r], 0.09, 0x5a3a34);
  }
  k.add('plain', new THREE.CylinderGeometry(0.3, 0.3, 0.5, 10), IRON, [0, 0, 0], [0, 0, Math.PI / 2]);
  return k.group();
}

/**
 * the root that came up out of the harbour and went for the light: arms of it up a cliff and round the drum. `list` = [{ pts (in the world), r0, r1 }].
 * { group, skin, eyes }: the two materials the view lets go grey (hillview.js), the eyes being the beads of light that climb it
 */
export function choke(tex, list) {
  const k = new Kit(tex),
    beads = new Kit();
  list.forEach(({ pts, r0, r1 }, seed) => {
    const n = pts.length * 6,
      r = (t) => (r0 + (r1 - r0) * t) * (1 + 0.1 * Math.sin(t * 46 + seed * 3));
    k.tube('flesh', pts, r, (u, v) => tint(0xb489b8, 0.6 + 0.45 * Math.sin(u * 9 + v * 60 + seed) ** 2), n, 8);
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    for (let i = 1; i < pts.length * 2; i++) {
      const t = i / (pts.length * 2),
        p = c.getPointAt(t),
        a = chance(i, seed) * TAU,
        out = r(t) * 0.86;
      beads.ball('glow', 0.12 + 0.17 * r(t), 0x4affe0, [p.x + Math.cos(a) * out * 0.6 - out * 0.7, p.y + 0.3, p.z + Math.sin(a) * out], [1, 1.5, 1], 7);
    }
  });
  const g = new THREE.Group(),
    one = (kit) => {
      const made = kit.group(),
        list = made.children;
      const pos = [], nor = [], uv = [], col = []; // prettier-ignore
      for (const m of list)
        // prettier-ignore
        for (const [to, name] of [[pos, 'position'], [nor, 'normal'], [uv, 'uv'], [col, 'color']])
          for (const v of m.geometry.attributes[name].array) to.push(v);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const mesh = new THREE.Mesh(geo, list[0].material);
      g.add(mesh);
      return mesh.material;
    };
  return { group: g, skin: one(k), eyes: one(beads) };
}

/** a stove, its door open, its pipe up to `top`; its back to -z */
export function stove(k, top = 3.36) {
  k.add('plain', new THREE.CylinderGeometry(0.34, 0.4, 0.9, 12), 0x24222a, [-1.05, 0.55, -0.55]);
  k.add('plain', new THREE.CylinderGeometry(0.44, 0.44, 0.08, 12), 0x34323c, [-1.05, 1.02, -0.55]);
  k.box('glow', 0.3, 0.26, 0.03, 0xffa040, [-1.05, 0.5, -0.17]);
  k.box('plain', 0.05, 0.3, 0.34, 0x24222a, [-0.86, 0.5, -0.02], [0, 0.5, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.09, 0.09, top - 1.06, 8), 0x24222a, [-1.05, (top + 1.04) / 2, -0.6]);
}
/** a bunk, a blanket thrown back */
export function bunk(k) {
  k.box('wood', 1.7, 0.1, 0.72, wood(0.5), [0.75, 0.52, -0.75]);
  k.box('plain', 0.9, 0.12, 0.7, 0x6a3a34, [1.1, 0.62, -0.72], [0, 0.1, 0.04]);
}
/** the lamplighter's hut by the road: a stove that is still warm, a bunk, and nobody */
export function hut(k, tex) {
  void tex;
  const W = 3.4,
    D = 2.4,
    H = 2.5;
  // three walls of tarred boards, open to the road
  for (let i = 0; i < 9; i++)
    k.box('wood', W / 9 - 0.02, H + 0.2 * chance(i, 2), 0.09, wood(0.34 + 0.12 * chance(i, 1)), [-W / 2 + (i + 0.5) * (W / 9), H / 2, -D / 2]);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) k.box('wood', 0.09, H, D / 6 - 0.02, wood(0.32 + 0.12 * chance(i, 3 + s)), [(s * W) / 2, H / 2, -D / 2 + (i + 0.5) * (D / 6)]);
  k.box('wood', W + 0.7, 0.1, D + 1, wood(0.42), [0, H + 0.26, 0.16], [0.13, 0, 0]);
  k.box('wood', W + 0.7, 0.05, 0.5, wood(0.6), [0, H + 0.13, D / 2 + 0.44], [0.13, 0, 0]);
  k.box('wood', W, 0.08, D, wood(0.3), [0, 0.03, 0]);
  stove(k);
  k.add('plain', new THREE.ConeGeometry(0.2, 0.16, 8), 0x24222a, [-1.05, 3.44, -0.6]);
  bunk(k);
  // the long pole he lit them with, nine hooks and nine empty cans
  for (let i = 0; i < 9; i++) {
    k.box('plain', 0.03, 0.12, 0.06, IRON, [-0.5 + i * 0.24, 1.95, -D / 2 + 0.09]);
    if (i % 3) k.add('plain', new THREE.CylinderGeometry(0.07, 0.07, 0.18, 7), 0x7a6a48, [-0.5 + i * 0.24, 1.78, -D / 2 + 0.13]);
  }
  k.bar('wood', [1.62, 0.1, 1.1], [1.5, 3.3, 1.02], 0.05, wood(0.9));
}

/**
 * the front of the house of whoever kept the beacon: H = { x: [from, to], y (its floor), z (the face of the wall), top (the eaves), door (the middle of its way in, which is
 * the gate of the level: passage.js) }. Timber and shutters on a real wall, under a real roof (HILL.roofs)
 */
export function keepersFront(k, H) {
  const [a, b] = H.x,
    h = H.top - H.y;
  k.box('plain', b - a + 0.1, 0.34, 0.14, worn(STONE, 0.8), [(a + b) / 2, H.y + 0.17, H.z + 0.057]);
  k.box('wood', b - a + 0.2, 0.24, 0.2, wood(0.5), [(a + b) / 2, H.top - 0.32, H.z + 0.07]);
  for (const x of [a + 0.12, b - 0.12, H.door - 1.95, H.door + 1.95]) k.box('wood', 0.24, h - 0.4, 0.14, wood(0.46), [x, H.y + (h - 0.4) / 2, H.z + 0.05]);
  // a storm porch: two brackets and a lean-to of boards over the step
  for (const s of [-1, 1]) {
    k.bar('wood', [H.door + s * 1.78, H.y + 2.55, H.z + 0.08], [H.door + s * 1.78, H.y + 3.22, H.z + 1.0], 0.07, wood(0.5));
    k.box('wood', 0.14, 0.14, 1.15, wood(0.44), [H.door + s * 1.78, H.y + 3.22, H.z + 0.55]);
  }
  for (let i = 0; i < 9; i++) k.box('wood', 0.43, 0.06, 1.5, wood(0.36 + 0.16 * chance(i, 4)), [H.door - 1.76 + i * 0.44, H.y + 3.4, H.z + 0.68], [0.16, 0, 0]);
  // shutters to every window, one leaf hanging by its lower hinge
  const at = [];
  for (let x = a + 1.75; x < b - 1; x += 2.45) if (Math.abs(x - H.door) > 2.9) at.push(x);
  at.forEach((x, n) => {
    k.box('plain', 1.36, 1.5, 0.06, 0x14121a, [x, H.y + 1.8, H.z + 0.02]);
    for (const s of [-1, 1]) {
      const off = n === 0 && s === 1;
      k.box(
        'wood',
        0.64,
        1.42,
        0.07,
        wood(0.5 + 0.16 * chance(n, s + 6)),
        [x + s * (off ? 0.44 : 0.33), H.y + (off ? 1.68 : 1.8), H.z + 0.09],
        [0, 0, off ? -0.24 : 0],
      );
      if (!off) for (const y of [1.32, 2.28]) k.box('wood', 0.62, 0.08, 0.04, wood(0.3), [x + s * 0.33, H.y + y, H.z + 0.14]);
    }
    k.box('wood', 1.7, 0.1, 0.24, wood(0.62), [x, H.y + 1.0, H.z + 0.1]);
    k.box('wood', 1.6, 0.12, 0.14, wood(0.56), [x, H.y + 2.62, H.z + 0.06]);
  });
  // what a keeper leaves by his door: the long pole, a can, a coil on its peg
  k.bar('wood', [H.door + 2.3, H.y + 0.05, H.z + 0.5], [H.door + 2.22, H.y + 3.1, H.z + 0.13], 0.045, wood(0.85));
  k.add('plain', new THREE.CylinderGeometry(0.15, 0.17, 0.4, 9), 0x7a6a48, [H.door + 2.62, H.y + 0.2, H.z + 0.4]);
  k.add('plain', new THREE.TorusGeometry(0.26, 0.05, 6, 16), 0x9a8462, [H.door - 2.35, H.y + 1.75, H.z + 0.13]);
}

/** the hoist-way over the cage's lower door, boarded up: a lane of planks from the lintel to the roof. `x`: [from, to], `y`: [from, to], `z`: the face it stands in */
export function hoistway(k, { x: [a, b], y: [low, high], z }) {
  const n = Math.round((b - a) / 0.29),
    w = (b - a) / n;
  for (let i = 0; i < n; i++)
    k.box('wood', w + 0.01, high - low, 0.1, wood(0.3 + 0.16 * chance(i, 9)), [a + (i + 0.5) * w, (low + high) / 2, z - 0.06 - 0.012 * (i % 2)]);
  for (let y = low + 0.4; y < high; y += 3.7) k.box('plain', b - a, 0.16, 0.08, IRON, [(a + b) / 2, y, z + 0.02]);
}

/** a stone house for the dead with an iron door, `w` x `d` metres, `h` to its eaves: it stands round a block of wall */
export function crypt(k, x, z, w, d, y, h, seed = 0) {
  k.place([x, y, z]);
  k.box('plain', w + 0.5, 0.24, d + 0.5, worn(PALE, 0.8, seed), [0, h + 0.1, 0]);
  k.box('plain', w + 0.24, 0.3, d + 0.24, worn(STONE, 0.8, seed), [0, 0.15, 0]);
  const roof = new THREE.CylinderGeometry(0.02, 1, 1, 4, 1);
  roof.rotateY(Math.PI / 4);
  k.add('plain', roof, worn(STONE, 0.7, seed), [0, h + 0.85, 0], [0, 0, 0], [(w + 0.6) / Math.SQRT2, 1.3, (d + 0.6) / Math.SQRT2]);
  k.add('plain', new THREE.SphereGeometry(0.26, 8, 6), worn(PALE, 0.8, seed), [0, h + 1.6, 0]);
  for (const s of [-1, 1]) {
    const f = (s * d) / 2;
    k.box('plain', 1.3, 2.1, 0.06, 0x2a3834, [0, 1.35, f + s * 0.03]);
    for (let i = 0; i < 5; i++) k.box('plain', 0.06, 1.9, 0.05, IRON, [-0.5 + i * 0.25, 1.35, f + s * 0.08]);
    for (const e of [-1, 1]) k.box('plain', 0.26, 2.5, 0.12, worn(PALE, 0.75, seed), [e * 0.8, 1.4, f + s * 0.06]);
    k.box('plain', 2, 0.3, 0.16, worn(PALE, 0.85, seed), [0, 2.72, f + s * 0.08]);
  }
  k.place();
}

/** a wind-bent thorn tree: nothing on a hill over the sea grows straight. It stands on the far side of what a body can reach, or in a tub */
/** a dead tree, bent by a hundred years of the same wind: `lean` = [x, z] the way it blows. Every limb is a bent tube, thinner than the one it grew from */
export function deadTree(k, [x, y, z], h, seed, lean) {
  const limb = (p, dir, len, r, deep, id) => {
    const pts = [p];
    let d = dir;
    for (let i = 1; i <= 4; i++) {
      const j = (n) => (chance(id * 7 + i, n) - 0.5) * (deep ? 0.7 : 0.4),
        w = deep ? 0.16 : 0.1;
      d = [d[0] + j(1) + lean[0] * w, d[1] + j(2) * 0.6 - 0.04 * deep, d[2] + j(3) + lean[1] * w];
      const l = Math.hypot(...d);
      d = d.map((v) => v / l);
      pts.push(pts[i - 1].map((v, a) => v + (d[a] * len) / 4));
    }
    k.tube(
      'plain',
      pts,
      (t) => r * (1 - 0.62 * t),
      () => tint(0x4a3a48, 0.75 - 0.1 * deep),
      deep ? 6 : 12,
      deep > 1 ? 4 : 7,
    );
    if (deep > 2) return;
    for (let b = 0; b < (deep ? 3 : 5); b++) {
      const at = pts[Math.min(4, 2 + ((b + 1) >> 1))],
        a = chance(id * 5 + b, 4) * TAU,
        up = 0.35 + 0.5 * chance(id * 5 + b, 5);
      limb(
        at,
        [Math.cos(a) + lean[0] * 0.7, up, Math.sin(a) + lean[1] * 0.7],
        len * (0.72 - 0.1 * deep) * (0.75 + 0.4 * chance(id + b, 6)),
        r * 0.46,
        deep + 1,
        id * 6 + b + 1,
      );
    }
  };
  limb([x, y, z], [-0.1 * lean[0], 1, -0.1 * lean[1]], h * 0.62, h * 0.045, 0, seed);
}
export function thorn(k, at, s = 1, seed = 0, lean = 1) {
  const [x, y, z] = at,
    pts = [[x, y, z], [x + 0.1 * lean * s, y + 0.9 * s, z], [x + 0.6 * lean * s, y + 1.7 * s, z + 0.1], [x + 1.5 * lean * s, y + 2.3 * s, z + 0.2]]; // prettier-ignore
  k.tube(
    'wood',
    pts,
    (t) => (0.17 - 0.11 * t) * s,
    () => tint(0x5a4a44, 0.8),
    8,
    6,
  );
  for (let i = 0; i < 9; i++) {
    const t = 0.35 + 0.65 * chance(seed + i, 1),
      a = chance(seed + i, 2) * TAU;
    k.ball(
      'plain',
      (0.4 + 0.35 * chance(seed + i, 3)) * s,
      tint(0x3a4c3c, 0.6 + 0.5 * chance(seed + i, 4)),
      [x + (1.7 * t * t + 0.35 * Math.cos(a)) * lean * s, y + (0.9 + 1.7 * t) * s, z + 0.6 * Math.sin(a) * s],
      [1.4, 0.55, 1],
      6,
    );
  }
}

/**
 * what carries the rail of the oil hoist: a frame on the roof it starts from and a leg in the street, two baulks splayed to its foot. G = { x: [the frame's two posts, the
 * leg], z, roof (the height the frame stands on), foot (the street), top (the rail's underside) }
 */
export function gallows(k, G) {
  const [a, b, c] = G.x,
    H = G.top - G.roof,
    L = G.top - G.foot;
  for (const x of [a, b]) {
    k.box('wood', 0.2, H, 0.2, wood(0.6), [x, G.roof + H / 2, G.z]);
    k.box('plain', 0.42, 0.1, 0.42, IRON, [x, G.roof + 0.05, G.z]);
    k.box('wood', 0.24, 0.2, 0.7, wood(0.72), [x, G.top - 0.1, G.z]);
  }
  k.box('wood', b - a, 0.16, 0.12, wood(0.5), [(a + b) / 2, G.roof + H * 0.45, G.z]);
  const D = Math.hypot(b - a, H * 0.5);
  k.box('wood', D, 0.12, 0.1, wood(0.55), [(a + b) / 2, G.roof + H * 0.7, G.z + 0.1], [0, 0, Math.atan2(H * 0.5, b - a)]);
  // the leg: splayed across the rail, with two rungs of iron
  const w = 0.62,
    tilt = Math.atan2(w - 0.12, L);
  for (const s of [-1, 1]) {
    k.box('wood', 0.22, Math.hypot(L, w - 0.12), 0.22, wood(0.6), [c, G.foot + L / 2, G.z + (s * (w + 0.12)) / 2], [-s * tilt, 0, 0]);
    k.box('plain', 0.4, 0.14, 0.4, STONE, [c, G.foot + 0.07, G.z + s * w]);
  }
  for (const t of [0.22, 0.6]) k.box('plain', 0.08, 0.08, 2 * (w - (w - 0.12) * t), IRON, [c + 0.12, G.foot + L * t, G.z]);
  k.box('wood', 0.24, 0.2, 0.7, wood(0.72), [c, G.top - 0.1, G.z]);
}
