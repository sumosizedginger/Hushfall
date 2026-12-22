// Is a landmark (src/engine/bells.js) a fair shot? Fires every early gun at it from open cells of the map with human-sized aim error, in the real
// simulation. usage: node tools/dev/bell-shot.mjs [mapId] [--at=cx,cz --y=19 --r=2.9] (the overrides try a place without editing the map)
import fs from 'node:fs';
import { MapData } from '../../src/engine/mapformat.js';
import { createWorld, step, drainEvents } from '../../src/engine/world.js';

const arg = (k) => process.argv.find((a) => a.startsWith('--' + k + '='))?.split('=')[1];
const id = process.argv[2]?.startsWith('--') ? 'C1E1M01' : (process.argv[2] ?? 'C1E1M01');
const src = JSON.parse(fs.readFileSync(new URL('../../maps/' + id + '.json', import.meta.url), 'utf8'));
const t0 = src.targets?.[0] ?? { id: 'bell', hits: 4 };
src.targets = [{ ...t0, at: arg('at')?.split(',').map(Number) ?? t0.at, y: Number(arg('y') ?? t0.y), r: Number(arg('r') ?? t0.r) }];
src.entities = src.entities.filter((e) => e.type !== 'enemy');
src.triggers = [];
const map = new MapData(src),
  T = map.targets[0];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const idle = { move: [0, 0], yaw: 0, pitch: 0, fire: false, aim: true, sprint: false, use: false, weapon: null, weaponStep: 0, map: false };
for (const gun of ['flare', 'scattergun']) {
  for (const [name, err] of [
    ['steady aim (1 deg off)', 0.0175],
    ['shaky aim (2.5 deg off)', 0.044],
  ]) {
    const rows = [];
    let hits = 0,
      n = 0;
    for (let cz = 10; cz <= 24; cz += 2) {
      let row = '';
      for (let cx = 16; cx <= 32; cx += 2) {
        if (map.kind(cx, cz) !== 'outdoor') {
          row += ' .';
          continue;
        }
        let h = 0;
        for (let k = 0; k < 6; k++) {
          const w = createWorld(map, { seed: 1 + k, carry: { hp: 100, weapons: ['flare', 'scattergun'], ammo: { flare: 9, shell: 9 } } }),
            p = w.player;
          p.x = (cx + 0.5) * map.cell;
          p.z = (cz + 0.5) * map.cell;
          p.weapon = gun;
          p.ads = 1;
          const dx = T.x - p.x,
            dz = T.z - p.z,
            d = Math.hypot(dx, dz),
            dy = T.y - 1.6 - (p.y ?? 0);
          p.yaw = Math.atan2(-dx, -dz) + rnd() * err;
          p.pitch = Math.atan2(dy, d) + rnd() * err;
          let hit = false;
          for (let i = 0; i < 300 && !hit; i++) {
            step(w, { ...idle, fire: i === 1 });
            hit = drainEvents(w).some((e) => e.type.startsWith('bell_'));
          }
          h += hit;
        }
        hits += h;
        n += 6;
        row += ' ' + h;
      }
      rows.push(row);
    }
    console.log(`${gun}, ${name}: ${Math.round((100 * hits) / n)}% of shots hit\n${rows.join('\n')}`);
  }
}
const mid = Math.hypot(T.x - 49, T.z - 35);
console.log(
  `from mid-yard: ${mid.toFixed(0)} m away, ${((Math.atan2(T.y - 1.6, mid) * 180) / Math.PI).toFixed(0)} degrees up, ${((2 * Math.atan(T.r / Math.hypot(mid, T.y)) * 180) / Math.PI).toFixed(1)} degrees wide`,
);
