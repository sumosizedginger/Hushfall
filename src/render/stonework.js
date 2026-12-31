// THE TOWER'S STONE WITHOUT ITS SCRATCHES. The painted tile (assets/baked/tower_stone_a) has thirty white pencil strokes down it, meant as wear. Laid on a wall indoors they
// are rain, and everybody who was shown level 8 asked why it rains inside (four looks out of four, 2026-12-31). They are taken out here, before the card gets the picture:
// a pixel much lighter than the stone to its left and right takes the stone's colour. Blocks, moss and joints stay as they were painted.

/** how much lighter than its surroundings a pixel has to be (of 255), and how far to each side the surroundings go */
export const SCRATCH = Object.freeze({ over: 14, wide: 5 });

const light = (d, i) => (d[i] + d[i + 1] + d[i + 2]) / 3;

/** `src` = { width, height, data } -> the same size, cleaned */
export function withoutScratches(src) {
  const { width: W, height: H, data: d } = src,
    data = new Uint8ClampedArray(d);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4,
        near = [];
      for (let q = -SCRATCH.wide; q <= SCRATCH.wide; q++) near.push((y * W + ((x + q + W) % W)) * 4);
      near.sort((a, b) => light(d, a) - light(d, b));
      const mid = near[SCRATCH.wide];
      if (light(d, o) > light(d, mid) + SCRATCH.over) for (let c = 0; c < 3; c++) data[o + c] = d[mid + c];
    }
  return { width: W, height: H, data };
}
