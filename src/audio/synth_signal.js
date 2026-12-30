// The sounds of Signal House (level 6 next door has the sea, this one has the current): iron contacts that close one after another, and what a cable says to water.
// Same bricks as synth.js, which hands them in and takes the recipes back. Weight before brightness, and nothing slides: a note that slides is a ray gun.
export const signalSfx = ({ tone, noise, thump, crack, drive }) => {
  /** one contact as big as a fist closing: iron on copper, and the box it sits in */
  const contact = (c, out, t, o, gain = 1) => {
    const d = drive(c, out, 1.8);
    thump(c, d, t, 132, 58, 0.12, 0.55 * gain);
    noise(c, d, t, { dur: 0.035, gain: 0.5 * gain, type: 'bandpass', f0: 1500, f1: 900, q: 0.9, off: o.r() });
    for (const [f, g] of [[312, 0.12], [508, 0.07], [845, 0.035]]) tone(c, out, t + 0.004, { type: 'triangle', f0: f, d: 0.16, gain: g * gain, lp: 2200 }); // prettier-ignore
  };
  /** mains hum: it is there, it stays a while, it settles into the room */
  const hum = (c, out, t, a, d, gain) => {
    for (const [f, g] of [[50, 1], [100, 0.8], [150, 0.35], [300, 0.12]]) tone(c, out, t, { type: 'sawtooth', f0: f, a, d, gain: gain * g, lp: 420 }); // prettier-ignore
  };
  return {
    /** a wing of the house takes the current: the switch, then its lamps' contacts one after the other, further off each time, and the hum that stays */
    wing_on(c, out, t, o) {
      contact(c, out, t, o, 1.15);
      for (let i = 0; i < 4; i++) contact(c, out, t + 0.34 + i * 0.27, o, 0.72 - i * 0.12);
      hum(c, out, t + 0.3, 0.5, 2.3, 0.075);
      // the glass of the lamps and valves warming: small dry ticks
      for (let i = 0; i < 9; i++) tone(c, out, t + 0.5 + 1.5 * o.r(), { type: 'triangle', f0: 1050 + 700 * o.r(), d: 0.03, gain: 0.035, lp: 2600 });
      return 3;
    },
    /** all the lamps of the loft at once: the same, and the light lands like a blow */
    glare(c, out, t, o) {
      const d = drive(c, out, 2.4);
      contact(c, out, t, o, 1.3);
      thump(c, d, t + 0.05, 92, 34, 0.5, 0.85);
      noise(c, d, t + 0.05, { dur: 0.3, gain: 0.42, type: 'lowpass', f0: 2600, f1: 380, q: 0.6, off: o.r() });
      hum(c, d, t + 0.06, 0.03, 2.1, 0.09);
      return 2.4;
    },
    /** the current in the water: it cracks where it finds somebody, and the whole floor buzzes under that */
    jolt(c, out, t, o) {
      const d = drive(c, out, 2.6);
      for (let i = 0; i < 5; i++) crack(c, d, t + i * 0.045 + 0.02 * o.r(), 0.3 - 0.04 * i, o.r());
      hum(c, d, t, 0.01, 0.3, 0.11);
      noise(c, out, t + 0.03, { dur: 0.32, a: 0.02, gain: 0.2, type: 'lowpass', f0: 1200, f1: 420, q: 0.7, off: o.r() }); // (the water jumps)
      return 0.55;
    },
    /** the breaker throws itself out */
    breaker_out(c, out, t, o) {
      contact(c, out, t, o, 1);
      contact(c, out, t + 0.09, o, 0.5);
      return 0.4;
    },
  };
};
