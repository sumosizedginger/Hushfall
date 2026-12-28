// A SECRET DOOR (SECRET_TELL in defs.js has the numbers and why). In the wall stands a slab whose courses do not line up with the wall's, with a dark gap
// round it, and the light of the room behind comes out of the gap unevenly and lies on the floor in front of it. A panel you SHOOT open has no slab: it is
// a wall split by a branching crack with the same light in it. The slab, the crack and their light ride with the panel when it opens; the light on
// the floor stays, as light coming through the opening. No per-frame work: two draw calls a panel besides the wall itself.
import * as THREE from 'three';
import { SECRET_TELL as T } from '../engine/defs.js';
import { Kit, chance } from './props_quay.js';

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
/** its light is for whoever stands near it: all of it as far as T.near metres, nothing from T.far on (numbers and why: defs.js) */
function faint() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vAway;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvAway = length(mvPosition.xyz);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAway;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - smoothstep(${T.near.toFixed(1)}, ${T.far.toFixed(1)}, vAway);`,
      );
  };
  m.customProgramCacheKey = () => 'secret-faint';
  return m;
}
/** additive quads in one vertex-coloured mesh; `k` is the strength: one number, or one for each corner (a glow that fades to nothing) */
function glowBuilder() {
  const pos = [],
    col = [],
    idx = [],
    c = new THREE.Color(T.color);
  return {
    quad(ctr, u, v, hu, hv, k) {
      const b = pos.length / 3;
      CORNERS.forEach(([a, d], i) => {
        const kk = Array.isArray(k) ? k[i] : k;
        for (let n = 0; n < 3; n++) pos.push(ctr[n] + u[n] * a * hu + v[n] * d * hv);
        col.push(c.r * kk, c.g * kk, c.b * kk);
      });
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    mesh() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, faint());
      m.renderOrder = 3;
      m.frustumCulled = false;
      return m;
    },
  };
}
/** the slot at the foot of a panel that says `look: 'slot'`, metres */
const SLOT = { wide: 1.24, high: 0.085 };
/** a number from 0 to 1 that is always the same for the same place */
const hash = (a, b, c) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** how strong the light is at each knot along a side of the gap: uneven, never out */
export const leaks = (n, a, b, side) => Array.from({ length: n + 1 }, (_, i) => T.leak[0] + (T.leak[1] - T.leak[0]) * hash(a + i * 3, b + i, side));

/** the door's size in a panel `span` metres high */
export const doorSize = (span) => ({ w: T.width, h: Math.min(T.height, span - 0.25) });

const add3 = (p, u, a, v, b) => [p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b, p[2] + u[2] * a + v[2] * b];
const UP = [0, 1, 0];

/** a line of light from (x0, y0) to (x1, y1) on a face, with a glow each side that fades to nothing */
function streak(g, at, along, x0, y0, x1, y1, w, k0, k1, glow = T.glow) {
  const len = Math.hypot(x1 - x0, y1 - y0),
    dx = (x1 - x0) / len,
    dy = (y1 - y0) / len,
    dir = [along[0] * dx, dy, along[2] * dx],
    side = [along[0] * dy, -dx, along[2] * dy],
    mid = add3(at, along, (x0 + x1) / 2, UP, (y0 + y1) / 2);
  g.quad(mid, side, dir, w / 2, len / 2, [k0, k0, k1, k1]);
  for (const s of [-1, 1]) {
    const out = [side[0] * s, side[1] * s, side[2] * s];
    g.quad(add3(mid, out, glow / 2, UP, 0), out, dir, glow / 2, len / 2, [k0 * T.soft, 0, 0, k1 * T.soft]);
  }
}

/** the glow round an outer corner of the door: strongest at the corner, nothing at its other edges */
const corner = (g, at, along, x, y, side, k) =>
  g.quad(
    add3(at, along, x + (side * T.glow) / 2, UP, y + T.glow / 2),
    along,
    UP,
    T.glow / 2,
    T.glow / 2,
    side > 0 ? [k * T.soft, 0, 0, 0] : [0, k * T.soft, 0, 0],
  );

/** the slab and its gap, added to the panel's own wall quads `q` */
function slab(q, S, face, along, out, w, h, fy) {
  const rect = (x0, x1, y0, y1, off, shade, slip) => {
    const p = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ].map(([x, y]) => [face[0] + along[0] * x + out[0] * off, fy + y, face[2] + along[2] * x + out[2] * off]);
    q.add(
      p,
      out,
      p.map((r) => [(r[0] + r[2]) / S + slip[0], (r[1] - fy) / S + slip[1]]),
      p.map(() => [shade, shade, shade]),
    );
  };
  rect(-w / 2 - T.gap, w / 2 + T.gap, 0, h + T.gap, 0.006, 0.1, [0, 0]);
  rect(-w / 2, w / 2, 0.05, h, 0.014, T.shade, T.slip);
}

/** the one panel only the sea opens (engine/sluice.js): a riveted iron flap on two hinges, eaten by salt. Anybody can see that no hand will move it */
function ironFlap(face, out, w, h, fy) {
  const k = new Kit(),
    rust = (x, y) => {
      const r = chance(Math.round(x * 7 + 40), Math.round(y * 5));
      return r > 0.62 ? [0.36, 0.13, 0.06] : [0.09 + 0.05 * r, 0.085 + 0.04 * r, 0.1 + 0.04 * r];
    };
  k.place([face[0], fy, face[2]], [0, Math.atan2(out[0], out[2]), 0]);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 3; i++) k.box('plain', w / 3 - 0.02, h / 4 - 0.02, 0.07, rust(i, j), [((i - 1) * w) / 3, 0.04 + (h * (j + 0.5)) / 4, 0.05]);
  for (const y of [0.2, 0.8]) k.box('plain', w + 0.12, 0.15, 0.05, 0x24222a, [0, h * y, 0.1]);
  for (const s of [-1, 1]) {
    k.box('plain', 0.12, h * 0.86, 0.05, 0x24222a, [s * w * 0.36, h * 0.5, 0.11]);
    k.add('plain', new THREE.CylinderGeometry(0.075, 0.075, 0.34, 9), 0x3a3640, [s * w * 0.34, h + 0.06, 0.1], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 5; i++) k.ball('plain', 0.035, 0x5a5460, [s * w * 0.36, h * (0.14 + 0.18 * i), 0.15], [1, 1, 0.6], 6);
  }
  k.add('plain', new THREE.TorusGeometry(0.13, 0.026, 6, 16), 0x5a5460, [0, h * 0.42, 0.13]);
  return k.group();
}

/** the light on the floor: strongest at the door's foot, nothing at its other three edges */
function pool(g, foot, along, out, w) {
  const [reach, side, k] = T.pool,
    at = (x) => add3(foot, along, x, out, reach / 2);
  g.quad(at(0), along, out, w / 2, reach / 2, [k, k, 0, 0]);
  g.quad(at(w / 2 + side / 2), along, out, side / 2, reach / 2, [k, 0, 0, 0]);
  g.quad(at(-w / 2 - side / 2), along, out, side / 2, reach / 2, [0, k, 0, 0]);
}

/**
 * the same light through the thickness of the wall, from the pool on one side to the pool on the other: nobody sees it before the panel is out of the way. Without it
 * both pools ended in a hard line at the wall and the floor between them lay dark ("Floor boards are not square with the door": the owner, 2026-12-28)
 */
function sill(g, centre, along, out, w, S) {
  const [, side, k] = T.pool,
    reach = Math.min(side, (S - w) / 2),
    edge = k * (1 - reach / side); // (cut off by the side of the opening where the pool would go on)
  g.quad(centre, along, out, w / 2, S / 2, k);
  if (reach > 0)
    for (const s of [-1, 1])
      g.quad(add3(centre, along, s * (w / 2 + reach / 2), UP, 0), along, out, reach / 2, S / 2, s > 0 ? [k, edge, edge, k] : [edge, k, k, edge]);
}

/** the crack: [x, share of the panel's height] from the floor up, and two branches off it */
const CRACK = [
  [-0.05, 0.03],
  [0.13, 0.2],
  [-0.12, 0.36],
  [0.1, 0.53],
  [-0.03, 0.66],
  [0.08, 0.82],
];
const BRANCHES = [
  [1, 0.46, 0.33],
  [2, -0.5, 0.52],
  [3, 0.42, 0.68],
];

/**
 * one secret panel: { holder (moves with the panel), still (stays: the light on the floor) }. `q` already holds the panel's own wall faces;
 * `material` is the wall's.
 */
export function secretPanel(map, s, S, fy, span, q, material) {
  const [cx, cz] = s.panel,
    holder = new THREE.Group(),
    wall = glowBuilder(),
    floor = glowBuilder(),
    { w, h } = doorSize(span);
  let open = 0,
    way = null;
  for (const [dx, dz] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    const nk = map.kind(cx + dx, cz + dz);
    if ((nk !== 'floor' && nk !== 'outdoor') || s.by) continue; // (what only one thing brings down does not say so: engine/cracks.js)
    open++;
    way = [dx, dz];
    const along = [dz, 0, -dx],
      out = [dx, 0, dz],
      face = [(cx + 0.5 + dx / 2) * S, 0, (cz + 0.5 + dz / 2) * S],
      lit = [face[0] + dx * 0.02, fy, face[2] + dz * 0.02];
    if (s.open === 'shoot') {
      const k = leaks(CRACK.length, cx, cz, 9);
      for (let i = 0; i + 1 < CRACK.length; i++) {
        const [x0, y0] = CRACK[i],
          [x1, y1] = CRACK[i + 1];
        streak(wall, lit, along, x0, y0 * span, x1, y1 * span, 0.05 - i * 0.006, 0.4 + 0.6 * k[i], 0.4 + 0.6 * k[i + 1]);
      }
      for (const [i, x, y] of BRANCHES) streak(wall, lit, along, CRACK[i][0], CRACK[i][1] * span, x, y * span, 0.024, 0.5, 0.03, T.glow / 2);
    } else {
      if (s.look === 'slot') {
        // the wall itself, whole, but it does not quite come down to the floor: a slot as high as a hand, and somebody left a lamp on behind it
        const p = (x, y) => [face[0] + along[0] * x + dx * 0.008, fy + y, face[2] + along[2] * x + dz * 0.008],
          m = SLOT.wide / 2;
        q.add([p(-m, 0), p(m, 0), p(m, SLOT.high), p(-m, SLOT.high)], out, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], Array(4).fill([0.06, 0.05, 0.05])); // prettier-ignore
        const k = leaks(6, cx, cz, 3);
        for (let i = 0; i < 6; i++)
          streak(
            wall,
            lit,
            along,
            -m + (i * SLOT.wide) / 6,
            0.03,
            -m + ((i + 1) * SLOT.wide) / 6,
            0.03,
            SLOT.high * 0.7,
            0.55 + 0.45 * k[i],
            0.55 + 0.45 * k[i + 1],
          );
        pool(floor, [face[0], fy + 0.045, face[2]], along, out, SLOT.wide);
        continue;
      }
      if (s.open === 'sea') holder.add(ironFlap(face, out, w, h, fy));
      else slab(q, S, face, along, out, w, h, fy);
      const e = w / 2 + T.gap / 2,
        n = 7,
        L = leaks(n, cx, cz, 1 + dx),
        R = leaks(n, cx, cz, 5 + dz),
        U = leaks(4, cx, cz, 13);
      U[0] = L[n];
      U[4] = R[n];
      for (let i = 0; i < n; i++) {
        const y0 = (h * i) / n,
          y1 = (h * (i + 1)) / n;
        streak(wall, lit, along, -e, y0, -e, y1, T.line, L[i], L[i + 1]);
        streak(wall, lit, along, e, y0, e, y1, T.line, R[i], R[i + 1]);
      }
      for (let i = 0; i < 4; i++)
        streak(wall, lit, along, -e + (2 * e * i) / 4, h + T.gap / 2, -e + (2 * e * (i + 1)) / 4, h + T.gap / 2, T.line, U[i], U[i + 1]);
      corner(wall, lit, along, -e, h + T.gap / 2, -1, U[0]);
      corner(wall, lit, along, e, h + T.gap / 2, 1, U[4]);
      streak(wall, lit, along, -e, 0.03, e, 0.03, T.line, 1, 1);
    }
    pool(floor, [face[0], fy + 0.045, face[2]], along, out, s.open === 'shoot' ? 0.5 : w);
  }
  if (open === 2) {
    const wide = s.look === 'slot' ? SLOT.wide : s.open === 'shoot' ? 0.5 : w;
    sill(floor, [(cx + 0.5) * S, fy + 0.045, (cz + 0.5) * S], [way[1], 0, -way[0]], [way[0], 0, way[1]], wide, S);
  }
  holder.add(new THREE.Mesh(q.geometry(), material));
  if (open) holder.add(wall.mesh());
  holder.userData = { base: 0, span: span - 0.05 };
  return { holder, still: open ? [floor.mesh()] : [] };
}
