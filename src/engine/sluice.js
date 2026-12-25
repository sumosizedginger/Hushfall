// THE SLUICE (Fishmarket Rows): the great gutter ends at a gate with the sea behind it. Shoot the red weight and the sea comes down the gutter, all of it, and takes
// everybody who stands in it out into the harbour. Then the gate fills again for forty seconds (a striped board rises beside it: up means ready), so it is there
// once in a fight. The question: how many do you let in first?
// What it takes, the sea leaves in the drain at the mouth: an iron flap opens there while the water runs. It takes the player there too, alive, with a bruise.
// A map says where: `market.sluice`: { x: [from, to], z: [head, mouth], weight: [x, y, z], flap: [cx, cz] (a secret's panel), out: [x, z] } in metres.
// Plain data: w.market.sluice = { at: the tick it was opened, n: how many it has taken, you?: the tick it took the player }. The front is a pure function of it.
import { ENEMIES, TICK } from './defs.js';
import { emit } from './simcore.js';
import { floorAt } from './terrain.js';

export const SLUICE = Object.freeze({
  fill: 40, // seconds from one wave to the next
  start: 0.45, // the gate goes up before anything comes out
  speed: 11, // metres a second: nobody outruns it down the gutter
  ahead: 0.7, // metres before the crest that are already lost
  tail: 8, // and behind it: whoever steps in there is taken along as well
  after: 2.6, // seconds the flap stays open once the crest has passed it
  deep: 1, // metres over the bed of the gutter that it reaches
  r: 0.6, // the weight
  you: 20,
});
const opened = (w) => w.market?.sluice?.at ?? null;
/** 0..1: how full it is; 1 = the weight hangs ready */
export function fullK(w) {
  const at = opened(w);
  return at === null ? 1 : Math.min(1, ((w.tick - at) * TICK) / SLUICE.fill);
}
/** where the crest is (metres, along z), or null when no water runs */
export function frontOf(w, ahead = 0) {
  const at = opened(w),
    S = w.map.market.sluice;
  if (at === null || !S) return null;
  const t = (w.tick - at + ahead) * TICK - SLUICE.start,
    z = S.z[0] + SLUICE.speed * t;
  return t < 0 || z > S.z[1] + SLUICE.tail + SLUICE.speed * SLUICE.after ? null : z;
}
export function weightAt(w, x, y, z) {
  const S = w.map.market.sluice;
  return S && Math.hypot(x - S.weight[0], y - S.weight[1], z - S.weight[2]) < SLUICE.r ? S : null;
}
export function openSluice(w) {
  const S = w.map.market.sluice,
    [x, y, z] = S.weight;
  if (fullK(w) < 1) return emit(w, 'sluice_empty', { x, y, z });
  (w.market ??= {}).sluice = { at: w.tick, n: w.market?.sluice?.n ?? 0 };
  emit(w, 'sluice_open', { x, y, z });
}
/** does the water have hold of somebody at this place? */
const taken = (w, S, z0, o) =>
  o.x > S.x[0] &&
  o.x < S.x[1] &&
  o.z > S.z[0] - 0.5 &&
  o.z < z0 + SLUICE.ahead &&
  o.z > z0 - SLUICE.tail &&
  (o.y ?? 0) < floorAt(w, (S.x[0] + S.x[1]) / 2, o.z) + SLUICE.deep;

export function updateSluice(w, by) {
  const S = w.map.market.sluice,
    s = w.market?.sluice;
  if (!S || !s) return;
  const z0 = frontOf(w),
    door = w.doors.find((d) => d.cx === S.flap[0] && d.cz === S.flap[1]),
    C = w.map.cell,
    mouth = (S.flap[1] + 0.5) * C;
  if (w.tick === s.at + Math.round(SLUICE.fill / TICK)) emit(w, 'sluice_full', { x: S.weight[0], y: S.weight[1], z: S.weight[2] });
  if (door) {
    const runs = z0 !== null && z0 > mouth - 7 && z0 < mouth + SLUICE.speed * SLUICE.after,
      inIt = Math.abs(w.player.x - (door.cx + 0.5) * C) < C * 0.75 && Math.abs(w.player.z - mouth) < C * 0.75;
    if (runs && door.target !== 1) {
      door.target = 1;
      emit(w, 'flap', { x: (door.cx + 0.5) * C, z: mouth, open: true });
    } else if (!runs && door.target === 1 && !inIt && s.you == null) {
      door.target = 0;
      emit(w, 'flap', { x: (door.cx + 0.5) * C, z: mouth, open: false });
    }
  }
  if (z0 !== null)
    for (const e of w.enemies) {
      if (e.state === 'dead' || ENEMIES[e.kind].node || !taken(w, S, z0, e)) continue;
      if (!e.washed) {
        e.washed = true; // (the view tumbles it)
        emit(w, 'swept', { id: e.id, kind: e.kind, x: e.x, z: e.z });
      }
      e.stunT = Math.max(e.stunT || 0, 0.3);
      e.z += SLUICE.speed * TICK;
      if (e.z < S.z[1] - 0.6) continue;
      // out: and there it lies, with what it carried, where the sea leaves things
      e.x = S.out[0] + ((s.n % 3) - 1) * 0.7;
      e.z = S.out[1] + ((s.n % 2) - 0.5) * 0.9;
      s.n++;
      by.drown(e);
    }
  ride(w, S, s, z0, by);
}
/** the player in it: along with the crest, and at the mouth through the flap */
function ride(w, S, s, z0, by) {
  const p = w.player;
  if (s.you == null) {
    if (z0 === null || p.hp <= 0 || !taken(w, S, z0, p)) return;
    s.you = w.tick;
    emit(w, 'swept', { you: true, x: p.x, z: p.z });
    by.her(SLUICE.you, p.x, p.z - 1, 'hazard:sea');
    if (p.hp <= 0) return;
  }
  const mouth = (S.flap[1] + 0.5) * w.map.cell,
    step = SLUICE.speed * TICK;
  p.vx = p.vz = 0;
  if (p.z < mouth - 0.05) {
    p.z = Math.min(mouth, p.z + step);
    if (p.z > mouth - 5) p.x += (S.x[1] - 0.6 - p.x) * 0.12; // the bend: the water goes for the hole
  } else if (p.x < S.out[0] - 0.1) {
    p.z = mouth;
    p.x = Math.min(S.out[0], p.x + step * 0.8);
  } else {
    delete s.you;
    emit(w, 'washed_up', { x: p.x, z: p.z });
  }
  p.y = floorAt(w, p.x, p.z);
}
