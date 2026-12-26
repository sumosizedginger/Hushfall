// THE POD THAT CARRIES YOU, DRAWN (engine/lift.js says what happens): shut and dark on its cable until it is your turn. Then it lets itself down, opens like a flower
// and lights the ground under it. On the ride its petals hang round you, low enough to see the town between them, and its heart beats over your head. Shoot the
// heart and it bursts. The cable runs on ribs over the stair and the roofs from the start, so the way it goes can be seen before you are on it. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { lineAt } from '../engine/freight.js';
import { LIFT } from '../engine/lift.js';
import { mergeStatic } from './merge.js';
import { makeHatchPod, SKIN } from './podmodels.js';

export const SHELL = Object.freeze({ shut: 1.1, high: 1.75, own: 2.35, up: 1.8, over: 0.9, wide: 2.3, ride: 2.3, wake: 1.4, heart: -0.5, rib: 0.3 });
const UP = 1.95, // from a pod's hook to its middle
  lam = (c, more) => new THREE.MeshLambertMaterial({ color: c, ...more }),
  basic = (c, more) => new THREE.MeshBasicMaterial({ color: c, fog: false, ...more }),
  ease = (u) => u * u * (3 - 2 * u),
  clamp = (v) => Math.min(1, Math.max(0, v));

/** one rib: it grows out of the ground at `foot` and bends over the cable at `p`, thick below, a thorn above */
function rib(foot, p, dark) {
  const out = new THREE.Vector3(foot[0] - p.x, 0, foot[2] - p.z),
    rise = p.y - foot[1],
    at = (k, y) => new THREE.Vector3(p.x + out.x * k, y, p.z + out.z * k),
    curve = new THREE.CatmullRomCurve3([at(1, foot[1] - 0.4), at(1.16, foot[1] + rise * 0.45), at(0.9, p.y + 0.5), at(0.36, p.y + 1), at(0, p.y)]),
    g = new THREE.TubeGeometry(curve, 18, SHELL.rib, 7),
    P = g.attributes.position;
  for (let k = 0; k < P.count; k++) {
    const u = Math.floor(k / 8) / 18,
      c = curve.getPointAt(u),
      f = 1 - 0.75 * u + 0.14 * Math.sin(u * 40);
    P.setXYZ(k, c.x + (P.getX(k) - c.x) * f, c.y + (P.getY(k) - c.y) * f, c.z + (P.getZ(k) - c.z) * f);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, dark);
}

export class LiftView {
  constructor(scene, map, { tex, impacts, shake }) {
    const L = map.lift,
      dark = lam(0x4a3550);
    Object.assign(this, { map, L, impacts, shake, group: new THREE.Group(), floor: map.floor(Math.floor(L.at[0] / map.cell), Math.floor(L.at[1] / map.cell)) });
    const T = L.path.at(-1)[0],
      along = Array.from({ length: 40 }, (_, k) => lineAt(L.path, (T * k) / 39)).map((p) => new THREE.Vector3(p.x, p.y, p.z)),
      still = new THREE.Group();
    still.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(along), 90, 0.05, 5), dark));
    for (const [s, ...foot] of L.ribs ?? []) still.add(rib(foot, lineAt(L.path, s), dark));
    mergeStatic(still);
    this.group.add(still);
    this.own = makeHatchPod({ look: 'husk', top: UP, y: 0, floor: -9, open: false, n: 1, empty: true }, tex.pod_organic_a, {});
    this.own.tear();
    this.own.strings.visible = this.own.pool.visible = false;
    this.cords = this.own.hang.children.filter((c) => c !== this.own.body && !this.own.petals.includes(c));
    this.shell = new THREE.Group();
    this.shell.add(this.own.group);
    // the heart in its clean cup, drawn over the folds of the petals
    const over = { depthFunc: THREE.AlwaysDepth, transparent: true, fog: false };
    this.cup = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), basic(0x2a1440, { ...over, side: THREE.BackSide }));
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), basic(0xeafff2, over));
    this.halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 16),
      basic(SKIN.husk.glow, { ...over, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    [this.cup, this.halo, this.core].forEach((m, i) => (m.renderOrder = 5 + i));
    this.heart = new THREE.Group();
    this.heart.add(this.halo, this.core);
    // the light it throws on the ground: stand here
    this.spot = new THREE.Mesh(
      new THREE.CircleGeometry(LIFT.r * 1.25, 28).rotateX(-Math.PI / 2),
      basic(SKIN.husk.light, { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.ray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, LIFT.r * 1.2, LIFT.hook + 0.2, 20, 1, true),
      basic(SKIN.husk.light, { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    this.spot.position.set(L.at[0], this.floor + 0.05, L.at[1]);
    this.ray.position.set(L.at[0], this.floor + LIFT.hook / 2, L.at[1]);
    this.drips = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), basic(0x9dffd0)));
    this.group.add(this.shell, this.cup, this.heart, this.spot, this.ray, ...this.drips);
    this.group.traverse((o) => o.isMesh && (o.userData.dressing = true));
    for (const o of [this.cup, this.heart, this.shell]) o.traverse((m) => (m.frustumCulled = false));
    scene.add(this.group);
  }
  /** its own events; true = nobody else needs this one */
  event(e) {
    if (e.type === 'lift_open') this.impacts.spray(e.x, e.y - 1.2, e.z, SKIN.husk.light, 26);
    else if (e.type === 'lift_up') this.shake(0.5);
    else if (e.type === 'lift_cut') {
      const h = this.heart.position;
      this.impacts.spray(h.x, h.y, h.z, 0xeafff2, 40);
      this.impacts.spray(h.x, h.y - 0.2, h.z, SKIN.husk.light, 40);
      this.shake(0.4);
    } else return e.type === 'lift_shiver';
    return true;
  }
  update(w, alpha) {
    const s = w.lift,
      now = (w.tick + alpha) * TICK,
      since = s ? now - s.open * TICK : -1, // seconds since it opened
      ride = s?.t !== undefined,
      cut = s?.cut !== undefined,
      t = ride ? (cut ? s.cut : Math.max(0, s.t - (1 - alpha) * TICK)) : 0,
      wake = s ? ease(clamp(since / SHELL.wake)) : 0,
      near = ride ? 0 : clamp(((s?.near ?? 0) * TICK) / LIFT.warn),
      at = lineAt(this.L.path, t),
      size = SHELL.shut + (SHELL.own - SHELL.shut) * wake,
      sway = 0.035 * Math.sin(now * (ride ? 0.9 : 0.7)) + 0.05 * near * Math.sin(now * 31);
    // open, its petals grow out of the head; on the way they hang lower, round you
    // (shut, it hangs clear of anybody's head: the owner walked into one and saw nothing but green)
    this.shell.position.set(at.x, at.y + SHELL.high * (1 - wake) + (SHELL.up + (SHELL.over - SHELL.up) * ease(clamp(t / 0.5))) * wake, at.z);
    this.shell.scale.setScalar(size);
    this.shell.rotation.set(sway, 0.5, sway * 0.7);
    this.own.body.visible = wake === 0;
    for (const c of this.cords) c.visible = wake === 0 && !cut && c !== this.own.strings;
    // shut round you as it takes you, then open: the town has to be seen between them
    const grip = ride && !cut ? 1 - clamp(Math.abs(t - 0.45) / 0.9) : 0,
      wide = cut ? 2.6 : ride ? SHELL.ride : SHELL.wide * wake;
    this.own.petals.forEach((q, i) => {
      q.visible = wake > 0;
      q.rotation.x = -q.userData.wide * (wide * (1 - 0.8 * grip) - 0.35 * near) * (1 + 0.05 * Math.sin(now * 1.4 + i * 2));
    });
    const lit = wake > 0 && !cut,
      ripe = !ride || t > LIFT.heart ? 1 : 0.55, // (a shot counts from here on)
      beat = Math.max(0, Math.sin(now * (ride ? 4.4 : 3))) ** 3;
    this.cup.visible = this.heart.visible = lit;
    this.heart.position.set(at.x, at.y + SHELL.heart, at.z);
    this.cup.position.set(at.x, at.y + SHELL.heart + 0.08, at.z);
    this.heart.scale.setScalar(Math.max(0.01, wake) * ripe * (0.85 + 0.35 * beat + 0.4 * near));
    this.spot.visible = this.ray.visible = lit && !ride;
    this.spot.material.opacity = wake * (0.32 + 0.12 * beat + 0.3 * near);
    this.ray.material.opacity = wake * (0.07 + 0.03 * beat + 0.1 * near);
    this.drips.forEach((q, i) => {
      const n = now / 1.7 + i / 4,
        k = n % 1,
        a = Math.floor(n) * 2.4 + i * 1.6; // each falls somewhere else round you
      q.visible = lit;
      q.position.set(at.x + 0.75 * Math.sin(a), at.y - 0.5 - 3 * k * k, at.z + 0.75 * Math.cos(a));
      q.scale.set(1, 1.5 + 9 * k, 1);
    });
  }
}
