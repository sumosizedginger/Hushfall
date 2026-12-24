// EACH LEVEL WAITS FOR ITS OWN PAINTINGS (2026-12-24: a stranger on a phone line waited for the paintings of all 68 levels before the first one), and a
// level is read when it is asked for, not all of them before the title.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { Paintings, paintingsOf } from '../src/render/paintings.js';
import { Levels } from '../src/game/levels.js';
import { GameView } from '../src/render/view.js';
import { makeField, readField, fieldLayout } from '../src/render/lightfield.js';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld } from '../src/engine/world.js';
import { stubRenderer } from './stubs.js';
import { ROOT } from './helpers.js';

const file = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', id + '.json'), 'utf8')),
  baked = path.join(ROOT, 'assets', 'baked'),
  SIZE = Object.fromEntries(
    fs
      .readdirSync(baked)
      .filter((f) => f.endsWith('.png') && !f.startsWith('ui_'))
      .map((f) => [f.slice(0, -4), fs.statSync(path.join(baked, f)).size]),
  ),
  mb = (names) => names.reduce((sum, n) => sum + (SIZE[n] ?? 0), 0) / 1e6;

/** a wire whose pictures arrive when the test says so */
const wire = (names, spare = []) => {
  const sent = [],
    box = new Map(),
    paint = new Paintings({
      names,
      spare,
      load: (name, soon) => (sent.push([name, soon]), new Promise((ok, no) => box.set(name, { ok, no }))),
      make: (name) => {
        const value = { name, picture: null };
        return { value, fill: (p) => (value.picture = p) };
      },
      read: (picture) => ({ pixels: picture }),
    }),
    settle = () => new Promise((ok) => setImmediate(ok));
  return {
    paint,
    sent,
    names: () => sent.map((s) => s[0]),
    come: async (name) => (box.get(name).ok('p:' + name), settle()),
    fail: async (name) => (box.get(name).no(new Error('gone')), settle()),
  };
};

test('a painting is handed out at once and its picture follows; one trip however often it is asked for', async () => {
  const { paint, names, come } = wire(['a', 'b']),
    a = paint.tex.a;
  assert.equal(a.picture, null);
  assert.equal(paint.tex.a, a);
  paint.fetch('a');
  assert.deepEqual(names(), ['a'], 'b was never asked for');
  await come('a');
  assert.equal(a.picture, 'p:a', 'the same painting, no new one');
  assert.equal(paint.tex.c, undefined, 'one that was never baked is no painting: the builders fall back');
});

test('the curtain: a level is here when all it wears is here, also what it only asked for while it was built; a picture that never comes is named', async () => {
  const { paint, come, fail, names } = wire(['paper_grain', 'choir_gaunt', 'boat', 'other', 'light_X'], ['paper_grain']),
    src = { id: 'X', grid: [], entities: [{ kind: 'gaunt' }] };
  assert.equal(paint.here(src), false);
  paint.want(src);
  assert.deepEqual(names().sort(), ['choir_gaunt', 'light_X', 'paper_grain'], 'by its file');
  assert.equal(names()[0], 'light_X', 'the biggest first');
  assert.ok(paint.tex.boat, 'asked for by the builder');
  assert.equal(paint.share(src), 0);
  await come('choir_gaunt');
  await come('light_X');
  assert.equal(paint.share(src), 0.5, 'two of four');
  await fail('paper_grain');
  assert.equal(paint.here(src), false, 'the boat is still at sea');
  assert.equal(paint.missing(src), null, 'and what the game can do without is no reason to stop');
  await fail('boat');
  assert.equal(paint.missing(src), 'boat');
  assert.equal(paint.here(src), false);
  paint.fetch('boat');
  assert.equal(paint.missing(src), null, 'asked again, it is on its way again');
  await come('boat');
  assert.equal(paint.here(src), true, 'other was never needed');
  assert.equal(paint.tex.boat.picture, 'p:boat');
});

test('the rest comes quietly, a level at a time, in the order given', async () => {
  const { paint, sent, come } = wire(['choir_gaunt', 'choir_seal', 'choir_gill']),
    level = (id, kind) => ({ id, grid: [], entities: [{ kind }] });
  paint.rest([level('A', 'gill'), level('B', 'gaunt'), level('C', 'gill')]);
  assert.deepEqual(sent, [['choir_gill', false]]);
  await come('choir_gill');
  assert.deepEqual(sent[1], ['choir_gaunt', false]);
});

test('the file of a level names nearly all it wears: what the builder touches beyond that is small, and little is sent for in vain', () => {
  const has = (n) => n in SIZE;
  for (const id of ['C1E1M01', 'C1E1M02', 'C1E1M03', 'C1E3M04', 'C2M09', 'C2M30']) {
    const touched = new Set(),
      tex = new Proxy(
        {},
        { get: (o, k) => (typeof k !== 'string' ? undefined : (touched.add(k), k.startsWith('light_') ? undefined : (o[k] ??= new THREE.Texture()))) },
      ),
      map = loadMapFile(`maps/${id}.json`),
      w = createWorld(map, { seed: 1, difficulty: 'hard' }),
      view = new GameView(stubRenderer(), tex, map, w);
    view.setSize(640, 360, 640);
    view.render(w, 1, 0);
    view.dispose();
    const wants = paintingsOf(file(id), has),
      late = [...touched].filter((n) => has(n) && !wants.includes(n)),
      // (the finale changes its sky as you walk through it: those are worn too, only later)
      skies = [...JSON.stringify(file(id)).matchAll(/"sky":"(\w+)"/g)].flatMap((m) => ['sky_' + m[1], 'sky_' + m[1] + '_below']),
      vain = wants.filter((n) => !touched.has(n) && !skies.includes(n));
    assert.ok(mb(late) < 0.6, `${id}: ${mb(late).toFixed(2)} MB found only by building it: ${late}`);
    assert.ok(mb(vain) < 0.35, `${id}: ${mb(vain).toFixed(2)} MB it never wears: ${vain}`);
    assert.ok(mb([...wants, ...late]) < 4, `${id} waits for ${mb([...wants, ...late]).toFixed(1)} MB of ${mb(Object.keys(SIZE)).toFixed(1)}`);
  }
});

test('a level built before its light is here gets the same light when it lands, and a lamp that went out meanwhile is out of it', async () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    L = fieldLayout(map),
    img = { width: L.width, height: L.height, data: new Uint8Array(L.width * L.height * 4).fill(140) },
    lamp = [map, [map.w, 3, map.h], { distance: 9, userData: { base: 60 }, color: { r: 1, g: 0.8, b: 0.5 } }],
    now = makeField(readField(img, map)),
    late = makeField(readField({ coming: Promise.resolve(img) }, map));
  now.dim(...lamp);
  late.dim(...lamp); // (a saved game with a broken lamp, before the light is here)
  assert.equal(late.uniforms.tLfFloor.value.version, 0, 'nothing for the card to take yet');
  await new Promise((ok) => setImmediate(ok));
  for (const part of ['light', 'side', 'floor']) assert.ok(Buffer.from(late.F[part]).equals(Buffer.from(now.F[part])), part);
  assert.ok(
    late.F.floor.some((v) => v !== 140),
    'the lamp is out',
  );
  assert.equal(late.uniforms.tLfLight.value.image.data, late.F.light);
  assert.ok(late.uniforms.tLfSide.value.version > 0 && late.uniforms.tLfFloor.value.version > 0);
});

test('a level is read when somebody asks for it, once; its file is there for whoever wants its name', () => {
  const L = new Levels([file('C1E1M01'), file('C1E1M03')]);
  assert.deepEqual(Object.keys(L.shelf), ['C1E1M01', 'C1E1M03']);
  assert.equal(L.files.C1E1M01.name, 'Marrow Quay');
  assert.equal(typeof Object.getOwnPropertyDescriptor(L.shelf, 'C1E1M01').get, 'function', 'still closed');
  const m = L.shelf.C1E1M01;
  assert.equal(typeof m.kind, 'function');
  assert.equal(L.shelf.C1E1M01, m);
  assert.equal(Object.getOwnPropertyDescriptor(L.shelf, 'C1E1M03').get !== undefined, true, 'the other one stays closed');
  assert.equal(L.shelf.NOWHERE, undefined);
});

test('the shell opens no level and waits for no painting before the title', () => {
  const main = fs.readFileSync(path.join(ROOT, 'src/game/main.js'), 'utf8');
  assert.ok(!/parseMap\(/.test(main), 'levels are opened by levels.js');
  assert.ok(!/await paint\.all\(\)[^}]*ui\.show/.test(main));
  assert.match(main, /if \(!paint\.here\(file\)\)/, 'the curtain waits for the paintings of the level');
  assert.match(main, /referenceRows\(\{ manifest: CAMPAIGN, maps: levels\.files/, 'the stats read names, not levels');
});
