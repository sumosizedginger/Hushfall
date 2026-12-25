// A NET THAT HOLDS (Fishmarket Rows): a trawl net rolled on a boom overhead. Shot, by the roll or by its rope, it comes down and HOLDS whoever is under it for a few
// seconds; it hurts nobody. The question is what to do with the time: kill them, or be somewhere else. It holds the player too, for a moment.
// A map lists them under `market.nets`: { id, at: [x, y, z] (metres, the middle of the roll), half: [x, z] (what it covers), rope: [x, y, z] (where it is made fast) }.
// Plain data, made by the shot: w.market.nets = { id: { at: the tick it was cut, down?: the tick it lay, held?: [ids] } }. No RNG.
import { ENEMIES, TICK } from './defs.js';
import { emit } from './simcore.js';
import { floorAt } from './terrain.js';

export const NET = Object.freeze({
  g: 26, // (as fast as everything else that is shot down: falls.js)
  r: 0.42, // the roll, and how near a shot has to come to the rope
  rope: 0.3,
  hold: { easy: 5, normal: 5, hard: 4 }, // seconds it holds them,
  you: 1, // and you
  reach: 1.3, // metres of height above or below where it lies
});

/** which way the roll lies: along the longer side of what it covers */
export const alongX = (n) => n.half[0] >= n.half[1];
const off = (p, a, b) => {
  // metres from the point p to the line from a to b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]],
    t = Math.max(0, Math.min(1, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
  return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t);
};
/** the two ends of the roll */
export function rollOf(n) {
  const l = alongX(n) ? [n.half[0], 0, 0] : [0, 0, n.half[1]];
  return [-1, 1].map((s) => n.at.map((v, k) => v + s * l[k]));
}
/** the end the rope runs from: the nearer one */
export const ropeOf = (n) => {
  const far = (e) => Math.hypot(e[0] - n.rope[0], e[2] - n.rope[2]),
    [a, b] = rollOf(n);
  return [far(a) <= far(b) ? a : b, n.rope];
};
export const stateOf = (w, n) => w.market?.nets?.[n.id];

/** the net a point is inside of, still up */
export function netAt(w, x, y, z) {
  for (const n of w.map.market.nets ?? [])
    if (stateOf(w, n)?.at == null && (off([x, y, z], ...rollOf(n)) < NET.r || off([x, y, z], ...ropeOf(n)) < NET.rope)) return n;
  return null;
}
export function cutNet(w, n) {
  const all = ((w.market ??= {}).nets ??= {});
  if (all[n.id]) return;
  all[n.id] = { at: w.tick };
  emit(w, 'net_cut', { id: n.id, x: n.at[0], y: n.at[1], z: n.at[2] });
}
/** is somebody at (x, z) under it? `r` = the body's own radius */
export const under = (n, x, z, r = 0) => Math.abs(x - n.at[0]) < n.half[0] + r * 0.5 && Math.abs(z - n.at[2]) < n.half[1] + r * 0.5;

export function updateNets(w) {
  for (const n of w.map.market.nets ?? []) {
    const f = stateOf(w, n);
    if (!f || f.down != null) continue;
    const t = (w.tick - f.at) * TICK,
      y = floorAt(w, n.at[0], n.at[2]);
    if ((NET.g / 2) * t * t < n.at[1] - y - 0.3) continue;
    f.down = w.tick;
    f.held = [];
    for (const e of w.enemies) {
      if (e.state === 'dead' || ENEMIES[e.kind].node || !under(n, e.x, e.z, ENEMIES[e.kind].radius) || Math.abs((e.y ?? 0) - y) > NET.reach) continue;
      e.stunT = Math.max(e.stunT || 0, NET.hold[w.difficulty]);
      f.held.push(e.id);
    }
    const p = w.player,
      you = under(n, p.x, p.z) && Math.abs(p.y - y) < NET.reach;
    if (you) p.snare = w.time + NET.you;
    emit(w, 'net_land', { id: n.id, x: n.at[0], y, z: n.at[2], held: f.held.length, you });
  }
}
/** how many seconds it still holds the creature */
export const heldFor = (w, n, e) => {
  const f = stateOf(w, n);
  return f?.held?.includes(e.id) && e.state !== 'dead' ? Math.max(0, f.down * TICK + NET.hold[w.difficulty] - w.time) : 0;
};
