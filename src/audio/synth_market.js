// The sounds of the fish market (Fishmarket Rows): nets, sides of fish, ice, the sea in the drain, the auction clock. Same bricks as synth.js, which hands them
// in and takes the recipes back. Two rules, both from the owner's ears: weight before brightness, and no bell that would be tiresome the tenth time.
import { shellSfx } from './synth_shell.js';
import { signalSfx } from './synth_signal.js';
import { towerSfx } from './synth_tower.js';

const marketSfx = ({ tone, noise, bell, thump, crack, drive }) => ({
  /** the ferry's own horn, ten seconds before the water: reeds in brass, as low as they go, and the harbour giving it back. Its low note is the key of the level's tune */
  ship_horn(c, out, t, o) {
    const d = drive(c, out, 2.2),
      reed = (f, gain, detune) => tone(c, d, t, { type: 'sawtooth', f0: f * 0.97, f1: f, a: 0.16, d: 2.5, gain, lp: 520, detune });
    const reeds = [[58.27, 0.17], [87.3, 0.1], [116.5, 0.11], [174.6, 0.04]]; // prettier-ignore
    for (const [f, g] of reeds) for (const cents of [-5, 6]) reed(f, g, cents); // prettier-ignore
    noise(c, d, t, { dur: 2, a: 0.12, gain: 0.07, type: 'lowpass', f0: 700, f1: 260, q: 0.6, off: o.r() }); // (the steam in it)
    for (const f0 of [58.27, 116.5]) {
      tone(c, out, t + 0.62, { type: 'triangle', f0, a: 0.3, d: 2.4, gain: 0.06, lp: 300 });
      tone(c, out, t + 1.3, { type: 'triangle', f0, a: 0.3, d: 2.4, gain: 0.028, lp: 300 });
    }
    return 4.6;
  },
  /** tarred mesh paying out over your head: a breath that opens, the floats knocking as they come */
  net_fall(c, out, t, o) {
    noise(c, out, t, { dur: 0.55, a: 0.12, gain: 0.6, type: 'bandpass', f0: 420, f1: 1500, q: 0.8, off: o.r() });
    for (let i = 0; i < 6; i++) tone(c, out, t + 0.08 + i * 0.07 + o.r() * 0.03, { type: 'triangle', f0: 420 + 160 * o.r(), d: 0.05, gain: 0.2, lp: 1500 });
    return 0.7;
  },
  /** a hundredweight of wet net on stone: one flat slap, then every cork and lead of its edge */
  net_land(c, out, t, o) {
    const d = drive(c, out, 1.6);
    thump(c, d, t, 104, 38, 0.3, 0.6);
    noise(c, d, t, { dur: 0.16, gain: 0.5, type: 'lowpass', f0: 1500, f1: 300, q: 0.6, off: o.r() });
    for (let i = 0; i < 16; i++) {
      const f = 300 + o.r() * 520;
      tone(c, out, t + 0.02 + 0.32 * o.r() ** 1.5, { type: 'triangle', f0: f, f1: f * 0.85, d: 0.045, gain: 0.13, lp: 1700 });
    }
    noise(c, out, t + 0.08, { dur: 0.5, a: 0.06, gain: 0.1, type: 'bandpass', f0: 900, f1: 500, q: 0.8, off: o.r() });
    return 0.75;
  },
  /** a round into a side of fish: thick, wet, and the hook rings a little */
  side_slap(c, out, t, o) {
    thump(c, out, t, 150 + 20 * o.r(), 62, 0.13, 0.5);
    noise(c, out, t, { dur: 0.09, gain: 0.45, type: 'lowpass', f0: 1300, f1: 380, q: 0.8, off: o.r() });
    noise(c, out, t + 0.03, { dur: 0.12, a: 0.02, gain: 0.16, type: 'bandpass', f0: 700, f1: 1400, q: 1.4, off: o.r() });
    tone(c, out, t + 0.02, { type: 'triangle', f0: 610, f1: 590, d: 0.22, gain: 0.05, lp: 1600 });
    return 0.3;
  },
  /** ...and it comes off the hook: the hook springs back */
  side_off(c, out, t, o) {
    noise(c, out, t, { dur: 0.1, gain: 0.35, type: 'bandpass', f0: 800, f1: 400, q: 1, off: o.r() });
    for (const [f, g] of [[392, 0.16], [618, 0.09], [931, 0.04]]) tone(c, out, t + 0.02, { type: 'triangle', f0: f, f1: f * 0.98, d: 0.5, gain: g, lp: 1900 }); // prettier-ignore
    return 0.6;
  },
  /** a hundred kilos of halibut meets the boards */
  side_thud(c, out, t, o) {
    const d = drive(c, out, 1.8);
    thump(c, d, t, 88, 30, 0.34, 0.8);
    noise(c, d, t, { dur: 0.12, gain: 0.5, type: 'lowpass', f0: 1100, f1: 240, q: 0.7, off: o.r() });
    thump(c, out, t + 0.16, 70, 40, 0.14, 0.3);
    noise(c, out, t + 0.05, { dur: 0.3, a: 0.05, gain: 0.14, type: 'bandpass', f0: 520, f1: 1000, q: 1.2, off: o.r() });
    return 0.6;
  },
  /** a trolley goes by on the rail: two wheels over a joint */
  rail_joint(c, out, t, o) {
    for (const s of [0, 0.11]) {
      thump(c, out, t + s, 190, 110, 0.05, 0.22);
      noise(c, out, t + s, { dur: 0.03, gain: 0.12, type: 'bandpass', f0: 900 + 200 * o.r(), q: 1.6, off: o.r() });
    }
    tone(c, out, t, { type: 'triangle', f0: 233, f1: 220, a: 0.05, d: 0.35, gain: 0.05, lp: 700, vib: 4 });
    return 0.45;
  },
  /** a shot into ice: it answers from inside, down through the block */
  ice_crack(c, out, t, o) {
    crack(c, out, t, 0.5, o.r());
    noise(c, out, t, { dur: 0.05, gain: 0.3, type: 'bandpass', f0: 1900, f1: 900, q: 1.2, off: o.r() });
    const f = 880 + 240 * o.r();
    tone(c, out, t + 0.01, { type: 'triangle', f0: f, f1: f * 0.34, d: 0.22, gain: 0.3, lp: 2600 });
    for (let i = 0; i < 4; i++) noise(c, out, t + 0.04 + 0.16 * o.r(), { dur: 0.012, gain: 0.18, type: 'bandpass', f0: 1300 + 1200 * o.r(), q: 3, off: o.r() });
    return 0.35;
  },
  /** a stack of it goes: the split, the blocks over one another, the small stuff running away over the stones */
  ice_burst(c, out, t, o) {
    const d = drive(c, out, 1.9);
    crack(c, d, t, 0.6, o.r());
    thump(c, d, t, 116, 44, 0.26, 0.55);
    tone(c, d, t, { type: 'triangle', f0: 740, f1: 170, d: 0.3, gain: 0.2, lp: 2400 });
    for (let i = 0; i < 9; i++) {
      const at = t + 0.05 + i * 0.055 + 0.04 * o.r();
      thump(c, d, at, 230 + 120 * o.r(), 120, 0.05, 0.3 * (1 - i * 0.07));
      noise(c, d, at, { dur: 0.03, gain: 0.5 * (1 - i * 0.07), type: 'bandpass', f0: 1300 + 1300 * o.r(), q: 1.1, off: o.r() });
    }
    for (let i = 0; i < 14; i++) {
      const f = 1250 + 1350 * o.r();
      tone(c, out, t + 0.2 + 0.7 * o.r() ** 1.3, { type: 'sine', f0: f, f1: f * 0.96, d: 0.06, gain: 0.1 });
    }
    return 1.1;
  },
  /** what was in the ice draws the breath it never finished */
  thaw_gasp(c, out, t, o) {
    noise(c, out, t, { dur: 0.75, a: 0.4, gain: 0.8, type: 'bandpass', f0: 420, f1: 1150, q: 1.8, off: o.r() });
    tone(c, out, t + 0.12, { type: 'sawtooth', f0: 98, f1: 131, a: 0.3, d: 0.5, gain: 0.2, lp: 620, vib: 5 });
    tone(c, out, t + 0.12, { type: 'sawtooth', f0: 147, f1: 185, a: 0.35, d: 0.45, gain: 0.05, lp: 700, vib: 6 });
    return 1.2;
  },
  /** the weight goes down, the gate goes up, and then for four seconds there is nothing in the world but the sea */
  sluice_roar(c, out, t, o) {
    const d = drive(c, out, 1.7);
    for (let i = 0; i < 9; i++) noise(c, d, t + i * 0.042, { dur: 0.02, gain: 0.3, type: 'bandpass', f0: 950 + 260 * (i % 3), q: 2.4, off: o.r() }); // the chain
    thump(c, d, t + 0.4, 84, 30, 0.5, 0.85); // the gate against its stop
    noise(c, d, t + 0.35, { dur: 3.6, a: 0.7, gain: 0.62, type: 'lowpass', f0: 380, f1: 1050, q: 0.5, off: o.r() });
    noise(c, d, t + 0.5, { dur: 3.2, a: 1.1, gain: 0.26, type: 'bandpass', f0: 900, f1: 1900, q: 0.6, off: o.r() });
    for (let i = 0; i < 12; i++) thump(c, d, t + 0.7 + i * 0.24 + 0.1 * o.r(), 62 + 22 * o.r(), 30, 0.26, 0.34);
    return 5;
  },
  /** pulled too soon: the weight drops and finds no water to lift */
  sluice_dry(c, out, t, o) {
    thump(c, out, t, 150, 70, 0.12, 0.4);
    tone(c, out, t, { type: 'triangle', f0: 176, f1: 168, d: 0.5, gain: 0.14, lp: 900 });
    for (let i = 0; i < 5; i++) tone(c, out, t + 0.2 + i * 0.13 + 0.05 * o.r(), { type: 'sine', f0: 150 + 40 * o.r(), f1: 290, d: 0.09, gain: 0.13 });
    return 1;
  },
  /** the basin is full again: the float comes up under its board, two knocks and a settling of water */
  sluice_ready(c, out, t, o) {
    for (const [at, f] of [
      [0, 262],
      [0.19, 330],
    ]) {
      tone(c, out, t + at, { type: 'triangle', f0: f, f1: f * 0.97, d: 0.22, gain: 0.24, lp: 1500 });
      thump(c, out, t + at, f * 0.7, f * 0.5, 0.06, 0.25);
    }
    noise(c, out, t + 0.1, { dur: 0.8, a: 0.2, gain: 0.12, type: 'lowpass', f0: 700, f1: 300, q: 0.7, off: o.r() });
    return 1;
  },
  /** a ton of wood on its hinges, thrown open by the water or falling shut after it */
  flap_bang(c, out, t, o) {
    const d = drive(c, out, 1.6);
    tone(c, out, t, { type: 'sawtooth', f0: 130, f1: 84, a: 0.05, d: 0.2, gain: 0.07, lp: 520 });
    thump(c, d, t + 0.16, 98, 36, 0.3, 0.7);
    noise(c, d, t + 0.16, { dur: 0.1, gain: 0.4, type: 'bandpass', f0: 760, f1: 280, q: 0.8, off: o.r() });
    return 0.7;
  },
  /** somebody goes under */
  swept(c, out, t, o) {
    noise(c, out, t, { dur: 0.5, a: 0.02, gain: 0.5, type: 'lowpass', f0: 1700, f1: 300, q: 0.6, off: o.r() });
    thump(c, out, t, 120, 46, 0.24, 0.45);
    for (let i = 0; i < 9; i++) {
      const f = 170 + 150 * o.r();
      tone(c, out, t + 0.15 + i * 0.09 + 0.05 * o.r(), { type: 'sine', f0: f, f1: f * 1.9, d: 0.08, gain: 0.13 * (1 - i * 0.07) });
    }
    return 1.2;
  },
  /** ...and is put down on the stones, coughing up harbour */
  washed_up(c, out, t, o) {
    thump(c, out, t, 96, 40, 0.2, 0.5);
    noise(c, out, t, { dur: 1.3, a: 0.05, gain: 0.34, type: 'bandpass', f0: 900, f1: 380, q: 0.6, off: o.r() });
    for (let i = 0; i < 6; i++) tone(c, out, t + 0.5 + i * 0.17 + 0.08 * o.r(), { type: 'sine', f0: 700 + 300 * o.r(), f1: 950, d: 0.05, gain: 0.05 });
    return 1.6;
  },
  /** the auctioneer's bell: one round low stroke with a warm body, and it is over before it is a nuisance */
  lot_bell(c, out, t, o) {
    thump(c, out, t, 220, 150, 0.05, 0.3);
    bell(c, out, t, 293.7, { decay: 1.9, gain: 0.3, ratio: 2.4, index: 0.7 });
    bell(c, out, t, 146.8, { decay: 2.4, gain: 0.2, ratio: 1.5, index: 0.5 });
    tone(c, out, t, { type: 'sine', f0: 587, d: 0.7, gain: 0.06 });
    noise(c, out, t, { dur: 0.02, gain: 0.14, type: 'bandpass', f0: 1600, q: 1, off: o.r() });
    return 2.5;
  },
  /** struck again before it has stopped shaking: a hand on the bronze */
  lot_dull(c, out, t, o) {
    thump(c, out, t, 240, 150, 0.08, 0.4);
    tone(c, out, t, { type: 'triangle', f0: 288, f1: 280, d: 0.16, gain: 0.2, lp: 1000 });
    noise(c, out, t, { dur: 0.03, gain: 0.15, type: 'bandpass', f0: 1100, q: 1.2, off: o.r() });
    return 0.25;
  },
  /** a round off a tonne of brass: it does not mind */
  lot_clank(c, out, t, o) {
    noise(c, out, t, { dur: 0.03, gain: 0.35, type: 'bandpass', f0: 1700, q: 1.4, off: o.r() });
    for (const [f, g] of [[207, 0.2], [331, 0.12], [548, 0.06]]) tone(c, out, t, { type: 'triangle', f0: f, f1: f * 0.99, d: 0.6, gain: g, lp: 1700 }); // prettier-ignore
    return 0.7;
  },
  /** one chain gone, and all of it on the other: the links run out, then the long groan */
  lot_groan(c, out, t, o) {
    const d = drive(c, out, 1.5);
    for (let i = 0; i < 12; i++)
      noise(c, d, t + 0.05 + i * 0.034, { dur: 0.018, gain: 0.32 * (1 - i * 0.05), type: 'bandpass', f0: 1250 - 40 * i, q: 2.6, off: o.r() });
    tone(c, d, t + 0.2, { type: 'sawtooth', f0: 74, f1: 52, a: 0.25, d: 1.3, gain: 0.24, lp: 480, vib: 5 });
    tone(c, d, t + 0.34, { type: 'sawtooth', f0: 111, f1: 83, a: 0.2, d: 1, gain: 0.1, lp: 620, vib: 7 });
    thump(c, d, t + 0.46, 92, 40, 0.3, 0.6);
    return 1.9;
  },
  /** the great clock on the floor of the hall: the ground, the brass, the wheels, and its bell under it all saying its name once */
  lot_crash(c, out, t, o) {
    const d = drive(c, out, 2.4);
    thump(c, d, t, 78, 24, 0.7, 0.3);
    crack(c, d, t, 0.32, o.r());
    noise(c, d, t, { dur: 0.35, gain: 0.32, type: 'lowpass', f0: 2600, f1: 240, q: 0.5, off: o.r() });
    for (const [f, g, l] of [
      [98, 0.17, 2.4],
      [147, 0.13, 2.1],
      [233, 0.11, 1.7],
      [349, 0.07, 1.2],
    ])
      tone(c, out, t, { type: 'triangle', f0: f, f1: f * 0.985, d: l, gain: g, lp: 1300 });
    for (let i = 0; i < 18; i++) {
      const f = 420 + 900 * o.r();
      tone(c, out, t + 0.08 + 1.1 * o.r() ** 1.4, { type: 'triangle', f0: f, f1: f * 0.94, d: 0.07, gain: 0.1, lp: 2400 });
    }
    for (let i = 0; i < 5; i++) thump(c, out, t + 0.45 + i * (0.2 - i * 0.022), 86, 44, 0.12, 0.34 * (1 - i * 0.15)); // it rocks, and lies still
    noise(c, out, t + 0.1, { dur: 1.7, a: 0.25, gain: 0.13, type: 'lowpass', f0: 520, f1: 150, q: 0.6, off: o.r() });
    return 2.6;
  },
  /** the last seconds of the lot, on a wooden tongue */
  lot_tock(c, out, t, o) {
    thump(c, out, t, 340, 220, 0.045, 0.4);
    noise(c, out, t, { dur: 0.018, gain: 0.2, type: 'bandpass', f0: 1000, q: 1.8, off: o.r() });
    return 0.12;
  },
  /** going, going: the gavel, and a door that was only waiting to be paid */
  lot_sold(c, out, t, o) {
    for (const [at, g] of [
      [0, 0.5],
      [0.24, 0.5],
      [0.62, 0.85],
    ]) {
      thump(c, out, t + at, 260, 120, 0.09, g);
      tone(c, out, t + at, { type: 'triangle', f0: 415, f1: 330, d: 0.06, gain: 0.35 * g, lp: 1700 });
      noise(c, out, t + at, { dur: 0.03, gain: 0.5 * g, type: 'bandpass', f0: 1200, q: 1, off: o.r() });
    }
    thump(c, out, t + 0.95, 110, 60, 0.16, 0.5);
    noise(c, out, t + 0.95, { dur: 0.05, gain: 0.25, type: 'bandpass', f0: 800, q: 1.2, off: o.r() });
    return 1.3;
  },
  // ---- what a map's own `{ sound: name }` calls ----
  /** the gavel, once: wood on wood, and the bench under it */
  gavel(c, out, t, o) {
    thump(c, out, t, 260, 118, 0.1, 0.8);
    tone(c, out, t, { type: 'triangle', f0: 415, f1: 330, d: 0.06, gain: 0.28, lp: 1700 });
    noise(c, out, t, { dur: 0.03, gain: 0.42, type: 'bandpass', f0: 1200, q: 1, off: o.r() });
    noise(c, out, t + 0.03, { dur: 0.2, gain: 0.08, type: 'lowpass', f0: 500, f1: 160, off: o.r() });
    return 0.4;
  },
  /** a hoist runs: the motor takes the strain, the chain goes over its wheel link by link, and it stops against the beam */
  hoist(c, out, t, o) {
    tone(c, out, t, { type: 'sawtooth', f0: 52, f1: 74, a: 0.12, d: 1.15, gain: 0.16, lp: 260 });
    noise(c, out, t, { dur: 1.2, a: 0.15, gain: 0.12, type: 'lowpass', f0: 420, f1: 240, q: 1, off: o.r() });
    for (let i = 0; i < 9; i++)
      noise(c, out, t + 0.1 + i * 0.12, { dur: 0.02, gain: 0.16 + 0.05 * o.r(), type: 'bandpass', f0: 1100 + 260 * o.r(), q: 2, off: o.r() });
    thump(c, out, t + 1.22, 120, 52, 0.18, 0.6);
    return 1.5;
  },
  /** a rolling shutter goes up, somewhere below: slat after slat over the drum, faster and faster, and the last one hits the box */
  shutter_up(c, out, t, o) {
    let at = 0.1;
    thump(c, out, t, 150, 70, 0.1, 0.5);
    for (let i = 0; i < 17; i++) {
      noise(c, out, t + at, { dur: 0.035, gain: 0.2 + 0.012 * i, type: 'bandpass', f0: 620 + 42 * i, q: 1.3, off: o.r() });
      if (i % 2) thump(c, out, t + at, 190 + 5 * i, 110, 0.04, 0.16);
      at += 0.115 - 0.0045 * i;
    }
    noise(c, out, t + 0.1, { dur: at, a: 0.2, gain: 0.09, type: 'lowpass', f0: 500, f1: 900, q: 0.8, off: o.r() });
    thump(c, out, t + at + 0.03, 105, 44, 0.24, 0.8);
    noise(c, out, t + at + 0.03, { dur: 0.22, gain: 0.26, type: 'bandpass', f0: 760, f1: 420, q: 1, off: o.r() });
    return at + 0.6;
  },
  /** a toll heard through a wall: the great bell without its edge */
  toll(c, out, t, o) {
    tone(c, out, t, { f0: 58.3, a: 0.04, d: 3.2, gain: 0.26 });
    tone(c, out, t, { f0: 116.5, a: 0.03, d: 2.4, gain: 0.13, lp: 500 });
    tone(c, out, t, { f0: 139, a: 0.04, d: 1.8, gain: 0.05, lp: 500 });
    noise(c, out, t, { dur: 0.22, a: 0.02, gain: 0.05, type: 'lowpass', f0: 320, f1: 120, off: o.r() });
    return 3.8;
  },
});

/** what the levels with sounds of their own add to synth.js */
export const levelSfx = (kit) => ({ ...marketSfx(kit), ...signalSfx(kit), ...towerSfx(kit), ...shellSfx(kit) });
