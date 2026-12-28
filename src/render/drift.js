// HIS STOCK, AFLOAT (the Drowned Chandlery): what the chandler had not sold came up off the shelves with the water, each candle on its slip of wood, and half of them still
// burn. They drift, they are pushed aside by whoever wades, a burst blows them out; a shot of the lamp into the same water lights every one of them. When the plug is
// out those over it go round with the water and down the hole, the others are set down on the floor and burn on. Drawn only: the simulation has no such thing.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { keptAt } from '../engine/tide.js';
import { chance } from './props_quay.js';
import { WAX } from './props_chandlery.js';

const O = new THREE.Object3D(),
  C = new THREE.Color(),
  WARM = new THREE.Color(1, 0.86, 0.52),
  COLD = new THREE.Color(0.55, 1, 1);
export const DRIFT = Object.freeze({ apart: 0.34, push: 0.75, slow: 1.3, near: 26 });

/** the slip of wood and the stub on it, one mesh, its own colours */
function stub() {
  const parts = [
      [new THREE.BoxGeometry(0.4, 0.05, 0.19), 0x6a4826, 0.0],
      [new THREE.CylinderGeometry(0.042, 0.05, 0.26, 7), WAX, 0.15],
      [new THREE.CylinderGeometry(0.06, 0.075, 0.02, 8), WAX, 0.033],
      [new THREE.CylinderGeometry(0.006, 0.006, 0.03, 4), 0x1a1410, 0.29],
    ],
    pos = [],
    col = [];
  for (const [g0, hex, y] of parts) {
    const g = g0.toNonIndexed(),
      a = g.attributes.position;
    C.setHex(hex);
    for (let i = 0; i < a.count; i++) {
      const h = a.getY(i) + y,
        lit = hex === WAX ? 0.42 + 2.6 * Math.max(0, h) : 0.34 + 0.3 * chance(i, 3); // (it glows from the top down, as wax does)
      pos.push(a.getX(i), h, a.getZ(i));
      col.push(C.r * lit, C.g * lit * 0.94, C.b * lit * 0.8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function light() {
  const a = new THREE.ConeGeometry(0.036, 0.19, 6).translate(0, 0.1, 0).toNonIndexed(),
    b = new THREE.SphereGeometry(0.037, 6, 4).toNonIndexed(),
    g = new THREE.BufferGeometry(),
    cat = (n) => new Float32Array([...a.attributes[n].array, ...b.attributes[n].array]);
  g.setAttribute('position', new THREE.BufferAttribute(cat('position'), 3));
  return g;
}
/** the pool of its light on the water: round, soft */
function halo() {
  const n = 32,
    d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - 15.5, Math.floor(i / n) - 15.5) / 15.5,
      v = Math.round(255 * Math.max(0, 1 - r) ** 2);
    d.set([v, v, v, 255], i * 4);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export class Drift {
  /** `spots` = [[x0, z0, x1, z1, how many], ...] in metres; `plug` = [x, z] of the drain */
  constructor(map, spots, plug, high) {
    Object.assign(this, { map, plug, high });
    this.all = [];
    let k = 0;
    for (const [x0, z0, x1, z1, n] of spots)
      for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
        const x = x0 + (x1 - x0) * chance(++k, 1),
          z = z0 + (z1 - z0) * chance(k, 2);
        if (!this.free(x, z, high) || this.all.some((o) => Math.hypot(o.x - x, o.z - z) < 0.8)) continue;
        this.all.push({
          x,
          z,
          y: high,
          vx: 0,
          vz: 0,
          on: chance(k, 3) < 0.62 ? 1 : 0,
          size: 0.85 + 0.6 * chance(k, 4),
          cold: 0,
          seed: k,
          gone: false,
          lean: 0,
        });
        i++;
      }
    const n = this.all.length;
    this.group = new THREE.Group();
    this.stubs = new THREE.InstancedMesh(stub(), new THREE.MeshBasicMaterial({ vertexColors: true }), n);
    // (no depth: the ink would draw round it)
    this.flames = new THREE.InstancedMesh(light(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), n);
    this.pools = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: halo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      n,
    );
    this.pools.renderOrder = 3;
    this.flames.renderOrder = 4;
    for (const m of [this.stubs, this.flames, this.pools]) {
      m.frustumCulled = false;
      m.userData.dressing = true;
      for (let i = 0; i < n; i++) m.setColorAt(i, WARM);
      this.group.add(m);
    }
  }
  free(x, z, level) {
    const S = this.map.cell,
      open = (a, b) => {
        const c = [Math.floor(a / S), Math.floor(b / S)],
          k = this.map.kind(...c);
        return (
          (k === 'floor' || k === 'outdoor') &&
          this.map.floor(...c) < level - 0.02 &&
          !this.map.props.some((p) => p.kind !== 'pod' && Math.abs(p.x - a) < 0.8 && Math.abs(p.z - b) < 0.8)
        );
      };
    return open(x - 0.2, z) && open(x + 0.2, z) && open(x, z - 0.2) && open(x, z + 0.2);
  }
  /** a burst, or a bullet close by, puts them out */
  blow(x, y, z, r) {
    for (const o of this.all) {
      const d = Math.hypot(o.x - x, o.z - z);
      if (o.gone || d > r || Math.abs(o.y - y) > Math.max(0.5, r)) continue;
      o.on = 0;
      const k = r > 1 ? (4 * (1 - d / r)) / (d || 1) : 0;
      o.vx += (o.x - x) * k;
      o.vz += (o.z - z) * k;
    }
  }
  /** the lamp's shot runs over their water: every one of them takes light */
  spark(wet, x, z) {
    const S = this.map.cell,
      set = new Set(wet.map((c) => c.join()));
    for (const o of this.all)
      if (!o.gone && set.has([Math.floor(o.x / S), Math.floor(o.z / S)].join())) {
        o.wait = Math.hypot(o.x - x, o.z - z) / 40;
        o.cold = 1;
      }
  }
  update(w, dt, time, sea, calm = false) {
    const cam = w.player,
      t = w.plug ? (w.tick - w.plug.at) * TICK : -1,
      pull = t < 0 || t > 14 ? 0 : Math.min(1, t / 1.5),
      over = (x, z) => Math.max(sea, keptAt(this.map, Math.floor(x / this.map.cell), Math.floor(z / this.map.cell))?.y ?? -Infinity),
      who = [w.player, ...w.enemies].filter((o) => o.state !== 'dead' && (o.y ?? 0) < over(o.x, o.z) + 0.1);
    dt = Math.min(dt, 0.05);
    // the key that takes the light with it (podbell.js ANSWER.dusk): the candles go out one by one, the nearest first, and come back the same way
    const dusk = w.time < (w.bell?.dusk ?? 0);
    this.snuff = Math.max(0, Math.min(60, (this.snuff ?? 0) + (dusk ? 24 : -24) * dt));
    for (const [i, o] of this.all.entries()) {
      const S = this.map.cell,
        at = [Math.floor(o.x / S), Math.floor(o.z / S)],
        floor = this.map.floor(...at),
        level = over(o.x, o.z),
        afloat = level > floor + 0.05;
      if (o.wait > 0 && (o.wait -= dt) <= 0) o.on = 1;
      o.cold = Math.max(0, o.cold - dt * (o.wait > 0 ? 0 : 0.8));
      if (!o.gone && afloat) {
        // slow turnings of the water, everybody in their way, and the plug
        let ax = 0.05 * Math.sin(time * 0.21 + o.z * 0.4 + o.seed),
          az = 0.05 * Math.cos(time * 0.17 + o.x * 0.4 + o.seed);
        for (const b of who) {
          const dx = o.x - b.x,
            dz = o.z - b.z,
            d = Math.hypot(dx, dz);
          if (d < DRIFT.push && d > 1e-3) {
            const k = (7 * (DRIFT.push - d)) / d;
            ax += dx * k;
            az += dz * k;
          }
        }
        const px = this.plug[0] - o.x,
          pz = this.plug[1] - o.z,
          pr = Math.hypot(px, pz);
        if (pull && pr < 14) {
          const k = pull * (0.6 + 9 / (pr + 1.2));
          ax += ((px / pr) * 0.45 - (pz / pr) * 0.9) * k;
          az += ((pz / pr) * 0.45 + (px / pr) * 0.9) * k;
          if (pr < 0.7) o.gone = true;
        }
        const f = Math.exp(-dt * DRIFT.slow);
        o.vx = (o.vx + ax * dt) * f;
        o.vz = (o.vz + az * dt) * f;
        const nx = o.x + o.vx * dt,
          nz = o.z + o.vz * dt;
        if (this.free(nx, o.z, level)) o.x = nx;
        else o.vx *= -0.4;
        if (this.free(o.x, nz, level)) o.z = nz;
        else o.vz *= -0.4;
        o.y = level;
      } else if (!o.gone) {
        o.y += (floor + 0.03 - o.y) * Math.min(1, dt * 8);
        o.lean += ((chance(o.seed, 9) - 0.5) * 0.3 - o.lean) * Math.min(1, dt * 4);
      }
      const far = Math.hypot(o.x - cam.x, o.z - cam.z),
        bob = afloat && !calm ? 0.012 * Math.sin(time * 1.6 + o.seed) : 0,
        s = o.gone ? 0 : o.size;
      O.position.set(o.x, o.y + bob, o.z);
      O.rotation.set(o.lean + (afloat ? 0.05 * Math.sin(time * 1.1 + o.seed * 2) : 0), o.seed, 0);
      O.scale.setScalar(s);
      O.updateMatrix();
      this.stubs.setMatrixAt(i, O.matrix);
      this.stubs.setColorAt(i, C.setScalar(o.on && (this.snuff === 0 || far > this.snuff) ? 1.15 : 0.3));
      const fl =
        o.on && !o.gone && (this.snuff === 0 || far > this.snuff)
          ? 1 + 0.16 * Math.sin(time * 11 + o.seed * 3) + 0.1 * Math.sin(time * 23.7 + o.seed) + 1.2 * o.cold
          : 0;
      O.position.y += 0.31 * s;
      O.scale.set(s * Math.min(1, fl), s * fl, s * Math.min(1, fl));
      O.updateMatrix();
      this.flames.setMatrixAt(i, O.matrix);
      this.flames.setColorAt(i, C.copy(WARM).lerp(COLD, o.cold).multiplyScalar(2.2));
      O.position.y = o.y + 0.025;
      O.rotation.set(0, 0, 0);
      O.scale.setScalar(fl && far < DRIFT.near * 1.6 ? 2.3 * s * (0.94 + 0.06 * fl) : 0);
      O.updateMatrix();
      this.pools.setMatrixAt(i, O.matrix);
      this.pools.setColorAt(i, C.setRGB(0.42, 0.23, 0.08).lerp(COLD, 0.5 * o.cold));
    }
    for (const m of [this.stubs, this.flames, this.pools]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }
  /** a loaded game with the plug long out: those over the drain are gone, the rest lie where they were */
  settle(level) {
    for (const o of this.all) {
      if (Math.hypot(o.x - this.plug[0], o.z - this.plug[1]) < 9 && chance(o.seed, 12) < 0.7) o.gone = true;
      const at = [Math.floor(o.x / this.map.cell), Math.floor(o.z / this.map.cell)];
      o.y = Math.max(level, keptAt(this.map, ...at)?.y ?? -Infinity, this.map.floor(...at) + 0.03);
    }
  }
  dispose() {
    for (const m of [this.stubs, this.flames, this.pools]) {
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
      m.dispose();
    }
  }
}
