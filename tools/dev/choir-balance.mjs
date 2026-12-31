// IS THE CHOICE OF THE BELLS A REAL ONE? (level 8, src/engine/choir.js) Three robots climb the tower and fight him:
//   all    breaks every bell on the way up      none   breaks none, ever      use   leaves them, and breaks one in the fight each time he is about to sing
//   hide   breaks all six on the way, then keeps one of his bands between him and it and only leans out to shoot, as the owner did (not asked for by itself: --ways=all,hide).
//          The last column is the longest it could stay behind one band, in seconds.  --map=<file> measures another version of the level
//   three  breaks the first three on the way up and uses the rest
// They cannot die (healed to 60, the harm is added up), so every fight is measured to its end. If one way is best at everything, the choice is a fake.
//   node tools/dev/choir-balance.mjs [--runs=24] [--on=easy,normal,hard]
import { spawn } from 'node:child_process';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0,
  WAYS = opt('ways', 'all,three,use,none').split(',');

if (args[0] === 'one') {
  const [, way, difficulty, runs, part, parts] = args,
    { loadMapFile, loadRouteFile, runRoute } = await import('../../src/engine/harness.js'),
    { hasLOS } = await import('../../src/engine/simcore.js'),
    { Bot } = await import('../../src/engine/bot.js'),
    map = loadMapFile(process.env.TOWER),
    route = loadRouteFile(path.join(ROOT, 'routes', 'C1E1M08.main.route.json')),
    tick = Bot.prototype.tick;
  const { combatTarget } = Bot.prototype,
    him = (w) => w.enemies.find((e) => e.group === map.choir.group),
    left = (w) => (w.choir?.bells ?? []).filter((b, k) => b.gone === undefined && (w.choir.cut !== undefined || way === 'use' || way === 'none' || (way === 'three' && k >= 3)));
  /** the bells this robot leaves alone are dead to it while it thinks; the one it means to use is not, while it shoots */
  const asDead = (w, f) => {
    const was = left(w).map((b) => w.enemies.find((e) => e.id === b.id)).map((e) => [e, e.state]); // prettier-ignore
    for (const [e] of was) e.state = 'dead';
    const r = f();
    for (const [e, st] of was) if (e.state === 'dead') e.state = st;
    return r;
  };
  Bot.prototype.tick = function () {
    asDead(this.w, () => tick.call(this));
  };
  Bot.prototype.combatTarget = function () {
    const w = this.w,
      C = w.choir,
      p = w.player,
      he = him(w);
    if (way !== 'none' && C?.down !== undefined && he.state !== 'dead' && !(he.stunT > 0) && ((he.pulseT ?? -1) >= 0 || he.pulseCd < 1.6)) {
      const seen = left(w)
        .map((b) => w.enemies.find((e) => e.id === b.id))
        .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.z - p.z) }))
        .filter((t) => t.d < 28 && hasLOS(w, p.x, p.z, t.e.x, t.e.z))
        .sort((x, y) => x.e.hp - y.e.hp || x.d - y.d)[0];
      if (seen) return seen;
    }
    return combatTarget.call(this);
  };
  // (all the bells first, as they had, so that nothing but the hiding differs from `all`)
  const bossTick = Bot.prototype.bossTick;
  Bot.prototype.bossTick = function () {
    const w = this.w,
      p = w.player,
      he = him(w);
    if (way !== 'hide' || w.choir?.down === undefined || he.state === 'dead') return bossTick.call(this);
    const t = this.combatTarget(),
      S = map.cell,
      // (the nearest band he is not right beside: whoever keeps exactly opposite him at one band dances round it with him for ever)
      cost = (c) => Math.hypot(c[0] - p.x, c[1] - p.z) + (Math.hypot(c[0] - he.x, c[1] - he.z) < 7 ? 40 : 0),
      b = map.choir.bands.map((id) => map.sectors.find((s) => s.id === id).cells[0]).map(([x, z]) => [(x + 0.5) * S, (z + 0.5) * S]).sort((c, d) => cost(c) - cost(d))[0], // prettier-ignore
      d = Math.hypot(b[0] - he.x, b[1] - he.z) || 1,
      u = [(b[0] - he.x) / d, (b[1] - he.z) / d],
      song = (he.pulseT ?? -1) >= 0 || he.pulseCd < 0.8 || w.pulses.some((q) => q.r < Math.hypot(q.x - p.x, q.z - p.z) + 1.5),
      out = song ? 0 : 2.6; // (leaning out, to one side)
    if (t && t.e !== he && t.d < 9) this.fight(t);
    else if (!song && t?.e === he) this.fight(t);
    else {
      for (const k of ['fire', 'aim', 'back', 'left', 'right']) this.setHeld(k, false);
      this.steerTo(b[0] + u[0] * 2.2 - u[1] * out, b[1] + u[1] * 2.2 + u[0] * out, 0.4);
    }
    return false;
  };
  const out = [];
  for (let seed = 1 + Number(part); seed <= Number(runs); seed += Number(parts)) {
    let climb = null,
      down = null,
      at = null, // the band she is behind, and since when
      stay = 0;
    const posts = map.choir.bands.map((id) => map.sectors.find((s) => s.id === id).cells[0]);
    const r = runRoute(map, route, {
        seed,
        difficulty,
        weave: 2,
        maxTicks: 60 * 330,
        onTick: (w) => {
          if (w.player.hp < 60) w.player.hp = 60;
          if (w.choir?.down !== undefined && down === null) {
            const k = posts.findIndex(([x, z]) => Math.hypot((x + 0.5) * map.cell - w.player.x, (z + 0.5) * map.cell - w.player.z) < 4);
            if (k < 0 || at?.[0] !== k) at = k < 0 ? null : [k, w.time];
            else stay = Math.max(stay, w.time - at[1]);
          }
          if (climb === null && w.choir?.cut !== undefined) climb = [w.stats.damageTaken, w.time];
          if (down === null && w.choir?.down !== undefined && w.enemies.find((e) => e.group === map.choir.group).state === 'dead') down = [w.stats.damageTaken, w.time];
        },
      }),
      w = r.world;
    out.push({ stay, ok: r.result === 'complete', climb, down, left: w.choir.bells.filter((b) => b.gone === undefined).length, songs: r.events.filter((e) => e.type === 'pulse' && e.bell === undefined).length, rang: r.events.filter((e) => e.type === 'hurt' && w.choir.cut && e.tick > w.choir.cut && /bellnode|cantor/.test(e.src)).length, why: `${r.result} ${r.failure ?? ''} at ${(w.player.x / 2) | 0},${(w.player.z / 2) | 0} op ${r.bot.i}, him ${him(w).state} ${him(w).hp | 0} at ${(him(w).x / 2) | 0},${(him(w).z / 2) | 0}` });
  }
  console.log(JSON.stringify(out));
} else {
  const PARTS = 3, // (four robots, twelve processes)
    one = (way, d, part) =>
    new Promise((done) => {
      let s = '';
      const c = spawn(process.execPath, [import.meta.filename, 'one', way, d, opt('runs', '24'), String(part), String(PARTS)], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, TOWER: opt('map', path.join(ROOT, 'maps', 'C1E1M08.json')) } });
      c.stdout.on('data', (q) => (s += q));
      c.on('close', () => done(JSON.parse(s)));
    }),
    whole = async (way, d) => ({ way, runs: (await Promise.all(Array.from({ length: PARTS }, (_, i) => one(way, d, i)))).flat() });
  for (const d of opt('on', 'easy').split(',')) {
    console.log(`\n${d}      harm: climb / fight / both    seconds: climb / fight    bells left   finished   his songs   hits by song   both: average, and one run in five is worse than   longest behind one band`);
    for (const { way, runs } of await Promise.all(WAYS.map((q) => whole(q, d)))) {
      const f = runs.filter((r) => r.down && r.climb),
        c = mid(f.map((r) => r.climb[0])),
        h = mid(f.map((r) => r.down[0] - r.climb[0]));
      console.log(way.padEnd(8), String(c).padStart(8), String(h).padStart(7), String(mid(f.map((r) => r.down[0]))).padStart(7), ' '.repeat(12), mid(f.map((r) => r.climb[1])).toFixed(0).padStart(5), mid(f.map((r) => r.down[1] - r.climb[1])).toFixed(0).padStart(6), String(mid(f.map((r) => r.left))).padStart(10), `${runs.filter((r) => r.ok).length}/${runs.length}`.padStart(12), String(mid(f.map((r) => r.songs))).padStart(8), String(mid(f.map((r) => r.rang))).padStart(12), String(Math.round(f.reduce((a, r) => a + r.down[0], 0) / f.length)).padStart(12), String([...f].map((r) => r.down[0]).sort((a, b) => a - b)[Math.floor(f.length * 0.8)]).padStart(10), String(mid(f.map((r) => r.stay)).toFixed(0)).padStart(8)); // prettier-ignore
      const bad = runs.filter((r) => !r.ok);
      if (bad.length) console.log('   not finished:', [...new Set(bad.map((r) => r.why))].join(' | '));
    }
  }
}
