// "LIKE A WINDOW, BOTH WAYS" (the owner, 2026-12-23): a shot goes through a window from either side and hits what is there; bodies and the wall beside it are as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, spawnEnemy, step } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { cellSolid } from '../src/engine/simcore.js';
import { windowsOf } from '../src/render/quayworks.js';
import { LIP, baysOf, gapAt, inPane } from '../src/engine/panes.js';
import * as THREE from 'three';
import { buildLevel } from '../src/render/levelmesh.js';
import { texProxy } from './stubs.js';

const map = loadMapFile('maps/C1E1M01.json'),
  // (a window over the ceiling of the room behind it looks out over that room's roof)
  open = (m, w) => {
    const [cx, cz] = [w.cell[0] - w.n[0], w.cell[1] - w.n[2]],
      k = m.kind(cx, cz);
    return k === 'outdoor' || (k === 'floor' && m.ceilingAt(cx, cz) > w.p[1]);
  };
test('the windows the rules know are the windows that are drawn', () => {
  for (const f of fs.readdirSync('maps')) {
    const m = loadMapFile('maps/' + f),
      drawn = windowsOf(m).filter((w) => open(m, w));
    assert.equal(m.panes?.size ?? 0, drawn.length, f);
    for (const w of drawn) {
      const q = m.panes.get(w.cell[1] * m.w + w.cell[0]);
      assert.ok(Math.abs(q.y[0] - (w.p[1] - w.h / 2)) < 0.01 && Math.abs(q.y[1] - (w.p[1] + w.h / 2)) < 0.01 && q.w === w.w, `${f} ${w.cell}`);
    }
  }
});
/** one shot from one side of the ferry hall's window at a Tollbearer on the other, `aside` metres along the wall from its middle */
function shoot(from, to, aside, weapon) {
  const w = createWorld(map, { seed: 5, difficulty: 'easy' }),
    z = 31 + aside,
    p = w.player;
  w.enemies.length = 0;
  w.props = [];
  Object.assign(p, { x: from, z, y: 0, yaw: to > from ? -Math.PI / 2 : Math.PI / 2, pitch: -0.02, weapon });
  if (!p.weapons.includes(weapon)) p.weapons.push(weapon);
  Object.assign(p.ammo, { flare: 10, shell: 10, rivet: 50 });
  const e = spawnEnemy(w, 'tollbearer', to, z, 0),
    hp = e.hp;
  e.stunT = 9; // (it stands still: this is about the window)
  for (let i = 0; i < 40; i++) step(w, { move: [0, 0], yaw: 0, pitch: 0, fire: true, aim: true });
  return hp - e.hp;
}
test('a shot goes through it, in and out; not through the wall beside it', () => {
  const near = windowsOf(map).find((w) => w.cell[0] === 33 && w.cell[1] === 15);
  assert.ok(near && cellSolid(createWorld(map, { seed: 1 }), 33, 15), 'still a wall for a body');
  for (const gun of ['scattergun', 'flare', 'rivet']) {
    assert.ok(shoot(64.6, 70.5, 0, gun) > 0, gun + ' from the yard');
    assert.ok(shoot(70.5, 64.6, 0, gun) > 0, gun + ' from the hall');
    assert.equal(shoot(64.6, 70.5, 1.6, gun), 0, gun + ' at the bricks');
  }
});

// "DEEPEST WINDOWS EVER! Is there a way to make it like an actual window? Not a tunnel but a hole?" (the owner, F9, 2026-12-24)
test('a hole and not a tunnel: from most places in the room and in the yard you see out, and in', () => {
  const S = map.cell,
    old = (d, u, y, q) => Math.abs(u) <= q.w / 2 && y >= q.y[0] && y <= q.y[1];
  for (const b of new Set([...baysOf(map).values()].flat())) {
    // sight lines from the room (2.5 m in, up to 3 m to each side) to a point 1.5 m outside, at eye height
    let open = 0,
      was = 0,
      all = 0;
    for (let a = -3; a <= 3; a += 0.25)
      for (let c = -3; c <= 3; c += 0.25) {
        all++;
        let now = true,
          then = true;
        for (let k = 0; k <= 40; k++) {
          const d = 4.5 - (6 * k) / 40,
            u = a + ((c - a) * k) / 40;
          if (d < 0 || d > S) continue;
          then &&= old(d, u, 1.6, b.q);
          now &&= inPane(map, b.x + b.n[0] * d + b.t[0] * u, 1.6, b.z + b.n[1] * d + b.t[1] * u);
        }
        open += now;
        was += then;
      }
    const boxed = Math.min(...b.side) < 1;
    assert.ok(open > was * (boxed ? 1.15 : 1.4), `window ${b.q.at}: ${open} lines of ${all}, ${was} before`);
  }
});
test('the glass is a hand deep in the wall, and what is drawn round it is what stops a shot', () => {
  const lvl = buildLevel(map, texProxy()),
    solid = [],
    ray = new THREE.Raycaster();
  lvl.group.updateMatrixWorld(true);
  lvl.group.traverse((o) => o.isMesh && !o.isInstancedMesh && o.geometry.attributes.sTop && solid.push(o));
  for (const b of new Set([...baysOf(map).values()].flat())) {
    assert.ok(LIP < 0.3);
    for (const d of [0.1, 0.3, 0.6, 1, 1.4, 1.9]) {
      const g = gapAt(b, d),
        mid = [(g[0] + g[1]) / 2, (g[2] + g[3]) / 2],
        at = (u, y) => [b.x + b.n[0] * d + b.t[0] * u, y, b.z + b.n[1] * d + b.t[1] * u];
      for (const [u, y, reach] of [
        [1, 0, g[1] - mid[0]],
        [-1, 0, mid[0] - g[0]],
        [0, 1, g[3] - mid[1]],
        [0, -1, mid[1] - g[2]],
      ]) {
        // prettier-ignore
        ray.set(new THREE.Vector3(...at(...mid)), new THREE.Vector3(b.t[0] * u, y, b.t[1] * u));
        const h = ray.intersectObjects(solid, false)[0];
        assert.ok(h && Math.abs(h.distance - reach) < 0.02, `window ${b.q.at}, ${d} m in, toward ${u},${y}: drawn at ${h?.distance}, the rule says ${reach}`);
        assert.ok(h.face.normal.dot(ray.ray.direction) < 0, 'and one sees its face');
        assert.ok(
          inPane(map, ...at(mid[0] + u * (reach - 0.05), mid[1] + y * (reach - 0.05))) &&
            !inPane(map, ...at(mid[0] + u * (reach + 0.05), mid[1] + y * (reach + 0.05))),
        );
      }
    }
  }
});
