// The sounds of the drowned chandlery: a hand pump that gets nowhere, the lamp's shot let loose in black water, and the plug. Same bricks as synth.js, which hands
// them in and takes the recipes back. Weight before brightness: the loudest thing in this level is water.
const gulp = (tone, c, out, t, f, g) => tone(c, out, t, { type: 'sine', f0: f, f1: f * 2.1, d: 0.11, gain: g });
export const cellarSfx = ({ tone, noise, bell, thump, crack, drive }) => ({
  /** the lamp's shot goes into the water: one flat clap, the whole pool boils and spits, and forty wicks catch */
  arc_wet(c, out, t, o) {
    const d = drive(c, out, 1.9);
    crack(c, d, t, 0.5, o.r());
    thump(c, d, t, 132, 34, 0.42, 0.8);
    tone(c, d, t, { type: 'sawtooth', f0: 110, f1: 55, d: 0.5, gain: 0.2, lp: 900, vib: 28 });
    for (let i = 0; i < 16; i++) {
      const at = t + 0.03 + 0.75 * o.r() ** 1.4;
      noise(c, out, at, { dur: 0.02 + 0.03 * o.r(), gain: 0.32, type: 'bandpass', f0: 700 + 1900 * o.r(), q: 2.2, off: o.r() });
    }
    noise(c, out, t + 0.04, { dur: 1.1, a: 0.05, gain: 0.3, type: 'lowpass', f0: 2100, f1: 320, q: 0.6, off: o.r() });
    for (let i = 0; i < 7; i++) gulp(tone, c, out, t + 0.25 + i * 0.12 + 0.07 * o.r(), 120 + 90 * o.r(), 0.12);
    return 1.5;
  },
  /** one stroke of the pump: the beam creaks over, the leather sucks, a bucket of the sea goes back into the sea */
  pump_stroke(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 92 + 8 * o.r(), f1: 118, a: 0.08, d: 0.2, gain: 0.06, lp: 640, vib: 9 });
    thump(c, out, t + 0.3, 120, 62, 0.12, 0.42);
    noise(c, out, t + 0.12, { dur: 0.3, a: 0.16, gain: 0.2, type: 'bandpass', f0: 380, f1: 760, q: 1.3, off: o.r() });
    noise(c, out, t + 0.42, { dur: 0.4, a: 0.05, gain: 0.2, type: 'lowpass', f0: 1200, f1: 420, q: 0.6, off: o.r() });
    return 0.9;
  },
  /** ...and the breath they take before they start again */
  pump_breath(c, out, t, o) {
    noise(c, out, t, { dur: 0.6, a: 0.3, gain: 0.2, type: 'bandpass', f0: 520, f1: 880, q: 1.5, off: o.r() });
    return 0.7;
  },
  /** the hook lets go: iron on brick, a hundred links over a wheel, the stone into the pool, and the drain draws its first breath in ninety years */
  plug_pull(c, out, t, o) {
    const d = drive(c, out, 1.9);
    for (const [f, g] of [[196, 0.26], [311, 0.15], [523, 0.07]]) tone(c, d, t, { type: 'triangle', f0: f, f1: f * 0.98, d: 0.7, gain: g, lp: 1900 }); // prettier-ignore
    thump(c, d, t, 170, 70, 0.1, 0.6);
    for (let i = 0; i < 26; i++) {
      const at = t + 0.05 + 1.3 * (i / 26) ** 0.72; // it runs faster and faster
      noise(c, d, at, { dur: 0.018, gain: 0.34, type: 'bandpass', f0: 820 + 260 * (i % 3), q: 2.4, off: o.r() });
    }
    thump(c, d, t + 0.74, 74, 24, 0.7, 0.85); // the stone meets the water
    noise(c, d, t + 0.74, { dur: 1.2, a: 0.03, gain: 0.55, type: 'lowpass', f0: 1900, f1: 260, q: 0.5, off: o.r() });
    thump(c, d, t + 1.4, 52, 26, 0.5, 0.7); // and the floor under it
    tone(c, d, t + 0.35, { type: 'sine', f0: 46, f1: 92, a: 0.3, d: 0.8, gain: 0.5 }); // the hole, sucking
    for (let i = 0; i < 10; i++) gulp(tone, c, out, t + 0.9 + i * 0.16 + 0.08 * o.r(), 70 + 60 * o.r(), 0.2);
    return 3;
  },
  /** two seconds of all that water going down one hole; they are laid over one another for as long as it lasts (cellarsounds.js) */
  drain_run(c, out, t, o) {
    const d = drive(c, out, 1.5);
    noise(c, d, t, { dur: 2.7, a: 0.9, gain: 0.5, type: 'lowpass', f0: 420, f1: 540, q: 0.6, off: o.r() });
    noise(c, d, t, { dur: 2.6, a: 1, gain: 0.16, type: 'bandpass', f0: 900, f1: 1200, q: 0.7, off: o.r() });
    for (let i = 0; i < 6; i++) gulp(tone, c, out, t + 0.3 + i * 0.36 + 0.2 * o.r(), 64 + 70 * o.r(), 0.13);
    return 2.8;
  },
  /** the last of it: a throat cleared under the town. Then nothing at all, and then it drips */
  plug_dry(c, out, t, o) {
    const d = drive(c, out, 2);
    for (let i = 0; i < 9; i++) {
      const at = t + 0.02 + 1.25 * (i / 9) ** 1.2;
      tone(c, d, at, { type: 'sawtooth', f0: 58 + 12 * o.r(), f1: 96 + 6 * i, d: 0.13, gain: 0.2, lp: 420 + 60 * i });
      noise(c, d, at, { dur: 0.1, a: 0.03, gain: 0.32, type: 'bandpass', f0: 360 + 90 * i, f1: 700 + 120 * i, q: 1.6, off: o.r() });
    }
    tone(c, out, t + 1.3, { type: 'sine', f0: 180, f1: 60, d: 0.3, gain: 0.3 });
    for (const at of [2.1, 2.55, 3.4]) gulp(tone, c, out, t + at, 620 + 120 * o.r(), 0.08);
    bell(c, out, t + 1.45, 73.4, { decay: 2.4, gain: 0.12, ratio: 1.5, index: 0.5 }); // the bell over the hole has heard it
    return 4;
  },
  /** a drop, somewhere in the dark */
  cellar_drip(c, out, t, o) {
    gulp(tone, c, out, t, 520 + 380 * o.r(), 0.1);
    if (o.r() < 0.5) gulp(tone, c, out, t + 0.16, 760 + 200 * o.r(), 0.04);
    return 0.4;
  },
});
