// NOBODY ON THE ROPE, for the Bell Tower of St. Orrin (level 8). The owner heard both on 2026-12-30: "Both tunes are fantastic btw". Not in the game yet.
const barsOf = (m) => (s) => s.split('|').map((b) => { const w = b.trim().split(/\s+/), o = []; for (let i = 0; i < w.length; i += 2) o.push([w[i] === '-' ? null : w[i], Number(w[i + 1])]); const t = o.reduce((a, x) => a + x[1], 0); if (Math.abs(t - m) > 1e-6) throw new Error('bar of ' + t + ': ' + b); return o; });
const bars = barsOf(4), tune = (s) => bars(s).flat(), chords = (s) => s.split('|').map((c) => c.trim().split(/\s+/));
const up = (s, k = 1) => s.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (+o + k)), some = (s, a, b) => s.split('|').slice(a, b).join('|');

// NOBODY ON THE ROPE: G minor. Six bells come down the scale, one after another, as ringers have always rung them (D C Bb A G F#), and the men sing over them.
const SIX = 'D3 .5 C3 .5 Bb2 .5 A2 .5 G2 .5 F#2 .5 G2 1', SIXE = 'D3 .5 C3 .5 Bb2 .5 A2 .5 G2 .5 F2 .5 Eb2 1', SIXC = 'Eb3 .5 D3 .5 C3 .5 Bb2 .5 A2 .5 G2 .5 F2 1', SIXD = 'D3 .5 C3 .5 Bb2 .5 A2 .5 F#2 .5 E2 .5 D2 1';
const ROUNDS = [SIX, SIX, SIXE, SIXC, SIX, SIXE, SIXC, SIXD].join(' | ');
const NA = 'G3 1.5 A3 .5 Bb3 2 | D4 1 C4 1 Bb3 2 | Eb4 1.5 D4 .5 Bb3 2 | C4 1 A3 1 F3 2 | G3 1.5 A3 .5 Bb3 2 | D4 1 Eb4 1 G4 2 | F4 1 Eb4 1 C4 1 A3 1 | F#3 1 A3 1 D4 2';
const NB = 'D4 2 G4 2 | F4 1.5 Eb4 .5 D4 2 | Eb4 2 G4 2 | F4 1.5 D4 .5 C4 2 | Bb3 1 C4 1 D4 1 F4 1 | Eb4 1.5 D4 .5 Bb3 2 | C4 1 D4 1 Eb4 1 C4 1 | A3 2 F#3 1 D3 1';
const NAc = chords('G2 D3 G3 Bb3 | G2 D3 G3 Bb3 | Eb2 Bb2 Eb3 G3 | F2 C3 F3 A3 | G2 D3 G3 Bb3 | Eb2 Bb2 Eb3 G3 | F2 C3 F3 A3 | D2 A2 D3 F#3'), NBc = chords('G2 D3 G3 Bb3 | Bb1 F2 Bb2 D3 | Eb2 Bb2 Eb3 G3 | F2 C3 F3 A3 | Bb1 F2 Bb2 D3 | Eb2 Bb2 Eb3 G3 | C2 G2 C3 Eb3 | D2 A2 D3 F#3');
const PULL = 'x.....x.x.......';
export const rope = { name: 'rope', calm: { bpm: 100, meter: 4, bell: null, voices: { mel: 'monks', pad: 'cello', melGain: .22, padGain: .3 }, phrases: [
  { mel: tune(some(ROUNDS, 0, 2)), chords: NAc.slice(0, 2), voices: { mel: 'piano', melGain: .24 }, drums: { stamp: 'x.......x.......' }, bass: PULL, rest: 0 },
  { mel: tune(NA), chords: NAc, lines: [{ voice: 'piano', gain: .17, pan: .3, mel: tune(ROUNDS) }], drums: { stamp: 'x.......x.......', kick: PULL }, bass: PULL, rest: 0 },
  { mel: tune(NB), chords: NBc, voices: { mel: 'strings', melGain: .12 }, lines: [{ voice: 'horn', gain: .09, pan: -.3, mel: tune(NA) }], drums: { kick: 'x...x.x...x.....', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' }, bass: 'x.x...x.x.x...x.', rest: 0 },
  { mel: tune(NA), chords: NAc, voices: { melGain: .24 }, lines: [{ voice: 'horn', gain: .1, pan: -.3, mel: tune(NA) }, { voice: 'piano', gain: .16, pan: .3, mel: tune(ROUNDS) }], drums: { kick: 'x...x.x...x...x.', stamp: 'x.......x.......', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' }, bass: 'x.x...x.x.x...x.', rest: 0 }] },
 battle: { bpm: 148, meter: 4, roots: [...NAc, ...NAc, ...NBc].map((c) => c[0]),
  chords: { G2: ['G2', 'Bb2', 'D3'], Eb2: ['Eb3', 'G3', 'Bb3'], F2: ['F2', 'A2', 'C3'], D2: ['D3', 'F#3', 'A3'], Bb1: ['Bb2', 'D3', 'F3'], C2: ['C3', 'Eb3', 'G3'] },
  lead: [...bars(ROUNDS), ...bars(NA), ...bars(NB)], band: [
   { lead: 'rust', gain: .23, double: ['piano', 0, .24], stabs: 'x.......x.....x.', drums: { taiko: 'X.....X.X.....X.', kick: 'X...X.X.X...X.X.', snap: '....X.......X..o', hat: 'x.o.x.o.x.o.x.o.' }, bass: 'X.xxX.X.X.xxX.X.' },
   { lead: 'horn', gain: .17, double: ['monks', 0, .24], arp: ['spicc', '2102102121021021', .045], drums: { taiko: 'X...X.X...X.X...', kick: 'X.x.X.x.X.x.X.x.', snap: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', clank: '......x.........' }, bass: 'X.xxX.X.X.xxX.X.' },
   { lead: 'strings', gain: .14, double: ['horn', -1, .14], stabs: 'x...x.x...x.x...', drums: { taiko: 'X...X.X.X...X.X.', kick: 'X.x.X.X.X.x.X.X.', snap: '....X..o....X.xx', hat: 'x.x.x.x.x.x.x.x.', clank: '..............x.' }, bass: 'X.xxX.X.X.xxX.X.' }],
  bell: 'G2', killBell: 'D2', ringBell: 'G2', clear: ['G2', 'D3', 'G3', 'Bb3', 'D4'] } };
