// WHAT THE OWNER COULD NOT FIND, OR COULD NOT DO, ON 2026-12-26 (their second Easy play of levels 1 to 5): the last secret of level 5, the last form of level 2, a rack of
// candles no shot would bring down, and a Marksman who aimed at them through a window nobody can see through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, spawnEnemy, step, drainEvents, wakeEnemy } from '../src/engine/world.js';
import { ringsOf, quiet } from '../src/game/finds.js';
import { formsLeft } from '../src/game/ui.js';
import { formsOf } from '../src/engine/forms.js';
import { hungOf, hungAt, hurtHung } from '../src/engine/falls.js';
import { breakPane, glassBetween } from '../src/engine/glass.js';

const world = (id) => createWorld(loadMapFile(`maps/${id}.json`), { seed: 3, difficulty: 'easy' }),
  run = (w, n, each) => {
    const seen = [];
    for (let i = 0; i < n; i++) {
      each?.();
      step(w, {});
      seen.push(...drainEvents(w));
    }
    return seen;
  };

test('the remaining-secret check runs in the gameplay step even while either map is hidden or open', () => {
  const main = readFileSync(new URL('../src/game/main.js', import.meta.url), 'utf8');
  const step = main.slice(main.indexOf('function stepOnce('), main.indexOf('// ---- devices'));
  assert.ok(step.includes('quiet(g.world)'), 'the check belongs to the fixed step');
  assert.ok(!main.slice(main.indexOf('const showMap =')).includes('quiet(g.world)'), 'drawing does not decide whether the secrets are revealed');
});

test('level 5: the crate shot off its hoist, from wherever, lies on the ledge under the stair, and she says so when she comes to the stair', () => {
  const w = world('C1E1M05');
  for (const e of w.enemies) Object.assign(e, { hp: 0, state: 'dead' });
  const said = (l) => l.some((e) => e.type === 'message' && e.id === 'ledge');
  const h = hungOf(w.map).find((q) => q.key === 'cargo:5'),
    ledge = w.map.secrets.find((s) => s.id === 'ledge').cells.map(String);
  assert.ok(ledge.includes(String([Math.floor(h.x / 2), Math.floor(h.z / 2)])), 'this crate hangs over that ledge');
  hurtHung(w, { h, cut: true }, 1);
  assert.ok(!said(run(w, 180)), 'not at the bottom of the town');
  Object.assign(w.player, { x: 75, z: 61, y: 19.5 });
  assert.ok(said(run(w, 30)), 'at the stair');
});
test('a level is quiet when nobody is left and no pod is shut; then what was missed is ringed, and what was found is not', () => {
  const w = world('C1E1M05'),
    g = { quiet: true, forms: false };
  w.stats.kills = 5;
  assert.equal(quiet(w), false, 'they are all alive');
  for (const e of w.enemies) Object.assign(e, { hp: 0, state: 'dead' });
  assert.equal(quiet(w), false, 'the pods are still shut');
  assert.equal(ringsOf(w, { quiet: false }).length, 0);
  assert.equal(ringsOf(w, g).length, 5);
  w.secretsFound.push('oil-store', 'locker', 'lamplit', 'watch');
  const [last, ...more] = ringsOf(w, g);
  assert.equal(more.length, 0);
  assert.deepEqual([last.x, last.z], [73, 61], 'the ledge');
});
test('level 2: the steel door, asked, rings the papers it is short of, and says where the last one is', () => {
  const w = world('C1E1M02');
  assert.equal(ringsOf(w, { forms: true }).length, 7);
  w.messagesSeen.push(...w.map.forms.of.map((f) => f.id).filter((id) => id !== 'arrival'));
  assert.equal(ringsOf(w, { forms: true }).length, 1);
  assert.match(formsLeft(formsOf(w.map, w.messagesSeen)), /Collectors' office.*map/);
});
test('level 4: one shot at any rack of candles brings it down, and it does not kill whoever stands under it on Easy', () => {
  const w = world('C1E1M04'),
    racks = hungOf(w.map).filter((h) => h.look === 'rack');
  assert.equal(racks.length, 4);
  for (const h of racks) {
    const hit = hungAt(w, h.x + 1, h.y - 0.4, h.z);
    assert.equal(hit?.h.key, h.key, 'where the candles are drawn');
    hurtHung(w, hit, 1);
  }
  Object.assign(w.player, { x: racks[0].x, z: racks[0].z });
  const fell = run(w, 200);
  assert.ok(w.player.hp >= 90, 'hurt, no more: ' + w.player.hp);
  assert.equal(fell.filter((e) => e.type === 'hung_land' && e.key.includes('rack')).length, 4);
});
test('a Marksman does not aim through whole glass; break it and he does', () => {
  const shots = (broken) => {
    const w = world('C1E1M03'),
      m = spawnEnemy(w, 'marksman', 112.2, 36.2); // (his own hangs in a pod since 2026-12-27)
    for (const e of w.enemies) if (e !== m) Object.assign(e, { hp: 0, state: 'dead' });
    for (const q of w.map.props) if (q.hatch) q.hatch = undefined;
    // where the two of them stood in the owner's report
    const put = () => {
      Object.assign(m, { x: 112.2, z: 36.2, y: 1 });
      Object.assign(w.player, { x: 95.88, z: 43.1, y: 1, hp: 100 });
    };
    put();
    if (broken) for (const c of w.map.panes.keys()) breakPane(w, c);
    wakeEnemy(w, m, false);
    const glass = glassBetween(w, m.x, m.z);
    return { glass, n: run(w, 420, put).filter((e) => e.type === 'snipe_tell').length };
  };
  const whole = shots(false),
    open = shots(true);
  assert.ok(whole.glass && !open.glass, JSON.stringify([whole, open]));
  assert.equal(whole.n, 0);
  assert.ok(open.n > 0, 'the test can see him aim');
});
