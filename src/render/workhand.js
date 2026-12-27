// A HAND THAT WORKS: the closed glove (models_melee.js) holds a haft well and nothing else. These hold a shell in the fingertips, a drum or a magazine in
// the palm. The hand's own space: the palm looks down (-y), the fingers point forward (-z), the thumb is on the right (+x: it is Ines's left hand);
// the origin is the middle of the palm. One mesh per shape, so a hand costs one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atlas } from './atlasuv.js';

const SKIN = 9,
  LINEN = 8,
  UP = new THREE.Vector3(0, 1, 0),
  A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  D = new THREE.Vector3(),
  Q = new THREE.Quaternion();

/** a finger bone from p to q, round at the far end */
function bone(out, p, q, r0, r1, cell = SKIN) {
  A.set(...p);
  B.set(...q);
  D.subVectors(B, A);
  const len = D.length();
  Q.setFromUnitVectors(UP, D.normalize());
  const c = atlas(new THREE.CylinderGeometry(r1, r0, len, 10, 1, true), cell);
  c.applyQuaternion(Q);
  c.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  const s = atlas(ball(r1 * 1.03, 10, 7), cell);
  s.applyQuaternion(Q);
  s.translate(...q);
  out.push(c, s);
}
function ball(r, w, h) {
  const g = new THREE.SphereGeometry(r, w, h),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.min(1, Math.max(0, uv.getX(i))), Math.min(1, Math.max(0, uv.getY(i))));
  return g;
}
/**
 * the shapes. `curl` = how far each joint of a finger turns down (knuckle, middle, tip), `thumb` = its three points, `fan` = how the fingers spread
 */
const SHAPES = {
  pinch: {
    curl: [0.42, 0.62, 0.5],
    more: 0.16, // (each finger further from the thumb is bent a little more)
    fan: 0.05,
    thumb: [
      [0.036, -0.012, 0.012],
      [0.05, -0.034, -0.026],
      [0.034, -0.05, -0.06],
    ],
  },
  cup: {
    curl: [0.3, 0.5, 0.45],
    more: 0.02,
    fan: 0.12,
    thumb: [
      [0.038, -0.01, 0.014],
      [0.07, -0.03, -0.014],
      [0.078, -0.058, -0.044],
    ],
  },
  flat: {
    curl: [0.04, 0.1, 0.08],
    more: 0.02,
    fan: 0.05,
    thumb: [
      [0.038, -0.006, 0.014],
      [0.062, -0.012, -0.018],
      [0.07, -0.016, -0.05],
    ],
  },
};
/** `mat` = the hand's own paint; `k` = its size in the gun's space (as gunkit.js fist()) */
export function workHand(mat, shape, k = 1.2) {
  const S = SHAPES[shape],
    out = [],
    palm = atlas(ball(0.05, 14, 10), LINEN);
  palm.scale(0.9, 0.44, 1.02);
  out.push(palm);
  const heel = atlas(ball(0.036, 12, 8), LINEN);
  heel.scale(1, 0.62, 1.1);
  heel.translate(0, -0.004, 0.036);
  out.push(heel);
  const LEN = [0.94, 1.04, 1, 0.8];
  for (let n = 0; n < 4; n++) {
    // n = 0 the index finger, beside the thumb
    let p = [0.03 - n * 0.02, 0.006 - 0.003 * Math.abs(n - 1.2), -0.036 + (n === 3 ? 0.006 : 0)],
      down = 0;
    const side = S.fan * (1.4 - n),
      r = 0.0112 * (n === 3 ? 0.86 : 1);
    [0.036, 0.027, 0.021].forEach((len, j) => {
      down += S.curl[j] + S.more * n * (j < 2 ? 1 : 0);
      const L = len * LEN[n],
        q = [p[0] + Math.sin(side) * Math.cos(down) * L, p[1] - Math.sin(down) * L, p[2] - Math.cos(side) * Math.cos(down) * L];
      bone(out, p, q, r * (1.06 - 0.1 * j), r * (0.98 - 0.1 * j), j === 0 ? LINEN : SKIN);
      p = q;
    });
  }
  const [a, b, c] = S.thumb;
  bone(out, a, b, 0.0165, 0.0135, LINEN);
  bone(out, b, c, 0.0132, 0.0112);
  const m = new THREE.Mesh(mergeGeometries(out.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
  m.scale.setScalar(k);
  m.visible = false;
  return m;
}
