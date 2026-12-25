// THE DECK YOU SEE IS THE DECK THEY STAND ON (the owner, 2026-12-23: monsters "attacking me and being halfway through the floor at the back of the boat").
// Moored she is drawn leaning on the pier; the rules' deck is level. Half a metre apart at her stern. This looks at the drawn planks under every creature.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { castOff, stepRide } from '../src/engine/castoff.js';
import { DECK, deckBlocks, overDeck } from '../src/engine/ferry.js';
import { GameView } from '../src/render/view.js';
import { stubRenderer, texProxy } from './stubs.js';

/** the drawn deck under a grid of places where one can stand, against the height the simulation stands you at */
function plankTruth(ship, w) {
  const ray = new THREE.Raycaster(),
    out = { n: 0, worst: 0, at: null };
  for (let x = DECK.x[0] + 0.7; x < DECK.x[1]; x += 2.1)
    for (let z = DECK.z[0] + 0.5; z < DECK.z[1]; z += 1.6) {
      if (deckBlocks(w, w.ride.x + x, w.ride.z + z, 0.4)) continue;
      ray.set(new THREE.Vector3(w.ride.x + x, DECK.y + 0.9, w.ride.z + z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(ship, true)[0];
      if (!hit || hit.point.y > DECK.y + 0.6) continue; // (the wheel box: something that stands on the deck)
      out.n++;
      const off = Math.abs(hit.point.y - DECK.y);
      if (off > out.worst) Object.assign(out, { worst: off, at: [x.toFixed(1), z.toFixed(1)] });
    }
  return out;
}

test('from the first creature aboard to the end, the drawn deck is under its feet, bow to stern', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    still = { move: [0, 0], yaw: 0, pitch: 0 },
    w = createWorld(map, { seed: 3, difficulty: 'easy' });
  w.enemies.length = 0;
  Object.assign(w.player, { x: map.exits[0].x, z: map.exits[0].z, y: 0 });
  step(w, still);
  const view = new GameView(stubRenderer(), texProxy(), map, w);
  view.setSize(640, 360, 640);
  view.setLook({ outline: true, paint: true, fov: 70, brightness: 1 });
  assert.ok(castOff(w));
  const p = new THREE.Vector3();
  let planks = null,
    looks = 0,
    worst = 0;
  for (;;) {
    view.beforeStep(w);
    if (!stepRide(w, still)) break;
    if (w.tick % 6) continue;
    view.handleEvents(drainEvents(w));
    view.render(w, 1, 0.1);
    const ship = view.lvl.ship;
    ship.updateMatrixWorld(true);
    if (!planks && w.ride.t > 12) planks = plankTruth(ship, w);
    for (const e of w.enemies) {
      if (!overDeck(w, e.x, e.z)) continue;
      looks++;
      ship.localToWorld(p.set(e.x - w.ride.x, DECK.y, e.z - w.ride.z));
      worst = Math.max(worst, Math.abs(p.y - view.enemyViews.get(e.id).root.position.y));
    }
  }
  assert.ok(looks > 100, looks + ' looks at a creature aboard');
  assert.ok(worst < 0.05, `the planks are drawn ${worst.toFixed(2)} m from the feet`);
  // (the line above only asks where the ship was PUT. Her planks themselves were built leaning, and for a version they stayed so when she came level)
  assert.ok(planks.n > 30, planks.n + ' places on the deck looked at');
  assert.ok(planks.worst < 0.12, `at ${planks.at} the drawn deck is ${planks.worst.toFixed(2)} m from where feet stand`);
});
