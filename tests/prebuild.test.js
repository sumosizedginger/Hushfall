// A LEVEL AHEAD OF TIME (game/prebuild.js, render/steps.js, GameView.take): built in slices behind the title or on the ferry, a level must be the very same level,
// and a view warmed up with a stand-in world must show the world it is given as if it had been made for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameView } from '../src/render/view.js';
import { buildLevel, levelSteps } from '../src/render/levelmesh.js';
import { Prebuild } from '../src/game/prebuild.js';
import { drain, slice } from '../src/render/steps.js';
import { createWorld, step, drainEvents } from '../src/engine/world.js';
import { loadMapFile } from '../src/engine/harness.js';
import { texProxy, stubRenderer } from './stubs.js';
import { hungOf, hurtHung } from '../src/engine/falls.js';
import { rowsOf, tip } from '../src/engine/topple.js';
import { FINISHED } from './helpers.js';

/** everything that is drawn, as text: where it stands, whether it shows, how much of it there is, what it wears */
function picture(root) {
  const out = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLight) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const p = o.geometry?.attributes.position,
      m = [o.material].flat()[0];
    let sum = 0;
    if (p) for (let i = 0; i < p.array.length; i += 7) sum += p.array[i] * ((i % 13) + 1);
    out.push(
      [
        o.type,
        o.matrixWorld.elements.map((v) => +v.toFixed(3)).join(), // (a number again: -0.000 and 0.000 are one place)
        p?.count ?? (o.intensity && +o.intensity.toPrecision(4)), // (one part in a thousand: 79.6445 and 79.6446 are one lamp)
        sum.toFixed(2),
        m?.color?.getHexString() ?? '',
        m?.opacity ?? '',
        o.isInstancedMesh ? o.count : '',
      ].join('|'),
    );
  });
  return out.sort();
}
const same = (a, b, what) => {
  const A = picture(a),
    B = picture(b);
  assert.ok(A.length > 50, `${what}: a level has things in it (${A.length})`);
  const odd = [
    ...A.filter((x) => !B.includes(x)).map((x) => 'only in the first: ' + x),
    ...B.filter((x) => !A.includes(x)).map((x) => 'only in the second: ' + x),
  ];
  assert.equal(A.length, B.length, `${what}: ${odd.slice(0, 6).join('\n')}`);
  assert.deepEqual(odd.slice(0, 6), [], what);
};

for (const id of FINISHED)
  test(`${id}: built in slices it is the same level, and no slice does it all`, () => {
    const map = loadMapFile(`maps/${id}.json`),
      job = levelSteps(map, texProxy(), {});
    let clock = 0,
      stops = 0,
      r;
    do {
      stops++;
      r = slice(job, 5, () => (clock += 1)); // (a clock of its own: five steps a slice, on any machine)
    } while (!r.done);
    assert.ok(stops > 200, `${stops} slices`);
    same(buildLevel(map, texProxy()).group, r.value.group, id);
  });

test('the level ahead: taken when ready, finished on the spot when half done, let go when it is another', () => {
  const made = [];
  const P = new Prebuild(function* (id) {
    for (let i = 0; i < 5; i++) yield;
    made.push(id);
    return { id };
  });
  assert.equal(P.take('A'), null, 'nothing was asked for');
  P.want('A');
  while (!P.step(0));
  P.want('A');
  assert.equal(P.take('A').id, 'A');
  assert.deepEqual(made, ['A'], 'built once');
  assert.equal(P.take('A'), null, 'given away once: two views never share a mesh');
  P.want('B');
  P.step(0);
  assert.equal(P.take('B').id, 'B', 'the rest on the spot');
  P.want('C');
  P.step(0);
  assert.equal(P.take('D'), null);
  assert.equal(P.step(5), false, 'and C is let go');
  assert.equal(drain((function* () {})()), undefined);
});

/** a world of the map somebody has played for `n` ticks: walking, turning, shooting */
function played(map, difficulty, n) {
  const w = createWorld(map, { seed: 5, difficulty });
  for (let i = 0; i < n && w.status !== 'dead'; i++) {
    step(w, { move: [Math.sin(i / 50), 1], yaw: i / 90, pitch: 0, fire: i % 40 < 3, use: i % 60 === 0 });
    w.player.hp = 100;
    drainEvents(w);
  }
  return w;
}
/** ... and everything that can come down has come down and lies there */
function fallen(map) {
  const w = createWorld(map, { seed: 5, difficulty: 'easy' });
  for (const h of hungOf(map)) hurtHung(w, { h, cut: true }, 1e4);
  for (const r of rowsOf(map)) tip(w, r.id, r.across?.[0] ?? 1, r.across?.[1] ?? 0, () => {});
  for (let i = 0; i < 400; i++) {
    step(w, { move: [0, 0], yaw: 0, pitch: 0 });
    w.player.hp = 100;
    drainEvents(w);
  }
  assert.ok(Object.keys(w.smash.falls).length > 5 && Object.values(w.smash.falls).every((f) => f.down != null), 'all of it is down');
  return w;
}
for (const id of FINISHED)
  for (const [what, make] of [
    ['a fresh start on Hard', (map) => createWorld(map, { seed: 9, difficulty: 'hard' })],
    ['a save from the middle', (map) => played(map, 'easy', 900)],
    ['a save with everything shot down', fallen],
  ])
    test(`${id}: a view warmed up with a stand-in shows ${what} as its own view would`, () => {
      const map = loadMapFile(`maps/${id}.json`),
        world = make(map),
        ready = (w) => {
          const v = new GameView(stubRenderer(), texProxy(), map, w);
          v.setSize(640, 360, 640);
          v.setLook({ outline: true, paint: true });
          v.getReady(w);
          return v;
        },
        warm = ready(createWorld(map, { seed: 1, difficulty: 'normal' })),
        own = ready(world);
      warm.take(world);
      warm.getReady(world);
      for (const v of [warm, own]) v.render(world, 1, 0);
      same(own.scene, warm.scene, id + ', ' + what);
      assert.deepEqual(picture(warm.weaponScene), picture(own.weaponScene), 'the gun in the hand');
    });
