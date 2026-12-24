// WHAT STANDS BETWEEN YOU AND A SOUND: a wall or a shut door takes the top off it and most of its weight, a corner only a little. Pure: `solid(cx, cz)` says
// whether a cell stops sound (engine/simcore.js cellSolid: walls, and doors till they are open enough to walk through).
export const MUFFLE = Object.freeze({
  step: 0.5, // metres between two looks along the way
  mouth: 1.3, // metres at either end that never count: a shot ON a wall, a door's own hinge
  round: [3, 6.5], // how far to the side the sound may go round a corner
  corner: { hz: 2600, gain: 0.85 },
  wall: { hz: 850, gain: 0.62 }, // one wall or door
  deep: { hz: 420, gain: 0.4 }, // two or more
});

/** how many separate solid stretches lie between two points */
function walls(solid, S, x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(d / MUFFLE.step);
  let count = 0,
    inside = false;
  for (let i = 1; i < n; i++) {
    const at = (i / n) * d;
    if (at < MUFFLE.mouth || d - at < MUFFLE.mouth) continue;
    const hit = solid(Math.floor((x0 + ((x1 - x0) * i) / n) / S), Math.floor((z0 + ((z1 - z0) * i) / n) / S));
    if (hit && !inside) count++;
    inside = hit;
  }
  return count;
}
/** { hz, gain } for a sound at (x, z) heard at (lx, lz), or null when nothing is in the way */
export function muffle(solid, S, lx, lz, x, z) {
  const n = walls(solid, S, lx, lz, x, z);
  if (!n) return null;
  const d = Math.hypot(x - lx, z - lz) || 1,
    px = -(z - lz) / d,
    pz = (x - lx) / d;
  for (const o of MUFFLE.round)
    for (const s of [-o, o]) {
      const mx = (x + lx) / 2 + px * s,
        mz = (z + lz) / 2 + pz * s;
      if (!solid(Math.floor(mx / S), Math.floor(mz / S)) && !walls(solid, S, lx, lz, mx, mz) && !walls(solid, S, mx, mz, x, z)) return MUFFLE.corner;
    }
  return n > 1 ? MUFFLE.deep : MUFFLE.wall;
}
