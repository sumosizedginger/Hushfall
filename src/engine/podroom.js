// THE ROOM YOU ARE IN (the owner, 2026-12-28: "PODS NEED TO OPEN to pressure the player, but only in the room they are in. PODS IN OTHER ROOMS should not open until you
// are in the room"). A room is all the ground one can cross without going through a doorway. A doorway is a door, open or shut, a secret panel, or an arch: a gap of
// `gap` cells at most in a wall one cell thick. A gap between two pillars is no arch: the wall has to go on for `wall` cells on one side of it at least. A window is a wall here.
// Yards and streets are rooms like any other. Whoever stands in a doorway is in both rooms. Read from the map alone, so it is the same for every run.
const ARCH = { gap: 3, wall: 2 };
const arches = new WeakMap(); // a map -> 1 for every cell of it that is a doorway

const walled = (m, x, z) => x < 0 || z < 0 || x >= m.w || z >= m.h || m.kind(x, z) === 'wall';

/** the cells of a map that are doorways */
export function doorwaysOf(m) {
  let out = arches.get(m);
  if (out) return out;
  arches.set(m, (out = new Uint8Array(m.w * m.h)));
  for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) if (m.kind(x, z) === 'door' || m.kind(x, z) === 'secret') out[z * m.w + x] = 1;
  for (const [dx, dz] of [
    [1, 0],
    [0, 1],
  ])
    for (let z = 0; z < m.h; z++)
      for (let x = 0; x < m.w; x++) {
        if (walled(m, x, z) || !walled(m, x - dx, z - dz)) continue;
        let n = 1;
        while (n <= ARCH.gap && !walled(m, x + dx * n, z + dz * n)) n++;
        if (n > ARCH.gap) continue;
        // the wall goes on past one end (the other may be the corner of the room) and is thin there: ground on either side of it, and of all of the gap
        const long = (sx, sz, k) => {
          for (let i = 1; i <= ARCH.wall; i++) if (!walled(m, sx + dx * i * k, sz + dz * i * k)) return false;
          return !walled(m, sx + dx * k + dz, sz + dz * k + dx) && !walled(m, sx + dx * k - dz, sz + dz * k - dx);
        };
        let arch = long(x, z, -1) || long(x + dx * (n - 1), z + dz * (n - 1), 1);
        for (let i = 0; i < n && arch; i++) arch = !walled(m, x + dx * i + dz, z + dz * i + dx) && !walled(m, x + dx * i - dz, z + dz * i - dx);
        if (arch) for (let i = 0; i < n; i++) out[(z + dz * i) * m.w + x + dx * i] = 1;
      }
  return out;
}

/** which part of an open place a cell belongs to: a stair round a well is one room to the eye, and each flight of it a room of its own to a pod (choir.js) */
const partOf = (m, x, z) => (m.choir ? (Object.keys(m.choir.flights).find((k) => m.choir.flights[k].some((r) => x >= r[0] && z >= r[1] && x <= r[2] && z <= r[3])) ?? '') : '');

/** the room round a cell: 1 for every cell of it, its doorways included */
export function roomAt(m, cx, cz) {
  const door = doorwaysOf(m),
    room = new Uint8Array(m.w * m.h),
    part = partOf(m, cx, cz),
    todo = [[cx, cz]];
  if (walled(m, cx, cz)) return room;
  room[cz * m.w + cx] = 1;
  while (todo.length) {
    const [x, z] = todo.pop();
    if (door[z * m.w + x] && (x !== cx || z !== cz)) continue;
    for (const [a, b] of [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ])
      if (!walled(m, a, b) && !room[b * m.w + a] && partOf(m, a, b) === part) {
        room[b * m.w + a] = 1;
        todo.push([a, b]);
      }
  }
  return room;
}
