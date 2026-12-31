// THE COUNT, kept for a later level. The owner heard both on 2026-12-30: "Both tunes are fantastic btw".
const barsOf = (m) => (s) => s.split('|').map((b) => { const w = b.trim().split(/\s+/), o = []; for (let i = 0; i < w.length; i += 2) o.push([w[i] === '-' ? null : w[i], Number(w[i + 1])]); const t = o.reduce((a, x) => a + x[1], 0); if (Math.abs(t - m) > 1e-6) throw new Error('bar of ' + t + ': ' + b); return o; });
const bars = barsOf(4), tune = (s) => bars(s).flat(), chords = (s) => s.split('|').map((c) => c.trim().split(/\s+/));
const up = (s, k = 1) => s.replace(/([A-G][b#]?)(\d)/g, (_, n, o) => n + (+o + k)), some = (s, a, b) => s.split('|').slice(a, b).join('|');

// THE COUNT: C minor. A climb: every bar starts one step higher than the last, and falls back; four bars up a stair, then the men shout from the top of it.
const CR = 'C2 .5 C2 .5 G2 .5 C2 .5 Eb2 1 D2 1 | C2 .5 C2 .5 G2 .5 C2 .5 F2 1 Eb2 1 | Ab1 .5 Ab1 .5 Eb2 .5 Ab1 .5 C2 1 Bb1 1 | G1 .5 G1 .5 D2 .5 G1 .5 B1 1 D2 1';
const CA = 'C3 1 Eb3 1 G3 2 | D3 1 F3 1 Ab3 2 | Eb3 1 G3 1 C4 2 | B3 1.5 Ab3 .5 G3 2 | C4 1 Bb3 1 Ab3 2 | G3 1 F3 1 Eb3 2 | F3 1 Ab3 1 C4 1 D4 1 | B3 3 G3 1';
const CB = 'C4 1 C4 .5 Eb4 .5 G4 2 | F4 1 Eb4 1 C4 2 | Ab3 1 C4 1 F4 2 | Eb4 1 D4 1 B3 2 | C4 1 C4 .5 Eb4 .5 G4 2 | Ab4 1 G4 1 Eb4 2 | F4 1 Eb4 1 D4 1 C4 1 | D4 2 B3 1 G3 1';
const CAc = chords('C2 G2 C3 Eb3 | F1 C3 F3 Ab3 | Ab1 Eb2 Ab2 C3 | G1 D3 G3 B3 | Ab1 Eb2 Ab2 C3 | C2 G2 C3 Eb3 | F1 C3 F3 Ab3 | G1 D3 G3 B3'), CBc = chords('C2 G2 C3 Eb3 | Ab1 Eb2 Ab2 C3 | F1 C3 F3 Ab3 | G1 D3 G3 B3 | C2 G2 C3 Eb3 | Ab1 Eb2 Ab2 C3 | F1 C3 F3 Ab3 | G1 D3 G3 B3');
const CLIMB = 'x.x.x.x.x...x...';
export const count = { name: 'count', calm: { bpm: 104, meter: 4, bell: null, voices: { mel: 'monks', pad: 'cello', melGain: .22, padGain: .3 }, phrases: [
  { mel: tune(some(CR, 0, 2)), chords: CAc.slice(0, 2), voices: { mel: 'cello', melGain: .28 }, lines: [{ voice: 'piano', gain: .2, pan: .2, mel: tune(some(CR, 0, 2)) }], drums: { stamp: 'x...x...x...x...' }, bass: CLIMB, rest: 0 },
  { mel: tune(CA), chords: CAc, lines: [{ voice: 'cello', gain: .16, pan: .25, mel: tune(CR + '|' + CR) }], drums: { stamp: 'x...x...x...x...', kick: 'x.......x.......' }, bass: CLIMB, rest: 0 },
  { mel: tune(CB), chords: CBc, voices: { mel: 'strings', melGain: .12 }, lines: [{ voice: 'horn', gain: .09, pan: -.3, mel: tune(CA) }], drums: { kick: 'x...x.x...x.....', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' }, bass: CLIMB, rest: 0 },
  { mel: tune(CA), chords: CAc, voices: { melGain: .24 }, lines: [{ voice: 'horn', gain: .1, pan: -.3, mel: tune(up(CA)) }, { voice: 'piano', gain: .15, pan: .3, mel: tune(CR + '|' + CR) }], drums: { kick: 'x...x.x...x...x.', stamp: 'x...x...x...x...', snap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.' }, bass: CLIMB, rest: 0 }] },
 battle: { bpm: 152, meter: 4, roots: [...CAc, ...CBc].map((c) => c[0]),
  chords: { C2: ['C3', 'Eb3', 'G3'], F1: ['F2', 'Ab2', 'C3'], Ab1: ['Ab2', 'C3', 'Eb3'], G1: ['G2', 'B2', 'D3'] },
  lead: [...bars(CA), ...bars(CB)], band: [
   { lead: 'horn', gain: .17, double: ['monks', 0, .24], stabs: 'x.x.x.x.x.......', drums: { taiko: 'X.X.X.X.X...X...', kick: 'X...X...X...X.x.', snap: '....X.......X..o', hat: 'x.o.x.o.x.o.x.o.' }, bass: 'X.X.xxX.X.X.xxX.' },
   { lead: 'rust', gain: .2, double: ['monks', -1, .22], stabs: 'x...x...x...x.x.', drums: { taiko: 'X...X...X...X.X.', kick: 'X.x.X.x.X.x.X.x.', snap: '....X.......X.xx', hat: 'o.o.o.o.o.o.o.o.', clank: '......x.........' }, bass: 'X.xxX.xxX.xxX.xx' },
   { lead: 'brass', gain: .085, double: ['cello', -1, .16], arp: ['spicc', '0120120120120121', .05], drums: { taiko: 'X.X.X.X.X.X.X.X.', kick: 'X.X.X.X.X.X.X.X.', snap: '....X..o....X.xx', hat: 'x.o.x.o.x.o.x.o.', clank: '..............x.' }, bass: 'X.X.xxX.X.X.xxX.' }],
  bell: 'C2', killBell: 'G1', ringBell: 'C2', clear: ['C2', 'G2', 'C3', 'Eb3', 'G3'] } };
