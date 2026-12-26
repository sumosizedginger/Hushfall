// SHOW THE PRIZE, HIDE THE WAY IN (2026-12-25): a wall only one thing brings down (engine/cracks.js), a hut whose walls end at the eaves (engine/huts.js), a place that
// counts only when somebody lands on it (engine/place.js), what a level pays for its secrets, and the line about those left behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MapData, validateMap } from '../src/engine/mapformat.js';
import { createWorld, step } from '../src/engine/world.js';
import { PLAYER, WEAPONS } from '../src/engine/defs.js';
import { hungAt, hungOf, hurtHung } from '../src/engine/falls.js';
import { roofOf, looseOf } from '../src/engine/huts.js';
import { stopsShot } from '../src/engine/panes.js';
import { ceilingAt } from '../src/engine/terrain.js';
import { hurtProp } from '../src/engine/smash.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { salvageFor, secretPay } from '../src/engine/progress.js';
import { leftBehind } from '../src/game/totals.js';
import { missedHtml } from '../src/game/stats/page.js';

// a yard with a hut on its south edge, open to the sea behind; a davit holds a load over it. In the hall to the north, casks and a wall they can roll into
const GRID = [
  '####################',
  '#..................#',
  '#..................#',
  '#..................#',
  '#######D############',
  '#::::::::::::::::::#',
  '#::::::::::::::::::#',
  '#::::::::::::::::::#',
  '#::::::::::::::::::#',
  '#:::::BBSB:::::::::#',
  '#~~~~~BppB~~~~~~~~~#',
  '#~~~~~~~~~~~~~~~~~~#',
  '####################',
];
const hut = { rect: [6, 9, 9, 10], eave: 2.7, ridge: 3.9, secret: 'hut' },
  secret = { id: 'hut', panel: [8, 9], cells: [[7, 10], [8, 10]], open: 'shoot', by: 'load', tease: 'Dunn left the load over the hut.' }, // prettier-ignore
  store = { id: 'store', panel: [1, 2], cells: [[2, 2]], open: 'shoot', by: 'casks' }; // prettier-ignore
const level = (more = {}) => ({
  format: 1,
  id: 'CRACKS',
  version: 1,
  name: 'Cracks',
  objective: 'x',
  smash: true,
  cellSize: 2,
  ceilingHeight: 3.6,
  grid: [...GRID],
  doors: [{ at: [7, 4] }],
  secrets: [secret],
  huts: [hut],
  scenery: [{ kind: 'davit', at: [5.1, 9.7], load: true, yaw: 0.1 }],
  entities: [
    { type: 'player', at: [8, 6], facing: 'south' },
    { type: 'exit', at: [18, 8], id: 'out' },
  ],
  ...more,
});
const errors = (src) => validateMap(src).errors,
  hall = () => {
    // (the wall that opens is the one the casks reach: the room behind it is the cell beside the map's edge)
    const src = level({ huts: undefined, scenery: [], secrets: [store] });
    src.grid = src.grid.map((r) => r.replace('BBSB', 'BBBB'));
    src.entities.push(...[2, 3].map((z) => ({ type: 'prop', kind: 'casks', at: [12, z], row: 'rum' })));
    return src;
  },
  world = (src) => (assert.deepEqual(errors(src), []), createWorld(new MapData(src), { seed: 5, difficulty: 'easy' })),
  door = (w, id) => w.doors.find((d) => d.secretId === id),
  run = (w, n, cmd = {}, seen = []) => {
    for (let i = 0; i < n; i++) {
      step(w, { move: [0, 0], ...(typeof cmd === 'function' ? cmd(i) : cmd) });
      seen.push(...w.events.splice(0));
    }
    return seen;
  };

test('a wall that waits for the load laughs at guns, fists and rockets, and still sounds hollow', () => {
  const w = world(level());
  Object.assign(w.player, { x: 17, z: 15.5, yaw: Math.PI, pitch: 0, weapons: Object.keys(WEAPONS) });
  for (const k of Object.keys(w.player.ammo)) w.player.ammo[k] = 50;
  const seen = [];
  for (const gun of ['scattergun', 'rivet', 'flare', 'harpoon', 'carbine', 'rocket', 'fists'].filter((g) => WEAPONS[g])) {
    w.player.weapon = gun;
    Object.assign(w.player, { hp: 100, x: 17, yaw: Math.PI, pitch: 0 });
    w.player.z = WEAPONS[gun].splash ? 11.5 : gun === 'fists' ? 17.4 : 15.5;
    run(w, 150, (i) => ({ yaw: 0, pitch: 0, fire: i % 30 > 10 }), seen);
    assert.equal(door(w, 'hut').target, 0, gun);
    assert.ok(Math.abs(w.player.yaw - Math.PI) < 0.3, 'it was shooting at the wall');
  }
  assert.ok(
    seen.some((e) => e.type === 'impact' && e.surface === 'hollow'),
    'it gives itself away',
  );
});

test('the load over the hut: shot from the yard over the wall, it goes through the roof and takes the front with it', () => {
  const w = world(level()),
    [h] = hungOf(w.map);
  assert.ok(h.y > roofOf(w.map, hut, h.z) + 1, 'it hangs clear of the roof');
  // the eye in the yard, the middle of the load: nothing of the hut in between, and a wall of the ordinary height would have been
  const eye = [17, PLAYER.eye, 12];
  let over = 0;
  for (let k = 0; k < 1; k += 0.01) {
    const [x, y, z] = [h.x, h.y, h.z].map((v, i) => eye[i] + (v - eye[i]) * k);
    assert.ok(!stopsShot(w, x, y, z) && y < ceilingAt(w, x, z), `at ${z.toFixed(1)} m, ${y.toFixed(1)} up`);
    if (z > 18) over++;
  }
  assert.ok(over > 5, 'the last of the way is over the wall');
  assert.ok(stopsShot(w, 15, 1.5, 18.5) && stopsShot(w, 15, 2.75, 21), 'the wall and the roof are there for a lower one');
  assert.ok(!stopsShot(w, 15, 1.5, 21), 'and the room under it is air');
  // a player who looks up and shoots
  Object.assign(w.player, { x: 17, z: 12, weapons: ['fists', 'scattergun'], weapon: 'scattergun' });
  w.player.ammo.shell = 20;
  Object.assign(w.player, { yaw: Math.atan2(-(h.x - 17), -(h.z - 12)), pitch: Math.atan2(h.y - PLAYER.eye, Math.hypot(h.x - 17, h.z - 12)) });
  const seen = run(w, 200, (i) => ({ yaw: 0, pitch: 0, fire: i % 40 > 20 }));
  const land = seen.findIndex((e) => e.type === 'hung_land'),
    wall = seen.find((e) => e.type === 'door_open' && e.secret);
  assert.ok(land >= 0 && wall?.by === 'load');
  assert.equal(door(w, 'hut').target, 1);
  const [a, b] = looseOf(w.map, hut);
  assert.ok(!stopsShot(w, (a + b) / 2, 2.8, 21), 'the middle of the roof is gone');
  assert.ok(stopsShot(w, a - 1, 2.8, 19), 'its ends still stand');
  // and it is so in a save
  const p = parseSave(JSON.stringify(makeSave(w, 'mid-level'))),
    r = loadWorld(p.save, () => w.map);
  assert.ok(r.ok, r.error);
  assert.equal(door(r.world, 'hut').target, 1);
  Object.assign(w.player, { x: 17, z: 21 });
  assert.ok(run(w, 2).some((e) => e.type === 'secret'));
});

test('a load that lands somewhere else opens nothing', () => {
  const src = level();
  src.scenery[0].at = [11.1, 9.7];
  const w = world(src),
    [h] = hungOf(w.map);
  hurtHung(w, hungAt(w, h.x, h.y + 1.8, h.z), 1);
  assert.ok(run(w, 90).some((e) => e.type === 'hung_land'));
  assert.equal(door(w, 'hut').target, 0);
});

test('casks take the wall at the end of their lane along, and a shot does not', () => {
  const src = hall();
  src.grid[2] = '#.S................#'; // the panel stands one cell in, its room is behind it
  src.grid[1] = '###................#';
  src.grid[3] = '###................#';
  src.secrets = [{ ...store, panel: [2, 2], cells: [[1, 2]] }];
  const w = world(src);
  Object.assign(w.player, { x: 15, z: 5, yaw: Math.PI / 2, weapons: ['fists', 'scattergun'], weapon: 'scattergun' });
  w.player.ammo.shell = 20;
  assert.ok(run(w, 200, (i) => ({ yaw: 0, pitch: 0, fire: i % 40 > 20 })).some((e) => e.surface === 'hollow'));
  assert.equal(door(w, 'store').target, 0, 'shells');
  Object.assign(w.player, { x: 30, z: 3 });
  hurtProp(
    w,
    w.map.props.find((p) => p.row),
    999,
    'blow',
    -1,
    0,
  );
  const seen = run(w, 300);
  assert.equal(seen.find((e) => e.type === 'door_open')?.by, 'casks');
});

test('a place counts when somebody lands on it, not when they fly over it', () => {
  const src = level({ huts: undefined, scenery: [], secrets: [{ id: 'ledge', place: true, cells: [[12, 7]], tease: 'Nobody stood on the ledge.' }] });
  src.grid = src.grid.map((r) => r.replace('BBSB', 'BBBB'));
  const w = world(src),
    p = w.player;
  assert.equal(w.doors.filter((d) => d.secret).length, 0, 'it has no door');
  Object.assign(p, { x: 25, z: 15, y: 0.8, air: { vy: 0, g: 9, bx: 0, bz: 0, sx: 0, sz: 0, t: 0, low: -1, jump: true } });
  const up = run(w, 3);
  assert.ok(p.air, 'still up');
  assert.ok(!up.some((e) => e.type === 'secret'), 'over it');
  assert.ok(
    run(w, 60).some((e) => e.type === 'secret' && e.id === 'ledge'),
    'on it',
  );
  assert.equal(run(w, 60).filter((e) => e.type === 'secret').length, 0, 'once');
});

test('a map that gets it wrong is told so', () => {
  const bad = (more, re) =>
    assert.ok(
      errors(level(more)).some((e) => re.test(e)),
      String(re) + ' in ' + errors(level(more)).join('; '),
    );
  bad({ secrets: [{ ...secret, by: 'wish' }] }, /by must be one of/);
  bad({ secrets: [{ ...secret, open: 'use' }] }, /by must be one of/);
  bad({ secrets: [{ ...secret, tease: 'x' }] }, /tease/);
  bad({ secrets: [{ ...secret, place: true }] }, /panel must be/);
  bad({ huts: [{ ...hut, secret: 'nothing' }] }, /hut: secret/);
  bad({ huts: [{ ...hut, ridge: 2 }] }, /ridge/);
  const noPanel = level({ secrets: [{ id: 'a', cells: [[3, 6]] }], huts: undefined }); // prettier-ignore
  noPanel.grid = noPanel.grid.map((r) => r.replace('S', 'B'));
  assert.ok(
    errors(noPanel).some((e) => /panel must be/.test(e)),
    'no panel, and not said to be a place',
  );
});

test('the secrets of a level share one pot: two or five of them pay the same together, and one more never pays less', () => {
  for (let of = 2; of <= 6; of++) {
    assert.equal(secretPay(of, of), 4, `${of} of ${of}`);
    for (let n = 1; n <= of; n++) assert.ok(secretPay(n, of) >= secretPay(n - 1, of), `${n} of ${of}`);
  }
  assert.equal(secretPay(1, 1), 2);
  assert.equal(secretPay(0, 3), 0);
  assert.equal(salvageFor('S', 5, 5) - salvageFor('S', 0, 5), 4);
});

test('the form says what was left behind, a line for each secret nobody has found yet', () => {
  const file = { secrets: [secret, { ...store, tease: 'Rum <b> all over.' }, { id: 'old' }] };
  assert.deepEqual(leftBehind(file, { secrets: ['store'] }), [secret.tease]);
  assert.deepEqual(leftBehind(file, null).length, 2);
  assert.equal(missedHtml([]), '');
  const html = missedHtml(leftBehind(file, null));
  assert.equal(html.match(/<span>/g).length, 2);
  assert.ok(html.includes('&lt;b&gt;'));
});
