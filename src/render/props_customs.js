// THE CUSTOMS HOUSE'S OWN PROPS AND SET PIECES (2026-12-23, level 2): the clerks' desks, the archive's racking, the columns of the Long Room, the positions
// under the gallery, the numbers people were stood on, the bells in the roof, the front of the building. All painted by vertex with props_quay.js's kit, so a
// piece is one mesh for each of its few materials. Drawn only: sizes are the simulation's (defs.js PROPS).
import * as THREE from 'three';
import { Kit, cask as caskOf, chance } from './props_quay.js';
import { lettering } from './models_quay.js';
import { bas } from './models.js';

const BRASS = 0xc8923a,
  IRON = 0x2e3236,
  INK = 0x17131a,
  PAPER = 0xe8dcb8,
  OAK = [1.15, 0.92, 0.7];
const oak = (k) => () => OAK.map((v) => v * k);
const tint = (hex, k) => () => new THREE.Color(hex).multiplyScalar(k).toArray();
const foot = (x, y) => 0.6 + 0.4 * Math.min(1, Math.max(0, y / 0.5));

/** a clerk's desk, 1.5 m of it, its clerk's side at -z: panelled front, a sloped top, the ledger open, stamps, a shaded lamp on one in three */
export function customsDesk(tex, seed = 0) {
  const k = new Kit(tex);
  k.shade = foot;
  k.box('wood', 1.46, 0.76, 0.06, oak(0.9), [0, 0.42, 0.4]);
  for (const x of [-0.48, 0, 0.48]) {
    k.box('wood', 0.4, 0.56, 0.03, oak(1.35), [x, 0.43, 0.44]);
    k.box('wood', 0.3, 0.44, 0.03, oak(0.8), [x, 0.43, 0.455]);
  }
  k.box('wood', 1.54, 0.1, 0.1, oak(0.55), [0, 0.05, 0.42]);
  for (const s of [-1, 1]) {
    k.box('wood', 0.34, 0.78, 0.74, oak(0.95), [s * 0.56, 0.4, 0.02]);
    for (let i = 0; i < 3; i++) {
      k.box('wood', 0.28, 0.2, 0.03, oak(1.4), [s * 0.56, 0.18 + i * 0.24, -0.36]);
      k.box('plain', 0.08, 0.025, 0.03, BRASS, [s * 0.56, 0.18 + i * 0.24, -0.385]);
    }
  }
  k.box('wood', 1.6, 0.06, 0.96, oak(1.6), [0, 0.83, 0]);
  k.box('plain', 1.3, 0.008, 0.62, 0x2c4a3c, [0, 0.866, -0.06]); // the baize
  k.box('wood', 1.56, 0.12, 0.05, oak(1.2), [0, 0.91, 0.44]);
  // the ledger, its two pages and what was written on them
  const a = (chance(seed, 1) - 0.5) * 0.4;
  k.place([-0.18 + 0.2 * chance(seed, 2), 0.875, -0.08], [0, a, 0]);
  k.box('plain', 0.62, 0.02, 0.42, 0x5a2420, [0, 0.01, 0]);
  for (const s of [-1, 1]) {
    k.box('plain', 0.28, 0.03, 0.38, PAPER, [s * 0.146, 0.034, 0], [0, 0, s * 0.05]);
    for (let i = 0; i < 6; i++) k.box('plain', 0.1 + 0.12 * chance(seed + i, s), 0.004, 0.012, INK, [s * 0.146, 0.055, -0.13 + i * 0.05], [0, 0, s * 0.05]);
  }
  k.place([0.5, 0.87, -0.1]);
  if (seed % 3 === 0) {
    // a lamp with a green glass shade: a glimmer, no light of its own
    k.add('plain', new THREE.CylinderGeometry(0.09, 0.11, 0.03, 12), BRASS, [0, 0.015, 0]);
    k.bar('plain', [0, 0.02, 0], [0, 0.44, 0], 0.022, BRASS);
    k.add('plain', new THREE.CylinderGeometry(0.062, 0.07, 0.014, 10), BRASS, [0, 0.436, 0], [0, 0, 0], [1.3, 1, 0.8]);
    k.add('glow', new THREE.CylinderGeometry(0.06, 0.15, 0.11, 10, 1, true), 0x3f9a5c, [0, 0.38, 0], [0, 0, 0], [1.3, 1, 0.8]);
  } else {
    for (let i = 0; i < 3; i++) {
      k.add('plain', new THREE.CylinderGeometry(0.03, 0.035, 0.05, 8), [0x8a1a14, 0x1a1a22, BRASS][i], [i * 0.1 - 0.1, 0.025, 0.05 * (i % 2)]);
      k.add('wood', new THREE.CylinderGeometry(0.014, 0.022, 0.1, 6), oak(0.8), [i * 0.1 - 0.1, 0.1, 0.05 * (i % 2)]);
    }
    for (let i = 0; i < 5; i++)
      k.box('plain', 0.24, 0.012, 0.32, tint(PAPER, 0.8 + 0.2 * chance(seed, i)), [0, 0.008 + i * 0.013, -0.24], [0, chance(i, seed) * 0.5, 0]);
  }
  k.place();
  // the clerk's chair, pushed in: nobody has sat down since
  const turn = (chance(seed, 8) - 0.5) * 0.5;
  k.place([0.06 + 0.1 * chance(seed, 9), 0, -0.62], [0, turn, 0]);
  for (const [x, z] of [[-0.18, 0.16], [0.18, 0.16], [-0.18, -0.18], [0.18, -0.18]]) k.box('wood', 0.045, 0.46, 0.045, oak(0.7), [x, 0.23, z]); // prettier-ignore
  k.box('wood', 0.44, 0.045, 0.42, oak(1.1), [0, 0.47, 0]);
  for (const x of [-0.18, 0.18]) k.box('wood', 0.045, 0.52, 0.04, oak(0.7), [x, 0.74, -0.19], [0.08, 0, 0]);
  for (const y of [0.68, 0.82, 0.95]) k.box('wood', 0.38, 0.07, 0.025, oak(1.2), [0, y, -0.2], [0.08, 0, 0]);
  k.place();
  return k.group();
}

/** a bay of the archive, 1.3 m by 2.3: iron uprights, five boards, every person filed. Its front is +z; the back is slatted. `goods` = the bond store's */
export function customsShelf(tex, seed = 0, goods = false) {
  const k = new Kit(tex);
  k.shade = (x, y) => 0.7 + 0.3 * Math.min(1, y / 0.7);
  for (const x of [-0.64, 0.64]) for (const z of [-0.24, 0.24]) k.box('plain', 0.05, 2.3, 0.05, IRON, [x, 1.15, z]);
  for (const x of [-0.64, 0.64]) k.bar('plain', [x, 0.2, -0.24], [x, 2.1, 0.24], 0.025, IRON);
  for (let i = 0; i < 5; i++) k.box('wood', 1.32, 0.04, 0.54, oak(0.8 + 0.3 * chance(seed, i)), [0, 0.14 + i * 0.52, 0]);
  for (let i = 0; i < 4; i++) k.box('wood', 1.28, 0.13, 0.02, oak(0.45), [0, 0.3 + i * 0.55, -0.25]);
  const cols = goods ? [0x8a6a3a, 0x6a5a48, 0x55686a, 0x7a4a30] : [0x7a2c24, 0x35505a, 0x6a5a34, 0x3c4a34, 0x584058];
  for (let r = 0; r < 4; r++) {
    const y = 0.16 + r * 0.52;
    let x = -0.58;
    for (let i = 0; x < 0.5 && i < 12; i++) {
      const c = chance(seed * 7 + r, i),
        d = chance(i, seed + r * 3);
      if (goods) {
        const w = 0.2 + 0.24 * c;
        if (d > 0.15)
          k.box(d > 0.5 ? 'wood' : 'plain', w, 0.18 + 0.24 * d, 0.4, d > 0.5 ? oak(1.2) : cols[Math.floor(c * 4)], [x + w / 2, y + 0.09 + 0.12 * d, 0]);
        x += w + 0.04;
      } else if (c < 0.24) {
        // a deed box with its label
        k.box('plain', 0.3, 0.3, 0.42, tint(0x4a4a44, 0.8 + 0.5 * d), [x + 0.16, y + 0.15, 0.02]);
        k.box('plain', 0.14, 0.09, 0.01, PAPER, [x + 0.16, y + 0.17, 0.235]);
        x += 0.33;
      } else if (c < 0.32) x += 0.14;
      else {
        const w = 0.05 + 0.05 * d,
          h = 0.3 + 0.1 * c;
        k.box('plain', w, h, 0.32, tint(cols[Math.floor(d * 5) % 5], 0.8 + 0.4 * c), [x + w / 2, y + h / 2, 0.06], [0, 0, d > 0.86 ? 0.16 : 0]);
        k.box('plain', w * 0.7, 0.05, 0.005, d > 0.5 ? BRASS : PAPER, [x + w / 2, y + h * 0.7, 0.222]);
        x += w + 0.008;
      }
    }
  }
  return k.group();
}

const LEDGERS = [0x8a2f26, 0x35505a, 0x7a6a34, 0x3c4a34, 0x584058, 0x5a3a26];
/** a run of ledgers, spines out: for each book its back and its top, in one piece. From `x`, `w` metres of them, on a board at `y`; `f` = 1 | -1 the side */
function spines(k, x, y, w, z, f, seed) {
  const pos = [],
    nor = [],
    col = [],
    quad = (a, b, c, d, n, paint) => {
      for (const v of f > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) (pos.push(...v), nor.push(...n), col.push(paint));
    };
  const c0 = new THREE.Color();
  for (let i = 0, at = x; at < x + w - 0.05 && i < 24; i++) {
    const c = chance(seed, i),
      d = chance(i, seed + 5),
      wide = Math.min(x + w - at, 0.055 + 0.065 * d),
      h = 0.31 + 0.11 * c,
      zz = z * f,
      back = (z - 0.23) * f;
    if (c > 0.07) {
      const p = c0.setHex(LEDGERS[Math.floor(d * 6) % 6]).multiplyScalar(0.95 + 0.65 * c).toArray(), // prettier-ignore
        e = wide - 0.007,
        band = y + h * (0.62 + 0.14 * d),
        gilt = c0.setHex(d > 0.45 ? BRASS : PAPER).toArray();
      quad([at, y, zz], [at + e, y, zz], [at + e, band, zz], [at, band, zz], [0, 0, f], p);
      quad([at, band, zz], [at + e, band, zz], [at + e, band + 0.045, zz], [at, band + 0.045, zz], [0, 0, f], gilt);
      quad([at, band + 0.045, zz], [at + e, band + 0.045, zz], [at + e, y + h, zz], [at, y + h, zz], [0, 0, f], p);
      quad([at, y + h, zz], [at + e, y + h, zz], [at + e, y + h, back], [at, y + h, back], [0, 1, 0], c0.setHex(PAPER).multiplyScalar(0.7).toArray());
    }
    at += wide;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  let i = 0;
  k.add('plain', g, () => col[i++]);
}
export const STACK = Object.freeze({ tiers: 7, up: 0.53, foot: 0.12 });
/**
 * two metres of the archive, close to four high, filed on both sides (engine/topple.js: a whole row of these goes over). `end` = [is the row's end at -x, at
 * +x]: there the oak panel with the row's letter on it; some carry a ladder on the brass rail
 */
export function customsStack(tex, seed = 0, { end = [false, false], mark = 'A' } = {}) {
  const k = new Kit(tex),
    H = 3.9,
    { tiers, up, foot: low } = STACK;
  k.shade = (x, y) => 0.62 + 0.38 * Math.min(1, y / 1.1);
  for (const x of [-0.98, 0.98]) for (const z of [-0.24, 0.24]) k.box('plain', 0.045, H - 0.08, 0.045, IRON, [x, H / 2 - 0.04, z]); // prettier-ignore
  k.box('wood', 2, 0.11, 0.56, oak(0.5), [0, 0.055, 0]);
  for (let i = 0; i < tiers; i++) k.box('wood', 1.98, 0.035, 0.52, oak(0.75 + 0.35 * chance(seed, i)), [0, low + i * up, 0]);
  k.box('plain', 1.98, 0.42 * tiers + 0.3, 0.02, 0x2a1c14, [0, H * 0.46, 0]); // the dark between the two sides
  k.box('wood', 2, 0.1, 0.6, oak(1.25), [0, H - 0.05, 0]);
  for (let i = 0; i < tiers; i++)
    for (const f of [1, -1]) {
      const y = low + 0.018 + i * up,
        s = seed * 31 + i * 7 + (f > 0 ? 0 : 3),
        boxes = chance(s, 40) < 0.24;
      // one half of a board is sometimes deed boxes with their cards
      for (const [n, x] of [-0.95, 0.01].entries()) {
        if (boxes && n === (s & 1)) {
          for (const q of [0, 1, 2]) {
            const c = tint([0x4a4a44, 0x3a4438, 0x5a3a2a][Math.floor(chance(s, q) * 3)], 0.9 + 0.5 * chance(q, s));
            k.box('plain', 0.28, 0.3, 0.22, c, [x + 0.16 + q * 0.31, y + 0.15, 0.13 * f]);
            k.box('plain', 0.14, 0.09, 0.01, PAPER, [x + 0.16 + q * 0.31, y + 0.18, 0.244 * f]);
          }
        } else spines(k, x, y, 0.94, 0.235, f, s + n * 100);
      }
      if (chance(s, 77) < 0.3) k.box('plain', 0.16, 0.07, 0.008, PAPER, [-0.5 + chance(s, 78), y - 0.018, 0.268 * f]);
    }
  // the ladder's rail, a hand under the cornice
  for (const f of [1, -1]) k.bar('plain', [-1, H - 0.32, 0.3 * f], [1, H - 0.32, 0.3 * f], 0.03, BRASS);
  if (seed % 5 === 1) {
    const f = seed % 2 ? 1 : -1,
      x = (chance(seed, 60) - 0.5) * 0.8;
    for (const s of [-0.2, 0.2]) k.bar('wood', [x + s, 0.02, 0.72 * f], [x + s, H - 0.3, 0.33 * f], 0.05, oak(1.5));
    for (let i = 1; i < 11; i++) {
      const u = i / 11;
      k.bar('wood', [x - 0.2, u * (H - 0.3), (0.72 - 0.39 * u) * f], [x + 0.2, u * (H - 0.3), (0.72 - 0.39 * u) * f], 0.035, oak(1.7));
    }
  }
  // deed boxes nobody could file, on top
  for (let i = 0; i < 3; i++) {
    if (chance(seed, 90 + i) >= 0.55) continue;
    k.box('plain', 0.34, 0.16 + 0.08 * chance(i, seed), 0.3, tint(0x5a4a34, 1), [-0.6 + i * 0.55, H + 0.07, 0.06], [0, chance(seed, i) - 0.5, 0]);
  }
  const words = [];
  end.forEach((on, n) => {
    if (!on) return;
    const s = n ? 1 : -1,
      x = s * 1.0;
    k.box('wood', 0.06, H - 0.06, 0.62, oak(1.1), [x, H / 2 - 0.03, 0]);
    for (const [y, h] of [[0.75, 1.1], [3.1, 1.1]]) k.box('wood', 0.03, h, 0.44, oak(0.72), [x + s * 0.03, y, 0]); // prettier-ignore
    k.box('plain', 0.03, 0.62, 0.46, BRASS, [x + s * 0.032, 1.92, 0]);
    k.box('plain', 0.03, 0.54, 0.38, PAPER, [x + s * 0.04, 1.92, 0]);
    const w = new THREE.Group();
    lettering(w, mark, bas({ color: INK }), 0, 0, 0.1);
    w.position.set(x + s * 0.062, 1.92, 0);
    w.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    words.push(w);
  });
  const g = k.group();
  for (const w of words) g.add(w);
  g.traverse((o) => o.isMesh && (o.userData.solid = true)); // (a board, a run of books: each comes off as one piece, however far over it leans by then)
  return g;
}

/** where the three casks of one heap lie: [along the lane, up], and how long and thick one is */
export const HEAP = Object.freeze({ at: [[-0.475, 0.47], [0.475, 0.47], [0, 1.293]], long: 1.72, r: 0.47 }); // prettier-ignore
/** a heap of the bonded rum, its casks along x, held by one rope over the top (engine/topple.js). `i` = its place in map.props: each cask can roll by itself */
export function customsCasks(tex, seed = 0, i = 0) {
  const g = new THREE.Group(),
    k = new Kit(tex);
  HEAP.at.forEach(([z, y], n) => {
    const c = new Kit(tex);
    c.shade = (x, yy) => 0.55 + 0.45 * Math.min(1, yy / 0.9);
    c.at.compose(
      new THREE.Vector3(-HEAP.long / 2, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(chance(seed, n) * 6, 0, -Math.PI / 2, 'XYZ')),
      new THREE.Vector3(HEAP.r / 0.4, HEAP.long, HEAP.r / 0.4),
    );
    caskOf(c, seed * 3 + n);
    // both ends closed, and what is in it burnt into the wood
    for (const s of [-1, 1])
      c.place([s * (HEAP.long / 2 - 0.05), y, z]).add('wood', new THREE.CylinderGeometry(0.37, 0.37, 0.03, 18).rotateZ(Math.PI / 2), oak(1.5));
    const o = c.group();
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      lettering(w, 'RUM', bas({ color: 0x2a130c }), 0, 0, 0.034);
      w.position.set(s * (HEAP.long / 2 - 0.026), y, z);
      w.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      o.add(w);
    }
    o.traverse((q) => q.isMesh && (q.userData.prop = `cask:${i}:${n}`));
    g.add(o);
  });
  // the wedges, and the rope: pale, with a red rag on it, over the top and down to a ring on each side
  for (const s of [-1, 1]) for (const x of [-0.6, 0.6]) k.box('wood', 0.24, 0.16, 0.2, oak(1.6), [x, 0.07, s * 1.02], [s * 0.5, 0, 0]); // prettier-ignore
  const over = [[0, 0.03, -1.12], [0, 0.72, -0.98], [0, 1.52, -0.42], [0, 1.79, 0], [0, 1.52, 0.42], [0, 0.72, 0.98], [0, 0.03, 1.12]]; // prettier-ignore
  k.tube('plain', over, 0.036, (t) => tint(0xd8c088, 0.85 + 0.25 * (Math.floor(t * 60) % 2))(), 28, 6);
  for (const s of [-1, 1]) {
    k.add('plain', new THREE.TorusGeometry(0.09, 0.022, 6, 14).rotateY(Math.PI / 2), IRON, [0, 0.08, s * 1.13]);
    k.sheet('plain', 3, 4, (u, v) => [0.02 + u * 0.26, 0.86 - v * 0.34 - 0.05 * Math.sin(u * 5), s * (0.99 + 0.03 * Math.sin(v * 6 + u * 3))], 0xc8281c);
  }
  g.add(...k.group().children);
  return g;
}

/** a column of the Long Room, `h` metres: a stone foot, an iron shaft in flutes, bands, a capital that opens like a tide-lily under the beams */
export function hallColumn(h) {
  const k = new Kit(),
    stone = 0x8c8a90;
  k.shade = (x, y) => 0.55 + 0.45 * Math.min(1, y / 1.6);
  k.box('plain', 1.12, 0.34, 1.12, stone, [0, 0.17, 0]);
  k.box('plain', 0.98, 0.2, 0.98, tint(stone, 1.15), [0, 0.44, 0]);
  k.add('plain', new THREE.TorusGeometry(0.4, 0.09, 8, 20).rotateX(Math.PI / 2), tint(stone, 1.2), [0, 0.6, 0]);
  const top = h - 1.15;
  k.sheet(
    'plain',
    40,
    8,
    (u, v) => {
      const a = -u * Math.PI * 2,
        r = (0.39 - 0.09 * v) * (1 - 0.07 * (Math.round(u * 40) % 2));
      return [Math.sin(a) * r, 0.62 + (top - 0.62) * v, Math.cos(a) * r];
    },
    (u, v) => tint(0x4c6460, (0.85 + 0.3 * (Math.round(u * 40) % 2)) * (0.9 + 0.2 * v))(),
  );
  for (const y of [1.25, 2.9, top - 0.05]) {
    k.add('plain', new THREE.CylinderGeometry(0.43, 0.43, 0.09, 20), BRASS, [0, y, 0]);
    k.add('plain', new THREE.CylinderGeometry(0.4, 0.4, 0.17, 20), tint(BRASS, 0.6), [0, y, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    // prettier-ignore
    k.tube('plain', [[Math.sin(a) * 0.3, top, Math.cos(a) * 0.3], [Math.sin(a) * 0.36, top + 0.5, Math.cos(a) * 0.36],
      [Math.sin(a) * 0.74, top + 0.86, Math.cos(a) * 0.74], [Math.sin(a) * 0.82, top + 0.7, Math.cos(a) * 0.82]],
      (t) => 0.1 - 0.06 * t, 0x5a7470, 8, 6);
  }
  k.add('plain', new THREE.CylinderGeometry(0.62, 0.3, 0.8, 16), tint(0x4c6460, 0.8), [0, top + 0.42, 0]);
  k.box('plain', 1.5, 0.28, 1.5, tint(stone, 0.9), [0, h - 0.16, 0]);
  // where it is iron to iron with the roof
  for (const s of [-1, 1]) {
    k.bar('plain', [s * 0.3, top - 0.7, 0], [s * 2.1, h - 0.12, 0], 0.13, IRON);
    k.bar('plain', [0, top - 0.7, s * 0.3], [0, h - 0.12, s * 2.1], 0.13, IRON);
  }
  return k.group();
}

/** a position in the wall under the gallery: a brass grille over a sill, its number, the blind half down. `lit` = somebody's lamp is on behind it. Faces +z */
export function grille(n, lit) {
  const k = new Kit(),
    g = k.group.bind(k);
  k.box('plain', 1.5, 1.35, 0.05, lit ? tint(0x6a4a22, 1) : 0x0e0d14, [0, 1.75, 0.03]);
  if (lit) k.box('glow', 1.3, 0.5, 0.01, tint(0xffb45a, 0.95), [0, 1.45, 0.062]);
  for (const s of [-1, 1]) k.box('wood', 0.14, 2.35, 0.17, oak(0.55), [s * 0.82, 1.18, 0.085]);
  k.box('wood', 1.78, 0.2, 0.2, oak(0.6), [0, 2.4, 0.1]);
  k.box('wood', 1.78, 0.1, 0.22, oak(0.9), [0, 1.05, 0.11]);
  k.box('wood', 1.5, 1, 0.08, oak(0.4), [0, 0.5, 0.04]);
  for (const s of [-1, 1]) k.box('wood', 0.62, 0.78, 0.04, oak(0.62), [s * 0.35, 0.5, 0.09]);
  for (let i = 0; i < 9; i++) k.box('plain', 0.025, 1.28, 0.025, BRASS, [-0.66 + i * 0.165, 1.74, 0.13]);
  for (const y of [1.3, 1.75, 2.2]) k.box('plain', 1.5, 0.03, 0.03, BRASS, [0, y, 0.13]);
  if (n % 2 === 0) for (let i = 0; i < 6; i++) k.box('plain', 1.42, 0.11, 0.02, tint(0xc8b88a, 0.55 + 0.1 * (i % 2)), [0, 2.28 - i * 0.115, 0.08]);
  const o = g(),
    plate = new THREE.Group();
  o.userData.breaks = { kind: 'grille', n: [0, 1] };
  lettering(plate, String(n), bas({ color: 0xe8c878 }), 0, -0.002, 0.045);
  plate.rotation.y = Math.PI;
  plate.position.set(0, 2.4, 0.205);
  o.add(plate);
  return o;
}

/** the places on the floor: a brass square and a number in each, read by somebody walking east. [[x, z, number, fresh], ...] in metres, the floor at `y` */
export function floorNumbers(list, y) {
  const g = new THREE.Group(),
    k = new Kit(),
    old = bas({ color: 0xe0c47c }),
    red = bas({ color: 0xff4a2a });
  const flat = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0));
  for (const [x, z, n, fresh] of list) {
    const c = fresh ? 0xe84020 : 0xb89848,
      h = 0.5;
    for (const s of [-1, 1]) {
      k.box('plain', 0.05, 0.012, h * 2, c, [x + s * h, y + 0.012, z]);
      k.box('plain', h * 2, 0.012, 0.05, c, [x, y + 0.012, z + s * h]);
    }
    const o = new THREE.Group();
    lettering(o, String(n), fresh ? red : old, 0, 0, 0.052);
    o.applyMatrix4(flat);
    o.position.set(x, y + 0.02, z);
    g.add(o);
  }
  g.add(...k.group().children);
  return g;
}

/** bells hung in the roof: [[x, y (its lip), z, size, the ceiling], ...] */
export function roofBells(list) {
  const k = new Kit(),
    // prettier-ignore
    prof = [[0.02, 1.0], [0.16, 0.98], [0.25, 0.86], [0.29, 0.6], [0.36, 0.3], [0.5, 0.06], [0.54, 0], [0.47, 0.02], [0.3, 0.3],
      [0.2, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
  list.forEach(([x, y, z, s, top], i) => {
    const c = 0.7 + 0.5 * chance(i, 3);
    k.breaks = { kind: 'bell', n: null, solid: true };
    k.add(
      'plain',
      new THREE.LatheGeometry(prof, 12),
      (px, py) => tint(py < 0.12 ? 0xd8a848 : 0x9a6a30, c)(),
      [x, y, z],
      [0, 0, 0.05 * (chance(i, 1) - 0.5)],
      [s, s, s],
    );
    k.ball('plain', 0.1 * s, INK, [x, y + 0.04 * s, z]);
    k.bar('plain', [x, y + 0.04 * s, z], [x, top + 2.9, z], 0.018, INK); // from the clapper up through the crown, on past the ceiling's boards and a raised bay's
    // what made it one of theirs
    if (i % 3 === 0) k.add('glow', new THREE.TorusGeometry(0.4 * s, 0.014, 4, 16).rotateX(Math.PI / 2), 0x2fae9c, [x, y + 0.3 * s, z]);
  });
  return k.group();
}

/** brass tubes that carried slips from the doors to the counting board: [[points in metres], ...] */
export function slipTubes(list) {
  const k = new Kit();
  for (const pts of list) {
    const wall = pts.every((p) => p[2] === pts[0][2]) ? [0, 0, -0.26] : [-0.26, 0, 0]; // (they run a hand off it)
    for (let i = 0; i + 1 < pts.length; i++) {
      const A = new THREE.Vector3(...pts[i]),
        B = new THREE.Vector3(...pts[i + 1]),
        L = A.distanceTo(B),
        q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()),
        e = new THREE.Euler().setFromQuaternion(q);
      // in lengths of about two metres, each with its collar and its bracket: a length is shot out of the run
      const parts = Math.max(1, Math.round(L / 2.2));
      for (let j = 0; j < parts; j++) {
        const c = A.clone().lerp(B, (j + 0.5) / parts);
        k.breaks = { kind: 'tube', n: null, solid: true };
        k.add('plain', new THREE.CylinderGeometry(0.075, 0.075, L / parts, 10), 0xb8843a, c.toArray(), [e.x, e.y, e.z]);
        k.bar(
          'plain',
          c.toArray(),
          c
            .clone()
            .add(new THREE.Vector3(...wall))
            .toArray(),
          0.03,
          0x3a2a1c,
        );
        k.add('plain', new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), 0x6a4a20, c.toArray(), [e.x, e.y, e.z]);
      }
      k.ball('plain', 0.1, 0x8a6228, pts[i]);
    }
  }
  return k.group();
}

/** the rail under a high roof that a load runs on: 1 unit = a metre before the scenery's scale; the load hangs at x = 8.9, y = 11.2 (falls.js HUNG.cargo) */
/** `parts`: { rail, trolley } apart, the trolley built at x = 0, for one that travels */
export function makeHoist(parts = false) {
  const k = new Kit(),
    t = parts ? new Kit() : k,
    at = parts ? 0 : 8.9,
    rust = (i) => tint(chance(i, 2) < 0.4 ? 0x6a3a22 : 0x4a5258, 0.8 + 0.4 * chance(i, 7));
  for (const y of [11.32, 11.0]) k.box('plain', 16, 0.06, 0.3, rust(y), [8.9, y, 0]);
  k.box('plain', 16, 0.3, 0.06, rust(3), [8.9, 11.16, 0]);
  for (let i = 0; i < 5; i++) k.box('plain', 0.12, 0.3, 0.5, rust(i), [1.4 + i * 3.75, 11.42, 0]);
  t.box('plain', 0.8, 0.34, 0.5, 0x2a2c30, [at, 11.02, 0]);
  for (const x of [-0.26, 0.26])
    for (const z of [-0.2, 0.2]) t.add('plain', new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10).rotateX(Math.PI / 2), IRON, [at + x, 11.2, z]);
  t.add('plain', new THREE.CylinderGeometry(0.16, 0.16, 0.36, 10).rotateX(Math.PI / 2), 0x6a3a22, [at, 10.86, 0]);
  return parts ? { rail: k.group(), trolley: t.group() } : k.group();
}

/**
 * the front of the building as the yard sees it, over the low roofs: brick between stone piers, two rows of tall lit windows with the name between them, a cornice,
 * a stopped clock in the gable; and the lantern on the ridge.
 * F = { x (the face, looking toward -x), z0, z1, y0, y1, windows: [z, ...], rows: [[sill, tall], ...], name, nameY, clock: y, ridge: [x, y, z] }
 */
export function customsFront(F, M, slab) {
  const g = new THREE.Group(),
    k = new Kit(),
    { x, z0, z1, y0, y1 } = F,
    L = z1 - z0,
    zm = (z0 + z1) / 2,
    stone = 0xa89c94;
  // the brick, with a hole at every window that is one (the owner, 2026-12-27: "why can we not see through the upper windows when shot?")
  const [low, high] = F.rows[0],
    top = low + high,
    brick = (a, b, c, d) => g.add(slab(0.5, d - c, b - a, M.brick, x + 0.25, (c + d) / 2, (a + b) / 2)),
    cuts = [...(F.open ?? [])].sort((a, b) => a - b);
  brick(z0, z1, y0, low);
  brick(z0, z1, top, y1);
  [z0 - 0.7, ...cuts].forEach((z, i, all) => brick(z + 0.7, (all[i + 1] ?? z1 + 0.7) - 0.7, low, top));
  k.box('plain', 1.15, 0.36, L + 1.1, stone, [x, y1 + 0.1, zm]);
  k.box('plain', 0.8, 0.22, L + 0.6, tint(stone, 0.7), [x + 0.05, y1 - 0.19, zm]);
  for (let z = z0; z <= z1 + 0.1; z += L / 26) if (z < z1) k.box('plain', 0.55, 0.28, 0.42, tint(stone, 0.9), [x - 0.24, y1 - 0.44, z + L / 52]);
  for (const z of [z0 + 0.4, z1 - 0.4])
    for (let i = 0; y0 + i * 0.6 < y1 - 0.6; i++)
      k.box('plain', 0.62, 0.56, i % 2 ? 0.7 : 1, tint(stone, 0.8 + 0.2 * chance(i, z)), [x + 0.14, y0 + 0.3 + i * 0.6, z]);
  // the piers between the windows, from the low roofs to the cornice
  const at = [...F.windows].sort((a, b) => a - b);
  for (let i = 0; i + 1 < at.length; i++) {
    const z = (at[i] + at[i + 1]) / 2;
    k.box('plain', 0.3, y1 - y0 - 0.5, 0.86, tint(stone, 0.86), [x - 0.04, (y0 + y1 - 0.5) / 2, z]);
    k.box('plain', 0.46, 0.36, 1.12, stone, [x - 0.08, y1 - 0.72, z]);
  }
  for (const [sill, tall] of F.rows) {
    k.box('plain', 0.5, 0.26, L, tint(stone, 0.85), [x + 0.06, sill - 0.36, zm]);
    for (const z of F.windows) {
      const hole = sill === low && cuts.includes(z);
      if (hole) {
        for (const s of [-1, 1]) {
          k.box('plain', 0.3, tall + 0.5, 0.3, tint(stone, 0.95), [x + 0.04, sill + tall / 2, z + s * 0.85]);
          k.box('plain', 0.3, 0.25, 1.4, tint(stone, 0.95), [x + 0.04, sill + tall / 2 + s * (tall / 2 + 0.125), z]);
        }
      } else k.box('plain', 0.3, tall + 0.5, 2.0, tint(stone, 0.95), [x + 0.04, sill + tall / 2, z]);
      if (!hole) k.box('glow', 0.06, tall, 1.4, (px, py) => tint(0xffa850, 0.55 + 0.45 * (py / tall + 0.5))(), [x - 0.12, sill + tall / 2, z]);
      if (!hole) k.box('plain', 0.08, tall, 0.07, INK, [x - 0.14, sill + tall / 2, z]);
      for (let i = 1; i < 5 && !hole; i++) k.box('plain', 0.08, 0.06, 1.4, INK, [x - 0.14, sill + (tall * i) / 5, z]);
      k.box('plain', 0.5, 0.2, 2.3, stone, [x - 0.02, sill - 0.14, z]);
      k.box('plain', 0.46, 0.22, 2.2, stone, [x - 0.02, sill + tall + 0.16, z]);
      k.box('plain', 0.5, 0.52, 0.46, tint(stone, 1.15), [x - 0.06, sill + tall + 0.24, z]);
    }
  }
  // the clock: it stopped with all the others
  const face = (r, d, c, mat = 'plain') => k.add(mat, new THREE.CylinderGeometry(r, r, d, 28).rotateZ(Math.PI / 2), c, [x - 0.05, F.clock, zm]);
  face(1.75, 0.3, stone);
  face(1.52, 0.4, 0x8a5a24);
  face(1.36, 0.46, 0xf0cc88, 'glow');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.box('plain', 0.03, i % 3 ? 0.16 : 0.3, i % 3 ? 0.07 : 0.12, INK, [x - 0.3, F.clock + Math.cos(a) * 1.12, zm + Math.sin(a) * 1.12], [a, 0, 0]);
  }
  for (const [a, l, w] of [
    [2.02, 0.7, 0.16],
    [5.24, 1.02, 0.1],
  ])
    k.box('plain', 0.03, l, w, INK, [x - 0.32, F.clock + (Math.cos(a) * l) / 2.4, zm + (Math.sin(a) * l) / 2.4], [a, 0, 0]);
  // the lantern on the ridge: louvres, a cap, a vane
  const [rx, ry, rz] = F.ridge;
  k.box('plain', 3.2, 1.2, 3.2, stone, [rx, ry + 0.2, rz]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('plain', 0.36, 2.2, 0.36, tint(stone, 0.9), [rx + a * 1.2, ry + 1.9, rz + b * 1.2]);
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1]) {
      k.box('plain', 0.12, 0.05, 2.1, 0x4a3a34, [rx + s * 1.2, ry + 1.05 + i * 0.29, rz], [0, 0, s * 0.6]);
      k.box('plain', 2.1, 0.05, 0.12, 0x4a3a34, [rx, ry + 1.05 + i * 0.29, rz + s * 1.2], [s * -0.6, 0, 0]);
    }
  k.box('glow', 1.6, 1.8, 1.6, 0x1f8f82, [rx, ry + 1.9, rz]); // (whatever is in there is not the watchman)
  k.box('plain', 3.3, 0.26, 3.3, stone, [rx, ry + 3.1, rz]);
  k.add('plain', new THREE.SphereGeometry(1.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4f8a78, [rx, ry + 3.2, rz], [0, 0, 0], [1, 1.15, 1]);
  k.bar('plain', [rx, ry + 4.8, rz], [rx, ry + 7.2, rz], 0.08, INK);
  k.bar('plain', [rx - 0.9, ry + 6.4, rz], [rx + 0.9, ry + 6.4, rz], 0.06, INK);
  // the name on its dark band
  const px = 0.25;
  k.box('plain', 0.34, 1.7, F.name.length * px * 5.9 + 1.6, 0x241c26, [x - 0.12, F.nameY, zm]);
  for (const s of [-1, 1]) k.box('plain', 0.44, 0.14, F.name.length * px * 5.9 + 1.8, 0xb8843a, [x - 0.12, F.nameY + s * 0.86, zm]);
  g.add(...k.group().children);
  const name = new THREE.Group();
  lettering(name, F.name, bas({ color: 0xf0d090 }), 0, 0, px);
  name.rotation.y = Math.PI / 2;
  name.position.set(x - 0.32, F.nameY, zm);
  g.add(name);
  return g;
}
