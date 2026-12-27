// What is left when a window is shot out (the owner, twice, 2026-12-26 and 2026-12-27: "Windows issue. All of them have it", "These windows still have an issue"):
// the edge of the wall's OUTER face hung in the air behind it as a second frame, because the wall round it is only drawn from outside. Looks from the room, straight
// out through the middle of every window nobody can stand behind, and round it: past the room's own face there is nothing that belongs to the level.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildLevel } from '../src/render/levelmesh.js';
import { buildWorks, windowsOf } from '../src/render/quayworks.js';
import { customsFront } from '../src/render/props_customs.js';
import { CUSTOMS } from '../src/render/works_customs.js';
import { texProxy } from './stubs.js';
import { shippedMap } from './helpers.js';

test('behind a window that is shot out nothing hangs in the air', () => {
  let looked = 0;
  for (const id of ['C1E1M01', 'C1E1M02']) {
    const map = shippedMap(id),
      group = buildLevel(map, texProxy()).group,
      walls = [];
    group.updateMatrixWorld(true);
    group.traverse((o) => o.isMesh && !o.userData.dressing && o.geometry.attributes.position && !o.isInstancedMesh && walls.push(o));
    for (const w of windowsOf(map)) {
      if (map.panes?.has(w.cell[1] * map.w + w.cell[0])) continue;
      looked++;
      // the four edges of the outer face, a hand inside the wall: a triangle whose middle lies there faces nobody
      const S = map.cell,
        o = new THREE.Vector3(),
        bad = [];
      for (const m of walls) {
        const p = m.geometry.attributes.position,
          ix = m.geometry.index;
        for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
          const c = new THREE.Vector3();
          for (let k = 0; k < 3; k++) c.add(o.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
          c.divideScalar(3);
          const d = -((c.x - w.p[0]) * w.n[0] + (c.z - w.p[2]) * w.n[2]),
            u = (c.x - w.p[0]) * w.t[0] + (c.z - w.p[2]) * w.t[2],
            v = c.y - w.p[1];
          if (d > S - 0.23 && d < S - 0.02 && Math.abs(u) < w.w / 2 + 0.05 && Math.abs(v) < w.h / 2 + 0.05) bad.push(m.name || m.material?.name || 'a mesh');
        }
      }
      assert.deepEqual(bad.slice(0, 3), [], `${id}, the window at ${w.cell}`);
    }
  }
  assert.ok(looked >= 4, looked + ' windows of that kind');
});

test('level 2: the high windows of the hall go through the front of the building, and a pane inside takes its twin outside with it (the owner, 2026-12-27)', () => {
  const map = shippedMap('C1E1M02'),
    slab = (w, h, d, m, x, y, z) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      return b;
    },
    front = customsFront(CUSTOMS.front, { brick: new THREE.MeshBasicMaterial() }, slab),
    tall = windowsOf(map).filter((w) => w.front),
    hits = (y, z) => new THREE.Raycaster(new THREE.Vector3(50, y, z), new THREE.Vector3(-1, 0, 0), 0, 9).intersectObject(front, true).length;
  front.updateMatrixWorld(true);
  assert.equal(tall.length, 8);
  for (const w of tall) for (const dz of [-0.6, 0, 0.6]) for (const dy of [-1.3, 0, 1.3]) assert.equal(hits(w.p[1] + dy, w.p[2] + dz), 0, `${w.cell}: clear`);
  assert.ok(hits(6.5, 87) > 0 && hits(6.5, 65) > 0, 'where the hall has none, the front is a wall');
  const tex = texProxy(),
    works = buildWorks(map, (k) => tex[k]),
    twins = works.glazing.filter((q) => q.twin && tall.some((w) => w.cell.join() === q.cell.join()));
  assert.equal(twins.length, 8, 'glass outside too, each tied to the pane inside');
});
