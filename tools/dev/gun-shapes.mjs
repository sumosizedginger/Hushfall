// THE WEAPONS OF THE STRIP, TRACED FROM THE WEAPONS THEMSELVES. Every gun is built as the game builds it (without the hands), looked at from its right side, and its outline and
// the faces that catch the light from above are written down as two flat shapes: what a sign cutter would make of it. No browser, no picture file: the page gets two paths a gun.
//   node tools/dev/gun-shapes.mjs <out.js> [preview.png]     (the game's own copy: src/game/gunshapes.js; run it again when a gun's model changes)
import * as THREE from 'three';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { makeFlareCannon, makeScattergun } from '../../src/render/models.js';
import { makeRivetDriver } from '../../src/render/models_rivet.js';
import { makeHarpoonRifle } from '../../src/render/models_harpoon.js';
import { makeArcLamp } from '../../src/render/models_arc.js';
import { makeCarbine } from '../../src/render/models_carbine.js';
import { makeMortar } from '../../src/render/models_mortar.js';
import { makeLineThrower } from '../../src/render/models_rocket.js';
import { makeFork } from '../../src/render/models_fork.js';
import { MELEE_MAKERS } from '../../src/render/models_melee.js';

const GUNS = {
  flare: makeFlareCannon,
  scattergun: makeScattergun,
  rivet: makeRivetDriver,
  harpoon: makeHarpoonRifle,
  arc: makeArcLamp,
  carbine: makeCarbine,
  linethrower: makeLineThrower,
  fork: makeFork,
  mortar: makeMortar,
};
const K = 6, // pixels to a unit of the drawing
  W = 100, // the drawing's box, in units
  H = 40;

/** every visible triangle of a group, in its own space */
function triangles(root) {
  const out = [];
  root.updateMatrixWorld(true);
  const walk = (o) => {
    if (!o.visible) return;
    const m = o.material;
    if (o.isMesh && !(m.transparent && (m.opacity < 0.6 || m.blending === THREE.AdditiveBlending)) && m.blending !== THREE.AdditiveBlending) {
      const g = o.geometry,
        p = g.attributes.position,
        ix = g.index,
        n = ix ? ix.count : p.count,
        v = (i) => new THREE.Vector3().fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
      for (let i = 0; i + 2 < n; i += 3) out.push([v(i), v(i + 1), v(i + 2)]);
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  return out;
}
/** the direction in which a cloud of points is longest (power iteration on its spread) */
function longest(pts, off = null) {
  const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
  let d = new THREE.Vector3(0.3, 0.7, 0.5);
  for (let k = 0; k < 40; k++) {
    const s = new THREE.Vector3();
    for (const p of pts) {
      const q = p.clone().sub(c);
      if (off) q.addScaledVector(off, -q.dot(off));
      s.addScaledVector(q, q.dot(d));
    }
    d = s.normalize();
  }
  return d;
}
function draw(tris, right, up) {
  const out = right.clone().cross(up), // toward the eye
    P = tris.map((t) => t.map((v) => [v.dot(right), v.dot(up), v.dot(out)])),
    xs = P.flat().map((q) => q[0]),
    ys = P.flat().map((q) => q[1]),
    lo = [xs.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.min(a, b))],
    hi = [xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.max(a, b))],
    k = Math.min((W - 4) / (hi[0] - lo[0]), (H - 4) / (hi[1] - lo[1])) * K,
    w = W * K,
    h = H * K,
    ox = (w - (hi[0] - lo[0]) * k) / 2,
    oy = (h - (hi[1] - lo[1]) * k) / 2,
    zb = new Float32Array(w * h).fill(-1e9),
    mask = new Uint8Array(w * h),
    lit = new Uint8Array(w * h),
    light = right.clone().multiplyScalar(0.25).addScaledVector(up, 0.86).addScaledVector(out, 0.35).normalize();
  tris.forEach((t, i) => {
    const n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).normalize();
    if (n.dot(out) < 0) n.negate();
    const on = n.dot(light) > 0.62,
      [a, b, c] = P[i].map(([x, y, z]) => [ox + (x - lo[0]) * k, h - oy - (y - lo[1]) * k, z]),
      area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-6) return;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
        const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area,
          v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area,
          s = 1 - u - v;
        if (u < -0.02 || v < -0.02 || s < -0.02) continue;
        const z = u * a[2] + v * b[2] + s * c[2],
          j = y * w + x;
        mask[j] = 1;
        if (z > zb[j]) ((zb[j] = z), (lit[j] = on ? 1 : 0));
      }
  });
  return { w, h, mask, lit };
}
/** thick or thin by `r` pixels: a sign is cut with a saw, and hairs do not survive it */
function grow(m, w, h, r, val = 1) {
  const o = new Uint8Array(m);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (m[y * w + x] === val)
        for (let j = -r; j <= r; j++)
          for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) o[(y + j) * w + x + i] = val;
  return o;
}
/** the outlines of a mask as closed loops, walked along the pixel edges, then straightened */
function trace(m, w, h, eps, least) {
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1,
    next = new Map(),
    add = (a, b) => (next.get(a) ?? next.set(a, []).get(a)).push(b),
    id = (x, y) => y * (w + 1) + x;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (at(x, y)) {
        if (!at(x, y - 1)) add(id(x, y), id(x + 1, y));
        if (!at(x + 1, y)) add(id(x + 1, y), id(x + 1, y + 1));
        if (!at(x, y + 1)) add(id(x + 1, y + 1), id(x, y + 1));
        if (!at(x - 1, y)) add(id(x, y + 1), id(x, y));
      }
  const loops = [];
  for (const start of next.keys())
    while (next.get(start)?.length) {
      const loop = [];
      let c = start;
      do {
        loop.push([c % (w + 1), Math.floor(c / (w + 1))]);
        c = next.get(c).pop();
      } while (c !== start && next.get(c)?.length);
      let A = 0;
      loop.forEach(([x, y], i) => {
        const [u, v] = loop[(i + 1) % loop.length];
        A += x * v - u * y;
      });
      if (Math.abs(A) / 2 < least) continue;
      const far = loop.reduce(
        (b, p, i) => (Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]) > Math.hypot(loop[b][0] - loop[0][0], loop[b][1] - loop[0][1]) ? i : b),
        0,
      );
      loops.push([...thin(loop.slice(0, far + 1), eps).slice(0, -1), ...thin([...loop.slice(far), loop[0]], eps).slice(0, -1)]);
    }
  return loops;
}
function thin(l, eps) {
  if (l.length < 3) return l;
  const [a, b] = [l[0], l.at(-1)],
    len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let best = 0,
    at = 0;
  for (let i = 1; i < l.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - l[i][1]) - (a[0] - l[i][0]) * (b[1] - a[1])) / len;
    if (d > best) ((best = d), (at = i));
  }
  return best <= eps ? [a, b] : [...thin(l.slice(0, at + 1), eps).slice(0, -1), ...thin(l.slice(at), eps)];
}
const path = (loops) => loops.map((l) => 'M' + l.map(([x, y]) => `${+(x / K).toFixed(1)} ${+(y / K).toFixed(1)}`).join(' ') + 'z').join('');

const shapes = {},
  shots = [];
for (const [id, make] of [...Object.entries(GUNS), ...Object.entries(MELEE_MAKERS)]) {
  let tris,
    right = new THREE.Vector3(0, 0, -1),
    up = new THREE.Vector3(0, 1, 0);
  if (GUNS[id]) {
    const rig = make(null, null, { hands: false });
    if (rig.flash) rig.flash.visible = false;
    tris = triangles(rig.group);
  } else {
    const rig = make(null);
    rig.anim({ a: 0, b: 0, c: 0, t: 0 });
    if (id !== 'fists') for (const g of rig.gloves ?? []) g.parent?.remove(g);
    const m = id === 'fists' ? (rig.gloves?.[0] ?? rig.group) : (rig.hold ?? rig.group);
    m.removeFromParent();
    m.position.set(0, 0, 0);
    m.rotation.set(0, 0, 0);
    tris = triangles(m);
    if (id === 'chainsaw') [right, up] = [up, new THREE.Vector3(0, 0, 1)];
    else {
      const pts = tris.flat();
      right = longest(pts);
      up = longest(pts, right);
      up.addScaledVector(right, -up.dot(right)).normalize();
    }
  }
  const d = draw(tris, right, up),
    r = 3,
    body = grow(grow(d.mask, d.w, d.h, r + 2), d.w, d.h, r, 0),
    inner = grow(d.mask, d.w, d.h, 5, 0),
    lit = grow(
      grow(
        d.lit.map((v, i) => v & inner[i]),
        d.w,
        d.h,
        3,
      ),
      d.w,
      d.h,
      3,
      0,
    );
  // (two gloves on two sleeves are two sticks from the side: this one is drawn by hand, a fist seen from its knuckles)
  if (id === 'fists') {
    shapes[id] = [
      'M31 37 31 27 27 22 27 13 30 9 35 8 37 5 43 4 47 5 52 4 57 6 60 7 65 8 68 12 69 21 66 27 65 37z',
      'M31 12 36 11 36 19 31 19zM39 8 45 7 45 18 39 18zM48 8 54 8 54 18 48 18zM57 10 63 11 64 18 57 18zM33 23 49 22 50 26 36 27z',
    ];
    continue;
  }
  shapes[id] = [path(trace(body, d.w, d.h, 1.6, 60)), path(trace(lit, d.w, d.h, 1.6, 110))];
  shots.push({ id, d: { ...d, mask: body, lit } });
  console.log(id.padEnd(12), tris.length, 'triangles', shapes[id].map((s) => s.length).join(' + '), 'characters');
}
const [out, png] = process.argv.slice(2);
fs.writeFileSync(
  out,
  `// WRITTEN BY tools/dev/gun-shapes.mjs from the models of the weapons themselves: [the outline, the faces that catch the light], in a box of ${W} x ${H}. Not by hand.\n// prettier-ignore\nexport const GUN_SHAPES = {\n${Object.entries(
    shapes,
  )
    .map(([id, [a, b]]) => `  ${id}: [\n${[a, b].map((s) => (s.match(/.{1,150}/g) ?? ['']).map((l) => `    '${l}'`).join(' +\n')).join(',\n')},\n  ],`)
    .join('\n')}\n};\n`,
);
if (png) {
  const cols = 3,
    { w, h } = shots[0].d,
    rows = Math.ceil(shots.length / cols),
    p = new PNG({ width: w * cols, height: h * rows });
  for (let i = 0; i < p.data.length; i += 4) p.data.set([58, 48, 60, 255], i);
  shots.forEach(({ d }, n) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (d.mask[y * w + x])
          p.data.set(d.lit[y * w + x] ? [239, 228, 200, 255] : [12, 9, 12, 255], ((Math.floor(n / cols) * h + y) * w * cols + (n % cols) * w + x) * 4);
  });
  fs.writeFileSync(png, PNG.sync.write(p));
}
