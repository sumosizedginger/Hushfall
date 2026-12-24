// THE LAW OF THE BELL (src/engine/podbell.js, pods.js, bells.js) on the level that has it, Marrow Quay: when it rings, the nearest pods open; what makes it
// ring; shooting a pod early; and the player's own body, kept for the next try.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { createWorld, step, drainEvents, damageEnemy, restartWorld } from '../src/engine/world.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { mapPods, podKey } from '../src/engine/pods.js';
import { LAW, KEPT, bodyOf, hangBody, nearPods, podsOf, ringBell, shootPod } from '../src/engine/podbell.js';
import { ENEMIES } from '../src/engine/defs.js';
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
    w.bell = { calm: 0, wait: -1, last: 0, rings: 1, fought: true, dark: null };
    calm(w);
    const from = { x: w.player.x, z: w.player.z },
      off = (q) => Math.hypot(q.x - from.x, q.z - from.z),
      own = podsOf(w).filter((q) => q.waits === 'brass'),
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

test('a ring nobody asked for leans back first, so it is seen and heard coming', () => {
  const w = createWorld(map, { seed: 3 });
  w.player.x = 21 * S;
  w.player.z = 18 * S;
  const ev = run(w, 200, { peace: true }),
    quiet = of(ev, 'bell_toll').filter((r) => r.why === 'quiet'),
    leans = of(ev, 'bell_lean');
  assert.ok(quiet.length >= 1 && leans.length === quiet.length);
  quiet.forEach((r, i) => assert.ok(Math.abs(secs(r) - secs(leans[i]) - LAW.lead) < 0.05));
  assert.ok(quiet.every((r) => r.pods <= LAW.calm.normal));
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

test('too long quiet and it rings, 8 to 14 s after, never sooner; only after the first fight; never with nothing to open', () => {
  const w = createWorld(map, { seed: 3 });
  w.player.x = 21 * S;
  w.player.z = 18 * S;
  const ev = run(w, 400, { peace: true }),
    rings = of(ev, 'bell_toll').slice(1);
  assert.ok(rings.length >= 2 && rings.every((r) => r.why === 'quiet' && r.pods > 0));
  const waits = [];
  for (const r of rings) {
    const last = Math.max(0, ...ev.filter((e) => e.tick < r.tick && (e.type === 'enemy_spawn' || e.type === 'enemy_died')).map(secs));
    waits.push(secs(r) - last);
    assert.ok(waits.at(-1) >= LAW.quiet[0] - 0.1 && waits.at(-1) <= LAW.quiet[1] + 0.2, waits.at(-1) + ' s');
  }
  assert.ok(new Set(waits.map((x) => x.toFixed(1))).size > 1, 'not on a clock you can count');
  assert.equal(nearPods(w).length, 0, 'the yard ran out of pods');
  assert.ok(secs(rings.at(-1)) < 300, 'and then the quiet stays quiet');
  const untouched = createWorld(map, { seed: 1 });
  untouched.bell = { calm: 0, wait: -1, last: 0, rings: 1, fought: false, dark: null };
  untouched.enemies = [];
  assert.equal(of(run(untouched, 60), 'bell_toll').length, 0, 'nobody is hurried before the first fight');
});

test('the last creature of a fight does not hold the bell, nor do those that lost you; two that see you do', () => {
  const rings = (n, lost) => {
    const w = at(20, 18);
    w.bell = { calm: 0, wait: -1, last: 0, rings: 1, fought: true, dark: null };
    w.enemies = w.enemies.filter((e) => e.kind === 'tollbearer').slice(0, n);
    const ev = [];
    for (let i = 0; i < 16 * 60; i++) {
      for (const e of w.enemies) Object.assign(e, { state: 'chase', hunt: true, x: 30 * S, z: 23 * S + e.id * 0.01, lost });
      w.player.hp = 100;
      step(w, cmd());
      ev.push(...drainEvents(w));
      if (of(ev, 'bell_toll').length) return true;
    }
    return false;
  };
  assert.equal(rings(1, 0), true);
  assert.equal(rings(2, 0), false);
});

test('it holds its breath while the gun lies close by, so that taking it always opens something', () => {
  const w = at(23, 7);
  w.player.weapons = ['flare'];
  w.enemies = [];
  w.bell = { calm: 0, wait: -1, last: 0, rings: 1, fought: true, dark: null };
  assert.equal(of(run(w, 30), 'bell_toll').length, 0);
  w.player.x = 22.5 * S;
  w.player.z = 6.5 * S;
  const ring = of(run(w, 1), 'bell_toll');
  assert.deepEqual([ring.length, ring[0].why, ring[0].pods], [1, 'taken', 3]);
});

test('a cluster shot open: its creatures get out of each other and come for you (the owner, 18:51: "Mob stuck in the eggs")', () => {
  for (const q of mapPods(map).filter((x) => x.n > 1)) {
    const w = at(q.x / S - 0.5, q.z / S - 0.5);
    w.enemies = [];
    w.bell = { calm: 0, wait: -1, last: 0, rings: 1, fought: true, dark: null };
    w.player.x = q.x - 5;
    shootPod(
      w,
      podsOf(w).find((x) => x.key === q.key),
    );
    run(w, 4);
    const out = w.enemies.filter((e) => e.group === 'pods');
    assert.equal(out.length, q.n);
    for (const e of out) assert.ok(Math.hypot(e.x - q.x, e.z - q.z) > 0.7, q.key + ': it left the pod');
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

test('every gun and the fists open a pod early: all of it falls out at once, hurt and dazed, and it does not open again when the bell rings', () => {
  for (const gun of ['flare', 'scattergun', 'fists'])
    for (const cell of [
      [18, 21],
      [22, 24],
      [25, 20],
    ]) {
      const w = at(...cell, { gun }),
        q = pod(w, ...cell),
        far = gun === 'fists' ? 1.3 : 6;
      calm(w);
      w.player.z = q.z - far;
      let ev = [];
      for (let i = 0; i < 40 && !of(ev, 'pod_burst').length; i++) {
        look(w, q.x, q.y, q.z);
        ev = ev.concat(run(w, 0.1, { fire: i % 6 < 3 }));
      }
      const id = gun + ' at the ' + q.look;
      assert.equal(of(ev, 'pod_burst').length, 1, id);
      const out = w.enemies.filter((e) => e.group === 'pods' && Math.hypot(e.x - q.x, e.z - q.z) < 3);
      assert.equal(out.length, q.n, id);
      for (const e of out) assert.ok(e.stunT > 0.8 && e.hp <= ENEMIES[e.kind].hp * LAW.hurt + 0.01 && e.hp > 0, id);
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
    next.bell = { calm: 0, wait: -1, last: 0, rings: 1, fought: true, dark: null };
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
  const other = createWorld(shippedMap('C1E1M03'), { seed: 1 });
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
  for (const hurt of [
    (x) => (x.pods = { '1,1': { stir: 'a' } }),
    (x) => (x.bell.calm = null),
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
  const plain = createWorld(shippedMap('C1E1M03'), { seed: 1 });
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
  assert.equal(lookUp({ toll: 10, at: -9 }, 11), 1);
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
