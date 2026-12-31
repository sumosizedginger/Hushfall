// TWO DOORS ANYBODY CAN SEE (2026-12-25, Customs Hall; the owner: "modern players need a true tease"). The dead-letter office, shut by a rolling grille one looks
// through, and the steel door of the seven forms (formdoor.js). Neither is a crack in a wall: the prize or the way in stands in plain sight, and the other half of
// it is somewhere else in the house. Here: the hole in the wall both stand in, the grille, and the room behind it. The strip of quay behind the bond store too.
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { lam } from './models.js';
import { lettering } from './models_quay.js';
import { Kit, chance } from './props_quay.js';

/** the openings, metres: how wide and how high, and how deep in the wall the door hangs */
export const HATCH = Object.freeze({
  grille: { w: 1.7, h: 2.35, deep: 0.42 },
  forms: { w: 1.56, h: 2.6, deep: 0.14 },
  shop: { w: 1.8, h: 2.4, deep: 0.3 },
  wax: { w: 1.5, h: 2.3, deep: 0.1 },
  pour: { w: 1.5, h: 2.05, deep: 0.4 },
  lamplit: { w: 1.3, h: 2.15, deep: 0.12 },
  strokes: { w: 1.3, h: 2.2, deep: 0.12 },
  ticket: { w: 1.6, h: 2.3, deep: 0.3 }, // (ferryrooms.js)
  drain: { w: 1.5, h: 2, deep: 0.46 },
  cold: { w: 1.4, h: 2.15, deep: 0.16 }, // (towerrooms.js)
  ringers: { w: 1.4, h: 2.2, deep: 0.16 },
});
const STEEL = 0x8a909c,
  DARK = 0x24262e,
  OAK = 0x4a3222,
  BRASS = 0xb8843a;

/** the way off the wall on the side one comes from (the panel's cells lie behind it) */
export function frontOf(s) {
  const [cx, cz] = s.panel,
    [rx, rz] = s.cells[0];
  return [cx - rx, cz - rz];
}
/** a Kit that stands on the floor before the panel: +z off the wall, x along it */
export function hatchKit(map, s, tex) {
  const S = map.cell,
    n = frontOf(s),
    k = new Kit(tex),
    at = [(s.panel[0] + 0.5 + n[0] / 2) * S, map.floor(...s.panel), (s.panel[1] + 0.5 + n[1] / 2) * S],
    yaw = Math.atan2(n[0], n[1]);
  k.home = () => k.place(at, [0, yaw, 0]);
  k.home();
  return { k, at, yaw, n };
}
/** words on something that hatchKit put up, read from the front */
export function sign(g, { at, yaw }, text, color, x, y, z, px, lit = false) {
  const o = new THREE.Group();
  lettering(o, text, lit ? new THREE.MeshBasicMaterial({ color }) : lam({ color }), 0, 0, px); // (`lit`: read in the dark as well)
  o.rotation.y = yaw + Math.PI;
  o.position.set(at[0] + Math.cos(yaw) * x + Math.sin(yaw) * z, at[1] + y, at[2] - Math.sin(yaw) * x + Math.cos(yaw) * z);
  g.add(o);
}

/** the rolling grille: rods across it, links between them as bricks lie, a bar at its foot, a plate that says where it is opened. { still, moving, up } */
export function rollingGrille(map, s, tex) {
  const { w, h, deep } = HATCH.grille,
    base = hatchKit(map, s, tex),
    F = base.k,
    G = hatchKit(map, s, tex).k,
    BARS = 8;
  // upright bars from top to bottom, few across: links set like bricks were taken for a brick wall as soon as one stood close (seen in the game, 2026-12-25)
  for (let i = 0; i < BARS; i++) G.box('plain', 0.034, h - 0.1, 0.034, STEEL, [(i - (BARS - 1) / 2) * (w / BARS), h / 2 + 0.05, -deep]);
  for (let j = 1; j <= 4; j++) G.box('plain', w + 0.06, 0.045, 0.02, 0x676d7a, [0, 0.1 + (j * (h - 0.16)) / 4, -deep + 0.012]);
  G.box('plain', w + 0.06, 0.12, 0.05, DARK, [0, 0.06, -deep]);
  for (const x of [-0.5, 0.5]) G.box('plain', 0.2, 0.03, 0.05, BRASS, [x, 0.1, -deep + 0.04]);
  // no lock on it, and it says so: whoever tries the bars reads where they are worked from
  G.box('plain', 1.4, 0.46, 0.024, BRASS, [0, 1.2, -deep + 0.03]);
  G.box('plain', 1.34, 0.4, 0.03, 0x171a22, [0, 1.2, -deep + 0.032]);
  const words = new THREE.Group();
  sign(words, base, 'OPENED FROM', 0xfff0cc, 0, 1.295, -deep + 0.054, 0.0176);
  sign(words, base, 'READING ROOM', 0xfff0cc, 0, 1.11, -deep + 0.054, 0.0176);
  // what stays: the two rails it runs in, the drum it rolls up on, oak round the hole, the counter's edge worn by elbows
  for (const u of [-1, 1]) {
    F.box('plain', 0.06, h, 0.1, DARK, [u * (w / 2 - 0.02), h / 2, -deep]);
    F.box('wood', 0.17, h + 0.12, 0.1, OAK, [u * (w / 2 + 0.085), (h + 0.12) / 2, 0.05]);
    F.box('wood', 0.23, 0.22, 0.14, OAK, [u * (w / 2 + 0.085), 0.11, 0.06]);
  }
  F.box('wood', w + 0.5, 0.2, 0.13, OAK, [0, h + 0.12, 0.06]);
  F.box('plain', w + 0.56, 0.04, 0.18, BRASS, [0, h + 0.24, 0.07]);
  F.add('plain', new THREE.CylinderGeometry(0.13, 0.13, w, 14).rotateZ(Math.PI / 2), 0x3a3c46, [0, h - 0.02, -deep - 0.04]);
  F.box('plain', w, 0.03, 0.5, 0x5a4a3a, [0, 0.015, -0.3]);
  const [still, moving] = [F.group(), G.group()];
  moving.add(words);
  mergeStatic(moving);
  return { still, moving, up: h - 0.1 };
}

/** the office behind it: a wall of pigeon-holes nobody ever emptied, sacks, and what no longer fitted */
export function letterRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    S = map.cell,
    far = -S * (1 + s.cells.length), // the back wall
    wide = 5.5,
    cols = 17,
    rows = 7,
    [cw, ch] = [wide / cols, 0.33],
    paper = (a, b) => [0.86, 0.78, 0.58].map((c) => c * (0.62 + 0.42 * chance(a, b)));
  k.box('wood', wide + 0.16, rows * ch + 0.2, 0.04, 0x2a1c14, [0, 0.3 + (rows * ch) / 2, far + 0.03]);
  for (let i = 0; i <= cols; i++) k.box('wood', 0.03, rows * ch, 0.34, 0x5e4028, [(i - cols / 2) * cw, 0.3 + (rows * ch) / 2, far + 0.19]);
  for (let j = 0; j <= rows; j++) k.box('wood', wide + 0.05, 0.03, 0.36, 0x6a482e, [0, 0.3 + j * ch, far + 0.19]);
  k.box('wood', wide + 0.2, 0.3, 0.42, 0x3e2a1c, [0, 0.15, far + 0.22]);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const c = chance(i * 5 + 1, j * 3 + 2),
        x = (i + 0.5 - cols / 2) * cw,
        y = 0.32 + j * ch;
      if (c < 0.1) continue;
      const tall = 0.08 + 0.18 * chance(i, j + 40); // a bundle, tied with string; and here and there one sticks out
      k.box('plain', cw * 0.74, tall, 0.2, paper(i, j), [x, y + tall / 2, far + 0.2 + 0.05 * c], [0, 0.12 * (c - 0.5), 0]);
      k.box('plain', 0.018, tall + 0.006, 0.206, 0x7a2c22, [x, y + tall / 2, far + 0.2 + 0.05 * c], [0, 0.12 * (c - 0.5), 0]);
      if (c > 0.72) k.box('plain', cw * 0.6, 0.008, 0.26, paper(j, i), [x, y + tall + 0.012, far + 0.31], [0.35, 0.3 * (c - 0.8), 0]);
    }
  // three sacks of it by the west wall, one of them burst
  const sack = (x, z, r, tall, c) =>
    k.sheet('plain', 14, 9, (u, v) => {
      const a = -u * Math.PI * 2,
        q = r * Math.sin(Math.PI * Math.min(1, 0.14 + v * 0.8)) ** 0.5 * (1 + 0.06 * Math.sin(a * 5 + v * 5));
      return [x + Math.sin(a) * q * 1.1, 0.01 + v * tall, z + Math.cos(a) * q];
    }, (u, v) => [0.5, 0.43, 0.28].map((q) => q * c * (0.8 + 0.3 * chance(Math.round(u * 14), Math.round(v * 9))))); // prettier-ignore
  sack(-2.45, far + 1.0, 0.36, 0.95, 1);
  sack(-2.3, far + 1.8, 0.33, 0.78, 0.86);
  sack(2.5, far + 0.95, 0.38, 0.9, 0.94);
  for (let i = 0; i < 70; i++) {
    // on the floor: thickest at the sacks and under the shelves, a path left to the middle
    const u = chance(i, 11) * 2 - 1,
      v = chance(i, 12) ** 1.8,
      x = Math.sign(u) * (0.75 + 2 * Math.abs(u) ** 0.7),
      z = far + 0.5 + v * 2.9;
    k.box('plain', 0.17, 0.004, 0.11, paper(i, 13), [x, 0.012 + 0.012 * chance(i, 14), z], [0.05 * chance(i, 15), chance(i, 16) * 6.3, 0]);
    if (i % 3 === 0) k.box('plain', 0.03, 0.005, 0.03, 0x8a2c20, [x + 0.05, 0.028, z + 0.02], [0, chance(i, 16) * 6.3, 0]);
  }
  const g = k.group();
  for (const m of g.children) m.userData.dressing = true; // (no ground: floor truth)
  return g;
}

/** the room behind the seven forms: a hook for every number up to hers. All of them are empty but the last */
export function hookRoom(map, s, tex, shelf) {
  const base = hatchKit(map, s, tex),
    { k } = base,
    far = -map.cell * (1 + s.cells.length) + 0.02,
    [cols, rows, first] = [8, 3, 190],
    [dx, dy] = [0.52, 0.56],
    g = new THREE.Group(),
    spot = (i) => [((i % cols) - (cols - 1) / 2) * dx, 2.3 - Math.floor(i / cols) * dy];
  k.box('wood', cols * dx + 0.22, rows * dy + 0.24, 0.05, OAK, [0, 1.8, far + 0.025]);
  for (const u of [-1, 1]) {
    k.box('plain', cols * dx + 0.3, 0.05, 0.09, BRASS, [0, 1.8 + u * ((rows * dy) / 2 + 0.12), far + 0.045]);
    k.box('plain', 0.05, rows * dy + 0.28, 0.09, BRASS, [u * ((cols * dx) / 2 + 0.13), 1.8, far + 0.045]);
  }
  for (let i = 0; i < cols * rows; i++) {
    const [x, y] = spot(i),
      hers = first + i === 213;
    k.box('plain', 0.3, 0.13, 0.014, hers ? 0x8a2418 : 0x1c1e26, [x, y + 0.12, far + 0.056]);
    sign(g, base, String(first + i), hers ? 0xffe6b0 : 0xc8a468, x, y + 0.12, far + 0.066, 0.0155);
    k.bar('plain', [x, y - 0.0, far + 0.05], [x, y - 0.02, far + 0.13], 0.018, STEEL);
    k.bar('plain', [x, y - 0.02, far + 0.13], [x, y + 0.03, far + 0.145], 0.018, STEEL);
  }
  const [x, y] = spot(213 - first);
  k.add('glow', new THREE.CylinderGeometry(0.125, 0.125, 0.014, 20).rotateX(Math.PI / 2), 0xe0a040, [x, y - 0.15, far + 0.125], [0.06, 0, 0]);
  k.add('plain', new THREE.TorusGeometry(0.125, 0.012, 6, 20), BRASS, [x, y - 0.15, far + 0.13], [0.06, 0, 0]);
  sign(g, base, '213', 0x3a1c10, x, y - 0.15, far + 0.142, 0.0145);
  g.add(...k.group().children);
  for (const m of g.children) m.traverse((o) => (o.userData.dressing = true));
  for (const u of [-1, 1]) {
    const o = shelf(tex, u + 5, u > 0),
      S = map.cell,
      [cx, cz] = s.cells[s.cells.length - 1];
    o.position.set((cx + 0.5 + u * 1.5) * S - u * 0.3, map.floor(...s.panel), (cz + 0.1) * S);
    o.rotation.y = (-u * Math.PI) / 2;
    g.add(o);
  }
  return g;
}

/** the excise man's own bit of quay behind the bond store: a railing, a chair with its back to the wall, a bottle on a crate, a line in the water */
export function exciseQuay(tex, { x, y, z }) {
  // x = the edge over the sea, z = the middle of it; the building stands at x + 2
  const k = new Kit(tex),
    wood = 0x7a5a3a,
    iron = 0x3a3c46;
  const post = (px, pz) => {
    k.box('plain', 0.07, 1.02, 0.07, iron, [px, y + 0.51, pz]);
    k.ball('plain', 0.06, BRASS, [px, y + 1.05, pz], [1, 1, 1], 8);
  };
  k.breaks = { kind: 'rail', n: [1, 0] };
  for (const s of [-2.9, -0.98, 0.98, 2.9]) post(x + 0.1, z + s);
  for (const h of [0.5, 0.98]) k.box('plain', 0.045, 0.045, 5.8, iron, [x + 0.1, y + h, z]);
  // the post he hung his things on: the oilskin, his vest over it (what one can take), his cap. From the store it is a man who stands there and looks out to sea
  k.breaks = { kind: 'board', n: [1, 0] };
  k.box('wood', 0.09, 1.72, 0.09, 0x5e4028, [x + 0.92, y + 0.86, z]);
  k.box('wood', 0.07, 0.07, 0.86, 0x6a482e, [x + 0.9, y + 1.47, z]);
  k.breaks = { kind: 'litter', n: [1, 0] };
  const oil = [0.78, 0.56, 0.16];
  k.add('plain', new THREE.CylinderGeometry(0.25, 0.37, 1.02, 12, 3, true), oil, [x + 0.8, y + 0.97, z], [0, 0, 0], [0.5, 1, 1]);
  k.ball('plain', 0.26, oil, [x + 0.8, y + 1.45, z], [0.52, 0.42, 1.02], 10);
  k.add('plain', new THREE.CylinderGeometry(0.13, 0.17, 0.11, 10), oil.map((c) => c * 0.72), [x + 0.86, y + 1.57, z]); // prettier-ignore
  for (const u of [-1, 1]) {
    k.add('plain', new THREE.CylinderGeometry(0.085, 0.115, 0.74, 8), oil.map((c) => c * 0.88), [x + 0.82, y + 1.13, z + u * 0.4], [u * -0.16, 0, 0]); // prettier-ignore
    k.add('plain', new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8), 0x3a2a1a, [x + 0.82, y + 0.78, z + u * 0.457], [u * -0.16, 0, 0]);
  }
  k.breaks = { kind: 'litter', n: [1, 0] };
  k.add('plain', new THREE.CylinderGeometry(0.2, 0.155, 0.1, 14), 0x1e2638, [x + 0.92, y + 1.8, z], [0, 0, 0.08]);
  k.add('plain', new THREE.CylinderGeometry(0.158, 0.15, 0.075, 14), 0x121622, [x + 0.92, y + 1.715, z], [0, 0, 0.08]);
  k.add('plain', new THREE.CylinderGeometry(0.155, 0.155, 0.02, 14, 1, false, 0, Math.PI), 0x0c0c12, [x + 0.8, y + 1.69, z], [0, Math.PI, 0.18]);
  k.ball('plain', 0.03, BRASS, [x + 0.765, y + 1.73, z], [1, 1, 1], 8);
  // the chair
  k.breaks = { kind: 'board', n: [-1, 0] };
  k.place([x + 1.2, y, z + 1.75], [0, -Math.PI / 2 + 0.3, 0]);
  k.box('wood', 0.46, 0.05, 0.44, wood, [0, 0.45, 0]);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) k.box('wood', 0.05, b < 0 ? 1.02 : 0.45, 0.05, wood, [a * 0.2, b < 0 ? 0.51 : 0.225, b * 0.19], [b < 0 ? -0.08 : 0, 0, 0]);
  for (const h of [0.66, 0.8, 0.94]) k.box('wood', 0.38, 0.08, 0.025, 0x8a6844, [0, h, -0.22 - (h - 0.5) * 0.06]);
  // a crate for a table: the bottle, the glass, his cards
  k.breaks = { kind: 'board', n: [-1, 0] };
  k.place([x + 1.4, y, z + 2.5], [0, 0.2, 0]);
  k.box('wood', 0.5, 0.42, 0.44, 0x6a4c30, [0, 0.21, 0]);
  k.breaks = { kind: 'litter', n: [-1, 0] };
  k.add('plain', new THREE.CylinderGeometry(0.045, 0.05, 0.2, 9), 0x2c5a3a, [-0.08, 0.52, 0.05]);
  k.add('plain', new THREE.CylinderGeometry(0.016, 0.02, 0.1, 7), 0x2c5a3a, [-0.08, 0.67, 0.05]);
  k.add('plain', new THREE.CylinderGeometry(0.032, 0.026, 0.08, 8), 0xb8c8c0, [0.09, 0.46, -0.04]);
  for (let i = 0; i < 4; i++) k.box('plain', 0.07, 0.003, 0.1, 0xd8ccb0, [0.08 + 0.03 * i, 0.424 + 0.003 * i, 0.13], [0, 0.4 * i, 0]);
  // the rod over the railing: it nods into the hole where the glass was
  k.breaks = { kind: 'litter', n: [-1, 0] };
  k.place();
  const rod = [[0.8, 0.35, 1.5], [0.1, 1.0, 1.3], [-1.1, 1.95, 0.95], [-1.9, 2.15, 0.7]].map((p) => [x + p[0], y + p[1], z + p[2]]); // prettier-ignore
  k.tube('plain', rod, (t) => 0.022 - 0.014 * t, 0x9a7a48, 14, 6);
  k.tube('plain', [[x - 1.9, y + 2.15, z + 0.7], [x - 2.0, y + 1, z + 0.68], [x - 2.05, y - 1.1, z + 0.68]], 0.006, 0xd8d8e0, 4, 4); // prettier-ignore
  k.breaks = null;
  return k.group();
}
