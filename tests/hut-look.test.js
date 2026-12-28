// THE CRANE GANG'S HUT, AS IT IS DRAWN (2026-12-25): its roof covers the room until the load goes through it, and then nothing is left hanging over the hole; what the
// simulation says stops a shot is what is drawn; the ticket drawer's wall says something only at its foot.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, step } from '../src/engine/world.js';
import { hungAt, hungOf, hurtHung } from '../src/engine/falls.js';
import { looseOf, roofOf } from '../src/engine/huts.js';
import { stopsShot } from '../src/engine/panes.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { SmashFx } from '../src/render/smashfx.js';
import { FallsView } from '../src/render/fallsview.js';
import { roofId } from '../src/render/quayhut.js';
import { secretPanel } from '../src/render/secretdoor.js';
import { nodeTextures } from '../tools/dev/raytrace.mjs';

const map = loadMapFile('maps/C1E1M01.json'),
  S = map.cell,
  [hut] = map.huts,
  room = map.secrets.find((s) => s.id === hut.secret);

/** the level, and a world beside it; `play(n)` = n ticks of both */
function stage(seed = 4) {
  // (three.js does not stop at a mistake, it grumbles into the console and goes on: here that is a failure)
  const said = [],
    [warn, error] = [console.warn, console.error];
  console.warn = console.error = (...a) => said.push(a.join(' '));
  const lvl = buildLevel(map, nodeTextures(), { field: false });
  Object.assign(console, { warn, error });
  assert.deepEqual(said, [], 'the level was built without a complaint');
  const w = createWorld(map, { seed, difficulty: 'easy' }),
    scene = new THREE.Scene(),
    smash = new SmashFx(lvl, -0.55, Math.random),
    decor = { items: new Map(), marks: { gone: new Set(), holes: { drop() {} } }, dark() {} },
    falls = () => new FallsView(scene, lvl, map, { smash, decor, impacts: null, rnd: Math.random });
  w.enemies = [];
  Object.assign(w.player, { x: 50, z: 40 });
  const s = { lvl, w, smash, falls: falls() };
  s.play = (n) => {
    for (let i = 0; i < n; i++) {
      step(w, { move: [0, 0] });
      w.events.length = 0;
      smash.update(w, 1 / 60);
      s.falls.update(w, w.time, 1 / 60);
    }
  };
  return s;
}
/** the highest corner of the roof's own pieces, and how many of its corners are over a man's head */
function roofNow(lvl) {
  let high = 0,
    n = 0;
  lvl.group.traverse((o) => {
    for (const part of o.userData.parts ?? [])
      if (part.prop === roofId(hut)) {
        const P = o.geometry.attributes.position;
        for (let i = part.start; i < part.start + part.count; i++) {
          n++;
          if (P.getY(i) > 2.2) high++;
        }
      }
  });
  return { high, n };
}
const drop = (w) => {
  const h = hungOf(map).find((q) => q.s?.kind === 'davit');
  hurtHung(w, hungAt(w, h.x, h.y + 1.8, h.z), 1);
};

test('the roof is over the room, and what stops a shot is what is drawn', () => {
  const { lvl, w } = stage(),
    ray = new THREE.Raycaster(),
    solid = [];
  lvl.group.updateMatrixWorld(true);
  lvl.group.traverse((o) => o.isMesh && !o.userData.swing && !Array.isArray(o.material) && solid.push(o));
  // straight up from every half metre of the room and of the wall before it: slates, not sky
  for (const [cx, cz] of [...room.cells])
    for (const dx of [0.3, 1, 1.7])
      for (const dz of [0.3, 1, 1.7]) {
        ray.set(new THREE.Vector3(cx * S + dx, 1.2, cz * S + dz), new THREE.Vector3(0, 1, 0));
        const [hit] = ray.intersectObjects(solid, false).filter((q) => q.point.y > 2);
        assert.ok(hit && hit.point.y < hut.ridge + 0.3, `over ${cx * S + dx}, ${cz * S + dz}`);
      }
  // down through the roof: the drawn slates are where the simulation has them, to a hand's breadth
  const [a, b] = looseOf(map, hut);
  for (let x = a - 1.5; x < b + 1.5; x += 0.45)
    for (const z of [50.6, 51.3, 52.7, 53.4]) {
      ray.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));
      const [hit] = ray.intersectObjects(solid, false);
      assert.ok(
        Math.abs(hit.point.y - roofOf(map, hut, z)) < 0.2,
        `${x.toFixed(2)}, ${z}: drawn at ${hit.point.y.toFixed(2)}, stops at ${roofOf(map, hut, z).toFixed(2)}`,
      );
      assert.ok(stopsShot(w, x, roofOf(map, hut, z) - 0.1, z) && !stopsShot(w, x, roofOf(map, hut, z) + 0.1, z));
    }
});

test('the load goes through the slates before it is down, nothing is left hanging, and a loaded save finds the same hole', () => {
  const s = stage(),
    { high, n } = roofNow(s.lvl);
  assert.ok(n > 1000 && high > n * 0.95, `${high} of ${n} corners up there`);
  s.play(10);
  assert.equal(roofNow(s.lvl).high, high, 'nothing moves before the shot');
  drop(s.w);
  let through = null,
    down = null;
  for (let i = 0; i < 120 && down === null; i++) {
    s.play(1);
    if (through === null && s.smash.flying.length) through = i;
    if (s.w.smash.falls['cargo:11'].down != null) down = i;
  }
  assert.ok(through !== null && down !== null && through < down - 5, `through at ${through}, down at ${down}`);
  s.play(400);
  assert.equal(roofNow(s.lvl).high, 0, 'all of it came down');
  const light = Object.entries(s.w.smash.falls).filter(([k, f]) => k.startsWith('lantern') && f.down != null);
  assert.equal(light.length, 1, 'and the lantern that hung from it');
  // the same world in a level built afresh
  const t = stage();
  t.w.smash = s.w.smash;
  t.w.doors = s.w.doors;
  t.w.tick = s.w.tick;
  t.play(2);
  assert.equal(roofNow(t.lvl).high, 0, 'after loading');
});

test('the wall that waits says nothing; the wall of the ticket drawer has light all round its door, and tickets at its foot', () => {
  const glow = (s) => {
    let top = 0,
      n = 0;
    const q = { add() {}, geometry: () => new THREE.BufferGeometry() },
      { holder, still } = secretPanel(map, s, S, 0, 3.6, q, new THREE.MeshBasicMaterial());
    for (const o of [holder, ...still])
      o.traverse((m) => {
        if (m.material?.blending !== THREE.AdditiveBlending) return;
        const P = m.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) (n++, (top = Math.max(top, P.getY(i))));
      });
    return { top, n };
  };
  const by = (id) => glow(map.secrets.find((s) => s.id === id));
  assert.equal(by('crane-hut').n, 0);
  assert.ok(by('ticket-drawer').top > 2, `as high as ${by('ticket-drawer').top}`); // (a slot at the foot: the owner stood in the room and left, 2026-12-26)
  assert.ok(by('rope-store').top > 2, 'a crack goes up the wall');
});

test('the light on the floor goes through the opening of the net loft in one piece ("Floor boards are not square with the door")', () => {
  const s = map.secrets.find((q) => q.id === 'net-loft'),
    q = { add() {}, geometry: () => new THREE.BufferGeometry() },
    { still } = secretPanel(map, s, S, 0, 3.6, q, new THREE.MeshBasicMaterial()),
    ray = new THREE.Raycaster(),
    bright = (x, z) => {
      ray.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0));
      const h = ray.intersectObjects(still, true)[0];
      if (!h) return 0;
      const C = h.object.geometry.attributes.color,
        P = h.object.geometry.attributes.position,
        at = (i) => new THREE.Vector3().fromBufferAttribute(P, i),
        b = THREE.Triangle.getBarycoord(h.point, at(h.face.a), at(h.face.b), at(h.face.c), new THREE.Vector3());
      return C.getX(h.face.a) * b.x + C.getX(h.face.b) * b.y + C.getX(h.face.c) * b.z;
    };
  for (const m of still) m.updateMatrixWorld(true);
  const mid = (s.panel[1] + 0.5) * S;
  for (const side of [-0.8, -0.3, 0.05, 0.4, 0.85])
    for (const face of [s.panel[0] * S, (s.panel[0] + 1) * S]) {
      const [a, b] = [bright(face - 0.02, mid + side), bright(face + 0.02, mid + side)];
      assert.ok(a > 0.1 && Math.abs(a - b) < 0.05, `${face} ${side}: ${a} beside ${b}`);
    }
});
