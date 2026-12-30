// The Mender's shells (src/engine/shell.js): glass, thick and old, the kind a clock stands under. Put on: it settles with a low rim note. Hit: it knocks. Broken: a plate
// going, weight first and the pieces after it. No high ringing: the ear has to live with six of these in one fight.
export const shellSfx = ({ tone, noise, thump }) => ({
  shell_on(c, out, t, o) {
    for (const [f, g] of [[392, 0.09], [587, 0.05], [1046, 0.016]]) tone(c, out, t, { type: 'sine', f0: f, a: 0.05, d: 0.55, gain: g }); // prettier-ignore
    noise(c, out, t, { dur: 0.16, a: 0.05, gain: 0.05, type: 'bandpass', f0: 900, f1: 1500, q: 1.2, off: o.r() });
    return 0.7;
  },
  shell_hit(c, out, t, o) {
    const up = 0.94 + 0.12 * o.r();
    for (const [f, g] of [[510, 0.16], [1190, 0.07], [1910, 0.025]]) tone(c, out, t, { type: 'triangle', f0: f * up, d: 0.09, gain: g, lp: 3200 }); // prettier-ignore
    return 0.15;
  },
  shell_break(c, out, t, o) {
    thump(c, out, t, 190, 80, 0.09, 0.4);
    noise(c, out, t, { dur: 0.09, gain: 0.42, type: 'bandpass', f0: 2300, f1: 1300, q: 0.6, off: o.r() });
    for (let i = 0; i < 9; i++) {
      const at = t + 0.03 + 0.4 * o.r() ** 1.6;
      tone(c, out, at, { type: 'triangle', f0: 700 + 1500 * o.r(), d: 0.05 + 0.05 * o.r(), gain: 0.07 * (1 - i / 14), lp: 3400 });
    }
    return 0.6;
  },
});
