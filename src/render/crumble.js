// A WALL THAT COMES DOWN (the owner, 2026-12-23: the cracked wall of the rope store slid up like a lift door). On a map where things break, a secret panel you
// SHOOT open is a real wall of stones laid in courses: the shot throws them out of it (smashfx.js), and the ones bonded into the wall on each side stay,
// like teeth. Here the stones are laid; they are drawn only from the moment the wall falls, until then the panel looks as it always did (secretdoor.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { baysOf, gapAt } from '../engine/panes.js';
import { chance } from './props_quay.js';

export const STONE = Object.freeze({ long: 0.5, high: 0.3, deep: 0.26 });

/** what the stones of a panel are called among the breakable things */
export const crumbleId = (cx, cz) => 'wall:' + cx + ',' + cz;

/** is the middle of this stone in the opening of the window */
function inHole(b, g) {
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3()),
    u = (c.x - b.x) * b.t[0] + (c.z - b.z) * b.t[1],
    [u0, u1, lo, hi] = gapAt(b, (c.x - b.x) * b.n[0] + (c.z - b.z) * b.n[1]);
  return u > u0 && u < u1 && c.y > lo && c.y < hi;
}
/**
 * the stones of the panel at [cx, cz], `span` metres high from `fy`: one mesh in world space (hidden), its loose stones listed in `userData.parts`.
 * Two faces of stones and a core between them; `material` is the wall's own. Where the wall has a window there are none.
 */
export function crumbleWall(map, [cx, cz], fy, span, material) {
  const S = map.cell,
    alongX = map.doorAxis(cx, cz) === 'x',
    rows = Math.round(span / STONE.high),
    h = span / rows,
    n = Math.round(S / STONE.long),
    pane = (map.panes && baysOf(map).get(cz * map.w + cx)?.find((b) => b.cells[0] === cz * map.w + cx)) || null,
    loose = [],
    fast = [];
  for (let r = 0; r < rows; r++)
    for (const side of [-1, 0, 1]) {
      const half = (r + (side === 0 ? 1 : 0)) % 2; // every second course starts with half a stone
      for (let i = 0; i < n + half; i++) {
        const u0 = Math.max(0, (i - half / 2) * STONE.long),
          u1 = Math.min(S, (i + 1 - half / 2) * STONE.long),
          c = chance(r * 7 + i, side + cx),
          tooth = u1 - u0 < STONE.long * 0.75 && c < 0.8, // the half stones are bonded into the wall beside them
          lintel = r === rows - 1 && (c < 0.85 || i === 0 || i === n + half - 1),
          rough = 0.93 + 0.05 * chance(i, r + side),
          g = new THREE.BoxGeometry((u1 - u0) * rough + (tooth ? 0.02 : 0), h * rough, STONE.deep * (side ? 1 : 0.9)).toNonIndexed(),
          at = g.attributes.position,
          nor = g.attributes.normal,
          uv = g.attributes.uv,
          col = new Float32Array(at.count * 3),
          k = (side ? 0.78 : 0.5) + 0.3 * chance(i * 3 + r, side);
        // no stone is square
        for (let q = 0; q < at.count; q++) {
          const key = Math.sign(at.getX(q)) + 3 * Math.sign(at.getY(q)) + 9 * Math.sign(at.getZ(q));
          at.setXYZ(
            q,
            at.getX(q) + 0.03 * (chance(key + r * 5, i + side) - 0.5),
            at.getY(q) + 0.03 * (chance(key + i * 5, r) - 0.5),
            at.getZ(q) + (side ? 0.012 : 0.05) * (chance(key, i + r * 9) - 0.5),
          );
          uv.setXY(q, (at.getX(q) + (u0 + u1) / 2 + cx * S) / S, (at.getY(q) + (r + 0.5) * h + (Math.abs(nor.getY(q)) > 0.5 ? at.getZ(q) : 0)) / S);
          const face = Math.abs(nor.getZ(q)) > 0.5 ? 1 : 0.62; // the broken sides are in shadow
          col.set([k * face, k * face, k * face], q * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.translate((u0 + u1) / 2 - S / 2, (r + 0.5) * h, side * (S / 2 - STONE.deep / 2 - 0.01));
        if (!alongX) g.rotateY(Math.PI / 2);
        g.translate((cx + 0.5) * S, fy, (cz + 0.5) * S);
        if (pane && inHole(pane, g)) continue;
        (tooth || lintel ? fast : loose).push(g);
      }
    }
  const m = new THREE.Mesh(mergeGeometries([...loose, ...fast]), material),
    prop = crumbleId(cx, cz);
  let start = 0;
  m.userData.parts = loose.map((g) => {
    const part = { prop, start, count: g.attributes.position.count };
    start += part.count;
    return part;
  });
  m.visible = false;
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.userData.dressing = true; // no ground (floor truth)
  return m;
}
