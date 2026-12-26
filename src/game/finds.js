// WHAT IS LEFT TO FIND, ON THE MAP (the owner, 2026-12-26: "I literally went all over this map and didn't find your last secret"). Two things put a gold ring on it:
//   the level is quiet: nobody left alive and no pod left shut. Then every secret not yet found is marked. Searching an empty level for a wall is no game.
//   the steel door has been asked (Customs Hall, forms.js): then the papers it is short of are.
// The simulation is only read; pods and creatures are looked at a few times a second, with the map.
import { ENEMIES } from '../engine/defs.js';
import { formsOf } from '../engine/forms.js';
import { isShut, podsOf } from '../engine/podbell.js';

export const FIND = '#ff9f1c';
/** nobody left who fights, and nobody left to come out */
export const quiet = (w) =>
  w.stats.kills > 0 && !w.enemies.some((e) => e.state !== 'dead' && !ENEMIES[e.kind].peaceful) && !(w.map.bell && podsOf(w).some((q) => isShut(w, q)));

/** [{ x, z, color }] in metres. `g` = what this visit knows: { quiet, forms } */
export function ringsOf(w, g) {
  const S = w.map.cell,
    out = [];
  if (g.quiet)
    for (const s of w.map.secrets) {
      if (w.secretsFound.includes(s.id)) continue;
      const [cx, cz] = s.panel ?? s.cells[s.cells.length >> 1];
      out.push({ x: (cx + 0.5) * S, z: (cz + 0.5) * S, color: FIND });
    }
  if (g.forms && w.map.forms) {
    const { filed } = formsOf(w.map, w.messagesSeen);
    w.map.forms.of.forEach((f, i) => filed[i] || out.push({ x: f.at[0] + f.n[0] * 0.6, z: f.at[2] + f.n[1] * 0.6, color: FIND }));
  }
  return out;
}
