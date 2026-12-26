// THE PASSENGER COUNTER at the ferry gate (2026-12-23, Marrow Quay round 2): the harbour office's brass box, three painted wheels behind a glass. The customs
// manifest says 212 persons were received. It reads 212, and as Ines comes to the gate with the key the last wheel turns. Nobody says a word about it.
// Many levels on, in the harbour the Vael have built from memory, the same box hangs in the same place and already reads 213 (C2M23).
// Drawn only. WHEN it turned is the simulation's (a trigger of the map called `counted`), so a save remembers it.
import * as THREE from 'three';
import { lettering } from './models_quay.js';
import { mergeStatic } from './merge.js';
import { lam } from './models.js';

/** where one hangs: the wall's face in cells, the way off it, the height, what it reads, and the trigger that turns it on by one */
export const COUNTERS = Object.freeze({
  C1E1M01: { at: [40.5, 28], n: [0, -1], y: 1.62, reads: 212, by: 'counted' },
  // and by the scales of the fish market: this time you see who turns it. The same number, and what it counts is lots
  C1E1M03: { at: [53, 24.72], n: [-1, 0], y: 2.1, reads: 212, by: 'weighed', word: 'LOTS' },
  C2M23: { at: [60.5, 30], n: [0, -1], y: 1.62, reads: 213 },
});
const WHEEL = 0.215,
  SLOT = 0.082; // half the height of the slot: one number shows, and the edges of its neighbours

/** a wheel with its ten numbers round it; `turn` radians bring `d` to the front */
function wheel(d) {
  const g = new THREE.Group(),
    white = lam({ color: 0xf2e6c4, emissive: 0x4a4434 }),
    ink = lam({ color: 0x14100e });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL, WHEEL, 0.15, 30).rotateZ(Math.PI / 2), white);
  g.add(drum);
  for (const k of d) {
    const face = new THREE.Group();
    lettering(face, String(k), ink, 0, -WHEEL - 0.003, 0.029);
    face.rotation.x = -(k * Math.PI * 2) / 10;
    g.add(face);
  }
  mergeStatic(g);
  return g;
}
/** the brass box itself, its slot open: `word` on the arch over it. Its pieces are left apart: whoever hangs it merges it, and it comes apart into them (decor.js) */
export function counterCase(word) {
  // built facing -z, as the lettering is
  const g = new THREE.Group(),
    brass = lam({ color: 0xc8923a, emissive: 0x2a1a08 }),
    old = lam({ color: 0x7a5426 }),
    dark = lam({ color: 0x15121a }),
    cream = lam({ color: 0xf4e4b8, emissive: 0x3a3220 }),
    box = (w, h, d, m, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      g.add(o);
    };
  box(1.04, 0.74, 0.05, old, 0, 0.02, 0.17); // the plate on the wall
  for (const s of [-1, 1]) {
    box(0.92, 0.26 - SLOT, 0.38, brass, 0, s * (0.13 + SLOT / 2), -0.02);
    box(0.78, 0.02, 0.03, old, 0, s * (SLOT + 0.012), -0.215);
  }
  for (const s of [-1, 1]) box(0.1, 0.46, 0.34, brass, s * 0.41, 0, 0);
  // the rivets of an office that meant to last
  for (const x of [-0.4, 0.4]) for (const y of [-0.21, 0.21]) box(0.035, 0.035, 0.02, old, x, y, -0.215);
  box(0.72, 0.42, 0.02, dark, 0, 0, 0.14);
  for (const x of [-0.12, 0.12]) box(0.03, SLOT * 2, 0.03, old, x, 0, -0.208);
  // the arch over it with its name, a bell on top, a lever at the side
  box(1.0, 0.19, 0.08, dark, 0, 0.36, -0.02);
  for (const y of [0.265, 0.455]) box(1.04, 0.022, 0.1, brass, 0, y, -0.02);
  lettering(g, word, cream, 0.36, -0.062, 0.0152);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), brass);
  dome.position.set(0, 0.47, 0);
  g.add(dome);
  for (const [x, y] of [[-0.47, 0.3], [0.47, 0.3], [-0.47, -0.3], [0.47, -0.3]]) box(0.05, 0.05, 0.06, brass, x, y, 0.13); // prettier-ignore
  return g;
}
/** the wheels and the lever behind the case, on their own: they turn */
export function makeCounter(reads, turns = false) {
  const g = new THREE.Group(),
    brass = lam({ color: 0xc8923a, emissive: 0x2a1a08 });
  const lever = new THREE.Group(),
    rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6).translate(0, 0.15, 0), brass),
    knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.32, 0), lam({ color: 0x8a1a14 }));
  lever.add(rod, knob);
  lever.position.set(-0.5, -0.05, -0.02);
  g.add(lever);
  const digits = String(reads).split('').map(Number),
    wheels = digits.map((d, i) => {
      const last = i === digits.length - 1,
        w = wheel(last ? [(d + 9) % 10, d, (d + 1) % 10, (d + 2) % 10] : [(d + 9) % 10, d, (d + 1) % 10]);
      w.position.x = -(i - 1) * 0.24; // read from -z: the first is at +x
      w.rotation.x = (d * Math.PI * 2) / 10;
      g.add(w);
      return { w, d };
    });
  g.userData.dressing = true;
  g.traverse((o) => (o.userData.dressing = true));
  return {
    group: g,
    /** `since` = seconds since it turned, null while it has not */
    update(since) {
      if (!turns) return;
      const { w, d } = wheels[2],
        t = since == null ? 0 : Math.max(0, since),
        k = Math.min(1, t / 0.55),
        click = since == null ? 0 : t >= 0.55 ? 1 + 0.1 * Math.exp(-(t - 0.55) * 9) * Math.cos((t - 0.55) * 38) : k * k * k; // it hesitates, goes over, and shakes on its stop
      w.rotation.x = ((d + click) * Math.PI * 2) / 10;
      lever.rotation.x = since == null ? 0 : -0.9 * Math.sin(Math.min(1, t / 0.8) * Math.PI);
    },
  };
}
/** the counter of this map, hung, or null: { case (still, merged), group (what turns), update, item (its name among what breaks) } */
export function hangCounter(map, decor = null) {
  const C = COUNTERS[map.id];
  if (!C) return null;
  const v = makeCounter(C.reads, !!C.by),
    S = map.cell,
    floor = map.floor(Math.floor(C.at[0] + C.n[0] * 0.5), Math.floor(C.at[1] + C.n[1] * 0.5));
  v.group.position.set(C.at[0] * S + C.n[0] * 0.26, floor + C.y, C.at[1] * S + C.n[1] * 0.26);
  v.group.rotation.y = Math.atan2(-C.n[0], -C.n[1]);
  v.group.scale.setScalar(1.3);
  v.group.updateMatrixWorld(true);
  const box = counterCase(C.word ?? 'PASSENGERS'),
    still = new THREE.Group();
  box.position.copy(v.group.position);
  box.rotation.copy(v.group.rotation);
  box.scale.copy(v.group.scale);
  const item = decor?.items.get(decor.tag(box, 'counter', { n: C.n })) ?? null;
  still.add(box);
  mergeStatic(still);
  still.traverse((o) => (o.userData.dressing = true));
  return {
    ...v,
    still,
    by: C.by ?? null,
    update(since) {
      if (item?.hp <= 0)
        v.group.visible = false; // (it has been shot off its wall)
      else v.update(since);
    },
  };
}
