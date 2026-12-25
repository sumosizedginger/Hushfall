// THE HILL, LIVING (level 5; engine/hill.js says what is lit and when): a street lamp that takes the flare's fire, the window that answers it from the other side of the
// harbour, the lighthouse when all nine burn, the beacon that goes up green and what had grown round it going grey, the winch over the cage. Everything is placed from the
// simulation's own ticks, so a loaded save finds the hill as it was left. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { makeFire } from './fire.js';
import { haloMaterial } from './glowfx.js';
import { townPlan } from './models_quay.js';
import { choke, wheel } from './props_hill.js';

/** seconds: from the lamp to the window over there; from the ninth to the lighthouse; how long the beacon takes to go up */
export const ANSWER = Object.freeze({ window: 1.7, tower: 3.4, up: 2.6 });
const GREEN = [0x0a5a38, 0x18b070, 0x7affb8, 0xf0fff4],
  ALIVE = new THREE.Color(0xffffff),
  ASH = new THREE.Color(0x4a4a50),
  smooth = (x) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };

/** the nine windows: one house each, spread along the town, none in the row on the water. `towns` = the map's own scenery. Pure (tests/hill-look.test.js) */
export function answering(towns, n = 9) {
  const houses = towns.flatMap((sc) =>
    townPlan(sc)
      .filter((b) => b.z < -6 && b.h > 6)
      .map((b) => {
        const s = Math.sin(sc.yaw ?? 0),
          c = Math.cos(sc.yaw ?? 0),
          x = b.x,
          z = b.z + b.d / 2 + 0.1;
        return { x: sc.x + x * c + z * s, y: b.y + b.h - 1.7, z: sc.z - x * s + z * c, n: [s, c] };
      }),
  );
  if (!houses.length) return [];
  const xs = houses.map((h) => h.x),
    lo = Math.min(...xs),
    hi = Math.max(...xs),
    out = [];
  for (let i = 0; i < n; i++) {
    // (not in a row, left to right: here one, there one, as people wake)
    const want = lo + (hi - lo) * (0.1 + 0.8 * (((i * 4) % n) / (n - 1))),
      free = houses.filter((h) => !out.includes(h));
    out.push(free.sort((a, b) => Math.abs(a.x - want) + (i % 3) * 0 - Math.abs(b.x - want))[0]);
  }
  return out;
}

const ball = (r, color) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), haloMaterial(color));
  m.userData.keep = true;
  m.visible = false;
  return m;
};

export class HillView {
  constructor(scene, map, W, lvl, { tex = {}, impacts, rnd = Math.random } = {}) {
    Object.assign(this, { map, W, lvl, impacts });
    const H = map.hill,
      g = (this.group = new THREE.Group());
    scene.add(g);
    const flame = new THREE.IcosahedronGeometry(0.12, 1),
      light = (color, base, reach, at) => {
        const l = new THREE.PointLight(color, 0, reach, 2);
        Object.assign(l.userData, { base: 0, full: base, flicker: 'lamp', live: true });
        l.position.set(...at);
        g.add(l);
        lvl.lights.push(l);
        return l;
      };
    this.lamps = H.lamps.map((p) => {
      const fire = new THREE.Mesh(flame, new THREE.MeshBasicMaterial({ color: 0xffd48a })),
        halo = ball(1.25, 0xffb050);
      fire.position.set(...p);
      halo.position.set(...p);
      fire.visible = false;
      g.add(fire, halo);
      return { fire, halo, light: light(0xffb468, 190, 24, p) };
    });
    // the town: nine windows on the houses that stand there
    const pane = new THREE.PlaneGeometry(1.9, 2.5);
    this.windows = answering(
      map.scenery.filter((s) => s.kind === 'town'),
      H.lamps.length,
    ).map((p) => {
      const m = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false })),
        halo = ball(6, 0xffa850);
      m.position.set(p.x, p.y, p.z);
      m.rotation.y = Math.atan2(p.n[0], p.n[1]);
      m.visible = false;
      halo.position.copy(m.position);
      g.add(m, halo);
      return { m, halo };
    });
    this.fire = makeFire({ r: 1.15, pal: GREEN, rnd });
    this.fire.group.position.set(H.beacon[0], H.beacon[1] - 0.9, H.beacon[2]);
    this.fire.group.scale.set(1.15, 2.5, 1.15);
    this.fire.group.visible = false;
    this.halo = ball(9, 0x4affa0);
    this.halo.position.set(H.beacon[0], H.beacon[1] + 0.8, H.beacon[2]);
    g.add(this.fire.group, this.halo);
    this.light = light(0x62ffae, 900, 95, [H.beacon[0], H.beacon[1] + 3, H.beacon[2]]);
    this.light.userData.first = true;
    // the stove in the hut
    const [hx, hy, hz] = W.hut;
    this.stove = light(0xff8a3a, 60, 11, [hx - 1.0, hy + 0.75, hz + 0.35]);
    this.choke = choke(tex, W.choke);
    g.add(this.choke.group);
    // the winch: its wheel, and the rope down to the cage
    this.wheel = wheel(W.wheel.r);
    this.wheel.position.set(...W.wheel.at);
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), new THREE.MeshLambertMaterial({ color: 0x5a4a3a }));
    g.add(this.wheel, this.rope);
    this.cage = map.sectors.findIndex((s) => s.id === 'cage');
    this.beaconWas = null;
    g.traverse((o) => o.isMesh && (o.userData.dressing = true));
  }
  /** how many windows are lit at this moment, 0..9 (the lighthouse comes after the last) */
  update(w, alpha = 0) {
    const s = w.hill ?? {},
      now = w.tick + alpha,
      since = (t) => (t === undefined ? -1 : (now - t) * TICK),
      t = now * TICK;
    let last = -1,
      lit = 0;
    this.lamps.forEach((L, i) => {
      const u = since(s.lit?.[i]),
        on = u >= 0;
      L.fire.visible = L.halo.visible = on;
      // it catches: too much at first, then it settles
      const k = on ? smooth(u / 0.25) * (1 + 1.6 * Math.exp(-u * 2.2)) : 0,
        lick = 1 + 0.12 * Math.sin(t * 11 + i * 2) + 0.07 * Math.sin(t * 23 + i);
      L.fire.scale.set(k * lick, k * lick * 1.35, k * lick);
      L.halo.scale.setScalar(Math.max(0.01, 0.8 * k * (0.96 + 0.05 * lick)));
      L.light.userData.base = L.light.userData.full * k;
      const W = this.windows[i];
      if (on) lit++;
      last = Math.max(last, s.lit?.[i] ?? -1);
      if (!W) return;
      const v = smooth((u - ANSWER.window) / 0.5);
      W.m.visible = W.halo.visible = v > 0;
      W.m.scale.setScalar(Math.max(0.01, v));
      W.halo.scale.setScalar(Math.max(0.01, v * (0.9 + 0.1 * Math.sin(t * 2.1 + i))));
    });
    const all = lit === this.lamps.length && since(last) > ANSWER.tower;
    if (this.lvl.beacon) this.lvl.beacon.visible = all || since(s.beacon) > ANSWER.up + 2;
    const b = since(s.beacon),
      up = b < 0 ? 0 : smooth(b / ANSWER.up);
    this.fire.group.visible = this.halo.visible = up > 0;
    if (up > 0) {
      this.fire.update(t, up);
      this.halo.scale.setScalar(up * (0.92 + 0.08 * Math.sin(t * 5)));
      if (this.beaconWas === null || this.beaconWas < 0) this.impacts?.spray?.(...this.map.hill.beacon, 0x7affb8, 40);
    }
    this.beaconWas = b;
    // light climbs the root to the basket, bead by bead of it, until there is a fire in there; then it is only a dead thing on a wall
    const dead = smooth((b - 0.6) / 2.4);
    this.choke.eyes.color.setScalar((0.75 + 0.35 * Math.sin(t * 2.2)) * (1 - dead) + 0.05);
    this.choke.skin.color.lerpColors(ALIVE, ASH, dead);
    this.light.userData.base = this.light.userData.full * up * (0.94 + 0.06 * Math.sin(t * 7.3));
    this.stove.userData.base = this.stove.userData.full * (0.86 + 0.14 * Math.sin(t * 9.1) * Math.sin(t * 3.7));
    if (this.cage >= 0) {
      const y = w.sectors[this.cage]?.h ?? 0,
        [x, wy, z] = this.W.wheel.at;
      this.wheel.rotation.x = y / this.W.wheel.r;
      this.rope.position.set(x, (wy + y) / 2, z);
      this.rope.scale.y = Math.max(0.1, wy - y);
    }
    return lit;
  }
  dispose() {
    this.fire.dispose();
    this.group.removeFromParent();
  }
}
/** how grey the pods have gone, 0..1: the light goes down the hill and takes them as it reaches them */
export const greyAt = (w, x, z, alpha = 0) => {
  const B = w.map.hill?.beacon;
  if (w.hill?.beacon === undefined || !B) return 0;
  return smooth(((w.tick + alpha - w.hill.beacon) * TICK - 0.8 - Math.hypot(x - B[0], z - B[2]) / 34) / 1.6);
};
