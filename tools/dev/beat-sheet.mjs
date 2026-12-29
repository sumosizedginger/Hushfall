// WHEN DOES ANYTHING HAPPEN: a robot walks a route and this writes down kills, prizes, the bell and the sea second by second, then the longest stretches in which
// nobody dies and nobody is near. (The owner's second play of level 6, 2026-12-29: 145 of 363 seconds without a kill, and no test had said a word.)
//   node tools/dev/beat-sheet.mjs C1E1M06 [easy|normal|hard] [seed] [route name] [--all]        --all = every event, else only the summary
import { loadMapFile, loadRouteFile, runRoute } from '../../src/engine/harness.js';

const NOTED = new Set(['weapon_pickup', 'tide_turn', 'tide_horn', 'switch', 'room_charge', 'swept', 'motor_blow', 'stack_fall', 'hung_fall', 'exit', 'complete', 'bell_toll']); // prettier-ignore
/** { result, seconds, beats: [[s, what]], quiet: [[from, to, cell from, cell to]] } : `quiet` = no kill and no living, woken creature within 25 m */
export function beatSheet(id, difficulty = 'easy', seed = 1, name = 'main', map = loadMapFile(`maps/${id}.json`)) {
  const beats = [],
    quiet = [];
  let kills = 0,
    last = 0,
    from = null;
  const cell = (p) => `${Math.floor(p.x / map.cell)},${Math.floor(p.z / map.cell)}`,
    seen = new Set();
  const r = runRoute(map, loadRouteFile(`routes/${id}.${name}.route.json`), {
    seed,
    difficulty,
    onTick: (w) => {
      const s = w.tick / 60,
        p = w.player;
      for (const e of w.events ?? []) {
        if ((e.tick ?? w.tick) !== w.tick) continue;
        if (NOTED.has(e.type) || (e.type === 'pickup' && /^(key|armor|ld|mod)/.test(e.kind)))
          beats.push([s, `${e.type} ${e.kind ?? e.id ?? ''}${e.you ? 'YOU' : ''} @${cell(p)}`]);
      }
      for (const e of w.enemies)
        if (e.state === 'dead' && !seen.has(e.id)) {
          seen.add(e.id);
          beats.push([s, `kill ${e.kind}${e.gulp ? ' (the sea)' : ''} @${cell(p)}`]);
        }
      const busy = w.stats.kills !== kills || w.enemies.some((e) => e.state !== 'dead' && e.state !== 'idle' && Math.hypot(e.x - p.x, e.z - p.z) < 25);
      kills = w.stats.kills;
      if (busy) {
        if (from && s - from[0] > 4) quiet.push([from[0], s, from[1], cell(p)]);
        from = null;
      } else from ??= [s, cell(p)];
      last = s;
    },
  });
  if (from && last - from[0] > 4) quiet.push([from[0], last, from[1], cell(r.world.player)]);
  return { result: r.result, seconds: last, beats, quiet, kills: r.world.stats.kills, hp: r.world.player.hp };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/dev/beat-sheet.mjs')) {
  const a = process.argv.slice(2).filter((v) => !v.startsWith('--')),
    q = beatSheet(a[0], a[1], +(a[2] ?? 1), a[3]);
  if (process.argv.includes('--all')) for (const [s, what] of q.beats) console.log(s.toFixed(1).padStart(6), what);
  console.log(`${a[0]}: ${q.result} in ${q.seconds.toFixed(0)} s, ${q.kills} killed, health ${q.hp | 0}`);
  for (const [f, t, c, d] of q.quiet) console.log(`  quiet ${(t - f).toFixed(0).padStart(3)} s  from ${f.toFixed(0)} (${c}) to ${t.toFixed(0)} (${d})`);
}
