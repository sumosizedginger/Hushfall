// THE CAST, SCULPTED (the owner, 2026-12-30: "I want to give you a job to polish models"). Until now a creature was put together from cones, boxes and lumps: a good
// outline, a shoebox for a foot, a pipe for an arm with a gap at the elbow. Ines was sculpted (figurekit.js), and next to her it showed. This lays the same sculpting over a
// creature's joints, and unlike hers it still wears the creature's own painted sheet:
//   flesh(R, joint, key, { field, lo, hi, grid, wears, tone, wrap })   a shape written as a distance, one skin over all of it
//   cloth(R, joint, key, { at, nu, nv, wears, tone, ... })             a coat, a rag: a surface written as a function
// `wears` says which cell of the sheet a place is painted with (a number, or a function of the place), `tone` what the paint is multiplied by there: creases go dark by
// themselves, mud, wear and bruises are the creature's own. `patch` = [u0, v0, u1, v1] uses a part of the cell only (a face wants no brush stroke across the eye).
// A shape is cut once for all the creatures that wear it (`key`), and never freed.
import * as THREE from 'three';
import { sculpt, sheet, smooth } from './figurekit.js';
import { keep } from './free.js';

const cut = new Map(),
  PAD = 0.035; // (a cell's rim belongs to its neighbours as soon as the picture is made small)
const WHITE = [1, 1, 1];

/** one shape in as many pieces as it wears cells: [[cell, geometry], ...] */
function pieces(g, { wears, wrap, patch = [0, 0, 1, 1] }) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    C = g.attributes.color,
    U = g.attributes.uv,
    ix = g.index.array,
    out = new Map();
  for (let q = 0; q < ix.length; q += 3) {
    const t = [ix[q], ix[q + 1], ix[q + 2]],
      m = [0, 0, 0];
    for (const v of t) for (let a = 0; a < 3; a++) m[a] += P.getComponent(v, a) / 3;
    const cell = typeof wears === 'function' ? wears(...m, N.getX(t[0]), N.getY(t[0]), N.getZ(t[0])) : wears;
    if (cell === null) continue; // (a hole in it)
    let o = out.get(cell);
    if (!o) out.set(cell, (o = { position: [], normal: [], color: [], uv: [] }));
    for (const v of t) {
      const [x, y, z] = [P.getX(v), P.getY(v), P.getZ(v)],
        [a, b] = U ? [U.getX(v), U.getY(v)] : wrap(x, y, z);
      o.position.push(x, y, z);
      o.normal.push(N.getX(v), N.getY(v), N.getZ(v));
      o.color.push(C.getX(v), C.getY(v), C.getZ(v));
      const u = PAD + (1 - 2 * PAD) * Math.min(1, Math.max(0, patch[0] + (patch[2] - patch[0]) * a)),
        w = PAD + (1 - 2 * PAD) * Math.min(1, Math.max(0, patch[1] + (patch[3] - patch[1]) * b));
      o.uv.push(((cell % 4) + u) / 4, 1 - (Math.floor(cell / 4) + 1 - w) / 4);
    }
  }
  return [...out].map(([cell, o]) => {
    const p = new THREE.BufferGeometry();
    for (const [k, l] of Object.entries(o)) p.setAttribute(k, new THREE.Float32BufferAttribute(l, k === 'uv' ? 2 : 3));
    return [cell, keep(p)];
  });
}
const LIGHT = 1.9; // (how much coarser the chisel is for the cut that is worn far away, nearfar.js)
const lay = (R, joint, name, o, make) => {
  const key = R.light ? name + '~' : name;
  if (!cut.has(key)) cut.set(key, pieces(make(), o));
  return cut.get(key).map(([, g]) => {
    const m = new THREE.Mesh(g, R.mat);
    if (o.pos) m.position.set(...o.pos);
    if (o.rot) m.rotation.set(...o.rot);
    (joint ? R.J[joint] : R.rig).add(m);
    return m;
  });
};
/** how dark a crease is: `shut` as sculpt gives it */
export const crease = (shut, k = 0.62) => 1 - k * smooth(0.12, 0.8, shut);
export const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const times = (c, k) => c.map((v) => v * k);

export function flesh(R, joint, key, o) {
  const { lo, hi } = o,
    cell = R.light ? Math.min(o.most ?? 0.09, o.grid * LIGHT) : o.grid,
    [cx, cz] = o.axis ?? [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2],
    // round it from the front to the back, the same on both sides: no seam to hide
    wrap = o.wrap ?? ((x, y, z) => [Math.abs(Math.atan2(x - cx, z - cz)) / Math.PI, (y - lo[1]) / (hi[1] - lo[1])]);
  return lay(R, joint, key, { ...o, wrap }, () =>
    sculpt({
      field: R.light ? (x, y, z) => o.field(x, y, z) - 0.14 * cell : o.field, // (a coarse chisel cuts every corner short: it is given a little more to cut)
      lo,
      hi,
      cell,
      eye: o.grid,
      hidden: o.hidden,
      soft: o.soft,
      paint: (x, y, z, n, shut) => times(o.tone?.(x, y, z, n, shut) ?? WHITE, crease(shut, o.dark)),
    }),
  );
}
export function cloth(R, joint, key, o) {
  return lay(R, joint, key, o, () => {
    const uv = [],
      g = sheet({
        ...o,
        nu: R.light ? Math.ceil(o.nu / LIGHT) : o.nu,
        nv: R.light ? Math.ceil(o.nv / LIGHT) : o.nv,
        paint: (u, v, inside, p) => {
          uv.push(u, v);
          return times(o.tone?.(u, v, inside, p) ?? WHITE, inside ? 0.45 : 1);
        },
      });
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  });
}
/** a turned thing that has had a life: dents that catch the light, and `tone(a, t)` for what has run down it (a round it, t 0..1 from the lip up) */
export function worn(pts, seg, { dent = 0.004, tone = null } = {}) {
  const g = new THREE.LatheGeometry(pts, seg),
    P = g.attributes.position,
    N = g.attributes.normal,
    top = pts[pts.length - 1].y || 1,
    col = [];
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)],
      a = Math.atan2(x, z),
      d = Math.sin(a * 3 + y * 13) * Math.sin(y * 17 - a * 2) + 0.6 * Math.sin(a * 7 + 1) * Math.sin(y * 31 + a);
    P.setXYZ(i, x + N.getX(i) * d * dent, y, z + N.getZ(i) * d * dent);
    col.push(...(tone?.(a, y / top) ?? WHITE));
  }
  g.computeVertexNormals();
  // (the first and the last ring of corners are one place)
  const M = g.attributes.normal,
    n = pts.length;
  for (let j = 0; j < n; j++) {
    const q = [0, 1, 2].map((e) => M.getComponent(j, e) + M.getComponent(seg * n + j, e)),
      l = Math.hypot(...q) || 1;
    for (const i of [j, seg * n + j]) M.setXYZ(i, q[0] / l, q[1] / l, q[2] / l);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** a church bell with its beads cast on: points for a lathe that ascends, `h` high, `lip` wide */
export function castBell(h, lip, { crown = 0.5, waist = 0.66, beads = [0.12, 0.17, 0.62, 0.67], steps = 20 } = {}) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      belly = waist + (1 - waist) * Math.pow(1 - smooth(0, 0.62, t), 1.7),
      top = t > 0.72 ? Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2)) : 1,
      bead = Math.max(0, ...beads.map((b) => 1 - Math.abs(t - b) / 0.026)) * 0.028;
    pts.push(new THREE.Vector2(Math.max(0.0005, lip * (belly * (crown + (1 - crown) * top) * (t > 0.985 ? 0.35 : 1) + bead)), t * h));
  }
  return pts;
}
