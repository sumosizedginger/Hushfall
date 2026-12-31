// THE PAINT AT ITS REAL SIZE (the owner, 2026-12-30: "do you really think [they] would be happy with those models?"). The painted sheet of a creature was sixteen
// swatches, each stretched over whatever wore it: one brush stroke was a hand long on a sleeve and a metre long on a coat. A sheet in `TILED` (choir_cells.js) holds sixteen MATERIALS instead:
// each repeats without a seam and is worn at one size everywhere, 96 texels to 0.8 m, which at five metres is about one point of the picture for one point of the paint.
// Every square is 128 across: the 96 that repeat and a rim of 16 all round that goes on repeating, so a triangle may hang over the edge. Pure numbers, no Three: the baker
// (tools/baker/recipes_cast.js) and the test read the same ones.
export const SQUARE = 128,
  RIM = 16,
  PERIOD = SQUARE - 2 * RIM,
  METRES = 0.8;

const OVER = (RIM - 1.5) / PERIOD; // (how far past the edge a triangle may reach; a point and a half stays for the small pictures)
const inside = (t) => (RIM + PERIOD * Math.min(1 + OVER, Math.max(-OVER, t))) / SQUARE;
/** corners of one triangle, `[[a, b], ...]` in repeats of the material, to places on the sheet: the whole triangle is moved into the square, never a corner by itself */
export function onSheet(corners, cell) {
  const [da, db] = [0, 1].map((k) => Math.floor((corners[0][k] + corners[1][k] + corners[2][k]) / 3));
  return corners.map(([a, b]) => [((cell % 4) + inside(a - da)) / 4, 1 - (Math.floor(cell / 4) + 1 - inside(b - db)) / 4]);
}
/** how a skin lies on a body: round it and up it, and flat on what looks up or down. `mid` = [x, z] its axis, `r` how far out its skin is on the whole */
export function laid(p, n, { mid, r, scale = 1 }) {
  const m = METRES * scale,
    up = Math.abs(n[1]) > 0.8;
  if (up) return p.map(([x, , z]) => [x / m, z / m]);
  const k = (2 * Math.PI * r) / m,
    turns = k > 1.5 ? Math.round(k) : k; // (what goes round more than once meets itself; the seam of a wrist is at its back)
  let first = null;
  return p.map(([x, y, z]) => {
    let a = Math.atan2(x - mid[0], z - mid[1]) / (2 * Math.PI);
    first ??= a;
    a -= Math.round(a - first);
    return [a * turns, y / m];
  });
}
function cutUp(geom, cell, where) {
  const g = geom.index ? geom.toNonIndexed() : geom,
    q = g.attributes.uv;
  for (let i = 0; i < q.count; i += 3)
    onSheet(
      [0, 1, 2].map((k) => where(q.getX(i + k), q.getY(i + k))),
      cell,
    ).forEach((c, k) => q.setXY(i + k, ...c));
  return g;
}
/** a tube wears its material along itself and round itself, whichever way it winds (measured from the box round it, the paint of a rib was squeezed six times over) */
export function alongTube(geom, pts, radii) {
  const len = pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0),
    thick = Array.isArray(radii) ? Math.max(...radii) : radii,
    [round, long, from] = [(2 * Math.PI * thick) / METRES, len / METRES, (len * 37.7) % 1],
    uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, from + uv.getX(i) * round, from * 2.3 + uv.getY(i) * long);
  geom.userData.repeats = true;
  return geom;
}
/**
 * a turned thing wears its paint by the metre, along its outline and round its girth: three.js gives every step the same share (one long step had it
 * stretched six times), and the box round a flat hoop says nothing about how far it is round
 */
export function evenly(geom, steps) {
  const { position: P, uv } = geom.attributes,
    far = [0];
  for (let j = 1; j < steps; j++) far.push(far[j - 1] + Math.hypot(...[0, 1, 2].map((k) => P.getComponent(j, k) - P.getComponent(j - 1, k))));
  let area = 0,
    girth = 0;
  for (let j = 1; j < steps; j++) {
    const r = Math.hypot(P.getX(j) + P.getX(j - 1), P.getZ(j) + P.getZ(j - 1)) / 2,
      w = (far[j] - far[j - 1]) * r;
    area += w;
    girth += w * r;
  }
  const round = (2 * Math.PI * girth) / (area || 1) / METRES,
    turns = round > 1.4 ? Math.round(round) : round,
    from = (far[steps - 1] * 37.7) % 1; // (not every collar from the same corner of the bronze)
  for (let i = 0; i < uv.count; i++) uv.setXY(i, from + uv.getX(i) * turns, from * 2.3 + far[i % steps] / METRES);
  geom.userData.repeats = true;
  return geom;
}
/** a simple part (a bolt, a horn, a bell) wears as much of the material as it is big: its 0..1 to the sheet. What is more than a repeat round or long is cut into its triangles */
export function partOnSheet(geom, cell) {
  if (geom.userData.repeats) return cutUp(geom, cell, (a, b) => [a, b]); // (it brings its own, in repeats of the material)
  geom.computeBoundingBox();
  const { min, max } = geom.boundingBox,
    [w, h, d] = [max.x - min.x, max.y - min.y, max.z - min.z],
    long = Math.max(w, h, d),
    round = (Math.PI * Math.min(Math.max(w, d), Math.max(h, 0.001) * 4)) / METRES,
    su = round > 1.4 ? Math.round(round) : Math.min(1, round),
    sv = long / METRES,
    at = (k) => (((long * k) % 1) + 1) % 1, // (not every bolt from the same corner of the bronze)
    [ou, ov] = [at(37.7) * Math.max(0, 1 - su), at(91.3) * Math.max(0, 1 - sv)];
  if (su > 1 || sv > 1) return cutUp(geom, cell, (a, b) => [ou + su * a, ov + sv * b]);
  const uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, ((cell % 4) + inside(ou + su * uv.getX(i))) / 4, 1 - (Math.floor(cell / 4) + 1 - inside(ov + sv * uv.getY(i))) / 4);
  return geom;
}
