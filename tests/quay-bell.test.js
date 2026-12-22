// Marrow Quay, the one where you shoot the bell off the tower (src/engine/bells.js, src/render/quaybell.js): what the level promises.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { createWorld, step, drainEvents, damageEnemy } from '../src/engine/world.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { WEAPONS } from '../src/engine/defs.js';
import { bellPose, lookUp, BELL } from '../src/render/quaybell.js';
import { runRoute, loadRouteFile } from '../src/engine/harness.js';
import { shippedMap, shippedSrc } from './helpers.js';

const map = shippedMap('C1E1M01'),
  T = map.targets[0];
const cmd = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });
/** a world with the player at a cell of the yard, looking at the bell */
function at(cx, cz, { key = false, gun = 'flare', ammo = { flare: 30, shell: 30 }, m = map } = {}) {
  const w = createWorld(m, { seed: 1 }),
    p = w.player;
  Object.assign(p, { x: (cx + 0.5) * 2, z: (cz + 0.5) * 2, weapon: gun, weapons: ['flare', 'scattergun'], ammo: { ...p.ammo, ...ammo }, hp: 100, ads: 1 });
  if (key) p.keys.push('brass');
  aim(w);
  return w;
}
function aim(w) {
  const p = w.player,
    d = Math.hypot(T.x - p.x, T.z - p.z),
    dy = T.y - 1.6 - p.y;
  p.yaw = Math.atan2(-(T.x - p.x), -(T.z - p.z));
  p.pitch = Math.atan2(dy, d);
}
const calm = (w) => {
  for (const e of w.enemies) if (e.state !== 'dead') damageEnemy(w, e, 1e5, {});
};
function run(w, seconds, fire = false) {
  const ev = [];
  for (let i = 0; i < seconds * 60; i++) {
    w.player.hp = 100;
    aim(w);
    step(w, cmd({ fire }));
    ev.push(...drainEvents(w));
  }
  return ev;
}
const n = (ev, type) => ev.filter((e) => e.type === type).length;

test('both guns of the level bring the bell down from the yard, in the number of shots the map says, past the shotgun range', () => {
  for (const gun of ['flare', 'scattergun']) {
    const w = at(20, 18, { gun });
    calm(w);
    assert.ok(Math.hypot(T.x - w.player.x, T.z - w.player.z) > WEAPONS.scattergun.range, 'further than a shotgun carries');
    const ev = run(w, 9, true);
    assert.equal(w.targets.bell.hits, T.hits, gun);
    assert.equal(n(ev, 'bell_crack'), T.hits - 1, gun);
    assert.equal(n(ev, 'bell_down'), 1, gun);
  }
});

test('it can be shot from the first minute: the first hit cracks it and wakes the yard, and nobody has to be told why', () => {
  const w = at(17, 20);
  assert.ok(w.enemies.some((e) => e.group === 'yard' && e.state === 'idle'));
  for (let i = 0; i < 12 && w.targets.bell.hits === 0; i++) run(w, 0.5, true);
  run(w, 0.1);
  assert.equal(w.targets.bell.hits, 1);
  assert.ok(w.messagesSeen.includes('bell-rung'));
  assert.ok(
    w.enemies.filter((e) => e.group === 'yard').every((e) => e.state !== 'idle'),
    'nobody in the yard sleeps through it',
  );
  assert.ok(
    w.enemies.some((e) => e.group === 'shed' && e.state === 'idle'),
    'the shed is another room',
  );
});

test('a wall is still a wall: nothing reaches the bell from inside the warehouse', () => {
  for (const gun of ['flare', 'scattergun']) {
    const w = at(40, 15, { gun });
    calm(w);
    run(w, 3, true);
    assert.equal(w.targets.bell.hits, 0, gun);
  }
});

test('the bell is optional: the ferry is open with it still hanging, and nothing on the screen orders you to shoot it', () => {
  const w = at(20, 18, { key: true });
  assert.ok(!map.triggers.some((t) => t.do.some((a) => a.objective || a.exit)));
  w.player.x = map.exits[0].x;
  w.player.z = map.exits[0].z;
  step(w, cmd());
  assert.equal(w.status, 'complete');
  assert.equal(w.targets.bell.fell, null);
});

test('a player who never fires at it still finishes, on every difficulty', () => {
  const route = loadRouteFile('routes/C1E1M01.main.route.json').filter((o) => o.op !== 'ring');
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const r = runRoute(map, route, { seed: 1, difficulty });
    assert.equal(r.result, 'complete', difficulty + ': ' + r.failure);
    assert.equal(r.world.targets.bell.fell, null);
  }
});

test('it falls: what is standing staggers and stays yours to kill, nothing more is called, the count is still whole, and the quiet comes with the last one', () => {
  const w = at(31, 17, { key: true });
  run(w, 1);
  w.targets.bell.hits = T.hits - 1;
  for (let i = 0; i < 20 && w.targets.bell.fell === null; i++) run(w, 0.5, true);
  assert.notEqual(w.targets.bell.fell, null);
  const total = w.stats.total.enemies,
    dead = w.stats.kills;
  assert.ok(w.enemies.filter((e) => e.state !== 'dead').every((e) => e.stunT > 0));
  const ev = run(w, BELL.land + 0.2);
  assert.ok(ev.some((e) => e.type === 'cue' && e.name === 'great_land'));
  assert.equal(w.stats.kills, dead, 'the bell does not do your killing');
  run(w, 50);
  assert.equal(w.stats.total.enemies, total, 'nobody else comes, and nobody who never came is missing from the count');
  assert.equal(!!w.hushed, false, 'the music plays while there is a fight');
  calm(w);
  run(w, 0.2);
  assert.equal(w.hushed, true);
  assert.equal(w.stats.kills, w.stats.total.enemies);
});

/** the player walks into the yard with everyone standing there dead, and waits; returns the world and how many creatures it started with */
function inYard() {
  const w = at(18, 16);
  calm(w);
  run(w, 0.1);
  return { w, start: w.stats.total.enemies };
}

test('the bell calls in the FIRST fight, not on a walk back nobody makes: two pairs in half a minute if you leave it, and then no more', () => {
  const { w, start } = inYard();
  run(w, 14);
  assert.equal(w.stats.total.enemies - start, 2, 'the first pair');
  run(w, 16);
  assert.equal(w.stats.total.enemies - start, 4, 'the second pair');
  assert.ok(w.enemies.filter((e) => e.state !== 'dead' && e.group === 'yard').every((e) => e.hunt), 'they come for you');
  run(w, 90);
  assert.equal(w.stats.total.enemies - start, 4, 'not an endless stream');
});

test('hitting the bell brings monsters at once, and bringing it down saves you the rest', () => {
  const { w, start } = inYard();
  w.targets.bell.hits = 1;
  run(w, 0.1);
  assert.equal(w.stats.total.enemies - start, 2, 'a pair comes at the sound');
  for (let k = 0; k < 20 && w.targets.bell.fell === null; k++) run(w, 0.5, true);
  assert.notEqual(w.targets.bell.fell, null);
  run(w, 60);
  assert.equal(w.stats.total.enemies - start, 2, 'a fallen bell calls nobody');
});

test('nobody the level puts behind you is counted against you: after the key every new creature is on the way to the ferry, and hunting', () => {
  const key = map.triggers.find((t) => t.id === 'bell-key').do.filter((a) => a.spawn);
  assert.ok(key.length >= 4);
  for (const { spawn } of key) assert.ok(spawn.hunt && spawn.at[0] > 33, JSON.stringify(spawn));
});

test('no ammunition at all is not a dead end: the feed gives enough flares to finish the bell', () => {
  const w = at(20, 18, { ammo: { flare: 0, shell: 0 } });
  calm(w);
  for (let i = 0; i < 90 && w.targets.bell.fell === null; i++) {
    calm(w);
    run(w, 1, true);
  }
  assert.notEqual(w.targets.bell.fell, null, `${w.targets.bell.hits} of ${T.hits} hits`);
});

test('a save in the middle of the fall loads and lands on the same tick; a broken one is refused with a reason', () => {
  const w = at(20, 18);
  calm(w);
  w.targets.bell.hits = T.hits - 1;
  for (let i = 0; i < 20 && w.targets.bell.fell === null; i++) run(w, 0.5, true);
  run(w, 0.5);
  const text = JSON.stringify(makeSave(w, 'mid-level')),
    back = parseSave(text);
  assert.equal(back.ok, true, back.detail);
  const l = loadWorld(back.save, () => map);
  assert.equal(l.ok, true, l.detail);
  assert.deepEqual(l.world.targets, w.targets);
  run(l.world, BELL.land);
  assert.ok(l.world.triggerState.landed.fired);
  const bad = JSON.parse(text);
  bad.world.targets = { bell: { hits: 'x' } };
  const r = parseSave(JSON.stringify(bad));
  assert.equal(r.ok ? loadWorld(r.save, () => map).ok : false, false);
});

test('every head goes up when it tolls and comes down again, and a fallen bell is not looked at', () => {
  const s = { hits: 0, at: -9, toll: 10, fell: null };
  assert.equal(lookUp(s, 9.9), 0);
  assert.equal(lookUp(s, 11), 1);
  assert.equal(lookUp(s, 10 + BELL.look + 0.01), 0);
  assert.equal(lookUp({ ...s, fell: 10.5 }, 11), 0);
});

test('the drawing agrees with the rules: the bell hangs where the shots land, and meets the water when the map shakes for it', () => {
  assert.equal(T.y, BELL.centre);
  assert.equal(T.r, BELL.radius);
  assert.ok(map.triggers.some((t) => t.when === 'after:fell:' + BELL.land && t.do.some((a) => a.sound === 'great_land')));
  const s = { hits: T.hits, at: 10, toll: 0, fell: 10 },
    just = bellPose(s, 10 + BELL.land - 0.001);
  assert.ok(Math.abs(BELL.centre + just.y) < 1.2, 'at the water: ' + (BELL.centre + just.y).toFixed(2));
  assert.equal(just.gone, false);
  assert.equal(bellPose(s, 10 + BELL.land + 0.001).gone, true);
  let y = 1;
  for (let t = 0; t < BELL.land; t += 0.05) {
    const q = bellPose(s, 10 + t).y;
    assert.ok(q <= y + 1e-9, 'it only ever goes down');
    y = q;
  }
});

test('a map without a bell knows nothing about one, and a bad target is refused', () => {
  assert.equal('targets' in createWorld(shippedMap('C1E1M02'), { seed: 1 }), false);
  const src = shippedSrc('C1E1M01');
  src.targets[0].hits = 0;
  assert.equal(validateMap(src).ok, false);
  const s2 = shippedSrc('C1E1M01');
  s2.triggers.push({ id: 'x', when: 'fell:gong', do: [{ shake: 1 }] });
  assert.equal(validateMap(s2).ok, false);
  assert.ok(new MapData(shippedSrc('C1E1M01')));
});
