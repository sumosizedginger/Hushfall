// WHAT ELSE LIVES IN THE HARBOUR (the owner's list, 2026-12-23: "life such as gulls and smoke"). Gulls wheel over the water and stand about on ridges and
// kerbs; a shot, a blast or somebody walking up sends them off, and they come back when it is quiet. Smoke goes up from the chimneys somebody left burning
// and, far off, from the town. A handful of instanced meshes for all of it. Render only: no gull is ever in the way of a shot. But a shot can be in the way of a gull
// (the owner, 2026-12-25: "can't shoot seagulls?"): a burst of feathers, a cry cut short, and it comes down where it was and lies there. No other takes its place.
import * as THREE from 'three';
import { bas, lam } from './models.js';
import { WEAPONS } from '../engine/defs.js';

export const LIFE = Object.freeze({
  scare: 6.5, // metres: how near you get
  loud: 30, // metres a shot carries to them
  calm: 22, // seconds before one thinks of landing
  room: 15, // metres you must be from its place by then
  puffs: 16, // to a chimney
  body: 0.45, // metres from its middle that a shot still takes it: it is small, fast and far off, so it is generous,
  lead: 0.012, // and the more so the further it flies (radians)
  blast: 0.8, // the share of a blast's reach that brings one down
});
const TAU = Math.PI * 2,
  UP = new THREE.Vector3(0, 1, 0),
  SEA = -0.5,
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
  constructor(scene, L, rnd, ground = () => null) {
    this.L = L;
    this.rnd = rnd;
    this.ground = ground; // (x, y, z) => how high the first thing under that place is, a roof or the street, or null over the sea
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
    this.hits = []; // [{ x, y, z }]: brought down since the view last looked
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
  /** this one is shot, going the way the shot went */
  down(g, dx = 0, dy = 0, dz = 0) {
    g.dead = { spin: (this.rnd() - 0.5) * 16, tip: (this.rnd() - 0.5) * 12, a: 0, b: 0, lies: false };
    g.on = false;
    g.v.multiplyScalar(0.4).add(v3.set(dx * 3, 1.6 + dy * 2, dz * 3));
    this.hits.push({ x: g.p.x, y: g.p.y, z: g.p.z });
  }
  /** a shot from `o` along `d`: every gull within `spread` (radians) of it and `far` metres comes down, if `clear(place)` */
  shot(o, d, spread, far, clear) {
    for (const g of this.gulls) {
      if (g.dead) continue;
      const x = g.p.x - o.x,
        y = g.p.y + 0.08 - o.y,
        z = g.p.z - o.z,
        t = x * d.x + y * d.y + z * d.z;
      if (t < 0.5 || t > far || Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) > LIFE.body + (spread + LIFE.lead) * t || !clear(g.p)) continue;
      this.down(g, d.x, d.y, d.z);
    }
  }
  /** something flies past, or goes off, at `p`: whoever is within `r` metres comes down */
  strike(p, r) {
    for (const g of this.gulls) {
      const d = g.dead ? Infinity : Math.hypot(g.p.x - p.x, g.p.y - p.y, g.p.z - p.z);
      if (d < r) this.down(g, (g.p.x - p.x) / (d + 0.1), 0.6, (g.p.z - p.z) / (d + 0.1));
    }
  }
  /** a dead one falls, turning over, and lies on the ground or on the water */
  fall(g, time, dt) {
    const s = g.dead,
      floor = s.lies ? s.on : this.ground(g.p.x, g.p.y + 0.2, g.p.z);
    if (s.lies) {
      if (floor === null) g.p.y = SEA + 0.04 * Math.sin(time * 1.3 + g.beat);
      return;
    }
    g.v.y -= 11 * dt;
    g.p.addScaledVector(g.v, dt);
    s.a += s.spin * dt;
    s.b += s.tip * dt;
    const low = floor ?? SEA;
    if (g.p.y > low + 0.07) return;
    g.p.y = low + 0.07;
    Object.assign(s, { lies: true, on: floor, a: Math.PI + 0.3 * (this.rnd() - 0.5), b: 0.15 * (this.rnd() - 0.5) }); // on its back
  }
  /** a loud noise at (x, z) */
  bang(x, z) {
    for (const g of this.gulls) {
      if (g.dead || Math.hypot(g.p.x - x, g.p.z - z) > LIFE.loud) continue;
      if (g.on) this.off(g, { x, z });
      else g.quiet = 0;
    }
  }
  update(p, time, dt, calm = false) {
    this.gulls.forEach((g, i) => {
      if (dt > 0) g.dead ? this.fall(g, time, dt) : this.live(g, p, time, dt);
      const beat = g.dead
        ? g.dead.lies
          ? 0.1
          : 0.9 + 0.3 * Math.sin(time * 21 + g.beat)
        : g.on
          ? 0
          : g.flap * Math.sin(time * 9.5 + g.beat) * 0.75 + 0.12 + 0.1 * Math.sin(time * 1.1 + g.beat);
      if (g.dead) e3.set(g.dead.b, g.yaw, g.dead.a);
      else e3.set(g.on ? 0.12 : Math.max(-0.5, Math.min(0.5, g.v.y * 0.07)), g.yaw, g.roll);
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

// ---- what the view does with them ----
const eye = new THREE.Vector3(),
  ahead = new THREE.Vector3();
/** the gulls of a level, over what is drawn of it (`grid`: surfgrid.js) */
export const makeLife = (scene, L, rnd, grid) =>
  new HarbourLife(scene, L, rnd, (x, y, z) => {
    const h = grid.hit([x, y, z], [0, -1, 0], 0, 80);
    return h && h.pos[1] > SEA ? h.pos[1] : null;
  });
/** a shot, a blast or the bell: whoever is in its way comes down, and the others go up */
export function gullEvent(view, e) {
  if (!['fire', 'explode', 'bell_toll'].includes(e.type)) return;
  const { life, cam, marks } = view,
    def = e.type === 'fire' && WEAPONS[e.weapon];
  if (def?.kind === 'hitscan') {
    cam.getWorldPosition(eye);
    cam.getWorldDirection(ahead);
    life.shot(eye, ahead, (def.pellets ?? 1) > 1 ? def.spread.ads : 0, def.range * 2, (p) => {
      const d = [p.x - eye.x, p.y + 0.1 - eye.y, p.z - eye.z],
        far = Math.hypot(...d);
      return !marks.grid.hit(
        eye.toArray(),
        d.map((q) => q / far),
        0.3,
        far - 0.5,
        marks.skip,
      );
    });
  } else if (e.type === 'explode') life.strike(e, (e.r ?? 2) * LIFE.blast);
  life.bang(e.x ?? cam.position.x, e.z ?? cam.position.z);
}
/** a frame: they fly, a flare on its way takes one along, and the ears and the air hear of it */
export function gullFrame(view, w, dt) {
  const { life } = view;
  for (const q of w.projectiles) life.strike(q, LIFE.body + 0.25);
  life.update(w.player, view.time, dt, view.calm?.reducedMotion);
  for (const h of life.hits.splice(0)) {
    view.impacts.feathers(h.x, h.y, h.z);
    view.decor?.said.push({ type: 'gull_shot', x: h.x, z: h.z });
  }
  if (!life.cry) return;
  view.decor?.said.push({ type: 'gull_cry', ...life.cry });
  life.cry = null;
}
