// THE FOUNDRY, rooms. A room is heard three times: the first few walls one by one, then all of them at once, then the dark end of it. Each place is a
// box of a given size and stuff (metres; `t60` = how long the low, middle and high of a sound live in it), or open ground with things far off that
// send a sound back. Pure data and a pure builder: two channels of an impulse for a convolver.
export const SPACES = {
  // the quay: nothing near; a warehouse front, the customs hall over the water, then the whole harbour rolling
  open: {
    far: [
      [0.094, 0.5, -0.7, 2600],
      [0.171, 0.34, 0.75, 1900],
      [0.262, 0.3, 0.2, 1400],
      [0.418, 0.24, -0.5, 1000],
      [0.63, 0.15, 0.6, 750],
    ],
    t60: [2.1, 1.1, 0.3],
    top: 0.2,
    tail: 0.3,
    secs: 2.6,
    send: 0.32,
    wet: 0.5,
  },
  town: { box: [7, 3.2, 9], soak: 0.42, t60: [0.55, 0.48, 0.3], tail: 0.5, secs: 0.9, send: 0.26, wet: 0.5 }, // plaster, timber, a rug
  hall: { box: [18, 9, 30], soak: 0.2, t60: [2.9, 2.4, 1.1], tail: 0.6, secs: 3.2, send: 0.3, wet: 0.55 }, // a customs hall: marble and a high roof
  hull: { box: [5, 3, 14], soak: 0.12, t60: [1.2, 1.7, 1.3], tail: 0.55, secs: 1.9, ringing: [173, 311, 498], send: 0.28, wet: 0.5 }, // iron answers back
  cellar: { box: [9, 3, 16], soak: 0.16, t60: [2, 1.4, 0.6], tail: 0.6, secs: 2.2, send: 0.32, wet: 0.55 }, // stone, low, half full of water
  cave: { box: [22, 14, 40], soak: 0.25, t60: [4.4, 3, 0.9], tail: 0.6, secs: 4.4, send: 0.32, wet: 0.6 },
  flesh: { box: [8, 4, 10], soak: 0.6, t60: [0.9, 0.35, 0.1], tail: 0.4, secs: 1, send: 0.26, wet: 0.55 }, // living walls eat the top of a sound
};
const BANDS = [
  [0, 350],
  [350, 2600],
  [2600, 0],
];

export function impulseOf(K, name) {
  const S = SPACES[name],
    [L, R] = K.stereo(S.secs),
    out = [L, R];
  if (S.far)
    for (const [at, g, pan, hz] of S.far) {
      // a wall of windows and pillars is not a mirror: what comes back is smeared over a few hundredths of a second
      const y = K.lp(
        K.env(K.white(0.06), (t) => Math.exp(-t * 90)),
        hz,
        0.6,
      );
      K.place(out, y, at, pan, g * 2.6);
    }
  if (S.box) {
    const [w, h, d] = S.box,
      src = [w * 0.42, 1.5, d * 0.36],
      ear = [w * 0.55, 1.6, d * 0.62];
    const N = 3;
    for (let x = -N; x <= N; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -N; z <= N; z++) {
          const hits = Math.abs(x) + Math.abs(y) + Math.abs(z);
          if (!hits || hits > 4) continue;
          const p = [
              x % 2 ? (x + 1) * w - src[0] : x * w + src[0],
              y % 2 ? (y + 1) * h - src[1] : y * h + src[1],
              z % 2 ? (z + 1) * d - src[2] : z * d + src[2],
            ],
            v = [p[0] - ear[0], p[1] - ear[1], p[2] - ear[2]],
            r = Math.hypot(...v) || 1,
            at = Math.max(0, (r - Math.hypot(src[0] - ear[0], src[2] - ear[2])) / 343) * K.u(0.98, 1.02),
            g = ((1 - S.soak) ** hits * 3) / r;
          const y1 = K.lp(
            K.env(K.white(0.004), (t) => Math.exp(-t * 900)),
            9000 * (1 - S.soak) ** hits + 400,
            0.6,
          );
          K.place(out, y1, at, v[0] / r, g * 1.6);
        }
  }
  for (const [c, o] of out.entries())
    for (const [b, [lo, hi]] of BANDS.entries()) {
      let y = K.white(S.secs);
      if (lo) y = K.hp(y, lo);
      if (hi) y = K.lp(y, hi);
      const T = S.t60[b],
        start = S.far ? 0.12 : 0.018;
      K.env(y, (t) => (t < start ? (t / start) ** 2 : 1) * Math.exp((-6.9 * t) / T));
      K.add(o, y, 0, ((S.tail * 0.12) / Math.sqrt(T)) * (b === 2 ? (S.top ?? 0.6) : 1));
      if (b === 1 && S.ringing)
        K.add(
          o,
          K.ring(
            K.hit(K.white(0.02), 0.001, 0.02),
            S.ringing.map((f) => [f * (c ? 1.004 : 1), T, 1]),
            S.secs,
          ),
          0,
          0.02,
        );
    }
  // faded at the very end, so a tail never stops: it is over
  for (const o of out) for (let i = 0, n = K.n(0.08); i < n; i++) o[o.length - 1 - i] *= i / n;
  return out;
}
