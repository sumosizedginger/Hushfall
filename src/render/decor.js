// WHAT HANGS AND STANDS ABOUT, AND BREAKS (the owner, F9, 2026-12-23: "if it is a prop or light or something we should be able to destroy it"). Shelves, cabinets,
// notice boards, signs, the model ship, the whale, the clock, every lamp: drawn only (the simulation never sees them: no cover, no obstacle), so their
// breaking is drawn only too; a save carries the list beside the world (`state`, `restore`). Only on a map that says `smash: true`. Walls, doors and iron stay.
// A piece is tagged when the level is built (`userData.prop` = its name, a string; the simulation's own props carry a number) and comes apart like a crate
// (smashfx.js). A lamp loses its glass and its light: a baked one is taken out of the baked picture (lightfield.js `dim`).
import * as THREE from 'three';
import { WEAPONS } from '../engine/defs.js';
import { cellSolid } from '../engine/simcore.js';

/** what each kind takes before it goes, and what it is made of (bulletholes.js) */
export const DECOR = Object.freeze({
  shelf: { hp: 60, family: 'wood' },
  cabinet: { hp: 75, family: 'wood' },
  board: { hp: 22, family: 'wood' },
  notice: { hp: 6, family: 'soft' },
  ring: { hp: 16, family: 'soft' },
  coil: { hp: 16, family: 'soft' },
  sign: { hp: 210, family: 'wood' },
  ship: { hp: 34, family: 'wood' },
  whale: { hp: 70, family: 'stone' },
  clock: { hp: 45, family: 'metal' },
  lamp: { hp: 1, family: 'glass' },
  pane: { hp: 1, family: 'glass' }, // one of the twelve in a window: every pellet takes one
  sash: { hp: 70, family: 'wood' }, // and the bars between them
});

/** the names of a level's breakable things: { name: { id, kind, n (the way off the wall), light, swing } } */
export class DecorList {
  constructor() {
    this.items = new Map();
  }
  add(kind, more = {}) {
    const id = kind + ':' + this.items.size;
    this.items.set(id, { id, kind, ...more });
    return id;
  }
  /** everything under `o` belongs to a new piece of this kind */
  tag(o, kind, more) {
    const id = this.add(kind, more);
    o.traverse((m) => m.isMesh && (m.userData.prop = id));
    return id;
  }
}

const near = (a, b, p) => {
  // how far the point p is from the piece of line a-b
  const d = b.map((v, k) => v - a[k]),
    L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9,
    t = Math.min(1, Math.max(0, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / L));
  return { t, d: Math.hypot(...a.map((v, k) => v + d[k] * t - p[k])) };
};

export class Decor {
  /** `smash` the SmashFx that throws the boards, `marks` the ShotMarks that keep the holes; `said` collects what is to be heard */
  constructor(lvl, map, smash, marks) {
    this.lvl = lvl;
    this.map = map;
    this.smash = smash;
    this.marks = marks;
    this.items = lvl.decor?.items ?? new Map();
    this.said = [];
    this.was = new Map();
    const box = new Map(),
      v = new THREE.Vector3();
    for (const mesh of smash.meshes)
      for (const part of mesh.userData.parts) {
        const it = this.items.get(part.prop);
        if (!it || (it.light && !mesh.material.isMeshBasicMaterial)) continue;
        if (!box.has(it.id)) box.set(it.id, new THREE.Box3());
        for (let i = part.start; i < part.start + part.count; i++) box.get(it.id).expandByPoint(v.fromBufferAttribute(mesh.geometry.attributes.position, i));
      }
    for (const [id, b] of box) this.items.get(id).box = b;
    for (const it of this.items.values()) it.hp = DECOR[it.kind].hp;
  }
  /** what is to be heard since the last call (main.js gives it to the ears and the captions) */
  heard() {
    let glass = 0;
    return this.said.splice(0).filter((e) => e.kind !== 'pane' || glass++ < 2); // (nine panes of one volley are one crash)
  }
  /** what is hurt or gone, for a save: { name: strength left }, or null. (A lamp on a wire is the simulation's own) */
  state() {
    const out = {};
    for (const it of this.items.values()) if (it.swing == null && it.hp < DECOR[it.kind].hp) out[it.id] = Math.max(0, Math.round(it.hp));
    return Object.keys(out).length ? out : null;
  }
  /** a loaded save: its boards lie where they fell, its lamps are dark, and nobody hears it. A name this level does not have is passed over */
  restore(w, state) {
    if (!state || typeof state !== 'object') return;
    for (const [id, left] of Object.entries(state)) {
      const it = this.items.get(id),
        c = it && it.swing == null && this.at(it);
      if (!c || !Number.isFinite(left) || left < 0 || left >= it.hp) continue;
      const [dx, dz] = it.n ? it.n.map((v) => v * 0.7) : [0, 0],
        e = { i: id, kind: it.kind, x: c[0], y: c[1], z: c[2], dx, dz, how: 'shot' };
      it.hp = left;
      if (left === 0) this.marks.gone?.add(id);
      if (it.kind === 'lamp') this.dark(it, e);
      else this.smash.throw(null, it.kind === 'pane' ? { ...e, how: 'pane' } : e, left === 0 ? 1 : this.smash.shed(left / DECOR[it.kind].hp));
    }
    this.smash.settle(w);
  }
  /** where it is now: a hanging lamp moves */
  at(it) {
    if (it.swing != null) return this.lvl.swing.lamps[it.swing].p;
    const b = it.box;
    return b ? [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2] : null;
  }
  whole = (it) => it.hp > 0 && !!this.at(it);
  /** the first unbroken lamp on the way from a to b, or null: { it, t (share of the way) } */
  lampOn(a, b, r = 0.27) {
    let best = null;
    for (const it of this.items.values()) {
      if (it.kind !== 'lamp' || it.swing != null || !this.whole(it)) continue; // (a lamp on a wire is the simulation's: engine/falls.js)
      const q = near(a, b, this.at(it));
      if (q.d < r && (!best || q.t < best.t)) best = { it, t: q.t };
    }
    return best;
  }
  /** a volley: { pts, weapon } and what its pellets met (shotmarks.js) */
  shot(e, met) {
    const dmg = WEAPONS[e.weapon]?.damage ?? 9,
      sum = new Map();
    for (const { id, pos, d } of met) {
      const s = sum.get(id) ?? { n: 0, pos, d };
      s.n++;
      sum.set(id, s);
    }
    for (const [id, s] of sum) this.hurt(this.items.get(id), s.n * dmg, s.pos, s.d, 'shot');
  }
  /** a burst of the player's: whatever it reaches without a wall between */
  blast(w, e) {
    for (const it of this.items.values()) {
      if (it.swing != null || !this.whole(it)) continue;
      const c = this.at(it),
        b = it.box,
        q = b && it.swing == null ? [e.x, e.y, e.z].map((v, k) => Math.min(b.max.getComponent(k), Math.max(b.min.getComponent(k), v))) : c,
        d = Math.hypot(q[0] - e.x, q[1] - e.y, q[2] - e.z);
      if (d >= e.r) continue;
      let open = true;
      for (let t = 0.1; t < 0.95 && open; t += 0.1)
        open = !cellSolid(w, Math.floor((e.x + (q[0] - e.x) * t) / this.map.cell), Math.floor((e.z + (q[2] - e.z) * t) / this.map.cell));
      if (open) this.hurt(it, 90 * (1 - d / e.r) + 8, [e.x, e.y, e.z], [c[0] - e.x, c[1] - e.y, c[2] - e.z], 'blast');
    }
  }
  /** fists and found weapons: the nearest thing in front, between knee and reach */
  blow(p, dmg, reach = 1.9) {
    const f = [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)];
    let best = null;
    for (const it of this.items.values()) {
      if (it.kind === 'lamp' || !this.whole(it)) continue;
      const q = [Math.min(it.box.max.x, Math.max(it.box.min.x, p.x)) - p.x, Math.min(it.box.max.z, Math.max(it.box.min.z, p.z)) - p.z],
        d = Math.hypot(...q);
      if (it.box.min.y > p.y + 2.1 || it.box.max.y < p.y || d > reach || (d > 0.2 && (q[0] * f[0] + q[1] * f[2]) / d < 0.6)) continue;
      if (!best || d < best.d) best = { it, d, pos: [p.x + q[0], Math.min(it.box.max.y, p.y + 1.2), p.z + q[1]] };
    }
    if (best) this.hurt(best.it, dmg, best.pos, f, 'blow');
    return !!best;
  }
  /** a flare in flight goes through a lamp or a sign and takes it along */
  fly(w) {
    const now = new Map();
    for (const q of w.projectiles) {
      const a = this.was.get(q.id),
        b = [q.x, q.y, q.z];
      now.set(q.id, b);
      if (!a) continue;
      const lamp = this.lampOn(a, b, 0.32),
        d = b.map((v, k) => v - a[k]),
        L = Math.hypot(...d);
      if (lamp) this.hurt(lamp.it, 99, b, d, 'blast');
      const h =
          L > 1e-3 &&
          this.marks.grid.hit(
            a,
            d.map((v) => v / L),
            0,
            L,
            this.marks.skip,
          ),
        it = h && this.items.get(this.marks.owner(h));
      if (it && this.whole(it)) this.hurt(it, 999, h.pos, d, 'blast');
    }
    this.was = now;
  }
  hurt(it, dmg, pos, dir, how) {
    if (!it || it.hp <= 0) return;
    it.hp -= dmg;
    const gone = it.hp <= 0;
    if (gone) this.marks.gone?.add(it.id);
    const l = Math.hypot(dir[0], dir[2]) || 1,
      // off a wall it falls into the room, whichever way the shot went
      [dx, dz] = it.n ? [it.n[0] * 0.7, it.n[1] * 0.7] : [dir[0] / l, dir[2] / l],
      c = this.at(it),
      e = { i: it.id, kind: it.kind, x: it.n ? c[0] : pos[0], y: pos[1], z: it.n ? c[2] : pos[2], dx, dz, how };
    if (it.kind === 'lamp') this.dark(it, e);
    else {
      if (gone) for (const p of it.panes ?? []) this.hurt(this.items.get(p), 99, pos, dir, how); // no bars, nothing to hold the glass
      if (gone && it.twin) this.hurt(this.items.get(it.twin), 99, pos, dir, how); // the same pane in the wall's other face
      const loose = this.smash.throw(
        null,
        { ...e, how: it.kind === 'pane' ? 'pane' : gone ? how : 'shot' },
        gone ? 1 : this.smash.shed(Math.max(0, it.hp) / DECOR[it.kind].hp),
      );
      this.marks.holes.drop((o) => o.prop === it.id && (gone || loose.some((p) => p.mesh === o.mesh && p.ids.includes(o.vert))));
    }
    if (gone || how === 'blow') this.said.push({ type: 'decor_break', kind: it.kind, gone, x: c[0], y: c[1], z: c[2] });
  }
  /** the glass goes and the light with it */
  dark(it, e) {
    it.hp = 0;
    const L = it.light,
      c = this.at(it).slice();
    if (it.swing != null) this.lvl.swing.douse(it.swing);
    else {
      this.smash.vanish(it.id);
      this.smash.throw(null, { ...e, x: c[0], z: c[2], how: 'glass' }, 1);
      this.lvl.field?.dim(this.map, c, L);
    }
    // the pool of light on the ground under it (trims.js)
    for (const g of (this.pools ??= this.lvl.group.children.filter((o) => o.userData.trimGlow).map((o) => o.geometry))) {
      const P = g.attributes.position,
        y = this.map.floor(Math.floor(c[0] / this.map.cell), Math.floor(c[2] / this.map.cell)) + 0.05;
      for (let i = 0; i < P.count; i++)
        if (Math.abs(P.getY(i) - y) < 0.01 && Math.hypot(P.getX(i) - L.position.x, P.getZ(i) - L.position.z) < 2.7) g.attributes.color.setXYZ(i, 0, 0, 0);
      g.attributes.color.needsUpdate = true;
    }
    L.userData.base = 0;
    L.userData.out = true;
  }
}
