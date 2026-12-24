// WHAT ELSE LIVES IN THE HARBOUR (the owner's list, 2026-12-23: "life such as gulls and smoke"). Gulls wheel over the water and stand about on ridges and
// kerbs; a shot, a blast or somebody walking up sends them off, and they come back when it is quiet. Smoke goes up from the chimneys somebody left burning
// and, far off, from the town. A handful of instanced meshes for all of it. Render only: no gull is ever in the way of a shot, and none can be hurt.
import * as THREE from 'three';
import { bas, lam } from './models.js';

export const LIFE = Object.freeze({
  scare: 6.5, // metres: how near you get
  loud: 30, // metres a shot carries to them
  calm: 22, // seconds before one thinks of landing
  room: 15, // metres you must be from its place by then
  puffs: 16, // to a chimney
});
const TAU = Math.PI * 2,
  UP = new THREE.Vector3(0, 1, 0),
  m4 = new THREE.Matrix4(),
  mw = new THREE.Matrix4(),
  q4 = new THREE.Quaternion(),
  e3 = new THREE.Euler(0, 0, 0, 'YXZ'),
  v3 = new THREE.Vector3(),
  tone = new THREE.Color(),
  DUSK = new THREE.Color(0xd98a70),
  one = new THREE.Vector3(1, 1, 1);

/** a gull as two shapes, painted by vertex: the body (nose toward -z) and one wing (from its root, toward +x) */
function gullShapes() {
  const paint = (g, f) => {
    const P = g.attributes.position,
      c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) c.set(f(P.getX(i), P.getY(i), P.getZ(i)), i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const white = [0.92, 0.9, 0.88],
    grey = [0.46, 0.5, 0.58],
    beak = [0.95, 0.62, 0.12],
    ink = [0.07, 0.07, 0.1];
  // the body: a spindle, the tail flat, the beak its last point
  const body = new THREE.LatheGeometry(
    [
      [0.001, -0.36],
      [0.018, -0.3],
      [0.062, -0.23],
      [0.066, -0.17],
      [0.088, -0.02],
      [0.07, 0.14],
      [0.05, 0.27],
      [0.001, 0.36],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    8,
  ).rotateX(Math.PI / 2);
  body.scale(1, 0.92, 1);
  paint(body, (x, y, z) => (z < -0.27 ? beak : z > 0.2 ? white : y > 0.045 && z > -0.12 ? grey : white));
  const w = new THREE.BufferGeometry(),
    // root front, root back, wrist front, wrist back, tip
    p = [
      [0, 0, -0.1],
      [0, 0, 0.1],
      [0.3, 0.035, -0.17],
      [0.3, 0.03, 0.05],
      [0.66, 0, 0.07],
    ],
    tri = [0, 1, 2, 1, 3, 2, 2, 3, 4];
  w.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((i) => p[i]), 3)); // prettier-ignore
  w.computeVertexNormals();
  paint(w, (x) => (x > 0.6 ? ink : grey));
  return { body, wing: w };
}

export class HarbourLife {
  /** `L` = the level's `life`: { perches: [[x, y, z], ...], aloft, over: [x, z, r], smoke: [[x, y, z, size, tint], ...] } */
  constructor(scene, L, rnd) {
    this.L = L;
    this.rnd = rnd;
    const { body, wing } = gullShapes(),
      n = L.perches.length + L.aloft,
      mat = lam({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x2a2430 });
    this.bodies = new THREE.InstancedMesh(body, mat, n);
    this.wings = new THREE.InstancedMesh(wing, mat, n * 2);
    this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), bas({ color: 0xffffff, fog: false }), L.smoke.length * LIFE.puffs);
    // (each puff has its own shade, and goes over to the sky's colour as it thins)
    this.soot = Array.from({ length: this.puffs.count }, (_, i) => new THREE.Color(L.smoke[Math.floor(i / LIFE.puffs)][4]).multiplyScalar(0.86 + 0.28 * rnd()));
    this.soot.forEach((c, i) => this.puffs.setColorAt(i, c));
    for (const m of [this.bodies, this.wings, this.puffs]) {
      m.frustumCulled = false;
      m.userData.dressing = true;
      scene.add(m);
    }
    this.gulls = [];
    for (let i = 0; i < n; i++) {
      const perch = L.perches[i] ?? null,
        g = {
          perch,
          on: !!perch,
          a: rnd() * TAU,
          r: L.over[2] * (0.45 + 0.75 * rnd()),
          h: 9 + 11 * rnd(),
          w: (rnd() < 0.5 ? -1 : 1) * (0.16 + 0.1 * rnd()),
          beat: rnd() * TAU,
          flap: 1,
          quiet: 0,
          look: rnd() * TAU,
          next: 0,
          v: new THREE.Vector3(),
          roll: 0,
        };
      g.p = perch ? new THREE.Vector3(...perch) : this.lane(g, new THREE.Vector3());
      g.yaw = rnd() * TAU;
      this.gulls.push(g);
    }
    this.cry = null; // { x, z } when one calls out: the view hands it to the ears
  }
  /** its place on its round over the water */
  lane(g, out) {
    const [x, z] = this.L.over;
    return out.set(x + Math.cos(g.a) * g.r, g.h + 1.5 * Math.sin(g.a * 3 + g.beat), z + 0.8 * Math.sin(g.a) * g.r);
  }
  off(g, from) {
    g.on = false;
    g.quiet = 0;
    g.flap = 1;
    const dx = g.p.x - from.x,
      dz = g.p.z - from.z,
      d = Math.hypot(dx, dz) || 1;
    g.v.set((dx / d) * 4 + this.rnd() - 0.5, 3.4 + this.rnd(), (dz / d) * 4 + this.rnd() - 0.5);
    this.cry = { x: g.p.x, z: g.p.z };
  }
  /** a loud noise at (x, z) */
  bang(x, z) {
    for (const g of this.gulls) {
      if (Math.hypot(g.p.x - x, g.p.z - z) > LIFE.loud) continue;
      if (g.on) this.off(g, { x, z });
      else g.quiet = 0;
    }
  }
  update(p, time, dt, calm = false) {
    this.gulls.forEach((g, i) => {
      if (dt > 0) this.live(g, p, time, dt);
      const beat = g.on ? 0 : g.flap * Math.sin(time * 9.5 + g.beat) * 0.75 + 0.12 + 0.1 * Math.sin(time * 1.1 + g.beat);
      e3.set(g.on ? 0.12 : Math.max(-0.5, Math.min(0.5, g.v.y * 0.07)), g.yaw, g.roll);
      m4.compose(g.p, q4.setFromEuler(e3), one);
      if (g.on) m4.multiply(mw.makeTranslation(0, 0.1, 0));
      this.bodies.setMatrixAt(i, m4);
      for (const s of [0, 1]) {
        // folded on a perch: laid back along the body
        mw.makeRotationFromEuler(e3.set(0, g.on ? -1.32 : -0.25 * Math.max(0, beat), g.on ? -0.28 : beat, 'YXZ'));
        mw.setPosition(0.05, 0.035, g.on ? -0.05 : 0);
        if (s) mw.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
        this.wings.setMatrixAt(i * 2 + s, mw.premultiply(m4));
      }
    });
    e3.order = 'YXZ';
    this.bodies.instanceMatrix.needsUpdate = this.wings.instanceMatrix.needsUpdate = true;
    this.smoke(time, calm);
  }
  live(g, p, time, dt) {
    if (g.on) {
      if (Math.hypot(g.p.x - p.x, g.p.z - p.z) < LIFE.scare && Math.abs(g.p.y - (p.y ?? 0)) < 5) return this.off(g, p);
      if (time > g.next) {
        g.look = g.yaw + (this.rnd() - 0.5) * 2.4;
        g.next = time + 1.5 + 4 * this.rnd();
      }
      g.yaw += (g.look - g.yaw) * Math.min(1, dt * 5);
      g.roll = 0;
      return;
    }
    g.quiet += dt;
    g.a += (g.w * dt * 12) / g.r;
    let to = this.lane(g, v3);
    const home = g.perch && g.quiet > LIFE.calm && Math.hypot(g.perch[0] - p.x, g.perch[2] - p.z) > LIFE.room;
    if (home) {
      const d = Math.hypot(g.perch[0] - g.p.x, g.perch[2] - g.p.z);
      to = v3.set(g.perch[0], g.perch[1] + Math.min(5, d * 0.35), g.perch[2]);
      if (d < 0.5 && g.p.y - g.perch[1] < 0.6) {
        g.on = true;
        g.p.set(...g.perch);
        g.v.set(0, 0, 0);
        g.look = g.yaw;
        return;
      }
    }
    const far = to.sub(g.p).length(),
      want = to.multiplyScalar(Math.min(home ? 6 : 7.5, home ? 1 + far * 0.9 : 3 + far) / (far || 1)),
      was = Math.atan2(-g.v.x, -g.v.z);
    g.v.lerp(want, Math.min(1, dt * (home ? 1.8 : 1.1)));
    g.p.addScaledVector(g.v, dt);
    const yaw = Math.atan2(-g.v.x, -g.v.z),
      turn = Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) / dt;
    g.yaw = yaw;
    g.roll += (Math.max(-0.7, Math.min(0.7, turn * 0.8)) - g.roll) * Math.min(1, dt * 3);
    // it beats to climb and to land, and glides the rest
    const need = home && far < 6 ? 1 : g.v.y > 0.4 ? 1 : Math.sin(time * 0.37 + g.beat) > 0.35 ? 0.8 : 0;
    g.flap += (need - g.flap) * Math.min(1, dt * 3);
  }
  smoke(time, calm) {
    this.L.smoke.forEach(([x, y, z, size], s) => {
      for (let i = 0; i < LIFE.puffs; i++) {
        const u = (time * (calm ? 0.02 : 0.045) + i / LIFE.puffs + s * 0.37) % 1, // 0 at the pot, 1 gone
          up = size * 9 * u,
          drift = size * 6 * u ** 1.6,
          wob = size * 0.8 * u;
        v3.set(x + drift + wob * Math.sin(i * 2.3 + time * 0.3), y + up, z + 0.4 * drift + wob * Math.cos(i * 3.1 + time * 0.23));
        const r = size * (0.5 + 1.25 * u) * Math.min(1, 0.35 + u * 12) * Math.min(1, (1 - u) * 3.2);
        m4.compose(v3, q4.setFromAxisAngle(UP, i * 1.7 + u * 2), one).scale(v3.set(r, r * 0.85, r));
        const n = s * LIFE.puffs + i;
        this.puffs.setMatrixAt(n, m4);
        this.puffs.setColorAt(n, tone.copy(this.soot[n]).lerp(DUSK, Math.min(0.88, u * 1.25)));
      }
    });
    this.puffs.instanceMatrix.needsUpdate = this.puffs.instanceColor.needsUpdate = true;
  }
}
