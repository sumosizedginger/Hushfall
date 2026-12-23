// THE GREAT ONES (2026-12-23): the Resonant, the lesser conductors and the bosses, each rebuilt on one image. Same contract as models_kept.js.
// Pose inputs beyond the shipped ones: `beat` (0..1, the Hive light), `sweep` / `aim` (the Gate Warden's eye), `lift` (metres a hung body is above its
// floor), `tiltX` / `tiltZ` (a pendulum's lean in the rig's own axes), `last` (the Last Note).
import * as THREE from 'three';
import { makeCreature, humanoidPose, churchBell, bellProfile, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { reachFor } from './models_kept.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k,
  UP = new THREE.Vector3(0, 1, 0),
  TMP = new THREE.Vector3();

/** a flat board cut to `pts` ([x, y] going round, seen from the front), `d` thick, a little proud in the middle: a fiddle's belly, a pointed door */
function boardGeom(pts, d, puff = 0) {
  const pos = [],
    uv = [],
    n = pts.length,
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]),
    x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    w = Math.max(...xs) - x0,
    h = Math.max(...ys) - y0,
    c = [x0 + w / 2, y0 + h / 2],
    put = (p, z) => {
      pos.push(p[0], p[1], z);
      uv.push((p[0] - x0) / w, (p[1] - y0) / h);
    };
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      b = pts[(i + 1) % n],
      ccw = (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]) > 0,
      [p, q] = ccw ? [a, b] : [b, a];
    (put(c, d / 2 + puff), put(p, d / 2), put(q, d / 2)); // front
    (put(c, -d / 2 - puff), put(q, -d / 2), put(p, -d / 2)); // back
    (put(p, d / 2), put(p, -d / 2), put(q, -d / 2)); // the edge
    (put(p, d / 2), put(q, -d / 2), put(q, d / 2));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...Array(pos.length / 3).keys()]);
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------------------------------------------------------ RESONANT (a tuning fork made of
// three men)
/**
 * One of them is the stem: he is on his feet, bent under it, and his face looks out from the crotch of the fork. The other two are the tines, bound to
 * two bars of bronze and pulled up straight until they rang. Strike one and all three sound. It tells you by drawing the tines apart; when they snap
 * together, you are what was between them. On the beat the tines blur.
 */
export function resonant(tex) {
  const C = cellsOf('resonant');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.62, -0.05]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.27, 0, 0], { a: 0.34, b: 0.34, r0: 0.2, r1: 0.16, r2: 0.12, cellA: C.wrapDk, cellB: C.skin, seg: 7 });
        R.box(n + 'M', 0.24, 0.1, 0.38, C.skinDk, { pos: [0, -0.3, 0.07] });
      }
      // the stem: a back like an ox's, rags at the hip, his arms wrapped round the feet of the fork
      R.lump('hips', 0.36, 1, 0.1, 9, C.wrapDk, { pos: [0, 0.08, 0], scale: [1.3, 0.75, 0.95] });
      R.joint('spine', 'hips', [0, 0.14, 0]);
      R.lump('spine', 0.4, 1, 0.12, 4, C.skin, { pos: [0, 0.22, 0], scale: [1.35, 0.95, 0.95] });
      for (const s of [-1, 1]) {
        R.lump('spine', 0.2, 1, 0.12, s + 5, C.skin, { pos: [s * 0.5, 0.3, 0.08] });
        for (const [p, q, r0, r1] of [
          [[s * 0.56, 0.3, 0.12], [s * 0.66, -0.02, 0.3], 0.16, 0.13],
          [[s * 0.66, -0.02, 0.3], [s * 0.12, 0.03, 0.52], 0.14, 0.095],
        ]) {
          // upper arm, forearm: folded across his front, holding on
          const A = new THREE.Vector3(...p),
            B = new THREE.Vector3(...q),
            e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()));
          R.cyl('spine', r1, r0, A.distanceTo(B), 7, C.skin, { pos: A.clone().add(B).multiplyScalar(0.5).toArray(), rot: [e.x, e.y, e.z] });
          R.lump('spine', r1 * 1.12, 0, 0.1, s + 6, C.skin, { pos: q });
        } // prettier-ignore
        R.lump('spine', 0.11, 0, 0.12, s + 9, C.skinDk, { pos: [s * 0.1, 0.03, 0.5], scale: [1.2, 0.8, 0.8] });
      }
      R.joint('hemA', 'hips', [0, 0.0, 0.26]);
      for (const x of [-0.24, -0.02, 0.2]) R.rag('hemA', 0.21, 0.36 + 0.1 * Math.abs(x), 0.05, 0.4, x < 0 ? C.wrap : C.wrapDk, { pos: [x, -0.16, 0] });
      R.joint('neckM', 'spine', [0, 0.4, 0.3]);
      R.joint('headM', 'neckM', [0, 0, 0.04]);
      R.lump('headM', 0.17, 1, 0.1, 5, C.skin, { pos: [0, 0.05, 0.04], scale: [0.95, 1.05, 1] });
      R.box('headM', 0.17, 0.08, 0.03, C.mouth, { pos: [0, -0.02, 0.19] });
      for (const x of [-0.05, 0, 0.05]) R.cone('headM', 0.016, 0.06, 4, C.bone, { pos: [x, 0.0, 0.2], rot: [PI, 0, 0] });
      R.box('headM', 0.24, 0.045, 0.06, C.skinDk, { pos: [0, 0.14, 0.17] });
      for (const s of [-1, 1]) R.sph('headM', 0.032, 5, 4, 'glow', { pos: [s * 0.065, 0.085, 0.19] });
      // THE FORK: a bow of bronze under it all, and a tine on each side with a man lashed to it
      R.joint('fork', 'spine', [0, 0.3, 0.02]);
      R.tube(
        'fork',
        [
          [-0.74, 0.34, 0],
          [-0.62, 0.1, 0],
          [-0.26, 0.0, 0],
          [0.26, 0.0, 0],
          [0.62, 0.1, 0],
          [0.74, 0.34, 0],
        ],
        [0.14, 0.16, 0.18, 0.18, 0.16, 0.14],
        8,
        C.bronze,
      );
      R.cyl('fork', 0.1, 0.13, 0.34, 8, C.bronzeDk, { pos: [0, -0.14, 0] });
      for (const [k, s] of [
        ['L', -1],
        ['R', 1],
      ]) {
        const n = 't' + k,
          drop = k === 'L' ? -0.06 : -0.16;
        R.joint(n, 'fork', [s * 0.74, 0.28, 0]);
        R.box(n, 0.26, 1.2, 0.2, C.bronze, { pos: [s * 0.03, 0.49, -0.16], name: 'bar' + k });
        for (const x of [-0.11, 0.11]) R.box(n, 0.045, 1.18, 0.05, C.bronzeDk, { pos: [s * 0.03 + x, 0.49, -0.05] });
        R.box(n, 0.32, 0.1, 0.26, C.bronzeDk, { pos: [s * 0.03, 1.06, -0.16] });
        R.box(n, 0.3, 0.2, 0.24, C.verd, { pos: [s * 0.03, 0.04, -0.16] });
        // the man: hips, a stretched belly, ribs, a head thrown back against the bar
        R.lump(n, 0.19, 1, 0.1, s + 12, C.wrap, { pos: [0, 0.08, 0.06], scale: [1.1, 0.95, 0.95] });
        R.lump(n, 0.16, 1, 0.08, s + 14, C.skin, { pos: [0, 0.32 + drop, 0.05], scale: [0.95, 1.45, 0.8] });
        R.lump(n, 0.21, 1, 0.1, s + 16, C.skin, { pos: [0, 0.58 + drop, 0.06], scale: [1.1, 0.95, 0.85] });
        for (const y of [0.5, 0.58, 0.66]) R.box(n, 0.26, 0.022, 0.03, C.bone, { pos: [0, y + drop, 0.235], rot: [0, 0, s * 0.08] });
        for (const y of [0.14, 0.42, 0.72]) R.box(n, 0.42, 0.055, 0.42, C.rope, { pos: [s * 0.02, y + drop * 0.5, -0.02], rot: [0.1, 0, s * 0.1] }); // the lashings
        R.joint('neck' + k, n, [0, 0.76 + drop, 0.06]);
        R.cyl('neck' + k, 0.06, 0.08, 0.16, 6, C.skin, { pos: [0, 0.04, 0] });
        R.joint('head' + k, 'neck' + k, [0, 0.12, 0]);
        R.lump('head' + k, 0.145, 1, 0.1, s + 3, C.skin, { pos: [0, 0.08, 0.01], scale: [0.85, 1.2, 0.95] });
        R.cyl('head' + k, 0.05, 0.035, 0.05, 7, C.mouth, { pos: [0, 0.0, 0.125], rot: [PI / 2, 0, 0], scale: [1, 1, 1.4] }); // it is one long note
        for (const x of [-1, 1]) R.sph('head' + k, 0.026, 5, 4, 'glow', { pos: [x * 0.05, 0.1, 0.125] });
        // the outer arm hangs free, and grew
        const arm = k === 'L' ? 'armA' : 'armB';
        R.limb(n, arm, [s * 0.21, 0.62 + drop, 0.06], { a: 0.46, b: 0.5, r0: 0.11, r1: 0.09, r2: 0.1, cellA: C.skin, cellB: C.skin, seg: 7 });
        R.lump(arm, 0.13, 1, 0.12, s + 4, C.skin, { pos: [s * 0.02, 0, 0] });
        R.lump(arm + 'M', 0.14, 0, 0.14, 7, C.skinDk, { pos: [0, -0.55, 0], scale: [1, 1.1, 0.95] });
        for (const x of [-1, 0, 1]) R.cone(arm + 'M', 0.03, 0.18, 4, C.bone, { pos: [x * 0.07, -0.72, 0.02], rot: [PI, 0, 0] });
      }
      R.sph('fork', 0.09, 7, 5, 'glow', { pos: [0, 0.62, 0.0], name: 'hum' }); // the note itself, standing between the tines
      R.J.ringEchoes = [...R.echo(R.J.barL, 1, 0.1), ...R.echo(R.J.barR, 1, 0.1)];
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        beat = p.beat ?? 0,
        d = ease(clamp01(p.dead)),
        b = blowPhases(p),
        apart = b.coil,
        clap = b.slam * (1 - b.rec),
        sw = S(ph) * 0.45 * w;
      J.legA.rotation.set(sw - 0.12, 0, -0.16);
      J.legB.rotation.set(-sw - 0.12, 0, 0.16);
      J.legAM.rotation.x = 0.28 + Math.max(0, K(ph)) * 0.5 * w;
      J.legBM.rotation.x = 0.28 + Math.max(0, -K(ph)) * 0.5 * w;
      J.hips.position.y = 0.62 - 0.04 * Math.abs(S(ph)) * w - 0.05 * apart;
      J.hips.rotation.z = 0.05 * S(ph) * w;
      J.spine.rotation.set(0.06 + 0.02 * S(t * 1.1) - 0.1 * apart + 0.24 * clap, 0, 0.03 * S(t * 0.7) + 0.05 * S(ph - 0.6) * w);
      // the tines: they lean out a little, sway against each other as it walks, blur on the beat, part, and snap shut
      const buzz = (0.35 * beat + 0.5 * clap) * 0.05 * S(t * 95),
        lean = 0.1 + 0.02 * S(t * 1.6) + 0.36 * apart - 0.3 * clap;
      J.tL.rotation.set(0.05 * S(ph) * w, 0, lean + buzz);
      J.tR.rotation.set(-0.05 * S(ph) * w, 0, -lean + buzz);
      J.headL.rotation.set(-0.3 + 0.06 * S(t * 1.1) - 0.2 * apart, 0.25 * S(t * 0.7), 0.16);
      J.headR.rotation.set(-0.25 + 0.06 * S(t * 1.3 + 2) - 0.2 * apart, 0.2 * S(t * 0.8 + 1), -0.2);
      J.headM.rotation.set(
        0.08 + 0.05 * S(t * 0.9) - 0.25 * apart,
        0.5 * (p.awake ? Math.max(-0.8, Math.min(0.8, p.look ?? 0)) : 0.2 * S(t * 0.5)),
        0.05 * S(t * 0.6),
      );
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        J[n].rotation.set(s * 0.3 * S(ph) * w + 0.05 * S(t + s) - 0.7 * apart - 1.35 * clap, 0, s * (0.14 + 0.85 * apart - 0.5 * clap));
        J[n + 'M'].rotation.x = -0.3 - 0.4 * apart - 0.1 * clap;
      }
      J.hemA.rotation.x = 0.08 + 0.08 * S(t * 1.6) + 0.3 * w * S(ph);
      J.hum.scale.setScalar(Math.max(0.001, (0.5 + 0.12 * S(t * 23) + 1.5 * beat + 1.5 * apart + 1.0 * clap) * (1 - 1.05 * d)));
      R.ring(J.ringEchoes, d > 0 ? 0 : Math.max(p.awake === false ? 0 : beat, apart, clap));
      if (d > 0) {
        // dead: the stem goes down on his face and the fork falls open, one tine to each side
        J.tL.rotation.z = mix(J.tL.rotation.z, 1.1, d);
        J.tR.rotation.z = mix(J.tR.rotation.z, -0.85, d);
        J.legA.rotation.x = mix(J.legA.rotation.x, 0.1, d);
        J.legB.rotation.x = mix(J.legB.rotation.x, 0.3, d);
      }
      J.rig.rotation.x = 1.45 * d;
    },
    { maxLift: 5 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ SUB-CANTOR (a frightened man who
// will not come out of his choir stall)
/**
 * The conductor of one district. He was given a carved stall of his own, and when the bells began he shut himself in it and never got out: it walks
 * now, because he does. You see a pointed oak box as tall as a door, a pale face at the gap, fingers round the edge. Five small carved heads along the
 * top do his singing. To attack he has to open the doors.
 */
export function subcantor(tex) {
  const C = cellsOf('subcantor'),
    gable = [
      [-0.62, 0],
      [0.62, 0],
      [0.62, 0.42],
      [0.42, 0.62],
      [0.2, 1.0],
      [0, 1.36],
      [-0.2, 1.0],
      [-0.42, 0.62],
      [-0.62, 0.42],
    ];
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 1.3, 0]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.15, 0, 0.02], { a: 0.66, b: 0.66, r0: 0.1, r1: 0.07, r2: 0.05, cellA: C.robeDk, cellB: C.skin, seg: 6 });
        R.box(n + 'M', 0.13, 0.07, 0.32, C.iron, { pos: [0, -0.63, 0.08] });
      }
      // THE STALL
      R.joint('box', 'hips', [0, -0.3, 0]);
      R.J.box.scale.set(1.0, 0.77, 0.76);
      R.box('box', 1.24, 0.14, 0.92, C.woodDk, { pos: [0, 0.04, 0] });
      R.box('box', 1.16, 0.08, 0.84, C.bronzeDk, { pos: [0, 0.14, 0] });
      R.box('box', 1.18, 1.86, 0.07, C.woodDk, { pos: [0, 1.06, -0.4] }); // the back
      for (const s of [-1, 1]) {
        R.box('box', 0.09, 1.86, 0.8, C.wood, { pos: [s * 0.56, 1.06, -0.02] }); // the cheeks
        R.cyl('box', 0.07, 0.08, 2.0, 7, C.wood, { pos: [s * 0.58, 1.12, 0.4] }); // the posts, a bronze ring and a spire on each
        for (const y of [0.3, 1.1, 1.95]) R.cyl('box', 0.095, 0.095, 0.06, 7, C.bronze, { pos: [s * 0.58, y, 0.4] });
        R.cone('box', 0.1, 0.62, 6, C.bronzeDk, { pos: [s * 0.58, 2.42, 0.4] });
        R.cone('box', 0.09, 0.5, 6, C.woodDk, { pos: [s * 0.56, 2.3, -0.36] });
        R.box('box', 0.03, 0.9, 0.22, C.mouth, { pos: [s * 0.61, 1.15, -0.05] }); // a slot in each cheek to look out of
        R.sph('box', 0.03, 5, 4, 'glow', { pos: [s * 0.615, 1.4, 0.0] });
      }
      // the canopy: a pointed gable, a rose of light in it, a finial
      R.prim('box', boardGeom(gable, 0.12), C.wood, { pos: [0, 2.0, 0.38] });
      R.prim('box', boardGeom(gable.map(([x, y]) => [x * 0.94, y * 0.94]), 0.7), C.woodDk, { pos: [0, 2.0, -0.02] }); // prettier-ignore
      R.tor('box', 0.17, 0.035, 5, 12, C.bronze, { pos: [0, 2.6, 0.45] });
      R.cyl('box', 0.15, 0.15, 0.02, 12, C.mouth, { pos: [0, 2.6, 0.45], rot: [PI / 2, 0, 0] });
      R.sph('box', 0.075, 6, 5, 'glow', { pos: [0, 2.6, 0.46], name: 'rose' });
      R.cone('box', 0.06, 0.3, 5, C.bronze, { pos: [0, 3.36, 0.36] });
      for (const s of [-1, 1])
        for (const [x, y] of [
          [0.5, 0.62],
          [0.3, 0.96],
          [0.14, 1.26],
        ])
          R.cone('box', 0.045, 0.17, 4, C.bronzeDk, { pos: [s * x, 2.02 + y, 0.4], rot: [0, 0, -s * 0.7] });
      // the little choir: five carved heads on the beam, mouths open
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.21;
        R.lump('box', 0.085, 1, 0.08, i + 3, C.bone, { pos: [x, 2.12, 0.47], scale: [0.9, 1.15, 0.8] });
        R.box('box', 0.05, 0.02, 0.02, C.mouth, { pos: [x, 2.155, 0.54] });
        R.sph('box', 0.03, 5, 4, 'glow', { pos: [x, 2.075, 0.53], name: 'pm' + i });
      }
      // the doors, half his height, a cross cut in each
      for (const [n, s] of [
        ['doorA', -1],
        ['doorB', 1],
      ]) {
        R.joint(n, 'box', [s * 0.52, 1.02, 0.42]);
        R.box(n, 0.5, 1.68, 0.06, C.wood, { pos: [-s * 0.25, 0, 0] });
        for (const y of [-0.66, 0.0, 0.66]) R.box(n, 0.46, 0.07, 0.03, C.bronze, { pos: [-s * 0.25, y, 0.04] });
        R.box(n, 0.2, 0.42, 0.02, C.woodDk, { pos: [-s * 0.25, -0.33, 0.035] });
        R.box(n, 0.2, 0.42, 0.02, C.woodDk, { pos: [-s * 0.25, 0.33, 0.035] });
      }
      // THE MAN: thin, stooped to fit, wrapped to the chin
      R.joint('spine', 'hips', [0, -0.12, 0.0]);
      R.J.spine.scale.setScalar(0.94);
      R.pleat('spine', V2([[0.14, 0.98], [0.22, 0.82], [0.24, 0.4], [0.3, -0.12]]), 12, 6, 0.08, C.robe, { scale: [1, 1, 0.8] }); // prettier-ignore
      R.box('spine', 0.12, 0.8, 0.03, C.sash, { pos: [0.05, 0.42, 0.21], rot: [0, 0, 0.1] });
      R.joint('neck', 'spine', [0, 0.94, 0.06]);
      R.cyl('neck', 0.055, 0.075, 0.24, 6, C.skin, { pos: [0, 0.08, 0] });
      R.joint('head', 'neck', [0, 0.2, 0.02]);
      R.lump('head', 0.15, 1, 0.08, 17, C.skin, { pos: [0, 0.1, 0], scale: [0.8, 1.3, 0.95] });
      R.lump('head', 0.155, 1, 0.06, 3, C.robeDk, { pos: [0, 0.15, -0.04], scale: [0.88, 1.12, 0.95] });
      R.tor('neck', 0.13, 0.055, 5, 10, C.sash, { pos: [0, 0.06, 0], rot: [PI / 2 + 0.2, 0, 0] }); // a scarf
      for (const s of [-1, 1]) {
        R.sph('head', 0.045, 6, 4, C.iron, { pos: [s * 0.055, 0.12, 0.115] });
        R.sph('head', 0.036, 6, 5, 'glow', { pos: [s * 0.055, 0.12, 0.135] }); // eyes far too wide
        R.box('head', 0.075, 0.022, 0.03, C.mouth, { pos: [s * 0.058, 0.19, 0.125], rot: [0, 0, -s * 0.45] });
      }
      R.box('head', 0.075, 0.022, 0.03, C.mouth, { pos: [0, 0.0, 0.125] });
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.2, 0.84, 0.04], { a: 0.42, b: 0.46, r0: 0.07, r1: 0.055, r2: 0.04, cellA: C.robe, cellB: C.skin, seg: 6 });
        R.lump(n + 'M', 0.055, 0, 0.12, 6, C.skin, { pos: [0, -0.49, 0], scale: [0.95, 1.35, 0.75] });
        for (const f of [-1, 0, 1]) R.cone(n + 'M', 0.014, 0.16, 3, C.bone, { pos: [f * 0.028, -0.62, 0.01], rot: [PI, 0, 0] });
      }
      R.joint('baton', 'armBM', [0, -0.52, 0.03]);
      R.cone('baton', 0.022, 1.0, 5, C.bone, { pos: [0, 0, 0.45], rot: [PI / 2, 0, 0] });
      R.sph('baton', 0.05, 6, 4, 'glow', { pos: [0, 0, 0.96], name: 'batonTip' });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        h = humanoidPose(p, J, { stoop: 0.14, headX: 0.1, hipY: 1.3, leg: 1.32, stride: 0.42, jawOpen: 0, bob: 0.03 }),
        up = p.attack > 0 ? h.raise * (1 - h.rec) : 0,
        slam = h.slam * (1 - h.rec),
        d = h.d;
      J.box.position.set(-J.hips.position.x, -0.3 + 0.03 * Math.abs(S(p.phase)) * w, 0);
      J.box.rotation.set(0.035 * S(p.phase * 2) * w + 0.05 * slam, 0, 0.055 * S(p.phase) * w + 0.012 * S(t * 0.8));
      J.doorA.rotation.y = -0.16 - 0.05 * S(t * 7) * (p.awake ? 1 : 0) - 2.1 * up - 0.5 * d;
      J.doorB.rotation.y = 1.75 + 0.12 * S(t * 0.9) + 0.06 * S(p.phase * 2) * w + 0.3 * up;
      J.spine.position.z = 0.02 + 0.24 * up;
      J.spine.rotation.x = 0.16 + 0.05 * S(t * 1.1) - 0.1 * up + 0.24 * slam;
      J.spine.rotation.z = (0.17 + 0.04 * S(t * 0.7)) * (1 - up); // he keeps behind the leaf that is shut
      J.head.rotation.x = 0.0 + 0.04 * S(t * 7.3) - 0.2 * up;
      J.head.rotation.z = 0.16 * S(t * 0.6) + 0.03 * S(t * 11);
      if (d === 0) {
        // the left hand keeps hold of its door; the right one holds the baton to his chest, then out and up, then at you
        reachFor(J, 'armA', J.doorA, [0.47, 0.42, 0.06], { a: 0.42, b: 0.54, twist: -0.5 });
        reachFor(
          J,
          'armB',
          J.hips,
          [mix(mix(0.22, 0.62, h.raise), 0.2, h.slam), mix(mix(0.72, 1.75, h.raise), 0.95, h.slam), mix(mix(0.34, 0.45, h.raise), 0.95, h.slam)],
          { a: 0.42, b: 0.54, twist: 0.5, w: 1 - h.rec },
        );
      }
      J.baton.rotation.set(-1.15 * (1 - up) - 0.5 * up * (1 - h.slam) + 0.2 * slam, 0.25 * S(t * 1.6) * (1 - up), 0);
      const on = d > 0.1 ? 0 : 1;
      for (let i = 0; i < 5; i++)
        J['pm' + i].scale.setScalar(on ? 0.55 + 0.35 * Math.max(0, S(t * 2.2 - i * 1.3)) + 1.1 * up * (0.7 + 0.3 * S(t * 14 - i * 1.6)) : 0.001);
      J.rose.scale.setScalar(on ? 0.75 + 0.15 * S(t * 2.2) + 1.0 * up : 0.001);
      J.batonTip.scale.setScalar(on ? 1 + 0.25 * S(t * 3) + 1.3 * up : 0.001);
    },
    { maxLift: 5 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ HIVE CANTOR (a nest that sings)
const HC_HOVER = 1.1;
/**
 * She hangs in the air over the podium with her arms out in a cross. From the ribs down she has been built on: a paper nest, ring lapped over ring,
 * and in every ring there are mouths with an amber light behind them. They all sing at once. The choir's threads run from her ten fingertips (the
 * view draws them from the `tip` joints). The comb behind her head opens with the beat.
 */
export function hivecantor(tex) {
  const C = cellsOf('hivecantor');
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0, 0]);
      R.joint('waist', 'body', [0, 1.4, 0]);
      R.J.waist.scale.setScalar(0.94);
      // THE NEST: six lapped skirts of paper, each its own joint, so that it breathes from the top down; the last hangs to a drip of comb
      const RINGS = [
        [0.98, 0.33, 0.4],
        [0.66, 0.44, 0.48],
        [0.32, 0.49, 0.48],
        [-0.04, 0.47, 0.46],
        [-0.38, 0.38, 0.42],
        [-0.68, 0.26, 0.36],
      ];
      RINGS.forEach(([y, r, h], i) => {
        const n = 'ring' + i;
        R.joint(n, 'waist', [0, y, 0]);
        R.pleat(
          n,
          V2([
            [r * 0.5, h * 0.5],
            [r * 0.82, h * 0.3],
            [r, h * 0.02],
            [r * 1.02, -h * 0.3],
            [r * 0.84, -h * 0.5],
          ]),
          12,
          5 + (i % 3),
          0.05,
          i % 2 ? C.skin : C.shroud,
          { hem: 0.6 },
        );
        const m = [3, 5, 5, 5, 4, 3][i];
        for (let k = 0; k < m; k++) {
          // the mouths: a dark cell with a rim, light behind it
          const a = (k / m) * PI * 2 + i * 0.7,
            x = S(a) * r * 1.0,
            z = K(a) * r * 1.0,
            e = 0.075 + 0.02 * ((k + i) % 2);
          R.cyl(n, e * 1.35, e * 1.5, 0.07, 6, C.mouth, { pos: [x * 0.97, -h * 0.12, z * 0.97], rot: [PI / 2, 0, -a] }); // the lips
          R.ico(n, e * 0.62, 0, 'amber', { pos: [x * 1.03, -h * 0.12, z * 1.03] });
        }
      });
      for (const [i, L] of [0.62, 0.46, 0.38].entries()) {
        const a = i * 2.1 + 0.4;
        R.joint('st' + i, 'waist', [S(a) * 0.07, -0.86, K(a) * 0.07]);
        R.tube('st' + i, [[0, 0.06, 0], [S(a) * 0.05, -L * 0.4, K(a) * 0.05], [0, -L, 0]], [0.09, 0.06, 0.008], 6, i ? C.nerveDk : C.shroud); // prettier-ignore
      }
      // HER: ribs, two flat breasts of bone, a long neck
      R.lathe('waist', V2([[0.2, 1.1], [0.23, 1.26], [0.27, 1.4], [0.2, 1.52], [0.075, 1.6]]), 12, C.skin, { scale: [1.12, 1, 0.78] }); // prettier-ignore
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
          R.tube(
            'waist',
            [
              [s * 0.02, 1.4 - i * 0.07, 0.2],
              [s * 0.17, 1.42 - i * 0.07, 0.17],
              [s * 0.27, 1.47 - i * 0.07, 0.02],
            ],
            [0.014, 0.02, 0.012],
            3,
            C.bone,
          );
      R.joint('neck', 'waist', [0, 1.56, 0]);
      R.cyl('neck', 0.055, 0.08, 0.3, 7, C.skin, { pos: [0, 0.12, 0] });
      R.joint('head', 'neck', [0, 0.26, 0.01]);
      R.lump('head', 0.19, 1, 0.05, 41, C.skin, { pos: [0, 0.16, 0], scale: [0.74, 1.2, 0.86] });
      R.box('head', 0.075, 0.18, 0.03, C.mouth, { pos: [0, 0.055, 0.137] }); // the mouth has gone long, chin to nose
      for (const s of [-1, 1]) R.box('head', 0.09, 0.03, 0.03, C.nerveDk, { pos: [s * 0.062, 0.215, 0.142], rot: [0, 0, s * 0.12] }); // the lids are closed: she only listens
      R.sph('head', 0.034, 6, 5, 'glow', { pos: [0, 0.3, 0.142], name: 'third' });
      // THE COMB: a fan of six-sided cells standing behind her head
      R.joint('crest', 'head', [0, 0.2, -0.13]);
      const cellAt = (x, y, r, lit) => {
        R.tor('crest', r, 0.024, 3, 6, C.bone, { pos: [x, y, 0] });
        R.cyl('crest', r * 0.92, r * 0.92, 0.015, 6, C.nerveDk, { pos: [x, y, -0.02], rot: [PI / 2, PI / 6, 0] });
        if (lit) R.ico('crest', r * 0.5, 0, 'amber', { pos: [x, y, 0.0] });
      };
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.62;
        cellAt(S(a) * 0.3, K(a) * 0.3, 0.15, i % 2 === 0);
      }
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.52;
        cellAt(S(a) * 0.545, K(a) * 0.53, 0.115, i % 2);
      }
      // the cross: long thin arms, a torn sleeve of paper, ten long fingers
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('waist', n, [s * 0.27, 1.42, 0], { a: 0.88, b: 0.88, r0: 0.075, r1: 0.055, r2: 0.04, cellA: C.skin, cellB: C.skin, seg: 5 });
        R.lump(n + 'M', 0.075, 0, 0.1, 9, C.skin, { pos: [0, -0.9, 0], scale: [0.9, 1.3, 0.6] });
        for (let i = 0; i < 4; i++)
          R.cone(n, 0.13 - i * 0.012, 0.42 + 0.14 * i, 4, i % 2 ? C.nerve : C.shroud, {
            pos: [s * (0.2 + 0.03 * i), -0.14 - i * 0.22, 0],
            rot: [0, 0, s * (PI / 2 + 0.15)],
            scale: [1, 1, 0.22],
          });
        for (let f = 0; f < 5; f++) {
          const sp = (f - 2) * 0.06,
            L = 0.55 + 0.1 * (2 - Math.abs(f - 2)),
            end = [sp * 1.4, -0.94 - L, 0.07 * (f - 2) - 0.02];
          R.tube(n + 'M', [[sp * 0.4, -0.94, 0], end], [0.024, 0.008], 3, C.bone);
          R.joint('tip' + (s < 0 ? 'A' : 'B') + f, n + 'M', end);
        }
      }
    },
    (p, J) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        beat = p.beat ?? 0,
        up = a > 0 ? (a < 0.55 ? ease(a / 0.55) : 1) : 0;
      J.body.position.y = S(t * 0.9) * 0.03 * (1 - d);
      for (let i = 0; i < 6; i++) {
        // each ring swells a moment after the one above it: the song goes down through her
        const k = 1 + (0.02 * S(t * 1.8 - i * 0.7) + 0.07 * beat * S(PI * clamp01(beat * 1.4 - i * 0.06)) + 0.06 * up * S(t * 16 - i)) * (1 - d);
        J['ring' + i].scale.set(k, 1 - 0.2 * d, k);
        J['ring' + i].rotation.set(0.03 * S(t * 0.8 - i * 0.5), 0.1 * S(t * 0.35 + i), 0.035 * S(t * 0.9 - i * 0.6));
      }
      for (let i = 0; i < 3; i++) J['st' + i].rotation.set(S(t * 1.3 + i * 1.7) * 0.12, 0, K(t * 1.1 + i) * 0.12);
      const lift = 1.2 + 0.95 * up + 0.12 * S(t * 7) * up; // the cross rises to a V as she draws a ring, and trembles
      J.armA.rotation.z = -lift - 0.04 * S(t * 1.2);
      J.armB.rotation.z = lift + 0.04 * S(t * 1.2 + 1);
      J.armA.rotation.x = 0.1 + 0.05 * S(t * 0.8);
      J.armB.rotation.x = 0.1 + 0.05 * S(t * 0.8 + 2);
      J.armAM.rotation.z = -0.1 - 0.12 * up;
      J.armBM.rotation.z = 0.1 + 0.12 * up;
      J.neck.rotation.x = 0.05;
      J.head.rotation.set(0.16 - 0.45 * up + S(t * 0.7) * 0.04, S(t * 0.4) * 0.15, 0.12 + S(t * 0.5) * 0.05);
      J.crest.scale.setScalar(1 + 0.18 * beat + 0.2 * up);
      J.third.scale.setScalar(Math.max(0.001, (0.7 + 0.2 * S(t * 2) + 0.8 * beat + 0.8 * up) * (1 - 1.05 * d)));
      J.waist.rotation.x = 0.05;
      J.rig.rotation.x = -d * 1.5;
    },
    {
      maxLift: 5,
      afterGround: (p, J) => {
        J.rig.position.y += (HC_HOVER + 0.02 * S(p.t * 1.7)) * (1 - ease(clamp01(p.dead)));
      },
    },
  );
}

// ------------------------------------------------------------------------------------------------------------------ GRAFT-MOTHER (a cello that saws
// at herself)
/**
 * She put the first of them together, and she needed something to tune them by, so she used herself. A cello four metres high walks at you on a
 * surgeon's four thin legs. The belly of it is the armour. The strings are her own tendons, from the hip to a face at the top of the neck, and with one
 * enormous arm she draws a bone saw across them. What she is working on hangs from her sides in sacs. When she attacks the other hand comes down.
 */
export function graftmother(tex) {
  const C = cellsOf('graftmother'),
    half = [
      [0.0, 0],
      [0.5, 0.05],
      [0.82, 0.24],
      [0.95, 0.52],
      [0.88, 0.8],
      [0.55, 0.98],
      [0.4, 1.17],
      [0.5, 1.36],
      [0.68, 1.52],
      [0.7, 1.76],
      [0.55, 1.94],
      [0.2, 2.02],
    ],
    fiddle = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
  return makeCreature(
    tex,
    (R) => {
      // four legs of bone and brass, jointed the wrong way
      for (const [n, x, z] of [
        ['legFA', -0.62, 0.42],
        ['legFB', 0.62, 0.42],
        ['legBA', -0.62, -0.42],
        ['legBB', 0.62, -0.42],
      ]) {
        const a = Math.atan2(x, z);
        R.joint(n + 'Y', null, [x * 0.95, 1.12, z * 0.95], [0, a, 0]);
        R.joint(n, n + 'Y', [0, 0, 0]);
        R.cyl(n, 0.1, 0.075, 0.62, 6, C.leg, { pos: [0, 0, 0.31], rot: [PI / 2, 0, 0] });
        R.joint(n + 'M', n, [0, 0, 0.62]);
        R.lump(n + 'M', 0.11, 0, 0.1, 4, C.bronze, { pos: [0, 0, 0] });
        R.cone(n + 'M', 0.075, 1.46, 6, C.bone, { pos: [0, 0, 0.69], rot: [PI / 2, 0, 0] });
      }
      R.joint('body', null, [0, 1.02, 0]);
      // THE CELLO: a back and a belly of varnished wood, ribs of raw flesh between them
      R.prim('body', boardGeom(fiddle, 0.1, 0.12), C.case, { pos: [0, 0, 0.34] });
      R.prim('body', boardGeom(fiddle.map(([x, y]) => [x * 0.94, y * 0.97 + 0.03]), 0.56), C.flesh, { pos: [0, 0, 0] }); // prettier-ignore
      R.prim('body', boardGeom(fiddle, 0.1, 0.14), C.caseDk, { pos: [0, 0, -0.34] });
      for (const s of [-1, 1]) {
        // the f-holes: two long slits with the light in them
        R.tube(
          'body',
          [
            [s * 0.3, 1.24, 0.44],
            [s * 0.38, 1.17, 0.45],
            [s * 0.36, 0.94, 0.5],
            [s * 0.44, 0.7, 0.49],
            [s * 0.52, 0.66, 0.45],
          ],
          [0.05, 0.035, 0.045, 0.035, 0.05],
          5,
          C.boneDk,
        );
        R.box('body', 0.03, 0.42, 0.03, 'glow', { pos: [s * 0.385, 0.94, 0.54], rot: [0, 0, s * 0.14], name: s < 0 ? 'fA' : 'fB' });
      }
      R.box('body', 0.5, 0.1, 0.16, C.bone, { pos: [0, 0.84, 0.54] }); // the bridge: a jawbone, teeth up
      for (const x of [-0.18, -0.06, 0.06, 0.18]) R.cone('body', 0.03, 0.1, 4, C.bone, { pos: [x, 0.93, 0.6] });
      R.box('body', 0.24, 0.5, 0.07, C.bronzeDk, { pos: [0, 0.4, 0.5], rot: [-0.12, 0, 0] });
      // the seams where she was opened, laced shut
      for (const [x, y, r] of [
        [-0.6, 0.5, 0.5],
        [-0.55, 1.62, -0.4],
        [0.62, 1.5, 0.6],
      ]) {
        R.box('body', 0.4, 0.035, 0.03, C.fleshDk, { pos: [x, y, 0.42], rot: [0, 0, r] });
        for (const q of [-0.12, 0, 0.12]) R.box('body', 0.03, 0.15, 0.035, C.iron, { pos: [x + q * K(r), y + q * S(r), 0.43], rot: [0, 0, r + 0.2] });
      }
      // the neck and what she tunes: a long throat over a bronze board, a face where the scroll would be, the ears four pegs
      R.joint('neck', 'body', [0, 1.92, 0.1]);
      R.box('neck', 0.2, 1.1, 0.1, C.bronzeDk, { pos: [0, 0.42, 0.16], rot: [-0.05, 0, 0] });
      R.cyl('neck', 0.1, 0.17, 0.92, 7, C.flesh, { pos: [0, 0.44, 0.02] });
      for (let i = 0; i < 4; i++) R.joint('string' + i, 'body', [(i - 1.5) * 0.11, 0.95, 0.6]);
      for (let i = 0; i < 4; i++)
        R.cyl('string' + i, 0.012, 0.016, 1.92, 3, i % 2 ? C.bone : C.sac, { pos: [(1.5 - i) * 0.022, 0.95, -0.12], rot: [-0.125, 0, (i - 1.5) * 0.024] });
      R.joint('head', 'neck', [0, 0.9, 0.08]);
      R.lump('head', 0.2, 1, 0.07, 6, C.bone, { pos: [0, 0.1, 0.02], scale: [0.8, 1.25, 0.9] });
      R.tor('head', 0.15, 0.07, 6, 10, C.case, { pos: [0, 0.22, -0.14], rot: [0, PI / 2, 0] }); // her hair, coiled into a scroll
      for (const s of [-1, 1]) {
        R.sph('head', 0.05, 6, 4, C.iron, { pos: [s * 0.066, 0.14, 0.16] });
        R.sph('head', 0.03, 5, 4, 'glow', { pos: [s * 0.066, 0.14, 0.195] });
        for (const y of [-0.04, 0.1]) {
          R.cyl('head', 0.02, 0.03, 0.26, 5, C.bronze, { pos: [s * 0.27, y, -0.02], rot: [0, 0, PI / 2] });
          R.lump('head', 0.055, 0, 0.08, 3, C.bronzeDk, { pos: [s * 0.4, y, -0.02], scale: [0.6, 1.1, 0.9] });
        }
      }
      R.box('head', 0.13, 0.035, 0.03, C.fleshDk, { pos: [0, 0.0, 0.165], rot: [0, 0, 0.06] });
      for (const x of [-0.04, 0, 0.04]) R.box('head', 0.014, 0.08, 0.03, C.iron, { pos: [x, 0.0, 0.175] }); // sewn: the strings speak for her
      // the arms: long, bare, one ends in a saw, one in a hand with too much reach
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('body', n, [s * 0.68, 1.74, 0.12], { a: 0.98, b: 1.02, r0: 0.16, r1: 0.11, r2: 0.08, cellA: C.flesh, cellB: C.bone, seg: 7 });
        R.lump(n, 0.2, 1, 0.1, s + 8, C.flesh, { pos: [0, 0, 0] });
        R.cyl(n + 'M', 0.125, 0.125, 0.1, 7, C.bronze, { pos: [0, -0.06, 0] });
        R.lump(n + 'M', 0.13, 0, 0.12, 5, C.flesh, { pos: [0, -1.08, 0], scale: [1, 1.3, 0.8] });
      }
      for (const f of [-1.5, -0.5, 0.5, 1.5]) R.cone('armAM', 0.035, 0.6, 4, C.boneDk, { pos: [f * 0.075, -1.46, 0.03], rot: [PI, 0, f * 0.1] });
      R.joint('saw', 'armBM', [0, -1.12, 0.05]);
      R.box('saw', 1.7, 0.035, 0.03, C.bone, { pos: [-0.62, 0.16, 0] }); // the back of the bow
      R.box('saw', 1.62, 0.09, 0.015, C.iron, { pos: [-0.62, -0.04, 0] }); // the blade
      for (let i = 0; i < 9; i++) R.cone('saw', 0.035, 0.07, 3, C.iron, { pos: [-1.32 + i * 0.175, -0.11, 0], rot: [PI, 0, 0] });
      R.box('saw', 0.05, 0.26, 0.05, C.bronze, { pos: [0.2, 0.06, 0] });
      R.box('saw', 0.05, 0.24, 0.05, C.bronze, { pos: [-1.44, 0.06, 0] });
      // the work in hand: six sacs along her flanks, on hooks
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? 1 : -1,
          k = i >> 1;
        R.joint('sc' + i, 'body', [s * (1.2 + 0.1 * k), 0.98 - 0.1 * k, 0.24 - 0.36 * k]);
        R.tube('sc' + i, [[-s * 0.42, 0.14, 0], [-s * 0.06, 0.18, 0], [0, 0.02, 0], [0, -0.2, 0]], [0.03, 0.035, 0.03, 0.02], 4, C.iron); // prettier-ignore
        R.lump('sc' + i, 0.22 - 0.02 * k, 1, 0.1, i + 50, i % 2 ? C.sac : C.sacDk, { pos: [0, -0.5, 0], scale: [0.85, 1.55, 0.85] });
        R.lump('sc' + i, 0.12, 0, 0.1, i + 60, C.fleshDk, { pos: [0, -0.52, 0.09], scale: [0.7, 1.5, 0.8] });
      }
      R.J.hornEchoes = [...R.echo(R.J.fA, 1, 0.3), ...R.echo(R.J.fB, 1, 0.3)];
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        b = blowPhases(p),
        coil = b.coil,
        slam = b.slam * (1 - b.rec),
        bob = 0.03 * S(t * 1.4) + 0.04 * Math.abs(S(ph)) * w,
        drop = 0.75 * d;
      J.body.position.set(0, 1.02 + bob - drop, 0.18 * slam - 0.1 * coil);
      J.body.rotation.set(-0.05 - 0.1 * coil + 0.2 * slam - 0.5 * d, 0.03 * S(t * 0.6), -0.33 * (1 - d) + 0.03 * S(ph) * w + 0.02 * S(t * 0.9) + 0.22 * d);
      for (const [n, q] of [
        ['legFA', 0],
        ['legBB', 0.3],
        ['legFB', PI],
        ['legBA', PI + 0.3],
      ]) {
        const lift = Math.max(0, K(ph + q)) * w,
          y = 1.12 + bob - drop,
          u = -0.36 - 0.35 * lift - 0.45 * d,
          knee = y + 0.62 * S(-u);
        J[n + 'Y'].position.y = y;
        J[n].rotation.set(u, 0.22 * S(ph + q) * w, 0);
        J[n + 'M'].rotation.x = Math.asin(Math.max(-1, Math.min(1, (knee - 0.22 * lift) / 1.42))) - u;
      }
      // she plays: the saw goes across, and across, and the strings answer; the free hand walks up and down the neck
      const stroke = S(t * 1.5) * (1 - b.w) * (1 - d),
        play = (1 - b.w) * (1 - d);
      for (let i = 0; i < 4; i++) J['string' + i].rotation.z = 0.006 * S(t * 60 + i * 2) * (0.4 + Math.abs(K(t * 1.5))) * play + 0.012 * S(t * 45 + i) * coil;
      if (d === 0) {
        reachFor(
          J,
          'armB',
          J.body,
          [mix(mix(0.95 + 0.42 * stroke, 1.35, coil), 0.7, slam), mix(mix(1.12, 1.9, coil), 0.7, slam), mix(0.8, 1.25, Math.max(slam, 0.3 * coil))],
          { a: 0.98, b: 1.12, twist: 0.7 },
        );
        reachFor(
          J,
          'armA',
          J.body,
          [mix(mix(-0.12, -0.7, coil), -0.3, slam), mix(mix(2.3 + 0.2 * S(t * 0.75), 3.3, coil), 0.1, slam), mix(mix(0.42, 0.35, coil), 1.7, slam)],
          { a: 0.98, b: 1.12, twist: -0.7 },
        );
        J.saw.rotation.set(0, 0, 0);
        within2(J.saw, J.rig); // the blade stays level across the strings whatever the wrist does
        J.saw.rotation.z += 0.12 * S(t * 1.5 + 1) * play - 0.5 * coil;
      } else {
        J.armA.rotation.set(-0.5 * d, 0, -0.95 * d);
        J.armB.rotation.set(-0.3 * d, 0, 1.1 * d);
        J.armAM.rotation.x = J.armBM.rotation.x = -0.2;
      }
      J.neck.rotation.set(0.04 * S(t * 0.8) + 0.4 * d, 0, 0.1 + 0.05 * S(t * 0.7) + 0.04 * stroke);
      J.head.rotation.set(0.22 + 0.05 * S(t * 0.9) - 0.4 * coil + 0.5 * d, 0.2 * S(t * 0.5), 0.2 + 0.08 * stroke); // the head on one side, listening to it
      const lit = d > 0.1 ? 0.001 : 0.6 + 0.25 * Math.abs(K(t * 1.5)) * play + 0.9 * (p.attack > 0 ? b.raise * (1 - b.rec) : 0);
      J.fA.scale.set(lit * 1.3, Math.min(1.1, 0.5 + lit * 0.5), 1);
      J.fB.scale.copy(J.fA.scale);
      for (let i = 0; i < 6; i++) J['sc' + i].rotation.set(0.05 * S(t * 1.1 + i), 0, S(t * 1.1 + i * 1.7) * 0.05 + 0.08 * S(ph + i) * w);
      R.ring(J.hornEchoes, d > 0 ? 0 : coil);
    },
    { maxLift: 5 },
  );
}
const QA = new THREE.Quaternion(),
  QB = new THREE.Quaternion();
/** undo every turn above joint `o` up to `top`: it hangs true */
function within2(o, top) {
  QA.identity();
  for (let q = o.parent; q && q !== top; q = q.parent) QA.premultiply(QB.setFromEuler(q.rotation));
  o.quaternion.copy(QA.invert());
}

// ------------------------------------------------------------------------------------------------------------------ GRAND CANTOR (a man on his hands
// and knees, and the horn that swallowed his head)
/**
 * The greatest voice of the Choir, so they gave him the greatest horn. He goes on all fours under the weight of it, four metres to the shoulder, every
 * rib showing, on hands that are the size of doors. Organ pipes have come up through his spine. The horn is where his head was; look into it when it
 * faces you and there he is, a long way down, still singing. To speak he rears; to strike he drops the horn on you.
 */
export function grandcantor(tex) {
  const C = cellsOf('grandcantor');
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 2.75, 0]);
      R.joint('chest', 'body', [0, 0, 0.55]);
      R.lump('chest', 0.55, 1, 0.14, 5, C.flesh, { pos: [0, 0.06, 0], scale: [0.85, 0.9, 1.35] });
      R.tube(
        'chest',
        [
          [0, 0.72, 0.75],
          [0, 0.35, 0.98],
          [0, -0.35, 1.0],
          [0, -0.78, 0.6],
          [0, -0.8, -0.3],
        ],
        [0.13, 0.1, 0.09, 0.08, 0.05],
        5,
        C.bone,
      ); // the breastbone
      R.tube(
        'chest',
        [
          [0, 0.7, 0.8],
          [0, 0.82, 0.2],
          [0, 0.8, -0.5],
          [0, 0.55, -1.2],
        ],
        [0.2, 0.2, 0.18, 0.12],
        6,
        C.skin,
      ); // the spine
      for (const s of [-1, 1]) R.lump('chest', 0.36, 1, 0.08, s + 4, C.skin, { pos: [s * 0.55, 0.42, 0.42], scale: [1.1, 0.8, 1.05] }); // the shoulders
      for (let i = 0; i < 6; i++) {
        // the cage of him: ribs you could put an arm between
        const z = 0.72 - i * 0.27,
          r = 0.84 - 0.045 * Math.abs(i - 2);
        R.tor('chest', r, 0.07, 4, 12, C.bone, { pos: [0, 0.0, z], rot: [0.22, 0, 0], scale: [0.95, 0.98, 1] });
      }
      R.lump('body', 0.5, 1, 0.08, 7, C.flesh, { pos: [0, 0.18, -0.55], scale: [0.95, 0.75, 1.25] }); // no belly at all
      R.joint('rump', 'body', [0, 0, -1.2]);
      R.lump('rump', 0.62, 1, 0.08, 3, C.skin, { pos: [0, 0.08, 0], scale: [1.05, 0.85, 0.9] });
      for (let i = 0; i < 4; i++)
        R.rag('rump', 0.42, 0.95 + 0.2 * (i % 2), 0.12, 0.5, i % 2 ? C.chitinDk : C.chitin, {
          pos: [(i - 1.5) * 0.36, -0.35, -0.42 + 0.1 * Math.abs(i - 1.5)],
          rot: [0.12, 0, (i - 1.5) * 0.12],
        });
      // arms for forelegs, legs folded behind; hands on all four
      const limb = (n, at, a, bl, r0, r1, r2, h) => {
        R.limb(n[4] === 'F' || n[3] === 'F' ? 'chest' : 'rump', n, at, { a, b: bl, r0, r1, r2, cellA: C.skin, cellB: C.leg, seg: 6 });
        R.lump(n, r0 * 1.35, 1, 0.1, 6, C.skin, { pos: [0, 0, 0] });
        R.lump(n + 'M', r1 * 1.25, 0, 0.1, 6, C.skin, { pos: [0, 0, 0] });
        for (const y of [-0.34, -0.5]) R.cyl(n + 'M', r1 * 1.12, r1 * 1.12, 0.1, 6, C.bronzeDk, { pos: [0, y - 0.3, 0] });
        R.joint(n + 'H', n + 'M', [0, -bl, 0]);
        R.lump(n + 'H', 0.26 * h, 1, 0.1, 5, C.skin, { pos: [0, 0.02, 0.1], scale: [1.1, 0.5, 1.2] });
        for (const f of [-0.75, -0.3, 0.12, 0.52]) {
          const l = (0.56 - 0.12 * Math.abs(f)) * h;
          R.tube(
            n + 'H',
            [
              [S(f) * 0.2 * h, 0.03, 0.12 + K(f) * 0.2 * h],
              [S(f) * (0.2 * h + l * 0.5), 0.13 * h, 0.12 + K(f) * (0.2 * h + l * 0.5)],
              [S(f) * (0.2 * h + l), -0.03, 0.12 + K(f) * (0.2 * h + l)],
            ],
            [0.085 * h, 0.07 * h, 0.03],
            3,
            C.skin,
          );
        }
      };
      limb('legFA', [-0.74, 0.1, 0.35], 1.35, 1.5, 0.27, 0.2, 0.15, 1.15);
      limb('legFB', [0.74, 0.1, 0.35], 1.35, 1.5, 0.27, 0.2, 0.15, 1.15);
      limb('legBA', [-0.5, 0, 0], 1.45, 1.55, 0.28, 0.19, 0.13, 0.9);
      limb('legBB', [0.5, 0, 0], 1.45, 1.55, 0.28, 0.19, 0.13, 0.9);
      // the pipes: seven, through the spine
      const NP = 7;
      for (let i = 0; i < NP; i++) {
        const z = 0.55 - i * 0.34,
          h = [0.8, 1.25, 1.65, 1.8, 1.5, 1.1, 0.7][i];
        R.joint('pipe' + i, 'body', [(i % 2 ? 0.1 : -0.1) * 1.2, i < 4 ? 0.72 : 0.5, z], [-0.12 - 0.09 * i, 0, i % 2 ? -0.1 : 0.1]);
        R.cyl('pipe' + i, 0.13, 0.1, h, 6, i % 2 ? C.bone : C.bronze, { pos: [0, h / 2, 0] });
        R.lump('pipe' + i, 0.19, 0, 0.12, i, C.flesh, { pos: [0, 0.02, 0], scale: [1, 0.6, 1] }); // the skin has healed round it
        R.cyl('pipe' + i, 0.155, 0.155, 0.08, 6, C.bronzeDk, { pos: [0, h - 0.04, 0] });
        R.box('pipe' + i, 0.13, 0.09, 0.05, C.mouth, { pos: [0, 0.3, 0.11] });
        R.sph('pipe' + i, 0.11, 5, 3, 'glow', { pos: [0, h, 0], name: 'pm' + i });
      }
      R.J.npipes = NP;
      // THE HORN: the neck goes up into it, a petalled flare, raw inside
      R.joint('horn', 'chest', [0, 0.84, 0.68]);
      R.tube('horn', [[0, -0.75, -0.3], [0, 0.0, 0.0], [0, 0.5, 0.0], [0, 0.9, 0.0]], [0.42, 0.33, 0.28, 0.27], 8, C.skin); // prettier-ignore
      for (const y of [0.35, 0.6]) R.tor('horn', 0.31, 0.055, 3, 10, C.bronzeDk, { pos: [0, y, 0], rot: [PI / 2, 0, 0] });
      for (const s of [-1, 1]) R.tube('horn', [[s * 0.2, -0.45, 0.15], [s * 0.3, 0.1, 0.12], [s * 0.26, 0.7, 0.06]], [0.05, 0.065, 0.03], 5, C.flesh); // prettier-ignore
      const flare = bellProfile(1.35, 0.27, 1.42, 2.3, 6).map((q) => new THREE.Vector2(q.x, 0.85 + (1.35 - q.y)));
      R.J.flare = R.pleat('horn', flare, 16, 8, 0.045, C.horn, { hem: 0 });
      R.pleat('horn', flare.map((q) => new THREE.Vector2(q.x * 0.95, q.y + 0.02)), 16, 8, 0.045, C.hornIn, { hem: 0, inside: true }); // prettier-ignore
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + PI / 16;
        R.tube(
          'horn',
          [
            [S(a) * 0.3, 0.9, K(a) * 0.3],
            [S(a) * 0.5, 1.45, K(a) * 0.5],
            [S(a) * 0.96, 1.95, K(a) * 0.96],
            [S(a) * 1.44, 2.2, K(a) * 1.44],
          ],
          [0.03, 0.035, 0.035, 0.05],
          3,
          C.bronzeDk,
        );
      }
      // and the man, at the bottom of it
      R.joint('face', 'horn', [0, 1.12, 0]);
      R.lump('face', 0.27, 1, 0.06, 3, C.bone, { pos: [0, 0.0, 0], scale: [0.85, 0.75, 1.1] });
      R.box('face', 0.17, 0.04, 0.2, C.mouth, { pos: [0, 0.2, 0.12] });
      for (const s of [-1, 1]) R.sph('face', 0.045, 6, 4, 'glow', { pos: [s * 0.09, 0.2, -0.07] });
      R.sph('face', 0.07, 6, 5, 'glow', { pos: [0, 0.2, 0.12], name: 'plug' });
      // three bells under the breastbone
      for (let i = 0; i < 3; i++) {
        R.joint('bb' + i, 'chest', [(i - 1) * 0.36, -0.82 + 0.06 * Math.abs(i - 1), 0.1]);
        R.bell('bb' + i, 0.44, 0.19, C.bronze, C.bronzeDk, { pos: [0, -0.46, 0], seg: 8 });
      }
      R.J.hornEchoes = R.echo(R.J.flare, 1, 0.1);
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        a = p.attack,
        d = ease(clamp01(p.dead)),
        br = S(t * 1.1),
        rear = a > 0 ? ease(clamp01(a / 0.55)) * (1 - ease(clamp01((a - 0.8) / 0.2))) : 0,
        slam = a > 0.55 ? ease(clamp01((a - 0.55) / 0.12)) * (1 - ease(clamp01((a - 0.7) / 0.3))) : 0,
        pitch = -0.2 * rear * (1 - slam) + 0.06 * slam;
      J.body.position.y = 2.75 - 0.07 * Math.abs(S(ph)) * w + 0.03 * br + 0.16 * rear * (1 - slam) - 0.2 * slam - 2.05 * d;
      J.body.rotation.set(pitch, 0.04 * S(ph) * w, 0.045 * S(ph) * w);
      J.chest.scale.setScalar(1 + 0.02 * br + 0.07 * rear);
      J.rump.rotation.set(0, 0, 0.05 * S(ph + 1) * w);
      // the hands find the floor: arms bend at the elbow outward and back, the thighs fold forward
      const plant = (n, at, q, s, fwd, la, lb) => {
        const c = Math.max(0, K(ph + q)) * w,
          x = at[0] + s * (0.27 + 0.67 * d),
          z = at[1] + 0.55 * S(ph + q) * w + fwd * 0.9 * d;
        reachFor(J, n, FLOOR, [x, 0.14 + 0.5 * c, z], { a: la, b: lb, twist: n[3] === 'F' ? -s * (0.9 + 1.2 * d) : PI - s * 0.35, w: 1 });
        level(J, n + 'H', 0.5 * c);
      };
      J.rig.rotation.z = 0;
      plant('legFA', [-0.74, 1.05], 0, -1, 1, 1.35, 1.5);
      plant('legFB', [0.74, 1.05], PI, 1, 1, 1.35, 1.5);
      plant('legBA', [-0.5, -1.35], PI + 0.4, -1, -1, 1.45, 1.55);
      plant('legBB', [0.5, -1.35], 0.4, 1, -1, 1.45, 1.55);
      J.horn.rotation.x = 0.74 + 0.04 * br - 0.5 * rear * (1 - slam) + 0.6 * slam + 0.6 * d;
      J.horn.rotation.z = 0.05 * S(t * 0.7) + 0.35 * d;
      J.face.rotation.set(0.06 * S(t * 0.9), 0.1 * S(t * 0.6), 0);
      J.plug.scale.setScalar(d > 0.1 ? 0.001 : 0.8 + 0.3 * S(t * 3.3) + 2.4 * rear);
      R.ring(J.hornEchoes, d > 0 ? 0 : rear);
      for (let i = 0; i < J.npipes; i++)
        J['pm' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + 0.3 * (0.5 + 0.5 * S(t * 1.8 + i)) + 1.0 * rear * (0.5 + 0.5 * S(t * 9 - i)));
      for (let i = 0; i < 3; i++) J['bb' + i].rotation.set(0.1 * S(t * 1.5 + i) + 1.7 * d, 0, S(t * 1.7 + i * 2) * 0.12 * (1 - d) + 0.3 * S(ph + i) * w);
    },
    { maxLift: 6 },
  );
}
/** the rig's own floor, for hands and feet that are planted */
const FLOOR = { floor: true };
/** a planted hand lies flat; `pitch` peels the wrist off first */
function level(J, name, pitch) {
  within2(J[name], J.rig);
  J[name].quaternion.multiply(QB.setFromAxisAngle(TMP.set(1, 0, 0), pitch));
}

// ------------------------------------------------------------------------------------------------------------------ GATE WARDEN (two hands, praying)
/**
 * The last gate is a pair of hands. They come up out of two great bells, taller than houses, and lean together until the fingers lock; the way through
 * is between the wrists. An eye hangs there on a chain. It opens to look for you (`p.sweep`: 0 none, 0..1 the tell, 1..2 the beam; `p.aim`: the beam's
 * angle), and a ring of light stands behind it all. When it strikes, the hands come apart, go up, and come down. Beaten, they fall open.
 */
export function gatewarden(tex) {
  const C = cellsOf('gatewarden');
  return makeCreature(
    tex,
    (R) => {
      R.joint('all', null, [0, 0, 0]);
      R.J.all.scale.setScalar(1.21);
      for (const [n, s] of [
        ['A', -1],
        ['B', 1],
      ]) {
        const f = 'fore' + n,
          h = 'hand' + n;
        R.joint('base' + n, 'all', [s * 1.42, 0, 0]);
        R.box('base' + n, 1.3, 0.34, 1.3, C.stoneDk, { pos: [0, 0.17, 0] });
        R.box('base' + n, 1.1, 0.16, 1.1, C.stone, { pos: [0, 0.42, 0] });
        // the cuff: a bell, mouth up, that the arm has grown out of
        R.lathe(
          'base' + n,
          churchBell(1.35, 0.6, { crown: 0.6, waist: 0.72 })
            .filter((_, i, a) => i % 2 === 0 || i === a.length - 1)
            .map((q) => new THREE.Vector2(q.x, 1.85 - q.y)),
          10,
          C.bronze,
        );
        R.tor('base' + n, 0.6, 0.075, 4, 12, C.bronzeDk, { pos: [0, 1.83, 0], rot: [PI / 2, 0, 0] });
        R.tor('base' + n, 0.45, 0.05, 3, 11, C.verd, { pos: [0, 1.0, 0], rot: [PI / 2, 0, 0] });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * PI * 2 + 0.3;
          R.lump('base' + n, 0.13, 0, 0.14, i, C.chitin, { pos: [S(a) * 0.5, 1.93, K(a) * 0.5], scale: [1, 1.3, 1] });
        }
        // the forearm: two bones and the cords between them
        R.joint(f, 'base' + n, [0, 1.5, 0]);
        R.lathe(f, V2([[0.36, 0], [0.45, 0.45], [0.46, 0.95], [0.36, 1.6], [0.28, 2.25], [0.27, 2.62]]), 10, C.bone, { scale: [1, 1, 0.82] }); // prettier-ignore
        for (const [x, z] of [
          [-0.13, 0.3],
          [0.1, 0.32],
          [0.02, -0.33],
        ])
          R.tube(f, [[x * 1.5, 0.3, z * 1.05], [x * 1.3, 1.1, z * 1.12], [x, 2.55, z * 0.72]], [0.07, 0.08, 0.05], 4, C.boneDk); // prettier-ignore
        for (const y of [1.35, 2.2]) R.tor(f, y < 2 ? 0.43 : 0.33, 0.06, 3, 11, C.bronze, { pos: [0, y, 0], rot: [PI / 2, 0, 0], scale: [1, 0.86, 1] }); // bracelets
        for (let i = 0; i < 3; i++) R.cone(f, 0.12, 0.42, 5, C.chitinDk, { pos: [s * (0.42 - 0.03 * i), 0.55 + i * 0.55, 0], rot: [0, 0, -s * 1.0] });
        // the hand
        R.joint(h, f, [0, 2.6, 0]);
        R.lump(h, 0.5, 1, 0.06, s + 6, C.bone, { pos: [0, 0.42, 0], scale: [0.62, 1.05, 1.12] });
        R.lump(h, 0.3, 1, 0.08, s + 2, C.bone, { pos: [-s * 0.1, 0.22, 0.42], scale: [0.8, 1.2, 0.8] }); // the root of the thumb
        for (let k = 0; k < 4; k++) {
          const z = 0.4 - k * 0.27,
            l = [0.66, 0.76, 0.72, 0.56][k];
          R.joint(h + k, h, [0, 0.82, z]);
          R.lump(h + k, 0.135, 0, 0.08, k, C.boneDk, { pos: [0, 0, 0] });
          R.cyl(h + k, 0.105, 0.13, l, 5, C.bone, { pos: [0, l / 2, 0] });
          R.joint(h + k + 'M', h + k, [0, l, 0]);
          R.lump(h + k + 'M', 0.115, 0, 0.08, k, C.boneDk, { pos: [0, 0, 0] });
          R.cyl(h + k + 'M', 0.06, 0.1, l * 0.85, 5, C.bone, { pos: [0, l * 0.42, 0] });
          R.cone(h + k + 'M', 0.055, 0.2, 4, C.stoneDk, { pos: [s * 0.045, l * 0.86, 0], rot: [0, 0, 0] });
        }
        R.tube(h, [[-s * 0.12, 0.25, 0.5], [-s * 0.2, 0.62, 0.68], [-s * 0.14, 1.02, 0.66]], [0.15, 0.12, 0.06], 6, C.bone); // prettier-ignore
      }
      // THE EYE on its chain
      R.joint('chain', 'all', [0, 5.35, 0.12]);
      for (let i = 0; i < 5; i++)
        R.tor('chain', 0.11, 0.035, 3, 6, C.iron, { pos: [0, -0.1 - i * 0.2, 0], rot: [0, i % 2 ? PI / 2 : 0, 0], scale: [0.8, 1.2, 1] });
      R.joint('eyeG', 'chain', [0, -1.72, 0]);
      R.sph('eyeG', 0.62, 10, 6, C.stoneDk);
      R.tor('eyeG', 0.64, 0.08, 4, 14, C.bronze, { rot: [0.0, 0, 0] });
      R.sph('eyeG', 0.44, 10, 6, 'glow', { pos: [0, 0, 0.35], name: 'iris' });
      R.box('eyeG', 0.09, 0.44, 0.06, C.mouth, { pos: [0, 0, 0.785], name: 'slit' });
      R.joint('lid', 'eyeG', [0, 0, 0]);
      for (const up of [1, -1]) {
        const g = new THREE.SphereGeometry(0.7, 11, 4, 0, PI, up > 0 ? 0.05 : PI / 2 - 0.02, PI / 2 - 0.03);
        if (up > 0) R.prim('lid', g, C.chitin);
        else {
          R.joint('lid2', 'eyeG', [0, 0, 0]);
          R.prim('lid2', g, C.chitinDk);
        }
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 2.2;
        R.cone('lid', 0.035, 0.3, 4, C.iron, { pos: [S(a) * 0.72, 0.04, K(a) * 0.72], rot: [1.2, a, 0], scale: [1, 1, 1] });
      } // lashes
      // THE RING OF LIGHT behind it
      R.joint('halo', 'all', [0, 3.7, -0.85]);
      R.joint('ring', 'halo', [0, 0, 0]);
      R.tor('ring', 2.05, 0.075, 3, 32, 'glow');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        R.ico('ring', 0.16, 0, 'glow', { pos: [K(a) * 2.05, S(a) * 2.05, 0], name: 'bead' + i });
      }
      // two votive bells hang from the wrists
      for (const [n, s] of [
        ['A', -1],
        ['B', 1],
      ]) {
        R.joint('hb' + n, 'fore' + n, [-s * 0.42, 2.18, 0.1]);
        R.bell('hb' + n, 0.5, 0.21, C.bronze, C.bronzeDk, { pos: [0, -0.62, 0], seg: 9 });
        R.cyl('hb' + n, 0.02, 0.02, 0.16, 4, C.iron, { pos: [0, -0.06, 0] });
      }
    },
    (p, J) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        sw = p.sweep || 0,
        fl = p.flash || 0,
        awake = p.awake !== false,
        rear = a > 0 ? ease(clamp01(a / 0.5)) * (1 - ease(clamp01((a - 0.8) / 0.2))) : 0,
        slam = a > 0.5 ? ease(clamp01((a - 0.5) / 0.14)) * (1 - ease(clamp01((a - 0.72) / 0.28))) : 0,
        part = Math.max(rear, slam);
      for (const [n, s] of [
        ['A', -1],
        ['B', 1],
      ]) {
        const breathe = 0.012 * S(t * 0.8);
        // the arms lean together; for the blow they part, go back, and fall forward
        J['fore' + n].rotation.set(-0.2 * rear * (1 - slam) + 0.62 * slam + 1.5 * d + 0.01 * S(t * 0.6 + s), 0, s * (0.13 + breathe - 0.26 * part - 0.2 * d));
        J['hand' + n].rotation.set(-0.3 * rear * (1 - slam) + 0.7 * slam + 0.25 * d, 0, s * (0.4 + breathe - 0.5 * part - 0.4 * d));
        for (let k = 0; k < 4; k++) {
          // the fingers cross at the top, one hand's between the other's, and tighten one after another
          const grip = 0.03 * S(t * 1.1 - k * 0.7);
          J['hand' + n + k].rotation.set((k - 1.5) * -0.13 * part + (s < 0 ? 0.0 : -0.1), 0, s * (0.42 + grip - 0.55 * part + 0.25 * slam - 0.2 * d));
          J['hand' + n + k + 'M'].rotation.z = s * (0.85 + grip - 0.75 * part + 0.45 * slam - 0.35 * d);
        }
      }
      const open = d > 0 ? 0 : sw > 0 ? ease(clamp01(sw / 0.55)) : awake ? 0.68 + 0.07 * S(t * 0.9) : 0;
      J.lid.rotation.x = -open * 1.15;
      J.lid2.rotation.x = open * 0.7;
      J.chain.position.set(0, 5.35 - 2.85 * d, 0.12 + 1.3 * d);
      J.chain.rotation.set(0.02 * S(t * 0.9) + 0.15 * slam, 0, 0.03 * S(t * 0.7));
      J.eyeG.rotation.y = sw > 1 ? Math.max(-1.3, Math.min(1.3, p.aim || 0)) : (sw > 0 ? (p.aim || 0) * ease(clamp01(sw)) * 0.9 : 0.12 * S(t * 0.6)) * (1 - d);
      J.iris.scale.setScalar(d > 0.05 || open < 0.12 ? 0.001 : (0.62 + 0.38 * open) * (1 + 0.05 * S(t * 3) + 0.3 * fl + (sw > 1 ? 0.12 : 0)));
      J.slit.scale.set(1 + (sw > 1 ? 0.6 : 0), open < 0.12 || d > 0.05 ? 0.001 : 0.35 + 0.65 * open, 1);
      J.hbA.rotation.z = S(t * 1.5) * 0.1 * (1 - d) + 0.2 * rear * S(t * 9);
      J.hbB.rotation.z = S(t * 1.3 + 2) * 0.1 * (1 - d) - 0.2 * rear * S(t * 9 + 1);
      J.halo.position.y = 3.7 - 3 * d;
      J.ring.rotation.z = t * 0.35 + 0.2 * rear;
      J.ring.scale.setScalar(d > 0.1 ? 0.001 : 1 + 0.03 * S(t * 2) + 0.14 * rear + 0.05 * Math.min(1, sw));
      for (let i = 0; i < 8; i++) J['bead' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.7 + 0.5 * (0.5 + 0.5 * S(t * 3 - i)) + 1.0 * rear);
      J.rig.rotation.x = 0;
    },
    { maxLift: 8 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ ROOT BELL (the quay's bell, grown
// wrong)
/**
 * You have seen this bell. It hung over the quay in the first hour of the war, whole and golden, and Ines shot at it. This is what it is a copy of:
 * split from lip to shoulder into five staves that do not quite close, black root grown through every crack and trailing where a clapper should be,
 * and a heart beating in the dark inside. The staves open like a hand for the Last Note (`p.last`). It hangs from its chain and swings.
 */
export function rootbell(tex) {
  const C = cellsOf('rootbell'),
    H = 2.55,
    RL = 1.5,
    Y0 = 1.3,
    N = 5,
    prof = churchBell(H, RL, { crown: 0.42, waist: 0.62 }).reverse(), // lip first
    /** the bell's radius at height y above its lip */
    rad = (y) => {
      for (let j = 1; j < prof.length; j++)
        if (y <= prof[j].y) return mix(prof[j - 1].x, prof[j].x, clamp01((y - prof[j - 1].y) / Math.max(1e-6, prof[j].y - prof[j - 1].y)));
      return prof[prof.length - 1].x;
    };
  /** one stave: a fifth of the bell with torn edges; `inside` = its raw side */
  const stave = (k, inside) => {
    const seg = 5,
      wide = (PI * 2) / N,
      pos = [],
      uv = [],
      idx = [];
    for (let j = 0; j < prof.length; j++)
      for (let i = 0; i <= seg; i++) {
        const u = i / seg,
          open = 0.17 * (1 - j / (prof.length - 1)) ** 0.7, // the crack is widest at the lip
          jag = (i === 0 || i === seg ? 1 : 0) * 0.045 * S(j * 2.6 + k * 1.7 + i),
          a = (u - 0.5) * (wide - 2 * open) + jag,
          r = prof[j].x * (inside ? 0.93 : 1),
          chip = j === 0 ? 0.16 * Math.max(0, S(k * 2.1 + i * 1.9)) : 0;
        pos.push(S(a) * r, prof[j].y + chip, K(a) * r);
        uv.push(u, j / (prof.length - 1));
      }
    for (let j = 0; j < prof.length - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i,
          b = a + 1,
          c = a + seg + 1,
          e = c + 1;
        if (inside) idx.push(a, e, b, a, c, e);
        else idx.push(a, b, e, a, e, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return makeCreature(
    tex,
    (R) => {
      R.joint('swing', null, [0, 2.15, 0]);
      R.joint('bell', 'swing', [0, -2.15, 0]);
      R.joint('cage', 'bell', [0, Y0, 0]);
      for (let k = 0; k < N; k++) {
        const a = (k / N) * PI * 2;
        R.joint('turn' + k, 'cage', [0, 0, 0], [0, a, 0]);
        R.joint('st' + k, 'turn' + k, [0, H * 0.93, 0.34]); // each stave hinges at the shoulder
        const at = [0, -H * 0.93, -0.34],
          band = (y, r, w, c) =>
            R.tube(
              'st' + k,
              Array.from({ length: 6 }, (_, i) => [S(-0.53 + i * 0.212) * r, y - H * 0.93, K(-0.53 + i * 0.212) * r - 0.34]),
              Array(6).fill(w),
              4,
              c,
            );
        R.prim('st' + k, stave(k, false), k === 1 ? C.verd : C.bronze, { pos: at });
        R.prim('st' + k, stave(k, true), C.crack, { pos: at });
        band(0.1, RL * 1.0, 0.09, C.bronzeDk);
        band(H * 0.36, rad(H * 0.36) + 0.01, 0.05, C.bronzeDk);
        band(H * 0.8, rad(H * 0.8) + 0.01, 0.05, C.bronzeDk);
        // the root that came through beside it: up from the dark, out of the crack, and round over the next stave
        const q = PI / N;
        const go = [
          // it hangs to the floor like a jellyfish's arm, comes in under the lip, out through the crack and winds up the outside
          [q + 0.5 * S(k * 2.3), -1.28 + 0.28 * ((k * 2) % 3), 1.3 + 0.2 * S(k * 1.7)],
          [q + 0.25 * S(k * 2.3), -0.7, 1.52],
          [q + 0.04, -0.18, 1.34],
          [q, 0.12, rad(0.12) + 0.1],
          [q - 0.1, 0.62, rad(0.62) + 0.12],
          [q + 0.14, 1.15, rad(1.15) + 0.1],
          [q + 0.62, 1.62, rad(1.62) + 0.09],
          [q + 1.05, 2.05, rad(2.05) + 0.08],
          [q + 1.35, 2.5, rad(2.5) + 0.04],
        ].map(([g, y, r]) => [S(g) * r, y, K(g) * r]);
        R.tube('turn' + k, go, [0.02, 0.1, 0.16, 0.19, 0.16, 0.14, 0.115, 0.09, 0.05], 6, k % 2 ? C.root : C.rootDk);
        // a branch off it, and thorns of old bone
        R.tube(
          'turn' + k,
          [
            [q - 0.08, 0.6, rad(0.6) + 0.1],
            [q - 0.42, 0.85, rad(0.85) + 0.07],
            [q - 0.62, 1.35, rad(1.35) + 0.05],
          ].map(([g, y, r]) => [S(g) * r, y, K(g) * r]),
          [0.1, 0.07, 0.015],
          5,
          C.root,
        );
        for (const [y, g] of [
          [0.35, -0.06],
          [0.95, 0.06],
          [1.6, 0.6],
        ])
          R.cone('turn' + k, 0.055, 0.44, 4, C.bone, {
            pos: [S(q + g) * (rad(y) + 0.34), y + 0.06, K(q + g) * (rad(y) + 0.34)],
            rot: [PI / 2 - 0.4, q + g, 0, 'YXZ'],
          });
      }
      // the crown it hangs by, choked in root
      R.cyl('cage', 0.36, 0.62, 0.2, 10, C.bronzeDk, { pos: [0, H + 0.02, 0] });
      R.lump('cage', 0.4, 1, 0.16, 4, C.rootDk, { pos: [0, H + 0.12, 0], scale: [1.1, 0.55, 1.1] });
      for (const s of [-1, 1]) R.tor('cage', 0.16, 0.055, 5, 9, C.iron, { pos: [s * 0.14, H + 0.32, 0], rot: [0, 0, s * 0.35] });
      // the heart, and what trails from it in place of a clapper
      R.joint('heart', 'cage', [0, 1.05, 0]);
      R.lump('heart', 0.62, 2, 0.1, 4, 'amber', { scale: [1, 1.15, 1] });
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + 0.3,
          L = 1.25 + 0.2 * ((i * 2) % 3);
        R.joint('tail' + i, 'cage', [S(a) * 0.3, 0.35, K(a) * 0.3]);
        R.tube(
          'tail' + i,
          [
            [0, 0.5, 0],
            [S(a) * 0.12, 0, K(a) * 0.12],
            [S(a) * 0.42, -L * 0.5, K(a) * 0.42],
            [S(a + 0.5) * 0.2, -L, K(a + 0.5) * 0.2],
          ],
          [0.17, 0.14, 0.1, 0.02],
          5,
          i % 2 ? C.root : C.rootDk,
        );
      }
      R.joint('chain', 'bell', [0, 4.18, 0]);
      for (let i = 0; i < 3; i++)
        R.tor('chain', 0.11, 0.034, 4, 10, C.chain, { pos: [0, 0.08 + i * 0.12, 0], rot: [0, i % 2 ? PI / 2 : 0, 0], scale: [0.85, 1.35, 1] });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        last = p.last ?? 0,
        charge = a > 0 ? Math.min(1, a / 0.55) : 0,
        beat = Math.max(0, S(t * 3.1)) ** 3, // it beats: two knocks and a rest
        two = Math.max(0, S(t * 3.1 - 0.9)) ** 5 * 0.6;
      J.swing.rotation.z = 0.13 + S(ph) * 0.04 * w + S(t * 0.9) * 0.012;
      J.swing.rotation.x = -0.28 * charge + 0.03 * w * S(ph * 2);
      const open = ease(clamp01(last)) * (1 - d);
      J.heart.scale.setScalar(Math.max(0.001, (0.82 + 0.16 * (beat + two) + 0.3 * open + 0.28 * charge) * (1 - 1.05 * d)));
      for (let k = 0; k < N; k++) {
        J['st' + k].rotation.x = -(0.02 + 0.02 * (beat + two) * (1 - d) + 0.05 * charge * (1 + 0.4 * S(t * 31 + k)) + 0.5 * open); // the staves breathe, then open
        J['tail' + (k % 5)].rotation.set(0.1 * S(t * 1.3 + k * 1.7) + 0.25 * charge, 0, 0.1 * K(t * 1.1 + k));
      }
      J.cage.rotation.y = t * 0.12 * (1 - d);
      J.chain.rotation.z = S(t * 1.4) * 0.03;
    },
    {
      maxLift: 6,
      afterGround: (p, J) => {
        J.rig.position.y += p.lift ?? 0;
        const tx = p.tiltX ?? 0,
          tz = p.tiltZ ?? 0;
        if (tx || tz) {
          TMP.set(-tx, Math.cos(Math.hypot(tx, tz)), -tz).normalize();
          J.swing.quaternion.multiply(new THREE.Quaternion().setFromUnitVectors(UP, TMP));
        }
      },
    },
  );
}
