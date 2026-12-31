// THE RESONANT, SCULPTED (2026-12-31; the design is of 2026-12-23): a man chained to a gong.
/**
 * They hung a gong as tall as he is on his back, put a collar on him, and gave him no hands: the arms end in two felt mallets. On every beat he throws
 * his head back and rings it with his own skull, and the ring runs out over the bronze and then over the floor. Close to, he lifts both mallets high
 * over the rim (the warning) and brings them down on you. Killed, he goes on his face and the gong shuts over him like a lid.
 */
import * as THREE from 'three';
import { makeCreature, blowPhases, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp, times, worn } from './flesh.js';
import { blade, both, face, flush, foot, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y)),
  mix = (a, b, k) => a + (b - a) * k,
  C = cellsOf('resonant');

const thigh = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.03, 0], [0, -0.42, 0], 0.112, 0.066);
  d = melt(d, egg(x, y, z, [0, -0.13, 0.04], [0.092, 0.19, 0.078]), 0.04);
  return melt(d, ball(x, y, z, [0, -0.42, 0.02], 0.068), 0.02); // the knee
};
const shin = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.35, 0], 0.062, 0.04);
  d = melt(d, egg(x, y, z, [0, -0.11, -0.03], [0.062, 0.12, 0.06]), 0.03);
  return melt(d, rod(x, y, z, [0, -0.05, 0.045], [0, -0.3, 0.028], 0.018, 0.013), 0.025);
};
/** a cloth wound round him */
const loin = (x, y, z) => {
  const legs = Math.min(...[-1, 1].map((s) => rod(x, y, z, [s * 0.14, 0, 0], [s * 0.15, -0.13, 0.01], 0.12, 0.127)));
  return melt(egg(x, y, z, [0, 0.03, 0], [0.235, 0.15, 0.185]), legs, 0.05) - 0.008 * S(Math.atan2(x, z) * 9 + y * 28);
};
/** starved, and strong all the same: the ribs of him, a belly drawn in under them, shoulders that have carried it for years */
const trunk = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.45, 0.02], [0.3, 0.27, 0.205]);
  d = melt(d, rod(x, y, z, [0, 0.0, 0], [0, 0.25, 0.0], 0.155, 0.13), 0.1);
  d = melt(d, rod(ax, y, z, [0.06, 0.65, -0.02], [0.33, 0.6, 0.02], 0.1, 0.085), 0.07);
  d = melt(d, egg(ax, y, z, [0.15, 0.53, 0.165], [0.12, 0.075, 0.05]), 0.05);
  d = melt(d, egg(ax, y, z, [0.15, 0.55, -0.13], [0.13, 0.16, 0.07]), 0.05);
  d = melt(d, rod(ax, y, z, [0.03, 0.65, 0.12], [0.28, 0.67, 0.05], 0.022, 0.02), 0.025); // collar bones
  d = carve(d, egg(ax, y, z, [0.0, 0.25, 0.2], [0.16, 0.13, 0.09]), 0.06); // the hollow under the ribs
  d = carve(d, rod(x, y, z, [0, 0.62, 0.215], [0, 0.3, 0.225], 0.013, 0.01), 0.03);
  const rib = Math.max(0, S((y - 0.35 * ax * ax * 4 + 0.03) * 78)) * smooth(0.05, 0.12, ax) * smooth(0.26, 0.31, y) * smooth(0.52, 0.45, y);
  const spine = Math.max(0, S(y * 62)) * smooth(0.04, 0.015, ax) * smooth(-0.02, -0.08, z);
  return d - 0.017 * rib - 0.014 * spine;
};
const throat = (x, y, z) => {
  let d = rod(x, y, z, [0, -0.1, -0.01], [0, 0.17, 0.02], 0.085, 0.07);
  for (const s of [-1, 1]) d = melt(d, rod(x, y, z, [s * 0.035, -0.06, 0.08], [s * 0.06, 0.15, 0.02], 0.016, 0.014), 0.018);
  return d;
};
const FACE = face({ s: 1.5, brow: 1.5, nose: 1.1, cheek: 1.25, hollow: 1.5, mouth: 0, ears: 1, jaw: false, eye: [0.036, 0.006, 0.019] });
/** the skull, and at the back of it the plate worn smooth and split by the bronze */
const head = (x, y, z) => {
  let d = FACE.field(x, y, z);
  d = carve(d, egg(x, y, z, [0, -0.14, 0.1], [0.072, 0.05, 0.09]), 0.02);
  d = melt(d, egg(x, y, z, [0, 0.12, -0.13], [0.1, 0.1, 0.06]), 0.03);
  return d + 0.012 * smooth(0.012, 0, Math.abs(x + 0.02 * S(y * 40))) * smooth(-0.08, -0.13, z);
};
const jaw = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.096, 0.02, -0.07], [0.082, -0.05, 0.0], 0.026, 0.027);
  d = melt(d, rod(ax, y, z, [0.082, -0.05, 0.0], [0.02, -0.075, 0.09], 0.027, 0.03), 0.02);
  return melt(d, egg(x, y, z, [0, -0.085, 0.075], [0.05, 0.03, 0.045]), 0.025);
};
const upper = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.02, 0], [0, -0.5, 0], 0.092, 0.058);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.0], [0.125, 0.13, 0.12]), 0.04);
  return melt(d, egg(x, y, z, [0, -0.24, 0.035], [0.078, 0.14, 0.075]), 0.035);
};
const fore = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.42, 0], 0.062, 0.056);
  d = melt(d, egg(x, y, z, [0, -0.13, 0.01], [0.086, 0.15, 0.08]), 0.035);
  return melt(d, ball(x, y, z, [0, 0.0, -0.03], 0.055), 0.02);
};
/** a beater: rope wound over a stone, round after round, bound twice across */
const mallet = (x, y, z) => {
  const h = y + 0.58,
    q = Math.hypot(x, z),
    e = Math.atan2(h, q);
  let d = egg(x, h, z, [0, 0, 0], [0.222, 0.205, 0.222]) - 0.013 * Math.abs(S(e * 15 + 0.5 * Math.atan2(x, z)));
  for (const a of [0.5, -0.7]) d = melt(d, Math.hypot(Math.hypot(x * K(a) + z * S(a), h) - 0.222, z * K(a) - x * S(a)) - 0.022, 0.012);
  return d;
};
/** the gong: a boss beaten out of the middle, two broad bands, and nobody has ever seen it lie flat */
const GONG = V2([
  [0.001, 0.115],
  [0.08, 0.112],
  [0.17, 0.095],
  [0.24, 0.055],
  [0.28, 0.02],
  [0.31, 0.0],
  [0.33, 0.012],
  [0.42, 0.045],
  [0.52, 0.045],
  [0.59, 0.03],
  [0.62, 0.002],
  [0.66, -0.004],
  [0.7, 0.012],
  [0.76, 0.038],
  [0.84, 0.038],
  [0.9, 0.02],
  [0.93, 0.02],
]).reverse();
const BACK = V2([[0.001, 0.03], [0.16, 0.05], [0.32, 0.06], [0.36, 0.1], [0.44, 0.07], [0.66, 0.05], [0.92, 0.02]]).reverse(); // prettier-ignore
/** flayed by the weather, bruised where the iron sits */
const hide = (x, y, z, n, shut) => lerp([1.12, 1.06, 1.02], [0.46, 0.3, 0.36], 0.9 * smooth(0.1, 0.8, shut));

export function resonant(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.84, 0]);
      for (const [n, s] of both('legA', 'legB')) {
        R.joint(n, 'hips', [s * 0.15, 0, 0]);
        R.joint(n + 'M', n, [0, -0.42, 0]);
        flesh(R, n, 'res-thigh', { field: thigh, lo: [-0.13, -0.5, -0.13], hi: [0.13, 0.15, 0.14], grid: 0.042, most: 0.07, wears: C.skin, tone: hide });
        flesh(R, n + 'M', 'res-shin', { field: shin, lo: [-0.08, -0.4, -0.1], hi: [0.08, 0.07, 0.08], grid: 0.034, most: 0.055, wears: C.skin, tone: hide });
        flesh(R, n + 'M', 'res-foot' + s, {
          field: foot({ s: 1.4, side: s, toes: 5 }),
          lo: [-0.12, -0.105, -0.12],
          hi: [0.12, 0.1, 0.3],
          grid: 0.03,
          most: 0.045,
          pos: [0, -0.342, 0],
          wears: C.skinDk,
          tone: hide,
        });
        for (const y of [-0.27, -0.315]) R.tor(n + 'M', 0.066, 0.017, 6, 14, C.iron, { pos: [0, y, 0], rot: [PI / 2, 0.1 * s, 0] }); // shackles
        for (let i = 0; i < 2; i++)
          R.tor(n + 'M', 0.032, 0.01, 5, 9, C.iron, { pos: [s * (0.09 + i * 0.035), -0.33 - i * 0.03, 0.02], rot: [i * 1.5, 0.4, 0] });
      }
      flesh(R, 'hips', 'res-cloth', {
        field: loin,
        lo: [-0.3, -0.27, -0.21],
        hi: [0.3, 0.2, 0.21], grid: 0.045, most: 0.08, axis: [0, 0], wears: C.wrapDk, tone: (x, y, z, n, shut) => times([1.1, 1.05, 1], 1 - 0.6 * smooth(0.15, 0.8, shut)),
      }); // prettier-ignore
      R.tor('hips', 0.205, 0.03, 6, 20, C.iron, { pos: [0, 0.11, 0], rot: [PI / 2 + 0.08, 0, 0], scale: [1.08, 0.86, 1] });
      R.joint('hemA', 'hips', [0, 0.02, 0.17]);
      for (const [x, l] of [
        [-0.11, 0.44],
        [0.08, 0.5],
        [0.0, 0.36],
      ])
        cloth(R, 'hemA', 'res-rag' + l, {
          ...blade({ len: l, w: 0.1, bend: 0.05, torn: 0.2, blunt: 0.7, seed: l * 9 }),
          pos: [x, 0.04, 0.02 + 0.15 * l * (x ? 0 : 1)],
          wears: x < 0 ? C.wrap : C.wrapDk,
          tone: (u, v) => times([1, 1, 1], 0.55 + 0.55 * v),
        });
      // the man
      R.joint('spine', 'hips', [0, 0.1, 0]);
      flesh(R, 'spine', 'res-trunk', {
        field: trunk,
        lo: [-0.45, -0.17, -0.26],
        hi: [0.45, 0.78, 0.26],
        grid: 0.035,
        most: 0.06,
        axis: [0, 0],
        wears: C.skin,
        tone: hide,
      });
      // THE GONG
      R.joint('gong', 'spine', [-0.32, 0.62, -0.3]);
      const tarnish = (a, t) =>
        lerp(
          [1.14, 1.08, 1.0],
          [0.5, 0.62, 0.52],
          0.75 * smooth(0.6, 0.95, 0.5 + 0.5 * S(a * 3 + 2 * S(a * 5 + t * 9))) + 0.35 * smooth(0.02, 0.0, Math.abs(t - 0.33)),
        );
      R.prim('gong', worn(GONG, R.light ? 16 : 30, { dent: 0.011, tone: tarnish }), C.gong, { rot: [PI / 2, 0, 0] });
      R.prim('gong', worn(BACK, R.light ? 10 : 18, { dent: 0.008 }), C.gongDk, { pos: [0, 0, -0.03], rot: [-PI / 2, 0, 0] });
      R.tor('gong', 0.92, 0.055, 7, 34, C.bronzeDk, { pos: [0, 0, -0.02], name: 'rim' });
      for (let i = 0; i < 14; i++) R.sph('gong', 0.026, 6, 4, C.bronze, { pos: [S(i * 0.449) * 0.93, K(i * 0.449) * 0.93, 0.035] });
      for (const a of [0.4, 1.97])
        R.tube(
          'gong',
          [
            [S(a) * 0.86, K(a) * 0.86, -0.09],
            [0, 0, -0.16],
            [-S(a) * 0.86, -K(a) * 0.86, -0.09],
          ],
          [0.045, 0.055, 0.045],
          4,
          C.iron,
        ); // the irons it is bolted to him by
      // the chains run from his collar to the four corners of it, link by link
      for (const a of [0.7, 2.4, 3.9, 5.5]) {
        const way = soft(
          [
            [S(a) * 0.2 + 0.32, K(a) * 0.2 - 0.02, 0.3],
            [S(a) * 0.62, K(a) * 0.62 - 0.03, 0.15],
            [S(a) * 0.9, K(a) * 0.9, 0.05],
          ],
          R.light ? 4 : 9,
        );
        for (let i = 1; i < way.length; i++) {
          const [p, q] = [way[i - 1], way[i]],
            len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
            m = R.tor('gong', len * 0.5, 0.0135, 4, 8, C.iron, { pos: p.map((v, k) => (v + q[k]) / 2) });
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize());
          m.rotateY(i % 2 ? 0.3 : 1.85);
          m.scale.set(0.62, 1.22, 1);
        }
        R.tor('gong', 0.05, 0.02, 5, 10, C.bronzeDk, { pos: [S(a) * 0.91, K(a) * 0.91, 0.045] });
      }
      R.tor('gong', 0.25, 0.022, 4, 26, 'glow', { pos: [0, 0.0, 0.13], name: 'hum' }); // the note, standing round the place he hits
      // the head, thrown at the boss of it
      R.joint('neck', 'spine', [0, 0.68, 0.08]);
      flesh(R, 'neck', 'res-throat', { field: throat, lo: [-0.12, -0.18, -0.12], hi: [0.12, 0.23, 0.13], grid: 0.034, most: 0.06, wears: C.skin, tone: hide });
      R.lathe('neck', V2([[0.13, -0.05], [0.185, -0.045], [0.2, 0.0], [0.185, 0.045], [0.13, 0.05]]), 20, C.iron, { pos: [0, 0.02, 0], rot: [0.15, 0, 0] }); // prettier-ignore
      for (let i = 0; i < 6; i++)
        R.cone('neck', 0.016, 0.07, 5, C.iron, {
          pos: [S(i * 1.047) * 0.215, 0.02, K(i * 1.047) * 0.215],
          rot: [K(i * 1.047) * 1.57, 0, -S(i * 1.047) * 1.57],
        });
      R.joint('head', 'neck', [0, 0.13, 0.02]);
      flesh(R, 'head', 'res-head', {
        field: head,
        lo: [-0.18, -0.17, -0.22],
        hi: [0.18, 0.25, 0.2],
        grid: 0.0225,
        most: 0.036,
        pos: [0, 0.1, 0.02],
        wears: C.skin,
        tone: (x, y, z, n, shut) => hide(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
      });
      for (const s of [-1, 1]) R.sph('head', 0.024, 8, 6, 'glow', { pos: [s * FACE.eye[0], 0.1 + FACE.eye[1], 0.02 + FACE.eye[2] - 0.004] });
      R.sph('head', 0.07, 8, 6, C.mouth, { pos: [0, -0.02, 0.08], scale: [0.9, 0.7, 0.8] });
      for (let i = 0; i < 6; i++)
        R.cone('head', 0.0115, 0.036, 5, C.bone, { pos: [(i - 2.5) * 0.021, -0.028, 0.137 - 0.006 * (i - 2.5) ** 2], rot: [PI, 0, 0] });
      R.joint('jaw', 'head', [0, 0.02, 0.08]);
      flesh(R, 'jaw', 'res-jaw', { field: jaw, lo: [-0.13, -0.13, -0.11], hi: [0.13, 0.06, 0.14], grid: 0.0225, most: 0.036, wears: C.skin, tone: hide });
      for (let i = 0; i < 6; i++) R.cone('jaw', 0.011, 0.042, 5, C.bone, { pos: [(i - 2.5) * 0.019, -0.035, 0.085 - 0.007 * (i - 2.5) ** 2] });
      // the arms: heavy, and where the hands were, mallets wound in rope
      for (const [n, s] of both('armA', 'armB')) {
        R.joint(n, 'spine', [s * 0.36, 0.58, 0.05]);
        R.joint(n + 'M', n, [0, -0.5, 0]);
        flesh(R, n, 'res-upper', { field: upper, lo: [-0.14, -0.57, -0.14], hi: [0.14, 0.15, 0.14], grid: 0.04, most: 0.065, wears: C.skin, tone: hide });
        flesh(R, n + 'M', 'res-fore', { field: fore, lo: [-0.1, -0.49, -0.1], hi: [0.1, 0.08, 0.1], grid: 0.036, most: 0.06, wears: C.skin, tone: hide });
        R.lathe(n + 'M', V2([[0.07, -0.47], [0.105, -0.45], [0.1, -0.38], [0.112, -0.36], [0.108, -0.32], [0.085, -0.27], [0.075, -0.265]]), 14, C.iron); // prettier-ignore
        for (let i = 0; i < 5; i++) R.sph(n + 'M', 0.017, 6, 4, C.bronze, { pos: [S(i * 1.257) * 0.103, -0.415, K(i * 1.257) * 0.103] });
        flesh(R, n + 'M', 'res-mallet', {
          field: mallet,
          lo: [-0.28, -0.84, -0.28],
          hi: [0.28, -0.33, 0.28],
          grid: 0.031,
          most: 0.06,
          axis: [0, 0],
          wears: C.rope,
          tone: (x, y, z, m, shut) =>
            lerp([1.12, 1.06, 1], [0.42, 0.22, 0.18], Math.max(0.8 * smooth(0.2, 0.9, shut), 0.75 * smooth(-0.63, -0.75, y + 0.05 * S(x * 21 + z * 13)))),
        });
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
      for (const [n, s] of both('armA', 'armB')) {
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
    { sculpted: 'resonant', maxLift: 5 },
  );
}
