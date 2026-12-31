// WHAT HANGS OVERHEAD, COMING DOWN (engine/falls.js says when and on whom): the crane's netted cases, the ceiling lamps, a whale's bones, and the tar barrels that burn before
// they go. Everything is placed from the simulation's own times, so a loaded save finds it where it is. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { HUNG, TAR, fallOf, fallen, hungOf, whereHung } from '../engine/falls.js';
import { laneOf } from '../engine/rollers.js';
import { floorAt } from '../engine/terrain.js';
import { hutAt, roofOf } from '../engine/huts.js';
import { roofId } from './quayhut.js';
import { makeFire } from './fire.js';

/** a soft round shade on the ground */
function shade() {
  const n = 32,
    d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - 15.5, Math.floor(i / n) - 15.5) / 15.5;
    d.set([0, 0, 0, Math.round(255 * Math.min(1, Math.max(0, 1 - r) * 2.2))], i * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  m.renderOrder = 1;
  m.userData.dressing = true;
  return m;
}

const M = new THREE.Matrix4(),
  T = new THREE.Matrix4();
const CAST = 60; // metres
const LAMPS = ['lamp', 'lantern', 'lamppost'];

export class FallsView {
  /** `lvl.loads` = the crane loads levelmesh built: [{ i, group, wreck: [meshes] }] */
  constructor(scene, lvl, map, { smash, decor, impacts, rnd, dust }) {
    Object.assign(this, { scene, lvl, map, smash, decor, impacts, rnd, dust });
    this.lamps = [];
    this.loads = [];
    this.bones = [];
    this.drums = []; // the halves of the counting board: their wheels are the board's own (tally.js), their frames come down here
    for (const h of hungOf(map)) {
      if (h.kind === 'lamp') {
        const n = lvl.swing?.lamps.findIndex((l) => Math.hypot(l.pivot[0] - h.x, l.pivot[2] - h.z) < 0.05) ?? -1;
        if (n >= 0) this.lamps.push({ h, n, it: [...(decor?.items.values() ?? [])].find((it) => it.swing === n) ?? null, down: false });
        continue;
      }
      if (h.kind === 'lantern' || h.kind === 'lamppost') {
        const it = [...(decor?.items.values() ?? [])].find((q) => q.hung === h.key);
        if (it) this.lamps.push({ h, it, n: null, down: false });
        continue;
      }
      if (h.kind === 'drums') {
        this.drums.push({ h, off: false, down: false });
        continue;
      }
      if (h.kind === 'bones') {
        const it = [...(decor?.items.values() ?? [])].find((q) => q.kind === h.id);
        if (!it) continue;
        it.hung = h.key;
        it.bones = true; // (the simulation's from here on: decor.js leaves it alone)
        this.bones.push({ h, it, light: lvl.lights.find((q) => q.userData.hangs === h.id), off: false, down: false });
        continue;
      }
      const L = lvl.loads?.find((l) => l.i === h.i);
      if (!L) continue;
      const under = shade();
      under.position.set(h.x, map.floor(Math.floor(h.x / map.cell), Math.floor(h.z / map.cell)) + 0.035, h.z);
      scene.add(under);
      const hut = hutAt(map, Math.floor(h.x / map.cell), Math.floor(h.z / map.cell)); // (the roof it hangs over)
      const sky = this.open(h.x, h.z); // (in a hall no sun finds it)
      if (hut) under.visible = false;
      this.loads.push({ h, ...L, hut, sky, home: L.group.position.clone(), under, jolt: 0, down: false });
    }
    this.fires = new Map();
    this.first = true;
  }
  open(x, z) {
    return ['outdoor', 'water'].includes(this.map.kind(Math.floor(x / this.map.cell), Math.floor(z / this.map.cell)));
  }
  /** is a crane at work under the open sky, within sight of here, and is here under it too? Then its shadow
   * walks over the ground with it, and the sun's shadows are drawn anew more often (view.js) */
  works(x, z) {
    if (!this.open(x, z)) return false;
    return this.loads.some((l) => l.arm && l.sky && !l.down && Math.hypot(l.under.position.x - x, l.under.position.z - z) < CAST);
  }
  /** `since` = seconds since the bell rang */
  update(w, time, dt, alpha = 0, since = 99, calm = false) {
    const quiet = this.first;
    this.first = false;
    const age = (f) => (f?.at == null ? null : (w.tick - f.at + alpha) * TICK);
    for (const l of this.lamps) {
      if (l.down) continue;
      const f = fallOf(w, l.h.key),
        t = age(f);
      if (t == null) continue;
      if (l.n == null) {
        // a lantern off its hook, the head of a lamp post: down beside the post, never through it
        const side = l.h.kind === 'lamppost' ? 0.42 : 0.12,
          far = Math.max(0.1, l.h.y - 0.25 - floorAt(w, l.h.x, l.h.z)),
          y = Math.min(far, fallen(t)),
          a = l.h.i * 2.4;
        if (f.down == null || quiet) this.smash.shift(l.it.id, side * Math.cos(a) * Math.sqrt(y / far), -y, side * Math.sin(a) * Math.sqrt(y / far));
        if (f.down == null) continue;
        l.down = true;
        this.decor.dark(l.it, { i: l.it.id, kind: 'lamp', x: l.h.x, y: 0.2, z: l.h.z, dx: 0, dz: 0, how: 'glass' });
        this.decor.marks.gone.add(l.it.id);
        if (quiet) this.smash.settle(w);
        continue;
      }
      if (f.down == null) this.lvl.swing.drop(l.n, fallen(t));
      else {
        l.down = true;
        this.lvl.swing.gone(l.n);
        if (l.it) this.decor.dark(l.it);
      }
    }
    for (const l of this.bones) if (!l.down) this.drop(w, l, fallOf(w, l.h.key), quiet, alpha);
    for (const l of this.drums) {
      const f = l.down ? null : fallOf(w, l.h.key);
      if (f?.at == null) continue;
      if (!l.off) {
        l.off = true;
        this.smash.throw(w, { i: l.h.key, kind: 'cargo', x: l.h.x, y: l.h.y, z: l.h.z, dx: l.h.n[0], dz: l.h.n[1], how: 'shot' }, 1);
        this.decor.marks.gone.add(l.h.key);
      }
      if (f.down != null) {
        l.down = true;
        const at = laneOf(this.map, l.h).at(-1),
          wreck = this.lvl.tally?.wreck[l.h.key] ?? [];
        for (const m of wreck) {
          m.geometry.translate(at.x, floorAt(w, at.x, at.z), at.z);
          m.visible = true;
        }
        this.smash.throw(w, { i: 'wreck:' + l.h.key, kind: 'cargo', x: at.x, y: 0.5, z: at.z, dx: 0, dz: 0, how: 'shot' }, 1);
      }
      if (quiet) this.smash.settle(w);
    }
    for (const l of this.loads) {
      if (l.down) continue;
      const f = fallOf(w, l.h.key),
        t = age(f),
        g = l.group,
        at = whereHung(w, l.h, alpha - 1); // (drawn between the last tick and this one, as everything that moves)
      if (l.arm) {
        // where the clock says it is
        if (l.h.s.turn) l.arm.rotation.y = at.yaw;
        else l.arm.position.x = l.h.s.x + at.along * (l.h.s.scale ?? 1);
        l.yaw = at.yaw;
        g.position.x = l.under.position.x = at.x;
        g.position.z = l.under.position.z = at.z;
        l.under.position.y = floorAt(w, at.x, at.z) + 0.035;
      }
      if (t == null) {
        l.jolt = Math.max(0, l.jolt - dt * 0.7);
        const a = (calm ? 0.3 : 1) * (0.022 + 0.09 * l.jolt + 0.1 * Math.exp(-Math.max(0, since) * 0.4) * Math.min(1, since * 2));
        g.rotation.set(a * Math.sin(time * 1.15), l.yaw + 0.1 * Math.sin(time * 0.31), a * 0.8 * Math.cos(time * 1.02));
        l.under.scale.setScalar(4.2);
        continue;
      }
      if (l.hut && (f.down != null || l.h.y - fallen(t) - HUNG.cargo.foot < roofOf(this.map, l.hut, at.z))) {
        // straight through the slates
        const i = roofId(l.hut),
          y = l.hut.eave + 0.6;
        this.decor.marks.gone.add(i);
        this.decor.marks.holes.drop((o) => o.prop === i);
        this.smash.throw(w, { i, kind: 'roof', x: at.x, y, z: at.z, dx: 0, dz: 0, how: 'shot' }, 1);
        l.hut = null;
        if (!quiet) for (const s of [-1, 0, 1]) this.impacts?.burst('wood', at.x + s, y, at.z, 5);
      }
      if (f.down == null) {
        const y = fallen(t),
          k = Math.min(1, y / Math.max(1, l.h.y - HUNG.cargo.foot));
        g.position.y = l.home.y - y;
        const calmer = 0.9 ** (dt * 60);
        g.rotation.x *= calmer;
        g.rotation.z *= calmer;
        l.under.scale.setScalar(4.2 - 0.9 * k);
        l.under.material.opacity = 0.4 + 0.45 * k;
        continue;
      }
      l.down = true;
      g.visible = l.under.visible = false;
      for (const m of l.wreck) {
        const S = this.map.cell,
          home = this.map.floor(Math.floor(l.h.x / S), Math.floor(l.h.z / S));
        m.geometry.translate(at.x - l.h.x, floorAt(w, at.x, at.z) - home, at.z - l.h.z);
        m.visible = true;
      }
      this.smash?.throw(w, { i: 'cargo:' + l.i, kind: 'cargo', x: at.x, y: 0.5, z: at.z, dx: 0, dz: 0, how: 'shot' }, 1);
      if (quiet) this.smash?.settle(w);
    }
    // the barrels that are alight: faster and higher as the time runs out
    const fuse = w.smash?.fuse;
    if (!fuse && !this.fires.size) return;
    for (const [i, v] of this.fires)
      if (fuse?.[i] === undefined) {
        this.scene.remove(v.group);
        v.dispose();
        this.fires.delete(i);
      }
    for (const [i, due] of Object.entries(fuse ?? {})) {
      const p = this.map.props[i];
      let v = this.fires.get(i);
      if (!v) {
        v = makeFire({ r: 0.3, rnd: this.rnd });
        v.group.position.set(p.x, floorAt(w, p.x, p.z) + 0.97, p.z);
        this.scene.add(v.group);
        this.fires.set(i, v);
      }
      const left = Math.max(0, (due - w.tick - alpha) / TAR.slow),
        k = 1 - left;
      v.group.scale.setScalar(0.8 + 0.9 * k * k);
      v.update(time * (1 + k), 0.7 + 0.3 * k);
      v.smoke = (v.smoke ?? 0) - dt;
      if (v.smoke <= 0) {
        v.smoke = 0.12;
        this.impacts?.burst('ember', p.x, v.group.position.y + 0.3, p.z, 0.4 + 0.6 * k);
      }
    }
  }
  /** the bones, wires and all: the heavy end first, in one piece as far as the floor, and there every rib goes its own way */
  drop(w, l, f, quiet, alpha) {
    if (f?.at == null) return;
    const { h, it } = l,
      low = h.y - HUNG.bones.foot - floorAt(w, h.x, h.z),
      t = ((f.down ?? w.tick) - f.at + (f.down == null ? alpha : 0)) * TICK,
      y = Math.min(low, fallen(t)),
      a = 0.13 * Math.sin(Math.PI * Math.min(1, (y / low) * 0.8));
    if (!l.off) {
      l.off = true;
      this.decor.marks.gone.add(it.id);
      this.decor.marks.holes.drop((o) => o.prop === it.id);
    }
    M.makeRotationZ(a)
      .setPosition(h.x, h.y - y, h.z)
      .multiply(T.makeTranslation(-h.x, -h.y, -h.z));
    this.smash.carry(it.id, M);
    if (f.down == null) return;
    l.down = true;
    if (l.light) {
      // its candles were a light, and that goes out on the floor
      this.lvl.field?.dim(this.map, [h.x, h.y, h.z], l.light);
      Object.assign(l.light.userData, { base: 0, out: true });
    }
    this.smash.throw(w, { i: it.id, kind: 'whale', x: h.x, y: floorAt(w, h.x, h.z) + 0.2, z: h.z, dx: 0, dz: 0, how: 'blow' }, 1);
    if (quiet) this.smash.settle(w);
  }
  /** the one who was hauling the load in when the bell rang still has the rope (jobs.js): from the cases to its hands, until it lets go */
  haul(w, views) {
    for (const l of this.loads) {
      const e =
          l.down || l.h.s.kind === 'davit'
            ? null
            : w.enemies.find((q) => q.job === 'haul' && q.state === 'idle' && Math.hypot(q.x - l.group.position.x, q.z - l.group.position.z) < 14),
        J = e && fallOf(w, l.h.key)?.at == null ? views.get(e.id)?.J : null;
      if (!J?.armAM) {
        if (l.rope) l.rope.visible = false;
        continue;
      }
      if (!l.rope) {
        l.rope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5),
          new THREE.MeshLambertMaterial({ color: 0xb09868 }),
        );
        l.rope.frustumCulled = false;
        l.rope.userData.dressing = true;
        this.scene.add(l.rope);
      }
      l.rope.visible = true;
      l.group.updateMatrixWorld();
      const a = l.group.localToWorld(new THREE.Vector3(0.4, -6.5, 0)),
        b = [J.armAM, J.armBM].map((o) => (o.updateWorldMatrix(true, false), o.localToWorld(new THREE.Vector3(0, -0.45, 0))));
      const hand = b[0].lerp(b[1], 0.5);
      l.rope.position.copy(a);
      l.rope.lookAt(hand);
      l.rope.scale.z = a.distanceTo(hand) + 0.35;
    }
  }
  event(e) {
    if (e.type === 'hung_hurt') {
      const l = this.loads.find((q) => q.h.key === e.key);
      if (l) l.jolt = 1;
      this.impacts.burst('wood', e.x, e.y, e.z, 3);
    } else if (e.type === 'hung_cut' && e.kind === 'drums') {
      this.impacts.burst('metal', e.x, e.y, e.z + 0.4, 9);
      this.impacts.burst('soft', e.x, e.y, e.z + 0.4, 6);
    } else if (e.type === 'hung_cut' && e.kind === 'bones') for (const s of [-3.4, 0, 3.4]) this.impacts.burst('metal', e.x + s, e.y + 0.4, e.z, 2);
    else if (e.type === 'hung_cut') this.impacts.burst(e.kind !== 'cargo' ? 'metal' : 'soft', e.x, e.y + (e.kind !== 'cargo' ? 0.2 : 1.6), e.z, 2);
    else if (e.type === 'drums_bounce') {
      this.impacts.burst('soft', e.x, e.y + 0.1, e.z, 8);
      this.dust?.(e.x, e.z);
    } else if (e.type === 'hung_land' && LAMPS.includes(e.kind)) {
      this.impacts.burst('glass', e.x, e.y + 0.15, e.z, 4);
      this.impacts.burst('metal', e.x, e.y + 0.15, e.z, 2);
    } else if (e.type === 'hung_land') {
      if (e.kind === 'bones') for (const s of [-4, -2, 2, 4]) this.impacts.burst('soft', e.x + s, e.y + 0.3, e.z, 6);
      this.impacts.burst('wood', e.x, e.y + 0.5, e.z, 9);
      this.dust?.(e.x, e.z);
    }
  }
}
