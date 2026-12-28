// SOUND YOU CAN SEE (2026-12-23): when the great bell tolls, a ring of its light rolls out from the tower through the whole level, over the yard, the walls and
// the rooms. Where it passes, the ink lines shiver, the pods glow and the light round a secret door flares, for about a second. Drawn only: it tells the
// player nothing the level does not already show, it shows it all at once. post.js draws the ring (RING_GLSL); view.js moves it.
import { FLASH, LAW } from '../engine/podbell.js';

export const RING = Object.freeze({
  speed: LAW.ring.speed, // metres a second: across the yard in under two seconds
  life: 4.2, // seconds until it has left the level
  start: LAW.ring.start, // metres from the bell where it is first seen (the tower is not drowned in it)
  band: 1.5, // half the width of the front, metres
  fray: 2.6, // how far the paper's grain breaks its edge, metres
  lift: 1.5, // how much it brings the paint up
  far: [1 / 46, 1 / 80], // (1 / metres from the eye) whole up to the first, nothing past the second: the hills do not ring
  wake: 9, // metres of afterglow behind it
  ink: 5, // metres either side of the front where the lines shiver
  shake: 1.6, // how far, in 480-wide pixels
  color: [0.34, 0.95, 0.8],
  power: 1,
  dull: 0, // a toll that opens nothing in the room has no light: "several bells have rang with the light going through the room" and nothing came (2026-12-28)
  soft: 0.42, // (a bell across the harbour, `ringLife`: whole)
  // the light of an ordinary toll against a ring's: enough to see it coming over the floor
  show: 1.1, // seconds a hidden thing stays lit once the ring has reached it
});

/**
 * how long it takes to have crossed the whole level. A bell across the harbour (level 5) hangs up to 240 m from where one walks: with the four seconds of the others its
 * light died in the town, and the owner fought a whole level without one circle of it (2026-12-26)
 */
export function ringLife(bell, map) {
  const far = Math.max(...[0, map.w].flatMap((x) => [0, map.h].map((z) => Math.hypot(x * map.cell - bell.x, z * map.cell - bell.z))));
  return Math.max(RING.life, (far - RING.start) / RING.speed + 0.4);
}
/** the ring `since` seconds after a toll (`soft`: the ten-second one, not a ring): { r (metres from the bell), k (0..1) }; k = 0 when there is none */
export function ringAt(since, { reducedMotion = false, reduceFlashes = false } = {}, soft = false, life = RING.life) {
  const long = life > 6; // (from far away: it comes in whole and goes out at the end)
  if (!(since >= 0 && since < life)) return { r: 0, k: 0, shake: 0 };
  const out = 1 - (since / life) ** (long ? 10 : 2),
    k = Math.min(1, since * 4) * out * (reduceFlashes ? 0.35 : 1) * (soft ? (long ? 1 : RING.soft) : 1);
  return { r: RING.start + since * RING.speed, k, shake: reducedMotion || soft ? 0 : out };
}
/**
 * THE FLASH of a room (podbell.js): its light runs together into the key, and goes off. `f` is the simulation's: { r, k, shake, burst (0..1: how much brighter all of it is) }
 */
export function flashAt(f, t, { reducedMotion = false, reduceFlashes = false } = {}) {
  const none = { r: 0, k: 0, shake: 0, burst: 0 };
  if (!f || t < f.from || t > f.at + FLASH.life * 2) return none;
  const calm = reduceFlashes ? 0.35 : 1;
  if (t < f.at) {
    const u = (t - f.from) / (f.at - f.from);
    return { r: FLASH.from * (1 - u * u), k: (0.25 + 0.75 * u) * calm, shake: 0, burst: 0 };
  }
  const u = t - f.at,
    out = Math.max(0, 1 - (u / FLASH.life) ** 2);
  return { r: u * FLASH.speed, k: out * calm, shake: reducedMotion ? 0 : out, burst: Math.exp(-u * 2.8) * (reduceFlashes ? 0.2 : 1) };
}
/** how brightly a hidden thing `d` metres from the bell answers, 0..1 */
export function answer(since, d) {
  const t = since - (d - RING.start) / RING.speed;
  return since < 0 || t < 0 || t > RING.show * 2 ? 0 : Math.min(1, t * 8) * Math.exp((-t * 2) / RING.show);
}

const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
export const RING_UNIFORMS = `
uniform vec4 uRing;            // the bell's place, and how far the ring has come
uniform vec2 uRingK;           // how bright, how much the ink shivers
float ringD(vec2 uv) {         // metres from the front at a pixel: under 0 the ring has passed it
  float z = texture2D(tDepth, uv).x;
  if (z > 0.99999) return 999.0;
  vec4 p = uInvProj * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  return distance((uCamMat * vec4(p.xyz / p.w, 1.0)).xyz, uRing.xyz) - uRing.w;
}`;
/** before the ink: the ring's distance, and where the ink looks for its lines */
export const RING_INK_GLSL = `
  float ringGap = uRingK.x > 0.0 ? ringD(vUv) : 999.0;
  float ringNear = 1.0 - smoothstep(0.0, ${f(RING.ink)}, abs(ringGap));
  float ringInk = 0.0;
  vec2 iUv = vUv + ringNear * uRingK.y * ${f(RING.shake)} / 480.0 * vec2(sin(vUv.y * 210.0 + ringGap * 5.0), cos(vUv.x * 190.0 + ringGap * 4.0));`;
/**
 * after the ink: the front is a brush stroke of light, not a line. It brings the paint up where it passes (the paint keeps its own colours, washed with
 * the bell's), breaks up in the paper's grain, and the INK catches: every drawn line near the front burns teal. It fades with distance, so the harbour
 * rings and the hills behind it do not. Creatures take less of it, so they stand out against it.
 */
export const RING_GLSL = `
  if (uRingK.x > 0.0) {
    float reach = uRingK.x * ${f(RING.power)} * smoothstep(${f(RING.far[1])}, ${f(RING.far[0])}, invZ(vUv)) * mix(0.35, 1.0, step(0.5, texture2D(tColor, vUv).a));
    float front = 1.0 - smoothstep(0.0, ${f(RING.band)}, abs(ringGap + (p1 - 0.5) * ${f(RING.fray)}));
    float wake = ringGap < 0.0 ? exp(ringGap / ${f(RING.wake)} * 2.5) : 0.0;
    float wash = (front * (0.55 + p1 * 0.6) + wake * 0.3) * reach;
    vec3 bell = vec3(${RING.color.map(f).join(', ')});
    col += (col * ${f(RING.lift)} + 0.045) * bell * wash;
    col = mix(col, bell, ringInk * min(1.0, (front * 1.1 + wake * 0.55) * reach));
  }`;
/**
 * THE RING SHAKES WHAT IT PASSES (round 2): the glass of the windows shivers in its putty and catches the bell's colour, and the harbour's water runs in
 * rings that go on after the light has gone by. `uBell` = the bell's place and how far the front has come, `uBellK` = how strong (glass, water).
 */
export const SHIVER = Object.freeze({ glass: 0.022, hold: 15, water: 0.075, crest: 0.3, wave: 2.4, lag: 0.55, calm: 5 });
export const SHIVER_HEAD = 'uniform vec4 uBell; uniform vec2 uBellK; uniform float uTime; varying float vShiver;';
export const SHIVER_VERT = `
  vec3 bw = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float bg = distance(bw, uBell.xyz) - uBell.w;
  vShiver = uBellK.x * (bg < 0.0 ? exp(bg / ${f(SHIVER.hold)}) : 0.0);
  transformed += normal * sin(uTime * 83.0 + bw.x * 13.0 + bw.y * 19.0 + bw.z * 11.0) * ${f(SHIVER.glass)} * vShiver;`;
export const SHIVER_FRAG = `
  diffuseColor.rgb += vec3(${RING.color.map(f).join(', ')}) * vShiver * (0.25 + 0.55 * step(0.0, sin(uTime * 61.0 + gl_FragCoord.x * 0.13)));`;
export const RIPPLE_HEAD = 'uniform vec4 uBell; uniform vec2 uBellK; uniform float uTime; varying vec2 vSea;';
/** in place of three.js's map_fragment, on the water */
export const RIPPLE_FRAG = `
  vec2 seaOut = vSea - uBell.xz;
  float seaD = length(seaOut), seaG = seaD - uBell.w * ${f(SHIVER.lag)};
  float seaK = uBellK.y * (seaG < 0.0 ? exp(seaG / 26.0) * smoothstep(0.0, 1.5, -seaG) : 0.0) * (1.0 - smoothstep(50.0, 95.0, seaD));
  float seaW = sin(seaG * ${f(SHIVER.wave)}) + 0.4 * sin(seaG * 5.3 + 1.7);
  diffuseColor *= texture2D(map, vMapUv + seaOut / max(seaD, 0.1) * seaW * seaK * ${f(SHIVER.water)});
  diffuseColor.rgb += vec3(0.42, 0.75, 0.72) * smoothstep(0.55, 1.3, seaW) * seaK * ${f(SHIVER.crest)};`;
/** how strongly the glass and the water answer, `since` seconds after a ring */
export const shiverAt = (since, { reducedMotion = false } = {}) =>
  since >= 0 && since < 20
    ? [reducedMotion || since > RING.life ? 0 : 1 - (since / RING.life) ** 3, (reducedMotion ? 0.4 : 1) * Math.exp(-since / SHIVER.calm)]
    : [0, 0];

/** the same sum in node (rast-scene.mjs): paint [r, g, b] 0..1, `gap` metres from the front, `ink` 0..1, `p` the paper 0..1, `reach` 0..1 */
export function ringPaint(c, gap, ink, p, reach) {
  const up = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    front = 1 - up(0, RING.band, Math.abs(gap + (p - 0.5) * RING.fray)),
    wake = gap < 0 ? Math.exp((gap / RING.wake) * 2.5) : 0,
    wash = (front * (0.55 + p * 0.6) + wake * 0.3) * reach,
    burn = ink * Math.min(1, (front * 1.1 + wake * 0.55) * reach);
  return c.map((v, k) => (v + (v * RING.lift + 0.045) * RING.color[k] * wash) * (1 - burn) + RING.color[k] * burn);
}
