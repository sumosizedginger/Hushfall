// THE MOTOR CARS GO UP (src/engine/motors.js; the owner, F9 on level 6, 2026-12-29: "Can't blow up cars..."), and the sea that nobody saw (render/springsea.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, drainEvents, spawnEnemy, step } from '../src/engine/world.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { MOTOR, blastMotors, motorErrors, motorRules, motorState } from '../src/engine/motors.js';
import { ferryMotors, FERRY } from '../src/render/works_ferry.js';
import { WRECK, landsAfter, wreckPose } from '../src/render/motorview.js';
import { makeSpringSea } from '../src/render/springsea.js';
import * as THREE from 'three';
import { shippedMap, shippedSrc } from './helpers.js';

const map = shippedMap('C1E1M06');
const cmd = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });
/** the player five metres from car `i`, aiming at its middle, nobody else about */
function before(i, gun, off = 5) {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    m = map.motors[i],
    p = w.player;
  w.enemies.length = 0;
  Object.assign(p, { x: m.at[0] - off, y: m.at[1], z: m.at[2], weapon: gun, weapons: ['flare', gun], ads: 1, hp: 100 });
  for (const k of ['flare', 'shell', 'rivet', 'cell', 'bolt', 'round']) p.ammo[k] = 30;
  p.yaw = -Math.PI / 2;
  p.pitch = Math.atan2(m.at[1] + 0.8 - (p.y + 1.6), off);
  return w;
}
function run(w, ticks, fire = false) {
  const ev = [];
  for (let i = 0; i < ticks; i++) {
    step(w, cmd({ fire }));
    ev.push(...drainEvents(w));
  }
  return ev;
}
const types = (ev, t) => ev.filter((e) => e.type === t);

test('one flare, one volley of shot or a few rounds light a car, and it blows up a moment later', () => {
  for (const [gun, ticks] of [
    ['flare', 60],
    ['scattergun', 60],
    ['carbine', 150],
    ['harpoon', 90],
  ]) {
    // prettier-ignore
    const w = before(0, gun),
      ev = [...run(w, ticks, true), ...run(w, 200)];
    assert.ok(types(ev, 'motor_lit').length >= 1, gun + ' lights it');
    assert.equal(types(ev, 'motor_blow').filter((e) => e.i === 0).length, 1, gun + ' blows it up, once');
    assert.ok(motorState(w, 0).at > 0);
  }
});

test('every way she has of hitting a thing hits a car: the hammer (two blows) and the arc lamp too (the owner: "Hammer doesn\'t hurt the cars?" "Same with shock gun")', () => {
  for (const [gun, off, blows] of [
    ['mallet', 3.6, 2],
    ['axe', 3.6, 1],
    ['arc', 5, 0],
  ]) {
    const w = before(0, gun, off);
    w.player.meleeWeapon = gun;
    let ev = [];
    for (let i = 0; i < 300 && !types(ev, 'motor_lit').length; i++) ev = ev.concat(run(w, 1, gun === 'arc' ? i % 10 < 5 : true));
    assert.ok(types(ev, 'motor_lit').length, gun + ' lights it');
    if (blows) assert.equal(types(ev, 'motor_hit').length, blows, gun);
    w.player.x -= 6; // (she runs)
    assert.equal(types(run(w, 200), 'motor_blow').length, 1, gun + ' blows it up');
  }
  const w = before(0, 'mallet', 8);
  assert.equal(types(run(w, 60, true), 'motor_hit').length, 0, 'not from out of reach');
});

test('it takes whoever stands beside it along, and the next car; the ones far off stay whole', () => {
  const w = before(4, 'flare', 9),
    e = spawnEnemy(w, 'tollbearer', 122, 46.6, 0);
  blastMotors(w, 122, 3.3, 43, { splash: 4, splashDamage: 100, direct: 0 });
  assert.ok(motorState(w, 4).due > w.tick);
  assert.equal(motorState(w, 5), null, 'not yet the other one');
  const ev = run(w, 260);
  assert.equal(e.state, 'dead');
  assert.deepEqual(
    types(ev, 'motor_blow')
      .map((q) => q.i)
      .sort(),
    [4],
  ); // (8 m apart: farther than the blast)
  blastMotors(w, 122, 3.3, 47, { splash: 5, splashDamage: 200, direct: 0 }, true);
  assert.equal(motorState(w, 5).due - w.tick, MOTOR.chain, 'what another blast lights goes at once');
  for (const i of [0, 1, 2, 3]) assert.equal(motorState(w, i), null);
});

test('the fuse is long enough to run from it, and it hurts her less than a creature', () => {
  assert.ok(MOTOR.slow / 60 * 5 > MOTOR.def.splash, 'five metres a second'); // prettier-ignore
  const w = before(0, 'flare', 3);
  blastMotors(w, 66, 0.7, 57, { splash: 4, splashDamage: 100, direct: 0 });
  run(w, 120);
  assert.ok(w.player.hp > 40 && w.player.hp < 100, 'standing beside it on Easy: ' + w.player.hp);
});

test('a burnt car is in the save, a forged one is refused, and nothing else is carried', () => {
  const w = before(0, 'flare');
  run(w, 60, true);
  run(w, 200);
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => map);
  assert.ok(back.ok, 'reads');
  assert.deepEqual(back.world.smash.motors, w.smash.motors);
  assert.deepEqual(motorErrors(map, { 0: { at: 5 } }, 10), []);
  for (const bad of [{ 9: { at: 5 } }, { 0: { at: 50 } }, { 0: { hp: 500 } }, { 0: {} }, [], { 0: { due: 5000 } }])
    assert.ok(motorErrors(map, bad, 10).length, JSON.stringify(bad));
  assert.deepEqual(motorRules(shippedSrc('C1E1M06')), []);
  assert.ok(motorRules({ smash: true, motors: [{ at: [1, 2], turn: 0, kind: 'van' }] }).length);
});

test('every car has its look, stands on cells that are shut, and comes down where it stood', () => {
  assert.equal(FERRY.cars.length, map.motors.length);
  const cars = ferryMotors(FERRY, map, () => new THREE.Texture());
  for (const { i, group } of cars) {
    const [x, , z] = map.motors[i].at;
    assert.ok(map.props.filter((p) => p.kind === 'solid' && Math.hypot(p.x - x, p.z - z) < 1.5).length === 2, 'two shut cells under car ' + i);
    assert.deepEqual([group.position.x, group.position.z], [x, z]);
  }
  assert.ok(wreckPose(0.3).y > 1 && wreckPose(landsAfter / 60 + 0.01).y === 0);
  assert.ok(Math.abs(wreckPose(5).roll - WRECK.lies) < 1e-3);
});

test('the sea on the quay lies wherever the quay is under it, hides what it covers, and is not there before the clock runs', () => {
  const v = makeSpringSea(map),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    cells = v.sea.geometry.attributes.position.count / 6;
  v.update(w, 1 / 60, 0);
  assert.equal(v.sea.visible, false);
  w.turn = { at: w.tick - 70 * 60, n: 0 };
  v.update(w, 1 / 60, 1);
  assert.ok(v.sea.visible && Math.abs(v.sea.position.y - 1.7) < 1e-6);
  let low = 0;
  const R = map.tide.rect;
  for (let z = R[1]; z <= R[3]; z++) for (let x = R[0]; x <= R[2]; x++) if (['floor', 'outdoor'].includes(map.kind(x, z)) && map.floor(x, z) < 1.7) low++;
  assert.equal(cells, low);
  assert.ok(v.mat.depthWrite, 'no ink of a drowned thing over it');
  v.dispose();
});
