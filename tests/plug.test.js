// THE PLUG (src/engine/plug.js, the Drowned Chandlery): one hook, and the water of a whole level goes for good. Too deep to wade is a wall until it is not. And the
// lamp's shock in the water: everybody in the SAME water, nobody safer for standing close.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMap, validateMap } from '../src/engine/mapformat.js';
import { createWorld, spawnEnemy, step, drainEvents } from '../src/engine/world.js';
import { deepAt, fxAt } from '../src/engine/terrain.js';
import { waterAt, waterNow } from '../src/engine/tide.js';
import { hungAt, hurtHung } from '../src/engine/falls.js';
import { distanceField } from '../src/engine/nav.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { ENEMIES, TICK, WEAPONS } from '../src/engine/defs.js';
import { pullPlug, pumpAt, swingHook } from '../src/engine/plug.js';
import { loadMapFile } from '../src/engine/harness.js';
import * as THREE from 'three';
import { BlackWater } from '../src/render/blackwater.js';
import { Sight } from '../src/render/sight.js';
import { noise, wakeEnemy } from '../src/engine/world.js';

const idle = (o = {}) => ({
  move: [0, 0],
  yaw: 0,
  pitch: 0,
  fire: false,
  aim: false,
  sprint: false,
  use: false,
  weapon: null,
  weaponStep: 0,
  map: false,
  ...o,
});
/**
 * a cellar: x 1..6 knee deep (floor 3 m, water 3.5), x 7..9 a dry ledge (4 m), x 10..18 a cistern whose floor goes down half a metre a cell from 3.5 to 0, and
 * a wall (row 4) with a knee deep passage behind it
 */
const cellar = (over = {}) => {
  const W = 22,
    H = 7,
    grid = [],
    heights = [];
  for (let z = 0; z < H; z++) {
    let g = '',
      h = '';
    for (let x = 0; x < W; x++) {
      g += x === 0 || z === 0 || x === W - 1 || z === H - 1 || z === 4 ? '#' : ':';
      h += x >= 10 ? String(Math.max(0, 17 - x)).replace('0', '.') : x >= 7 ? '8' : '6';
    }
    grid.push(g);
    heights.push(h);
  }
  return {
    format: 1, id: 'T1', version: 1, name: 'Cellar', cellSize: 2, grid, heights, doors: [], secrets: [], smash: true,
    tide: { levels: [[0, 3.5], [14, 0]], plug: { hook: [16, 5.4, 3], switch: 'plug' } },
    entities: [
      { type: 'player', at: [2, 2] },
      { type: 'exit', at: [20, 2], dest: 'next' },
      { type: 'switch', id: 'plug', at: [8, 1], wall: 'north', once: true, do: [{ shake: 1 }] },
    ],
    ...over,
  }; // prettier-ignore
};
const world = (src = cellar(), o = {}) => createWorld(parseMap(src), { seed: 3, ...o });
const run = (w, s, cmd = idle()) => {
  for (let i = 0; i < s / TICK; i++) step(w, cmd);
};

test('the map is sound, and a plug without a switch, with a loop, or whose water rises is refused', () => {
  const ok = validateMap(cellar());
  assert.deepEqual(ok.errors ?? [], []);
  const bad = (tide, re) => {
    const v = validateMap(cellar({ tide: { ...cellar().tide, ...tide } }));
    assert.ok(!v.ok && v.errors.some((e) => re.test(e)), re + ': ' + v.errors);
  };
  bad({ plug: { hook: [16, 5, 3], switch: 'nothing' } }, /no switch/);
  bad({ levels: [[0, 1], [14, 3]] }, /only falls/); // prettier-ignore
  bad({ levels: [[0, 3], [14, 3]], loop: 40 }, /does not come back/); // prettier-ignore
});

test('the water stands still until the hook is hit; then it goes in fourteen seconds, and stays away', () => {
  const w = world();
  run(w, 20);
  assert.equal(waterNow(w), 3.5, 'the clock of the level does not move it');
  assert.equal(fxAt(w, 4, 5), 'w', 'knee deep');
  const hook = hungAt(w, 16, 5.4, 3);
  assert.ok(hook, 'a shot finds the hook');
  drainEvents(w);
  hurtHung(w, hook, 1);
  assert.ok(w.switchState.plug.used, 'and the switch of the map is thrown with it');
  assert.equal(hungAt(w, 16, 5.4, 3), null, 'once');
  run(w, 7);
  assert.ok(Math.abs(waterNow(w) - 1.75) < 0.05, 'half way: ' + waterNow(w));
  assert.equal(fxAt(w, 4, 5), null, 'the cellar is dry');
  run(w, 30);
  assert.equal(waterNow(w), 0);
  const said = drainEvents(w).map((e) => e.type);
  assert.equal(said.filter((t) => t === 'plug_pull').length, 1);
  assert.equal(said.filter((t) => t === 'plug_dry').length, 1);
});

test('pulled by hand, or struck with a fist, it is the same hook', () => {
  const hand = world();
  Object.assign(hand.player, { x: 17, z: 3, y: 4 });
  hand.switchState.plug.used = true;
  step(hand, idle());
  assert.ok(hand.plug, 'by hand');
  const fist = world();
  Object.assign(fist.player, { x: 14.6, z: 3, y: 4, yaw: -Math.PI / 2, weapon: 'fists', switchT: 0 });
  fist.player.weapons = [...new Set([...(fist.player.weapons ?? []), 'fists'])];
  for (let i = 0; i < 60 && !fist.plug; i++) step(fist, idle({ fire: i % 20 < 4 }));
  assert.ok(fist.plug, 'with a fist');
});

test('water too deep to wade is a wall for whoever walks, nobody finds a way through it, and it opens step by step as it sinks', () => {
  const w = world();
  assert.equal(deepAt(w, 12, 2), false, 'one metre: she wades');
  assert.equal(deepAt(w, 14, 2), true, 'two metres: she does not');
  Object.assign(w.player, { x: 19, z: 5, y: 4, yaw: -Math.PI / 2 });
  run(w, 4, idle({ move: [0, 1] }));
  const stopped = w.player.x;
  assert.ok(stopped > 22 && stopped < 27, 'she wades in as far as it lets her: ' + stopped);
  assert.ok(distanceField(w, 8, 2)[2 * 22 + 18] < 0, 'no way back from the far side');
  hurtHung(w, hungAt(w, 16, 5.4, 3), 1);
  run(w, 15);
  assert.ok(distanceField(w, 18, 2)[2 * 22 + 8] > 0, 'a way now');
  run(w, 4, idle({ move: [0, 1] }));
  assert.ok(w.player.x > 36, 'and she walks it: ' + w.player.x);
});

test('what flies stays over the water and sinks with it', () => {
  const w = world(),
    g = spawnEnemy(w, 'gill', 33, 5);
  assert.ok(g.y >= 3.5, 'over it: ' + g.y);
  run(w, 0.5);
  assert.ok(g.y >= 3.5, 'and still: ' + g.y);
  g.stunT = 1e9;
  hurtHung(w, hungAt(w, 16, 5.4, 3), 1);
  run(w, 16);
  assert.ok(g.y < 2, 'down with it: ' + g.y);
});

test('saved in the middle of it, the rest runs out the same; an impossible plug is refused', () => {
  const w = world();
  hurtHung(w, hungAt(w, 16, 5.4, 3), 1);
  run(w, 5);
  const back = (spoil = () => {}) => {
    const s = parseSave(JSON.stringify(makeSave(w, 'mid-level')));
    assert.ok(s.ok, s.reason);
    spoil(s.save.world);
    return loadWorld(s.save, () => w.map);
  };
  const again = back();
  assert.ok(again.ok, again.reason);
  const b = again.world;
  assert.equal(waterNow(b), waterNow(w));
  run(w, 3);
  run(b, 3);
  assert.equal(waterNow(b), waterNow(w));
  assert.equal(back((q) => (q.plug = { at: 1e9 })).ok, false, 'a plug pulled in the future');
});

test('the lamp in the water: a crowd that stands close gets no less than one who stands alone, and a wall keeps it out', () => {
  const w = world(cellar(), { carry: { hp: 1e5, armor: 0, ammo: { cell: 60 }, weapons: ['flare', 'arc'] } });
  Object.assign(w.player, { x: 17, z: 3, y: 4, yaw: Math.PI / 2, weapon: 'arc', switchT: 0 });
  const put = (x, z) => Object.assign(spawnEnemy(w, 'tollbearer', x, z), { hp: 1000, stunT: 1e9 }),
    close = [put(12.4, 3), put(11.2, 4.4), put(10, 3), put(8.8, 4.4), put(7.6, 3), put(6.4, 4.4)],
    away = put(3, 3),
    next = put(11, 11); // behind the wall, four metres off
  for (let i = 0; i < 90; i++) step(w, idle({ fire: true }));
  step(w, idle());
  const lost = (e) => Math.round(1000 - e.hp),
    full = WEAPONS.arc.charge.damage * WEAPONS.arc.water.mult;
  assert.deepEqual(close.map(lost), close.map(() => full), 'every one of the crowd'); // prettier-ignore
  assert.equal(lost(away), full, 'and the one at the end of the cellar');
  assert.equal(lost(next), 0, 'but not the one behind the wall');
  assert.ok(full > ENEMIES.tollbearer.hp, 'which is the end of a Tollbearer');
});

test('a fist finds the hook from right under it, whichever way she faces; and not with her back to it from a step away', () => {
  for (const yaw of [0, 1.6, 3.1, 4.7]) {
    const w = world();
    Object.assign(w.player, { x: 16, z: 3, y: 4, yaw });
    assert.ok(swingHook(w, 1.8), 'standing on it, facing ' + yaw);
  }
  const w = world();
  Object.assign(w.player, { x: 16, z: 4.5, y: 4, yaw: Math.PI });
  assert.equal(swingHook(w, 1.8), false, 'her back to it');
});

const shipped = () => createWorld(loadMapFile('maps/C1E1M04.json'), { seed: 1, difficulty: 'easy' });
test('nobody pumps a cellar that is dry', () => {
  const w = shipped();
  assert.ok(pumpAt(w).works, 'they pump as long as there is water');
  pullPlug(w);
  assert.ok(pumpAt(w).works, 'and while it runs out');
  w.tick += Math.ceil(20 / TICK);
  assert.equal(pumpAt(w).works, false, 'then there is nothing left to pump');
});

test('a Gaunt that has come up the stair round the pool does not run, circle, leap or hop back into it', () => {
  const w = shipped();
  Object.assign(w, { plug: { at: 0 }, tick: 2000, bell: null });
  w.enemies.length = 0;
  Object.assign(w.player, { x: 121, z: 27, y: w.map.floor(60, 13), hp: 1e6 });
  wakeEnemy(w, spawnEnemy(w, 'gaunt', 121, 35), false, true);
  const e = w.enemies[0];
  let top = 0;
  for (let i = 0; i < 40 / TICK; i++) {
    if (i % 60 === 0) noise(w, w.player.x, w.player.z, 30);
    step(w, idle());
    drainEvents(w);
    top = Math.max(top, e.y);
    assert.ok(e.y > top - 1.2, `fell ${(top - e.y).toFixed(1)} m at ${(i * TICK).toFixed(1)} s`);
  }
  assert.ok(w.stats.damageTaken > 0, 'and it gets there');
});

test('a hollow in the floor keeps its water when all the rest has gone: it wets, it carries the shock, it is drawn, and it never stops anybody', () => {
  const src = cellar();
  src.heights = src.heights.map((h, z) => (z === 2 ? h.slice(0, 3) + '44' + h.slice(5) : h)); // two squares a metre lower than the cellar
  src.tide.keep = [{ rect: [3, 2, 4, 2], y: 2.6 }];
  assert.deepEqual(validateMap(src).errors ?? [], []);
  const w = world(src);
  assert.equal(fxAt(w, 7, 5), 'w');
  hurtHung(w, hungAt(w, 16, 5.4, 3), 1);
  run(w, 20);
  assert.equal(waterAt(w, 3, 2), 2.6);
  assert.equal(fxAt(w, 7, 5), 'w', 'still wet');
  assert.equal(fxAt(w, 11, 5), null, 'and nowhere else');
  assert.equal(deepAt(w, 3, 2), false, 'nobody drowns in a puddle');
  for (const [keep, re] of [
    [[{ rect: [3, 2, 4, 2] }], /tide.keep/],
    [[{ rect: [3, 2, 4, 2], y: 9 }], /lower than the water that goes/],
  ])
    assert.ok(validateMap({ ...src, tide: { ...src.tide, keep } }).errors.some((e) => re.test(e)));
});

test('the Chandlery: one black puddle is left under the hoist, drawn as well as wet, and the lamp still likes it', () => {
  const w = shipped(),
    [x, z] = [38, 20],
    b = new BlackWater(w.map, [124, 40]),
    see = () => (b.update(w, 1 / 60, 1), b.kept.map((k) => k.m.visible));
  w.enemies.length = 0;
  assert.deepEqual(see(), [false], 'under the sea there is only the sea');
  pullPlug(w);
  w.tick += Math.ceil(30 / TICK);
  assert.deepEqual(see(), [true]);
  assert.equal(b.at(x * 2 + 1, z * 2 + 1), 2.8);
  assert.equal(fxAt(w, x * 2 + 1, z * 2 + 1), 'w');
  assert.equal(fxAt(w, 69, 41), null, 'the cellar round it is dry');
  Object.assign(w.player, { x: 69, z: 41, y: 3, yaw: -Math.PI / 2, weapon: 'arc', switchT: 0 });
  w.player.weapons = [...w.player.weapons, 'arc'];
  w.player.ammo.cell = 60;
  const two = [75, 79].map((q) => Object.assign(spawnEnemy(w, 'tollbearer', q, 41), { hp: 1000, stunT: 1e9 }));
  for (let i = 0; i < 90; i++) step(w, idle({ fire: true }));
  step(w, idle());
  assert.ok(
    two.every((e) => 1000 - e.hp >= WEAPONS.arc.charge.damage * WEAPONS.arc.water.mult),
    two.map((e) => e.hp).join(),
  );
});

test('the room is drawn a second time only when there is water to show it in: never with the eye on some of it, and not with every wall between', () => {
  const w = shipped(),
    b = new BlackWater(w.map, [124, 40]),
    s = new Sight(w.map),
    cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.05, 200);
  let dry = 0,
    wet = 0;
  for (const pulled of [false, true]) {
    if (pulled) {
      pullPlug(w);
      w.tick += Math.ceil(30 / TICK);
    }
    b.update(w, 1 / 60, 1);
    for (let z = 1; z < w.map.h; z += 2)
      for (let x = 1; x < w.map.w; x += 2) {
        if (w.map.kind(x, z) !== 'floor') continue;
        for (const yaw of [0, 1.57, 3.14, 4.71]) {
          cam.position.set(x * 2 + 1, w.map.floor(x, z) + 1.6, z * 2 + 1);
          cam.rotation.set(0, yaw, 0, 'YXZ');
          cam.updateMatrixWorld();
          s.age = Infinity;
          s.look(w, cam);
          // some of it straight ahead of the eye, with nothing between
          const [dx, dz] = [-Math.sin(yaw), -Math.cos(yaw)];
          let ahead = false;
          for (let d = 1; d < 12 && !ahead; d++) {
            const q = [cam.position.x + dx * 2 * d, cam.position.z + dz * 2 * d];
            if (
              w.map.kind(Math.floor(q[0] / 2), Math.floor(q[1] / 2)) !== 'floor' ||
              w.map.floor(Math.floor(q[0] / 2), Math.floor(q[1] / 2)) > cam.position.y - 1.6
            )
              break;
            ahead = d > 2 && b.isWet(...q);
          }
          const drawn = b.inView(s);
          if (ahead) assert.ok(drawn, `${x},${z} looking ${yaw}`);
          if (ahead) wet++;
          if (!drawn) dry++;
        }
      }
  }
  assert.ok(wet > 50 && dry > 100, `${wet} with water ahead, ${dry} without any`);
});
