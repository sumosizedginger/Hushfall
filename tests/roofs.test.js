// "NO ROOF?" (the owner, 2026-12-23, three times): on a level with set pieces you can climb, and on Customs Hall you fly over it. Every room has a roof on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import * as THREE from 'three';
import { fromAbove, headless, holes, skyFrom } from '../tools/dev/hole-hunt.mjs';
import { buildWorks, gable, WORKS } from '../src/render/quayworks.js';
import { hutAt } from '../src/engine/huts.js';
import { FINISHED } from './helpers.js';

// a level that is all under the town has no outside to look at it from: there the question is whether any ceiling is missing over your head
for (const id of FINISHED.filter((q) => WORKS[q].under))
  test(`${id}: nobody under the ground sees the sky, except up the one hole that is meant for it`, () => {
    const { eye } = WORKS[id].under;
    assert.deepEqual(skyFrom(id, eye), []);
    let gone = 0;
    const holed = skyFrom(id, eye, (g) =>
      g.traverse((o) => o.isMesh && /ceiling/.test(o.material.name || o.material.map?.name || '') && (gone++, (o.visible = false))),
    );
    assert.ok(gone && holed.length > 50, `(without its ceilings it would be seen: ${gone} taken away, ${holed.length} cells)`);
  });

for (const id of FINISHED.filter((q) => !WORKS[q].under))
  test(`${id}: every indoor cell lies under a roof, higher than its ceiling at the eaves, and no roof has a hole in it`, () => {
    const map = loadMapFile(`maps/${id}.json`),
      roofs = WORKS[id].roofs,
      bare = [];
    for (let z = 0; z < map.h; z++)
      for (let x = 0; x < map.w; x++) {
        if (!['floor', 'door', 'secret'].includes(map.kind(x, z)) || hutAt(map, x, z)) continue; // (a hut has its own: tests/hut-look.test.js)
        const px = (x + 0.5) * map.cell,
          pz = (z + 0.5) * map.cell;
        if (!roofs.some((R) => !R.open && px > R.box[0] && px < R.box[2] && pz > R.box[1] && pz < R.box[3] && R.y + 1e-6 >= map.ceilingAt(x, z)))
          bare.push([x, z]);
      }
    // (a doorway under a wall, the deck of a ship under the deck above it: no roof of the list, so it is looked at from over it)
    if (!bare.length) return;
    assert.deepEqual(fromAbove(id, bare).map(String), []);
    const off = (g) => g.traverse((o) => o.isMesh && (o.visible = false));
    assert.equal(fromAbove(id, bare, off).length, bare.length, '(with nothing drawn it would be seen)');
  });

// (level 6, 2026-12-29: its six pillars were chimneys to whoever stood on the high wall, and no test looked down)
for (const id of FINISHED.filter((q) => !WORKS[q].under))
  test(`${id}: a pillar one can look down on has a head`, () => {
    const r = headless(id);
    assert.deepEqual(r.open, []);
    const off = (g) => g.traverse((o) => o.isMesh && (o.visible = false));
    if (r.seen) assert.equal(headless(id, off).open.length, r.seen, '(with nothing drawn it would be seen)');
  });

const skins = new Proxy({}, { get: (o, k) => (o[k] ??= new THREE.MeshBasicMaterial({ name: String(k) })) });
/** every triangle of a group in the world: [a, b, c, its side of the material] */
function faces(group) {
  const out = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      p = g.attributes.position,
      v = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
    for (let i = 0; i + 2 < v.length; i += 3) out.push([v[i], v[i + 1], v[i + 2], o.material.side === THREE.DoubleSide]);
  });
  return out;
}
/** what a ray meets first, drawn or not: { t, back }. A back is not drawn: the eye goes through it, and that is a hole */
function first(tris, from, dir) {
  const ray = new THREE.Ray(from, dir),
    hit = new THREE.Vector3();
  let best = null;
  for (const [a, b, c, both] of tris) {
    if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
    const t = hit.distanceTo(from);
    if (!best || t < best.t - 1e-4) best = { t, back: !both && !ray.intersectTriangle(a, b, c, true, new THREE.Vector3()) };
  }
  return best;
}

test('a roof is whole from every side: whoever looks at its slopes, its ends or its boards meets the drawn side of something', () => {
  const holes = [];
  for (const id of FINISHED)
    WORKS[id].roofs.forEach((R, n) => {
      const low = Math.min(R.low ?? 3, R.y - 0.2),
        tris = faces(gable({ ...R, walls: undefined }, skins, low, R.y - 0.1)),
        [x0, z0, x1, z1] = R.box,
        X = R.axis === 'x',
        [xm, zm] = [(x0 + x1) / 2, (z0 + z1) / 2],
        bad = {};
      // [name, a point of the hull, the way out from it]
      const looks = [];
      for (const k of [0.13, 0.37, 0.61, 0.88]) {
        const x = x0 + (x1 - x0) * k,
          z = z0 + (z1 - z0) * k,
          y = low + (R.y - low) * k;
        for (const s of [-1, 1]) {
          looks.push(['boards ' + s, X ? [x, y, s < 0 ? z0 : z1] : [s < 0 ? x0 : x1, y, z], X ? [0, 0, s] : [s, 0, 0]]);
          looks.push([
            'end ' + s,
            X ? [s < 0 ? x0 : x1, R.y + R.rise * 0.3 * k, zm + k] : [xm + k, R.y + R.rise * 0.3 * k, s < 0 ? z0 : z1],
            X ? [s, 0, 0] : [0, 0, s],
          ]);
          looks.push(['under the end ' + s, X ? [s < 0 ? x0 : x1, y, z] : [x, y, s < 0 ? z0 : z1], X ? [s, 0, 0] : [0, 0, s]]);
          // from below: the underside of the eaves, along the sides and at the ends ("The awning, sticking away", the owner)
          const o = R.over ?? 0.55;
          // (and the board along the verge, met from straight ahead)
          const edge = R.y + R.rise / 2 + 0.06 - (o * R.rise) / (X ? z1 - z0 : x1 - x0) / 2;
          looks.push([
            'verge ' + s,
            X ? [s < 0 ? x0 - o : x1 + o, edge, zm + (z1 - z0) / 4] : [xm + (x1 - x0) / 4, edge, s < 0 ? z0 - o : z1 + o],
            X ? [s, 0, 0] : [0, 0, s],
          ]);
          if (o > 0.2) {
            const under = R.y - (o / 2) * (R.rise / ((X ? z1 - z0 : x1 - x0) / 2));
            looks.push([
              'eaves ' + s,
              X ? [x, under, s < 0 ? z0 - o / 2 : z1 + o / 2] : [s < 0 ? x0 - o / 2 : x1 + o / 2, under, z],
              X ? [0, -1.6, s] : [s, -1.6, 0],
            ]);
            looks.push([
              'eaves at the end ' + s,
              X
                ? [s < 0 ? x0 - o / 2 : x1 + o / 2, R.y + R.rise / 2, zm + (z1 - z0) / 4]
                : [xm + (x1 - x0) / 4, R.y + R.rise / 2, s < 0 ? z0 - o / 2 : z1 + o / 2],
              X ? [s, -1.6, 0] : [0, -1.6, s],
            ]);
          }
          looks.push([
            'slope ' + s,
            X ? [x, R.y + R.rise / 2, zm + (s * (z1 - z0)) / 4] : [xm + (s * (x1 - x0)) / 4, R.y + R.rise / 2, z],
            X ? [0, 0.8, s] : [s, 0.8, 0],
          ]);
        }
      }
      for (const [name, at, out] of looks)
        for (const turn of [-0.9, 0, 0.8])
          for (const lift of name.startsWith('slope') ? [0, 0.6] : [-0.35, 0, 0.3]) {
            const d = new THREE.Vector3(...out).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
            d.y += lift;
            d.normalize();
            const p = new THREE.Vector3(...at),
              h = first(tris, p.clone().addScaledVector(d, 30), d.clone().negate());
            if (!h || h.back || h.t > 31.5) bad[name] = (bad[name] ?? 0) + 1;
          }
      if (Object.keys(bad).length) holes.push(`${id} roof ${n}: ${JSON.stringify(bad)}`);
    });
  assert.deepEqual(holes, []);
});

test('nothing is drawn across a way through: from any cell to the next, at the height of the eyes, there and back ("Door is open...", the owner)', () => {
  for (const id of FINISHED) {
    const map = loadMapFile(`maps/${id}.json`),
      S = map.cell,
      tris = faces(buildWorks(map, () => new THREE.Texture(), { fade: false }).still),
      // (what stands in a cell of its own, a chimney, the drum of a winch, is walked round: the map has a prop there that no body goes through)
      stands = new Set(map.props.filter((p) => ['solid', 'post'].includes(p.kind)).map((p) => p.at.map(Math.floor).join())),
      open = (x, z) => map.kind(x, z) !== 'wall' && !stands.has(x + ',' + z),
      shut = [];
    for (let z = 0; z < map.h; z++)
      for (let x = 0; x < map.w; x++)
        for (const [dx, dz] of [
          [1, 0],
          [0, 1],
        ]) {
          // prettier-ignore
          if (!open(x, z) || !open(x + dx, z + dz)) continue;
          if (map.kind(x, z) === 'water' && map.kind(x + dx, z + dz) === 'water') continue; // (the bow of a ship lies there, and nobody walks on the sea)
          const y = Math.max(map.floor(x, z), map.floor(x + dx, z + dz)) + 1.6,
            [ax, az, bx, bz] = [(x + 0.5) * S, (z + 0.5) * S, (x + dx + 0.5) * S, (z + dz + 0.5) * S],
            near = tris.filter(
              (t) =>
                Math.min(t[0].x, t[1].x, t[2].x) <= bx &&
                Math.max(t[0].x, t[1].x, t[2].x) >= ax &&
                Math.min(t[0].z, t[1].z, t[2].z) <= bz &&
                Math.max(t[0].z, t[1].z, t[2].z) >= az,
            );
          const h = near.length && first(near, new THREE.Vector3(ax, y, az), new THREE.Vector3(dx, 0, dz));
          if (h && h.t < S) shut.push(`${x},${z}>${x + dx},${z + dz}`);
        }
    assert.deepEqual(shut, [], id);
  }
});

// (two looks in some hundred thousand are the slivers between ragged slates; a shut pod is met from inside only by an eye that cannot be there)
for (const id of FINISHED)
  test(`${id}: from every place a player can stand, no surface is met from its undrawn side with only the sky behind it`, () => {
    const seen = holes(id, 400).filter((q) => q.sky > 2 && !/^pod_/.test(q.who));
    assert.deepEqual(
      seen.map((q) => `${q.who} at ${q.at} from ${q.from}: ${q.sky}`),
      [],
    );
  });
