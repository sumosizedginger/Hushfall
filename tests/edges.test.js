// OVER THE EDGE (src/engine/tumble.js): on a map that says `edges: true` a body that is pushed off a height falls, and the landing hurts; nobody steps off by himself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Level } from '../tools/mapkit/builder.mjs';
import { compile } from '../tools/mapkit/compile.mjs';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, drainEvents, spawnEnemy, step } from '../src/engine/world.js';
import { ENEMIES, WEAPONS } from '../src/engine/defs.js';
import { EDGE, fallHurt } from '../src/engine/tumble.js';
import { mapPods } from '../src/engine/pods.js';
import { ringBell, shootPod } from '../src/engine/podbell.js';
import { analyseReach } from '../src/engine/reach.js';

const idle = { move: [0, 0], yaw: 0, pitch: 0 };
/** a terrace six metres up in the west (cells 2 to 11), the road below it in the east (12 to 23), a stair along the north from one to the other */
function hill(edges = true, entities = []) {
  const L = new Level(26, 14);
  L.room([2, 2, 23, 11], { floor: ':', wall: 'B' });
  L.height([2, 2, 11, 11], 12);
  L.stairs([11, 2, 22, 2], 'x', 12, 1);
  L.put(4, 6, '@');
  L.put(23, 11, '>');
  const { map, errors } = compile({
    id: 'T1',
    name: 'edges',
    version: 1,
    ceilingHeight: 4,
    par: { time: 60 },
    smash: true,
    edges,
    ...L.layers(),
    entities,
    ...(entities.length ? { bell: { first: [3, 10] } } : {}),
  });
  assert.deepEqual(errors, []);
  return parseMap(map);
}
const MAP = hill(),
  S = MAP.cell,
  EDGE_X = 12 * S; // the lip of the terrace
function world(map = MAP) {
  const w = createWorld(map, { seed: 3, difficulty: 'normal' });
  w.enemies.length = 0;
  w.player.hp = 1e6;
  return w;
}
const at = (w, kind, x, z, hp = 1000) => {
  const e = spawnEnemy(w, kind, x, z, 0);
  Object.assign(e, { state: 'chase', hp });
  return e;
};
/** the player stands `d` metres west of him with a melee weapon and strikes once */
function strike(w, e, kind, d = 1.3) {
  Object.assign(w.player, { x: e.x - d, z: e.z, y: 6, yaw: -Math.PI / 2, pitch: 0 });
  w.player.melee = kind;
  if (!w.player.meleeOwned?.includes(kind)) (w.player.meleeOwned ??= []).push(kind);
  w.player.weapon = kind;
  if (!w.player.weapons.includes(kind)) w.player.weapons.push(kind);
}
const run = (w, secs, cmd = idle, each = null) => {
  const seen = [];
  for (let i = 0; i < secs * 60; i++) {
    step(w, cmd);
    seen.push(...drainEvents(w));
    each?.(w);
  }
  return seen;
};

test('the map is what this file thinks it is', () => {
  assert.deepEqual([MAP.floor(11, 6), MAP.floor(12, 6), MAP.edges], [6, 0, true]);
  assert.ok(fallHurt(6, 45) > 45 * 1.5 && fallHurt(2, 45) < 24, 'six metres are the end of a Tollbearer on Hard, two are not the end of anybody');
  assert.ok(fallHurt(6, 480) > 480 * 0.3 && fallHurt(6, 480) < 480 * 0.6, 'the heavy one takes two or three falls');
});

test('the mallet sends a body over the lip; he falls for about as long as a stone does, and it hurts', () => {
  const w = world(),
    e = at(w, 'tollbearer', EDGE_X - 1, 13);
  e.stunT = 9;
  strike(w, e, 'mallet');
  let air = 0,
    top = 0;
  const seen = run(w, 2.2, { ...idle, fire: true }, () => {
    if (e.tum) air++;
    if (e.tum && e.y > 0.5 && e.y < 5.5) top++;
    w.player.cooldown = 99; // (one blow)
  });
  const fell = seen.find((s) => s.type === 'fell');
  assert.ok(fell, 'he went over');
  assert.equal(fell.h, 6);
  assert.ok(air / 60 > 0.55 && air / 60 < 0.95, `${air / 60} s in the air`);
  assert.ok(top > 15, 'and he is seen on the way down');
  assert.ok(Math.abs(e.y) < 1e-6 && e.x > EDGE_X, 'he lies below');
  const blow = WEAPONS.mallet.swing.damage;
  assert.ok(Math.abs(1000 - blow - e.hp - fallHurt(6, ENEMIES.tollbearer.hp)) < 1, `it cost him ${1000 - blow - e.hp}`);
});

test('without `edges` the same blow does what it always did', () => {
  const w = world(hill(false)),
    e = at(w, 'tollbearer', EDGE_X - 0.6, 13);
  e.stunT = 9;
  strike(w, e, 'mallet');
  const seen = run(w, 1.5, { ...idle, fire: true }, () => (w.player.cooldown = 99));
  assert.ok(!seen.some((s) => s.type === 'fell') && e.hp === 1000 - WEAPONS.mallet.swing.damage && !e.tum && !e.shv, JSON.stringify([e.hp, e.y]));
});

test('a body killed by the blow goes over as well, and a Sexton above cannot reach him there', () => {
  const w = world(),
    e = at(w, 'tollbearer', EDGE_X - 1, 13, 5),
    s = at(w, 'sexton', EDGE_X - 5, 15);
  s.stunT = 1.5;
  e.stunT = 9;
  strike(w, e, 'mallet');
  run(w, 5, { ...idle, fire: true }, () => (w.player.cooldown = 99));
  assert.equal(e.state, 'dead');
  assert.ok(e.x > EDGE_X && e.y < 0.01, 'he lies below');
  assert.ok(!(e.revived > 0));
  // the same, but he falls where he stood: the Sexton has him up again
  const v = world(),
    f = at(v, 'tollbearer', EDGE_X - 5, 11, 5),
    t = at(v, 'sexton', EDGE_X - 5, 15);
  t.stunT = 1.5;
  f.stunT = 9;
  strike(v, f, 'boathook');
  run(v, 6, { ...idle, fire: true }, () => (v.player.cooldown = 99));
  assert.ok(f.revived > 0, 'or this test sees nothing');
});

test('nobody is left hanging over the lip: a push that ends with his middle in the air carries on until he is clear', () => {
  let over = 0;
  for (let d = 0.2; d < 3; d += 0.2) {
    const w = world(),
      e = at(w, 'tollbearer', EDGE_X - d, 13, 5);
    e.stunT = 9;
    strike(w, e, 'mallet');
    run(w, 3, { ...idle, fire: true }, () => (w.player.cooldown = 99));
    assert.ok(e.y < 0.01 || e.x <= EDGE_X, `from ${d.toFixed(1)} m he hangs at ${e.x.toFixed(2)}, ${e.y} up`);
    if (e.y < 0.01) over++;
  }
  assert.ok(over >= 8 && over < 15, `${over} of 15 went over: from close by yes, from three metres no`);
});

test('nobody steps off by himself: with the player down on the road they come by the stair, and nobody is hurt', () => {
  for (const kind of ['tollbearer', 'gaunt', 'bellhand']) {
    const w = world(),
      e = at(w, kind, EDGE_X - 3, 15, 500);
    Object.assign(w.player, { x: EDGE_X + 6, z: 17, y: 0 });
    let least = 1e9;
    const seen = run(w, 30, idle, () => (least = Math.min(least, Math.hypot(e.x - w.player.x, e.z - w.player.z))));
    assert.ok(!seen.some((s) => s.type === 'fell'), kind + ' jumped');
    assert.equal(e.hp, 500, kind);
    if (kind !== 'bellhand') assert.ok(least < 2.2 && e.y < 0.1, `${kind} came no nearer than ${least.toFixed(1)}`);
  }
});

test('Big Bell Guy runs where you stood: over the lip, and whoever is under him pays', () => {
  const w = world(),
    e = at(w, 'bulwark', EDGE_X - 9, 13),
    below = at(w, 'tollbearer', EDGE_X + 3.2, 13, 45);
  below.stunT = 99;
  e.heavy = e.hp = 480;
  e.chargeC = {
    ...ENEMIES.bulwark.charge,
    ram: 90,
    windup: 0.1,
    lock: 0,
    turn: 9,
    speed: 10.5,
    duration: 2.4,
    stun: 3,
    cooldown: 9,
    min: 1,
    max: 30,
    damage: 1,
    knock: 0,
  };
  Object.assign(e, { yaw: Math.PI / 2, chargeT: 0.11 });
  Object.assign(w.player, { x: EDGE_X - 3, z: 20, y: 6 });
  const seen = run(w, 4),
    fell = seen.find((s) => s.type === 'fell');
  assert.ok(fell && fell.kind === 'bulwark' && fell.h === 6, JSON.stringify(fell));
  assert.ok(Math.abs(480 - e.hp - fallHurt(6, 480)) < 1, `${480 - e.hp}`);
  assert.ok(below.state === 'dead' || Math.hypot(below.x - fell.x, below.z - fell.z) > EDGE.under.r + 0.5, 'he lands ' + fell.x);
});

test('a fall survives being saved in the middle of it', () => {
  const w = world(),
    e = at(w, 'tollbearer', EDGE_X - 1, 13);
  e.stunT = 9;
  strike(w, e, 'mallet');
  for (let i = 0; i < 120 && !(e.tum && e.y < 4); i++) {
    step(w, { ...idle, fire: true });
    w.player.cooldown = 99;
  }
  assert.ok(e.tum && e.y < 4);
  const again = JSON.parse(JSON.stringify(e));
  assert.deepEqual(again.tum, e.tum);
});

// ---- three ways a creature stood still for ever (2026-12-25, found by the law of the safe spots on Lamplighter Hill) ----
test('you stand at the lip and look down at them: they come up by the stair, and do not wait under the wall in a half circle', () => {
  const w = world(),
    all = [13.5, 14.5, 15.5].map((x, i) => at(w, 'tollbearer', x * S, (6 + i) * S));
  Object.assign(w.player, { x: 11.6 * S, z: 7 * S, y: 6 });
  run(w, 32);
  for (const e of all)
    assert.ok(Math.hypot(e.x - w.player.x, e.z - w.player.z) + Math.abs(e.y - w.player.y) < 4, `he is at ${(e.x / S).toFixed(1)}, ${(e.z / S).toFixed(1)}`);
});
test('one who steps off the side of a stair gets down: its next step does not lift him back up for ever', () => {
  const w = world(),
    e = at(w, 'tollbearer', 21.5 * S, 2.5 * S);
  assert.ok(e.y >= 0.9 && e.y <= EDGE.min, `a metre up the stair (${e.y})`);
  Object.assign(w.player, { x: 17.5 * S, z: 3.5 * S, y: 0 });
  run(w, 9);
  assert.ok(Math.hypot(e.x - w.player.x, e.z - w.player.z) < 2, `he is at ${(e.x / S).toFixed(1)}, ${(e.z / S).toFixed(1)}`);
});
test('a Bellhand two and a half metres from you is too near to toll and too far to strike: it steps in', () => {
  const w = world();
  Object.assign(w.player, { x: 5 * S, z: 6 * S, y: 6 });
  at(w, 'bellhand', 5 * S + 2.6, 6 * S);
  assert.ok(
    run(w, 5).some((e) => e.type === 'hurt'),
    'five seconds beside it are not free',
  );
});

// ---- pods hung out over the drop ----
const pod = (at_, o = {}) => ({ type: 'prop', kind: 'pod', at: at_, hatch: 'tollbearer', out: 'e', stalk: 'w', ...o }),
  HUNG = hill(true, [pod([3, 10], { hatch: 'gaunt', out: undefined, stalk: undefined }), pod([11, 7]), pod([11, 9], { n: 2 })]),
  hung = () => mapPods(HUNG).filter((q) => q.out);
test('a pod with `out` hangs over the road and stands on the terrace; it needs a drop, and a map where a fall hurts', () => {
  const [q] = hung();
  assert.ok(q.x > EDGE_X && q.home[0] < EDGE_X, 'over the lip; its root is not');
  assert.equal(q.under, 0, 'what lies beneath it is the road');
});
test('shot early, whoever is inside falls and bursts on the stones', () => {
  const w = world(HUNG),
    q = hung()[1];
  Object.assign(w.player, { x: 16 * S, z: 9 * S, y: 0 });
  run(w, 0.2);
  for (let i = 0; i < 60 && w.pods?.[q.key]?.open == null; i++) shootPod(w, q, 20);
  const seen = run(w, 4),
    falls = seen.filter((e) => e.type === 'fell');
  assert.equal(falls.length, 2, 'both of them');
  assert.ok(falls.every((e) => e.killed && e.h > 5));
  assert.equal(w.enemies.filter((e) => e.kind === 'tollbearer' && e.state !== 'dead').length, 0);
});
test('left for the bell, they climb out at the top, on their own feet, and come by the stair', () => {
  const w = world(HUNG),
    q = hung()[0];
  Object.assign(w.player, { x: 16 * S, z: 9 * S, y: 0 });
  run(w, 3);
  ringBell(w, 'shot');
  const seen = run(w, 5);
  assert.ok(w.pods[q.key]?.open != null, 'it has opened');
  assert.equal(seen.filter((e) => e.type === 'fell').length, 0, 'nobody falls');
  assert.ok(w.enemies.length >= 1 && w.enemies.every((e) => e.y > 4 || e.x > EDGE_X), 'they stand on the terrace');
});

test('a gunner may stand on a roof nobody can climb if its rim is over ground you walk; loot may not, nor a gunner where no edge is ours', () => {
  const L = (edges, walled) => {
    const l = new Level(26, 14);
    l.room([2, 2, 23, 11], { floor: ':', wall: 'B' });
    if (walled) l.rect([13, 5, 17, 9], 'B');
    l.rect([14, 6, 16, 8], ':');
    l.height([14, 6, 16, 8], 6);
    l.put(4, 6, '@');
    l.put(23, 11, '>');
    const entities = [
      { type: 'enemy', kind: 'bellhand', at: [15, 7] },
      { type: 'pickup', kind: 'health_large', at: [14, 7] },
    ];
    const { map, errors } = compile({ id: 'T2', name: 'roof', version: 1, ceilingHeight: 4, par: { time: 60 }, edges, ...l.layers(), entities });
    assert.deepEqual(errors, []);
    return analyseReach(parseMap(map)).unreachable.map((e) => e.kind);
  };
  assert.deepEqual(L(true, false), ['health_large']);
  assert.deepEqual(L(false, false), ['bellhand', 'health_large']);
  assert.deepEqual(L(true, true), ['bellhand', 'health_large']);
});
