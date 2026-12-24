// What hangs overhead and comes down, and the barrels that burn (src/engine/falls.js), on a small level made for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { createWorld, step } from '../src/engine/world.js';
import { HUNG, TAR, blastHung, hungAt, hungOf, hurtHung } from '../src/engine/falls.js';
import { hurtProp, isGone, smashErrors } from '../src/engine/smash.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';

const CMD = { mx: 0, mz: 0, yaw: 0, pitch: 0 };
const level = (entities = [], more = {}) => ({
  format: 1,
  id: 'FALLS',
  version: 1,
  name: 'Falls',
  objective: 'x',
  smash: true,
  cellSize: 2,
  ceilingHeight: 3.6,
  grid: ['####################', ...Array.from({ length: 10 }, () => '#..................#'), '####################'],
  entities: [{ type: 'player', at: [2, 5], facing: 'east' }, { type: 'exit', at: [18, 10], id: 'out' }, ...entities],
  ...more,
});
const world = (src, difficulty = 'normal') => {
  const v = validateMap(src);
  assert.deepEqual(v.errors, []);
  return createWorld(new MapData(src), { seed: 5, difficulty });
};
const reload = (w) => {
  const p = parseSave(JSON.stringify(makeSave(w, 'mid-level')));
  assert.ok(p.ok, p.error);
  const r = loadWorld(p.save, () => w.map);
  assert.ok(r.ok, r.error);
  return r.world;
};
const run = (w, n, seen = []) => {
  for (let i = 0; i < n; i++) {
    step(w, { ...CMD });
    seen.push(...w.events.splice(0));
  }
  return seen;
};

test('a lamp that is shot falls on whoever stands under it, once, and leaves burning oil', () => {
  const w = world(
    level([
      { type: 'prop', kind: 'lamp', at: [10, 5] },
      { type: 'enemy', kind: 'tollbearer', at: [10, 5], facing: 'east' },
    ]),
  );
  const [h] = hungOf(w.map);
  assert.equal(h.kind, 'lamp');
  hurtHung(w, hungAt(w, h.x, h.y, h.z), 1);
  const seen = run(w, 60).map((e) => e.type);
  for (const t of ['hung_cut', 'hung_land', 'crushed', 'burn']) assert.ok(seen.includes(t), t + ' of ' + seen.join());
  assert.equal(w.enemies[0].state, 'dead');
  assert.equal(hungAt(w, h.x, h.y, h.z), null, 'it hangs there no more');
  assert.equal(seen.filter((t) => t === 'hung_land').length, 1);
});

test("a crane's load: the cable drops it at one shot, the cases take more; it crushes, smashes what is under it and leaves supplies", () => {
  const src = level(
      [
        { type: 'enemy', kind: 'tollbearer', at: [10, 5], facing: 'east' },
        { type: 'enemy', kind: 'tollbearer', at: [15, 9], facing: 'east' },
        { type: 'prop', kind: 'crate', at: [11, 5] },
      ],
      { scenery: [{ kind: 'crane', at: [10 - HUNG.cargo.x / 2, 5], load: true }] },
    ),
    w = world(src),
    [h] = hungOf(w.map);
  assert.ok(Math.abs(h.x - 21) < 1e-6 && Math.abs(h.z - 11) < 1e-6);
  hurtHung(w, hungAt(w, h.x, h.y, h.z), 10);
  assert.equal(w.smash.falls[h.key].hp, HUNG.cargo.hp - 10);
  const cable = hungAt(w, h.x, h.y + 3, h.z);
  assert.ok(cable.cut);
  hurtHung(w, cable, 1);
  const picks = w.pickups.length;
  run(w, 80);
  assert.equal(w.enemies[0].state, 'dead');
  assert.notEqual(w.enemies[1].state, 'dead');
  assert.ok(isGone(w, w.map.props[0]) && w.pickups.length > picks);
});

test('it hurts the player who stands under it: a cost, never a death from full health, and least on Easy', () => {
  const lost = ['easy', 'normal', 'hard'].map((d) => {
    const w = world(level([], { scenery: [{ kind: 'crane', at: [2 - HUNG.cargo.x / 2, 5], load: true }] }), d),
      [h] = hungOf(w.map);
    hurtHung(w, { h, cut: true }, 1);
    run(w, 80);
    return 100 - w.player.hp;
  });
  assert.ok(lost[0] > 10 && lost[0] < lost[1] && lost[1] < lost[2] && lost[2] < 60, lost.join());
});

test('a tar barrel: a scratch lights it, it bursts in its own time, and sets off the one beside it', () => {
  const w = world(level([10, 11].map((x) => ({ type: 'prop', kind: 'barrel', at: [x, 5], volatile: true }))));
  const [a, b] = w.map.props;
  hurtProp(w, a, 3, 'shot', 1, 0);
  assert.ok(!isGone(w, a));
  run(w, TAR.slow - 2);
  assert.ok(!isGone(w, a), 'still burning');
  const seen = run(w, 4);
  assert.ok(isGone(w, a) && seen.some((e) => e.type === 'explode'));
  assert.ok(!isGone(w, b));
  run(w, TAR.chain + 2);
  assert.ok(isGone(w, b));
  assert.equal(w.smash.fuse, undefined);
});

test('a hard hit sends a tar barrel up at once, and it kills what stands beside it', () => {
  const w = world(
    level([
      { type: 'prop', kind: 'barrel', at: [10, 5], volatile: true },
      { type: 'enemy', kind: 'tollbearer', at: [11, 5], facing: 'east' },
    ]),
  );
  hurtProp(w, w.map.props[0], 60, 'shot', 1, 0);
  run(w, TAR.quick + 2);
  assert.equal(w.enemies[0].state, 'dead');
});

test('a save keeps what is falling and what is burning, and a damaged one is refused', () => {
  const src = level([
      { type: 'prop', kind: 'lamp', at: [10, 5] },
      { type: 'prop', kind: 'barrel', at: [14, 5], volatile: true },
    ]),
    w = world(src);
  hurtHung(w, { h: hungOf(w.map)[0], cut: true }, 1);
  hurtProp(w, w.map.props[1], 3, 'shot', 1, 0);
  run(w, 5);
  const back = reload(w);
  assert.deepEqual(back.smash, w.smash);
  run(w, 200);
  run(back, 200);
  assert.deepEqual(back.smash, w.smash);
  const S = { hp: {}, gone: [] };
  for (const bad of [
    { ...S, falls: { 'lamp:9': { at: 1 } } },
    { ...S, falls: { 'lamp:0': { at: 99 } } },
    { ...S, falls: { 'lamp:0': { at: 3, down: 1 } } },
    { ...S, falls: [] },
    { ...S, fuse: { 0: 5 } },
    { ...S, fuse: { 1: 5000 } },
  ])
    assert.notDeepEqual(smashErrors(w.map, bad, 10), [], JSON.stringify(bad));
  assert.deepEqual(smashErrors(w.map, { ...S, falls: { 'lamp:0': { at: 3, down: 9 } }, fuse: { 1: 50 } }, 10), []);
});

test('the marks of a map source are checked', () => {
  for (const [ent, more] of [
    [[{ type: 'prop', kind: 'crate', at: [10, 5], volatile: true }], {}],
    [[{ type: 'prop', kind: 'barrel', at: [10, 5], volatile: true, supply: true }], {}],
    [[{ type: 'enemy', kind: 'gaunt', at: [10, 5], job: 'knit' }], {}],
    [[], { scenery: [{ kind: 'boat', at: [3, 3], load: true }] }],
  ])
    assert.equal(validateMap(level(ent, more)).ok, false);
});

// (2026-12-24: the shed where the scattergun lies has one thing in it nobody forgets, and it hung there for nothing)
test('a skeleton on its wires: one fair shot, all ten metres of it, on whoever is under any part; beside it nobody is touched', () => {
  const at = [[8, 5], [12, 5], [10, 7], [14, 5]], // prettier-ignore
    w = world(
      level(
        at.map((q) => ({ type: 'enemy', kind: 'tollbearer', at: q, facing: 'east' })),
        { bones: [{ id: 'whale', at: [21, 3.2, 11], long: 10 }] },
      ),
    );
  assert.equal(hungOf(w.map).length, 1);
  assert.equal(hungAt(w, 21, 1.6, 11), null, 'a shot at a head goes under it');
  assert.equal(hungAt(w, 27.5, 3.2, 11), null, 'past its tail');
  for (const x of [16.5, 21, 25.5]) assert.ok(hungAt(w, x, 3.2, 11), 'its nose, its ribs and its tail are all of it');
  hurtHung(w, hungAt(w, 25.5, 3.2, 11), 27);
  const seen = run(w, 60);
  assert.deepEqual(w.enemies.map((e) => e.state === 'dead'), [true, true, false, false]); // prettier-ignore
  assert.equal(seen.filter((e) => e.type === 'hung_land' && e.kind === 'bones').length, 1);
  assert.equal(seen.filter((e) => e.type === 'crushed' && e.by === 'bones').length, 2);
  assert.equal(hungAt(w, 21, 3.2, 11), null, 'it hangs there no more');
  assert.equal(reload(w).smash.falls['bones:whale'].down, w.smash.falls['bones:whale'].down);
});
test('the bones fall when the player says so: a flare that bursts on somebody a few steps away leaves them up, one that bursts on them does not', () => {
  const w = world(level([], { bones: [{ id: 'whale', at: [21, 3.2, 11], long: 10 }] })),
    def = { splash: 4.4, splashDamage: 100, direct: 30 };
  for (let i = 0; i < 3; i++) blastHung(w, 14.5, 0.9, 8, def);
  assert.ok(hungAt(w, 21, 3.2, 11), 'three bursts on the floor beside it');
  assert.equal(w.smash?.falls, undefined, 'not a splinter off it');
  blastHung(w, 18, 2.9, 11, def);
  assert.equal(hungAt(w, 21, 3.2, 11), null);
});
test('it does not know whose side you are on: under it the player is hurt, least on Easy, and lives', () => {
  const hp = ['easy', 'normal', 'hard'].map((d) => {
    const w = world(level([], { bones: [{ id: 'whale', at: [10, 3.2, 11], long: 10 }] }), d);
    hurtHung(w, hungAt(w, 8, 3.2, 11), 27);
    run(w, 60);
    return w.player.hp;
  });
  assert.ok(hp[0] > hp[1] && hp[1] > hp[2] && hp[2] > 40 && hp[0] < 100, hp.join());
});
test('the shed of Marrow Quay: the bones hang where they are drawn, and from the gun you can bring them down on what comes for you', async () => {
  const { loadMapFile } = await import('../src/engine/harness.js'),
    { WORKS } = await import('../src/render/quayworks.js'),
    m = loadMapFile('maps/C1E1M01.json'),
    [b] = m.bones,
    drawn = WORKS.C1E1M01.heroes.find((H) => H.kind === 'whale');
  assert.deepEqual([b.at, b.long], [drawn.at, drawn.len]);
  const w = createWorld(m, { seed: 1, difficulty: 'easy' }),
    shed = w.enemies.filter((e) => e.group === 'shed');
  // both of them come from beyond it: the way from each to the gun goes under the bones
  for (const e of shed) {
    const k = (b.at[2] - e.z) / (13 - e.z),
      x = e.x + (45 - e.x) * k;
    assert.ok(k > 0 && k < 1 && Math.abs(x - b.at[0]) < b.long / 2, `${e.kind} at ${e.x},${e.z}`);
  }
});
