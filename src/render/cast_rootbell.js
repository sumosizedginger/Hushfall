// THE ROOT BELL, SCULPTED (2026-12-31; the design is of 2026-12-23): the bell the choir grew out of.
/**
 * A church bell, taller than a house door and split from lip to shoulder in four, and it did not fall apart because something had already grown in
 * it. The root holds the staves together; the root has made a mouth of the arch in front; the root has let down four legs. Inside, where the clapper
 * was, hangs a heart. It walks. It hangs from its chain when it wants to. The staves breathe, and in its last note they open.
 */
import * as THREE from 'three';
import { makeCreature, churchBell, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { egg, melt, smooth } from './figurekit.js';
import { flesh, lerp, times } from './flesh.js';
import { along, soft } from './anatomy.js';
import { METRES } from './tiles.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k,
  UP = new THREE.Vector3(0, 1, 0),
  TMP = new THREE.Vector3(),
  C = cellsOf('rootbell'),
  H = 2.95,
  RL = 1.5,
  Y0 = 1.48,
  N = 4,
  AT = [1.42, 2.57, -2.57, -1.42]; // where each stave stands: none at the front
/** half the arch it opens in front of itself, at height f (0 lip, 1 shoulder) */
const arch = (f) => (f < 0.74 ? 0.85 * Math.sqrt(1 - (f / 0.74) ** 2) : 0),
  hang = [0.12, 0.42, 0.42, 0.12],
  prof = churchBell(H, RL, { crown: 0.42, waist: 0.62 }).reverse(); // lip first
/** the bell's radius at height y above its lip */
const rad = (y) => {
  for (let j = 1; j < prof.length; j++)
    if (y <= prof[j].y) return mix(prof[j - 1].x, prof[j].x, clamp01((y - prof[j - 1].y) / Math.max(1e-6, prof[j].y - prof[j - 1].y)));
  return prof[prof.length - 1].x;
};
/** the mouldings a founder turns on a bell: a soundbow, three wires over it, an inscription band, two at the shoulder */
const wire = (f) => 0.05 * smooth(0.1, 0.03, f) + 0.026 * [0.17, 0.2, 0.68, 0.8, 0.835].reduce((m, c) => Math.max(m, smooth(0.013, 0.004, Math.abs(f - c))), 0);
/** one stave: a fifth of the bell with torn edges and its own thickness; `inside` = its raw side */
const stave = (k, inside, rows, seg) => {
  const pos = [],
    uv = [],
    col = [],
    idx = [],
    top = prof[prof.length - 1].y;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= seg; i++) {
      const u = i / seg,
        f = (j / rows) ** (rows > 30 ? 1.46 : 1), // (most of the work is at the lip)
        rim = i === 0 || i === seg,
        open = 0.15 * (1 - f) ** 0.8, // the crack is widest at the lip
        lo = k === 0 ? arch(f) - AT[0] : -0.573 + open,
        hi = k === 3 ? -arch(f) - AT[3] : 0.573 - open,
        jag = (rim ? 0.045 : 0.018 * (1 - 2 * Math.abs(u - 0.5))) * (S(f * 23 + k * 1.7 + i) + 0.6 * S(f * 61 + k * 5)),
        a = mix(lo, hi, u) + jag,
        A = a + AT[k],
        y0 = f * top,
        // beaten and bent: long dents, and the torn edge curled a little outward
        r =
          (rad(y0) + wire(f)) * (inside ? 0.93 + (rim ? 0.03 : 0) : 1) +
          0.022 * S(A * 5 + f * 9) * S(f * 13 + A * 2) +
          0.05 * smooth(0.12, 0, Math.min(u, 1 - u)) * (1 - f) * (inside ? 0.6 : 1),
        chip = j === 0 ? 0.12 * Math.max(0, S(k * 2.1 + i * 1.9) * S(i * 0.83)) : 0,
        y = y0 + chip - hang[k] * (1 - f) ** 2,
        letters = !inside && f > 0.705 && f < 0.775 ? 0.55 + 0.45 * smooth(-0.2, 0.3, S(A * 46) + 0.7 * S(A * 17 + 1)) : 1, // a line of writing, worn past reading
        weep = 0.6 * smooth(0.35, 0.9, S(A * 9 + 1.7 * S(f * 6)) * smooth(0.95, 0.4, f)),
        c = inside
          ? times([0.75, 0.62, 0.6], 0.6 + 0.4 * f)
          : times(lerp([1.12, 1.06, 1.0], [0.55, 0.85, 0.72], weep), letters * (0.72 + 0.35 * smooth(0, 0.3, f)));
      pos.push(S(a) * r, y, K(a) * r);
      uv.push((a * 1.05) / METRES, y0 / METRES);
      col.push(...(rim ? times(c, 0.6) : c));
    }
  for (let j = 0; j < rows; j++)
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
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData.repeats = true;
  return g;
};
/** the heart: two chambers, a great vessel over the top of it, veins standing on it, and it glows through */
const heart = (x, y, z) => {
  let d = egg(x, y, z, [-0.12, 0.08, 0.08], [0.48, 0.62, 0.5]);
  d = melt(d, egg(x, y, z, [0.24, 0.18, 0.16], [0.4, 0.48, 0.44]), 0.07);
  d = melt(d, egg(x, y, z, [0.02, -0.42, 0.14], [0.3, 0.38, 0.32]), 0.12);
  return d - 0.03 * Math.max(0, S(Math.atan2(x, z) * 5 + 2.5 * S(y * 5)) - 0.4);
};
/** where each leg leaves the bell, the way it goes, how thick
 * @type {[number[], number[][], number[]][]} */
const LEGS = [
  [[-0.75, 2.75, 0.75], [[-1.0, 2.4, 1.2], [-1.35, 2.05, 1.6], [-1.42, 0.95, 1.75], [-1.2, 0.02, 1.5]], [0.14, 0.2, 0.25, 0.17, 0.05]],
  [[0.75, 2.75, 0.75], [[1.05, 2.45, 1.15], [1.4, 2.15, 1.5], [1.55, 1.05, 1.7], [1.45, 0.02, 1.45]], [0.14, 0.2, 0.25, 0.17, 0.05]],
  [[-0.7, 2.6, -0.8], [[-1.0, 1.7, -1.05], [-0.95, 0.85, -1.2], [-0.8, 0.22, -1.45], [-0.6, 0.05, -2.0]], [0.14, 0.2, 0.24, 0.16, 0.03]],
  [[0.7, 2.6, -0.8], [[1.0, 1.7, -1.05], [1.0, 0.8, -1.15], [0.9, 0.2, -1.4], [0.95, 0.05, -1.9]], [0.14, 0.2, 0.24, 0.16, 0.03]],
]; // prettier-ignore

export function rootbell(tex) {
  return makeCreature(
    tex,
    (R) => {
      const M = R.light ? 8 : 12,
        L = 7;
      R.joint('swing', null, [0, 2.15, 0]);
      R.joint('stance', null, [0, 2.15, 0]);
      R.joint('bell', 'swing', [0, -2.15, 0]);
      R.joint('cage', 'bell', [0, Y0, 0]);
      for (let k = 0; k < N; k++) {
        R.joint('turn' + k, 'cage', [0, 0, 0], [0, AT[k], 0]);
        R.joint('st' + k, 'turn' + k, [0, H * 0.93, 0.34]); // each stave hinges at the shoulder
        const at = [0, -H * 0.93, -0.34],
          [rows, seg] = R.light ? [20, 8] : [44, 13];
        R.prim('st' + k, stave(k, false, rows, seg), k === 1 ? C.verd : C.bronze, { pos: at });
        R.prim('st' + k, stave(k, true, R.light ? 14 : 18, R.light ? 4 : 6), C.crack, { pos: at });
        // the root goes in at one crack and out at the next, and that is all that holds it
        for (const [y, q, w] of [
          [0.5, 0.9, 0.075],
          [1.35, -0.7, 0.06],
          [2.05, 0.6, 0.055],
        ]) {
          const e = Array.from({ length: 6 }, (_, i) => {
            const g = mix(k === 0 ? -0.35 : -0.6, k === 3 ? 0.35 : 0.6, i / 5),
              yy = y - hang[k] * (1 - y / H) ** 2 + 0.16 * q * S(i * 1.3 + k * 2),
              r = rad(yy) + (i % 5 ? 0.045 : -0.06);
            return [S(g) * r, yy - H * 0.93, K(g) * r - 0.34];
          });
          R.tube('st' + k, soft(e, M), along([w * 0.4, w, w * 0.8, w * 1.1, w * 0.8, w * 0.4], M), 6, (k + (q > 0 ? 1 : 0)) % 2 ? C.root : C.rootDk);
        }
      }
      // the mouth: root grown thick round the arch, plaited, and what is left of the bronze hanging in it like teeth
      for (const s of [-1, 1])
        for (const [g0, r0, w, c, tw] of [
          [0.03, 0.03, 0.14, C.rootDk, 0],
          [0.1, 0.07, 0.07, C.root, 1.5],
          [0.02, 0.12, 0.055, C.root, 4],
        ]) {
          const way = [0, 0.12, 0.25, 0.38, 0.5, 0.6, 0.68, 0.735].map((f, i) => {
            const g = s * (arch(f) + g0 + (tw ? 0.05 * S(i * 1.4 + tw) : 0)),
              r = rad(f * H) + r0 + (tw ? 0.05 * K(i * 1.4 + tw) : 0);
            return [S(g) * r, f * H, K(g) * r];
          });
          R.tube('cage', soft(way, M + 2), along([w * 1.2, w * 1.05, w, w, w * 0.95, w * 0.9, w * 0.85, w * 0.8], M + 2), tw ? 6 : 9, c);
        }
      for (const [i, [f, s, l]] of [
        [0.7, -0.5, 0.5],
        [0.72, 0.12, 0.72],
        [0.68, 0.72, 0.42],
        [0.55, -1, 0.36],
        [0.5, 1, 0.34],
        [0.71, -0.2, 0.36],
        [0.62, 0.95, 0.3],
      ].entries()) {
        const g = s * arch(f),
          [x, z] = [S(g) * rad(f * H), K(g) * rad(f * H)];
        R.tube(
          'cage',
          [
            [x, f * H + 0.06, z],
            [x * 0.99, f * H - l * 0.45, z * 1.02 + 0.03],
            [x * 0.95 + 0.03 * S(i * 4), f * H - l * 0.92, z * 0.98],
          ],
          [0.115, 0.085, 0.006],
          5,
          i % 3 ? C.bronze : C.bronzeDk,
        );
      }
      // four roots, as thick as a man, and it walks on them: two braced in front, two dragged behind
      for (const [i, [at, pts, rr]] of LEGS.entries()) {
        const leg = 'leg' + i,
          line = [at, ...pts].map((q) => q.map((v, j) => v - at[j]));
        R.joint(leg, 'stance', [at[0], at[1] - 2.15, at[2]]);
        R.tube(leg, soft(line, L), along(rr.map((v) => v * 0.88), L), 8, i % 2 ? C.root : C.rootDk); // prettier-ignore
        for (let j = 0; j < 2; j++) {
          // smaller ones wound about it
          const w = soft(line, L).map((q, n) => {
            const a = n * 0.85 + j * PI + i,
              r = along(rr, L)[n] * 0.86;
            return [q[0] + S(a) * r, q[1] + (i < 2 ? 0.35 : 0.6) * r * K(a * 1.0), q[2] + K(a) * r];
          });
          R.tube(
            leg,
            w,
            along(
              [0.03, 0.1, 0.11, 0.075, 0.02].map((v) => v * (1 - 0.13 * j)),
              L,
            ),
            5,
            (i + j) % 2 ? C.rootDk : C.root,
          );
        }
        const end = line[line.length - 1];
        for (let j = 0; j < 3; j++) {
          // and feels its way with the ends
          const a = (i < 2 ? 0 : PI) + (j - 1) * 0.85,
            l = 0.42 - 0.05 * Math.abs(j - 1);
          R.tube(
            leg,
            soft(
              [
                [end[0], end[1] + 0.12, end[2]],
                [end[0] + S(a) * l * 0.5, end[1] + 0.07, end[2] + K(a) * l * 0.5],
                [end[0] + S(a + 0.2) * l, end[1] + 0.012, end[2] + K(a + 0.2) * l],
              ],
              4,
            ),
            along([0.075, 0.05, 0.01], 4),
            5,
            j % 2 ? C.root : C.rootDk,
          );
        }
      }
      // the crown it hangs by, choked in root
      R.lathe(
        'cage',
        [
          [0.66, -0.12],
          [0.6, -0.02],
          [0.5, 0.04],
          [0.38, 0.1],
          [0.36, 0.14],
        ].map(([x, y]) => ({ x, y })),
        20,
        C.bronzeDk,
        { pos: [0, H + 0.0, 0] },
      );
      for (let i = 0; i < 3; i++) R.tor('cage', 0.19, 0.055, 7, 14, C.bronzeDk, { pos: [0, H + 0.04, 0], rot: [0, i * 1.047, 0], scale: [1, 1.05, 1] });
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.2,
          q = 1 + 0.25 * S(i * 3);
        R.tube(
          'cage',
          soft(
            [
              [S(a + 2) * 0.12, H + 0.2, K(a + 2) * 0.12],
              [S(a + 0.8) * 0.36, H + 0.12, K(a + 0.8) * 0.36],
              [S(a) * 0.66 * q, H - 0.05, K(a) * 0.66 * q],
              [S(a - 0.3) * 0.95, H - 0.42 * q, K(a - 0.3) * 0.95],
            ],
            M - 3,
          ),
          along([0.05, 0.085, 0.07, 0.014], M - 3),
          6,
          i % 2 ? C.root : C.rootDk,
        );
      }
      // the heart, and the vessels it is hung by
      R.joint('heart', 'cage', [0, 1.05, 0]);
      flesh(R, 'heart', 'rb-heart', {
        field: heart,
        lo: [-0.68, -0.88, -0.55],
        hi: [0.72, 0.78, 0.72],
        grid: 0.074,
        most: 0.115,
        wears: C.heart,
        tone: (x, y, z, n, shut) => lerp([1.35, 1.15, 1.0], [0.35, 0.08, 0.1], 0.9 * smooth(0.08, 0.7, shut)),
      });
      for (const q of [
        [-0.2, 0.05, 0.52, 0.23],
        [0.28, 0.26, 0.53, 0.17],
        [0.04, -0.38, 0.42, 0.15],
        [-0.42, 0.3, 0.26, 0.13],
        [0.52, 0.02, 0.34, 0.12],
      ])
        R.sph('heart', q[3], 11, 8, 'amber', { pos: q.slice(0, 3), scale: [1, 1.35, 0.42] });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + 0.5;
        R.tube(
          'heart',
          soft(
            [
              [S(a) * 0.1, 0.95, K(a) * 0.1],
              [S(a) * 0.24, 0.66, 0.1 + K(a) * 0.24],
              [S(a) * 0.52, 0.2, 0.12 + K(a) * 0.5],
              [S(a + 0.5) * 0.38, -0.42, 0.14 + K(a + 0.5) * 0.36],
            ],
            M - 3,
          ),
          along([0.075, 0.07, 0.045, 0.014], M - 3),
          6,
          i % 2 ? C.heart : C.rootDk,
        );
      }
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
      J.swing.rotation.x = 0.33 * (1 - d) * (1 - up) - 0.5 * charge + 0.03 * w * S(ph * 2);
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
      J.cage.position.y = 1.48 - 0.88 * d - 0.28 * up; // (upright it is the taller for it)
    },
    {
      sculpted: 'rootbell',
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
