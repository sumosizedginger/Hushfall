// THE HILL OF LUGGAGE in the shed of the Ferry Terminal, case by case (the owner, 2026-12-29: "You can't knock these over?"). It leans on a wall; one fair shot and all of
// it comes down into the room (engine/topple.js, kind 'cases': when, which way and on whom). Where every case lies, falls and lands is worked out here, from the row
// alone, so the drawing (levelmesh.js), the fall (toppleview.js) and a loaded save agree. Render only.
import * as THREE from 'three';
import { TOPPLE } from '../engine/topple.js';
import { Kit, chance } from './props_quay.js';
import { valise } from './ferryrooms.js';

const HIGH = 3.1,
  lists = new WeakMap(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  AXIS = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  ONE = new THREE.Vector3(1, 1, 1),
  BACK = new THREE.Matrix4();

/** which way the open room is from a pile against a wall */
const away = (r) => (r.ways[1].room > r.ways[-1].room ? 1 : -1);
/** the place in the world of a point `out` metres into the room from the middle of the row, `along` it */
const spot = (r, out, along) => [r.x + r.n[0] * away(r) * out + r.n[1] * along, r.z + r.n[1] * away(r) * out + r.n[0] * along];

/**
 * the cases of a row: [{ id, prop (its place in map.props), at: [x, y, z], turn: [x, y, z], w, h, s, up (0 at its foot, 1 at its top), wait, far, spin }]: steep, thrown,
 * the big ones at its foot; `wait` seconds before it moves, `far` metres it is carried, `spin` quarter turns on the way
 */
export function casesOf(map, r) {
  if (lists.has(r)) return lists.get(r);
  const list = [],
    yaw = Math.atan2(r.n[0] * away(r), r.n[1] * away(r)),
    long = r.half - 0.2;
  for (let row = 0, y = 0; y < HIGH - 0.2; row++) {
    const lift = 0.52 - 0.02 * row,
      up = y / HIGH,
      slack = 0.5 * up * up * long;
    for (let z = slack - long + 0.2 * chance(row, 3), n = 0; z < long - slack - 0.3; n++) {
      const s = row * 41 + n * 7,
        w = 0.75 + 0.7 * chance(s, 7) * (1 - 0.3 * up),
        out = 1.62 * (1 - up) - 1.15 + 0.16 * (chance(s, 12) - 0.5),
        [x, wz] = spot(r, out, z + w / 2);
      const prop = r.props.reduce((a, b) =>
        Math.hypot(map.props[b].x - x, map.props[b].z - wz) < Math.hypot(map.props[a].x - x, map.props[a].z - wz) ? b : a,
      );
      list.push({
        id: `case:${prop}:${row}-${n}`,
        prop,
        at: [x, r.y + y - 0.02, wz],
        turn: [0.16 * (chance(s, 13) - 0.5), yaw + 0.5 * (chance(s, 14) - 0.5), 0.16 * (chance(s, 15) - 0.5)],
        w,
        h: lift * (0.85 + 0.35 * chance(s, 8)),
        s,
        up,
        wait: 0.3 * chance(s, 16) + 0.18 * (1 - up),
        far: Math.min(r.ways[away(r)].room - 0.1 - out, 0.9 + 0.9 * chance(s, 17) + 4.2 * up ** 0.7 * (0.55 + 0.45 * chance(s, 18))),
        spin: 1 + Math.round(2 * up),
      });
      z += w * 0.92;
    }
    y += lift * 0.9;
  }
  lists.set(r, list);
  return list;
}
/** the cases that lie on the cell of prop `i`, in that prop's own space */
export function luggageHill(map, r, i, floor) {
  const g = new THREE.Group(),
    p = map.props[i];
  for (const c of casesOf(map, r)) {
    if (c.prop !== i) continue;
    const k = new Kit();
    k.place([c.at[0] - p.x, c.at[1] - floor, c.at[2] - p.z], c.turn);
    valise(k, 0, 0, c.w, c.h, 0.5, 1, c.s);
    const o = k.group();
    o.traverse((q) => q.isMesh && (q.userData.prop = c.id));
    g.add(o);
  }
  return g;
}
/** where case `c` is `t` seconds after the pile was hit: a matrix from where it was built. It slides off, tumbles forward and lands on one of its sides */
export const LEFT = 4; // one in so many is left lying there whole; the others spring open
export function caseAt(r, c, t, out) {
  const u = Math.min(1, Math.max(0, (t - c.wait) / (TOPPLE.secs - c.wait))),
    dx = r.n[0] * away(r),
    dz = r.n[1] * away(r),
    mid = c.at[1] + c.h / 2,
    // (the lowest it can be with its corners clear of the floor, half way over as well as at the end)
    a = (c.spin * u * Math.PI) / 2,
    clear = r.y + Math.abs(Math.cos(a)) * (c.h / 2) + Math.abs(Math.sin(a)) * 0.25 + 0.07 * Math.min(1, 6 * u),
    low = clear + (Math.min(mid, clear) - clear) * Math.max(0, 1 - 6 * u),
    y = Math.max(low, mid + (r.y - mid) * u ** 2.2),
    go = c.far * u;
  Q.setFromAxisAngle(AXIS.set(dx, 0, dz).cross(UP).negate(), a).premultiply(Q2.setFromAxisAngle(UP, 0.7 * (chance(c.s, 19) - 0.5) * u));
  return out.compose(P.set(c.at[0] + dx * go, y, c.at[2] + dz * go), Q, ONE).multiply(BACK.makeTranslation(-c.at[0], -mid, -c.at[2]));
}
