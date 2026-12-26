// "THEY NEED TO BE FINDABLE BY ME FAIRLY EASILY" (the owner, 2026-12-26, after five levels: 3 of 4, 5 of 5, 3 of 4, 2 of 3, 0 of 5). What was missed was not hidden: they stood
// at the half-shut shop, saw what was in it, and no gun and no hand did anything; they blew the oil store open and were never told. So, for every secret of levels 1 to 5:
// whoever stands before it and does the plain thing (Use, or a shot at it) gets in. Those that need something from elsewhere are named here, with what says so on the spot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, drainEvents, step, useTarget } from '../src/engine/world.js';
import { handAt } from '../src/engine/cracks.js';
import { ringAt, ringLife } from '../src/render/bellring.js';

const ELSEWHERE = {
  'crane-hut': 'the load that hangs over it',
  'excise-quay': 'the rum casks across the room',
  'dead-letters': 'its plate says where the lever is',
  'seven-forms': 'its board counts the papers',
  wave: 'the sea opens it, and it stays open',
  watch: 'its door asks for three lamps',
};
const LEVELS = ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E1M04', 'C1E1M05'];
/** stand before a panel and do `cmd` for a moment: what happened */
function before(map, s, cmd, gun = 'scattergun') {
  const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    [cx, cz] = s.panel,
    [ix, iz] = s.cells[0], // (the nearest cell behind it: straight in, perhaps past a second door)
    out = [cx - Math.sign(ix - cx), cz - Math.sign(iz - cz)],
    p = w.player,
    d = w.doors.find((q) => q.secretId === s.id),
    seen = [];
  w.enemies.length = 0;
  if (map.tide?.plug) w.plug = { at: -99999 };
  Object.assign(p, {
    x: (out[0] + 0.5) * map.cell,
    z: (out[1] + 0.5) * map.cell,
    y: map.floor(...out),
    weapon: gun,
    weapons: [gun],
    yaw: Math.atan2(-(cx - out[0]), -(cz - out[1])),
  });
  p.ammo = { flare: 9, shell: 40, rivet: 90, cell: 90 };
  const hand = handAt(w, useTarget(w) ?? {});
  for (let i = 0; i < 100; i++) {
    step(w, i < 24 ? cmd : {});
    seen.push(...drainEvents(w));
  }
  return { w, d, hand, seen };
}
for (const id of LEVELS) {
  const map = loadMapFile(`maps/${id}.json`);
  test(`${id}: every secret one can stand before opens to the hand or to a shot, or says on the spot what it needs`, () => {
    for (const s of map.secrets.filter((q) => q.panel && !ELSEWHERE[q.id])) {
      const use = before(map, s, { use: true }),
        shot = before(map, s, { fire: true });
      assert.equal(shot.d.target, 1, `${s.id}: one shot`);
      for (const gun of ['flare', 'rivet', 'arc', 'fists']) assert.equal(before(map, s, { fire: true }, gun).d.target, 1, `${s.id}: ${gun}`);
      if (s.open !== 'shoot' || s.hand) assert.equal(use.d.target, 1, `${s.id}: the hand`);
      assert.equal(use.hand, s.hand, `${s.id}: and the screen says what the hand does`);
      if (s.look && s.look !== 'pour') assert.ok(s.hand, `${s.id} looks like a door: it says what Use does`);
    }
  });
}
test('a wall that came down is told', () => {
  const map = loadMapFile('maps/C1E1M05.json'),
    r = before(
      map,
      map.secrets.find((s) => s.id === 'oil-store'),
      { fire: true },
    );
  assert.ok(
    r.seen.some((e) => e.type === 'door_open' && e.cracked),
    'the event the toast is made of',
  );
});
test('the light of the bell reaches whoever walks on any of the levels, and the next toll does not cut it short', () => {
  for (const id of LEVELS) {
    const map = loadMapFile(`maps/${id}.json`),
      bell = map.targets.find((t) => t.id === 'bell'),
      life = ringLife(bell, map);
    assert.ok(life < 10, id);
    for (const [x, z] of [map.start?.at ?? [map.w / 2, map.h / 2], [map.w - 4, 4], [map.w / 2, map.h / 2]]) {
      const d = Math.hypot((x + 0.5) * map.cell - bell.x, (z + 0.5) * map.cell - bell.z);
      if (d < 20) continue;
      const k = ringAt((d - 14) / 30, {}, true, life).k;
      assert.ok(k > 0.08, `${id}: ${d.toFixed(0)} m from the bell its light is ${k.toFixed(2)}`);
    }
  }
  const hill = loadMapFile('maps/C1E1M05.json').targets.find((t) => t.id === 'bell');
  assert.equal(ringAt((Math.hypot(33 - hill.x, 88 - hill.z) - 14) / 30, {}, true).k < 0.08, true, 'and this test sees the old fault');
});
