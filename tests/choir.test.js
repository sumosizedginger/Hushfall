// THE ONE WHO HANGS, AND HIS BELLS (src/engine/choir.js, level 8): a bell is shut until you stand on its flight, it sings along the stair, stone stops it, a hard blow
// breaks it off; the root is cut and he falls; the bells that stand sing after him.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, drainEvents, step } from '../src/engine/world.js';
import { parseMap } from '../src/engine/mapformat.js';
import { damageEnemy } from '../src/engine/weapons.js';
import { podsOf } from '../src/engine/podbell.js';
import { roomAt } from '../src/engine/podroom.js';
import { hasLOS } from '../src/engine/simcore.js';
import { loadWorld, makeSave, parseSave } from '../src/engine/save.js';
import { ENEMIES, TICK } from '../src/engine/defs.js';
import { ECHO, FALL, SONG, TAUT, TORN, barred, choirRules, flightAt, hungOne, severed } from '../src/engine/choir.js';
import { shippedMap } from './helpers.js';

const W = 30,
  H = 16;
/** a hall in two: the floor he hangs over (x 1..18) and one flight (x 19..28) with a block of stone in it and two bells */
const src = (more = {}) => ({
  format: 1,
  id: 'T8',
  version: 1,
  name: 'a small tower',
  ceilingHeight: 12,
  grid: Array.from({ length: H }, (_, z) => (z === 0 || z === H - 1 ? '#'.repeat(W) : '#' + '.'.repeat(W - 2) + '#')).map((r, z) =>
    z === 5 ? r.slice(0, 23) + '#' + r.slice(24) : r,
  ),
  sectors: [{ id: 'b1', cells: [[6, 4]], low: 0, high: 3, speed: 12, start: 'low' }, { id: 'b2', cells: [[6, 11]], low: 0, high: 3, speed: 12, start: 'low' }], // prettier-ignore
  choir: { group: 'him', hang: 10, cut: 'root', bands: ['b1', 'b2'], flights: { stair: [[19, 1, 28, 14]] }, bells: [{ at: [26, 5], flight: 'stair' }, { at: [26, 12], flight: 'stair' }] }, // prettier-ignore
  entities: [
    { type: 'player', at: [2, 8], facing: 'east' },
    { type: 'exit', at: [28, 1], dest: 'next' },
    { type: 'enemy', kind: 'bellnode', at: [26, 5] },
    { type: 'enemy', kind: 'bellnode', at: [26, 12] },
    { type: 'enemy', kind: 'cantor', at: [9, 8], group: 'him' },
    { type: 'switch', id: 'root', at: [28, 14], wall: 'south', once: true, do: [{ shake: 1 }] },
  ],
  ...more,
});
const make = () => {
  const w = createWorld(parseMap(src()), { seed: 1, difficulty: 'easy' });
  run(w, 0.1);
  return w;
};
const stand = (w, cx, cz) => Object.assign(w.player, { x: (cx + 0.5) * 2, z: (cz + 0.5) * 2 });
/** seconds of doing nothing; she cannot die of it */
function run(w, secs, each = () => {}) {
  const ev = [];
  for (let i = 0; i < Math.round(secs / TICK); i++) {
    w.player.hp = 100;
    step(w, {});
    ev.push(...drainEvents(w));
    each(w);
  }
  return ev;
}
const of = (ev, type) => ev.filter((e) => e.type === type);
const bells = (w) => w.enemies.filter((e) => ENEMIES[e.kind].node);
const cut = (w) => Object.assign(w.switchState.root, { used: true, on: true });

test('shut, a bell takes no harm and wakes for nothing; on its flight it does', () => {
  const w = make(),
    [a] = bells(w);
  const was = a.hp;
  damageEnemy(w, a, 60);
  assert.equal(a.hp, was, 'from the floor nothing goes in');
  assert.equal(of(run(w, 12), 'pulse').length, 0, 'and it is silent');
  stand(w, 21, 8);
  run(w, 0.1);
  damageEnemy(w, a, 30);
  assert.ok(a.hp < was, 'from its own flight it can be hurt');
});

test('it sings along its flight: in the open it finds her, behind stone it does not, and the second is half a song behind', () => {
  const hits = (cx, cz) => {
    const w = make();
    bells(w)[1].hp = 0; // (one voice at a time)
    bells(w)[1].state = 'dead';
    stand(w, cx, cz);
    return of(run(w, SONG.first + SONG.windup + 3), 'hurt').length;
  };
  assert.equal(hits(21, 7), 1);
  assert.equal(hits(22, 5), 0, 'the block of stone stands between');
  const w = make();
  stand(w, 21, 8);
  const at = of(run(w, 10), 'pulse').map((e) => e.tick * TICK);
  assert.ok(Math.abs(at[1] - at[0] - SONG.every / 2) < 0.1, `out of step: ${at}`);
});

test('a hard blow as it rears up breaks the song, and it is still for a while', () => {
  const w = make(),
    [a, b] = bells(w);
  Object.assign(b, { hp: 0, state: 'dead' });
  stand(w, 21, 7);
  run(w, SONG.first + 0.5);
  assert.ok(a.pulseT >= 0, 'it rears');
  damageEnemy(w, a, SONG.break / SONG.open + 1);
  const ev = run(w, SONG.hush - 1);
  assert.equal(of(ev, 'pulse').length, 0);
  assert.equal(of(ev, 'hurt').length, 0);
  assert.ok(of(run(w, 9), 'pulse').length > 0, 'and it begins again');
});

test('he hangs, whole, whatever is shot at him; lower for each bell; the root cut, his bands stand and he falls awake', () => {
  const w = make(),
    he = hungOne(w),
    full = he.hp;
  assert.ok(barred(w, he));
  damageEnemy(w, he, 500);
  assert.equal(he.hp, full);
  run(w, 2);
  assert.ok(Math.abs(he.y - 10) < 0.05, `he hangs: ${he.y}`);
  Object.assign(bells(w)[0], { hp: 0, state: 'dead' });
  run(w, 3);
  assert.ok(Math.abs(he.y - (10 - FALL.sag)) < 0.05, `he sags: ${he.y}`);
  cut(w);
  const ev = run(w, 3 * FALL.snap + FALL.wait + 1.5);
  assert.equal(of(ev, 'choir_band').length, 2);
  assert.deepEqual(w.sectors.map((s) => s.h), [3, 3], 'the bands are cover'); // prettier-ignore
  assert.equal(of(ev, 'choir_down').length, 1);
  assert.equal(he.y, 0);
  damageEnemy(w, he, 10);
  assert.ok(he.hp < full);
});

test('a bell broken before he woke does not silence him for good', () => {
  const w = make();
  stand(w, 21, 8);
  run(w, 0.1);
  damageEnemy(w, bells(w)[0], 999);
  cut(w);
  stand(w, 3, 8);
  assert.ok(of(run(w, 16), 'pulse').some((e) => e.bell === undefined), 'he sings'); // prettier-ignore
});

test('what still stands sings after him, one after the other; what is broken does not', () => {
  const songs = (dead) => {
    const w = make();
    for (const e of bells(w).slice(0, dead)) Object.assign(e, { hp: 0, state: 'dead' });
    cut(w);
    stand(w, 3, 8);
    const ev = of(run(w, 16), 'pulse'),
      his = ev.find((e) => e.bell === undefined);
    return ev.filter((e) => e.bell !== undefined && e.tick < his.tick + 200).map((e) => (e.tick - his.tick) * TICK);
  };
  const two = songs(0);
  assert.equal(two.length, 2);
  assert.ok(Math.abs(two[0] - ECHO.gap) < 0.05 && Math.abs(two[1] - two[0] - ECHO.step) < 0.05, `${two}`);
  assert.equal(songs(1).length, 1);
  assert.equal(songs(2).length, 0);
});

test('to a pod a flight is a room of its own', () => {
  const m = parseMap(src()),
    r = roomAt(m, 2, 8);
  assert.equal(flightAt(m, 42, 16), 'stair');
  assert.equal(r[8 * W + 10], 1);
  assert.equal(r[8 * W + 22], 0);
  assert.equal(roomAt(m, 22, 8)[8 * W + 22], 1);
});

test('saved in the middle of it, it goes on the same; and a choir no map could have made is refused', () => {
  const w = make();
  cut(w);
  run(w, 6);
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => w.map),
    v = back.world;
  assert.ok(v, back.detail ?? back.reason);
  run(w, 4);
  run(v, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(v.choir)), JSON.parse(JSON.stringify(w.choir)));
  assert.equal(hungOne(v).hp, hungOne(w).hp);
});

test('a map that promises what is not there is told so', () => {
  assert.deepEqual(choirRules(src()), []);
  const bad = (f) => {
    const s = src();
    f(s);
    return choirRules(s).length;
  };
  assert.equal(
    bad((s) => (s.choir.cut = 'nothing')),
    1,
  );
  assert.equal(
    bad((s) => s.choir.bands.push('b9')),
    1,
  );
  assert.equal(
    bad((s) => (s.choir.bells[0].at = [25, 5])),
    1,
  );
  assert.equal(
    bad((s) => (s.choir.bells[0].flight = 'roof')),
    1,
  );
});

test('down, he never loses her: out of his sight behind stone, he comes', () => {
  const w = make();
  cut(w);
  stand(w, 3, 8);
  run(w, 5);
  const he = hungOne(w);
  stand(w, 24, 5); // (behind the block of stone; he never saw her go)
  Object.assign(he, { x: 29, z: 11, lastX: 29, lastZ: 11 });
  run(w, 20);
  assert.ok(hasLOS(w, he.x, he.z, w.player.x, w.player.z), `he stands at ${he.x.toFixed(1)}, ${he.z.toFixed(1)}`);
});

test('kept for the fight, a bell is worth something: it breaks sooner, he staggers, and its root tears a piece of his life out', () => {
  const w = make();
  cut(w);
  stand(w, 3, 8);
  run(w, 6);
  const he = hungOne(w),
    [a] = bells(w),
    was = he.hp,
    whole = a.hp;
  damageEnemy(w, a, 10);
  assert.ok(Math.abs(whole - a.hp - 10 * TAUT) < 1e-6);
  damageEnemy(w, a, 999);
  assert.ok(he.stunT > 0);
  run(w, 0.1);
  assert.ok(Math.abs(was - he.hp - TORN * ENEMIES.cantor.hp * 0.75) < 1, `he lost ${was - he.hp}`);
});

test('a boss who has not sung yet still sings after a bell of his was broken', () => {
  const w = make(),
    he = hungOne(w);
  delete he.hang;
  delete he.pulseCd;
  severed(w, bells(w)[0], ENEMIES.bellnode);
  assert.ok(Number.isFinite(he.pulseCd), `${he.pulseCd}`);
});

test("on the real tower: he starts at his height, and a flight's own pods open when its bell breaks", () => {
  const map = shippedMap('C1E1M08'),
    shut = (blow) => {
      const w = createWorld(map, { seed: 1, difficulty: 'easy' });
      stand(w, 27, 30);
      run(w, 0.05);
      assert.ok(Math.abs(hungOne(w).y - map.choir.hang) < 0.01, `he hangs at ${hungOne(w).y}`);
      if (blow)
        damageEnemy(
          w,
          w.enemies.find((e) => e.id === w.choir.bells[0].id),
          999,
        );
      run(w, 1.5);
      return podsOf(w).filter((q) => q.waits === 'south' && !w.pods?.[q.key]).length;
    };
  assert.equal(shut(true), 0);
  assert.ok(shut(false) >= 3, 'and not by themselves');
});

/** the real tower, he is down, so many of his bells are broken, and she stands behind one of his bands, out of his sight */
const fallen = (gone) => {
  const w = createWorld(shippedMap('C1E1M08'), { seed: 1, difficulty: 'easy' });
  stand(w, 33, 23);
  run(w, 0.05);
  for (const b of w.choir.bells.slice(0, gone)) Object.assign(w.enemies.find((e) => e.id === b.id), { state: 'dead', hp: 0 }); // prettier-ignore
  run(w, 0.05);
  cut(w);
  return w;
};
const hid = (w) => {
  const he = hungOne(w),
    [x, z] = [61, 49],
    d = Math.hypot(x - he.x, z - he.z) || 1;
  Object.assign(w.player, { x: x + ((x - he.x) / d) * 2.4, z: z + ((z - he.z) / d) * 2.4 });
};
const shutOf = (w, waits) => podsOf(w).filter((q) => q.waits === waits && !w.pods?.[q.key]).length;

test('she may hide from him for ever and his songs never find her, but those he calls do: out of his sight, one call after the other, and each once', () => {
  const w = fallen(6),
    calls = [];
  let byHim = 0,
    was = 0,
    chased = false;
  for (let i = 0; i < 60; i++)
    calls.push(
      ...of(
        run(w, 1, () => {
          if (w.choir.down === undefined) return;
          hid(w);
          hungOne(w).summonCd = 9; // (his Gaunts are another matter: them he calls when he sees her)
          if (w.enemies.some((e) => e.state !== 'dead' && !ENEMIES[e.kind].boss && !ENEMIES[e.kind].node && Math.hypot(e.x - w.player.x, e.z - w.player.z) < 4))
            chased = true;
          if (w.stats.damageTaken > was && !w.enemies.some((e) => e.state !== 'dead' && !ENEMIES[e.kind].boss && !ENEMIES[e.kind].node)) byHim++;
          was = w.stats.damageTaken;
        }),
        'choir_call',
      ),
    );
  assert.deepEqual(calls.map((c) => c.i), [0, 1, 2]); // prettier-ignore
  assert.equal(shutOf(w, 'landed') + shutOf(w, 'hurt') + shutOf(w, 'dying'), 0);
  assert.ok(chased, 'nobody came for her behind the band');
  assert.equal(byHim, 0, 'the band no longer keeps his song out');
});

test('as long as his bells sing for him he calls nobody; each call wants its share of them broken', () => {
  const heard = (gone) => {
    const w = fallen(gone);
    return of(run(w, 55), 'choir_call').length;
  };
  assert.deepEqual([0, 1, 2, 4, 6].map(heard), [0, 0, 1, 2, 3]);
});

test('hurt early he calls early, a save remembers who was called, and a call without pods in iron is refused', () => {
  const w = fallen(6);
  run(w, 7);
  assert.equal(w.choir.called?.length, 1);
  hungOne(w).hp *= 0.3;
  run(w, 0.1);
  assert.equal(w.choir.called.length, 3);
  const back = loadWorld(parseSave(JSON.stringify(makeSave(w, 'mid-level'))).save, () => w.map);
  assert.deepEqual(back.world?.choir.called, w.choir.called);
  const s = src();
  s.choir.calls = [{ waits: 'nobody', broken: 0, life: 1, secs: 0 }];
  assert.match(choirRules(s).join(), /no pod bound in iron/);
});
