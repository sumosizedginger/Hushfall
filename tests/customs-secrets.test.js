// CUSTOMS HALL'S THREE NEW SECRETS (2026-12-25; design/SECRETS_1_TO_5.md): the prize stands in plain sight and the way in is somewhere else. Each has exactly one way in,
// and everything a player needs to find it is really there: the window without glass, the lever by the iron key, the seven papers under the numbers on the door.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { cellSolid, hasLOS } from '../src/engine/simcore.js';
import { formErrors, formsOf } from '../src/engine/forms.js';
import { hurtProp } from '../src/engine/smash.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { WEAPONS } from '../src/engine/defs.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { windowsOf } from '../src/render/quayworks.js';
import { Sight } from '../src/render/sight.js';
import { formsLeft } from '../src/game/ui.js';
import { texProxy } from './stubs.js';

const map = loadMapFile('maps/C1E1M02.json'),
  level = buildLevel(map, texProxy()),
  secret = (id) => map.secrets.find((s) => s.id === id),
  // an empty house: this is about its walls
  house = (seed = 3) => {
    const w = createWorld(map, { seed, difficulty: 'easy' });
    w.enemies.length = 0;
    w.player.godMode = true;
    return w;
  },
  stand = (w, x, z, yaw = 0, pitch = 0) => Object.assign(w.player, { x, z, y: map.floor(Math.floor(x / 2), Math.floor(z / 2)), yaw, pitch, vx: 0, vz: 0 }),
  idle = { move: [0, 0], yaw: 0, pitch: 0 },
  run = (w, n, cmd = idle) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      step(w, cmd);
      out.push(...drainEvents(w));
    }
    return out;
  },
  shut = (w, id) => cellSolid(w, ...secret(id).panel);

test('the wall under the window stands up to everything but the rum', () => {
  for (const gun of ['scattergun', 'rivet', 'flare']) {
    const w = house();
    stand(w, 8.4, 63, Math.PI / 2, -0.24); // (west, at the bricks under the sill)
    Object.assign(w.player, { weapon: gun, weapons: [...new Set([...w.player.weapons, gun])] });
    Object.assign(w.player.ammo, { flare: 30, shell: 30, rivet: 200 });
    run(w, 240, { ...idle, fire: true });
    assert.ok(shut(w, 'excise-quay'), `${gun} (${WEAPONS[gun].name}) opened it`);
  }
  const w = house();
  stand(w, 19, 68);
  const cut = map.props.find((p) => p.kind === 'casks' && Math.floor(p.z / 2) === 31);
  assert.ok(cut, 'the casks stand across from it');
  hurtProp(w, cut, 999, 'blow', -1, 0);
  const heard = run(w, 400);
  assert.ok(!shut(w, 'excise-quay'), 'the casks went through it');
  assert.ok(!heard.some((e) => e.type === 'secret'), 'a hole in a wall is no secret found: one has to go and look');
  stand(w, 3, 61.6);
  w.player.armor = 0;
  assert.ok(
    run(w, 10).some((e) => e.type === 'secret'),
    'and there one is',
  );
  assert.equal(w.player.armor, 0);
  stand(w, 3, 63.4);
  run(w, 3);
  assert.ok(w.player.armor > 0, 'the vest comes off its nail, though it hangs higher than a thing on the ground is reached');
});
test('through that window one sees out; what lies there cannot be had from inside', () => {
  const w = house();
  // (through the hole, not through the glass beside it: that is lit from within and hides what is behind)
  let sees = 0,
    all = 0;
  for (let x = 9; x < 23; x++)
    for (let z = 58; z < 71; z++) {
      if (map.kind(Math.floor(x / 2), Math.floor(z / 2)) === 'wall') continue;
      const at = z + ((63 - z) * (x - 4.26)) / (x - 3); // where the line passes the hole
      all++;
      if (Math.abs(at - 63) < 0.6 && hasLOS(w, x, z, 3, 63)) sees++;
    }
  assert.ok(sees / all > 0.5, `the vest is seen from ${sees} of ${all} places in the store`);
  assert.ok(!hasLOS(w, 9, 67.4, 3, 61.1), '(beside the hole one sees nothing: this can fail)');
  assert.ok(
    windowsOf(map).every((q) => q.cell.join() !== '2,31'),
    'no glass is drawn in it',
  );
  assert.equal(map.panes.get(31 * map.w + 2).bare, true);
});
test('the grille is seen through, and only its lever moves it', () => {
  const w = house(),
    s = new Sight(map),
    [px, pz] = secret('dead-letters').panel;
  assert.ok(s.open(w, px, pz, 1.6), 'what is behind the bars is drawn');
  assert.ok(s.open(w, ...secret('seven-forms').panel, 1.6), 'and so is what is behind the barred hole in the steel door');
  assert.ok(!s.open(w, ...secret('lost-property').panel, 1.6), '(and what is behind a panel of boards is not: this can fail)');
  stand(w, 73, 96.6, Math.PI);
  const said = run(w, 30, { ...idle, use: true });
  assert.ok(shut(w, 'dead-letters'));
  assert.ok(
    said.some((e) => e.type === 'door_remote'),
    'it says that something else opens it',
  );
  stand(w, 49.2, 41, Math.PI / 2);
  run(w, 30, { ...idle, use: true });
  assert.ok(w.switchState['letters-lever'].used, 'the lever is in reach from beside the key');
  run(w, 240);
  assert.ok(!shut(w, 'dead-letters'));
  assert.ok(level.doorViews.get(`${px},${pz}`), 'and what goes up is the grille');
});
test('the steel door opens for all seven papers, in any order, and for nothing less', () => {
  const w = house(),
    list = map.forms.of,
    order = [4, 1, 6, 0, 3, 5, 2];
  assert.equal(list.length, 7);
  order.forEach((k, i) => {
    assert.ok(shut(w, 'seven-forms'), `after ${i}`);
    const m = map.messages.find((q) => q.id === list[k].id);
    stand(w, m.x ?? (m.at[0] + 0.5) * 2, m.z ?? (m.at[1] + 0.5) * 2);
    const e = run(w, 20).filter((q) => q.type === 'form');
    assert.deepEqual(e.map((q) => [q.id, q.have, q.of]), [[list[k].id, i + 1, 7]]); // prettier-ignore
    level.papers.update(w.messagesSeen);
    assert.equal(level.papers.list[k].paper.visible, false, `${list[k].id}: she has it`);
    assert.equal(level.papers.slots[k].full.visible, true);
    assert.equal(level.papers.slots[k].empty.visible, false);
    assert.equal(level.papers.slots.filter((q) => q.full.visible).length, i + 1);
    if (i === 3) {
      // a save halfway keeps what is filed, and the door still says what it wants
      const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => map).world;
      assert.deepEqual(formsOf(map, back.messagesSeen), formsOf(map, w.messagesSeen));
      stand(w, 109, 44.7, Math.PI);
      const no = run(w, 30, { ...idle, use: true }).find((q) => q.type === 'door_remote');
      assert.equal(no.forms.missing.length, 3);
      assert.match(formsLeft(no.forms), /^It wants 3 more forms: /);
    }
  });
  run(w, 240);
  assert.ok(!shut(w, 'seven-forms'));
});
test('a paper hangs where it is read, off the wall it hangs on, with its number over it', () => {
  for (const f of map.forms.of) {
    const m = map.messages.find((q) => q.id === f.id),
      [mx, mz] = [m.x ?? (m.at[0] + 0.5) * 2, m.z ?? (m.at[1] + 0.5) * 2],
      off = Math.hypot(f.at[0] - mx, f.at[2] - mz);
    assert.ok(off < m.radius * map.cell + 0.6, `${f.id}: its paper hangs ${off.toFixed(1)} m from where it is read (${m.radius} cells)`);
    const cell = (d) => map.kind(Math.floor((f.at[0] + f.n[0] * d) / 2), Math.floor((f.at[2] + f.n[1] * d) / 2));
    assert.notEqual(cell(0.4), 'wall', `${f.id} is in a wall`);
    if (!f.on) assert.equal(cell(-0.4), 'wall', `${f.id} hangs in the air`);
    const fl = map.floor(Math.floor((f.at[0] + f.n[0] * 0.4) / 2), Math.floor((f.at[2] + f.n[1] * 0.4) / 2));
    if (!f.on) assert.ok(f.at[1] - fl > 1.2 && f.at[1] - fl < 2, `${f.id}: ${(f.at[1] - fl).toFixed(2)} m over the floor`);
  }
});
test('a board shot to pieces drops its paper, and it can still be read', () => {
  const fresh = buildLevel(map, texProxy()),
    q = fresh.papers.list[0];
  assert.ok(q.id, 'the board is a thing that breaks');
  fresh.papers.update([], (b) => b === q);
  assert.ok(q.down && q.paper.visible, 'it lies there');
  q.paper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(q.paper),
    f = map.forms.of[0];
  assert.ok(box.max.y - map.floor(Math.floor((f.at[0] + f.n[0] * 0.5) / 2), Math.floor((f.at[2] + f.n[1] * 0.5) / 2)) < 0.1, 'on the floor');
});
test('a form nobody wrote, a door nothing opens: the map is refused', () => {
  const src = (more) => ({
    secrets: [{ id: 'd', panel: [1, 1], open: 'switch' }],
    messages: [{ id: 'a' }, { id: 'b' }],
    triggers: [{ when: ['msg:a', 'msg:b'], do: [{ open: [1, 1] }] }],
    forms: { secret: 'd', of: [{ id: 'a', room: 'HALL', where: 'downstairs', at: [1, 1, 1], n: [1, 0] }, { id: 'b', room: 'ATTIC', where: 'upstairs', at: [1, 1, 1], n: [1, 0] }] }, // prettier-ignore
    ...more,
  });
  assert.deepEqual(formErrors(src({})), []);
  assert.match(
    formErrors(
      src({
        forms: {
          secret: 'd',
          of: [
            { id: 'a', room: 'HALL', at: [1, 1, 1], n: [1, 0] },
            { id: 'b', room: 'ATTIC', where: 'upstairs', at: [1, 1, 1], n: [1, 0] },
          ],
        },
      }),
    ).join(),
    /'a': where/,
  ); // (a door that will not say where)
  assert.match(formErrors(src({ messages: [{ id: 'a' }] })).join(), /'b' is no message/);
  assert.match(formErrors(src({ triggers: [{ when: ['msg:a'], do: [{ open: [1, 1] }] }] })).join(), /no trigger opens/);
  assert.match(formErrors(src({ secrets: [{ id: 'd', panel: [1, 1], open: 'use' }] })).join(), /open: 'switch'/);
});
