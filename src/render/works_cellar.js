// THE LIGHTHOUSE CELLAR'S SET PIECES (2026-12-25, the secret level): the table buildWorks reads (quayworks.js WORKS) and what only this level has, put up by
// `cellarPieces`: the great lamp's cage in the head of the tower, the clock weight on its chain, the lantern house on the roof, the rail of the gallery, the keeper's
// things. What turns and goes out is greatlamp.js. In metres, but a window's wall, which is in cells.
import * as THREE from 'three';
import { Kit, chance } from './props_quay.js';
import { bunk, stove } from './props_hill.js';

const SLIT = { w: 1.1, h: 2.7, sill: 8.1, bars: [2, 5], far: 20 },
  BRASS = 0xc8923a,
  IRON = 0x3c4046,
  GLASS = 0xcfe6d2,
  STONE = 0x6a6470,
  TAU = Math.PI * 2;
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray();
/** the middle of the shaft; where the lamp hangs in it, and the lantern house over the roof */
export const LAMP = Object.freeze({ x: 31, z: 25, y: 12.3, r: 0.98, house: 17.6 });

export const CELLAR = {
  // the tower's flat top under its coping, the cottage over the cellar, the lean-to over the passage: from the gallery you look down on all three
  roofs: [
    { box: [20, 14, 42, 36], y: 15.05, loft: true, low: 15, rise: 0.4, axis: 'x', over: 0 },
    { box: [16, 34, 42, 52], y: 3.6, loft: true, low: 3, rise: 3.4, axis: 'x', chimney: [18.7, 42.6], over: 0.3 },
    { box: [42, 40, 58, 50], y: 3.6, loft: true, rise: 1.9, axis: 'x', over: 0.3 },
  ],
  windows: [10, 14].map((z) => [[10, z], [1, 0], 'west', SLIT]),
  sun: { color: [0.5, 0.66, 1], power: 3.2, sky: [0.3, 0.4, 0.66], glow: 1.4 },
  lampPower: 2,
  braces: [{ at: [18, 50], to: [42, 50], n: [0, -1], step: 5 }],
  over: 'T', // the wall over the arch is the tower's
  heroes: [],
  bunting: [],
  pictures: [
    { kind: 'chart', at: [25, 1.75, 50], n: [0, -1], w: 2.6, lamp: 0 },
    { kind: 'storm', at: [42, 1.75, 39], n: [-1, 0], w: 2.4, lamp: 0 },
    { kind: 'loud', at: [36.7, 1.7, 50], n: [0, -1], w: 0.62, lamp: 0 }, // hers, at six
  ],
  great: LAMP,
  glows: [{ at: [19.6, 0.6, 42], color: 0xff7a30, power: 90, reach: 9 }], // the stove
};

/** the clock weight: iron discs on a rod, the ring, the chain up to the works */
function weight(k, [x, y, z], up) {
  k.breaks = { kind: 'weight' };
  k.place([x, y, z]);
  // (a plumb: narrow at the foot, a red band round it, so that it is a weight and not one more barrel)
  for (const [i, [r0, r1, h, c]] of [
    [0.12, 0.34, 0.3, BRASS],
    [0.42, 0.66, 0.34, 0x7a8088],
    [0.68, 0.68, 0.2, 0xc83a24],
    [0.66, 0.66, 0.34, 0x7a8088],
    [0.6, 0.36, 0.22, 0x5a6068],
  ].entries())
    // prettier-ignore
    k.add('plain', new THREE.CylinderGeometry(r1, r0, h, 14), tint(c, 1), [0, [-0.92, -0.6, -0.33, -0.06, 0.22][i], 0]);
  k.bar('plain', [0, 0.3, 0], [0, 0.72, 0], 0.07, BRASS);
  k.add('plain', new THREE.TorusGeometry(0.17, 0.045, 6, 14), BRASS, [0, 0.84, 0]);
  for (let h = 1.02, i = 0; h < up; h += 0.2, i++)
    k.add('plain', new THREE.TorusGeometry(0.09, 0.026, 5, 9), tint(IRON, 1.3), [0, h, 0], [0, (i % 2) * (Math.PI / 2), 0], [0.8, 1.4, 1]);
  k.breaks = null;
  k.place();
}

/** the lamp's cage: iron beams from wall to wall, rods down from them, brass uprights, a crown and a skirt of glass prisms. The middle is open: there it turns */
function cage(k) {
  const { x, y, z, r } = LAMP,
    top = 14.3;
  for (const s of [-1, 1]) {
    k.box('plain', 18.2, 0.34, 0.24, IRON, [x, top, z + s * 0.9]);
    k.box('plain', 0.24, 0.34, 18.2, tint(IRON, 0.85), [x + s * 0.9, top + 0.36, z]);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const at = (q, h) => [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q];
    k.bar('plain', at(1.27, -1.42), at(1.27, top - y), 0.05, IRON);
    k.bar('plain', at(1.27, -1.42), at(0.5, -1.46), 0.045, IRON); // under the glass, to the clock's box
    k.bar('plain', at(1.27, 1.32), at(1.02, 1.32), 0.04, BRASS);
  }
  k.bar('plain', [x, y - 1.3, z], [x, y - 1.86, z], 0.08, BRASS);
  k.add('plain', new THREE.CylinderGeometry(0.5, 0.62, 0.36, 12), tint(BRASS, 0.7), [x, y - 1.46, z]); // the clock's own box, the chain comes out of it
  k.breaks = { kind: 'lens' };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    k.bar(
      'plain',
      [x + Math.cos(a) * r * 1.08, y - 1.34, z + Math.sin(a) * r * 1.08],
      [x + Math.cos(a) * r * 1.08, y + 1.34, z + Math.sin(a) * r * 1.08],
      0.035,
      BRASS,
    );
    for (const h of [-1.22, 1.22])
      k.bar(
        'plain',
        [x + Math.cos(a) * r * 0.82, y + h, z + Math.sin(a) * r * 0.82],
        [x + Math.cos(a) * r * 1.08, y + h, z + Math.sin(a) * r * 1.08],
        0.03,
        BRASS,
      );
  }
  for (const [h, R] of [
    [1.22, 0.86],
    [1.06, 0.95],
    [0.9, 1.02],
    [0.74, 1.06],
    [-0.74, 1.06],
    [-0.9, 1.02],
    [-1.06, 0.95],
    [-1.22, 0.86],
  ])
    // prettier-ignore
    k.add('plain', new THREE.TorusGeometry(R * r, 0.075, 3, 24), tint(GLASS, 0.9 + 0.2 * chance(Math.round(h * 9), 2)), [x, y + h, z], [Math.PI / 2, 0, 0]);
  for (const h of [-1.32, 1.32, -0.63, 0.63]) k.add('plain', new THREE.TorusGeometry(1.07 * r, 0.03, 5, 24), BRASS, [x, y + h, z], [Math.PI / 2, 0, 0]);
  k.breaks = null;
}

/** seen from the gallery: the coping of the tower, and on it the house of the lamp: a drum of glass bars, a gallery of its own, a cap with a ball */
function lanternHouse(k) {
  const { x, z, house: y } = LAMP;
  for (const [w, h, up] of [[22.6, 0.6, 15.35], [20.4, 0.5, 15.8]]) k.box('plain', w, h, w, tint(STONE, up > 15.5 ? 0.9 : 1.1), [x, up, z]); // prettier-ignore
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      [c, s] = [Math.cos(a), Math.sin(a)];
    k.bar('plain', [x + c * 7.2, 16, z + s * 7.2], [x + c * 7.2, 17.1, z + s * 7.2], 0.05, IRON);
    if (i % 2 === 0) k.bar('plain', [x + c * 4.2, 16, z + s * 4.2], [x + c * 4.2, y + 3.1, z + s * 4.2], 0.09, tint(IRON, 1.2));
  }
  k.add('plain', new THREE.TorusGeometry(7.2, 0.06, 5, 40), IRON, [x, 17.1, z], [Math.PI / 2, 0, 0]);
  k.add('plain', new THREE.CylinderGeometry(4.5, 4.5, 0.8, 24), tint(STONE, 0.8), [x, 16.4, z]);
  k.add('plain', new THREE.CylinderGeometry(4.6, 4.6, 0.3, 24), tint(IRON, 0.9), [x, y + 3.2, z]);
  k.add('plain', new THREE.ConeGeometry(4.9, 2.6, 24), tint(0x4a5a58, 0.9), [x, y + 4.6, z]);
  k.ball('plain', 0.42, BRASS, [x, y + 6.1, z]);
}

/** an iron rail round the gallery, a post a cell: it is what stops you (the sea is no floor), so it stands exactly there */
function railing(k, posts, y) {
  for (const [i, [x, z]] of posts.entries()) {
    k.box('plain', 0.12, 1.1, 0.12, IRON, [x, y + 0.55, z]);
    k.ball('plain', 0.1, BRASS, [x, y + 1.16, z], [1, 1, 1], 6);
    const b = posts[i + 1];
    if (b) for (const h of [0.45, 1]) k.bar('plain', [x, y + h, z], [b[0], y + h, b[1]], 0.035, tint(IRON, 1.2));
  }
}

/** what only this level has, into `still` */
export function cellarPieces(W, map, still, T) {
  const k = new Kit({ crate_wood_a: T('crate_wood_a') }),
    [w] = map.bones,
    y = 9.5,
    posts = [];
  weight(k, w.at, LAMP.y - 1.6 - w.at[1]);
  cage(k);
  lanternHouse(k);
  for (let x = 42.1; x < 50; x += 1.95) posts.push([x, 22.12]);
  for (let z = 22.12; z < 34; z += 1.96) posts.push([49.88, z]);
  for (let x = 49.88; x > 42; x -= 1.95) posts.push([x, 33.88]);
  railing(k, posts, y);
  // the keeper's corner
  k.place([19.24, 0, 41], [0, Math.PI / 2, 0]);
  stove(k, 3);
  bunk(k);
  k.place();
  // a foot to the bunk, and two posts under the great beam of the cellar
  for (const z of [39.5, 40.98]) k.box('wood', 0.1, 0.5, 0.1, tint(0xa88860, 0.45), [18.86, 0.25, z]);
  for (const x of [27, 35]) {
    k.box('wood', 0.42, 3, 0.42, tint(0xa88860, 0.62), [x, 1.5, 43]);
    k.box('plain', 0.54, 0.4, 0.54, tint(STONE, 0.9), [x, 0.2, 43]);
    for (const s of [-1, 1]) k.bar('wood', [x, 1.95, 43 + s * 0.16], [x, 2.95, 43 + s * 1.0], 0.09, tint(0xa88860, 0.55));
  }
  // the three tall holes in the tower's wall: iron frames that once held glass; and the hook in the middle one, where he hung the road key
  for (const z of [23, 25, 27])
    for (const s of [-1, 1]) {
      k.box('plain', 0.14, 3.96, 0.14, IRON, [41.76, 12.1, z + s * 0.86]);
      k.box('plain', 0.14, 0.14, 1.86, IRON, [41.76, 12.1 + s * 1.92, z]);
    }
  k.bar('plain', [41.8, y + 0.8, 25], [42.14, y + 1.3, 25], 0.04, BRASS);
  k.bar('plain', [42.14, y + 1.3, 25], [42.18, y + 1.42, 25], 0.03, BRASS);
  still.add(k.group());
}
