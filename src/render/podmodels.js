// The pods that open, one shape for each thing that grows in them (src/engine/pods.js): the little sacs on the floor (Gaunts), the husk a man hangs in
// (Tollbearers), the long amber one with a mouth like a horn (Bellhands), and the pale one with a lantern under it: yours. Shape first, colour second:
// a green room eats a colour. Every part is code-built and wears the painted pod skin. podview.js moves them. Render only.
import * as THREE from 'three';
import { hangFrom } from './models.js';
import { mergeStatic } from './merge.js';
import { snowdrops } from './snowdrops.js';
import { bas, bud, lam, leafGeo, lit, petalGeo, rosette, sheet, V2, veined, vine } from './bloom.js';

export const SKIN = {
  sacs: { skin: 0xc2d28a, dark: 0x43482e, emissive: 0x1c3608, glow: 0xc2ff5a, light: 0x9cff4a },
  husk: { skin: 0xffffff, dark: 0x9a7aa0, emissive: 0x2a0f30, glow: 0x35d8c4, light: 0x3fffe0 },
  amber: { skin: 0xffb45a, dark: 0x8a5a34, emissive: 0x4a2203, glow: 0xffb83c, light: 0xffa23a },
  grave: { skin: 0xe6dcc0, dark: 0x3c2f2a, emissive: 0x1a1420, glow: 0xe48cff, light: 0xc46aff },
  heavy: { skin: 0xc25a44, dark: 0x2b2724, emissive: 0x2e0a05, glow: 0xff6a3c, light: 0xff7440 },
  float: { skin: 0x7fd0c4, dark: 0x3d5a66, emissive: 0x06302c, glow: 0x9dfff0, light: 0x62ffe0, pale: 0.8 },
  spear: { skin: 0xb9a0c8, dark: 0x4b3a55, emissive: 0x1c1030, glow: 0xffe9b0, light: 0xffdf9a },
  ribcage: { skin: 0xc4453a, dark: 0xd8cdb4, emissive: 0x300806, glow: 0xff7a5a, light: 0xff5a44 },
  snowdrops: { skin: 0xf2f0ea, dark: 0x4d7a5a, emissive: 0x20281c, glow: 0xb8ffc8, light: 0xa8ffbc, pale: 0.9 },
  kept: { skin: 0xd6e2f4, dark: 0x8792a6, emissive: 0x141c2a, glow: 0xffcf86, light: 0xffc070 },
};
export const HUSK = V2([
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

/** what each kind of opened pod falls into: how far its tips bend back, how torn it is */
const FALL = {
  husk: { rag: 0.35, curl: 0.55 },
  amber: { rag: 0.2, curl: 0.9 },
  heavy: { rag: 0.55, curl: 0.2 },
  grave: { rag: 0.4, curl: 0.1 },
  spear: { rag: 0.1, curl: 0, nv: 30 },
};
/** a petal of an opened one, hinged at the crown (`foot`: at the ground) */
function petal(prof, i, n, mat, top, look, foot = false) {
  const hinge = new THREE.Group();
  hinge.position.y = top;
  hinge.rotation.order = 'YXZ';
  hinge.rotation.y = (i * Math.PI * 2) / n;
  hinge.add(new THREE.Mesh(petalGeo(prof, i, n, { ...(FALL[look] ?? FALL.husk), foot }), mat));
  hinge.userData.wide = 0.5 + 0.3 * Math.abs(Math.sin(i * 2.3)); // no two hang the same
  if (foot) hinge.userData.foot = true;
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

/**
 * how somebody hangs in there: [x, y, z, sx, sy, sz, turn] of each lump under the head. Until 2026-12-30 every pod of the game held the same man (whoIs)
 */
const FOLDED = [[-0.04, -0.27, 0.09, 1.5, 0.6, 0.5, 0.5], [0.06, -0.4, 0.07, 0.55, 1.2, 0.4, -0.2]], // prettier-ignore
  HANGING = [[0.0, -0.32, 0.08, 0.62, 1.7, 0.5, 0.12], [0.1, -0.35, 0.08, 0.5, 1.6, 0.45, -0.1], [-0.03, -0.49, 0.06, 0.62, 0.35, 0.4, 0.2]], // prettier-ignore
  KNEELING = [[-0.1, -0.3, 0.09, 0.6, 1.25, 0.5, 0.75], [0.06, -0.42, 0.07, 1.35, 0.4, 0.4, 0.15]], // prettier-ignore
  PALM = [
    [-0.13, 0.02, 0.1, 0.32, 1.5, 0.4, 0.5],
    [-0.2, 0.14, 0.1, 0.42, 0.5, 0.35, 0],
  ], // an arm, the hand flat on the skin
  HUGGED = [
    [-0.05, -0.04, 0.11, 1.35, 0.32, 0.4, 0.35],
    [0.12, 0.02, 0.11, 0.4, 0.42, 0.35, 0],
  ], // the arms round himself
  LIMP = [
    [-0.13, -0.14, 0.09, 0.3, 1.75, 0.4, 0.08],
    [-0.14, -0.33, 0.09, 0.36, 0.42, 0.35, 0],
  ]; // an arm that hangs
const LEGS = [FOLDED, HANGING, KNEELING],
  ARMS = [PALM, HUGGED, LIMP];
/** who hangs at this place: the same on every load */
export const whoIs = (x = 0, z = 0) => {
  const n = Math.abs(Math.imul(Math.round(x * 2) + 37, 73856093) ^ Math.imul(Math.round(z * 2) + 11, 19349663)) >>> 3;
  return { legs: n % 3, arms: (n >> 3) % 3, side: (n >> 6) % 2 ? 1 : -1, girth: 0.82 + 0.09 * ((n >> 8) % 5) };
};

/** somebody is in there: a pale window in the skin with a dark, folded shape against it */
function windowOf(glow, dark, r, y, ang, hat, heads, shared, who = { legs: 0, arms: 0, side: 1, girth: 1 }) {
  const g = new THREE.Group(),
    put = (geo, x, py, z, sx = 1, sy = 1, sz = 1, rz = 0) => {
      if (!dark) return; // (nobody in it: only the light)
      const m = new THREE.Mesh(geo, dark);
      m.position.set(x * who.side, py, z);
      m.scale.set(sx, sy, sz);
      m.rotation.z = rz * who.side;
      g.add(m);
    };
  const pane = new THREE.Mesh(lit(new THREE.SphereGeometry(0.3, 16, 12), 0.3), glow);
  pane.scale.set(0.95, 1.85, 0.4);
  g.add(pane);
  const ball = new THREE.SphereGeometry(0.1, 7, 5);
  if (!heads) put(ball, -0.02, 0.28, 0.09, 0.95, 1.25, 0.5, 0.2); // the head, bowed
  put(ball, 0.03, 0.15, 0.09, 0.6, 0.8, 0.5); // the neck
  put(ball, 0.04, 0.0, 0.09, 1.5 * who.girth, 1.7, 0.5, -0.15); // the shoulders and back
  put(ball, 0.05, -0.18, 0.08, 1.35 * who.girth, 1.3, 0.5); // the hips
  for (const q of [...LEGS[who.legs], ...ARMS[who.arms]]) put(ball, ...q);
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
export const fuse = (g) => (mergeStatic(g, { cull: true }), g);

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
  g.add(new THREE.Mesh(vine(path, [0.12, 0.05], { nv: 20, nu: 7 }), mat));
  // a second one climbs it, and lets go near the top
  const round = Array.from({ length: 13 }, (_, k) => {
    const t = k / 14,
      p = path.getPoint(t),
      a = t * 17;
    return [p.x + 0.13 * Math.cos(a), p.y + 0.05 * Math.sin(a * 0.5), 0.13 * Math.sin(a)];
  });
  g.add(new THREE.Mesh(vine([...round, [0.62, 0.34, 0.2], [0.78, 0.42, 0.3], [0.84, 0.3, 0.34]], [0.045, 0.012], { nv: 40, nu: 5 }), mat));
  for (const [t, turn, k] of [
    [0.3, 0.5, 1],
    [0.5, 2.6, 0.8],
    [0.72, -0.9, 0.7],
  ]) {
    const leaf = new THREE.Mesh(leafGeo([[0, 0], [0.2, 0.12], [0.42, 0.08], [0.6, -0.16]], 0.13), mat); // prettier-ignore
    leaf.position.copy(path.getPoint(t));
    leaf.rotation.y = turn;
    leaf.scale.setScalar(k);
    g.add(leaf);
  }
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
      skin: veined(lam({ map: tex, color: S.skin, emissive: S.emissive, vertexColors: true, side: THREE.DoubleSide }), S.glow, S.pale),
      torn: veined(
        lam({ map: tex, color: new THREE.Color(S.skin).multiplyScalar(0.8), emissive: S.emissive, vertexColors: true, side: THREE.DoubleSide }),
        S.glow,
      ),
      dark: lam({ map: tex, color: S.dark, side: THREE.DoubleSide }),
    }),
    glow = bas({ color: S.glow, vertexColors: true }), // its own: it breathes and dies with this pod
    v = {
      look: q.look,
      group,
      still,
      hang,
      body,
      petals: [],
      sacs: [],
      glow,
      strings: null,
      pool: null,
      light: null,
      n: q.n,
      lightAt: 0.9,
      tear: null,
      mats: { torn, dark },
      floor: q.stands || ['sacs', 'grave', 'float', 'spear', 'ribcage', 'snowdrops'].includes(q.look) ? 0 : (q.under ?? q.floor) - q.top,
    };
  group.add(hang);
  hang.add(body);
  if (q.look === 'sacs') return sacs(v, S, q, { skin, torn, dark, glow });
  if (q.look === 'grave') return grave(v, S, { skin, torn, dark, glow });
  if (q.look === 'float') return float(v, S, q, { skin, torn, dark, glow });
  if (q.look === 'spear') return spear(v, S, { skin, torn, dark, glow });
  if (q.look === 'ribcage') return ribcage(v, S, { skin, dark, glow });
  if (q.look === 'snowdrops') return snowdrops(v, S, { skin, torn, dark, glow }, { fuse, halo: haloOf, puddle });
  const amber = q.look === 'amber',
    bound = q.look === 'heavy',
    prof = amber ? AMBER : bound ? BELL : HUSK,
    mid = -(q.top - q.y), // the middle of the body
    crown = mid + prof[prof.length - 1].y;
  for (const g of bud(prof, BUDS[amber ? 'amber' : bound ? 'heavy' : 'husk'])) body.add(new THREE.Mesh(g, skin));
  // the leaves it came out of: they clasp its shoulders, and their tips have let go
  if (!bound) {
    const k = amber ? 0.72 : 1,
      y = prof.at(-1).y;
    const path = [[0.05, 0.02], [0.24, -0.1], [0.4, -0.34], [0.47, -0.52], [0.62, -0.58]].map(([a, b]) => [a * k, b * k]); // prettier-ignore
    rosette(body, skin, amber ? 4 : 3, path, 0.2 * k, {
      y,
      turn: amber ? 1.185 : 1.047, // (over the creases: no leaf lies on a window)
      tint: amber ? [0.5, 0.55, 0.35] : [0.42, 0.72, 0.66],
    });
  }
  if (amber) amberParts(body, skin, dark, glow);
  else if (bound) boundParts(body, dark, glow);
  else huskParts(body, dark, glow, (v.heads = []), shared, q.empty, q.look !== 'kept', whoIs(q.x, q.z));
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
    for (let i = 0; i < n; i++) v.petals.push(petal(prof, i, n, torn, crown, v.look));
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
  // they sit in a rosette of broad leaves, like something in a kitchen garden that nobody planted
  rosette(v.still, dark, 7, [[0.3, 0.08], [0.6, 0.3], [0.95, 0.3], [1.2, 0.05]], 0.27, { vary: 0.2, cup: 0.4 }); // prettier-ignore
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
      const sac = new THREE.Group(),
        core = new THREE.Mesh(lit(new THREE.SphereGeometry(r * 0.62, 12, 9), r * 0.62), glow);
      for (const g of bud(SAC, { n: 5, turn: x * 9, pinch: 0.13, twist: 0.5, nu: 5, nv: 10, paint: [0.45, 1.1] })) sac.add(new THREE.Mesh(g, skin));
      // the little crown a fruit keeps of its flower
      rosette(sac, skin, 5, [[0.04, 0], [0.16, 0.12], [0.3, 0.2], [0.42, 0.16]], 0.11, { y: 0.94, tint: [0.8, 0.62, 0.36], nv: 5, nu: 2 }); // prettier-ignore
      sac.scale.set(r, r * 1.2, r);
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
    rope = (v.mats.rope = lam({ color: 0xa8875a })),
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
  put(v.body, lit(new THREE.SphereGeometry(0.13, 8, 7)), glow, [0, 2.06, 0.185], [0, 0, 0], [0.95, 1.05, 0.6]);
  put(v.body, lit(new THREE.SphereGeometry(0.1, 7, 6)), glow, [-0.05, 0.95, 0.3], [0.15, 0, 0.12], [0.5, 3.3, 0.7]);
  put(v.body, lit(new THREE.SphereGeometry(0.1, 7, 6)), glow, [0.02, 1.62, -0.35], [-0.2, 0, -0.1], [0.55, 3.0, 0.5]);
  fuse(v.body);
  v.body.add((v.halo = haloOf(0.86, 1.36, 1.2)));
  v.lightAt = 1.3;
  // open: the sheet falls away from him to all sides, and the hole glows
  v.tear = () => {
    for (let i = 0; i < 5; i++) {
      v.petals.push(petal(SHROUD, i, 5, torn, 0, 'grave', true)); // it hangs on by its feet
    }
    v.pool = puddle(S, 0.05);
    v.hang.add(...v.petals);
    v.group.add(v.pool);
  };
  return v;
}

/** a float of the drowned weed (a Drone-Gill's): the only one that hangs from nothing. It strains up on a cord from its holdfast, fringed below, four gills alight */
function float(v, S, q, { skin, torn, dark, glow }) {
  const y = q.y - q.floor; // (over deep water: a long cord)
  // the holdfast, and the cord it pulls tight
  rosette(v.still, dark, 6, [[0.05, 0.16], [0.24, 0.12], [0.45, 0.02], [0.66, 0.03]], 0.09, { vary: 0.25 }); // prettier-ignore
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09;
    const at = (t) => [0.05 * Math.cos(a + t * 9) * (1 - t * 0.4), 0.05 + t * (y - 0.3), 0.05 * Math.sin(a + t * 9) * (1 - t * 0.4)];
    (v.cord ??= new THREE.Group()).add(new THREE.Mesh(vine([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), [0.035, 0.022], { nv: 18, nu: 5 }), dark));
  }
  v.hang.add(fuse(v.cord));
  const up = new THREE.Group();
  for (const g of bud(FLOAT, { n: 4, pinch: 0.16, eye: { y: 0.0, q: 0.34, h: 0.3, deep: 0.05, lip: 0.035 }, paint: [0.55, 1.15] }))
    up.add(new THREE.Mesh(g, skin));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571;
    // three slits in each side of it, like a gill
    for (const s of [-1, 0, 1]) {
      const slit = new THREE.Mesh(lit(new THREE.SphereGeometry(0.1, 9, 8), 0.1), glow);
      slit.scale.set(0.42, 2.2 - 0.6 * Math.abs(s), 0.5);
      slit.position.set(Math.sin(a + s * 0.17) * 0.47, 0.01, Math.cos(a + s * 0.17) * 0.47);
      slit.rotation.set(0, a + s * 0.17, 0.16 * s);
      up.add(slit);
    }
    // and a fin between two
    const fin = new THREE.Mesh(leafGeo([[0.3, 0.36], [0.55, 0.3], [0.7, 0.06], [0.66, -0.24]], 0.13, { tint: [0.95, 0.75, 1.05], cup: 0.5 }), skin); // prettier-ignore
    fin.rotation.y = a + 0.785;
    up.add(fin);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628 + 0.2,
      len = 0.42 + 0.34 * Math.abs(Math.sin(i * 2.1)),
      at = (r, h) => [Math.sin(a) * r, h, Math.cos(a) * r];
    up.add(new THREE.Mesh(vine([at(0.26, -0.36), at(0.34, -0.5), at(0.27, -0.42 - len * 0.6), at(0.36, -0.42 - len)], [0.03, 0.008], { nv: 8, nu: 4 }), dark));
  }
  up.position.y = y;
  v.body.add(up);
  fuse(v.body).add((v.halo = haloOf(0.72, 0.72, y)));
  fuse(v.still);
  v.lightAt = y;
  v.tear = () => {
    for (let i = 0; i < 6; i++) v.petals.push(petal(FLOAT, i, 6, torn, y + 0.5, 'husk'));
    for (const p of v.petals) p.userData.top = y + 0.5;
    v.strings = strings(v.look, 7);
    v.strings.position.y = y + 0.4;
    v.pool = puddle(S, 0.04);
    v.hang.add(...v.petals, v.strings);
    v.group.add(v.pool);
  };
  return v;
}

/** a flower stalk with swords for leaves (a Marksman's): taller than any man, as thin as he is, and split from top to bottom by one slit of light on each side */
function spear(v, S, { skin, torn, dark, glow }) {
  rosette(v.still, dark, 8, [[0.1, 0], [0.34, 0.5], [0.62, 0.86], [0.98, 0.72]], 0.1, { vary: 0.3, cup: 0.7, blunt: 0.3 }); // prettier-ignore
  rosette(v.still, dark, 5, [[0.1, 0], [0.2, 0.7], [0.36, 1.25], [0.62, 1.5]], 0.085, { turn: 0.4, vary: 0.2, cup: 0.7, blunt: 0.3 }); // prettier-ignore
  for (const g of bud(SPEAR, { n: 3, pinch: 0.2, twist: 0.9, eye: { y: 1.75, q: 0.2, h: 0.82, deep: 0.05, lip: 0.03 }, nv: 28, paint: [0.4, 1.2] }))
    v.body.add(new THREE.Mesh(g, skin));
  for (let i = 0; i < 3; i++)
    for (let k = -4; k <= 4; k++) {
      // (the slit goes round with the twist of it)
      const y = 1.75 + k * 0.17,
        a = i * 2.094 + (0.9 * (y - SPEAR[0].y)) / (SPEAR.at(-1).y - SPEAR[0].y),
        r = wide(SPEAR, y) - 0.02,
        bead = new THREE.Mesh(lit(new THREE.SphereGeometry(0.1, 8, 6), 0.1), glow);
      bead.scale.set(0.5 * (1 - (Math.abs(k) / 5) ** 2), 1.15, 0.42);
      bead.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      bead.rotation.y = a;
      v.body.add(bead);
    }
  // bracts up the stem, like the scales of a bud that has not made up its mind
  const bracts = (r) => [[r * 0.7, 0], [r + 0.08, 0.16], [r + 0.1, 0.36], [r + 0.22, 0.52]]; // prettier-ignore
  rosette(v.body, skin, 4, bracts(0.2), 0.09, { y: 0.5, turn: 0.5, tint: [0.75, 0.6, 0.62] });
  rosette(v.body, skin, 3, bracts(0.2), 0.09, { y: 2.5, turn: 2.5, tint: [0.75, 0.6, 0.62] });
  fuse(v.body).add((v.halo = haloOf(0.52, 1.75, 1.6)));
  fuse(v.still);
  v.lightAt = 1.75;
  v.tear = () => {
    for (let i = 0; i < 4; i++) v.petals.push(petal(SPEAR, i, 4, torn, 0, 'spear', true));
    v.pool = puddle(S, 0.04);
    v.hang.add(...v.petals);
    v.group.add(v.pool);
  };
  return v;
}

/** the spine and seven pairs of ribs, each pair on its own hinge: children[0] is the spine, then left and right from the top down */
function ribs(mat) {
  const cage = new THREE.Group();
  cage.add(new THREE.Mesh(vine([[0, 0, -0.4], [0, 0.9, -0.7], [0, 2.1, -0.76], [0, 3, -0.5], [0, 3.35, -0.05]], [0.15, 0.07], { nv: 30, knot: 0.3 }), mat)); // prettier-ignore
  for (let i = 0; i < 7; i++) {
    const y = 2.95 - i * 0.33,
      r = 0.62 + 0.3 * Math.sin((i / 6) * 2.6);
    for (const s of [-1, 1]) {
      const bent = [[0, 0, 0], [s * r, 0.12, 0.27], [s * r * 1.08, -0.12, 0.87], [s * 0.14, -0.4, 1.34]], // prettier-ignore
        rib = new THREE.Mesh(vine(bent, [0.09, 0.03], { nv: 14, knot: 0.05 }), mat);
      rib.position.set(0, y, -0.64);
      rib.userData = { side: s, i };
      cage.add(rib);
    }
  }
  return cage;
}
/** a ribcage that never had a man round it, with the red thing it guards (a Warden-Graft's). It stands on its own spine; its ribs open like the fingers of a hand */
function ribcage(v, S, { skin, dark, glow }) {
  rosette(v.still, dark, 6, [[0.05, 0.14], [0.3, 0.2], [0.58, 0.1], [0.85, 0.02]], 0.08, { vary: 0.3 }); // prettier-ignore
  v.still.children.forEach((m) => (m.position.z -= 0.4));
  v.body.add(ribs(dark));
  const heart = new THREE.Group();
  const inner = V2([[0.02, -0.95], [0.4, -0.7], [0.58, -0.1], [0.45, 0.5], [0.12, 0.95]]); // prettier-ignore
  for (const g of bud(inner, { n: 5, pinch: 0.2, twist: 0.8 })) heart.add(new THREE.Mesh(g, skin));
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.6,
      slit = new THREE.Mesh(lit(new THREE.SphereGeometry(0.1, 10, 10), 0.1), glow);
    slit.position.set(Math.sin(a) * 0.5, -0.1, Math.cos(a) * 0.5);
    slit.rotation.y = a;
    slit.scale.set(0.5, 2.75, 0.5);
    heart.add(slit);
  }
  // (it hangs in there from the top of the spine)
  heart.add(new THREE.Mesh(lit(vine([[0, 0.9, 0], [0.05, 1.2, -0.05], [0, 1.52, -0.05]], [0.09, 0.05], { nv: 8, nu: 5 })), skin)); // prettier-ignore
  heart.position.y = 1.8;
  v.body.add(heart);
  fuse(v.body).add((v.halo = haloOf(1.05, 1.5, 1.8)));
  fuse(v.still);
  v.lightAt = 1.8;
  v.tear = () => {
    v.petals.push(ribs(dark));
    v.pool = puddle(S, 0.04);
    v.hang.add(...v.petals);
    v.group.add(v.pool);
  };
  return v;
}

/** ribs round it, slits of light between them, and a mouth like his bell: it flares, and its edge is a flower's */
function amberParts(body, skin, dark, glow) {
  for (const [y, r] of [
    [0.6, 0.31],
    [-0.72, 0.31],
  ])
    body.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 5, 12).rotateX(Math.PI / 2).translate(0, y, 0), dark));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.4,
      slit = new THREE.Mesh(lit(new THREE.SphereGeometry(0.1, 10, 12), 0.1), glow);
    slit.scale.set(0.65, 4.6, 0.6);
    slit.position.set(Math.sin(a) * 0.3, -0.12, Math.cos(a) * 0.3);
    slit.rotation.y = a;
    body.add(slit);
  }
  const horn = sheet(
    40,
    7,
    (u, k) => {
      const a = u * Math.PI * 2,
        r = 0.1 + 0.05 * k + 0.24 * k ** 3 * (1 + 0.16 * Math.cos(a * 8)),
        s = 0.8 + 0.5 * k;
      return [Math.sin(a) * r, -0.9 - 0.42 * k + 0.09 * k ** 4 * (1 + 0.6 * Math.cos(a * 8)), Math.cos(a) * r, [s, s * 0.9, s * 0.62]];
    },
    true,
  );
  for (let i = 0, t = horn.attributes.uv; i < t.count; i++) t.setX(i, t.getX(i) * 8);
  body.add(new THREE.Mesh(horn, skin));
}

const SAC = V2([[0.01, -1], [0.55, -0.84], [0.93, -0.4], [1, 0.06], [0.85, 0.52], [0.5, 0.86], [0.05, 1]]), // prettier-ignore
  FLOAT = V2([[0.06, -0.46], [0.3, -0.4], [0.5, -0.14], [0.52, 0.12], [0.38, 0.38], [0.14, 0.52], [0.01, 0.56]]), // prettier-ignore
  SPEAR = V2([[0.13, 0], [0.12, 0.4], [0.2, 0.85], [0.3, 1.4], [0.31, 1.85], [0.22, 2.4], [0.11, 2.9], [0.01, 3.3]]); // prettier-ignore
/** how each shut one is wound: the windows lie in the middle of its lobes, the sinews and straps in the creases */
const BUDS = {
  husk: { n: 3, pinch: 0.13, eye: { y: -0.05, q: 0.55, h: 0.58, deep: 0.07, lip: 0.045 } },
  amber: { n: 4, turn: 0.4, pinch: 0.16, eye: { y: -0.12, q: 0.26, h: 0.5, deep: 0.03, lip: 0.035 }, nu: 10 },
  heavy: { n: 4, pinch: 0.09, nv: 26, paint: [0.4, 1.15] },
};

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
      const slit = add(lit(new THREE.SphereGeometry(0.16, 12, 10), 0.16), glow, x * (wide(BELL, y) - 0.03), y, off);
      slit.scale.set(0.5, (h / 0.16) * 0.9, 0.75);
      slit.rotation.x = 0.35 * Math.sign(off);
    }
    const eye = add(new THREE.SphereGeometry(0.1, 8, 6), black, x * (wide(BELL, 0.36) + 0.035), 0.36, -0.08);
    eye.scale.set(0.5, 1.7, 0.42);
  }
}

/** three windows, and the sinews that hold it shut between them */
function huskParts(body, dark, glow, heads, shared, empty, tail, who) {
  const shadow = empty ? null : bas({ color: 0x07110f });
  for (let i = 0; i < 3; i++) {
    body.add(windowOf(glow, shadow, 0.44, -0.05, i * 2.094, !!heads, heads, shared, who));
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
    body.add(new THREE.Mesh(vine(path, [0.055, 0.03], { nv: 14, nu: 6 }), dark));
    if (!tail) continue;
    // the ends of them curl away under it
    const at = (r, y, t = 0) => [Math.sin(a + 0.48 + t) * r, y, Math.cos(a + 0.48 + t) * r];
    body.add(
      new THREE.Mesh(
        vine([at(0.1, -1.06), at(0.17, -1.2, 0.3), at(0.13, -1.34, 0.9), at(0.05, -1.3, 1.6), at(0.09, -1.22, 2.4)], [0.03, 0.008], { nv: 12, nu: 4 }),
        dark,
      ),
    );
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
