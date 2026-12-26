// THE HILL (level 5): lamps that a flare lights (src/engine/hill.js), the pod that carries you (lift.js), casks that roll down a street (topple.js), and walls that stay
// walls however high up they stand (bells.js `hill`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Level } from '../tools/mapkit/builder.mjs';
import { compile } from '../tools/mapkit/compile.mjs';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, drainEvents, spawnEnemy, step } from '../src/engine/world.js';
import { LIFT, LIFT_WHEN, badLandings } from '../src/engine/lift.js';
import { loadMapFile } from '../src/engine/harness.js';
import { mapPods } from '../src/engine/pods.js';
import { floorAt } from '../src/engine/terrain.js';
import { WICK } from '../src/engine/hill.js';
import { worldValueErrors } from '../src/engine/save.js';
import { hurtProp } from '../src/engine/smash.js';
import { SMASH } from '../src/engine/defs.js';

const idle = { move: [0, 0], yaw: 0, pitch: 0 };
/** a terrace ten metres up (x 2 to 9), a street of steps down from it eastwards (z 6 to 9), a road at the foot of it; a wall in the middle of the terrace */
function build(more = {}, things = []) {
  const L = new Level(40, 16);
  L.room([2, 2, 37, 13], { floor: ':', wall: 'B' });
  L.height([2, 2, 9, 13], 20);
  L.stairs([10, 6, 28, 9], 'x', 19, 1);
  L.wall([10, 5, 28, 5], 'B');
  L.wall([10, 10, 28, 10], 'B');
  L.wall([6, 3, 6, 4], 'B');
  L.put(4, 12, '@');
  L.put(37, 13, '>');
  const src = { id: 'T1', name: 'hill', version: 1, ceilingHeight: 4, par: { time: 60 }, smash: true, edges: true, ...more, ...L.layers(), entities: things };
  const { map, errors } = compile(src);
  return { errors, map: errors.length ? null : parseMap(map) };
}
const made = (more, things) => {
  const { map, errors } = build(more, things);
  assert.deepEqual(errors, []);
  return map;
};
const world = (map) => {
  const w = createWorld(map, { seed: 3, difficulty: 'normal' });
  return w;
};
const run = (w, secs, cmd = idle, until = null) => {
  const seen = [];
  for (let i = 0; i < secs * 60 && !(until && until(w)); i++) {
    step(w, typeof cmd === 'function' ? cmd(w) : cmd);
    seen.push(...drainEvents(w));
  }
  return seen;
};
/** a flare on its way from one place toward another */
const flare = (w, from, to, speed = 30, weapon = 'flare') => {
  const d = to.map((v, i) => v - from[i]),
    l = Math.hypot(...d);
  w.projectiles.push({ x: from[0], y: from[1], z: from[2], vx: (d[0] / l) * speed, vy: (d[1] / l) * speed, vz: (d[2] / l) * speed, g: 0, life: 3, weapon });
};

const HILL = { lamps: [[60, 3, 24], [70, 3, 24]], beacon: [8, 15, 8], switch: 'light' }, // prettier-ignore
  HAND = { type: 'switch', id: 'light', at: [5, 3], wall: 'east', once: true, do: [{ exit: { set: 'unlock' } }] },
  POD = (x, z, more = {}) => ({ type: 'prop', kind: 'pod', hatch: 'tollbearer', at: [x, z], ...more });
const lit = () => made({ hill: HILL, bell: { first: [34, 4] } }, [HAND, POD(34, 4), POD(34, 11, { n: 2 }), POD(3, 4)]);

test('a flare that finds a pane lights that lamp, and only that one; a shot of anything else does nothing', () => {
  const w = world(lit());
  flare(w, [60, 3, 10], HILL.lamps[0], 30, 'linethrower');
  run(w, 1);
  assert.equal(w.hill, undefined, 'a rocket is not a taper');
  flare(w, [60, 3, 10], [60 + WICK.pane * 0.8, 3, 24]);
  const seen = run(w, 1).filter((e) => e.type === 'lamp_lit');
  assert.deepEqual(seen.map((e) => [e.i, e.n, e.of]), [[0, 1, 2]]); // prettier-ignore
  assert.deepEqual(Object.keys(w.hill.lit), ['0']);
  flare(w, [60, 3, 10], HILL.lamps[0]);
  assert.ok(!run(w, 1).some((e) => e.type === 'lamp_lit'), 'once');
  assert.deepEqual(worldValueErrors(JSON.parse(JSON.stringify(w)), w.map), []);
});

test('the beacon: by a flare or by hand, the gate opens and nobody comes out of a pod that still hangs', () => {
  for (const by of ['flare', 'hand']) {
    const w = world(lit());
    run(w, 1);
    const before = w.enemies.length;
    if (by === 'flare') flare(w, [8, 15, 20], HILL.beacon);
    else w.switchState.light = { used: true, on: true };
    const seen = run(w, 1.2),
      e = seen.find((q) => q.type === 'beacon_lit');
    assert.ok(e, by);
    assert.equal(e.pods, 3);
    if (by === 'flare') assert.equal(w.switchState.light?.used, true, 'the switch of the map runs what belongs to it');
    flare(w, [62, 2, 9], [69, 2, 9]);
    run(w, 30);
    assert.equal(w.enemies.length, before, 'they are dead, all three');
    assert.deepEqual(worldValueErrors(JSON.parse(JSON.stringify(w)), w.map), []);
  }
});

test('a saved hill that the map could not have made is refused', () => {
  const w = world(lit()),
    bad = (hill) => worldValueErrors({ ...JSON.parse(JSON.stringify(w)), hill }, w.map).filter((s) => /lamps/.test(s)).length;
  assert.deepEqual([bad({ lit: { 9: 0 } }), bad({ lit: { 0: 5000 } }), bad({ beacon: -1 }), bad({ lit: { 1: 0 } })], [1, 1, 1, 0]);
  assert.ok(build({ hill: { ...HILL, switch: 'nobody' } }, [HAND]).errors.length, 'and a hill without its switch');
});

// ---------------------------------------------------------------------------------------------------------------------------------- the ride
const LINE = { at: [7, 23], path: [[0, 7, 13.5, 23], [2, 7, 18, 23], [5, 13, 20, 16], [11, 60, 20, 16], [14, 66, 14, 16]], end: 14, waits: 'iron' }, // prettier-ignore
  KEY = { type: 'pickup', kind: 'key_iron', at: [33, 12] };
const line = (things = []) => made({ lift: LINE, bell: { first: [34, 4] } }, [KEY, POD(34, 4), ...things]);
const under = (w) => {
  Object.assign(w.player, { x: 7, z: 23, y: 10 });
  w.player.keys.push('iron');
};

test('it opens for its key, not before, and not while a Big Bell Guy is up there', () => {
  const w = world(line());
  Object.assign(w.player, { x: 7, z: 23, y: 10 });
  run(w, 4);
  assert.equal(w.lift, undefined);
  const v = world(line([POD(4, 9, { hatch: 'bulwark', waits: 'iron' })]));
  Object.assign(v.player, { x: 14, z: 24, y: 10 });
  v.player.keys.push('iron');
  run(v, 1);
  assert.equal(v.lift, undefined, 'he is still in his pod');
  v.pods = { ...(v.pods ?? {}), '4,9': { stir: 0, due: 0, open: 0, out: 1 } };
  const e = spawnEnemy(v, 'bulwark', 9, 19, 0);
  Object.assign(e, { heavy: 480, hp: 480, state: 'chase', stunT: 99 });
  run(v, 1);
  assert.equal(v.lift, undefined, 'he is out, and alive');
  Object.assign(e, { state: 'dead', hp: 0 });
  assert.ok(run(v, 0.5).some((q) => q.type === 'lift_open'));
});

test('stand under it and it has you after a second; step away in time and it does not', () => {
  const w = world(line());
  under(w);
  run(w, LIFT.warn * 0.7);
  assert.ok(w.lift.near > 0 && w.lift.t === undefined, 'it shivers');
  w.player.x += 2;
  run(w, 2);
  assert.deepEqual([w.lift.near, w.lift.t], [0, undefined]);
  w.player.x -= 2;
  const seen = run(w, 3);
  assert.ok(seen.some((q) => q.type === 'lift_shiver') && seen.some((q) => q.type === 'lift_up'));
  assert.ok(w.player.y > 12, 'up ' + w.player.y);
});

test('a shot straight up drops the player where they are, unhurt, and it never comes back; a shot ahead does not', () => {
  const w = world(line());
  under(w);
  run(w, 9, idle, (q) => q.lift?.t > 6);
  const hp = w.player.hp;
  w.player.pitch = 0;
  w.player.weapon = 'scattergun';
  if (!w.player.weapons.includes('scattergun')) w.player.weapons.push('scattergun');
  w.player.ammo.shell = 9;
  run(w, 0.3, { ...idle, fire: true });
  assert.equal(w.lift.cut, undefined, 'level: only a shot');
  run(w, 1.2);
  w.player.pitch = 1.3;
  run(w, 0.2, { ...idle, fire: true });
  assert.ok(w.lift.cut > 6, 'loose');
  const x = w.player.x;
  run(w, 4);
  assert.ok(Math.abs(w.player.x - x) < 0.6 && !w.player.air, 'straight down');
  assert.ok(Math.abs(w.player.y - w.map.floor(Math.floor(x / 2), 8)) < 0.6, 'and on the ground');
  assert.equal(w.player.hp, hp);
  Object.assign(w.player, { x: 7, z: 23, y: 10 });
  run(w, 3);
  assert.ok(w.player.y < 10.1, 'once');
  assert.deepEqual(worldValueErrors(JSON.parse(JSON.stringify(w)), w.map), []);
});

test('at the end of its line it lets go by itself; its line leads over floors only, and a line over a wall is found', () => {
  const w = world(line());
  under(w);
  const seen = run(w, 20);
  assert.ok(seen.some((q) => q.type === 'lift_cut' && !q.shot));
  assert.ok(!w.player.air && w.player.x > 60);
  assert.deepEqual(badLandings(w.map), []);
  w.map.lift = { ...LINE, path: LINE.path.map(([t, x, y, z]) => [t, x, y, z === 16 ? 10.6 : z]) };
  assert.ok(badLandings(w.map).length > 5, 'or this sees nothing');
});

test('Lamplighter Hill: whoever lets go, at any quarter of a second of the way, comes down on a floor, unhurt, and can walk on; nobody gets over the iron gate', () => {
  const map = loadMapFile('maps/C1E1M05.json'),
    L = map.lift;
  assert.deepEqual(badLandings(map), []);
  const all = Object.fromEntries(mapPods(map).map((q) => [q.key, { stir: 0, due: 0, open: 0, out: 9 }]));
  let rides = 0;
  for (let cut = LIFT.heart + 0.1; cut <= L.end + 0.25; cut += 0.25, rides++) {
    const w = world(map),
      p = w.player,
      at = `let go at ${cut.toFixed(2)} s`;
    w.enemies.length = 0;
    w.pods = JSON.parse(JSON.stringify(all));
    Object.assign(p, { x: L.at[0], z: L.at[1], y: floorAt(w, ...L.at), pitch: 1.3, weapon: 'scattergun', hp: 100 });
    p.keys.push('iron');
    if (!p.weapons.includes('scattergun')) p.weapons.push('scattergun');
    p.ammo.shell = 9;
    run(w, 14, idle, (q) => q.lift?.t >= cut || q.lift?.cut !== undefined);
    run(w, 0.05, { ...idle, fire: true });
    run(w, 3);
    assert.ok(w.lift.cut !== undefined && !p.air, at);
    assert.equal(p.hp, 100, at);
    const boots = [
      [0, 0],
      [0.4, 0],
      [-0.4, 0],
      [0, 0.4],
      [0, -0.4],
    ].map(([dx, dz]) => floorAt(w, p.x + dx, p.z + dz)); // prettier-ignore (on the lip of a roof, half a boot is enough)
    assert.ok(boots.some((y) => Math.abs(p.y - y) < 0.55) && ['floor', 'outdoor'].includes(map.kind(Math.floor(p.x / 2), Math.floor(p.z / 2))), at);
    assert.ok(p.z / 2 < 49, at + ': before the gate');
    const far = Math.max(
      ...[[0, 1], [0, -1], [1, 0], [-1, 0]].map((move) => {
        const [x, z] = [p.x, p.z];
        run(w, 0.6, { ...idle, move });
        return Math.hypot(p.x - x, p.z - z);
      }), // prettier-ignore
    );
    assert.ok(far > 2, `${at}: stuck, ${far.toFixed(1)} m`);
  }
  assert.ok(rides > 30, 'the whole line was ridden');
});

test('a heavy one bound to another floor does not keep it shut; what a trigger can ask of it', () => {
  const v = world(line([POD(34, 11, { hatch: 'bulwark', waits: 'iron' })])); // (at the foot of the street, ten metres down)
  under(v);
  assert.equal(LIFT_WHEN.open(v.lift), false);
  assert.ok(run(v, 0.5).some((q) => q.type === 'lift_open'));
  assert.deepEqual(Object.values(LIFT_WHEN).map((f) => f(v.lift)), [true, false, false]); // prettier-ignore
  run(v, 4);
  assert.deepEqual(Object.values(LIFT_WHEN).map((f) => f(v.lift)), [true, true, false]); // prettier-ignore
});

// ---------------------------------------------------------------------------------------------------------------------------------- the street
test('casks let go at the top of a street take whoever stands in it, at the top and at the foot', () => {
  const w = world(made({}, [6, 7, 8, 9].map((z) => ({ type: 'prop', kind: 'casks', row: 'oil', at: [9, z] })))); // prettier-ignore
  const men = [12, 18, 24, 27].map((cx) => {
    const e = spawnEnemy(w, 'tollbearer', cx * 2 + 1, 16, 0);
    Object.assign(e, { state: 'chase', stunT: 99, hp: 45 });
    return e;
  });
  Object.assign(w.player, { x: 34 * 2, z: 24, y: 0 });
  hurtProp(w, w.map.props[0], SMASH.casks.hp, 'blow', 1, 0);
  run(w, 8);
  assert.ok(w.smash.rows?.oil, 'the rope is cut');
  assert.deepEqual(men.map((e) => e.state), ['dead', 'dead', 'dead', 'dead']); // prettier-ignore
});

test('ten metres up a wall still stops a flare, on a map that says it is a hill', () => {
  const past = (hill) => {
    const w = world(made({ targets: [{ id: 'bell', at: [38, 60], y: 20, r: 2, ...(hill ? { hill } : {}) }] }));
    Object.assign(w.player, { x: 5, z: 26, y: 10 });
    flare(w, [9, 11.5, 7], [15, 11.5, 7], 20);
    let far = 0;
    run(w, 1, idle, (q) => {
      for (const f of q.projectiles) far = Math.max(far, f.x);
      return false;
    });
    return far;
  };
  assert.ok(past(true) < 12.3, 'a wall is a wall');
  assert.ok(past(false) > 14, 'and without `hill` it is what it was: over the roofs');
});
