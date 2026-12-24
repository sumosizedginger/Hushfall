// EPISODE 1'S NEW MUSIC AS DATA (design/MUSIC_PLAN.md, 2026-12-23): two place tunes, the Cantor's piece, and what each of the nine levels does with its
// tune. Notes only; score.js turns them into events. Every tune here is original.
//
// What is new against the first eight themes: a phrase may give the length of each bar (`bars`), so a waltz can lose a beat; `style: 'waltz'` plays the
// chords as bass, chord, chord; `morse` spells something on a far radio; `breath` is the air the Cantor takes before every ring; `phases` gives a boss's
// piece a part for each part of the fight.

const LOW = 'cello';

// THE STREETS (Customs Hall, the Fishmarket, the Chandlery, Lamplighter Hill): a clerk's waltz in G minor on a wheezing reed. Every fourth bar is one beat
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

// THE TOWER (Signal House, the Bell Tower, the Lighthouse Cellar): one bell, and a voice on the radio that nearly makes a tune and never lands on the note
// it wants. Between phrases somebody is sending a number. Battle: the tune finds its feet, and the number becomes the riff.
const TOWER_CHORDS = {
  B1: ['B2', 'D3', 'F#3'],
  G1: ['G2', 'B2', 'D3'],
  A1: ['A2', 'C#3', 'E3'],
  E2: ['E3', 'G3', 'B3'],
  'F#1': ['F#2', 'A#2', 'C#3'],
  D2: ['D3', 'F#3', 'A3'],
};
const TOWER_TUNE = [
  [['B4', 2], ['D5', 2]], // prettier-ignore
  [['C#5', 2], [null, 1], ['B4', 1]], // prettier-ignore
  [['B4', 1], ['A4', 1], ['G4', 2]], // prettier-ignore
  [['A4', 4]],
  [['B4', 2], ['D5', 2]], // prettier-ignore
  [['E5', 1], ['D5', 1], ['B4', 2]], // prettier-ignore
  [['C#5', 2], ['A#4', 2]], // prettier-ignore
  [['B4', 4]],
];
const TOWER_ROOTS = ['B1', 'B1', 'G1', 'A1', 'B1', 'E2', 'F#1', 'B1'];
const TOWER_HIGH = [
  [['D5', 3], ['B4', 1]], // prettier-ignore
  [['C#5', 3], ['A4', 1]], // prettier-ignore
  [['B4', 1], ['C#5', 1], ['D5', 2]], // prettier-ignore
  [['F#5', 4]],
  [['G5', 2], ['F#5', 1], ['D5', 1]], // prettier-ignore
  [['F#5', 2], ['D5', 2]], // prettier-ignore
  [['E5', 1], ['D5', 1], ['B4', 2]], // prettier-ignore
  [['C#5', 2], ['A#4', 2]], // prettier-ignore
];
const TOWER_HIGH_ROOTS = ['G1', 'A1', 'B1', 'B1', 'G1', 'D2', 'E2', 'F#1'];
// the number as a rhythm, short and long: 2, 1, 3
const two = (n) => [[n, 0.5], [n, 0.5], [n, 1], [n, 1], [n, 1]], // prettier-ignore
  one = (n) => [[n, 0.5], [n, 1], [n, 1], [n, 1], [null, 0.5]], // prettier-ignore
  three = (n) => [[n, 0.5], [n, 0.5], [n, 0.5], [n, 1], [n, 1], [null, 0.5]]; // prettier-ignore

const tower = {
  name: 'tower',
  calm: {
    bpm: 50,
    meter: 4,
    bell: 'B2',
    bellGain: 0.13,
    voices: { mel: 'radio', pad: 'harmonium', melGain: 0.21, padGain: 1 },
    phrases: [
      {
        mel: [['B3', 2], [null, 0.5], ['D4', 1.5], ['C#4', 2], [null, 2], ['B3', 1], ['A3', 1], ['F#3', 2], [null, 1], ['A3', 3]], // prettier-ignore
        chords: [
          ['B1', 'F#2', 'B2', 'D3'],
          ['F#2', 'C#3', 'F#3', 'A3'],
          ['G2', 'D3', 'G3', 'B3'],
          ['A2', 'E3', 'A3', 'C#4'],
        ],
        rest: 5,
      },
      {
        // nobody speaks; the number is sent
        mel: [[null, 16]],
        morse: { at: 2.5, text: '213' },
        chords: [
          ['B1', 'F#2', 'B2', 'F#3'],
          ['B1', 'F#2', 'B2', 'D3'],
          ['G2', 'D3', 'G3', 'B3'],
          ['B1', 'F#2', 'B2', 'D3'],
        ],
        rest: 2,
      },
      {
        mel: [['F#4', 1.5], ['E4', 0.5], ['D4', 2], ['C#4', 1], [null, 1], ['D4', 2], ['E4', 2], ['C#4', 1], [null, 1], ['B3', 1], ['C#4', 3]], // prettier-ignore
        chords: [
          ['B1', 'F#2', 'B2', 'D3'],
          ['G2', 'D3', 'G3', 'B3'],
          ['A2', 'E3', 'A3', 'C#4'],
          ['F#2', 'C#3', 'F#3', 'A#3'],
        ],
        rest: 5,
      },
      {
        // under the floor
        mel: [['B2', 3], ['C#3', 1], ['D3', 2], ['A2', 2], ['G2', 3], ['A2', 1], ['F#2', 4]], // prettier-ignore
        chords: [
          ['B1', 'F#2', 'B2', 'D3'],
          ['D2', 'A2', 'D3', 'F#3'],
          ['G1', 'D2', 'G2', 'B2'],
          ['F#2', 'C#3', 'F#3', 'A#3'],
        ],
        voices: { mel: LOW, melGain: 0.14 },
        rest: 4,
      },
      {
        // for a moment the harbour's hymn comes through, and is lost
        mel: [['B3', 1], ['D4', 1], ['F#4', 1], ['E4', 1.5], ['D4', 0.5], ['C#4', 1], [null, 10]], // prettier-ignore
        static: [6, 6.4, 7.5, 9, 9.3, 12],
        chords: [
          ['B1', 'F#2', 'B2', 'D3'],
          ['E2', 'B2', 'E3', 'G3'],
          ['B1', 'F#2', 'B2', 'F#3'],
          ['B1', 'F#2', 'B2', 'F#3'],
        ],
        rest: 3,
      },
    ],
    order: [0, 1, 3, 2, 4, 1, 0, 3, 2],
    rest: 4,
  },
  battle: {
    bpm: 128,
    meter: 4,
    roots: [...TOWER_ROOTS, ...TOWER_HIGH_ROOTS, ...['B1', 'G1', 'F#1', 'B1', 'B1', 'G1', 'F#1', 'B1']],
    chords: TOWER_CHORDS,
    lead: [...TOWER_TUNE, ...TOWER_HIGH, two('B4'), one('D5'), three('C#5'), [['B4', 4]], two('D5'), one('B4'), three('A#4'), [['B4', 4]]],
    bell: 'B2',
    killBell: 'F#2',
    ringBell: 'B2',
    clear: ['B1', 'F#2', 'B2', 'D3', 'F#3'],
  },
};

// THE CANTOR (the boss of the Bell Tower): the tower's tune taken over by a choir that breathes in before every ring. It sings alone and slowly; at half
// health the tower's own tune breaks in over it; near the end there is only the number, counted at the player.
const cantor = {
  name: 'cantor',
  calm: tower.calm,
  battle: {
    bpm: 116,
    meter: 4,
    voices: { lead: 'choir', leadGain: 0.13 },
    breath: 4,
    phases: [
      [0, 16],
      [16, 16],
      [32, 8],
    ],
    roots: [
      ...['B1', 'B1', 'A1', 'B1', 'B1', 'E2', 'F#1', 'B1'],
      ...['B1', 'G1', 'F#1', 'B1', 'E2', 'D2', 'F#1', 'B1'],
      ...TOWER_ROOTS,
      ...TOWER_HIGH_ROOTS,
      ...['B1', 'G1', 'F#1', 'B1', 'B1', 'G1', 'F#1', 'F#1'],
    ],
    chords: TOWER_CHORDS,
    lead: [
      [['B4', 4]],
      [['D5', 4]],
      [['C#5', 2], ['A4', 2]], // prettier-ignore
      [['F#4', 3], [null, 1]], // prettier-ignore
      [['B4', 4]],
      [['E5', 4]],
      [['D5', 1], ['C#5', 3]], // prettier-ignore
      [['B4', 3], [null, 1]], // prettier-ignore
      [['F#5', 4]],
      [['D5', 2], ['B4', 2]], // prettier-ignore
      [['C#5', 4]],
      [['D5', 2], [null, 2]], // prettier-ignore
      [['G4', 2], ['B4', 2]], // prettier-ignore
      [['A4', 4]],
      [['A#4', 4]],
      [['B4', 3], [null, 1]], // prettier-ignore
      ...TOWER_TUNE,
      ...TOWER_HIGH,
      ...[two('B4'), one('B4'), three('C#5'), two('D5'), two('F#5'), one('G5'), three('F#5'), [['A#5', 4]]],
    ],
    bell: 'B1',
    killBell: 'F#2',
    ringBell: 'B2',
    clear: ['B1', 'F#2', 'B2', 'D3', 'F#3'],
  },
};

export const E1_THEMES = { streets, tower, cantor };

/**
 * What each level does with its tune: `key` in semitones, `tempo` as a factor, `lead` the instrument that carries it, `without` parts left out, `from` the
 * phrase of the order it opens on, `boss` the piece of the creature that waits there. The first level of a tune plays it plainest, and no two levels in a
 * row have the same lead.
 */
export const E1_LEVELS = {
  C1E1M01: { tune: 'harbour' },
  C1E1M02: { tune: 'streets' },
  C1E1M03: { tune: 'streets', key: 2, tempo: 1.1, lead: 'fiddle', from: 1 },
  C1E1M04: { tune: 'streets', key: -5, tempo: 0.78, lead: 'glass', without: ['stamp'], from: 4 },
  C1E1M05: { tune: 'streets', key: -2, tempo: 0.9, lead: 'musicbox', from: 2 },
  C1E1M06: { tune: 'harbour', key: -3, tempo: 1.08, lead: 'reed', from: 3 },
  C1E1M07: { tune: 'tower' },
  C1E1M08: { tune: 'tower', key: -2, tempo: 0.9, lead: 'choir', without: ['morse'], from: 3, boss: { cantor: 'cantor' } },
  C1E1S01: { tune: 'tower', key: 3, lead: 'musicbox', from: 4 },
};
/** false until the owner has listened to the sound files and said yes (design/MUSIC_PLAN.md, "Order of work"): the game plays the harbour's tune */
export const E1_ON = false;
