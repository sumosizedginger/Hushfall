// The foundry's sounds in the game (src/audio/made.js, bandroom.js): made before they are needed, never missing, never a different loudness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MADE, TAKES, make, warm, madeSfx } from '../src/audio/made.js';
import { BANDS, Band, isBand, notesOf } from '../src/audio/bandroom.js';
import { loudOf } from '../src/audio/foundry/dsp.js';
import { FOURTH } from '../src/audio/foundry/fourth.js';
import { Kit } from '../src/audio/foundry/dsp.js';
import { SFX, seededRandom } from '../src/audio/synth.js';
import { THEMES, calmPhrase, battleBeat, battleBar, beatSeconds } from '../src/audio/score.js';
import { LAW } from '../src/engine/podbell.js';
import { ENEMIES } from '../src/engine/defs.js';
import { renderSfx } from '../tools/dev/sfx-render.mjs';

const SR = 44100;
function context() {
  const played = [];
  return {
    played,
    sampleRate: SR,
    createBuffer: (ch, n) => {
      const d = Array.from({ length: ch }, () => new Float32Array(n));
      return { length: n, numberOfChannels: ch, getChannelData: (i) => d[i] };
    },
    createBufferSource: () => ({ connect() {}, start: () => {}, set buffer(b) { played.push(b); } }), // prettier-ignore
  };
}

test('a sound asked for before it is made is the old one; after that it is the new one, and never the same take twice running', () => {
  const c = context(),
    old = Object.fromEntries(Object.keys(MADE).map((id) => [id, () => 'old'])),
    S = madeSfx(old),
    o = { r: seededRandom(3) },
    wait = [];
  warm(c, (fn) => wait.push(fn));
  assert.equal(S.pod_burst(c, {}, 0, o), 'old');
  while (wait.length) wait.shift()();
  for (const id of Object.keys(MADE)) {
    c.played.length = 0;
    for (let i = 0; i < 40; i++) assert.ok(S[id](c, {}, 0, o) > 0.2, id);
    assert.equal(new Set(c.played).size, TAKES, id + ': every take is heard');
    for (let i = 1; i < 40; i++) assert.notEqual(c.played[i], c.played[i - 1], id);
  }
});

test('the game plays them, and each is as loud as the sound it took the place of', () => {
  for (const [id, [, loud]] of Object.entries(MADE)) {
    const before = loudOf([renderSfx(SFX, id, 3).x], SR); // (nothing is made for that context, so this is the old recipe)
    assert.ok(Math.abs(20 * Math.log10(before / loud)) < 1, id + ' was ' + before.toFixed(3));
    for (let k = 0; k < TAKES; k++) assert.ok(Math.abs(20 * Math.log10(loudOf([make(id, k)], SR) / loud)) < 1.5, id + k);
  }
});

test('level 4: every note the band is asked for in a long fight has been made, and its hall is there', () => {
  const wait = [],
    c = context(),
    B = new Band(c, 'ebb', (fn) => wait.push(fn)),
    T = THEMES.ebb,
    bass = [...notesOf('ebb').values()].find(([ev]) => ev.voice === 'bass')[0];
  assert.equal(B.find(bass, beatSeconds(T.battle), false), null, 'not made yet: the old voice plays');
  while (wait.length) wait.shift()();
  assert.ok(B.done);
  const need = (events, beat, calm) => {
    for (const ev of events) if (isBand(ev.voice)) assert.ok(B.find(ev, beat, calm)?.gain >= 0, ev.voice + ' ' + ev.f);
  };
  for (let i = 0; i < 12; i++) need(calmPhrase('ebb', i).events, beatSeconds(T.calm), true);
  for (const lv of [1, 2, 3])
    for (let bar = 0; bar < 130; bar++) {
      for (let q = 0; q < T.battle.meter; q++) need(battleBeat('ebb', bar, q, lv), beatSeconds(T.battle), false);
      need(battleBar('ebb', bar, lv, 0).events, beatSeconds(T.battle), false);
    }
  assert.equal(B.hall().numberOfChannels, 2);
  assert.deepEqual(Object.keys(BANDS), ['ebb'], 'no other tune changes before the owner has heard it');
});

test('fourth round: every take is a sound; a stirring pod keeps the beat it opens on; a warning is over by the time the blow lands', () => {
  const swell = (x) => {
    const w = SR * 0.03,
      e = [];
    for (let i = 0; i + w < x.length; i += w) e.push(x.slice(i, i + w).reduce((s, v) => s + v * v, 0));
    return (e.indexOf(Math.max(...e)) + 0.5) * 0.03;
  };
  for (const [id, takes] of Object.entries(FOURTH))
    for (const v of [1, 2, 3]) {
      const x = takes[v][1](new Kit(SR, 7));
      assert.ok(x.every(Number.isFinite) && loudOf([x], SR) > 0.005, id + v);
      if (id === 'pod_stir') assert.ok(Math.abs(x.length / SR - LAW.tremble * LAW.beat) < 0.2, id + v);
      if (id === 'wheeze_windup') assert.ok(swell(x) < ENEMIES.tollbearer.attack.windup, id + v + ' peaks at ' + swell(x));
    }
});
