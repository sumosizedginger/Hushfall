// EVERY TOLL OF THE BELL, AND WHAT IT OPENED (the owner, 2026-12-28: "I felt like there were times it was going off and pods were not opening"). The dodging robot of
// pod-balance.mjs plays the level, and every toll is written down: how many pods shook,
// whether one of them could be seen, and when none did, why.   node tools/dev/bell-audit.mjs [--runs=6] [--on=easy] [--list] [C1E1M01 C1E1M02]
import path from 'node:path';
import { loadMapFile, loadRouteFile, runRoute } from '../../src/engine/harness.js';
import { createWorld } from '../../src/engine/world.js';
import { isShut, LAW, litK, nearPods, roomPods, podsOf, shootPod } from '../../src/engine/podbell.js';
import { hasLOS } from '../../src/engine/simcore.js';

const ROOT = path.resolve(import.meta.dirname, '../..'),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  ids = args.filter((a) => !a.startsWith('--')),
  on = opt('on', 'easy');
for (const id of ids.length ? ids : ['C1E1M01', 'C1E1M02']) {
  const map = loadMapFile(path.join(ROOT, 'maps', id + '.json')),
    route = loadRouteFile(path.join(ROOT, 'routes', id + '.main.route.json')),
    why = {},
    sees = { tolls: 0, opened: 0, inSight: 0, none: 0, left: 0 };
  for (let seed = 1; seed <= Number(opt('runs', '6')); seed++) {
    const w = createWorld(map, { seed, difficulty: on }),
      since = {};
    let seen = 0;
    const see = (q) => Math.hypot(q.x - w.player.x, q.z - w.player.z) < 32 && hasLOS(w, w.player.x, w.player.z, q.x, q.z);
    runRoute(map, route, {
      world: w,
      seed,
      difficulty: on,
      weave: 2,
      onTick: (_, n) => {
        const tolls = w.bell?.tolls ?? 0;
        if (tolls > seen && !w.freight && !w.ride) {
          seen = tolls;
          const woken = podsOf(w).filter((q) => w.pods?.[q.key]?.lit && w.pods[q.key].open === null && w.pods[q.key].stir >= w.time - 0.05),
            shut = podsOf(w).filter((q) => isShut(w, q)),
            show = shut.filter((q) => !w.pods?.[q.key] && !q.waits && see(q)),
            around = w.enemies.filter((q) => q.state !== 'dead' && q.state !== 'idle').length;
          sees.tolls++;
          if (woken.length) sees.opened++;
          if (woken.some(see)) sees.inSight++;
          let r = null;
          if (!woken.length) {
            sees.none++;
            if (show.length) sees.left++;
            r = !shut.length ? 'no pod left on the level' : roomPods(w, LAW.reach).length ? 'A BUG: one is near enough, in this room' : nearPods(w, LAW.reach).length ? 'the near ones are in another room' : shut.every((q) => q.waits) ? 'all that is left waits for a key' : nearPods(w).length ? 'the nearest is over 44 m on foot' : 'the rest are behind a shut door'; // prettier-ignore
            why[r] = (why[r] ?? 0) + 1;
          }
          if (args.includes('--list') && (seed === 1 || (!woken.length && show.length)))
            console.log(`${w.time.toFixed(0).padStart(4)} s  at ${Math.floor(w.player.x / 2)},${Math.floor(w.player.z / 2)}  woke ${woken.length} (${woken.filter(see).length} in sight)  shut and in sight, left alone: ${show.length} (${show.filter((q) => q.waits).length} wait for a key)  awake ${around}  ${r ?? ''}${woken.length ? '' : ' ' + show.map((q) => q.key + (q.waits ? ':' + q.waits : '')).join(' ')}`); // prettier-ignore
        }
        if (n % 6) return;
        const p = w.player;
        for (const q of podsOf(w)) {
          if (!isShut(w, q)) continue;
          const [dx, dz] = [q.x - p.x, q.z - p.z],
            d = Math.hypot(dx, dz);
          if (d > 15 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d < 0.7 || !hasLOS(w, p.x, p.z, q.x, q.z)) continue;
          if ((since[q.key] ??= n) > n - 24 || !(litK(w, q) > 0)) continue;
          return shootPod(w, q);
        }
      },
    });
  }
  console.log(
    `${id} on ${on}: ${sees.tolls} tolls, ${sees.opened} woke a pod (${sees.inSight} of them in sight), ${sees.none} woke none; at ${sees.left} of those a shut pod that waits for no key hung in plain sight, dark and too far to walk`,
  );
  console.log('   why none:', JSON.stringify(why));
}
