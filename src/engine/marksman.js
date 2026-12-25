// THE MARKSMAN (R8 of the Director's Plan; design/ENEMY_ROSTER.md section 1): a Songkeeper with a reed-rifle. A hitscan shot at long range after a
// TELL you can see: a line of light from the reed to where you stood. The line follows you for `track` s, then
// FREEZES for `lock` s, then the shot goes down the frozen line: it hits only if you are still within `width` m of it and nothing solid is between.
// So a player who moves after the line freezes is not hit (the enemy design rule: every ranged attack can be dodged by
// moving and hits a stationary target), and cover blocks it. It keeps its distance (`keep`), walks back from you, and fights with its hands only if
// it is cornered. Pure: the world's own functions come in through `ctx`. Lazy fields on the creature: `snipeT` (-1 none, else seconds into a shot),
// `snipeCd`, `snipeAim` ([x, y, z]: where the line points), `snipeLost`.
import { runAway } from './reposition.js';
import { duckAim } from './defs.js';
import { hasLOS } from './simcore.js';
import { sideState, sport, trolleyAt } from './fishrail.js';
import * as DM from './dmath.js'; // the same bits on every engine (sin, cos, atan2, acos, exp)

const muzzleOf = (e, S) => [e.x + DM.sin(e.yaw) * 0.5, e.y + (S.muzzleY ?? 1.7), e.z + DM.cos(e.yaw) * 0.5];
/** his bullet does to things what the player's does: enough to crack a stack of ice, and two go through it */
export const HARM = 24;
/**
 * job 'sport' (Fishmarket Rows): he is bored. Until he notices somebody he shoots at the sides of fish as they go by, line, freeze, bang, and the fish stops it.
 * That is the whole lesson about him, and he gives it himself. `e.sport` = the trolley he is aiming at
 */
export function sportStep({ w, e, def, dt, emit, bulletStop }) {
  const S = def.snipe;
  e.snipeCd = Math.max(0, (e.snipeCd ?? 1.2) - dt);
  if (e.sport === undefined) {
    const t = e.snipeCd <= 0 && w.tick % 10 === 0 ? sport(w, e.x, e.z, S.min * 0.6, S.max, (x, z) => hasLOS(w, e.x, e.z, x, z)) : null;
    if (!t) return;
    e.sport = t.i;
    e.snipeT = 0;
    e.snipeAim = [t.x, t.y, t.z];
    emit(w, 'snipe_tell', { id: e.id, kind: e.kind, x: e.x, z: e.z, sport: true });
  }
  const R = w.map.market.rail,
    at = trolleyAt(R, e.sport, w.time),
    was = e.snipeAim;
  if (sideState(w, e.sport, at.lap)?.at != null) return forgetSport(e); // (somebody cut it down while he was aiming)
  e.snipeT += dt;
  if (e.snipeT < S.track) {
    e.snipeAim = [at.x, was[1], R.z];
    e.yaw = DM.atan2(at.x - e.x, R.z - e.z);
  }
  if (e.snipeT < S.track + S.lock) return;
  const o = muzzleOf(e, S),
    d = was.map((v, k) => v - o[k]),
    l = Math.hypot(...d) || 1,
    far = d.map((v, k) => o[k] + (v / l) * S.max * 1.3),
    met = bulletStop(w, ...o, ...far, HARM),
    end = met ? [met.x, met.y, met.z] : far;
  emit(w, 'snipe_shot', { id: e.id, kind: e.kind, x: e.x, z: e.z, x0: o[0], y0: o[1], z0: o[2], x1: end[0], y1: end[1], z1: end[2], hit: false, sport: true });
  met?.harm();
  forgetSport(e);
  e.snipeCd = S.cooldown * 1.2;
}
function forgetSport(e) {
  delete e.sport;
  e.snipeT = -1;
  e.snipeAim = null;
}

export function snipeStep(ctx) {
  const { w, e, def, diff, dt, sees, dist, emit, hurt, rayClear } = ctx,
    S = def.snipe,
    p = w.player;
  if (e.sport !== undefined) forgetSport(e); // (woken in the middle of a shot at a fish)
  e.snipeCd = Math.max(0, (e.snipeCd ?? 1.2) - dt);
  const muzzle = () => muzzleOf(e, S);
  if ((e.snipeT ?? -1) >= 0) {
    e.snipeT += dt;
    e.walk = Math.max(0, e.walk - dt * 6);
    e.snipeRun = false;
    if (!sees) {
      e.snipeLost = (e.snipeLost ?? 0) + dt;
      if (e.snipeLost > 0.5) {
        e.snipeT = -1;
        e.snipeAim = null;
        e.snipeCd = 1;
        return true;
      }
    } else e.snipeLost = 0;
    if (e.snipeT < S.track && sees) e.snipeAim = [p.x, p.y + S.aimHeight - duckAim(p), p.z]; // the line follows you...
    if (e.snipeT >= S.track + S.lock) {
      // ...and then it goes down the line it froze on
      const o = muzzle(),
        a = e.snipeAim ?? [p.x, p.y + S.aimHeight - duckAim(p), p.z];
      let dx = a[0] - o[0],
        dy = a[1] - o[1],
        dz = a[2] - o[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;
      const reach = S.max * 1.3,
        c = [p.x, p.y + 0.9, p.z],
        t = Math.min(reach, Math.max(0, (c[0] - o[0]) * dx + (c[1] - o[1]) * dy + (c[2] - o[2]) * dz)),
        px = o[0] + dx * t,
        py = o[1] + dy * t,
        pz = o[2] + dz * t;
      const miss = Math.hypot(c[0] - px, c[1] - py, c[2] - pz),
        clear = miss < S.width && rayClear(w, o[0], o[1], o[2], px, py, pz),
        // on a map where things break his bullet stops at the first thing in its way, and does it harm (weapons.js bulletStop)
        far = [o[0] + dx * reach, o[1] + dy * reach, o[2] + dz * reach],
        met = ctx.bulletStop?.(w, ...o, ...(clear ? [px, py, pz] : far), HARM) ?? null,
        hit = clear && !met;
      const end = hit
        ? [px, py, pz]
        : met
          ? [met.x, met.y, met.z]
          : [o[0] + dx * Math.min(reach, Math.max(t, 6)), o[1] + dy * Math.min(reach, Math.max(t, 6)), o[2] + dz * Math.min(reach, Math.max(t, 6))];
      if (hit) hurt(Math.round(S.damage * diff.enemyDamage));
      emit(w, 'snipe_shot', { id: e.id, kind: e.kind, x: e.x, z: e.z, x0: o[0], y0: o[1], z0: o[2], x1: end[0], y1: end[1], z1: end[2], hit });
      met?.harm();
      e.snipeT = -1;
      e.snipeAim = null;
      e.snipeCd = S.cooldown * diff.reaction;
    }
    return true;
  }
  const begin = () => {
    e.snipeT = 0;
    e.snipeLost = 0;
    e.snipeAim = [p.x, p.y + S.aimHeight - duckAim(p), p.z];
    emit(w, 'snipe_tell', { id: e.id, kind: e.kind, x: e.x, z: e.z });
    return true;
  };
  if (sees && e.snipeCd <= 0 && dist >= S.min && dist <= S.max) return begin();
  // too close: it turns and RUNS to open the range; walled in, it fights with its hands: the caller falls through
  if (runAway(ctx, S.keep, 2.5, 4)) return true;
  if (sees && dist < S.keep) {
    // walled in, or catching its breath after a run that got nowhere: it stands its ground and a point-blank shot is allowed; in reach of its hands
    // it fights with them
    if (e.snipeCd <= 0 && dist >= 3) return begin();
    if (dist <= def.attack.range + 0.3) return false;
    e.walk = Math.max(0, e.walk - dt * 4);
    return true;
  }
  if (sees && dist <= S.max * 0.85 && dist >= S.keep) {
    e.walk = Math.max(0, e.walk - dt * 4);
    return true;
  } // at its range: it stands and waits for the shot
  return false; // too far, or out of sight: the ordinary chase
}
