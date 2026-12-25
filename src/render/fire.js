// BURNING GROUND (2026-12-22, an outside review and the owner's own screenshot: twelve orange cones on an orange disc read as burning traffic cones).
// A patch is a bed of embers (dark char, cracks of light, a ragged rim) and TONGUES: each a closed, leaning teardrop inside a second, hotter one.
// The shader sways them, eats their edges with rising noise and paints them in four flat colours, so a flame has a drawn shape and a hot heart; sparks
// rise off it. Real geometry, no billboards; two draws a patch. Drawn only: the sim's `w.burns` says where, how wide and how long.
import * as THREE from 'three';

export const FIRE = Object.freeze({
  tongues: 11,
  sparks: 9,
  h: [0.6, 1.55], // m: the smallest at the rim, the tallest at the middle
  w: 0.2, // a tongue's half-width, of its height
  cut: 0.36, // heat under this is air
  bands: [0.56, 0.84, 1.08], // where one flat colour becomes the next
  hot: [0xa81a08, 0xf0500e, 0xffa01e, 0xffe89a], // tip to heart
  cold: [0x1c4c9c, 0x3f9ce0, 0x9fdcff, 0xf0fbff],
});

/** a tongue's half-width at height t (0 the foot, 1 the tip), as a part of its widest */
export const tongueWidth = (t) => Math.pow(Math.max(0, 1 - t), 0.75) * (0.62 + 0.38 * Math.sin(Math.min(1, t * 2.4) * Math.PI));

/** the heat of a point of a tongue: hot at the foot and where it faces the eye, cooler at the tip and the edge (the shader's twin) */
export const fireHeat = (t, facing, n, inner) => (1 - t) * 0.62 + facing * 0.42 + (n - 0.5) * 0.62 + (inner ? 0.34 : 0);

/** all the tongues and sparks of a patch of radius r in one geometry: aF = (centre x, centre z, seed, kind: 0 outer, 1 inner, 2 spark), aT = height */
export function fireGeometry(r, rnd) {
  const pos = [],
    nor = [],
    aF = [],
    aT = [],
    idx = [],
    SEG = 8,
    ROW = 7,
    tongues = [];
  for (let i = 0; i < FIRE.tongues; i++) {
    const a = (i * 2.39996 + rnd() * 0.7) % (Math.PI * 2),
      d = Math.sqrt((i + 0.35) / FIRE.tongues) * 0.84;
    tongues.push({ x: Math.cos(a) * d * r, z: Math.sin(a) * d * r, h: FIRE.h[1] + (FIRE.h[0] - FIRE.h[1]) * d + (rnd() - 0.5) * 0.24, seed: rnd() * 10 });
  }
  // every outer shell first, every heart after: nothing here writes depth, so the order is the picture
  for (const inner of [0, 1])
    for (const q of tongues) {
      const h = q.h * (inner ? 0.6 : 1),
        w = q.h * FIRE.w * (inner ? 0.58 : 1),
        b = pos.length / 3;
      for (let j = 0; j <= ROW; j++)
        for (let i = 0; i < SEG; i++) {
          const t = j / ROW,
            a = (i / SEG) * Math.PI * 2 + t * 1.1,
            k = tongueWidth(t) * w;
          pos.push(Math.cos(a) * k, t * h, Math.sin(a) * k);
          nor.push(Math.cos(a), 0.25, Math.sin(a));
          aF.push(q.x, q.z, q.seed, inner);
          aT.push(t);
        }
      for (let j = 0; j < ROW; j++)
        for (let i = 0; i < SEG; i++) {
          const A = b + j * SEG + i,
            B = b + j * SEG + ((i + 1) % SEG);
          idx.push(A, A + SEG, B, B, A + SEG, B + SEG);
        }
    }
  for (let i = 0; i < FIRE.sparks; i++) {
    const a = rnd() * Math.PI * 2,
      d = Math.sqrt(rnd()) * r * 0.7,
      s = 0.022 + rnd() * 0.02,
      seed = rnd() * 10,
      b = pos.length / 3;
    for (const p of [
      [0, s * 2, 0],
      [s, 0, 0],
      [-s * 0.5, 0, s],
      [-s * 0.5, 0, -s],
    ]) {
      pos.push(...p);
      nor.push(0, 1, 0);
      aF.push(Math.cos(a) * d, Math.sin(a) * d, seed, 2);
      aT.push(0);
    }
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2, b, b + 1, b + 3, b + 1, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aF', new THREE.Float32BufferAttribute(aF, 4));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  g.setIndex(idx);
  return g;
}

const NOISE = `
float fHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float fNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(fHash(i), fHash(i + vec2(1.0, 0.0)), u.x), mix(fHash(i + vec2(0.0, 1.0)), fHash(i + vec2(1.0, 1.0)), u.x), u.y); }`;

export const FLAME_VERT = `
attribute vec4 aF; attribute float aT;
uniform float uTime, uFade;
varying float vT; varying float vKind; varying float vSeed; varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main() {
  vec3 p = position;
  float s = aF.z;
  vT = aT; vKind = aF.w; vSeed = s;
  if (aF.w < 1.5) {
    float pulse = 0.78 + 0.22 * sin(uTime * 6.1 + s * 5.0) * sin(uTime * 3.7 + s * 2.3);
    p.y *= pulse * (0.15 + 0.85 * uFade);
    p.xz *= 0.45 + 0.55 * uFade;
    p.x += sin(uTime * 4.6 + s * 3.0 + aT * 3.2) * 0.17 * aT * aT;
    p.z += cos(uTime * 3.9 + s * 1.7 + aT * 2.8) * 0.17 * aT * aT;
  } else {
    float life = fract(uTime * 0.6 + s);
    vT = life;
    p *= (1.0 - life) * uFade;
    p += vec3(sin(s * 9.0 + life * 7.0) * 0.16, 0.25 + life * 1.6, cos(s * 7.0 + life * 6.0) * 0.16);
  }
  p.xz += aF.xy;
  vP = p;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vV = -mv.xyz;
  vN = normalMatrix * normal;
  gl_Position = projectionMatrix * mv;
}`;

const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
export const FLAME_FRAG = `
uniform float uTime, uFade;
uniform vec3 uC0, uC1, uC2, uC3;
varying float vT; varying float vKind; varying float vSeed; varying vec3 vN; varying vec3 vV; varying vec3 vP;
${NOISE}
void main() {
  if (vKind > 1.5) {
    gl_FragColor = vec4(mix(uC3, uC1, vT), 1.0);
    return;
  }
  float facing = abs(dot(normalize(vN), normalize(vV)));
  float n = fNoise(vec2((vP.x + vP.z) * 7.0 + vSeed * 13.0, vP.y * 5.0 - uTime * 3.4));
  float heat = (1.0 - vT) * 0.62 + facing * 0.42 + (n - 0.5) * 0.62 + (vKind > 0.5 ? 0.34 : 0.0);
  if (heat < ${f(FIRE.cut)}) discard;
  vec3 c = heat < ${f(FIRE.bands[0])} ? uC0 : heat < ${f(FIRE.bands[1])} ? uC1 : heat < ${f(FIRE.bands[2])} ? uC2 : uC3;
  gl_FragColor = vec4(c, clamp(uFade * 3.0, 0.0, 1.0) * 0.94);
}`;

export const BED_FRAG = `
uniform float uTime, uFade;
uniform vec3 uC0, uC1, uC2, uC3;
varying vec2 vP;
${NOISE}
void main() {
  float r = length(vP), n = fNoise(vP * 4.0 + 3.0), m = fNoise(vP * 9.0 + vec2(uTime * 0.35, 7.0));
  float edge = 0.7 + 0.3 * n;
  if (r > edge) discard;
  float crack = 1.0 - smoothstep(0.0, 0.16, abs(m - 0.5)), live = (1.0 - smoothstep(0.35, 1.0, r / edge)) * uFade;
  vec3 c = vec3(0.012, 0.009, 0.012);
  float k = crack * live * (0.75 + 0.25 * sin(uTime * 5.0 + n * 12.0));
  c = k > 0.55 ? uC2 : k > 0.25 ? uC1 : k > 0.1 ? uC0 : c;
  gl_FragColor = vec4(c, (1.0 - smoothstep(0.72, 1.0, r / edge)) * 0.86 * clamp(uFade * 2.0, 0.0, 1.0));
}`;
const BED_VERT = 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/** one patch of fire (or of frost-fire): { group, update(time, fade 0..1), dispose() } */
export function makeFire({ r = 1, frost = false, pal: own = null, rnd = Math.random } = {}) {
  const pal = (own ?? (frost ? FIRE.cold : FIRE.hot)).map((h) => new THREE.Color(h)),
    u = {
      uTime: { value: 0 },
      uFade: { value: 0 },
      uC0: { value: pal[0] },
      uC1: { value: pal[1] },
      uC2: { value: pal[2] },
      uC3: { value: pal[3] },
    },
    mat = (vertexShader, fragmentShader, side) =>
      new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side, transparent: true, depthWrite: false });
  const group = new THREE.Group(),
    bed = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat(BED_VERT, BED_FRAG, THREE.DoubleSide)),
    flames = new THREE.Mesh(fireGeometry(r, rnd), mat(FLAME_VERT, FLAME_FRAG, THREE.FrontSide));
  bed.rotation.x = -Math.PI / 2;
  bed.scale.setScalar(r * 1.12);
  bed.renderOrder = 3;
  flames.renderOrder = 4;
  flames.frustumCulled = false; // (the shader moves it)
  group.add(bed, flames);
  return {
    group,
    update(time, fade) {
      u.uTime.value = time;
      u.uFade.value = Math.min(1, Math.max(0, fade));
    },
    dispose() {
      for (const m of [bed, flames]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
