// A WALL WITH A ROOM BEHIND IT COMES DOWN. A secret that says `open: 'shoot'` is a cracked wall: a pellet, a bolt, a fist or a blast is enough. One that says `by`
// as well has no crack, and guns only knock on it: the one thing it names brings it down, and the level shows that thing standing or hanging ready beside it
// (2026-12-25: show the prize, hide the way in).
//   by: 'load'   what falls from a crane (falls.js), when it lands beside the wall
//   by: 'casks'  a row of casks that rolls into it (topple.js)
//   by: 'fire'   whatever burns on the ground or bursts burning at its foot: a flare, a lamp that is shot down (weapons.js ignite): its seams are wax
// A shut panel may answer the hand that tries it: `says`, one line (2026-12-26: three doors in four get an E first, and silence reads as scenery).
import { doorAtCell, emit } from './simcore.js';

export const BY = Object.freeze(['load', 'casks', 'fire']);
const REACH = 2.6; // metres from where the thing lands to the middle of the wall

function open(w, d) {
  const c = w.map.cell;
  d.target = 1;
  d.hold = 0;
  emit(w, 'door_open', { cx: d.cx, cz: d.cz, secret: true, cracked: true, x: (d.cx + 0.5) * c, z: (d.cz + 0.5) * c, ...(d.by ? { by: d.by } : {}) });
}
const waits = (d) => d.hidden === 'shoot' && d.target === 0;
const apart = (w, d, x, z) => Math.hypot((d.cx + 0.5) * w.map.cell - x, (d.cz + 0.5) * w.map.cell - z);

const OPENS = { shoot: { hidden: 'shoot' }, switch: { remote: true }, sea: { remote: true, sea: true } };
/** the doors of a level's secrets, shut: a cracked wall is a wall to Use, a panel a switch opens says "opened elsewhere". A secret that is only a place has none */
export const panelsOf = (map) =>
  map.secrets
    .filter((s) => s.panel)
    .map((s) => ({
      cx: s.panel[0],
      cz: s.panel[1],
      key: null,
      open: 0,
      target: 0,
      hold: 0,
      secret: true,
      secretId: s.id,
      ...OPENS[s.open],
      ...(s.by ? { by: s.by } : {}),
      ...(s.says ? { says: s.says } : {}),
    }));

/** a shot or a fist met the wall of this cell */
export function crackCell(w, cx, cz) {
  const d = doorAtCell(w, cx, cz);
  if (d && waits(d) && !d.by) open(w, d);
}
/** a blast of radius `r` */
export function blastCracks(w, x, z, r) {
  for (const d of w.doors) if (waits(d) && !d.by && apart(w, d, x, z) < r + w.map.cell * 0.5) open(w, d);
}
/** a heavy thing (`by`) came to rest at (x, z) */
export function breakBy(w, by, x, z) {
  if (w.map.hasCracks) for (const d of w.doors) if (waits(d) && d.by === by && apart(w, d, x, z) < REACH) open(w, d);
}

/** what is wrong with the way a secret says it opens */
export function crackErrors(src) {
  const bad = [];
  for (const s of src.secrets ?? []) {
    if (s.by === undefined) continue;
    if (!BY.includes(s.by) || s.open !== 'shoot' || !src.smash)
      bad.push(`secret '${s.id}': by must be one of ${BY.join(', ')}, on a secret that says open: 'shoot', on a map with smash`);
  }
  return bad;
}
