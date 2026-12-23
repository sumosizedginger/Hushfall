// The sky's seam (2026-12-22). A sky is one painted strip wrapped round the player, and five of them (dusk, night, overcast, ash, bleach) were not
// painted to meet themselves: a hard line stood in the sky, due west, on every level that uses them. Near the join each side now fades into the
// mirror of the other, so both arrive at the same colour. Every sky takes it: where the two ends already meet it changes next to nothing.

/** how far from the join the fade reaches, in turns of the sky (0.07 = 25 degrees each side) */
export const SEAM = 0.07;
/** how much of the mirrored side to mix in at `u` (0..1 round the sky): half at the join, none past SEAM */
export function seamMix(u) {
  const d = Math.min(1, Math.min(u, 1 - u) / SEAM);
  return 0.5 * (1 - d * d * (3 - 2 * d));
}
export function patchSky(mat) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `vec4 skyHere = texture2D(map, vMapUv);
  vec4 skyBack = texture2D(map, vec2(1.0 - vMapUv.x, vMapUv.y));
  float skyD = clamp(min(vMapUv.x, 1.0 - vMapUv.x) / ${SEAM.toFixed(3)}, 0.0, 1.0);
  diffuseColor *= mix(skyHere, skyBack, 0.5 * (1.0 - skyD * skyD * (3.0 - 2.0 * skyD)));`,
    );
  };
  mat.customProgramCacheKey = () => 'sky-seam';
  return mat;
}
