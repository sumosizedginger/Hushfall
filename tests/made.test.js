// The foundry's sounds in the game (src/audio/made.js, bandroom.js): made before they are needed, never missing, never a different loudness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MADE, TAKES, make, warm, madeSfx } from '../src/audio/made.js';
import { BANDS, Band, isBand, notesOf } from '../src/audio/bandroom.js';
import { loudOf } from '../src/audio/foundry/dsp.js';
import { FOURTH } from '../src/audio/foundry/fourth.js';
import { FIFTH } from '../src/audio/foundry/fifth.js';
import { FLARE } from '../src/audio/foundry/flare.js';
import { Kit } from '../src/audio/foundry/dsp.js';
import { SFX, seededRandom } from '../src/audio/synth.js';
import { THEMES, calmPhrase, battleBeat, battleBar, beatSeconds } from '../src/audio/score.js';
import { FLASH, LAW } from '../src/engine/podbell.js';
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
    for (let i = 0; i < 40; i++) assert.ok(S[id](c, {}, 0, o) > 0.12, id); // (the shortest, the flare's pop, is 0.15 s)
    assert.equal(new Set(c.played).size, TAKES, id + ': every take is heard');
    for (let i = 1; i < 40; i++) assert.notEqual(c.played[i], c.played[i - 1], id);
  }
});

test('the game plays them, and each is as loud as the sound it took the place of', () => {
  // how loud it is to an ear, which hears little of the bass: the loudest eighth of a second, in dB
  const ear = (x) => {
    const K = new Kit(SR, 1),
      y = K.hp(x, 500, 0.6),
      w = SR >> 3;
    let e = 0,
      top = 0;
    for (let i = 0; i < y.length; i++) {
      e += y[i] * y[i] - (i >= w ? y[i - w] * y[i - w] : 0);
      top = Math.max(top, e);
    }
    return 10 * Math.log10(top / w);
  };
  for (const [id, [, loud]] of Object.entries(MADE)) {
    if (id === 'flare_fire') {
      // the old shot was nearly all bass, so the two cannot be set level by the same measure: louder to the ear than it, never louder than the shotgun
      const [old, gun] = [id, 'scatter_fire'].map((q) => ear(renderSfx(SFX, q, 3).x));
      for (let k = 0; k < TAKES; k++)
        assert.ok(ear(make(id, k)) > old && ear(make(id, k)) < gun - 1, id + k + ': ' + [old, ear(make(id, k)), gun].map((q) => q.toFixed(1)));
      continue;
    }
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
  assert.deepEqual(Object.keys(BANDS), ['ebb', 'undertow', 'rope', 'goahead'], 'no other tune changes before the owner has heard it');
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

test('fifth round: every take is a sound; the ones that count down keep their time; a hit is short', () => {
  const late = (x) => {
    const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    return x.findLastIndex((v) => Math.abs(v) > top * 0.35) / SR;
  };
  const { track, lock } = ENEMIES.marksman.snipe,
    charge = FLASH.charge * LAW.beat;
  for (const [id, takes] of Object.entries(FIFTH))
    for (const v of [1, 2, 3]) {
      const x = takes[v][1](new Kit(SR, 7));
      assert.ok(x.every(Number.isFinite) && loudOf([x], SR) > 0.005, id + v);
      if (id === 'snipe_tell') assert.ok(late(x) > track - 0.1 && late(x) < track + lock, id + v + ' ends at ' + late(x));
      if (id === 'room_charge') assert.ok(late(x) > charge - 0.35 && late(x) < charge + 0.15, id + v + ' ends at ' + late(x) + ', the pods open at ' + charge);
      if (id === 'enemy_hit') assert.ok(x.length / SR < 0.35, id + v);
    }
});

test('the flare gun is a POP and a small BOOM: it starts at once, nothing hisses after it, no note slides through it like a laser, and it is no kick drum', () => {
  // the share of its energy that comes later than `at` seconds
  const after = (x, at) => {
    const sum = (y) => y.reduce((a, v) => a + v * v, 0);
    return sum(x.slice(Math.floor(at * SR))) / sum(x);
  };
  // how much of a note there is in the first 75 ms, where a voice could hum it: 0 = torn air, 1 = a whistle (each moment laid over itself a wave later)
  const hum = (x) => {
    const K = new Kit(SR, 1),
      y = K.lp(K.hp(K.hp(x, 250), 250), 2500),
      w = Math.round(0.012 * SR);
    let num = 0,
      den = 0;
    for (let s = 0; s + 2 * w < Math.min(y.length, 0.075 * SR); s += w >> 1) {
      let best = 0,
        e = 0;
      for (let i = s; i < s + w; i++) e += y[i] * y[i];
      for (let l = Math.round(SR / 1500); l <= SR / 250; l++) {
        let ab = 0,
          bb = 0;
        for (let i = s; i < s + w; i++) {
          ab += y[i] * y[i + l];
          bb += y[i + l] * y[i + l];
        }
        best = Math.max(best, ab / Math.sqrt(e * bb + 1e-12));
      }
      num += best * e;
      den += e;
    }
    return num / den;
  };
  // both faults the owner heard must be caught here, or this measures nothing: the hiss of the fifth round, and a falling note ("a laser beam")
  assert.ok(after(FIFTH.flare_fire[3][1](new Kit(SR, 10)), 0.15) > 0.05);
  const K = new Kit(SR, 1),
    laser = K.env(
      K.sine(0.25, (t) => 200 + 800 * Math.exp(-t / 0.016)),
      (t) => Math.exp(-t / 0.034),
    );
  // and the third, of the old shot and all five made from it: "someone slamming a kick drum, not a POP of a gun". A drum is all bottom and no middle
  const full = (x) => {
    const k = new Kit(SR, 1),
      sum = (y) => y.reduce((a, v) => a + v * v, 0) / sum0,
      sum0 = x.reduce((a, v) => a + v * v, 0);
    return { low: sum(k.lp(k.lp(x, 150), 150)), middle: sum(k.lp(k.lp(k.hp(k.hp(x, 500), 500), 4000), 4000)) };
  };
  const isGun = ({ low, middle }) => low < 0.35 && middle > 0.2;
  assert.ok(!isGun(full(renderSfx(SFX, 'flare_fire', 3).x)), 'the old shot is a kick drum');
  assert.ok(hum(laser) > 0.45 && hum(renderSfx(SFX, 'flare_fire', 3).x) < 0.3, 'a laser is a note, the old shot is not');
  const notes = [];
  for (const [id, end] of [
    ['flare_fire', 0.15],
    ['flare_boom', 0.4],
  ])
    for (const v of Object.keys(FLARE[id]).filter(Number))
      for (const k of [0, 1, 2]) {
        const x = FLARE[id][v][1](new Kit(SR, k * 7 + Number(v))),
          top = Math.max(...x.map(Math.abs));
        assert.ok(x.every(Number.isFinite), id + v);
        assert.ok(x.findIndex((q) => Math.abs(q) > top / 3) < 0.01 * SR, id + v + ' starts late');
        assert.ok(after(x, end) < 0.05, id + v + ' hangs on: ' + after(x, end).toFixed(3));
        if (id === 'flare_fire') {
          notes.push(hum(x));
          assert.ok(isGun(full(x)), id + v + ' is a drum: ' + JSON.stringify(full(x)));
        }
      }
  // (noise has a little chance note in it now and then: a pop is judged by its three takes together. The lasers were 0.57 and more so, these 0.35 and less)
  for (let i = 0; i < notes.length; i += 3) assert.ok((notes[i] + notes[i + 1] + notes[i + 2]) / 3 < 0.4, 'pop ' + (i / 3 + 1) + ' has a note in it');
});
