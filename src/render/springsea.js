// THE SEA ON THE QUAY (level 6). The first one was a thin tint over the stones, and from the arch of the hall nobody saw it (the owner, F9, 2026-12-29: "the water doesn't
// look like it is there until you cross the threshold"). This one is a body of water: dark and green, it hides what it covers, it runs in lines toward the walls and
// breaks white wherever it meets a step, a pillar or a wall, so its edge says how far it has come. It writes its depth, so no ink of a drowned thing is drawn over it.
// Read-only: the level is the simulation's (engine/tide.js); every cell it lies on is a cell engine/terrain.js calls deep or wet.
import * as THREE from 'three';
import { tideClock, tideLevel, tideState } from '../engine/tide.js';

const VERT = `
varying vec3 vAt;
void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = `
precision highp float;
varying vec3 vAt;
uniform sampler2D uFloor;
uniform vec3 uCells; // cells across, cells down, metres a cell
uniform float uTime, uRun;
uniform vec3 uSun;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float ground(vec2 c) { return texture2D(uFloor, (floor(c) + 0.5) / uCells.xy).r; }
float wave(vec2 p) {
  return 0.5 * sin(p.x * 0.9 + p.y * 0.35 + uTime * 0.9 + 1.6 * noise(p * 0.35)) + 0.3 * sin(p.x * 2.1 - p.y * 0.8 + uTime * 1.5 + 2.0 * noise(p * 0.8 + 7.0))
    + 0.35 * (noise(p * 1.7 + vec2(uTime * 0.45, -uTime * 0.2)) - 0.5);
}
void main() {
  vec2 p = vAt.xz, c = p / uCells.z, f = fract(c);
  float deep = vAt.y - ground(c);
  if (deep < 0.004) discard;
  // metres to the nearest thing that stands out of it
  float d = 9.0, S = uCells.z;
  if (ground(c + vec2(1.0, 0.0)) > vAt.y) d = min(d, (1.0 - f.x) * S);
  if (ground(c - vec2(1.0, 0.0)) > vAt.y) d = min(d, f.x * S);
  if (ground(c + vec2(0.0, 1.0)) > vAt.y) d = min(d, (1.0 - f.y) * S);
  if (ground(c - vec2(0.0, 1.0)) > vAt.y) d = min(d, f.y * S);
  float w = wave(p), e = 0.12;
  vec3 n = normalize(vec3((w - wave(p + vec2(e, 0.0))) * 1.1, 1.0, (w - wave(p + vec2(0.0, e))) * 1.1));
  vec3 eye = cameraPosition - vAt;
  float far = length(eye);
  eye /= far;
  float F = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
  // three paints laid beside each other, not a gradient
  vec3 col = mix(vec3(0.010, 0.050, 0.066), vec3(0.022, 0.105, 0.120), smoothstep(-0.12, 0.02, w));
  col = mix(col, vec3(0.060, 0.215, 0.215), smoothstep(0.42, 0.5, w));
  col = mix(col, vec3(0.170, 0.330, 0.320), 0.5 * F);
  // the low sun on the crests
  float g = max(0.0, dot(reflect(-eye, n), uSun));
  col += vec3(1.0, 0.72, 0.34) * (0.75 * smoothstep(0.962, 0.985, g) * smoothstep(0.15, 0.5, w));
  // white water: a ragged line along whatever it meets, thinner lines behind it, more of it while it runs
  float torn = noise(p * 3.1 + vec2(uTime * 0.5, uTime * 0.31)) * 0.6 + noise(p * 8.0 - vec2(uTime * 0.4, 0.0)) * 0.4,
    reach = 0.26 + 0.22 * uRun + 0.12 * sin(uTime * 1.3 + p.x * 0.7 + p.y * 0.9);
  float foam = smoothstep(reach, reach * 0.55, d + (torn - 0.5) * 0.5);
  foam = max(foam, smoothstep(0.05, 0.02, abs(d - reach - 0.42 - 0.2 * sin(uTime * 0.8)) - 0.05 * torn) * step(0.45, torn));
  foam = max(foam, smoothstep(0.16, 0.05, deep) * step(0.36, torn));
  foam = max(foam, step(0.80 - 0.10 * uRun, torn) * step(0.25, w) * 0.8);
  col = mix(col, vec3(0.62, 0.74, 0.68) * (0.8 + 0.25 * torn), foam);
  gl_FragColor = vec4(col, max(foam, mix(0.72, 0.97, smoothstep(0.05, 0.9, deep))));
  #include <colorspace_fragment>
}`;

/** { group, sea, mat, update(w, dt, time), dispose() }, as tidefx.js makeTideView */
export function makeSpringSea(map, sun = [0.9, 0.4, -0.2]) {
  const S = map.cell,
    R = map.tide.rect,
    high = Math.max(...map.tide.levels.map((q) => q[1])),
    low = Math.min(...map.tide.levels.map((q) => q[1])), // (there it is out: under the stones)
    data = new Float32Array(map.w * map.h),
    pos = [];
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++) {
      const k = map.kind(x, z),
        lies = k === 'floor' || k === 'outdoor';
      data[z * map.w + x] = lies ? map.floor(x, z) : k === 'water' ? -9 : 99;
      if (!lies || x < R[0] || x > R[2] || z < R[1] || z > R[3] || map.floor(x, z) >= high) continue;
      const [a, b, c, d] = [x * S, z * S, (x + 1) * S, (z + 1) * S];
      pos.push(a, 0, b, a, 0, d, c, 0, d, a, 0, b, c, 0, d, c, 0, b);
    }
  const floors = new THREE.DataTexture(data, map.w, map.h, THREE.RedFormat, THREE.FloatType);
  floors.needsUpdate = true;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const u = {
      uFloor: { value: floors },
      uCells: { value: new THREE.Vector3(map.w, map.h, S) },
      uTime: { value: 0 },
      uRun: { value: 0 },
      uSun: { value: new THREE.Vector3(...sun).normalize() },
    },
    mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true, side: THREE.DoubleSide }),
    sea = new THREE.Mesh(geo, mat),
    group = new THREE.Group();
  sea.renderOrder = 2;
  sea.frustumCulled = false;
  sea.visible = false;
  sea.userData.dressing = true; // (not ground: floor truth)
  group.add(sea);
  return {
    group,
    sea,
    mat,
    update(w, dt, time = 0) {
      const L = tideLevel(w.map, tideClock(w));
      sea.visible = Number.isFinite(L) && L > low;
      if (!sea.visible) return;
      sea.position.y = L;
      u.uTime.value = time % 1000;
      const run = tideState(w.map, tideClock(w)).rate !== 0 ? 1 : 0;
      u.uRun.value += (run - u.uRun.value) * Math.min(1, (dt || 0) * 1.5);
    },
    dispose() {
      floors.dispose();
      mat.dispose();
      geo.dispose();
    },
  };
}
