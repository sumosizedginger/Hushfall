// The tint a struck creature takes (render only). The sim sets `flash` to 1 on a hit and lets it fall at 4 per second.
// Before: emissive 0.7*flash. The post pass multiplies by an exposure of 2.2, so a hit added about 1.5 of linear light: past the tone shoulder and past the
// glow threshold (haze.js GLOW 1.5), and the whole body went flat white for a quarter second (seen on real frames, C1E2M05 and C1E4M08).
// Now: a warm amber that peaks well below that, and falls off as a square so the first instants read as a blow and the rest returns the painted form.
// 0.26 on a real frame (2026-12-03) still washed the paint to tan: a hit must lift the colour, not replace it. Checked on the real GPU at 0.11.
export const HIT_FLASH_PEAK = Object.freeze([0.11, 0.07, 0.035]);

/** the emissive colour of a creature whose `flash` is f (0..1): out[0..2] linear rgb, never above HIT_FLASH_PEAK */
export function hitTint(f, out = [0, 0, 0]) {
  const k = Math.min(1, Math.max(0, f || 0)) ** 1.5;
  out[0] = HIT_FLASH_PEAK[0] * k;
  out[1] = HIT_FLASH_PEAK[1] * k;
  out[2] = HIT_FLASH_PEAK[2] * k;
  return out;
}
