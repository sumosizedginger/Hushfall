// THE FOOT THAT CARRIES YOU STANDS STILL (2026-12-30). Every monster on two legs moonwalked from the first day: the lifted foot went back, the standing one slid forward,
// and 2,000 tests and a year of play never said so in words. Measured by tools/dev/foot-slide.mjs: 0 = planted, 1 = it glides, more = it runs the wrong way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { footSlide } from '../tools/dev/foot-slide.mjs';
import { walkLegs, bound } from '../src/render/gait.js';

const WALKERS = 'tollbearer bellhand sexton wardengraft cantor chorister acolyte graftmother zealot marksman vaelfolk'.split(' ');

test('what stands on the ground stands still while a monster walks', () => {
  for (const kind of WALKERS) {
    const r = footSlide(kind);
    assert.ok(r.slide < 0.6, `${kind}: the foot it stands on slides at ${r.slide.toFixed(2)} of its speed`);
    assert.ok(r.lift > 0.08, `${kind}: the other foot is only ${r.lift.toFixed(2)} m off the ground`);
  }
});
test("the Gaunt pulls itself over the ground, and the ground doesn't give", () => {
  assert.ok(footSlide('gaunt', { limb: 'arm' }).slide < 0.4);
  assert.ok(footSlide('gaunt').slide < 0.8);
});
test('two that drag themselves glide, and never run backward', () => {
  for (const kind of ['bulwark', 'resonant']) assert.ok(footSlide(kind).slide < 1.05, kind); // (the Bulwark's legs trail behind his arms; the Resonant is still to be done)
});
test('no knee bends the wrong way and no leg is longer than it is', () => {
  for (let i = 0; i < 64; i++)
    for (const bird of [false, true]) {
      const g = walkLegs({ phase: i * 0.4 - 9, pace: 0.3, a: 0.45, b: 0.45, bird });
      for (const [hip, knee] of [g.A, g.B]) assert.ok(Number.isFinite(hip) && (bird ? knee <= 0 : knee >= 0));
      assert.ok(g.drop >= 0 && g.drop < 0.3);
    }
  assert.ok(bound(0, 0.35).z > 0 && bound(0, 0.35).up === 0);
});
