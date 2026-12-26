// THE MENUS' OWN LETTERING. The signwriter who painted MARROW QUAY on the shed (LETTERS, src/render/models_quay.js: strokes of a flat brush on a grid of four by
// four) also letters the menus: this grows those same strokes into four typefaces and writes them as TrueType files. Nothing is downloaded and nothing is
// traced: walls and menus share one hand. Capitals and figures only; the small letters hold a second drawing of each capital, so that the two Ls of HUSHFALL are not
// one L printed twice (src/game/hand.js deals them out).
//   node tools/type/marrow.mjs            writes assets/type/marrow-{worn,paint,print,pen}.ttf
//   node tools/type/marrow.mjs --check    says whether the files are what this script makes
/* global process, console, Buffer */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS } from '../../src/render/models_quay.js';
import { trueType } from './truetype.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/type');
const ring = (cx, cy, rx, ry, n = 16) =>
  Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.sin((i * 2 * Math.PI) / n), cy + ry * Math.cos((i * 2 * Math.PI) / n)]);
const dot = (x, y) => [[x - 0.04, y], [x + 0.04, y]]; // prettier-ignore
/** what no wall has needed yet, in the same hand */
const MORE = {
  J: [[[3, 4], [3, 1.2], [2.4, 0.2], [1.4, 0.05], [0.6, 0.8]]],
  X: [[[0.4, 4], [3.6, 0]], [[3.5, 4], [0.4, 0]]],
  Z: [[[0.5, 3.9], [3.5, 3.9]], [[3.4, 3.9], [0.6, 0.1]], [[0.5, 0.1], [3.6, 0.1]]],
  '.': [dot(1, 0.15)],
  ',': [[[1.1, 0.25], [0.8, -0.6]]],
  ':': [dot(1, 0.45), dot(1, 2.5)],
  ';': [[[1.1, 0.5], [0.8, -0.4]], dot(1, 2.5)],
  '·': [dot(1, 1.95)],
  '"': [[[0.8, 4], [0.7, 3.1]], [[1.8, 4], [1.7, 3.1]]],
  "'": [[[1, 4], [0.9, 3.1]]],
  '!': [[[1, 4], [1, 1.4]], dot(1, 0.15)],
  '?': [[[0.6, 3.2], [1.2, 3.9], [2.3, 3.9], [3, 3.2], [2.7, 2.4], [1.8, 1.9], [1.75, 1.35]], dot(1.75, 0.15)],
  '-': [[[0.5, 1.9], [2.2, 1.9]]],
  '+': [[[0.4, 1.9], [3, 1.9]], [[1.7, 0.7], [1.7, 3.1]]],
  '/': [[[0.3, -0.3], [2.3, 4.2]]],
  '%': [ring(0.9, 3.1, 0.62, 0.8, 10), ring(3.3, 0.9, 0.62, 0.8, 10), [[3.4, 4], [0.8, 0]]],
  '(': [[[1.7, 4.4], [0.8, 3], [0.8, 1], [1.7, -0.4]]],
  ')': [[[0.6, 4.4], [1.5, 3], [1.5, 1], [0.6, -0.4]]],
  '&': [[[3.7, 0], [1.1, 3], [1.2, 3.8], [2, 4], [2.7, 3.5], [2.5, 2.8], [0.9, 1.7], [0.5, 0.8], [1.2, 0.05], [2.4, 0.1], [3.6, 1.7]]],
}; // prettier-ignore
const STROKES = { ...LETTERS, ...MORE };
delete STROKES['<'];
delete STROKES['>'];

/** `narrow`: how far the letters are drawn in from the wall's square ones; `up` / `flat`: half the width of an upright and of a level stroke; `wobble` the hand; `ragged` the bristles; `worn` how much of the paint has gone */
export const CUTS = {
  worn: { name: 'Marrow Worn', narrow: 0.68, up: 0.56, flat: 0.36, flare: 0.2, wobble: 0.045, ragged: 0.11, worn: 0.31, letters: /[A-Z]/ },
  paint: { name: 'Marrow Paint', narrow: 0.66, up: 0.47, flat: 0.31, flare: 0.17, wobble: 0.04, ragged: 0.07, worn: 0 },
  print: { name: 'Marrow Print', narrow: 0.7, up: 0.33, flat: 0.27, flare: 0.05, wobble: 0, ragged: 0, worn: 0 },
  pen: { name: 'Marrow Pen', narrow: 0.74, up: 0.24, flat: 0.2, flare: 0, wobble: 0.14, ragged: 0, worn: 0, slant: 0.14, round: true },
};
const EM = 1000,
  UNIT = 175, // a letter is four units tall: 700 of the 1000
  CELL = 0.07,
  PAD = 1.1;

// a slow grain, -1 to 1, the same on every machine
const hash = (i, j, s) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s + 11, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const grain = (x, y, s) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = (t) => t * t * (3 - 2 * t),
    u = f(x - i),
    v = f(y - j);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) * 2 + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v * 2 - 1;
};

/** the brush goes round a corner of the grid in a curve where the stroke bends a little, and stops where it bends a lot */
function flow(p, closed) {
  if (p.length < 3) return p;
  const at = (i) => (closed ? p[(i + p.length - 1) % (p.length - 1)] : p[Math.max(0, Math.min(p.length - 1, i))]),
    out = [];
  for (let i = 0; i + 1 < p.length; i++)
    for (let k = 0; k < 6; k++) {
      const t = k / 6,
        [a, b, c, d] = [at(i - 1), p[i], p[i + 1], at(i + 2)];
      out.push(
        [0, 1].map(
          (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3),
        ),
      );
    }
  return [...out, p.at(-1)];
}

/** how far (x, y) is outside the paint of one letter: under 0 is paint */
function brush(strokes, C, seed) {
  const S = strokes.map((raw, n) => {
    const shaky = C.wobble
        ? raw.map(([x, y], i) => (C.round ? [x + C.wobble * grain(i * 3.1 + x, n + y, seed), y + C.wobble * grain(i * 2.3 + y, n + x + 9, seed + 1)] : [x, y]))
        : raw,
      closed = Math.hypot(raw[0][0] - raw.at(-1)[0], raw[0][1] - raw.at(-1)[1]) < 0.01;
    if (closed) shaky[shaky.length - 1] = shaky[0];
    const p = flow(shaky, closed),
      run = [0];
    for (let i = 1; i < p.length; i++) run.push(run[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { p, run, closed, len: run.at(-1), short: run.at(-1) < 0.3 };
  });
  return (x, y) => {
    let best = 9;
    for (const { p, run, closed, len, short } of S)
      for (let i = 0; i + 1 < p.length; i++) {
        const [ax, ay] = p[i],
          dx = p[i + 1][0] - ax,
          dy = p[i + 1][1] - ay,
          l = Math.hypot(dx, dy) || 1e-6,
          u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))),
          s = run[i] + u * l,
          end = closed || short ? 9 : Math.min(s, len - s),
          w = short ? C.up * 1.12 : (C.flat + (C.up - C.flat) * Math.abs(dy / l)) * (1 + C.flare * Math.exp(-((end / 0.4) ** 2)));
        let d = Math.hypot(x - ax - u * dx, y - ay - u * dy) - w;
        if (!closed && !short && !C.round && end < 1) {
          // a flat brush lifts off square: cut across at the stroke's end, with the bristles showing
          const first = s < len / 2,
            [ex, ey] = first ? p[0] : p.at(-1),
            [nx, ny] = first ? p[1] : p.at(-2),
            n = Math.hypot(ex - nx, ey - ny) || 1,
            ox = (ex - nx) / n,
            oy = (ey - ny) / n,
            along = (x - ex) * ox + (y - ey) * oy,
            across = (y - ey) * ox - (x - ex) * oy;
          d = Math.max(d, along - 0.17 - across * 0.12 * (C.ragged ? 1 : 0) - C.ragged * grain(across * 7, seed * 3.7 + i * 0, seed + 5) * 1.4);
        }
        if (d < best) best = d;
      }
    if (C.wobble && !C.round) best += C.wobble * (grain(x * 1.3, y * 1.3, seed) + 0.45 * grain(x * 4, y * 4, seed + 3));
    if (C.worn) {
      // the weather took it in flakes, more at the foot than at the head
      const g = 0.62 * grain(x * 1.5, y * 2.1, seed + 40) + 0.38 * grain(x * 5, y * 6.5, seed + 41),
        gone = g - (0.95 - C.worn * (1.25 - y * 0.12));
      if (gone > -0.2) best = Math.max(best, gone * 0.5);
    }
    return best;
  };
}

/** the outlines where a field crosses 0 (marching squares), as closed rings with the paint on their right */
function outlines(f, x0, y0, x1, y1) {
  const nx = Math.ceil((x1 - x0) / CELL),
    ny = Math.ceil((y1 - y0) / CELL),
    V = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => f(x0 + i * CELL, y0 + j * CELL) || 1e-9)),
    next = new Map(),
    where = new Map();
  // a point on the edge between two corners, named by that edge
  const cut = (i, j, right) => {
    const k = `${i},${j},${right ? 1 : 0}`;
    if (!where.has(k)) {
      const a = V[j][i],
        b = right ? V[j][i + 1] : V[j + 1][i],
        t = a / (a - b);
      where.set(k, [x0 + (i + (right ? t : 0)) * CELL, y0 + (j + (right ? 0 : t)) * CELL]);
    }
    return k;
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const c = [V[j][i] < 0, V[j][i + 1] < 0, V[j + 1][i + 1] < 0, V[j + 1][i] < 0], // foot left, foot right, head right, head left
        E = [() => cut(i, j, true), () => cut(i + 1, j, false), () => cut(i, j + 1, true), () => cut(i, j, false)], // foot, right, head, left
        code = c.reduce((s, v, k) => s | (v ? 1 << k : 0), 0);
      const go = { 1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 5: [[0, 1], [2, 3]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]], 9: [[0, 2]], 10: [[1, 2], [3, 0]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]] }[code]; // prettier-ignore
      for (const [a, b] of go ?? []) next.set(E[a](), E[b]());
    }
  const rings = [];
  while (next.size) {
    const from = next.keys().next().value,
      r = [];
    for (let k = from; next.has(k);) {
      const to = next.get(k);
      r.push(where.get(k));
      next.delete(k);
      k = to;
    }
    if (r.length > 5) rings.push(r);
  }
  return rings;
}
/** the same line with fewer points (Douglas and Peucker) */
function plain(r, tol) {
  const far = (a, b) => {
    let k = -1,
      m = tol;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = r[i],
        [ax, ay] = r[a],
        [bx, by] = r[b % r.length],
        l = Math.hypot(bx - ax, by - ay) || 1e-9,
        d = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l;
      if (d > m) ((m = d), (k = i));
    }
    return k < 0 ? [r[a]] : [...far(a, k), ...far(k, b)];
  };
  const mid = r.length >> 1;
  return [...far(0, mid), ...far(mid, r.length)];
}
const area = (r) => r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2;

/** one letter of one cut: { rings (font units), left, right (its sides, row by row, for the spacing) } */
function glyph(ch, C, seed) {
  const k = /[A-Z0-9&?]/.test(ch) ? C.narrow * (/[MW]/.test(ch) ? 1.2 : ch === 'A' ? 1.14 : 1) : 0.9,
    strokes = STROKES[ch].map((s) => s.map(([x, y]) => [x * k, y])),
    all = strokes.flat(),
    lo = [0, 1].map((k) => Math.min(...all.map((p) => p[k])) - PAD),
    hi = [0, 1].map((k) => Math.max(...all.map((p) => p[k])) + PAD),
    f = brush(strokes, C, seed),
    rings = outlines(f, lo[0], lo[1], hi[0], hi[1])
      .map((r) => plain(r, 0.018))
      .filter((r) => r.length > 2 && Math.abs(area(r)) > 0.008)
      .map((r) => r.map(([x, y]) => [(x + (C.slant ?? 0) * y) * UNIT, y * UNIT])),
    rows = [];
  for (let y = -0.4; y <= 4.4; y += 0.2) {
    let a = null,
      b = null;
    for (let x = lo[0]; x <= hi[0]; x += 0.04)
      if (f(x, y) < 0) {
        a ??= x;
        b = x;
      }
    rows.push(a == null ? null : [(a + (C.slant ?? 0) * y) * UNIT, (b + (C.slant ?? 0) * y) * UNIT]);
  }
  return { rings, rows };
}

export function cut(id) {
  const C = CUTS[id],
    chars = Object.keys(STROKES).filter((c) => c !== ' ' && (C.letters?.test(c) ?? true)),
    glyphs = [{ code: [32, 160], rings: [], adv: Math.round(1.75 * UNIT), name: ' ' }],
    side = Math.round((id === 'pen' ? 0.34 : id === 'print' ? 0.44 : 0.24) * UNIT);
  chars.forEach((ch, n) => {
    const letter = /[A-Z]/.test(ch),
      again = letter && id !== 'print';
    for (const alt of again ? [0, 1] : [0]) {
      const g = glyph(ch, C, 17 + n * 5 + alt * 211),
        l = Math.min(...g.rings.flat().map((p) => p[0])),
        r = Math.max(...g.rings.flat().map((p) => p[0])),
        code = [(alt ? ch.toLowerCase() : ch).charCodeAt(0)];
      if (letter && !again) code.push(ch.toLowerCase().charCodeAt(0));
      if (ch === "'") code.push(0x2019, 0x2018);
      if (ch === '-') code.push(0x2013, 0x2014);
      glyphs.push({
        code,
        name: ch,
        rings: g.rings.map((q) => q.map(([x, y]) => [Math.round(x - l + side), Math.round(y)])),
        rows: g.rows.map((q) => q && [q[0] - l + side, q[1] - l + side]),
        adv: Math.round(r - l + side * 2),
      });
    }
  });
  // figures stand in columns: all as wide as the widest
  const wide = Math.max(...glyphs.filter((g) => /\d/.test(g.name)).map((g) => g.adv), 0);
  for (const g of glyphs)
    if (/\d/.test(g.name)) {
      const by = Math.round((wide - g.adv) / 2);
      g.rings = g.rings.map((q) => q.map(([x, y]) => [x + by, y]));
      g.rows = g.rows.map((q) => q && [q[0] + by, q[1] + by]);
      g.adv = wide;
    }
  return { ...C, glyphs, kern: kerning(glyphs), em: EM, up: 860, down: -190, cap: 4 * UNIT };
}
/** the white between two letters should weigh the same whichever they are: AV closer, HI wider. Row by row, what stands far apart counts for less */
function kerning(glyphs) {
  const out = [],
    figure = (g) => /[A-Z]/.test(g.name),
    L = glyphs.map((g, i) => [g, i]).filter(([g]) => figure(g)),
    reach = 1.7 * UNIT;
  const white = (a, b) => {
    let s = 0,
      n = 0;
    for (let k = 2; k < 23; k++) {
      const r = a.rows[k] ? a.adv - a.rows[k][1] : reach,
        l = b.rows[k] ? b.rows[k][0] : reach;
      s += Math.min(reach, r + l);
      n++;
    }
    return s / n;
  };
  const H = glyphs.find((g) => g.name === 'H'),
    want = white(H, H) + 0.16 * UNIT;
  for (const [a, i] of L)
    for (const [b, j] of L) {
      const by = Math.round(Math.max(-1.2 * UNIT, Math.min(0.1 * UNIT, want - white(a, b)))),
        near = Math.min(...a.rows.map((r, k) => (r && b.rows[k] ? a.adv - r[1] + b.rows[k][0] : 999)));
      const safe = Math.max(by, Math.round(0.14 * UNIT - near)); // (they never touch)
      if (Math.abs(safe) > 6) out.push([i + 1, j + 1, safe]); // (+1: .notdef)
    }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let bad = 0;
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of Object.keys(CUTS)) {
    const file = path.join(OUT, `marrow-${id}.ttf`),
      font = cut(id),
      data = trueType(font),
      same = fs.existsSync(file) && Buffer.compare(fs.readFileSync(file), data) === 0;
    if (check) bad += same ? 0 : 1;
    else fs.writeFileSync(file, data);
    console.log(
      `${check ? (same ? 'ok  ' : 'OLD ') : 'made'} marrow-${id}.ttf  ${font.glyphs.length} letters, ${font.kern.length} pairs, ${(data.length / 1024).toFixed(0)} KB`,
    );
  }
  process.exitCode = bad ? 1 : 0;
}
