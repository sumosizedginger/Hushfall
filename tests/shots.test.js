// The shots and the accuracy on the page after a level (the owner, 2026-12-27: "on the end screen you should show shots taken and accuracy, if you can by gun even").
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShotCount } from '../src/game/stats/shots.js';
import { resultRows, rowsHtml } from '../src/game/stats/page.js';
import { loadMapFile } from '../src/engine/harness.js';
import { createWorld, step, drainEvents, spawnEnemy } from '../src/engine/world.js';

const cmd = (o = {}) => ({
  move: [0, 0],
  yaw: 0,
  pitch: 0,
  fire: false,
  aim: false,
  sprint: false,
  use: false,
  weapon: null,
  weaponStep: 0,
  melee: false,
  weaponLast: false,
  ...o,
});
/** Marrow Quay, nobody about, the player 4 m from what the shot is meant for */
function range(weapon) {
  const w = createWorld(loadMapFile('maps/C1E1M01.json'), {
    seed: 2,
    difficulty: 'easy',
    carry: { hp: 100, armor: 0, ammo: { flare: 40, shell: 40, rivet: 200 }, weapons: ['flare', 'scattergun', 'rivet'] },
  });
  w.enemies.length = 0;
  w.player.weapon = weapon;
  w.player.switchT = 0;
  const count = new ShotCount();
  count.begin('C1E1M01');
  const run = (n, o) => {
    for (let i = 0; i < n; i++) {
      w.player.hp = 100;
      step(w, cmd(typeof o === 'function' ? o(i) : o));
      count.events(drainEvents(w), w);
    }
  };
  run(2);
  return { w, count, run };
}
const face = (w, x, z, from = 4) => {
  // the first side of it with a clear floor
  for (let a = 0; a < 16; a++) {
    const px = x + Math.cos((a * Math.PI) / 8) * from,
      pz = z + Math.sin((a * Math.PI) / 8) * from,
      cx = Math.floor(px / 2),
      cz = Math.floor(pz / 2);
    if (w.map.kind(cx, cz) !== 'floor') continue;
    Object.assign(w.player, { x: px, z: pz, y: w.map.floor(cx, cz), vx: 0, vz: 0, yaw: Math.atan2(-(x - px), -(z - pz)), pitch: -0.12 });
    return true;
  }
  return false;
};
const once = (i) => ({ fire: i === 0 });

for (const gun of ['scattergun', 'flare', 'rivet'])
  test(`${gun}: a creature is a hit, a crate is left out of it, the sky is a miss`, () => {
    const said = (setup) => {
      const r = range(gun);
      setup(r);
      r.run(60, once);
      return r.count.summary()?.guns[0];
    };
    const sky = said(({ w }) => (w.player.pitch = 1.2));
    assert.deepEqual([sky.shots, sky.accuracy], [1, 0], 'the sky');
    const man = said(({ w }) => {
      const p = w.player;
      const e = spawnEnemy(w, 'tollbearer', p.x - Math.sin(p.yaw) * 4, p.z - Math.cos(p.yaw) * 4, p.yaw, 'chase');
      e.stunT = 9;
      p.pitch = -0.08;
    });
    assert.deepEqual([man.shots, man.accuracy], [1, 100], 'a man');
    let tried = 0;
    const crates = loadMapFile('maps/C1E1M01.json').props.filter((p) => /^crate/.test(p.kind) && !p.row);
    const broke = crates.some((c) => {
      const r = range(gun);
      if (!face(r.w, c.x, c.z, 3)) return false;
      r.run(60, once);
      tried++;
      const g = r.count.summary()?.guns[0];
      return g?.shots === 1 && g.accuracy === null;
    });
    assert.ok(broke, `no crate of ${tried} counted as a crate`);
  });

test('a shut pod is a target, a window is not', () => {
  const at = (type, more = {}) => {
    const c = new ShotCount();
    c.begin('X');
    c.events([], { broken: {} });
    c.events([...(type ? [{ type, ...more }] : []), { type: 'fire', weapon: 'rivet', atk: 1 }], more.world ?? { broken: {} });
    return c.summary().guns[0].accuracy;
  };
  assert.equal(at('pod_burst', { shot: true }), 100);
  assert.equal(at('pod_burst'), 0, 'one the bell opened is nobody’s shot');
  assert.equal(at(null, { world: { broken: { 7: 1 } } }), null);
});

test('a save come back to goes on counting though the numbers start over, a level begun again does not', () => {
  const c = new ShotCount(),
    shot = (atk, hit) => c.events([...(hit ? [{ type: 'dmg', atk }] : []), { type: 'fire', weapon: 'flare', atk }], {});
  c.begin('A');
  shot(1, true);
  shot(2, false);
  c.begin('A', true);
  shot(2, true);
  assert.deepEqual(c.summary(), { shots: 3, accuracy: 67, guns: [{ name: 'Flare cannon', shots: 3, accuracy: 67, melee: false }] });
  c.begin('A');
  assert.equal(c.summary(), null);
});

test('the page: the whole, then each gun; a swing is not a shot, and the bash is neither', () => {
  const c = new ShotCount();
  c.begin('A');
  c.events(
    [
      { type: 'dmg', atk: 1 },
      { type: 'fire', weapon: 'scattergun', atk: 1 },
    ],
    {},
  );
  c.events([{ type: 'swing', weapon: 'boathook', atk: 2 }], {});
  c.events([{ type: 'swing', weapon: 'bash', atk: 3 }], {});
  const stats = { kills: 1, secrets: 0, time: 60, damageTaken: 0, items: 0, drops: 0, total: { enemies: 1, secrets: 0, items: 0 } },
    rows = resultRows({ stats, card: { shots: c.summary(), gun: { name: 'Scattergun', accuracy: 1 } } }, 0.5),
    text = rows.map((r) => r.slice(0, 2).join(' ')).join(' | ');
  assert.match(text, /Shots fired 1 · 100% on target \| Tidewarden scattergun 1 · 100% on target \| Boat hook 1 swing · 0% on target/);
  assert.ok(!/Most used|bash/i.test(text), text);
  assert.ok(rowsHtml(rows).includes('<div class="gun"><b>Tidewarden scattergun</b>'));
});
