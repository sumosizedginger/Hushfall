// THE GRAND CANTOR, SCULPTED (2026-12-31; the design is of 2026-12-23): the horn that walks.
/**
 * They needed a voice for a whole country, and made it out of one man. His neck goes up into a horn as wide as a cart wheel, and at the bottom of
 * the horn, looking up out of it, is his face. Seven organ pipes have been driven through his back and the skin has healed round them; under the
 * breastbone hang three bells. He goes on all fours on hands. To strike he rears, the horn lifts, every pipe lights, and he comes down.
 */
import * as THREE from 'three';
import { makeCreature, bellProfile, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { castBell, cloth, flesh, lerp, times, worn } from './flesh.js';
import { along, blade, both, face, flush, paw, soft } from './anatomy.js';
import { FLOOR, level, reachFor } from './grasp.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('grandcantor');

/** what there is of him in front: a keel of a breastbone, shoulders like an ox, and between the ribs nothing you would call a body */
const chest = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.1, -0.1], [0.5, 0.52, 0.95]);
  d = melt(d, rod(x, y, z, [0, 0.72, 0.75], [0, 0.72, -1.0], 0.25, 0.2), 0.16);
  d = melt(d, egg(ax, y, z, [0.52, 0.36, 0.4], [0.42, 0.36, 0.42]), 0.12);
  d = melt(d, rod(ax, y, z, [0.2, 0.75, 0.55], [0.62, 0.5, 0.42], 0.2, 0.22), 0.1);
  d = melt(d, rod(ax, y, z, [0.16, 0.76, 0.0], [0.55, 0.3, -0.35], 0.1, 0.09), 0.12); // the blade of the shoulder
  return d - 0.02 * S(z * 14) * smooth(0.5, 0.2, ax) - 0.03 * Math.max(0, S(z * 21)) * smooth(0.1, 0.02, ax) * smooth(0.8, 0.95, y);
};
const waist = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.42, 0.1], [0, 0.22, -1.3], 0.32, 0.3);
  d = melt(d, egg(x, y, z, [0, 0.14, -0.6], [0.42, 0.34, 0.62]), 0.12);
  return (
    carve(d, egg(x, y, z, [0, -0.3, -0.6], [0.5, 0.26, 0.5]), 0.12) - 0.03 * Math.max(0, S(z * 19)) * smooth(0.12, 0.03, Math.abs(x)) * smooth(0.4, 0.6, y)
  );
};
const rump = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.1, 0], [0.56, 0.45, 0.52]);
  d = melt(d, egg(ax, y, z, [0.45, 0.02, 0.0], [0.32, 0.36, 0.36]), 0.12);
  return melt(d, rod(ax, y, z, [0.12, 0.45, 0.1], [0.36, 0.42, -0.25], 0.09, 0.07), 0.1);
};
/** a limb: `a` long, thick at the top, a great joint at the end, cords under the skin */
const bone = (a, r0, r1, belly) => (x, y, z) => {
  let d = rod(x, y, z, [0, 0.05, 0], [0, -a, 0], r0 * 0.92, r1 * 0.85);
  d = melt(d, egg(x, y, z, [0, -a * 0.32, r0 * 0.25], [r0 * belly, a * 0.3, r0 * belly * 0.9]), 0.1);
  d = melt(d, ball(x, y, z, [0, -a, 0], r1 * 1.2), 0.05);
  d = melt(d, rod(x, y, z, [r0 * 0.5, -a * 0.35, r0 * 0.45], [r1 * 0.4, -a * 0.95, r1 * 0.6], 0.05, 0.035), 0.06);
  return melt(d, rod(x, y, z, [-r0 * 0.55, -a * 0.3, r0 * 0.3], [-r1 * 0.5, -a * 0.95, r1 * 0.4], 0.05, 0.035), 0.06);
};
const neck = (x, y, z) => {
  const a = Math.atan2(x, z);
  let d = rod(x, y, z, [0, -0.72, -0.28], [0, 0.0, 0.0], 0.4, 0.31);
  d = melt(d, rod(x, y, z, [0, 0, 0], [0, 0.95, 0], 0.31, 0.27), 0.12);
  for (const s of [-1, 1]) d = melt(d, rod(x, y, z, [s * 0.24, -0.5, 0.12], [s * 0.24, 0.75, 0.08], 0.075, 0.05), 0.06);
  return d - 0.016 * Math.max(0, S(a * 7 + S(y * 4) * 1.5)) * smooth(-0.2, 0.1, y) - 0.012 * S(y * 34) * smooth(0.0, 0.12, z);
};
const FACE = face({ s: 2.05, wide: 1.05, brow: 1.2, nose: 0.9, cheek: 1.1, hollow: 1.3, mouth: 2.0, ears: 0, eye: [0.036, 0.004, 0.02] });
/** weathered like a horse's: pale on the bones, purple between them */
const hide = (x, y, z, n, shut) => lerp([1.14, 1.07, 1.02], [0.38, 0.26, 0.34], 0.9 * smooth(0.1, 0.8, shut));
const raw = (x, y, z, n, shut) => lerp([1.15, 1.0, 1.0], [0.35, 0.16, 0.2], 0.9 * smooth(0.1, 0.8, shut));
const PIPES = [0.8, 1.25, 1.65, 1.8, 1.5, 1.1, 0.7];

export function grandcantor(tex) {
  return makeCreature(
    tex,
    (R) => {
      const N = R.light ? 4 : 9;
      R.joint('body', null, [0, 2.75, 0]);
      R.joint('chest', 'body', [0, 0, 0.55]);
      flesh(R, 'chest', 'gc-chest', { field: chest, lo: [-1.02, -0.55, -1.3], hi: [1.02, 1.08, 1.15], grid: 0.1, most: 0.115, wears: C.flesh, tone: raw });
      R.tube(
        'chest',
        soft(
          [
            [0, 0.72, 0.8],
            [0, 0.35, 1.0],
            [0, -0.35, 1.02],
            [0, -0.78, 0.62],
            [0, -0.82, -0.3],
          ],
          N,
        ),
        along([0.13, 0.12, 0.12, 0.1, 0.05], N),
        8,
        C.bone,
      ); // the breastbone // prettier-ignore
      // the cage of him: ribs you could put an arm between, each one its own bone
      for (let i = 0; i < 6; i++) {
        const z = 0.72 - i * 0.27,
          r = 0.84 - 0.045 * Math.abs(i - 2);
        for (const s of [-1, 1]) {
          const arc = [0.15, 0.6, 1.1, 1.6, 2.1, 2.6, 3.0].map((a, j) => [
            s * S(a) * r * 0.95,
            K(a) * r * 0.98,
            z + 0.16 * K(a) * -1 - 0.03 * j * (i % 2) + 0.02 * S(i * 3 + s),
          ]);
          R.tube('chest', soft(arc, N), along([0.09, 0.075, 0.062, 0.06, 0.066, 0.055, 0.035], N), 7, C.bone);
        }
      }
      flesh(R, 'body', 'gc-waist', { field: waist, lo: [-0.5, -0.2, -1.65], hi: [0.5, 0.82, 0.48], grid: 0.095, most: 0.115, wears: C.flesh, tone: raw });
      R.joint('rump', 'body', [0, 0, -1.2]);
      flesh(R, 'rump', 'gc-rump', { field: rump, lo: [-0.84, -0.42, -0.58], hi: [0.84, 0.62, 0.58], grid: 0.095, most: 0.17, wears: C.skin, tone: hide });
      for (let i = 0; i < 9; i++)
        cloth(R, 'rump', 'gc-rag' + (i % 3), {
          ...blade({ len: 1.0 + 0.22 * (i % 3), w: 0.17, bend: 0.14, torn: 0.18, cup: 0.6, blunt: 0.8, seed: i % 3 }),
          pos: [(i - 4) * 0.15, 0.2 - 0.02 * (i - 4) ** 2, -0.44 + 0.02 * (i - 4) ** 2],
          rot: [0.05, PI + (i - 4) * 0.22, 0],
          wears: i % 2 ? C.chitinDk : C.chitin,
          tone: (u, v) => times([1.05, 1, 1], 0.5 + 0.6 * v),
        }); // what is left of the vestment // prettier-ignore
      // arms for forelegs, legs folded behind; hands on all four
      const limb = (n, top, at, s, a, bl, r0, r1, r2, h) => {
        const key = 'gc-' + n[3],
          M = n + 'M',
          H = n + 'H',
          w = r0 * 1.35;
        R.joint(n, top, at);
        R.joint(M, n, [0, -a, 0]);
        R.joint(H, M, [0, -bl, 0]);
        flesh(R, n, key + 'up', {
          field: bone(a, r0, r1, 1.05),
          lo: [-w, -a - r1 * 1.4, -w],
          hi: [w, r0 * 1.2, w + 0.05],
          grid: 0.09,
          most: 0.13,
          wears: C.skin,
          tone: hide,
        });
        flesh(R, M, key + 'lo', {
          field: bone(bl, r1 * 1.05, r2, 1.15),
          lo: [-w, -bl - r2 * 1.4, -w],
          hi: [w, r1 * 1.3, w],
          grid: 0.078,
          most: 0.1,
          wears: C.leg,
          tone: hide,
        });
        for (const y of [0.62, 0.7]) R.tor(M, r1 * 1.02, 0.042, 6, 18, C.bronzeDk, { pos: [0, -bl * y, 0.02], rot: [PI / 2 + 0.08 * s, 0, 0] });
        flesh(R, H, key + 'hand' + s, {
          field: paw({ s: 1.62 * h, n: 4, spread: 0.36, long: 0.3, thumb: -s, claw: 0.45, fat: 1.12 }),
          lo: [-0.58 * h, -0.09 * h, -0.17 * h],
          hi: [0.58 * h, 0.36 * h, 0.9 * h],
          grid: 0.066,
          most: 0.07,
          pos: [0, -0.035, 0],
          wears: C.skin,
          tone: hide,
        });
      };
      for (const [n, s] of both('legFA', 'legFB')) limb(n, 'chest', [s * 0.74, 0.1, 0.35], s, 1.35, 1.5, 0.27, 0.2, 0.15, 1.15);
      for (const [n, s] of both('legBA', 'legBB')) limb(n, 'rump', [s * 0.5, 0, 0], s, 1.45, 1.55, 0.28, 0.19, 0.13, 0.9);
      // the pipes: seven, through the spine, each with a foot, a mouth and a lip as a real one has
      PIPES.forEach((h, i) => {
        const n = 'pipe' + i,
          cell = i % 2 ? C.bone : C.bronze;
        R.joint(n, 'body', [(i % 2 ? 0.1 : -0.1) * 1.2, i < 4 ? 0.72 : 0.5, 0.55 - i * 0.34], [-0.12 - 0.09 * i, 0, i % 2 ? -0.1 : 0.1]);
        R.prim(
          n,
          worn(
            [
              [0.05, -0.12],
              [0.075, 0.05],
              [0.115, 0.2],
              [0.122, 0.22],
              [0.12, 0.32],
              [0.124, h * 0.6],
              [0.128, h - 0.12],
              [0.155, h - 0.1],
              [0.16, h - 0.04],
              [0.15, h],
              [0.115, h],
              [0.11, h - 0.12],
            ].map(([x, y]) => new THREE.Vector2(x, y)),
            R.light ? 7 : 14,
            { dent: 0.007 },
          ),
          cell,
        );
        R.tube(n, [[-0.075, 0.25, 0.1], [0, 0.235, 0.125], [0.075, 0.25, 0.1]], 0.02, 5, C.bronzeDk); // prettier-ignore
        R.sph(n, 0.07, 8, 5, C.mouth, { pos: [0, 0.31, 0.085], scale: [1, 0.85, 0.6] });
        R.tube(n, soft([[-0.085, 0.3, 0.09], [-0.06, 0.38, 0.105], [0, 0.43, 0.118], [0.06, 0.38, 0.105], [0.085, 0.3, 0.09]], N - 3), 0.014, 5, C.bronzeDk); // prettier-ignore
        flesh(R, n, 'gc-scar' + (i % 2), {
          field: (x, y, z) => Math.hypot(Math.hypot(x, z) - 0.135, y * 0.8) - 0.055 - 0.016 * S(Math.atan2(x, z) * 6 + i),
          lo: [-0.23, -0.1, -0.23],
          hi: [0.23, 0.1, 0.23],
          grid: 0.056,
          most: 0.07,
          wears: C.flesh,
          tone: raw,
        }); // the skin has healed round it // prettier-ignore
        R.sph(n, 0.1, 9, 5, 'glow', { pos: [0, h - 0.02, 0], name: 'pm' + i });
      });
      R.J.npipes = PIPES.length;
      // THE HORN: the neck goes up into it, a petalled flare, raw inside
      R.joint('horn', 'chest', [0, 0.84, 0.68]);
      flesh(R, 'horn', 'gc-neck', { field: neck, lo: [-0.46, -1.1, -0.72], hi: [0.46, 1.2, 0.46], grid: 0.08, most: 0.14, wears: C.skin, tone: hide });
      for (const y of [0.35, 0.44, 0.62]) R.tor('horn', 0.325, 0.045, 6, 20, C.bronzeDk, { pos: [0, y, 0], rot: [PI / 2 + 0.05, 0, 0] });
      const flare = (k, dy) => bellProfile(1.35, 0.27, 1.38, 2.3, R.light ? 6 : 12).map((q) => new THREE.Vector2(q.x * k, 0.85 + dy + (1.35 - q.y)));
      const seg = R.light ? 16 : 32;
      R.J.flare = R.pleat('horn', flare(1, 0), seg, 8, 0.05, C.horn, { hem: 0 });
      R.pleat('horn', flare(0.95, 0.02), seg, 8, 0.05, C.hornIn, { hem: 0, inside: true });
      for (let i = 0; i < 8; i++) {
        // each petal has a rib of bronze, curled over at the end, and is stitched to the next
        const a = (i / 8) * PI * 2 + PI / 16,
          at = (q, y, b = a) => [S(b) * q, y, K(b) * q];
        R.tube(
          'horn',
          soft([at(0.31, 0.9), at(0.5, 1.45), at(0.97, 1.95), at(1.3, 2.14), at(1.38, 2.09), at(1.34, 2.0)], N),
          along([0.045, 0.04, 0.036, 0.045, 0.035, 0.01], N),
          6,
          C.bronzeDk,
        );
        for (let j = 0; j < (R.light ? 0 : 4); j++) R.sph('horn', 0.036, 7, 5, C.bronze, { pos: at([0.41, 0.6, 0.86, 1.16][j], [1.2, 1.58, 1.88, 2.09][j]) });
      }
      // and the man, at the bottom of it, looking up out of it
      R.joint('face', 'horn', [0, 1.12, 0]);
      flesh(R, 'face', 'gc-face', {
        field: FACE.field,
        lo: [-0.21, -0.32, -0.26],
        hi: [0.21, 0.3, 0.27],
        grid: 0.0275,
        most: 0.045,
        pos: [0, 0.02, 0],
        rot: [-PI / 2, 0, 0],
        wears: C.bone,
        tone: (x, y, z, n, shut) => hide(x, y, z, n, shut).map((v, i) => v * flush(FACE)(x, y, z)[i]),
      });
      for (const s of [-1, 1]) R.sph('face', 0.036, 9, 6, 'glow', { pos: [s * FACE.eye[0], 0.02 + FACE.eye[2] - 0.004, -FACE.eye[1]] });
      R.sph('face', 0.052, 9, 6, 'glow', { pos: [0, 0.14, -FACE.mouth[1]], name: 'plug' });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + 0.3; // he has grown to the bottom of it
        R.tube(
          'horn',
          soft(
            [
              [S(a) * 0.12, 1.08, K(a) * 0.14],
              [S(a) * 0.24, 1.17, K(a) * 0.26],
              [S(a) * 0.36, 1.33, K(a) * 0.38],
            ],
            N - 4,
          ),
          along([0.05, 0.036, 0.016], N - 4),
          5,
          C.flesh,
        );
      }
      // three bells under the breastbone
      for (let i = 0; i < 3; i++) {
        const n = 'bb' + i;
        R.joint(n, 'chest', [(i - 1) * 0.36, -0.82 + 0.06 * Math.abs(i - 1), 0.1]);
        R.prim(n, worn(castBell(0.42, 0.19, {}).slice().reverse(), R.light ? 9 : 16, { dent: 0.006 }), C.bronze, { pos: [0, -0.46, 0] });
        R.cyl(n, 0.165, 0.165, 0.02, 12, C.mouth, { pos: [0, -0.43, 0] });
        R.sph(n, 0.05, 8, 6, C.iron, { pos: [0, -0.48, 0] });
        R.tor(n, 0.045, 0.016, 5, 10, C.iron, { pos: [0, 0.0, 0] });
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
      J.body.position.y = 2.75 - 0.07 * Math.abs(S(ph)) * w + 0.03 * br + 0.16 * rear * (1 - slam) - 0.2 * slam - 2.2 * d;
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
      J.horn.rotation.x = 0.74 + 0.04 * br - 0.5 * rear * (1 - slam) + 0.6 * slam + 0.75 * d;
      J.horn.rotation.z = 0.05 * S(t * 0.7) + 0.35 * d;
      J.face.rotation.set(0.06 * S(t * 0.9), 0.1 * S(t * 0.6), 0);
      J.plug.scale.setScalar(d > 0.1 ? 0.001 : 0.8 + 0.3 * S(t * 3.3) + 2.4 * rear);
      R.ring(J.hornEchoes, d > 0 ? 0 : rear);
      for (let i = 0; i < J.npipes; i++)
        J['pm' + i].scale.setScalar(d > 0.1 ? 0.001 : 0.5 + 0.3 * (0.5 + 0.5 * S(t * 1.8 + i)) + 1.0 * rear * (0.5 + 0.5 * S(t * 9 - i)));
      for (let i = 0; i < 3; i++) J['bb' + i].rotation.set(0.1 * S(t * 1.5 + i) + 1.7 * d, 0, S(t * 1.7 + i * 2) * 0.12 * (1 - d) + 0.3 * S(ph + i) * w);
    },
    { sculpted: 'grandcantor', maxLift: 6 },
  );
}
