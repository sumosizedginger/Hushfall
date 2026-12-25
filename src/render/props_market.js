// FISHMARKET ROWS' OWN PROPS (2026-12-24, level 3): ice taller than a man with things put away in it, the racks of the smokehouse, fish boxes, the posts of the
// nets, a side of fish. All painted by vertex with props_quay.js's kit, so a piece is one mesh for each of its few materials. Drawn only: sizes are the
// simulation's (defs.js PROPS). What moves (nets, fish, sea, clock) is marketview.js; what stands is works_market.js.
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { Kit, chance } from './props_quay.js';
import { inTheIce } from './icefolk.js';

const TAU = Math.PI * 2;
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
const WOOD = [1.02, 0.84, 0.66];
const wood = (k) => () => WOOD.map((v) => v * k);

/** what is put away in the ice, as flat shapes on its face, in metres from the middle of the stack: [x, y, half width, half height, turn] */
const SHAPES = {
  herring: [[0.05, 0, 0.42, 0.13, 0.1], [-0.42, 0.06, 0.16, 0.05, 0.8], [-0.42, -0.08, 0.16, 0.05, -0.7]], // prettier-ignore
  ray: [[0, 0, 0.5, 0.2, 0.05], [-0.05, 0.02, 0.24, 0.34, 0.2], [-0.62, -0.1, 0.24, 0.03, 0.25]], // prettier-ignore
  // somebody, knees up, as he was laid in
  sleeper: [
    [0.12, 0.62, 0.17, 0.2, 0],
    [-0.04, 0.12, 0.22, 0.42, 0.25],
    [0.2, -0.22, 0.38, 0.13, 0.35],
    [0.32, -0.46, 0.11, 0.34, 0.2],
    [0.26, 0.16, 0.3, 0.08, -0.5],
  ],
  // a Tollbearer, upright, the bell where his head should be: this one is not dead
  waiting: [
    [0, 0.92, 0.3, 0.3, 0],
    [0, 0.66, 0.4, 0.07, 0],
    [0, 0.18, 0.34, 0.52, 0],
    [-0.42, 0.1, 0.1, 0.5, -0.14],
    [0.42, 0.1, 0.1, 0.5, 0.14],
    [-0.16, -0.72, 0.13, 0.52, 0.04],
    [0.16, -0.72, 0.13, 0.52, -0.04],
  ],
};
const ICE = [0x5fb0d2, 0x4c9cc2, 0x78c2de];

/** a stack of ice, 2.9 m high: three courses of blocks with straw between them. `alive` = somebody in it still has a light in him */
export function marketIce(seed = 0, alive = false) {
  const k = new Kit(),
    j = (n) => (chance(seed, n) - 0.5) * 0.03;
  k.box('plain', 1.98, 0.1, 1.98, (x, y) => tint(0xb09a58, y > 0 ? 1 : 0.6), [0, 0.05, 0]);
  for (let c = 0; c < 3; c++) {
    const y = 0.1 + c * 0.94;
    for (const [a, b] of [
      [-0.48, -0.48],
      [0.48, -0.48],
      [-0.48, 0.48],
      [0.48, 0.48],
    ]) {
      // prettier-ignore
      const i = seed * 5 + c * 4 + (a > 0) + 2 * (b > 0),
        hue = ICE[Math.floor(chance(i, 1) * 3)],
        // clear and dark in the middle, white where it was sawn
        paint = (x, yy, z) => tint(hue, 0.72 + 0.34 * (yy + 0.45) + 0.16 * chance(i, Math.round(x * 3 + z * 7)));
      k.box('plain', 0.94, 0.88, 0.94, paint, [a + j(i), y + 0.45, b + j(i + 9)], [0, j(i + 3) * 0.8, 0]);
      k.box('plain', 0.9, 0.012, 0.9, 0xe8f4f8, [a + j(i), y + 0.896, b + j(i + 9)], [0, j(i + 3) * 0.8, 0]);
    }
    if (c < 2)
      for (let i = 0; i < 9; i++) {
        const a = chance(seed + i, c) * TAU,
          out = 0.93 + 0.1 * chance(i, c);
        k.box(
          'plain',
          0.34,
          0.03,
          0.05,
          tint(0xc8b06a, 0.7 + 0.5 * chance(i, 5)),
          [Math.max(-out, Math.min(out, Math.cos(a) * 1.5)), y + 0.9, Math.max(-out, Math.min(out, Math.sin(a) * 1.5))],
          [0.2 * (i % 3), a, 0.5 * (chance(i, 2) - 0.5)],
        );
      }
  }
  // light in it: a pale slant or two on every face
  for (let q = 0; q < 24; q++) {
    const yaw = (Math.floor(q / 6) * Math.PI) / 2,
      n = seed * 41 + q;
    k.place([Math.sin(yaw) * 0.976, 0, Math.cos(yaw) * 0.976], [0, yaw, 0]);
    for (let i = 0; i < 1 + (n % 2); i++)
      k.add(
        'plain',
        new THREE.PlaneGeometry(0.05 + 0.05 * chance(n, i), 0.36 + 0.2 * chance(i, n)),
        tint(0xaee4f2, 0.8 + 0.3 * chance(n, 4)),
        [(q % 2 ? 0.48 : -0.48) + (chance(n, 2) - 0.5) * 0.4 + i * 0.13, 0.56 + Math.floor((q % 6) / 2) * 0.94, 0],
        [0, 0, -0.62],
      );
  }
  k.place();
  // each side: the shapes in it, a hand under the surface
  for (const [s, what] of inTheIce(seed, alive).entries()) {
    const n = seed * 3 + s,
      yaw = (s * Math.PI) / 2,
      rows = what === 'herring' ? [0.5, 1.45, 2.35] : what === 'ray' ? [0.6, 2.2] : [alive ? 1.32 : 1.42];
    rows.forEach((y, r) => {
      if (r > 0 && chance(n, r + 11) < 0.22) return; // (never an empty side)
      const off = alive ? 0 : (chance(n, r) - 0.5) * 0.7;
      for (const [x, v, a, b, turn] of SHAPES[what]) {
        const u = off + x * (chance(n, r + 3) < 0.5 || alive ? 1 : -1),
          g = new THREE.CircleGeometry(1, 14);
        k.place([Math.sin(yaw) * 0.984, 0, Math.cos(yaw) * 0.984], [0, yaw, 0]);
        k.add('plain', g, tint(0x174a66, alive ? 0.55 : 0.85), [u, y + v, 0], [0, 0, turn], [a, b, 1]);
      }
      if (alive) {
        // the bell of his head has not gone out: a spark deep in the ice, low, never a face
        k.place([Math.sin(yaw) * 0.99, 0, Math.cos(yaw) * 0.99], [0, yaw, 0]);
        k.add('glow', new THREE.CircleGeometry(1, 12), tint(0xc86a28, 0.62), [0.02, y + 0.78, 0], [0, 0, 0], [0.05, 0.05, 1]);
      }
      k.place();
    });
  }
  return k.group();
}

const FISH = [[0.012, 0], [0.08, 0.07], [0.125, 0.2], [0.13, 0.36], [0.09, 0.56], [0.03, 0.74]].map((p) => new THREE.Vector2(...p)); // prettier-ignore
const SMOKED = [0x8a5a24, 0x6a4018, 0xa87030, 0x54341a];
/** a rack of the smokehouse, 2 m of it along x, floor to roof: three rows of fish on their rods, embers under them. You do not see through it */
export function marketRack(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = (x, y) => 0.55 + 0.45 * Math.min(1, y / 2.4); // (soot, from the fire up)
  for (const x of [-0.94, 0.94]) for (const z of [-0.36, 0.36]) k.box('wood', 0.1, 3.4, 0.1, wood(0.55), [x, 1.7, z]);
  k.box('wood', 1.96, 3.1, 0.05, wood(0.3), [0, 1.78, 0]);
  [3.3, 2.32, 1.34].forEach((y, r) => {
    for (const z of [-0.24, 0.24]) {
      k.place(); // (the second rod was hung from the last fish of the first, and flew off under the roof)
      k.bar('wood', [-0.98, y, z], [0.98, y, z], 0.045, wood(0.6));
      for (let i = 0; i < 6; i++) {
        const n = seed * 31 + r * 13 + i + (z > 0) * 6;
        if (chance(n, 2) < 0.1) continue; // (one was taken)
        const c = SMOKED[Math.floor(chance(n, 1) * 4)],
          x = -0.82 + i * 0.33 + 0.05 * (chance(n, 4) - 0.5);
        // nose down, by the tail: a dark head behind the gill, a pale belly, an eye, fins, a tail like a swallow's
        const yaw = Math.PI * (chance(n, 3) - 0.5) + (z > 0 ? 0 : Math.PI);
        k.place([x, y - 0.9, z], [0, yaw, 0]);
        k.add(
          'plain',
          new THREE.LatheGeometry(FISH, 6),
          (px, py) => tint(c, (py < 0.17 ? 0.5 : 0.8 + 0.35 * py) + (px > 0.05 ? 0.5 : 0)),
          [0, 0, 0],
          [0, 0, 0],
          [1, 1, 0.5],
        );
        for (const s of [-1, 1]) {
          k.add('plain', new THREE.CircleGeometry(0.018, 6), 0xe8d8a8, [-0.02, 0.1, s * 0.05], [0, s > 0 ? 0 : Math.PI, 0]);
          k.add('plain', new THREE.CircleGeometry(0.13, 3), tint(c, 0.62), [s * 0.055, 0.8, 0], [0, 0, Math.PI / 2 - s * 0.42], [1, 0.42, 1]);
        }
        k.bar('plain', [0, 0.7, 0], [0, 0.93, 0], 0.014, 0x9a8858); // the string it hangs by
        k.add('plain', new THREE.CircleGeometry(0.1, 3), tint(c, 0.55), [-0.13, 0.42, 0], [0, 0, 0.5], [0.62, 1.1, 1]);
        k.add('plain', new THREE.CircleGeometry(0.08, 3), tint(c, 0.7), [0.13, 0.3, 0], [0, 0, 2.4], [0.62, 1, 1]);
      }
    }
    k.place();
  });
  k.shade = null;
  k.box('plain', 1.9, 0.14, 0.8, 0x231814, [0, 0.1, 0]);
  for (let i = 0; i < 11; i++) {
    const n = seed * 17 + i,
      r = 0.07 + 0.06 * chance(n, 1);
    k.add(
      chance(n, 6) < 0.6 ? 'glow' : 'plain',
      new THREE.IcosahedronGeometry(r, 0),
      chance(n, 6) < 0.6 ? tint(0xff6a1c, 0.6 + 0.6 * chance(n, 8)) : 0x3a2018,
      [-0.8 + i * 0.16, 0.19, (chance(n, 2) - 0.5) * 0.6],
    );
  }
  return k.group();
}

/** fish boxes, five high, two across, and what still hangs over the edge of them */
export function marketBoxes(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = (x, y) => 0.7 + 0.3 * Math.min(1, y / 0.8);
  for (let c = 0; c < 5; c++)
    for (const a of [-0.44, 0.44]) {
      const i = seed * 11 + c * 2 + (a > 0),
        y = 0.02 + c * 0.45,
        x = a + 0.06 * (chance(i, 1) - 0.5),
        turn = 0.07 * (chance(i, 2) - 0.5),
        t = wood(0.8 + 0.5 * chance(i, 3));
      k.place([x, y, 0], [0, turn, 0]);
      for (const s of [-1, 1]) {
        k.box('wood', 0.84, 0.36, 0.05, t, [0, 0.2, s * 0.72]);
        k.box('wood', 0.05, 0.36, 1.4, t, [s * 0.4, 0.2, 0]);
        k.box('wood', 0.3, 0.05, 0.07, wood(0.4), [0, 0.3, s * 0.75]);
      }
      k.box('wood', 0.8, 0.04, 1.42, wood(0.5), [0, 0.03, 0]);
      k.box('plain', 0.74, 0.02, 1.34, (px, py, z) => tint(0x9fb8c0, 0.7 + 0.5 * chance(i, Math.round(z * 9))), [0, 0.33, 0]);
      const n = c === 4 ? 6 : 2;
      for (let q = 0; q < n; q++) {
        // silver, on their sides; in the lower boxes a tail over the edge
        const z = c === 4 ? -0.5 + q * 0.2 : (q ? 1 : -1) * 0.74;
        k.add(
          'plain',
          new THREE.LatheGeometry(FISH, 6),
          (px, py) => tint(px > 0 ? 0xc8d8dc : 0x54707c, 0.8 + 0.4 * py),
          [0.36 - 0.1 * chance(q, i), 0.36 + 0.03 * (q % 2), z],
          [0.12 * (chance(q, i) - 0.5), 0, Math.PI / 2 - 0.05],
          [0.7, 0.8, 0.4],
        );
      }
      k.place();
    }
  return k.group();
}

/** the post at one end of a net's boom: 6 m, its foot in an iron shoe, a cleat, and a sheave at the top. It holds the place up: it does not break */
export function marketMast(tex, seed = 0) {
  const k = new Kit(tex);
  k.add('wood', new THREE.CylinderGeometry(0.09, 0.15, 6, 8), (x, y) => WOOD.map((v) => v * (0.62 + 0.08 * y)), [0, 3, 0], [0, seed, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.2, 0.26, 0.34, 8), 0x2e3236, [0, 0.17, 0]);
  for (const y of [1.1, 3.9, 5.7]) k.add('plain', new THREE.CylinderGeometry(0.15 - y * 0.006, 0.15 - y * 0.006, 0.07, 8), 0x3a3e42, [0, y, 0]);
  k.bar('plain', [-0.16, 1.3, 0.13], [0.16, 1.3, 0.13], 0.045, 0x2e3236);
  k.add('plain', new THREE.TorusGeometry(0.13, 0.035, 5, 12), 0x4a4e54, [0, 5.72, 0.12]);
  return k.group();
}

const SIDE = [
  [0.03, 0],
  [0.17, 0.1],
  [0.36, 0.34],
  [0.52, 0.72],
  [0.58, 1.08],
  [0.52, 1.5],
  [0.34, 1.94],
  [0.15, 2.28],
  [0.085, 2.44],
].map((p) => new THREE.Vector2(...p));
/** a flat piece of fin from its corners [y, z], both faces, in the plane of the fish (x = 0) */
function fin(corners) {
  const s = new THREE.Shape(corners.map(([y, z]) => new THREE.Vector2(z, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025).rotateY(-Math.PI / 2);
}
/**
 * a side of something large, 2.8 m from its nose to its fork, head down on its gaff. Vertex colours, the nose at the origin; its flanks look along x, its back
 * is -z, and it is open down the belly, where it was gutted. A big eye, a gill, fins and a fork: from the end of the deck it has to be a fish, not a sack
 */
export function sideOfFish() {
  const k = new Kit(),
    body = new THREE.LatheGeometry(SIDE, 20),
    p = body.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 0.5);
  body.computeVertexNormals();
  const c = new THREE.Color(),
    skin = (x, y, z) => {
      const a = Math.atan2(x / 0.5, z), // 0 = the belly, pi = the back
        off = Math.abs(a),
        cut = off < 0.34 && y > 0.7 && y < 1.9,
        band = chance(Math.round(y * 5), 3) * 0.18;
      c.set(cut ? 0xa82c28 : off > 2.15 + band ? 0x1f3f56 : off > 1.75 + band ? 0x4f7f94 : off > 0.7 ? 0xa9c0c8 : 0xe2e6de);
      return c.multiplyScalar(y < 0.62 ? 0.86 : 1 + 0.12 * chance(Math.round(y * 9), Math.round(a * 4))).toArray();
    };
  k.add('plain', body, skin);
  const DARK = 0x1c3648,
    FIN = 0x34566a;
  k.add('plain', fin([[2.36, -0.09], [2.36, 0.09], [2.52, 0.2], [2.98, 0.66], [2.66, 0.12], [2.6, 0], [2.66, -0.12], [2.98, -0.66], [2.52, -0.2]]), DARK); // prettier-ignore
  k.add('plain', fin([[0.86, -0.5], [1.5, -0.84], [1.44, -0.5]]), DARK); // prettier-ignore
  k.add('plain', fin([[1.62, -0.4], [2.0, -0.68], [1.9, -0.32]]), DARK); // prettier-ignore
  k.add('plain', fin([[1.66, 0.38], [2.04, 0.66], [1.94, 0.3]]), FIN); // prettier-ignore
  for (const s of [-1, 1]) {
    // the edge of the gill, the eye with its ring, the mouth, and the fin behind the gill
    for (let i = 0; i < 7; i++) {
      const u = (i / 6) * 2 - 1,
        z = u * 0.36,
        y = 0.8 - 0.16 * u * u,
        x = s * (0.275 * Math.sqrt(Math.max(0.05, 1 - (z / 0.53) ** 2)) + 0.006);
      k.box('plain', 0.03, 0.075, 0.135, 0x2a4450, [x, y, z], [u * 0.75, 0, 0]);
    }
    k.ball('plain', 0.105, 0xe8d890, [s * 0.15, 0.4, -0.1], [0.45, 1, 1], 10);
    k.ball('plain', 0.066, 0x0c1014, [s * 0.185, 0.4, -0.1], [0.4, 1, 1], 8);
    k.box('plain', 0.025, 0.03, 0.17, 0x20303a, [s * 0.075, 0.13, 0.05], [0.5, 0, 0]);
    k.add('plain', fin([[0.94, 0.02], [1.02, 0.16], [1.52, 0.1]]), FIN, [s * 0.32, 0, 0], [0, 0, -s * 0.12]); // prettier-ignore
  }
  const all = k.group();
  mergeStatic(all);
  return all.children[0].geometry;
}
