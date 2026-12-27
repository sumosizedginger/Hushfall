// WHAT IS BOLTED, CUT AND TIED ONTO A GUN (2026-12-27). The player looks at a gun from behind and above for as long as they carry it, and the backs and the
// tops were bare: a slab with a sight on it. These are the small things a gunsmith and an owner leave there: ribs so that light does not run along the top,
// screws that face you, engraving, cord round a wrist, carving. Everything here is of the gun's own paint (or the one flat black), so weld() joins it and it
// costs no draw of its own. The guns wear it in gundress.js.
import * as THREE from 'three';
import { SLOT, shade } from './gunshop.js';

const PI = Math.PI,
  V = (p) => new THREE.Vector3(...p);

/** a slotted screw that looks up ('up') or back at whoever holds the gun ('back') */
export function stud(K, g, [x, y, z], dir = 'back', r = 0.006, cell = 15) {
  const o = new THREE.Group(),
    head = K.G(new THREE.CylinderGeometry(r * 0.84, r, r * 0.8, 12), cell),
    slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, r * 0.12, r * 0.26), SLOT);
  shade(head.geometry, () => 1.5);
  slot.position.y = r * 0.4;
  slot.rotation.y = (x * 911 + y * 577 + z * 377) % PI;
  o.add(head, slot);
  o.position.set(x, y, z);
  if (dir === 'back') o.rotation.x = PI / 2;
  flat(g, o);
}
/** a group's parts handed to its parent, where they can be welded */
export function flat(g, o) {
  o.updateMatrix();
  for (const m of [...o.children]) {
    m.updateMatrix();
    m.matrix.premultiply(o.matrix).decompose(m.position, m.quaternion, m.scale);
    g.add(m);
  }
}
/** ribs across a top from z0 back to z1 (they are cut so that the eye does not meet a shining road under the sights) */
export function ribs(K, g, { z0, z1, y, w, n = 12, h = 0.005, cell = 15, x = 0 }) {
  const step = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const m = K.G(new THREE.BoxGeometry(w, h, step * 0.5), cell);
    m.position.set(x, y + h / 2, z0 + step * (i + 0.5));
    g.add(m);
  }
}
/** a wire, a cord, an inlaid line through `pts`. With no `cell` it is a black engraved line */
export function wire(K, g, pts, r = 0.0014, cell = null, { closed = false, sides = 5, n = pts.length * 4 } = {}) {
  const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), closed), n, r, sides, closed),
    m = cell == null ? new THREE.Mesh(t, SLOT) : K.G(t, cell);
  g.add(m);
  return m;
}
/** a compass rose, as on a harbour chart: a ring, four long points and four short. `at(u, v)` puts a point of the flat drawing on the gun */
export function rose(K, g, at, size, { cell = null, r = 0.0012 } = {}) {
  const p = (a, q) => at(Math.cos(a) * q * size, Math.sin(a) * q * size),
    ring = Array.from({ length: 16 }, (_, i) => p((i * PI) / 8, 0.31)),
    star = [];
  wire(K, g, ring, r, cell, { closed: true, n: 32, sides: 4 });
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + PI / 2;
    star.push(p(a, i % 2 ? 0.29 : 0.5), p(a + PI / 8, 0.12));
  }
  for (let i = 0; i < star.length; i++) wire(K, g, [star[i], star[(i + 1) % star.length]], r, cell, { n: 1, sides: 4 });
}
/** a point on the side of a lofted stock (gunshop.js loft): `st` = its stations, `v` = -1 bottom .. 1 top, `s` = which side */
export function onStock(st, z, v, s = -1, sq = 2.8, out = 0.0006) {
  let i = 0;
  while (i < st.length - 2 && z > st[i + 1][0]) i++;
  const k = Math.min(1, Math.max(0, (z - st[i][0]) / (st[i + 1][0] - st[i][0]))),
    [y, hw, hh] = [1, 2, 3].map((q) => st[i][q] + (st[i + 1][q] - st[i][q]) * k);
  return [s * (hw * (1 - Math.abs(v) ** sq) ** (1 / sq) + out), y + v * hh, z];
}
/** cut lines into a stock: `lines` = lists of [z, v] */
export function carve(K, g, st, lines, { s = -1, r = 0.0011, sq = 2.8 } = {}) {
  for (const l of lines)
    wire(
      K,
      g,
      l.map(([z, v]) => onStock(st, z, v, s, sq)),
      r,
      null,
      { sides: 4 },
    );
}
/** a count kept with a knife: four strokes and one across them, `n` in all, from z on */
export function tally(K, g, st, z, n, { s = -1, v = 0.1, h = 0.32, gap = 0.0085 } = {}) {
  const lines = [];
  for (let i = 0; i < n; i++) {
    const five = i % 5 === 4,
      q = z + Math.floor(i / 5) * gap * 5.4 + (i % 5) * gap,
      lean = ((i * 7) % 5) * 0.0006;
    lines.push(
      five
        ? [
            [q - gap * 4.5, v - h * 0.7],
            [q - gap * 0.4, v + h * 0.8],
          ]
        : [
            [q + lean, v - h],
            [q - lean, v + h],
          ],
    );
  }
  carve(K, g, st, lines, { s, r: 0.0013 });
}
/** cord wound `n` times round a stock from z0 to z1 */
export function lash(K, g, st, z0, z1, n, { r = 0.0042, cell = 9, sq = 2.8 } = {}) {
  for (let i = 0; i < n; i++) {
    const z = z0 + ((z1 - z0) * i) / (n - 1),
      lean = (z1 - z0) / n,
      pts = [];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * PI * 2,
        v = Math.sin(a) * 0.985,
        p = onStock(st, z + lean * (k / 14 - 0.5), v, Math.cos(a) < 0 ? -1 : 1, sq, r * 0.45);
      pts.push([Math.abs(Math.cos(a)) < 0.12 ? p[0] * 0.55 : p[0], p[1] + r * 0.45 * Math.sin(a), p[2]]);
    }
    wire(K, g, pts, r, cell, { closed: true, n: 30, sides: 6 });
  }
}
/** cord wound round a tube of radius `R` */
export function coil(K, g, R, z0, z1, n, { r = 0.0045, cell = 9, y = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const m = K.G(new THREE.TorusGeometry(R + r * 0.5, r, 6, 26), cell);
    m.position.set(0, y, z0 + ((z1 - z0) * i) / Math.max(1, n - 1));
    m.rotation.set(0.05 * Math.sin(i * 2.1), 0.05 * Math.cos(i * 1.7), 0);
    g.add(m);
  }
}
/** a handwheel that looks back at you: a rim, four spokes, a hub. It is a group of its own: it turns */
export function handwheel(K, r, cell = 2) {
  const o = new THREE.Group(),
    rim = K.G(new THREE.TorusGeometry(r, r * 0.17, 8, 26), cell),
    hub = K.G(new THREE.CylinderGeometry(r * 0.3, r * 0.36, r * 0.5, 14), cell);
  hub.rotation.x = PI / 2;
  o.add(rim, hub);
  for (let i = 0; i < 2; i++) {
    const s = K.G(new THREE.BoxGeometry(r * 1.9, r * 0.2, r * 0.16), cell);
    s.rotation.z = (i * PI) / 2;
    o.add(s);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4,
      k = K.G(new THREE.SphereGeometry(r * 0.2, 8, 6), cell);
    k.position.set(Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, 0);
    o.add(k);
  }
  return o;
}
/** two tails of tied cloth, hung from a knot: `rig.loose` lets them swing (gunaction.js) */
export function tails(K, at, cell, len = 0.09) {
  const o = new THREE.Group(),
    knot = K.G(new THREE.SphereGeometry(0.0125, 10, 8), cell);
  knot.scale.set(0.8, 1, 1.15);
  o.add(knot);
  for (const s of [-1, 1]) {
    const L = len * (s < 0 ? 1 : 0.78),
      geo = new THREE.BoxGeometry(0.0065, L, 0.022, 1, 7, 1),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.5 - p.getY(i) / L; // 0 at the knot, 1 at the end
      p.setX(i, p.getX(i) - 0.008 * Math.sin(k * 5 + s) * k - 0.008 * k);
      p.setZ(i, p.getZ(i) * (0.55 + 0.7 * k) + s * 0.016 * k + 0.004 * Math.sin(k * 7));
      p.setY(i, p.getY(i) + (k > 0.99 ? 0.012 * (p.getZ(i) > s * 0.016 ? 1 : 0) : 0));
    }
    geo.computeVertexNormals();
    geo.type = 'Cloth'; // (gunkit.js smooth() would make a box of it again)
    const m = K.G(
      shade(geo, (i) => 0.75 + 0.5 * (0.5 + p.getY(i) / L)),
      cell,
    );
    m.position.y = -L / 2;
    o.add(m);
  }
  o.position.set(...at);
  return o;
}
