// THE FERRY AS A FLOOR: where she is, `t` seconds after her lines part, and what of her upper deck can be stood on. Pure numbers (no world, no clock, no
// trigonometry): the simulation carries what stands on her by this, and the picture (render/castaway.js) draws her by it. What happens on the way: castoff.js.
// Her own axes are those of models_quay.js `makeFerry`: x along her (the bow at -29), z across her from the quay side (0) to the sea side (9).

export const DECK = Object.freeze({
  y: 3.62, // metres over the water line of the map (the promenade deck)
  x: [-17.7, 10.5], // inside the rail
  z: [0.05, 8.95],
  house: [-13, 1.5, 7, 7.5], // the saloon in its middle: x0, z0, x1, z1
  stand: [-15.6, 2.4], // where you find yourself as she goes: forward, by the quay-side rail
});

/** where she is at `t`: `path` = [[t, x, z], ...] in seconds and metres, straight lines between, with every corner rounded over `ROUND` seconds */
const ROUND = 2.5;
const raw = (path, t) => {
  if (t <= path[0][0]) return [path[0][1], path[0][2]];
  for (let i = 1; i < path.length; i++) {
    const [t0, x0, z0] = path[i - 1],
      [t1, x1, z1] = path[i];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k];
    }
  }
  const q = path[path.length - 1];
  return [q[1], q[2]];
};
const NODES = 10;
export function ferryAt(path, t) {
  // the average of the corners' path over a window: smooth, and it never overshoots a point it was given
  let x = 0,
    z = 0;
  for (let i = 0; i <= NODES; i++) {
    const w = i === 0 || i === NODES ? 0.5 : 1,
      p = raw(path, t + ROUND * (i / NODES - 0.5));
    x += p[0] * w;
    z += p[1] * w;
  }
  return { x: x / NODES, z: z / NODES };
}

/** is a point of the plan over the deck of this world's ferry (only while she is under way: `w.ride`) */
export function overDeck(w, x, z, slack = 0) {
  const r = w.ride,
    u = x - r.x,
    v = z - r.z;
  return u >= DECK.x[0] - slack && u <= DECK.x[1] + slack && v >= DECK.z[0] - slack && v <= DECK.z[1] + slack;
}
/** the deck's height under a point, or -Infinity */
export const deckY = (w, x, z) => (overDeck(w, x, z) ? DECK.y : -Infinity);
/** is a body of radius r at (x, z) against the rail or the saloon? */
export function deckBlocks(w, x, z, r) {
  const u = x - w.ride.x,
    v = z - w.ride.z,
    [x0, z0, x1, z1] = DECK.house;
  if (u - r < DECK.x[0] || u + r > DECK.x[1] || v - r < DECK.z[0] || v + r > DECK.z[1]) return true;
  const du = u - Math.min(x1, Math.max(x0, u)),
    dv = v - Math.min(z1, Math.max(z0, v));
  return du * du + dv * dv < r * r;
}
/**
 * the way round the saloon for a creature on deck: the player's own place if nothing is between, else the nearer corner of the walk. In world metres
 */
export function deckWay(w, x, z, tx, tz) {
  const u = x - w.ride.x,
    v = z - w.ride.z,
    a = tx - w.ride.x,
    b = tz - w.ride.z,
    [x0, z0, x1, z1] = DECK.house,
    m = 0.75;
  let clear = true;
  for (let i = 1; i < 24 && clear; i++) {
    const p = u + ((a - u) * i) / 24,
      q = v + ((b - v) * i) / 24;
    clear = !(p > x0 - 0.4 && p < x1 + 0.4 && q > z0 - 0.4 && q < z1 + 0.4);
  }
  if (clear) return { x: tx, z: tz };
  const corners = [
      [x0 - m, z0 - m],
      [x1 + m, z0 - m],
      [x1 + m, z1 + m],
      [x0 - m, z1 + m],
    ],
    // it walks the ring of the four corners: from the side it is on, toward the one that brings it nearer
    seen = corners.filter(([p, q]) => {
      for (let i = 1; i < 16; i++) {
        const c = u + ((p - u) * i) / 16,
          d = v + ((q - v) * i) / 16;
        if (c > x0 - 0.3 && c < x1 + 0.3 && d > z0 - 0.3 && d < z1 + 0.3) return false;
      }
      return Math.abs(p - u) + Math.abs(q - v) > 0.5;
    });
  let best = null;
  for (const [p, q] of seen) {
    const d = Math.hypot(p - u, q - v) + Math.hypot(a - p, b - q);
    if (!best || d < best.d) best = { d, x: p + w.ride.x, z: q + w.ride.z };
  }
  return best ?? { x: tx, z: tz };
}
