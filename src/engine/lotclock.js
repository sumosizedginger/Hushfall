// THE CLOCK THAT SELLS (Fishmarket Rows). Fish go by a falling clock: the hand drops until somebody shouts. Here it drops for the ten seconds between two tolls of
// the bell (podbell.js), so the moment the pods glow and the next one opens has a face, and you can see it coming. One great dial on the front of the hall, its twin inside.
//   THE LITTLE BELL under the twin: shot, the hand falls to nothing NOW: the bell tolls, the pods glow, the nearest opens. Then it is wound for nine seconds.
//   ITS TWO CHAINS: shoot both and a tonne of brass comes down, once. After that nobody tells you the time.
//   Each chain goes over a wheel in the roof and is TIED OFF at eye height at the corner of a pillar (`ties`): stand behind one, and the Marksman cuts it for you.
//   THE DOOR THAT SAYS SOLD has a lock, and it opens when the hand falls, not before: with its key in your hand you last until then, or ring the little bell
//   and are sold at once, or bring the clock down, which jerks it open.
// A map says where: `market.lot`: { dial: [x, y, z], r, hall: [x, y, z], hr, roof, chains: [z, z], ties?: [[x, z], [x, z]], bell: [x, y, z], door: [cx, cz] } in metres; dials face west.
// Plain data: w.market.lot = { struck: seconds, cut: [chains], at?, down? (ticks), stop?: where the hand was, from?: tolls when the key was taken, sold? }. No RNG.
import { TICK } from './defs.js';
import { emit } from './simcore.js';
import { floorAt } from './terrain.js';
import { LAW } from './podbell.js';

export const LOT = Object.freeze({
  g: 26,
  rest: 9, // seconds it is wound after the little bell
  bell: 0.55, // how near a shot has to come,
  chain: 0.34,
  tie: 0.3, // and to a rope at its pillar
  thick: 0.45,
  foot: 0.9,
  hit: 2.5,
  dmg: 320,
  you: 45,
});
const state = (w) => ((w.market ??= {}).lot ??= { struck: -99, cut: [] });
export const lotOf = (w) => w.market?.lot;
/** 1..0: how much of the hand's fall is left. `toll` = seconds from one toll to the next (podbell.js LAW.toll) */
export function handK(w, toll, ahead = 0) {
  return w.bell ? Math.max(0, Math.min(1, 1 - (w.time + ahead - w.bell.last) / toll)) : 1;
}
/** what a point touches: { gear: 'lot', part: 'bell' | 'chain' | 'dial', c } or null. Always the same object for the same thing */
const PART = { bell: { gear: 'lot', part: 'bell' }, dial: { gear: 'lot', part: 'dial' }, chain: [0, 1].map((c) => ({ gear: 'lot', part: 'chain', c })) };
export function lotAt(w, x, y, z) {
  const Q = w.map.market.lot;
  if (!Q || lotOf(w)?.at != null) return null;
  const cut = lotOf(w)?.cut ?? [];
  for (const [c, t] of (Q.ties ?? []).entries())
    if (Math.hypot(x - t[0], z - t[1]) < LOT.tie && !cut.includes(c) && y < Q.roof && y > floorAt(w, ...t) + 0.7) return PART.chain[c];
  if (Math.abs(x - Q.hall[0]) > 2) return null;
  if (Math.hypot(x - Q.bell[0], y - Q.bell[1], z - Q.bell[2]) < LOT.bell) return PART.bell;
  for (const [c, off] of Q.chains.entries())
    if (!cut.includes(c) && y > Q.hall[1] + Q.hr * 0.6 && y < Q.roof && Math.hypot(x - Q.hall[0], z - Q.hall[2] - off) < LOT.chain) return PART.chain[c];
  return Math.abs(x - Q.hall[0]) < LOT.thick && Math.hypot(y - Q.hall[1], z - Q.hall[2]) < Q.hr * 1.1 ? PART.dial : null;
}
/** `toll()` = make the bell toll now */
export function hurtLot(w, h, toll) {
  const Q = w.map.market.lot,
    s = state(w),
    [x, y, z] = h.part === 'bell' ? Q.bell : Q.hall;
  if (s.at != null) return;
  if (h.part === 'bell') {
    if (w.time - s.struck < LOT.rest) return emit(w, 'lot_dull', { x, y, z });
    s.struck = w.time;
    emit(w, 'lot_bell', { x, y, z });
    toll();
  } else if (h.part === 'dial') emit(w, 'lot_clank', { x, y, z });
  else {
    if (s.cut.includes(h.c)) return;
    s.cut.push(h.c);
    emit(w, 'lot_chain', { c: h.c, left: Q.chains.length - s.cut.length, x, y: Q.roof - 0.6, z: z + Q.chains[h.c] });
    if (s.cut.length < Q.chains.length) return;
    s.at = w.tick;
    s.stop = handK(w, LAW.toll); // both its faces tell the moment it was shot, for good
    emit(w, 'lot_cut', { x, y, z });
  }
}
/** `by` = what a thing from above does to the world (market.js); `tolls` = how many times the bell has tolled */
export function updateLot(w, by, tolls) {
  const Q = w.map.market.lot,
    s = lotOf(w);
  if (!Q) return;
  if (s?.at != null && s.down == null) {
    const [x, y, z] = Q.hall,
      t = (w.tick - s.at) * TICK,
      floor = floorAt(w, x, z);
    if ((LOT.g / 2) * t * t >= y - Q.hr * LOT.foot - floor) {
      s.down = w.tick;
      emit(w, 'lot_land', { x, y: floor, z });
      by.crush({ x, z, y: floor }, LOT.hit, LOT.dmg, LOT.you, 'clock', null, true);
    }
  }
  const door = w.doors.find((d) => d.cx === Q.door[0] && d.cz === Q.door[1]);
  if (!door || !w.player.keys.includes(door.key)) return;
  const q = state(w);
  q.from ??= tolls;
  if (q.sold || (tolls <= q.from && q.down == null)) return;
  q.sold = true;
  door.target = 1;
  door.hold = 0;
  const C = w.map.cell;
  emit(w, 'lot_sold', { x: (door.cx + 0.5) * C, z: (door.cz + 0.5) * C });
}
/** the door that says SOLD, before the hand has fallen: a Use does not open it */
export const notYet = (w, d) => {
  const Q = w.map.market?.lot;
  return !!Q && d.cx === Q.door[0] && d.cz === Q.door[1] && !lotOf(w)?.sold;
};
