// A FORK RINGS (carved out of weapons.js, 2026-12-30): it takes no harm, and every boss that listens (def.listen, the Sub-Cantor) stops to hear it. A fork that has just
// rung rests a while.
import { ENEMIES } from './defs.js';
import { emit } from './simcore.js';

export function ringFork(w, e, dmg, opts) {
  if (dmg > 0 && !opts.burn && w.time >= (e.forkAt ?? 0)) {
    let rest = 0;
    for (const c of w.enemies)
      if (ENEMIES[c.kind].listen && c.state !== 'dead') {
        c.listenUntil = w.time + ENEMIES[c.kind].listen.t;
        c.pulseT = -1;
        rest = Math.max(rest, ENEMIES[c.kind].listen.rest);
      }
    e.forkAt = w.time + rest;
    emit(w, 'fork_struck', { id: e.id, x: e.x, z: e.z });
  }
  e.flash = 1;
}
