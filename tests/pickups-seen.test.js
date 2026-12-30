// WHAT CAN BE TAKEN CAN BE SEEN (2026-12-29): every part for a gun and every tin of special ammunition was an empty group for ten weeks, the double barrel at the top of
// the lighthouse among them. The pickup's card told the player what they had found; nothing had stood there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PICKUPS } from '../src/engine/defs.js';
import { pickupMaker } from '../src/render/pickups.js';

/** what is wrong with the look of a thing that lies there, or null */
function unseen(g) {
  let drawn = 0;
  g.updateMatrixWorld(true);
  g.traverse((m) => m.isMesh && m.visible && (drawn += (m.geometry.index ?? m.geometry.attributes.position).count / 3));
  const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()),
    most = Math.max(size.x, size.y, size.z);
  if (!drawn) return 'nothing is drawn';
  if (most < 0.2 || most > 2.6) return `${most.toFixed(2)} m`;
  return null;
}

test('every kind of thing one can pick up has a shape, of a size one notices', () => {
  assert.equal(unseen(new THREE.Group()), 'nothing is drawn', 'an empty group is found out');
  const bad = Object.keys(PICKUPS).flatMap((k) => {
    const why = unseen(pickupMaker(k)(k, null, null, null));
    return why ? [k + ': ' + why] : [];
  });
  assert.deepEqual(bad, []);
});

test('the parts and the tins are told apart: no two have the same shape, and none is a plain box', () => {
  const kinds = Object.keys(PICKUPS).filter((k) => /^(mod|ld)_/.test(k)),
    marks = new Map();
  assert.ok(kinds.length >= 15);
  for (const k of kinds) {
    let n = 0;
    const tones = new Set();
    pickupMaker(k)(k).traverse((m) => {
      if (!m.isMesh) return;
      const at = m.geometry.attributes;
      n += at.position.count;
      for (const v of at.position.array) assert.ok(Number.isFinite(v), k);
      for (let i = 0; i < at.color.count; i += 7) tones.add([at.color.getX(i), at.color.getY(i), at.color.getZ(i)].map((v) => v.toFixed(1)).join());
    });
    assert.ok(n > 900, `${k}: ${n} corners`);
    const mark = n + '|' + [...tones].sort().join(';');
    assert.ok(!marks.has(mark), k + ' looks like ' + marks.get(mark));
    marks.set(mark, k);
  }
});
