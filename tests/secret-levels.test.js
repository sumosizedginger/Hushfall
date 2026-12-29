// A SECRET LEVEL IS A PRESENT, NOT A STEP OF THE ROAD (the owner, 2026-12-25: "NO DO NOT PUT THE CARBINE ON A SECRET LEVEL!"). Whoever never finds one must miss
// nothing they need: no gun, and no ammunition for a gun, is met there first. And the first one, the Lighthouse Cellar (C1E1S01): the lamp burns and the bell
// keeps quiet until the key is taken; then the light goes out, and those that waited for it come up the stair.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createWorld, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { PICKUPS, WEAPONS } from '../src/engine/defs.js';
import { mapPods } from '../src/engine/pods.js';
import { ringBell } from '../src/engine/podbell.js';
import { GreatLamp } from '../src/render/greatlamp.js';
import { WORKS } from '../src/render/quayworks.js';

const MANIFEST = JSON.parse(fs.readFileSync('CAMPAIGN_MANIFEST.json', 'utf8')).maps,
  source = (id) => JSON.parse(fs.readFileSync(`maps/${id}.json`, 'utf8')),
  pickups = (src) => src.entities.filter((e) => e.type === 'pickup').map((e) => PICKUPS[e.kind] && { ...PICKUPS[e.kind], kind: e.kind });

/** walk the levels in the order they are played (a secret one after the level that leads to it) and say what a secret level is wrong to give */
function early(levels) {
  const road = new Set(['flare', 'scattergun', 'rivet', 'harpoon']), // what the first levels give, checked below
    wrong = [];
  for (const { id, secret, src } of levels) {
    const has = pickups(src).filter(Boolean),
      guns = has.filter((p) => p.weapon).map((p) => p.weapon);
    if (!secret) for (const g of guns) road.add(g);
    if (!secret) continue;
    for (const g of guns) if (!road.has(g)) wrong.push(`${id}: the ${g} is met here first`);
    const feeds = new Set([...road].map((g) => WEAPONS[g]?.ammo));
    for (const p of has)
      if (p.kind.startsWith('ammo_') && p.ammo && typeof p.ammo === 'string' && !feeds.has(p.ammo)) wrong.push(`${id}: ${p.kind} for a gun nobody has yet`);
  }
  return wrong;
}
/** the campaign in playing order */
function played() {
  const out = [],
    mains = MANIFEST.filter((m) => !/S\d\d$/.test(m.id));
  for (const m of mains) {
    out.push({ id: m.id, secret: false, src: source(m.id) });
    if (m.secretExit) out.push({ id: m.secretExit, secret: true, src: source(m.secretExit) });
  }
  return out;
}

test('no gun, and no ammunition for a gun, is met on a secret level before the road has given it', () => {
  const all = played();
  assert.equal(all.filter((l) => l.secret).length, MANIFEST.filter((m) => /S\d\d$/.test(m.id)).length, 'every secret level is asked');
  assert.deepEqual(early(all), []);
});
test('(and this would say so: the carbine and its rounds hung in the lighthouse)', () => {
  const all = played(),
    s = all.find((l) => l.id === 'C1E1S01');
  s.src.entities.push({ type: 'pickup', kind: 'weapon_carbine', at: [23, 12] }, { type: 'pickup', kind: 'ammo_round', at: [23, 13] });
  assert.deepEqual(early(all), ['C1E1S01: the carbine is met here first', 'C1E1S01: ammo_round for a gun nobody has yet']);
});

const map = loadMapFile('maps/C1E1S01.json'),
  idle = { move: [0, 0], yaw: 0, pitch: 0 };
function world(difficulty = 'easy') {
  const w = createWorld(map, { seed: 4, difficulty });
  w.enemies.length = 0;
  w.player.hp = 1e6;
  return w;
}
/** so many seconds; what the bell said in them */
function run(w, s) {
  const heard = [];
  for (let i = 0; i < s * 60; i++) heard.push(...(step(w, idle) ?? w.events ?? []).filter((e) => /^bell/.test(e.type)).map((e) => e.type));
  return heard;
}
const take = (w, kind) => {
  const k = w.pickups.find((q) => q.kind === kind);
  Object.assign(w.player, { x: k.x, z: k.z, y: k.y });
};

test('the lamp burns: the bell says nothing for a whole minute, and no pod opens', () => {
  const w = world();
  run(w, 60);
  assert.equal(w.bell?.rings ?? 0, 0);
  assert.equal(w.bell?.tolls ?? 0, 0);
  assert.equal(Object.values(w.pods ?? {}).filter((p) => p.open != null).length, 0);
});
test('the part for the gun rings nothing; the key does, as you step into the tower with it, and all that waited there wake', () => {
  const w = world(),
    waits = mapPods(map).filter((q) => q.waits === 'brass');
  assert.ok(waits.length >= 5);
  take(w, 'mod_doublebarrel');
  run(w, 3);
  assert.equal(w.bell?.rings ?? 0, 0, 'a mod is no gun and no key');
  take(w, 'key_brass');
  run(w, 5);
  assert.ok(w.bell.taken, 'and that is what the lamp goes by');
  // (they hang in the tower, next door: "only the pods in that room", the owner, 2026-12-28)
  assert.equal(w.bell.rings, 0);
  assert.equal(waits.filter((q) => w.pods?.[q.key]).length, 0);
  Object.assign(w.player, { x: 17.5 * map.cell, z: 14.5 * map.cell, y: map.floor(17, 14) });
  run(w, 1);
  assert.equal(w.bell.rings, 1, 'one step into the tower');
  run(w, 14);
  assert.equal(waits.filter((q) => w.pods[q.key]?.open != null).length, waits.length);
});
test('whoever shoots it awake has woken it: it rings, and the lamp still burns', () => {
  const w = world();
  run(w, 2);
  const { x, z } = map.targets[0],
    p = w.player,
    from = [22.5 * map.cell, 14.5 * map.cell];
  Object.assign(p, {
    x: from[0],
    z: from[1],
    yaw: Math.atan2(from[0] - x, from[1] - z),
    y: map.floor(22, 14),
    weapons: ['rivet'],
    weapon: 'rivet',
    cooldown: 0,
  });
  p.ammo.rivet = 9;
  p.pitch = Math.atan2(map.targets[0].y - (p.y + 1.6), Math.hypot(x - p.x, z - p.z));
  const heard = [];
  for (let i = 0; i < 60 && !w.bell?.rings; i++) (step(w, { ...idle, aim: true, fire: i > 20 }), heard.push(...w.events.map((e) => e.type)));
  assert.ok(heard.includes('bell_clank'), 'the shot meets it');
  assert.equal(w.bell.rings, 1);
  assert.ok(w.bell.shot && !w.bell.taken);
});
test('from then on it is the bell of every other level: it tolls, and a toll opens one', () => {
  const w = world();
  run(w, 3);
  ringBell(w, 'taken');
  const before = Object.values(w.pods ?? {}).filter((p) => p.open != null).length;
  run(w, 26);
  assert.ok(w.bell.tolls >= 1);
  assert.ok(Object.values(w.pods).filter((p) => p.open != null).length > before);
});

/** the lamp in a level of nothing: its light, its glass, and a baked picture that remembers what it was told to dim */
function lamp() {
  const light = new THREE.PointLight(0xffffff, 200, 26, 2),
    item = { kind: 'lens', hp: 20 },
    dimmed = [];
  Object.assign(light.userData, { base: 200, bake: 2600 });
  const lvl = { great: light, decor: { items: new Map([['a', item]]) }, field: { dim: (...a) => dimmed.push(a) } },
    g = new GreatLamp(new THREE.Scene(), lvl, map, WORKS.C1E1S01.great);
  return { g, light, item, dimmed };
}
test('the great lamp turns while the bell is quiet, gutters when the key is taken, and takes its light with it', () => {
  const { g, light, dimmed } = lamp(),
    w = { bell: null };
  g.update(w, 1);
  const a = g.optic.rotation.y;
  g.update(w, 2);
  assert.ok(g.optic.rotation.y > a, 'it turns');
  assert.equal(dimmed.length, 0);
  w.bell = { taken: 1 };
  g.update(w, 10);
  g.update(w, 10.4);
  assert.ok(g.inner.visible && !dimmed.length, 'it does not go at once');
  g.update(w, 13);
  g.update(w, 13.1);
  assert.equal(dimmed.length, 1, 'once');
  assert.equal(light.userData.base, 0);
  assert.ok(!g.inner.visible && !g.outer.visible, 'and then it is dark');
});
test('a save made in the dark comes back dark; shot, the glass goes and the flame burns on', () => {
  const saved = lamp();
  saved.g.update({ bell: { taken: 1 } }, 60);
  assert.ok(!saved.g.inner.visible, 'no second gutter');
  const shot = lamp();
  shot.g.update({ bell: null }, 5);
  shot.item.hp = 0;
  shot.g.update({ bell: null }, 5.1);
  assert.ok(shot.g.lenses.length > 4 && shot.g.lenses.every((m) => !m.visible) && shot.g.core.visible && shot.g.outer.visible);
  assert.equal(shot.dimmed.length, 0, 'only the key puts it out');
});
