// THE GUNSMITH'S BENCH (the owner, 2026-12-26: "Make the guns visuals look better while we're at it"). What was wrong was the same on all eight: receivers were shoe boxes,
// stocks were planks, every edge was a razor and every metal shone alike. So the bench makes four things, and the guns are built from them:
//   chamfer(box)  every box a gun is made of has its edges knocked off, and the knocked-off edge is WORN: brighter, where hands and holsters rub the finish away
//   slab          a part cut to a side outline (a receiver, a lock plate, a hammer), its edge broken the same way
//   loft          a part that changes its cross-section along the barrel: a stock with a wrist, a comb and a heel
//   screw, band, trigger  the small things that say somebody made this
// Wear and shade are painted in the corners (the attribute `color`), so they cost nothing to draw. weld() then joins what never moves: more detail, fewer draws.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const WORN = 1.75; // how much brighter an edge is rubbed

/** every corner's brightness: `f(i)` -> 1 as painted, more = worn, less = grimy */
export function shade(geom, f = () => 1) {
  const n = geom.attributes.position.count,
    c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.fill(f(i), i * 3, i * 3 + 3);
  geom.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geom;
}

/** a box with its twelve edges knocked off: six faces a little smaller, twelve worn strips, eight corners. Each face keeps the box's own 0..1 paint */
export function chamfer(w, h, d, r = Math.min(0.0065, 0.2 * Math.min(w, h, d))) {
  const H = [w / 2, h / 2, d / 2],
    pos = [],
    nor = [],
    uv = [],
    col = [];
  const at = (s, a) => s.map((k, i) => k * (H[i] - (i === a ? 0 : r))), // the corner `s` (signs) of the face across axis `a`
    paint = (p, a) => (a === 0 ? [p[2] / d, p[1] / h] : a === 1 ? [p[0] / w, p[2] / d] : [p[0] / w, p[1] / h]).map((x) => x + 0.5);
  const poly = (pts, n, face, k) => {
    const l = Math.hypot(...n),
      N = n.map((x) => x / l),
      e = (i, j) => pts[j].map((x, q) => x - pts[i][q]),
      [u, v] = [e(0, 1), e(0, 2)],
      cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      list = cross[0] * n[0] + cross[1] * n[1] + cross[2] * n[2] < 0 ? [...pts].reverse() : pts;
    for (let i = 1; i + 1 < list.length; i++)
      for (const p of [list[0], list[i], list[i + 1]]) {
        pos.push(...p);
        nor.push(...N);
        uv.push(...paint(p, face));
        col.push(k, k, k);
      }
  };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const [b, c] = [(a + 1) % 3, (a + 2) % 3],
      put = (sa, sb, sc) => {
        const s = [0, 0, 0];
        s[a] = sa;
        s[b] = sb;
        s[c] = sc;
        return s;
      };
    for (const s of S) {
      const n = put(s, 0, 0);
      poly(
        [put(s, -1, -1), put(s, 1, -1), put(s, 1, 1), put(s, -1, 1)].map((q) => at(q, a)),
        n,
        a,
        1,
      ); // a face
      for (const t of S) {
        const [p, q] = [put(s, t, -1), put(s, t, 1)];
        poly([at(p, a), at(q, a), at(q, b), at(p, b)], put(s, t, 0), a, WORN); // the strip between face a and face b
      }
    }
  }
  for (const x of S)
    for (const y of S)
      for (const z of S)
        poly(
          [0, 1, 2].map((a) => at([x, y, z], a)),
          [x, y, z],
          0,
          WORN * 1.1,
        );
  const g = new THREE.BufferGeometry();
  for (const [name, a, k] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['uv', uv, 2],
    ['color', col, 3],
  ])
    g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
  return g;
}

/** a part cut from plate: `pts` = its side outline as [z, y], `w` thick across the gun, its edges broken by `r`. Paint: along the part and up it, as on a box's side */
export function slab(K, cell, pts, w, { r = Math.min(0.006, w * 0.3), x = 0, curve = 1, m } = {}) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))),
    g = new THREE.ExtrudeGeometry(shape, {
      depth: w - 2 * r,
      bevelEnabled: true,
      bevelThickness: r,
      bevelSize: r,
      bevelOffset: -r,
      bevelSegments: curve,
      curveSegments: 10,
    });
  g.translate(0, 0, -(w - 2 * r) / 2);
  g.rotateY(Math.PI / 2); // the outline's -z runs down the barrel, its thickness across the gun
  g.computeBoundingBox();
  const b = g.boundingBox,
    p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) - b.min.z) / (b.max.z - b.min.z), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  shade(g, (i) => (Math.abs(n.getX(i)) > 0.15 && Math.abs(n.getX(i)) < 0.96 ? WORN : 1));
  const o = K.G(g, cell, m);
  o.position.x = x;
  return o;
}

/**
 * a part that changes shape along the gun: `at` = stations [z, y of the middle, half its width, half its height], front to back; `sq` = how square its section is (2 round,
 * 4 a rounded box); `grain` = which strip of the paint it wears. Closed at both ends. Paint: the grain runs along it, light on top.
 */
export function loft(K, cell, at, { sq = 2.8, sides = 22, m, steps = 5, grain = [0, 1] } = {}) {
  const line = [];
  for (let i = 0; i + 1 < at.length; i++)
    for (let k = 0; k < steps; k++) {
      const t = k / steps,
        P = [at[Math.max(0, i - 1)], at[i], at[i + 1], at[Math.min(at.length - 1, i + 2)]];
      line.push(
        at[i].map((_, q) =>
          q === 0
            ? P[1][0] + (P[2][0] - P[1][0]) * t
            : THREE.MathUtils.clamp(
                hermite(
                  P.map((s) => s[q]),
                  t,
                ),
                Math.min(P[1][q], P[2][q]),
                Math.max(P[1][q], P[2][q]),
              ),
        ),
      );
    }
  line.push(at.at(-1));
  const [z0, z1] = [at[0][0], at.at(-1)[0]],
    pos = [],
    uv = [],
    idx = [],
    n = sides + 1,
    pw = (v) => Math.sign(v) * Math.abs(v) ** (2 / sq);
  for (const [z, y, hw, hh] of line)
    for (let j = 0; j < n; j++) {
      const a = (j / sides) * Math.PI * 2,
        [c, s] = [pw(Math.cos(a)), pw(Math.sin(a))];
      pos.push(hw * c, y + hh * s, z);
      uv.push((z - z0) / (z1 - z0), grain[0] + (grain[1] - grain[0]) * (0.5 + 0.5 * s));
    }
  for (let i = 0; i + 1 < line.length; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * n + j;
      idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry();
  // the two ends: their own corners, so the edge stays an edge
  for (const [k, flip] of [
    [0, true],
    [line.length - 1, false],
  ]) {
    const c = pos.length / 3;
    pos.push(0, line[k][1], line[k][0]);
    uv.push(0.5, 0.5);
    for (let j = 0; j < n; j++) {
      const q = (k * n + j) * 3;
      pos.push(pos[q], pos[q + 1], pos[q + 2]);
      uv.push(0.5 + (0.4 * pos[q]) / line[k][2], uv[(k * n + j) * 2 + 1]);
      if (j < sides) idx.push(...(flip ? [c, c + j + 2, c + j + 1] : [c, c + j + 1, c + j + 2]));
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal; // the seam along the side: both copies of a corner look the same way
  for (let i = 0; i < line.length; i++) {
    const [a, b] = [i * n, i * n + sides],
      v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    for (const q of [a, b]) N.setXYZ(q, v.x, v.y, v.z);
  }
  const ends = line.length * n;
  shade(g, (i) => (i >= ends ? 0.8 : 0.82 + (0.26 * (uv[i * 2 + 1] - grain[0])) / (grain[1] - grain[0]))); // (rubbed on top, darker underneath)
  return K.G(g, cell, m);
}
const hermite = ([a, b, c, d], t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

export const SLOT = new THREE.MeshBasicMaterial({ color: 0x0c0a0a });
/** a slotted screw on the side of the gun (`s` = which side), no two turned alike */
export function screw(K, g, s, x, y, z, r = 0.0075, cell = 15) {
  const head = K.G(new THREE.CylinderGeometry(r * 0.86, r, r * 0.7, 12), cell),
    slot = new THREE.Mesh(new THREE.BoxGeometry(r * 0.24, r * 0.12, r * 1.4), SLOT);
  shade(head.geometry, () => 1.5);
  head.rotation.z = -s * (Math.PI / 2);
  head.position.set(s * x, y, z);
  slot.rotation.set(Math.abs(Math.sin(y * 911 + z * 377 + s)) * 3, 0, -s * (Math.PI / 2));
  slot.position.set(s * (x + r * 0.36), y, z);
  g.add(head, slot);
}
/** a turned metal band round a barrel at `z`: two lips and a groove, not a doughnut */
export function band(K, cell, r, z, { w = 0.03, y = 0, h = 0.008 } = {}) {
  const e = h * 0.35,
    pts = [
      [r * 0.96, -w / 2],
      [r + h - e, -w / 2],
      [r + h, -w / 2 + e],
      [r + h, -w * 0.18],
      [r + h * 0.45, -w * 0.12],
      [r + h * 0.45, w * 0.12],
      [r + h, w * 0.18],
      [r + h, w / 2 - e],
      [r + h - e, w / 2],
      [r * 0.96, w / 2],
    ];
  return turned(K, cell, pts, z, y);
}
/** a turned part lying along the barrel: `pts` = [radius, how far BACK from z] (hard corners stay hard) */
export function turned(K, cell, pts, z, y = 0, m) {
  const parts = [],
    ys = pts.map((p) => p[1]),
    [y0, y1] = [Math.min(...ys), Math.max(...ys)]; // (a horn's profile folds back on itself: its ends are not its extremes)
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      l = new THREE.LatheGeometry([new THREE.Vector2(Math.max(a[0], 1e-4), a[1]), new THREE.Vector2(Math.max(b[0], 1e-4), b[1])], 24),
      short = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.006;
    for (let q = 0; q < l.attributes.uv.count; q++) {
      const t = l.attributes.uv.getX(q) * Math.PI * 2; // the paint's light side is up, wherever the part was turned
      l.attributes.uv.setXY(q, (l.attributes.position.getY(q) - y0) / (y1 - y0 || 1), 0.5 + 0.5 * -Math.cos(t));
    }
    shade(l, () => (short ? WORN : 1));
    parts.push(l);
  }
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  g.rotateX(Math.PI / 2); // +y of the lathe is now +z, back along the gun
  const o = K.G(g, cell, m);
  o.position.set(0, y, z);
  return o;
}
/** a trigger in its guard, below the frame at [z, y] */
export function trigger(K, g, z, y, { cell = 15, k = 1 } = {}) {
  const t = K.G(new THREE.TorusGeometry(0.026 * k, 0.0045, 6, 12, 1.5), cell);
  t.rotation.set(0, Math.PI / 2, 0.6);
  t.position.set(0, y - 0.018 * k, z - 0.024 * k);
  g.add(t);
}

/** join what never moves: in every group, the meshes of one paint become one mesh. `keep` = objects the gun moves or hides by name */
export function weld(root, mat, keep = new Set()) {
  const all = [];
  root.traverse((o) => all.push(o));
  for (const o of all) {
    const list = o.children.filter((m) => m.isMesh && m.material === mat && m.visible && !keep.has(m) && !m.children.length);
    if (list.length < 2) continue;
    const parts = list.map((m) => {
      m.updateMatrix();
      const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return q.applyMatrix4(m.matrix);
    });
    const one = mergeGeometries(parts);
    parts.forEach((q) => q.dispose());
    if (!one) continue;
    for (const m of list) {
      o.remove(m);
      m.geometry.dispose();
    }
    o.add(new THREE.Mesh(one, mat));
  }
}
/** weld a finished gun: everything its reload, its action or its light takes hold of stays loose */
export function weldRig(rig) {
  if (!rig.parts && !rig.sights) return;
  const keep = new Set(),
    mats = new Set(),
    hold = (o) => (o?.isObject3D ? keep.add(o) : Array.isArray(o) ? o.forEach(hold) : 0);
  Object.values(rig.parts ?? {}).forEach(hold);
  [rig.pump, rig.spin, rig.bolt, rig.core].forEach(hold);
  rig.group.traverse((o) => o.isMesh && o.material.userData.atlas === 'guns' && mats.add(o.material));
  mats.add(SLOT); // (every screw's slot was a draw of its own)
  for (const m of mats) weld(rig.group, m, keep);
}
