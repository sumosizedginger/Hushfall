// THE COUNTING BOARD (2026-12-23, Customs Hall). Every ship that ever came to Port Marrow was counted here, and nobody told the machine to stop. RECEIVED reads
// 213 as Ines lands (the box at the ferry gate had her: paxcounter.js), and each doorway she walks through counts her as somebody new. PROCESSED reads the
// notice's 424, and goes DOWN by one for every graft that falls. The boxes at the doors show the first number too, all on one shaft.
// Drawn only: the numbers are the simulation's (the map's `count-…` triggers and its kills), so a save remembers them.
// Everything of it breaks (the owner, 2026-12-24): a box comes apart, and a half of the great board drops its three wheels, which go down the hall over whoever is
// in their way (engine/rollers.js says where they are; this draws them there).
import * as THREE from 'three';
import { lettering } from './models_quay.js';
import { Kit } from './props_quay.js';
import { counterCase } from './paxcounter.js';
import { mergeStatic } from './merge.js';
import { bas } from './models.js';
import { fallOf } from '../engine/falls.js';
import { laneOf, rollersOf } from '../engine/rollers.js';

const TAU = Math.PI * 2;
export const TALLY = Object.freeze({
  C1E1M02: {
    received: 213,
    processed: 424,
    by: 'count-',
    // the big one: the wall's face in metres, its middle
    board: { x: 71, y: 7.55, z: 60 },
    // the boxes: the wall's face in cells, the way off it
    boxes: [
      { at: [9.5, 36], n: [0, -1] },
      { at: [17, 42.5], n: [1, 0] },
      { at: [23, 42.5], n: [1, 0] },
      { at: [34.5, 28], n: [0, -1] },
      { at: [38, 19.5], n: [1, 0] },
      { at: [49, 15.5], n: [1, 0] },
    ],
  },
});
const R = 1.62, // the big drums; everything else is this one made smaller
  WIDE = 1.1,
  GAP = 1.24;

/** the ten numbers round a drum, and the drum: one pair of shapes for every wheel in the building */
function shapes() {
  const ink = new THREE.Group(),
    m = bas({ color: 0x15110f });
  for (let k = 0; k < 10; k++) {
    const face = new THREE.Group();
    lettering(face, String(k), m, 0, -R - 0.012, R * 0.135);
    face.rotation.x = -(k * TAU) / 10;
    ink.add(face);
  }
  const drum = new THREE.CylinderGeometry(R, R, WIDE, 40).rotateZ(Math.PI / 2);
  return { ink: mergeStatic(ink)[0].geometry, drum };
}

/** where each wheel stands for a number that may be between two: units roll, the others wait until the one before them goes over */
export function wheelsOf(v, n = 3) {
  const out = [];
  for (let p = n - 1; p >= 0; p--) {
    const q = v / 10 ** p,
      b = Math.floor(q + 1e-9),
      f = Math.max(0, q - b),
      lag = 1 - 1 / 10 ** p;
    out.push((b % 10) + (p ? Math.max(0, (f - lag) * 10 ** p) : f));
  }
  return out;
}

/** the three wheels as what is left of them: staves and hoops, standing at the origin until they are needed (fallsview.js) */
function wheelWreck(key) {
  const k = new Kit(),
    g = new THREE.Group();
  for (const q of [-1, 0, 1]) {
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10;
      k.box('plain', WIDE, 0.07, 1, i % 2 ? 0xc8b888 : 0xb8a878, [q * GAP, R + Math.cos(a) * (R - 0.04), Math.sin(a) * (R - 0.04)], [a, 0, 0]);
      if (i % 2) k.bar('plain', [q * GAP, R, 0], [q * GAP, R + Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92], 0.09, 0x3a3e44);
    }
    k.add('plain', new THREE.CylinderGeometry(0.2, 0.2, WIDE + 0.1, 10).rotateZ(Math.PI / 2), 0x3a3e44, [q * GAP, R, 0]);
  }
  g.add(...k.group().children);
  g.traverse((o) => o.isMesh && ((o.userData.prop = 'wreck:' + key), (o.userData.solid = true)));
  const out = mergeStatic(g);
  for (const m of out) m.visible = false;
  return { g, out };
}

export function hangTally(map, decor = null) {
  const C = TALLY[map.id];
  if (!C) return null;
  const group = new THREE.Group(),
    still = new THREE.Group(),
    S = map.cell,
    sets = [], // { at: Matrix4 of a number's middle, facing -z in its own space; what: 0 received, 1 processed }
    halves = rollersOf(map),
    wreck = {},
    place = (x, y, z, yaw, k, what, more = {}) =>
      sets.push({
        what,
        ...more,
        at: new THREE.Matrix4()
          .makeRotationY(yaw)
          .setPosition(x, y, z)
          .multiply(new THREE.Matrix4().makeScale(k, k, k)),
      });
  {
    // the board: built facing -z, turned to look down the hall
    const { x, y, z } = C.board,
      k = new Kit(),
      g = new THREE.Group(),
      brass = 0xc8923a,
      iron = 0x262a30,
      half = 5.1,
      slot = 0.66,
      cream = bas({ color: 0xffe2a0 });
    // each half a frame of its own round its three wheels: it goes when they do. (s = 1: RECEIVED)
    for (const s of [-1, 1]) {
      const H = new Kit(),
        key = halves[s > 0 ? 0 : 1]?.key,
        half2 = half - 0.3,
        mid = s * (0.3 + half2 / 2);
      H.box('plain', half2, 0.62, 0.3, iron, [mid, 1.0, -0.15]);
      H.box('plain', half2, 0.4, 0.42, iron, [mid, -0.88, -0.2]);
      H.box('plain', 0.5, 2.36, 0.46, iron, [s * (half - 0.2), 0.1, -0.22]);
      for (const u of [-1, 1]) {
        H.box('plain', half2 + 0.15, 0.09, 0.52, brass, [mid + s * 0.07, u > 0 ? 1.32 : -1.1, -0.24]);
        H.box('plain', half2 - 0.4, 0.05, 0.46, brass, [mid - s * 0.2, u * slot + u * 0.01, -0.22]);
        for (let i = 0; i < 6; i++)
          H.ball('plain', 0.045, 0x8a6228, [s * (0.5 + i * ((half - 0.8) / 5)), u > 0 ? 1.2 : -0.98, u > 0 ? -0.31 : -0.42], [1, 1, 0.5], 6);
      }
      for (const o of [-1, 0, 1, 2]) H.box('plain', GAP - WIDE + 0.04, slot * 2, 0.4, brass, [s * 2.45 + (o - 0.5) * GAP, 0, -0.18]);
      const word = new THREE.Group();
      lettering(word, s > 0 ? 'RECEIVED' : 'PROCESSED', cream, 0, 0, 0.084);
      word.position.set(s * 2.45, 0.98, -0.306);
      const part = H.group();
      part.add(word);
      if (key) part.traverse((o) => o.isMesh && ((o.userData.prop = key), (o.userData.solid = true)));
      g.add(part);
      if (key) {
        const w = wheelWreck(key);
        group.add(w.g);
        wreck[key] = w.out;
      }
    }
    k.box('plain', 0.62, 1.3, 0.44, iron, [0, 0, -0.2]);
    // the works in the middle: a wheel that turned for ninety years, and what has grown through it
    k.add('plain', new THREE.TorusGeometry(0.42, 0.07, 6, 18), brass, [0, 0, -0.46]);
    for (let i = 0; i < 6; i++) k.bar('plain', [0, 0, -0.46], [Math.cos((i * TAU) / 6) * 0.42, Math.sin((i * TAU) / 6) * 0.42, -0.46], 0.05, brass);
    k.ball('glow', 0.13, 0x3fffe0, [0, 0, -0.48]);
    for (const s of [-1, 1]) {
      // prettier-ignore
      k.tube('plain', [[0, 0.1, -0.45], [s * 0.5, 0.75, -0.42], [s * 1.6, 0.85, -0.38], [s * 2.9, 1.3, -0.3], [s * 4.2, 1.42, -0.1]],
        (t) => 0.075 - 0.045 * t, 0x5a2444, 14, 6);
      k.tube('plain', [[0, -0.1, -0.45], [s * 0.4, -0.7, -0.45], [s * 1.9, -0.8, -0.42], [s * 3.4, -1.12, -0.3]], (t) => 0.06 - 0.035 * t, 0x5a2444, 12, 6); // prettier-ignore
    }
    g.add(...k.group().children);
    g.position.set(x, y, z);
    g.rotation.y = Math.PI;
    still.add(g);
    // (a viewer in the hall reads left to right toward +x)
    place(x - 2.45, y, z + 0.3 - R, Math.PI, 1, 0, { rolls: halves[0] });
    place(x + 2.45, y, z + 0.3 - R, Math.PI, 1, 1, { rolls: halves[1] });
  }
  for (const B of C.boxes) {
    const cx = Math.floor(B.at[0] + B.n[0] * 0.5),
      cz = Math.floor(B.at[1] + B.n[1] * 0.5),
      yaw = Math.atan2(-B.n[0], -B.n[1]),
      p = [B.at[0] * S + B.n[0] * 0.26, map.floor(cx, cz) + 1.62, B.at[1] * S + B.n[1] * 0.26],
      o = counterCase('PERSONS');
    o.position.set(...p);
    o.rotation.y = yaw;
    o.scale.setScalar(1.3);
    still.add(o);
    place(...p, yaw, (0.215 * 1.3) / R, 0, { item: decor?.items.get(decor.tag(o, 'counter', { n: B.n })) });
  }
  mergeStatic(still);
  still.traverse((o) => (o.userData.dressing = true));
  group.add(still);
  const { ink, drum } = shapes(),
    n = sets.length * 3,
    mk = (g, m) => {
      const I = new THREE.InstancedMesh(g, m, n);
      I.frustumCulled = false;
      I.userData.dressing = I.userData.swing = true; // (it moves: it is not in the baked light)
      group.add(I);
      return I;
    },
    white = mk(drum, bas({ color: 0xd8c896 })),
    marks = mk(ink, bas({ color: 0x15110f })),
    now = [null, null],
    turn = new THREE.Matrix4(),
    move = new THREE.Matrix4(),
    out = new THREE.Matrix4();
  const draw = () => {
    sets.forEach((s, i) => {
      const at = s.roll;
      wheelsOf(s.stopped ?? now[s.what]).forEach((d, q) => {
        out.copy(s.at);
        if (at) out.setPosition(at.x, at.y, at.z);
        out.multiply(move.makeTranslation(-(q - 1) * GAP, 0, 0)).multiply(turn.makeRotationX((d * TAU) / 10 - (at?.turn ?? 0)));
        if (s.gone) out.makeScale(0, 0, 0);
        white.setMatrixAt(i * 3 + q, out);
        marks.setMatrixAt(i * 3 + q, out);
      });
    });
    white.instanceMatrix.needsUpdate = marks.instanceMatrix.needsUpdate = true;
  };
  const read = (w) => [
    C.received + Object.entries(w?.triggerState ?? {}).filter(([id, t]) => id.startsWith(C.by) && t.fired).length,
    Math.max(0, C.processed - (w?.stats?.kills ?? 0)),
  ];
  return {
    group,
    now,
    read,
    wreck,
    /** the wheels go where the world says, a number in a third of a second (faster when they are far behind); a loaded save finds them there */
    update(w, dt, alpha = 1) {
      const to = read(w);
      let moved = now[0] === null;
      for (const s of sets) {
        if (s.gone) continue;
        if (s.item?.hp <= 0) s.gone = moved = true; // the box they were in is in pieces
        const f = s.rolls && fallOf(w, s.rolls.key);
        if (f?.at == null) continue;
        // off its wall and down the hall
        const lane = laneOf(map, s.rolls),
          k = Math.max(0, Math.min(lane.length - 1, w.tick - f.at + alpha - 1)),
          a = lane[Math.floor(k)],
          b = lane[Math.min(lane.length - 1, Math.floor(k) + 1)],
          u = k % 1;
        s.stopped ??= now[s.what] ?? to[s.what];
        s.roll = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, turn: a.turn + (b.turn - a.turn) * u };
        s.gone = f.down != null;
        moved = true;
      }
      to.forEach((v, i) => {
        if (now[i] === null) now[i] = v;
        const d = v - now[i];
        if (!d) return;
        const s = Math.min(Math.abs(d), dt * Math.max(3, Math.abs(d) * 3));
        now[i] = Math.abs(d) - s < 1e-4 ? v : now[i] + Math.sign(d) * s;
        moved = true;
      });
      if (moved) draw();
    },
  };
}
