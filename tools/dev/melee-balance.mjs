// IS A HAMMER A WAY TO PLAY, OR A HANDICAP? (the owner, 2026-12-29: "playing melee really feels like you're handi-capping yourself", then "some people will just
// prefer to play that way ... as long as it is balanced we are good"). What does a kill at arm's length COST? One brawler walks a level's route and goes for whoever
// comes within 6 m, with a shotgun, with the mallet, with the mallet and a guard (six blows in ten), and with all of that and a shell for whoever it leaves reeling.
// `guns` = the plain robot, who keeps his distance. All are kept alive (so ammunition and health never decide it) and the health they lose is counted: look at
// one row against another, never at a number alone. (Checked against a person: the mallet as it was cost the owner 4.7 a kill on level 6, and costs him 4 to 6.)
// WHAT IT DOES NOT SAY: how a hammer and nothing else does. All of these shoot whoever is farther than 6 m; the owner did not, and paid 202 for 86.
//   node tools/dev/melee-balance.mjs [--runs=9] [--on=easy] [--old] [C1E1M05 C1E1M06]     about a minute      --old = the mallet as it was (30, no slam, no opening)
import { spawn } from 'node:child_process';

const args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  PLAYERS = ['guns', 'shotgun', 'hammer', 'block', 'combo'];

if (args[0] === 'one') {
  const [, player, difficulty, runs, part, parts, old, ...ids] = args,
    { loadMapFile, loadRouteFile } = await import('../../src/engine/harness.js'),
    { createWorld, step, drainEvents } = await import('../../src/engine/world.js'),
    { Bot } = await import('../../src/engine/bot.js'),
    { InputState } = await import('../../src/engine/input.js'),
    { hasLOS } = await import('../../src/engine/simcore.js'),
    { ENEMIES, GUARD, SLAM, WEAPONS } = await import('../../src/engine/defs.js'),
    S = WEAPONS.mallet.swing,
    turn = (a) => Math.max(-0.15, Math.min(0.15, a));
  if (old === 'old') Object.assign(S, { damage: 30, slam: false, opens: false });
  for (const [k, v] of Object.entries(JSON.parse(process.env.TRY ?? '{}'))) Object.assign({ S, SLAM, GUARD }[k], v); // (a number tried out: TRY='{"S":{"recover":0.5}}')
  for (const id of ids) {
    const map = loadMapFile(`maps/${id}.json`),
      route = loadRouteFile(`routes/${id}.main.route.json`);
    for (let seed = 1 + Number(part); seed <= Number(runs); seed += Number(parts)) {
      const w = createWorld(map, { seed, difficulty }),
        input = new InputState(),
        bot = new Bot(w, input, route, { weave: 2 }),
        p = w.player,
        close = { kills: 0, lost: 0, ticks: 0, all: 0 },
        plan = new Map(); // which blows he means to block
      let blows = 0;
      if (!p.weapons.includes('mallet')) p.weapons.push('mallet');
      p.meleeWeapon = 'mallet';
      for (let t = 0; t < 60 * 60 * 10 && !bot.done && !bot.failed && w.status === 'playing'; t++) {
        bot.tick();
        let cmd = input.sample();
        const near = w.enemies
          .filter((e) => e.state !== 'dead' && e.state !== 'idle' && !ENEMIES[e.kind].node && !ENEMIES[e.kind].boss && Math.abs(e.y - p.y) < 1)
          .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.z - p.z) }))
          .filter((q) => q.d < 6 && hasLOS(w, p.x, p.z, q.e.x, q.e.z))
          .sort((a, b) => a.d - b.d);
        if (near.length && player !== 'guns') {
          const reeling = player === 'combo' && p.ammo.shell > 0 && p.weapons.includes('scattergun') && near.find((q) => q.e.reelT > w.time && q.d < 5),
            { e, d } = reeling || near[0],
            off = Math.atan2(-(e.x - p.x), -(e.z - p.z)) - p.yaw,
            yaw = turn(Math.atan2(Math.sin(off), Math.cos(off))), // (a command says how far to TURN in this tick, not where to look)
            pitch = turn(Math.atan2(e.y + ENEMIES[e.kind].height * 0.6 - p.y - 1.6, Math.max(0.6, d)) - p.pitch),
            want = reeling || player === 'shotgun' ? 'scattergun' : 'mallet',
            edge = d - (ENEMIES[e.kind].hitRadius ?? ENEMIES[e.kind].radius);
          let guard = false;
          if (player === 'block' || player === 'combo')
            for (const q of near) {
              const A = ENEMIES[q.e.kind].attack,
                left = A.duration * A.windup - q.e.attackT;
              if (q.e.attackT < 0) plan.delete(q.e.id);
              else if (!plan.has(q.e.id)) plan.set(q.e.id, (++blows * 7) % 10 < 6);
              if (q.e.attackT >= 0 && plan.get(q.e.id) && left > -0.03 && left < 0.17 && q.d < 3.5) guard = true;
            }
          cmd = { ...cmd, sprint: false, aim: guard, use: false, jump: false, weaponStep: 0, weaponLast: false, melee: false, yaw, pitch, fire: false };
          cmd.weapon = p.weapon === want || p.switchT > 0 || p.swingT >= 0 ? null : want === 'mallet' ? 5 : 1;
          cmd.move = [Math.floor(t / 40) % 2 ? 0.5 : -0.5, p.swingHit && p.swingT >= 0 ? -1 : edge > 1.5 ? 1 : edge < 0.8 ? -0.6 : 0];
          if (p.weapon === want && !guard && Math.abs(off - 2 * Math.PI * Math.round(off / (2 * Math.PI))) < 0.25)
            cmd.fire = want === 'scattergun' ? t % 8 < 4 : edge < S.reach - 0.1 && t % 4 < 2;
        } else if (p.weapon === 'mallet' && cmd.weapon == null && p.switchT <= 0) cmd.weapon = 1;
        step(w, cmd);
        for (const e of drainEvents(w)) {
          if (e.type === 'hurt') close.all += e.amount;
          if (e.type === 'hurt' && near.length) close.lost += e.amount;
          if (e.type === 'enemy_died' && near.length) close.kills++;
        }
        if (near.length) close.ticks++;
        p.hp = 100;
        p.armor = 0;
        p.ammo.shell = 40;
      }
      console.log(JSON.stringify({ id, ...close, parries: p.parries ?? 0 }));
    }
  }
} else {
  const runs = opt('runs', '9'),
    on = opt('on', 'easy'),
    ids = args.filter((a) => !a.startsWith('--')),
    list = ids.length ? ids : ['C1E1M05', 'C1E1M06'],
    parts = 3,
    rows = Object.fromEntries(PLAYERS.map((p) => [p, []]));
  await Promise.all(
    PLAYERS.flatMap((p) =>
      Array.from(
        { length: parts },
        (_, k) =>
          new Promise((ok) => {
            let out = '';
            const c = spawn(process.execPath, [import.meta.filename, 'one', p, on, runs, k, parts, args.includes('--old') ? 'old' : 'new', ...list], {
              stdio: ['ignore', 'pipe', 'inherit'],
            });
            c.stdout.on('data', (x) => (out += x));
            c.on('close', () => ok(rows[p].push(...out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))))); // prettier-ignore
          }),
      ),
    ),
  );
  for (const id of list)
    for (const p of PLAYERS) {
      const r = rows[p].filter((q) => q.id === id),
        sum = (k) => r.reduce((n, q) => n + q[k], 0),
        K = sum('kills') || 1;
      console.log(
        `${id} ${on} ${p.padEnd(7)} ${(sum('lost') / K).toFixed(1).padStart(5)} health a close kill   ${String(Math.round(sum('all') / r.length)).padStart(4)} a whole run   ${(sum('ticks') / 60 / K).toFixed(2)} s a kill   (${Math.round(K / r.length)} close kills a run, ${Math.round(sum('parries') / r.length)} parries)`,
      );
    }
}
