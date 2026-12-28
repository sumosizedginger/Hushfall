// BESIDE THE WAY (2026-12-27, the owner: "everything around the game now not just the path you take"): what stands on the walls and out on the water of the first five
// levels where nobody has to go. tools/dev/blank-walls.mjs finds the bare walls; the table below says what each of them gets, and no two levels lean on the same thing: the
// harbour has the wreck, the Customs House its blind arches, the market its nets, the cellars their ropes, the hill its roots and the garden in the bay. Drawn only: on a
// wall a body can reach nothing stands further out than a hand's breadth (PROUD); growth at the foot of it is stepped through (tests/beside.test.js).
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { bud, leafGeo, V2 } from './bloom.js';

export const PROUD = 0.24; // metres out of the wall, up to over a man's head
const STONE = 0x9a8f8c,
  MORTAR = 0x3a3340,
  IRON = 0x34363c,
  RUST = 0x7a4426,
  ROPE = 0xa88a5a,
  STEM = 0x5a3470,
  LEAF = [0.24, 0.42, 0.4],
  TEAL = 0x3fe0b0;
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();

/**
 * walls: [kind, the side of the open cell the wall is on, from cell, to cell, metres of it that are bare]; sea: [kind, x, z, y, yaw, size] in cells.
 * (the numbers come out of blank-walls.mjs)
 */
export const BESIDE = Object.freeze({
  C1E1M01: {
    walls: [
      ['arch', 'n', [14, 8], [16, 8], 3.4],
      ['root', 'w', [12, 19], [12, 25], 3.5],
      ['net', 'n', [4, 26], [11, 26], 3.4],
      ['arch', 'n', [43, 29], [46, 29], 3.2],
      ['root', 'e', [13, 3], [13, 7], 3.4],
      ['pipe', 'e', [32, 26], [32, 28], 3.4],
      ['net', 'n', [33, 29], [35, 29], 3.2],
      ['net', 's', [40, 12], [42, 12], 3.2],
      ['coils', 'n', [16, 4], [17, 4], 3.2],
    ],
    sea: [
      ['wreck', 27, 52, 0, 0.5, 1],
      ['buoy', 16, 38, 0, 0.3, 1],
      ['buoy', 34, 41, 0, 2, 0.9],
      ['lily', 21, 41, 0, 0, 1.3],
      ['lily', 25, 38, 0, 2, 0.9],
      ['lily', -8, 20, 0, 1, 1.2],
    ],
  },
  C1E1M02: {
    walls: [
      ['arch', 'w', [23, 33], [23, 41], 4.6],
      ['arch', 'w', [23, 45], [23, 47], 4.6],
      ['root', 'n', [23, 30], [26, 30], 4.3],
      ['arch', 'e', [47, 35], [47, 36], 7.5],
      ['root', 'e', [47, 47], [47, 48], 8],
      ['arch', 'n', [41, 29], [43, 29], 5],
      ['pipe', 'n', [48, 38], [49, 38], 5.8],
      ['arch', 'w', [34, 8], [34, 13], 3.6],
      ['arch', 'e', [36, 22], [36, 27], 3.6],
      ['pipe', 'n', [14, 38], [15, 38], 4.9],
      ['net', 's', [8, 48], [9, 48], 3.6],
      ['root', 's', [2, 46], [2, 46], 3.6], // (the iron stubs behind the player's back as he arrives)
      ['coils', 's', [3, 47], [3, 47], 3.6],
      ['net', 's', [4, 48], [4, 48], 3.6],
      ['root', 'w', [24, 14], [24, 16], 3.6],
    ],
    sea: [],
  },
  C1E1M03: {
    walls: [
      ['net', 's', [50, 13], [54, 13], 4],
      ['pipe', 'e', [49, 25], [49, 26], 3.7],
      ['arch', 'n', [52, 15], [53, 15], 9],
      ['root', 'w', [54, 22], [54, 23], 9.5],
      ['arch', 's', [52, 33], [53, 33], 9],
      ['net', 'e', [56, 7], [56, 9], 3.6],
      ['coils', 'w', [3, 23], [3, 27], 3.6],
      ['arch', 'n', [51, 27], [53, 27], 8],
      ['arch', 's', [51, 21], [53, 21], 8],
      ['root', 's', [18, 36], [19, 36], 3.6],
      ['net', 'e', [48, 42], [48, 45], 4],
    ],
    sea: [
      ['weir', 40, 58, 0, 0.4, 1],
      ['weir', 8, 57, 0, -0.3, 0.9],
      ['buoy', 30, 52, 0, 0, 1],
      ['lily', 33, 56, 0, 0, 1.4],
      ['lily', 47, 54, 0, 1, 1],
      ['lily', 60, 60, 0, 2, 1.5],
    ],
  },
  C1E1M04: {
    walls: [
      ['coils', 'w', [3, 19], [3, 23], 5],
      ['coils', 'n', [3, 14], [5, 14], 5],
      ['arch', 'n', [44, 12], [50, 12], 2.95],
      ['pipe', 'e', [50, 26], [50, 27], 5.8],
      ['root', 'e', [14, 17], [14, 18], 5],
      ['arch', 'e', [68, 23], [68, 24], 3.6],
      ['root', 'e', [68, 16], [68, 17], 3.6],
      ['pipe', 'w', [56, 23], [56, 24], 3.6],
      ['root', 's', [38, 10], [39, 10], 4.9],
    ],
    sea: [],
  },
  C1E1M05: {
    walls: [
      ['root', 'w', [5, 62], [5, 65], 3.5],
      ['arch', 'w', [5, 57], [5, 60], 3.5],
      ['pipe', 'e', [31, 24], [31, 26], 3.5],
      ['arch', 'w', [36, 18], [36, 22], 3.5],
      ['root', 's', [33, 17], [35, 17], 4.7],
      ['arch', 's', [45, 48], [49, 48], 3.5],
      ['root', 'n', [37, 50], [41, 50], 3.5],
      ['arch', 's', [10, 21], [13, 21], 3.5],
      ['pipe', 's', [38, 48], [39, 48], 3.5],
      ['net', 'e', [34, 22], [34, 23], 3.5],
    ],
    sea: [
      ['garden', 0, 84, 0, 0, 1],
      ['lily', 20, 78, 0, 1, 1.6],
      ['lily', 32, 82, 0, 2, 1.3],
      ['buoy', 24, 76, 0, 0, 1],
    ],
  },
});

/** where a stretch of wall is: the middle of its foot, the way it faces, how wide it is */
export function faceOf(map, [, side, [x0, z0], [x1, z1]]) {
  const S = map.cell,
    y = map.floor(x0, z0),
    mx = ((x0 + x1 + 1) / 2) * S,
    mz = ((z0 + z1 + 1) / 2) * S;
  if (side === 'n') return { at: [mx, y, z0 * S], turn: 0, w: (x1 - x0 + 1) * S };
  if (side === 's') return { at: [mx, y, (z0 + 1) * S], turn: Math.PI, w: (x1 - x0 + 1) * S };
  if (side === 'e') return { at: [(x0 + 1) * S, y, mz], turn: -Math.PI / 2, w: (z1 - z0 + 1) * S };
  return { at: [x0 * S, y, mz], turn: Math.PI / 2, w: (z1 - z0 + 1) * S };
}

/** a bud of theirs, shut, with a thread of light where it will part */
function knob(k, p, r, s, i) {
  const prof = V2([
    [0.02, -0.55],
    [0.17, -0.3],
    [0.2, 0],
    [0.13, 0.32],
    [0.02, 0.5],
  ]);
  for (const g of bud(prof, { n: 3, turn: i, pinch: 0.3, nu: 4, nv: 6 })) k.add('flesh', g, tint(0x8a4a9a, 1.1), p, r, [s, s, s]);
  k.ball('glow', 0.085 * s, tint(TEAL, 1), [p[0], p[1], p[2] + 0.15 * s], [0.62, 3, 0.7], 6, r);
}
const leaf = (k, p, r, s, shade = 1) =>
  k.add(
    'flesh',
    leafGeo(
      [
        [0, 0],
        [0.3, 0.16],
        [0.62, 0.1],
        [0.9, -0.12],
      ],
      0.15,
      { tint: LEAF, nu: 2, nv: 4 },
    ),
    LEAF.map((c) => c * 1.7 * shade),
    p,
    r,
    [s, s, s],
  );

const WALL = {
  /** it came up out of the ground at one spot and went over the wall like a hand: thick at the wrist, half in the wall, and it is not done */
  root(k, w, h, n) {
    const x0 = (chance(n, 1) - 0.5) * w * 0.5,
      arms = Math.max(4, Math.min(8, Math.round(w / 1.7))),
      in_ = (x) => Math.max(-w / 2 + 0.3, Math.min(w / 2 - 0.3, x)),
      bark = (t, k0 = 1) => tint(STEM, (0.55 + 0.75 * t + 0.16 * Math.sin(t * 60)) * k0);
    for (let i = 0; i < arms; i++) {
      const q = (i / (arms - 1)) * 2 - 1,
        x1 = in_(x0 * 0.5 + q * w * 0.5),
        top = h * (0.66 + 0.32 * chance(n, i + 3)) * (1 - 0.3 * q * q),
        r0 = 0.18 - 0.05 * Math.abs(q),
        pts = [0, 0.14, 0.32, 0.5, 0.7, 0.87, 1].map((t, j) => [
          in_(x0 + (x1 - x0) * t ** (1.25 - 0.5 * Math.abs(q)) + (j && j < 6 ? 0.75 * (chance(n + i * 3, j) - 0.5) : 0.09 * q)),
          -0.1 + (top + 0.1) * t ** (1 + 0.35 * Math.abs(q)),
          0,
        ]),
        end = pts.at(-1);
      k.tube(
        'flesh',
        pts,
        (t) => (r0 * (1 - t) ** 0.7 + 0.03) * (1 + 0.13 * Math.sin(t * 34 + i)),
        (t) => bark(t),
        18,
        7,
      );
      // threads that leave it and feel their way
      for (let j = 1; j < 6; j++) {
        const [px, py] = pts[j],
          s = chance(i + n, j * 3) < 0.5 ? -1 : 1,
          L = 0.5 + 0.7 * chance(j, i + n);
        k.tube(
          'flesh',
          [
            [px, py, 0],
            [in_(px + s * L * 0.4), py + L * 0.18, 0.03],
            [in_(px + s * L * 0.8), py + L * 0.55, 0.01],
            [in_(px + s * L * 0.7), Math.min(h, py + L * 0.95), 0.02],
          ],
          (t) => 0.05 * (1 - t) + 0.008,
          (t) => bark(t, 1.2),
          7,
          4,
        );
        const low = py < 2.5;
        leaf(k, [px, py, 0.02], [-1.15, s * 1.35, 0], (low ? 0.12 : 0.5) + 0.12 * chance(j, i), 0.8 + 0.5 * chance(n, j * i));
      }
      // where it stops there is a bud, and its two small ones
      if (end[1] < 2.55) continue;
      knob(k, [end[0], end[1] + 0.15, 0.13], [0.12, 0, -0.35 * q], 1 + 0.35 * chance(i, n), i);
      if (i % 2) knob(k, [in_(end[0] + 0.26), end[1] - 0.32, 0.12], [0.1, 0, -0.7], 0.6, i + 1);
      else knob(k, [in_(end[0] - 0.26), end[1] - 0.38, 0.12], [0.1, 0, 0.7], 0.55, i + 2);
    }
    for (let i = 0; i < 9; i++)
      leaf(k, [in_(x0 + 0.55 * (chance(i, 3) - 0.5)), 0.02, 0.06], [-0.2, i * 0.36 - 1.45, 0], 0.4 + 0.45 * chance(i, n), 0.65 + 0.4 * chance(n, i));
  },
  /** arches somebody walled up: stone round them, a sill, bricks that never matched */
  arch(k, w, h, n) {
    const bays = Math.max(1, Math.round(w / 4)),
      W = Math.min(2.1, (w / bays) * 0.62),
      foot = h > 5 ? 2.6 : 0.7,
      up = Math.min(h - foot - W / 2 - 0.35, 3.1);
    for (let b = 0; b < bays; b++) {
      const x = ((b + 0.5) / bays - 0.5) * w,
        R = W / 2,
        spring = foot + up;
      k.box('plain', W, up, 0.05, tint(MORTAR, 0.62), [x, foot + up / 2, 0.02]);
      k.add('plain', new THREE.CircleGeometry(R, 12, 0, Math.PI), tint(MORTAR, 0.56), [x, spring, 0.045]);
      for (let i = 0; i < 16; i++) {
        const bx = (chance(n + b, i) - 0.5) * (W - 0.5),
          by = foot + 0.15 + Math.floor(chance(i, b + n) * (up / 0.17)) * 0.17;
        k.box('plain', 0.34, 0.13, 0.03, tint([0x6a4a48, 0x54424e, 0x7a5a4c][i % 3], 0.75 + 0.4 * chance(i, 7)), [x + bx, by, 0.05]);
      }
      for (const s of [-1, 1])
        for (let i = 0, q = Math.floor(up / 0.42); i < q; i++)
          k.box('plain', i % 2 ? 0.2 : 0.3, up / q - 0.02, 0.13, tint(STONE, 0.72 + 0.2 * chance(i, b * 2 + s)), [
            x + s * (R + (i % 2 ? 0.08 : 0.12)),
            foot + ((i + 0.5) * up) / q,
            0.065,
          ]);
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) / 9) * Math.PI;
        k.box(
          'plain',
          0.3,
          ((R + 0.13) * Math.PI) / 9 - 0.02,
          i === 4 ? 0.2 : 0.14,
          tint(STONE, (i === 4 ? 1 : 0.74) + 0.16 * chance(i, b)),
          [x + Math.cos(a) * (R + 0.13), spring + Math.sin(a) * (R + 0.13), 0.07],
          [0, 0, a],
        );
      }
      k.box('plain', W + 0.7, 0.14, 0.22, tint(STONE, 0.95), [x, foot - 0.07, 0.11]);
    }
    // the ends of the rods that hold the wall together
    for (let b = 1; b < bays; b++)
      for (const a of [0.785, -0.785])
        k.box('plain', 0.66, 0.09, 0.05, tint(RUST, 0.8), [(b / bays - 0.5) * w, Math.min(h - 0.5, foot + up * 0.8), 0.03], [0, 0, a]);
  },
  /** the rain off the roof, and where it has been missing the pipe */
  pipe(k, w, h, n) {
    const x = (chance(n, 2) - 0.5) * w * 0.4;
    k.tube(
      'plain',
      [
        [x, h - 0.42, 0.11],
        [x, h * 0.5, 0.11],
        [x, 0.34, 0.11],
        [x, 0.16, 0.17],
      ],
      0.07,
      tint(IRON, 1.1),
      8,
      7,
    );
    k.box('plain', 0.42, 0.3, 0.22, tint(IRON, 1.25), [x, h - 0.3, 0.11]);
    k.box('plain', 0.5, 0.06, 0.23, tint(IRON, 1.5), [x, h - 0.14, 0.115]);
    for (let y = 0.7; y < h - 0.6; y += 1.25) k.box('plain', 0.3, 0.07, 0.17, tint(RUST, 0.9), [x, y, 0.09]);
    k.sheet(
      'plain',
      3,
      8,
      (u, v) => [x + 0.1 + (u - 0.2) * (0.25 + 0.5 * v), h * 0.72 * (1 - v) + 0.02, 0.006],
      (u, v) => tint(0x2a2836, 1.1 - 0.3 * v),
    ); // where the joint leaks
    for (let i = 0; i < 5; i++) leaf(k, [x + 0.1 * i - 0.2, 0.02, 0.06], [-0.35, i * 0.6 - 1.2, 0], 0.4 + 0.2 * chance(n, i), 1.1);
  },
  /** a net hung up to dry from a rail, with its corks */
  net(k, w, h, n) {
    const m = Math.max(1, Math.round(w / 5));
    for (let b = 0; b < m; b++) {
      const W = Math.min(4, (w / m) * 0.8),
        x = ((b + 0.5) / m - 0.5) * w,
        top = Math.min(h - 0.25, 3.1),
        drop = top - 0.35,
        P = (u, v) => [
          x + (u - 0.5) * W * (1 - 0.14 * v),
          top - drop * v * (0.72 + 0.28 * Math.cos((u - 0.3 - 0.4 * chance(b, n)) * 5)) - 0.1 * Math.abs(Math.sin(u * 9.4)) * (1 - v),
          0.07 + 0.06 * Math.sin(u * 12 + v * 4),
        ];
      k.box('wood', W + 0.5, 0.1, 0.1, [0.8, 0.7, 0.62], [x, top + 0.04, 0.07]);
      const nu = Math.round(W * 3.2),
        nv = 9,
        cord = tint(b % 2 ? 0x4f7f78 : 0xa07a4a, 1.15);
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) for (const s of [0, 1]) k.bar('plain', P((i + s) / nu, j / nv), P((i + 1 - s) / nu, (j + 1) / nv), 0.014, cord);
      for (let i = 0; i <= nu; i += 2) k.ball('plain', 0.075, tint(i % 4 ? 0xd8a860 : 0xc84a30, 1), P(i / nu, 1), [1.3, 1, 0.9], 6);
    }
  },
  /** a rail of pegs, and on every peg a coil: rope by the fathom */
  coils(k, w, h, n) {
    const y = Math.min(h - 0.5, 2.5),
      m = Math.floor(w / 0.95);
    k.box('wood', w - 0.4, 0.16, 0.06, [0.75, 0.62, 0.52], [0, y + 0.1, 0.03]);
    for (let i = 0; i < m; i++) {
      if (chance(i, n) < 0.16) continue;
      const x = ((i + 0.5) / m - 0.5) * (w - 0.5),
        r = 0.24 + 0.1 * chance(n, i),
        c = tint([ROPE, 0x8a6a48, 0x6a7a74][Math.floor(chance(i, n + 4) * 3)], 1.05);
      k.box('wood', 0.06, 0.06, 0.2, [0.6, 0.5, 0.42], [x, y + 0.1, 0.11]);
      for (let j = 0; j < 3; j++)
        k.add(
          'plain',
          new THREE.TorusGeometry(r - 0.03 * j, 0.035, 5, 14),
          c.map((v) => v * (1 - 0.13 * j)),
          [x + 0.02 * j, y + 0.1 - (r - 0.03 * j) * 1.5, 0.05 + 0.055 * j],
          [0, 0, 0],
          [0.8, 1.5, 1],
        );
      k.tube(
        'plain',
        [
          [x + r * 0.5, y - r, 0.1],
          [x + r * 0.7, y - r * 3, 0.09],
          [x + r * 0.55, y - r * 4.2, 0.08],
        ],
        0.022,
        c,
        5,
        5,
      );
    }
  },
};

const SEA = {
  /** a coaster that did not get out: they have her by the keel, and she has been hanging there since */
  wreck(k) {
    const hull = (u, v) => {
      const x = (u - 0.5) * 24,
        beam = 3.4 * Math.sqrt(Math.max(0, 1 - Math.abs(u * 2 - 1) ** 3.2)),
        a = (v - 0.5) * Math.PI;
      return [x, -3.4 * Math.cos(a) ** 0.6 + 1.6 * (u * 2 - 1) ** 4 + 1.2, Math.sin(a) * beam];
    };
    const paint = (u, v) => tint(Math.abs(v - 0.5) > 0.36 ? 0x2a2c3c : 0x8a3a2c, 0.8 + 0.35 * chance(Math.round(u * 24), Math.round(v * 12)));
    const lean = [0.32, 0, 0.3];
    const base = k.at.clone(),
      tilt = new THREE.Matrix4().compose(
        new THREE.Vector3(0, 6.2, 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...lean)),
        new THREE.Vector3(1, 1, 1),
      );
    k.at = base.clone().multiply(tilt);
    k.sheet('plain', 24, 12, hull, paint);
    k.sheet(
      'plain',
      24,
      2,
      (u, v) => [(u - 0.5) * 23.6, 0.9 + 1.6 * (u * 2 - 1) ** 4, (v - 0.5) * 6.6 * Math.sqrt(Math.max(0, 1 - Math.abs(u * 2 - 1) ** 3.2))],
      tint(0x7a6250, 0.8),
    );
    k.box('plain', 6, 2.4, 3.6, tint(0xd8c8a8, 0.85), [-4, 2.1, 0]);
    k.box('plain', 4, 1.6, 3, tint(0xd8c8a8, 0.95), [-3.6, 4.1, 0]);
    for (const x of [-6, -4.6, -3.2, -1.8]) for (const s of [-1, 1]) k.box('plain', 0.7, 0.8, 0.06, tint(0x14121c, 1), [x, 2.3, s * 1.83]);
    k.add('plain', new THREE.CylinderGeometry(0.85, 0.95, 4.2, 10), tint(0x2c2632, 1), [0.4, 3.4, 0], [0, 0, -0.35]);
    k.add('plain', new THREE.CylinderGeometry(0.88, 0.9, 0.8, 10), tint(0xc84a30, 1), [0.8, 4.5, 0], [0, 0, -0.35]);
    k.bar('plain', [7, 1, 0], [6.2, 9, 0.3], 0.2, tint(IRON, 1.1));
    k.bar('plain', [6.6, 5, 0], [2.6, 6.8, 1.4], 0.14, tint(IRON, 1.1));
    k.at = base;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.3,
        s = i % 2 ? 1 : -1,
        x = -9.5 + i * 3.1,
        y = 6.2 + x * 0.3;
      k.tube(
        'flesh',
        [
          [x + 2.5 * Math.cos(a), -1, s * 6.5],
          [x + 1.2, 2.2, s * 5.2],
          [x + 0.4, y - 1.6, s * 4],
          [x, y + 1.6, s * 2.6],
          [x - 0.7, y + 3.4, -s * 0.6],
          [x - 1.5, y + 1.8, -s * 2.9],
        ],
        (t) => 0.75 * (1 - 0.8 * t) + 0.07,
        (t) => tint(STEM, 0.7 + 0.7 * t),
        16,
        7,
      );
      knob(k, [x - 0.4, y + 3.7, 0], [0.2, a, 0.3 * s], 2.2 + 0.8 * chance(i, 5), i);
      for (let j = 0; j < 3; j++) leaf(k, [x + 0.6, y - 1 + j, s * (3.8 - j * 0.5)], [-0.3, a + j * 2, 0], 2.4, 0.9);
    }
  },
  buoy(k) {
    k.add('plain', new THREE.CylinderGeometry(0.75, 1, 0.9, 10), tint(0xc84a30, 0.95), [0, 0.15, 0], [0.1, 0, 0.14]);
    for (let i = 0; i < 4; i++)
      k.bar(
        'plain',
        [0.55 * Math.cos(i * 1.57), 0.5, 0.55 * Math.sin(i * 1.57)],
        [-0.3 + 0.12 * Math.cos(i * 1.57), 2.4, 0.2 + 0.12 * Math.sin(i * 1.57)],
        0.07,
        tint(RUST, 1),
      );
    k.ball('glow', 0.17, tint(0xff7a3a, 1.2), [-0.3, 2.6, 0.2]);
    k.tube(
      'flesh',
      [
        [0.9, -0.3, 0.4],
        [0.7, 0.6, 0.6],
        [0.1, 1.2, 0.6],
        [-0.4, 1.9, 0.3],
      ],
      (t) => 0.12 - 0.08 * t,
      tint(STEM, 1.1),
      8,
      5,
    );
  },
  /** what they grow on open water: pads as wide as a cart, and one of them is flowering */
  lily(k, n) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + n,
        d = i ? 1.5 + 0.75 * i : 0,
        r = 1.7 - 0.17 * i,
        [x, z] = [d * Math.cos(a), d * Math.sin(a)];
      k.sheet(
        'flesh',
        14,
        2,
        (u, v) => {
          const b = 0.25 + u * 5.8,
            q = v * r * (1 + 0.05 * Math.sin(b * 7));
          return [x + q * Math.cos(b + a), 0.1 + 0.18 * v ** 6, z + q * Math.sin(b + a)];
        },
        (u, v) => LEAF.map((c) => c * (1.1 + 1.2 * v)),
      );
    }
    for (let i = 0; i < 9; i++)
      k.add(
        'flesh',
        leafGeo(
          [
            [0, 0],
            [0.35, 0.3],
            [0.7, 0.75],
            [0.8, 1.1],
          ],
          0.26,
          { nu: 2, nv: 5 },
        ),
        tint(0xc86a9a, 1.1 + 0.3 * (i % 2)),
        [0, 0.12, 0],
        [i % 2 ? 0 : 0.35, i * 0.698, 0],
        [1.2, 1.2, 1.2],
      );
    k.ball('glow', 0.26, tint(TEAL, 1), [0, 0.5, 0], [1, 1.5, 1]);
  },
  /** stakes with a net between them, as the market sets them; nobody has emptied it */
  weir(k, n) {
    const at = (i) => [i * 2.6 - 13, Math.sin(i * 0.55) * 4];
    for (let i = 0; i < 11; i++) {
      const [x, z] = at(i);
      k.bar('wood', [x, -1, z], [x + 0.3 * (chance(i, n) - 0.5), 2.3 + 0.8 * chance(n, i), z + 0.2], 0.17, [0.6, 0.5, 0.45]);
      if (i === 10) break;
      const [a, b] = at(i + 1);
      for (let j = 0; j < 4; j++)
        k.tube(
          'plain',
          [
            [x, 2 - j * 0.5, z],
            [(x + a) / 2, 1.55 - j * 0.5, (z + b) / 2 + 0.2],
            [a, 2 - j * 0.5, b],
          ],
          0.03,
          tint(ROPE, 0.8),
          5,
          4,
        );
      if (i % 3 === 1) knob(k, [(x + a) / 2, 1.2, (z + b) / 2 + 0.3], [0.2, i, 0.3], 1.6, i);
    }
  },
  /** what you only see from the hill: they have planted the bay, in rings */
  garden(k) {
    const own = k.at.clone();
    for (let ring = 0; ring < 4; ring++)
      for (let i = 0, m = ring ? 5 * ring : 1; i < m; i++) {
        const a = (i / m) * Math.PI * 2 + ring * 0.35,
          d = ring * 8.5,
          s = 2 - 0.22 * ring;
        k.at = own.clone().multiply(new THREE.Matrix4().makeTranslation(d * Math.cos(a), 0, d * Math.sin(a)).scale(new THREE.Vector3(s, s, s)));
        if ((i + ring) % 2 === 0) SEA.lily(k, i + ring);
        else knob(k, [0, 0.9, 0], [0, a, 0.1], 2, i);
      }
    k.at = own;
  },
};

/** everything beside the way of this map, or null */
export function makeBeside(map, tex, sea = -0.55) {
  const B = BESIDE[map.id];
  if (!B) return null;
  const k = new Kit(tex),
    S = map.cell;
  B.walls.forEach((r, i) => {
    const f = faceOf(map, r);
    k.place(f.at, [0, f.turn, 0]);
    WALL[r[0]](k, f.w, r[4], i * 7 + r[2][0]);
  });
  B.sea.forEach(([kind, x, z, y, yaw, s], i) => {
    k.place([x * S, sea + 0.2 + y, z * S], [0, yaw, 0], s);
    SEA[kind](k, i);
  });
  const g = k.group();
  g.traverse((o) => (o.userData.dressing = true));
  return g;
}
