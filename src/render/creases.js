// WHICH CORNERS ARE DRAWN WITH A LINE. The ink (post.js) finds a corner by how sharply the slope of 1/z changes from pixel to pixel. That number grows as
// you come closer, so within two metres every facet of a round thing (a pod, a fallen body, a barrel) passed for a corner and wore the wire of its own
// model. Here the two planes that meet are worked out from the same five depths and the ANGLE between them is asked: 1/z is a x + b y + k over a plane,
// and (a, b, k) points along that plane's normal. A box, a stair and a wall's foot turn 90 degrees; the facets of a round thing 20 to 30.
export const TURN = Object.freeze({ none: 27, full: 42 }); // degrees: no line below the first, a whole one from the second
const cos = (deg) => Math.cos((deg * Math.PI) / 180);

/** c = 1/z here; l, r, u, d = its neighbours; t = where the pixel lies (tangents); s = one pixel's step (tangents) */
export const TURN_GLSL = `
float turnInk(float c, float l, float r, float u, float d, vec2 t, vec2 s) {
  vec2 lo = vec2(c - l, c - d) / s, hi = vec2(r - c, u - c) / s, mid = 0.5 * (lo + hi);
  vec3 west = vec3(lo.x, mid.y, c - lo.x * t.x - mid.y * t.y), east = vec3(hi.x, mid.y, c - hi.x * t.x - mid.y * t.y);
  vec3 south = vec3(mid.x, lo.y, c - mid.x * t.x - lo.y * t.y), north = vec3(mid.x, hi.y, c - mid.x * t.x - hi.y * t.y);
  float turn = min(dot(normalize(west), normalize(east)), dot(normalize(south), normalize(north)));
  return 1.0 - smoothstep(${cos(TURN.full).toFixed(4)}, ${cos(TURN.none).toFixed(4)}, turn);
}`;

/** the same in JavaScript, for the tests */
export function turnInk(c, l, r, u, d, [tx, ty], [sx, sy]) {
  const lo = [(c - l) / sx, (c - d) / sy],
    hi = [(r - c) / sx, (u - c) / sy],
    mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2],
    n = (a, b) => {
      const k = c - a * tx - b * ty,
        m = Math.hypot(a, b, k);
      return [a / m, b / m, k / m];
    },
    dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
    turn = Math.min(dot(n(lo[0], mid[1]), n(hi[0], mid[1])), dot(n(mid[0], lo[1]), n(mid[0], hi[1]))),
    x = Math.min(1, Math.max(0, (turn - cos(TURN.full)) / (cos(TURN.none) - cos(TURN.full))));
  return 1 - x * x * (3 - 2 * x);
}
