// THE SCORE: the themes as DATA and the pure functions that turn a theme, a bar and a fight's level into
// note events. No WebAudio here: `music.js` performs what this returns, and the node tests read it directly.
// A theme has a CALM version (the place's tune) and a BATTLE version of the same tune (darker, twice as fast), and a fight has four
// levels: 0 calm, 1 noticed (a pulse and a held low note), 2 fighting (the band and the tune), 3 overwhelmed (sixteenths, toms,
// the tune an octave up, a choir). Every tune here is original. An event: { at, dur (beats), voice, f (Hz, pitched voices), gain, pan, glide (Hz it
// slides from), vib (cents) }.

import { E1_LEVELS, E1_ON, E1_THEMES } from './themes_e1.js';

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'D3', 'Bb1', 'C#4' -> Hz (A4 = 440, equal temperament) */
export function NOTE(n) {
  const m = /^([A-G])(b|#)?(-?\d)$/.exec(n);
  if (!m) throw new Error('bad note ' + n);
  const semi = NAMES[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) + 12 * (Number(m[3]) + 1);
  return 440 * 2 ** ((semi - 69) / 12);
}

// ---- the instruments: a spectrum each (harmonic number k at frequency f -> amplitude), performed as one PeriodicWave per note ----
const res = (f, fc, bw, g) => g / (1 + ((f - fc) / (bw / 2)) ** 2);
export const SPECTRA = {
  cello: (f, k) => (1 / k ** 0.9) * (res(f, 420, 380, 1) + res(f, 1500, 700, 0.45) + res(f, 2900, 600, 0.12) + 0.03),
  harmonium: (f, k) => (1 / k ** 0.75) * (res(f, 320, 400, 0.7) + res(f, 1150, 900, 0.5) + 0.04),
  brass: (f, k) => (1 / k ** 0.45) * (res(f, 650, 500, 0.8) + res(f, 1350, 900, 0.7) + res(f, 2600, 1200, 0.25) + 0.05),
  choir: (f, k) => (1 / k ** 0.6) * (res(f, 700, 160, 1) + res(f, 1150, 180, 0.6) + res(f, 2700, 300, 0.15) + 0.01),
  bass: (f, k) => 1 / k ** 1.1,
  // a glass harmonica: nearly a sine, a few high partials
  // a small accordion, two reeds of it a hair apart; a fiddle, all nose; a pin on a comb; a gut string; a voice through a cheap speaker; a key held down
  reed: (f, k) => (1 / k ** 0.6) * (k % 2 ? 1 : 0.45) * (res(f, 900, 900, 0.8) + res(f, 2300, 900, 0.35) + 0.05),
  fiddle: (f, k) => (1 / k ** 0.8) * (res(f, 480, 300, 0.8) + res(f, 1200, 500, 0.8) + res(f, 3000, 900, 0.4) + 0.03),
  musicbox: (f, k) => ({ 1: 1, 3: 0.12, 4: 0.35, 7: 0.1, 10: 0.05 })[k] ?? 0,
  pluck: (f, k) => (1 / k ** 1.25) * (res(f, 350, 500, 1) + 0.12),
  radio: (f, k) => (1 / k ** 0.35) * res(f, 1150, 750, 1) * (f > 380 && f < 2700 ? 1 : 0.02),
  beep: (f, k) => (k === 1 ? 1 : k === 3 ? 0.08 : 0),
  // a section of strings; men's voices on 'oh'; one woman's on 'ah'; a piano nobody has tuned; a low guitar through a broken amplifier
  strings: (f, k) => (1 / k ** 0.75) * (res(f, 500, 500, 0.9) + res(f, 1300, 900, 0.6) + res(f, 3200, 1500, 0.3) + 0.05),
  monks: (f, k) => (1 / k ** 0.65) * (res(f, 400, 170, 1) + res(f, 780, 180, 0.65) + res(f, 2500, 400, 0.12) + 0.015),
  voice: (f, k) => (1 / k ** 0.8) * (res(f, 820, 420, 1) + res(f, 1250, 300, 0.5) + res(f, 2900, 500, 0.3) + 0.05),
  piano: (f, k) => (1 / k ** 1.35) * (k === 7 ? 0.3 : 1),
  rust: (f, k) => (1 / k ** 0.7) * (res(f, 380, 500, 0.8) + res(f, 1700, 900, 0.5) + 0.06),
  glass: (f, k) => (k === 1 ? 1 : k === 2 ? 0.22 : k === 3 ? 0.1 : k === 4 ? 0.05 : k === 6 ? 0.03 : 0) * (f < 5000 ? 1 : 0.2),
};
/** the voices that are pitched notes (the rest are drums and the bell) and how each one moves */
export const VOICES = {
  cello: { att: 0.12, rel: 0.35, bus: 'clean' },
  harmonium: { att: 0.35, rel: 0.9, bus: 'clean', trem: 0.05 },
  choir: { att: 0.25, rel: 0.3, bus: 'clean' },
  brass: { att: 0.03, rel: 0.1, bus: 'drive' },
  bass: { att: 0.004, rel: 0.05, bus: 'drive' },
  chordBrass: { att: 0.06, rel: 0.12, bus: 'drive', spectrum: 'brass' },
  horn: { att: 0.16, rel: 0.45, bus: 'clean', spectrum: 'brass' },
  // the Gate's voice: slow to speak, long to die // a band's horn, played soft: the calm voice of the works
  glass: { att: 0.3, rel: 1.2, bus: 'clean' },
  reed: { att: 0.05, rel: 0.12, bus: 'clean' },
  fiddle: { att: 0.07, rel: 0.2, bus: 'clean' },
  musicbox: { att: 0.003, rel: 0.9, bus: 'clean', decay: 0.55 }, // (`decay`: struck, not blown: it dies by itself, in so many seconds)
  pluck: { att: 0.005, rel: 0.25, bus: 'clean', decay: 0.32 },
  radio: { att: 0.09, rel: 0.12, bus: 'drive' },
  beep: { att: 0.006, rel: 0.02, bus: 'clean' },
  // (`ens`: so many players, [cents off, how far to the side]; `swell`: a long note grows)
  strings: { att: 0.13, rel: 0.45, bus: 'clean', swell: 0.7, ens: [[-9, -0.6], [3, 0], [10, 0.6]] }, // prettier-ignore
  spicc: { att: 0.008, rel: 0.12, bus: 'clean', decay: 0.13, spectrum: 'strings', ens: [[-7, -0.4], [7, 0.4]] }, // prettier-ignore
  monks: { att: 0.16, rel: 0.5, bus: 'clean', swell: 0.8, ens: [[-11, -0.5], [2, 0.1], [9, 0.5]] }, // prettier-ignore
  voice: { att: 0.12, rel: 0.4, bus: 'clean', swell: 0.65 },
  piano: { att: 0.003, rel: 0.35, bus: 'clean', decay: 0.75, ens: [[-3, -0.15], [4, 0.15]] }, // prettier-ignore
  rust: { att: 0.006, rel: 0.12, bus: 'drive', decay: 0.7 },
};
export const DRUMS = ['kick', 'snare', 'hat', 'tomH', 'tomL', 'anvil', 'crash', 'boom', 'bell', 'stamp', 'static', 'breath', 'snap', 'taiko', 'clank', 'grind'];

/** the imaginary coefficients of a PeriodicWave for `voice` at `f0` (index 0 is the DC term, always 0); harmonics stop at maxHz */
export function harmonics(voice, f0, maxHz = 6000) {
  const spec = SPECTRA[VOICES[voice]?.spectrum ?? voice];
  if (!spec) throw new Error('no spectrum ' + voice);
  const n = Math.max(1, Math.min(96, Math.floor(maxHz / f0))),
    im = new Float32Array(n + 1);
  for (let k = 1; k <= n; k++) im[k] = spec(k * f0, k);
  return im;
}

// ---- THE THEMES ----
// HARBOUR (Campaign 1, Episode 1): the Tollbearers' hymn. Calm: D Dorian, 63 bpm in three, a cello over a pump organ, a far bell
// (tuned so D, F and A are its own partials) at each phrase. Battle: the same tune in D Aeolian (B becomes Bb), 126 bpm in four, on brass.
export const THEMES = {
  harbour: {
    name: 'harbour',
    calm: {
      bpm: 63,
      meter: 3,
      bell: 'D3',
      phrases: [
        {
          mel: [
            ['D3', 1],
            ['F3', 1],
            ['A3', 1],
            ['G3', 1.5],
            ['F3', 0.5],
            ['E3', 1],
            ['F3', 1],
            ['E3', 1],
            ['C3', 1],
            ['D3', 3],
          ],
          chords: [
            ['D2', 'D3', 'F3', 'A3'],
            ['G2', 'G3', 'B3', 'D4'],
            ['F2', 'F3', 'A3', 'C4'],
            ['D2', 'D3', 'F3', 'A3'],
          ],
        },
        {
          mel: [
            ['A3', 1],
            ['B3', 1],
            ['C4', 1],
            ['D4', 2],
            ['A3', 1],
            ['B3', 1],
            ['A3', 1],
            ['G3', 1],
            ['A3', 3],
          ],
          chords: [
            ['A2', 'E3', 'A3', 'C4'],
            ['G2', 'G3', 'B3', 'D4'],
            ['E2', 'E3', 'G3', 'B3'],
            ['A2', 'E3', 'A3', 'C4'],
          ],
        },
        {
          // the answer, low
          mel: [
            ['D3', 2],
            ['E3', 1],
            ['F3', 1.5],
            ['E3', 0.5],
            ['D3', 1],
            ['C3', 2],
            ['D3', 1],
            ['A2', 3],
          ],
          chords: [
            ['D2', 'D3', 'F3', 'A3'],
            ['Bb1', 'D3', 'F3', 'Bb3'],
            ['C2', 'C3', 'E3', 'G3'],
            ['A1', 'A2', 'E3', 'A3'],
          ],
          rest: 5,
        },
        {
          // far off, a horn over the water
          mel: [
            ['D4', 1.5],
            ['C4', 0.5],
            ['A3', 1],
            ['C4', 2],
            ['B3', 1],
            ['A3', 1],
            ['G3', 1],
            ['F3', 1],
            ['E3', 3],
          ],
          chords: [
            ['D2', 'D3', 'F3', 'A3'],
            ['G2', 'G3', 'B3', 'D4'],
            ['F2', 'F3', 'A3', 'C4'],
            ['A1', 'A2', 'E3', 'A3'],
          ],
          voices: { mel: 'horn', melGain: 0.09 },
          rest: 4,
        },
        {
          // almost nothing: the harmonium breathes, three notes, and the harbour is heard
          mel: [
            [null, 4],
            ['A3', 1],
            ['F3', 1],
            ['D3', 3],
            [null, 3],
          ],
          chords: [
            ['D2', 'D3', 'A3', 'D4'],
            ['Bb1', 'D3', 'F3', 'Bb3'],
            ['D2', 'D3', 'F3', 'A3'],
            ['D2', 'D3', 'A3', 'D4'],
          ],
          rest: 9,
        },
      ],
      order: [0, 1, 4, 3, 2, 4, 1, 3, 0, 2, 4],
      rest: 2, // beats of breath between phrases
    },
    battle: {
      bpm: 126,
      meter: 4,
      // three sections of eight bars: the tune, its answer, and a riff that leaves the guns room; each fight comes in on the next one (music.js)
      roots: [
        ...['D2', 'C2', 'F2', 'D2', 'Bb1', 'D2', 'G1', 'A1'],
        ...['Bb1', 'C2', 'D2', 'D2', 'G1', 'Bb1', 'A1', 'A1'],
        ...['D2', 'D2', 'F2', 'C2', 'D2', 'D2', 'Bb1', 'A1'],
      ],
      chords: {
        D2: ['D3', 'F3', 'A3'],
        C2: ['C3', 'E3', 'G3'],
        F2: ['F3', 'A3', 'C4'],
        Bb1: ['Bb2', 'D3', 'F3'],
        G1: ['G2', 'Bb2', 'D3'],
        A1: ['A2', 'C#3', 'E3'],
      },
      lead: [
        [
          ['D4', 2],
          ['F4', 1],
          ['A4', 1],
        ],
        [
          ['G4', 1.5],
          ['F4', 0.5],
          ['E4', 2],
        ],
        [
          ['F4', 1],
          ['E4', 1],
          ['C4', 2],
        ],
        [['D4', 4]],
        [
          ['A4', 1],
          ['Bb4', 1],
          ['C5', 2],
        ],
        [
          ['D5', 3],
          ['A4', 1],
        ],
        [
          ['Bb4', 1],
          ['A4', 1],
          ['G4', 2],
        ],
        [['A4', 4]],
        // the answer
        [
          ['D4', 1.5],
          ['F4', 0.5],
          ['D4', 2],
        ],
        [
          ['E4', 1.5],
          ['G4', 0.5],
          ['E4', 2],
        ],
        [
          ['F4', 1],
          ['E4', 1],
          ['D4', 2],
        ],
        [
          ['A3', 1],
          ['D4', 3],
        ],
        [
          ['G4', 1],
          ['F4', 1],
          ['D4', 2],
        ],
        [
          ['F4', 1],
          ['D4', 1],
          ['Bb4', 2],
        ],
        [
          ['A4', 1],
          ['G4', 1],
          ['E4', 2],
        ],
        [['C#4', 4]],
        // the riff
        [
          ['D4', 0.5],
          ['D4', 0.5],
          ['F4', 1],
          [null, 2],
        ],
        [
          ['D4', 0.5],
          ['D4', 0.5],
          ['G4', 1],
          [null, 1],
          ['F4', 1],
        ],
        [
          ['A4', 2],
          [null, 2],
        ],
        [
          ['G4', 1],
          ['E4', 1],
          [null, 2],
        ],
        [
          ['D4', 0.5],
          ['D4', 0.5],
          ['F4', 1],
          [null, 2],
        ],
        [
          ['A4', 1],
          ['G4', 1],
          ['F4', 1],
          ['E4', 1],
        ],
        [
          ['D4', 2],
          [null, 2],
        ],
        [
          ['E4', 2],
          ['C#4', 2],
        ],
      ],
      bell: 'D2',
      killBell: 'A2',
      clear: ['D2', 'A2', 'D3', 'F3', 'A3'],
    },
  },
  // THE WORKS (Campaign 1, Episode 2: the salt pans, the kilns, the rail yard, the pumps): a colliery band's slow chorale in E minor on soft horns
  // over the organ, an anvil keeping time on two and
  // four. Battle: the same tune twice as fast in E Phrygian (F sharp becomes F), on brass, the bass walking down to a B major turn.
  works: {
    name: 'works',
    calm: {
      bpm: 66,
      meter: 4,
      bell: null,
      voices: { mel: 'horn', pad: 'harmonium', melGain: 0.11 },
      tick: { voice: 'anvil', beats: [1, 3], gain: 0.025, pan: 0.45 },
      phrases: [
        {
          mel: [
            ['E3', 2],
            ['G3', 1],
            ['A3', 1],
            ['B3', 2],
            ['A3', 1],
            ['G3', 1],
            ['A3', 1],
            ['G3', 1],
            ['F#3', 1],
            ['D3', 1],
            ['E3', 4],
          ],
          chords: [
            ['E2', 'E3', 'G3', 'B3'],
            ['G2', 'G3', 'B3', 'D4'],
            ['D2', 'D3', 'F#3', 'A3'],
            ['E2', 'E3', 'G3', 'B3'],
          ],
        },
        {
          mel: [
            ['G3', 1],
            ['A3', 1],
            ['B3', 2],
            ['D4', 2],
            ['C4', 1],
            ['B3', 1],
            ['A3', 2],
            ['G3', 1],
            ['F#3', 1],
            ['E3', 4],
          ],
          chords: [
            ['G2', 'G3', 'B3', 'D4'],
            ['C2', 'C3', 'E3', 'G3'],
            ['D2', 'D3', 'F#3', 'A3'],
            ['E2', 'E3', 'G3', 'B3'],
          ],
        },
      ],
      rest: 2,
    },
    battle: {
      bpm: 132,
      meter: 4,
      roots: ['E2', 'E2', 'C2', 'D2', 'E2', 'A1', 'B1', 'E2'],
      chords: { E2: ['E3', 'G3', 'B3'], C2: ['C3', 'E3', 'G3'], D2: ['D3', 'F3', 'A3'], A1: ['A2', 'C3', 'E3'], B1: ['B2', 'D#3', 'F#3'] },
      lead: [
        [
          ['E4', 2],
          ['G4', 1],
          ['A4', 1],
        ],
        [
          ['B4', 2],
          ['A4', 1],
          ['G4', 1],
        ],
        [
          ['A4', 1],
          ['G4', 1],
          ['F4', 1],
          ['D4', 1],
        ],
        [['E4', 4]],
        [
          ['G4', 1],
          ['A4', 1],
          ['B4', 2],
        ],
        [
          ['D5', 2],
          ['C5', 1],
          ['B4', 1],
        ],
        [
          ['A4', 2],
          ['G4', 1],
          ['F4', 1],
        ],
        [['E4', 4]],
      ],
      bell: 'E2',
      killBell: 'B1',
      ringBell: 'E3',
      clear: ['E2', 'B2', 'E3', 'G3', 'B3'],
    },
  },
  // THE CHOIR (Campaign 1, Episode 3: inside the choir ships): a slow chant for a wordless choir in A Lydian (bright, and wrong: the raised fourth),
  // the choir on the chords too, a deep ship's bell
  // at each phrase. Battle: the chant darkened into A minor at 120, on brass, ending on an E major turn.
  choir: {
    name: 'choir',
    calm: {
      bpm: 58,
      meter: 3,
      bell: 'A2',
      voices: { mel: 'choir', pad: 'choir', melGain: 0.12 },
      phrases: [
        {
          mel: [
            ['A3', 2],
            ['B3', 1],
            ['C#4', 1],
            ['D#4', 1],
            ['E4', 1],
            ['D#4', 2],
            ['C#4', 1],
            ['B3', 3],
          ],
          chords: [
            ['A2', 'E3', 'A3', 'C#4'],
            ['B2', 'F#3', 'B3', 'D#4'],
            ['E2', 'B2', 'E3', 'G#3'],
            ['B2', 'F#3', 'B3', 'D#4'],
          ],
        },
        {
          mel: [
            ['E4', 1],
            ['F#4', 1],
            ['G#4', 1],
            ['A4', 2],
            ['G#4', 1],
            ['F#4', 1],
            ['E4', 1],
            ['D#4', 1],
            ['E4', 3],
          ],
          chords: [
            ['E2', 'B2', 'E3', 'G#3'],
            ['A2', 'E3', 'A3', 'C#4'],
            ['B2', 'F#3', 'B3', 'D#4'],
            ['E2', 'B2', 'E3', 'G#3'],
          ],
        },
      ],
      rest: 3,
    },
    battle: {
      bpm: 120,
      meter: 4,
      roots: ['A1', 'A1', 'F1', 'G1', 'C2', 'D2', 'E2', 'A1'],
      chords: {
        A1: ['A2', 'C3', 'E3'],
        F1: ['F2', 'A2', 'C3'],
        G1: ['G2', 'B2', 'D3'],
        C2: ['C3', 'E3', 'G3'],
        D2: ['D3', 'F3', 'A3'],
        E2: ['E3', 'G#3', 'B3'],
      },
      lead: [
        [
          ['A4', 2],
          ['B4', 1],
          ['C5', 1],
        ],
        [
          ['D5', 1],
          ['E5', 1],
          ['D5', 2],
        ],
        [
          ['C5', 2],
          ['B4', 1],
          ['A4', 1],
        ],
        [['B4', 4]],
        [
          ['E5', 1],
          ['F5', 1],
          ['G5', 1],
          ['A5', 1],
        ],
        [
          ['G5', 2],
          ['F5', 1],
          ['E5', 1],
        ],
        [
          ['D5', 1],
          ['C5', 1],
          ['B4', 2],
        ],
        [['A4', 4]],
      ],
      bell: 'A2',
      killBell: 'E2',
      ringBell: 'A2',
      clear: ['A1', 'E2', 'A2', 'C3', 'E3'],
    },
  },
  // THE GATE (Campaign 1, Episode 4: the tether, the wreck belt, the docks in vacuum, the Gate itself): a slow processional in C minor on a glass
  // harmonica over a quiet choir, a gold bell at each
  // phrase; the second phrase turns on the minor key's G major. Battle: the processional at 138 on brass, the same turn.
  gate: {
    name: 'gate',
    calm: {
      bpm: 54,
      meter: 4,
      bell: 'C3',
      voices: { mel: 'glass', pad: 'choir', melGain: 0.16 },
      phrases: [
        {
          mel: [
            ['C4', 3],
            ['D4', 1],
            ['Eb4', 2],
            ['G4', 2],
            ['F4', 1],
            ['Eb4', 1],
            ['D4', 2],
            ['C4', 4],
          ],
          chords: [
            ['C2', 'C3', 'Eb3', 'G3'],
            ['Eb2', 'Eb3', 'G3', 'Bb3'],
            ['Bb1', 'Bb2', 'D3', 'F3'],
            ['C2', 'C3', 'Eb3', 'G3'],
          ],
        },
        {
          mel: [
            ['G4', 2],
            ['Ab4', 1],
            ['G4', 1],
            ['F4', 2],
            ['Eb4', 2],
            ['D4', 1],
            ['Eb4', 1],
            ['F4', 1],
            ['D4', 1],
            ['C4', 4],
          ],
          chords: [
            ['Ab1', 'Ab2', 'C3', 'G3'],
            ['F1', 'F2', 'Ab2', 'C3'],
            ['G1', 'G2', 'B2', 'D3'],
            ['C2', 'C3', 'Eb3', 'G3'],
          ],
        },
      ],
      rest: 2,
    },
    battle: {
      bpm: 138,
      meter: 4,
      roots: ['C2', 'C2', 'Eb2', 'Bb1', 'Ab1', 'F1', 'G1', 'C2'],
      chords: {
        C2: ['C3', 'Eb3', 'G3'],
        Eb2: ['Eb3', 'G3', 'Bb3'],
        Bb1: ['Bb2', 'D3', 'F3'],
        Ab1: ['Ab2', 'C3', 'Eb3'],
        F1: ['F2', 'Ab2', 'C3'],
        G1: ['G2', 'B2', 'D3'],
      },
      lead: [
        [
          ['C5', 2],
          ['D5', 1],
          ['Eb5', 1],
        ],
        [
          ['G5', 2],
          ['F5', 1],
          ['Eb5', 1],
        ],
        [
          ['D5', 1],
          ['Eb5', 1],
          ['F5', 1],
          ['D5', 1],
        ],
        [['C5', 4]],
        [
          ['G5', 2],
          ['Ab5', 1],
          ['G5', 1],
        ],
        [
          ['F5', 2],
          ['Eb5', 2],
        ],
        [
          ['D5', 2],
          ['B4', 2],
        ],
        [['C5', 4]],
      ],
      bell: 'C3',
      killBell: 'G2',
      ringBell: 'C3',
      clear: ['C2', 'G2', 'C3', 'Eb3', 'G3'],
    },
  },
  // CAMPAIGN TWO. THRESHOLD (Act A: the land beyond the Gate, the glass steppe, the forks, the graves of other worlds): a lone cello over chords on
  // glass in F Dorian, slow and open, a low bell;
  // the second phrase climbs and turns on C major, the one leading note in the place. Battle: F minor at 132 on brass, the bass falling through D
  // flat and E flat to the C turn.
  threshold: {
    name: 'threshold',
    calm: {
      bpm: 52,
      meter: 3,
      bell: 'F2',
      voices: { mel: 'cello', pad: 'glass', melGain: 0.13 },
      phrases: [
        {
          mel: [
            ['F3', 2],
            ['C4', 1],
            ['Bb3', 1.5],
            ['Ab3', 0.5],
            ['G3', 1],
            ['Ab3', 1],
            ['Bb3', 1],
            ['C4', 1],
            ['F3', 3],
          ],
          chords: [
            ['F2', 'C3', 'F3', 'Ab3'],
            ['Bb1', 'F2', 'Bb2', 'D3'],
            ['Ab1', 'Eb2', 'Ab2', 'C3'],
            ['F2', 'C3', 'F3', 'Ab3'],
          ],
        },
        {
          mel: [
            ['C4', 1],
            ['D4', 1],
            ['Eb4', 1],
            ['F4', 2],
            ['Eb4', 1],
            ['D4', 1],
            ['C4', 1],
            ['Bb3', 1],
            ['C4', 3],
          ],
          chords: [
            ['C2', 'G2', 'C3', 'Eb3'],
            ['Bb1', 'F2', 'Bb2', 'D3'],
            ['G1', 'D2', 'G2', 'Bb2'],
            ['C2', 'G2', 'C3', 'E3'],
          ],
        },
      ],
      rest: 3,
    },
    battle: {
      bpm: 132,
      meter: 4,
      roots: ['F1', 'F1', 'Db2', 'Eb2', 'F1', 'Bb1', 'C2', 'C2'],
      chords: { F1: ['F2', 'Ab2', 'C3'], Db2: ['Db3', 'F3', 'Ab3'], Eb2: ['Eb3', 'G3', 'Bb3'], Bb1: ['Bb2', 'Db3', 'F3'], C2: ['C3', 'E3', 'G3'] },
      lead: [
        [
          ['F4', 2],
          ['C5', 1],
          ['Ab4', 1],
        ],
        [
          ['Bb4', 1.5],
          ['Ab4', 0.5],
          ['G4', 2],
        ],
        [
          ['Ab4', 1],
          ['Bb4', 1],
          ['C5', 2],
        ],
        [
          ['Bb4', 2],
          ['G4', 2],
        ],
        [
          ['F4', 1],
          ['Ab4', 1],
          ['C5', 1],
          ['F5', 1],
        ],
        [
          ['Eb5', 2],
          ['Db5', 1],
          ['Bb4', 1],
        ],
        [
          ['C5', 2],
          ['E5', 1],
          ['G5', 1],
        ],
        [
          ['E5', 2],
          ['C5', 2],
        ],
      ],
      bell: 'F2',
      killBell: 'C3',
      ringBell: 'F2',
      clear: ['F1', 'C2', 'F2', 'Ab2', 'C3'],
    },
  },
  // THE SOUNDING DEEP (Act B: caves, the echo markets, the drowned choir, the lantern): a low cello and a low choir in D Phrygian, very slow, with
  // long breaths between phrases for the caves to
  // answer; the second phrase ends on the Phrygian cadence (E flat to D minor). Battle: 120 in four, the flattened second in the bass, an A major
  // turn at the end of the round.
  deep: {
    name: 'deep',
    calm: {
      bpm: 46,
      meter: 4,
      bell: 'D2',
      voices: { mel: 'cello', pad: 'choir', melGain: 0.12 },
      phrases: [
        {
          mel: [
            ['D3', 3],
            ['Eb3', 1],
            ['D3', 2],
            ['C3', 1],
            ['Bb2', 1],
            ['A2', 2],
            ['Bb2', 1],
            ['C3', 1],
            ['D3', 4],
          ],
          chords: [
            ['D2', 'A2', 'D3', 'F3'],
            ['Bb1', 'F2', 'Bb2', 'D3'],
            ['F1', 'C2', 'F2', 'A2'],
            ['D2', 'A2', 'D3', 'F3'],
          ],
        },
        {
          mel: [
            ['F3', 2],
            ['G3', 1],
            ['A3', 1],
            ['Bb3', 3],
            ['A3', 1],
            ['G3', 2],
            ['F3', 1],
            ['Eb3', 1],
            ['D3', 4],
          ],
          chords: [
            ['F1', 'C2', 'F2', 'A2'],
            ['Bb1', 'F2', 'Bb2', 'D3'],
            ['Eb2', 'Bb2', 'Eb3', 'G3'],
            ['D2', 'A2', 'D3', 'F3'],
          ],
        },
      ],
      rest: 4,
    },
    battle: {
      bpm: 120,
      meter: 4,
      roots: ['D2', 'D2', 'Eb2', 'D2', 'C2', 'Bb1', 'Eb2', 'A1'],
      chords: { D2: ['D3', 'F3', 'A3'], Eb2: ['Eb3', 'G3', 'Bb3'], C2: ['C3', 'Eb3', 'G3'], Bb1: ['Bb2', 'D3', 'F3'], A1: ['A2', 'C#3', 'E3'] },
      lead: [
        [
          ['D4', 2],
          ['Eb4', 1],
          ['D4', 1],
        ],
        [
          ['A4', 2],
          ['G4', 1],
          ['F4', 1],
        ],
        [
          ['G4', 1],
          ['F4', 1],
          ['Eb4', 2],
        ],
        [['D4', 4]],
        [
          ['C5', 2],
          ['Bb4', 1],
          ['G4', 1],
        ],
        [
          ['F4', 1],
          ['G4', 1],
          ['F4', 1],
          ['D4', 1],
        ],
        [
          ['Eb4', 2],
          ['G4', 2],
        ],
        [
          ['E4', 2],
          ['C#4', 2],
        ],
      ],
      bell: 'D2',
      killBell: 'A2',
      ringBell: 'D2',
      clear: ['D2', 'A2', 'D3', 'F3', 'A3'],
    },
  },
  // THE HIVE-SONG (Act C: the hive's beat is one and a half seconds): a choir in G harmonic minor over the harmonium, a soft low drum on one and
  // three, so at 80 a bar is two of the hive's beats;
  // the second phrase ends on D major, never at home. Battle: in THREE at 120, so a bar is exactly one of the hive's beats.
  hive: {
    name: 'hive',
    calm: {
      bpm: 80,
      meter: 4,
      bell: 'G2',
      voices: { mel: 'choir', pad: 'harmonium', melGain: 0.12 },
      tick: { voice: 'tomL', beats: [0, 2], gain: 0.05, pan: -0.2 },
      phrases: [
        {
          mel: [
            ['G3', 1],
            ['A3', 1],
            ['Bb3', 2],
            ['C4', 1],
            ['D4', 1],
            ['Eb4', 2],
            ['D4', 1],
            ['C4', 1],
            ['Bb3', 1],
            ['A3', 1],
            ['G3', 4],
          ],
          chords: [
            ['G2', 'D3', 'G3', 'Bb3'],
            ['C2', 'G2', 'C3', 'Eb3'],
            ['D2', 'A2', 'D3', 'F#3'],
            ['G2', 'D3', 'G3', 'Bb3'],
          ],
        },
        {
          mel: [
            ['D4', 2],
            ['Eb4', 1],
            ['D4', 1],
            ['F#4', 2],
            ['G4', 2],
            ['Eb4', 1],
            ['D4', 1],
            ['C4', 1],
            ['Bb3', 1],
            ['A3', 2],
            ['F#3', 2],
          ],
          chords: [
            ['Eb2', 'Bb2', 'Eb3', 'G3'],
            ['D2', 'A2', 'D3', 'F#3'],
            ['C2', 'G2', 'C3', 'Eb3'],
            ['D2', 'A2', 'D3', 'F#3'],
          ],
        },
      ],
      rest: 2,
    },
    battle: {
      bpm: 120,
      meter: 3,
      roots: ['G1', 'G1', 'Eb2', 'D2', 'G1', 'C2', 'Eb2', 'D2'],
      chords: { G1: ['G2', 'Bb2', 'D3'], Eb2: ['Eb3', 'G3', 'Bb3'], D2: ['D3', 'F#3', 'A3'], C2: ['C3', 'Eb3', 'G3'] },
      lead: [
        [
          ['G4', 1],
          ['Bb4', 1],
          ['D5', 1],
        ],
        [
          ['C5', 1.5],
          ['Bb4', 0.5],
          ['A4', 1],
        ],
        [
          ['Bb4', 1],
          ['G4', 1],
          ['Eb5', 1],
        ],
        [
          ['D5', 2],
          ['F#4', 1],
        ],
        [
          ['G4', 1],
          ['A4', 1],
          ['Bb4', 1],
        ],
        [
          ['C5', 2],
          ['Eb5', 1],
        ],
        [
          ['D5', 1],
          ['C5', 1],
          ['Bb4', 1],
        ],
        [
          ['A4', 2],
          ['F#4', 1],
        ],
      ],
      bell: 'G2',
      killBell: 'D3',
      ringBell: 'G2',
      clear: ['G1', 'D2', 'G2', 'Bb2', 'D3'],
    },
  },
  // THE ROOT BELL (Act D, the end): the harbour's hymn from the first map comes back, a tone lower and slower, on a soft horn over the harmonium,
  // under the deepest bell in the game; its second
  // phrase stops on G, a long way from home. Battle: the harbour's battle tune, a tone lower, an octave higher and faster.
  root: {
    name: 'root',
    calm: {
      bpm: 44,
      meter: 3,
      bell: 'C2',
      voices: { mel: 'horn', pad: 'harmonium', melGain: 0.12 },
      phrases: [
        {
          mel: [
            ['C3', 1],
            ['Eb3', 1],
            ['G3', 1],
            ['F3', 1.5],
            ['Eb3', 0.5],
            ['D3', 1],
            ['Eb3', 1],
            ['D3', 1],
            ['Bb2', 1],
            ['C3', 3],
          ],
          chords: [
            ['C2', 'C3', 'Eb3', 'G3'],
            ['F2', 'F3', 'A3', 'C4'],
            ['Eb2', 'Eb3', 'G3', 'Bb3'],
            ['C2', 'C3', 'Eb3', 'G3'],
          ],
        },
        {
          mel: [
            ['G3', 1],
            ['A3', 1],
            ['Bb3', 1],
            ['C4', 2],
            ['G3', 1],
            ['A3', 1],
            ['G3', 1],
            ['F3', 1],
            ['G3', 3],
          ],
          chords: [
            ['G2', 'D3', 'G3', 'Bb3'],
            ['F2', 'F3', 'A3', 'C4'],
            ['D2', 'D3', 'F3', 'A3'],
            ['G2', 'D3', 'G3', 'Bb3'],
          ],
        },
      ],
      rest: 3,
    },
    battle: {
      bpm: 144,
      meter: 4,
      roots: ['C2', 'Bb1', 'Eb2', 'C2', 'Ab1', 'C2', 'F1', 'G1'],
      chords: {
        C2: ['C3', 'Eb3', 'G3'],
        Bb1: ['Bb2', 'D3', 'F3'],
        Eb2: ['Eb3', 'G3', 'Bb3'],
        Ab1: ['Ab2', 'C3', 'Eb3'],
        F1: ['F2', 'Ab2', 'C3'],
        G1: ['G2', 'B2', 'D3'],
      },
      lead: [
        [
          ['C5', 2],
          ['Eb5', 1],
          ['G5', 1],
        ],
        [
          ['F5', 1.5],
          ['Eb5', 0.5],
          ['D5', 2],
        ],
        [
          ['Eb5', 1],
          ['D5', 1],
          ['Bb4', 2],
        ],
        [['C5', 4]],
        [
          ['G5', 1],
          ['Ab5', 1],
          ['Bb5', 2],
        ],
        [
          ['C6', 3],
          ['G5', 1],
        ],
        [
          ['Ab5', 1],
          ['G5', 1],
          ['F5', 2],
        ],
        [['G5', 4]],
      ],
      bell: 'C2',
      killBell: 'G2',
      ringBell: 'C3',
      clear: ['C2', 'G2', 'C3', 'Eb3', 'G3'],
    },
  },
};

// ---- a level's own version of a tune (design/MUSIC_PLAN.md, "A version for each level") ----
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** a note's name moved by `k` semitones */
export function shift(n, k) {
  if (!n || !k) return n;
  const m = /^([A-G])(b|#)?(-?\d)$/.exec(n),
    s = NAMES[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) + 12 * Number(m[3]) + k;
  return SHARP[((s % 12) + 12) % 12] + Math.floor(s / 12);
}
// how hard each lead has to play to be as loud as the harbour's cello (measured: tools/dev/score-preview.mjs)
const LEAD_GAIN = { musicbox: 0.34, reed: 0.16, fiddle: 0.18, glass: 0.13, choir: 0.15, horn: 0.11 };
// ---- a band of its own: patterns of sixteenths, a bar long ('X' hard, 'x', 'o' soft, '.' nothing) ----
const HIT = { X: 1, x: 0.7, o: 0.35 };
const KIT = { kick: 0.8, snare: 0.3, snap: 0.42, hat: 0.1, taiko: 0.58, clank: 0.12, grind: 0.12, stamp: 0.25, breath: 0.2 };
const SIDE = { hat: 0.35, clank: 0.55, stamp: 0.45, grind: -0.5, snare: -0.1 };
/** the drums of a pattern set between sixteenths a and b, from beat `t` */
function hits(drums, a, b, t, loud = 1) {
  const ev = [];
  for (const [voice, row] of Object.entries(drums ?? {}))
    for (let i = a; i < b; i++) if (HIT[row[i]]) ev.push({ at: t + (i - a) / 4, voice, gain: KIT[voice] * HIT[row[i]] * loud, pan: SIDE[voice] ?? 0 });
  return ev;
}
/** a figure that runs through the chord: a digit is a note of it, past the last one an octave up */
function run([voice, row, gain], notes, a, b, t) {
  const ev = [];
  for (let i = a; i < b; i++) {
    if (!/\d/.test(row[i] ?? '.')) continue;
    const k = Number(row[i]),
      f = notes[k % notes.length] * 2 ** Math.floor(k / notes.length);
    ev.push({ at: t + (i - a) / 4, dur: 0.24, voice, f, gain: gain * (i % 4 ? 0.8 : 1.1), pan: i % 2 ? 0.45 : -0.45 });
  }
  return ev;
}
const lowNotes = (row, f, a, b, t, gain) =>
  [...row.slice(a, b)].flatMap((c, i) => (HIT[c] ? [{ at: t + i / 4, dur: 0.3, voice: 'bass', f, gain: gain * HIT[c], pan: 0 }] : []));
/** theme `T` as level version `V` wants it: { key, tempo, lead, without, from } */
export function arrange(T, V) {
  const k = V.key ?? 0,
    up = (n) => shift(n, k),
    tune = (bar) => bar.map(([n, b]) => [up(n), b]),
    { calm: C, battle: B } = T,
    order = C.order ?? C.phrases.map((_, i) => i),
    from = (V.from ?? 0) % order.length;
  return {
    name: T.name,
    calm: {
      ...C,
      bpm: C.bpm * (V.tempo ?? 1),
      bell: up(C.bell),
      voices: { ...C.voices, ...(V.lead ? { mel: V.lead, melGain: LEAD_GAIN[V.lead] ?? 0.13 } : null) },
      phrases: C.phrases.map((P) => ({
        ...P,
        mel: tune(P.mel),
        lines: P.lines?.map((l) => ({ ...l, mel: tune(l.mel) })),
        chords: P.chords.map((c) => c.map(up)),
      })),
      order: [...order.slice(from), ...order.slice(0, from)],
      without: V.without ?? [],
    },
    battle: {
      ...B,
      bpm: B.bpm * (1 + ((V.tempo ?? 1) - 1) * 0.4), // (a slow level still has to be fought)
      roots: B.roots.map(up),
      chords: Object.fromEntries(Object.entries(B.chords).map(([r, c]) => [up(r), c.map(up)])),
      lead: B.lead.map(tune),
      bell: up(B.bell),
      killBell: up(B.killBell),
      ringBell: up(B.ringBell ?? 'D3'),
      clear: B.clear.map(up),
    },
  };
}
Object.assign(THEMES, E1_THEMES);
for (const [id, V] of Object.entries(E1_LEVELS)) {
  THEMES[id] = arrange(THEMES[V.tune], V);
  for (const [kind, piece] of Object.entries(V.boss ?? {})) THEMES[`${id}:${kind}`] = arrange(THEMES[piece], { ...V, tempo: 1 });
}
/** the piece of the boss that is awake in `world`, and how far its fight has come (0 fresh, 1 under half its health, 2 near the end); or null */
export function bossPiece(mapId, enemies, on = E1_ON) {
  if (!on || !E1_LEVELS[mapId]?.boss) return null;
  for (const e of enemies ?? []) {
    if (!E1_LEVELS[mapId].boss[e.kind] || e.state === 'sleep' || e.state === 'dead' || !(e.hp > 0)) continue;
    const left = e.hp / (e.hpMax ?? e.hp);
    return { theme: `${mapId}:${e.kind}`, phase: left > 0.5 ? 0 : left > 0.2 ? 1 : 2 };
  }
  return null;
}

/** which theme a map plays (null = the older generative score, until that place has its own theme) */
export function themeFor(mapId, map) {
  const named = map?.atmosphere?.music;
  if (named !== undefined) return named && THEMES[named] ? named : null;
  if (E1_LEVELS[mapId]) return E1_ON ? mapId : 'harbour';
  if (/^C1E1/.test(mapId ?? '')) return 'harbour';
  if (/^C1E2/.test(mapId ?? '')) return 'works';
  if (/^C1E3/.test(mapId ?? '')) return 'choir';
  if (/^C1E4/.test(mapId ?? '')) return 'gate';
  const m = /^C2([MS])(\d+)$/.exec(mapId ?? '');
  if (m) {
    const n = Number(m[2]);
    if (m[1] === 'S') return n === 1 ? 'deep' : 'hive';
    return n <= 8 ? 'threshold' : n <= 16 ? 'deep' : n <= 24 ? 'hive' : 'root';
  } // Campaign Two, a theme an act (the secrets take their act's)
  return null;
}
/** the seconds a beat lasts in a section */
export const beatSeconds = (section) => 60 / section.bpm;

/** CALM: every event of phrase `i` (beats from the phrase's start) and the phrase's length in beats */
export function calmPhrase(theme, i) {
  // (`order`: which phrase comes when, so a tune of a few phrases does not go round like a wheel; a phrase may have its own voices and its own rest)
  const C = THEMES[theme].calm,
    P = C.phrases[C.order ? C.order[i % C.order.length] : i % C.phrases.length],
    V = { mel: 'cello', pad: 'harmonium', melGain: 0.13, ...C.voices, ...P.voices },
    off = (part) => !!C.without?.includes(part),
    bars = P.bars ?? P.chords.map(() => C.meter), // (a bar may be short: a waltz with a beat missing)
    starts = bars.map((_, b) => bars.slice(0, b).reduce((s, v) => s + v, 0)),
    whole = bars.reduce((s, v) => s + v, 0),
    pad = V.padGain ?? 1,
    ev = C.bell && !off('bell') ? [{ at: 0, voice: 'bell', f: NOTE(C.bell), gain: C.bellGain ?? 0.07, pan: -0.5 }] : [];
  P.chords.forEach((ch, b) =>
    ch.forEach((n, j) => {
      const at = starts[b],
        side = [0, -0.35, 0.1, 0.35][j];
      if (off('pad')) return;
      if (C.style !== 'waltz') ev.push({ at, dur: bars[b] + 0.05, voice: V.pad, f: NOTE(n), gain: (j === 0 ? 0.05 : 0.032) * pad, pan: side });
      else if (j === 0) ev.push({ at, dur: 0.9, voice: V.pad, f: NOTE(n), gain: 1.7 * pad, pan: 0 });
      else for (let q = 1; q < bars[b]; q++) ev.push({ at: at + q, dur: 0.4, voice: V.pad, f: NOTE(n), gain: (q === 1 ? 0.62 : 0.5) * pad, pan: side });
    }),
  );
  // a ledger stamped where a beat is missing
  if (C.stamp && !off('stamp')) bars.forEach((n, b) => n < C.meter && ev.push({ at: starts[b] + n - 0.5, voice: 'stamp', gain: C.stamp, pan: 0.45 }));
  for (const at of P.static ?? []) ev.push({ at, voice: 'static', gain: 0.05, pan: 0.2 });
  if (P.morse && !off('morse'))
    ev.push(...morse(P.morse.text).map(([t, d]) => ({ at: P.morse.at + t * 0.15, dur: d * 0.15, voice: 'beep', f: 494, gain: 0.03, pan: 0.5 })));
  P.chords.forEach((ch, b) => {
    const n = bars[b] * 4;
    if (P.drums && !off('drums')) ev.push(...hits(P.drums, 0, n, starts[b], 0.5));
    if (P.bass) ev.push(...lowNotes(P.bass, NOTE(ch[0]), 0, n, starts[b], 0.09));
    if (P.arp) ev.push(...run(P.arp, ch.map(NOTE), 0, n, starts[b]));
  });
  for (const l of P.lines ?? []) {
    let at = 0;
    for (const [n, b] of l.mel) {
      if (n) ev.push({ at, dur: b - 0.02, voice: l.voice, f: NOTE(n), gain: l.gain, pan: l.pan, vib: 14 });
      at += b;
    }
  }
  if (C.tick)
    for (let b = 0; b < P.chords.length * C.meter; b++)
      // the works keep time: an anvil on two and four
      if (C.tick.beats.includes(b % C.meter)) ev.push({ at: b, voice: C.tick.voice, gain: C.tick.gain, pan: C.tick.pan ?? 0.4 });
  let t = 0,
    prev = 0;
  for (const [n, b] of P.mel) {
    const f = n ? NOTE(n) : 0; // (null = the tune holds its breath)
    if (f) ev.push({ at: t, dur: b - 0.02, voice: V.mel, f, gain: V.melGain, pan: 0.15, vib: 16, glide: prev });
    prev = f;
    t += b;
  }
  return { events: ev, beats: whole + (P.rest ?? C.rest) };
}
const MORSE = { 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
/** a number in Morse: [[start, length], ...] in dots */
export function morse(text) {
  const out = [];
  let t = 0;
  for (const c of text) {
    for (const s of MORSE[c]) {
      const d = s === '-' ? 3 : 1;
      out.push([t, d]);
      t += d + 1;
    }
    t += 2;
  }
  return out;
}
/** the bar of the score that is played as bar `bar` of a fight: a piece with phases stays inside the part of the phase it is in */
export function scoreBar(theme, bar, phase = 0) {
  const P = THEMES[theme].battle.phases?.[phase];
  return P ? P[0] + (bar % P[1]) : bar;
}

/** BATTLE, one beat: the drums and the bass of beat `q` of bar `bar` at `level` (beats from the beat's start) */
export function battleBeat(theme, bar, q, level) {
  const B = THEMES[theme].battle,
    root = NOTE(B.roots[bar % B.roots.length]),
    ev = [];
  if (B.band) {
    const P = B.band[Math.floor(bar / 8) % B.band.length],
      a = q * 4,
      notes = B.chords[B.roots[bar % B.roots.length]].map(NOTE);
    if (level === 1) {
      // it has heard something: the low half of the band, holding back
      ev.push(...lowNotes(P.bass, root, a, a + 4, 0, 0.08), ...hits({ [P.drums.taiko ? 'taiko' : 'kick']: P.drums.taiko ?? P.drums.kick }, a, a + 4, 0, 0.45));
    } else if (level >= 2) {
      ev.push(...hits(P.drums, a, a + 4, 0), ...lowNotes(P.bass, root, a, a + 4, 0, 0.12));
      if (P.arp) ev.push(...run(P.arp, notes.map((f) => f * 2), a, a + 4, 0)); // prettier-ignore
    }
    if (level === 3) {
      ev.push(...hits({ hat: 'x.xxx.xxx.xxx.xx', taiko: 'X.......X...x.xx' }, a, a + 4, 0, 0.6));
      if (!P.arp) ev.push(...run(['spicc', '0303030303030303', 0.05], notes.map((f) => f * 2), a, a + 4, 0)); // prettier-ignore
    }
    if (B.breath && level >= 2 && bar % B.breath === B.breath - 1 && q === B.meter - 1) ev.push({ at: 0, voice: 'breath', gain: 0.3, pan: 0 });
    if (level >= 2 && bar % 8 === 0 && q === 0)
      ev.push({ at: 0, voice: 'crash', gain: 0.16, pan: 0.3 }, { at: 0, voice: 'bell', f: NOTE(B.ringBell), gain: 0.2, pan: 0 });
    return ev;
  }
  if (level === 1) {
    ev.push({ at: 0, voice: 'kick', gain: q % 2 ? 0.25 : 0.45 }, { at: 0.5, voice: 'anvil', gain: 0.035, pan: 0.6 });
    if (q === 0) ev.push({ at: 0, dur: B.meter - 0.1, voice: 'bass', f: root, gain: 0.07, pan: 0, held: true });
  }
  if (level >= 2) {
    ev.push({ at: 0, voice: 'kick', gain: q % 2 ? 0.45 : 0.75 }, { at: 0.5, voice: 'anvil', gain: 0.06, pan: 0.55 });
    if (q % 2) ev.push({ at: 0, voice: 'snare', gain: 0.32, pan: -0.1 });
    for (const e of [0, 0.5]) {
      const acc = (q === 0 && e === 0) || (q === 2 && e === 0.5) ? 1 : 0.6;
      ev.push(
        { at: e, dur: 0.27, voice: 'bass', f: root, gain: 0.11 * acc, pan: 0 },
        { at: e, dur: 0.27, voice: 'bass', f: root * 2, gain: 0.035 * acc, pan: 0.2 },
      );
    }
  }
  if (B.breath && level >= 2) {
    // it breathes in, and rings
    if (bar % B.breath === B.breath - 1 && q === B.meter - 1) ev.push({ at: 0, voice: 'breath', gain: 0.3, pan: 0 });
    if (bar % B.breath === 0 && q === 0) ev.push({ at: 0, voice: 'bell', f: NOTE(B.ringBell), gain: 0.3, pan: 0 });
  }
  if (level === 3) {
    ev.push(
      { at: 0, voice: 'hat', gain: 0.12, pan: -0.4 },
      { at: 0.25, voice: 'hat', gain: 0.09, pan: 0.4 },
      { at: 0.75, voice: 'hat', gain: 0.09, pan: 0.4 },
      { at: 0, voice: 'kick', gain: 0.3 },
    );
    if (q === B.meter - 1) [0, 0.25, 0.5, 0.75].forEach((s, i) => ev.push({ at: s, voice: i < 2 ? 'tomH' : 'tomL', gain: 0.3, pan: i < 2 ? 0.3 : -0.3 }));
  }
  return ev;
}

/**
 * BATTLE, one bar's long notes (chords, the tune, the choir, the bell of an overwhelmed bar): only from level 2; `prevF` is the tune's last note (it
 * slides from it)
 */
export function battleBar(theme, bar, level, prevF = 0) {
  const B = THEMES[theme].battle,
    ev = [];
  if (level < 2) return { events: ev, lastF: prevF };
  if (B.band) return bandBar(B, bar, level, prevF);
  const root = B.roots[bar % B.roots.length];
  B.chords[root].forEach((n, j) => ev.push({ at: 0, dur: B.meter - 0.1, voice: 'chordBrass', f: NOTE(n), gain: 0.03, pan: [-0.5, 0, 0.5][j] }));
  let t = 0,
    last = prevF;
  const lead = B.voices?.lead ?? 'brass',
    loud = B.voices?.leadGain ?? 0.085;
  for (const [n, b] of B.lead[bar % B.lead.length]) {
    if (!n) {
      last = 0;
      t += b;
      continue;
    }
    const f = NOTE(n);
    ev.push(
      { at: t, dur: b - 0.06, voice: lead, f, gain: loud, pan: -0.05, vib: 12, glide: last },
      { at: t, dur: b - 0.06, voice: 'cello', f: f / 2, gain: 0.05, pan: 0.25 },
    );
    if (level === 3) ev.push({ at: t, dur: b - 0.06, voice: 'brass', f: f * 2, gain: 0.04, pan: 0.3, vib: 12 });
    last = f;
    t += b;
  }
  if (level === 3) {
    B.chords[root].forEach((n, j) => ev.push({ at: 0, dur: B.meter, voice: 'choir', f: NOTE(n) * 2, gain: 0.03, pan: [-0.7, 0, 0.7][j], vib: 20 }));
    ev.push({ at: 0, voice: 'bell', f: NOTE(B.ringBell ?? 'D3'), gain: 0.12, pan: -0.4 });
  }
  return { events: ev, lastF: last };
}

/** the long notes of a bar for a piece with its own band: the tune, who doubles it (an octave up or down), the chords held or struck */
function bandBar(B, bar, level, prevF) {
  const P = B.band[Math.floor(bar / 8) % B.band.length],
    ch = B.chords[B.roots[bar % B.roots.length]].map(NOTE),
    ev = [];
  if (P.stabs)
    [...P.stabs].forEach((c, i) => {
      if (HIT[c]) ch.forEach((f, j) => ev.push({ at: i / 4, dur: 0.3, voice: 'chordBrass', f, gain: 0.05, pan: [-0.5, 0, 0.5][j] }));
    });
  ch.forEach((f, j) => ev.push({ at: 0, dur: B.meter - 0.05, voice: 'strings', f, gain: P.stabs ? 0.025 : 0.045, pan: [-0.6, 0.1, 0.6][j] }));
  let t = 0,
    last = prevF;
  for (const [n, b] of B.lead[bar % B.lead.length]) {
    if (n) {
      const f = NOTE(n),
        long = b - 0.05;
      ev.push({ at: t, dur: long, voice: P.lead, f, gain: P.gain, pan: -0.05, vib: 14, glide: last });
      if (P.double) ev.push({ at: t, dur: long, voice: P.double[0], f: f * 2 ** P.double[1], gain: P.double[2], pan: 0.25, vib: 12 });
      if (level === 3) ev.push({ at: t, dur: long, voice: 'brass', f, gain: 0.04, pan: 0.3 });
      last = f;
    } else last = 0;
    t += b;
  }
  if (level === 3) ch.forEach((f, j) => ev.push({ at: 0, dur: B.meter, voice: 'choir', f: f * 2, gain: 0.035, pan: [-0.7, 0, 0.7][j], vib: 18 }));
  return { events: ev, lastF: last };
}

/** STINGERS: 'start' (something noticed you), 'up3' (overwhelmed), 'up2' (the band comes in), 'kill' (a big one died), 'clear' (the room is clear) */
export function stinger(theme, kind) {
  const B = THEMES[theme].battle;
  if (kind === 'start')
    return [
      { at: 0, voice: 'bell', f: NOTE(B.bell), gain: 0.32, pan: 0 },
      { at: 0, voice: 'boom', gain: 0.35 },
    ];
  if (kind === 'up2') return [{ at: 0, voice: 'crash', gain: 0.2, pan: 0.3 }];
  if (kind === 'up3')
    return [
      { at: 0, voice: 'crash', gain: 0.2, pan: 0.3 },
      { at: 0, voice: 'boom', gain: 0.45 },
      { at: 0, voice: 'bell', f: NOTE(B.bell), gain: 0.3, pan: 0.2 },
    ];
  if (kind === 'kill')
    return [
      { at: 0, voice: 'bell', f: NOTE(B.killBell), gain: 0.4, pan: -0.2 },
      { at: 0, voice: 'crash', gain: 0.18, pan: -0.3 },
    ];
  if (kind === 'clear')
    return [
      { at: 0, voice: 'bell', f: NOTE(B.ringBell ?? 'D3'), gain: 0.3 },
      { at: 0, voice: 'kick', gain: 0.6 },
      { at: 0, voice: 'crash', gain: 0.18, pan: -0.2 },
      ...B.clear.map((n, j) => ({ at: 0, dur: 3.4, voice: 'chordBrass', f: NOTE(n), gain: j ? 0.04 : 0.07, pan: [0, -0.4, 0.4, -0.2, 0.2][j], rel: 1.8 })),
    ];
  throw new Error('no stinger ' + kind);
}
