// PROPERTY TESTS (2026-11-28): the game's unwritten rules, written down and attacked with random cases. Each property states something that must
// hold for EVERY input, then a seeded generator throws many inputs at it; a failure prints the seed and the case, so it replays exactly.
// No dependency: a small seeded generator (mulberry32) instead of a property-testing library. PROP_RUNS=<n> multiplies the cases (default 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, hashWorld, drainEvents, restartWorld, carryOver } from '../src/engine/world.js';
import { makeSave, parseSave, loadWorld } from '../src/engine/save.js';
import { FixedLoop } from '../src/engine/loop.js';
import { InputState, ACTIONS } from '../src/engine/input.js';
import { newProgress, sanitizeProgress, buy, earn, ammoCap, armorCap, TRACKS } from '../src/engine/progress.js';
import { walkableCell, distanceField } from '../src/engine/nav.js';
import * as dm from '../src/engine/dmath.js';
import { PLAYER, AMMO_MAX, TICK, ENEMIES } from '../src/engine/defs.js';
import { deadzone, curve } from '../src/game/gamepad.js';
import { pickSegment, WHEEL_SLOTS } from '../src/game/wheel.js';
import { QUALITY, QualityGovernor } from '../src/game/quality.js';
import { RESOLUTIONS } from '../src/game/settings.js';
import { soundsForEvent } from '../src/audio/events.js';
import { sepPush, SEP } from '../src/render/post.js';
import { arm } from '../src/render/models_melee.js';
import * as THREE from 'three';
import { shippedMap } from './helpers.js';
const mapLoader = (id) => shippedMap(id); // every shipped map (the helpers' loader knows only C1E1M01)

const RUNS = Math.max(1, Number(process.env.PROP_RUNS ?? 1));
/** mulberry32: a tiny seeded generator, so every random case replays from its seed */
function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (xs) => xs[Math.floor(next() * xs.length)],
  };
}
/** run `body(r, seed)` for n seeded cases; a failure names its seed */
function forAll(n, body) {
  for (let i = 0; i < n * RUNS; i++) {
    const seed = 0x9e3779b1 ^ (i * 2654435761);
    try {
      body(rng(seed), seed >>> 0);
    } catch (e) {
      e.message = `[case ${i}, seed ${seed >>> 0}] ` + e.message;
      throw e;
    }
  }
}
/** a random player: holds a movement and a turn for a while, fires and uses now and then, switches weapon rarely (what a person does) */
function randomPlayer(r) {
  let hold = 0,
    mv = [0, 0],
    turn = 0;
  return () => {
    if (hold-- <= 0) {
      hold = r.int(5, 60);
      mv = [r.pick([-1, 0, 0, 1]), r.pick([-1, 0, 1, 1, 1])];
      turn = r.pick([0, 0, r.range(-0.08, 0.08)]);
    }
    return {
      move: mv,
      yaw: turn,
      pitch: 0,
      fire: r.next() < 0.15,
      use: r.next() < 0.04,
      weapon: r.next() < 0.01 ? r.int(0, 5) : null,
      sprint: r.next() < 0.2,
      aim: r.next() < 0.1,
    };
  };
}
// a spread of looks and mechanisms: the docks, a cradle annex, a foundry, open sky, a funicular, cars, the tide
const MAPS = ['C1E1M01', 'C1E2M05', 'C1E3M04', 'C1E4M07', 'C2M05', 'C2M20', 'C2M28'];
const maps = new Map(MAPS.map((id) => [id, shippedMap(id)]));
const capsOf = (w) => ({ armor: armorCap(w.upgrades), ammo: (k) => ammoCap(k, w.upgrades) });

// ---------------------------------------------------------------------------------------------------------------- the simulation
test('P1 determinism: the same map, seed and inputs give the same world, tick for tick, on every map', () => {
  forAll(2, (r) => {
    for (const id of MAPS) {
      const seed = r.int(1, 1e6),
        diff = r.pick(['easy', 'normal', 'hard']),
        a = createWorld(maps.get(id), { seed, difficulty: diff }),
        b = createWorld(maps.get(id), { seed, difficulty: diff }),
        pa = randomPlayer(rng(seed)),
        pb = randomPlayer(rng(seed));
      for (let t = 0; t < 400; t++) {
        step(a, pa());
        step(b, pb());
        if (t % 100 === 99) assert.equal(hashWorld(a), hashWorld(b), `${id} ${diff} tick ${t}`);
      }
    }
  });
});

test('P2 no shared state: a world stepped alone ends where it ends when another world is stepped in between its ticks', () => {
  forAll(2, (r) => {
    const id = r.pick(MAPS),
      other = r.pick(MAPS),
      seed = r.int(1, 1e6);
    const alone = createWorld(maps.get(id), { seed }),
      mixed = createWorld(maps.get(id), { seed }),
      noise = createWorld(maps.get(other), { seed: seed + 1 });
    const p1 = randomPlayer(rng(seed)),
      p2 = randomPlayer(rng(seed)),
      pn = randomPlayer(rng(seed + 7));
    for (let t = 0; t < 300; t++) step(alone, p1());
    for (let t = 0; t < 300; t++) {
      step(mixed, p2());
      step(noise, pn());
    }
    assert.equal(hashWorld(mixed), hashWorld(alone), `${id} interleaved with ${other}`);
  });
});

test('P3 save anywhere: a save at a random tick loads to the same world, and play continued from it matches the run that never stopped', () => {
  forAll(4, (r) => {
    const id = r.pick(MAPS),
      seed = r.int(1, 1e6),
      at = r.int(1, 350),
      diff = r.pick(['easy', 'normal', 'hard']);
    const straight = createWorld(maps.get(id), { seed, difficulty: diff }),
      w = createWorld(maps.get(id), { seed, difficulty: diff }),
      pa = randomPlayer(rng(seed)),
      pb = randomPlayer(rng(seed)),
      cmds = Array.from({ length: 500 }, pa);
    for (const c of cmds) step(straight, c);
    for (let t = 0; t < at; t++) step(w, cmds[t]);
    void pb;
    const parsed = parseSave(JSON.stringify(makeSave(w, 'mid-level', { now: 1 })));
    assert.equal(parsed.ok, true, `${id}: the save parses`);
    const loaded = loadWorld(parsed.save, mapLoader);
    assert.equal(loaded.ok, true, `${id}: the save loads (${loaded.reason ?? ''} ${loaded.detail ?? ''})`);
    assert.equal(hashWorld(loaded.world), hashWorld(w), `${id} @${at}: loaded = saved`);
    for (let t = at; t < cmds.length; t++) step(loaded.world, cmds[t]);
    assert.equal(hashWorld(loaded.world), hashWorld(straight), `${id} @${at}: continued = uninterrupted`);
  });
});

test('P4 the player stays legal every tick: health 0..100, armour 0..its cap, each ammunition 0..its cap, finite position, never inside a wall', () => {
  forAll(2, (r) => {
    for (const id of MAPS) {
      const w = createWorld(maps.get(id), { seed: r.int(1, 1e6), difficulty: r.pick(['easy', 'normal', 'hard']) }),
        play = randomPlayer(r),
        cap = capsOf(w);
      for (let t = 0; t < 500 && w.status === 'playing'; t++) {
        step(w, play());
        const p = w.player,
          where = `${id} tick ${t}`;
        assert.ok(p.hp >= 0 && p.hp <= PLAYER.maxHp, `${where}: hp ${p.hp}`);
        assert.ok(p.armor >= 0 && p.armor <= cap.armor, `${where}: armour ${p.armor} of ${cap.armor}`);
        for (const [k, v] of Object.entries(p.ammo)) assert.ok(Number.isInteger(v) && v >= 0 && v <= cap.ammo(k), `${where}: ${k} ${v} of ${cap.ammo(k)}`);
        assert.ok([p.x, p.z, p.y, p.yaw].every(Number.isFinite), `${where}: a finite place`);
        const cx = Math.floor(p.x / w.map.cell),
          cz = Math.floor(p.z / w.map.cell);
        assert.notEqual(w.map.kind(cx, cz), 'wall', `${where}: inside a wall at ${cx},${cz}`);
      }
    }
  });
});

test('P5 creatures stay legal: a living one is never inside a wall, its health is finite, and none is counted dead twice', () => {
  forAll(2, (r) => {
    for (const id of MAPS) {
      const w = createWorld(maps.get(id), { seed: r.int(1, 1e6), difficulty: 'hard' }),
        play = randomPlayer(r);
      for (let t = 0; t < 500 && w.status === 'playing'; t++) {
        step(w, play());
        for (const e of w.enemies) {
          assert.ok(Number.isFinite(e.hp) && Number.isFinite(e.x) && Number.isFinite(e.z), `${id} tick ${t}: ${e.kind} #${e.id} finite`);
          if (e.state === 'dead' || ENEMIES[e.kind]?.flying) continue;
          const k = w.map.kind(Math.floor(e.x / w.map.cell), Math.floor(e.z / w.map.cell));
          assert.notEqual(k, 'wall', `${id} tick ${t}: ${e.kind} #${e.id} inside a wall`);
        }
        const dead = w.enemies.filter((e) => e.state === 'dead').length;
        assert.ok(w.stats.kills <= dead, `${id} tick ${t}: ${w.stats.kills} kills counted, ${dead} dead`);
      }
    }
  });
});

test('P6 the clock and the counters only move forward: one tick per step, kills, secrets, keys and explored cells never go back', () => {
  forAll(2, (r) => {
    const id = r.pick(MAPS),
      w = createWorld(maps.get(id), { seed: r.int(1, 1e6) }),
      play = randomPlayer(r);
    let last = { tick: w.tick, kills: 0, secrets: 0, keys: new Set(), explored: 0 };
    for (let t = 0; t < 600 && w.status === 'playing'; t++) {
      step(w, play());
      const keys = new Set(w.player.keys ?? []),
        explored = Array.isArray(w.explored) ? w.explored.filter(Boolean).length : Object.keys(w.explored ?? {}).length;
      assert.equal(w.tick, last.tick + 1, `${id}: one tick per step`);
      assert.ok(w.stats.kills >= last.kills && w.stats.secrets >= last.secrets, `${id} tick ${t}: a counter went back`);
      for (const k of last.keys) assert.ok(keys.has(k), `${id} tick ${t}: the ${k} key was lost`);
      assert.ok(explored >= last.explored, `${id} tick ${t}: explored ${last.explored} -> ${explored}`);
      assert.ok(w.stats.secrets <= w.stats.total.secrets, `${id}: ${w.stats.secrets} of ${w.stats.total.secrets} secrets`);
      last = { tick: w.tick, kills: w.stats.kills, secrets: w.stats.secrets, keys, explored };
    }
  });
});

test('P7 every event the simulation emits has a sound decision: the audio table never throws on anything a random run produces', () => {
  forAll(2, (r) => {
    for (const id of MAPS) {
      const w = createWorld(maps.get(id), { seed: r.int(1, 1e6), difficulty: 'hard' }),
        play = randomPlayer(r);
      for (let t = 0; t < 400 && w.status === 'playing'; t++) {
        step(w, play());
        for (const e of drainEvents(w)) assert.doesNotThrow(() => soundsForEvent(e), `${id}: ${e.type}`);
        assert.equal(drainEvents(w).length, 0, 'draining empties the queue');
      }
    }
  });
});

test('P8 a damaged save never takes the game down: random corruption is refused or loaded, never thrown', () => {
  const w = createWorld(maps.get('C1E1M01'), { seed: 3 });
  for (let t = 0; t < 120; t++) step(w, { move: [0, 1], yaw: 0.01, pitch: 0, fire: t % 30 === 0, use: false, weapon: null });
  const good = JSON.stringify(makeSave(w, 'mid-level', { now: 1 }));
  forAll(150, (r) => {
    const chars = [...good],
      n = r.int(1, 6);
    for (let i = 0; i < n; i++) {
      const at = r.int(0, chars.length - 1),
        how = r.int(0, 2);
      if (how === 0) chars[at] = r.pick(['0', '9', '-', '"', '{', 'e', 'n', ' ', ',']);
      else if (how === 1) chars.splice(at, r.int(1, 20));
      else chars.splice(at, 0, r.pick(['1e308', 'null', '[]', '{}', '-1', 'NaN']));
    }
    const text = chars.join('');
    let parsed;
    assert.doesNotThrow(() => (parsed = parseSave(text)), 'parseSave');
    if (parsed?.ok) assert.doesNotThrow(() => loadWorld(parsed.save, mapLoader), 'loadWorld');
  });
});

// ---------------------------------------------------------------------------------------------------------------- the clock and the controls
test('P9 the fixed step: however the frame times fall, the steps taken equal the time fed (minus the guard), and alpha stays in 0..1', () => {
  forAll(200, (r) => {
    let n = 0;
    const loop = new FixedLoop(() => n++),
      frames = Array.from({ length: r.int(1, 120) }, () => r.pick([r.range(0, 0.05), r.range(0, 0.002), 1 / 60, 1 / 144, r.range(0.05, 0.3), -1, NaN]));
    let fed = 0;
    for (const dt of frames) {
      const { steps, alpha } = loop.advance(dt);
      assert.ok(steps >= 0 && steps <= 6, `steps ${steps}`);
      assert.ok(alpha >= 0 && alpha < 1 + 1e-9, `alpha ${alpha}`);
      fed += Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
    }
    const expect = Math.floor((fed + 1e-9 * frames.length) / TICK);
    assert.ok(n + loop.dropped <= expect && n + loop.dropped >= expect - 1, `steps ${n} + dropped ${loop.dropped} vs ${expect} ticks of time`);
  });
});

test('P10 any sequence of keys, mouse and pad gives a legal command: movement in -1..1 on each axis, a finite look, a weapon in range or none', () => {
  forAll(150, (r) => {
    const s = new InputState();
    for (let i = 0; i < r.int(1, 80); i++) {
      const op = r.int(0, 5),
        a = r.pick(ACTIONS);
      if (op === 0) s.press(a);
      else if (op === 1) s.release(a);
      else if (op === 2) s.addMouse(r.range(-500, 500), r.range(-500, 500));
      else if (op === 3) s.setAnalog(r.range(-3, 3), r.range(-3, 3));
      else if (op === 4) s.releaseAll();
      else {
        const c = s.sample();
        assert.ok(
          c.move.every((v) => Number.isFinite(v) && v >= -1 && v <= 1),
          `move ${c.move}`,
        );
        assert.ok(Number.isFinite(c.yaw) && Number.isFinite(c.pitch), 'finite look');
        assert.ok(c.weapon === null || (Number.isInteger(c.weapon) && c.weapon >= 0 && c.weapon < 12), `weapon ${c.weapon}`);
      }
    }
  });
});

test('P11 the stick: inside the dead zone it is still, outside it never exceeds full deflection, and pushing further never gives less', () => {
  forAll(400, (r) => {
    const dz = r.range(0, 0.5),
      ang = r.range(0, Math.PI * 2),
      m1 = r.range(0, 1.5),
      m2 = m1 + r.range(0, 0.5);
    const out = (m) => Math.hypot(...deadzone(Math.cos(ang) * m, Math.sin(ang) * m, dz));
    if (m1 <= dz) assert.equal(out(m1), 0, 'still inside the dead zone');
    assert.ok(out(m2) <= 1 + 1e-9, `at most full (${out(m2)})`);
    assert.ok(out(m2) >= out(m1) - 1e-9, 'monotonic');
    const v = r.range(-1, 1),
      e = r.range(1, 3);
    assert.ok(Math.abs(curve(v, e)) <= Math.abs(v) + 1e-12 && Math.sign(curve(v, e)) === Math.sign(v), 'the curve keeps the sign and never boosts');
  });
});

test('P12 the weapon wheel: every push outside the centre picks exactly one real slot, and the centre picks none', () => {
  forAll(400, (r) => {
    const dx = r.range(-2, 2),
      dy = r.range(-2, 2),
      s = pickSegment(dx, dy);
    if (Math.hypot(dx, dy) < 0.35) assert.equal(s, -1);
    else assert.ok(Number.isInteger(s) && s >= 0 && s < WHEEL_SLOTS.length, `slot ${s}`);
  });
});

test('P13 the quality governor: whatever the frame times, the picture width is always one of the offered widths and never more than two rungs below the choice, or its floor if that is lower', () => {
  forAll(60, (r) => {
    const base = r.pick(RESOLUTIONS),
      g = new QualityGovernor(base);
    const bi = RESOLUTIONS.indexOf(base);
    for (let i = 0; i < 3000; i++) {
      const ms = r.pick([r.range(5, 16), r.range(16, 40), r.range(40, 400), 16.7]);
      g.sample(ms, ms / 1000);
      const wi = RESOLUTIONS.indexOf(g.width);
      assert.ok(wi >= 0, `width ${g.width} offered`);
      const low = Math.max(0, Math.min(bi - 2, RESOLUTIONS.indexOf(QUALITY.floorWidth)));
      assert.ok(wi >= low && wi <= bi && g.width <= Math.max(base, RESOLUTIONS[bi]), `width ${g.width} from ${base}`);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------- the campaign shell
test('P14 salvage and the Locker: any order of runs and purchases keeps salvage a whole number >= 0, tiers inside their tracks, and a refused buy changes nothing', () => {
  forAll(200, (r) => {
    let p = newProgress();
    for (let i = 0; i < r.int(1, 40); i++) {
      if (r.next() < 0.5) {
        const total = { enemies: r.int(0, 60), items: r.int(0, 20), secrets: r.int(0, 3) };
        const end = {
          time: r.range(0, 2000),
          kills: r.int(0, total.enemies),
          items: r.int(0, total.items),
          secrets: r.int(0, total.secrets),
          total,
          damageTaken: r.int(0, 500),
        };
        const res = earn(p, r.pick(MAPS), end, r.range(60, 900));
        p = res?.progress ?? p;
      } else {
        const before = JSON.stringify(p),
          res = buy(p, r.pick(['ammo', 'armor', 'nope']));
        if (!res.ok) assert.equal(JSON.stringify(res.progress), before, 'a refused buy changes nothing');
        p = res.progress;
      }
      assert.ok(Number.isInteger(p.salvage) && p.salvage >= 0, `salvage ${p.salvage}`);
      for (const k of Object.keys(TRACKS)) assert.ok(p.upgrades[k] >= 0 && p.upgrades[k] <= TRACKS[k].costs.length, `${k} tier ${p.upgrades[k]}`);
      assert.deepEqual(sanitizeProgress(p), sanitizeProgress(sanitizeProgress(p)), 'cleaning is idempotent');
    }
  });
});

test('P15 the caps grow with the tiers and never shrink: armour and every ammunition, tier 0 to the top', () => {
  for (const k of Object.keys(AMMO_MAX))
    for (let t = 1; t <= TRACKS.ammo.costs.length; t++) assert.ok(ammoCap(k, { ammo: t }) >= ammoCap(k, { ammo: t - 1 }), `${k} tier ${t}`);
  for (let t = 1; t <= TRACKS.armor.costs.length; t++) assert.ok(armorCap({ armor: t }) > armorCap({ armor: t - 1 }), `armour tier ${t}`);
  forAll(100, (r) => {
    const junk = r.pick([-5, 1e9, NaN, 'x', null, 2.7]);
    for (const k of Object.keys(AMMO_MAX))
      assert.ok(Number.isFinite(ammoCap(k, { ammo: junk })) && ammoCap(k, { ammo: junk }) >= AMMO_MAX[k], `${k} with tier ${junk}`);
  });
});

// ---------------------------------------------------------------------------------------------------------------- the world's shape
test('P16 the creatures map: walking distances are consistent (every reached cell has one of its eight neighbours exactly one step nearer the target)', () => {
  forAll(3, (r) => {
    for (const id of MAPS) {
      const w = createWorld(maps.get(id), { seed: 1 }),
        m = w.map;
      let tx, tz;
      do {
        tx = r.int(0, m.w - 1);
        tz = r.int(0, m.h - 1);
      } while (!walkableCell(w, tx, tz));
      const f = distanceField(w, tx, tz),
        at = (x, z) => (f.dist ? f.dist[z * m.w + x] : f[z * m.w + x]);
      if (at(tx, tz) === undefined) return; // a field in another shape: nothing to compare
      assert.equal(at(tx, tz), 0, `${id}: the target is 0`);
      for (let i = 0; i < 300; i++) {
        const x = r.int(1, m.w - 2),
          z = r.int(1, m.h - 2),
          d = at(x, z);
        if (!walkableCell(w, x, z) || !(d > 0) || !Number.isFinite(d)) continue;
        const around = [];
        for (const [ox, oz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ])
          around.push(at(x + ox, z + oz));
        assert.ok(around.includes(d - 1), `${id} ${x},${z}: distance ${d} but no neighbour at ${d - 1} (${around})`);
      }
    }
  });
});

test('P17 the portable maths matches the machine maths and itself: sin, cos and atan within a millionth, sin^2 + cos^2 = 1', () => {
  forAll(2000, (r) => {
    const x = r.range(-50, 50);
    assert.ok(Math.abs(dm.sin(x) - Math.sin(x)) < 1e-6 && Math.abs(dm.cos(x) - Math.cos(x)) < 1e-6, `trig at ${x}`);
    assert.ok(Math.abs(dm.sin(x) ** 2 + dm.cos(x) ** 2 - 1) < 1e-9, `unit circle at ${x}`);
    const y = r.range(-50, 50),
      z = r.range(-50, 50);
    if (dm.atan.length >= 2) assert.ok(Math.abs(dm.atan(y, z) - Math.atan2(y, z)) < 1e-6, `atan(${y}, ${z})`);
    assert.equal(dm.sin(x), dm.sin(x), 'the same answer every time');
  });
});

// ---------------------------------------------------------------------------------------------------------------- the picture
test('P18 the counter-change only ever pushes the right way: darker behind a lighter body, lighter behind a darker one, and never when the two already differ', () => {
  forAll(2000, (r) => {
    const bg = r.range(0, 1),
      fig = r.range(0, 1),
      k = sepPush(bg, fig);
    assert.ok(Number.isFinite(k) && k > 0, `factor ${k}`);
    if (Math.abs(fig - bg) >= SEP.enough) assert.equal(k, 1, `bg ${bg} fig ${fig}: already apart`);
    else if (fig > bg) assert.ok(k <= 1, `bg ${bg} fig ${fig}: the wall darkens`);
    else assert.ok(k >= 1, `bg ${bg} fig ${fig}: the wall lightens`);
  });
});

// ---------------------------------------------------------------------------------------------------------------- restarts, carry, the arms
test('P19 a restart is a clean start: after any play, restarting gives exactly the world the level began as (same carry), and a carry is always legal', () => {
  forAll(3, (r) => {
    const id = r.pick(MAPS),
      seed = r.int(1, 1e6),
      diff = r.pick(['easy', 'normal', 'hard']),
      w = createWorld(maps.get(id), { seed, difficulty: diff }),
      fresh = hashWorld(createWorld(maps.get(id), { seed, difficulty: diff, carry: w.levelStart })),
      play = randomPlayer(r);
    for (let t = 0; t < r.int(1, 400) && w.status === 'playing'; t++) step(w, play());
    assert.equal(hashWorld(restartWorld(w)), fresh, `${id}: restart = the level's start`);
    const c = carryOver(w);
    assert.ok(c.hp >= 1 && c.hp <= PLAYER.maxHp && c.armor >= 0, `${id}: carried hp ${c.hp}, armour ${c.armor}`);
    const next = createWorld(maps.get(r.pick(MAPS)), { seed: 1, carry: c });
    for (const [k, v] of Object.entries(next.player.ammo)) assert.ok(v >= 0 && v <= ammoCap(k, next.upgrades), `carried ${k} ${v}`);
  });
});

test('P20 an arm never stretches or shrinks: for any shoulder, hand and elbow direction, the upper arm and the forearm keep their lengths', () => {
  forAll(300, (r) => {
    const up = r.range(0.2, 1),
      fo = r.range(0.2, 1),
      M = (g) => new THREE.Mesh(g),
      a = arm(M, null, 0.04, up, fo),
      S = [r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)],
      H = [r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)],
      pole = [r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)];
    a.aim(S, H, pole);
    const { S: s, E: e, W: wr } = a.last;
    assert.ok(Math.abs(s.distanceTo(e) - up) < 1e-6, `upper ${s.distanceTo(e)} vs ${up}`);
    assert.ok(Math.abs(e.distanceTo(wr) - fo) < 1e-6 || s.distanceTo(wr) < Math.abs(up - fo) + 1e-6, `forearm ${e.distanceTo(wr)} vs ${fo}`);
  });
});

test('P21 earning refuses junk: a run end with any missing or impossible number changes nothing and never throws', () => {
  forAll(300, (r) => {
    const p = { salvage: r.int(0, 50), upgrades: { ammo: r.int(0, 5), armor: r.int(0, 5) }, records: {} },
      before = JSON.stringify(p),
      junk = r.pick([NaN, -1, Infinity, undefined, null, 'x']),
      total = r.next() < 0.3 ? null : { enemies: 10, items: 5, secrets: 2 },
      end = { time: 100, kills: 3, secrets: 1, items: 2, total, damageTaken: 0, [r.pick(['time', 'kills', 'secrets'])]: junk };
    let res;
    assert.doesNotThrow(() => (res = earn(p, 'C1E1M01', end, 300)));
    assert.equal(JSON.stringify(res?.progress ?? p), before, 'junk earns nothing');
  });
});
