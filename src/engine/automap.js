// Automap model: what the player has actually seen, as plain data. The sim records exploration (deterministic, saved);
// this module only turns it into a drawable description, so it is testable without a canvas.
import { killsShown } from './castoff.js';
import { cellSolid } from './world.js';
import { allFoes } from './podbell.js';
import { KEYS } from './defs.js';
import { noiseTell } from './noisetell.js';
import { windowAt } from './glass.js';
import { floorAt } from './terrain.js';

export const EXPLORE_RADIUS_CELLS = 5;
export const EXPLORE_EVERY_TICKS = 6;

/**
 * Can the player see cell (cx,cz)? The ray stops as soon as it ENTERS the target cell, so a solid cell (wall, closed door) is seen by its near face. A
 * window whose glass is broken (glass.js) is a hole: the floor behind it is seen through it.
 */
function canSee(w, cx, cz) {
  const S = w.map.cell,
    p = w.player,
    x1 = (cx + 0.5) * S,
    z1 = (cz + 0.5) * S,
    d = Math.hypot(x1 - p.x, z1 - p.z),
    n = Math.max(1, Math.ceil(d / 0.3));
  for (let i = 1; i <= n; i++) {
    const x = p.x + ((x1 - p.x) * i) / n,
      z = p.z + ((z1 - p.z) * i) / n,
      px = Math.floor(x / S),
      pz = Math.floor(z / S);
    if (px === cx && pz === cz) return true;
    if (cellSolid(w, px, pz) && !(w.broken && w.broken[windowAt(w.map, x, floorAt(w, p.x, p.z) + 1.5, z)])) return false;
  }
  return true;
}

/** Mark cells in line of sight within the radius as seen. Called by the sim every few ticks. */
export function updateExplored(w) {
  const m = w.map,
    p = w.player,
    S = m.cell,
    size = m.w * m.h;
  // lazily created (also covers saves from before the automap)
  if (!Array.isArray(w.explored) || w.explored.length !== size) w.explored = new Array(size).fill(0);
  const pcx = Math.floor(p.x / S),
    pcz = Math.floor(p.z / S),
    R = EXPLORE_RADIUS_CELLS;
  for (let cz = Math.max(0, pcz - R); cz <= Math.min(m.h - 1, pcz + R); cz++)
    for (let cx = Math.max(0, pcx - R); cx <= Math.min(m.w - 1, pcx + R); cx++) {
      const i = cz * m.w + cx;
      if (w.explored[i]) continue;
      const x = (cx + 0.5) * S,
        z = (cz + 0.5) * S;
      if (Math.hypot(x - p.x, z - p.z) <= R * S && ((cx === pcx && cz === pcz) || canSee(w, cx, cz))) w.explored[i] = 1;
    }
}

/**
 * Drawable description of the explored level.
 * cells: only explored cells, with a kind of 'floor' | 'outdoor' | 'wall' | 'door' | 'secret-revealed'.
 * A secret panel that has not been opened is reported as a plain wall, so the automap never gives it away.
 */
export function automapModel(w) {
  const m = w.map,
    cells = [],
    doors = [],
    exits = [];
  const seen = (cx, cz) => Array.isArray(w.explored) && cx >= 0 && cz >= 0 && cx < m.w && cz < m.h && w.explored[cz * m.w + cx] === 1;
  for (let cz = 0; cz < m.h; cz++)
    for (let cx = 0; cx < m.w; cx++) {
      if (!seen(cx, cz)) continue;
      let kind = m.kind(cx, cz);
      const door = w.doors.find((d) => d.cx === cx && d.cz === cz);
      if (kind === 'secret') kind = door && door.open > 0 ? 'secret-revealed' : 'wall';
      cells.push({ cx, cz, kind });
      if (kind === 'door')
        doors.push({
          cx,
          cz,
          key: door?.key ?? null,
          keyColor: door?.key ? (KEYS[door.key]?.color ?? null) : null,
          open: door?.open ?? 0,
          axis: m.doorAxis(cx, cz),
        });
    }
  // the room's shell: a wall cell beside an explored walkable cell that the line-of-sight test did not mark (the face of a wall is seen, the cell
  // behind it rarely is). Without it a room drew as a floor patch with no outline and the corner map read as mostly black (the outside playtest of
  // 2026-11-18). A secret reads as wall, exactly as when it is explored. Drawing only: nothing here is marked explored or counted.
  const shell = [],
    inShell = new Set(),
    walk = (k) => k === 'floor' || k === 'outdoor' || k === 'door' || k === 'secret-revealed';
  for (const c of cells) {
    if (!walk(c.kind)) continue;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = c.cx + dx,
        z = c.cz + dz,
        key = z * m.w + x;
      if (x < 0 || z < 0 || x >= m.w || z >= m.h || seen(x, z) || inShell.has(key)) continue;
      const k = m.kind(x, z);
      if (k !== 'wall' && k !== 'secret') continue;
      inShell.add(key);
      shell.push({ cx: x, cz: z, kind: 'wall' });
    }
  }
  for (const e of m.exits) if (seen(Math.floor(e.x / m.cell), Math.floor(e.z / m.cell))) exits.push({ x: e.x, z: e.z, locked: !!w.exitLocked?.[e.id] });
  const switches = []; // a lever the player has SEEN stays on the map, red until it is thrown, green after
  for (const s of m.switches)
    if (seen(Math.floor(s.at[0]), Math.floor(s.at[1]))) switches.push({ x: s.x, z: s.z, wall: s.wallDir, used: !!w.switchState?.[s.id]?.used });
  return {
    w: m.w,
    h: m.h,
    cell: m.cell,
    name: m.name,
    cells,
    shell,
    doors,
    exits,
    switches,
    noise: m.noiseTell ? { x: w.player.x, z: w.player.z, r: noiseTell(w).radius } : null,
    player: { x: w.player.x, z: w.player.z, yaw: w.player.yaw },
    kills: killsShown(w).level,
    secrets: w.stats.secrets,
    totals: { ...w.stats.total, enemies: allFoes(w) },
    exploredCount: cells.length,
  };
}
