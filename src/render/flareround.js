// THE FLARE IN FLIGHT (2026-12-23): a burning magnesium round, not a ball: a white heart, a star of flame turning round it, two tails drawn out behind, a glow.
// All of it adds light and writes no depth, so the ink never draws round it. The shapes are shared by every flare ever fired.
import * as THREE from 'three';
import { keep } from './free.js';

let shapes = null;
const mats = new Map();

function build() {
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.034, 0, 0, 0.034, 0, 0, 0, 0.36, 0], 3));
  const cone = (r, l) => new THREE.ConeGeometry(r, l, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, l / 2); // (its point behind, +z)
  shapes = {
    heart: new THREE.SphereGeometry(0.05, 10, 8),
    body: new THREE.SphereGeometry(0.095, 12, 8).scale(1, 1, 1.5),
    halo: new THREE.SphereGeometry(1, 16, 10),
    tail: cone(0.085, 1.05),
    thread: cone(0.034, 2),
    blade,
  };
  for (const g of Object.values(shapes)) keep(g);
}

function mat(color, k, opacity) {
  const id = [color, k, opacity].join();
  if (!mats.has(id)) {
    const m = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    m.color.setHex(color).multiplyScalar(k);
    mats.set(id, keep(m));
  }
  return mats.get(id);
}

/** one round, flying toward -z; `color` = its flame (a load has its own) */
export function makeFlareRound(color = 0xff9a38) {
  if (!shapes) build();
  const g = new THREE.Group(),
    star = new THREE.Group(),
    add = (to, geo, m) => {
      const o = new THREE.Mesh(geo, m);
      o.renderOrder = 6;
      to.add(o);
      return o;
    };
  for (const r of [0.4, 0.32, 0.25, 0.19, 0.14]) add(g, shapes.halo, mat(color, 1, 0.035)).scale.setScalar(r); // (thin shells: a glow, not a disc)
  add(g, shapes.tail, mat(color, 1, 0.5));
  add(g, shapes.thread, mat(0xffd890, 1, 0.45));
  add(g, shapes.body, mat(color, 1.4, 0.8));
  add(g, shapes.heart, mat(0xfff6dc, 2.6, 1));
  for (let i = 0; i < 6; i++) {
    const b = add(star, shapes.blade, mat(i % 2 ? 0xfff0c0 : color, 1.2, 0.7));
    b.rotation.z = (i * Math.PI) / 3;
    b.scale.y = i % 2 ? 0.55 : 1;
  }
  g.add(star);
  g.userData.star = star;
  g.userData.ember = 0;
  return g;
}

const AHEAD = new THREE.Vector3(0, 0, -1),
  V = new THREE.Vector3();
/** it points along its flight, its star turns and breathes, and it sheds embers (`shed` = impactfx.js ember) */
export function stepFlareRound(m, q, time, dt, shed) {
  const sp = Math.hypot(q.vx, q.vy, q.vz) || 1,
    beat = 0.85 + 0.2 * Math.sin(time * 71 + q.id) + 0.12 * Math.sin(time * 43);
  m.quaternion.setFromUnitVectors(AHEAD, V.set(q.vx / sp, q.vy / sp, q.vz / sp));
  m.userData.star.rotation.z = time * 9 + q.id;
  m.userData.star.scale.setScalar(beat);
  m.userData.ember -= dt;
  if (m.userData.ember <= 0) {
    m.userData.ember = 0.018;
    shed(m.position, q.vx * 0.12, q.vy * 0.12, q.vz * 0.12);
  }
}
