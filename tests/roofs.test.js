// "NO ROOF?" (the owner, 2026-12-23, three times): on a level with set pieces you can climb, and on Customs Hall you fly over it. Every room has a roof on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapFile } from '../src/engine/harness.js';
import { WORKS } from '../src/render/quayworks.js';

for (const id of ['C1E1M01', 'C1E1M02'])
  test(`${id}: every indoor cell lies under a roof, higher than its ceiling at the eaves, and no roof has a hole in it`, () => {
    const map = loadMapFile(`maps/${id}.json`),
      roofs = WORKS[id].roofs,
      bare = [];
    for (let z = 0; z < map.h; z++)
      for (let x = 0; x < map.w; x++) {
        if (!['floor', 'door', 'secret'].includes(map.kind(x, z))) continue;
        const px = (x + 0.5) * map.cell,
          pz = (z + 0.5) * map.cell;
        if (!roofs.some((R) => !R.open && px > R.box[0] && px < R.box[2] && pz > R.box[1] && pz < R.box[3] && R.y + 1e-6 >= map.ceilingAt(x, z)))
          bare.push(`${x},${z}`);
      }
    assert.deepEqual(bare, []);
  });
