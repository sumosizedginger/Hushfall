// WHAT THE EYE CAN REACH (2026-12-24): the camera's own culling asks only whether a thing is in front of it, so every pod, creature and pickup of every room
// behind the wall was drawn too (Customs Hall: 724 things to draw in one picture, a third of them behind bricks). Here rays run out from the eye over the
// map's squares, as wide as the picture, right across the level; what stands in no square they passed, nor beside one, is left out of the picture.
// It must never be seen to work: tools/dev/probe-sight.mjs draws the same view with and without it and allows no pixel to differ.
//
// Two kinds of line in one ray. UNDER: along the ground, through rooms and doorways, stopped by a wall or a shut door. OVER: once a ray has been under the open
// sky it may also pass above whatever comes, and then it knows how steep it has to be to clear every wall and roof so far; so it knows how high it goes over
// each square after that (what is lower than that is hidden), and it comes in under a roof again only where that height is below the ceiling. Where the
// ground is decks in the sky, a line also goes on UNDER a deck, below the feet of its walls. Every doubt is settled in favour of drawing. Render only.
import * as THREE from 'three';
import { doorAtCell } from '../engine/simcore.js';
import { ENEMIES } from '../engine/defs.js';
import { baysOf } from '../engine/panes.js';
import { throughOf } from './holes.js';
import { hutAt } from '../engine/huts.js';
import { windowsOf } from './quayworks.js';

export const SIGHT = Object.freeze({
  step: Math.PI / 720, // between two rays, a quarter of a degree: 64 squares away that is a quarter of a square (at half a degree they missed a far doorway)
  turn: 0.1, // radians: an eye that turned less keeps the answer, and the fan of rays is this much wider than the picture on both sides
  still: 0.12, // m: an eye that moved less keeps the answer (what is beside a seen square counts as seen, so it is good for much more)
  every: 4, // pictures: but a door may have begun to open
  under: 0.35, // m the eye must be below the top of a wall for it to hide anything; and by how much a line may graze a thing or a ceiling
});
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // prettier-ignore

export class Sight {
  constructor(map) {
    this.map = map;
    this.seen = new Float32Array(map.w * map.h); // the height of the lowest line that passed over each square (-Infinity along the ground, Infinity none)
    this.age = Infinity;
    this.at = [Infinity, Infinity, Infinity, 0, 0];
    this.all = true;
    // windows: a wall you see through
    this.glass = new Set([...baysOf(map).keys(), ...windowsOf(map).map((q) => q.cell[1] * map.w + q.cell[0])]);
    for (const { at } of throughOf(map)) this.glass.add(at[1] * map.w + at[0]);
    for (const s of map.secrets ?? [])
      if (['grille', 'forms', 'shop', 'wax', 'pour', 'drain'].includes(s.look)) this.glass.add(s.panel[1] * map.w + s.panel[0]); // (bars)
    const roofed = (k) => k === 'floor' || k === 'door' || k === 'secret';
    this.sky = new Uint8Array(map.w * map.h);
    this.pass = new Int8Array(map.w * map.h); // in one look: 0 not asked yet, 1 open, -1 shut
    this.away = []; // what is out of the picture now
    this.gone = []; // what was out of the last one (tools/dev/probe-sight.mjs)
    this.top = new Float32Array(map.w * map.h).fill(-Infinity); // the top of what stands on a square: a wall (without its raised steps, walltops.js), a roof
    this.foot = new Float32Array(map.w * map.h).fill(Infinity); // the lowest ground beside a wall: a deck's wall ends there, with the sky under it
    this.low = Infinity;
    for (let z = 0; z < map.h; z++)
      for (let x = 0; x < map.w; x++) {
        const k = map.kind(x, z),
          i = z * map.w + x;
        if (k !== 'wall' && k !== 'void') this.low = Math.min(this.low, map.floor(x, z));
        if (k === 'wall')
          for (const [dx, dz] of DIRS) {
            const n = map.kind(x + dx, z + dz);
            if (n === 'wall') continue;
            this.foot[i] = Math.min(this.foot[i], n === 'void' ? -6 : map.floor(x + dx, z + dz));
            this.top[i] = Math.max(this.top[i], roofed(n) ? map.ceilingAt(x + dx, z + dz) : map.floor(x + dx, z + dz) + map.ceiling);
          }
        else if (roofed(k)) this.top[i] = map.ceilingAt(x, z);
        else this.sky[i] = 1;
        const h = hutAt(map, x, z);
        if (h && !this.sky[i]) this.top[i] = h.eave; // (one looks over a hut, once its roof is gone)
      }
  }
  /** can a line go on along the ground through this square? */
  open(w, x, z, ey) {
    const k = this.map.kind(x, z),
      i = z * this.map.w + x;
    if (k === 'wall') return this.top[i] < ey + SIGHT.under || this.glass.has(i) || (this.map.hasVoid && this.foot[i] > this.low + 1);
    if (k === 'door' || k === 'secret') {
      const d = doorAtCell(w, x, z);
      return !d || d.open > 0 || this.glass.has(i);
    }
    return true;
  }
  /** look out of the camera `cam` in the world `w` */
  look(w, cam) {
    const { x: ex, y: ey, z: ez } = cam.position,
      { x: pitch, y: yaw } = cam.rotation,
      [ox, oy, oz, op, oyaw] = this.at,
      turned = Math.max(Math.abs(pitch - op), Math.abs(yaw - oyaw));
    if (++this.age < SIGHT.every && Math.hypot(ex - ox, ey - oy, ez - oz) < SIGHT.still && turned < SIGHT.turn) return;
    this.age = 0;
    this.at = [ex, ey, ez, pitch, yaw];
    this.all = false;
    const { map, sky } = this,
      S = map.cell,
      x0 = Math.floor(ex / S),
      z0 = Math.floor(ez / S);
    this.seen.fill(Infinity);
    const inside = x0 >= 0 && z0 >= 0 && x0 < map.w && z0 < map.h && map.kind(x0, z0) !== 'wall';
    if (!inside || (!sky[z0 * map.w + x0] && ey > map.ceilingAt(x0, z0))) {
      this.all = true; // (the eye is off the map, in a wall or over a roof)
      this.age = Infinity;
      return;
    }
    this.pass.fill(0);
    // how far to either side the corners of the picture look (all the way round when it looks at its own feet), and a little more for a head that tilts
    const tan = Math.tan((cam.fov * Math.PI) / 360) * 1.1,
      ahead = Math.cos(pitch) - tan * Math.abs(Math.sin(pitch)),
      half = Math.min(Math.PI, Math.atan2(tan * cam.aspect, ahead) + 2 * SIGHT.turn),
      mid = Math.atan2(-Math.cos(yaw), -Math.sin(yaw)),
      rays = Math.ceil((2 * half) / SIGHT.step);
    for (let r = 0; r <= rays; r++) this.ray(w, ex, ey, ez, mid - half + r * SIGHT.step + 1e-4);
  }
  ray(w, ex, ey, ez, a) {
    const { map, seen, sky, pass, top } = this,
      S = map.cell,
      W = map.w,
      H = map.h,
      dx = Math.cos(a),
      dz = Math.sin(a),
      sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1,
      ix = Math.abs(1 / dx),
      iz = Math.abs(1 / dz);
    let x = Math.floor(ex / S),
      z = Math.floor(ez / S),
      tx = (dx > 0 ? x + 1 - ex / S : ex / S - x) * ix,
      tz = (dz > 0 ? z + 1 - ez / S : ez / S - z) * iz,
      near = 0, // how far away the ray came into this square, in metres
      under = true,
      from = -Infinity, // the slope the line under the roof came in with
      over = Infinity; // the least slope that clears everything so far (Infinity: it was never under the open sky)
    while (x >= 0 && z >= 0 && x < W && z < H) {
      const i = z * W + x,
        far = Math.min(tx, tz) * S;
      if (sky[i]) {
        if (under) {
          over = Math.min(over, from);
          from = -Infinity;
        }
        // along the ground, or over it as high as the line now is
        const y = under && over === -Infinity ? -Infinity : ey + over * (over > 0 ? near : far);
        if (y < seen[i]) seen[i] = y;
        if (over > -Infinity) under = false; // (it comes from above now)
      } else {
        const roof = top[i];
        if (!under && over < Infinity && map.kind(x, z) !== 'wall' && ey + over * (over > 0 ? near : far) < roof + SIGHT.under) {
          under = true; // in through the open side of a roofed place
          from = over;
        }
        if (under) {
          if (!pass[i]) pass[i] = this.open(w, x, z, ey) ? 1 : -1;
          const y = from === -Infinity ? from : ey + from * (from > 0 ? near : far);
          if (y < seen[i]) seen[i] = y;
          if (pass[i] < 0) under = false;
        }
        if (over < Infinity) over = Math.max(over, (roof - SIGHT.under - ey) / (roof > ey ? far : Math.max(near, 0.1)));
        if (!under && over === Infinity) return;
      }
      near = far;
      if (tx < tz) {
        x += sx;
        tx += ix;
      } else {
        z += sz;
        tz += iz;
      }
    }
  }
  /** does a line pass below `y` over any square within `r` metres (and one more round it) of (x, z)? */
  near(x, z, r, y) {
    if (this.all) return true;
    const { map, seen } = this,
      S = map.cell,
      a = Math.max(0, Math.floor((x - r) / S) - 1),
      b = Math.min(map.w - 1, Math.floor((x + r) / S) + 1),
      c = Math.max(0, Math.floor((z - r) / S) - 1),
      d = Math.min(map.h - 1, Math.floor((z + r) / S) + 1);
    if (a > b || c > d) return true; // (off the map)
    for (let q = c; q <= d; q++) for (let p = a; p <= b; p++) if (seen[q * map.w + p] < y) return true;
    return false;
  }
}

const KNOWN = new WeakMap(),
  BOX = new THREE.Box3();
/** what stays as it is about a thing that stands still: has it a light in it, and how high is it? */
function about(o) {
  if (!KNOWN.has(o)) {
    let lit = false;
    o.traverse((q) => (lit ||= !!q.isLight));
    BOX.setFromObject(o);
    KNOWN.set(o, { lit, top: BOX.isEmpty() ? Infinity : BOX.max.y + SIGHT.under });
  }
  return KNOWN.get(o);
}

/**
 * take what the eye cannot reach out of the picture of `view` (a GameView); `showAll` puts it back as soon as the picture is drawn, so nobody else ever sees
 * it gone. `cast`: the sun's shadows are drawn anew in this picture (a shadow may fall where the thing that throws it is not seen: then
 * everything that throws one stays; creatures and what lies about throw none, sunshadow.js)
 */
export function hideUnseen(view, w, cast) {
  const s = view.sight,
    L = view.lvl;
  s.away.length = 0;
  if (view.cine || view.sightOff || w.ride || w.freight) return; // (a scene's camera and the two rides go where no player walks)
  s.look(w, view.cam);
  if (s.all) return;
  // a thing with a light in it stays: every shader of the level is made for so many lights. A door on its way up stands over its wall, so it stays too
  const put = (o, x, z, r, top) => {
    if (!o?.visible || s.near(x, z, r, top ?? about(o).top) || about(o).lit || o.position.y > (o.userData.base ?? Infinity)) return;
    o.visible = false;
    s.away.push(o);
  };
  for (const v of cast ? [] : L.podViews.values()) put(v.group, v.group.position.x, v.group.position.z, 1.5);
  for (const m of cast ? [] : [L.doorViews, L.switchViews, L.exitViews])
    for (const [k, v] of m) {
      const o = v.group ?? v;
      if (m !== L.doorViews) put(o, o.position.x, o.position.z, 2);
      else {
        const [x, z] = k.split(',');
        put(o, (+x + 0.5) * s.map.cell, (+z + 0.5) * s.map.cell, 1.5);
      }
    }
  for (const v of view.pickupViews.values()) put(v, v.position.x, v.position.z, 0.8, v.position.y + 1);
  for (const e of w.enemies) {
    const v = view.enemyViews.get(e.id),
      def = ENEMIES[e.kind];
    if (!v || def.boss) continue;
    const r = Math.max(1.6, def.height ?? 1.8),
      top = v.root.position.y + 1.5 * r + 0.5; // (its arms up, its bell over its head)
    if (v.frozen) put(v.frozen, e.x, e.z, r, top);
    else put(v.root, v.root.position.x, v.root.position.z, r, top);
  }
}
export function showAll(view) {
  const s = view.sight;
  for (const o of s.away) o.visible = true;
  [s.gone, s.away] = [s.away, s.gone];
}

/** the matrices of what is drawn: three.js works out those of hidden things too (a level keeps both its endings built and hidden: 700 of its 1,850) */
export function updateShown(o, force = false) {
  if (!o.visible) {
    if (force) o.matrixWorldNeedsUpdate = true; // (its parent moved while nobody looked)
    return;
  }
  if (o.isCamera || o.isSkinnedMesh) return o.updateMatrixWorld(force);
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    else o.matrixWorld.copy(o.matrix);
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  const c = o.children;
  for (let i = 0; i < c.length; i++) updateShown(c[i], force);
}
