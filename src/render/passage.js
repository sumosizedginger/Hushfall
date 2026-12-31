// THE WAY OUT, SEEN THROUGH. Every level ends at a gate, and what stood in it was a flat board with a glow painted on it, so its light fell into rings. There is
// no room behind the board to build a real passage, so the board works one out: for every pixel the line from your eye goes on through the board into a corridor
// that is only numbers, and the pixel shows what the line meets there (ribs, boards, floor, and a bright doorway at the far end). It is one flat panel, one draw,
// and it has depth: step sideways and the ribs slide across the light. A locked way out shows its two shut leaves with the light in their seams.
import * as THREE from 'three';

/** metres: half the width, the height, the length; the ribs: how far apart, how far they stand in, how thick; the far doorway: half its width, its height */
export const PASSAGE = Object.freeze({ half: 1.23, high: 2.58, long: 7, rib: 1.4, ribIn: 0.17, door: 0.62, doorHigh: 2.02, lamp: 1.25, dim: 0.16, glow: 2.1 });
export const WAY = Object.freeze({ open: 0xffc070, shut: 0x7a2a22 });
const P = PASSAGE,
  f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x)),
  fract = (x) => x - Math.floor(x),
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** the light of the far doorway on a point of the passage, for a surface that looks along n (0 to about 1.2) */
function lit(x, y, z, nx, ny, nz) {
  const dx = P.long - x,
    dy = P.lamp - y,
    dz = -z,
    d = Math.hypot(dx, dy, dz);
  return P.dim + (1.5 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d) + 0.22) / (1 + (d * d) / 9);
}

/**
 * what the board shows at (y, z) of its own face for an eye at [x, y, z] (x runs into the passage, y up from the floor, 0,0 = the middle of its foot):
 * how bright, before the gate's colour. The shader below is the same, word for word
 */
export function passageAt(y, z, eye) {
  const d = [0 - eye[0], y - eye[1], z - eye[2]],
    m = Math.hypot(...d),
    [dx, dy, dz] = d.map((v) => v / m);
  const tz = dz === 0 ? 1e6 : (Math.sign(dz) * P.half - z) / dz,
    ty = dy === 0 ? 1e6 : ((dy > 0 ? P.high : 0) - y) / dy,
    tx = P.long / Math.max(dx, 1e-4);
  for (let i = 0; i < 4; i++) {
    const t = (0.35 + i * P.rib) / Math.max(dx, 1e-4),
      ry = y + dy * t,
      rz = z + dz * t;
    if (t < Math.min(tx, ty, tz) && (Math.abs(rz) > P.half - P.ribIn || ry > P.high - P.ribIn)) return P.dim * (0.45 + 0.12 * i); // the ribs stand against the light
  }
  const t = Math.min(tx, ty, tz),
    hx = dx * t,
    hy = y + dy * t,
    hz = z + dz * t;
  if (t === tx) return Math.abs(hz) < P.door && hy < P.doorHigh ? P.glow : P.dim * 1.3;
  if (t === ty) return dy > 0 ? lit(hx, hy, hz, 0, -1, 0) * 0.7 : lit(hx, hy, hz, 0, 1, 0) * (fract(hx / 0.36) < 0.07 ? 0.45 : 1);
  return lit(hx, hy, hz, 0, 0, -Math.sign(dz)) * (fract(hx / 0.28) < 0.09 ? 0.5 : 1);
}
/** the shut leaves: light in the seam between them, under them and round them */
export function shutAt(y, z) {
  const seam = Math.max(0, 1 - Math.min(Math.abs(z), Math.abs(P.half - Math.abs(z)), Math.abs(y - 0.03)) / 0.05),
    batten = Math.abs(y - 0.55) < 0.09 || Math.abs(y - 1.9) < 0.09;
  return Math.max(seam * 2.2, (batten ? 0.42 : 0.3) * (fract(z / 0.29) < 0.08 && !batten ? 0.45 : 1) * (0.75 + 0.25 * clamp(y / 2)));
}

const GLSL = `
float wayLit(vec3 p, vec3 n) {
  vec3 to = vec3(${f(P.long)}, ${f(P.lamp)}, 0.0) - p;
  float d = length(to);
  return ${f(P.dim)} + (1.5 * max(0.0, dot(n, to) / d) + 0.22) / (1.0 + d * d / 9.0);
}
float wayOpen(vec3 at, vec3 eye) {
  vec3 dir = normalize(at - eye);
  float dx = max(dir.x, 1e-4);
  float tz = abs(dir.z) < 1e-5 ? 1e6 : (sign(dir.z) * ${f(P.half)} - at.z) / dir.z;
  float ty = abs(dir.y) < 1e-5 ? 1e6 : ((dir.y > 0.0 ? ${f(P.high)} : 0.0) - at.y) / dir.y;
  float tx = ${f(P.long)} / dx, t = min(tx, min(ty, tz));
  float px = max(length(fwidth(at.yz)), 0.0008) * 0.9;                       // one pixel, on the board; the lines grow with how far the eye looks past it
  float away = length(at - eye);
  for (int i = 0; i < 4; i++) {
    float tr = (0.35 + float(i) * ${f(P.rib)}) / dx;
    vec3 r = at + dir * tr;
    float in1 = max(abs(r.z) - ${f(P.half - P.ribIn)}, r.y - ${f(P.high - P.ribIn)});
    float w = px * (away + tr) / away;
    if (tr < t + 0.001 && in1 > -w) return in1 < w ? 0.0 : ${f(P.dim)} * (0.45 + 0.12 * float(i));   // a rib, and the ink on its edge
  }
  vec3 h = at + dir * t;
  float w = px * (away + t) / away;
  if (t == tx) {
    float in2 = max(abs(h.z) - ${f(P.door)}, h.y - ${f(P.doorHigh)});
    return in2 < -w ? ${f(P.glow)} : in2 < w ? 0.0 : ${f(P.dim * 1.3)};
  }
  float foot = min(${f(P.half)} - abs(h.z), min(h.y, ${f(P.high)} - h.y));
  if (t == ty) {
    float k = dir.y > 0.0 ? wayLit(h, vec3(0.0, -1.0, 0.0)) * 0.7 : wayLit(h, vec3(0.0, 1.0, 0.0)) * (fract(h.x / 0.36) < 0.07 ? 0.45 : 1.0);
    return ${f(P.half)} - abs(h.z) < w ? 0.0 : k;                             // ink where floor and wall meet
  }
  return wayLit(h, vec3(0.0, 0.0, -sign(dir.z))) * (fract(h.x / 0.28) < 0.09 ? 0.5 : 1.0);
}
float wayShut(vec3 at) {
  float seam = max(0.0, 1.0 - min(abs(at.z), min(abs(${f(P.half)} - abs(at.z)), abs(at.y - 0.03))) / 0.05);
  bool batten = abs(at.y - 0.55) < 0.09 || abs(at.y - 1.9) < 0.09;
  float board = (batten ? 0.42 : 0.3) * (fract(at.z / 0.29) < 0.08 && !batten ? 0.45 : 1.0) * (0.75 + 0.25 * clamp(at.y / 2.0, 0.0, 1.0));
  return max(seam * 2.2, board);
}`;

/** patch a MeshBasicMaterial's shader: its colour is what the gate's lamp is (amber, or red when shut) */
export function patchPassage(s, shut) {
  s.uniforms.uShut = shut;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWay, vWayEye;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWay = position; vWayEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWay, vWayEye;\nuniform float uShut;${GLSL}`).replace(
    '#include <color_fragment>',
    `float way = uShut > 0.5 ? wayShut(vWay) : wayOpen(vWay, vWayEye);
  diffuseColor.rgb *= way * mix(vec3(1.0, 0.72, 0.5), vec3(1.0, 1.0, 1.0), clamp(way, 0.0, 1.0));`,
  );
}

/** the board of one gate: { mesh, set(shut) }. Its face looks along -x, its foot is at y 0 */
export function makePassage() {
  const shut = { value: 0 },
    mat = new THREE.MeshBasicMaterial({ color: WAY.open }),
    face = new THREE.PlaneGeometry(2 * P.half, P.high);
  mat.onBeforeCompile = (s) => patchPassage(s, shut);
  mat.customProgramCacheKey = () => 'passage';
  face.rotateY(-Math.PI / 2);
  face.translate(0, P.high / 2, 0);
  const mesh = new THREE.Mesh(face, mat);
  return {
    mesh,
    set(on) {
      shut.value = on ? 1 : 0;
      mat.color.setHex(on ? WAY.shut : WAY.open);
    },
  };
}

/** metres a floor has to stand over the way out for its side to carry the gate */
export const GATE_WALL = 3.2;
/**
 * where the gate of an exit stands: flush against the nearest wall within four cells, its face to the room; { x, z, rot }. The side of a floor that stands
 * higher than the gate is a wall like any other: in the well of the Bell Tower there is nothing else, and the door stood alone in the open ("You need to fix
 * this door, lol", the owner, 2026-12-30)
 */
export function gateAt(map, e) {
  const S = map.cell,
    cx = Math.floor(e.at[0]),
    cz = Math.floor(e.at[1]),
    foot = map.floor(cx, cz),
    wall = (x, z) => map.kind(x, z) === 'wall' || map.floor(x, z) - foot >= GATE_WALL;
  let best = null;
  for (const [dx, dz, rot] of [
    [1, 0, 0],
    [-1, 0, Math.PI],
    [0, 1, -Math.PI / 2],
    [0, -1, Math.PI / 2],
  ])
    for (let n = 1; n <= 4; n++)
      if (wall(cx + dx * n, cz + dz * n)) {
        if (!best || n < best.n) best = { n, dx, dz, rot };
        break;
      }
  // a ferry's boarding door: the gate stands against her side, not against a wall of the grid
  const ferry = map.scenery.find((s) => s.kind === 'ferry' && Math.abs(s.x - e.x) < 0.1);
  if (ferry) best = { n: (ferry.z - e.z - 0.1 + 0.3) / S + 0.5, dx: 0, dz: 1, rot: -Math.PI / 2 };
  best ??= { n: 1, dx: 1, dz: 0, rot: 0 };
  const dist = (best.n - 0.5) * S - 0.3;
  return { x: e.x + best.dx * dist, z: e.z + best.dz * dist, rot: best.rot };
}
