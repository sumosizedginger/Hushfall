// THE GLINT (2026-12-22, an outside review: "no stepped specular": brass, bells and the guns caught no light at all). Metal answers a light with one
// hard-edged patch, painted in two flat steps: it slides over a bell as it turns, and over the gun as you do. The paint itself says what is metal: brass
// is a saturated yellow-brown, steel a grey (steel only where the caller says so: on a creature a grey is as likely cloth or bone). Scaled by the light
// already on the surface, so nothing shines in a dark room. Drawn only; the light stands high and a little left of the EYE, so every place has one.
export const GLINT = Object.freeze({
  dir: [-0.42, 0.74, 0.52], // toward the light, in the eye's space
  power: 12,
  steps: [0.3, 0.72], // where the soft highlight becomes the first flat step and the second
  creature: 0.8,
  brass: { creature: [0.13, 0.22], gun: [0.3, 0.42] }, // green over red (linear) where a paint becomes brass: the bells are orange, a gun's walnut is not metal
  gun: 0.6,
});
const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** how much a paint reads as brass, 0..1 (linear rgb; the shader's twin) */
export function brassMask(r, g, b, [lo, hi] = GLINT.brass.creature) {
  const s = (a, c, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (c - a)));
      return t * t * (3 - 2 * t);
    },
    m = Math.max(r, 1e-4);
  return s(lo, hi, g / m) * (1 - s(0.92, 1.0, g / m)) * (1 - s(0.24, 0.42, b / m)) * s(0.05, 0.14, r);
}

/** the GLSL laid just before three's opaque_fragment of a lit (Lambert) material */
export function glintGLSL({ k, steel = false }) {
  const [lo, hi] = steel ? GLINT.brass.gun : GLINT.brass.creature;
  return `
  {
    vec3 gm = diffuseColor.rgb; float gr = max(gm.r, 0.0001);
    float metal = smoothstep(${f(lo)}, ${f(hi)}, gm.g / gr) * (1.0 - smoothstep(0.92, 1.0, gm.g / gr)) * (1.0 - smoothstep(0.24, 0.42, gm.b / gr)) * smoothstep(0.05, 0.14, gm.r);
    ${
      steel
        ? `float gHi = max(gm.r, max(gm.g, gm.b)), gLo = min(gm.r, min(gm.g, gm.b));
    metal = max(metal, 0.8 * (1.0 - smoothstep(0.25, 0.5, (gHi - gLo) / max(gHi, 0.0001))) * smoothstep(0.02, 0.06, gHi));`
        : ''
    }
    vec3 gh = normalize(normalize(vec3(${GLINT.dir.map(f).join(', ')})) + normalize(vViewPosition));
    float gs = pow(max(dot(normalize(normal), gh), 0.0), ${f(GLINT.power)});
    float gStep = smoothstep(${f(GLINT.steps[0])}, ${f(GLINT.steps[0] + 0.05)}, gs) * 0.45 + smoothstep(${f(GLINT.steps[1])}, ${f(GLINT.steps[1] + 0.05)}, gs) * 0.55;
    float gLit = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
    outgoingLight += mix(vec3(1.0, 0.95, 0.85), gm / max(gr, max(gm.g, gm.b)), 0.45) * gStep * metal * ${f(k)} * clamp(gLit * 4.0, 0.0, 1.0);
  }`;
}

/**
 * the shader's twin for the offline pictures: the light added to `out` (linear rgb) at a point of paint `gm`, its normal `n` and the unit way to the
 * eye `v` both in the eye's space
 */
export function glintAt(out, gm, n, v, { k, steel = false }) {
  const s = (a, c, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (c - a)));
      return t * t * (3 - 2 * t);
    },
    hi = Math.max(...gm),
    lo = Math.min(...gm);
  let metal = brassMask(...gm, steel ? GLINT.brass.gun : GLINT.brass.creature);
  if (steel) metal = Math.max(metal, 0.8 * (1 - s(0.25, 0.5, (hi - lo) / Math.max(hi, 1e-4))) * s(0.02, 0.06, hi));
  const L = Math.hypot(...GLINT.dir),
    h = GLINT.dir.map((x, i) => x / L + v[i]),
    hl = Math.hypot(...h),
    gs = Math.pow(Math.max((n[0] * h[0] + n[1] * h[1] + n[2] * h[2]) / hl, 0), GLINT.power),
    st = s(GLINT.steps[0], GLINT.steps[0] + 0.05, gs) * 0.45 + s(GLINT.steps[1], GLINT.steps[1] + 0.05, gs) * 0.55,
    lit = Math.min(1, (out[0] * 0.2126 + out[1] * 0.7152 + out[2] * 0.0722) * 4);
  return out.map((o, i) => o + ([1, 0.95, 0.85][i] * 0.55 + (gm[i] / Math.max(hi, 1e-4)) * 0.45) * st * metal * k * lit);
}

/**
 * is this fragment shader a lit (Lambert) material's: has it a normal, the way to the eye and three's last step? It is asked in onBeforeCompile, when
 * the text still holds three's #include lines: `vViewPosition` is declared INSIDE one of them, so looking for that name found nothing, and the rim light
 * of October 2026 and the far tones never ran in the game until 2026-12-22 (the test's stand-in shader had the name written out).
 */
export const isLit = (frag) =>
  frag.includes('#include <lights_lambert_pars_fragment>') && frag.includes('#include <normal_fragment_begin>') && frag.includes('#include <opaque_fragment>');

/** the held gun: a lit material's shader gets the glint, brass and steel */
export function patchGunGlint(shader) {
  if (isLit(shader.fragmentShader))
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      glintGLSL({ k: GLINT.gun, steel: true }) + '\n  #include <opaque_fragment>',
    );
}
