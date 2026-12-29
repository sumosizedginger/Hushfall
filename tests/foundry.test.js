// The foundry (src/audio/foundry), second round: what a machine can hold of the owner's verdict of 2026-12-28. Whether a sound is GOOD is for an ear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit, loudOf } from '../src/audio/foundry/dsp.js';
import { SECOND } from '../src/audio/foundry/second.js';
import { THIRD, drag } from '../src/audio/foundry/third.js';
import { modesOf } from '../src/audio/foundry/matter.js';
import { perform } from '../src/audio/foundry/band.js';

const SR = 44100;
const mono = (x) => (Array.isArray(x) ? x[0].map((v, i) => (v + x[1][i]) / 2) : x);

/** seconds until the band above 1500 Hz has fallen 30 dB below where it stood just after the blow (the click of the blow itself is not ringing) */
function highRing(x) {
  const K = new Kit(SR, 1),
    y = K.hp(x, 1500),
    w = Math.floor(SR * 0.01),
    e = [];
  for (let i = 0; i + w < y.length; i += w) e.push(Math.sqrt(y.slice(i, i + w).reduce((s, v) => s + v * v, 0)));
  const top = Math.max(...e.slice(3));
  return e.findLastIndex((v) => v > top * 0.0316) * 0.01;
}
/** seconds after its start at which a note reaches half its loudness */
function speaks(o) {
  const w = Math.floor(SR * 0.005),
    e = [];
  for (let i = 0; i + w < o[0].length; i += w) e.push(Math.hypot(...o[0].slice(i, i + w)));
  const top = Math.max(...e.slice(0, 200));
  return e.findIndex((v) => v > top * 0.5) * 0.005;
}

test('every take is a sound: finite, not silent, never the same as its neighbour', () => {
  for (const [id, takes] of Object.entries(SECOND)) {
    const [a, b] = ['a', 'b'].map((v) => mono(takes[v](new Kit(SR, 7))));
    for (const x of [a, b]) {
      assert.ok(x.every(Number.isFinite), id + ' has a hole in it');
      assert.ok(loudOf(x, SR) > 0.005, id + ' is silence');
    }
    assert.notDeepEqual(a.slice(0, 4000), b.slice(0, 4000), id);
  }
});

test('a struck bell rings in its high notes; the block of wood this test was made to catch does not', () => {
  // (not the bell-shot: its blast is louder than its bell, so this measure would hear only the blast)
  for (const [id, v] of [
    ['toll_soft', 'a'],
    ['bell_alert', 'a'],
    ['bell_alert', 'b'],
    ['great_clank', 'a'],
    ['small_bell', 'b'],
  ])
    // prettier-ignore
    assert.ok(highRing(mono(SECOND[id][v](new Kit(SR, 7)))) > 0.45, id + '.' + v + ' is a woodblock');
  const K = new Kit(SR, 7),
    wood = K.add(K.buf(1.2), K.ring(K.tap(0.8), [[330, 0.5, 1], [660, 0.25, 1], [1650, 0.12, 0.8], [2600, 0.08, 0.7]], 1)); // prettier-ignore
  assert.ok(highRing(wood) < 0.3);
});

test('on level 4 every player speaks on the beat, however long the note; left alone they do not', () => {
  for (const voice of ['horn', 'monks', 'strings', 'cello', 'choir', 'brass'])
    for (const sec of [0.2, 0.4, 0.62, 1.25]) {
      const at = speaks(perform(new Kit(SR, 3), { voice, f: 165, gain: 0.2 }, sec, true));
      assert.ok(at <= 0.045, `${voice} ${sec} s speaks ${Math.round(at * 1000)} ms after the beat`);
    }
  assert.ok(speaks(perform(new Kit(SR, 3), { voice: 'monks', f: 165, gain: 0.2 }, 1.25)) > 0.1);
});

test('third round: every take is a sound, and none is only a thud (small speakers and gunfire swallow those)', () => {
  const share = (x) => {
    const K = new Kit(SR, 1),
      e = (y) => y.reduce((s, v) => s + v * v, 0);
    return e(K.hp(K.hp(x, 400), 400)) / e(x);
  };
  const K = new Kit(SR, 1);
  assert.ok(share(K.hit(K.sine(0.4, 70), 0.002, 0.3)) < 0.05, 'the measure must know a bare thud');
  for (const [id, takes] of Object.entries(THIRD))
    for (const v of [1, 2, 3]) {
      const x = takes[v][1](new Kit(SR, 7));
      assert.ok(x.every(Number.isFinite) && loudOf(x, SR) > 0.005, id + v);
      assert.ok(share(x) > 0.12, id + v + ' is all thud: ' + share(x).toFixed(2));
    }
});

test('dragged metal goes on shrieking for as long as it is dragged (the first try clanked once and died)', () => {
  const K = new Kit(SR, 3),
    plate = modesOf(K, 'sheet', 330, { n: 12, long: 0.7 }).filter((m) => m[0] < 4200),
    late = (x) => loudOf(x.slice(SR * 0.35), SR) / loudOf(x.slice(0, SR * 0.15), SR);
  assert.ok(late(K.ring(K.tap(1), plate, 0.5)) < 0.3, 'one clank on the same plate must fail, or this test sees nothing');
  assert.ok(late(drag(K, 0.5, plate, { speed: () => 0.4, force: () => 3.2 })) > 0.6);
});
