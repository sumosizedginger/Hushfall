// EPISODE 1'S NEW MUSIC AS DATA (design/MUSIC_PLAN.md, 2026-12-23): the place tunes, the Cantor's piece, and what each of the nine levels does with its
// tune. Notes only; score.js turns them into events. Every tune here is original.
// The first set was all played by the harbour's band, and the owner heard "the first song reworked": a piece now brings its own drums, bass, strings, second melody.
import { goahead } from './theme_goahead.js';
import { rope, ropeboss } from './theme_rope.js';
const LOW = 'cello';

// THE STREETS (the Chandlery, Lamplighter Hill): a clerk's waltz in G minor on a wheezing reed. Every fourth bar is one beat
// short, and where the beat should be a ledger is stamped. Battle: the same waltz at a run.
const streets = {
  name: 'streets',
  calm: {
    bpm: 92,
    meter: 3,
    bell: null,
    style: 'waltz',
    voices: { mel: 'reed', pad: 'pluck', melGain: 0.17, padGain: 0.12 },
    stamp: 0.16,
    phrases: [
      {
        bars: [3, 3, 3, 2, 3, 3, 3, 2],
        mel: [
          ...[['D4', 1], ['G4', 1], ['Bb4', 1]], // prettier-ignore
          ...[['A4', 1.5], ['G4', 0.5], ['F#4', 1]], // prettier-ignore
          ...[['G4', 1], ['Eb4', 1], ['C4', 1]], // prettier-ignore
          ['D4', 2],
          ...[['D4', 1], ['G4', 1], ['Bb4', 1]], // prettier-ignore
          ...[['Bb4', 0.5], ['C5', 0.5], ['Bb4', 1], ['G4', 1]], // prettier-ignore
          ...[['A4', 1], ['F#4', 1], ['D4', 1]], // prettier-ignore
          ['G4', 2],
        ],
        chords: [
          ['G2', 'G3', 'Bb3', 'D4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['C2', 'G3', 'C4', 'Eb4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['Eb2', 'G3', 'Bb3', 'Eb4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['G2', 'G3', 'Bb3', 'D4'],
        ],
      },
      {
        // the major side of the street
        bars: [3, 3, 3, 2, 3, 3, 3, 2],
        mel: [
          ...[['F4', 1], ['Bb4', 1], ['D5', 1]], // prettier-ignore
          ...[['C5', 1.5], ['A4', 0.5], ['F4', 1]], // prettier-ignore
          ...[['G4', 1], ['C5', 1], ['Eb5', 1]], // prettier-ignore
          ['D5', 2],
          ...[['D5', 1], ['Bb4', 1], ['G4', 1]], // prettier-ignore
          ...[['Eb5', 0.5], ['D5', 0.5], ['C5', 1], ['G4', 1]], // prettier-ignore
          ...[['A4', 1], ['C5', 1], ['F#4', 1]], // prettier-ignore
          ['G4', 2],
        ],
        chords: [
          ['Bb1', 'F3', 'Bb3', 'D4'],
          ['F2', 'F3', 'A3', 'C4'],
          ['C2', 'G3', 'C4', 'Eb4'],
          ['D2', 'F#3', 'A3', 'D4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['C2', 'G3', 'C4', 'Eb4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['G2', 'G3', 'Bb3', 'D4'],
        ],
      },
      {
        // the clerk counts: three knocks on one note, again and again
        bars: [3, 3, 3, 2, 3, 3, 3, 2],
        mel: [
          ...[[null, 1], ['D4', 0.5], ['D4', 0.5], ['D4', 1]], // prettier-ignore
          ...[[null, 1], ['Eb4', 0.5], ['Eb4', 0.5], ['Eb4', 1]], // prettier-ignore
          ...[[null, 1], ['F#4', 0.5], ['F#4', 0.5], ['F#4', 1]], // prettier-ignore
          ...[['G4', 1], [null, 1]], // prettier-ignore
          ...[[null, 1], ['Bb4', 0.5], ['Bb4', 0.5], ['Bb4', 1]], // prettier-ignore
          ...[[null, 1], ['A4', 0.5], ['A4', 0.5], ['A4', 1]], // prettier-ignore
          ...[['G4', 1], ['Eb4', 1], ['C4', 1]], // prettier-ignore
          ['D4', 2],
        ],
        chords: [
          ['G2', 'G3', 'Bb3', 'D4'],
          ['C2', 'G3', 'C4', 'Eb4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['Eb2', 'G3', 'Bb3', 'Eb4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['C2', 'G3', 'C4', 'Eb4'],
          ['D2', 'F#3', 'A3', 'C4'],
        ],
        rest: 3,
      },
      {
        // nobody at the desk: the waltz goes on by itself
        bars: [3, 3, 3, 2, 3, 3],
        mel: [[null, 11], ['D4', 1], ['Bb3', 1], ['G3', 1], ['A3', 3]], // prettier-ignore
        chords: [
          ['G2', 'G3', 'Bb3', 'D4'],
          ['G2', 'G3', 'Bb3', 'Eb4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['D2', 'F#3', 'A3', 'C4'],
        ],
        rest: 7,
      },
      {
        // the answer, low
        bars: [3, 3, 3, 2, 3, 3, 3, 2],
        mel: [
          ...[['D3', 2], ['Eb3', 1]], // prettier-ignore
          ...[['D3', 2], ['C3', 1]], // prettier-ignore
          ...[['Bb2', 1], ['C3', 1], ['D3', 1]], // prettier-ignore
          ['G2', 2],
          ...[['G3', 2], ['F#3', 1]], // prettier-ignore
          ...[['G3', 1], ['D3', 1], ['Bb2', 1]], // prettier-ignore
          ...[['C3', 1], ['A2', 1], ['F#2', 1]], // prettier-ignore
          ['G2', 2],
        ],
        chords: [
          ['G2', 'G3', 'Bb3', 'D4'],
          ['F2', 'F3', 'A3', 'C4'],
          ['Eb2', 'G3', 'Bb3', 'Eb4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['C2', 'G3', 'C4', 'Eb4'],
          ['G2', 'G3', 'Bb3', 'D4'],
          ['D2', 'F#3', 'A3', 'C4'],
          ['G2', 'G3', 'Bb3', 'D4'],
        ],
        voices: { mel: LOW, melGain: 0.14 },
        rest: 3,
      },
    ],
    order: [0, 1, 3, 2, 4, 0, 2, 1, 4, 3],
    rest: 1,
  },
  battle: {
    bpm: 158,
    meter: 3,
    roots: [
      ...['G1', 'D2', 'C2', 'D2', 'G1', 'Eb2', 'D2', 'G1'],
      ...['Bb1', 'F1', 'C2', 'D2', 'G1', 'C2', 'D2', 'G1'],
      ...['G1', 'C2', 'D2', 'G1', 'G1', 'C2', 'Eb2', 'D2'],
    ],
    chords: {
      G1: ['G2', 'Bb2', 'D3'],
      D2: ['D3', 'F#3', 'A3'],
      C2: ['C3', 'Eb3', 'G3'],
      Eb2: ['Eb3', 'G3', 'Bb3'],
      Bb1: ['Bb2', 'D3', 'F3'],
      F1: ['F2', 'A2', 'C3'],
    },
    lead: [
      [['D4', 1], ['G4', 1], ['Bb4', 1]], // prettier-ignore
      [['A4', 1.5], ['G4', 0.5], ['F#4', 1]], // prettier-ignore
      [['G4', 1], ['Eb4', 1], ['C4', 1]], // prettier-ignore
      [['D4', 3]],
      [['D4', 1], ['G4', 1], ['Bb4', 1]], // prettier-ignore
      [['Bb4', 0.5], ['C5', 0.5], ['Bb4', 1], ['G4', 1]], // prettier-ignore
      [['A4', 1], ['F#4', 1], ['D4', 1]], // prettier-ignore
      [['G4', 3]],
      // the major side
      [['F4', 1], ['Bb4', 1], ['D5', 1]], // prettier-ignore
      [['C5', 1.5], ['A4', 0.5], ['F4', 1]], // prettier-ignore
      [['G4', 1], ['C5', 1], ['Eb5', 1]], // prettier-ignore
      [['D5', 3]],
      [['D5', 1], ['Bb4', 1], ['G4', 1]], // prettier-ignore
      [['Eb5', 1], ['D5', 1], ['C5', 1]], // prettier-ignore
      [['A4', 1], ['C5', 1], ['F#4', 1]], // prettier-ignore
      [['G4', 3]],
      // the count
      [['D4', 0.5], ['D4', 0.5], ['D4', 1], [null, 1]], // prettier-ignore
      [['Eb4', 0.5], ['Eb4', 0.5], ['Eb4', 1], [null, 1]], // prettier-ignore
      [['F#4', 0.5], ['F#4', 0.5], ['F#4', 1], [null, 1]], // prettier-ignore
      [['G4', 2], [null, 1]], // prettier-ignore
      [['D5', 0.5], ['D5', 0.5], ['D5', 1], [null, 1]], // prettier-ignore
      [['C5', 0.5], ['C5', 0.5], ['C5', 1], [null, 1]], // prettier-ignore
      [['Bb4', 1], ['G4', 1], ['Eb4', 1]], // prettier-ignore
      [['F#4', 3]],
    ],
    bell: 'G2',
    killBell: 'D3',
    ringBell: 'G2',
    clear: ['G1', 'D2', 'G2', 'Bb2', 'D3'],
  },
};

// the number as a rhythm, short and long: 2, 1, 3
const two = (n) => [[n, 0.5], [n, 0.5], [n, 1], [n, 1], [n, 1]], // prettier-ignore
  one = (n) => [[n, 0.5], [n, 1], [n, 1], [n, 1], [null, 0.5]], // prettier-ignore
  three = (n) => [[n, 0.5], [n, 0.5], [n, 0.5], [n, 1], [n, 1], [null, 0.5]]; // prettier-ignore

// ---- the second set (2026-12-23, after the owner heard the first): each piece has a band of its own (score.js: `drums`, `arp`, `lines`, `band`) ----
/** bars from text: 'C4 .5 G4 1 - 2.5 | ...', a note and its beats, `-` for silence */
const bars = (s) =>
    s.split('|').map((bar) => {
      const w = bar.trim().split(/\s+/),
        out = [];
      for (let i = 0; i < w.length; i += 2) out.push([w[i] === '-' ? null : w[i], Number(w[i + 1])]);
      return out;
    }),
  tune = (s) => bars(s).flat(),
  chords = (s) => s.split('|').map((c) => c.trim().split(/\s+/));

// THE COUNT (Customs Hall): C minor over a broken beat. Three knocks on one note and a reach that falls back: one, two, three, and you.
const COUNT_A =
  'C4 .5 C4 .5 C4 .5 Ab4 1 G4 1.5 | C4 .5 C4 .5 C4 .5 F4 1 Eb4 1.5 | C4 .5 D4 .5 Eb4 .5 Bb4 1 Ab4 .5 G4 1 | D4 .5 Eb4 .5 B3 3 |' +
  'C4 .5 C4 .5 C4 .5 C5 1 Bb4 1.5 | Ab4 .5 G4 .5 F4 .5 G4 1 Eb4 1.5 | F4 .5 Eb4 .5 Db4 .5 Ab4 1 F4 1.5 |';
const COUNT_B = 'C5 3 Bb4 .5 Ab4 .5 | G4 3 Eb4 1 | Ab4 1.5 G4 .5 F4 1 C5 1 | B4 3 D5 1 | Eb5 3 D5 .5 C5 .5 | C5 2 Ab4 2 | Db5 2 Ab4 1 F4 1 | G4 3 - 1';
const KNOCKS = ['Eb4', 'Bb3', 'C4', 'D4', 'G4', 'Eb4', 'F4', 'D4'].map((n) => `- 2.5 ${n} .5 ${n} .5 ${n} .5`).join('|');
// (no G under the reach to A flat: the owner heard that rub as "the start is off")
const COUNT_A_CHORDS = chords('C2 Eb3 C4 Eb4 | Ab1 Ab3 C4 Eb4 | F2 Ab3 C4 Eb4 | G2 F3 B3 D4 | Bb1 G3 C4 Eb4 | Ab1 Ab3 C4 Eb4 | Db2 F3 Ab3 Db4 | C2 G3 C4 Eb4');
const COUNT_B_CHORDS = chords('Ab1 Ab3 C4 Eb4 | G2 G3 Bb3 Eb4 | F2 Ab3 C4 F4 | G2 G3 B3 D4 | C2 G3 C4 Eb4 | Ab1 Ab3 C4 Eb4 | Db2 F3 Ab3 Db4 | G2 F3 B3 D4');
const count = {
  name: 'count',
  calm: {
    bpm: 100,
    meter: 4,
    bell: null,
    voices: { mel: 'piano', pad: 'strings', melGain: 0.2, padGain: 0.55 },
    phrases: [
      {
        mel: tune(COUNT_A + 'D4 .5 B3 .5 C4 3'),
        chords: COUNT_A_CHORDS,
        drums: { kick: 'x.....x..x......', snap: '....x.......x...', hat: '..o...o...o...o.', stamp: '..............o.' },
        bass: 'x.....x..x....o.',
      },
      {
        mel: tune(COUNT_B),
        chords: COUNT_B_CHORDS,
        voices: { mel: 'strings', melGain: 0.1 },
        lines: [{ voice: 'piano', gain: 0.13, pan: -0.35, mel: tune(KNOCKS) }],
        drums: { kick: 'x.....x..x......', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'x.....x..x..x...',
      },
      {
        // the whole hall hums it
        mel: tune(COUNT_A + 'D4 .5 B3 .5 C4 3'),
        chords: COUNT_A_CHORDS,
        lines: [
          {
            voice: 'monks',
            gain: 0.075,
            pan: 0.2,
            mel: tune(
              COUNT_A.replace(/4 /g, '3 ')
                .replace(/5 (?=1)/g, '4 ')
                .replace('B3 3', 'B2 3') + 'D3 .5 B2 .5 C3 3',
            ),
          },
          { voice: 'strings', gain: 0.05, pan: -0.3, mel: tune('Eb4 4 | Ab4 4 | Ab4 2 C5 2 | D5 2 B4 2 | Eb5 4 | C5 4 | Db5 2 Ab4 2 | G4 4') },
        ],
        drums: { kick: 'x.....x..x....x.', snap: '....x..o....x..o', hat: 'o.o.o.o.o.o.o.oo', clank: '..........o.....' },
        bass: 'x.x...x..x..x...',
        rest: 2,
      },
      {
        // the works behind the wall
        mel: tune('C3 1.5 Db3 .5 C3 2 | F3 1.5 Eb3 .5 Db3 2 | C3 1.5 Bb2 .5 Ab2 2 | B2 3 - 1'),
        chords: chords('C2 G2 C3 Eb3 | Db2 Ab2 Db3 F3 | Ab1 Eb3 Ab3 C4 | G1 D3 F3 B3'),
        voices: { mel: 'cello', melGain: 0.15 },
        lines: [{ voice: 'piano', gain: 0.1, pan: -0.5, mel: tune('- 2.5 C5 .5 C5 .5 C5 .5 | - 4 | - 2.5 C5 .5 C5 .5 C5 .5 | - 4') }],
        drums: { kick: 'x.....x.........', clank: '....x.......o...', grind: '........o.......' },
        rest: 0,
      },
      {
        // two bars of the beat alone: it walks in before the tune does
        mel: [[null, 8]],
        chords: chords('C2 Eb3 C4 | C2 Eb3 C4'),
        drums: { kick: 'x.....x..x......', snap: '....x.......x...', hat: '..o...o...o...o.', stamp: '..............o.' },
        bass: 'x.....x..x....o.',
        rest: 0,
      },
    ],
    order: [4, 0, 1, 2, 3, 1, 2],
    rest: 0,
  },
  battle: {
    bpm: 140,
    meter: 4,
    roots: [
      ...['C2', 'Ab1', 'F1', 'G1', 'C2', 'Ab1', 'Db2', 'G1'],
      ...['Ab1', 'Eb2', 'F1', 'G1', 'C2', 'Ab1', 'Db2', 'G1'],
      ...['C2', 'C2', 'Db2', 'Db2', 'C2', 'C2', 'Ab1', 'G1'],
    ],
    chords: {
      C2: ['C3', 'Eb3', 'G3'],
      Ab1: ['Ab2', 'C3', 'Eb3'],
      F1: ['F2', 'Ab2', 'C3'],
      G1: ['G2', 'B2', 'D3'],
      Db2: ['Db3', 'F3', 'Ab3'],
      Eb2: ['Eb3', 'G3', 'Bb3'],
    },
    lead: [
      ...bars(COUNT_A + 'G4 .5 F4 .5 D4 .5 B3 2.5'),
      ...bars(COUNT_B),
      ...bars(
        'C5 .5 C5 .5 C5 .5 - 1 G4 .5 Ab4 .5 B4 .5 | C5 .5 C5 .5 C5 .5 - 2.5 | Db5 .5 Db5 .5 Db5 .5 - 1 Ab4 .5 Bb4 .5 C5 .5 | Db5 .5 Db5 .5 Db5 .5 - 2.5 |' +
          'Eb5 .5 Eb5 .5 Eb5 .5 - 1 C5 .5 D5 .5 Eb5 .5 | G5 .5 G5 .5 G5 .5 - 2.5 | Ab5 1.5 G5 .5 F5 1 Eb5 1 | D5 2 B4 2',
      ),
    ],
    band: [
      {
        lead: 'rust',
        gain: 0.17,
        double: ['strings', 1, 0.05],
        stabs: 'x.x.x...........',
        drums: { kick: 'X.....x..xX.....', snap: '....X..o....X..o', hat: 'x.o.x.o.x.o.x.o.', clank: '..............x.' },
        bass: 'X.x.X.xX.x.xX.x.',
      },
      {
        lead: 'strings',
        gain: 0.12,
        double: ['choir', 0, 0.05],
        arp: ['spicc', '0321032103210321', 0.05],
        drums: { kick: 'X.......x.x.....', snap: '........X.......', taiko: 'x.....x.......xx', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'X...x...X...x...',
      },
      {
        lead: 'rust',
        gain: 0.17,
        double: ['brass', 0, 0.05],
        stabs: 'x.x.x...........',
        drums: { kick: 'X.X.X.....x..x..', snap: '........X.....x.', clank: '......x.......x.', taiko: 'x.x.x...........' },
        bass: 'X.X.X.....X.X.X.',
      },
    ],
    bell: 'C2',
    killBell: 'G2',
    ringBell: 'C3',
    clear: ['C2', 'G2', 'C3', 'Eb3', 'G3'],
  },
};

// THE HAUL (the Fishmarket): D minor, men on one rope. A low voice calls two bars, everybody answers two, and both feet come down on the pull. Then the
// auction: one note for each stroke of the hand, falling, and it starts higher every time.
const HAUL_A =
  'D3 1 D3 .5 F3 .5 G3 1 A3 1 | C4 1 A3 .5 G3 .5 A3 2 | D4 1.5 C4 .5 A3 1 G3 1 | F3 .5 G3 .5 E3 1 D3 2 |' +
  'D3 1 D3 .5 F3 .5 G3 1 A3 1 | D4 1 E4 .5 D4 .5 C4 2 | D4 1.5 C4 .5 A3 1 G3 1 | F3 .5 E3 .5 C3 1 D3 2';
const HAUL_ANSWER = '- 4 | - 4 | F4 1.5 E4 .5 D4 1 Bb3 1 | A3 .5 Bb3 .5 G3 1 A3 2 |' + '- 4 | - 4 | F4 1.5 E4 .5 D4 1 Bb3 1 | A3 .5 G3 .5 E3 1 A3 2';
const HAUL_B =
  'F4 2 E4 1 D4 1 | C4 1.5 D4 .5 C4 1 A3 1 | Bb3 1 C4 1 D4 1 F4 1 | E4 3 - 1 | F4 2 G4 1 A4 1 | G4 1.5 F4 .5 E4 1 C4 1 | D4 1 C4 .5 A3 .5 Bb3 1 G3 1 | A3 3 - 1';
const LOT =
  'A4 1 G4 1 F4 1 E4 1 | F4 1 E4 1 D4 1 C4 1 | D4 1 C4 1 Bb3 1 A3 1 | G3 2 - 2 |' +
  'Bb4 1 A4 1 G4 1 F4 1 | G4 1 F4 1 E4 1 D4 1 | E4 1 D4 1 C4 1 Bb3 1 | A3 2 - 2';
const HAUL_A_CHORDS = chords('D2 A2 D3 A3 | A1 E3 A3 C4 | Bb1 F3 Bb3 D4 | D2 A2 D3 A3 | D2 A2 D3 A3 | C2 G3 C4 E4 | Bb1 F3 Bb3 D4 | D2 A2 D3 A3');
const HAUL_B_CHORDS = chords('F1 C3 F3 A3 | A1 E3 A3 C4 | Bb1 F3 Bb3 D4 | C2 G3 C4 E4 | F1 C3 F3 A3 | C2 E3 G3 C4 | G1 D3 G3 Bb3 | A1 E3 A3 C#4');
const LOT_CHORDS = chords('F1 C3 F3 A3 | D2 A2 D3 F3 | Bb1 F3 Bb3 D4 | G1 D3 G3 Bb3 | Bb1 F3 Bb3 D4 | C2 E3 G3 C4 | G1 D3 G3 Bb3 | A1 E3 A3 C#4');
const higher = (s) => s.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (Number(o) + 1));
const PULL = { kick: 'x.......x.....x.', stamp: 'x.......x.......', grind: '....o...........' };
const haul = {
  name: 'haul',
  calm: {
    bpm: 92,
    meter: 4,
    bell: null,
    voices: { mel: 'monks', pad: 'cello', melGain: 0.17, padGain: 0.4 },
    phrases: [
      {
        // the pull alone, twice: then somebody sings to it
        mel: [[null, 8]],
        chords: chords('D2 A2 D3 | D2 A2 D3'),
        drums: { ...PULL, clank: '..............o.' },
        bass: 'x.....x.x.......',
        rest: 0,
      },
      {
        mel: tune(HAUL_A),
        chords: HAUL_A_CHORDS,
        lines: [{ voice: 'horn', gain: 0.055, pan: -0.3, mel: tune(HAUL_ANSWER) }],
        drums: { ...PULL, snap: '....o.......o...' },
        bass: 'x.....x.x.......',
      },
      {
        mel: tune(HAUL_B),
        chords: HAUL_B_CHORDS,
        voices: { mel: 'strings', melGain: 0.1 },
        lines: [{ voice: 'pluck', gain: 0.1, pan: 0.35, mel: tune('F3 .5 A3 .5 C4 .5 A3 .5 F3 .5 A3 .5 C4 .5 A3 .5 | A3 .5 C4 .5 E4 .5 C4 .5 A3 .5 C4 .5 E4 .5 C4 .5 | Bb3 .5 D4 .5 F4 .5 D4 .5 Bb3 .5 D4 .5 F4 .5 D4 .5 | C4 .5 E4 .5 G4 .5 E4 .5 C4 .5 E4 .5 G4 .5 E4 .5 | F3 .5 A3 .5 C4 .5 A3 .5 F3 .5 A3 .5 C4 .5 A3 .5 | C4 .5 E4 .5 G4 .5 E4 .5 C4 .5 E4 .5 G4 .5 E4 .5 | G3 .5 Bb3 .5 D4 .5 Bb3 .5 G3 .5 Bb3 .5 D4 .5 Bb3 .5 | A3 .5 C#4 .5 E4 .5 C#4 .5 A3 2') }], // prettier-ignore
        drums: { kick: 'x.......x.x.....', stamp: '........x.......', snap: '....x.......x...', hat: '..o...o...o...o.' },
        bass: 'x...x...x...x...',
      },
      {
        // everybody on the rope, and a fiddle over their heads
        mel: tune(HAUL_A),
        chords: HAUL_A_CHORDS,
        voices: { melGain: 0.2 },
        lines: [
          { voice: 'horn', gain: 0.07, pan: -0.3, mel: tune(HAUL_ANSWER) },
          { voice: 'choir', gain: 0.05, pan: 0.3, mel: tune(HAUL_ANSWER) },
          { voice: 'fiddle', gain: 0.045, pan: 0.45, mel: tune('A4 4 | E4 2 A4 2 | D4 2 F4 2 | D4 4 | A4 4 | G4 2 E4 2 | F4 2 D4 2 | A4 4') },
        ],
        drums: { kick: 'x..x....x..x..x.', stamp: 'x.......x.......', snap: '....x..o....x..o', grind: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'x..x..x.x..x..x.',
        rest: 0,
      },
      {
        // the hand comes down
        mel: tune(LOT),
        chords: LOT_CHORDS,
        voices: { mel: 'pluck', melGain: 0.2 },
        lines: [{ voice: 'cello', gain: 0.1, pan: -0.3, mel: tune('F2 4 | D2 4 | Bb2 4 | G2 4 | Bb2 4 | C3 4 | G2 4 | A2 4') }],
        drums: { snap: 'x...x...x...x...', stamp: 'x...............', clank: '............o...' },
        bass: 'x.......x.......',
        rest: 0,
      },
    ],
    order: [0, 1, 2, 3, 4, 2],
    rest: 0,
  },
  battle: {
    bpm: 144,
    meter: 4,
    roots: [
      ...['D2', 'A1', 'Bb1', 'D2', 'D2', 'C2', 'Bb1', 'D2'],
      ...['F1', 'A1', 'Bb1', 'C2', 'F1', 'C2', 'G1', 'A1'],
      ...['F1', 'D2', 'Bb1', 'G1', 'Bb1', 'C2', 'G1', 'A1'],
    ],
    chords: {
      D2: ['D3', 'A3', 'D4'],
      A1: ['A2', 'E3', 'A3'],
      Bb1: ['Bb2', 'D3', 'F3'],
      C2: ['C3', 'E3', 'G3'],
      F1: ['F2', 'A2', 'C3'],
      G1: ['G2', 'Bb2', 'D3'],
    },
    lead: [...bars(higher(HAUL_A)), ...bars(HAUL_B), ...bars(LOT)],
    band: [
      {
        lead: 'brass',
        gain: 0.085,
        double: ['monks', -1, 0.12],
        stabs: 'x.......x.......',
        drums: { taiko: 'X.......X.....x.', kick: 'X..x..x.X..x..x.', snap: '....X.......X..o', clank: '......x.......x.', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'X..x..x.X..x..x.',
      },
      {
        lead: 'strings',
        gain: 0.14,
        double: ['horn', -1, 0.08],
        arp: ['spicc', '0120120120120121', 0.06],
        drums: { taiko: 'X.....x.X.....x.', kick: 'X.......X.......', snap: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' },
        bass: 'X...x...X...x.x.',
      },
      {
        lead: 'rust',
        gain: 0.17,
        double: ['choir', 0, 0.06],
        stabs: 'x...x...x...x...',
        drums: { taiko: 'X...X...X...X...', kick: 'X.x.X.x.X.x.X.x.', clank: '..x...x...x...x.', grind: '........x.......' },
        bass: 'X.x.X.x.X.x.X.xx',
      },
    ],
    bell: 'D2',
    killBell: 'A1',
    ringBell: 'D3',
    clear: ['D2', 'A2', 'D3', 'F3', 'A3'],
  },
};

// THE SIGNAL (Signal House, the Lighthouse Cellar): E minor, always moving. A call that leaps a fifth and is answered a step higher each time; it starts
// low on a cello, a woman's voice takes it up, and then the strings have it. The number is still being sent underneath.
const SIGNAL_A =
  'E4 1 B4 2 A4 .5 G4 .5 | A4 1 F#4 1 D4 2 | G4 1 D5 2 C5 .5 B4 .5 | A4 3 B4 1 | C5 1.5 B4 .5 A4 1 G4 1 | F#4 1 G4 1 A4 2 | B4 1.5 G4 .5 E4 2 | F#4 1 D#4 3';
const SIGNAL_B = 'C5 2 E5 2 | B4 3 G4 1 | C5 1 A4 1 F4 2 | F#4 3 B4 1 | C5 2 E5 1 G5 1 | F#5 2 D5 2 | E5 4 | E5 2 - 2';
const SIGNAL_A_CHORDS = chords('E2 E3 G3 B3 | D2 F#3 A3 D4 | G2 G3 B3 D4 | A2 E3 A3 E4 | C2 E3 G3 C4 | D2 F#3 A3 D4 | E2 E3 G3 B3 | B1 F#3 A3 D#4');
const SIGNAL_B_CHORDS = chords('A2 E3 A3 C4 | G2 E3 G3 B3 | F2 F3 A3 C4 | B1 F#3 A3 D#4 | C2 E3 G3 C4 | D2 F#3 A3 D4 | E2 E3 G#3 B3 | E2 E3 G#3 B3');
const TURN = ['pluck', '1.2.3.1.2.3.2.3.', 0.12];
const signal = {
  name: 'signal',
  calm: {
    bpm: 112,
    meter: 4,
    bell: null,
    voices: { mel: 'voice', pad: 'strings', melGain: 0.13, padGain: 0.5 },
    phrases: [
      {
        // low, on a cello (it was the radio: too shrill for the owner, and rightly)
        mel: tune(SIGNAL_A.replace(/([A-G]#?)(\d)/g, (_, n, o) => n + (o - 1))),
        chords: SIGNAL_A_CHORDS,
        voices: { mel: 'cello', melGain: 0.17 },
        arp: TURN,
        drums: { taiko: 'x.....o...o.....' },
        bass: 'x.....x...x.....',
      },
      {
        mel: tune(SIGNAL_B),
        chords: SIGNAL_B_CHORDS,
        arp: TURN,
        lines: [{ voice: 'cello', gain: 0.09, pan: -0.3, mel: tune('A3 4 | G3 4 | F3 4 | F#3 2 A3 2 | G3 4 | A3 2 F#3 2 | G#3 4 | B3 4') }],
        drums: { taiko: 'x.....o...o.....', hat: '..o...o...o...o.' },
        bass: 'x.....x...x.....',
      },
      {
        // the strings have it
        mel: tune(SIGNAL_A),
        chords: SIGNAL_A_CHORDS,
        voices: { mel: 'strings', melGain: 0.12 },
        arp: ['spicc', '1.2.3.1.2.3.2.3.', 0.07],
        lines: [
          { voice: 'horn', gain: 0.07, pan: -0.3, mel: tune('B3 4 | A3 4 | B3 2 D4 2 | C4 4 | E4 4 | D4 2 C4 2 | B3 4 | A3 2 B3 2') },
          { voice: 'voice', gain: 0.05, pan: 0.4, mel: tune('- 4 | - 4 | - 4 | E5 4 | G5 4 | F#5 4 | E5 4 | D#5 4') },
        ],
        drums: { taiko: 'x..x..x...x.x...', hat: 'o.o.o.o.o.o.o.o.', snare: '............o.oo' },
        bass: 'x..x..x...x.x...',
      },
      {
        // nobody speaks; the number is sent
        mel: [[null, 16]],
        morse: { at: 1, text: '213' },
        chords: chords('E2 E3 G3 B3 | C2 E3 G3 C4 | A2 E3 A3 C4 | B1 F#3 A3 B3'),
        arp: TURN,
        drums: { taiko: 'x.....o.........', clank: '............o...' },
      },
    ],
    order: [0, 1, 2, 3, 0, 1, 2, 3],
    rest: 0,
  },
  battle: {
    bpm: 154,
    meter: 4,
    roots: [
      ...['E2', 'D2', 'G1', 'A1', 'C2', 'D2', 'E2', 'B1'],
      ...['A1', 'E2', 'F1', 'B1', 'C2', 'D2', 'E1', 'E1'],
      ...['E2', 'C2', 'A1', 'B1', 'E2', 'G1', 'F1', 'B1'],
    ],
    chords: {
      E2: ['E3', 'G3', 'B3'],
      D2: ['D3', 'F#3', 'A3'],
      G1: ['G2', 'B2', 'D3'],
      A1: ['A2', 'C3', 'E3'],
      C2: ['C3', 'E3', 'G3'],
      B1: ['B2', 'D#3', 'F#3'],
      F1: ['F2', 'A2', 'C3'],
      E1: ['E2', 'G#2', 'B2'],
    },
    lead: [...bars(SIGNAL_A), ...bars(SIGNAL_B), two('E5'), one('E5'), three('E5'), [['D#5', 4]], two('G5'), one('G5'), three('A5'), [['F#5', 4]]], // prettier-ignore
    band: [
      {
        lead: 'strings',
        gain: 0.13,
        double: ['horn', -1, 0.08],
        arp: ['spicc', '0340340340340343', 0.07],
        drums: { taiko: 'X..x..x.X..x..x.', snare: '....x..o....x.oo', hat: 'x.x.x.x.x.x.x.x.' },
        bass: 'X..x..x.X..x..x.',
      },
      {
        lead: 'voice',
        gain: 0.14,
        double: ['strings', -1, 0.07],
        arp: ['spicc', '0123432101234321', 0.06],
        drums: { taiko: 'X.....x...x.....', snare: '........x.......', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'X.......x...x...',
      },
      {
        lead: 'brass',
        gain: 0.075,
        double: ['strings', 0, 0.07],
        arp: ['spicc', '0000300030003003', 0.08],
        stabs: 'x.......x.......',
        drums: { taiko: 'X.x.X..xX.x.X.xx', snare: '....X.......X.xx', clank: 'x.......x.......' },
        bass: 'X.xxX.xxX.xxX.xx',
      },
    ],
    bell: 'E2',
    killBell: 'B1',
    ringBell: 'E3',
    clear: ['E2', 'B2', 'E3', 'G#3', 'B3'],
  },
};

// THE CHANT (the Bell Tower; the Cantor's own fight): men's voices in one line, F minor with its second note flattened until it hurts, and no hurry to
// explain itself. Then harmony under it, then women's voices over it. It ends on the major chord every time, which is worse.
const CHANT =
  'C4 2 Db4 .5 C4 .5 Bb3 1 | C4 1 Ab3 1 F3 2 | Ab3 1 Bb3 1 C4 1 Eb4 1 | Db4 1 C4 3 | F4 2 Eb4 .5 Db4 .5 C4 1 | Db4 1 Bb3 1 Gb3 2 | Gb3 1 Ab3 .5 Gb3 .5 Eb3 2 | F3 4';
const DESCANT = 'Ab4 4 | F4 2 Ab4 2 | C5 4 | C5 2 Ab4 2 | Db5 3 C5 1 | Bb4 4 | Bb4 2 Gb4 2 | A4 4';
const CHANT_CHORDS = chords('F2 C3 F3 Ab3 | Db2 F3 Ab3 C4 | Ab1 Eb3 Ab3 C4 | F2 C3 F3 Ab3 | Bb1 F3 Bb3 Db4 | Gb2 Gb3 Bb3 Db4 | Eb2 Gb3 Bb3 Eb4 | F2 C3 F3 A3');
const FALL = 'C5 3 Db5 1 | Db5 2 Bb4 2 | C5 3 Eb5 1 | Db5 4 | F5 3 Eb5 1 | Gb5 2 Eb5 2 | E5 4 | F5 4';
const RISE =
  'F5 3 Eb5 1 | C5 4 | Db5 3 C5 1 | Ab4 4 | Bb4 2 Db5 2 | F5 2 Ab5 2 | Gb5 3 F5 1 | E5 4 |' +
  'F5 2 Ab5 2 | Eb5 3 C5 1 | Db5 2 F5 2 | C5 4 | Gb5 2 F5 1 Eb5 1 | F5 2 Ab5 2 | Bb5 2 Ab5 1 Gb5 1 | G5 2 E5 2';
const TOLL = ['F5', 'Gb5', 'Ab5', 'Bb5'].map((n) => `${n} .5 ${n} .5 ${n} .5 - 2.5`).join('|') + '| C5 3 Db5 1 | Eb5 2 C5 2 | Db5 2 Bb4 2 | E5 4';
const RISE_ROOTS = ['Db2', 'Ab1', 'Bb1', 'F2', 'Gb1', 'Db2', 'Eb2', 'C2'];
const PULSE = ['spicc', '0030030030030303', 0.07];
const chantBattle = {
  bpm: 144,
  meter: 4,
  breath: 8,
  roots: [
    ...['F2', 'Db2', 'Ab1', 'F2', 'Bb1', 'Gb1', 'Eb2', 'F2'],
    ...['F2', 'Gb1', 'F2', 'Gb1', 'Db2', 'Eb2', 'C2', 'F2'],
    ...RISE_ROOTS,
    ...RISE_ROOTS,
    ...['F2', 'Gb1', 'Db2', 'Gb1', 'F2', 'Ab1', 'Gb1', 'C2'],
  ],
  chords: {
    F2: ['F3', 'Ab3', 'C4'],
    Db2: ['Db3', 'F3', 'Ab3'],
    Ab1: ['Ab2', 'C3', 'Eb3'],
    Bb1: ['Bb2', 'Db3', 'F3'],
    Gb1: ['Gb2', 'Bb2', 'Db3'],
    Eb2: ['Eb3', 'Gb3', 'Bb3'],
    C2: ['C3', 'E3', 'G3'],
  },
  lead: [...bars(CHANT), ...bars(FALL), ...bars(RISE), ...bars(TOLL)],
  band: [
    {
      lead: 'monks',
      gain: 0.17,
      double: ['monks', -1, 0.09],
      arp: PULSE,
      drums: { taiko: 'X.....X...x.x...', clank: '........x.......' },
      bass: 'X.....X...x.....',
    },
    {
      lead: 'choir',
      gain: 0.14,
      double: ['monks', -1, 0.12],
      arp: PULSE,
      stabs: 'x.....x.........',
      drums: { taiko: 'X..x..X...x.x.xx', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      bass: 'X..x..X...x.x...',
    },
    {
      lead: 'strings',
      gain: 0.14,
      double: ['voice', 0, 0.07],
      arp: ['spicc', '0123432101234321', 0.06],
      drums: { taiko: 'X.....x...x...x.', snare: '....x.......x..o', hat: 'x.o.x.o.x.o.x.o.' },
      bass: 'X.x.X.x.X.x.X.x.',
    },
    {
      lead: 'strings',
      gain: 0.14,
      double: ['choir', 0, 0.09],
      arp: ['spicc', '0340340340340343', 0.07],
      drums: { taiko: 'X..x..x.X..x..x.', snare: '....X.......X.oo', hat: 'x.x.x.x.x.x.x.x.' },
      bass: 'X.xxX.xxX.xxX.xx',
    },
    {
      lead: 'choir',
      gain: 0.16,
      double: ['brass', 0, 0.06],
      arp: ['spicc', '0000000000000000', 0.08],
      stabs: 'x.x.x...........',
      drums: { taiko: 'X.X.X...x.x.xxxx', snare: '........X.....x.', clank: 'x.x.x...........' },
      bass: 'X.X.X...X.X.XXXX',
    },
  ],
  bell: 'F1',
  killBell: 'C2',
  ringBell: 'F2',
  clear: ['F1', 'C2', 'F2', 'A2', 'C3'],
};
const chant = {
  name: 'chant',
  calm: {
    bpm: 80,
    meter: 4,
    bell: 'F2',
    bellGain: 0.12,
    voices: { mel: 'monks', pad: 'monks', melGain: 0.18, padGain: 0.7 },
    phrases: [
      { mel: tune(CHANT), chords: CHANT_CHORDS.map(() => ['F2', 'C3']), rest: 0 },
      { mel: tune(CHANT), chords: CHANT_CHORDS, drums: { taiko: 'x.........o.....' }, rest: 0 },
      {
        mel: tune(CHANT),
        chords: CHANT_CHORDS,
        voices: { pad: 'strings', padGain: 0.9 },
        lines: [{ voice: 'voice', gain: 0.1, pan: -0.25, mel: tune(DESCANT) }],
        arp: ['spicc', '1.2.3.2.1.2.3.2.', 0.05],
        drums: { taiko: 'x.....o...x.....' },
        rest: 2,
      },
      {
        // the women alone, and something scraping in the shaft
        mel: tune('Ab4 3 Gb4 1 | F4 4 | Gb4 2 Eb4 2 | F4 4'),
        chords: chords('Db2 Ab2 Db3 F3 | Bb1 F3 Bb3 Db4 | Eb2 Bb2 Eb3 Gb3 | F2 C3 F3 A3'),
        voices: { mel: 'voice', pad: 'strings', melGain: 0.12, padGain: 0.7 },
        drums: { grind: '........o.......' },
        rest: 0,
      },
    ],
    order: [0, 1, 2, 3, 1, 2, 3],
    rest: 0,
  },
  battle: chantBattle,
};
const cantor = {
  name: 'cantor',
  calm: chant.calm,
  battle: {
    ...chantBattle,
    phases: [
      [0, 16],
      [16, 16],
      [32, 8],
    ],
  },
};

// THE EBB (the Drowned Chandlery): E minor, and the pump is in it: three notes and a breath, for ever, a horn and low men who know it does no good. Then somebody lights the
// candles (G major, the strings), and then the water goes down: the same three notes, one step lower each time.
const EBB_A =
  'E3 1 G3 1 B3 1 - 1 | C4 1 B3 1 G3 1 - 1 | A3 1 C4 1 E4 1 - 1 | D#4 1 C4 .5 B3 .5 F#3 1 - 1 |' +
  'E3 1 G3 1 B3 1 - 1 | E4 1 D4 1 B3 1 - 1 | C4 1 B3 .5 A3 .5 F#3 1 - 1 | E3 3 - 1';
const EBB_BREATH = '- 3 E4 1 | - 3 E4 1 | - 3 C4 1 | - 3 B3 1 | - 3 E4 1 | - 3 G4 1 | - 3 D#4 1 | - 1 B3 1 G3 1 E3 1';
const EBB_B =
  'G4 2 F#4 1 E4 1 | D4 1.5 E4 .5 D4 1 B3 1 | C4 1 E4 1 G4 1 F#4 1 | B3 3 - 1 | G4 2 A4 1 B4 1 | A4 1.5 G4 .5 F#4 1 D4 1 | C4 1 B3 .5 A3 .5 C4 1 E4 1 | D#4 3 - 1';
const EBB_C =
  'B4 1 G4 1 E4 1 - 1 | A4 1 F#4 1 D4 1 - 1 | G4 1 E4 1 C4 1 - 1 | F#4 1 D#4 1 B3 1 - 1 |' +
  'E4 1 B3 1 G3 1 - 1 | D4 1 A3 1 F#3 1 - 1 | C4 1 G3 1 E3 1 - 1 | B3 1 D#4 1 F#4 1 - 1';
const EBB_A_CHORDS = chords('E2 B2 E3 G3 | C2 G2 C3 E3 | A1 E3 A3 C4 | B1 F#3 A3 D#4 | E2 B2 E3 G3 | G1 D3 G3 B3 | B1 F#3 A3 D#4 | E2 B2 E3 G3');
const EBB_B_CHORDS = chords('G1 D3 G3 B3 | G1 D3 G3 B3 | C2 G2 C3 E3 | E2 B2 E3 G3 | G1 D3 G3 B3 | D2 A2 D3 F#3 | A1 E3 A3 C4 | B1 F#3 B3 D#4');
const EBB_C_CHORDS = chords('E2 B2 E3 G3 | D2 A2 D3 F#3 | C2 G2 C3 E3 | B1 F#3 B3 D#4 | E2 B2 E3 G3 | D2 A2 D3 F#3 | C2 G2 C3 E3 | B1 F#3 B3 D#4');
const STROKES = { kick: 'x...x...x.......', stamp: 'x...x...x.......', grind: '..o...o...o.....' };
const ebb = {
  name: 'ebb',
  calm: {
    bpm: 96,
    meter: 4,
    bell: null,
    voices: { mel: 'horn', pad: 'cello', melGain: 0.15, padGain: 0.38 },
    phrases: [
      {
        // the pump alone, twice; then they sing to it
        mel: [[null, 8]],
        chords: chords('E2 B2 E3 | E2 B2 E3'),
        drums: { ...STROKES, breath: '............o...' },
        bass: 'x...x...x.......',
        rest: 0,
      },
      {
        mel: tune(EBB_A),
        chords: EBB_A_CHORDS,
        lines: [{ voice: 'monks', gain: 0.13, pan: 0.3, mel: tune(EBB_BREATH) }],
        drums: { ...STROKES, breath: '............o...' },
        bass: 'x...x...x.....x.',
      },
      {
        // a match, a wick, another wick
        mel: tune(EBB_B),
        chords: EBB_B_CHORDS,
        voices: { mel: 'strings', melGain: 0.1 },
        lines: [
          {
            voice: 'pluck',
            gain: 0.09,
            pan: -0.35,
            mel: tune(
              'G3 .5 B3 .5 D4 .5 B3 .5 G3 .5 B3 .5 D4 .5 B3 .5 | G3 .5 B3 .5 D4 .5 B3 .5 G3 .5 B3 .5 D4 .5 B3 .5 | C4 .5 E4 .5 G4 .5 E4 .5 C4 .5 E4 .5 G4 .5 E4 .5 |' +
                'E3 .5 G3 .5 B3 .5 G3 .5 E3 .5 G3 .5 B3 .5 G3 .5 | G3 .5 B3 .5 D4 .5 B3 .5 G3 .5 B3 .5 D4 .5 B3 .5 | F#3 .5 A3 .5 D4 .5 A3 .5 F#3 .5 A3 .5 D4 .5 A3 .5 |' +
                'E3 .5 A3 .5 C4 .5 A3 .5 E3 .5 A3 .5 C4 .5 A3 .5 | F#3 .5 B3 .5 D#4 .5 B3 .5 F#3 .5 B3 .5 D#4 .5 B3 .5',
            ),
          },
        ],
        drums: { kick: 'x.......x.......', snap: '....x.......x...', hat: '..o...o...o...o.' },
        bass: 'x.....x.x.....x.',
      },
      {
        // the whole cellar on the pump, and a horn over the breath
        mel: tune(EBB_A),
        chords: EBB_A_CHORDS,
        voices: { mel: 'monks', melGain: 0.2 },
        lines: [
          { voice: 'horn', gain: 0.08, pan: -0.3, mel: tune(EBB_BREATH) },
          { voice: 'choir', gain: 0.05, pan: 0.3, mel: tune('B3 4 | C4 4 | C4 4 | B3 4 | B3 4 | D4 4 | D#4 4 | B3 4') },
        ],
        drums: { kick: 'x...x...x..x..x.', stamp: 'x...x...x.......', snap: '............x..o', grind: '..o...o...o.....', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'x..xx..xx..x..x.',
        rest: 0,
      },
      {
        // one step lower every time
        mel: tune(EBB_C),
        chords: EBB_C_CHORDS,
        voices: { mel: 'piano', melGain: 0.2 },
        lines: [{ voice: 'cello', gain: 0.12, pan: -0.3, mel: tune('E2 4 | D2 4 | C2 4 | B1 4 | E2 4 | D2 4 | C2 4 | B1 4') }],
        drums: { ...STROKES, clank: '............o...' },
        bass: 'x.......x.......',
        rest: 0,
      },
    ],
    order: [0, 1, 2, 3, 4, 2],
    rest: 0,
  },
  battle: {
    bpm: 150,
    meter: 4,
    roots: [
      ...['E2', 'C2', 'A1', 'B1', 'E2', 'G1', 'B1', 'E2'],
      ...['E2', 'D2', 'C2', 'B1', 'E2', 'D2', 'C2', 'B1'],
      ...['G1', 'G1', 'C2', 'E2', 'G1', 'D2', 'A1', 'B1'],
    ],
    chords: {
      E2: ['E3', 'G3', 'B3'],
      C2: ['C3', 'E3', 'G3'],
      A1: ['A2', 'C3', 'E3'],
      B1: ['B2', 'D#3', 'F#3'],
      G1: ['G2', 'B2', 'D3'],
      D2: ['D3', 'F#3', 'A3'],
    },
    lead: [...bars(EBB_A), ...bars(EBB_C), ...bars(EBB_B)],
    band: [
      {
        // three blows, and the fourth is theirs
        lead: 'horn',
        gain: 0.13,
        double: ['monks', -1, 0.14],
        stabs: 'x...x...x.......',
        drums: { taiko: 'X...X...X.....x.', kick: 'X...X...X..x..x.', snap: '............X..o', clank: '..x...x...x.....', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'X.xxX.xxX.xx..x.',
      },
      {
        lead: 'strings',
        gain: 0.14,
        double: ['cello', -1, 0.12],
        arp: ['spicc', '0121012101210121', 0.06],
        drums: { taiko: 'X...X...X.......', kick: 'X...X...X...X...', snap: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' },
        bass: 'X...X...X...X.x.',
      },
      {
        lead: 'brass',
        gain: 0.085,
        double: ['choir', 0, 0.07],
        stabs: 'x...x...x.......',
        drums: { taiko: 'X...X...X...X.X.', kick: 'X.x.X.x.X.x.X.x.', snap: '....X.......X..x', clank: '..x...x...x...x.', grind: '........x.......' },
        bass: 'X.x.X.x.X.x.X.xx',
      },
    ],
    bell: 'E2',
    killBell: 'B1',
    ringBell: 'E3',
    clear: ['E2', 'B2', 'E3', 'G3', 'B3'],
  },
};

// THE LAMPLIGHTER'S ROUND (Lamplighter Hill): a man who climbs the same hill every evening, in three: boot, boot, ladder. It begins as the old waltz of the
// streets on a music box, G minor, and every terrace of it brings somebody along: the low men, the horn, the strings. Then the climb itself, a rung at a time.
const ROUND_A = 'D4 1 G4 1 Bb4 1 | A4 1.5 G4 .5 F#4 1 | G4 1 Eb4 1 C4 1 | D4 2 - 1 | D4 1 G4 1 Bb4 1 | C5 1 Bb4 1 G4 1 | A4 1 F#4 1 D4 1 | G4 2 - 1';
const ROUND_B = 'Bb3 1 D4 1 F4 1 | G4 1.5 F4 .5 D4 1 | Eb4 1 G4 1 Bb4 1 | A4 2 F4 1 | G4 1 F4 1 D4 1 | Eb4 1.5 D4 .5 C4 1 | D4 1 C4 1 A3 1 | Bb3 2 - 1';
const ROUND_C = 'G3 1 A3 1 Bb3 1 | D4 2 - 1 | A3 1 Bb3 1 C4 1 | Eb4 2 - 1 | Bb3 1 C4 1 D4 1 | F4 2 - 1 | C4 1 D4 1 F#4 1 | A4 2 - 1';
const ROUND_LOW = 'G2 3 | D3 3 | C3 3 | D3 3 | G2 3 | Eb3 3 | D3 1 C3 1 A2 1 | G2 3';
const ROUND_ANSWER = '- 3 | - 2 D4 1 | Eb4 1 D4 1 C4 1 | A3 3 | - 3 | - 2 Bb3 1 | C4 1 A3 1 F#3 1 | G3 3';
const ROUND_A_CHORDS = chords('G2 D3 G3 Bb3 | D2 A2 D3 F#3 | C2 G2 C3 Eb3 | D2 A2 D3 F#3 | G2 D3 G3 Bb3 | Eb2 Bb2 Eb3 G3 | D2 A2 D3 F#3 | G2 D3 G3 Bb3');
const ROUND_B_CHORDS = chords('Bb1 F3 Bb3 D4 | G2 D3 G3 Bb3 | Eb2 Bb2 Eb3 G3 | F2 C3 F3 A3 | G2 D3 G3 Bb3 | C2 G2 C3 Eb3 | D2 A2 D3 F#3 | G2 D3 G3 Bb3');
const ROUND_C_CHORDS = chords('G2 D3 G3 Bb3 | G2 D3 G3 Bb3 | C2 G2 C3 Eb3 | C2 G2 C3 Eb3 | Bb1 F3 Bb3 D4 | Bb1 F3 Bb3 D4 | D2 A2 D3 F#3 | D2 A2 D3 F#3');
const BOOTS = { stamp: 'x...........', snap: '....o...o...' };
const round = {
  name: 'round',
  calm: {
    bpm: 100,
    meter: 3,
    bell: null,
    voices: { mel: 'musicbox', pad: 'cello', melGain: 0.2, padGain: 0.3 },
    phrases: [
      {
        // his boots, and the ladder set down
        mel: [[null, 12]],
        chords: chords('G2 D3 G3 | G2 D3 G3 | G2 D3 G3 | D2 A2 D3'),
        drums: { ...BOOTS, clank: '........o...' },
        bass: 'x...........',
        rest: 0,
      },
      {
        mel: tune(ROUND_A),
        chords: ROUND_A_CHORDS,
        lines: [{ voice: 'monks', gain: 0.11, pan: -0.25, mel: tune(ROUND_LOW) }],
        drums: BOOTS,
        bass: 'x.......x...',
      },
      {
        // a lamp catches, and then the next one
        mel: tune(ROUND_B),
        chords: ROUND_B_CHORDS,
        voices: { mel: 'horn', melGain: 0.14 },
        lines: [
          {
            voice: 'pluck',
            gain: 0.09,
            pan: 0.35,
            mel: tune(
              'Bb3 .5 D4 .5 F4 .5 D4 .5 F4 .5 D4 .5 | G3 .5 Bb3 .5 D4 .5 Bb3 .5 D4 .5 Bb3 .5 | Eb3 .5 G3 .5 Bb3 .5 G3 .5 Bb3 .5 G3 .5 | F3 .5 A3 .5 C4 .5 A3 .5 C4 .5 A3 .5 |' +
                'G3 .5 Bb3 .5 D4 .5 Bb3 .5 D4 .5 Bb3 .5 | C3 .5 Eb3 .5 G3 .5 Eb3 .5 G3 .5 Eb3 .5 | D3 .5 F#3 .5 A3 .5 F#3 .5 A3 .5 F#3 .5 | G3 .5 Bb3 .5 D4 .5 Bb3 .5 G3 1',
            ),
          },
        ],
        drums: { kick: 'x...........', snap: '....x...x...', hat: '..o...o...o.' },
        bass: 'x.....x.x...',
      },
      {
        // the men of the hill walk with him; a horn answers from the terrace above
        mel: tune(ROUND_A.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (Number(o) - 1))),
        chords: ROUND_A_CHORDS,
        voices: { mel: 'monks', melGain: 0.22 },
        lines: [
          { voice: 'horn', gain: 0.09, pan: 0.3, mel: tune(ROUND_ANSWER) },
          { voice: 'musicbox', gain: 0.07, pan: -0.4, mel: tune(ROUND_A) },
        ],
        drums: { kick: 'x.....x.....', stamp: 'x...x...x...', snap: '....x...x..o', hat: 'o.o.o.o.o.o.' },
        bass: 'x..x..x.x...',
        rest: 0,
      },
      {
        // the climb: three steps and a rung, each a little higher, and at the top you can see it all
        mel: tune(ROUND_C),
        chords: ROUND_C_CHORDS,
        voices: { mel: 'strings', melGain: 0.13 },
        lines: [
          { voice: 'cello', gain: 0.13, pan: -0.3, mel: tune('G2 3 | Bb2 3 | A2 3 | C3 3 | Bb2 3 | D3 3 | C3 3 | F#3 3') },
          { voice: 'choir', gain: 0.055, pan: 0.3, mel: tune('- 3 | - 3 | - 3 | - 3 | D4 3 | D4 3 | D4 3 | F#4 3') },
        ],
        drums: { taiko: 'x...........', kick: 'x.......x...', stamp: 'x...x...x...', snap: '......o...oo' },
        bass: 'x...x...x...',
        rest: 0,
      },
    ],
    order: [0, 1, 2, 3, 4, 2, 3],
    rest: 0,
  },
  battle: {
    bpm: 172,
    meter: 3,
    roots: [
      ...['G1', 'D2', 'C2', 'D2', 'G1', 'Eb2', 'D2', 'G1'],
      ...['G1', 'G1', 'C2', 'C2', 'Bb1', 'Bb1', 'D2', 'D2'],
      ...['Bb1', 'G1', 'Eb2', 'F1', 'G1', 'C2', 'D2', 'G1'],
    ],
    chords: {
      G1: ['G2', 'Bb2', 'D3'],
      D2: ['D3', 'F#3', 'A3'],
      C2: ['C3', 'Eb3', 'G3'],
      Eb2: ['Eb3', 'G3', 'Bb3'],
      Bb1: ['Bb2', 'D3', 'F3'],
      F1: ['F2', 'A2', 'C3'],
    },
    lead: [...bars(ROUND_A), ...bars(ROUND_C), ...bars(ROUND_B)],
    band: [
      {
        // one great boot to the bar
        lead: 'horn',
        gain: 0.13,
        double: ['monks', -1, 0.15],
        stabs: 'X.......x...',
        drums: { taiko: 'X.......x.x.', kick: 'X.....x.x...', snap: '....X...X...', stamp: 'X...........', hat: 'o.o.o.o.o.o.' },
        bass: 'X.x.X.x.X.x.',
      },
      {
        // the climb, at a run
        lead: 'strings',
        gain: 0.14,
        double: ['horn', -1, 0.09],
        arp: ['spicc', '012101210121', 0.065],
        drums: { taiko: 'X..x..X..x..', kick: 'X.....X.....', snap: '......X...xx', clank: 'x...........', hat: 'x.ox.ox.ox.o' },
        bass: 'X..X..X..X..',
      },
      {
        lead: 'brass',
        gain: 0.085,
        double: ['choir', 0, 0.075],
        stabs: 'X...x...x...',
        drums: { taiko: 'X...X...X.X.', kick: 'X.x.X.x.X.x.', snap: '....X...X..x', stamp: 'X...X...X...', hat: 'x.x.x.x.x.x.' },
        bass: 'X.xxX.xxX.xx',
      },
    ],
    bell: 'G2',
    killBell: 'D3',
    ringBell: 'G3',
    clear: ['G2', 'D3', 'G3', 'Bb3', 'D4'],
  },
};

const octave = (s, k = 1) => s.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (Number(o) + k));
// THE UNDERTOW: B flat minor. The tune is the riff: something very big that pulls twice, reaches, and is dragged back.
const UR =
  'Bb2 .5 Bb2 .5 F3 1 E3 .5 F3 .5 Db3 1 | Bb2 .5 Bb2 .5 Ab2 1 Bb2 2 | Gb2 .5 Gb2 .5 Db3 1 C3 .5 Db3 .5 Bb2 1 | Gb2 .5 Gb2 .5 F2 1 Gb2 2 | Eb3 .5 Eb3 .5 Bb3 1 A3 .5 Bb3 .5 Gb3 1 | Eb3 .5 Eb3 .5 Db3 1 Eb3 2 | F3 .5 F3 .5 C4 1 B3 .5 C4 .5 A3 1 | F3 1 Gb3 1 F3 2';
const UT = 'F4 3 Eb4 .5 Db4 .5 | Db4 2 Bb3 2 | Bb3 1 Db4 1 Gb4 2 | F4 3 - 1 | Gb4 3 F4 .5 Eb4 .5 | Eb4 1 F4 1 Gb4 2 | A4 3 Gb4 1 | F4 3 - 1';
const UL =
  'Ab3 1 Db4 1 F4 2 | Eb4 1.5 F4 .5 Eb4 1 C4 1 | Db4 1 F4 1 Bb4 2 | Ab4 3 Gb4 1 | F4 2 Gb4 1 Ab4 1 | Gb4 1.5 F4 .5 Eb4 1 Db4 1 | C4 1 Eb4 1 Gb4 1 Eb4 1 | F4 2 A3 1 C4 1';
const URc = chords('Bb1 F2 Bb2 | Bb1 F2 Bb2 | Gb1 Db2 Gb2 | Gb1 Db2 Gb2 | Eb2 Bb2 Eb3 | Eb2 Bb2 Eb3 | F1 C3 F3 | F1 C3 F3'),
  UTc = chords('Bb1 F3 Bb3 Db4 | Bb1 F3 Bb3 Db4 | Gb1 Db3 Gb3 Bb3 | Gb1 Db3 Gb3 Bb3 | Eb2 Bb2 Eb3 Gb3 | Eb2 Bb2 Eb3 Gb3 | F1 C3 F3 A3 | F1 C3 F3 A3'),
  ULc = chords('Db2 Ab2 Db3 F3 | Ab1 Eb3 Ab3 C4 | Bb1 F3 Bb3 Db4 | Gb1 Db3 Gb3 Bb3 | Db2 Ab2 Db3 F3 | Eb2 Bb2 Eb3 Gb3 | Ab1 Eb3 Ab3 C4 | F1 C3 F3 A3');
const DRAG = { kick: 'x.x.x.......x...', stamp: 'x.x.x...........' };
const undertow = {
  name: 'undertow',
  calm: {
    bpm: 104,
    meter: 4,
    bell: null,
    voices: { mel: 'monks', pad: 'cello', melGain: 0.2, padGain: 0.3 },
    phrases: [
      {
        mel: tune(UR.split('|').slice(0, 2).join('|')),
        chords: URc.slice(0, 2),
        voices: { mel: 'cello', melGain: 0.24 },
        lines: [{ voice: 'piano', gain: 0.2, pan: 0.2, mel: tune(UR.split('|').slice(0, 2).join('|')) }],
        drums: { ...DRAG },
        bass: 'x.x.x.......x...',
        rest: 0,
      },
      {
        mel: tune(UR),
        chords: URc,
        voices: { mel: 'cello', melGain: 0.22 },
        lines: [
          { voice: 'piano', gain: 0.16, pan: 0.2, mel: tune(UR) },
          { voice: 'monks', gain: 0.16, pan: -0.2, mel: tune('- 4 | - 2 F3 1 Db3 1 | - 4 | - 2 Db3 1 Bb2 1 | - 4 | - 2 Bb3 1 Gb3 1 | - 4 | - 2 C4 1 A3 1') },
        ],
        drums: { ...DRAG, snap: '............x...', hat: '..o...o...o...o.' },
        bass: 'x.x.x.......x...',
        rest: 0,
      },
      {
        mel: tune(octave(UT, -1)),
        chords: UTc,
        lines: [
          { voice: 'cello', gain: 0.15, pan: 0.25, mel: tune(UR) },
          { voice: 'horn', gain: 0.07, pan: -0.35, mel: tune(UT) },
        ],
        voices: { melGain: 0.23 },
        drums: { kick: 'x.x.x...x.x.....', snap: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'x.x.x...x.x...x.',
        rest: 0,
      },
      {
        mel: tune(UL),
        chords: ULc,
        voices: { mel: 'strings', melGain: 0.12 },
        lines: [{ voice: 'monks', gain: 0.14, pan: 0.2, mel: tune('Db3 4 | C3 4 | Db3 4 | Bb2 4 | Ab2 4 | Bb2 4 | C3 4 | A2 4') }],
        drums: { kick: 'x.......x.x.....', snap: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' },
        bass: 'x..x..x.x..x..x.',
        rest: 0,
      },
    ],
    order: [0, 1, 2, 3, 1, 2],
    rest: 0,
  },
  battle: {
    bpm: 146,
    meter: 4,
    roots: [
      ...['Bb1', 'Bb1', 'Gb1', 'Gb1', 'Eb2', 'Eb2', 'F1', 'F1'],
      ...['Bb1', 'Bb1', 'Gb1', 'Gb1', 'Eb2', 'Eb2', 'F1', 'F1'],
      ...['Db2', 'Ab1', 'Bb1', 'Gb1', 'Db2', 'Eb2', 'Ab1', 'F1'],
    ],
    chords: {
      Bb1: ['Bb2', 'Db3', 'F3'],
      Gb1: ['Gb2', 'Bb2', 'Db3'],
      Eb2: ['Eb3', 'Gb3', 'Bb3'],
      F1: ['F2', 'A2', 'C3'],
      Db2: ['Db3', 'F3', 'Ab3'],
      Ab1: ['Ab2', 'C3', 'Eb3'],
    },
    lead: [...bars(UR), ...bars(UT), ...bars(UL)],
    band: [
      {
        lead: 'rust',
        gain: 0.22,
        double: ['monks', 0, 0.19],
        stabs: 'x.x.x...........',
        drums: { taiko: 'X.X.X.......X.X.', kick: 'X.X.X...X.X.X...', snap: '....X.......X..o', hat: 'x.o.x.o.x.o.x.o.', clank: '..........x.....' },
        bass: 'X.X.X.xxX.X.X.xx',
      },
      {
        lead: 'horn',
        gain: 0.15,
        double: ['monks', -1, 0.18],
        arp: ['spicc', '0120120120120121', 0.055],
        drums: { taiko: 'X.X.X...X.X.X...', kick: 'X.x.X.x.X.x.X.x.', snap: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.' },
        bass: 'X.X.X.x.X.X.X.x.',
      },
      {
        lead: 'strings',
        gain: 0.15,
        double: ['horn', -1, 0.12],
        stabs: 'x.....x.....x...',
        drums: { taiko: 'X.....X.....X...', kick: 'X..X..X..X..X.X.', snap: '....X..o....X.xx', hat: 'o.o.o.o.o.o.o.o.', clank: '..x...x...x...x.' },
        bass: 'X..X..X..X..X.X.',
      },
    ],
    bell: 'Bb1',
    killBell: 'F2',
    ringBell: 'Bb2',
    clear: ['Bb1', 'F2', 'Bb2', 'Db3', 'F3'],
  },
};

export const E1_THEMES = { streets, count, haul, ebb, round, undertow, goahead, rope, ropeboss, signal, chant, cantor };

/**
 * What each level does with its tune: `key` in semitones, `tempo` as a factor, `lead` the instrument that carries it, `without` parts left out, `from` the
 * phrase of the order it opens on, `boss` the piece of the creature that waits there. The first level of a tune plays it plainest, and no two levels in a
 * row have the same lead.
 */
export const E1_LEVELS = {
  C1E1M01: { tune: 'harbour' },
  C1E1M02: { tune: 'count' },
  C1E1M03: { tune: 'haul' },
  C1E1M04: { tune: 'ebb' }, // (`haul` and `ebb`: the owner listened and said yes, 2026-12-24)
  C1E1M05: { tune: 'round' }, // (the owner listened and said yes, 2026-12-25)
  C1E1M06: { tune: 'undertow' }, // (the owner listened and said yes, 2026-12-29; the other one they liked waits in design/music/two-hundred-aboard.mjs)
  C1E1M07: { tune: 'goahead' }, // (the owner listened and said yes, 2026-12-30)
  C1E1M08: { tune: 'rope', boss: { cantor: 'ropeboss' } }, // (the owner listened and said yes, 2026-12-30: "Both tunes are fantastic btw")
  C1E1S01: { tune: 'signal', key: -3, tempo: 0.94, lead: 'horn', from: 3 },
};
/** the owner listened and said yes (2026-12-23); false = the whole episode plays the harbour's tune, as before */
export const E1_ON = true;
