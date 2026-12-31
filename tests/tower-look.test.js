// THE BELL TOWER OF ST. ORRIN AS IT IS DRAWN (level 8, src/render/towerview.js; 2026-12-31): the picture tells the truth about the rules of choir.js. A bell that cannot be
// hurt is shut; a root that no longer feeds him goes dark; what stands on the floor and stops you is what you see; and in the dark of the bud his eyes are on you.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld, step } from '../src/engine/world.js';
import { FALL, barred, hungOne } from '../src/engine/choir.js';
import { TICK } from '../src/engine/defs.js';
import { TowerView, fallenBand } from '../src/render/towerview.js';
import { shippedMap } from './helpers.js';

const map = shippedMap('C1E1M08');
const build = () => {
  const lvl = { sectorViews: map.sectors.map(() => new THREE.Group()) },
    v = new TowerView(new THREE.Scene(), map, lvl, { tex: {}, impacts: null, rnd: () => 0.5 }),
    w = createWorld(map, { seed: 1, difficulty: 'easy' }),
    run = (secs) => {
      for (let i = 0; i < secs / TICK; i++) {
        w.player.hp = 100;
        step(w, {});
        if (i % 4 === 0) v.update(w, TICK * 4, 0, false);
      }
      v.update(w, TICK, 0, false);
    };
  run(0.2);
  return { v, w, run };
};

test('a bronze flower is open exactly when the bell in it can be hurt', () => {
  const { v, w, run } = build();
  for (const [flight, cell] of [
    [null, [31, 25]],
    ['west', [16, 22]],
    ['east', [38, 20]],
  ]) {
    Object.assign(w.player, { x: cell[0] * 2 + 1, z: cell[1] * 2 + 1, y: map.floor(...cell) });
    run(1.5);
    v.bells.forEach((b, i) => {
      const e = w.enemies.find((q) => q.id === w.choir.bells[i].id);
      assert.equal(barred(w, e), map.choir.bells[i].flight !== flight, 'the rule');
      assert.ok(barred(w, e) ? b.flower.open < 0.1 : b.flower.open > 0.9, `bell ${i} seen from ${flight ?? 'the floor'}: ${b.flower.open}`);
    });
  }
});

test('broken, its light goes out and stays out', () => {
  const { v, w, run } = build(),
    lit = v.bells[1].flower.live.heart.value;
  w.enemies.find((q) => q.id === w.choir.bells[1].id).state = 'dead';
  run(2.5);
  assert.ok(lit > 0.2 && v.bells[1].flower.live.heart.value < 0.05, String(v.bells[1].flower.live.heart.value));
  assert.ok(v.bells[0].flower.live.heart.value > 0.2, 'the others live');
});

test('he hangs where the rules hang him and his face follows her; cut, his bands stand where the floor is blocked, and he is out', () => {
  const { v, w, run } = build();
  run(3);
  const he = hungOne(w);
  assert.ok(Math.abs(v.bud.group.position.y - he.hang) < 0.01 && Math.abs(v.bud.turn.rotation.y - he.yaw) < 0.01);
  assert.ok(v.bands.every((b) => !b.g.visible));
  w.switchState[map.choir.cut].used = true;
  run((map.choir.bands.length + 1) * FALL.snap + FALL.wait + 3);
  assert.equal(he.hang, undefined);
  assert.ok(!v.bud.group.visible && v.husk.visible);
  v.group.updateMatrixWorld(true);
  v.bands.forEach((b, i) => {
    const s = map.sectors.find((q) => q.id === map.choir.bands[i]),
      c = s.cells[0],
      [x, z] = Array.isArray(c) ? c : [c % map.w, Math.floor(c / map.w)],
      box = new THREE.Box3().setFromObject(b.g);
    assert.ok(b.g.visible);
    assert.ok(Math.abs(b.g.position.x - (x + 0.5) * map.cell) < 0.01 && Math.abs(b.g.position.z - (z + 0.5) * map.cell) < 0.01);
    // no more than 15 cm of nothing that stops you, and no more than 15 cm of gold one walks through
    for (const [a, side] of [['x', x], ['z', z]]) assert.ok(Math.abs(box.min[a] - side * map.cell) < 0.15 && Math.abs(box.max[a] - (side + 1) * map.cell) < 0.15, `band ${i}, ${a}: ${box.min[a]} to ${box.max[a]}, the cell from ${side * map.cell}`); // prettier-ignore
  });
  const high = new THREE.Box3().setFromObject(fallenBand(0, 2, 3)).max.y;
  assert.ok(high > 2.5 && high < 3.2, 'as high as what stops a shot: ' + high);
});
