// WHERE A SHOT REALLY LANDED. The simulation stops a pellet in steps of a quarter metre against walls and round posts; the picture has window frames,
// trims, rails, staves. The level's still triangles are filed by the metre they stand on, once, so a pellet can be traced to the very face it met.
// Render only.
import * as THREE from 'three';

const a = new THREE.Vector3(),
  b = new THREE.Vector3(),
  c = new THREE.Vector3();

export class SurfaceGrid {
  constructor(meshes, w, d) {
    this.w = Math.ceil(w);
    this.d = Math.ceil(d);
    this.of = [];
    const cells = new Map();
    for (const mesh of meshes) {
      const g = mesh.geometry,
        pos = g.attributes.position,
        idx = g.index?.array ?? null,
        n = (idx ? idx.length : pos.count) / 3,
        k = this.of.length;
      if (g.drawRange.count === 0) continue;
      mesh.updateWorldMatrix(true, false);
      this.of.push({ mesh, pos, idx, m: mesh.matrixWorld.clone() });
      for (let t = 0; t < n; t++) {
        this.tri(k, t);
        const x0 = Math.floor(Math.min(a.x, b.x, c.x) - 0.01),
          x1 = Math.floor(Math.max(a.x, b.x, c.x) + 0.01),
          z0 = Math.floor(Math.min(a.z, b.z, c.z) - 0.01),
          z1 = Math.floor(Math.max(a.z, b.z, c.z) + 0.01);
        if (x1 < 0 || z1 < 0 || x0 >= this.w || z0 >= this.d || (x1 - x0) * (z1 - z0) > 400) continue;
        for (let z = Math.max(0, z0); z <= Math.min(this.d - 1, z1); z++)
          for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
            const key = z * this.w + x;
            let list = cells.get(key);
            if (!list) cells.set(key, (list = []));
            list.push(k, t);
          }
      }
    }
    this.cells = cells;
  }
  /** the corners of triangle t of mesh k, in the world, into a, b, c */
  tri(k, t) {
    const o = this.of[k];
    [a, b, c].forEach((v, i) => {
      const j = o.idx ? o.idx[t * 3 + i] : t * 3 + i;
      v.fromBufferAttribute(o.pos, j).applyMatrix4(o.m);
    });
  }
  /** the first face from `p` along the unit vector `d`, between t0 and t1 metres: { t, pos, n (toward the shooter), mesh, vert } or null; `skip(mesh, vert)` = not there any more */
  hit(p, d, t0, t1, skip = null) {
    let best = null;
    const seen = new Set();
    for (let s = t0; s <= t1 + 0.25; s += 0.25) {
      const key = Math.floor(p[2] + d[2] * Math.min(s, t1)) * this.w + Math.floor(p[0] + d[0] * Math.min(s, t1));
      if (seen.has(key)) continue;
      seen.add(key);
      if (best && best.t < s - 0.5) break; // (nothing further on is nearer)
      const list = this.cells.get(key);
      if (!list) continue;
      for (let i = 0; i < list.length; i += 2) {
        if (this.of[list[i]].mesh.userData.adrift) continue; // a sunken boat
        this.tri(list[i], list[i + 1]);
        const e1x = b.x - a.x,
          e1y = b.y - a.y,
          e1z = b.z - a.z,
          e2x = c.x - a.x,
          e2y = c.y - a.y,
          e2z = c.z - a.z,
          px = d[1] * e2z - d[2] * e2y,
          py = d[2] * e2x - d[0] * e2z,
          pz = d[0] * e2y - d[1] * e2x,
          det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-9 || (det < 0 && this.of[list[i]].mesh.material.side === THREE.FrontSide)) continue; // (the back of a face is not drawn)
        const sx = p[0] - a.x,
          sy = p[1] - a.y,
          sz = p[2] - a.z,
          u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y,
          qy = sz * e1x - sx * e1z,
          qz = sx * e1y - sy * e1x,
          v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det;
        if (t < t0 || t > t1 || (best && t >= best.t)) continue;
        if (skip?.(this.of[list[i]].mesh, list[i + 1] * 3)) continue;
        const n = [e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x],
          l = Math.hypot(...n) || 1,
          f = (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0 ? -1 : 1) / l;
        best = { t, pos: [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t], n: n.map((q) => q * f), mesh: this.of[list[i]].mesh, vert: list[i + 1] * 3 };
      }
    }
    return best;
  }
}
/** which breakable prop owns this corner of a merged mesh (its place in map.props), or null */
export function propOf(mesh, vert) {
  const parts = mesh.userData.parts;
  if (!parts) return null;
  // (they lie one after the other, thousands of them on a level where everything breaks, and this is asked for every pellet)
  let lo = 0,
    hi = parts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1,
      p = parts[mid];
    if (vert < p.start) hi = mid - 1;
    else if (vert >= p.start + p.count) lo = mid + 1;
    else return p.prop;
  }
  return null;
}
