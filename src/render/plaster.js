// THE PLASTER WALL, FOUR PANELS WIDE AND TWO HIGH. The painted tile (assets/baked/wall_plaster_a) is one panel of two metres: a green wainscot, plaster over it, ONE
// hole where the bricks show and three cracks. Laid along a wall it was the same hole every two metres, and over the first two metres there was nothing but the tile's top
// row, drawn out into stripes. Two strangers, shown level 8, both named it (2026-12-31). Here the same paint makes eight panels before the card gets it: each of
// the lower four keeps other marks, and the plaster goes on above them, cloudy, to four metres; higher up it is one even colour. (Copying a clean strip over the marks, there
// and back again, was worse: whatever is mirrored looks like letters.)

/** @type {any} the tile's marks as [x, y, wide, high] in its 256 pixels, and the clean columns their colour is taken from */
const HOLE = [36, 28, 78, 66],
  /** @type {any} */
  CRACKS = [172, 26, 80, 98],
  CLEAN = [114, 172];
/** which marks each of the lower panels keeps: h = the hole, c = the cracks */
export const PANELS = Object.freeze(['h', 'c', '', 'c']);
/** how often the picture fits on a tile's worth of wall */
export const FIT = Object.freeze([1 / 4, 1 / 2]);

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 0 to 1, the same for the same place; the picture closes on itself after `wrap` steps */
const spot = (x, y, wrap) => {
  const h = Math.imul(((x % wrap) + wrap) % wrap, 374761393) ^ Math.imul(y + 911, 668265263),
    q = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((q ^ (q >>> 16)) >>> 0) / 4294967296;
};
/** clouds: `s` pixels from one to the next */
const cloud = (x, y, s, W) => {
  const cx = Math.floor(x / s),
    cy = Math.floor(y / s),
    u = smooth(0, 1, x / s - cx),
    v = smooth(0, 1, y / s - cy),
    n = W / s,
    row = (j) => spot(cx, j, n) * (1 - u) + spot(cx + 1, j, n) * u;
  return row(cy) * (1 - v) + row(cy + 1) * v;
};
/** how far a mark's patch has come in at x, y: 0 outside, 1 a few pixels in */
const inside = ([x0, y0, w, h], x, y) => Math.max(0, Math.min(1, Math.min(x - x0, x0 + w - x, y - y0, y0 + h - y) / 8));

/** `src` = { width, height, data } of the tile, 256 square -> the same for the whole wall, 1024 x 512, row 0 on top */
export function plasterWall(src) {
  const T = src.width,
    W = T * 4,
    H = T * 2,
    data = new Uint8ClampedArray(W * H * 4),
    n = CLEAN[1] - CLEAN[0];
  // the plaster's own colour, row by row, evened out over sixteen rows
  const mean = Array.from({ length: T }, (_, y) => {
    const c = [0, 0, 0];
    for (let q = -8; q < 8; q++)
      for (let x = CLEAN[0]; x < CLEAN[1]; x++) for (let k = 0; k < 3; k++) c[k] += src.data[(Math.max(0, Math.min(T - 1, y + q)) * T + x) * 4 + k] / (16 * n);
    return c;
  });
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const up = y < T,
        keeps = PANELS[Math.floor(x / T)],
        sx = x % T,
        sy = up ? Math.min(40, T - 1 - y) : y - T,
        // (the uppermost rows are one colour: over them the wall is drawn out of the last one)
        quiet = smooth(2, 60, y),
        // as the painter did it: a few flat tones with soft edges, and a trowel's grain that runs along the wall
        big = Math.round(cloud(x, y, 32, W) * 5) / 5 - 0.5,
        fine = Math.round(cloud(x, y * 3, 16, W) * 4) / 4 - 0.5,
        tone = 1 + quiet * (0.24 * big + 0.13 * fine + 0.03 * (spot(x, y, W) - 0.5));
      let k = up ? smooth(0, 26, T - 1 - y) : 0;
      if (!keeps.includes('h')) k = Math.max(k, inside(HOLE, sx, sy));
      if (!keeps.includes('c')) k = Math.max(k, inside(CRACKS, sx, sy));
      const a = (sy * T + sx) * 4,
        o = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = src.data[a + c] * (1 - k) + mean[sy][c] * tone * k;
      data[o + 3] = 255;
    }
  return { width: W, height: H, data };
}
