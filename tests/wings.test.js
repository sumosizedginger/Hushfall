// THE HOUSE WITHOUT CURRENT (src/engine/wings.js, level 7): the dark, room by room; the fuses in their board; the switch that stuns; the water with the cable in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, drainEvents, spawnEnemy, step } from '../src/engine/world.js';
import { MapData, parseMap } from '../src/engine/mapformat.js';
import { sightIn } from '../src/engine/player.js';
import { noise } from '../src/engine/enemies.js';
import fs from 'node:fs';
import { loadMapFile, loadRouteFile, runRoute } from '../src/engine/harness.js';
import { podsOf, isShut } from '../src/engine/podbell.js';
import { DIFFICULTY, ENEMIES, TICK } from '../src/engine/defs.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { GLARE, LIVE, SEEN, inDark, litWing, quarry, wingAt, wingRules } from '../src/engine/wings.js';

const W = 34,
  H = 9;
const src = () => ({
  id: 'T1',
  version: 1,
  name: 'a dark house',
  grid: Array.from({ length: H }, (_, z) => (z === 0 || z === H - 1 ? '#'.repeat(W) : '#' + '.'.repeat(W - 2) + '#')),
  fx: Array.from({ length: H }, (_, z) => Array.from({ length: W }, (_, x) => (x >= 20 && x <= 24 && z >= 1 && z <= 7 ? 'w' : '.')).join('')),
  keyLabels: { brass: 'Brass fuse', iron: 'Iron fuse' },
  wings: {
    rooms: { hall: [[1, 1, 16, 7]], loft: [[17, 1, 32, 7]] },
    by: { hall: 'f1', loft: 'big' },
    glare: 'loft',
    live: { switch: 'breaker', rect: [18, 1, 26, 7] },
  },
  entities: [
    { type: 'player', at: [2, 4], facing: 'east' },
    { type: 'exit', at: [32, 4], dest: 'next' },
    { type: 'pickup', kind: 'key_brass', at: [30, 7] },
    { type: 'pickup', kind: 'key_iron', at: [31, 7] },
    { type: 'switch', id: 'f1', at: [4, 1], wall: 'north', board: true, needs: ['brass'], do: [{ shake: 0.2 }] },
    { type: 'switch', id: 'f2', at: [5, 1], wall: 'north', board: true, needs: ['iron'], do: [{ shake: 0.2 }] },
    { type: 'switch', id: 'big', at: [18, 1], wall: 'north', do: [{ shake: 0.2 }] },
    { type: 'switch', id: 'breaker', at: [18, 7], wall: 'south', once: false, do: [{ shake: 0.2 }] },
  ],
});
const map = new MapData(src());
const cmd = (o = {}) => ({ move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false, ...o });
const world = (difficulty = 'easy') => createWorld(map, { seed: 1, difficulty });
const put = (w, x, z, yaw = w.player.yaw) => Object.assign(w.player, { x: (x + 0.5) * 2, z: (z + 0.5) * 2, yaw });
const run = (w, n, o = {}) => {
  const ev = [];
  for (let i = 0; i < n; i++) {
    step(w, cmd(o));
    ev.push(...drainEvents(w));
  }
  return ev;
};

test('in the dark nobody notices her past four and a half metres; a shot shows her for a moment; a wing with its light is an ordinary room', () => {
  const w = world(),
    far = spawnEnemy(w, 'gaunt', 2.5 * 2 + 12, 9, Math.PI / 2);
  assert.equal(sightIn(w, ENEMIES.gaunt), SEEN.dark);
  assert.equal(sightIn(w, ENEMIES.bellhand), SEEN.dark, 'the ones who hear the Hush are blind here too: one rule for all of them');
  run(w, 90);
  assert.equal(far.state, 'idle', 'twelve metres away he has not seen her');
  w.player.weapon = 'flare';
  w.player.pitch = 1.2;
  run(w, 3, { fire: true });
  assert.ok(!inDark(w) && sightIn(w, ENEMIES.gaunt) === ENEMIES.gaunt.sight, 'the flash shows her');
  run(w, Math.ceil(SEEN.flash / TICK) + 5);
  assert.ok(inDark(w), 'and it is dark again');
  // with the light on he sees her across the room (without the rule he always did: that is what the first half would have failed on)
  const lit = world(),
    him = spawnEnemy(lit, 'gaunt', 2.5 * 2 + 12, 9, Math.PI / 2);
  lit.switchState.f1.used = true;
  run(lit, 60);
  assert.ok(litWing(lit, 'hall') && !inDark(lit));
  assert.notEqual(him.state, 'idle');
});

test('a fuse goes into its own socket whichever of them she presses, and only its own wing lights', () => {
  const w = world();
  w.player.keys.push('iron', 'brass');
  put(w, 4, 1, 0);
  run(w, 1, { use: true });
  run(w, 1);
  run(w, 1, { use: true });
  assert.ok(w.switchState.f1.used && w.switchState.f2.used, 'two presses at one socket: both are in');
  assert.deepEqual(w.player.keys, []);
  run(w, 1);
  assert.ok(litWing(w, 'hall') && !litWing(w, 'loft'));
  // without one it says which is missing
  const none = world();
  put(none, 5, 1, 0);
  const ev = run(none, 1, { use: true });
  assert.deepEqual(ev.find((e) => e.type === 'switch_need')?.missing, ['iron']);
});

/** the fuses are in: the big switch is dead without them (tests/stuck-at-the-door.test.js) */
const current = (w) => {
  for (const [wing, id] of Object.entries(w.map.wings.by)) if (wing !== w.map.wings.glare) w.switchState[id].used = true;
  run(w, 1, {});
};
test('the big switch: everybody in the loft wakes, and stands blind for three seconds; nobody in another wing', () => {
  const w = world(),
    a = spawnEnemy(w, 'tollbearer', 50, 9, 0),
    still = spawnEnemy(w, 'tollbearer', 62, 5, 0),
    other = spawnEnemy(w, 'tollbearer', 25, 9, 0);
  for (const e of [a, other]) Object.assign(e, { state: 'chase', hunt: true });
  current(w);
  put(w, 18, 1, 0);
  const ev = run(w, 1, { use: true });
  assert.equal(ev.find((e) => e.type === 'wing_on')?.glare, 2);
  assert.ok(a.stunT > GLARE - 0.1 && still.stunT > GLARE - 0.1 && still.state !== 'idle' && !(other.stunT > 0));
  const x = a.x;
  run(w, Math.floor((GLARE - 0.2) / TICK));
  assert.ok(Math.abs(a.x - x) < 0.05, 'he has not taken a step');
  run(w, 90);
  assert.ok(Math.abs(a.x - x) + Math.abs(a.z - 9) > 0.5, 'and then he comes');
});

test('the breaker: whatever stands in the water takes the current, she too; it throws itself out and has to cool down', () => {
  const w = world(),
    wet = spawnEnemy(w, 'tollbearer', 45, 9, 0),
    dry = spawnEnemy(w, 'tollbearer', 57, 9, 0);
  put(w, 18, 7, Math.PI);
  run(w, 1, { use: true });
  run(w, Math.ceil(LIVE.secs / TICK));
  assert.equal(wet.state, 'dead');
  assert.equal(dry.hp, ENEMIES.tollbearer.hp * DIFFICULTY.easy.enemyHp);
  const hp = w.player.hp;
  assert.equal(hp, 100, 'she stands on dry ground');
  // too hot
  let ev = run(w, 1, { use: true });
  assert.ok(ev.some((e) => e.type === 'switch_dead') && !ev.some((e) => e.type === 'water_live'));
  run(w, Math.ceil(LIVE.rest / TICK) + 2);
  ev = run(w, 1, { use: true });
  assert.ok(
    ev.some((e) => e.type === 'water_live'),
    'it goes in again',
  );
  put(w, 22, 4);
  run(w, 60);
  assert.ok(w.player.hp < 95 && w.player.hp > 60, 'in the water herself: ' + w.player.hp);
});

test('a save keeps all of it, and an impossible one is refused', () => {
  const w = world();
  current(w);
  put(w, 18, 1, 0);
  run(w, 2, { use: true });
  put(w, 18, 7, Math.PI);
  run(w, 5, { use: true });
  assert.ok(w.wings.on.loft && w.wings.live);
  const text = JSON.stringify(makeSave(w, 'mid-level')),
    load = (t) => {
      const p = parseSave(t);
      return p.ok === false ? p : loadWorld(p.save, () => map);
    };
  assert.deepEqual(load(text).world.wings, w.wings);
  for (const bad of [{ on: { attic: 3 } }, { live: 1e9 }, { jolts: 3 }]) {
    const s = JSON.parse(text);
    s.world.wings = bad;
    assert.equal(load(JSON.stringify(s)).ok, false, JSON.stringify(bad));
  }
});

test('a map that says it wrongly is refused', () => {
  assert.deepEqual(wingRules(src()), []);
  for (const f of [
    (m) => (m.wings.by.loft = 'nothing'),
    (m) => (m.wings.glare = 'attic'),
    (m) => (m.wings.live.switch = 'f1'),
    (m) => (m.wings.rooms.hall = [[3, 3, 1, 1]]),
  ]) {
    const m = src();
    f(m);
    assert.equal(wingRules(m).length, 1);
  }
});

test('who climbs out of a pod in the dark goes to where she fired from, not to where she is; with the light on he comes straight for her', () => {
  const at = (lit) => {
    const w = world(),
      him = spawnEnemy(w, 'tollbearer', 31, 9, -Math.PI / 2);
    Object.assign(him, { state: 'chase', hunt: true });
    w.player.hp = 1e6;
    if (lit) w.switchState.f1.used = true;
    put(w, 2, 4);
    w.player.pitch = 1.2;
    run(w, 2, { fire: true });
    put(w, 2, 1); // she has fired, and is somewhere else
    run(w, Math.ceil((SEEN.flash + 0.3) / TICK));
    return { w, q: quarry(w) };
  };
  const dark = at(false),
    lit = at(true);
  assert.ok(Math.abs(dark.q[1] - 9) < 1.5 && dark.w.player.z < 4, 'they make for the flash: ' + dark.q);
  assert.deepEqual(lit.q, [lit.w.player.x, lit.w.player.z]);
  // and she cannot sit still for ever: they hear her step
  run(dark.w, Math.ceil(SEEN.ear / TICK) + 2);
  assert.ok(Math.abs(quarry(dark.w)[1] - dark.w.player.z) < 0.1);
});

test('a shot in one wing does not wake who stands in another, window or no window', () => {
  const w = world(),
    same = spawnEnemy(w, 'tollbearer', 25, 9, Math.PI),
    other = spawnEnemy(w, 'tollbearer', 37, 9, Math.PI);
  noise(w, 9, 9, 60);
  assert.ok(same.state !== 'idle' && other.state === 'idle');
});

/** Signal House with everything thrown that comes before `id`, the player at the switch */
const house = (id) => {
  const m = loadMapFile('maps/C1E1M07.json'),
    w = createWorld(m, { seed: 1, difficulty: 'easy' }),
    sw = m.switches.find((s) => s.id === id);
  step(w, cmd());
  for (const s of ['fuse-brass', 'fuse-iron']) w.switchState[s].used = true;
  w.player.keys.push('bell');
  w.player.hp = 1e6;
  Object.assign(w.player, { x: sw.x, z: sw.z, y: sw.fy, yaw: { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 }[sw.wall] });
  return w;
};
test('SIGNAL HOUSE: the switch at the loft door bursts the whole loft at once, and all of it stands blind', () => {
  const w = house('lamps');
  current(w);
  const ev = run(w, 1, { use: true }),
    lit = ev.find((e) => e.type === 'wing_on' && e.wing === 'loft');
  assert.ok(lit?.glare >= 10, 'stunned: ' + lit?.glare);
  assert.ok(podsOf(w).filter((q) => !q.waits && q.x > 88 && isShut(w, q)).length === 0);
});
test('SIGNAL HOUSE: the last fuse is the biggest moment and not the end: the pod in iron opens, her door stays shut till he is down', () => {
  const w = house('fuse-bell'),
    iron = podsOf(w).find((q) => q.sealed);
  assert.ok(iron);
  run(w, 1, { use: true });
  assert.ok(w.switchState['fuse-bell'].used);
  run(w, 60 * 14);
  const him = w.enemies.find((e) => e.heavy);
  assert.ok(him && him.state !== 'dead', 'he is out');
  assert.ok(
    podsOf(w).every((q) => !isShut(w, q)),
    'and so is everybody else in the house',
  );
  assert.ok(w.enemies.filter((e) => e.state !== 'dead').length >= 8);
  assert.ok(!w.map.exits[0].unlocked && !w.triggerState.down.fired);
  him.state = 'dead';
  run(w, 3);
  assert.ok(w.triggerState.down.fired, 'he is down: her door opens');
});

// (2026-12-30: two outside readers in a row found an empty hall at the end. The first repair had a test, and the test looked at a house nobody had walked through: every pod
// was still shut in it. In a house that has been PLAYED the bell and stray shots have opened them long before. So the robot plays it here, up to the last fuse and past it)
test('SIGNAL HOUSE, played from its door: when the last fuse goes in, a crowd in iron is still hanging in the hall, and it is out before she can leave', () => {
  const played = (map, seed) => {
    let there = null,
      most = 0;
    const r = runRoute(map, loadRouteFile('routes/C1E1M07.main.route.json'), {
      seed,
      difficulty: 'easy',
      weave: 2,
      onTick: (w) => {
        if (!w.switchState['fuse-bell'].used)
          there = podsOf(w).filter((q) => isShut(w, q) && wingAt(map, q.x, q.z) === 'hall').reduce((n, q) => n + q.n, 0); // prettier-ignore
        else most = Math.max(most, w.enemies.filter((e) => e.state !== 'dead' && e.state !== 'idle').length);
      },
    });
    return { there, most, secs: (r.world.tick - r.world.wings.answer) * TICK };
  };
  for (const seed of [1, 3]) {
    const r = played(loadMapFile('maps/C1E1M07.json'), seed);
    assert.ok(r.there >= 7, `seed ${seed}: ${r.there} of them left in the hall`);
    assert.ok(r.most >= 6 && r.secs > 20, `seed ${seed}: ${r.most} on their feet at once, ${r.secs.toFixed(0)} s`);
  }
  // the same house without the iron, as it was: the test sees it
  const raw = JSON.parse(fs.readFileSync('maps/C1E1M07.json', 'utf8'));
  for (const e of raw.entities) if (e.iron) delete e.iron;
  assert.ok(played(parseMap(raw), 1).there < 7, 'without the iron the hall is empty by then');
});
test('SIGNAL HOUSE: what is said at the last fuse knows whether the lens still hangs, and nobody speaks of the signal before it is sent', () => {
  for (const down of [false, true]) {
    const w = house('fuse-bell');
    if (down) ((w.smash ??= { hp: {}, gone: [] }).falls ??= {})['bones:lens'] = { from: 0, down: 0 };
    run(w, 1, { use: true });
    run(w, 30);
    assert.deepEqual(['alive', 'alive2'].map((id) => w.messagesSeen.includes(id)), [!down, down]); // prettier-ignore
    Object.assign(w.player, { x: 42, z: 24 });
    run(w, 60);
    assert.ok(!w.messagesSeen.includes('hatch'), 'not yet');
    w.switchState.send.used = true;
    run(w, 60);
    assert.ok(w.messagesSeen.includes('hatch'));
  }
});
