// WHAT IS NEW IN THE FISH MARKET (2026-12-25; engine/fishrail.js, shops.js; render/marketrooms.js): a rail through the smokehouse whose fish hide what walks behind
// them from your eyes, a shop whose shutter a red weight pulls up, and the room the fish come out of, which counts as a secret for whoever goes in against them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, drainEvents, spawnEnemy, step, wakeEnemy } from '../src/engine/world.js';
import { TICK } from '../src/engine/defs.js';
import { cellSolid } from '../src/engine/simcore.js';
import { SIDE, fishBetween, hurtSide, railErrors, railsOf, sideAt, trolleyAt, trolleys } from '../src/engine/fishrail.js';
import { hungAt, hurtHung } from '../src/engine/falls.js';
import { watched } from '../src/engine/gaze.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { MarketView } from '../src/render/marketview.js';
import { marketSounds } from '../src/audio/marketsounds.js';
import * as THREE from 'three';
import { texProxy } from './stubs.js';

const map = loadMapFile('maps/C1E1M03.json'),
  M = map.market,
  [smoke] = M.rails,
  idle = { move: [0, 0], yaw: 0, pitch: 0 },
  empty = (seed = 2) => {
    const w = createWorld(map, { seed, difficulty: 'easy' });
    w.enemies.length = 0;
    w.player.godMode = true;
    return w;
  },
  stand = (w, x, z, yaw = 0) => Object.assign(w.player, { x, z, y: map.floor(Math.floor(x / 2), Math.floor(z / 2)), yaw, pitch: 0, vx: 0, vz: 0 }),
  run = (w, n, each) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      each?.(w);
      step(w, idle);
      out.push(...drainEvents(w));
    }
    return out;
  },
  indoor = () => trolleys(map).filter((h) => h.R === smoke);

test('a rail may run north or south: its fish stop a shot, fall on heads and come round again like the others', () => {
  assert.equal(trolleys(map).length, M.rail.n + smoke.n);
  const w = empty(),
    h = indoor().find((q) => Math.abs(trolleyAt(smoke, q.k, 0).z - 83) < 2.5),
    p = trolleyAt(smoke, h.k, w.time);
  assert.equal(p.x, smoke.x);
  assert.equal(sideAt(w, p.x + 0.5, 2, p.z)?.h, h, 'a door’s width of fish, across the aisle');
  assert.equal(sideAt(w, p.x + SIDE.half[1] + 0.05, 2, p.z), null);
  assert.equal(sideAt(w, p.x, 2, p.z + SIDE.half[0] + 0.05), null, 'and thin along it');
  const e = Object.assign(spawnEnemy(w, 'gaunt', p.x, p.z, 0), { state: 'idle' });
  hurtSide(w, h, 99, false);
  const seen = run(w, 40);
  assert.ok(seen.some((q) => q.type === 'side_land') && e.state === 'dead', 'the Gaunt under it is dead');
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => map).world;
  assert.deepEqual(back.market.sides, w.market.sides, 'a save remembers it where it fell');
  run(w, Math.ceil(14 / smoke.speed / TICK));
  assert.equal(w.market.sides[h.i], undefined, 'round again with a fresh one');
});

test('WHAT WALKS BEHIND A FISH IS OUT OF YOUR SIGHT, and a Gaunt knows it; cut the fish down and you see', () => {
  const w = empty();
  stand(w, smoke.x, 77.4, Math.PI); // (south, down the aisle)
  const h = indoor()
      .map((q) => ({ q, z: trolleyAt(smoke, q.k, w.time).z }))
      .filter((o) => o.z > 79)
      .sort((a, b) => a.z - b.z)[0],
    far = h.z + 1.6;
  assert.ok(fishBetween(w, w.player.y, w.player.x, w.player.z, smoke.x, far));
  assert.ok(!watched(w, smoke.x, far), 'behind the fish');
  assert.ok(!watched(w, smoke.x, h.z + 1.6) && watched(w, smoke.x + 2.6, far), 'beside it one sees (this can fail)');
  assert.ok(!fishBetween(w, 5, w.player.x, w.player.z, smoke.x, far), 'and from another floor it hides nobody');
  hurtSide(w, h.q, 99, true);
  const next = indoor().some((q) => q !== h.q && trolleyAt(smoke, q.k, w.time).z > h.z && trolleyAt(smoke, q.k, w.time).z < far);
  assert.ok(next || watched(w, smoke.x, far), 'cut down, it hides nothing');
});
test('so in the smokehouse a Gaunt gets to you sooner with the fish going by than without them', () => {
  const secs = (fish, seed) => {
    const w = empty(seed);
    stand(w, smoke.x, 77.4, Math.PI);
    const e = spawnEnemy(w, 'gaunt', smoke.x, 88.6, 0);
    wakeEnemy(w, e, false, true);
    for (let i = 0; i < 900; i++) {
      w.player.yaw = Math.atan2(-(e.x - w.player.x), -(e.z - w.player.z)); // (you never take your eyes off it)
      if (!fish) for (const h of indoor()) hurtSide(w, h, 99, true);
      if (Math.hypot(e.x - w.player.x, e.z - w.player.z) < 6) return i * TICK;
      run(w, 1);
      e.hp = 99; // (what falls when a side is cut would kill it)
    }
    return 15;
  };
  let [a, b] = [0, 0];
  for (let s = 1; s <= 8; s++) [a, b] = [a + secs(true, s), b + secs(false, s)];
  assert.ok(a < b * 0.9, `with fish ${(a / 8).toFixed(2)} s, without ${(b / 8).toFixed(2)} s`);
});

test('THE HALF-SHUT SHOP: its red weight, a hand at the shutter or a shot into it pulls it up, and up it stays', () => {
  const s = map.secrets.find((q) => q.look === 'shop'),
    [wx, wy, wz] = M.shops[0].weight,
    w = empty();
  stand(w, 77, 17);
  Object.assign(w.player, { weapons: ['flare', 'scattergun', 'rivet'], weapon: 'scattergun' });
  w.player.ammo.shell = 40;
  for (const cmd of [{ use: true }, { fire: true }]) {
    const v = empty(),
      heard = [];
    stand(v, 77, 15.2);
    v.player.yaw = 0;
    Object.assign(v.player, { weapons: ['scattergun'], weapon: 'scattergun' });
    v.player.ammo.shell = 40;
    for (let i = 0; i < 90; i++) {
      step(v, { ...idle, ...(i < 3 ? cmd : {}) });
      heard.push(...drainEvents(v));
    }
    assert.equal(heard.filter((e) => e.type === 'shop_open').length, 1, JSON.stringify(cmd));
    assert.ok(!cellSolid(v, ...s.panel));
  }
  assert.ok(cellSolid(w, ...s.panel), 'left alone, it stays where it is');
  const hung = hungAt(w, wx, wy, wz);
  assert.ok(hung, 'the weight is there to be hit');
  hurtHung(w, hung, 9);
  const heard = run(w, 120);
  assert.equal(heard.filter((e) => e.type === 'shop_open').length, 1);
  assert.ok(!cellSolid(w, ...s.panel), 'the way in is open');
  assert.equal(hungAt(w, wx, wy, wz), null, 'and the weight has dropped');
  assert.ok(!heard.some((e) => e.type === 'secret'), 'one has to go in');
  stand(w, 77, 11);
  assert.ok(run(w, 3).some((e) => e.type === 'secret' && e.id === s.id));
  run(w, 60 * 20);
  assert.ok(!cellSolid(w, ...s.panel), 'it does not shut behind you');
});

test('THE ROOM THE FISH COME OUT OF counts for whoever stands in it, not for whoever looks in; and nobody is held in its hole', () => {
  const w = empty();
  stand(w, 25, 19);
  assert.ok(!run(w, 5).some((e) => e.type === 'secret'), 'before the hole');
  stand(w, 21, 19);
  assert.ok(!run(w, 5).some((e) => e.type === 'secret'), 'in the hole');
  stand(w, 17, 21.4);
  assert.ok(
    run(w, 5).some((e) => e.type === 'secret' && e.id === 'gutters'),
    'and in the room',
  );
  // whoever stands still in the way is carried out on to the deck, unhurt, and not into a wall
  stand(w, 21, 19);
  const hp = w.player.hp;
  run(w, 60 * 8);
  assert.ok(w.player.x > 22 && w.player.hp === hp, `carried out: x ${w.player.x.toFixed(1)}`);
});

test('what a map may say about rails and shops', () => {
  assert.equal(railsOf({}).length, 0);
  assert.deepEqual(railErrors(M), []);
  for (const bad of [
    { ...M, rail: null },
    { ...M, rails: [{ ...smoke, z: [80, 80] }] },
    { ...M, rails: [{ ...smoke, n: 40 }] },
    { ...M, rails: [{ ...smoke, x: 'a' }] },
  ])
    assert.ok(railErrors(bad).length, JSON.stringify(bad.rails));
});

test('drawn: the shutter hangs 70 cm off the boards, the weight goes down with it, every fish that comes out lifts the leather', () => {
  const lvl = buildLevel(map, texProxy()),
    leaf = lvl.doorViews.get(map.secrets.find((q) => q.look === 'shop').panel.join()),
    box = new THREE.Box3().setFromObject(leaf);
  assert.ok(box.min.y - 2.5 > 0.6 && box.min.y - 2.5 < 0.8, `its foot at ${(box.min.y - 2.5).toFixed(2)} m`);
  const v = new MarketView(new THREE.Scene(), map, { impacts: null, rnd: () => 0.5 }),
    w = empty();
  v.update(w, TICK, 0, false);
  const y0 = v.shops[0].ball.position.y;
  hurtHung(w, hungAt(w, ...M.shops[0].weight), 9);
  let [lo, hi] = [9, -9];
  for (let i = 0; i < 300; i++) {
    run(w, 1);
    v.update(w, TICK, 0, false);
    lo = Math.min(lo, v.curtain.strips[2].rotation.z);
    hi = Math.max(hi, v.curtain.strips[2].rotation.z);
  }
  assert.ok(v.shops[0].ball.position.y < y0 - 1);
  assert.ok(hi > 0.9 && lo < 0.2, `the leather swings from ${lo.toFixed(2)} to ${hi.toFixed(2)}`);
});

test('heard: the leather slaps once for every fish that comes out, near it, and not across the market', () => {
  const heard = (x, z, secs) => {
    const w = empty(),
      A = { play: (id) => id === 'side_slap' && n++ };
    let n = 0;
    stand(w, x, z);
    for (let i = 0; i < secs / TICK; i++) {
      Object.assign(w.player, { x, z });
      run(w, 1);
      marketSounds(A, w, M);
    }
    return n;
  };
  const every = (M.rail.x[1] - M.rail.x[0]) / M.rail.speed / M.rail.n;
  assert.ok(Math.abs(heard(25, 23, every * 4) - 4) <= 1, `${heard(25, 23, every * 4)} in the time of four`);
  assert.equal(heard(60, 21, every * 4), 0);
});
