// A theme whose drums, bass, piano and plucked strings are played by the foundry's band (foundry/band.js) while the tune stays with the score's own voices: the
// mix the owner chose for level 4 ("definitely", 2026-12-28). Every note a theme can play is made once, a few at a time after the theme is chosen, and
// kept for as long as the theme plays. A note that is not ready yet is played by the old voice.
import { Kit } from './foundry/dsp.js';
import { perform, STRIKE } from './foundry/band.js';
import { impulseOf } from './foundry/space.js';
import { THEMES, calmPhrase, battleBeat, battleBar, stinger, beatSeconds } from './score.js';

/** calm: how loud the calm tune is against the fight; tune: the old voices against the band; level: brings the whole to the loudness of the old mix */
export const BANDS = {
  ebb: { calm: 0.6, tuneCalm: 0.72, tune: 1.05, level: 2.2, wet: 0.58, room: 'hall' },
  undertow: { calm: 0.6, tuneCalm: 0.72, tune: 1.05, level: 1.55, wet: 0.58, room: 'hall' }, // (level: measured, so its fight is as loud as the other's)
  rope: { calm: 0.6, tuneCalm: 0.72, tune: 1.05, level: 1.8, wet: 0.58, room: 'hall' },
  goahead: { calm: 0.6, tuneCalm: 0.72, tune: 1.05, level: 1.7, wet: 0.58, room: 'hall' },
};
/** the band of a theme, or none. A level's own arrangement (score.js: 'C1E1M04') has the band of its tune ('ebb') */
export const bandOf = (theme) => BANDS[THEMES[theme]?.name] ?? null;
const TRIM = { kick: 0.5, snare: 0.8, hat: 0.55, bass: 1.35, anvil: 0.8, taiko: 1.15, boom: 1.3, bell: 0.55, crash: 0.7 };
const PLAYED = new Set(['bass', 'rust', 'piano', 'pluck', 'musicbox']);
/** the hall answering a fight that is over */
export const CLEAR = [
  { voice: 'boom', gain: 0.23, at: 0 },
  { voice: 'crash', gain: 0.14, at: 0.05 },
];

export const isBand = (voice) => PLAYED.has(voice) || voice in STRIKE;
/** a struck thing rings as long as it rings; a played one as long as it is held */
const keyOf = (ev, sec) => {
  const what = ev.voice + ':' + Math.round((ev.f ?? 0) * 10);
  return ev.voice in STRIKE ? what : `${what}:${sec.toFixed(2)}:${Math.round(ev.glide ?? 0)}`;
};

/** every different note the theme can ask the band for: key -> [event, seconds] */
export function notesOf(name) {
  const T = THEMES[name],
    calm = beatSeconds(T.calm),
    fight = beatSeconds(T.battle),
    all = new Map();
  const add = (ev, beat) => {
    if (!isBand(ev.voice)) return;
    const sec = (ev.dur ?? 1) * beat;
    all.set(keyOf(ev, sec), [ev, sec]);
  };
  for (let i = 0; i < (T.calm.order ?? T.calm.phrases).length * 2; i++) for (const ev of calmPhrase(name, i).events) add(ev, calm);
  for (const kind of ['start', 'up2', 'up3', 'clear', 'kill']) for (const ev of stinger(name, kind)) add(ev, fight);
  for (const ev of CLEAR) add(ev, fight);
  for (const lv of [1, 2, 3])
    for (let bar = 0; bar < 64; bar++) {
      for (let q = 0; q < T.battle.meter; q++) for (const ev of battleBeat(name, bar, q, lv)) add(ev, fight);
      for (const ev of battleBar(name, bar, lv, 0).events) add(ev, fight);
    }
  return all;
}

export class Band {
  constructor(ctx, name, later = (fn) => setTimeout(fn, 12)) {
    this.ctx = ctx;
    this.mix = bandOf(name);
    this.ready = new Map();
    this.done = false;
    const todo = [...notesOf(name)],
      K = new Kit(ctx.sampleRate, 5);
    const next = () => {
      if (this.gone || ctx.state === 'closed') return;
      const n = todo.shift();
      if (!n) {
        this.done = true;
        return;
      }
      const [key, [ev, sec]] = n;
      this.ready.set(key, this.buffer(perform(K, { ...ev, gain: 1 }, sec, true)));
      later(next);
    };
    later(next);
  }
  buffer(chans) {
    const same = chans[0].every((v, i) => v === chans[1][i]),
      use = same ? [chans[0]] : chans,
      b = this.ctx.createBuffer(use.length, use[0].length, this.ctx.sampleRate);
    use.forEach((d, i) => b.getChannelData(i).set(d));
    return b;
  }
  /** the room the band sits in */
  hall() {
    return this.buffer(impulseOf(new Kit(this.ctx.sampleRate, 11), this.mix.room));
  }
  /** the note as a buffer and how loud, or null when it is not made yet */
  find(ev, beat, calm) {
    const buffer = this.ready.get(keyOf(ev, (ev.dur ?? 1) * beat));
    return buffer ? { buffer, gain: Math.max(0, ev.gain || 0) * (TRIM[ev.voice] ?? 1) * (calm ? this.mix.calm : 1) } : null;
  }
  /** what an old voice's note is multiplied by, so it sits with the band */
  oldGain(calm) {
    return calm ? this.mix.tuneCalm : this.mix.tune;
  }
  leave() {
    this.gone = true;
    this.ready.clear();
  }
}
