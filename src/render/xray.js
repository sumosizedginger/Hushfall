// THE X-RAY (the owner, 2026-12-24: "peel the picture apart, live"): what a frame of this game is made of, in the four steps it is really made in.
//   0 SHAPES  the bare models: what the depth buffer knows, shaded like clay, with a line where two faces meet
//   1 PAINT   the paintings laid on them, with the light taken out again
//   2 LIGHT   the same in the light of the place
//   3 INK     the lines, the paper, the value steps and the grade: the picture as it is played
// In play (X) four waves run out from the player's feet through the level: the first strips it, the next three put it back. In photo mode the picture stands in four
// slices side by side, or whole in one of the steps. Drawn only: the simulation never hears of it, and it costs nothing while it is off.
export const XRAY = Object.freeze({
  secs: 7.5, // a whole sweep
  gap: 0.27, // how far one wave runs behind the one before it (1 = from the eye to the sky)
  half: 9, // metres: a wave is half way to the sky when it is this far off
  names: ['SHAPES', 'PAINT', 'LIGHT', 'INK'],
});
/** what the picture can be: `mode` 0 off, 1 the sweep (`at` 0..1), 2 the four slices, 3 the whole of it in step `at` */
export const PEELS = Object.freeze([null, { mode: 2, at: 0 }, { mode: 3, at: 0 }, { mode: 3, at: 1 }, { mode: 3, at: 2 }]);
/** where wave `k` (0..3) is at `at` 0..1 of the sweep: 0 = at the eye, 1 = at the sky */
export const waveAt = (at, k) => at * (1.06 + 3 * XRAY.gap) - k * XRAY.gap;
/** the step a thing `d` metres off is in: 3 before the first wave gets there, then 0, 1, 2, 3 (the shader's twin) */
export function stepAt(at, d) {
  const reach = d / (d + XRAY.half);
  let s = 3;
  for (let k = 0; k < 4; k++) if (waveAt(at, k) > reach) s = k;
  return s;
}
/** a sweep that has run `dt` seconds longer; null when it is over */
export function runXray(x, dt) {
  if (x?.mode !== 1) return x;
  const at = x.at + dt / XRAY.secs;
  return at < 1 ? { mode: 1, at } : null;
}

/** the colour of the place's light (linear r, g, b of its sun) as the paint step takes it out: half of it, and as bright as white (all of it turned grey boards blue) */
export function sunTint(r, g, b) {
  const c = [r, g, b].map((v) => Math.max(v, 0.02) ** (0.45 / 2.2)),
    l = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  return c.map((v) => v / l);
}

const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
export const XRAY_FN = `
uniform vec2 uXray;            // (mode, how far): src/render/xray.js
uniform vec3 uXraySun;         // the colour of the place's light, as bright as white: taken out of the paint
vec3 xPos(vec2 uv) { return vec3((uv * 2.0 - 1.0) * vec2(uInvProj[0][0], uInvProj[1][1]), -1.0) / invZ(uv); }
vec3 xTurn(vec2 uv, vec2 px) {
  vec3 c = xPos(uv), a = xPos(uv + vec2(px.x, 0.0)) - c, b = c - xPos(uv - vec2(px.x, 0.0)), d = xPos(uv + vec2(0.0, px.y)) - c, e = c - xPos(uv - vec2(0.0, px.y));
  return normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(d.z) < abs(e.z) ? d : e));
}
/** the step \`s\` of the picture at this place: \`lit\` = the drawn colour before the ink, \`done\` = the finished one, \`mean\` = how bright it is round here */
vec3 xStep(float s, vec3 lit, vec3 done, float mean, vec3 clay) {
  if (s > 2.5) return done;
  if (s > 1.5) return lit;
  if (s > 0.5) return min(lit / uXraySun * (0.56 / max(mix(mean, dot(lit, vec3(0.299, 0.587, 0.114)), 0.25), 0.035)), vec3(1.0));
  return clay;
}`;
export const XRAY_GLSL = `
  float xNear = 3.0;            // the step the hands and the gun are in
  if (uXray.x > 0.5) {
    vec2 px = 1.0 / uRes, at = (floor(vUv * uRes) + 0.5) * px;
    float away = length(xPos(at)), reach = away / (away + ${f(XRAY.half)}), s = 3.0, line = 0.0;
    if (uXray.x < 1.5) {
      for (int k = 0; k < 4; k++) {
        float w = uXray.y * ${f(1.06 + 3 * XRAY.gap)} - float(k) * ${f(XRAY.gap)};
        if (w > reach) s = float(k);
        if (w > 0.06) xNear = float(k);
        line = max(line, (1.0 - smoothstep(0.0, 0.012 * (1.03 - reach), abs(w - reach) * (1.0 - 0.6 * reach))) * step(0.02, w) * (1.0 - smoothstep(0.8, 0.93, reach)));
      }
    } else if (uXray.x < 2.5) {
      s = floor(vUv.x * 4.0);
      line = 1.0 - step(1.5 / uRes.x, abs(fract(vUv.x * 4.0 + 0.5) - 0.5) / 4.0);
      line *= step(0.1, vUv.x) * step(vUv.x, 0.9);
    } else s = uXray.y;
    vec3 lit = toSRGB(shoulder(texture2D(tColor, at).rgb * uExposure)), clay = vec3(0.0);
    float mean = 0.0;
    if (s > 0.5 && s < 1.5) {
      for (int k = 0; k < 12; k++) {
        float a = float(k) * 2.399963, r = (3.0 + 2.2 * float(k)) * uRes.x / 960.0;
        mean += dot(toSRGB(shoulder(texture2D(tColor, at + vec2(cos(a), sin(a)) * r * px).rgb * uExposure)), vec3(0.299, 0.587, 0.114)) / 12.0;
      }
    }
    if (s < 0.5) {
      vec3 n = xTurn(at, px), n1 = xTurn(at + vec2(px.x, 0.0), px), n2 = xTurn(at - vec2(0.0, px.y), px);
      float turn = 1.0 - min(dot(n, n1), dot(n, n2)), c = invZ(at);
      float cut = (abs(invZ(at + vec2(px.x, 0.0)) + invZ(at - vec2(px.x, 0.0)) - 2.0 * c) + abs(invZ(at + vec2(0.0, px.y)) + invZ(at - vec2(0.0, px.y)) - 2.0 * c)) / c;
      float wire = max(smoothstep(0.004, 0.05, turn), smoothstep(0.04, 0.16, cut));
      clay = mix(vec3(0.16, 0.24, 0.34), vec3(0.66, 0.74, 0.78), 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.72, 0.53))));
      clay = mix(clay, vec3(0.03, 0.07, 0.13), smoothstep(40.0, 260.0, away));
      clay = mix(clay, vec3(0.5, 0.95, 1.0), wire * 0.8 * (1.0 - smoothstep(60.0, 260.0, away)));
    }
    col = mix(xStep(s, lit, col, mean, clay), vec3(0.75, 1.0, 0.95), line * 0.85);
  }
`;
/** ... and the held gun, which has no depth of its own to be read: grey clay, flat paint, then as it is (the slices leave it alone) */
export const XRAY_GUN = `
      if (xNear < 2.5) {
        vec3 g = toSRGB(shoulder(wc.rgb / wc.a * uExposure));
        float lum = dot(g, vec3(0.299, 0.587, 0.114));
        gun = xNear < 0.5 ? mix(vec3(0.16, 0.24, 0.34), vec3(0.66, 0.74, 0.78), smoothstep(0.0, 0.55, lum)) : xNear < 1.5 ? min(g * (0.42 / max(0.35 * lum + 0.15, 0.05)), vec3(1.0)) : g;
      }
`;
