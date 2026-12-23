// The graphics pass of 2026-12-22: fire that is drawn as flames, lamp glow with no rim, ground shadows under what stands, lies or waits to be picked
// up, the glint on metal, wet stone, and the outline and glow that keep their size at 960 wide. No node test can compile a shader: this holds the
// numbers, the geometry, the names every shader uses and its brackets.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import * as THREE from 'three';
import { FIRE, fireGeometry, fireHeat, makeFire, FLAME_VERT, FLAME_FRAG, BED_FRAG, tongueWidth } from '../src/render/fire.js';
import { GLINT, brassMask, glintAt, glintGLSL, patchGunGlint } from '../src/render/glint.js';
import { haloMaterial } from '../src/render/glowfx.js';
import { footprint, standingShadows } from '../src/render/shadows.js';
import { patchSurface, PUDDLE_SKY, wetColours, wetPaintGLSL, wetSkyGLSL } from '../src/render/surface.js';
import { POST_FRAG } from '../src/render/post.js';
import { GLOW_GLSL } from '../src/render/haze.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { loadMapFile } from '../src/engine/harness.js';
import { FLOOR_SKINS } from '../src/engine/defs.js';
import { texProxy } from './stubs.js';

const LAMBERT = () => ({ vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader, uniforms: {} });
const balanced = (s, what) => {
  const code = s.replace(/\/\/[^\n]*/g, '');
  for (const [a, b] of ['()', '{}', '[]']) assert.equal(code.split(a).length, code.split(b).length, what + ': ' + a + b);
  assert.ok(!/undefined|NaN|\[object/.test(code), what + ': a number did not arrive');
};

test('every shader text closes its brackets and holds no missing number', () => {
  const deep = { sky: [0.3, 0.2, 0.1], deep: [0.01, 0.01, 0.02] };
  for (const [k, s] of Object.entries({
    FLAME_VERT,
    FLAME_FRAG,
    BED_FRAG,
    POST_FRAG,
    halo: haloMaterial(0xffc070).fragmentShader,
    glint: glintGLSL({ k: 0.5 }),
    gun: glintGLSL({ k: 0.5, steel: true }),
    wet: wetPaintGLSL() + wetSkyGLSL(deep),
  }))
    balanced(s, k);
  for (const u of ['uTime', 'uFade', 'uC0', 'uC1', 'uC2', 'uC3']) assert.ok(u in makeFire({}).group.children[1].material.uniforms, u);
});

test('fire: closed tongues taller in the middle, a hot heart in every one, sparks; frost-fire is blue; the tip and the edge are cooler than the foot', () => {
  let s = 5;
  const g = fireGeometry(1.5, () => (s = (s * 16807) % 2147483647) / 2147483647),
    F = g.attributes.aF,
    kinds = new Set();
  for (let i = 0; i < F.count; i++) {
    kinds.add(F.getW(i));
    assert.ok(Math.hypot(F.getX(i), F.getY(i)) <= 1.5, 'inside the patch that burns');
    assert.ok(Number.isFinite(g.attributes.position.getY(i)));
  }
  assert.deepEqual([...kinds].sort(), [0, 1, 2]);
  assert.ok(g.index.count / 3 < 3200, 'cheap: ' + g.index.count / 3 + ' triangles');
  assert.equal(tongueWidth(1), 0, 'a point at the top');
  assert.ok(fireHeat(0, 1, 0.5, false) > fireHeat(0.9, 1, 0.5, false) && fireHeat(0.5, 1, 0.5, false) > fireHeat(0.5, 0, 0.5, false));
  assert.ok(fireHeat(1, 0, 0.5, false) < FIRE.cut, 'the edge of a tip is air');
  const f = makeFire({ r: 1, frost: true });
  f.update(2, NaN);
  f.update(2, 5);
  const u = f.group.children[1].material.uniforms;
  assert.ok(u.uC1.value.b > u.uC1.value.r && u.uFade.value === 1);
  f.dispose();
});

test('lamp glow: one shared material a colour, and nothing at the rim of the ball', () => {
  assert.equal(haloMaterial(0x50ffd8), haloMaterial(0x50ffd8));
  assert.match(haloMaterial(0x50ffd8).fragmentShader, /k2 \* k2 \* 0\.1 \+ pow\(k, 26\.0\)/, 'both terms are 0 where the ball turns away');
});

test('ground shadows: a turned crate is measured in its own frame; a lamp that hangs has none; the skirt is dark under the thing and gone at its rim', () => {
  const g = new THREE.Group(),
    box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 2), new THREE.MeshBasicMaterial());
  box.position.y = 0.5;
  g.add(box);
  g.position.set(4, 1, 6);
  g.rotation.y = 0.6;
  const f = footprint(g, 1);
  assert.ok(Math.abs(f.hx - 0.5) < 1e-6 && Math.abs(f.hz - 1) < 1e-6 && Math.abs(f.x - 4) < 1e-6 && Math.abs(f.z - 6) < 1e-6);
  assert.equal(footprint(g, -3), null);
  const m = standingShadows([{ ...f, y: 1, out: 0.4 }]),
    c = m.geometry.attributes.color;
  let dark = 0;
  for (let i = 0; i < c.count; i++) c.getW(i) > 0 ? dark++ : null;
  assert.equal(dark, 4);
  // the dark corner of the skirt stands where the crate's own corner does
  const want = new THREE.Vector3(-0.5, 0, -1).applyMatrix4(g.matrixWorld),
    p = m.geometry.attributes.position;
  assert.ok(Math.hypot(p.getX(5) - want.x, p.getZ(5) - want.z) < 1e-5);
  assert.ok(m.geometry.attributes.position.getY(0) > 1);
  // seen from above: every triangle faces up
  const ix = m.geometry.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, d] = [ix[i], ix[i + 1], ix[i + 2]],
      ny = (p.getZ(b) - p.getZ(a)) * (p.getX(d) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(d) - p.getZ(a));
    assert.ok(ny > 0, 'triangle ' + i / 3);
  }
});

test('glint: the bells are metal, a red coat, bone, blue cloth and a green are not; it slides off a surface that turns away and is dark in the dark', () => {
  const L = (h) => new THREE.Color(h).toArray();
  assert.ok(brassMask(...L(0xc8782a)) > 0.8 && brassMask(...L(0xc8a040)) > 0.8);
  for (const h of [0x8a2420, 0xc8bca0, 0x283468, 0x7c8c28, 0x101010]) assert.ok(brassMask(...L(h)) < 0.25, h.toString(16));
  const d = Math.hypot(...GLINT.dir),
    half = [GLINT.dir[0] / d, GLINT.dir[1] / d, GLINT.dir[2] / d + 1],
    n = half.map((x) => x / Math.hypot(...half)),
    paint = L(0xc8782a),
    lum = (c) => c[0] + c[1] + c[2];
  assert.ok(lum(glintAt([0.3, 0.2, 0.1], paint, n, [0, 0, 1], { k: GLINT.creature })) > 1.2);
  assert.deepEqual(glintAt([0.3, 0.2, 0.1], paint, [0, -1, 0], [0, 0, 1], { k: GLINT.creature }), [0.3, 0.2, 0.1]);
  assert.deepEqual(glintAt([0, 0, 0], paint, n, [0, 0, 1], { k: GLINT.creature }), [0, 0, 0]);
  const s = LAMBERT();
  patchGunGlint(s);
  assert.ok(s.fragmentShader.includes('gStep') && s.fragmentShader.includes('#include <opaque_fragment>'));
  const b = { fragmentShader: THREE.ShaderLib.basic.fragmentShader };
  patchGunGlint(b);
  assert.ok(!b.fragmentShader.includes('gStep'), 'an unlit part is left alone');
});

test('wet stone: Marrow Quay lays it, its puddles reach every strip of that floor, and a dry floor keeps its own program', () => {
  assert.equal(FLOOR_SKINS[':'].wet, 1);
  const wet = [],
    lvl = buildLevel(loadMapFile('maps/C1E1M01.json'), texProxy());
  lvl.group.traverse((o) => {
    if (o.material?.userData?.surface !== 'floor') return;
    const s = LAMBERT();
    o.material.onBeforeCompile(s, null);
    const on = s.fragmentShader.includes('wPud');
    assert.equal(on, /-wet\d/.test(o.material.customProgramCacheKey()));
    if (on) {
      wet.push(o);
      assert.ok(s.fragmentShader.includes('wHold') && s.fragmentShader.includes('#include <opaque_fragment>'));
      balanced(s.fragmentShader, 'the wet floor');
    }
  });
  assert.ok(wet.length >= 2, 'the street and its courses: ' + wet.length);
  assert.ok(lvl.group.getObjectByName('standingShadows'));
  const dry = patchSurface(new THREE.MeshLambertMaterial(), 'floor');
  assert.doesNotMatch(dry.customProgramCacheKey(), /-wet\d/);
});

test('a puddle is the colour of the sky it lies under: the table is what the pictures say, and every sky a map names is in it', () => {
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  for (const [name, want] of Object.entries(PUDDLE_SKY)) {
    const p = PNG.sync.read(fs.readFileSync('assets/baked/sky_' + name + '.png'));
    for (const [part, a, b] of [
      ['low', 0.75, 0.9],
      ['high', 0.1, 0.4],
    ]) {
      const s = [0, 0, 0];
      let n = 0;
      for (let y = Math.round(p.height * a); y < Math.round(p.height * b); y++)
        for (let x = 0; x < p.width; x++, n++) for (let k = 0; k < 3; k++) s[k] += lin(p.data[(y * p.width + x) * 4 + k]);
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(s[k] / n - want[part][k]) < 0.002, name + ' ' + part);
    }
  }
  for (const f of fs.readdirSync('maps').filter((x) => x.endsWith('.json'))) {
    const sky = JSON.parse(fs.readFileSync('maps/' + f, 'utf8')).atmosphere?.sky;
    if (sky) assert.ok(PUDDLE_SKY[sky], f + ' ' + sky);
  }
  const w = wetColours('deep');
  assert.ok(Math.max(...w.sky) < 0.05 && Math.max(...w.deep) < Math.max(...w.sky), 'dark under a dark sky');
});

test('960 wide: the glow is measured in screen size, a hostile body gets its second pixel of line, a level edge does not', () => {
  assert.match(GLOW_GLSL, /uRes\.x \/ 480\.0/);
  const at = POST_FRAG.indexOf('uRes.x > 700.0');
  assert.ok(at > 0);
  const block = POST_FRAG.slice(at, at + 700);
  assert.match(block, /\.a < 0\.15/, 'hostile only');
  assert.match(block, /uHostile/);
});
