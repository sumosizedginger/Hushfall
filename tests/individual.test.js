// Ten of a kind are ten somebodies, and what hangs from them arrives a moment late (individual.js, late.js; 2026-12-30). Drawn only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORIES } from '../src/render/models_choir.js';
import { markEntity } from '../src/render/entityflag.js';
import { squareOf } from '../src/render/wardrobe.js';
import { individual, whoIs } from '../src/render/individual.js';

const big = (v) =>
  v.J.spine.children
    .filter((c) => c.isMesh)
    .map((c) => c.geometry)
    .sort((p, q) => q.attributes.position.count - p.attributes.position.count)[0];
const RANGE = Object.fromEntries(['tollbearer', 'gaunt', 'bellhand'].map((k) => [k, { rags: [], ...FACTORIES[k](null).varies }]));
const pose = (v, t, o = {}) => v.pose({ t, walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0, awake: true, ...o });

test('ten of a kind are ten different ones, and number seven is always the same one', () => {
  for (const kind of Object.keys(RANGE)) {
    const ten = Array.from({ length: 10 }, (_, i) => whoIs(RANGE[kind], i + 1)),
      tones = new Set(ten.map((w) => w.tint[1].toFixed(2)));
    assert.ok(tones.size >= 7, `${kind}: only ${tones.size} tones among ten`);
    assert.ok(Math.max(...ten.map((w) => w.tilt)) - Math.min(...ten.map((w) => w.tilt)) > RANGE[kind].tilt * 0.8, `${kind}: every head sits the same`);
    assert.deepEqual(whoIs(RANGE[kind], 7), whoIs(RANGE[kind], 7));
  }
});
test('nobody is taller, nobody is recoloured past knowing, and they share their shapes', () => {
  for (const kind of Object.keys(RANGE)) {
    const a = individual(FACTORIES[kind](null), { id: 3 }),
      b = individual(FACTORIES[kind](null), { id: 4 });
    for (let id = 0; id < 200; id++) {
      const w = whoIs(RANGE[kind], id);
      for (const c of w.tint) assert.ok(c > 0.78 && c < 1.23, `${kind} ${id}: tint ${c}`);
      for (const k of Object.values(w.wide)) assert.ok(Math.abs(k - 1) <= 0.07);
    }
    for (const n of Object.keys(RANGE[kind].wide)) assert.equal(a.J[n].scale.y, 1, `${kind}: ${n} is taller`);
    if (a.detail) assert.equal(big(a), big(b), `${kind} is built twice`);
  }
});
test('a coat tail lags behind a turn, swings, and comes to rest where the pose has it', () => {
  const v = FACTORIES.bellhand(null),
    calm = FACTORIES.bellhand(null);
  let far = 0;
  for (let i = 0; i < 240; i++) {
    const t = 5 + i / 60;
    v.root.rotation.y = Math.min(1.6, i * 0.1);
    v.pose({ ...{ walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0, awake: true }, t });
    calm.pose({ ...{ walk: 0, phase: 0, attack: -1, lunge: 0, dead: 0, flash: 0, awake: true }, t, cut: true });
    const off = Math.abs(v.J.tailA.rotation.z - calm.J.tailA.rotation.z);
    if (i < 60) far = Math.max(far, off);
    if (i > 200) assert.ok(off < 0.02, `still swinging after three seconds: ${off}`);
    assert.ok(off < 0.75);
  }
  assert.ok(far > 0.08, `it does not notice a turn (${far.toFixed(3)})`);
});
test('a still is a still: a cut in time leaves nothing hanging', () => {
  const v = FACTORIES.tollbearer(null);
  for (let i = 0; i < 20; i++) {
    v.root.rotation.y = i * 0.2;
    pose(v, 5 + i / 60, { walk: 1, phase: i / 5 });
  }
  pose(v, 60, { cut: true });
  const w = FACTORIES.tollbearer(null);
  pose(w, 60, { cut: true });
  assert.ok(Math.abs(v.J.bellPivot.rotation.x - w.J.bellPivot.rotation.x) < 1e-9);
});
test('each wears its own coat: the shader is told, the outline does not forget it, and a crowd shares one shader', () => {
  const ten = Array.from({ length: 10 }, (_, i) => markEntity(individual(FACTORIES.bellhand(null), { id: i + 1 }).root)),
    mats = ten.map((r) => {
      let m;
      r.traverse((o) => (m ??= o.isMesh && o.material.userData.wear ? o.material : undefined));
      return m;
    }),
    worn = mats.map((m) => {
      const s = {
        uniforms: {},
        vertexShader: '#include <common>\n#include <color_vertex>',
        fragmentShader: '#include <common>\n#include <opaque_fragment>\n#include <dithering_fragment>',
      };
      m.onBeforeCompile(s);
      assert.match(s.vertexShader, /vColor\.rgb \*= uWear/);
      assert.equal(s.uniforms.uWear.value.length, 16);
      return s.uniforms.uWear.value.map((v) => v.toArray().join()).join('|');
    });
  assert.ok(new Set(worn).size >= 5, 'ten of them and only ' + new Set(worn).size + ' ways to be dressed');
  assert.equal(new Set(mats.map((m) => m.customProgramCacheKey())).size, 1);
  assert.match(mats[0].customProgramCacheKey(), /wear.*entity/);
  assert.equal(squareOf(0.99, 0.99), 3);
  assert.equal(squareOf(0.01, 0.01), 12);
});
