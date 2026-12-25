// Rays against a built level, in node: the light bake (tools/bake-light.mjs) and the offline pictures (tools/dev/rast-scene.mjs) share it. No GPU.
import * as THREE from 'three';
import fs from 'node:fs';
import { PNG } from 'pngjs';

const pngs = {};
export const pngOf = (n) => (pngs[n] ??= PNG.sync.read(fs.readFileSync(`assets/baked/${n}.png`)));
export const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** textures by name, made when first asked for */
export const nodeTextures = () =>
  new Proxy(
    {},
    {
      get(t, n) {
        if (typeof n !== 'string' || n.startsWith('light_')) return t[n];
        if (!t[n] && fs.existsSync(`assets/baked/${n}.png`)) {
          t[n] = new THREE.Texture();
          t[n].name = n;
          t[n].wrapS = t[n].wrapT = THREE.RepeatWrapping;
        }
        return t[n];
      },
    },
  );
const means = {};
/** a painting's mean colour, linear */
export function meanOf(name) {
  if (means[name]) return means[name];
  const p = pngOf(name),
    s = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < p.data.length; i += 4 * 37) {
    for (let k = 0; k < 3; k++) s[k] += lin(p.data[i + k] / 255);
    n++;
  }
  return (means[name] = s.map((v) => v / n));
}

/** every solid triangle under `root`: positions (9 a triangle), normals (3), albedo (3), light it gives off (3) */
export function gather(root, { skip = () => false } = {}) {
  root.updateMatrixWorld(true);
  const P = [],
    N = [],
    A = [],
    E = [],
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    n = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || skip(o)) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    const m = o.material;
    if (Array.isArray(m) || m.transparent || m.isShaderMaterial || m.blending === THREE.AdditiveBlending) return;
    const g = o.geometry,
      pos = g.attributes.position,
      col = m.vertexColors ? g.attributes.color : null,
      idx = g.index,
      tone = m.map?.name ? meanOf(m.map.name) : [1, 1, 1],
      base = [m.color.r * tone[0], m.color.g * tone[1], m.color.b * tone[2]],
      basic = m.isMeshBasicMaterial;
    for (let i = 0, k = idx ? idx.count : pos.count; i + 2 < k; i += 3) {
      const q = [0, 1, 2].map((j) => (idx ? idx.getX(i + j) : i + j));
      a.fromBufferAttribute(pos, q[0]).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(pos, q[1]).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(pos, q[2]).applyMatrix4(o.matrixWorld);
      n.crossVectors(b.clone().sub(a), c.clone().sub(a));
      if (n.lengthSq() < 1e-10) continue;
      n.normalize();
      P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      N.push(n.x, n.y, n.z);
      const v = [0, 1, 2].map(
        (h) => base[h] * (col ? (col.array[q[0] * col.itemSize + h] + col.array[q[1] * col.itemSize + h] + col.array[q[2] * col.itemSize + h]) / 3 : 1),
      );
      A.push(...(basic ? [0.05, 0.05, 0.05] : v.map((x) => Math.min(0.85, x))));
      E.push(...(basic && !m.userData.window ? v.map((x) => Math.min(3, x)) : [0, 0, 0]));
    }
  });
  return { P: Float32Array.from(P), N: Float32Array.from(N), A: Float32Array.from(A), E: Float32Array.from(E) };
}

/** a box tree over the triangles, flat arrays (shared by the workers) */
export function buildTree(P) {
  const n = P.length / 9,
    order = Uint32Array.from({ length: n }, (_, i) => i),
    mid = new Float32Array(n * 3),
    box = [],
    node = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) mid[i * 3 + k] = (P[i * 9 + k] + P[i * 9 + 3 + k] + P[i * 9 + 6 + k]) / 3;
  const make = (from, to) => {
    const id = node.length / 2,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9],
      ml = [1e9, 1e9, 1e9],
      mh = [-1e9, -1e9, -1e9];
    node.push(0, 0);
    for (let i = from; i < to; i++)
      for (let k = 0; k < 3; k++) {
        const t = order[i];
        for (let v = 0; v < 9; v += 3) {
          lo[k] = Math.min(lo[k], P[t * 9 + v + k]);
          hi[k] = Math.max(hi[k], P[t * 9 + v + k]);
        }
        ml[k] = Math.min(ml[k], mid[t * 3 + k]);
        mh[k] = Math.max(mh[k], mid[t * 3 + k]);
      }
    box.push(...lo, ...hi);
    if (to - from <= 4) {
      node[id * 2] = from;
      node[id * 2 + 1] = -(to - from);
      return id;
    }
    const ax = [0, 1, 2].sort((x, y) => mh[y] - ml[y] - (mh[x] - ml[x]))[0],
      part = Array.from(order.subarray(from, to)).sort((x, y) => mid[x * 3 + ax] - mid[y * 3 + ax]);
    order.set(part, from);
    const h = (from + to) >> 1;
    make(from, h);
    node[id * 2] = make(h, to);
    node[id * 2 + 1] = 1;
    return id;
  };
  make(0, n);
  // the triangles in leaf order, as corner + two edges
  const T = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) {
    const t = order[i] * 9;
    for (let k = 0; k < 3; k++) {
      T[i * 9 + k] = P[t + k];
      T[i * 9 + 3 + k] = P[t + 3 + k] - P[t + k];
      T[i * 9 + 6 + k] = P[t + 6 + k] - P[t + k];
    }
  }
  return { T, order, box: Float32Array.from(box), node: Int32Array.from(node) };
}

/** hit(ox, oy, oz, dx, dy, dz, far, any): the distance (or -1); `hit.tri` = the triangle (its number in gather's arrays) */
export function tracer({ T, order, box, node }) {
  const stack = new Int32Array(64);
  const hit = (ox, oy, oz, dx, dy, dz, far, any) => {
    let best = far,
      tri = -1,
      sp = 0;
    const ix = 1 / (dx || 1e-9),
      iy = 1 / (dy || 1e-9),
      iz = 1 / (dz || 1e-9);
    stack[sp++] = 0;
    while (sp) {
      const id = stack[--sp],
        b = id * 6;
      let t0 = (box[b] - ox) * ix,
        t1 = (box[b + 3] - ox) * ix;
      let lo = Math.min(t0, t1),
        hi = Math.max(t0, t1);
      t0 = (box[b + 1] - oy) * iy;
      t1 = (box[b + 4] - oy) * iy;
      lo = Math.max(lo, Math.min(t0, t1));
      hi = Math.min(hi, Math.max(t0, t1));
      t0 = (box[b + 2] - oz) * iz;
      t1 = (box[b + 5] - oz) * iz;
      lo = Math.max(lo, Math.min(t0, t1));
      hi = Math.min(hi, Math.max(t0, t1));
      if (hi < Math.max(lo, 0) || lo > best) continue;
      const k = node[id * 2 + 1];
      if (k > 0) {
        stack[sp++] = node[id * 2];
        stack[sp++] = id + 1;
        continue;
      }
      for (let i = node[id * 2], e = i - k; i < e; i++) {
        const t = i * 9,
          e1x = T[t + 3],
          e1y = T[t + 4],
          e1z = T[t + 5],
          e2x = T[t + 6],
          e2y = T[t + 7],
          e2z = T[t + 8],
          px = dy * e2z - dz * e2y,
          py = dz * e2x - dx * e2z,
          pz = dx * e2y - dy * e2x,
          det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-9 && det < 1e-9) continue;
        const f = 1 / det,
          sx = ox - T[t],
          sy = oy - T[t + 1],
          sz = oz - T[t + 2],
          u = f * (sx * px + sy * py + sz * pz);
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y,
          qy = sz * e1x - sx * e1z,
          qz = sx * e1y - sy * e1x,
          v = f * (dx * qx + dy * qy + dz * qz);
        if (v < 0 || u + v > 1) continue;
        const d = f * (e2x * qx + e2y * qy + e2z * qz);
        if (d > 0.004 && d < best) {
          if (hit.skip?.has(order[i])) continue; // (triangles somebody asks us to look past: float-hunt.mjs)
          best = d;
          tri = order[i];
          if (any) {
            hit.tri = tri;
            return d;
          }
        }
      }
    }
    hit.tri = tri;
    return tri < 0 ? -1 : best;
  };
  return hit;
}
