// LOOK POLISH 2 (2026-10-26): what every level surface does in its shader, beyond its paint. A tiled 2 m texture repeated across a 40 m hall reads as
// wallpaper; real walls and floors are
// lighter and darker in broad patches, warmer here and cooler there, and dirtier at the foot. Three things, all in WORLD space (so they never tile
// with the texture and never swim with the camera):
//   * MACRO: two octaves of value noise (about 5 m and 1.8 m across) scale the paint between SURFACE.macro[0] and [1];
//   * TEMPERATURE: the finer octave drifts the paint a little warm or a little cool;
// * FOOT (walls and trims): the bottom SURFACE.foot.h metres of a wall darken toward SURFACE.foot.k, counted from the wall's own floor (a wall's
// texture v runs up from its floor: levelmesh.js face()).
// Nothing here reads the simulation, and a material that is never compiled (node tests, the software rasteriser) is unchanged.
// `tests/surface.test.js` holds the GLSL to the numbers below.
// * CALM (floors and ceilings only, Session 2 of design/OPUS_HANDOFF.md, item G1): a checker tile seen at a grazing angle from mid-distance
//   shimmers (Customs Hall). Beyond `near` metres the paint is sampled with a mip bias that grows to `bias` at `far`, so the far floor reads as its
//   broad colour, not as flickering squares. Walls are seen face-on and keep their detail.
// * BANDS (walls only, A8 of design/VISUAL_AWE_PLAN.md): a wall face taller than `band.min` metres above its own floor reads as built in three
//   courses: a darker base (the bottom `band.baseF` of its height, at least `band.base` m), the body, and a lighter cap (the top `band.capF`, at
//   least `band.cap` m), each course edge a thin dark line. The
//   face's height comes in a vertex attribute `sTop` (levelmesh.js face()); a geometry without it reads 0 and gets no bands. The tile is never
//   taller than one cell (2 m): a wall's v runs one repeat per cell, so the "stretched tile" half of A8 already holds.
export const SURFACE = Object.freeze({
  macro: [0.8, 1.13],
  f1: 0.19,
  f2: 0.55,
  temp: 0.55,
  foot: { h: 0.85, k: 0.64 },
  calm: { near: 6, far: 18, bias: 2.5 },
  // (2026-11-14: fixed 0.9 m / 0.6 m courses were 6 px on a 14 m wall, and over-4 m skipped the 4 m nave walls)
  band: { min: 3.5, base: 0.9, baseF: 0.12, baseK: 0.62, cap: 0.6, capF: 0.1, capK: 1.4, line: 0.12, lineK: 0.35 },
});

const KINDS = new Set(['wall', 'floor', 'ceil', 'riser', 'trim']);
const CALM_KINDS = new Set(['floor', 'ceil']);
const glslNum = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** the paint sample a floor or ceiling uses in place of three's map_fragment (exported for the test); '' for every other kind */
export function calmGLSL(kind) {
  if (!CALM_KINDS.has(kind)) return '';
  const { near, far, bias } = SURFACE.calm;
  return `
#ifdef USE_MAP
  float sCalm = clamp((length(vViewPosition) - ${glslNum(near)}) / ${glslNum(far - near)}, 0.0, 1.0) * ${glslNum(bias)};
  vec4 sampledDiffuseColor = texture2D(map, vMapUv, sCalm);
  diffuseColor *= sampledDiffuseColor;
#endif`;
}

/**
 * the GLSL the fragment shader gets (exported for the test): `kind` decides the plane the noise is read in and whether the foot darkens; `cell` is
 * the map's cell size in metres
 */
export function surfaceGLSL(kind, cell) {
  const wallish = kind === 'wall' || kind === 'trim' || kind === 'riser',
    foot = kind === 'wall' || kind === 'trim';
  return `
  {
    vec3 sw = vSurfW; vec2 sp = ${wallish ? 'vec2(sw.x + sw.z, sw.y)' : 'sw.xz'};
    float sn1 = sNoise(sp * ${glslNum(SURFACE.f1)}), sn2 = sNoise(sp * ${glslNum(SURFACE.f2)} + 17.0);
    diffuseColor.rgb *= mix(${glslNum(SURFACE.macro[0])}, ${glslNum(SURFACE.macro[1])}, sn1 * 0.65 + sn2 * 0.35);
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.95, 0.99, 1.05), vec3(1.05, 1.0, 0.95), sn2), ${glslNum(SURFACE.temp)});
    ${
      foot
        ? `#ifdef USE_MAP
    diffuseColor.rgb *= mix(${glslNum(SURFACE.foot.k)}, 1.0, smoothstep(0.0, ${glslNum(SURFACE.foot.h)}, vMapUv.y * ${glslNum(cell)}));
    #endif`
        : ''
    }
    ${kind === 'wall' ? bandGLSL(cell) : ''}
  }`;
}

/** the three courses of a tall wall (exported for the test); only a wall's material gets them */
export function bandGLSL(cell) {
  const B = SURFACE.band;
  return `#ifdef USE_MAP
    if (vSTop > ${glslNum(B.min)}) {
      float bh = vMapUv.y * ${glslNum(cell)}, bb = max(${glslNum(B.base)}, vSTop * ${glslNum(B.baseF)}), bc = vSTop - max(${glslNum(B.cap)}, vSTop * ${glslNum(B.capF)});
      diffuseColor.rgb *= bh < bb ? ${glslNum(B.baseK)} : (bh > bc ? ${glslNum(B.capK)} : 1.0);
      float bl = min(abs(bh - bb), abs(bh - bc));
      diffuseColor.rgb *= mix(${glslNum(B.lineK)}, 1.0, smoothstep(0.0, ${glslNum(B.line)}, bl));
    }
    #endif`;
}
/**
 * WET (2026-12-22, Marrow Quay's street): puddles in world space on an open floor. In a puddle the paint goes dark, and the lower the eye looks across
 * it the more it holds the sky, broken into flat strokes; looked down into, it is dark glass. A thin dark line is its shore.
 */
export const WET = Object.freeze({ f: 0.36, from: 0.63, to: 0.645, dark: 0.34, glass: 0.62, sky: 0.92, pow: 2.6, turn: [0.36, 0.72], shore: 0.03 });
/**
 * what a puddle mirrors: each painted sky's mean colour (linear) low over the horizon (rows 75% to 90% of the picture: it is a half dome, its bottom
 * row is the horizon) and high up (10% to 40%). Measured from the pictures and held to them by tests/graphics-960.test.js: a guess from the lamps'
 * colours made snow of the puddles under a night sky.
 */
export const PUDDLE_SKY = Object.freeze({
  anselm: { low: [0.704, 0.242, 0.121], high: [0.059, 0.022, 0.052] },
  ash: { low: [0.256, 0.111, 0.041], high: [0.172, 0.089, 0.04] },
  bleach: { low: [0.716, 0.724, 0.404], high: [0.522, 0.566, 0.515] },
  deep: { low: [0.006, 0.01, 0.023], high: [0.004, 0.005, 0.012] },
  dusk: { low: [0.512, 0.168, 0.162], high: [0.121, 0.045, 0.162] },
  gate: { low: [0.156, 0.163, 0.381], high: [0.002, 0.003, 0.007] },
  gate_dim: { low: [0.445, 0.445, 0.493], high: [0.132, 0.132, 0.161] },
  hive: { low: [0.536, 0.147, 0.066], high: [0.045, 0.007, 0.02] },
  marrow_wrong: { low: [0.658, 0.34, 0.237], high: [0.056, 0.043, 0.109] },
  night: { low: [0.021, 0.051, 0.14], high: [0.029, 0.075, 0.197] },
  orbit: { low: [0.005, 0.014, 0.045], high: [0.009, 0.01, 0.013] },
  overcast: { low: [0.387, 0.335, 0.317], high: [0.258, 0.235, 0.265] },
  root: { low: [0.019, 0.009, 0.006], high: [0.038, 0.036, 0.029] },
});
/** the two colours of a map's puddles: the low sky far off, the high sky looking down, both dimmed as water does; never quite black */
export function wetColours(name) {
  const { low, high } = PUDDLE_SKY[name] ?? PUDDLE_SKY.dusk;
  return { sky: low.map((v, i) => Math.max(v * 0.55, [0.014, 0.018, 0.028][i])), deep: high.map((v, i) => Math.max(v * 0.2, [0.004, 0.005, 0.008][i])) };
}
export const wetPaintGLSL = () => `
  float wN = sNoise(vSurfW.xz * ${glslNum(WET.f)} + 5.0) * 0.72 + sNoise(vSurfW.xz * ${glslNum(WET.f * 4.3)} + 31.0) * 0.28;
  float wPud = smoothstep(${glslNum(WET.from)}, ${glslNum(WET.to)}, wN);
  float wShore = smoothstep(${glslNum(WET.from - WET.shore)}, ${glslNum(WET.from)}, wN) * (1.0 - wPud);
  diffuseColor.rgb *= (1.0 - wPud * ${glslNum(1 - WET.dark)}) * (1.0 - wShore * 0.4);`;
/** wet = { sky: [r, g, b] low across the water, deep: [r, g, b] looking down into it } (linear) */
const v3 = (c) => 'vec3(' + c.map((v) => glslNum(+v.toFixed(4))).join(', ') + ')';
export const wetSkyGLSL = ({ sky, deep }) => `
  float wLow = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), ${glslNum(WET.pow)});
  float wBreak = 0.7 + 0.3 * step(0.42, sNoise(vec2(vSurfW.x * 1.3 + vSurfW.z * 0.4, vSurfW.z * 5.0)));
  vec3 wHold = mix(${v3(deep)}, ${v3(sky)} * wBreak, smoothstep(${glslNum(WET.turn[0])}, ${glslNum(WET.turn[1])}, wLow));
  outgoingLight = mix(outgoingLight, wHold, wPud * mix(${glslNum(WET.glass)}, ${glslNum(WET.sky)}, wLow));
  #include <opaque_fragment>`;

const NOISE = `
varying vec3 vSurfW;
float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x), u.y); }`;

/** give a level material the surface treatment (chains any onBeforeCompile it already has) */
export function patchSurface(mat, kind, cell = 2, { wet = null } = {}) {
  if (!KINDS.has(kind)) throw new Error('unknown surface kind ' + kind);
  const prev = mat.onBeforeCompile,
    prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r);
    const wall = kind === 'wall';
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfW;' + (wall ? '\nattribute float sTop;\nvarying float vSTop;' : ''))
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvSurfW = (modelMatrix * vec4(transformed, 1.0)).xyz;' + (wall ? '\nvSTop = sTop;' : ''),
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + NOISE + (wall ? '\nvarying float vSTop;' : ''))
      .replace(
        '#include <map_fragment>',
        (CALM_KINDS.has(kind) ? calmGLSL(kind) : '#include <map_fragment>') + surfaceGLSL(kind, cell) + (wet ? wetPaintGLSL() : ''),
      );
    if (wet) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', wetSkyGLSL(wet));
  };
  mat.customProgramCacheKey = () =>
    (prevKey ? prevKey() : '') + '|surface-' + kind + '-' + cell + (wet ? '-wet' + [...wet.sky, ...wet.deep].map((v) => v.toFixed(4)).join() : '');
  mat.userData.surface = kind;
  return mat;
}
