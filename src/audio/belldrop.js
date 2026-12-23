// The bell a dead Tollbearer or Bellhand drops: the kill sound of the game, heard hundreds of times in an evening, so it is built not to grate.
//   warm    a few plain partials under 2.4 kHz (the ear tires of the band above that) and a soft strike, never a bright FM clang
//   short   the ring is over inside a second
//   varied  the pitch walks a minor pentatonic, so a string of kills is a little tune and never the same note twice
//   rare    kills on top of each other share one ring, and in a long fight the bells turn to a dull knock until it goes quiet
export const BELL_NOTES = {
  tollbearer: [196, 233.1, 261.6, 311.1, 349.2], // G3 Bb3 C4 Eb4 F4: the big one he carries
  bellhand: [392, 466.2, 523.3, 622.3], // the hand-bell, an octave up
};
/** [times the note, loudness, how long it lasts]: a cast bell's own hum, prime, tierce, quint and nominal */
export const BELL_PARTIALS = [
  [0.5, 0.42, 1],
  [1, 1, 0.8],
  [1.19, 0.36, 0.6],
  [1.5, 0.2, 0.45],
  [2, 0.26, 0.35],
  [2.7, 0.08, 0.2],
];
export const DROP = { together: 0.45, window: 14, ease: 0.8, floor: 0.35, dullAfter: 5, gain: 0.15, decay: 0.85 };

export class BellDrops {
  constructor() {
    this.rung = [];
    this.last = {};
  }
  /** a bell hits the floor at `now` s: { note, gain, decay }, or null for a dull knock */
  next(kind, now, r) {
    this.rung = this.rung.filter((t) => now - t < DROP.window && t <= now);
    const n = this.rung.length;
    if (n && now - this.rung[n - 1] < DROP.together) return null;
    if (n >= DROP.dullAfter) return null;
    this.rung.push(now);
    const N = BELL_NOTES[kind] ?? BELL_NOTES.tollbearer;
    let i = Math.floor(r() * N.length) % N.length;
    if (i === this.last[kind]) i = (i + 1) % N.length;
    this.last[kind] = i;
    const k = Math.max(DROP.floor, DROP.ease ** n);
    return { note: N[i], gain: DROP.gain * k, decay: DROP.decay * (0.6 + 0.4 * k) };
  }
}
