// THE LAW OF THE BELL (src/engine/podbell.js, pods.js, bells.js) on the level that has it, Marrow Quay: when it rings, the nearest pods open; what makes it
// ring; the toll every ten seconds and the glow; shooting a pod early; and the player's own body, kept for the next try.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { createWorld, step, drainEvents, damageEnemy, restartWorld, spawnEnemy } from '../src/engine/world.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { mapPods, podKey } from '../src/engine/pods.js';
import { LAW, KEPT, bodyOf, hangBody, litK, nearPods, nextPods, podsOf, reaches, ringBell, roomPods, shootPod } from '../src/engine/podbell.js';
import { doorwaysOf, roomAt } from '../src/engine/podroom.js';
import { seesPod } from '../src/engine/podsight.js';
import { cellSolid, hasLOS } from '../src/engine/simcore.js';
import { soundsForEvent } from '../src/audio/events.js';
import { DIFFICULTY, ENEMIES } from '../src/engine/defs.js';
import { BELL, bellSwing, lookUp } from '../src/render/quaybell.js';
import { podPose, TORN } from '../src/render/podview.js';
import { GameView } from '../src/render/view.js';
import { texProxy, stubRenderer } from './stubs.js';
import { shippedMap, shippedSrc } from './helpers.js';

const map = shippedMap('C1E1M01'),
  T = map.targets[0],
  S = map.cell;
const cmd = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });
function at(cx, cz, { gun = 'flare', difficulty = 'normal' } = {}) {
  const w = createWorld(map, { seed: 1, difficulty });
  Object.assign(w.player, {
    x: (cx + 0.5) * S,
    z: (cz + 0.5) * S,
    weapon: gun,
    weapons: ['flare', 'scattergun'],
    ammo: { ...w.player.ammo, flare: 30, shell: 30 },
    ads: 1,
  });
  return w;
}
function look(w, x, y, z) {
  const p = w.player;
  p.yaw = Math.atan2(-(x - p.x), -(z - p.z));
  p.pitch = Math.atan2(y - 1.6 - p.y, Math.hypot(x - p.x, z - p.z));
}
const calm = (w) => {
  for (const e of w.enemies) if (e.state !== 'dead') damageEnemy(w, e, 1e5, {});
};
/** run for some seconds with everyone who turns up killed at once (`peace`), the player alive */
function run(w, seconds, { fire = false, peace = false } = {}) {
  const ev = [];
  for (let i = 0; i < seconds * 60; i++) {
    w.player.hp = 100;
    step(w, cmd({ fire }));
    ev.push(...drainEvents(w));
    if (peace) calm(w);
  }
  return ev;
}
/** a bell that has rung its first */
const rung = () => ({ last: 0, rang: -99, rings: 1, tolls: 0, dark: null, lean: null });
const of = (ev, type) => ev.filter((e) => e.type === type),
  secs = (e) => e.tick / 60;
const pod = (w, cx, cz) => podsOf(w).find((q) => q.key === podKey(cx, cz));

test('the first ring is the lesson: two seconds in, one pod, in plain sight and far enough to be safe', () => {
  const w = createWorld(map, { seed: 1 }),
    ev = run(w, 5),
    rings = of(ev, 'bell_toll');
  assert.deepEqual([rings.length, rings[0].why, rings[0].pods], [1, 'arrive', 1]);
  const b = of(ev, 'pod_burst');
  assert.equal(b.length, 1);
  assert.ok(secs(b[0]) - secs(rings[0]) >= 1, 'a warning first');
  const d = Math.hypot(b[0].x - map.spawn.x, b[0].z - map.spawn.z);
  assert.ok(d > 15 && d < 32, d + ' m away');
  assert.ok(Math.abs(b[0].z - map.spawn.z) < 1, 'straight ahead');
});

test('a key or a new weapon always rings it, at once: a weapon opens the nearest three pods, a key those that wait for it, on the beat, none twice', () => {
  for (const [kind, cell] of [
    ['key_brass', [35, 9]],
    ['weapon_scattergun', [22, 6]],
  ]) {
    const w = at(...cell);
    if (kind.startsWith('weapon')) w.player.weapons = ['flare'];
    w.bell = rung();
    calm(w);
    const from = { x: w.player.x, z: w.player.z },
      off = (q) => Math.hypot(q.x - from.x, q.z - from.z),
      own = podsOf(w).filter((q) => q.waits === 'brass' && !q.guards), // (whoever guards the ferry opens when she comes near with it)
      near = (kind === 'key_brass' ? own.sort((a, b) => off(a) - off(b)) : nearPods(w).slice(0, 3)).map((q) => q.key),
      ev = run(w, 4, { peace: true }),
      ring = of(ev, 'bell_toll');
    assert.deepEqual([near.length, ring.length, ring[0].why], [3, 1, 'taken'], kind);
    const burst = of(ev, 'pod_burst');
    assert.deepEqual(
      burst.map((b) => podKey(b.x / S, b.z / S)),
      near,
      kind,
    );
    burst.forEach((b, i) => assert.ok(Math.abs(secs(b) - secs(ring[0]) - (LAW.tremble + i) * LAW.beat) < 0.04, 'on the beat'));
  }
});

test('nothing else rings it: not a fight, not ammunition, not a walk', () => {
  const w = at(20, 18);
  run(w, 4);
  assert.equal(of(run(w, 20, { fire: true }), 'bell_toll').length, 0); // the yard wakes and fights all through it
});

test('a shot at it rings it, at once and never twice in its rest; it only lets things out, it takes no harm', () => {
  const w = at(20, 18);
  run(w, LAW.rest + 1);
  look(w, T.x, T.y, T.z);
  const ev = run(w, 25, { fire: true }),
    rings = of(ev, 'bell_toll');
  assert.ok(of(ev, 'bell_clank').length > rings.length, 'most shots only clank');
  assert.ok(rings.length >= 2 && rings.every((r) => r.why === 'shot'));
  assert.equal(rings[0].tick, of(ev, 'bell_clank')[0].tick, 'the first one rings it');
  for (let i = 1; i < rings.length; i++) assert.ok(secs(rings[i]) - secs(rings[i - 1]) >= LAW.rest - 0.05);
  assert.ok(rings.every((r) => r.pods <= LAW.shot.normal));
});

test('the clock strikes every ten seconds; it leans back first; and with nothing left to open it is not heard, not seen, and does not stop counting', () => {
  // ("Or does the bell only ring if there are pods available? That works if that is the case": the owner, 2026-12-28)
  const w = createWorld(map, { seed: 3, difficulty: 'easy' });
  Object.assign(w.player, { x: 21 * S, z: 18 * S });
  const ev = run(w, 24, { peace: true }),
    tolls = of(ev, 'bell_beat')
      .filter((e) => e.n)
      .map(secs);
  assert.ok(tolls.length >= 2 && Math.abs(tolls[1] - tolls[0] - 10) < 0.05, tolls.join(' '));
  assert.equal(of(ev, 'bell_toll').length, 1, 'the only ring is the one of the arrival');
  // it draws back before a strike, and that is on the world for the view to draw
  const lean = at(20, 18);
  lean.bell = rung();
  lean.enemies = [];
  while (lean.time < LAW.toll - LAW.lead / 2) (step(lean, cmd()), (lean.bell.felt = lean.time), (lean.player.hp = 100));
  assert.ok(lean.bell.lean > 0 && lean.time - lean.bell.lean < LAW.lead);
  // nothing left to open: silence, and the bronze hangs still
  w.pods = Object.fromEntries(podsOf(w).map((q) => [q.key, { stir: 0, due: 0, open: 0, out: q.n }]));
  calm(w);
  run(w, 1);
  const n = w.bell.tolls,
    struck = w.targets[T.id].toll,
    quiet = run(w, 31);
  assert.equal(quiet.filter((e) => /^bell_(beat|toll)$/.test(e.type)).length, 0);
  assert.deepEqual([w.targets[T.id].toll, w.bell.lean], [struck, null]);
  assert.ok(w.bell.tolls >= n + 3, 'the clock goes on');
});

test('IT PUSHES: each toll opens the nearest pods in the room, three at once on every difficulty; each shakes and glows until it opens', () => {
  // (the owner, 2026-12-25: "it is too simple to just sit back and shoot them before they open, there's nothing pushing you")
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const w = at(20, 18, { difficulty });
    w.bell = rung();
    w.enemies = [];
    const order = [],
      dark = [];
    let next = null;
    // (2026-12-27: "right now it is too slow, I can just sit back and play duck hunt")
    for (let i = 0; i < 60 * 75; i++) {
      if (w.time >= w.bell.last + LAW.toll - 1.5 / 60) next = nextPods(w).map((q) => q.key);
      step(w, cmd());
      w.enemies = [];
      w.player.hp = 100;
      w.bell.felt = w.time; // (nobody wakes because he walks under one)
      for (const e of drainEvents(w)) {
        if (e.type === 'bell_beat') order.push({ tolls: e.n, pods: e.pods, next, stirred: [] });
        if (e.type === 'pod_stir') order.at(-1).stirred.push(podKey(e.x / S, e.z / S));
      }
      for (const q of podsOf(w)) {
        const s = w.pods?.[q.key];
        if (s && s.open === null && w.time > s.stir + 0.02 && !(litK(w, q) > 0)) dark.push(q.key);
        if (s && s.open === null) assert.ok(s.due - s.stir >= LAW.shakes[difficulty] * LAW.beat - 0.02, 'a warning first');
      }
    }
    assert.ok(order.length >= 2 && order.every((o) => o.pods > 0));
    for (const o of order) assert.deepEqual([o.stirred, o.pods], [o.next, o.next.length], difficulty);
    assert.equal(order[0].pods, 3, 'the nearest ones at once');
    assert.equal(roomPods(w, LAW.reach).length, 0, 'and it goes on until there is nobody left to come');
    assert.deepEqual(dark, [], 'whoever shoots at a shaking one always has the good shot');
    assert.ok(
      podsOf(w).every((q) => !q.waits || !w.pods[q.key]),
      'none of those behind the walls, which wait for a key',
    );
  }
});

test('ONLY THE ROOM YOU ARE IN: no toll opens a pod in another room, seen through a window or not, and none hangs shut before your eyes', () => {
  // (the owner, 2026-12-28: "PODS NEED TO OPEN to pressure the player, but only in the room they are in. PODS IN OTHER ROOMS should not open until you are in the room")
  let held = 0,
    other = 0;
  for (const id of ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E1M04', 'C1E1M05'])
    for (let x = 2; x < 78; x += 3)
      for (let z = 2; z < 70; z += 3) {
        const w = createWorld(shippedMap(id), { seed: 1, difficulty: 'easy' });
        if (x >= w.map.w || z >= w.map.h || w.map.kind(x, z) === 'wall' || cellSolid(w, x, z) || (w.map.floorAt && w.map.floorAt(x, z) === null)) continue;
        Object.assign(w.player, { x: (x + 0.5) * S, z: (z + 0.5) * S });
        w.enemies = [];
        const room = roomAt(w.map, x, z),
          home = (q) => q.home ?? [q.x, q.z],
          isIn = (q) => room[Math.floor(home(q)[1] / S) * w.map.w + Math.floor(home(q)[0] / S)] === 1,
          sees = (q) => Math.hypot(q.x - w.player.x, q.z - w.player.z) < LAW.view && hasLOS(w, w.player.x, w.player.z, q.x, q.z);
        for (let toll = 0; toll < 60; toll++) {
          const next = nextPods(w);
          if (!next.length) break;
          for (const q of next) {
            assert.ok(isIn(q) && !q.sealed, `${id} ${x},${z}: ${q.key}`);
            if (q.waits) held++;
            (w.pods ??= {})[q.key] = { stir: 0, due: 0, open: 0, out: q.n };
          }
        }
        const left = nearPods(w, Infinity, true);
        assert.deepEqual(
          left.filter((q) => isIn(q) && sees(q)).map((q) => q.key),
          [],
          `${id} ${x},${z}`,
        );
        other += left.filter((q) => !isIn(q) && sees(q)).length;
      }
  assert.ok(held > 50 && other > 5, `${held} that waited for a key came, ${other} seen through a window or a door stayed shut`);
});

test('the two places they stood in on 2026-12-28, in front of pods that let every toll go by: now these come', () => {
  for (const [id, x, z, done] of [
    ['C1E1M01', 41, 8, ['45,16']],
    ['C1E1M02', 32, 39, '20,45 24,46 25,42 25,39 28,39 30,31 28,29 28,43 31,47 37,47 33,32 41,46 41,31 44,39 44,43 45,36'.split(' ')],
  ]) {
    const w = createWorld(shippedMap(id), { seed: 1, difficulty: 'easy' });
    Object.assign(w.player, { x: (x + 0.5) * S, z: (z + 0.5) * S });
    w.pods = Object.fromEntries(podsOf(w).filter((q) => done.includes(q.key)).map((q) => [q.key, { stir: 0, due: 0, open: 0, out: q.n }])); // prettier-ignore
    const next = nextPods(w);
    assert.equal(next.length, 3, id);
    assert.ok(
      next.every((q) => q.waits === 'brass'),
      id,
    );
  }
});

test('whoever guards a door comes for a toll when nothing else in sight is left, whether you have the key for it or not', () => {
  const w = at(40, 23, { difficulty: 'easy' });
  w.pods = Object.fromEntries(podsOf(w).filter((q) => !q.guards).map((q) => [q.key, { stir: 0, due: 0, open: 0, out: q.n }])); // prettier-ignore
  const without = nextPods(w);
  assert.ok(without.length > 0 && without.every((q) => q.guards));
  w.player.keys.push('brass');
  assert.deepEqual(
    nextPods(w).map((q) => q.key),
    [without[0].key],
  ); // one at a time then: the others come as she walks up. (Until 2026-12-28 they all hung there in plain sight and let the bell strike)
});

test('what is a room: walls and doorways end it, a window is a wall, a row of pillars is not', () => {
  const m = map,
    cell = (r, x, z) => r[z * m.w + x];
  const yard = roomAt(m, 20, 18),
    north = roomAt(m, 38, 10),
    middle = roomAt(m, 38, 17);
  assert.ok(cell(yard, 16, 10) && cell(yard, 31, 24) && !cell(yard, 35, 17) && !cell(yard, 22, 5), 'the yard, not the ferry hall and not the shed');
  assert.ok(cell(north, 45, 9) && !cell(north, 40, 17) && cell(middle, 37, 25) && !cell(middle, 40, 10), 'the halls of the ferry house');
  assert.ok(cell(roomAt(m, 44, 13), 40, 10) && cell(roomAt(m, 44, 13), 40, 17), 'whoever stands in the gap is in both');
  const hall = createWorld(shippedMap('C1E1M04'), { seed: 1 }).map,
    r = roomAt(hall, 30, 20);
  assert.ok(r[14 * hall.w + 38] && r[30 * hall.w + 45], 'between the pillars and past them');
  assert.ok(doorwaysOf(m).some((v) => v));
});

test('a toll takes the pods in sight first, and never leaves a shut one hanging in plain sight for one round the corner', () => {
  // (the owner, 2026-12-28: "I felt like there were times it was going off and pods were not opening")
  let corner = 0,
    later = 0;
  for (const difficulty of ['easy', 'normal', 'hard'])
    for (const id of ['C1E1M01', 'C1E1M02'])
      for (let x = 4; x < 60; x += 3)
        for (let z = 4; z < 50; z += 3) {
          const w = createWorld(shippedMap(id), { seed: 1, difficulty });
          if (x >= w.map.w || z >= w.map.h || cellSolid(w, x, z)) continue;
          Object.assign(w.player, { x: (x + 0.5) * S, z: (z + 0.5) * S });
          w.enemies = [];
          const sees = (q) => seesPod(w, q), // (from her eye to the pod: podsight.js)
            room = roomPods(w, LAW.reach),
            next = nextPods(w);
          // (2026-12-29: one that is neither in sight nor near waits until she sees it, and so does the bell: `later`)
          const now = room.some(sees) || roomPods(w, LAW.unseen).length > 0;
          if (now) assert.ok(next.length > 0 && next.every((q) => !q.waits), 'the free ones before those that wait for a key');
          if (room.length && !now) later++;
          if (next.some((q) => !sees(q)))
            assert.ok(
              room.filter(sees).every((q) => next.includes(q)),
              id + ' ' + x + ',' + z,
            );
          if (room.length > next.length && !sees(room[0]) && sees(next[0])) corner++; // (the nearest on foot is round the corner: it used to be the one)
        }
  assert.ok(corner > 0 && later > 0, 'and it matters somewhere');
});

test('THE BELL YOU HEAR IS PODS OPENING: every pod that opens by itself has the bell with it, loud enough for a fight, and the bell never strikes for none', () => {
  // (the owner, 2026-12-28: "No bell making the ring to start the pods opening", "your bell seems very inconsistent")
  const loud = (e) =>
    Math.max(
      0,
      ...soundsForEvent(e)
        .filter((q) => q.id === 'great_toll')
        .map((q) => q.gain),
    );
  let alone = 0;
  for (const id of ['C1E1M01', 'C1E1M02'])
    for (const q of mapPods(shippedMap(id)).filter((o) => !o.sealed)) {
      const w = createWorld(shippedMap(id), { seed: 1, difficulty: 'easy' });
      w.bell = rung();
      Object.assign(w.player, { x: (q.home?.[0] ?? q.x) + 1, z: q.home?.[1] ?? q.z, keys: ['brass', 'iron', 'bell'] });
      const ev = [];
      for (let i = 0; i < 60 * 24; i++) {
        w.enemies = [];
        w.player.hp = 100;
        step(w, cmd());
        ev.push(...drainEvents(w));
      }
      const bells = ev.filter((e) => /^bell_(beat|toll)$/.test(e.type));
      for (const e of bells) assert.ok(e.pods > 0 && loud(e) >= 0.5, id + ' ' + q.key + ': a bell for ' + e.pods);
      // (the guards of a door come one after another: one strike for all of them)
      for (const e of of(ev, 'pod_stir'))
        assert.ok(
          bells.some((b) => b.tick <= e.tick && e.tick - b.tick < LAW.feels * 60),
          id + ' ' + q.key + ' stirs in silence',
        );
      alone += of(ev, 'bell_beat').filter((e) => !e.n).length;
      bells.slice(1).forEach((b, i) => assert.ok(secs(b) - secs(bells[i]) >= LAW.spare - 0.05, 'never two on top of each other'));
    }
  assert.ok(alone > 5, alone + ' woken by whoever walked under them');
  assert.deepEqual(soundsForEvent({ type: 'bell_beat', pods: 0 }), []);
});

test('ONLY THE ROOM YOU ARE IN, on all five levels: clock, key, guards, a neighbour of one you shot; and never through a door, locked or not', () => {
  // (the owner, 2026-12-28: "as long as there is a pod in the room with you, and only the pods in that room. I don't want pods behind locked doors opening")
  const seen = { toll: 0, key: 0, guard: 0, shot: 0, locked: 0 };
  for (const id of ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E1M04', 'C1E1M05']) {
    const m = shippedMap(id),
      s = m.cell,
      cell = (q) => [Math.floor((q.home?.[0] ?? q.x) / s), Math.floor((q.home?.[1] ?? q.z) / s)],
      prizes = m.entities.filter((e) => e.type === 'pickup' && /^(key|weapon)_/.test(e.kind)),
      all = prizes.filter((e) => e.kind.startsWith('key_')).map((e) => e.kind.slice(4));
    const go = (x, z, keys, why, act, secsLong = 0.4) => {
      const w = createWorld(m, { seed: 1, difficulty: 'easy' });
      w.enemies = [];
      w.bell = { ...rung(), last: -5 };
      Object.assign(w.player, { x, z, keys: [...keys] });
      const room = roomAt(w.map, Math.floor(x / s), Math.floor(z / s));
      act(w);
      for (let i = 0; i < 60 * secsLong; i++) {
        step(w, cmd());
        w.enemies = [];
        Object.assign(w.player, { x, z, hp: 100 });
      }
      for (const q of podsOf(w))
        if (w.pods?.[q.key]) {
          const [cx, cz] = cell(q);
          if (why === 'shot' && w.pods[q.key].shot) continue;
          assert.equal(room[cz * m.w + cx], 1, id + ' ' + why + ': from ' + (x / s).toFixed(1) + ',' + (z / s).toFixed(1) + ' opens ' + q.key);
          seen[why]++;
        }
    };
    for (let z = 1; z < m.h; z += 3)
      for (let x = 1; x < m.w; x += 3)
        if (['floor', 'outdoor'].includes(m.kind(x, z)))
          for (const keys of [[], all]) go((x + 0.5) * s, (z + 0.5) * s, keys, 'toll', (w) => Object.assign(w.bell, { last: -LAW.toll, lean: -LAW.lead }));
    for (const e of prizes) go(e.x, e.z, [], 'key', () => {}, 1);
    for (const q of podsOf(createWorld(m, { seed: 1 }))) {
      const w0 = createWorld(m, { seed: 1 });
      for (const [dx, dz] of [
        [3, 0],
        [-3, 0],
        [0, 3],
        [0, -3],
      ]) {
        const [cx, cz] = cell(q).map((v, i) => v + [dx, dz][i]);
        if (cx < 0 || cz < 0 || cx >= m.w || cz >= m.h || !['floor', 'outdoor', 'door'].includes(m.kind(cx, cz))) continue;
        const [x, z] = [(cx + 0.5) * s, (cz + 0.5) * s];
        if (q.guards) go(x, z, all, 'guard', () => {});
        if (hasLOS(w0, x, z, q.x, q.z))
          go(
            x,
            z,
            [],
            'shot',
            (w) =>
              shootPod(
                w,
                podsOf(w).find((o) => o.key === q.key),
                false,
              ),
            0.1,
          );
      }
    }
    // in front of every locked door, on both sides: nothing behind it stirs
    for (let z = 1; z < m.h - 1; z++)
      for (let x = 1; x < m.w - 1; x++)
        if (m.kind(x, z) === 'door')
          for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (['floor', 'outdoor'].includes(m.kind(x + dx, z + dz)))
              go((x + dx + 0.5) * s, (z + dz + 0.5) * s, [], 'locked', (w) => Object.assign(w.bell, { last: -LAW.toll, lean: -LAW.lead }));
  }
  for (const [why, n] of Object.entries(seen)) assert.ok(n > 5, why + ': only ' + n + ' looked at');
});

test('IT DOES NOT COUNT WHO IS ON YOU: a toll opens as many with twelve at your heels as with nobody, and none that is a long way off', () => {
  // (the owner, 2026-12-28: "If a person runs around and tries to train the mobs in order to get as many lined up as they can they should be able to")
  for (const difficulty of ['easy', 'normal', 'hard'])
    for (const many of [0, 4, 12]) {
      const w = at(20, 18, { difficulty });
      w.bell = rung();
      w.enemies = [];
      for (let i = 0; i < many; i++) spawnEnemy(w, 'tollbearer', w.player.x + 6, w.player.z + i * 0.5, 0).state = 'chase';
      for (const e of w.enemies) e.stunT = 99;
      const ev = [];
      while (!ev.some((e) => e.type === 'bell_beat')) (step(w, cmd()), ev.push(...drainEvents(w)), (w.player.hp = 100));
      assert.equal(ev.find((e) => e.type === 'bell_beat').pods, 3, `${many} awake on ${difficulty}`);
    }
  const big = createWorld(shippedMap('C1E1M03'), { seed: 1 }),
    near = nearPods(big, LAW.reach).length,
    all = nearPods(big).length;
  assert.ok(near > 0 && near < all, near + ' of ' + all + ' are near enough to come');
});

test('a toll makes the pods glow for about three seconds, each when the light has reached it; a ring does the same', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const w = at(20, 18, { difficulty });
    w.bell = { ...rung(), last: 50 };
    w.time = 50;
    const q = podsOf(w).find((x) => reaches(T, x.x, x.y, x.z) > 0.3),
      lag = reaches(T, q.x, q.y, q.z),
      k = (t) => ((w.time = 50 + lag + t), litK(w, q));
    assert.equal(k(-0.05), 0, 'not before the light is there');
    assert.ok(k(0.5) > 0.95 && k(LAW.glow[difficulty] / 2) > 0.95);
    assert.ok(k(LAW.glow[difficulty] + 0.01) === 0);
    assert.ok(LAW.glow[difficulty] >= 2 && LAW.glow[difficulty] < LAW.toll / 2, 'dark for most of the time');
  }
  assert.ok(LAW.glow.easy > LAW.glow.normal && LAW.glow.normal > LAW.glow.hard);
});

test('the light travels: the pod further from the bell is reached later', () => {
  const { start, speed } = LAW.ring;
  assert.ok(start > 0 && speed > 0);
  const w = at(20, 18);
  run(w, LAW.rest + 1, { peace: true });
  look(w, T.x, T.y, T.z);
  for (let i = 0; i < 300 && !of(drainEvents(w), 'bell_toll').length; i++) step(w, cmd({ fire: true }));
  const lit = Object.values(w.pods).filter((q) => q.stir > w.time);
  assert.ok(lit.length > 0, 'it stirs only when the light gets there');
  assert.ok(lit.every((q) => q.due > q.stir + 0.2));
});

test('walk right under a pod and it wakes, shaking first; not from across the room, and never one that waits for a key', () => {
  const q = podsOf(at(20, 18)).find((x) => !x.waits && x.look === 'husk'),
    stand = (dx, who = q) => {
      const w = at(20, 18);
      w.bell = { ...rung(), last: -LAW.spare };
      w.enemies = [];
      Object.assign(w.player, { x: who.x + dx, z: who.z });
      return of(run(w, 2.5), 'pod_burst')
        .filter((b) => b.x === who.x && b.z === who.z)
        .map(secs);
    };
  const near = stand(2.5);
  assert.equal(near.length, 1);
  assert.ok(near[0] >= LAW.tremble * LAW.beat - 0.05, 'a warning first');
  assert.equal(stand(LAW.feel + 2).length, 0);
  for (const own of podsOf(at(20, 18)).filter((x) => x.waits)) assert.equal(stand(1.5, own).length, 0, own.key);
});

test('a pod shot in the dark wakes the nearest one in sight of it, a lit one nobody: haste makes the crowd', () => {
  let woke = 0;
  for (const lit of [false, true])
    for (const q of mapPods(map).filter((x) => !x.waits)) {
      const w = at(q.x / S - 0.5, q.z / S - 0.5);
      w.enemies = [];
      w.bell = rung();
      shootPod(
        w,
        podsOf(w).find((x) => x.key === q.key),
        lit,
      );
      const stirred = Object.keys(w.pods).filter((k) => k !== q.key);
      assert.ok(stirred.length <= (lit ? 0 : LAW.wakes), q.key);
      for (const k of stirred) {
        const o = podsOf(w).find((x) => x.key === k);
        assert.ok(!o.waits && Math.hypot(o.x - q.x, o.z - q.z) < LAW.wake, k);
        assert.ok(w.pods[k].due - w.time >= LAW.tremble * LAW.beat - 1e-6, 'it shakes first');
      }
      woke += stirred.length;
    }
  assert.ok(woke >= 4, woke + ' pods of the level have such a neighbour');
});

test('what falls out of a pod right over you lands before you, not inside you; and whoever is inside a creature all the same can walk out of it', () => {
  // (2026-12-24, a robot on Hard: a Bellhand came down 0.4 m from it, and neither could move again: it was beaten to death on the spot)
  for (const id of ['C1E1M01', 'C1E1M02']) {
    const m = shippedMap(id);
    for (const q of mapPods(m).filter((x) => !x.strung && !x.kept))
      for (const yaw of [0, 2, 4]) {
        const w = createWorld(m, { seed: 1, difficulty: 'hard' });
        w.enemies = [];
        w.bell = rung();
        Object.assign(w.player, { x: q.x, z: q.z, yaw });
        w.player.y = m.floor(Math.floor(q.x / S), Math.floor(q.z / S));
        shootPod(
          w,
          podsOf(w).find((x) => x.key === q.key),
        );
        for (const e of w.enemies) {
          const d = Math.hypot(e.x - q.x, e.z - q.z);
          assert.ok(d > ENEMIES[e.kind].radius + 0.9, `${id} ${q.key}: ${d.toFixed(2)} m from your middle`);
        }
      }
  }
  for (const gap of [0, 0.2, 0.4])
    for (const move of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const w = at(25, 20);
      w.enemies = [];
      const p = w.player,
        [x, z] = [p.x, p.z];
      p.yaw = 0; // (looking along z, the creature to the right)
      spawnEnemy(w, 'bellhand', x + gap, z, 0).stunT = 9;
      for (let i = 0; i < 60; i++) step(w, cmd({ move }));
      if (gap && move[0] === 1) continue; // (straight through its middle: the one way that stays shut)
      assert.ok(Math.hypot(p.x - x, p.z - z) > 1, `${gap} m apart, walking ${move}`);
    }
});

test('walking under several wakes them one at a time, seconds apart', () => {
  const m = shippedMap('C1E1M02');
  let pairs = 0;
  const pods = mapPods(m).filter((x) => !x.waits),
    spots = pods.flatMap((a, i) => pods.slice(i + 1).map((b) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, apart: Math.hypot(a.x - b.x, a.z - b.z) })));
  for (const q of spots.filter((o) => o.apart < 2 * LAW.feel - 0.4 && m.kind(Math.floor(o.x / S), Math.floor(o.z / S)) === 'floor')) {
    const w = createWorld(m, { seed: 1, difficulty: 'easy' });
    w.enemies = [];
    w.bell = { ...rung(), last: -LAW.spare };
    const when = [];
    for (let i = 0; i < LAW.feels * 60 * 1.5; i++) {
      Object.assign(w.player, { x: q.x, z: q.z, hp: 100 });
      step(w, cmd());
      when.push(...of(drainEvents(w), 'pod_stir').map(secs));
    }
    assert.ok(when.length <= 2, when.length + ' at ' + q.x + ',' + q.z);
    if (when.length < 2) continue; // (a wall between)
    pairs++;
    assert.ok(when[1] - when[0] >= LAW.feels - 0.01, when[1] - when[0] + ' s apart');
  }
  assert.ok(pairs >= 1, 'there is such a place on the level');
});

test('whoever walks under a pod wakes it, in a fight as well', () => {
  const m = shippedMap('C1E1M02'),
    q = mapPods(m).find((x) => x.key === '25,42'); // over the way into the Long Room
  for (const many of [0, 6]) {
    const w = createWorld(m, { seed: 1, difficulty: 'hard' });
    w.bell = { ...rung(), last: -LAW.spare };
    w.enemies = w.enemies.slice(0, many);
    let stirred = 0;
    for (let i = 0; i < 60; i++) {
      Object.assign(w.player, { x: q.x, z: q.z, hp: 100 });
      w.enemies.forEach((e, k) => Object.assign(e, { state: 'chase', hp: 100, x: q.x + 6 + k, z: q.z }));
      step(w, cmd());
      stirred += of(drainEvents(w), 'pod_stir').length;
    }
    assert.equal(stirred, 1, many + ' coming');
  }
});

test('a cluster shot open: its creatures get out of each other and come for you (the owner, 18:51: "Mob stuck in the eggs")', () => {
  for (const q of mapPods(map).filter((x) => x.n > 1)) {
    const w = at(q.x / S - 0.5, q.z / S - 0.5);
    w.enemies = [];
    w.bell = rung();
    w.player.x = q.x - 5;
    shootPod(
      w,
      podsOf(w).find((x) => x.key === q.key),
    );
    const mine = new Set(w.enemies.map((e) => e.id)), // (a neighbour woken by the shot sends its own)
      far = new Map(); // (a Gaunt bites and hops back, so where it is at one moment says nothing: how far did it get?)
    for (let i = 0; i < 16; i++) {
      run(w, 0.25);
      for (const e of w.enemies) far.set(e.id, Math.max(far.get(e.id) ?? 0, Math.hypot(e.x - q.x, e.z - q.z)));
    }
    const out = w.enemies.filter((e) => mine.has(e.id));
    assert.equal(out.length, q.n);
    for (const e of out) assert.ok(far.get(e.id) > 2, q.key + ': it left the pod');
    assert.ok(Math.hypot(out[0].x - out[1].x, out[0].z - out[1].z) > 0.4, q.key + ': not in each other');
  }
});

test('a pod behind a shut door is not opened: nothing hatches where it cannot reach you', () => {
  const w = at(20, 18);
  assert.ok(nearPods(w).length > 3);
  for (const q of nearPods(w)) assert.ok(q.x < 33 * S && q.z > 8 * S, q.key);
});

test('every pod opens once, whatever is in it counts from the moment it is out, and the last kill ends the music', () => {
  const w = at(20, 18),
    before = w.stats.total.enemies;
  for (const q of podsOf(w)) {
    Object.assign(w.player, { x: q.x + 2, z: q.z + 0.3, cooldown: 0, switchT: 0 });
    look(w, q.x, q.y, q.z);
    (w.pods ??= {})[q.key] = { stir: w.time, due: w.time + 0.1, open: null, out: 0 };
    run(w, 1.4, { peace: true });
    assert.equal(w.pods[q.key].out, q.n, q.key);
  }
  assert.equal(
    w.stats.total.enemies - before,
    mapPods(map).reduce((n, q) => n + q.n, 0),
  );
  assert.equal(w.stats.kills, w.stats.total.enemies);
  run(w, 0.2);
  assert.equal(w.hushed, true);
});

test('every gun and the fists open a pod early, all of it at once: hurt and dazed while it glows, whole and coming while it does not', () => {
  for (const glows of [true, false])
    for (const gun of ['flare', 'scattergun', 'fists'])
      for (const cell of [
        [18, 21],
        [22, 24],
        [25, 20],
      ]) {
        const w = at(...cell, { gun }),
          q = pod(w, ...cell),
          far = gun === 'fists' ? 1.3 : 6,
          keep = () => (w.bell = { ...rung(), last: glows ? w.time - reaches(T, q.x, q.y, q.z) - 1 : w.time - LAW.toll / 2 });
        calm(w);
        w.player.z = q.z - far;
        let ev = [];
        for (let i = 0; i < 40 && !of(ev, 'pod_burst').length; i++) {
          keep();
          look(w, q.x, q.y, q.z);
          ev = ev.concat(run(w, 0.1, { fire: i % 6 < 3 }));
        }
        const id = gun + ' at the ' + q.look + (glows ? ', lit' : ', dark');
        assert.equal(of(ev, 'pod_burst').length, 1, id);
        const out = w.enemies.filter((e) => e.group === 'pods' && Math.hypot(e.x - q.x, e.z - q.z) < 3),
          full = (e) => ENEMIES[e.kind].hp * DIFFICULTY.normal.enemyHp;
        assert.equal(out.length, q.n, id);
        for (const e of out)
          if (glows) assert.ok(e.stunT > 0.8 && e.hp <= full(e) * LAW.hurt + 0.01 && e.hp > 0, id);
          else assert.ok(!(e.stunT > 0) && e.hp > full(e) * 0.99 && e.hunt, id);
        assert.ok(!nearPods(w).some((r) => r.key === q.key));
      }
});

test('a wall between you and a pod stops the shot', () => {
  const w = at(31, 25),
    q = pod(w, 36, 22);
  calm(w);
  look(w, q.x, q.y, q.z);
  run(w, 3, { fire: true });
  assert.equal(w.pods?.[q.key], undefined);
});

test('the kept: die, try again, and you hang near where you fell with the gun you held; it is one ordinary creature, and gives some ammunition back', () => {
  for (const [gun, kind] of [
    ['flare', 'bellhand'],
    ['scattergun', 'bellhand'],
    ['fists', 'tollbearer'],
  ]) {
    const w = at(24, 15, { gun });
    assert.equal(bodyOf(w), null, 'only the dead');
    w.player.hp = 0;
    step(w, cmd());
    const body = bodyOf(w),
      next = restartWorld(w);
    assert.ok(body && hangBody(next, body));
    const q = podsOf(next).at(-1);
    assert.equal(q.look, 'kept');
    assert.ok(Math.hypot(q.x - body.x, q.z - body.z) < 5, 'where you fell');
    assert.equal(podsOf(next).length, mapPods(map).length + 1);
    hangBody(next, body);
    assert.equal(podsOf(next).length, mapPods(map).length + 1, 'only ever one');
    // it hatches like any other
    calm(next);
    next.bell = rung();
    Object.assign(next.player, { x: q.x + 8, z: q.z });
    next.pods = { [q.key]: { stir: 0, due: 0, open: null, out: 0 } };
    const ev = run(next, 0.1),
      you = next.enemies.find((e) => e.kept);
    assert.equal(of(ev, 'kept_rise').length, 1);
    assert.deepEqual([you.kind, you.variant, you.kept.gun], [kind, 'kept', gun]);
    assert.ok(you.hp <= ENEMIES[kind].hp * 1.01, 'no tougher than the others');
    const n = next.pickups.length;
    damageEnemy(next, you, 1e5, {});
    const got = next.pickups.slice(n);
    assert.ok(got.length >= 1 && got.length <= 2);
    assert.equal(got[0].kind, { flare: 'ammo_flare', scattergun: 'ammo_shell', fists: 'health_small' }[gun]);
  }
});

test('your body with a shotgun fires three shots for one, each half as hard', () => {
  const w = at(24, 15, { gun: 'scattergun' });
  w.player.hp = 0;
  step(w, cmd());
  const n = restartWorld(w);
  hangBody(n, bodyOf(w));
  calm(n);
  const q = podsOf(n).at(-1);
  n.pods = { [q.key]: { stir: 0, due: 0, open: null, out: 0 } };
  Object.assign(n.player, { x: q.x, z: q.z + 9 });
  let most = 0;
  for (let i = 0; i < 400 && !most; i++) {
    run(n, 1 / 60);
    most = n.enemyShots.length;
  }
  assert.equal(most, KEPT.fan.length);
});

test('you are never hung in your own face: die on the first step, or by a checkpoint, and it is some way off; another level knows nothing of it', () => {
  const w = createWorld(map, { seed: 1 });
  w.player.hp = 0;
  step(w, cmd());
  const body = bodyOf(w),
    n = restartWorld(w);
  assert.ok(hangBody(n, body));
  assert.ok(Math.hypot(n.kept.x - n.player.x, n.kept.z - n.player.z) >= KEPT.fromStart * S - 0.01);
  const other = createWorld(shippedMap('C1E3M02'), { seed: 1 }); // (a level without a bell)
  assert.equal(hangBody(other, body), false);
  assert.equal('kept' in other, false);
  other.player.hp = 0;
  other.status = 'dead';
  assert.equal(bodyOf(other), null, 'no bell, no body');
});

test('a save in the middle of a ring, with a body hanging, loads and goes on exactly as it was; a broken one is refused', () => {
  const w = at(35, 9);
  hangBody(w, { mapId: 'C1E1M01', x: 80, z: 40, gun: 'flare', ammo: { flare: 9 } });
  run(w, 2.6);
  assert.ok(Object.keys(w.pods).length);
  const text = JSON.stringify(makeSave(w, 'mid-level')),
    l = loadWorld(parseSave(text).save, () => map);
  assert.equal(l.ok, true, l.detail);
  run(w, 5);
  run(l.world, 5);
  assert.deepEqual([l.world.pods, l.world.bell, l.world.kept, l.world.enemies.length], [w.pods, w.bell, w.kept, w.enemies.length]);
  // (one from before the ten-second toll has other fields in its bell: it loads, and the bell tolls)
  const old = JSON.parse(text);
  old.world.bell = { calm: 3, wait: 9, last: 1, rings: 2, fought: true, dark: null };
  const o = loadWorld(parseSave(JSON.stringify(old)).save, () => map);
  assert.equal(o.ok, true, o.detail);
  const struck = o.world.bell.tolls ?? 0;
  run(o.world, 11);
  assert.ok(o.world.bell.tolls > struck);
  for (const hurt of [
    (x) => (x.pods = { '1,1': { stir: 'a' } }),
    (x) => (x.bell.last = 'a'),
    (x) => (x.kept = { x: 1 }),
    (x) => (x.targets = { bell: { at: 'x' } }),
  ]) {
    const bad = JSON.parse(text);
    hurt(bad.world);
    const r = parseSave(JSON.stringify(bad));
    assert.equal(r.ok ? loadWorld(r.save, () => map).ok : false, false);
  }
});

test('the light dips while it rings and comes back to what it was', () => {
  const w = createWorld(map, { seed: 1 });
  run(w, LAW.arrive + 0.2);
  assert.ok(w.ambient < 0.6);
  run(w, LAW.darkFor + 0.2);
  assert.equal(w.ambient, map.atmosphere.ambient ?? 1);
});

test('a map may only say what makes sense; a map without a bell is what it always was', () => {
  const bad = (f) => {
    const src = shippedSrc('C1E1M01');
    f(src);
    return validateMap(src).ok;
  };
  assert.equal(
    bad(() => {}),
    true,
  );
  const first = (s) => s.entities.find((e) => e.hatch);
  assert.equal(
    bad((s) => (first(s).hatch = 'cantor')),
    false,
    'no boss in a pod',
  );
  assert.equal(
    bad((s) => (first(s).n = 9)),
    false,
  );
  assert.equal(
    bad((s) => (s.bell.first = [5, 16])),
    false,
  );
  assert.equal(
    bad((s) => delete s.bell),
    false,
    'a pod that nothing opens',
  );
  const plain = createWorld(shippedMap('C1E3M02'), { seed: 1 });
  for (let i = 0; i < 200; i++) step(plain, cmd());
  for (const k of ['bell', 'pods', 'kept', 'targets']) assert.equal(k in plain, false, k);
  assert.ok(new MapData(shippedSrc('C1E1M01')));
});

test('about a third of the level still walks about in the open, and no creature the level adds appears out of thin air', () => {
  const walk = map.counts('normal').enemies,
    inside = mapPods(map).reduce((n, q) => n + q.n, 0);
  assert.ok(walk / (walk + inside) > 0.25 && walk / (walk + inside) < 0.45, walk + ' and ' + inside);
  assert.ok(!map.triggers.some((t) => t.do.some((a) => a.spawn)));
});

test('the drawing: every pod is drawn, trembles, splits and dims; yours is hung too; the bell only swings', () => {
  const w = at(20, 18);
  hangBody(w, { mapId: 'C1E1M01', x: 50, z: 34, gun: 'scattergun', ammo: { shell: 9 } });
  const view = new GameView(stubRenderer(), texProxy(), map, w);
  view.setSize(640, 360, 640);
  view.setLook({ outline: true, paint: true, fov: 70, brightness: 1 });
  const draw = () => {
    view.beforeStep(w);
    step(w, cmd());
    view.handleEvents(drainEvents(w));
    view.render(w, 0, 1 / 60);
  };
  draw();
  const views = view.lvl.podViews;
  for (const q of podsOf(w)) assert.ok(views.has(q.key), q.key);
  const mine = podsOf(w).at(-1),
    v = views.get(mine.key);
  assert.ok(v.body.visible && !v.petals.length);
  w.pods = { ...w.pods, [mine.key]: { stir: w.time, due: w.time + 0.2, open: null, out: 0 } };
  // while the light is on a shut pod it burns from inside and stands in a shell of light
  const other = views.get(podsOf(w).find((q) => !w.pods[q.key] && !q.waits).key),
    dim = other.glow.color.clone();
  w.bell = { ...rung(), last: w.time - 2 };
  draw();
  const [halos] = view.lvl.podHalos.meshes;
  assert.ok(halos.visible && other.halo.k > 0.1 && other.glow.color.r > dim.r + 0.3);
  w.bell.last = w.time - 6;
  draw();
  assert.ok(!halos.visible && !other.halo.k);
  for (let i = 0; i < 40; i++) draw();
  assert.ok(!v.body.visible && v.petals.every((p) => p.visible && p.rotation.x < -0.2) && v.pool.visible);
  const you = w.enemies.find((e) => e.kept);
  assert.ok(view.enemyViews.get(you.id));
  damageEnemy(w, you, 1e5, { by: { weapon: 'scattergun', atk: 1 } });
  for (let i = 0; i < 40; i++) draw();
  view.dispose();
  assert.ok(podPose({ stir: 0, due: 1, open: 1, out: 1 }, 9).glow < 0.3 && podPose(undefined, 3).split === 0);
  assert.ok(podPose(TORN, 5).split > 0.95);
  assert.equal(T.y, BELL.centre);
  assert.equal(T.r, BELL.radius);
  assert.ok(Math.abs(bellSwing({ toll: 10, at: -9 }, 10.6)) > 0.2 && Math.abs(bellSwing({ toll: -9, at: 10 }, 10.05)) < 0.05);
  assert.ok(Math.abs(bellSwing({ toll: 10, at: -9, soft: true }, 10.6)) < 0.6 * Math.abs(bellSwing({ toll: 10, at: -9 }, 10.6)), 'a toll is half a ring');
  assert.equal(lookUp({ toll: 10, at: -9 }, 11), 1);
  assert.equal(lookUp({ toll: 10, at: -9, soft: true }, 11), 0);
  assert.equal(lookUp({ toll: 10, at: -9 }, 10 + BELL.look + 0.01), 0);
});

test('a level may have its bell open more pods on a difficulty, and only there', () => {
  const map = shippedMap('C1E1M02');
  map.bell = { ...map.bell, more: { normal: 1 } };
  const rung = (difficulty) => {
    const w = createWorld(map, { seed: 3, difficulty });
    Object.assign(w.player, { x: 34.5 * S, z: 34.5 * S }); // in the Long Room, among the pods
    assert.ok(nearPods(w).length > LAW.taken.hard);
    drainEvents(w);
    ringBell(w, 'taken');
    return drainEvents(w).find((e) => e.type === 'bell_toll').pods;
  };
  assert.deepEqual(['easy', 'normal', 'hard'].map(rung), [LAW.taken.easy, LAW.taken.normal + 1, LAW.taken.hard]);
});

test('a gun taken where nothing is left to open: no ring for nothing; it rings when you step into a room that has pods, and a save keeps what it owes', () => {
  // (the owner's run of 2026-12-28: the shotgun in the emptied shed rang the whole bell, and not one pod opened)
  const w = at(22, 6, { difficulty: 'easy' }),
    here = roomAt(w.map, 22, 6);
  w.bell = rung();
  w.enemies = [];
  w.pods = Object.fromEntries(podsOf(w).filter((q) => here[Math.floor(q.z / S) * w.map.w + Math.floor(q.x / S)]).map((q) => [q.key, { stir: 0, due: 0, open: 0, out: q.n }])); // prettier-ignore
  ringBell(w, 'taken', 'scattergun');
  assert.equal(of(run(w, 12), 'bell_toll').length, 0);
  const l = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => map);
  assert.equal(l.ok, true, l.detail);
  Object.assign(l.world.player, { x: 20.5 * S, z: 18.5 * S });
  const ev = run(l.world, 2.5),
    ring = of(ev, 'bell_toll');
  assert.equal(ring.length, 1);
  assert.ok(ring[0].pods > 0 && of(ev, 'pod_stir').length > 0);
  assert.equal(l.world.bell.owed, undefined);
});
