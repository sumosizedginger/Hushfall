// WHAT HANGS OVERHEAD, COMING DOWN (engine/falls.js says when and on whom): the crane's netted cases, the ceiling lamps, and the tar barrels that burn before
// they go. Everything is placed from the simulation's own times, so a loaded save finds it where it is. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { HUNG, TAR, fallOf, fallen, hungOf } from '../engine/falls.js';
import { floorAt } from '../engine/terrain.js';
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

export class FallsView {
  /** `lvl.loads` = the crane loads levelmesh built: [{ i, group, wreck: [meshes] }] */
  constructor(scene, lvl, map, { smash, decor, impacts, rnd, dust }) {
    Object.assign(this, { scene, lvl, map, smash, decor, impacts, rnd, dust });
    this.lamps = [];
    this.loads = [];
    for (const h of hungOf(map)) {
      if (h.kind === 'lamp') {
        const n = lvl.swing?.lamps.findIndex((l) => Math.hypot(l.pivot[0] - h.x, l.pivot[2] - h.z) < 0.05) ?? -1;
        if (n >= 0) this.lamps.push({ h, n, it: [...(decor?.items.values() ?? [])].find((it) => it.swing === n) ?? null, down: false });
        continue;
      }
      const L = lvl.loads?.find((l) => l.i === h.i);
      if (!L) continue;
      const under = shade();
      under.position.set(h.x, map.floor(Math.floor(h.x / map.cell), Math.floor(h.z / map.cell)) + 0.035, h.z);
      scene.add(under);
      this.loads.push({ h, ...L, home: L.group.position.clone(), under, jolt: 0, down: false });
    }
    this.fires = new Map();
    this.first = true;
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
      if (f.down == null) this.lvl.swing.drop(l.n, fallen(t));
      else {
        l.down = true;
        this.lvl.swing.gone(l.n);
        if (l.it) this.decor.dark(l.it);
      }
    }
    for (const l of this.loads) {
      if (l.down) continue;
      const f = fallOf(w, l.h.key),
        t = age(f),
        g = l.group;
      if (t == null) {
        l.jolt = Math.max(0, l.jolt - dt * 0.7);
        const a = (calm ? 0.3 : 1) * (0.022 + 0.09 * l.jolt + 0.1 * Math.exp(-Math.max(0, since) * 0.4) * Math.min(1, since * 2));
        g.rotation.set(a * Math.sin(time * 1.15), l.yaw + 0.1 * Math.sin(time * 0.31), a * 0.8 * Math.cos(time * 1.02));
        l.under.scale.setScalar(4.2);
        continue;
      }
      if (f.down == null) {
        const y = fallen(t),
          k = Math.min(1, y / Math.max(1, l.h.y - HUNG.cargo.foot));
        g.position.y = l.home.y - y;
        g.rotation.x *= 0.9;
        g.rotation.z *= 0.9;
        l.under.scale.setScalar(4.2 - 0.9 * k);
        l.under.material.opacity = 0.4 + 0.45 * k;
        continue;
      }
      l.down = true;
      g.visible = l.under.visible = false;
      for (const m of l.wreck) m.visible = true;
      this.smash?.throw(w, { i: 'cargo:' + l.i, kind: 'cargo', x: l.h.x, y: 0.5, z: l.h.z, dx: 0, dz: 0, how: 'shot' }, 1);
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
  /** the one who was hauling the load in when the bell rang still has the rope (jobs.js): from the cases to its hands, until it lets go */
  haul(w, views) {
    for (const l of this.loads) {
      const e = l.down ? null : w.enemies.find((q) => q.job === 'haul' && q.state === 'idle' && Math.hypot(q.x - l.h.x, q.z - l.h.z) < 14),
        J = e && fallOf(w, l.h.key)?.at == null ? views.get(e.id)?.J : null;
      if (!J?.armAM) {
        if (l.rope) l.rope.visible = false;
        continue;
      }
      if (!l.rope) {
        l.rope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5),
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
    } else if (e.type === 'hung_cut') this.impacts.burst(e.kind === 'lamp' ? 'metal' : 'soft', e.x, e.y + (e.kind === 'lamp' ? 0.2 : 1.6), e.z, 2);
    else if (e.type === 'hung_land' && e.kind === 'lamp') {
      this.impacts.burst('glass', e.x, e.y + 0.15, e.z, 4);
      this.impacts.burst('metal', e.x, e.y + 0.15, e.z, 2);
    } else if (e.type === 'hung_land') {
      this.impacts.burst('wood', e.x, e.y + 0.5, e.z, 9);
      this.dust?.(e.x, e.z);
    }
  }
}
