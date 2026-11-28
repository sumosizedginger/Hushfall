// The counter-change round hostile creatures (outside review 2026-11-27, "the scenery upstages the threat"): post.js pushes the level just
// behind a hostile body away from the body's value, only as far as the two are too alike. No node test can compile the shader: this checks the
// node twin (sepPush) and that the shader carries the same numbers and the off switch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { POST_FRAG, SEP, sepPush } from '../src/render/post.js';

test('alike values are pushed apart; values that already contrast are left alone', () => {
  assert.ok(sepPush(0.5, 0.52) < 0.7, 'a body a touch lighter than its wall: the wall darkens');
  assert.ok(sepPush(0.5, 0.48) > 1.15, 'a body a touch darker: the wall lightens');
  assert.ok(sepPush(0.5, 0.48) - 1 < 1 - sepPush(0.5, 0.52), 'lightening is gentler than darkening (no glow)');
  assert.equal(sepPush(0.8, 0.3), 1, 'a dark body on a bright sky already reads');
  assert.equal(sepPush(0.1, 0.6), 1, 'a pale body on a dark wall already reads');
  assert.ok(Math.abs(sepPush(0.5, 0.52, SEP.w2) - 1) < Math.abs(sepPush(0.5, 0.52, 1) - 1), 'the outer ring is fainter');
  assert.equal(sepPush(0.5, 0.52, 1, 0), 1, '?sep=0 is the old picture');
});

test('the shader holds the same numbers, only behind the creature, and only for hostile ones', () => {
  const code = POST_FRAG.replace(/\/\/[^\n]*/g, '');
  assert.match(code, /uniform float [^;]*uSep;/);
  assert.match(code, /if \(s\.a < 0\.15\)/, 'hostile only (a peaceful Vael writes 0.3)');
  assert.match(code, /step\(invZ\(vUv\), figZ\)/, 'a pixel in front of the creature keeps its paint');
  for (const v of [SEP.dark, SEP.light, SEP.enough]) assert.ok(code.includes(String(v)), `shader carries ${v}`);
  assert.ok(code.indexOf('uSep > 0.0') < code.indexOf('if (uOutline > 0.5)'), 'the push is laid before the ink, so the outline stays on top');
});

test('the 16 taps run only while a living hostile is near and not behind the eye (software GL: 1.5x the frame time when always on)', async () => {
  const { hostileAhead } = await import('../src/render/view.js');
  const cam = { position: { x: 0, z: 0 }, rotation: { y: 0 } }; // facing -z
  const w = (enemies) => ({ enemies });
  assert.equal(hostileAhead(w([]), cam), false, 'no creature: off');
  assert.equal(hostileAhead(w([{ kind: 'tollbearer', x: 0, z: -20, state: 'chase' }]), cam), true, 'one ahead: on');
  assert.equal(hostileAhead(w([{ kind: 'tollbearer', x: 0, z: 20, state: 'chase' }]), cam), false, 'behind: off');
  assert.equal(hostileAhead(w([{ kind: 'tollbearer', x: 0, z: -60, state: 'chase' }]), cam), false, 'far: off');
  assert.equal(hostileAhead(w([{ kind: 'tollbearer', x: 0, z: -10, state: 'dead', dead: 1 }]), cam), false, 'a corpse: off');
});
