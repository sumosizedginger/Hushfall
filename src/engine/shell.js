// THE MENDER'S SHELLS (the owner, 2026-12-30, on level 7: "give a shield that takes 2 hits to kill what would normally kill in one or something, because as it is it
// didn't do shit"). Its healing could not be seen: whoever dies in one shot has nothing to mend. So an awake Mender puts a shell on those near it, one after the other, the
// nearest first. The first blow of the player that lands on a shell goes into the shell, all of it, however big (every pellet of one volley is one blow); a small one
// only wears it down. Fire, falling freight and the current go through. The Mender itself has none: kill it, and every shell it made breaks at once, and whoever was
// inside stands there stunned. Plain data on the creature, only once it has had one: `shell` (what it still holds), `shellBy` (whose), `shellOff` (the tick it broke),
// `shellAt` (when it may have another). On the Mender: `shellCd`. No RNG.
import { DIFFICULTY, ENEMIES } from './defs.js';
import { emit } from './simcore.js';

export const SHELL = Object.freeze({
  hp: 36, // before the difficulty: a flare breaks it, so does a shotgun; five or six rivets
  range: 11, // metres
  every: 0.55, // seconds from one to the next
  most: 6, // at a time, by one Mender
  again: 5, // seconds until a broken one is made new
  daze: 1.1, // seconds, for whoever loses it with the Mender
});

/** may this creature have one? */
const takes = (o) => {
  const d = ENEMIES[o.kind];
  return (
    o.state !== 'dead' &&
    o.state !== 'idle' &&
    o.state !== 'calm' &&
    o.state !== 'flee' &&
    !o.heavy &&
    !d.node &&
    !d.boss &&
    !d.spawner &&
    !d.peaceful &&
    !d.heal
  );
};
/** one tick of an awake Mender */
export function castShells(w, e, dt) {
  e.shellCd = Math.max(0, (e.shellCd ?? 0) - dt);
  if (e.shellCd > 0) return;
  let best = null,
    bd = Number(SHELL.range),
    n = 0;
  for (const o of w.enemies) {
    if (o.shell > 0 && o.shellBy === e.id && o.state !== 'dead') n++;
    if (o.shell > 0 || !takes(o) || w.time < (o.shellAt ?? 0)) continue;
    const d = Math.hypot(o.x - e.x, o.z - e.z);
    if (d < bd) [best, bd] = [o, d];
  }
  if (!best || n >= SHELL.most) return;
  e.shellCd = SHELL.every;
  Object.assign(best, { shell: SHELL.hp * DIFFICULTY[w.difficulty].enemyHp, shellBy: e.id });
  emit(w, 'shell_on', { id: best.id, by: e.id, x: best.x, z: best.z });
}
/** what is left of a blow once the shell has had it */
export function intoShell(w, e, dmg, opts) {
  if (e.shellOff === w.tick && opts.by) return 0; // (the rest of the volley that broke it)
  if (!(e.shell > 0) || !opts.by || !(dmg > 0)) return dmg;
  e.shell -= dmg;
  if (e.shell > 0) {
    emit(w, 'shell_hit', { id: e.id, x: e.x, z: e.z });
    return 0;
  }
  Object.assign(e, { shell: 0, shellOff: w.tick, shellAt: w.time + SHELL.again });
  emit(w, 'shell_break', { id: e.id, x: e.x, z: e.z });
  return 0;
}
/** did a shell take what hit this creature on this tick? (nobody bleeds through glass) */
export const shelled = (w, id) => {
  const e = w.enemies.find((o) => o.id === id);
  return !!e && (e.shell > 0 || e.shellOff === w.tick);
};
/** the Mender is dead: so are its shells */
export function dropShells(w, e) {
  if (!ENEMIES[e.kind].heal) return;
  let n = 0;
  for (const o of w.enemies) {
    if (!(o.shell > 0) || o.shellBy !== e.id) continue;
    Object.assign(o, { shell: 0, shellOff: w.tick, shellAt: w.time + SHELL.again });
    if (o.state !== 'dead') o.stunT = Math.max(o.stunT || 0, SHELL.daze);
    emit(w, 'shell_break', { id: o.id, x: o.x, z: o.z, all: true, first: n++ === 0 });
  }
}
