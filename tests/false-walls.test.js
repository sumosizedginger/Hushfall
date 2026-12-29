// NO WALL YOU CAN WALK THROUGH (the owner, F9 on level 6, 2026-12-29: "I just walked through a wall... And it has no wall..."): the boards under the hall's eaves hung
// across the way out of its gallery. Wherever a body can step from one cell to the next, nothing opaque of the set pieces may close the way at the height of the eyes.
// And THE BELL HANGS WHERE IT IS HIT (the same day: "Can't shoot the bell?"): its tower had been moved and the simulation's target had not.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { STEP } from '../src/engine/defs.js';
import { WORKS, buildWorks } from '../src/render/quayworks.js';
import { BELL } from '../src/render/quaybell.js';
import { buildTree, gather, tracer } from '../tools/dev/raytrace.mjs';

const ids = Object.keys(WORKS);
/** the places where a drawn piece shuts a way that is open: ['x,z', ...] */
export function falseWalls(map, root) {
  const G = gather(root),
    hit = tracer(buildTree(G.P)),
    props = new Set(map.props.map((p) => Math.floor(p.x / map.cell) + ',' + Math.floor(p.z / map.cell))),
    S = map.cell,
    walk = (x, z) => ['floor', 'outdoor'].includes(map.kind(x, z)) && !props.has(x + ',' + z),
    bad = [];
  for (let z = 0; z < map.h; z++)
    for (let x = 0; x < map.w; x++)
      for (const [a, b] of [
        [1, 0],
        [0, 1],
      ]) {
        if (!walk(x, z) || !walk(x + a, z + b) || Math.abs(map.floor(x, z) - map.floor(x + a, z + b)) > STEP) continue;
        const y = Math.max(map.floor(x, z), map.floor(x + a, z + b)) + 1.6,
          // (three lines across the cell: a post, a pod's stalk or a lamp in the way of one of them is no wall)
          shut = [-0.6, 0, 0.6].filter((o) => {
            const from = [(x + 0.5) * S + b * o, y, (z + 0.5) * S + a * o];
            const n = (d) => hit(from[0] + (d < 0 ? a * S : 0), y, from[2] + (d < 0 ? b * S : 0), d * a, 0, d * b, S, true);
            return [1, -1].some((d) => n(d) >= 0);
          });
        if (shut.length === 3) bad.push(x + ',' + z);
      }
  return bad;
}
const tex = () => new THREE.Texture();

test('nothing drawn shuts a way a body can walk, on any level with set pieces', () => {
  for (const id of ids) {
    const map = loadMapFile(`maps/${id}.json`);
    assert.deepEqual(falseWalls(map, buildWorks(map, tex, { fade: false }).still), [], id);
  }
});

test('(the test can fail: a board across one doorway is found)', () => {
  const map = loadMapFile('maps/C1E1M06.json'),
    g = new THREE.Group(),
    m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5, 6), new THREE.MeshLambertMaterial());
  m.position.set(54.33, 7.5, 21);
  g.add(m);
  assert.ok(falseWalls(map, g).includes('26,10'));
});

test('the great bell is hit where it hangs', () => {
  for (const id of ids) {
    const map = loadMapFile(`maps/${id}.json`),
      t = map.targets.find((q) => q.id === 'bell'),
      tower = map.scenery.find((s) => s.great);
    if (!t || !tower || t.hill) continue;
    const k = tower.scale ?? 1;
    assert.ok(
      Math.hypot(t.x - tower.x, t.z - tower.z, t.y - (tower.y ?? 0) - BELL.centre * k) < 1,
      `${id}: the bell hangs at ${tower.x}, ${tower.z} and is hit at ${t.x}, ${t.z}, ${t.y} m up`,
    );
  }
});
