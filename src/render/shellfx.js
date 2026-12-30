// WHAT A MENDER'S SHELL LOOKS LIKE (the rules: src/engine/shell.js). The Mender hangs in a snowdrop (snowdrops.js), and that is what it puts on the others: three white
// petals, thin as glass, that fly out along a thread from its lantern and close round the body. A hit makes them flare; broken, they are thrown apart and fall. Read
// from the simulation, never written. All petals are one geometry and two materials.
import * as THREE from 'three';
import { ENEMIES } from '../engine/defs.js';

const LEAVES = 3,
  FLY = 0.32, // seconds from the lantern to the body
  FALL = 0.75;
const smooth = (x) => x * x * (3 - 2 * x);

/** one petal round the y axis, its middle at +z: foot at y 0, tip at 1, as wide as a third of the round and a little over; a bright rim, veins, a clear belly */
export function petal() {
  const U = 14,
    V = 18,
    pos = [],
    col = [],
    idx = [];
  for (let j = 0; j <= V; j++)
    for (let i = 0; i <= U; i++) {
      const v = j / V,
        u = (i / U) * 2 - 1,
        wide = Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * v) ** 0.8) ** 0.55, // broad below, a point on top
        a = u * wide * ((Math.PI / LEAVES) * 1.08),
        r = 0.5 + 0.52 * Math.sin(Math.PI * (0.16 + 0.8 * v)) - 0.36 * v ** 3 + 0.05 * Math.abs(u) ** 3;
      pos.push(Math.sin(a) * r, v * 1.02, Math.cos(a) * r);
      const rim = Math.max(Math.abs(u) ** 7, v < 0.05 ? 0.7 : 0),
        vein = 0.3 * Math.max(0, 1 - Math.abs(((u * 3.5 + 9.5) % 1) - 0.5) * 9) * (1 - v),
        tip = 0.35 * Math.max(0, 1 - Math.abs(v - 0.86) * 9), // (the green bow a snowdrop has at its end)
        k = 0.1 + 0.9 * rim + vein;
      col.push(k * (1 - 0.35 * tip), k + 0.7 * tip, k * 0.94 + 0.2 * tip);
    }
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const p = j * (U + 1) + i;
      idx.push(p, p + 1, p + U + 1, p + 1, p + U + 2, p + U + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

export class ShellFx {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    this.geo = petal();
    this.thread = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
    const mat = (color, opacity) =>
      new THREE.MeshBasicMaterial({
        color,
        opacity,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
    this.mats = [mat(0xd8fff0, 0.62), mat(0xffffff, 1)]; // as it stands; while it takes a hit
    this.line = new THREE.MeshBasicMaterial({ color: 0xd8fff0, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
    this.on = new Map(); // creature -> { leaves, t, from, hp, flash, thread }
    this.falling = [];
  }
  /** `lamp(e, out)` = where a Mender's lantern is */
  update(w, dt, lamp) {
    for (const e of w.enemies) {
      const S = this.on.get(e.id);
      if (e.shell > 0 && e.state !== 'dead') this.wear(w, e, S ?? this.put(w, e, lamp), dt);
      else if (S) this.burst(e.id, S);
    }
    for (let i = this.falling.length - 1; i >= 0; i--) this.fall(this.falling[i], dt) || this.falling.splice(i, 1);
  }
  put(w, e, lamp) {
    const by = w.enemies.find((o) => o.id === e.shellBy),
      from = new THREE.Vector3(e.x, (e.y ?? 0) + 1, e.z);
    if (by) lamp(by, from);
    const S = { t: 0, from, hp: e.shell, flash: 0, leaves: [], thread: new THREE.Mesh(this.thread, this.line) };
    for (let i = 0; i < LEAVES; i++) {
      const m = new THREE.Mesh(this.geo, this.mats[0]);
      m.rotation.order = 'YXZ';
      S.leaves.push(m);
    }
    this.group.add(S.thread, ...S.leaves);
    this.on.set(e.id, S);
    return S;
  }
  wear(w, e, S, dt) {
    const d = ENEMIES[e.kind],
      y = (e.y ?? 0) + (e.lift ?? 0) + (d.hover ?? 0),
      k = smooth(Math.min(1, (S.t += dt) / FLY)),
      r = Math.max(d.radius, d.hitRadius ?? 0) + 0.34,
      h = d.height * 1.12;
    if (e.shell < S.hp) S.flash = 0.16;
    S.hp = e.shell;
    S.flash = Math.max(0, S.flash - dt);
    const breath = 1 + 0.025 * Math.sin(w.time * 2.6 + e.id);
    S.leaves.forEach((m, i) => {
      m.material = this.mats[S.flash > 0 ? 1 : 0];
      m.position.set(e.x, y - 0.04, e.z).lerp(S.from, 1 - k);
      m.scale.set(r * breath, h, r * breath).multiplyScalar(0.25 + 0.75 * k);
      m.rotation.set((1 - k) * 0.9, w.time * 0.25 + (i * Math.PI * 2) / LEAVES + (1 - k) * 2, 0);
    });
    S.thread.visible = k < 1;
    if (k < 1) between(S.thread, S.from, S.leaves[0].position, 0.02);
  }
  burst(id, S) {
    this.on.delete(id);
    this.group.remove(S.thread);
    for (const m of S.leaves) {
      const a = m.rotation.y;
      m.material = this.mats[1];
      this.falling.push({ m, t: 0, a, v: new THREE.Vector3(Math.sin(a) * 2.6, 1.5, Math.cos(a) * 2.6), size: m.scale.clone() });
    }
  }
  fall(q, dt) {
    q.t += dt;
    if (q.t >= FALL) {
      this.group.remove(q.m);
      return false;
    }
    if (q.t > 0.1) q.m.material = this.mats[0];
    q.v.y -= 7 * dt;
    q.m.position.addScaledVector(q.v, dt);
    q.m.rotation.x += 3.4 * dt; // each one goes over outwards
    q.m.scale.copy(q.size).multiplyScalar(1 - 0.75 * (q.t / FALL) ** 2);
    return true;
  }
  dispose() {
    this.group.removeFromParent();
    for (const o of [this.geo, this.thread, this.line, ...this.mats]) o.dispose();
  }
}
const UP = new THREE.Vector3(0, 1, 0),
  D = new THREE.Vector3();
function between(m, a, b, r) {
  const len = D.copy(b).sub(a).length() || 1e-3;
  m.position.copy(a).addScaledVector(D, 0.5);
  m.scale.set(r, len, r);
  m.quaternion.setFromUnitVectors(UP, D.multiplyScalar(1 / len));
}
