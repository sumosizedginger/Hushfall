// A FOUND WEAPON FOR THE HANDS, STANDING WHERE SOMEBODY LEFT IT (the owner, 2026-12-30: "they should be found just like everything else"). Until then it lay flat, half
// its size, turning, and looked like ammunition. Now it is as big as in her hands, driven head first into a block or into split boards, a red rag round its haft, with
// a pool of light on the floor and a glint that runs up it: an odd thing standing in the room, seen from the door. What Use does: src/engine/taking.js.
import * as THREE from 'three';
import { MELEE_MAKERS } from './models_melee.js';

/** how each one stands: how deep its head is in, how far it leans, and what holds it */
const STANDS = {
  boathook: { deep: 0.16, lean: 0.2, in: 'boards' },
  marlinspike: { deep: 0.14, lean: 0.24, in: 'block' },
  mallet: { deep: 0, lean: 0.1, in: 'boards' },
  axe: { deep: 0.12, lean: 0.34, in: 'block' },
  chainsaw: { deep: 0.22, lean: 0.16, in: 'block' },
};
const BLOCK = 0.34;

/** a chopping block: bark round it, rings and cuts on top */
function block(put) {
  const side = new THREE.CylinderGeometry(0.29, 0.34, BLOCK, 13, 3, true),
    p = side.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  side.computeVertexNormals();
  put(side, 0x4a3226, [0, BLOCK / 2, 0]);
  for (const [r, c, y] of [
    [0.3, 0xb08a58, 0],
    [0.22, 0x94703f, 0.004],
    [0.2, 0xb89262, 0.008],
    [0.1, 0x94703f, 0.012],
    [0.08, 0xc09a68, 0.016],
  ])
    // prettier-ignore
    put(new THREE.CircleGeometry(r, 13), c, [0.01, BLOCK + y, 0], [-Math.PI / 2, 0, 0]);
  for (const [x, z, a] of [[0.12, 0.08, 0.4], [-0.1, 0.12, -0.7], [0.05, -0.15, 1.2]]) // prettier-ignore
    put(new THREE.BoxGeometry(0.16, 0.006, 0.014), 0x3a271c, [x, BLOCK + 0.018, z], [0, a, 0]);
}
/** boards burst upwards round the place where it went in */
function boards(put) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3 * Math.sin(i * 7),
      l = 0.2 + 0.12 * Math.abs(Math.sin(i * 3.1)),
      g = new THREE.ConeGeometry(0.055, l, 4, 1);
    g.scale(1, 1, 0.4);
    put(g, i % 2 ? 0x8a6238 : 0x6b4828, [Math.cos(a) * 0.17, l * 0.32, Math.sin(a) * 0.17], [Math.sin(a) * 0.75, -a, -Math.cos(a) * 0.75]);
  }
  put(new THREE.CircleGeometry(0.17, 9), 0x120c0a, [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
}
/** a rag knotted round the haft: two turns, the knot, two ends that hang */
function rag(put, r) {
  const red = 0xb8322a;
  for (const [y, t] of [[0.02, 0.12], [-0.02, -0.1]]) put(new THREE.TorusGeometry(r + 0.012, 0.02, 6, 12), red, [0, y, 0], [Math.PI / 2 + t, 0, 0]); // prettier-ignore
  put(new THREE.IcosahedronGeometry(0.036, 1), 0x9a2620, [0, 0, r + 0.03]);
  for (const [s, l] of [
    [-1, 0.26],
    [1, 0.19],
  ]) {
    // prettier-ignore
    const g = new THREE.PlaneGeometry(0.075, l, 2, 5),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = 0.5 - p.getY(i) / l; // 0 at the knot
      p.setXYZ(i, p.getX(i) * (0.6 + 0.7 * v) + s * (0.02 + 0.07 * v), -v * l, 0.03 * Math.sin(v * 5 + s) + 0.02 * v);
    }
    g.computeVertexNormals();
    put(g, red, [0, 0, r + 0.035]);
  }
}

export function makeStuckWeapon(kind, tex, gunTex) {
  const id = kind.replace(/^weapon_/, ''),
    g = new THREE.Group(),
    how = STANDS[id];
  if (!how) return g;
  const rig = MELEE_MAKERS[id](tex, gunTex);
  rig.anim({ a: 0, b: 0, c: 0, t: 0 });
  const m = rig.hold ?? rig.group;
  for (const gl of rig.gloves ?? []) gl.parent?.remove(gl); // the weapon alone, without her
  for (const p of [m.position, m.rotation]) p.set(0, 0, 0);
  m.scale.setScalar(1);
  m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m),
    foot = how.in === 'block' ? BLOCK : 0,
    lean = new THREE.Group(),
    turned = new THREE.Group();
  turned.rotation.z = Math.PI; // head down
  turned.position.y = box.max.y - how.deep;
  turned.add(m);
  lean.position.y = foot;
  lean.rotation.set(how.lean * 0.4, 0.5, how.lean);
  lean.add(turned);
  g.add(lean);
  const mats = new Map(),
    put = (into) => (geo, color, at, rot) => {
      if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
      const q = new THREE.Mesh(geo, mats.get(color));
      q.position.set(...at);
      if (rot) q.rotation.set(...rot);
      into.add(q);
    };
  (how.in === 'block' ? block : boards)(put(g));
  const cloth = new THREE.Group(),
    long = box.max.y - box.min.y - how.deep;
  cloth.position.y = long * 0.7;
  lean.add(cloth);
  rag(put(cloth), id === 'chainsaw' ? 0.06 : 0.035);
  const light = (geo, color, opacity) =>
    new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true }),
    );
  const pool = light(faded(1.05), 0xffc060, 0.42),
    glint = light(new THREE.OctahedronGeometry(0.05, 0).scale(0.5, 1.9, 0.5), 0xfff0c0, 0.95);
  glint.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(glint.geometry.attributes.position.count * 3).fill(1), 3));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.02;
  g.add(pool);
  lean.add(glint);
  /** the glint runs up the haft every two seconds or so; the light breathes (view.js, once a frame) */
  g.userData.stands = (time) => {
    const k = (time * 0.45) % 1;
    glint.position.set(0.05, 0.1 + (long - 0.1) * Math.min(1, k * 1.8), 0.05);
    glint.scale.setScalar(k < 0.56 ? 0.4 + 1.2 * Math.sin((k / 0.56) * Math.PI) : 0.001);
    glint.rotation.y = time * 5;
    pool.material.opacity = 0.34 + 0.1 * Math.sin(time * 2.4);
  };
  g.userData.stands(0.4);
  return g;
}
/** a round of light: bright in the middle, nothing at its edge */
function faded(r) {
  const g = new THREE.CircleGeometry(r, 28),
    n = g.attributes.position.count,
    c = new Float32Array(n * 3);
  c.fill(1, 0, 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
