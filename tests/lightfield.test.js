// The baked light, the set pieces and the bell's ring (2026-12-23). What node can hold: the picture is this map's and up to date, the shader patches still
// fit three's own text, nothing drawn stands where a body walks, and the maths behaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { PNG } from 'pngjs';
import { FIELD, SWING, fieldAt, fieldLightsGLSL, makeSwing, patchField, readField, roomBox, swingAt, fieldLayout } from '../src/render/lightfield.js';
import { WORKS, buildWorks, throughWindow, windowsOf } from '../src/render/quayworks.js';
import { RING, answer, ringAt, ringPaint } from '../src/render/bellring.js';
import * as QP from '../src/render/props_quay.js';
import { PROPS } from '../src/engine/defs.js';
import { mergeStatic } from '../src/render/merge.js';
import { POST_FRAG } from '../src/render/post.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { loadMapFile } from '../src/engine/harness.js';
import { TICK } from '../src/engine/defs.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { GameView } from '../src/render/view.js';
import { stubRenderer } from './stubs.js';
import { lightHash, pack } from '../tools/bake-light.mjs';
import { nodeTextures } from '../tools/dev/raytrace.mjs';

const ids = Object.keys(WORKS),
  png = (id) => PNG.sync.read(fs.readFileSync(`assets/baked/light_${id}.png`)),
  withLight = (id) => {
    const t = nodeTextures(),
      raw = png(id);
    return new Proxy(t, { get: (o, k) => (k === 'light_' + id ? raw : o[k]) });
  };

test('every level with set pieces has its light, baked at full quality from the map as it is now (else: the card, then node tools/dev/bake-box.mjs <ID>)', () => {
  const rec = JSON.parse(fs.readFileSync('assets/baked/light.json', 'utf8'));
  for (const id of ids) {
    assert.equal(rec[id]?.quick, false, id + ': a trial bake is in the repo');
    assert.equal(rec[id].hash, lightHash(id), id + ': the light is out of date');
    assert.ok(fs.statSync(`assets/baked/light_${id}.png`).size < 1.5e6, id + ': the picture is too big to download');
    const file = fs.readFileSync(`assets/baked/light_${id}.png`);
    assert.ok(pack(PNG.sync.read(file), fieldLayout(loadMapFile(`maps/${id}.json`))).equals(file), id + ': not packed (node tools/bake-light.mjs <ID> --pack)');
  }
});

test('the light is where it should be: brighter under a lamp than in a far corner, never darker than nothing, nothing outside', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    F = readField(png('C1E1M01'), map),
    lum = (x, z) => fieldAt(F, [x * 2, 0.02, z * 2], [0, 1, 0], true).reduce((a, b) => a + b);
  assert.ok(F, 'the picture is this map in size');
  assert.ok(lum(18.4, 10.9) > lum(21, 17.5) * 1.5, 'a lamp post lights the stones at its foot');
  assert.equal(fieldAt(F, [-9, 0, 4], [0, 1, 0]), null);
  assert.equal(readField(png('C1E1M01'), loadMapFile('maps/C1E1M02.json')), null, 'a picture of another map is refused, not stretched');
  assert.equal(readField(null, map), null);
});

test("the shader patches find three's own text", () => {
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader },
    m = patchField(new THREE.MeshLambertMaterial(), { uniforms: { x: 1 } }, false);
  m.onBeforeCompile(s);
  for (const t of ['void lfRead()', 'lfKeep', 'lfTotal, lfIn', 'texture(tLfSide']) assert.ok(s.fragmentShader.includes(t), t);
  assert.ok(s.vertexShader.includes('vLfW = (modelMatrix'));
  assert.ok(fieldLightsGLSL().includes(String(FIELD.baked)));
  assert.throws(() => fieldLightsGLSL('nothing like it'));
  for (const t of ['uRingK', 'ringD(vUv)', 'invZ(iUv)']) assert.ok(POST_FRAG.includes(t), t);
});

test('with its light the level has no lamp in it twice; without it, it is the level as it was', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    lit = buildLevel(map, withLight('C1E1M01')),
    old = buildLevel(map, nodeTextures(), { works: false }),
    bare = buildLevel(map, nodeTextures());
  assert.ok(lit.field && lit.swing.lamps.length === 8);
  for (const l of lit.lights) assert.equal(l.decay === FIELD.baked, l.userData.flicker !== 'pod');
  assert.ok(!old.works && !old.field && !old.swing && old.lampBake.lamps > 0);
  assert.ok(bare.works && !bare.field && bare.lampBake.lamps > 0, 'a missing picture leaves the old lamp pools');
  // every lamp keeps its shade, at the end of its own rod, however high its hook is (2026-12-23: one under a raised roof had lost it)
  const seen = [];
  lit.group.updateMatrixWorld(true);
  for (const m of lit.swing.meshes) {
    const c = new THREE.Vector3(),
      M = new THREE.Matrix4();
    m.geometry.computeBoundingBox();
    if (m.geometry.boundingBox.max.x < 0.3) continue; // the wire and the bulb
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M);
      seen.push(m.geometry.boundingBox.getCenter(c).applyMatrix4(M).clone());
    }
  }
  for (const l of lit.swing.lamps)
    assert.ok(
      seen.some((c) => c.distanceTo(l.light.position) < 0.15),
      `the lamp at ${l.pivot}`,
    );
  let read = 0;
  lit.group.traverse((o) => (read += o.material?.userData?.field ? 1 : 0));
  assert.ok(read > 20);
  lit.dispose();
});

test('no set piece stands where a body walks: over head height, or against a wall', () => {
  for (const id of ids) {
    const map = loadMapFile(`maps/${id}.json`),
      W = buildWorks(map, () => new THREE.Texture(), { fade: false }),
      v = new THREE.Vector3(),
      // (the sea stops a body as a wall does: simcore.js blocksMove)
      open = (x, z) => !['wall', 'water'].includes(map.kind(Math.floor(x / map.cell), Math.floor(z / map.cell)));
    W.still.updateMatrixWorld(true);
    W.still.traverse((o) => {
      const p = o.geometry?.attributes.position;
      for (let i = 0; p && i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (!open(v.x, v.z)) continue;
        const f = map.floor(Math.floor(v.x / map.cell), Math.floor(v.z / map.cell)),
          // (24 cm and a tenth of a millimetre: a pier's foot is 24 cm deep to the dot, and 55.76 + 0.24 is not quite 56 to a computer)
          byWall = [0.2401, -0.2401].some((d) => !open(v.x + d, v.z) || !open(v.x, v.z + d)),
          // the boards on the side of a stack of cargo: within 11 cm of ground at least that high (solid to a body, like a wall; map version 18)
          // (version 20: 24 cm, as for a wall above, for the tyres and rings on the stone dock; a body keeps 32)
          onSide = [0.24, 0, -0.24].some((d) =>
            [-0.24, 0, 0.24]
              .map((q) => [v.x + d, v.z + q])
              .some(([x, z]) => open(x, z) && map.floor(Math.floor(x / map.cell), Math.floor(z / map.cell)) >= v.y - 0.16),
          );
        const low = o.userData.dressing && v.y - f < 0.5, // (stepped over)
          // (the simulation has a body there of its own, and a hand's breadth round it is not walked into either: defs.js `solid`, `post`)
          body = map.props.some((q) => ['solid', 'post'].includes(q.kind) && Math.hypot(q.x - v.x, q.z - v.z) < PROPS[q.kind].radius + 0.85);
        assert.ok(v.y - f > 2.2 || byWall || onSide || low || body, `${id}: a piece at ${v.toArray().map((q) => q.toFixed(2))}`);
      }
    });
    for (const w of windowsOf(map)) assert.equal(map.kind(...w.cell), 'wall', 'a window is in a wall');
  }
});

test('the sun comes through the panes and not through the bars or the wall', () => {
  const [w] = windowsOf(loadMapFile('maps/C1E1M01.json')),
    at = (u, v, d) => w.p.map((q, k) => q + w.t[k] * u * w.w + (k === 1 ? v * w.h : 0) + w.dir[k] * d);
  assert.equal(throughWindow(w, at(0.02, 0.1, 1.5)), 1);
  assert.equal(throughWindow(w, at(1 / 6, 0.1, 1.5)), 0, 'a bar');
  assert.equal(throughWindow(w, at(0.7, 0.1, 1.5)), 0, 'the wall beside it');
  assert.equal(throughWindow(w, at(0, 0, -1)), 0, 'behind the glass');
});

test('the lamps swing: a little for ever, hard when the bell rings, less for a player who wants stillness; a barrel throws a shadow', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    light = new THREE.PointLight(0xffffff, 110);
  light.userData.base = 110;
  const s = makeSwing(map, [{ group: new THREE.Group(), light, pivot: [15, 3.6, 45], drop: 0.95, blocks: [[17, 45, 0.45, 1]] }], null),
    far = (since, still) => {
      let m = 0;
      for (let t = 0; t < 12; t += 0.05) {
        s.update(t, since, still);
        m = Math.max(m, Math.hypot(light.position.x - 15, light.position.z - 45));
      }
      return m;
    };
  const idle = far(99),
    rung = far(0.6),
    still = far(0.6, true);
  assert.ok(idle > 0.01 && idle < 0.12 && rung > idle * 3 && still < rung / 2, `${idle} ${rung} ${still}`);
  s.update(0);
  const e = (x) => swingAt(s.lamps, [x, 0, 45], [0, 1, 0])[0];
  assert.ok(e(17.8) < e(12.2) * 0.4, 'behind the barrel');
  const b = roomBox(map, 15, 45);
  assert.ok(b[0] < 10 && b[2] > 22 && b[2] < 22.2, 'the lamp keeps to its room');
  assert.ok(s.lamps.length <= SWING.max);
});

test("the bell's ring crosses the level once and is gone; flashes and motion obey the player", () => {
  assert.equal(ringAt(-1).k, 0);
  assert.equal(ringAt(RING.life).k, 0);
  assert.ok(ringAt(1).r > ringAt(0.5).r && ringAt(1).k > 0.5);
  assert.ok(ringAt(1, { reduceFlashes: true }).k < ringAt(1).k / 2);
  assert.equal(ringAt(1, { reducedMotion: true }).shake, 0);
  const d = RING.start + RING.speed;
  assert.ok(answer(0.9, d) === 0 && answer(1.15, d) > 0.5 && answer(4, d) === 0);
});

test('the bell rings in the real view and every number sent to the graphics card stays a number (2026-12-22: the level went black at the first toll)', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    view = new GameView(stubRenderer(), withLight('C1E1M01'), map, w),
    ok = (v) =>
      typeof v === 'number' ? Number.isFinite(v) : Array.isArray(v) || ArrayBuffer.isView(v) ? [...v].every(ok) : v?.toArray ? ok(v.toArray()) : true,
    seen = { ring: 0, flare: 0, frames: 0 };
  view.setSize(640, 360, 640);
  const pods = view.lvl.lights.filter((l) => l.userData.flicker === 'pod'),
    quiet = view.lvl.glows.map((g) => g.m.color.r);
  for (let i = 0; i < 60 * 14; i++) {
    view.beforeStep(w);
    step(w, { move: [0, 0], yaw: 0.002, pitch: 0, fire: false, aim: false, sprint: false, use: false, weapon: null, weaponStep: 0, map: false });
    view.handleEvents(drainEvents(w));
    if (i % 4) continue;
    view.render(w, 0.5, TICK * 4);
    seen.frames++;
    const bad = [];
    view.scene.traverse((o) => {
      if (o.isLight && !ok([o.intensity, ...o.color.toArray(), ...o.position.toArray()])) bad.push(o.type + ' ' + (o.userData.flicker ?? ''));
      if (o.isMesh && o.material.color && !ok(o.material.color)) bad.push('a material');
    });
    for (const [n, u] of [...Object.entries(view.post.uniforms), ...Object.entries(view.lvl.field.uniforms)])
      if (!u.value?.isTexture && !ok(u.value)) bad.push(n);
    assert.deepEqual(bad, [], `at ${w.time.toFixed(2)} s, the bell last rang at ${w.targets.bell.toll}`);
    if (view.post.uniforms.uRingK.value.x > 0) seen.ring++;
    if (view.lvl.glows.some((g, k) => g.m.color.r > quiet[k] * 1.5)) seen.flare++;
  }
  assert.ok(pods.length && seen.ring > 20 && seen.flare > 2, JSON.stringify(seen));
  view.dispose();
});

test('nothing of the quay runs through anything else (outside review, 2026-12-23): ship and ceiling, clock and pipe, crane and roof, sign and pillar', () => {
  const map = loadMapFile('maps/C1E1M01.json'),
    works = buildWorks(map, () => null),
    crane = map.scenery.find((s) => s.kind === 'crane'),
    W = WORKS.C1E1M01;
  // every vertex of the set pieces that hangs in a roofed cell stays under its ceiling (cords go up into the beams: they are thin)
  const ship = W.heroes.find((h) => h.kind === 'ship'),
    v = new THREE.Vector3();
  works.still.updateMatrixWorld(true);
  let top = 0;
  works.still.traverse((o) => {
    if (!o.isMesh || !o.material.vertexColors) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (Math.hypot(v.x - ship.at[0], v.z - ship.at[2]) < 1.8) top = Math.max(top, v.y);
    }
  });
  assert.ok(top > 3 && top < map.ceilingAt(9, 23), 'the mast ends at ' + top);
  const clock = W.heroes.find((h) => h.kind === 'clock');
  for (const s of [-1, 1])
    assert.ok(works.busy.has([Math.floor((clock.at[0] + s * 0.9) / map.cell), Math.floor(clock.at[2] / map.cell + 0.1)].join()), 'no pipe over the clock');
  // the tower stands still, on what nobody walks on; the jib turns, and is over no roof wherever it is
  const { tower, jib } = QP.quayCrane({}, false, true),
    feet = new THREE.Box3().setFromObject(tower),
    box = new THREE.Box3().setFromObject(jib),
    size = crane.scale ?? 1,
    q = new THREE.Object3D();
  for (const x of [feet.min.x, feet.max.x])
    for (const z of [feet.min.z, feet.max.z])
      assert.ok(
        !['floor', 'outdoor'].includes(map.kind(Math.floor((crane.x + x * size) / map.cell), Math.floor((crane.z + z * size) / map.cell))),
        'its legs stand where a body walks',
      );
  q.scale.setScalar(size);
  q.position.set(crane.x, 0, crane.z);
  // (it turns: everywhere it can be)
  for (const yaw of crane.turn ? [0, 0.25, 0.5, 0.75, 1].map((k) => crane.turn[0] + (crane.turn[1] - crane.turn[0]) * k) : [crane.yaw])
    for (const x of [box.min.x, 0, box.max.x])
      for (const z of [-1.4, 1.4]) {
        q.rotation.y = yaw;
        q.updateMatrixWorld();
        v.set(x, 0, z).applyMatrix4(q.matrixWorld);
        for (const r of W.roofs) assert.ok(v.x < r.box[0] || v.x > r.box[2] || v.z < r.box[1] || v.z > r.box[3], `the crane is over a roof at ${v.x}, ${v.z}`);
      }
  for (const s of map.scenery.filter((o) => o.kind === 'sign'))
    for (const p of map.props.filter((o) => o.kind === 'pillar'))
      assert.ok(Math.abs(s.x - p.x) > 3 || Math.abs(s.z - p.z) > 2.4, 'a pillar stands in front of a sign');
});

test("the quay's props keep the size the simulation knows, are painted at every vertex, and cost four materials between them", () => {
  const size = (g) => new THREE.Box3().setFromObject(g);
  for (const s of [1, 2, 3, 4, 5]) {
    for (const [k, make, h] of [
      ['crate', QP.quayCrate, 1.1],
      ['barrel', QP.quayBarrel, 1],
      ['pew', QP.quayBench, 1.3],
    ]) {
      const b = size(make({}, s));
      assert.ok(b.min.y > -0.05 && Math.abs(b.max.y - h) < 0.08, `${k} ${s}: ${b.max.y}`);
      assert.ok(b.max.x < PROPS[k].radius + 0.13 && b.max.z < PROPS[k].radius + 0.13, `${k} ${s} is wider than what stops you`);
    }
    const c = size(QP.quayCaptive({}, 0, s * 13).group);
    assert.ok(c.min.y > -3.5 && c.max.x - c.min.x < 1.6 && c.max.z - c.min.z < 1.6, `a captive is a body, not a spider: ${JSON.stringify(c)}`);
  }
  const g = new THREE.Group();
  g.add(QP.quayCrates({}, 1), QP.quayStall({}, 2), QP.quayBoat({}, 0), QP.quayCart({}, 3), QP.quaySacks({}, 4));
  g.traverse((o) => {
    if (o.isMesh) for (const x of o.geometry.attributes.color.array) assert.ok(Number.isFinite(x) && x >= 0);
  });
  const out = mergeStatic(g);
  assert.ok(out.length <= 4, String(out.length));
  for (const m of out) assert.equal(m.geometry.attributes.color.count, m.geometry.attributes.position.count, 'the paint survives the merge');
});

test('the ring lights the paint and the ink, and leaves what it has not reached alone', () => {
  const c = [0.3, 0.2, 0.15];
  assert.deepEqual(ringPaint(c, 30, 1, 0.5, 1), c);
  assert.deepEqual(ringPaint(c, 0, 1, 0.5, 0), c);
  assert.ok(ringPaint(c, 0, 0, 0.5, 1)[1] > c[1] * 1.8);
  assert.ok(ringPaint(c, 0, 1, 0.5, 1)[1] > 0.9, 'the drawn line burns');
});
