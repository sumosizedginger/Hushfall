// THE GAUNT, SCULPTED (2026-12-30; the design is of 2026-12-22 and did not change). UNTUNED: it runs on all fours, its elbows over its back, and its head is on upside down.
// What the graft threw away: the arms grew and nothing else did. It goes like a hound with a spider's elbows, and the face hangs under the shoulders the wrong way up.
// The leap is told twice: it rears, and its ribs open like a jaw while the head rolls the right way round to look at you.
import { makeCreature, ease, clamp01 } from './choir_kit.js';
import { cellsOf } from './choir_cells.js';
import { ball, carve, egg, melt, rod, smooth } from './figurekit.js';
import { flesh, lerp } from './flesh.js';
import { bound, reach } from './gait.js';

const S = Math.sin,
  PI = Math.PI,
  C = cellsOf('gaunt'),
  CLEAN = [0.93, 0.1, 1, 0.95], // (a part of the skin with no stitch in it)
  SHANK = 0.6, // from the knee to the toes
  SPLAY = 2.52; // the upper arm goes UP and out; the forearm comes straight down from there

// ------------------------------------------------------------------------------------------------------------------------------------------- body
/** a greyhound's trunk with a man's back on it: shoulder blades, a row of knuckles down the spine, a hollow in front that the ribs close over */
const trunk = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.45, -0.06], [0.235, 0.24, 0.155]);
  d = melt(d, rod(x, y, z, [0, 0.3, -0.05], [0, -0.03, -0.03], 0.14, 0.088), 0.09);
  d = melt(d, egg(ax, y, z, [0.115, 0.47, -0.165], [0.05, 0.13, 0.05]), 0.045); // the blades
  d = melt(d, rod(ax, y, z, [0.05, 0.56, -0.02], [0.22, 0.53, 0.0], 0.05, 0.062), 0.05); // the yoke the arms hang from
  const row = Math.abs((((y + 0.02) / 0.072) % 1) - 0.5) * 0.072;
  if (y > -0.06 && y < 0.64) d = melt(d, Math.hypot(x, row, z + 0.205 - 0.07 * smooth(0.25, -0.05, y)) - 0.027, 0.03);
  d += 0.007 * S(y * 78 + ax * 9) * smooth(0.06, 0.12, ax) * smooth(0.46, 0.36, y) * smooth(0.08, 0.16, y); // ribs in the flank
  return carve(d, egg(x, y, z, [0, 0.31, 0.13], [0.115, 0.235, 0.12]), 0.035);
};
const pelvis = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.03, 0], [0.13, 0.13, 0.13]);
  d = melt(d, egg(ax, y, z, [0.105, 0.045, 0.045], [0.055, 0.09, 0.05]), 0.035); // the hip bones stand out
  d = melt(d, ball(ax, y, z, [0.145, -0.01, -0.005], 0.08), 0.045);
  d = melt(d, rod(x, y, z, [0, 0.12, -0.1], [0, -0.06, -0.115], 0.024, 0.014), 0.03); // the tail of the spine
  return carve(d, egg(ax, y, z, [0.07, 0.0, -0.135], [0.04, 0.075, 0.035]), 0.035); // nothing left on it to sit on
};

// ------------------------------------------------------------------------------------------------------------------------------------------- limbs
const thigh = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.42, 0], 0.085, 0.05);
  d = melt(d, egg(x, y, z, [0, -0.13, -0.035], [0.078, 0.16, 0.082]), 0.05); // a hound's ham
  d = melt(d, rod(x, y, z, [0.03, -0.08, 0.05], [0.0, -0.38, 0.045], 0.024, 0.018), 0.03);
  return melt(d, ball(x, y, z, [0, -0.415, 0.022], 0.052), 0.03); // the knee
};
/** the shin, the long foot he goes on, two toes */
const shank = (x, y, z) => {
  let d = rod(x, y, z, [0, 0, 0], [0, -0.38, -0.005], 0.05, 0.028);
  d = melt(d, egg(x, y, z, [0, -0.12, -0.035], [0.04, 0.12, 0.04]), 0.035);
  d = melt(d, rod(x, y, z, [0, -0.2, -0.045], [0, -0.4, -0.03], 0.012, 0.018), 0.02); // the heel's cord
  d = melt(d, rod(x, y, z, [0, -0.4, -0.015], [0, -0.41, 0.17], 0.034, 0.036), 0.03);
  for (const q of [-1, 1]) d = melt(d, rod(x, y, z, [q * 0.018, -0.405, 0.14], [q * 0.036, -0.418, 0.265], 0.021, 0.02), 0.012);
  return d;
};
const upper = (x, y, z) => {
  let d = rod(x, y, z, [0, 0.0, 0], [0, -0.39, 0], 0.062, 0.036);
  d = melt(d, egg(x, y, z, [0, -0.02, 0], [0.09, 0.1, 0.088]), 0.045);
  d = melt(d, egg(x, y, z, [0.012, -0.17, 0.018], [0.045, 0.1, 0.046]), 0.03);
  return melt(d, rod(x, y, z, [-0.02, -0.12, -0.03], [0, -0.38, -0.028], 0.014, 0.012), 0.02);
};
/** the forearm: a metre of rope and two bones */
const fore = (x, y, z) => {
  let d = Math.min(rod(x, y, z, [0.02, 0, 0], [0.018, -1.0, 0.004], 0.032, 0.019), rod(x, y, z, [-0.02, 0, -0.008], [-0.016, -1.0, 0], 0.03, 0.019));
  d = melt(d, egg(x, y, z, [0, -0.25, -0.012], [0.07, 0.25, 0.075]), 0.04);
  d = melt(d, rod(x, y, z, [0.022, -0.3, 0.045], [0.004, -0.95, 0.022], 0.018, 0.009), 0.025); // the sinew that works the claws
  return d;
};
/** the wrist, the knuckles, three fingers a hand's length each */
const hand = (x, y, z) => {
  let d = Math.min(
    rod(x, y, z, [0.018, -0.93, 0.004], [0.018, -1.02, 0.004], 0.021, 0.019),
    rod(x, y, z, [-0.016, -0.93, 0], [-0.016, -1.02, 0], 0.021, 0.019),
  );
  d = melt(d, egg(x, y, z, [0, -1.07, 0.012], [0.066, 0.075, 0.04]), 0.03);
  for (const q of [-1, 0, 1]) {
    const w = 1 - Math.abs(q) * 0.12;
    d = melt(d, ball(x, y, z, [q * 0.044, -1.115, 0.026], 0.026), 0.012);
    d = melt(d, rod(x, y, z, [q * 0.044, -1.115, 0.026], [q * 0.056, -1.115 - 0.06 * w, 0.082], 0.02, 0.018), 0.01);
    d = melt(d, ball(x, y, z, [q * 0.056, -1.115 - 0.06 * w, 0.082], 0.021), 0.008);
  }
  return d;
};

// ------------------------------------------------------------------------------------------------------------------------------------------- head
const EYE = [0.062, 0.062, 0.122];
const skull = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, [0, 0.08, -0.025], [0.133, 0.135, 0.14]);
  d = melt(d, egg(x, y, z, [0, 0.0, 0.05], [0.085, 0.09, 0.092]), 0.05);
  d = melt(d, rod(ax, y, z, [0.01, 0.112, 0.13], [0.095, 0.1, 0.09], 0.018, 0.02), 0.025); // the brow
  d = melt(d, rod(ax, y, z, [0.108, 0.03, 0.03], [0.06, 0.004, 0.115], 0.02, 0.02), 0.026); // cheek bones like handles
  d = melt(d, rod(x, y, z, [0, 0.085, 0.135], [0, 0.03, 0.143], 0.011, 0.014), 0.016);
  d = carve(d, egg(ax, y, z, [0.012, 0.022, 0.158], [0.0085, 0.02, 0.022]), 0.007); // the nose is gone: two slits
  d = carve(d, egg(ax, y, z, [EYE[0], EYE[1], EYE[2] + 0.024], [0.04, 0.032, 0.036]), 0.018);
  d = carve(d, egg(ax, y, z, [0.088, -0.035, 0.07], [0.032, 0.045, 0.036]), 0.03);
  d = melt(d, rod(ax, y, z, [0, -0.028, 0.143], [0.062, -0.03, 0.1], 0.0125, 0.011), 0.012); // the upper lip has drawn back
  d = carve(d, egg(x, y, z, [0, -0.075, 0.09], [0.062, 0.042, 0.08]), 0.012);
  d = melt(d, rod(ax, y, z, [0.095, 0.02, 0.03], [0.074, -0.095, 0.045], 0.013, 0.01), 0.02); // the cords of the cheek
  return carve(d, egg(ax, y, z, [0.142, 0.05, -0.02], [0.02, 0.03, 0.014]), 0.012);
};
/** too long, off its hinge */
const jaw = (x, y, z) => {
  const ax = Math.abs(x);
  let d = rod(ax, y, z, [0.074, 0.02, -0.02], [0.062, -0.075, 0.04], 0.017, 0.018);
  d = melt(d, rod(ax, y, z, [0.062, -0.075, 0.04], [0, -0.1, 0.135], 0.019, 0.026), 0.024);
  d = melt(d, egg(x, y, z, [0, -0.135, 0.125], [0.034, 0.05, 0.03]), 0.028);
  return melt(d, egg(x, y, z, [0, -0.085, 0.06], [0.055, 0.016, 0.075]), 0.018);
};

// ------------------------------------------------------------------------------------------------------------------------------------------- paint
const GUM = [0.34, 0.03, 0.045],
  blot = (x, y, z) => 0.5 + 0.5 * S(x * 17 + S(y * 13 + 1) * 2.1 + z * 21);
/** skin like tallow: grey in the hollows, a flush where a bone is about to come through */
const tallow = (red) => (x, y, z, n, shut) =>
  lerp(lerp([1.06, 1.03, 0.98], [0.8, 0.76, 0.86], 0.75 * blot(x, y, z)), [0.86, 0.42, 0.42], red * smooth(0.15, 0.8, shut));
const face = (x, y, z, n, shut) => {
  const e = Math.hypot((Math.abs(x) - EYE[0]) / 0.05, (y - EYE[1]) / 0.042);
  let c = tallow(0.6)(x, y, z, n, shut);
  if (z > 0.04) {
    c = lerp(c, [0.4, 0.2, 0.26], 0.9 * smooth(1.3, 0.75, e));
    c = lerp(c, [0.75, 0.3, 0.3], smooth(0.02, 0.006, Math.abs(y + 0.03)) * smooth(0.075, 0.055, Math.abs(x)));
    c = lerp(c, GUM, smooth(1.15, 0.9, Math.hypot(x / 0.062, (y + 0.075) / 0.042)));
  }
  return c;
};
const dirty = (from, to) => (x, y, z, n, shut) => lerp(tallow(0.7)(x, y, z, n, shut), [0.55, 0.45, 0.4], 0.8 * smooth(from, to, y));

export function gaunt(tex) {
  return makeCreature(
    tex,
    (R) => {
      R.joint('hips', null, [0, 0.72, -0.12]);
      flesh(R, 'hips', 'gaunt-hips', {
        field: pelvis,
        lo: [-0.26, -0.16, -0.18],
        hi: [0.26, 0.2, 0.18],
        grid: 0.0507,
        wears: C.skin,
        patch: CLEAN,
        tone: tallow(0.6),
      });
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'legA' : 'legB';
        R.joint(n, 'hips', [s * 0.15, 0, 0]);
        R.joint(n + 'M', n, [0, -0.42, 0]);
        flesh(R, n, 'gaunt-thigh', { field: thigh, lo: [-0.13, -0.5, -0.15], hi: [0.13, 0.12, 0.13], grid: 0.0437, wears: C.skin, tone: tallow(0.6) });
        flesh(R, n + 'M', 'gaunt-shank', {
          field: shank,
          lo: [-0.09, -0.46, -0.11],
          hi: [0.09, 0.08, 0.31],
          grid: 0.0313,
          wears: C.skinDk,
          patch: [0.7, 0, 0.88, 0.8],
          tone: dirty(-0.2, -0.42),
        });
        for (const d of [-1, 1]) R.cone(n + 'M', 0.017, 0.1, 6, C.claw, { pos: [d * 0.041, -0.427, 0.315], rot: [PI / 2 + 0.12, 0, -d * 0.12] });
      }
      R.joint('spine', 'hips', [0, 0.04, 0.02]);
      flesh(R, 'spine', 'gaunt-trunk', {
        field: trunk,
        lo: [-0.32, -0.16, -0.28],
        hi: [0.32, 0.72, 0.16],
        grid: 0.0437,
        wears: (x, y, z) => (egg(x, y, z, [0, 0.31, 0.13], [0.115, 0.235, 0.12]) < 0.012 ? C.throat : C.skin),
        tone: tallow(0.8),
      });
      R.sph('spine', 0.075, 10, 7, 'glow', { pos: [0, 0.36, 0.13], name: 'core' });
      for (let i = 0; i < 5; i++)
        R.cone('spine', 0.026, 0.17 - 0.02 * Math.abs(i - 2), 6, C.bone, {
          pos: [0, 0.07 + i * 0.128, -0.185 - 0.075 * smooth(0, 0.3, i * 0.128)],
          rot: [-1.0, 0, 0],
        });
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'ribA' : 'ribB';
        R.joint(n, 'spine', [s * 0.17, 0, 0.02]);
        for (let i = 0; i < 4; i++) {
          const y = 0.13 + i * 0.115,
            w = 0.75 + 0.1 * i;
          R.tube(
            n,
            [
              [-s * 0.02, y + 0.006, -0.05],
              [s * 0.03, y, 0.02],
              [s * 0.056 * w, y - 0.018, 0.1],
              [s * 0.02, y - 0.034, 0.165 * w],
              [-s * 0.05, y - 0.052, 0.215 * w],
              [-s * 0.15, y - 0.07, 0.24 * w],
            ],
            [0.018, 0.022, 0.025, 0.022, 0.017, 0.003],
            7,
            C.bone,
          );
        }
      }
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'armA' : 'armB';
        R.joint(n, 'spine', [s * 0.2, 0.52, 0]);
        R.joint(n + 'M', n, [0, -0.39, 0]);
        flesh(R, n, 'gaunt-upper', {
          field: upper,
          lo: [-0.12, -0.46, -0.12],
          hi: [0.12, 0.12, 0.12],
          grid: 0.0378,
          most: 0.06,
          wears: C.skin,
          tone: tallow(0.6),
        });
        flesh(R, n + 'M', 'gaunt-fore', {
          field: fore,
          lo: [-0.11, -1.06, -0.11],
          hi: [0.11, 0.06, 0.11],
          grid: 0.034,
          most: 0.06,
          wears: C.skinDk,
          tone: dirty(-0.85, -1.15),
        });
        flesh(R, n + 'M', 'gaunt-hand', {
          field: hand,
          lo: [-0.1, -1.23, -0.06],
          hi: [0.1, -0.92, 0.13],
          grid: 0.0225,
          wears: C.skinDk,
          patch: [0.7, 0, 0.88, 0.5],
          tone: dirty(-0.85, -1.15),
        });
        // the elbow has come through
        flesh(R, n + 'M', 'gaunt-elbow', {
          field: (x, y, z) => melt(egg(x, y, z, [0, 0.015, -0.005], [0.05, 0.056, 0.05]), rod(x, y, z, [0, 0.0, -0.02], [0, 0.055, -0.065], 0.034, 0.02), 0.02),
          lo: [-0.08, -0.06, -0.11],
          hi: [0.08, 0.1, 0.07],
          grid: 0.0307,
          wears: C.bone,
          patch: [0.75, 0.4, 0.9, 0.95],
          tone: (x, y) => lerp([1.1, 1.08, 1.05], [0.7, 0.3, 0.28], smooth(-0.005, -0.04, y)),
        });
        for (const d of [-1, 0, 1]) {
          const w = 1 - Math.abs(d) * 0.12;
          R.tube(
            n + 'M',
            [
              [d * 0.056, -1.115 - 0.055 * w, 0.082],
              [d * 0.063, -1.115 - 0.13 * w, 0.112],
              [d * 0.062, -1.115 - 0.2 * w, 0.1],
              [d * 0.056, -1.115 - 0.225 * w, 0.082],
            ],
            [0.019, 0.017, 0.01, 0.002],
            6,
            C.claw,
          );
        }
      }
      R.joint('neck', 'spine', [0, 0.6, 0]);
      flesh(R, 'neck', 'gaunt-neck', {
        field: (x, y, z) => {
          const ax = Math.abs(x);
          let d = Math.min(rod(x, y, z, [0, -0.08, -0.03], [0, 0.07, 0.06], 0.066, 0.05), rod(x, y, z, [0, 0.07, 0.06], [0, 0.135, 0.18], 0.05, 0.045));
          d = melt(d, rod(ax, y, z, [0.07, -0.05, 0.03], [0.036, 0.1, 0.16], 0.014, 0.012), 0.018);
          return melt(d, rod(ax, y, z, [0.05, -0.02, -0.07], [0.03, 0.14, 0.1], 0.013, 0.012), 0.018);
        },
        lo: [-0.12, -0.17, -0.13],
        hi: [0.12, 0.22, 0.25],
        grid: 0.0378,
        wears: C.skin,
        patch: CLEAN,
        tone: tallow(0.8),
      });
      R.joint('head', 'neck', [0, 0.14, 0.2]);
      flesh(R, 'head', 'gaunt-skull', {
        field: skull,
        lo: [-0.17, -0.13, -0.19],
        hi: [0.17, 0.24, 0.19],
        grid: 0.0225,
        axis: [0, -0.02],
        wears: C.skin,
        patch: CLEAN,
        tone: face,
      });
      for (const s of [-1, 1]) R.sph('head', 0.026, 9, 7, 'glow', { pos: [s * EYE[0], EYE[1], EYE[2] + 0.004] });
      for (const x of [-0.057, -0.036, -0.014, 0.009, 0.031, 0.054])
        R.cone('head', 0.0085, 0.046 + 0.012 * S(x * 170), 5, C.bone, { pos: [x, -0.055, 0.14 - x * x * 12], rot: [PI, 0, x * 2] });
      R.joint('jaw', 'head', [0, -0.07, 0.03]);
      flesh(R, 'jaw', 'gaunt-jaw', {
        field: jaw,
        lo: [-0.11, -0.21, -0.06],
        hi: [0.11, 0.06, 0.19],
        grid: 0.0215,
        wears: C.skin,
        patch: CLEAN,
        tone: (x, y, z, n, shut) => lerp(tallow(0.7)(x, y, z, n, shut), GUM, smooth(0.1, 0.6, n[1]) * smooth(0.09, 0.07, Math.hypot(x, z - 0.05))),
      });
      for (const x of [-0.045, -0.024, -0.003, 0.02, 0.043])
        R.cone('jaw', 0.0085, 0.05 + 0.012 * S(x * 200), 5, C.bone, { pos: [x, -0.06, 0.135 - x * x * 14], rot: [0.1, 0, -x * 3] });
    },
    (p, J) => {
      const w = p.walk,
        ph = p.phase,
        t = p.t,
        cr = Math.max(0, -p.lunge),
        ex = Math.max(0, p.lunge),
        a = p.attack > 0 ? p.attack : 0,
        up = a ? ease(clamp01(a / 0.4)) : 0,
        sl = a ? ease(clamp01((a - 0.4) / 0.18)) : 0,
        back = a ? ease(clamp01((a - 0.68) / 0.3)) : 0,
        rear = Math.max(ease(cr), up * (1 - sl)), // up on its hind legs, everything open
        hit = sl * (1 - back),
        g = p.gaze ?? 0,
        d = ease(clamp01(p.dead)),
        live = 1 - d;
      // a bound: the hands land a little apart and pull the ground back under it, then the feet (gait.js: what stands on the ground stands still)
      const pace = p.pace ?? 0.35,
        handA = bound(ph, pace),
        handB = bound(ph - 0.7, pace),
        kick = bound(ph + 2.9, pace, 0.34),
        kickB = bound(ph + 2.4, pace, 0.34),
        breath = S(t * 2.2);
      const pitch = 1.04 + 0.12 * S(ph + 0.6) * w + 0.02 * breath - 0.82 * rear + 0.38 * ex + 0.25 * hit - 0.45 * g;
      J.hips.position.y = 0.72 + 0.06 * S(ph + 1.2) * w - 0.2 * rear - 0.16 * ex;
      J.hips.position.z = -0.12 - 0.1 * ease(cr);
      J.spine.rotation.set(pitch, 0.1 * S(ph) * w, 0.05 * S(ph * 0.5) * w + S(t * 38) * 0.06 * cr);
      // hind legs: a hound's, folded
      for (const [n, q, k, z] of /** @type {[string, { z: number, up: number }, number, number][]} */ ([
        ['legA', kick, 1.7, -0.12],
        ['legB', kickB, 1.5, 0.12],
      ])) {
        const [hip, knee] = reach(0.42, SHANK, q.z - 0.1, 0.24 * q.up - J.hips.position.y + 0.02);
        J[n].rotation.set(-0.86 + (hip + 0.86) * w * (1 - ex) - 0.25 * rear + k * ex, 0, z);
        J[n + 'M'].rotation.x = 1.6 + (knee - 1.6) * w * (1 - ex) + 0.35 * rear - 1.35 * ex;
      }
      // the arms: shoulder up and out, forearm down. Pitch is taken off again, so a hand stays under its elbow whatever the back does
      const fly = clamp01(ex + hit);
      // A folded arm this long cannot be picked up: it swings out to the side and round, as a spider's does
      for (const [n, s, q] of /** @type {[string, number, { z: number, up: number }][]} */ ([
        ['armA', -1, handA],
        ['armB', 1, handB],
      ])) {
        const r = Math.asin(q.z / 1.02) * w,
          out = 0.75 * q.up * w * (1 - fly) * (1 - rear);
        const z = (SPLAY - 0.95 * rear - 1.75 * fly) * live + 0.12 * d;
        J[n].rotation.set((-pitch - r) * (1 - rear) * (1 - fly) - 0.5 * rear - (pitch + 1.35) * fly * live, 0, s * z);
        J[n + 'M'].rotation.set(-0.5 * rear * (1 - fly) - 0.12 * fly, 0, -s * (SPLAY - 0.06 - out - 1.1 * rear - 1.95 * fly) * live);
      }
      // the ribs breathe; on the tell they are a mouth
      const gape = clamp01(rear * 1.15 + ex * 0.7),
        rib = 0.1 + 0.06 * breath + 1.45 * gape + S(t * 30) * 0.06 * gape;
      J.ribA.rotation.y = -rib;
      J.ribB.rotation.y = rib;
      J.core.scale.setScalar(0.35 + 1.1 * gape);
      // the head hangs the wrong way up and rolls the right way round to scream at you
      const over = 1 - clamp01(rear * 1.4 + ex + hit + g);
      J.neck.rotation.x = -0.25 * rear;
      J.head.rotation.set(
        -pitch + 0.12 + 0.25 * rear + 0.05 * S(t * 2.4) - 0.5 * g,
        -0.5 * Math.max(-1, Math.min(1, p.look ?? 0)) * over * live,
        PI * over + (J.own?.tilt ?? 0) + 0.16 * S(t * 1.3) + 0.3 * S(t * 0.37),
      );
      J.jaw.rotation.x = 0.12 + 0.05 * S(t * 5) + 0.95 * gape + 0.4 * hit;
      const sd = p.die?.side ?? 1;
      J.rig.rotation.z = d * 1.5 * sd;
      J.neck.rotation.z = -0.35 * sd * d; // (nothing else sets it: added to, it would creep a little further every frame)
      if (d > 0) {
        // it goes over on its side and everything in it lets go, the long arms last: the upper one slaps down across the lower
        const slack = ease(clamp01(p.dead * 1.5 - 0.5)),
          slap = 1 + 0.25 * S(slack * PI),
          [up, lo] = sd > 0 ? ['B', 'A'] : ['A', 'B'];
        J['arm' + up].rotation.z -= sd * 0.72 * slack * slap;
        J['arm' + up].rotation.x += 0.55 * slack;
        J['arm' + up + 'M'].rotation.z += sd * 0.5 * slack;
        J['arm' + up + 'M'].rotation.x -= 0.75 * slack;
        J['arm' + lo].rotation.x -= 0.85 * d;
        J['arm' + lo + 'M'].rotation.x += 0.9 * d;
        J['leg' + lo].rotation.x += 0.75 * d;
        J['leg' + lo + 'M'].rotation.x -= 0.5 * d;
        J['leg' + up].rotation.x -= 0.2 * d;
        J['leg' + up].rotation.z -= sd * 0.42 * d;
        J['leg' + up + 'M'].rotation.x += 0.35 * d;
        J.spine.rotation.x += 0.3 * d;
        J.jaw.rotation.x += 0.7 * d;
      }
    },
    {
      ownDeath: true, // on all fours: the three deaths of a standing body (deathpose.js) would leave it on its back in the air
      sculpted: 'gaunt',
      varies: {
        wide: { spine: 0.06, head: 0.06 },
        tilt: 0.3,
        lean: 0.05,
        skins: [{}, [0.66, 0.78, 0.95], [1.12, 0.96, 0.66], [1.12, 0.72, 0.66], [0.5, 0.43, 0.39]].map((c) =>
          Array.isArray(c) ? { [C.skin]: c, [C.skinDk]: c } : c,
        ),
      }, // (individual.js, wardrobe.js): tallow, ash, jaundice, raw, smoked
      late: { head: { f: 2.6, damp: 0.3, max: 0.14, turn: 0.05, push: 0.03 }, jaw: { f: 4, damp: 0.25, max: 0.12, turn: 0.04, push: 0.03 } }, // it hangs
    },
  );
}
