// THE POD THAT CARRIES YOU (level 5; design/THE_TAKING.md, the step after the end of level 2). It hangs shut until its key is taken and nobody heavy is left to run at
// whoever stands under it. Then it opens, lit from inside. Stand right under it and it shivers for a second: step away and it lets you be, stay and it has you. The
// fight goes on meanwhile: the guns work, they shoot at you, you shoot down at them. One shot or blow straight up into its heart and you drop, where you are, and land
// on your feet as always. At the end of its line it lets go by itself. Once.
// A map says `lift: { at: [x, z], path: [[seconds, x, y, z], ...] (metres, the line itself), end: seconds, waits: '<key>', ribs?: [[seconds, x, y, z], ...] }`
// (`ribs`: where the ribs that hold the cable at that second of it grow out of the ground; drawn only, src/render/liftview.js).
// Plain data: w.lift = { open: tick, near: ticks under it, t: seconds on the line, cut: seconds }. No RNG.
import { TICK } from './defs.js';
import { emit } from './simcore.js';
import { lineAt } from './freight.js';
import { mapPods } from './pods.js';
import { floorAt } from './terrain.js';

export const LIFT = Object.freeze({
  r: 1.15, // metres from the middle of it: under it
  warn: 1.2, // seconds it shivers
  hook: 3.5, // metres from the line down to the feet
  heart: 1.6, // seconds of the ride before a shot upward counts,
  up: 0.8, // and how far up that is (radians)
  g: 14,
});
const riding = (w) => w.lift?.t !== undefined && w.lift.cut === undefined;
export const isRiding = riding;

/** nobody heavy is left on its floor, and none is still to come */
function quiet(w, y) {
  return (
    mapPods(w.map).every((q) => !q.sealed || Math.abs(q.floor - y) >= 2.5 || (w.pods?.[q.key]?.out ?? 0) >= q.n) &&
    !w.enemies.some((e) => e.heavy && e.state !== 'dead' && Math.abs(e.y - y) < 2.5)
  );
}
/** the player's own legs, while it has them */
export function heldBy(w, cmd) {
  return riding(w) ? { ...cmd, move: [0, 0], sprint: false, crouch: false, crouchEdge: false, jump: false, use: false } : cmd;
}
/** after the player has moved: does it open, does it take them, and where are they now */
export function carry(w) {
  const L = w.map.lift,
    p = w.player,
    y = floorAt(w, L.at[0], L.at[1]);
  if (!w.lift) {
    if (w.tick % 6 || !p.keys.includes(L.waits) || !quiet(w, y)) return;
    w.lift = { open: w.tick, near: 0 };
    emit(w, 'lift_open', { x: L.at[0], y: y + LIFT.hook, z: L.at[1] });
  }
  const s = w.lift;
  if (s.t === undefined) {
    const under = p.hp > 0 && Math.abs(p.y - y) < 0.6 && Math.hypot(p.x - L.at[0], p.z - L.at[1]) < LIFT.r;
    if (under && !s.near) emit(w, 'lift_shiver', { x: L.at[0], y: y + LIFT.hook, z: L.at[1] });
    s.near = under ? s.near + 1 : 0;
    if (s.near * TICK < LIFT.warn) return;
    s.t = 0;
    for (const k of ['air', 'slide']) if (p[k]) p[k] = null;
    emit(w, 'lift_up', { x: p.x, y: p.y, z: p.z });
  }
  if (s.cut !== undefined) return;
  s.t += TICK;
  const at = lineAt(L.path, s.t),
    k = Math.min(1, s.t / 0.5);
  Object.assign(p, { x: p.x + (at.x - p.x) * k, z: p.z + (at.z - p.z) * k, vx: 0, vz: 0, duck: 0 });
  p.y = Math.max(floorAt(w, p.x, p.z), y + (at.y - LIFT.hook - y) * k);
  if (s.t >= L.end || p.hp <= 0) drop(w, false);
}
function drop(w, shot) {
  const p = w.player;
  w.lift.cut = w.lift.t;
  p.air = { vy: 0, g: LIFT.g, bx: 0, bz: 0, sx: 0, sz: 0, t: 0, low: -1 };
  emit(w, 'lift_cut', { x: p.x, y: p.y + LIFT.hook, z: p.z, ...(shot ? { shot: true } : {}) });
}
/** after the guns: did that go up into its heart? `was` = { shots, struck } from before them */
export const beforeGuns = (w) => ({ shots: w.stats.shots, struck: !!w.player.swingHit });
export function heartShot(w, cmd, was) {
  const p = w.player;
  if (!riding(w) || w.lift.t < LIFT.heart || p.pitch < LIFT.up) return;
  if (w.stats.shots > was.shots || (p.swingHit && !was.struck) || (cmd.fire && p.saw?.spin >= 1)) drop(w, true);
}

/** what is wrong with a map's `lift`; `solid(cx, cz)` = nobody can land there */
export function liftRules(src) {
  const L = src.lift;
  if (L === undefined) return [];
  const num = Number.isFinite,
    bad = [];
  if (
    !L ||
    !Array.isArray(L.at) ||
    !L.at.every(num) ||
    !Array.isArray(L.path) ||
    L.path.length < 3 ||
    !L.path.every((q) => q.length === 4 && q.every(num)) ||
    !num(L.end)
  )
    return ['lift: { at: [x, z], path: [[seconds, x, y, z], ...], end, waits }, in metres'];
  if (L.path.some((q, i) => i && q[0] <= L.path[i - 1][0])) bad.push('lift.path: in the order of its seconds');
  if (!(L.ribs ?? []).every((q) => q.length === 4 && q.every(num))) bad.push('lift.ribs: [[seconds, x, y, z], ...]');
  if (!(src.entities ?? []).some((e) => e.type === 'pickup' && e.kind === 'key_' + L.waits))
    bad.push(`lift: it waits for the ${L.waits} key, and there is none`);
  return bad;
}
/** the places along its line where whoever lets go would come down on something that is no floor: [] or [[seconds, cx, cz], ...] */
export function badLandings(map) {
  const out = [],
    r = 0.45;
  for (let t = 0; t <= map.lift.end; t += 0.1) {
    const p = lineAt(map.lift.path, t),
      cells = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => [Math.floor((p.x + dx) / map.cell), Math.floor((p.z + dz) / map.cell)]); // prettier-ignore
    const bad = cells.find(([cx, cz]) => !['floor', 'outdoor'].includes(map.kind(cx, cz)));
    if (bad) out.push([Math.round(t * 10) / 10, ...bad]);
  }
  return out;
}
/** what a trigger may ask of it (`when: 'lift:open' | 'lift:up' | 'lift:down'`) */
export const LIFT_WHEN = { open: (s) => !!s, up: (s) => s?.t !== undefined, down: (s) => s?.cut !== undefined };
/** a saved ride the map could have made */
export function liftErrors(map, s, tick) {
  if (s === undefined) return [];
  const sec = (t) => t === undefined || (Number.isFinite(t) && t >= 0 && t <= (map.lift?.end ?? 0) + 1);
  const ok = !!map.lift && s && typeof s === 'object' && Number.isInteger(s.open) && s.open >= 0 && s.open <= tick && Number.isInteger(s.near) && s.near >= 0;
  return ok && sec(s.t) && sec(s.cut) && !(s.cut !== undefined && s.t === undefined) ? [] : ['an impossible ride'];
}
