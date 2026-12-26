// TWO DOORS THE LAMPS OF THE HILL OPEN (level 5, 2026-12-25; the owner: "modern players need a true tease"). On the terrace a door under a dead street lamp, beside
// the only lit window of the row, with a board that says when it opens: light that lamp and you know what every other one on this hill is for. Beside the last steps
// a door with nine chalk strokes on it and somebody walking up and down behind the curtain: each lamp that burns crosses one out (engine/hill.js, the map's triggers).
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { HATCH, hatchKit, sign } from './deadletters.js';
import { Kit, chance } from './props_quay.js';

const OAK = [0.62, 0.5, 0.42],
  wood = (k) => () => OAK.map((v) => v * k),
  IRON = 0x34323c,
  CHALK = 0xe8e4d8,
  LIT = [1.25, 0.7, 0.27];

/** a door of boards on one hinge, in its frame. `dress(k, w, h)` puts on the leaf what only this one wears */
function boardDoor(map, s, tex, { w, h, deep }, paint, dress) {
  const base = hatchKit(map, s, tex),
    F = base.k,
    k = new Kit(tex),
    n = 5;
  k.place([0, 0, 0]); // (the leaf's own space: its hinge is the axis at x = 0, it runs to x = w)
  for (let i = 0; i < n; i++)
    k.box('wood', w / n - 0.012, h - 0.03, 0.06, () => OAK.map((v, j) => v * paint[j] * (0.85 + 0.3 * chance(i, 5))), [((i + 0.5) * w) / n, h / 2, 0]);
  for (const y of [0.32, h - 0.34]) {
    k.box('wood', w - 0.06, 0.16, 0.035, wood(0.5), [w / 2, y, 0.045]);
    k.box('plain', 0.62, 0.055, 0.02, IRON, [0.33, y, 0.07]);
  }
  k.ball('plain', 0.05, 0xb99a58, [w - 0.13, 1.02, 0.09], [1, 1, 1], 8);
  dress(k, w, h);
  const leaf = k.group();
  mergeStatic(leaf);
  const pivot = new THREE.Group();
  pivot.add(leaf);
  pivot.position.set(
    base.at[0] - (Math.cos(base.yaw) * w) / 2 - Math.sin(base.yaw) * deep,
    base.at[1],
    base.at[2] + (Math.sin(base.yaw) * w) / 2 - Math.cos(base.yaw) * deep,
  );
  pivot.rotation.y = base.yaw;
  for (const u of [-1, 1]) F.box('wood', 0.18, h + 0.12, 0.16, wood(0.62), [u * (w / 2 + 0.09), (h + 0.12) / 2, 0.05]);
  F.box('wood', w + 0.5, 0.2, 0.2, wood(0.66), [0, h + 0.13, 0.06]);
  F.box('plain', w + 0.3, 0.1, 0.42, 0x8a8496, [0, 0.03, 0.1]);
  const moving = new THREE.Group();
  moving.add(pivot);
  return { base, F, pivot, moving, leaves: [{ o: pivot, shut: base.yaw, by: 1.75 }] };
}
/** a window with light behind a curtain, on the wall at `x` along it: { x, y (its middle), w, h } */
const PANE = Object.freeze({ y: 1.72, w: 1.16, h: 1.3 });
function litWindow(k, x) {
  const { y, w, h } = PANE;
  k.box('glow', w, h, 0.02, LIT, [x, y, 0.02]);
  for (const u of [-1, 1]) {
    k.box('wood', 0.13, h + 0.2, 0.12, wood(0.7), [x + u * (w / 2 + 0.05), y, 0.06]);
    // the curtain: what hangs in folds at both sides is darker than the light through it
    for (let i = 0; i < 3; i++) k.box('glow', 0.07, h, 0.012, [0.74 - 0.12 * i, 0.3 - 0.05 * i, 0.12], [x + u * (w / 2 - 0.04 - i * 0.085), y, 0.034]);
  }
  k.box('wood', w + 0.34, 0.14, 0.14, wood(0.74), [x, y + h / 2 + 0.06, 0.07]);
  k.box('wood', w + 0.4, 0.1, 0.24, wood(0.8), [x, y - h / 2 - 0.05, 0.1]);
  k.box('wood', 0.045, h, 0.03, wood(0.4), [x, y, 0.06]);
  k.box('wood', w, 0.045, 0.03, wood(0.4), [x, y + 0.16, 0.06]);
}

/** the door under the lamp: a bolt as long as itself, and the board over it */
export function lampDoor(map, s, tex) {
  const W = HATCH.lamplit,
    r = boardDoor(map, s, tex, W, [0.7, 1.15, 1.25], (k, w) => {
      k.box('plain', w - 0.12, 0.09, 0.06, 0x8a8c94, [w / 2 + 0.08, 1.3, 0.1]);
      for (const x of [0.3, 0.7, w - 0.1]) k.box('plain', 0.09, 0.2, 0.1, IRON, [x, 1.3, 0.08]);
    }),
    { F, base } = r,
    still = new THREE.Group();
  litWindow(F, 1.92);
  F.box('wood', 2.04, 0.9, 0.12, wood(0.44), [0, 3.95, -0.06]); // (a beam from the room's own ceiling up to the eaves of the house)
  F.box('wood', 2.86, 1.16, 0.06, wood(0.36), [0, W.h + 0.86, 0.12]);
  F.box('plain', 2.74, 1.04, 0.02, 0x141a24, [0, W.h + 0.86, 0.16]);
  // (six short words in two lines were a row of dots from across the square: three words, as large as the board)
  // (each drawn four times, a little apart: strokes as thin as the font's lose half their pixels at thirty metres)
  for (const [u, v, z] of [[-1, -1, 0.176], [1, -1, 0.186], [-1, 1, 0.196], [1, 1, 0.206]]) {
    sign(still, base, 'LIGHT', 0xffe2a0, u * 0.014, W.h + 1.1 + v * 0.014, z, 0.047, true);
    sign(still, base, 'THE LAMP', 0xffe2a0, u * 0.014, W.h + 0.62 + v * 0.014, z, 0.047, true);
  } // prettier-ignore
  still.add(...F.group().children);
  return { still, moving: r.moving, leaves: r.leaves };
}
/** the lamplighters' room: his table, his cans, and on the wall the hill as he drew it, with a cross for every lamp */
export function lampRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 2 + 0.02,
    [mx, my] = [0.95, 1.5],
    at = ([x, , z]) => [mx + (x - 55) * 0.0165, my - (z - 88) * 0.0125];
  k.box('wood', 1.62, 1.34, 0.04, wood(0.5), [mx, my, far + 0.02]);
  k.box('plain', 1.5, 1.22, 0.012, 0xe2d2a4, [mx, my, far + 0.046]);
  const pts = map.hill.lamps.map(at),
    line = (a, b, r, c, z) => k.bar('plain', [...a, far + z], [...b, far + z], r, c);
  for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i], 0.014, 0x6a4a34, 0.056);
  for (const [x, y] of pts) for (const u of [-1, 1]) line([x - 0.045, y - 0.045 * u], [x + 0.045, y + 0.045 * u], 0.02, 0xb02a1c, 0.062);
  k.ball('plain', 0.05, 0x2a8a5a, [...at([80, 0, 124]).map((v, i) => v + (i ? -0.02 : 0.1)), far + 0.06], [1, 1, 0.2], 10);
  // a shelf of cans, the long poles in the corner
  k.box('wood', 0.42, 0.05, 1.5, wood(0.7), [-0.78, 1.05, far + 1]);
  for (let i = 0; i < 5; i++)
    k.add('plain', new THREE.CylinderGeometry(0.09, 0.11, 0.26, 9), [0x7a6a48, 0x8a4a30, 0x4a5a5a][i % 3], [-0.78, 1.21, far + 0.42 + i * 0.29]);
  for (let i = 0; i < 3; i++) k.bar('wood', [2.6 - i * 0.12, 0.03, far + 0.5], [2.84 - i * 0.05, 2.7, far + 0.12], 0.04, wood(0.9));
  return dressed(k);
}

/** the door with a stroke for every lamp it waits for (`strokes` of the secret). What crosses them out hangs on the leaf, hidden, each with its number in `userData.stroke` (Watch shows them) */
export function strokeDoor(map, s, tex) {
  const W = HATCH.strokes,
    N = s.strokes ?? map.hill.lamps.length,
    x = (i) => 0.2 + (i * (W.w - 0.4)) / (N - 1),
    y = 1.42,
    r = boardDoor(map, s, tex, W, [0.75, 0.62, 0.9], (k, w) => {
      for (let i = 0; i < N; i++) k.box('plain', 0.06, 0.44 - 0.05 * chance(i, 2), 0.008, CHALK, [x(i), y, 0.036], [0, 0, 0.16 * (chance(i, 3) - 0.5)]);
      // over them, in the same chalk, what is being counted: a street lamp
      const c = (a, b) => k.bar('plain', [w / 2 + a[0], a[1], 0.036], [w / 2 + b[0], b[1], 0.036], 0.034, CHALK);
      c([0, 1.7], [0, 1.88]);
      c([-0.1, 1.7], [0.1, 1.7]);
      for (const u of [-1, 1]) {
        c([u * 0.05, 1.88], [u * 0.1, 2.04]);
        c([u * 0.14, 2.04], [0, 2.13]);
        for (const q of [-0.05, 0.01, 0.07]) c([u * 0.18, 1.97 + q], [u * 0.28, 1.97 + q * 2.4]); // (it is lit)
      }
      c([-0.05, 1.88], [0.05, 1.88]);
      c([-0.14, 2.04], [0.14, 2.04]);
    });
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.034, 0.01), new THREE.MeshBasicMaterial({ color: 0xffb450 }));
    m.position.set(x(i), y, 0.046);
    m.rotation.z = 0.75;
    m.visible = false;
    m.userData = { stroke: i, keep: true };
    r.pivot.add(m);
  }
  litWindow(r.F, -1.9);
  return { still: r.F.group(), moving: r.moving, leaves: r.leaves };
}
/** nobody: a stove, a kettle, one cup poured, the chair pushed back, and the window on the far side standing open over the sea */
export function watchRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 4 + 0.02;
  // the window: night behind it, both casements swung in
  k.box('glow', 1.2, 1.3, 0.02, [0.1, 0.11, 0.24], [0.3, 1.6, far + 0.01]);
  k.box('glow', 1.2, 0.3, 0.022, [0.5, 0.13, 0.12], [0.3, 1.1, far + 0.012]);
  for (const u of [-1, 1]) {
    k.box('wood', 0.12, 1.5, 0.14, wood(0.7), [0.3 + u * 0.66, 1.6, far + 0.07]);
    k.box('wood', 0.05, 1.3, 0.6, wood(0.8), [0.3 + u * 0.7, 1.6, far + 0.42], [0, u * -0.25, 0]);
  }
  k.box('wood', 1.6, 0.1, 0.3, wood(0.8), [0.3, 0.9, far + 0.14]);
  k.box('wood', 1.5, 0.12, 0.14, wood(0.7), [0.3, 2.3, far + 0.07]);
  // the stove with the kettle on it
  k.add('plain', new THREE.CylinderGeometry(0.32, 0.36, 0.8, 12), 0x26242c, [2.4, 0.42, far + 0.6]);
  k.box('glow', 0.02, 0.18, 0.26, [1.3, 0.45, 0.12], [2.045, 0.36, far + 0.6]);
  k.add('plain', new THREE.CylinderGeometry(0.07, 0.07, 2.3, 8), 0x26242c, [2.5, 1.95, far + 0.5]);
  k.ball('plain', 0.17, 0x9a5a34, [2.32, 0.95, far + 0.7], [1, 0.8, 1], 10);
  k.bar('plain', [2.18, 0.95, far + 0.76], [2.02, 1.06, far + 0.82], 0.035, 0x9a5a34);
  // his table under the curtained window, one cup, a burnt match for every lamp
  k.box('wood', 1.2, 0.06, 0.7, wood(0.9), [-2.2, 0.76, far + 1.2]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('wood', 0.07, 0.74, 0.07, wood(0.6), [-2.2 + a * 0.52, 0.37, far + 1.2 + b * 0.28]);
  k.add('plain', new THREE.CylinderGeometry(0.05, 0.04, 0.1, 9), 0xd8d0c0, [-1.95, 0.84, far + 1.1]);
  for (let i = 0; i < (s.strokes ?? 9); i++)
    k.box('plain', 0.012, 0.01, 0.09, i % 4 ? 0x2a2420 : 0x8a7a5c, [-2.6 + i * 0.05, 0.795, far + 1.3], [0, 0.2 * (chance(i, 4) - 0.5), 0]);
  return dressed(k);
}
const dressed = (k) => {
  const g = k.group();
  for (const m of g.children) m.userData.dressing = true; // (no ground: floor truth)
  return g;
};

/** somebody from the knee up, dark against a curtain */
function figure() {
  const s = new THREE.Shape();
  s.moveTo(-0.2, -0.64);
  s.lineTo(-0.23, 0.02);
  s.quadraticCurveTo(-0.24, 0.24, -0.06, 0.28);
  s.absarc(0, 0.4, 0.115, Math.PI * 1.3, -Math.PI * 0.3, true);
  s.quadraticCurveTo(0.24, 0.24, 0.23, 0.02);
  s.lineTo(0.2, -0.64);
  return new THREE.ShapeGeometry(s, 6);
}
const PACE = 5.2; // seconds from one side of the window to the other and back
/** what moves on that door and in that window: the strokes crossed out, and whoever waits, until the last lamp burns. */
export class Watch {
  constructor(into, map, lvl) {
    const s = map.secrets.find((q) => q.look === 'strokes');
    if (!s) return;
    const { at, yaw } = hatchKit(map, s, {});
    this.crossed = [];
    lvl.doorViews?.get(s.panel.join(','))?.traverse((o) => o.userData.stroke !== undefined && (this.crossed[o.userData.stroke] = o));
    this.who = new THREE.Mesh(figure(), new THREE.MeshBasicMaterial({ color: 0x3a1808 }));
    this.who.rotation.y = yaw;
    Object.assign(this, { at, c: Math.cos(yaw), s: Math.sin(yaw) });
    into.add(this.who);
  }
  /** `lit` = how many lamps burn, `t` = seconds */
  update(lit, t) {
    if (!this.who) return;
    this.crossed.forEach((m, i) => (m.visible = i < lit));
    const turn = Math.sin((t / PACE) * Math.PI * 2),
      x = -1.9 + 0.33 * Math.max(-1, Math.min(1, turn * 1.35)), // (he stops for a moment at each end)
      going = Math.abs(turn) < 0.74;
    this.who.visible = lit < this.crossed.length;
    this.who.scale.x = going ? 0.8 : 1; // from the side, and then square to the glass: he looks out
    this.who.position.set(
      this.at[0] + this.c * x + this.s * 0.045,
      this.at[1] + PANE.y + (going ? 0.02 * Math.abs(Math.sin(t * 5)) : 0),
      this.at[2] - this.s * x + this.c * 0.045,
    );
  }
}
