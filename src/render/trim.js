// THE JOINERY (2026-12-23): what makes a room a building and not a box: piers down a long wall and the cornice over them, trusses under a high roof, the lip of a
// gallery, panelled steps with brass on their edges, the rail beside a stair, piles in the water. Drawn only, a hand proud of the walls at most: nothing here
// stops a foot or a shot. A level lists what it wants in WORKS[id].trim (quayworks.js), in metres:
//   piers    [{ from: [x, z], to: [x, z], n: [nx, nz], step, top, first }]   down a wall, looking along n, skipping what is not wall
//   oak      the same as piers, in oak: an upstairs room
//   cornice  [[x0, z0, x1, z1, 'oak' if it is], ...]   round every wall inside that box, under the ceiling
//   trusses  [{ a: [x, z], b: [x, z], y, h }]   from wall to wall, y = its top
//   edges    [[x0, z0, x1, z1, panel], ...]   every step down inside that box: a brass lip, a kerb on a high one; `panel` = its front is oak
//   rails    [[[x, y, z], [x, y, z], n], ...]   a handrail and its brackets to the wall behind it (n = the way off the wall)
//   lost     [{ at: [x, z], n: [nx, nz] }, ...]   a rack against the wall behind it, of what people left at the counter and never came back for
//   coats    [{ from: [x, z], to: [x, z], y }]   a rail under the ceiling, y = its height, and what people were wearing hung along it, empty
//   piles    [[x, z, how many], ...]   old timber in the water, its foam round it
import * as THREE from 'three';
import { makePillar } from './models.js';
import { chance, Kit } from './props_quay.js';

const IRON = 0x3a4048,
  BRASS = 0xb8843a,
  STONE = 0x7c7a80,
  OAK = 0x6a4428,
  INK = 0x1c1822;
const tone = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

function pier(k, x, z, n, y0, top, main = STONE) {
  const at = (w, h, d, y, c) => k.box('plain', n[0] ? d : w, h, n[0] ? w : d, c, [x + n[0] * (d / 2), y, z + n[1] * (d / 2)]);
  at(0.86, 0.5, 0.24, y0 + 0.25, tone(main, 0.8));
  at(0.76, 0.1, 0.2, y0 + 0.55, main);
  at(0.6, top - y0 - 0.6, 0.13, (y0 + 0.6 + top) / 2, tone(main, 0.92));
  at(0.3, top - y0 - 2, 0.16, (y0 + 0.8 + top - 0.4) / 2, tone(main, 0.7)); // (a sunk panel, drawn as a darker one)
  at(0.72, 0.12, 0.2, top - 0.62, BRASS);
  at(0.8, 0.5, 0.26, top - 0.3, main);
}
/** where along its wall each pier of a row stands: [x, z]. None in front of a picture */
const pierSpots = ({ from, to, n, step, first = step / 2 }, pictures = []) => {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]),
    out = [];
  for (let u = first; u < L; u += step) out.push([from[0] + ((to[0] - from[0]) * u) / L, from[1] + ((to[1] - from[1]) * u) / L]);
  const before = (x, z) => (P) =>
    P.n[0] === n[0] &&
    P.n[1] === n[1] &&
    Math.abs((x - P.at[0]) * n[0] + (z - P.at[2]) * n[1]) < 0.4 &&
    Math.abs((x - P.at[0]) * n[1] + (z - P.at[2]) * n[0]) < P.w / 2 + 0.5;
  return out.filter(([x, z]) => !pictures.some(before(x, z)));
};
/** the wall cells they stand against: no shelf or pipe behind one */
export const pierCells = (T, pictures, S = 2) =>
  [...(T?.piers ?? []), ...(T?.oak ?? [])].flatMap((R) =>
    pierSpots(R, pictures).flatMap(([x, z]) =>
      [-0.45, 0.45].map((s) => [Math.floor((x - R.n[0] * 0.5 + R.n[1] * s) / S), Math.floor((z - R.n[1] * 0.5 + R.n[0] * s) / S)].join()),
    ),
  );

function truss(k, { a, b, y, h = 0.85 }) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
    P = (u, v) => [a[0] + d[0] * u, y - v, a[1] + d[1] * u],
    n = Math.max(2, Math.round(L / 2)),
    s = L / n,
    chord = (v, t) => k.box('plain', d[0] ? L : t, 0.14, d[0] ? t : L, tone(IRON, 1.1), P(L / 2, v));
  chord(0.07, 0.24);
  chord(h, 0.2);
  for (let i = 0; i <= n; i++) {
    k.bar('plain', P(i * s, 0.1), P(i * s, h), 0.08, IRON);
    if (i < n) k.bar('plain', P((i + (i % 2)) * s, 0.1), P((i + 1 - (i % 2)) * s, h), 0.07, tone(IRON, 0.8));
  }
}

const COATS = [0x7a3226, 0x2f4b54, 0x6a5a34, 0x584058, 0x3c4a34, 0x8a6a3a];
/**
 * three metres of shelf, its back to the wall at z = 0: cases with their tags, hats, umbrellas; and along the bottom the shoes, in pairs, the
 * small ones too. No deeper than 0.23: a body keeps 0.32 off a wall
 */
function lostRack(k, seed) {
  const r = (a, b) => chance(seed + a * 3, b),
    col = (v) => COATS[Math.floor(v * COATS.length) % COATS.length];
  for (const x of [-1.48, 0, 1.48]) k.box('wood', 0.07, 2.35, 0.21, OAK, [x, 1.175, 0.105]);
  for (const y of [0.22, 0.95, 1.62, 2.3]) k.box('wood', 3.03, 0.045, 0.225, tone(OAK, 1.15), [0, y, 0.1125]);
  for (let i = 0; i < 9; i++) {
    const small = r(1, i) < 0.4 ? 0.62 : 1,
      x = -1.34 + i * 0.33;
    if (r(2, i) < 0.12) continue; // (one place stands empty)
    for (const s of [-0.055, 0.055]) {
      k.box('plain', 0.075 * small, 0.06 * small, 0.2 * small, tone(col(r(3, i)), 0.55), [x + s * small, 0.245 + 0.03 * small, 0.118]);
      k.box('plain', 0.07 * small, 0.12 * small, 0.1 * small, tone(col(r(3, i)), 0.5), [x + s * small, 0.245 + 0.09 * small, 0.118 - 0.05 * small]);
    }
  }
  for (const [row, y] of [0.975, 1.645].entries())
    for (let x = -1.4, i = 0; x < 1.15; i++) {
      const w = 0.32 + 0.3 * r(5 + row, i),
        h = 0.24 + 0.26 * r(7 + row, i),
        c = col(r(9 + row, i));
      if (r(11 + row, i) < 0.72) {
        k.box('plain', w, h, 0.19, c, [x + w / 2, y + h / 2, 0.105]);
        for (const u of [0.22, 0.78]) k.box('plain', 0.035, h + 0.008, 0.2, tone(c, 0.5), [x + w * u, y + h / 2, 0.105]);
        k.box('plain', 0.12, 0.03, 0.03, INK, [x + w / 2, y + h * 0.82, 0.211]);
        k.box('plain', 0.07, 0.1, 0.006, 0xe4d2a6, [x + w / 2 + 0.05, y + h * 0.5, 0.21], [0, 0, 0.2]);
      } else {
        // a hat
        k.add('plain', new THREE.CylinderGeometry(0.112, 0.112, 0.02, 14), tone(c, 0.8), [x + w / 2, y + 0.012, 0.115]);
        k.add('plain', new THREE.CylinderGeometry(0.066, 0.076, 0.11, 12), tone(c, 0.9), [x + w / 2, y + 0.07, 0.115]);
        k.add('plain', new THREE.CylinderGeometry(0.079, 0.079, 0.026, 12), INK, [x + w / 2, y + 0.032, 0.115]);
      }
      x += w + 0.05 + 0.1 * r(13 + row, i);
    }
  for (let i = 0; i < 3; i++)
    if (r(15, i) > 0.4) k.bar('plain', [-1.1 + i * 1.0, 0.94, 0.225], [-1.02 + i * 1.0 + 0.1 * r(16, i), 0.02, 0.225], 0.02, tone(col(r(17, i)), 0.7)); // (umbrellas)
}

/**
 * a coat on its hanger, nobody in it: the hook at (0, 0, 0), its front to +z. `small` for a child's. Its hem ends 1.36 m under the rail at the most, so on a rail at
 * 3.75 it clears a head
 */
function emptyCoat(k, seed, small) {
  const r = (i) => chance(seed, i + 40),
    c = COATS[Math.floor(r(1) * COATS.length) % COATS.length],
    s = small ? 0.62 : 1,
    long = (small ? 0.62 : 0.86) + 0.3 * r(2) * s,
    top = -0.1,
    // darker in the folds and to the hem
    cloth = (f) => (x, y) => {
      const v = new THREE.Color(c).multiplyScalar(f * (0.86 + 0.5 * (y / long)) * (0.9 + 0.2 * Math.abs(Math.sin(x * 40))));
      return [v.r, v.g, v.b];
    };
  k.bar('plain', [0, 0.03, 0], [0, top + 0.02, 0], 0.012, IRON);
  k.box('plain', 0.4 * s, 0.03, 0.04, OAK, [0, top, 0]);
  // shoulders, a waist, a wide hem: turned like a pot and pressed flat
  const hem = (0.31 + 0.07 * r(3)) * s,
    prof = [[0.06 * s, 0], [0.2 * s, -0.05], [0.225 * s, -0.13], [0.185 * s, -0.4 * long], [0.24 * s, -0.68 * long], [hem, -long]], // prettier-ignore
    flat = 0.36,
    y0 = top + 0.01;
  k.add('plain', new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 12), cloth(1.05), [0, y0, 0], [0, 0, 0], [1, 1, flat]); // prettier-ignore
  for (const a of [-1, 1]) {
    // a sleeve hangs clear of the waist, its cuff a little forward
    const out = 0.05 + 0.07 * r(a + 5);
    k.add(
      'plain',
      new THREE.CylinderGeometry(0.062 * s, 0.05 * s, 0.58 * s, 7),
      cloth(0.85),
      [a * (0.225 + out / 2) * s, y0 - 0.07 - 0.29 * s, 0.03 * s],
      [-0.12, 0, a * out * 1.6],
    );
    k.box('plain', 0.07 * s, 0.17 * s, 0.016, tone(c, 1.35), [a * 0.05 * s, top - 0.09, 0.085 * s], [0.12, 0, a * 0.42]);
  }
  // where it closes, its buttons, and the number they were given
  const front = prof.slice(2).map(([a, b]) => [0, y0 + b, a * flat + 0.004]);
  for (let q = 0; q < 3; q++) k.bar('plain', front[q], front[q + 1], 0.01, INK);
  for (let q = 0; q < 3; q++) k.box('plain', 0.028 * s, 0.028 * s, 0.012, BRASS, [0.035 * s, y0 - 0.2 * s - q * 0.11 * s, 0.078 * s]);
  k.box('plain', 0.075, 0.11, 0.006, 0xe4d2a6, [-0.11 * s, top - 0.24 * s, 0.09 * s], [0.06, 0, 0.16 * (r(7) - 0.5)]);
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // prettier-ignore
/** each edge of a floor cell inside `box` that `want(cell, next)` answers for: what(answer, x, z (its middle), n (out of the cell)) */
function edges(map, box, want, what) {
  const S = map.cell,
    [x0, z0, x1, z1] = box.map((v) => Math.floor(v / S));
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++)
      if (map.kind(x, z) === 'floor')
        for (const n of SIDES) {
          const r = want([x, z], [x + n[0], z + n[1]]);
          if (r) what(r, (x + 0.5 + n[0] * 0.5) * S, (z + 0.5 + n[1] * 0.5) * S, n);
        }
}

/** all of a level's joinery, a slice at a time, into `still` */
export function* trimSteps(T, map, still, pictures = []) {
  const S = map.cell,
    cell = (x, z) => [Math.floor(x / S), Math.floor(z / S)],
    k = new Kit();
  for (const R of [...(T.piers ?? []), ...(T.oak ?? [])]) {
    yield;
    const { n, top } = R,
      oak = T.oak?.includes(R);
    for (const [x, z] of pierSpots(R, pictures)) {
      const side = [-0.45, 0.45].map((s) => [x + n[1] * s, z + n[0] * s]);
      k.breaks = oak ? { kind: 'panel', n } : null; // (stone is the wall's)
      if (side.every(([a, b]) => map.kind(...cell(a + n[0] * 0.5, b + n[1] * 0.5)) === 'floor' && map.kind(...cell(a - n[0] * 0.5, b - n[1] * 0.5)) === 'wall'))
        pier(k, x, z, n, map.floor(...cell(x + n[0] * 0.5, z + n[1] * 0.5)), top, oak ? OAK : STONE);
    }
    k.breaks = null;
  }
  const bar = (n, w, h, d, c, x, y, z, out) => k.box('plain', n[0] ? d : w, h, n[0] ? w : d, c, [x + n[0] * out, y, z + n[1] * out]);
  for (const [x0, z0, x1, z1, wood] of T.cornice ?? []) {
    yield;
    const box = [x0, z0, x1, z1],
      main = wood ? OAK : STONE;
    edges(
      map,
      box,
      (a, b) => map.kind(...b) === 'wall' && map.ceilingAt(...a),
      (y, x, z, n) => {
        // (its ends a little past the corner: flush with the wall round it, the two fought)
        bar(n, S + 0.01, 0.26, 0.2, tone(main, 0.75), x, y - 0.14, z, -0.1);
        bar(n, S + 0.01, 0.09, 0.3, main, x, y - 0.045, z, -0.15);
      },
    );
  }
  for (const t of T.trusses ?? []) {
    yield;
    truss(k, t);
  }
  for (const [x0, z0, x1, z1, panel] of T.edges ?? []) {
    yield;
    edges(
      map,
      [x0, z0, x1, z1],
      (a, b) => map.kind(...b) === 'floor' && map.floor(...a) - map.floor(...b) > 0.3 && [map.floor(...a), map.floor(...b)],
      ([y, low], x, z, n) => {
        const h = y - low;
        bar(n, S + 0.03, 0.05, 0.1, BRASS, x, y - 0.012, z, -0.02);
        if (h > 1.4) {
          // the slab of a gallery: its kerb, its moulding
          bar(n, S + 0.1, 0.16, 0.22, tone(STONE, 0.9), x, y + 0.06, z, -0.09);
          bar(n, S + 0.1, 0.34, 0.12, tone(STONE, 0.7), x, y - 0.2, z, 0.05);
          bar(n, S + 0.1, 0.08, 0.18, STONE, x, y - 0.4, z, 0.07);
        } else if (panel) {
          bar(n, S + 0.03, h - 0.04, 0.03, tone(OAK, 0.6), x, low + h / 2 - 0.02, z, 0.015);
          for (const s of [-0.5, 0.5]) bar(n, S * 0.42, h - 0.2, 0.03, OAK, x + n[1] * s * S * 0.5, low + h / 2 - 0.01, z + n[0] * s * S * 0.5, 0.026);
        }
      },
    );
  }
  for (const [a, b, n] of T.rails ?? []) {
    yield;
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      L = A.distanceTo(B);
    // in lengths of two metres, each on its own bracket: a length breaks out of it
    for (let i = 0, m = Math.max(1, Math.round(L / 1.9)); i < m; i++) {
      const [q, p, r] = [i, i + 0.5, i + 1].map((u) => A.clone().lerp(B, u / m).toArray()); // prettier-ignore
      k.breaks = { kind: 'rail', n };
      k.bar('plain', q, r, 0.075, tone(OAK, 1.2));
      k.bar('plain', p, [p[0] - n[0] * 0.12, p[1] - 0.12, p[2] - n[1] * 0.12], 0.03, BRASS);
    }
    k.breaks = null;
  }
  for (const [i, { at, n }] of (T.lost ?? []).entries()) {
    yield;
    k.place([at[0], map.floor(...cell(at[0] + n[0], at[1] + n[1])), at[1]], [0, Math.atan2(n[0], n[1]), 0]);
    k.breaks = { kind: 'shelf', n };
    lostRack(k, i * 13 + 1);
    k.breaks = null;
    k.place();
  }
  for (const [i, { from, to, y }] of (T.coats ?? []).entries()) {
    yield;
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]),
      at = (u) => [from[0] + ((to[0] - from[0]) * u) / L, from[1] + ((to[1] - from[1]) * u) / L],
      yaw = Math.atan2(to[0] - from[0], to[1] - from[1]);
    k.bar('plain', [from[0], y, from[1]], [to[0], y, to[1]], 0.026, IRON);
    for (const u of [0.15, L / 2, L - 0.15]) {
      const [x, z] = at(u);
      k.bar('plain', [x, y, z], [x, map.ceilingAt(...cell(x, z)) + 0.1, z], 0.02, IRON);
    }
    for (let u = 0.3, j = 0; u < L - 0.2; j++) {
      const s = i * 100 + j,
        [x, z] = at(u);
      if (chance(s, 31) > 0.14) {
        k.place([x, y - 0.03, z], [0, yaw + 0.5 * (chance(s, 32) - 0.5), 0]);
        k.breaks = { kind: 'coat', n: null };
        emptyCoat(k, s, chance(s, 33) < 0.24);
        k.breaks = null;
        k.place();
      }
      u += 0.3 + 0.16 * chance(s, 34);
    }
  }
  for (const [i, [x, z, n]] of (T.piles ?? []).entries()) {
    yield;
    for (let j = 0; j < n; j++) {
      const r = 0.14 + 0.05 * chance(i, j),
        px = x + (chance(i * 5, j) - 0.5) * 1.5,
        pz = z + (chance(j, i * 7) - 0.5) * 1.5,
        h = 0.9 + 1.5 * chance(i + j, 4),
        lean = [(chance(i, j + 9) - 0.5) * 0.3, 0, (chance(j, i + 9) - 0.5) * 0.3];
      const y = PILE;
      k.add('wood', new THREE.CylinderGeometry(r * 0.86, r, h + 1.2, 8), (_, py) => tint(0x5a4434, py > h * 0.3 ? 1 : 0.55), [px, y + h / 2 - 0.6, pz], lean);
      k.add(
        'plain',
        new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.05, 8),
        0x8a745a,
        [px - Math.sin(lean[2]) * h * 0.95, y + h - 0.02, pz + Math.sin(lean[0]) * h * 0.95],
        lean,
      );
      if (j % 2 === 0)
        k.add('plain', new THREE.TorusGeometry(r * 1.05, 0.05, 5, 10).rotateX(Math.PI / 2), 0xb09a70, [px, y + 0.55 + 0.4 * chance(i, j), pz], lean);
      k.add('glow', new THREE.RingGeometry(r * 1.1, r * 1.9, 12).rotateX(-Math.PI / 2), 0xb98a96, [px, y + 0.03, pz]);
    }
  }
  yield;
  if (k.parts.size) still.add(k.group());
}
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray(),
  PILE = -0.55; // the water's face (levelmesh.js WATER_Y)

/** a square pillar of a low room, `H` metres: its stone foot, irons up its corners against the carts, a collar under the beams */
export function quayPillar(tex, H) {
  const g = makePillar(tex, H),
    k = new Kit();
  k.box('plain', 1.3, 0.4, 1.3, tone(STONE, 0.72), [0, 0.2, 0]);
  k.box('plain', 1.22, 0.1, 1.22, STONE, [0, 0.45, 0]);
  for (const x of [-0.53, 0.53]) for (const z of [-0.53, 0.53]) k.box('plain', 0.1, 1.25, 0.1, IRON, [x, 1.12, z]);
  for (const y of [1.72, H - 0.62]) k.box('plain', 1.17, 0.09, 1.17, tone(IRON, 0.9), [0, y, 0]);
  k.box('plain', 1.24, 0.16, 1.24, tone(STONE, 0.8), [0, H - 0.4, 0]);
  k.box('plain', 1.36, 0.32, 1.36, STONE, [0, H - 0.17, 0]);
  g.add(...k.group().children);
  return g;
}

/**
 * the ironwork of a door (levelmesh.js puts it on every one): strap hinges, a ring to pull; and on a locked one a bar across it and a plate with a keyhole a hand
 * high, in the metal of its key. `axis` = the way the wall runs; both faces
 */
export function doorIron(cell, H, axis, thick, key) {
  const k = new Kit(),
    plate = key ? (/iron/.test(key) ? 0x9aa4ac : 0xd0a040) : 0;
  for (const s of [-1, 1]) {
    // (its own space: x along the door, z out of it)
    k.place([0, 0, 0], [0, (axis === 'x' ? 0 : Math.PI / 2) + (s < 0 ? Math.PI : 0), 0]);
    const z = thick / 2,
      side = s * (cell / 2 - 0.08);
    for (const y of [0.42, Math.min(H - 0.45, 2.55)]) {
      k.box('plain', cell * 0.62, 0.085, 0.03, IRON, [side - s * cell * 0.31, y, z + 0.012]);
      k.box('plain', 0.16, 0.16, 0.03, IRON, [side - s * cell * 0.62, y, z + 0.012], [0, 0, Math.PI / 4]);
      for (let i = 0; i < 4; i++) k.ball('plain', 0.022, tone(IRON, 1.7), [side - s * (0.14 + i * cell * 0.15), y, z + 0.032], [1, 1, 0.6], 6);
    }
    const hx = -s * (cell / 2 - 0.3);
    k.box('plain', 0.11, 0.3, 0.03, tone(IRON, 0.9), [hx, 1.12, z + 0.012]);
    k.add('plain', new THREE.TorusGeometry(0.085, 0.016, 6, 14), tone(BRASS, 0.8), [hx, 1.06, z + 0.045], [0.12, 0, 0]);
    // a barred pane at the height of a face
    const wy = 0.492 * H + (key ? 0.14 : 0),
      wh = 0.19 * H;
    k.box('plain', 0.66, wh + 0.12, 0.05, tone(IRON, 0.85), [0, wy, z + 0.02]);
    k.box('plain', 0.52, wh, 0.02, 0x1a2430, [0, wy, z + 0.04]);
    k.box('plain', 0.07, wh * 1.05, 0.004, 0x46606c, [-0.09, wy, z + 0.052], [0, 0, -0.42]);
    for (const x of [-0.13, 0, 0.13]) k.box('plain', 0.03, wh + 0.04, 0.03, tone(IRON, 0.7), [x, wy, z + 0.065]);
    if (!key) continue;
    k.box('plain', cell * 0.92, 0.15, 0.06, tone(IRON, 0.75), [0, 0.98, z + 0.03]);
    k.box('plain', 0.42, 0.5, 0.05, tone(plate, 0.55), [0, 0.98, z + 0.07]);
    k.box('plain', 0.36, 0.44, 0.05, plate, [0, 0.98, z + 0.08]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.ball('plain', 0.024, tone(plate, 1.25), [a * 0.14, 0.98 + b * 0.18, z + 0.105], [1, 1, 0.6], 6);
    k.add('plain', new THREE.CircleGeometry(0.058, 14), 0x08060a, [0, 1.03, z + 0.107]);
    k.add('plain', new THREE.CircleGeometry(0.075, 3, Math.PI / 2), 0x08060a, [0, 0.93, z + 0.1072], [0, 0, 0], [0.7, 1.25, 1]);
  }
  return k.group();
}
