// A NAME PAINTED ON A WALL A LONG TIME AGO (2026-12-24): big letters straight on the bricks or the iron, with no board behind them, gone where the weather got at
// them. The signwriter's letters of models_quay.js are cut into squares of a few centimetres and the worn ones left out, so the wear is the same chunky grain as
// the rest of the picture. Two shades of one paint. Drawn only.
import * as THREE from 'three';
import { LETTERS } from './models_quay.js';
import { chance } from './props_quay.js';

export const GHOST = Object.freeze({ track: 4.9, cell: 0.2, worn: 0.38, faint: 0.54, proud: 0.006 });

/** is (x, y), in the letter's own grid of four, under the brush? (the widths of models_quay.js stroke) */
export function inked(letter, x, y) {
  for (const s of LETTERS[letter])
    for (let i = 0; i + 1 < s.length; i++) {
      const [ax, ay] = s[i],
        dx = s[i + 1][0] - ax,
        dy = s[i + 1][1] - ay,
        l2 = dx * dx + dy * dy,
        u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      if (Math.hypot(x - ax - u * dx, y - ay - u * dy) < 0.3 + 0.22 * Math.abs(dy) * l2 ** -0.5) return true;
    }
  return false;
}

/** a slow grain from 0 to 1: where the paint held on and where it did not */
export function wear(x, y, seed) {
  const at = (px, py, s) => {
    const i = Math.floor(px),
      j = Math.floor(py),
      u = px - i,
      v = py - j,
      f = (t) => t * t * (3 - 2 * t),
      c = (a, b) => chance((i + a) * 7 + s * 31 + 663, (j + b) * 13 + s + 90);
    return (c(0, 0) * (1 - f(u)) + c(1, 0) * f(u)) * (1 - f(v)) + (c(0, 1) * (1 - f(u)) + c(1, 1) * f(u)) * f(v);
  };
  return 0.55 * at(x * 1.1, y * 1.6, seed) + 0.27 * at(x * 3.4, y * 5, seed + 5) + 0.18 * chance(Math.round(x * 97) + seed, Math.round(y * 89));
}

/** the words, facing +z, their middle at the origin, `w` metres long: a BufferGeometry with its colours in it */
export function ghostSign({ text, w, color = 0xcabd98, seed = 1 }) {
  const px = w / ((text.length - 1) * GHOST.track + 4.6),
    c = GHOST.cell * px,
    full = new THREE.Color(color),
    faint = full.clone().multiplyScalar(0.72),
    pos = [],
    col = [];
  const run = (x0, x1, y, k) => {
    for (const [x, v] of [[x0, y], [x1, y], [x1, y + c], [x0, y], [x1, y + c], [x0, y + c]]) (pos.push(x, v, GHOST.proud), col.push(k.r, k.g, k.b)); // prettier-ignore
  };
  [...text].forEach((ch, i) => {
    const X = (i - (text.length - 1) / 2) * GHOST.track * px;
    for (let r = -3; r < 24; r++) {
      let from = null,
        shade = null;
      for (let q = -4; q <= 25; q++) {
        const gx = (q + 0.5) * GHOST.cell,
          gy = (r + 0.5) * GHOST.cell,
          x = X + (gx - 2) * px,
          y = (gy - 2) * px,
          k = q < 25 && inked(ch, gx, gy) ? wear(x, y, seed) : 0,
          want = k < GHOST.worn ? null : k < GHOST.faint ? faint : full;
        if (want === shade) continue;
        if (shade) run(from, X + (q * GHOST.cell - 2) * px, r * c - 2 * px, shade);
        shade = want;
        from = X + (q * GHOST.cell - 2) * px;
      }
    }
  });
  const g = new THREE.BufferGeometry(),
    n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, 1]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
