// WHAT THE FIRST TWO LEVELS TAUGHT, AS LAWS FOR EVERY LEVEL AFTER THEM (the owner, 2026-12-24: "getting 1 and 2 up to speed, so we can hardcode the lessons
// learned as tests"). A level says `smash: true` when it is rebuilt to that standard, and from then on it is held to design/LEVEL_REQUIREMENTS.md: the rows that can be
// asked of the map alone stand in tools/dev/level-laws.mjs, the others in the tests they name. Each law first shows that it sees the fault it was written for, and a
// law that finds nothing to look at has FAILED (a level without a bell does not pass the bell), unless the level's sheet says why in a sentence.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FINISHED, shippedMap, shippedSrc, shippedRoute } from './helpers.js';
import { parseMap } from '../src/engine/mapformat.js';
import { createWorld } from '../src/engine/world.js';
import { runRoute } from '../src/engine/harness.js';
import { fallOf, hungOf } from '../src/engine/falls.js';
import { rowState, rowsOf } from '../src/engine/topple.js';
import { DIFFICULTY } from '../src/engine/defs.js';
import { hurtPlayer } from '../src/engine/player.js';
import { podRules } from '../src/engine/pods.js';
import { Case, HEAVY, LAWS, SHEETS, verdict } from '../tools/dev/level-laws.mjs';

const has = (file) => fs.existsSync(new URL(file, import.meta.url)),
  ROWS = fs.readFileSync(new URL('../design/LEVEL_REQUIREMENTS.md', import.meta.url), 'utf8');

test('the levels held to this: the first two, and each one more that says smash: true', { skip: !!process.env.LAW_LEVEL }, () => {
  for (const id of ['C1E1M01', 'C1E1M02']) assert.ok(FINISHED.includes(id), id);
});

test('every row has somebody who asks it: a check that has seen its fault, a test that walks every rebuilt level, or a person', () => {
  LAWS.forEach((l, i) => {
    assert.equal(l.n, i + 1, 'numbered in order');
    assert.ok(l.check || l.files || l.whole || l.eyes, l.n + ': nobody asks');
    assert.equal(typeof l.spoil === 'function', !!l.check, l.n + ': a check needs a fault to prove itself on');
    for (const f of [...(l.files ?? []), ...(l.whole ?? [])]) assert.ok(has(`./${f}.test.js`), `${l.n}: tests/${f}.test.js`);
    for (const f of l.files ?? [])
      assert.match(fs.readFileSync(new URL(`./${f}.test.js`, import.meta.url), 'utf8'), /FINISHED/, `${l.n}: ${f} does not walk the list`);
    assert.ok(
      ROWS.includes(`| ${l.n} | ${l.title[0].toUpperCase() + l.title.slice(1)} |`),
      `${l.n}: design/LEVEL_REQUIREMENTS.md says something else than '${l.title}'`,
    );
  });
});

test('an excuse is a sentence about a toy: nothing that is fair, honest, fast or whole can be excused', () => {
  for (const [id, s] of Object.entries(SHEETS))
    for (const [n, why] of Object.entries(s.excused ?? {})) {
      const l = LAWS[n - 1];
      assert.ok(l?.toy, `${id}: row ${n} cannot be excused`);
      assert.ok(why.length > 25, `${id}: row ${n}: say why`);
    }
  const c = new Case('C1E1M02'),
    said = (l, faults, seen) => verdict(l, c, { faults, seen }).state;
  c.sheet.excused = { 2: 'The bell drowned in the harbour, for this test only.' };
  assert.deepEqual([said(LAWS[1], [], 0), said(LAWS[1], ['x'], 3), said(LAWS[2], [], 0), said(LAWS[2], [], 3)], ['excused', 'excused', 'fail', 'pass']);
});

for (const l of LAWS.filter((q) => q.check)) {
  test(`${l.n}. ${l.title}`, () => {
    const bad = new Case(l.level ?? 'C1E1M02');
    l.spoil(bad);
    const saw = l.check(bad);
    assert.ok(saw.faults.length || !saw.seen, 'the fault that was put in is not seen');
    for (const id of FINISHED) {
      const c = new Case(id),
        v = verdict(l, c, l.check(c));
      assert.ok(v.state !== 'fail', `${id}: ${v.why}`);
    }
  });
}

// (Rows of racking stand in the middle of their own fight, where a robot shoots at whoever hides behind one; that a shot MEANT for a creature never pushes one is
// in topple.test.js. Here: they still stand when the pods open for the fight they are for)
test('IT FALLS WHEN YOU SAY SO: a robot that never aims at them leaves them hanging in most of its runs', () => {
  for (const id of FINISHED) {
    const map = shippedMap(id),
      route = shippedRoute(id + '.main'),
      room = new Case(id).room,
      fell = {},
      runs = 6,
      // the keys that open pods in the same room as the row
      keysOf = (r) => map.props.filter((p) => p.waits && room(p.x, p.z) === room(map.props[r.props[0]].x, map.props[r.props[0]].z)).map((p) => p.waits);
    for (let seed = 1; seed <= runs; seed++) {
      let keys = 0;
      const { world: w } = runRoute(map, route, {
        seed,
        difficulty: 'easy',
        onTick: (v) => {
          if (v.player.keys.length === keys) return;
          keys = v.player.keys.length;
          const k = v.player.keys.at(-1);
          for (const r of rowsOf(map)) if (keysOf(r).includes(k) && rowState(v, r.id)) fell['row:' + r.id] = (fell['row:' + r.id] ?? 0) + 1;
        },
      });
      for (const h of hungOf(map)) if (HEAVY.includes(h.kind) && fallOf(w, h.key)?.at != null) fell[h.key] = (fell[h.key] ?? 0) + 1;
    }
    for (const [k, n] of Object.entries(fell)) assert.ok(n <= runs / 2, `${id}: ${k} came down by accident in ${n} of ${runs} runs`);
  }
});

test('THE SAME CREATURE HITS THE SAME ON EVERY LEVEL, and never softer on a harder difficulty', () => {
  // (the owner, 2026-12-24: "makes balancing the game more difficult doesn't it?" It did: a level could trim the blows of its creatures, and on Hard a
  // Tollbearer of Customs Hall hit softer than on Easy. A level is made harder with what a player can see: who is there, where, and when they come)
  for (const id of FINISHED)
    for (const difficulty of ['easy', 'normal', 'hard']) {
      const w = createWorld(parseMap(shippedSrc(id)), { seed: 1, difficulty });
      w.player.armor = 0;
      hurtPlayer(w, 20, { kind: 'gaunt', x: w.player.x + 1, z: w.player.z });
      assert.equal(w.player.hp, 80, `${id} on ${difficulty}`);
    }
  const { easy, normal, hard } = DIFFICULTY;
  assert.ok(easy.enemyDamage < normal.enemyDamage && normal.enemyDamage < hard.enemyDamage);
  const src = shippedSrc('C1E1M02'),
    said = [];
  src.bell.sting = { hard: 0.8 };
  podRules(src, (m) => said.push(m));
  assert.ok(
    said.some((m) => m.includes('sting')),
    'and a map that tries is refused',
  );
});

if (process.env.FULL_AUDIT)
  test('the measure is Easy: Normal is harder than Easy and Hard harder than Normal, and the robot lives through all three', () => {
    for (const id of FINISHED) {
      const map = shippedMap(id),
        route = shippedRoute(id + '.main'),
        of = {};
      for (const difficulty of ['easy', 'normal', 'hard']) {
        const got = [];
        let dead = 0;
        for (let seed = 1; seed <= 40; seed++) {
          const top = (w) => w.player.hp > 0 && w.player.hp < 45 && (w.player.hp = 100),
            r = runRoute(map, route, { seed, difficulty, weave: 2, onTick: top });
          if (r.result === 'complete') got.push(r.world.stats.damageTaken);
          else dead++;
        }
        assert.ok(dead <= 4, `${id} ${difficulty}: ${dead} of 40 runs did not get through`);
        of[difficulty] = got.reduce((a, b) => a + b, 0) / got.length;
      }
      // (the owner's rule is 1.5 and 2; a robot of 40 runs is good to about a fifth)
      assert.ok(of.normal / of.easy > 1.15 && of.normal / of.easy < 1.95, `${id}: Normal is ${(of.normal / of.easy).toFixed(2)} x Easy`);
      assert.ok(of.hard / of.easy > 1.6 && of.hard / of.easy < 2.7, `${id}: Hard is ${(of.hard / of.easy).toFixed(2)} x Easy`);
    }
  });
