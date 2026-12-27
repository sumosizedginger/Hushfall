// The small things that fly: chips and sparks where a shot stopped, spent cases, the parts of a burst body. Render only: nothing here touches the
// sim.
// Chips and cases are one instanced mesh each, a fixed pool with no allocation per frame; the parts of a body share the rig's own geometry and
// materials.
import * as THREE from 'three';
import { freeTree } from './free.js';
import { SURFACE_BURST, CASINGS, GIBS, BELL_DROP, SPRAY, WOUND, jetAt } from './feel.js';
import { cellSolid } from '../engine/simcore.js';
import { debrisFloor, spawnGround } from './debris.js';

const CHIP_CAP = 220,
  CASE_CAP = 48,
  WET_CAP = SPRAY.cap;
const EMBERS = [0xfff0b8, 0xffb450, 0xff7a28];
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  V = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  C = new THREE.Color();

/** a spent case, a metre long along z: a tube with a thicker, brighter foot. It is drawn without light, so its round is in its own shades */
function caseShape() {
  const tube = new THREE.LatheGeometry(
      [
        [0.3, -0.5],
        [0.5, -0.47],
        [0.5, 0.34],
        [0.62, 0.36],
        [0.62, 0.5],
        [0, 0.5],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      12,
    ),
    P = tube.attributes.position,
    tint = [];
  for (let i = 0; i < P.count; i++) {
    const foot = P.getY(i) > 0.35 ? 1.55 : 1,
      k = foot * (0.78 + 0.5 * (P.getX(i) + P.getZ(i)));
    tint.push(k, k, k);
  }
  tube.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  return tube.rotateX(Math.PI / 2);
}

function makePool(geo, cap, scene, how = {}) {
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, ...how }), cap);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  return { mesh, items: [], next: 0, cap };
}

export class ImpactFx {
  constructor(scene, rnd) {
    this.scene = scene;
    this.rnd = rnd;
    this.chips = makePool(new THREE.TetrahedronGeometry(0.06), CHIP_CAP, scene);
    this.cases = makePool(caseShape(), CASE_CAP, scene, { vertexColors: true });
    // what is wet or burning: too small for the ink, which would only make it black, so it leaves no depth for the ink to find
    this.wet = makePool(new THREE.OctahedronGeometry(0.06, 1), WET_CAP, scene, { depthWrite: false });
    this.wet.mesh.renderOrder = 3;
    for (const pool of [this.chips, this.cases, this.wet]) pool.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(pool.cap * 3), 3);
    this.parts = [];
    this.bells = [];
    this.jets = [];
    this.onStain = null; // (x, y, z, size, ichor): a heavy drop has landed (view.js)
  }

  /** one chip into the pool, the oldest going if it is full */
  put(pool, it) {
    if (pool.items.length < pool.cap) pool.items.push(it);
    else {
      pool.items[pool.next] = it;
      pool.next = (pool.next + 1) % pool.cap;
    }
  }

  /** chips where a shot stopped, by the family of what it hit */
  burst(family, x, y, z, k = 1) {
    const B = SURFACE_BURST[family] ?? SURFACE_BURST.stone,
      r = this.rnd;
    for (let i = 0, n = Math.round(B.n * k); i < n; i++) {
      this.put(this.chips, {
        x,
        y,
        z,
        vx: (r() - 0.5) * B.speed,
        vy: (r() * 0.7 + 0.25) * B.speed,
        vz: (r() - 0.5) * B.speed,
        g: B.gravity,
        life: B.life * (0.7 + 0.6 * r()),
        size: B.size * (0.7 + 0.6 * r()),
        color: B.colors[Math.floor(r() * B.colors.length) % B.colors.length],
        ax: r() * 6,
        ay: r() * 6,
        ground: null,
      });
    }
  }

  /** what a shot takes off a body at (x, y, z), going the way the shot went (dx, dy, dz): `n` streaks, wet ones or sparks */
  spurt(x, y, z, dx, dy, dz, colors, n, spark = false) {
    const r = this.rnd,
      [lo, hi] = WOUND.speed;
    for (let i = 0; i < n; i++) {
      const back = spark ? r() < 0.8 : r() < WOUND.back,
        v = (lo + (hi - lo) * r()) * (back ? -0.7 : 1) * (spark ? 1.3 : 1),
        wide = spark ? 5 : 2.6;
      this.put(this.wet, {
        x,
        y,
        z,
        vx: dx * v + (r() - 0.5) * wide,
        vy: dy * v + (r() - 0.25) * wide,
        vz: dz * v + (r() - 0.5) * wide,
        g: spark ? 9 : 12,
        life: spark ? 0.16 + 0.2 * r() : 0.35 + 0.5 * r(),
        size: (spark ? 0.34 : 0.55) + (spark ? 0.25 : 0.75) * r() * r(),
        color: colors[Math.floor(r() * colors.length) % colors.length],
        ax: 0,
        ay: r() * 6,
        streak: spark ? 0.42 : 0.24, // drawn out along its flight, by so much for each m/s
        ground: null,
      });
    }
  }

  /** one drop of it; `heavy` = it leaves a mark where it lands; `rope` = one of a strand: thin and long, so that they hang together */
  drop(x, y, z, vx, vy, vz, size, life, color, heavy = false, ichor = false, rope = false) {
    const it = {
      x,
      y,
      z,
      vx,
      vy,
      vz,
      g: 11.5,
      life,
      size,
      color,
      ax: 0,
      ay: this.rnd() * 6,
      streak: heavy ? 0.13 : 0.26,
      ground: null,
      wall: true,
      heavy,
      ichor,
    };
    if (rope) Object.assign(it, { streak: 0.62, thin: 0.5 });
    this.put(this.wet, it);
  }

  /**
   * THE SPRAY of one blow (feel.js SPRAY) at p, going the way (dx, dy, dz) the blow went; `S0` = how much of each (sprayOf), `deep` = metres through the body to
   * its far side, where most of it comes out
   */
  gush(p, dx, dy, dz, colors, S0, deep = 0.5, ichor = false) {
    const r = this.rnd,
      [lo, hi] = SPRAY.speed,
      v0 = lo + (hi - lo) * S0.k,
      pick = () => colors[Math.floor(r() * colors.length) % colors.length],
      way = (wide, up = 0.12) => {
        const x = dx + (r() - 0.5) * wide,
          y = dy + up + (r() - 0.4) * wide,
          z = dz + (r() - 0.5) * wide,
          l = Math.hypot(x, y, z) || 1;
        return [x / l, y / l, z / l];
      },
      [fx, fy, fz] = [p.x + dx * deep, p.y + dy * deep, p.z + dz * deep],
      flat = Math.hypot(dx, dz) || 1,
      // up and out to the sides of the shot, in the plane across it, a little of it toward whoever fired
      across = () => {
        const s = (r() - 0.5) * 2.1,
          t = (r() - 0.7) * 0.5,
          l = Math.hypot(s, 1, t);
        return [((-dz / flat) * s + dx * t) / l, 1 / l, ((dx / flat) * s + dz * t) / l];
      },
      [r0, r1] = SPRAY.rise,
      up = () => (r0 + (r1 - r0) * r()) * (0.75 + 0.35 * S0.k);
    for (let s = 0; s < S0.strands; s++) {
      const crown = s % 2 === 0,
        [a, b, c] = crown ? across() : way(0.75, 0.2),
        v = crown ? up() * 1.25 : v0 * (0.7 + 0.5 * r()),
        col = pick(),
        [x, y, z] = crown ? [p.x, p.y, p.z] : [fx, fy, fz];
      for (let k = 0; k < SPRAY.beads; k++) {
        const u = k / (SPRAY.beads - 1),
          q = v * (0.3 + 0.7 * u);
        this.drop(x, y, z, a * q, b * q, c * q, 0.6 + 0.65 * u, 0.7 + 0.5 * r(), col, k === SPRAY.beads - 1, ichor, k < SPRAY.beads - 1);
      }
    }
    for (let i = 0; i < S0.drops; i++) {
      if (r() < SPRAY.crown) {
        const [a, b, c] = across(),
          v = up() * (0.5 + 0.6 * r());
        this.drop(p.x, p.y, p.z, a * v, b * v, c * v, 0.5 + 0.95 * r() * r(), 0.45 + 0.6 * r(), pick());
        continue;
      }
      const back = r() < WOUND.back,
        [a, b, c] = way(back ? 1.5 : 1.15),
        v = v0 * (0.35 + 0.9 * r()) * (back ? -0.6 : 1);
      if (back) this.drop(p.x, p.y, p.z, a * v, Math.abs(b * v) * 0.7, c * v, 0.35 + 0.5 * r(), 0.35 + 0.4 * r(), pick());
      else this.drop(fx, fy, fz, a * v, b * v, c * v, 0.35 + 0.75 * r() * r(), 0.4 + 0.6 * r(), pick());
    }
    for (let i = 0; i < S0.gouts; i++) {
      const [a, b, c] = way(0.9, 0.3),
        v = v0 * (0.35 + 0.45 * r());
      this.drop(fx, fy, fz, a * v, b * v + 0.8, c * v, 1.2 + 1.1 * r(), 1.6, colors[i % 2], true, ichor);
    }
  }

  /** a body that has been opened: `at(p, d, t)` puts the place into p and the way it jets into d, or says false when there is nothing left to jet from */
  jet(at, colors, ichor = false) {
    this.jets.push({ at, colors, ichor, t: 0 });
    if (this.jets.length > 8) this.jets.shift();
  }
  stepJets(dt) {
    const J = SPRAY.jet,
      r = this.rnd;
    this.jets = this.jets.filter((j) => {
      j.t += dt;
      const k = jetAt(j.t);
      if (k < 0 || !j.at(P, V, j.t)) return false;
      const v = J.speed * (0.45 + 0.55 * k);
      for (let i = Math.round(J.per * k * Math.min(2, dt * 60)); i > 0; i--) {
        const s = v * (0.7 + 0.4 * r()),
          heavy = r() < 0.16;
        this.drop(
          ...[P.x, P.y, P.z],
          ...[V.x * s + (r() - 0.5) * 1.5, V.y * s + (r() - 0.5) * 0.9, V.z * s + (r() - 0.5) * 1.5],
          heavy ? 1.25 + 0.6 * r() : 0.5 + 0.6 * r(),
          1.1,
          j.colors[i % j.colors.length],
          heavy,
          j.ichor,
        );
      }
      return true;
    });
  }

  /** an ember a burning thing leaves behind it */
  ember(p, vx, vy, vz) {
    const r = this.rnd;
    this.put(this.wet, {
      x: p.x + (r() - 0.5) * 0.08,
      y: p.y + (r() - 0.5) * 0.08,
      z: p.z + (r() - 0.5) * 0.08,
      vx: vx + (r() - 0.5) * 1.4,
      vy: vy + (r() - 0.3) * 1.2,
      vz: vz + (r() - 0.5) * 1.4,
      g: 4,
      life: 0.18 + 0.4 * r(),
      size: 0.28 + 0.34 * r(),
      color: EMBERS[Math.floor(r() * EMBERS.length) % EMBERS.length],
      ax: 0,
      ay: 0,
      streak: 0.3,
      ground: null,
    });
  }

  /** a spray of wet chips from a burst body */
  spray(x, y, z, color, n = 26) {
    const r = this.rnd;
    for (let i = 0; i < n; i++) {
      this.put(this.wet, {
        streak: 0.16,
        x: x + (r() - 0.5) * 0.3,
        y: y + r() * 0.6,
        z: z + (r() - 0.5) * 0.3,
        vx: (r() - 0.5) * 6,
        vy: r() * 4.5 + 0.5,
        vz: (r() - 0.5) * 6,
        g: 13,
        life: 0.5 + r() * 0.5,
        size: 0.5 + r() * 1.1,
        color,
        ax: r() * 6,
        ay: r() * 6,
        ground: null,
      });
    }
  }

  /** a bird was here: a puff of white and grey that hangs in the air and rocks down, and a little red */
  feathers(x, y, z) {
    const r = this.rnd;
    this.spray(x, y - 0.2, z, 0x8a1420, 9);
    for (let i = 0; i < 26; i++)
      this.put(this.chips, {
        x: x + (r() - 0.5) * 0.3,
        y: y + (r() - 0.5) * 0.3,
        z: z + (r() - 0.5) * 0.3,
        vx: (r() - 0.5) * 3.4,
        vy: r() * 1.8,
        vz: (r() - 0.5) * 3.4,
        g: 1.1,
        life: 1.6 + 1.6 * r(),
        size: 0.8 + 0.9 * r(),
        color: [0xf2ede6, 0xf2ede6, 0xd8d4d2, 0x8b93a4][Math.floor(r() * 4) % 4],
        ax: r() * 6,
        ay: r() * 6,
        ground: null,
      });
  }

  /** a spent case thrown out to the right of the view; (rx, rz) is the view's right, (vx, vz) the shooter's own speed */
  casing(kind, x, y, z, rx, rz, vx, vz, up = 1.5) {
    const C0 = CASINGS[kind];
    if (!C0) return;
    const r = this.rnd;
    this.put(this.cases, {
      x,
      y,
      z,
      vx: vx * 0.7 + rx * C0.speed * (0.8 + 0.4 * r()) + (r() - 0.5) * 0.5,
      vy: up + r() * (up > 0 ? 1.1 : 0),
      vz: vz * 0.7 + rz * C0.speed * (0.8 + 0.4 * r()) + (r() - 0.5) * 0.5,
      g: 11,
      life: C0.life,
      sx: C0.size[0],
      sy: C0.size[1],
      sz: C0.size[2],
      color: C0.color,
      ax: r() * 6,
      ay: r() * 6,
      bounced: 0,
      ground: null,
    });
  }

  /**
   * a body bursts: the rig's meshes fly apart from where they stand now. (dx, dz) is the blow's direction. The meshes are new objects over the rig's
   * own geometry and
   * materials, so the ink and the paint are the creature's own.
   */
  burstBody(rig, x, y, z, dx, dz) {
    const meshes = [];
    rig.updateWorldMatrix(true, true);
    rig.traverse((o) => {
      if (o.isMesh && o.visible) meshes.push(o);
    });
    meshes.sort((a, b) => (b.geometry.boundingSphere?.radius ?? 0) - (a.geometry.boundingSphere?.radius ?? 0));
    const r = this.rnd;
    for (const o of meshes.slice(0, GIBS.maxParts)) {
      const m = new THREE.Mesh(o.geometry, o.material);
      o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
      m.frustumCulled = false;
      this.scene.add(m);
      const up = m.position.y - y,
        sp = GIBS.speed * (0.5 + r());
      this.parts.push({
        m,
        vx: dx * sp * 0.8 + (m.position.x - x) * 2 + (r() - 0.5) * 2.5,
        vy: 1.5 + r() * 3 + up * 0.8,
        vz: dz * sp * 0.8 + (m.position.z - z) * 2 + (r() - 0.5) * 2.5,
        wx: (r() - 0.5) * 14,
        wy: (r() - 0.5) * 14,
        wz: (r() - 0.5) * 14,
        life: GIBS.life[0] + r() * (GIBS.life[1] - GIBS.life[0]),
        k: m.scale.x,
        rest: false,
        ground: null,
      });
    }
    while (this.parts.length > GIBS.cap) this.scene.remove(this.parts.shift().m);
  }

  /**
   * the bell of a dead ringer comes off (joint `o`, mouth radius `r`): thrown along (dx, dz), it lands on the beat of its own sound (BELL_DROP), hops
   * twice and lies there. Drawn from the rig's own geometry; returns the piece, so a raised body can take it back
   */
  dropBell(w, o, r, dx, dz) {
    const g = new THREE.Group(),
      turn = new THREE.Quaternion();
    o.updateWorldMatrix(true, false);
    o.matrixWorld.decompose(g.position, turn, P);
    g.quaternion.copy(turn);
    for (const c of o.children)
      if (c.isMesh && c.visible && !c.material.transparent && c.name !== 'clapper' && !c.material.isMeshBasicMaterial) {
        const m = new THREE.Mesh(c.geometry, c.material);
        m.position.copy(c.position);
        m.quaternion.copy(c.quaternion);
        m.scale.copy(c.scale);
        g.add(m);
      }
    this.scene.add(g);
    const spawn = spawnGround(w, g.position.x, g.position.z),
      T = BELL_DROP.land,
      sp = 1.1 + this.rnd() * 0.9,
      a = Math.atan2(dx, dz) + (this.rnd() - 0.5) * 1.4,
      b = { g, r: r * 0.8, t: 0, y0: g.position.y, from: turn, to: new THREE.Quaternion(), vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, spawn, rest: false };
    b.to.setFromEuler(new THREE.Euler(Math.PI / 2 + 0.12, this.rnd() * 6.28, 0, 'YXZ')); // on its side, the mouth a little down
    b.up = T;
    this.bells.push(b);
    while (this.bells.length > BELL_DROP.cap) this.scene.remove(this.bells.shift().g);
    return b;
  }
  takeBell(b) {
    const i = this.bells.indexOf(b);
    if (i >= 0) this.bells.splice(i, 1);
    this.scene.remove(b.g);
  }
  stepBells(w, dt) {
    const G = 13,
      [h1, h2] = BELL_DROP.hops,
      T = BELL_DROP.land,
      end = T + h1 + h2,
      S0 = w.map.cell;
    for (const b of this.bells) {
      if (b.rest) continue;
      b.t = Math.min(end, b.t + dt);
      const q = b.g.position,
        drag = b.t < T ? 1 : 0.4,
        nx = q.x + b.vx * drag * dt,
        nz = q.z + b.vz * drag * dt;
      if (cellSolid(w, Math.floor(nx / S0), Math.floor(nz / S0))) b.vx = b.vz = 0;
      else {
        q.x = nx;
        q.z = nz;
      }
      const floor = debrisFloor(w, q.x, q.z, b.spawn) + b.r;
      // the first flight is a parabola from where it hung to the floor in exactly T; each hop is one of its own length
      if (b.t < T) q.y = b.y0 + (floor - b.y0) * (b.t / T) + (G / 2) * b.t * (T - b.t);
      else {
        const u = b.t - T,
          s = u < h1 ? u : u - h1,
          L = u < h1 ? h1 : h2;
        q.y = floor + Math.max(0, (G / 2) * s * (L - s));
      }
      b.g.quaternion.slerpQuaternions(b.from, b.to, Math.min(1, b.t / (T + h1)));
      if (b.t >= end) b.rest = true;
    }
  }

  stepPool(pool, w, dt, drawSize) {
    const items = pool.items;
    let n = 0;
    for (let i = items.length - 1; i >= 0; i--) {
      const q = items[i];
      q.life -= dt;
      if (q.life <= 0) {
        items[i] = items[items.length - 1];
        items.pop();
        continue;
      }
      if (!q.still) {
        q.vy -= q.g * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        q.ax += dt * 11;
        q.ay += dt * 8;
        q.ground ??= spawnGround(w, q.x, q.z);
        if (q.wall && cellSolid(w, Math.floor(q.x / w.map.cell), Math.floor(q.z / w.map.cell))) {
          // against a wall: the heavy ones stick to it
          if (q.heavy) this.stain(q);
          q.life = 0;
          continue;
        }
        const floor = debrisFloor(w, q.x, q.z, q.ground);
        if (q.y <= floor + 0.015) {
          if (q.heavy) this.stain({ ...q, y: floor });
          if (q.heavy) q.life = Math.min(q.life, 0.12); // (the mark is there now)
          q.y = floor + 0.015;
          if (q.bounced != null && q.bounced < 2 && q.vy < -1) {
            q.bounced++;
            q.vy *= -0.32;
            q.vx *= 0.55;
            q.vz *= 0.55;
          } else q.still = true;
        }
      }
    }
    pool.next = Math.min(pool.next, Math.max(0, items.length - 1));
    for (const q of items) {
      P.set(q.x, q.y, q.z);
      drawSize(q, S);
      if (q.streak && !q.still) {
        V.set(q.vx, q.vy, q.vz);
        const v = V.length() || 1;
        Q.setFromUnitVectors(UP, V.divideScalar(v));
        S.set(S.x * (q.thin ?? 0.75), S.y * (0.75 + q.streak * v), S.z * (q.thin ?? 0.75));
      } else {
        if (q.streak) S.z *= 0.2; // (a drop that has landed lies flat)
        E.set(q.still ? 1.57 : q.ax, q.ay, 0);
        Q.setFromEuler(E);
      }
      M.compose(P, Q, S);
      pool.mesh.setMatrixAt(n, M);
      pool.mesh.setColorAt(n, C.setHex(q.color));
      n++;
    }
    pool.mesh.count = n;
    pool.mesh.instanceMatrix.needsUpdate = true;
    if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
  }

  stain(q) {
    if (this.stains++ < SPRAY.marks) this.onStain?.(q.x, q.y, q.z, q.size, q.ichor);
  }

  update(w, dt) {
    this.stains = 0;
    this.stepJets(dt);
    this.stepBells(w, dt);
    this.stepPool(this.chips, w, dt, (q, s) => s.setScalar(q.size * Math.min(1, q.life * 6)));
    this.stepPool(this.cases, w, dt, (q, s) => s.set(q.sx, q.sy, q.sz));
    this.stepPool(this.wet, w, dt, (q, s) => s.setScalar(q.size * Math.min(1, q.life * 6)));
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.m);
        this.parts.splice(i, 1);
        continue;
      }
      if (p.life < 0.6) p.m.scale.setScalar(p.k * (p.life / 0.6));
      if (p.rest) continue;
      p.vy -= 13 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      p.m.rotation.x += p.wx * dt;
      p.m.rotation.y += p.wy * dt;
      p.m.rotation.z += p.wz * dt;
      p.ground ??= spawnGround(w, p.m.position.x, p.m.position.z);
      const floor = debrisFloor(w, p.m.position.x, p.m.position.z, p.ground);
      if (p.m.position.y <= floor + 0.05) {
        p.m.position.y = floor + 0.05;
        if (p.vy < -2) {
          p.vy *= -0.28;
          p.vx *= 0.5;
          p.vz *= 0.5;
          p.wx *= 0.4;
          p.wy *= 0.4;
          p.wz *= 0.4;
        } else p.rest = true;
      }
    }
  }

  dispose() {
    for (const pool of [this.chips, this.cases, this.wet]) {
      this.scene.remove(pool.mesh);
      pool.mesh.geometry.dispose();
      pool.mesh.material.dispose();
      pool.mesh.dispose();
    }
    // (drawn from the creatures' own shapes, which may have gone before them)
    for (const o of [...this.parts.map((p) => p.m), ...this.bells.map((b) => b.g)]) {
      this.scene.remove(o);
      freeTree(o, { whole: true });
    }
    this.jets.length = 0;
    this.parts.length = 0;
    this.bells.length = 0;
  }
}
