// THE HIDING PLACES OF THE BELL TOWER (2026-12-31, level 8), each of them in plain sight: Warden Calder's cupboard at the foot of the stair, with frost creeping out under
// its door; the ringers' room, whose door goes up when the one rope that still hangs low is pulled; and the stump of a pier out in the well, with a lamp on it. Doors for
// levelmesh.js as in deadletters.js; the rope is a switch (works_list.js ownSwitch).
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { HATCH, hatchKit, sign } from './deadletters.js';
import { Kit, chance } from './props_quay.js';
import { oldBell, rope, tint } from './towerkit.js';

const OAK = 0x5a3e2a,
  IRON = 0x3a3e48,
  BRASS = 0xc08a3a,
  ICE = [0.62, 0.9, 1.06],
  STONE = 0x8a93a8,
  TWO = 2 * Math.PI;
const still = (k) => {
  const g = k.group();
  for (const m of g.children) m.userData.dressing = true;
  return g;
};
/** an icicle, its foot (the thick end) at `p` */
const icicle = (k, p, l, r) =>
  k.add('plain', new THREE.ConeGeometry(r, l, 6), (_x, y) => ICE.map((c) => c * (0.75 + 0.5 * (y / l + 0.5))), [p[0], p[1] - l / 2, p[2]], [Math.PI, 0, 0]);

/** oak on iron straps, a warden's plate on it, and the cold coming through: ice at its foot and its edges, icicles off the lintel, a fan of frost on the flags */
export function coldDoor(map, s, tex) {
  const { w, h, deep } = HATCH.cold,
    base = hatchKit(map, s, tex),
    F = base.k,
    G = hatchKit(map, s, tex).k;
  for (let i = 0; i < 5; i++) G.box('wood', w / 5 - 0.012, h, 0.08, tint(0xb8c8d8, 1.05 + 0.35 * chance(i, 3)), [((i - 2) * w) / 5, h / 2, -deep]);
  for (const y of [0.42, h - 0.45]) G.box('plain', w - 0.04, 0.11, 0.03, IRON, [0, y, -deep + 0.055]);
  // the ring on its iron plate, four nails and a staple
  G.box('plain', 0.2, 0.34, 0.025, tint(0x59606c, 0.8), [w / 2 - 0.22, 1.12, -deep + 0.055]);
  for (const x of [-1, 1])
    for (const y of [-1, 1]) G.ball('plain', 0.016, tint(0x8a929e, 1), [w / 2 - 0.22 + x * 0.075, 1.12 + y * 0.14, -deep + 0.07], [1, 1, 0.6], 6);
  G.ball('plain', 0.035, BRASS, [w / 2 - 0.22, 1.16, -deep + 0.085], [1, 1, 1], 8);
  G.add('plain', new THREE.TorusGeometry(0.1, 0.02, 6, 16), BRASS, [w / 2 - 0.22, 1.06, -deep + 0.1]);
  G.box('plain', 0.74, 0.26, 0.02, 0x2a3444, [0, 1.62, -deep + 0.05]);
  // the ice on it: thick at the foot, thinner up the sides
  G.sheet('plain', 22, 14, (u, v) => {
    const x = (u - 0.5) * w,
      edge = Math.abs(u - 0.5) * 2,
      top = 0.35 + 1.5 * edge ** 3 + 0.22 * Math.sin(u * 19) + 0.12 * Math.sin(u * 47);
    return [x, v * top, -deep + 0.05 + 0.13 * (1 - v) ** 0.6 * (0.6 + 0.4 * Math.sin(u * 31 + v * 9))];
  }, (x, y) => ICE.map((c) => c * (0.72 + 0.3 * chance(Math.round(x * 16), Math.round(y * 12))))); // prettier-ignore
  for (const u of [-1, 1])
    for (let i = 0; i < 6; i++)
      F.box('plain', 0.26, h / 6 - 0.02, 0.16, tint(STONE, 0.9 + 0.2 * chance(i, u + 4)), [u * (w / 2 + 0.13), ((i + 0.5) * h) / 6, 0.03]);
  F.box('plain', w + 0.7, 0.3, 0.2, tint(STONE, 1.1), [0, h + 0.15, 0.05]);
  // (they hang from under the lintel, long ones among short: in a row on its face they were paper teeth)
  for (let i = 0; i < 15; i++) {
    const l = 0.07 + 0.5 * chance(i, 6) ** 2.2;
    icicle(F, [((i + 0.2 + 0.6 * chance(i, 7)) / 15 - 0.5) * (w - 0.12), h + 0.01, -0.02 + 0.09 * chance(i, 2)], l, 0.022 + 0.06 * l);
  }
  // frost, out from under it over the floor: feathers, each a little further than its neighbour
  for (let i = 0; i < 17; i++) {
    const a = (i / 16 - 0.5) * 2.5,
      L = 0.8 + 1.5 * chance(i, 11) * Math.cos(a * 0.7),
      at = (t, side) => [
        Math.sin(a) * L * t + 0.55 * (i / 16 - 0.5) + side * 0.09 * (1 - t) * Math.cos(a),
        0.014 + 0.004 * (i % 3),
        Math.cos(a) * L * t + 0.02 - side * 0.09 * (1 - t) * Math.sin(a),
      ];
    F.sheet(
      'glow',
      1,
      6,
      (u, v) => at(v, (0.5 - u) * 2 * (1 + 0.5 * Math.sin(v * 20))),
      (_x, _y, z) => [0.42, 0.72, 0.86].map((c) => c * Math.max(0.12, 1 - Math.abs(z ?? 0) / 2.4)),
    );
  }
  for (let i = 0; i < 12; i++)
    F.ball('plain', 0.05 + 0.07 * chance(i, 5), ICE, [(chance(i, 8) - 0.5) * (w + 0.5), 0.02, 0.05 + 0.2 * chance(i, 9)], [1.3, 0.7, 1], 6);
  const [a, b] = [F.group(), G.group()];
  sign(b, { ...base }, 'WARDEN', 0xd8b868, 0, 1.6, -deep + 0.066, 0.02, true);
  mergeStatic(b);
  return { still: a, moving: b, up: h - 0.05 };
}
/** his cupboard: shelves of flare boxes under ice, his coat on its hook, his own lamp out, and cold enough in there to keep a bell from waking */
export function coldRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 3 + 0.06;
  for (let j = 0; j < 4; j++) {
    const y = 0.5 + j * 0.56;
    k.box('wood', 3.6, 0.06, 0.42, tint(OAK, 1.2), [0.9, y, far + 0.24]);
    for (let i = 0; i < 9; i++) {
      const c = chance(i, j + 2);
      if (c < 0.22) continue;
      const x = -0.75 + i * 0.42;
      k.box('wood', 0.32, 0.17 + 0.1 * c, 0.3, tint(c > 0.6 ? 0x9a5a3a : 0x7a8a9a, 0.9), [x, y + 0.13 + 0.05 * c, far + 0.24]);
      k.box('plain', 0.18, 0.07, 0.008, 0xd8cca8, [x, y + 0.13, far + 0.396]);
    }
    for (let i = 0; i < 12; i++) icicle(k, [-0.85 + i * 0.31, y - 0.02, far + 0.42], 0.06 + 0.24 * chance(i, j + 9), 0.02);
  }
  // his coat and his sou'wester, stiff as boards
  k.box('plain', 0.5, 0.05, 0.05, IRON, [2.4, 1.86, -map.cell - 0.6]);
  k.sheet('plain', 18, 10, (u, v) => {
    const a = u * TWO,
      r = 0.16 + 0.2 * v + 0.035 * Math.sin(a * 5) * v;
    return [2.42 + Math.sin(a) * r * 0.62, 1.78 - v * 1.25, -map.cell - 0.6 + Math.cos(a) * r];
  }, (_x, y) => [0.72, 0.6, 0.2].map((c) => c * (0.5 + 0.35 * y))); // prettier-ignore
  k.add('plain', new THREE.SphereGeometry(0.17, 12, 7, 0, TWO, 0, Math.PI / 2), 0xb89a34, [2.42, 1.86, -map.cell - 0.6], [0, 0, 0], [1, 0.9, 1]);
  // ice in the corners and all over the back wall, with a light in it
  for (let i = 0; i < 18; i++) {
    const c = chance(i, 31),
      x = (i % 2 ? -0.9 : 2.75) + (c - 0.5) * 0.5;
    k.add(
      'plain',
      new THREE.OctahedronGeometry(0.12 + 0.2 * c),
      (_x, y) => ICE.map((q) => q * (0.7 + y)),
      [x, 0.1 + 2.3 * chance(i, 32), far + 0.15 + 0.3 * chance(i, 33)],
      [c * 3, c * 7, 0],
      [0.7, 1.9, 0.7],
    );
  }
  return still(k);
}

/** the ringers' door: one slab of oak hung on a rope that runs along the wall to where it is pulled; it says who may go in */
export function ringersDoor(map, s, tex) {
  const { w, h, deep } = HATCH.ringers,
    base = hatchKit(map, s, tex),
    F = base.k,
    G = hatchKit(map, s, tex).k;
  for (let i = 0; i < 6; i++) G.box('wood', w / 6 - 0.01, h, 0.09, tint(OAK, 1.1 + 0.3 * chance(i, 4)), [((i - 2.5) * w) / 6, h / 2, -deep]);
  for (const y of [0.35, h / 2, h - 0.3]) G.box('wood', w, 0.15, 0.05, tint(OAK, 0.75), [0, y, -deep + 0.07]);
  for (const y of [0.35, h / 2, h - 0.3]) for (let i = 0; i < 6; i++) G.ball('plain', 0.025, IRON, [((i - 2.5) * w) / 6, y, -deep + 0.1], [1, 1, 0.6], 6); // prettier-ignore
  G.add('plain', new THREE.TorusGeometry(0.07, 0.022, 6, 12), IRON, [0, h - 0.06, -deep + 0.09]);
  // its frame, the two wheels over it and the rope from the ring up over them and away along the wall
  for (const u of [-1, 1]) F.box('wood', 0.17, h + 0.2, 0.2, tint(OAK, 0.85), [u * (w / 2 + 0.085), (h + 0.2) / 2, 0.05]);
  F.box('wood', w + 0.5, 0.22, 0.24, tint(OAK, 0.85), [0, h + 0.3, 0.05]);
  const hemp = tint(0xc8a468, 0.95),
    wheel = [0, h + 0.72, 0.16];
  F.add('wood', new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14), tint(OAK, 1.3), wheel, [Math.PI / 2, 0, 0]);
  F.add('plain', new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), IRON, wheel, [Math.PI / 2, 0, 0]);
  F.bar('plain', [0, h + 0.4, 0.12], [0, h + 0.7, 0.12], 0.035, hemp);
  F.tube('plain', [[0, h + 0.92, 0.16], [1.4, h + 0.84, 0.16], [2.78, h + 0.92, 0.16]], 0.022, hemp, 12, 6); // prettier-ignore
  F.tube(
    'plain',
    [
      [2.84, h + 0.92, 0.2],
      [2.84, h + 0.8, 2.6],
      [2.84, h + 0.92, 5],
    ],
    0.022,
    hemp,
    14,
    6,
  ); // (round the corner, to the rope one pulls)
  F.add('wood', new THREE.CylinderGeometry(0.13, 0.13, 0.07, 12), tint(OAK, 1.3), [2.82, h + 0.92, 0.17]); // prettier-ignore
  const [a, b] = [F.group(), G.group()];
  sign(a, base, 'RINGERS', 0xe0c070, 0, h + 0.27, 0.176, 0.026, true);
  mergeStatic(b);
  return { still: a, moving: b, up: h - 0.05 };
}
/** where they sat between two peals: six hooks and six caps, six mugs round one lamp, the board with the names, and two bells for the hand on the shelf */
export function ringersRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 4 + 0.06;
  k.box('wood', 2.6, 0.16, 0.06, tint(OAK, 1.1), [1, 1.95, far + 0.05]);
  for (let i = 0; i < 6; i++) {
    const x = -0.05 + i * 0.42;
    k.bar('plain', [x, 1.95, far + 0.06], [x, 1.99, far + 0.2], 0.03, IRON);
    if (i === 3) continue; // (one of them took it along)
    k.add(
      'plain',
      new THREE.SphereGeometry(0.13, 10, 6, 0, TWO, 0, Math.PI / 2),
      [0x4a5262, 0x6a4a3a, 0x3a4a44][i % 3],
      [x, 1.93, far + 0.2],
      [0.35, 0, 0],
      [1, 0.75, 1.1],
    );
    k.box('plain', 0.2, 0.015, 0.13, 0x22242c, [x, 1.92, far + 0.34], [0.35, 0, 0]);
  }
  k.box('wood', 1.5, 0.95, 0.05, tint(0x3a2e2a, 1.1), [2.96, 1.6, -map.cell * 2.4], [0, -Math.PI / 2, 0]);
  for (let i = 0; i < 6; i++) k.box('plain', 0.01, 0.05, 1.05 - 0.4 * chance(i, 3), i === 5 ? 0x7a2a22 : 0xd8b868, [2.925, 1.92 - i * 0.13, -map.cell * 2.4]);
  k.home();
  k.box('wood', 0.5, 0.05, 1.6, tint(OAK, 1.2), [2.7, 0.8, -map.cell * 1.6]);
  oldBell(k, [2.7, 0.83, -map.cell * 1.4], 0.2, 1);
  oldBell(k, [2.7, 0.83, -map.cell * 1.85], 0.16, 2);
  k.home();
  return still(k);
}

/** the one rope that still hangs low, for whoever wants to pull it: it comes down a hand's breadth further and stays. Local: the wall behind at z 0, 1.35 m over the floor */
export function ropeSwitch(high) {
  const k = new Kit({}),
    g = new THREE.Group(),
    lever = new THREE.Group(),
    lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4a3a }));
  rope(k, [0, -0.95, 0.34], high - 1.35, 1, false);
  lever.add(k.group());
  k.parts.clear();
  k.box('wood', 0.5, 0.5, 0.06, tint(OAK, 0.9), [0, 0.35, 0.03]);
  k.box('plain', 0.07, 0.07, 0.3, IRON, [0, 0.52, 0.18]);
  k.add('plain', new THREE.TorusGeometry(0.1, 0.025, 6, 14), IRON, [0, 0.52, 0.34], [Math.PI / 2, 0, 0]);
  g.add(lever, k.group(), lamp);
  lamp.position.set(0, 0.24, 0.08);
  let y = 0;
  return { group: g, lamp, lever, turn: (used, dt) => (lever.position.y = y += ((used ? -0.4 : 0) - y) * Math.min(1, dt * 7)) };
}

/** the stump in the well: the pier's own stone ends in a break, and somebody has climbed up there once and left his lamp. `at` = its middle, its top in metres */
export function stump(k, [x, y, z]) {
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      side = i % 4,
      t = (chance(i, 1) - 0.5) * 1.8,
      h = 0.06 + 0.34 * chance(i, 2) ** 2;
    const p = side === 0 ? [t, 0.92] : side === 1 ? [0.92, t] : side === 2 ? [t, -0.92] : [-0.92, t];
    k.box(
      'stone',
      0.34,
      h,
      0.3,
      tint(STONE, 0.8 + 0.4 * chance(i, 3)),
      [x + p[0], y + h / 2 - 0.02, z + p[1]],
      [0.2 * (chance(i, 4) - 0.5), a, 0.2 * (chance(i, 5) - 0.5)],
    );
  }
  for (const [i, f] of [0, 0.22, 0.52, 0.8, 1].entries())
    k.box('stone', 2.16 - 0.05 * (i % 2), 0.17, 2.16 - 0.05 * (i % 2), tint(STONE, 1.05), [x, Math.max(0.09, (y - 0.25) * f), z]);
  // the lamp somebody left up there, on his boathook stuck in the break: one sees it from the floor, and that is the tease
  const [lx, ly, lz] = [x + 0.5, y + 1.28, z + 0.45];
  k.bar('wood', [lx - 0.3, y, lz], [lx - 0.12, y + 2, lz], 0.05, tint(OAK, 1.3));
  k.bar('plain', [lx - 0.13, y + 1.86, lz], [lx, y + 1.86, lz], 0.03, IRON);
  k.box('plain', 0.26, 0.04, 0.26, IRON, [lx, ly - 0.02, lz]);
  k.box('glow', 0.18, 0.28, 0.18, 0xffc060, [lx, ly + 0.16, lz]);
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box('plain', 0.03, 0.32, 0.03, IRON, [lx + u * 0.11, ly + 0.16, lz + v * 0.11]); // prettier-ignore
  k.add('plain', new THREE.ConeGeometry(0.21, 0.16, 8), IRON, [lx, ly + 0.4, lz]);
  k.add('plain', new THREE.TorusGeometry(0.07, 0.014, 5, 12), IRON, [lx, ly + 0.52, lz]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TWO,
      r = 1.4 + 0.7 * chance(i, 7);
    k.box('stone', 0.4 + 0.3 * chance(i, 8), 0.3, 0.36, tint(STONE, 0.75), [x + Math.sin(a) * r, 0.1, z + Math.cos(a) * r], [chance(i, 9), a, 0.3]);
  }
}
