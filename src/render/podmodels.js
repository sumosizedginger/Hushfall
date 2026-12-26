// The pods that open, one shape for each thing that grows in them (src/engine/pods.js): the little sacs on the floor (Gaunts), the husk a man hangs in
// (Tollbearers), the long amber one with a mouth like a horn (Bellhands), and the pale one with a lantern under it: yours. Shape first, colour second:
// a green room eats a colour. Every part is code-built and wears the painted pod skin. podview.js moves them. Render only.
import * as THREE from 'three';
import { hangFrom } from './models.js';
import { mergeStatic } from './merge.js';

const lam = (o) => new THREE.MeshLambertMaterial(o),
  bas = (o) => new THREE.MeshBasicMaterial(o),
  V2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));

export const SKIN = {
  sacs: { skin: 0xc2d28a, dark: 0x43482e, emissive: 0x1c3608, glow: 0xc2ff5a, light: 0x9cff4a },
  husk: { skin: 0xffffff, dark: 0x9a7aa0, emissive: 0x2a0f30, glow: 0x35d8c4, light: 0x3fffe0 },
  amber: { skin: 0xffb45a, dark: 0x8a5a34, emissive: 0x4a2203, glow: 0xffb83c, light: 0xffa23a },
  grave: { skin: 0xe6dcc0, dark: 0x3c2f2a, emissive: 0x1a1420, glow: 0xe48cff, light: 0xc46aff },
  heavy: { skin: 0xc25a44, dark: 0x2b2724, emissive: 0x2e0a05, glow: 0xff6a3c, light: 0xff7440 },
  kept: { skin: 0xd6e2f4, dark: 0x8792a6, emissive: 0x141c2a, glow: 0xffcf86, light: 0xffc070 },
};
const HUSK = V2([
    [0.001, -1.12],
    [0.24, -0.98],
    [0.47, -0.58],
    [0.56, -0.02],
    [0.46, 0.5],
    [0.3, 0.72],
    [0.2, 0.9],
    [0.06, 0.98],
  ]),
  AMBER = V2([
    [0.001, -1.0],
    [0.17, -0.96],
    [0.3, -0.7],
    [0.36, -0.2],
    [0.27, 0.35],
    [0.3, 0.6],
    [0.16, 0.95],
    [0.05, 1.08],
  ]),
  // a great bell has grown in this one, and the skin has taken its shape
  BELL = V2([
    [0.001, -1.62],
    [0.42, -1.5],
    [0.86, -1.2],
    [1.14, -0.84],
    [0.98, -0.5],
    [0.82, 0.05],
    [0.74, 0.6],
    [0.6, 1.0],
    [0.32, 1.3],
    [0.1, 1.5],
  ]);

// a winding sheet with somebody standing in it: narrow at the feet, wide at the folded arms, a hood. From the ground up
const SHROUD = V2([
  [0.001, -0.1],
  [0.3, 0],
  [0.34, 0.42],
  [0.5, 1.1],
  [0.56, 1.42],
  [0.42, 1.72],
  [0.29, 1.86],
  [0.33, 2.06],
  [0.24, 2.3],
  [0.02, 2.42],
]);

/** a petal of torn skin: one slice of the lathe, its free end ragged, hinged at the crown */
function petal(prof, i, n, mat, top) {
  const w = (Math.PI * 2) / n,
    g = new THREE.LatheGeometry(prof, 3, -w / 2, w),
    at = g.attributes.position,
    lo = prof[0].y,
    hi = prof[prof.length - 1].y;
  for (let k = 0; k < at.count; k++) {
    const y = at.getY(k),
      low = 1 - (y - lo) / (hi - lo), // 0 at the crown, 1 at the tip
      col = Math.floor(k / prof.length),
      tear = low * low * 0.3 * Math.abs(Math.sin(i * 5.1 + col * 2.7));
    at.setXYZ(k, at.getX(k) * (1 - 0.25 * tear), y + tear, at.getZ(k) + 0.1 * low * Math.sin(i * 3.3 + y * 6));
  }
  g.computeVertexNormals();
  const hinge = new THREE.Group();
  hinge.position.y = top;
  hinge.rotation.order = 'YXZ';
  hinge.rotation.y = i * w;
  hinge.add(new THREE.Mesh(g.translate(0, -hi, 0), mat));
  hinge.userData.wide = 0.5 + 0.3 * Math.abs(Math.sin(i * 2.3)); // no two hang the same
  return hinge;
}

/** the head of the one you were: in a keel of its own, so that it can come round after you (podview.js `watch`) */
function watching(g, dark, shared) {
  const head = new THREE.Group(),
    ball = new THREE.SphereGeometry(0.1, 8, 6),
    eye = bas({ color: 0x3fffe0 }),
    put = (m, x, y, z, sx, sy, sz) => {
      const o = new THREE.Mesh(ball, m);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      return o;
    };
  // (each head is two things to draw, its dark and its eyes: a level has a hundred of them)
  const eyes = new THREE.Group(),
    skull = new THREE.Group();
  skull.add(put(dark, 0, 0.07, 0, 0.95, 1.25, 0.6), put(dark, 0, 0.17, 0.005, 1.95, 0.16, 0.7), put(dark, 0, 0.21, 0, 1.05, 0.7, 0.6));
  for (const s of [-1, 1]) eyes.add(put(eye, s * 0.038, 0.08, 0.062, 0.2, 0.14, 0.2));
  for (const part of shared ? [] : [skull, eyes]) {
    mergeStatic(part);
    part.traverse((o) => o.isMesh && (o.userData.keep = true));
    head.add(part);
  }
  head.position.set(-0.02, 0.21, 0.1);
  head.rotation.z = 0.2;
  eyes.visible = !shared;
  g.add(head);
  return { head, eyes: [eyes], turn: 0, parts: [skull, eyes] };
}

/** the heads of all the pods of a level in two draws (a level has a hundred): the two shapes once, and a list of where they are. `views`: the pods, made with `shared` */
export class PodHeads {
  constructor(views) {
    this.rows = [...views].flatMap((v) => (v.heads ?? []).map((h) => ({ v, h, still: false })));
    this.meshes = [];
    if (!this.rows.length) return;
    this.meshes = this.rows[0].h.parts.map((part) => {
      mergeStatic(part);
      const one = part.children[0],
        m = new THREE.InstancedMesh(one.geometry, one.material, this.rows.length);
      m.frustumCulled = false;
      m.userData.keep = true;
      return m;
    });
    this.update();
  }
  /** after the pods are posed: only a head whose pod is `near` (or that has just changed) is put again */
  update(near = () => true) {
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    let moved = false;
    this.rows.forEach((q, i) => {
      const gone = !q.v.body.visible,
        busy = !gone && near(q.v);
      if (q.still && !busy && q.gone === gone) return;
      q.still = !busy;
      q.gone = gone;
      moved = true;
      if (!gone) q.h.head.updateWorldMatrix(true, false);
      this.meshes.forEach((m, k) => m.setMatrixAt(i, gone || (k && !q.h.eyes[0].visible) ? none : q.h.head.matrixWorld));
    });
    if (moved) for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
  }
}

/** somebody is in there: a pale window in the skin with a dark, folded shape against it */
function windowOf(glow, dark, r, y, ang, hat, heads, shared) {
  const g = new THREE.Group(),
    put = (geo, x, py, z, sx = 1, sy = 1, sz = 1, rz = 0) => {
      if (!dark) return; // (nobody in it: only the light)
      const m = new THREE.Mesh(geo, dark);
      m.position.set(x, py, z);
      m.scale.set(sx, sy, sz);
      m.rotation.z = rz;
      g.add(m);
    };
  const pane = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 7), glow);
  pane.scale.set(0.95, 1.85, 0.4);
  g.add(pane);
  const ball = new THREE.SphereGeometry(0.1, 7, 5);
  if (!heads) put(ball, -0.02, 0.28, 0.09, 0.95, 1.25, 0.5, 0.2); // the head, bowed
  put(ball, 0.03, 0.15, 0.09, 0.6, 0.8, 0.5); // the neck
  put(ball, 0.04, 0.0, 0.09, 1.5, 1.7, 0.5, -0.15); // the shoulders and back
  put(ball, 0.05, -0.18, 0.08, 1.35, 1.3, 0.5); // the hips
  put(ball, -0.04, -0.27, 0.09, 1.5, 0.6, 0.5, 0.5); // the knees drawn up
  put(ball, 0.06, -0.4, 0.07, 0.55, 1.2, 0.4, -0.2); // the feet
  put(ball, -0.13, 0.02, 0.1, 0.32, 1.5, 0.4, 0.5); // an arm, the hand flat on the skin
  put(ball, -0.2, 0.14, 0.1, 0.42, 0.5, 0.35);
  if (heads && dark) heads.push({ ang, ...watching(g, dark, shared) });
  else if (hat) {
    put(ball, 0.02, 0.38, 0.1, 1.9, 0.18, 0.5, 0.12);
    put(ball, 0.02, 0.42, 0.09, 1.05, 0.7, 0.5, 0.12);
  }
  g.position.set(Math.sin(ang) * r, y, Math.cos(ang) * r);
  g.rotation.y = ang;
  return g;
}

/** what drips from an opened one (the view keeps one from the start, so that the first pod to tear has its shader: view.js wardrobe) */
export const slimeOf = (look) => lam({ color: SKIN[look].glow, emissive: SKIN[look].glow, emissiveIntensity: 0.35, transparent: true, opacity: 0.8 });
/** what is left under an opened one: strings of slime and a wet patch that shines for a while */
function strings(look, n = 5) {
  const g = new THREE.Group(),
    mat = slimeOf(look);
  for (let i = 0; i < n; i++) {
    const len = 0.5 + 0.75 * Math.abs(Math.sin(i * 4.7 + 1)),
      s = new THREE.Mesh(new THREE.ConeGeometry(0.035, len, 5).rotateX(Math.PI).translate(0, -len / 2, 0), mat);
    s.position.set(0.17 * Math.sin(i * 2.4), 0, 0.17 * Math.cos(i * 2.4));
    g.add(s);
  }
  return fuse(g);
}
function puddle(S, y) {
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 14).rotateX(-Math.PI / 2),
    bas({ color: S.light, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  pool.position.y = y;
  return pool;
}
/** paint on a skin: dark and dirty at the foot, clean at the crown, a bruise here and there, so that it reads as grown in this place */
function grown(geo, foot = 0.3, crown = 1.12) {
  const p = geo.attributes.position,
    c = new Float32Array(p.count * 3);
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  for (let i = 0; i < p.count; i++) {
    const h = (p.getY(i) - min.y) / (max.y - min.y || 1),
      a = Math.atan2(p.getX(i), p.getZ(i)),
      bruise = 0.86 + 0.14 * Math.sin(a * 3 + h * 7) * Math.sin(a * 5 - h * 4),
      k = (foot + (crown - foot) * Math.min(1, h * 1.35) ** 0.8) * bruise;
    c.set([k * (1.06 - 0.06 * h), k * (0.9 + 0.1 * h), k * (0.92 + 0.08 * h)], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

/** the light that stands round every pod of a level while the bell's light is on it (podview.js): one draw for all, and none in between. `v.halo` = its place and `k` */
export class PodHalos {
  constructor(views) {
    this.rows = [...views].filter((v) => v.halo);
    this.meshes = [];
    if (!this.rows.length) return;
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      this.rows.length,
    );
    m.frustumCulled = false;
    m.userData.keep = true;
    m.visible = false;
    m.renderOrder = 5;
    this.rows.forEach((v, i) => m.setColorAt(i, HALO.dark));
    this.meshes.push(m);
  }
  /** after the pods are posed */
  update() {
    const [m] = this.meshes;
    if (!m) return;
    m.visible = this.rows.some((v) => v.halo.k > 0);
    if (!m.visible) return;
    this.rows.forEach((v, i) => {
      const k = v.halo.k;
      if (k > 0) v.halo.updateWorldMatrix(true, false);
      m.setMatrixAt(i, k > 0 ? v.halo.matrixWorld : HALO.none);
      m.setColorAt(i, HALO.now.setHex(v.look === 'grave' ? SKIN.grave.glow : HALO.hex).multiplyScalar(k));
    });
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
}
const HALO = { hex: 0x8affe6, dark: new THREE.Color(0), now: new THREE.Color(), none: new THREE.Matrix4().makeScale(0, 0, 0) };
function haloOf(w, h, y, z = 0) {
  const o = new THREE.Object3D();
  o.scale.set(w, h, w);
  o.position.set(0, y, z);
  return Object.assign(o, { k: 0 });
}

/** one mesh for each material: a pod is a handful of draw calls, not fifty (call it before the group gets a place) */
const fuse = (g) => (mergeStatic(g, { cull: true }), g);

/** the stalk a pod under the open sky hangs from: a bent rib out of the ground, `dir` = which side it stands on */
function stalk(mat, dir, h) {
  const g = new THREE.Group(),
    path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, -h, 0),
      new THREE.Vector3(1.12, -h * 0.6, 0),
      new THREE.Vector3(0.95, -0.5, 0),
      new THREE.Vector3(0.45, 0.02, 0),
      new THREE.Vector3(0, -0.12, 0),
    ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.075, 6), mat));
  for (let i = 0; i < 5; i++) {
    const p = path.getPoint(0.12 + i * 0.16),
      thorn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 5), mat);
    thorn.position.copy(p).add(new THREE.Vector3(0.12, 0.03, 0));
    thorn.rotation.z = -1.1;
    g.add(thorn);
  }
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.75, 5), mat);
    root.position.set(0.95 + 0.25 * Math.cos(i * 1.57 + 0.5), -h + 0.05, 0.25 * Math.sin(i * 1.57 + 0.5));
    root.rotation.set(1.35 * Math.sin(i * 1.57 + 0.5), 0, -1.35 * Math.cos(i * 1.57 + 0.5));
    g.add(root);
  }
  g.rotation.y = { e: 0, n: Math.PI / 2, w: Math.PI, s: -Math.PI / 2 }[dir ?? 'n'];
  return g;
}

/**
 * a pod as podFrom (engine/pods.js) describes it. The group's origin is what it hangs from (a cluster of sacs: the floor). `up`: how far the drawn roof
 * is over the ceiling. `mats`: an object that keeps the painted skins, so that the pods of one level share them. Returns the parts podview.js moves, and
 * `still`: what never moves (stalk, rods, the bed of the sacs), which the caller puts where it likes. What an open pod shows is built by `tear()` when
 * it opens.
 */
export function makeHatchPod(q, tex, { up = 0, dir = 'n', mats = {}, shared = false } = {}) {
  const S = SKIN[q.look],
    group = new THREE.Group(),
    still = new THREE.Group(),
    hang = new THREE.Group(), // what trembles
    body = new THREE.Group(), // what is gone once it is open
    { skin, torn, dark } = (mats[q.look] ??= {
      skin: lam({ map: tex, color: S.skin, emissive: S.emissive, vertexColors: true }),
      torn: lam({ map: tex, color: new THREE.Color(S.skin).multiplyScalar(0.62), emissive: S.emissive, side: THREE.DoubleSide }),
      dark: lam({ map: tex, color: S.dark }),
    }),
    glow = bas({ color: S.glow }), // its own: it breathes and dies with this pod
    v = { look: q.look, group, still, hang, body, petals: [], sacs: [], glow, strings: null, pool: null, light: null, n: q.n, lightAt: 0.9, tear: null };
  group.add(hang);
  hang.add(body);
  if (q.look === 'sacs') return sacs(v, S, q, { skin, torn, dark, glow });
  if (q.look === 'grave') return grave(v, S, { skin, torn, dark, glow });
  const amber = q.look === 'amber',
    bound = q.look === 'heavy',
    prof = amber ? AMBER : bound ? BELL : HUSK,
    mid = -(q.top - q.y), // the middle of the body
    crown = mid + prof[prof.length - 1].y;
  body.add(new THREE.Mesh(grown(new THREE.LatheGeometry(prof, bound ? 16 : amber ? 9 : 11), 0.45), skin));
  if (amber) amberParts(body, dark, glow, tex);
  else if (bound) boundParts(body, dark, glow);
  else huskParts(body, dark, glow, (v.heads = []), shared, q.empty);
  if (q.look === 'kept') body.add(lantern(dark));
  fuse(body).position.y = mid;
  const cords = [
      [0.09, 0.05],
      [-0.08, 0.07],
      [0.01, -0.1],
    ],
    held = new THREE.Group();
  for (const [x, z] of cords) {
    const len = -crown + 0.06,
      c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, len, 5), dark);
    c.position.set(x, -len / 2, z);
    held.add(c);
  }
  hang.add(fuse(held));
  if (!bound) {
    const lo = prof[0].y,
      hi = prof[prof.length - 1].y;
    body.add((v.halo = haloOf(1.2 * Math.max(...prof.map((q) => q.x)), 0.58 * (hi - lo), (lo + hi) / 2)));
  }
  if (q.open) still.add(stalk(dark, dir, q.top - q.floor));
  else hangFrom(still, up, 0.035, cords, dark);
  v.lightAt = mid;
  v.tear = () => {
    const n = amber ? 4 : bound ? 7 : 5;
    for (let i = 0; i < n; i++) v.petals.push(petal(prof, i, n, torn, crown));
    v.strings = strings(v.look);
    v.strings.position.y = crown - 0.05;
    v.pool = puddle(S, (q.under ?? q.floor) - q.top + 0.03);
    hang.add(...v.petals, v.strings);
    group.add(v.pool);
  };
  return v;
}

/** pods on one line: the cord from each to the next, so it can be seen that a shot at one shakes the others (podbell.js) */
export function podCords(pods, reach) {
  const out = new THREE.Group(),
    dark = lam({ color: 0x4a2a58 }),
    vein = bas({ color: SKIN.husk.glow }),
    end = (q) => new THREE.Vector3(q.x, q.look === 'sacs' ? q.floor + 0.45 : q.y + 1.15, q.z);
  for (const [i, a] of pods.entries())
    for (const b of pods.slice(i + 1)) {
      if (Math.hypot(a.x - b.x, a.z - b.z) >= reach) continue;
      const [p, q] = [end(a), end(b)],
        at = (u, dy = 0) =>
          p
            .clone()
            .lerp(q, u)
            .add(new THREE.Vector3(0, dy - 0.55 * Math.sin(Math.PI * u), 0)),
        curve = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((u) => at(u)));
      out.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.05, 5), dark));
      for (let k = 1; k < 7; k++) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055 + 0.02 * (k % 2), 6, 5), vein);
        bead.position.copy(at(k / 7, -0.05));
        out.add(bead);
      }
    }
  return out;
}

/** a cluster of sacs on the floor: as many bursts as creatures, each burst its own few sacs */
function sacs(v, S, q, { skin, torn, dark, glow }) {
  const bed = new THREE.Mesh(new THREE.SphereGeometry(0.72, 11, 5, 0, Math.PI * 2, 0, Math.PI / 2), dark),
    at = [
      [0.02, 0.62, -0.05, 0.4],
      [-0.46, 0.34, 0.12, 0.31],
      [0.45, 0.36, 0.2, 0.33],
      [0.08, 0.26, 0.5, 0.25],
      [-0.2, 0.28, -0.48, 0.27],
    ];
  bed.scale.set(1.1, 0.2, 1);
  v.still.add(bed);
  // roots that crawl out over the floor and up between the sacs
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.3 * Math.sin(i * 5),
      far = 0.95 + 0.4 * Math.abs(Math.sin(i * 2.7)),
      at = (r, y, turn) => new THREE.Vector3(Math.cos(a + turn) * r, y, Math.sin(a + turn) * r),
      path = new THREE.CatmullRomCurve3([
        at(0.12, 0.5 + 0.3 * Math.abs(Math.sin(i)), 0),
        at(0.52, 0.3, 0.12),
        at(0.78, 0.05, 0.3),
        at(far, 0.015, 0.12 * Math.sin(i * 3)),
      ]),
      g = new THREE.TubeGeometry(path, 9, 0.05, 5),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const c = path.getPointAt(Math.floor(j / 6) / 9),
        k = 1.1 - Math.floor(j / 6) / 9;
      p.setXYZ(j, c.x + (p.getX(j) - c.x) * k, c.y + (p.getY(j) - c.y) * k, c.z + (p.getZ(j) - c.z) * k);
    }
    v.still.add(new THREE.Mesh(g, dark));
  }
  for (let k = 0; k < Math.min(q.n, at.length); k++) {
    const full = new THREE.Group();
    for (const [x, y, z, r] of at.filter((_, i) => i % q.n === k)) {
      const sac = new THREE.Mesh(grown(new THREE.SphereGeometry(r, 12, 9)), skin),
        core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 7, 5), glow);
      sac.scale.y = 1.2;
      sac.position.set(x, y, z);
      core.position.set(x * 1.25, y + r * 0.62, z * 1.25 + r * 0.3);
      full.add(sac, core);
    }
    v.sacs.push({ full: fuse(full), cup: null });
    v.hang.add(full);
  }
  v.hang.add((v.halo = haloOf(0.98, 0.9, 0.45, 0.05)));
  // popped: ragged cups
  v.tear = () => {
    v.sacs.forEach((c, k) => {
      c.cup = new THREE.Group();
      for (const [x, y, z, r] of at.filter((_, i) => i % q.n === k)) {
        const cup = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 4, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), torn),
          p = cup.geometry.attributes.position;
        for (let j = 0; j <= 9; j++) {
          const rag = Math.abs(Math.sin((j % 9) * 2.9 + x * 7)); // the rim: torn down in places, folded outward
          p.setXYZ(j, p.getX(j) * (1.05 + 0.3 * rag), p.getY(j) + r * (0.75 * rag - 0.3), p.getZ(j) * (1.05 + 0.3 * rag));
        }
        cup.geometry.computeVertexNormals();
        cup.position.set(x, y, z);
        c.cup.add(cup);
      }
      v.hang.add(fuse(c.cup));
    });
    v.pool = puddle(S, 0.03);
    v.group.add(v.pool);
  };
  return v;
}

/**
 * a grave that has burst from below (a Sexton's, level 5): the slab split and thrown up, the earth heaped round the hole, his spade standing in it, and he himself upright
 * in his winding sheet, bound with bell rope, a light where the face is. Nothing else in the level stands up out of the ground: that is how you know it from across a yard
 */
function grave(v, S, { skin, torn, dark, glow }) {
  const stone = lam({ color: 0x8d8894 }),
    wood = lam({ color: 0x7a5636 }),
    iron = lam({ color: 0x4a4854 }),
    rope = lam({ color: 0xa8875a }),
    put = (to, geo, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(...p);
      o.rotation.set(...r);
      o.scale.set(...s);
      to.add(o);
    };
  // clods round the hole, higher behind
  for (let i = 0; i < 13; i++) {
    const a = i * 0.483 + 0.2 * Math.sin(i * 3),
      r = 0.72 + 0.16 * Math.sin(i * 2.7),
      h = 0.16 + 0.12 * Math.abs(Math.sin(i * 1.9)) + (Math.cos(a) < 0 ? 0.1 : 0);
    put(v.still, new THREE.DodecahedronGeometry(1, 0), dark, [Math.sin(a) * r, h * 0.45, Math.cos(a) * r], [i, i * 2.1, 0], [0.3, h, 0.26]);
  }
  put(v.still, new THREE.CircleGeometry(0.66, 14).rotateX(-Math.PI / 2), bas({ color: 0x0c080c }), [0, 0.035, 0]);
  // the slab, in two: one half thrown over, the other on its edge; and the stone at the head, leaning back
  put(v.still, new THREE.BoxGeometry(0.62, 0.1, 0.86), stone, [-0.98, 0.3, 0.2], [0.1, 0.3, 0.72]);
  put(v.still, new THREE.BoxGeometry(0.56, 0.1, 0.8), stone, [0.98, 0.14, 0.42], [-0.12, -0.4, -0.2]);
  put(v.still, new THREE.BoxGeometry(0.84, 1.1, 0.16), stone, [0.05, 0.5, -0.98], [-0.3, 0.05, 0.1]);
  put(
    v.still,
    new THREE.CylinderGeometry(0.42, 0.42, 0.16, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2),
    stone,
    [-0.0, 1.03, -1.145],
    [-0.3, 0.05, 0.1],
  );
  // the spade he was buried with
  put(v.still, new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), wood, [0.86, 0.95, -0.3], [0.1, 0, -0.2]);
  put(v.still, new THREE.BoxGeometry(0.34, 0.06, 0.06), wood, [1.01, 1.69, -0.23], [0.1, 0, -0.2]);
  put(v.still, new THREE.BoxGeometry(0.28, 0.36, 0.04), iron, [0.7, 0.18, -0.37], [0.1, 0, -0.2]);
  // he
  put(v.body, grown(new THREE.LatheGeometry(SHROUD, 12), 0.34, 1.05), skin, [0, 0, 0], [0, 0, 0], [1, 1, 0.8]);
  // the arms, folded under it
  for (const s of [-1, 1]) put(v.body, grown(new THREE.CapsuleGeometry(0.085, 0.46, 3, 7), 0.34, 1.05), skin, [s * 0.1, 1.24, 0.4], [0.16, 0, s * 1.02]);
  for (const [y, r, t] of [
    [0.3, 0.34, 0.12],
    [0.78, 0.45, -0.16],
    [1.5, 0.555, 0.14],
    [1.86, 0.31, 0],
  ])
    put(v.body, new THREE.TorusGeometry(r, 0.036, 5, 14).rotateX(Math.PI / 2), rope, [0, y, 0], [t, 0, t * 0.6], [1, 1, 0.82]);
  put(v.body, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), rope, [0.12, 0.5, 0.42], [0.08, 0, 0.1]); // its end, with the ringer's knot in it
  put(v.body, new THREE.SphereGeometry(0.075, 7, 6), rope, [0.14, 0.24, 0.44]);
  // the light: a slit over the face, and one down the breast where the sheet has parted
  put(v.body, new THREE.SphereGeometry(0.13, 8, 7), glow, [0, 2.06, 0.185], [0, 0, 0], [0.95, 1.05, 0.6]);
  put(v.body, new THREE.SphereGeometry(0.1, 7, 6), glow, [-0.05, 0.95, 0.3], [0.15, 0, 0.12], [0.5, 3.3, 0.7]);
  put(v.body, new THREE.SphereGeometry(0.1, 7, 6), glow, [0.02, 1.62, -0.35], [-0.2, 0, -0.1], [0.55, 3.0, 0.5]);
  fuse(v.body);
  v.body.add((v.halo = haloOf(0.86, 1.36, 1.2)));
  v.lightAt = 1.3;
  // open: the sheet falls away from him to all sides, and the hole glows
  v.tear = () => {
    for (let i = 0; i < 5; i++) {
      const g = petal(SHROUD, i, 5, torn, 0);
      g.children[0].geometry.translate(0, SHROUD[SHROUD.length - 1].y, 0);
      g.userData.foot = true; // it hangs on by its feet
      v.petals.push(g);
    }
    v.pool = puddle(S, 0.05);
    v.hang.add(...v.petals);
    v.group.add(v.pool);
  };
  return v;
}

/** ribs round it, slits of light between them, and a mouth like his bell */
function amberParts(body, dark, glow, tex) {
  for (const [y, r] of [
    [0.6, 0.31],
    [0.2, 0.32],
    [-0.2, 0.38],
    [-0.6, 0.34],
  ])
    body.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 5, 12).rotateX(Math.PI / 2).translate(0, y, 0), dark));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.4,
      slit = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), glow);
    slit.scale.set(0.65, 4.6, 0.6);
    slit.position.set(Math.sin(a) * 0.3, -0.12, Math.cos(a) * 0.3);
    slit.rotation.y = a;
    body.add(slit);
  }
  const horn = V2([
    [0.09, -0.92],
    [0.13, -1.12],
    [0.3, -1.32],
  ]);
  body.add(new THREE.Mesh(new THREE.LatheGeometry(horn, 10), lam({ map: tex, color: 0xc08a3a, side: THREE.DoubleSide })));
}

/** the radius of a profile at a height */
const wide = (prof, y) => {
  const i = Math.max(
      1,
      prof.findIndex((p) => p.y >= y),
    ),
    [a, b] = [prof[i - 1], prof[i]];
  return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
};
/** bound in iron: three hoops, four straps, a brass lock on both faces that says which key; between the straps the skin has split and something looks out */
function boundParts(body, dark, glow) {
  const brass = lam({ color: 0xe0ac44, emissive: 0x3a2606 }),
    black = bas({ color: 0x070504 }),
    add = (geo, m, x = 0, y = 0, z = 0, ry = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.rotation.y = ry;
      body.add(o);
      return o;
    };
  for (const [y, r] of [
    [-0.84, 0.075],
    [0.02, 0.06],
    [0.72, 0.055],
  ])
    add(new THREE.TorusGeometry(wide(BELL, y) + 0.02, r, 6, 20).rotateX(Math.PI / 2), dark, 0, y);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.785,
      path = new THREE.CatmullRomCurve3(
        [-1.45, -1.15, -0.84, -0.4, 0.1, 0.72, 1.1, 1.4].map((y) => {
          const r = wide(BELL, y) + 0.03;
          return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
        }),
      );
    add(new THREE.TubeGeometry(path, 14, 0.06, 5), dark);
    for (const y of [-0.84, 0.02, 0.72]) {
      const r = wide(BELL, y) + 0.1;
      add(new THREE.IcosahedronGeometry(0.085, 0), dark, Math.sin(a) * r, y, Math.cos(a) * r); // a rivet where they cross
    }
  }
  for (const s of [0, Math.PI]) {
    const r = wide(BELL, 0.02) + 0.1,
      z = Math.cos(s);
    add(new THREE.BoxGeometry(0.42, 0.5, 0.14), brass, 0, 0.0, z * r);
    add(new THREE.TorusGeometry(0.14, 0.04, 5, 10, Math.PI), brass, 0, 0.25, z * r);
    add(new THREE.SphereGeometry(0.062, 8, 6), black, 0, 0.05, z * (r + 0.05));
    add(new THREE.BoxGeometry(0.05, 0.2, 0.06), black, 0, -0.07, z * (r + 0.06));
  }
  for (const s of [Math.PI / 2, -Math.PI / 2]) {
    const x = Math.sin(s);
    for (const [y, h, off] of [
      [-0.42, 0.33, 0.1],
      [0.36, 0.26, -0.08],
    ]) {
      const slit = add(new THREE.SphereGeometry(0.16, 8, 7), glow, x * (wide(BELL, y) - 0.03), y, off);
      slit.scale.set(0.5, (h / 0.16) * 0.9, 0.75);
      slit.rotation.x = 0.35 * Math.sign(off);
    }
    const eye = add(new THREE.SphereGeometry(0.1, 8, 6), black, x * (wide(BELL, 0.36) + 0.035), 0.36, -0.08);
    eye.scale.set(0.5, 1.7, 0.42);
  }
}

/** three windows, and the sinews that hold it shut between them */
function huskParts(body, dark, glow, heads, shared, empty) {
  const shadow = empty ? null : bas({ color: 0x07110f });
  for (let i = 0; i < 3; i++) {
    body.add(windowOf(glow, shadow, 0.44, -0.05, i * 2.094, !!heads, heads, shared));
    const a = i * 2.094 + 1.047,
      path = new THREE.CatmullRomCurve3(
        [
          [0.2, 0.92],
          [0.5, 0.45],
          [0.6, 0],
          [0.5, -0.55],
          [0.12, -1.1],
        ].map(([r, y], k) => new THREE.Vector3(Math.sin(a + 0.12 * k) * r, y, Math.cos(a + 0.12 * k) * r)),
      );
    body.add(new THREE.Mesh(new THREE.TubeGeometry(path, 8, 0.045, 5), dark));
  }
}

/** the lantern you were carrying, still lit */
function lantern(dark) {
  const lamp = new THREE.Group(),
    iron = lam({ color: 0x5a4632 });
  lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4).translate(0, 0.2, 0), dark));
  lamp.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), bas({ color: 0xffdf9a })));
  for (const y of [-0.1, 0.1]) lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 8).translate(0, y, 0), iron));
  lamp.position.set(0.1, -1.36, 0);
  return lamp;
}

/** the light a pod under a roof throws (the yard's own lamps are light enough, and only the nearest few of a level are lit at all) */
export function podLight(look) {
  const l = new THREE.PointLight(SKIN[look].light, 34, 10, 2);
  l.userData.base = 34;
  l.userData.flicker = 'pod';
  return l;
}
