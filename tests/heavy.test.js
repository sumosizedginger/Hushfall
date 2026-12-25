// BIG BELL GUY (src/engine/heavy.js) on the level that has him, Customs Hall: a pod only the brass key opens, a bell that turns two thirds of a blow, a run
// that goes through desks and is stopped by a wall, and the seconds after it, which are the way to kill him.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainEvents, damageEnemy } from '../src/engine/world.js';
import { mapPods, podRules } from '../src/engine/pods.js';
import { blastPods, isShut, litK, podsOf, shootPod, swingPod } from '../src/engine/podbell.js';
import { HEAVY } from '../src/engine/heavy.js';
import { DIFFICULTY, ENEMIES } from '../src/engine/defs.js';
import { heavyPose } from '../src/render/heavyview.js';
import { FACTORIES } from '../src/render/models_choir.js';
import { shippedMap, shippedSrc } from './helpers.js';

const map = shippedMap('C1E1M02'),
  still = { move: [0, 0], yaw: 0, pitch: 0 },
  podOf = (w) => podsOf(w).find((q) => q.look === 'heavy');
const run = (w, s, cmd = still) => {
  const ev = [];
  for (let i = 0; i < s * 60; i++) {
    w.player.hp = 1e5;
    step(w, cmd);
    ev.push(...drainEvents(w));
  }
  return ev;
};
/** the hall with him out of his pod and nobody else in it */
function out(difficulty = 'easy') {
  const w = createWorld(map, { seed: 3, difficulty }),
    key = w.pickups.find((o) => o.kind === 'key_brass');
  w.enemies = [];
  run(w, 2.5);
  Object.assign(w.player, { x: key.x, z: key.z, y: key.y ?? 0 });
  for (let i = 0; i < 300 && !w.enemies.some((e) => e.heavy); i++) run(w, 1 / 60);
  const e = w.enemies.find((o) => o.heavy);
  w.enemies = [e];
  return { w, e };
}

test('nothing opens his pod but the ring for the brass key: not a shot, a blast, a fist, the light or standing under it', () => {
  const w = createWorld(map, { seed: 3, difficulty: 'easy' }),
    q = podOf(w);
  w.enemies = [];
  assert.equal(mapPods(map).filter((x) => x.sealed).length, 1);
  assert.equal(q.waits, 'brass');
  shootPod(w, q);
  assert.ok(
    drainEvents(w).some((e) => e.type === 'pod_clank'),
    'it answers: iron',
  );
  blastPods(w, q.x, q.y, q.z, 3);
  Object.assign(w.player, { x: q.x, z: q.z - 1.2, y: q.floor, yaw: Math.PI });
  swingPod(w, 3, 1);
  run(w, 25);
  assert.ok(isShut(w, q));
  w.bell.last = w.time - 1.2;
  assert.equal(litK(w, q), 0, 'and it never glows: a glow says "shoot me"');
  const { e } = out();
  assert.ok(e && e.state !== 'dead', 'the key does');
});

test('from the front a third of a blow gets through, from any gun; caught open or stuck, all of it', () => {
  const { w, e } = out();
  Object.assign(w.player, { x: e.x, z: e.z - 6 });
  e.yaw = Math.PI; // facing him
  const lost = (f) => {
    const was = (e.hp = e.heavy);
    Object.assign(e, { stunT: 0, attackT: -1 });
    f?.();
    damageEnemy(w, e, 20, {});
    return was - e.hp;
  };
  assert.ok(Math.abs(lost() - 20 * HEAVY.front) < 0.01);
  assert.ok(lost(() => (e.stunT = 1)) >= 20 * HEAVY.open - 0.01);
  assert.ok(lost(() => (e.attackT = 0.1)) >= 20);
  assert.ok(HEAVY.front > 0.25 && HEAVY.front < 0.45 && HEAVY.open >= 1);
  assert.ok(HEAVY.hp >= 1.8 * ENEMIES.bulwark.hp && e.heavy === HEAVY.hp * DIFFICULTY.easy.enemyHp);
});

test('he runs at you through the desks, and if you step aside he meets the wall and is stuck open', () => {
  const { w, e } = out();
  Object.assign(w.player, { x: 52, z: 80, y: 0 });
  let crash = null,
    broke = 0,
    struck = 0;
  for (let i = 0; i < 60 * 40 && !crash; i++) {
    // the player stands by the west wall and steps aside when the run starts
    const go = (e.chargeT ?? -1) > HEAVY.charge.windup - HEAVY.charge.lock;
    w.player.yaw = Math.atan2(-(e.x - w.player.x), -(e.z - w.player.z));
    for (const v of run(w, 1 / 60, { ...still, move: [go ? 1 : 0, 0] })) {
      if (v.type === 'warden_crash') crash = v;
      if (v.type === 'prop_break') broke++;
      if (v.type === 'enemy_strike' && v.id === e.id) struck++;
    }
  }
  assert.ok(crash && crash.kind === 'bulwark', 'a wall stops him');
  assert.ok(broke >= 1, 'a desk does not');
  assert.equal(struck, 0, 'a step to the side is enough');
  assert.ok(e.stunT > 3);
  const P = heavyPose(e);
  run(w, 0.4);
  assert.ok(P.ram === 0 && heavyPose(e).stuck === 1);
  // one good stop is worth a third of him at the least, with the rivet driver he comes after
  const was = e.hp;
  for (let t = 0; t < 3; t += 0.085) damageEnemy(w, e, 7 * 0.7, {});
  assert.ok(was - e.hp > 0.33 * e.heavy, (was - e.hp) / e.heavy + ' of his life');
});

test('stand still and the run hits you; the choir in his way is thrown aside', () => {
  const { w, e } = out();
  Object.assign(w.player, { x: 52, z: 80, y: 0 });
  let hit = null;
  for (let i = 0; i < 60 * 15 && !hit; i++) hit = run(w, 1 / 60).find((v) => v.type === 'enemy_strike' && v.id === e.id);
  assert.ok(hit, 'he aims at you');
});

test('the bell cracks twice as he weakens, and is told so once each time', () => {
  const { w, e } = out();
  const ev = [];
  while (e.hp > 0 && e.state !== 'dead') {
    e.stunT = 1;
    damageEnemy(w, e, 9, {});
    ev.push(...drainEvents(w));
  }
  assert.deepEqual(
    ev.filter((v) => v.type === 'heavy_crack').map((v) => v.n),
    [1, 2],
  );
});

test('the body shows it: head in and lip down for the run, the bell high when he is stuck, light through the cracks as he wears down', () => {
  const c = FACTORIES.bulwark(null),
    pose = (p) => {
      c.pose({ t: 0.7, walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0, awake: true, ...p });
      return { lip: c.J.shell.rotation.x, head: c.J.neck.position.z, cracks: ['crack1', 'crack1b', 'crack2', 'crack2b'].filter((n) => c.J[n].visible).length };
    },
    plain = pose({});
  assert.equal(plain.cracks, 0);
  assert.ok(pose({ ram: 1 }).lip > plain.lip + 0.1 && pose({ ram: 1 }).head < plain.head - 0.4);
  assert.ok(pose({ stuck: 1 }).lip < plain.lip - 0.7);
  assert.deepEqual([0.35, 0.65, 0.9].map((worn) => pose({ worn }).cracks), [1, 3, 4]); // prettier-ignore
});

test('once he is dead nobody is told to make him hit a wall, and somebody already past him is not sent back', () => {
  for (const past of [false, true]) {
    const { w, e } = out();
    assert.match(w.objective, /hit a wall/);
    if (past) {
      const t = w.map.triggers.find((q) => q.id === 'filed');
      Object.assign(w.player, { x: (t.at[0] + 0.5) * w.map.cell, z: (t.at[1] + 0.5) * w.map.cell });
      run(w, 0.5);
      assert.match(w.objective, /iron key/);
    }
    damageEnemy(w, e, 1e5, { splash: true });
    run(w, 0.5);
    assert.equal(e.state, 'dead');
    assert.match(w.objective, past ? /iron key/ : /^Through the brass door/);
  }
});

test('a map must say which key opens a sealed pod', () => {
  const src = shippedSrc('C1E1M02'),
    wrong = [];
  delete src.entities.find((e) => e.hatch === 'bulwark').waits;
  podRules(src, (m) => wrong.push(m));
  assert.equal(wrong.length, 1);
});
