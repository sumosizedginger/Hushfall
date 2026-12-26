// TWO ROOMS BEHIND THE GUTTING DECK (Fishmarket Rows, 2026-12-25): the shop whose shutter stopped half a metre off the boards, with its lamp still burning
// (engine/shops.js), and the room the fish come out of, behind a curtain of leather that every one of them lifts. And the rail through the smokehouse. What stands
// still is made here once; what moves (the shutter, its weight, the curtain) is handed to levelmesh.js and marketview.js.
import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { Kit, chance } from './props_quay.js';
import { HATCH, hatchKit } from './deadletters.js';

const IRON = 0x4a4e54,
  DARK = 0x24262e,
  RED = 0xd83020,
  CREAM = 0xf0dcb0,
  WOOD = [1.02, 0.84, 0.66],
  wood = (k) => () => WOOD.map((v) => v * k);
const GAP = 0.72; // metres it hangs off the floor

/** the shutter: painted slats on two rails under a boxed drum. { still, moving, up } */
export function shopShutter(map, s, tex) {
  const { w, h, deep } = HATCH.shop,
    F = hatchKit(map, s, tex).k,
    G = hatchKit(map, s, tex).k,
    n = 13,
    tall = (h - GAP) / n;
  for (let i = 0; i < n; i++) {
    const y = GAP + (i + 0.5) * tall,
      c = new THREE.Color(i % 4 < 2 ? 0x2f6a62 : 0xc9bc94).multiplyScalar(0.8 + 0.25 * chance(i, 3)); // (broad stripes, as over a stall)
    G.box('plain', w, tall - 0.018, 0.05, c.getHex(), [0, y, -deep], [0.1, 0, 0]);
  }
  G.box('plain', w + 0.04, 0.11, 0.09, DARK, [0, GAP + 0.03, -deep]);
  for (const x of [-0.45, 0.45]) G.box('plain', 0.22, 0.04, 0.12, CREAM, [x, GAP + 0.08, -deep + 0.06]);
  for (const u of [-1, 1]) {
    F.box('plain', 0.07, h, 0.12, IRON, [u * (w / 2 - 0.02), h / 2, -deep]);
    F.box('wood', 0.18, h + 0.1, 0.12, wood(0.6), [u * (w / 2 + 0.09), (h + 0.1) / 2, 0.05]);
  }
  F.box('wood', w + 0.5, 0.42, 0.34, wood(0.7), [0, h + 0.2, 0.16]);
  F.box('plain', w + 0.56, 0.05, 0.4, CREAM, [0, h + 0.43, 0.18]);
  F.box('wood', w + 0.1, 0.05, 0.5, wood(0.9), [0, 0.012, -0.3]);
  const [still, moving] = [F.group(), G.group()];
  mergeStatic(moving);
  return { still, moving, up: h - GAP - 0.08 };
}

/** what is in it: shelves to the ceiling, tins and coils, a counter, the ledger open where he left it. The light falls on the boards behind the gap */
export function shopRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 3,
    wide = 5.7;
  for (let j = 0; j < 5; j++) k.box('wood', wide, 0.05, 0.42, wood(0.6), [0, 0.12 + j * 0.56, far + 0.24]);
  for (let i = 0; i <= 5; i++) k.box('wood', 0.06, 2.5, 0.42, wood(0.5), [(i / 5 - 0.5) * wide, 1.25, far + 0.24]);
  for (let i = 0; i < 34; i++)
    for (let j = 0; j < 4; j++) {
      const c = chance(i, j * 7 + 1);
      if (c < 0.22) continue;
      const x = ((i + 0.5) / 34 - 0.5) * (wide - 0.2),
        y = 0.145 + j * 0.56;
      if (c < 0.6)
        k.add('plain', new THREE.CylinderGeometry(0.06, 0.06, 0.16 + 0.12 * c, 9), [0xa83a2a, 0xc8a050, 0x3a6a72][i % 3], [x, y + 0.1 + 0.06 * c, far + 0.3]);
      else k.box('plain', 0.14, 0.1 + 0.22 * (c - 0.5), 0.24, [0xb09058, 0x6a5638, 0x8a7a5c][(i + j) % 3], [x, y + 0.05 + 0.11 * (c - 0.5), far + 0.28]);
    }
  // cartridge boxes on the floor behind the shutter: what one sees from outside
  for (let i = 0; i < 7; i++) {
    const x = [-0.75, -0.58, -0.36, -0.2, 0.52, 0.7, 0.8][i],
      z = -1.05 - 0.7 * chance(i, 5);
    k.box('plain', 0.2, 0.12, 0.14, [0xc8502c, 0xd8a83c, 0x3f7a80][i % 3], [x, 0.06, z], [0, chance(i, 9) * 2, 0]);
    k.box('plain', 0.205, 0.03, 0.145, CREAM, [x, 0.07, z], [0, chance(i, 9) * 2, 0]);
  }
  return dressed(k);
}
const dressed = (k) => {
  const g = k.group();
  for (const m of g.children) m.userData.dressing = true; // (no ground: floor truth)
  return g;
};

/** the chain from the shutter's drum over a wheel to its weight, on the face of the wall; the weight itself, at home where it hangs. { still, weight } */
export function shopWeight(shop, map) {
  const [x, y, z] = shop.weight,
    k = new Kit(),
    b = new Kit(),
    side = Math.sign(x - (shop.panel[0] + 0.5) * map.cell),
    top = map.floor(...shop.panel) + HATCH.shop.h + 0.62,
    drum = x - side * 0.75;
  k.bar('wood', [x, top + 0.24, z - 0.6], [x, top + 0.24, z + 0.16], 0.13, wood(0.55));
  k.bar('wood', [x, top - 0.45, z - 0.55], [x, top + 0.18, z - 0.02], 0.1, wood(0.5));
  k.add('plain', new THREE.TorusGeometry(0.15, 0.045, 6, 16), IRON, [x, top + 0.02, z]);
  for (let i = 0; i < 7; i++) {
    // (link by link, every other one on its edge)
    const u = i / 7;
    k.box(
      'plain',
      0.13,
      i % 2 ? 0.075 : 0.03,
      i % 2 ? 0.03 : 0.075,
      0x8a7a5a,
      [drum + (x - drum) * u, top - 0.16 + 0.3 * u, z - 0.3 + 0.3 * u],
      [0, -side * 0.35, side * 0.35],
    );
  }
  b.ball('plain', 0.42, RED, [x, y, z], [1, 1.08, 1], 14);
  b.add('plain', new THREE.TorusGeometry(0.43, 0.05, 6, 20), CREAM, [x, y, z], [Math.PI / 2, 0, 0]);
  b.add('plain', new THREE.TorusGeometry(0.12, 0.035, 6, 12), 0x2a2622, [x, y + 0.53, z]);
  b.bar('plain', [x, y + 0.6, z], [x, top + 0.02, z], 0.05, 0x8a7a5a);
  const [still, weight] = [k.group(), b.group()];
  mergeStatic(weight);
  return { still, weight };
}

const STRIPS = 6;
/** the leather curtain in the hole the fish come out of: one mesh a strip, hung from its upper edge. { group, strips, x, z } */
export function fishCurtain({ x, z, wide, top, foot }) {
  const group = new THREE.Group(),
    strips = [];
  for (let i = 0; i < STRIPS; i++) {
    const k = new Kit(),
      tall = top - foot - 1.15 - 0.35 * chance(i, 3), // (it ends at the knee: the lamp behind it lies on the boards, and one sees boots)
      c = new THREE.Color(0x6a4630).multiplyScalar(0.75 + 0.45 * chance(i, 8));
    k.box('plain', 0.03, tall, wide / STRIPS - 0.09, c.getHex(), [0, -tall / 2, 0]);
    k.box('plain', 0.036, 0.09, wide / STRIPS - 0.09, 0x5a1c18, [0, -tall + 0.1, 0]);
    const g = k.group();
    mergeStatic(g);
    g.position.set(x, top, z + ((i + 0.5) / STRIPS - 0.5) * wide);
    group.add(g);
    strips.push(g);
  }
  return { group, strips, x, z };
}

/** the room behind it: a bench with nine pairs of boots under it, the gutters' knives on the wall, a stone table. In metres, `y` = its floor */
export function guttingRoom(k, { x0, x1, z0, z1, y, hole }) {
  const mid = (x0 + x1) / 2;
  // knives on their rail, along the south wall
  k.box('wood', x1 - x0 - 1.6, 0.14, 0.06, wood(0.6), [mid, y + 1.75, z1 - 0.04]);
  for (let i = 0; i < 9; i++) {
    const x = mid + (i - 4) * 0.44,
      l = 0.3 + 0.14 * chance(i, 4);
    if (i === 6) continue; // (one is not there)
    k.box('plain', 0.055, l, 0.012, 0xb8c2c8, [x, y + 1.66 - l / 2, z1 - 0.09]);
    k.box('wood', 0.04, 0.15, 0.035, wood(0.45), [x, y + 1.75, z1 - 0.09]);
  }
  // the bench on the north wall, and nine pairs under it, toes out
  k.box('wood', x1 - x0 - 1.2, 0.07, 0.42, wood(0.8), [mid, y + 0.45, z0 + 0.26]);
  for (const x of [x0 + 0.8, mid, x1 - 0.8]) k.box('wood', 0.08, 0.42, 0.38, wood(0.6), [x, y + 0.21, z0 + 0.26]);
  for (let i = 0; i < 18; i++) {
    const x = mid + (Math.floor(i / 2) - 4) * 0.48 + (i % 2 ? 0.075 : -0.075),
      c = [0x2a2420, 0x3a2c22, 0x24303a][Math.floor(i / 2) % 3],
      a = 0.16 * (chance(i, 2) - 0.5);
    k.box('plain', 0.11, 0.3, 0.13, c, [x, y + 0.16, z0 + 0.3], [0, a, 0]);
    k.box('plain', 0.115, 0.09, 0.27, c, [x, y + 0.055, z0 + 0.37], [0, a, 0]);
  }
  // the boards over the fish's way out, and the oak round the hole
  const { x, z, wide, top } = hole;
  for (const s of [-1, 1])
    for (const u of [-1, 1]) k.box('wood', 0.16, top - y + 0.1, 0.2, wood(0.65), [x + s * 1.02, y + (top - y) / 2, z + u * (wide / 2 + 0.02)]);
  for (const s of [-1, 1]) k.box('wood', 0.2, 0.26, wide + 0.5, wood(0.72), [x + s * 1.02, top + 0.1, z]);
  // what ran down the middle of the floor
  k.box('plain', x1 - x0, 0.016, 0.5, 0x4a1c1a, [mid, y + 0.012, z + 0.1]);
}

/** a rail that runs north or south under a roof: its iron, its hangers, the hatch at either end */
export function indoorRail(k, R, roof) {
  const y = R.y + 0.32,
    [a, b] = [Math.min(...R.z), Math.max(...R.z)];
  k.bar('plain', [R.x, y, a - 0.4], [R.x, y, b + 0.4], 0.12, IRON, 0.2);
  for (let z = a + 1; z < b; z += 3) k.bar('plain', [R.x, y, z], [R.x, roof, z], 0.06, IRON);
  for (const [z, s] of [
    [a - 0.55, 1],
    [b + 0.55, -1],
  ]) {
    k.box('plain', 1.5, 3.2, 0.06, 0x0c0a0c, [R.x, R.deck + 1.6, z]);
    for (const u of [-1, 1]) k.box('wood', 0.2, 3.3, 0.3, wood(0.6), [R.x + u * 0.85, R.deck + 1.65, z + s * 0.06]);
    k.box('wood', 2, 0.24, 0.34, wood(0.66), [R.x, R.deck + 3.36, z + s * 0.08]);
    for (let i = 0; i < 5; i++)
      k.box('plain', 0.27, 1.3 + 0.4 * chance(i, 3), 0.03, 0x4a3022, [R.x - 0.6 + i * 0.3, R.deck + 2.55, z + s * 0.1], [0, 0, 0.04 * (i % 3)]);
  }
}
