// THE BACKS OF TALL WALLS (2026-12-24, found by tools/dev/probe-sight.mjs; 46 levels had it). A square of solid rock that touches no room draws nothing. Where a
// low wall or a low roof under the open sky has such a block behind it and a taller room behind that, one looked over it and in through the back of the tall
// one, which nobody had drawn. So on a level with any sky a block takes the height of the lowest wall it reaches (THICK squares away at most),
// and a taller wall beside it gets its face from there up, exactly as it does beside a lower wall (levelmesh.js). A hall over the roof of its own porch had the same hole.
export const THICK = 12;

/**
 * `topOf(cx, cz)` = how high a wall square is drawn, -Infinity for one that touches no room. Returns that for every wall square, blocks included; `sky` = has
 * the level any
 */
export function thickTops(map, topOf) {
  const W = map.w,
    H = map.h,
    tops = new Float64Array(W * H).fill(-Infinity),
    low = new Float64Array(W * H).fill(Infinity), // the walls, then the blocks behind them
    blocks = [];
  let sky = false;
  for (let z = 0; z < H; z++)
    for (let x = 0; x < W; x++) {
      const k = map.kind(x, z);
      sky ||= k === 'outdoor' || k === 'water' || k === 'void';
      if (k !== 'wall') continue;
      const i = z * W + x;
      tops[i] = topOf(x, z);
      if (tops[i] === -Infinity) blocks.push(i);
      else low[i] = tops[i];
    }
  const edge = sky ? blocks : [];
  for (let n = 0; n < THICK && edge.length; n++) {
    const next = [];
    for (const i of edge) {
      const x = i % W;
      let v = low[i];
      if (x > 0) v = Math.min(v, low[i - 1]);
      if (x < W - 1) v = Math.min(v, low[i + 1]);
      if (i >= W) v = Math.min(v, low[i - W]);
      if (i < W * (H - 1)) v = Math.min(v, low[i + W]);
      if (v < low[i]) next.push([i, v]);
    }
    if (!next.length) break;
    for (const [i, v] of next) low[i] = v;
  }
  for (const i of blocks) if (low[i] < Infinity) tops[i] = low[i];
  return Object.assign((cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= H ? -Infinity : tops[cz * W + cx]), { sky });
}
