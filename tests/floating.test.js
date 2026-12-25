// NOTHING FLOATS AND NOTHING FLICKERS (tools/dev/level-laws.mjs, 20). float-hunt.mjs builds a level, joins every piece to what it touches, and looks from every place
// a player can stand for what hangs on nothing, and for two paints on one spot that fight for it. Each level gets one of each hung up in it first, before the
// player's eyes: the hunt has to find those two AND NOTHING ELSE. Slow (half a minute a level): FULL_AUDIT=1, or the level's card (tools/dev/level-card.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FINISHED } from './helpers.js';
import { flaws, hunt } from '../tools/dev/float-hunt.mjs';

const mat = (name) => Object.assign(new THREE.MeshLambertMaterial(), { name });
/** a box that hangs in the air three metres before the player, with a sign painted on the very face that looks at them */
function hang(group, map) {
  const { x, z, yaw } = map.spawn,
    y = map.floor(Math.floor(x / map.cell), Math.floor(z / map.cell)) + 1.5,
    box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), mat('PLANTED_BOX')),
    sign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), mat('PLANTED_SIGN'));
  sign.position.z = 0.4;
  box.add(sign);
  box.position.set(x - Math.sin(yaw) * 3, y, z - Math.cos(yaw) * 3);
  box.rotation.y = yaw;
  group.add(box);
}
test('what counts, and what does not: a gap a player can see, not a finger, not a flame, not a thing seen once', () => {
  const thing = (gap, seen, kind) => ({ gap, seen, kinds: new Set([kind]), mats: new Set(['a']), lo: [0, 0, 0], hi: [2, 2, 2] });
  const floating = [thing(0.35, 14, 'solid'), thing(0.05, 90, 'solid'), thing(0.4, 1, 'solid'), thing(2, 50, 'live')],
    fights = [{ n: 5, who: 'b / c', at: [5, 1, 1] }, { n: 1, who: 'b / c', at: [6, 1, 1] }]; // prettier-ignore
  assert.deepEqual(flaws({ floating, fights }), ['a hangs 35 cm from anything at 1.0,1.0,1.0', 'b / c flicker at 5,1,1']);
});

if (process.env.FULL_AUDIT || process.env.LAW_LEVEL)
  for (const id of FINISHED)
    test(`${id}: the box and the sign I hung up are found, and nothing else floats or flickers`, () => {
      const got = flaws(hunt(id, 200, hang)),
        mine = got.filter((s) => s.includes('PLANTED'));
      assert.ok(mine.some((s) => /hangs/.test(s)) && mine.some((s) => /flicker/.test(s)), 'the hunt sees: ' + mine);
      assert.deepEqual(got.filter((s) => !s.includes('PLANTED')), []); // prettier-ignore
    });
