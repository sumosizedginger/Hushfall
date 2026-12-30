// THE PARTS OF THE GUNS AND THE SPECIAL AMMUNITION, as they lie there to be found. Until 2026-12-29 neither had a shape: the double barrel at the top of the
// lighthouse was air one walked into. Each part is the thing itself, cut off its gun, with a brass tag on a string: somebody handed it in, or meant to come back for it.
// The tins say by their paint WHAT is in them (the load) and by what stands out of them WHOSE it is (the gun). Render only.
import * as THREE from 'three';
import { AMMO_LOADS } from '../engine/defs.js';
import { Kit } from './props_quay.js';

const BRASS = 0xc8963c,
  STEEL = 0x8a929c,
  DARK = 0x3a3e46,
  COPPER = 0xc06a38,
  OAK = 0x7a4a2a,
  CREAM = 0xe6dabc,
  RED = 0xb8342a,
  TAU = Math.PI * 2;
const tint = (hex, k) => new THREE.Color(hex).multiplyScalar(k).toArray(),
  /** round things catch the light along their top */
  sheen = (hex) => (_x, y) => tint(hex, 0.8 + 1.2 * Math.max(-0.2, Math.min(0.5, y * 3)));
/** a body turned about its own long axis, that axis along x: [[along, radius], ...] */
const turned = (k, profile, color, at = [0, 0, 0], n = 16) =>
  k.add(
    'plain',
    new THREE.LatheGeometry(
      profile.map(([x, r]) => new THREE.Vector2(r, x)),
      n,
    ),
    color,
    at,
    [0, 0, -Math.PI / 2],
  );
const ring = (k, r, t, color, at, rot = [0, Math.PI / 2, 0], n = 20) => k.add('plain', new THREE.TorusGeometry(r, t, 7, n), color, at, rot);
const rod = (k, r, long, color, at, rot = [0, 0, Math.PI / 2], n = 10) => k.add('plain', new THREE.CylinderGeometry(r, r, long, n), color, at, rot);
const cone = (k, r, long, color, at, rot = [0, 0, -Math.PI / 2], n = 12) => k.add('plain', new THREE.ConeGeometry(r, long, n), color, at, rot);

/** the tag: brass, on a loop of string, with a number stamped in it */
function tag(k, [x, y, z]) {
  k.tube(
    'plain',
    [
      [x, y, z],
      [x + 0.05, y + 0.07, z + 0.05],
      [x + 0.1, y + 0.01, z + 0.1],
    ],
    0.006,
    CREAM,
    8,
    5,
  );
  k.add('plain', new THREE.CylinderGeometry(0.05, 0.05, 0.01, 16), BRASS, [x + 0.12, y - 0.04, z + 0.12], [Math.PI / 2 - 0.25, 0, 0.5]);
  for (const u of [-0.016, 0.008]) k.box('plain', 0.006, 0.034, 0.014, 0x4a3218, [x + 0.12 + u, y - 0.04, z + 0.124], [-0.25, 0, 0.5]);
}

const PARTS = {
  // two short barrels off a coach gun, side by side in their breech ring, a strip of oak under them
  doublebarrel(k) {
    for (const z of [-0.047, 0.047]) {
      turned(
        k,
        [
          [-0.26, 0.052],
          [-0.2, 0.052],
          [-0.19, 0.045],
          [0.24, 0.04],
          [0.25, 0.046],
          [0.27, 0.046],
          [0.27, 0.031],
          [0.12, 0.031],
        ],
        sheen(0x5c6672),
        [0, 0.2, z],
      );
      ring(k, 0.05, 0.011, BRASS, [-0.2, 0.2, z]);
      ring(k, 0.045, 0.008, BRASS, [0.06, 0.2, z]);
    }
    k.bar('plain', [-0.2, 0.236, 0], [0.26, 0.236, 0], 0.016, DARK);
    k.ball('plain', 0.013, BRASS, [0.245, 0.252, 0]);
    k.add('wood', new THREE.CapsuleGeometry(0.055, 0.2, 5, 12), OAK, [-0.03, 0.148, 0], [0, 0, Math.PI / 2], [0.72, 1, 1.25]);
    tag(k, [-0.22, 0.2, 0.09]);
  },
  // the motor: a finned casing, copper in its window, a fan at one end and the driving wheel at the other
  spinup(k) {
    turned(
      k,
      [
        [-0.17, 0],
        [-0.17, 0.07],
        [-0.14, 0.108],
        [0.1, 0.108],
        [0.14, 0.066],
        [0.15, 0],
      ],
      sheen(0x466a62),
      [0, 0.2, 0],
      20,
    );
    for (let i = 0; i < 7; i++) ring(k, 0.113, 0.007, 0x2f4a44, [-0.12 + i * 0.034, 0.2, 0], [0, Math.PI / 2, 0], 22);
    for (const a of [0.4, 2.2])
      k.add('plain', new THREE.CapsuleGeometry(0.026, 0.12, 4, 8), COPPER, [-0.02, 0.2 + 0.1 * Math.sin(a), 0.1 * Math.cos(a)], [0, 0, Math.PI / 2]);
    rod(k, 0.017, 0.16, STEEL, [0.2, 0.2, 0]);
    // the wheel, with its teeth and the holes that make it light
    ring(k, 0.085, 0.017, BRASS, [0.225, 0.2, 0]);
    k.add('plain', new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12), BRASS, [0.225, 0.2, 0], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      k.bar('plain', [0.225, 0.2, 0], [0.225, 0.2 + 0.08 * Math.cos(a), 0.08 * Math.sin(a)], 0.018, BRASS);
    }
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18;
      k.box('plain', 0.028, 0.018, 0.014, 0xe0b050, [0.225, 0.2 + 0.105 * Math.cos(a), 0.105 * Math.sin(a)], [a, 0, 0]);
    }
    // its feet, and two leads with nothing on the end of them
    for (const x of [-0.1, 0.07])
      (k.tube(
        'plain',
        [
          [x, 0.13, -0.1],
          [x, 0.045, -0.115],
          [x, 0.04, -0.15],
        ],
        0.014,
        DARK,
        6,
        6,
      ),
        k.tube(
          'plain',
          [
            [x, 0.13, 0.1],
            [x, 0.045, 0.115],
            [x, 0.04, 0.15],
          ],
          0.014,
          DARK,
          6,
          6,
        ));
    for (const [z, c] of [
      [-0.03, RED],
      [0.03, 0x2a2622],
    ])
      k.tube(
        'plain',
        [
          [-0.15, 0.25, z],
          [-0.23, 0.29, z * 2],
          [-0.27, 0.19, z * 3],
          [-0.24, 0.1, z * 4],
        ],
        0.009,
        c,
        12,
        6,
      );
    tag(k, [-0.05, 0.3, 0.03]);
  },
  // two porcelain insulators, joined by a chain of copper, and a spark still sitting between them
  longchain(k) {
    for (const s of [-1, 1]) {
      k.add(
        'plain',
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.07, 0],
            [0.075, 0.03],
            [0.04, 0.05],
            [0.082, 0.085],
            [0.045, 0.11],
            [0.07, 0.145],
            [0.035, 0.17],
            [0.035, 0.2],
            [0, 0.2],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          18,
        ),
        (_x, y) => tint(0xe8e4d8, 0.75 + 1.4 * y),
        [s * 0.19, 0.03, 0],
      );
      k.ball('plain', 0.035, BRASS, [s * 0.19, 0.255, 0], [1, 1, 1], 12);
    }
    for (let i = 0; i < 9; i++) {
      const u = i / 8,
        x = -0.17 + 0.34 * u,
        y = 0.26 - 0.13 * Math.sin(Math.PI * u);
      ring(k, 0.026, 0.008, i % 2 ? COPPER : 0xe08850, [x, y, 0], [i % 2 ? Math.PI / 2 : 0, 0, 0.6 * Math.cos(Math.PI * u)], 12);
    }
    k.tube(
      'glow',
      [
        [-0.16, 0.3, 0],
        [-0.08, 0.36, 0.03],
        [-0.02, 0.31, -0.03],
        [0.05, 0.38, 0.02],
        [0.1, 0.32, -0.02],
        [0.16, 0.3, 0],
      ],
      0.008,
      0x9ff0ff,
      20,
      5,
    );
    tag(k, [0.19, 0.2, 0.05]);
  },
  // the head of a bolt, with four barbs swept back
  barbed(k) {
    rod(k, 0.026, 0.34, sheen(STEEL), [-0.08, 0.16, 0]);
    cone(k, 0.055, 0.17, sheen(0xb4bcc6), [0.17, 0.16, 0]);
    ring(k, 0.032, 0.011, BRASS, [0.07, 0.16, 0]);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + TAU / 8,
        out = (r) => [0.16 + r * Math.cos(a), r * Math.sin(a)];
      const [y0, z0] = out(0.03),
        [y1, z1] = out(0.13);
      k.tube(
        'plain',
        [
          [0.13, y0, z0],
          [0.06, (y0 + y1) / 2, (z0 + z1) / 2],
          [-0.05, y1, z1],
        ],
        (t) => 0.018 * (1 - t) + 0.002,
        0xa4acb6,
        8,
        6,
      );
    }
    for (let i = 0; i < 5; i++) ring(k, 0.028, 0.007, 0x8a6a48, [-0.2 + i * 0.014, 0.16, 0], [0, Math.PI / 2, 0], 12);
    tag(k, [-0.2, 0.17, 0.02]);
  },
  // a jar of something that glows, in a cage of wire
  phosphor(k) {
    k.add(
      'glow',
      new THREE.LatheGeometry(
        [
          [0, 0.03],
          [0.085, 0.03],
          [0.095, 0.06],
          [0.095, 0.2],
          [0.05, 0.25],
          [0, 0.25],
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        18,
      ),
      (_x, y) => tint(0xc8ff9a, 0.55 + 2 * y),
    );
    k.add('plain', new THREE.CylinderGeometry(0.045, 0.04, 0.07, 12), 0x9a6a40, [0, 0.29, 0]);
    for (const y of [0.05, 0.14, 0.21]) ring(k, 0.104, 0.007, DARK, [0, y, 0], [Math.PI / 2, 0, 0], 20);
    for (let i = 0; i < 6; i++) {
      const c = Math.cos((i * TAU) / 6),
        s = Math.sin((i * TAU) / 6);
      k.tube(
        'plain',
        [
          [0.104 * c, 0.02, 0.104 * s],
          [0.106 * c, 0.2, 0.106 * s],
          [0.05 * c, 0.27, 0.05 * s],
        ],
        0.007,
        DARK,
        8,
        5,
      );
    }
    k.tube(
      'plain',
      [
        [-0.1, 0.2, 0],
        [-0.08, 0.36, 0],
        [0.08, 0.36, 0],
        [0.1, 0.2, 0],
      ],
      0.008,
      DARK,
      12,
      5,
    );
    tag(k, [0.1, 0.22, 0.02]);
  },
  // the nose of a shell with a clock in it
  airburst(k) {
    turned(
      k,
      [
        [-0.14, 0],
        [-0.14, 0.09],
        [-0.02, 0.105],
        [0.06, 0.09],
        [0.15, 0.045],
        [0.19, 0.03],
        [0.2, 0],
      ],
      sheen(0x6a5a4e),
      [0, 0.18, 0],
      20,
    );
    ring(k, 0.1, 0.014, BRASS, [0.03, 0.18, 0], [0, Math.PI / 2, 0], 24);
    for (let i = 0; i < 12; i++)
      k.box(
        'plain',
        0.03,
        0.022,
        0.006,
        i % 3 ? 0x4a3218 : RED,
        [0.03, 0.18 + 0.115 * Math.cos((i * TAU) / 12), 0.115 * Math.sin((i * TAU) / 12)],
        [(i * TAU) / 12, 0, 0],
      );
    k.add('plain', new THREE.ConeGeometry(0.03, 0.07, 12), RED, [0.22, 0.18, 0], [0, 0, -Math.PI / 2]);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.785;
      k.tube(
        'plain',
        [
          [-0.1, 0.18 + 0.08 * Math.cos(a), 0.08 * Math.sin(a)],
          [-0.2, 0.18 + 0.12 * Math.cos(a), 0.12 * Math.sin(a)],
        ],
        (t) => 0.02 - 0.008 * t,
        STEEL,
        3,
        6,
      );
    }
    tag(k, [-0.05, 0.27, 0.05]);
  },
};

/** what stands out of a tin: [how many, (k, x, y, z, the colour of the load, its place)] */
const ROUNDS = {
  scattergun: [7, (k, x, y, z, c) => (rod(k, 0.036, 0.13, c, [x, y + 0.04, z], [0, 0, 0]), rod(k, 0.039, 0.022, BRASS, [x, y + 0.112, z], [0, 0, 0], 12))],
  rivet: [12, (k, x, y, z, c) => (rod(k, 0.012, 0.14, STEEL, [x, y + 0.03, z], [0, 0, 0], 8), k.ball('plain', 0.025, c, [x, y + 0.105, z], [1, 0.7, 1], 10))],
  carbine: [12, (k, x, y, z, c) => (rod(k, 0.019, 0.1, BRASS, [x, y + 0.03, z], [0, 0, 0], 10), cone(k, 0.018, 0.07, c, [x, y + 0.115, z], [0, 0, 0], 10))],
  harpoon: [4, (k, x, y, z, c) => (rod(k, 0.013, 0.26, STEEL, [x, y + 0.08, z], [0, 0, 0], 8), cone(k, 0.034, 0.1, c, [x, y + 0.26, z], [0, 0, 0], 8))],
  flare: [5, (k, x, y, z, c) => (rod(k, 0.034, 0.2, CREAM, [x, y + 0.06, z], [0, 0, 0], 12), rod(k, 0.037, 0.05, c, [x, y + 0.17, z], [0, 0, 0], 12))],
};
/** a round tin with its lid off, a band in the paint of the load, the rounds standing in it */
function tin(k, load, gun) {
  const c = AMMO_LOADS[load].color,
    [n, one] = ROUNDS[gun],
    R = 0.15;
  k.add(
    'plain',
    new THREE.LatheGeometry(
      [
        [0, 0.01],
        [R, 0.01],
        [R + 0.006, 0.02],
        [R, 0.03],
        [R, 0.17],
        [R + 0.008, 0.18],
        [R - 0.008, 0.18],
        [R - 0.01, 0.12],
        [0, 0.12],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      24,
    ),
    (_x, y) => tint(0x56604e, 0.75 + 2 * y),
  );
  k.add('plain', new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.07, 24, 1, true), c, [0, 0.095, 0]);
  for (let i = 0; i < n; i++) {
    const inner = n > 7 ? 4 : n > 4 ? 1 : 0,
      on = i < inner,
      a = ((on ? i : i - inner) * TAU) / (on ? inner : n - inner) + (on ? 0.4 : 0),
      r = on ? (inner > 1 ? 0.045 : 0) : 0.1;
    one(k, r * Math.cos(a), 0.13 + 0.008 * (i % 3), r * Math.sin(a), c);
  }
  // the lid leans on it
  k.add('plain', new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.022, 24), tint(0x56604e, 1.25), [0.2, 0.14, 0.03], [0, 0, -1.15]);
  if (load === 'slag')
    for (let i = 0; i < 9; i++)
      k.ball('glow', 0.013, 0xffa040, [(R + 0.008) * Math.cos(i * 0.7), 0.045 + 0.012 * (i % 3), (R + 0.008) * Math.sin(i * 0.7)], [1, 1, 1], 6);
  if (load === 'rime')
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45 + 0.2 * (i % 3);
      cone(
        k,
        0.014,
        0.05 + 0.03 * (i % 3),
        0xdff4ff,
        [(R - 0.004) * Math.cos(a), 0.2, (R - 0.004) * Math.sin(a)],
        [0.5 * Math.sin(a), 0, -0.5 * Math.cos(a)],
        5,
      );
    }
  if (load === 'pen') for (const y of [0.05, 0.14]) ring(k, R + 0.005, 0.006, BRASS, [0, y, 0], [Math.PI / 2, 0, 0], 26);
}

/** a part (`mod_...`) or a tin (`ld_..._...`), with the spark over it every find of weight has */
export function makePickupPart(kind) {
  const k = new Kit(),
    [what, a, b] = kind.split('_');
  if (what === 'mod') PARTS[a](k);
  else tin(k, a, b);
  k.add('glow', new THREE.IcosahedronGeometry(what === 'mod' ? 0.05 : 0.035, 0), what === 'mod' ? 0xffe08a : AMMO_LOADS[a].color, [
    0,
    what === 'mod' ? 0.52 : 0.5,
    0,
  ]);
  const g = k.group();
  if (what === 'mod') g.scale.setScalar(1.25);
  return g;
}
