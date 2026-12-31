// THE GILL, SCULPTED (2026-12-31; the design is of 2026-12-23 and did not change): a pair of lungs that learned to fly.
/**
 * Somebody's back opened and what was in it got out: the backbone, the ribs on either side beating like a moth's wings with the skin still between
 * them, two wet lungs, and the windpipe bent forward to look at you. Before it spits it breathes IN (the lungs double, light inside them), and the
 * windpipe snaps down with the shot.
 */
import * as THREE from 'three';
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { cloth, flesh, lerp } from './flesh.js';
import { along, soft, both } from './anatomy.js';

const S = Math.sin,
  K = Math.cos,
  PI = Math.PI,
  C = cellsOf('gill'),
  HOVER = 1.2,
  V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));

// ------------------------------------------------------------------------------------------------------------------------------------- the back
const SPINE = [
  [0, 0.32, -0.13],
  [0, 0.22, -0.19],
  [0, 0.1, -0.205],
  [0, -0.03, -0.195],
  [0, -0.15, -0.165],
  [0, -0.26, -0.12],
  [0, -0.36, -0.065],
  [0, -0.44, -0.01],
  [0, -0.51, 0.045],
];
const backbone = (x, y, z) => {
  let d = 9;
  SPINE.forEach((p, i) => {
    const k = 1 - i * 0.075,
      ax = Math.abs(x);
    d = Math.min(d, egg(x, y, z, p, [0.05 * k, 0.041 * k, 0.045 * k])); // a drum
    if (i < 7) {
      d = melt(d, rod(x, y, z, p, [0, p[1] - 0.05 * k, p[2] - 0.13 * k], 0.023 * k, 0.017), 0.02); // its thorn
      d = melt(d, rod(ax, y, z, p, [0.085 * k, p[1] + 0.012, p[2] - 0.03], 0.02 * k, 0.013), 0.018); // and its two arms
    }
    if (i) d = melt(d, rod(x, y, z, SPINE[i - 1], p, 0.028 * k, i > 6 ? 0.027 : 0.026 * k), 0.012);
  });
  return melt(d, ball(x, y, z, [0, -0.52, 0.05], 0.024), 0.01);
};

// ------------------------------------------------------------------------------------------------------------------------------------- the lungs
/** narrow at the top, broad and cut slantwise at the foot, a cleft across each */
const lung = (s) => (x, y, z) => {
  const X = x * s;
  let d = egg(X, y, z, [-0.012, -0.02, 0], [0.152, 0.27, 0.175]);
  d = melt(d, egg(X, y, z, [-0.03, 0.2, 0.0], [0.082, 0.115, 0.09]), 0.07);
  d = carve(d, y + 0.2 - 0.32 * X - 0.12 * z, 0.03); // the foot
  const cleft = Math.abs(y - 0.02 - 0.75 * z + 0.2 * X);
  d += 0.05 * smooth(0.036, 0.004, cleft);
  d += 0.0065 * S(X * 63 + 2 * S(y * 21)) * S(y * 57 + 1.7 * S(z * 26)) * S(z * 61 + S(X * 30)); // like a sponge
  return carve(d, egg(X, y, z, [-0.16, 0.03, 0.03], [0.07, 0.1, 0.08]), 0.03); // where the heart lies against it
};
const VEIN = (x, y, z) => {
  const a = Math.atan2(z, x),
    up = y + 0.25;
  return smooth(0.13, 0.02, Math.abs(S(a * 2.5 + 1.1 * S(up * 9) + up * 5))) * smooth(-0.27, -0.12, y);
};
const heart = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.0, 0], [0.076, 0.098, 0.07]);
  d = melt(d, egg(x, y, z, [0.02, -0.05, 0.01], [0.045, 0.06, 0.045]), 0.04);
  d += 0.011 * smooth(0.012, 0.002, Math.abs(x + 0.3 * y - 0.012)) * smooth(0, 0.03, z);
  d = melt(d, rod(x, y, z, [0.01, 0.07, 0], [0.035, 0.15, -0.02], 0.026, 0.022), 0.02);
  return melt(d, rod(x, y, z, [-0.02, 0.06, 0.01], [-0.06, 0.135, -0.01], 0.021, 0.017), 0.02);
};

// ---------------------------------------------------------------------------------------------------------------------------------- the windpipe
/** what it looks at you with: the end of a throat turned out like a flower, lips on it */
const horn = (x, y, z) => {
  const a = Math.atan2(x, y),
    t = (z + 0.05) / 0.17,
    r = 0.052 + 0.075 * Math.max(0, t) ** 1.8 + 0.009 * S(a * 6) * Math.max(0, t),
    rim = Math.abs(Math.hypot(x, y) - r) - 0.02;
  const d = Math.max(rim, -0.06 - z, z - 0.125 - 0.012 * S(a * 6 + 0.8));
  return melt(d, Math.hypot(Math.hypot(x, y) - r, z - 0.118 - 0.012 * S(a * 6 + 0.8)) - 0.0195, 0.015);
};
const RIBS = [[0.26, 0.68, 0.24], [0.12, 0.94, 0.08], [-0.04, 0.88, -0.05], [-0.2, 0.62, -0.28]].map(([y, l, tip]) =>
  [
    [0, y * 0.6, 0],
    [0.4 * l, y * 0.8 + 0.07, -0.02],
    [0.66 * l, (y * 1.2 + tip * 0.8) * 0.5 + 0.08, 0.03],
    [0.85 * l, (y * 0.7 + tip * 1.3) * 0.5 + 0.05, 0.13],
    [l, tip, 0.26],
  ].map((p) => new THREE.Vector3(...p)),
); // prettier-ignore
const CURVES = RIBS.map((r) => new THREE.CatmullRomCurve3(r));
/** the skin between two of them: it sags, and it has torn back from the tips in bights */
const web = (s) => ({
  at: (u, v) => {
    const q = Math.min(2.9999, (1 - u) * 3),
      i = Math.floor(q),
      f = q - i,
      sag = 4 * f * (1 - f),
      far = 0.1 + v * (0.83 - 0.24 * sag - 0.03 * S(q * 9)),
      a = CURVES[i].getPoint(far),
      b = CURVES[i + 1].getPoint(far);
    return [s * (a.x + (b.x - a.x) * f), a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f - 0.045 * sag * v];
  },
  nu: 18,
  nv: 14,
  thick: 0.006,
});
const TORN = [[0.52, 0.12, 0.035], [0.62, -0.03, 0.045], [0.38, 0.19, 0.024], [0.45, -0.1, 0.028]]; // prettier-ignore
const lace = (x, y) => TORN.some(([a, b, r]) => Math.hypot(Math.abs(x) - a, (y - b) * 1.3) < r);

const nerve = (q, l) => [
  [q * 0.02, 0.05, 0],
  [0.03 - q * 0.05, -0.1 * l, 0.02],
  [-0.02, -0.18 * l, q * 0.03],
  [0.03 - 0.07 * q, -0.25 * l, -0.02],
  [0.02, -0.3 * l, 0.01],
];
export function gill(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('body', null, [0, 0.6, 0]);
      flesh(R, 'body', 'gill-spine', {
        field: backbone,
        lo: [-0.11, -0.56, -0.37],
        hi: [0.11, 0.39, 0.11],
        grid: 0.028,
        most: 0.044,
        wears: C.bone,
        tone: (x, y, z) => lerp([1.1, 1.08, 1], [0.78, 0.46, 0.42], smooth(-0.21, -0.13, z)),
      });
      for (const [n, s] of both('lungA', 'lungB')) {
        R.joint(n, 'body', [s * 0.17, 0.04, 0.0]);
        flesh(R, n, 'gill-' + n, {
          field: lung(s),
          lo: [-0.2, -0.3, -0.21],
          hi: [0.2, 0.34, 0.21],
          grid: 0.031,
          most: 0.05,
          wears: C.heart,
          tone: (x, y, z) => lerp(lerp([2.35, 2.5, 2.3], [1.2, 0.9, 1.15], smooth(0.16, -0.24, y)), [0.75, 0.45, 0.8], 0.8 * VEIN(x * s, y, z)),
        });
        // (what swells with light round it is a plain shape hidden inside)
        const l = R.lathe(
          n,
          V2([
            [0.001, 0.29],
            [0.065, 0.26],
            [0.11, 0.16],
            [0.14, 0],
            [0.135, -0.1],
            [0.001, -0.12],
          ]),
          7,
          C.heart,
          { scale: [0.9, 0.95, 1] },
        );
        delete l.userData.profile;
        R.J[n + 'E'] = R.echo(l, 1, 0.3);
      }
      R.joint('heart', 'body', [0.02, 0.0, 0.17]);
      flesh(R, 'heart', 'gill-heart', {
        field: heart,
        lo: [-0.11, -0.14, -0.1],
        hi: [0.11, 0.19, 0.1],
        grid: 0.025,
        most: 0.04,
        wears: C.heart,
        tone: (x, y) => lerp([1.35, 1.05, 1], [1.6, 1.3, 1.0], smooth(0.05, 0.1, y)),
      });
      // the windpipe: out of the top, over, and it looks at you with the open end
      R.joint('pipe', 'body', [0, 0.2, 0.0]);
      const bend = [[0, -0.12, 0.03], [0, 0.0, -0.015], [0, 0.09, -0.02], [0, 0.155, 0.03], [0, 0.172, 0.11], [0, 0.155, 0.21], [0, 0.118, 0.3]]; // prettier-ignore
      R.tube('pipe', bend, [0.044, 0.05, 0.05, 0.05, 0.049, 0.048, 0.047], 9, C.tendril);
      const curve = new THREE.CatmullRomCurve3(bend.map((p) => new THREE.Vector3(...p)));
      for (let i = 0; i < 9; i += R.light ? 2 : 1) {
        const t = 0.14 + i * 0.095,
          p = curve.getPoint(t),
          d = curve.getTangent(t);
        R.tor('pipe', 0.05, 0.0125, 4, 9, C.dome, { pos: [0, p.y, p.z], rot: [Math.atan2(-d.y, d.z), 0, 0] }); // rings of gristle
      }
      flesh(R, 'pipe', 'gill-horn', {
        field: horn,
        lo: [-0.17, -0.17, -0.08],
        hi: [0.17, 0.17, 0.17],
        grid: 0.031,
        most: 0.046,
        pos: [0, 0.1, 0.335],
        rot: [0.35, 0, 0],
        wears: C.under,
        tone: (x, y, z) => lerp([0.9, 0.7, 0.8], [1.9, 1.35, 1.4], smooth(0.05, 0.13, z)),
      });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2 + 0.2,
          q = new THREE.Euler(0, 0, -a + PI);
        R.cone('pipe', 0.0105, 0.05, 4, C.bone, { pos: [S(a) * 0.083, 0.078 + K(a) * 0.078, 0.418 - K(a) * 0.028], rot: [q.x, q.y, q.z] }); // milk teeth, pointing in
      }
      R.sph('pipe', 0.062, 8, 6, 'glow', { pos: [0, 0.088, 0.372], name: 'mouth' });
      // the windpipe forks, one branch to each lung; and the great vessels, that still hold it all together
      for (const s of [-1, 1]) {
        R.tube(
          'body',
          soft(
            [
              [0, 0.3, 0.05],
              [s * 0.05, 0.2, 0.14],
              [s * 0.12, 0.1, 0.165],
              [s * 0.19, -0.03, 0.17],
            ],
            R.light ? 4 : 8,
          ),
          along([0.036, 0.035, 0.027, 0.012], R.light ? 4 : 8),
          7,
          C.dome,
        );
        R.tube(
          'body',
          soft(
            [
              [s * 0.02, 0.13, 0.17],
              [s * 0.09, 0.05, 0.2],
              [s * 0.17, 0.06, 0.18],
              [s * 0.24, -0.02, 0.15],
            ],
            R.light ? 4 : 8,
          ),
          along([0.02, 0.018, 0.014, 0.006], R.light ? 4 : 8),
          5,
          C.under,
        );
        R.tube(
          'body',
          soft(
            [
              [s * 0.02, -0.06, 0.18],
              [s * 0.05, -0.17, 0.15],
              [s * 0.03, -0.3, 0.06],
              [0, -0.42, 0.0],
            ],
            R.light ? 4 : 8,
          ),
          along([0.018, 0.018, 0.015, 0.01], R.light ? 4 : 8),
          5,
          C.under,
        );
      }
      // the ribs: two wings of four, with the skin still between them
      for (const [n, s] of both('wingA', 'wingB')) {
        R.joint(n, 'body', [s * 0.05, 0.08, -0.16]);
        for (const c of CURVES) {
          const steps = R.light ? 5 : 14;
          R.tube(
            n,
            Array.from({ length: steps + 1 }, (_, i) => c.getPoint(i / steps)).map((p) => [s * p.x, p.y, p.z]),
            Array.from({ length: steps + 1 }, (_, i) => (i === 0 ? 0.044 : 0.036 * Math.sqrt(1.02 - (i / steps) ** 2.4) + 0.004)),
            6,
            C.bone,
          );
        }
        cloth(R, n, 'gill-web' + s, {
          ...web(s),
          ...(s > 0 ? {} : { at: (u, v) => web(s).at(1 - u, v) }),
          wears: (x, y) => (lace(x, y) ? null : C.fringeB),
          tone: (u, v) => lerp([0.72, 0.36, 0.38], [1.1, 0.86, 0.7], smooth(0, 0.75, v)),
        });
        // strings of it, still hanging from the edge
        for (const [i, x, y, z, l] of [
          [0, 0.62, -0.09, 0.0, 0.2],
          [1, 0.4, -0.18, -0.03, 0.15],
          [2, 0.72, 0.0, 0.06, 0.12],
        ])
          // prettier-ignore
          R.tube(n, [[s * x, y, z], [s * (x + 0.02), y - l * 0.5, z + 0.02], [s * (x - 0.01), y - l, z]], [0.013, 0.008, 0.003], 4, i % 2 ? C.under : C.fringeB);
      }
      // the nerves that came out with it
      for (let i = 0; i < 3; i++) {
        R.joint('td' + i, 'body', [(i - 1) * 0.11, -0.28, 0.02 - (i % 2) * 0.1]);
        for (const [q, l] of [
          [0, 1],
          [1, 0.72],
        ])
          // prettier-ignore
          R.tube('td' + i, soft(nerve(q, l), R.light ? 4 : 8), along([0.032, 0.026, 0.018, 0.011, 0.004], R.light ? 4 : 8), 6, q ? C.under : C.tendril);
      }
    },
    (p, J, R) => {
      const t = p.t,
        d = ease(clamp01(p.dead)),
        live = 1 - d,
        w = p.walk,
        a = p.attack,
        swell = a > 0 ? (a < 0.5 ? ease(a / 0.5) : 1 - ease(clamp01((a - 0.5) / 0.12))) : 0,
        ph = t * (7 + 3 * w),
        beat = S(ph) * (0.42 + 0.2 * w) * (1 - 0.7 * swell) * live,
        breath = 0.5 + 0.5 * S(t * 2.2);
      // the wings beat, trailing their tips; on the breath they are held open
      for (const [n, s] of both('wingA', 'wingB')) {
        J[n].rotation.set(0.12 * K(ph) * live, s * (0.1 - 0.25 * K(ph) * 0.5 * live + 0.35 * swell), s * (beat + 0.3 * swell - 0.75 * d));
      }
      for (const n of ['lungA', 'lungB']) {
        const k = live * (0.95 + 0.1 * breath + 0.5 * swell) + 0.55 * d;
        J[n].scale.set(k, live * (1 + 0.05 * breath + 0.16 * swell) + 0.6 * d, k);
      }
      J.heart.scale.setScalar(1 + 0.18 * Math.max(0, S(t * 6.5)) * live);
      J.mouth.scale.setScalar(0.65 + 1.0 * swell);
      J.pipe.rotation.set(
        -0.5 * swell + 0.45 * (a >= 0.5 ? 1 - ease(clamp01((a - 0.5) / 0.4)) : 0) + 0.08 * S(t * 1.7),
        0.4 * Math.max(-1, Math.min(1, p.look ?? 0)) * live,
        0.1 * S(t * 1.3),
      );
      for (let i = 0; i < 3; i++) J['td' + i].rotation.set(S(t * 3 + i * 1.7) * 0.25 * live + w * 0.4, 0, K(t * 2.3 + i) * 0.2 * live);
      R.ring(J.lungAE, swell);
      R.ring(J.lungBE, swell);
      J.rig.rotation.x = 0.22 * w * live - 0.2 * swell + d * 1.2;
      J.rig.rotation.z = d * 0.5 + S(t * 1.9) * 0.07 * live;
    },
    {
      sculpted: 'gill',
      afterGround: (p, J) => {
        const d = ease(clamp01(p.dead));
        J.rig.position.y += (HOVER + (0.5 + 0.5 * S(p.t * 2.2)) * 0.03) * (1 - d);
      },
    },
  );
}
