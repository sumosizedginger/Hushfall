// Round things do not wear the wire of their own model (2026-12-24: a pod and a fallen Tollbearer seen from half a metre), and every real corner keeps its
// line at every distance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { turnInk, TURN_GLSL } from '../src/render/creases.js';
import { POST_FRAG } from '../src/render/post.js';

const W = 960,
  H = 540,
  S = [2 / W, (2 * (H / W)) / H]; // a 90 degree view: one pixel's step, in tangents
/** two planes that meet along an upright line straight ahead at `dist` metres, turned `deg` from one another; `lean` = how far the pair is turned from us */
function corner(deg, dist, lean = 0, abs = false) {
  const rad = Math.PI / 180,
    side = (a) => [Math.sin(a), Math.cos(a)], // the plane's normal, across and ahead
    n1 = side((lean - deg / 2) * rad),
    n2 = side((lean + deg / 2) * rad),
    iz = (x) => (n1[0] * x + n1[1]) / (n1[1] * dist) + 0,
    iz2 = (x) => (n2[0] * x + n2[1]) / (n2[1] * dist),
    at = (x) => (x < 0 ? iz(x) : iz2(x)),
    c = at(0),
    l = at(-S[0]),
    r = at(S[0]);
  return abs ? Math.abs(l + r - 2 * c) : turnInk(c, l, r, c, c, [0, 0], S);
}

test('a facet of a round thing gets no line, however close; a box edge always gets its own', () => {
  for (const dist of [0.3, 0.6, 1.5, 4, 12])
    for (const lean of [0, 20, 40]) {
      assert.ok(corner(20, dist, lean) < 0.02, `a turn of 20 degrees at ${dist} m`);
      assert.ok(corner(25, dist, lean) < 0.02, `a turn of 25 degrees at ${dist} m`);
      assert.ok(corner(90, dist, lean * 0.9) > 0.99, `a turn of 90 degrees at ${dist} m`);
      assert.ok(corner(45, dist, lean) > 0.99, `an eight-sided post at ${dist} m`);
    }
});

test('the fault this cures: by slope alone that facet was a corner within a metre', () => {
  const full = (0.0014 * 480) / W; // post.js: a whole line from here
  assert.ok(corner(25, 0.6, 0, true) > full);
  assert.ok(corner(25, 6, 0, true) < full / 2);
});

test('the picture asks it: the same words are in the shader that is sent to the card', () => {
  assert.ok(POST_FRAG.includes(TURN_GLSL.trim().slice(0, 60)));
  assert.match(POST_FRAG, /smoothstep\(uCreaseLo, uCreaseHi, d2\) \* turnInk\(c, l, r, u, d, /);
});
