// A STRIP OF FERRY TICKETS (2026-12-25, the rope store of Marrow Quay): it comes out of a brass box on a wall, runs over the floor and under another wall, and whoever
// follows it with the eye has found the drawer. The strip lies where nobody trips on it: drawn only.
import * as THREE from 'three';
import { bas } from './models.js';
import { lettering } from './models_quay.js';
import { Kit, chance } from './props_quay.js';

const WIDE = 0.24, // metres: twice a real one, in a room full of ropes, or it is taken for one of them (a blind reader did, 2026-12-25)
  LONG = 0.4, // one ticket
  PAPER = [0.95, 0.86, 0.64],
  STAMP = [0.72, 0.13, 0.09];

/**
 * `path` = [[x, y, z], ...] in metres; `box` = the dispenser the strip starts at: { at: [x, y, z] (its mouth), n: [nx, nz] (the way off the wall) }
 */
export function ticketStrip({ path, box }) {
  const k = new Kit(),
    curve = new THREE.CatmullRomCurve3(
      path.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
    ),
    n = Math.round(curve.getLength() / LONG);
  const edge = (t, s, lift) => {
    const p = curve.getPointAt(t),
      d = curve.getTangentAt(t),
      flat = Math.hypot(d.x, d.z);
    // (where it hangs straight down it is as wide along the wall as it was on the floor)
    const [x, z] = flat > 0.3 ? [-d.z / flat, d.x / flat] : [box.n[1], -box.n[0]];
    return [p.x + x * s, p.y + lift, p.z + z * s];
  };
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 0.9) / n],
      curl = (t) => 0.012 + 0.028 * Math.abs(Math.sin(t * n * 0.9 + chance(i >> 2, 3) * 2)) * chance(i >> 1, 9),
      lift = (v) => curl(t0) + (curl(t1) - curl(t0)) * v, // (one ticket is stiff: what is printed on it lies in its own plane)
      strip = (a, b, c, up) =>
        k.sheet('plain', 1, 2, (u, v) => edge(t0 + (t1 - t0) * v, (a + (b - a) * u) * WIDE, lift(v) + up), c), // prettier-ignore
      part = (p0, p1, a, b, c, up) =>
        k.sheet('plain', 1, 1, (u, v) => edge(t0 + (t1 - t0) * (p0 + (p1 - p0) * v), (a + (b - a) * u) * WIDE, lift(p0 + (p1 - p0) * v) + up), c); // prettier-ignore
    const old = 0.92 + 0.12 * chance(i, 5);
    strip(-0.5, 0.5, STAMP.map((c) => c * old), 0); // prettier-ignore
    part(0.1, 0.9, -0.39, 0.39, PAPER.map((c) => c * old), 0.003); // prettier-ignore
    part(0.2, 0.34, -0.3, 0.3, STAMP, 0.006); // the line's name
    for (const u of [-0.2, 0, 0.2]) part(0.5, 0.78, u - 0.065, u + 0.065, [0.16, 0.12, 0.15], 0.006); // its number, three figures
  }
  // the end of it, torn: the next one to be given out, and already clipped
  const last = curve.getPointAt(1),
    way = curve.getTangentAt(1),
    end = new THREE.Group(),
    flat = new THREE.Group();
  lettering(flat, '213', bas({ color: 0x2a1c24 }), -0.05, 0, 0.034);
  lettering(flat, 'FERRY', bas({ color: 0xa8241a }), 0.135, 0, 0.0145);
  for (const o of flat.children) o.rotation.y = Math.PI;
  flat.rotation.x = -Math.PI / 2; // (flat on the boards, its head away from whoever comes in)
  end.add(flat);
  end.position.set(last.x + way.x * 0.36, 0.034, last.z + way.z * 0.36);
  end.rotation.y = 0.16;
  const e = new Kit();
  e.place([last.x + way.x * 0.36, 0, last.z + way.z * 0.36], [0, 0.16, 0]);
  e.box('plain', 0.72, 0.008, 0.52, STAMP, [0, 0.014, 0]);
  e.box('plain', 0.64, 0.008, 0.44, PAPER, [0, 0.02, 0]);
  e.add('plain', new THREE.CylinderGeometry(0.05, 0.05, 0.01, 14), 0x1a1216, [0.27, 0.021, 0.15]);
  // the box: brass, a roll as big as a cheese in it, the crank that sends one more out
  const [x, y, z] = box.at;
  k.breaks = { kind: 'counter', n: box.n };
  k.place([x, y, z], [0, Math.atan2(box.n[0], box.n[1]), 0]); // (+z = off the wall)
  k.box('plain', 0.46, 0.5, 0.05, 0x3a2a20, [0, 0.12, -0.12]);
  k.box('plain', 0.34, 0.12, 0.2, 0xb8843a, [0, -0.02, -0.02]);
  k.box('plain', 0.2, 0.022, 0.06, 0x1c1822, [0, -0.02, 0.07]);
  k.add('plain', new THREE.CylinderGeometry(0.17, 0.17, 0.15, 18).rotateZ(Math.PI / 2), PAPER, [0, 0.2, 0.0]);
  for (const s of [-1, 1]) {
    k.add('plain', new THREE.CylinderGeometry(0.18, 0.18, 0.012, 18).rotateZ(Math.PI / 2), 0xb8843a, [s * 0.085, 0.2, 0]);
    k.add('plain', new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10).rotateZ(Math.PI / 2), 0x7a4a1c, [s * 0.1, 0.2, 0]);
  }
  k.bar('plain', [0.11, 0.2, 0], [0.13, 0.08, 0.05], 0.018, 0x7a4a1c);
  k.ball('plain', 0.026, 0x5a1c18, [0.15, 0.08, 0.05]);
  k.breaks = null;
  const g = k.group();
  g.add(...e.group().children, end);
  for (const m of g.children) if (!m.userData.breaks) m.userData.dressing = true; // (no ground: floor truth)
  return g;
}
