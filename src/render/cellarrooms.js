// TWO DOORS OF THE DROWNED CHANDLERY (2026-12-25; the owner: "modern players need a true tease"). In the shop, a cupboard of two board doors that do not quite meet: a
// candle and a crate show in the gap, and every seam is run full of candle wax. Fire is what wax minds (engine/cracks.js `by: 'fire'`). At the bottom of the
// cistern, when the water is gone, one place where it still comes down: over a barred hatch with a lamp burning behind it. Nothing but the water hides it.
import * as THREE from 'three';
import { TICK } from '../engine/defs.js';
import { drainTime } from '../engine/plug.js';
import { mergeStatic } from './merge.js';
import { HATCH, frontOf, hatchKit } from './deadletters.js';
import { chance } from './props_quay.js';
import { flame, wax, wood } from './props_chandlery.js';

const IRON = 0x34363e,
  RUST = 0x5a3426,
  SEAM = 0.21; // metres between the two leaves: what one sees through

/** the wax cupboard: { still (its frame), moving (two leaves that swing in), leaves } */
export function waxDoors(map, s, tex) {
  const { w, h, deep } = HATCH.wax,
    base = hatchKit(map, s, tex),
    F = base.k,
    moving = new THREE.Group(),
    leaves = [],
    half = w / 2 - SEAM / 2;
  for (const u of [-1, 1]) {
    const k = hatchKit(map, s, tex).k,
      hinge = u * (w / 2);
    k.place([0, 0, 0]); // (in the leaf's own space: its hinge is the axis, the leaf runs from it to the middle)
    for (let i = 0; i < 3; i++)
      k.box('wood', half / 3 - 0.012, h - 0.05 * chance(i, u + 3), 0.05, wood(0.62 + 0.16 * chance(i, u + 7)), [-u * half * ((i + 0.5) / 3), h / 2, 0]);
    for (const y of [0.35, h - 0.4]) k.box('wood', half - 0.03, 0.15, 0.035, wood(0.5), [-u * half * 0.5, y, 0.042]);
    // the wax: along the foot, the top, the hinge and the edge that meets the other leaf, run down in tongues
    const run = (x, y, len, r, i) =>
      k.add(
        'plain',
        new THREE.CapsuleGeometry(r, len, 3, 7),
        wax(1.02 - 0.1 * chance(i, 5)),
        [x, y - len / 2, 0.055 + 0.01 * chance(i, 2)],
        [0, 0, 0],
        [1, 1, 0.7],
      );
    for (let i = 0; i < 9; i++) run(-u * (half - 0.012), h - 0.06 - i * 0.26, 0.17 + 0.16 * chance(i, u + 11), 0.026 + 0.012 * chance(i, u + 13), i);
    for (let i = 0; i < 8; i++) run(-u * half * ((i + 0.5) / 8), h - 0.02, 0.05 + 0.34 * chance(i, u + 17) ** 2, 0.03, i + 20);
    for (let i = 0; i < 7; i++) run(-u * 0.02, h - 0.1 - i * 0.32, 0.2 + 0.12 * chance(i, u + 19), 0.03, i + 40);
    k.box('plain', half, 0.05, 0.09, wax(0.95), [-u * half * 0.5, 0.03, 0.05]);
    const leaf = k.group();
    mergeStatic(leaf);
    const pivot = new THREE.Group();
    pivot.add(leaf);
    pivot.position.set(
      base.at[0] + Math.cos(base.yaw) * hinge - Math.sin(base.yaw) * deep,
      base.at[1],
      base.at[2] - Math.sin(base.yaw) * hinge - Math.cos(base.yaw) * deep,
    );
    pivot.rotation.y = base.yaw;
    moving.add(pivot);
    leaves.push({ o: pivot, shut: base.yaw, by: -u * 1.72 });
    F.box('wood', 0.16, h + 0.1, 0.12, wood(0.5), [u * (w / 2 + 0.08), (h + 0.1) / 2, 0.04]);
  }
  F.box('wood', w + 0.44, 0.2, 0.14, wood(0.5), [0, h + 0.1, 0.05]);
  // what has run off it and set on the boards
  for (let i = 0; i < 7; i++) F.ball('plain', 0.09 + 0.1 * chance(i, 3), wax(0.98), [(i / 6 - 0.5) * w, 0.012, 0.1 + 0.16 * chance(i, 8)], [1, 0.14, 0.8], 7);
  return { still: F.group(), moving, leaves };
}
/** turn the leaves of a door that swings: `open` 0 to 1 (the wax lets go first, then they fall open) */
export function swingLeaves(leaves, open) {
  const k = 1 - (1 - Math.max(0, open)) ** 3;
  for (const q of leaves) q.o.rotation.y = q.shut + q.by * k;
}
/** what the gap shows: one candle burning before a crate that has no stamp on it, and his apron over its corner */
export function waxRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex);
  for (const [x, z, h] of [[0.02, -2.9, 0.34], [0.27, -3.05, 0.2], [-0.24, -3, 0.26]]) {
    k.add('plain', new THREE.CylinderGeometry(0.06, 0.08, h, 8), wax(1.1), [x, h / 2, z]);
    flame(k, [x, h + 0.03, z], 1.7);
  } // prettier-ignore
  return k.group();
}

/** the hatch at the bottom of the cistern: a frame of iron let into the wall, bars one sees through, a ring to take hold of. { still, moving, up } */
export function pourHatch(map, s, tex) {
  const { w, h, deep } = HATCH.pour,
    F = hatchKit(map, s, tex).k,
    G = hatchKit(map, s, tex).k;
  for (let i = 0; i < 6; i++) G.box('plain', 0.045, h - 0.06, 0.045, i % 2 ? IRON : RUST, [((i - 2.5) * w) / 6, h / 2, -deep]);
  for (const y of [0.09, h * 0.5, h - 0.09]) G.box('plain', w, 0.12, 0.06, IRON, [0, y, -deep]);
  G.add('plain', new THREE.TorusGeometry(0.15, 0.03, 7, 16), 0x8a7448, [0, h * 0.5 - 0.13, -deep + 0.07]);
  for (const u of [-1, 1]) {
    F.box('plain', 0.16, h + 0.16, 0.16, IRON, [u * (w / 2 + 0.07), (h + 0.16) / 2, 0.02]);
    for (let i = 0; i < 5; i++) F.ball('plain', 0.035, RUST, [u * (w / 2 + 0.07), 0.2 + i * 0.42, 0.11], [1, 1, 0.6], 6);
  }
  // the lip the water comes over: a stone gutter that has lost its front
  F.box('plain', w + 0.5, 0.2, 0.34, 0x4a4c56, [0, h + 0.2, 0.1]);
  F.box('plain', w + 0.3, 0.05, 0.4, 0x27433f, [0, h + 0.32, 0.12]);
  for (let i = 0; i < 9; i++) F.box('plain', 0.07, 0.12 + 0.3 * chance(i, 4), 0.03, 0x2f5a48, [((i + 0.5) / 9 - 0.5) * (w + 0.3), h + 0.02, 0.28]); // weed
  const [still, moving] = [F.group(), G.group()];
  mergeStatic(moving);
  return { still, moving, up: h - 0.1 };
}
/** a store that was shut before the water came: shelves of lamp glasses, coils, somebody's sea chest */
export function pourRoom(map, s, tex) {
  const { k } = hatchKit(map, s, tex),
    far = -map.cell * 4 + 0.05;
  for (let j = 0; j < 3; j++) {
    k.box('wood', 3.4, 0.05, 0.42, wood(0.6), [-1, 0.5 + j * 0.62, far + 0.24]);
    for (let i = 0; i < 12; i++) {
      const c = chance(i, j * 5 + 2),
        at = [-2.5 + i * 0.27, 0.53 + j * 0.62, far + 0.26];
      if (c < 0.2) continue;
      if (c < 0.55) k.add('plain', new THREE.CylinderGeometry(0.045, 0.075, 0.3, 9), 0x9ab8b0, [at[0], at[1] + 0.15, at[2]]);
      else if (c < 0.8) k.add('plain', new THREE.CylinderGeometry(0.03, 0.03, 0.34, 7), wax(1.05), [at[0], at[1] + 0.17, at[2]]);
      else k.add('plain', new THREE.TorusGeometry(0.1, 0.035, 5, 12).rotateX(Math.PI / 2), 0x9a8458, [at[0], at[1] + 0.04, at[2]]);
    }
  }
  return k.group();
}

/** one thread of water: full in the middle, nothing at its ends, thin at its edges */
function thread() {
  const g = new THREE.PlaneGeometry(1, 1, 2, 6),
    p = g.attributes.position,
    c = new Float32Array(p.count * 4).fill(1);
  for (let i = 0; i < p.count; i++) c[i * 4 + 3] = (1 - Math.abs(p.getY(i) * 2) ** 2) * (1 - 0.75 * Math.abs(p.getX(i) * 2));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  return g;
}
const SLUGS = 64,
  FALL = 5.6, // metres a second
  O = new THREE.Object3D();
/** the water that still comes down over it, from the moment the cistern is empty: slugs of it falling one after another, one thing to draw */
export class Pour {
  constructor(scene, map, s, { impacts, rnd }) {
    const n = frontOf(s),
      S = map.cell,
      m = new THREE.MeshBasicMaterial({ color: 0x6fb4c4, vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    Object.assign(this, { map, n, impacts, rnd, next: 0 });
    this.at = [(s.panel[0] + 0.5 + n[0] / 2) * S + n[0] * 0.26, map.floor(...s.panel), (s.panel[1] + 0.5 + n[1] / 2) * S + n[1] * 0.26];
    this.top = HATCH.pour.h + 0.26;
    this.wide = HATCH.pour.w + 0.1;
    this.m = new THREE.InstancedMesh(thread(), m, SLUGS);
    this.m.frustumCulled = false;
    this.m.userData.dressing = true;
    this.m.visible = false;
    this.m.renderOrder = 2;
    scene.add(this.m);
  }
  /** how much of it runs, 0 to 1: nothing while the hatch is under water */
  static runs(w) {
    if (!w.plug) return 0;
    const t = (w.tick - w.plug.at) * TICK - drainTime(w.map) * 0.7;
    return Math.max(0, Math.min(1, t));
  }
  update(w, dt, time, calm) {
    const k = Pour.runs(w);
    this.m.visible = k > 0;
    if (!k) return;
    const [x, y, z] = this.at,
      T = calm ? time * 0.4 : time,
      along = [this.n[1], -this.n[0]];
    for (let i = 0; i < SLUGS; i++) {
      const long = 0.45 + 0.8 * chance(i, 2),
        way = this.top + long,
        u = ((i % 23) / 22 - 0.5) * this.wide + 0.05 * Math.sin(T * 1.7 + i),
        down = (T * FALL * (0.9 + 0.2 * chance(i, 6)) + way * chance(i, 9)) % way,
        hi = Math.max(0, Math.min(this.top, this.top - down + long * 0.5)),
        lo = Math.max(0, this.top - down - long * 0.5);
      O.position.set(x + along[0] * u + this.n[0] * 0.05 * chance(i, 3), y + (hi + lo) / 2, z + along[1] * u + this.n[1] * 0.05 * chance(i, 3));
      O.scale.set((0.03 + 0.06 * chance(i, 5) ** 2) * k, Math.max(0.001, hi - lo), 1);
      O.rotation.y = Math.atan2(this.n[0], this.n[1]);
      O.updateMatrix();
      this.m.setMatrixAt(i, O.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
    if ((this.next -= dt) < 0 && Math.hypot(w.player.x - x, w.player.z - z) < 24) {
      this.next = 0.09;
      const u = (this.rnd() - 0.5) * this.wide;
      this.impacts.burst('splash', x + along[0] * u, y + 0.05, z + along[1] * u, 1);
    }
  }
}
