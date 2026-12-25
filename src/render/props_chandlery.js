// THE DROWNED CHANDLERY'S OWN PROPS (2026-12-24, level 4): the dipping vat with its frame of wet candles, the ship's pump, bundles of candles hung to cool, the wheel
// of two hundred flames. Painted by vertex with props_quay.js's kit. Drawn only: sizes are the simulation's (defs.js PROPS, falls.js). What stands and is stone is
// works_chandlery.js; what moves is chandleryview.js.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';

const TAU = Math.PI * 2;
export const WAX = 0xe8d8a8,
  WICK = 0x2a2018,
  IRON = 0x3c4048,
  FLAME = 0xffc860;
const WOOD = [1.02, 0.84, 0.66];
export const wood = (k) => () => WOOD.map((v) => v * k);
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
/** wax, whiter where it is thick */
export const wax = (k = 1) => (x, y) => tint(WAX, k * (0.78 + 0.3 * Math.min(1, Math.abs(y) * 3))); // prettier-ignore

/** a flame: two cones foot to foot, white at the bottom, orange at the tip */
export function flame(k, at, s = 1) {
  const paint = (x, y) => (y < 0 ? [1, 0.92, 0.62] : [1, 0.62 + 0.2 * (0.1 - y), 0.2]);
  k.add('glow', new THREE.ConeGeometry(0.022, 0.1, 5), paint, [at[0], at[1] + 0.055 * s, at[2]], [0, 0, 0], [s, s, s]);
  k.add('glow', new THREE.ConeGeometry(0.022, 0.03, 5), () => [1, 0.94, 0.7], [at[0], at[1] - 0.008 * s, at[2]], [Math.PI, 0, 0], [s, s, s]);
}
/** candles hung by their wicks over a rod, in pairs, as they come from the vat: `n` pairs along x, `len` metres of rod */
export function dips(k, at, len, n, drop = 0.42, seed = 0) {
  k.bar('wood', [at[0] - len / 2, at[1], at[2]], [at[0] + len / 2, at[1], at[2]], 0.03, wood(0.7));
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const x = at[0] + ((i + 0.5) / n - 0.5) * (len - 0.12),
        L = drop * (0.82 + 0.3 * chance(seed + i, 3 + s)),
        z = at[2] + s * 0.035;
      k.box('plain', 0.008, 0.12, 0.008, WICK, [x, at[1] - 0.05, z]);
      k.add('plain', new THREE.CylinderGeometry(0.016, 0.028, L, 5), wax(0.9 + 0.2 * chance(seed + i, s)), [x, at[1] - 0.1 - L / 2, z]);
    }
}

/** the vat: a copper on bricks, brim full, with the rack of a dozen rods it was taking when they stopped */
export function tallowVat(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = (x, y) => 0.62 + 0.4 * Math.min(1, y * 1.4);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    k.box('plain', 0.36, 0.3, 0.2, tint.bind(null, 0x7a3a28, 0.8 + 0.4 * chance(seed + i, 1)), [Math.sin(a) * 0.68, 0.15, Math.cos(a) * 0.68], [0, a, 0]);
  }
  const prof = [[0.5, 0.26], [0.72, 0.4], [0.8, 0.66], [0.82, 0.9], [0.88, 0.95], [0.8, 0.93]].map(([x, y]) => new THREE.Vector2(x, y)); // prettier-ignore
  k.add('plain', new THREE.LatheGeometry(prof, 18), (x, y) => tint(0xa85c34, 0.7 + 0.5 * y + 0.15 * chance(Math.round(x * 5), Math.round(y * 9))));
  k.shade = null;
  k.add(
    'plain',
    new THREE.CircleGeometry(0.79, 18),
    (x, y) => tint(0xf0d890, 0.92 + 0.16 * Math.sin(x * 7) * Math.sin(y * 6)),
    [0, 0.9, 0],
    [-Math.PI / 2, 0, 0],
  );
  // what ran over
  for (let i = 0; i < 9; i++) {
    const a = chance(seed, i) * TAU,
      L = 0.14 + 0.3 * chance(seed, i + 20);
    k.add('plain', new THREE.CylinderGeometry(0.04, 0.02, L, 5), wax(0.95), [Math.sin(a) * 0.86, 0.95 - L / 2, Math.cos(a) * 0.86]);
  }
  // the fire under it, seen between the bricks
  for (const a of [0.25, 2.4, 4.4]) k.box('glow', 0.12, 0.12, 0.04, 0xff7a28, [Math.sin(a) * 0.7, 0.16, Math.cos(a) * 0.7], [0, a, 0]);
  // two posts, a rod across them, one frame of dips half let down
  for (const s of [-1, 1]) k.bar('wood', [s * 0.95, 0, -0.1], [s * 0.86, 2.0, 0], 0.09, wood(0.62));
  k.bar('wood', [-0.98, 1.96, 0], [0.98, 1.96, 0], 0.08, wood(0.75));
  for (const z of [-0.26, 0, 0.26]) dips(k, [0, 1.42, z], 1.3, 6, 0.38, seed + z * 10);
  for (const s of [-1, 1]) k.bar('plain', [s * 0.55, 1.42, 0], [s * 0.55, 1.93, 0], 0.02, 0xb09868);
  return k.group();
}

/** a ship's pump: a square trunk, two spouts, and the post its beam rocks on (the beam and its handles are chandleryview.js's while it is whole) */
export function shipPump(tex) {
  const k = new Kit(tex);
  k.shade = (x, y) => 0.55 + 0.5 * Math.min(1, y);
  k.box('wood', 1.0, 0.24, 1.0, wood(0.5), [0, 0.12, 0]);
  k.box('wood', 0.56, 1.5, 0.56, wood(0.72), [0, 0.95, 0]);
  for (const y of [0.4, 1.0, 1.58]) k.box('plain', 0.62, 0.07, 0.62, IRON, [0, y, 0]);
  for (const s of [-1, 1]) {
    k.bar('wood', [0, 1.12, s * 0.2], [0, 0.98, s * 0.78], 0.2, wood(0.66), 0.18);
    k.box('plain', 0.24, 0.05, 0.06, IRON, [0, 1.0, s * 0.7]);
  }
  k.box('wood', 0.12, 0.62, 0.12, wood(0.8), [0, 1.98, 0]);
  return k.group();
}
/** its beam, on its pivot: two arms and a bar across the end of each for two to stand at */
export function pumpBeam(tex) {
  const k = new Kit(tex);
  k.bar('wood', [0, 0, -1.7], [0, 0, 1.7], 0.11, wood(0.85), 0.15);
  k.ball('plain', 0.09, IRON, [0, 0, 0]);
  for (const s of [-1, 1]) {
    k.bar('wood', [-0.62, 0, s * 1.66], [0.62, 0, s * 1.66], 0.07, wood(0.95));
    k.bar('plain', [0, -0.02, s * 0.16], [0, -0.75, s * 0.16], 0.04, IRON);
  }
  return k.group();
}

/**
 * the wheel: an iron hoop two metres and a half across on four chains, two rings of candles, a skirt of old wax. `r` metres. One breakable thing (`breaks`), for the
 * simulation hangs it by one rope (falls.js `bones`): in the level's own space, at `at`, `up` metres of rope over it
 */
export function candleWheel(tex, r, at, up) {
  const k = new Kit(tex);
  k.breaks = { kind: 'wheel' };
  k.place(at);
  const forged = (x, y, z) => tint(IRON, 0.9 + 0.4 * chance(Math.round(x * 4), Math.round(y * 4 + z)));
  k.add('plain', new THREE.TorusGeometry(r, 0.055, 6, 32), forged, [0, 0, 0], [Math.PI / 2, 0, 0]);
  k.add('plain', new THREE.TorusGeometry(r * 0.56, 0.055, 6, 32), forged, [0, 0.24, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4,
      [s, c] = [Math.sin(a), Math.cos(a)];
    k.bar('plain', [-s * r, 0, -c * r], [s * r, 0, c * r], 0.05, IRON);
    k.bar('plain', [s * r * 0.98, 0.03, c * r * 0.98], [s * 0.05, 1.5, c * 0.05], 0.032, 0x5a5348);
  }
  k.add('plain', new THREE.TorusGeometry(0.12, 0.03, 5, 12), 0xc8923a, [0, 1.55, 0]);
  k.bar('plain', [0, 1.6, 0], [0, 1.6 + up, 0], 0.05, 0x8a7448);
  for (const [R, y, n] of [
    [r, 0.05, 26],
    [r * 0.56, 0.29, 14],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        h = 0.16 + 0.2 * chance(i, n),
        [x, z] = [Math.sin(a) * R, Math.cos(a) * R];
      k.add('plain', new THREE.CylinderGeometry(0.07, 0.045, 0.03, 6), 0x7a5a2c, [x, y + 0.02, z]);
      k.add('plain', new THREE.CylinderGeometry(0.026, 0.034, h, 6), wax(1.15), [x, y + 0.03 + h / 2, z]);
      flame(k, [x, y + 0.055 + h, z], 1.5);
      // years of it, under the iron
      const L = 0.08 + 0.34 * chance(i, 7) ** 2;
      k.add('plain', new THREE.ConeGeometry(0.034, L, 5), wax(0.9), [x + 0.02, y - 0.04 - L / 2, z], [Math.PI, 0, 0]);
    }
  return k.group();
}
