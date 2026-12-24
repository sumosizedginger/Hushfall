// WHAT LIES ON THE FERRY GOES WITH HER (the owner, 2026-12-23: "mobs were going through the ferry floor"). A still body is drawn as one frozen mesh; on a
// deck that sails, frozen in the world meant left behind, sliding through her planks. This runs the real picture code over the real ride.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, step, drainEvents, damageEnemy } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { castOff, stepRide } from '../src/engine/castoff.js';
import { overDeck } from '../src/engine/ferry.js';
import { GameView, fallen } from '../src/render/view.js';
import { stubRenderer, texProxy } from './stubs.js';

test('every body on the deck, alive or fallen, is drawn where it is, all the way out', () => {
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
  let bodies = 0,
    worst = 0;
  const box = new THREE.Box3(),
    mid = new THREE.Vector3();
  // bodies fall every few seconds on the way (a real one is shot; here the sim's own damage does it)
  for (;;) {
    view.beforeStep(w);
    if (!stepRide(w, still)) break;
    if (w.tick % 180 === 0) for (const e of [...w.enemies]) if (overDeck(w, e.x, e.z) && e.state !== 'dead') damageEnemy(w, e, e.hp, {});
    if (w.tick % 6) continue;
    view.handleEvents(drainEvents(w));
    view.render(w, 1, 0.1);
    for (const e of w.enemies) {
      const v = view.enemyViews.get(e.id);
      if (!v || v.gibbed || !fallen(e) || !overDeck(w, e.x, e.z)) continue;
      bodies++;
      box.setFromObject(v.frozen ?? v.root).getCenter(mid);
      worst = Math.max(worst, Math.hypot(mid.x - e.x, mid.z - e.z));
    }
  }
  assert.ok(bodies > 50, bodies + ' looks at a body on deck');
  assert.ok(worst < 1.6, `a body is drawn ${worst.toFixed(1)} m from where it lies`);
});
