// Marrow Quay's horizon (2026-12-22): the ferry the whole level sends you to, the town on its hill, the lighthouse whose lamp the Signal House keeps
// lit. Drawn only, outside the grid: nothing here can touch play. Until this file the level ended at a lit panel in a brick wall, and there was
// nothing behind the yard but sky.
import * as THREE from 'three';
import { lam, bas } from './models.js';
import { haloMaterial } from './glowfx.js';

const seeded = (s) => () => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};
/** a box whose painted texture keeps one size (`tile` metres a repeat) on every face */
function slab(w, h, d, tile = 4) {
  const g = new THREE.BoxGeometry(w, h, d),
    uv = g.attributes.uv,
    n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)),
      ny = Math.abs(n.getY(i));
    uv.setXY(i, (uv.getX(i) * (nx > 0.5 ? d : w)) / tile, (uv.getY(i) * (ny > 0.5 ? d : h)) / tile);
  }
  return g;
}
const put = (g, geom, mat, x, y, z) => {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
/** a plan (x, z points) raised from y0 to y1; the painted texture at `tile` metres a repeat */
function raised(plan, y0, y1, tile = 4) {
  const s = new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, z))),
    g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, y1, 0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}

// a signwriter's letters: strokes of a flat brush on a grid of four by four (x from the left, y from the foot), a little serif where one ends
export const LETTERS = {
  O: [Array.from({ length: 17 }, (_, i) => [2 + 1.75 * Math.sin((i * Math.PI) / 8), 2 + 2 * Math.cos((i * Math.PI) / 8)])],
  R: [[[0.4, 0], [0.4, 4]], [[0.4, 4], [2.4, 4], [3.3, 3.6], [3.4, 2.9], [3, 2.25], [2.2, 2], [0.4, 2]], [[1.9, 2], [3.6, 0]]], // prettier-ignore
  I: [[[2, 0], [2, 4]]], // prettier-ignore
  N: [[[0.4, 0], [0.4, 4]], [[0.4, 4], [3.6, 0]], [[3.6, 0], [3.6, 4]]], // prettier-ignore
  F: [[[0.5, 0], [0.5, 4]], [[0.5, 3.9], [3.5, 3.9]], [[0.5, 2.1], [2.7, 2.1]]], // prettier-ignore
  E: [[[0.5, 0], [0.5, 4]], [[0.5, 3.9], [3.5, 3.9]], [[0.5, 2.05], [2.8, 2.05]], [[0.5, 0.1], [3.6, 0.1]]], // prettier-ignore
  Y: [[[0.2, 4], [2, 1.9]], [[3.8, 4], [2, 1.9]], [[2, 1.9], [2, 0]]], // prettier-ignore
  '>': [[[-0.4, 2], [3.9, 2]], [[2.4, 3.5], [4, 2], [2.4, 0.5]]], // prettier-ignore
  '<': [[[0.1, 2], [4.4, 2]], [[1.6, 3.5], [0, 2], [1.6, 0.5]]], // prettier-ignore
  ' ': [],
  C: [[[3.6, 3.2], [2.8, 3.9], [1.6, 3.95], [0.6, 3], [0.45, 1.6], [1.2, 0.3], [2.6, 0.05], [3.6, 0.8]]], // prettier-ignore
  D: [[[0.5, 0], [0.5, 4]], [[0.5, 3.9], [2.2, 3.8], [3.4, 2.8], [3.4, 1.2], [2.2, 0.15], [0.5, 0.1]]], // prettier-ignore
  H: [[[0.5, 0], [0.5, 4]], [[3.5, 0], [3.5, 4]], [[0.5, 2.05], [3.5, 2.05]]], // prettier-ignore
  L: [[[0.6, 0], [0.6, 4]], [[0.6, 0.1], [3.6, 0.1]]], // prettier-ignore
  M: [[[0.2, 0], [0.4, 4]], [[0.4, 4], [2, 1.2]], [[2, 1.2], [3.6, 4]], [[3.6, 4], [3.8, 0]]], // prettier-ignore
  T: [[[2, 0], [2, 4]], [[0.2, 3.9], [3.8, 3.9]]], // prettier-ignore
  U: [[[0.5, 4], [0.5, 1.2], [1.2, 0.2], [2.8, 0.2], [3.5, 1.2], [3.5, 4]]], // prettier-ignore
  V: [[[0.2, 4], [2, 0]], [[2, 0], [3.8, 4]]], // prettier-ignore
  6: [[[3.1, 3.7], [2.1, 3.95], [1, 3.1], [0.6, 1.6], [1, 0.4], [2, 0], [3.1, 0.5], [3.3, 1.4], [2.7, 2.2], [1.6, 2.25], [0.8, 1.6]]], // prettier-ignore
  7: [[[0.5, 3.9], [3.5, 3.9]], [[3.5, 3.9], [1.6, 0]]], // prettier-ignore
  8: [[[2, 2.1], [1, 2.6], [0.9, 3.4], [2, 4], [3.1, 3.4], [3, 2.6], [2, 2.1], [0.8, 1.5], [0.7, 0.6], [2, 0], [3.3, 0.6], [3.2, 1.5], [2, 2.1]]], // prettier-ignore
  9: [[[0.9, 0.3], [1.9, 0.05], [3, 0.9], [3.4, 2.4], [3, 3.6], [2, 4], [0.9, 3.5], [0.7, 2.6], [1.3, 1.8], [2.4, 1.75], [3.2, 2.4]]], // prettier-ignore
  P: [[[0.5, 0], [0.5, 4]], [[0.5, 3.9], [2.5, 3.9], [3.4, 3.4], [3.4, 2.5], [2.5, 1.95], [0.5, 1.95]]], // prettier-ignore
  X: [[[0.3, 0], [3.7, 4]], [[0.3, 4], [3.7, 0]]], // prettier-ignore
  K: [[[0.5, 0], [0.5, 4]], [[3.4, 4], [0.5, 1.7]], [[1.5, 2.4], [3.6, 0]]], // prettier-ignore
  W: [[[0.1, 4], [1, 0]], [[1, 0], [2, 2.8]], [[2, 2.8], [3, 0]], [[3, 0], [3.9, 4]]], // prettier-ignore
  A: [[[0.2, 0], [2, 4]], [[2, 4], [3.8, 0]], [[0.95, 1.4], [3.05, 1.4]]], // prettier-ignore
  S: [[[3.5, 3.4], [2.7, 3.95], [1.4, 3.95], [0.6, 3.3], [0.8, 2.5], [2, 2.05], [3.2, 1.55], [3.5, 0.8], [2.7, 0.1], [1.3, 0.05], [0.4, 0.6]]], // prettier-ignore
  G: [[[3.6, 3.3], [2.8, 3.9], [1.5, 3.9], [0.5, 2.9], [0.4, 1.4], [1.3, 0.2], [2.6, 0.05], [3.6, 0.7]], [[3.6, 0.1], [3.6, 1.8]], [[3.6, 1.8], [2.3, 1.8]]], // prettier-ignore
  0: [Array.from({ length: 17 }, (_, i) => [2 + 1.4 * Math.sin((i * Math.PI) / 8), 2 + 2 * Math.cos((i * Math.PI) / 8)])],
  1: [[[1.1, 3.2], [2.2, 4]], [[2.2, 4], [2.2, 0]], [[1.1, 0.1], [3.3, 0.1]]], // prettier-ignore
  2: [[[0.7, 3.1], [1.2, 3.8], [2.2, 4], [3.1, 3.6], [3.3, 2.8], [2.7, 1.9], [0.6, 0.1]], [[0.6, 0.1], [3.5, 0.1]]], // prettier-ignore
  3: [[[0.7, 3.4], [1.5, 3.95], [2.6, 3.9], [3.2, 3.1], [2.8, 2.3], [1.8, 2.1]], [[1.8, 2.1], [3, 1.8], [3.4, 1], [2.8, 0.2], [1.6, 0], [0.6, 0.5]]], // prettier-ignore
  5: [[[3.3, 3.9], [0.9, 3.9]], [[0.9, 3.9], [0.7, 2.2]], [[0.7, 2.2], [1.9, 2.5], [3, 2.1], [3.4, 1.2], [2.8, 0.25], [1.6, 0], [0.5, 0.4]]], // prettier-ignore
  B: [[[0.5, 0], [0.5, 4]], [[0.5, 3.9], [2.3, 3.9], [3.2, 3.4], [3.1, 2.5], [2.2, 2.1], [0.5, 2.1]], [[2.2, 2.1], [3.4, 1.7], [3.6, 0.8], [2.6, 0], [0.5, 0]]], // prettier-ignore
  Q: [Array.from({ length: 17 }, (_, i) => [2 + 1.75 * Math.sin((i * Math.PI) / 8), 2 + 2 * Math.cos((i * Math.PI) / 8)]), [[2.3, 1.3], [3.8, -0.4]]], // prettier-ignore
  4: [[[2.7, 0], [2.7, 4]], [[2.7, 4], [0.4, 1.2]], [[0.4, 1.2], [3.7, 1.2]]], // prettier-ignore
};
/** one stroke as a ribbon, upright strokes heavier than level ones, as a brush leaves them */
function stroke(pts, px, X, Y, z, pos) {
  const L = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy),
      w = 0.27 + 0.2 * Math.abs(dy / l),
      ext = i === 0 ? -0.16 : i === pts.length - 1 ? 0.16 : 0,
      flare = ext ? 1.18 : 1,
      c = [p[0] + (dx / l) * ext, p[1] + (dy / l) * ext];
    return [-1, 1].map((s) => [X - (c[0] - (dy / l) * w * flare * s - 2) * px, Y + (c[1] + (dx / l) * w * flare * s - 2) * px, z]);
  });
  for (let i = 0; i + 1 < L.length; i++) pos.push(...L[i][0], ...L[i + 1][1], ...L[i][1], ...L[i][0], ...L[i + 1][0], ...L[i + 1][1]);
}
/** painted words, read from -z (so they run toward -x), centred on (0, y), `px` metres a grid step */
export function lettering(g, text, mat, y, z, px) {
  const pos = [],
    step = px * 5.9;
  [...text].forEach((c, i) => LETTERS[c].forEach((s, k) => stroke(s, px, ((text.length - 1) / 2 - i) * step, y, z - k * 0.0003, pos)));
  const geo = new THREE.BufferGeometry(),
    n = pos.length / 3;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(n).fill([0, 0, -1]).flat(), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  // one flat colour: it goes into the letters themselves, so that words of every colour are one thing to draw with all the other painted pieces
  const c = mat.color,
    flat = mat.isMeshLambertMaterial && mat === lam({ color: c.getHex() });
  if (flat) geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill([c.r, c.g, c.b]).flat(), 3));
  put(g, geo, flat ? lam({ vertexColors: true, side: THREE.DoubleSide }) : mat, 0, 0, 0);
}

/** what the ferry is, in metres: her side is the plane z = 0, she lies toward +z, her bow at -x, her boarding door at x = 0 */
export const FERRY = Object.freeze({ bow: -29, stern: 12.5, beam: 9, name: 'ORRIN', paddle: { x: -14.5, r: 3.5, out: 1.3 }, roll: -0.035, trim: 0.018 });

export function makeFerry(tex, clear = null) {
  // (`clear`: [from, to] metres along her where a quay lies against her side: what grips her there grips her deck and not the quay)
  const g = new THREE.Group(),
    F = FERRY,
    hull = lam({ map: tex.boat_hull_a, color: 0x8a8f9c }),
    house = lam({ map: tex.wall_timber_a, color: 0xe8dcc4 }),
    deck = lam({ map: tex.floor_dock_a }),
    red = lam({ color: 0x8a2a22 }),
    cream = lam({ color: 0xd8c8a0 }),
    dark = lam({ color: 0x1c1a22 }),
    glass = lam({ color: 0x141a26 }),
    warm = bas({ color: 0xffc070 }),
    teal = bas({ color: 0x3fffe0 }),
    flesh = lam({ color: 0x5a2444 }),
    sac = lam({ color: 0x8aa83a, emissive: 0x1c2a08 });
  const plan = [
    [F.bow, 4.5],
    [-24, 1.7],
    [-19, 0.3],
    [-16, 0],
    [10, 0],
    [F.stern, 2.2],
    [F.stern, 6.8],
    [10, 9],
    [-16, 9],
    [-19, 8.7],
    [-24, 7.3],
  ];
  put(g, raised(plan, -2.4, -0.1), hull, 0, 0, 0);
  put(g, raised(plan, -0.1, 0.12), cream, 0, 0, 0); // the painted line at the pier's height
  put(g, raised(plan, 0.12, 1.15), hull, 0, 0, 0); // the bulwark of the open foredeck
  // the main deck's house, flush with her side: the wall you walk up to
  put(g, slab(27, 3.3, 8.9), house, -3.5, 1.75, 4.5);
  put(g, raised([[-18, -0.35], [10.8, -0.35], [10.8, 9.35], [-18, 9.35]], 3.4, 3.62), deck, 0, 0, 0); // prettier-ignore
  put(g, slab(28.8, 0.16, 0.1), red, -3.6, 3.3, -0.38);
  // the promenade deck: a rail, posts, the saloon set back
  for (let x = -18; x <= 10.8; x += 2.4) for (const z of [-0.25, 9.25]) put(g, new THREE.BoxGeometry(0.08, 1.05, 0.08), cream, x, 4.1, z);
  for (const y of [4.1, 4.6]) for (const z of [-0.25, 9.25]) put(g, new THREE.BoxGeometry(28.8, 0.07, 0.07), cream, -3.6, y, z);
  put(g, slab(20, 2.6, 6), house, -3, 4.9, 4.5);
  put(g, slab(21.4, 0.2, 7.4), deck, -3, 6.3, 4.5);
  put(g, slab(21.4, 0.18, 0.1), red, -3, 6.24, 0.78);
  // the wheelhouse, forward, and its brow
  put(g, slab(3.6, 2.3, 4.6), house, -10.2, 7.5, 4.5);
  put(g, slab(4.4, 0.2, 5.4), red, -10.2, 8.75, 4.5);
  put(g, new THREE.BoxGeometry(3.0, 0.9, 0.06), glass, -10.2, 7.95, 2.18);
  put(g, new THREE.BoxGeometry(0.06, 0.9, 3.8), glass, -12.02, 7.95, 4.5);
  // the funnel: cold, a red band, a crown
  const funnel = [
    [0.95, 1.05, 4.2, 8.4, cream],
    [0.97, 0.97, 1.1, 9.6, red],
    [1.12, 0.95, 0.5, 10.7, dark],
  ];
  for (const [r0, r1, h, y, m] of funnel) put(g, new THREE.CylinderGeometry(r0, r1, h, 12), m, -1.5, y, 4.5).rotation.z = 0.07;
  // two masts and their stays: the line of her against the sky
  for (const [x, h] of [
    [-20.5, 15],
    [7.5, 11],
  ]) {
    put(g, new THREE.CylinderGeometry(0.07, 0.16, h, 6), dark, x, h / 2, 4.5);
    put(g, new THREE.BoxGeometry(0.12, 0.12, 4.4), dark, x, h * 0.72, 4.5);
  }
  const stay = (x0, y0, x1, y1) => {
    const m = put(g, new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), 0.09, 0.09), dark, (x0 + x1) / 2, (y0 + y1) / 2, 4.5);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  };
  stay(-20.5, 14.6, F.bow + 0.5, 1.2);
  stay(-20.5, 14.6, -1.5, 10.6);
  stay(7.5, 10.6, -1.5, 10.6);
  stay(7.5, 10.6, F.stern, 1.2);
  // the paddle box: a half drum proud of her side, a sunburst of red on cream
  const P = F.paddle;
  put(g, new THREE.CylinderGeometry(P.r, P.r, P.out, 24, 1, false, Math.PI / 2, Math.PI), hull, P.x, 0.3, -P.out / 2).rotation.x = Math.PI / 2;
  put(g, slab(P.r * 2, 0.1, P.out), dark, P.x, 0.3, -P.out / 2);
  for (let i = 0; i < 7; i++) {
    const a = (Math.PI * (i + 0.5)) / 7,
      m = put(
        g,
        new THREE.BoxGeometry(P.r * 0.62, 0.34, 0.08),
        i % 2 ? red : cream,
        P.x + Math.cos(a) * P.r * 0.58,
        0.45 + Math.sin(a) * P.r * 0.58,
        -P.out - 0.03,
      );
    m.rotation.z = a;
  }
  put(g, new THREE.BoxGeometry(P.r * 2.1, 0.22, 0.2), red, P.x, 0.34, -P.out);
  // the main deck's windows: dark, but for one lamp by the door and two that burn the wrong colour
  for (let i = 0; i < 10; i++) {
    const x = -16 + i * 2.75;
    if (Math.abs(x) < 4 || Math.abs(x - P.x) < P.r) continue; // (the door, and a lifebuoy each side of it)
    put(g, new THREE.BoxGeometry(1.35, 1.25, 0.05), cream, x, 2.05, 0.03);
    put(g, new THREE.BoxGeometry(1.1, 1.0, 0.08), i === 9 ? teal : glass, x, 2.05, 0.02);
    put(g, new THREE.BoxGeometry(0.06, 1.0, 0.1), cream, x, 2.05, 0.01);
  }
  for (let i = 0; i < 8; i++) put(g, new THREE.BoxGeometry(1.3, 1.05, 0.06), i === 2 ? teal : glass, -11.4 + i * 2.4, 5.1, 1.48);
  for (const x of [-1.9, 1.9]) put(g, new THREE.IcosahedronGeometry(0.13, 1), warm, x, 2.75, -0.2);
  // lifebuoys either side of the door, and her name over it
  for (const x of [-3.3, 3.3]) {
    put(g, new THREE.TorusGeometry(0.36, 0.1, 6, 16), cream, x, 1.35, -0.08);
    for (let k = 0; k < 4; k++)
      put(g, new THREE.BoxGeometry(0.2, 0.22, 0.24), red, x + Math.cos((k * Math.PI) / 2) * 0.36, 1.35 + Math.sin((k * Math.PI) / 2) * 0.36, -0.08);
  }
  put(g, new THREE.BoxGeometry(5.4, 1.0, 0.1), dark, 0, 4.0, -0.42);
  lettering(g, F.name, cream, 4.0, -0.49, 0.14);
  // what took her: cords over the bow and the paddle box, sacs in the crooks of them
  const r = seeded(77);
  for (let i = 0; i < 7; i++) {
    const x = -27 + i * 1.9 + r(),
      z = (x < -19 ? 1.6 - (x + 19) * -0.18 : 0) + (clear && x > clear[0] && x < clear[1] ? 1.9 : 0),
      top = 1.3 + r() * 2.6;
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, -1.2, z - 0.35),
      new THREE.Vector3(x + 0.4, top * 0.6, z - 0.6),
      new THREE.Vector3(x + 1.1, top + 0.5, z + 0.8),
      new THREE.Vector3(x + 1.7, 1.0 + r(), z + 2.4),
    ]);
    put(g, new THREE.TubeGeometry(c, 7, 0.13 + r() * 0.14, 5), flesh, 0, 0, 0);
    if (i % 2 === 0) {
      const s = 0.45 + r() * 0.45;
      put(g, new THREE.IcosahedronGeometry(s, 1), sac, x + 0.9, top + 0.5, z + 0.5).scale.y = 1.25;
      put(g, new THREE.IcosahedronGeometry(s * 0.3, 1), teal, x + 0.9, top + 0.55, z + 0.5 - s * 0.85);
    }
  }
  put(g, slab(2.6, 0.08, 1.6), deck, 0, 0.05, -0.55).userData.dressing = true; // the gangplank: stepped over, not ground (floor truth)
  g.rotation.set(F.roll, 0, F.trim); // dead in the water: down by the bow, leaning on the pier
  return g;
}

/** where the houses of a hill stand: rows climbing away from +z; pure, so a test can hold them off the level */
export function townPlan({ w = 80, rows = 4, seed = 1, rise = 5 } = {}) {
  const r = seeded(seed),
    out = [];
  for (let k = 0; k < rows; k++) {
    let x = -w / 2 + r() * 4;
    while (x < w / 2 - 4) {
      const bw = 4.6 + r() * 3.6;
      out.push({
        x: x + bw / 2,
        z: -k * 8 - r() * 1.6,
        y: k * rise,
        w: bw,
        d: 5.5,
        h: 5 + r() * 4.5,
        skin: Math.floor(r() * 4),
        roof: r() < 0.55 ? 0 : 1,
        turn: r() < 0.4,
        lit: r(),
      });
      x += bw + (r() < 0.22 ? 2.6 : 0.15);
    }
  }
  return out;
}
/** a hill of houses, facing +z, `rise` metres a terrace */
export function makeTown(tex, opts = {}) {
  const { w = 80, rows = 4, seed = 1, rise = 5, dark = false } = opts, // (`dark`: nobody is at home, or nobody says so)
    g = new THREE.Group(),
    skins = [
      lam({ map: tex.brick_warm_a, color: 0xc8b8b0 }),
      lam({ map: tex.wall_plaster_a, color: 0xe0d0c0 }),
      lam({ map: tex.wall_timber_a, color: 0xc8b8a8 }),
      lam({ map: tex.wall_saltbrick_a, color: 0xd0c4c0 }),
    ],
    roofs = [lam({ color: 0x4a3848 }), lam({ color: 0x7a3a30 })],
    rock = lam({ map: tex.tower_stone_a, color: 0x8a7a88 }),
    lit = bas({ color: 0xffb860, fog: false }),
    pane = lam({ color: 0x1a1a26 }),
    r = seeded(seed + 5);
  for (let k = 0; k < rows; k++) put(g, slab(w + 6, 7 + k * rise, 9, 6), rock, 0, (k * rise - 7) / 2, -k * 8 - 1);
  for (const b of townPlan(opts)) {
    put(g, slab(b.w, b.h, b.d), skins[b.skin], b.x, b.y + b.h / 2, b.z);
    // the roof: a prism along the street, or gable end to it
    const span = (b.turn ? b.w : b.d) / 2 + 0.35,
      len = (b.turn ? b.d : b.w) + 0.5,
      tri = new THREE.Shape([new THREE.Vector2(-span, 0), new THREE.Vector2(span, 0), new THREE.Vector2(0, span * 0.95)]),
      roof = new THREE.ExtrudeGeometry(tri, { depth: len, bevelEnabled: false });
    roof.translate(0, 0, -len / 2);
    if (!b.turn) roof.rotateY(Math.PI / 2);
    put(g, roof, roofs[b.roof], b.x, b.y + b.h, b.z);
    put(g, new THREE.BoxGeometry(0.8, 2.4, 0.8), skins[0], b.x + b.w * 0.28, b.y + b.h + span * 0.8, b.z - 0.6);
    const cols = Math.max(1, Math.floor(b.w / 2.1)),
      floors = Math.floor(b.h / 2.6);
    for (let f = 0; f < floors; f++)
      for (let c = 0; c < cols; c++)
        put(
          g,
          new THREE.BoxGeometry(0.8, 1.15, 0.12),
          r() < 0.3 && !dark ? lit : pane,
          b.x + (c - (cols - 1) / 2) * 2,
          b.y + 1.5 + f * 2.6,
          b.z + b.d / 2 + 0.02,
        );
  }
  return g;
}

/**
 * the lighthouse on its rock, 27 m, its lamp lit; `userData.beacon` is the part the view turns (two shafts of light). Its colours take no fog: a
 * light is what fog cannot hide, and the tower is painted as dark as the distance would have made it.
 */
export function makeLighthouse(dark = false) {
  const g = new THREE.Group(),
    stone = bas({ color: 0x4a3a58, fog: false }),
    band = bas({ color: 0x6e4a58, fog: false }),
    rock = bas({ color: 0x2c2238, fog: false }),
    lamp = bas({ color: dark ? 0x2a2a34 : 0xffe2a0, fog: false });
  for (const [x, z, s] of [
    [0, 0, 6],
    [5, 2, 3.4],
    [-5, 1, 3.8],
  ])
    put(g, new THREE.DodecahedronGeometry(s, 0), rock, x, -1.2, z).scale.y = 0.6;
  let y = 1.6;
  for (let i = 0; i < 5; i++) {
    const a = 2.5 - i * 0.26;
    put(g, new THREE.CylinderGeometry(a - 0.26, a, 4, 12), i % 2 ? band : stone, 0, y + 2, 0);
    y += 4;
  }
  put(g, new THREE.CylinderGeometry(2.0, 1.6, 0.5, 12), rock, 0, y + 0.2, 0);
  put(g, new THREE.CylinderGeometry(1.0, 1.0, 1.9, 10), lamp, 0, y + 1.4, 0);
  put(g, new THREE.ConeGeometry(1.6, 1.7, 12), rock, 0, y + 3.2, 0);
  const beacon = new THREE.Group();
  beacon.position.y = y + 1.4;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), haloMaterial(0xffd890));
  halo.userData.keep = true;
  beacon.add(halo);
  g.add(beacon);
  beacon.add(beamShafts([[1, 0.5, 0.6], [16, 2.2, 0.42], [34, 4.2, 0.2], [52, 6, 0]], 0xffd890)); // prettier-ignore
  g.userData.beacon = beacon;
  return g;
}
/**
 * the two shafts of a lighthouse's lamp, along x: flat wedges, bright at the lamp, gone at their far end. `along` = [metres out, half height, brightness on its middle
 * line], ...; their edges are nothing
 */
export function beamShafts(along, color) {
  const v = [],
    col = [],
    c = new THREE.Color(color);
  const at = (x, y, k) => {
    v.push(x, y, 0);
    col.push(c.r * k, c.g * k, c.b * k);
  };
  for (const s of [-1, 1])
    for (const e of [-1, 1])
      for (let i = 0; i + 1 < along.length; i++) {
        const [x0, h0, k0] = along[i],
          [x1, h1, k1] = along[i + 1];
        at(s * x0, 0, k0);
        at(s * x1, 0, k1);
        at(s * x0, e * h0, 0);
        at(s * x1, 0, k1);
        at(s * x1, e * h1, 0);
        at(s * x0, e * h0, 0);
      }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const shaft = new THREE.Mesh(
    geom,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  shaft.userData.keep = true;
  shaft.name = 'shaft';
  return shaft;
}

/**
 * a painted board on two rods from the ceiling, read from both sides: `text` in the letters above, `back` for the other face; its foot 2.35 m up. Under the
 * open sky there is no ceiling: `arm` = the metres along its z to the wall it stands out from (below 0: behind it), on two iron brackets
 */
export function makeSign({ text = 'FERRY', back = text, ceil = 3.6, arm = 0 } = {}) {
  const g = new THREE.Group(),
    wood = lam({ color: 0x1e1a24 }),
    rim = lam({ color: 0x8a5a2a }),
    paint = lam({ color: 0xf0dcae, emissive: 0x4a3c20 }),
    w = Math.max(text.length, back.length) * 0.6 + 0.5;
  put(g, new THREE.BoxGeometry(w, 0.86, 0.1), wood, 0, 2.8, 0);
  for (const y of [2.35, 3.25]) put(g, new THREE.BoxGeometry(w + 0.12, 0.08, 0.16), rim, 0, y, 0);
  for (const s of [-1, 1]) {
    put(g, new THREE.BoxGeometry(0.08, 0.98, 0.16), rim, s * (w / 2 + 0.02), 2.8, 0);
    const x = s * w * 0.36;
    if (!arm) {
      put(g, new THREE.CylinderGeometry(0.025, 0.025, Math.max(0.1, ceil - 3.25), 5), wood, x, (ceil + 3.25) / 2, 0);
      continue;
    }
    // the bracket: an arm out of a plate on the wall, a stay under it like a shelf's, two short hooks down to the board
    const side = Math.sign(arm),
      L = Math.abs(arm);
    put(g, new THREE.BoxGeometry(0.09, 0.09, L + 0.22), wood, x, 3.46, side * (L / 2 - 0.11));
    put(g, new THREE.BoxGeometry(0.2, 0.95, 0.05), wood, x, 3.18, side * (L - 0.025));
    const stay = put(g, new THREE.BoxGeometry(0.06, 0.06, Math.hypot(L * 0.62, 0.6)), wood, x, 3.13, side * L * 0.69);
    stay.rotation.x = side * Math.atan2(0.6, L * 0.62);
    put(g, new THREE.BoxGeometry(0.05, 0.2, 0.05), wood, x, 3.34, 0);
  }
  lettering(g, text, paint, 2.8, -0.07, 0.09);
  const far = new THREE.Group();
  lettering(far, back, paint, 2.8, -0.07, 0.09);
  far.rotation.y = Math.PI;
  g.add(far);
  return g;
}
