// HER LISTENING POST (Signal House, level 7). The owner, 2026-12-30: "This looks like a painted mural, not like someone at the glass. And your radio is laughable." It had
// been a lit sheet with black paper on it. Now the wall between the hall and her room, two metres of it, is really open to the eye (holes.js): an alcove with a desk under
// the glass, the week's papers pinned up, her set, and behind it her own room as it is. Who stands in it: operator.js. Drawn only; to the simulation it is wall.
// Its own space: the world's metres, the glass looks south (+z), her room lies north of it.
import * as THREE from 'three';
import { chance } from './props_quay.js';

/** the alcove (x, z, its ceiling), the glass (its middle, width, sill, height, how much of that is arch), the desk's top, where she stands */
export const POST = Object.freeze({
  x: [32.12, 37.9],
  z: [32.02, 33.96],
  top: 3.34,
  glass: { x: 35, z: 34.02, w: 4.4, sill: 0.95, h: 2.3, arch: 0.5 },
  desk: 0.93,
  her: [34.62, 0, 33.43],
  lamp: [34.32, 2.5, 33.62],
});
/** the openings in the wall's two faces, for the works table (holes.js) */
export const THROUGH = Object.freeze([
  ...[16, 17, 18].map((x) => ({ at: [x, 16], n: [0, 1], x: [32.8, 37.2], y: [0.95, 3.25] })),
  ...[17, 18].map((x) => ({ at: [x, 16], n: [0, -1], x: [34, 37.9], y: [0, 3.2] })),
]);

const BRASS = 0xd6a446,
  WORN = 0x8a6430,
  IRON = 0x34363c,
  EBONITE = 0x1c1a20,
  PAPER = 0xe8dcb8,
  WALNUT = [0.62, 0.36, 0.22],
  lit = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
const lathe = (k, m, prof, c, at, rot, n = 22) =>
  k.add(
    m,
    new THREE.LatheGeometry(
      prof.map(([r, y]) => new THREE.Vector2(r, y)),
      n,
    ),
    c,
    at,
    rot,
  );
const disc = (k, m, r, h, c, at, rot = [Math.PI / 2, 0, 0], n = 24) => k.add(m, new THREE.CylinderGeometry(r, r, h, n), c, at, rot);
const ring = (k, r, t, c, at, rot = [0, 0, 0], n = 28) => k.add('plain', new THREE.TorusGeometry(r, t, 7, n), c, at, rot);

/** a knob: a skirt of brass, a ribbed grip, a white line that says where it stands */
function knob(k, r, [x, y, z], turn) {
  disc(k, 'plain', r * 1.35, 0.012, BRASS, [x, y, z]);
  disc(k, 'plain', r, 0.05, EBONITE, [x, y, z + 0.03]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.box('plain', r * 0.2, r * 0.2, 0.046, 0x2c2a32, [x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.03], [0, 0, a]);
  }
  k.box('plain', r * 0.13, r * 0.8, 0.004, 0xf0e8d0, [x + Math.sin(turn) * r * 0.45, y + Math.cos(turn) * r * 0.45, z + 0.057], [0, 0, -turn]);
}
/** a meter with a lamp behind its face */
function meter(k, r, [x, y, z], turn) {
  disc(k, 'plain', r * 1.16, 0.03, BRASS, [x, y, z]);
  ring(k, r * 1.06, 0.009, 0xf0c870, [x, y, z + 0.018]);
  disc(k, 'glow', r, 0.01, (px, py, pz) => lit(0xffd890, 0.62 + 0.5 * Math.max(0, 1 - Math.hypot(px, pz) / r)), [x, y, z + 0.014]);
  for (let i = 0; i < 9; i++) {
    const a = -1.05 + (i / 8) * 2.1,
      l = i % 4 ? 0.12 : 0.22;
    k.box(
      'plain',
      r * 0.05,
      r * l,
      0.003,
      i > 6 ? 0xb02a1c : 0x2a1c18,
      [x + Math.sin(a) * r * 0.76, y - r * 0.18 + Math.cos(a) * r * 0.86, z + 0.021],
      [0, 0, -a],
    );
  }
  k.bar('plain', [x, y - r * 0.32, z + 0.025], [x + Math.sin(turn) * r * 0.8, y - r * 0.32 + Math.cos(turn) * r * 0.95, z + 0.025], 0.006, 0x1a1012);
  disc(k, 'plain', r * 0.13, 0.008, BRASS, [x, y - r * 0.32, z + 0.027]);
}
/** a valve in its socket: a brass foot, a glass bulb with a silvered crown, the plate inside it, the filament */
function valve(k, [x, y, z], s = 1) {
  lathe(k, 'plain', [[0.0, 0], [0.036, 0], [0.036, 0.05], [0.03, 0.056], [0, 0.056]].map((p) => p.map((q) => q * s)), BRASS, [x, y, z]); // prettier-ignore
  lathe(
    k,
    'glow',
    [[0.026, 0.056], [0.047, 0.09], [0.053, 0.13], [0.044, 0.172], [0.022, 0.196], [0.008, 0.212], [0, 0.214]].map((p) => p.map((q) => q * s)), // prettier-ignore
    (px, py) => {
      const h = py / (0.214 * s);
      return h > 0.8 ? lit(0x9aa4b0, 0.7) : lit(0xff9a34, 0.35 + 1.25 * Math.exp(-(((h - 0.52) / 0.16) ** 2)));
    },
    [x, y, z],
    [0, 0, 0],
    16,
  );
  for (const a of [0.4, 2.5, 4.6])
    k.bar(
      'plain',
      [x + Math.cos(a) * 0.05 * s, y + 0.08 * s, z + Math.sin(a) * 0.05 * s],
      [x + Math.cos(a) * 0.05 * s, y + 0.165 * s, z + Math.sin(a) * 0.05 * s],
      0.007 * s,
      0x3a2620,
    );
}
/** a honeycomb coil: cotton-covered wire wound over and under, on edge */
function coil(k, r, at, rot) {
  for (let i = 0; i < 4; i++) k.add('plain', new THREE.TorusGeometry(r - i * 0.013, 0.0095, 6, 30), i % 2 ? 0x3f7a52 : 0x5b9a6a, at, rot);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    k.add(
      'plain',
      new THREE.BoxGeometry(0.075, 0.012, 0.036).applyMatrix4(
        new THREE.Matrix4().makeRotationZ(a + 0.5).setPosition(Math.cos(a) * (r - 0.02), Math.sin(a) * (r - 0.02), 0),
      ),
      0x8ab88a,
      at,
      rot,
    );
  }
}
/** the shape of a case with round shoulders, `w` x `h`, its foot at 0 */
function shoulders(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - r);
  s.absarc(w / 2 - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w / 2 + r, h);
  s.absarc(-w / 2 + r, h - r, r, Math.PI / 2, Math.PI, false);
  return s;
}
const slab = (shape, d) =>
  new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 });

/**
 * the set she talks through: a walnut case with round shoulders, a panel of black ebonite with a lit scale like a rising moon, two meters, knobs, five valves along its
 * back, two coils that swing toward one another, and a horn. Its foot at 0, it looks toward +z; about 1 m wide, 1.5 m high with the horn
 */
export function wireless(k) {
  const W = 1.04,
    H = 0.74,
    D = 0.32,
    grain = (x, y, z) => WALNUT.map((c) => c * (0.82 + 0.16 * Math.sin(y * 74 + 5 * Math.sin(x * 5 + z * 3)) + 0.1 * Math.sin(y * 171 + x * 11)));
  k.add('plain', slab(shoulders(W, H, 0.17), D - 0.03), grain, [0, 0.03, -D / 2]);
  k.box('plain', W + 0.08, 0.05, D + 0.08, [0.36, 0.2, 0.12], [0, 0.025, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.ball('plain', 0.03, WORN, [x * 0.46, -0.004, z * 0.14], [1, 0.6, 1], 10); // prettier-ignore
  const F = D / 2 + 0.004;
  k.add('plain', slab(shoulders(W - 0.13, H - 0.12, 0.125), 0.004), BRASS, [0, 0.09, F - 0.004]);
  k.add('plain', slab(shoulders(W - 0.17, H - 0.16, 0.105), 0.006), (x, y) => lit(EBONITE, 0.85 + 0.35 * Math.max(0, Math.sin(x * 3 + y * 4))), [0, 0.11, F]);
  // the scale: half a moon, lit from behind, marked round its edge, a red needle over it
  const c = [0, 0.4, F + 0.026],
    moon = new THREE.Shape();
  moon.absarc(0, 0, 0.23, 0, Math.PI, false);
  moon.lineTo(0.23, 0);
  k.add('glow', new THREE.ShapeGeometry(moon, 26), (x, y) => lit(0xffc462, 0.5 + 0.75 * Math.exp(-(((x - 0.04) ** 2 + (y - 0.09) ** 2) / 0.018))), c);
  k.add('plain', new THREE.TorusGeometry(0.236, 0.013, 7, 30, Math.PI), 0xf0c870, c);
  k.bar('plain', [-0.247, 0.4, c[2]], [0.247, 0.4, c[2]], 0.022, 0xf0c870);
  for (let i = 1; i < 24; i++) {
    const a = (i / 24) * Math.PI,
      l = i % 4 ? 0.022 : 0.046;
    k.box('plain', 0.005, l, 0.003, 0x2a1410, [Math.cos(a) * (0.216 - l / 2), 0.4 + Math.sin(a) * (0.216 - l / 2), c[2] + 0.004], [0, 0, a - Math.PI / 2]);
  }
  for (const [r, a0] of [[0.142, 0.35], [0.1, 0.5]]) k.add('plain', new THREE.TorusGeometry(r, 0.0024, 4, 24, Math.PI - a0 * 2), 0x5a2a18, c, [0, 0, a0]); // prettier-ignore
  k.bar('plain', [0, 0.405, c[2] + 0.01], [0.085, 0.585, c[2] + 0.01], 0.008, 0xd02a1a);
  disc(k, 'plain', 0.024, 0.024, BRASS, [0, 0.405, c[2] + 0.008]);
  meter(k, 0.072, [-0.35, 0.5, F + 0.02], 0.35);
  meter(k, 0.072, [0.35, 0.5, F + 0.02], -0.5);
  knob(k, 0.07, [0, 0.235, F + 0.016], 0.7);
  knob(k, 0.045, [-0.2, 0.225, F + 0.016], -0.9);
  knob(k, 0.045, [0.2, 0.225, F + 0.016], 1.6);
  for (const x of [-0.36, 0.36]) {
    knob(k, 0.028, [x, 0.31, F + 0.016], x * 5);
    disc(k, 'plain', 0.017, 0.02, BRASS, [x, 0.2, F + 0.02]);
    k.bar('plain', [x, 0.2, F + 0.03], [x, 0.225, F + 0.075], 0.013, 0xf0e8d0); // (a switch with a china tip)
  }
  k.box('plain', 0.2, 0.034, 0.006, BRASS, [0, 0.142, F + 0.018]);
  for (let i = 0; i < 7; i++) k.box('plain', 0.012, 0.016, 0.003, 0x3a2414, [-0.072 + i * 0.024, 0.142, F + 0.023]);
  for (const x of [-0.42, 0.42]) for (const y of [0.135, 0.6]) k.ball('plain', 0.011, 0xf0c870, [x, y, F + 0.016], [1, 1, 0.5], 8); // prettier-ignore
  // on top: the valves in a row, the coils on their arms
  for (let i = 0; i < 5; i++) valve(k, [-0.38 + i * 0.125, H + 0.045 - (i === 0 ? 0.025 : 0), -0.05 + 0.02 * (i % 2)], i === 2 ? 1.25 : 1.02);
  coil(k, 0.1, [0.2, H + 0.19, 0.05], [0, 0.5, 0]);
  coil(k, 0.085, [0.28, H + 0.175, -0.05], [0, 0.95, 0]);
  for (const x of [0.2, 0.28]) k.bar('plain', [x, H + 0.03, x > 0.25 ? -0.05 : 0.05], [x, H + 0.09, x > 0.25 ? -0.05 : 0.05], 0.018, BRASS);
  // the horn: up out of the case's shoulder, over, and open toward whoever listens
  const neck = [[0.42, H - 0.05, -0.05], [0.43, H + 0.24, -0.09], [0.41, H + 0.47, -0.08], [0.35, H + 0.62, 0.05], [0.26, H + 0.67, 0.25]]; // prettier-ignore
  k.tube(
    'plain',
    neck,
    (t) => 0.03 + 0.035 * t + 0.155 * Math.max(0, (t - 0.62) / 0.38) ** 2.3,
    (t) => (t > 0.93 ? lit(0xf0c870, 1) : t < 0.06 ? lit(WORN, 1) : [0.13 + 0.16 * t, 0.075 + 0.08 * t, 0.06 + 0.035 * t]),
    26,
    22,
  );
  // cotton-covered wires from the back to the wall
  for (let i = 0; i < 4; i++)
    k.tube(
      'plain',
      [
        [-0.3 + i * 0.16, 0.24, -D / 2],
        [-0.34 + i * 0.18, 0.12, -D / 2 - 0.1],
        [-0.42 + i * 0.22, 0.004, -D / 2 - 0.12],
      ],
      0.008,
      [0x8a2a20, 0x2a5a3a, 0x20202c, 0xb08a40][i],
      10,
      5,
    );
}

/** the key she sends with: a brass lever on a slab of slate, its black button */
export function morse(k) {
  k.box('plain', 0.2, 0.024, 0.11, 0x3a3c48, [0, 0.012, 0]);
  for (const z of [-0.022, 0.022]) lathe(k, 'plain', [[0, 0], [0.013, 0], [0.011, 0.045], [0.006, 0.055], [0, 0.056]], BRASS, [-0.02, 0.024, z], [0, 0, 0], 12); // prettier-ignore
  k.bar('plain', [-0.09, 0.056, 0], [0.085, 0.066, 0], 0.013, 0xf0c870);
  for (const x of [-0.075, 0.03]) disc(k, 'plain', 0.012, 0.03, BRASS, [x, 0.038, 0], [0, 0, 0], 12);
  lathe(k, 'plain', [[0, 0], [0.012, 0], [0.012, 0.014], [0.031, 0.02], [0.033, 0.029], [0.02, 0.036], [0, 0.037]], EBONITE, [0.085, 0.062, 0], [0, 0, 0], 16); // prettier-ignore
}
/** a microphone on a stalk: a ring, the capsule hung in it on four springs */
export function mike(k) {
  lathe(k, 'plain', [[0, 0], [0.075, 0], [0.075, 0.014], [0.05, 0.026], [0.016, 0.034], [0.012, 0.2], [0.018, 0.215], [0, 0.22]], BRASS, [0, 0, 0]); // prettier-ignore
  ring(k, 0.068, 0.008, 0xf0c870, [0, 0.288, 0]);
  disc(k, 'plain', 0.039, 0.036, 0x30303a, [0, 0.288, 0]);
  for (let i = 0; i < 5; i++) k.box('plain', 0.066 - Math.abs(i - 2) * 0.012, 0.005, 0.004, 0xa0a4ac, [0, 0.264 + i * 0.012, 0.021]);
  for (const a of [0.8, 2.35, 3.95, 5.5])
    k.bar('plain', [Math.cos(a) * 0.036, 0.288 + Math.sin(a) * 0.036, 0], [Math.cos(a) * 0.065, 0.288 + Math.sin(a) * 0.065, 0], 0.005, 0xc0c4cc);
}
/** the lamp over her: a green shade on a cord, white inside */
export function lamp(k, [x, y, z], top = +POST.top) {
  k.tube('plain', [[x, top, z], [x + 0.01, (top + y) / 2, z], [x, y + 0.14, z]], 0.008, 0x2a2024, 6, 5); // prettier-ignore
  lathe(k, 'plain', [[0.018, 0.15], [0.035, 0.12], [0.06, 0.1], [0.14, 0.055], [0.2, 0]], 0x2c7a54, [x, y, z]); // prettier-ignore
  lathe(k, 'glow', [[0.195, 0.001], [0.135, 0.05], [0.055, 0.092], [0, 0.1]], (px, py) => lit(0xffdca0, 0.7 + 5 * py), [x, y, z]); // prettier-ignore
  k.ball('glow', 0.034, [2.2, 1.7, 1], [x, y + 0.03, z], [1, 1.2, 1], 12);
}

/** her tea, going cold: the pot and a cup */
export function tea(k) {
  lathe(
    k,
    'plain',
    [
      [0, 0],
      [0.095, 0],
      [0.13, 0.045],
      [0.125, 0.1],
      [0.075, 0.15],
      [0.045, 0.158],
      [0, 0.16],
    ],
    (x, y) => lit(0x9a4a30, 0.75 + 3 * y),
    [0, 0, 0],
  );
  k.ball('plain', 0.018, EBONITE, [0, 0.172, 0], [1, 1, 1], 8);
  k.tube('plain', [[0.11, 0.05, 0], [0.18, 0.08, 0], [0.21, 0.145, 0]], (t) => 0.024 - 0.01 * t, 0x9a4a30, 8, 8); // prettier-ignore
  k.add('plain', new THREE.TorusGeometry(0.1, 0.009, 6, 18, Math.PI), IRON, [0, 0.13, 0]);
  lathe(
    k,
    'plain',
    [
      [0, 0.004],
      [0.026, 0.004],
      [0.036, 0.02],
      [0.04, 0.085],
      [0.036, 0.085],
      [0.03, 0.02],
      [0, 0.016],
    ],
    0xe8e0cc,
    [0.32, 0, 0.03],
    [0, 0, 0],
    16,
  );
  k.add('plain', new THREE.TorusGeometry(0.022, 0.006, 6, 12), 0xe8e0cc, [0.365, 0.045, 0.03]);
  disc(k, 'plain', 0.035, 0.004, 0x5a2c16, [0.32, 0.068, 0.03], [0, 0, 0], 14);
}

/** everything that stands still in the alcove, and the frame of the glass on the hall's side */
export function listeningPost(k) {
  const {
      x: [x0, x1],
      z: [z0, z1],
      top,
      glass: G,
      desk,
    } = POST,
    mid = (x0 + x1) / 2,
    board = (i, q) => {
      const v = 0.85 + 0.25 * chance(i, q);
      return [v * 1.12, v * 0.86, v * 0.62];
    };
  k.place();
  // floor, ceiling, the two ends, and the piece of wall behind the left third (her room has a corner there)
  for (let i = 0; i < 8; i++) k.box('wood', x1 - x0 + 0.1, 0.03, 0.235, [0.46 + 0.1 * chance(i, 1), 0.34, 0.24], [mid, 0.012, z0 + 0.1 + i * 0.245]);
  for (let i = 0; i < 8; i++) k.box('wood', x1 - x0 + 0.1, 0.03, 0.235, board(i, 2), [mid, top + 0.015, z0 + 0.1 + i * 0.245]);
  for (const [x, q] of [[x0, 3], [x1, 4]]) for (let i = 0; i < 9; i++) k.box('wood', 0.04, top, 0.208, board(i, q), [x, top / 2, z0 + 0.1 + i * 0.214]); // prettier-ignore
  for (let i = 0; i < 9; i++) k.box('wood', 0.2, top, 0.05, board(i, 5), [x0 + 0.1 + i * 0.21, top / 2, z0 + 0.04]);
  k.box('wood', 0.12, top, 0.16, [0.5, 0.34, 0.22], [34.04, top / 2, z0 + 0.06]);
  k.box('wood', x1 - 34, 0.18, 0.14, [0.5, 0.34, 0.22], [(34 + x1) / 2, 3.16, z0 + 0.05]);
  k.box('wood', x1 - x0, 0.1, 0.03, [0.42, 0.28, 0.2], [mid, 0.07, z1 - 0.03]);
  // the inside of the wall the glass sits in: under it, beside it, and over its arch
  const arch = (x) => G.sill + G.h - G.arch + G.arch * Math.sqrt(Math.max(0, 1 - ((x - G.x) / (G.w / 2)) ** 2)),
    shade = (u, v) => [0.25 + 0.02 * Math.sin(v * 40), 0.17, 0.11];
  for (const z of [z1, G.z + 0.02])
    k.sheet(
      'plain',
      40,
      2,
      (u, v) => {
        const x = G.x + (u - 0.5) * G.w;
        return [x, arch(x) + (Math.max(arch(x), G.sill + G.h + 0.05) - arch(x)) * v, z];
      },
      shade,
    );
  k.box('plain', x1 - x0, 0.95, 0.04, [0.28, 0.19, 0.13], [mid, 0.475, z1]);
  for (const [a, b] of [[x0, G.x - G.w / 2], [G.x + G.w / 2, x1]]) k.box('plain', b - a, top, 0.04, [0.3, 0.2, 0.13], [(a + b) / 2, top / 2, z1]); // prettier-ignore
  k.box('plain', x1 - x0, top - G.sill - G.h, 0.04, [0.3, 0.2, 0.13], [mid, (top + G.sill + G.h) / 2, z1]);
  frame(k, arch);
  // the desk, its edge worn pale, two drawers and the legs one sees from her room
  k.box('wood', x1 - x0 - 0.04, 0.05, 0.4, [0.86, 0.58, 0.36], [mid, desk - 0.025, z1 - 0.21]);
  k.box('wood', x1 - x0 - 0.04, 0.12, 0.03, [0.6, 0.4, 0.26], [mid, desk - 0.11, z1 - 0.38]);
  for (const x of [x0 + 0.12, 34.0, 35.4, x1 - 0.12]) k.box('wood', 0.07, desk - 0.05, 0.07, [0.6, 0.4, 0.26], [x, desk / 2, z1 - 0.36]);
  // the set stands on its own table at the right, turned so that she can reach it and whoever is outside can see it
  k.box('wood', 1.1, 0.05, 0.95, [0.8, 0.54, 0.34], [37.28, desk - 0.025, z1 - 0.72]);
  k.box('wood', 0.07, desk - 0.05, 0.07, [0.6, 0.4, 0.26], [36.8, desk / 2, z1 - 1.12]);
  k.place([36.72, desk, z1 - 0.56], [0, -0.42, 0]);
  wireless(k);
  k.place([35.62, desk, z1 - 0.2], [0, 2.7, 0]);
  morse(k);
  k.place([35.95, desk, z1 - 0.17], [0, 2.9, 0]);
  mike(k);
  k.place([33.35, desk, z1 - 0.2]);
  tea(k);
  // the log she writes, a pencil across it
  k.place([34.42, desk, z1 - 0.24], [0, 0.16, 0]);
  for (const s of [-1, 1]) {
    k.sheet('plain', 8, 1, (u, v) => [s * u * 0.17, 0.008 + 0.022 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7, (0.5 - v) * 0.24 * s], PAPER);
    for (let i = 0; i < 8; i++) k.box('plain', 0.11 + 0.02 * (i % 3), 0.002, 0.005, 0x4a4660, [s * 0.09, 0.031, -0.09 + i * 0.024]);
  }
  k.bar('plain', [0.02, 0.04, 0.06], [0.16, 0.036, -0.03], 0.009, 0xd8a030);
  k.place();
  lamp(k, POST.lamp);
  papers(k, z0 + 0.075);
  chair(k);
  k.place();
}
/** iron round the glass, its bars, the stone it stands on */
function frame(k, arch) {
  const { x, z, w, sill } = POST.glass,
    rim = Array.from({ length: 25 }, (_, i) => {
      const q = x + (i / 24 - 0.5) * w;
      return [q, arch(q), z + 0.08];
    }),
    [l, r] = [x - w / 2, x + w / 2];
  k.tube('plain', [[l, sill, z + 0.08], [l, sill + 0.9, z + 0.08], ...rim, [r, sill + 0.9, z + 0.08], [r, sill, z + 0.08]], 0.075, IRON, 60, 8); // prettier-ignore
  k.box('plain', w + 0.5, 0.14, 0.24, 0x6a6470, [x, sill - 0.06, z + 0.1]);
  for (const q of [x - 1.28, x + 1.02]) k.bar('plain', [q, sill, z + 0.03], [q, arch(q), z + 0.03], 0.045, IRON);
  k.bar('plain', [l, sill + 1.84, z + 0.03], [r, sill + 1.84, z + 0.03], 0.045, IRON);
  // rivets, and the brass hatch in the corner that she pushes things through
  for (let i = 0; i < 9; i++) k.ball('plain', 0.02, 0x5a5e68, [x + (i / 8 - 0.5) * (w + 0.3), sill - 0.05, z + 0.205], [1, 1, 0.6], 7);
  k.box('plain', 0.46, 0.24, 0.05, WORN, [l + 0.34, sill + 0.13, z + 0.03]);
  k.box('plain', 0.36, 0.15, 0.03, 0x15131a, [l + 0.34, sill + 0.12, z + 0.05]);
  k.box('plain', 0.4, 0.03, 0.1, BRASS, [l + 0.34, sill + 0.225, z + 0.07]);
}
/** what she has pieced together this week, on the wall behind her: the town, what came over the air and when, red wool from one to the next */
function papers(k, z) {
  k.box('plain', 0.86, 0.6, 0.008, 0xd8c89a, [33.02, 2.05, z]);
  const land = (x) => 1.93 + 0.1 * Math.sin(x * 9) + 0.05 * Math.sin(x * 23 + 1);
  k.sheet('plain', 24, 1, (u, v) => { const x = 32.63 + u * 0.78; return [x, 1.79 + (land(x) - 1.79) * v, z + 0.006]; }, 0x6a9a98); // prettier-ignore
  for (let i = 0; i < 5; i++) k.bar('plain', [32.65 + i * 0.17, 2.32, z + 0.008], [32.72 + i * 0.17, 1.8, z + 0.008], 0.004, 0x8a7450);
  const pins = [];
  for (let i = 0; i < 17; i++) {
    const a = i % 9,
      x = 32.42 + 0.17 * a + 0.06 * chance(i, 21),
      y = i < 9 ? 2.52 + 0.24 * chance(i, 22) : 1.3 + 0.32 * chance(i, 22),
      w = 0.13 + 0.07 * chance(i, 23),
      h = 0.13 + 0.1 * chance(i, 24);
    k.box('plain', w, h, 0.005, [PAPER, 0xd8c89a, 0xc8d0c4][i % 3], [x, y, z + 0.004 + 0.002 * (i % 4)], [0, 0, 0.3 * (chance(i, 25) - 0.5)]);
    for (let r = 0; r < 4; r++) k.box('plain', w * (0.5 + 0.25 * chance(i, r)), 0.007, 0.003, 0x4a3a34, [x, y + h * 0.28 - r * 0.026, z + 0.013]);
    pins.push([x, y + h * 0.42, z + 0.02]);
  }
  for (const [x, y] of [[32.85, 2.12], [33.1, 2.2], [33.24, 1.98]]) pins.push([x, y, z + 0.02]); // prettier-ignore
  for (const p of pins) k.ball('plain', 0.011, 0xc02c20, p, [1, 1, 1], 6);
  for (const [a, b] of [[1, 17], [4, 17], [6, 18], [7, 18], [11, 19], [13, 19], [10, 17], [15, 18]]) k.bar('plain', pins[a], pins[b], 0.005, 0xb02a20); // prettier-ignore
}
/** her chair, pushed back when she got up: it stands in the opening toward the room */
function chair(k) {
  k.place([35.55, 0, 32.55], [0, 0.6, 0]);
  const wood = [0.66, 0.4, 0.26];
  lathe(k, 'plain', [[0, 0.44], [0.2, 0.44], [0.215, 0.46], [0.205, 0.485], [0, 0.475]], wood, [0, 0, 0]); // prettier-ignore
  lathe(k, 'plain', [[0.02, 0.12], [0.026, 0.3], [0.04, 0.44]], IRON, [0, 0, 0], [0, 0, 0], 12); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    k.tube('plain', [[0, 0.17, 0], [Math.cos(a) * 0.13, 0.14, Math.sin(a) * 0.13], [Math.cos(a) * 0.25, 0.03, Math.sin(a) * 0.25]], 0.02, wood, 8, 6); // prettier-ignore
  }
  const back = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.12 + (0.76 * i) / 8);
    return [Math.cos(a) * 0.21, 0.88 + 0.05 * Math.sin((i / 8) * Math.PI), -Math.sin(a) * 0.23];
  });
  k.tube('plain', back, 0.022, wood, 24, 7);
  for (let i = 1; i < 8; i++) k.bar('plain', [back[i][0] * 0.85, 0.47, back[i][2] * 0.78], back[i], 0.016, wood);
  // a shawl over it
  k.sheet(
    'plain',
    14,
    8,
    (u, v) => {
      const i = u * 6 + 1,
        a = back[Math.floor(i)],
        b = back[Math.min(8, Math.floor(i) + 1)],
        t = i % 1;
      return [
        (a[0] + (b[0] - a[0]) * t) * (1.1 + 0.05 * Math.sin(v * 5)),
        0.93 - v * (0.36 + 0.06 * Math.sin(u * 9)),
        (a[2] + (b[2] - a[2]) * t) * (1.13 + 0.05 * Math.sin(u * 22) * v),
      ];
    },
    (u, v) => (Math.floor(v * 7.9) % 3 === 1 ? [0.55, 0.42, 0.24] : [0.16, 0.24, 0.32]),
  );
}
/** the glass itself: clear, with old streaks in it, the lamp lying across it, and breath on it where she stands. Drawn after what is behind it, never lit */
export function pane() {
  const { x, z, w, sill, h, arch } = POST.glass,
    [nu, nv] = [66, 34],
    g = new THREE.PlaneGeometry(1, 1, nu, nv),
    p = g.attributes.position,
    c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * w,
      top = h - arch + arch * Math.sqrt(Math.max(0, 1 - (u / (w / 2)) ** 2)),
      y = (p.getY(i) + 0.5) * top,
      ray = (at, wide) => Math.max(0, 1 - Math.abs(u - 0.55 * y + at) / wide),
      breath = 0.2 * Math.exp(-(((u + 0.36) / 0.13) ** 2 + ((y - 0.54) / 0.09) ** 2)),
      dirt = 0.16 * Math.max(0, 1 - y / 0.24) + 0.12 * Math.max(0, 1 - (w / 2 - Math.abs(u)) / 0.2);
    p.setXYZ(i, x + u, sill + y, z);
    c.set([0.62, 0.5, 0.34, Math.min(0.25, 0.022 * ray(1.55, 0.16) + 0.016 * ray(1.18, 0.07) + 0.02 * ray(-0.95, 0.2) + 0.3 * breath + 0.22 * dirt)], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.material.userData.window = true; // (no bullet hole in it: shotmarks.js)
  m.renderOrder = 2;
  m.userData.keep = m.userData.thin = true;
  return m;
}
