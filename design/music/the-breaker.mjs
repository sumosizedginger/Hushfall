// THE BREAKER, written for the Signal House beside Go Ahead (2026-12-29). The owner liked Go Ahead "just a little bit better" (2026-12-30), so this one waits for a later level.
// To put it in: a file of its own in src/audio like theme_goahead.js, its name into E1_THEMES (themes_e1.js), its band into src/audio/bandroom.js. Ask before it is used.
const barsOf = (m) => (s) =>
  s.split('|').map((b) => {
    const w = b.trim().split(/\s+/),
      o = [];
    for (let i = 0; i < w.length; i += 2) o.push([w[i] === '-' ? null : w[i], Number(w[i + 1])]);
    const t = o.reduce((a, x) => a + x[1], 0);
    if (Math.abs(t - m) > 1e-6) throw new Error('bar of ' + t + ': ' + b);
    return o;
  });
const bars = barsOf(4),
  tune = (s) => bars(s).flat(),
  chords = (s) => s.split('|').map((c) => c.trim().split(/\s+/));
const up = (s, k = 1) => s.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (+o + k)),
  some = (s, a, b) => s.split('|').slice(a, b).join('|');

// THE BREAKER: E minor with a step that is too low. Something heavy creeps down a stair, stops, and does it again nearer; over it the low men sing one long line.
const BR =
  'E2 .5 E2 .5 - .5 G2 .5 F#2 .5 F2 1 E2 .5 | E2 .5 E2 .5 - .5 Bb2 .5 A2 .5 G2 1 E2 .5 | C2 .5 C2 .5 - .5 E2 .5 Eb2 .5 D2 1 C2 .5 | B1 .5 B1 .5 - .5 D#2 .5 F#2 .5 A2 1 B2 .5';
const BA =
  'B3 1.5 C4 .5 B3 2 | G3 1 A3 1 B3 2 | E4 1.5 D4 .5 C4 2 | B3 3 - 1 | C4 1.5 B3 .5 A3 1 G3 1 | B3 1.5 A3 .5 G3 1 E3 1 | F3 1 A3 1 C4 1 A3 1 | B3 3 - 1';
const BB =
  'E4 2 G4 1 F#4 1 | E4 1.5 D4 .5 B3 2 | C4 1 E4 1 A4 2 | G4 1.5 F#4 .5 D4 2 | E4 1 G4 1 B4 2 | A4 1.5 G4 .5 E4 2 | F4 1 A4 1 G4 1 F4 1 | F#4 2 D#4 1 B3 1';
const BAc = chords('E2 B2 E3 G3 | E2 B2 E3 G3 | C2 G2 C3 E3 | B1 F#2 B2 D#3 | A1 E2 A2 C3 | E2 B2 E3 G3 | F2 C3 F3 A3 | B1 F#2 B2 D#3'),
  BBc = chords('E2 B2 E3 G3 | G1 D3 G3 B3 | A1 E2 A2 C3 | G1 D3 G3 B3 | E2 B2 E3 G3 | C2 G2 C3 E3 | F2 C3 F3 A3 | B1 F#2 B2 D#3');
const STEP = 'x.x...x.x.x.....';
export const breaker = {
  name: 'breaker',
  calm: {
    bpm: 100,
    meter: 4,
    bell: null,
    voices: { mel: 'monks', pad: 'cello', melGain: 0.22, padGain: 0.3 },
    phrases: [
      {
        mel: tune(some(BR, 0, 2)),
        chords: BAc.slice(0, 2),
        voices: { mel: 'cello', melGain: 0.26 },
        lines: [{ voice: 'piano', gain: 0.22, pan: 0.2, mel: tune(some(BR, 0, 2)) }],
        drums: { kick: STEP, clank: '..............o.' },
        bass: STEP,
        rest: 0,
      },
      {
        mel: tune(BA),
        chords: BAc,
        lines: [{ voice: 'cello', gain: 0.18, pan: 0.25, mel: tune(BR + '|' + BR) }],
        drums: { kick: STEP, snap: '....o.......x...' },
        bass: STEP,
        rest: 0,
      },
      {
        mel: tune(BB),
        chords: BBc,
        voices: { mel: 'strings', melGain: 0.125 },
        lines: [{ voice: 'horn', gain: 0.08, pan: -0.3, mel: tune('E3 4 | G3 4 | A3 4 | B3 4 | G3 4 | E3 4 | F3 4 | D#3 4') }],
        drums: { kick: 'x.....x.x.......', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'x.x...x.x.x...x.',
        rest: 0,
      },
      {
        mel: tune(BA),
        chords: BAc,
        voices: { melGain: 0.24 },
        lines: [
          { voice: 'horn', gain: 0.1, pan: -0.3, mel: tune(up(BA, 0)) },
          { voice: 'piano', gain: 0.15, pan: 0.3, mel: tune(BR + '|' + BR) },
        ],
        drums: { kick: 'x.x...x.x.x...x.', stamp: 'x.......x.......', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' },
        bass: STEP,
        rest: 0,
      },
    ],
  },
  battle: {
    bpm: 144,
    meter: 4,
    roots: [...BAc, ...BBc].map((c) => c[0]),
    chords: {
      E2: ['E3', 'G3', 'B3'],
      C2: ['C3', 'E3', 'G3'],
      B1: ['B2', 'D#3', 'F#3'],
      A1: ['A2', 'C3', 'E3'],
      F2: ['F3', 'A3', 'C4'],
      G1: ['G2', 'B2', 'D3'],
    },
    lead: [...bars(BA), ...bars(BB)],
    band: [
      {
        lead: 'horn',
        gain: 0.17,
        double: ['monks', -1, 0.2],
        stabs: 'x.x...x.........',
        drums: { taiko: 'X.X...X.X.X.....', kick: 'X.X...X.X.X...x.', snap: '....X.......X..o', hat: 'x.o.x.o.x.o.x.o.', clank: '..............x.' },
        bass: 'X.X.xxX.X.X.xxX.',
      },
      {
        lead: 'rust',
        gain: 0.2,
        double: ['monks', -1, 0.2],
        stabs: 'x.....x...x.....',
        drums: { taiko: 'X.....X...X...X.', kick: 'X.x.X.x.X.x.X.x.', snap: '....X.......X.xx', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'X.xxX.xxX.xxX.xx',
      },
      {
        lead: 'brass',
        gain: 0.085,
        double: ['cello', -1, 0.15],
        arp: ['spicc', '0121012101210121', 0.05],
        drums: { taiko: 'X.X...X.X.X...X.', kick: 'X.X.X.X.X.X.X.X.', snap: '....X..o....X.xx', hat: 'x.o.x.o.x.o.x.o.', clank: '......x.......x.' },
        bass: 'X.X.xxX.X.X.xxX.',
      },
    ],
    bell: 'E2',
    killBell: 'B1',
    ringBell: 'E2',
    clear: ['E2', 'B2', 'E3', 'G3', 'B3'],
  },
};
