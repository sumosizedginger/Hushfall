// THE GHOST OF YOUR BEST RUN (src/game/ghost.js, src/render/ghostview.js): the film is true to the run, it touches nothing, a level built differently has none,
// and she never hides what shoots at you. How she looks is for the owner's eyes: node tools/dev/rast-ines.mjs <out.png> --ghost --views=grun,gfire
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { ROOT, flatSource } from './helpers.js';
import { stubRenderer, texProxy } from './stubs.js';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { PLAYER } from '../src/engine/defs.js';
import { loadWorld, makeSave } from '../src/engine/save.js';
import { EVERY, GhostRace, GhostRecorder, GhostRun, GhostShelf, beats, gapLine, markOf, pack, raceLine, shapeOf, unpack } from '../src/game/ghost.js';
import { SETTINGS_TABS, defaultSettings, sanitizeSettings } from '../src/game/settings.js';
import { Levels } from '../src/game/levels.js';
import { GameView } from '../src/render/view.js';

const file = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', id + '.json'), 'utf8')),
  SRC = file('C1E1M01'),
  MAP = parseMap(SRC);
const memory = (room = Infinity) => {
  const m = new Map();
  return {
    m,
    getItem: (k) => m.get(k) ?? null,
    removeItem: (k) => m.delete(k),
    setItem(k, v) {
      if (String(v).length > room) throw new Error('QuotaExceededError');
      m.set(k, String(v));
    },
  };
};
const cmd = (i) => ({
  move: [Math.sin(i / 40), 1],
  yaw: 0.02 * Math.sin(i / 50),
  pitch: 0,
  fire: i % 60 < 3,
  aim: false,
  sprint: i % 200 > 100,
  use: i % 45 === 0,
  weapon: null,
  weaponStep: 0,
  map: false,
});
/** `n` ticks played with the film running; `each(i, w)` after every one */
function run(w, film, n, each = null) {
  for (let i = 0; i < n; i++) {
    step(w, cmd(w.tick));
    film?.tick(w, drainEvents(w));
    each?.(i, w);
  }
  return w;
}
const world = () => createWorld(MAP, { seed: 5, difficulty: 'easy' });
/** a film of `n` notes, walking north at `speed` */
const walk = (n, speed = 5, gun = 0) => ({ rows: Array.from({ length: n }, (_, i) => [0, 0, (-speed * i) / 10, 0, gun, 0]), marks: [], time: (n - 1) / 10 });

test('what is packed comes back: to the centimetre, over a jump too, and ten minutes take less than fifty kilobytes', () => {
  const rows = Array.from({ length: 6000 }, (_, i) => [
    40 + 30 * Math.sin(i / 90) + (i > 3000 ? 60 : 0),
    Math.sin(i / 33) - 3,
    90 * Math.cos(i / 140),
    i / 17 - 200,
    i % 15,
    i % 16,
  ]);
  const text = pack(rows),
    back = unpack(text);
  assert.equal(back.length, rows.length);
  back.forEach((b, i) => {
    for (const e of [0, 1, 2]) assert.ok(Math.abs(b[e] - rows[i][e]) <= 0.0051, `note ${i}: ${b[e]} for ${rows[i][e]}`);
    const turn = b[3] - rows[i][3];
    assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.0124, `note ${i} faces wrong`);
    assert.deepEqual(b.slice(4), rows[i].slice(4));
  });
  assert.ok(text.length < 50_000, text.length + ' letters');
  assert.throws(() => unpack(pack(rows.slice(0, 5)).slice(0, -4)), 'one that breaks off is not shown');
});

test('she is where you were: a real run on the first level, shown again, is on the spot at every note and never a quarter of a metre off between two', () => {
  const film = new GhostRecorder(),
    w = world(),
    was = [];
  film.begin(w);
  run(w, film, 900, () => was.push([w.tick / 60, w.player.x, w.player.y ?? 0, w.player.z, w.player.weapon]));
  const g = film.finish(w, 0.5, SRC),
    ghost = new GhostRun({ ...g, rows: unpack(g.film) });
  assert.ok(Math.hypot(was.at(-1)[1] - was[0][1], was.at(-1)[3] - was[0][3]) > 5, 'the run went somewhere');
  // between two notes she goes in a straight line; running flat out into a wall, dead stop, is the farthest from one she can be (v t / 4)
  const bend = (PLAYER.speed * PLAYER.sprintMult * (EVERY / 60)) / 4;
  for (const [t, x, y, z, gun] of was) {
    const a = ghost.at(t),
      off = Math.hypot(a.x - x, a.z - z),
      noted = Math.round(t * 60) % EVERY === 0;
    assert.ok(off < (noted ? 0.012 : bend) && Math.abs(a.y - y) < 0.35, `${t.toFixed(2)} s: ${off.toFixed(3)} m off`);
    if (noted) assert.equal(a.gun, gun);
  }
  assert.ok(was.some(([t]) => ghost.at(t).since < 0.1) && was.some(([t]) => ghost.at(t).since > 0.3), 'she shoots when you did, and not always');
  assert.ok(ghost.at(999).done && !ghost.at(5).done);
  const turning = new GhostRun({ ...walk(3), rows: [6.2, 0.1, 0.4].map((yaw) => [0, 0, 0, yaw, 0, 0]) });
  assert.ok(Math.abs(turning.at(0.05).yaw - (6.2 + (2 * Math.PI + 0.1 - 6.2) / 2)) < 1e-6, 'she turns the short way round, and smoothly');
});

test('the film only looks on: the same run without it ends in the same world', () => {
  const film = new GhostRecorder(),
    [a, b] = [world(), world()];
  film.begin(a);
  assert.equal(
    JSON.stringify(makeSave(run(a, film, 600), 'mid-level', { now: 1 })),
    JSON.stringify(
      makeSave(
        run(b, null, 600, () => drainEvents(b)),
        'mid-level',
        { now: 1 },
      ),
    ),
  );
});

test('a save loaded in the middle: the film goes back with you; a save of another run ends it, and so does a hole', () => {
  const film = new GhostRecorder(),
    w = world();
  film.begin(w);
  run(w, film, 301);
  const save = JSON.parse(JSON.stringify(makeSave(w, 'mid-level', { now: 1 })));
  run(w, film, 300);
  const back = loadWorld(save, () => MAP).world;
  film.rejoin(back);
  run(back, film, 100);
  const g = film.finish(back, 1, SRC);
  assert.equal(g.n, Math.floor(back.tick / EVERY) + 1, 'nothing twice, nothing missing');
  film.rejoin(createWorld(MAP, { seed: 6, difficulty: 'easy' }));
  assert.equal(film.finish(back, 1, SRC), null, 'another run');
  film.begin(loadWorld(save, () => MAP).world);
  assert.equal(film.rows, null, 'a run that begins in the middle of a level is nobody to race');
  const x = world();
  film.begin(x);
  run(x, film, 60);
  run(x, null, 20);
  run(x, film, 60);
  assert.equal(film.finish(x, 1, SRC), null, 'ticks it did not see');
});

test('the better run is kept: more points, or as many in less time; one level, one difficulty, one ghost', () => {
  assert.ok(
    beats({ score: 9, time: 90 }, null) && beats({ score: 9, time: 90 }, { score: 8, time: 10 }) && beats({ score: 9, time: 80 }, { score: 9, time: 90 }),
  );
  assert.ok(!beats({ score: 8, time: 10 }, { score: 9, time: 90 }) && !beats({ score: 9, time: 90 }, { score: 9, time: 90 }));
  const film = new GhostRecorder(),
    w = world(),
    shelf = new GhostShelf(memory());
  film.begin(w);
  run(w, film, 200);
  assert.ok(shelf.write(film.finish(w, 0.7, SRC)));
  assert.equal(shelf.read(SRC, 'easy').score, 0.7);
  assert.equal(shelf.read(SRC, 'hard'), null);
  assert.equal(shelf.list().length, 1);
});

test('a level that is built differently has no ghost; one with other monsters keeps it; a broken one is thrown away', () => {
  const film = new GhostRecorder(),
    w = world(),
    store = memory(),
    shelf = new GhostShelf(store);
  film.begin(w);
  run(w, film, 200);
  const g = film.finish(w, 0.7, SRC);
  shelf.write(g);
  assert.ok(shelf.read({ ...SRC, version: 99, entities: SRC.entities.slice(3) }, 'easy'), 'balance does not take your ghost away');
  const wall = { ...SRC, grid: SRC.grid.map((r, i) => (i === 5 ? '#'.repeat(r.length) : r)) };
  assert.notEqual(shapeOf(wall), shapeOf(SRC));
  assert.equal(shelf.read(wall, 'easy'), null);
  assert.equal(shelf.list().length, 0, 'and it takes no room');
  for (const bad of ['{', JSON.stringify({ ...g, film: g.film.slice(0, 40) }), JSON.stringify({ ...g, v: 0 }), 'null', '7']) {
    store.m.set('hushfall.ghost.C1E1M01.easy', bad);
    assert.equal(shelf.read(SRC, 'easy'), null, bad.slice(0, 20));
  }
});

test('the saves come first: ghosts have a room of their own, the oldest leave it, and a full browser is no error', () => {
  const store = memory(),
    shelf = new GhostShelf(store),
    big = (map) => ({ v: 1, map, diff: 'easy', shape: 'x', score: 1, time: 1, marks: [], n: 1, film: 'A'.repeat(300_000) });
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) assert.ok(shelf.write(big(id)));
  const all = [...store.m.entries()].reduce((n, [k, v]) => n + k.length + v.length, 0);
  assert.ok(all < 1_250_000, all + ' letters');
  assert.ok(!store.m.has('hushfall.ghost.a.easy') && store.m.has('hushfall.ghost.f.easy'));
  const full = new GhostShelf(memory(1000));
  assert.equal(full.write(big('a')), false);
  assert.deepEqual(full.list(), []);
});

test('ahead or behind: said at keys, weapons and doors, never at a secret (it would give the place away)', () => {
  assert.equal(markOf({ type: 'pickup', kind: 'key_iron' }), 'key_iron');
  assert.equal(markOf({ type: 'weapon_pickup', kind: 'weapon_rivet' }), 'weapon_rivet');
  assert.equal(markOf({ type: 'door_open', cx: 3, cz: 4 }), 'door3,4');
  for (const e of [
    { type: 'door_open', cx: 3, cz: 4, secret: true },
    { type: 'door_open', cx: 3, cz: 4, cracked: true },
    { type: 'pickup', kind: 'health' },
  ])
    assert.equal(markOf(e), null);
  const film = new GhostRecorder(),
    w = world();
  film.begin(w);
  const door = { type: 'door_open', cx: 3, cz: 4 };
  assert.deepEqual([film.tick(w, [door]), film.tick(w, [door])], [['door3,4'], []], 'once each');
  const ghost = new GhostRun({ ...walk(50), marks: [['key_iron', 20]] });
  assert.equal(gapLine(ghost.gap('key_iron', 16)), '4.0 s ahead of your best run');
  assert.equal(gapLine(ghost.gap('key_iron', 95.2)), '1 min 15 s behind your best run');
  assert.equal(gapLine(0.2), 'Level with your best run');
  assert.equal(ghost.gap('door9,9', 3), null);
  assert.match(raceLine(null, { time: 5, score: 1 }, true), /your ghost now/);
  assert.match(raceLine({ time: 9, score: 2 }, { time: 5, score: 3 }, true), /4\.0 s ahead of.*ghost to beat now/);
  assert.match(raceLine({ time: 9, score: 2 }, { time: 5, score: 1 }, false), /Your ghost stays/);
});

const shown = (film, over = {}) => {
  const w = world(),
    view = new GameView(stubRenderer(), texProxy(), MAP, w);
  view.setSize(640, 360, 640);
  view.race(new GhostRun({ ...film, ...over }));
  view.beforeStep(w);
  view.render(w, 1, 0.016);
  return { w, view, ghost: view.ghost };
};

test('in the game: she runs with you, goes out as you come near, and has no part in a story scene; the setting sends her away', () => {
  const { w, view, ghost } = shown(walk(100)),
    eye = (d) => ({ x: d, z: 0 });
  const at = (d, t = 0, away = false) => (ghost.update(t, eye(d), 0.016, away), ghost.ines.root.visible ? ghost.shown : 0);
  assert.equal(at(0.5), 0, 'you never look through her at something that shoots');
  assert.ok(at(2.4) > 0.05 && at(2.4) < 0.95, 'she fades, she does not blink');
  assert.equal(at(8), 1);
  assert.equal(at(8, 0, true), 0);
  assert.equal(at(20, 9.9 + 5), 0, 'she has finished');
  view.race(null);
  assert.equal(at(8), 0);
  view.race(ghost.run);
  assert.equal(at(8), 1);
  assert.equal(view.ghost, ghost, 'the same one, not a second');
  ghost.update(3, eye(9), 0.016);
  assert.ok(Math.abs(ghost.ines.root.position.z + 15) < 1e-6);
  let inLevel = false;
  view.scene.traverse((o) => (inLevel ||= o === ghost.ines.root));
  assert.ok(!inLevel, 'nothing of the level is drawn with her or shadowed by her');
  assert.ok(w.tick === 0);
  view.dispose();
});

test('she is drawn alone, her near side only, behind the walls that hide her, and laid over the picture as light', () => {
  const { view, ghost } = shown(walk(100)),
    calls = [],
    rt = { width: 64, height: 36, depthTexture: new THREE.DepthTexture(64, 36) },
    r = {
      setRenderTarget: (t) => calls.push(t === rt ? 'game' : 'hers'),
      clear: () => calls.push('clear'),
      render: (s) => calls.push(s === ghost.scene ? 'ghost' : 'sheet'),
    };
  ghost.update(1, { x: 9, z: 0 }, 0.016);
  ghost.ready = false;
  ghost.draw(r, null, rt);
  assert.deepEqual(calls, [], 'not before her shaders are there');
  ghost.ready = true;
  ghost.draw(r, null, rt);
  assert.deepEqual(calls, ['hers', 'clear', 'ghost', 'game', 'sheet'], 'the picture of the game is never cleared');
  ghost.ines.root.traverse((m) => m.isMesh && assert.equal(m.material, ghost.mat));
  assert.ok(ghost.mat.depthWrite && ghost.mat.depthTest && !ghost.mat.transparent, 'no looking through her coat at her');
  assert.equal(ghost.mat.uniforms.tDepth.value, rt.depthTexture);
  assert.match(ghost.mat.fragmentShader, /gl_FragCoord\.z > texelFetch\(tDepth[^;]+discard/);
  const m = ghost.over.material;
  assert.ok(
    m.transparent &&
      !m.depthWrite &&
      m.blendDst === THREE.OneMinusSrcColorFactor &&
      m.blendDstAlpha === THREE.OneFactor &&
      m.blendSrcAlpha === THREE.ZeroFactor,
  );
  view.dispose();
});

test('whatever you ran with is in her hand, and her feet are on the ground', () => {
  const rows = Array.from({ length: 150 }, (_, i) => [0, 0, -i * 0.5, 0, Math.floor(i / 10), i % 10 === 3 ? 1 : 0]),
    { view, ghost } = shown({ rows, marks: [], time: 14.9 });
  const box = new THREE.Box3();
  for (let i = 0; i < 15; i++) {
    for (let k = 0; k < 12; k++) ghost.update(i + 0.3 + k / 60, { x: 30, z: 0 }, 1 / 60);
    const id = ghost.run.at(i + 0.45).gun,
      seen = [...ghost.guns].filter(([, g]) => g.flat.visible).map(([k]) => k);
    assert.deepEqual(seen, id === 'fists' ? [] : [id]);
    let low = 9;
    ghost.ines.root.updateMatrixWorld(true);
    ghost.ines.root.traverse((m) => {
      if (!m.isMesh) return;
      for (let o = m; o; o = o.parent) if (!o.visible || o === ghost.hold) return;
      low = Math.min(low, box.setFromObject(m, true).min.y);
    });
    assert.ok(low > -0.06 && low < 0.12, `${id}: her lowest point is at ${low.toFixed(2)}`);
  }
  view.dispose();
});

test('the setting: on unless turned off, on the Gameplay page; the shell films every run and shows the ghost only on a level played again', () => {
  assert.equal(defaultSettings().ghost, true);
  const old = defaultSettings();
  delete old.ghost;
  assert.equal(sanitizeSettings(old).settings.ghost, true, 'an older save');
  assert.equal(sanitizeSettings({ ...old, ghost: false }).settings.ghost, false);
  assert.ok(SETTINGS_TABS.gameplay.keys.includes('ghost'));
  assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /id="set-ghost" type="checkbox"/);
  assert.match(flatSource('src/game/ui.js'), /setSetting\('ghost', e\.target\.checked\)/);
  const main = flatSource('src/game/main.js');
  assert.match(main, /const ghostOn = \(\) => g\.replay && settings\.ghost !== false/);
  assert.match(main, /new GhostRace\(storage, levels\.files\)/);
  assert.match(main, /race\.begin\(g\.world\); raceGhost\(\)/);
  assert.match(main, /race\.step\(g\.world, ev, ghostOn\(\)\)/);
  assert.match(main, /if \(!g\.replay\) commitProgress\(\); g\.raceLine = race\.finish\(/, 'the progress is written down first');
});

test('the whole race as the game runs it, on the game\'s own shelf of levels: play, win, play again, and she is there ("No ghost", 2026-12-29)', () => {
  const levels = new Levels([SRC]),
    race = new GhostRace(memory(), levels.files),
    begin = () => {
      const w = createWorld(levels.shelf.C1E1M01, { seed: 5, difficulty: 'easy' });
      race.begin(w);
      return w;
    },
    play = (w, n, on, extra = []) => {
      const said = [];
      for (let i = 0; i < n; i++) {
        step(w, cmd(w.tick));
        said.push(...race.step(w, [...drainEvents(w), ...(i === 90 ? extra : [])], on));
      }
      return said;
    },
    door = [{ type: 'door_open', cx: 3, cz: 4 }];
  let w = begin();
  assert.equal(race.runs(w, true), null, 'nobody has run it yet');
  assert.deepEqual(play(w, 300, true, door), []);
  assert.match(race.finish(w, 0.5, true), /your ghost now/);
  w = begin();
  assert.equal(race.runs(w, false), null, 'not the first time through a campaign, nor with the setting off');
  assert.ok(race.runs(w, true) instanceof GhostRun, 'she is there');
  assert.deepEqual(play(w, 240, true, door), ['Level with your best run']);
  assert.match(race.finish(w, 0.7, true), /1\.0 s ahead of your best run\. This run is the ghost to beat now/);
  w = begin();
  assert.equal(race.runs(w, true).g.time, 4);
  // and whatever goes wrong with her, the game goes on
  const said = console.error;
  console.error = () => {};
  try {
    const bad = new GhostRace(memory(), levels.shelf);
    w = createWorld(levels.shelf.C1E1M01, { seed: 5, difficulty: 'easy' });
    bad.begin(w);
    play(w, 60, true);
    for (let i = 0; i < 60; i++) bad.step(w, [], true);
    assert.equal(bad.runs(w, true), null);
    bad.film.finish = () => {
      throw new Error('broken');
    };
    assert.equal(bad.finish(w, 1, true), null);
  } finally {
    console.error = said;
  }
});
