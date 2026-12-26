// THE SECRETS THE LAMPS OPEN, AND THE ONE OVER THE EDGE (Lamplighter Hill, 2026-12-25): a door under one lamp, a door with nine strokes, a load over a ledge.
// Each opens for the thing it shows and for nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, drainEvents, step, useTarget } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { validateMap } from '../src/engine/mapformat.js';
import fs from 'node:fs';
import { hungAt, hungOf, hurtHung } from '../src/engine/falls.js';
import { kindle } from '../src/engine/hill.js';
import { strokeDoor, Watch } from '../src/render/hillrooms.js';

const map = loadMapFile('maps/C1E1M05.json'),
  of = (id) => map.secrets.find((s) => s.id === id),
  idle = { move: [0, 0], yaw: 0, pitch: 0 },
  empty = () => {
    const w = createWorld(map, { seed: 3, difficulty: 'easy' });
    w.enemies.length = 0;
    w.player.godMode = true;
    return w;
  },
  door = (w, id) => w.doors.find((d) => d.secretId === id),
  stand = (w, cx, cz, yaw = 0) =>
    Object.assign(w.player, { x: (cx + 0.5) * 2, z: (cz + 0.5) * 2, y: map.floor(Math.floor(cx), Math.floor(cz)), yaw, pitch: 0, vx: 0, vz: 0 }),
  run = (w, secs, cmd = {}) => {
    const out = [];
    for (let i = 0; i < secs * 60; i++) {
      step(w, { ...idle, ...(typeof cmd === 'function' ? cmd(i) : cmd) });
      out.push(...drainEvents(w));
    }
    return out;
  };

test('the door under the lamp opens for that lamp, for a hand and for a shot, and then the lamp burns; no other lamp opens it', () => {
  for (const cmd of [{ use: true }, { fire: true }]) {
    const v = empty();
    stand(v, 14, 42);
    Object.assign(v.player, { weapon: 'scattergun', weapons: ['scattergun'], ammo: { shell: 40 } });
    run(v, 1, (i) => (i < 4 ? cmd : {}));
    assert.equal(door(v, 'lamplit').target, 1, JSON.stringify(cmd));
    assert.ok(v.hill.lit[1] !== undefined, 'so one sees what the dead lamps are for');
  }
  const w = empty();
  stand(w, 14, 42);
  Object.assign(w.player, { weapon: 'scattergun', weapons: ['scattergun'], ammo: { shell: 40 } });
  map.hill.lamps.forEach((p, i) => i !== 1 && kindle(w, ...p));
  run(w, 0.2);
  assert.equal(door(w, 'lamplit').target, 0, 'eight others burn');
  kindle(w, ...map.hill.lamps[1]);
  run(w, 0.2);
  assert.equal(door(w, 'lamplit').target, 1);
  const [lx, , lz] = map.hill.lamps[1],
    [cx, cz] = of('lamplit').panel;
  assert.ok(Math.hypot(lx - (cx + 0.5) * 2, lz - (cz + 1) * 2) < 2.6, 'the lamp the board means is the one beside the board');
});
test('the third lamp, whichever it is, opens the other door, and two do not', () => {
  for (const [a, b, last] of [
    [1, 2, 0],
    [0, 8, 4],
    [6, 7, 8],
  ]) {
    const w = empty();
    for (const i of [a, b]) kindle(w, ...map.hill.lamps[i]);
    run(w, 0.2);
    assert.equal(door(w, 'watch').target, 0);
    kindle(w, ...map.hill.lamps[last]);
    run(w, 0.2);
    assert.equal(door(w, 'watch').target, 1, 'last: ' + last);
  }
});
test('a dead lamp cannot be shot off its post: nothing on the hill is lost for good by a stray pellet', () => {
  const w = empty();
  for (const [x, y, z] of map.hill.lamps) for (const d of [-0.2, 0, 0.2]) assert.equal(hungAt(w, x, y + d, z), null);
  assert.ok(!hungOf(map).some((h) => h.kind === 'lamppost'));
});
test('the load hangs over the ledge and nowhere else: it lands there, breaks the crate, and you count for the ledge when you stand on it, not when you fall past', () => {
  const w = empty(),
    { cells } = of('ledge'),
    h = hungOf(map).find((q) => q.kind === 'cargo' && cells.some(([x, z]) => Math.floor(q.x / 2) === x && Math.floor(q.z / 2) === z));
  assert.ok(h && h.y > map.floor(37, 30) + 2, 'over the head of whoever stands on the stair');
  stand(w, 39, 30);
  hurtHung(w, { h, cut: true }, 9);
  const seen = run(w, 2.5);
  assert.ok(seen.some((e) => e.type === 'hung_land' && Math.abs(e.y - 14) < 0.1));
  assert.ok(
    seen.some((e) => e.type === 'prop_break'),
    'the marked crate breaks open',
  );
  assert.ok(!w.secretsFound.includes('ledge'));
  Object.assign(w.player, { x: 73, z: 61, y: 19, air: { vy: -2, g: 22, bx: 0, bz: 0, sx: 0, sz: 0, t: 0, low: 13 } });
  step(w, idle);
  assert.ok(!w.secretsFound.includes('ledge'), 'in the air');
  run(w, 2);
  assert.ok(w.secretsFound.includes('ledge') && Math.abs(w.player.y - 14) < 0.1);
});
test('both rooms lead nowhere but in', () => {
  for (const id of ['lamplit', 'watch']) {
    const s = of(id),
      own = new Set([...s.cells, s.panel].map((c) => c.join()));
    for (const [x, z] of s.cells)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(own.has([x + dx, z + dz].join()) || map.kind(x + dx, z + dz) === 'wall', `${id} ${x},${z}`); // prettier-ignore
  }
});
test('a hand lights a lamp one stands at, once', () => {
  const w = empty(),
    [x, , z] = map.hill.lamps[1];
  stand(w, Math.floor(x / 2), Math.floor(z / 2) + 1);
  assert.equal(useTarget(w).lamp, 1);
  run(w, 0.1, (i) => ({ use: i === 0 }));
  assert.ok(w.hill.lit[1] !== undefined);
  assert.notEqual(useTarget(w)?.lamp, 1);
});
test('three strokes, one crossed out for every lamp that burns; somebody walks behind the curtain until the third, and stays inside the window', () => {
  const s = of('watch'),
    d = strokeDoor(map, s, {}),
    v = new Watch(new THREE.Group(), map, { doorViews: new Map([[s.panel.join(','), d.moving]]) });
  assert.equal(v.crossed.length, 3);
  for (let n = 0; n <= 9; n++) {
    v.update(n, 3);
    assert.equal(v.crossed.filter((m) => m.visible).length, Math.min(3, n));
    assert.equal(v.who.visible, n < 3);
  }
  const x = [];
  for (let t = 0; t < 6; t += 0.05) {
    v.update(1, t);
    x.push(v.who.position.z);
  }
  assert.ok(Math.max(...x) - Math.min(...x) > 0.5, 'he walks');
  const mid = (Math.max(...x) + Math.min(...x)) / 2;
  assert.ok(Math.max(...x) + 0.24 <= mid + 0.6, 'and never through the frame');
});
test('a trigger that names a lamp the hill has not got is refused', () => {
  const bad = JSON.parse(fs.readFileSync('maps/C1E1M05.json', 'utf8'));
  bad.triggers.find((t) => t.when === 'burns:1').when = 'burns:12';
  assert.ok(validateMap(bad).errors.some((e) => e.includes('burns:12')));
});
