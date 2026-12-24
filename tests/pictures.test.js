// WHAT HANGS ON THE WALLS CAN BE SEEN (2026-12-24): a pillar stood in front of four new pictures, and a sign's words ran off its board.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadMapFile } from '../src/engine/harness.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { GHOST, inked, wear } from '../src/render/ghostsign.js';
import { FRAMES, picture, tallOf } from '../src/render/pictures.js';
import { WORKS } from '../src/render/quayworks.js';
import { buildTree, gather, nodeTextures, tracer } from '../tools/dev/raytrace.mjs';
import { FINISHED } from './helpers.js';

const IDS = FINISHED;
/** the box of one picture hung at the origin, facing +z */
const boxOf = (P) => new THREE.Box3().setFromObject(picture({ ...P, at: [0, 0, 0], n: [0, 1] }));

for (const id of IDS)
  test(`${id}: nothing on a wall stands in front of a picture (what stands on the floor half a metre off is another matter)`, () => {
    const { group } = buildLevel(loadMapFile(`maps/${id}.json`), nodeTextures(), { field: false, lampBake: false }),
      hit = tracer(buildTree(Float32Array.from(gather(group).P))),
      hidden = [];
    for (const P of WORKS[id].pictures) {
      const [nx, nz] = P.n;
      for (const u of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45])
        for (const v of [-0.42, 0, 0.42]) {
          const d = hit(P.at[0] + nz * u * P.w + nx * 0.45, P.at[1] + v * tallOf(P), P.at[2] + nx * u * P.w + nz * 0.45, -nx, 0, -nz, 3, false);
          if (d < 0.33) hidden.push(`${P.kind} ${P.text ?? ''} at ${P.at}: ${(0.45 - d).toFixed(2)} m off the wall (${u}, ${v})`);
        }
    }
    assert.deepEqual(hidden, []);
  });

test('the words of a picture stay on its board', () => {
  const wrong = [];
  for (const id of IDS)
    for (const P of WORKS[id].pictures) {
      const b = boxOf(P),
        wide = b.max.x - b.min.x;
      if (wide > P.w * (1 + 2 * (FRAMES[P.kind]?.[1] ?? 0.035)) + 0.01)
        wrong.push(`${id} ${P.kind} ${P.text ?? ''}: ${wide.toFixed(2)} m of picture on ${P.w} m`);
    }
  assert.deepEqual(wrong, []);
});

test('a name painted on a wall can still be read: more than half of every letter is there', () => {
  for (const id of IDS)
    for (const P of WORKS[id].pictures.filter((q) => q.kind === 'ghost'))
      [...P.text].forEach((ch, i) => {
        const X = (i - (P.text.length - 1) / 2) * GHOST.track,
          px = P.w / ((P.text.length - 1) * GHOST.track + 4.6);
        let brush = 0,
          left = 0;
        for (let x = -0.7; x < 5; x += GHOST.cell)
          for (let y = -0.5; y < 4.7; y += GHOST.cell)
            if (inked(ch, x, y)) {
              brush++;
              if (wear((X + x - 2) * px, (y - 2) * px, P.seed ?? 1) >= GHOST.worn) left++;
            }
        assert.ok(left > brush * 0.6, `${P.text}, the ${ch} (letter ${i + 1}): ${left} of ${brush}`);
      });
});
