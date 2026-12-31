// THE OWNER'S NOTES OF 2026-12-24, LATE MORNING: the flare goes where the crosshair rests, through a window too; one fair shot brings a thing down; every lamp
// with a flame in it falls; a load hangs where it is of use, because it travels; and what lies on the ground does not trip you.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, spawnEnemy, step } from '../src/engine/world.js';
import { ENEMIES, PROPS, SMASH, TICK, WEAPONS, eyeY } from '../src/engine/defs.js';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { loadMapFile } from '../src/engine/harness.js';
import { forwardVec } from '../src/engine/simcore.js';
import { HUNG, hungAt, hungOf, hurtHung, whereHung } from '../src/engine/falls.js';
import { ROLL, laneOf, rollersOf } from '../src/engine/rollers.js';
import { inStrip, rowsOf } from '../src/engine/topple.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { DECOR } from '../src/render/decor.js';
import { ShotMarks } from '../src/render/shotmarks.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { texProxy } from './stubs.js';
import { FINISHED } from './helpers.js';

const quay = loadMapFile('maps/C1E1M01.json'),
  hall = loadMapFile('maps/C1E1M02.json');
const CMD = { move: [0, 0] },
  FAIR = 3 * WEAPONS.scattergun.damage; // a third of a volley
const level = (entities = [], more = {}) => ({
  format: 1,
  id: 'FAIR',
  version: 1,
  name: 'Fair',
  objective: 'x',
  smash: true,
  cellSize: 2,
  ceilingHeight: 3.6,
  grid: ['####################', ...Array.from({ length: 10 }, () => '#..................#'), '####################'],
  entities: [{ type: 'player', at: [2, 5], facing: 'east' }, { type: 'exit', at: [18, 10], id: 'out' }, ...entities],
  ...more,
});
const world = (src, difficulty = 'normal') => {
  assert.deepEqual(validateMap(src).errors, []);
  return createWorld(new MapData(src), { seed: 5, difficulty });
};
const run = (w, n, cmd = CMD, seen = []) => {
  for (let i = 0; i < n; i++) {
    step(w, { ...CMD, ...cmd });
    seen.push(...w.events.splice(0));
  }
  return seen;
};

/** a flare fired from the owner's own spot: how far it got, and how far from the line of the crosshair it was half way there and where it burst (+ = above it) */
function flareOff(spot, ads) {
  const w = createWorld(quay, { seed: 5, difficulty: 'easy' }),
    p = w.player;
  w.enemies.length = 0;
  Object.assign(p, { ...spot, y: 0, weapon: 'flare', ads });
  if (!p.weapons.includes('flare')) p.weapons.push('flare');
  p.ammo.flare = 9;
  const eye = [p.x, eyeY(p), p.z],
    f = forwardVec(p),
    aim = { ads: !!ads, aim: !!ads },
    path = [],
    offAt = (q) => {
      const r = [q.x - eye[0], q.y - eye[1], q.z - eye[2]],
        far = r.reduce((s, v, k) => s + v * f[k], 0);
      return { far, off: Math.hypot(...r.map((v, k) => v - f[k] * far)), up: r[1] - f[1] * far };
    };
  let hit = null;
  for (let i = 0; i < 200 && !hit; i++) {
    hit = run(w, 1, { fire: i === 0, ...aim }).find((e) => e.type === 'explode');
    if (w.projectiles[0]) path.push(offAt(w.projectiles[0]));
  }
  assert.ok(hit, 'it burst');
  const end = offAt(hit);
  return { ...end, half: path.reduce((a, b) => (Math.abs(b.far - end.far / 2) < Math.abs(a.far - end.far / 2) ? b : a)), g: WEAPONS.flare.gravity };
}
test('up close there is no arc to see: it bursts on the very thing the crosshair rests on, however thin (a boat at 4 m was missed by a hand)', () => {
  for (const ads of [false, true])
    for (const d of [2.5, 4, 6, 7.5]) {
      const { off } = flareOff({ x: 45, z: 18.05 + d, yaw: 0, pitch: 0.02 }, ads);
      assert.ok(off < 0.12, `${d} m, ${ads ? 'sights' : 'hip'}: ${off.toFixed(2)} m beside it`);
    }
});
test("a flare is a real shot, with a real drop, and its arc goes through the crosshair half way (F9, 10:34; the owner's own rule)", () => {
  for (const ads of [0, 1]) {
    const { far, off, up, half, g } = flareOff({ x: 65.68, z: 23.01, yaw: 4.63, pitch: 0.03 }, ads),
      T = far / WEAPONS.flare.speed,
      how = ads ? 'sights' : 'hip';
    assert.ok(g > 0, 'it falls');
    assert.ok(far > 20, `it went through the window: ${far.toFixed(1)} m`);
    assert.ok(half.off < 0.2, `${how}: ${half.off.toFixed(2)} m beside the crosshair half way there`);
    // (from the hip there is still a hand's scatter in it, a quarter of a metre at this range)
    assert.ok(
      up < (ads ? -0.1 : 0.15) && up > -(g * T * T) / 4 - (ads ? 0.1 : 0.4),
      `${how}: ${up.toFixed(2)} m at ${far.toFixed(0)} m, below the crosshair and not by much`,
    );
    assert.ok(off < 0.75, `${how}: ${off.toFixed(2)} m from it, well inside its burst`);
  }
});
test('the gun is held to the right: beside the frame of a window the flare still leaves by the window', () => {
  // the window's right edge is just outside the crosshair: the muzzle is behind the bricks
  for (const ads of [0, 1]) {
    const { far } = flareOff({ x: 64.6, z: 23.5, yaw: -Math.PI / 2, pitch: 0 }, ads);
    assert.ok(far > 10, `it burst on the frame, ${far.toFixed(2)} m away`);
  }
});

test('one fair shot, a third of its pellets, brings down whatever breaks (F9: "Really? 3 shots to break this?")', () => {
  for (const [k, d] of Object.entries(DECOR)) assert.ok(d.hp <= FAIR, `${k} takes ${d.hp}`);
  for (const [k, d] of Object.entries(SMASH)) assert.ok(d.hp <= FAIR, `${k} takes ${d.hp}`);
  assert.ok(HUNG.cargo.hp <= FAIR, 'the cases on a crane');
});

test('the hole of a flare is cut along its own flight, wherever the player looks by then (F9, 10:33: "I did not shoot this wall, a spot appeared")', () => {
  const lvl = buildLevel(quay, texProxy()),
    marks = new ShotMarks(new THREE.Scene(), lvl, quay, () => 0.5),
    cut = [];
  marks.holes.add = (pos) => cut.push(pos);
  // it burst on a wall inside the hall, and she has walked on: the front of the terminal is between them now
  const eye = { x: 64.7, y: 1.6, z: 48.93 },
    e = { x: 91.7, y: 1.4, z: 49.5, r: 3.4, d: [1, 0, 0] };
  marks.blast(e, eye);
  for (const p of cut) assert.ok(Math.hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z) < 1.5, 'a hole at ' + p.map((v) => v.toFixed(1)));
  // and what bursts by itself marks the ground under it, not the wall before her
  cut.length = 0;
  marks.blast({ x: 80, y: 0.6, z: 49, r: 4.4 }, eye);
  for (const p of cut) assert.ok(Math.hypot(p[0] - 80, p[2] - 49) < 1, 'a hole at ' + p.map((v) => v.toFixed(1)));
});

test('a coil of rope on the ground trips nobody and stops no flare', () => {
  assert.equal(PROPS.coil.radius, 0);
  for (const m of FINISHED.map((id) => loadMapFile(`maps/${id}.json`))) assert.ok(!m.props.some((p) => p.kind === 'rope'), m.id + ': its coils are loose ones');
});
test('a barrel in the way is walked round, not stuck to', () => {
  const w = world(level([{ type: 'prop', kind: 'barrel', at: [5, 5] }])),
    p = w.player;
  Object.assign(p, { x: 8, z: 11.3, yaw: -Math.PI / 2 }); // a hand off its middle
  run(w, 90, { move: [0, 1] });
  assert.ok(p.x > 13, `she got to x = ${p.x.toFixed(2)}`);
});

test('every lamp with a flame in it comes down and burns: the lantern on its hook, the head of a lamp post (F9: "this one is literally made of fire too")', () => {
  for (const kind of ['lamp', 'lantern', 'lamppost']) {
    const w = world(level([{ type: 'prop', kind, at: [10, 5] }]), 'easy'),
      [h] = hungOf(w.map);
    assert.ok(h, kind + ' hangs');
    hurtHung(w, hungAt(w, h.x, h.y, h.z), 1);
    const e = spawnEnemy(w, 'tollbearer', h.x + 0.55, h.z, 0),
      hp = e.hp,
      seen = run(w, 90);
    assert.ok(
      seen.some((q) => q.type === 'hung_land'),
      kind + ' lands',
    );
    assert.ok(
      seen.some((q) => q.type === 'burn'),
      kind + ' burns',
    );
    assert.ok(e.hp < hp || e.state === 'dead', kind + ' hurts');
    assert.equal(hungAt(w, h.x, h.y, h.z), null, kind + ' hangs there no more');
  }
});

test('a crane that turns carries its load along, and it falls where it was cut', () => {
  const w = world(level([], { scenery: [{ kind: 'crane', at: [10, 5], load: true, turn: [0, Math.PI / 2, 8] }] })),
    [h] = hungOf(w.map),
    a = whereHung(w, h);
  run(w, 120);
  const b = whereHung(w, h);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2, 'it moved');
  assert.ok(Math.abs(Math.hypot(b.x - 21, b.z - 11) - HUNG.cargo.x) < 1e-6, 'on its circle');
  assert.equal(hungAt(w, a.x, h.y, a.z), null, 'it is not where it was');
  const e = spawnEnemy(w, 'tollbearer', b.x, b.z, 0);
  hurtHung(w, hungAt(w, b.x, h.y + 3, b.z), 1);
  const seen = run(w, 80),
    land = seen.find((q) => q.type === 'hung_land');
  assert.ok(Math.hypot(land.x - b.x, land.z - b.z) < 0.02, 'straight down');
  assert.equal(e.state, 'dead');
  const p = parseSave(JSON.stringify(makeSave(w, 'mid-level'))),
    r = loadWorld(p.save, () => w.map);
  assert.ok(r.ok, r.detail);
  assert.deepEqual(whereHung(r.world, h), whereHung(w, h));
});
test('on every finished level two things (on a secret one, which is one fight, one thing) can be brought down on somebody who is under them from the start: a load, a wheel of candles, a net, a pile of casks, the weight of a clock', () => {
  for (const m of FINISHED.map((id) => loadMapFile(`maps/${id}.json`))) {
    const w = createWorld(m, { seed: 1, difficulty: 'easy' }),
      // (the rum on the davit of level 1 is not one of its two: it comes down on a wall, and hurts nobody much)
      loads = hungOf(m).filter((h) => (h.kind === 'cargo' && h.s.kind !== 'davit') || ['wheel', 'weight', 'lens'].includes(h.look)),
      nets = m.market?.nets ?? [];
    // (the casks of level 5 lie at the top of a street with a crowd in it; the rum of level 2 is a third thing, over and above its two)
    const piles = rowsOf(m).filter((r) => r.kind === 'casks' && m.edges);
    // (level 7 is a house full of racks: two ends of the hall and four in the loft. They are one thing here, however many stand over somebody: who is under each is asked below)
    const racks = m.wings ? rowsOf(m).filter((r) => r.kind === 'stack') : [];
    // (level 8: a bell, a clapper and a wheel, one over each of three flights. One of them is seen at a time: they count as two, and somebody is under EACH, below)
    const hungUp = m.choir ? hungOf(m).filter((h) => h.kind === 'bones') : [];
    assert.equal(loads.length + nets.length + piles.length + Math.min(1, racks.length) + Math.min(2, hungUp.length), /S\d\d$/.test(m.id) ? 1 : 2, m.id);
    for (const r of [...piles, ...racks])
      assert.ok(
        m.props.some((p) => p.hatch && Object.keys(r.ways).some((d) => inStrip(r, +d, 0, r.ways[d].room, p, 4))),
        `${m.id} ${r.id}: nobody below it`,
      );
    for (const { id, at, half } of nets)
      assert.ok(
        w.enemies.some((e) => Math.abs(e.x - at[0]) < half[0] && Math.abs(e.z - at[2]) < half[1]) ||
          m.props.some((p) => p.hatch && Math.abs(p.x - at[0]) < half[0] && Math.abs(p.z - at[2]) < half[1]),
        `${m.id} net ${id}: nobody under it`,
      );
    for (const h of [...loads, ...hungUp]) {
      let best = Infinity,
        ground = true;
      for (w.tick = 0; w.tick < 60 / TICK; w.tick += 15) {
        const at = whereHung(w, h);
        ground &&= !['wall', 'void'].includes(m.kind(Math.floor(at.x / m.cell), Math.floor(at.z / m.cell)));
        // (whoever hangs in a pod below it counts, as for the nets: that is where most of them are)
        for (const e of [...w.enemies, ...m.props.filter((p) => p.hatch)]) best = Math.min(best, Math.hypot(e.x - at.x, e.z - at.z));
      }
      assert.ok(ground, `${m.id} ${h.key}: never over a wall`);
      assert.ok(best < HUNG.cargo.hit, `${m.id} ${h.key}: ${best.toFixed(1)} m from the nearest`);
    }
  }
});

test('the counting board: shot off its wall, its three wheels go down the hall and over whoever is in their lane, once', () => {
  const [R] = rollersOf(hall),
    lane = laneOf(hall, R);
  assert.ok(lane.length > 60, 'it rolls for a while');
  const last = lane.at(-1);
  assert.ok(Math.hypot(last.x - R.x, last.z - R.z) > 12, 'a long way');
  const w = createWorld(hall, { seed: 3, difficulty: 'easy' }),
    far = lane[Math.floor(lane.length * 0.8)];
  w.enemies.length = 0;
  Object.assign(w.player, { x: 9, z: 90 });
  const e = spawnEnemy(w, 'tollbearer', far.x, far.z, 0),
    big = spawnEnemy(w, 'bulwark', far.x + 1, far.z + 0.2, 0),
    beside = spawnEnemy(w, 'tollbearer', far.x + ROLL.half + 2.5, far.z, 0),
    hp = big.hp;
  for (const q of [e, big, beside]) q.sleep = true;
  hurtHung(w, hungAt(w, R.x, R.y, R.z + 0.2), 30);
  const seen = run(w, lane.length + 30);
  assert.equal(e.state, 'dead');
  assert.ok(big.state === 'dead' || hp - big.hp <= ROLL.dmg + 1, 'one blow');
  assert.notEqual(beside.state, 'dead', 'the one beside the lane is spared');
  assert.ok(
    seen.some((q) => q.type === 'hung_land' && q.kind === 'drums'),
    'and it breaks at the end',
  );
  assert.ok(ENEMIES.bulwark.hp > 0);
});
