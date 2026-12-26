// THE TWO DOORS OF THE DROWNED CHANDLERY (2026-12-25): the cupboard whose seams are wax, which only fire opens, and the hatch behind the water that still falls at
// the bottom of the cistern. Each is opened by the one thing it shows, and by nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { hungOf, hurtHung } from '../src/engine/falls.js';
import { drainTime, pullPlug } from '../src/engine/plug.js';
import { cellarSounds } from '../src/audio/cellarsounds.js';
import { Pour, swingLeaves, waxDoors } from '../src/render/cellarrooms.js';

const map = loadMapFile('maps/C1E1M04.json'),
  of = (id) => map.secrets.find((s) => s.id === id),
  idle = { move: [0, 0], yaw: 0, pitch: 0 },
  empty = () => {
    const w = createWorld(map, { seed: 3, difficulty: 'easy' });
    w.enemies.length = 0;
    w.player.godMode = true;
    return w;
  },
  door = (w, id) => w.doors.find((d) => d.secretId === id),
  stand = (w, cx, cz, yaw = 0, pitch = 0) =>
    Object.assign(w.player, { x: (cx + 0.5) * 2, z: (cz + 0.5) * 2, y: map.floor(Math.floor(cx), Math.floor(cz)), yaw, pitch, vx: 0, vz: 0 }),
  arm = (w, weapon) =>
    Object.assign(w.player, { weapon, weapons: [weapon], cooldown: 0, switchT: 0, ammo: { flare: 9, shell: 40, rivet: 90, round: 90, bolt: 9, cell: 40 } }),
  run = (w, secs, cmd = idle) => {
    const out = [];
    for (let i = 0; i < secs * 60; i++) {
      step(w, { ...idle, ...(typeof cmd === 'function' ? cmd(i) : cmd) });
      out.push(...drainEvents(w));
    }
    return out;
  };

test('THE WAX: whatever is in your hand breaks it, and so does the hand', () => {
  for (const gun of ['scattergun', 'rivet', 'boathook', 'marlinspike', 'arc']) {
    const w = empty();
    stand(w, 6, 14.1);
    arm(w, gun);
    run(w, 5, (i) => ({ fire: i % 24 < 12 }));
    assert.equal(door(w, 'cupboard').target, 1, gun);
  }
  const w = empty();
  stand(w, 6, 14.1);
  run(w, 0.2, (i) => ({ use: i === 0 }));
  assert.equal(door(w, 'cupboard').target, 1, 'the hand');
});
test('a flare into it opens it, and so does the burning lamp that hangs over it; a lamp that falls elsewhere does not', () => {
  const w = empty();
  stand(w, 6, 17);
  arm(w, 'flare');
  const seen = run(w, 2, (i) => ({ fire: i > 5 && i < 9 }));
  assert.equal(door(w, 'cupboard').target, 1);
  assert.ok(seen.some((e) => e.type === 'door_open' && e.by === 'fire'));
  const lamps = hungOf(map).filter((h) => h.burn !== false && Math.abs(h.y - 8) < 7 && h.x < 30),
    over = lamps.find((h) => Math.hypot(h.x - 13, h.z - 29) < 0.6),
    other = lamps.find((h) => Math.hypot(h.x - 13, h.z - 29) > 5 && h.kind === over.kind);
  assert.ok(over && other);
  for (const [h, want] of [
    [over, 1],
    [other, 0],
  ]) {
    // prettier-ignore
    const v = empty();
    stand(v, 11, 24);
    hurtHung(v, { h, cut: true }, 9);
    run(v, 3);
    assert.equal(door(v, 'cupboard').target, want, h.key);
  }
});
test('its leaves swing in, away from you, and are still there to be seen', () => {
  const d = waxDoors(map, of('cupboard'), {}),
    far = () => {
      d.moving.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(d.moving);
    },
    z0 = far();
  swingLeaves(d.leaves, 1);
  const z1 = far();
  assert.ok(z1.min.z < z0.min.z - 0.5 && z1.max.z < z0.max.z + 0.2, 'into the cupboard');
});

test('THE HATCH THAT POURS: under water nobody sees it; dry, the water falls in front of it and a hand opens it', () => {
  const w = empty(),
    s = of('pour'),
    [cx, cz] = s.panel;
  assert.equal(Pour.runs(w), 0);
  assert.ok(map.floor(cx, cz) + 2 < map.tide.levels[0][1], 'it lies wholly under the black water');
  pullPlug(w);
  run(w, drainTime(map) + 1);
  assert.equal(Pour.runs(w), 1);
  stand(w, cx - 1, cz, -Math.PI / 2);
  const seen = run(w, 1.5, (i) => ({ use: i === 3 }));
  assert.equal(door(w, 'pour').target, 1);
  assert.ok(seen.some((e) => e.type === 'door_open'));
  stand(w, 75, 23);
  assert.ok(run(w, 0.2).some((e) => e.type === 'secret' && e.id === 'pour'));
});
test('and it leads nowhere but in: no way round the iron gate', () => {
  const cells = new Set(of('pour').cells.map((c) => c.join()));
  for (const c of of('pour').cells)
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // prettier-ignore
      const q = [c[0] + dx, c[1] + dz];
      assert.ok(cells.has(q.join()) || q.join() === of('pour').panel.join() || map.kind(...q) === 'wall', q.join());
    }
});
test('drawn and heard: every slug of water stays between the lip and the floor, and one hears it only when the cistern is empty', () => {
  const s = of('pour'),
    m4 = new THREE.Matrix4(),
    p = new THREE.Vector3();
  const view = new Pour(new THREE.Scene(), map, s, { impacts: { burst() {} }, rnd: () => 0.5 }),
    w = empty(),
    heard = () => {
      let n = 0;
      const A = { clock: 0, rand: () => 0.5, play: (id, o) => id === 'drain_run' && Math.hypot(o.pos[0] - 145, o.pos[1] - 45) < 1 && n++ };
      for (let i = 0; i < 10; i++) ((A.clock += 1), cellarSounds(A, w));
      return n;
    };
  stand(w, 69, 21);
  view.update(w, 1 / 60, 0);
  assert.ok(!view.m.visible && !heard());
  pullPlug(w);
  run(w, drainTime(map) + 2);
  assert.ok(heard() > 3);
  const q = new THREE.Quaternion(),
    k = new THREE.Vector3(),
    y0 = map.floor(...s.panel);
  for (let t = 0; t < 3; t += 0.13) {
    view.update(w, 1 / 60, t);
    assert.ok(view.m.visible);
    for (let i = 0; i < view.m.count; i++) {
      view.m.getMatrixAt(i, m4);
      m4.decompose(p, q, k);
      assert.ok(p.y - k.y / 2 > y0 - 0.01 && p.y + k.y / 2 < y0 + view.top + 0.01, `slug ${i} at ${p.y.toFixed(2)}`);
    }
  }
});
