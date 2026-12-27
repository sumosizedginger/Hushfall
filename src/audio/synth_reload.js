// THE RELOADS, as you hear them: one sound for every step of engine/clips.js. Three rules. What the hand does is heard when it does it. Metal that moves is thin and
// bright, metal that arrives is low and short. The LAST sound of every reload is the hardest one, so the ear knows the gun is ready without a look down.
export const reloadSfx = ({ tone, noise, bell, thump }) => {
  /** a small part catching: a tick of noise and the pitch of the part */
  const tick = (c, out, t, o, f, gain = 0.3, dur = 0.022) => {
    noise(c, out, t, { dur, a: 0.0008, gain, type: 'bandpass', f0: f * (0.96 + 0.08 * o.r()), q: 2.2, off: o.r() });
    tone(c, out, t, { type: 'triangle', f0: f * 0.62, d: 0.02, gain: gain * 0.3 });
  };
  /** steel meeting steel with weight behind it */
  const clack = (c, out, t, o, f, low, gain = 0.6) => {
    noise(c, out, t, { dur: 0.045, a: 0.001, gain, type: 'bandpass', f0: f * (0.96 + 0.08 * o.r()), q: 1.6, off: o.r() });
    noise(c, out, t, { dur: 0.012, a: 0.0005, gain: gain * 0.5, type: 'highpass', f0: 3800, off: o.r() });
    thump(c, out, t + 0.004, low, low * 0.5, 0.1, gain * 0.7);
    tone(c, out, t + 0.002, { f0: f * 1.31, d: 0.07, gain: gain * 0.07 });
    tone(c, out, t + 0.002, { f0: f * 1.93, d: 0.045, gain: gain * 0.045 });
  };
  /** one thing sliding along another */
  const scrape = (c, out, t, o, f0, f1, dur, gain = 0.16) => noise(c, out, t, { dur, a: dur * 0.35, gain, type: 'bandpass', f0, f1, q: 2.4, off: o.r() });
  /** the hand at the belt: cloth and leather */
  const cloth = (c, out, t, o, gain = 0.07) => noise(c, out, t, { dur: 0.14, a: 0.05, gain, type: 'bandpass', f0: 620, f1: 980, q: 0.8, off: o.r() });
  /** a palm on metal */
  const smack = (c, out, t, o, gain = 0.5) => {
    noise(c, out, t, { dur: 0.03, a: 0.001, gain, type: 'lowpass', f0: 1700, q: 0.6, off: o.r() });
    thump(c, out, t, 190, 90, 0.07, gain * 0.8);
  };
  const shut = (f, low, gain) => (c, out, t, o) => (clack(c, out, t, o, f, low, gain), tick(c, out, t + 0.035, o, f * 1.5, gain * 0.3), 0.25);
  return {
    // scattergun: the lever, the drop of the barrels, two empties, two thumbs of brass, the flick
    rl_break(c, out, t, o) {
      tick(c, out, t, o, 2600, 0.28);
      clack(c, out, t + 0.03, o, 1150, 165, 0.5);
      return 0.25;
    },
    rl_eject(c, out, t, o) {
      for (let i = 0; i < 2; i++) {
        tone(c, out, t + i * 0.03, { type: 'triangle', f0: 520 + 60 * o.r(), f1: 330, d: 0.05, gain: 0.16 }); // hollow card and brass
        noise(c, out, t + i * 0.03, { dur: 0.03, gain: 0.14, type: 'bandpass', f0: 1500, q: 1.4, off: o.r() });
      }
      return 0.15;
    },
    rl_shell(c, out, t, o) {
      scrape(c, out, t, o, 900, 1500, 0.05, 0.14);
      noise(c, out, t + 0.035, { dur: 0.03, a: 0.001, gain: 0.42, type: 'bandpass', f0: 1250 + 160 * o.r(), q: 1.8, off: o.r() });
      thump(c, out, t + 0.037, 260, 150, 0.05, 0.3);
      return 0.14;
    },
    rl_shut: shut(1500, 150, 0.85),
    // flare cannon: a brass lid, the burnt husk, a thumb and a spring
    rl_gate: (c, out, t, o) => (tick(c, out, t, o, 2100, 0.34), tone(c, out, t + 0.005, { f0: 2350, d: 0.12, gain: 0.04 }), 0.16),
    rl_husk(c, out, t, o) {
      scrape(c, out, t, o, 520, 380, 0.1, 0.24);
      tone(c, out, t + 0.05, { type: 'triangle', f0: 300, f1: 210, d: 0.07, gain: 0.14 });
      return 0.2;
    },
    rl_flare(c, out, t, o) {
      scrape(c, out, t, o, 480, 760, 0.06, 0.22);
      tone(c, out, t + 0.02, { type: 'triangle', f0: 340 + 30 * o.r(), f1: 520, d: 0.07, gain: 0.1 }); // the spring takes it
      thump(c, out, t + 0.05, 230, 130, 0.07, 0.42);
      tick(c, out, t + 0.055, o, 1700, 0.26);
      return 0.18;
    },
    rl_gate_shut: shut(1900, 190, 0.62),
    // riveter: a drum is a heavy thing full of small ones
    rl_drum_off(c, out, t, o) {
      tick(c, out, t, o, 1800, 0.34);
      scrape(c, out, t + 0.01, o, 700, 420, 0.13, 0.3);
      for (let i = 0; i < 5; i++) tick(c, out, t + 0.04 + 0.12 * o.r(), o, 2600 + 900 * o.r(), 0.08, 0.012);
      return 0.25;
    },
    rl_drum_on(c, out, t, o) {
      clack(c, out, t, o, 820, 118, 0.7);
      for (let i = 0; i < 6; i++) tick(c, out, t + 0.02 + 0.1 * o.r(), o, 2500 + 1100 * o.r(), 0.09, 0.012);
      return 0.25;
    },
    rl_slap: (c, out, t, o) => (smack(c, out, t, o, 0.6), tick(c, out, t + 0.02, o, 1650, 0.4), 0.18),
    rl_crank(c, out, t, o) {
      for (let i = 0; i < 6; i++) tick(c, out, t + i * 0.026, o, 1500 + i * 130, 0.2 + i * 0.03, 0.014); // the ratchet, quicker than the hand
      clack(c, out, t + 0.17, o, 1450, 150, 0.7);
      return 0.35;
    },
    // carbine: the smallest, sharpest parts of all
    rl_mag_out: (c, out, t, o) => (tick(c, out, t, o, 2300, 0.36), scrape(c, out, t + 0.01, o, 1300, 800, 0.08, 0.2), 0.16),
    rl_mag_in: (c, out, t, o) => (scrape(c, out, t, o, 800, 1300, 0.05, 0.2), clack(c, out, t + 0.03, o, 1500, 190, 0.5), 0.2),
    rl_handle_back: (c, out, t, o) => (scrape(c, out, t, o, 1000, 1900, 0.09, 0.3), tick(c, out, t + 0.08, o, 1900, 0.36), 0.18),
    rl_handle_fwd: shut(1750, 170, 0.8),
    // harpoon: a long action, oil and iron
    rl_bolt_back(c, out, t, o) {
      tick(c, out, t, o, 1500, 0.3);
      scrape(c, out, t + 0.01, o, 520, 900, 0.12, 0.3);
      thump(c, out, t + 0.12, 180, 95, 0.08, 0.35);
      return 0.25;
    },
    rl_dart(c, out, t, o) {
      tone(c, out, t, { f0: 1900 + 140 * o.r(), d: 0.16, gain: 0.05 }); // the shaft rings against the rest
      tone(c, out, t, { f0: 2870 + 160 * o.r(), d: 0.1, gain: 0.03 });
      noise(c, out, t + 0.02, { dur: 0.035, a: 0.001, gain: 0.42, type: 'bandpass', f0: 980, q: 1.8, off: o.r() });
      thump(c, out, t + 0.022, 210, 110, 0.07, 0.36);
      return 0.2;
    },
    rl_bolt_fwd(c, out, t, o) {
      scrape(c, out, t, o, 900, 520, 0.05, 0.3);
      clack(c, out, t + 0.04, o, 1250, 125, 0.85);
      tick(c, out, t + 0.1, o, 2100, 0.3);
      return 0.3;
    },
    // the lamp: it dies when the cell comes out, and the new one brings it back
    rl_cell_off(c, out, t, o) {
      tick(c, out, t, o, 1400, 0.3);
      tone(c, out, t, { type: 'sawtooth', f0: 220, f1: 42, d: 0.34, gain: 0.13, lp: 900 });
      scrape(c, out, t + 0.02, o, 600, 380, 0.1, 0.2);
      return 0.45;
    },
    rl_cell_on: (c, out, t, o) => (clack(c, out, t, o, 760, 130, 0.55), tone(c, out, t + 0.02, { type: 'sine', f0: 90, f1: 130, d: 0.2, gain: 0.12 }), 0.3),
    rl_cell_lock: (c, out, t, o) => (scrape(c, out, t, o, 700, 1100, 0.04, 0.2), clack(c, out, t + 0.03, o, 1350, 170, 0.62), 0.2),
    rl_light(c, out, t, o) {
      for (const at of [0, 0.1, 0.18]) noise(c, out, t + at, { dur: 0.03, gain: 0.26, type: 'highpass', f0: 2600, off: o.r() }); // it catches, loses it, catches
      tone(c, out, t + 0.02, { type: 'sawtooth', f0: 70, f1: 220, a: 0.12, d: 0.3, gain: 0.13, lp: 1300 });
      bell(c, out, t + 0.18, 1320, { decay: 0.4, gain: 0.07, ratio: 2.01, index: 0.8 });
      return 0.65;
    },
    // the rocket guns: weight
    rl_rocket(c, out, t, o) {
      scrape(c, out, t, o, 340, 520, 0.12, 0.34);
      thump(c, out, t + 0.02, 150, 90, 0.1, 0.36);
      return 0.25;
    },
    rl_ram: (c, out, t, o) => (smack(c, out, t, o, 0.6), clack(c, out, t + 0.012, o, 620, 92, 0.7), 0.25),
    rl_bomb(c, out, t, o) {
      // it slides all the way down the bell...
      noise(c, out, t, { dur: 0.26, a: 0.03, gain: 0.3, type: 'bandpass', f0: 420, f1: 210, q: 3, off: o.r() });
      tone(c, out, t + 0.02, { type: 'triangle', f0: 260, f1: 120, d: 0.24, gain: 0.08 });
      return 0.32;
    },
    rl_bomb_lands(c, out, t, o) {
      // ...and the bell says so
      thump(c, out, t, 96, 44, 0.3, 0.8);
      bell(c, out, t, 233, { decay: 0.7, gain: 0.12, ratio: 2.76, index: 1.3 });
      noise(c, out, t, { dur: 0.05, gain: 0.3, type: 'lowpass', f0: 900, off: o.r() });
      return 0.8;
    },
    rl_catch: shut(980, 105, 0.9),
    // what was thrown away reaches the floor
    rl_floor(c, out, t, o) {
      clack(c, out, t, o, 700, 120, 0.24);
      tick(c, out, t + 0.13, o, 1300, 0.12);
      tick(c, out, t + 0.21, o, 1500, 0.07);
      return 0.3;
    },
    rl_cloth: (c, out, t, o) => (cloth(c, out, t, o), 0.2),
  };
};
