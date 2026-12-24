// From what the simulation says about a shot (the points its pellets stopped at) to holes in the world: each is traced along its own line from the eye
// to the face it met (surfgrid.js) and cut there (bulletholes.js). Doors, pods, lifts and lamps move, so they take none. Render only.
import { PROPS, WALL_SKINS } from '../engine/defs.js';
import { surfaceAt } from '../engine/surfaces.js';
import { BulletHoles } from './bulletholes.js';
import { SurfaceGrid, propOf } from './surfgrid.js';
import { DECOR } from './decor.js';

const SIZE = { harpoon: 1.7, rivet: 0.8, carbine: 1, scattergun: 1 };

export class ShotMarks {
  constructor(scene, lvl, map, rnd) {
    this.map = map;
    this.rnd = rnd;
    this.panes = !!lvl.works; // (lit glass is the only unlit thing in a wall of a level with set pieces)
    const moving = new Set();
    for (const m of [lvl.doorViews, lvl.podViews, lvl.switchViews]) for (const v of m?.values?.() ?? []) moving.add(v.group ?? v);
    for (const v of Object.values(lvl.sectorViews ?? {})) moving.add(v.group ?? v);
    if (lvl.works?.live) moving.add(lvl.works.live);
    const meshes = [],
      walk = (o) => {
        if (moving.has(o) || o.userData.swing || o.visible === false) return;
        const m = o.material;
        if (o.isMesh && !o.isInstancedMesh && !Array.isArray(m) && !m.transparent && !m.isShaderMaterial && o.geometry.attributes.position) meshes.push(o);
        o.children.forEach(walk);
      };
    walk(lvl.group);
    this.grid = new SurfaceGrid(meshes, map.w * map.cell, map.h * map.cell);
    this.items = lvl.decor?.items ?? null; // what the simulation does not know of (decor.js)
    this.lamps = null; // (a, b) => the lamp on the way; decor.js sets it
    this.gone = new Set(); // what has broken: its faces are still in the grid, and a hole cut in one hangs in the air (the owner, F9, 2026-12-23)
    this.holes = new BulletHoles(lvl.field);
    scene.add(this.holes.mesh);
  }
  /** what owns the face a trace met: a prop's number, a drawn thing's name, or null */
  owner(h) {
    return propOf(h.mesh, h.vert);
  }
  skip = (mesh, vert) => this.gone.size > 0 && this.gone.has(propOf(mesh, vert));
  /** the largest hole up to `size` that the face at `h` is wide enough for: no splinters past the edge of a window frame */
  fit(h, size) {
    const l = Math.hypot(h.n[0], h.n[2]),
      flat = l < 0.3,
      u = flat ? [1, 0, 0] : [h.n[2] / l, 0, -h.n[0] / l],
      v = flat ? [0, 0, 1] : [0, 1, 0],
      back = h.n.map((q) => -q);
    for (let s = size; s > 0.35; s *= 0.6) {
      const r = 0.13 * s,
        held = [u, v, u.map((q) => -q), v.map((q) => -q)].filter((o) =>
          this.grid.hit(
            h.pos.map((q, k) => q + o[k] * r + h.n[k] * 0.06),
            back,
            0,
            0.12,
            this.skip,
          ),
        );
      if (held.length === 4) return s;
    }
    return 0.35;
  }
  /** cut one where the line from the eye through `pt` meets a face, from `back` metres before it to `on` past it; the hit, or null */
  cut(eye, pt, size, back = 1.2, on = 0.4, from = 0.2) {
    const d = [pt[0] - eye.x, pt[1] - eye.y, pt[2] - eye.z],
      L = Math.hypot(...d);
    if (L < 0.05) return null;
    // a sign, a lamp or a bone in the way takes the shot, though the simulation let it by
    const lamp = this.lamps?.([eye.x, eye.y, eye.z], pt);
    const h = this.grid.hit(
      [eye.x, eye.y, eye.z],
      d.map((q) => q / L),
      this.items?.size ? from : Math.max(from, L - back),
      L + on,
      this.skip,
    );
    if (lamp && (!h || lamp.t * L < h.t)) return { lamp: lamp.it.id, pos: pt.map((v, i) => [eye.x, eye.y, eye.z][i] + d[i] * lamp.t), d };
    // out through a broken window, or against what is left of its glass
    if (!h || (h.mesh.material.userData.window && propOf(h.mesh, h.vert) == null)) return null;
    const { map } = this,
      [x, y, z] = h.pos.map((q, i) => q - h.n[i] * 0.12),
      wall = map.kind(Math.floor(x / map.cell), Math.floor(z / map.cell)) === 'wall',
      prop = propOf(h.mesh, h.vert),
      named = typeof prop === 'string',
      post =
        prop != null
          ? named
            ? null
            : map.props[prop]
          : wall
            ? null
            : map.props.find((p) => PROPS[p.kind].radius > 0 && Math.hypot(p.x - x, p.z - z) < PROPS[p.kind].radius + 0.2);
    const up = y > map.floor(Math.floor(x / map.cell), Math.floor(z / map.cell)) + 0.05,
      family = named
        ? (DECOR[this.items?.get(prop)?.kind]?.family ?? 'wood')
        : this.panes && wall && h.mesh.material.isMeshBasicMaterial
          ? 'glass'
          : surfaceAt(map, x, y, z, up ? post : null);
    if (family === 'water') return null;
    const brick = family === 'stone' && wall && /brick/.test(WALL_SKINS[map.tile(Math.floor(x / map.cell), Math.floor(z / map.cell))] ?? '');
    this.holes.add(
      h.pos,
      h.n,
      brick ? 'brick' : family,
      this.rnd,
      this.fit(h, size * (prop != null ? 0.75 : 1)),
      prop != null ? { prop, mesh: h.mesh, vert: h.vert } : null,
    );
    h.owner = prop;
    h.d = d;
    return h;
  }
  /** a volley; returns what it met of the things the simulation does not know: [{ id, pos, d }] */
  shot(e, eye) {
    const met = [];
    for (const pt of e.air ? [...e.pts, ...e.air] : e.pts) {
      const h = this.cut(eye, pt, (SIZE[e.weapon] ?? 1) * (0.85 + 0.4 * this.rnd()));
      if (!h) continue;
      const id = h.lamp ?? h.owner;
      if (this.items?.has(id)) met.push({ id, pos: h.pos, d: h.d });
    }
    return met;
  }
  /**
   * a burst against a wall blows a real bite out of it: traced along its own flight (`e.d`), from just before the place it burst. (From the eye, a wall she had
   * walked behind since then got the hole: the owner, F9, 2026-12-24.) What did not fly marks the ground under it.
   */
  blast(e) {
    const d = e.d ?? [0, -1, 0],
      back = e.d ? 0.9 : 0.1,
      at = [e.x, e.y, e.z];
    this.cut({ x: e.x - d[0] * back, y: e.y - d[1] * back, z: e.z - d[2] * back }, at, 2.6 + 0.5 * (e.r ?? 3.4), back, e.d ? 0.7 : 1.1, 0);
  }
}
