// THE FOUNDRY, throats. The people the Vael took still have theirs; what has been done to them is heard in it. A voice is worked out the way a real one
// works: folds that open and snap shut (never twice the same), and the pressure of each snap travelling up a tube of flesh and back again, a few
// millimetres at a time (the Kelly-Lochbaum tube), while the tongue and jaw change the shape of that tube. Nothing here is a filter pretending to be a mouth.
import { TAU, curve } from './dsp.js';
import { bellModes, bubble } from './matter.js';

/** the shape of the tube from the folds (0) to the lips (1): how wide it is, in centimetres */
export const VOWEL = {
  a: [
    [0, 0.6],
    [0.12, 0.7],
    [0.3, 0.72],
    [0.45, 1.5],
    [0.7, 2.4],
    [0.9, 2.6],
    [1, 2.4],
  ],
  o: [
    [0, 0.6],
    [0.12, 0.9],
    [0.35, 0.8],
    [0.55, 1.9],
    [0.8, 2.2],
    [0.95, 1.2],
    [1, 1],
  ],
  u: [
    [0, 0.6],
    [0.15, 1.6],
    [0.4, 1.5],
    [0.6, 0.65],
    [0.75, 1.7],
    [0.93, 0.8],
    [1, 0.6],
  ],
  e: [
    [0, 0.6],
    [0.15, 1.6],
    [0.35, 1.9],
    [0.6, 1.1],
    [0.8, 1.2],
    [1, 1.8],
  ],
  i: [
    [0, 0.6],
    [0.15, 2.1],
    [0.4, 2.2],
    [0.65, 0.65],
    [0.8, 0.55],
    [0.95, 1.2],
    [1, 1.4],
  ],
  uh: [
    [0, 0.6],
    [0.15, 1.1],
    [0.3, 1.4],
    [0.6, 1.5],
    [1, 1.6],
  ],
  er: [
    [0, 0.5],
    [0.15, 0.7],
    [0.3, 0.9],
    [0.55, 0.95],
    [0.75, 0.75],
    [1, 1.1],
  ],
  k: [
    [0, 0.4],
    [0.1, 0.35],
    [0.22, 0.4],
    [0.4, 1.1],
    [0.7, 1.9],
    [1, 2],
  ], // prettier-ignore  (a throat being squeezed)
};
const at = (shape, x) => {
  let i = 1;
  while (i < shape.length - 1 && x > shape[i][0]) i++;
  const [x0, d0] = shape[i - 1],
    [x1, d1] = shape[i];
  return d0 + (d1 - d0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
};

/** sends `src` (pressure at the folds) and `air` (hiss made where the tube is tight) through the moving tube */
function tube(K, src, air, path, size, quiver) {
  const N = Math.max(12, Math.round(44 * size)),
    n = src.length,
    R = new Float64Array(N + 1),
    L = new Float64Array(N + 1),
    jr = new Float64Array(N + 1),
    jl = new Float64Array(N + 2),
    k = new Float64Array(N + 1),
    A = new Float64Array(N),
    out = new Float32Array(n),
    w1 = K.drift(n / K.sr, 0.09),
    w2 = K.drift(n / K.sr, 0.14);
  let tight = N >> 1;
  for (let s = 0; s < n; s++) {
    if (s % 48 === 0) {
      const t = s / K.sr;
      let a = 0;
      while (a < path.length - 1 && t >= path[a + 1][0]) a++;
      const b = Math.min(path.length - 1, a + 1),
        m = a === b ? 0 : (t - path[a][0]) / (path[b][0] - path[a][0]),
        e = m * m * (3 - 2 * m);
      let least = 9;
      for (let i = 0; i < N; i++) {
        const x = i / (N - 1),
          d = at(VOWEL[path[a][1]], x) * (1 - e) + at(VOWEL[path[b][1]], x) * e,
          dd = Math.max(0.12, d * (1 + quiver * (w1[s] * Math.sin(x * 7 + 1) + w2[s] * Math.cos(x * 4)))); // (flesh is never still)
        A[i] = dd * dd;
        if (x > 0.2 && dd < least) {
          least = dd;
          tight = i;
        }
      }
      for (let i = 1; i < N; i++) k[i] = (A[i - 1] - A[i]) / (A[i - 1] + A[i] + 1e-9);
    }
    let o = 0;
    for (let h = 0; h < 2; h++) {
      jr[0] = L[0] * 0.72 + src[s] * 0.5;
      jl[N] = R[N - 1] * -0.82;
      for (let i = 1; i < N; i++) {
        const w = k[i] * (R[i - 1] + L[i]);
        jr[i] = R[i - 1] - w;
        jl[i] = L[i] + w;
      }
      for (let i = 0; i < N; i++) {
        R[i] = jr[i] * 0.9985;
        L[i] = jl[i + 1] * 0.9985;
      }
      R[tight] += air[s] * 0.5;
      L[tight] += air[s] * 0.5;
      o += R[N - 1];
    }
    out[s] = o;
  }
  return out;
}

/**
 * f(t) hertz, g(t) loudness; path [[t, shape]...]; rough 0..1.2 how unsteady the folds are; sub 0..1 how often they fall into beating by twos and threes
 * (a growl); breath 0..1; fry: beats dropped at random; size: 1.25 = a longer neck than ours; press 0..1 = slack .. squeezed; spit = wet mouth 0..1
 */
export function voice(K, sec, { f, g, path, rough = 0.1, sub = 0, breath = 0.15, fry = 0, size = 1, press = 0.55, drive = 1.6, spit = 0.4 }) {
  const n = K.n(sec),
    src = new Float32Array(n),
    air = new Float32Array(n),
    wob = K.drift(sec, 0.05),
    slow = K.drift(sec, 0.19),
    flutter = K.drift(sec, 0.012);
  let p = 0,
    beat = 0,
    amp = 1,
    per = 1,
    by = 1,
    hold = 0,
    Te = 0.5,
    Ta = 0.02;
  for (let i = 0; i < n; i++) {
    const t = i / K.sr;
    if (p >= 1) {
      p -= 1;
      if (--hold <= 0) {
        by = K.r() < sub ? (K.r() < 0.7 ? 2 : 3) : 1; // the two folds stop agreeing for a few beats
        hold = 3 + Math.floor(K.r() * 9);
      }
      beat++;
      const weak = by > 1 && beat % by;
      per = (1 + rough * 0.13 * (K.r() * 2 - 1)) * (weak ? 0.93 : 1.05);
      amp = (1 - rough * 0.5 * K.r()) * (weak ? K.u(0.3, 0.6) : 1) * (K.r() < fry ? 0.05 : 1);
      Te = K.u(0.62, 0.7) - 0.24 * press;
      Ta = 0.03 + 0.08 * (1 - press) + 0.05 * K.r() * (0.4 + rough);
    }
    // the flow's own slope: swells while they open, one sharp drop as they shut, a short return (after Liljencrants and Fant)
    const Tp = Te * 0.74;
    let v;
    if (p < Te) v = Math.sin((Math.PI * p) / Tp) * Math.exp(3.1 * (p / Te - 1)) * (p > Tp ? 1.9 : 0.75);
    else v = -1.25 * Math.exp(-(p - Te) / Ta);
    const e = g(t),
      open = p < Te ? Math.sin((Math.PI * p) / Te) : 0.12;
    src[i] = v * amp * e * (1 + rough * 0.5 * flutter[i]);
    air[i] = (K.r() * 2 - 1) * breath * e * (0.25 + 0.75 * open) * (1 + 0.7 * flutter[i]);
    p += (f(t) * (1 + rough * (0.09 * wob[i] + 0.06 * slow[i])) * per) / K.sr;
  }
  for (let i = 0; i < n; i++) src[i] += air[i] * 0.35;
  const soft = K.lp(src, 4200),
    out = tube(K, soft, air, path, size, 0.05 + 0.12 * rough);
  if (spit) {
    const wetness = K.bp(
      K.dust(sec, (t) => 55 * spit * g(t), 0.15),
      3100,
      1.2,
    );
    K.add(out, wetness, 0, 1.6);
    for (let i = 0; i < 7 * spit * sec; i++) {
      const u = K.r();
      K.add(out, bubble(K, K.u(1.6, 4)), u * sec * 0.95, 0.14 * g(u * sec));
    }
  }
  const y = K.hp(out, 60);
  let m = 1e-6;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(y[i]));
  for (let i = 0; i < n; i++) y[i] /= m;
  // a hurt throat tears: the loud part of every beat carries noise of its own
  const torn = K.bp(K.white(sec), 1500 / size, 0.6);
  for (let i = 0; i < n; i++) y[i] = y[i] * (1 - 0.3 * Math.min(1, rough)) + torn[i] * Math.abs(y[i]) * 2.4 * rough;
  return K.lp(K.sat(y, 1 + (drive - 1) * 0.35), 8200);
}
/** breath drawn or let go through the same tube, with nothing said. rattle = what is loose in the chest */
export function breathe(K, sec, { path, g, size = 1, rattle = 0 }) {
  const n = K.n(sec),
    x = K.lp(K.pink(sec), 5200),
    m = K.drift(sec, 0.02),
    air = K.white(sec);
  for (let i = 0; i < n; i++) {
    const e = g(i / K.sr) * (0.75 + 0.25 * m[i]);
    x[i] *= e;
    air[i] *= e * 0.16;
  }
  if (rattle) {
    const r = K.dust(sec, (t) => 26 + 46 * g(t), 0.25);
    K.add(x, K.lp(r, 1500), 0, rattle * 4);
  }
  const y = tube(K, x, air, path, size, 0.1);
  for (let i = 0; i < n; i++) y[i] *= 0.8;
  return K.hp(y, 90);
}
/**
 * the thing itself: a voice let out INSIDE a bell. The bronze answers only the notes it owns, so the groan comes out half man and half bell, and goes on
 * after he has stopped. mix = how much is bell
 */
export function inBell(K, x, f, { mix = 0.6, T = 1.6, sec = x.length / K.sr + 0.8, bright = 0.9 } = {}) {
  const y = K.ring(x, bellModes(K, f, { T, bright, split: 0.004 }), sec);
  let p = 1e-6,
    q = 1e-6;
  for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i]));
  for (let i = 0; i < y.length; i++) q = Math.max(q, Math.abs(y[i]));
  const k = (mix * p) / q;
  for (let i = 0; i < y.length; i++) y[i] = y[i] * k + (i < x.length ? x[i] * (1 - mix) : 0);
  return y;
}
export { TAU, curve };
