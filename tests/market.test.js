// THE FISH MARKET IS A MACHINE (src/engine/market.js: nets hold, the sluice sweeps, the fish move, the clock rings, 2026-12-24). Each piece is a question of when to shoot,
// so what is held here is what the player has to be able to trust: what it does, to whom, for how long, and that a save in the middle of it comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, spawnEnemy, step } from '../src/engine/world.js';
import { TICK, WEAPONS } from '../src/engine/defs.js';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { NET, heldFor, stateOf, under } from '../src/engine/nets.js';
import { SIDE, sideState, trolleyAt } from '../src/engine/fishrail.js';
import { SLUICE, frontOf, fullK } from '../src/engine/sluice.js';
import { LOT, handK } from '../src/engine/lotclock.js';
import { hungAt, hurtHung } from '../src/engine/falls.js';
import { inProp, isGone } from '../src/engine/smash.js';
import { blockedCircle, hasLOS } from '../src/engine/simcore.js';
import { bulletStop } from '../src/engine/weapons.js';
import { hurtProp } from '../src/engine/smash.js';
import { HARM } from '../src/engine/marksman.js';
import { LAW } from '../src/engine/podbell.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import * as THREE from 'three';
import { mergeStatic } from '../src/render/merge.js';
import { MarketView } from '../src/render/marketview.js';
import { iceSleeper, inTheIce } from '../src/render/icefolk.js';
import { WATCH, makeQuayTower, updateQuayBell } from '../src/render/quaybell.js';
import { loadMapFile } from '../src/engine/harness.js';

// one hall, 2 m a cell: a gutter down x 10..11 (z 2..12) with its flap at (12, 12), a rail along z = 7 m over a deck in the west, the clock at x = 31 m
const row = (s) => s.padEnd(22, '#');
const GRID = ['', ...Array.from({ length: 9 }, () => '#....................'), '#..........####......', '#..........S..#......', ''].map(row);
const MARKET = {
  nets: [{ id: 'n', at: [8, 3.6, 16], half: [1.6, 2.4], rope: [8, 3.4, 21] }],
  rail: { x: [4, 16], z: 7, y: 3.4, deck: 0, n: 2, speed: 2 },
  sluice: { x: [18, 22], z: [3, 22.6], weight: [20, 3, 2.4], flap: [11, 11], out: [25, 23] },
  lot: { dial: [28, 3, 10], r: 1, hall: [31, 3.4, 10], hr: 0.8, roof: 5.5, chains: [-0.6, 0.6], bell: [31, 1.9, 10], door: [14, 11] },
};
const level = (entities = [], more = {}) => ({
  format: 1,
  id: 'MARKET',
  version: 1,
  name: 'Market',
  objective: 'x',
  smash: true,
  cellSize: 2,
  ceilingHeight: 6,
  grid: GRID.map((r, z) => (z === 11 ? r.slice(0, 14) + 'D' + r.slice(15) : r)),
  doors: [{ at: [14, 11], key: 'iron' }],
  secrets: [{ id: 'wave', panel: [11, 11], cells: [[12, 11], [13, 11]], open: 'sea' }], // prettier-ignore
  bell: { first: [18, 2] },
  targets: [{ id: 'bell', at: [2, 2], y: 5, r: 1 }],
  market: MARKET,
  entities: [
    { type: 'player', at: [2, 9], facing: 'east' },
    { type: 'exit', at: [17, 11], id: 'out' },
    { type: 'prop', kind: 'pod', at: [18, 2], hatch: 'tollbearer' },
    { type: 'pickup', kind: 'key_iron', at: [16, 9] },
    ...entities,
  ],
  ...more,
});
const world = (src = level(), difficulty = 'easy') => {
  assert.deepEqual(validateMap(src).errors, []);
  return createWorld(new MapData(src), { seed: 5, difficulty });
};
const run = (w, secs, seen = [], each = null, cmd = { move: [0, 0] }) => {
  for (let i = 0; i < Math.round(secs / TICK); i++) {
    each?.(w);
    step(w, cmd);
    seen.push(...w.events.splice(0));
  }
  return seen;
};
const put = (w, x, z, kind = 'tollbearer', state = 'idle') => Object.assign(spawnEnemy(w, kind, x, z, 0), { state });
const at = (w, x, z) => Object.assign(w.player, { x, z, vx: 0, vz: 0 });
const shoot = (w, p, dmg = 99) => {
  const h = hungAt(w, ...p);
  assert.ok(h, 'there is something to hit at ' + p);
  hurtHung(w, h, dmg);
};
const types = (seen) => seen.map((e) => e.type);
/** the same world out of a save */
const again = (w, src) => {
  const s = parseSave(JSON.stringify(makeSave(w, 'mid-level')));
  assert.ok(s.ok !== false, JSON.stringify(s.errors ?? s.reason));
  const r = loadWorld(s.save ?? s, () => new MapData(src));
  assert.ok(r.world, r.detail ?? 'the save loads');
  return r.world;
};

test('A NET HOLDS: whoever is under it, for five seconds, unhurt; and lets go', () => {
  const w = world(),
    a = put(w, 8, 16),
    b = put(w, 8.6, 17.2),
    out = put(w, 12.5, 16);
  at(w, 4, 22.5);
  shoot(w, [8, 3.4, 21]);
  const seen = run(w, 1);
  assert.deepEqual(seen.find((e) => e.type === 'net_land')?.held, 2);
  assert.ok(heldFor(w, MARKET.nets[0], a) > 4 && heldFor(w, MARKET.nets[0], b) > 4);
  assert.equal(heldFor(w, MARKET.nets[0], out), 0);
  assert.ok(a.hp === b.hp && !(a.hurt > 0), 'it is a question, and not a weapon');
  a.state = b.state = 'chase';
  const x = a.x;
  run(w, 3.5);
  assert.equal(a.x, x, 'still held');
  run(w, 3);
  assert.notEqual(a.x, x, 'and out again');
});
test('it holds the player too, for a second, and only the one who stands under it', () => {
  const w = world();
  at(w, 8, 16);
  shoot(w, [8, 3.6, 16]);
  const seen = run(w, 0.6);
  assert.equal(seen.find((e) => e.type === 'net_land').you, true);
  const x = w.player.x;
  run(w, 0.4, [], null, { move: [0, 1] });
  assert.ok(Math.abs(w.player.x - x) < 0.02 && Math.abs(w.player.z - 16) < 0.02, 'held');
  run(w, 1.4, [], null, { move: [0, 1] });
  assert.ok(Math.hypot(w.player.x - x, w.player.z - 16) > 2, 'free');
  assert.ok(under(MARKET.nets[0], 8, 16) && !under(MARKET.nets[0], 8, 21));
});

test('THE FISH: a side stops a shot, takes a few, falls on heads, and its trolley comes round with a fresh one', () => {
  const w = world(),
    R = MARKET.rail,
    x = trolleyAt(R, 0, w.time).x;
  assert.ok(hungAt(w, x, 1.5, 7), 'in the way');
  assert.equal(hungAt(w, x + SIDE.half[0] + 0.3, 1.5, 7), null, 'and nothing beside it');
  shoot(w, [x, 1.5, 7], SIDE.hp - 5);
  assert.equal(sideState(w, 0).hp, 5);
  const e = put(w, x + 1, 7, 'bellhand');
  at(w, 4, 22.5);
  shoot(w, [x, 3, 7], 1); // its hook: cut at once
  const seen = run(w, 0.6);
  assert.ok(types(seen).includes('side_land') && e.state === 'dead', 'it fell on the head under it');
  assert.equal(hungAt(w, trolleyAt(R, 0, w.time).x, 1.5, 7), null, 'the trolley goes on empty');
  run(w, 7);
  const later = trolleyAt(R, 0, w.time);
  assert.equal(later.lap, 1);
  assert.ok(hungAt(w, later.x, 1.5, 7), 'and comes round again');
  assert.deepEqual(w.market.sides, {}, 'nothing is kept of what is over');
});
test('a side pushes nobody through a wall and never kills by walking', () => {
  const w = world();
  at(w, 9, 7);
  const hp = w.player.hp;
  run(w, 12);
  assert.ok(w.player.hp === hp && w.player.x > 2 && w.player.x < 40 && w.player.z > 2);
});

test('THE SLUICE takes everybody in the gutter out into the harbour, once, and then fills for forty seconds', () => {
  const w = world(),
    inIt = [6, 12, 18].map((z) => Object.assign(put(w, 20, z), { stunT: 9 })), // (asleep on their feet: they stay where they are)
    beside = Object.assign(put(w, 15, 12), { stunT: 99 });
  at(w, 4, 22.5);
  assert.equal(fullK(w), 1);
  shoot(w, MARKET.sluice.weight);
  assert.ok(frontOf(w, 60) > MARKET.sluice.z[0] - 1);
  const seen = run(w, 3.4);
  assert.ok(
    inIt.every((e) => e.state === 'dead'),
    'all three',
  );
  assert.ok(
    inIt.every((e) => Math.hypot(e.x - 25, e.z - 23) < 1.6),
    'and what is left of them lies in the drain',
  );
  assert.notEqual(beside.state, 'dead');
  assert.equal(seen.filter((e) => e.type === 'crushed' && e.by === 'sea').length, 3);
  shoot(w, MARKET.sluice.weight);
  assert.equal(run(w, 0.1).filter((e) => e.type === 'sluice_open').length, 0, 'empty');
  assert.ok(fullK(w) < 0.15);
  run(w, SLUICE.fill - 2);
  assert.equal(fullK(w), 1);
});
test('it does not kill YOU: it takes you through the flap, which no hand opens; and what the sea has torn open stays open', () => {
  const w = world(),
    door = w.doors.find((d) => d.secretId === 'wave');
  at(w, 21, 23);
  w.player.yaw = -Math.PI / 2; // facing it
  const tried = run(w, 0.5, [], null, { move: [0, 0], use: true });
  assert.ok(
    tried.some((e) => e.type === 'door_remote' && e.sea),
    'and it says why',
  );
  assert.equal(door.target, 0, 'a hand does not open it');
  at(w, 20, 8);
  shoot(w, MARKET.sluice.weight);
  const seen = run(w, 5);
  assert.ok(types(seen).includes('washed_up') && types(seen).includes('secret'), types([...new Set(seen)]).join());
  assert.ok(Math.abs(w.player.x - 25) < 0.6 && w.player.hp >= 85 && w.player.hp < 100, `${w.player.x} ${w.player.hp}`);
  run(w, 6);
  assert.equal(door.target, 1, 'torn open, for good');
  // whoever let the sea in and was not in it walks in afterwards (the owner, 2026-12-25, could not)
  const dry = world(),
    hole = dry.doors.find((d) => d.secretId === 'wave');
  at(dry, 4, 22.5);
  shoot(dry, MARKET.sluice.weight);
  run(dry, 8, [], (w) => (w.enemies = []));
  at(dry, 21, 23);
  dry.player.yaw = -Math.PI / 2;
  assert.ok(hole.target === 1 && types(run(dry, 2, [], null, { move: [0, 1] })).includes('secret'));
});

test('THE CLOCK: its hand falls with the toll; the little bell brings the toll NOW, and then it is wound for a while', () => {
  const w = world();
  run(w, LAW.arrive + 3);
  const k = handK(w, LAW.toll);
  assert.ok(k > 0.5 && k < 0.9, `${k}`);
  const n = w.bell.tolls;
  shoot(w, MARKET.lot.bell);
  assert.equal(w.bell.tolls, n + 1);
  assert.equal(handK(w, LAW.toll), 1, 'it starts again from the top');
  shoot(w, MARKET.lot.bell);
  assert.equal(w.bell.tolls, n + 1, 'wound: a dull knock');
  run(w, LOT.rest + 0.1);
  const m = w.bell.tolls;
  shoot(w, MARKET.lot.bell);
  assert.equal(w.bell.tolls, m + 1);
});
test('its two chains: one is a warning, both and it comes down, on them and on you, and the hand stands still for good', () => {
  const w = world(),
    e = put(w, 31.5, 10.5, 'bellhand'),
    [x, y, z] = MARKET.lot.hall;
  at(w, 31, 11.4);
  shoot(w, [x, y + 1.4, z - 0.6]);
  assert.equal(w.market.lot.at, undefined);
  assert.equal(hungAt(w, x, y + 1.4, z - 0.6), null, 'that one is gone');
  shoot(w, [x, y + 1.4, z + 0.6]);
  const seen = run(w, 1);
  assert.ok(types(seen).includes('lot_land') && e.state === 'dead' && w.player.hp < 100);
  assert.equal(hungAt(w, ...MARKET.lot.bell), null, 'no more bell to shoot');
});
test('each chain is tied off at a pillar: a shot at the rope there cuts it, and so does the Marksman, when you stand behind it', () => {
  const lot = { ...MARKET.lot, ties: [[34, 5], [34, 15]] }, // prettier-ignore
    src = level([], { market: { ...MARKET, lot } }),
    w = world(src);
  assert.equal(hungAt(w, 34, 0.3, 5), null, 'the cleat is not the rope');
  shoot(w, [34.1, 1.6, 5]);
  assert.deepEqual(w.market.lot.cut, [0]);
  assert.equal(hungAt(w, 34, 1.6, 5), null, 'cut is cut');
  assert.equal(w.market.lot.stop, undefined);
  bulletStop(w, 38, 2, 12, 33, 1.2, 15.8, HARM).harm();
  assert.ok(w.market.lot.cut.length === 2 && w.market.lot.at === w.tick);
  assert.ok(w.market.lot.stop > 0 && w.market.lot.stop <= 1, 'the hand tells the moment, also after a save');
  assert.equal(again(w, src).market.lot.stop, w.market.lot.stop);
  assert.match(validateMap(level([], { market: { ...MARKET, lot: { ...lot, ties: [[1, 2]] } } })).errors.join(), /ties/);
});
test('in the auction hall there is a place behind each rope from which he cuts it for you', () => {
  const map = loadMapFile('maps/C1E1M03.json'),
    Q = map.market.lot;
  for (const [c, [x, z]] of Q.ties.entries()) {
    let good = 0;
    const w = createWorld(map, { seed: 1, difficulty: 'easy' }),
      spear = map.props.find((p) => p.kind === 'pod' && p.hatch === 'marksman'),
      him = { x: spear.x, y: map.floor(Math.floor(spear.x / 2), Math.floor(spear.z / 2)), z: spear.z }; // (he stands where his pod opened)
    w.enemies.length = 0;
    for (let a = 0; a < 48; a++)
      for (const r of [0.7, 1, 1.4, 2]) {
        const px = x + Math.cos((a * Math.PI) / 24) * r,
          pz = z + Math.sin((a * Math.PI) / 24) * r;
        if (blockedCircle(w, px, pz, 0.32) || !hasLOS(w, him.x, him.z, px, pz)) continue;
        const h = bulletStop(w, him.x, him.y + 1.7, him.z, px, map.floor(Math.floor(px / 2), Math.floor(pz / 2)) + 1.4, pz, HARM);
        if (!h || Math.hypot(h.x - x, h.z - z) > 0.5) continue;
        h.harm();
        good += w.market?.lot?.cut?.includes(c) ? 1 : 0;
        delete w.market;
      }
    assert.ok(good >= 3, `rope ${c}: ${good} places`);
  }
});
for (const [how, act] of [
  ['waits for the hand', () => {}],
  ['opens at once for the little bell', (w) => shoot(w, MARKET.lot.bell)],
  ['opens when the clock is brought down', (w) => [-0.6, 0.6].forEach((c) => shoot(w, [31, 4.8, 10 + c]))],
])
  test(`THE DOOR THAT SAYS SOLD, with its key in your hand, ${how}`, () => {
    const w = world(),
      door = w.doors.find((d) => d.key === 'iron');
    run(w, LAW.arrive + 1);
    at(w, 31.2, 23);
    w.player.yaw = Math.PI / 2;
    run(w, 0.3, [], null, { move: [0, 0], use: true });
    assert.equal(door.target, 0, 'no key');
    w.player.keys.push('iron');
    const seen = run(w, 0.4, [], null, { move: [0, 0], use: true });
    assert.ok(door.target === 0 && types(seen).includes('door_unsold'), 'a key alone does not sell you');
    const t0 = w.time;
    act(w);
    const more = [];
    while (door.target === 0 && w.time < t0 + 20) run(w, TICK, more);
    assert.equal(door.target, 1);
    assert.ok(types(more).includes('lot_sold'));
    const s = w.time - t0;
    assert.ok(how.startsWith('waits') ? s > 3 && s <= LAW.toll + 0.1 : s < 1.2, `${s} s`);
  });

test('a save in the middle of all of it comes back the same; one that nobody could have made does not', () => {
  const src = level(),
    w = world(src);
  put(w, 8, 16);
  put(w, 20, 6);
  at(w, 4, 22.5);
  run(w, 3);
  shoot(w, [8, 3.6, 16]);
  shoot(w, [31, 4.8, 9.4]);
  shoot(w, [trolleyAt(MARKET.rail, 1, w.time).x, 1.5, 7], 9);
  shoot(w, MARKET.sluice.weight);
  run(w, 0.4);
  const b = again(w, src);
  assert.deepEqual(b.market, w.market);
  run(w, 4);
  run(b, 4);
  assert.deepEqual(b.market, w.market);
  assert.deepEqual(b.enemies.map((e) => [e.x, e.z, e.state]), w.enemies.map((e) => [e.x, e.z, e.state])); // prettier-ignore
  for (const broken of [{ nets: { x: { at: 1 } } }, { sides: { 7: { lap: 0, hp: 3 } } }, { sluice: { at: 1e9, n: 0 } }, { lot: { struck: 0, cut: [4] } }]) {
    const s = makeSave(w, 'mid-level');
    s.world.market = broken;
    const r = loadWorld(s, () => new MapData(src));
    assert.match(r.detail ?? '', /the market/, JSON.stringify(broken));
  }
});
test('what a map may say, and a map without a market has none of it', () => {
  const bad = (change) => {
    const s = structuredClone(level());
    change(s);
    return validateMap(s).errors.join('; ');
  };
  assert.match(
    bad((s) => delete s.market.nets[0].rope),
    /net n/,
  );
  assert.match(
    bad((s) => (s.market.rail.n = 40)),
    /rail/,
  );
  assert.match(
    bad((s) => (s.market.sluice.flap = [3, 3])),
    /flap/,
  );
  assert.match(
    bad((s) => (s.market.lot.door = [3, 3])),
    /door/,
  );
  assert.match(
    bad((s) => delete s.smash),
    /market/,
  );
  const s = level();
  delete s.market;
  s.secrets = [{ ...s.secrets[0], open: 'use' }];
  const w = world(s);
  run(w, 3);
  assert.equal(w.market, undefined);
  assert.equal(stateOf(w, MARKET.nets[0]), undefined);
  assert.ok(WEAPONS.flare && NET.hold.easy);
});

// ---- the ice, and the man with the long gun ----
const iced = (more = {}) => ({ type: 'prop', kind: 'ice', at: [6, 4], ...more });
test('THE ICE is taller than you, hides you, stops his bullet, and breaks at the second one', () => {
  const w = world(level([iced({ iced: 'tollbearer' })])),
    p = w.map.props.find((q) => q.kind === 'ice'),
    n = w.stats.total.enemies;
  assert.ok(inProp(w, p, p.x + 0.9, 2.7, p.z - 0.9), 'square, and close to three metres high');
  assert.ok(!hasLOS(w, p.x - 4, p.z, p.x + 4, p.z));
  const shot = () => bulletStop(w, p.x + 6, 1.6, p.z, p.x - 6, 1.4, p.z, HARM);
  assert.ok(Math.abs(shot().x - p.x) < 1.1);
  shot().harm();
  assert.ok(!isGone(w, p));
  shot().harm();
  assert.ok(isGone(w, p), 'cover that lasts for one shot more');
  const e = w.enemies.find((q) => q.group === 'ice');
  assert.ok(e && e.stunT > 1 && w.stats.total.enemies === n + 1, 'somebody was in it, alive, and does not know where it is');
  assert.equal(validateMap(level([{ ...iced({ iced: 'tollbearer' }), kind: 'crate' }])).ok, false);
});
test('WHOEVER IS IN THE ICE COMES OUT OF IT WHOLE: what a stack shows is what slides out, one person at most, never against the next stack', () => {
  let people = 0;
  for (let seed = 1; seed < 400; seed++) {
    const sides = inTheIce(seed);
    assert.ok(!sides[0].includes('sleeper') && !sides[2].includes('sleeper') && sides.filter((s) => s === 'sleeper').length <= 1);
    people += sides.includes('sleeper') ? 1 : 0;
  }
  assert.ok(people > 60 && people < 180, `${people} of 399`);
  const him = new THREE.Box3().setFromObject(iceSleeper(3)),
    size = him.getSize(new THREE.Vector3());
  assert.ok(
    size.x > 0.9 && size.x < 1.6 && size.y < 0.75 && size.z < 1.3 && him.min.y > -0.12,
    'a grown body, curled, on the ground: ' + size.toArray().map((v) => v.toFixed(2)),
  );
  // on the real level: break every stack, and count who lies there; and the same out of a save
  const map = loadMapFile('maps/C1E1M03.json'),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    look = () => new MarketView(new THREE.Scene(), map, { impacts: null, rnd: () => 0.5 }),
    ice = map.props.filter((p) => p.kind === 'ice'),
    asleep = ice.filter((p) => inTheIce(map.props.indexOf(p) + 1, !!p.iced).includes('sleeper')),
    lying = (v) => v.ice.stacks.filter((s) => s.him).map((s) => s.him.position);
  assert.ok(asleep.length >= 4 && ice.filter((p) => p.iced).length === 2);
  const v = look();
  v.update(w, TICK);
  hurtProp(w, asleep[0], 24, 'shot', 1, 0);
  v.update(w, TICK);
  assert.ok(v.ice.stacks.find((s) => s.p === asleep[0]).on, 'struck once: it shows its cracks');
  assert.equal(lying(v).length, 0);
  for (const p of ice) hurtProp(w, p, 999, 'shot', 1, 0);
  for (const e of w.events) if (e.type === 'thaw') v.event(e);
  assert.equal(v.ice.shells.length, 2, 'two of them breathe');
  for (let i = 0; i < 360; i++) {
    w.time += TICK;
    v.update(w, TICK);
  }
  assert.ok(v.ice.shells.length === 0 && v.ice.falls.length === 0, 'the ice has melted');
  assert.equal(lying(v).length, asleep.length);
  for (const [i, p] of lying(v).entries())
    assert.ok(
      Math.hypot(p.x - asleep[i].x, p.z - asleep[i].z) < 1 && Math.abs(p.y - map.floor(Math.floor(p.x / 2), Math.floor(p.z / 2))) < 0.01,
      'at rest on the stones where it stood',
    );
  const later = look();
  later.update(w, TICK);
  assert.deepEqual(lying(later).map((p) => p.toArray().map((n) => +n.toFixed(3))), lying(v).map((p) => p.toArray().map((n) => +n.toFixed(3)))); // prettier-ignore
});
test('HE IS BORED: until he sees you he shoots at the fish, line, stop, bang, and the fish takes it', () => {
  const w = world(level([{ type: 'enemy', kind: 'marksman', at: [16, 3], facing: 'west', job: 'sport' }])),
    e = w.enemies.find((q) => q.kind === 'marksman');
  at(w, 25, 23); // (behind walls)
  const seen = [];
  let aimed = 0;
  run(w, 14, seen, () => (aimed += e.state === 'idle' && e.snipeT >= 0 ? 1 : 0));
  assert.equal(e.state, 'idle', 'he has not noticed');
  const shots = seen.filter((q) => q.type === 'snipe_shot');
  assert.ok(shots.length >= 2 && aimed > 60, `${shots.length} shots`);
  assert.ok(
    shots.every((s) => Math.abs(s.z1 - MARKET.rail.z) < 1 && s.x1 < 16.6),
    'the fish stops it',
  );
  assert.ok(seen.some((q) => q.type === 'side_hit'));
  // and he forgets the fish the moment he has seen you
  at(w, 20, 9);
  run(w, 0.2);
  assert.ok(e.state === 'chase' && e.sport === undefined);
});
test('a fish that is cut down while he aims at it is not aimed at any more', () => {
  const w = world(level([{ type: 'enemy', kind: 'marksman', at: [16, 3], facing: 'west', job: 'sport' }])),
    e = w.enemies.find((q) => q.kind === 'marksman');
  at(w, 25, 23); // (behind walls)
  for (let i = 0; i < 600 && e.sport === undefined; i++) run(w, TICK);
  assert.ok(e.sport !== undefined, 'he picks one');
  const i = e.sport;
  shoot(w, [trolleyAt(MARKET.rail, i, w.time).x, MARKET.rail.y - SIDE.hook / 2, MARKET.rail.z]);
  run(w, TICK * 2);
  assert.ok(e.sport === undefined && !(e.snipeT >= 0));
});
test('and when he shoots at you his bullet does what yours does: the rope of a net, a chain of the clock, a side of fish', () => {
  const w = world(),
    line = (a, b) => bulletStop(w, ...a, ...b, HARM);
  line([14, 3.4, 21], [2, 3.4, 21]).harm();
  assert.ok(stateOf(w, MARKET.nets[0]), 'the net comes down');
  line([31, 4.8, 3], [31, 4.8, 18]).harm();
  assert.deepEqual(w.market.lot.cut, [0]);
  const x = trolleyAt(MARKET.rail, 1, w.time).x;
  line([x + 6, 1.5, 7], [x - 6, 1.5, 7]).harm();
  assert.equal(sideState(w, 1).hp, SIDE.hp - HARM);
  assert.equal(line([14, 1, 14], [16, 1, 14]), null, 'nothing in the way');
});

test('what is merged stays where it stood, also when it already had a place of its own; and a net that is still up is seen, rolled, on its beam', () => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
  g.position.set(10, 5, 3);
  g.rotation.y = 0.7;
  const box = () => (g.updateMatrixWorld(true), new THREE.Box3().setFromObject(g, true).getCenter(new THREE.Vector3())),
    before = box();
  mergeStatic(g);
  assert.ok(box().distanceTo(before) < 1e-6, 'it moved when it was merged');
  // (both nets of level 3 hung 46 m away, up in the sky, and nobody could see them)
  const map = loadMapFile('maps/C1E1M03.json'),
    scene = new THREE.Scene(),
    view = new MarketView(scene, map, { rnd: () => 0.5 });
  scene.updateMatrixWorld(true);
  for (const { n, roll } of view.nets) {
    const at = new THREE.Box3().setFromObject(roll).getCenter(new THREE.Vector3());
    assert.ok(at.distanceTo(new THREE.Vector3(...n.at)) < 0.5, `${n.id}: drawn at ${at.toArray().map((v) => v.toFixed(1))}, hangs at ${n.at}`);
  }
});

test('the light in the mouth of the great bell leans to where you stand, from level 3 on, and never comes out of the bell', () => {
  const b = makeQuayTower(null, null).userData.bell,
    s = { toll: -99, swing: 0 };
  for (const [x, z] of [
    [40, 0],
    [-30, 30],
    [0, -60],
  ]) {
    for (let t = 0; t < 900; t++) updateQuayBell(b, s, (b.seen ?? 0) + 1 / 60, null, { x, y: 1, z });
    const { x: lx, z: lz } = b.lamp.position,
      out = Math.hypot(lx, lz);
    assert.ok(out > 0.8 && out < 1.4, `${out.toFixed(2)} m out of the middle`);
    assert.ok((lx * x + lz * z) / out / Math.hypot(x, z) > 0.99, 'toward the player');
  }
  const was = b.lamp.position.x;
  updateQuayBell(b, s, b.seen + 1, null, null);
  assert.equal(b.lamp.position.x, was, 'on levels 1 and 2 nobody asks it to look');
  assert.deepEqual(WATCH.blind, ['C1E1M01', 'C1E1M02']);
});
