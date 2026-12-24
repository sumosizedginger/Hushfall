// "LIKE A WINDOW, BOTH WAYS" (the owner, 2026-12-23): a shot goes through a window from either side and hits what is there; bodies and the wall beside it are as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, spawnEnemy, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { cellSolid } from '../src/engine/simcore.js';
import { windowsOf } from '../src/render/quayworks.js';

const map = loadMapFile('maps/C1E1M01.json'),
  // (a window over the ceiling of the room behind it looks out over that room's roof)
  open = (m, w) => {
    const [cx, cz] = [w.cell[0] - w.n[0], w.cell[1] - w.n[2]],
      k = m.kind(cx, cz);
    return k === 'outdoor' || (k === 'floor' && m.ceilingAt(cx, cz) > w.p[1]);
  };
test('the windows the rules know are the windows that are drawn', () => {
  for (const f of fs.readdirSync('maps')) {
    const m = loadMapFile('maps/' + f),
      drawn = windowsOf(m).filter((w) => open(m, w));
    assert.equal(m.panes?.size ?? 0, drawn.length, f);
    for (const w of drawn) {
      const q = m.panes.get(w.cell[1] * m.w + w.cell[0]);
      assert.ok(Math.abs(q.y[0] - (w.p[1] - w.h / 2)) < 0.01 && Math.abs(q.y[1] - (w.p[1] + w.h / 2)) < 0.01 && q.w === w.w, `${f} ${w.cell}`);
    }
  }
});
/** one shot from one side of the ferry hall's window at a Tollbearer on the other, `aside` metres along the wall from its middle */
function shoot(from, to, aside, weapon) {
  const w = createWorld(map, { seed: 5, difficulty: 'easy' }),
    z = 31 + aside,
    p = w.player;
  w.enemies.length = 0;
  w.props = [];
  Object.assign(p, { x: from, z, y: 0, yaw: to > from ? -Math.PI / 2 : Math.PI / 2, pitch: -0.02, weapon });
  if (!p.weapons.includes(weapon)) p.weapons.push(weapon);
  Object.assign(p.ammo, { flare: 10, shell: 10, rivet: 50 });
  const e = spawnEnemy(w, 'tollbearer', to, z, 0),
    hp = e.hp;
  for (let i = 0; i < 40; i++) step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: true, aim: true });
  return hp - e.hp;
}
test('a shot goes through it, in and out; not through the wall beside it', () => {
  const near = windowsOf(map).find((w) => w.cell[0] === 33 && w.cell[1] === 15);
  assert.ok(near && cellSolid(createWorld(map, { seed: 1 }), 33, 15), 'still a wall for a body');
  for (const gun of ['scattergun', 'flare', 'rivet']) {
    assert.ok(shoot(64.6, 70.5, 0, gun) > 0, gun + ' from the yard');
    assert.ok(shoot(70.5, 64.6, 0, gun) > 0, gun + ' from the hall');
    assert.equal(shoot(64.6, 70.5, 1.6, gun), 0, gun + ' at the bricks');
  }
});
