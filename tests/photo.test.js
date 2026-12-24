// Photo mode's camera (src/game/photo.js): it goes where it is sent, stays near the level, and never touches the world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHOTO, PhotoCamera, photoName } from '../src/game/photo.js';

const eye = { x: 10, y: 1.6, z: 20, yaw: 0, pitch: 0, fov: 75 },
  run = (c, s, pad) => {
    for (let i = 0; i < s * 60; i++) c.step(1 / 60, pad);
  };
test('forward is where it looks, and it stops when the key is let go', () => {
  const c = new PhotoCamera(eye);
  assert.ok(c.key('KeyW', true));
  run(c, 1);
  assert.ok(c.pose.z < 16 && Math.abs(c.pose.x - 10) < 1e-9);
  c.key('KeyW', false);
  run(c, 2);
  const z = c.pose.z;
  run(c, 1);
  assert.ok(Math.abs(c.pose.z - z) < 1e-3);
  c.look(-Math.PI / 2, 0); // a quarter turn to the left
  c.key('KeyW', true);
  run(c, 1);
  assert.ok(c.pose.x < 6, 'left of where it was');
});
test('it cannot leave the level, dive under the sea or zoom past its ends; two keys are no faster than one', () => {
  const c = new PhotoCamera(eye);
  for (const k of ['KeyW', 'ShiftLeft', 'KeyC']) c.key(k, true);
  run(c, 30);
  assert.ok(Math.hypot(c.pose.x - 10, c.pose.z - 20) <= PHOTO.leash + 1e-6 && c.pose.y === PHOTO.low);
  assert.ok(Math.hypot(c.v.x, c.v.y, c.v.z) <= PHOTO.speed * PHOTO.fast + 1e-6);
  c.zoom(99);
  assert.equal(c.pose.fov, PHOTO.fov[0]);
  c.zoom(-99);
  assert.equal(c.pose.fov, PHOTO.fov[1]);
});
test('a file name anyone can read', () => {
  assert.equal(photoName('Marrow Quay', new Date(2026, 11, 24, 9, 5, 7)), 'hushfall-marrow-quay-20261224-090507.png');
});
