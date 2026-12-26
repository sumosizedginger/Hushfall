// A PROP COMES APART INTO WHAT IT WAS BUILT FROM. A crate is some sixty boards, battens and corner irons, all of them inside the level's few merged meshes
// (merge.js notes where each one lies). When the simulation breaks it (smash.js), those same boards are thrown: their corners are moved in the merged mesh
// itself, so a yard full of wreckage is not one draw call more, and the wreckage stays where it fell. A prop that is only hurt sheds a few of them.
// THE YARD CLEARS ITSELF (2026-12-23: the wreckage carpeted it): a few boards of each thing stay where they fell, the splinters are gone in some seconds.
// Render only: where a board lands changes nothing in the simulation.
import * as THREE from 'three';
import { PROPS, SMASH } from '../engine/defs.js';
import { cellSolid } from '../engine/simcore.js';
import { floorAt } from '../engine/terrain.js';
import { standing } from '../engine/smash.js';
import { ROWED } from '../engine/topple.js';
import { crumbleId } from './crumble.js';

/** how many pieces of a thing stay for good, and how long the others lie before they go (seconds: at least, and up to so much more) */
export const WRECK = Object.freeze({
  stay: 5,
  stack: 4,
  cask: 2,
  rope: 0,
  wall: 16,
  cargo: 14,
  roof: 12,
  pane: 1,
  picture: 3,
  mural: 4,
  coat: 2,
  bunting: 2,
  panel: 3,
  lie: 2.5,
  more: 4,
  go: 0.7,
});

const G = 15,
  UP = new THREE.Vector3(0, 1, 0),
  v = new THREE.Vector3(),
  w3 = new THREE.Vector3(),
  q = new THREE.Quaternion();

/** the corners `ids` of a merged mesh as one stiff piece: its middle, its corners about it, and the box it fills (three axes, thinnest first) */
function piece(mesh, ids) {
  const P = mesh.geometry.attributes.position,
    N = mesh.geometry.attributes.normal,
    c = new THREE.Vector3(),
    lo = new THREE.Vector3(Infinity, Infinity, Infinity),
    hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const i of ids) {
    v.fromBufferAttribute(P, i);
    lo.min(v);
    hi.max(v);
  }
  c.addVectors(lo, hi).multiplyScalar(0.5);
  const at = new Float32Array(ids.length * 3),
    nor = new Float32Array(ids.length * 3);
  let big = 0;
  const thin = new THREE.Vector3(0, 1, 0);
  ids.forEach((i, k) => {
    v.fromBufferAttribute(P, i)
      .sub(c)
      .toArray(at, k * 3);
    v.fromBufferAttribute(N, i).toArray(nor, k * 3);
  });
  for (let k = 0; k + 2 < ids.length; k += 3) {
    v.fromArray(at, k * 3 + 3).sub(w3.fromArray(at, k * 3));
    const e = new THREE.Vector3().fromArray(at, k * 3 + 6).sub(w3);
    v.cross(e);
    if (v.lengthSq() > big) {
      big = v.lengthSq();
      thin.copy(v).normalize();
    }
  }
  const reach = (d) => {
    let m = 0;
    for (let k = 0; k < at.length; k += 3) m = Math.max(m, Math.abs(at[k] * d.x + at[k + 1] * d.y + at[k + 2] * d.z));
    return m;
  };
  // the thinnest way through it: across its largest face, or along one of the three axes (a hoop)
  let n = thin,
    h0 = reach(thin);
  for (const d of [new THREE.Vector3(1, 0, 0), UP.clone(), new THREE.Vector3(0, 0, 1)])
    if (reach(d) < h0 - 1e-3) {
      n = d;
      h0 = reach(d);
    }
  // the longest way that lies across it
  const s = new THREE.Vector3(Math.abs(n.x) < 0.7 ? 1 : 0, Math.abs(n.x) < 0.7 ? 0 : 1, 0).cross(n).normalize(),
    r = s.clone().cross(n);
  let t = s,
    h1 = 0;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 12,
      d = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(r, Math.sin(a)),
      m = reach(d);
    if (m > h1) {
      h1 = m;
      t = d;
    }
  }
  const u = t.clone().cross(n);
  return { mesh, ids, at, nor, home: c.clone(), c, q: new THREE.Quaternion(), axes: [n, t, u], half: [h0, h1, reach(u)], state: 0 };
}

/** the pieces of prop `i`: one for each board; what is a closed box or a round body is cut into its sides or its staves */
export function piecesOf(meshes, i) {
  const out = [];
  for (const mesh of meshes)
    for (const part of mesh.userData.parts ?? []) {
      if (part.prop !== i || mesh.material.isShaderMaterial) continue; // (a lamp's halo is no board)
      const ids = Array.from({ length: part.count }, (_, k) => part.start + k);
      if (part.shards) {
        for (let k = 0; k < ids.length; k += 3) out.push(piece(mesh, ids.slice(k, k + 3)));
        continue;
      }
      const whole = piece(mesh, ids);
      if (part.solid || whole.half[0] < 0.14) {
        out.push(whole);
        continue;
      }
      const cut = new Map(),
        few = part.count <= 36;
      for (let k = 0; k < ids.length; k += 3) {
        const o = k * 3;
        let key;
        if (few) key = [0, 1, 2].map((a) => Math.round(whole.nor[o + a])).join();
        else {
          const x = (whole.at[o] + whole.at[o + 3] + whole.at[o + 6]) / 3,
            z = (whole.at[o + 2] + whole.at[o + 5] + whole.at[o + 8]) / 3;
          key = Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 1) * 12 + 0.02) % 12;
        }
        if (!cut.has(key)) cut.set(key, []);
        cut.get(key).push(ids[k], ids[k + 1], ids[k + 2]);
      }
      for (const list of cut.values()) out.push(piece(mesh, list));
    }
  return out;
}

export class SmashFx {
  /** `lvl` the built level, `water` the height of the sea (boards float) */
  constructor(lvl, water, rnd) {
    this.meshes = [];
    lvl.group.traverse((o) => o.isMesh && o.userData.parts && this.meshes.push(o));
    this.swing = lvl.swing;
    this.water = water;
    this.rnd = rnd;
    this.props = new Map();
    this.moved = new Map(); // what is carried whole: { its runs of corners, as they were built }
    this.flying = [];
    this.going = [];
    this.walls = (lvl.crumbles ?? []).map((c) => ({ ...c, down: false }));
    this.gaps = new Set(); // the cells of the walls that are down
    this.onFall = null; // (the view's dust)
    this.rest = []; // what lies on the ground and gives way to a boot: { list (its pieces), c, r, it (decor.js) }
  }
  /** a cracked wall whose panel the simulation has opened comes down, away from whoever shot it (or `way`: from what fell on it) */
  wall(w, c, quiet) {
    c.down = true;
    c.holder.visible = false;
    c.stones.visible = true;
    this.gaps.add(c.cx + ',' + c.cz);
    const S = w.map.cell,
      x = (c.cx + 0.5) * S,
      z = (c.cz + 0.5) * S,
      p = w.player,
      [dx, dz] = c.way ?? [x - p.x, z - p.z],
      d = Math.hypot(dx, dz) || 1;
    this.throw(w, { i: crumbleId(c.cx, c.cz), kind: 'wall', x, y: 1.6, z, dx: (0.8 * dx) / d, dz: (0.8 * dz) / d, how: 'shot' }, 1);
    if (!quiet) this.onFall?.(x, z, c);
  }
  walled(w, quiet) {
    for (const c of this.walls) if (!c.down && w.doors.some((d) => d.cx === c.cx && d.cz === c.cz && d.open > 0)) this.wall(w, c, quiet);
  }
  /** what a loaded save says is broken lies where it fell */
  sync(w) {
    this.walled(w, true);
    if (!w.smash) return this.settle(w);
    const still = (i, share) => this.throw(w, { i, x: w.map.props[i].x, y: 0.6, z: w.map.props[i].z, dx: 0, dz: 0, how: 'shot' }, share);
    for (const i of w.smash.gone) {
      if (w.map.props[i].row) continue; // (toppleview.js puts a whole row where it lies)
      still(i, 1);
      this.swing?.clear?.(w.map.props[i].x, w.map.props[i].z);
    }
    for (const [i, hp] of Object.entries(w.smash.hp)) if (!w.map.props[i].row) still(+i, this.shed(hp / SMASH[w.map.props[i].kind].hp));
    this.settle(w);
  }
  settle(w) {
    for (let k = 0; k < 160 && this.flying.length; k++) this.update(w, 1 / 40);
    for (const p of this.going) this.shrink(p, 0);
    this.going.length = 0;
  }
  shrink(p, s) {
    p.s = s;
    this.write(p);
  }
  /** how much of a hurt prop has come off, for the share of its strength that is left */
  shed(left) {
    return 0.35 * (1 - left);
  }
  /** an event of the simulation: the boards fly. Returns a test for what was on them (bulletholes.js `drop`) */
  handle(w, e) {
    const gone = e.type === 'prop_break';
    if (!this.meshes.length || ROWED.includes(e.kind)) return null; // (a row keeps its boards until it is down)
    const loose = this.throw(w, e, gone ? 1 : this.shed(e.left));
    if (gone) this.swing?.clear?.(e.x, e.z);
    return (o) => o.prop === e.i && (gone || loose.some((p) => p.mesh === o.mesh && p.ids.includes(o.vert)));
  }
  /** the pieces of prop `i`, in the order they come off: { list, off } */
  own(i) {
    let s = this.props.get(i);
    if (!s) {
      const list = piecesOf(this.meshes, i);
      for (let k = list.length - 1; k > 0; k--) {
        const j = Math.floor(this.rnd() * (k + 1));
        [list[k], list[j]] = [list[j], list[k]];
      }
      list.sort((a, b) => (Math.max(...a.half) > 0.6 ? 1 : 0) - (Math.max(...b.half) > 0.6 ? 1 : 0)); // the small ones come loose first
      this.props.set(i, (s = { list, off: 0 }));
    }
    return s;
  }
  /** a whole thing, moved from where it was built (a lamp on its way down) */
  shift(i, dx, dy, dz) {
    for (const p of this.own(i).list) {
      p.c.copy(p.home).add(v.set(dx, dy, dz));
      this.write(p);
    }
  }
  /** a whole thing, by `m` from where it was built, before any of it has come off (toppleview.js): its boards as one, so four metres of books cost little */
  carry(i, m) {
    let runs = this.moved.get(i);
    if (!runs) {
      runs = [];
      for (const mesh of this.meshes)
        for (const part of mesh.userData.parts) {
          if (part.prop !== i || mesh.material.isShaderMaterial) continue;
          const last = runs.at(-1);
          if (last?.mesh === mesh && last.start + last.count === part.start) last.count += part.count;
          else runs.push({ mesh, start: part.start, count: part.count });
        }
      for (const r of runs)
        for (const [k, a] of [['at', 'position'], ['nor', 'normal']]) r[k] = r.mesh.geometry.attributes[a].array.slice(r.start * 3, (r.start + r.count) * 3); // prettier-ignore
      this.moved.set(i, runs);
    }
    const e = m.elements;
    for (const r of runs)
      for (const [k, a, t] of [
        ['at', 'position', 1],
        ['nor', 'normal', 0],
      ]) {
        // prettier-ignore
        const attr = r.mesh.geometry.attributes[a],
          A = attr.array,
          from = r[k];
        for (let q = 0, o = r.start * 3; q < from.length; q += 3, o += 3) {
          const x = from[q],
            y = from[q + 1],
            z = from[q + 2];
          A[o] = e[0] * x + e[4] * y + e[8] * z + e[12] * t;
          A[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] * t;
          A[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] * t;
        }
        attr.addUpdateRange(r.start * 3, r.count * 3);
        attr.needsUpdate = true;
      }
  }
  /** a thing of decor.js that lies loose */
  loosen(it) {
    const c = it.box.getCenter(new THREE.Vector3());
    this.rest.push({ it, c, r: Math.min(0.45, 0.5 * Math.max(it.box.max.x - it.box.min.x, it.box.max.z - it.box.min.z)), vx: 0, vz: 0, turn: 0 });
  }
  /**
   * boots (the owner, F9, 2026-12-24: what lies on the ground should move when you walk over it): what is loose gets out of the way of `f` = { x, y, z, vx, vz }
   * and slides on a little. Returns what was touched just now.
   */
  kick(w, f, dt) {
    const met = [],
      pace = Math.hypot(f.vx, f.vz),
      S = w.map.cell;
    for (const o of this.rest) {
      if (o.it && o.it.hp <= 0) continue;
      const dx = o.c.x - f.x,
        dz = o.c.z - f.z,
        d = Math.hypot(dx, dz);
      if (pace > 0.6 && d < 0.32 + o.r && Math.abs(o.c.y - f.y) < 0.5 && dx * f.vx + dz * f.vz > 0) {
        const l = d || 1,
          side = 0.45 + 0.25 * this.rnd();
        if (!o.on) met.push(o);
        o.on = true;
        o.vx = 0.75 * f.vx + (dx / l) * pace * side;
        o.vz = 0.75 * f.vz + (dz / l) * pace * side;
        o.turn = ((dx * f.vz - dz * f.vx) / (l * pace)) * 5 + (this.rnd() - 0.5) * 3;
      }
      if (!o.on || !(dt > 0)) continue;
      const slow = Math.exp(-3.6 * dt),
        free = (x, z) =>
          !(cellSolid(w, Math.floor(x / S), Math.floor(z / S)) || floorAt(w, x, z) > floorAt(w, o.c.x, o.c.z) + 0.12) &&
          !standing(w).some((p) => PROPS[p.kind].radius > 0 && Math.hypot(p.x - x, p.z - z) < PROPS[p.kind].radius + o.r * 0.6);
      let mx = o.vx * dt,
        mz = o.vz * dt;
      if (!free(o.c.x + mx, o.c.z)) mx = o.vx = 0;
      if (!free(o.c.x + mx, o.c.z + mz)) mz = o.vz = 0;
      const y = floorAt(w, o.c.x + mx, o.c.z + mz) - floorAt(w, o.c.x, o.c.z),
        a = o.turn * dt,
        from = o.c.clone();
      o.c.add(w3.set(mx, y, mz));
      q.setFromAxisAngle(UP, a);
      const spin = q.clone();
      for (const p of (o.list ??= this.own(o.it.id).list)) {
        p.c.sub(from).applyQuaternion(spin).add(o.c);
        p.q.premultiply(spin);
        this.write(p);
      }
      if (o.it) {
        o.it.kicked = true;
        o.it.box.translate(o.c.clone().sub(from));
      }
      o.vx *= slow;
      o.vz *= slow;
      o.turn *= slow;
      if (Math.hypot(o.vx, o.vz) < 0.06) o.on = false;
    }
    return met;
  }
  /** loosen the prop until `share` of its boards are off it */
  throw(w, e, share) {
    const s = this.own(e.i);
    if (e.kind === 'ice') {
      // it cracks (icefolk.js) and then it is in lumps, all at once: a block of ice does not come apart in boards
      if (share >= 1) for (; s.off < s.list.length; s.off++) this.shrink(s.list[s.off], 0);
      return [];
    }
    const to = Math.min(s.list.length, Math.round(s.list.length * share)),
      r = this.rnd,
      hot = e.how === 'blast',
      k = hot ? 1.5 : e.how === 'blow' ? 0.75 : 1;
    const loose = s.list.slice(s.off, to),
      room = (WRECK[e.kind] ?? WRECK.stay) - s.list.slice(0, s.off).filter((p) => p.stay).length;
    // the ones that stay are middling boards: a post across the way is in the way, a splinter is nothing
    [...loose]
      .sort((a, b) => Math.abs(a.half[1] - 0.32) - Math.abs(b.half[1] - 0.32))
      .slice(0, Math.max(0, room))
      .forEach((p) => (p.stay = true));
    for (; s.off < to; s.off++) {
      const p = s.list[s.off],
        ox = p.c.x - e.x,
        oz = p.c.z - e.z,
        o = Math.hypot(ox, oz) || 1,
        light = Math.min(1, 0.5 / (p.half[1] + 0.2)); // a long post is thrown less far than a slat
      p.vx = ((ox / o) * (1 + 2.2 * r()) + e.dx * (1 + 2.6 * r()) + (r() - 0.5) * 1.6) * k * light;
      p.vz = ((oz / o) * (1 + 2.2 * r()) + e.dz * (1 + 2.6 * r()) + (r() - 0.5) * 1.6) * k * light;
      p.vy = (1.2 + 3.4 * r()) * k * light;
      p.w = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(13 * k * light);
      p.lie = 0.004 + 0.022 * r(); // (no two boards lie in exactly the same plane)
      p.hits = 0;
      p.state = 1;
      if (hot) this.char(p, 0.3 + 0.65 * r());
      else if (e.how === 'pane')
        this.char(p, 0.5); // out of the light
      else if (e.how === 'glass') this.char(p, 0.16); // (the glass was only bright for the flame in it)
      this.flying.push(p);
    }
    return loose;
  }
  /** what is only light goes out: a lamp's halo */
  vanish(i) {
    for (const mesh of this.meshes)
      if (mesh.material.isShaderMaterial)
        for (const part of mesh.userData.parts) {
          if (part.prop !== i) continue;
          const P = mesh.geometry.attributes.position;
          P.array.fill(0, part.start * 3, (part.start + part.count) * 3);
          P.addUpdateRange(part.start * 3, part.count * 3);
          P.needsUpdate = true;
        }
  }
  /** a board that was in the fire */
  char(p, k) {
    const C = p.mesh.geometry.attributes.color;
    if (!C) return;
    for (const i of p.ids) C.setXYZ(i, C.getX(i) * k, C.getY(i) * k * 0.95, C.getZ(i) * k * 0.9);
    this.sent(C, p);
  }
  sent(attr, p) {
    const lo = p.ids[0],
      hi = p.ids[p.ids.length - 1];
    attr.addUpdateRange(lo * 3, (hi - lo + 1) * 3);
    attr.needsUpdate = true;
  }
  update(w, dt) {
    if (!(dt > 0)) return;
    if (this.walls.length) this.walled(w);
    for (let i = this.going.length - 1; i >= 0; i--) {
      const p = this.going[i];
      p.t -= dt;
      if (p.t < WRECK.go) this.shrink(p, Math.max(0, p.t / WRECK.go));
      if (p.t <= 0) this.going.splice(i, 1);
    }
    if (!this.flying.length) return;
    const S = w.map.cell,
      t = Math.min(dt, 0.05);
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const p = this.flying[i],
        walled = (cx, cz) => cellSolid(w, cx, cz) && !this.gaps.has(cx + ',' + cz),
        solid = (x, z) => walled(Math.floor(x / S), Math.floor(z / S)) || floorAt(w, x, z) > p.c.y + 0.12; // a wall, or the side of a step
      p.vy -= G * t;
      const nx = p.c.x + p.vx * t,
        nz = p.c.z + p.vz * t;
      if (solid(nx, p.c.z)) p.vx *= -0.35;
      else p.c.x = nx;
      if (solid(p.c.x, nz)) p.vz *= -0.35;
      else p.c.z = nz;
      p.c.y += p.vy * t;
      const spin = p.w.length();
      if (spin > 1e-3) p.q.premultiply(q.setFromAxisAngle(v.copy(p.w).divideScalar(spin), spin * t));
      if (p.hits) {
        // it has touched down: it falls over onto its broad side
        const up = v.copy(p.axes[0]).applyQuaternion(p.q),
          to = q.setFromUnitVectors(up, w3.set(0, up.y < 0 ? -1 : 1, 0)).multiply(p.q);
        p.q.slerp(to.clone(), Math.min(1, t * (5 + 4 * p.hits)));
      }
      p.q.normalize();
      let support = 0;
      p.axes.forEach((a, k) => (support += Math.abs(v.copy(a).applyQuaternion(p.q).y) * p.half[k]));
      const sea = w.map.isWater(Math.floor(p.c.x / S), Math.floor(p.c.z / S)),
        floor = (sea ? this.water : floorAt(w, p.c.x, p.c.z)) + (sea ? -0.01 : p.lie) + support;
      if (p.c.y <= floor) {
        p.c.y = floor;
        const hard = p.vy < -1.6 && !sea;
        p.vy = hard ? -p.vy * 0.3 : 0;
        p.hits++;
        const f = hard ? 0.6 : Math.exp(-9 * t);
        p.vx *= f;
        p.vz *= f;
        p.w.multiplyScalar(hard ? 0.45 : Math.exp(-12 * t));
        const flat = Math.abs(v.copy(p.axes[0]).applyQuaternion(p.q).y);
        if (!hard && flat > 0.9995 && Math.hypot(p.vx, p.vz) < 0.06 && p.w.length() < 0.1) p.state = 2;
      }
      this.write(p);
      if (p.state === 2) {
        this.flying.splice(i, 1);
        if (!p.stay) {
          p.t = WRECK.lie + WRECK.more * this.rnd() + WRECK.go;
          this.going.push(p);
        } else if (p.half[1] < 0.75) this.rest.push({ list: [p], c: p.c.clone(), r: Math.min(0.4, p.half[1]), vx: 0, vz: 0, turn: 0 });
      }
    }
  }
  write(p) {
    const P = p.mesh.geometry.attributes.position,
      N = p.mesh.geometry.attributes.normal,
      s = p.s ?? 1;
    p.ids.forEach((i, k) => {
      v.fromArray(p.at, k * 3)
        .multiplyScalar(s)
        .applyQuaternion(p.q)
        .add(p.c);
      P.setXYZ(i, v.x, v.y, v.z);
      v.fromArray(p.nor, k * 3).applyQuaternion(p.q);
      N.setXYZ(i, v.x, v.y, v.z);
    });
    this.sent(P, p);
    this.sent(N, p);
  }
}
