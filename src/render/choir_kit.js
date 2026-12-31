// Rig kit for the refined creature designs. A creature is built EXACTLY the way src/render/models.js builds the shipped ones, so a rig written here
// moves into src/render/models_choir.js in L1 with
// no change of shape: root (the view's world placement) > rig (everything a pose may change) > joints > primitives wearing ONE painted atlas through
// atlas(geom, cell); one Lambert material per
// creature (its emissive is the hit flash), one Basic teal material for glow; pose(p) writes only the rig; makeRigGrounder lifts the lowest vertex
// onto the contact plane.
// Contracts this kit keeps (checked by tools/look/check-rigs.mjs, which re-applies the project's own fairness and grounding rules to these rigs):
// - a creature has ONE or TWO materials plus teal glow, because view.js merges a sleeping enemy into one mesh PER MATERIAL (mergeStatic keeps only
// position/normal/uv: vertex colour would be lost)
//   - ring/echo shells are never switched with `visible` (a merge would bake them in): they go to a vanishing scale when idle
import { alongTube, evenly, partOnSheet } from './tiles.js';
import { jobPose } from './jobs.js';
import { deathPose, knocked, reelPose } from './deathpose.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { atlas, makeRigGrounder } from './models.js';
import { hitTint } from './hitflash.js';
import { keep as keepShape } from './free.js';
import { standLegs, walkLegs } from './gait.js';
import { makeLate } from './late.js';
import { wearable } from './wardrobe.js';
import { makeDetail } from './nearfar.js';

/**
 * LatheGeometry faces OUTWARD only for a profile that ASCENDS in y (a crown-first profile built an inside-out shell: the first bells looked like
 * funnels). Profiles may be written crown-first; they are turned round here, which also puts v = 1 (the TOP of an atlas cell) at the crown.
 */
/**
 * turn a geometry inside out (reverse the winding, flip the normals): the INSIDE of a horn or a bowl, which a one-sided material would otherwise show
 * as a hole
 */
function insideOut(g) {
  const ix = g.index;
  for (let i = 0; i < ix.count; i += 3) {
    const b = ix.getX(i + 1);
    ix.setX(i + 1, ix.getX(i + 2));
    ix.setX(i + 2, b);
  }
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}
const ascending = (profile) => (profile[0].y > profile[profile.length - 1].y ? [...profile].reverse() : profile);

/**
 * Merge the meshes of one joint that share a material and are never driven by a pose into ONE mesh (a mesh is a draw call while a creature is awake:
 * the first build of the Tollbearer was 47 of them).
 * Named parts (J[name], which a pose animates) and the echo shells stay as they are; everything else under the same parent joint keeps its place
 * because each geometry is baked into that joint's local space.
 */
function mergeParts(rig, J, echoes, same = null) {
  const keep = new Set(echoes);
  for (const v of Object.values(J)) if (v?.isMesh) keep.add(v);
  const parents = [];
  rig.traverse((o) => {
    if (!o.isMesh) parents.push(o);
  });
  let before = 0,
    after = 0,
    nth = 0;
  for (const g of parents) {
    const buckets = new Map();
    for (const c of g.children)
      if (c.isMesh && !keep.has(c) && !Array.isArray(c.material)) {
        let b = buckets.get(c.material);
        if (!b) buckets.set(c.material, (b = []));
        b.push(c);
      }
    for (const [material, meshes] of buckets) {
      before += meshes.length;
      if (meshes.length < 2) {
        if (same) meshes[0].geometry = same[nth] ??= keepShape(meshes[0].geometry);
        nth++;
        after += meshes.length;
        continue;
      }
      // (`same`: what was merged for the first one of its kind is worn by all the others: nothing is worked out again when a pod opens in a fight)
      const known = same?.[nth];
      nth++;
      if (known) {
        for (const c of meshes) g.remove(c);
        g.add(new THREE.Mesh(known, material));
        after += 1;
        continue;
      }
      const geoms = meshes.map((c) => {
        c.updateMatrix();
        const gg = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        gg.applyMatrix4(c.matrix);
        for (const a of Object.keys(gg.attributes))
          if (a !== 'position' && a !== 'normal' && a !== 'uv' && !(a === 'color' && material.vertexColors)) gg.deleteAttribute(a);
        return gg;
      });
      const merged = mergeGeometries(geoms, false);
      if (!merged) {
        after += meshes.length;
        continue;
      }
      for (const c of meshes) g.remove(c); // (none of them was ever on the graphics card)
      if (same) same[nth - 1] = keepShape(merged);
      g.add(new THREE.Mesh(merged, material));
      after += 1;
    }
  }
  return { before, after };
}

/** KIT.merge = false builds the rigs with every primitive separate (tests/choir-rigs.test.js inspects each primitive's UV cell on them) */
export const KIT = { merge: true };

export const ease = (t) => t * t * (3 - 2 * t);
/** a part cut from a simple shape, on a creature whose other parts are shaded corner by corner: white, or it would be black */
function whiten(g) {
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
}
const ONCE = new Map(); // `opts.sculpted` (a name for exactly this build) -> its merged shapes
const TWIN = new Map(); // ... -> the shapes of its light cut
const sameAs = (o) => {
  const k = o.sculpted + (o.light ? '~' : '');
  if (!ONCE.has(k)) ONCE.set(k, []);
  return ONCE.get(k);
};
const lit = (cell) => cell === 'glow' || cell === 'amber';
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * SMOOTHED MOTION (; the owner, 2026-10-31: "is there a way to smooth out the enemy actions? ... the bell monster in red that swings ... seems
 * stiff"; `tools/dev/pose-pops.mjs` measured it: the end of every
 * Tollbearer swing turned its arm 141 degrees in ONE frame, a Gaunt's arms snapped 126 at the lunge, a Bellhand's jaw shut in a frame).
 * INERTIALIZATION: a pose that would make a joint jump more than `rot` radians
 * (or `pos` metres) in one frame keeps the jump as an offset that fades to nothing over `blend` seconds (a smoothstep), so the joint ARRIVES instead
 * of teleporting; motion slower than that is untouched (a blow's
 * slam is under it, so blows keep their speed). Render only: the sim, the hit volumes and the tells' clocks never see it. A pose that is not a small
 * step forward in time (the same instant twice, a rig posed for a
 * still, a gap of more than `maxDt`, or `p.cut`) is a CUT: no blending. `rig.position` belongs to the grounder and is never touched.
 */
export const MOTION = { rot: 0.45, pos: 0.05, blend: 0.16, maxDt: 0.1 };
export function inertializer(J) {
  const chans = [];
  for (const [name, o] of Object.entries(J)) {
    if (!o?.isObject3D) continue;
    for (const ax of ['x', 'y', 'z']) {
      chans.push({ v: o.rotation, ax, rot: true, T: null, off: 0, o0: 0, age: 0, shown: null });
      if (name !== 'rig' && !o.isMesh) chans.push({ v: o.position, ax, rot: false, T: null, off: 0, o0: 0, age: 0, shown: null });
    }
  }
  let lastT = null;
  return (t) => {
    const dt = lastT == null || !Number.isFinite(t) ? NaN : t - lastT;
    lastT = Number.isFinite(t) ? t : null;
    const cut = !(dt > 0 && dt <= MOTION.maxDt);
    for (const c of chans) {
      const raw = c.v[c.ax],
        // a channel the pose did not write this frame still holds what was shown: its target has not moved
        T = c.shown !== null && raw === c.shown ? c.T : raw;
      if (cut || c.T === null) {
        c.T = T;
        c.off = c.o0 = 0;
        if (c.shown !== null) c.v[c.ax] = T;
        c.shown = null;
        continue;
      }
      const d = c.rot ? wrapA(T - c.T) : T - c.T;
      if (Math.abs(d) > (c.rot ? MOTION.rot : MOTION.pos)) {
        const was = c.T + c.off;
        c.o0 = c.off = c.rot ? wrapA(was - T) : was - T;
        c.age = 0;
      } // a jump: what is shown stays where it was
      else if (c.o0 !== 0) {
        c.age += dt;
        const k = c.age / MOTION.blend;
        if (k >= 1) c.off = c.o0 = 0;
        else c.off = c.o0 * (1 - k * k * (3 - 2 * k));
      }
      c.T = T;
      if (c.off !== 0) {
        c.v[c.ax] = T + c.off;
        c.shown = c.v[c.ax];
      } else {
        if (c.shown !== null) c.v[c.ax] = T;
        c.shown = null;
      }
    }
  };
}

/** an old trumpet-like bell profile (kept for the flared horns): crown (top) to lip, `flare` > 1 flares the lower half harder. */
export function bellProfile(h, rTop, rLip, flare = 1.6, n = 9) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      y = h * (1 - t),
      r = rTop + (rLip - rTop) * Math.pow(t, flare);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return pts;
}

/**
 * a CHURCH bell: a domed crown, a straight waist, a flared lip (first real renders: the lathe of bellProfile read as a funnel / lampshade). Crown
 * (top) to lip, open below.
 */
export function churchBell(h, rLip, { crown = 0.46, waist = 0.6 } = {}) {
  const P = [
    [0.001, 1],
    [crown * 0.55, 0.995],
    [crown, 0.955],
    [crown + 0.1, 0.86],
    [waist, 0.68],
    [waist + 0.07, 0.5],
    [0.8, 0.28],
    [0.93, 0.13],
    [1.0, 0.045],
    [1.0, 0.0],
  ];
  return P.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r * rLip), y * h));
}

/**
 * a tapered curved tube through `pts` ([x,y,z] each) with a radius per point: tendons, ropes, tendrils, necks, curved limbs. Ends are closed by a
 * radius of ~0, or `capped`: rounded over, so that nobody looks into the tube.
 */
export function tubeGeom(pts, radii, seg = 6, capped = false) {
  const P = pts.map((p) => new THREE.Vector3(...p)),
    n = P.length,
    rad = Array.isArray(radii) ? radii : P.map((_, i) => radii * (1 - (0.55 * i) / (n - 1)));
  const pos = [],
    uv = [],
    idx = [];
  let N = null;
  for (let i = 0; i < n; i++) {
    const t = P[Math.min(n - 1, i + 1)]
      .clone()
      .sub(P[Math.max(0, i - 1)])
      .normalize();
    // (the ring is carried along from the one before it: worked out afresh each time it turned a quarter wherever a tube went upright, and wrung the tube)
    if (!N) N = new THREE.Vector3().crossVectors(Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), t);
    N.addScaledVector(t, -N.dot(t)).normalize();
    const B = new THREE.Vector3().crossVectors(t, N);
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2,
        c = Math.cos(a),
        sn = Math.sin(a);
      pos.push(P[i].x + (N.x * c + B.x * sn) * rad[i], P[i].y + (N.y * c + B.y * sn) * rad[i], P[i].z + (N.z * c + B.z * sn) * rad[i]);
      uv.push(s / seg, i / (n - 1));
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let s = 0; s < seg; s++) {
      const a = i * (seg + 1) + s,
        b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  if (capped)
    for (const [i, j, way] of [
      [0, 1, -1],
      [n - 1, n - 2, 1],
    ]) {
      if (rad[i] < 0.012) continue;
      const tip = P[i].clone().add(
          P[i]
            .clone()
            .sub(P[j])
            .normalize()
            .multiplyScalar(rad[i] * 0.45),
        ),
        c = pos.length / 3;
      pos.push(tip.x, tip.y, tip.z);
      uv.push(0.5, i / (n - 1));
      for (let s = 0, a = i * (seg + 1); s < seg; s++, a++) idx.push(...(way > 0 ? [a, c, a + 1] : [a, a + 1, c]));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * a lumpy ball (flesh, fists, heads, sacs): a low-detail icosphere whose vertices are pushed in and out by a deterministic field (same position ->
 * same push, so there are no cracks)
 */
export function lumpGeom(r, detail = 1, amp = 0.12, seed = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail),
    p = g.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + (amp * (Math.sin((v.x * 9) / r + seed) + Math.sin((v.y * 11) / r + seed * 2.3) + Math.sin((v.z * 10) / r + seed * 3.7))) / 3;
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * a lathe with radial pleats (a coat, a robe, a bell-skirt): the radius is modulated by sin(k * angle), more towards the hem (`hem` = 0..1 how much
 * stronger at the bottom)
 */
export function pleatGeom(profile, seg = 12, k = 5, amp = 0.06, hem = 0.7, phi) {
  const g = new THREE.LatheGeometry(ascending(profile), seg, phi ? phi[0] : 0, phi ? phi[1] : Math.PI * 2),
    p = g.attributes.position,
    ys = profile.map((q) => q.y),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      low = 1 - (y - y0) / (y1 - y0 || 1),
      f = 1 + amp * Math.sin(k * a) * (1 - hem + hem * low);
    p.setXYZ(i, x * f, y, z * f);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * a ragged cloth strip hanging from its top edge: tapers to a point-ish hem and bends in z along its length (tatters, ribbons, fringes). A closed
 * thin box, so it shows from both sides.
 */
export function ragGeom(w, len, bend = 0.06, taper = 0.55, thick = 0.02) {
  const g = new THREE.BoxGeometry(w, len, thick, 1, 4, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      t = 0.5 - y / len;
    p.setXYZ(i, p.getX(i) * (1 - taper * t), y, p.getZ(i) + bend * t * t);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * makeCreature(atlasTex, build, pose, opts) -> { root, rig, pose, mat, J } (the same shape as makeTollbearer / makeDroneGill: view.js and the tests
 * use root, rig, pose, mat)
 * build(R) authors the joints and primitives (R below)
 * pose(p, J, R) p = { t, walk, phase, attack, lunge, dead, flash }; writes joints only
 * opts.afterGround(p, J, R) runs after the grounder (a flyer adds its hover here, exactly like models_e2.js)
 */
export function makeCreature(atlasTex, build, pose, opts = {}) {
  const mat = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: !!opts.sculpted }); // (sculpted: flesh.js)
  if (opts.sculpted) wearable(mat);
  const glow = new THREE.MeshBasicMaterial({ color: 0x3fffe0 }),
    amber = new THREE.MeshBasicMaterial({ color: 0xffa23a }); // teal is the Hush's light; amber is the Hive's and the Root Bell's own
  const echoMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.BackSide });
  // a bell that turns to LIGHT as it swings; `echo(..., { solid: true })`
  const solidMat = new THREE.MeshBasicMaterial({ color: 0x3fffe0, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.FrontSide });
  const root = new THREE.Group(),
    rig = new THREE.Group();
  root.add(rig);
  const J = { rig },
    echoes = [];
  const fit = (m, o = {}) => {
    if (o.pos) m.position.set(...o.pos);
    if (o.rot) m.rotation.set(...o.rot);
    if (o.scale) m.scale.set(...(Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale]));
    return m;
  };
  const R = {
    mat,
    glow,
    amber,
    echoMat,
    J,
    rig,
    root,
    echoes,
    /** the light cut of a sculpted one: everything round has fewer sides */
    light: !!opts.light,
    round: (n) => (opts.light ? Math.max(4, Math.round(n * 0.55)) : n),
    /** a named joint (a Group) under `parent` (a joint name, or null = the rig) */
    joint(name, parent, pos = [0, 0, 0], rot) {
      const g = new THREE.Group();
      g.position.set(...pos);
      if (rot) g.rotation.set(...rot);
      (parent ? J[parent] : rig).add(g);
      J[name] = g;
      return g;
    },
    /** any geometry on the atlas (cell) or on glow (cell = 'glow'); o: {pos, rot, scale, name} */
    prim(parent, geom, cell, o = {}) {
      const m = fit(
        new THREE.Mesh(
          lit(cell) ? geom : opts.sculpted ? whiten(partOnSheet(geom, cell)) : atlas(geom, cell),
          cell === 'glow' ? glow : cell === 'amber' ? amber : (o.m ?? mat),
        ),
        o,
      );
      (parent ? J[parent] : rig).add(m);
      if (o.name) J[o.name] = m;
      return m;
    },
    cyl(parent, rt, rb, h, seg, cell, o) {
      return R.prim(parent, new THREE.CylinderGeometry(rt, rb, h, R.round(seg)), cell, o);
    },
    cone(parent, r, h, seg, cell, o) {
      return R.prim(parent, new THREE.ConeGeometry(r, h, R.round(seg)), cell, o);
    },
    box(parent, w, h, d, cell, o) {
      return R.prim(parent, new THREE.BoxGeometry(w, h, d), cell, o);
    },
    ico(parent, r, detail, cell, o) {
      return R.prim(parent, new THREE.IcosahedronGeometry(r, detail), cell, o);
    },
    sph(parent, r, ws, hs, cell, o) {
      return R.prim(parent, new THREE.SphereGeometry(r, R.round(ws), R.round(hs)), cell, o);
    },
    /**
     * a lathe; a profile written crown-first (top to bottom) gets its v flipped so the TOP of the atlas cell is the top of the part (paint dirt at
     * the bottom of a cell)
     */
    lathe(parent, profile, seg, cell, o) {
      const g = new THREE.LatheGeometry(ascending(profile), R.round(seg));
      if (opts.sculpted) evenly(g, profile.length);
      if (o?.inside) insideOut(g);
      const m = R.prim(parent, g, cell, o);
      m.userData.profile = profile;
      return m;
    },
    /** a pleated lathe: coats, robes (pleatGeom) */
    pleat(parent, profile, seg, k, amp, cell, o = {}) {
      const g = pleatGeom(profile, seg, k, amp, o.hem ?? 0.7, o.phi);
      if (o.inside) insideOut(g);
      const m = R.prim(parent, g, cell, o);
      m.userData.profile = profile;
      return m;
    },
    /** a church bell (churchBell profile) with its dark inside disc and lip ring; returns the bell mesh (echo-able) */
    bell(parent, h, rLip, cell, cellDk, o = {}) {
      const b = R.lathe(parent, churchBell(h, rLip, o.shape), o.seg ?? 10, cell, { pos: o.pos, rot: o.rot, scale: o.scale, name: o.name });
      R.prim(parent, new THREE.CylinderGeometry(rLip * 0.94, rLip * 0.94, 0.02, o.seg ?? 10), cellDk, {
        pos: [o.pos?.[0] ?? 0, (o.pos?.[1] ?? 0) + 0.03, o.pos?.[2] ?? 0],
        rot: o.rot,
      });
      return b;
    },
    /** a tapered curved tube through points; radii: a number (tapers) or an array per point */
    tube(parent, pts, radii, seg, cell, o) {
      const g = tubeGeom(pts, radii, R.round(seg), !!opts.sculpted && !R.light);
      return R.prim(parent, opts.sculpted ? alongTube(g, pts, radii) : g, cell, o);
    },
    /** a lumpy ball */
    lump(parent, r, detail, amp, seed, cell, o) {
      return R.prim(parent, lumpGeom(r, detail, amp, seed), cell, o);
    },
    /** a hanging ragged strip */
    rag(parent, w, len, bend, taper, cell, o) {
      return R.prim(parent, ragGeom(w, len, bend, taper), cell, o);
    },
    tor(parent, r, tube, rs, ts, cell, o) {
      return R.prim(parent, new THREE.TorusGeometry(r, tube, R.round(rs), R.round(ts)), cell, o);
    },
    /** a two-segment limb hanging down from `name` (a joint at `pos` under `parent`): joint `name` (the hip/shoulder) and `name`+'M' (knee/elbow) */
    limb(parent, name, pos, { a, b, r0, r1, r2, cellA, cellB, seg = 7 }) {
      R.joint(name, parent, pos);
      R.joint(name + 'M', name, [0, -a, 0]);
      R.cyl(name, r0, r1, a, seg, cellA, { pos: [0, -a / 2, 0] });
      R.cyl(name + 'M', r1 * 0.96, r2, b, seg, cellB ?? cellA, { pos: [0, -b / 2, 0] });
    },
    /**
     * teal outline shells round a mesh (the RINGING tell): k copies of its geometry, each a little larger, hidden by a vanishing scale (never
     * visible=false, see the top of this file)
     */
    echo(src, k = 2, step = 0.12, { solid = false } = {}) {
      const out = [];
      const pr = src.userData.profile,
        cheap = pr ? new THREE.LatheGeometry(ascending(pr.filter((_, i) => i % 3 === 0 || i === pr.length - 1)), 8) : src.geometry;
      for (let i = 1; i <= k; i++) {
        const m = new THREE.Mesh(cheap, solid ? solidMat : echoMat);
        m.position.copy(src.position);
        m.rotation.copy(src.rotation);
        m.userData.base = src.scale.clone().multiplyScalar(1 + i * step);
        m.scale.copy(m.userData.base).multiplyScalar(0.0001);
        src.parent.add(m);
        out.push(m);
        echoes.push(m);
      }
      return out;
    },
    /** drive a set of echo shells: amp 0 = vanished, 1 = full */
    ring(shells, amp) {
      for (const m of shells) {
        m.scale.copy(m.userData.base).multiplyScalar(amp > 0.02 ? 1 : 0.0001);
      }
      const a = clamp01(amp);
      if (shells[0]?.material === solidMat) solidMat.opacity = 0.25 + 0.67 * a;
      else echoMat.opacity = 0.15 + 0.4 * a;
    },
  };
  build(R);
  const merged = KIT.merge ? mergeParts(rig, J, echoes, opts.sculpted ? sameAs(opts) : null) : null;
  root.traverse((o) => {
    if (o.isMesh) o.frustumCulled = true;
  });
  rig.rotation.order = 'YXZ';
  const ground = makeRigGrounder(root, rig, opts.maxLift ?? 3),
    smooth = inertializer(J),
    late = opts.late ? makeLate(J, root, opts.late) : null; // coat tails, ropes, a bell on a strap
  let lean = null,
    died = false;
  function posed(p) {
    late?.off();
    if (lean) {
      rig.rotation.x = lean[0];
      rig.rotation.z = lean[1];
      lean = null;
    } // (the lean of the last frame comes off first: a pose that does not write the rig's rotation must not collect it)
    if (died && !(p.dead > 0 && p.die)) {
      rig.rotation.set(0, 0, 0);
      rig.position.x = rig.position.z = 0;
      died = false;
    } // it was raised: nothing of the fall stays on it
    pose(p, J, R);
    if (p.job) jobPose(p.job, p.t, J);
    let hop = 0;
    if (p.dead > 0 && p.die) {
      hop = (opts.ownDeath ? knocked : deathPose)(p, J);
      died = true;
    } else if (p.reel > 0) reelPose(p.reel, J);
    smooth(p.cut ? NaN : p.t);
    late?.on(p.cut || p.dead > 0 ? NaN : p.t);
    if (p.fall)
      rig.rotation.y = p.fall * ease(clamp01((p.dead ?? 0) * (p.die ? 3 : 1))); // a body falls away from the blow that killed it (a topple is about the rig's own x: y after x)
    else if (rig.rotation.y) rig.rotation.y = 0;
    if (p.leanF || p.leanS) {
      lean = [rig.rotation.x, rig.rotation.z];
      rig.rotation.x += p.leanF ?? 0;
      rig.rotation.z += p.leanS ?? 0;
    } // into a dash, across a side-step (the view measures it, render only)
    ground(died); // a dead body rests ON the floor, whatever its joints did
    if (hop) rig.position.y += hop;
    opts.afterGround?.(p, J, R);
    mat.emissive.setRGB(...hitTint(p.flash));
  }
  // near and far (nearfar.js): the first one of its kind makes the light twin, all the others wear the same
  const detail =
    opts.sculpted && merged && !opts.light ? makeDetail(rig, TWIN.get(opts.sculpted) ?? makeCreature(null, build, pose, { ...opts, light: true }).rig) : null;
  if (detail) TWIN.set(opts.sculpted, detail.cuts);
  return { root, rig, pose: posed, mat, glow, amber, echoes, J, merged, detail, varies: opts.varies };
}

/**
 * the phases of a blow from the view's inputs (`p.attack` 0..1, `p.strike` the share of it at which the sim deals the damage, `p.dur` its seconds):
 * raise (the tell) 0..1, slam 0..1 centred on the strike,
 * rec 0..1 the way back to the walk, w the weight of the whole blow (in over the first instants, out with the recovery), coil = raised but not yet
 * fallen, follow a short swing past the blow. Every rig that lifts
 * something to strike uses these, so the drawn blow lands when the damage does and every part goes back to rest.
 */
export function blowPhases(p) {
  const a = p.attack ?? 0;
  if (!(a > 0)) return { raise: 0, slam: 0, rec: 0, w: 0, coil: 0, follow: 0 };
  const sw = Math.max(0.12, 0.17 / (p.dur ?? 1.5)),
    at = Math.min(0.9, Math.max(0.25, p.strike ?? 0.55 + 0.75 * sw)),
    s0 = Math.max(0.05, at - 0.75 * sw),
    after = s0 + sw;
  const raise = ease(clamp01(a / s0)),
    slam = ease(clamp01((a - s0) / sw)),
    rec = ease(clamp01((a - after - 0.05) / Math.max(0.12, 0.95 - after)));
  return {
    raise,
    slam,
    rec,
    w: ease(clamp01(a / 0.06)) * (1 - rec),
    coil: raise * (1 - slam),
    follow: a > after ? Math.sin(Math.PI * clamp01((a - after) / 0.16)) : 0,
  };
}

/**
 * walking, breathing and the arm-raise attack for any two-legged build (joints legA/legB (+M), armA/armB (+M), spine, head, jaw, hips), the same
 * maths as the shipped Tollbearer: tells keep their timing
 */
export function humanoidPose(p, J, k = {}) {
  const w = p.walk,
    ph = p.phase,
    t = p.t,
    own = J.own, // (what makes it this one and not another: individual.js)
    stoop = (k.stoop ?? 0.2) + (own?.stoop ?? 0),
    hipY = k.hipY ?? 0.96,
    leg = k.leg ?? 0.88;
  // the foot that carries it stands where it stands, and hip, knee and height follow from that (gait.js). `k.leg` is the leg's length, `k.bob` how heavily it walks
  const land = Math.abs(Math.sin(ph)) * w,
    th = -J.legAM.position.y,
    G = w > 0 && walkLegs({ phase: ph, pace: p.pace, a: th, b: J.legAF ? -J.legAF.position.y : leg - th, lift: k.lift, squat: k.squat });
  for (const n of ['A', 'B']) {
    J['leg' + n].rotation.x = G ? G[n][0] * w : 0;
    J['leg' + n + 'M'].rotation.x = 0.12 + (G ? (G[n][1] - 0.12) * w : 0);
    if (J['leg' + n + 'F']) J['leg' + n + 'F'].rotation.x = (G ? G[n][2] * w : 0) - J['leg' + n].rotation.x - J['leg' + n + 'M'].rotation.x; // an ankle: the sole lies on the floor
  }
  J.hips.position.y = hipY - 0.02 - (G ? G.drop * w : 0) - (k.bob ?? 0.02) * land;
  J.hips.position.x = -0.025 * Math.cos(ph) * w; // over the leg that stands (A is on -x)
  const st = k.stand && standLegs({ ...k.stand, a: th, b: J.legAF ? -J.legAF.position.y : leg - th }),
    rest = (1 - w) * (1 - ease(clamp01((p.dead ?? 0) * 3))),
    over = st ? k.stand.shift * (0.75 + 0.45 * Math.sin(t * 0.5)) * rest : 0; // (his weight, now on one leg and now less so)
  if (st) {
    for (const n of ['A', 'B']) {
      const L = J['leg' + n];
      ['', 'M'].forEach((q, i) => (J['leg' + n + q].rotation.x += (st[n][i] - J['leg' + n + q].rotation.x) * rest));
      if (J['leg' + n + 'F']) J['leg' + n + 'F'].rotation.x = (G ? G[n][2] * w : 0) - L.rotation.x - J['leg' + n + 'M'].rotation.x;
      L.rotation.z = -over / st.hip; // (the feet stay where they are)
    }
    J.hips.position.y -= (st.drop - 0.02) * rest;
    J.hips.position.x += over;
  }
  J.spine.rotation.x = stoop + 0.08 * w + Math.sin(t * 1.3) * 0.02;
  J.spine.rotation.z = (k.lean ?? 0) + (own?.lean ?? 0) + Math.sin(ph) * 0.06 * w + Math.sin(t * 0.9) * 0.015 + 1.6 * over;
  J.spine.rotation.y = -Math.sin(ph) * 0.12 * w + (k.stand?.twist ?? 0) * rest;
  J.armA.rotation.x = -Math.sin(ph) * 0.4 * w + Math.sin(t * 1.1) * 0.05;
  J.armA.rotation.z = -0.08;
  J.armB.rotation.x = Math.sin(ph) * 0.4 * w + Math.sin(t * 1.3 + 1) * 0.05;
  J.armB.rotation.z = 0.08;
  J.armAM.rotation.x = -0.12 - 0.1 * w;
  J.armBM.rotation.x = -0.2;
  // THE BLOW. The raise is the tell; the slam LANDS on the tick the sim deals the damage (`p.strike` = the attack's windup as a share of its
  // duration, `p.dur` its seconds; a held pose such as a charge or a
  // pulse gives neither and keeps the old timing: raised by 0.55, no slam); the body coils (the torso turns the striking shoulder back, the other arm
  // swings back) and follows through (the arm carries on a little
  // past the blow); the recovery carries every part back to where the walk would have it. It used to lift the arm overhead again and the next frame
  // dropped it: a 141-degree jump at the end of every swing.
  const a = p.attack,
    { raise, slam, rec, w: bw, coil, follow } = blowPhases(p);
  if (a > 0) {
    const B = J.armB.rotation.x,
      BM = J.armBM.rotation.x; // what the walk had: the blow starts from it and returns to it
    J.armB.rotation.x = B + (-2.5 * raise + 2.6 * slam + 0.3 * follow - B) * bw;
    J.armBM.rotation.x = BM + (-0.6 * coil - BM) * bw;
    J.armA.rotation.x += (0.35 * coil - 0.25 * slam) * bw;
    J.spine.rotation.x += (0.35 * slam - 0.15 * coil) * bw;
    J.spine.rotation.y += (0.28 * coil - 0.18 * slam) * bw;
    J.hips.position.y -= 0.05 * slam * bw;
  }
  if (J.jaw) {
    const wj = a > 0 ? ease(clamp01(a / 0.06)) * (1 - rec) : 0;
    J.jaw.rotation.x = (k.jawOpen ?? 0.15) + 0.1 * Math.sin(t * 2) * (1 - wj) + 0.55 * raise * wj;
  }
  if (J.head) {
    J.head.rotation.x = (k.headX ?? 0.35) + Math.sin(t * 0.8) * 0.04;
    J.head.rotation.z = (k.headZ ?? 0) + (own?.tilt ?? 0) + Math.sin(t * 0.6) * 0.05;
    const L = p.look ?? 0,
      // the head follows you a little before the body turns (and lets go when you are behind it)
      gain = p.awake === false ? 0 : Math.abs(L) < 1.2 ? 1 : Math.max(0, 1 - (Math.abs(L) - 1.2) / 0.6);
    J.head.rotation.y = Math.max(-0.6, Math.min(0.6, 0.7 * L)) * gain * (1 - clamp01(p.dead ?? 0));
  }
  // the great bell tolls: it stops what its hands were doing, arches back and looks up (quaybell.js `lookUp`)
  if (p.gaze) {
    J.spine.rotation.x -= (stoop + 0.12) * p.gaze;
    if (J.head) J.head.rotation.x += (-0.85 - J.head.rotation.x) * p.gaze;
    if (J.jaw) J.jaw.rotation.x += 0.35 * p.gaze;
  }
  // death: topple backwards about the feet (the grounder rests it ON the floor)
  const d = ease(clamp01(p.dead));
  J.rig.rotation.x = -d * 1.5 + (p.dead > 0.85 ? Math.sin((p.dead - 0.85) * 40) * 0.02 : 0);
  return { raise, slam, rec, d };
}
