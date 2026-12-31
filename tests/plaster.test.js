// A PAINTED TILE WITH ONE MARK IN IT IS WALLPAPER (two strangers, level 8, 2026-12-31: the same hole in the plaster every two metres). plaster.js makes eight panels of the
// one tile; this counts the holes and looks for stripes. The picture tool must draw the wall as the game does: it repeated the wainscot up to the ceiling, the game never did.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { plasterWall, FIT, PANELS } from '../src/render/plaster.js';
import { withoutScratches } from '../src/render/stonework.js';

const tile = PNG.sync.read(fs.readFileSync('assets/baked/wall_plaster_a.png')),
  T = tile.width,
  at = (p, x, y) => [0, 1, 2].map((c) => p.data[(y * p.width + x) * 4 + c]),
  /** how many pixels of a panel are brick: far redder than the plaster is */
  bricks = (p, x0, y0) => {
    let n = 0;
    for (let y = 0; y < 140; y++)
      for (let x = 0; x < T; x++) {
        const [r, g] = at(p, x0 + x, y0 + y);
        if (r > g * 1.75 && r > 90) n++;
      }
    return n;
  },
  /** the most that two neighbouring rows differ, over a stretch of rows (0 = the wall is drawn out into stripes there) */
  drawnOut = (p, y0, y1) => {
    let most = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < p.width; x++) most = Math.max(most, Math.abs(at(p, x, y)[0] - at(p, x, y + 1)[0]));
    return most;
  };

test('one hole in four panels, none above, and the wainscot only at the foot', () => {
  const p = plasterWall(tile),
    each = PANELS.map((_, i) => bricks(p, i * T, T));
  assert.ok(bricks(tile, 0, 0) > 400, 'the ruler sees the hole in the tile: ' + bricks(tile, 0, 0));
  assert.deepEqual(each.map((n) => n > 100), PANELS.map((q) => q.includes('h'))); // prettier-ignore
  assert.equal(each.filter((n) => n > 100).length, 1, 'laid out as before it would be four');
  for (let i = 0; i < 4; i++) assert.equal(bricks(p, i * T, 0), 0);
  // the wainscot is the tile's own, pixel for pixel, and nothing over it is as green
  for (let x = 0; x < p.width; x += 7) assert.deepEqual(at(p, x, 2 * T - 20), at(tile, x % T, T - 20));
  for (let y = 0; y < T + 100; y += 5) for (let x = 0; x < p.width; x += 7) assert.ok(at(p, x, y)[1] < at(p, x, y)[0] * 1.05, `green at ${x},${y}`);
  assert.deepEqual([p.width * FIT[0], p.height * FIT[1]], [T, T], 'as large on the wall as it was');
});

test('over the first panel it is painted, not drawn out, and what is drawn out of the last row is one colour', () => {
  const p = plasterWall(tile);
  assert.ok(drawnOut(p, 60, T - 2) > 8);
  const top = Array.from({ length: p.width }, (_, x) => at(p, x, 0)[0]);
  assert.ok(Math.max(...top) - Math.min(...top) <= 2, 'no stripes over it');
  const was = Array.from({ length: T }, (_, x) => at(tile, x, 0)[0]);
  assert.ok(Math.max(...was) - Math.min(...was) > 8, 'the tile alone made stripes');
});

test("no rain on an indoor wall: the stone tile's white strokes are gone, and the stone is as it was", () => {
  const was = PNG.sync.read(fs.readFileSync('assets/baked/tower_stone_a.png')),
    now = withoutScratches(was),
    /** pixels that stand out as a thin light line: much lighter than what lies three to the left AND three to the right */
    lines = (p) => {
      let n = 0;
      for (let y = 0; y < p.height; y++) for (let x = 3; x < p.width - 3; x++) if (at(p, x, y)[1] > Math.max(at(p, x - 3, y)[1], at(p, x + 3, y)[1]) + 30) n++;
      return n;
    };
  assert.ok(lines(was) > 200, 'the ruler sees them in the tile: ' + lines(was));
  assert.ok(lines(now) < lines(was) / 20, 'left: ' + lines(now));
  let same = 0;
  for (let i = 0; i < now.data.length; i += 4) if (now.data[i] === was.data[i]) same++;
  assert.ok(same / (now.data.length / 4) > 0.9, 'most of the stone untouched: ' + same / (now.data.length / 4));
});
