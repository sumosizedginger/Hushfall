// THE CRANE GANG'S HUT (2026-12-25) and the iron davit beside it, with a load somebody left over its roof. The rules are engine/huts.js (its walls end at the eaves, a
// shot goes over them), engine/falls.js (what hangs from the davit comes down) and engine/cracks.js (and takes the wall along). Here: brick up to the eaves, slates on
// rafters over it, an iron grating in the window. The slates over the room are pieces of their own, all of one breakable thing (`roofId`): fallsview.js throws them the
// moment the load goes through, and what is over the thick walls each side stays, with broken ends.
import * as THREE from 'three';
import { looseOf } from '../engine/huts.js';
import { LIP } from '../engine/panes.js';
import { lam } from './models.js';
import { Kit, chance } from './props_quay.js';

const OVER = 0.3, // metres the eaves stand out (the ferry passes a metre from the back of it)
  COURSES = 5,
  LIFT = 0.1, // radians each course lies flatter than the roof: its foot stands on the one below
  IRON = 0x2e3036,
  LEAD = 0x8a3626, // red lead, what iron by the sea is painted with
  RUST = 0x5e321e;
export const roofId = (h) => 'roof:' + h.secret;

/** a box whose paint keeps the walls' scale (one repeat in two metres), from a different place on every one */
function board(w, h, d, seed) {
  const g = new THREE.BoxGeometry(w, h, d),
    uv = g.attributes.uv,
    at = g.attributes.position,
    n = g.attributes.normal,
    [a, b] = [chance(seed, 3), chance(seed, 7)];
  for (let i = 0; i < uv.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.5;
    uv.setXY(i, a + (side ? at.getZ(i) : at.getX(i)) / 2, b + (Math.abs(n.getY(i)) > 0.5 ? at.getZ(i) : at.getY(i)) / 2);
  }
  return g;
}
function flat(pts, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
  g.computeVertexNormals();
  return g;
}

/** the hut `h` of the map: everything that is not its walls (levelmesh.js) */
export function makeHut(map, h, tex) {
  const S = map.cell,
    g = new THREE.Group(),
    [x0, z0, x1, z1] = [h.rect[0] * S, h.rect[1] * S, (h.rect[2] + 1) * S, (h.rect[3] + 1) * S],
    mid = (z0 + z1) / 2,
    half = (z1 - z0) / 2,
    [a, b] = looseOf(map, h),
    slope = (h.ridge - h.eave) / half,
    tilt = Math.atan(slope),
    topAt = (z) => h.ridge - Math.abs(z - mid) * slope,
    M = {
      slate: lam({ map: tex.wall_corrugated_a, color: 0x6a6488 }),
      worn: lam({ map: tex.wall_corrugated_a, color: 0x57546e }),
      brick: lam({ map: tex.brick_warm_a, color: 0xb8a8a0, side: THREE.DoubleSide }),
      timber: lam({ map: tex.wall_timber_a, color: 0x8a6a4c }),
    },
    /** one piece of it; `loose` = it goes with the roof */
    put = (geo, mat, x, y, z, rx = 0, loose = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.x = rx;
      if (loose) Object.assign(m.userData, { prop: roofId(h), solid: true });
      g.add(m);
      return m;
    };
  // the slates: courses from the eaves up, each a finger proud of the one below, their joints never in one line
  const deep = (half + OVER) / Math.cos(tilt) / COURSES;
  for (const s of [-1, 1])
    for (let i = 0; i < COURSES; i++) {
      const out = (half + OVER) * (1 - (i + 0.5) / COURSES),
        y = h.ridge - out * slope + 0.07;
      let x = x0 - OVER;
      for (let n = 0; x < x1 + OVER - 0.01; n++) {
        const seed = i * 13 + n * 3 + (s > 0 ? 41 : 0);
        let to = Math.min(x1 + OVER, x + 0.75 + 0.5 * chance(seed, 2));
        // (a joint near the break lies up to a hand on either side of it: that is the broken edge)
        for (const e of [a, b]) if (x < e - 0.3 && to > e - 0.35) to = e + 0.5 * (chance(seed, 5) - 0.35);
        if (x1 + OVER - to < 0.3) to = x1 + OVER;
        const m = (x + to) / 2;
        put(board(to - x - 0.015, 0.045, deep * 1.16, seed), chance(seed, 9) < 0.3 ? M.worn : M.slate, m, y, mid + s * out, s * (tilt - LIFT), m > a && m < b); // prettier-ignore
        x = to;
      }
    }
  // the ridge, the rafters, the boards of the gable over the front wall
  const beam = (w, high, d, x, y, z, rx, loose, seed) => put(board(w, high, d, seed), M.timber, x, y, z, rx, loose);
  put(board(x1 - b + OVER, 0.07, 0.3, 1), M.worn, (x1 + OVER + b) / 2, h.ridge + 0.13, mid);
  put(board(a - x0 + OVER, 0.07, 0.3, 2), M.worn, (x0 - OVER + a) / 2, h.ridge + 0.13, mid);
  for (let i = 0; i < 4; i++) put(board((b - a) / 4 - 0.02, 0.07, 0.3, 3 + i), M.worn, a + ((i + 0.5) * (b - a)) / 4, h.ridge + 0.13, mid, 0, true);
  for (const [f, t, loose] of [
    [a - 0.5, a + 0.35, false],
    [a + 0.35, (a + b) / 2, true],
    [(a + b) / 2, b - 0.2, true],
    [b - 0.2, b + 0.5, false],
  ])
    // prettier-ignore
    beam(t - f, 0.18, 0.12, (f + t) / 2, h.ridge - 0.14, mid, 0, loose, f);
  const long = (half + OVER) / Math.cos(tilt);
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const z = ((half + OVER) / 2) * s;
      beam(0.09, 0.13, long, a + 0.15 + (i * (b - a - 0.3)) / 4, h.ridge - Math.abs(z) * slope - 0.06, mid + z, s * tilt, true, i * 7 + s);
    }
  const planks = Math.round((b - a) / 0.26);
  for (let i = 0; i < planks; i++)
    beam(
      (b - a) / planks - 0.012,
      h.ridge - h.eave - 0.1,
      0.04,
      a + ((i + 0.5) * (b - a)) / planks,
      (h.eave + h.ridge) / 2 - 0.05,
      mid + 0.02,
      0,
      true,
      i + 60,
    );
  beam(b - a, 0.2, 0.16, (a + b) / 2, h.eave - 0.12, z1 - 0.14, 0, true, 90); // over the open side, toward the sea
  for (const x of [a + 0.09, b - 0.09]) beam(0.16, h.eave, 0.16, x, h.eave / 2, z1 - 0.14, 0, false, x);
  // the brick under the slates: at both ends of the hut, and where its thick side walls look into the room
  const wedge = (x, z) => [x, topAt(z) + (Math.abs(z - mid) > half - 0.01 ? 0 : 0.02), z];
  for (const x of [x0 + 0.02, a, b, x1 - 0.02])
    put(
      flat(
        [[x, h.eave, z0], [x, h.eave, z1], wedge(x, mid)],
        [
          [z0 / 2, h.eave / 2],
          [z1 / 2, h.eave / 2],
          [mid / 2, h.ridge / 2],
        ],
      ),
      M.brick,
      0,
      0,
      0,
    );
  // the tops of its walls, for whoever looks down on it when the slates are gone
  for (let cz = h.rect[1]; cz <= h.rect[3]; cz++)
    for (let cx = h.rect[0]; cx <= h.rect[2]; cx++) {
      if (map.kind(cx, cz) !== 'wall') continue;
      const [x, z, y] = [cx * S, cz * S, h.eave - 0.01];
      put(
        flat(
          [
            [x, y, z],
            [x, y, z + S],
            [x + S, y, z + S],
            [x, y, z],
            [x + S, y, z + S],
            [x + S, y, z],
          ],
          [
            [0, 0],
            [0, 1],
            [1, 1],
            [0, 0],
            [1, 1],
            [1, 0],
          ],
        ),
        M.brick,
        0,
        0,
        0,
      );
    }
  // the grating in each of its windows, and the frame it is let into
  const k = new Kit(tex);
  for (const q of map.panes?.values() ?? []) {
    const [cx, cz] = q.at;
    if (!q.bars || cx < h.rect[0] || cx > h.rect[2] || cz < h.rect[1] || cz > h.rect[3]) continue;
    const y = (q.y[0] + q.y[1]) / 2,
      high = q.y[1] - q.y[0];
    k.place([(cx + 0.5 - q.n[0] / 2) * S, y, (cz + 0.5 - q.n[1] / 2) * S], [0, Math.atan2(-q.n[0], -q.n[1]), 0]); // (+z = out of the room)
    for (const s of [-1, 1]) {
      k.box('wood', 0.11, high + 0.2, 0.12, 0x7a6450, [s * (q.w / 2 + 0.05), 0, 0]);
      k.box('wood', q.w + 0.36, s < 0 ? 0.13 : 0.11, s < 0 ? 0.26 : 0.14, 0x7a6450, [0, s * (high / 2 + 0.05), 0]);
      k.box('plain', q.w, 0.05, 0.022, IRON, [0, s * high * 0.27, -LIP / 2]);
    }
    for (let i = 0; i < 6; i++) {
      const r = chance(i, 4);
      k.add('plain', new THREE.CylinderGeometry(0.017, 0.017, high, 6), r < 0.4 ? RUST : IRON, [((i + 0.5) / 6 - 0.5) * q.w, 0, -LIP / 2]);
    }
  }
  // a stove pipe through the slates of the side that stays, with its tin hat
  const [px, pz] = [x1 - 0.8, mid + half * 0.45];
  k.place([px, topAt(pz), pz]);
  k.add('plain', new THREE.CylinderGeometry(0.095, 0.095, 1.25, 9), 0x3c3a40, [0, 0.45, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.17, 0.2, 0.09, 9), RUST, [0, 0.06, 0]);
  k.add('plain', new THREE.ConeGeometry(0.2, 0.15, 9), RUST, [0, 1.24, 0]);
  for (const s of [-1, 1]) k.box('plain', 0.02, 0.16, 0.02, IRON, [s * 0.08, 1.12, 0]);
  // and what the gang left on the shelf: a kettle, two mugs, a cap on its nail
  const wall = b - 0.02;
  k.place([wall, 0, mid + 0.75], [0, -Math.PI / 2, 0]); // (+z = into the room, x along the wall)
  k.box('wood', 1.05, 0.05, 0.26, 0xa08468, [0, 1.42, 0.13]);
  for (const s of [-0.4, 0.4]) k.bar('plain', [s, 1.18, 0.02], [s, 1.4, 0.22], 0.03, IRON);
  for (const [x, c, r] of [
    [-0.3, 0xd8cdb4, 0.5],
    [-0.08, 0x5a7a86, 2.1],
  ]) {
    // prettier-ignore
    k.add('plain', new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10, 1, true), c, [x, 1.495, 0.13]);
    k.add('plain', new THREE.CylinderGeometry(0.046, 0.046, 0.01, 10), 0x2a1a12, [x, 1.525, 0.13]);
    k.add('plain', new THREE.TorusGeometry(0.03, 0.009, 5, 10), c, [x + 0.06 * Math.cos(r), 1.495, 0.13 + 0.06 * Math.sin(r)], [0, -r, 0]);
  }
  k.ball('plain', 0.12, 0x33363c, [0.27, 1.55, 0.13], [1, 0.86, 1], 9);
  k.add('plain', new THREE.TorusGeometry(0.1, 0.011, 5, 12, Math.PI), IRON, [0.27, 1.6, 0.13]);
  k.tube('plain', [[0.37, 1.54, 0.13], [0.45, 1.58, 0.13], [0.48, 1.64, 0.13]], () => 0.018, 0x33363c, 4, 5); // prettier-ignore
  g.add(...k.group().children);
  return g;
}

/** the davit alone, in its own space: its foot on a pile at (0, 0), its arm along +x; the load hangs from the end of it (falls.js HUNG.davit has the numbers) */
export function makeDavit(tex, lantern = false) {
  const k = new Kit(tex),
    worn = (i) => (chance(i, 5) < 0.3 ? RUST : LEAD);
  k.tube('wood', [[0.03, -2.6, 0], [0, -1, 0], [0, 0.34, 0]], () => 0.24, 0xb0a494, 3, 9); // prettier-ignore
  k.add('plain', new THREE.CylinderGeometry(0.27, 0.27, 0.12, 9), IRON, [0, 0.12, 0]);
  k.add('plain', new THREE.CylinderGeometry(0.21, 0.29, 0.3, 9), RUST, [0, 0.48, 0]);
  // one bar of iron from the foot to the tip, thick below and thin at the end, bent over like a crook
  k.tube(
    'plain',
    [[0, 0.5, 0], [0, 3, 0], [0, 5.6, 0], [0.22, 7, 0], [1.1, 8.05, 0], [2.7, 8.55, 0], [4.4, 8.6, 0], [5.6, 8.5, 0]], // prettier-ignore
    (t) => 0.17 - 0.09 * t,
    LEAD,
    30,
    8,
  );
  for (const [y, r] of [[1.9, 0.185], [3.9, 0.18], [5.4, 0.172]]) k.add('plain', new THREE.CylinderGeometry(r, r, 0.12, 9), IRON, [0, y, 0]); // prettier-ignore
  // two lanterns somebody left burning, one over the load and one by the winch: from the road it is the lit thing against the sky
  if (lantern)
    for (const [x, y, z] of [[4.75, 7.75, 0], [0.42, 2.9, 0]]) {
      k.box('glow', 0.34, 0.46, 0.34, [1.5, 0.85, 0.32], [x, y, z]);
      for (const u of [-1, 1]) k.box('plain', 0.46, 0.08, 0.46, IRON, [x, y + u * 0.27, z]);
      k.bar('plain', [x, y + 0.3, z], [x - 0.3, y + 0.75, z], 0.03, IRON);
    } // prettier-ignore
  k.bar('plain', [0.1, 5.4, 0], [2.75, 8.46, 0], 0.045, worn(1)); // its stay
  k.bar('plain', [0.08, 3.9, 0], [4.3, 8.5, 0], 0.03, IRON);
  // the wheel at the tip, the rope over it and back down to the winch
  k.add('plain', new THREE.TorusGeometry(0.15, 0.04, 6, 14), IRON, [5.6, 8.3, 0]);
  for (const s of [-1, 1]) k.box('plain', 0.09, 0.34, 0.02, worn(3), [5.6, 8.38, s * 0.06]);
  k.tube(
    'plain',
    [
      [5.55, 8.46, 0.1],
      [4.2, 8.52, 0.17],
      [2.4, 8.3, 0.2],
      [0.9, 7.4, 0.22],
      [0.36, 5.8, 0.24],
      [0.3, 3.4, 0.24],
      [0.3, 1.5, 0.22],
    ],
    () => 0.022,
    0x1e1c20,
    16,
    5,
  );
  for (const s of [-1, 1]) {
    k.box('plain', 0.5, 0.1, 0.05, IRON, [0.22, 1.32, s * 0.24]);
    k.add('plain', new THREE.CylinderGeometry(s > 0 ? 0.3 : 0.2, s > 0 ? 0.3 : 0.2, 0.045, 16).rotateX(Math.PI / 2), worn(s + 7), [0.32, 1.32, s * 0.2]);
  }
  k.add('wood', new THREE.CylinderGeometry(0.12, 0.12, 0.36, 12).rotateX(Math.PI / 2), 0x8a7448, [0.32, 1.32, 0]);
  k.bar('plain', [0.32, 1.32, 0.27], [0.62, 1.05, 0.29], 0.035, IRON);
  k.bar('wood', [0.62, 1.05, 0.28], [0.62, 1.05, 0.5], 0.045, 0xc0a078);
  return k.group();
}
