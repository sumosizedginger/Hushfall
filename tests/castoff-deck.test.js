// THE DECK YOU SEE IS THE DECK THEY STAND ON (the owner, 2026-12-23: monsters "attacking me and being halfway through the floor at the back of the boat").
// Moored she is drawn leaning on the pier; the rules' deck is level. Half a metre apart at her stern. This looks at the drawn planks under every creature.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { castOff, stepRide } from '../src/engine/castoff.js';
import { DECK, overDeck } from '../src/engine/ferry.js';
import { GameView } from '../src/render/view.js';
import { stubRenderer, texProxy } from './stubs.js';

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
  let looks = 0,
    worst = 0;
  for (;;) {
    view.beforeStep(w);
    if (!stepRide(w, still)) break;
    if (w.tick % 6) continue;
    view.handleEvents(drainEvents(w));
    view.render(w, 1, 0.1);
    const ship = view.lvl.ship;
    ship.updateMatrixWorld(true);
    for (const e of w.enemies) {
      if (!overDeck(w, e.x, e.z)) continue;
      looks++;
      ship.localToWorld(p.set(e.x - w.ride.x, DECK.y, e.z - w.ride.z));
      worst = Math.max(worst, Math.abs(p.y - view.enemyViews.get(e.id).root.position.y));
    }
  }
  assert.ok(looks > 100, looks + ' looks at a creature aboard');
  assert.ok(worst < 0.05, `the planks are drawn ${worst.toFixed(2)} m from the feet`);
});
