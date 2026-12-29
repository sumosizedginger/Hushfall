// TWO HUNDRED ABOARD, a tune with the owner's yes (2026-12-29: "I've got two tunes I like 5 and 4 ... just save 5 for a different level"). It is not in the game yet: it waits
// for a level that wants a shanty with every boot in it. To put it in: its notes into src/audio/themes_e1.js (E1_THEMES, E1_LEVELS), its band into src/audio/bandroom.js.
const barsOf = (m) => (s) =>
  s.split('|').map((b) => {
    const w = b.trim().split(/\s+/),
      o = [];
    for (let i = 0; i < w.length; i += 2) o.push([w[i] === '-' ? null : w[i], Number(w[i + 1])]);
    const t = o.reduce((a, x) => a + x[1], 0);
    if (Math.abs(t - m) > 1e-6) throw new Error('bar of ' + t + ': ' + b);
    return o;
  });
const b3 = barsOf(3),
  t3 = (s) => b3(s).flat(),
  chords = (s) => s.split('|').map((c) => c.trim().split(/\s+/));
const up = (s, k = 1) => s.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (+o + k));

// TWO HUNDRED ABOARD: A minor, in three, fast enough to roll. A shanty with every boot in it, for people who sang it at the rail and were not let on.
const TA =
  'A3 2 B3 1 | C4 2 A3 1 | E4 2 D4 1 | C4 1 B3 1 G3 1 | A3 2 C4 1 | B3 2 G3 1 | E3 3 | - 2 E3 1 | A3 2 B3 1 | C4 2 E4 1 | F4 2 E4 1 | D4 2 F4 1 | E4 1 D4 1 C4 1 | B3 1 C4 1 G#3 1 | A3 3 | - 3';
const TB =
  'G4 2 E4 1 | C4 2 D4 1 | E4 2 F4 1 | G4 3 | A4 2 F4 1 | D4 2 E4 1 | F4 2 E4 1 | D4 3 | G4 2 E4 1 | C4 2 D4 1 | E4 2 G4 1 | A4 3 | F4 2 E4 1 | D4 2 C4 1 | B3 2 D4 1 | E4 3';
const TAc = chords(
    'A1 E3 A3 C4 | F1 C3 F3 A3 | C2 G2 C3 E3 | G1 D3 G3 B3 | F1 C3 F3 A3 | G1 D3 G3 B3 | E2 B2 E3 G3 | E2 B2 E3 G3 | A1 E3 A3 C4 | A1 E3 A3 C4 | F1 C3 F3 A3 | D2 A2 D3 F3 | A1 E3 A3 C4 | E2 B2 E3 G#3 | A1 E3 A3 C4 | A1 E3 A3 C4',
  ),
  TBc = chords(
    'C2 G2 C3 E3 | C2 G2 C3 E3 | A1 E3 A3 C4 | E2 B2 E3 G3 | F1 C3 F3 A3 | G1 D3 G3 B3 | D2 A2 D3 F3 | G1 D3 G3 B3 | C2 G2 C3 E3 | C2 G2 C3 E3 | A1 E3 A3 C4 | F1 C3 F3 A3 | D2 A2 D3 F3 | F1 C3 F3 A3 | E2 B2 E3 G#3 | E2 B2 E3 G#3',
  );
const LOWM = 'A2 3 | F2 3 | G2 3 | G2 3 | F2 3 | G2 3 | E2 1 G2 1 B2 1 | E3 1 B2 1 G2 1 | A2 3 | C3 3 | A2 3 | F2 3 | E2 3 | E2 3 | A2 1 E2 1 A2 1 | A2 3';
const DECK = { stamp: 'x...........', kick: 'x.......x...' };
export const aboard = {
  name: 'aboard',
  calm: {
    bpm: 138,
    meter: 3,
    bell: null,
    voices: { mel: 'monks', pad: 'cello', melGain: 0.21, padGain: 0.34 },
    phrases: [
      {
        mel: t3('A3 2 E3 1 | A3 2 E3 1 | A3 2 E3 1 | A3 3'),
        chords: chords('A1 E2 A2 | A1 E2 A2 | F1 C2 F2 | E2 B2 E3'),
        voices: { mel: 'horn', melGain: 0.15 },
        drums: { ...DECK, snap: '....o.......' },
        bass: 'x.......x...',
        rest: 0,
      },
      {
        mel: t3(TA),
        chords: TAc,
        drums: { ...DECK, snap: '....o...o...' },
        bass: 'x.......x...',
        lines: [{ voice: 'cello', gain: 0.12, pan: -0.3, mel: t3(LOWM) }],
        rest: 0,
      },
      {
        mel: t3(TB),
        chords: TBc,
        voices: { mel: 'strings', melGain: 0.125 },
        drums: { kick: 'x.......x...', snap: '....x...x...', hat: '..o...o...o.' },
        bass: 'x...x...x...',
        lines: [
          {
            voice: 'horn',
            gain: 0.08,
            pan: -0.3,
            mel: t3('C3 3 | E3 3 | A3 3 | G3 3 | F3 3 | G3 3 | A3 3 | B3 3 | C4 3 | G3 3 | A3 3 | C4 3 | A3 3 | F3 3 | E3 3 | G#3 3'),
          },
        ],
        rest: 0,
      },
      {
        mel: t3(TA),
        chords: TAc,
        voices: { melGain: 0.23 },
        drums: { kick: 'x.....x.x...', stamp: 'x...x...x...', snap: '....x...x..o', hat: 'o.o.o.o.o.o.' },
        bass: 'x..x..x.x...',
        lines: [
          { voice: 'horn', gain: 0.1, pan: -0.3, mel: t3(up(TA)) },
          {
            voice: 'choir',
            gain: 0.06,
            pan: 0.3,
            mel: t3('E4 3 | F4 3 | G4 3 | D4 3 | F4 3 | D4 3 | G4 3 | E4 3 | E4 3 | A4 3 | A4 3 | A4 3 | A4 3 | G#4 3 | A4 3 | E4 3'),
          },
        ],
        rest: 0,
      },
    ],
    order: [0, 1, 2, 3, 2],
    rest: 0,
  },
  battle: {
    bpm: 196,
    meter: 3,
    roots: [...TAc, ...TBc].map((c) => c[0]),
    chords: { A1: ['A2', 'C3', 'E3'], F1: ['F2', 'A2', 'C3'], C2: ['C3', 'E3', 'G3'], G1: ['G2', 'B2', 'D3'], E2: ['E3', 'G#3', 'B3'], D2: ['D3', 'F3', 'A3'] },
    lead: [...b3(up(TA)), ...b3(TB)],
    band: [
      {
        lead: 'horn',
        gain: 0.16,
        double: ['monks', -1, 0.2],
        stabs: 'x.......x...',
        drums: { taiko: 'X.......X.x.', kick: 'X.....x.X...', snap: '....X...X...', stamp: 'X...........', hat: 'o.o.o.o.o.o.' },
        bass: 'X.x.X.x.X.x.',
      },
      {
        lead: 'rust',
        gain: 0.19,
        double: ['monks', -1, 0.19],
        stabs: 'x...x...x...',
        drums: { taiko: 'X...X...X...', kick: 'X.x.X.x.X.x.', snap: '....X...X..x', clank: 'x...........', hat: 'x.o.x.o.x.o.' },
        bass: 'X.xxX.xxX.xx',
      },
      {
        lead: 'strings',
        gain: 0.15,
        double: ['horn', -1, 0.13],
        arp: ['spicc', '012101210121', 0.055],
        drums: { taiko: 'X.....X.....', kick: 'X.....X.....', snap: '......X.....', hat: 'x.o.x.o.x.o.' },
        bass: 'X..X..X..X..',
      },
      {
        lead: 'brass',
        gain: 0.09,
        double: ['monks', -1, 0.18],
        stabs: 'x.....x.....',
        drums: { taiko: 'X..x..X..x..', kick: 'X..X..X..X..', snap: '......X...xx', stamp: 'X.....X.....', clank: '...x.....x..', hat: 'x.ox.ox.ox.o' },
        bass: 'X..X..X..X.X',
      },
    ],
    bell: 'A1',
    killBell: 'E2',
    ringBell: 'A2',
    clear: ['A1', 'E2', 'A2', 'C3', 'E3'],
  },
};
