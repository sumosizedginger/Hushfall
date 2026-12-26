// EVERY CRACKED WALL COMES DOWN, whatever you shoot it with (the owner, 2026-12-25, level 4: "originally shot this wall with the flare gun, it didn't drop"). The shop up there
// stands on the eighth metre, the game took everything above the seventh for open sky, and a flare fired in that room went through its walls and out over the town.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { floorAt } from '../src/engine/terrain.js';
import { overRoofs } from '../src/engine/bells.js';
import path from 'node:path';
import { ROOT, shippedMap } from './helpers.js';

const MAPS = fs
    .readdirSync(path.join(ROOT, 'maps'))
    .filter((f) => /^C\d/.test(f) && f.endsWith('.json'))
    .map((f) => shippedMap(f.replace('.json', '')))
    .filter((m) => m.smash),
  SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], // prettier-ignore
  cmd = (fire) => ({ move: [0, 0], yaw: 0, pitch: 0, fire, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false }),
  gunner = (m, x, z, yaw, pitch, gun) => {
    const w = createWorld(m, { seed: 3, difficulty: 'easy' });
    w.enemies = [];
    Object.assign(w.player, { x, z, yaw, pitch, weapons: ['flare', 'scattergun', 'rivet'], weapon: gun });
    Object.assign(w.player.ammo, { flare: 20, shell: 20, rivet: 50 });
    w.player.y = floorAt(w, x, z);
    return w;
  };

test('every cracked wall of every rebuilt level opens to a flare, a scattergun and a rivet gun, near and far; one that waits for one thing opens to that and to nothing else, unless a hand may open it too', () => {
  let walls = 0,
    waits = 0;
  for (const m of MAPS)
    for (const s of m.secrets.filter((q) => q.open === 'shoot')) {
      const inside = new Set(s.cells.map((c) => c.join())),
        [cx, cz] = s.panel,
        S = m.cell,
        side = SIDES.find(([a, b]) => ['floor', 'outdoor'].includes(m.kind(cx + a, cz + b)) && !inside.has([cx + a, cz + b].join()));
      assert.ok(side, `${m.id} ${s.id}: nobody can stand before it`);
      s.by && !s.hand ? waits++ : walls++;
      for (const gun of ['flare', 'scattergun', 'rivet'])
        for (const [far, pitch] of [
          [2.5, 0],
          [4, 0.12],
          [4, -0.1],
        ]) {
          // prettier-ignore
          const w = gunner(m, (cx + 0.5) * S + side[0] * far, (cz + 0.5) * S + side[1] * far, Math.atan2(side[0], side[1]), pitch, gun),
            door = w.doors.find((d) => d.cx === cx && d.cz === cz);
          for (let i = 0; i < 90 && !door.target; i++) (step(w, cmd(i > 5 && i < 12)), drainEvents(w));
          // (what a hand opens, any gun opens: the owner, 2026-12-26, "findable by me fairly easily")
          assert.equal(door.target, !s.by || s.hand || (s.by === 'fire' && gun === 'flare') ? 1 : 0, `${m.id} ${s.id}: ${gun} from ${far} m, pitch ${pitch}`);
        }
    }
  assert.ok(walls >= 4 && waits >= 1, `${walls} walls, ${waits} that wait`);
});

test('a room keeps its walls however high up the hill it is; out in the open a shot still flies over the roofs to the bell', () => {
  let high = 0;
  for (const m of MAPS.filter((q) => q.targets.length)) {
    const S = m.cell,
      hill = m.targets[0].hill,
      sky = 7;
    for (let cz = 0; cz < m.h; cz++)
      for (let cx = 0; cx < m.w; cx++) {
        if (m.kind(cx, cz) !== 'floor' || (!hill && m.ceilingAt(cx, cz) <= sky)) continue;
        high++;
        const at = { x: (cx + 0.5) * S, y: Math.max(hill ? 0 : sky, m.floor(cx, cz)) + 0.2, z: (cz + 0.5) * S };
        assert.equal(overRoofs(m, at, at), at.y > m.ceilingAt(cx, cz), `${m.id} ${cx},${cz}`);
      }
    for (let cz = 0; cz < m.h; cz++)
      for (let cx = 0; cx < m.w; cx++)
        if (m.kind(cx, cz) === 'outdoor')
          for (const [x, z] of [[cx, cz], ...SIDES.map(([a, b]) => [cx + a, cz + b])]) {
            // straight up, and out over whatever stands beside it, when it is no higher than a house
            const from = { x: (cx + 0.5) * S, y: Math.max(sky, hill ? m.floor(cx, cz) + m.ceiling : 0) + 0.9, z: (cz + 0.5) * S };
            if (hill && m.kind(x, z) !== 'outdoor') continue;
            if (hill && m.floor(x, z) > m.floor(cx, cz)) continue;
            assert.equal(overRoofs(m, { x: (x + 0.5) * S, y: from.y + 0.1, z: (z + 0.5) * S }, from), true, `${m.id} ${cx},${cz}`);
          }
  }
  assert.ok(high > 100, `${high} cells of such rooms`);
});

test('with the muzzle in a wall one is not over the roofs, but what flew there over the roofs still is', () => {
  let n = 0;
  for (const m of MAPS.filter((q) => q.targets.length && !q.targets[0].hill)) {
    const y = 8;
    for (let cz = 0; cz < m.h; cz++)
      for (let cx = 0; cx < m.w; cx++) {
        if (m.kind(cx, cz) !== 'wall') continue;
        const at = { x: (cx + 0.5) * m.cell, y, z: (cz + 0.5) * m.cell };
        assert.equal(overRoofs(m, at, at), false);
        assert.equal(overRoofs(m, at, at, true), true);
        n++;
      }
  }
  assert.ok(n > 1000);
});

test('from a room high up the hill nobody hits the bell through its wall; from the street they do', () => {
  let rooms = 0,
    streets = 0;
  for (const m of MAPS.filter((q) => q.targets[0]?.hill)) {
    const S = m.cell,
      [T] = m.targets;
    for (let cz = 1; cz < m.h; cz += 3)
      for (let cx = 1; cx < m.w; cx += 3) {
        const kind = m.kind(cx, cz);
        if (kind !== 'floor' && kind !== 'outdoor') continue;
        const [x, z, y] = [(cx + 0.5) * S, (cz + 0.5) * S, m.floor(cx, cz) + 1.6],
          flat = Math.hypot(T.x - x, T.z - z),
          w = gunner(m, x, z, Math.atan2(x - T.x, z - T.z), Math.atan2(T.y - y, flat), 'rivet');
        // does a wall, a floor or a ceiling stand in the way, looked at with nothing but the plan?
        let wall = false;
        for (let s = 0.3; s < flat && !wall; s += 0.1) {
          const [ax, az, ay] = [x + ((T.x - x) * s) / flat, z + ((T.z - z) * s) / flat, y + ((T.y - y) * s) / flat],
            c = [Math.floor(ax / S), Math.floor(az / S)];
          if (ay > m.floor(cx, cz) + 40 || m.kind(...c) === 'outdoor') break;
          wall = m.kind(...c) === 'wall' && !m.panes?.has(c[1] * m.w + c[0]);
        }
        if (kind === 'floor' && !wall) continue;
        let clank = false;
        for (let i = 0; i < 30; i++) (step(w, cmd(i > 12)), (clank ||= drainEvents(w).some((e) => e.type === 'bell_clank')));
        if (kind === 'floor') {
          rooms++;
          assert.ok(!clank, `${m.id}: through the wall of a room at ${cx},${cz}`);
        } else if (clank) streets++;
      }
  }
  assert.ok(rooms > 5 && streets > 1, `${rooms} rooms, ${streets} places in the open`);
});
