// THE GREAT ONES (2026-12-23): the Resonant, the lesser conductors and the bosses, each rebuilt on one image. Same contract as models_kept.js.
// Pose inputs beyond the shipped ones: `beat` (0..1, the Hive light), `sweep` / `aim` (the Gate Warden's eye), `lift` (metres a hung body is above its
// floor), `tiltX` / `tiltZ` (a pendulum's lean in the rig's own axes), `last` (the Last Note).
import * as THREE from 'three';
import { makeCreature, churchBell, bellProfile, blowPhases, ease, clamp01 } from './choir_kit.js';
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

// ------------------------------------------------------------------------------------------------------------------ RESONANT (a man chained to a
// gong)
/**
 * They hung a gong as tall as he is on his back, put a collar on him, and gave him no hands: the arms end in two felt mallets. On every beat he throws
 * his head back and rings it with his own skull, and the ring runs out over the bronze and then over the floor. Close to, he lifts both mallets high
 * over the rim (the warning) and brings them down on you. Killed, he goes on his face and the gong shuts over him like a lid.
 */
export function resonant(tex) {
  const C = cellsOf('resonant');
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.84, 0]);
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('hips', n, [s * 0.15, 0, 0], { a: 0.42, b: 0.42, r0: 0.105, r1: 0.075, r2: 0.055, cellA: C.skin, cellB: C.skin, seg: 8 });
        R.box(n + 'M', 0.15, 0.08, 0.34, C.skinDk, { pos: [0, -0.4, 0.08] });
        R.lump(n + 'M', 0.095, 0, 0.1, 3, C.skin, {});
        R.tor(n + 'M', 0.09, 0.035, 5, 10, C.iron, { pos: [0, -0.31, 0], rot: [PI / 2, 0, 0] }); // shackles
      }
      R.lump('hips', 0.21, 1, 0.1, 9, C.wrapDk, { pos: [0, 0.03, 0], scale: [1.15, 0.8, 0.9] });
      R.joint('hemA', 'hips', [0, 0.02, 0.17]);
      for (const x of [-0.11, 0.09]) R.rag('hemA', 0.19, 0.4 + 0.3 * Math.abs(x), 0.05, 0.4, x < 0 ? C.wrap : C.wrapDk, { pos: [x, -0.18, 0] });
      // the man: starved, all ribs, a belly drawn in under them, bent by the weight
      R.joint('spine', 'hips', [0, 0.1, 0]);
      R.lump('spine', 0.16, 1, 0.06, 4, C.skin, { pos: [0, 0.15, 0.0], scale: [1.05, 1.2, 0.85] });
      R.lump('spine', 0.27, 1, 0.06, 6, C.skin, { pos: [0, 0.45, 0.05], scale: [1.15, 1.0, 0.8] });
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
          R.tube(
            'spine',
            [
              [s * 0.03, 0.55 - i * 0.075, 0.27 - i * 0.012],
              [s * 0.17, 0.53 - i * 0.08, 0.235 - i * 0.012],
              [s * (0.31 - i * 0.02), 0.58 - i * 0.08, 0.07],
            ],
            [0.018, 0.026, 0.016],
            3,
            C.bone,
          );
      // THE GONG: bands of bronze round a beaten boss, a heavy rim
      R.joint('gong', 'spine', [-0.32, 0.62, -0.3]);
      // (rim to middle: that way a flat dish faces out)
      const face = (pts, cell, o = {}) => R.prim('gong', new THREE.LatheGeometry(V2(pts).reverse(), 21), cell, { rot: [PI / 2, 0, 0], ...o });
      face([[0.001, 0.1], [0.2, 0.1], [0.29, 0.05], [0.31, 0.0]], C.gongDk); // prettier-ignore
      face([[0.31, 0.0], [0.45, 0.045], [0.6, 0.03]], C.gong); // prettier-ignore
      face([[0.6, 0.03], [0.63, 0.0], [0.68, 0.0], [0.71, 0.03]], C.gongDk); // prettier-ignore
      face([[0.71, 0.03], [0.8, 0.04], [0.9, 0.02]], C.gong); // prettier-ignore
      R.tor('gong', 0.92, 0.055, 4, 22, C.bronzeDk, { pos: [0, 0, -0.02], name: 'rim' });
      face(
        [
          [0.001, 0.02],
          [0.32, 0.03],
          [0.36, 0.09],
          [0.44, 0.05],
          [0.9, 0.0],
        ],
        C.gongDk,
        { pos: [0, 0, -0.03], rot: [-PI / 2, 0, 0] },
      );
      for (const a of [0.4, 1.17, 1.97, 2.74]) R.box('gong', 0.09, 1.7, 0.05, C.iron, { pos: [0, 0, -0.08], rot: [0, 0, a] }); // the irons it is bolted to him by
      for (const [a, r] of [
        [0.7, 0.62],
        [2.4, 0.62],
        [3.9, 0.62],
        [5.5, 0.62],
      ])
        // the chains run from his collar to the four corners of it
        R.tube(
          'gong',
          [
            [S(a) * 0.2 + 0.32, K(a) * 0.2 - 0.02, 0.3],
            [S(a) * r, K(a) * r, 0.12],
            [S(a) * 0.92, K(a) * 0.92, 0.05],
          ],
          [0.028, 0.03, 0.04],
          4,
          C.iron,
        );
      R.tor('gong', 0.25, 0.022, 3, 18, 'glow', { pos: [0, 0.0, 0.1], name: 'hum' }); // the note, standing round the place he hits
      // the head, thrown at the boss of it
      R.joint('neck', 'spine', [0, 0.68, 0.08]);
      R.cyl('neck', 0.065, 0.09, 0.24, 8, C.skin, { pos: [0, 0.03, 0] });
      R.tor('neck', 0.18, 0.05, 6, 12, C.iron, { pos: [0, 0.02, 0], rot: [PI / 2 + 0.15, 0, 0] });
      R.joint('head', 'neck', [0, 0.13, 0.02]);
      R.lump('head', 0.19, 1, 0.06, 5, C.skin, { pos: [0, 0.1, 0.02], scale: [0.88, 1.1, 1] });
      R.box('head', 0.25, 0.05, 0.08, C.skinDk, { pos: [0, 0.17, 0.16] });
      for (const s of [-1, 1]) R.sph('head', 0.036, 6, 4, 'glow', { pos: [s * 0.075, 0.115, 0.185] });
      R.joint('jaw', 'head', [0, 0.02, 0.08]);
      R.box('jaw', 0.2, 0.09, 0.17, C.skinDk, { pos: [0, -0.06, 0.05] });
      R.box('head', 0.16, 0.06, 0.03, C.mouth, { pos: [0, 0.01, 0.19] });
      for (const x of [-0.05, 0, 0.05]) R.cone('jaw', 0.018, 0.05, 4, C.bone, { pos: [x, 0.005, 0.12] });
      // the arms: heavy, and where the hands were, mallets wound in felt
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('spine', n, [s * 0.36, 0.58, 0.05], { a: 0.5, b: 0.46, r0: 0.085, r1: 0.065, r2: 0.055, cellA: C.skin, cellB: C.skin, seg: 8 });
        R.lump(n, 0.115, 1, 0.08, s + 8, C.skin, { pos: [0, 0.01, 0] });
        R.lump(n + 'M', 0.08, 0, 0.1, 4, C.skin, {});
        R.cyl(n + 'M', 0.1, 0.08, 0.16, 8, C.iron, { pos: [0, -0.36, 0] });
        R.lump(n + 'M', 0.225, 1, 0.05, s + 11, C.rope, { pos: [0, -0.58, 0], scale: [1, 0.92, 1] });
        R.tor(n + 'M', 0.215, 0.025, 3, 12, C.wrap, { pos: [0, -0.58, 0], rot: [PI / 2, 0, 0] });
        R.tor(n + 'M', 0.215, 0.025, 3, 12, C.wrap, { pos: [0, -0.58, 0], rot: [0, 0.6 * s, 0] });
      }
      R.J.ringEchoes = R.echo(R.J.rim, 1, 0.09);
    },
    (p, J, R) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        beat = p.beat ?? 0,
        d = ease(clamp01(p.dead)),
        b = blowPhases(p),
        coil = b.coil,
        slam = b.slam * (1 - b.rec),
        nod = beat * (1 - b.w) * (1 - d), // the skull against the bronze
        sw = S(ph) * 0.42 * w,
        land = Math.abs(S(ph)) * w;
      J.legA.rotation.set(sw - 0.2 - 0.12 * slam, 0, -0.24);
      J.legB.rotation.set(-sw - 0.2 - 0.12 * slam, 0, 0.24);
      J.legAM.rotation.x = 0.34 + Math.max(0, -K(ph)) * 0.6 * w; // (the foot that swings forward is the one that is lifted: gait.js)
      J.legBM.rotation.x = 0.34 + Math.max(0, K(ph)) * 0.6 * w;
      J.hips.position.y = 0.84 - 0.05 * land - 0.06 * coil - 0.08 * slam;
      J.hips.rotation.z = 0.07 * S(ph) * w;
      J.spine.rotation.set(
        0.13 + 0.02 * S(t * 1.1) - 0.1 * nod - 0.2 * coil + 0.42 * slam,
        -0.1 * S(ph) * w,
        -0.12 * (1 - d) + 0.03 * S(t * 0.7) - 0.05 * S(ph) * w,
      );
      J.gong.rotation.set(-0.06 + 0.05 * S(ph * 2 - 0.8) * w + 0.05 * nod * S(t * 70), 0, 0.03 * S(ph - 0.7) * w); // it swings on its chains, late
      J.neck.rotation.set(0.3 - 0.75 * nod - 0.35 * coil + 0.1 * slam, 0, 0.6 * nod); // over his shoulder, at the boss of it
      J.head.rotation.set(
        0.18 + 0.05 * S(t * 0.9) - 0.6 * nod - 0.3 * coil,
        0.6 * (p.awake ? Math.max(-0.8, Math.min(0.8, p.look ?? 0)) : 0.2 * S(t * 0.5)) * (1 - nod),
        0.08 * S(t * 0.6),
      );
      J.jaw.rotation.x = 0.12 + 0.5 * Math.max(nod, coil, 0.7 * slam);
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        // at rest they hang wide, a little bent; raised, the two mallets stand over the rim; then both come down in front
        const side = s * S(ph) * 0.35 * w;
        J[n].rotation.set(
          mix(mix(-0.12 + side + 0.04 * S(t + s), -2.45, coil), -1.0, slam),
          0,
          s * mix(mix((s > 0 ? 1.05 : 0.5) + 0.03 * S(t * 1.1), 0.42, coil), -0.05, slam),
        );
        J[n + 'M'].rotation.set(mix(mix(-0.45, -0.35, coil), -0.12, slam), 0, -s * 0.22 * (1 - slam));
      }
      J.hemA.rotation.x = 0.0 + 0.06 * S(t * 1.6) + 0.25 * w * S(ph) - 0.1 * slam;
      // the ring of light: a halo round his head that runs out to the rim with every stroke
      J.hum.scale.setScalar(d > 0.1 ? 0.001 : beat > 0.03 ? 1 + 2.3 * (1 - beat) : 1 + 0.03 * S(t * 9) + 0.6 * coil + 2.2 * slam);
      R.ring(J.ringEchoes, d > 0 ? 0 : Math.max(p.awake === false ? 0 : beat, coil, slam));
      if (d > 0) {
        J.armA.rotation.set(0.12 * d, 0, -1.9 * d); // flung out flat, not propping him up
        J.armB.rotation.set(0.12 * d, 0, 1.2 * d);
        J.armAM.rotation.set(-0.1, 0, 0);
        J.armBM.rotation.set(-0.1, 0, 0);
        J.legA.rotation.x = mix(J.legA.rotation.x, 0.1, d);
        J.legB.rotation.x = mix(J.legB.rotation.x, 0.25, d);
        J.gong.rotation.set(-0.06 - 0.1 * d, 0, 0.25 * d);
      }
      J.rig.rotation.x = 1.42 * d;
    },
    { maxLift: 5 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ SUB-CANTOR (the thing in the
// confessional)
/**
 * The conductor of one district was given a carved stall of his own. When the bells began he shut himself in it, and nobody thought to look for a long
 * time; by then his arms had grown. The stall has no feet: two arms as long as a cart come out between the doors, plant themselves, and haul it
 * along clear of the floor. High up in the dark there is a white face, and it is afraid of you. To attack it lets itself down, the doors fly open and one arm goes up.
 */
export function subcantor(tex) {
  const C = cellsOf('subcantor'),
    gable = [
      [-0.56, 0],
      [0.56, 0],
      [0.52, 0.3],
      [0.3, 0.62],
      [0.13, 1.0],
      [0, 1.4],
      [-0.13, 1.0],
      [-0.3, 0.62],
      [-0.52, 0.3],
    ],
    LIFT = 0.6,
    UPPER = 1.12,
    LOWER = 1.72;
  return makeCreature(
    tex,
    (R) => {
      // THE STALL: narrow, black oak, all of it going up
      R.joint('box', null, [0, 0, 0]);
      R.joint('stall', 'box', [0, 0, 0]);
      R.J.stall.scale.set(0.76, 0.85, 0.9);
      R.box('stall', 1.14, 0.16, 0.92, C.woodDk, { pos: [0, 0.1, 0] });
      R.box('stall', 1.04, 0.14, 0.84, C.bronzeDk, { pos: [0, 0.25, 0] });
      R.box('stall', 0.98, 2.1, 0.07, C.woodDk, { pos: [0, 1.35, -0.36] });
      R.box('stall', 0.86, 2.05, 0.03, C.mouth, { pos: [0, 1.35, -0.05] }); // the dark in it
      R.box('stall', 0.9, 0.42, 0.08, C.wood, { pos: [0, 0.52, 0.34] }); // the kneeling board, carved
      for (const x of [-0.28, 0, 0.28]) R.box('stall', 0.17, 0.27, 0.03, C.woodDk, { pos: [x, 0.52, 0.385] });
      for (const s of [-1, 1]) {
        R.box('stall', 0.08, 2.1, 0.72, C.wood, { pos: [s * 0.47, 1.35, -0.02] });
        R.box('stall', 0.03, 1.1, 0.16, C.mouth, { pos: [s * 0.515, 1.5, -0.1] }); // a lancet cut in each cheek
        R.box('stall', 0.02, 0.9, 0.05, 'glow', { pos: [s * 0.522, 1.5, -0.1] });
        R.cyl('stall', 0.065, 0.08, 2.35, 7, C.wood, { pos: [s * 0.5, 1.4, 0.36] });
        for (const y of [0.4, 1.35, 2.4]) R.cyl('stall', 0.095, 0.095, 0.07, 7, C.bronze, { pos: [s * 0.5, y, 0.36] });
        R.cone('stall', 0.095, 0.75, 6, C.bronzeDk, { pos: [s * 0.5, 2.92, 0.36] });
        R.cone('stall', 0.085, 0.55, 6, C.woodDk, { pos: [s * 0.48, 2.68, -0.33] });
      }
      R.prim('stall', boardGeom(gable, 0.1), C.wood, { pos: [0, 2.36, 0.36] });
      R.prim('stall', boardGeom(gable.map(([x, y]) => [x * 0.92, y * 0.94]), 0.66), C.woodDk, { pos: [0, 2.36, 0.0] }); // prettier-ignore
      R.tor('stall', 0.2, 0.04, 5, 14, C.bronze, { pos: [0, 2.78, 0.42] });
      R.cyl('stall', 0.18, 0.18, 0.02, 14, C.mouth, { pos: [0, 2.78, 0.415], rot: [PI / 2, 0, 0] });
      R.joint('rose', 'stall', [0, 2.78, 0.43]); // the rose window: six petals and a heart of light
      for (let i = 0; i < 6; i++) R.sph('rose', 0.04, 5, 4, 'glow', { pos: [S((i * PI) / 3) * 0.11, K((i * PI) / 3) * 0.11, 0], scale: [1, 1, 0.4] });
      R.sph('rose', 0.05, 6, 4, 'glow', { scale: [1, 1, 0.5] });
      for (const s of [-1, 1])
        for (const [x, y] of [
          [0.43, 0.48],
          [0.22, 0.84],
        ])
          R.cone('stall', 0.05, 0.2, 4, C.bronzeDk, { pos: [s * x, 2.38 + y, 0.37], rot: [0, 0, -s * 0.8] });
      R.lathe(
        'stall',
        V2([
          [0.001, 0.26],
          [0.03, 0.2],
          [0.07, 0.12],
          [0.03, 0.03],
          [0.05, 0],
        ]),
        6,
        C.bronze,
        { pos: [0, 3.55, 0.3] },
      );
      // the doors, tall ones, never quite shut: a grille in each
      for (const [n, s] of [
        ['doorA', -1],
        ['doorB', 1],
      ]) {
        R.joint(n, 'stall', [s * 0.45, 1.56, 0.37]);
        R.box(n, 0.43, 1.6, 0.05, C.wood, { pos: [-s * 0.215, 0, 0] });
        R.box(n, 0.27, 0.62, 0.02, C.mouth, { pos: [-s * 0.215, 0.38, 0.03] });
        for (const x of [-0.08, 0, 0.08]) R.box(n, 0.022, 0.64, 0.025, C.bronze, { pos: [-s * 0.215 + x, 0.38, 0.04] });
        R.box(n, 0.27, 0.6, 0.02, C.woodDk, { pos: [-s * 0.215, -0.38, 0.03] });
        for (const y of [-0.74, 0.0, 0.74]) R.box(n, 0.42, 0.06, 0.03, C.bronze, { pos: [-s * 0.215, y, 0.035] });
      }
      // THE FACE, too high up for a man sitting: white, long, the eyes far too wide
      R.joint('neck', 'box', [0, 1.45, 0.08]);
      R.tube('neck', [[0, -0.5, -0.02], [0, -0.1, 0.02], [0, 0.18, 0.06]], [0.13, 0.08, 0.07], 7, C.skin); // prettier-ignore
      R.joint('head', 'neck', [0, 0.22, 0.1]);
      R.lump('head', 0.19, 2, 0.04, 17, C.bone, { pos: [0, 0.1, 0], scale: [0.82, 1.4, 0.8] });
      for (const s of [-1, 1]) {
        R.sph('head', 0.062, 7, 5, C.mouth, { pos: [s * 0.068, 0.14, 0.115] });
        R.sph('head', 0.04, 6, 5, 'glow', { pos: [s * 0.066, 0.14, 0.15] });
        R.box('head', 0.1, 0.025, 0.03, C.robeDk, { pos: [s * 0.07, 0.235, 0.125], rot: [0, 0, -s * 0.5] }); // afraid
      }
      R.sph('head', 0.045, 6, 5, C.mouth, { pos: [0, -0.06, 0.125], scale: [0.8, 1.3, 0.6] });
      // THE ARMS
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.joint(n, 'box', [s * 0.16, 1.06, 0.22]);
        R.joint(n + 'M', n, [0, -UPPER, 0]);
        R.tube(n, [[0, 0.1, 0], [0, -0.3, 0.02], [0, -0.75, 0.0], [0, -UPPER, 0]], [0.11, 0.135, 0.105, 0.1], 7, C.skin); // prettier-ignore
        R.pleat(n, V2([[0.12, 0.08], [0.17, -0.2], [0.2, -0.52]]), 9, 5, 0.12, C.robe); // prettier-ignore
        R.lump(n + 'M', 0.13, 0, 0.1, 7, C.skin, {});
        R.tube(n + 'M', [[0, 0, 0], [0, -0.45, -0.03], [0, -1.1, 0.0], [0, -LOWER, 0]], [0.1, 0.125, 0.08, 0.07], 7, C.skin); // prettier-ignore
        R.box(n + 'M', 0.19, 0.11, 0.19, C.sash, { pos: [0, -LOWER + 0.17, 0] }); // what is left of a linen cuff
        const h = 'hand' + (s < 0 ? 'A' : 'B');
        R.joint(h, n + 'M', [0, -LOWER, 0]);
        R.lump(h, 0.12, 0, 0.08, 6, C.skin, { pos: [0, 0.0, 0.05], scale: [1.15, 0.6, 1.2] });
        for (const f of [-1.5, -0.5, 0.5, 1.5])
          R.tube(h, [[f * 0.055, 0.02, 0.12], [f * 0.1, 0.075, 0.26], [f * 0.135, -0.07, 0.42]], [0.04, 0.036, 0.01], 3, C.bone); // prettier-ignore
        R.tube(h, [[-s * 0.1, 0, 0.02], [-s * 0.2, 0.03, 0.1], [-s * 0.24, -0.07, 0.2]], [0.04, 0.034, 0.01], 3, C.bone); // prettier-ignore
      }
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        b = blowPhases(p),
        d = ease(clamp01(p.dead)),
        up = p.attack > 0 ? b.raise * (1 - b.rec) : 0,
        slam = b.slam * (1 - b.rec),
        haul = Math.max(0, S(ph * 2 - 0.6)) * w; // it comes in jerks: each pull tips it forward
      J.box.position.set(0, LIFT * (1 - up) * (1 - d) + 0.05 * haul, 0.06 * haul + 0.12 * slam); // to free a hand it has to let itself down
      J.box.rotation.set(0.05 + 0.07 * haul - 0.08 * up * (1 - slam) + 0.14 * slam, 0.05 * S(ph) * w, 0.05 * S(ph) * w + 0.012 * S(t * 0.8));
      // the doors tremble in his grip; they are thrown open for the blow
      J.doorA.rotation.y = -0.58 - 0.06 * S(t * 7) * (p.awake ? 1 : 0) - 1.5 * up - 0.5 * d;
      J.doorB.rotation.y = 0.8 + 0.05 * S(t * 6.1) * (p.awake ? 1 : 0) + 1.35 * up + 0.3 * d;
      const L = p.awake ? Math.max(-0.7, Math.min(0.7, p.look ?? 0)) : 0;
      J.neck.rotation.set(0.05 - 0.1 * up + 0.3 * slam, 0, 0.05 * S(t * 0.7));
      J.neck.position.z = 0.08 + 0.2 * up;
      J.head.rotation.set(0.1 + 0.03 * S(t * 7.3), 0.5 * L, 0.2 * S(t * 0.6) + 0.02 * S(t * 11));
      if (d === 0) {
        for (const [n, s, k] of [
          ['armA', -1, 0],
          ['armB', 1, PI],
        ]) {
          // each hand takes the floor well ahead, and the stall comes up to it
          const q = ph + k,
            lift = Math.max(0, K(q)) * w,
            blow = s > 0 ? up : 0,
            hit = s > 0 ? slam : 0,
            x = mix(mix(s * 0.66, 0.62, blow), 0.12, hit),
            y = mix(mix(0.07 + 0.3 * lift, 3.35 + 0.05 * S(t * 13), blow), 0.35, hit),
            z = mix(mix(0.36 + 0.3 * S(q) * w, 0.5, blow), 1.5, hit);
          reachFor(J, n, { floor: true }, [x, y, z], { a: UPPER, b: LOWER, twist: s * mix(2.25, 0.9, blow) });
          const h = J['hand' + (s < 0 ? 'A' : 'B')];
          within2(h, J.rig); // flat to the floor whatever the arm does
          h.rotation.x += 0; // (euler refreshed)
          h.rotateX(-1.5 * blow * (1 - hit) + 0.25 * lift);
          h.rotateY(s * 0.25);
        }
      } else {
        for (const [n, s] of [
          ['armA', -1],
          ['armB', 1],
        ]) {
          J[n].rotation.set(-0.5 * d, 0, s * 1.25 * d);
          J[n + 'M'].rotation.set(-0.25 * d, 0, s * 0.4 * d);
        }
        J.handA.rotation.set(-0.6, 0, 0);
        J.handB.rotation.set(-0.6, 0, 0);
      }
      J.rose.scale.setScalar(d > 0.1 ? 0.001 : 0.75 + 0.12 * S(t * 2.2) + 0.75 * up);
      J.rose.rotation.z = 0.2 * t;
      J.rig.rotation.x = -1.5 * d;
    },
    { maxLift: 5 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ HIVE CANTOR (the nest where her
// head was)
const HC_HOVER = 1.1;
/**
 * A wasps' nest has grown where her head was, as big as a pulpit, lapped paper over lapped paper, with an amber light in every hole; and it conducts.
 * What is left of her face looks out of the largest hole, eyes shut, mouth open: she only listens. Under it hangs a child's
 * thin body, and under that the long banded belly of a wasp with the sting curled forward.
 * One arm is up, one is out, as a conductor's are, and they beat time. The choir's threads run from her ten fingertips (the view draws them
 * from the `tip` joints). To draw a ring she lifts both hands and the whole nest swells.
 */
export function hivecantor(tex) {
  const C = cellsOf('hivecantor'),
    ARM = 0.92;
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0, 0]);
      // a torso no wider than a child's
      R.joint('waist', 'body', [0, 1.83, 0]);
      R.J.waist.scale.setScalar(0.92);
      R.lathe(
        'waist',
        V2([
          [0.06, 0.72],
          [0.2, 0.62],
          [0.23, 0.44],
          [0.17, 0.2],
          [0.13, 0.0],
        ]),
        10,
        C.skin,
        { scale: [1.15, 1, 0.75] },
      );
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
          R.tube(
            'waist',
            [
              [s * 0.02, 0.5 - i * 0.075, 0.175],
              [s * 0.16, 0.53 - i * 0.075, 0.13],
              [s * 0.245 - s * i * 0.015, 0.58 - i * 0.075, 0.0],
            ],
            [0.013, 0.02, 0.012],
            3,
            C.bone,
          );
      // THE ABDOMEN: below the waist she is a wasp. Six banded rings, each hung from the one above, the sting curled forward under her
      R.joint('ab0', 'waist', [0, 0.02, 0]);
      const AB = [
        [0.09, 0.2, 0.36],
        [0.2, 0.275, 0.38],
        [0.275, 0.285, 0.39],
        [0.28, 0.24, 0.38],
        [0.235, 0.165, 0.36],
        [0.16, 0.07, 0.34],
      ];
      AB.forEach(([r0, r1, h], i) => {
        if (i) R.joint('ab' + i, 'ab' + (i - 1), [0, -AB[i - 1][2] * 0.92, 0]);
        R.lathe('ab' + i, V2([[r0 * 0.8, 0.03], [r0 * 1.04, -0.03], [(r0 + r1) * 0.53, -h * 0.4]]), 10, C.nerveDk); // prettier-ignore
        R.lathe(
          'ab' + i,
          V2([
            [(r0 + r1) * 0.53, -h * 0.4],
            [r1 * 1.1, -h * 0.86],
            [r1 * 1.12, -h],
            [r1 * 0.8, -h * 1.05],
          ]),
          10,
          C.stripe,
        );
      });
      R.cone('ab5', 0.05, 0.42, 6, C.iron, { pos: [0, -0.52, 0], rot: [PI, 0, 0] });
      // THE NEST: five lapped shells, each its own joint, so that it breathes from the crown down
      R.joint('neck', 'waist', [0, 0.66, 0]);
      R.cyl('neck', 0.07, 0.09, 0.2, 8, C.skin, { pos: [0, 0.04, 0] });
      R.joint('head', 'neck', [0, 0.1, 0.0]);
      const SHELLS = [
        // height, radius, depth, and how far off the plumb line: nothing a wasp builds is straight
        [1.17, 0.17, 0.3, 0.03, -0.04],
        [1.0, 0.32, 0.32, -0.02, -0.03],
        [0.79, 0.44, 0.34, 0.03, -0.05],
        [0.55, 0.48, 0.34, -0.02, -0.05],
        [0.32, 0.45, 0.32, 0.03, -0.04],
        [0.13, 0.29, 0.3, 0.0, 0.0],
      ];
      SHELLS.forEach(([y, r, h, ox, oz], i) => {
        const n = 'ring' + i;
        R.joint(n, 'head', [ox, y, oz]);
        R.pleat(
          n,
          V2([
            [i ? r * 0.62 : 0.02, h * 0.62],
            [r * 0.86, h * 0.36],
            [r * 1.02, -h * 0.05],
            [r * 1.1, -h * 0.42],
            [r * 0.84, -h * 0.5],
          ]),
          14,
          3 + ((i * 2) % 5),
          0.075,
          i % 2 ? C.skin : C.shroud,
          { hem: 0.9 },
        );
        // the holes: a dark lip, a light well inside it
        const m = [0, 3, 4, 5, 4, 3][i];
        for (let k = 0; k < m; k++) {
          const a = ((k + 0.5) / m) * PI * 2 + i * 0.4;
          if (i > 1 && i < 5 && Math.abs(Math.atan2(S(a), K(a))) < 0.75) continue; // (her window)
          const e = 0.06 + 0.03 * ((k + i) % 2),
            x = S(a) * r,
            z = K(a) * r;
          R.cyl(n, e, e * 1.3, 0.08, 6, C.mouth, { pos: [x * 1.0, -h * 0.08, z * 1.0], rot: [PI / 2, 0, -a] });
          R.sph(n, e * 0.7, 5, 3, 'amber', { pos: [x * 1.06, -h * 0.08, z * 1.06] });
        }
      });
      // the window, and what is left of her in it
      R.joint('face', 'head', [0, 0.53, 0.46]);
      R.J.face.scale.setScalar(0.95);
      R.lump('face', 0.27, 2, 0.02, 3, C.mouth, { pos: [0, 0, -0.03], scale: [0.86, 1.2, 0.34] });
      R.tor('face', 0.27, 0.05, 5, 14, C.bone, { pos: [0, 0, 0.0], scale: [0.88, 1.22, 1] });
      R.tor('face', 0.235, 0.014, 3, 14, 'amber', { pos: [0, 0, 0.035], scale: [0.86, 1.23, 1], name: 'lit' });
      R.joint('mask', 'face', [0, 0.02, 0.05]);
      R.lump('mask', 0.155, 1, 0.03, 41, C.bone, { scale: [0.82, 1.28, 0.6] });
      for (const s of [-1, 1]) {
        R.box('mask', 0.085, 0.022, 0.02, C.nerveDk, { pos: [s * 0.058, 0.045, 0.088], rot: [0, 0, -s * 0.2] }); // the lids are closed
        R.box('mask', 0.014, 0.12, 0.015, C.nerve, { pos: [s * 0.062, -0.03, 0.085] });
      }
      R.sph('mask', 0.048, 7, 5, C.mouth, { pos: [0, -0.1, 0.075], scale: [0.8, 1.35, 0.5] });
      R.sph('mask', 0.026, 6, 5, 'glow', { pos: [0, 0.125, 0.085], name: 'third' });
      // the arms, very long, in torn sleeves; ten long fingers
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('waist', n, [s * 0.22, 0.56, 0], { a: ARM, b: ARM, r0: 0.07, r1: 0.055, r2: 0.04, cellA: C.skin, cellB: C.skin, seg: 6 });
        R.pleat(n + 'M', V2([[0.065, 0.06], [0.09, -0.25], [0.17, -0.6]]), 8, 4, 0.14, C.shroud); // prettier-ignore
        R.lump(n + 'M', 0.075, 0, 0.1, 9, C.skin, { pos: [0, -ARM - 0.02, 0], scale: [0.9, 1.3, 0.6] });
        for (let f = 0; f < 5; f++) {
          const sp = (f - 2) * 0.075,
            L = 0.3 + 0.07 * (2 - Math.abs(f - 2)),
            end = [sp * 1.7, -ARM - 0.06 - L, 0.1 + 0.02 * Math.abs(f - 2)];
          R.tube(n + 'M', [[sp * 0.5, -ARM - 0.04, 0], [sp * 1.2, -ARM - 0.06 - L * 0.55, -0.01], end], [0.026, 0.021, 0.007], 3, C.bone);
          R.joint('tip' + (s < 0 ? 'A' : 'B') + f, n + 'M', end);
        }
      }
    },
    (p, J) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        a = p.attack,
        beat = p.beat ?? 0,
        up = a > 0 ? (a < 0.55 ? ease(a / 0.55) : 1) : 0,
        live = 1 - d,
        sway = S(t * 0.9);
      J.body.position.y = (sway * 0.03 - 0.2 * up) * live; // (she sinks a little as the sting comes round)
      J.body.rotation.z = 0.05 * S(t * 0.55) * live;
      J.waist.rotation.set(-0.06 - 0.1 * up, 0.12 * S(t * 0.4) * live, (-0.09 + 0.05 * S(t * 0.8)) * live); // the hip out to one side, the shoulders back over it
      for (let i = 0; i < 6; i++)
        // the abdomen hangs back, then curls under; it pumps as a wasp's does, and the sting comes up with the hands
        J['ab' + i].rotation.set(
          (i === 0 ? 0.28 : -0.1 - 0.035 * i - 0.05 * S(t * 2.2 - i * 0.5) - 0.04 * up) * (1 - 0.7 * d),
          0,
          (i ? 0.02 : 0.08) * S(t * 0.8 - i * 0.5),
        );
      J.neck.rotation.set(0.04 - 0.14 * up, 0, 0.1 * live);
      J.head.rotation.set(0.05 + 0.04 * S(t * 0.7) - 0.1 * beat * live, 0.12 * S(t * 0.4), 0.06 * S(t * 0.5));
      for (let i = 0; i < 6; i++) {
        const k = 1 + (0.012 * S(t * 1.8 - i * 0.7) + 0.06 * beat * S(PI * clamp01(beat * 1.4 - i * 0.06)) + (0.07 + 0.03 * S(t * 16 - i)) * up) * live;
        J['ring' + i].scale.set(k, 1 - 0.25 * d, k);
        J['ring' + i].rotation.set(0, 0.05 * S(t * 0.35 + i), (i % 2 ? 0.07 : -0.05) + 0.02 * S(t * 0.9 - i * 0.6));
      }
      J.face.position.z = 0.46 + 0.04 * up + 0.03 * beat * live;
      J.mask.rotation.set(-0.12 - 0.25 * up, 0.1 * S(t * 0.6), 0.14 + 0.05 * S(t * 0.5));
      J.lit.scale.set(0.86, 1.23, 1).multiplyScalar(d > 0.4 ? 0.001 : 1 + 0.06 * beat);
      J.third.scale.setScalar(Math.max(0.001, (0.8 + 0.2 * S(t * 2) + 0.8 * beat + 1.2 * up) * (1 - 1.05 * d)));
      if (d === 0) {
        // she conducts: the high hand gives the beat, the low one holds the line; both go up to draw a ring
        const dip = 0.28 * beat,
          tr = 0.03 * S(t * 15) * up;
        reachFor(
          J,
          'armA',
          J.waist,
          [mix(-1.35 + 0.1 * S(t * 0.8), -1.0, up), mix(0.2 + 0.12 * S(t * 0.8 + 1) - 0.4 * dip, 1.95, up) + tr, mix(0.62, 0.35, up)],
          { a: ARM, b: ARM, twist: 0.5 },
        );
        reachFor(J, 'armB', J.waist, [mix(1.0 + 0.12 * S(t * 1.6), 1.0, up), mix(1.32 + 0.1 * S(t * 0.8) - dip, 1.95, up) - tr, mix(0.6, 0.35, up)], {
          a: ARM,
          b: ARM,
          twist: -0.9,
        });
      } else {
        J.armA.rotation.set(-0.15, 0, -1.2 * d);
        J.armB.rotation.set(-0.15, 0, 0.9 * d);
        J.armAM.rotation.set(-0.2, 0, 0);
        J.armBM.rotation.set(-0.2, 0, 0);
      }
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

// ------------------------------------------------------------------------------------------------------------------ GRAFT-MOTHER (she plays from behind
// it)
/**
 * She put the first of them together, and she needed something to tune them by. The cello is three metres of varnished case; she sits astride the back
 * of it as a player does, knees wide, her cheek against its neck and both arms round it, and goes for you on its spike and her two feet. From in front
 * you see the instrument, and it is the armour. From the side you see HER: a bare back with the bones coming through, and the brood in sacs down it.
 * She plays with a bone saw. When the saw goes up, get out of the way.
 */
export function graftmother(tex) {
  const C = cellsOf('graftmother'),
    half = [
      [0.0, 0],
      [0.55, 0.05],
      [0.9, 0.25],
      [1.02, 0.55],
      [0.93, 0.84],
      [0.6, 1.02],
      [0.46, 1.2],
      [0.56, 1.4],
      [0.76, 1.56],
      [0.78, 1.82],
      [0.58, 2.02],
      [0.2, 2.1],
    ],
    fiddle = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])], // prettier-ignore
    THIGH = 1.0,
    SHIN = 1.42;
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0.82, 0.25]);
      // THE CELLO, clean: a belly, a back, a dark rib between them, nothing hung on it
      R.prim('body', boardGeom(fiddle, 0.1, 0.13), C.case, { pos: [0, 0, 0.24] });
      R.prim('body', boardGeom(fiddle.map(([x, y]) => [x * 0.95, y * 0.98 + 0.02]), 0.4), C.caseDk, { pos: [0, 0, 0] }); // prettier-ignore
      R.prim('body', boardGeom(fiddle, 0.08, 0.1), C.case, { pos: [0, 0, -0.22] });
      for (const s of [-1, 1]) {
        R.tube(
          'body',
          [
            [s * 0.33, 1.32, 0.37],
            [s * 0.42, 1.24, 0.38],
            [s * 0.39, 0.98, 0.41],
            [s * 0.48, 0.72, 0.4],
            [s * 0.57, 0.68, 0.35],
          ],
          [0.065, 0.045, 0.055, 0.045, 0.065],
          6,
          C.caseDk,
        );
        R.box('body', 0.045, 0.46, 0.03, 'glow', { pos: [s * 0.42, 0.98, 0.45], rot: [0, 0, s * 0.14], name: s < 0 ? 'fA' : 'fB' });
      }
      R.box('body', 0.56, 0.12, 0.16, C.bone, { pos: [0, 0.86, 0.44] }); // the bridge: a jawbone, teeth up
      for (const x of [-0.2, -0.07, 0.07, 0.2]) R.cone('body', 0.035, 0.12, 4, C.bone, { pos: [x, 0.96, 0.48] });
      R.prim(
        'body',
        boardGeom(
          [
            [-0.09, 0],
            [0.09, 0],
            [0.17, 0.5],
            [-0.17, 0.5],
          ],
          0.07,
        ),
        C.bronzeDk,
        { pos: [0, 0.1, 0.42], rot: [-0.06, 0, 0] },
      );
      R.cone('body', 0.07, 0.88, 7, C.iron, { pos: [0, -0.33, 0.05], rot: [PI, 0, 0] }); // the spike it stands on
      R.lump('body', 0.12, 0, 0.05, 3, C.bronze, { pos: [0, 0.0, 0.05] });
      // its neck: a black board, a pegbox, a real scroll
      R.joint('neck', 'body', [0, 2.15, 0.08]);
      R.box('neck', 0.24, 1.62, 0.09, C.leg, { pos: [0, 0.18, 0.24], rot: [-0.06, 0, 0] });
      R.box('neck', 0.19, 1.05, 0.14, C.caseDk, { pos: [0, 0.48, 0.1] });
      R.tor('neck', 0.16, 0.075, 5, 10, C.case, { pos: [0, 1.17, 0.08], rot: [0, PI / 2, 0] });
      R.sph('neck', 0.09, 7, 5, C.bronze, { pos: [0, 1.17, 0.08], scale: [1.7, 1, 1] });
      for (const [s, y] of [
        [-1, 0.74],
        [1, 0.86],
        [-1, 0.98],
      ]) {
        R.cyl('neck', 0.025, 0.035, 0.3, 5, C.bronze, { pos: [s * 0.2, y, 0.08], rot: [0, 0, PI / 2] });
        R.sph('neck', 0.06, 6, 4, C.bronzeDk, { pos: [s * 0.36, y, 0.08], scale: [0.5, 1, 1] });
      }
      R.joint('strings', 'body', [0, 0.97, 0.5]);
      for (let i = 0; i < 4; i++) R.cyl('strings', 0.013, 0.013, 2.0, 3, C.bone, { pos: [(i - 1.5) * 0.07, 0.93, -0.06], rot: [-0.07, 0, (i - 1.5) * 0.018] });
      // HER: haunches, a long bare back bowed over the case, shoulders, the bones coming through
      R.joint('mum', 'body', [0, 0.3, -0.54]);
      R.lump('mum', 0.52, 1, 0.08, 4, C.flesh, { pos: [0, 0.08, -0.12], scale: [1.25, 0.85, 0.95] });
      R.tube(
        'mum',
        [
          [0, 0.0, -0.12],
          [0, 0.55, -0.34],
          [0, 1.15, -0.4],
          [0, 1.65, -0.18],
          [-0.08, 1.95, 0.05],
        ],
        [0.46, 0.44, 0.5, 0.46, 0.2],
        10,
        C.flesh,
      );
      for (let i = 0; i < 7; i++) {
        const k = i / 6,
          y = 0.25 + 1.45 * k,
          z = -0.62 - 0.3 * S(PI * Math.min(1, k * 1.05)) + 0.13 * k;
        R.cone('mum', 0.075, 0.34, 4, C.bone, { pos: [0, y, z], rot: [-1.9 + 1.0 * k, 0, 0] });
        if (i > 1 && i < 6)
          for (const s of [-1, 1])
            R.tube(
              'mum',
              [
                [s * 0.05, y, z + 0.1],
                [s * 0.36, y - 0.04, z + 0.2],
                [s * 0.52, y - 0.18, z + 0.5],
              ],
              [0.035, 0.045, 0.02],
              4,
              C.bone,
            );
      }
      for (const s of [-1, 1]) R.lump('mum', 0.27, 1, 0.08, s + 8, C.flesh, { pos: [s * 0.6, 1.62, -0.05] });
      // her head, bent round the neck of it to look at you, hair down one side
      R.joint('throat', 'mum', [-0.3, 1.8, 0.04]);
      R.tube('throat', [[0.04, -0.05, -0.04], [-0.16, 0.24, 0.12], [-0.32, 0.44, 0.22]], [0.17, 0.12, 0.1], 8, C.flesh); // prettier-ignore
      R.joint('head', 'throat', [-0.34, 0.48, 0.3]);
      R.lump('head', 0.25, 1, 0.04, 6, C.bone, { pos: [0, 0.1, 0.02], scale: [0.82, 1.22, 0.88] });
      R.lump('head', 0.27, 1, 0.05, 9, C.leg, { pos: [0, 0.17, -0.06], scale: [0.9, 1.12, 0.86] });
      R.joint('hair', 'head', [-0.12, 0.12, -0.04]);
      for (const [x, z, l] of [
        [-0.12, 0.02, 1.0],
        [-0.07, -0.12, 1.2],
        [-0.13, -0.08, 0.8],
        [0.02, -0.17, 1.05],
      ])
        R.rag('hair', 0.15, l, 0.05, 0.7, C.leg, { pos: [x, -l / 2 + 0.06, z] });
      for (const s of [-1, 1]) {
        R.sph('head', 0.066, 7, 5, C.fleshDk, { pos: [s * 0.083, 0.13, 0.175] });
        R.sph('head', 0.04, 6, 4, 'glow', { pos: [s * 0.083, 0.13, 0.215] });
      }
      R.box('head', 0.17, 0.045, 0.03, C.fleshDk, { pos: [0, -0.06, 0.195], rot: [0, 0, 0.06] });
      for (const x of [-0.055, 0, 0.055]) R.box('head', 0.018, 0.11, 0.03, C.iron, { pos: [x, -0.06, 0.205] }); // sewn: the strings speak for her
      // her legs, a player's, wide apart
      for (const [n, s] of [
        ['legA', -1],
        ['legB', 1],
      ]) {
        R.limb('mum', n, [s * 0.42, 0.04, 0.0], { a: THIGH, b: SHIN, r0: 0.27, r1: 0.16, r2: 0.085, cellA: C.flesh, cellB: C.flesh, seg: 8 });
        R.lump(n + 'M', 0.18, 0, 0.08, 4, C.bone, { pos: [0, 0, 0.02] });
        R.cyl(n + 'M', 0.13, 0.13, 0.12, 8, C.bronze, { pos: [0, -SHIN * 0.72, 0] });
        R.joint(n + 'F', n + 'M', [0, -SHIN, 0]);
        R.box(n + 'F', 0.22, 0.12, 0.5, C.fleshDk, { pos: [0, 0.0, 0.14] });
        for (const x of [-0.07, 0, 0.07]) R.cone(n + 'F', 0.04, 0.16, 4, C.bone, { pos: [x, -0.01, 0.44], rot: [PI / 2, 0, 0] });
      }
      // her arms: the left hand on the neck, the right on the saw
      for (const [n, s] of [
        ['armA', -1],
        ['armB', 1],
      ]) {
        R.limb('mum', n, [s * 0.68, 1.66, 0.04], { a: 1.06, b: 1.1, r0: 0.19, r1: 0.12, r2: 0.085, cellA: C.flesh, cellB: C.flesh, seg: 8 });
        R.cyl(n + 'M', 0.14, 0.14, 0.12, 8, C.bronze, { pos: [0, -0.1, 0] });
        R.lump(n + 'M', 0.14, 0, 0.1, 5, C.flesh, { pos: [0, -1.14, 0], scale: [1, 1.25, 0.85] });
        for (const f of [-1.5, -0.5, 0.5, 1.5])
          if (s < 0)
            R.tube(
              n + 'M',
              [
                [f * 0.06, -1.2, 0],
                [f * 0.09, -1.42, 0.05],
                [f * 0.1, -1.56, -0.08],
              ],
              [0.04, 0.034, 0.012],
              4,
              C.bone,
            );
      }
      R.joint('saw', 'armBM', [0, -1.18, 0.05]);
      R.box('saw', 2.1, 0.06, 0.045, C.bone, { pos: [-0.72, 0.17, 0] }); // the back of the bow
      R.box('saw', 2.0, 0.13, 0.02, C.iron, { pos: [-0.72, -0.05, 0] }); // the blade
      for (let i = 0; i < 8; i++) R.cone('saw', 0.06, 0.11, 3, C.iron, { pos: [-1.6 + i * 0.25, -0.15, 0], rot: [PI, 0, 0] });
      for (const x of [0.28, -1.74]) R.box('saw', 0.07, 0.34, 0.07, C.bronze, { pos: [x, 0.05, 0] });
      // the brood, down her back
      for (const [i, [x, y, z, r]] of [
        [-0.42, 0.75, -0.72, 0.27],
        [0.44, 0.9, -0.7, 0.3],
        [0.3, 0.28, -0.68, 0.24],
        [-0.34, 1.3, -0.66, 0.22],
      ].entries()) {
        // prettier-ignore
        R.joint('sc' + i, 'mum', [x, y, z]);
        R.lump('sc' + i, r, 1, 0.07, i + 50, i % 2 ? C.sac : C.sacDk, { pos: [0, -r * 0.7, -r * 0.35], scale: [0.88, 1.3, 0.88] });
        R.ico('sc' + i, r * 0.3, 0, 'glow', { pos: [0, -r * 0.8, -r * 1.02], scale: [1, 1.3, 0.5] });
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
        play = (1 - b.w) * (1 - d),
        stroke = S(t * 1.5) * play,
        heave = Math.abs(S(ph)) * w;
      J.body.position.set(0.05 * S(ph) * w, 0.74 + 0.05 * heave + 0.05 * coil, 0.25 + 0.1 * slam - 0.08 * coil);
      J.body.rotation.set(-0.1 - 0.1 * coil + 0.16 * slam, 0.05 * S(ph) * w + 0.05 * stroke, -0.3 * (1 - d) + 0.06 * S(ph) * w + 0.015 * S(t * 0.9));
      J.neck.rotation.set(0, 0, 0);
      J.mum.rotation.set(0.05 + 0.025 * S(t * 1.1) - 0.06 * coil + 0.1 * slam, 0.05 * stroke, 0.03 * stroke);
      J.throat.rotation.set(0.04 * S(t * 0.8) - 0.12 * coil, 0, 0.05 * S(t * 0.7) + 0.05 * stroke);
      const L = p.awake ? Math.max(-0.6, Math.min(0.6, p.look ?? 0)) : 0;
      J.head.rotation.set(0.1 + 0.05 * S(t * 0.9) - 0.2 * coil, 0.18 + 0.5 * L, 0.34 + 0.08 * stroke); // her cheek to the wood, listening to it
      J.hair.rotation.set(0.1, 0, -0.3 + 0.05 * S(t * 1.2) - 0.08 * stroke);
      J.strings.rotation.z = 0.004 * S(t * 60) * play + 0.008 * S(t * 45) * coil;
      if (d === 0) {
        for (const [n, s, k] of [
          ['legA', -1, 0],
          ['legB', 1, PI],
        ]) {
          const lift = Math.max(0, K(ph + k)) * w;
          reachFor(J, n, { floor: true }, [s * 1.56, 0.08 + 0.22 * lift, 0.42 + 0.32 * S(ph + k) * w], { a: THIGH, b: SHIN, twist: s * 2.35 });
          within2(J[n + 'F'], J.rig);
          J[n + 'F'].rotateY(s * 0.45);
        }
        reachFor(J, 'armA', J.body, [mix(-0.16, -0.5, slam), mix(2.5 + 0.22 * S(t * 0.75) * play + 0.2 * coil, 2.2, slam), 0.42], {
          a: 1.06,
          b: 1.2,
          twist: -1.0,
        });
        reachFor(
          J,
          'armB',
          J.body,
          [mix(mix(0.98 + 0.45 * stroke, 1.3, coil), 0.75, slam), mix(mix(1.18, 3.1, coil), 0.3, slam), mix(mix(0.62, 0.55, coil), 1.45, slam)],
          { a: 1.06, b: 1.18, twist: 1.0 },
        );
        within2(J.saw, J.rig); // the blade stays level across the strings whatever the wrist does
        J.saw.rotateZ(-0.12 + 0.1 * S(t * 1.5 + 1) * play - 0.55 * coil + 0.1 * slam);
      } else {
        J.legA.rotation.set(-0.9 * d, 0, -0.9 * d);
        J.legB.rotation.set(-0.7 * d, 0, 0.8 * d);
        J.legAM.rotation.set(1.1 * d, 0, 0);
        J.legBM.rotation.set(1.3 * d, 0, 0);
        J.armA.rotation.set(-0.25 * d, 0, -1.7 * d);
        J.armB.rotation.set(-0.25 * d, 0, 1.5 * d);
        J.armAM.rotation.set(-0.15, 0, 0);
        J.armBM.rotation.set(-0.15, 0, 0);
        J.saw.rotation.set(0.6 * d, 0, 1.4 * d); // the saw lies where it fell, along her arm
      }
      const lit = d > 0.1 ? 0.001 : 0.6 + 0.25 * Math.abs(K(t * 1.5)) * play + 0.9 * (p.attack > 0 ? b.raise * (1 - b.rec) : 0);
      J.fA.scale.set(lit * 1.3, Math.min(1.1, 0.5 + lit * 0.5), 1);
      J.fB.scale.copy(J.fA.scale);
      for (let i = 0; i < 4; i++) J['sc' + i].rotation.set(0.05 * S(t * 1.1 + i), 0, 0.05 * S(t * 1.1 + i * 1.7) + 0.08 * S(ph + i) * w);
      R.ring(J.hornEchoes, d > 0 ? 0 : coil);
      J.rig.rotation.x = 1.35 * d; // the case goes down on its face, and she goes down with it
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
      for (const s of [-1, 1])
        R.tube(
          'horn',
          [
            [s * 0.2, -0.45, 0.15],
            [s * 0.3, 0.1, 0.12],
            [s * 0.26, 0.7, 0.06],
          ],
          [0.05, 0.065, 0.03],
          5,
          C.flesh,
        );
      const flare = bellProfile(1.35, 0.27, 1.42, 2.3, 6).map((q) => new THREE.Vector2(q.x, 0.85 + (1.35 - q.y)));
      R.J.flare = R.pleat('horn', flare, 16, 8, 0.045, C.horn, { hem: 0 });
      R.pleat(
        'horn',
        flare.map((q) => new THREE.Vector2(q.x * 0.95, q.y + 0.02)),
        16,
        8,
        0.045,
        C.hornIn,
        { hem: 0, inside: true },
      );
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
 * The last gate is a pair of arms. They have punched up through the floor to the elbow, taller than houses, and lean together until the fingers lock; the way through
 * is between the wrists. An eye hangs there on a chain. It opens to look for you (`p.sweep`: 0 none, 0..1 the tell, 1..2 the beam; `p.aim`: the beam's
 * angle). When it strikes, the hands come apart, go up, and come down. Beaten, they fall open.
 */
export function gatewarden(tex) {
  const C = cellsOf('gatewarden');
  return makeCreature(
    tex,
    (R) => {
      R.joint('all', null, [0, 0, 0]);
      R.J.all.scale.setScalar(1.225);
      for (const [n, s] of [
        ['A', -1],
        ['B', 1],
      ]) {
        const f = 'fore' + n,
          h = 'hand' + n;
        R.joint('base' + n, 'all', [s * 1.06, 0, 0]);
        // broken ground: low slabs thrown up round the hole it came out of
        for (const [i, [x, z, w, h2, q]] of [
          [0.55, 0.35, 0.62, 0.3, 0.5],
          [-0.45, 0.42, 0.55, 0.24, 2.2],
          [-0.35, -0.5, 0.6, 0.34, 3.9],
          [0.5, -0.45, 0.55, 0.22, 5.3],
        ].entries())
          R.lump('base' + n, w, 0, 0.2, i + (s > 0 ? 7 : 1), i % 2 ? C.stone : C.stoneDk, {
            pos: [s * x, h2 * 0.4, z],
            scale: [1.05, h2, 0.95],
            rot: [0, q, 0],
          });
        for (const [i, [q, h2]] of [
          [0.4, 0.9],
          [2.0, 0.62],
          [3.4, 1.0],
          [5.0, 0.7],
        ].entries())
          R.cone('base' + n, 0.3, h2, 4, i % 2 ? C.stoneDk : C.stone, {
            pos: [s * 0.08 + S(q) * 0.55, h2 * 0.36, K(q) * 0.55],
            rot: [K(q) * 0.55, 0, -S(q) * 0.55],
            scale: [1, 1, 0.55],
          });
        // the upper arm leans out, to a great knuckle of an elbow
        R.tube(
          'base' + n,
          [
            [-s * 0.12, -0.05, 0],
            [s * 0.18, 0.6, -0.04],
            [s * 0.5, 1.2, -0.08],
            [s * 0.66, 1.55, -0.06],
          ],
          [0.44, 0.42, 0.33, 0.3],
          9,
          C.bone,
        );
        R.lump('base' + n, 0.4, 1, 0.1, s + 4, C.boneDk, { pos: [s * 0.74, 1.55, -0.1], scale: [1, 0.95, 1] });
        // the forearm: two bones and the cords between them
        R.joint(f, 'base' + n, [s * 0.66, 1.52, 0]);
        R.lathe(
          f,
          V2([
            [0.34, 0],
            [0.46, 0.4],
            [0.46, 0.8],
            [0.34, 1.7],
            [0.24, 2.55],
            [0.26, 2.95],
          ]),
          10,
          C.bone,
          { scale: [1, 1, 0.82] },
        );
        for (const [x, z] of [
          [-0.13, 0.3],
          [0.1, 0.32],
          [0.02, -0.33],
        ])
          R.tube(f, [[x * 1.5, 0.3, z * 1.05], [x * 1.3, 1.1, z * 1.12], [x, 2.88, z * 0.72]], [0.07, 0.08, 0.05], 4, C.boneDk); // prettier-ignore
        for (const y of [1.45, 2.5]) R.tor(f, y < 2 ? 0.43 : 0.33, 0.06, 3, 11, C.bronze, { pos: [0, y, 0], rot: [PI / 2, 0, 0], scale: [1, 0.86, 1] }); // bracelets
        // the hand
        R.joint(h, f, [0, 2.93, 0]);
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
      R.joint('chain', 'all', [0, 5.55, 0.12]);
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
        J['fore' + n].rotation.set(-0.2 * rear * (1 - slam) + 0.62 * slam + 1.5 * d + 0.01 * S(t * 0.6 + s), 0, s * (0.23 + breathe - 0.25 * part - 0.3 * d));
        J['hand' + n].rotation.set(-0.3 * rear * (1 - slam) + 0.7 * slam + 0.25 * d, 0, s * (0.3 + breathe - 0.42 * part - 0.22 * d));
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
      J.chain.position.set(0, 5.55 - 3.05 * d, 0.12 + 1.3 * d);
      J.chain.rotation.set(0.02 * S(t * 0.9) + 0.15 * slam, 0, 0.03 * S(t * 0.7));
      J.eyeG.rotation.y = sw > 1 ? Math.max(-1.3, Math.min(1.3, p.aim || 0)) : (sw > 0 ? (p.aim || 0) * ease(clamp01(sw)) * 0.9 : 0.12 * S(t * 0.6)) * (1 - d);
      J.iris.scale.setScalar(d > 0.05 || open < 0.12 ? 0.001 : (0.62 + 0.38 * open) * (1 + 0.05 * S(t * 3) + 0.3 * fl + (sw > 1 ? 0.12 : 0)));
      J.slit.position.z = 0.335 + 0.44 * J.iris.scale.x; // the pupil lies on the eye, however wide it is open
      J.slit.scale.set(1 + (sw > 1 ? 0.6 : 0), open < 0.12 || d > 0.05 ? 0.001 : 0.35 + 0.65 * open, 1);
      J.rig.rotation.x = 0;
    },
    { maxLift: 8 },
  );
}

// ------------------------------------------------------------------------------------------------------------------ ROOT BELL (the quay's bell, grown
// wrong)
/**
 * You have seen this bell. It hung over the quay in the first hour of the war, whole and golden, and Ines shot at it. This is what it is a copy of:
 * split from lip to shoulder into four staves, and at the front torn open into a mouth with a heart burning in it. Four black roots have grown out of
 * it. While the anchors hold it hangs from its chain and swings, the roots trailing (`p.lift`); cut down, it gets up on them, leans out over you and
 * walks. The staves open like a hand for the Last Note (`p.last`). Two rules from a blind test of its outline: it has a front, and no loop on top.
 */
export function rootbell(tex) {
  const C = cellsOf('rootbell'),
    H = 2.95,
    RL = 1.5,
    Y0 = 1.48,
    N = 4,
    AT = [1.42, 2.57, -2.57, -1.42], // where each stave stands: none at the front
    /** half the arch it opens in front of itself, at height f (0 lip, 1 shoulder) */
    arch = (f) => (f < 0.74 ? 0.85 * Math.sqrt(1 - (f / 0.74) ** 2) : 0),
    hang = [0.12, 0.42, 0.42, 0.12],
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
      pos = [],
      uv = [],
      idx = [];
    for (let j = 0; j < prof.length; j++)
      for (let i = 0; i <= seg; i++) {
        const u = i / seg,
          f = j / (prof.length - 1),
          open = 0.15 * (1 - f) ** 0.8, // the crack is widest at the lip
          lo = k === 0 ? arch(f) - AT[0] : -0.573 + open,
          hi = k === 3 ? -arch(f) - AT[3] : 0.573 - open,
          jag = (i === 0 || i === seg ? 1 : 0) * 0.045 * S(j * 2.6 + k * 1.7 + i),
          a = mix(lo, hi, u) + jag,
          r = prof[j].x * (inside ? 0.93 : 1),
          chip = j === 0 ? 0.16 * Math.max(0, S(k * 2.1 + i * 1.9)) : 0,
          y = prof[j].y + chip - hang[k] * (1 - f) ** 2;
        pos.push(S(a) * r, y, K(a) * r);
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
      R.joint('stance', null, [0, 2.15, 0]);
      R.joint('bell', 'swing', [0, -2.15, 0]);
      R.joint('cage', 'bell', [0, Y0, 0]);
      for (let k = 0; k < N; k++) {
        R.joint('turn' + k, 'cage', [0, 0, 0], [0, AT[k], 0]);
        R.joint('st' + k, 'turn' + k, [0, H * 0.93, 0.34]); // each stave hinges at the shoulder
        const at = [0, -H * 0.93, -0.34],
          band = (y, r, w, c, lo = -0.5, hi = 0.5) =>
            R.tube(
              'st' + k,
              Array.from({ length: 6 }, (_, i) => mix(lo, hi, i / 5)).map((g) => [S(g) * r, y - H * 0.93, K(g) * r - 0.34]),
              Array(6).fill(w),
              4,
              c,
            );
        R.prim('st' + k, stave(k, false), k === 1 ? C.verd : C.bronze, { pos: at });
        R.prim('st' + k, stave(k, true), C.crack, { pos: at });
        band(0.06 - hang[k], RL, 0.09, C.bronzeDk);
        band(H * 0.8, rad(H * 0.8) + 0.01, 0.06, C.bronzeDk, k === 0 ? -AT[0] : -0.57, k === 3 ? -AT[3] : 0.57);
      }
      // the mouth: root grown thick round the arch, and what is left of the bronze hanging in it like teeth
      for (const s of [-1, 1])
        R.tube(
          'cage',
          [0, 0.18, 0.36, 0.52, 0.66, 0.735]
            .map((f) => [f, s * (arch(f) + 0.03)])
            .map(([f, g]) => [S(g) * (rad(f * H) + 0.03), f * H, K(g) * (rad(f * H) + 0.03)]),
          [0.17, 0.15, 0.14, 0.14, 0.13, 0.11],
          6,
          C.rootDk,
        );
      for (const [f, s, l] of [
        [0.7, -0.5, 0.5],
        [0.72, 0.12, 0.72],
        [0.68, 0.72, 0.42],
        [0.55, -1, 0.36],
        [0.5, 1, 0.34],
      ]) {
        const g = s * arch(f);
        R.cone('cage', 0.12, l, 4, C.bronze, { pos: [S(g) * rad(f * H), f * H - l * 0.4, K(g) * rad(f * H)], rot: [PI, 0, s * 0.25] });
      }
      // four roots, as thick as a man, and it walks on them: two braced in front, two dragged behind
      for (const [i, [at, pts, rr]] of [
        [
          [-0.75, 2.75, 0.75],
          [
            [-1.0, 2.4, 1.2],
            [-1.35, 2.05, 1.6],
            [-1.42, 0.95, 1.75],
            [-1.2, 0.03, 1.5],
          ],
          [0.14, 0.2, 0.25, 0.17, 0.03],
        ],
        [
          [0.75, 2.75, 0.75],
          [
            [1.05, 2.45, 1.15],
            [1.4, 2.15, 1.5],
            [1.55, 1.05, 1.7],
            [1.45, 0.03, 1.45],
          ],
          [0.14, 0.2, 0.25, 0.17, 0.03],
        ],
        [
          [-0.7, 2.6, -0.8],
          [
            [-1.0, 1.7, -1.05],
            [-0.95, 0.85, -1.2],
            [-0.8, 0.22, -1.45],
            [-0.6, 0.06, -2.0],
          ],
          [0.14, 0.2, 0.24, 0.16, 0.03],
        ],
        [
          [0.7, 2.6, -0.8],
          [
            [1.0, 1.7, -1.05],
            [1.0, 0.8, -1.15],
            [0.9, 0.2, -1.4],
            [0.95, 0.06, -1.9],
          ],
          [0.14, 0.2, 0.24, 0.16, 0.03],
        ],
      ].entries()) {
        // prettier-ignore
        R.joint('leg' + i, 'stance', [at[0], at[1] - 2.15, at[2]]);
        R.tube(
          'leg' + i,
          [at, ...pts].map((q) => q.map((v, j) => v - at[j])),
          rr,
          7,
          i % 2 ? C.root : C.rootDk,
        );
      }
      // the crown it hangs by, choked in root
      R.cyl('cage', 0.36, 0.62, 0.2, 10, C.bronzeDk, { pos: [0, H + 0.02, 0] });
      R.lump('cage', 0.4, 1, 0.16, 4, C.rootDk, { pos: [0, H + 0.12, 0], scale: [1.1, 0.55, 1.1] });
      // the heart
      R.joint('heart', 'cage', [0, 1.05, 0]);
      R.lump('heart', 0.66, 2, 0.1, 4, 'amber', { pos: [0, 0, 0.12], scale: [1, 1.2, 1] });
    },
    (p, J) => {
      const t = p.t,
        w = p.walk,
        ph = p.phase,
        up = ease(clamp01((p.lift ?? 0) / 1.2)), // 1 = off the floor, on its chain: it hangs true and its roots hang under it
        dd = ease(clamp01(p.dead)),
        d = dd * (1 - up),
        a = p.attack,
        last = p.last ?? 0,
        charge = a > 0 ? Math.min(1, a / 0.55) : 0,
        beat = Math.max(0, S(t * 3.1)) ** 3, // it beats: two knocks and a rest
        two = Math.max(0, S(t * 3.1 - 0.9)) ** 5 * 0.6;
      J.swing.rotation.z = 0.05 + 0.3 * d + S(ph) * 0.04 * w + S(t * 0.9) * 0.012;
      J.swing.rotation.x = 0.36 * (1 - d) * (1 - up) - 0.5 * charge + 0.03 * w * S(ph * 2);
      const open = ease(clamp01(last)) * (1 - dd);
      J.stance.rotation.set(0, 0, 0);
      J.heart.scale.setScalar(Math.max(0.001, (0.82 + 0.16 * (beat + two) + 0.3 * open + 0.28 * charge) * (1 - 1.05 * dd)));
      for (let k = 0; k < N; k++) {
        J['st' + k].rotation.x = -(
          0.02 +
          0.02 * (beat + two) * (1 - dd) +
          0.05 * charge * (1 + 0.4 * S(t * 31 + k)) +
          0.5 * open +
          (0.3 + 0.24 * S(k * 2.1)) * dd
        ); // the staves breathe, then open; killed, they come apart
      }
      J.cage.rotation.y = 0.08 * S(t * 0.6) * (1 - d); // it looks about: it has a front
      for (let i = 0; i < 4; i++) {
        const q = S(ph + (i === 0 || i === 3 ? 0 : PI)),
          s = i % 2 ? 1 : -1,
          f = i < 2 ? 1 : -1;
        J['leg' + i].position.y = (i < 2 ? 0.6 : 0.45) - 1.5 * d; // killed, they slide out from under it
        J['leg' + i].rotation.set(
          0.16 * q * w + (i < 2 ? -0.1 : 0.1) * charge - f * 0.75 * d + up * (f * 0.34 + 0.06 * S(t * 1.3 + i * 1.7)),
          0,
          s * (0.75 * d - 0.2 * up),
        );
      }
      J.cage.scale.set(1 + 0.08 * d, 1 - 0.36 * d, 1 + 0.08 * d); // and comes down on its own roots
      J.cage.position.y = 1.48 - 0.78 * d - 0.28 * up; // (upright it is the taller for it)
    },
    {
      maxLift: 6,
      afterGround: (p, J) => {
        J.rig.position.y += p.lift ?? 0;
        const tx = p.tiltX ?? 0,
          tz = p.tiltZ ?? 0;
        if (tx || tz) {
          TMP.set(-tx, Math.cos(Math.hypot(tx, tz)), -tz).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(UP, TMP);
          J.swing.quaternion.multiply(q);
          J.stance.quaternion.copy(q);
        }
      },
    },
  );
}
