// THE GATE WARDEN, SCULPTED (2026-12-31; the design is of 2026-12-23): two arms out of the ground, and an eye.
/**
 * Whatever it is, it is under the road; what stands above it is two arms, each as tall as a house, that have come up through the paving and laced
 * their fingers together over it. That is the gate. From the locked hands an eye hangs on a chain with a lid like a beetle's back. It sweeps the road;
 * what it sees it lights. To strike the hands unlace, go back, and fall. Killed, the arms let go of each other and the eye goes out on the ground.
 */
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { flesh, lerp, times } from './flesh.js';
import { along, both, soft } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('gatewarden'),
  FINGER = [0.66, 0.76, 0.72, 0.56];

/** a slab of paving, thrown up and broken: `w` wide, `h` high */
const slab = (w, h, seed) => {
  const cuts = Array.from({ length: 7 }, (_, i) => [i * 0.898 + 0.5 * S(seed * 3 + i * 5), w * (0.72 + 0.22 * S(seed * 7 + i * 2.7)), 0.25 * S(seed + i * 4)]);
  return (x, y, z) => {
    let d = Math.abs(y - 0.18 * x * S(seed * 5)) - h / 2;
    for (const [a, r, t] of cuts) d = Math.max(d, S(a) * x + K(a) * z + t * y - r);
    return d - 0.02 * S(x * 9 + seed) * S(z * 11) + 0.03 * smooth(0.03, 0, Math.abs(x * 0.6 + z * 0.8 - 0.1 * S(seed * 9 + z * 7)));
  };
};
/** an upper arm as thick as a well, coming up out of the hole, to a great knuckle of an elbow */
const upper = (s) => (X, y, z) => {
  const x = X * s;
  let d = rod(x, y, z, [-0.12, -0.2, 0], [0.2, 0.6, -0.04], 0.43, 0.4);
  d = melt(d, rod(x, y, z, [0.2, 0.6, -0.04], [0.64, 1.5, -0.07], 0.38, 0.29), 0.14);
  d = melt(d, egg(x, y, z, [0.74, 1.54, -0.1], [0.37, 0.36, 0.38]), 0.1);
  d = melt(d, ball(x, y, z, [0.98, 1.5, -0.2], 0.16), 0.08);
  for (const [a, b] of [
    [0.25, 0.3],
    [-0.2, 0.32],
    [0.05, -0.36],
  ])
    d = melt(d, rod(x, y, z, [a - 0.1, 0.0, b * 1.25], [a * 0.5 + 0.55, 1.4, b * 0.85], 0.075, 0.05), 0.07);
  return d - 0.018 * Math.max(0, S(y * 17 + S(x * 5) * 2)) * smooth(1.3, 0.9, y);
};
/** the forearm: two bones and the cords between them, and the skin gone to parchment over them */
const fore = (x, y, z) => {
  let d = rod(x, y, z, [-0.1, 0.02, 0], [-0.11, 2.9, 0], 0.27, 0.15);
  d = melt(d, rod(x, y, z, [0.13, 0.1, 0], [0.12, 2.9, 0], 0.24, 0.14), 0.14);
  d = melt(d, egg(x, y, z, [0, 0.72, 0.05], [0.43, 0.68, 0.34]), 0.12);
  for (const [a, b] of [
    [-0.15, 0.3],
    [0.05, 0.34],
    [0.2, 0.26],
    [0.0, -0.33],
  ])
    d = melt(d, rod(x, y, z, [a * 1.4, 0.5, b * 0.95], [a * 0.8, 2.9, b * 0.6], 0.075, 0.045), 0.05);
  return melt(d, egg(x, y, z, [0, 2.9, 0], [0.27, 0.16, 0.2]), 0.08);
};
/** the hand, standing on edge: a palm, the tendons fanned over the back of it, the root of the thumb and the thumb */
const palm = (s) => (X, y, z) => {
  const x = X * s;
  let d = egg(x, y, z, [0, 0.42, 0], [0.25, 0.5, 0.5]);
  d = melt(d, rod(x, y, z, [0, -0.05, 0], [0, 0.3, 0], 0.22, 0.24), 0.1);
  for (let k = 0; k < 4; k++) d = melt(d, rod(x, y, z, [0.1, 0.15, 0.12 - k * 0.09], [0.05, 0.8, 0.4 - k * 0.27], 0.06, 0.11), 0.06);
  d = melt(d, egg(x, y, z, [-0.08, 0.24, 0.42], [0.2, 0.3, 0.2]), 0.08);
  d = melt(d, rod(x, y, z, [-0.12, 0.28, 0.5], [-0.2, 0.62, 0.68], 0.14, 0.11), 0.05);
  d = melt(d, ball(x, y, z, [-0.2, 0.62, 0.68], 0.125), 0.02);
  d = melt(d, rod(x, y, z, [-0.2, 0.62, 0.68], [-0.14, 1.04, 0.66], 0.1, 0.045), 0.02);
  return carve(d, egg(x, y, z, [-0.27, 0.45, -0.02], [0.12, 0.3, 0.26]), 0.08);
};
/** a finger bone from knuckle to knuckle, `l` long; the last one ends in a claw */
const phalanx = (l, last) => (x, y, z) => {
  let d = ball(x, y, z, [0, 0, 0], last ? 0.122 : 0.145);
  if (!last) return melt(melt(d, rod(x, y, z, [0, 0, 0], [0, l * 0.5, 0], 0.115, 0.095), 0.04), rod(x, y, z, [0, l * 0.5, 0], [0, l, 0], 0.095, 0.108), 0.03);
  d = melt(d, rod(x, y, z, [0, 0, 0], [0, l * 0.62, 0], 0.1, 0.075), 0.03);
  return melt(d, rod(x, y, z, [0, l * 0.55, 0.0], [0, l * 0.96, 0], 0.076, 0.028), 0.02);
};
/** the lid: half a dome of old chitin, ridged like a beetle's back, thick at the edge that shuts */
const lid = (up) => (x, y, z) => {
  const q = Math.hypot(x, y, z),
    a = Math.atan2(x, z);
  let d = Math.max(Math.abs(q - 0.695) - 0.05 - 0.012 * S(a * 9), -(up * y) - 0.0, -z - 0.06);
  return melt(d, Math.max(Math.hypot(Math.hypot(x, z) - 0.71, y - up * 0.03) - 0.06, -z - 0.06), 0.03);
};
const old = (x, y, z, n, shut) => lerp([1.14, 1.1, 1.02], [0.34, 0.3, 0.36], 0.9 * smooth(0.1, 0.8, shut));
/** earth on what came up out of the earth */
const buried = (x, y, z, n, shut) => lerp(old(x, y, z, n, shut), [0.4, 0.33, 0.28], 0.75 * smooth(0.9, 0.1, y + 0.12 * S(x * 13 + z * 9)));
const rock = (x, y, z, n, shut) => times([1.05, 1.02, 1.0], (1 - 0.55 * smooth(0.1, 0.8, shut)) * (0.8 + 0.3 * smooth(-0.2, 0.25, y)));

export function gatewarden(tex) {
  return makeCreature(
    tex,
    (R) => {
      const N = R.light ? 3 : 7;
      R.joint('all', null, [0, 0, 0]);
      R.J.all.scale.setScalar(1.225);
      for (const [n, s] of both('A', 'B')) {
        const f = 'fore' + n,
          h = 'hand' + n,
          b = 'base' + n;
        R.joint(b, 'all', [s * 1.06, 0, 0]);
        // broken ground: paving thrown up round the hole it came out of, the nearer slabs leaning on the arm
        for (const [i, [x, z, w, hh, q, tilt]] of [
          [0.62, 0.42, 0.46, 0.17, 0.5, 0.35],
          [-0.42, 0.5, 0.42, 0.15, 2.2, 0.45],
          [-0.36, -0.52, 0.45, 0.18, 3.9, 0.4],
          [0.56, -0.5, 0.42, 0.15, 5.3, 0.5],
          [0.05, 0.72, 0.36, 0.14, 1.2, 0.95],
          [0.12, -0.7, 0.36, 0.14, 4.4, 0.9],
        ].entries())
          flesh(R, b, 'gw-slab' + (i % 3), {
            field: slab([0.46, 0.42, 0.45][i % 3], [0.17, 0.15, 0.18][i % 3], (i % 3) + 1),
            lo: [-0.55, -0.24, -0.55],
            hi: [0.55, 0.24, 0.55],
            grid: 0.1,
            most: 0.21,
            pos: [s * x, hh * 0.5 + 0.28 * tilt * w, z],
            rot: [z > 0 ? -tilt : tilt, q, 0.12 * s],
            wears: i % 2 ? C.stone : C.stoneDk,
            tone: rock,
          });
        flesh(R, b, 'gw-upper' + s, {
          field: upper(s),
          lo: s > 0 ? [-0.62, -0.1, -0.56] : [-1.24, -0.1, -0.56],
          hi: s > 0 ? [1.24, 1.98, 0.5] : [0.62, 1.98, 0.5],
          grid: 0.085,
          most: 0.17,
          wears: C.bone,
          tone: buried,
        });
        R.joint(f, b, [s * 0.66, 1.52, 0]);
        flesh(R, f, 'gw-fore', { field: fore, lo: [-0.56, -0.32, -0.46], hi: [0.56, 3.1, 0.48], grid: 0.08, most: 0.16, wears: C.bone, tone: old });
        // bracelets, a gatekeeper's: broad, riveted, a ring on each for a chain nobody dared fasten
        for (const [y, r] of [
          [1.45, 0.375],
          [2.5, 0.265],
        ]) {
          R.lathe(
            f,
            [
              [r - 0.03, -0.1],
              [r + 0.035, -0.09],
              [r + 0.05, -0.05],
              [r + 0.02, 0],
              [r + 0.05, 0.05],
              [r + 0.035, 0.09],
              [r - 0.03, 0.1],
            ].map(([x, v]) => ({ x, y: v })),
            20,
            C.bronze,
            { pos: [0, y, 0], scale: [1, 1, 0.86] },
          );
          for (let i = 0; i < 8; i++) R.sph(f, 0.03, 6, 4, C.bronzeDk, { pos: [S(i * 0.785) * (r + 0.035), y, K(i * 0.785) * (r + 0.035) * 0.86] });
          R.tor(f, 0.085, 0.02, 5, 14, C.iron, { pos: [0, y - 0.12, (r + 0.06) * 0.88], rot: [0.15, 0, 0] });
        }
        R.joint(h, f, [0, 2.93, 0]);
        flesh(R, h, 'gw-palm' + s, { field: palm(s), lo: [-0.42, -0.3, -0.58], hi: [0.42, 1.14, 0.86], grid: 0.067, most: 0.095, wears: C.bone, tone: old });
        FINGER.forEach((l, k) => {
          R.joint(h + k, h, [0, 0.82, 0.4 - k * 0.27]);
          flesh(R, h + k, 'gw-p' + k, {
            field: phalanx(l, false),
            lo: [-0.18, -0.18, -0.18],
            hi: [0.18, l + 0.14, 0.18],
            grid: 0.057,
            most: 0.075,
            wears: C.bone,
            tone: old,
          });
          R.joint(h + k + 'M', h + k, [0, l, 0]);
          flesh(R, h + k + 'M', 'gw-q' + k, {
            field: phalanx(l, true),
            lo: [-0.15, -0.15, -0.15],
            hi: [0.15, l * 1.05, 0.15],
            grid: 0.05,
            most: 0.056,
            wears: (x, y) => (y > l * 0.66 ? C.stoneDk : C.bone),
            tone: old,
          });
        });
      }
      // THE EYE on its chain
      R.joint('chain', 'all', [0, 5.55, 0.12]);
      for (let i = 0; i < 6; i++)
        R.tor('chain', 0.095, 0.031, 6, 12, C.iron, { pos: [0, -0.08 - i * 0.185, 0], rot: [0.1 * S(i * 3), i % 2 ? PI / 2 : 0.2, 0], scale: [0.78, 1.3, 1] });
      R.joint('eyeG', 'chain', [0, -1.72, 0]);
      flesh(R, 'eyeG', 'gw-eye', {
        // a ball of old stone-coloured jelly; at the back of it what it was torn out by
        field: (x, y, z) => {
          let d = egg(x, y, z, [0, 0, 0], [0.61, 0.61, 0.61]);
          const a = Math.atan2(x, y);
          d = melt(d, rod(x, y, z, [0, 0.4, -0.3], [0, 0.68, -0.1], 0.2, 0.09), 0.12);
          return d - 0.022 * Math.max(0, S(a * 7 + 3 * S(z * 6))) * smooth(0.45, 0.1, z);
        },
        lo: [-0.68, -0.68, -0.7],
        hi: [0.68, 0.8, 0.68],
        grid: 0.066,
        most: 0.105,
        wears: C.stoneDk,
        tone: (x, y, z, n, shut) =>
          lerp(
            old(x, y, z, n, shut),
            [0.75, 0.22, 0.2],
            0.7 * smooth(0.55, 0.95, S(Math.atan2(x, y) * 11 + 4 * S(Math.hypot(x, y) * 9))) * smooth(-0.1, 0.3, z),
          ), // shot with blood
      });
      R.tor('eyeG', 0.645, 0.07, 8, 34, C.bronze, {});
      for (let i = 0; i < 12; i++) R.sph('eyeG', 0.036, 7, 5, C.bronzeDk, { pos: [S(i * 0.5236) * 0.655, K(i * 0.5236) * 0.655, 0.06] });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        R.tube(
          'eyeG',
          soft(
            [
              [S(a) * 0.6, 0.12 + 0.3 * K(a), -0.15 + K(a) * 0.3],
              [S(a) * 0.32, 0.62, K(a) * 0.2 - 0.05],
              [S(a) * 0.05, 0.86, K(a) * 0.05],
              [0, 1.02, 0],
            ],
            N,
          ),
          along([0.045, 0.04, 0.03, 0.02], N),
          5,
          i % 2 ? C.chitin : C.chitinDk,
        ); // it is held by its own strings // prettier-ignore
      }
      R.sph('eyeG', 0.44, 20, 12, 'glow', { pos: [0, 0, 0.35], name: 'iris' });
      R.sph('eyeG', 0.055, 8, 8, C.mouth, { pos: [0, 0, 0.785], scale: [1, 1, 1], name: 'slit' });
      R.J.slit.geometry.scale(0.9, 4.3, 0.7);
      for (const [n, up] of /** @type {any[]} */ ([
        ['lid', 1],
        ['lid2', -1],
      ])) {
        R.joint(n, 'eyeG', [0, 0, 0]);
        flesh(R, n, 'gw-' + n, {
          field: lid(up),
          lo: [-0.82, up > 0 ? -0.08 : -0.82, -0.1],
          hi: [0.82, up > 0 ? 0.82 : 0.08, 0.82],
          grid: 0.064,
          most: 0.085,
          wears: up > 0 ? C.chitin : C.chitinDk,
          tone: (x, y, z, m, shut) => times([1.15, 1.08, 1.05], (1 - 0.6 * shut) * (0.75 + 0.35 * S(Math.atan2(x, z) * 9) ** 2)),
        });
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 2.3; // lashes
        R.tube(
          'lid',
          [
            [S(a) * 0.74, 0.03, K(a) * 0.74],
            [S(a) * 0.88, 0.05, K(a) * 0.88],
            [S(a) * 0.97, 0.15, K(a) * 0.97],
          ],
          [0.028, 0.02, 0.003],
          5,
          C.iron,
        );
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
      for (const [n, s] of both('A', 'B')) {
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
    { sculpted: 'gatewarden', maxLift: 8 },
  );
}
