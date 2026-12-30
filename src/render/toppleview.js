// WHOLE ROWS GOING OVER, DRAWN (engine/topple.js says when, which way and on whom): the archive's stacks lean and fall as they were built and lit, their boards
// and ledgers burst where they land, and the paper comes down for a while after them; the bonded casks roll down the store, each by itself, and break at the far
// wall. Everything is placed from the simulation's times, so a loaded save finds a row half way down. Render only.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { TOPPLE, groundOf, leanOf, rowState, rowsOf } from '../engine/topple.js';
import { floorAt } from '../engine/terrain.js';
import { HEAP } from './props_customs.js';
import { LEFT, caseAt, casesOf } from './luggagehill.js';
import { WORKS } from './quayworks.js';

/** the sheets in the air: how many at most, how many one stack lets go, and how long one lies (seconds) */
export const PAPERS = Object.freeze({ most: 260, stack: 16, lie: 14 });
const UP = new THREE.Vector3(0, 1, 0),
  M = new THREE.Matrix4(),
  T = new THREE.Matrix4(),
  P = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  ONE = new THREE.Vector3(1, 1, 1);

export class ToppleView {
  constructor(scene, map, { smash, marks, impacts, rnd, dust }) {
    Object.assign(this, { map, smash, marks, impacts, rnd, dust });
    this.rows = rowsOf(map).map((r) => ({ r, off: false, down: false }));
    this.sheets = [];
    this.bursting = []; // stacks that are down and have not come apart yet: one bursts each frame, along the row
    this.first = true;
    this.racks = !!WORKS[map.id]?.racks; // (iron and glass, not boards)
    if (!this.rows.some((q) => q.r.kind !== 'casks')) return;
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.21, 0.3),
      new THREE.MeshLambertMaterial({ color: 0xf0e6c8, side: THREE.DoubleSide }),
      PAPERS.most,
    );
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.userData.dressing = true;
    scene.add(this.mesh);
  }
  ids(r) {
    if (r.kind === 'cases') return casesOf(this.map, r).map((c) => c.id);
    return r.kind === 'stack' ? r.props : r.props.flatMap((i) => [i, ...HEAP.at.map((_, n) => `cask:${i}:${n}`)]);
  }
  update(w, dt, alpha = 0, wild = 1) {
    const quiet = this.first;
    this.first = false;
    for (const q of this.rows) {
      const { r } = q,
        f = q.down ? null : rowState(w, r.id);
      if (!f) continue;
      if (!q.off) {
        q.off = true;
        for (const id of this.ids(r)) this.marks.gone.add(id);
        this.marks.holes.drop((o) => this.marks.gone.has(o.prop));
        if (r.kind === 'casks')
          for (const i of r.props)
            this.smash.throw(w, { i, kind: 'rope', x: this.map.props[i].x, y: r.y + 1, z: this.map.props[i].z, dx: 0, dz: 0, how: 'shot' }, 1);
      }
      const t = ((f.down ?? w.tick) - f.at + (f.down == null ? alpha : 0)) * TICK;
      if (r.kind === 'stack') this.lean(w, r, f, t);
      else if (r.kind === 'cases') for (const c of casesOf(this.map, r)) this.smash.carry(c.id, caseAt(r, c, t, M));
      else this.roll(w, r, f, t);
      if (f.down == null) continue;
      q.down = true;
      if (r.kind !== 'casks') this.bursting.push({ r, f, left: r.kind === 'stack' ? [...r.props] : [...casesOf(this.map, r)] });
      if (quiet) {
        while (this.bursting.length) this.burst(w, 0);
        this.smash.settle(w);
      }
    }
    this.burst(w, wild);
    this.flutter(w, dt);
  }
  lean(w, r, f, t) {
    const way = r.ways[f.dir],
      a = Math.min(leanOf(t), way.room < TOPPLE.tall ? Math.asin(way.room / TOPPLE.tall) : Math.PI / 2),
      d = P.set(r.n[0] * f.dir, 0, r.n[1] * f.dir),
      px = r.x + (d.x * TOPPLE.deep) / 2,
      pz = r.z + (d.z * TOPPLE.deep) / 2;
    Q.setFromAxisAngle(d.clone().cross(UP).negate(), a);
    M.compose(P.set(px, r.y, pz), Q, ONE).multiply(T.makeTranslation(-px, -r.y, -pz));
    for (const i of r.props) this.smash.carry(i, M);
  }
  burst(w, wild) {
    const b = this.bursting[0];
    if (!b) return;
    if (b.r.kind === 'stack') this.spill(w, b.r, b.f, b.left.shift(), wild);
    else for (const c of b.left.splice(0, 6)) this.open(w, b.r, c, wild);
    if (!b.left.length) this.bursting.shift();
  }
  /** a stack is down: its boards and its ledgers fly on the way it fell, and the loose sheets go up */
  spill(w, r, f, i, wild) {
    const far = Math.min(TOPPLE.tall, r.ways[f.dir].room),
      dx = r.n[0] * f.dir,
      dz = r.n[1] * f.dir,
      p = this.map.props[i];
    this.smash.throw(w, { i, kind: 'stack', x: p.x + dx * far * 0.4, y: r.y + 0.4, z: p.z + dz * far * 0.4, dx: dx * 0.5, dz: dz * 0.5, how: 'blow' }, 1);
    for (let k = 0; k < PAPERS.stack * wild; k++)
      this.sheet(p.x + dx * far * this.rnd(), r.y + 0.3, p.z + dz * far * this.rnd() + (this.rnd() - 0.5) * 1.6, dx, dz);
  }
  /** a case is down: it springs open, and what was in it goes up */
  open(w, r, c, wild) {
    if (c.s % LEFT === 0) return;
    const at = P.set(c.at[0], c.at[1] + c.h / 2, c.at[2]).applyMatrix4(caseAt(r, c, TOPPLE.secs, M)),
      [x, y, z] = [at.x, at.y, at.z],
      dx = Math.sign(x - r.x) * Math.abs(r.n[0]),
      dz = Math.sign(z - r.z) * Math.abs(r.n[1]);
    this.smash.throw(w, { i: c.id, kind: 'rope', x, y, z, dx: dx * 0.4, dz: dz * 0.4, how: 'blow' }, 1);
    for (let k = 0; k < 2 * wild; k++) this.sheet(x, y + 0.2, z, dx, dz);
  }
  sheet(x, y, z, dx, dz) {
    if (this.sheets.length >= PAPERS.most) this.sheets.shift();
    const r = this.rnd;
    this.sheets.push({
      p: new THREE.Vector3(x, y, z),
      v: new THREE.Vector3(dx * 1.6 * r() + (r() - 0.5) * 2.4, 2.2 + 3.6 * r(), dz * 1.6 * r() + (r() - 0.5) * 2.4),
      a: r() * 6.28,
      s: r() * 6.28,
      w: 2.4 + 2.2 * r(),
      lie: PAPERS.lie * (0.6 + 0.6 * r()),
      down: false,
    });
  }
  flutter(w, dt) {
    if (!this.mesh || (!this.sheets.length && !this.mesh.count)) return;
    const t = Math.min(dt, 0.05);
    for (let k = this.sheets.length - 1; k >= 0; k--) {
      const s = this.sheets[k];
      if (s.down) {
        s.lie -= t;
        if (s.lie <= 0) this.sheets.splice(k, 1);
        continue;
      }
      // up fast, then paper: it cannot fall quicker than the air lets it, and it slides from side to side
      s.s += s.w * t;
      s.v.y = Math.max(-0.75 - 0.35 * Math.sin(s.s * 2), s.v.y - 9 * t);
      s.v.x *= 1 - 1.6 * t;
      s.v.z *= 1 - 1.6 * t;
      const slide = s.v.y < 0 ? 0.9 * Math.cos(s.s) : 0;
      s.p.x += (s.v.x + slide * Math.cos(s.a)) * t;
      s.p.z += (s.v.z - slide * Math.sin(s.a)) * t;
      s.p.y += s.v.y * t;
      const S = this.map.cell,
        cx = Math.floor(s.p.x / S),
        cz = Math.floor(s.p.z / S);
      if (this.map.kind(cx, cz) === 'wall') {
        s.p.x -= s.v.x * t * 2;
        s.p.z -= s.v.z * t * 2;
        s.v.x *= -0.3;
        s.v.z *= -0.3;
      }
      const top = this.map.ceilingAt(cx, cz) - 0.1,
        low = floorAt(w, s.p.x, s.p.z) + 0.025 + 0.001 * (k % 9);
      if (s.p.y > top) {
        s.p.y = top;
        s.v.y = 0;
      }
      if (s.p.y < low) {
        s.p.y = low;
        s.down = true;
      }
    }
    this.sheets.forEach((s, k) => {
      const tilt = s.down ? 0 : 0.55 * Math.sin(s.s);
      Q.setFromAxisAngle(UP, s.a);
      Q.multiply(Q2.setFromAxisAngle(P.set(0, 0, 1), tilt)).multiply(
        Q2.setFromAxisAngle(P.set(1, 0, 0), -Math.PI / 2 + (s.down ? 0 : 0.3 * Math.cos(s.s * 1.3))),
      );
      this.mesh.setMatrixAt(k, M.compose(s.p, Q, P.setScalar(s.down ? Math.min(1, s.lie / 0.7) : 1)));
    });
    this.mesh.count = this.sheets.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** each cask by itself: the front one leads, the one behind it follows, the top one drops off them and bounces along */
  roll(w, r, f, t) {
    const lane = r.ways[f.dir].lane,
      k = Math.min(lane.length - 1, t / TICK),
      a = lane[Math.floor(k)],
      d = a + (lane[Math.min(lane.length - 1, Math.floor(k) + 1)] - a) * (k % 1),
      end = lane.at(-1),
      dx = r.n[0] * f.dir,
      dz = r.n[1] * f.dir;
    r.props.forEach((i, m) => {
      const p = this.map.props[i];
      HEAP.at.forEach(([off, up], n) => {
        const id = `cask:${i}:${n}`,
          // its place in the heap, along the way it goes
          side = off * f.dir * (Math.sin((p.yaw ?? 0) + (r.n[0] ? 0 : Math.PI / 2)) >= 0 ? 1 : -1),
          pace = [0.93, 1, 0.965][side > 0.1 ? 1 : side < -0.1 ? 0 : 2],
          s = Math.min(end - (side > 0.1 ? 0 : side < -0.1 ? 0.35 : 0.1), d * pace),
          drop = n === 2 ? Math.max(0, up - HEAP.r - 8 * t * t) : 0,
          hop = n === 2 && !drop ? 0.3 * Math.abs(Math.sin((t - 0.32) * 7)) * Math.exp(-(t - 0.32) * 1.8) : 0.05 * Math.abs(Math.sin(s * 2.1 + m + n)),
          y = Math.min(up, HEAP.r) + drop + (t > 0 ? hop : 0),
          yaw = 0.05 * Math.sin(s * 0.7 + m * 2 + n * 3) * Math.min(1, s / 2),
          x0 = p.x + (r.n[0] ? 1 : 0) * dx * side,
          z0 = p.z + (r.n[1] ? 1 : 0) * dz * side,
          // (down a street of steps it rolls as down a slope)
          low = [-1, 0, 1].reduce((sum, o) => sum + groundOf(this.map, x0 + dx * Math.max(0, s + o), z0 + dz * Math.max(0, s + o)), 0) / 3;
        // (turned about its own axis, which lies along the row)
        Q.setFromAxisAngle(P.set(dx, 0, dz).cross(UP).negate(), s / HEAP.r).premultiply(Q2.setFromAxisAngle(UP, yaw));
        M.compose(P.set(x0 + dx * s, low + y, z0 + dz * s), Q, ONE).multiply(T.makeTranslation(-x0, -r.y - up, -z0));
        this.smash.carry(id, M);
        if (f.down != null)
          this.smash.throw(w, { i: id, kind: 'cask', x: x0 + dx * s, y: low + 0.5, z: z0 + dz * s, dx: -dx * 0.8, dz: -dz * 0.8, how: 'shot' }, 1);
      });
    });
  }
  event(e) {
    const casks = e.kind === 'casks';
    if (e.type === 'hung_cut') this.impacts.burst(casks || e.kind === 'cases' ? 'soft' : 'wood', e.x, e.y + (casks ? 0.4 : 1.6), e.z, casks ? 2 : 4);
    if (e.type !== 'hung_land') return;
    this.impacts.burst(this.racks ? 'metal' : 'wood', e.x, e.y + 0.6, e.z, 9);
    if (casks) this.impacts.burst('water', e.x, e.y + 0.5, e.z, 7);
    else for (const s of [-2, 0, 2]) this.impacts.burst('soft', e.x + s * 0.5, e.y + 0.4, e.z + s, 7);
    this.dust?.(e.x, e.z);
  }
}
