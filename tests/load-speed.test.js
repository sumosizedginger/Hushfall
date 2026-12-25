// A LEVEL LOADS FAST (the owner, 2026-12-23: "level 1 and 2 load slow"). What took 10 of the 15 seconds: the cache of shared materials made its key with
// JSON.stringify, which asks a texture for its toJSON first, and that encodes the whole painting as a PNG, once for every material anybody asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { lam, bas } from '../src/render/models.js';
import { buildLevel } from '../src/render/levelmesh.js';
import { loadMapFile } from '../src/engine/harness.js';
import { FINISHED } from './helpers.js';

/** textures that shout when somebody turns them into text */
const painted = () => {
  const made = {};
  let asked = 0;
  const tex = new Proxy(
    {},
    {
      get(_, n) {
        if (typeof n !== 'string') return undefined;
        if (n.startsWith('light_')) return null;
        if (!made[n]) {
          made[n] = new THREE.Texture();
          made[n].name = n;
          made[n].toJSON = () => (asked++, { uuid: made[n].uuid });
        }
        return made[n];
      },
    },
  );
  return { tex, asked: () => asked };
};

test('asking for a shared material never turns its painting into text, and the same question gets the same material', () => {
  const { tex, asked } = painted();
  for (const make of [lam, bas]) {
    const a = make({ map: tex.crate, color: 0x804020, side: THREE.DoubleSide });
    assert.equal(make({ map: tex.crate, color: 0x804020, side: THREE.DoubleSide }), a);
    assert.equal(make({ map: tex.crate, color: new THREE.Color(0x804020), side: THREE.DoubleSide }), a);
    for (const other of [
      { map: tex.barrel, color: 0x804020, side: THREE.DoubleSide },
      { map: tex.crate, color: 0x804021, side: THREE.DoubleSide },
      { map: tex.crate, color: 0x804020 },
      { color: 0x804020, side: THREE.DoubleSide },
      { map: tex.crate, color: new THREE.Color(0x112233), side: THREE.DoubleSide },
    ])
      assert.notEqual(make(other), a, JSON.stringify(Object.keys(other)));
  }
  assert.equal(asked(), 0);
});

for (const id of new Set([...FINISHED, 'C1E1M03']))
  test(`${id}: building the level turns no painting into text`, () => {
    const { tex, asked } = painted();
    buildLevel(loadMapFile(`maps/${id}.json`), tex, { field: false });
    assert.equal(asked(), 0);
  });
