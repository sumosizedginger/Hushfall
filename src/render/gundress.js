// WHAT EACH GUN WEARS (2026-12-27; the pieces are fittings.js). Every gun gets a finished back and top, since that is the side its owner sees, and one thing
// that is its own and nobody else's. Called by the gun's maker while the gun is in a hand; one lying on the floor goes without. What moves is handed back on
// the rig: `spinner` (a wheel that turns with the firing), `loose` (what swings), and gunaction.js moves it.
import * as THREE from 'three';
import { band, loft, slab, turned } from './gunshop.js';
import { carve, coil, flat, handwheel, lash, onStock, ribs, rose, stud, tails, tally, wire } from './fittings.js';

const PI = Math.PI,
  box = (K, g, cell, [w, h, d], at, rx = 0) => {
    const m = K.G(new THREE.BoxGeometry(w, h, d), cell);
    m.position.set(...at);
    m.rotation.x = rx;
    g.add(m);
    return m;
  };

/** a strap round the back edge of a receiver: `pts` = that part of its outline, low to high, [z, y] */
function bind(K, g, pts, xs, w, cell) {
  const cz = pts.reduce((n, p) => n + p[0], 0) / pts.length - 0.08,
    go = (n) =>
      pts.map(([z, y]) => {
        const l = Math.hypot(z - cz, y);
        return [z + ((z - cz) / l) * n, y + (y / l) * n];
      });
  for (const x of xs) g.add(slab(K, cell, [...go(0.003), ...go(-0.008).reverse()], w, { r: 0.0016, x }));
}

/** signal enamel in two bands on the barrel, a ribbed top, a bolted brass back, a stitched pad where the cheek lies */
export function dressFlare(K, g, stock) {
  const paint = (color) => new THREE.MeshLambertMaterial({ color, emissive: 0x1c0c06 });
  for (const [z, m] of [
    [-0.243, paint(0xb03420)],
    [-0.279, paint(0xe6dcc4)],
    [-0.315, paint(0xb03420)],
  ]) {
    const r = 0.0662 + (0.012 * (z - 0.01)) / 0.62,
      c = K.G(new THREE.CylinderGeometry(r - 0.0006, r, 0.036, 24, 1, true), 2, m);
    m.userData.atlas = 'none';
    c.rotation.x = -PI / 2;
    c.position.z = z;
    g.add(c);
  }
  ribs(K, g, { z0: -0.1, z1: 0.055, y: 0.0765, w: 0.05, n: 9, h: 0.006, cell: 2 });
  g.add(
    slab(
      K,
      2,
      [
        [0.176, -0.044],
        [0.188, -0.04],
        [0.188, 0.026],
        [0.176, 0.03],
      ],
      0.15,
      { r: 0.003 },
    ),
  ); // the back plate
  for (const [x, y] of [
    [-0.063, 0.016],
    [0.063, 0.016],
    [-0.063, -0.03],
    [0.063, -0.03],
  ])
    stud(K, g, [x, y, 0.189], 'back', 0.0075, 8);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) stud(K, g, [s * 0.052, 0.0785, 0.125 - i * 0.05], 'up', 0.0048, 3);
  const pad = stock.slice(1, 4).map(([z, y, w, h]) => [z, y + 0.003, w + 0.0035, h + 0.002]);
  pad[0] = [0.235, -0.0, 0.0405, 0.0385];
  pad[2] = [0.4, -0.097, 0.0445, 0.056];
  g.add(loft(K, 14, pad, { grain: [0.05, 0.95] })); // stitched leather
  lash(K, g, pad, 0.243, 0.255, 2, { r: 0.0032 });
  lash(K, g, pad, 0.382, 0.394, 2, { r: 0.0032 });
}

/** a brass tang let into the wrist, engraving on the top and the locks, a laced wrist; the two hammers are cocked and fall */
export function dressScatter(K, g, stock, hammers) {
  for (const s of [-1, 1]) {
    rose(K, g, (u, v) => [s * 0.0776, -0.006 + v, 0.028 - u], 0.05);
    wire(
      K,
      g,
      [
        [s * 0.061, 0.0503, -0.078],
        [s * 0.061, 0.0503, 0.0],
        [s * 0.061, 0.0503, 0.075],
      ],
      0.0013,
      2,
      { n: 2 },
    );
    stud(K, g, [s * 0.052, 0.0485, 0.112], 'up', 0.005, 2);
  }
  g.add(
    loft(
      K,
      2,
      [
        [0.122, 0.047, 0.014, 0.0055],
        [0.15, 0.029, 0.0135, 0.0055],
        [0.175, 0.0125, 0.012, 0.0055],
        [0.225, -0.0085, 0.0095, 0.0045],
        [0.25, -0.0115, 0.005, 0.0035],
      ],
      { steps: 4 },
    ),
  );
  stud(K, g, [0, 0.0195, 0.171], 'up', 0.0055, 8);
  box(K, g, 8, [0.009, 0.006, 0.024], [0, 0.0405, 0.143], 0.6); // the safety, under the thumb
  lash(K, g, stock, 0.262, 0.318, 9, { r: 0.0038, cell: 14 });
  carve(K, g, stock, [
    [
      [0.36, 0.55],
      [0.42, 0.6],
      [0.5, 0.62],
    ],
    [
      [0.36, -0.5],
      [0.42, -0.55],
      [0.5, -0.58],
    ],
  ]);
  tally(K, g, stock, 0.385, 13);
  bind(
    K,
    g,
    [
      [0.06, -0.07],
      [0.13, -0.052],
      [0.152, -0.02],
      [0.15, 0.022],
      [0.128, 0.05],
      [0.085, 0.05],
    ],
    [-0.056, 0.056],
    0.017,
    2,
  );
  for (const h of hammers) {
    const spur = K.G(new THREE.CylinderGeometry(0.0058, 0.0066, 0.017, 12), 2);
    spur.rotation.z = PI / 2;
    spur.position.set(0, 0.0365, 0.04);
    h.add(spur);
  }
}

/** the back of a machine: a domed cap, a valve wheel that spins with the feed, the socket the stock's rods stand in */
export function dressRivet(K, g) {
  g.add(
    loft(
      K,
      15,
      [
        [0.194, 0.002, 0.052, 0.03],
        [0.209, 0.002, 0.05, 0.029],
        [0.222, 0.002, 0.041, 0.022],
        [0.226, 0.002, 0.026, 0.013],
      ],
      { sq: 3.4, steps: 2 },
    ),
  );
  for (const [x, y] of [
    [-0.041, 0.016],
    [0.041, 0.016],
    [-0.041, -0.012],
    [0.041, -0.012],
  ])
    stud(K, g, [x, y, 0.2135], 'back', 0.0062, 2);
  box(K, g, 15, [0.088, 0.036, 0.07], [0, -0.037, 0.215]); // what the stock's two rods stand in
  for (const x of [-0.03, 0.03]) {
    const c = band(K, 2, 0.0095, 0.256, { w: 0.014, y: -0.0327, h: 0.005 });
    c.position.x = x;
    g.add(c);
  }
  bind(
    K,
    g,
    [
      [0.1, -0.0625],
      [0.13, -0.0625],
      [0.2, -0.026],
      [0.2, 0.032],
      [0.18, 0.0525],
      [0.13, 0.0525],
    ],
    [-0.047, 0.047],
    0.013,
    2,
  );
  const wheel = handwheel(K, 0.0225);
  wheel.position.set(0, 0.002, 0.24);
  g.add(
    wheel,
    turned(
      K,
      2,
      [
        [0.004, -0.012],
        [0.0075, -0.012],
        [0.0075, 0.012],
        [0.004, 0.012],
      ],
      0.233,
      0.002,
    ),
  );
  ribs(K, g, { z0: -0.112, z1: 0.1, y: 0.071, w: 0.03, n: 15, h: 0.005 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) stud(K, g, [s * 0.043, 0.0525, -0.115 + i * 0.053], 'up', 0.005, 2);
  wire(
    K,
    g,
    [
      [0.05, 0.03, 0.19],
      [0.075, 0.045, 0.12],
      [0.07, 0.035, 0.0],
      [0.052, 0.02, -0.13],
    ],
    0.006,
    12,
    { sides: 8, n: 26 },
  ); // a copper oil line
  for (const p of [
    [0.05, 0.03, 0.188],
    [0.053, 0.02, -0.128],
  ])
    box(K, g, 2, [0.018, 0.018, 0.018], p);
  return wheel;
}

/** the stock is bleached oak, and somebody had a winter to cut a whale in it; tarred cord at the wrist, ribs on the sliding cover */
export function dressHarpoon(K, g, stock, slide) {
  ribs(K, slide, { z0: -0.12, z1: 0.1, y: 0.064, w: 0.026, n: 14, h: 0.0035, cell: 2 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) stud(K, g, [s * 0.036, 0.0525, -0.1 + i * 0.07], 'up', 0.005, 2);
  lash(K, g, stock, 0.232, 0.285, 8, { r: 0.004 });
  bind(
    K,
    g,
    [
      [0.09, -0.0625],
      [0.12, -0.0625],
      [0.185, -0.03],
      [0.185, 0.03],
      [0.165, 0.0525],
      [0.125, 0.0525],
    ],
    [-0.0405, 0.0405],
    0.011,
    2,
  );
  const whale = [
      [0.345, 0.02],
      [0.352, 0.3],
      [0.375, 0.42],
      [0.405, 0.42],
      [0.435, 0.3],
      [0.462, 0.1],
      [0.478, 0.1],
      [0.49, 0.34],
      [0.496, 0.5],
      [0.498, 0.24],
      [0.512, 0.12],
      [0.496, 0.06],
      [0.482, -0.04],
      [0.462, -0.1],
      [0.43, -0.2],
      [0.39, -0.26],
      [0.355, -0.2],
      [0.345, 0.02],
    ],
    sea = (v, a) => Array.from({ length: 9 }, (_, i) => [0.335 + i * 0.0235, v + a * (i % 2 ? 1 : -1)]);
  carve(
    K,
    g,
    stock,
    [
      whale,
      [
        [0.349, 0.02],
        [0.368, -0.06],
        [0.386, 0.0],
      ],
      [
        [0.4, -0.24],
        [0.41, -0.42],
        [0.424, -0.22],
      ],
      sea(-0.55, 0.05),
      sea(-0.7, 0.04),
    ],
    { r: 0.00125 },
  );
  carve(
    K,
    g,
    stock,
    [
      [
        [0.374, 0.14],
        [0.377, 0.17],
        [0.38, 0.14],
      ],
      [
        [0.36, 0.5],
        [0.352, 0.68],
        [0.342, 0.72],
      ],
      [
        [0.36, 0.5],
        [0.366, 0.7],
        [0.378, 0.74],
      ],
    ],
    { r: 0.0015 },
  );
  tally(K, g, stock, 0.36, 8, { s: 1 });
  stud(K, g, [0, -0.0, 0.1855], 'back', 0.008, 2);
}

/** two glass valves that glow with the charge, the cell's cable, a bolted back */
export function dressArc(K, g) {
  const lit = new THREE.MeshBasicMaterial({ color: 0xffb45a });
  for (const s of [-1, 1]) {
    const v = new THREE.Group(),
      foot = K.G(new THREE.CylinderGeometry(0.012, 0.014, 0.016, 14), 2),
      glass = new THREE.Mesh(new THREE.CapsuleGeometry(0.0092, 0.02, 4, 12), lit),
      cap = K.G(new THREE.CylinderGeometry(0.0045, 0.0095, 0.009, 12), 15);
    glass.position.y = 0.022;
    cap.position.y = 0.042;
    v.add(foot, glass, cap);
    for (const a of [0, 2.1, 4.2]) {
      const w = K.G(new THREE.CylinderGeometry(0.0013, 0.0013, 0.034, 5), 12);
      w.position.set(Math.cos(a) * 0.0112, 0.024, Math.sin(a) * 0.0112);
      v.add(w);
    }
    v.position.set(s * 0.046, 0.044, 0.056);
    v.rotation.z = -s * 0.75;
    flat(g, v);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4;
    stud(K, g, [Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.1065], 'back', 0.0055, 8);
  }
  wire(
    K,
    g,
    [
      [-0.06, 0.012, 0.055],
      [-0.075, 0.05, 0.075],
      [-0.05, 0.062, 0.1],
      [-0.03, 0.045, 0.108],
    ],
    0.0048,
    6,
    { sides: 8, n: 20 },
  );
  wire(
    K,
    g,
    [
      [0.056, -0.02, -0.03],
      [0.078, -0.01, 0.02],
      [0.072, 0.0, 0.08],
      [0.046, 0.004, 0.106],
    ],
    0.0048,
    6,
    { sides: 8, n: 20 },
  );
  const amber = lit.color.clone();
  return (k) => lit.color.copy(amber).multiplyScalar(0.1 + 0.9 * k);
}

/** ribs on the cover, a guard's yellow cloth tied at the hand-guard, a brass shield let into the walnut and the watches kept in it */
export function dressCarbine(K, g, stock) {
  ribs(K, g, { z0: -0.112, z1: 0.118, y: 0.0655, w: 0.034, n: 16, h: 0.0045 });
  for (const s of [-1, 1]) {
    wire(
      K,
      g,
      [
        [s * 0.0345, 0.0503, -0.13],
        [s * 0.0345, 0.0503, 0.0],
        [s * 0.0345, 0.0503, 0.16],
      ],
      0.0011,
      2,
      { n: 2 },
    );
  }
  const shield = [
    [0.352, 0.36],
    [0.366, 0.42],
    [0.38, 0.36],
    [0.38, -0.02],
    [0.366, -0.3],
    [0.352, -0.02],
    [0.352, 0.36],
  ].map(([z, v]) => onStock(stock, z, v, -1));
  wire(K, g, shield, 0.0022, 2, { n: 30 });
  tally(K, g, stock, 0.41, 18, { h: 0.26 });
  lash(K, g, stock, 0.243, 0.275, 6, { r: 0.0032, cell: 14 });
  stud(K, g, [0, 0.036, 0.187], 'back', 0.0075, 2);
  for (const z of [-0.128, -0.41]) coil(K, g, 0.0445, z - 0.004, z + 0.004, 2, { r: 0.0028, cell: 2 });
  bind(
    K,
    g,
    [
      [0.12, -0.052],
      [0.15, -0.052],
      [0.192, -0.026],
      [0.192, 0.03],
      [0.174, 0.05],
      [0.13, 0.05],
    ],
    [-0.0325, 0.0325],
    0.0095,
    15,
  );
  const cloth = tails(K, [-0.022, 0.004, -0.5], 4, 0.12);
  g.add(cloth);
  return [cloth];
}

/** a laced leather wrap where the tube runs hot, black rings, bolted clamps, a studded flange on the cone that looks at you */
export function dressLine(K, g) {
  const wrap = (z0, z1, r, cell) => {
    const m = turned(
      K,
      cell,
      [
        [r - 0.003, z0],
        [r, z0 + 0.003],
        [r + 0.0012, (z0 + z1) / 2],
        [r, z1 - 0.003],
        [r - 0.003, z1],
      ],
      0,
      0.03,
    );
    g.add(m);
  };
  wrap(0.01, 0.215, 0.0625, 14);
  for (let i = 0; i < 9; i++) {
    const z = 0.026 + i * 0.0205,
      at = (a, r = 0.0645) => [-Math.sin(a) * r, 0.03 + Math.cos(a) * r, 0];
    for (const f of [-1, 1]) {
      const [p, q] = [at(0.62 + 0.13 * f), at(0.62 - 0.13 * f)];
      wire(
        K,
        g,
        [
          [p[0], p[1], z],
          [(p[0] + q[0]) / 2 - 0.0015, (p[1] + q[1]) / 2 + 0.0015, z + 0.01],
          [q[0], q[1], z + 0.0205],
        ],
        0.0021,
        9,
        { sides: 5, n: 5 },
      );
    }
  }
  for (const z of [-0.42, -0.385, -0.35, 0.292, 0.327]) wrap(z - 0.011, z + 0.011, 0.0596, 6);
  for (const z of [-0.5, -0.1, 0.25]) {
    box(K, g, 2, [0.024, 0.02, 0.03], [0.062, 0.062, z]);
    stud(K, g, [0.062, 0.0725, z], 'up', 0.006, 8);
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * PI) / 6;
    stud(K, g, [Math.cos(a) * 0.084, 0.03 + Math.sin(a) * 0.084, 0.511], 'back', 0.006, 2);
  }
  ribs(K, g, { z0: -0.46, z1: 0.16, y: 0.1055, w: 0.022, n: 26, h: 0.0045 });
}

/** the breech turns on a brass wheel, ribs are cast along the tube, rope is wound where a hand steadies it */
export function dressMortar(K, g, tube) {
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4;
    for (const [z, len, r] of [
      [0.187, 0.13, 0.0905],
      [0.012, 0.145, 0.0805],
    ]) {
      const m = K.G(new THREE.BoxGeometry(0.011, 0.01, len), 8);
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      m.rotation.z = a - PI / 2;
      tube.add(m);
    }
  }
  coil(K, tube, 0.0735, -0.235, -0.13, 11, { r: 0.0052 });
  const wheel = handwheel(K, 0.04);
  wheel.position.set(0, -0.004, 0.419);
  tube.add(
    wheel,
    turned(
      K,
      2,
      [
        [0.01, -0.014],
        [0.03, -0.014],
        [0.03, -0.004],
        [0.013, 0.002],
        [0.013, 0.016],
        [0.01, 0.016],
      ],
      0.405,
      -0.004,
    ),
  );
  return wheel;
}
