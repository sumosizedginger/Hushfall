// A GULL CAN BE SHOT (the owner, 2026-12-25: "can't shoot seagulls?"). The simulation knows nothing of them; the view does all of it (src/render/harbourlife.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WEAPONS } from '../src/engine/defs.js';
import { gullEvent, gullFrame, LIFE, makeLife } from '../src/render/harbourlife.js';

const SCENE = { add() {} },
  L = { perches: [[10, 5, 0], [10, 5, 6], [60, 5, 0]], aloft: 0, over: [30, 0, 20], smoke: [[0, 0, 0, 1, 0x333333]] }; // prettier-ignore
/** a view with only what the gulls ask for: an eye at the start looking east, a roof at 4.9 m, and a wall if one is wanted */
function view(wall = false) {
  const cam = new THREE.PerspectiveCamera(),
    v = { cam, time: 0, said: [], puffs: 0, impacts: { feathers: () => v.puffs++ } };
  cam.position.set(0, 5.1, 0);
  cam.rotation.y = -Math.PI / 2;
  cam.updateMatrixWorld(true);
  v.decor = { said: v.said };
  v.marks = { grid: { hit: (p, d) => (d[1] < -0.99 ? (p[0] < 40 ? { pos: [p[0], 4.9, p[2]] } : null) : wall ? { pos: [5, 5, 0] } : null) } };
  let n = 7;
  v.life = makeLife(SCENE, L, () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646, v.marks.grid);
  return v;
}
const W = (projectiles = []) => ({ player: { x: 0, y: 0, z: 0 }, projectiles }),
  frames = (v, secs, w = W()) => {
    for (let i = 0; i < secs * 60; i++) {
      v.time += 1 / 60;
      gullFrame(v, w, 1 / 60);
    }
  },
  dead = (v) => v.life.gulls.map((g) => !!g.dead);

test('the crosshair on it, one shot: feathers, a cry cut short, it falls and lies there; the others take off', () => {
  const v = view();
  gullEvent(v, { type: 'fire', weapon: 'scattergun' });
  assert.deepEqual(dead(v), [true, false, false], 'only the one in the way, not the one behind out of range');
  const g = v.life.gulls[0];
  frames(v, 3);
  assert.equal(v.puffs, 1);
  assert.equal(v.said.filter((e) => e.type === 'gull_shot').length, 1);
  assert.ok(g.dead.lies && Math.abs(g.p.y - 4.9) < 0.1, 'on the roof it stood on: ' + g.p.y);
  assert.ok(!v.life.gulls[1].on, 'its neighbour has gone up');
  const at = g.p.clone();
  frames(v, LIFE.calm + 20);
  assert.ok(g.dead.lies && g.p.distanceTo(at) < 0.01, 'and it stays there');
});

test('beside it is beside it, a wall is a wall, and over the sea it floats', () => {
  const past = view();
  past.cam.rotation.y -= 0.12;
  past.cam.updateMatrixWorld(true);
  gullEvent(past, { type: 'fire', weapon: 'rivet' });
  assert.ok(!dead(past).includes(true));
  const behind = view(true);
  gullEvent(behind, { type: 'fire', weapon: 'scattergun' });
  assert.ok(!dead(behind).includes(true));
  const sea = view();
  sea.life.down(sea.life.gulls[2]);
  frames(sea, 5);
  assert.ok(sea.life.gulls[2].dead.lies && sea.life.gulls[2].p.y < -0.3);
});

test('a flare that flies past one takes it along, and a blast every one it reaches', () => {
  const v = view();
  frames(v, 1 / 60, W([{ x: 10.3, y: 5.2, z: 0.2 }]));
  assert.deepEqual(dead(v), [true, false, false]);
  const b = view();
  gullEvent(b, { type: 'explode', x: 10, y: 5, z: 3, r: 4.5 });
  assert.deepEqual(dead(b), [true, true, false]);
});

test('the arc lamp is no gun: it takes no gull', () => {
  const v = view();
  gullEvent(v, { type: 'fire', weapon: Object.keys(WEAPONS).find((k) => WEAPONS[k].kind === 'arc') });
  assert.deepEqual(dead(v), [false, false, false]);
});
