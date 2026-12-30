// GO AHEAD, the tune of the Signal House (level 7). The owner heard it and said yes (2026-12-30: "I like go ahead just a little bit better than the other song").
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

// GO AHEAD: D minor. The riff is Morse, sixteenth for sixteenth: one bar says K (long short long, "go ahead, I am listening"), the next answers R (short long short, "received").
const K = 'x...x.x.........';

const GA =
  'D3 1 D3 .5 A3 2.5 | F3 .5 E3 1 D3 2.5 | D3 1 D3 .5 Bb3 2.5 | A3 .5 G3 1 E3 2.5 | F3 1 F3 .5 C4 2.5 | Bb3 .5 A3 1 G3 2.5 | E3 1 F3 .5 G3 1.5 Bb3 1 | A3 .5 C#3 1 E3 2.5';
const GB =
  'A3 1 D4 1 F4 2 | E4 .5 D4 1 C4 2.5 | Bb3 1 D4 1 G4 2 | F4 .5 E4 1 C4 2.5 | D4 1 F4 1 A4 2 | G4 .5 F4 1 D4 2.5 | E4 1 F4 .5 G4 1.5 E4 1 | C#4 .5 E4 1 A3 2.5';
const GAc = chords('D2 A2 D3 F3 | D2 A2 D3 F3 | Bb1 F2 Bb2 D3 | C2 G2 C3 E3 | F1 C3 F3 A3 | G1 D3 G3 Bb3 | C2 G2 C3 E3 | A1 E2 A2 C#3'),
  GBc = chords('D2 A2 D3 F3 | C2 G2 C3 E3 | G1 D3 G3 Bb3 | F1 C3 F3 A3 | Bb1 F2 Bb2 D3 | G1 D3 G3 Bb3 | C2 G2 C3 E3 | A1 E2 A2 C#3');
const RIFF =
  'D2 1 D2 .5 D2 2.5 | D2 .5 D2 1 D2 2.5 | Bb1 1 Bb1 .5 Bb1 2.5 | C2 .5 C2 1 C2 2.5 | F2 1 F2 .5 F2 2.5 | G2 .5 G2 1 G2 2.5 | C2 1 C2 .5 C2 2.5 | A1 .5 A1 1 A1 2.5';
export const goahead = {
  name: 'goahead',
  calm: {
    bpm: 108,
    meter: 4,
    bell: null,
    voices: { mel: 'monks', pad: 'cello', melGain: 0.22, padGain: 0.3 },
    order: [0, 1, 2, 3, 1, 2], // (a minute and a half before it comes round)
    phrases: [
      { mel: tune(some(GA, 0, 2)), chords: GAc.slice(0, 2), voices: { mel: 'piano', melGain: 0.22 }, drums: { stamp: K }, bass: K, rest: 0 },
      {
        mel: tune(GA),
        chords: GAc,
        lines: [{ voice: 'piano', gain: 0.12, pan: 0.3, mel: tune(RIFF) }],
        drums: { stamp: K, kick: 'x.......x.......' },
        bass: K,
        rest: 0,
      },
      {
        mel: tune(GB),
        chords: GBc,
        voices: { mel: 'strings', melGain: 0.125 },
        lines: [{ voice: 'horn', gain: 0.08, pan: -0.3, mel: tune(GA) }],
        drums: { kick: 'x...x.x...x.....', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' },
        bass: K,
        rest: 0,
      },
      {
        mel: tune(GA),
        chords: GAc,
        voices: { melGain: 0.24 },
        lines: [
          { voice: 'horn', gain: 0.1, pan: -0.3, mel: tune(up(GA)) },
          { voice: 'cello', gain: 0.14, pan: 0.3, mel: tune(RIFF) },
        ],
        drums: { kick: 'x...x.x...x...x.', stamp: K, snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' },
        bass: K,
        rest: 0,
      },
    ],
  },
  battle: {
    bpm: 150,
    meter: 4,
    roots: [...GAc, ...GAc, ...GBc].map((c) => c[0]),
    chords: {
      D2: ['D3', 'F3', 'A3'],
      Bb1: ['Bb2', 'D3', 'F3'],
      C2: ['C3', 'E3', 'G3'],
      F1: ['F2', 'A2', 'C3'],
      G1: ['G2', 'Bb2', 'D3'],
      A1: ['A2', 'C#3', 'E3'],
    },
    lead: [...bars(GA), ...bars(up(GA)), ...bars(GB)],
    band: [
      {
        lead: 'rust',
        gain: 0.22,
        double: ['monks', 0, 0.2],
        stabs: K,
        drums: { taiko: 'X...X.X.....x.x.', kick: 'X...X.X.X...X.X.', snap: '....X.......X..o', hat: 'x.o.x.o.x.o.x.o.' },
        bass: 'X.xxX.X.X.xxX.xx',
      },
      {
        lead: 'horn',
        gain: 0.16,
        double: ['monks', -1, 0.2],
        arp: ['spicc', '0120120120120121', 0.05],
        drums: { taiko: 'X...X.X...X.X...', kick: 'X.x.X.x.X.x.X.x.', snap: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', clank: '......x.........' },
        bass: 'X.xxX.X.X.xxX.X.',
      },
      {
        lead: 'strings',
        gain: 0.15,
        double: ['horn', -1, 0.13],
        stabs: 'x...x.x...x.x...',
        drums: { taiko: 'X...X.X.X...X.X.', kick: 'X.x.X.X.X.x.X.X.', snap: '....X..o....X.xx', hat: 'x.x.x.x.x.x.x.x.', clank: '..............x.' },
        bass: 'X.xxX.X.X.xxX.X.',
      },
    ],
    bell: 'D2',
    killBell: 'A1',
    ringBell: 'D2',
    clear: ['D2', 'A2', 'D3', 'F3', 'A3'],
  },
};
