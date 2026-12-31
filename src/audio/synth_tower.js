// The sounds of the Bell Tower of St. Orrin (choir.js). Same bricks as synth.js, which hands them in and takes the recipes back. Weight before brightness, nothing slides
// like a ray gun, and nothing here rings like the small bell of level 1: that one always means that a pod opens (the owner's rule). Bronze in this tower is dead bronze.
export const towerSfx = ({ tone, noise, thump, crack, drive }) => {
  /** a hoop of metal as big as a cart wheel: partials that do not agree with each other, damped, so that it clangs and does not sing */
  const hoop = (c, out, t, f, d, gain) => {
    for (const [k, g, l] of [
      [1, 1, 1],
      [1.47, 0.6, 0.7],
      [2.09, 0.45, 0.5],
      [2.76, 0.28, 0.35],
      [3.61, 0.16, 0.2],
    ])
      tone(c, out, t, { type: 'triangle', f0: f * k, d: d * l, gain: gain * g, lp: 2400 });
  };
  /** wet fibre giving way: a run of small dull rips, close together at the end */
  const rip = (c, out, t, o, n, sec, gain) => {
    for (let i = 0; i < n; i++)
      noise(c, out, t + sec * (i / n) ** 0.6, {
        dur: 0.03 + 0.03 * o.r(),
        a: 0.001,
        gain: gain * (0.5 + 0.5 * o.r()),
        type: 'bandpass',
        f0: 420 + 900 * o.r(),
        f1: 260,
        q: 1.1,
        off: o.r(),
      });
  };
  return {
    /** the root as thick as a man is cut through: the blow, the strands going one after another, and the whole tower taking the weight */
    root_cut(c, out, t, o) {
      const d = drive(c, out, 2.4);
      thump(c, d, t, 120, 40, 0.2, 0.8);
      rip(c, d, t + 0.05, o, 22, 0.75, 0.5);
      crack(c, d, t + 0.8, 0.7, o.r());
      thump(c, d, t + 0.8, 86, 30, 0.45, 0.9);
      noise(c, out, t + 0.85, { dur: 1.6, a: 0.25, gain: 0.2, type: 'lowpass', f0: 420, f1: 120, q: 0.8, off: o.r() });
      for (const f of [41, 61.7]) tone(c, out, t + 0.85, { type: 'sawtooth', f0: f, a: 0.2, d: 1.5, gain: 0.09, lp: 260 }); // (timbers, five floors of them)
      return 2.7;
    },
    /** one of his gold bands springs open, drops, stands: a crack, the air, a ton of metal on its edge, and it rocks till it is still */
    band_off(c, out, t, o) {
      const d = drive(c, out, 2);
      crack(c, d, t, 0.6, o.r());
      hoop(c, d, t, 196, 0.4, 0.14);
      noise(c, out, t + 0.06, { dur: 0.4, a: 0.3, gain: 0.16, type: 'bandpass', f0: 300, f1: 900, q: 0.7, off: o.r() });
      const land = t + 0.45;
      thump(c, d, land, 105, 32, 0.4, 1);
      noise(c, d, land, { dur: 0.09, gain: 0.55, type: 'lowpass', f0: 1800, f1: 400, q: 0.6, off: o.r() });
      hoop(c, d, land, 131, 0.95, 0.24);
      for (let i = 0; i < 5; i++) {
        const at = land + 0.3 + i * (0.17 - i * 0.018);
        hoop(c, out, at, 148 + 9 * (i % 2), 0.22, 0.1 * (1 - i * 0.16));
        thump(c, out, at, 90, 50, 0.08, 0.3 * (1 - i * 0.17));
      }
      return 2.2;
    },
    /** he comes down: thirteen metres of falling, all at once */
    he_lands(c, out, t, o) {
      const d = drive(c, out, 2.8);
      thump(c, d, t, 98, 22, 0.95, 1.2);
      thump(c, d, t + 0.05, 58, 26, 0.7, 0.8);
      noise(c, d, t, { dur: 0.32, gain: 0.7, type: 'lowpass', f0: 2600, f1: 240, q: 0.5, off: o.r() });
      rip(c, d, t + 0.03, o, 14, 0.3, 0.5); // (the bud goes flat under him)
      hoop(c, out, t + 0.05, 87, 1.1, 0.13); // (the great bell over the floor feels it)
      for (let i = 0; i < 16; i++)
        noise(c, out, t + 0.35 + 1.5 * o.r() ** 1.5, {
          dur: 0.03,
          a: 0.001,
          gain: 0.12 + 0.14 * o.r(),
          type: 'bandpass',
          f0: 300 + 900 * o.r(),
          q: 1.8,
          off: o.r(),
        });
      noise(c, out, t + 0.2, { dur: 2, a: 0.3, gain: 0.13, type: 'lowpass', f0: 600, f1: 140, q: 0.6, off: o.r() }); // (dust)
      return 2.9;
    },
    /** a bell of the stair is broken: a cracked clang that chokes at once, bronze petals on stone, and its root goes slack */
    bell_dead(c, out, t, o) {
      const d = drive(c, out, 2.2);
      crack(c, d, t, 0.55, o.r());
      thump(c, d, t, 140, 48, 0.2, 0.8);
      hoop(c, d, t, 233, 0.36, 0.26);
      hoop(c, d, t + 0.004, 247, 0.3, 0.18); // (two halves, a little apart: that is what cracked sounds like)
      for (let i = 0; i < 5; i++) hoop(c, out, t + 0.22 + i * 0.1 + 0.05 * o.r(), 270 + 130 * o.r(), 0.13, 0.09);
      rip(c, out, t + 0.12, o, 7, 0.2, 0.3);
      thump(c, out, t + 0.55, 80, 38, 0.24, 0.55); // (the root against the wall)
      return 1.1;
    },
    /** and while he is awake the root comes out of him */
    root_torn(c, out, t, o) {
      const d = drive(c, out, 2.4);
      rip(c, d, t, o, 16, 0.32, 0.6);
      crack(c, d, t + 0.33, 0.5, o.r());
      thump(c, d, t + 0.33, 128, 36, 0.35, 0.95);
      noise(c, d, t + 0.34, { dur: 0.4, a: 0.01, gain: 0.3, type: 'lowpass', f0: 900, f1: 180, q: 0.9, off: o.r() });
      return 0.9;
    },
    /** he calls out of the iron: straps bend, hold, and three rivets go */
    iron_wrench(c, out, t, o) {
      const d = drive(c, out, 2.6);
      for (const [f, at, g] of [
        [92, 0, 0.13],
        [138, 0.02, 0.08],
        [185, 0.1, 0.05],
      ])
        tone(c, d, t + at, { type: 'sawtooth', f0: f, f1: f * 1.07, a: 0.12, d: 0.55, gain: g, lp: 900, vib: 9 });
      noise(c, d, t, { dur: 0.6, a: 0.3, gain: 0.16, type: 'bandpass', f0: 700, f1: 980, q: 3, off: o.r() });
      for (const at of [0.62, 0.78, 0.9]) {
        crack(c, d, t + at, 0.45, o.r());
        thump(c, d, t + at, 130, 60, 0.12, 0.7);
        hoop(c, out, t + at, 174 + 30 * o.r(), 0.24, 0.13);
      }
      return 1.4;
    },
  };
};
