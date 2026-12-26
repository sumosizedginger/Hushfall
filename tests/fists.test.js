// NOTHING ON A FINISHED LEVEL NEEDS A GUN (the owner, 2026-12-24: he had only his fists on the ferry line, and the cord would not part). The line's cord is in
// freight.test.js and the pods in quay-bell.test.js; here are the walls and the windows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { loadRouteFile, runRoute } from '../src/engine/harness.js';
import { cellSolid } from '../src/engine/simcore.js';
import { FINISHED, shippedMap } from './helpers.js';

const punch = (w, n) => {
  const ev = [];
  for (let i = 0; i < n; i++) {
    w.player.hp = 100;
    step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: i % 40 < 6 });
    ev.push(...drainEvents(w));
  }
  return ev;
};
for (const id of FINISHED) {
  const map = shippedMap(id),
    S = map.cell;
  test(id + ': the way to the end, bare-handed and with nobody in it, asks for nothing but fists', () => {
    const q = runRoute(map, loadRouteFile(new URL(`../routes/${id}.main.route.json`, import.meta.url)), {
      seed: 1,
      difficulty: 'easy',
      onTick: (w) => {
        const p = w.player;
        for (const k in p.ammo) p.ammo[k] = 0;
        p.weapon = 'fists';
        p.weapons = [];
        for (const e of w.enemies) if (!w.freight && e.state !== 'dead') Object.assign(e, { state: 'dead', hp: 0, dead: 1 });
      },
    });
    assert.equal(q.result, 'complete', q.failure ?? '');
  });
  test(id + ': the fists open every wall that a shot opens', () => {
    const cracked = map.secrets.filter((s) => s.open === 'shoot' && !s.by); // (`by`: tests/cracked-walls.test.js)
    // (a level that IS the secret owes nobody another one inside it)
    assert.ok(cracked.length >= 1 || /S\d\d$/.test(id));
    for (const s of cracked) {
      const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
        [cx, cz] = s.panel,
        [dx, dz] = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].find(([a, b]) => !cellSolid(w, cx + a, cz + b) && !s.cells.some(([x, z]) => x === cx + a && z === cz + b));
      w.enemies = [];
      Object.assign(w.player, {
        x: (cx + 0.5 + dx * 0.95) * S,
        z: (cz + 0.5 + dz * 0.95) * S,
        weapon: 'fists',
        weapons: [],
        yaw: Math.atan2(dx, dz),
        pitch: 0,
      });
      w.player.y = map.floor(cx + dx, cz + dz);
      const ev = punch(w, 60);
      assert.ok(
        ev.some((e) => e.type === 'door_open' && e.cracked),
        s.id,
      );
    }
  });
}
